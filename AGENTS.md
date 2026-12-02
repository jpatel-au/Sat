# Care Completion OS (Sat)

Static React prototype shipped as self-contained HTML bundles.

## Pages

- `index.html` — Navigator queue ("At Risk of Never Receiving Care")
- `Admin.html` — Admin Performance & Agent views
- `Portfolio.html` — Equity portfolio dashboard (separate prototype, no React/bundler)

## Run locally / in this VM

```bash
npm start
```

Then open:

- http://localhost:3000/
- http://localhost:3000/Admin.html
- http://localhost:3000/Portfolio.html

## Smoke check

```bash
npm run smoke
```

## Notes for agents

- These pages unpack in-browser from embedded gzip/base64 assets. Prefer serving over HTTP (not `file://`) so Babel blob scripts load correctly.
- Cross-links: navigator → `Admin.html`, admin → `index.html`.
- Sample domain data lives inside the bundles (`window.CCOS_DATA`); there is no backend yet.
- `Portfolio.html` is independent of the care-completion bundles: vanilla JS, hand-rolled SVG charts, and
  a dataset inlined in the `#portfolio-data` script tag. Regenerate that dataset with
  `node scripts/fetch-market-data.mjs > scripts/market-data.json && node scripts/build-portfolio.mjs`
  rather than editing the JSON by hand.
