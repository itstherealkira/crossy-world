/* Lewis' world: Creators World — a level-editor themed lane map (deliberately NOT an open map).
 * Extends the supplied Crossy Worlds engine the same way bram-school.js and abby-factory.js do.
 *
 * Skills:  Q = Garganta     (Lewis tears open his own garganta and steps up to 4 rows forward, untouchable
 *                            while travelling · 12 s. When a map-garganta is open within 5 rows, Q pulls him
 *                            straight into it instead.)
 *          E = Creator-gum  (erases every rolling obstacle on the lanes around Lewis, cancels a pending event
 *                            and gives 2 s protection · 16 s)
 *
 * From 50 m:  one event at a time. A mix of events from Brams School (re-using the school event code in
 *             bram-school.js), events inspired by Abby's Speelgoedfabriek and Creators World's own events.
 * From 100 m: at every 100 m mark (100, 200, 300 …) there is a 50% chance that a garganta opens on the map.
 *             Stepping into it (or pressing Q close to it) loads the map of a random minigame character.
 *             Only characters WITHOUT an open map can be chosen (see pool()).
 *
 * Lewis keeps his own look and skills on every map he travels to; the visited map runs its own rules. */
export const lewisArt = `<ellipse cx="76" cy="128" rx="38" ry="7" fill="#1d1b38" opacity=".18"/><path d="M118 20q-9 24 2 52-12 22-2 50" fill="none" stroke="#3ef0a1" stroke-width="3" opacity=".55"/><path d="M112 26q-6 20 3 44-9 22 0 44l12-2q-8-22 0-44-8-22-3-42z" fill="#120f22"/><path d="M52 118h18v8H52zm30 0h18v8H82z" fill="#1d1b38"/><path d="M48 80h56v40H48z" fill="#2b2d42"/><path d="M48 80h56v6H48z" fill="#3ef0a1"/><path d="M70 92h12v14H70z" fill="#3a3d5c"/><path d="M48 84H36v28h12m56-28h12v24h-10" fill="#2b2d42"/><path d="M118 104l14-26" stroke="#f3f1ff" stroke-width="5" stroke-linecap="round"/><circle cx="133" cy="76" r="5" fill="#3ef0a1"/><circle cx="76" cy="54" r="25" fill="#e9bc91"/><path d="M50 52q0-30 26-30 28 0 27 30-6-14-14-16-6 6-20 4-8 0-19 12z" fill="#241a17"/><path d="M48 56a28 28 0 0 1 56 0" fill="none" stroke="#ff5d8f" stroke-width="5"/><rect x="43" y="50" width="10" height="16" rx="4" fill="#ff5d8f"/><rect x="99" y="50" width="10" height="16" rx="4" fill="#ff5d8f"/><circle cx="67" cy="57" r="2.6" fill="#1d1b38"/><circle cx="85" cy="57" r="2.6" fill="#1d1b38"/><path d="M69 67q7 6 14 0" fill="none" stroke="#925d43" stroke-width="2"/>`;

const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Lane pattern of Creators World (G = canvas floor, R = build lane, W = code stream).
const PATTERN = 'GGRRGWWGRRGG';

// Characters with an open map live outside the lane engine; the garganta never sends Lewis there.
const OPEN_MAP = new Set(['choso', 'necro', 'layla', 'jae', 'zain']);
// Nova's map turns into outer space after 50 m, which cannot be entered halfway through a run.
const NOT_ENTERABLE = new Set(['lewis', 'nova']);

const SOURCE = { bram: 'BRAMS SCHOOL', abby: 'SPEELGOEDFABRIEK', lewis: 'CREATORS WORLD' };
const SOURCE_COLOR = { bram: '#3d5f66', abby: '#5a2f7a', lewis: '#2a2550' };

// Every event: where it comes from, how it hits and how long the warning lasts.
const EVENTS = {
  // From Brams School — run and drawn by the school event code of bram-school.js.
  bags:   { src: 'bram',  text: 'Schooltassen vallen! Verlaat de gemarkeerde kolom.' },
  balls:  { src: 'bram',  text: 'Gymballen rollen door de rij! Stap eruit!' },
  lamp:   { src: 'bram',  text: 'Een plafondlamp hangt los! Stap uit het gele vak!' },
  chem:   { src: 'bram',  text: 'Het scheikundelokaal lekt! Vermijd de borrelende tegels!' },
  // Inspired by Abby's Speelgoedfabriek.
  grab:   { src: 'abby',  text: 'Huggy’s grijphand graait omlaag! Stap uit het blauwe vak!' },
  carts:  { src: 'abby',  text: 'Speelgoedkarren razen door de rij! Ga eruit!' },
  boxes:  { src: 'abby',  text: 'Cadeaudozen vallen van de lopende band! Vermijd de roze tegels!' },
  // Creators World's own events.
  glitch: { src: 'lewis', text: 'PIXEL-GLITCH! Twee kolommen worden gewist — ga opzij!' },
  paint:  { src: 'lewis', text: 'Verfspatten uit de lucht! Vermijd de gekleurde tegels!' },
  rift:   { src: 'lewis', text: 'Een wilde garganta-scheur opent onder je! Stap uit het paarse vak!' },
  eraser: { src: 'lewis', text: 'De reuzengum veegt de rij leeg! Spring eruit!' },
};

const DEATH = {
  bags: 'Een stapel schooltassen uit Brams School viel op Lewis! Wis hem met de Creator-gum of ontwijk de kolom.',
  balls: 'Een gymbal uit Brams School knalde tegen Lewis aan! Verlaat de gemarkeerde rij op tijd.',
  lamp: 'Een plafondlamp uit Brams School viel op Lewis! Stap uit het gele vak.',
  chem: 'BOEM! Een scheikunde-experiment uit Brams School ontplofte onder Lewis.',
  grab: 'Huggy’s grijphand greep Lewis vast en sleurde hem de speelgoedfabriek in!',
  carts: 'Lewis werd geschept door een speelgoedkar uit de fabriek!',
  boxes: 'Een cadeaudoos van de lopende band viel boven op Lewis!',
  glitch: 'Lewis werd uitgegumd door een pixel-glitch! Ga opzij als de kolom flikkert.',
  paint: 'Lewis zit onder de verf en kan niets meer zien… Vermijd de gekleurde tegels.',
  rift: 'Een wilde garganta-scheur slokte Lewis op! Stap uit het paarse vak.',
  eraser: 'De reuzengum veegde Lewis van het canvas! Spring op tijd uit de rij.',
  block: 'Bonk! Lewis werd geraakt door een rollend bouwblok.',
  splash: 'Plons! Lewis viel in de codestroom. Spring op een zwevend pixelplatform.',
  drift: 'Lewis dreef van het canvas af. Spring op tijd verder!',
  idle: 'Lewis bleef te lang staan en werd door de cursor van de editor weggesleept!',
};

const BLOCK_COLORS = [
  ['#ff6b6b', '#c94b4b', '#e05a5a'],
  ['#ffd166', '#c9a24a', '#e6b955'],
  ['#4cc9f0', '#3497b8', '#3fb0d6'],
  ['#3ef0a1', '#2bb57a', '#35d38e'],
  ['#b388ff', '#8461c4', '#9b74e0'],
];

export function installLewis(Engine, worlds = []) {
  const p = Engine.prototype;
  const original = {};
  for (const name of ['reset', 'activate', 'update', 'character', 'decoration', 'obstacle', 'drawOverlay', 'special', 'tree', 'move', 'lose', 'kind'])
    original[name] = p[name];

  const inHome = (game) => game.world?.id === 'lewis';
  const isLewis = (game) => !!game.lewisHome || inHome(game);

  // Characters whose map the garganta can load: every lane map in the minigames, never an open map.
  const pool = () => worlds.filter((w) => !NOT_ENTERABLE.has(w.id) && !OPEN_MAP.has(w.id) && !w.openMap);

  p.reset = function () {
    // A run always starts back in Creators World, even after a garganta trip.
    if (this.lewisHome) this.world = this.lewisHome;
    else if (inHome(this)) this.lewisHome = this.world;
    const result = original.reset.call(this);
    this.lewisGuard = 0;
    this.lewisPop = null;
    this.lewisFx = [];
    this.lewisEvent = null;
    this.lewisWait = 2 + Math.random() * 3;
    this.lewisLast = null;
    this.lewisGarg = null;
    this.lewisGargMark = 0;
    this.lewisRift = null;
    this.lewisTravel = null;
    this.lewisTrips = 0;
    this.lewisRunning = false;
    if (this.events && !this.events.__lewisWrapped) {
      const end = this.events.end, game = this;
      this.events.end = (message) => end(isLewis(game) && /eagle/i.test(message || '') ? DEATH.idle : message);
      this.events.__lewisWrapped = true;
    }
    return result;
  };

  p.kind = function (row) {
    if (!inHome(this)) return original.kind.call(this, row);
    if (row <= 1) return 'grass';
    const t = PATTERN[mod(row, PATTERN.length)];
    return t === 'W' ? 'water' : t === 'R' ? 'road' : 'grass';
  };

  p.special = function (row) { return inHome(this) ? false : original.special.call(this, row); };

  p.tree = function (row, x) {
    const blocked = original.tree.call(this, row, x);
    if (!inHome(this) || !blocked) return blocked;
    const g = this.lewisGarg;
    return !(g && g.r === row && g.x === x);
  };

  p.move = function (dx, dr) {
    if (isLewis(this) && this.lewisTravel) return false;
    return original.move.call(this, dx, dr);
  };

  p.lose = function (message, eagle = false) {
    if (!isLewis(this)) return original.lose.call(this, message, eagle);
    if (this.lewisTravel) return;
    if (!eagle && this.lewisGuard > 0) return;
    if (inHome(this) && !eagle) {
      if (this.lewisRunning && this.lewisEvent) message = DEATH[this.lewisEvent.type] || message;
      else if (/^Oops!/.test(message || '')) message = DEATH.block;
      else if (/^Splash!/.test(message || '')) message = DEATH.splash;
      else if (/drifted off/.test(message || '')) message = DEATH.drift;
    }
    if (!eagle && this.mode === 'playing' && !this.death) {
      this.lewisBurst(this.x, this.row, 20, ['#3ef0a1', '#ff5d8f', '#ffffff'], 16);
      this.shake = Math.max(this.shake, 0.35);
    }
    return original.lose.call(this, message, eagle);
  };

  p.lewisBurst = function (x, row, z, colors, count, speed = 1) {
    if (!this.lewisFx) this.lewisFx = [];
    const n = this.reducedMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 2.6) * speed;
      this.lewisFx.push({ x, r: row, z, vx: Math.cos(a) * v, vr: Math.sin(a) * v * 0.6, vz: 60 + Math.random() * 140,
        g: 260, age: 0, life: 0.5 + Math.random() * 0.6, color: colors[i % colors.length], size: 3 + Math.random() * 4 });
    }
    if (this.lewisFx.length > 450) this.lewisFx.splice(0, this.lewisFx.length - 450);
  };

  // ---------------------------------------------------------------- skills

  p.activate = function (slot) {
    if (!isLewis(this) || (slot !== 'flight' && slot !== 'shield')) return original.activate.call(this, slot);
    if (this.mode !== 'playing' || this.death || this.lewisTravel) return false;
    if (slot === 'flight') {
      if (this.flightCooldown > 0) return false;
      const g = this.lewisGarg;
      if (g && g.open && Math.abs(g.r - this.row) <= 5) {
        // Use the map garganta: Lewis is pulled straight into it.
        if (!this.lewisEnterGarganta()) return false;
        this.flightCooldown = 12;
      } else {
        // Lewis' own garganta: step up to 4 rows forward onto the furthest free tile.
        const x = clamp(Math.round(this.x), 0, 10);
        let target = this.row;
        for (let k = 4; k >= 1; k--) {
          const r = this.row + k;
          if (!this.tree(r, x) && this.kind(r) !== 'water') { target = r; break; }
        }
        if (target === this.row) return false;
        this.lewisRift = { from: this.row, to: target, fromX: this.x, x, age: 0, dur: 0.7 };
        this.lewisGuard = Math.max(this.lewisGuard, 1.1);
        this.x = x;
        this.row = target;
        this.idle = 0;
        this.hop = 0;
        if (target > this.bestRow) { this.bestRow = target; this.events.score(target); }
        this.flightCooldown = 12;
        this.sfx('leap');
        this.lewisBurst(x, target, 30, ['#120f22', '#3ef0a1', '#ffffff'], 22, 1.2);
        this.lewisPop = { text: 'GARGANTA!', sub: `Lewis stapt ${target - this.lewisRift.from} rijen vooruit door de scheur`, color: '#3ef0a1', age: 0 };
      }
    } else {
      // Creator-gum: erase all rolling obstacles on the lanes around Lewis.
      if (this.shieldCooldown > 0) return false;
      let erased = 0;
      for (let r = this.row - 2; r <= this.row + 6; r++) {
        if (this.kind(r) !== 'road') continue;
        for (const h of this.hazards(r)) {
          this.cleared.add(`${r}:${h.index}`);
          erased++;
          if (h.x > -3 && h.x < 13) this.lewisBurst(h.x, r, 20, ['#ff9ec4', '#ffffff', '#ffd1e3'], 8, 0.8);
        }
      }
      const ev = this.lewisEvent;
      const cancelled = !!ev && ev.age < ev.hitAt;
      if (cancelled) { this.lewisEvent = null; this.lewisWait = 3 + Math.random() * 2; }
      this.lewisGuard = Math.max(this.lewisGuard, 2);
      this.shieldCooldown = 16;
      this.sfx('powerup');
      this.lewisPop = { text: 'CREATOR-GUM!', sub: cancelled ? `${erased} obstakels en het event uitgegumd` : `${erased} obstakels uitgegumd · 2 s beschermd`, color: '#ff9ec4', age: 0 };
    }
    this.events.skills?.(Math.ceil(this.flightCooldown), Math.ceil(this.shieldCooldown));
    return true;
  };

  // ---------------------------------------------------------------- gargantas

  p.lewisRollGarganta = function (mark) {
    if (Math.random() >= 0.5) {
      this.lewisPop = { text: `${mark} m`, sub: `Geen garganta deze keer… volgende kans bij ${mark + 100} m`, color: '#b8b3e6', age: 0 };
      return;
    }
    for (let r = this.row + 3; r <= this.row + 10; r++) {
      if (this.kind(r) !== 'grass') continue;
      const free = [];
      for (let x = 1; x <= 9; x++) if (!this.tree(r, x)) free.push(x);
      if (!free.length) continue;
      this.lewisGarg = { x: pick(free), r, age: 0, life: 22, open: true, closing: 0 };
      this.sfx('powerup');
      this.shake = Math.max(this.shake, 0.25);
      this.lewisPop = { text: 'GARGANTA!', sub: 'Stap erin of druk op Q om naar een willekeurige map te reizen', color: '#3ef0a1', age: 0 };
      return;
    }
  };

  p.lewisEnterGarganta = function () {
    const g = this.lewisGarg, options = pool();
    if (!g || !g.open || !options.length) return false;
    const target = pick(options);
    this.lewisTravel = { age: 0, dur: 1.8, swapAt: 0.9, target, swapped: false };
    this.x = g.x;
    this.row = g.r;
    this.idle = 0;
    this.hop = 0;
    if (g.r > this.bestRow) { this.bestRow = g.r; this.events.score(g.r); }
    this.lewisGarg = null;
    this.lewisEvent = null;
    this.sfx('leap');
    this.shake = Math.max(this.shake, 0.3);
    this.lewisBurst(g.x, g.r, 30, ['#120f22', '#3ef0a1', '#ffffff', '#7a5cff'], 34, 1.4);
    return true;
  };

  // Load the chosen map and put Lewis on the nearest safe tile.
  p.lewisSwap = function (t) {
    this.world = t.target;
    this.cleared.clear();
    let row = this.row, x = clamp(Math.round(this.x), 0, 10);
    for (let r = this.row; r < this.row + 16; r++) {
      if (this.kind(r) !== 'grass') continue;
      const xs = [];
      for (let k = 0; k <= 10; k++) if (!this.tree(r, k)) xs.push(k);
      if (!xs.length) continue;
      xs.sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
      row = r; x = xs[0];
      break;
    }
    this.row = row;
    this.x = x;
    if (row > this.bestRow) { this.bestRow = row; this.events.score(row); }
    this.camera = Math.max(0, this.bestRow - 2);
    this.lewisGuard = 3;
    this.idle = 0;
    this.lewisTrips++;
    this.events.warning?.(0);
    this.lewisPop = { text: t.target.world.toUpperCase(), sub: `Lewis is door de garganta in de map van ${t.target.name} beland!`, color: '#3ef0a1', age: 0 };
    this.lewisBurst(x, row, 30, ['#120f22', '#3ef0a1', '#ffffff', '#7a5cff'], 34, 1.4);
  };

  // ---------------------------------------------------------------- update

  p.update = function (dt) {
    if (!isLewis(this)) return original.update.call(this, dt);
    original.update.call(this, dt);

    // Effects keep animating after a game over.
    if (this.lewisPop) { this.lewisPop.age += dt; if (this.lewisPop.age > 1.6) this.lewisPop = null; }
    for (const f of this.lewisFx || []) { f.age += dt; f.x += f.vx * dt; f.r += f.vr * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.35; } }
    if (this.lewisFx) this.lewisFx = this.lewisFx.filter((f) => f.age < f.life);
    if (this.lewisRift) { this.lewisRift.age += dt; if (this.lewisRift.age >= this.lewisRift.dur) this.lewisRift = null; }

    if (this.mode !== 'playing' || this.death) return;
    this.lewisGuard = Math.max(0, (this.lewisGuard || 0) - dt);

    const tr = this.lewisTravel;
    if (tr) {
      tr.age += dt;
      this.idle = 0;
      if (!tr.swapped && tr.age >= tr.swapAt) { tr.swapped = true; this.lewisSwap(tr); }
      if (tr.age >= tr.dur) this.lewisTravel = null;
      return;
    }
    if (!inHome(this)) return;

    // ---- Map garganta: 50% chance at every 100 m mark ----
    const mark = Math.floor(this.bestRow / 100) * 100;
    if (mark >= 100 && mark > this.lewisGargMark) {
      this.lewisGargMark = mark;
      if (!this.lewisGarg) this.lewisRollGarganta(mark);
    }
    const g = this.lewisGarg;
    if (g) {
      g.age += dt;
      if (g.open && (g.age >= g.life || g.r < this.row - 4)) g.open = false;
      if (!g.open) { g.closing += dt; if (g.closing > 0.6) this.lewisGarg = null; }
      else if (this.row === g.r && Math.abs(this.x - g.x) < 0.5 && this.hop < 0.1) { this.lewisEnterGarganta(); return; }
    }

    // ---- Events from 50 m ----
    if (this.bestRow < 50) return;
    const pace = Math.max(0.55, 1 - (this.bestRow - 50) / 300);
    if (!this.lewisEvent) {
      this.lewisWait -= dt;
      if (this.lewisWait <= 0) this.lewisStartEvent();
    }
    const ev = this.lewisEvent;
    if (ev) {
      ev.age += dt;
      this.lewisRunning = true;
      try { this.lewisRunEvent(ev); } finally { this.lewisRunning = false; }
      this.lewisAdoptSchoolFx();
      if (this.lewisEvent === ev && ev.age >= ev.end) {
        this.lewisEvent = null;
        this.lewisWait = (2.5 + Math.random() * 3.5) * pace;
      }
    }
  };

  p.lewisStartEvent = function () {
    const schoolReady = typeof this.runSchoolEvent === 'function' && typeof this.drawSchoolEvent === 'function';
    const types = Object.keys(EVENTS).filter((t) => t !== this.lewisLast && (schoolReady || EVENTS[t].src !== 'bram'));
    const type = pick(types);
    this.lewisLast = type;
    const x = clamp(Math.round(this.x), 0, 10), row = this.row;
    const scatter = (count, first) => {
      const tiles = first ? [{ x, r: row }] : [];
      while (tiles.length < count) {
        const t = { x: Math.floor(Math.random() * 11), r: row - 1 + Math.floor(Math.random() * 6) };
        if (t.x !== 5 && !tiles.some((o) => o.x === t.x && o.r === t.r)) tiles.push(t);
      }
      return tiles;
    };
    let ev;
    // Brams School events use exactly the fields bram-school.js expects.
    if (type === 'bags') ev = { column: x, hitAt: 1.6, end: 2.4 };
    else if (type === 'balls') ev = { row: row + (Math.random() < 0.5 ? 0 : 1), dir: Math.random() < 0.5 ? 1 : -1, hitAt: 1.8, end: 3.1 };
    else if (type === 'lamp') ev = { x, row, hitAt: 1.9, end: 2.9 };
    else if (type === 'chem') ev = { tiles: scatter(7, true), hitAt: 2.0, end: 3.0 };
    // Speelgoedfabriek and Creators World events.
    else if (type === 'grab') ev = { x, row, hitAt: 1.9, end: 2.9 };
    else if (type === 'carts') ev = { row: row + (Math.random() < 0.5 ? 0 : 1), dir: Math.random() < 0.5 ? 1 : -1, hitAt: 1.8, end: 3.2 };
    else if (type === 'boxes') ev = { tiles: scatter(7, true), hitAt: 2.0, end: 2.9 };
    else if (type === 'glitch') {
      let other = x;
      while (Math.abs(other - x) < 2) other = Math.floor(Math.random() * 11);
      ev = { cols: [x, other], hitAt: 1.7, end: 2.5 };
    } else if (type === 'paint') ev = { tiles: scatter(8, true), hitAt: 2.0, end: 3.0, colors: Array.from({ length: 8 }, () => pick(BLOCK_COLORS)[0]) };
    else if (type === 'rift') ev = { x, row: row + (Math.random() < 0.5 ? 0 : 1), hitAt: 2.0, end: 3.0 };
    else ev = { row: row + (Math.random() < 0.5 ? 0 : 1), dir: Math.random() < 0.5 ? 1 : -1, hitAt: 1.7, end: 2.9 };
    this.lewisEvent = { type, src: EVENTS[type].src, age: 0, ...ev };
    this.sfx(type === 'chem' || type === 'paint' ? 'land' : 'gift');
  };

  // bram-school.js spawns its particles in bramFx, which only Bram's own overlay draws.
  p.lewisAdoptSchoolFx = function () {
    if (!this.bramFx?.length) return;
    this.lewisFx.push(...this.bramFx);
    this.bramFx.length = 0;
  };

  p.lewisSweepX = function (ev, k, speed = 19, gap = 1.6) { return (ev.dir > 0 ? -4 : 14) + ev.dir * ((ev.age - ev.hitAt) * speed - k * gap); };

  p.lewisRunEvent = function (ev) {
    if (ev.src === 'bram') { this.runSchoolEvent(ev); return; }
    const safe = this.lewisGuard > 0;
    const strike = () => { if (!ev.hit) { ev.hit = true; this.shake = Math.max(this.shake, 0.3); this.sfx('boom'); return true; } return false; };
    if (ev.age < ev.hitAt) return;
    if (ev.type === 'grab' || ev.type === 'rift') {
      if (!strike()) return;
      this.lewisBurst(ev.x, ev.row, 10, ev.type === 'grab' ? ['#3f6fd8', '#8fb4ff', '#ffffff'] : ['#120f22', '#7a5cff', '#3ef0a1'], 34, 1.3);
      if (Math.abs(this.x - ev.x) <= 1.4 && Math.abs(this.row - ev.row) <= 1 && !safe) this.lose(DEATH[ev.type]);
    } else if (ev.type === 'boxes' || ev.type === 'paint') {
      if (!strike()) return;
      ev.tiles.forEach((t, i) => this.lewisBurst(t.x, t.r, 8, ev.type === 'paint' ? [ev.colors[i % ev.colors.length], '#ffffff'] : ['#e2406b', '#ffd166', '#ffffff'], 10, 0.9));
      if (ev.tiles.some((t) => t.r === this.row && Math.abs(t.x - this.x) < 0.65) && !safe) this.lose(DEATH[ev.type]);
    } else if (ev.type === 'glitch') {
      if (!strike()) return;
      for (const c of ev.cols) this.lewisBurst(c, this.row, 30, ['#ff3df2', '#3ef0ff', '#ffffff'], 18, 1.1);
      if (ev.cols.some((c) => Math.abs(this.x - c) < 0.65) && !safe) this.lose(DEATH.glitch);
    } else if (ev.type === 'carts') {
      if (!ev.hit) { ev.hit = true; this.sfx('boom'); }
      if (this.row === ev.row && !safe)
        for (let k = 0; k < 3; k++) if (Math.abs(this.lewisSweepX(ev, k, 17, 2.2) - this.x) < 0.7) { this.lose(DEATH.carts); break; }
    } else if (ev.type === 'eraser') {
      if (!ev.hit) { ev.hit = true; this.sfx('boom'); }
      if (this.row === ev.row && !safe && Math.abs(this.lewisSweepX(ev, 0, 16) - this.x) < 1.1) this.lose(DEATH.eraser);
    }
  };

  // ---------------------------------------------------------------- drawing

  p.character = function (x, row, z = 0, scale = 1) {
    if (!isLewis(this)) return original.character.call(this, x, row, z, scale);
    const c = this.ctx, tr = this.lewisTravel, rift = this.lewisRift;
    let s = scale, spin = 0, alpha = 1;
    if (tr) {
      const k = tr.age < tr.swapAt ? tr.age / tr.swapAt : 1 - (tr.age - tr.swapAt) / (tr.dur - tr.swapAt);
      s = scale * Math.max(0.05, 1 - k);
      spin = this.reducedMotion ? 0 : k * 4;
    }
    if (rift) alpha = Math.min(1, 0.25 + rift.age / rift.dur);
    const at = this.project(x, row, z);
    const shadow = this.project(x, row, 0);
    c.save(); c.globalAlpha *= alpha;
    c.fillStyle = '#1d1b3830'; c.beginPath(); c.ellipse(shadow.x, shadow.y + 3, 17 * s, 7 * s, 0, 0, Math.PI * 2); c.fill();
    c.translate(at.x, at.y); c.scale(s, s); c.rotate(spin);
    const step = this.hop > 0 && !this.reducedMotion ? Math.sin((this.hop / 0.18) * Math.PI) * 3 : 0;
    // Legs and sneakers
    c.fillStyle = '#1d1b38'; c.fillRect(-12, -9 - step, 9, 12); c.fillRect(4, -9 + step, 9, 12);
    c.fillStyle = '#f3f1ff'; c.fillRect(-13, 0 - step, 11, 3); c.fillRect(3, 0 + step, 11, 3);
    // Hoodie with neon trim
    c.fillStyle = '#2b2d42'; c.fillRect(-15, -33, 30, 26);
    c.fillStyle = '#3ef0a1'; c.fillRect(-15, -33, 30, 3); c.fillRect(-4, -26, 8, 8);
    c.fillStyle = '#2b2d42'; c.fillRect(-22, -31, 8, 20); c.fillRect(14, -31, 8, 18);
    // Glowing stylus
    c.strokeStyle = '#f3f1ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(19, -14); c.lineTo(27, -30); c.stroke();
    const glow = this.reducedMotion ? 1 : 0.7 + Math.sin(this.time * 6) * 0.3;
    c.fillStyle = `rgba(62,240,161,${glow})`; c.beginPath(); c.arc(28, -32, 3.5, 0, Math.PI * 2); c.fill();
    // Head, hair and headphones
    c.fillStyle = '#e9bc91'; c.fillRect(-13, -55, 26, 24);
    c.fillStyle = '#241a17'; c.fillRect(-14, -60, 28, 9); c.fillRect(6, -52, 8, 4);
    c.fillStyle = '#ff5d8f'; c.fillRect(-16, -62, 32, 3); c.fillRect(-18, -50, 6, 11); c.fillRect(12, -50, 6, 11);
    c.fillStyle = '#1d1b38';
    const blink = !this.reducedMotion && mod(this.time, 3.1) < 0.12;
    if (blink) { c.fillRect(-6, -45, 4, 1); c.fillRect(4, -45, 4, 1); } else { c.fillRect(-6, -46, 3, 3); c.fillRect(5, -46, 3, 3); }
    c.fillStyle = '#925d43'; c.fillRect(-3, -38, 7, 2);
    c.restore();
    if (this.lewisGuard > 0 && !tr) {
      const top = this.project(x, row, z + 30);
      c.save(); c.globalAlpha = 0.35 + (this.reducedMotion ? 0 : Math.sin(this.time * 10) * 0.12);
      c.strokeStyle = '#3ef0a1'; c.lineWidth = 2.5; c.setLineDash([6, 5]);
      c.beginPath(); c.ellipse(top.x, top.y, 32, 40, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
  };

  // A vertical garganta tear standing on a tile (used for the map garganta and Lewis' own rifts).
  p.lewisDrawTear = function (x, row, open, label) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const base = this.project(x, row, 0);
    const h = 110 * open, w = 26 * open;
    if (h < 2) return;
    c.save();
    c.globalAlpha = 0.35 * open; c.fillStyle = '#7a5cff';
    c.beginPath(); c.ellipse(base.x, base.y, 46 * open, 16 * open, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10, y = base.y - k * h, jag = (i % 2 ? 1 : -1) * 4 * open + Math.sin(t * 7 + i) * 2;
      pts.push([base.x + Math.sin(k * Math.PI) * w + jag, y]);
    }
    for (let i = 10; i >= 0; i--) {
      const k = i / 10, y = base.y - k * h, jag = (i % 2 ? -1 : 1) * 4 * open + Math.cos(t * 6 + i) * 2;
      pts.push([base.x - Math.sin(k * Math.PI) * w + jag, y]);
    }
    c.shadowColor = '#3ef0a1'; c.shadowBlur = 18;
    c.fillStyle = '#0b0916'; c.strokeStyle = '#3ef0a1'; c.lineWidth = 3;
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill(); c.stroke();
    c.shadowBlur = 0;
    // Swirling stars inside the garganta
    for (let i = 0; i < 7; i++) {
      const k = mod(t * 0.4 + i / 7, 1), y = base.y - 10 - k * (h - 20), sx = Math.sin(t * 2 + i * 1.7) * w * 0.45 * Math.sin(k * Math.PI);
      c.fillStyle = i % 2 ? '#3ef0a1' : '#c8b8ff'; c.fillRect(base.x + sx - 1.5, y - 1.5, 3, 3);
    }
    if (label) {
      c.font = 'bold 12px sans-serif'; c.textAlign = 'center';
      const lw = c.measureText(label).width + 16;
      c.fillStyle = '#0b0916dd'; c.fillRect(base.x - lw / 2, base.y - h - 30, lw, 20);
      c.fillStyle = '#3ef0a1'; c.fillText(label, base.x, base.y - h - 16);
    }
    c.restore();
  };

  // Floor of Creators World — called from the engine's row loop (between floor strip and obstacles).
  p.drawCreatorsRow = function (row, kind) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    for (let x = -5; x < 17; x++) {
      let top;
      const edge = x < -1.5 || x > 11.5;
      if (kind === 'water') top = edge ? '#2a6f93' : mod(x + row, 2) ? '#3aa6cf' : '#46b4dc';
      else if (kind === 'road') top = edge ? '#2a2c48' : mod(x, 2) ? '#353859' : '#3b3f63';
      else top = edge ? (mod(x + row, 2) ? '#b9bfe6' : '#c3c8ec') : (mod(x + row, 2) ? '#dfe3fb' : '#e9ecfd');
      this.cube(x, row, 0.98, 0.98, 0.5, top, top, top, 10);
    }
    if (kind === 'grass') {
      // Blueprint grid lines of the level editor
      c.save(); c.globalAlpha = 0.35; c.strokeStyle = '#8f97d8'; c.lineWidth = 1;
      const a = this.project(-1.5, row - 0.5, 11), b = this.project(11.5, row - 0.5, 11);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.restore();
      if (mod(row, 9) === 4) {
        // Colour swatch strip on the edge of the canvas
        BLOCK_COLORS.forEach((col, i) => this.cube(-1.4 + (i % 2) * 0.4, row - 0.3 + i * 0.15, 0.3, 0.12, 1, col[0], col[0], col[0], 11));
      }
    } else if (kind === 'road') {
      // Neon guide line and moving dashes
      for (let x = 0; x <= 10; x++) this.cube(x, row + 0.3, 0.95, 0.02, 0.2, '#3ef0a1aa', '#3ef0a1aa', '#3ef0a1aa', 11);
      const dir = row % 2 === 0 ? 1 : -1;
      c.save(); c.globalAlpha = 0.5; c.fillStyle = '#c8b8ff';
      for (let i = 0; i < 6; i++) {
        const px = mod(i * 2.2 + t * dir * 1.4, 13.2) - 1.5, at = this.project(px, row - 0.15, 11);
        c.fillRect(at.x - 6, at.y - 1, 12, 2);
      }
      c.restore();
    } else {
      // Code stream: scrolling glyphs on the water
      c.save(); c.globalAlpha = 0.55; c.fillStyle = '#e8fbff'; c.font = 'bold 10px monospace'; c.textAlign = 'center';
      const glyphs = ['{ }', '</>', '01', '=>', '#', '[]'];
      for (let i = 0; i < 7; i++) {
        const px = mod(i * 1.9 + t * 0.6 * (row % 2 ? 1 : -1) + row, 13.3) - 1.5, at = this.project(px, row + (i % 2 ? 0.2 : -0.2), 11);
        c.fillText(glyphs[(i + row) % glyphs.length], at.x, at.y);
      }
      c.restore();
    }
    const g = this.lewisGarg;
    if (g && g.r === row) {
      const open = g.open ? Math.min(1, g.age / 0.6) : Math.max(0, 1 - g.closing / 0.6);
      const left = Math.max(0, Math.ceil(g.life - g.age));
      this.lewisDrawTear(g.x, row, open, g.open ? `GARGANTA · ??? · ${left}s` : '');
    }
  };

  p.decoration = function (x, row) {
    if (!inHome(this)) return original.decoration.call(this, x, row);
    const c = this.ctx, v = Math.floor(hash(row * 9.1 + x * 4.7) * 4);
    if (v === 0) {
      // Voxel tree
      this.cube(x, row, 0.24, 0.24, 26, '#9b6b43', '#6e4a2d', '#835a38', 10);
      this.cube(x, row, 0.82, 0.82, 26, '#3ef0a1', '#22a56c', '#2fc785', 34);
      this.cube(x, row, 0.5, 0.5, 16, '#7cf7c1', '#3ccf8e', '#5ae3a8', 60);
      return;
    }
    if (v === 1) {
      // Giant pencil standing on its end
      this.cube(x, row, 0.36, 0.36, 50, '#ffd166', '#c9a24a', '#e6b955', 10);
      this.cube(x, row, 0.38, 0.38, 8, '#ff9ec4', '#d97aa0', '#ec8db2', 60);
      const tip = this.project(x, row, 10);
      c.fillStyle = '#e7c9a0'; c.beginPath(); c.moveTo(tip.x - 9, tip.y - 2); c.lineTo(tip.x + 9, tip.y - 2); c.lineTo(tip.x, tip.y + 10); c.fill();
      return;
    }
    if (v === 2) {
      // Monitor showing code
      this.cube(x, row, 0.2, 0.2, 18, '#4a4e72', '#2f3250', '#3d4061', 10);
      this.cube(x, row, 0.86, 0.22, 40, '#3b3f63', '#23263f', '#2f3352', 28);
      const at = this.project(x - 0.12, row - 0.12, 50);
      c.fillStyle = '#0f1226'; c.fillRect(at.x - 15, at.y - 14, 30, 24);
      const blink = !this.reducedMotion && mod(this.time * 2 + x, 2) < 1;
      for (let j = 0; j < 4; j++) { c.fillStyle = ['#3ef0a1', '#ff5d8f', '#4cc9f0', '#ffd166'][j]; c.fillRect(at.x - 12 + (j % 2) * 4, at.y - 11 + j * 5, 12 + ((row + j) % 3) * 4, 2); }
      if (blink) { c.fillStyle = '#ffffff'; c.fillRect(at.x + 8, at.y + 4, 4, 2); }
      return;
    }
    // Stack of build blocks with studs
    const col = BLOCK_COLORS[Math.floor(hash(row * 2.3 + x) * BLOCK_COLORS.length)];
    const col2 = BLOCK_COLORS[Math.floor(hash(row * 5.9 + x * 1.3) * BLOCK_COLORS.length)];
    this.cube(x, row, 0.8, 0.8, 26, col[0], col[1], col[2], 10);
    this.cube(x + 0.06, row, 0.6, 0.6, 22, col2[0], col2[1], col2[2], 36);
    for (const dx of [-0.13, 0.13]) this.cube(x + 0.06 + dx, row, 0.16, 0.16, 5, col2[0], col2[1], col2[2], 58);
  };

  p.obstacle = function (x, row, len, water, index) {
    if (!inHome(this)) return original.obstacle.call(this, x, row, len, water, index);
    if (water) {
      // Floating pixel platform on the code stream
      this.cube(x, row, len, 0.7, 7, '#c8b8ff', '#8461c4', '#9b74e0', 10);
      for (let i = 0; i < Math.floor(len); i++) this.cube(x - len / 2 + 0.5 + i, row, 0.5, 0.4, 2, '#e6dcff', '#b9a6f0', '#cdbdf8', 17);
      return;
    }
    const col = BLOCK_COLORS[mod(row * 7 + index, BLOCK_COLORS.length)];
    if (mod(row + index, 3) === 0) {
      // Cursor drone: a huge mouse pointer hovering over the lane
      this.cube(x, row, len * 0.8, 0.5, 4, '#2a2c48', '#1d1f36', '#24263f', 10);
      const at = this.project(x, row, 30 + (this.reducedMotion ? 0 : Math.sin(this.time * 5 + index) * 4));
      const c = this.ctx; c.save(); c.translate(at.x, at.y);
      c.fillStyle = '#ffffff'; c.strokeStyle = '#1d1b38'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-10, -22); c.lineTo(-10, 12); c.lineTo(-2, 4); c.lineTo(4, 16); c.lineTo(9, 13); c.lineTo(3, 2); c.lineTo(13, 2); c.closePath(); c.fill(); c.stroke();
      c.restore();
      return;
    }
    // Rolling build block with studs
    this.cube(x, row, len, 0.74, 30, col[0], col[1], col[2], 10);
    for (let i = 0; i < 3; i++) this.cube(x - len / 3 + (i * len) / 3, row, 0.22, 0.22, 6, col[0], col[1], col[2], 40);
  };

  // ---------------------------------------------------------------- overlay

  const panel = (ctx, x, y, w, h, fill) => {
    ctx.fillStyle = fill; ctx.beginPath();
    const r = Math.min(10, h / 2);
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  };

  p.lewisDrawEvent = function (ev) {
    if (ev.src === 'bram') { this.drawSchoolEvent(ev); return; }
    const ctx = this.ctx, rm = this.reducedMotion, a = ev.age;
    const warn = a < ev.hitAt, pulse = rm ? 0.3 : 0.22 + Math.sin(a * 10) * 0.1;
    const mark = (x, r, color) => { ctx.save(); ctx.globalAlpha = warn ? pulse : 0.15; this.cube(x, r, 0.94, 0.94, 1, color, color, color, 11); ctx.restore(); };
    ctx.save(); ctx.textAlign = 'center';
    if (ev.type === 'grab') {
      for (let dx = -1; dx <= 1; dx++) for (let dr = -1; dr <= 1; dr++) mark(ev.x + dx, ev.row + dr, '#3f6fd8');
      const fall = warn ? clamp((a - 1.1) / (ev.hitAt - 1.1), 0, 1) : 1;
      const rise = warn ? 0 : clamp((a - ev.hitAt - 0.3) / 0.6, 0, 1);
      const z = 12 + (rm ? 0 : (1 - fall * fall) * 260 + rise * 260);
      const top = this.project(ev.x, ev.row, 620), hand = this.project(ev.x, ev.row, z + 30);
      ctx.strokeStyle = '#2f55b0'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(hand.x, hand.y - 20); ctx.stroke();
      ctx.fillStyle = '#3f6fd8'; ctx.beginPath(); ctx.ellipse(hand.x, hand.y, 30, 22, 0, 0, Math.PI * 2); ctx.fill();
      const curl = warn ? 0 : 6;
      for (let f = 0; f < 4; f++) { ctx.fillStyle = '#4f7fe8'; ctx.fillRect(hand.x - 26 + f * 14, hand.y + 10 - curl, 10, 22 - curl); }
      ctx.fillStyle = '#8fb4ff'; ctx.beginPath(); ctx.arc(hand.x - 8, hand.y - 6, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (ev.type === 'rift') {
      for (let dx = -1; dx <= 1; dx++) for (let dr = -1; dr <= 1; dr++) mark(ev.x + dx, ev.row + dr, '#7a5cff');
      const open = warn ? clamp(a / ev.hitAt, 0, 1) * 0.7 : Math.max(0, 1 - (a - ev.hitAt) / (ev.end - ev.hitAt));
      const at = this.project(ev.x, ev.row, 11);
      ctx.save(); ctx.fillStyle = '#0b0916'; ctx.strokeStyle = '#3ef0a1'; ctx.lineWidth = 3; ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 16;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const ang = (i / 16) * Math.PI * 2, rr = (i % 2 ? 0.75 : 1) * (warn ? 1 : 1.25);
        const px = at.x + Math.cos(ang) * 62 * open * rr, py = at.y + Math.sin(ang) * 26 * open * rr;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      if (!warn && a < ev.hitAt + 0.35) this.lewisDrawTear(ev.x, ev.row, 1 - (a - ev.hitAt) / 0.35, '');
    }
    if (ev.type === 'boxes' || ev.type === 'paint') {
      ev.tiles.forEach((t, i) => {
        const color = ev.type === 'paint' ? ev.colors[i % ev.colors.length] : '#e2406b';
        mark(t.x, t.r, color);
        const fall = clamp((a - 1.0) / (ev.hitAt - 1.0), 0, 1);
        if (warn && a >= 1.0) {
          const z = 12 + (rm ? 0 : (1 - fall * fall) * 240);
          if (ev.type === 'boxes') {
            this.cube(t.x, t.r, 0.5, 0.5, 20, '#ff6b9a', '#b8335f', '#d9457a', z);
            this.cube(t.x, t.r, 0.1, 0.52, 21, '#ffd166', '#c9a24a', '#e6b955', z);
          } else {
            const at = this.project(t.x, t.r, z + 10);
            ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(at.x, at.y, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
          }
        } else if (!warn) {
          const k = clamp((a - ev.hitAt) / (ev.end - ev.hitAt), 0, 1), at = this.project(t.x, t.r, 11);
          ctx.globalAlpha = Math.max(0, 0.85 * (1 - k));
          if (ev.type === 'paint') { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(at.x, at.y, 22 + k * 8, 10 + k * 3, 0, 0, Math.PI * 2); ctx.fill(); }
          else this.cube(t.x, t.r, 0.5, 0.5, 20, '#ff6b9a', '#b8335f', '#d9457a', 12);
          ctx.globalAlpha = 1;
        }
      });
    }
    if (ev.type === 'glitch') {
      for (const col of ev.cols) for (let r = Math.floor(this.camera) - 4; r < this.camera + 14; r++) {
        mark(col, r, mod(r, 2) ? '#ff3df2' : '#3ef0ff');
        if (warn && !rm && Math.random() < 0.15) {
          const at = this.project(col + (Math.random() - 0.5) * 0.8, r, 12 + Math.random() * 30);
          ctx.fillStyle = Math.random() < 0.5 ? '#ff3df2' : '#3ef0ff'; ctx.fillRect(at.x - 4, at.y - 4, 8, 8);
        }
      }
      if (!warn) {
        const k = clamp((a - ev.hitAt) / (ev.end - ev.hitAt), 0, 1);
        for (const col of ev.cols) {
          const low = this.project(col, this.camera - 4, 0), high = this.project(col, this.camera + 14, 0);
          ctx.globalAlpha = 0.7 * (1 - k); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 26 * (1 - k) + 4;
          ctx.beginPath(); ctx.moveTo(low.x, low.y); ctx.lineTo(high.x, high.y); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (ev.type === 'carts' || ev.type === 'eraser') {
      for (let x = -1; x <= 11; x++) {
        mark(x, ev.row, ev.type === 'carts' ? '#e2406b' : '#ff9ec4');
        if (warn && x % 2 === 0) {
          const at = this.project(x, ev.row, 12), dx = ev.dir * 7;
          ctx.strokeStyle = '#7a1f3d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(at.x - dx, at.y - 3); ctx.lineTo(at.x + dx, at.y + 3); ctx.lineTo(at.x + dx - ev.dir * 5, at.y - 3); ctx.stroke();
        }
      }
      if (!warn && ev.type === 'carts') {
        for (let k = 0; k < 3; k++) {
          const bx = this.lewisSweepX(ev, k, 17, 2.2);
          this.cube(bx, ev.row, 1.2, 0.7, 18, ['#e2406b', '#3f6fd8', '#ffd166'][k], '#4a2340', '#5a2f50', 16);
          for (const wx of [-0.4, 0.4]) { const w = this.project(bx + wx, ev.row + 0.35, 14); ctx.fillStyle = '#1b1526'; ctx.beginPath(); ctx.arc(w.x, w.y, 5, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      if (!warn && ev.type === 'eraser') {
        const ex = this.lewisSweepX(ev, 0, 16);
        this.cube(ex, ev.row, 1.8, 0.9, 34, '#ffb3cf', '#d97aa0', '#ec8db2', 11);
        this.cube(ex - ev.dir * 0.55, ev.row, 0.7, 0.92, 35, '#4cc9f0', '#3497b8', '#3fb0d6', 11);
        if (!rm) for (let i = 0; i < 2; i++) this.lewisBurst(ex - ev.dir * 1.1, ev.row, 14, ['#ffd1e3', '#ffffff'], 1, 0.4);
      }
    }
    ctx.restore();
  };

  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!isLewis(this)) return;
    const ctx = this.ctx, ev = this.lewisEvent, home = inHome(this);
    ctx.save(); ctx.textAlign = 'center';

    if (home && ev) { this.lewisDrawEvent(ev); this.lewisAdoptSchoolFx(); }

    // Lewis' own garganta (Q): a tear behind him and one where he came out.
    const rift = this.lewisRift;
    if (rift) {
      const k = rift.age / rift.dur, open = k < 0.3 ? k / 0.3 : Math.max(0, 1 - (k - 0.3) / 0.7);
      this.lewisDrawTear(rift.fromX, rift.from, open * 0.6, '');
      this.lewisDrawTear(rift.x, rift.to, open * 0.6, '');
    }

    // Particles
    for (const f of this.lewisFx || []) {
      const at = this.project(f.x, f.r, f.z);
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life); ctx.fillStyle = f.color; ctx.fillRect(at.x - f.size / 2, at.y - f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;

    // Garganta travel: the screen is swallowed by the dark of the garganta and opens on the new map.
    const tr = this.lewisTravel;
    if (tr) {
      const k = tr.age < tr.swapAt ? tr.age / tr.swapAt : 1 - (tr.age - tr.swapAt) / (tr.dur - tr.swapAt);
      ctx.save(); ctx.globalAlpha = clamp(k * 1.1, 0, 0.95); ctx.fillStyle = '#0b0916'; ctx.fillRect(-200, -200, 1400, 1010);
      ctx.globalAlpha = clamp(k * 1.4, 0, 1); ctx.strokeStyle = '#3ef0a1'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.ellipse(500, 300, 60 + i * 70 * k, 24 + i * 30 * k, (this.reducedMotion ? 0 : this.time * 1.5) + i * 0.4, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#f3f1ff'; ctx.font = 'bold 22px sans-serif';
      ctx.fillText(tr.swapped ? `Welkom in ${tr.target.world}!` : 'Lewis reist door de garganta…', 500, 470);
      ctx.restore();
    }

    if (home) {
      // Header banner
      ctx.font = 'bold 16px sans-serif';
      const g = this.lewisGarg, next = Math.max(100, (Math.floor(this.bestRow / 100) + 1) * 100);
      const header = this.lewisTravel ? 'GARGANTA · op weg naar een willekeurige map…'
        : g && g.open ? `GARGANTA OPEN · stap erin of druk op Q · nog ${Math.max(0, Math.ceil(g.life - g.age))} s`
        : this.bestRow < 50 ? 'CREATORS WORLD · Events vanaf 50 m · Garganta-kans vanaf 100 m'
        : `CREATORS WORLD · Blijf alert! · Volgende garganta-kans (50%) bij ${next} m`;
      const hw = Math.max(460, ctx.measureText(header).width + 40);
      panel(ctx, 500 - hw / 2, 12, hw, 36, '#2a2550'); ctx.fillStyle = '#e8fff5';
      ctx.fillText(header, 500, 36);

      if (ev && EVENTS[ev.type]) {
        const urgent = ev.age < ev.hitAt;
        const s = urgent && !this.reducedMotion ? 1 + Math.sin(ev.age * 12) * 0.03 : 1;
        const info = EVENTS[ev.type], text = `${SOURCE[info.src]} · ${info.text}` + (urgent ? `  ${(ev.hitAt - ev.age).toFixed(1)}s` : '');
        ctx.save(); ctx.translate(500, 89); ctx.scale(s, s); ctx.font = 'bold 15px sans-serif';
        const w = Math.max(580, ctx.measureText(text).width + 40);
        panel(ctx, -w / 2, -23, w, 46, urgent ? '#8f2f4f' : SOURCE_COLOR[info.src]);
        ctx.fillStyle = '#fff0f6'; ctx.fillText(text, 0, 6);
        ctx.restore();
      }
    } else if (!tr) {
      // Small badge while Lewis visits another character's map.
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
      const text = `LEWIS · via garganta in ${this.world.world}`;
      const w = ctx.measureText(text).width + 24;
      panel(ctx, 16, 560, w, 30, '#2a2550e6'); ctx.fillStyle = '#3ef0a1'; ctx.fillText(text, 28, 580);
      ctx.textAlign = 'center';
    }

    // Skill / garganta pop-up text
    if (this.lewisPop) {
      const pp = this.lewisPop, k = pp.age / 1.6;
      const s = this.reducedMotion ? 1 : k < 0.12 ? 0.6 + (k / 0.12) * 0.6 : 1.2 - Math.min(0.2, k - 0.12);
      ctx.save(); ctx.translate(500, 250); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.65) / 0.35);
      ctx.font = 'bold 50px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1d1b38'; ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color; ctx.fillText(pp.text, 0, 0);
      ctx.font = 'bold 18px sans-serif'; ctx.lineWidth = 5; ctx.strokeText(pp.sub, 0, 30); ctx.fillStyle = '#f3f1ff'; ctx.fillText(pp.sub, 0, 30);
      ctx.restore();
    }
    ctx.restore();
  };
}

// Original upbeat chiptune loop for Creators World (square lead, triangle bass, soft arpeggio).
// Uses the game's existing AudioContext and sound preference; cleanup silences all voices.
export function startCreatorsMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.045;
  master.connect(context.destination);
  const voices = new Set();
  const melody = [72, null, 76, 79, 81, 79, 76, null, 74, 77, 81, 77, 76, 72, 74, null,
    72, null, 76, 79, 84, 83, 81, 79, 77, 76, 74, 76, 72, null, null, null];
  const roots = [48, 45, 41, 43];
  let step = 0, next = context.currentTime + 0.04;
  const note = (pitch, when, duration, volume, type) => {
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain); gain.connect(master); voices.add(oscillator);
    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(when); oscillator.stop(when + duration + 0.02);
  };
  const schedule = () => {
    while (next < context.currentTime + 0.18) {
      const pitch = melody[step % melody.length];
      if (pitch !== null) note(pitch, next, 0.18, 0.28, 'square');
      const root = roots[Math.floor(step / 8) % roots.length];
      if (step % 4 === 0) note(root, next, 0.4, 0.55, 'triangle');
      if (step % 2 === 1) note(root + 24 + [0, 4, 7, 12][(step >> 1) % 4], next, 0.1, 0.12, 'sine');
      step++; next += 0.16;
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
