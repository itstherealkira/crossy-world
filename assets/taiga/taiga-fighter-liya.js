// Taiga · THE LAST NIGHT — Liya's game logic (DOM-free, mixed into FightGame.prototype by the core):
// J 4-punch combo -> toy car (Y, max 2 throws) -> uppercut -> follow-up window -> special combo or sword combo,
// H harpoon recovery (only when falling off the stage), K Titan transformation (uninterruptible) with Titan J / U,
// O "TITAN EXECUTION" finisher, and the sakura entrance.
// The harpoon core (liyaRope / liyaPullStep / liyaFindAnchor) is shared by H, the special combo and the finisher;
// each ability keeps its own act function.
import { PHYS, ARENA, COMBAT, LIYA } from './taiga-fighter-config.js';
import { floorUnder, standOn } from './taiga-fighter-kael.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const SCALE = LIYA.titan.scale;

export const liyaState = () => ({
  form: 'human', xf: null, armor: false, jN: 0, jT: 0, carReady: 0, throws: 0, follow: 0, followHit: false,
  harpCd: 0, rope: null, carHeld: false, speedBonus: false, bites: 0, dmgStack: 0, tj: 0, tjT: 0, hintT: 0, tCd: 0, swordNext: false,
});

/** size multiplier of Liya's body during the transformation (forward) – matches the art in liya-art.js */
export function xfSize(tf) {
  const d = LIYA.titan.xf; let a = 0;
  for (let i = 0; i < 4; i++) {
    if (tf < a + d[i] || i === 3) { const q = smooth((tf - a) / d[i]); return i === 0 ? 1 : i === 1 ? 1 + 0.5 * q : i === 2 ? SCALE * lerp(0.4, 1, q) : SCALE; }
    a += d[i];
  }
  return SCALE;
}
export const XF_TOTAL = LIYA.titan.xf.reduce((a, b) => a + b, 0);

export const liyaMethods = {
  /* ================= bookkeeping (every step, also while locked) ================= */
  liyaTick(f, dt) {
    const L = f.liya;
    L.harpCd = Math.max(0, L.harpCd - dt); L.tCd = Math.max(0, L.tCd - dt);
    if (f.dead || f.koing > 0) { if (f.dead) this.liyaReset(f); return; }
    if (L.xf) {                                                 // the transformation is driven here so nothing can stop it
      this.liyaXformTick(f, dt);
    } else if (L.armor && !(f.act && f.act.type === 'liya' && (f.act.kind === 'special'))) L.armor = false;
    if (L.armor) { f.hitstun = 0; f.stun = 0; f.held = null; f.invuln = Math.max(f.invuln, L.xf ? 0 : 0.05); }
    if (!f.act || f.act.type !== 'liya') {
      if (L.jT > 0) { L.jT -= dt; if (L.jT <= 0) L.jN = 0; }
      if (L.carReady > 0 && !f.act) { L.carReady -= dt; if (L.carReady <= 0) { L.throws = 0; L.carReady = 0; } }
    }
    if (L.follow > 0 && !f.act) { L.follow -= dt; if (L.follow <= 0) { L.throws = 0; L.carReady = 0; L.jN = 0; } }
    if (L.rope && !(f.act && f.act.type === 'liya' && f.act.rope)) L.rope = null;     // never leave a rope behind
    // movement speed: Titan = 95% of the opponent's speed, plus the (non-stacking) 5% from U
    if (L.form === 'titan' && !L.xf) {
      const o = this.nearestEnemy(f), base = PHYS.runSpeed * f.def.runMul * f.diff.speed;
      const opp = o ? PHYS.runSpeed * o.def.runMul * o.diff.speed * (o.speedMul || 1) : base;
      f.speedMul = (opp * LIYA.titan.slow * (L.speedBonus ? LIYA.titan.speedBonus : 1)) / base;
    } else f.speedMul = 1;
  },
  liyaReset(f) {
    const L = f.liya; if (L.form === 'titan' || L.xf) this.liyaSetSize(f, 1);
    Object.assign(L, liyaState()); f.speedMul = 1; f.noHead = false;
  },
  liyaSetSize(f, k) { f.bw = f.def.w * k; f.bh = f.def.h * k; f.sizeK = k; },
  liyaCancel(f) {
    const a = f.act, L = f.liya; if (!a || a.type !== 'liya') return;
    L.rope = null;
    if (a.kind === 'bite' && a.victim) { const v = a.victim; if (v.held === f) { v.held = null; v.spin = 0; } v.noHead = false; }
    if (a.kind === 'special' && a.victim) { const v = a.victim; if (v.held === f) v.held = null; v.noHead = false; L.armor = false; }
    if (a.kind === 'xform') return;
  },

  /* ================= input while free ================= */
  liyaActions(f) {
    const I = f.in, L = f.liya;
    if (L.xf || f.act) return;
    if (I.buf.fin) { delete I.buf.fin; if (this.canFinisher(f)) { this.startFinisher(f); return; } else this.liyaHint(f, 'FINISHER: OPPONENT NEEDS 150%'); }
    if (I.buf.kick) {                                           // K: transform / transform back
      delete I.buf.kick;
      if (f.grounded && L.tCd <= 0) { this.liyaStartXform(f, L.form === 'titan'); return; }
    }
    if (L.form === 'titan') {
      if (I.buf.sk1) { delete I.buf.sk1; if (f.cd.sk1 <= 0) { this.liyaStartBite(f); return; } }
      if (I.buf.atk) { delete I.buf.atk; if (f.cd.atk <= 0) { this.liyaStartTitanJ(f); return; } }
      delete I.buf.harp; delete I.buf.car; return;
    }
    if (I.buf.harp) { delete I.buf.harp; if (this.liyaCanHarpoon(f)) { this.liyaStartHarpoon(f); return; } }
    if (I.buf.car) {
      delete I.buf.car;
      if (L.carReady > 0) {
        if (L.carHeld && L.throws < LIYA.carMax) { this.liyaStartThrow(f); return; }
        if (!L.carHeld && L.throws < LIYA.carMax) { const c = this.liyaNearestCar(f); if (c) { this.liyaPickup(f, c); return; } }
      }
    }
    if (I.buf.atk) {
      delete I.buf.atk;
      if (L.follow > 0) { this.liyaStartFollow(f); return; }
      if (L.carReady > 0) { L.carReady = 0; L.carHeld = false; f.act = { type: 'liya', kind: 'upper', t: 0, anim: 'lUpper', hit: false }; return; }   // J while the car window is open: go on to the uppercut
      const n = L.jT > 0 ? L.jN + 1 : 1; this.liyaStartPunch(f, n > 4 ? 1 : n); return;
    }
  },
  liyaHint(f, txt) { const L = f.liya; if (this.time - L.hintT > 1) { L.hintT = this.time; this.fx.text(txt, f.x, f.y - (f.bh || 38) - 14, { color: '#d9a8ff', size: 6, vy: -16, life: 0.9 }); } },

  /* ================= shared body / strike helpers ================= */
  liyaBody(f, dt, o = {}) {
    f.vy += PHYS.gravity * dt * (o.grav ?? 1); f.vy = Math.min(f.vy, o.fallMax ?? PHYS.fallMax);
    if (f.grounded) f.vx -= clamp(f.vx, -PHYS.frictionGround * dt, PHYS.frictionGround * dt); else f.vx *= 1 - PHYS.airDrag * dt;
    this.physics(f, dt, false); this.blastCheck(f);
  },
  liyaBox(f, reach, top, h, off = 2) { const d = f.dir, k = f.sizeK || 1;
    if (k > 1.5) { const back = 26, w = reach + 56 + back, up = Math.max(top, 130); return { x: d > 0 ? f.x - back : f.x + back - w, y: f.y - up, w, h: up + 14 }; }   // Titan: ook vlak bij de voeten raak
    return { x: d > 0 ? f.x + off * k : f.x - off * k - reach, y: f.y - top, w: reach, h }; },
  /** hit every enemy in the box once; returns the first victim hit */
  liyaStrike(f, box, move, tag) {
    let first = null;
    for (const o of this.enemies(f)) {
      if (!o.alive || o.dead || o.invuln > 0 || o.held) continue;
      if (!overlap(box, o.hurtbox())) continue;
      const hx = clamp(o.x, box.x, box.x + box.w), hy = clamp(o.y - o.bh / 2, box.y, box.y + box.h);
      this.applyHit(f, o, { fxp: 1, ...move, dir: f.dir }, hx, hy); if (!first) first = o;
    }
    return first;
  },
  liyaEnd(f, cd = 0.12) { f.act = null; f.cd.atk = Math.max(f.cd.atk, cd); f.liya.rope = null; },

  /* ================= J: four punches ================= */
  liyaStartPunch(f, n) {
    const L = f.liya, m = LIYA.punch[n - 1]; L.jN = n; L.jT = LIYA.comboReset + m.t[0] + m.t[1] + m.t[2];
    f.act = { type: 'liya', kind: 'punch', n, m, t: 0, hit: false, anim: 'lP' + n, next: false };
    f.vx = f.dir * m.lunge; this.emit('liyaSfx', { k: n === 4 ? 'punchHeavy' : 'punch' });
  },
  /** act dispatcher */
  liyaUpdateAct(f, dt) {
    const a = f.act, L = f.liya, I = f.in; a.t += dt;
    switch (a.kind) {
      case 'punch': {
        const m = a.m, [w, h, r] = m.t; this.liyaBody(f, dt, { dash: true });
        if (a.t >= w && !a.hit) { a.hit = true; const v = this.liyaStrike(f, this.liyaBox(f, m.reach, 34, 24), { dmg: m.dmg, kb: m.kb, ang: m.ang, fxp: a.n === 4 ? 2 : 1 }); if (v) { const n = a.n, x = v.x - f.dir * 5, y = f.y - [27, 27, 22, 30][n - 1];
          (this.lhits || (this.lhits = [])).push({ x, y, dir: f.dir, n }); this.freeze = Math.max(this.freeze, [0.05, 0.05, 0.07, 0.14][n - 1]); this.fx.shake = Math.max(this.fx.shake, [3, 3, 6, 14][n - 1]);
          if (n === 4) { this.fx.doFlash('#ffd9b0', 0.3, 10); this.fx.ring(x, y, '#ffffff', 4, 46, 0.22, 3); }
          this.fx.text(n === 4 ? '4 HIT!' : n + '', v.x, v.y - 46, { color: '#ffe2b0', size: n === 4 ? 9 : 7, vy: -18, life: 0.55, pop: 1 }); } }
        if (a.t >= w + h && I.buf.atk) a.next = true;
        if (a.t >= w + h + r * 0.5 && a.next && a.n < 4) { delete I.buf.atk; this.liyaStartPunch(f, a.n + 1); return; }
        if (a.t >= w + h + r) {
          if (a.n === 4) { f.act = { type: 'liya', kind: 'pocket', t: 0, anim: 'lPocket' }; this.emit('liyaSfx', { k: 'pocket' }); }
          else this.liyaEnd(f);
        }
        break; }
      case 'pocket': this.liyaBody(f, dt); if (a.t >= LIYA.pocketT) { L.carReady = LIYA.carWindow; L.throws = 0; L.carHeld = true; L.jN = 0; L.jT = 0; this.fx.text('Y: THROW CAR', f.x, f.y - 50, { color: '#ff7a7a', size: 6, vy: -16, life: 0.9 }); this.liyaEnd(f, 0); } break;
      case 'pickup': this.liyaBody(f, dt); if (a.t >= 0.3) { L.carHeld = true; L.carReady = LIYA.carWindow; this.liyaEnd(f, 0); } break;
      case 'throw': this.liyaUpdateThrow(f, a, dt); break;
      case 'upper': this.liyaUpdateUpper(f, a, dt); break;
      case 'follow': this.liyaUpdateFollow(f, a, dt); break;
      case 'special': this.liyaUpdateSpecial(f, a, dt); break;
      case 'sword': this.liyaUpdateSword(f, a, dt); break;
      case 'harpoon': this.liyaUpdateHarpoon(f, a, dt); break;
      case 'xform': this.liyaBody(f, dt); f.vx = 0; break;
      case 'tj': this.liyaUpdateTitanJ(f, a, dt); break;
      case 'bite': this.liyaUpdateBite(f, a, dt); break;
      case 'entrance': break;
      default: f.act = null;
    }
  },

  /* ================= Y: the toy car ================= */
  liyaStartThrow(f) {
    const L = f.liya; L.carHeld = false;
    f.act = { type: 'liya', kind: 'throw', t: 0, anim: 'lThrow', released: false }; f.vx = 0;
  },
  liyaUpdateThrow(f, a, dt) {
    const L = f.liya; this.liyaBody(f, dt);
    if (!a.released && a.t >= 0.12) {
      a.released = true; L.throws++; const C = LIYA.car;
      this.cars.push({ id: (this.carId = (this.carId || 0) + 1), owner: f, x: f.x + f.dir * 10, y: f.y - 24, vx: f.dir * C.speed, vy: -50, t: 0, scale: 1, state: 'fly', hp: C.hp, dir: f.dir, life: C.life, hurt: 0, spent: false, hitBy: new Set(), rot: 0 });
      this.emit('liyaSfx', { k: 'car' });
    }
    if (a.t >= 0.34) {
      if (L.throws >= LIYA.carMax) { f.act = { type: 'liya', kind: 'upper', t: 0, anim: 'lUpper', hit: false }; L.carReady = 0; }
      else { L.carReady = LIYA.carWindow; this.liyaEnd(f, 0); }
    }
  },
  liyaNearestCar(f) {
    let best = null, bd = 1e9;
    for (const c of this.cars) { if (c.owner !== f || c.state !== 'rest') continue; const d = Math.abs(c.x - f.x); if (d < LIYA.car.pickup + 14 * c.scale * 0.5 && Math.abs(c.y - f.y) < 46 && d < bd) { bd = d; best = c; } }
    return best;
  },
  liyaPickup(f, c) { c.state = 'dead'; c.pickedUp = true; f.act = { type: 'liya', kind: 'pickup', t: 0, anim: 'lPocket' }; f.vx = 0; this.fx.ring(c.x, c.y - 8, '#ff7a7a', 3, 22, 0.3, 1); this.emit('liyaSfx', { k: 'pocket' }); },
  /** per-step car update (called from the core step) */
  updateLiya(dt) {
    for (const c of this.cars) {
      c.t += dt; c.hurt = Math.max(0, c.hurt - dt); c.life -= dt; if (c.life <= 0 && c.state !== 'dead') { c.state = 'dead'; this.fx.burst(c.x, c.y - 8, '#e23d3d', 8, 60, 0.4, 2, 80); }
      if (c.state === 'dead') continue;
      const C = LIYA.car, sc = c.state === 'fly' ? 1 + (C.scale - 1) * smooth(c.t / C.grow) : C.scale; c.scale = Math.max(c.scale, sc);
      const hw = 7 * c.scale, hh = 9 * c.scale;
      c.vy += 300 * dt; if (c.state === 'rest') { c.vx -= clamp(c.vx, -240 * dt, 240 * dt); }
      const py = c.y; c.x += c.vx * dt; c.y += c.vy * dt; c.rot = c.state === 'fly' ? Math.sin(c.t * 8) * 0.06 : 0;
      if (c.vy >= 0) for (const p of ARENA.platforms) if (c.x > p.x1 - 4 && c.x < p.x2 + 4 && py <= p.y + 1 && c.y >= p.y) { c.y = p.y; if (c.state === 'fly') { c.state = 'rest'; c.vx *= 0.25; this.fx.burst(c.x, c.y, '#b5aec6', 8, 70, 0.4, 2, 40); this.fx.shake = Math.max(this.fx.shake, 3); } c.vy = 0; break; }
      if (c.y > 360 || c.x < -80 || c.x > 560) { c.state = 'dead'; continue; }
      const box = { x: c.x - hw, y: c.y - hh * 2 + 0, w: hw * 2, h: hh * 1.4 };
      c.box = box;
      // hits the opponent (once)
      if (c.state === 'fly' && !c.spent) {
        for (const o of this.enemies(c.owner)) {
          if (!o.alive || o.invuln > 0 || o.held || !overlap(box, o.hurtbox())) continue;
          c.spent = true; const dmg = C.dmg * (1 + C.bonus);
          this.applyHit(c.owner, o, { dmg, kb: 150, ang: 34, fxp: 3, dir: c.dir }, c.x + c.dir * hw * 0.6, o.y - o.bh / 2);
          c.vx = -c.dir * 70; c.vy = -110; c.state = 'rest'; this.fx.text('CAR!', o.x, o.y - o.bh - 8, { color: '#ff7a7a', size: 8, vy: -20, life: 0.7 }); break;
        }
      }
      // the opponent attacks the car: 3 successful hits destroy it
      for (const o of this.enemies(c.owner)) {
        const a = o.act; if (!a || !a.box || c.hitBy.has(o.slot + ':' + (a.n || 0) + ':' + (a.id || a.kind || '') + ':' + (a.uid = a.uid || ++this.actUid || (this.actUid = 1)))) continue;
        if (a.type === 'move' && a.phase !== 1) continue;
        if (!overlap(a.box, box)) continue;
        c.hitBy.add(o.slot + ':' + (a.n || 0) + ':' + (a.id || a.kind || '') + ':' + a.uid); c.hp--; c.hurt = 0.2; this.fx.impact(c.x, c.y - hh, o.dir, 2, '#ff9a9a'); this.fx.text(String(c.hp), c.x, c.y - hh * 2 - 4, { color: '#fff', size: 7, vy: -20, life: 0.5 });
        this.emit('liyaSfx', { k: 'carHit' }); this.freeze = Math.max(this.freeze, 0.04);
        if (c.hp <= 0) { c.state = 'dead'; this.fx.burst(c.x, c.y - hh, '#e23d3d', 22, 160, 0.6, 3, 200); this.fx.burst(c.x, c.y - hh, '#ffd24a', 10, 120, 0.5, 2, 200); this.fx.ring(c.x, c.y - hh, '#fff', 4, 40, 0.3, 2); this.fx.text('DESTROYED', c.x, c.y - hh * 2 - 12, { color: '#ffd24a', size: 7, vy: -22, life: 0.8 }); }
      }
    }
    this.cars = this.cars.filter((c) => c.state !== 'dead');
    for (const o of this.fighters) if (o.noHead && !(o.held && o.held.id === 'liya' && o.held.act && o.held.act.kind === 'bite')) o.noHead = false;
  },

  /* ================= uppercut + follow-up ================= */
  liyaUpdateUpper(f, a, dt) {
    const U = LIYA.upper, L = f.liya; this.liyaBody(f, dt);
    if (!a.hit && a.t >= U.wind) {
      a.hit = true;
      const v = this.liyaStrike(f, this.liyaBox(f, U.reach, 52, 56), { dmg: U.dmg, kb: U.kb * 0.35, ang: U.ang, fxp: 2, lift: 150 });
      if (v) { if (v.stunImmune <= 0) { v.stun = U.stun; v.stunKind = 'note'; } this.fx.text('STUN', v.x, v.y - 48, { color: '#ffd24a', size: 7, vy: -20, life: 0.7 }); }
      this.emit('liyaSfx', { k: 'uppercut' });
    }
    if (a.t >= U.wind + U.act + U.rec) { this.liyaEnd(f, 0); L.follow = LIYA.followWindow; this.fx.text('FOLLOW UP! (J)', f.x, f.y - 50, { color: '#ffd24a', size: 7, vy: -14, life: 1.0 }); }
  },
  liyaStartFollow(f) { f.act = { type: 'liya', kind: 'follow', t: 0, anim: 'lP3', hit: false }; f.vx = f.dir * 40; f.liya.follow = 0; this.emit('liyaSfx', { k: 'punch' }); },
  liyaUpdateFollow(f, a, dt) {
    this.liyaBody(f, dt);
    if (!a.hit && a.t >= 0.08) {
      a.hit = true;
      // generous box: the stunned opponent hangs just above the ground
      const box = this.liyaBox(f, 40, 70, 78), v = this.enemies(f).find((o) => o.alive && !o.dead && !o.held && overlap(box, o.hurtbox()));
      if (v) { this.liyaStartSpecial(f, v); return; }
      f.liya.swordNext = true;                                                // missed: the sword combo takes over
    }
    if (a.t >= 0.26) { if (f.liya.swordNext) { f.liya.swordNext = false; this.liyaStartSword(f); } else this.liyaEnd(f); }
  },

  /* ================= harpoon core (shared) ================= */
  liyaHand(f) { const k = f.sizeK || 1; return { x: f.x + f.dir * 11 * k, y: f.y - 24 * k }; },
  /** nearest platform anchor Liya can reach: side = +1 only to the right of her, 0 = anywhere; path must not cross other platforms */
  liyaFindAnchor(f, side = 0, opts = {}) {
    const range = opts.range ?? LIYA.harp.range; let best = null, bd = 1e9;
    for (const p of ARENA.platforms) {
      if (side > 0 && p.x2 < f.x + 24) continue;
      if (side < 0 && p.x1 > f.x - 24) continue;
      if (opts.above && p.y > f.y + 30) continue;
      let ax = clamp(f.x, p.x1 + 10, p.x2 - 10); if (side > 0) ax = clamp(Math.max(f.x + 24, p.x1 + 10), p.x1 + 10, p.x2 - 10); if (side < 0) ax = clamp(Math.min(f.x - 24, p.x2 - 10), p.x1 + 10, p.x2 - 10);
      const d = Math.hypot(ax - f.x, p.y - (f.y - 20)); if (d > range) continue;
      let blocked = false;
      for (const q of ARENA.platforms) { if (q === p) continue; if (this.segHitsRect(f.x, f.y - 20, ax, p.y - 4, q.x1, q.y, q.x2, q.y + 7)) { blocked = true; break; } }
      if (blocked) continue;
      if (d < bd) { bd = d; best = { x: ax, y: p.y, p }; }
    }
    return best;
  },
  segHitsRect(x0, y0, x1, y1, rx1, ry1, rx2, ry2) {
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = lerp(x0, x1, u), y = lerp(y0, y1, u); if (x > rx1 && x < rx2 && y > ry1 && y < ry2) return true; }
    return false;
  },
  liyaRope(f, tx, ty, ext = 0) { f.liya.rope = { tx, ty, ext, hx: 0, hy: 0 }; },
  /** advance Liya along the rope toward (tx,ty); returns true when she got there */
  liyaPullStep(f, dt, tx, ty, speed, a) {
    const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy), st = Math.min(d, speed * dt);
    if (d > 0.01) { f.x += dx / d * st; f.y += dy / d * st; }
    f.vx = f.vy = 0; f.px = f.x; f.py = f.y; f.grounded = false; f.plat = null;
    if (a && Math.abs(dx) > 2) f.dir = dx > 0 ? 1 : -1;
    return d - st < 3;
  },
  liyaDrawRope(f, a, dt, spd = 5) { const R = f.liya.rope; if (!R) return; R.ext = Math.min(1, R.ext + dt * spd); const h = this.liyaHand(f); R.hx = h.x; R.hy = h.y; },

  /* ================= H: harpoon recovery ================= */
  liyaCanHarpoon(f) {
    const L = f.liya;
    if (f.grounded || f.vy < 15 || f.hitstun > 0 || f.stun > 0 || L.harpCd > 0 || L.form !== 'human' || L.armor || f.act || this.cine) return false;
    for (const p of ARENA.platforms) if (f.x > p.x1 - 3 && f.x < p.x2 + 3 && p.y >= f.y - 2) return false;      // above a platform = playable area
    return true;
  },
  liyaStartHarpoon(f) {
    const tgt = this.liyaFindAnchor(f, 0, { above: true });
    if (!tgt) { this.liyaHint(f, 'NO PLATFORM IN REACH'); return false; }
    f.act = { type: 'liya', kind: 'harpoon', rope: true, phase: 'draw', t: 0, tgt, anim: 'lHDraw', total: 0, spd: 120 };
    f.liya.harpCd = LIYA.harp.cd; this.emit('liyaSfx', { k: 'draw' }); return true;
  },
  liyaUpdateHarpoon(f, a, dt) {
    const H = LIYA.harp, L = f.liya; a.total += dt;
    if (a.total > H.maxT || f.y > 330) { L.rope = null; this.liyaEnd(f, 0.2); return; }          // failsafe: never stuck
    if (a.phase !== 'pull') {                                                                   // she floats while preparing
      f.vx *= 0.9; f.vy = Math.min(f.vy + PHYS.gravity * dt * 0.15, 40); f.x += f.vx * dt; f.y += f.vy * dt; f.px = f.x; f.py = f.y;
      f.dir = a.tgt.x >= f.x ? 1 : -1;
    }
    if (a.phase === 'draw' && a.t >= H.draw) { a.phase = 'aim'; a.t = 0; a.anim = 'lHAim'; }
    else if (a.phase === 'aim' && a.t >= 0.12) { a.phase = 'shoot'; a.t = 0; a.anim = 'lHShoot'; this.liyaRope(f, a.tgt.x, a.tgt.y - 2, 0); this.emit('liyaSfx', { k: 'shoot' }); this.fx.burst(this.liyaHand(f).x, this.liyaHand(f).y, '#dfe6f0', 5, 60, 0.2, 1, 0); }
    else if (a.phase === 'shoot') {
      this.liyaDrawRope(f, a, dt, 1 / H.shoot);
      if (a.t >= H.shoot) { a.phase = 'pull'; a.t = 0; a.anim = 'lHPull'; this.fx.burst(a.tgt.x, a.tgt.y, '#dfe6f0', 8, 80, 0.3, 2, 0); this.fx.ring(a.tgt.x, a.tgt.y - 2, '#fff', 2, 14, 0.25, 1); this.emit('liyaSfx', { k: 'hook' }); }
    } else if (a.phase === 'pull') {
      this.liyaDrawRope(f, a, dt, 99); a.spd = Math.min(H.speed, a.spd + 900 * dt);
      const done = this.liyaPullStep(f, dt, a.tgt.x, a.tgt.y, a.spd, a);
      f.invuln = Math.max(f.invuln, 0.05);
      if (done) { standOn(f, a.tgt.p, a.tgt.x); f.landT = 0.12; L.rope = null; this.fx.burst(f.x, f.y, '#b5aec6', 6, 50, 0.3, 1, 0); this.liyaEnd(f, 0.1); }
    }
  },

  /* ================= special combo (scripted, 14 steps) ================= */
  liyaStartSpecial(f, v) {
    const L = f.liya; L.armor = true; L.follow = 0; L.carReady = 0; L.throws = 0; L.jN = 0;
    v.act = null; v.held = f; v.hitstun = 0; v.stun = 0; v.vx = v.vy = 0; v.chain = null; v.noHead = false; v.in.buf = {};
    f.dir = v.x >= f.x ? 1 : -1; f.vx = 0;
    f.act = { type: 'liya', kind: 'special', t: 0, anim: 'lP1', victim: v, step: 0, rope: false, o: {}, grounded0: f.plat || floorUnder(f.x, f.y) };
    this.fx.text('SPECIAL COMBO!', f.x, f.y - 56, { color: '#d9a8ff', size: 9, vy: -16, life: 1.0, pop: 1 }); this.fx.doFlash('#d9a8ff', 0.25, 4); this.emit('liyaSfx', { k: 'special' });
  },
  liyaUpdateSpecial(f, a, dt) {
    const v = a.victim, L = f.liya, S = LIYA.special, T = a.t, fx = this.fx, d = f.dir, o = a.o;
    const at = (x) => T >= x && T - dt < x;
    if (!v || !v.alive || v.dead || (v.held !== f && T < 5)) { this.liyaFinishSpecial(f, a, true); return; }
    f.invuln = Math.max(f.invuln, 0.3); f.hitstun = 0; f.stun = 0; v.vx = v.vy = 0; v.px = v.x; v.py = v.y;
    const hold = () => { v.held = f; v.act = null; v.hitstun = 0; v.stun = 0; v.grounded = false; };
    const hit = (dmg, ang, tag, fxp = 2) => { const dmgBefore = v.damage; this.applyHit(f, v, { dmg, kb: 0, ang, fxp, dir: d, lift: 0 }, v.x, v.y - v.bh / 2); v.vx = v.vy = 0; hold(); if (v.damage >= COMBAT.koDamage) return; };
    if (T > 9) { this.liyaFinishSpecial(f, a, true); return; }                    // failsafe
    // 1-2: two punches (still on the ground)
    if (T < 0.48) {
      this.liyaBody(f, dt); f.vx = 0;
      if (at(0.0)) a.anim = 'lP1'; if (at(0.1)) { hit(S.p1, 24, 'p1', 1); v.x += d * 1.5; }
      if (at(0.24)) a.anim = 'lP2'; if (at(0.34)) { hit(S.p2, 24, 'p2', 1); v.x += d * 1.5; }
      v.y = Math.min(v.y, f.y); return;
    }
    // 3: uppercut
    if (T < 0.78) {
      this.liyaBody(f, dt); f.vx = 0; if (at(0.48)) a.anim = 'lUpper';
      if (at(0.56)) { hit(S.up, 85, 'up', 2); v.y -= 8; this.emit('liyaSfx', { k: 'uppercut' }); }
      return;
    }
    // 4-5: grab and throw high; the opponent cannot move
    if (T < 1.1) {
      this.liyaBody(f, dt); f.vx = 0;
      if (at(0.78)) { a.anim = 'lGrab'; o.x0 = v.x; o.y0 = v.y; o.gx = clamp(f.x + d * 14, 24, 456); o.gy = Math.max(48, f.y - 112); }
      if (at(0.92)) { a.anim = 'lHeave'; hit(S.throw, 90, 'throw', 2); fx.ring(v.x, v.y - 18, '#fff', 3, 26, 0.3, 2); this.emit('liyaSfx', { k: 'throw' }); }
      const u = smooth((T - 0.78) / 0.32); v.x = lerp(o.x0, o.gx, u); v.y = lerp(o.y0, o.gy, u); hold(); return;
    }
    hold(); v.x = o.gx; v.y = o.gy;
    // 6: harpoon out
    if (T < 1.35) { this.liyaBody(f, dt); f.vx = 0; if (at(1.1)) { a.anim = 'lHDraw'; this.emit('liyaSfx', { k: 'draw' }); } return; }
    // 7: shoot the airborne opponent
    if (T < 1.55) {
      if (at(1.35)) { a.anim = 'lHShoot'; a.rope = true; this.liyaRope(f, v.x, v.y - v.bh / 2, 0); this.emit('liyaSfx', { k: 'shoot' }); }
      this.liyaBody(f, dt); f.vx = 0; L.rope.tx = v.x; L.rope.ty = v.y - v.bh / 2; this.liyaDrawRope(f, a, dt, 1 / 0.2); return;
    }
    // 8: pulled toward the opponent
    if (T < 1.95) {
      if (at(1.55)) { a.anim = 'lHPull'; fx.burst(v.x, v.y - 18, '#dfe6f0', 8, 80, 0.3, 2, 0); this.emit('liyaSfx', { k: 'hook' }); o.px = f.x; o.py = f.y; }
      const u = smooth((T - 1.55) / 0.4); f.x = lerp(o.px, v.x - d * 12, u); f.y = lerp(o.py, v.y + 30, u); f.vx = f.vy = 0; f.px = f.x; f.py = f.y; f.grounded = false; f.plat = null;
      L.rope.tx = v.x; L.rope.ty = v.y - v.bh / 2; this.liyaDrawRope(f, a, dt, 99); return;
    }
    // 9: upward uppercut from underneath
    if (T < 2.25) {
      if (at(1.95)) { L.rope = null; a.rope = false; a.anim = 'lUpper'; }
      if (at(2.03)) { hit(S.up2, 88, 'up2', 3); v.y -= 14; o.gy = v.y; fx.ring(v.x, v.y, '#d9a8ff', 3, 30, 0.3, 2); this.emit('liyaSfx', { k: 'uppercut' }); }
      f.vx = f.vy = 0; f.y -= 6 * dt; return;
    }
    // 10: harpoon the nearest reachable platform on the RIGHT
    if (T < 2.5) {
      if (at(2.25)) {
        a.anim = 'lHShoot'; o.anchor = this.liyaFindAnchor(f, 1, { range: 340 }) || this.liyaFindAnchor(f, 0, { range: 340 }); o.px = f.x; o.py = f.y;
        if (o.anchor) { a.rope = true; this.liyaRope(f, o.anchor.x, o.anchor.y - 2, 0); this.emit('liyaSfx', { k: 'shoot' }); }
      }
      f.vx = f.vy = 0; if (L.rope) this.liyaDrawRope(f, a, dt, 1 / 0.2); return;
    }
    // 11: pulled to the platform
    if (T < 3.0) {
      if (at(2.5)) { a.anim = 'lHPull'; if (o.anchor) { fx.burst(o.anchor.x, o.anchor.y, '#dfe6f0', 8, 80, 0.3, 2, 0); this.emit('liyaSfx', { k: 'hook' }); } }
      if (o.anchor) { const u = smooth((T - 2.5) / 0.45); f.x = lerp(o.px, o.anchor.x, u); f.y = lerp(o.py, o.anchor.y, u); this.liyaDrawRope(f, a, dt, 99); }
      f.vx = f.vy = 0; f.px = f.x; f.py = f.y; f.grounded = false; return;
    }
    // 12: redirect toward the airborne opponent (rope released)
    if (T < 3.35) {
      if (at(3.0)) { L.rope = null; a.rope = false; a.anim = 'lHSide'; o.rx = f.x; o.ry = f.y; if (o.anchor) { f.x = o.anchor.x; f.y = o.anchor.y; o.rx = f.x; o.ry = f.y; } f.dir = v.x >= f.x ? 1 : -1; fx.burst(f.x, f.y - 4, '#b5aec6', 6, 60, 0.3, 1, 0); }
      const u = smooth((T - 3.0) / 0.35), dd = v.x >= o.rx ? 1 : -1; f.dir = dd;
      f.x = lerp(o.rx, v.x - dd * 14, u); f.y = lerp(o.ry, v.y + 6 + (1 - u) * -4, u); f.vx = f.vy = 0; f.px = f.x; f.py = f.y; return;
    }
    // 13: powerful right hook + launch toward the nearest LEFT platform / the ground
    if (T < 3.6) {
      if (at(3.35)) { a.anim = 'lHook'; f.dir = v.x >= f.x ? 1 : -1; }
      if (at(3.43)) {
        hit(S.hook, 12, 'hook', 3); this.freeze = Math.max(this.freeze, 0.09); fx.shake = Math.max(fx.shake, 10); fx.impact(v.x, v.y - 18, f.dir, 3, '#d9a8ff'); this.emit('liyaSfx', { k: 'hook2' });
        o.land = this.liyaLeftLanding(v); o.lx0 = v.x; o.ly0 = v.y; o.f0x = f.x; o.f0y = f.y;
      }
      f.vx = f.vy = 0; return;
    }
    // 14: the opponent flies to the landing spot (cannot act), Liya drops
    if (T < 4.2) {
      const u = clamp((T - 3.6) / 0.6, 0, 1), P = o.land;
      v.x = lerp(o.lx0, P.x, u); v.y = lerp(o.ly0, P.y, u * u * (3 - 2 * u * 0.0)) - Math.sin(u * Math.PI) * 26 * (1 - Math.abs(0.5 - u) * 0); hold();
      v.y = lerp(o.ly0, P.y, u * u) - Math.sin(u * Math.PI) * 18;
      if (u < 1 && Math.random() < 0.5) fx.parts.push({ x: v.x, y: v.y - 14, vx: rnd(-20, 20), vy: rnd(-20, 20), life: 0.3, max: 0.3, color: '#d9a8ff', size: 2, grav: 0 });
      a.anim = 'fall'; this.liyaBody(f, dt); return;
    }
    // 15: landing impact — impact frame, shake, landing effect; not stunned afterwards
    if (!o.landed) {
      o.landed = true; const P = o.land; v.x = P.x; v.y = P.y;
      this.applyHit(f, v, { dmg: S.land, kb: 0, ang: 80, fxp: 3, dir: d, lift: 0 }, v.x, v.y - 10);
      v.held = null; v.vx = v.vy = 0; v.hitstun = 0; v.stun = 0; v.stunImmune = 0; v.grounded = true; v.plat = P.p; v.jumps = PHYS.maxJumps; v.invuln = 0.25; v.act = null;
      fx.doFlash('#ffffff', 0.55, 9); fx.shake = 20; fx.ring(v.x, v.y - 2, '#fff', 6, 70, 0.45, 4); fx.ring(v.x, v.y - 2, '#d9a8ff', 4, 46, 0.5, 3); fx.burst(v.x, v.y - 2, '#b5aec6', 24, 190, 0.6, 3, 120); fx.burst(v.x, v.y, '#fff', 14, 150, 0.35, 2, 0);
      for (let i = 0; i < 10; i++) fx.parts.push({ x: v.x + rnd(-14, 14), y: v.y - 2, vx: rnd(-80, 80), vy: rnd(-90, -20), life: 0.7, max: 0.7, color: i % 2 ? '#8d86a0' : '#c9bfd6', size: 3, grav: 200 });
      fx.text('CRASH!', v.x, v.y - 44, { color: '#ffd24a', size: 10, vy: -20, life: 0.9, pop: 1 }); this.freeze = Math.max(this.freeze, 0.14); this.emit('liyaSfx', { k: 'crash' }); this.checkKO(v, f);
      a.anim = 'fall';
    }
    this.liyaBody(f, dt);
    if (T >= 4.2 && f.grounded && T >= 4.55) this.liyaFinishSpecial(f, a, false);
    else if (T > 6) this.liyaFinishSpecial(f, a, false);
  },
  liyaFinishSpecial(f, a, abort) {
    const L = f.liya, v = a.victim; L.rope = null; L.armor = false;
    if (v && v.held === f) { v.held = null; v.hitstun = 0; v.stun = 0; v.invuln = Math.max(v.invuln, 0.2); }
    f.act = null; f.invuln = Math.max(f.invuln, 0.1);
    if (abort) { L.jN = 0; L.carReady = 0; return; }
    this.liyaStartSword(f);                                      // after the special combo the sword combo follows
  },
  liyaLeftLanding(v) {
    let best = null, bd = 1e9;
    for (const p of ARENA.platforms) {
      if (p.x1 + 14 > v.x - 36 || p.y < v.y + 10) continue;     // must lie to the left and below the airborne opponent
      const x = clamp(v.x - 70, p.x1 + 12, p.x2 - 12), d = Math.abs(x - (v.x - 70)) + Math.abs(p.y - v.y) * 0.3;
      if (d < bd) { bd = d; best = { x, y: p.y, p }; }
    }
    if (!best) { const m = ARENA.platforms[0]; best = { x: clamp(v.x - 70, m.x1 + 14, m.x2 - 14), y: m.y, p: m }; }
    return best;
  },

  /* ================= sword combo ================= */
  liyaStartSword(f) {
    const L = f.liya; L.carReady = 0; L.throws = 0; L.follow = 0; L.jN = 0;
    const v = this.nearestEnemy(f); if (v) f.dir = v.x >= f.x ? 1 : -1;
    f.act = { type: 'liya', kind: 'sword', t: 0, anim: 'lSDraw', n: 0, stage: 'draw', hit: false, st: 0 }; f.vx = 0; this.emit('liyaSfx', { k: 'sword' });
  },
  liyaUpdateSword(f, a, dt) {
    const W = LIYA.sword, L = f.liya; this.liyaBody(f, dt, {});
    if (a.stage === 'draw') { if (a.t >= W.draw) { a.stage = 'slash'; a.n = 1; a.t = 0; a.hit = false; a.anim = 'lS1'; f.vx = f.dir * 70; this.emit('liyaSfx', { k: 'slash' }); } return; }
    if (a.stage === 'slash') {
      const m = W.slash[a.n - 1], [w, h, r] = W.slashT, rec = a.n === 3 ? r + 0.08 : r;
      if (a.t >= w && !a.hit) { a.hit = true; const v = this.liyaStrike(f, this.liyaBox(f, m.reach, 38, 34), { dmg: m.dmg, kb: m.kb, ang: m.ang, fxp: a.n === 3 ? 3 : 2 }); const hx = f.x + f.dir * 22, hy = f.y - 22; this.fx.slash(hx, hy, '#dfe6f0', 0.14, 30, a.n === 2 ? -0.5 : 0.7); if (v) this.fx.burst(v.x, v.y - 16, '#fff', 6, 100, 0.25, 1, 0); }
      if (a.t >= w + h + rec) {
        if (a.n < 3) { a.n++; a.t = 0; a.hit = false; a.anim = 'lS' + a.n; f.vx = f.dir * 70; this.emit('liyaSfx', { k: 'slash' }); }
        else { a.stage = 'put'; a.t = 0; a.anim = 'lSPut'; }
      }
      return;
    }
    if (a.stage === 'put' && a.t >= W.put) { L.jN = 0; L.jT = 0; this.liyaEnd(f, 0.15); }          // J sequence resets
  },

  /* ================= K: transformation (both directions are uninterruptible) ================= */
  liyaStartXform(f, rev) {
    const L = f.liya; L.xf = { t: 0, rev: !!rev }; L.armor = true; L.carReady = 0; L.throws = 0; L.jN = 0; L.follow = 0; L.rope = null;
    f.act = { type: 'liya', kind: 'xform', t: 0, anim: 'xf', rev: !!rev }; f.vx = 0; f.hitstun = 0; f.stun = 0;
    this.fx.doFlash(rev ? '#cfe8ff' : '#ff2a2a', 0.3, 3); this.emit('liyaSfx', { k: rev ? 'xformBack' : 'xform' });
    this.liyaSteam(f.x, f.y, 40, 30, 9); this.fx.doFlash(rev ? '#ffffff' : '#ffe58a', 0.6, 5); this.fx.shake = Math.max(this.fx.shake, 12);
    this.fx.text(rev ? 'HUMAN FORM' : 'TITAN!', f.x, f.y - (f.bh || 38) - 14, { color: rev ? '#cfe8ff' : '#ff4a4a', size: 9, vy: -14, life: 1.0, pop: 1 });
  },
  liyaXformTick(f, dt) {
    const L = f.liya, X = L.xf, fx = this.fx, rev = X.rev; X.t += dt;
    // re-assert the lock every frame: nothing can cancel, knock back or stun her (an external code path may have cleared the act)
    if (!f.act || f.act.type !== 'liya' || f.act.kind !== 'xform') f.act = { type: 'liya', kind: 'xform', t: X.t, anim: 'xf', rev };
    f.hitstun = 0; f.stun = 0; f.held = null; f.vx = 0; f.in.x = 0;
    const tf = rev ? XF_TOTAL - X.t : X.t, k = xfSize(Math.max(0, tf)); this.liyaSetSize(f, k);
    const d = LIYA.titan.xf; let a = 0, ph = 0; for (let i = 0; i < 4; i++) { if (tf >= a) ph = i + 1; a += d[i]; }
    if (X.ph !== ph) { X.ph = ph; this.emit('liyaSfx', { k: 'xfPhase' }); fx.shake = Math.max(fx.shake, 2 + ph * 2); fx.ring(f.x, f.y - f.bh / 2, ph >= 3 ? '#ff3a3a' : '#ffffff', 4, 24 + ph * 14, 0.4, 2); fx.burst(f.x, f.y - f.bh / 2, ph >= 2 ? '#6a4528' : '#ff2a2a', 10, 70 + ph * 20, 0.5, 2, 40); if (ph === 4 && !rev) fx.text('ROAAR!', f.x, f.y - f.bh - 10, { color: '#ff4a4a', size: 10, vy: -12, life: 1.0, pop: 1 }); }
    if (Math.random() < 0.5) fx.parts.push({ x: f.x + rnd(-f.bw / 2, f.bw / 2), y: f.y - rnd(0, f.bh), vx: rnd(-20, 20), vy: rnd(-40, -5), life: 0.5, max: 0.5, color: ph >= 2 ? (Math.random() < 0.5 ? '#6a4528' : '#2e1d12') : '#ff2a2a', size: 2, grav: 40 });
    f.vy = Math.min(f.vy + PHYS.gravity * dt, PHYS.fallMax); this.physics(f, dt, false);
    if (X.t >= XF_TOTAL) {
      L.xf = null; L.armor = false; f.act = null; f.invuln = Math.max(f.invuln, 0.25); L.tCd = 0.6;
      if (rev) { L.form = 'human'; L.speedBonus = false; L.dmgStack = 0; L.bites = 0; this.liyaSetSize(f, 1); f.speedMul = 1; }
      else { L.form = 'titan'; this.liyaSetSize(f, SCALE); }
      f.y = f.plat ? f.plat.y : f.y; fx.shake = Math.max(fx.shake, 6); fx.ring(f.x, f.y, '#fff', 4, 60, 0.4, 2);
    }
  },

  liyaSteam(x, y, n, spread, size = 5) {
    for (let i = 0; i < n; i++) this.fx.parts.push({ x: x + rnd(-spread, spread), y: y - rnd(0, spread), vx: rnd(-18, 18), vy: rnd(-55, -15), life: rnd(0.5, 1.1), max: 1.1, color: i % 3 ? '#e9e4dc' : '#bdb6ad', size: rnd(2, size), grav: -20, puff: true });
  },

  /* ================= Titan J: 2 hits + 2-handed slam ================= */
  liyaFace(f) { const e = this.nearestEnemy(f); if (e && Math.abs(e.x - f.x) < 220) f.dir = e.x >= f.x ? 1 : -1; },
  liyaStartTitanJ(f) {
    this.liyaFace(f);
    const L = f.liya, step = L.tjT > 0 ? L.tj : 0;
    f.act = { type: 'liya', kind: 'tj', step, t: 0, hit: false, anim: step === 0 ? 'tP1' : step === 1 ? 'tP2' : 'tSlamUp' }; f.vx = 0; this.emit('liyaSfx', { k: 'tpunch' });
  },
  liyaUpdateTitanJ(f, a, dt) {
    const L = f.liya, TJ = LIYA.titan, k = SCALE; this.liyaBody(f, dt);
    if (a.step < 2) {
      const m = TJ.jab[a.step];
      if (a.t >= 0.16 && !a.hit) {                       // treffervenster 0,16 - 0,28 s
        const v = this.liyaStrike(f, this.liyaBox(f, m.reach, 108, 92, 8), { dmg: m.dmg, kb: m.kb, ang: m.ang, fxp: 3 });
        if (v || a.t >= 0.28) a.hit = true;
        if (v) { this.fx.shake = Math.max(this.fx.shake, 9); this.freeze = Math.max(this.freeze, 0.09); (this.thits || (this.thits = [])).push({ x: v.x, y: v.y - v.bh / 2, dir: f.dir }); }
      }
      if (a.t >= 0.34) { L.tj = a.step + 1; L.tjT = 1.0; f.cd.atk = 0.05; f.act = null; }
      return;
    }
    // slam: raise both hands, then bring them down on the opponent or the ground
    if (a.t >= 0.4 && !a.hit) {
      a.hit = true; a.anim = 'tSlam';
      const S = TJ.slam; const box = this.liyaBox(f, S.reach, 70, 70, 6);
      const v = this.enemies(f).find((o) => o.alive && !o.dead && !o.held && o.invuln <= 0 && overlap(box, o.hurtbox()));
      const fx = this.fx, gx = f.x + f.dir * 44;
      fx.shake = Math.max(fx.shake, 14); fx.ring(gx, f.y - 2, '#fff', 4, 70, 0.4, 3); fx.burst(gx, f.y - 2, '#b5aec6', 22, 170, 0.6, 3, 120); this.emit('liyaSfx', { k: 'slam' });
      for (let i = 0; i < 8; i++) fx.parts.push({ x: gx + rnd(-30, 30), y: f.y - 2, vx: rnd(-70, 70), vy: rnd(-120, -30), life: 0.8, max: 0.8, color: i % 2 ? '#7a6a58' : '#9c8c78', size: 3, grav: 260 });
      if (v) {
        (this.thits || (this.thits = [])).push({ x: v.x, y: v.y - v.bh / 2, dir: f.dir }); this.freeze = Math.max(this.freeze, 0.14);
        this.applyHit(f, v, { dmg: S.dmg, kb: 120, ang: 60, fxp: 3, dir: f.dir }, v.x, v.y - v.bh / 2);
        if (v.alive && v.stunImmune <= 0 && !(v.liya && v.liya.armor)) { v.stun = S.stun; v.stunKind = 'stars'; v.hitstun = 0; v.vx = 0; v.vy = Math.max(v.vy, 0); this.fx.text('STUNNED!', v.x, v.y - v.bh - 18, { color: '#ffd24a', size: 8, vy: -14, life: 1.0, pop: 1 }); }
      }
    }
    if (a.t >= 0.4 + 0.5) { L.tj = 0; L.tjT = 0; f.cd.atk = TJ.cd; f.act = null; }
  },

  /* ================= Titan U: grab, lift, bite the head off ================= */
  liyaStartBite(f) {
    this.liyaFace(f);
    f.act = { type: 'liya', kind: 'bite', phase: 'reach', t: 0, anim: 'tGrab', victim: null }; f.vx = 0; this.emit('liyaSfx', { k: 'tpunch' });
  },
  liyaMouth(f) { const k = f.sizeK || SCALE; return { x: f.x + f.dir * 30 * (k / SCALE), y: f.y - 118 * (k / SCALE) }; },
  liyaUpdateBite(f, a, dt) {
    const L = f.liya, B = LIYA.titan.bite, fx = this.fx; this.liyaBody(f, dt); f.vx = 0;
    const v = a.victim;
    if (v && (!v.alive || v.dead || v.held !== f)) { this.liyaBiteAbort(f, a); return; }           // victim escaped / died: no bonuses
    if (a.phase === 'reach') {
      if (a.t >= 0.25) {
        const box = this.liyaBox(f, B.reach + 18, 120, 118, 6);
        const t = this.enemies(f).find((o) => o.alive && !o.dead && !o.held && !(o.liya && o.liya.armor) && o.invuln <= 0.3 && overlap(box, o.hurtbox()));
        if (t) {
          a.victim = t; t.act = null; t.held = f; t.hitstun = 0; t.stun = 0; t.vx = t.vy = 0; t.in.buf = {}; t.chain = null; t.spin = 0;
          a.phase = 'lift'; a.t = 0; a.anim = 'tLift'; a.front = true; a.x0 = t.x; a.y0 = t.y; this.emit('liyaSfx', { k: 'grab' }); fx.ring(t.x, t.y - 20, '#fff', 3, 26, 0.3, 2);
        } else { a.phase = 'whiff'; a.t = 0; this.liyaHint(f, 'MISSED'); }
      }
    } else if (a.phase === 'whiff') { if (a.t >= 0.3) { f.cd.sk1 = 1.0; f.act = null; } }
    else if (a.phase === 'lift') {
      const u = smooth(a.t / B.lift), m = this.liyaMouth(f); v.x = lerp(a.x0, m.x, u); v.y = lerp(a.y0, m.y + v.bh, u); v.px = v.x; v.py = v.y; v.grounded = false;
      if (a.t >= B.lift) { a.phase = 'bite'; a.t = 0; a.anim = 'tBite'; }
    } else if (a.phase === 'bite') {
      const m = this.liyaMouth(f); v.x = m.x; v.y = m.y + v.bh; v.px = v.x; v.py = v.y;
      if (a.t >= 0.22 && !a.bit) {
        a.bit = true; v.noHead = true; a.phase = 'chew'; a.t = 0; a.anim = 'tChew';
        fx.doFlash('#ff1a1a', 0.3, 5); fx.shake = Math.max(fx.shake, 12); this.freeze = Math.max(this.freeze, 0.12); this.emit('liyaSfx', { k: 'bite' }); fx.text('CHOMP!', m.x, m.y - 14, { color: '#ff3a3a', size: 11, vy: -16, life: 0.9, pop: 1 });
        for (let i = 0; i < 26; i++) fx.parts.push({ x: m.x, y: m.y + rnd(-6, 8), vx: rnd(-90, 90) + f.dir * 30, vy: rnd(-120, -10), life: 0.8, max: 0.8, color: i % 3 ? '#c4101e' : '#7a0a14', size: 2 + (i % 2), grav: 280 });
      }
    } else if (a.phase === 'chew') {
      const m = this.liyaMouth(f); v.x = m.x; v.y = m.y + v.bh - 6; v.px = v.x; v.py = v.y;
      if (Math.random() < 0.35) fx.parts.push({ x: m.x + f.dir * 4, y: m.y + 8, vx: rnd(-30, 30), vy: rnd(10, 60), life: 0.5, max: 0.5, color: '#a30d1a', size: 2, grav: 200 });
      if (a.t >= B.chew) this.liyaBiteDone(f, a);
    }
  },
  liyaBiteAbort(f, a) { const v = a.victim; if (v) { if (v.held === f) { v.held = null; } v.noHead = false; } f.liya.rope = null; f.act = null; f.cd.sk1 = 1.2; },
  /** the whole animation played: grant the bonuses */
  liyaBiteDone(f, a) {
    const L = f.liya, v = a.victim, TJ = LIYA.titan; v.held = null; v.noHead = false; v.spin = 0;
    this.applyHit(f, v, { dmg: TJ.bite.dmg, kb: 60, ang: 55, fxp: 3, dir: f.dir }, v.x, v.y - 10);
    v.biteStacks = (v.biteStacks || 0) + 1;                       // +20% damage taken, per successful bite
    L.bites++; L.dmgStack++; L.speedBonus = true;                  // +4% damage per bite (stacks), +5% speed (flag: never stacks)
    this.fx.text('+4% DMG  +5% SPEED', f.x, f.y - f.bh - 10, { color: '#ffd24a', size: 6, vy: -14, life: 1.1 });
    this.fx.text('TAKES +' + (v.biteStacks * 20) + '%', v.x, v.y - v.bh - 8, { color: '#ff4a4a', size: 6, vy: -14, life: 1.1 });
    f.cd.sk1 = 1.5; f.act = null; this.emit('liyaSfx', { k: 'gulp' });
  },

  /* ================= per-frame animation selection ================= */
  liyaAnim(f) {
    const L = f.liya, a = f.act;
    if (L.xf) { f._la = 'xf'; return true; }
    if (a && a.type === 'liya') { f._la = a.anim || 'idle'; return true; }
    if (L.form === 'human') {
      if (f.grounded && Math.abs(f.vx) < 8 && L.carHeld && L.carReady > 0) { f._la = 'lCar'; return true; }
      if (L.follow > 0) { f._la = 'stance'; return true; }
    }
    return false;
  },
  liyaTitanize(a) { return a[0] === 't' && a.length > 1 && a !== 'tinyx' ? a : ({ idle: 'tIdle', stance: 'tIdle', victory: 'tRoar', win: 'tRoar', walk: 'tWalk', run: 'tRun', jump: 'tJump', fall: 'tFall', land: 'tLand', hurt: 'tHurt', knockback: 'tHurt', stunned: 'tStun', ko: 'tKO' }[a] || 'tIdle'); },

  /* ================= sakura entrance ================= */
  liyaSetupEntrance() {
    const l = this.fighters.find((f) => f.id === 'liya' && f.human);
    if (!l || this.entrance) return false;
    const others = this.fighters.filter((f) => f !== l);
    for (const f of this.fighters) f.invuln = 0;
    for (const o of others) standOn(o, floorUnder(o.x, o.y), o.x);
    const p = floorUnder(l.x, l.y); standOn(l, p, l.x);
    const tgt = others[0]; l.dir = tgt && tgt.x < l.x ? -1 : 1;
    const treeX = clamp(l.x - l.dir * 34, p.x1 + 18, p.x2 - 18);
    l.pose = { anim: 'lRise', hidden: true, dy: 40, clip: p.y };
    for (const o of others) o.dir = o.x < l.x ? 1 : -1;
    this.entrance = { kind: 'sakura', f: l, t: 0, spot: { x: l.x, y: l.y, p }, tree: { x: treeX, y: p.y, grow: 0, bloom: 0, fade: 0, gone: false }, petals: [], facing: l.dir, done: false };
    this.state = 'entrance'; return true;
  },
  liyaUpdateEntrance(dt) {
    const E = this.entrance, T = (E.t += dt), C = LIYA.entrance, l = E.f, tr = E.tree, fx = this.fx, at = (x) => T >= x && T - dt < x;
    tr.grow = clamp(T / C.grow, 0, 1); tr.bloom = clamp((T - (C.grow - 0.6)) / (C.bloom - C.grow + 0.6), 0, 1);
    if (at(0.05)) this.emit('liyaSfx', { k: 'sakura' });
    if (T < C.grow && Math.random() < 0.5) fx.parts.push({ x: tr.x + rnd(-6, 6), y: tr.y, vx: rnd(-30, 30), vy: rnd(-40, -10), life: 0.5, max: 0.5, color: '#7a5a3a', size: 2, grav: 120 });
    if (T > C.bloom - 0.3 && T < C.vanish && Math.random() < 0.8) E.petals.push({ x: tr.x + rnd(-44, 44), y: tr.y - rnd(50, 85), vx: rnd(-8, 8), vy: rnd(14, 28), life: 3, rot: rnd(0, 6), c: ['#ffd1e0', '#ff9fc0', '#ffb8d0'][Math.floor(rnd(0, 3))] });
    for (const q of E.petals) { q.life -= dt; q.x += (q.vx + Math.sin(T * 3 + q.rot) * 10) * dt; q.y += q.vy * dt; if (q.y > tr.y) { q.y = tr.y; q.vy = 0; q.vx = 0; q.life -= dt; } }
    E.petals = E.petals.filter((q) => q.life > 0);
    // Liya rises out of the ground, ends up sitting
    if (T >= C.rise && T < C.sit) { const u = smooth((T - C.rise) / (C.sit - C.rise)); l.pose.hidden = false; l.pose.anim = 'lRise'; l.pose.dy = 40 * (1 - u); if (at(C.rise)) { l.animT = 0; fx.burst(l.x, l.y, '#7a5a3a', 10, 50, 0.5, 2, 60); } }
    else if (T >= C.sit && T < C.vanish) { l.pose.hidden = false; l.pose.dy = 0; l.pose.clip = null; if (l.pose.anim !== 'lSit') { l.pose.anim = 'lSit'; l.animT = 0; } }
    else if (T >= C.vanish && T < C.stand) { l.pose.dy = 0; if (at(C.vanish)) { for (let i = 0; i < 70; i++) E.petals.push({ x: tr.x + rnd(-40, 40), y: tr.y - rnd(8, 90), vx: rnd(-70, 70), vy: rnd(-60, 20), life: rnd(1.2, 2.4), rot: rnd(0, 6), c: ['#ffd1e0', '#ff9fc0', '#ffb8d0', '#ffffff'][Math.floor(rnd(0, 4))] }); fx.ring(tr.x, tr.y - 40, '#ffb8d0', 6, 60, 0.5, 2); this.emit('liyaSfx', { k: 'petals' }); } tr.fade = clamp((T - C.vanish) / 0.35, 0, 1); }
    else if (T >= C.stand) { tr.gone = true; if (l.pose.anim !== 'lStand' && l.pose.anim !== 'stance') { l.pose.anim = 'lStand'; l.animT = 0; } else if (l.pose.anim === 'lStand' && l.animT > 0.4) l.pose.anim = 'stance'; }
    if (T >= C.vanish) tr.fade = clamp((T - C.vanish) / 0.35, 0, 1);
    l.animT += dt;
    if (T >= C.length) this.endEntrance();
  },
  liyaEndEntrance() {
    const E = this.entrance; if (!E || E.done) return false;
    E.done = true; E.tree.gone = true; E.petals = []; const l = E.f;
    standOn(l, E.spot.p, E.spot.x); l.pose = null; l.anim = 'stance'; l.animT = 0; l.dir = E.facing;
    for (const f of this.fighters) { f.in.buf = {}; f.in.x = 0; f.in.down = false; f.invuln = 0.6; }
    this.state = 'countdown'; this.countdown = 2.2; return true;
  },

  /* ================= O: TITAN EXECUTION (cinematic) ================= */
  liyaFinisherSetup(C) {
    const f = C.att, t = C.tgt, o = C.o, m = ARENA.platforms[0];
    f.liya.rope = null; f.liya.armor = true; f.act = null; t.act = null; t.held = null;
    o.floor = m; o.gy = m.y; o.gx = clamp(t.x, m.x1 + 110, m.x2 - 110); o.gdir = t.x >= f.x ? -1 : 1; o.side = o.gdir > 0 ? 1 : -1;     // giant faces the arena centre side
    o.gdir = o.gx >= 240 ? -1 : 1;                                                                                                       // giant looks toward the middle
    o.lx = o.gx + (o.gdir > 0 ? -1 : 1) * 118; o.lx = clamp(o.lx, m.x1 + 12, m.x2 - 12);                                                // Liya appears on the arena side the giant is NOT facing away from
    o.trail = []; o.cuts = []; o.gscale = 0.15; o.ganim = 'gIdle'; o.ganimT = 0; o.rot = 0; o.rocks = []; o.cracks = []; o.slash = 0; o.blood = []; o.fade = 0; o.rope = null; o.dust = 0;
    o.prevForm = f.liya.form; o.shown = false;
    t.pose = { anim: 'hurt', hidden: true }; f.pose = { anim: 'idle', hidden: true };
    f.x = f.px = o.lx; f.y = f.py = o.gy; f.vx = f.vy = 0; f.grounded = true; f.dir = o.gx >= f.x ? 1 : -1;
    C.camX = o.gx; C.camY = 135; C.zoom = 0.85;
  },
  cineTitanExec(C, dt, at, setA) {
    const f = C.att, t = C.tgt, o = C.o, fx = this.fx, T = C.t;
    o.ganimT += dt; o.trail = o.trail || []; o.cuts = o.cuts || []; o.info = o.info || { chest: [54, -224], neck: [70, -214], head: [72, -250], hand: [90, -100] };
    const G = (a) => { if (o.ganim !== a) { o.ganim = a; o.ganimT = 0; } }, A = (a) => { setA(f, a); f.pose.anim = a; f.animT = 0; };
    const gpt = (p) => ({ x: o.gx + o.gdir * p[0] / 1.5, y: o.gy + p[1] / 1.5 });
    const put = (x, y) => { f.x = f.px = x; f.y = f.py = y; }, sfx = (k) => this.emit('liyaSfx', { k });
    o.pieces = o.pieces || []; o.splats = o.splats || [];
    const splat = (n, big) => { for (let i = 0; i < n; i++) o.splats.push({ x: rnd(10, 470), y: rnd(8, 210), r: rnd(3, big ? 26 : 15), seed: rnd(0, 6), t: -i * 0.008 }); };
    const spray = (p, n) => { for (let i = 0; i < n; i++) o.blood.push({ x: p.x, y: p.y, vx: rnd(-200, 200), vy: rnd(-220, 60), life: rnd(0.4, 1.1), s: rnd(1, 3.5) }); };
    const cut = (p, ang, len) => { o.impact = 0.11; spray(p, 28); splat(6, false); o.cuts.push({ x: p.x, y: p.y, ang, len, t: 0 }); this.freeze = Math.max(this.freeze, 0.2); fx.shake = 18; this.liyaSteam(p.x, p.y, 22, 16, 8); sfx('slash'); };
    t.x = t.px = o.gx; t.y = t.py = o.gy; t.vx = t.vy = 0;
    if (at(0.05)) { o.beam = 0.5; o.gscale = 0.2; fx.doFlash('#fff2b0', 0.9, 4); fx.shake = 24; sfx('xform'); fx.tint.color = '#0a0206'; fx.tint.to = 0.25; this.liyaSteam(o.gx, o.gy, 70, 60, 14); }
    if (T < 1.5) { o.gscale = 0.2 + 0.8 * smooth(T / 1.2); G('gIdle'); C.camX = o.gx; C.camY = 135; C.zoom = 0.9; if (Math.random() < 0.7) this.liyaSteam(o.gx, o.gy, 3, 50, 11); }
    if (at(1.5)) { G('gRoar'); fx.shake = 22; sfx('roar'); fx.ring(o.gx, o.gy - 150, '#ffffff', 10, 240, 0.6, 5); fx.ring(o.gx, o.gy - 150, '#ffd9a0', 4, 170, 0.6, 3); o.cracks.push({ x: o.gx, y: o.gy, life: 6 }); for (let i = 0; i < 14; i++) o.rocks.push({ x: o.gx + rnd(-100, 100), y: o.gy - 4, vy: rnd(-190, -70), vx: rnd(-60, 60), r: rnd(3, 8), rot: rnd(0, 6), vr: rnd(-6, 6), life: 1.6 }); }
    if (T >= 1.5 && T < 2.6) { C.camX = o.gx; C.camY = 100; C.zoom = 1.15; }
    if (at(2.6)) { G('gIdle'); f.pose.hidden = false; put(o.lx, o.gy); f.dir = o.gx >= f.x ? 1 : -1; A('lHShoot'); C.zoom = 1; }
    // three ODM passes: hook, fly through the target, cut
    const PASS = [[3.0, 'hand', -0.6, 'ARM'], [3.85, 'chest', 0.7, 'BORST'], [4.7, 'neck', -0.2, 'SCHOUDER']];
    PASS.forEach(([t0, part, ang, label], n) => {
      const u = (T - t0) / 0.75; if (u < 0 || u > 1.12) return;
      if (at(t0)) { o.from = { x: f.x, y: f.y }; A('lHPull'); sfx('shoot'); }
      const p = gpt(o.info[part]), side = o.from.x < p.x ? 1 : -1, end = { x: clamp(p.x + side * 90, 20, 460), y: p.y - 34 + n * 14 };
      const v = smooth(Math.min(1, u)), w = 1 - v, cx = 2 * p.x - (o.from.x + end.x) / 2, cy = 2 * (p.y + 16) - (o.from.y + end.y) / 2;
      put(w * w * o.from.x + 2 * w * v * cx + v * v * end.x, w * w * o.from.y + 2 * w * v * cy + v * v * end.y); f.dir = side;
      f.liya.rope = u < 0.42 ? { tx: p.x, ty: p.y, ext: Math.min(1, u / 0.18), hx: f.x, hy: f.y - 26 } : null;
      if (at(t0 + 0.32)) A('lSlash');
      if (at(t0 + 0.4)) { G('gHit'); cut(p, ang, 60); if (part === 'hand') { o.noArm = true; o.pieces.push({ k: 'arm', x: p.x, y: p.y, vx: -side * 40, vy: -120, rot: 0, vr: -side * 6, h: 14 }); } fx.text(label + '!', p.x, p.y - 26, { color: '#ffffff', size: 10, vy: -16, life: 0.6, pop: 1 }); }
      if (at(t0 + 0.75)) G('gIdle');
      C.camX = lerp(f.x, p.x, 0.6); C.camY = clamp(lerp(f.y, p.y, 0.6), 60, 180); C.zoom = 1.15;
    });
    if (at(5.6)) { o.from = { x: f.x, y: f.y }; A('jump'); G('gRoar'); sfx('shoot'); }
    if (T >= 5.6 && T < 6.7) { const n = gpt(o.info.neck), v = smooth((T - 5.6) / 0.8); put(lerp(o.from.x, n.x - o.gdir * 60, v), lerp(o.from.y, n.y - 100, v) - Math.sin(v * Math.PI) * 20); f.dir = n.x >= f.x ? 1 : -1; C.camX = f.x; C.camY = f.y + 20; C.zoom = 1.5; }
    if (at(6.4)) { G('gIdle'); A('lSDraw'); sfx('sword'); o.from = { x: f.x, y: f.y }; }
    if (T >= 6.7 && T < 6.95) { const n = gpt(o.info.neck), v = (T - 6.7) / 0.25; put(lerp(o.from.x, n.x + o.gdir * 70, v), lerp(o.from.y, n.y + 60, v)); C.camX = n.x; C.camY = n.y + 20; C.zoom = 1.1; }
    if (at(6.7)) A('lSlash');
    if (at(6.95)) {
      const n = gpt(o.info.neck), hd = gpt(o.info.head); cut(n, Math.atan2(160, o.gdir * 130), 190); o.impact = 0.24; this.freeze = Math.max(this.freeze, 0.45); fx.shake = 30; splat(16, true); o.noHead = true;
      o.pieces.push({ k: 'head', x: hd.x, y: hd.y, vx: o.gdir * 55, vy: -150, rot: 0, vr: o.gdir * 5, h: 24 });
      for (let i = 0; i < 40; i++) o.blood.push({ x: n.x, y: n.y, vx: rnd(-190, 190), vy: rnd(-210, 30), life: rnd(0.5, 1.2), s: rnd(1, 3) });
      fx.text('NEK!', n.x, n.y - 34, { color: '#ff3a3a', size: 15, vy: -12, life: 0.9, pop: 1 }); G('gStagger');
    }
    if (at(7.5)) { A('fall'); o.from = { x: f.x, y: f.y }; }
    if (T >= 7.5 && T < 8.7) {
      const u = (T - 7.5) / 1.2, lx = clamp(o.gx - o.gdir * 110, 30, 450);
      put(lerp(o.from.x, lx, smooth(u)), lerp(o.from.y, o.gy, u * u)); f.dir = o.gx >= lx ? 1 : -1; C.camX = lerp(C.camX, o.gx, 0.06); C.camY = lerp(C.camY, 130, 0.08); C.zoom = lerp(C.zoom, 1.15, 0.08);
      if (Math.random() < 0.6) { const q = gpt(o.info.neck); this.liyaSteam(q.x, q.y, 2, 10, 8); }
    }
    if (at(8.2)) G('gKneel');
    if (at(8.7)) { put(clamp(o.gx - o.gdir * 110, 30, 450), o.gy); A('land'); fx.shake = 22; sfx('crash'); o.crash = 0; o.cracks.push({ x: o.gx, y: o.gy, life: 3 }); }
    for (const q of o.pieces) {
      q.vy += 330 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
      if (q.y > o.gy - q.h) { q.y = o.gy - q.h; if (q.vy > 60) { fx.shake = Math.max(fx.shake, 12); sfx('crash'); spray(q, 12); o.cracks.push({ x: q.x, y: o.gy, life: 2 }); } q.vy = q.vy > 60 ? -q.vy * 0.35 : 0; q.vx *= 0.6; q.vr *= 0.55; }
    }
    for (const q of o.splats) q.t += dt; o.splats = o.splats.filter((q) => q.t < 1.5);
    if (T > 8.9 && T < 11) { o.fade = clamp((T - 9.4) / 1.3, 0, 1); if (Math.random() < 0.8) this.liyaSteam(o.gx - o.gdir * rnd(20, 150), o.gy, 4, 20, 12); }
    if (at(9.3)) { A('victory'); }
    if (T >= 9.3) { C.camX = lerp(C.camX, f.x, 0.05); C.camY = lerp(C.camY, 150, 0.05); C.zoom = lerp(C.zoom, 1.45, 0.03); }
    if (at(9.7)) { fx.banner = { text: 'LIYA WINS', t: 0, life: 1.8, color: '#ffd9a0' }; this.emit('victory', f); }
    if (T > 3.0 && T < 7.5) { o.trail.push({ x: f.x, y: f.y - 22 }); while (o.trail.length > 16) o.trail.shift(); } else o.trail.shift();
    o.beam = Math.max(0, (o.beam || 0) - dt); o.impact = Math.max(0, (o.impact || 0) - dt); if (o.crash !== undefined) o.crash += dt;
    for (const k of o.cuts) k.t += dt; o.cuts = o.cuts.filter((k) => k.t < 0.45);
    for (const r of o.rocks) { r.y += r.vy * dt; r.vy += 380 * dt; r.x += r.vx * dt; r.rot += r.vr * dt; r.life -= dt; }
    o.rocks = o.rocks.filter((r) => r.life > 0 && r.y < o.gy + 6);
    for (const b of o.blood) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt; b.life -= dt; } o.blood = o.blood.filter((b) => b.life > 0 && b.y < o.gy + 4);
    for (const c of o.cracks) c.life -= dt; o.cracks = o.cracks.filter((c) => c.life > 0);
  },
  liyaFinisherEnd(C) { const f = C.att; f.liya.rope = null; f.liya.armor = false; },
};
