---
name: changes
description: Summarizes the changes not yet committed — what changed, why, what to check and which commit message fits. Read-only until approval. Use before a commit, or to see what was done since the last commit.
argument-hint: "[staged] — only the changes already staged"
disable-model-invocation: true
---

# /changes — summary of changes before a commit

Mode: **$ARGUMENTS** (empty = all changes in the working tree; `staged` = only what is staged)

This skill **does not modify files or run tests**. It only reads and summarizes. Tests and the build run in `/wrap-up`.

## Language — binding rule
- **Everything written to the user — in Hebrew**: the summary, warnings, questions and the report after the commit.
- **Only the commit message itself — in English**, inside a code block.
- File names, commands and identifiers stay as they are.

## 1. Gather
Run in parallel:
- `git status --short`
- `git diff --stat` (or `git diff --cached --stat` in `staged` mode)
- `git diff` (or `git diff --cached`) — if it is very long, read it per file.
- `git log --oneline -5` — to match the message style.

New untracked files (`??`) — read them directly, they do not appear in the diff.
If there are no changes at all — say so and stop.

## 2. Threshold checks — report, don't fix
- **Secrets:** `.env`, `credentials`, keys or tokens inside the diff, `.claude/settings.local.json`. If found — a warning at the top of the summary.
- **Leftovers:** `console.log`, `debugger`, `.only(` in tests, large commented-out code, a new `TODO`.
- **Documents vs. code:** if code changed in <the core logic folders> and there is no matching change in a spec or in DECISIONS.md — point it out (order of authority: document first, code after).
- **Mixing:** if the changes belong to two different topics — suggest splitting into two commits, and say which files go to which.

## 3. The summary for the user
In Hebrew, in this format:

```
### מה השתנה
- <file or group of files> — <what changed, in one sentence>

### למה
<one or two sentences. If the change implements a decision or a spec — give the number or the file.>

### שימי לב
<findings from step 2. If none — "לא נמצא דבר חריג.">

### הודעת commit מוצעת
<subject>

<optional body>
```

Message rules:
- **In English**, conventional commits style: `feat(scope):`, `fix:`, `refactor:`, `test:`, `docs:`, `style:`, `chore:`.
- Subject line up to 72 characters, present tense and imperative (`add`, not `added`).
- A body only when it adds information: a short bullet list of what and why.
- If there is a relevant decision — `decision N` in the message body.

## 4. Stop
**Do not commit.** Ask whether to use the message as is, change it, or split.
Only after explicit approval: `git add` for the relevant files only (not `git add -A`), then commit with the approved message.

## 5. After the commit
A short report **in Hebrew**, without repeating the summary:
```
נכנס כ-commit <hash> בענף <branch>. <נשאר / לא נשאר> משהו מחוץ ל-commit. לא בוצע push.
```
Do not suggest a push or PR on your own initiative — that is a separate step.
