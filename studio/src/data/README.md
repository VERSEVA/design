# Studio data

Generated, committed, read at build time.

- `tokens.json`: written by `scripts/tokens-model.mjs` from `tokens.css` + `themes/*.css`. Shape: `[{ name, family, dark, light, brands: { <slug>: { dark, light } } }]`.
- `routes.json`: hand-edited, the one routes table. Shape: `[{ path, label, group, title, description, proposed? }]`; titles 60 characters or fewer, descriptions 160 or fewer, `proposed` rows stay out of the router and sidebar. Read through `src/shell/routes-table.ts`.
