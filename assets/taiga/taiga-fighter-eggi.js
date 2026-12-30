// EGGI: engelachtige vechtster. J = 7-hit combo, K = Feather Dash, U = Ribbon Bind, I = Wing Spiral (anti-air), O = Seraph Lullaby (150%+).
// Alle poses gebruiken haar eigen onderdelen (haar, vleugels, romp, rok). Uitgestrekte mouw en been zijn bijgetekend in dezelfde stijl.
import * as X from './taiga-fighter-pix.js';
const { clamp, mix, ease } = X;
const mv = (anim, damage, kb, ang, lift, x, y, w, h, extra = {}) => ({ anim, dmg: damage, kb, ang, lift, hit: { x, y, w, h }, t: [0.07, 0.08, 0.14], chainWindow: 0.55, lunge: 56, sfx: lift ? 'punchHeavy' : 'punch', slide: true, fxp: lift ? 2 : 1, ...extra });
export const EGGI_MOVES = {
  eg1: mv('egSlap', 3, 12, 8, 0, 0, -36, 34, 22), eg2: mv('egPalm', 3, 12, 8, 0, 0, -36, 32, 24),
  eg3: mv('egHair', 4, 14, 8, 0, -4, -50, 40, 36), eg4: mv('egKnee', 3, 12, 8, 0, 0, -30, 28, 26),
  eg5: mv('egWing', 4, 14, 8, 0, -4, -50, 36, 34), eg6: mv('egSpin', 4, 16, 10, 0, -18, -30, 52, 22, { sfx: 'kickHeavy' }),
  eg7: mv('egAxe', 9, 190, 80, 240, -4, -54, 36, 54, { t: [0.11, 0.1, 0.24], lunge: 60, sfx: 'kickHeavy' }),
  egDash: mv('egDash', 11, 165, 45, 180, -10, -36, 44, 32, { t: [0.12, 0.3, 0.2], lunge: 90, drive: 260, slide: false, sfx: 'kickHeavy' }),
  egAscent: mv('egAscent', 12, 185, 84, 250, -16, -64, 40, 66, { t: [0.08, 0.22, 0.26], lunge: 34, slide: false, sfx: 'kickHeavy' }),
};

/* ---------------- poses ---------------- */
// r = romp leunt, hd = hoofd, hx/hy = hoofd vooruit/omlaag, wg = vleugelhoek, ws = vleugelschaal, hr = haar zwaait (+ = naar voren), arm = [hoek, lengte] (0 = naar voren, - = omhoog), arm2, leg = [hoek, lengte], by = lichaam omlaag, spin = hele draai, sx = smalte
const N = { r: 0, hd: 0, hx: 0, hy: 0, wg: 0, ws: 1, hr: 0, a: 1.45, al: 0, b: 1.45, bl: 0, l: 1.4, ll: 0, by: 0, spin: 0, sx: 1, s1: 0, u1: 0, s2: 0, u2: 0 };   // s = voet naar voren, u = voet omhoog (beide pijpen)
const P = (o) => ({ ...N, ...o });
const ATK = {   // [opzet, raak]
  egSlap: [P({ r: -0.12, a: -2.4, al: 26, hr: -0.1, wg: -0.2 }), P({ r: 0.2, a: 0.1, al: 40, hr: 0.18, wg: 0.25, hx: 3 })],
  egPalm: [P({ r: -0.18, a: 0.5, al: 14, b: 0.7, bl: 12, by: 3 }), P({ r: 0.22, a: -0.05, al: 40, b: 0.2, bl: 34, hr: 0.2, hx: 4, wg: 0.3 })],
  egHair: [P({ r: -0.3, hr: -0.45, hd: -0.2, wg: -0.3 }), P({ r: 0.3, hr: 2.05, hd: 0.25, hx: 6, wg: 0.4 })],
  egKnee: [P({ r: -0.1, by: 5, l: 1.2, ll: 26, a: 2.2, al: 24 }), P({ r: -0.2, l: -0.1, ll: 40, a: 2.6, al: 30, by: -5, hr: -0.3, wg: 0.6 })],
  egWing: [P({ r: -0.35, hd: -0.3, hx: -4, wg: -0.7, ws: 1.2 }), P({ r: 0.4, hd: 0.3, hx: 10, hy: 3, wg: 0.9, ws: 1.9, hr: -0.35 })],
  egSpin: [P({ r: -0.1, sx: 0.45, l: 1.0, ll: 24, hr: 0.5, wg: -0.4 }), P({ r: -0.3, l: 0.05, ll: 58, a: 3.0, al: 28, hr: -0.6, wg: 0.5 })],
  egAxe: [P({ r: -0.3, by: 6, l: -1.2, ll: 50, wg: 0.8, ws: 1.5 }), P({ r: 0.25, l: 0.75, ll: 60, a: 2.8, al: 30, wg: -0.6, ws: 1.5, hr: -0.5, by: -4 })],
  egDash: [P({ r: -0.2, by: 5, wg: -0.8, ws: 1.5 }), P({ r: 0.75, hd: -0.45, hx: 8, hy: 5, wg: 1.2, ws: 2.1, hr: -0.75, a: 2.9, al: 28, l: 2.5, ll: 34 })],
  egAscent: [P({ by: 9, r: 0.15, wg: -0.9, ws: 1.6, hr: -0.3 }), P({ r: -0.25, a: -1.45, al: 42, wg: 0.7, ws: 2.2, hr: 0.35, l: 1.0, ll: 30, hd: -0.2 })],
  egRibbon: [P({ r: -0.2, a: -2.7, al: 30, wg: -0.2 }), P({ r: 0.2, a: -0.1, al: 40, hr: 0.2, hx: 3 })],
  egCast: [P({ r: -0.2, a: -1.2, al: 30, b: -1.9, bl: 26 }), P({ r: -0.05, a: -1.0, al: 40, b: -2.1, bl: 36, wg: 0.6, ws: 1.8 })],
};
const lerpP = (p, q, u) => { const o = {}; for (const k in p) o[k] = mix(p[k], q[k], u); return o; };
export function eggiPose(anim, t) {
  if (ATK[anim]) {
    const [w, h] = ATK[anim], hold = anim === 'egDash' ? 0.42 : anim === 'egAscent' ? 0.34 : anim === 'egRibbon' || anim === 'egCast' ? 0.42 : 0.17;
    let q = t < 0.04 ? lerpP(N, w, ease(t / 0.04)) : t < 0.09 ? lerpP(w, h, ease((t - 0.04) / 0.05)) : t < hold ? { ...h } : lerpP(h, N, ease((t - hold) / 0.14));
    if (anim === 'egSpin' && t > 0.04 && t < 0.2) q.sx = Math.max(0.3, Math.abs(Math.cos((t - 0.04) * 26)));      // rokdraai
    if (anim === 'egAxe') q.spin = -Math.PI * 2 * ease((t - 0.03) / 0.17);                                     // salto
    if (anim === 'egAscent') q.sx = t > 0.08 && t < 0.3 ? Math.max(0.35, Math.abs(Math.cos(t * 24))) : 1;
    if (anim === 'egAxe' && t > 0.3) q.spin = 0;
    return q;
  }
  const s = Math.sin(t * 3);
  if (anim === 'run' || anim === 'dash') { const c = Math.sin(t * 15); return P({ r: 0.22, hr: -0.3 - c * 0.07, by: -Math.abs(c) * 4, wg: c * 0.25, hd: -0.1, s1: c * 21, u1: Math.max(0, Math.cos(t * 15)) * 11, s2: -c * 21, u2: Math.max(0, -Math.cos(t * 15)) * 11 }); }
  if (anim === 'jump') return P({ r: -0.08, hr: 0.22, wg: -0.5 + Math.sin(t * 30) * 0.4, ws: 1.35, by: -3, s1: 15, u1: 13, s2: -13, u2: 5 });
  if (anim === 'fall') return P({ r: 0.05, hr: -0.28, wg: Math.sin(t * 22) * 0.6, ws: 1.35, s1: 10 + Math.sin(t * 9) * 2, u1: 4, s2: -14 - Math.sin(t * 9) * 2, u2: 2 });
  if (anim === 'land' || anim === 'crouch') return P({ by: 7, wg: 0.3 });
  if (anim === 'hit' || anim === 'knockback') return P({ r: -0.4, hd: -0.25, hr: 0.35, wg: 0.6 });
  if (anim === 'block' || anim === 'shield') return P({ r: -0.05, wg: 1.25, ws: 2.2, hx: -2 });
  if (anim === 'victory') { const b = Math.abs(Math.sin(t * 5)); return P({ by: b * 4, r: 0.1, hd: 0.12 + s * 0.05, a: 0.85, al: 26, b: 2.3, bl: 24, wg: b * 0.7, ws: 1.25, hr: s * 0.1 }); }   // kleine buiging
  return P({ by: s > 0.3 ? 1 : 0, hr: s * 0.035, wg: Math.sin(t * 1.7) > 0.86 ? Math.sin(t * 26) * 0.35 : 0 });
}

/* ---------------- onderdelen ---------------- */
const IMG = {};
if (typeof Image !== 'undefined') for (const n of ['hair', 'skirt', 'torso', 'torso-b', 'head', 'wing']) { IMG[n] = new Image(); IMG[n].src = new URL(`./eggi-${n}.png`, import.meta.url).href; }
const OX = 38, OY = 145, NECK = [38, 64], SH = [38, 68], HIP = [39, 108], WING = [29, 30], ROOT = [32, 46], PX = 130, PY = 210, BW = 260, BH = 240;
let buf = null;
const C = { line: '#5f5454', d: '#c9bebb', m: '#e4dad7', l: '#f7f1ef', w: '#fdfbfb', pk: '#f2dedd' };
/** een hele broekspijp uit haar eigen tekening: per rij verschoven, zodat hij van heup tot voet meezwaait */
let shade = null;
function pant(q, by, swing, lift, dark) {
  if (dark && !shade) { shade = document.createElement('canvas'); shade.width = 67; shade.height = 146; const c = shade.getContext('2d'); c.drawImage(IMG.skirt, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(95,80,95,.22)'; c.fillRect(0, 0, 67, 146); }
  const src = dark ? shade : IMG.skirt, top = 108, h = 38;
  for (let i = 0; i < h; i++) {
    const k = i / (h - 1), x0 = i < 14 ? 32 : 22, w = 56 - x0;                         // bovenaan zonder het flapje dat opzij hangt
    const y = Math.round(top + by * (1 - k) + i * (h - lift) / h), dx = Math.round(swing * Math.pow(k, 1.15));
    q.drawImage(src, x0, top + i, w, 1, Math.round(39 + (x0 - 39) * 0.74) + dx, y, Math.round(w * 0.74), 2);
  }
}
/** wijde mouw met kanten rand en klein handje */
function sleeve(q, sx, sy, a, len, dark) {
  if (len < 3) return;
  const cx = Math.cos(a), cy = Math.sin(a), ex = sx + cx * len, ey = sy + cy * len;
  const s = cx < 0 ? -1 : 1, nx = -cy * s, ny = cx * s;                        // n wijst altijd naar de onderkant
  const poly = (pts, c) => { q.fillStyle = c; q.beginPath(); pts.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](Math.round(x), Math.round(y))); q.closePath(); q.fill(); };
  // klokmouw: smal bij de schouder, wijd en licht hangend bij de pols
  const at = (k, side, grow) => { const w = 4 + 6 * Math.pow(k, 1.7) + grow, sag = side > 0 ? k * k * 4 : 0; return [sx + cx * len * k + nx * (w + sag) * side, sy + cy * len * k + ny * (w + sag) * side]; };
  const shape = (grow, k0 = 0, k1 = 1) => { const K = [0, 0.25, 0.5, 0.72, 0.88, 1].map((u) => k0 + (k1 - k0) * u); return [...K.map((k) => at(k, -1, grow)), ...[...K].reverse().map((k) => at(k, 1, grow))]; };
  X.disc(q, C.line, ex + cx * 3, ey + cy * 3, 4.4); X.disc(q, '#fbe9e4', ex + cx * 3, ey + cy * 3, 3); // handje uit de mouw
  X.disc(q, C.line, sx, sy, 5.8); poly(shape(1.7), C.line); X.disc(q, dark ? C.d : C.l, sx, sy, 4);
  poly(shape(0), dark ? C.d : C.l);
  poly([at(0.2, 1, -1), at(0.55, 1, -1), at(0.97, 1, -1), at(0.97, 0.25, 0), at(0.55, 0.3, 0)], dark ? '#b7abaa' : C.m); // plooi onderin
  X.line(q, dark ? C.m : C.w, ...at(0.12, -0.45, 0), ...at(0.7, -0.55, 0), 2);                                           // licht bovenop
  // ruchesrand, zelfde als haar jurk
  const top = at(1, -1, 0), bot = at(1, 1, 0);
  for (let i = 0; i <= 4; i++) { const x = mix(top[0], bot[0], i / 4), y = mix(top[1], bot[1], i / 4); X.disc(q, C.line, x + cx * 1.5, y + cy * 1.5, 3.6); }
  for (let i = 0; i <= 4; i++) { const x = mix(top[0], bot[0], i / 4), y = mix(top[1], bot[1], i / 4); X.disc(q, dark ? C.d : C.w, x + cx * 0.5, y + cy * 0.5, 2.2); }
  X.line(q, C.m, ...at(0.82, -0.9, 0), ...at(0.82, 0.9, 0), 2);
}
/** been in haar wijde witte broekspijp: loopt naar de zoom uit, slofje piept eronderuit */
function leg(q, sx, sy, a, len) {
  if (len < 3) return;
  const cx = Math.cos(a), cy = Math.sin(a), ex = sx + cx * len, ey = sy + cy * len, nx = -cy, ny = cx;
  const fx = ex + cx * 3, fy = ey + cy * 3;
  X.disc(q, C.line, fx, fy, 6); X.disc(q, C.pk, fx, fy, 4.4); X.disc(q, C.w, fx - 1, fy - 1, 1.6);
  const poly = (pts, c) => { q.fillStyle = c; q.beginPath(); pts.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](Math.round(x), Math.round(y))); q.closePath(); q.fill(); };
  const at = (k, o) => [mix(sx, ex, k) + nx * o, mix(sy, ey, k) + ny * o];
  X.disc(q, C.line, sx, sy, 8); poly([at(0, -8), at(0.5, -8.4), at(1, -11.5), at(1.04, 0), at(1, 11.5), at(0.5, 8.4), at(0, 8)], C.line);
  X.disc(q, C.l, sx, sy, 6.4); poly([at(0, -6.4), at(0.5, -6.8), at(0.96, -9.7), at(0.98, 9.7), at(0.5, 6.8), at(0, 6.4)], C.l);
  X.line(q, C.w, ...at(0.1, -2), ...at(0.92, -4), 3); X.line(q, C.m, ...at(0.15, 4), ...at(0.93, 6), 2);
  X.line(q, C.pk, ...at(0.9, -8), ...at(0.9, 8), 2);
}
function compose(p, t, anim) {
  if (!buf) { buf = document.createElement('canvas'); buf.width = BW; buf.height = BH; }
  const q = buf.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, BW, BH); q.imageSmoothingEnabled = false;
  const by = Math.round(p.by);
  const turn = (px, py, a) => { q.translate(px, py); q.rotate(a); q.translate(-px, -py); };
  q.translate(PX - OX, PY - OY);
  if (p.spin) turn(39, 90, p.spin);
  const upper = () => { q.translate(0, by); turn(HIP[0], HIP[1], p.r); };
  // achterste arm
  q.save(); upper(); sleeve(q, SH[0] + 4, SH[1] + 2, p.b, p.bl, true); q.restore();
  // haar: per strook verschoven, zodat de golven meedeinen en naar voren kunnen zwiepen
  q.save(); upper();
  if (p.hr > 0.8) { /* haarzweep: hele bos zwaait om de haarwortel naar voren, achter/over haar hoofd */ }
  else { for (let y = 0; y < 146; y += 2) { const k = clamp((y - ROOT[1]) / 85, 0, 1), dx = Math.round(-Math.sin(p.hr) * k * k * 26 + Math.sin(t * 4 + y * 0.09) * k * (anim === 'idle' ? 1 : 2.2)); q.drawImage(IMG.hair, 0, y, 67, 2, dx, y - Math.round(Math.abs(p.hr) * k * 6), 67, 2); } }
  q.restore();
  // benen en rok
  if (p.ll > 3) { pant(q, Math.min(0, by), -5, 0, true); leg(q, HIP[0] + 1, HIP[1] + by + 4, p.l, p.ll); }      // trap: standbeen + trapbeen
  else if (p.s1 || p.u1 || p.s2 || p.u2) { pant(q, by, p.s2, p.u2, true); pant(q, by, p.s1, p.u1, false); }          // lopen en springen: beide hele benen
  else { const squash = (38 - Math.max(0, by)) / 38; q.save(); q.translate(0, OY); q.scale(1, squash); q.translate(0, -OY); q.drawImage(IMG.skirt, 0, 0); q.restore(); }
  q.save(); upper();
  q.drawImage(IMG[p.al > 3 ? 'torso-b' : 'torso'], 0, 0);
  q.save(); q.translate(Math.round(p.hx), Math.round(p.hy)); turn(NECK[0], NECK[1], p.hd); q.drawImage(IMG.head, 0, 0);
  q.save(); q.translate(WING[0], WING[1]); q.rotate(-p.wg); q.scale(p.ws, p.ws); q.translate(-WING[0], -WING[1]); q.drawImage(IMG.wing, 0, 0); q.restore(); q.restore();
  if (p.hr > 0.8) { q.save(); turn(ROOT[0] + 6, ROOT[1] - 12, -p.hr * 1.25); q.drawImage(IMG.hair, 0, 0); q.restore(); }
  sleeve(q, SH[0], SH[1], p.a, p.al, false);
  q.restore();
  return buf;
}

/* ---------------- VFX ---------------- */
const PEARL = ['#b9a6c9', '#ffe9f2', '#ffffff'], ROSE = ['#d98ca6', '#ffc4d6', '#ffffff'], FEA = ['#8d8290', '#f4eef2', '#c9bebb'];
const feathers = (g, x, y, u, n, sp, seed = 0) => { if (u <= 0 || u >= 1) return; for (let i = 0; i < n; i++) { const a = (i * 2.399 + seed) % 6.283, v = sp * (0.35 + ((i * 7) % 9) / 13) * Math.sqrt(u); X.feather(g, x + Math.cos(a) * v + Math.sin(u * 9 + i) * 3, y + Math.sin(a) * v * 0.7 + u * u * 26, a + u * 5 + i, 7 - u * 3, FEA); } };
function attackFx(g, anim, t, x, y, dir) {
  if (!ATK[anim] || anim === 'egRibbon' || anim === 'egCast' || t < 0.05 || t > 0.55) return;
  const u = clamp((t - 0.055) / 0.07, 0, 1), f = clamp((t - 0.09) / 0.28, 0, 1);
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1);
  const sw = (cx, cy, r, a0, a1, th, cols = ROSE, sy) => { if (t < 0.22) X.smear(g, cx, cy, r, a0 + (a1 - a0) * Math.max(0, f * 2.2 - 0.3), a0 + (a1 - a0) * u, th * (1 - f * 0.7), cols, sy); };
  const hit = (hx, hy, r) => { X.burst(g, hx, hy, (t - 0.085) / 0.16, r, [ROSE[0], ROSE[1]]); if (f > 0 && f < 1) for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.5; X.spark4(g, hx + Math.cos(a) * r * (1 + f), hy + Math.sin(a) * r * (1 + f), Math.round(3 * (1 - f)), PEARL[i % 3]); } };
  if (anim === 'egSlap') { sw(2, -30, 24, -2.3, 0.3, 7); hit(27, -33, 9); }
  else if (anim === 'egPalm') { hit(28, -34, 11); if (t < 0.3) for (let i = 0; i < 3; i++) X.ring(g, PEARL[i % 2], 24 + f * 14 + i * 4, -33, 3 + i * 2 + f * 3, 8 + i * 4 + f * 6, 1, 0, 0, -1.4, 1.4); X.heart(g, 30 + f * 16, -46 - f * 8, 4 * (1 - f), ROSE[0], ROSE[2]); }
  else if (anim === 'egHair') { sw(0, -30, 36, -3.3, 0.35, 13, PEARL); sw(0, -30, 28, -3.0, 0.1, 5, ROSE); hit(34, -24, 13); }
  else if (anim === 'egKnee') { sw(0, -18, 22, 1.7, -0.7, 8, PEARL); hit(19, -30, 11); }
  else if (anim === 'egWing') { sw(4, -34, 24, -2.6, 0.6, 9, PEARL); hit(24, -38, 13); feathers(g, 20, -40, f, 7, 30); }
  else if (anim === 'egSpin') { if (t < 0.24) { X.ring(g, ROSE[0], 0, -18, 34, 9, 2, 0, 0, t * 30, t * 30 + 4.6); X.ring(g, PEARL[2], 0, -19, 30, 7, 1, 0, 0, t * 30 + 2, t * 30 + 5); X.ring(g, ROSE[1], 0, -26, 24, 6, 1, 0, 0, t * 30 + 3, t * 30 + 6); } hit(30, -18, 10); hit(-28, -18, 7); }
  else if (anim === 'egAxe') { sw(0, -28, 34, -3.0, 0.9, 13, ROSE); sw(0, -28, 24, -3.4, 0.4, 5, PEARL); hit(24, -16, 16); feathers(g, 22, -20, f, 10, 44, 2); if (t > 0.1 && f < 1) for (let i = -3; i <= 3; i++) X.line(g, PEARL[i & 1], 24 + i * 4, -1, 24 + i * (5 + f * 6), -2 - (8 - Math.abs(i) * 2) * (1 - f), 1); }
  else if (anim === 'egDash') { if (t < 0.46) { for (let i = 0; i < 6; i++) { const yy = -46 + i * 8 + (i % 2) * 2; X.line(g, i % 2 ? PEARL[2] : ROSE[1], -18 - ((t * 190 + i * 17) % 34), yy, -40 - ((t * 190 + i * 17) % 34) - i * 2, yy, i % 2 ? 1 : 2); }
      for (let i = 0; i < 9; i++) { const k = (t * 3.2 + i / 9) % 1; X.feather(g, -8 - k * 62, -30 + Math.sin(i * 2.6) * 18 + k * 14, 3.1 + Math.sin(k * 8 + i), 9 - k * 5, FEA); }
      X.ring(g, ROSE[1], 16, -28, 10, 24, 2, 0, 0, -1.5, 1.5); X.ring(g, PEARL[2], 20, -28, 9, 20, 1, 0, 0, -1.4, 1.4); } if (t > 0.1) hit(28, -28, 15); }
  else if (anim === 'egAscent') { const h = 76 * ease((t - 0.07) / 0.18), al = 1 - ease((t - 0.34) / 0.2); if (al > 0) { g.globalAlpha = al; for (let j = 0; j < h; j += 3) { const ph = j * 0.17 - t * 30, w = 11 + j * 0.13; X.px(g, ROSE[0], Math.cos(ph) * w, -j, 4, 3); X.px(g, PEARL[1], Math.cos(ph + 3.14) * w, -j, 4, 3); if (j % 9 === 0) X.spark4(g, Math.cos(ph + 1.5) * (w + 5), -j - 4, 2, '#ffffff'); }
        for (let i = 0; i < 7; i++) X.feather(g, Math.cos(i * 0.9 + t * 18) * (18 + i), -h * (i / 7) - 6, i + t * 14, 8, FEA); g.globalAlpha = 1; } hit(4, -66, 14); }
  g.restore();
}
/** strik (projectiel van U en finisher) */
export function ribbon(g, x, y, s, spin = 0) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(spin);
  for (const [dx, sc] of [[-1, 1], [1, 1]]) { X.disc(g, C.line, dx * s * 0.75, -s * 0.12, s * 0.62); X.disc(g, C.l, dx * s * 0.75, -s * 0.12, s * 0.62 - 1); X.disc(g, C.pk, dx * s * 0.65, -s * 0.12, s * 0.25);
    X.line(g, C.line, dx * s * 0.2, s * 0.1, dx * s * 0.8, s * 1.25, Math.max(3, s * 0.38)); X.line(g, C.w, dx * s * 0.2, s * 0.1, dx * s * 0.75, s * 1.15, Math.max(1, s * 0.38 - 2)); }
  X.disc(g, C.line, 0, 0, s * 0.34); X.disc(g, C.w, 0, 0, s * 0.34 - 1); g.restore();
}
function auras(g, anim, t, x, y, dir, act) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1);
  if (act && act.kind === 'ribbon' && act.r !== undefined) { for (let i = 1; i < 8; i++) { const xx = act.r - i * 7; if (xx < 14) break; X.spark4(g, xx, -32 + Math.sin(i * 1.4 + t * 26) * 4, i % 3 ? 1 : 2, i % 2 ? ROSE[1] : '#ffffff'); } ribbon(g, act.r, -32 + Math.sin(t * 22) * 2, 7, Math.sin(t * 30) * 0.25); }
  if (anim === 'egRibbon' && t < 0.14) for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * 20, r = 16 * (1 - t / 0.14) + 3; X.spark4(g, -6 + Math.cos(a) * r, -48 + Math.sin(a) * r, 2, PEARL[i % 3]); }
  g.restore();
}

export function drawEggi(g, anim, animT, x, y, dir, o = {}) {
  if (!IMG.wing?.complete || !IMG.wing.naturalWidth) return;
  const p = eggiPose(anim, animT), body = o.body || {}, b = compose(p, animT, anim);
  const lunge = ATK[anim] && anim !== 'egAscent' ? (animT < 0.05 ? -2 * ease(animT / 0.05) : animT < 0.09 ? mix(-2, 4, (animT - 0.05) / 0.04) : 4 * (1 - ease((animT - 0.14) / 0.14))) : 0;
  g.save(); g.translate(x + (o.dx || 0) + lunge * dir, y); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(20, -8); g.rotate(-Math.PI / 2); }
  g.imageSmoothingEnabled = false; g.scale(p.sx / 3, 1 / 3); g.drawImage(b, -PX - 1, -PY);
  g.restore();
  if (!o.ghost) attackFx(g, anim, animT, x + lunge * dir, y, dir);
  auras(g, anim, animT, x, y, dir, body.act && body.act.type === 'eggi' ? body.act : null);
}

/* ---------------- besturing ---------------- */
import { eggiCineMethods } from './taiga-fighter-eggi-fin.js';
export const eggiMethods = {
  ...eggiCineMethods,
  eggiActions(f) {
    const I = f.in, a = f.act, free = !a;
    if (I.buf.fin && free) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    if (I.buf.sk1 && free && !(f.cd.egU > 0)) { delete I.buf.sk1; f.cd.egU = 7; f.act = { type: 'eggi', kind: 'ribbon', anim: 'egRibbon', t: 0 }; this.emit('sfx', 'wrath'); return; }
    if (I.buf.sk2 && free && !(f.cd.egI > 0)) { delete I.buf.sk2; f.cd.egI = 6; this.startMove(f, 'egAscent'); f.vy = -250; f.grounded = false; return; }
    if (I.buf.kick && free && !(f.cd.egK > 0)) { delete I.buf.kick; f.cd.egK = 4; this.startMove(f, 'egDash'); return; }
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    f.egStep = this.time - (f.egLast ?? -9) < 0.9 ? ((f.egStep || 0) + 1) % 7 : 0; f.egLast = this.time;
    this.startMove(f, 'eg' + (f.egStep + 1));
  },
  eggiAct(f, a, dt) {                                  // U: Ribbon Bind — de strik vliegt uit en bindt de eerste die hij raakt
    const T = (a.t += dt), d = f.dir, fx = this.fx;
    if (f.grounded) f.vx = 0;
    if (T < 0.1) return;
    if (a.done) { if (T > a.done + 0.14) f.act = null; return; }
    a.r = 16 + (T - 0.1) * 330;
    const v = this.enemies(f).find((o) => !o.invuln && !o.held && (o.x - f.x) * d > 0 && Math.abs(Math.abs(o.x - f.x) - a.r) < 12 && Math.abs(o.y - f.y) < 28);
    if (v) { this.cancelAct(v); v.act = null; v.damage = Math.min(200, v.damage + 8); v.stun = 1.1; v.stunKind = 'dizzy'; v.hitstun = 0; v.vx = 0; a.done = T; a.r = undefined; this.freeze = 0.09; fx.shake = 4; fx.burst(v.x, v.y - 24, '#ffc4d6', 18, 130, 0.4, 2, 180); fx.ring(v.x, v.y - 24, '#ffffff', 3, 22, 0.25, 1); fx.text('BOUND!', v.x, v.y - 48, { color: '#ffc4d6', size: 8, vy: -24, life: 0.8 }); this.emit('sfx', 'punchHeavy'); this.checkKO(v, f); }
    else if (a.r > 180) { a.done = T; a.r = undefined; }
  },
};
