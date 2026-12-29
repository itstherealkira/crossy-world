// Taiga · THE LAST NIGHT — Liya sprite art (procedural pixel art on the same rasterizer as Kael and Ase).
// Design follows the reference sheet: long black hair with colour highlights, big black bow with a star, black choker,
// black off-shoulder top with a cross, oversized black sleeves with stripes, black skirt with a coloured hem, belt + thigh strap,
// black knee socks with a stripe, black platform boots with laces/buckles. Side profile, facing right.
// Colour variants (green / red / neon blue) change ONLY hair highlights and clothing accents — never the design.
import { Pix, blitSprite, BASE } from './taiga-fighter-kael-art.js';
import { LIYA_VARIANTS, LIYA } from './taiga-fighter-config.js';
import { SPRITES } from './taiga-fighter-liya-sprites.js';

const C = {
  line: '#08070c', skin: '#f6d9d6', skinD: '#d9aaa8', black: '#17151e', blackL: '#2c2836', blackD: '#0d0c12', eye: '#a458ff', eyeRed: '#ff1d2e',
  steel: '#dfe6f0', steelD: '#8f9bb0', wood: '#6b4630', gun: '#3d424f', gunL: '#7d8499', rope: '#d8cdb0',
  fur: '#6a4528', furD: '#2e1d12', furL: '#9a6a3c', furB: '#14100e', face: '#c9976a', tooth: '#f4ecd8', mouth: '#4a0f14',
};
const dirv = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const mix = (a, b, u) => a + (b - a) * u;
const cl = (u) => Math.max(0, Math.min(1, u));
const sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const s = Math.sin;
function rng(seed) { let x = seed | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; }
export const variant = (i) => LIYA_VARIANTS[i] || LIYA_VARIANTS[0];

/* ------------------------------------------------------------------ props */
export function paintCar(p, x, y, sc = 1, ang = 0, col = '#e23d3d') {
  const w = 7 * sc, h = 3 * sc;
  p.poly([[x - w, y], [x + w, y], [x + w, y - h * 0.9], [x + w * 0.45, y - h * 0.95], [x + w * 0.2, y - h * 1.7], [x - w * 0.5, y - h * 1.7], [x - w * 0.8, y - h * 0.95], [x - w, y - h * 0.8]], col);
  p.poly([[x + w * 0.15, y - h * 0.95], [x + w * 0.3, y - h * 1.5], [x - w * 0.3, y - h * 1.5], [x - w * 0.4, y - h * 0.95]], '#cfeaff');
  p.disc(x - w * 0.55, y, 1.6 * sc, '#15131a'); p.disc(x + w * 0.55, y, 1.6 * sc, '#15131a'); p.dot(Math.round(x - w * 0.55), Math.round(y), '#aaa');
}
function paintSword(p, h, a, len = 24) {
  const t = add(h, dirv(a, len)), g1 = add(h, dirv(a, 3));
  p.seg(h[0], h[1], g1[0], g1[1], 2.2, 2.2, C.wood);
  const pa = add(g1, dirv(a + Math.PI / 2, 3)), pb = add(g1, dirv(a - Math.PI / 2, 3)); p.seg(pa[0], pa[1], pb[0], pb[1], 1.6, 1.6, C.steelD);
  p.seg(g1[0], g1[1], t[0], t[1], 3, 0.8, C.steel); const m = add(g1, dirv(a, len * 0.5)); p.seg(g1[0], g1[1], m[0], m[1], 1, 1, '#ffffff');
}
function paintGun(p, h, a, V) {
  const t = add(h, dirv(a, 11)); p.seg(h[0], h[1], t[0], t[1], 4.2, 3.4, C.gun); p.seg(h[0], h[1] + 0.8, t[0], t[1] + 0.8, 1.2, 1.2, C.gunL);
  const e = add(t, dirv(a, 4)); p.seg(t[0], t[1], e[0], e[1], 2.6, 2, C.steelD); p.dot(Math.round(h[0]), Math.round(h[1] + 3), V.main);
}

/* ------------------------------------------------------------------ Liya */
/* ------------------------------------------------------------------ rig: head/torso from the reference (EPX upscaled, so tilting stays clean),
   legs and arms redrawn as shaded limbs with two-bone IK so feet always stay on the ground line. */
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const RGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function epx(r) {
  const at = (x, y, d) => (r[y] && r[y][x]) || d, out = [];
  for (let y = 0; y < r.length; y++) { let a = '', b = ''; for (let x = 0; x < r[0].length; x++) {
    const P = r[y][x], A = at(x, y - 1, P), B = at(x + 1, y, P), C2 = at(x - 1, y, P), D = at(x, y + 1, P);
    a += (C2 === A && C2 !== D && A !== B ? A : P) + (A === B && A !== C2 && B !== D ? B : P);
    b += (D === C2 && D !== B && C2 !== A ? C2 : P) + (B === D && B !== A && D !== C2 ? B : P); }
    out.push(a, b); }
  return out;
}
function stamp(p, set, name, at, ang, sc = 1) {
  const pt = set.parts[name], pal = set.rgb || (set.rgb = set.pal.map(RGB)), r = pt.hi || (pt.hi = epx(epx(pt.r))), [px, py] = pt.p;
  const [ax, ay] = p.pt(at[0], at[1]), a = ang - (p.m ? p.m.a : 0), co = Math.cos(a), si = Math.sin(a), Rr = Math.ceil(Math.hypot(pt.r[0].length, pt.r.length) * sc);
  for (let y = Math.floor(ay - Rr); y <= ay + Rr; y++) for (let x = Math.floor(ax - Rr); x <= ax + Rr; x++) {
    const dx = (x + 0.5 - ax) / sc, dy = (y + 0.5 - ay) / sc, u = Math.floor((px + co * dx - si * dy) * 4), v = Math.floor((py + si * dx + co * dy) * 4);
    const ch = r[v] && r[v][u]; if (ch && ch !== '.') p.set(x, y, pal[CH.indexOf(ch)]);
  }
}
const LINE = '#21120f';
/** draws into a reused scratch layer and only processes the touched rectangle (cheap enough for the huge finisher Titan) */
let scratch = null;
class Scratch extends Pix {
  set(x, y, c) { if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return; if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; super.set(x, y, c); }
}
function layer(p, fn) {
  if (!scratch || scratch.w !== p.w || scratch.h !== p.h) scratch = new Scratch(p.w, p.h, p.ox, p.oy);
  const q = scratch; q.ox = p.ox; q.oy = p.oy; q.m = p.m; q.x0 = q.y0 = 1e9; q.x1 = q.y1 = -1; fn(q); if (q.x1 < 0) return;
  const d = q.d, W = q.w, line = RGB(LINE);
  for (let y = q.y0 - 1; y <= q.y1 + 1; y++) for (let x = q.x0 - 1; x <= q.x1 + 1; x++) {
    const n = y * W + x, i = n * 4;
    if (d[i + 3]) p.set(x, y, [d[i], d[i + 1], d[i + 2]]);
    else if (d[i - 1] || d[i + 7] || d[i - W * 4 + 3] || d[i + W * 4 + 3]) p.set(x, y, line);
  }
  for (let y = q.y0; y <= q.y1; y++) d.fill(0, (y * W + q.x0) * 4, (y * W + q.x1 + 1) * 4);
}
function bone(q, a, b, w0, w1, c) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (n[0] > 0) n = [-n[0], -n[1]];
  const off = (v, k) => [v[0] + n[0] * k, v[1] + n[1] * k];
  q.seg(a[0], a[1], b[0], b[1], w0, w1, c[0]); q.disc(a[0], a[1], w0 / 2, c[0]); q.disc(b[0], b[1], w1 / 2, c[0]);
  const s0 = off(a, w0 * 0.27), s1 = off(b, w1 * 0.27); q.seg(s0[0], s0[1], s1[0], s1[1], w0 * 0.38, w1 * 0.38, c[1]);
  const h0 = off(a, -w0 * 0.24), h1 = off(b, -w1 * 0.24); q.seg(h0[0], h0[1], h1[0], h1[1], w0 * 0.16, w1 * 0.16, c[2]);
}
const lerp2 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
function ik(h, f, l1, l2) {
  const dx = f[0] - h[0], dy = f[1] - h[1], d = Math.max(1, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy))), base = Math.atan2(dx, dy);
  const k = base + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [add(h, dirv(k, l1)), add(h, dirv(base, d))];
}
const AIR = /jump|fall|Fall|Jump|knockback|ko|KO|HPull|HSide|HShoot|HAim|Fin|Slash/;
const GAIT = { walk: [0.698, 0.6, 20, 5], run: [0.449, 0.42, 32, 10], tWalk: [0.785, 0.62, 52, 12], tRun: [0.571, 0.45, 74, 22] };
function rig(p, set, P, D) {
  const u = D.u, anim = P.anim || 'idle', g = GAIT[anim], air = AIR.test(anim), L = D.thigh + D.shin;
  const ph = g ? ((P.time / g[0]) % 1) : 0, bob = g ? Math.abs(Math.sin(ph * Math.PI * 2)) * -D.bounce : (P.bob || 0) * u * 0.7;
  const hip = [(P.hipX || 0) * u, -(L * (g ? 0.93 : 0.96) + D.foot) + bob];
  const tilt = Math.min(D.muscle ? 0.3 : 1, Math.atan2((P.lean || 0) * u * (g ? 1.2 : 1), D.torso)), sh = [hip[0] + Math.sin(tilt) * D.torso, hip[1] - Math.cos(tilt) * D.torso];
  const neck = [sh[0] + Math.sin(tilt) * D.neck + Math.cos(tilt) * D.nx, sh[1] - Math.cos(tilt) * D.neck + Math.sin(tilt) * D.nx];
  const feet = (i) => {
    if (g) { const q = (ph + i * 0.5) % 1, [, st, S, lift] = g; if (q < st) return [S * (0.5 - q / st), -D.foot]; const v = (q - st) / (1 - st); return [S * (-0.5 + sm(v)), -D.foot - Math.sin(v * Math.PI) * lift]; }
    const a1 = (i ? P.lB : P.lF) || 0, a2 = (i ? P.lB2 : P.lF2) || 0, x = Math.sin(a1) * D.thigh + Math.sin(a2) * D.shin + (i ? -D.gap : D.gap);
    return [x, air || (i === 0 && P.kick > 0.5) ? hip[1] + Math.cos(a1) * D.thigh + Math.cos(a2) * D.shin : -D.foot];
  };
  const leg = (i) => layer(p, (q) => {
    const h = [hip[0] + (i ? -D.gap : D.gap), hip[1]], f = feet(i), [kn, an] = ik(h, [f[0] + hip[0] * 0.3, f[1]], D.thigh, D.shin), c = D.col.leg[i];
    bone(q, h, kn, D.w[0], D.w[1], c); bone(q, kn, an, D.w[1], D.w[2], c); if (D.muscle) bone(q, lerp2(kn, an, 0.14), lerp2(kn, an, 0.4), D.w[1] * 1.12, D.w[1] * 0.85, c);
    const lifted = an[1] < -D.foot - 2 ? 0.35 : 0, toe = [an[0] + Math.cos(lifted) * D.toe, an[1] + D.foot * 0.45 + Math.sin(lifted) * D.toe];
    D.dress(q, h, kn, an, toe, i, c);
  });
  const arm = (i) => { const a1 = (i ? P.aB : P.aF) ?? 0, a2 = (i ? P.aB2 : P.aF2) ?? 0, s0 = [sh[0] + (i ? D.back : D.front), sh[1] + D.drop], e = add(s0, dirv(a1, D.uarm)), h = add(e, dirv(a2, D.farm));
    layer(p, (q) => { const c = D.col.arm[i], m = D.muscle; if (i === 0 && P.noArm) { bone(q, s0, lerp2(s0, e, 0.7), D.w[3], D.w[4], c); const z = lerp2(s0, e, 0.72); q.disc(z[0], z[1], D.w[4] * 0.55, '#8c0f18'); q.disc(z[0], z[1], D.w[4] * 0.25, '#e8d8c8'); return; } bone(q, s0, e, D.w[3], D.w[4], c); bone(q, e, h, D.w[4], D.w[5], c); if (m) { bone(q, s0, lerp2(s0, e, 0.3), D.w[3] * 1.12, D.w[3] * 0.95, c); bone(q, lerp2(s0, e, 0.42), lerp2(s0, e, 0.72), D.w[4] * 1.12, D.w[4] * 1.2, c); bone(q, lerp2(e, h, 0.12), lerp2(e, h, 0.38), D.w[4] * 1.18, D.w[4], c); } D.hand(q, e, h, i); }); return h; };
  const B = arm(1); leg(1); leg(0);
  stamp(p, set, 'torso', hip, -tilt, D.sc || 1);
  if (set.parts.loin) stamp(p, set, 'loin', [hip[0], hip[1] + 2], -tilt * 0.3, D.sc);
  if (P.noHead) layer(p, (q) => { q.disc(neck[0] - 3 * D.u, neck[1] + 2 * D.u, 8 * D.u, '#8c0f18'); q.disc(neck[0] - 3 * D.u, neck[1] + 2 * D.u, 3 * D.u, '#e8d8c8'); });
  else stamp(p, set, 'head', neck, -tilt * (D.muscle ? 0.9 : 0.4) - (P.head || 0) * 0.05, D.sc || 1);
  return { F: arm(0), B, hip, sh, neck };
}
const SK = [['#c4917a', '#99695a', '#dcae96'], ['#8f6252', '#70493e', '#a57562']];
const PANTS = [['#d8cfc9', '#a99d98', '#f1ebe6'], ['#8f8580', '#6e6561', '#a89e99']];
const boots = (q, h, kn, an, toe, i) => {
  const c = i ? ['#2a1a1c', '#1b1012', '#3a2628'] : ['#46292b', '#2e1a1c', '#654042'], top = lerp2(kn, an, 0.05);
  for (const [a, b] of [[0.45, 0.45], [0.68, 0.68]]) { const m = lerp2(h, kn, a); q.seg(m[0] - 3.6, m[1], m[0] + 3.6, m[1], 1.6, 1.6, '#3a2420'); }
  q.seg(h[0] - 2, h[1] + 3, kn[0] + 2, kn[1] - 2, 1.2, 1.2, '#3a2420');
  bone(q, top, an, 7, 5.4, c); q.seg(top[0] - 4, top[1], top[0] + 4, top[1], 2, 2, c[2]); bone(q, an, toe, 5.4, 4, c);
};
const bare = (q, h, kn, an, toe, i, c) => { bone(q, an, toe, 13, 8, c); for (let n = 0; n < 3; n++) q.dot(Math.round(toe[0] + 1 - n * 3), Math.round(toe[1] + 1), c[1]); };
const HUMD = (jk) => ({ u: 1.5, torso: 26, neck: 5, nx: 0, drop: 3, thigh: 18, shin: 23, uarm: 13, farm: 14, gap: 1.5, back: 2, front: -3, foot: 3, toe: 6, bounce: 2,
  w: [8.5, 6.5, 5, 6.6, 5.6, 4.6], col: { leg: PANTS, arm: [jk, jk.map((h) => '#' + RGB(h).map((v) => (v * 0.62 | 0).toString(16).padStart(2, '0')).join(''))] }, dress: boots,
  hand: (q, e, h, i) => { const c = lerp2(e, h, 0.86); q.seg(c[0] - 2, c[1], c[0] + 2, c[1], 1.6, 1.6, '#3a2420'); q.disc(h[0], h[1] + 1, 2.7, i ? '#b98468' : '#f1b890'); } });
const TIT = { u: 1.1, torso: 54, neck: 4, nx: 19, drop: 9, thigh: 46, shin: 48, uarm: 42, farm: 46, gap: 6, back: 12, front: -4, foot: 7, toe: 18, bounce: 5,
  muscle: true, w: [25, 14, 9, 17, 12, 9], col: { leg: SK, arm: SK }, dress: bare,
  hand: (q, e, h, i) => { const c = SK[i]; q.disc(h[0], h[1] + 2, 8.5, c[0]); for (let n = 0; n < 4; n++) q.seg(h[0] - 6 + n * 4, h[1] + 4, h[0] - 5 + n * 4, h[1] + 13 - (n % 3 === 0 ? 3 : 0), 3.6, 3, c[n % 2 ? 0 : 2]); } };

export function paintLiya(p, P, V, o = {}) {
  const two = V.id === 'v2', set = two ? SPRITES.B : SPRITES.A, J = rig(p, set, P, HUMD(two ? ['#2c49a6', '#1c3076', '#4d70cc'] : ['#80523a', '#5b3727', '#a26f50']));
  if (P.sword > 0) { paintSword(p, J.B, P.swordA - 0.5, 28); paintSword(p, J.F, P.swordA, 34); }
  if (P.gun > 0) paintGun(p, J.F, P.aF2, V);
  if (o.eyes === 'red') p.rect(J.neck[0] + 3, J.neck[1] - 10, 3, 2, C.eyeRed);
  return { F: J.F.map((v) => v * HK), B: J.B.map((v) => v * HK) };
}
export const HK = 0.66;   // 90 px reference sprite -> same in-game height as the other fighters

/* attacks: wind-up -> over-shoot strike -> settle */
const K = (w, h, r) => [[0, w], [0.07, w], [0.12, h], [0.2, h], [0.34, r]];
const rest = { lean: 1, aF: 0.6, aF2: 1.5, aB: -0.4, aB2: 0.9, lF: 0.35, lF2: 0, lB: -0.35, lB2: -0.2, bob: 1, head: 0 };
const jab = K({ lean: -3, aF: -0.8, aF2: 1.7, aB: 0.9, aB2: 1.9, lF: 0.2, lB: -0.3, bob: 0 }, { lean: 7, aF: 1.6, aF2: 1.6, aB: -0.9, aB2: 0.6, lF: 0.7, lB: -0.6, bob: 3 }, rest);
const cross = K({ lean: -2, aF: 1.0, aF2: 2.0, aB: -1.1, aB2: 1.0, bob: 1 }, { lean: 8, aF: -0.8, aF2: 0.8, aB: 1.65, aB2: 1.6, lF: 0.75, lB: -0.6, bob: 3 }, rest);
const slashA = K({ lean: -4, aF: 3.0, aF2: 3.6, aB: -1.0, swordA: 3.8, bob: 0 }, { lean: 9, aF: 0.9, aF2: 0.5, aB: -1.6, swordA: 0.3, lF: 0.8, lB: -0.7, bob: 4 }, { ...rest, swordA: 0.6 });
const slashB = K({ lean: 3, aF: 0.1, aF2: -0.3, aB: 0.8, swordA: -0.8, bob: 4 }, { lean: -3, aF: 2.6, aF2: 2.9, aB: -1.2, swordA: 2.9, lF: 0.6, lB: -0.6, bob: 1 }, { ...rest, swordA: 2.2 });
const hook = K({ lean: -6, aF: -1.4, aF2: -0.6, aB: 1.0, aB2: 1.6, bob: 1 }, { lean: 11, aF: 1.5, aF2: 2.3, aB: -1.0, lF: 0.8, lB: -0.7, bob: 4 }, rest);
const tr = { lean: 2, aF: 0.3, aF2: 0.6, aB: -0.3, aB2: 0.2, lF: 0.4, lF2: 0, lB: -0.4, lB2: -0.2, bob: 3, mouth: 0.3, head: 0 };
const tK = (w, h) => [[0, w], [0.09, w], [0.16, h], [0.27, h], [0.34, tr]];
const still = { lean: 1, aF: 0.9, aF2: 2.2, aB: 0.5, aB2: 2.0, lF: 0.45, lF2: 0.1, lB: -0.4, lB2: -0.2, bob: 1, kick: 0, head: 0 };
const C4 = (w, h) => [[0, w], [0.035, w], [0.075, h], [0.14, h], [0.26, still]];
const J1 = C4({ ...still, lean: -2, aF: -0.5, aF2: 2.0, aB: 1.0 }, { ...still, lean: 6, aF: 1.62, aF2: 1.6, aB: -0.5, lF: 0.7, lB: -0.6, bob: 2 });
const J2 = C4({ ...still, lean: -3, aB: -1.0, aB2: 1.2, aF: 1.2 }, { ...still, lean: 9, aF: -0.6, aF2: 1.4, aB: 1.7, aB2: 1.65, lF: 0.75, lB: -0.65, bob: 3 });
const J3 = C4({ ...still, lean: 3, lF: 0.2, lF2: -0.9, kick: 1, bob: 4 }, { ...still, lean: -4, aF: -0.9, aF2: 0.3, aB: 1.2, aB2: 2.2, lF: 1.75, lF2: 0.1, kick: 1, bob: -2 });
const J4 = [[0, { ...still, lean: 4, lF: 0.6, lF2: -1.3, kick: 1, bob: 4, aF: 1.3, aB: -0.6 }], [0.06, { ...still, lean: 4, lF: 0.9, lF2: -1.2, kick: 1, bob: 3, aF: 1.3, aB: -0.6 }],
  [0.11, { ...still, lean: -8, lF: 1.95, lF2: 1.95, kick: 1, bob: -3, aF: -1.3, aF2: -0.6, aB: 1.6, aB2: 2.3 }], [0.2, { ...still, lean: -8, lF: 1.8, lF2: 1.8, kick: 1, bob: -2, aF: -1.3, aF2: -0.6, aB: 1.6, aB2: 2.3 }], [0.34, still]];
const KEYS = { lP1: J1, lP2: J2, lP3: J3, lP4: J4, lS1: slashA, lS2: slashB, lS3: slashA, lHook: hook, lSlash: [[0, slashA[0][1]], [0.04, slashA[2][1]]],
  tP1: tK({ lean: -9, aF: -1.1, aF2: 0.9, aB: 1.0, aB2: 1.7, mouth: 0.3, bob: 0, head: -2 }, { lean: 16, aF: 1.55, aF2: 1.55, aB: -0.9, aB2: -0.2, mouth: 1, bob: 7, lF: 0.8, lB: -0.6, head: 3 }),
  tP2: tK({ lean: -7, aF: 1.1, aF2: 1.9, aB: -1.4, aB2: -0.3, mouth: 0.4, bob: 0 }, { lean: 17, aF: -0.8, aF2: 0.4, aB: 1.7, aB2: 1.7, mouth: 1, bob: 7, lF: 0.8, lB: -0.6, head: 3 }),
  tSlam: [[0, { lean: -12, aF: 3.0, aF2: 3.3, aB: 2.8, aB2: 3.1, mouth: 0.6, bob: -3 }], [0.1, { lean: 26, aF: 0.9, aF2: 0.5, aB: 0.7, aB2: 0.4, mouth: 1, bob: 14, lF: 1.0, lB: -0.7, head: 4 }]],
};
function keyed(P, anim, t) {
  const k = KEYS[anim]; P.anim = anim; P.time = t; if (!k) return P;
  let i = 0; while (i < k.length - 1 && t >= k[i + 1][0]) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)], u = sm((t - a[0]) / ((b[0] - a[0]) || 1));
  for (const n of Object.keys(a[1])) P[n] = mix(a[1][n], b[1][n] ?? a[1][n], u);
  return P;
}
export function liyaPose(anim, t) {
  const P = { ...BASE, wind: 0, bob: 0, lean: 0, head: 0 };
  const ph = (a, d) => cl((t - a) / d);
  const cycle = (w, k) => { P.lF = w * 0.9 * k; P.lB = -w * 0.9 * k; P.lF2 = w * 0.4 * k - 0.5 * k; P.lB2 = -w * 0.4 * k - 0.5 * k; P.bob = -Math.abs(w) * 1.6 * k; };
  const punch = (arm, sw) => { const e = ph(0.02, 0.07), back = 1 - ph(0.09, 0.1); P.lean = -1.5 + e * 6 - (1 - back) * 1.5; P.aF = mix(-0.6, 1.57 + 0.2 * back, e); P.aF2 = mix(1.9, 1.57 + 0.15 * back, e); P.aB = -0.5; P.aB2 = -1.0; P.lF = 0.45; P.lB = -0.35; P.hipX = e * 1; P.wind = 1; };
  switch (anim) {
    case 'idle': P.bob = s(t * 2.4) * 0.6; P.aF = 0.3; P.aF2 = 0.5; P.aB = -0.15; P.aB2 = 0.2; P.wind = 0.3 + s(t * 2) * 0.3; break;
    case 'stance': case 'win': case 'victory': P.aF = 2.6; P.aF2 = 2.9; P.aB = 0.9; P.aB2 = 1.2; P.lF = 0.4; P.lB = -0.3; P.bob = s(t * 3) * 0.5; P.wind = 0.8; if (anim === 'victory' || anim === 'win') { P.aF = 2.9; P.aF2 = 3.0; P.aB = 0.4; P.aB2 = 0.9; P.head = -1; } break;
    case 'walk': { const w = s(t * 9); P.lF = w * 0.55; P.lB = -w * 0.55; P.lF2 = w * 0.3 - 0.15; P.lB2 = -w * 0.3 - 0.15; P.aF = -w * 0.3; P.aF2 = 0.2; P.aB = w * 0.3; P.aB2 = 0.2; P.bob = -Math.abs(w); break; }
    case 'run': { const w = s(t * 14); P.lean = 4; cycle(w, 1); P.aF = -w * 0.6 - 0.2; P.aF2 = 0.8; P.aB = w * 0.6 - 0.2; P.aB2 = 0.7; P.wind = 1; break; }
    case 'jump': P.lF = 0.9; P.lF2 = -0.2; P.lB = -0.2; P.lB2 = -0.9; P.aF = 1.9; P.aF2 = 2.4; P.aB = -1.4; P.aB2 = -1.0; P.bob = -2; P.wind = 1; break;
    case 'fall': P.lF = 0.45; P.lF2 = -0.1; P.lB = -0.4; P.lB2 = -0.6; P.aF = 2.2; P.aF2 = 2.6; P.aB = -2.0; P.aB2 = -2.4; P.wind = 1.6; P.flare = 1; break;
    case 'land': P.bob = 6; P.lF = 1.0; P.lF2 = -0.35; P.lB = -0.5; P.lB2 = -1.2; P.aF = 0.6; P.aF2 = 1.2; P.aB = -0.9; break;
    case 'hurt': P.lean = -5; P.head = -1.5; P.aF = -0.9; P.aF2 = -0.2; P.aB = -1.7; P.aB2 = -1.2; P.lF = 0.35; P.lB = -0.45; P.bob = 1; break;
    case 'knockback': P.rot = -1.0; P.aF = 2.2; P.aF2 = 2.6; P.aB = -2.2; P.lF = 1.0; P.lB = -0.3; break;
    case 'stunned': P.lean = 2; P.head = 1.5; P.bob = 3; P.aF = 0.05; P.aF2 = 0.05; P.aB = 0; P.lF = 0.4; P.lF2 = -0.3; P.lB = -0.3; P.lB2 = -0.6; break;
    case 'ko': P.rot = -Math.PI / 2; P.aF = 2.4; P.aF2 = 2.6; P.aB = -2.2; P.aB2 = -2.4; break;
    // --- J punches
    case 'lP1': punch(); P.aB = 0.4; P.aB2 = 1.4; break;
    case 'lP2': punch(); P.aF = 0.4; P.aF2 = 1.4; P.aB = 1.57; P.aB2 = 1.57; P.lean = 5; break;
    case 'lP3': { punch(); P.lean = 6; P.hipX = 2; P.aF = 1.45; P.aF2 = 1.6; P.lF = 0.8; P.lF2 = -0.3; break; }
    case 'lP4': { const e = ph(0, 0.1); P.lean = 8; P.hipX = 3; P.aF = mix(-0.5, 1.5, e); P.aF2 = mix(0.6, 1.57, e); P.aB = -1.3; P.aB2 = -0.4; P.lF = 1.0; P.lF2 = -0.4; P.lB = -0.6; P.wind = 1.4; P.flare = 1; break; }
    case 'lPocket': { const a = ph(0, 0.25), b = ph(0.25, 0.25); P.aF = mix(0.3, 0.2, a) + b * 1.3; P.aF2 = mix(0.5, -0.4, a) + b * 1.9; P.lean = 1; P.bob = 1; P.aB = -0.2; P.aB2 = 0.3; if (t > 0.3) { P.car = 1; P.carS = 0.6 + 0.4 * b; P.carDx = 1; P.carDy = -3; } break; }
    case 'lCar': P.aF = 1.3; P.aF2 = 1.8; P.car = 1; P.carDx = 2; P.carDy = -3; P.aB = -0.3; P.lF = 0.25; P.lB = -0.25; P.bob = s(t * 4) * 0.5; P.lean = 1; break;
    case 'lThrow': { const e = ph(0, 0.12), r = ph(0.12, 0.2); P.lean = mix(-3, 7, e); P.aF = mix(2.8, 1.4, e); P.aF2 = mix(3.0, 1.6, e); P.aB = -1.2; P.aB2 = -0.4; P.lF = 0.7; P.lB = -0.5; P.wind = 1; if (t < 0.1) { P.car = 1; P.carDy = -4; } break; }
    case 'lUpper': { const e = ph(0, 0.1); P.lean = mix(-2, 5, e); P.aF = mix(-0.6, 2.9, e); P.aF2 = mix(0.4, 3.1, e); P.aB = -1.0; P.aB2 = -0.5; P.lF = 0.9; P.lF2 = -0.45; P.lB = -0.3; P.lB2 = -0.9; P.bob = mix(3, -3, e); P.wind = 1; break; }
    case 'lHook': { const e = ph(0, 0.12); P.lean = mix(-4, 9, e); P.hipX = e * 3; P.aF = mix(-1.4, 1.6, e); P.aF2 = mix(-0.8, 1.57, e); P.aB = -1.0; P.aB2 = -0.3; P.lF = 1.0; P.lF2 = -0.4; P.lB = -0.6; P.wind = 1.5; P.flare = 1; break; }
    case 'lGrab': P.aF = 1.9; P.aF2 = 2.2; P.aB = 1.7; P.aB2 = 2.1; P.lean = 3; P.lF = 0.6; P.lB = -0.4; break;
    case 'lHeave': { const e = ph(0, 0.2); P.aF = mix(1.9, 3.1, e); P.aF2 = mix(2.2, 3.2, e); P.aB = mix(1.7, 3.0, e); P.aB2 = mix(2.1, 3.1, e); P.lean = mix(2, -3, e); P.lF = 0.5; P.lB = -0.4; P.bob = -e * 2; break; }
    // --- harpoon
    case 'lHDraw': { const e = ph(0, 0.2); P.aF = mix(0.3, 1.4, e); P.aF2 = mix(0.5, 1.6, e); P.gun = 1; P.gunA = 1.5; P.lF = 0.3; P.lB = -0.3; P.lean = 1; break; }
    case 'lHAim': P.aF = 2.2; P.aF2 = 2.3; P.gun = 1; P.gunA = 2.2; P.aB = 1.6; P.aB2 = 1.9; P.lean = -1; P.lF = 0.5; P.lB = -0.4; P.wind = 1; break;
    case 'lHShoot': { const e = ph(0, 0.1); P.aF = 2.2; P.aF2 = 2.3; P.gun = 1; P.gunA = 2.2; P.aB = 1.6; P.aB2 = 1.9; P.lean = -2 - e * 2; P.lF = 0.5; P.lB = -0.4; P.wind = 1; break; }
    case 'lHPull': P.aF = 2.9; P.aF2 = 3.0; P.gun = 1; P.gunA = 2.8; P.aB = 2.4; P.aB2 = 2.6; P.lF = 0.7; P.lF2 = -0.4; P.lB = -0.1; P.lB2 = -0.9; P.lean = 3; P.wind = 1.8; P.flare = 1; break;
    case 'lHSide': P.aF = 1.57; P.aF2 = 1.57; P.gun = 1; P.gunA = 1.57; P.aB = 0.8; P.aB2 = 1.2; P.lF = 0.9; P.lF2 = -0.4; P.lB = -0.5; P.lB2 = -0.8; P.lean = 5; P.wind = 1.5; break;
    // --- sword
    case 'lSDraw': { const e = ph(0, 0.28); P.aF = mix(2.8, 1.2, e); P.aF2 = mix(3.0, 1.0, e); P.aB = -0.4; P.lF = 0.4; P.lB = -0.3; P.lean = -1 + e * 2; if (e > 0.15) { P.sword = 1; P.swordA = mix(-0.6, 1.2, e); } break; }
    case 'lSReady': P.aF = 1.4; P.aF2 = 1.1; P.sword = 1; P.swordA = 1.4; P.aB = 0.7; P.aB2 = 1.1; P.lF = 0.45; P.lB = -0.3; P.lean = 2; P.bob = s(t * 4) * 0.5; break;
    case 'lS1': { const e = ph(0, 0.1); P.sword = 1; P.swordA = mix(-0.2, 2.4, e); P.aF = mix(2.4, 1.2, e); P.aF2 = mix(2.6, 1.3, e); P.aB = 0.6; P.aB2 = 1.0; P.lean = mix(-3, 7, e); P.lF = 0.9; P.lF2 = -0.4; P.lB = -0.6; P.wind = 1.2; break; }
    case 'lS2': { const e = ph(0, 0.1); P.sword = 1; P.swordA = mix(2.6, 0.2, e); P.aF = mix(1.4, 1.5, e); P.aF2 = mix(1.2, 1.4, e); P.aB = 0.6; P.aB2 = 1.0; P.lean = mix(5, 8, e); P.lF = 0.9; P.lF2 = -0.4; P.lB = -0.6; P.wind = 1.2; break; }
    case 'lS3': { const e = ph(0, 0.14); P.sword = 1; P.swordA = mix(3.0, 0.9, e); P.aF = mix(2.9, 1.3, e); P.aF2 = mix(3.0, 1.2, e); P.aB = 2.0; P.aB2 = 2.4; P.lean = mix(-4, 10, e); P.hipX = e * 3; P.lF = 1.0; P.lF2 = -0.4; P.lB = -0.6; P.wind = 1.6; P.flare = 1; break; }
    case 'lSPut': { const e = ph(0, 0.26); P.sword = e < 0.7 ? 1 : 0; P.swordA = mix(1.2, -0.8, e); P.aF = mix(1.3, 0.3, e); P.aF2 = mix(1.0, 0.5, e); P.aB = -0.15; P.lF = 0.3; P.lB = -0.3; break; }
    // --- entrance
    case 'lRise': { const e = ph(0, 1.0); P.aF = mix(2.9, 0.6, e); P.aF2 = mix(3.0, 1.2, e); P.aB = mix(2.4, 0.2, e); P.aB2 = 1.4; P.lF = 1.1 * (1 - e); P.lF2 = -1.0 * (1 - e); P.lean = mix(-6, 2, e); P.bob = 4 * (1 - e); break; }
    case 'lSit': P.lean = 3; P.bob = 17; P.lF = 1.45; P.lF2 = 0.25; P.lB = 1.3; P.lB2 = 0.4; P.aF = 0.5; P.aF2 = 1.1; P.aB = 0.2; P.aB2 = 0.7; P.hipX = -1; P.head = 1.2 + s(t * 1.6) * 0.3; P.wind = 0.5 + s(t * 2) * 0.4; break;
    case 'lStand': { const e = ph(0, 0.4); P.bob = 17 * (1 - e); P.lF = mix(1.45, 0.3, e); P.lF2 = mix(0.25, -0.1, e); P.lB = mix(1.3, -0.3, e); P.lB2 = mix(0.4, -0.2, e); P.lean = mix(3, 0, e); P.aF = mix(0.5, 2.6, e); P.aF2 = mix(1.1, 2.9, e); P.aB = mix(0.2, 0.9, e); P.aB2 = mix(0.7, 1.2, e); P.wind = 0.8; break; }
    case 'lFin': P.aF = 2.4; P.aF2 = 2.6; P.aB = -0.4; P.aB2 = 0.6; P.lean = 3; P.lF = 0.5; P.lB = -0.4; P.wind = 1.4; P.gun = 1; P.gunA = 2.5; break;
    case 'lSlash': P.sword = 1; P.swordA = 2.4; P.aF = 2.2; P.aF2 = 2.4; P.aB = 1.0; P.aB2 = 1.4; P.lean = 5; P.lF = 0.9; P.lF2 = -0.4; P.lB = -0.6; P.wind = 1.4; break;
    default: break;
  }
  return P;
}

/* ------------------------------------------------------------------ Titan (Liya's normal beast form: 4× her height) */
/* ------------------------------------------------------------------ Titan: the new reference design */
export const TITAN_H = 152;
export function paintTitan(p, T, V, o = {}) {
  const J = rig(p, SPRITES.T, T, TIT);
  return { hand: J.F, head: [J.neck[0] + 14, J.neck[1] - 8], mouth: [J.neck[0] + 18, J.neck[1] - 2] };
}
export function titanPose(anim, t) {
  const T = { mouth: 0, tail: s(t * 2) * 0.6, bob: 0 };
  const ph = (a, d) => cl((t - a) / d);
  const cyc = (w, k) => { T.lF = w * 0.7 * k + 0.1; T.lB = -w * 0.7 * k - 0.1; T.lF2 = Math.max(0, -w) * 0.5; T.lB2 = Math.max(0, w) * 0.5; T.bob = -Math.abs(w) * 4 * k; T.aF = -w * 0.7 * k; T.aB = w * 0.7 * k; };
  switch (anim) {
    case 'tIdle': T.bob = s(t * 2.2) * 1.5; T.aF = 0.15 + s(t * 2.2) * 0.04; T.aB = -0.05; T.mouth = 0.1; break;
    case 'tWalk': cyc(s(t * 8), 0.6); break;
    case 'tRun': cyc(s(t * 11), 1); T.lean = 6; T.mouth = 0.3; break;
    case 'tJump': T.lF = 0.9; T.lF2 = 0.1; T.lB = -0.3; T.lB2 = -0.7; T.aF = 2.2; T.aF2 = 1.8; T.aB = -1.6; T.bob = -4; T.mouth = 0.5; break;
    case 'tFall': T.lF = 0.5; T.lB = -0.4; T.aF = 2.0; T.aF2 = 2.2; T.aB = -2.0; T.mouth = 0.6; break;
    case 'tLand': T.bob = 8; T.lF = 0.9; T.lB = -0.5; T.aF = 0.6; break;
    case 'tHurt': T.lean = -8; T.head = -5; T.aF = -0.9; T.aB = -1.4; T.mouth = 0.7; T.bob = 2; break;
    case 'tStun': T.lean = 4; T.bob = 7; T.head = 4; T.aF = 0.05; T.aB = 0; T.lF = 0.6; T.lB = -0.4; T.mouth = 0.4; break;
    case 'tKO': T.lean = -22; T.bob = 14; T.aF = -1.6; T.aB = -2.0; T.lF = 0.8; T.mouth = 0.8; break;
    case 'tP1': { const e = ph(0, 0.1); T.lean = 6 * e; T.aF = mix(-0.8, 1.55, e); T.aF2 = mix(0.2, 1.4, e); T.aB = -0.4; T.mouth = 0.5; break; }
    case 'tP2': { const e = ph(0, 0.1); T.lean = 9 * e; T.aB = mix(-0.8, 1.55, e); T.aB2 = 1.2; T.aF = 0.3; T.mouth = 0.6; break; }
    case 'tSlamUp': { const e = ph(0, 0.35); T.aF = mix(0.2, 3.0, e); T.aF2 = mix(0.1, 3.0, e); T.aB = mix(-0.1, 3.0, e); T.aB2 = mix(0.1, 3.0, e); T.lean = -8 * e; T.mouth = 0.7; break; }
    case 'tSlam': { const e = ph(0, 0.12); T.aF = mix(3.0, 0.6, e); T.aF2 = mix(3.0, 0.3, e); T.aB = mix(3.0, 0.5, e); T.aB2 = mix(3.0, 0.3, e); T.lean = mix(-8, 16, e); T.bob = e * 6; T.mouth = 0.9; break; }
    case 'tGrab': { const e = ph(0, 0.25); T.aF = mix(0.15, 1.5, e); T.aF2 = 1.4; T.aB = mix(-0.05, 1.45, e); T.aB2 = 1.4; T.lean = 10 * e; T.mouth = 0.4; break; }
    case 'tLift': { const e = ph(0, 0.6); T.aF = mix(1.5, 2.9, e); T.aF2 = mix(1.4, 3.0, e); T.aB = mix(1.45, 2.8, e); T.aB2 = 2.9; T.lean = mix(10, -6, e); T.head = -3 * e; T.mouth = 0.5 + e * 0.4; break; }
    case 'tBite': { const e = ph(0, 0.25); T.aF = 2.9; T.aF2 = 3.0; T.aB = 2.8; T.aB2 = 2.9; T.lean = mix(-6, 8, e); T.head = mix(-3, 7, e); T.mouth = 1 - e * 0.9; T.bob = e * 3; break; }
    case 'tChew': { T.aF = 2.9; T.aF2 = 3.0; T.aB = 2.8; T.aB2 = 2.9; T.lean = 6; T.head = 4; T.mouth = 0.4 + 0.4 * Math.abs(s(t * 16)); break; }
    case 'tRoar': { T.aF = mix(0.2, -0.5, s(t * 3)); T.aB = -0.4; T.mouth = 1; T.head = -6; T.lean = -10; T.bob = s(t * 12); break; }
    default: break;
  }
  return T;
}

/* ------------------------------------------------------------------ Giant (finisher): the same Titan, far bigger */
const scaleD = (k) => ({ ...TIT, sc: k, u: TIT.u * k, torso: TIT.torso * k, neck: TIT.neck * k, nx: TIT.nx * k, drop: TIT.drop * k, thigh: TIT.thigh * k, shin: TIT.shin * k, uarm: TIT.uarm * k, farm: TIT.farm * k, gap: TIT.gap * k, back: TIT.back * k, front: TIT.front * k, foot: TIT.foot * k, toe: TIT.toe * k, w: TIT.w.map((v) => v * k) });
export function paintGiant(p, G) {
  const k = 1.8, D = scaleD(k), set = SPRITES.TG || (SPRITES.TG = { pal: SPRITES.T.pal, parts: SPRITES.T.parts });
  const big = { pal: set.pal, parts: set.parts }; D.hand = (q, e, h, i) => { q.disc(h[0], h[1] + 4, 15, SK[i][0]); for (let n = 0; n < 4; n++) q.seg(h[0] - 11 + n * 7, h[1] + 8, h[0] - 9 + n * 7, h[1] + 24, 6.5, 5, SK[i][n % 2 ? 0 : 2]); };
  D.dress = (q, h, kn, an, toe, i, c) => bone(q, an, toe, 23, 14, c);
  const J = rig(p, { ...big, parts: { head: set.parts.head, torso: set.parts.torso, loin: set.parts.loin }, rgb: set.rgb }, G, D);
  return { hand: J.F, chest: [J.sh[0] + 10, J.sh[1] + 30], neck: [J.neck[0] - 14, J.neck[1] + 4], head: [J.neck[0] + 20, J.neck[1] - 20] };
}
export function giantPose(anim, t) {
  const G = { mouth: 0, glow: 1, bob: 0 }, ph = (a, d) => cl((t - a) / d);
  switch (anim) {
    case 'gIdle': G.bob = s(t * 1.8) * 2; G.aF = 0.1 + s(t * 1.8) * 0.04; G.mouth = 0.2; break;
    case 'gRoar': { const e = sm(ph(0, 0.5)); G.aF = mix(0.1, 2.9, e); G.aF2 = mix(0.02, 3.0, e); G.aB = mix(0.3, 2.8, e); G.aB2 = mix(0.2, 2.9, e); G.mouth = 1; G.head = -8 * e; G.lean = -14 * e; G.bob = s(t * 14) * 2; break; }
    case 'gPound': { const e = ph(0, 0.2); G.aF = mix(2.9, 0.4, e); G.aF2 = mix(3.0, 0.2, e); G.aB = mix(2.8, 0.4, e); G.aB2 = 0.2; G.lean = mix(-14, 22, e); G.head = 6; G.mouth = 1; G.bob = e * 8; break; }
    case 'gHit': G.aF = -0.6; G.aB = -0.9; G.lean = -12; G.head = -10; G.mouth = 0.9; G.bob = 3; break;
    case 'gStagger': G.aF = -1.0; G.aF2 = -0.6; G.aB = -1.4; G.lean = -20; G.head = -12; G.mouth = 0.7; G.glow = 0.4; G.bob = 6 + s(t * 10) * 2; break;
    default: break;
  }
  return G;
}

/* ------------------------------------------------------------------ transformation: 4 clearly different stages, same frames reversed for the way back */
export const XF_LEN = LIYA.titan.xf.reduce((a, b) => a + b, 0);
export function xfStage(tf) { const d = LIYA.titan.xf; let a = 0; for (let i = 0; i < 4; i++) { if (tf < a + d[i]) return { n: i + 1, u: (tf - a) / d[i] }; a += d[i]; } return { n: 4, u: 1 }; }
function paintXf(p, tf, V) {
  const { n, u } = xfStage(tf), q = sm(u);
  if (n < 3) { const P = liyaPose('idle', tf); P.lean = 2 + n + s(tf * 40); P.bob = s(tf * 55) * n * 0.6; if (n === 2) { P.head = -3 * q; P.aF = 0.9; P.aB = -0.7; } paintLiya(p, P, V, { eyes: 'red' }); return { sc: HK * (1 + (n === 2 ? 0.45 * q : 0)), ox: 0 }; }
  paintTitan(p, titanPose(n === 3 ? 'tIdle' : 'tRoar', tf), V); return { sc: n === 3 ? mix(0.4, 1, q) : 1, ox: 0 };
}

/* ------------------------------------------------------------------ frames + cache */
const FPS = 30, LOOPS = { idle: 2.4, stance: 2.4, victory: 2.4, win: 2.4, walk: 0.698, run: 0.449, fall: 0.314, lCar: 1.57, lSReady: 1.57, lSit: 3.9, lHPull: 0.5 };
const TFPS = 24, TLOOPS = { tIdle: 2.85, tWalk: 0.785, tRun: 0.571, tChew: 0.39, tRoar: 2.1, tFall: 0.3 };
const cache = new Map();
export function liyaFrame(anim, animT, vi = 0) {
  const L = LOOPS[anim], t0 = Math.max(0, animT);
  const q = L ? Math.floor((t0 % L) * FPS) : Math.min(Math.floor(t0 * FPS), 60), key = anim + ':' + q + ':' + vi;
  let f = cache.get(key);
  if (!f) {
    const P = keyed(liyaPose(anim, (q + 0.5) / FPS), anim, (q + 0.5) / FPS);
    f = new Pix(220, 200, 110, 150);
    if (P.rot) f.m = { a: P.rot, cx: 0, cy: -42, ty: Math.abs(P.rot) > 1.4 ? 33 : 12 };
    f.hands = paintLiya(f, P, variant(vi), {}); f.outline(C.line); cache.set(key, f);
  }
  return f;
}
export function titanFrame(anim, animT, vi = 0) {
  const L = TLOOPS[anim], t0 = Math.max(0, animT);
  const q = L ? Math.floor((t0 % L) * TFPS) : Math.min(Math.floor(t0 * TFPS), 60), key = 'T' + anim + ':' + q + ':' + vi;
  let f = cache.get(key);
  if (!f) {
    const T = keyed(titanPose(anim, (q + 0.5) / TFPS), anim, (q + 0.5) / TFPS);
    f = new Pix(300, 290, 130, 262);
    if (anim === 'tKO') f.m = { a: -1.25, cx: 0, cy: -80, ty: 40, tx: -20 };
    f.info = paintTitan(f, T, variant(vi), {}); f.outline(C.line); cache.set(key, f);
  }
  return f;
}
export function xfFrame(tf, vi = 0) {
  const q = Math.floor(Math.min(tf, XF_LEN) * 20), key = 'X:' + q + ':' + vi;
  let f = cache.get(key);
  if (!f) { f = new Pix(300, 290, 130, 262); f.xf = paintXf(f, (q + 0.5) / 20, variant(vi)); f.outline(C.line); cache.set(key, f); }
  return f;
}
/** a cut-off piece of the finisher Titan, centred on its own middle */
export function drawGiantPiece(g, kind, x, y, rot, dir, sc = 1) {
  let f = cache.get('P' + kind);
  if (!f) {
    f = new Pix(200, 200, 100, 100); const D = scaleD(1.8);
    if (kind === 'head') { const pt = SPRITES.T.parts.head; stamp(f, SPRITES.T, 'head', [(pt.p[0] - pt.r[0].length / 2) * 1.8, (pt.p[1] - pt.r.length / 2) * 1.8], 0, 1.8); f.disc(-6, 28, 11, '#8c0f18'); }
    else layer(f, (q) => { bone(q, [-36, 0], [34, 0], D.w[4] * 1.15, D.w[5], SK[0]); q.disc(46, 0, 15, SK[0][0]); for (let n = 0; n < 4; n++) q.seg(52, -11 + n * 7, 68, -10 + n * 7, 6.5, 5, SK[0][n % 2 ? 0 : 2]); q.disc(-36, 0, D.w[4] * 0.6, '#8c0f18'); });
    f.outline(C.line); cache.set('P' + kind, f);
  }
  g.save(); g.translate(x, y); g.rotate(rot); blitSprite(g, f, 0, 0, dir, { scale: sc }); g.restore();
}
export function giantFrame(anim, animT, cut = '') {
  const L = { gIdle: 3.5, gRoar: 0.45, gStagger: 0.6 }[anim], t0 = Math.max(0, animT);
  const q = Math.min(Math.floor((L ? t0 % L : t0) * 10), 30), key = 'G' + anim + ':' + q + cut;
  let f = cache.get(key);
  if (!f) { f = new Pix(640, 560, 300, 500); f.info = paintGiant(f, { ...giantPose(anim === 'gKneel' ? 'gIdle' : anim, (q + 0.5) / 10), anim, ...(anim === 'gKneel' ? { bob: 52 * sm((q + 0.5) / 9), lean: 9, aF: 0.15, aF2: 0.1, aB: 0.1, aB2: 0.05 } : null), noArm: cut.includes('a'), noHead: cut.includes('h') }); f.outline(C.line); cache.set(key, f); }
  return f;
}
/** hands of the human sprite, in logical px relative to the feet, for ropes / the car (local art px / 1.5) */
export const ART_PX = 1.5;
export function liyaHand(anim, animT, vi, which = 'F') { const f = liyaFrame(anim, animT, vi); const h = f.hands && f.hands[which]; return h ? { x: h[0] / ART_PX, y: h[1] / ART_PX } : { x: 0, y: -22 }; }

/** Draw Liya (human or beast). o: { costume (variant), titan, xf (seconds into the transformation, negative = none), xrev, rot, alpha } */
export function drawLiya(g, anim, animT, x, y, dir, o = {}) {
  g.save(); g.translate(x + (o.dx || 0), y); if (o.rot) g.rotate(o.rot);
  const opt = { alpha: o.alpha, tint: o.tintCol || (o.ghost ? '#10205a' : null) };
  if (anim === 'xf') {
    const tf = o.xrev ? XF_LEN - animT : animT, fr = xfFrame(tf, o.costume || 0);
    blitSprite(g, fr, 0, 0, dir, { ...opt, scale: fr.xf ? fr.xf.sc : 1 });
  } else if (anim[0] === 't' && anim !== 'tinyx') blitSprite(g, titanFrame(anim, animT, o.costume || 0), 0, 0, dir, opt);
  else blitSprite(g, liyaFrame(anim, animT, o.costume || 0), 0, 0, dir, { ...opt, scale: HK });
  g.restore();
}
export function drawGiant(g, anim, animT, x, y, dir, o = {}) {
  g.save(); g.translate(x, y); if (o.rot) { g.translate(0, 0); g.rotate(o.rot); }
  blitSprite(g, giantFrame(anim, animT, o.cut || ''), 0, 0, dir, { alpha: o.alpha, scale: o.scale || 1, tint: o.tintCol });
  g.restore();
}
export const giantInfo = (anim, animT) => giantFrame(anim, animT).info;
export const titanInfo = (anim, animT, vi) => titanFrame(anim, animT, vi).info;

/* ------------------------------------------------------------------ cherry tree (entrance) + rope + car, drawn directly on the canvas */
export function drawSakuraTree(g, x, y, grow, bloom, t, fade = 0, seed = 5) {
  if (grow <= 0) return; const R = rng(seed), gr = sm(grow), bl = sm(bloom), fa = 1 - fade;
  g.save(); g.translate(x, y); g.globalAlpha = fa;
  const H = 74 * gr, trunk = (x0, y0, x1, y1, w) => { g.strokeStyle = '#3a2418'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#5a3a26'; g.lineWidth = Math.max(1, w * 0.35); g.beginPath(); g.moveTo(x0 + 1, y0); g.lineTo(x1 + 1, y1); g.stroke(); };
  trunk(0, 0, 0, -H * 0.55, 7 * gr + 1); trunk(0, -H * 0.4, -16 * gr, -H * 0.85, 4); trunk(0, -H * 0.5, 18 * gr, -H * 0.92, 4); trunk(0, -H * 0.55, 3 * gr, -H, 3.4); trunk(-10 * gr, -H * 0.66, -26 * gr, -H * 0.8, 2.4); trunk(12 * gr, -H * 0.72, 28 * gr, -H * 0.84, 2.4);
  const cols = ['#ffd1e0', '#ff9fc0', '#ffb8d0', '#f27fa6', '#ffe6ee'];
  const blobs = [[-18, -0.92, 22], [18, -0.98, 24], [2, -1.06, 24], [-30, -0.82, 15], [30, -0.86, 16], [-8, -0.8, 16], [10, -0.78, 16]];
  for (const [bx, by, r] of blobs) { const rr = r * bl; for (let i = 0; i < 46 * bl; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * rr; g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(Math.round(bx * gr + Math.cos(a) * d * 1.2), Math.round(by * H + Math.sin(a) * d * 0.85), 3, 3); } }
  if (bl > 0.8) for (let i = 0; i < 12; i++) { const px = (R() - 0.5) * 70, ph = (t * 14 + R() * 60) % 80; g.fillStyle = cols[i % 5]; g.fillRect(Math.round(px + Math.sin(t * 2 + i) * 5), Math.round(-H * 0.8 + ph), 2, 2); }
  g.restore();
}
export function drawToyCar(g, x, y, scale, dir, rot = 0, hurt = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(dir * scale, scale);
  const R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  R(-7, -5, 14, 4, hurt > 0 ? '#ff8a8a' : '#e23d3d'); R(-4, -9, 8, 4, '#c42a2a'); R(-3, -8, 6, 3, '#cfeaff'); R(5, -5, 2, 2, '#ffe27a'); R(-7, -4, 14, 1, '#8a1d1d');
  R(-6, -2, 4, 4, '#15131a'); R(2, -2, 4, 4, '#15131a'); R(-5, -1, 2, 2, '#9a9aa5'); R(3, -1, 2, 2, '#9a9aa5');
  g.restore();
}
