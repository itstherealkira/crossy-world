// Taiga · THE LAST NIGHT — Venom's cinematics (DOM-free, mixed into FightGame.prototype by the core):
//  * THE SPOTLIGHT: pre-fight entrance (darkness, spotlight, jump-in, landing, name reveal)
//  * O: VENOM'S ULTIMATE DUNK: giant arena transformation, energy-ball dribble, backboard shot, alley-oop slam, victory text.
import { ARENA, ULT, VENOM } from './taiga-fighter-config.js';
import { floorUnder, standOn, pickLanding } from './taiga-fighter-kael.js';
import { clamp, rnd, lerp, smooth, skinOf } from './taiga-fighter-venom.js';

export const SPOT = { jump0: 1.35, land: 2.25, name: 2.6, nameEnd: 4.55, lights: 4.6, len: 5.5 };
const ease = (u) => 1 - (1 - clamp(u, 0, 1)) * (1 - clamp(u, 0, 1));

export const venomCineMethods = {
  /* ================================================== THE SPOTLIGHT ================================================== */
  venomSetupEntrance(v) {
    if (this.entrance) return false;
    const others = this.fighters.filter((f) => f !== v);
    for (const f of this.fighters) f.invuln = 0;
    for (const o of others) standOn(o, floorUnder(o.x, o.y), o.x);
    const spot = pickLanding(others);
    standOn(v, spot.p, spot.x);
    const target = others[0]; v.dir = target && target.x < spot.x ? -1 : 1;
    v.pose = { anim: 'jump', hidden: true };
    for (const o of others) o.dir = o.x < spot.x ? 1 : -1;
    this.entrance = { kind: 'spotlight', f: v, t: 0, spot, facing: v.dir, from: spot.x < 240 ? 520 : -40, dark: 0, beam: 0, name: 0, color: skinOf(v).fx, colorL: skinOf(v).fxL, done: false, landed: false, last: null };
    this.state = 'entrance';
    return true;
  },
  venomUpdateEntrance(dt) {
    const E = this.entrance, T = (E.t += dt), k = E.f, s = E.spot, fx = this.fx, sk = skinOf(k), S = SPOT;
    const at = (x) => T >= x && T - dt < x;
    E.dark = smooth(T / 0.7) * (1 - smooth((T - S.lights) / 0.8)) * 0.92;                      // Scene 1: darkness
    E.beam = smooth((T - 0.8) / 0.5) * (1 - smooth((T - S.lights) / 0.7));                      // spotlight on an empty spot
    if (at(0.1)) this.emit('vLights', k);
    if (at(0.8)) this.emit('vSpot', k);
    if (T < S.jump0) { k.pose.hidden = true; if (Math.random() < 0.15) fx.parts.push({ x: s.x + rnd(-12, 12), y: s.y - rnd(0, 20), vx: 0, vy: -rnd(8, 20), life: 0.8, max: 0.8, color: sk.fx, size: 1, grav: 0 }); }
    else if (T < S.land) {                                                                      // Scene 2: she jumps in from off-screen
      const u = (T - S.jump0) / (S.land - S.jump0);
      k.pose.hidden = false; const nx = lerp(E.from, s.x, u), ny = lerp(s.y - 60, s.y, u * u) - Math.sin(Math.PI * u) * 95;
      if (E.last) { fx.streak(E.last.x, E.last.y - 16, nx, ny - 16, sk.fx, 0.22, 3); fx.streak(E.last.x, E.last.y - 17, nx, ny - 17, sk.fxL, 0.14, 1); }
      E.last = { x: nx, y: ny }; k.x = k.px = nx; k.y = k.py = ny; k.dir = nx < s.x ? 1 : -1;
      k.pose.anim = u < 0.55 ? 'jump' : 'fall'; if (at(S.jump0)) this.emit('vJumpIn', k);
    } else {
      if (!E.landed) {                                                                          // lands firmly: small impact effect
        E.landed = true; k.x = k.px = s.x; k.y = k.py = s.y; k.dir = E.facing; k.pose.anim = 'land'; k.animT = 0; this.emit('vLand', k);
        fx.ring(s.x, s.y - 1, sk.fx, 4, 38, 0.45, 3); fx.ring(s.x, s.y - 1, '#ffffff', 2, 22, 0.3, 2); fx.burst(s.x, s.y - 1, '#b5aec6', 10, 70, 0.45, 1, 0); fx.burst(s.x, s.y - 2, sk.fx, 18, 130, 0.6, 2, 60);
        fx.shake = Math.max(fx.shake, 5); fx.doFlash(sk.fx, 0.3, 4);
        for (let i = -1; i <= 1; i += 2) fx.slashes.push({ x: s.x + i * 14, y: s.y - 3, ang: i * 0.25, len: 20, color: sk.fx, life: 0.3, max: 0.3 });
      }
      if (T > S.land + 0.28 && k.pose.anim === 'land') { k.pose.anim = 'stance'; k.animT = 0; }
      if (T < S.nameEnd && Math.random() < 0.7) fx.parts.push({ x: s.x + rnd(-18, 18), y: s.y - rnd(0, 6), vx: rnd(-6, 6), vy: -rnd(20, 60), life: 0.9, max: 0.9, color: Math.random() < 0.35 ? sk.fxL : sk.fx, size: 2, grav: -10 });
    }
    E.name = smooth((T - S.name) / 0.7) * (1 - smooth((T - S.nameEnd) / 0.6));                  // Scene 3: character reveal
    E.nameT = Math.max(0, T - S.name);
    if (at(S.name)) this.emit('vName', k);
    k.x = k.px = k.x; this.animate(k, dt);
    if (T >= S.len) this.endEntrance();
  },

  /* ================================================== O: ULTIMATE DUNK ================================================== */
  venomFinisherSetup(C) {
    const f = C.att, t = C.tgt;
    this.tethers = []; this.traps = []; this.balls = []; this.hoop = null; this.vhoops = []; this.vballs = []; this.vcam = null;
    f.act = null; t.act = null; f.held = t.held = null; f.spin = t.spin = 0; t.knock = null; t.sit = null; t.stun = 0; t.hitstun = 0; f.venom.follow = null; f.venom.finisherReady = false;
    f.dir = t.x >= f.x ? 1 : -1;
    C.o = { plat: 0, hold: 0, f0: { x: f.x, y: f.y }, t0: { x: t.x, y: t.y }, ball: null, hoop: null, words: { you: -1, wins: -1 }, fly: false, bars: 0, glow: 0, shock: null, ballHeld: false, caught: false, dribN: -1, tact: 0 };
    f.pose = { anim: 'stance', hidden: false, scale: 1 }; t.pose = { anim: 'hurt', hidden: false, scale: 1 };
  },
  cineUltimateDunk(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, o = C.o, sk = skinOf(f), U = ULT, FY = U.floorY;
    for (const h of this.vhoops) { h.flash = Math.max(0, h.flash - dt * 2.5); h.net = Math.max(0, h.net - dt); }
    if (o.hold > 0) { o.hold -= dt; C.t -= dt; return; }                                      // impact-frame hit stop
    const T = C.t;
    const setP = (ob, ax) => { if (ob.pose.anim !== ax) { ob.pose.anim = ax; ob.animT = 0; } };
    f.px = f.x; f.py = f.y; t.px = t.x; t.py = t.y;
    const R0 = U.rimX, RY = U.rimY, BX = U.hoopBoard;

    /* ---- camera + letterbox ---- */
    let z = 1, cx = 250, cy = 128;
    if (T < 1.0) { z = lerp(1.0, 1.6, smooth(T / 1.0)); cx = (f.x + t.x) / 2; cy = (f.y + t.y) / 2 - 20; }
    else if (T < 3.4) { const u = smooth((T - 1.0) / 2.0); z = lerp(1.6, 1.0, u); cx = lerp((o.f0.x + o.t0.x) / 2, 250, u); cy = lerp((o.f0.y + o.t0.y) / 2 - 20, 128, u); }
    else if (T >= 8.0 && T < 9.6) { const u = Math.sin(smooth((T - 8.0) / 1.6) * Math.PI); z = 1 + 0.22 * u; cx = lerp(250, 380, u); cy = lerp(128, 90, u); }
    else if (T >= 11.2 && T < 13.0) { const u = smooth((T - 11.2) / 0.6) * (1 - smooth((T - 12.3) / 0.7)); z = 1 + 0.38 * u; cx = lerp(250, 385, u); cy = lerp(128, 100, u); }
    C.camX = cx; C.camY = cy; C.zoom = z;

    /* ---- Scene 1: activation ---- */
    if (at(0.05)) { fx.tint.to = 0.38; fx.tint.color = '#06000a'; fx.banner = { text: "ULTIMATE DUNK", t: 0, life: 1.2, color: sk.fx }; fx.doFlash(sk.fx, 0.5, 3); this.emit('vUltStart', f); }
    if (T < 1.1 && Math.random() < 0.8) this.venomAura(f, f.x, f.y - 20, 2, 12);
    if (T < 1.0) setP(f, 'stance');
    /* ---- Scene 2: arena transformation: platforms vanish, giant hoop on the right, 3x size ---- */
    if (at(1.0)) this.emit('vUltShake', f);
    if (T >= 1.0 && T < 2.6) {
      o.plat = smooth((T - 1.0) / 1.6); fx.shake = Math.max(fx.shake, 2.5);
      for (const p of ARENA.platforms) if (p.id !== 'main' && Math.random() < 0.8) fx.parts.push({ x: rnd(p.x1, p.x2), y: p.y, vx: rnd(-20, 20), vy: rnd(-10, 40), life: 0.7, max: 0.7, color: Math.random() < 0.5 ? sk.fx : '#8a7f9c', size: 2, grav: 120 });
    } else if (T >= 2.6) o.plat = 1;
    if (at(1.4)) { o.hoop = this.spawnVHoop(f, { s: -1, rimX: R0, rimY: RY, px: R0 + 66, baseY: FY, pole: true, scale: U.hoopScale, kind: 'ult' }); o.hoop.apT = 1.0; this.emit('vHoop', f); fx.shake = Math.max(fx.shake, 5); }
    const g = smooth((T - 1.7) / 1.3), sc = 1 + (U.scale - 1) * g + (T > 1.7 && T < 3.0 ? Math.sin(g * Math.PI) * 0.25 : 0);
    if (T >= 1.7) {
      f.pose.scale = sc; t.pose.scale = sc;
      if (T < 3.1) {
        const nx = (a, b) => lerp(a, b, g);
        f.x = nx(o.f0.x, U.venomX); f.y = nx(o.f0.y, FY) - Math.sin(g * Math.PI) * 14; t.x = nx(o.t0.x, U.oppX); t.y = nx(o.t0.y, FY) - Math.sin(g * Math.PI) * 14;
        f.dir = -1; t.dir = 1;
        if (at(1.7)) { this.emit('vGrow', f); fx.ring(f.x, f.y - 18, sk.fx, 4, 60, 0.5, 3); fx.ring(t.x, t.y - 18, sk.fx, 4, 60, 0.5, 3); fx.doFlash('#ffffff', 0.4, 4); }
        if (Math.random() < 0.6) { this.venomAura(f, f.x, f.y - 30, 1, 20); this.venomAura(f, t.x, t.y - 30, 1, 20); }
        setP(t, 'hurt'); setP(f, 'stance');
      }
    }
    if (at(3.1)) { f.x = f.px = U.venomX; f.y = f.py = FY; t.x = t.px = U.oppX; t.y = t.py = FY; fx.ring(f.x, FY - 1, sk.fx, 4, 60, 0.5, 3); fx.shake = Math.max(fx.shake, 6); }
    /* ---- Scene 3: approach, grab, energy basketball, dribble ---- */
    if (T >= 3.1 && T < 4.0) { const u = smooth((T - 3.1) / 0.9); f.x = lerp(U.venomX, 200, u); f.y = FY; f.dir = -1; setP(f, 'walk'); setP(t, 'stunned'); t.pose.dx = 0; }
    if (T >= 4.0 && T < 4.8) {
      f.x = 200; f.dir = -1; setP(f, 'vReach'); const u = (T - 4.0) / 0.8;
      t.y = FY - 22 * smooth(u * 3); t.pose.dx = Math.sin(T * 60) * 1.4; setP(t, 'hurt');
      if (at(4.0)) this.emit('vUltGrab', f);
      const hx = f.x - 40, hy = FY - 84;
      for (let i = 0; i < 3; i++) fx.parts.push({ x: t.x + rnd(-14, 14), y: t.y - rnd(20, 90), vx: (hx - t.x) * 1.6 + rnd(-20, 20), vy: (hy - t.y + 50) * 1.2, life: 0.45, max: 0.45, color: Math.random() < 0.3 ? sk.fxL : sk.fx, size: 3, grav: 0 });
      fx.shake = Math.max(fx.shake, 2);
    }
    if (at(4.8)) {                                                                                    // she obtains the energy basketball; the opponent drops, drained
      t.y = FY; t.pose.dx = 0; setP(t, 'stunned'); t.sit = 'sit'; f.dir = 1; setP(f, 'vDribble'); fx.doFlash(sk.fx, 0.55, 3); fx.shake = Math.max(fx.shake, 6);
      fx.ring(f.x + 22, FY - 40, sk.fx, 4, 70, 0.5, 3); fx.burst(f.x + 22, FY - 40, sk.fx, 30, 200, 0.6, 3, 0); this.emit('vBall', f);
    }
    if (T >= 4.8 && T < 7.3) {
      f.x = 200; f.y = FY; f.dir = 1; setP(f, 'vDribble');
      const at_ = T - 4.8, n = Math.floor((at_ + 0.25) / 0.5);                                         // the ball touches the floor every 0.5 s
      if (n !== o.dribN && at_ > 0.2) { o.dribN = n; const bx = f.x + 22, by = FY - 1; fx.ring(bx, by, sk.fx, 2, 24, 0.28, 2); fx.burst(bx, by, sk.fx, 8, 90, 0.35, 2, 40); fx.burst(bx, by, '#ffffff', 3, 60, 0.25, 1, 0); fx.shake = Math.max(fx.shake, 1.6); this.emit('vBounce', f); }
      this.venomAura(f, f.x + 22, FY - 20, 1, 10);
    }
    /* ---- Scene 4: backboard shot ---- */
    const REL = 7.7, HIT = 8.25, REB = 9.2, Z = { x: R0 - 14, y: RY - 62 };
    if (T >= 7.3 && T < 8.2) { f.x = 200; setP(f, 'vThrow'); }
    if (at(7.3)) this.emit('vThrow', f);
    if (at(REL)) { o.ball = { x: f.x + 14, y: FY - 88, r: 10, glow: 1 }; o.rel = { x: f.x + 14, y: FY - 88 }; fx.ring(o.ball.x, o.ball.y, sk.fx, 3, 40, 0.4, 3); fx.burst(o.ball.x, o.ball.y, sk.fx, 12, 150, 0.4, 2, 0); }
    if (T >= REL && T < HIT) { const u = (T - REL) / (HIT - REL); o.ball.x = lerp(o.rel.x, BX - 14, u); o.ball.y = lerp(o.rel.y, RY - 8, u) - Math.sin(u * Math.PI) * 22; this.venomTrail(f, o.ball.x - 20, o.ball.y + 4, o.ball.x, o.ball.y, 5); this.venomAura(f, o.ball.x, o.ball.y, 2, 8); }
    if (at(HIT)) {                                                                                    // hits the backboard: sharp impact frame
      o.ball.x = BX - 14; o.ball.y = RY - 8; o.hold = 0.2; fx.doFlash('#ffffff', 0.9, 6); fx.shake = 12; this.emit('vBoard', f);
      fx.ring(o.ball.x, o.ball.y, '#ffffff', 4, 70, 0.4, 4); fx.ring(o.ball.x, o.ball.y, sk.fx, 6, 100, 0.55, 3); fx.burst(o.ball.x, o.ball.y, sk.fx, 30, 220, 0.6, 3, 40); fx.burst(o.ball.x, o.ball.y, '#ffffff', 10, 140, 0.4, 2, 0);
      for (let i = 0; i < 8; i++) { const a = i * 0.785; fx.slashes.push({ x: o.ball.x + Math.cos(a) * 8, y: o.ball.y + Math.sin(a) * 8, ang: a, len: 34, color: i % 2 ? '#fff' : sk.fx, life: 0.22, max: 0.22 }); }
      if (o.hoop) o.hoop.flash = 1;
    }
    if (T >= HIT && T < REB) { const u = (T - HIT) / (REB - HIT); o.ball.x = lerp(BX - 14, Z.x, u); o.ball.y = lerp(RY - 8, Z.y, ease(u)); this.venomTrail(f, o.ball.x + 14, o.ball.y + 10, o.ball.x, o.ball.y, 4); }
    if (T >= REB && !o.caught) { const d = T - REB; o.ball.x = Z.x - d * 4; o.ball.y = Z.y + 0.5 * 30 * d * d; }
    /* ---- Scene 5: final approach, jump, catch, ball between the legs ---- */
    const RUN0 = 9.2, LEAP = 10.2, CATCH = 10.75, TRICK = 11.25, SLAM = 11.8;
    const catchPos = { x: Z.x - (CATCH - REB) * 4 - 5, y: Z.y + 0.5 * 30 * (CATCH - REB) ** 2 + 94 };
    if (T >= 8.2 && T < RUN0) setP(f, 'vDribble');
    if (T >= RUN0 && T < LEAP) { const u = (T - RUN0) / (LEAP - RUN0); f.x = lerp(200, 300, u); f.y = FY; f.dir = 1; setP(f, 'run'); if (Math.floor(T * 7) !== Math.floor((T - dt) * 7)) { fx.burst(f.x - 14, FY - 1, '#b5aec6', 5, 50, 0.35, 1, 0); fx.ring(f.x - 10, FY - 1, sk.fx, 1, 14, 0.2, 1); fx.shake = Math.max(fx.shake, 1.2); this.emit('vStep', f); } this.venomAura(f, f.x - 10, FY - 10, 1, 6); }
    if (at(LEAP)) { this.emit('vLeap', f); fx.ring(f.x, FY - 1, sk.fx, 3, 40, 0.35, 3); fx.burst(f.x, FY - 1, sk.fx, 12, 100, 0.4, 2, 40); }
    if (T >= LEAP && T < CATCH) { const u = (T - LEAP) / (CATCH - LEAP); f.x = lerp(300, catchPos.x, u); f.y = lerp(FY, catchPos.y, ease(u)); setP(f, 'vLeap'); this.venomTrail(f, f.x - 18, f.y - 10, f.x, f.y - 30, 4); }
    if (at(CATCH)) { o.caught = true; o.ball = null; setP(f, 'vCatch'); this.emit('vCatch', f); fx.ring(f.x + 5, f.y - 90, '#ffffff', 3, 40, 0.3, 3); fx.ring(f.x + 5, f.y - 90, sk.fx, 5, 60, 0.4, 3); fx.burst(f.x + 5, f.y - 90, sk.fx, 18, 160, 0.5, 2, 0); fx.shake = Math.max(fx.shake, 4); }
    if (T >= CATCH && T < TRICK) { f.x = catchPos.x; f.y = catchPos.y; if (T > CATCH + 0.12) setP(f, 'vTrick'); }                  // advanced trick: ball between the legs
    if (T >= TRICK && T < SLAM) {                                                                    // Scene 6: ball to one hand, momentum toward the hoop
      const u = (T - TRICK) / (SLAM - TRICK), e = u * u;
      f.x = lerp(catchPos.x, 384, e); f.y = lerp(catchPos.y - (u < 0.2 ? 8 * (u / 0.2) : 8), 162, e); setP(f, 'vOneHand'); f.dir = 1;
      this.venomTrail(f, f.x - 26, f.y - 70, f.x, f.y - 84, 5); this.venomAura(f, f.x + 10, f.y - 80, 2, 10);
      if (at(TRICK)) this.emit('vSwing', f);
    }
    if (at(SLAM)) {                                                                                    // the one-handed slam: impact frame, explosion, shake
      f.x = 384; f.y = 162; o.hold = 0.28; this.emit('vUltSlam', f); const ex = R0, ey = RY + 4;
      fx.doFlash('#ffffff', 1, 3.5); fx.shake = 24; if (o.hoop) { o.hoop.flash = 1; o.hoop.net = 0.9; }
      for (let i = 0; i < 6; i++) fx.ring(ex, ey, i % 2 ? sk.fxL : sk.fx, 6, 90 + i * 34, 0.55 + i * 0.12, 5 - i * 0.6);
      fx.burst(ex, ey, sk.fx, 70, 330, 0.9, 3, 90); fx.burst(ex, ey, sk.fxL, 30, 240, 0.7, 3, 0); fx.burst(ex, ey, '#ffffff', 24, 200, 0.5, 2, 0);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; fx.slashes.push({ x: ex + Math.cos(a) * 10, y: ey + Math.sin(a) * 10, ang: a, len: 70, color: i % 2 ? '#fff' : sk.fx, life: 0.3, max: 0.3 }); }
      o.shock = { x: ex, y: ey, t: 0 };
      this.vballs.push({ owner: f, x: ex, y: ey + 6, vx: 0, vy: 80, bounces: 0, maxB: 2, fade: 0, life: 4, r: 10, spin: 0, trail: true, color: sk.fx, big: 1 });
    }
    if (o.shock) { o.shock.t += dt; if (!o.fly && o.shock.t > 0.18) { o.fly = true; t.vx = -560; t.vy = -240; t.sit = null; setP(t, 'knockback'); this.emit('vUltBlast', t); fx.shake = Math.max(fx.shake, 12); } }
    if (o.fly) { t.vy += 420 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.pose.rot = (t.pose.rot || 0) - dt * 16; if (t.x < -140 || t.y > 380) { o.fly = false; o.gone = true; t.pose.hidden = true; fx.doFlash('#ffffff', 0.3, 4); } }
    if (T >= SLAM && T < 13.0) { f.x = 384; setP(f, T < SLAM + 0.9 ? 'vHang' : 'land'); if (T >= SLAM + 0.9) { f.y = Math.min(FY, f.y + 220 * dt); if (f.y >= FY && !o.landed) { o.landed = true; fx.ring(f.x, FY - 1, sk.fx, 4, 50, 0.4, 3); fx.burst(f.x, FY - 1, '#b5aec6', 10, 70, 0.4, 1, 0); fx.shake = Math.max(fx.shake, 4); this.emit('vLand', f); } } if (T >= SLAM && Math.random() < 0.8) this.venomAura(f, f.x, f.y - 50, 2, 24); }
    /* ---- Scene 8: victory text ---- */
    if (at(13.1)) { o.words.you = 0; setP(f, 'victory'); f.dir = 1; this.emit('vWord', f); fx.shake = 16; fx.doFlash('#ff2a2a', 0.5, 3); }
    if (T >= 13.1 && T < 16.0) { o.words.you = T - 13.1; if (T < 13.7) fx.shake = Math.max(fx.shake, 10 * (1 - (T - 13.1) / 0.6)); }
    if (at(16.0)) { o.words.you = -1; o.words.wins = 0; fx.doFlash(sk.fx, 0.5, 3); this.emit('vWins', f); }
    if (T >= 16.0) o.words.wins = T - 16.0;
    if (T >= 13.3 && T < 19.4 && Math.random() < 0.5) this.venomAura(f, f.x, f.y - 40, 2, 30);
    if (T >= 19.4) { fx.tint.to = 0; }
  },
};
