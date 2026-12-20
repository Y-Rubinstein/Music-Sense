#!/usr/bin/env bash
# PreToolUse hook (Edit|Write|NotebookEdit|Bash): changes to Claude's context
# files need the user's explicit approval — Claude may not change them alone.
# Protected: CLAUDE.md, CLAUDE.local.md, DECISIONS.md, PLAN.md, .mcp.json,
# and anything under a .claude/ directory (settings, hooks, agents, skills,
# rules, and the auto-memory in ~/.claude/projects/.../memory).
# Returns permissionDecision "ask", so a permission prompt is always shown,
# even in auto mode. Pure bash on purpose: must not depend on node/jq.

input=$(cat)

json_field() { # $1 = field name; prints the JSON string value (escapes kept)
  printf '%s' "$input" | grep -oE "\"$1\"[[:space:]]*:[[:space:]]*\"(\\\\.|[^\"\\\\])*\"" | head -n 1 |
    sed -E "s/^\"$1\"[[:space:]]*:[[:space:]]*\"//; s/\"\$//"
}

ask() { # $1 = what is being changed
  local reason="Changing context file(s) ($1) requires the user's approval."
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"%s"}}\n' \
    "${reason//\"/\'}"
  exit 0
}

tool=$(json_field tool_name)

# Lower-case, JSON "\\" → "/", Windows "\" → "/".
normalize() { printf '%s' "$1" | sed -E 's#\\\\#/#g; s#\\#/#g' | tr '[:upper:]' '[:lower:]'; }

protected_path='(^|/)((claude|claude\.local|decisions|plan)\.md|\.mcp\.json)$|(^|/)\.claude(/|$)'

case "$tool" in
  Edit | Write | MultiEdit | NotebookEdit)
    path=$(json_field file_path)
    [ -z "$path" ] && path=$(json_field notebook_path)
    p=$(normalize "$path")
    [[ "$p" =~ $protected_path ]] && ask "${path##*[/\\]}"
    ;;
  Bash)
    cmd=$(normalize "$(json_field command)")
    [ -z "$cmd" ] && exit 0
    mention='(^|[^a-z0-9_.-])((claude|claude\.local|decisions|plan)\.md|\.mcp\.json|\.claude(/|[^a-z0-9_.-]|$))'
    [[ "$cmd" =~ $mention ]] || exit 0
    # Drop harmless redirections before looking for writes.
    cmd=$(printf '%s' "$cmd" | sed -E 's#[0-9]*>&[0-9]##g; s#[0-9&]*>>?[[:space:]]*/dev/null##g')
    writes='>|(^|[^a-z0-9_-])(sed[[:space:]]+(-[a-z]*[[:space:]]+)*-i|perl[[:space:]]+-[a-z]*i|tee|mv|cp|rm|rmdir|truncate|touch|ln|chmod|install|dd|unlink)([[:space:]]|$)|git[[:space:]]+(checkout|restore|reset|rm|mv|stash|clean|apply)([[:space:]]|$)'
    [[ "$cmd" =~ $writes ]] && ask "via Bash"
    ;;
esac

exit 0
