# Research

The evidence behind the Form & Force skill. Nothing in this folder ships in the plugin's skill package. It documents why the skill says what it says.

| File | Contents |
|---|---|
| [REFERENCE_STUDY.md](REFERENCE_STUDY.md) | How the library of reference screens was made, and what its 54 sites have in common, measured (0.6). |
| [RESEARCH_LEDGER.md](RESEARCH_LEDGER.md) | Every source read or measured: question, finding, verification status, and the skill file it shaped. |
| [REFERENCE_CORPUS.md](REFERENCE_CORPUS.md) | 21 rendered reference sites analysed on 12 fields, plus the three seed references that no longer run. |
| [ANTI_SLOP_TAXONOMY.md](ANTI_SLOP_TAXONOMY.md) | Classification of generic-design failure patterns. |
| [TECHNICAL_FOUNDATIONS.md](TECHNICAL_FOUNDATIONS.md) | Motion, accessibility and performance foundations. |
| [CREATIVE_METHOD.md](CREATIVE_METHOD.md) | Why the 0.2.0 method replaced the concept engine: the diagnosis, the mechanism for each cause, what was learned from other projects and what was left, and what is unproven. |
| [DESIGN_INTELLIGENCE.md](DESIGN_INTELLIGENCE.md) | Why 0.3 added the subject model, narrative cards, the direction check, the structural signature, the uniqueness gate and the scored jury: the diagnosis of 0.2.3, Taste read from its source with a comparative matrix, the signature's calibration on fixtures, and the scoring tension. |
| [INSTRUMENT_CALIBRATION.md](INSTRUMENT_CALIBRATION.md) | The design-facts instrument measured on 19 reference sites and 11 templates: what separated them, what did not, what was changed, and what it cannot see. |
| [SITE_STUDY.md](SITE_STUDY.md) | Twelve award-recognised sites studied whole, section by section: where each spends its idea, what it keeps conventional, and where the audit could not see (0.4). |
| [COMPONENT_RESEARCH.md](COMPONENT_RESEARCH.md) | How a premium component resource structures interactive components, from its public pages only, within its licence: families, behaviours, gaps, and what the skill took (0.4). |
| [EXECUTION_STUDY.md](EXECUTION_STUDY.md) | Why 0.4.0 built the same page as no skill at all: real sessions measured (activation 0 of 12, then 12 of 12 with a hook; one brief across four setups), eight root causes, Taste read from its source at a pinned commit, what 0.5 does about each cause, the retrieval benchmark, and what is not proven (0.5). |
| [CONCEPT_RESEARCH.md](CONCEPT_RESEARCH.md) | How strong sites turn one brand fact into one idea: examples sorted by what their hero is, the fifteen moves that produce such ideas, the moves that are used up, how openings and journeys carry an idea, and the engines that came up most (0.5.1). |
| [TASTE_RESEARCH.md](TASTE_RESEARCH.md) | What taste is made of and what can be checked: essays, studios, craft numbers with their sources, studies of judging, why pages made by models look alike, and where each borrowed relationship was studied (0.5.1). |
| [FLOW_RESEARCH.md](FLOW_RESEARCH.md) | How strong sites are composed as one piece: arcs, signatures, hand-offs, previs, pace and material, and what the first scored build got wrong (0.5.1). |
| [RESEARCH_GAPS.md](RESEARCH_GAPS.md) | What the research could not establish. |
| [SOURCE_STATUS.md](SOURCE_STATUS.md) | Verification status of inaccessible or partly accessible sources, with dates and what was inspected. |
| `captures/<site>/report.json` | Measured output of `skills/form-and-force/scripts/audit_page.mjs` for each corpus site. |

The studies are records of their time. Those up to 0.5.3 explain a method of stages, scores and gates that 0.6.0 removed, and name tools and files that are no longer here; their links lead to the version they describe. Why it was removed is in [decisions](../docs/development/decisions.md). What they found about sites, sources and activation still holds.

## How claims are labelled

The ledger uses **Verified**, **Inferred** and **Disputed**. [SOURCE_STATUS.md](SOURCE_STATUS.md) adds labels for sources that are archived, partly accessible or inaccessible. An observation from a screenshot is never reported as observed behaviour.

## Updating the research

1. Record each new source in the ledger with its date, type and verification status.
2. Run `python3 tooling/check_external_links.py --report link-audit.md` to audit external links. A failed check is a prompt for manual review. Before removing provenance, look for an official successor page or an archived copy, and record the outcome in [SOURCE_STATUS.md](SOURCE_STATUS.md).
3. Run `python3 tooling/validate_repository.py` to confirm internal links still resolve.

## Third-party material

Names, scores, quotations and descriptions of other people's work are cited for research and commentary, with links to their sources. They are not covered by this repository's MIT license, and trademarks belong to their owners.

Screenshots and contact sheets of third-party websites (`captures/*/sheet.jpg`) are excluded by `.gitignore` and are not redistributed. Regenerate them locally with `audit_page.mjs` if you need them. The validator rejects image, video and font files that lack recorded license provenance.
