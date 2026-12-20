#!/usr/bin/env bash
# Tests for protect-context.sh. Run: bash .claude/hooks/protect-context.test.sh
cd "$(dirname "$0")" || exit 1
fail=0

check() { # $1 = want (ask|allow), $2 = JSON input
  local out got
  out=$(printf '%s' "$2" | bash ./protect-context.sh 2>/dev/null)
  if printf '%s' "$out" | grep -q '"permissionDecision":"ask"'; then got=ask; else got=allow; fi
  if [ "$got" != "$1" ]; then echo "FAIL (want $1, got $got): $2"; fail=1; fi
}
edit() { check "$1" "{\"tool_name\":\"${3:-Edit}\",\"tool_input\":{\"file_path\":\"$2\",\"old_string\":\"a\"}}"; }
bash_cmd() { check "$1" "{\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"$2\"}}"; }

# File tools — must ask
edit ask 'c:\\Users\\YLandau\\Projects\\Music-Sense\\CLAUDE.md'
edit ask 'c:\\Users\\YLandau\\Projects\\Music-Sense\\DECISIONS.md' Write
edit ask '/repo/PLAN.md'
edit ask '/repo/CLAUDE.local.md'
edit ask '/repo/.mcp.json'
edit ask 'c:\\Users\\YLandau\\Projects\\Music-Sense\\.claude\\settings.json'
edit ask '/repo/.claude/hooks/require-docker.sh'
edit ask '/repo/.claude/skills/spec/SKILL.md' Write
edit ask 'C:\\Users\\YLandau\\.claude\\projects\\x\\memory\\MEMORY.md' Write
edit ask '/repo/src/claude.md'

# File tools — must allow
edit allow 'c:\\Users\\YLandau\\Projects\\Music-Sense\\src\\lab.js'
edit allow '/repo/specs/lab.md' Write
edit allow '/repo/README.md'
edit allow '/repo/MYPLAN.md'
edit allow '/repo/not.claude/x.js'
check allow '{"tool_name":"Read","tool_input":{"file_path":"/repo/CLAUDE.md"}}'

# Bash — must ask
bash_cmd ask 'echo x >> DECISIONS.md'
bash_cmd ask 'sed -i s/a/b/ CLAUDE.md'
bash_cmd ask 'rm .claude/hooks/require-docker.sh'
bash_cmd ask 'mv PLAN.md old.md'
bash_cmd ask 'cat > .claude/settings.json <<EOF\n{}\nEOF'
bash_cmd ask 'git checkout -- CLAUDE.md'
bash_cmd ask 'printf x | tee .mcp.json'

# Bash — must allow
bash_cmd allow 'cat CLAUDE.md'
bash_cmd allow 'grep -n hook DECISIONS.md'
bash_cmd allow 'bash .claude/hooks/require-docker.test.sh'
bash_cmd allow 'cat .claude/settings.json 2>/dev/null'
bash_cmd allow 'cat CLAUDE.md > /dev/null 2>&1'
bash_cmd allow 'echo hi > out.txt'
bash_cmd allow 'git diff CLAUDE.md'
bash_cmd allow 'rm dist/lab.js'

[ $fail -eq 0 ] && echo "all passed"
exit $fail
