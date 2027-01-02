# The site's own pictures

What the landing page and the heads of the documentation show, apart from the kit's sample photographs and the examples' first screens, which are used from where they lie. Where each picture comes from is in `credits.json`; the landing page prints the credits from it, and a picture without one fails the build.

| Picture | Where it comes from |
|---|---|
| `deck`, `wake`, `baguettes`, `dough`, `frozen`, `loaf` | Photographs under CC0 1.0 from the WordPress Photo Directory, found with `assets.mjs`. `loaf` is cut out |
| `thumb`, `thumb-form` | A thumbprint in clay and its relief, computed; the clay is a CC0 scan from ambientCG (`examples/hark/site/img/credits.json`) |
| `changing` | A changing room behind ribbed glass, put together from the kit's sample photographs |
| `plan.svg` | The plan of an invented house, drawn for the page |
| `made-first`, `made-fault`, `made-after` | The swimming club's first screen in its first round, with the fault that was found in it, and as it stands, photographed |
| `strip-1` to `strip-4` | One moment of every entry of the kit, 28 to a strip |
| `atlas` | The names of the patterns in the component atlas, on one sheet |

`strips.json` is the order of the strips. It has to name every entry of the kit once, or the build stops. `picks.json` says which of the filmed moments is shown.

When the kit has changed:

```bash
node tooling/site_pictures.mjs film            # every entry, or only the ids that are named
node tooling/site_pictures.mjs strips
node tooling/site_pictures.mjs atlas           # when the component atlas has changed
```
