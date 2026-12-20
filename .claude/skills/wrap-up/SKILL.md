---
name: wrap-up
description: Closes a stage in PLAN.md — runs tests and the build in Docker, verifies acceptance criteria, runs the reviewers, prepares a demo and proposes a commit.
argument-hint: <stage number>
disable-model-invocation: true
---

# /wrap-up — closing a stage

The stage: **$ARGUMENTS**

1. If `package.json` changed in this stage — first run `docker compose run --rm app npm ci`.
2. Run:
   - `docker compose run --rm app npm test`
   - `docker compose run --rm app npm run build`
   - <lint / typecheck, if defined>
   If anything fails — stop, show the error and suggest a fix. Do not continue.
3. Check in PLAN.md that all the stage's tasks are marked `[x]`. An open task — report it and stop.
4. Go over all the stage's specs in `specs/stage-<N>/`. For each acceptance criterion, state which test covers it. A criterion without a test — report it.
5. Run the agents:
   - `decision-checker` on all the stage's changes.
   - In a stage with UI — also `ui-reviewer`.
   - <additional reviewers by stage type>
6. Show the user a summary (in Hebrew):
   - What was built, test results, the agents' findings.
   - How to demo it (a command or what to open in the browser), and the ✋ checkpoint defined for the stage in PLAN.
7. **Stop and wait for explicit approval.**
8. Only after approval:
   - Update the status of the stage's specs to "approved".
   - Propose a commit message in conventional commits style (e.g. `feat(stage-N): <what was added>`), by the same rules as in `/changes`, and commit only after the user approves it.
