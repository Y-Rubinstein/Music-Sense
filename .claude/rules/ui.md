---
paths: ["src/**/*.tsx", "src/**/*.css"]
---
# UI and design rules (decisions <numbers>)

- **Colors and fonts** — only through the variables in `src/styles/tokens.css`. No hard-coded color values or font names in components.
- The design language: <name and short description>. Forbidden: <what the decisions ruled out>.
- The page is RTL. Every code snippet or English phrase gets `dir="ltr"`.
- Accessibility: every button has text or an `aria-label`, dynamic feedback has `role="status"`, full keyboard navigation.
- User-facing text in correct, standard Hebrew, in a <...> tone.
