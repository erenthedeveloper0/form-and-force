// SPDX-License-Identifier: MIT
// Surfaces, light and models that somebody measured or photographed, for a material that has to look made
// (references/flow.md §5). Two libraries give everything away under CC0: Poly Haven and ambientCG. This module finds
// in them, fetches a set at the size a page can carry, checks each file against the sum the library publishes, and
// says what to write in credits.json. assets.mjs is the tool around it.
//
// CC0 asks for no credit. The credit is kept anyway, because a page has to be able to say where its material is from.

import { createHash } from 'node:crypto';
import path from 'node:path';
import zlib from 'node:zlib';

export const KINDS = { surface: { poly: 'textures', cg: 'material' }, light: { poly: 'hdris', cg: 'hdri' }, model: { poly: 'models', cg: null } };
export const LICENCE = { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' };
const POLY = 'https://api.polyhaven.com', CG = 'https://ambientcg.com/api/v3';
// Files come from the libraries' own hosts and from nowhere else, whatever a listing says.
const HOSTS = /^https:\/\/(?:dl\.polyhaven\.org|cdn\.polyhaven\.com|(?:www\.)?ambientcg\.com|acg-(?:media|download)\.struffelproductions\.com)\//i;
const MOST = 80 * 1024 * 1024;   // unpacked, for one set

const polyKind = (type) => ({ 0: 'light', 1: 'surface', 2: 'model' })[type];
export async function findMaterials(q, { kind = 'surface', count = 8, source = 'all', get }) {
  const found = { polyhaven: [], ambientcg: [] }, notes = [], k = KINDS[kind];
  const poly = async () => {
    const d = await get(`${POLY}/search?q=${encodeURIComponent(q)}&type=${k.poly}`), hits = (d.results || []).slice(0, count);
    found.polyhaven = (await Promise.all(hits.map(async ({ slug }) => { try { const a = await get(`${POLY}/info/${encodeURIComponent(slug)}`); return { id: `polyhaven:${slug}`, kind: polyKind(a.type) || kind, title: a.name || slug, creator: Object.keys(a.authors || {}).join(', ') || 'Poly Haven', tags: (a.tags || []).slice(0, 8), size: a.scale || null, triangles: a.polycount || null, thumb: a.thumbnail_url || `https://cdn.polyhaven.com/asset_img/thumbs/${slug}.png?width=340`, landing: `https://polyhaven.com/a/${slug}`, source: 'polyhaven' }; } catch { return null; } }))).filter(Boolean);
  };
  const cg = async () => {
    if (!k.cg) return;
    const d = await get(`${CG}/assets?type=${k.cg}&q=${encodeURIComponent(q)}&sort=popular&limit=${count}&include=downloads,thumbnails,title,tags`);
    found.ambientcg = (d.assets || []).map((a) => ({ id: `ambientcg:${a.id}`, kind, title: a.title || a.id, creator: 'ambientCG', tags: (a.tags || []).slice(0, 8), size: null, triangles: null, thumb: thumbOf(a), landing: `https://ambientcg.com/a/${a.id}`, source: 'ambientcg', downloads: (a.downloads || []).map((x) => ({ attributes: x.attributes, url: x.url, size: x.size })) }));
  };
  for (const [name, fn] of [['polyhaven', poly], ['ambientcg', cg]]) if (source === 'all' || source === name) try { await fn(); } catch (e) { notes.push(`${name}: ${e.message}`); }
  const out = []; for (let i = 0; out.length < count && (found.polyhaven[i] || found.ambientcg[i]); i++) for (const s of ['polyhaven', 'ambientcg']) if (found[s][i] && out.length < count) out.push({ ...found[s][i], licence: LICENCE.name, licenceUrl: LICENCE.url });
  return { found: out, notes };
}
const thumbOf = (a) => { const t = a.thumbnails, all = Array.isArray(t) ? t.map((x) => x.url || x) : t && typeof t === 'object' ? Object.values(t) : []; return all.find((u) => /256/.test(String(u))) || all[0] || null; };

// What to fetch, before anything is: { files: [{ to, url, md5, size }], zip }.
export function planFor(c, listing, size = '1k') {
  const pick = (o) => o && (o[size] || o['1k'] || o['2k']), f = (to, x) => ({ to, url: x.url, md5: x.md5 || null, size: x.size || 0 });
  if (c.source === 'ambientcg') { const d = (c.downloads || []).find((x) => new RegExp(`^${size}(?:-JPG)?$`, 'i').test(x.attributes)) || (c.downloads || [])[0]; return d ? { zip: f('', d) } : null; }
  if (c.kind === 'light') { const h = pick(listing.hdri); return h && h.hdr ? { files: [f(`${size}.hdr`, h.hdr)] } : null; }
  if (c.kind === 'model') { const g = (pick(listing.gltf) || {}).gltf; return g ? { files: [f('model.gltf', g), ...Object.entries(g.include || {}).map(([to, x]) => f(to, x))] } : null; }
  const maps = [['Diffuse', 'color'], ['nor_gl', 'normal'], ['arm', 'arm'], ['Displacement', 'height']], got = maps.map(([k, to]) => { const m = pick(listing[k]); return m && m.jpg ? f(`${to}.jpg`, m.jpg) : null; }).filter(Boolean);
  if (!got.some((x) => x.to === 'arm.jpg')) for (const [k, to] of [['Rough', 'roughness'], ['AO', 'ao']]) { const m = pick(listing[k]); if (m && m.jpg) got.push(f(`${to}.jpg`, m.jpg)); }
  return got.length ? { files: got } : null;
}
export const safeName = (n) => { const p = path.posix.normalize(String(n).replace(/\\/g, '/')); return p && p !== '.' && !p.startsWith('../') && p !== '..' && !p.startsWith('/') && !/^[a-z]:/i.test(p) && !p.includes('\0') ? p : null; };

export async function takeMaterial(c, { size = '1k', get }) {
  const listing = c.source === 'polyhaven' ? await get(`${POLY}/files/${encodeURIComponent(c.id.split(':')[1])}`) : null, plan = planFor(c, listing, size);
  if (!plan) throw new Error(`nothing at ${size} for a ${c.kind}`);
  const fetchOne = async (x) => {
    if (!HOSTS.test(x.url)) throw new Error(`${x.url.slice(0, 60)} is not one of the library's own hosts`);
    const data = await get(x.url, { json: false });
    if (x.md5 && createHash('md5').update(data).digest('hex') !== x.md5) throw new Error(`${path.basename(x.url)} is not the file the library lists (its sum differs)`);
    if (!x.md5 && x.size && data.length !== x.size) throw new Error(`${path.basename(x.url)} is ${data.length} bytes and should be ${x.size}`);
    return data;
  };
  if (plan.zip) {
    const NAMES = [[/_Color\.jpg$/i, 'color.jpg'], [/_NormalGL\.jpg$/i, 'normal.jpg'], [/_Roughness\.jpg$/i, 'roughness.jpg'], [/_AmbientOcclusion\.jpg$/i, 'ao.jpg'], [/_Metalness\.jpg$/i, 'metalness.jpg'], [/_Displacement\.jpg$/i, 'height.jpg'], [/_Opacity\.jpg$/i, 'opacity.jpg'], [/_HDR\.(?:exr|hdr)$/i, null]];
    const files = []; for (const [name, data] of unzip(await fetchOne(plan.zip), (n) => NAMES.some(([re]) => re.test(n)))) { const [, to] = NAMES.find(([re]) => re.test(name)); files.push({ to: to || size + path.extname(name).toLowerCase(), data }); }
    if (!files.length) throw new Error('the archive holds none of the maps a page uses'); return files;
  }
  const out = []; for (const x of plan.files) { const to = safeName(x.to); if (!to) throw new Error(`the listing names a file outside its own folder (${String(x.to).slice(0, 40)})`); out.push({ to, data: await fetchOne(x) }); }
  return out;
}

// The few files wanted from a zip, read from its directory at the end. Stored and deflated entries; nothing is written here.
export function unzip(buf, want = () => true) {
  let end = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('not a zip archive');
  const out = [], n = buf.readUInt16LE(end + 10); let at = buf.readUInt32LE(end + 16), left = MOST;
  for (let i = 0; i < n; i++) {
    if (at + 46 > buf.length || buf.readUInt32LE(at) !== 0x02014b50) throw new Error('a damaged zip archive');
    const how = buf.readUInt16LE(at + 10), packed = buf.readUInt32LE(at + 20), full = buf.readUInt32LE(at + 24), nl = buf.readUInt16LE(at + 28), name = buf.toString('utf8', at + 46, at + 46 + nl), head = buf.readUInt32LE(at + 42);
    at += 46 + nl + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
    if (name.endsWith('/') || !safeName(name) || !want(name)) continue;
    if (full > left) throw new Error('the archive unpacks to more than a page could use');
    const from = head + 30 + buf.readUInt16LE(head + 26) + buf.readUInt16LE(head + 28), raw = buf.subarray(from, from + packed);
    const data = how === 0 ? Buffer.from(raw) : how === 8 ? zlib.inflateRawSync(raw, { maxOutputLength: Math.max(1, full) }) : null; if (!data) throw new Error(`${name}: packed in a way this cannot read`);
    left -= data.length; out.push([name, data]);
  }
  return out;
}
export const creditFor = (c) => `“${c.title}” by ${c.creator}, ${LICENCE.name}${c.source === 'polyhaven' ? ', via Poly Haven' : ', via ambientCG.com'}`;
