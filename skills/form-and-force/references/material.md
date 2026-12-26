# Material: something to look at

Most of what separates a good page from a remarkable one is here. Decide it before the layout, because the layout is made for it. You cannot paint, but you can find, light, model, compute and treat.

| The subject is | First choice |
|---|---|
| A place, food, craft, people at work, nature, history | Found photographs, one treatment |
| An object that can be described by its shape (a loudspeaker, a lamp, a bottle, a building) | Model it and light it well in Three.js |
| Something invisible (sound, data, a model, time, a service) | The world it acts on, photographed; or its behaviour, computed and drawn as light, matter or movement |
| Paper, cloth, stone, metal, water | A scanned surface under moving light |
| A character, a joke, a story | Drawing, in one hand, large |
| Software | The interface itself, built in HTML with believable content, large and lit |
| Writing | Type, treated as the picture |

Combining two is often where it gets good: a real photograph behind a modelled object, type cut by a found cut-out.

## Photographs

```bash
assets.mjs search "<what is in the picture, 2-4 words>" --count 12 [--orientation landscape]   # contact sheet + ids
assets.mjs get <id> <id> --to <image folder> --widths 1200,2400                                   # WebP in two sizes, and credits
```

- **Search for things, not ideas**: "wet asphalt night", "concrete stairs shadow", not "innovation". Search for light: "dusk", "backlit", "fog". Use the archives: museums, observatories and libraries hold extraordinary public-domain pictures that no stock-fed page has. For today's streets, weather and hands-on places `--source wordpress` is the good one: large, CC0, and no faces; it wants few, plain words.
- **Open the contact sheet and be severe.** Reject anything that looks like a stock photograph: smiles at a laptop, handshakes, a hand holding a phone, neon code. Several searches are normal. One great picture used three ways (whole, detail, dark) is better than six fair ones.
- **Know what is in the picture.** An archive gives a title, not a warning: a memorial, a church, somebody's famous building or a recognisable face must not stand there as your sample client's work. If you cannot say what a striking picture shows, open its source page first.
- **Resolution**: at least 2000 px for anything full-bleed. The sheet lists what really arrives; some archives hand out 1,024 px of a large original.
- **Treat them as a series**: a grade in CSS (`filter`, `mix-blend-mode`) or once with an image tool; grain; a tint from the palette.
- **Credit** what needs it, in small print, and never present a found picture as the client's own work. For a portfolio or a shop with no pictures, say that the samples are samples.
- **When nothing fits**, change the picture idea, not the standard. One stock photograph in a page that has made its own world is the first thing a stranger notices: leave it out, or treat it until it belongs.

A generator the user has connected may be used when they agree; label what it made.

## Objects and places in 3D

A plain form with excellent light looks expensive. A complicated one with a default light looks like a demo. The kit's `studio` part is a stage with soft boxes, contact shadow, tone mapping and a camera that follows the scroll: `kit.mjs show studio`. Put your own geometry on it.

- **Model by silhouette**: `LatheGeometry` for anything turned, `ExtrudeGeometry` with a small bevel for anything cut, instancing for grilles, tiles, façades. Real things have rounded edges; a sharp edge catches no light.
- **Two or three materials** with different roughness. Give one a texture or a normal map: `assets.mjs material search "brushed aluminium"`.
- **Light**: large soft sources as reflections, one strong side, one side left dark, a rim to part it from the ground. The ground takes colour from the page.
- **Camera**: a long lens (20 to 35 degrees) for objects, a short one for spaces. Off centre. Let the frame cut it.
- **Ready models**: `assets.mjs material search "<thing>"` also lists CC0 models.
- **Rendering your own stills** (a path tracer, a long shader) can be worth it and can eat the session. Prove the light on one small frame, time it, and size the set so that all of it is done in two or three minutes. A live stage or fewer pictures is better than a page that waits for its images.
- **The still first**: the page must already be beautiful as one frame. That frame is also the fallback for reduced motion and for machines without WebGL.

## Drawn and computed

- `draw.mjs object` draws a thing at true size in one line language, `draw.mjs place` a real piece of a city from open map data, `draw.mjs mark` a sign from letters. Use at a size where the drawing is the picture.
- Computed images earn their place when the rule is the subject's own: tide tables, growth, a weave draft, the spectrum of a voice. Noise that merely drifts is wallpaper.
- Blobs, floating spheres, abstract waves and isometric people are not pictures of anything. → [generic](generic.md)

## Surfaces

Paper grain, plaster, linen, brushed metal, water under a low light give a ground depth that no shadow under a card gives. `assets.mjs material` finds CC0 scans; the kit's `raking-light` lights one by the pointer or the scroll. Quietly: text has to stay easy to read.

A photograph can be engraved, cut from paper, printed in two inks, developed; a word can be carved, cast or pressed; the page itself can be a sheet with a watermark. What each looks like, how it is made, whom it suits and when it breaks: [surfaces](surfaces.md).
