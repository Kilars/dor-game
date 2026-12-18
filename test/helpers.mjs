// Shared by the browser tests: a tiny static file server and a way to find Chromium.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { homedir } from 'node:os';

const root = resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.md': 'text/plain' };

/** Serve the repo folder on a free local port. Returns { base, close }. */
export async function startServer() {
  const server = createServer(async (req, res) => {
    const path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    try {
      if (!path.startsWith(root)) throw new Error('outside');
      res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path));
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

/** Path to a Chromium. Set CHROME=/path/to/chrome to choose one yourself. */
export async function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), '.cache/ms-playwright');
  if (existsSync(cache))
    for (const dir of (await readdir(cache)).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
      const exe = join(cache, dir, 'chrome-linux64/chrome');
      if (existsSync(exe)) return exe;
    }
  return ['/usr/bin/chromium-browser', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);
}

/** Tap the board at a value position (0..100 on each axis). */
export async function tap(page, tech, biz) {
  await page.locator('#board').scrollIntoViewIfNeeded();
  const box = await page.locator('#board').boundingBox();
  const L = await page.evaluate(async (w) => (await import('./js/layout.js')).boardLayout(w), box.width);
  await page.mouse.click(box.x + L.plot.x + (tech / 100) * L.plot.size, box.y + L.plot.y + (1 - biz / 100) * L.plot.size);
}
