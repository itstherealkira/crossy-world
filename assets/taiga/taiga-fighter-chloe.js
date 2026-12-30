import * as X from './taiga-fighter-pix.js';
import { part } from './taiga-fighter-mip.js';
// CHLOE: J = 3-hit combo (3e = uppercut), K = neck grab + diagonale speerworp, O = stenen-finisher.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
const img = (n) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = './assets/taiga/chloe-' + n + '.png'; return i; };
const P = {};
for (const n of ['torso', 'uarm', 'farm', 'thigh', 'shin', 'uarm-far', 'farm-far', 'thigh-far', 'shin-far']) P[n] = img(n);
const BEACH = img('torso-beach'), PB = {};
for (const n of Object.keys(P)) if (n !== 'torso') PB[n] = img(n + '-beach');
const H = 44, K = H / 398, SX = 15 * K, SY = -H + 102 * K, L = 15, FLOOR = 232, BIG = 3;
const jab = (anim, dmg, kb, ang, lift, h) => ({ anim, t: [0.09, 0.08, 0.16], hit: { x: 2, y: h, w: 26, h: 20 }, dmg, kb, ang, lift, sfx: lift ? 'punchHeavy' : 'punch', lunge: 44, slide: true, chainWindow: 0.5, fxp: lift ? 2 : 1 });
export const CHLOE_MOVES = { chl1: jab('chl1', 5, 20, 10, 0, -34), chl2: jab('chl2', 6, 30, 12, 0, -40), chl3: jab('chl3', 10, 190, 80, 220, -46) };
// Beach: 6 verschillende waterstoten
const water = (n, dmg, kb, ang, lift, x, y, w, h) => ({ ...jab('chw' + n, dmg, kb, ang, lift, y), hit: { x, y, w, h } });
// Waterzweep, kunai-haal, geiserknie, draaikolk, dolfijnsalto, haaienstoot, tsunamipalmen
[[3, 14, 8, 0, 2, -36, 46, 14], [3, -30, 10, 0, -4, -42, 34, 24], [4, 26, 80, 120, 0, -30, 26, 30], [4, 16, 10, 0, -22, -40, 50, 26], [5, 34, 60, 90, 0, -54, 30, 40], [5, 50, 15, 0, 2, -36, 40, 22], [11, 230, 45, 230, 4, -52, 46, 40]]
  .forEach(([d, kb, ang, lift, x, y, w, h], i) => { CHLOE_MOVES['chw' + (i + 1)] = water(i + 1, d, kb, ang, lift, x, y, w, h); });
CHLOE_MOVES.chw6.lunge = 210; CHLOE_MOVES.chw6.slide = false; CHLOE_MOVES.chw5.t = [0.09, 0.16, 0.16]; CHLOE_MOVES.chw7.t = [0.12, 0.12, 0.24];
const WAVE = { life: 3.2, speed: 72, cd: 10, tick: 0.25, dmg: 2 };
const add = (fx, k, x, y, life, o = {}) => fx.lia.push({ k, x, y, t: 0, life, dir: 1, size: 1, ...o });

export const chloeMethods = {
  chloeActions(f) {
    const I = f.in, a = f.act;
    if (I.buf.fin && !a) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    if (I.buf.sk1 && !a && f.costume && f.grounded && !(f.cd.wave > 0)) {
      delete I.buf.sk1; f.cd.wave = WAVE.cd;
      this.waves.push({ owner: f, x: f.x + f.dir * 22, y: f.y, dir: f.dir, t: 0, next: new Map() });
      this.emit('sfx', 'wrath'); this.fx.burst(f.x + f.dir * 22, f.y, '#7fe8f0', 18, 150, 0.5, 2, 300); return;
    }
    if (I.buf.sk2 && !a && f.costume && !(f.cd.prison > 0)) {
      delete I.buf.sk2; f.cd.prison = 12; this.startMove(f, 'chw4');
      const v = this.enemies(f).find((o) => o.alive && !o.invuln && !o.held && (o.x - f.x) * f.dir > -10 && Math.abs(o.x - f.x) < 170 && Math.abs(o.y - f.y) < 60);
      this.waves.push({ kind: 'prison', owner: f, v, x: v ? v.x : f.x + f.dir * 90, y: v ? v.y : f.y, y0: v ? v.y : f.y, dir: f.dir, t: 0, n: 0 });
      this.emit('sfx', 'wrath'); return;
    }
    if (I.buf.kick && !a && f.cd.sk1 <= 0) {
      delete I.buf.kick;
      f.act = { type: 'chloe', t: 0, anim: 'chReach', arm: 0, victim: null };
      this.emit('sfx', 'wrath'); return;
    }
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    const now = this.time ?? performance.now() / 1000;
    f.chStep = now - (f.chLast ?? -9) < 0.9 ? ((f.chStep || 0) + 1) % (f.costume ? 7 : 3) : 0; f.chLast = now;
    this.startMove(f, (f.costume ? 'chw' : 'chl') + (f.chStep + 1));
  },
  updateWaves(dt) {
    for (const w of this.waves) {
      w.t += dt;
      if (w.kind === 'prison') {
        const v = w.v; if (!v || !v.alive) { w.t = Math.max(w.t, 2); continue; }
        if (w.t < 1.6) {
          this.cancelAct(v); v.act = null; v.stun = 0.1; v.stunKind = 'dizzy'; v.vx = v.vy = 0; v.y = w.y0 - 34 * ease(w.t / 0.5); w.x = v.x; w.y = v.y;
          if (w.t > 0.4 + w.n * 0.3 && w.n < 4) { w.n++; v.damage = Math.min(200, v.damage + 3); this.fx.text('3', v.x, v.y - 50, { color: '#7fe8f0', size: 7, vy: -30, life: 0.5 }); this.emit('sfx', 'chlHit'); }
        } else if (!w.done) {
          w.done = true; v.stun = 0; v.damage = Math.min(200, v.damage + 6); v.hitstun = 0.4; v.vx = w.dir * 160; v.vy = -200; v.grounded = false;
          this.fx.burst(v.x, v.y - 20, '#dffcff', 36, 220, 0.6, 3, 320); this.fx.shake = 7; this.emit('sfx', 'punchHeavy'); this.checkKO(v, w.owner);
        }
        continue;
      }
      w.x += w.dir * WAVE.speed * dt;
      if (w.t < 0.3 || w.t > WAVE.life - 0.3) continue;
      for (const v of this.fighters) {
        if (v === w.owner || !v.alive || v.held || Math.abs(v.x - w.x) > 26 || v.y < w.y - 46 || v.y > w.y + 10) continue;
        const first = !w.next.has(v);
        if (first && v.invuln > 0) continue;
        this.cancelAct(v); v.act = null; v.hitstun = Math.max(v.hitstun, 0.08);
        v.vx = w.dir * WAVE.speed * 1.15; v.x += w.dir * 12 * dt;
        if (first || w.t >= w.next.get(v)) {
          w.next.set(v, w.t + WAVE.tick); v.damage = Math.min(200, v.damage + WAVE.dmg);
          this.fx.text(String(WAVE.dmg), v.x, v.y - 44, { color: '#7fe8f0', size: 7, vy: -30, life: 0.5 });
          this.fx.burst(v.x, v.y - 18, '#dffcff', 7, 120, 0.35, 2, 260); this.emit('sfx', 'chlHit'); this.checkKO(v, w.owner);
        }
      }
    }
    this.waves = this.waves.filter((w) => w.t < (w.kind === 'prison' ? 2 : WAVE.life));
  },
  chloeAct(f, a, dt) {
    const T = (a.t += dt), d = f.dir, fx = this.fx, at = (s) => T >= s && T - dt < s;
    f.vx = f.vy = 0;
    if (!a.victim) {                                   // grijpen
      a.arm = -1.7 * ease(T / 0.14);
      if (T >= 0.14 && !a.miss) {
        const v = this.enemies(f).find((o) => !o.invuln && !o.held && (o.x - f.x) * d > -6 && Math.abs(o.x - f.x) < 34 && Math.abs(o.y - f.y) < 20);
        if (v) { this.cancelAct(v); v.act = null; v.held = f; v.hitstun = 0; a.victim = v; a.t = 0; a.x0 = f.x; a.y0 = f.y; f.cd.sk1 = 8; this.emit('sfx', 'punchHeavy'); fx.shake = 3; }
        else a.miss = true;
      }
      if (T > 0.45) { f.act = null; f.cd.sk1 = 1.5; }
      return;
    }
    const v = a.victim, top = Math.max(70, a.y0 - 90);
    f.grounded = false;
    const hold = (shoulder) => {                       // tegenstander hangt aan haar hand
      const hx = f.x + d * (SX - Math.sin(a.arm) * L), hy = f.y + SY + Math.cos(a.arm) * L;
      v.x = mix(hx + d * 4, f.x - d * 5, shoulder); v.y = mix(hy + 28, f.y - 20, shoulder); v.vx = v.vy = 0; v.dir = -d;
    };
    if (T < 0.7) { const u = ease(T / 0.7); a.anim = 'chLift'; f.y = mix(a.y0, top, u); a.arm = mix(-1.7, -2.2, u); hold(0); if (Math.random() < 0.6) fx.streak(f.x, f.y + 26, f.x, f.y, '#b06cff', 0.16, 3); }
    else if (T < 1.05) { const u = ease((T - 0.7) / 0.35); a.anim = 'chShoulder'; a.arm = mix(-2.2, -2.9, u); hold(u); v.chRot = -d * 0.9 * u; }
    else if (T < 1.45) { const u = ease((T - 1.05) / 0.4); a.anim = 'chPull'; a.arm = mix(-2.9, -4.4, u); hold(1 - u); v.chRot = -d * 0.9 * (1 - u); }
    else if (!a.slam) {
      if (at(1.45)) { a.sx = v.x; a.sy = v.y; a.gx = clamp(f.x + d * 95, 100, 380); a.gy = 206; this.emit('sfx', 'wrath'); add(fx, 'marker', a.gx, a.gy, 0.45); add(fx, 'shock', f.x + d * 8, f.y - 28, 0.3, { size: 0.7 }); }
      const u = clamp((T - 1.45) / 0.45, 0, 1), q = u * u;
      a.anim = 'chThrow'; a.arm = mix(-4.4, -0.7, ease((T - 1.45) / 0.12));
      v.x = mix(a.sx, a.gx, q); v.y = mix(a.sy, a.gy, q);
      const ang = Math.atan2(a.gy - a.sy, a.gx - a.sx);
      v.chRot = ang + Math.PI / 2;                     // hoofd vooruit: diagonale speer
      const cx = v.x, cy = v.y - 18;
      for (const o of [-6, 0, 6]) fx.streak(cx - Math.cos(ang) * 46 + o, cy - Math.sin(ang) * 46, cx - Math.cos(ang) * 12 + o, cy - Math.sin(ang) * 12, o ? '#b06cff' : '#fff', 0.14, o ? 3 : 5);
      if (u >= 1) {
        a.slam = T; v.chRot = 0; v.held = null; v.grounded = true; v.damage = Math.min(200, v.damage + 18); v.stun = 0.6; v.stunKind = 'slam';
        this.freeze = 0.2; fx.shake = 11; add(fx, 'impactframe', a.gx, a.gy - 8, 0.07); add(fx, 'spark', a.gx, a.gy - 4, 0.25, { size: 2 });
        add(fx, 'shock', a.gx, a.gy, 0.5, { size: 1.6 }); add(fx, 'crack', a.gx, a.gy, 1.2, { size: 1.4 });
        for (const o of [-18, 18]) add(fx, 'dust', a.gx + o, a.gy, 0.55, { size: 1.8 });
        fx.burst(a.gx, a.gy - 2, '#b06cff', 22, 210, 0.6, 2, 420); fx.text('18', a.gx, a.gy - 46, { color: '#b06cff', size: 9 });
        this.emit('sfx', 'rfSmash'); this.emit('sfx', 'thud'); this.checkKO(v, f);
      }
    } else if (T - a.slam > 0.35) {                    // Chloe teleporteert naar beneden
      add(fx, 'spark', f.x, f.y - 22, 0.25); f.x = clamp(a.gx - d * 34, 100, 380); f.y = a.gy; f.grounded = true;
      add(fx, 'spark', f.x, f.y - 22, 0.25); add(fx, 'dust', f.x, f.y, 0.3); this.emit('sfx', 'teleport'); f.act = null;
    }
  },
  oceanFinSetup(C) { C.zoom = 1; C.camX = 240; C.camY = 135; C.att.dir = 1; C.tgt.dir = -1; },
  updateOceanCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, g = ease(T / 1);
    f.pose.big = t.pose.big = 1 + 2.5 * g;                         // beiden 3,5x zo groot
    const say = (s) => fx.text(s, 240, 40, { color: '#dffcff', size: 13, vy: -6, life: 1.1 });
    if (T < 6.4) { f.x = mix(C.ax0, 120, g); f.y = mix(C.ay0, FLOOR, g); t.x = mix(C.tx0, 355, g); t.y = mix(C.ty0, FLOOR, g); }
    if (at(0.1)) { fx.tint.to = 0.25; fx.tint.color = '#021830'; }
    if (at(0.7)) { C.o.noStage = true; for (let x = 40; x < 480; x += 50) fx.burst(x, 200, '#7fe8f0', 8, 120, 0.6, 3, 300); this.emit('sfx', 'thud'); }
    setA(f, T < 1.2 ? 'idle' : T < 2 ? 'chSign1' : T < 2.8 ? 'chSign2' : 'chSign3');
    setA(t, T < 3.8 ? 'idle' : T < 6.4 ? 'hurt' : 'knockback');
    for (const [s, txt] of [[1.2, 'WATER...'], [2, 'OCEAAN...'], [2.8, 'KOM!']]) if (at(s)) { say(txt); this.emit('sfx', 'wrath'); add(fx, 'shock', f.x + 60, FLOOR - 100, 0.4, { size: 2 }); }
    if (at(3.6)) { f.pose.hidden = true; fx.burst(f.x, FLOOR - 70, '#dffcff', 60, 220, 0.8, 4, 200); this.emit('sfx', 'teleport'); }
    if (at(3.8)) { this.emit('sfx', 'rfSmash'); say('TSUNAMI!'); }
    if (T > 4 && T < 8) fx.shake = Math.max(fx.shake, 2 + (T - 4) * 2);
    if (at(6.4)) { fx.shake = 18; this.emit('sfx', 'rfSmash'); this.emit('sfx', 'thud'); add(fx, 'impactframe', t.x, t.y - 70, 0.12); }
    if (T >= 6.4) { const u = clamp((T - 6.4) / 2.2, 0, 1); t.x = 355 + u * u * 320; t.y = FLOOR - Math.sin(u * 3.6) * 80; t.chRot = u * 14; }
  },
  chloeFinSetup(C) { C.zoom = 1; C.camX = 240; C.camY = 135; C.o.noStage = true; C.att.dir = 1; C.tgt.dir = -1; },
  updateChloeCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, g = ease(T / 1);
    f.pose.big = t.pose.big = 1 + (BIG - 1) * g;
    f.x = mix(C.ax0, 160, g); f.y = mix(C.ay0, FLOOR, g); t.x = mix(C.tx0, 370, g); t.y = mix(C.ty0, FLOOR, g);
    setA(f, T > 8.6 ? 'victory' : 'chCine'); f.chT0 = T - f.animT; setA(t, T < 2 ? 'idle' : T < 7.5 ? 'hurt' : 'ko');
    if (at(0.1)) { fx.tint.to = 0.2; fx.tint.color = '#12001c'; add(fx, 'floor', 240, FLOOR, 11); }
    if (at(1)) { this.emit('sfx', 'rfSmash'); fx.shake = 8; }
    for (let i = 0; i < 4; i++) {
      const s = 1.6 + i * 1.1;
      if (at(s + 0.4)) this.emit('sfx', 'wrath');
      if (at(s + 0.8)) { this.emit('sfx', 'thud'); fx.shake = 7; fx.burst(360, FLOOR - 60, '#8b8494', 18, 200, 0.7, 3, 420); add(fx, 'spark', 360, FLOOR - 60, 0.25, { size: 2 }); }
    }
    if (at(6.7)) this.emit('sfx', 'wrath');
    if (at(7.5)) { this.emit('sfx', 'rfSmash'); this.emit('sfx', 'thud'); fx.shake = 18; add(fx, 'impactframe', 370, FLOOR - 30, 0.1); add(fx, 'shock', 370, FLOOR, 0.9, { size: 4 }); add(fx, 'crack', 370, FLOOR, 3, { size: 3 }); fx.burst(370, FLOOR - 20, '#c4101e', 50, 320, 1.2, 4, 420); }
    if (T >= 7.5) t.pose.alpha = 0;
    if (at(8.6)) this.emit('victory', f);
  },
};

// Skelet: pose = [bovenarm, elleboog, achterarm, achterelleboog, heup, knie, achterheup, achterknie, romp, omhoog]
// hoeken in radialen; negatief = naar voren (voor armen en heupen), knie positief = voet naar achter.
const REST = [0.04, -0.12, -0.04, -0.12, -0.04, 0.04, 0.08, 0.04, 0, 0];
const GUARD = [-0.5, -1.7, -0.9, -1.6, -0.35, 0.4, 0.3, 0.35, 0.04, 0];
const ATK = {
  chl1: [[0.9, -2.3, -0.9, -1.6, -0.2, 0.3, 0.2, 0.3, -0.16, 0], [-1.65, -0.02, -0.6, -1.9, -0.55, 0.45, 0.45, 0.2, 0.14, 0]],   // jab: voorste arm
  chl2: [[-0.7, -1.7, 0.7, -2.1, -0.25, 0.3, 0.3, 0.4, -0.14, 0], [0.3, -2.0, -1.75, 0, -0.75, 0.7, 0.7, 0.2, 0.34, 0]],     // cross: achterste arm
  chl3: [[0.7, -1.3, -0.8, -1.7, -0.9, 1.5, 0.1, 1.4, 0.2, 0], [-2.85, -0.3, 0.9, -1.0, -0.8, 1.2, 0.35, 0.2, -0.22, 10]],       // uppercut: uit de knieën
};
ATK.chw1 = [[0.9, -1.8, -0.7, -1.6, -0.2, 0.3, 0.2, 0.3, -0.2, 0], [-1.6, 0, 0.7, -1.2, -0.5, 0.4, 0.5, 0.2, 0.15, 0]];
ATK.chw2 = [[-2.8, -0.6, -0.6, -1.8, -0.3, 0.4, 0.3, 0.4, -0.2, 0], [-0.4, -0.2, 0.8, -1.0, -0.8, 0.9, 0.5, 0.2, 0.35, 0]];
ATK.chw3 = [[0.6, -1.8, -0.6, -1.8, -0.5, 1.2, 0.2, 1.1, 0.2, 0], [0.9, -0.8, -2.6, -0.4, -1.8, 2.1, 0.2, 0.1, -0.1, 6]];
ATK.chw4 = [[-1.2, -0.8, 1.2, -0.8, -0.3, 0.4, 0.3, 0.4, 0, 0], [-1.6, -0.05, 1.6, -0.05, -0.5, 0.3, 0.5, 0.3, 0, 8]];
ATK.chw5 = [[0.5, -1, 0.5, -1, -0.8, 1.6, 0.3, 1.5, 0.3, 0], [0.8, -0.3, 0.9, -0.3, -2.2, 0.2, -0.4, 1.4, -0.2, 22]];
ATK.chw6 = [[1.1, -2.2, -0.8, -1.6, -0.5, 0.8, 0.3, 0.7, -0.2, 0], [-1.55, 0, 1.2, -0.3, -1.0, 1.1, 0.8, 0.2, 0.45, 0]];
ATK.chw7 = [[0.8, -2.2, 0.9, -2.2, -0.6, 1.0, 0.4, 0.9, -0.25, 0], [-1.55, 0, -1.4, 0, -0.9, 0.9, 0.85, 0.15, 0.25, 0]];
const SIGN = { chSign1: [-0.7, -1.9, -0.95, -1.6, -0.15, 0.2, 0.2, 0.2, 0, 0], chSign2: [-2.9, -0.3, -2.7, -0.45, -0.2, 0.2, 0.2, 0.2, -0.1, 0], chSign3: [-1.55, -0.05, -1.4, -0.1, -0.7, 0.6, 0.6, 0.2, 0.2, 0] };
// Pixel-VFX per slag (alleen water, schaduw en rozenblad; nooit extra ledematen)
const SEA = ['#0a3763', '#1d8fc4', '#a5ecf4'], DARK = ['#3a0620', '#c4183c', '#ffb0a0'], ROSE = ['#4a0618', '#d01c38', '#ff8a94'];
function attackFx(g, anim, t, x, y, dir) {
  const water = anim.startsWith('chw'); if (!(water || anim.startsWith('chl')) || t < 0.05 || t > 0.42) return;
  const u = X.clamp((t - 0.06) / 0.09, 0, 1), f = X.clamp((t - 0.09) / 0.3, 0, 1);
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1); g.globalAlpha = t > 0.3 ? X.clamp((0.42 - t) / 0.12, 0, 1) : 1;
  const sw = (cx, cy, r, a0, a1, th, cols, sy) => { if (t < 0.24) X.smear(g, cx, cy, r, a0 + (a1 - a0) * Math.max(0, f * 2.2 - 0.3), a0 + (a1 - a0) * u, th * (1 - f * 0.7), cols, sy); };
  const petals = (cx, cy, n, sp) => { for (let i = 0; i < n; i++) { const a = -2.2 + i * 4.4 / n, v = sp * (0.5 + (i % 3) * 0.3) * f; X.petal(g, cx + Math.cos(a) * v, cy + Math.sin(a) * v + f * f * 14, a + f * 7 + i, ROSE); } };
  if (anim === 'chl1') { sw(8, -33, 18, -0.9, 0.5, 6, DARK); for (const o of [-4, 0, 4]) X.line(g, o ? '#c4183c' : '#ffe1d0', 8 + f * 20, -33 + o, 24 + f * 12, -33 + o, o ? 1 : 2); X.burst(g, 27, -33, f * 1.6, 9, DARK.slice(1)); petals(24, -33, 5, 18); }
  else if (anim === 'chl2') { sw(2, -34, 26, -2.3, 0.7, 9, DARK); X.burst(g, 28, -34, f * 1.5, 12, DARK.slice(1)); petals(26, -34, 7, 24); }
  else if (anim === 'chl3') { sw(4, -30, 30, 2.0, -1.8, 12, DARK); sw(2, -30, 22, 2.2, -1.4, 5, ['#1a0428', '#7a2ac0', '#d8a8ff']); if (f > 0 && f < 1) for (let i = 0; i < 5; i++) X.line(g, i % 2 ? '#c4183c' : '#7a2ac0', 10 + i * 5, -f * 50, 10 + i * 5, -f * 50 - 10 * (1 - f), 1); X.burst(g, 22, -50, f * 1.3, 15, DARK.slice(1)); petals(20, -48, 12, 34); }
  else {
    const n = +anim.slice(3);
    if (n === 1) { const L = 48 * u * (1 - X.ease((t - 0.2) / 0.16)); for (let i = 0; i < L; i += 2) { const k = i / 48, yy = -34 + Math.sin(i * 0.22 - t * 40) * 6 * k; X.disc(g, SEA[0], 12 + i, yy, 3.4 - k * 1.6); X.disc(g, SEA[1], 12 + i, yy - 0.6, 2.4 - k); X.px(g, SEA[2], 12 + i, yy - 2, 2, 1); } X.disc(g, '#f6ffff', 13 + L, -34, 3 * (1 - f)); X.drops(g, 60, -34, f, 10, 22, SEA); }
    else if (n === 2) { sw(6, -34, 30, -2.5, 0.9, 10, SEA); sw(6, -34, 20, -2.2, 0.5, 5, SEA); X.drops(g, 30, -40, f, 12, 26, SEA); }
    else if (n === 3) { const h = 64 * Math.sin(Math.min(1, t * 3.4) * 2.3); if (h > 2) { for (let j = 0; j < h; j += 2) { const w = 7 - j / h * 3 + Math.sin(j * 0.4 + t * 40) * 1.5; X.px(g, SEA[0], 24 - w - 1, -j, w * 2 + 2, 2); X.px(g, SEA[1], 24 - w + 1, -j, w * 2 - 2, 2); X.px(g, SEA[2], 24 - 2 + Math.sin(j * 0.3 - t * 30) * 3, -j, 2, 2); } for (let i = -2; i <= 2; i++) X.disc(g, '#f6ffff', 24 + i * 4, -h - 2 + Math.abs(i) * 2, 4 - Math.abs(i)); for (let i = -3; i <= 3; i++) X.disc(g, '#bfe3ee', 24 + i * 5, -1, 2.5); } X.drops(g, 24, -h, f, 14, 30, SEA); }
    else if (n === 4) { for (let i = 0; i < 4; i++) { const a0 = t * 26 + i * 1.3, rx = 16 + i * 6, ry = 4 + i; X.ring(g, SEA[0], 0, -8 - i * 12, rx + 1, ry + 1, 2, 0, 0, a0, a0 + 4.4); X.ring(g, SEA[1], 0, -8 - i * 12, rx, ry, 2, 0, 0, a0, a0 + 4.4); X.ring(g, SEA[2], 0, -9 - i * 12, rx - 1, ry, 1, 0, 0, a0 + 2.6, a0 + 4.4); } X.drops(g, 0, -40, f, 14, 40, SEA); }
    else if (n === 5) { if (t < 0.28) X.smear(g, 0, -24, 36, 1.6, 1.6 - 5.4 * X.clamp((t - 0.05) / 0.18, 0, 1), 12, SEA); X.drops(g, 4, -44, f, 18, 44, SEA); }
    else if (n === 6) { const cx = 30 + 46 * u, al = 1 - X.ease((t - 0.24) / 0.14); if (al > 0) { for (let i = 0; i < 26; i += 2) { const k = i / 26, r = 7 * Math.sin(Math.PI * Math.min(0.9, k * 0.8 + 0.15)) * al; X.disc(g, SEA[0], cx - 24 + i, -30, r + 1); X.disc(g, SEA[1], cx - 24 + i, -31, r); X.disc(g, SEA[2], cx - 24 + i, -28, r * 0.45); }
          for (let i = 0; i < 8; i++) { X.px(g, SEA[0], cx - 12 + i, -37 - (8 - i), 2, 8 - i); X.px(g, '#f6ffff', cx - 2 + i * 1.5, -28, 1, 2); X.px(g, '#f6ffff', cx - 2 + i * 1.5, -32, 1, 2); } X.px(g, '#06213f', cx - 3, -35, 3, 2); for (let i = 0; i < 4; i++) X.line(g, SEA[2], cx - 34 - i * 6, -36 + i * 4, cx - 24 - i * 6, -36 + i * 4, 1); } X.drops(g, cx, -30, f, 12, 28, SEA); }
    else { for (let i = 0; i < 4; i++) { const k = X.clamp(u - i * 0.12, 0, 1); X.ring(g, SEA[i % 2], 18 + k * 42 + i * 5, -36, 4 + i * 4, (16 + i * 8) * k, 3, 0, 0, -1.5, 1.5); X.ring(g, SEA[2], 18 + k * 42 + i * 5, -36, 5 + i * 4, (15 + i * 8) * k, 1, 0, 0, -1.2, 1.2); }
      if (t < 0.3) for (let i = 16; i < 20 + u * 62; i += 2) { const w = (9 + Math.sin(i * 0.5 - t * 50) * 2) * (1 - f); X.px(g, SEA[0], i, -36 - w - 1, 2, w * 2 + 2); X.px(g, SEA[1], i, -36 - w + 1, 2, w * 2 - 2); X.px(g, SEA[2], i, -38, 2, 4); }
      X.burst(g, 76, -36, f * 1.4, 18, [SEA[1], SEA[2]]); X.drops(g, 70, -36, f, 24, 46, SEA); }
  }
  g.restore();
}
const mixP = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
export function chloePose(anim, t, o = {}) {
  if (SIGN[anim]) return SIGN[anim];
  if (ATK[anim]) { const [w, hit] = ATK[anim], over = w.map((v, i) => hit[i] + (hit[i] - v) * (i < 4 ? 0.09 : i === 9 ? 0.3 : 0.05)), back = w.map((v, i) => mix(GUARD[i], v, 1.15));
    return t < 0.035 ? mixP(GUARD, w, ease(t / 0.035)) : t < 0.06 ? mixP(w, back, ease((t - 0.035) / 0.025)) : t < 0.09 ? mixP(back, over, ease((t - 0.06) / 0.03)) : t < 0.125 ? mixP(over, hit, ease((t - 0.09) / 0.035)) : t < 0.19 ? hit : mixP(hit, GUARD, ease((t - 0.19) / 0.16)); }
  if (anim === 'walk' || anim === 'run') {
    const run = anim === 'run', p = t * (run ? 14 : 8.5), A = run ? 0.75 : 0.42, leg = (q) => [-Math.sin(q) * A - (run ? 0.12 : 0), Math.max(0, Math.cos(q)) * (run ? 1.5 : 0.75) + 0.06];
    const armS = (q) => [Math.sin(q) * A * (run ? 1.1 : 0.8), run ? -1.45 : -0.25];
    return [...armS(p), ...armS(p + Math.PI), ...leg(p), ...leg(p + Math.PI), run ? 0.16 : 0.03, 0];
  }
  const set = {
    jump: [-2.2, -0.5, 0.6, -0.6, -1.1, 1.7, 0.1, 1.1, 0.08, 0], fall: [-1.5, -0.4, -2.0, -0.3, -0.55, 0.6, 0.35, 0.8, 0.02, 0],
    land: [-0.3, -0.9, 0.4, -0.8, -0.95, 1.7, -0.3, 1.6, 0.2, 0], hurt: [0.7, -0.5, 1.0, -0.4, -0.45, 0.5, 0.2, 0.6, -0.24, 0],
    knockback: [-2.3, -0.3, -1.7, -0.4, -0.9, 0.8, -0.2, 1.0, -0.3, 0], victory: [-2.9, -0.2, 0.2, -0.3, -0.15, 0.1, 0.2, 0.05, -0.05, 0],
  }[anim === 'stunned' ? 'hurt' : anim];
  if (set) return set;
  const r = [...REST]; const br = Math.sin(t * 2.4) * 0.04; r[0] += br; r[2] -= br; r[1] -= br;
  if (o.arm !== undefined) {                          // grijpen, tillen, gooien, gebaar
    const a = o.arm, legs = { chLift: [-0.8, 1.3, 0.25, 0.9], chShoulder: [-0.5, 0.9, 0.3, 0.7], chPull: [-0.9, 1.1, 0.5, 0.8], chThrow: [-0.2, 0.5, 0.8, 0.6], chCine: [-0.4, 0.35, 0.35, 0.3], chReach: [-0.6, 0.5, 0.45, 0.2] }[anim] || [r[4], r[5], r[6], r[7]];
    return [a, anim === 'chCine' ? -0.35 - 0.4 * Math.abs(a) : -0.05, -a * 0.35 + 0.1, -0.9, ...legs, anim === 'chPull' ? -0.14 : anim === 'chThrow' ? 0.24 : 0, 0];
  }
  return r;
}
const HIPX = 25, HIPY = 207, KNEE = 80, SOLE = 111;   // in bronpixels (132×398)
export function drawChloe(g, anim, animT, x, y, dir, o = {}) {
  if (Object.values(P).some((i) => !i?.complete || !i.naturalWidth)) return;
  const q = chloePose(anim, animT, o), air = anim === 'jump' || anim === 'fall' || (o.arm !== undefined && anim !== 'chCine' && anim !== 'chReach');
  // voeten op de grond: zak mee als de knieën buigen
  const foot = (h, k) => KNEE * Math.cos(h) + SOLE * Math.cos(h + k), drop = air ? 0 : KNEE + SOLE - Math.max(foot(q[4], q[5]), foot(q[6], q[7]));
  const turn = (px, py, a) => { g.translate(px, py); g.rotate(a); g.translate(-px, -py); };
  const src = (n) => (o.costume && PB[n]?.complete && PB[n].naturalWidth ? PB[n] : P[n]);
  const limb = (up, low, px, py, a, jx, jy, b) => { g.save(); turn(px, py, a); part(g, src(up)); turn(jx, jy, b); part(g, src(low)); g.restore(); };
  const lunge = ATK[anim] ? (animT < 0.06 ? -2.5 * ease(animT / 0.06) : animT < 0.09 ? mix(-2.5, 4, (animT - 0.06) / 0.03) : 4 * (1 - ease((animT - 0.15) / 0.18))) : 0;
  g.save(); g.translate(x + (o.dx || 0) + lunge * dir, y - q[9] + drop * K); g.scale(dir, 1); if (ATK[anim] && animT > 0.085 && animT < 0.13) { g.translate(0, 0); g.scale(1.05, 0.96); } if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  const sp = clamp((animT - 0.05) / 0.22, 0, 1);
  if (anim === 'chw4' && sp < 1) { const c = Math.cos(sp * Math.PI * 4); g.scale(Math.sign(c || 1) * Math.max(0.3, Math.abs(c)), 1); }
  if (anim === 'chw5' && sp < 1) { g.translate(0, -22); g.rotate(-sp * Math.PI * 2); g.translate(0, 22); }
  if (anim === 'ko') { g.translate(20, -7); g.rotate(-Math.PI / 2); }
  g.scale(K, K); g.translate(-66, -398);
  const red = !o.costume, torso = o.costume && BEACH?.complete && BEACH.naturalWidth ? BEACH : P.torso;
  if (red && anim !== 'ko') cape(g, o.body || {}, anim, animT, o);
  limb('thigh-far', 'shin-far', 89, HIPY, q[6], 89, HIPY + KNEE, q[7]);
  g.save(); turn(91, HIPY, q[8]); limb('uarm-far', 'farm-far', 84, 102, q[2], 82, 157, q[3]); g.restore();
  limb('thigh', 'shin', 94, HIPY, q[4], 94, HIPY + KNEE, q[5]);
  g.save(); turn(91, HIPY, q[8]); part(g, torso); if (red) fur(g); else hat(g, animT, o); limb('uarm', 'farm', 81, 102, q[0], 80, 157, q[1]); g.restore();
  g.restore();
  attackFx(g, anim, animT, x + lunge * dir, y, dir);
}
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
// Cape: 9 schakels die elk vertraagd volgen (overlap). Staat alleen in de tekenlaag, dus netcode merkt er niets van.
function cape(g, body, anim, t, o) {
  const run = Math.min(1, Math.abs(o.vx || 0) / 120), vy = o.vy || 0, hit = ATK[anim] ? Math.max(0, 1 - Math.abs(t - 0.11) / 0.18) : 0;
  const lift = o.air || anim === 'jump' || anim === 'fall' ? clamp(0.7 + vy / 250, 0.3, 1.9) : 0;
  const now = (typeof performance === 'undefined' ? 0 : performance.now()) / 1000, dt = clamp(now - (body.capeT ?? now - 0.016), 0, 0.05); body.capeT = now;
  const c = body.cape || (body.cape = Array(9).fill(0.12));
  let px = 66, py = 104;
  for (let i = 0; i < 9; i++) {
    const u = (i + 1) / 9, want = 0.1 + u * (run * 1.1 + lift + hit * 0.9 + (anim === 'hurt' ? 0.8 : 0)) + Math.sin(now * (3 + run * 9) - i * 0.7) * (0.05 + run * 0.16 + hit * 0.2) * u;
    c[i] += (want - c[i]) * Math.min(1, dt * (18 - i * 1.4));
    const dx = -Math.sin(c[i]) * 29, dy = Math.cos(c[i]) * 29, w = 40 + i * 7;
    for (let k = 0; k < 4; k++) {
      const X = Math.round((px + dx * k / 4) / 9) * 9, Y = Math.round((py + dy * k / 4) / 9) * 9, left = X - w * 0.8;
      box(g, '#3d0510', left - 9, Y, w + 18, 10); box(g, '#b01024', left, Y, w, 10); box(g, '#7a0a1a', left + w * 0.3, Y, 14, 10); box(g, '#e02a3c', left + 5, Y, 9, 10);
      if (i === 8 && k === 3) box(g, '#e8b33c', left, Y, w, 9);
    }
    px += dx; py += dy;
  }
}
function fur(g) {
  for (let i = 0; i < 8; i++) { const x = 45 + i * 8, y = 101 + (i % 2) * 4 + (i > 5 ? 6 : 0); box(g, '#3a2a30', x - 2, y - 2, 13, 22); box(g, '#f6f2ea', x, y, 10, 18); box(g, '#cfc8c4', x, y + 13, 10, 5); if (i % 3 === 1) box(g, '#17121a', x + 3, y + 5, 4, 8); }
  box(g, '#e8b33c', 104, 116, 9, 9);
}
function hat(g, t, o) {                           // grote strohoed met turquoise lint, wappert mee
  const flap = Math.round(Math.sin(t * 5) * 2 + clamp((o.vy || 0) / 40, -8, 8));
  const row = (c, x, y, w, h) => { box(g, '#5a3a18', x - 4, y - 4, w + 8, h + 8); box(g, c, x, y, w, h); };
  row('#e9c46a', 52, -10, 58, 36); box(g, '#f6dc96', 60, -6, 30, 8); box(g, '#1caab2', 52, 17, 58, 10);
  row('#e9c46a', -8, 27 - flap, 70, 13); row('#e9c46a', 50, 27, 68, 13); row('#d9ad52', 110, 27 + flap, 54, 13); box(g, '#f6dc96', 46, 28, 70, 5);
}
// gebaar in de finisher: arm naar achter en dan naar voren
export function chloeCineArm(T) {
  for (const s of [1.6, 2.7, 3.8, 4.9, 6.0]) { const u = T - s, long = s === 6 ? 0.7 : 0.4; if (u >= 0 && u < long + 0.45) return u < long ? mix(0, 1.6, ease(u / long)) : u < long + 0.12 ? mix(1.6, -1.6, (u - long) / 0.12) : mix(-1.6, 0, ease((u - long - 0.12) / 0.33)); }
  return 0;
}
function rock(g, x, y, r, rot) {
  for (const [k, c] of [[1.12, '#17121f'], [1, '#6c6478'], [0.55, '#8f879c']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * 0.785, q = r * k * (i % 3 ? 1 : 0.75); g.lineTo(x + Math.cos(a) * q - (k < 1 ? r * 0.2 : 0), y + Math.sin(a) * q - (k < 1 ? r * 0.2 : 0)); } g.fill(); }
}
export function drawChloeBack(g, C) {           // berg net groter dan Chloe (132 px)
  const rise = ease((C.t - 0.8) / 0.6); if (!rise) return;
  g.save(); g.translate(0, (1 - rise) * 170);
  [6, 5, 5, 4, 3, 2, 1].forEach((n, row) => { for (let i = 0; i < n; i++) rock(g, 66 + (i - (n - 1) / 2) * 25, FLOOR - 12 - row * 22, 17, row + i * 2); });
  g.restore();
}
export function drawChloeOver(g, C) {
  const T = C.t;
  for (let i = 0; i < 4; i++) { const u = (T - (2.0 + i * 1.1) - 0.12) / 0.3; if (u > 0 && u < 1) rock(g, mix(80, 362, u), mix(FLOOR - 90 - i * 12, FLOOR - 60, u) - Math.sin(u * Math.PI) * 30, 20, T * 14); }
  const u = (T - 6.8) / 0.7;
  if (u > 0 && T < 9.9) { const q = Math.min(1, u); rock(g, mix(70, 370, ease(q)), q < 1 ? mix(FLOOR - 150, FLOOR - 55, q * q) - Math.sin(q * Math.PI) * 90 : FLOOR - 55, 68, q * 3); }
  if (T < 7.7) return;
  g.fillStyle = '#b5000f';
  for (let i = 0; i < 34; i++) { const x = (i * 137) % 480, y = (i * 89) % 270, r = (3 + (i * 7) % 15) * Math.min(1, (T - 7.7) * 8); if (x > 110 && x < 370 && y > 60 && y < 220) continue; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (i % 3 === 0) g.fillRect(x - 1.5, y, 3, (T - 7.7) * 18); }
  if (T > 8.1) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000';
    for (const [s, size, y, c] of [['FATALITY', 52, 60, '#ff1f2e'], ['CHLOE WINS', 18, 100, '#fff']]) { g.font = 'bold ' + size + 'px monospace'; g.strokeText(s, 240, y); g.fillStyle = c; g.fillText(s, 240, y); } }
}

// Watergolf: holle halvemaan-golf met omkrullende kam (tekenlaag, leest alleen de sim)
export function drawWaves(g, waves) {
  for (const w of waves) {
    if (w.kind === 'prison') {
      const r = 30 * ease(w.t / 0.3) * (w.t > 1.6 ? 1 + (w.t - 1.6) * 3 : 1) + Math.sin(w.t * 14) * 1.5;
      g.save(); g.globalAlpha = w.t > 1.6 ? Math.max(0, 1 - (w.t - 1.6) / 0.4) : 1; g.translate(w.x, w.y - 22);
      g.fillStyle = 'rgba(30,150,200,0.38)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      for (let i = 0; i < 3; i++) { g.strokeStyle = ['#0d6f86', '#35d0d0', '#eaffff'][i]; g.lineWidth = 3 - i; g.beginPath(); g.ellipse(0, 0, r - i * 3, r * (0.35 + i * 0.3), w.t * (3 + i), 0, 5); g.stroke(); }
      g.fillStyle = '#eaffff'; for (let i = 0; i < 7; i++) g.fillRect(Math.sin(i * 2.1 + w.t * 4) * r * 0.7, r * 0.8 - ((w.t * 40 + i * 11) % (r * 1.6 + 1)), 3, 3);
      g.restore(); continue;
    }
    const up = ease(w.t / 0.35) * (1 - ease((w.t - 2.7) / 0.5)), wob = Math.sin(w.t * 11) * 2;
    if (up <= 0) continue;
    g.save(); g.translate(Math.round(w.x), Math.round(w.y)); g.scale(w.dir, up); g.globalAlpha = 0.9;
    const body = (fill, k) => { g.fillStyle = fill; g.beginPath(); g.moveTo(-48 * k, 0);
      g.bezierCurveTo(-30 * k, -8, -22 * k, -52 * k + wob, 4, -54 * k + wob);
      g.bezierCurveTo(22 * k, -56 * k, 34 * k, -42 * k, 28 * k, -28 * k);
      g.bezierCurveTo(22 * k, -42 * k, 2, -44 * k, 0, -28 * k);
      g.bezierCurveTo(-2, -12, 10 * k, -4, 30 * k, 0); g.closePath(); g.fill(); };
    body('#0b5c8c', 1); body('#1596c2', 0.88); body('#45cfe0', 0.7);
    g.strokeStyle = '#eaffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-26, -24);
    g.bezierCurveTo(-16, -52 + wob, 14, -62, 29, -30); g.stroke();
    for (let i = 0; i < 9; i++) { const u = (w.t * 2 + i / 9) % 1; box(g, '#ffffff', 26 + u * 14 - (i % 3) * 3, -34 + u * u * 34 - (i % 2) * 6, 3, 3); box(g, '#dffcff', -44 + i * 9 + u * 6, -3 - (i % 3), 4, 3); }
    g.restore();
  }
}

// Tsunami van opzij (pixel art): eerst trekt het water weg, dan rijst de muur van links, krult over en sleurt de tegenstander mee.
export function drawOcean(g, C, front) {
  const T = C.t; if (T < 3.6) { if (front && T > 1.2) { const s = C.att.pose.big || 1, hy = FLOOR - (T < 2 ? 27 : T < 2.8 ? 46 : 33) * s, hx = C.att.x + (T < 2.8 && T >= 2 ? 6 : 17) * s;
    for (let i = 0; i < 3; i++) { const r = (7 + i * 8) * X.ease((T - 1.2) / 0.6); X.ring(g, ['#f6ffff', '#4cc6e2', '#1d8fc4'][i], hx, hy, r, r, 3, 0, 0, T * (7 - i * 2), T * (7 - i * 2) + 4.4); }
    for (let i = 0; i < 18; i++) { const a = i * 0.4 + T * 5, r = 48 - ((T * 40 + i * 9) % 42); X.px(g, i % 3 ? '#a5ecf4' : '#f6ffff', hx + Math.cos(a) * r, hy + Math.sin(a) * r, 3, 3); } } return; }
  if (front !== (T >= 6.25)) return;
  const u = clamp((T - 3.9) / 2.5, 0, 1), after = T - 6.4, carry = clamp(after / 2.2, 0, 1), gone = ease((T - 8.5) / 0.8);
  const nose = after < 0 ? mix(-70, C.tgt.x - 8, Math.pow(u, 1.7)) : C.tgt.x - 8 + Math.min(1, after / 0.35) * 46 + gone * 120;
  const h = (after < 0 ? mix(20, 236, ease(u)) : mix(236, 210, carry)) * (1 - gone * 0.8);
  g.save();
  // wegtrekkend water: de zee wordt eerst naar de golf toe gezogen
  if (!front) { g.globalAlpha = 1 - ease((T - 5.4) / 0.8); for (let i = 0; i < 22; i++) { const x = 500 - ((T * (90 + (i % 4) * 30) + i * 97) % 560), y = FLOOR + 2 + (i * 13) % 30; X.px(g, i % 3 ? '#4cc6e2' : '#f6ffff', x, y, 14 + (i % 3) * 8, 2); } }
  g.globalAlpha = front ? (after < 0 ? 0.92 : 0.86) * (1 - gone) : 1;
  if (u > 0) {
    if (!front && u > 0.35) { g.save(); g.globalAlpha = 0.75; X.wave(g, nose - 70, FLOOR + 6, h * 0.62, T + 3); g.restore(); }   // tweede, verre golf voor diepte
    X.wave(g, nose, FLOOR + 40, h + 24, T, clamp(after / 0.55, 0, 1) * 0.8);
  }
  // klap: schuimkolom en spetters rond de tegenstander
  if (front && after >= 0 && after < 1.4) { const k = after / 1.4; for (let i = 0; i < 14; i++) { const r = (16 - k * 12) * (0.5 + (i % 4) / 6); X.disc(g, '#bfe3ee', C.tgt.x + Math.sin(i * 2.4) * (20 + k * 70), FLOOR - (i * 17) % 190 * Math.min(1, k * 3) + k * k * 90, r); X.disc(g, '#f6ffff', C.tgt.x + Math.sin(i * 2.4) * (20 + k * 70) - 2, FLOOR - (i * 17) % 190 * Math.min(1, k * 3) + k * k * 90 - 2, r * 0.6); }
    X.drops(g, C.tgt.x, FLOOR - 60, Math.min(0.99, k), 60, 230, ['#0a3763', '#a5ecf4', '#f6ffff']); }
  // water vult de arena en zakt daarna weg
  if (front && after > 0) { g.globalAlpha = 0.8 * (1 - gone); const lvl = FLOOR + 30 - 46 * ease(after / 0.6) + gone * 40;
    for (let x = -20; x < 500; x += 4) { const y = lvl + Math.round(Math.sin(x * 0.07 + T * 8) * 3); X.px(g, '#11619a', x, y, 4, 300 - y); X.px(g, '#1d8fc4', x, y, 4, 9); X.px(g, '#f6ffff', x, y - 2, 4, 3); if (x % 28 === 0) X.disc(g, '#f6ffff', x + Math.sin(T * 5 + x) * 6, y, 5); } }
  g.restore();
}
