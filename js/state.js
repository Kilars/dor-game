// Game state and rules. Pure functions, no DOM, no network.
//
// Two kinds of state travel between browsers:
// - host state: written only by the facilitator (phase, deck, deals, range lines)
// - player state: written only by that player (name, dot, card positions, done flags)
// Everything on screen is derived from these.

import { AXES, deal } from './deal.js';

export { AXES };
export const PHASES = ['lobby', 'dot-place', 'dot-reveal', 'card-place', 'card-reveal', 'range', 'result'];
export const DEFAULT_LINES = { tech: { must: 35, can: 70 }, biz: { must: 35, can: 70 } };

const ID_RE = /^[a-z0-9-]{1,24}$/;
export const MAX_ROUNDS = 20;
export const MAX_PLAYERS = 60;
const CUSTOM_RE = /^c-[a-z0-9]{1,12}$/;

export const clamp = (n, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
// Ids are used as keys in plain objects, so a name like "constructor" must never get in.
const okId = (v) => typeof v === 'string' && ID_RE.test(v) && !(v in Object.prototype);
const pos = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(clamp(v) * 10) / 10 : null);
const int = (v, lo, hi, dflt) => (Number.isInteger(v) && v >= lo && v <= hi ? v : dflt);
const text = (v, max) =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max)
    : '';
const idList = (v, max) =>
  Array.isArray(v) ? [...new Set(v.filter(okId))].slice(0, max) : [];

export const cleanName = (v) => text(v, 4).toUpperCase();

// ---------- new state ----------

export function newHost(hostId, deck) {
  return {
    v: 1,
    rev: 1,
    hostId,
    epoch: 1,
    phase: 'lobby',
    round: 0,
    perPlayer: 3,
    deck: [...deck],
    custom: [],
    deals: [],
    removed: [],
    lines: structuredClone(DEFAULT_LINES),
    moved: {},
  };
}

export function newPlayer(id, name, extra = {}) {
  return { v: 1, rev: 1, id, name: cleanName(name), epoch: 0, dot: null, dotDone: false, cards: {}, cardsDone: 0, joined: Date.now(), ...extra };
}

// ---------- checking what comes in from the network ----------
// The game runs over a public message server, so nothing that arrives is trusted.

export function sanitizeCard(raw) {
  if (!isObj(raw) || typeof raw.id !== 'string' || !CUSTOM_RE.test(raw.id) || !AXES.includes(raw.axis)) return null;
  const name = text(raw.name, 24);
  return name ? { id: raw.id, axis: raw.axis, name, hint: text(raw.hint, 90), custom: true } : null;
}

export function sanitizeHost(raw) {
  if (!isObj(raw) || !okId(raw.hostId)) return null;
  const lines = {};
  for (const a of AXES) {
    const must = pos(raw.lines?.[a]?.must) ?? DEFAULT_LINES[a].must;
    lines[a] = { must, can: Math.max(must, pos(raw.lines?.[a]?.can) ?? DEFAULT_LINES[a].can) };
  }
  const deals = (Array.isArray(raw.deals) ? raw.deals.slice(0, MAX_ROUNDS) : []).map((d) => {
    const out = {};
    if (isObj(d)) for (const [pid, hand] of Object.entries(d).slice(0, MAX_PLAYERS)) if (okId(pid)) out[pid] = idList(hand, 6);
    return out;
  });
  const moved = {};
  if (isObj(raw.moved))
    for (const [cid, p] of Object.entries(raw.moved).slice(0, 100)) if (okId(cid) && pos(p) !== null) moved[cid] = pos(p);
  return {
    v: 1,
    rev: int(raw.rev, 1, Number.MAX_SAFE_INTEGER, 1),
    hostId: raw.hostId,
    epoch: int(raw.epoch, 1, 1e6, 1),
    phase: PHASES.includes(raw.phase) ? raw.phase : 'lobby',
    round: Number.isInteger(raw.round) ? Math.max(0, Math.min(raw.round, deals.length)) : 0,
    perPlayer: int(raw.perPlayer, 1, 4, 3),
    deck: idList(raw.deck, 100),
    custom: (Array.isArray(raw.custom) ? raw.custom.slice(0, 20) : []).map(sanitizeCard).filter(Boolean),
    deals,
    removed: idList(raw.removed, MAX_PLAYERS),
    lines,
    moved,
  };
}

export function sanitizePlayer(raw, expectId) {
  if (!isObj(raw) || raw.id !== expectId || !okId(expectId)) return null;
  const name = cleanName(raw.name);
  if (!name) return null;
  const x = pos(raw.dot?.x);
  const y = pos(raw.dot?.y);
  const dot = x !== null && y !== null ? { x, y } : null;
  const cards = {};
  if (isObj(raw.cards))
    for (const [cid, p] of Object.entries(raw.cards).slice(0, 100)) if (okId(cid) && pos(p) !== null) cards[cid] = pos(p);
  return {
    v: 1,
    rev: int(raw.rev, 1, Number.MAX_SAFE_INTEGER, 1),
    id: expectId,
    name,
    epoch: int(raw.epoch, 0, 1e6, 0),
    dot,
    dotDone: raw.dotDone === true && dot !== null,
    cards,
    cardsDone: int(raw.cardsDone, 0, MAX_ROUNDS, 0),
    joined: typeof raw.joined === 'number' && Number.isFinite(raw.joined) ? raw.joined : 0,
    ...(raw.bot === true ? { bot: true } : {}),
  };
}

/**
 * Two tabs can share one identity (same browser, same room). When a copy of my
 * own state arrives from the other tab, decide who is right:
 * 'adopt' theirs, 'resend' mine, or 'keep' (they are the same).
 * Higher rev wins. On a tie the two are compared as text, so both tabs pick the same one.
 */
export function reconcile(mine, theirs) {
  if (theirs.rev > mine.rev) return 'adopt';
  if (theirs.rev < mine.rev) return 'resend';
  const a = JSON.stringify(mine);
  const b = JSON.stringify(theirs);
  return a === b ? 'keep' : b > a ? 'adopt' : 'resend';
}

// ---------- reading the state ----------

/** Players in the game, in the order they joined. */
export function roster(host, players) {
  const gone = new Set(host?.removed ?? []);
  return [...players].filter((p) => p && !gone.has(p.id)).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1));
}

/** A player's answers count only when they belong to the current game (epoch). */
const live = (host, p) => p.epoch === host.epoch;

export const phaseIndex = (host) => PHASES.indexOf(host.phase);

export function allCards(host, builtin) {
  return [...builtin, ...host.custom];
}

export function deckCards(host, builtin) {
  const on = new Set(host.deck);
  return allCards(host, builtin).filter((c) => on.has(c.id));
}

export function dots(host, players) {
  return players.filter((p) => live(host, p) && p.dot).map((p) => ({ id: p.id, name: p.name, x: p.dot.x, y: p.dot.y }));
}

export function mean(points) {
  if (!points.length) return null;
  const avg = (k) => Math.round((points.reduce((s, p) => s + p[k], 0) / points.length) * 10) / 10;
  return { x: avg('x'), y: avg('y') };
}

/** Lowest and highest value per axis, to show where the team disagrees most. */
export function spreadOf(points) {
  if (points.length < 2) return null;
  const range = (k) => {
    const vals = points.map((p) => p[k]);
    return { min: Math.min(...vals), max: Math.max(...vals), width: Math.max(...vals) - Math.min(...vals) };
  };
  return { tech: range('x'), biz: range('y') };
}

export function handOf(host, playerId, round = host.round) {
  return host.deals[round - 1]?.[playerId] ?? [];
}

/** The last round in which this player was dealt this card. 0 = never. */
export function placementRound(host, playerId, cardId) {
  for (let r = host.round; r >= 1; r--) if (host.deals[r - 1]?.[playerId]?.includes(cardId)) return r;
  return 0;
}

/** Placements from rounds up to this number are visible to everyone. */
export function revealedThrough(host) {
  const i = phaseIndex(host);
  if (i < PHASES.indexOf('card-place')) return 0;
  return host.phase === 'card-place' ? host.round - 1 : host.round;
}

export function dotsDone(host, players) {
  return players.filter((p) => live(host, p) && p.dotDone).map((p) => p.id);
}

export function cardsDone(host, players) {
  return players.filter((p) => live(host, p) && (p.cardsDone === host.round || handOf(host, p.id).length === 0)).map((p) => p.id);
}

export function zoneOf(value, line) {
  return value <= line.must ? 'must' : value <= line.can ? 'can' : 'not';
}

/**
 * Where each card sits, from what everyone may see right now.
 * A card placed by several people sits at their average.
 * In the range step the facilitator may have moved a card: that position wins.
 * Returns [{ id, axis, name, pos, mean, n, by: [name], spots: [pos], zone, moved }] sorted by pos.
 */
export function cardBoard(host, players, cards) {
  const upTo = revealedThrough(host);
  const useMoved = phaseIndex(host) >= PHASES.indexOf('range');
  const out = [];
  for (const card of cards) {
    const spots = [];
    const by = [];
    for (const p of players) {
      if (!live(host, p) || !(card.id in p.cards)) continue;
      const r = placementRound(host, p.id, card.id);
      if (r >= 1 && r <= upTo) {
        spots.push(p.cards[card.id]);
        by.push(p.name);
      }
    }
    if (!spots.length) continue;
    const avg = Math.round((spots.reduce((s, v) => s + v, 0) / spots.length) * 10) / 10;
    const moved = useMoved && card.id in host.moved;
    const at = moved ? host.moved[card.id] : avg;
    out.push({ id: card.id, axis: card.axis, name: card.name, pos: at, mean: avg, n: spots.length, by, spots, moved, zone: zoneOf(at, host.lines[card.axis]) });
  }
  return out.sort((a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1));
}

/** The cards one player is placing right now, hidden from the others. */
export function myHand(host, player, cards) {
  if (host.phase !== 'card-place' || !live(host, player)) return [];
  const byId = new Map(cards.map((c) => [c.id, c]));
  return handOf(host, player.id)
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((c) => ({ ...c, pos: c.id in player.cards ? player.cards[c.id] : null }));
}

/** The result: per axis, which cards are MUST, CAN and NOT. Plus where the ideal dot lands. */
export function summary(host, players, cards) {
  const placed = cardBoard(host, players, cards);
  const out = {};
  for (const a of AXES) {
    out[a] = { must: [], can: [], not: [] };
    for (const c of placed) if (c.axis === a) out[a][c.zone].push(c);
  }
  const ideal = mean(dots(host, players));
  out.ideal = ideal ? { ...ideal, tech: zoneOf(ideal.x, host.lines.tech), biz: zoneOf(ideal.y, host.lines.biz) } : null;
  const seen = new Set(placed.map((c) => c.id));
  // Only cards that were in the deck count as "not talked about".
  const inDeck = new Set(host.deck);
  out.unplaced = cards.filter((c) => inDeck.has(c.id) && !seen.has(c.id));
  out.lines = host.lines;
  return out;
}

/** How many cards in the deck nobody has been dealt yet. */
export function freshCards(host, cards) {
  const dealt = new Set(host.deals.slice(0, host.round).flatMap((d) => Object.values(d).flat()));
  return cards.filter((c) => !dealt.has(c.id)).length;
}

// ---------- changing the host state ----------
// Each returns a new host object. The caller bumps `rev` and sends it.

export function withPhase(host, phase) {
  return PHASES.includes(phase) ? { ...host, phase } : host;
}

function dealtSoFar(host) {
  const dealt = {};
  const had = {};
  for (const d of host.deals.slice(0, host.round))
    for (const [pid, hand] of Object.entries(d))
      for (const c of hand) {
        dealt[c] = (dealt[c] ?? 0) + 1;
        (had[pid] ??= []).push(c);
      }
  return { dealt, had };
}

/** Start a new round: everyone gets new cards. */
export function dealNewRound(host, players, cards, seed) {
  if (host.round >= MAX_ROUNDS) return host;
  const hands = deal({ playerIds: players.map((p) => p.id), cards, perPlayer: host.perPlayer, seed, ...dealtSoFar(host) });
  return { ...host, deals: [...host.deals.slice(0, host.round), hands], round: host.round + 1, phase: 'card-place' };
}

/** Someone joined while cards were being placed: give them a hand too. */
export function dealLateJoiners(host, players, cards, seed) {
  if (host.phase !== 'card-place' || host.round < 1) return host;
  const current = host.deals[host.round - 1] ?? {};
  const missing = players.filter((p) => !(p.id in current));
  if (!missing.length) return host;
  const hands = deal({ playerIds: missing.map((p) => p.id), cards, perPlayer: host.perPlayer, seed, ...dealtSoFar(host) });
  return { ...host, deals: host.deals.map((d, i) => (i === host.round - 1 ? { ...d, ...hands } : d)) };
}

/** Move the MUST or CAN line on one axis. MUST never passes CAN: the other line is pushed along. */
export function withLine(host, axis, which, value) {
  const v = pos(value);
  if (!AXES.includes(axis) || v === null || !['must', 'can'].includes(which)) return host;
  const line = { ...host.lines[axis], [which]: v };
  if (which === 'must') line.can = Math.max(line.can, v);
  else line.must = Math.min(line.must, v);
  return { ...host, lines: { ...host.lines, [axis]: line } };
}

export function withMovedCard(host, cardId, value) {
  const v = pos(value);
  return v === null ? host : { ...host, moved: { ...host.moved, [cardId]: v } };
}

export function withRemoved(host, playerId) {
  return host.removed.includes(playerId) || playerId === host.hostId ? host : { ...host, removed: [...host.removed, playerId] };
}

export function withDeck(host, cardId, on) {
  const deck = host.deck.filter((id) => id !== cardId);
  return { ...host, deck: on ? [...deck, cardId] : deck };
}

export function withCustomCard(host, card) {
  const clean = sanitizeCard(card);
  if (!clean || host.custom.length >= 20 || host.custom.some((c) => c.id === clean.id)) return host;
  return { ...host, custom: [...host.custom, clean], deck: [...host.deck, clean.id] };
}

/** Same room, same people, clean board. Players see the new epoch and clear their own answers. */
export function restarted(host) {
  return { ...host, epoch: host.epoch + 1, phase: 'lobby', round: 0, deals: [], moved: {}, lines: structuredClone(DEFAULT_LINES) };
}

/** What a player's state looks like at the start of a game. */
export function freshAnswers(epoch) {
  return { epoch, dot: null, dotDone: false, cards: {}, cardsDone: 0 };
}
