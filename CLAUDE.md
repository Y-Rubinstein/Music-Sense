# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## The project

A Chrome extension (Manifest V3) for searching niggunim by feeling, occasion and style. The CLAP model (`Xenova/clap-htsat-unfused`, quantized) runs in the browser through Transformers.js, with no server. The audio never leaves the machine.
**Current stage: the lab.** A test page that analyzes a folder of tracks, shows the top tags in each group, lets the tester mark ✓/✗, and exports JSON/CSV.

`DECISIONS.md` is binding. Before any change, check that it does not contradict an existing decision. A new decision is recorded through the `decision` skill.

## Language

All project files are in English (decision 17). User-facing extension text (UI, Hebrew tags and aliases in `dictionary.js`) stays in Hebrew. Talk to the user in Hebrew.

## Commands — Docker only

A hook (`.claude/hooks/require-docker.sh`) blocks running `npm`/`npx`/`node`/`vitest` etc. directly on the host (decision 2). Always go through `docker compose run --rm app ...`:

```sh
docker compose build
docker compose run --rm app npm ci
docker compose run --rm app npm run build              # → dist/, load in chrome://extensions → Load unpacked
docker compose run --rm app npm run test-audio         # synthetic WAV files in test-audio/
docker compose run --rm app node tools/verify-model.mjs # check the model in Node, without a browser
```

Tests: Vitest was decided on (decision 16), but it is not installed yet and there is no `test` script in `package.json`. Once installed, a single test: `docker compose run --rm app npx vitest run <path>`.
Hook tests: `bash .claude/hooks/require-docker.test.sh` and `bash .claude/hooks/protect-context.test.sh`.

Context files (CLAUDE.md, DECISIONS.md, PLAN.md, `.mcp.json`, everything under `.claude/`, and the auto-memory) are changed only with the user's approval: the hook `.claude/hooks/protect-context.sh` turns every such edit into a permission prompt.

## Architecture

- **Tagging pipeline:** `audio.js` decodes to 48kHz mono and cuts three fixed 10-second windows at 20%, 50% and 80% of the length (decision 8) → `model.js` embeds each window and averages → cosine comparison against the tag vectors → `lab.js` ranks within each group.
- **Tag vector** = the average of the embeddings of all the tag's English `prompts` in `dictionary.js`. The dictionary is a draft (decision 9): an occasion tag is described by how its music *sounds*, because CLAP does not understand context. Hebrew `aliases` are used by `findTagsInQuery` for free-text search.
- **Percentages in the UI:** softmax at a fixed scale of 30 (`SOFTMAX_SCALE` in `lab.js`), for display only. The export keeps the raw cosine (decision 13).
- **Model loading:** `build.mjs` copies the model files from `models/Xenova/clap-htsat-unfused/` (list in `tools/model-files.mjs`) into `dist/` and sets the `BUNDLED_MODEL` constant. Based on it, `model.js` loads locally (`chrome.runtime.getURL('models/')`) or downloads from huggingface. Downloading is for development only: NetFree blocks it, and for users the model is always packed in the extension (decision 11). `models/` is not in git.
- **MV3, no remote code:** the onnxruntime-web wasm files (asyncify build) are copied to `dist/ort/`, and `model.js` points to them in `wasmPaths`. The CSP allows `wasm-unsafe-eval`. When upgrading `@huggingface/transformers`, check that the wasm file names in `build.mjs` are still correct.
- `background.js` only opens `lab.html` in a tab. The esbuild entry points are `lab.js` and `background.js`. `manifest.json`, `lab.html` and `lab.css` are copied as-is.

## Way of working

- DECISIONS → spec → code (decision 1). Every task starts with a spec in `specs/` (the `spec` skill). Anything not defined by the decisions is not invented: record it as an open question.
- Cycle: briefing → build → test → demo → approval → commit. The unit of commit is a stage (decision 3).
- Tests are written from the spec and DECISIONS before the implementation (the `test-writer` agent). Tests are never deleted or weakened to make them pass.
- Commit messages: conventional commits.
- UI: the page is RTL, and code or English phrases get `dir="ltr"`. Every button needs text or an `aria-label`, dynamic feedback gets `role="status"`, and there is full keyboard navigation. After a UI change, run the `ui-reviewer` agent.
- Analysis experiments (whole niggun, average vs. maximum, timeline) are deferred until the model runs and has been checked (decision 15).
