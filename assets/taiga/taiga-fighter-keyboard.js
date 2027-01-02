// CLACK CITY · de keyboard-arena. Simulatie (diepte, toetsen breken) + tekenwerk + map-roulette.
// De simulatie blijft 2D (x,y); f.z (-1 achter .. 1 voor) is alleen de rij op het toetsenbord.
import { ARENA, PHYS, COMBAT, W, H } from './taiga-fighter-config.js';

const IMG = typeof Image !== 'undefined' ? new Image() : null;
if (IMG) IMG.src = new URL('./keyboard-map.png', import.meta.url).href;
export const keyboardReady = () => new Promise((ok) => { if (!IMG || IMG.complete) return ok(); IMG.onload = IMG.onerror = () => ok(); });

/* ---- toetsen, gemeten in de foto (meetraster: uitsnede vanaf 240,390, schaal 1.206) ---- */
const ROWS = [ // [x0,x1,y0,y1] van voor naar achter
  [[35,160,232,295],[168,240,222,290],[250,350,212,285],[365,470,208,280],[488,815,190,262],[810,955,177,248],[950,1045,175,240],[1040,1150,170,235],[1158,1240,170,225],[1240,1315,163,220],[1315,1405,160,215]],
  [[35,215,190,232],[225,300,182,225],[308,385,180,220],[395,475,175,213],[485,560,168,210],[570,655,165,205],[665,735,160,200],[740,815,158,197],[820,890,155,190],[905,1130,142,172],[1210,1285,145,175],[1408,1525,148,205]],
  [[45,210,155,188],[220,300,150,185],[305,385,148,182],[400,470,143,175],[485,560,140,172],[570,640,137,167],[645,715,133,165],[725,790,128,160],[795,860,125,157],[865,940,120,152],[950,1095,115,145]],
  [[50,190,125,155],[195,280,117,150],[285,365,113,145],[375,445,108,142],[450,525,103,138],[535,600,100,132],[610,690,97,128],[700,770,95,125],[835,905,90,120],[915,985,88,118],[1090,1165,85,130],[1170,1235,82,128],[1240,1305,80,128],[1360,1445,95,140]],
  [[140,215,90,118],[230,310,87,115],[315,390,80,112],[405,475,72,105],[480,545,65,98],[550,615,62,92],[620,670,58,88],[675,725,55,82],[730,790,50,80],[800,855,52,80],[860,925,55,85],[990,1045,52,75],[1050,1110,38,65],[1120,1170,36,62],[1180,1240,33,60],[1285,1345,40,70],[1350,1420,40,70]],
];
const CROP = 98.5, K = W / 1577;
export const KEYS = ROWS.flat().map(([a, b, c, d]) => {
  const sx = 240 + a / 1.206, sy = 390 + c / 1.206, sw = (b - a) / 1.206, sh = (d - c) / 1.206;
  return { sx, sy, sw, sh, x: (sx - CROP) * K, y: sy * K, w: sw * K, h: sh * K };
});
const SPACE = 4;
export const LANE = 0.55, XMIN = 66, XMAX = 404;
/** schermverschuiving t.o.v. de platte simulatievloer: rij + schuinte van het toetsenbord */
export const offY = (x, z) => z * 17 + (240 - x) * 0.05;
export const scaleZ = (z) => 1 + z * 0.1;
export function keyAt(x, z) {
  const y = ARENA.platforms[0].y + offY(x, z) - 2;
  let best = -1, bd = 14;
  KEYS.forEach((k, i) => { const d = Math.hypot(Math.max(k.x - x, 0, x - k.x - k.w), Math.max(k.y - y, 0, y - k.y - k.h)) + Math.hypot(x - k.x - k.w / 2, y - k.y - k.h / 2) * 0.01; if (d < bd) { bd = d; best = i; } });
  return best;
}

/* ---------------- simulatie ---------------- */
export const kbLane = (a, b) => !ARENA.depth || (!b.depthWalk && Math.abs((a.z || 0) - (b.z || 0)) <= LANE);
export const kbMethods = {
  /** W/S: over de rijen lopen. Zolang je echt beweegt ben je niet te raken. */
  kbDepth(f, dt) {
    if (!ARENA.depth) return;
    let dz = f.in.z || 0;
    if (!f.human) { const o = this.nearestEnemy(f); dz = o && Math.abs(o.x - f.x) > 45 && Math.abs(o.z - f.z) > 0.4 ? Math.sign(o.z - f.z) : 0; }
    if (!dz || !f.grounded || f.act || f.hitstun > 0 || f.stun > 0) return;
    const z = Math.max(-1, Math.min(1, f.z + dz * dt * (f.human ? 2.2 : 1.4)));
    if (z === f.z) return;                          // tegen de rand: niet onkwetsbaar
    f.z = z; f.depthWalk = dz; f.invuln = Math.max(f.invuln, dt * 2);
  },
  kbSpeed(f) { return ARENA.depth && f.grounded && this.kbBroken.has(keyAt(f.x, f.z)) ? 0.75 : 1; },
  /** spatiebalk veert: hoger springen */
  kbJump(f) { if (!ARENA.depth || keyAt(f.x, f.z) !== SPACE || this.kbBroken.has(SPACE)) return 1; this.emit('kb', 'kbSpring'); return 1.28; },
  kbBreak(f, big) {
    const i = keyAt(f.x, f.z); if (i < 0) return;
    const k = KEYS[i], y = ARENA.platforms[0].y + offY(f.x, f.z);
    this.kbWaves.push({ x: f.x, y, t: this.time });
    if (this.kbWaves.length > 4) this.kbWaves.shift();
    if (!this.kbBroken.has(i)) { this.kbBroken.add(i); this.emit('kb', 'kbCrack'); }
    if (big) for (const n of [keyAt(f.x - k.w, f.z), keyAt(f.x + k.w, f.z)]) if (n >= 0) this.kbBroken.add(n);
    // rondvliegende keycap-scherven (fx-coördinaten: de renderer telt de rijverschuiving erbij op)
    this.fx.burst(f.x, ARENA.platforms[0].y - 2, '#3a2348', 10, 90, 0.6, 3);
    this.fx.burst(f.x, ARENA.platforms[0].y - 2, '#ff5ae0', 6, 110, 0.4, 2);
    this.fx.shake = Math.max(this.fx.shake, 5);
  },
  kbStep(dt) {
    if (!ARENA.depth) return;
    const floor = ARENA.platforms[0].y;
    for (const f of this.fighters) {
      if (f.held) f.z = f.held.z;
      if (!f.alive) { f.kbMem = null; continue; }
      // arena-grens: nooit van het toetsenbord af
      const min = XMIN - f.z * 8;
      if (f.x < min) { f.x = min; if (f.vx < 0) f.vx = 0; }
      if (f.x > XMAX) { f.x = XMAX; if (f.vx > 0) f.vx = 0; }
      if (f.y < -60) { f.y = -60; if (f.vy < 0) f.vy = 0; }      // ook niet via de bovenkant eruit
      if (f.y > floor && !f.held) { f.y = floor; f.vy = 0; f.grounded = true; f.plat = ARENA.platforms[0]; }
      const m = f.kbMem || (f.kbMem = { dmg: f.damage, armed: 0, vy: 0, air: false, step: 0, held: false });
      const hurt = f.damage - m.dmg; m.dmg = f.damage;
      if (hurt >= 9) m.armed = 1.2;                // zware klap, worp of slam
      if (m.held && !f.held) m.armed = 1.2;
      m.held = !!f.held; m.armed = Math.max(0, m.armed - dt);
      if (!f.grounded) { m.air = true; m.vy = Math.max(m.vy, f.vy); continue; }
      if (m.armed > 0 && !f.held && (m.air || hurt >= 12)) { this.kbBreak(f, hurt >= 14 || m.vy > 380); m.armed = 0; }
      else if (m.air) { this.emit('kb', 'kbThock'); if (m.vy > 380) this.kbWaves.push({ x: f.x, y: floor + offY(f.x, f.z), t: this.time }); if (this.kbWaves.length > 4) this.kbWaves.shift(); }
      else if (Math.abs(f.vx) > 20 || f.depthWalk) { m.step -= dt; if (m.step <= 0) { m.step = 0.17; this.emit('kb', 'kbClick'); } }
      m.air = false; m.vy = 0;
    }
  },
};

/* ---------------- tekenen ---------------- */
export function drawKeyboard(g, game) {
  g.save(); g.imageSmoothingEnabled = true;
  g.fillStyle = '#160a24'; g.fillRect(-60, -60, W + 120, H + 120);
  if (IMG && IMG.naturalWidth) g.drawImage(IMG, CROP, 0, 1577, 887, 0, 0, W, H);
  const press = game.kbPress || (game.kbPress = new Array(KEYS.length).fill(0));
  const want = new Array(KEYS.length).fill(0);
  for (const f of game.fighters) if (f.alive && f.grounded && !f.held) { const i = keyAt(f.x, f.z); if (i >= 0) want[i] = 1; }
  for (const w of game.kbWaves) { const age = game.time - w.t; if (age < 0.5) KEYS.forEach((k, i) => { const d = Math.hypot(k.x + k.w / 2 - w.x, k.y + k.h / 2 - w.y); if (Math.abs(d - age * 150) < 12) want[i] = Math.max(want[i], 0.6 * (1 - age * 2)); }); }
  KEYS.forEach((k, i) => {
    press[i] += (want[i] - press[i]) * 0.35;
    const broken = game.kbBroken.has(i), p = press[i];
    if (!broken && p < 0.04) return;
    g.save(); g.beginPath(); g.rect(k.x, k.y, k.w, k.h + 2); g.clip();
    g.fillStyle = '#14081f'; g.fillRect(k.x, k.y, k.w, k.h + 2);
    const drop = broken ? k.h * 0.35 : p * Math.max(2, k.h * 0.22);
    if (IMG && IMG.naturalWidth) g.drawImage(IMG, k.sx, k.sy, k.sw, k.sh, k.x, k.y + drop, k.w, k.h);
    g.fillStyle = `rgba(255,80,220,${broken ? 0.18 : p * 0.22})`; g.fillRect(k.x, k.y + drop, k.w, k.h);
    if (broken) {
      const cx = k.x + k.w * (0.35 + (i % 3) * 0.15), cy = k.y + k.h * 0.55;
      g.strokeStyle = '#05020a'; g.lineWidth = 1.2; g.beginPath();
      for (let j = 0; j < 5; j++) { const a = j * 1.26 + i; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 3); g.lineTo(cx + Math.cos(a + 0.4) * k.w * 0.6, cy + Math.sin(a + 0.4) * k.h * 0.6); }
      g.stroke(); g.strokeStyle = '#ff8af0'; g.lineWidth = 0.4; g.stroke();
    }
    g.restore();
  });
  g.restore();
}

/* ---------------- map-roulette (zelfde step()-vorm als FightLoad) ---------------- */
export class MapPick {
  /** nightLayers: de canvaslagen van THE LAST NIGHT; map: 'night' | 'keyboard' (al gekozen) */
  constructor(canvas, nightLayers, map, onTick) {
    this.cv = canvas; this.win = map === 'keyboard' ? 1 : 0; this.layers = nightLayers; this.t = 0; this.last = -1; this.onTick = onTick;
    canvas.width = 640; canvas.height = 360; this.step(0);
  }
  step(dt) {
    this.t += dt;
    const g = this.cv.getContext('2d'), u = Math.min(1, this.t / 2.4), done = u >= 1;
    const n = Math.floor((10 + this.win) * (1 - (1 - u) ** 3)), sel = done ? this.win : n % 2;
    if (sel !== this.last) { this.last = sel; this.onTick?.(); }
    g.fillStyle = '#0d0716'; g.fillRect(0, 0, 640, 360);
    g.textAlign = 'center'; g.font = 'bold 22px monospace'; g.fillStyle = '#fff';
    g.fillText(done ? 'STAGE SELECTED' : 'CHOOSING A STAGE…', 320, 50);
    ['THE LAST NIGHT', 'CLACK CITY'].forEach((name, i) => {
      const x = 30 + i * 310, y = 100, on = sel === i;
      g.save(); g.globalAlpha = on ? 1 : 0.35;
      if (i === 0) for (const l of this.layers) g.drawImage(l, x, y, 270, 152);
      else if (IMG && IMG.naturalWidth) g.drawImage(IMG, CROP, 0, 1577, 887, x, y, 270, 152);
      g.lineWidth = on ? 6 : 2; g.strokeStyle = on ? '#ff5ae0' : '#555'; g.strokeRect(x, y, 270, 152);
      g.fillStyle = '#fff'; g.font = 'bold 18px monospace'; g.fillText(name, x + 135, y + 190); g.restore();
    });
    return this.t >= 3.4;
  }
}
