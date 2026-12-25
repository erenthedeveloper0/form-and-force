# Imagery sourcing: finding, making and crediting pictures

Most generated pages have no pictures, and it is rarely a decision: the agent had none and did not look. A page of type can be the right answer (colour-and-imagery.md §5); a page of type because nothing was searched for is the twin. This page is how to get pictures honestly, with `scripts/assets.mjs`.

## Contents
1. The order of preference
2. Searching
3. Licences that may be used
4. Choosing by looking
5. Preparing images for the page
6. Generated stills, drawings and maps
7. What never to use
8. Credits in the page

---

## 1. The order of preference

1. **The project's own:** photographs, screenshots, footage and drawings the owner supplied or the repository holds.
2. **Made for this subject:** drawings, diagrams and plans in SVG; a coded surface in the palette (kit.md §7). These are honest by construction.
3. **Licensed photographs of the subject's material, place or process:** a letterpress type case for a type foundry, raw concrete for an architect, a loom for a textile studio. They show the world the work belongs to; they are never presented as the work.
4. **Generated stills** for sample entries (§6), labelled as samples.
5. **None,** when the frame's medium is type or drawing and the page is better without.

## 2. Searching

```bash
node assets.mjs search "raw concrete stair" --count 12 [--orientation landscape|portrait]
```

It searches Wikimedia Commons first and Openverse for what is missing, and keeps only images at least 1200 px wide under the licences in §3. Search for **what is in the picture**, in two to four plain words, never for a mood: "letterpress type case", "loom warp threads", "salt flats aerial", not "creative energy". Search several times with different words for one page; the subject model's facts (direction.md §2) are the best source of words. Only the search words leave the machine.

Search one thing at a time. Commons is sometimes too busy for a minute, and Openverse allows ten searches a day without an account: the tool says which it is. Neither stops the page. Go on with the other sections, come back for the pictures, and say in the report which are still missing.

A surface that is looked at closely, the light on it, or an object that turns is not a photograph's job: `node assets.mjs material search` finds scans, HDRIs and models, all CC0 ([flow.md](flow.md) §5).

## 3. Licences that may be used

CC0 and the Public Domain Mark (no conditions), CC BY (credit the creator) and CC BY-SA (credit, and share changes to the image under the same licence). Non-commercial (NC) and no-derivatives (ND) licences are excluded by the search, because cropping, toning and resizing are changes and most sites are commercial. A licence applies to the photograph, not to what is in it: a photograph of a building, a product or an artwork can carry other rights (trademarks, the artwork's own copyright, a person's likeness).

## 4. Choosing by looking

`search` writes a numbered contact sheet to `.ff/assets/`. Read the image before choosing anything. Keep frames that serve the frame's direction (light, distance, crop, colour that the palette can hold) and reject: identifiable faces, logos and other brands, other designers' or studios' recognisable work, watermarks, heavy compression, and anything that would need a caption to explain why it is there. Three good images that belong together beat ten that each look fine.

## 5. Preparing images for the page

```bash
node assets.mjs get wc-154912 ov-eb5fa152 --to public/images
```

`get` downloads each chosen image, writes webp files at 800 and 1600 px wide (never upscaled; a smaller original stays its own size) when a browser is available, and records `credits.json` beside them. Then, in the page: `srcset` with the written widths and a `sizes` that matches the layout; `width` and `height` attributes so nothing shifts; `loading="lazy"` below the first screen, and `fetchpriority="high"` without lazy on the one image that is the largest paint; `object-fit: cover` with a deliberate `object-position`. Tone images into the palette with CSS (a duotone via `mix-blend-mode` or a filter) only when the frame asks for it, and only under BY-SA's share-alike terms where they apply.

## 6. Generated stills, drawings and maps

```bash
node assets.mjs art --surface contour --count 4 --to public/images          # reads .ff/tokens.css for colours
node assets.mjs art --surface noise-field --colours "#101418,#e0a100,#eae6dc,#26303a" --to public/images
```

`art` renders kit surfaces (contour lines, a noise field, a dither) in the page's own palette as still images: covers for sample projects, posters for a WebGL surface, a ground for a sample case study. They are honest because they claim nothing: label each use as a sample ("Sample project · generated image"), and the report lists them for replacement. They are never captioned as photographs or as anyone's work.

**Where it is** is drawn from the map, not from a grey embed and not from imagination:

```bash
node draw.mjs place --at 45.4341,12.3388 --across 900 --marks "45.4341,12.3388=The shop" --route "45.4371,12.3352; 45.4341,12.3388" --to public/images/map.svg
```

The streets, water, parks and houses come from OpenStreetMap in the page's own colours. Only the point is sent. The credit is part of the drawing and stays readable; the name of the place, the address and a link to directions stand beside it as text, because nobody can walk with a picture. Open sea is not filled. Things with a size and the client's own mark: colour-and-imagery.md §9.

## 7. What never to use

- Photographs of people presented as the owner, the team, clients or customers. Never generate them either.
- Stock "team" and "handshake" pictures, mockups of devices showing nothing, fake browser chrome around nothing.
- Another studio's portfolio images, award-site screenshots or Dribbble shots, whatever their licence label says.
- Images hot-linked from the source site: download them, credit them, serve them from the project.

## 8. Credits in the page

Every CC BY and CC BY-SA image carries its credit, either near the image (a caption or a hover-free line under it) or on a credits page or footer section linked from every page that uses it. `node assets.mjs credits --to public/images` prints each line: title, creator, licence (linked) and source. CC0 and public-domain images need no credit; give one anyway when it costs nothing.
