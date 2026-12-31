# Known issues

What is wrong or limited, and known. Fixed things are in the [changelog](../../CHANGELOG.md).

## The method

| What | Note |
|---|---|
| The comparison with Claude alone is small: a few briefs, one run each, judged by a model. It was made with 0.6.0; the versions since have none | [Evaluation](evaluation.md) says exactly what was done |
| 0.9.0 has not been shown to make better pages than 0.8.0. As first proposed it lost both pairs of a blind comparison; corrected, it won one, by little, on a brief that had been built before | [The numbers](evaluation.md#090-against-080). A second run of each brief would say more than anything else |
| The five pages of that comparison were none of them the usual site. But of four pages for a knife shop, one of them made by hand for 0.8.0, three are cut open by the visitor: what comes to the model first comes to it again | If the page you get is the usual one, say so: "This could be anybody's. Which three sites did you think of, and which is the one you are afraid of?" |
| Unguided, the kit was asked and not used: five pages of five took nothing from it. No session had been shown its pictures, which stood too far down in the answer. They stand first now, and whether that changes anything is not known. Nor did any session copy an experiment | Say it, if you want one: "Show me the strongest thing in the kit for this, moving, before you decide." |
| Whether the experiments of 0.9.0 make sessions think further is not known. Of the three sites made by hand with it one started from an experiment, two from nothing | If a page shows an experiment of the kit with another word on it, say so: "This is the kit's idea. What does *my* subject do?" |
| The model marks its own pages too kindly | A fresh agent with only the pictures sees more. The skill offers it and does not start one uninvited |
| Pages with a large scene are heavy | Three.js alone is about 180 KB compressed. The scene should be worth it |

## Tools

| Where | What happens | What to do |
|---|---|---|
| `library.mjs look`, `film` | Some sites refuse automated visits, or show a loader or a notice. A film shows what happens by itself and by scrolling, not what answers a hand | The message says so. Add a screenshot by hand, or open the site |
| `kit.mjs find`, `library.mjs find` | They compare words, not meanings. Of 33 new needs that the kit has a part for, the answer described the right one in 30 and put it first in 19; of 24 wishes for a whole experience, in 19 and 12. Asked for a direction, a subject with its verb and a feeling, `kit.mjs for` had the right entry among the first three for 13 of 26 new ones, where `find` had it for 6; the other half shows that the index is one maker's words. For the experiments there is only the number of whoever wrote them (44 of 48 wishes among the first three), and the first three wishes that came from work instead all missed, until the search was mended for them | Read what each line does and rank them yourself, or ask again by what one sees. For a direction, read the lines under the answer of `kit.mjs for`, and the whole list (`kit.mjs look`) |
| `library.mjs awwwards` | It reads the public lists only, because the site's search is closed to programs, and those lists favour what is new. A subject nobody files under a trade is found poorly, and the first search of a day takes about 15 seconds | Ask with the trade and the manner, or search the web for `site:awwwards.com/sites …` and give the address to `look` |
| `assets.mjs search` | Openverse allows a limited number of searches a day without a key, and Wikimedia Commons refuses several at once | The message says so, and the WordPress Photo Directory answers in the meantime. Search one after another, or with `--source wordpress` |
| `look.mjs` | Words over pictures, film and canvas are measured in the moment that was photographed, and reported only when they are clearly unreadable. Words covered by another painted block are not found | Look at the picture. For a ground that changes, film it |
| `look.mjs` | A join is shown in five moments and a long held scene in ten. That shows what one sees and not how evenly it runs, and what moves by itself or under a hand is not filmed | `motion_strip.mjs` for one movement, `audit_page.mjs` for uneven scrolling |
| `look.mjs` | DETAILS are measured in the settled page at 1440 px. An edge that a shape or a picture makes is not known to it, and an offset may be meant | Each is a question. On a phone, look |
| `look.mjs` | BUILT is read from the boxes of a screen. One picture that is cut into pieces side by side is called a row of pictures, and what is covered by something else may be counted | It is a hint about what is usual. The picture decides |
| `motion_strip.mjs` | A strip of a page load begins when the server answers. When many run at once, one can miss an entrance | One moment at a time, or a longer `--span` |
| `kit.mjs check` | On a busy machine a picture in a long gallery can still be arriving when the page is read, and is reported as hidden | Run it again by itself |
| The kit's experiments | Tried once: at two widths, with reduced motion, in Chromium. They load their typefaces from Google Fonts, several draw a large canvas on every frame, and they clean nothing up | Build your own from the thought. `show` names the weak point of each |
| `studio` with `wake()` | A scene that is woken goes on for a sixth of a second after the last call. Who changes it later without calling again sees nothing | Call `wake()` whenever something changes |
| `audit_page.mjs` | Words covered by a coloured panel are not found, only words under pictures, film, canvas and drawings | Look at the picture |
| `activate.mjs` | It reads keywords, mostly English, and leaves the decision to the model | Call the skill by name |
| Three.js in the kit | Its module build is loaded without an integrity hash, because the CDN's build has none | Serve your own copy: `configure({ THREE, GLTFLoader })` |

## Tests

| Where | What | Note |
|---|---|---|
| `test_rendered_tools.MotionStrip` | The test of a short movement between two pictures can miss it while other browser tests run beside it | Run it alone before looking for a fault |
| The browser suites | Several minutes in total, and not in CI | Their classes can run beside each other |
| Windows | Not tested | |
