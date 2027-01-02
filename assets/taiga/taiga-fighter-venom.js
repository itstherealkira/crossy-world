// Taiga · THE LAST NIGHT — Venom's game logic (DOM-free, mixed into FightGame.prototype by the core):
// J Dunk Combo (3 punches, uppercut, dunk), K Shadow Sweep, H Ground Dunk (follow-up), U Venom Sky Dunk.
// The Spotlight entrance and the O Ultimate Dunk finisher live in taiga-fighter-venom-cine.js.
import { vfx, updateVfx } from './taiga-fighter-venom-vfx.js';
import { PHYS, ARENA, COMBAT, VENOM, VENOM_HOOPS } from './taiga-fighter-config.js';
import { floorUnder, standOn } from './taiga-fighter-kael.js';
import { VENOM_SKINS } from './taiga-fighter-venom-art.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const BALL_G = 520;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const venomState = () => ({ cd: { j: 0, k: 0, u: 0 }, follow: null, finisherReady: false, hintT: 0, comboN: 0 });
export const skinOf = (f) => VENOM_SKINS[f.costume || 0] || VENOM_SKINS[0];
const platformAt = (x, y) => { let best = null; for (const p of ARENA.platforms) if (x > p.x1 - 2 && x < p.x2 + 2 && p.y >= y - 6 && (!best || p.y < best.y)) best = p; return best; };

export const venomMethods = {
  /* ================= per-frame bookkeeping for the Venom fighter ================= */
  venomTick(f, dt) {
    const V = f.venom;
    for (const k in V.cd) V.cd[k] = Math.max(0, V.cd[k] - dt);
    if (V.follow) { const v = V.follow.v; if (!v.alive || !v.knock || v.knock.kind !== 'sweep' || v.knock.t > VENOM.gdWindow) V.follow = null; }
    if (f.dead || f.koing > 0) { if (f.act && f.act.type === 'venom') this.venomCancel(f); V.follow = null; }
  },
  /** every fighter: knockdown / sit timers and the strike lock that follows the Sky Dunk */
  venomVictimTick(v, dt) {
    if (v.venomLock > 0) v.venomLock = Math.max(0, v.venomLock - dt);
    const K = v.knock; if (!K) return;
    if (!v.alive || v.dead) { v.knock = null; v.sit = null; return; }
    if (!K.hold) K.t += dt;
    if (K.by && K.by.act && K.by.act.type === 'venom' && K.by.act.victim === v && !K.hold) { /* being dunked: the dunk owns the victim */ }
    if (!v.held) {
      v.hitstun = Math.max(v.hitstun, 0.06); v.kbSpeed = 0;
      if (v.grounded) { v.vx *= 0.85; if (!v.sit) { v.sit = K.kind === 'sweep' ? 'half' : 'sit'; this.fx.burst(v.x, v.y - 1, '#b5aec6', 5, 40, 0.3, 1, 0); } }
      if (K.kind === 'sweep' && K.t >= VENOM.gdLate && v.sit === 'half') v.sit = 'sit';        // waking up: sits up, can guard
    }
    if (K.t >= K.len && !K.hold) { v.knock = null; v.sit = null; v.hitstun = 0; v.invuln = Math.max(v.invuln, 0.35); v.landT = 0; this.fx.ring(v.x, v.y - 2, '#ffffff', 2, 14, 0.2, 1); }
  },
  venomCancel(f) {
    const a = f.act; if (a && a.type === 'venom') {
      const v = a.victim; if (v && v.held === f) { v.held = null; v.spin = 0; if (v.knock) v.knock.hold = false; }
      if (a.hoop) { a.hoop.dying = 0.3; }
    }
    this.vcam = null; f.spin = 0; f.act = null; f.alpha = 1;
  },

  /* ================= input ================= */
  venomActions(f) {
    const I = f.in, V = f.venom, act = f.act;
    const sweepRecover = act && act.kind === 'sweep' && act.t >= VENOM.sweep.t[0] + VENOM.sweep.t[1];
    if (act && !sweepRecover) return;
    if (I.buf.fin) { delete I.buf.fin; if (!act) { if (this.canFinisher(f)) { this.startFinisher(f); return; } this.venomHint(f, 'ENEMY NEEDS ' + VENOM.finisherDamage + '% DAMAGE'); } }
    if (I.buf.h) { delete I.buf.h; if (this.venomStartGroundDunk(f)) return; if (!act) this.venomHint(f, 'USE H AFTER A SHADOW SWEEP'); }
    if (act) return;
    if (I.buf.sk1) { delete I.buf.sk1; if (V.cd.u <= 0 && f.grounded) { this.venomStartSky(f); return; } }
    if (I.buf.kick) { delete I.buf.kick; if (V.cd.k <= 0 && f.grounded) { this.venomStartSweep(f); return; } }
    if (I.buf.atk) { delete I.buf.atk; if (V.cd.j <= 0) { this.venomStartCombo(f); return; } }
  },
  venomHint(f, text) { const V = f.venom; if (this.time - V.hintT > 0.9) { V.hintT = this.time; this.fx.text(text, f.x, f.y - 50, { color: skinOf(f).fx, size: 6, vy: -16, life: 0.9 }); } },

  /* ================= small helpers ================= */
  venomBody(f, dt, free) {
    f.vy += PHYS.gravity * dt; f.vy = Math.min(f.vy, PHYS.fallMax);
    if (f.grounded && !free) f.vx -= clamp(f.vx, -PHYS.frictionGround * dt, PHYS.frictionGround * dt);
    else if (!f.grounded) f.vx *= 1 - PHYS.airDrag * dt;
    this.physics(f, dt, false); this.blastCheck(f);
  },
  venomCanHit(f, v) { return v && v !== f && v.alive && !v.held && !(v.venomLock > 0) && !(v.act && v.act.type === 'grab' && v.act.victim); },
  venomPlace(f, x, y) { f.x = f.px = x; f.y = f.py = y; f.vx = 0; f.vy = 0; f.grounded = false; f.plat = null; },
  venomHold(f, v) {                                                          // victim becomes fully controlled by Venom's act
    if (v.act && v.act.type === 'grab' && v.act.victim) this.releaseGrab(v.act.victim);
    v.held = f; v.act = null; v.alpha = 1; v.showNote = false; v.chain = null; v.hitstun = 0; v.stun = 0; v.in.buf = {}; v.knock = null; v.sit = null; v.spin = 0;
    this.tethers = this.tethers.filter((T) => T.owner !== v && T.victim !== v && T.owner !== f && T.victim !== f);
  },
  venomDamage(f, v, dmg) { v.damage = Math.min(COMBAT.maxDamage, v.damage + dmg * (f.diff.dmg || 1)); },
  venomFlash(f, x, y, big) {
    const fx = this.fx, sk = skinOf(f);
    if (sk.id === 'red') { vfx(fx, 'hit', x, y, { dir: f.dir, s: big ? 1.7 : 1.1 }); if (big) vfx(fx, 'wave', x, y + 20, { s: 1.4 }); }
    fx.ring(x, y, '#ffffff', 3, big ? 56 : 30, 0.35, big ? 3 : 2); fx.ring(x, y, sk.fx, 3, big ? 80 : 44, 0.5, 2);
    fx.burst(x, y, sk.fx, big ? 26 : 12, big ? 200 : 130, 0.55, 2, 60); fx.burst(x, y, sk.fxL, big ? 12 : 6, 120, 0.4, 2, 0); fx.burst(x, y, '#ffffff', big ? 8 : 4, 90, 0.3, 2, 0);
    for (let i = 0; i < (big ? 8 : 4); i++) { const a = (i / (big ? 8 : 4)) * 6.283 + rnd(-0.2, 0.2); fx.slashes.push({ x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 5, ang: a, len: big ? 38 : 22, color: i % 2 ? '#fff' : sk.fx, life: 0.2, max: 0.2 }); }
    if (big) fx.doFlash('#ffffff', 0.5, 4);
  },
  /** variant-coloured pixel energy around a point */
  venomAura(f, x, y, n = 1, spread = 10) { const sk = skinOf(f); for (let i = 0; i < n; i++) this.fx.parts.push({ x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), vx: rnd(-14, 14), vy: rnd(-50, -10), life: 0.5, max: 0.5, color: Math.random() < 0.3 ? sk.fxL : sk.fx, size: 2, grav: 0 }); },
  venomTrail(f, x0, y0, x1, y1, w = 3) { const sk = skinOf(f); this.fx.streak(x0, y0, x1, y1, sk.fx, 0.28, w); this.fx.streak(x0, y0 - 1, x1, y1 - 1, sk.fxL, 0.18, 1.2); },
  spawnVHoop(f, o) {
    const sk = skinOf(f), s = o.s, scale = o.scale || 1;
    const h = { owner: f, kind: o.kind || 'free', s, rimX: o.rimX, rimY: o.rimY, px: o.px ?? o.rimX - s * 22, baseY: o.baseY ?? o.rimY + 74, pole: !!o.pole, scale, born: this.time, dying: 0, life: o.life ?? 99, net: 0, flash: 0, color: sk.fx, colorL: sk.fxL, acc: sk.ball || sk.acc };
    this.vhoops = this.vhoops.filter((q) => q.owner !== f); this.vhoops.push(h);
    const fx = this.fx; fx.burst(h.rimX, h.rimY, sk.fx, 16, 100, 0.5, 2, 0); fx.ring(h.rimX, h.rimY, '#ffffff', 3, 26, 0.35, 2); fx.ring(h.rimX, h.rimY, sk.fx, 4, 40, 0.45, 2);
    this.emit('vHoop', f); return h;
  },
  killVHoop(h, t = 0.35) { if (h && !h.dying) { h.dying = t; this.fx.burst(h.rimX, h.rimY, h.color, 10, 70, 0.4, 2, 0); } },
  spawnVBall(f, x, y, vx, vy, o = {}) { this.vballs.push({ owner: f, x, y, vx, vy, bounces: 0, maxB: o.maxB ?? 3, fade: 0, life: VENOM.ballLife + 3, r: 4, spin: 0, trail: o.trail !== false, color: skinOf(f).fx, big: o.big || 0 }); },
  venomHitStrike(f, v, st, i) {
    const hx = clamp(f.x + f.dir * (st.hit.x + st.hit.w * 0.6), v.x - 8, v.x + 8), hy = v.y - 22;
    this.applyHit(f, v, { dmg: st.dmg * (f.diff.dmg || 1), kb: 16, ang: 8, lift: 0, dir: f.dir, sfx: 'punch', id: 'venomJ' + i, fxp: i === 2 ? 2 : 1 }, hx, hy);
    v.vx = f.dir * 28; v.vy = 0; v.hitstun = Math.min(v.hitstun, 0.3);
    const sk = skinOf(f); this.fx.burst(hx, hy, sk.fx, 6, 90, 0.35, 2, 0);
    if (sk.id === 'red') { vfx(this.fx, 'smear', f.x + f.dir * 7, f.y - 28, { dir: f.dir, s: 1 + i * 0.2 }); vfx(this.fx, 'hit', hx, hy, { dir: f.dir, s: 0.7 + i * 0.2 }); this.freeze = Math.max(this.freeze, 0.04 + i * 0.015); } this.fx.ring(hx, hy, sk.fx, 2, 18, 0.25, 2);
  },

  /* ================= J: THE DUNK COMBO ================= */
  venomStartCombo(f) {
    f.vx = 0; f.chain = null; f.venom.comboN++;
    f.act = { type: 'venom', kind: 'j', stage: 0, t: 0, hit: false, victim: null, phase: 0 };
    this.emit('vSwing', f);
  },
  venomUpdateJ(f, a, dt) {
    const fx = this.fx, S = VENOM.jStages[a.stage], [s, c, r] = S.t, prev = a.t; a.t += dt;
    const phase = a.t < s ? 0 : a.t < s + c ? 1 : a.t < s + c + r ? 2 : 3; a.phase = phase;
    if (!a.begun) { a.begun = true; this.venomMagnet(f); }
    // step in during startup + strike so the combo stays connected
    if (phase <= 1) { const e = this.nearestEnemy(f, 80); let v = f.dir * 150; if (e) { const gap = (e.x - f.x) * f.dir; if (gap > -4 && gap < 15) v = 0; } if (f.grounded && f.plat && ((v > 0 && f.x > f.plat.x2 - 4) || (v < 0 && f.x < f.plat.x1 + 4))) v = 0; f.vx = v; }
    this.venomBody(f, dt, phase <= 1);
    if (phase === 1 && !a.hit) {
      const h = S.hit, box = { x: f.dir > 0 ? f.x + h.x : f.x - h.x - h.w, y: f.y + h.y, w: h.w, h: h.h }; a.box = box;
      for (const v of this.fighters) {
        if (!this.venomCanHit(f, v) || (v.invuln > 0.25)) continue;
        if (overlap(box, v.hurtbox())) {
          a.hit = true; a.victim = v;
          if (a.stage < 3) this.venomHitStrike(f, v, S, a.stage);
          else { this.venomUppercut(f, v, a); return; }
          break;
        }
      }
    }
    if (phase === 0 && Math.random() < 0.5) this.venomAura(f, f.x + f.dir * 9, f.y - 28, 1, 4);
    if (phase === 1 && prev < s) { const sk = skinOf(f); fx.arcs.push({ x: f.x + f.dir * 8, y: f.y - 28, r: 15 + a.stage * 2, a0: a.stage === 3 ? 1.2 : -0.9, a1: a.stage === 3 ? -1.4 : 0.9, dir: f.dir, color: sk.fx, w: 3, life: 0.2, max: 0.2 }); this.venomTrail(f, f.x - f.dir * 4, f.y - 28, f.x + f.dir * 24, f.y - 28 - (a.stage === 3 ? 8 : 0), 3); }
    if (phase === 3) {
      if (a.hit && a.stage < 3 && a.victim && a.victim.alive) { a.stage++; a.t = 0; a.hit = false; a.begun = false; a.victim = null; this.emit('vSwing', f); }
      else { f.act = null; f.venom.cd.j = a.stage > 0 ? VENOM.jCd * 0.6 : VENOM.jMiss; }
    }
  },
  /** nudge toward a close enemy at the start of every stage */
  venomMagnet(f) { const e = this.nearestEnemy(f, 70); if (e && (e.x - f.x) * f.dir > 0) { const gap = Math.abs(e.x - f.x); if (gap > 20 && gap < 60 && f.grounded) f.vx = f.dir * 120; } },

  venomUppercut(f, v, a) {
    const S = VENOM.jStages[3], fx = this.fx;
    this.venomDamage(f, v, S.dmg);
    this.fx.text(String(Math.round(S.dmg)), v.x, v.y - 40, { color: '#ffd24a', size: 7, vy: -34, life: 0.6 });
    this.venomHold(f, v); this.venomFlash(f, v.x, v.y - 24, false);
    this.freeze = Math.max(this.freeze, 0.08); fx.shake = Math.max(fx.shake, 5); this.emit('vUpper', f);
    // geometry of the dunk: hoop behind the opponent, inside the arena
    const dir = f.dir, P = platformAt(v.x, v.y) || ARENA.platforms[0];
    const rimX = clamp(v.x + dir * 24, 28, 452), rimY = Math.max(26, P.y - 72);
    const D = { x: rimX - dir * 6, y: rimY + 30 }, A = { x: rimX - dir * 18, y: rimY + 16 };
    a.kind = 'jdunk'; a.t = 0; a.sub = 'rise'; a.victim = v; a.dir = dir; a.P = P; a.rimX = rimX; a.rimY = rimY; a.D = D; a.A = A; a.p0 = { x: f.x, y: f.y }; a.v0 = { x: v.x, y: v.y }; a.done = false; a.blocked = false;
    a.hoop = null; a.hoopT = 0.12; f.vx = 0; f.vy = 0; f.grounded = false; f.plat = null; f.invuln = Math.max(f.invuln, 0.3);
    if (v.hpFrac <= 0) { /* ko'd by the uppercut: let the sequence end */ }
  },
  venomUpdateJDunk(f, a, dt) {
    const V = VENOM, fx = this.fx, v = a.victim, dir = a.dir; a.t += dt; f.invuln = Math.max(f.invuln, 0.2);
    if (!v || !v.alive || v.dead || v.held !== f) { this.venomCancel(f); f.venom.cd.j = 0.6; return; }
    f.vx = f.vy = 0; f.grounded = false; f.plat = null;
    const T = a.t, tR = V.jRise, tP = tR + V.jPull, tS = tP + V.jSlam;
    if (!a.hoop && T >= a.hoopT) { a.hoop = this.spawnVHoop(f, { s: -dir, rimX: a.rimX, rimY: a.rimY, kind: 'j' }); }
    const place = (px, py, vx, vy) => { f.x = f.px = px; f.y = f.py = py; v.x = v.px = vx; v.y = v.py = vy; v.vx = v.vy = 0; v.grounded = false; };
    if (T < tR) {                                                                           // both airborne: rise
      const u = smooth(T / tR), px = lerp(a.p0.x, a.A.x, u), py = lerp(a.p0.y, a.A.y, u) - Math.sin(u * Math.PI) * 10;
      const vx = lerp(a.v0.x, a.A.x + dir * 6, u), vy = lerp(a.v0.y, a.A.y + 20, u) - Math.sin(u * Math.PI) * 14;
      place(px, py, vx, vy); f.dir = dir; a.anim = T < tR * 0.45 ? 'vAir' : 'vHeadHand'; v.dir = -dir;
      if (Math.random() < 0.7) { this.venomAura(f, f.x, f.y - 20, 1, 8); fx.parts.push({ x: f.x - dir * 4, y: f.y - 4, vx: 0, vy: 20, life: 0.25, max: 0.25, color: skinOf(f).fxL, size: 2, grav: 0 }); }
    } else if (T < tP) {                                                                    // pull the ball arm backward
      const u = smooth((T - tR) / V.jPull), px = a.A.x - dir * 6 * u, py = a.A.y - 5 * u;
      place(px, py, px + dir * 6, py + 20); a.anim = 'vPullBack';
      if (!a.ballOut) { a.ballOut = true; fx.ring(f.x, f.y - 30, skinOf(f).fx, 2, 18, 0.3, 2); this.emit('vBall', f); }
      this.venomAura(f, f.x, f.y - 30, 1, 6);
    } else if (T < tS) {                                                                    // legs stretch, powerful dunk
      const u = smooth((T - tP) / V.jSlam), px = lerp(a.A.x - dir * 6, a.D.x, u), py = lerp(a.A.y - 5, a.D.y, u);
      place(px, py, px + dir * 6, py + 20); a.anim = 'vSlam';
      if (Math.random() < 0.9) this.venomTrail(f, f.x - dir * 4, f.y - 30, f.x - dir * 4, f.y - 50, 2);
      if (!a.done && u > 0.8) this.venomDunkHit(f, v, a);
    } else {
      if (!a.done) this.venomDunkHit(f, v, a);
      const u = (T - tS) / V.jAfter;
      f.x = f.px = a.D.x - dir * 4 * u; if (!a.rel) { a.rel = true; this.venomReleaseSit(f, v, a); }
      if (T >= tS + 0.12) { f.vy = 30; f.vx = -dir * 20; f.act = null; f.venom.cd.j = V.jCd; this.killVHoop(a.hoop, 0.5); }
    }
  },
  venomDunkHit(f, v, a) {
    a.done = true; const fx = this.fx, sk = skinOf(f), h = a.hoop;
    this.venomDamage(f, v, VENOM.jDunkDmg);                                                    // the dunk is NOT blockable
    if (h) { h.flash = 1; h.net = 0.5; }
    this.spawnVBall(f, a.rimX, a.rimY + 4, -a.dir * 8, 60, { maxB: 3 });
    this.venomFlash(f, a.rimX, a.rimY + 8, true);
    fx.text('DUNK!', a.rimX, a.rimY - 14, { color: sk.fx, size: 11, vy: -26, life: 0.9, pop: 1 }); fx.text(String(VENOM.jDunkDmg), v.x, v.y - 40, { color: '#ffd24a', size: 8, vy: -30, life: 0.7 });
    fx.shake = Math.max(fx.shake, 9); this.freeze = Math.max(this.freeze, 0.12); this.emit('vDunk', f); this.checkKO(v, f);
  },
  venomReleaseSit(f, v, a) {
    v.held = null; v.spin = 0; v.vx = 0; v.vy = 90; v.grounded = false; v.plat = null; v.dir = a.dir; v.invuln = 0.1;
    v.knock = { t: 0, len: 1.0, late: 99, kind: 'sit', by: f }; v.hitstun = 1.2; v.kbSpeed = 0; v.px = v.x; v.py = v.y;
    // the opponent must land on a platform: keep them on the platform of the hoop
    const P = a.P; v.x = v.px = clamp(a.rimX, P.x1 + 6, P.x2 - 6);
  },

  /* ================= K: SHADOW SWEEP ================= */
  venomStartSweep(f) {
    f.vx = 0; f.chain = null; f.act = { type: 'venom', kind: 'sweep', t: 0, hit: false, ang: 0 }; this.emit('vSweep', f);
    this.fx.burst(f.x, f.y - 2, skinOf(f).fx, 6, 60, 0.3, 1, 0);
  },
  venomUpdateSweep(f, a, dt) {
    const S = VENOM.sweep, [s, c, r] = S.t, fx = this.fx, sk = skinOf(f); const prev = a.t; a.t += dt;
    const phase = a.t < s ? 0 : a.t < s + c ? 1 : a.t < s + c + r ? 2 : 3; a.phase = phase;
    a.anim = phase === 0 ? 'vSweepWind' : phase === 1 ? 'vSweep' : 'vSweepWind';
    if (phase === 1) {
      let v = f.dir * (S.travel / c);
      const e = this.nearestEnemy(f, 60); if (e && (e.x - f.x) * f.dir < 14 && (e.x - f.x) * f.dir > -6) v = 0;
      if (f.plat && ((v > 0 && f.x > f.plat.x2 - 4) || (v < 0 && f.x < f.plat.x1 + 4))) v = 0;
      f.vx = v;
      if (prev < s) { fx.burst(f.x - f.dir * 4, f.y - 1, '#c9b79a', 6, 60, 0.3, 1, 0); if (sk.id === 'red') vfx(fx, 'smear', f.x + f.dir * 8, f.y - 7, { dir: f.dir, s: 1.4 }); }
      a.ang += dt * 22; fx.arcs.push({ x: f.x, y: f.y - 5, r: 17 + Math.sin(a.ang) * 2, a0: -0.2, a1: -2.9, dir: f.dir, color: sk.fx, w: 3, life: 0.12, max: 0.12 });
      fx.streak(f.x + f.dir * 6, f.y - 4, f.x + f.dir * 30, f.y - 2, sk.fx, 0.14, 2.5);
      if (!a.hit) {
        const h = S.hit, box = { x: f.dir > 0 ? f.x + h.x : f.x - h.x - h.w, y: f.y + h.y, w: h.w, h: h.h }; a.box = box;
        for (const v of this.fighters) {
          if (!this.venomCanHit(f, v) || v.invuln > 0.25 || !v.grounded) continue;                    // a low sweep misses jumpers
          if (overlap(box, v.hurtbox())) { a.hit = true; this.venomSweepHit(f, v); break; }
        }
      }
    } else if (phase === 2) f.vx *= 0.8;
    this.venomBody(f, dt, phase === 1);
    if (phase === 3) { f.act = null; f.venom.cd.k = S.cd; }
  },
  venomSweepHit(f, v) {
    const S = VENOM.sweep, fx = this.fx, sk = skinOf(f), d = f.dir;
    this.venomDamage(f, v, S.dmg);
    if (v.act && v.act.type === 'grab' && v.act.victim) this.releaseGrab(v.act.victim);
    v.act = null; v.alpha = 1; v.showNote = false; v.chain = null; v.comboN = 0; v.in.buf = {}; v.stun = 0; v.spin = 0;
    v.knock = { t: 0, len: VENOM.knockdown, late: VENOM.gdLate, kind: 'sweep', by: f }; v.sit = null;
    v.vx = d * 55; v.vy = -150; v.grounded = false; v.plat = null; v.dir = -d; v.hitstun = VENOM.knockdown + 0.2; v.kbSpeed = 0; v.invuln = 0.12;
    f.venom.follow = { v };
    const hx = v.x - d * 4, hy = v.y - 8;
    if (sk.id === 'red') { vfx(fx, 'hit', hx, hy, { dir: d, s: 1.3 }); vfx(fx, 'wave', hx, v.y, {}); }
    fx.impact(hx, hy, d, 3, sk.fx); fx.ring(hx, hy, '#ffffff', 3, 36, 0.3, 3); fx.burst(hx, hy, sk.fx, 12, 150, 0.4, 2, 120); fx.text(String(S.dmg), hx, hy - 14, { color: '#ffd24a', size: 8, vy: -34, life: 0.7 });
    fx.text('SWEEP! PRESS H', v.x, v.y - 48, { color: sk.fx, size: 7, vy: -14, life: 1.1 });
    this.freeze = Math.max(this.freeze, 0.09); fx.shake = Math.max(fx.shake, 6); this.emit('vSweepHit', f); this.checkKO(v, f);
  },

  /* ================= H: GROUND DUNK (only after a Shadow Sweep) ================= */
  venomStartGroundDunk(f) {
    const F = f.venom.follow; if (!F || !f.grounded || f.hitstun > 0 || f.stun > 0) return false;
    const v = F.v; if (!v.alive || !v.knock || v.knock.kind !== 'sweep' || v.knock.t > VENOM.gdWindow || v.held) return false;
    const K = v.knock, dir = Math.sign(v.x - f.x) || f.dir, P = platformAt(v.x, v.y) || ARENA.platforms[0];
    K.hold = true; f.venom.follow = null; f.vx = 0; f.dir = dir; f.chain = null;
    const rimX = clamp(v.x + dir * 8, P.x1 + 14, P.x2 - 14), rimY = P.y - VENOM.gd.rim - 6;
    const hoop = this.spawnVHoop(f, { s: -dir, rimX, rimY, kind: 'gd', pole: true, baseY: P.y });       // the hoop appears behind the grounded opponent
    f.act = { type: 'venom', kind: 'gd', sub: 'ball', t: 0, victim: v, dir, P, rimX, rimY, hoop, blockable: K.t >= VENOM.gdLate, p0: { x: f.x, y: f.y }, D: { x: rimX - dir * 6, y: rimY + 30 }, done: false };
    if (skinOf(f).id === 'red') vfx(this.fx, 'charge', f.x + dir * 8, f.y - 22, {});
    this.emit('vBall', f); return true;
  },
  venomUpdateGD(f, a, dt) {
    const G = VENOM.gd, v = a.victim, dir = a.dir, fx = this.fx, sk = skinOf(f); a.t += dt;
    if (!v || !v.alive || v.dead) { if (v && v.knock) v.knock.hold = false; this.venomCancel(f); return; }
    f.invuln = Math.max(f.invuln, 0.15);
    if (a.sub === 'ball') {                                                                        // Venom takes out the basketball
      a.anim = 'vBall'; this.venomBody(f, dt); this.venomAura(f, f.x + dir * 8, f.y - 20, 1, 5);
      if (a.t >= G.ball) { a.sub = 'jump'; a.t = 0; a.p0 = { x: f.x, y: f.y }; f.grounded = false; f.plat = null; this.emit('vSwing', f); }
    } else if (a.sub === 'jump') {                                                                 // jump at the grounded opponent
      const u = smooth(a.t / G.jump); f.vx = f.vy = 0; f.grounded = false;
      f.x = f.px = lerp(a.p0.x, a.D.x, u); f.y = f.py = lerp(a.p0.y, a.D.y, u) - Math.sin(u * Math.PI) * 24; f.dir = dir;
      a.anim = u < 0.7 ? 'vGDJump' : 'vHeadHand'; this.venomAura(f, f.x, f.y - 18, 1, 8); fx.streak(f.x - dir * 6, f.y - 10, f.x - dir * 14, f.y - 4, sk.fx, 0.18, 2);
      v.x = v.px = lerp(v.x, a.rimX, 0.3);
      if (a.t >= G.jump) { a.sub = 'slam'; a.t = 0; this.venomHold(f, v); if (v.knock) { v.knock.hold = true; } }
    } else if (a.sub === 'slam') {                                                                 // one hand on the head, the other dunks
      const u = smooth(a.t / G.slam); f.x = f.px = a.D.x; f.y = f.py = a.D.y + Math.sin(u * Math.PI) * -4; f.vx = f.vy = 0; f.grounded = false; a.anim = 'vSlam';
      v.x = v.px = a.rimX; v.y = v.py = a.P.y; v.vx = v.vy = 0; v.grounded = true; v.sit = 'sit';
      if (!a.done && u > 0.7) this.venomGDHit(f, v, a);
      if (a.t >= G.slam) { a.sub = 'after'; a.t = 0; }
    } else {
      this.venomBody(f, dt); a.anim = 'vSlam';
      if (a.t >= G.after) { f.act = null; f.venom.cd.k = Math.max(f.venom.cd.k, 0.6); this.killVHoop(a.hoop, 0.5); }
    }
  },
  venomGDHit(f, v, a) {
    a.done = true; const G = VENOM.gd, fx = this.fx, sk = skinOf(f), h = a.hoop, dir = a.dir;
    const blocked = a.blockable && v.in.down && v.grounded;
    v.held = null; v.spin = 0;
    if (blocked) {
      this.venomDamage(f, v, G.blockedDmg); v.knock = null; v.sit = null; v.hitstun = 0; v.invuln = 0.4;
      this.spawnVBall(f, a.rimX, a.rimY, -dir * 150, -210, { maxB: 2 });
      fx.impact(a.rimX, a.rimY + 14, dir, 2, '#ffffff'); fx.text('BLOCKED!', v.x, v.y - 44, { color: '#ffffff', size: 10, vy: -26, life: 0.9 }); fx.ring(v.x, v.y - 18, '#ffffff', 4, 40, 0.3, 3);
      f.act = null; f.vx = -dir * 130; f.vy = -120; f.grounded = false; f.plat = null; f.hitstun = 0.35; f.kbSpeed = 120; f.invuln = 0.3; this.killVHoop(h, 0.4);
      this.freeze = Math.max(this.freeze, 0.08); fx.shake = Math.max(fx.shake, 5); this.emit('vBlocked', f); this.checkKO(v, f); return;
    }
    this.venomDamage(f, v, G.dmg);
    if (h) { h.flash = 1; h.net = 0.5; }
    v.knock = { t: 0, len: G.stun + 0.4, late: 99, kind: 'sit', by: f }; v.hitstun = G.stun + 0.6; v.kbSpeed = 0; v.sit = 'sit'; v.invuln = 0.1; v.in.buf = {};
    this.spawnVBall(f, a.rimX, a.rimY + 4, -dir * 10, 80, { maxB: 3 });
    this.venomFlash(f, a.rimX, a.rimY + 10, true);
    fx.text('GROUND DUNK!', a.rimX, a.rimY - 14, { color: sk.fx, size: 10, vy: -26, life: 1.0, pop: 1 }); fx.text(String(G.dmg), v.x, v.y - 40, { color: '#ffd24a', size: 8, vy: -30, life: 0.7 });
    fx.shake = Math.max(fx.shake, 11); this.freeze = Math.max(this.freeze, 0.14); this.emit('vDunk', f); this.checkKO(v, f);
  },

  /* ================= U: VENOM SKY DUNK ================= */
  venomStartSky(f) {
    f.vx = 0; f.chain = null; f.venom.cd.u = VENOM.sky.whiffCd;
    f.act = { type: 'venom', kind: 'sky', sub: 'reach', t: 0, victim: null, anim: 'vGrab' }; this.emit('vReach', f);
    if (skinOf(f).id === 'red') vfx(this.fx, 'charge', f.x + f.dir * 9, f.y - 28, {});
  },
  venomSkyTarget(f) {
    const S = VENOM.sky;
    for (const v of this.fighters) {
      if (!this.venomCanHit(f, v) || v.invuln > 0) continue;
      const dx = (v.x - f.x) * f.dir;
      if (dx > -6 && dx <= S.range && Math.abs(v.y - f.y) <= S.vrange) return v;
    }
    return null;
  },
  venomPickHoop(x, y) {
    let best = null, bd = Infinity;
    for (const sp of VENOM_HOOPS) {
      const p = ARENA.platforms.find((q) => q.id === sp.plat) || ARENA.platforms[0], rimX = sp.x + sp.side * 22, rimY = p.y - 74, d = Math.hypot(rimX - x, rimY - y);
      if (d < bd) { bd = d; best = { sp, p, rimX, rimY }; }
    }
    return best;
  },
  venomUpdateSky(f, a, dt) {
    const S = VENOM.sky, fx = this.fx, sk = skinOf(f); a.t += dt; const v = a.victim;
    if (v && (!v.alive || v.dead || v.held !== f)) { this.venomCancel(f); f.venom.cd.u = S.cd * 0.5; return; }
    if (v) f.invuln = Math.max(f.invuln, 0.2);
    if (a.sub === 'reach') {
      this.venomBody(f, dt); a.anim = 'vGrab';
      if (a.t >= S.reach && a.t <= S.reach + S.window) {
        const t = this.venomSkyTarget(f);
        if (t) {                                                                                    // Scene 1: grab by the collar
          a.victim = t; a.sub = 'grab'; a.t = 0; a.p0 = { x: f.x, y: f.y }; this.venomHold(f, t); f.venom.cd.u = S.cd;
          fx.ring(t.x, t.y - 28, sk.fx, 3, 26, 0.3, 2); this.venomFlash(f, t.x, t.y - 26, false); this.freeze = Math.max(this.freeze, 0.08); this.emit('vGrab', f);
        }
      } else if (a.t > S.reach + S.window + S.whiff) { f.act = null; }
    } else if (a.sub === 'grab') {                                                                  // lifts the opponent into the air with her
      const u = smooth(a.t / S.grab); a.anim = 'vHold'; f.vx = f.vy = 0; f.grounded = false;
      f.x = f.px = a.p0.x; f.y = f.py = a.p0.y - 10 * u; v.x = v.px = f.x + f.dir * 8; v.y = v.py = f.y + 6 - 12 * u; v.dir = -f.dir;
      if (a.t >= S.grab) { a.sub = 'rise'; a.t = 0; a.cx = f.x; a.cy = f.y - 10; a.ang = 0; a.apexY = Math.max(56, a.p0.y - S.riseH); this.emit('vSpin', f); }
    } else if (a.sub === 'rise') {                                                                  // Scene 2: both spin rapidly while rising
      const u = smooth(a.t / S.rise); a.ang += dt * (16 + u * 12);
      const cy = lerp(a.cy, a.apexY, u), cx = a.cx, R = 11 + 5 * u;
      f.x = f.px = cx + Math.cos(a.ang) * R; f.y = f.py = cy + 18 + Math.sin(a.ang) * R * 0.45;
      v.x = v.px = cx - Math.cos(a.ang) * R; v.y = v.py = cy + 18 - Math.sin(a.ang) * R * 0.45;
      f.spin = a.ang * f.dir; v.spin = a.ang * f.dir + Math.PI; a.anim = 'vSpin'; f.vx = f.vy = 0;
      if (Math.floor(a.t * 18) !== Math.floor((a.t - dt) * 18)) { fx.swirls.push({ x: cx, y: cy + 22, r: 18 + u * 14, life: 0.32, max: 0.32, c1: sk.fx, c2: sk.fxL }); this.venomTrail(f, f.x, f.y - 16, f.x - Math.sin(a.ang) * 14, f.y - 16 - Math.cos(a.ang) * 6, 3); this.venomTrail(f, v.x, v.y - 16, v.x + Math.sin(a.ang) * 14, v.y - 16, 3); }
      this.venomAura(f, cx, cy + 14, 2, 16);
      this.vcam = { x: cx, y: Math.max(70, cy + 10), zoom: 1.2 };
      if (a.t >= S.rise) {                                                                          // Scene 3: the hoop appears at the nearest reachable hoop location
        const spot = this.venomPickHoop(cx, cy), { sp, p } = spot; a.spot = spot;
        a.hoop = this.spawnVHoop(f, { s: sp.side, rimX: spot.rimX, rimY: spot.rimY, px: sp.x, baseY: p.y, pole: true, kind: 'sky', life: 99 });
        a.sub = 'hang'; a.t = 0; a.cy = cy; this.emit('vHoop', f);
      }
    } else if (a.sub === 'hang') {                                                                  // camera shows the upcoming attack
      const spot = a.spot; a.ang += dt * 24; const R = 16;
      f.x = f.px = a.cx + Math.cos(a.ang) * R; f.y = f.py = a.cy + 18 + Math.sin(a.ang) * R * 0.45; v.x = v.px = a.cx - Math.cos(a.ang) * R; v.y = v.py = a.cy + 18 - Math.sin(a.ang) * R * 0.45;
      f.spin = a.ang * f.dir; v.spin = a.ang * f.dir + Math.PI; a.anim = 'vSpin'; this.venomAura(f, a.cx, a.cy + 14, 2, 18);
      this.vcam = { x: (a.cx + spot.rimX) / 2, y: (a.cy + spot.rimY) / 2 + 24, zoom: 1.3 };
      if (a.t >= S.rimGap) { a.sub = 'dive'; a.t = 0; a.dx0 = a.cx; a.dy0 = a.cy + 18; this.emit('vDive', f); }
    } else if (a.sub === 'dive') {                                                                  // Scene 4+5: dive and dunk the opponent through the hoop
      const spot = a.spot, u = a.t / S.dive, e = u * u * (3 - 2 * u * 0.4), px = lerp(a.dx0, spot.rimX, e), py = lerp(a.dy0, spot.rimY - 8, e) - Math.sin(u * Math.PI) * 6;
      f.dir = spot.rimX >= a.dx0 ? 1 : -1; const ang = Math.atan2(spot.rimY - a.dy0, spot.rimX - a.dx0);
      f.spin = 0; v.spin = 0; a.ang += dt * 20;
      f.x = f.px = px; f.y = f.py = py; v.x = v.px = px + Math.cos(ang) * 10; v.y = v.py = py + 12 + Math.sin(ang) * 12; v.spin = a.ang * f.dir; a.anim = 'vDive'; f.spin = ang * 0.5 * f.dir;
      this.venomTrail(f, px - Math.cos(ang) * 20, py - Math.sin(ang) * 20 - 14, px, py - 14, 4); this.venomAura(f, px, py - 10, 3, 9);
      this.vcam = { x: (px + spot.rimX) / 2, y: (py + spot.rimY) / 2 + 14, zoom: 1.25 };
      if (a.t >= S.dive) this.venomSkyImpact(f, v, a);
    } else if (a.sub === 'after') {                                                                 // Scene 6
      a.anim = 'vHang'; this.venomBody(f, dt);
      if (a.t >= 0.45 && f.grounded || a.t > 1.2) { f.act = null; this.vcam = null; }
    }
  },
  venomSkyImpact(f, v, a) {
    const S = VENOM.sky, fx = this.fx, sk = skinOf(f), spot = a.spot, p = spot.p;
    this.venomDamage(f, v, S.dmg);
    const h = a.hoop; if (h) { h.flash = 1; h.net = 0.6; h.life = S.hoopLife; h.born = h.born; }
    // Venom lands on the hoop's platform; the opponent falls through the net and lands in the arena, stunned
    f.spin = 0; v.spin = 0; v.held = null; f.dir = f.dir || 1;
    v.x = v.px = clamp(spot.rimX, p.x1 + 8, p.x2 - 8); v.y = v.py = spot.rimY + 6; v.vx = 0; v.vy = 140; v.grounded = false; v.plat = null; v.dir = -f.dir; v.kbSpeed = 0; v.hitstun = 0.15; v.invuln = 0.1;
    v.stun = S.stun; v.stunKind = 'vdunk'; v.stunImmune = S.stun + 0.8; v.venomLock = S.stun + 0.15; v.knock = null; v.sit = null; v.in.buf = {};
    f.x = f.px = clamp(spot.rimX - f.dir * 16, p.x1 + 8, p.x2 - 8); f.y = f.py = spot.rimY + 14; f.vx = -f.dir * 20; f.vy = 40;
    this.spawnVBall(f, spot.rimX, spot.rimY + 6, 0, 60, { maxB: 2 });
    this.venomFlash(f, spot.rimX, spot.rimY + 6, true);
    for (let i = 0; i < 5; i++) fx.ring(spot.rimX, spot.rimY + 6, i % 2 ? sk.fxL : sk.fx, 4, 70 + i * 26, 0.5 + i * 0.1, 4 - i * 0.6);
    fx.burst(spot.rimX, spot.rimY + 6, sk.fx, 40, 260, 0.8, 3, 100); fx.burst(spot.rimX, spot.rimY + 6, '#ffffff', 14, 180, 0.5, 2, 0);
    if (sk.id === 'red') vfx(fx, 'pillar', spot.rimX, spot.rimY + 40, { s: 1.3 });
    fx.text('SKY DUNK!', spot.rimX, spot.rimY - 18, { color: sk.fx, size: 12, vy: -24, life: 1.2, pop: 1 }); fx.text(String(S.dmg), v.x, v.y - 30, { color: '#ffd24a', size: 9, vy: -30, life: 0.8 });
    fx.shake = Math.max(fx.shake, 14); this.freeze = Math.max(this.freeze, 0.16); this.emit('vDunk', f); this.checkKO(v, f);
    a.sub = 'after'; a.t = 0; this.vcam = { x: spot.rimX, y: spot.rimY + 30, zoom: 1.25 };
  },

  /* ================= act dispatcher (movement fully owned here) ================= */
  venomUpdateAct(f, dt) {
    const a = f.act;
    switch (a.kind) {
      case 'j': this.venomUpdateJ(f, a, dt); break;
      case 'jdunk': this.venomUpdateJDunk(f, a, dt); break;
      case 'sweep': this.venomUpdateSweep(f, a, dt); break;
      case 'gd': this.venomUpdateGD(f, a, dt); break;
      case 'sky': this.venomUpdateSky(f, a, dt); break;
      default: this.venomUpdateCine ? this.venomUpdateCine(f, dt) : (f.act = null);
    }
  },

  /* ================= game-level: hoops + balls ================= */
  updateVenom(dt) {
    updateVfx(this.fx, dt);
    for (const v of this.fighters) this.venomVictimTick(v, dt);
    for (const h of this.vhoops) { h.flash = Math.max(0, h.flash - dt * 2.5); h.net = Math.max(0, h.net - dt); if (h.dying > 0) { h.dying -= dt; if (h.dying <= 0) h.gone = true; } else if (h.life < 90) { h.life -= dt; if (h.life <= 0) this.killVHoop(h, 0.5); } }
    this.vhoops = this.vhoops.filter((h) => !h.gone);
    for (const b of this.vballs) {
      b.spin += dt * 10; b.life -= dt;
      if (b.fade > 0) { b.fade -= dt; continue; }
      const py = b.y; b.vy += BALL_G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.trail && Math.random() < 0.7) this.fx.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.22, max: 0.22, color: b.color, size: 2, grav: 0 });
      for (const p of ARENA.platforms) if (b.vy > 0 && b.x > p.x1 && b.x < p.x2 && py <= p.y - 3 && b.y >= p.y - 4) {
        b.y = p.y - 4; b.bounces++; b.vy *= -0.55; b.vx *= 0.7; this.emit('vBounce', b.owner);
        this.fx.burst(b.x, p.y - 1, '#c9b79a', 3, 40, 0.25, 1, 60); this.fx.ring(b.x, p.y - 1, b.color, 1, 8, 0.18, 1);
        if (b.bounces >= b.maxB || Math.abs(b.vy) < 40) { b.fade = 0.3; b.vx = 0; b.vy = 0; }
        break;
      }
      if (b.y > 330 || b.life <= 0) b.fade = 0.01;
    }
    this.vballs = this.vballs.filter((b) => !(b.fade <= 0 && (b.y > 330 || b.life <= 0)) && !(b.fade > 0 && b.fade < 0.011 && b.life <= 0));
    this.vballs = this.vballs.filter((b) => b.life > -1);
  },

  /* ================= animation name ================= */
  venomAnim(f) {
    const a = f.act; if (!a || a.type !== 'venom') return false;
    f._va = a.anim || (a.kind === 'j' ? VENOM.jStages[a.stage].anim : a.kind === 'sweep' ? 'vSweepWind' : 'idle'); return true;
  },
};
