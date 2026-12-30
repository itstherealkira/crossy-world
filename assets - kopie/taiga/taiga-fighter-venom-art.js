// Taiga · THE LAST NIGHT — Venom sprite art (procedural pixel art on the same rasterizer as Kael and Ase).
// Design follows the reference: chibi proportions, big head, dark hair with a high ponytail + hair tie, side fringe,
// large dark-purple eye, black basketball jersey with the number 23, black shorts, wristband, socks and sneakers.
// Variants recolour the clothing accents; a skin may also set hair/hairM/hairL (the red-haired variant does).
// Face, eyes, skin and proportions are identical in both. Side profile, facing right.
import { Pix, blitSprite, BASE } from './taiga-fighter-kael-art.js';
import { redFrame } from './taiga-fighter-venom-red.js';

export const VENOM_SKINS = [
  { id: 'red', name: 'RED HAIR #23', acc: '#8442c8', accD: '#5a2a90', accL: '#d9c4fa', fx: '#ff3a4a', fxL: '#ffb0b8', ball: '#e0263c',
    hair: '#96161e', hairM: '#bc2226', hairL: '#e13e32' },   // red-haired character: own hair colours, purple clothing accents
  { id: 'green', name: 'GREEN & BLACK', acc: '#27d466', accD: '#0f8a3c', accL: '#9dffbc', fx: '#3dff86', fxL: '#c2ffd8' },
];
const C = {
  line: '#08070c', skin: '#f3c9ad', skinD: '#cf9d84', hair: '#1c1322', hairM: '#2c2034', hairL: '#4d3b58',
  eye: '#2a1838', eyeL: '#7c5aa0', white: '#f6f2fb', jersey: '#17141d', jerseyL: '#2a2533', short: '#15121b', shortL: '#262130',
  sock: '#17141d', shoe: '#17141d', shoeL: '#2d2838',
};
const dirv = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const mix = (a, b, u) => a + (b - a) * u;
const cl = (u) => Math.max(0, Math.min(1, u));
const s = Math.sin;
const GLYPH = { 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'] };

/** the basketball (art px) */
export function paintBall(p, x, y, r, spin, fx) {
  if (fx) p.disc(x, y, r + 1.6, fx.ball || fx.acc);
  p.disc(x, y, r, '#e8812c'); p.disc(x - r * 0.25, y - r * 0.25, r * 0.55, '#f6a85a');
  p.seg(x - r, y, x + r, y, 1, 1, '#3a1c0c'); p.seg(x, y - r, x, y + r, 1, 1, '#3a1c0c');
  p.seg(x + Math.cos(spin) * r * 0.8, y + Math.sin(spin) * r * 0.8, x - Math.cos(spin) * r * 0.8, y - Math.sin(spin) * r * 0.8, 0.9, 0.9, '#3a1c0c');
}

export function paintVenom(p, P, sk, mirror) {
  const bob = P.bob, hip = [P.hipX, -21 + bob], lean = P.lean;
  const sh = [hip[0] + lean, hip[1] - 12 + (P.crouchT || 0)];
  const hd = [sh[0] + lean * 0.3 + P.head * 2, sh[1] - 10];
  const shF = [sh[0] + 1.5, sh[1] + 1], shB = [sh[0] - 2, sh[1] + 1];
  const hands = {};
  const arm = (st, a1, a2, far, key) => {
    const e = add(st, dirv(a1, 6.5)), h = add(e, dirv(a2, 6));
    const skin = far ? C.skinD : C.skin;
    p.seg(st[0], st[1], e[0], e[1], 4.4, 3.8, skin); p.seg(e[0], e[1], h[0], h[1], 3.8, 3.2, skin);
    if (!far) p.seg(mix(e[0], h[0], 0.55), mix(e[1], h[1], 0.55), mix(e[0], h[0], 0.9), mix(e[1], h[1], 0.9), 4.6, 4.4, sk.acc);       // wristband
    else p.seg(mix(e[0], h[0], 0.55), mix(e[1], h[1], 0.55), mix(e[0], h[0], 0.8), mix(e[1], h[1], 0.8), 4.2, 4, sk.accD);
    p.disc(h[0] + (h[0] - e[0]) * 0.12, h[1] + (h[1] - e[1]) * 0.12, 2.5, skin);
    hands[key] = h; return h;
  };
  const leg = (a1, a2, far, ox) => {
    const h = [hip[0] + ox, hip[1] + 1], knee = add(h, dirv(a1, 8)), ank = add(knee, dirv(a2, 7.5));
    const skin = far ? C.skinD : C.skin;
    p.seg(h[0], h[1], knee[0], knee[1], 4.6, 4, skin); p.seg(knee[0], knee[1], ank[0], ank[1], 4, 3.4, skin);
    const m0 = [mix(knee[0], ank[0], 0.45), mix(knee[1], ank[1], 0.45)];
    p.seg(m0[0], m0[1], ank[0], ank[1], 4.2, 4.2, far ? '#0f0c14' : C.sock);                                                    // sock
    p.seg(m0[0], m0[1], mix(m0[0], ank[0], 0.28), mix(m0[1], ank[1], 0.28), 4.4, 4.4, far ? sk.accD : sk.acc);                  // sock band
    const dx = ank[0] - knee[0], dy = ank[1] - knee[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, fx = -uy, fy = ux;   // foot points forward (perpendicular, right side)
    const f0 = [ank[0] + ux * 0.5, ank[1] + uy * 0.5], toe = [f0[0] + (ux < 0.5 ? 6 : 0) + fx * 0, f0[1]];
    const sole = far ? '#0f0c14' : C.shoe;
    if (Math.abs(uy) > 0.5) {                                                                                                  // standing / hanging foot
      p.poly([[ank[0] - 2.8, ank[1] - 2], [ank[0] + 1, ank[1] - 2.4], [ank[0] + 5.8, ank[1] + 0.2], [ank[0] + 6.2, ank[1] + 2.4], [ank[0] - 2.8, ank[1] + 2.4]], sole);
      p.poly([[ank[0] + 1, ank[1] - 0.5], [ank[0] + 5.8, ank[1] + 0.2], [ank[0] + 6.2, ank[1] + 2.4], [ank[0] + 1, ank[1] + 2.4]], far ? sk.accD : sk.acc);
      p.rect(ank[0] - 3, ank[1] + 1.8, 9.4, 1, far ? sk.accD : sk.accL);
    } else {                                                                                                                   // foot of a horizontal leg (kick)
      const sgn = ux >= 0 ? 1 : -1;
      p.poly([[ank[0], ank[1] - 2.6], [ank[0] + sgn * 5, ank[1] - 2.6], [ank[0] + sgn * 5.6, ank[1] + 1.6], [ank[0], ank[1] + 2.6]], sole);
      p.rect(ank[0] + (sgn > 0 ? 3 : -5.6), ank[1] - 2.6, 2.6, 4.2, sk.acc);
    }
  };
  const ponyWag = P.wind * 4 + s(P.t * 5) * 0.8 * (0.4 + P.wind);

  // ---------------- back layer
  const hb = arm(shB, P.aB, P.aB2, true, 'B');
  if (P.ballB) paintBall(p, hb[0] + 1, hb[1] - 3, 5.2, P.spin || 0, P.fx ? sk : null);
  leg(P.lB, P.lB2, true, -2);
  // ---------------- ponytail (behind everything but the head): rises from the tie, then streams down behind the back
  const tx = hd[0] - 6, ty = hd[1] - 10;
  p.poly([[tx + 1, ty + 1], [tx - 4 - ponyWag * 0.3, ty - 3], [tx - 9 - ponyWag * 0.6, ty + 4], [tx - 12 - ponyWag, ty + 14], [tx - 13 - ponyWag * 1.2, ty + 26], [tx - 10 - ponyWag * 1.3, ty + 35], [tx - 7 - ponyWag, ty + 31], [tx - 5 - ponyWag * 0.8, ty + 38], [tx - 2 - ponyWag * 0.5, ty + 28], [tx + 1, ty + 16], [tx + 3, ty + 6]], sk.hair || sk.hair || C.hair);
  p.poly([[tx - 3, ty + 2], [tx - 8 - ponyWag * 0.5, ty + 8], [tx - 10 - ponyWag * 0.9, ty + 20], [tx - 7 - ponyWag * 0.7, ty + 26], [tx - 4, ty + 14]], sk.hairM || sk.hairM || C.hairM);
  p.seg(tx - 5, ty + 6, tx - 8 - ponyWag * 0.9, ty + 24, 1.1, 1, sk.hairL || sk.hairL || C.hairL);
  // ---------------- body
  p.poly([[sh[0] - 5.5, sh[1] - 1], [sh[0] + 5.5, sh[1] - 1], [hip[0] + 6, hip[1] + 1], [hip[0] - 6.5, hip[1] + 1]], C.jersey);                    // jersey
  p.poly([[sh[0] - 5.5, sh[1] - 1], [sh[0] - 2.5, sh[1] - 1], [hip[0] - 2.5, hip[1] + 1], [hip[0] - 6.5, hip[1] + 1]], sk.acc);                       // accent side panel
  p.seg(sh[0] - 2.4, sh[1], hip[0] - 2.3, hip[1] + 1, 0.9, 0.9, C.white);                                                                           // piping
  p.seg(sh[0] - 5.4, sh[1] - 1, sh[0] - 6.5, sh[1] + 2, 1, 1, sk.accL);
  p.rect(sh[0] - 3.5, sh[1] - 2.2, 8, 1.6, sk.acc);                                                                                                 // neckline trim
  p.dot(Math.round(sh[0] + 3), Math.round(sh[1] + 1), C.white);                                                                                    // tiny logo
  // number 23 (digits mirrored + swapped when the sprite is flipped, so it reads correctly facing left)
  const digs = mirror ? ['3', '2'] : ['2', '3'], nx = sh[0] - 0.5, ny = Math.round(sh[1] + 3.5);
  digs.forEach((d, i) => { const gl = GLYPH[d]; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((mirror ? gl[r][2 - c] : gl[r][c]) === '1') p.dot(Math.round(nx) + i * 4 + c, ny + r, C.white); });
  p.poly([[hip[0] - 7, hip[1] - 0.5], [hip[0] + 7, hip[1] - 0.5], [hip[0] + 8.5, hip[1] + 7], [hip[0] - 8.5, hip[1] + 7]], C.short);                    // shorts
  p.poly([[hip[0] - 7, hip[1] - 0.5], [hip[0] - 3.5, hip[1] - 0.5], [hip[0] - 4, hip[1] + 7], [hip[0] - 8.5, hip[1] + 7]], sk.acc);
  p.seg(hip[0] - 3.6, hip[1], hip[0] - 4.1, hip[1] + 7, 0.9, 0.9, C.white);
  p.rect(hip[0] - 8.5, hip[1] + 6.2, 17, 1.1, sk.accL);                                                                                             // hem
  p.rect(hip[0] - 7, hip[1] - 0.6, 14, 1.2, C.jerseyL);
  leg(P.lF, P.lF2, false, 1.5);
  // ---------------- head
  paintHead(p, hd, P, sk, ponyWag);
  // ---------------- front arm
  const hf = arm(shF, P.aF, P.aF2, false, 'F');
  if (P.ball === 'handF') paintBall(p, hf[0] + (P.bdx || 0), hf[1] + (P.bdy ?? -4), P.br || 5.2, P.spin || 0, P.fx ? sk : null);
  else if (P.ball === 'handB') paintBall(p, hb[0] + (P.bdx || 0), hb[1] + (P.bdy ?? -4), P.br || 5.2, P.spin || 0, P.fx ? sk : null);
  else if (P.ball) paintBall(p, hip[0] + P.ball[0], hip[1] + P.ball[1], P.br || 5.2, P.spin || 0, P.fx ? sk : null);
  if (P.glow) { p.disc(hf[0], hf[1], P.glow, sk.fx); p.disc(hf[0], hf[1], P.glow * 0.5, sk.fxL); }
  return hands;
}

function paintHead(p, hd, P, sk, wag) {
  const [x, y] = hd;
  p.poly([[x - 6, y - 8], [x + 3, y - 10], [x + 8, y - 5], [x + 3, y + 7], [x - 7, y + 8], [x - 9, y]], sk.hair || sk.hair || C.hair);                                       // back hair mass
  // face
  p.poly([[x - 5, y - 6], [x + 5, y - 7], [x + 8.5, y - 2], [x + 9.6, y + 1], [x + 8.2, y + 2.4], [x + 8.4, y + 5], [x + 5, y + 8], [x - 2, y + 7.6], [x - 5.5, y + 3]], C.skin);
  p.poly([[x - 5.5, y + 3], [x - 2, y + 7.6], [x + 1, y + 7.8], [x - 2, y + 5]], C.skinD);
  // ear
  p.poly([[x - 5.5, y], [x - 3.5, y - 1.5], [x - 2.6, y + 1], [x - 3.6, y + 3.6], [x - 5.5, y + 3]], C.skinD); p.dot(Math.round(x - 4.2), Math.round(y + 1), C.skin);
  // eye: big dark-purple eye with a highlight
  p.rect(x + 3.2, y - 2.6, 4.2, 5.4, C.eye); p.rect(x + 3.2, y - 2.6, 2, 2, C.eyeL); p.dot(Math.round(x + 6), Math.round(y - 1.4), C.white); p.dot(Math.round(x + 4), Math.round(y + 1.8), C.eyeL);
  p.seg(x + 2.6, y - 3.2, x + 8.2, y - 2.6, 1.2, 1, C.line);
  p.dot(Math.round(x + 9), Math.round(y + 1), C.skinD);
  p.dot(Math.round(x + 6.5), Math.round(y + 5.4), C.skinD);
  // hair on top, side fringe over the forehead and a lock in front of the ear
  p.poly([[x - 8, y + 1], [x - 8, y - 6], [x - 3, y - 11], [x + 4, y - 11], [x + 9, y - 7], [x + 9.6, y - 3.6], [x + 6, y - 5], [x + 2.4, y - 3], [x - 1, y - 5.4], [x - 4, y - 3], [x - 5, y + 2]], sk.hair || sk.hair || C.hair);
  p.poly([[x + 2, y - 10], [x + 7, y - 8], [x + 8, y - 5.6], [x + 4, y - 7]], sk.hairL || sk.hairL || C.hairL);
  p.poly([[x - 3, y - 9.6], [x, y - 10.6], [x + 1, y - 8.4], [x - 2, y - 8]], sk.hairM || sk.hairM || C.hairM);
  p.seg(x - 3.4, y - 3, x - 2.4, y + 7, 1.6, 1.2, sk.hair || sk.hair || C.hair);
  // hair tie
  p.rect(x - 8, y - 12, 4, 2.4, sk.acc); p.dot(Math.round(x - 7), Math.round(y - 12), sk.accL);
}

/* ------------------------------------------------------------------ poses */
export function venomPose(anim, t) {
  const P = { ...BASE, ball: null, wind: 0, t, aF: 0.25, aF2: 0.5, aB: -0.2, aB2: 0.4, lF: 0.12, lF2: 0, lB: -0.12, lB2: 0 };
  const ph = (a, d) => cl((t - a) / d);
  const cycle = (w, k) => { P.lF = w * 0.9 * k; P.lB = -w * 0.9 * k; P.lF2 = w * 0.4 * k - 0.5 * k; P.lB2 = -w * 0.4 * k - 0.5 * k; P.bob = -Math.abs(w) * 1.3 * k; };
  switch (anim) {
    case 'idle': P.bob = s(t * 2.6) * 0.6; P.aF = 0.35; P.aF2 = 1.3; P.aB = -0.1; P.aB2 = 1.2; P.wind = 0.1 + s(t * 2) * 0.1; P.lF = 0.1; P.lB = -0.14; break;
    case 'stance': case 'victory': case 'win': P.aF = 0.5; P.aF2 = 1.9; P.aB = -0.4; P.aB2 = 1.7; P.lF = 0.4; P.lF2 = -0.1; P.lB = -0.35; P.lB2 = -0.2; P.bob = 1.2 + s(t * 3) * 0.5; P.lean = 1; P.wind = 0.3; if (anim !== 'stance') { P.aF = 3.0; P.aF2 = 3.0; P.aB = 0.4; P.aB2 = 1.4; P.bob = s(t * 4) * 0.6; } break;
    case 'walk': { const w = s(t * 9); P.lF = w * 0.55; P.lB = -w * 0.55; P.lF2 = w * 0.3 - 0.15; P.lB2 = -w * 0.3 - 0.15; P.aF = -w * 0.4; P.aF2 = 0.5; P.aB = w * 0.4; P.aB2 = 0.5; P.bob = -Math.abs(w) * 0.9; P.wind = 0.3; break; }
    case 'run': { const w = s(t * 14); P.lean = 3.5; cycle(w, 1); P.aF = -w * 0.8 - 0.2; P.aF2 = 1.3; P.aB = w * 0.8 - 0.2; P.aB2 = 1.3; P.wind = 1.2; break; }
    case 'jump': P.lF = 0.9; P.lF2 = -0.2; P.lB = -0.2; P.lB2 = -0.9; P.aF = 2.2; P.aF2 = 2.4; P.aB = -1.5; P.aB2 = -1.0; P.bob = -2; P.wind = 1; break;
    case 'fall': P.lF = 0.45; P.lF2 = -0.1; P.lB = -0.4; P.lB2 = -0.6; P.aF = 2.3; P.aF2 = 2.5; P.aB = -2.0; P.aB2 = -2.2; P.wind = 1.4 + s(t * 20) * 0.1; break;
    case 'land': P.bob = 4; P.lF = 1.0; P.lF2 = -0.4; P.lB = -0.6; P.lB2 = -1.2; P.aF = 0.9; P.aF2 = 1.2; P.aB = -0.9; P.aB2 = 0.6; P.wind = 0.5; break;
    case 'hurt': P.lean = -4; P.head = -1.2; P.aF = -0.9; P.aF2 = -0.3; P.aB = -1.7; P.aB2 = -1.2; P.lF = 0.35; P.lB = -0.45; P.bob = 1; P.wind = 0.6; break;
    case 'knockback': P.rot = -1.0; P.aF = 2.2; P.aF2 = 2.6; P.aB = -2.2; P.aB2 = -2.2; P.lF = 1.0; P.lB = -0.3; P.wind = 1; break;
    case 'stunned': P.lean = 2; P.head = 1.2; P.bob = 2; P.aF = 0.05; P.aF2 = 0.1; P.aB = 0; P.aB2 = 0.1; P.lF = 0.4; P.lF2 = -0.3; P.lB = -0.3; P.lB2 = -0.6; break;
    case 'ko': P.rot = -Math.PI / 2; P.aF = 2.4; P.aF2 = 2.6; P.aB = -2.2; P.aB2 = -2.4; break;
    // J: three different punches (jab / hook / overhand), uppercut
    case 'vJ1': { const w = ph(0, 0.06), h = 1 - ph(0.11, 0.12); P.lean = mix(-1, 4, w * h); P.aF = mix(0.6, 1.57, w * h); P.aF2 = mix(1.8, 1.57, w * h); P.aB = -0.5; P.aB2 = 2; P.lF = 0.4; P.lB = -0.45; P.lB2 = -0.2; P.hipX = w * h * 2; P.bob = 1; break; }
    case 'vJ2': { const w = ph(0, 0.06), h = 1 - ph(0.11, 0.12); P.lean = mix(0, 5, w * h); P.aB = mix(-1.0, 1.1, w * h); P.aB2 = mix(2.4, 0.9, w * h); P.aF = 0.5 + (1 - w) * 0.6; P.aF2 = 2.2; P.lF = 0.7; P.lB = -0.2; P.lB2 = -0.8; P.hipX = w * h * 2.5; P.bob = 2; P.head = 0.4; break; }
    case 'vJ3': { const w = ph(0, 0.1), h = 1 - ph(0.17, 0.12); P.lean = mix(-3, 6, w * h); P.aF = mix(2.8, 1.2, w * h); P.aF2 = mix(2.9, 1.4, w * h); P.aB = -0.8; P.aB2 = 1.4; P.lF = 0.9; P.lF2 = -0.3; P.lB = -0.6; P.lB2 = -0.9; P.bob = 3 * w * h; P.hipX = w * h * 3; break; }
    case 'vUpper': { const w = ph(0, 0.12), h = ph(0.12, 0.1); P.crouchT = 3 * (1 - h); P.bob = 3 - h * 6; P.lean = mix(-3, 4, h); P.aF = mix(0.5, 3.0, h); P.aF2 = mix(1.2, 3.1, h); P.aB = -0.4; P.aB2 = 1.8; P.lF = mix(0.9, 0.3, h); P.lF2 = -0.5; P.lB = mix(-0.8, -0.1, h); P.lB2 = -0.9; P.wind = h; break; }
    case 'vAir': P.lF = 0.9; P.lF2 = -0.2; P.lB = -0.2; P.lB2 = -1.0; P.aF = 2.6; P.aF2 = 2.8; P.aB = 0.9; P.aB2 = 1.6; P.bob = -2; P.wind = 1.4; break;
    case 'vHeadHand': P.aF = 1.0; P.aF2 = 0.6; P.aB = 2.9; P.aB2 = 3.0; P.ball = 'handB'; P.bdx = 0; P.bdy = -5; P.br = 5.2; P.fx = 1; P.lF = 0.7; P.lF2 = -0.3; P.lB = -0.2; P.lB2 = -1.0; P.lean = -2; P.bob = -2; P.wind = 1.2; P.spin = t * 4; break;
    case 'vPullBack': P.aF = 1.4; P.aF2 = 1.2; P.aB = 3.3; P.aB2 = 3.7; P.ball = 'handB'; P.bdx = 0; P.bdy = -5; P.fx = 1; P.lF = 0.9; P.lF2 = -0.4; P.lB = -0.1; P.lB2 = -1.2; P.lean = -4; P.bob = -2; P.wind = 1.3; break;
    case 'vSlam': P.aF = 1.2; P.aF2 = 0.8; P.aB = 1.9; P.aB2 = 1.5; P.ball = 'handB'; P.bdx = 1; P.bdy = 4; P.fx = 1; P.lF = 1.1; P.lF2 = -0.1; P.lB = 0.2; P.lB2 = -0.2; P.lean = 6; P.bob = -3; P.wind = 1.4; break;
    case 'vSweep': { const u = t * 18; P.bob = 9; P.lean = -3; P.crouchT = 4; P.aF = 2.0; P.aF2 = 2.2; P.aB = -1.7; P.aB2 = -1.5; P.lB = 1.0; P.lB2 = -1.5; P.lF = 1.57; P.lF2 = 1.57; P.hipX = -1; P.wind = 1; P.rot = 0.5 * Math.sin(u); break; }
    case 'vSweepWind': P.bob = 8; P.lean = 4; P.crouchT = 3; P.aF = 1.3; P.aF2 = 1.3; P.aB = -1.2; P.aB2 = -0.8; P.lF = 1.5; P.lF2 = -0.8; P.lB = -1.0; P.lB2 = -0.8; break;
    case 'vBall': { const a = ph(0, 0.2), b = ph(0.2, 0.2); P.aF = mix(0.3, 0.9, b); P.aF2 = mix(1.3, 1.6, b); P.lean = 1 + b; P.bob = 1; P.glow = t < 0.3 ? 5 * (1 - t / 0.3) : 0; if (t > 0.12) { P.ball = 'handF'; P.br = 2 + 3.4 * cl((t - 0.12) / 0.2); P.bdx = 3; P.bdy = -2; P.fx = 1; } P.aB = -0.2; void a; break; }
    case 'vGDJump': P.lF = 1.0; P.lF2 = -0.3; P.lB = -0.3; P.lB2 = -1.0; P.aF = 2.9; P.aF2 = 3.0; P.aB = 1.8; P.aB2 = 1.2; P.ball = 'handF'; P.bdx = 0; P.bdy = -5; P.fx = 1; P.bob = -2; P.lean = 3; P.wind = 1.3; break;
    case 'vGrab': P.lean = 4; P.aF = 1.57; P.aF2 = 1.57; P.aB = 0.9; P.aB2 = 1.2; P.lF = 0.7; P.lB = -0.5; P.bob = 1; P.hipX = 1.5; break;
    case 'vHold': P.lean = -2; P.aF = 2.6; P.aF2 = 2.2; P.aB = 1.0; P.aB2 = 1.5; P.lF = 0.5; P.lB = -0.4; P.bob = -1.5; P.wind = 1; break;
    case 'vSpin': { P.rot = t * 14; P.lF = 1.0; P.lF2 = -0.4; P.lB = -0.3; P.lB2 = -1.1; P.aF = 2.2; P.aF2 = 2.2; P.aB = 1.6; P.aB2 = 1.3; P.wind = 1.4; break; }
    case 'vDive': P.rot = 0.9; P.lF = 0.3; P.lF2 = 0; P.lB = 0.2; P.lB2 = 0; P.aF = 1.9; P.aF2 = 2.1; P.aB = 3.0; P.aB2 = 3.0; P.ball = 'handB'; P.bdx = 0; P.bdy = -4; P.fx = 1; P.wind = 1.5; break;
    // O finisher
    case 'vDribble': case 'vDribbleRun': { const per = 0.5, ph0 = (t % per) / per, up = Math.abs(Math.cos(ph0 * Math.PI)); P.ball = [11, 16 - up * 15]; P.aF = 0.5 + (1 - up) * 0.6; P.aF2 = 0.7 + (1 - up) * 0.8; P.aB = -0.3; P.aB2 = 1.0; P.lean = 2; P.fx = 1; P.spin = t * 6; P.lF = 0.3; P.lB = -0.3; P.bob = (1 - up) * 1.2; break; }
    case 'vReach': P.lean = 5; P.aF = 1.57; P.aF2 = 1.57; P.aB = 1.4; P.aB2 = 1.5; P.lF = 0.8; P.lB = -0.6; P.bob = 2; P.hipX = 2; break;
    case 'vThrow': { const w = ph(0, 0.3), r = ph(0.3, 0.12); P.aF = mix(1.2, 3.1, w) - r * 1.8; P.aF2 = mix(1.4, 3.3, w) - r * 1.8; P.aB = 1.0; P.aB2 = 1.2; P.lean = mix(-1, -4, w) + r * 8; P.lF = 0.7; P.lB = -0.4; P.bob = 1; if (t < 0.4) { P.ball = 'handF'; P.bdx = 1; P.bdy = -5; P.fx = 1; } break; }
    case 'vLeap': P.lean = 3; P.lF = 1.2; P.lF2 = -0.8; P.lB = -0.2; P.lB2 = -1.4; P.aF = 2.9; P.aF2 = 3.0; P.aB = 1.6; P.aB2 = 1.2; P.bob = -2; P.wind = 1.4; break;
    case 'vCatch': P.lean = 1; P.lF = 1.1; P.lF2 = -0.5; P.lB = -0.3; P.lB2 = -1.1; P.aF = 3.0; P.aF2 = 3.1; P.aB = 1.9; P.aB2 = 1.5; P.ball = 'handF'; P.bdx = 1; P.bdy = -5; P.fx = 1; P.bob = -2; P.wind = 1.4; break;
    case 'vTrick': P.lean = 4; P.lF = 1.4; P.lF2 = -0.6; P.lB = -1.2; P.lB2 = -0.9; P.aF = 0.3; P.aF2 = 0.5; P.aB = 0.1; P.aB2 = 0.5; P.ball = [3, 7]; P.fx = 1; P.spin = t * 12; P.bob = -2; P.wind = 1.2; break;
    case 'vOneHand': P.lean = 6; P.lF = 1.2; P.lF2 = -0.2; P.lB = 0.1; P.lB2 = -0.9; P.aF = 2.9; P.aF2 = 2.9; P.aB = -1.2; P.aB2 = -0.8; P.ball = 'handF'; P.bdx = 1; P.bdy = -5; P.fx = 1; P.bob = -3; P.wind = 1.5; break;
    case 'vHang': P.aF = 3.0; P.aF2 = 3.0; P.aB = -1.2; P.aB2 = -1; P.lF = 0.1; P.lB = -0.1; P.bob = 1 + s(t * 6) * 0.6; P.wind = 0.8; break;
    default: break;
  }
  return P;
}

const FPS = 30;
const LOOPS = { idle: 2.4, stance: 2.4, victory: 2.4, win: 2.4, walk: 0.698, run: 0.449, fall: 0.314, vSpin: 0.45, vDribble: 0.5, vHold: 1.0, vSweep: 0.3, vTrick: 0.5, vHang: 1.05, vDive: 0.4, vHeadHand: 0.6 };
const cache = new Map();
export function venomFrame(anim, animT, skin = 0, mirror = false, k = 2) {
  const L = LOOPS[anim], t0 = Math.max(0, animT);
  const q = L ? Math.floor((t0 % L) * FPS) : Math.min(Math.floor(t0 * FPS), 40), key = anim + ':' + q + ':' + skin + ':' + (mirror ? 1 : 0) + ':' + k;
  let f = cache.get(key);
  if (!f) {
    const P = venomPose(anim, (q + 0.5) / FPS);
    // skin 0 (RED HAIR) is drawn from the character's own pixels, at k buffer pixels per art pixel
    if (skin === 0) { f = redFrame(anim, P, mirror, k, paintBall, VENOM_SKINS[0]); cache.set(key, f); return f; }
    f = new Pix(128, 112, 64, 92);
    if (P.rot) f.m = { a: P.rot, cx: 0, cy: -22, ty: Math.abs(Math.sin(P.rot)) > 0.7 ? 12 : 0 };
    f.hands = paintVenom(f, P, VENOM_SKINS[skin] || VENOM_SKINS[0], mirror); f.outline(C.line); cache.set(key, f);
  }
  return f;
}
export function drawVenom(g, anim, animT, x, y, dir, o = {}) {
  g.save(); g.translate(x + (o.dx || 0), y); if (o.rot) g.rotate(o.rot);
  const f = venomFrame(anim, animT, o.costume || 0, dir < 0, (o.scale || 1) > 1.4 ? 4 : 2);
  blitSprite(g, f, 0, 0, dir, { alpha: o.alpha, tint: o.tintCol || (o.ghost ? '#10205a' : null), scale: (o.scale || 1) / (f.k || 1) });
  g.restore();
}
