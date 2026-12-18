// The app: screens, buttons, and the glue between state, network and board.

import { BUILTIN_CARDS, DEFAULT_DECK, AXIS_NAMES } from './cards.js';
import * as S from './state.js';
import { openTransport, pickBroker, makeCode, parseCode, isLocal, randomId } from './net.js';
import { createBoard } from './board.js';
import { toMarkdown, downloadPng } from './export.js';
import qrcode from '../vendor/qrcode.mjs';

const PALETTE = ['#3b5bdb', '#e8590c', '#2b8a3e', '#c2255c', '#7048e8', '#0b7285', '#a66a00', '#d6336c', '#5f6b7a', '#087f5b'];
const BOT_NAMES = ['ADA', 'BO', 'CY', 'DEE', 'EVA', 'FIN', 'GUS', 'HAL'];
const STEP_OF = { lobby: 0, 'dot-place': 1, 'dot-reveal': 1, 'card-place': 2, 'card-reveal': 2, range: 3, result: 4 };
const ZONE_LABEL = { must: 'MUST', can: 'CAN', not: 'NOT' };
const ZONE_LONG = { must: 'Must be in every issue', can: 'Can be in an issue', not: 'Leave out (too detailed)' };

const $ = (sel) => document.querySelector(sel);

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// ---------- app state ----------

const app = {
  code: null,
  me: null, // my player state. I am the only one who writes it.
  host: null, // the facilitator's state. Only the facilitator writes it.
  players: new Map(), // everyone else, as received
  status: 'connecting',
  net: null,
  selected: null, // the card I am placing
  noHost: false,
  deckOpen: false,
};
let board = null;

const isHost = () => Boolean(app.host && app.me && app.host.hostId === app.me.id);
const everyone = () => [app.me, ...app.players.values()];
const rosterNow = () => S.roster(app.host, everyone());
const cardsAll = () => S.allCards(app.host, BUILTIN_CARDS);
const cardsDeck = () => S.deckCards(app.host, BUILTIN_CARDS);
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const shareUrl = () => `${location.origin}${location.pathname}#${app.code}`;

// ---------- storage: so a reload keeps you in the game ----------

const keyMe = () => `dorgame:me:${app.code}`;
const keyHost = () => `dorgame:host:${app.code}`;

function load(key) {
  // A practice room lives in one tab, so two tabs can be two players.
  for (const store of isLocal(app.code) ? [sessionStorage] : [sessionStorage, localStorage]) {
    try {
      const raw = store.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {
      /* storage blocked or bad JSON: act as if empty */
    }
  }
  return null;
}

function save(key, value) {
  try {
    const json = JSON.stringify(value);
    sessionStorage.setItem(key, json);
    if (!isLocal(app.code)) localStorage.setItem(key, json);
  } catch {
    /* storage blocked: the game still works until reload */
  }
}

// ---------- changing state ----------

let flushQueued = false;
function schedule() {
  if (flushQueued) return;
  flushQueued = true;
  setTimeout(() => {
    flushQueued = false;
    try {
      effects();
    } finally {
      render(); // one bad message must not freeze the screen
    }
  }, 0);
}

// Every message carries the id of the tab that sent it, so a tab can tell its
// own echo from a message sent by another tab with the same identity.
const TAB = randomId(8);
const sendMe = () => app.net?.publish(`p/${app.me.id}`, { ...app.me, tab: TAB });
const sendHost = () => app.net?.publish('host', { ...app.host, tab: TAB });

/** Change my own state. `send: false` while dragging, so the network only gets the end position. */
function setMe(patch, { send = true } = {}) {
  app.me = { ...app.me, ...patch, rev: app.me.rev + 1 };
  save(keyMe(), app.me);
  if (send) sendMe();
  schedule();
}

let hostSendTimer = null;
let lastPhaseAt = 0;
function setHost(next, { send = true } = {}) {
  if (!isHost() || next === app.host) return;
  if (next.phase !== app.host.phase || next.round !== app.host.round) lastPhaseAt = Date.now();
  app.host = { ...next, rev: app.host.rev + 1 };
  save(keyHost(), app.host);
  if (send) {
    clearTimeout(hostSendTimer);
    hostSendTimer = null;
    sendHost();
  } else {
    // While a line is dragged, send at most ten times a second so others see it move.
    hostSendTimer ??= setTimeout(() => {
      hostSendTimer = null;
      sendHost();
    }, 100);
  }
  schedule();
}

function onMessage(key, obj) {
  if (obj?.tab === TAB) return; // my own echo
  if (key === 'host') {
    const host = S.sanitizeHost(obj);
    if (!host) return;
    if (!isHost()) {
      // Other players pass the facilitator's state on to newcomers, so an older copy can arrive late.
      if (!app.host || host.hostId !== app.host.hostId || host.rev >= app.host.rev) app.host = host;
    } else if (host.hostId === app.me.id) {
      // Another tab of mine. The newer state wins, and the loser is told.
      const verdict = S.reconcile(S.sanitizeHost(app.host), host);
      if (verdict === 'adopt') {
        app.host = host;
        save(keyHost(), host);
      } else if (verdict === 'resend') sendHost();
    }
  } else if (key.startsWith('p/')) {
    const id = key.slice(2);
    if (obj === null) app.players.delete(id);
    else {
      const p = S.sanitizePlayer(obj, id);
      if (!p) return;
      if (id === app.me.id) {
        const verdict = S.reconcile(S.sanitizePlayer(app.me, id), p);
        if (verdict === 'adopt') {
          app.me = p;
          save(keyMe(), p);
        } else if (verdict === 'resend') sendMe();
      } else {
        // A copy can also come from the facilitator (see `answerHello`), so never go back to an older one.
        const known = app.players.get(id);
        if (known ? p.rev >= known.rev : app.players.size < S.MAX_PLAYERS) app.players.set(id, p);
      }
    }
  } else if (key === 'hello') {
    // Someone just came online. Spread the answers a little so they do not all land at once.
    setTimeout(answerHello, Math.random() * 300);
    return;
  } else return;
  schedule();
}

/**
 * Give a newcomer what I have: my own state, and the facilitator's state as I last saw it.
 * The facilitator also sends everyone else's last known state, so people whose tab is
 * closed still count the same on every screen.
 */
function answerHello() {
  if (!app.net || app.status !== 'online') return;
  announce();
  if (!isHost()) {
    if (app.host) app.net.publish('host', app.host);
    return;
  }
  for (const p of app.players.values()) app.net.publish(`p/${p.id}`, p);
}

/** Tell the room who I am. Sent again after every reconnect, so nothing is lost. */
function announce() {
  if (!app.net || app.status !== 'online') return;
  sendMe();
  if (isHost()) sendHost();
}

/** I just came online: send my state and ask the others for theirs. */
function greet() {
  if (!app.net || app.status !== 'online') return;
  announce();
  app.net.publish('hello', { tab: TAB }, { retain: false });
}

function onStatus(status) {
  const was = app.status;
  app.status = status;
  if (status === 'online' && was !== 'online') greet();
  schedule();
}

/** Things that must follow from the state, whoever changed it. */
function effects() {
  if (!app.host || !app.me) return;
  if (app.me.epoch !== app.host.epoch) {
    app.selected = null;
    setMe(S.freshAnswers(app.host.epoch));
  }
  const hand = S.myHand(app.host, app.me, cardsAll());
  if (!hand.some((c) => c.id === app.selected)) app.selected = hand.find((c) => c.pos === null)?.id ?? hand[0]?.id ?? null;
  if (!isHost()) return;
  setHost(S.dealLateJoiners(app.host, rosterNow(), cardsDeck(), seed()));
  runBots();
}

// Pretend teammates for practice rooms. The facilitator's browser plays them.
function runBots() {
  const host = app.host;
  const jitter = (mid, width) => Math.round(S.clamp(mid + (Math.random() + Math.random() - 1) * width, 2, 98));
  const guess = new Map(BUILTIN_CARDS.map((c) => [c.id, c.guess]));
  for (const p of app.players.values()) {
    if (!p.bot) continue;
    let next = p;
    if (next.epoch !== host.epoch) next = { ...next, ...S.freshAnswers(host.epoch) };
    if (host.phase === 'dot-place' && !next.dotDone) next = { ...next, dot: { x: jitter(50, 30), y: jitter(62, 26) }, dotDone: true };
    const hand = S.handOf(host, p.id);
    if (host.phase === 'card-place' && hand.length && next.cardsDone !== host.round) {
      const cards = { ...next.cards };
      for (const id of hand) cards[id] = jitter(guess.get(id) ?? 50, 16);
      next = { ...next, cards, cardsDone: host.round };
    }
    if (next === p) continue;
    next = { ...next, rev: p.rev + 1 };
    app.players.set(p.id, next);
    app.net.publish(`p/${p.id}`, next);
  }
}

function addBot() {
  const used = new Set(everyone().map((p) => p.name));
  const name = BOT_NAMES.find((n) => !used.has(n)) ?? `B${app.players.size}`;
  const bot = S.newPlayer(randomId(), name, { bot: true });
  app.players.set(bot.id, bot);
  app.net.publish(`p/${bot.id}`, bot);
  schedule();
}

// ---------- what the facilitator can do ----------

// A double-click must not land on the button that takes the place of the one just pressed.
const settled = () => Date.now() - lastPhaseAt > 450;
const go = (phase) => settled() && setHost(S.withPhase(app.host, phase));
const dealRound = () => settled() && setHost(S.dealNewRound(app.host, rosterNow(), cardsDeck(), seed()));
const startCards = () => (app.host.round === 0 ? dealRound() : go('card-place'));

function removePlayer(p) {
  if (!confirm(`Take ${p.name} out of the game?`)) return;
  if (p.bot) {
    app.players.delete(p.id);
    app.net.publish(`p/${p.id}`, null);
    schedule();
  } else setHost(S.withRemoved(app.host, p.id));
}

function restart() {
  if (confirm('Start over with the same people? All dots and cards are cleared.')) setHost(S.restarted(app.host));
}

// ---------- board ----------

function boardModel() {
  const { host, me } = app;
  const players = rosterNow();
  const step = S.phaseIndex(host);
  const colorOf = new Map(players.map((p, i) => [p.id, PALETTE[i % PALETTE.length]]));
  const m = { hints: step <= 2, dots: [], ideal: null, cards: [], lines: null, mode: null, cardAxis: null, label: `Board, ${host.phase}` };
  const removed = host.removed.includes(me.id);

  const allDots = S.dots(host, players);
  if (host.phase === 'dot-place') {
    m.dots = allDots.filter((d) => d.id === me.id);
    if (!me.dotDone && !removed) m.mode = 'dot';
  } else if (host.phase === 'dot-reveal') m.dots = allDots;
  if (step >= 2) m.ideal = S.mean(allDots);
  m.dots = m.dots.map((d) => ({ x: d.x, y: d.y, label: d.name, color: colorOf.get(d.id) ?? PALETTE[0], mine: d.id === me.id }));

  if (step >= 3) {
    const showBy = host.phase === 'card-reveal';
    m.cards = S.cardBoard(host, players, cardsAll()).map((c) => ({ ...c, by: showBy ? c.by : null, spots: showBy ? c.spots : [], pending: false, selected: false }));
    const done = me.cardsDone === host.round;
    for (const c of S.myHand(host, me, cardsAll())) {
      const selected = !done && c.id === app.selected;
      if (selected) m.cardAxis = c.axis;
      m.cards.push({ id: c.id, axis: c.axis, name: c.name, pos: c.pos, by: null, spots: [], zone: null, pending: true, selected });
    }
    if (host.phase === 'card-place' && !done && m.cardAxis && !removed) m.mode = 'card';
  }
  if (step >= 5) {
    m.lines = host.lines;
    if (host.phase === 'range' && isHost()) m.mode = 'range';
  }
  return m;
}

const boardHandlers = {
  onDot(x, y, final) {
    if (app.host.phase === 'dot-place' && !app.me.dotDone) setMe({ dot: { x, y } }, { send: final });
  },
  /** Arrow keys: move my dot, or the picked card along its own axis. The picked card stays picked. */
  onNudge(dx, dy) {
    const { host, me } = app;
    if (host.phase === 'dot-place' && !me.dotDone) {
      const d = me.dot ?? { x: 50, y: 50 };
      setMe({ dot: { x: S.clamp(d.x + dx), y: S.clamp(d.y + dy) } });
    } else if (host.phase === 'card-place' && me.cardsDone !== host.round) {
      const card = S.myHand(host, me, cardsAll()).find((c) => c.id === app.selected);
      const delta = card?.axis === 'tech' ? dx : dy;
      if (card && delta) setMe({ cards: { ...me.cards, [card.id]: S.clamp((card.pos ?? 50) + delta) } });
    }
  },
  onCard(pos, final) {
    const hand = S.myHand(app.host, app.me, cardsAll());
    if (!hand.some((c) => c.id === app.selected) || app.me.cardsDone === app.host.round) return;
    setMe({ cards: { ...app.me.cards, [app.selected]: pos } }, { send: final });
    if (final) {
      // Move on to the next card that has no place yet.
      const next = hand.find((c) => c.id !== app.selected && c.pos === null);
      if (next) app.selected = next.id;
    }
  },
  onLine(axis, which, value, final) {
    setHost(S.withLine(app.host, axis, which, value), { send: final });
  },
  onMoveCard(id, value, final) {
    setHost(S.withMovedCard(app.host, id, value), { send: final });
  },
};

// ---------- panel sections ----------
// Each section is rebuilt only when the data it shows has changed.
// That keeps focus in text fields and keeps a slider from being replaced mid-drag.

const built = new Map();
function section(id, vm, build) {
  const el = document.getElementById(`sec-${id}`);
  const key = JSON.stringify(vm ?? null);
  if (built.get(id) === key) return;
  built.set(id, key);
  el.replaceChildren(...(vm ? [build(vm)].flat().filter(Boolean) : []));
  el.hidden = !vm;
}

const btn = (label, onclick, cls = '', attrs = {}) => h('button', { type: 'button', class: `btn ${cls}`, onclick, ...attrs }, label);

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 1800);
}

async function copyText(str, done) {
  try {
    await navigator.clipboard.writeText(str);
  } catch {
    const ta = h('textarea', { class: 'offscreen' });
    ta.value = str;
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast(done);
}

function qrSvg(str) {
  const qr = qrcode(0, 'M');
  qr.addData(str);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${n + 4} ${n + 4}`);
  svg.setAttribute('class', 'qr');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR code with the link to this game');
  const bg = document.createElementNS(svg.namespaceURI, 'rect');
  bg.setAttribute('width', '100%');
  bg.setAttribute('height', '100%');
  bg.setAttribute('fill', '#fff');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#000');
  svg.append(bg, path);
  return svg;
}

function renderPanel() {
  const { host, me } = app;
  const amHost = isHost();
  const players = rosterNow();
  const phase = host.phase;
  const removed = host.removed.includes(me.id);
  const hand = S.myHand(host, me, cardsAll());
  const placed = hand.filter((c) => c.pos !== null).length;
  const cardsLocked = me.cardsDone === host.round;
  const doneDots = S.dotsDone(host, players);
  const doneCards = S.cardsDone(host, players);
  const allDots = S.dots(host, players);
  const deck = cardsDeck();

  // --- what to do now ---
  section('now', { phase, amHost, removed, hasDot: Boolean(me.dot), dotDone: me.dotDone, hand: hand.length, placed, cardsLocked, round: host.round }, (v) => {
    if (v.removed) return h('div', { class: 'card' }, h('h2', {}, 'You are out of this game'), h('p', {}, 'The facilitator took you off the list. Ask them if that was a mistake.'));
    const box = (title, ...kids) => h('div', { class: 'card now' }, h('h2', {}, title), kids);
    switch (v.phase) {
      case 'lobby':
        return box(
          'Get everyone in',
          h('p', {}, v.amHost ? 'Share the link below. Start when everyone is on the list.' : 'You are in. Waiting for the facilitator to start.'),
          h('p', { class: 'soft' }, 'Look at the board while you wait. Up means more business detail: what and why. Right means more technical detail: how.'),
        );
      case 'dot-place':
        return box(
          'Step 1: Your ideal issue',
          h('p', {}, 'Think of an issue you would be happy to pick up and start on. How much business detail does it have? How much technical detail?'),
          h('p', {}, v.dotDone ? 'Your dot is locked. Nobody sees it before the reveal.' : 'Tap the board to put your dot there. Nobody sees it before the reveal.'),
        );
      case 'dot-reveal':
        return box(
          'Step 1: Here is what you think',
          h('p', {}, 'Each dot is one person. The ring is the average of all dots: the ideal issue for this team.'),
          h('p', {}, 'Talk about the dots that sit far apart. What were you thinking of?'),
        );
      case 'card-place':
        if (!v.hand) return box('Step 2: Place the cards', h('p', {}, 'You have no cards this round. Watch the board.'));
        return box(
          `Step 2: Place your cards${v.round > 1 ? ` (round ${v.round})` : ''}`,
          h('p', {}, 'Each card is one thing a person can write in an issue. How detailed is an issue that has it?'),
          h('p', {}, v.cardsLocked ? 'Your cards are locked. Nobody sees them before the reveal.' : 'Pick a card, then tap the board. Business cards move up and down. Technical cards move left and right.'),
        );
      case 'card-reveal':
        return box(
          'Step 2: All cards on the board',
          h('p', {}, 'Read each side from vague to detailed. Does the order look right?'),
          h('p', {}, 'Talk about the cards that surprise you. The exact spot matters less than the order.'),
        );
      case 'range':
        return box(
          'Step 3: Set the range',
          h('p', {}, 'Talk it through together, one side at a time.'),
          h('ul', { class: 'legend' },
            h('li', {}, h('span', { class: 'chip must' }, 'MUST'), ' has to be in every issue.'),
            h('li', {}, h('span', { class: 'chip can' }, 'CAN'), ' is welcome, and the issue is fine without it.'),
            h('li', {}, h('span', { class: 'chip not' }, 'NOT'), ' is too detailed. Leave it to the person doing the work.')),
          h('p', { class: 'soft' }, v.amHost ? 'Drag the round grips on the board, or use the sliders. If the team thinks a card sits wrong, drag the card.' : 'The facilitator moves the lines. Say what you think.'),
        );
      default:
        return box(
          'Your Definition of Ready',
          h('p', {}, 'Ready is a range, not a point. An issue is ready when it has all the green. Orange is welcome. Red is left out on purpose.'),
        );
    }
  });

  // --- facilitator buttons ---
  section('host', amHost && { phase, n: players.length, dots: doneDots.length, cards: doneCards.length, round: host.round, fresh: S.freshCards(host, deck), deck: deck.length, per: host.perPlayer }, (v) => {
    const row = (...kids) => h('div', { class: 'card host' }, h('div', { class: 'tag' }, 'Facilitator'), h('div', { class: 'row' }, kids));
    const back = (to) => btn('Back', () => go(to), 'ghost');
    switch (v.phase) {
      case 'lobby':
        return row(btn('Start step 1', () => go('dot-place'), 'primary', { id: 'btn-next', disabled: v.deck < 2 }));
      case 'dot-place':
        return row(back('lobby'), btn(`Reveal the dots (${v.dots} of ${v.n} done)`, () => go('dot-reveal'), v.dots === v.n ? 'primary' : '', { id: 'btn-next' }));
      case 'dot-reveal':
        return row(back('dot-place'), btn(v.round ? 'Next: back to the cards' : 'Next: deal the cards', startCards, 'primary', { id: 'btn-next' }));
      case 'card-place':
        return row(back('dot-reveal'), btn(`Reveal the cards (${v.cards} of ${v.n} done)`, () => go('card-reveal'), v.cards === v.n ? 'primary' : '', { id: 'btn-next' }));
      case 'card-reveal':
        return row(
          back('card-place'),
          btn(v.fresh ? `Deal more cards (${v.fresh} not seen yet)` : 'Deal more cards (second opinions)', dealRound, v.fresh ? '' : 'ghost', { id: 'btn-more' }),
          btn('Next: set the range', () => go('range'), 'primary', { id: 'btn-next' }),
        );
      case 'range':
        return row(back('card-reveal'), btn('Show the result', () => go('result'), 'primary', { id: 'btn-next' }));
      default:
        return row(back('range'), btn('New game, same people', restart, 'ghost'));
    }
  });

  // --- my cards ---
  section('hand', phase === 'card-place' && !removed && hand.length > 0 && { hand: hand.map((c) => [c.id, c.pos]), sel: app.selected, cardsLocked }, () =>
    h('div', { class: 'card' },
      h('h3', {}, 'Your cards'),
      h('div', { class: 'hand' },
        hand.map((c) =>
          h('button', {
            type: 'button',
            class: `handcard ${c.axis}${c.id === app.selected && !cardsLocked ? ' selected' : ''}`,
            'aria-pressed': String(c.id === app.selected),
            disabled: cardsLocked,
            'data-card': c.id,
            onclick: () => {
              app.selected = c.id;
              app.refocus = c.id; // the list is rebuilt: keep keyboard focus on this card
              schedule();
            },
          },
            h('span', { class: 'axis' }, c.axis === 'biz' ? 'Business · up and down' : 'Technical · left and right'),
            h('strong', {}, c.name),
            h('span', { class: 'hint' }, c.hint),
            c.example && h('span', { class: 'example' }, `Like: ${c.example}`),
            h('span', { class: `state${c.pos === null ? '' : ' ok'}` }, c.pos === null ? 'Not placed yet' : `Placed at ${Math.round(c.pos)}`))))));

  if (app.refocus) {
    [...document.querySelectorAll('.handcard')].find((el) => el.dataset.card === app.refocus)?.focus();
    app.refocus = null;
  }

  // --- my own button. On a phone it sits right under the board. ---
  const myTurn = !removed && (phase === 'dot-place' || (phase === 'card-place' && hand.length > 0));
  section('action', myTurn && { phase, hasDot: Boolean(me.dot), dotDone: me.dotDone, hand: hand.length, placed, cardsLocked }, (v) => {
    if (v.phase === 'dot-place')
      return v.dotDone
        ? h('div', { class: 'action' }, h('span', { class: 'locked' }, 'Locked in. Waiting for the others.'), btn('Change my dot', () => setMe({ dotDone: false }), 'ghost'))
        : h('div', { class: 'action' }, btn("I'm done", () => setMe({ dotDone: true }), 'primary', { disabled: !v.hasDot, id: 'btn-done' }));
    return v.cardsLocked
      ? h('div', { class: 'action' }, h('span', { class: 'locked' }, 'Locked in. Waiting for the others.'), btn('Change my cards', () => setMe({ cardsDone: 0 }), 'ghost'))
      : h('div', { class: 'action' }, btn(`I'm done (${v.placed} of ${v.hand} placed)`, () => setMe({ cardsDone: app.host.round }), 'primary', { disabled: v.placed < v.hand, id: 'btn-done' }));
  });

  // --- numbers after the dot reveal ---
  const avg = S.mean(allDots);
  const spreadNow = S.spreadOf(allDots);
  section('stats', phase === 'dot-reveal' && avg && { avg, spreadNow, n: allDots.length }, (v) => {
    const wide = v.spreadNow && (v.spreadNow.tech.width >= v.spreadNow.biz.width ? ['technical', v.spreadNow.tech] : ['business', v.spreadNow.biz]);
    return h('div', { class: 'card' },
      h('h3', {}, 'The numbers'),
      h('p', {}, `Average of ${v.n} ${v.n === 1 ? 'dot' : 'dots'}: business detail ${Math.round(v.avg.y)}, technical detail ${Math.round(v.avg.x)} (0 is vague, 100 is very detailed).`),
      wide && h('p', {}, wide[1].width < 15 ? 'You agree closely on both sides.' : `You differ most on ${wide[0]} detail: from ${Math.round(wide[1].min)} to ${Math.round(wide[1].max)}.`));
  });

  // --- range sliders (facilitator) ---
  section('range', amHost && phase === 'range' && { on: true }, () =>
    h('div', { class: 'card' },
      h('h3', {}, 'The lines'),
      ['biz', 'tech'].map((axis) =>
        h('fieldset', { class: 'sliders' },
          h('legend', {}, `${AXIS_NAMES[axis]} side`),
          ['must', 'can'].map((which) =>
            h('label', {},
              h('span', { class: `chip ${which}` }, ZONE_LABEL[which]),
              h('input', {
                type: 'range', min: 0, max: 100, step: 1, 'data-line': `${axis}-${which}`,
                'aria-label': `${AXIS_NAMES[axis]} ${ZONE_LABEL[which]} line`,
                oninput: (e) => setHost(S.withLine(app.host, axis, which, Number(e.target.value)), { send: false }),
                onchange: (e) => setHost({ ...S.withLine(app.host, axis, which, Number(e.target.value)) }),
              }),
              h('output', { 'data-out': `${axis}-${which}` })))))));
  if (amHost && phase === 'range')
    for (const axis of ['biz', 'tech'])
      for (const which of ['must', 'can']) {
        const input = document.querySelector(`[data-line="${axis}-${which}"]`);
        if (input && document.activeElement !== input) input.value = host.lines[axis][which];
        const out = document.querySelector(`[data-out="${axis}-${which}"]`);
        if (out) out.textContent = Math.round(host.lines[axis][which]);
      }

  // --- the cards as lists ---
  const placedCards = phase === 'card-reveal' || phase === 'range' || phase === 'result' ? S.cardBoard(host, players, cardsAll()) : null;
  const sum = phase === 'result' ? S.summary(host, players, cardsAll()) : null;
  section('cards', placedCards && { phase, list: placedCards.map((c) => [c.id, c.pos, c.zone, c.by.join(' ')]), ideal: sum?.ideal }, (v) => {
    const zones = v.phase !== 'card-reveal';
    const side = (axis) => {
      const list = placedCards.filter((c) => c.axis === axis);
      const item = (c) =>
        h('li', { 'data-card': c.id, 'data-zone': zones ? c.zone : null },
          zones && v.phase === 'range' && h('span', { class: `chip ${c.zone}` }, ZONE_LABEL[c.zone]),
          h('span', { class: 'name' }, c.name),
          v.phase === 'card-reveal' && h('span', { class: 'by' }, c.by.join(' ')));
      if (v.phase === 'result')
        return h('div', { class: 'side' },
          h('h3', {}, `${AXIS_NAMES[axis]} side`),
          ['must', 'can', 'not'].map((z) =>
            h('div', { class: `zone ${z}` },
              h('h4', {}, ZONE_LONG[z]),
              h('ul', {}, list.filter((c) => c.zone === z).map(item), !list.some((c) => c.zone === z) && h('li', { class: 'soft' }, 'Nothing here')))));
      return h('div', { class: 'side' }, h('h3', {}, `${AXIS_NAMES[axis]}: vague to detailed`), h('ol', {}, list.map(item)), !list.length && h('p', { class: 'soft' }, 'No cards yet.'));
    };
    const where = { must: 'MUST zone', can: 'CAN zone', not: 'red zone' };
    return h('div', { class: 'card cards' },
      side('biz'),
      side('tech'),
      v.phase === 'result' && v.ideal && h('p', { class: 'ideal-line' }, `Your ideal issue from step 1 lands in the ${where[v.ideal.biz]} for business detail and in the ${where[v.ideal.tech]} for technical detail.`),
      v.phase === 'result' && h('div', { class: 'row' },
        btn('Copy as Markdown', () => copyText(toMarkdown(S.summary(app.host, rosterNow(), cardsAll()), rosterNow().map((p) => p.name), new Date().toISOString().slice(0, 10)), 'Copied. Paste it in your wiki.'), 'primary', { id: 'btn-copy-md' }),
        btn('Save picture', () => downloadPng($('#board'), 'definition-of-ready.png', board.background()))));
  });

  // --- who is here ---
  const doneSet = new Set(phase === 'dot-place' ? doneDots : phase === 'card-place' ? doneCards : []);
  const showDone = phase === 'dot-place' || phase === 'card-place';
  section('players', { list: players.map((p) => [p.id, p.name, doneSet.has(p.id)]), showDone, amHost, me: me.id, hostId: host.hostId, local: isLocal(app.code), lobby: phase === 'lobby' }, (v) =>
    h('div', { class: 'card' },
      h('h3', {}, `Players (${players.length})`),
      h('ul', { class: 'players' },
        players.map((p, i) =>
          h('li', { 'data-player': p.name },
            h('span', { class: 'avatar', style: `background:${PALETTE[i % PALETTE.length]}` }, p.name),
            h('span', { class: 'who' }, p.id === v.me ? 'You' : p.bot ? 'Pretend teammate' : 'Player', p.id === v.hostId && ' · facilitator'),
            v.showDone && h('span', { class: `done${doneSet.has(p.id) ? ' yes' : ''}` }, doneSet.has(p.id) ? 'Done' : 'Thinking'),
            v.amHost && p.id !== v.me && btn('Remove', () => removePlayer(p), 'tiny', { 'aria-label': `Remove ${p.name}` })))),
      v.amHost && v.local && v.lobby && btn('Add a pretend teammate', addBot, 'ghost', { id: 'btn-bot' })));

  // --- invite ---
  section('invite', phase === 'lobby' && { code: app.code }, () =>
    isLocal(app.code)
      ? h('div', { class: 'card' },
          h('h3', {}, 'Practice room'),
          h('p', {}, 'This room lives only in this browser. Add pretend teammates, or open the link in another tab to be a second player yourself.'),
          h('div', { class: 'row' }, btn('Copy link', () => copyText(shareUrl(), 'Link copied'))))
      : h('div', { class: 'card invite' },
          h('h3', {}, 'Invite the team'),
          qrSvg(shareUrl()),
          h('p', { class: 'code' }, 'Code ', h('strong', {}, app.code)),
          h('p', { class: 'link' }, shareUrl()),
          h('div', { class: 'row' }, btn('Copy link', () => copyText(shareUrl(), 'Link copied'), 'primary'))));

  // --- deck (facilitator, lobby) ---
  section('deck', amHost && phase === 'lobby' && { deck: host.deck, custom: host.custom, per: host.perPlayer }, () => {
    const on = new Set(host.deck);
    const all = cardsAll();
    const list = (axis) =>
      h('div', { class: 'side' },
        h('h4', {}, `${AXIS_NAMES[axis]} cards`),
        h('ul', { class: 'deck' },
          all.filter((c) => c.axis === axis).map((c) =>
            h('li', {},
              h('label', { title: c.example ? `${c.hint} Like: ${c.example}` : c.hint },
                h('input', { type: 'checkbox', checked: on.has(c.id), onchange: (e) => setHost(S.withDeck(app.host, c.id, e.target.checked)) }),
                h('span', {}, c.name),
                c.seen != null && h('span', { class: 'seen' }, `${c.seen} %`))))));
    return h('details', { class: 'card', open: app.deckOpen, ontoggle: (e) => (app.deckOpen = e.target.open) },
      h('summary', {}, `Cards in the deck (${cardsDeck().length} of ${all.length})`),
      h('p', { class: 'soft' }, 'The percent shows how many of 108 real issues had this in the text.'),
      h('label', { class: 'inline' }, 'Cards per player and round ',
        h('select', { onchange: (e) => setHost({ ...app.host, perPlayer: Number(e.target.value) }) },
          [2, 3, 4].map((n) => h('option', { value: n, selected: n === host.perPlayer }, n)))),
      list('biz'),
      list('tech'),
      h('form', {
        class: 'add',
        onsubmit: (e) => {
          e.preventDefault();
          const data = new FormData(e.target);
          setHost(S.withCustomCard(app.host, { id: `c-${randomId(6)}`, axis: data.get('axis'), name: data.get('name') }));
        },
      },
        h('h4', {}, 'Add your own card'),
        h('select', { name: 'axis', 'aria-label': 'Side' }, h('option', { value: 'biz' }, 'Business'), h('option', { value: 'tech' }, 'Technical')),
        h('input', { name: 'name', maxlength: 24, required: true, placeholder: 'Short name', 'aria-label': 'Card name' }),
        h('button', { class: 'btn', type: 'submit' }, 'Add')));
  });
}

// ---------- render ----------

function show(view) {
  document.body.dataset.view = view;
  for (const el of document.querySelectorAll('[data-screen]')) el.hidden = el.dataset.screen !== view;
}

function render() {
  if (document.body.dataset.view !== 'game') return;
  const status = $('#status');
  status.dataset.status = app.status;
  status.textContent = app.status === 'online' ? 'Connected' : 'Connecting…';
  $('#room').textContent = isLocal(app.code) ? 'Practice room' : `Room ${app.code}`;

  const waiting = !app.host;
  $('#waiting').hidden = !waiting;
  $('#play').hidden = waiting;
  if (waiting) {
    $('#waiting-text').textContent = app.noHost
      ? 'No game answers on this code. Check the link, or ask the facilitator to open their page again.'
      : 'Looking for the game…';
    return;
  }
  const step = STEP_OF[app.host.phase];
  document.querySelectorAll('#steps li').forEach((li, i) => {
    li.classList.toggle('current', i + 1 === step);
    li.classList.toggle('past', i + 1 < step);
    if (i + 1 === step) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
  });
  renderPanel();
  board.render(boardModel());
}

// ---------- start ----------

async function connect() {
  show('game');
  board ??= createBoard($('#board'), boardHandlers);
  render();
  setTimeout(() => {
    if (!app.host) {
      app.noHost = true;
      render();
    }
  }, 7000);
  app.net = await openTransport(app.code, { onMessage, onStatus });
  greet(); // the connection can be up before `app.net` is set
}

function enter(code, name, asHost) {
  app.code = code;
  app.me = S.newPlayer(randomId(), name);
  save(keyMe(), app.me);
  if (asHost) {
    app.host = S.newHost(app.me.id, DEFAULT_DECK);
    save(keyHost(), app.host);
  }
  if (location.hash.slice(1) !== code) location.hash = code;
  return connect();
}

function wire() {
  const nameOf = (form) => S.cleanName(new FormData(form).get('name'));
  const remember = (name) => {
    try {
      localStorage.setItem('dorgame:name', name);
    } catch {
      /* fine without */
    }
  };
  let lastName = '';
  try {
    lastName = localStorage.getItem('dorgame:name') ?? '';
  } catch {
    /* fine without */
  }
  for (const input of document.querySelectorAll('input[name="name"]')) input.value = lastName;

  $('#form-start').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameOf(e.target);
    if (!name) return;
    remember(name);
    const practice = e.submitter?.value === 'practice';
    const msg = $('#start-msg');
    if (practice) {
      await enter(makeCode('L'), name, true);
      for (let i = 0; i < 4; i++) addBot();
      return;
    }
    for (const b of e.target.querySelectorAll('button')) b.disabled = true;
    msg.textContent = 'Finding a server…';
    const code = await pickBroker();
    for (const b of e.target.querySelectorAll('button')) b.disabled = false;
    if (!code) {
      msg.textContent = 'Could not reach a game server. Check your network and try again. Practice alone still works.';
      return;
    }
    msg.textContent = '';
    await enter(code, name, true);
  });

  $('#form-code').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = String(new FormData(e.target).get('code'));
    const code = parseCode(raw.includes('#') ? raw.split('#').pop() : raw);
    if (!code) {
      $('#code-msg').textContent = 'That code does not look right. It is 6 letters and digits.';
      return;
    }
    location.hash = code;
  });

  $('#form-join').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameOf(e.target);
    if (!name) return;
    remember(name);
    enter(app.code, name, false);
  });

  $('#room').addEventListener('click', () => copyText(shareUrl(), 'Link copied'));
  window.addEventListener('hashchange', () => {
    if (parseCode(location.hash.slice(1)) !== app.code) location.reload();
  });
}

function boot() {
  wire();
  const code = parseCode(location.hash.slice(1));
  if (!code) return show('home');
  app.code = code;
  const me = load(keyMe());
  app.me = me ? S.sanitizePlayer(me, me.id) : null;
  if (!app.me) {
    $('#join-code').textContent = isLocal(code) ? 'the practice room' : `room ${code}`;
    return show('join');
  }
  const host = S.sanitizeHost(load(keyHost()));
  if (host?.hostId === app.me.id) app.host = host;
  return connect();
}

boot();
