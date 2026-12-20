# Plan

**Status:** draft — awaiting approval.

Each stage ends with `/wrap-up` and a ✋ checkpoint: the user approves before the next stage starts (decision 3).
Every task gets a spec in `specs/stage-<N>/` before it is built (decision 1).
Later stages are deliberately coarse; they are broken into tasks when their turn comes.

---

## Stage 0 — Foundation (done)

- [x] Docker environment, `node:22-slim` (decisions 2, 12)
- [x] Build into `dist/`, model bundled from `models/` when present (decision 11)
- [x] Lab page: analyze tracks, top tags per group, ✓/✗ marks, JSON/CSV export (decisions 6, 8, 9, 13)

---

## Stage 1 — The model runs, the lab is trustworthy

Goal: prove the existing lab actually works end-to-end, with tests under it.

- [ ] 1.1 Model files: run `.github/workflows/fetch-model.yml`, download `clap-htsat-unfused.zip` from the `model-clap-htsat-unfused` release and extract it into `models/`. If the filter blocks it — ask NetFree to open the huggingface files. (decisions 11, 18)
- [ ] 1.2 Test setup: install Vitest, add `npm test`, run in Docker. (decisions 2, 16)
- [ ] 1.3 Tests for the existing pure logic: windowing and silence check (`audio.js`), free-text tag lookup (`dictionary.js`), `normalize`/`cosine` (`model.js`). Written from a spec, not from the code. (decisions 3, 8, 9)
- [ ] 1.4 `tools/verify-model.mjs` passes in Docker on the bundled model.

✋ **Checkpoint:** the lab, loaded from `dist/` in Chrome with no internet access to huggingface, tags the synthetic test audio and exports a file.

---

## Stage 2 — Is the tagging any good?

Goal: decide, with real data, whether CLAP + the dictionary is good enough to build a product on. (decisions 9, 14, 15)

- [ ] 2.1 Test set: about 10 real niggunim covering all three groups. **User task.**
- [ ] 2.2 Dictionary review by someone from the field; corrections go into `dictionary.js`. **User task**, code changes by Claude.
- [ ] 2.3 Run the lab on the test set, mark ✓/✗, export.
- [ ] 2.4 Summary of the results per tag and per group, and a recorded decision: continue / fix the dictionary / try analysis experiments (stage 3).

✋ **Checkpoint:** a decision recorded in DECISIONS.md on whether tagging is reliable enough.

---

## Stage 3 — Analysis experiments (only if stage 2 calls for it)

Allowed only after stage 2 (decision 15). Candidates: whole niggun in 10-second windows, average vs. maximum, a timeline of tags per window in the lab.
Broken into tasks only if stage 2 ends with "try experiments".

---

## Stage 4 — The product: library and search

Goal: the user indexes her library once, then searches it. (decisions 5, 7, 10)

Rough tasks, to be refined:
- Choosing a library folder and indexing it, storing only a summary per niggun: name, location, tags, vector (decision 7).
- Search by tag, and free Hebrew search: dictionary first, then Chrome Translator API (decision 10).
- Results list with playback, linking to the file's location.
- Re-indexing new or changed files.

✋ **Checkpoint:** a full library is indexed and searched in Chrome.

---

## Stage 5 — Release to the first audience

Goal: get the extension to the studio owners' forum (decision 5), with the model packed inside (decision 11).

---

## Open questions

- Q1. Stage 2: what counts as "reliable enough" — is there a target (for example, share of ✓ marks), or is it the user's judgment?
- Q2. Stage 4: where the index is stored and how the library folder is accessed — not decided yet.
- Q3. Stage 5: how the extension is distributed (Chrome Web Store or loading a folder directly), given the ~160MB size — not decided yet.

Out of this plan (decision 14): a shared library, duplicates and external drives, payment.
