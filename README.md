# Care Completion OS

Static prototype for navigator care-completion workflows and admin performance/agent views.

## Quick start

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) for the navigator queue,
[http://localhost:3000/Admin.html](http://localhost:3000/Admin.html) for admin, or
[http://localhost:3000/Portfolio.html](http://localhost:3000/Portfolio.html) for the portfolio dashboard.

## Project layout

| File | Purpose |
|------|---------|
| `index.html` | Navigator queue UI (self-contained bundle) |
| `Admin.html` | Admin Performance & Agent UI (self-contained bundle) |
| `Portfolio.html` | Equity portfolio dashboard (self-contained, no dependencies) |
| `scripts/fetch-market-data.mjs` | Pulls daily closes and dividends for the portfolio tickers |
| `scripts/build-portfolio.mjs` | Rebuilds the dataset embedded in `Portfolio.html` |
| `.cursor/environment.json` | Cloud Agent install/start/port config |

No build step is required. `index.html` and `Admin.html` unpack their React app assets in the browser;
`Portfolio.html` is plain HTML, CSS and JavaScript with its data inlined.

## Portfolio dashboard

A ~$400M concentrated compute book: NVIDIA, Microsoft, Apple, Alphabet, Broadcom, TSMC, Meta, Amazon,
ASML, AMD, Micron and Arm, plus a treasury cash sleeve.

- Value chart with 1M–2Y ranges, hover readout and a cost-basis reference line
- Allocation donut, theme and domicile exposure, concentration and income panels
- Sortable holdings table with editable share counts (persisted per browser), tax-lot detail and CSV export
- A "Targets & drift" view that sizes the trades needed to return to mandate weights

Prices are real daily closes; the share counts, tax lots and cash balance are modeled. To refresh the marks:

```bash
node scripts/fetch-market-data.mjs > scripts/market-data.json
node scripts/build-portfolio.mjs
```
