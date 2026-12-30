// Taiga · THE LAST NIGHT — Ase's game logic (DOM-free, mixed into FightGame.prototype by the core):
// basketball (J ball, K dribble, jump = hold, W shoot/dunk, steals, blocks), U tackle + feet grab/swing/throw,
// I special ball (exactly 40%) and the O "FATALITY" cinematic (only unlocked by a special-ball score).
import { PHYS, ARENA, COMBAT, ASE } from './taiga-fighter-config.js';
import { floorUnder, standOn } from './taiga-fighter-kael.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const BALL_G = 520;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const grow = (b, p) => ({ x: b.x - p, y: b.y - p, w: b.w + p * 2, h: b.h + p * 2 });

export const aseState = () => ({ mode: 'none', life: 0, resume: false, rt: 0, holdT: 0, finisherReady: false, follow: null, celebT: 0, blockT: 0, special: false });

/** scoring chance of the normal ball: 90% at the rim, 12% from far away */
export const shotChance = (dist) => lerp(ASE.pMax, ASE.pMin, clamp(dist / ASE.pFar, 0, 1));

export const aseMethods = {
  /* ================= per-frame bookkeeping (runs for Ase every step, also while locked) ================= */
  aseTick(f, dt) {
    const A = f.ase;
    f.speedMul = A.mode === 'dribble' ? ASE.dribbleSpeed : 1;
    A.celebT = Math.max(0, A.celebT - dt); A.blockT = Math.max(0, A.blockT - dt);
    if (A.follow) { A.follow.t -= dt; const v = A.follow.v; if (A.follow.t <= 0 || !v.alive || v.stun <= 0.3 || v.held) A.follow = null; }
    if (f.dead || f.koing > 0) { if (A.mode !== 'none') this.aseEnd(f, 'dead'); A.follow = null; return; }
    if (A.mode === 'none') return;
    const act = f.act && f.act.type === 'ase' ? f.act : null;
    if ((A.mode === 'pull' || A.mode === 'special') && !act) { this.aseEnd(f, 'cancel'); return; }
    if ((A.mode === 'shoot' || A.mode === 'dunk') && !act) { A.mode = 'retrieve'; A.rt = ASE.retrieve; }
    A.life -= dt; if (A.life <= 0 && !act && A.mode !== 'special') { this.aseEnd(f, 'timeout'); return; }
    // a hit interrupts dribbling; holding the ball without dribbling = the ball is loose and can be taken
    const hitNow = f.hitstun > 0 || f.stun > 0;
    if (hitNow && !A.inHit) {                                     // first frame of a hit
      A.inHit = true;
      if (A.mode === 'dribble') A.mode = 'ready';
      else if (A.mode === 'ready' || A.mode === 'hold') { this.aseSteal(f, this.nearestEnemy(f)); return; }
    } else if (!hitNow) A.inHit = false;
    if (!act) {
      if ((A.mode === 'dribble' || A.mode === 'ready') && !f.grounded) { A.resume = A.mode === 'dribble'; A.mode = 'hold'; A.holdT = 0; this.emit('aseGrab', f); }
      else if (A.mode === 'hold') { A.holdT += dt; if (f.grounded) { A.mode = A.resume ? 'dribble' : 'ready'; if (A.resume) this.emit('aseBounce', f); } }
      else if (A.mode === 'retrieve') { A.rt -= dt; if (A.rt <= 0) { A.mode = f.grounded ? 'ready' : 'hold'; A.resume = false; this.fx.ring(f.x + f.dir * 8, f.y - 20, '#e8812c', 2, 12, 0.25, 1); } }
    }
    if (A.mode === 'dribble' && (f.anim === 'bDribble' || f.anim === 'bDribbleRun')) {          // bounce effects in sync with the sprite
      const p = f.animT * 2.2 + 0.5;
      if (Math.floor(p) !== Math.floor(p - dt * 2.2)) { this.emit('aseBounce', f); this.fx.burst(f.x + f.dir * 12, f.y, '#c9b79a', 3, 40, 0.25, 1, 60); this.fx.ring(f.x + f.dir * 12, f.y - 1, '#e8812c', 1, 7, 0.18, 1); }
    }
    if (A.mode === 'ready' || A.mode === 'hold') {                // steal by an attacking opponent next to Ase
      for (const o of this.enemies(f)) {
        if (!o.alive || !o.act || o.held) continue;
        if (Math.abs(o.x - f.x) <= ASE.stealRange && Math.abs(o.y - f.y) <= 36) { this.aseSteal(f, o); return; }
      }
    }
  },
  aseEnd(f, why) {
    const A = f.ase, wasSpecial = A.mode === 'special' || A.special;
    A.mode = 'none'; A.special = false; A.resume = false; f.speedMul = 1;
    if (this.hoop && this.hoop.owner === f && !this.hoop.dying) { this.hoop.dying = wasSpecial && why !== 'cancel' ? 1.1 : 0.4; this.fx.burst(this.hoop.rimX, this.hoop.rimY, '#e8812c', 8, 60, 0.4, 2, 0); }
    if (why === 'timeout') this.fx.text('BALL AWAY', f.x, f.y - 48, { color: '#e8812c', size: 7, vy: -20, life: 0.8 });
    f.cd.atk = Math.max(f.cd.atk, ASE.pullCd);
  },
  aseSteal(f, o) {
    const fx = this.fx, hx = f.x + f.dir * 8, hy = f.y - 20;
    fx.text('STOLEN!', f.x, f.y - 52, { color: '#ffd24a', size: 10, vy: -26, life: 0.9 }); fx.impact(hx, hy, o ? Math.sign(o.x - f.x) || 1 : 1, 2, '#e8812c'); fx.burst(hx, hy, '#e8812c', 10, 120, 0.4, 2, 200);
    this.balls.push({ state: 'loose', owner: f, x: hx, y: hy, vx: (o ? Math.sign(o.x - f.x) || f.dir : f.dir) * 110, vy: -190, life: 1.6, spin: 0 });
    this.aseEnd(f, 'steal'); if (!f.act) f.act = { type: 'ase', kind: 'react', anim: 'bSteal', t: 0, len: 0.45 };
    this.freeze = Math.max(this.freeze, 0.05); this.emit('aseSteal', f);
  },
  aseSelfDamage(f, amount) { f.damage = Math.min(COMBAT.maxDamage, f.damage + amount); this.checkKO(f, f); },

  /* ================= input ================= */
  aseActions(f) {
    const I = f.in, A = f.ase, act = f.act;
    if (act) return;
    if (I.buf.fin) { delete I.buf.fin; if (this.canFinisher(f)) { this.startFinisher(f); return; } else this.aseLockedHint(f); }
    if (I.buf.sk1) {                                                                     // U: tackle, or grab after a tackle
      delete I.buf.sk1;
      const fl = A.follow;
      if (fl && Math.abs(fl.v.x - f.x) <= 62 && Math.abs(fl.v.y - f.y) <= 30 && fl.v.grounded) { this.aseStartGrabFeet(f, fl.v); return; }
      if (f.cd.sk1 <= 0 && f.grounded && this.nearestEnemy(f)) { if (A.mode !== 'none') this.aseEnd(f, 'swap'); this.aseStartTackle(f); return; }
    }
    if (I.buf.sk2) {                                                                     // I: special ball
      delete I.buf.sk2;
      if (f.cd.sk2 <= 0 && f.grounded && !A.finisherReady && !f.finisherUsed) { if (A.mode !== 'none') this.aseEnd(f, 'swap'); this.aseStartSpecial(f); return; }
    }
    if (I.buf.atk) { delete I.buf.atk; if (A.mode === 'none' && f.cd.atk <= 0 && f.grounded) { this.aseStartPull(f); return; } }
    if (I.buf.kick) { delete I.buf.kick; if (A.mode === 'ready' && f.grounded) { A.mode = 'dribble'; this.emit('aseBounce', f); } else if (A.mode === 'dribble') A.mode = 'ready'; }
    if (A.mode === 'hold' && I.buf.jump && !f.grounded) { delete I.buf.jump; this.aseStartShot(f); }      // W in the air while holding the ball
  },
  aseLockedHint(f) { if (!f.ase.finisherReady && (f.ase.hintT || 0) < this.time - 1) { f.ase.hintT = this.time; this.fx.text('SCORE THE SPECIAL BALL (I)', f.x, f.y - 52, { color: '#7dffa0', size: 6, vy: -16, life: 0.9 }); } },

  /* ================= hoop ================= */
  aseSpawnHoop(f, kind) {
    const weights = { main: 4, tl: 1.5, tr: 1.5, c: 1.5, tl2: 1, tr2: 1 };
    const total = ARENA.platforms.reduce((s, p) => s + (weights[p.id] || 1), 0);
    let pick = null;
    for (let i = 0; i < 40 && !pick; i++) {
      let r = Math.random() * total, p = ARENA.platforms[0];
      for (const q of ARENA.platforms) { r -= weights[q.id] || 1; if (r <= 0) { p = q; break; } }
      const x = Math.round(lerp(p.x1 + 26, p.x2 - 26, Math.random()));
      if (this.fighters.every((o) => Math.abs(o.x - x) > 22 || Math.abs(o.y - p.y) > 20)) pick = { p, x };
    }
    if (!pick) { const p = ARENA.platforms[0]; pick = { p, x: Math.round(lerp(p.x1 + 26, p.x2 - 26, Math.random())) }; }
    const { p, x } = pick, side = x < 240 ? 1 : -1;
    this.hoop = { kind, owner: f, plat: p, x, y: p.y, side, rimX: x + side * 22, rimY: p.y - ASE.rimUp, born: this.time, flash: 0, rimShake: 0, net: 0, dying: 0, gold: 0 };
    this.fx.burst(this.hoop.rimX, this.hoop.rimY, kind === 'special' ? '#7dffa0' : '#e8812c', 14, 90, 0.5, 2, 0); this.fx.ring(this.hoop.rimX, this.hoop.rimY, '#ffffff', 3, 26, 0.35, 2);
  },

  /* ================= J: pull the ball out ================= */
  aseStartPull(f) {
    const A = f.ase; A.mode = 'pull'; A.life = ASE.abilityLife; A.special = false; f.vx = 0;
    f.act = { type: 'ase', kind: 'pull', t: 0, anim: 'bPull' }; this.aseSpawnHoop(f, 'normal'); this.emit('asePull', f);
    this.fx.text('BALL!', f.x, f.y - 52, { color: '#e8812c', size: 8, vy: -22, life: 0.7 });
  },

  /* ================= W: shoot or dunk ================= */
  aseStartShot(f) {
    const A = f.ase, h = this.hoop; if (!h) { A.mode = 'ready'; return; }
    const reach = Math.hypot(h.rimX - f.x, h.rimY - (f.y - 34));
    f.dir = h.rimX >= f.x ? 1 : -1;
    if (reach <= ASE.dunkRange) { A.mode = 'dunk'; f.act = { type: 'ase', kind: 'dunk', t: 0, anim: 'bDunk', p0: { x: f.x, y: f.y }, done: false }; this.emit('aseDunk', f); }
    else { A.mode = 'shoot'; f.act = { type: 'ase', kind: 'shoot', t: 0, anim: 'bShoot', released: false }; }
  },
  aseLaunch(f, kind, score, x0, y0, long) {
    const h = this.hoop; let tx = h.rimX; const ty = h.rimY - 1;
    if (!score) tx += (Math.random() < 0.5 ? -1 : 1) * rnd(15, 24);
    const dy = ty - y0, T = Math.max(0.55, Math.sqrt(2 * Math.max(0, -dy + 26) / BALL_G) + 0.2, Math.abs(tx - x0) / 340);
    const b = { state: 'arc', kind, owner: f, x: x0, y: y0, x0, y0, vx: (tx - x0) / T, vy: (dy - 0.5 * BALL_G * T * T) / T, t: 0, T, score, long, spin: 0, life: 4 };
    this.balls.push(b); return b;
  },

  /* ================= U: tackle ================= */
  aseStartTackle(f) {
    const t = this.nearestEnemy(f); f.dir = t.x >= f.x ? 1 : -1; f.chain = null;
    f.act = { type: 'ase', kind: 'tackle', phase: 'run', t: 0, anim: 'tackle' }; this.emit('aseTackle', f);
    this.fx.streak(f.x, f.y - 14, f.x - f.dir * 24, f.y - 14, '#cfe6ff', 0.25, 3);
  },
  aseTackleHit(f, v, a) {
    const fx = this.fx, d = f.dir;
    v.damage = Math.min(COMBAT.maxDamage, v.damage + ASE.tackleDmg * (f.diff.dmg || 1));
    if (v.act && v.act.type === 'grab' && v.act.victim) this.releaseGrab(v.act.victim);
    v.act = null; v.alpha = 1; v.showNote = false; v.chain = null; v.comboN = 0; v.in.buf = {};
    if (v.stunImmune <= 0) { v.stun = ASE.tackleStun; v.stunKind = 'slam'; }
    v.hitstun = 0.4; v.kbSpeed = 280; v.vx = d * 55; v.vy = -120; v.grounded = false; v.plat = null; v.dir = -d; v.invuln = 0.15;
    f.vx = d * 120; a.phase = 'hit'; a.t = 0; a.anim = 'tkHit'; f.ase.follow = { v, t: ASE.followWindow };
    const hx = v.x - d * 4, hy = v.y - 20;
    fx.impact(hx, hy, d, 3, '#cfe6ff'); fx.ring(hx, hy, '#ffffff', 4, 44, 0.35, 3); fx.burst(hx, hy, '#ffffff', 14, 180, 0.45, 2, 200);
    fx.text(String(Math.round(ASE.tackleDmg)), hx, hy - 14, { color: '#ffd24a', size: 8, vy: -34, life: 0.7 }); fx.text('TACKLE!', v.x, v.y - 48, { color: '#cfe6ff', size: 9, vy: -20, life: 0.8 });
    for (let i = 0; i < 8; i++) fx.parts.push({ x: v.x + rnd(-10, 10), y: v.y - 2, vx: rnd(-90, 90), vy: rnd(-60, -10), life: 0.6, max: 0.6, color: i % 2 ? '#8d86a0' : '#b5aec6', size: 3, grav: 120 });
    this.freeze = Math.max(this.freeze, 0.1); fx.shake = Math.max(fx.shake, 10); this.emit('aseTackleHit', f); this.checkKO(v, f);
  },

  /* ================= U again: grab by the feet, swing, throw ================= */
  aseStartGrabFeet(f, v) {
    f.vx = 0; f.dir = v.x >= f.x ? 1 : -1; f.ase.follow = null;
    f.act = { type: 'ase', kind: 'grabFeet', phase: 'grab', t: 0, anim: 'grabFeet', victim: v, ang: 0, dirSel: f.dir, front: false };
    this.emit('aseGrab', f);
  },
  aseRelease(f, a) {
    const v = a.victim, s = a.dirSel, fx = this.fx;
    v.held = null; v.spin = 0; v.stun = 0; v.stunKind = 'note'; v.hitstun = 1.6; v.kbSpeed = 300; v.vx = s * ASE.throwSpeed; v.vy = -190;
    v.y = Math.min(v.y, f.y - 12); v.px = v.x; v.py = v.y; v.grounded = false; v.plat = null; v.dir = -s; v.thrown = true; v.thrownT = 0; v.invuln = 0.12; v.comboN = 0; v.alpha = 1;
    v.damage = Math.min(COMBAT.maxDamage, v.damage + ASE.throwDmg * (f.diff.dmg || 1));
    f.dir = s; f.act = { type: 'ase', kind: 'throwRec', anim: 'throw', t: 0, len: 0.4 }; f.cd.sk1 = 3;
    fx.ring(v.x, v.y - 18, '#ffffff', 4, 40, 0.3, 3); fx.streak(v.x, v.y - 18, v.x - s * 60, v.y - 18, '#cfe6ff', 0.3, 4); fx.burst(v.x, v.y - 18, '#ffffff', 12, 200, 0.4, 2, 0);
    fx.text('THROW!', v.x, v.y - 44, { color: '#cfe6ff', size: 9, vy: -22, life: 0.8 }); fx.text(String(ASE.throwDmg), v.x, v.y - 30, { color: '#ffd24a', size: 7, vy: -30, life: 0.6 });
    this.freeze = Math.max(this.freeze, 0.08); fx.shake = Math.max(fx.shake, 7); this.emit('aseThrow', f); this.checkKO(v, f);
  },
  /** thrown fighters are NOT stunned: the moment they touch the floor they can get up and act */
  aseThrownTick(f, dt) {
    f.thrownT = (f.thrownT || 0) + dt;
    if ((f.grounded && f.thrownT > 0.12) || f.thrownT > 3 || f.dead) {
      f.thrown = false;
      if (f.grounded && !f.dead) { f.hitstun = 0; f.kbSpeed = 0; f.invuln = Math.max(f.invuln, 0.25); f.landT = 0; f.vx *= 0.3; this.fx.burst(f.x, f.y, '#b5aec6', 8, 70, 0.4, 1, 0); this.fx.ring(f.x, f.y - 2, '#ffffff', 3, 20, 0.25, 2); this.fx.text('UP!', f.x, f.y - 40, { color: '#cfe6ff', size: 6, vy: -18, life: 0.6 }); }
    }
  },

  /* ================= I: special ball ================= */
  aseStartSpecial(f) {
    const A = f.ase; A.mode = 'special'; A.special = true; A.life = 12; f.vx = 0; f.dir = f.dir || 1;
    f.act = { type: 'ase', kind: 'special', t: 0, anim: 'bPull', shot: false, ball: null, resolved: false };
    this.aseSpawnHoop(f, 'special'); this.hoop.dir = f.dir; this.emit('aseSpecial', f);
    this.fx.text('SPECIAL BALL', f.x, f.y - 54, { color: '#7dffa0', size: 8, vy: -22, life: 0.9 });
  },

  /* ================= act update (movement fully owned here) ================= */
  aseBody(f, dt, dash) {
    f.vy += PHYS.gravity * dt; f.vy = Math.min(f.vy, PHYS.fallMax);
    if (f.grounded && !dash) f.vx -= clamp(f.vx, -PHYS.frictionGround * dt, PHYS.frictionGround * dt);
    else if (!f.grounded) f.vx *= 1 - PHYS.airDrag * dt;
    this.physics(f, dt, false); this.blastCheck(f);
  },
  aseUpdateAct(f, dt) {
    const a = f.act, A = f.ase, I = f.in, fx = this.fx; a.t += dt;
    switch (a.kind) {
      case 'react': this.aseBody(f, dt); if (a.t >= a.len) f.act = null; break;
      case 'throwRec': this.aseBody(f, dt); if (a.t >= a.len) f.act = null; break;
      case 'pull': this.aseBody(f, dt); if (a.t >= ASE.pull) { f.act = null; A.mode = 'ready'; } break;
      case 'shoot': {
        this.aseBody(f, dt);
        if (!a.released && a.t >= 0.1) {
          a.released = true; const h = this.hoop; if (!h) { f.act = null; break; }
          const x0 = f.x + f.dir * 6, y0 = f.y - 52, dist = Math.hypot(h.rimX - x0, h.rimY - y0), long = Math.abs(h.rimX - f.x) >= ASE.shotLong;
          this.aseLaunch(f, 'shot', Math.random() < shotChance(dist), x0, y0, long); this.emit('aseShoot', f); fx.ring(x0, y0, '#e8812c', 2, 12, 0.2, 1);
        }
        if (a.t >= 0.34) f.act = null; break; }
      case 'dunk': {
        const h = this.hoop; if (!h) { f.act = null; break; }
        const u = clamp(a.t / ASE.dunkTime, 0, 1), e = smooth(u), tx = h.rimX - f.dir * 5, ty = h.rimY + 44;
        f.x = lerp(a.p0.x, tx, e); f.y = lerp(a.p0.y, ty, e) - Math.sin(u * Math.PI) * 12; f.vx = 0; f.vy = 0; f.grounded = false; f.plat = null; f.px = f.x; f.py = f.y;
        if (u < 0.88 && !a.done) for (const o of this.enemies(f)) {
          if (!o.alive || (o.grounded && !o.act)) continue;
          if (overlap(grow(f.hurtbox(), ASE.blockPad), o.hurtbox())) { this.aseBlocked(f, o, f.x + f.dir * 6, f.y - 46); return; }
        }
        if (u >= 0.88 && !a.done) { a.done = true; this.balls.push({ state: 'net', owner: f, x: h.rimX, y: h.rimY, vx: 0, vy: 40, life: 0.5, spin: 0 }); this.aseScored(f, ASE.dunkDmg, false, true); }
        if (a.t >= ASE.dunkTime + 0.14) { f.vy = 60; f.act = null; }
        break; }
      case 'special': this.aseUpdateSpecial(f, a, dt); break;
      case 'tackle': {
        const ph = a.phase;
        if (ph === 'run') {
          f.vx = f.dir * ASE.tackleSpeed; this.aseBody(f, dt, true);
          if (Math.random() < 0.7) fx.burst(f.x - f.dir * 6, f.y, '#c9b79a', 1, 30, 0.3, 1, 0);
          for (const o of this.enemies(f)) {
            if (!o.alive || o.held || o.invuln > 0.4 || o.act && o.act.type === 'grab') continue;
            if (overlap(grow(f.hurtbox(), 4), o.hurtbox()) && (o.x - f.x) * f.dir > -8) { this.aseTackleHit(f, o, a); return; }
          }
          const end = f.grounded && f.plat && (f.x < f.plat.x1 + 4 || f.x > f.plat.x2 - 4);
          if (a.t >= ASE.tackleRange / ASE.tackleSpeed + 0.2 || end) { a.phase = 'whiff'; a.t = 0; a.anim = 'tkMiss'; }
        } else if (ph === 'hit') { this.aseBody(f, dt); if (a.t >= 0.3) { f.act = null; f.cd.sk1 = ASE.tackleCd; } }
        else { this.aseBody(f, dt); if (a.t >= ASE.tackleWhiff) { f.act = null; f.cd.sk1 = ASE.tackleCd + 0.3; } }
        break; }
      case 'grabFeet': this.aseUpdateSwing(f, a, dt); break;
      default: f.act = null;
    }
  },
  aseUpdateSwing(f, a, dt) {
    const fx = this.fx, v = a.victim;
    if (!v || !v.alive || v.dead) { if (v && v.held) this.releaseGrab(v); f.act = null; return; }
    f.vx = 0; f.vy = Math.min(f.vy + PHYS.gravity * dt, PHYS.fallMax); this.physics(f, dt, false);
    if (a.phase === 'grab') {                                                          // crouch and take hold of the ankles
      if (a.t >= 0.28) {
        a.phase = 'swing'; a.t = 0; a.anim = 'swing'; a.ang = 0;
        v.held = f; v.act = null; v.alpha = 1; v.showNote = false; v.chain = null; v.hitstun = 0; v.stun = 0; v.in.buf = {};
        this.tethers = this.tethers.filter((T) => T.owner !== v && T.victim !== v);
        fx.ring(v.x, v.y - 4, '#ffffff', 3, 24, 0.3, 2); this.freeze = Math.max(this.freeze, 0.05); f.invuln = Math.max(f.invuln, 0.1);
      }
      return;
    }
    // swing: A/D (or ←/→) chooses the throw direction, U releases (auto-release after swingMax)
    if (Math.abs(f.in.x) > 0.3) a.dirSel = f.in.x > 0 ? 1 : -1; f.dir = a.dirSel;
    const s = a.dirSel; a.ang += dt * (8.5 + Math.min(a.t, 1) * 5);
    const px = f.x + s * 2, py = f.y - 38, R = (v.bh || 40) / 2;
    v.x = px + Math.sin(a.ang) * R * s; v.y = py + Math.cos(a.ang) * R + R; v.px = v.x; v.py = v.y; v.vx = v.vy = 0; v.grounded = false; v.plat = null; v.dir = 1;
    v.spin = Math.atan2(Math.sin(a.ang) * s, -Math.cos(a.ang)); v.invuln = Math.max(v.invuln, 0.2); f.spin = 0;
    a.front = Math.sin(a.ang) * s > 0;
    if (Math.floor(a.t * 14) !== Math.floor((a.t - dt) * 14)) {
      const ex = px + Math.sin(a.ang) * R * 2 * s, ey = py + Math.cos(a.ang) * R * 2;
      fx.streak(ex, ey, ex - Math.cos(a.ang) * 12 * s, ey + Math.sin(a.ang) * 12, '#cfe6ff', 0.2, 2);
      fx.swirls.push({ x: px, y: py + 6, r: 30, life: 0.3, max: 0.3 });
    }
    if (Math.floor(a.t * 4) !== Math.floor((a.t - dt) * 4)) this.emit('aseSwing', f);
    if ((a.t >= ASE.swingMin && I_pressed(f)) || a.t >= ASE.swingMax) this.aseRelease(f, a);
  },
  aseUpdateSpecial(f, a, dt) {
    const fx = this.fx, A = f.ase, h = this.hoop; this.aseBody(f, dt);
    if (!h) { f.act = null; return; }
    f.dir = h.rimX >= f.x ? 1 : -1;
    if (!a.shot) {
      a.anim = a.t < ASE.pull ? 'bPull' : a.t < 1.0 ? 'bReady' : 'bShoot';
      if (a.t >= 0.6 && a.t < 1.0 && Math.random() < 0.6) fx.burst(f.x + f.dir * 8, f.y - 22, '#7dffa0', 1, 40, 0.4, 1, -40);
      if (a.t >= 1.1) {                                                              // release: exactly 40%, distance does not matter
        a.shot = true; const score = Math.random() < ASE.specialChance;
        a.ball = this.aseLaunch(f, 'special', score, f.x + f.dir * 6, f.y - 52, false); a.ball.glow = true; this.emit('aseShoot', f);
      }
      return;
    }
    const b = a.ball;
    if (!a.resolved && b.state !== 'arc') {
      a.resolved = true; a.rt = a.t;
      if (b.score) {
        A.finisherReady = true; A.celebT = 1.2; a.anim = 'bScore'; h.gold = 1;
        fx.banner = { text: 'FINISHER UNLOCKED', t: 0, life: 1.4, color: '#7dffa0' }; fx.doFlash('#7dffa0', 0.5, 3); fx.shake = Math.max(fx.shake, 6);
        this.emit('aseSpecialHit', f);
      } else {
        this.aseSelfDamage(f, ASE.specialMiss); f.cd.sk2 = ASE.specialCd;
        fx.text('MISS!  -' + ASE.specialMiss + '%', f.x, f.y - 56, { color: '#ff5a5a', size: 9, vy: -24, life: 1.0 }); fx.ring(f.x, f.y - 20, '#ff3a3a', 4, 40, 0.4, 3); fx.shake = Math.max(fx.shake, 6);
        f.vx = -f.dir * 70; f.vy = -110; f.grounded = false; f.plat = null; f.hitstun = 0.4; f.kbSpeed = 0; this.aseEnd(f, 'special'); f.act = null; this.emit('aseSpecialMiss', f); return;
      }
    }
    if (a.resolved && a.t - a.rt >= 1.0) { f.act = null; this.aseEnd(f, 'special'); }
  },

  /* ================= block ================= */
  aseBlocked(f, o, bx, by) {
    const fx = this.fx, A = f.ase, away = f.x >= o.x ? 1 : -1;
    f.act = null; A.mode = 'retrieve'; A.rt = ASE.retrieve + 0.4; A.blockT = 0.5;
    f.vx = away * 150; f.vy = -140; f.grounded = false; f.plat = null; f.hitstun = 0.5; f.kbSpeed = 150; f.invuln = 0.25;
    f.damage = Math.min(COMBAT.maxDamage, f.damage + ASE.blockSelf);
    this.balls.push({ state: 'loose', owner: f, x: bx, y: by, vx: -away * 200, vy: -150, life: 1.4, spin: 0 });
    fx.impact(bx, by, -away, 3, '#ffffff'); fx.ring(bx, by, '#ff5a5a', 4, 38, 0.35, 3); fx.burst(bx, by, '#e8812c', 12, 160, 0.4, 2, 200); fx.doFlash('#ffffff', 0.25, 5);
    fx.text('BLOCKED!', bx, by - 14, { color: '#ffffff', size: 10, vy: -26, life: 0.9 }); fx.text('+' + ASE.blockSelf + '%', f.x, f.y - 50, { color: '#ff5a5a', size: 9, vy: -28, life: 0.9 });
    fx.shake = Math.max(fx.shake, 8); this.freeze = Math.max(this.freeze, 0.09); this.emit('aseBlock', f); this.checkKO(f, o);
  },

  /* ================= scoring ================= */
  aseScored(f, base, long, dunk) {
    const h = this.hoop, fx = this.fx, v = this.nearestEnemy(f); if (h) { h.flash = 1; h.net = 0.45; }
    const hx = h ? h.rimX : f.x, hy = h ? h.rimY : f.y - 40;
    fx.ring(hx, hy, '#ffffff', 3, 40, 0.4, 3); fx.ring(hx, hy, '#e8812c', 3, 56, 0.55, 2); fx.burst(hx, hy, '#ffd46a', 16, 150, 0.6, 2, 100); fx.burst(hx, hy, '#ffffff', 8, 100, 0.4, 2, 0);
    fx.text(dunk ? 'DUNK!' : 'SWISH!', hx, hy - 16, { color: '#ffd46a', size: 11, vy: -26, life: 1.0, pop: 1 }); f.ase.celebT = 0.9;
    fx.shake = Math.max(fx.shake, dunk ? 9 : 4); this.emit('aseScore', f);
    if (!v) return;
    const total = base + (long ? ASE.longBonus : 0);
    v.damage = Math.min(COMBAT.maxDamage, v.damage + total);
    fx.ring(v.x, v.y - 18, '#e8812c', 3, 30, 0.35, 3); fx.burst(v.x, v.y - 18, '#ffd46a', 10, 120, 0.4, 2, 100);
    fx.text(String(Math.round(base)), v.x, v.y - 40, { color: '#ffd24a', size: 8, vy: -30, life: 0.8 });
    if (long) { fx.text('LONG RANGE +' + ASE.longBonus + '%', v.x, v.y - 56, { color: '#ff7a2a', size: 9, vy: -22, life: 1.1 }); fx.doFlash('#ff9a3a', 0.35, 3); }
    this.checkKO(v, f);
  },

  /* ================= balls + hoop (game level) ================= */
  updateAse(dt) {
    const h = this.hoop;
    if (h) { h.flash = Math.max(0, h.flash - dt * 2.5); h.net = Math.max(0, h.net - dt); h.rimShake = Math.max(0, h.rimShake - dt); if (h.dying > 0) { h.dying -= dt; if (h.dying <= 0) this.hoop = null; } }
    for (const b of this.balls) {
      b.spin = (b.spin || 0) + dt * 12; const fx = this.fx;
      if (b.state === 'arc') {
        b.t += dt; b.vy += BALL_G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (Math.random() < 0.5) fx.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: b.glow ? '#7dffa0' : '#ffb060', size: 1, grav: 0 });
        if (b.kind === 'shot') for (const o of this.enemies(b.owner)) {                       // block: touch the ball while jumping or attacking
          if (!o.alive || (o.grounded && !o.act)) continue;
          if (overlap(grow(o.hurtbox(), ASE.blockPad), { x: b.x - 4, y: b.y - 4, w: 8, h: 8 })) { b.state = 'dead'; this.aseBlocked(b.owner, o, b.x, b.y); break; }
        }
        if (b.state === 'arc' && b.t >= b.T) {
          const hp = this.hoop;
          if (b.score) { b.state = 'net'; b.life = 0.5; b.vx = 0; b.vy = 40; if (hp) { b.x = hp.rimX; b.y = hp.rimY; } if (b.kind === 'shot') this.aseScored(b.owner, ASE.shotDmg, b.long, false); else { if (hp) { hp.flash = 1; hp.net = 0.5; } fx.ring(b.x, b.y, '#7dffa0', 3, 50, 0.5, 3); fx.burst(b.x, b.y, '#7dffa0', 18, 160, 0.6, 2, 60); fx.text('SWISH!', b.x, b.y - 16, { color: '#7dffa0', size: 11, vy: -26, life: 1.0, pop: 1 }); this.emit('aseScore', b.owner); } }
          else { b.state = 'loose'; b.life = 1.2; b.vx = Math.sign(b.x - (hp ? hp.rimX : b.x)) * 90 || 60; b.vy = -130; if (hp) hp.rimShake = 0.3; fx.burst(b.x, b.y, '#c9b79a', 6, 80, 0.3, 1, 100); this.emit('aseRim', b.owner); }
        }
      } else if (b.state === 'net') { b.life -= dt; b.y += b.vy * dt; b.vy += 200 * dt; b.x = this.hoop ? this.hoop.rimX : b.x; }
      else if (b.state === 'loose') {
        b.life -= dt; const py = b.y; b.vy += BALL_G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        for (const p of ARENA.platforms) if (b.vy > 0 && b.x > p.x1 && b.x < p.x2 && py <= p.y && b.y >= p.y - 3) { b.y = p.y - 3; b.vy *= -0.5; b.vx *= 0.8; if (Math.abs(b.vy) > 30) this.emit('aseBounce', b.owner); break; }
      }
    }
    this.balls = this.balls.filter((b) => b.state !== 'dead' && b.life > 0 && b.y < 330 && (b.state !== 'arc' || b.t < 5));
  },

  /* ================= animation name ================= */
  aseAnim(f) {
    const A = f.ase, a = f.act;
    if (a && a.type === 'ase') { f._aa = a.anim || 'idle'; return true; }
    if (A.blockT > 0) { f._aa = 'bBlock'; return true; }
    if (A.mode === 'none' && A.celebT > 0) { f._aa = 'bScore'; return true; }
    const moving = f.grounded && Math.abs(f.vx) > 20;
    if (A.mode === 'dribble') { f._aa = moving ? 'bDribbleRun' : 'bDribble'; return true; }
    if (A.mode === 'hold') { f._aa = 'bHold'; return true; }
    if (A.mode === 'ready' && f.grounded) { f._aa = moving ? 'bReadyRun' : 'bReady'; return true; }
    if (A.celebT > 0) { f._aa = 'bScore'; return true; }
    return false;
  },

  /* ================= O: FATALITY ================= */
  aseFinisherSetup(C) {
    const f = C.att, t = C.tgt, tp = floorUnder(t.x, t.y), ap = floorUnder(f.x, f.y);
    standOn(f, ap, clamp(f.x, ap.x1 + 10, ap.x2 - 10)); standOn(t, tp, clamp(t.x, tp.x1 + 12, tp.x2 - 12));
    f.dir = t.x >= f.x ? 1 : -1; t.dir = -f.dir; f.spin = t.spin = 0; this.tethers = []; this.traps = []; this.balls = [];
    if (this.hoop) this.hoop = null; f.ase.finisherReady = false; f.ase.mode = 'none';
    C.o = { y0: t.y, moon: 0, clouds: 0, atmos: 0, light: 0, chains: [], lift: 0, charge: 0, boom: 0, fatal: -1, wins: -1, bars: 0, tp };
  },
  cineFatality(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, o = C.o;
    const midx = (f.x + t.x) / 2, midy = (f.y + t.y) / 2 - 34;
    let z, cx = midx, cy = midy;
    if (T < 2.0) z = lerp(1.1, 1.5, smooth(T / 2.0)); else if (T < 8.6) z = lerp(1.5, 1.7, smooth((T - 2) / 6.6)); else if (T < 9.9) z = 1.9; else z = lerp(1.9, 1.05, smooth((T - 9.9) / 1.2));
    if (T >= 6.3 && T < 9.0) cy = midy - 28 * o.lift;
    if (T >= 9.9) { cx = lerp(midx, 240, smooth((T - 9.9) / 1.2)); cy = lerp(midy, 135, smooth((T - 9.9) / 1.2)); }
    if (T >= 11.4) { cx = f.x; cy = f.y - 30; z = lerp(1.05, 1.6, smooth((T - 11.4) / 1.0)); }
    C.camX = cx; C.camY = cy; C.zoom = z;
    o.bars = smooth(T / 0.6) * (1 - smooth((T - 13.0) / 0.6));
    o.moon = smooth((T - 0.5) / 2.4) * (1 - smooth((T - 12.8) / 0.8));
    o.clouds = smooth((T - 2.2) / 1.8); o.atmos = smooth((T - 3.2) / 2.0); o.light = smooth((T - 3.6) / 2.2);
    if (at(0.05)) { setA(f, 'fPose'); setA(t, 'hurt'); this.emit('fatalityStart', f); }
    if (at(2.0)) this.emit('fatalityMoon', f);
    if (T >= 0.6 && T < 9.0 && Math.random() < 0.3) fx.burst(rnd(20, 460), rnd(150, 230), Math.random() < 0.5 ? '#7dffa0' : '#2f9b5a', 1, 20, 1.0, 1, -40);
    if (at(4.7)) {
      setA(f, 'fRaise'); this.emit('fatalityChain', f);
      const src = [[-30, -30], [510, -30], [-30, 190], [510, 190]], limb = [[-9, -26], [9, -26], [-5, -4], [5, -4]];
      o.chains = src.map((s, i) => ({ sx: s[0], sy: s[1], lx: limb[i][0], ly: limb[i][1], delay: i * 0.12 }));
    }
    for (const c of o.chains) { c.p = clamp((T - 4.8 - c.delay) / 0.75, 0, 1); c.wrap = clamp((T - 5.6 - c.delay) / 0.5, 0, 1); }
    if (T >= 4.8 && T < 5.9 && Math.floor(T * 8) !== Math.floor((T - dt) * 8)) this.emit('fatalityChain', f);
    if (at(5.9)) { setA(t, 'jump'); fx.ring(t.x, t.y - 20, '#7dffa0', 4, 40, 0.4, 2); fx.shake = 5; }
    o.lift = smooth((T - 6.3) / 2.0);
    if (T >= 5.9 && T < 9.0) { t.y = o.y0 - 70 * o.lift; t.pose.dx = T > 7.6 ? Math.sin(T * 55) * (0.4 + o.charge) : 0; }
    o.charge = smooth((T - 7.6) / 1.4);
    if (T >= 7.6 && T < 9.0) { fx.shake = Math.max(fx.shake, 2 + o.charge * 4); if (Math.random() < 0.8) fx.burst(t.x + rnd(-30, 30), t.y - 20 + rnd(-30, 30), '#aaffc4', 1, -60, 0.4, 2, 0); }
    if (at(9.0)) {                                                                    // pure energy burst, no gore
      t.pose.hidden = true; t.pose.dx = 0; o.chains = []; o.boom = 1; this.emit('fatalityBoom', f);
      fx.shake = 24; fx.doFlash('#d8ffe0', 1, 1.8);
      for (let i = 0; i < 4; i++) fx.ring(t.x, t.y - 20, i % 2 ? '#7dffa0' : '#ffffff', 4, 90 + i * 50, 0.8 + i * 0.12, 5 - i);
      fx.burst(t.x, t.y - 20, '#7dffa0', 60, 300, 1.1, 3, 40); fx.burst(t.x, t.y - 20, '#ffffff', 30, 220, 0.8, 2, 0); fx.burst(t.x, t.y - 20, '#2f9b5a', 40, 180, 1.2, 4, -30);
      for (let i = 0; i < 16; i++) fx.slash(t.x, t.y - 20, (i / 16) * Math.PI * 2, 100, i % 2 ? '#7dffa0' : '#ffffff', 0.5);
    }
    o.boom = T >= 9.0 ? Math.max(0, 1 - (T - 9.0) / 1.3) : 0;
    if (at(9.9)) { o.fatal = 0; this.emit('fatalityWord', f); fx.shake = 20; fx.doFlash('#ff2a2a', 0.45, 3); }
    if (T >= 9.9) o.fatal = T - 9.9;
    if (at(11.4)) { setA(f, 'win'); this.emit('victory', f); fx.doFlash('#7dffa0', 0.35, 2.5); }
    if (at(11.9)) fx.shake = Math.max(fx.shake, 4);
    if (T >= 11.9) o.wins = T - 11.9;
  },
};

/** U pressed this frame (buffer) — consumed so it cannot trigger a second action afterwards */
function I_pressed(f) { if (f.in.buf.sk1) { delete f.in.buf.sk1; return true; } return false; }
