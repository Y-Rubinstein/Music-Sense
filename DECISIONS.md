# Decision log

Each decision: what was decided, and why. A new decision that changes an old one is added at the bottom and states what it replaces.
The only edit allowed to an existing decision: adding a line `*Replaced by:* decision X`.

---

## Way of working

**1. Spec-driven work: DECISIONS → spec → code.**
Every task starts with a spec that points to the decisions. Anything not defined by the decisions is not invented — it is recorded as an open question.
*Why:* every line of code can be checked against a document, and mistakes are caught in the document rather than in the code.

**2. All Node tools run inside Docker only** (`docker compose run --rm app ...`).
Enforced by the hook `.claude/hooks/require-docker.sh`.
*Why:* the same environment on every machine and in CI, with nothing installed on the host.

**3. Work cycle: briefing → build → test → demo → approval → commit. The unit of approval and commit is a stage.**
Tests are written from the spec before the code, and are not weakened to make them pass.
*Why:* stopping for approval at every stage prevents work from piling up in the wrong direction.

**4. Commit messages in English, conventional commits style. Everything else — in Hebrew.**
*Why:* git history readable by tools and collaborators, and the repository and its description are in English.
*Replaced by:* decision 17

---

## The project

**5. The product: a Chrome extension for studio owners, for finding niggunim by feeling, occasion and style.**
A standalone product, unrelated to Dualin. First audience: a forum of studio owners, through a contact who will circulate a question.
*Why:* the problem (finding the right niggun in a large library) exists for a defined audience that can be reached directly.

**6. The model: CLAP (`Xenova/clap-htsat-unfused`, quantized, about 160MB), running in the browser through Transformers.js.**
Everything runs on the user's computer: no server, no running cost, and the audio never leaves the machine.
*Why:* privacy, and zero operating cost. CLAP compares audio to text, which is exactly what search needs.

**7. For each niggun only a summary is stored: name, location, tags and a vector of about 2KB. Audio files are not copied.**
*Why:* studio owners' computers are short on space anyway.

**8. Each niggun is analyzed in three fixed windows of exactly 10 seconds, at 20%, 50% and 80% of its length, and averaged.**
Nearly silent windows are filtered out. A niggun shorter than 10 seconds is padded by repeating it.
*Why:* consistency — the same niggun always gets the same tags. A window longer than 10 seconds would make the library pick a random window.

**9. A Hebrew tag dictionary, in three groups: feeling, occasion and style. Behind each tag are English musical descriptions.**
The dictionary (`src/dictionary.js`) is a draft, and its descriptions are corrected by someone from the field.
*Why:* this is the product's unique knowledge. CLAP understands sound, not context, so an occasion ("chuppah") is also described by how its music sounds.

**10. Free search in Hebrew: first look for a matching tag in the dictionary, and only if there is none — translate through the Chrome Translator API.**
Google Translate is not opened in a tab, and Google Cloud is not used.
*Why:* the Translator API is free, runs on the computer and needs no key. A tab is a fragile solution, and Cloud needs a server and a key.

**11. The model files and the runtime files (onnxruntime-web) are always packed inside the extension that reaches users (about 160MB).**
The extension does not go to the internet to load the model. The build takes the files from `models/Xenova/clap-htsat-unfused/`. Downloading on first use, when the files are missing, exists for development only.
*Why:* NetFree blocks `tokenizer.json` and the `.onnx` files, and users likely have filtering too. Chrome also does not allow an extension to load code from a CDN.

**12. The Docker environment is based on `node:22-slim`, not Alpine.**
*Why:* onnxruntime-node needs glibc, and `tools/verify-model.mjs` runs the model in Node.

**13. Percentages in the UI are computed with a softmax at a fixed scale (30). The export keeps the raw score.**
*Why:* the model does not come with its own scale. The value affects only the display, not the ranking.

**14. Deferred:**
- A shared library for all users — in the second version, after the tags prove reliable. Only with explicit consent, only for published niggunim, and without file paths.
- Duplicates and external drives — a follow-up feature that may sell the product because of the space problem.
- Payment — a payment service and a license key, with a free trial version. Requires a registered business (exempt or licensed dealer).

*Why:* first we need to confirm that tagging works and that there is demand.

**15. Analysis experiments (a whole niggun in 10-second windows, average vs. maximum, a timeline of tags) are built only after the model runs and has been checked.**
*Why:* until the model runs there is no way to know whether basic tagging works, and without that there is no point building comparison methods.

**16. Test tool: Vitest, running in Docker.**
*Why:* decision 3 requires tests before code. Vitest works with ES modules without configuration.

---

## Continuation of the log

**17. All project files are written in English. Commit messages stay in English, conventional commits style.**
This covers CLAUDE.md, DECISIONS.md, specs, everything under `.claude/` (agents, skills, rules, hooks), README and code comments. Existing files were translated without changing their meaning.
Not covered: text that users see in the extension (UI, the Hebrew tags and aliases in the dictionary) stays in Hebrew, and conversation with the user stays in Hebrew.
*Why:* Claude follows English instructions more precisely and they take less context; and collaborators and external tools can read the files, in the same language as the code and the commit history.
*Replaces:* decision 4

**18. The model files are obtained through GitHub Actions: a workflow downloads them from huggingface and publishes them as a release asset of the repository.**
The workflow is `.github/workflows/fetch-model.yml`. The release zip is extracted into `models/`, and the build bundles it as in decision 11. The files still pass through the content filter when downloaded from github.com; if it blocks them, the fallback is asking NetFree to open the huggingface files.
*Why:* there is no unfiltered computer available, and NetFree blocks the files on huggingface.co. A release also gives a fixed address for the files for the release build.
*Clarifies:* decision 11
