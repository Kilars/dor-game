// Board geometry and label placement. Pure functions, no DOM.

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Sizes in CSS pixels for a board that is `w` wide. The plot itself is square. */
export function boardLayout(w) {
  const narrow = w < 560;
  const font = narrow ? 11 : 13;
  const left = Math.round(clamp(w * 0.3, 112, 236));
  const right = 28;
  const top = 30;
  const size = Math.max(120, w - left - right);
  const bottom = narrow ? 168 : 186;
  return { w, h: top + size + bottom, narrow, font, angle: narrow ? -58 : -50, left, bottom, plot: { x: left, y: top, size } };
}

export const xPx = (L, v) => L.plot.x + (v / 100) * L.plot.size;
export const yPx = (L, v) => L.plot.y + (1 - v / 100) * L.plot.size;
export const xVal = (L, px) => clamp(((px - L.plot.x) / L.plot.size) * 100, 0, 100);
export const yVal = (L, px) => clamp((1 - (px - L.plot.y) / L.plot.size) * 100, 0, 100);

/**
 * Move labels apart so no two are closer than `gap`, moving each as little as possible.
 * `ideal` is where each label wants to be. Returns the new positions in the same order.
 * If they cannot all fit between lo and hi, the list starts at lo and runs past hi.
 */
export function spread(ideal, gap, lo, hi) {
  const order = ideal.map((_, i) => i).sort((a, b) => ideal[a] - ideal[b] || a - b);
  const start = (c) => clamp(c.sum / c.n, lo, Math.max(lo, hi - (c.n - 1) * gap));
  const clusters = [];
  for (const i of order) {
    // A cluster is a run of labels packed `gap` apart. `sum` is the total of (ideal - slot * gap).
    let c = { idx: [i], sum: ideal[i], n: 1 };
    while (clusters.length) {
      const p = clusters[clusters.length - 1];
      if (start(p) + p.n * gap <= start(c)) break;
      clusters.pop();
      c = { idx: p.idx.concat(c.idx), sum: p.sum + c.sum - c.n * p.n * gap, n: p.n + c.n };
    }
    clusters.push(c);
  }
  const out = new Array(ideal.length);
  for (const c of clusters) c.idx.forEach((i, k) => (out[i] = start(c) + k * gap));
  return out;
}

/** Break text into at most `maxLines` lines of about `maxChars`. Too long: ends with an ellipsis. */
export function wrapText(str, maxChars, maxLines = 2) {
  const lines = [];
  let cur = '';
  for (const word of String(str).split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars || !cur) cur = next;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  const cut = (s) => (s.length > maxChars ? `${s.slice(0, Math.max(1, maxChars - 1))}…` : s);
  if (lines.length <= maxLines) return lines.map(cut);
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = cut(`${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`);
  return kept.map(cut);
}
