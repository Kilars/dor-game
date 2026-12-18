// Live check: two separate browsers (like two people on two machines) play
// step 1 through the real public message server.
// Run: npm run live      Needs internet. Sends only test initials and dot positions.
// FALLBACK=1 npm run live   blocks the first server, to prove the second one takes over.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { startServer, findChrome, tap } from './helpers.mjs';

const server = await startServer();
const browser = await chromium.launch({ executablePath: await findChrome() });
const errors = [];
const person = async () => {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  if (process.env.FALLBACK) await page.routeWebSocket(/emqx/, (ws) => ws.close());
  return page;
};

// The game ignores a facilitator click right after a phase change (double-click guard), so wait it out.
const next = async (page) => {
  await page.waitForTimeout(500);
  await page.click('#btn-next');
};

try {
  const host = await person();
  await host.goto(server.base);
  await host.fill('#name-start', 't1');
  const t0 = Date.now();
  await host.click('button[value="new"]');
  await host.waitForSelector('#sec-invite .qr', { timeout: 30000 });
  const code = new URL(host.url()).hash.slice(1);
  assert.match(code, process.env.FALLBACK ? /^1[A-Z2-9]{5}$/ : /^[01][A-Z2-9]{5}$/);
  console.log(`ok  room ${code[0] === '0' ? 'on the first server' : 'on the fallback server'}, ready after ${Date.now() - t0} ms`);

  const guest = await person();
  await guest.goto(host.url());
  await guest.fill('#name-join', 't2');
  await guest.click('#form-join button');
  await host.waitForFunction(() => document.querySelectorAll('#sec-players li').length === 2, null, { timeout: 20000 });
  await guest.waitForFunction(() => document.querySelectorAll('#sec-players li').length === 2, null, { timeout: 20000 });
  console.log('ok  the second browser joined and both see two players');

  await next(host);
  await guest.waitForSelector('#btn-done', { timeout: 20000 });
  await tap(host, 20, 80);
  await tap(guest, 60, 40);
  await host.click('#btn-done');
  await guest.click('#btn-done');
  await host.waitForFunction(() => document.querySelector('#btn-next').textContent.includes('2 of 2'), null, { timeout: 20000 });
  assert.equal(await host.locator('#board [data-dot]').count(), 1, 'the other dot is not drawn before the reveal');
  await next(host);
  await guest.waitForFunction(() => document.querySelectorAll('#board [data-dot]').length === 2, null, { timeout: 20000 });
  assert.equal(await guest.locator('#board [data-ideal]').getAttribute('data-ideal'), '40,60');
  console.log('ok  dots were hidden, then revealed on both sides with the same average');

  // A reload gets the whole game back from the server.
  await guest.reload();
  await guest.waitForFunction(() => document.querySelectorAll('#board [data-dot]').length === 2, null, { timeout: 20000 });
  console.log('ok  a reload brings the game back');

  assert.deepEqual(errors, []);
  console.log('\nLive check passed.');
} catch (err) {
  console.error('\nFAILED:', err.stack, errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
