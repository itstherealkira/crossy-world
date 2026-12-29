// SALLY · The Night Driver. J = 8-hit combo, K = Car Summon (drive with A/D), U = Garganta, O = Alien Abduction (150%+).
// Frames come from her own J-combo sheet (sally-frames.png); the slash, crescent, Garganta and ship art are the supplied images.
// Simulation (sallyMethods) is deterministic: only Math.random inside the step, never anything from the drawing side.
import { ARENA } from './taiga-fighter-config.js';
import * as X from './taiga-fighter-pix.js';

const { clamp, mix, ease } = X;
const TAU = Math.PI * 2;
const TEAL = '#38e6ea', TEAL2 = '#1d8892', DARK = '#0b1a22';

/* ---------------- moves (J) ---------------- */
const mv = (row, dmg, kb, ang, lift, x, y, w, h, extra = {}) => ({ anim: 'sl' + row, dmg, kb, ang, lift, hit: { x, y, w, h }, t: [0.09, 0.07, 0.15], chainWindow: 0.55, lunge: 46, sfx: 'punch', slide: true, fxp: 0, ...extra });
export const SALLY_MOVES = {
  sa1: mv(0, 3, 10, 6, 0, -2, -37, 30, 16),                                    // jab
  sa2: mv(1, 3, 12, 6, 0, -2, -37, 33, 16),                        // cross
  sa3: mv(2, 4, 12, 8, 0, -4, -40, 33, 20, { sfx: 'punchHeavy' }),             // hook
  sa4: mv(3, 4, 14, 80, 80, -4, -52, 31, 42, { sfx: 'punchHeavy' }),   // uppercut
  sa5: mv(4, 3, 10, 8, 0, -4, -40, 29, 22),                                    // elbow
  sa6: mv(5, 4, 14, 40, 60, -4, -34, 30, 26, { sfx: 'kick' }),                 // knee
  sa7: mv(6, 4, 16, 10, 0, -2, -34, 37, 22, { sfx: 'kick' }),          // front kick
  sa8: mv(7, 8, 200, 48, 220, -10, -46, 48, 36, { t: [0.13, 0.09, 0.26], lunge: 58, sfx: 'kickHeavy', fxp: 3 }),   // spinning backfist
};
export const SALLY = {
  car: { cd: 8, form: 0.6, board: 0.24, life: 5, speed: 215, accel: 620, dmg: 18, half: 34 },
  rift: { cd: 10, whiffCd: 2.2, range: 42, open: 0.4, toss: 0.75, shut: 1.08, away: 1.45, fall: 1.75, dmg: 12 },
};

/* ================================================================= simulation */
import { sallyCineMethods } from './taiga-fighter-sally-fin.js';
export const sallyMethods = {
  ...sallyCineMethods,
  sallyActions(f) {
    const I = f.in, a = f.act, free = !a;
    if (I.buf.fin && free) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    if (I.buf.kick && free && f.grounded && !(f.cd.slK > 0)) { delete I.buf.kick; this.sallySummon(f); return; }
    if (I.buf.sk1 && free && !(f.cd.slU > 0)) { delete I.buf.sk1; f.act = { type: 'sally', kind: 'reach', anim: 'slReach', t: 0 }; this.emit('sfx', 'slSwish'); return; }
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    f.slStep = this.time - (f.slLast ?? -9) < 0.9 ? ((f.slStep || 0) + 1) % 8 : 0; f.slLast = this.time;
    this.startMove(f, 'sa' + (f.slStep + 1));
  },

  sallySummon(f) {
    const p = f.plat || ARENA.platforms[0], h = SALLY.car.half;
    const x = clamp(f.x + f.dir * (h + 14), p.x1 + h - 8, p.x2 - h + 8);
    const car = { owner: f, x, y: f.y, vx: 0, dir: f.dir, plat: p, t: 0, age: 0, state: 'form', fade: 0, hit: new Set(), wheel: 0 };
    f.cd.slK = SALLY.car.cd; f.vx = 0;
    f.act = car.act = { type: 'sally', kind: 'summon', anim: 'slCast', t: 0, car };
    this.scars = this.scars.filter((c) => c.owner !== f); this.scars.push(car);
    this.emit('sfx', 'slCar');
  },

  /** action of Sally herself (K cast/board/drive, U reach/grab) */
  sallyAct(f, a, dt) {
    const T = (a.t += dt);
    if (a.kind === 'summon') {
      if (f.grounded) f.vx = 0;
      if (T >= SALLY.car.form) { a.kind = 'board'; a.anim = 'slHop'; a.t = 0; a.x0 = f.x; this.emit('sfx', 'slDoor'); }
    } else if (a.kind === 'board') {                       // hop into the car
      const u = clamp(a.t / SALLY.car.board, 0, 1); a.hold = true;
      f.x = mix(a.x0, a.car.x, u); f.y = a.car.y - Math.sin(u * Math.PI) * 16; f.vx = f.vy = 0;
      if (u >= 1) { a.kind = 'drive'; a.anim = 'slDrive'; a.t = 0; a.car.state = 'drive'; a.car.age = 0; this.emit('sfx', 'slEngine'); }
    } else if (a.kind === 'drive') {
      a.hold = true; const c = a.car;
      f.x = c.x; f.y = c.y; f.vx = f.vy = 0; f.dir = c.dir; f.grounded = true; f.plat = c.plat; f.jumps = 0;
    } else if (a.kind === 'exit') {                        // hop out again
      a.hold = false; if (T >= 0.22) f.act = null;
    } else if (a.kind === 'reach') {                       // U: reach for the collar
      if (f.grounded) f.vx = 0;
      if (T >= 0.1 && T <= 0.22) {
        const v = this.enemies(f).find((o) => {
          const dx = (o.x - f.x) * f.dir;
          return o.invuln <= 0 && !o.held && !o.sallyVoid && !(o.liya && (o.liya.armor || o.liya.form === 'titan')) && dx > -8 && dx < SALLY.rift.range && Math.abs(o.y - f.y) < 28;
        });
        if (v) this.sallyGrab(f, v, a);
      }
      if (a.kind === 'reach' && T > 0.4) { f.cd.slU = SALLY.rift.whiffCd; f.act = null; }
    } else if (a.kind === 'grab') {
      f.vx = 0; const r = a.rift;
      a.anim = r.t < SALLY.rift.toss * 0.6 ? 'slGrab' : r.t < SALLY.rift.shut ? 'slThrow' : 'slSide';
      if (r.t >= SALLY.rift.shut) f.act = null;
    }
  },

  sallyGrab(f, v, a) {
    if (v.act) this.cancelAct(v);
    v.act = null; v.stun = 0; v.hitstun = 0; v.knock = null; v.sit = null; v.showNote = false; v.alpha = 1; v.spin = 0; v.chain = null;
    // exit spot: a random place on the ground or on a platform, away from where the grab happens
    let ex = 240, ey = ARENA.platforms[0].y, plat = ARENA.platforms[0];
    for (let i = 0; i < 12; i++) {
      plat = ARENA.platforms[Math.floor(Math.random() * ARENA.platforms.length)];
      ex = plat.x1 + 16 + Math.random() * (plat.x2 - plat.x1 - 32); ey = plat.y;
      if (Math.hypot(ex - f.x, ey - f.y) > 80) break;
    }
    const rift = { owner: f, victim: v, t: 0, gx: v.x, gy: v.y, rx: f.x + f.dir * 36, ry: f.y - 27, dir: f.dir, ex, ey, plat, x: v.x, y: v.y, vy: 0, phase: 'grab', bounced: false, sitT: 0 };
    v.sallyVoid = rift; v.vx = v.vy = 0; v.dir = -f.dir; v.invuln = 0.2; v.grounded = false; v.plat = null; v.kbSpeed = 0;
    this.rifts.push(rift);
    f.cd.slU = SALLY.rift.cd; a.kind = 'grab'; a.rift = rift; a.anim = 'slGrab'; a.t = 0;
    this.freeze = Math.max(this.freeze, 0.08); this.fx.shake = Math.max(this.fx.shake, 3);
    this.emit('sfx', 'slRift');
  },

  updateSally(dt) {
    for (const f of this.fighters) if (f.sallyDown && f.alive && !f.sallyVoid) {          // run over by the car: lands flat
      if (f.grounded && f.hitstun <= 0.3) { f.sallyDown = false; f.stun = 0.85; f.stunKind = 'slam'; f.hitstun = 0; f.vx = 0; this.fx.burst(f.x, f.y - 2, '#b7b9c4', 8, 60, 0.45, 2, 40); }
    }
    for (const c of this.scars) this.sallyCar(c, dt);
    this.scars = this.scars.filter((c) => !c.done);
    for (const r of this.rifts) this.sallyRift(r, dt);
    this.rifts = this.rifts.filter((r) => !r.done);
  },

  sallyCar(c, dt) {
    const C = SALLY.car, f = c.owner, fx = this.fx; c.t += dt;
    const mine = f.act && f.act === c.act && f.alive;
    if (c.state === 'fade') { c.fade += dt; c.x += c.vx * dt; c.vx *= 0.9; if (c.fade > 0.35) c.done = true; return; }
    const stop = (eject) => {
      c.state = 'fade'; c.fade = 0;
      if (eject && f.act === c.act) { f.act = { type: 'sally', kind: 'exit', anim: 'slHop', t: 0 }; f.x = clamp(c.x - c.dir * 8, c.plat.x1 + 6, c.plat.x2 - 6); f.y = c.y; f.vy = -170; f.grounded = false; f.plat = null; }
      this.emit('sfx', 'slCarOff');
    };
    if (!mine) { stop(false); return; }                    // Sally got hit or grabbed: the car dissolves
    if (c.state !== 'drive') return;
    c.age += dt;
    const want = clamp(f.in.x, -1, 1) * C.speed * (Math.sign(f.in.x) === -c.dir ? 0.7 : 1);
    c.vx += clamp(want - c.vx, -C.accel * dt, C.accel * dt);
    const lo = c.plat.x1 + C.half - 10, hi = c.plat.x2 - C.half + 10, nx = c.x + c.vx * dt;
    c.x = clamp(nx, lo, Math.max(lo, hi)); if (c.x !== nx) c.vx = 0;          // never drives off its platform
    c.wheel += c.vx * dt / 6; f.x = c.x;
    if (Math.abs(c.vx) > 60) {
      const back = c.x - Math.sign(c.vx) * 30;
      if (Math.random() < 0.55) fx.parts.push({ puff: true, x: back, y: c.y - 3, vx: -c.vx * 0.15, vy: -rnd(6, 22), life: 0.4, max: 0.4, color: '#a9a7b6', size: 2.4, grav: -10 });
      if (Math.floor(c.age * 7) !== Math.floor((c.age - dt) * 7)) this.emit('sfx', 'slEngine');
      for (const v of this.fighters) {
        if (v === f || !v.alive || v.held || v.sallyVoid || v.invuln > 0 || c.hit.has(v)) continue;
        const h = v.hurtbox();
        if (h.x < c.x + C.half && h.x + h.w > c.x - C.half && h.y < c.y && h.y + h.h > c.y - 30) {
          c.hit.add(v); const d = Math.sign(c.vx), hx = c.x + d * C.half, hy = c.y - 18;
          this.applyHit(f, v, { dmg: C.dmg * (f.diff.dmg || 1), kb: 240, ang: 58, lift: 280, dir: d, sfx: 'slCrash', fxp: 3 }, hx, hy);
          v.sallyDown = !v.koing; v.hitstun = Math.max(v.hitstun, 0.45);
          fx.sally.push({ k: 'crash', x: hx, y: hy, t: 0, life: 0.45, dir: d });
          fx.burst(hx, c.y - 2, '#b7b9c4', 14, 90, 0.6, 2, 80); fx.shake = 9; this.freeze = Math.max(this.freeze, 0.14);
          fx.text('CRASH!', v.x, v.y - 50, { color: TEAL, size: 10, vy: -24, life: 0.8 });
          this.emit('sfx', 'slCrash');
          c.hitT = c.age; c.vx *= 0.45;
        }
      }
    }
    if ((c.hitT != null && c.age - c.hitT > 0.35) || c.age > C.life) stop(true);
  },

  sallyRift(r, dt) {
    const R = SALLY.rift, v = r.victim, f = r.owner, fx = this.fx; const T = (r.t += dt);
    const free = () => { if (v.sallyVoid === r) v.sallyVoid = null; };
    if (!v.alive || v.sallyVoid !== r) { free(); r.done = true; return; }
    if (T < R.shut && (!f.act || f.act.rift !== r)) {      // Sally interrupted before the throw finished: let go
      free(); v.x = r.x; v.y = r.gy; v.vy = -90; v.invuln = 0.3; r.done = true; return;
    }
    if (r.phase !== 'sit') v.invuln = 0.2;
    if (T < R.toss) {                                      // lifted by the collar, then thrown
      const lift = ease(T / R.open), toss = ease((T - R.open) / (R.toss - R.open));
      r.x = mix(mix(r.gx, f.x + r.dir * 22, lift), r.rx + r.dir * 4, toss);
      r.y = mix(mix(r.gy, f.y - 7, lift), r.ry + 16, toss) - Math.sin(toss * Math.PI) * 9;
      v.x = r.x; v.y = r.y;
    } else if (T < R.away) {
      if (T - dt < R.toss) { this.emit('sfx', 'slRiftShut'); }
      v.x = r.rx; v.y = r.ry + 16;
    } else if (r.phase === 'grab') {
      v.x = r.ex; v.y = r.ey - 44;
      if (T - dt < R.away) this.emit('sfx', 'slRift');
      if (T >= R.fall) { r.phase = 'fall'; r.vy = 40; v.dir = r.ex < 240 ? 1 : -1; }
    } else if (r.phase === 'fall') {
      r.vy += 900 * dt; v.y += r.vy * dt; v.x = r.ex;
      if (v.y >= r.ey) {
        v.y = r.ey;
        if (!r.bounced) {                                  // lands on the backside, one small bounce
          r.bounced = true; r.vy = -110;
          v.damage = Math.min(200, v.damage + R.dmg * (f.diff.dmg || 1));
          fx.text(String(Math.round(R.dmg)), v.x, v.y - 34, { color: '#ffd24a', size: 7, vy: -30, life: 0.6 });
          fx.burst(v.x, v.y - 2, '#b7b9c4', 10, 70, 0.45, 2, 60); fx.shake = 4; this.emit('thud', v); this.emit('sfx', 'thud');
          this.checkKO(v, f); if (v.koing) { free(); r.done = true; }
        } else { r.phase = 'sit'; r.sitT = 0; v.grounded = true; v.plat = r.plat; v.invuln = 0; fx.burst(v.x, v.y - 1, '#b7b9c4', 5, 40, 0.3, 1, 40); }
      }
    } else {                                               // sits for a moment
      r.sitT += dt; v.x = r.ex; v.y = r.ey; v.grounded = true; v.plat = r.plat;
      if (v.hitstun > 0 || r.sitT > 0.65) { free(); v.invuln = Math.max(v.invuln, v.hitstun > 0 ? 0 : 0.35); r.done = true; }
    }
    v.px = v.x; v.py = v.y;
  },
};
const rnd = (a, b) => a + Math.random() * (b - a);

/* ================================================================= drawing */
const IMG = {};
if (typeof Image !== 'undefined') for (const n of ['frames', 'xmas-frames', 'slash', 'crescent', 'garganta', 'ufo', 'side']) { IMG[n] = new Image(); IMG[n].src = new URL(`./sally-${n}.png`, import.meta.url).href; }
export const sallyImg = IMG;
const ok = (i) => i && i.complete && i.naturalWidth;
const CW = 220, CH = 180, AX = 90, AY = 170;
function cell(g, k, xmas) { const q = xmas && ok(IMG['xmas-frames']) ? 2 : 1; g.drawImage(q === 2 ? IMG['xmas-frames'] : IMG.frames, (k % 8) * CW * q, Math.floor(k / 8) * CH * q, CW * q, CH * q, -AX / 3, -AY / 3, CW / 3, CH / 3); }

/** frame of the sheet for move `row` at move time t: wind-up, start, strike, impact (+VFX), recover */
export function comboFrame(row, t) {
  const [s, c, r] = SALLY_MOVES['sa' + (row + 1)].t;
  const col = t < s * 0.35 ? 0 : t < s * 0.68 ? 1 : t < s ? 2 : t < s + c + r * 0.4 ? 3 : 4;
  return row * 5 + col;
}
function pose(anim, t) {
  const m = /^sl(\d)$/.exec(anim); if (m) return { k: comboFrame(+m[1], t) };
  switch (anim) {
    case 'run': case 'walk': case 'dash': return { k: 40 + Math.floor(t * (anim === 'walk' ? 9 : 14)) % 8 };
    case 'jump': return { k: 26 };
    case 'fall': return { k: 31 };
    case 'land': case 'crouch': return { k: 15 };
    case 'hurt': case 'hit': case 'stunned': return { k: 0, rot: -0.22 };
    case 'knockback': return { k: 1, rot: -0.55 };
    case 'ko': return { k: 0, ko: true };
    case 'block': case 'shield': return { k: 4 };
    case 'victory': return { k: 48, dy: -Math.abs(Math.sin(t * 5)) * 2 };
    case 'slCast': return { k: t < 0.07 ? 0 : t < 0.12 ? 1 : 2 };       // hand raise (her own jab arm)
    case 'slReach': return { k: t < 0.04 ? 1 : 2 };
    case 'slGrab': return { k: 3 };
    case 'slThrow': return { k: t < 0.55 ? 6 : 8 };
    case 'slHop': return { k: 26 };
    case 'slSide': return { side: true };
    default: return { k: Math.floor(t * 2.4) % 2 };
  }
}
/** crescent strip (7 frames): x,y = centre of the arc */
function crescent(g, i, x, y, scale, rot = 0, alpha = 1) {
  if (!ok(IMG.crescent) || i < 0 || i > 6) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.globalAlpha *= alpha; g.imageSmoothingEnabled = true;
  g.drawImage(IMG.crescent, i * 195, 0, 195, 180, -112, -108, 195, 180); g.restore();
}
/** the big sweeping slash: grows into the swing, then fades. x,y = centre */
function slash(g, x, y, w, u, rot = 0, flip = 1) {
  if (!ok(IMG.slash) || u < 0 || u >= 1) return;
  const k = Math.min(1, 0.72 + u * 1.4); w *= k; const h = w * IMG.slash.height / IMG.slash.width;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, flip); g.globalAlpha *= u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45; g.imageSmoothingEnabled = true;
  g.drawImage(IMG.slash, -w / 2, -h / 2, w, h); g.restore();
}
/** attack VFX per move, locked to the move timer (so it holds during hit stop) */
function swingFx(g, anim, t) {
  const m = /^sl(\d)$/.exec(anim); if (!m) return;
  const row = +m[1], [s] = SALLY_MOVES['sa' + (row + 1)].t, a = t - (s - 0.03);
  if (a < 0 || a > 0.24) return;
  const i = Math.floor(a / 0.032), u = a / 0.24;
  if (row === 0) crescent(g, i, 17, -32, 0.17);                                   // jab
  else if (row === 1) crescent(g, i, 19, -32, 0.23);                              // cross
  else if (row === 2) { slash(g, 8, -31, 50, u, 0.05); crescent(g, i, 16, -31, 0.24); }           // hook
  else if (row === 3) { slash(g, 14, -36, 52, u, -1.25); crescent(g, i, 16, -46, 0.24, -0.9); }   // uppercut
  else if (row === 4) crescent(g, i, 15, -31, 0.2);                               // elbow
  else if (row === 5) { slash(g, 10, -23, 38, u, -0.7); crescent(g, i, 14, -26, 0.2, -0.3); }     // knee
  else if (row === 6) { slash(g, 14, -24, 56, u, -0.12, -1); crescent(g, i, 22, -25, 0.26); }     // front kick
  else { slash(g, 2, -31, 86, u, -0.06); slash(g, -2, -24, 70, u - 0.2, 3.2); crescent(g, i, 24, -34, 0.34); }   // spinning backfist
}
export function drawSally(g, anim, animT, x, y, dir, o = {}) {
  if (!ok(IMG.frames)) return;
  if (anim === 'slDrive') return;                          // she is inside the car (drawn with the car)
  const p = pose(anim, animT);
  g.save(); g.translate(x + (o.dx || 0), y); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  g.imageSmoothingEnabled = false;
  if (p.ko) { g.translate(22, -9); g.rotate(-Math.PI / 2); }
  if (p.rot) { g.translate(0, -20); g.rotate(p.rot); g.translate(0, 20); }
  if (p.dy) g.translate(0, p.dy);
  if (p.side && o.skin === 'xmas') cell(g, 0, true);
  else if (p.side) { if (ok(IMG.side)) g.drawImage(IMG.side, -15, -48, 28 * 2 / 3, 72 * 2 / 3); }
  else cell(g, p.k, o.skin === 'xmas');
  if (!o.ghost && !o.noFx) swingFx(g, anim, animT);
  g.restore();
}

/* ---- car ---- */
const CARW = 76, CARH = 34;
let carBody = null, carLine = null;
function fillPoly(g, pts, col) {
  const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)); g.fillStyle = col;
  for (let y = y0; y < y1; y++) {
    const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay > y + 0.5) !== (by > y + 0.5)) xs.push(ax + (y + 0.5 - ay) / (by - ay) * (bx - ax)); }
    xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1);
  }
}
// side view sedan facing right: bonnet, raked windscreen, two side windows, boot
const HULL = [[2, 28], [1, 20], [4, 16], [15, 15], [24, 4], [29, 2], [46, 2], [51, 4], [61, 14], [71, 17], [75, 20], [75, 27], [72, 29]];
const WIN1 = [[19, 15], [26, 6], [30, 4], [37, 4], [37, 15]], WIN2 = [[40, 4], [47, 4], [50, 6], [58, 15], [40, 15]];
function buildCar() {
  const mk = () => { const c = document.createElement('canvas'); c.width = CARW; c.height = CARH; return c; };
  carBody = mk(); let g = carBody.getContext('2d');
  fillPoly(g, HULL, '#05070c'); fillPoly(g, HULL.map(([x, y]) => [mix(x, 38, 0.035), mix(y, 17, 0.08)]), '#232838');
  fillPoly(g, [[3, 22], [74, 22], [73, 27], [4, 27]], '#151927'); fillPoly(g, [[5, 17], [62, 16], [72, 19], [72, 20], [5, 19]], '#3a4258');
  for (const w of [WIN1, WIN2]) { fillPoly(g, w, '#0f4f5c'); fillPoly(g, w.map(([x, y]) => [x, Math.min(y, 9)]), '#2aa5ad'); }
  g.fillStyle = '#05070c'; g.fillRect(38, 4, 1, 22); g.fillRect(28, 17, 4, 1); g.fillRect(45, 17, 4, 1);
  g.fillStyle = '#eaffff'; g.fillRect(70, 19, 4, 3); g.fillStyle = '#ff5a6a'; g.fillRect(2, 19, 2, 4);
  for (const cx of [17, 58]) { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx, 28, 9, 0, TAU); g.fill(); g.restore(); }
  // teal neon outline, traced around the finished silhouette
  carLine = mk(); g = carLine.getContext('2d');
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(carBody, dx, dy);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = TEAL; g.fillRect(0, 0, CARW, CARH);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(carBody, 0, 0);
}
function wheel(g, cx, cy, a) {
  X.disc(g, '#05070c', cx, cy, 8); X.disc(g, TEAL, cx, cy, 5); X.disc(g, '#10202a', cx, cy, 4); X.disc(g, '#b9f8fa', cx, cy, 1);
  for (let i = 0; i < 4; i++) { const b = a + i * Math.PI / 2; X.line(g, '#6fd9dd', cx, cy, cx + Math.cos(b) * 3.4, cy + Math.sin(b) * 3.4, 1); }
}
function dashed(g, pts, col, phase, on = 4, off = 5) {
  let d = phase; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let j = 0; j < n; j++) { d++; if (d % (on + off) < on) X.px(g, col, mix(ax, bx, j / n), mix(ay, by, j / n)); } }
}
export function drawSallyCar(g, c, time) {
  if (typeof document === 'undefined') return; if (!carBody) buildCar();
  const moving = Math.abs(c.vx) > 40, form = c.state === 'form' ? clamp(c.t / SALLY.car.form, 0, 1) : 1;
  const bob = c.state === 'drive' ? Math.round(Math.sin(time * (moving ? 34 : 14)) * (moving ? 0.8 : 0.5)) : 0;
  const x = Math.round(c.x), y = Math.round(c.y);
  g.save(); g.translate(x, y);
  const fade = c.state === 'fade' ? 1 - c.fade / 0.35 : 1;
  // neon underglow
  if (form > 0.75) { g.globalAlpha = 0.28 * fade; g.fillStyle = TEAL; g.beginPath(); g.ellipse(0, -1, 40, 4, 0, 0, TAU); g.fill(); g.globalAlpha = fade; }
  const s = Math.sign(c.vx) || c.dir;
  if (moving && c.state === 'drive') {                     // speed lines behind the car
    for (let i = 0; i < 6; i++) { const L = 14 + ((i * 11 + Math.floor(time * 30)) % 20), yy = -30 + i * 5.5, x0 = -s * (40 + ((i * 7 + Math.floor(time * 60)) % 12)); g.globalAlpha = 0.75; X.line(g, i % 3 ? TEAL : '#eaffff', x0, yy, x0 - s * L, yy, i % 2 ? 1 : 2); }
    g.globalAlpha = fade;
  }
  g.scale(c.dir, 1); g.translate(0, bob);
  if (c.state === 'drive') {                               // headlight cone
    const gr = g.createLinearGradient(36, 0, 92, 0); gr.addColorStop(0, 'rgba(190,255,255,.42)'); gr.addColorStop(1, 'rgba(190,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(36, -15); g.lineTo(92, -22); g.lineTo(92, -2); g.lineTo(36, -11); g.fill();
  }
  g.translate(-CARW / 2, -CARH - 1);
  g.imageSmoothingEnabled = false;
  if (form < 0.42) {                                       // forming 1: broken outline
    dashed(g, HULL, TEAL, Math.floor(time * 30), 3, 9);
    for (const cx of [17, 58]) X.ring(g, TEAL, cx, 28, 7, 7, 1, 4, time * 20);
  } else if (form < 0.72) {                                // forming 2: outline closes
    dashed(g, HULL, TEAL, Math.floor(time * 30), 9, 2); dashed(g, WIN1, TEAL2, 0, 5, 2); dashed(g, WIN2, TEAL2, 0, 5, 2);
    for (const cx of [17, 58]) X.ring(g, TEAL, cx, 28, 7, 7, 1);
  } else {
    const k = clamp((form - 0.72) / 0.28, 0, 1), w = Math.max(1, Math.round(CARW * k));
    g.drawImage(carBody, 0, 0, w, CARH, 0, 0, w, CARH);
    // Sally behind the side window
    if (c.state === 'drive' && ok(IMG.frames)) {
      g.save(); g.beginPath(); g.moveTo(40, 4); g.lineTo(47, 4); g.lineTo(58, 15); g.lineTo(40, 15); g.closePath(); g.moveTo(19, 15); g.lineTo(26, 5); g.lineTo(37, 4); g.lineTo(37, 15); g.closePath(); g.clip();
      if (c.owner.shop && c.owner.shop.skin === 'xmas') g.drawImage(IMG['xmas-frames'], 80, 24, 180, 180, 33, -2, 23, 23); else g.drawImage(IMG.frames, 40, 26, 90, 76, 33, 1, 23, 19.5); g.restore();
    }
    g.drawImage(carLine, 0, 0);
    wheel(g, 17, 27, c.wheel * c.dir); wheel(g, 58, 27, c.wheel * c.dir);
  }
  if (form < 1) for (let i = 0; i < 14; i++) { const u = (time * 2.2 + i * 0.137) % 1; X.px(g, i % 3 ? TEAL : '#eaffff', (i * 23) % CARW + Math.sin(i) * 3, 30 - u * 40, 2, 2); }
  g.restore();
}

/* ---- Garganta ---- */
/** horizontal rift; open 0..1 */
export function drawRift(g, x, y, w, open, time) {
  if (!ok(IMG.garganta) || open <= 0.01) return;
  const full = w * IMG.garganta.height / IMG.garganta.width;
  const ww = w * Math.min(1, 0.35 + open * 0.9), h = full * open * (1 + Math.sin(time * 23) * 0.04);
  g.save(); g.translate(x, y); g.imageSmoothingEnabled = true;
  g.globalAlpha = 0.3 * open; g.fillStyle = '#8b6cff'; g.beginPath(); g.ellipse(0, 0, ww * 0.46, h * 0.42 + 2, 0, 0, TAU); g.fill();
  g.globalAlpha = 1; g.drawImage(IMG.garganta, -ww / 2, -h / 2, ww, Math.max(2, h));
  for (let i = 0; i < 9; i++) { const u = (time * 1.4 + i * 0.111) % 1, a = i * 2.4; X.px(g, i % 2 ? '#efeaff' : '#3b2f5c', Math.cos(a) * ww * (0.62 - u * 0.4), Math.sin(a) * (h * 0.7 + 7) * (1 - u), 1 + (i % 3 === 0), 1 + (i % 3 === 0)); }
  g.restore();
}

/* snapshot of any fighter (their own idle drawing), used for the black silhouette and the sitting pose */
const SW = 120, SH = 110, FX0 = 60, FY0 = 96, K = 3;
const snaps = new Map();
export function snapshot(draw, v, black) {
  const key = v.id + v.dir + (v.costume || 0) + (v.weapon || '') + (black ? 'b' : '');
  let s = snaps.get(key); if (s && s.done) return s.c;
  if (!s) { s = { c: document.createElement('canvas') }; s.c.width = SW * K; s.c.height = SH * K; snaps.set(key, s); }
  const g = s.c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, SW * K, SH * K);
  g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = false;
  draw(g, v.id, 'idle', 0.1, FX0, FY0, v.dir, { costume: v.costume, noFx: true, skin: v.shop && v.shop.skin });
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (black) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#06040a'; g.fillRect(0, 0, SW * K, SH * K); g.globalCompositeOperation = 'source-over'; }
  s.done = g.getImageData(FX0 * K - 30, FY0 * K - 60, 60, 60).data.some((n, i) => i % 4 === 3 && n > 0);   // images may still be loading
  return s.c;
}
/** draws a snapshot with feet at x,y; rim = thin violet edge so black reads against the night */
export function stamp(g, img, x, y, sc = 1, rot = 0, rim = null) {
  g.save(); g.translate(x, y - 18 * sc); g.rotate(rot); g.scale(sc, sc); g.imageSmoothingEnabled = false;
  if (rim) { g.save(); g.shadowColor = rim; g.shadowBlur = 5; g.drawImage(img, -FX0, -FY0 + 18, SW, SH); g.restore(); }
  g.drawImage(img, -FX0, -FY0 + 18, SW, SH); g.restore();
}
/** generic "landed on the backside" pose built from the victim's own drawing: torso leans back, knees bent, arms behind */
export function sitPose(g, img, v, x, y) {
  const d = v.dir, h = Math.min(v.bh || 40, 46), hip = h * 0.36, knee = hip / 2;
  const part = (y0, y1, px, py, ax, ay, rot) => {        // slice [y0,y1] (heights above feet), pivot (0,py) placed at (ax,ay)
    g.save(); g.translate(ax, ay); g.rotate(rot); g.drawImage(img, 0, (FY0 - y1) * K, SW * K, (y1 - y0) * K, -FX0 - px, -(y1 - py), SW, y1 - y0); g.restore();
  };
  g.save(); g.translate(x, y); g.scale(d, 1); g.imageSmoothingEnabled = false;
  const hipX = -5, hipY = -5;
  // arms behind the body, propping it up (colours taken from the victim)
  const sx = hipX - 9, sy = hipY - h * 0.22;
  for (const o of [2.5, -1]) { X.line(g, '#0b0710', sx + o, sy, sx - 10 + o, -2, 4); X.line(g, v.def.color, sx + o, sy, sx - 5 + o, (sy - 2) / 2, 2); X.line(g, '#c98d6a', sx - 5 + o, (sy - 2) / 2, sx - 10 + o, -2, 2); }
  g.save(); g.scale(d, 1);                                 // the snapshot already faces d: undo the mirror
  const u = (n) => n * d;
  part(knee, hip, 0, hip, u(hipX), hipY, u(-1.95));       // thighs up and forward
  const kx = hipX + Math.sin(1.95) * (hip - knee), ky = hipY + Math.cos(1.95) * (hip - knee);
  part(0, knee, 0, knee, u(kx), ky, u(-0.45));            // shins back down to the floor
  part(hip, SH - (SH - FY0), 0, hip, u(hipX), hipY, u(-0.42));    // torso + head lean back
  g.restore(); g.restore();
}
/** replaces the normal fighter drawing while someone is in the Garganta */
export function drawSallyVictim(g, v, draw, time) {
  const r = v.sallyVoid, R = SALLY.rift; if (!r) return;
  const T = r.t;
  if (T < R.toss) {                                        // black silhouette, lifted and thrown in
    const toss = ease((T - R.open) / (R.toss - R.open));
    stamp(g, snapshot(draw, v, true), r.x, r.y, 1 - toss * 0.72, -r.dir * toss * 1.5, '#b9a6ff');
  } else if (r.phase === 'sit' || r.bounced) sitPose(g, snapshot(draw, v, false), v, v.x, v.y);
  else if (T >= R.away) {                                  // drops down out of the horizontal rift
    g.save(); g.beginPath(); g.rect(v.x - 60, r.ey - 52, 120, 200); g.clip();
    stamp(g, snapshot(draw, v, false), v.x, v.y, 1, -v.dir * 0.3); g.restore();
  }
}
/** the two rift openings (entry drawn behind the victim, exit too) */
export function drawRifts(g, game, time) {
  const R = SALLY.rift;
  for (const r of game.rifts || []) {
    const T = r.t;
    if (T < R.away - 0.1) {                                // entry: opens, takes the victim, half shuts, shuts
      const open = T < R.open ? ease(T / R.open) : T < R.toss ? 1 : T < R.shut ? mix(0.55, 0.3, ease((T - R.toss) / (R.shut - R.toss))) : 0.3 * (1 - ease((T - R.shut) / 0.22));
      drawRift(g, r.rx, r.ry, 72, open, time);
    } else {                                               // exit: opens above the landing spot and closes again
      const close = r.phase === 'sit' ? 1 - ease(r.sitT / 0.35) : r.bounced ? 0.75 : 1;
      drawRift(g, r.ex, r.ey - 52, 66, ease((T - (R.away - 0.1)) / 0.25) * close, time);
    }
  }
}
/** hit sparks of Sally (after the fighters) */
export function drawSallyFx(g, fx) {
  for (const e of fx.sally || []) {
    const u = e.t / e.life;
    g.save(); g.translate(e.x, e.y); g.scale(e.dir, 1);
    if (e.k === 'hit') {                                   // star burst from the crescent strip
      crescent(g, 4 + Math.floor(u * 3), 4, 0, e.size || 0.26);
      if (u < 0.35) { X.disc(g, '#ffffff', 0, 0, 4 * (1 - u / 0.35) + 1); }
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, d = 5 + u * 22; X.px(g, i % 2 ? TEAL : '#eaffff', Math.cos(a) * d, Math.sin(a) * d, u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1); }
    } else {                                               // car impact
      crescent(g, 4, 6, 0, 0.6, 0, 1 - u);
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.2, a0 = 5 + u * 28, a1 = a0 + (i % 2 ? 11 : 20) * (1 - u); X.line(g, TEAL, Math.cos(a) * a0, Math.sin(a) * a0, Math.cos(a) * a1, Math.sin(a) * a1, u < 0.5 ? 3 : 2); X.line(g, '#ffffff', Math.cos(a) * a0, Math.sin(a) * a0, Math.cos(a) * (a0 + a1) / 2, Math.sin(a) * (a0 + a1) / 2, 1); }
      slash(g, 16, -20, 66, u, -0.75);
    }
    g.restore();
  }
}
