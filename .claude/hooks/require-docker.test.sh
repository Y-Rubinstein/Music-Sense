#!/usr/bin/env bash
# Tests for require-docker.sh. Run: bash .claude/hooks/require-docker.test.sh
cd "$(dirname "$0")" || exit 1
fail=0

run() { # $1 = raw JSON-escaped command
  printf '{"tool_name":"Bash","tool_input":{"command":"%s","description":"npm test"}}' "$1" |
    bash ./require-docker.sh 2>/dev/null
}
expect() { # $1 = expected exit code, $2 = command
  run "$2"; local got=$?
  if [ "$got" -ne "$1" ]; then echo "FAIL (want $1, got $got): $2"; fail=1; fi
}

# Must block
expect 2 'npm test'
expect 2 'npx vitest run'
expect 2 'cd src && npm run build'
expect 2 'FOO=1 npm ci'
expect 2 'git status; node -e 1'
expect 2 '/c/nodejs/npm.cmd -v'
expect 2 'npm.cmd install'
expect 2 'echo $(npx tsc)'
expect 2 'ls\nvitest'
expect 2 'sudo yarn'
expect 2 'ls | vite build'
expect 2 'cat <<EOF\nhello\nEOF\nnpm test'

# Must allow
expect 0 'docker compose run --rm app npm test'
expect 0 'docker compose run --rm app npx vitest run'
expect 0 'git commit -m \"fix; npm stuff && node\"'
expect 0 "echo 'a && npm test'"
expect 0 'grep -r npm src'
expect 0 'cat package.json | grep vitest'
expect 0 'ls node_modules'
expect 0 'docker compose up -d && docker compose logs'
expect 0 'git commit -F - <<\"EOF\"\nfix: x\n\nnpm test now runs in docker\nEOF'
expect 0 'cat <<EOF\nnpm install\nEOF'
expect 0 ''

[ $fail -eq 0 ] && echo "all passed"
exit $fail
