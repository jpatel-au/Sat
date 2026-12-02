#!/usr/bin/env node
// Pulls daily closes and dividends for the portfolio tickers.
// Usage: node scripts/fetch-market-data.mjs > scripts/market-data.json

const TICKERS = [
  'NVDA', 'MSFT', 'AAPL', 'GOOGL', 'AVGO', 'TSM',
  'META', 'AMZN', 'ASML', 'AMD', 'MU', 'ARM',
];

const RANGE = '2y';

const isoDay = (epochSeconds) => new Date(epochSeconds * 1000).toISOString().slice(0, 10);

async function fetchSeries(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=${RANGE}&interval=1d&events=div`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`${symbol}: no result`);
  const { timestamp = [], meta } = result;
  const closes = result.indicators?.quote?.[0]?.close || [];
  const points = [];
  for (let i = 0; i < timestamp.length; i += 1) {
    const close = closes[i];
    if (close == null) continue;
    points.push([isoDay(timestamp[i]), Number(close.toFixed(4))]);
  }
  const dividends = Object.values(result.events?.dividends || {})
    .map((d) => [isoDay(d.date), Number(d.amount)])
    .sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return {
    symbol,
    currency: meta.currency,
    exchange: meta.fullExchangeName,
    price: meta.regularMarketPrice,
    asOf: new Date((meta.regularMarketTime || Date.now() / 1000) * 1000).toISOString(),
    points,
    dividends,
  };
}

const series = [];
for (const symbol of TICKERS) {
  series.push(await fetchSeries(symbol));
  await new Promise((r) => setTimeout(r, 150));
}

process.stdout.write(`${JSON.stringify({ fetchedAt: new Date().toISOString(), series }, null, 2)}\n`);
