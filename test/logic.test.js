import test from 'node:test';
import assert from 'node:assert/strict';
import { deal } from '../js/deal.js';
import * as S from '../js/state.js';
import { spread, wrapText, boardLayout, xPx, yPx, xVal, yVal } from '../js/layout.js';
import { BUILTIN_CARDS, DEFAULT_DECK } from '../js/cards.js';
import { toMarkdown } from '../js/export.js';
import { parseCode } from '../js/net.js';

const cards = BUILTIN_CARDS.filter((c) => c.core);
const axisOf = Object.fromEntries(BUILTIN_CARDS.map((c) => [c.id, c.axis]));
const player = (id, extra = {}) => ({ ...S.newPlayer(id, id), epoch: 1, joined: 1, ...extra });

test('deck: ids are unique, names fit the board, both sides are covered', () => {
  assert.equal(new Set(BUILTIN_CARDS.map((c) => c.id)).size, BUILTIN_CARDS.length);
  for (const c of BUILTIN_CARDS) {
    assert.match(c.id, /^[bt]-[a-z]+$/);
    assert.ok(c.name.length <= 24, `${c.name} is too long`);
    assert.ok(c.hint && c.example && c.guess >= 0 && c.guess <= 100);
    assert.ok(!/—/.test(c.name + c.hint + c.example));
  }
  assert.ok(cards.filter((c) => c.axis === 'biz').length >= 12);
  assert.ok(cards.filter((c) => c.axis === 'tech').length >= 12);
  assert.equal(DEFAULT_DECK.length, cards.length);
});

test('deal: everyone gets one of each type, and no card twice while the deck lasts', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  for (const perPlayer of [2, 3]) {
    const hands = deal({ playerIds: ids, cards, perPlayer, seed: 7 });
    const all = Object.values(hands).flat();
    assert.equal(all.length, ids.length * perPlayer);
    assert.equal(new Set(all).size, all.length, 'no duplicates');
    for (const hand of Object.values(hands)) {
      assert.equal(hand.length, perPlayer);
      assert.ok(hand.some((c) => axisOf[c] === 'biz') && hand.some((c) => axisOf[c] === 'tech'));
    }
  }
});

test('deal: same seed gives the same deal, another seed gives another', () => {
  const args = { playerIds: ['a', 'b', 'c'], cards, perPlayer: 3 };
  assert.deepEqual(deal({ ...args, seed: 3 }), deal({ ...args, seed: 3 }));
  assert.notDeepEqual(deal({ ...args, seed: 3 }), deal({ ...args, seed: 4 }));
});

test('deal: a second round hands out fresh cards first, then repeats the least used', () => {
  const ids = ['a', 'b', 'c', 'd'];
  let host = S.newHost('a', DEFAULT_DECK);
  const players = ids.map((id) => player(id));
  const seen = new Set();
  for (let r = 1; r <= 2; r++) {
    host = S.dealNewRound(host, players, cards, r);
    for (const c of Object.values(host.deals[r - 1]).flat()) {
      assert.ok(!seen.has(c), `round ${r} repeated ${c} while fresh cards were left`);
      seen.add(c);
    }
  }
  assert.equal(host.round, 2);
  assert.equal(S.freshCards(host, cards), cards.length - 24);
  host = S.dealNewRound(host, players, cards, 3); // only 4 fresh cards left for 12 slots
  assert.equal(S.freshCards(host, cards), 0);
  for (const id of ids) {
    const before = new Set([...host.deals[0][id], ...host.deals[1][id]]);
    assert.ok(host.deals[2][id].every((c) => !before.has(c)), 'nobody gets their own card back');
  }
});

test('deal: a very small deck still works', () => {
  const tiny = cards.slice(0, 2);
  const hands = deal({ playerIds: ['a', 'b'], cards: tiny, perPlayer: 3, seed: 1 });
  assert.equal(hands.a.length, 2);
  assert.equal(hands.b.length, 2);
});

test('late joiner gets a hand in the running round, others keep theirs', () => {
  const a = player('a');
  const b = player('b');
  let host = S.dealNewRound(S.newHost('a', DEFAULT_DECK), [a], cards, 1);
  const handA = host.deals[0].a;
  host = S.dealLateJoiners(host, [a, b], cards, 2);
  assert.deepEqual(host.deals[0].a, handA);
  assert.equal(host.deals[0].b.length, 3);
  assert.ok(host.deals[0].b.every((c) => !handA.includes(c)));
  assert.equal(S.dealLateJoiners(host, [a, b], cards, 3), host, 'nothing to do the second time');
});

test('cards stay hidden while placing, and show after reveal', () => {
  const a = player('a');
  const b = player('b');
  let host = S.dealNewRound(S.newHost('a', DEFAULT_DECK), [a, b], cards, 1);
  for (const p of [a, b]) for (const c of S.handOf(host, p.id)) p.cards[c] = 40;
  assert.equal(S.cardBoard(host, [a, b], cards).length, 0, 'nothing shown in card-place');
  assert.equal(S.myHand(host, a, cards).length, 3);
  assert.ok(S.myHand(host, a, cards).every((c) => c.pos === 40));
  host = S.withPhase(host, 'card-reveal');
  assert.equal(S.cardBoard(host, [a, b], cards).length, 6);
  assert.equal(S.myHand(host, a, cards).length, 0);
  // Round 2: round 1 stays on the board, round 2 is hidden until reveal.
  host = S.dealNewRound(host, [a, b], cards, 2);
  for (const c of S.handOf(host, 'a')) a.cards[c] = 80;
  assert.equal(S.cardBoard(host, [a, b], cards).length, 6);
  assert.equal(S.cardBoard(S.withPhase(host, 'card-reveal'), [a, b], cards).length, 9);
});

test('a card placed by two people sits at their average, a moved card wins in the range step', () => {
  const a = player('a', { cards: { 't-api': 40 } });
  const b = player('b', { cards: { 't-api': 61 } });
  let host = { ...S.newHost('a', DEFAULT_DECK), round: 1, deals: [{ a: ['t-api'], b: ['t-api'] }], phase: 'card-reveal' };
  let [card] = S.cardBoard(host, [a, b], cards);
  assert.equal(card.pos, 50.5);
  assert.deepEqual(card.by, ['A', 'B']);
  assert.equal(card.zone, 'can');
  host = S.withMovedCard(host, 't-api', 90);
  assert.equal(S.cardBoard(host, [a, b], cards)[0].pos, 50.5, 'not applied before the range step');
  host = S.withPhase(host, 'range');
  [card] = S.cardBoard(host, [a, b], cards);
  assert.equal(card.pos, 90);
  assert.equal(card.mean, 50.5);
  assert.equal(card.zone, 'not');
});

test('a card that was never dealt to a player is ignored', () => {
  const a = player('a', { cards: { 't-api': 40, 't-code': 99 } });
  const host = { ...S.newHost('a', DEFAULT_DECK), round: 1, deals: [{ a: ['t-api'] }], phase: 'card-reveal' };
  assert.deepEqual(S.cardBoard(host, [a], cards).map((c) => c.id), ['t-api']);
});

test('zones and lines: MUST never passes CAN', () => {
  let host = S.newHost('a', DEFAULT_DECK);
  assert.equal(S.zoneOf(35, host.lines.tech), 'must');
  assert.equal(S.zoneOf(35.1, host.lines.tech), 'can');
  assert.equal(S.zoneOf(70.1, host.lines.tech), 'not');
  host = S.withLine(host, 'tech', 'must', 80);
  assert.deepEqual(host.lines.tech, { must: 80, can: 80 });
  host = S.withLine(host, 'tech', 'can', 20);
  assert.deepEqual(host.lines.tech, { must: 20, can: 20 });
  assert.deepEqual(host.lines.biz, { must: 35, can: 70 });
  assert.equal(S.withLine(host, 'nope', 'must', 5), host);
  assert.equal(S.withLine(host, 'tech', 'must', 'x'), host);
});

test('dots: average, spread, and who is done', () => {
  const host = { ...S.newHost('a', DEFAULT_DECK), phase: 'dot-place' };
  const ps = [
    player('a', { dot: { x: 20, y: 60 }, dotDone: true }),
    player('b', { dot: { x: 80, y: 70 }, dotDone: false }),
    player('c'),
    player('old', { dot: { x: 1, y: 1 }, dotDone: true, epoch: 0 }), // answers from an earlier game
  ];
  assert.deepEqual(S.mean(S.dots(host, ps)), { x: 50, y: 65 });
  assert.deepEqual(S.dotsDone(host, ps), ['a']);
  assert.equal(S.spreadOf(S.dots(host, ps)).tech.width, 60);
  assert.equal(S.mean([]), null);
});

test('roster: removed players are gone, order is by join time', () => {
  const host = { ...S.newHost('a', DEFAULT_DECK), removed: ['b'] };
  const ps = [player('c', { joined: 3 }), player('b', { joined: 2 }), player('a', { joined: 1 })];
  assert.deepEqual(S.roster(host, ps).map((p) => p.id), ['a', 'c']);
  assert.equal(S.withRemoved(host, 'a'), host, 'the facilitator cannot be removed');
});

test('summary sorts cards into MUST, CAN and NOT per side', () => {
  const a = player('a', { dot: { x: 50, y: 20 }, cards: { 't-system': 10, 't-api': 50, 't-code': 95, 'b-why': 30 } });
  const host = { ...S.newHost('a', DEFAULT_DECK), round: 1, deals: [{ a: ['t-system', 't-api', 't-code', 'b-why'] }], phase: 'result' };
  const sum = S.summary(host, [a], cards);
  assert.deepEqual(sum.tech.must.map((c) => c.id), ['t-system']);
  assert.deepEqual(sum.tech.can.map((c) => c.id), ['t-api']);
  assert.deepEqual(sum.tech.not.map((c) => c.id), ['t-code']);
  assert.deepEqual(sum.biz.must.map((c) => c.id), ['b-why']);
  assert.deepEqual({ tech: sum.ideal.tech, biz: sum.ideal.biz }, { tech: 'can', biz: 'must' });
  assert.equal(sum.unplaced.length, cards.length - 4);
  const md = toMarkdown(sum, ['A'], '2026-12-18');
  assert.match(md, /Must be in every issue\n- Which app or system/);
  assert.match(md, /Leave out \(too detailed\)\n- Code or SQL snippet/);
  assert.ok(!md.includes('—'));
});

test('restart clears the board and players reset on the new epoch', () => {
  let host = S.dealNewRound(S.newHost('a', DEFAULT_DECK), [player('a')], cards, 1);
  host = S.restarted(S.withLine(host, 'biz', 'must', 5));
  assert.equal(host.epoch, 2);
  assert.equal(host.phase, 'lobby');
  assert.deepEqual(host.deals, []);
  assert.deepEqual(host.lines, S.DEFAULT_LINES);
  assert.deepEqual(S.dots(host, [player('a', { dot: { x: 1, y: 1 } })]), [], 'old answers do not count');
});

test('incoming host state: bad shapes are refused, odd values are fixed', () => {
  assert.equal(S.sanitizeHost(null), null);
  assert.equal(S.sanitizeHost({ hostId: '<script>' }), null);
  const h = S.sanitizeHost({
    hostId: 'abc',
    phase: 'nonsense',
    round: 9,
    perPlayer: 99,
    deck: ['t-api', 't-api', 5, 'BAD ID'],
    deals: [{ abc: ['t-api', 'x y'], 'bad id': ['t-api'] }, 'junk'],
    lines: { tech: { must: 90, can: 10 }, biz: { must: 'a' } },
    moved: { 't-api': 500, 'b-why': 'x' },
    custom: [{ id: 'c-1', axis: 'tech', name: '  <b>Hi</b>\n there ', hint: 7 }, { id: 'nope', axis: 'tech', name: 'x' }, { id: 'c-2', axis: 'side', name: 'x' }],
    removed: 'no',
  });
  assert.equal(h.phase, 'lobby');
  assert.equal(h.round, 2, 'round cannot be past the last deal');
  assert.equal(h.perPlayer, 3);
  assert.deepEqual(h.deck, ['t-api']);
  assert.deepEqual(h.deals, [{ abc: ['t-api'] }, {}]);
  assert.deepEqual(h.lines.tech, { must: 90, can: 90 });
  assert.deepEqual(h.lines.biz, { must: 35, can: 70 });
  assert.deepEqual(h.moved, { 't-api': 100 });
  assert.deepEqual(h.custom, [{ id: 'c-1', axis: 'tech', name: '<b>Hi</b> there', hint: '', custom: true }]);
  assert.deepEqual(h.removed, []);
});

test('incoming player state: must match its topic, values are clamped', () => {
  assert.equal(S.sanitizePlayer({ id: 'a', name: 'LS' }, 'b'), null);
  assert.equal(S.sanitizePlayer({ id: 'a', name: '   ' }, 'a'), null);
  const p = S.sanitizePlayer({ id: 'a', name: ' anna berg ', dot: { x: -5, y: 250 }, dotDone: true, cards: { 't-api': 33.333, 'x y': 1, 't-code': null }, cardsDone: -1, joined: 'x' }, 'a');
  assert.equal(p.name, 'ANNA');
  assert.deepEqual(p.dot, { x: 0, y: 100 });
  assert.equal(p.dotDone, true);
  assert.deepEqual(p.cards, { 't-api': 33.3 });
  assert.equal(p.cardsDone, 0);
  assert.equal(p.joined, 0);
  assert.equal(S.sanitizePlayer({ id: 'a', name: 'x', dot: { x: 1 }, dotDone: true }, 'a').dotDone, false, 'done needs a dot');
});

test('custom cards: added once, capped, and switched on', () => {
  let host = S.newHost('a', DEFAULT_DECK);
  host = S.withCustomCard(host, { id: 'c-abc', axis: 'biz', name: 'Legal sign-off' });
  host = S.withCustomCard(host, { id: 'c-abc', axis: 'biz', name: 'Again' });
  assert.equal(host.custom.length, 1);
  assert.ok(host.deck.includes('c-abc'));
  assert.equal(S.deckCards(host, BUILTIN_CARDS).at(-1).name, 'Legal sign-off');
  host = S.withDeck(host, 'c-abc', false);
  assert.ok(!host.deck.includes('c-abc'));
});

test('spread: labels keep their place when there is room, and move apart when there is not', () => {
  assert.deepEqual(spread([10, 50, 90], 10, 0, 100), [10, 50, 90]);
  const out = spread([50, 50, 50], 10, 0, 100);
  assert.deepEqual(out, [40, 50, 60]);
  const packed = spread([98, 99, 100, 5], 10, 0, 100);
  assert.deepEqual(packed, [80, 90, 100, 5]);
  const many = spread(Array.from({ length: 8 }, (_, i) => 20 + i), 12, 0, 200);
  for (let i = 1; i < many.length; i++) assert.ok(many[i] - many[i - 1] >= 12 - 1e-9);
  assert.ok(Math.min(...many) >= 0);
  assert.deepEqual(spread([], 10, 0, 100), []);
});

test('wrapText: wraps on words and cuts what does not fit', () => {
  assert.deepEqual(wrapText('Business rule or formula', 14), ['Business rule', 'or formula']);
  assert.deepEqual(wrapText('Short', 14), ['Short']);
  const cut = wrapText('one two three four five six seven', 9, 2);
  assert.equal(cut.length, 2);
  assert.ok(cut[1].endsWith('…') && cut[1].length <= 9);
});

test('layout: value to pixel and back', () => {
  for (const w of [340, 560, 820]) {
    const L = boardLayout(w);
    assert.ok(L.plot.x + L.plot.size <= w);
    assert.equal(Math.round(xVal(L, xPx(L, 37))), 37);
    assert.equal(Math.round(yVal(L, yPx(L, 37))), 37);
    assert.equal(xVal(L, -50), 0);
    assert.equal(yVal(L, -50), 100);
    assert.ok(yPx(L, 100) < yPx(L, 0), 'detailed is up');
  }
});

// ---- regression tests from the code review ----

test('an id that is also a built-in object key is refused everywhere', () => {
  assert.equal(S.sanitizePlayer({ id: 'constructor', name: 'X' }, 'constructor'), null);
  assert.equal(S.sanitizeHost({ hostId: 'constructor' }), null);
  const h = S.sanitizeHost({ hostId: 'a', deck: ['constructor', 't-api'], deals: [{ constructor: ['t-api'], a: ['constructor', 't-api'] }], removed: ['constructor'], moved: { constructor: 5 } });
  assert.deepEqual(h.deck, ['t-api']);
  assert.deepEqual(Object.keys(h.deals[0]), ['a']);
  assert.deepEqual(h.deals[0].a, ['t-api']);
  assert.deepEqual(h.removed, []);
  assert.deepEqual(h.moved, {});
  assert.equal(S.sanitizePlayer({ id: 'a', name: 'x', cards: { constructor: 5 } }, 'a').cards.constructor, Object.prototype.constructor, 'no own key was added');
  assert.equal(S.sanitizeCard({ id: ['c-abc'], axis: 'tech', name: 'x' }), null, 'a card id must be text');
});

test('a player is never dealt a card they already had, and old placements stay on the board', () => {
  const small = cards.slice(0, 8);
  const a = player('a');
  const b = player('b');
  let host = S.newHost('a', small.map((c) => c.id));
  const had = { a: new Set(), b: new Set() };
  for (let r = 1; r <= 4; r++) {
    host = S.dealNewRound(host, [a, b], small, r);
    for (const p of [a, b])
      for (const c of S.handOf(host, p.id)) {
        assert.ok(!had[p.id].has(c), `round ${r}: ${p.id} got ${c} again`);
        had[p.id].add(c);
        p.cards[c] = 10 * r;
      }
    if (r === 3) assert.equal(S.cardBoard(host, [a, b], small).length, 8, 'the first two rounds are still shown while round 3 is placed');
  }
  assert.equal(had.a.size, 8, 'in the end everyone has had every card once');
  assert.deepEqual(S.handOf(host, 'a'), [], 'and then the hand is empty');
  assert.deepEqual(S.cardsDone(host, [a, b]), ['a', 'b'], 'an empty hand counts as done');
});

test('rounds stop at the limit, and a strange round number never wipes the game', () => {
  let host = S.newHost('a', DEFAULT_DECK);
  for (let r = 0; r < S.MAX_ROUNDS + 3; r++) host = S.dealNewRound(host, [player('a')], cards, r);
  assert.equal(host.round, S.MAX_ROUNDS);
  assert.equal(S.sanitizeHost({ ...host, round: 99 }).round, S.MAX_ROUNDS);
  assert.equal(S.sanitizeHost({ ...host, round: -3 }).round, 0);
});

test('two tabs with one identity agree on who is right', () => {
  const base = S.newPlayer('a', 'ab');
  const newer = { ...base, rev: 5 };
  assert.equal(S.reconcile(base, newer), 'adopt');
  assert.equal(S.reconcile(newer, base), 'resend');
  assert.equal(S.reconcile(base, { ...base }), 'keep');
  const x = { ...base, dot: { x: 1, y: 1 } };
  const y = { ...base, dot: { x: 2, y: 2 } };
  // Same rev, different content: each tab must reach the same verdict about the same winner.
  assert.notEqual(S.reconcile(x, y), S.reconcile(y, x));
  assert.ok(!['keep'].includes(S.reconcile(x, y)));
});

test('the Markdown lists only deck cards as "not talked about", and escapes names', () => {
  const a = player('a', { cards: { 't-api': 50 } });
  const host = { ...S.newHost('a', ['t-api', 't-code']), round: 1, deals: [{ a: ['t-api'] }], phase: 'result', custom: [{ id: 'c-1', axis: 'tech', name: '<details> *x*', hint: '', custom: true }] };
  const sum = S.summary(host, [a], S.allCards(host, BUILTIN_CARDS));
  assert.deepEqual(sum.unplaced.map((c) => c.id), ['t-code'], 'cards that were switched off are not listed');
  const b = player('b', { cards: { 'c-1': 10 } });
  const host2 = { ...host, deck: ['c-1'], deals: [{ b: ['c-1'] }] };
  const md = toMarkdown(S.summary(host2, [b], S.allCards(host2, BUILTIN_CARDS)), ['<!--', 'A_B'], '2026-12-18');
  assert.match(md, /Made by \\<!--, A\\_B on/);
  assert.match(md, /- \\<details\\> \\\*x\\\*/);
  assert.ok(!md.includes('<!--') || md.includes('\\<!--'));
});

test('room codes: the letter O or I typed for the first digit still works', () => {
  assert.equal(parseCode('0abcde'), '0ABCDE');
  assert.equal(parseCode('OABCDE'), '0ABCDE');
  assert.equal(parseCode('IABCDE'), '1ABCDE');
  assert.equal(parseCode(' l-abcde '), 'LABCDE');
  assert.equal(parseCode('0ABCD'), null);
  assert.equal(parseCode('7ABCDE'), null);
  assert.equal(parseCode(null), null);
});
