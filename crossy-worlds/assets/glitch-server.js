/* Glitch' world: De Afgesloten Server — a CLOSED lane map (deliberately NOT an open map).
 * Extends the supplied Crossy Worlds engine the same way bram-school.js, abby-factory.js and lewis-creators.js do.
 *
 * Glitch is a runaway error in the system: a pixel creature in a dark hoodie with a cracked screen for a face,
 * an error sign on his chest and a body that keeps splitting into cyan and magenta.
 *
 * Skills:  Q = Fase-glitch  (Glitch falls apart into pixels for 2.5 s: rolling data packets, server events and
 *                            the data leak cannot touch him and he can walk straight through firewall walls · 12 s)
 *          E = Lag-spike    (the whole server stutters for 4 s: packets, memory platforms and events run at
 *                            25% speed while Glitch moves at full speed · 16 s)
 *
 * The map is closed: a sealed server room with firewall walls on both sides. Nothing enters or leaves:
 *   - Packets and memory platforms appear out of the walls and disappear into them.
 *   - Drifting on a platform never carries Glitch off the map; the wall stops him and he falls in the leak
 *     if the platform slides out from under him.
 *   - Every 14 rows a firewall row closes the whole width of the room except for one 2-tile gate.
 *     The Fase-glitch lets Glitch phase through the firewall instead.
 * From 50 m: one server event at a time (scan beam, corrupted sector, virus rain, lockdown).
 *
 * Lewis' garganta only visits lane maps, so it can also drop Lewis into this server; the map then runs its
 * own rules with Lewis' look and skills. */
export const glitchArt = `<defs><radialGradient id="glitchAura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#29f0ff" stop-opacity=".45"/><stop offset="1" stop-color="#29f0ff" stop-opacity="0"/></radialGradient></defs><circle cx="76" cy="72" r="62" fill="url(#glitchAura)"/><ellipse cx="76" cy="128" rx="38" ry="7" fill="#000" opacity=".25"/><rect x="22" y="44" width="7" height="7" fill="#ff2bd6"/><rect x="122" y="60" width="6" height="6" fill="#29f0ff"/><rect x="114" y="30" width="5" height="5" fill="#ffe14d"/><rect x="30" y="96" width="5" height="5" fill="#29f0ff"/><rect x="56" y="112" width="15" height="13" fill="#191733"/><rect x="81" y="112" width="15" height="13" fill="#191733"/><rect x="54" y="122" width="18" height="5" fill="#29f0ff"/><rect x="80" y="122" width="18" height="5" fill="#29f0ff"/><rect x="34" y="82" width="13" height="28" fill="#1c1a33"/><rect x="105" y="82" width="13" height="26" fill="#1c1a33"/><rect x="34" y="106" width="13" height="6" fill="#29f0ff"/><rect x="105" y="104" width="13" height="6" fill="#29f0ff"/><rect x="46" y="78" width="60" height="38" rx="3" fill="#1c1a33"/><rect x="46" y="78" width="60" height="4" fill="#ff2bd6"/><path d="M76 86 L86 104 H66 Z" fill="#ffe14d"/><rect x="74.5" y="91" width="3" height="7" fill="#1c1a33"/><rect x="74.5" y="100" width="3" height="2.5" fill="#1c1a33"/><rect x="41" y="22" width="64" height="58" rx="11" fill="#ff2bd6" opacity=".45"/><rect x="47" y="22" width="64" height="58" rx="11" fill="#29f0ff" opacity=".45"/><rect x="44" y="22" width="64" height="58" rx="11" fill="#1c1a33"/><rect x="44" y="22" width="64" height="4" rx="2" fill="#ff2bd6"/><rect x="52" y="34" width="48" height="36" rx="4" fill="#061219"/><rect x="60" y="44" width="10" height="10" fill="#29f0ff"/><rect x="82" y="44" width="10" height="10" fill="#29f0ff"/><rect x="84" y="46" width="3" height="3" fill="#ffffff"/><rect x="62" y="46" width="3" height="3" fill="#ffffff"/><rect x="70" y="60" width="12" height="3" fill="#ff2bd6"/><rect x="88" y="10" width="4" height="13" fill="#1c1a33"/><rect x="86" y="6" width="8" height="6" fill="#ffe14d"/><rect x="36" y="52" width="26" height="3" fill="#29f0ff" opacity=".85"/><rect x="92" y="64" width="24" height="3" fill="#ff2bd6" opacity=".85"/><rect x="40" y="92" width="18" height="2.5" fill="#ff2bd6" opacity=".7"/>`;

const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Lane pattern of the server (G = server floor, R = data bus, W = data leak, F = firewall row with one gate).
const PATTERN = 'GGRRGWWGRRRGGF';
const GATE = PATTERN.indexOf('F');

const PHASE_TIME = 2.5, PHASE_CD = 12;
const LAG_TIME = 4, LAG_CD = 16, LAG_SCALE = 0.25;

const CYAN = '#29f0ff', MAGENTA = '#ff2bd6', YELLOW = '#ffe14d', HOOD = '#1c1a33';

const EVENTS = {
  scan:     'FIREWALL-SCAN! Een scanstraal veegt door de rij — spring eruit!',
  corrupt:  'CORRUPTE SECTOR! Vermijd de flikkerende tegels!',
  virus:    'VIRUS-REGEN! Virussen vallen in jouw kolom — ga opzij!',
  lockdown: 'LOCKDOWN! De firewall schuift naar binnen — blijf in het midden!',
};

const DEATH = {
  scan: (n) => `De firewall-scan vond ${n} en zette hem in quarantaine! Spring op tijd uit de rij.`,
  corrupt: (n) => `${n} stond op een corrupte sector en werd overschreven. Vermijd de flikkerende tegels.`,
  virus: (n) => `Een virus viel boven op ${n}! Ga opzij als jouw kolom rood kleurt.`,
  lockdown: (n) => `De firewall schoof dicht en klemde ${n} vast! Blijf tijdens een lockdown in het midden.`,
  block: (n) => `Bonk! ${n} werd geraakt door een datapakket op de databus.`,
  splash: (n) => `${n} viel in het datalek. Spring op een zwevend geheugenblok.`,
  wall: (n) => `Het geheugenblok gleed de firewall in en ${n} viel in het datalek! Spring op tijd verder.`,
  idle: (n) => `${n} bleef te lang staan en werd door de systeembeheerder naar de prullenbak gesleept!`,
};

export function installGlitch(Engine) {
  const p = Engine.prototype;
  const original = {};
  for (const name of ['reset', 'activate', 'update', 'character', 'decoration', 'obstacle', 'drawOverlay', 'special', 'tree', 'move', 'lose', 'kind', 'hazards'])
    original[name] = p[name];

  // The map belongs to the world; the look and skills belong to Glitch himself (Lewis can visit via a garganta).
  const inWorld = (game) => game.world?.id === 'glitch';
  const isHero = (game) => inWorld(game) && !game.lewisHome;
  const heroName = (game) => (game.lewisHome ? 'Lewis' : 'Glitch');

  const isGate = (row) => row > 1 && mod(row, PATTERN.length) === GATE;
  const gapAt = (row) => 1 + Math.floor(hash(row * 3.31 + 7.7) * 8);
  const inGap = (row, x) => { const g = gapAt(row); return x === g || x === g + 1; };

  p.glitchInit = function () {
    this.glitchPhase = 0;
    this.glitchLag = 0;
    this.glitchShift = 0;
    this.glitchFx = [];
    this.glitchPop = null;
    this.glitchEvent = null;
    this.glitchWait = 2 + Math.random() * 3;
    this.glitchLast = null;
    this.glitchRunning = false;
    this.glitchGates = 0;
  };

  p.reset = function () {
    const result = original.reset.call(this);
    this.glitchInit();
    if (this.events && !this.events.__glitchWrapped) {
      const end = this.events.end, game = this;
      this.events.end = (message) => end(inWorld(game) && /eagle/i.test(message || '') ? DEATH.idle(heroName(game)) : message);
      this.events.__glitchWrapped = true;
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

  // Firewall walls close the room on both sides; firewall rows close it across, except for their gate.
  p.glitchGateWall = function (row, x) { return isGate(row) && x >= 0 && x <= 10 && !inGap(row, x); };
  p.tree = function (row, x) {
    if (!inWorld(this)) return original.tree.call(this, row, x);
    if (x < 0 || x > 10) return true;
    if (isGate(row)) return !inGap(row, x);
    if ((isGate(row - 1) && inGap(row - 1, x)) || (isGate(row + 1) && inGap(row + 1, x))) return false;
    return original.tree.call(this, row, x);
  };

  // Packets and platforms follow a server clock that a Lag-spike slows down.
  p.hazards = function (row) {
    if (!inWorld(this) || !this.glitchShift) {
      const list = original.hazards.call(this, row);
      if (inWorld(this) && this.glitchLag > 0) for (const h of list) h.speed *= LAG_SCALE;
      return list;
    }
    const real = this.time;
    this.time = real - this.glitchShift;
    let list;
    try { list = original.hazards.call(this, row); } finally { this.time = real; }
    if (this.glitchLag > 0) for (const h of list) h.speed *= LAG_SCALE;
    return list;
  };

  // While phased, Glitch walks straight through the firewall walls of a firewall row.
  p.move = function (dx, dr) {
    if (isHero(this) && this.glitchPhase > 0 && this.mode === 'playing' && !this.eagle && this.time - this.lastMove >= 0.12) {
      const s = Math.round(this.x) + dx, r = this.row + dr;
      if (s >= 0 && s <= 10 && r >= Math.max(0, this.bestRow - 6) && this.glitchGateWall(r, s)) {
        this.x = s; this.row = r; this.idle = 0; this.hop = 0.18; this.lastMove = this.time;
        if (r > this.bestRow) { this.bestRow = r; this.events.score(r); }
        this.glitchBurst(s, r, 30, [CYAN, MAGENTA, '#ffffff'], 10, 0.7);
        return true;
      }
    }
    return original.move.call(this, dx, dr);
  };

  p.lose = function (message, eagle = false) {
    if (!inWorld(this)) return original.lose.call(this, message, eagle);
    if (!eagle && isHero(this) && this.glitchPhase > 0) return;
    if (!eagle && /drifted off/.test(message || '')) {
      // Closed map: the firewall stops the drift instead of letting anyone float off the map.
      this.x = clamp(this.x, -0.45, 10.45);
      return;
    }
    if (!eagle) {
      const n = heroName(this);
      if (this.glitchRunning && this.glitchEvent) message = DEATH[this.glitchEvent.type](n);
      else if (/^Oops!/.test(message || '')) message = DEATH.block(n);
      else if (/^Splash!/.test(message || '')) message = this.x < 0 || this.x > 10 ? DEATH.wall(n) : DEATH.splash(n);
    }
    if (!eagle && isHero(this) && this.mode === 'playing' && !this.death) {
      this.glitchBurst(this.x, this.row, 20, [CYAN, MAGENTA, YELLOW, '#ffffff'], 22);
      this.shake = Math.max(this.shake, 0.35);
    }
    return original.lose.call(this, message, eagle);
  };

  p.glitchBurst = function (x, row, z, colors, count, speed = 1) {
    if (!this.glitchFx) this.glitchFx = [];
    const n = this.reducedMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 2.6) * speed;
      this.glitchFx.push({ x, r: row, z, vx: Math.cos(a) * v, vr: Math.sin(a) * v * 0.6, vz: 60 + Math.random() * 140,
        g: 260, age: 0, life: 0.5 + Math.random() * 0.6, color: colors[i % colors.length], size: 3 + Math.random() * 4 });
    }
    if (this.glitchFx.length > 400) this.glitchFx.splice(0, this.glitchFx.length - 400);
  };

  // ---------------------------------------------------------------- skills

  p.activate = function (slot) {
    if (!isHero(this) || (slot !== 'flight' && slot !== 'shield')) return original.activate.call(this, slot);
    if (this.mode !== 'playing' || this.death) return false;
    if (slot === 'flight') {
      if (this.flightCooldown > 0) return false;
      this.glitchPhase = PHASE_TIME;
      this.flightCooldown = PHASE_CD;
      this.sfx('leap');
      this.glitchBurst(this.x, this.row, 30, [CYAN, MAGENTA, '#ffffff'], 26, 1.1);
      this.glitchPop = { text: 'FASE-GLITCH!', sub: 'Glitch is 2,5 s ontastbaar en glipt door firewall-muren', color: CYAN, age: 0 };
    } else {
      if (this.shieldCooldown > 0) return false;
      this.glitchLag = LAG_TIME;
      this.shieldCooldown = LAG_CD;
      this.sfx('powerup');
      this.shake = Math.max(this.shake, 0.2);
      this.glitchPop = { text: 'LAG-SPIKE!', sub: 'De hele server hapert 4 s op 25% snelheid', color: YELLOW, age: 0 };
    }
    this.events.skills?.(Math.ceil(this.flightCooldown), Math.ceil(this.shieldCooldown));
    return true;
  };

  // ---------------------------------------------------------------- update

  p.update = function (dt) {
    if (!inWorld(this)) return original.update.call(this, dt);
    original.update.call(this, dt);
    if (!this.glitchFx) this.glitchInit();

    // Effects keep animating after a game over.
    if (this.glitchPop) { this.glitchPop.age += dt; if (this.glitchPop.age > 1.6) this.glitchPop = null; }
    for (const f of this.glitchFx) { f.age += dt; f.x += f.vx * dt; f.r += f.vr * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.35; } }
    this.glitchFx = this.glitchFx.filter((f) => f.age < f.life);

    if (this.mode !== 'playing' || this.death) return;

    if (this.glitchPhase > 0) {
      this.glitchPhase = Math.max(0, this.glitchPhase - dt);
      if (!this.glitchPhase) { this.sfx('land'); this.glitchBurst(this.x, this.row, 24, [CYAN, MAGENTA], 12, 0.6); }
    }
    const slow = this.glitchLag > 0;
    if (slow) {
      this.glitchLag = Math.max(0, this.glitchLag - dt);
      this.glitchShift += dt * (1 - LAG_SCALE);
    }
    const tick = dt * (slow ? LAG_SCALE : 1);

    const gates = Math.floor(this.bestRow / PATTERN.length);
    if (gates > this.glitchGates) {
      this.glitchGates = gates;
      this.glitchBurst(this.x, this.row, 40, [CYAN, '#ffffff'], 10, 0.6);
    }

    // ---- Server events from 50 m ----
    if (this.bestRow < 50) return;
    const pace = Math.max(0.55, 1 - (this.bestRow - 50) / 300);
    if (!this.glitchEvent) {
      this.glitchWait -= tick;
      if (this.glitchWait <= 0) this.glitchStartEvent();
    }
    const ev = this.glitchEvent;
    if (ev) {
      ev.age += tick;
      this.glitchRunning = true;
      try { this.glitchRunEvent(ev); } finally { this.glitchRunning = false; }
      if (this.glitchEvent === ev && ev.age >= ev.end) {
        this.glitchEvent = null;
        this.glitchWait = (2.5 + Math.random() * 3.5) * pace;
      }
    }
  };

  p.glitchStartEvent = function () {
    const type = pick(Object.keys(EVENTS).filter((t) => t !== this.glitchLast));
    this.glitchLast = type;
    const x = clamp(Math.round(this.x), 0, 10), row = this.row;
    let ev;
    if (type === 'scan') ev = { row: row + (Math.random() < 0.5 ? 0 : 1), dir: Math.random() < 0.5 ? 1 : -1, hitAt: 1.8, end: 2.9 };
    else if (type === 'corrupt') {
      const tiles = [{ x, r: row }];
      while (tiles.length < 8) {
        const t = { x: Math.floor(Math.random() * 11), r: row - 1 + Math.floor(Math.random() * 6) };
        if (t.x !== 5 && !tiles.some((o) => o.x === t.x && o.r === t.r)) tiles.push(t);
      }
      ev = { tiles, hitAt: 2.0, end: 2.9 };
    } else if (type === 'virus') ev = { col: x, hitAt: 1.7, end: 2.5 };
    else ev = { hitAt: 2.0, end: 3.3 };
    this.glitchEvent = { type, age: 0, ...ev };
    this.sfx(type === 'corrupt' ? 'land' : 'gift');
  };

  p.glitchScanX = function (ev) { return (ev.dir > 0 ? -1 : 11) + ev.dir * (ev.age - ev.hitAt) * 13; };
  const lockdownOpen = (ev) => ev.age >= ev.hitAt && ev.age < ev.end - 0.35;

  p.glitchRunEvent = function (ev) {
    if (ev.age < ev.hitAt) return;
    const strike = () => { if (!ev.hit) { ev.hit = true; this.shake = Math.max(this.shake, 0.3); this.sfx('boom'); return true; } return false; };
    if (ev.type === 'corrupt') {
      if (!strike()) return;
      ev.tiles.forEach((t, i) => this.glitchBurst(t.x, t.r, 8, [i % 2 ? CYAN : MAGENTA, '#ffffff'], 10, 0.9));
      if (ev.tiles.some((t) => t.r === this.row && Math.abs(t.x - this.x) < 0.65)) this.lose('event');
    } else if (ev.type === 'virus') {
      if (!strike()) return;
      this.glitchBurst(ev.col, this.row, 30, ['#ff3355', MAGENTA, '#ffffff'], 18, 1.1);
      if (Math.abs(this.x - ev.col) < 0.65) this.lose('event');
    } else if (ev.type === 'scan') {
      if (!ev.hit) { ev.hit = true; this.sfx('boom'); }
      if (this.row === ev.row && Math.abs(this.glitchScanX(ev) - this.x) < 0.9) this.lose('event');
    } else if (ev.type === 'lockdown') {
      if (!lockdownOpen(ev)) return;
      if (strike()) for (const c of [0, 1, 2, 8, 9, 10]) this.glitchBurst(c, this.row, 20, ['#ff3355', '#ffffff'], 4, 0.6);
      if (this.x <= 2.4 || this.x >= 7.6) this.lose('event');
    }
  };

  // ---------------------------------------------------------------- drawing

  // Glitch' pixel body as a list of rectangles (feet at 0, head top at about -73).
  const figure = (step, t, rm) => {
    const eyeGlitch = !rm && mod(t, 3.7) < 0.18;
    const blink = !rm && mod(t, 2.9) < 0.1;
    const parts = [
      [-12, -9 - step, 9, 12, '#191733'], [4, -9 + step, 9, 12, '#191733'],
      [-13, 0 - step, 11, 3, CYAN], [3, 0 + step, 11, 3, CYAN],
      [-22, -32, 8, 19, HOOD], [14, -32, 8, 17, HOOD],
      [-22, -15, 8, 4, CYAN], [14, -17, 8, 4, CYAN],
      [-15, -34, 30, 27, HOOD], [-15, -34, 30, 3, MAGENTA],
      [-4, -28, 8, 8, YELLOW], [-1, -27, 2, 4, HOOD], [-1, -22, 2, 1.5, HOOD],
      [7, -73, 3, 11, HOOD], [6, -76, 5, 4, YELLOW],
      [-16, -63, 32, 31, HOOD], [-16, -63, 32, 3, MAGENTA],
      [-12, -57, 24, 20, '#061219'],
      [-3, -42, 6, 2, MAGENTA],
    ];
    if (blink) parts.push([-8, -49, 5, 1.5, CYAN], [3, -49, 5, 1.5, CYAN]);
    else {
      parts.push([-8, -52, 5, 5, CYAN], [-7, -51, 2, 2, '#ffffff']);
      if (eyeGlitch) parts.push([3, -52, 2, 2, MAGENTA], [6, -52, 2, 2, MAGENTA], [4.5, -50.5, 2, 2, MAGENTA], [3, -49, 2, 2, MAGENTA], [6, -49, 2, 2, MAGENTA]);
      else parts.push([3, -52, 5, 5, CYAN], [4, -51, 2, 2, '#ffffff']);
    }
    return parts;
  };
  const paint = (c, parts, mono, dx = 0) => { for (const [x, y, w, h, col] of parts) { c.fillStyle = mono || col; c.fillRect(x + dx, y, w, h); } };

  p.character = function (x, row, z = 0, scale = 1) {
    if (!isHero(this)) return original.character.call(this, x, row, z, scale);
    const c = this.ctx, rm = this.reducedMotion, t = this.time;
    const phase = this.glitchPhase > 0;
    const at = this.project(x, row, z), shadow = this.project(x, row, 0);
    const step = this.hop > 0 && !rm ? Math.sin((this.hop / 0.18) * Math.PI) * 3 : 0;
    const parts = figure(step, t, rm);
    c.save();
    c.fillStyle = '#00000040'; c.beginPath(); c.ellipse(shadow.x, shadow.y + 3, 17 * scale, 7 * scale, 0, 0, Math.PI * 2); c.fill();
    c.translate(at.x, at.y); c.scale(scale, scale);
    const split = rm ? (phase ? 3 : 0) : phase ? 4 + Math.sin(t * 40) * 2 : mod(t, 2.3) < 0.14 ? 3 : 0;
    if (split) {
      c.globalAlpha = 0.5; paint(c, parts, MAGENTA, -split); paint(c, parts, CYAN, split);
    }
    c.globalAlpha = phase ? (rm ? 0.55 : 0.4 + Math.abs(Math.sin(t * 18)) * 0.3) : 1;
    paint(c, parts);
    // Glitch slices: thin bars that tear sideways through the body.
    if (!rm && (phase || mod(t, 2.3) < 0.14)) {
      c.globalAlpha = 0.85;
      for (let i = 0; i < (phase ? 4 : 2); i++) {
        const y = -70 + hash(Math.floor(t * 20) + i * 7.1) * 66, off = (hash(Math.floor(t * 20) * 1.3 + i) - 0.5) * 18;
        c.fillStyle = i % 2 ? CYAN : MAGENTA; c.fillRect(-18 + off, y, 36, 2);
      }
    }
    c.globalAlpha = 1;
    // Floating error pixels around his head.
    if (!rm) for (let i = 0; i < 3; i++) {
      const a = t * 2.2 + i * 2.1;
      c.fillStyle = [CYAN, MAGENTA, YELLOW][i]; c.fillRect(Math.cos(a) * 26 - 2, -48 + Math.sin(a * 1.3) * 14 - 2, 4, 4);
    }
    c.restore();
    if (phase) {
      const top = this.project(x, row, z + 30);
      c.save(); c.globalAlpha = 0.4 + (rm ? 0 : Math.sin(t * 10) * 0.12);
      c.strokeStyle = CYAN; c.lineWidth = 2.5; c.setLineDash([3, 6]);
      c.beginPath(); c.ellipse(top.x, top.y, 32, 40, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
  };

  // Floor of the server — called from the engine's row loop (between floor strip and obstacles).
  p.drawGlitchRow = function (row, kind) {
    const c = this.ctx, rm = this.reducedMotion, t = rm ? 0 : this.time;
    const gate = isGate(row);
    for (let x = -5; x < 17; x++) {
      let top;
      if (x < -1 || x > 11) top = mod(x + row, 2) ? '#08070f' : '#0b0914';
      else if (x === -1 || x === 11) top = '#141126';
      else if (kind === 'water') top = mod(x + row, 2) ? '#0b0a1c' : '#100e24';
      else if (kind === 'road') top = mod(x, 2) ? '#1d1f3d' : '#222449';
      else {
        top = mod(x + row, 2) ? '#2c2a4a' : '#312f52';
        // Corrupted floor tiles flicker in and out.
        if (!rm && hash(row * 7.7 + x * 3.1 + Math.floor(this.time * 3)) > 0.975) top = hash(row + x) > 0.5 ? '#5a2a6e' : '#1f5a6a';
      }
      this.cube(x, row, 0.98, 0.98, 0.5, top, top, top, 10);
    }
    if (kind === 'grass' && !gate) {
      // Circuit traces on the server floor
      c.save(); c.globalAlpha = 0.35; c.strokeStyle = '#5b5fc7'; c.lineWidth = 1;
      const a = this.project(-0.5, row - 0.5, 11), b = this.project(10.5, row - 0.5, 11);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      if (mod(row, 3) === 0) {
        const k = Math.floor(hash(row * 1.7) * 10);
        const m = this.project(k, row - 0.5, 11), n = this.project(k, row + 0.3, 11), o = this.project(k + 1.2, row + 0.3, 11);
        c.strokeStyle = CYAN; c.globalAlpha = 0.3; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(n.x, n.y); c.lineTo(o.x, o.y); c.stroke();
        c.fillStyle = CYAN; c.fillRect(o.x - 2, o.y - 2, 4, 4);
      }
      c.restore();
    } else if (kind === 'road') {
      // Data bus: neon guide line and flowing bits
      for (let x = 0; x <= 10; x++) this.cube(x, row + 0.32, 0.95, 0.02, 0.2, '#29f0ff99', '#29f0ff99', '#29f0ff99', 11);
      const dir = row % 2 === 0 ? 1 : -1;
      c.save(); c.globalAlpha = 0.55; c.fillStyle = '#9ad8ff'; c.font = 'bold 10px monospace'; c.textAlign = 'center';
      for (let i = 0; i < 7; i++) {
        const px = mod(i * 1.7 + t * dir * 1.6, 11.4) - 0.7, at = this.project(px, row - 0.18, 11);
        c.fillText(hash(row * 3 + i) > 0.5 ? '1' : '0', at.x, at.y);
      }
      c.restore();
    } else if (kind === 'water') {
      // Data leak: a void with falling binary and static
      c.save(); c.font = 'bold 10px monospace'; c.textAlign = 'center';
      for (let i = 0; i < 8; i++) {
        const px = mod(i * 1.45 + row * 0.7, 11.2) - 0.6, fall = mod(t * 22 + i * 13, 24);
        const at = this.project(px, row + (i % 2 ? 0.2 : -0.2), 11 - fall);
        c.globalAlpha = 0.5 * (1 - fall / 24); c.fillStyle = i % 3 ? '#6b5cff' : MAGENTA;
        c.fillText(i % 2 ? '1' : '0', at.x, at.y);
      }
      c.restore();
    }
    if (gate) {
      // Open gate in the firewall row
      const g = gapAt(row);
      for (const x of [g, g + 1]) {
        c.save(); c.globalAlpha = rm ? 0.45 : 0.35 + Math.sin(this.time * 5) * 0.12;
        this.cube(x, row, 0.94, 0.94, 1, CYAN, CYAN, CYAN, 11); c.restore();
      }
    }
  };

  p.decoration = function (x, row) {
    if (!inWorld(this)) return original.decoration.call(this, x, row);
    const c = this.ctx, rm = this.reducedMotion, t = this.time;
    if (x < 0 || x > 10) {
      // The firewall walls that close the server on both sides (the near wall stays low so Glitch stays visible).
      if (x !== -1 && x !== 11) return;
      const h = x === -1 ? 84 : 26;
      this.cube(x, row, 0.9, 1.0, h, '#2a1f4d', '#1a1433', '#221a40', 10);
      for (let k = 18; k < h; k += 22) this.cube(x, row, 0.92, 1.0, 1.5, '#ff2bd655', '#ff2bd655', '#ff2bd655', 10 + k);
      const glow = rm ? 0.8 : 0.6 + Math.sin(t * 3 + row * 0.6) * 0.3;
      c.save(); c.globalAlpha = glow; this.cube(x, row, 0.92, 1.0, 3, MAGENTA, '#a3168a', '#c01ea3', 10 + h); c.restore();
      return;
    }
    if (isGate(row)) {
      // Firewall row: a wall across the room, with a gate left open somewhere. Ghostly while Glitch phases.
      const ghost = isHero(this) && this.glitchPhase > 0;
      c.save(); if (ghost) c.globalAlpha = 0.4;
      this.cube(x, row, 0.96, 0.7, 52, '#3a1f4f', '#24133a', '#2e1946', 10);
      this.cube(x, row, 0.98, 0.72, 4, '#ff3355', '#b0223c', '#d42a49', 62);
      const scan = rm ? 0.5 : mod(t * 1.5 - x * 0.15, 1);
      this.cube(x, row, 0.97, 0.71, 1.5, '#ff6a8a', '#ff6a8a', '#ff6a8a', 12 + scan * 48);
      c.restore();
      if (x === gapAt(row) - 1 || x === gapAt(row) + 2) {
        const at = this.project(x, row, 78);
        c.fillStyle = CYAN; c.fillRect(at.x - 3, at.y - 3, 6, 6);
      }
      return;
    }
    const v = Math.floor(hash(row * 9.1 + x * 4.7) * 4);
    if (v === 0) {
      // Server rack with blinking LEDs
      this.cube(x, row, 0.78, 0.7, 58, '#2b2950', '#17162e', '#201f3e', 10);
      for (let i = 0; i < 4; i++) {
        this.cube(x, row - 0.36, 0.66, 0.02, 9, '#0e0d1e', '#0e0d1e', '#0e0d1e', 16 + i * 12);
        const on = rm || mod(t * (1.5 + i * 0.4) + x + row, 1) < 0.6;
        const led = this.project(x - 0.22, row - 0.37, 20 + i * 12);
        c.fillStyle = on ? (i % 2 ? CYAN : '#3ef07a') : '#2d3350'; c.fillRect(led.x - 1.5, led.y - 1.5, 3, 3);
      }
      return;
    }
    if (v === 1) {
      // Broken CRT monitor showing an error
      this.cube(x, row, 0.3, 0.3, 14, '#3b3a62', '#24233f', '#2f2e52', 10);
      this.cube(x, row, 0.86, 0.5, 34, '#3b3a62', '#24233f', '#2f2e52', 24);
      const at = this.project(x - 0.1, row - 0.25, 44);
      c.fillStyle = '#06121a'; c.fillRect(at.x - 15, at.y - 12, 30, 22);
      const flick = !rm && hash(Math.floor(t * 8) + x * 3 + row) > 0.8;
      c.fillStyle = flick ? MAGENTA : '#ff3355'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText(flick ? '#?!%' : 'ERR', at.x, at.y + 2);
      c.fillStyle = '#ffffff22'; c.fillRect(at.x - 15, at.y - 12 + mod(t * 20, 22), 30, 2);
      return;
    }
    if (v === 2) {
      // Corrupted pixel pillar: stacked blocks that jitter sideways
      for (let i = 0; i < 4; i++) {
        const off = rm ? 0 : (hash(Math.floor(t * 6) + i * 3.3 + x + row) - 0.5) * 0.12;
        const col = [[CYAN, '#1a8a96', '#20b0c0'], [MAGENTA, '#8f1878', '#b81f9a'], ['#6b5cff', '#3f3699', '#5548cc'], ['#2c2a4a', '#1a1930', '#232140']][(i + row + x) % 4];
        this.cube(x + off, row, 0.62 - i * 0.06, 0.62 - i * 0.06, 13, col[0], col[1], col[2], 10 + i * 13);
      }
      return;
    }
    // Crashed pop-up window standing on the floor
    this.cube(x, row, 0.86, 0.22, 44, '#d9dcf2', '#9fa3c4', '#bcc0e0', 10);
    this.cube(x, row, 0.86, 0.23, 8, '#3a5bd9', '#2a429e', '#3350bd', 46);
    const at = this.project(x - 0.12, row - 0.12, 32);
    c.fillStyle = '#ff3355'; c.beginPath(); c.arc(at.x, at.y - 4, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(at.x - 1, at.y - 8, 2, 5); c.fillRect(at.x - 1, at.y - 2, 2, 2);
  };

  p.obstacle = function (x, row, len, water, index) {
    if (!inWorld(this)) return original.obstacle.call(this, x, row, len, water, index);
    // Closed map: everything is clipped to the room and comes out of (or disappears into) the firewall.
    const x0 = Math.max(x - len / 2, -0.55), x1 = Math.min(x + len / 2, 10.55);
    if (x1 - x0 < 0.05) return;
    const cx = (x0 + x1) / 2, w = x1 - x0, c = this.ctx, rm = this.reducedMotion;
    if (water) {
      // Floating memory block (RAM stick) on the data leak
      this.cube(cx, row, w, 0.7, 7, '#2e7d4f', '#1b4d30', '#24663f', 10);
      for (let i = 0; i < Math.floor(w); i++) this.cube(x0 + 0.5 + i, row, 0.5, 0.42, 4, '#121212', '#050505', '#0a0a0a', 17);
      this.cube(cx, row + 0.33, w, 0.05, 2, YELLOW, '#b39a2f', '#ccb03a', 12);
      return;
    }
    if (mod(row + index, 3) === 0) {
      // Virus bot: a spiky red blob hovering over the bus
      if (x < -0.4 || x > 10.4) return;
      this.cube(x, row, 0.8, 0.4, 3, '#3a1020', '#2a0a16', '#320d1b', 10);
      const at = this.project(x, row, 30 + (rm ? 0 : Math.sin(this.time * 6 + index) * 4));
      c.save(); c.translate(at.x, at.y);
      c.fillStyle = '#ff3355'; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + (rm ? 0 : this.time * 2), r = i % 2 ? 11 : 19; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill();
      c.fillStyle = '#2a0a16'; c.fillRect(-7, -5, 5, 5); c.fillRect(2, -5, 5, 5);
      c.fillStyle = YELLOW; c.fillRect(-6, -4, 2, 2); c.fillRect(3, -4, 2, 2);
      c.restore();
      return;
    }
    // Data packet: a glowing block with a checksum stripe
    const hue = [[CYAN, '#1a8a96', '#20b0c0'], [MAGENTA, '#8f1878', '#b81f9a'], ['#6b5cff', '#3f3699', '#5548cc']][mod(row * 5 + index, 3)];
    this.cube(cx, row, w, 0.72, 26, hue[0], hue[1], hue[2], 10);
    this.cube(cx, row, w, 0.74, 3, '#ffffff', '#cfd6ff', '#e5e9ff', 26);
    if (w > 0.8) {
      const at = this.project(cx, row, 38);
      c.fillStyle = '#0b0a1c'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
      c.fillText(['0xFF', 'PKT', '404', 'SYN'][mod(row + index, 4)], at.x, at.y);
    }
  };

  // ---------------------------------------------------------------- overlay

  const panel = (ctx, x, y, w, h, fill) => {
    ctx.fillStyle = fill; ctx.beginPath();
    const r = Math.min(10, h / 2);
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  };

  p.glitchDrawEvent = function (ev) {
    const ctx = this.ctx, rm = this.reducedMotion, a = ev.age;
    const warn = a < ev.hitAt, pulse = rm ? 0.3 : 0.22 + Math.sin(a * 10) * 0.1;
    const mark = (x, r, color) => { ctx.save(); ctx.globalAlpha = warn ? pulse : 0.15; this.cube(x, r, 0.94, 0.94, 1, color, color, color, 11); ctx.restore(); };
    const lo = Math.floor(this.camera) - 4, hi = Math.ceil(this.camera) + 14;
    ctx.save(); ctx.textAlign = 'center';
    if (ev.type === 'scan') {
      for (let x = 0; x <= 10; x++) {
        mark(x, ev.row, '#ff3355');
        if (warn && x % 2 === 0) {
          const at = this.project(x, ev.row, 12), dx = ev.dir * 7;
          ctx.strokeStyle = '#ff8aa0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(at.x - dx, at.y - 3); ctx.lineTo(at.x + dx, at.y + 3); ctx.lineTo(at.x + dx - ev.dir * 5, at.y - 3); ctx.stroke();
        }
      }
      if (!warn) {
        const sx = this.glitchScanX(ev);
        if (sx > -1.2 && sx < 11.2) {
          const b0 = this.project(sx, ev.row - 0.5, 10), b1 = this.project(sx, ev.row + 0.5, 10);
          ctx.globalAlpha = 0.45; ctx.fillStyle = '#ff3355';
          ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b1.x, b1.y - 90); ctx.lineTo(b0.x, b0.y - 90); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1; ctx.strokeStyle = '#ffd1da'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo((b0.x + b1.x) / 2, (b0.y + b1.y) / 2); ctx.lineTo((b0.x + b1.x) / 2, (b0.y + b1.y) / 2 - 90); ctx.stroke();
        }
      }
    }
    if (ev.type === 'corrupt') {
      ev.tiles.forEach((t, i) => {
        const col = rm ? MAGENTA : hash(Math.floor(a * 12) + i) > 0.5 ? MAGENTA : CYAN;
        mark(t.x, t.r, col);
        if (warn && !rm && Math.random() < 0.25) {
          const at = this.project(t.x + (Math.random() - 0.5) * 0.8, t.r, 12 + Math.random() * 20);
          ctx.fillStyle = col; ctx.fillRect(at.x - 3, at.y - 3, 6, 6);
        }
        if (!warn) {
          const k = clamp((a - ev.hitAt) / (ev.end - ev.hitAt), 0, 1);
          ctx.globalAlpha = 0.8 * (1 - k);
          this.cube(t.x, t.r, 0.9, 0.9, 6 + k * 20, '#ffffff', MAGENTA, CYAN, 11);
          ctx.globalAlpha = 1;
        }
      });
    }
    if (ev.type === 'virus') {
      for (let r = lo; r < hi; r++) mark(ev.col, r, '#ff3355');
      if (warn && a >= 1.1) {
        const fall = clamp((a - 1.1) / (ev.hitAt - 1.1), 0, 1);
        for (let k = 0; k < 3; k++) {
          const at = this.project(ev.col, this.row + k - 1, 12 + (rm ? 0 : (1 - fall * fall) * 260));
          ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(at.x, at.y, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = YELLOW; ctx.fillRect(at.x - 5, at.y - 3, 3, 3); ctx.fillRect(at.x + 2, at.y - 3, 3, 3);
        }
      }
      if (!warn) {
        const k = clamp((a - ev.hitAt) / (ev.end - ev.hitAt), 0, 1);
        const low = this.project(ev.col, lo, 0), high = this.project(ev.col, hi, 0);
        ctx.globalAlpha = 0.6 * (1 - k); ctx.strokeStyle = '#ff3355'; ctx.lineWidth = 24 * (1 - k) + 4;
        ctx.beginPath(); ctx.moveTo(low.x, low.y); ctx.lineTo(high.x, high.y); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    if (ev.type === 'lockdown') {
      const cols = [0, 1, 2, 8, 9, 10];
      if (warn) for (const col of cols) for (let r = lo; r < hi; r++) mark(col, r, '#ff3355');
      else {
        const closing = clamp((a - ev.hitAt) / 0.2, 0, 1), opening = clamp((ev.end - a) / 0.35, 0, 1);
        const k = Math.min(closing, opening);
        ctx.globalAlpha = 0.55;
        for (const col of cols) for (let r = Math.floor(this.row) - 3; r <= Math.floor(this.row) + 9; r++)
          this.cube(col, r, 0.96, 0.96, 60 * k, '#ff3355', '#8f1d33', '#b8263f', 10);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  };

  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!inWorld(this)) return;
    const ctx = this.ctx, ev = this.glitchEvent, rm = this.reducedMotion;
    ctx.save(); ctx.textAlign = 'center';
    if (ev && this.mode !== 'over') this.glitchDrawEvent(ev);

    for (const f of this.glitchFx || []) {
      const at = this.project(f.x, f.r, f.z);
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life); ctx.fillStyle = f.color; ctx.fillRect(at.x - f.size / 2, at.y - f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;

    // Lag-spike: the screen stutters with scanlines and colour bars.
    if (this.glitchLag > 0) {
      ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = YELLOW; ctx.fillRect(-200, -200, 1400, 1010);
      ctx.globalAlpha = 0.12; ctx.fillStyle = '#000';
      for (let y = 0; y < 610; y += 4) ctx.fillRect(0, y, 1000, 1);
      if (!rm) {
        ctx.globalAlpha = 0.18;
        for (let i = 0; i < 3; i++) {
          const y = hash(Math.floor(this.time * 9) + i * 5.3) * 600;
          ctx.fillStyle = [CYAN, MAGENTA, YELLOW][i]; ctx.fillRect(0, y, 1000, 6 + i * 3);
        }
      }
      ctx.restore();
    }

    // Header banner
    ctx.font = 'bold 16px sans-serif';
    const nextGate = (Math.floor(this.bestRow / PATTERN.length)) * PATTERN.length + GATE;
    const header = this.glitchPhase > 0 ? `FASE-GLITCH · nog ${this.glitchPhase.toFixed(1)} s ontastbaar · loop door de firewall!`
      : this.glitchLag > 0 ? `LAG-SPIKE · de server draait op 25% · nog ${this.glitchLag.toFixed(1)} s`
      : this.bestRow < 50 ? `AFGESLOTEN SERVER · Server-events vanaf 50 m · Firewall-poort bij ${nextGate} m`
      : `AFGESLOTEN SERVER · Blijf alert! · ${this.glitchGates} firewall-poorten gehackt`;
    const hw = Math.max(460, ctx.measureText(header).width + 40);
    panel(ctx, 500 - hw / 2, 12, hw, 36, '#141126ee');
    ctx.fillStyle = this.glitchLag > 0 ? YELLOW : CYAN; ctx.fillRect(500 - hw / 2 + 14, 27, 6, 6);
    ctx.fillStyle = '#e8fbff'; ctx.fillText(header, 500, 36);

    if (ev && EVENTS[ev.type] && this.mode !== 'over') {
      const urgent = ev.age < ev.hitAt;
      const s = urgent && !rm ? 1 + Math.sin(ev.age * 12) * 0.03 : 1;
      const text = `SERVER · ${EVENTS[ev.type]}` + (urgent ? `  ${((ev.hitAt - ev.age) / (this.glitchLag > 0 ? LAG_SCALE : 1)).toFixed(1)}s` : '');
      ctx.save(); ctx.translate(500, 89); ctx.scale(s, s); ctx.font = 'bold 15px sans-serif';
      const w = Math.max(580, ctx.measureText(text).width + 40);
      panel(ctx, -w / 2, -23, w, 46, urgent ? '#8f1d4a' : '#2a1f4d');
      ctx.fillStyle = '#fff0fa'; ctx.fillText(text, 0, 6);
      ctx.restore();
    }

    if (this.glitchPop) {
      const pp = this.glitchPop, k = pp.age / 1.6;
      const s = rm ? 1 : k < 0.12 ? 0.6 + (k / 0.12) * 0.6 : 1.2 - Math.min(0.2, k - 0.12);
      const jit = rm || k > 0.3 ? 0 : 4;
      ctx.save(); ctx.translate(500, 250); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.65) / 0.35);
      ctx.font = 'bold 50px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#0b0a1c'; ctx.strokeText(pp.text, 0, 0);
      if (jit) { ctx.fillStyle = MAGENTA; ctx.fillText(pp.text, -jit, 0); ctx.fillStyle = CYAN; ctx.fillText(pp.text, jit, 0); }
      ctx.fillStyle = pp.color; ctx.fillText(pp.text, 0, 0);
      ctx.font = 'bold 18px sans-serif'; ctx.lineWidth = 5; ctx.strokeText(pp.sub, 0, 30); ctx.fillStyle = '#f3f1ff'; ctx.fillText(pp.sub, 0, 30);
      ctx.restore();
    }
    ctx.restore();
  };
}

// Original dark chiptune loop for the sealed server (square lead in A minor, triangle bass, noise ticks and
// a stutter on every fourth bar). Uses the game's existing AudioContext and sound preference.
export function startServerMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.045;
  master.connect(context.destination);
  const voices = new Set();
  const melody = [69, null, 72, 76, 74, null, 72, 69, 67, null, 71, 74, 76, 74, 71, null,
    69, null, 72, 76, 81, 79, 76, 74, 72, 71, 69, 71, 72, null, 64, null];
  const roots = [45, 41, 43, 40];
  let step = 0, next = context.currentTime + 0.04;
  const track = (node) => { voices.add(node); node.onended = () => { voices.delete(node); node.disconnect(); }; };
  const note = (pitch, when, duration, volume, type, drop = false) => {
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    const f = 440 * 2 ** ((pitch - 69) / 12);
    oscillator.frequency.setValueAtTime(f, when);
    if (drop) oscillator.frequency.exponentialRampToValueAtTime(f / 4, when + duration);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain); gain.connect(master); track(oscillator);
    oscillator.addEventListener('ended', () => gain.disconnect());
    oscillator.start(when); oscillator.stop(when + duration + 0.02);
  };
  const noise = context.createBuffer(1, Math.floor(context.sampleRate * 0.05), context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const tick = (when, volume) => {
    const source = context.createBufferSource(), gain = context.createGain(), filter = context.createBiquadFilter();
    source.buffer = noise; filter.type = 'highpass'; filter.frequency.value = 5000; gain.gain.value = volume;
    source.connect(filter); filter.connect(gain); gain.connect(master); track(source);
    source.addEventListener('ended', () => { filter.disconnect(); gain.disconnect(); });
    source.start(when);
  };
  const schedule = () => {
    while (next < context.currentTime + 0.18) {
      const bar = Math.floor(step / 16), pitch = melody[step % melody.length];
      const stutter = bar % 4 === 3 && step % 16 >= 12;
      if (stutter) {
        // Glitch stutter: the last note of the bar repeats fast and drops in pitch.
        const p = melody[(bar * 16 + 11) % melody.length] || 69;
        note(p, next, 0.06, 0.22, 'square'); note(p, next + 0.07, 0.06, 0.18, 'square', step % 16 === 15);
      } else if (pitch !== null) note(pitch, next, 0.16, 0.26, 'square');
      const root = roots[Math.floor(step / 8) % roots.length];
      if (step % 4 === 0) note(root, next, 0.38, 0.55, 'triangle');
      if (step % 2 === 1) tick(next, 0.12);
      if (step % 4 === 2) note(root + 24 + [0, 3, 7, 12][(step >> 2) % 4], next, 0.09, 0.1, 'sine');
      step++; next += 0.14;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 70);
  return () => {
    window.clearInterval(timer);
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.012);
    for (const voice of voices) { try { voice.stop(context.currentTime + 0.05); } catch {} }
    window.setTimeout(() => master.disconnect(), 80);
  };
}
