// The board: an SVG drawing of the two axes, the dots, the cards and the range.
// It draws a plain "model" object and reports what the player does with the pointer.
// It knows nothing about the network or the rules.

import { boardLayout, xPx, yPx, xVal, yVal, spread, wrapText } from './layout.js';

const NS = 'http://www.w3.org/2000/svg';
const ZONE_WORD = { must: 'MUST', can: 'CAN', not: 'NOT' };

function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}

// Colours come from the page's CSS variables and are written into the SVG as
// plain attributes, so the picture still looks right when saved as a file.
function readTheme(el) {
  const css = getComputedStyle(el);
  const v = (name) => css.getPropertyValue(name).trim();
  return {
    paper: v('--paper'), ink: v('--ink'), muted: v('--muted'), grid: v('--grid'), accent: v('--accent'),
    must: v('--must'), can: v('--can'), not: v('--not'),
    mustTint: v('--must-tint'), canTint: v('--can-tint'), notTint: v('--not-tint'),
    mustInk: v('--must-ink'), canInk: v('--can-ink'), notInk: v('--not-ink'),
    font: css.fontFamily,
  };
}

export function createBoard(svg, handlers) {
  let model = null;
  let L = boardLayout(600);
  let theme = readTheme(svg);
  let hits = { handles: [], cards: [] };
  let drag = null;

  // A plain HTML layer over the part of the board that takes touches. Browsers
  // honour `touch-action` on HTML elements, not on shapes inside an SVG, so this
  // is what stops the page from scrolling while a finger drags a dot or a card.
  // Everywhere else on the board a swipe scrolls as usual.
  const wrap = svg.parentElement;
  const pad = document.createElement('div');
  pad.className = 'touchpad';
  pad.hidden = true;
  wrap.append(pad);

  const width = () => {
    const room = svg.parentElement.clientWidth;
    if (room < 560) return Math.max(300, room);
    // On a wide screen, keep the whole board inside the window height.
    const fit = (window.innerHeight - 270) / 0.7;
    return Math.round(Math.min(room, 900, Math.max(520, fit)));
  };

  function render(next) {
    if (next) model = next;
    if (!model) return;
    L = boardLayout(width());
    svg.setAttribute('width', L.w);
    svg.setAttribute('height', L.h);
    svg.setAttribute('viewBox', `0 0 ${L.w} ${L.h}`);
    svg.setAttribute('font-family', theme.font);
    svg.setAttribute('aria-label', model.label ?? 'Game board');
    hits = { handles: [], cards: [] };
    svg.replaceChildren(...draw(model, L, theme, hits));
    // In the range step the facilitator can grab things all over the board.
    const area = model.mode === 'range' ? { x: 0, y: 0, w: L.w, h: L.h } : activeArea();
    pad.hidden = !area;
    if (area) {
      const sr = svg.getBoundingClientRect();
      const wr = wrap.getBoundingClientRect();
      Object.assign(pad.style, {
        left: `${sr.left - wr.left - wrap.clientLeft + area.x}px`,
        top: `${sr.top - wr.top - wrap.clientTop + area.y}px`,
        width: `${area.w}px`,
        height: `${area.h}px`,
        cursor: model.mode === 'range' ? 'default' : 'crosshair',
      });
    }
  }

  // ---- pointer ----
  const local = (e) => {
    const r = svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /**
   * Where a touch places something in this mode. Outside it, a swipe scrolls the page as usual.
   * The dot goes in the plot. A card goes in the plot or in the lane of its own axis.
   */
  function activeArea() {
    const { x: x0, y: y0, size } = L.plot;
    const pad = 24;
    if (model.mode === 'dot') return { x: x0 - pad, y: y0 - pad, w: size + 2 * pad, h: size + 2 * pad };
    if (model.mode === 'card' && model.cardAxis === 'tech') return { x: x0 - pad, y: y0 - pad, w: size + 2 * pad, h: L.h - y0 + pad };
    if (model.mode === 'card' && model.cardAxis === 'biz') return { x: 0, y: y0 - pad, w: x0 + size + pad, h: size + 2 * pad };
    return null;
  }

  function pickTarget(p) {
    const { x: x0, y: y0, size } = L.plot;
    const area = activeArea();
    const inArea = area && p.x >= area.x && p.x <= area.x + area.w && p.y >= area.y && p.y <= area.y + area.h;
    if (model.mode === 'dot') return inArea ? { kind: 'dot' } : null;
    if (model.mode === 'card') return inArea ? { kind: 'card', axis: model.cardAxis } : null;
    if (model.mode !== 'range') return null;
    // `at` is where the thing sits now, in pixels along its axis.
    const lineAt = (axis, which) => (axis === 'tech' ? xPx(L, model.lines.tech[which]) : yPx(L, model.lines.biz[which]));
    const handle = hits.handles.map((h) => ({ h, d: near(p, h) })).sort((a, b) => a.d - b.d)[0];
    if (handle && handle.d <= 24) return { kind: 'line', axis: handle.h.axis, which: handle.h.which, at: lineAt(handle.h.axis, handle.h.which) };
    const inPlot = p.x >= x0 && p.x <= x0 + size && p.y >= y0 && p.y <= y0 + size;
    if (!inPlot) {
      const card = hits.cards.map((c) => ({ c, d: Math.min(...c.points.map((q) => near(p, q))) })).sort((a, b) => a.d - b.d)[0];
      return card && card.d <= 24 ? { kind: 'move', id: card.c.id, axis: card.c.axis, at: card.c.at } : null;
    }
    const lines = [];
    for (const which of ['must', 'can']) {
      lines.push({ axis: 'tech', which, d: Math.abs(p.x - lineAt('tech', which)) });
      lines.push({ axis: 'biz', which, d: Math.abs(p.y - lineAt('biz', which)) });
    }
    lines.sort((a, b) => a.d - b.d);
    return lines[0].d <= 12 ? { kind: 'line', axis: lines[0].axis, which: lines[0].which, at: lineAt(lines[0].axis, lines[0].which) } : null;
  }

  function apply(d, p, final) {
    const t = d.t;
    // A grabbed line or card keeps its distance to the pointer, so it never jumps.
    const along = Math.round(t.axis === 'tech' ? xVal(L, p.x - d.off) : yVal(L, p.y - d.off));
    if (t.kind === 'dot') handlers.onDot(Math.round(xVal(L, p.x)), Math.round(yVal(L, p.y)), final);
    else if (t.kind === 'card') handlers.onCard(along, final);
    else if (t.kind === 'line') handlers.onLine(t.axis, t.which, along, final);
    else if (t.kind === 'move') handlers.onMoveCard(t.id, along, final);
  }

  function finish(p) {
    const d = drag;
    drag = null;
    if (d.moved) apply(d, p, true);
  }

  wrap.addEventListener('pointerdown', (e) => {
    if (!model?.mode || e.button > 0 || drag) return;
    const p = local(e);
    const t = pickTarget(p);
    if (!t) return;
    const grab = t.kind === 'line' || t.kind === 'move';
    // A dot or a new card goes where you tap. A line or a placed card moves only when dragged.
    drag = { t, id: e.pointerId, off: grab ? (t.axis === 'tech' ? p.x : p.y) - t.at : 0, start: p, last: p, moved: !grab };
    wrap.setPointerCapture?.(e.pointerId);
    e.preventDefault();
    svg.focus({ preventScroll: true }); // so the arrow keys work after a tap
    if (!grab) apply(drag, p, false);
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return finish(drag.last); // the release was missed
    const p = local(e);
    if (!drag.moved && near(p, drag.start) < 3) return;
    drag.moved = true;
    drag.last = p;
    apply(drag, p, false);
  });
  wrap.addEventListener('pointerup', (e) => drag && e.pointerId === drag.id && finish(local(e)));
  // A cancelled touch has no useful position: end where the pointer last was.
  wrap.addEventListener('pointercancel', (e) => drag && e.pointerId === drag.id && finish(drag.last));

  // ---- keyboard: arrows move the dot or the picked card ----
  // Only the direction is reported. The app works out the new place from its own
  // state, so fast key presses add up even when the board has not been redrawn yet.
  svg.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 5 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d || (model?.mode !== 'dot' && model?.mode !== 'card')) return;
    handlers.onNudge(d[0], d[1]);
    e.preventDefault();
  });

  new ResizeObserver(() => render()).observe(svg.parentElement);
  window.addEventListener('resize', () => render());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    theme = readTheme(svg);
    render();
  });

  return { render, background: () => theme.paper };
}

// ---------- drawing ----------

function draw(m, L, T, hits) {
  const { x: x0, y: y0, size } = L.plot;
  const x1 = x0 + size;
  const y1 = y0 + size;
  const f = L.font;
  const out = [];
  const zoneFill = { must: T.must, can: T.can, not: T.not };
  const zoneInk = { must: T.mustInk, can: T.canInk, not: T.notInk };
  const text = (str, attrs) => s('text', { 'font-size': f, fill: T.ink, ...attrs }, str);

  // Plot background: plain paper, or the three zones.
  out.push(s('rect', { x: x0, y: y0, width: size, height: size, fill: m.lines ? T.notTint : T.paper }));
  if (m.lines) {
    const box = (tech, biz, fill) => {
      const bx = xPx(L, tech);
      const by = yPx(L, biz);
      return s('rect', { x: x0, y: by, width: bx - x0, height: y1 - by, fill });
    };
    out.push(box(m.lines.tech.can, m.lines.biz.can, T.canTint), box(m.lines.tech.must, m.lines.biz.must, T.mustTint));
  }

  // Grid.
  for (let v = 10; v < 100; v += 10) {
    out.push(s('line', { x1: xPx(L, v), y1: y0, x2: xPx(L, v), y2: y1, stroke: T.grid, 'stroke-width': 1 }));
    out.push(s('line', { x1: x0, y1: yPx(L, v), x2: x1, y2: yPx(L, v), stroke: T.grid, 'stroke-width': 1 }));
  }

  // Corner hints: what each corner of the board means.
  if (m.hints) {
    const hint = (x, y, anchor, lines) =>
      lines.map((line, i) => text(line, { x, y: y + i * (f + 2), 'text-anchor': anchor, fill: T.muted, 'font-size': f - 1, 'font-style': 'italic' }));
    out.push(
      ...hint(x0 + 30, y0 + 20, 'start', ['Clear what and why.', 'How is left open.']),
      ...hint(x1 - 10, y0 + 20, 'end', ['Everything is', 'spelled out.']),
      ...hint(x0 + 30, y1 - 44, 'start', ['Just a title.', 'Go figure it out.']),
      ...hint(x1 - 10, y1 - 44, 'end', ['Clear how.', 'Unclear why.']),
    );
  }

  // Axis names, written inside the plot so the lanes outside stay free for cards.
  const axisText = (label) => `vague  ←  ${label}  →  detailed`;
  out.push(text(axisText('Technical detail'), { x: x0 + size / 2, y: y1 - 9, 'text-anchor': 'middle', fill: T.muted, 'font-size': f - 1 }));
  out.push(
    text(axisText('Business detail'), {
      x: x0 + 15, y: y0 + size / 2, 'text-anchor': 'middle', fill: T.muted, 'font-size': f - 1,
      transform: `rotate(-90 ${x0 + 15} ${y0 + size / 2})`,
    }),
  );

  // Zone words and the coloured bar along each axis.
  if (m.lines) {
    for (const axis of ['tech', 'biz']) {
      const { must, can } = m.lines[axis];
      for (const [zone, from, to] of [['must', 0, must], ['can', must, can], ['not', can, 100]]) {
        if (to <= from) continue;
        if (axis === 'tech') {
          const a = xPx(L, from);
          const b = xPx(L, to);
          out.push(s('rect', { x: a, y: y1, width: b - a, height: 7, fill: zoneFill[zone] }));
          if (b - a >= 38) out.push(text(ZONE_WORD[zone], { x: (a + b) / 2, y: y0 + 16, 'text-anchor': 'middle', fill: zoneInk[zone], 'font-weight': 700, 'font-size': f - 1, 'letter-spacing': 0.5 }));
        } else {
          const a = yPx(L, to);
          const b = yPx(L, from);
          out.push(s('rect', { x: x0 - 7, y: a, width: 7, height: b - a, fill: zoneFill[zone] }));
          if (b - a >= 38) {
            const cy = (a + b) / 2;
            out.push(text(ZONE_WORD[zone], { x: x1 - 8, y: cy, 'text-anchor': 'middle', fill: zoneInk[zone], 'font-weight': 700, 'font-size': f - 1, 'letter-spacing': 0.5, transform: `rotate(-90 ${x1 - 8} ${cy})` }));
          }
        }
      }
    }
  }

  // Axis lines with arrow heads.
  out.push(s('path', { d: `M${x0} ${y1} V${y0 - 8} M${x0} ${y1} H${x1 + 8}`, stroke: T.ink, 'stroke-width': 1.5, fill: 'none' }));
  out.push(s('path', { d: `M${x0 - 4} ${y0 - 6} L${x0} ${y0 - 14} L${x0 + 4} ${y0 - 6} Z M${x1 + 6} ${y1 - 4} L${x1 + 14} ${y1} L${x1 + 6} ${y1 + 4} Z`, fill: T.ink }));

  // Cards.
  const selected = m.cards.find((c) => c.selected && c.pos !== null);
  const cardInk = (c) => (c.pending ? T.accent : m.lines ? zoneInk[c.zone] : T.ink);
  const cardFill = (c) => (c.pending ? T.accent : m.lines ? zoneFill[c.zone] : T.ink);
  const byText = (c) => (c.by?.length && !L.narrow ? ` (${c.by.slice(0, 2).join(', ')}${c.by.length > 2 ? ` +${c.by.length - 2}` : ''})` : '');
  // The name always wins: who placed it is shown only where it fits.
  const labelLines = (c, maxChars, maxLines) => {
    const lines = wrapText(c.name, maxChars, maxLines);
    const by = byText(c);
    if (by && (lines.at(-1) + by).length <= maxChars) lines[lines.length - 1] += by;
    else if (by && lines.length < maxLines) lines.push(by.trim());
    return lines;
  };

  const tech = m.cards.filter((c) => c.axis === 'tech' && c.pos !== null);
  if (tech.length) {
    const ticks = tech.map((c) => xPx(L, c.pos));
    const rad = (Math.abs(L.angle) * Math.PI) / 180;
    const anchors = spread(ticks, Math.ceil((f * 1.3) / Math.sin(rad)), x0 - 6, x1 + 18);
    const maxChars = Math.floor((L.bottom - 34) / Math.sin(rad) / (f * 0.53));
    tech.forEach((c, i) => {
      const tx = ticks[i];
      const lx = anchors[i];
      const ink = cardInk(c);
      if (c.selected) out.push(s('line', { x1: tx, y1: y0, x2: tx, y2: y1, stroke: T.accent, 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 0.9 }));
      for (const sp of c.spots?.length > 1 ? c.spots : []) out.push(s('line', { x1: xPx(L, sp), y1: y1 + 1, x2: xPx(L, sp), y2: y1 + 8, stroke: T.muted, 'stroke-width': 1.5 }));
      out.push(s('path', { d: `M${tx} ${y1 + 6} L${lx} ${y1 + 20}`, stroke: ink, 'stroke-width': 1, opacity: 0.6, fill: 'none' }));
      out.push(s('circle', { cx: tx, cy: y1, r: c.selected ? 7 : 4.5, fill: cardFill(c), stroke: T.paper, 'stroke-width': 1.5 }));
      const label = labelLines(c, maxChars, 1)[0];
      out.push(text(label, { x: lx, y: y1 + 26, 'text-anchor': 'end', fill: ink, 'font-weight': c.pending ? 700 : 500, transform: `rotate(${L.angle} ${lx} ${y1 + 22})`, 'data-card': c.id }));
      hits.cards.push({ id: c.id, axis: 'tech', at: tx, points: [{ x: tx, y: y1 }, { x: lx, y: y1 + 24 }, { x: lx - 14, y: y1 + 40 }] });
    });
  }

  else {
    // No cards here yet: use the empty lane to name the axis in big letters.
    out.push(text('Technical detail', { x: x0 + size / 2, y: y1 + 38, 'text-anchor': 'middle', 'font-size': f + 3, 'font-weight': 700 }));
    out.push(text('how it gets built', { x: x0 + size / 2, y: y1 + 58, 'text-anchor': 'middle', fill: T.muted }));
  }

  const biz = m.cards.filter((c) => c.axis === 'biz' && c.pos !== null);
  if (!biz.length) {
    const cy = y0 + size / 2;
    out.push(text('Business detail', { x: x0 - 46, y: cy, 'text-anchor': 'middle', 'font-size': f + 3, 'font-weight': 700, transform: `rotate(-90 ${x0 - 46} ${cy})` }));
    out.push(text('what is wanted, and why', { x: x0 - 26, y: cy, 'text-anchor': 'middle', fill: T.muted, transform: `rotate(-90 ${x0 - 26} ${cy})` }));
  }
  if (biz.length) {
    const lh = Math.round(f * 1.2);
    const maxChars = Math.floor((L.left - 26) / (f * 0.53));
    const maxLines = biz.length * 2 * lh + 8 > size ? 1 : 2;
    const wrapped = biz.map((c) => labelLines(c, maxChars, maxLines));
    const gap = Math.max(...wrapped.map((w) => w.length)) * lh + 4;
    const ticks = biz.map((c) => yPx(L, c.pos));
    const anchors = spread(ticks, gap, y0 + 4, y1 + 12);
    biz.forEach((c, i) => {
      const ty = ticks[i];
      const ly = anchors[i];
      const ink = cardInk(c);
      if (c.selected) out.push(s('line', { x1: x0, y1: ty, x2: x1, y2: ty, stroke: T.accent, 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 0.9 }));
      for (const sp of c.spots?.length > 1 ? c.spots : []) out.push(s('line', { x1: x0 - 8, y1: yPx(L, sp), x2: x0 - 1, y2: yPx(L, sp), stroke: T.muted, 'stroke-width': 1.5 }));
      out.push(s('path', { d: `M${x0 - 6} ${ty} L${x0 - 14} ${ly}`, stroke: ink, 'stroke-width': 1, opacity: 0.6, fill: 'none' }));
      out.push(s('circle', { cx: x0, cy: ty, r: c.selected ? 7 : 4.5, fill: cardFill(c), stroke: T.paper, 'stroke-width': 1.5 }));
      const lines = wrapped[i];
      const first = ly - ((lines.length - 1) * lh) / 2 + f * 0.35;
      out.push(
        s('text', { 'font-size': f, fill: ink, 'font-weight': c.pending ? 700 : 500, 'text-anchor': 'end', 'data-card': c.id },
          lines.map((line, k) => s('tspan', { x: x0 - 18, y: first + k * lh }, line))),
      );
      hits.cards.push({ id: c.id, axis: 'biz', at: ty, points: [{ x: x0, y: ty }, { x: x0 - 30, y: ly }, { x: x0 - 70, y: ly }] });
    });
  }

  // The MUST and CAN lines, with grips for the facilitator.
  if (m.lines) {
    const grip = m.mode === 'range';
    for (const axis of ['tech', 'biz']) {
      const { must, can } = m.lines[axis];
      const px = (v) => (axis === 'tech' ? xPx(L, v) : yPx(L, v));
      const closeBy = Math.max(0, 23 - Math.abs(px(can) - px(must))) / 2;
      for (const which of ['must', 'can']) {
        const at = px(m.lines[axis][which]);
        const color = which === 'must' ? T.must : T.can;
        // When the two lines are close, the grips step aside so both can be grabbed.
        const shift = closeBy * (which === 'must' ? -1 : 1) * (axis === 'tech' ? 1 : -1);
        const line = axis === 'tech' ? { x1: at, y1: y0 - 2, x2: at, y2: y1 } : { x1: x0, y1: at, x2: x1 + 2, y2: at };
        out.push(s('line', { ...line, stroke: T.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 4', opacity: 0.75 }));
        if (!grip) continue;
        const g = axis === 'tech' ? { x: at + shift, y: y0 - 15 } : { x: x1 + 15, y: at + shift };
        out.push(s('circle', { cx: g.x, cy: g.y, r: 11, fill: color, stroke: T.paper, 'stroke-width': 2, 'data-grip': `${axis}-${which}` }));
        out.push(s('text', { x: g.x, y: g.y + 4.5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#fff', 'pointer-events': 'none' }, axis === 'tech' ? '↔' : '↕'));
        hits.handles.push({ ...g, axis, which });
      }
    }
  }

  // Dots.
  const r = L.narrow ? 11 : 13;
  for (const d of [...m.dots].sort((a, b) => Number(a.mine) - Number(b.mine))) {
    const cx = xPx(L, d.x);
    const cy = yPx(L, d.y);
    if (d.mine && m.mode === 'dot') out.push(s('circle', { cx, cy, r: r + 5, fill: 'none', stroke: T.accent, 'stroke-width': 2, 'stroke-dasharray': '3 3' }));
    out.push(s('circle', { cx, cy, r, fill: d.color, stroke: T.paper, 'stroke-width': 2, 'data-dot': d.label }));
    out.push(s('text', { x: cx, y: cy, dy: '0.35em', 'text-anchor': 'middle', 'font-size': d.label.length > 2 ? r * 0.62 : r * 0.82, 'font-weight': 700, fill: '#fff', 'pointer-events': 'none' }, d.label));
  }

  // The team's ideal issue: the average of all dots.
  if (m.ideal) {
    const cx = xPx(L, m.ideal.x);
    const cy = yPx(L, m.ideal.y);
    out.push(s('path', { d: `M${cx} ${cy} V${y1} M${cx} ${cy} H${x0}`, stroke: T.accent, 'stroke-width': 1.2, 'stroke-dasharray': '2 4', opacity: 0.7, fill: 'none' }));
    out.push(s('circle', { cx, cy, r: 17, fill: T.accent, opacity: 0.16 }));
    out.push(s('circle', { cx, cy, r: 17, fill: 'none', stroke: T.accent, 'stroke-width': 2.5, 'data-ideal': `${m.ideal.x},${m.ideal.y}` }));
    out.push(s('path', { d: `M${cx - 6} ${cy} H${cx + 6} M${cx} ${cy - 6} V${cy + 6}`, stroke: T.accent, 'stroke-width': 2 }));
    const below = cy + 44 < y1;
    const ly = below ? cy + 33 : cy - 25;
    out.push(s('rect', { x: cx - 36, y: ly - 12, width: 72, height: 17, rx: 8.5, fill: T.accent }));
    out.push(s('text', { x: cx, y: ly, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#fff', 'letter-spacing': 0.3 }, 'IDEAL ISSUE'));
  }

  return out;
}
