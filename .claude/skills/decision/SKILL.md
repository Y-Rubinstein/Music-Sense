---
name: decision
description: Records a new decision in the DECISIONS.md log with the correct numbering and format. Use when the user decides something new, changes an existing decision, or when an open question in a spec is closed.
argument-hint: <the decision, briefly>
---

# /decision — record a decision

The decision: **$ARGUMENTS**

1. Read [DECISIONS.md](../../../DECISIONS.md) and find the last number.
2. Check whether the decision changes, clarifies or contradicts an existing decision.
3. Add the decision **always at the end of the file**, with the next number, under the heading "## Continuation of the log".
4. Format:
   ```
   **<number>. <the decision in one bold sentence>.**
   <short details, if needed>
   *Why:* <the reason>
   *Replaces:* decision <X>   ← or "Clarifies:" / "Partly replaces:", only if relevant
   ```
   If the user did not give a reason — ask. A decision without a "why" is not recorded.
5. If the decision replaces or changes an old one, add one line at the end of the old one: `*Replaced by:* decision <number>`.
   **This is the only edit allowed to an existing decision.** Do not change its wording.
6. Check whether a spec in `specs/`, a task in PLAN.md, CLAUDE.md or files in `.claude/` are affected, and tell the user what needs updating.
