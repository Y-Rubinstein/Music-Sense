---
name: spec
description: Writes a spec for a task from PLAN.md before building starts — the "briefing" step. Use when starting a new task from the plan or when a briefing is requested.
argument-hint: <task name>
---

# /spec — task briefing

The task: **$ARGUMENTS**

1. Find the task in [PLAN.md](../../../PLAN.md) and determine the stage number.
2. Read [DECISIONS.md](../../../DECISIONS.md) and identify every decision the task relies on (only the last one in a "Replaced by:" chain is in force).
3. Check which files already exist and what the task depends on.
4. Write `specs/stage-<N>/<task>.md` following [template.md](template.md).
   - "What and why" — no implementation details.
   - Testable acceptance criteria: each one can be turned into an automated test.
   - Every requirement points to a decision number.
5. Anything not defined by the decisions — **do not invent it**. Record it under "Open questions".
6. Run the `spec-reviewer` agent on the spec and fix wording and coverage findings. A finding that needs a decision — move it to "Open questions".
7. Show the user a short summary: main requirements, what `spec-reviewer` found and what was fixed, and open questions. **Stop and wait for approval.** No code is written at this step.
