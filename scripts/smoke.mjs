#!/usr/bin/env node
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 3456;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer(async (req, res) => {
  try {
    let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/') urlPath = '/index.html';
    const filePath = join(root, urlPath.replace(/^\/+/, ''));
    if (!filePath.startsWith(root)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const body = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': types[extname(filePath)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));

const checks = ['/', '/index.html', '/Admin.html'];
let failed = 0;

for (const path of checks) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  const text = await res.text();
  const ok =
    res.status === 200 &&
    text.includes('<!DOCTYPE html>') &&
    text.includes('__bundler/manifest') &&
    text.includes('Unpacking');
  console.log(`${ok ? 'OK' : 'FAIL'} ${path} status=${res.status} bytes=${text.length}`);
  if (!ok) failed += 1;
}

// Portfolio.html is a plain self-contained page with its dataset inlined.
const portfolio = await (await fetch(`http://127.0.0.1:${port}/Portfolio.html`)).text();
const dataMatch = portfolio.match(/<script id="portfolio-data" type="application\/json">([\s\S]*?)<\/script>/);
if (!dataMatch) {
  console.log('FAIL /Portfolio.html is missing its embedded dataset');
  failed += 1;
} else {
  const data = JSON.parse(dataMatch[1]);
  const equity = data.positions.reduce((sum, p) => sum + p.shares * p.price, 0);
  const total = equity + data.cash.amount;
  const tickers = data.positions.map((p) => p.symbol);
  const expected = ['AAPL', 'GOOGL', 'MSFT', 'NVDA', 'TSM', 'AVGO'];
  const ok =
    data.positions.length >= expected.length &&
    expected.every((t) => tickers.includes(t)) &&
    data.positions.every((p) => p.closes.length === data.dates.length) &&
    Math.abs(total - 400_000_000) < 5_000_000;
  console.log(
    `${ok ? 'OK' : 'FAIL'} /Portfolio.html ${data.positions.length} positions, ` +
      `$${(total / 1e6).toFixed(1)}M total, ${data.dates.length} trading days`,
  );
  if (!ok) failed += 1;
}

// Confirm Admin bundle points back to index.html
const admin = await (await fetch(`http://127.0.0.1:${port}/Admin.html`)).text();
if (admin.includes('Care Completion OS.html')) {
  console.log('FAIL Admin.html still references missing Care Completion OS.html');
  failed += 1;
} else {
  console.log('OK Admin.html no longer references Care Completion OS.html');
}

server.close();
process.exit(failed ? 1 : 0);
