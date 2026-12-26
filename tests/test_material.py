# SPDX-License-Identifier: MIT
"""Tests for the material route: surfaces, light and models from two CC0 libraries, checked before they are written."""
import hashlib
import io
import json
import os
import shutil
import tempfile
import unittest
import zipfile
from pathlib import Path

from support import NODE, SCRIPTS, load, module, require, run


def packed(files):
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in files.items():
            z.writestr(name, data)
    return out.getvalue()


@require(NODE, "node")
class Material(unittest.TestCase):
    """The libraries' answers, as they were on 2026-12-21, cut down. No test uses the network."""
    BASE = "https://dl.polyhaven.org/file/ph-assets/"

    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="ff-material-")
        self.addCleanup(shutil.rmtree, self.dir, ignore_errors=True)
        self.files = {n: f"the bytes of {n}".encode() for n in ("slate_diff_1k.jpg", "slate_nor_gl_1k.jpg", "slate_arm_1k.jpg", "road_1k.hdr", "chair_1k.gltf", "chair.bin", "chair_diff.jpg")}
        one = {n: {"url": self.BASE + n, "md5": hashlib.md5(d).hexdigest(), "size": len(d)} for n, d in self.files.items()}
        self.zip = packed({"Slate01_1K-JPG_Color.jpg": b"colour", "Slate01_1K-JPG_NormalGL.jpg": b"normal", "Slate01_1K-JPG_NormalDX.jpg": b"other", "Slate01.usdc": b"scene"})
        info = {"name": "Slate", "authors": {"A. Maker": "All"}, "tags": ["stone"]}
        self.net = {
            "https://api.polyhaven.com/search?q=wet%20slate&type=textures": {"results": [{"slug": "slate", "score": 0.7}]},
            "https://api.polyhaven.com/search?q=road&type=hdris": {"results": [{"slug": "road", "score": 0.7}]},
            "https://api.polyhaven.com/search?q=chair&type=models": {"results": [{"slug": "chair", "score": 0.7}]},
            "https://api.polyhaven.com/info/slate": {**info, "type": 1}, "https://api.polyhaven.com/info/road": {**info, "name": "Road", "type": 0}, "https://api.polyhaven.com/info/chair": {**info, "name": "Chair", "type": 2, "polycount": 5626},
            "https://api.polyhaven.com/files/slate": {"Diffuse": {"1k": {"jpg": one["slate_diff_1k.jpg"]}}, "nor_gl": {"1k": {"jpg": one["slate_nor_gl_1k.jpg"]}}, "arm": {"1k": {"jpg": one["slate_arm_1k.jpg"]}}},
            "https://api.polyhaven.com/files/road": {"hdri": {"1k": {"hdr": one["road_1k.hdr"]}}},
            "https://api.polyhaven.com/files/chair": {"gltf": {"1k": {"gltf": {**one["chair_1k.gltf"], "include": {"textures/chair_diff.jpg": one["chair_diff.jpg"], "chair.bin": one["chair.bin"]}}}}},
            "https://ambientcg.com/api/v3/assets?type=material&q=wet%20slate&sort=popular&limit=8&include=downloads,thumbnails,title,tags": {"assets": [{"id": "Slate01", "title": "Slate 01", "downloads": [{"attributes": "1K-JPG", "url": "https://ambientcg.com/get?file=Slate01_1K-JPG.zip", "size": len(self.zip)}]}]},
        }

    def tool(self, *args, **more):
        """assets.mjs with a fetch that knows only the answers above, and writes down who it said it was."""
        raw = {self.BASE + n: d.hex() for n, d in self.files.items()} | {"https://ambientcg.com/get?file=Slate01_1K-JPG.zip": self.zip.hex()}
        Path(self.dir, "net.json").write_text(json.dumps([self.net, raw]), encoding="utf-8")
        stub = Path(self.dir, "stub.mjs")
        stub.write_text("import fs from 'node:fs'; const [json, raw] = JSON.parse(fs.readFileSync(new URL('./net.json', import.meta.url)));\n"
                        "globalThis.fetch = async (u, o) => { fs.appendFileSync(new URL('./asked.txt', import.meta.url), `${o.headers['user-agent']} ${u}\\n`); if (process.env.FF_MEANWHILE && raw[u]) fs.writeFileSync('pub/credits.json', process.env.FF_MEANWHILE); if (raw[u]) return new Response(Buffer.from(raw[u], 'hex')); return json[u] ? Response.json(json[u]) : new Response('{}', { status: 404 }); };\n", encoding="utf-8")
        env = {"FF_PLAYWRIGHT_DIR": "/nonexistent", "FF_NO_BROWSER": "1", **more}
        return run([NODE, "--import", stub.as_uri(), str(SCRIPTS / "assets.mjs"), "material", *args], cwd=self.dir, env={**os.environ, **env})

    def test_a_picture_is_listed_at_the_size_that_arrives(self):
        """rawpixel lists 5,920 px and hands out 1,024: the sheet says 1,024, and what is large comes first."""
        Path(self.dir, "small.mjs").write_text(
            "const row = (id, url) => ({ id, url, title: id, creator: 'x', license: 'cc0', license_version: '1.0', width: 5920, height: 3947, source: 'x', thumbnail: '' });\n"
            "globalThis.fetch = async (u) => u.includes('openverse') ? Response.json({ results: [row('aaaaaaaa', 'https://images.rawpixel.com/editor_1024/a.jpg'), row('bbbbbbbb', 'https://x.org/b.jpg')] }) : new Response('', { status: 404 });\n", encoding="utf-8")
        out = run([NODE, "--import", Path(self.dir, "small.mjs").as_uri(), str(SCRIPTS / "assets.mjs"), "search", "white stair", "--source", "openverse", "--json"], cwd=self.dir)
        self.assertEqual(out.returncode, 0, out.stderr)
        got = [(c["id"], c["width"], c["height"]) for c in json.loads(out.stdout)["candidates"]]
        self.assertEqual(got, [("ov-bbbbbbbb", 5920, 3947), ("ov-aaaaaaaa", 1024, 683)])

    def test_a_picture_search_asks_for_no_larger_page_than_openverse_gives(self):
        """Openverse answers 401 to more than 20 to a page without an account. Until 0.5.1 every ordinary search asked for 24."""
        row = lambda i: {"id": f"{i:08d}-0000", "title": f"Road {i}", "creator": "A. Maker", "license": "cc0", "license_version": "1.0", "width": 3000, "height": 2000, "url": f"https://x.test/{i}.jpg", "thumbnail": f"https://x.test/t{i}.jpg"}
        Path(self.dir, "stub.mjs").write_text("import fs from 'node:fs'; const rows = JSON.parse(fs.readFileSync(new URL('./rows.json', import.meta.url)));\n"
            "globalThis.fetch = async (u) => { const q = new URL(u).searchParams, n = Number(q.get('page_size')), p = Number(q.get('page') || 1); if (!u.includes('openverse')) return new Response('', { status: 404 }); if (n > 20) return new Response('{}', { status: 401 }); return Response.json({ results: rows.slice((p - 1) * n, p * n) }); };\n", encoding="utf-8")
        Path(self.dir, "rows.json").write_text(json.dumps([row(i) for i in range(60)]), encoding="utf-8")
        env = {**os.environ, "FF_PLAYWRIGHT_DIR": "/nonexistent", "FF_NO_BROWSER": "1"}
        for count, found in (("12", 12), ("24", 24)):
            with self.subTest(count=count):
                out = run([NODE, "--import", Path(self.dir, "stub.mjs").as_uri(), str(SCRIPTS / "assets.mjs"), "search", "winter road", "--source", "openverse", "--count", count, "--json"], cwd=self.dir, env=env)
                self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
                self.assertEqual(out.stdout.count('"ov-'), found, out.stdout[:400])

    def test_the_photo_directory_is_asked_with_fewer_words_until_it_answers(self):
        """The WordPress Photo Directory finds only what has all the words in its line. All of it is CC0; faces are not accepted there."""
        photo = lambda i, w, h: {"id": i, "link": f"https://wordpress.org/photos/photo/{i}/", "content": {"rendered": f"<p>Street {i} &amp; lamps. A second sentence.</p>"}, "photo-thumbnail-url": "https://pd.w.org/t.jpg",
                                 "_embedded": {"author": [{"name": "A. Maker"}], "wp:featuredmedia": [{"source_url": f"https://pd.w.org/{i}.jpg", "mime_type": "image/jpeg", "media_details": {"width": w, "height": h, "sizes": {}}}]}}
        Path(self.dir, "rows.json").write_text(json.dumps({"wet cobbled street": [], "cobbled street": [photo(1, 4000, 3000)], "street": [photo(1, 4000, 3000), photo(2, 3000, 4000), photo(3, 900, 700)]}), encoding="utf-8")
        Path(self.dir, "stub.mjs").write_text("import fs from 'node:fs'; const rows = JSON.parse(fs.readFileSync(new URL('./rows.json', import.meta.url)));\n"
            "globalThis.fetch = async (u) => u.startsWith('https://wordpress.org/photos/') ? Response.json(rows[new URL(u).searchParams.get('search')]) : new Response('', { status: 404 });\n", encoding="utf-8")
        ask = lambda *a: run([NODE, "--import", Path(self.dir, "stub.mjs").as_uri(), str(SCRIPTS / "assets.mjs"), "search", "wet cobbled street", "--source", "wordpress", "--json", *a], cwd=self.dir, env={**os.environ, "FF_NO_BROWSER": "1"})
        got = json.loads(ask().stdout)["candidates"]
        self.assertEqual([c["id"] for c in got], ["wp-1", "wp-2"], "the closest first, none twice, none too small")
        self.assertEqual((got[0]["title"], got[0]["creator"], got[0]["licence"], got[0]["landing"]), ("Street 1 & lamps.", "A. Maker", "CC0 1.0", "https://wordpress.org/photos/photo/1/"))
        self.assertEqual([c["id"] for c in json.loads(ask("--orientation", "portrait").stdout)["candidates"]], ["wp-2"])
        self.assertIn("--source is one of", run([NODE, str(SCRIPTS / "assets.mjs"), "search", "street", "--source", "flickr"], cwd=self.dir).stderr)

    def test_a_set_is_found_fetched_and_its_origin_kept(self):
        out = self.tool("search", "wet slate")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertIn("polyhaven:slate", out.stdout)
        self.assertIn("ambientcg:Slate01", out.stdout)
        self.assertIn("Poly Haven", out.stdout, "its terms ask that people see where an answer comes from")
        out = self.tool("get", "polyhaven:slate", "ambientcg:Slate01", "--to", "pub")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        got = {p.relative_to(Path(self.dir, "pub")).with_suffix("").as_posix() for p in Path(self.dir, "pub").rglob("*") if p.is_file()}
        self.assertEqual(got, {"credits", "slate/color", "slate/normal", "slate/arm", "slate01/color", "slate01/normal"})
        credits = {c["id"]: c for c in load(Path(self.dir, "pub", "credits.json"))}
        self.assertEqual((credits["polyhaven:slate"]["licence"], credits["polyhaven:slate"]["source"]), ("CC0 1.0", "https://polyhaven.com/a/slate"))
        self.assertEqual(credits["polyhaven:slate"]["credit"], "“Slate” by A. Maker, CC0 1.0, via Poly Haven")
        asked = Path(self.dir, "asked.txt").read_text(encoding="utf-8")
        self.assertTrue(all(line.startswith("form-and-force-assets/") for line in asked.splitlines()), "every request says which tool it is")
        self.assertNotIn(self.dir, asked)

    def test_two_that_fetch_at_once_keep_each_other_s_credits(self):
        """Seen in 0.7.2 with five fetches side by side: the last to finish wrote the file it had read at its start, and four credits were gone."""
        self.tool("search", "wet slate")
        Path(self.dir, "pub").mkdir()
        out = self.tool("get", "polyhaven:slate", "--to", "pub", FF_MEANWHILE=json.dumps([{"id": "ambientcg:Slate01", "credit": "came while the other was loading"}]))
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertEqual([c["id"] for c in load(Path(self.dir, "pub", "credits.json"))], ["ambientcg:Slate01", "polyhaven:slate"])
        self.assertEqual([p.name for p in Path(self.dir, "pub").glob("credits*")], ["credits.json"])

    def test_light_and_a_model_with_its_own_files(self):
        self.tool("search", "road", "--kind", "light")
        self.tool("search", "chair", "--kind", "model")
        out = self.tool("get", "polyhaven:road", "polyhaven:chair", "--to", "pub")
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        for f in ("road/1k.hdr", "chair/model.gltf", "chair/chair.bin", "chair/textures/chair_diff.jpg"):
            self.assertTrue(Path(self.dir, "pub", f).is_file(), f)

    def test_a_file_that_is_not_the_listed_one_is_not_written(self):
        self.tool("search", "wet slate")
        self.files["slate_arm_1k.jpg"] = b"something else"
        out = self.tool("get", "polyhaven:slate", "--to", "pub")
        self.assertEqual(out.returncode, 1)
        self.assertIn("is not the file the library lists", out.stdout)
        self.assertFalse(Path(self.dir, "pub").exists(), "half a set is not a set")

    def test_a_listing_cannot_write_elsewhere_or_fetch_from_elsewhere(self):
        self.tool("search", "chair", "--kind", "model")
        inc = self.net["https://api.polyhaven.com/files/chair"]["gltf"]["1k"]["gltf"]["include"]
        inc["../../outside.bin"] = inc.pop("chair.bin")
        out = self.tool("get", "polyhaven:chair", "--to", "pub")
        self.assertIn("names a file outside its own folder", out.stdout)
        inc["chair.bin"] = {**inc.pop("../../outside.bin"), "url": "https://example.com/chair.bin"}
        out = self.tool("get", "polyhaven:chair", "--to", "pub")
        self.assertIn("is not one of the library's own hosts", out.stdout)
        self.assertFalse(Path(self.dir, "pub").exists())

    def test_an_archive_gives_only_what_was_asked_for(self):
        code = ("import { unzip } from '@/materials.mjs'; const b = (h) => Buffer.from(h, 'hex'); const t = (f) => { try { return f().map(([n, d]) => [n, String(d)]); } catch (e) { return e.message; } };"
                "const [good, bad] = process.argv.slice(1); console.log(JSON.stringify([t(() => unzip(b(good), (n) => /jpg$/.test(n))), t(() => unzip(b(bad))), t(() => unzip(Buffer.from('no zip at all, only words in a row')))]))")
        got = module(code, packed({"a/x.jpg": b"x" * 3000, "y.txt": b"y"}).hex(), packed({"../up.jpg": b"1", "/abs.jpg": b"2", "in/ok.jpg": b"3"}).hex())
        self.assertEqual(got[0], [["a/x.jpg", "x" * 3000]])
        self.assertEqual(got[1], [["in/ok.jpg", "3"]])
        self.assertEqual(got[2], "not a zip archive")

    def test_usage_is_said_in_a_sentence(self):
        for args, want in ((("search",), "say what it is made of"), (("search", "slate", "--kind", "paint"), "--kind is surface, light, model"), (("get", "polyhaven:slate"), "--to <folder>"),
                           (("get", "polyhaven:slate", "--to", "pub", "--size", "8k"), "--size is 1k or 2k"), (("borrow",), "material search")):
            with self.subTest(args):
                out = self.tool(*args)
                self.assertEqual(out.returncode, 2, out.stdout)
                self.assertIn(want, out.stderr)


if __name__ == "__main__":
    unittest.main()
