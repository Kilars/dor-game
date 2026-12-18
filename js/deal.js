// Dealing cards to players. Pure functions, no DOM, no network.

export const AXES = ['biz', 'tech'];

// Small seeded random generator, so a deal can be repeated in tests.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rnd) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Give each player `perPlayer` cards.
 * - Types alternate, so everyone gets at least one business and one technical card when perPlayer >= 2.
 * - Cards nobody has had yet go first. When the deck runs out, the least-dealt cards are dealt again.
 * - A player does not get a card they already had, if another one is free.
 *
 * cards: [{ id, axis }], dealt: { cardId: timesDealt }, had: { playerId: [cardId] }
 * Returns { playerId: [cardId] }.
 */
export function deal({ playerIds, cards, perPlayer, dealt = {}, had = {}, seed = 1 }) {
  const rank = new Map(shuffle(cards.map((c) => c.id), mulberry32(seed)).map((id, i) => [id, i]));
  const count = { ...dealt };
  const hands = {};
  playerIds.forEach((pid, pi) => {
    const hand = [];
    const seen = new Set(had[pid] ?? []);
    const pick = (axis) =>
      cards
        .filter((c) => (!axis || c.axis === axis) && !hand.includes(c.id))
        .sort(
          (a, b) =>
            seen.has(a.id) - seen.has(b.id) ||
            (count[a.id] ?? 0) - (count[b.id] ?? 0) ||
            rank.get(a.id) - rank.get(b.id),
        )[0];
    for (let k = 0; k < perPlayer; k++) {
      const card = pick(AXES[(k + pi) % 2]) ?? pick(null);
      if (!card) break;
      hand.push(card.id);
      count[card.id] = (count[card.id] ?? 0) + 1;
    }
    hands[pid] = hand;
  });
  return hands;
}
