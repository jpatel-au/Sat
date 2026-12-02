#!/usr/bin/env node
// Turns scripts/market-data.json into the dataset embedded in Portfolio.html.
// Usage: node scripts/fetch-market-data.mjs > scripts/market-data.json
//        node scripts/build-portfolio.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

const TOTAL_TARGET = 400_000_000;
const CASH_WEIGHT = 0.03;
const CASH_YIELD = 0.0412;

// Target weights are the mandate; share counts below are derived from them.
const HOLDINGS = [
  { symbol: 'NVDA', name: 'NVIDIA', sector: 'AI accelerators', country: 'United States', target: 0.16 },
  { symbol: 'MSFT', name: 'Microsoft', sector: 'Software & cloud', country: 'United States', target: 0.14 },
  { symbol: 'AAPL', name: 'Apple', sector: 'Consumer hardware', country: 'United States', target: 0.13 },
  { symbol: 'GOOGL', name: 'Alphabet', sector: 'Software & cloud', country: 'United States', target: 0.12 },
  { symbol: 'AVGO', name: 'Broadcom', sector: 'AI accelerators', country: 'United States', target: 0.10 },
  { symbol: 'TSM', name: 'TSMC', sector: 'Foundry & equipment', country: 'Taiwan', target: 0.09 },
  { symbol: 'META', name: 'Meta Platforms', sector: 'Software & cloud', country: 'United States', target: 0.06 },
  { symbol: 'AMZN', name: 'Amazon', sector: 'Software & cloud', country: 'United States', target: 0.06 },
  { symbol: 'ASML', name: 'ASML Holding', sector: 'Foundry & equipment', country: 'Netherlands', target: 0.04 },
  { symbol: 'AMD', name: 'Advanced Micro Devices', sector: 'AI accelerators', country: 'United States', target: 0.03 },
  { symbol: 'MU', name: 'Micron Technology', sector: 'Memory', country: 'United States', target: 0.025 },
  { symbol: 'ARM', name: 'Arm Holdings', sector: 'Semiconductor IP', country: 'United Kingdom', target: 0.015 },
];

// Each lot is [trading days back from today, share of the position].
const LOT_PLAN = {
  NVDA: [[470, 0.5], [250, 0.3], [70, 0.2]],
  MSFT: [[480, 0.6], [180, 0.4]],
  AAPL: [[455, 0.45], [300, 0.35], [95, 0.2]],
  GOOGL: [[430, 0.55], [205, 0.45]],
  AVGO: [[440, 0.5], [230, 0.3], [60, 0.2]],
  TSM: [[465, 0.6], [150, 0.4]],
  META: [[410, 0.7], [120, 0.3]],
  AMZN: [[425, 0.65], [165, 0.35]],
  ASML: [[390, 0.6], [110, 0.4]],
  AMD: [[300, 0.6], [85, 0.4]],
  MU: [[330, 0.7], [140, 0.3]],
  ARM: [[280, 1]],
};

const raw = JSON.parse(await readFile(new URL('./market-data.json', import.meta.url), 'utf8'));
const bySymbol = new Map(raw.series.map((s) => [s.symbol, s]));
const dates = raw.series[0].points.map((p) => p[0]);

const roundShares = (n) => Math.round(n / 100) * 100;

const lotIndex = (closes, daysBack) => Math.max(0, closes.length - 1 - daysBack);

// Positions are sized to the target weights at the prices paid, so today's weights have
// drifted with performance the way a real book does. A single scale factor then pulls the
// whole book to the mandate's size without disturbing the relative drift.
const sized = HOLDINGS.map((holding) => {
  const series = bySymbol.get(holding.symbol);
  if (!series) throw new Error(`missing series for ${holding.symbol}`);
  const closes = series.points.map((p) => Number(p[1].toFixed(2)));
  const plan = LOT_PLAN[holding.symbol];
  const planTotal = plan.reduce((sum, [, weight]) => sum + weight, 0);
  const blendedCost = plan.reduce(
    (sum, [daysBack, weight]) => sum + (closes[lotIndex(closes, daysBack)] * weight) / planTotal,
    0,
  );
  return { holding, series, closes, plan, planTotal, rawShares: (TOTAL_TARGET * holding.target) / blendedCost };
});

const investable = TOTAL_TARGET * (1 - CASH_WEIGHT);
const scale = investable / sized.reduce((sum, s) => sum + s.rawShares * s.closes[s.closes.length - 1], 0);

const positions = sized.map(({ holding, series, closes, plan, planTotal, rawShares }) => {
  // The last close is today's mark, so the history and the quote agree to the cent.
  const price = closes[closes.length - 1];
  const shares = roundShares(rawShares * scale);

  let assigned = 0;
  const lots = plan.map(([daysBack, weight], index) => {
    const idx = lotIndex(closes, daysBack);
    const lotShares = index === plan.length - 1
      ? shares - assigned
      : roundShares((shares * weight) / planTotal);
    assigned += lotShares;
    return { date: dates[idx], shares: lotShares, price: closes[idx] };
  });

  const ttmStart = dates[Math.max(0, dates.length - 253)];
  const dividendPerShare = series.dividends
    .filter(([date]) => date >= ttmStart)
    .reduce((sum, [, amount]) => sum + amount, 0);

  return {
    ...holding,
    shares,
    price,
    exchange: series.exchange,
    dividendPerShare: Number(dividendPerShare.toFixed(4)),
    lots,
    closes,
  };
});

const equityValue = positions.reduce((sum, p) => sum + p.shares * p.price, 0);
const cash = Number((TOTAL_TARGET * CASH_WEIGHT).toFixed(2));

const dataset = {
  asOf: raw.series[0].asOf,
  fetchedAt: raw.fetchedAt,
  account: {
    name: 'Core Compute Mandate',
    owner: 'Sat Family Office',
    custodian: 'Fidelity Prime',
    baseCurrency: 'USD',
    benchmark: 'Nasdaq-100 blend',
  },
  cash: { amount: cash, vehicle: 'Treasury money market (SGOV)', yield: CASH_YIELD },
  dates,
  positions: positions.map(({ closes, ...rest }) => ({ ...rest, closes })),
};

const dataJson = JSON.stringify(dataset);
const htmlPath = `${root}Portfolio.html`;
const html = await readFile(htmlPath, 'utf8');
const start = '<script id="portfolio-data" type="application/json">';
const end = '</scr' + 'ipt>';
const startIdx = html.indexOf(start);
if (startIdx === -1) throw new Error('portfolio-data script block not found in Portfolio.html');
const endIdx = html.indexOf(end, startIdx);
const next = html.slice(0, startIdx + start.length) + dataJson + html.slice(endIdx);
await writeFile(htmlPath, next);

console.log(`positions: ${positions.length}`);
console.log(`equity: $${equityValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`);
console.log(`cash:   $${cash.toLocaleString('en-US')}`);
console.log(`total:  $${(equityValue + cash).toLocaleString('en-US', { maximumFractionDigits: 0 })}`);
console.log(`embedded ${(dataJson.length / 1024).toFixed(0)} KB into Portfolio.html`);
