// BRAM · beach variant (costume 1). J = 6-hit beach combo with the swim ring, K = Surf Tsunami, O = Shark Fatality (150%+).
// The body parts are cut from the supplied side view (bbeach-*.png), the wave and splash from the supplied water art.
// The normal Bram (costume 0) lives in taiga-fighter-bram.js and shares nothing with this file but the roster slot.
// Simulation (beachMethods) is deterministic and never reads anything from the drawing side.
import { ARENA } from './taiga-fighter-config.js';
import * as X from './taiga-fighter-pix.js';
import { sitPose, snapshot } from './taiga-fighter-sally.js';
import { beachCineMethods } from './taiga-fighter-bram-beach-fin.js';

const { clamp, mix, ease } = X;
export const SEA = ['#0b4f9e', '#19a6f2', '#bff1ff'];
const img = (n) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = './assets/taiga/bbeach-' + n + '.png'; return i; };
const ART = {};
for (const n of ['body', 'torso', 'uarm', 'farm', 'thigh', 'shin', 'uarm-far', 'farm-far', 'thigh-far', 'shin-far', 'ring', 'wave', 'splash', 'shark']) ART[n] = img(n);
export const beachArt = ART;
const ok = (i) => i && i.complete && i.naturalWidth > 0;

/* ================================================================= moves (J) */
const mv = (n, dmg, kb, ang, lift, x, y, w, h, extra = {}) => ({ anim: 'bb' + n, t: [0.08, 0.08, 0.15], hit: { x, y, w, h }, dmg, kb, ang, lift, sfx: 'punch', lunge: 46, slide: true, chainWindow: 0.55, fxp: 0, ...extra });
export const BEACH_MOVES = {
  brb1: mv(1, 3, 12, 8, 0, -2, -40, 34, 20),                                    // straight punch
  brb2: mv(2, 4, 14, 80, 70, -6, -56, 34, 46, { sfx: 'punchHeavy' }),           // rising uppercut
  brb3: mv(3, 4, 14, 10, 0, -2, -42, 42, 26, { sfx: 'punchHeavy' }),            // swim ring thrust
  brb4: mv(4, 5, 16, 45, 60, -8, -58, 46, 48, { sfx: 'punchHeavy' }),           // overhead ring swing
  brb5: mv(5, 4, 14, 70, 90, -2, -20, 46, 20, { sfx: 'kickHeavy' }),            // low sweep kick
  brb6: mv(6, 7, 150, 45, 170, -4, -46, 44, 46, { t: [0.13, 0.1, 0.28], lunge: 56, sfx: 'kickHeavy' }),   // water slam
};
export const BEACH = { surf: { cd: 6, hop: 0.24, ride: 0.52, rise: 0.82, crash: 1.28, end: 1.56, dmg: 16 } };

/* ================================================================= simulation */
const splashFx = (fx, x, y, dir, size = 1, life = 0.34) => fx.bbeach.push({ x, y, t: 0, life, dir, size });

export const beachMethods = {
  ...beachCineMethods,
  beachActions(f) {
    const I = f.in, a = f.act, free = !a;
    delete I.buf.sk1; delete I.buf.sk2;                                        // the beach variant has J, K and O only
    if (I.buf.fin && free) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    if (I.buf.kick && free && f.grounded && !(f.cd.bbK > 0)) { delete I.buf.kick; this.beachSummonWave(f); return; }
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    f.bbStep = this.time - (f.bbLast ?? -9) < 0.9 ? ((f.bbStep || 0) + 1) % 6 : 0; f.bbLast = this.time;
    this.startMove(f, 'brb' + (f.bbStep + 1));
  },

  beachSummonWave(f) {
    const p = f.plat || ARENA.platforms[0];
    f.cd.bbK = BEACH.surf.cd; f.vx = 0;
    f.act = { type: 'bram', kind: 'surf', anim: 'bbSurf', t: 0, y0: f.y, plat: p, hold: true, hit: new Set() };
    this.bwaves = this.bwaves.filter((w) => w.owner !== f);
    this.bwaves.push({ owner: f, act: f.act, x: f.x, y: f.y, dir: f.dir, t: 0, fade: 0 });
    splashFx(this.fx, f.x, f.y - 8, f.dir, 0.55);
    this.emit('sfx', 'bbSplash');
  },

  beachSurf(f, a, dt) {
    const S = BEACH.surf, T = (a.t += dt), p = a.plat, fx = this.fx, at = (s) => T >= s && T - dt < s;
    const speed = T < S.hop ? 30 : T < S.ride ? 150 : T < S.rise ? 190 : T < S.crash ? 150 : 50;
    f.x = clamp(f.x + f.dir * speed * dt, p.x1 + 5, p.x2 - 5);
    const h = T < S.hop ? Math.sin(Math.PI * T / S.hop) * 9 + 3 * (T / S.hop) : T < S.ride ? 3 : T < S.rise ? mix(3, 62, ease((T - S.ride) / (S.rise - S.ride)))
      : T < S.crash ? 62 + Math.sin((T - S.rise) * 14) * 2 - 8 * ease((T - S.rise) / (S.crash - S.rise)) : mix(54, 0, ease((T - S.crash) / (S.end - S.crash)));
    f.y = a.y0 - h; f.vx = 0; f.vy = 0; f.grounded = false; f.plat = null;
    if (at(S.ride)) this.emit('sfx', 'bbWave');
    if (at(S.rise)) { this.emit('sfx', 'bbBig'); fx.shake = Math.max(fx.shake, 4); }
    if (Math.random() < 0.8) fx.parts.push({ x: f.x - f.dir * (6 + Math.random() * 22), y: a.y0 - 3 - Math.random() * (h + 8), vx: -f.dir * (20 + Math.random() * 60), vy: -30 - Math.random() * 80, life: 0.45, max: 0.45, color: SEA[1 + Math.floor(Math.random() * 2)], size: 1.6, grav: 320 });
    if (T > S.ride * 0.7 && T < S.crash) {                                     // the wave front hits
      const reach = T < S.rise ? 34 : 54, x0 = f.dir > 0 ? f.x - 12 : f.x - reach, x1 = x0 + reach + 12, top = a.y0 - (T < S.ride ? 24 : 100);
      for (const v of this.fighters) {
        if (v === f || !v.alive || v.held || v.sallyVoid || v.invuln > 0 || a.hit.has(v)) continue;
        const b = v.hurtbox();
        if (b.x < x1 && b.x + b.w > x0 && b.y < a.y0 + 2 && b.y + b.h > top) {
          a.hit.add(v);
          const hy = b.y + b.h / 2;
          this.applyHit(f, v, { dmg: S.dmg * (f.diff.dmg || 1), kb: 230, ang: 55, lift: 260, dir: f.dir, sfx: 'punchHeavy', fxp: 0 }, v.x, hy);
          v.bbDown = !v.koing; v.hitstun = Math.max(v.hitstun, 0.45);
          splashFx(fx, v.x + f.dir * 5, hy, f.dir, 0.95, 0.42); fx.burst(v.x, hy, SEA[2], 24, 210, 0.5, 2, 360); fx.shake = 8; this.freeze = Math.max(this.freeze, 0.13); this.emit('sfx', 'bbSplash');
        }
      }
    }
    if (at(S.crash)) { const cx = f.x + f.dir * 36; splashFx(fx, cx, a.y0 - 22, f.dir, 1.5, 0.45); fx.burst(cx, a.y0 - 8, SEA[2], 34, 230, 0.6, 2, 380); fx.shake = Math.max(fx.shake, 7); this.emit('sfx', 'bbSplash'); }
    if (T >= S.end) { f.act = null; f.y = a.y0; f.grounded = true; f.plat = p; }
  },

  /** called once per step: waves dissolve after their owner stops surfing; knocked down victims land on their backside */
  updateBeach(dt) {
    for (const w of this.bwaves) {
      const mine = w.owner.alive && w.owner.act === w.act;
      if (mine) { w.t = w.act.t; w.x = w.owner.x; }
      else { w.fade += dt; w.x += w.dir * 90 * dt * Math.max(0, 1 - w.fade * 2.4); }
    }
    this.bwaves = this.bwaves.filter((w) => w.fade < 0.4);
    for (const f of this.fighters) {
      if (f.bbSit > 0) { f.bbSit -= dt; if (!f.alive || f.hitstun > 0 || f.held) f.bbSit = 0; }
      if (f.bbDown && f.alive && f.grounded && f.hitstun <= 0.3) {
        f.bbDown = false; f.bbSit = 0.9; f.stun = 0.9; f.stunKind = 'slam'; f.hitstun = 0; f.vx = 0;
        splashFx(this.fx, f.x, f.y - 6, f.dir, 0.6); this.fx.burst(f.x, f.y - 2, SEA[2], 14, 110, 0.45, 2, 320); this.emit('sfx', 'bbSplash');
      }
    }
  },

  beachHit(f, m, v, hx, hy) {
    const last = m.anim === 'bb6';
    splashFx(this.fx, hx + f.dir * 7, hy, f.dir, last ? 0.68 : m.anim === 'bb4' ? 0.46 : 0.34, last ? 0.36 : 0.24);
    this.fx.burst(v.x, hy, SEA[1], last ? 18 : 7, last ? 210 : 130, 0.38, 2, 380); this.fx.burst(v.x, hy, SEA[2], last ? 12 : 4, 110, 0.35, 2, 260);
    if (last) { v.bbDown = !v.koing; v.hitstun = Math.max(v.hitstun, 0.4); this.fx.shake = 8; this.freeze = Math.max(this.freeze, 0.14); }
    else this.freeze = Math.max(this.freeze, 0.05);
    this.emit('sfx', 'bbSplash');
  },
};

/* ================================================================= drawing: the rig */
// measures are pixels of the supplied side view; 1400 px = 44 game px
const S = 44 / 1400;
const META = {
  body: [-125, -1398, 469, 1403], torso: [-87, -708, 237, 791], uarm: [-53, -53, 111, 268], farm: [-40, -15, 119, 264],
  thigh: [-87, -42, 164, 371], shin: [-92, -45, 200, 435],
};
const cache = new Map();
/** downscale a part once per on-screen size, so thin lines survive (hard edges stay hard) */
function scaled(g, name, w, h) {
  const src = ART[name]; if (!g.getTransform) return src;
  const m = g.getTransform(), k = Math.hypot(m.a, m.b);
  const tw = Math.max(2, Math.min(src.naturalWidth, Math.round(w * k))), th = Math.max(2, Math.min(src.naturalHeight, Math.round(h * k)));
  if (tw >= src.naturalWidth) return src;
  const key = name + tw + 'x' + th; let c = cache.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = tw; c.height = th;
    const q = c.getContext('2d'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, tw, th);
    const d = q.getImageData(0, 0, tw, th), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0; q.putImageData(d, 0, 0);
    if (cache.size > 200) cache.clear();
    cache.set(key, c);
  }
  return c;
}
const part = (g, name) => { const [x, y, w, h] = META[name.replace('-far', '')]; g.drawImage(scaled(g, name, w, h), x, y, w, h); };
const ringAt = (g, x, y, rot = 0, sx = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, 1); g.drawImage(scaled(g, 'ring', 356, 388), -178, -194, 356, 388); g.restore(); };

const L = { ua: 205, fa: 214, th: 296, sh: 277, sole: 100 };
const O = { ua: 0.035, fa: -0.158, th: 0.091, sh: 0.119 };                      // bone angles in the source drawing
// pose: [arm, elbow, farArm, farElbow, thigh, knee, farThigh, farKnee, lean, lift]   (0 = hanging down, negative = forward)
const REST = [0.05, -0.2, -0.1, -0.25, 0.09, 0.03, -0.12, 0.12, 0, 0];
const ATK = {                                                                   // [wind-up, strike]
  bb1: [[0.5, -2.0, 0.3, -0.9, -0.2, 0.35, 0.3, 0.3, -0.08, 0], [-1.55, -0.02, 0.75, -0.9, -0.62, 0.62, 0.55, 0.12, 0.2, 0]],
  bb2: [[0.7, -1.6, 0.4, -0.7, -0.75, 1.3, 0.35, 0.95, 0.3, 0], [-2.85, -0.12, 0.8, -0.8, -0.5, 0.45, 0.55, 0.15, -0.12, 5]],
  bb3: [[0.95, -1.9, 0.3, -0.8, -0.25, 0.4, 0.3, 0.3, -0.15, 0], [-1.45, -0.12, 0.8, -0.9, -0.72, 0.75, 0.6, 0.1, 0.24, 0]],
  bb4: [[-3.35, -0.45, -3.4, -0.35, -0.3, 0.45, 0.4, 0.25, -0.28, 2], [-2.45, -0.4, -2.65, -0.4, -0.65, 0.75, 0.55, 0.2, 0.26, 0]],
  bb5: [[-0.4, -1.5, 0.6, -0.5, -0.7, 1.7, 0.2, 1.2, 0.2, 0], [-0.75, -1.3, 0.85, -0.35, -1.42, 0.06, -0.55, 2.15, 0.12, 0]],
  bb6: [[-0.9, -1.1, 0.5, -0.8, -0.8, 1.25, 0.35, 0.9, 0.3, 0], [-0.1, -1.05, 0.05, -0.55, -0.3, 0.18, 0.3, 0.06, 0.06, 0]],      // stands up tall while the water throws the opponent down
  bbPunch: [[0.7, -2.1, 0.3, -0.9, -0.3, 0.4, 0.35, 0.3, -0.15, 0], [-1.55, -0.02, 0.75, -0.9, -0.62, 0.62, 0.55, 0.12, 0.2, 0]],
};
const HOLD = {                                                                  // single poses
  bbSurf: [-1.45, -0.35, 1.35, -0.3, -1.0, 1.55, 0.3, 1.25, 0.3, 0],
  bbHop: [-2.3, -0.3, 0.9, -0.5, -1.2, 1.9, -0.4, 1.6, 0.15, 0],
  bbGrab: [-1.15, -0.12, 0.45, -0.5, -0.4, 0.4, 0.4, 0.15, 0.08, 0],
  bbLift: [-2.15, -0.15, 0.4, -0.5, -0.3, 0.3, 0.35, 0.15, -0.08, 0],
  bbTight: [-2.15, -0.3, 0.35, -0.7, -0.4, 0.45, 0.4, 0.25, -0.12, 0],
  bbBack: [-3.85, -0.4, -0.9, -0.6, -0.35, 0.55, 0.45, 0.25, -0.3, 0],
  bbThrow: [-1.75, -0.02, 0.9, -0.5, -0.75, 0.75, 0.55, 0.15, 0.3, 0],
  victory: [-2.75, -0.35, -0.1, -0.25, -0.2, 0.15, 0.2, 0.05, -0.05, 0],
};
const mixP = (p, q, u) => p.map((v, i) => mix(v, q[i], ease(u)));
export function beachPose(anim, t) {
  const a = ATK[anim];
  if (a) {
    const [w, s] = a, heavy = anim === 'bb6', t0 = heavy ? 0.11 : 0.055, t1 = heavy ? 0.14 : 0.085, hold = heavy ? 0.3 : 0.19;
    const over = s.map((v, i) => v + (v - w[i]) * (i < 4 ? 0.07 : 0.02));
    return t < t0 ? mixP(REST, w, t / t0) : t < t1 ? mixP(w, over, (t - t0) / (t1 - t0)) : t < hold ? mixP(over, s, (t - t1) / 0.04) : mixP(s, REST, (t - hold) / 0.13);
  }
  if (HOLD[anim]) return mixP(REST, HOLD[anim], clamp(t / 0.12, 0, 1));
  if (anim === 'walk' || anim === 'run') {
    const w = anim === 'run' ? 13 : 9, k = anim === 'run' ? 1 : 0.6, s = Math.sin(t * w), c = Math.cos(t * w);
    return [0.75 * k * s, -0.35 - 0.6 * k, -0.6 * k * s, -0.4 - 0.4 * k, -0.65 * k * s, Math.max(0, c) * 1.1 * k + 0.05, 0.65 * k * s, Math.max(0, -c) * 1.1 * k + 0.05, anim === 'run' ? 0.14 : 0.03, 0];
  }
  if (anim === 'jump') return [-1.9, -0.5, -0.9, -0.6, -1.0, 1.5, 0.25, 0.9, 0.06, 0];
  if (anim === 'fall') return [-2.3, -0.4, -1.5, -0.4, -0.55, 0.7, 0.3, 0.45, -0.04, 0];
  if (anim === 'land') return [-0.5, -0.8, -0.4, -0.8, -0.9, 1.7, 0.45, 1.3, 0.35, 0];
  if (anim === 'hurt') return [-0.9, -0.9, 0.8, -0.6, -0.45, 0.55, 0.2, 0.35, -0.3, 0];
  if (anim === 'knockback') return [-1.9, -0.4, -2.4, -0.4, -1.1, 0.8, -0.5, 1.1, -0.55, 0];
  if (anim === 'stunned') return [0.15 + Math.sin(t * 5) * 0.15, -0.2, -0.1, -0.2, -0.15, 0.4, 0.2, 0.35, 0.12 + Math.sin(t * 4) * 0.08, 0];
  if (anim === 'ko') return [-2.6, -0.3, 0.3, -0.3, -0.2, 0.3, 0.2, 0.2, 0, 0];
  return REST;
}
/** where the near hand is, in game px from the feet (facing right); used to hold the finisher victim by the neck */
export function handPoint(anim, t) {
  const q = beachPose(anim, t), [a, ae, , , th, k, tf, kf, lean] = q;
  const reach = (u, kn) => down(u, L.th)[1] + down(u + kn, L.sh)[1] + L.sole;
  const r = rot([-62, -388], lean), sx = -3 + r[0], sy = -Math.max(reach(th, k), reach(tf, kf)) + r[1];
  const e = down(a + lean, L.ua), h = down(a + lean + ae, L.fa - 10);
  return [(sx + e[0] + h[0]) * S, (sy + e[1] + h[1]) * S - q[9]];
}
const ringMode = (anim) => anim === 'bb1' || anim === 'bb2' || anim === 'bbSurf' || anim === 'bbHop' || anim === 'ko' || anim === 'knockback' ? 'none' : anim === 'bb3' ? 'near' : anim === 'bb4' ? 'both' : 'far';

const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const down = (a, len) => [-Math.sin(a) * len, Math.cos(a) * len];

/** draws the rig with the feet at (0,0), facing right, in source pixels. Returns the two hand points. */
function rig(g, q, mode, air) {
  const [a, ae, b, be, t, k, tf, kf, lean] = q;
  const reach = (th, kn) => down(th, L.th)[1] + down(th + kn, L.sh)[1] + L.sole;
  const hipY = air ? -680 : -Math.max(reach(t, k), reach(tf, kf)), HIP = [-3, hipY];
  const at = (dx, dy) => { const r = rot([dx, dy], lean); return [HIP[0] + r[0], HIP[1] + r[1]]; };
  const SH = at(-62, -388), SHF = at(-30, -384);
  const arm = (p, up, fore, suffix) => {
    g.save(); g.translate(p[0], p[1]); g.rotate(up - O.ua); part(g, 'uarm' + suffix); g.restore();
    const e = down(up, L.ua), E = [p[0] + e[0], p[1] + e[1]];
    g.save(); g.translate(E[0], E[1]); g.rotate(up + fore - O.fa); part(g, 'farm' + suffix); g.restore();
    const h = down(up + fore, L.fa - 10); return [E[0] + h[0], E[1] + h[1]];
  };
  const leg = (dx, th, kn, suffix) => {
    const p = [HIP[0] + dx, HIP[1] + 10], e = down(th, L.th), K = [p[0] + e[0], p[1] + e[1]];
    g.save(); g.translate(K[0], K[1]); g.rotate(th + kn - O.sh); part(g, 'shin' + suffix); g.restore();
    g.save(); g.translate(p[0], p[1]); g.rotate(th - O.th); part(g, 'thigh' + suffix); g.restore();
  };
  const handF = arm(SHF, b + lean, be, '-far');
  if (mode === 'far') ringAt(g, handF[0] + 62, handF[1] + 146, b * 0.25 + lean * 0.5);
  leg(34, tf, kf, '-far'); leg(-14, t, k, '');
  g.save(); g.translate(HIP[0], HIP[1]); g.rotate(lean); part(g, 'torso'); g.restore();
  const hand = arm(SH, a + lean, ae, '');
  if (mode === 'near') { ringAt(g, hand[0] + 16, hand[1] + 8, -0.25, 0.86); }
  if (mode === 'both') { const m = [(hand[0] + handF[0]) / 2, (hand[1] + handF[1]) / 2]; ringAt(g, m[0], m[1] - 10, Math.atan2(hand[1] + 390, hand[0]) + Math.PI / 2, 1.05); const fr = down(a + lean + ae - O.fa, 0); g.save(); g.translate(hand[0] - down(a + lean + ae, L.fa - 10)[0] + fr[0], hand[1] - down(a + lean + ae, L.fa - 10)[1]); g.rotate(a + lean + ae - O.fa); part(g, 'farm'); g.restore(); }
  return { hand, handF };
}

/* water swooshes that travel with the fist / ring / foot (the impact splash itself comes from the supplied art) */
function swoosh(g, anim, t) {
  const n = +anim.slice(2); if (!(n >= 1 && n <= 6)) return;
  const s = n === 6 ? 0.11 : 0.05; if (t < s || t > s + 0.2) return;
  const u = clamp((t - s) / 0.06, 0, 1), f = clamp((t - s - 0.05) / 0.15, 0, 1);
  const arc = (cx, cy, r, a0, a1, th, sy) => { X.smear(g, cx, cy, r, a0 + (a1 - a0) * f * 0.8, a0 + (a1 - a0) * u, th * (1 - f * 0.7), SEA, sy); };
  const streak = (x0, y, len) => { for (const o of [-4, 0, 4]) X.line(g, SEA[o ? 1 : 2], x0 + f * 18 + Math.abs(o), y + o, x0 + len * u, y + o, o ? 1 : 2); };
  if (n === 1) streak(2, -34, 30);
  else if (n === 2) arc(0, -32, 27, 1.5, -1.75, 10);
  else if (n === 3) { streak(-4, -33, 32); arc(16, -32, 17, -2.3, 1.9, 6); }
  else if (n === 4) arc(0, -36, 30, -3.3, 0.5, 12);
  else if (n === 5) arc(2, -12, 36, 2.8, -0.35, 9, 0.38);
  if (f < 1) X.drops(g, n === 5 ? 30 : 24, n === 5 ? -8 : n === 2 ? -46 : -30, f, 9, 26, SEA);
  if (n === 6 && t > 0.14) {                                                   // geyser where the slam lands
    const h = 46 * ease((t - 0.14) / 0.08) * (1 - f);
    for (let j = 0; j < h; j += 2) { const w = 8 * (1 - j / 52) + 1; X.px(g, SEA[1], 22 - w + Math.sin(j * 0.4 + t * 40) * 2, -2 - j, w * 2, 2); X.px(g, SEA[2], 21 + Math.cos(j * 0.3 + t * 32) * 3, -2 - j, 3, 2); }
  }
}

function board(g, tilt, y) {                                                   // blue surfboard with white stripes
  g.save(); g.translate(0, y); g.rotate(tilt);
  for (let i = -26; i <= 27; i++) { const k = (i + 26) / 53, w = Math.max(1, 6.2 * Math.sin(Math.PI * (0.06 + k * 0.9))), lift = i > 16 ? -(i - 16) * (i - 16) / 34 : 0; X.px(g, '#08306b', i, -w / 2 - 1 + lift, 1, w + 2); X.px(g, '#1b7fe0', i, -w / 2 + lift, 1, w); if (w > 2) X.px(g, '#f4fbff', i, -0.5 + lift, 1, 1.4); X.px(g, '#7fd4ff', i, -w / 2 + lift, 1, 1); }
  g.restore();
}

export function drawBeach(g, anim, animT, x, y, dir, o = {}) {
  if (!ok(ART.torso) || !ok(ART.body) || !ok(ART.ring)) return;
  g.save(); g.translate(x + (o.dx || 0), y); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  const smooth = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  if (anim === 'idle' || anim === 'bbIdle') {                                   // the supplied drawing itself, with a light breath
    const breathe = 1 + Math.sin(animT * 3) * 0.006, [bx, by, bw, bh] = META.body;
    g.scale(S, S * breathe); g.drawImage(scaled(g, 'body', bw, bh), bx, by, bw, bh);
  } else {
    const air = anim === 'jump' || anim === 'fall' || anim === 'bbSurf' || anim === 'bbHop';
    let name = anim;
    if (anim === 'bbSurf' && animT < 0.24) name = 'bbHop';
    const q = beachPose(name, animT);
    const lunge = ATK[anim] ? (animT < 0.05 ? -2.5 * ease(animT / 0.05) : animT < 0.09 ? mix(-2.5, 4, (animT - 0.05) / 0.04) : 4 * (1 - ease((animT - 0.2) / 0.12))) : 0;
    g.translate(lunge, -(q[9] || 0));
    if (anim === 'ko') { g.translate(20, -7); g.rotate(-Math.PI / 2); }
    if (anim === 'bbSurf') {
      const tilt = animT < 0.52 ? -0.04 : animT < 0.82 ? -0.3 * ease((animT - 0.52) / 0.15) : animT < 1.28 ? -0.12 + Math.sin(animT * 13) * 0.05 : 0.12;
      board(g, tilt, -1); g.rotate(tilt * 0.6); g.translate(0, -3 + Math.sin(animT * 22) * 0.6);
    }
    if (air && anim === 'bbSurf') { const reach = (th, kn) => down(th, L.th)[1] + down(th + kn, L.sh)[1] + L.sole; g.scale(S, S); g.translate(0, 680 - Math.max(reach(q[4], q[5]), reach(q[6], q[7]))); rig(g, q, 'none', true); }
    else { g.save(); g.scale(S, S); rig(g, q, ringMode(anim), anim === 'jump' || anim === 'fall'); g.restore(); if (!o.ghost && ATK[anim] && anim !== 'bbPunch') swoosh(g, anim, animT); }
  }
  g.imageSmoothingEnabled = smooth; g.restore();
}

/* ================================================================= drawing: tsunami and splashes */
const WCW = 462, WCH = 213;
export function waveFrame(g, frame, x, floor, w, dir, sliceFrom = 0, alpha = 1) {
  if (!ok(ART.wave)) return;
  const h = w * WCH / WCW, sx = (frame % 4) * WCW, sy = Math.floor(frame / 4) * WCH;
  g.save(); g.translate(x, floor); g.scale(dir, 1); g.globalAlpha *= alpha; g.imageSmoothingEnabled = false;
  g.drawImage(ART.wave, sx, sy + WCH * sliceFrom, WCW, WCH * (1 - sliceFrom), -w * 0.55, -h * 0.93 + h * sliceFrom, w, h * (1 - sliceFrom));
  g.restore();
}
/** layer 'back' behind the fighters, 'front' = the foam that rolls in front of the surfer */
export function drawBeachWaves(g, game, front, time) {
  const S2 = BEACH.surf;
  for (const w of game.bwaves || []) {
    const T = w.t, floor = w.act.y0;
    const size = T < S2.hop ? mix(20, 48, T / S2.hop) : T < S2.ride ? mix(48, 74, (T - S2.hop) / (S2.ride - S2.hop)) : T < S2.rise ? mix(74, 146, ease((T - S2.ride) / (S2.rise - S2.ride)))
      : T < S2.crash ? mix(146, 172, ease((T - S2.rise) / 0.2)) : mix(172, 140, (T - S2.crash) / (S2.end - S2.crash));
    const tall = T < S2.ride ? 1 : T < S2.rise ? mix(1, 1.5, ease((T - S2.ride) / (S2.rise - S2.ride))) : T < S2.crash ? 1.5 : mix(1.5, 1.05, clamp((T - S2.crash) / 0.2, 0, 1));
    const curl = T < S2.crash - 0.12 ? 0 : 0.2 * ease(clamp((T - S2.crash + 0.12) / 0.24, 0, 1));      // the lip throws forward and slams down
    const dying = w.fade > 0 || T > S2.crash + 0.08;
    const frame = dying ? 8 + Math.min(3, Math.floor((w.fade > 0 ? w.fade / 0.1 : (T - S2.crash - 0.08) / 0.05))) : Math.floor(time * 14) % 8;
    g.save(); g.translate(w.x, floor); g.rotate(w.dir * curl); g.scale(1, tall); g.translate(-w.x, -floor);
    if (!front) {
      waveFrame(g, (frame < 8 ? (frame + 3) % 8 : frame), w.x - w.dir * size * 0.16, floor - 2, size * 0.92, w.dir, 0, 0.65);   // swell behind
      waveFrame(g, frame, w.x + w.dir * size * 0.02, floor + 2, size, w.dir);
    } else waveFrame(g, frame < 8 ? (frame + 5) % 8 : frame, w.x + w.dir * size * 0.06 + Math.sin(time * 18) * 2, floor + 3, size * 1.04, w.dir, 0.6);
    g.restore();
    if (front && w.fade === 0) {
      for (let i = 0; i < 9; i++) { const u = (time * 2.2 + i / 9) % 1; X.px(g, i % 2 ? SEA[2] : '#ffffff', w.x + w.dir * (size * 0.3 - u * size * 0.7), floor - 4 - Math.sin(u * Math.PI) * size * (0.25 + (i % 3) * 0.08), 2, 2); }
      for (let i = 0; i < 3; i++) X.line(g, SEA[2], w.x - w.dir * (size * 0.5 + i * 7), floor - 8 - i * 9, w.x - w.dir * (size * 0.3 + i * 5), floor - 8 - i * 9, 1);
    }
  }
}

const PCW = 240, PCH = 127, PCX = 158, PCY = 66;
export function splashFrame(g, i, x, y, dir, size) {
  if (!ok(ART.splash)) return;
  const k = size * 0.34;                                                        // game px per sheet px
  g.save(); g.translate(x, y); g.scale(dir, 1); g.imageSmoothingEnabled = false;
  g.drawImage(ART.splash, clamp(i, 0, 5) * PCW, 0, PCW, PCH, -PCX * k, -PCY * k, PCW * k, PCH * k);
  g.restore();
}
const STEPS = [0, 0.09, 0.2, 0.46, 0.64, 0.82];                                 // lines -> burst -> (hold) -> pulls apart -> droplets
export function drawBeachFx(g, fx) {
  for (const e of fx.bbeach || []) { const u = e.t / e.life; let i = 0; while (i < 5 && u >= STEPS[i + 1]) i++; splashFrame(g, i, e.x, e.y, e.dir, e.size); }
}
/** someone knocked onto their backside by the beach variant */
export function drawBeachSit(g, v, draw) { sitPose(g, snapshot(draw, v, false), v, v.x, v.y); }
