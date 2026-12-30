// Taiga · THE LAST NIGHT — Kael Virest's game logic (DOM-free, mixed into FightGame.prototype by the core):
// 4-hit combo (sword or pistol), Grab & Aerial Slam, The Crimson Hound finisher and the pre-fight fly-in.
import { PHYS, ARENA, MOVES, COMBAT, ENTRANCE, STEP } from './taiga-fighter-config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const MAIN = ARENA.platforms[0];

/** platform straight below (x,y), or the main island */
export function floorUnder(x, y) {
  let best = null;
  for (const p of ARENA.platforms) if (x > p.x1 && x < p.x2 && p.y >= y - 4 && (!best || p.y < best.y)) best = p;
  return best || MAIN;
}
export function standOn(f, p, x) {
  f.x = f.px = clamp(x ?? f.x, p.x1 + 8, p.x2 - 8); f.y = f.py = p.y; f.vx = 0; f.vy = 0; f.grounded = true; f.plat = p; f.jumps = PHYS.maxJumps;
}

/** Random valid landing spot: on a platform, inside the arena, away from every other fighter. */
export function pickLanding(others, random = Math.random) {
  const weights = { main: 4, tl: 1.4, tr: 1.4, c: 1.2, tl2: 0.5, tr2: 0.5 };
  const total = ARENA.platforms.reduce((s, p) => s + weights[p.id], 0);
  const valid = (x, y) => x >= 30 && x <= 450 && others.every((o) => Math.hypot(o.x - x, o.y - y) >= ENTRANCE.safeDist);
  for (let i = 0; i < 80; i++) {
    let r = random() * total, p = ARENA.platforms[0];
    for (const q of ARENA.platforms) { r -= weights[q.id]; if (r <= 0) { p = q; break; } }
    const x = Math.round(lerp(p.x1 + 14, p.x2 - 14, random()));
    if (valid(x, p.y)) return { x, y: p.y, p };
  }
  // fallback: the platform edge farthest from the opponents
  let best = null, bd = -1;
  for (const p of ARENA.platforms) for (const x of [p.x1 + 14, p.x2 - 14]) {
    const d = Math.min(...others.map((o) => Math.hypot(o.x - x, o.y - p.y)), 999);
    if (d > bd) { bd = d; best = { x, y: p.y, p }; }
  }
  return best;
}

export const kaelMethods = {
  /* ---------------- input ---------------- */
  kaelActions(f) {
    const I = f.in, act = f.act;
    const recover = act && act.type === 'move' && act.phase === 2 && act.next;
    if (act && !recover) return;
    if (I.buf.fin && !act) { delete I.buf.fin; if (this.canFinisher(f)) { this.startFinisher(f); return; } }
    if ((I.buf.kick || I.buf.sk1) && !act) { delete I.buf.kick; delete I.buf.sk1; this.startGrab(f); if (f.act) return; }
    if (I.buf.atk) {
      delete I.buf.atk;
      let id = recover ? act.next : (f.chain && f.chain.next) || 'kael1';
      if (id === 'kaelFinal') id = f.weapon === 'pistol' ? 'kaelPistol' : 'kaelSword';
      this.startMove(f, id);
      f.act.next = MOVES[id].next || null; f.act.chainOK = !!f.act.next; f.act.struck = [];
    }
  },

  /** strikes and pistol shots inside Kael's moves; called from updateAct */
  kaelStrikes(f, a, prevT) {
    const m = a.m, fx = this.fx;
    if (m.strikes) m.strikes.forEach((s, i) => {
      const passed = prevT < s.at && a.t >= s.at;
      if (passed && s.slash) {
        const up = s.slash === 2, x = f.x + f.dir * 22, y = f.y - 24;
        for (let k = 0; k < 3; k++) fx.arcs.push({ x: f.x + f.dir * 8, y: y + (up ? 2 : 0), r: 28 + k * 5 + (up ? 4 : 0), a0: up ? 1.1 : -1.9, a1: up ? -1.7 : 1.0, dir: f.dir, color: k === 1 ? '#ffffff' : '#5fe39a', w: 4 - k, life: 0.22 + k * 0.03, max: 0.22 + k * 0.03 });
        fx.slash(x, y, (up ? -0.8 : 0.8) * f.dir, 52, '#ffffff', 0.2); fx.slash(x + f.dir * 3, y, (up ? -0.8 : 0.8) * f.dir, 40, '#5fe39a', 0.24);
        fx.burst(x, y, '#7dffb0', up ? 14 : 8, 110, 0.45, 2, 40);
        this.emit('kSlash', f);
      }
      if (a.t >= s.at && a.t <= s.at + s.dur) {
        const set = a.struck[i] || (a.struck[i] = new Set());
        const h = s.hit, box = { x: f.dir > 0 ? f.x + h.x : f.x - h.x - h.w, y: f.y + h.y, w: h.w, h: h.h };
        a.box = box;
        for (const v of this.fighters) {
          if (v === f || !v.alive || v.held || set.has(v) || v.invuln > 0) continue;
          const hb = v.hurtbox();
          if (box.x < hb.x + hb.w && box.x + box.w > hb.x && box.y < hb.y + hb.h && box.y + box.h > hb.y) {
            set.add(v);
            this.applyHit(f, v, { dmg: s.dmg * (f.diff.dmg || 1), kb: s.kb, ang: s.ang, lift: s.lift, dir: f.dir, sfx: m.sfx, id: a.id, fxp: s.fxp }, clamp(f.x + f.dir * 20, v.x - 7, v.x + 7), v.y - 24);
            if (s.hitstop) this.freeze = Math.max(this.freeze, s.hitstop);
            if (s.slash === 2) fx.shake = Math.max(fx.shake, 8);
          }
        }
      }
    });
    if (m.shots) m.shots.forEach((at, i) => {
      if (!(prevT < at && a.t >= at)) return;
      const b = m.bullet, x = f.x + f.dir * 6, y = f.y - 29;        // starts inside arm's reach, so point-blank shots land
      this.proj.push({ kind: 'bullet', owner: f, x, y, x0: x, vx: f.dir * b.speed, vy: 0, life: b.life, w: b.w, h: b.h, dmg: b.dmg * f.diff.dmg, kb: b.kb[i], ang: b.ang[i], dir: f.dir, hit: false, spin: 0 });
      fx.burst(x + f.dir * 13, y, '#ffd46a', 6, 80, 0.18, 2, 0); fx.burst(x - f.dir * 6, y - 2, '#d9c27a', 1, 40, 0.5, 2, 400); fx.shake = Math.max(fx.shake, 1.5);
      this.emit('kShot', f);
    });
  },

  /* ---------------- Grab & Aerial Slam ---------------- */
  startGrab(f) {
    if (f.cd.grab > 0 || !f.grounded) return;
    f.vx = 0; f.chain = null;
    f.act = { type: 'grab', phase: 'reach', t: 0, victim: null, moveOK: false, gx: f.x, gy: f.y };
    this.emit('kReach', f);
  },
  grabTarget(f) {
    const m = MOVES.kaelGrab;
    for (const v of this.fighters) {
      if (v === f || !v.alive || v.held || v.invuln > 0) continue;
      const dx = (v.x - f.x) * f.dir;
      if (dx > -6 && dx <= m.range && Math.abs(v.y - f.y) <= m.vrange) return v;
    }
    return null;
  },
  releaseGrab(v) {
    if (!v.held) return;
    v.held = null; v.spin = 0; v.vx = 0; v.vy = 0; v.grounded = false;
    if (v.alive) { const p = floorUnder(v.x, v.y); if (v.y > p.y) v.y = v.py = p.y; }
  },
  updateGrab(f, a, dt) {
    const m = MOVES.kaelGrab, fx = this.fx; a.t += dt; let v = a.victim;
    if (v && (!v.alive || v.dead)) { this.releaseGrab(v); v = a.victim = null; a.phase = 'recover'; a.t = 0; standOn(f, floorUnder(f.x, f.y)); }
    if (a.phase === 'reach') {
      f.vx = 0;
      if (a.t >= m.reach && a.t <= m.reach + m.window) {
        const t = this.grabTarget(f);
        if (t) {
          a.victim = v = t; a.phase = 'rise'; a.t = 0; a.gx = f.x; a.gy = f.y; a.angle = 0;
          if (v.act && v.act.type === 'grab' && v.act.victim) this.releaseGrab(v.act.victim);
          v.held = f; v.act = null; v.alpha = 1; v.showNote = false; v.chain = null; v.hitstun = 0; v.stun = 0; v.in.buf = {};
          this.tethers = this.tethers.filter((T) => T.owner !== v && T.victim !== v && T.owner !== f && T.victim !== f);
          f.cd.grab = m.cd; fx.ring(v.x, v.y - 22, '#5fe39a', 3, 24, 0.3, 2); this.freeze = Math.max(this.freeze, 0.07); this.emit('kGrab', f);
        }
      } else if (a.t > m.reach + m.window) { a.phase = 'whiff'; a.t = 0; }
      if (a.phase !== 'rise') return;
    }
    if (a.phase === 'whiff') { if (a.t >= m.whiff) f.act = null; return; }
    if (a.phase === 'recover') { if (a.t >= m.recover) f.act = null; return; }

    // airborne part: neither fighter can be hit by anything else
    f.invuln = Math.max(f.invuln, 0.2); v.invuln = Math.max(v.invuln, 0.2);
    let h = 0, rot = 0, spin = 0;
    if (a.phase === 'rise') {
      const u = clamp(a.t / m.rise, 0, 1); h = m.height * Math.sin(u * Math.PI / 2); spin = 17;
      if (Math.floor(a.t * 12) !== Math.floor((a.t - dt) * 12)) { fx.swirls.push({ x: a.gx, y: a.gy - h - 18, r: 26, life: 0.45, max: 0.45 }); this.emit('kSpin', f); }
      if (u >= 1) { a.phase = 'flip'; a.t = 0; }
    } else if (a.phase === 'flip') {
      const u = clamp(a.t / m.flip, 0, 1); h = m.height; rot = Math.PI * smooth(u); spin = 8;
      if (u >= 1) { a.phase = 'dive'; a.t = 0; }
    } else if (a.phase === 'dive') {
      const u = clamp(a.t / m.dive, 0, 1); h = m.height * (1 - u * u); rot = Math.PI; spin = 34;
      fx.streak(a.gx - 6, a.gy - h - 70, a.gx - 6, a.gy - h - 30, '#5fe39a', 0.12, 2); fx.streak(a.gx + 8, a.gy - h - 60, a.gx + 8, a.gy - h - 24, '#eafff2', 0.1, 1.5);
      if (Math.floor(a.t * 20) !== Math.floor((a.t - dt) * 20)) fx.swirls.push({ x: a.gx, y: a.gy - h - 18, r: 20, life: 0.3, max: 0.3 });
      if (u >= 1) return this.grabImpact(f, a, v);
    }
    a.angle += spin * dt;
    f.x = a.gx; f.y = a.gy - h; f.vx = 0; f.vy = 0; f.grounded = false; f.plat = null;
    const side = Math.cos(a.angle);
    a.rot = rot; a.front = Math.sin(a.angle) > 0;
    f.spin = rot;
    v.x = a.gx + side * 13 * f.dir; v.y = f.y - 4; v.dir = side * f.dir > 0 ? -1 : 1; v.vx = 0; v.vy = 0; v.grounded = false; v.plat = null; v.spin = rot + side * 0.25;
  },
  grabImpact(f, a, v) {
    const m = MOVES.kaelGrab, fx = this.fx, plat = floorUnder(a.gx, a.gy);
    f.spin = 0; standOn(f, plat, a.gx);
    v.held = null; v.spin = 0; standOn(v, plat, a.gx + f.dir * 19);
    if (Math.abs(v.x - f.x) < 10) v.x = v.px = clamp(a.gx - f.dir * 19, plat.x1 + 8, plat.x2 - 8);
    f.dir = v.x >= f.x ? 1 : -1; v.dir = -f.dir;
    a.phase = 'recover'; a.t = 0; a.victim = null;
    v.damage = Math.min(COMBAT.maxDamage, v.damage + m.dmg * (f.diff.dmg || 1));
    v.stun = m.stun; v.stunKind = 'slam'; v.stunImmune = m.stun + m.stunImmune; v.invuln = 0.35; v.comboN = 0;
    this.freeze = Math.max(this.freeze, 0.16); fx.shake = 16; fx.doFlash('#e9fff2', 0.55, 3.5);
    fx.ring(v.x, v.y - 2, '#ffffff', 6, 76, 0.45, 4); fx.ring(v.x, v.y - 2, '#5fe39a', 4, 110, 0.6, 3);
    for (let i = 0; i < 11; i++) { const an = -Math.PI * (i / 10); fx.slash(v.x + Math.cos(an) * 20, v.y - 2 + Math.sin(an) * 14, an, 30 + (i % 3) * 10, i % 2 ? '#ffffff' : '#5fe39a', 0.3); }
    fx.burst(v.x, v.y - 4, '#ffffff', 18, 200, 0.55, 2, 300); fx.burst(v.x, v.y - 4, '#5fe39a', 18, 170, 0.6, 2, 200);
    for (let i = 0; i < 22; i++) fx.parts.push({ x: v.x + rnd(-24, 24), y: v.y - 2, vx: rnd(-55, 55), vy: rnd(-22, -2), life: 0.9, max: 0.9, color: i % 2 ? '#8d86a0' : '#b5aec6', size: 4, grav: -10 });   // dust
    for (let i = 0; i < 14; i++) fx.parts.push({ x: v.x + rnd(-16, 16), y: v.y - 4, vx: rnd(-130, 130), vy: rnd(-240, -90), life: 0.9, max: 0.9, color: i % 2 ? '#3a2d4d' : '#1a1325', size: 3, grav: 620 });   // debris
    fx.text(String(Math.round(m.dmg)), v.x, v.y - 34, { color: '#ffd24a', size: 9, vy: -30, life: 0.8 });
    fx.text('SLAM!', v.x, v.y - 48, { color: '#5fe39a', size: 11, vy: -18, life: 0.9 });
    this.emit('kSlam', v); this.checkKO(v, f);
  },

  /* ---------------- The Crimson Hound ---------------- */
  kaelFinisherSetup(C) {
    const f = C.att, t = C.tgt, tp = floorUnder(t.x, t.y), ap = floorUnder(f.x, f.y);
    const tx = clamp(t.x, tp.x1 + 24, tp.x2 - 24);
    C.o = { tp, ap, tx, side: f.x <= tx ? 1 : -1, hounds: [] };
    C.o.ax = clamp(f.x, ap.x1 + 10, ap.x2 - 10);
    if (ap === tp && Math.abs(C.o.ax - tx) < 60) C.o.ax = clamp(tx - C.o.side * 70, ap.x1 + 10, ap.x2 - 10);
    standOn(f, ap, C.o.ax); standOn(t, tp, tx);
    f.dir = tx >= f.x ? 1 : -1; t.dir = -f.dir;
    f.spin = t.spin = 0; this.tethers = []; this.traps = [];
  },
  cineCrimsonHound(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, o = C.o;
    // camera: slow zoom in, ease back out for the ending
    const midx = (f.x + t.x) / 2, midy = (f.y + t.y) / 2 - 34;
    C.camX = midx; C.camY = midy; C.zoom = T < 6.6 ? lerp(1.15, 1.6, smooth(T / 2.6)) : lerp(1.6, 1.0, smooth((T - 6.6) / 1.4));
    if (T > 6.6) { C.camX = lerp(midx, 240, smooth((T - 6.6) / 1.4)); C.camY = lerp(midy, 135, smooth((T - 6.6) / 1.4)); }
    o.dark = smooth(T / 1.6) * (1 - smooth((T - 6.4) / 1.6));
    o.moon = smooth((T - 0.4) / 2.0) * (1 - smooth((T - 6.6) / 1.4));
    if (at(0.05)) { setA(f, 'kFin'); setA(t, 'hurt'); this.emit('kMoon', f); }
    if (at(1.0)) fx.banner = { text: 'CRIMSON HOUND', t: 0, life: 1.4, color: '#ff2138' };
    // phase 2: shadow energy and hounds rising from the ground
    if (T >= 2.2 && T < 3.4 && Math.random() < 0.9) fx.burst(t.x + rnd(-60, 60), o.tp.y - 1, Math.random() < 0.3 ? '#5a0a1e' : '#140a18', 1, 30, 0.8, 3, -90);
    if (at(2.5)) {
      setA(f, 'kPoint'); this.emit('kHowl', f);
      o.hounds = [-64, -40, 44, 68, -88].map((dx, i) => ({ x0: clamp(t.x + dx, 12, 468), y0: o.tp.y, x: 0, y: o.tp.y, dir: dx < 0 ? 1 : -1, born: T + i * 0.12, rise: 0, alpha: 1, leap: false, frame: i, delay: i * 0.13 }));
    }
    for (const h of o.hounds) {
      h.rise = smooth((T - h.born) / 0.6); h.x = h.x0; h.y = h.y0; h.leap = false; h.frame += dt * 12;
      const go = 4.2 + h.delay;
      if (T >= go) {
        const u = clamp((T - go) / 0.55, 0, 1);
        h.x = lerp(h.x0, t.x - h.dir * 8, u); h.y = o.tp.y - Math.sin(u * Math.PI * 0.85) * 26; h.leap = u > 0.15;
        if (u >= 1) { h.y = o.tp.y - 6 - ((h.delay * 40) % 10); h.x += Math.sin(T * 30 + h.delay * 20) * 4; h.leap = true; }
      }
      if (T >= 6.1) { h.rise = 1 - smooth((T - 6.1 - h.delay * 0.4) / 0.8); h.y = o.tp.y; h.x = t.x - h.dir * (10 + h.delay * 40); h.leap = false; }
      if (h.rise > 0 && h.rise < 1 && Math.random() < 0.3) fx.burst(h.x + rnd(-14, 14), o.tp.y - 1, '#1a0a14', 1, 26, 0.6, 3, -60);
    }
    if (at(4.25)) { this.emit('kHowl', f); setA(t, 'knockback'); }
    // phase 3: the target disappears in shadow
    o.mass = smooth((T - 4.6) / 0.6) * (1 - smooth((T - 5.9) / 0.5));
    if (T >= 4.7 && T < 5.5) { fx.burst(t.x + rnd(-10, 10), t.y - 18 + rnd(-12, 10), Math.random() < 0.5 ? '#0b060d' : '#7a0c22', 3, 80, 0.5, 4, -30); fx.shake = 3; }
    if (at(5.5)) {
      t.pose.hidden = true; this.emit('kBurst', f); fx.shake = 16; fx.doFlash('#ff2138', 0.9, 2.2);
      fx.ring(t.x, t.y - 18, '#ff2138', 4, 150, 0.8, 5); fx.ring(t.x, t.y - 18, '#000000', 4, 110, 0.7, 8);
      fx.burst(t.x, t.y - 18, '#ff2138', 50, 260, 0.9, 3, 60); fx.burst(t.x, t.y - 18, '#0b060d', 40, 180, 1.1, 5, -30);
      for (let i = 0; i < 12; i++) fx.slash(t.x, t.y - 18, (i / 12) * Math.PI * 2, 80, i % 2 ? '#ff2138' : '#2a0610', 0.45);
    }
    // phase 4: everything returns to normal
    if (at(6.3)) setA(f, 'idle');
  },

  /* ---------------- pre-fight fly-in ---------------- */
  setupEntrance() {
    const vn = this.fighters.find((f) => f.id === 'venom' && f.human);
    if (vn) return this.venomSetupEntrance(vn);                           // Venom: THE SPOTLIGHT
    const k = this.fighters.find((f) => f.id === 'kael' && f.human);
    if (!k && !this.entrance) return this.liyaSetupEntrance();
    if (!k || this.entrance) return false;
    const others = this.fighters.filter((f) => f !== k);
    for (const f of this.fighters) f.invuln = 0;                         // no spawn blinking during the cinematic
    for (const o of others) standOn(o, floorUnder(o.x, o.y), o.x);
    const spot = pickLanding(others);
    standOn(k, spot.p, spot.x);
    const target = others[0]; k.dir = target && target.x < spot.x ? -1 : 1;
    k.pose = { anim: 'idle', hidden: true };
    for (const o of others) o.dir = o.x < spot.x ? 1 : -1;
    // flight: in from off-screen left, across the arena past the landing spot, turn, come down on it
    const far = clamp(Math.max(spot.x + 80, 330), 120, 430);
    this.entrance = { f: k, t: 0, spot, far, facing: k.dir, warden: { x: -110, y: 96, dir: 1, state: 'fly', carry: 'carried', lower: 0, visible: true }, done: false };
    this.state = 'entrance';
    return true;
  },
  updateEntrance(dt) {
    if (this.entrance.kind === 'spotlight') return this.venomUpdateEntrance(dt);
    if (this.entrance.kind === 'sakura') return this.liyaUpdateEntrance(dt);
    const E = this.entrance, W = E.warden, T = (E.t += dt), C = ENTRANCE, s = E.spot, fx = this.fx, k = E.f;
    const at = (x) => T >= x && T - dt < x;
    // Local offset between the courier and the place where Kael's feet end up once lowered (see wardenFrame).
    const px = s.x - 12 * W.dir;
    if (at(C.arrive)) this.emit('kFlap', k);
    if (T < C.arrive) { W.x = -110; W.y = 96; }
    else if (T < C.cross) { const u = (T - C.arrive) / (C.cross - C.arrive); W.dir = 1; W.state = 'fly'; W.x = lerp(-110, E.far, u * u * 0.3 + u * 0.7); W.y = 96 + Math.sin(u * Math.PI * 2) * 7; }
    else if (T < C.turn) {
      if (at(C.cross)) { W.state = 'turn'; W.dir = s.x - E.far >= 0 ? 1 : -1; }
      const u = smooth((T - C.cross) / (C.turn - C.cross)); W.x = E.far + Math.sin(u * Math.PI) * 14; W.y = lerp(96, 86, u);
    } else if (T < C.descend) {
      W.state = 'descend'; const u = smooth((T - C.turn) / (C.descend - C.turn));
      W.x = lerp(E.far, s.x - 12 * W.dir, u); W.y = lerp(86, s.y - 24, u);
    } else if (T < C.place) {
      W.state = 'place'; const u = smooth((T - C.descend) / (C.place - C.descend));
      W.x = px; W.y = lerp(s.y - 24, s.y, u); W.lower = u;
    } else if (T < C.release) {
      W.state = 'release'; W.x = px; W.y = s.y; W.lower = 1; W.carry = 'lowered';
      if (at(C.place)) {
        // Kael now stands on his own feet, exactly where the composite sprite showed him
        W.carry = null; k.pose.hidden = false; k.pose.anim = 'land'; k.animT = 0; k.dir = W.dir; this.emit('kLand', k);
        fx.burst(s.x, s.y - 1, '#b5aec6', 10, 55, 0.45, 2, 0); fx.ring(s.x, s.y - 1, '#5fe39a', 4, 22, 0.35, 1);
      }
      W.carry = null;
    } else if (T < C.spread) {
      W.state = 'release'; W.carry = null; const u = smooth((T - C.release) / (C.spread - C.release)); W.x = px - W.dir * 26 * u; W.y = s.y - 10 * u;
      if (at(C.release)) { k.pose.anim = 'stance'; k.dir = E.facing; k.animT = 0; this.emit('kFlap', k); }
    } else {
      if (at(C.spread)) { W.state = 'away'; E.ax = W.x; E.ay = W.y; this.emit('kFlap', k); }
      const u = clamp((T - C.spread) / (C.length - C.spread), 0, 1);
      W.x = E.ax + W.dir * 420 * u * u; W.y = E.ay - 340 * u * u - 30 * u;
    }
    if (W.state !== 'fly' && W.state !== 'away' && Math.random() < 0.12) fx.parts.push({ x: W.x + rnd(-30, 10), y: W.y - rnd(30, 60), vx: rnd(-12, 12), vy: rnd(8, 24), life: 1.0, max: 1.0, color: Math.random() < 0.5 ? '#57b894' : '#f1ead2', size: 2, grav: 0 });
    if (k.pose && !k.pose.hidden) k.animT += dt;
    if (T >= C.length) this.endEntrance();
  },
  /** Ends (or skips) the fly-in and restores the normal pre-fight state. Safe to call more than once. */
  endEntrance() {
    const E = this.entrance; if (!E || E.done) return false;
    if (E.kind === 'sakura') return this.liyaEndEntrance();
    E.done = true; if (E.warden) E.warden.visible = false;
    const k = E.f; standOn(k, E.spot.p, E.spot.x); k.pose = null; k.anim = 'stance'; k.animT = 0; k.dir = E.facing; this.vcam = null;
    for (const f of this.fighters) { f.in.buf = {}; f.in.x = 0; f.in.down = false; f.invuln = 0.6; }
    this.state = 'countdown'; this.countdown = 2.2;
    return true;
  },
  skipEntrance() { if (this.state !== 'entrance' || this.entrance.t < ENTRANCE.skipDelay) return false; this.fx.parts = []; this.fx.rings = []; return this.endEntrance(); },
};
