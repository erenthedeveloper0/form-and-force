# Known issues

What is wrong or limited, and known. Fixed things are in the [changelog](../../CHANGELOG.md).

## The method

| What | Note |
|---|---|
| The comparison with Claude alone is small: a few briefs, one run each, judged by a model. It was made with 0.6.0; the versions since have none | [Evaluation](evaluation.md) says exactly what was done |
| The model marks its own pages too kindly | A fresh agent with only the pictures sees more. The skill offers it and does not start one uninvited |
| Pages with a large scene are heavy | Three.js alone is about 180 KB compressed. The scene should be worth it |

## Tools

| Where | What happens | What to do |
|---|---|---|
| `library.mjs look`, `film` | Some sites refuse automated visits, or show a loader or a notice. A film shows what happens by itself and by scrolling, not what answers a hand | The message says so. Add a screenshot by hand, or open the site |
| `kit.mjs find`, `library.mjs find` | They compare words, not meanings. Of twelve new needs that the kit has a part for, it put the right one first in 8 and said "nothing" in 4; named it under "Further off" each time | Read the names under "Further off", or ask again by what one sees |
| `assets.mjs search` | Openverse allows a limited number of searches a day without a key, and Wikimedia Commons refuses several at once | The message says so, and the WordPress Photo Directory answers in the meantime. Search one after another, or with `--source wordpress` |
| `look.mjs` | Words over pictures, film and canvas are measured in the moment that was photographed, and reported only when they are clearly unreadable. Words covered by another painted block are not found | Look at the picture. For a ground that changes, film it |
| `look.mjs` | A very long pinned scene is shown in a few stops | `motion_strip.mjs --trigger scroll:…` shows it in detail |
| `motion_strip.mjs` | A strip of a page load begins when the server answers. When many run at once, one can miss an entrance | One moment at a time, or a longer `--span` |
| `kit.mjs check` | On a busy machine a picture in a long gallery can still be arriving when the page is read, and is reported as hidden | Run it again by itself |
| `audit_page.mjs` | Words covered by a coloured panel are not found, only words under pictures, film, canvas and drawings | Look at the picture |
| `activate.mjs` | It reads keywords, mostly English, and leaves the decision to the model | Call the skill by name |
| Three.js in the kit | Its module build is loaded without an integrity hash, because the CDN's build has none | Serve your own copy: `configure({ THREE, GLTFLoader })` |

## Tests

| Where | What | Note |
|---|---|---|
| `test_rendered_tools.MotionStrip` | The test of a short movement between two pictures can miss it while other browser tests run beside it | Run it alone before looking for a fault |
| The browser suites | Several minutes in total, and not in CI | Their classes can run beside each other |
| Windows | Not tested | |
