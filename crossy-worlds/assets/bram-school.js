/* Bram's school world: the inside of a school building. Extends the supplied Crossy Worlds engine.
 * Skills:  Q = Pauzebel (freezes every rolling desk and school event for 3 s)
 *          E = Skateboard (zooms Bram 3 rows forward, untouchable while riding)
 * From 50 m: deadly school events (one at a time) + harmless distracting scenes (one at a time).
 * NPCs: students, teachers and the janitor stand in the hallway (they block a tile like lockers do)
 * and talk to Bram when he is close; classmates sit in the classrooms behind the glass wall.
 * School zones: every 100 m Bram walks into a new part of the school (Gang → Kantine → Gymzaal →
 * Bibliotheek → …), each with its own floor, side rooms and wall decoration.
 * Gouden sterren: stickers lie on the hallway floor. Each one shortens both cooldowns by 2 s and
 * every 5th star recharges both skills completely ("STERRENBONUS"). */
export const bramArt = `<ellipse cx="76" cy="128" rx="38" ry="7" fill="#263e43" opacity=".16"/><rect x="40" y="118" width="72" height="7" rx="3.5" fill="#d9573f"/><circle cx="52" cy="128" r="4.5" fill="#263e43"/><circle cx="100" cy="128" r="4.5" fill="#263e43"/><path d="M49 78h54v39H49z" fill="#365f68"/><path d="M47 83H35v30h14m56-30h12v30h-14" fill="#d3a567"/><path d="M55 104h17v14H52m29-14h17l3 14H81" fill="#263e43"/><rect x="86" y="83" width="27" height="29" rx="5" fill="#c89648"/><circle cx="76" cy="53" r="26" fill="#e9bc91"/><path d="M49 54V38q5-27 42-13l14 18-13-6-6 6-12-8-18 12v11z" fill="#644132"/><circle cx="66" cy="55" r="2.5" fill="#263e43"/><circle cx="86" cy="55" r="2.5" fill="#263e43"/><path d="M69 67q7 6 14 0" fill="none" stroke="#925d43" stroke-width="2"/><path d="M58 83l18 10 18-10" fill="none" stroke="#f4dfb0" stroke-width="4"/>`;

const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const DEADLY = ['bags', 'balls', 'lamp', 'chem'];
const SCENES = ['bell', 'papers', 'blackout', 'planes', 'firedrill', 'photo', 'party', 'intercom', 'foodfight'];
const SCENE_TIME = { bell: 3.2, papers: 3.4, blackout: 4.6, planes: 3.8, firedrill: 4.2, photo: 3.4, party: 3.8, intercom: 3.8, foodfight: 3.8 };
const SCENE_TEXT = {
  bell: 'TRRRING! De schoolbel gaat — blijf op je route letten!',
  papers: 'Losse proefwerken waaien door de gang!',
  blackout: 'Stroomstoring! Alleen je zaklamp brandt nog…',
  planes: 'Papieren vliegtuigjes uit 2B!',
  firedrill: 'BRANDOEFENING! Blijf rustig doorlopen.',
  photo: 'Schoolfoto! Iedereen lachen…',
  party: 'Juf Anja is jarig! Hieperdepiep!',
  intercom: '',
  foodfight: 'VOEDSELGEVECHT! Appels en boterhammen vliegen door de school!',
};

// Every 100 m Bram enters a new part of the school.
const ZONES = [
  { name: 'DE GANG', hall: ['#d8d4c5', '#e7e2d5'], lane: ['#b39370', '#c1a17d'], room: ['#c59a6a', '#cfa676'], side: ['#a7a08c', '#b3ac97'] },
  { name: 'DE KANTINE', hall: ['#e9e4dc', '#c9574c'], lane: ['#9aa7ad', '#aab6bb'], room: ['#e2d3b5', '#d6c5a4'], side: ['#b8b2a6', '#c4bdb0'] },
  { name: 'DE GYMZAAL', hall: ['#d9a866', '#e2b574'], lane: ['#c48d4e', '#cf9858'], room: ['#3f7fb5', '#4a8ac0'], side: ['#9a8a74', '#a8977f'] },
  { name: 'DE BIBLIOTHEEK', hall: ['#6f8f7a', '#7d9c87'], lane: ['#8a6a4f', '#977658'], room: ['#5c4a6e', '#67547a'], side: ['#5e7466', '#687f70'] },
];
const zoneOf = (row) => mod(Math.floor(row / 100), ZONES.length);
const ANNOUNCEMENTS = [
  'Omroep: Wie zijn gymschoen kwijt is, kan hem ophalen bij de conciërge.',
  'Omroep: De frikandellen in de kantine zijn op. Excuses!',
  'Omroep: Bram, meld je na dit uur bij meneer De Vries.',
  'Omroep: Het 3e uur valt uit. Nee, grapje. Doorlopen!',
];
const DEATH = {
  bags: 'Een stapel schooltassen viel op Bram! Ontwijk de gemarkeerde kolom, skate weg of druk op de pauzebel.',
  balls: 'Een gymbal knalde tegen Bram aan! Verlaat de gemarkeerde rij voordat de ballen komen.',
  lamp: 'De plafondlamp viel precies op Bram! Stap uit het gele vak.',
  chem: 'BOEM! Een scheikunde-experiment ontplofte onder Bram. Blijf van de borrelende tegels af.',
  desk: 'Bots! Bram werd geschept door een rollend bureau.',
  idle: 'De conciërge vond dat Bram te lang treuzelde en bracht hem naar de directeur!',
};
const EVENT_TEXT = {
  bags: 'PAS OP: schooltassen vallen! Verlaat de gemarkeerde kolom.',
  balls: 'GYMBALLEN! Ga uit de gemarkeerde rij!',
  lamp: 'De plafondlamp hangt los! Stap uit het gele vak!',
  chem: 'Scheikundelokaal lekt! Vermijd de borrelende tegels!',
};

const NPCS = [
  { kind: 'student', name: 'Sanne', shirt: '#d0644f', pants: '#2f4858', hair: '#3b2a20', skin: '#f1c7a1', bag: '#4f7fa8', ponytail: true,
    lines: ['Hoi Bram!', 'Heb jij wiskunde al af?', 'Pas op voor de bureaus!', 'Zie je in de pauze!'] },
  { kind: 'student', name: 'Daan', shirt: '#6f9c5c', pants: '#3a3f55', hair: '#d9a441', skin: '#e9bc91', bag: '#b8533f',
    lines: ['Yo Bram!', 'Kom je straks voetballen?', 'Ik ben mijn pasje kwijt…', 'Die toets was pittig!'] },
  { kind: 'student', name: 'Noor', shirt: '#8d6bb0', pants: '#2c3e50', hair: '#1f1a17', skin: '#a8724f', bag: '#e0b04a', ponytail: true,
    lines: ['Bram! Lenen je pen?', 'Snel, de bel gaat zo!', 'Leuke skateboard!'] },
  { kind: 'teacher', name: 'Meneer De Vries', shirt: '#7b5a44', pants: '#3b3b44', hair: '#8f8a84', skin: '#efc6a2',
    lines: ['Niet rennen in de gang!', 'Bram, huiswerk ingeleverd?', 'Goedemorgen Bram.', 'Skateboard mag niet binnen!'] },
  { kind: 'teacher', name: 'Juf Anja', shirt: '#c24b6b', pants: '#30364a', hair: '#a5512f', skin: '#f2cfae', ponytail: true,
    lines: ['Hallo Bram!', 'Vergeet je boeken niet!', 'Straks taart in lokaal 104!'] },
  { kind: 'janitor', name: 'Conciërge Henk', shirt: '#3f6f9c', pants: '#2f5379', hair: '#5a4636', skin: '#e2b48d',
    lines: ['Vloer is nat, jongen!', 'Kijk uit waar je loopt.', 'Wie heeft hier kauwgom geplakt?!'] },
];

export function installBram(Engine) {
  const p = Engine.prototype;
  const original = {};
  for (const name of ['reset', 'activate', 'update', 'character', 'decoration', 'obstacle', 'drawOverlay', 'special', 'hazards', 'tree', 'move', 'lose'])
    original[name] = p[name];

  const isBram = (game) => game.world?.id === 'bram';

  p.reset = function () {
    const result = original.reset.call(this);
    this.schoolEvent = null;
    this.schoolScene = null;
    this.schoolWait = 2 + Math.random() * 3;
    this.sceneWait = 1 + Math.random() * 3;
    this.lastEvent = this.lastScene = null;
    this.bramFreeze = 0;
    this.bramDash = null;
    this.bramGuard = 0;
    this.bramPop = null;
    this.bramFx = [];
    this.bramBubbles = [];
    this.hazardClock = this.time;
    this.bramStars = new Set();
    this.bramStarCount = 0;
    this.bramZone = 0;
    // Translate engine-wide (English) game-over messages into school-themed Dutch ones.
    if (this.events && !this.events.__bramWrapped) {
      const end = this.events.end, game = this;
      this.events.end = (message) => end(isBram(game) && /eagle/i.test(message || '') ? DEATH.idle : message);
      this.events.__bramWrapped = true;
    }
    return result;
  };

  p.special = function (row) { return isBram(this) ? false : original.special.call(this, row); };

  // Rolling desks follow their own clock so the Pauzebel can freeze them in place.
  p.hazards = function (row) {
    if (!isBram(this) || this.hazardClock === undefined) return original.hazards.call(this, row);
    const real = this.time;
    this.time = this.hazardClock;
    try { return original.hazards.call(this, row); } finally { this.time = real; }
  };

  p.npcAt = function (row, x) {
    if (row < 3 || x === 5 || x < 0 || x > 10 || this.kind(row) !== 'grass') return null;
    if (original.tree.call(this, row, x)) return null;
    return hash(row * 17.17 + x * 5.3 + 2.1) > 0.93 ? NPCS[Math.floor(hash(row * 3.7 + x * 11.3) * NPCS.length)] : null;
  };
  p.tree = function (row, x) {
    const blocked = original.tree.call(this, row, x);
    return isBram(this) ? blocked || !!this.npcAt(row, x) : blocked;
  };

  // Golden star stickers on free hallway tiles (never on a locker, plant or NPC).
  p.bramStarAt = function (row, x) {
    if (row < 4 || x < 0 || x > 10 || this.kind(row) !== 'grass') return false;
    if (hash(row * 31.7 + x * 7.3 + 9.1) < 0.955) return false;
    if (this.tree(row, x)) return false;
    return !this.bramStars?.has(row * 100 + x);
  };

  p.bramCollectStar = function () {
    const x = Math.round(this.x);
    if (!this.bramStarAt(this.row, x)) return;
    this.bramStars.add(this.row * 100 + x);
    this.bramStarCount++;
    const bonus = this.bramStarCount % 5 === 0;
    this.flightCooldown = bonus ? 0 : Math.max(0, (this.flightCooldown || 0) - 2);
    this.shieldCooldown = bonus ? 0 : Math.max(0, (this.shieldCooldown || 0) - 2);
    this.events.skills?.(Math.ceil(this.flightCooldown), Math.ceil(this.shieldCooldown));
    this.burstFx(x, this.row, 20, ['#ffd84a', '#fff3a8', '#ffffff'], bonus ? 34 : 14, bonus ? 2 : 1);
    this.sfx(bonus ? 'powerup' : 'gift');
    this.bramPop = bonus
      ? { text: 'STERRENBONUS!', sub: 'Pauzebel en skateboard zijn weer klaar', color: '#ffd84a', age: 0 }
      : { text: '★ +1', sub: `${this.bramStarCount} sterren · skills 2 s sneller klaar`, color: '#ffd84a', age: 0 };
  };

  p.move = function (dx, dr) {
    if (isBram(this) && this.bramDash) return false;
    return original.move.call(this, dx, dr);
  };

  p.bramSafe = function () { return !!this.bramDash || this.bramGuard > 0; };

  p.lose = function (message, eagle = false) {
    if (!isBram(this)) return original.lose.call(this, message, eagle);
    if (!eagle && this.bramSafe()) return;
    if (!eagle && /^Oops!/.test(message || '')) message = DEATH.desk;
    if (!eagle && this.mode === 'playing' && !this.death) this.burstFx(this.x, this.row, 20, ['#e9c99a', '#c76c38', '#fff0c8'], 14);
    if (!eagle) this.shake = Math.max(this.shake, 0.35);
    return original.lose.call(this, message, eagle);
  };

  p.activate = function (slot) {
    if (!isBram(this)) return original.activate.call(this, slot);
    if (this.mode !== 'playing' || this.death) return false;
    if (slot === 'flight') {
      // Pauzebel: everything that moves in the hallway stops for 3 seconds.
      if (this.flightCooldown > 0) return false;
      this.bramFreeze = 3;
      this.flightCooldown = 14;
      this.sfx('bell');
      this.bramPop = { text: 'PAUZEBEL!', sub: 'Alles staat 3 seconden stil', color: '#8fd3ff', age: 0 };
      this.burstFx(this.x, this.row, 30, ['#bfe9ff', '#ffffff', '#8fd3ff', '#fff0c8'], 30, 2.6);
    } else {
      // Skateboard: zoom up to 3 free rows forward, untouchable while riding.
      if (this.shieldCooldown > 0 || this.bramDash) return false;
      const x = Math.round(this.x);
      let target = this.row;
      for (let k = 1; k <= 3; k++) { if (this.tree(this.row + k, x)) break; target = this.row + k; }
      if (target === this.row) return false;
      this.bramDash = { from: this.row, to: target, age: 0, dur: 0.42 };
      this.bramGuard = 0.8;
      this.row = target;
      this.idle = 0;
      this.hop = 0;
      if (target > this.bestRow) { this.bestRow = target; this.events.score(target); }
      this.shieldCooldown = 10;
      this.sfx('leap');
      this.bramPop = { text: 'SKATEBOARD!', sub: `+${target - this.bramDash.from} rijen`, color: '#ffb35c', age: 0 };
    }
    this.events.skills?.(Math.ceil(this.flightCooldown), Math.ceil(this.shieldCooldown));
    return true;
  };

  p.burstFx = function (x, row, z, colors, count, speed = 1) {
    if (!this.bramFx) this.bramFx = [];
    const n = this.reducedMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 2.6) * speed;
      this.bramFx.push({ x, r: row, z, vx: Math.cos(a) * v, vr: Math.sin(a) * v * 0.6, vz: 60 + Math.random() * 140,
        g: 260, age: 0, life: 0.5 + Math.random() * 0.6, color: colors[i % colors.length], size: 3 + Math.random() * 4 });
    }
    if (this.bramFx.length > 450) this.bramFx.splice(0, this.bramFx.length - 450);
  };

  p.update = function (dt) {
    if (!isBram(this)) return original.update.call(this, dt);
    const live = this.mode === 'playing' && !this.death;
    if (live) {
      this.bramFreeze = Math.max(0, (this.bramFreeze || 0) - dt);
      this.hazardClock = (this.hazardClock ?? this.time) + (this.bramFreeze > 0 ? 0 : dt);
    }
    original.update.call(this, dt);
    if (this.mode === 'ready') this.hazardClock = this.time;

    // Effects keep animating even after a game over.
    if (this.bramPop) { this.bramPop.age += dt; if (this.bramPop.age > 1.3) this.bramPop = null; }
    for (const f of this.bramFx || []) { f.age += dt; f.x += f.vx * dt; f.r += f.vr * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.35; } }
    if (this.bramFx) this.bramFx = this.bramFx.filter((f) => f.age < f.life);
    if (this.bramDash) {
      this.bramDash.age += dt;
      if (!this.reducedMotion && Math.random() < 0.9) {
        const d = this.bramDash, e = Math.min(1, d.age / d.dur);
        this.bramFx.push({ x: this.x + (Math.random() - 0.5) * 0.4, r: d.from + (d.to - d.from) * e - 0.3, z: 2, vx: (Math.random() - 0.5) * 0.6,
          vr: -0.8 - Math.random(), vz: 30 + Math.random() * 40, g: 120, age: 0, life: 0.45, color: pick(['#e7e2d5', '#c1a17d', '#ffffff']), size: 3 + Math.random() * 3 });
      }
      if (this.bramDash.age >= this.bramDash.dur) {
        this.bramDash = null;
        this.burstFx(this.x, this.row, 4, ['#e7e2d5', '#ffb35c', '#ffffff'], 12, 0.8);
        this.shake = Math.max(this.shake, 0.12);
      }
    }
    if (this.mode !== 'playing' || this.death) return;
    this.bramGuard = Math.max(0, this.bramGuard - dt);
    this.bramCollectStar();
    const zone = zoneOf(this.row);
    if (zone !== this.bramZone && this.row >= 100) {
      this.bramZone = zone;
      this.bramPop = { text: ZONES[zone].name, sub: 'Je loopt een nieuw deel van de school in', color: '#8fd3ff', age: 0 };
      this.sfx('bell');
    }
    if (this.bestRow < 50) return;

    const pace = Math.max(0.55, 1 - (this.bestRow - 50) / 300);
    const frozen = this.bramFreeze > 0;

    // ---- Deadly school events ----
    if (!this.schoolEvent) {
      if (!frozen) this.schoolWait -= dt;
      if (this.schoolWait <= 0) this.startSchoolEvent();
    }
    const ev = this.schoolEvent;
    if (ev) {
      if (!frozen) ev.age += dt;
      this.runSchoolEvent(ev, dt);
      if (ev.age >= ev.end) {
        this.schoolEvent = null;
        this.schoolWait = (2.5 + Math.random() * 3.5) * pace;
      }
    }

    // ---- Distracting scenes ----
    if (!this.schoolScene) {
      this.sceneWait -= dt;
      if (this.sceneWait <= 0) {
        const options = SCENES.filter((s) => s !== this.lastScene);
        const type = pick(options);
        this.lastScene = type;
        this.schoolScene = { type, age: 0, dur: SCENE_TIME[type], text: type === 'intercom' ? pick(ANNOUNCEMENTS) : SCENE_TEXT[type],
          seed: Math.random() * 100 };
        if (type === 'bell' || type === 'firedrill' || type === 'intercom') this.sfx('bell');
        if (type === 'party') this.sfx('gift');
        if (type === 'bell') this.shake = Math.max(this.shake, 0.15);
      }
    } else {
      const sc = this.schoolScene;
      sc.age += dt;
      if (sc.type === 'photo' && sc.age >= 2.4 && !sc.flashed) { sc.flashed = true; this.sfx('powerup'); }
      if (sc.type === 'firedrill' && !sc.rang2 && sc.age > 2) { sc.rang2 = true; this.sfx('bell'); }
      if (sc.age >= sc.dur) { this.schoolScene = null; this.sceneWait = (3.5 + Math.random() * 4) * pace; }
    }
  };

  p.startSchoolEvent = function () {
    const type = pick(DEADLY.filter((t) => t !== this.lastEvent));
    this.lastEvent = type;
    const x = Math.round(this.x), row = this.row;
    let ev;
    if (type === 'bags') ev = { type, age: 0, column: x, hitAt: 1.6, end: 2.4 };
    else if (type === 'balls') ev = { type, age: 0, row: row + (Math.random() < 0.5 ? 0 : 1), dir: Math.random() < 0.5 ? 1 : -1, hitAt: 1.8, end: 3.1 };
    else if (type === 'lamp') ev = { type, age: 0, x: Math.max(0, Math.min(10, x)), row, hitAt: 1.9, end: 2.9 };
    else {
      const tiles = [{ x, r: row }];
      while (tiles.length < 7) {
        const t = { x: Math.floor(Math.random() * 11), r: row - 1 + Math.floor(Math.random() * 6) };
        if (t.x !== 5 && !tiles.some((o) => o.x === t.x && o.r === t.r)) tiles.push(t);
      }
      ev = { type, age: 0, tiles, hitAt: 2.0, end: 3.0 };
    }
    this.schoolEvent = ev;
    this.sfx(type === 'chem' ? 'land' : 'bell');
  };

  p.ballX = function (ev, k) { return (ev.dir > 0 ? -4 : 14) + ev.dir * ((ev.age - ev.hitAt) * 19 - k * 1.6); };

  p.runSchoolEvent = function (ev) {
    const safe = this.bramSafe();
    if (ev.type === 'bags' && ev.age >= ev.hitAt && !ev.hit) {
      ev.hit = true; this.shake = Math.max(this.shake, 0.25); this.sfx('boom');
      this.burstFx(ev.column, this.row, 6, ['#bc8861', '#e9c99a', '#faf4e4'], 22);
      if (Math.abs(this.x - ev.column) < 0.65 && !safe) this.lose(DEATH.bags);
    }
    if (ev.type === 'balls' && ev.age >= ev.hitAt) {
      if (!ev.hit) { ev.hit = true; this.sfx('boom'); }
      if (this.row === ev.row && !safe)
        for (let k = 0; k < 3; k++) if (Math.abs(this.ballX(ev, k) - this.x) < 0.55) { this.lose(DEATH.balls); break; }
    }
    if (ev.type === 'lamp' && ev.age >= ev.hitAt && !ev.hit) {
      ev.hit = true; this.shake = Math.max(this.shake, 0.4); this.sfx('boom');
      this.burstFx(ev.x, ev.row, 8, ['#dff6ff', '#ffffff', '#fff3a8', '#9fc9d8'], 40, 1.4);
      if (Math.abs(this.x - ev.x) <= 1.4 && Math.abs(this.row - ev.row) <= 1 && !safe) this.lose(DEATH.lamp);
    }
    if (ev.type === 'chem' && ev.age >= ev.hitAt && !ev.hit) {
      ev.hit = true; this.shake = Math.max(this.shake, 0.3); this.sfx('boom');
      for (const t of ev.tiles) this.burstFx(t.x, t.r, 6, ['#7be07b', '#c6ff8a', '#3fae6a', '#f4ffd8'], 12, 0.9);
      if (ev.tiles.some((t) => t.r === this.row && Math.abs(t.x - this.x) < 0.65) && !safe) this.lose(DEATH.chem);
    }
  };

  // ------------------------------------------------------------------ drawing

  p.character = function (x, row, z = 0, scale = 1) {
    if (!isBram(this)) return original.character.call(this, x, row, z, scale);
    const c = this.ctx, d = this.bramDash;
    let drawRow = row, lift = 0, lean = 0;
    if (d) {
      const e = Math.min(1, d.age / d.dur), ease = 1 - (1 - e) * (1 - e);
      drawRow = d.from + (d.to - d.from) * ease;
      lift = Math.sin(Math.PI * e) * 16;
      lean = -0.22;
    }
    const skating = !!d || this.bramGuard > 0;
    const at = this.project(x, drawRow, z + lift);
    // Shadow
    const shadow = this.project(x, drawRow, 0);
    c.save(); c.fillStyle = '#263e4330'; c.beginPath(); c.ellipse(shadow.x, shadow.y + 3, 17, 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.save(); c.translate(at.x, at.y); c.scale(scale, scale); c.rotate(lean);
    if (d && !this.reducedMotion) {
      // Speed lines behind Bram
      c.strokeStyle = '#ffffffaa'; c.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const y = -50 + i * 11, len = 18 + ((this.time * 60 + i * 13) % 22); c.beginPath(); c.moveTo(-22 - len, y + 14); c.lineTo(-22, y); c.stroke(); }
    }
    if (skating) {
      c.fillStyle = '#d9573f'; c.beginPath(); c.moveTo(-20, 2); c.lineTo(20, 2); c.quadraticCurveTo(26, 2, 26, -3); c.lineTo(-26, -3); c.quadraticCurveTo(-26, 2, -20, 2); c.fill();
      c.fillStyle = '#263e43'; c.beginPath(); c.arc(-13, 5, 3.5, 0, Math.PI * 2); c.arc(13, 5, 3.5, 0, Math.PI * 2); c.fill();
      c.translate(0, -6);
    }
    const step = this.hop > 0 && !this.reducedMotion ? Math.sin((this.hop / 0.18) * Math.PI) * 3 : 0;
    c.fillStyle = '#263e43'; c.fillRect(-12, -9 - step, 9, 12); c.fillRect(4, -9 + step, 9, 12);
    c.fillStyle = '#365f68'; c.fillRect(-15, -33, 30, 26);
    c.fillStyle = '#c89648'; c.fillRect(-23, -31, 10, 23);
    c.fillStyle = '#e9bc91'; c.fillRect(-13, -55, 26, 24);
    c.fillStyle = '#644132'; c.fillRect(-15, -59, 29, 11); c.fillRect(-15, -50, 6, 9);
    c.fillStyle = '#263e43';
    const blink = !this.reducedMotion && mod(this.time, 3.4) < 0.12;
    if (blink) { c.fillRect(-5, -45, 3, 1); c.fillRect(7, -45, 3, 1); } else { c.fillRect(-5, -46, 3, 3); c.fillRect(7, -46, 3, 3); }
    if (skating) { c.fillStyle = '#925d43'; c.fillRect(-2, -38, 8, 3); }
    c.fillStyle = '#f4dfb0'; c.fillRect(-9, -32, 18, 4);
    c.restore();
    if (this.bramFreeze > 0) {
      // Small spinning clock above Bram while the Pauzebel is active.
      const top = this.project(x, drawRow, z + lift + 82);
      c.save(); c.translate(top.x, top.y);
      c.fillStyle = '#eaf7ff'; c.strokeStyle = '#3d7fa6'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -7); c.moveTo(0, 0); const a = (3 - this.bramFreeze) / 3 * Math.PI * 2;
      c.lineTo(Math.sin(a) * 8, -Math.cos(a) * 8); c.stroke(); c.restore();
    }
  };

  // Floor, walls, lockers, doors and classrooms — drawn between each floor strip and its obstacles.
  p.drawSchoolRow = function (row, kind) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const zone = zoneOf(row), Z = ZONES[zone];
    for (let x = -5; x < 17; x++) {
      let tile;
      if (x < -1.5) tile = mod(x + row, 2) ? Z.side[0] : Z.side[1];
      else if (x > 11.5) tile = mod(x + row, 2) ? Z.room[0] : Z.room[1]; // side-room floor
      else tile = kind === 'road' ? (mod(x, 2) ? Z.lane[0] : Z.lane[1]) : (mod(x + row, 2) ? Z.hall[0] : Z.hall[1]);
      this.cube(x, row, 0.98, 0.98, 0.5, tile, tile, tile, 10);
    }
    if (zone === 2 && kind === 'grass' && mod(row, 7) === 3) {
      // Painted court lines in the gym
      for (let x = 0; x <= 10; x++) this.cube(x, row - 0.4, 0.95, 0.05, 0.2, '#f4f1e6', '#f4f1e6', '#f4f1e6', 11);
    }
    if (kind === 'road') {
      // Hallway lane: yellow guide line and painted arrows
      for (let x = 0; x <= 10; x++) this.cube(x, row + 0.22, 0.95, 0.018, 0.2, '#a88b6e', '#a88b6e', '#a88b6e', 11);
      const dir = row % 2 === 0 ? 1 : -1;
      for (let x = 1; x <= 9; x += 4) {
        const a = this.project(x, row, 11), b = this.project(x + dir * 0.6, row, 11);
        c.save(); c.globalAlpha = 0.45; c.strokeStyle = '#f2e3b3'; c.lineWidth = 3; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        c.beginPath(); c.arc(b.x, b.y, 3, 0, Math.PI * 2); c.fillStyle = '#f2e3b3'; c.fill(); c.restore();
      }
    }
    // Ceiling light reflections on the polished floor
    if (mod(row, 4) === 1) {
      c.save(); c.globalAlpha = 0.16 + (this.schoolScene?.type === 'blackout' ? -0.16 : Math.sin(t * 1.5 + row) * 0.03);
      for (const x of [2.5, 7.5]) this.cube(x, row, 1.8, 0.35, 0.2, '#fffbe8', '#fffbe8', '#fffbe8', 11);
      c.restore();
    }
    // Soft daylight from the classroom windows
    if (mod(row, 5) < 2) {
      c.save(); c.globalAlpha = 0.12;
      for (const x of [7.6, 8.8, 10]) this.cube(x, row, 1.05, 0.82, 0.2, '#fff6cd', '#fff6cd', '#fff6cd', 11);
      c.restore();
    }

    // ---- Left wall: tall wall with lockers, posters, doors ----
    const L = -1.5;
    this.cube(L - 0.12, row, 0.2, 1, 100, '#eee5cf', '#c2b79e', '#d7cbb3', 10);
    this.cube(L + 0.05, row, 0.1, 1, 8, '#466c68', '#324f4d', '#527773', 10);
    const door = mod(row, 6) === 0;
    if (door) {
      this.cube(L + 0.12, row, 0.12, 0.86, 76, '#b79264', '#72583d', '#a37d50', 10);
      this.cube(L + 0.16, row, 0.06, 0.42, 22, '#c5e1df', '#86aead', '#a8ccca', 52);
      const at = this.project(L + 0.2, row, 96);
      c.fillStyle = '#f5ecd8'; c.fillRect(at.x - 15, at.y - 7, 30, 13);
      c.fillStyle = '#345450'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center';
      c.fillText(String(100 + mod(row, 48) / 6 * 2 + 1), at.x, at.y + 3);
    } else if (mod(row, 6) === 3) {
      // Notice board with posters
      this.cube(L + 0.1, row, 0.06, 0.86, 34, '#b98a5a', '#8a6440', '#a37b50', 42);
      const colors = ['#f2b24b', '#7fb3d5', '#e07a6a', '#9ccf8a'];
      for (let i = 0; i < 3; i++) {
        const at = this.project(L + 0.16, row - 0.28 + i * 0.28, 66 - (i % 2) * 8);
        c.fillStyle = colors[mod(row + i, 4)]; c.fillRect(at.x - 5, at.y - 8, 10, 13);
        c.fillStyle = '#ffffffaa'; c.fillRect(at.x - 3, at.y - 5, 6, 1.5); c.fillRect(at.x - 3, at.y - 2, 6, 1.5);
      }
    } else if (zone === 3) {
      // Library: tall bookcases instead of lockers
      this.cube(L + 0.2, row, 0.22, 0.94, 82, '#6b4a33', '#4a3322', '#5a3e2a', 10);
      const books = ['#c9573f', '#3f7fb5', '#e0b04a', '#6f9c5c', '#8d6bb0', '#d17b5c'];
      for (let shelf = 0; shelf < 4; shelf++)
        for (let i = 0; i < 5; i++) {
          const at = this.project(L + 0.32, row - 0.36 + i * 0.18, 22 + shelf * 18);
          c.fillStyle = books[mod(row * 3 + i + shelf * 2, books.length)];
          c.fillRect(at.x - 2, at.y - 12, 4, 12);
        }
    } else if (zone === 2) {
      // Gym: wall bars
      this.cube(L + 0.15, row, 0.08, 0.94, 80, '#d9a866', '#9c7340', '#b98a52', 10);
      for (let v = 0; v < 8; v++) {
        const a = this.project(L + 0.24, row - 0.45, 18 + v * 9), b = this.project(L + 0.24, row + 0.45, 18 + v * 9);
        c.strokeStyle = '#8a6236'; c.lineWidth = 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
    } else {
      // Lockers
      const lockerColors = [['#5f8fa6', '#3e6478', '#4f7a90'], ['#d17b5c', '#8f4f39', '#b3664b'], ['#e0b04a', '#9c7a2f', '#c09640']];
      const [top, left, right] = lockerColors[mod(Math.floor(row / 6), 3)];
      for (const dy of [-0.24, 0.24]) {
        this.cube(L + 0.2, row + dy, 0.18, 0.46, 70, top, left, right, 10);
        for (let v = 0; v < 3; v++) {
          const at = this.project(L + 0.3, row + dy, 64 - v * 4);
          c.fillStyle = '#00000033'; c.fillRect(at.x - 5, at.y, 10, 1.5);
        }
        const h = this.project(L + 0.3, row + dy + 0.12, 42);
        c.fillStyle = '#e8e2d0'; c.fillRect(h.x - 1, h.y - 4, 2, 8);
      }
    }
    // Window strip above the lockers
    if (!door) {
      c.save(); c.globalAlpha = 0.55;
      this.cube(L + 0.02, row, 0.05, 0.8, 16, '#bfe0ea', '#8fb8c4', '#a7ccd6', 80);
      c.restore();
    }

    // ---- Right side: low glass wall with classrooms behind it ----
    const R = 11.5;
    this.cube(R, row, 0.18, 1, 31, '#eee5cf', '#c2b79e', '#d7cbb3', 10);
    this.cube(R, row, 0.22, 1, 5, '#466c68', '#324f4d', '#527773', 10);
    if (mod(row, 6) === 0) {
      this.cube(R, row, 0.25, 0.86, 70, '#b79264', '#72583d', '#a37d50', 10);
      this.cube(R, row, 0.28, 0.48, 22, '#c5e1df', '#86aead', '#a8ccca', 49);
      const at = this.project(R, row, 88);
      c.fillStyle = '#f5ecd8'; c.fillRect(at.x - 15, at.y - 7, 30, 13);
      c.fillStyle = '#345450'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center';
      c.fillText(String(100 + mod(row, 48) / 6 * 2 + 2), at.x, at.y + 3);
    }
    if (zone !== 0) { this.drawZoneRoom(row, zone, kind); return; }
    // Classroom: desks with classmates, blackboard with teacher
    const seat = mod(row, 3);
    if (seat !== 2) {
      for (const dx of [13.2, 15.1]) {
        const who = NPCS[Math.floor(hash(row * 5.1 + dx) * 3)];
        this.cube(dx, row, 0.7, 0.5, 14, '#d9b27c', '#8d6943', '#b58d59', 22);
        this.cube(dx - 0.1, row, 0.06, 0.4, 20, '#8d6943', '#6b4f33', '#7c5b3b', 10);
        // Seated classmate
        const at = this.project(dx - 0.45, row, 26);
        const bob = this.reducedMotion ? 0 : Math.sin(t * 2 + row + dx) * 1.2;
        const raise = !this.reducedMotion && mod(t * 0.6 + hash(row + dx) * 10, 6) < 1.2;
        c.fillStyle = who.shirt; c.fillRect(at.x - 8, at.y - 16 + bob, 16, 16);
        if (raise) { c.fillRect(at.x + 6, at.y - 34 + bob, 4, 18); c.fillStyle = who.skin; c.fillRect(at.x + 5, at.y - 38 + bob, 6, 5); }
        c.fillStyle = who.skin; c.fillRect(at.x - 7, at.y - 30 + bob, 14, 14);
        c.fillStyle = who.hair; c.fillRect(at.x - 8, at.y - 33 + bob, 16, 6);
        c.fillStyle = '#263e43'; c.fillRect(at.x - 3, at.y - 24 + bob, 2, 2); c.fillRect(at.x + 3, at.y - 24 + bob, 2, 2);
        // Notebook on the desk
        const nb = this.project(dx, row, 36);
        c.fillStyle = '#faf4e4'; c.fillRect(nb.x - 6, nb.y - 3, 12, 6);
      }
    }
    if (mod(row, 12) === 6) {
      this.cube(16.4, row, 0.1, 2.4, 52, '#2f5a46', '#1f3d30', '#284e3d', 40);
      const b = this.project(16.35, row, 70);
      c.save(); c.strokeStyle = '#e8f1e4cc'; c.lineWidth = 1.5; c.beginPath();
      c.moveTo(b.x - 20, b.y + 6); c.lineTo(b.x + 4, b.y - 4); c.moveTo(b.x - 14, b.y + 14); c.lineTo(b.x + 14, b.y + 2);
      c.stroke(); c.fillStyle = '#e8f1e4'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText('2+2=4', b.x + 2, b.y - 12); c.restore();
      // Teacher walking in front of the blackboard
      const tx = 15.9 + (this.reducedMotion ? 0 : Math.sin(t * 0.7 + row) * 0.25);
      this.drawPerson(NPCS[3 + (mod(row, 24) === 6 ? 0 : 1)], tx, row + (this.reducedMotion ? 0 : Math.sin(t * 0.5 + row) * 0.6), 0.9);
    }
    this.drawStars(row);
  };

  p.drawStars = function (row) {
    if (this.kind(row) !== 'grass') return;
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    for (let x = 0; x <= 10; x++) {
      if (!this.bramStarAt(row, x)) continue;
      const bob = Math.sin(t * 3 + x + row) * 4;
      const at = this.project(x, row, 26 + bob), sh = this.project(x, row, 11);
      c.save();
      c.fillStyle = '#263e4322'; c.beginPath(); c.ellipse(sh.x, sh.y, 11, 4, 0, 0, Math.PI * 2); c.fill();
      c.translate(at.x, at.y); c.rotate(Math.sin(t * 2 + x) * 0.25);
      c.shadowColor = '#ffd84a'; c.shadowBlur = 12;
      c.fillStyle = '#ffd84a'; c.strokeStyle = '#b8860b'; c.lineWidth = 1.5;
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.5 : 11; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke();
      c.fillStyle = '#fff8d0'; c.fillRect(-3, -4, 2, 2);
      c.restore();
    }
  };

  // Side rooms behind the glass wall for the kantine, gym and library.
  p.drawZoneRoom = function (row, zone) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    if (zone === 1) {
      // Kantine: long tables with lunching students, a food counter every 8 rows
      if (mod(row, 8) === 4) {
        this.cube(15.2, row, 2.6, 0.8, 24, '#c0c7cc', '#7d878e', '#9aa4ab', 10);
        const foods = ['#e0b04a', '#c9573f', '#6f9c5c', '#f2e3b3'];
        for (let i = 0; i < 4; i++) { const at = this.project(14.2 + i * 0.7, row, 36); c.fillStyle = foods[i]; c.fillRect(at.x - 6, at.y - 4, 12, 7); }
        this.drawPerson(NPCS[5], 15.4, row + 0.6, 0.85);
        return;
      }
      if (mod(row, 2) === 0) {
        this.cube(14.1, row, 3.6, 0.6, 16, '#e9e4dc', '#a59d90', '#c9c1b4', 10);
        for (const dx of [12.9, 14.1, 15.3]) {
          const who = NPCS[Math.floor(hash(row * 2.3 + dx) * 3)];
          const at = this.project(dx, row - 0.5, 18), bob = this.reducedMotion ? 0 : Math.sin(t * 4 + dx + row) * 1.5;
          c.fillStyle = who.shirt; c.fillRect(at.x - 8, at.y - 14 + bob, 16, 14);
          c.fillStyle = who.skin; c.fillRect(at.x - 7, at.y - 27 + bob, 14, 13);
          c.fillStyle = who.hair; c.fillRect(at.x - 8, at.y - 30 + bob, 16, 5);
          const tray = this.project(dx, row, 27);
          c.fillStyle = '#5f8fa6'; c.fillRect(tray.x - 8, tray.y - 3, 16, 6);
          c.fillStyle = '#e0b04a'; c.fillRect(tray.x - 4, tray.y - 5, 8, 4);
        }
      }
    } else if (zone === 2) {
      // Gymzaal: mats, a basketball hoop and bouncing balls
      if (mod(row, 10) === 5) {
        this.cube(16.3, row, 0.12, 0.2, 90, '#d9483b', '#8f2f27', '#b23a30', 10);
        this.cube(16.1, row, 0.1, 1.2, 26, '#f4f1e6', '#c9c4b5', '#ddd8c9', 90);
        const rim = this.project(15.7, row, 96);
        c.strokeStyle = '#e2572c'; c.lineWidth = 3; c.beginPath(); c.ellipse(rim.x, rim.y, 12, 4, 0, 0, Math.PI * 2); c.stroke();
        const by = Math.abs(Math.sin(t * 3 + row)) * 60;
        const ball = this.project(14.6, row, 20 + by);
        c.fillStyle = '#e2722c'; c.beginPath(); c.arc(ball.x, ball.y, 9, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#7a3a14'; c.lineWidth = 1; c.beginPath(); c.moveTo(ball.x - 9, ball.y); c.lineTo(ball.x + 9, ball.y); c.stroke();
      } else if (mod(row, 3) === 0) {
        this.cube(14.2, row, 2.6, 0.9, 7, '#3f7fb5', '#28557c', '#336a98', 10);
      } else if (mod(row, 6) === 2) {
        const who = NPCS[Math.floor(hash(row * 4.1) * 3)];
        this.drawPerson(who, 13.6 + (this.reducedMotion ? 0 : Math.sin(t * 2 + row) * 0.8), row, 0.85);
      }
    } else if (zone === 3) {
      // Bibliotheek: rows of bookcases and reading tables with desk lamps
      if (mod(row, 2) === 0) {
        this.cube(14.4, row, 3.6, 0.35, 56, '#6b4a33', '#4a3322', '#5a3e2a', 10);
        const books = ['#c9573f', '#3f7fb5', '#e0b04a', '#6f9c5c', '#8d6bb0'];
        for (let shelf = 0; shelf < 3; shelf++)
          for (let i = 0; i < 9; i++) {
            const at = this.project(12.8 + i * 0.38, row - 0.17, 16 + shelf * 16);
            c.fillStyle = books[mod(row + i * 2 + shelf, books.length)]; c.fillRect(at.x - 2, at.y - 11, 4, 11);
          }
      } else if (mod(row, 4) === 1) {
        this.cube(14, row, 1.6, 0.7, 16, '#8a6a4f', '#5e4630', '#76583a', 10);
        const lamp = this.project(14.5, row, 40);
        const g = c.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, 40);
        g.addColorStop(0, 'rgba(255,230,150,.55)'); g.addColorStop(1, 'rgba(255,230,150,0)');
        c.fillStyle = g; c.beginPath(); c.arc(lamp.x, lamp.y, 40, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#3f6f58'; c.fillRect(lamp.x - 6, lamp.y - 4, 12, 6);
        const who = NPCS[Math.floor(hash(row * 6.7) * 3)];
        const at = this.project(13.3, row, 18);
        c.fillStyle = who.shirt; c.fillRect(at.x - 8, at.y - 14, 16, 14);
        c.fillStyle = who.skin; c.fillRect(at.x - 7, at.y - 27, 14, 13);
        c.fillStyle = who.hair; c.fillRect(at.x - 8, at.y - 30, 16, 5);
        const book = this.project(13.9, row, 32);
        c.fillStyle = '#faf4e4'; c.fillRect(book.x - 7, book.y - 3, 14, 6);
      }
    }
    this.drawStars(row);
  };

  p.drawPerson = function (npc, x, row, scale = 1, near = false) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const at = this.project(x, row, 10);
    const bob = Math.sin(t * 3 + x * 2 + row) * 1.3;
    const tall = npc.kind === 'student' ? 0 : 8;
    c.save(); c.translate(at.x, at.y); c.scale(scale, scale);
    c.fillStyle = '#263e4330'; c.beginPath(); c.ellipse(0, 3, 15, 6, 0, 0, Math.PI * 2); c.fill();
    if (npc.kind === 'janitor') {
      // Wet floor sign + mop
      c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(20, 2); c.lineTo(26, -22); c.lineTo(32, 2); c.fill();
      c.fillStyle = '#263e43'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('!', 26, -5);
      c.fillStyle = '#8fc3d966'; c.beginPath(); c.ellipse(-16, 4, 13, 4, 0, 0, Math.PI * 2); c.fill();
      const swing = Math.sin(t * 2.4) * 0.45;
      c.save(); c.translate(-6, -30); c.rotate(-0.35 + swing); c.fillStyle = '#9a7b50'; c.fillRect(-1.5, 0, 3, 34);
      c.fillStyle = '#e9e4d4'; c.fillRect(-7, 32, 14, 6); c.restore();
    }
    c.fillStyle = npc.pants; c.fillRect(-10, -10 - tall, 8, 12 + tall); c.fillRect(3, -10 - tall, 8, 12 + tall);
    c.fillStyle = npc.shirt; c.fillRect(-13, -33 - tall + bob, 26, 25);
    if (npc.bag) { c.fillStyle = npc.bag; c.fillRect(-20, -31 - tall + bob, 8, 20); }
    // Arm: waves when Bram is near
    c.fillStyle = npc.shirt;
    if (near && !this.reducedMotion) {
      c.save(); c.translate(12, -30 - tall + bob); c.rotate(-2.4 + Math.sin(t * 10) * 0.4); c.fillRect(-2, 0, 5, 16); c.fillStyle = npc.skin; c.fillRect(-2, 14, 5, 5); c.restore();
    } else c.fillRect(12, -31 - tall + bob, 5, 18);
    if (npc.kind === 'teacher') {
      // Coffee mug with steam or a book
      if (npc.ponytail) { c.fillStyle = '#4a7bb5'; c.fillRect(10, -20 - tall + bob, 12, 9); }
      else {
        c.fillStyle = '#f3efe4'; c.fillRect(13, -20 - tall + bob, 7, 8);
        c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 2; i++) { const y = -26 - tall - mod(t * 12 + i * 6, 12); c.moveTo(15 + i * 3, y); c.quadraticCurveTo(13 + i * 3, y - 3, 16 + i * 3, y - 6); }
        c.stroke();
      }
    }
    c.fillStyle = npc.skin; c.fillRect(-11, -55 - tall + bob, 22, 22);
    c.fillStyle = npc.hair; c.fillRect(-12, -59 - tall + bob, 24, 9); c.fillRect(-12, -52 - tall + bob, 4, 8);
    if (npc.ponytail) c.fillRect(10, -55 - tall + bob + Math.sin(t * 4) * 1.5, 5, 13);
    if (npc.kind === 'janitor') { c.fillStyle = '#2f5379'; c.fillRect(-13, -62 - tall + bob, 26, 6); c.fillRect(0, -58 - tall + bob, 16, 3); }
    c.fillStyle = '#263e43';
    const blink = mod(t + x * 1.3 + row, 4) < 0.12;
    c.fillRect(-5, -45 - tall + bob, 3, blink ? 1 : 3); c.fillRect(4, -45 - tall + bob, 3, blink ? 1 : 3);
    if (npc.kind === 'teacher' && !npc.ponytail) { c.strokeStyle = '#263e43'; c.lineWidth = 1; c.strokeRect(-7, -47 - tall + bob, 7, 6); c.strokeRect(2, -47 - tall + bob, 7, 6); }
    c.fillStyle = near ? '#925d43' : '#a8705a'; c.fillRect(-3, -38 - tall + bob, 7, near ? 3 : 1.5);
    c.restore();
    return { x: at.x, y: at.y - (70 + tall) * scale };
  };

  p.decoration = function (x, row) {
    if (!isBram(this)) return original.decoration.call(this, x, row);
    if (x < -1 || x > 11) return; // keep the walls and classrooms clear of hallway furniture
    const npc = this.npcAt(row, x);
    if (npc) {
      const near = Math.abs(row - this.row) <= 1 && Math.abs(x - this.x) <= 2.2 && this.mode === 'playing';
      const head = this.drawPerson(npc, x, row, 1, near);
      if (near) {
        const lines = npc.lines;
        this.bramBubbles?.push({ x: head.x, y: head.y, name: npc.name, text: lines[mod(Math.floor(this.time / 3.5 + row + x), lines.length)] });
      }
      return;
    }
    const c = this.ctx, v = Math.floor(hash(row * 9.1 + x * 4.7) * 4);
    if (v === 0) {
      // Plant in a pot
      this.cube(x, row, 0.5, 0.5, 22, '#c0683f', '#88452a', '#a65735', 10);
      const at = this.project(x, row, 34), sway = this.reducedMotion ? 0 : Math.sin(this.time * 1.4 + x) * 2;
      c.fillStyle = '#4f8a4a';
      for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(at.x - 10 + i * 5 + sway, at.y - 8 - (i % 2) * 8, 6, 12, (i - 2) * 0.35, 0, Math.PI * 2); c.fill(); }
      return;
    }
    if (v === 1) {
      // Trophy cabinet
      this.cube(x, row, 0.8, 0.5, 58, '#8d6943', '#5e4630', '#76583a', 10);
      c.save(); c.globalAlpha = 0.7; this.cube(x, row, 0.72, 0.46, 40, '#cfe7ec', '#a5c7cf', '#b8d6dd', 22); c.restore();
      for (const dx of [-0.2, 0.15]) {
        const at = this.project(x + dx, row, 40);
        c.fillStyle = '#e8b93f'; c.fillRect(at.x - 4, at.y - 10, 8, 7); c.fillRect(at.x - 1, at.y - 3, 2, 4); c.fillRect(at.x - 4, at.y + 1, 8, 2);
        if (!this.reducedMotion && mod(this.time * 1.2 + x + dx, 3) < 0.25) { c.fillStyle = '#ffffff'; c.fillRect(at.x + 2, at.y - 12, 2, 2); }
      }
      return;
    }
    // Locker block (default)
    this.cube(x, row, 0.76, 0.7, 61, '#77938c', '#3e625e', '#527a74', 10);
    this.cube(x, row, 0.8, 0.74, 3, '#c4bfae', '#8e958a', '#a1aaa0', 71);
    const at = this.project(x, row, 43);
    c.save(); c.strokeStyle = '#294c49'; c.lineWidth = 1;
    c.strokeRect(at.x - 12, at.y - 24, 24, 52);
    c.fillStyle = '#c9d5c9'; c.fillRect(at.x + 6, at.y + 2, 3, 8);
    c.fillStyle = '#294c49';
    for (let j = 0; j < 3; j++) c.fillRect(at.x - 7, at.y - 17 + j * 4, 14, 1);
    c.fillStyle = '#f1e7cf'; c.fillRect(at.x - 7, at.y + 17, 14, 7);
    c.fillStyle = '#45605a'; c.font = '6px sans-serif'; c.textAlign = 'center';
    c.fillText(String(10 + Math.abs(row * 3 + x) % 80), at.x, at.y + 23); c.restore();
  };

  p.obstacle = function (x, row, len, water, index) {
    if (!isBram(this)) return original.obstacle.call(this, x, row, len, water, index);
    const kind = mod(row * 7 + index, 3);
    for (const dx of [-len * 0.35, len * 0.35]) {
      this.cube(x + dx, row, 0.09, 0.5, 22, '#aab2af', '#596763', '#7d8984', 10);
      for (const dy of [-0.23, 0.23]) this.cube(x + dx, row + dy, 0.16, 0.13, 5, '#475551', '#293b37', '#3a4843', 10);
    }
    if (kind === 1) {
      // AV trolley with an old TV
      this.cube(x, row, len, 0.72, 5, '#5b6d78', '#34434c', '#46565f', 32);
      this.cube(x, row, 0.9, 0.6, 28, '#3b3f46', '#22252a', '#2f3238', 37);
      const tv = this.project(x - 0.46, row, 52);
      this.ctx.fillStyle = this.bramFreeze > 0 ? '#bfe9ff' : (mod(this.time * 8 + index, 2) < 1 ? '#7fd1c7' : '#9be3d9');
      this.ctx.fillRect(tv.x - 10, tv.y - 9, 20, 15);
    } else if (kind === 2) {
      // Cleaning cart with a bucket
      this.cube(x, row, len, 0.72, 5, '#3f7fb5', '#28557c', '#336a98', 32);
      this.cube(x - 0.3, row, 0.5, 0.5, 18, '#f2c230', '#b58f1f', '#d4a828', 37);
      this.cube(x + 0.35, row, 0.08, 0.08, 40, '#9a7b50', '#6e5636', '#84683f', 37);
    } else {
      // Rolling school desk with books
      this.cube(x, row, len, 0.72, 5, '#d8b57d', '#8d6943', '#b58d59', 32);
      this.cube(x - 0.14, row, 0.42, 0.4, 2, '#faf4e4', '#d4ccba', '#e7dfcc', 37);
      this.cube(x + 0.2, row + 0.1, 0.3, 0.28, 4, '#577b88', '#334e5c', '#446876', 39);
    }
    if (this.bramFreeze > 0) {
      const ctx = this.ctx; ctx.save(); ctx.globalAlpha = 0.28 + Math.sin(this.time * 6) * 0.06;
      this.cube(x, row, len + 0.1, 0.8, 44, '#d8f2ff', '#a9dcf5', '#bfe7fa', 8); ctx.restore();
    }
  };

  // -------------------------------------------------------------- overlay

  const panel = (ctx, x, y, w, h, fill) => {
    ctx.fillStyle = fill; ctx.beginPath();
    const r = Math.min(10, h / 2);
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  };

  p.drawScene = function (sc) {
    const ctx = this.ctx, rm = this.reducedMotion, a = sc.age, fade = Math.max(0, Math.min(1, a * 3, (sc.dur - a) * 2.5));
    ctx.save();
    if (sc.type === 'blackout') {
      const flick = a < 0.6 ? (Math.floor(a * 20) % 2) : a > sc.dur - 0.5 ? (Math.floor(a * 20) % 2) : 1;
      if (flick) {
        const me = this.project(this.x, this.row, 30);
        const g = ctx.createRadialGradient(me.x, me.y, 30, me.x, me.y, 190);
        g.addColorStop(0, 'rgba(10,12,30,0)'); g.addColorStop(1, 'rgba(10,12,30,0.9)');
        ctx.fillStyle = g; ctx.fillRect(-200, -200, 1400, 1010);
      }
    }
    if (sc.type === 'papers') {
      for (let j = 0; j < (rm ? 6 : 18); j++) {
        const t = rm ? 0 : a;
        ctx.save(); ctx.globalAlpha = fade * 0.88;
        ctx.translate(((j * 79 + t * 120) % 1120) - 60, 135 + (j * 47) % 380 + Math.sin(t * 2 + j) * 22);
        ctx.rotate(rm ? j * 0.4 : Math.sin(t * 2 + j) * 0.8 + t * (j % 3 - 1));
        ctx.fillStyle = '#344e4933'; ctx.fillRect(-10, -14, 26, 36);
        ctx.fillStyle = '#faf3df'; ctx.fillRect(-13, -18, 26, 36);
        ctx.fillStyle = '#a85440'; ctx.fillRect(-8, -12, 10, 2);
        ctx.font = 'bold 9px sans-serif'; ctx.fillText(j % 2 ? '7,5' : '5,8', 4, -8);
        ctx.fillStyle = '#82958c'; for (let k = 0; k < 4; k++) ctx.fillRect(-8, -3 + k * 5, 16, 1);
        ctx.restore();
      }
    }
    if (sc.type === 'planes') {
      for (let j = 0; j < (rm ? 4 : 9); j++) {
        const t = rm ? 1 : a, sp = 230 + (j % 3) * 70;
        const px = -80 + ((t * sp + j * 140) % 1200), py = 150 + (j * 61) % 330 + Math.sin(t * 3 + j) * 30;
        ctx.save(); ctx.globalAlpha = fade;
        ctx.strokeStyle = '#ffffff99'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(px - 90, py + Math.sin(t * 3 + j - 0.6) * 30 - Math.sin(t * 3 + j) * 30); ctx.lineTo(px - 20, py); ctx.stroke(); ctx.setLineDash([]);
        ctx.translate(px, py); ctx.rotate(Math.cos(t * 3 + j) * 0.35);
        ctx.fillStyle = '#fdfaf0'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-18, -12); ctx.lineTo(-8, 0); ctx.lineTo(-18, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d7d0bd'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-8, 0); ctx.lineTo(-14, 6); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (sc.type === 'firedrill') {
      const on = rm ? true : Math.floor(a * 4) % 2 === 0;
      const g = ctx.createRadialGradient(500, 305, 220, 500, 305, 620);
      g.addColorStop(0, 'rgba(220,40,40,0)'); g.addColorStop(1, `rgba(220,40,40,${on ? 0.45 * fade : 0.15 * fade})`);
      ctx.fillStyle = g; ctx.fillRect(-200, -200, 1400, 1010);
      // Rotating alarm light
      ctx.save(); ctx.translate(90, 150);
      ctx.fillStyle = '#d23a2f'; ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI, 0); ctx.fill(); ctx.fillRect(-20, 0, 40, 6);
      ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = '#ff6b5a'; ctx.beginPath();
      const rot = rm ? 0 : a * 7; ctx.moveTo(0, -6); ctx.arc(0, -6, 230, rot - 0.25, rot + 0.25); ctx.closePath(); ctx.fill();
      ctx.restore();
      // Sprinkler drizzle
      ctx.save(); ctx.globalAlpha = 0.45 * fade; ctx.strokeStyle = '#cfefff'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let j = 0; j < (rm ? 20 : 70); j++) { const x = (j * 53 + (rm ? 0 : a * 40)) % 1000, y = (j * 97 + (rm ? 0 : a * 600)) % 610; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); }
      ctx.stroke(); ctx.restore();
    }
    if (sc.type === 'photo') {
      const count = 3 - Math.floor(a / 0.8);
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(840, 200);
      ctx.fillStyle = '#2b2f36'; panel(ctx, -42, -26, 84, 56, '#2b2f36'); ctx.fillRect(-16, -36, 32, 12);
      ctx.fillStyle = '#5c6470'; ctx.beginPath(); ctx.arc(0, 2, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9fd0ff'; ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = a > 2.3 && a < 2.6 ? '#fff' : '#f2c230'; ctx.fillRect(22, -22, 12, 8);
      ctx.restore();
      if (a < 2.4 && count > 0) {
        const s = 1 + (rm ? 0 : (a % 0.8) * 0.6);
        ctx.save(); ctx.translate(500, 300); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, 1 - (a % 0.8) / 0.8) * 0.9;
        ctx.fillStyle = '#fff8e4'; ctx.font = 'bold 96px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(count), 0, 34); ctx.restore();
      } else if (a >= 2.4) {
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - (a - 2.4) / 0.9) * (rm ? 0.4 : 0.95)})`; ctx.fillRect(-200, -200, 1400, 1010);
        ctx.fillStyle = '#233e43'; ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center';
        ctx.globalAlpha = Math.max(0, 1 - (a - 2.4) / 1); ctx.fillText('CHEESE!', 500, 320);
      }
    }
    if (sc.type === 'party') {
      const colors = ['#e2574c', '#f2c230', '#5fb6e0', '#7bc96f', '#c78ae0'];
      for (let j = 0; j < (rm ? 20 : 80); j++) {
        const x = (j * 71 + Math.sin(j) * 40) % 1000, y = -20 + ((rm ? 200 : a * (120 + (j % 5) * 40)) + j * 23) % 650;
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.rotate(rm ? j : a * 4 + j);
        ctx.fillStyle = colors[j % 5]; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
      }
      for (let j = 0; j < 5; j++) {
        const x = 120 + j * 190 + Math.sin(a * 2 + j) * 14, y = 620 - (rm ? 300 : a * 170) - j * 30;
        ctx.save(); ctx.globalAlpha = fade;
        ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.quadraticCurveTo(x + 8, y + 50, x, y + 75); ctx.stroke();
        ctx.fillStyle = colors[j]; ctx.beginPath(); ctx.ellipse(x, y, 19, 25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff66'; ctx.beginPath(); ctx.ellipse(x - 6, y - 9, 4, 7, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    if (sc.type === 'foodfight') {
      for (let j = 0; j < (rm ? 6 : 16); j++) {
        const tt = rm ? 1 : a, dir = j % 2 ? 1 : -1;
        const px = dir > 0 ? -60 + ((tt * (260 + (j % 4) * 60) + j * 90) % 1120) : 1060 - ((tt * (260 + (j % 4) * 60) + j * 90) % 1120);
        const py = 160 + (j * 57) % 340 - Math.sin((px / 1000) * Math.PI) * 70;
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(px, py); ctx.rotate(rm ? 0 : tt * 6 * dir + j);
        if (j % 3 === 0) { ctx.fillStyle = '#d63b2f'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4f8a4a'; ctx.fillRect(-1, -14, 3, 6); }
        else if (j % 3 === 1) { ctx.fillStyle = '#e8c58a'; ctx.fillRect(-12, -8, 24, 16); ctx.fillStyle = '#6f9c5c'; ctx.fillRect(-12, -2, 24, 3); ctx.fillStyle = '#f2b24b'; ctx.fillRect(-12, 1, 24, 2); }
        else { ctx.fillStyle = '#f4e9c8'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c9573f'; ctx.fillRect(-9, -1, 18, 2); }
        ctx.restore();
      }
    }
    if (sc.type === 'bell') {
      ctx.translate(500, 170);
      ctx.rotate(rm ? 0 : Math.sin(a * 22) * 0.18 * Math.max(0, 1 - a / sc.dur));
      ctx.fillStyle = '#be9250'; ctx.beginPath(); ctx.arc(0, 0, 22, Math.PI, 0); ctx.lineTo(29, 15); ctx.lineTo(-29, 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#735637'; ctx.beginPath(); ctx.arc(0, 20, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#be9250'; ctx.lineWidth = 2.5;
      for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
        ctx.globalAlpha = rm ? 0.45 : Math.max(0, 1 - ((a * 1.4 + j / 3) % 1));
        ctx.beginPath(); ctx.ellipse(side * (36 + j * 12), 0, 6 + j * 2, 14 + j * 6, 0, -1.1, 1.1); ctx.stroke();
      }
    }
    if (sc.type === 'intercom') {
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(120, 190);
      ctx.fillStyle = '#d7cbb3'; ctx.beginPath(); ctx.moveTo(-18, -10); ctx.lineTo(0, -10); ctx.lineTo(20, -26); ctx.lineTo(20, 26); ctx.lineTo(0, 10); ctx.lineTo(-18, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff0c8'; ctx.lineWidth = 3;
      for (let j = 0; j < 3; j++) { ctx.globalAlpha = fade * (rm ? 0.6 : Math.max(0, 1 - ((a * 1.6 + j / 3) % 1))); ctx.beginPath(); ctx.arc(22, 0, 14 + j * 12, -0.8, 0.8); ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
  };

  p.drawSchoolEvent = function (ev) {
    const ctx = this.ctx, rm = this.reducedMotion, a = ev.age;
    const warn = a < ev.hitAt, pulse = rm ? 0.3 : 0.22 + Math.sin(a * 10) * 0.1;
    ctx.save(); ctx.textAlign = 'center';
    const mark = (x, r, color) => {
      ctx.save(); ctx.globalAlpha = warn ? pulse : 0.15; this.cube(x, r, 0.94, 0.94, 1, color, color, color, 11); ctx.restore();
    };
    if (ev.type === 'bags') {
      for (let r = Math.floor(this.camera) - 4; r < this.camera + 14; r++) {
        const at = this.project(ev.column, r, 12);
        mark(ev.column, r, '#c76c38');
        if (warn) { ctx.fillStyle = '#8f422f'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('!', at.x, at.y + 3); }
        if (a >= 1.05) {
          const fall = Math.max(0, Math.min(1, (a - 1.05) / 0.55));
          const bounce = rm ? 0 : Math.max(0, 1 - (a - ev.hitAt) / 0.5) * Math.abs(Math.sin((a - ev.hitAt) * 14)) * 12;
          const z = 12 + (rm ? 0 : (1 - fall * fall) * 200 + (fall === 1 ? bounce : 0));
          this.cube(ev.column, r, 0.53, 0.4, 24, '#bc8861', '#694a38', '#956448', z);
          const bag = this.project(ev.column, r, z + 24);
          ctx.strokeStyle = '#493f33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bag.x, bag.y - 2, 6, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = '#d0ac80'; ctx.fillRect(bag.x - 8, bag.y + 7, 16, 9);
          if (!warn) {
            ctx.save(); ctx.globalAlpha = Math.max(0, 1 - (a - ev.hitAt) / 0.8);
            ctx.strokeStyle = '#e9c99a'; ctx.lineWidth = 2; ctx.beginPath();
            ctx.ellipse(at.x, at.y, 18 + (a - ev.hitAt) * 30, 8 + (a - ev.hitAt) * 12, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
        }
      }
    }
    if (ev.type === 'balls') {
      for (let x = -1; x <= 11; x++) {
        mark(x, ev.row, '#d9483b');
        if (warn && x % 2 === 0) {
          const at = this.project(x, ev.row, 12), dx = ev.dir * 7;
          ctx.strokeStyle = '#8f2f27'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(at.x - dx, at.y - 3); ctx.lineTo(at.x + dx, at.y + 3); ctx.lineTo(at.x + dx - ev.dir * 5, at.y - 3); ctx.stroke();
        }
      }
      if (!warn) for (let k = 0; k < 3; k++) {
        const bx = this.ballX(ev, k), hop = rm ? 0 : Math.abs(Math.sin((a - ev.hitAt) * 12 + k)) * 26;
        const at = this.project(bx, ev.row, 20 + hop), sh = this.project(bx, ev.row, 11);
        ctx.fillStyle = '#263e4333'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ['#d9483b', '#3f7fb5', '#e0b04a'][k]; ctx.beginPath(); ctx.arc(at.x, at.y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(at.x, at.y, 14, -0.5 + a * 9, 1 + a * 9); ctx.stroke();
        ctx.fillStyle = '#ffffff77'; ctx.beginPath(); ctx.arc(at.x - 5, at.y - 5, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (ev.type === 'lamp') {
      for (let dx = -1; dx <= 1; dx++) for (let dr = -1; dr <= 1; dr++) mark(ev.x + dx, ev.row + dr, '#f2c230');
      const fall = warn ? Math.max(0, (a - 1.4) / 0.5) : 1;
      const swing = rm ? 0 : Math.sin(a * 6) * (warn ? 0.5 : 0) * (1 - fall);
      const z = warn ? 12 + (1 - fall * fall) * 240 : 12;
      if (warn || a < ev.hitAt + 0.6) {
        const flicker = warn && !rm && Math.floor(a * 14) % 3 === 0;
        ctx.save(); ctx.globalAlpha = warn ? 1 : Math.max(0, 1 - (a - ev.hitAt) / 0.6);
        if (fall === 0) {
          const top = this.project(ev.x + swing, ev.row, 600), lamp = this.project(ev.x + swing, ev.row, z);
          ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(lamp.x, lamp.y - 10); ctx.stroke();
        }
        this.cube(ev.x + swing, ev.row, 2.2, 0.35, 8, flicker ? '#7b8a8e' : '#fffbe0', '#9aa6aa', '#c1cbcd', z);
        if (warn && !flicker) {
          const glow = this.project(ev.x, ev.row, 11);
          ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.ellipse(glow.x, glow.y, 70, 28, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (warn && !rm && Math.random() < 0.3) this.burstFx(ev.x + (Math.random() - 0.5) * 2, ev.row, z, ['#fff3a8', '#ffffff'], 2, 0.5);
        ctx.restore();
      }
    }
    if (ev.type === 'chem') {
      for (const t of ev.tiles) {
        mark(t.x, t.r, '#53c06a');
        const at = this.project(t.x, t.r, 12);
        if (warn) for (let b = 0; b < 3; b++) {
          const ph = (a * 1.8 + b / 3 + t.x * 0.13) % 1;
          ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#8ef08e'; ctx.beginPath();
          ctx.arc(at.x - 8 + b * 8, at.y - ph * 30, 3 + ph * 4, 0, Math.PI * 2); ctx.fill();
        } else {
          const k = (a - ev.hitAt) / (ev.end - ev.hitAt);
          ctx.globalAlpha = Math.max(0, 0.7 * (1 - k)); ctx.fillStyle = '#9be89b';
          ctx.beginPath(); ctx.arc(at.x, at.y - 20 - k * 30, 20 + k * 30, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  };

  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!isBram(this)) return;
    const ctx = this.ctx, ev = this.schoolEvent, sc = this.schoolScene;
    ctx.save(); ctx.textAlign = 'center';

    // Distraction underneath (darkness etc.), danger warnings stay visible on top.
    if (sc) this.drawScene(sc);
    if (ev) this.drawSchoolEvent(ev);

    // Freeze tint
    if (this.bramFreeze > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(0.22, this.bramFreeze * 0.3);
      ctx.fillStyle = '#9fd8ff'; ctx.fillRect(-200, -200, 1400, 1010); ctx.restore();
      if (!this.reducedMotion) {
        ctx.save(); ctx.fillStyle = '#ffffffcc';
        for (let j = 0; j < 24; j++) { const x = (j * 89 + this.time * 25) % 1000, y = (j * 53 + this.time * 40) % 610; ctx.fillRect(x, y, 3, 3); ctx.fillRect(x - 3, y + 1, 9, 1); ctx.fillRect(x + 1, y - 3, 1, 9); }
        ctx.restore();
      }
    }

    // Particles
    for (const f of this.bramFx || []) {
      const at = this.project(f.x, f.r, f.z);
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life); ctx.fillStyle = f.color; ctx.fillRect(at.x - f.size / 2, at.y - f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;

    // NPC speech bubbles
    for (const b of this.bramBubbles || []) {
      ctx.font = 'bold 12px sans-serif';
      const w = Math.max(ctx.measureText(b.text).width, ctx.measureText(b.name).width) + 20;
      panel(ctx, b.x - w / 2, b.y - 44, w, 38, '#fffaf0');
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.moveTo(b.x - 6, b.y - 7); ctx.lineTo(b.x + 6, b.y - 7); ctx.lineTo(b.x, b.y + 2); ctx.fill();
      ctx.fillStyle = '#c89648'; ctx.font = 'bold 10px sans-serif'; ctx.fillText(b.name, b.x, b.y - 30);
      ctx.fillStyle = '#233e43'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(b.text, b.x, b.y - 14);
    }
    if (this.bramBubbles) this.bramBubbles.length = 0;

    // Header banner
    ctx.font = 'bold 16px sans-serif';
    const header = this.bramFreeze > 0 ? `PAUZEBEL · alles staat stil · ${this.bramFreeze.toFixed(1)} s`
      : this.bramDash ? 'SKATEBOARD · Bram sjeest door de gang!'
      : this.bestRow < 50 ? `BRAMS SCHOOL · ${ZONES[zoneOf(this.row)].name} · Events vanaf 50 m · ★ ${this.bramStarCount || 0}`
      : `BRAMS SCHOOL · ${ZONES[zoneOf(this.row)].name} · ★ ${this.bramStarCount || 0} · Blijf alert!`;
    const hw = Math.max(430, ctx.measureText(header).width + 40);
    panel(ctx, 500 - hw / 2, 12, hw, 36, '#233e43'); ctx.fillStyle = '#fff0c8';
    ctx.fillText(header, 500, 36);

    if (ev) {
      const urgent = ev.age < ev.hitAt;
      const s = urgent && !this.reducedMotion ? 1 + Math.sin(ev.age * 12) * 0.03 : 1;
      ctx.save(); ctx.translate(500, 89); ctx.scale(s, s);
      panel(ctx, -290, -23, 580, 46, urgent ? '#8f2f27' : '#233e43');
      ctx.fillStyle = '#fff0c8'; ctx.font = 'bold 16px sans-serif';
      ctx.fillText(EVENT_TEXT[ev.type] + (urgent ? `  ${(ev.hitAt - ev.age).toFixed(1)}s` : ''), 0, 6);
      ctx.restore();
    }
    if (sc && sc.text) {
      const y = ev ? 132 : 72;
      ctx.save(); ctx.globalAlpha = Math.min(1, sc.age * 4, (sc.dur - sc.age) * 3);
      ctx.font = 'bold 14px sans-serif';
      const w = ctx.measureText(sc.text).width + 36;
      panel(ctx, 500 - w / 2, y, w, 30, sc.type === 'firedrill' ? '#b8322a' : sc.type === 'party' ? '#8d4fb0' : '#3d5f66');
      ctx.fillStyle = '#fff8e4'; ctx.fillText(sc.text, 500, y + 20); ctx.restore();
    }

    // Skill pop-up text
    if (this.bramPop) {
      const pp = this.bramPop, k = pp.age / 1.3;
      const s = this.reducedMotion ? 1 : k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, (k - 0.15));
      ctx.save(); ctx.translate(500, 250); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
      ctx.font = 'bold 52px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#233e43'; ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color; ctx.fillText(pp.text, 0, 0);
      ctx.font = 'bold 18px sans-serif'; ctx.lineWidth = 5; ctx.strokeText(pp.sub, 0, 30); ctx.fillStyle = '#fff8e4'; ctx.fillText(pp.sub, 0, 30);
      ctx.restore();
    }
    ctx.restore();
  };
}

// Original eight-bar school-day waltz: felt-like piano, glockenspiel and soft bass.
// Uses the game's existing AudioContext and sound preference; cleanup silences all voices.
export function startSchoolMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.055;
  master.connect(context.destination);
  const voices = new Set();
  const melody = [72,76,79,76,74,72, 74,77,81,79,77,74,
    76,79,84,83,79,76, 74,71,67,71,74,79,
    72,76,79,84,79,76, 77,81,84,81,79,77,
    76,79,83,79,74,71, 72,76,79,76,72,null];
  const roots = [48,53,48,55,48,53,55,48];
  let step = 0, next = context.currentTime + 0.04;
  const note = (pitch, when, duration, volume, type) => {
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((pitch-69)/12);
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(volume,when+0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001,when+duration);
    oscillator.connect(gain); gain.connect(master); voices.add(oscillator);
    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(when); oscillator.stop(when+duration+0.02);
  };
  const schedule = () => {
    while(next < context.currentTime + 0.18) {
      const pitch=melody[step%melody.length];
      if(pitch !== null) {
        note(pitch,next,0.48,0.45,'triangle');
        if(step%3===0) note(pitch+12,next,0.7,0.12,'sine');
      }
      if(step%6===0) {
        const root=roots[Math.floor(step/6)%roots.length];
        note(root,next,0.9,0.5,'sine');
        for(const interval of [12,19]) note(root+interval,next+0.31,0.55,0.12,'triangle');
      }
      step++; next+=0.3125;
    }
  };
  schedule();
  const timer=window.setInterval(schedule,80);
  return () => {
    window.clearInterval(timer);
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0,context.currentTime,0.012);
    for(const voice of voices) { try { voice.stop(context.currentTime+0.05); } catch {} }
    window.setTimeout(() => master.disconnect(),80);
  };
}
