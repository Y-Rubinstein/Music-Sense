---
paths: ["src/<core>/**"]
---
# Core logic rules

- Functions as pure as possible: no UI, no DOM, no network access (exceptions — listed here by name).
- Constants and user-facing text are kept in one place, not scattered through the logic.
- Every function returns a defined result even for unexpected input (empty, invalid, boundary values).
- <more rules derived from the decisions>
