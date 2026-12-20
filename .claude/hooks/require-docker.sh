#!/usr/bin/env bash
# PreToolUse hook (Bash): blocks running Node tooling on the host.
# Decision 2 — everything runs inside Docker: `docker compose run --rm app npm ...`.
# Pure bash on purpose: must not depend on node/jq being installed.
# Exit 2 = block; stderr is shown to Claude as the reason.

input=$(cat)

# Extract tool_input.command (JSON string value, escapes kept as-is).
cmd=$(printf '%s' "$input" | grep -oE '"command"[[:space:]]*:[[:space:]]*"(\\.|[^"\\])*"' | head -n 1 |
  sed -E 's/^"command"[[:space:]]*:[[:space:]]*"//; s/"$//')
[ -z "$cmd" ] && exit 0

blocked='^(npm|npx|pnpm|pnpx|yarn|node|vite|vitest|tsc|eslint|prettier|corepack)$'

block() {
  cat >&2 <<EOF
Blocked (decision 2): do not run '$1' directly on the host — all Node tools run inside Docker.
Use instead, for example:
  docker compose run --rm app npm test
  docker compose run --rm app npm run build
  docker compose run --rm app npm install <pkg>
  docker compose run --rm app npx <tool> ...
The full list is in CLAUDE.md, section "Commands — Docker only".
EOF
  exit 2
}

check_segment() {
  local seg first name
  seg=$(printf '%s' "$1" | sed -E 's/^[[:space:]]+//')
  # Skip env assignments and transparent wrappers (sudo, env, time...).
  while [ -n "$seg" ]; do
    first=${seg%%[[:space:]]*}
    case "$first" in
      *=* | sudo | env | time | exec | command | nohup | \\*)
        [ "$first" = "$seg" ] && return 0
        seg=$(printf '%s' "${seg#"$first"}" | sed -E 's/^[[:space:]]+//')
        ;;
      *) break ;;
    esac
  done
  [ -z "$seg" ] && return 0

  name=${first##*/}   # basename of a full path
  name=${name%.cmd}
  name=${name%.exe}
  name=${name%.ps1}
  [[ "$name" =~ $blocked ]] && block "$name"
  return 0
}

heredoc_end=""
# JSON "\n" escapes are real line breaks in the command.
while IFS= read -r line; do
  # Inside a heredoc body: data, not commands.
  if [ -n "$heredoc_end" ]; then
    [ "$(printf '%s' "$line" | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//')" = "$heredoc_end" ] && heredoc_end=""
    continue
  fi

  # Heredoc start (terminator may be quoted: <<EOF, <<'EOF', <<\"EOF\").
  heredoc_re="<<-?[[:space:]]*(\\\\\"|')?([A-Za-z_]+)"
  [[ "$line" =~ $heredoc_re ]] && heredoc_end=${BASH_REMATCH[2]}

  # Blank out quoted strings (arguments, not commands): \"...\" and '...'.
  line=$(printf '%s' "$line" | sed -E 's/\\"([^\\]|\\[^"])*\\"/Q/g'" ; s/'[^']*'/Q/g")

  # Split into simple commands on ; & | ( ) ` and $( .
  while IFS= read -r seg; do
    check_segment "$seg"
  done <<< "$(printf '%s' "$line" | sed -E 's/(\$\(|[;&|()`])/\n/g')"
done <<< "${cmd//\\n/$'\n'}"

exit 0
