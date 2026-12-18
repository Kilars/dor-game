// Getting state from one browser to the others.
//
// GitHub Pages has no server, so the game talks through a free public message
// server (MQTT over a secure WebSocket). Each piece of state is sent as a
// "retained" message: the server is asked to keep the last one for late joiners.
// Public servers do not always do that, so the game does not count on it:
// a browser that comes online says hello, and the others answer with their state.
//
// Topics, per room:   host        the facilitator's state
//                     p/<id>      one player's state
//                     hello       "I just got here, tell me what you have" (never kept)
//
// A room code starts with one character that says where the room lives:
//   0, 1 = index in BROKERS      L = this browser only (practice and tests)

export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const MAX_PAYLOAD = 30000;
const CODE_RE = /^[01L][A-Z2-9]{5}$/;

export function randomChars(n, alphabet = ALPHABET) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

export const randomId = (n = 10) => randomChars(n, 'abcdefghijklmnopqrstuvwxyz0123456789');
export const makeCode = (prefix) => prefix + randomChars(5);
export const isLocal = (code) => code.startsWith('L');
export const parseCode = (raw) => {
  // The first character is a digit. People read it off a screen and type the letter O or I.
  const code = String(raw ?? '').replace(/[^0-9a-zA-Z]/g, '').toUpperCase().replace(/^O/, '0').replace(/^I/, '1');
  return CODE_RE.test(code) ? code : null;
};

function decode(payload) {
  if (!payload || payload.length === 0) return null; // an empty message clears the topic
  if (payload.length > MAX_PAYLOAD) return undefined;
  try {
    return JSON.parse(typeof payload === 'string' ? payload : new TextDecoder().decode(payload));
  } catch {
    return undefined;
  }
}

/**
 * Join a room. Returns { publish(key, obj, { retain }), close() }.
 * onMessage(key, obj) is called for every message, obj = null when cleared.
 * onStatus('online' | 'offline') follows the connection.
 */
export async function openTransport(code, handlers) {
  return isLocal(code) ? openLocal(code, handlers) : openMqtt(code, handlers);
}

async function openMqtt(code, { onMessage, onStatus }) {
  const { connect } = await import('../vendor/mqtt.esm.js');
  const base = `dorgame/v1/${code}/`;
  const client = connect(BROKERS[Number(code[0])], {
    clientId: `dor_${randomId(12)}`,
    clean: true,
    keepalive: 30,
    reconnectPeriod: 1500,
    connectTimeout: 8000,
  });
  client.on('connect', () => {
    client.subscribe(`${base}#`, { qos: 1 }, (err) => onStatus(err ? 'offline' : 'online'));
  });
  for (const ev of ['close', 'offline', 'error']) client.on(ev, () => onStatus('offline'));
  client.on('message', (topic, payload) => {
    if (!topic.startsWith(base)) return;
    const obj = decode(payload);
    if (obj !== undefined) onMessage(topic.slice(base.length), obj);
  });
  return {
    publish: (key, obj, { retain = true } = {}) => client.publish(base + key, obj === null ? '' : JSON.stringify(obj), { qos: 1, retain }),
    close: () => client.end(true),
  };
}

// Same-browser rooms: tabs talk over a BroadcastChannel, and localStorage plays
// the part of the server that remembers the last message per topic.
function openLocal(code, { onMessage, onStatus }) {
  const base = `dorgame:room:${code}:`;
  const channel = new BroadcastChannel(base);
  channel.onmessage = (e) => {
    const obj = decode(e.data?.json);
    if (typeof e.data?.key === 'string' && obj !== undefined) onMessage(e.data.key, obj);
  };
  queueMicrotask(() => {
    onStatus('online');
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(base)) continue;
      const obj = decode(localStorage.getItem(k));
      if (obj !== undefined && obj !== null) onMessage(k.slice(base.length), obj);
    }
  });
  return {
    publish: (key, obj, { retain = true } = {}) => {
      const json = obj === null ? '' : JSON.stringify(obj);
      if (obj === null) localStorage.removeItem(base + key);
      else if (retain) localStorage.setItem(base + key, json);
      channel.postMessage({ key, json });
    },
    close: () => channel.close(),
  };
}

/** Try each public server in turn. Resolves with a room code on the first one that answers. */
export async function pickBroker(timeoutMs = 7000) {
  for (let i = 0; i < BROKERS.length; i++) {
    const code = makeCode(String(i));
    const ok = await new Promise((resolve) => {
      let done = false;
      let transport = null;
      const finish = (v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        transport?.close();
        resolve(v);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      openMqtt(code, { onMessage() {}, onStatus: (s) => s === 'online' && finish(true) }).then(
        (t) => {
          transport = t;
          if (done) t.close();
        },
        () => finish(false),
      );
    });
    if (ok) return code;
  }
  return null;
}
