---
paths: ["src/**/*.test.ts", "src/**/*.test.tsx"]
---
# Testing rules

- <the test tool, e.g. Vitest with globals. Components: Testing Library, by role and text, no snapshots.>
- Tests are derived from the spec and DECISIONS, not from the implementation. Every `describe` names the decision number or spec section.
- Tests are never deleted or weakened to make them pass. A test that looks wrong — stop and check it against the spec.
- Running: `docker compose run --rm app npm test`.
