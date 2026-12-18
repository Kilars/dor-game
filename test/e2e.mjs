// End-to-end check in a real browser: one facilitator and two players in a
// practice room (same browser, three tabs), through all steps.
// Run: npm run e2e      Needs: npm install, and a Chromium (set CHROME=/path/to/chrome if not found).
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { startServer, findChrome, tap } from './helpers.mjs';

const shots = process.env.SHOTS;
const server = await startServer();
const base = server.base;

const browser = await chromium.launch({ executablePath: await findChrome() });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: Number(process.env.SCALE ?? 1), colorScheme: process.env.DARK ? 'dark' : 'light' });
const errors = [];
const open = async (viewport) => {
  const page = await ctx.newPage();
  if (viewport) await page.setViewportSize(viewport);
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('dialog', (d) => d.accept());
  return page;
};
let shotNo = 0;
const shot = async (page, name) => {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  await page.screenshot({ path: join(shots, `${String(++shotNo).padStart(2, '0')}-${name}.png`), fullPage: true });
  if (await page.locator('#board').isVisible()) await page.locator('#board').screenshot({ path: join(shots, `board-${name}.png`) });
};
const step = (msg) => console.log(`ok  ${msg}`);

const next = (page) => page.locator('#btn-next').click();

try {
  // --- facilitator starts a practice room ---
  const host = await open();
  await host.goto(base);
  await shot(host, 'home');
  await host.fill('#name-start', 'mo');
  await host.click('button[value="practice"]');
  await host.waitForSelector('#sec-players li');
  assert.equal(await host.locator('#sec-players li').count(), 5, 'facilitator plus four pretend teammates');
  const url = host.url();
  assert.match(url, /#L[A-Z2-9]{5}$/);
  step('practice room opens with pretend teammates');

  // --- two real players join in other tabs ---
  const p1 = await open();
  const p2 = await open({ width: 390, height: 800 }); // a phone
  for (const [page, name] of [[p1, 'ab'], [p2, 'cd']]) {
    await page.goto(url);
    await page.fill('#name-join', name);
    await page.click('#form-join button');
    await page.waitForSelector('#sec-players li');
  }
  await host.waitForFunction(() => document.querySelectorAll('#sec-players li').length === 7);
  assert.deepEqual(await host.locator('#sec-players li').evaluateAll((els) => els.slice(0, 1).map((e) => e.dataset.player)), ['MO']);
  assert.equal(await p1.locator('#sec-host').isHidden(), true, 'players get no facilitator buttons');
  await shot(host, 'lobby-host');
  await shot(p2, 'lobby-phone');
  step('two players join by link, everyone is on the list');

  // --- step 1: dots ---
  await next(host);
  await p1.waitForSelector('#btn-done');
  assert.equal(await p1.locator('#btn-done').isDisabled(), true, 'cannot be done without a dot');
  await tap(host, 30, 80);
  await tap(p1, 60, 40);
  await tap(p2, 90, 60);
  await p1.waitForSelector('#board [data-dot="AB"]');
  assert.equal(await p1.locator('#board [data-dot]').count(), 1, 'a player sees only their own dot before the reveal');
  assert.equal(await host.locator('#board [data-dot]').count(), 1, 'the facilitator too');
  await shot(p2, 'dot-place-phone');
  for (const page of [host, p1, p2]) await page.click('#btn-done');
  await host.waitForFunction(() => document.querySelector('#btn-next').textContent.includes('7 of 7'));
  await tap(p1, 5, 5); // locked: must not move
  await next(host);
  await p1.waitForFunction(() => document.querySelectorAll('#board [data-dot]').length === 7);
  const ideal = (await p2.locator('#board [data-ideal]').getAttribute('data-ideal')).split(',').map(Number);
  assert.ok(ideal[0] > 20 && ideal[0] < 80 && ideal[1] > 20 && ideal[1] < 90, `ideal ${ideal} is an average`);
  assert.equal(await host.locator('#board [data-ideal]').getAttribute('data-ideal'), ideal.join(','), 'everyone sees the same average');
  assert.match(await host.locator('#sec-stats').innerText(), /Average of 7 dots/);
  await shot(host, 'dot-reveal');
  step('dots stay hidden, lock on done, and reveal with the same average for all');

  // --- step 2: cards ---
  await next(host);
  await p1.waitForSelector('.handcard');
  const hands = {};
  for (const [name, page] of [['host', host], ['p1', p1], ['p2', p2]]) {
    hands[name] = await page.locator('.handcard').evaluateAll((els) => els.map((e) => e.dataset.card));
    assert.equal(hands[name].length, 3);
    assert.ok(hands[name].some((id) => id.startsWith('b-')) && hands[name].some((id) => id.startsWith('t-')), 'one of each type');
  }
  assert.equal(new Set(Object.values(hands).flat()).size, 9, 'no card is dealt twice');
  await shot(p2, 'card-place-phone-before');
  for (const page of [host, p1, p2]) {
    assert.equal(await page.locator('#btn-done').isDisabled(), true);
    for (let i = 0; i < 3; i++) await tap(page, 20 + i * 30, 25 + i * 25);
    await page.waitForFunction(() => !document.querySelector('#btn-done').disabled);
  }
  assert.equal(await p1.locator('#board text[data-card]').count(), 3, 'a player sees only their own cards before the reveal');
  await shot(host, 'card-place');
  await shot(p2, 'card-place-phone');
  for (const page of [host, p1, p2]) await page.click('#btn-done');
  await host.waitForFunction(() => document.querySelector('#btn-next').textContent.includes('7 of 7'));
  await next(host);
  await p1.waitForFunction(() => document.querySelectorAll('#board text[data-card]').length === 21);
  await shot(host, 'card-reveal');
  await shot(p2, 'card-reveal-phone');
  step('cards are dealt one of each type, hidden while placing, 21 on the board after reveal');

  // --- second round ---
  await host.click('#btn-more');
  await p1.waitForSelector('.handcard');
  const round2 = await p1.locator('.handcard').evaluateAll((els) => els.map((e) => e.dataset.card));
  assert.ok(round2.every((id) => !hands.p1.includes(id)), 'nobody gets their own card back in round 2');
  assert.equal(await p1.locator('#board text[data-card]').count(), 21 + 0, 'round 1 stays on the board, new cards are not placed yet');
  for (const page of [host, p1, p2]) {
    const n = await page.locator('.handcard').count();
    for (let i = 0; i < n; i++) await tap(page, 35 + i * 25, 40 + i * 20);
    await page.click('#btn-done');
  }
  await host.waitForFunction(() => document.querySelector('#btn-next').textContent.includes('7 of 7'));
  await next(host);
  await host.waitForFunction(() => document.querySelectorAll('#sec-cards li[data-card]').length > 21);
  const total = await host.locator('#sec-cards li[data-card]').count();
  const deckSize = await host.evaluate(async () => (await import('./js/cards.js')).DEFAULT_DECK.length);
  assert.equal(total, deckSize, 'after two rounds every card in the deck is on the board');
  step('a second round deals fresh cards and keeps the first round');

  // --- step 3: range ---
  await next(host);
  await p1.waitForSelector('#sec-cards .chip');
  assert.equal(await p1.locator('[data-grip]').count(), 0, 'players cannot move the lines');
  await host.waitForSelector('[data-grip]');
  assert.equal(await host.locator('[data-grip]').count(), 4);
  await shot(host, 'range-start');
  const zonesBefore = await p1.locator('#sec-cards li[data-zone="not"]').count();
  // Drag the technical CAN grip all the way left: more cards turn red for everyone.
  const grip = await host.locator('[data-grip="tech-can"]').boundingBox();
  const boardBox = await host.locator('#board').boundingBox();
  await host.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await host.mouse.down();
  await host.mouse.move(boardBox.x + boardBox.width * 0.45, grip.y + 5, { steps: 8 });
  await host.mouse.up();
  await p1.waitForFunction((n) => document.querySelectorAll('#sec-cards li[data-zone="not"]').length > n, zonesBefore);
  // Sliders work too.
  await host.locator('[data-line="biz-must"]').fill('50');
  await p1.waitForFunction(() => document.querySelectorAll('#sec-cards li[data-zone="must"]').length > 0);
  await shot(host, 'range-set');
  await shot(p2, 'range-phone');
  step('the facilitator moves the lines by grip and slider, players see zones change');

  // --- result ---
  await next(host);
  await p1.waitForSelector('#sec-cards .zone.must');
  assert.match(await p1.locator('#sec-cards').innerText(), /Must be in every issue[\s\S]*Can be in an issue[\s\S]*Leave out/i);
  assert.match(await p1.locator('.ideal-line').innerText(), /Your ideal issue from step 1 lands in/);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await host.click('#btn-copy-md');
  const md = await host.evaluate(() => navigator.clipboard.readText());
  assert.match(md, /^# Definition of Ready: our range/);
  assert.match(md, /Made by MO, /);
  const dl = host.waitForEvent('download');
  await host.click('text=Save picture');
  assert.equal((await dl).suggestedFilename(), 'definition-of-ready.png');
  await shot(host, 'result');
  await shot(p2, 'result-phone');
  step('result shows the three zones per side, Markdown copy and picture download work');

  // --- reload keeps you in, and the game where it was ---
  await p1.reload();
  await p1.waitForSelector('#sec-cards .zone.must');
  await host.reload();
  await host.waitForSelector('#sec-host #btn-next, #sec-host .btn');
  assert.equal(await host.locator('#sec-host').isVisible(), true, 'the facilitator is still the facilitator');
  assert.equal(await host.locator('#sec-players li').count(), 7);
  step('reload keeps players, role and state');

  // --- remove a player, then start over ---
  await host.locator('#sec-players li[data-player="CD"] button').click();
  await p2.waitForFunction(() => document.querySelector('#sec-now')?.textContent.includes('You are out of this game'));
  await host.click('text=New game, same people');
  await p1.waitForFunction(() => document.querySelector('#sec-now')?.textContent.includes('Get everyone in'));
  await next(host);
  await p1.waitForSelector('#btn-done');
  assert.equal(await p1.locator('#board [data-dot]').count(), 0, 'old dots are gone in the new game');
  step('remove a player, and start over with a clean board');

  assert.deepEqual(errors, [], 'no errors in any browser console');
  console.log('\nAll end-to-end checks passed.');
} catch (err) {
  console.error('\nFAILED:', err.message, '\n', errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
