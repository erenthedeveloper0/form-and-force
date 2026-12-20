# VisionPilot

A complete site made with Form & Force 0.5.1 from one sentence: "Make me a website for VisionPilot." It is the worked example for the concept stage: the idea, the records behind it, the page and the jury.

VisionPilot's facts are assumptions, and the page says so where it matters. No customer, figure or claim about the company is real.

## Look at it

```bash
python3 -m http.server 8123 --directory examples/visionpilot/site
```

Then open `http://localhost:8123/`. It needs no build step and loads nothing from another server.

## What is here

| Path | Holds |
|---|---|
| `site/` | The page: HTML, CSS, two scripts, and the typefaces (Anton and Public Sans, SIL OFL 1.1) |
| `.ff/direction.json`, `.ff/concepts.json` | The facts, thirteen seeds and three treatments |
| `.ff/critic.json` | The cold critic's marks: 80, 51 and 47, against a bar of 70 |
| `.ff/proposal.json`, `.ff/plan.json` | Type, palette, motion and imagery for each treatment, and the plan made from them |
| `.ff/sketches/` | The three sketches. A was built |
| `.ff/interactions.json` | What the interaction check operates |
| `.ff/jury.json` | The jury's record: the marks, what each one points at, and thirteen findings |

## The jury

78.5 of 100 in the first of two rounds, where 86 ships. The verdict is REWORK. The juror had a fresh context and had never seen the concepts or the critic's marks.

| | |
|---|---|
| Strongest | The idea (12 of 14) and the movement (12 of 14): the V that becomes a road when the view drops into the seat |
| Weakest | Typography (4 of 6), and three parts at the lowest mark that can ship: composition, components, specificity |
| What sets the verdict | No screen before the form says who VisionPilot is for or which vehicles it steers. Four of ten screens go to one movement. The largest figures are about something the page says is not the product |
| Also serious | The camera claim on the first screen has no sample note. The lettering inside the V is soft. The comma after "SEAT" touches the line below |

The page is left as it was judged, so the record describes what is here. The finish gate passes everything except the jury. The evidence pictures the record names are not in the repository; the tools make them again.

## Restored

The first copy lived in a temporary folder, and a restart cleared it on 2026-12-19 before it was committed. This copy was made by replaying the recorded commands of the session that built it. The page's source, the concepts, the critic's marks and the colours are the recorded ones. Two things could not be restored: the random seed of the run, which was never printed (`"seed": "lost"` in `.ff/request.json`), and the rendered evidence, which is made again from this source.
