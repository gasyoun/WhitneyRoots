# CLAUDE.md

WhitneyRoots digitizes William Dwight Whitney's *The Roots, Verb-forms and
Primary Derivatives of the Sanskrit Language* into structured data and a
state-driven web app ([live](https://gasyoun.github.io/WhitneyRoots/)). Two
halves: a Python pipeline under `scripts/` and a vanilla-JS front end under `src/`.

- Org conventions: [`../CLAUDE.md`](https://github.com/gasyoun/github-spine/blob/main/CLAUDE.md)
- Encodings / corpus primer: [Sanskrit context primer](https://github.com/gasyoun/github-spine/blob/main/SANSKRIT_CONTEXT_PRIMER.md)
- [`scripts/sanskrit_util.py`](https://github.com/gasyoun/WhitneyRoots/blob/main/scripts/sanskrit_util.py) is the **canonical donor** other repos' `sanskrit_util.py` shims re-export — read [`SHARED_CODE.md`](https://github.com/gasyoun/github-spine/blob/main/SHARED_CODE.md) before changing its behaviour.
- Pipeline stage order: [`.ai_state.md`](https://github.com/gasyoun/WhitneyRoots/blob/main/.ai_state.md)
- Build front-end bundle after any `src/` edit: `node scripts/bundle.js` (verified by `tests/test_bundle_freshness.py`).

## Key paths

| Path | Purpose |
|---|---|
| `src/core/` · `src/utils/linguistics.js` | JS state, hash router (`#v1/roots/list`), IAST/Devanagari helpers |
| `src/app_data.json` | Primary lexicon (root, meaning, gaṇa) |
| `v3_app.js` | **Generated** bundle — never hand-edit |
| `scripts/dcs/` · `scripts/wikisource/` | Verification / fetch families |
| `crosswalk/` | MW↔Whitney outputs |
| `docs/DECISIONS_NEEDED.md` · `docs/PPP_APPARATUS_BLEED_WORKLIST.md` | Live queues |
| `Whitney_Transition_Runbook.md` | Pointer stub → `docs/BUILD_MANUAL.md` |

## Domain hazards & do-not-touch

- **Root-class labels are revert-prone** (Phase 8 reverted 120/139 empirical adds). Do not hand-edit `app_data.json` class fields without DCS cross-check.
- **Residual homonym groups** are a lexical-semantic problem (`token_disambiguate.py`), not a morphology-tool gap. Do not re-pilot vidyut / ND-SWSMP without new evidence.
- **`sanskrit-util iast_to_devanagari`** composes `to_slp1()` → `slp1_to_devanagari()` internally (virāma/mātrā aware) — call it directly.
- **Overlay writer lock (H2892):** Do not set `ALLOW_OVERLAY_WIPE=1` to make a command "work". Setting it means this run is meant to rewrite a reviewed file (`src/app_data.json`, `crosswalk/roots.csv`, `crosswalk/alignment_review.json`) and re-pin `data/integrity/whitney_roots.pin.json` with a reason in the same commit; otherwise write a new artifact beside the reviewed file.
- **Do not touch:** `v3_app.js` (generated), `Whitney_Transition_Runbook.md` (stub), `detailed_conflict_triage.md` / `candidates_for_addition.md` (historical-only), `Tolchelnikov/` (authored educational guides, not generated).
- **Danger facts:** [Uprava DANGER_FACTS.md](https://github.com/gasyoun/Uprava/blob/main/DANGER_FACTS.md) and the generated block of [AGENTS.md](https://github.com/gasyoun/WhitneyRoots/blob/main/AGENTS.md).
- **Memory store:** [`.claude/projects/WhitneyRoots/memory/`](https://github.com/gasyoun/WhitneyRoots/tree/main/.claude/projects/WhitneyRoots/memory) (index in `MEMORY.md`).

_Dr. Mārcis Gasūns_
