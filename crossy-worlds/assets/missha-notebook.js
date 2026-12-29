/* Missha's world: Het Gesloten Schetsboek — a CLOSED lane map (deliberately NOT an open map).
 * Extends the supplied Crossy Worlds engine the same way glitch-server.js and lewis-creators.js do.
 *
 * Missha is a creative girl with round glasses, a side ponytail and a pencil behind her ear. She never goes
 * anywhere without her coral notebook: whatever she erases in it disappears from the map, and whatever she draws
 * in it appears on the map.
 *
 * Skills:  Q = Gum       (Missha rubs out the objects right in front of her in her notebook: props, scribble
 *                         walls and sliding pencils / ink blots in a 3-wide zone up to 3 rows ahead disappear
 *                         from the map for the rest of the round · 9 s)
 *          E = Tekenen   (Missha draws an object in her notebook and it appears on the map for the rest of the
 *                         round: a bridge across the next ink river, or a wall on the next pencil lane that stops
 *                         everything sliding towards her · 14 s)
 *
 * The map is closed: an open sketchbook lying on a desk, with the spiral binding on one side and the stacked page
 * edges on the other. Nothing enters or leaves:
 *   - Pencils, ink blots and rulers slide out from under the binding / page edges and disappear into them again.
 *   - Drifting on a ruler never carries Missha off the page; the edge stops her.
 *   - Every 14 rows a scribble wall closes the page except for one 2-tile gap. The Gum can rub a way through.
 *
 * Lewis' garganta only visits lane maps, so it can also drop Lewis into this sketchbook; the map then runs its
 * own rules with Lewis' look and skills. Erased tiles, bridges and walls are session-only round state. */
export const misshaArt = `<defs><radialGradient id="misshaAura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#bcd3ff" stop-opacity=".7"/><stop offset="1" stop-color="#bcd3ff" stop-opacity="0"/></radialGradient></defs><circle cx="76" cy="72" r="62" fill="url(#misshaAura)"/><g fill="none" stroke="#5b8def" stroke-width="2" stroke-linecap="round" opacity=".75"><path d="M18 34l4 8 8 1-6 6 2 8-8-4-7 4 2-8-6-6 8-1z"/><path d="M122 92c4-6 12-2 8 4l-8 8-8-8c-4-6 4-10 8-4z"/><path d="M118 118q6-6 12 0t12 0"/></g><ellipse cx="76" cy="128" rx="38" ry="7" fill="#000" opacity=".2"/><rect x="63" y="98" width="8" height="24" rx="3" fill="#2b2f4a"/><rect x="81" y="98" width="8" height="24" rx="3" fill="#2b2f4a"/><ellipse cx="66" cy="124" rx="8" ry="4.5" fill="#c2413b"/><ellipse cx="86" cy="124" rx="8" ry="4.5" fill="#c2413b"/><path d="M55 102h42l-6-20H61z" fill="#2c3e66"/><path d="M64 84l-3 18M76 84v18M88 84l3 18" stroke="#1f2c4d" stroke-width="1.5"/><rect x="57" y="58" width="38" height="30" rx="9" fill="#5b8def"/><path d="M66 58l10 11 10-11z" fill="#fff"/><circle cx="76" cy="75" r="1.8" fill="#fff"/><circle cx="76" cy="82" r="1.8" fill="#fff"/><path d="M94 64l12-14" stroke="#5b8def" stroke-width="9" stroke-linecap="round"/><circle cx="107" cy="48" r="5" fill="#f2c6a0"/><path d="M101 60l16-30" stroke="#ffcf4d" stroke-width="5" stroke-linecap="round"/><path d="M116 32l2.5-4.5" stroke="#ff8fb1" stroke-width="5" stroke-linecap="round"/><path d="M101 60l-2 5" stroke="#f2d1a6" stroke-width="4" stroke-linecap="round"/><path d="M99.4 64l-.8 1.6" stroke="#333" stroke-width="2.4" stroke-linecap="round"/><g transform="rotate(-10 52 84)"><rect x="36" y="66" width="32" height="36" rx="3" fill="#ff7a59"/><rect x="36" y="66" width="32" height="36" rx="3" fill="none" stroke="#c4503a" stroke-width="2"/><rect x="42" y="76" width="20" height="10" rx="2" fill="#fff8ec"/><path d="M45 81h14" stroke="#5b8def" stroke-width="1.6"/><path d="M52 92l2.4 4.6 5 .7-3.6 3.5.9 5-4.7-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#ffe14d"/><g fill="none" stroke="#c9ccd6" stroke-width="2"><circle cx="42" cy="66" r="2.6"/><circle cx="49" cy="66" r="2.6"/><circle cx="56" cy="66" r="2.6"/><circle cx="63" cy="66" r="2.6"/></g></g><circle cx="58" cy="82" r="5" fill="#f2c6a0"/><path d="M58 32c-10 4-14 24-8 34h52c6-10 2-30-8-34z" fill="#4a2f27"/><ellipse cx="104" cy="44" rx="9" ry="14" fill="#4a2f27" transform="rotate(18 104 44)"/><rect x="95" y="30" width="7" height="9" rx="3" fill="#ffcf4d" transform="rotate(18 98 34)"/><circle cx="76" cy="42" r="20" fill="#f2c6a0"/><path d="M55 40c0-14 9-21 21-21s21 7 21 21c-6-2-12-8-14-13-3 6-12 11-28 13z" fill="#4a2f27"/><circle cx="68.5" cy="44" r="6.2" fill="#fff" fill-opacity=".35" stroke="#3b2a4a" stroke-width="2"/><circle cx="83.5" cy="44" r="6.2" fill="#fff" fill-opacity=".35" stroke="#3b2a4a" stroke-width="2"/><path d="M74.7 44h2.6" stroke="#3b2a4a" stroke-width="2"/><circle cx="68.5" cy="44.5" r="2.2" fill="#2b2230"/><circle cx="83.5" cy="44.5" r="2.2" fill="#2b2230"/><circle cx="69.3" cy="43.6" r=".8" fill="#fff"/><circle cx="84.3" cy="43.6" r=".8" fill="#fff"/><circle cx="63" cy="52" r="3.2" fill="#ff8fa3" opacity=".55"/><circle cx="89" cy="52" r="3.2" fill="#ff8fa3" opacity=".55"/><path d="M71 54q5 4 10 0" fill="none" stroke="#9b4b3c" stroke-width="2" stroke-linecap="round"/><path d="M92 26l9-11" stroke="#ffcf4d" stroke-width="3.5" stroke-linecap="round"/><path d="M100 16l1.6-2" stroke="#ff8fb1" stroke-width="3.5" stroke-linecap="round"/><g fill="#ffb3c7"><rect x="26" y="104" width="3" height="3" rx="1"/><rect x="33" y="110" width="2.5" height="2.5" rx="1"/><rect x="24" y="114" width="2" height="2" rx="1"/></g>`;

const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => 1 - (1 - k) * (1 - k);

// Lane pattern of the sketchbook (G = paper, R = pencil lane, W = ink river, K = scribble wall with one gap).
const PATTERN = 'GGRRGWWGRRRGGK';
const GATE = PATTERN.indexOf('K');

const ERASE_CD = 9, ERASE_AHEAD = 3, DRAW_CD = 14, DRAW_AHEAD = 4;
const REVEAL = 0.55, ROAD_LEN = 1.65; // ROAD_LEN = the engine's length of a rolling obstacle

const INK = '#2f55d4', PAPER = '#fbf6e9', CORAL = '#ff7a59', PINK = '#ff8fb1', YELLOW = '#ffcf4d', NAVY = '#2c3e66';
const BLUE = '#5b8def', SKIN = '#f2c6a0', HAIR = '#4a2f27';
const CRUMBS = ['#ffb3c7', '#e7b9c6', '#d9d4cc', '#ffffff'];
const INKDROPS = [INK, '#6f86ff', '#1b1f4a', '#ffffff'];

const DEATH = {
  block: (n) => `Au! ${n} werd geraakt door een schuivend potlood. Gum het weg (Q) of teken een muur (E).`,
  blot: (n) => `Splets! Een inktvlek sprong boven op ${n}. Kijk goed uit op de potloodbaan.`,
  splash: (n) => `${n} viel in de inktrivier. Spring op een drijvende liniaal of teken een brug (E).`,
  wall: (n) => `De liniaal gleed onder de bladrand en ${n} viel in de inkt! Spring op tijd verder.`,
  idle: (n) => `${n} bleef te lang staan en het schetsboek klapte dicht! Blijf doorlopen.`,
};

export function installMissha(Engine) {
  const p = Engine.prototype;
  const original = {};
  for (const name of ['reset', 'activate', 'update', 'character', 'decoration', 'obstacle', 'drawOverlay', 'special', 'tree', 'lose', 'kind', 'hazards', 'onLily'])
    original[name] = p[name];

  // The map belongs to the world; the look and skills belong to Missha herself (Lewis can visit via a garganta).
  const inWorld = (game) => game.world?.id === 'missha';
  const isHero = (game) => inWorld(game) && !game.lewisHome;
  const heroName = (game) => (game.lewisHome ? 'Lewis' : 'Missha');

  const isGate = (row) => row > 1 && mod(row, PATTERN.length) === GATE;
  const gapAt = (row) => 1 + Math.floor(hash(row * 4.13 + 2.9) * 8);
  const inGap = (row, x) => { const g = gapAt(row); return x === g || x === g + 1; };
  const laneDir = (row) => (row % 2 === 0 ? 1 : -1); // same rule as the engine's hazards()
  const key = (row, x) => `${row}:${x}`;

  p.misshaInit = function () {
    this.misshaErased = new Map(); // "row:x" -> time it was rubbed out
    this.misshaBridges = new Map(); // "row:x" -> { born }
    this.misshaWalls = new Map(); // row -> { x, born }
    this.misshaDrawn = 0;
    this.misshaFx = [];
    this.misshaPop = null;
    this.misshaBook = null;
    this.misshaSweep = null;
    this.misshaCast = 0;
    this.misshaTidy = 0;
  };
  const ensure = (game) => { if (!game.misshaFx) game.misshaInit(); };

  p.reset = function () {
    const result = original.reset.call(this);
    this.misshaInit();
    if (this.events && !this.events.__misshaWrapped) {
      const end = this.events.end, game = this;
      this.events.end = (message) => end(inWorld(game) && /eagle/i.test(message || '') ? DEATH.idle(heroName(game)) : message);
      this.events.__misshaWrapped = true;
    }
    return result;
  };

  p.kind = function (row) {
    if (!inWorld(this)) return original.kind.call(this, row);
    if (row <= 1) return 'grass';
    const t = PATTERN[mod(row, PATTERN.length)];
    return t === 'W' ? 'water' : t === 'R' ? 'road' : 'grass';
  };

  p.special = function (row) { return inWorld(this) ? false : original.special.call(this, row); };

  // Closed map: the binding and the page edges block everything outside 0–10. Scribble walls close the page
  // across except for their gap. Erased tiles are free; drawn walls block.
  p.tree = function (row, x) {
    if (!inWorld(this)) return original.tree.call(this, row, x);
    const wall = this.misshaWalls?.get(row);
    if (wall && wall.x === x) return true;
    if (x < 0 || x > 10) return true;
    if (this.misshaErased?.has(key(row, x))) return false;
    if (isGate(row)) return !inGap(row, x);
    if ((isGate(row - 1) && inGap(row - 1, x)) || (isGate(row + 1) && inGap(row + 1, x))) return false;
    return original.tree.call(this, row, x);
  };

  // A drawn wall stops everything sliding towards it: the pencil lane behind the wall stays empty.
  p.hazards = function (row) {
    const list = original.hazards.call(this, row);
    if (!inWorld(this)) return list;
    const wall = this.misshaWalls?.get(row);
    if (!wall || this.kind(row) !== 'road') return list;
    const out = [];
    for (const h of list) {
      let x0 = h.x - h.len / 2, x1 = h.x + h.len / 2;
      if (h.dir > 0) x1 = Math.min(x1, wall.x - 0.5);
      else x0 = Math.max(x0, wall.x + 0.5);
      if (x1 - x0 < 0.05) continue;
      const dammed = x1 - x0 < h.len - 0.001;
      out.push({ ...h, x: (x0 + x1) / 2, len: x1 - x0, dammed });
    }
    return out;
  };

  // A drawn bridge is safe ground on the ink river.
  p.onLily = function () {
    if (inWorld(this) && this.misshaBridges?.has(key(this.row, Math.round(this.x)))) return true;
    return original.onLily ? original.onLily.call(this) : false;
  };

  p.lose = function (message, eagle = false) {
    if (!inWorld(this)) return original.lose.call(this, message, eagle);
    if (!eagle && /drifted off/.test(message || '')) {
      // Closed map: the page edge stops the drift instead of letting anyone float off the map.
      this.x = clamp(this.x, -0.45, 10.45);
      return;
    }
    if (!eagle) {
      const n = heroName(this);
      if (/^Oops!/.test(message || '')) {
        const hit = this.hazards(this.row).find((h) => Math.abs(h.x - this.x) < h.len / 2 + 0.22);
        message = hit && mod(this.row + hit.index, 3) === 0 ? DEATH.blot(n) : DEATH.block(n);
      } else if (/^Splash!/.test(message || '')) message = this.x < 0 || this.x > 10 ? DEATH.wall(n) : DEATH.splash(n);
    }
    if (!eagle && isHero(this) && this.mode === 'playing' && !this.death) {
      this.misshaBurst(this.x, this.row, 24, INKDROPS, 20);
      this.shake = Math.max(this.shake, 0.3);
    }
    return original.lose.call(this, message, eagle);
  };

  p.misshaBurst = function (x, row, z, colors, count, speed = 1) {
    if (!this.misshaFx) this.misshaFx = [];
    const n = this.reducedMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.5 + Math.random() * 2.2) * speed;
      this.misshaFx.push({ x, r: row, z, vx: Math.cos(a) * v, vr: Math.sin(a) * v * 0.6, vz: 50 + Math.random() * 120,
        g: 260, age: 0, life: 0.5 + Math.random() * 0.6, color: colors[i % colors.length], size: 2.5 + Math.random() * 3.5 });
    }
    if (this.misshaFx.length > 400) this.misshaFx.splice(0, this.misshaFx.length - 400);
  };

  // ---------------------------------------------------------------- skills

  p.activate = function (slot) {
    if (!isHero(this) || (slot !== 'flight' && slot !== 'shield')) return original.activate.call(this, slot);
    if (this.mode !== 'playing' || this.death) return false;
    ensure(this);
    const ok = slot === 'flight' ? this.misshaErase() : this.misshaDraw();
    if (ok) this.events.skills?.(Math.ceil(this.flightCooldown), Math.ceil(this.shieldCooldown));
    return ok;
  };

  // Q — Gum: rub out everything in a 3-wide zone from one row behind to three rows ahead.
  p.misshaErase = function () {
    if (this.flightCooldown > 0) return false;
    const cx = clamp(Math.round(this.x), 0, 10);
    let props = 0, rolling = 0;
    for (let r = Math.max(0, this.row - 1); r <= this.row + ERASE_AHEAD; r++) {
      const wall = this.misshaWalls.get(r);
      for (let x = cx - 1; x <= cx + 1; x++) {
        if (x < 0 || x > 10 || (wall && wall.x === x)) continue; // the page edges and her own drawings stay
        if (this.tree(r, x)) {
          this.misshaErased.set(key(r, x), this.time);
          props++;
          this.misshaBurst(x, r, 20, CRUMBS, 10, 0.7);
        }
      }
      if (this.kind(r) !== 'road') continue;
      for (const h of this.hazards(r)) {
        if (Math.abs(h.x - cx) > 1.5 + h.len / 2) continue;
        this.cleared.add(`${r}:${h.index}`);
        rolling++;
        if (h.x > -1 && h.x < 11) this.misshaBurst(clamp(h.x, 0, 10), r, 18, CRUMBS, 12, 0.8);
      }
    }
    if (!props && !rolling) {
      this.misshaPop = { text: 'NIKS TE GUMMEN', sub: 'Ga vlak voor een object, krabbelmuur of potlood staan', color: '#c9c2b0', age: 0, small: true };
      return false;
    }
    this.flightCooldown = ERASE_CD;
    this.misshaCast = 0.7;
    this.misshaBook = { kind: 'erase', age: 0 };
    this.misshaSweep = { x: cx, r: this.row, age: 0 };
    this.sfx('gift');
    this.shake = Math.max(this.shake, 0.12);
    const parts = [];
    if (props) parts.push(`${props} ${props === 1 ? 'object' : 'objecten'}`);
    if (rolling) parts.push(`${rolling} ${rolling === 1 ? 'potlood' : 'potloden'}`);
    this.misshaPop = { text: 'GUM!', sub: `${parts.join(' en ')} uit het schetsboek gegumd`, color: PINK, age: 0 };
    return true;
  };

  // E — Tekenen: draw a bridge across the next ink river or a wall on the next pencil lane.
  p.misshaDraw = function () {
    if (this.shieldCooldown > 0) return false;
    const cx = clamp(Math.round(this.x), 0, 10);
    let made = null;
    for (let r = this.row; r <= this.row + DRAW_AHEAD && !made; r++) {
      const k = this.kind(r);
      if (k === 'road' && !this.misshaWalls.has(r)) {
        // Upstream of Missha's column, so everything sliding towards her is stopped by the wall.
        // At the very edge of the page the wall plugs the opening the pencils come out of.
        const x = cx - laneDir(r);
        this.misshaWalls.set(r, { x, born: this.time });
        made = { kind: 'wall', x, r };
      } else if (k === 'water' && !this.misshaBridges.has(key(r, cx))) {
        let n = 0;
        while (this.kind(r + n) === 'water' && n < 4) { this.misshaBridges.set(key(r + n, cx), { born: this.time + n * 0.15 }); n++; }
        made = { kind: 'bridge', x: cx, r, n };
      }
    }
    if (!made) {
      this.misshaPop = { text: 'NIKS TE TEKENEN', sub: 'Teken vlak voor een potloodbaan of inktrivier', color: '#c9c2b0', age: 0, small: true };
      return false;
    }
    this.shieldCooldown = DRAW_CD;
    this.misshaDrawn++;
    this.misshaCast = 0.9;
    this.misshaBook = { kind: made.kind, age: 0 };
    this.sfx('powerup');
    this.misshaBurst(clamp(made.x, 0, 10), made.r, 30, INKDROPS, 14, 0.6);
    this.misshaPop = made.kind === 'wall'
      ? { text: 'GETEKEND!', sub: 'Een muur houdt de potloden tegen · blijft de hele ronde staan', color: '#8fb0ff', age: 0 }
      : { text: 'GETEKEND!', sub: `Een brug over de inktrivier${made.n > 1 ? ` (${made.n} rijen)` : ''} · blijft de hele ronde staan`, color: '#8fb0ff', age: 0 };
    return true;
  };

  // ---------------------------------------------------------------- update

  p.update = function (dt) {
    if (!inWorld(this)) return original.update.call(this, dt);
    original.update.call(this, dt);
    ensure(this);

    // Effects keep animating after a game over.
    if (this.misshaPop) { this.misshaPop.age += dt; if (this.misshaPop.age > 1.6) this.misshaPop = null; }
    if (this.misshaBook) { this.misshaBook.age += dt; if (this.misshaBook.age > 1.7) this.misshaBook = null; }
    if (this.misshaSweep) { this.misshaSweep.age += dt; if (this.misshaSweep.age > 0.7) this.misshaSweep = null; }
    this.misshaCast = Math.max(0, this.misshaCast - dt);
    for (const f of this.misshaFx) { f.age += dt; f.x += f.vx * dt; f.r += f.vr * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.35; } }
    this.misshaFx = this.misshaFx.filter((f) => f.age < f.life);

    if (this.mode !== 'playing' || this.death) return;

    // Pencils that run into a drawn wall crumble into eraser crumbs and ink.
    for (const [r, wall] of this.misshaWalls) {
      if (Math.abs(r - this.row) > 9 || Math.random() > dt * 5) continue;
      if (this.hazards(r).some((h) => h.dammed)) this.misshaBurst(clamp(wall.x - laneDir(r) * 0.5, -0.5, 10.5), r, 16, [YELLOW, '#f2d1a6', INK], 3, 0.5);
    }

    // Forget drawings and smudges far behind the camera.
    this.misshaTidy -= dt;
    if (this.misshaTidy <= 0) {
      this.misshaTidy = 1;
      const old = this.bestRow - 16;
      for (const k of this.misshaErased.keys()) if (Number(k.split(':')[0]) < old) this.misshaErased.delete(k);
      for (const k of this.misshaBridges.keys()) if (Number(k.split(':')[0]) < old) this.misshaBridges.delete(k);
      for (const r of this.misshaWalls.keys()) if (r < old) this.misshaWalls.delete(r);
    }
  };

  // ---------------------------------------------------------------- drawing helpers

  const rrect = (c, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };

  // 2D pencil: tip at (x, y), pointing along angle a.
  const pencil = (c, x, y, a, len = 30, w = 5) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = '#333'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-3, -w * 0.35); c.lineTo(-3, w * 0.35); c.closePath(); c.fill();
    c.fillStyle = '#f2d1a6'; c.beginPath(); c.moveTo(-3, -w * 0.35); c.lineTo(-8, -w / 2); c.lineTo(-8, w / 2); c.lineTo(-3, w * 0.35); c.closePath(); c.fill();
    c.fillStyle = YELLOW; c.fillRect(-len + 6, -w / 2, len - 14, w);
    c.fillStyle = '#d9a92e'; c.fillRect(-len + 6, w / 6, len - 14, w / 3);
    c.fillStyle = '#c0c4cc'; c.fillRect(-len + 2, -w / 2, 4, w);
    c.fillStyle = PINK; c.fillRect(-len - 2, -w / 2, 4, w);
    c.restore();
  };

  // Projected corners of a box: [front-left, front-right, back-right, back-left] at height z.
  p.misshaCorners = function (x, row, w, d, z) {
    return [this.project(x - w / 2, row - d / 2, z), this.project(x + w / 2, row - d / 2, z),
      this.project(x + w / 2, row + d / 2, z), this.project(x - w / 2, row + d / 2, z)];
  };

  // A box drawn in pen: paper faces with blue ink outlines (used for everything Missha draws).
  p.misshaInkBox = function (x, row, w, d, h, z, faces, ink = INK) {
    const c = this.ctx;
    this.cube(x, row, w, d, h, faces[0], faces[1], faces[2], z);
    const lo = this.misshaCorners(x, row, w, d, z), hi = this.misshaCorners(x, row, w, d, z + h);
    c.save(); c.strokeStyle = ink; c.lineWidth = 1.6; c.lineJoin = 'round';
    c.beginPath(); hi.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath(); c.stroke();
    c.beginPath();
    for (const i of [0, 1, 2]) { c.moveTo(lo[i].x, lo[i].y); c.lineTo(hi[i].x, hi[i].y); }
    c.moveTo(lo[0].x, lo[0].y); c.lineTo(lo[1].x, lo[1].y); c.lineTo(lo[2].x, lo[2].y); c.stroke();
    c.restore();
  };

  // A pencil hovering over something Missha is still drawing.
  p.misshaSketchPencil = function (x, row, z, k) {
    if (k >= 1) return;
    const t = this.reducedMotion ? 0 : this.time;
    const at = this.project(x + Math.sin(t * 22) * 0.25, row + Math.cos(t * 17) * 0.15, z + 10);
    this.ctx.save(); this.ctx.globalAlpha = 1 - k * 0.6; pencil(this.ctx, at.x, at.y, 2.3, 34, 6); this.ctx.restore();
  };

  // ---------------------------------------------------------------- character

  p.character = function (x, row, z = 0, scale = 1) {
    if (!isHero(this)) return original.character.call(this, x, row, z, scale);
    const c = this.ctx, rm = this.reducedMotion, t = this.time;
    const at = this.project(x, row, z), shadow = this.project(x, row, 0);
    const step = this.hop > 0 && !rm ? Math.sin((this.hop / 0.18) * Math.PI) * 3 : 0;
    const cast = this.misshaCast > 0;
    const blink = !rm && mod(t, 3.1) < 0.12;
    const bob = rm ? 0 : Math.sin(t * 3) * 0.6;
    const sway = rm ? 0 : Math.sin(t * 2.4) * 0.12 + step * 0.04;
    c.save();
    c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(shadow.x, shadow.y + 3, 16 * scale, 7 * scale, 0, 0, Math.PI * 2); c.fill();
    c.translate(at.x, at.y); c.scale(scale, scale);

    // Legs, shoes and pleated skirt
    c.fillStyle = '#2b2f4a'; rrect(c, -8, -17 - step, 6, 15, 2); c.fill(); rrect(c, 2, -17 + step, 6, 15, 2); c.fill();
    c.fillStyle = '#c2413b';
    c.beginPath(); c.ellipse(-5, -2 - step, 5.5, 3, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(5, -2 + step, 5.5, 3, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = NAVY; c.beginPath(); c.moveTo(-13, -16); c.lineTo(13, -16); c.lineTo(9.5, -29); c.lineTo(-9.5, -29); c.closePath(); c.fill();
    c.strokeStyle = '#1f2c4d'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -28); c.lineTo(-6.5, -17); c.moveTo(0, -28); c.lineTo(0, -17); c.moveTo(5, -28); c.lineTo(6.5, -17); c.stroke();

    // Cardigan with collar and buttons
    c.fillStyle = BLUE; rrect(c, -11, -48 + bob, 22, 21, 6); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-6, -48 + bob); c.lineTo(0, -41 + bob); c.lineTo(6, -48 + bob); c.closePath(); c.fill();
    c.beginPath(); c.arc(0, -37 + bob, 1.1, 0, Math.PI * 2); c.arc(0, -32.5 + bob, 1.1, 0, Math.PI * 2); c.fill();

    // Ponytail behind the head (it swings while she hops)
    c.save(); c.translate(11, -66 + bob); c.rotate(0.35 + sway);
    c.fillStyle = HAIR; c.beginPath(); c.ellipse(4, 8, 5, 10, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = YELLOW; rrect(c, -1, -3, 7, 5, 2); c.fill();
    c.restore();

    // Notebook arm + notebook (raised and open while she uses a skill)
    const nbY = cast ? -60 : -42;
    if (cast) {
      c.fillStyle = BLUE; c.save(); c.translate(-10, -46 + bob); c.rotate(-0.9); rrect(c, -3, -1, 6, 14, 3); c.fill(); c.restore();
      c.fillStyle = '#c4503a'; rrect(c, -30, nbY - 1, 30, 18, 2); c.fill();
      c.fillStyle = '#fffdf5'; rrect(c, -29, nbY, 13.5, 16, 1.5); c.fill(); rrect(c, -15, nbY, 13.5, 16, 1.5); c.fill();
      c.strokeStyle = '#9cb7e6'; c.lineWidth = 0.8; c.beginPath();
      for (let i = 1; i < 4; i++) { c.moveTo(-28, nbY + i * 4); c.lineTo(-16.5, nbY + i * 4); c.moveTo(-14, nbY + i * 4); c.lineTo(-2.5, nbY + i * 4); }
      c.stroke();
      c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath();
      const k = 1 - this.misshaCast / 0.9;
      c.moveTo(-13, nbY + 12); for (let i = 0; i < 6; i++) c.lineTo(-13 + i * 1.8, nbY + 12 - ((i % 2) ? 6 : 0) * Math.min(1, k * 2)); c.stroke();
    } else {
      c.fillStyle = BLUE; rrect(c, -15, -46 + bob, 6, 15, 3); c.fill();
      c.save(); c.translate(-13, -42 + bob); c.rotate(-0.12);
      c.fillStyle = CORAL; rrect(c, -6, 0, 15, 17, 2); c.fill();
      c.strokeStyle = '#c4503a'; c.lineWidth = 1; rrect(c, -6, 0, 15, 17, 2); c.stroke();
      c.fillStyle = '#fff8ec'; c.fillRect(-3, 4, 9, 4);
      c.strokeStyle = '#c9ccd6'; c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-3.5 + i * 3.6, 0, 1.3, 0, Math.PI * 2); c.stroke(); }
      c.restore();
      c.fillStyle = SKIN; c.beginPath(); c.arc(-9, -30 + bob, 2.8, 0, Math.PI * 2); c.fill();
    }

    // Pencil arm: scribbles in the open notebook while casting, otherwise rests at her side.
    if (cast) {
      const sx = rm ? 0 : Math.sin(t * 34) * 3, sy = rm ? 0 : Math.cos(t * 27) * 2;
      c.strokeStyle = BLUE; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(9, -44 + bob); c.lineTo(-4 + sx, nbY + 12 + sy); c.stroke();
      c.fillStyle = SKIN; c.beginPath(); c.arc(-5 + sx, nbY + 12 + sy, 2.8, 0, Math.PI * 2); c.fill();
      pencil(c, -9 + sx, nbY + 10 + sy, 2.4, 22, 4);
    } else {
      c.fillStyle = BLUE; rrect(c, 9, -46 + bob, 6, 15, 3); c.fill();
      c.fillStyle = SKIN; c.beginPath(); c.arc(12, -30 + bob, 2.8, 0, Math.PI * 2); c.fill();
    }

    // Head: hair, face, bangs, round glasses
    const hy = -61 + bob;
    c.fillStyle = HAIR; c.beginPath(); c.ellipse(0, hy - 1, 14.5, 14, 0, 0, Math.PI * 2); c.fill(); c.fillRect(-14.5, hy - 1, 29, 10);
    c.fillStyle = SKIN; c.beginPath(); c.arc(0, hy + 2, 11.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = HAIR; c.beginPath(); c.moveTo(-12, hy); c.quadraticCurveTo(-11, hy - 13, 0, hy - 13); c.quadraticCurveTo(11, hy - 13, 12, hy);
    c.quadraticCurveTo(6, hy - 2, 4, hy - 7); c.quadraticCurveTo(0, hy - 1, -12, hy); c.closePath(); c.fill();
    c.fillStyle = '#ff8fa340'; c.beginPath(); c.arc(-7, hy + 6, 2.4, 0, Math.PI * 2); c.arc(7, hy + 6, 2.4, 0, Math.PI * 2); c.fill();
    if (blink) {
      c.strokeStyle = '#2b2230'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, hy + 2); c.lineTo(-2.6, hy + 2); c.moveTo(2.6, hy + 2); c.lineTo(6, hy + 2); c.stroke();
    } else {
      c.fillStyle = '#2b2230'; c.beginPath(); c.arc(-4.3, hy + 2, 1.5, 0, Math.PI * 2); c.arc(4.3, hy + 2, 1.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-4, hy + 1, 0.9, 0.9); c.fillRect(4.6, hy + 1, 0.9, 0.9);
    }
    c.strokeStyle = '#3b2a4a'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(-4.3, hy + 2, 3.7, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(4.3, hy + 2, 3.7, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(-0.6, hy + 2); c.lineTo(0.6, hy + 2); c.stroke();
    c.strokeStyle = '#9b4b3c'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, hy + 6.5, 2.4, 0.2, Math.PI - 0.2); c.stroke();
    // Pencil behind her ear (it is in her hand while she draws)
    if (!cast) pencil(c, -17, hy + 3, 2.2, 20, 3.4);
    c.restore();
  };

  // ---------------------------------------------------------------- map

  // Floor of the sketchbook — called from the engine's row loop (between floor strip and obstacles).
  p.drawMisshaRow = function (row, kind) {
    ensure(this);
    const c = this.ctx, rm = this.reducedMotion, t = rm ? 0 : this.time;
    const gate = isGate(row);
    for (let x = -5; x < 17; x++) {
      let top;
      if (x < -1 || x > 11) top = mod(x + row, 2) ? '#7a5034' : '#82573a'; // the desk the book lies on
      else if (x === -1) top = '#2f3d78'; // cover at the spiral binding
      else if (x === 11) top = '#efe5cb'; // stacked page edges
      else if (kind === 'water') top = mod(x + row, 2) ? '#1f2a66' : '#232f70';
      else if (kind === 'road') top = mod(x, 2) ? '#d6d0c1' : '#dcd6c8';
      else top = mod(x + row, 2) ? PAPER : '#f8f1e0';
      this.cube(x, row, 0.98, 0.98, 0.5, top, top, top, 10);
    }
    // Wood grain on the desk
    c.save(); c.globalAlpha = 0.25; c.strokeStyle = '#5a3a26'; c.lineWidth = 1;
    for (const x of [-4, -3, 12, 14, 15]) {
      if (hash(row * 2.3 + x) < 0.5) continue;
      const a = this.project(x - 0.4, row, 11), b = this.project(x + 0.4, row + 0.1, 11);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
    c.restore();

    if (kind === 'grass') {
      // Ruled lines and the red margin of the page
      c.save(); c.globalAlpha = 0.75; c.strokeStyle = '#9cb7e6'; c.lineWidth = 1;
      const a = this.project(-0.5, row - 0.5, 10.6), b = this.project(10.5, row - 0.5, 10.6);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      c.strokeStyle = '#e88a8a'; c.globalAlpha = 0.8;
      const m = this.project(0.1, row - 0.5, 10.6), n = this.project(0.1, row + 0.5, 10.6);
      c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(n.x, n.y); c.stroke();
      // A little doodle now and then
      if (!gate && hash(row * 5.7) > 0.72) {
        const k = 1 + Math.floor(hash(row * 8.3) * 9), d = this.project(k, row + 0.1, 10.6);
        c.strokeStyle = INK; c.globalAlpha = 0.35; c.lineWidth = 1.2; c.beginPath();
        if (hash(row * 3.1) > 0.5) { for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + (i * 4 * Math.PI) / 5; i ? c.lineTo(d.x + Math.cos(an) * 6, d.y + Math.sin(an) * 3) : c.moveTo(d.x + Math.cos(an) * 6, d.y + Math.sin(an) * 3); } c.closePath(); }
        else { c.ellipse(d.x, d.y, 7, 3, 0, 0, Math.PI * 2); c.moveTo(d.x + 2, d.y); c.ellipse(d.x, d.y, 2.5, 1.2, 0, 0, Math.PI * 2); }
        c.stroke();
      }
      c.restore();
    } else if (kind === 'road') {
      // Pencil lane: graphite hatching and a sketchy guide line
      c.save(); c.strokeStyle = '#8f8a80'; c.lineWidth = 1; c.globalAlpha = 0.45;
      for (let x = 0; x <= 10; x++) {
        if (hash(row * 3.7 + x * 1.9) > 0.55) continue;
        for (let i = 0; i < 3; i++) {
          const a = this.project(x - 0.3 + i * 0.18, row - 0.25, 10.6), b = this.project(x - 0.15 + i * 0.18, row + 0.25, 10.6);
          c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        }
      }
      c.globalAlpha = 0.7; c.strokeStyle = '#6f6a62'; c.lineWidth = 1.6; c.setLineDash([9, 7]);
      const a = this.project(-0.5, row + 0.02, 10.6), b = this.project(10.5, row - 0.02, 10.6);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      c.restore();
    } else if (kind === 'water') {
      // Ink river: lazy ripples and glints
      const dir = laneDir(row);
      c.save(); c.strokeStyle = '#5b6fd6'; c.lineWidth = 1.5; c.globalAlpha = 0.6;
      for (let i = 0; i < 6; i++) {
        const px = mod(i * 1.9 + row * 0.6 + t * dir * 0.5, 11.4) - 0.7, at = this.project(px, row + (i % 2 ? 0.2 : -0.2), 10.6);
        c.beginPath(); c.moveTo(at.x - 8, at.y); c.quadraticCurveTo(at.x - 4, at.y - 3, at.x, at.y); c.quadraticCurveTo(at.x + 4, at.y + 3, at.x + 8, at.y); c.stroke();
      }
      c.restore();
    }

    if (gate) {
      // Gap in the scribble wall: a dotted pencil outline on the floor
      const g = gapAt(row);
      c.save(); c.strokeStyle = INK; c.lineWidth = 1.5; c.setLineDash([3, 4]); c.globalAlpha = rm ? 0.6 : 0.45 + Math.sin(this.time * 4) * 0.15;
      const q = this.misshaCorners(g + 0.5, row, 1.9, 0.9, 10.8);
      c.beginPath(); q.forEach((v, i) => (i ? c.lineTo(v.x, v.y) : c.moveTo(v.x, v.y))); c.closePath(); c.stroke();
      c.restore();
    }

    // Smudges where Missha rubbed something out
    for (let x = 0; x <= 10; x++) {
      const born = this.misshaErased.get(key(row, x));
      if (born === undefined) continue;
      const at = this.project(x, row, 10.7), fresh = clamp(1 - (this.time - born) / 0.6, 0, 1);
      c.save(); c.globalAlpha = 0.3 + fresh * 0.4; c.fillStyle = '#e7b9c6';
      c.beginPath(); c.ellipse(at.x, at.y, 17, 7, -0.35, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.6; c.fillStyle = '#c9a7b2';
      for (let i = 0; i < 4; i++) c.fillRect(at.x - 10 + hash(row + x * 3 + i) * 20, at.y - 3 + hash(row * 2 + x + i) * 6, 2.5, 1.5);
      c.restore();
    }

    // Drawn bridges across the ink river
    if (kind === 'water') for (let x = 0; x <= 10; x++) {
      const b = this.misshaBridges.get(key(row, x));
      if (!b) continue;
      const k = clamp((this.time - b.born) / REVEAL, 0, 1);
      if (k <= 0) continue;
      c.save(); c.globalAlpha = 0.25 + 0.75 * ease(k);
      this.misshaInkBox(x, row, 0.92, 1.0, 4, 10, ['#fffdf4', '#e3dcc6', '#efe8d4']);
      c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath();
      for (let i = 1; i < 4; i++) { const a = this.project(x - 0.46, row - 0.5 + i * 0.25, 14), e = this.project(x + 0.46, row - 0.5 + i * 0.25, 14); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); }
      c.stroke();
      // Railings
      for (const side of [-0.42, 0.42]) {
        const a = this.project(x + side, row - 0.48, 14), e = this.project(x + side, row + 0.48, 14);
        c.beginPath(); c.moveTo(a.x, a.y - 12); c.lineTo(e.x, e.y - 12); c.moveTo(a.x, a.y); c.lineTo(a.x, a.y - 12); c.moveTo(e.x, e.y); c.lineTo(e.x, e.y - 12); c.stroke();
      }
      c.restore();
      this.misshaSketchPencil(x, row, 20, k);
    }
  };

  p.decoration = function (x, row) {
    if (!inWorld(this)) return original.decoration.call(this, x, row);
    ensure(this);
    const c = this.ctx, rm = this.reducedMotion, t = this.time;
    const wall = this.misshaWalls.get(row);
    if (wall && wall.x === x) {
      // A wall Missha drew in her notebook: pen-drawn bricks that grow up out of the page.
      const k = clamp((t - wall.born) / REVEAL, 0, 1), edge = x < 0 || x > 10;
      const h = (edge ? 30 : 38) * (0.2 + 0.8 * ease(k));
      c.save(); c.globalAlpha = 0.35 + 0.65 * ease(k);
      this.misshaInkBox(x, row, 0.9, 0.8, h, 10, ['#fffdf5', '#e6dfcb', '#f1ebd9']);
      c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath();
      for (let z = 9, n = 0; z < h; z += 9, n++) {
        const a = this.project(x - 0.45, row - 0.4, 10 + z), b = this.project(x + 0.45, row - 0.4, 10 + z);
        c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
        const e = this.project(x + 0.45, row - 0.4, 10 + z), f = this.project(x + 0.45, row + 0.4, 10 + z);
        c.moveTo(e.x, e.y); c.lineTo(f.x, f.y);
        for (const s of n % 2 ? [-0.15, 0.3] : [0.08]) {
          const u = this.project(x + s, row - 0.4, 10 + z), v = this.project(x + s, row - 0.4, 10 + Math.min(h, z + 9));
          c.moveTo(u.x, u.y); c.lineTo(v.x, v.y);
        }
      }
      c.stroke(); c.restore();
      this.misshaSketchPencil(x, row, h + 14, k);
      return;
    }
    if (x < -1 || x > 11) return;
    if (x === -1) {
      // The spiral binding that closes the page on the far side.
      this.cube(x, row, 0.9, 1.0, 26, '#2f3d78', '#1f2a55', '#27346a', 10);
      for (const off of [-0.25, 0.25]) {
        const at = this.project(x + 0.3, row + off, 40);
        c.save(); c.lineWidth = 3.5; c.strokeStyle = '#a9adba';
        c.beginPath(); c.ellipse(at.x, at.y, 7, 24, -0.25, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 1.2; c.strokeStyle = '#eef0f5'; c.beginPath(); c.ellipse(at.x - 1, at.y - 2, 6, 22, -0.25, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
        c.restore();
      }
      return;
    }
    if (x === 11) {
      // Stacked page edges on the near side (kept low so Missha always stays visible).
      this.cube(x, row, 0.9, 1.0, 20, PAPER, '#d8cfb6', '#e9e1c9', 10);
      for (let k = 4; k < 20; k += 4) this.cube(x, row, 0.91, 1.0, 0.6, '#cfc5aa', '#cfc5aa', '#cfc5aa', 10 + k);
      return;
    }
    if (isGate(row)) {
      // Scribble wall: a dense knot of ink across the page, with one gap left open somewhere.
      this.cube(x, row, 0.96, 0.7, 44, '#2a2f5c', '#1a1e40', '#222750', 10);
      const lo = this.project(x - 0.48, row - 0.35, 14), hi = this.project(x + 0.48, row - 0.35, 50);
      c.save(); c.strokeStyle = '#6f86ff'; c.globalAlpha = 0.75; c.lineWidth = 1.4; c.beginPath();
      const wob = rm ? 0 : Math.floor(t * 4);
      for (let i = 0; i < 9; i++) {
        const u = hash(row * 3 + x * 7 + i + wob * 0.37), v = hash(row * 5 + x * 11 + i * 2 + wob * 0.21);
        const px = lo.x + (hi.x - lo.x) * u, py = lo.y + (hi.y - lo.y) * v;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
      c.globalAlpha = 1; c.fillStyle = '#11142e';
      const top = this.project(x, row, 56);
      c.beginPath(); c.arc(top.x - 4, top.y, 3, 0, Math.PI * 2); c.arc(top.x + 5, top.y + 2, 2, 0, Math.PI * 2); c.fill();
      c.restore();
      return;
    }
    const v = Math.floor(hash(row * 9.1 + x * 4.7) * 5);
    if (v === 0) {
      // Crumpled paper ball
      this.cube(x, row, 0.4, 0.4, 4, '#d9d2bf', '#bfb7a2', '#cdc5b0', 10);
      const at = this.project(x, row, 30);
      c.save(); c.fillStyle = '#f4f1e8'; c.strokeStyle = '#b9b19c'; c.lineWidth = 1.2;
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = 15 + hash(row + x + i) * 4; i ? c.lineTo(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.95) : c.moveTo(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.95); }
      c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(at.x - 9, at.y - 4); c.lineTo(at.x - 2, at.y + 1); c.lineTo(at.x + 6, at.y - 6); c.moveTo(at.x - 2, at.y + 1); c.lineTo(at.x + 1, at.y + 10); c.moveTo(at.x + 4, at.y + 3); c.lineTo(at.x + 11, at.y + 5); c.stroke();
      c.strokeStyle = '#9cb7e680'; c.beginPath(); c.moveTo(at.x - 12, at.y + 4); c.lineTo(at.x - 4, at.y + 9); c.stroke();
      c.restore();
      return;
    }
    if (v === 1) {
      // Metal pencil sharpener
      this.cube(x, row, 0.64, 0.5, 24, '#cfd4de', '#8d93a1', '#aab0be', 10);
      this.cube(x + 0.12, row, 0.18, 0.52, 4, '#6d7380', '#4c515c', '#5d626e', 34);
      const at = this.project(x - 0.1, row - 0.25, 20);
      c.fillStyle = '#2a2d35'; c.beginPath(); c.ellipse(at.x, at.y, 5, 4, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff88'; c.fillRect(at.x - 9, at.y - 12, 2, 8);
      return;
    }
    if (v === 2) {
      // A stack of sticky notes
      const cols = [[YELLOW, '#d9a92e', '#ebbb3a'], ['#ff9ec4', '#d16f97', '#e985ad'], ['#9ee6c4', '#5fb08b', '#7ccaa6'], ['#9cc4ff', '#5f88c9', '#7ea6e6']];
      for (let i = 0; i < 4; i++) {
        const col = cols[(i + row + x) % 4], off = (hash(row * 2 + x + i) - 0.5) * 0.12;
        this.cube(x + off, row - off, 0.66, 0.66, 6, col[0], col[1], col[2], 10 + i * 6);
      }
      const at = this.project(x, row, 36);
      c.strokeStyle = INK; c.lineWidth = 1; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(at.x - 9, at.y); c.lineTo(at.x + 6, at.y - 2); c.moveTo(at.x - 7, at.y + 4); c.lineTo(at.x + 3, at.y + 3); c.stroke(); c.globalAlpha = 1;
      return;
    }
    if (v === 3) {
      // A pink eraser with a blue sleeve
      this.cube(x, row, 0.72, 0.44, 18, '#ffb3c7', '#d16f97', '#e985ad', 10);
      this.cube(x + 0.12, row, 0.4, 0.46, 18.4, '#3a5bd9', '#2a429e', '#3350bd', 9.8);
      const at = this.project(x + 0.12, row - 0.23, 19);
      c.fillStyle = '#ffffff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('GUM', at.x, at.y);
      return;
    }
    // A pencil-sketched doodle tree standing up from the page
    const base = this.project(x, row, 10), top = this.project(x, row, 58);
    c.save(); c.fillStyle = '#00000018'; c.beginPath(); c.ellipse(base.x, base.y, 14, 5, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#55524d'; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(base.x - 3, base.y); c.lineTo(top.x - 2, top.y + 16); c.moveTo(base.x + 3, base.y); c.lineTo(top.x + 2, top.y + 16); c.stroke();
    c.fillStyle = '#e8f3e0cc'; c.beginPath(); c.arc(top.x, top.y, 17, 0, Math.PI * 2); c.fill();
    c.beginPath();
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, r = 15 + Math.sin(i * 2.7 + row) * 3; i ? c.lineTo(top.x + Math.cos(a) * r, top.y + Math.sin(a) * r) : c.moveTo(top.x + Math.cos(a) * r, top.y + Math.sin(a) * r); }
    c.stroke();
    c.lineWidth = 1; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(top.x - 8, top.y + 4); c.lineTo(top.x - 2, top.y - 6); c.moveTo(top.x - 3, top.y + 7); c.lineTo(top.x + 4, top.y - 3); c.moveTo(top.x + 2, top.y + 9); c.lineTo(top.x + 9, top.y - 1); c.stroke();
    c.restore();
  };

  // Floating ruler on the ink river, split around Missha's bridges.
  p.misshaRuler = function (x0, x1, row) {
    const c = this.ctx, cx = (x0 + x1) / 2, w = x1 - x0;
    this.cube(cx, row, w, 0.62, 5, '#f0d189', '#c9a55a', '#dcb96e', 10);
    c.save(); c.strokeStyle = '#5b4a2a'; c.lineWidth = 1; c.beginPath();
    for (let i = Math.ceil(x0 * 4) / 4; i < x1 - 0.05; i += 0.25) {
      const major = Math.abs(i - Math.round(i)) < 0.01;
      const a = this.project(i, row - 0.3, 15), b = this.project(i, row - 0.3 + (major ? 0.22 : 0.11), 15);
      c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
    }
    c.stroke();
    c.fillStyle = '#5b4a2a'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center';
    for (let i = Math.ceil(x0); i < x1 - 0.2; i++) { const at = this.project(i, row + 0.05, 15); c.fillText(String(mod(i + row, 30)), at.x, at.y); }
    c.restore();
  };

  p.obstacle = function (x, row, len, water, index) {
    if (!inWorld(this)) return original.obstacle.call(this, x, row, len, water, index);
    ensure(this);
    // Closed map: everything is clipped to the page and slides out of (or into) the binding and page edges.
    const x0 = Math.max(x - len / 2, -0.55), x1 = Math.min(x + len / 2, 10.55);
    if (x1 - x0 < 0.05) return;
    const c = this.ctx, rm = this.reducedMotion;
    if (water) {
      let segs = [[x0, x1]];
      for (let bx = Math.floor(x0); bx <= Math.ceil(x1); bx++) {
        if (!this.misshaBridges.has(key(row, bx))) continue;
        const a = bx - 0.5, b = bx + 0.5;
        segs = segs.flatMap(([s, e]) => (b <= s || a >= e ? [[s, e]] : [[s, a], [b, e]].filter(([u, v]) => v - u > 0.05)));
      }
      for (const [s, e] of segs) this.misshaRuler(s, e, row);
      return;
    }
    if (mod(row + index, 3) === 0) {
      // Ink blot: a wobbly, googly-eyed splat hopping along the lane
      if (x < -0.4 || x > 10.4) return;
      const hop = rm ? 0 : Math.abs(Math.sin(this.time * 5 + index)) * 10;
      const base = this.project(x, row, 10.6);
      c.save(); c.fillStyle = '#1b1f4a55'; c.beginPath(); c.ellipse(base.x, base.y, 18 - hop * 0.5, 7, 0, 0, Math.PI * 2); c.fill();
      const at = this.project(x, row, 26 + hop);
      c.translate(at.x, at.y); c.fillStyle = '#1b1f4a'; c.beginPath();
      for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, r = 16 + Math.sin(i * 3.1 + index + (rm ? 0 : this.time * 4)) * 3; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.9) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.9); }
      c.closePath(); c.fill();
      c.beginPath(); c.arc(-17, 8, 3, 0, Math.PI * 2); c.arc(15, 10, 2.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-6, -4, 5, 0, Math.PI * 2); c.arc(6, -4, 5, 0, Math.PI * 2); c.fill();
      const look = laneDir(row) * 1.6;
      c.fillStyle = '#11142e'; c.beginPath(); c.arc(-6 + look, -3, 2.3, 0, Math.PI * 2); c.arc(6 + look, -3, 2.3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6f86ff'; c.fillRect(-10, 5, 4, 2);
      c.restore();
      return;
    }
    // Sliding pencil: eraser at the back, sharpened tip in front.
    const dir = laneDir(row);
    const back = dir > 0 ? x - len / 2 : x + len / 2;
    const piece = (from, to, h, z, faces, d = 0.42) => {
      let a = back + dir * from, b = back + dir * to;
      if (a > b) [a, b] = [b, a];
      a = Math.max(a, x0); b = Math.min(b, x1);
      if (b - a < 0.02) return;
      this.cube((a + b) / 2, row, b - a, d, h, faces[0], faces[1], faces[2], z);
    };
    // A pencil cut off by a drawn wall keeps its full shape; the part inside the wall is simply hidden.
    const L = Math.max(len, ROAD_LEN);
    piece(0, 0.22, 13, 11, ['#ffb3c7', '#d16f97', '#e985ad'], 0.4);
    piece(0.22, 0.36, 14, 10.5, ['#d6dae2', '#9aa0ad', '#b9bfcb'], 0.44);
    piece(0.36, L - 0.42, 14, 10.5, [YELLOW, '#d9a92e', '#ebbb3a']);
    piece(L - 0.42, L - 0.14, 9, 13, ['#f2d1a6', '#c9a77a', '#ddbc90'], 0.3);
    piece(L - 0.14, L, 5, 15, ['#3a3a3a', '#222222', '#2e2e2e'], 0.14);
    if (L > 0.9) {
      const at = this.project(back + dir * (L * 0.5), row, 25.5);
      c.fillStyle = '#7a5a10'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText('HB', at.x, at.y);
    }
  };

  // ---------------------------------------------------------------- overlay

  const panel = (ctx, x, y, w, h, fill) => { ctx.fillStyle = fill; rrect(ctx, x, y, w, h, Math.min(10, h / 2)); ctx.fill(); };

  // Stroke only the first fraction k of a polyline (used for things being drawn in the notebook).
  const partial = (ctx, pts, k) => {
    let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let left = total * k;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    let end = pts[0];
    for (let i = 1; i < pts.length && left > 0; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], seg = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / seg);
      end = [ax + (bx - ax) * f, ay + (by - ay) * f]; ctx.lineTo(end[0], end[1]); left -= seg;
    }
    ctx.stroke();
    return end;
  };

  // Missha's notebook pops up while she uses a skill, showing what she erases or draws.
  p.misshaDrawBook = function (book) {
    const ctx = this.ctx, rm = this.reducedMotion, a = book.age;
    const inK = clamp(a / 0.15, 0, 1), outK = clamp((1.7 - a) / 0.3, 0, 1);
    const k = clamp((a - 0.15) / 0.9, 0, 1);
    ctx.save(); ctx.globalAlpha = Math.min(inK, outK);
    ctx.translate(500, 118 + (rm ? 0 : (1 - inK) * -20)); ctx.rotate(rm ? 0 : -0.03);
    panel(ctx, -122, -58, 244, 120, '#c4503a');
    panel(ctx, -116, -52, 112, 106, '#fffdf5'); panel(ctx, 4, -52, 112, 106, '#fffdf5');
    ctx.strokeStyle = '#9cb7e6'; ctx.lineWidth = 1; ctx.beginPath();
    for (let y = -36; y < 50; y += 12) { ctx.moveTo(-112, y); ctx.lineTo(-8, y); ctx.moveTo(8, y); ctx.lineTo(112, y); }
    ctx.stroke();
    ctx.strokeStyle = '#a9adba'; ctx.lineWidth = 2.5;
    for (let y = -46; y < 50; y += 12) { ctx.beginPath(); ctx.ellipse(0, y, 7, 3.5, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#7a6f66'; ctx.font = 'italic bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText("Missha's notitieboek", -60, -38);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    let tip = null;
    if (book.kind === 'erase') {
      // A doodled block that fades under the eraser
      ctx.globalAlpha *= 1 - k * 0.92;
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 2;
      ctx.strokeRect(28, -24, 64, 52);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { ctx.moveTo(30 + i * 10, -22); ctx.lineTo(40 + i * 10, 26); } ctx.stroke();
      ctx.globalAlpha = Math.min(inK, outK);
      const ex = 60 + (rm ? 0 : Math.sin(a * 18) * 26), ey = 2 + (rm ? 0 : Math.cos(a * 9) * 10);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(-0.5);
      ctx.fillStyle = '#ffb3c7'; rrect(ctx, -16, -9, 32, 18, 4); ctx.fill();
      ctx.fillStyle = '#3a5bd9'; ctx.fillRect(-2, -9, 18, 18);
      ctx.restore();
      ctx.fillStyle = '#c9a7b2'; for (let i = 0; i < 8; i++) ctx.fillRect(30 + hash(i * 3.3) * 60, 24 + hash(i * 1.7) * 18, 3, 2);
      ctx.fillStyle = '#7a6f66'; ctx.fillText('Weggegumd!', -60, 30);
    } else if (book.kind === 'bridge') {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.save(); ctx.strokeStyle = '#1f2a66'; ctx.globalAlpha *= 0.5; ctx.beginPath();
      for (let x = 14; x < 110; x += 16) { ctx.moveTo(x, 34); ctx.quadraticCurveTo(x + 4, 30, x + 8, 34); ctx.quadraticCurveTo(x + 12, 38, x + 16, 34); }
      ctx.stroke(); ctx.restore();
      tip = partial(ctx, [[16, 22], [104, 22], [104, 10], [16, 10], [16, 22], [16, 6], [104, 6], [104, 22]], k);
      ctx.fillStyle = '#7a6f66'; ctx.fillText('Een brug!', -60, 30);
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      const pts = [[24, 34], [96, 34], [96, -22], [24, -22], [24, 34]];
      for (let y = 20; y > -22; y -= 14) pts.push([24, y], [96, y], [96, y - 14], [24, y - 14]);
      tip = partial(ctx, pts, k);
      ctx.fillStyle = '#7a6f66'; ctx.fillText('Een muur!', -60, 30);
    }
    if (tip && k < 1) pencil(ctx, tip[0], tip[1], 2.3, 44, 7);
    ctx.restore();
  };

  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!inWorld(this)) return;
    ensure(this);
    const ctx = this.ctx, rm = this.reducedMotion;
    ctx.save(); ctx.textAlign = 'center';

    // Gum sweep over the erased zone
    const sw = this.misshaSweep;
    if (sw) {
      const k = sw.age / 0.7;
      ctx.save(); ctx.globalAlpha = 0.35 * (1 - k); ctx.fillStyle = '#ffd1e0';
      for (let r = sw.r - 1; r <= sw.r + ERASE_AHEAD; r++) for (let x = sw.x - 1; x <= sw.x + 1; x++) {
        if (x < 0 || x > 10) continue;
        const q = this.misshaCorners(x, r, 0.96, 0.96, 11);
        ctx.beginPath(); q.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y))); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = Math.max(0, 1 - k * 1.2);
      const er = sw.r - 1 + (ERASE_AHEAD + 1) * Math.min(1, k * 1.4), ex = sw.x + (rm ? 0 : Math.sin(sw.age * 26) * 1.2);
      const at = this.project(ex, er, 40);
      ctx.translate(at.x, at.y); ctx.rotate(-0.4);
      ctx.fillStyle = '#ffb3c7'; rrect(ctx, -22, -12, 44, 24, 5); ctx.fill();
      ctx.fillStyle = '#3a5bd9'; ctx.fillRect(-2, -12, 24, 24);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px sans-serif'; ctx.fillText('GUM', 10, 3);
      ctx.restore();
    }

    for (const f of this.misshaFx) {
      const at = this.project(f.x, f.r, f.z);
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life); ctx.fillStyle = f.color; ctx.fillRect(at.x - f.size / 2, at.y - f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;

    // Header banner
    ctx.font = 'bold 16px sans-serif';
    const nextGate = Math.floor(this.bestRow / PATTERN.length) * PATTERN.length + GATE;
    const drawn = this.misshaDrawn ? ` · ${this.misshaDrawn} ${this.misshaDrawn === 1 ? 'tekening' : 'tekeningen'} op de bladzijde` : '';
    const header = `GESLOTEN SCHETSBOEK · Krabbelmuur bij ${nextGate} m${drawn}`;
    const hw = Math.max(460, ctx.measureText(header).width + 40);
    panel(ctx, 500 - hw / 2, 12, hw, 36, '#2c3e66ee');
    ctx.fillStyle = CORAL; ctx.fillRect(500 - hw / 2 + 14, 26, 6, 8);
    ctx.fillStyle = '#fffaf0'; ctx.fillText(header, 500, 36);

    if (this.misshaBook) this.misshaDrawBook(this.misshaBook);

    if (this.misshaPop) {
      const pp = this.misshaPop, k = pp.age / 1.6;
      const s = rm ? 1 : k < 0.12 ? 0.6 + (k / 0.12) * 0.6 : 1.2 - Math.min(0.2, k - 0.12);
      ctx.save(); ctx.translate(500, 262); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.65) / 0.35);
      ctx.font = `bold ${pp.small ? 32 : 50}px sans-serif`; ctx.lineWidth = 8; ctx.strokeStyle = '#1b1f4a'; ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color; ctx.fillText(pp.text, 0, 0);
      ctx.font = 'bold 18px sans-serif'; ctx.lineWidth = 5; ctx.strokeText(pp.sub, 0, 30); ctx.fillStyle = '#fffaf0'; ctx.fillText(pp.sub, 0, 30);
      ctx.restore();
    }
    ctx.restore();
  };
}

// Original gentle music-box loop for the sketchbook (sine lead in F major, plucked triangle bass and a soft
// pencil-scratch on the off-beats). Uses the game's existing AudioContext and sound preference.
export function startNotebookMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.05;
  master.connect(context.destination);
  const voices = new Set();
  const melody = [77, null, 81, 84, 82, null, 81, 77, 79, null, 76, 79, 81, null, null, null,
    77, null, 81, 84, 86, 84, 82, 81, 79, 77, 76, 79, 77, null, 72, null];
  const roots = [53, 50, 46, 48];
  let step = 0, next = context.currentTime + 0.04;
  const track = (node) => { voices.add(node); node.onended = () => { voices.delete(node); node.disconnect(); }; };
  const note = (pitch, when, duration, volume, type) => {
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(440 * 2 ** ((pitch - 69) / 12), when);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain); gain.connect(master); track(oscillator);
    oscillator.addEventListener('ended', () => gain.disconnect());
    oscillator.start(when); oscillator.stop(when + duration + 0.02);
  };
  const noise = context.createBuffer(1, Math.floor(context.sampleRate * 0.09), context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
  const scratch = (when, volume) => {
    const source = context.createBufferSource(), gain = context.createGain(), filter = context.createBiquadFilter();
    source.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = 3200; filter.Q.value = 0.8; gain.gain.value = volume;
    source.connect(filter); filter.connect(gain); gain.connect(master); track(source);
    source.addEventListener('ended', () => { filter.disconnect(); gain.disconnect(); });
    source.start(when);
  };
  const schedule = () => {
    while (next < context.currentTime + 0.2) {
      const pitch = melody[step % melody.length];
      if (pitch !== null) { note(pitch, next, 0.5, 0.22, 'sine'); note(pitch + 12, next, 0.18, 0.05, 'triangle'); }
      const root = roots[Math.floor(step / 8) % roots.length];
      if (step % 4 === 0) note(root, next, 0.32, 0.4, 'triangle');
      if (step % 4 === 2) note(root + 7, next, 0.2, 0.18, 'triangle');
      if (step % 2 === 1) scratch(next, 0.05);
      step++; next += 0.17;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 80);
  return () => {
    window.clearInterval(timer);
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.012);
    for (const voice of voices) { try { voice.stop(context.currentTime + 0.05); } catch {} }
    window.setTimeout(() => master.disconnect(), 80);
  };
}
