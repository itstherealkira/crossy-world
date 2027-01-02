// Online 1v1 via uitnodigingslink: WebRTC (PeerJS), deterministische lockstep met inputvertraging.
// Beide spelers draaien dezelfde simulatie; alleen inputs gaan over de lijn.
import { STEP } from './taiga-fighter-config.js';
const DELAY = 5;                                   // frames (~83 ms)
export const inviteId = () => (typeof location !== 'undefined' && (location.hash.match(/^#taiga-mp=([\w-]+)$/) || [])[1]) || null;

function loadPeer() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Kan de netwerkbibliotheek niet laden')); }; document.head.appendChild(s); });
}
/** hostId === null: maak een kamer. Anders: doe mee. Precies één tegenstander. */
export async function connect(hostId, { onLink, onOpen, onData, onClose }) {
  await loadPeer();
  let conn = null, closed = false;
  const peer = new window.Peer(hostId ? undefined : 'cw-' + crypto.randomUUID());
  const end = (why) => { if (closed) return; closed = true; peer.destroy(); onClose(why); };
  const wire = (c) => { conn = c; c.on('open', onOpen); c.on('data', onData); c.on('close', () => end('De andere speler is weg.')); c.on('error', () => end('Verbindingsfout.')); };
  peer.on('open', (id) => { if (hostId) wire(peer.connect(hostId, { reliable: true })); else onLink(location.origin + location.pathname + '#taiga-mp=' + id); });
  peer.on('connection', (c) => { if (hostId || conn) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }); return; } wire(c); });
  peer.on('error', (e) => end(e.type === 'peer-unavailable' ? 'Deze uitnodiging is niet meer geldig.' : 'Netwerkfout: ' + e.type));
  return { send: (m) => { if (conn && conn.open) conn.send(m); }, close: () => { closed = true; peer.destroy(); } };
}
/** zelfde toevalsgetallen bij beide spelers */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const real = Math.random;
export function withRandom(rng, fn) { const prev = Math.random; Math.random = rng; try { return fn(); } finally { Math.random = prev; } }
export const withRealRandom = (fn) => withRandom(real, fn);

export class Lockstep {
  constructor(me, round, seed, send) {
    this.me = me; this.round = round; this.rng = seeded(seed); this.send = send; this.frame = 0; this.sent = DELAY; this.acc = 0; this.desync = false;
    this.inputs = [new Map(), new Map()]; this.hashes = new Map(); this.presses = []; this.skip = false; this.stall = 0;
    for (let i = 0; i < DELAY; i++) for (const m of this.inputs) m.set(i, { x: 0, z: 0, d: false, p: [] });
  }
  receive(m) {
    if (m.r !== this.round) return;
    if (m.t === 'in') this.inputs[1 - this.me].set(m.f, m);
    if (m.t === 'hash') { const h = this.hashes.get(m.f); if (h === undefined) this.hashes.set(m.f, m.h); else if (h !== m.h) this.desync = true; }
  }
  advance(game, dt, local) {
    this.acc = Math.min(this.acc + dt, STEP * 8);
    let n = 0;
    while (this.acc >= STEP && n < 6) {
      if (this.sent <= this.frame + DELAY) {
        const m = { t: 'in', r: this.round, f: this.sent++, x: local.x, z: local.z, d: local.down, p: this.presses.splice(0), s: this.skip };
        this.skip = false; this.inputs[this.me].set(m.f, m); this.send(m);
      }
      const a = this.inputs[0].get(this.frame), b = this.inputs[1].get(this.frame);
      if (!a || !b) { this.stall += dt; return; }
      this.stall = 0;
      withRandom(this.rng, () => {
        [a, b].forEach((inp, i) => { const f = game.fighters[i]; f.in.x = inp.x; f.in.z = inp.z; f.in.down = inp.d; inp.p.forEach((k) => f.press(k)); });
        if (a.s || b.s) game.skipEntrance();
        game.step(STEP);
      });
      this.inputs[0].delete(this.frame); this.inputs[1].delete(this.frame);
      this.frame++; this.acc -= STEP; n++;
      if (this.frame % 60 === 0) this.check(game);
    }
  }
  check(game) {
    const h = game.fighters.map((f) => [Math.round(f.x), Math.round(f.y), Math.round(f.damage), f.stocks, Math.round((f.z || 0) * 100)].join()).join('|') + '|' + (game.kbBroken ? game.kbBroken.size : 0), other = this.hashes.get(this.frame);
    if (other === undefined) this.hashes.set(this.frame, h); else if (other !== h) this.desync = true;
    this.send({ t: 'hash', r: this.round, f: this.frame, h });
  }
}
