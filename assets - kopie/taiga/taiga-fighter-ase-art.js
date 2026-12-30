// Taiga · THE LAST NIGHT — Ase sprite art (procedural pixel art on the same rasterizer as Kael).
// Design follows the reference image: messy spiky hair, oversized hoodie with black sleeve stripes + drawstrings,
// black shirt, loose black cargo pants (side pocket + grey strap), black/white/grey sneakers. Side profile, facing right.
// Skins change ONLY the hoodie and hair colours.
import { Pix, blitSprite, BASE } from './taiga-fighter-kael-art.js';

export const ASE_SKINS = [
  { id: 'blue', name: 'BLUE', hood: '#8fc8f4', hoodS: '#5f9fd8', hoodD: '#3d74aa', hair: '#4a2c1c', hairD: '#2e1a10', hairL: '#6b4630' },
  { id: 'red', name: 'RED', hood: '#e0443f', hoodS: '#b02a2c', hoodD: '#7c1a20', hair: '#f0cd5a', hairD: '#c49a30', hairL: '#fbe58f' },
];
const C = {
  line: '#08070c', skin: '#f2cdb4', skinD: '#c99a86', black: '#1c1a24', blackL: '#322e3e', blackD: '#121018', strapG: '#8a8896', strapD: '#5d5b68',
  white: '#f1f1f4', grey: '#9d9ba8', greyD: '#5f5d6a', lace: '#d7d7e0', eye: '#15131a',
  ball: '#e8812c', ballD: '#b2561a', ballL: '#f6a85a', seam: '#3a1c0c',
};
const dirv = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const mix = (a, b, u) => a + (b - a) * u;
const cl = (u) => Math.max(0, Math.min(1, u));

/** the basketball (local art px, centre x,y) */
export function paintBall(p, x, y, r = 6, spin = 0) {
  p.disc(x, y, r, C.ball); p.disc(x - r * 0.25, y - r * 0.25, r * 0.55, C.ballL);
  p.seg(x - r, y, x + r, y, 1, 1, C.seam); p.seg(x, y - r, x, y + r, 1, 1, C.seam);
  const a = spin; p.seg(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8, 0.9, 0.9, C.seam);
  p.dot(Math.round(x + r * 0.45), Math.round(y + r * 0.35), C.ballD);
}

export function paintAse(p, P, sk) {
  const bob = P.bob, hip = [P.hipX, -29 + bob], lean = P.lean;
  const sh = [hip[0] + lean, hip[1] - 17];
  const hd = [sh[0] + lean * 0.35 + P.head * 2, sh[1] - 9];
  const shF = [sh[0] + 1, sh[1] + 2], shB = [sh[0] - 2, sh[1] + 2];
  const hands = {};
  const arm = (s, a1, a2, far, key) => {
    const e = add(s, dirv(a1, 9)), h = add(e, dirv(a2, 8));
    const c1 = far ? sk.hoodS : sk.hood, c2 = far ? sk.hoodD : sk.hoodS;
    p.seg(s[0], s[1], e[0], e[1], 7, 8, c1);                                     // oversized sleeve
    p.seg(e[0], e[1], mix(e[0], h[0], 0.7), mix(e[1], h[1], 0.7), 8, 7, c1);
    p.seg(mix(s[0], e[0], 0.15), mix(s[1], e[1], 0.15), mix(e[0], h[0], 0.7), mix(e[1], h[1], 0.7), 1.8, 1.8, C.black);   // black stripe
    p.seg(s[0], s[1] + 1.5, e[0], e[1] + 1.5, 2, 2, c2);
    p.seg(mix(e[0], h[0], 0.66), mix(e[1], h[1], 0.66), mix(e[0], h[0], 0.82), mix(e[1], h[1], 0.82), 5.2, 5, C.blackL);  // ribbed cuff
    p.disc(h[0], h[1], 2.2, far ? C.skinD : C.skin);
    hands[key] = h; return h;
  };
  const leg = (a1, a2, far, ox) => {
    const h = [hip[0] + ox, hip[1]], knee = add(h, dirv(a1, 14)), foot = add(knee, dirv(a2, 13));
    const c = far ? C.black : C.blackL, cd = far ? C.blackD : C.black;
    p.seg(h[0], h[1], knee[0], knee[1], 9.5, 8.6, c);                             // baggy cargo thigh
    p.seg(knee[0], knee[1], mix(knee[0], foot[0], 0.7), mix(knee[1], foot[1], 0.7), 8.6, 8, c);
    p.seg(mix(h[0], knee[0], 0.2), mix(h[1], knee[1], 0.2), mix(knee[0], foot[0], 0.3), mix(knee[1], foot[1], 0.3), 1.2, 1.2, cd);
    if (!far) {                                                                    // cargo pocket
      const m = [mix(h[0], knee[0], 0.55), mix(h[1], knee[1], 0.55)];
      p.seg(m[0] + 1, m[1], m[0] + 1, m[1] + 4, 5.4, 5.4, C.greyD); p.seg(m[0] + 1, m[1] + 0.6, m[0] + 1, m[1] + 3.8, 4, 4, C.blackL);
    }
    // sneaker: white body, black toe-cap/heel, grey sole
    const f = foot;
    p.poly([[f[0] - 3.5, f[1] - 3], [f[0] + 2, f[1] - 3], [f[0] + 6.5, f[1] - 0.5], [f[0] + 7, f[1] + 2], [f[0] - 3.5, f[1] + 2]], far ? C.grey : C.white);
    p.poly([[f[0] - 3.5, f[1] - 3], [f[0] - 1, f[1] - 3], [f[0] - 1, f[1] + 2], [f[0] - 3.5, f[1] + 2]], C.black);
    p.poly([[f[0] + 4, f[1] - 1], [f[0] + 7, f[1] - 0.2], [f[0] + 7, f[1] + 2], [f[0] + 4, f[1] + 2]], far ? C.greyD : C.black);
    p.rect(f[0] - 3.5, f[1] + 1.4, 10.5, 1.2, C.greyD);
    p.dot(Math.round(f[0] + 1), Math.round(f[1] - 2), C.lace);
  };

  // ---- back layer
  const hb = arm(shB, P.aB, P.aB2, true, 'B');
  if (P.ballB) paintBall(p, hb[0] + 2, hb[1] - 3, 6, P.spin || 0);
  p.poly([[sh[0] - 3, sh[1] + 2], [sh[0] - 8 - P.wind * 2, sh[1] - 5], [sh[0] - 6, sh[1] - 9], [sh[0] - 1, sh[1] - 6]], sk.hoodD);   // bunched hood behind the neck
  leg(P.lB, P.lB2, true, -2);
  // grey strap hanging from the pants
  p.seg(hip[0] - 1, hip[1] + 2, hip[0] - 3 - P.flare * 3, hip[1] + 19, 1.8, 1.4, C.strapG);
  // ---- body
  leg(P.lF, P.lF2, false, 2);
  p.poly([[sh[0] - 6, sh[1]], [sh[0] + 6, sh[1]], [hip[0] + 7, hip[1] + 2], [hip[0] - 7, hip[1] + 2]], C.black);                  // black shirt (shows at the front)
  p.poly([[sh[0] - 7, sh[1] - 1], [sh[0] + 2, sh[1] - 1], [hip[0] + 3, hip[1] + 3], [hip[0] - 7.5, hip[1] + 3]], sk.hood);           // oversized hoodie, open at the front
  p.poly([[sh[0] - 7, sh[1] + 3], [sh[0] - 3, sh[1] + 4], [hip[0] - 3, hip[1]], [hip[0] - 7.5, hip[1] + 3]], sk.hoodS);
  p.rect(hip[0] - 7.5, hip[1], 11, 3, sk.hoodD); p.rect(hip[0] - 7.5, hip[1] + 0.2, 11, 1, sk.hoodS);                                // ribbed hem
  p.seg(sh[0] + 3, sh[1] + 2, sh[0] + 3.5, sh[1] + 11, 1, 1, C.white); p.dot(Math.round(sh[0] + 3), Math.round(sh[1] + 12), C.grey);  // drawstrings
  p.seg(sh[0] + 1.5, sh[1] + 2, sh[0] + 1.7, sh[1] + 9, 1, 1, C.white);
  p.poly([[sh[0] - 4, sh[1] - 4], [sh[0] + 5, sh[1] - 4], [sh[0] + 4, sh[1] + 1], [sh[0] - 3, sh[1] + 1]], C.black);               // collar
  paintHead(p, hd, P, sk);
  // ---- front arm
  const hf = arm(shF, P.aF, P.aF2, false, 'F');
  if (P.ball === 'hand') paintBall(p, hf[0] + (P.bdx || 0), hf[1] + (P.bdy ?? -4), P.br || 6, P.spin || 0);
  else if (P.ball) paintBall(p, hip[0] + P.ball[0], hip[1] + P.ball[1], P.br || 6, P.spin || 0);
  if (P.glow) { p.disc(hf[0], hf[1], P.glow, P.glowC || '#7dffa0'); p.disc(hf[0], hf[1], P.glow * 0.5, '#e6ffe9'); }
  return hands;
}

function paintHead(p, hd, P, sk) {
  const [x, y] = hd, w = P.wind * 1.2;
  p.poly([[x - 1, y - 8], [x - 6, y - 8], [x - 11 - w, y - 7], [x - 8, y - 4], [x - 12 - w, y - 1], [x - 7, y], [x - 9 - w, y + 4], [x - 4, y + 3], [x, y]], sk.hairD);
  p.poly([[x - 3, y - 5], [x + 5, y - 5], [x + 6, y], [x + 7, y + 1.5], [x + 5.5, y + 2], [x + 5, y + 4.5], [x + 2, y + 6], [x - 3, y + 3]], C.skin);
  p.poly([[x - 2, y + 3], [x + 2, y + 5], [x + 2, y + 8], [x - 2, y + 8]], C.skinD);
  p.rect(x + 2.3, y - 1.5, 3, 1.4, C.eye); p.dot(Math.round(x + 4), Math.round(y - 1), '#cfcfd8');       // narrow dark eye
  p.dot(Math.round(x + 4), Math.round(y + 3), C.skinD);
  // messy spiky hair with a side fringe falling over the eye
  p.poly([[x - 7, y - 1], [x - 8, y - 7], [x - 11 - w, y - 12], [x - 5, y - 10], [x - 7, y - 16], [x - 1.5, y - 11], [x - 0.5, y - 17], [x + 2.5, y - 11], [x + 8, y - 14], [x + 6.5, y - 9], [x + 10.5, y - 7], [x + 7, y - 5], [x + 8, y - 2.5], [x + 4.5, y - 3.5], [x + 3, y - 1], [x + 1, y - 4], [x - 2, y - 2], [x - 4, y + 1]], sk.hair);
  p.poly([[x - 3, y - 9], [x - 1, y - 12], [x + 1, y - 9]], sk.hairL);
  p.poly([[x + 3, y - 9], [x + 6, y - 11], [x + 5, y - 7]], sk.hairL);
  p.seg(x - 7, y - 6, x - 2, y - 4, 1.2, 1, sk.hairD);
}

/* ------------------------------------------------------------------ poses */
const s = Math.sin;
export function asePose(anim, t) {
  const P = { ...BASE, ball: null, wind: 0 };
  const ph = (a, d) => cl((t - a) / d);
  const cycle = (w, k) => { P.lF = w * 0.9 * k; P.lB = -w * 0.9 * k; P.lF2 = w * 0.4 * k - 0.5 * k; P.lB2 = -w * 0.4 * k - 0.5 * k; P.bob = -Math.abs(w) * 1.6 * k; };
  switch (anim) {
    case 'idle': P.bob = s(t * 2.6) * 0.7; P.aF = 0.35; P.aF2 = -0.9; P.aB = -0.2; P.aB2 = -0.7; P.wind = 0.3 + s(t * 2) * 0.3; P.head = 0.2; break;   // hands in the pockets
    case 'stance': case 'victory': case 'win': {
      P.aF = 2.7; P.aF2 = 2.9; P.aB = 0.2; P.aB2 = -1.0; P.lF = 0.35; P.lB = -0.3; P.bob = s(t * 3) * 0.6; P.wind = 0.8; P.glow = 0; break; }
    case 'walk': { const w = s(t * 9); P.lF = w * 0.55; P.lB = -w * 0.55; P.lF2 = w * 0.3 - 0.15; P.lB2 = -w * 0.3 - 0.15; P.aF = -w * 0.3; P.aF2 = -0.4; P.aB = w * 0.3; P.aB2 = -0.4; P.bob = -Math.abs(w); break; }
    case 'run': { const w = s(t * 14); P.lean = 4; cycle(w, 1); P.aF = -w * 0.6 - 0.3; P.aF2 = -w * 0.5 + 0.6; P.aB = w * 0.6 - 0.3; P.aB2 = w * 0.5 + 0.4; P.wind = 1; break; }
    case 'jump': P.lF = 0.9; P.lF2 = -0.2; P.lB = -0.2; P.lB2 = -0.9; P.aF = 1.9; P.aF2 = 2.4; P.aB = -1.4; P.aB2 = -1.0; P.bob = -2; P.wind = 1; break;
    case 'fall': P.lF = 0.45; P.lF2 = -0.1; P.lB = -0.4; P.lB2 = -0.6; P.aF = 2.0; P.aF2 = 2.5; P.aB = -2.0; P.aB2 = -2.4; P.wind = 1; break;
    case 'land': P.bob = 6; P.lF = 1.0; P.lF2 = -0.35; P.lB = -0.5; P.lB2 = -1.2; P.aF = 0.6; P.aF2 = 1.2; P.aB = -0.9; break;
    case 'hurt': P.lean = -5; P.head = -1.5; P.aF = -0.9; P.aF2 = -0.2; P.aB = -1.7; P.aB2 = -1.2; P.lF = 0.35; P.lB = -0.45; P.bob = 1; break;
    case 'knockback': P.rot = -1.0; P.aF = 2.2; P.aF2 = 2.6; P.aB = -2.2; P.lF = 1.0; P.lB = -0.3; break;
    case 'stunned': P.lean = 2; P.head = 1.5; P.bob = 3; P.aF = 0.05; P.aF2 = 0.05; P.aB = 0; P.lF = 0.4; P.lF2 = -0.3; P.lB = -0.3; P.lB2 = -0.6; break;
    case 'ko': P.rot = -Math.PI / 2; P.aF = 2.4; P.aF2 = 2.6; P.aB = -2.2; P.aB2 = -2.4; break;
    // --- J: take the ball out of the hoodie pocket (0.55 s)
    case 'bPull': { const a = ph(0, 0.22), b = ph(0.22, 0.3);
      P.aF = mix(0.35, 0.3, a) + b * 0.9; P.aF2 = mix(-0.9, -1.4, a) + b * 2.9; P.lean = 1 + b * 2; P.bob = 1; P.aB = -0.2; P.aB2 = -0.7;
      if (t > 0.2) { P.ball = 'hand'; P.br = 2 + 4 * cl((t - 0.2) / 0.25); P.bdy = -2 - 3 * b; P.bdx = 2 * b; } P.glow = t < 0.3 ? 5 * (1 - t / 0.3) : 0; break; }
    case 'bReady': P.aF = 1.0; P.aF2 = 1.5; P.ball = 'hand'; P.bdx = 3; P.bdy = 0; P.aB = 0.9; P.aB2 = 1.4; P.lF = 0.25; P.lB = -0.25; P.bob = s(t * 4) * 0.6; P.lean = 1; break;
    case 'bDribble': case 'bDribbleRun': {
      const f = 2.2, ph0 = (t * f) % 1, up = Math.abs(Math.cos(ph0 * Math.PI));          // 1 = ball at hand height, 0 = on the floor
      P.ball = [11, -2 - 0]; const hy = -26 + 2, by = -6 - (1 - 0) * 0; const yb = -6 - up * 18;
      P.ball = [12, yb - (-29)]; P.aF = 0.65 + (1 - up) * 0.3; P.aF2 = 0.5 + (1 - up) * 0.55; P.aB = -0.3; P.aB2 = -0.6; P.lean = 2; P.spin = t * 6;
      if (anim === 'bDribbleRun') { const w = s(t * 12); P.lean = 5; cycle(w, 0.85); P.aB = w * 0.6 - 0.3; P.aB2 = 0.2; P.wind = 1; } else { P.lF = 0.3; P.lB = -0.3; P.lF2 = -0.1; P.bob = (1 - up) * 1.2; }
      break; }
    case 'bReadyRun': { const w = s(t * 12); P.lean = 4; cycle(w, 0.9); P.aF = 1.0; P.aF2 = 1.5; P.aB = 0.9 + w * 0.2; P.aB2 = 1.4; P.ball = 'hand'; P.bdx = 3; P.bdy = 0; P.wind = 1; break; }
    case 'bHold': P.aF = 2.55; P.aF2 = 2.9; P.aB = 2.3; P.aB2 = 2.8; P.ball = 'hand'; P.bdx = 2; P.bdy = -5; P.lF = 1.0; P.lF2 = -0.5; P.lB = 0.1; P.lB2 = -1.1; P.bob = -2; P.wind = 1; P.spin = t * 3; break;
    case 'bShoot': { const w = ph(0, 0.1), r = ph(0.1, 0.2);
      P.aF = mix(2.6, 3.0, w) - r * 1.0; P.aF2 = mix(2.9, 3.4, w) - r * 1.2; P.aB = 2.3 - r * 0.8; P.aB2 = 2.8 - r; P.lF = 0.8; P.lF2 = -0.4; P.lB = 0; P.lB2 = -0.9; P.lean = -1 + r * 3; P.bob = -2; P.wind = 1;
      if (t < 0.12) { P.ball = 'hand'; P.bdx = 1; P.bdy = -6; } break; }
    case 'bDunk': { const w = ph(0, 0.16), r = ph(0.16, 0.14);
      P.aF = mix(2.7, 3.1, w) - r * 0.5; P.aF2 = mix(2.9, 3.0, w) + r * 0.3; P.aB = 2.4; P.aB2 = 2.9; P.lF = 1.0; P.lF2 = -0.5; P.lB = -0.1; P.lB2 = -1.2; P.lean = 3 + r * 3; P.bob = -2; P.wind = 1;
      if (t < 0.22) { P.ball = 'hand'; P.bdx = 1; P.bdy = -5; } break; }
    case 'bScore': P.aF = 2.6; P.aF2 = 2.9; P.aB = -2.5; P.aB2 = -2.8; P.lF = 0.4; P.lB = -0.3; P.bob = -1 + s(t * 14) * 1.2; P.wind = 1; break;
    case 'bSteal': P.lean = -6; P.head = -2; P.aF = 1.5; P.aF2 = 1.1; P.aB = 1.2; P.aB2 = 1.0; P.lF = 0.45; P.lB = -0.45; P.bob = 1; break;
    case 'bBlock': P.lean = -5; P.head = -1.5; P.aF = 2.9; P.aF2 = 2.6; P.aB = 2.0; P.aB2 = 2.4; P.lF = 0.8; P.lF2 = -0.3; P.lB = -0.3; P.lB2 = -0.8; P.bob = -1; break;
    // --- U: shoulder tackle, grab the feet, swing, throw
    case 'tackle': { const w = s(t * 24); P.lean = 9; cycle(w, 1.1); P.aF = -1.0; P.aF2 = -0.2; P.aB = -1.5; P.aB2 = -0.8; P.hipX = 2; P.wind = 1.5; P.head = 1; break; }
    case 'tkHit': P.lean = 10; P.bob = 2; P.lF = 0.9; P.lF2 = -0.3; P.lB = -0.5; P.lB2 = -0.7; P.aF = -1.2; P.aF2 = -0.3; P.aB = -1.6; P.hipX = 3; P.wind = 1; break;
    case 'tkMiss': P.lean = 6; P.bob = 4 + s(t * 20) * 0.5; P.lF = 0.9; P.lF2 = -0.5; P.lB = -0.5; P.lB2 = -1.2; P.aF = 0.9; P.aF2 = 1.2; P.aB = -0.8; break;
    case 'grabFeet': { const e = ph(0, 0.25); P.lean = 7 * e; P.bob = 7 * e; P.lF = 1.0 * e; P.lF2 = -0.4; P.lB = -0.3; P.lB2 = -1.3 * e; P.aF = mix(0.3, 1.2, e); P.aF2 = mix(0.5, 1.9, e); P.aB = mix(-0.2, 1.0, e); P.aB2 = mix(-0.3, 1.8, e); break; }
    case 'swing': { const k = t * 9; P.lean = -2 + s(k) * 2; P.bob = 3; P.lF = 0.6; P.lF2 = -0.2; P.lB = -0.6; P.lB2 = -0.4; P.aF = 2.5; P.aF2 = 2.7; P.aB = 2.3; P.aB2 = 2.6; P.wind = 1; P.hipX = s(k) * 1.5; break; }
    case 'throw': { const e = ph(0, 0.12), r = ph(0.12, 0.3); P.lean = mix(-3, 8, e) - r * 4; P.aF = mix(2.5, 1.4, e); P.aF2 = mix(2.7, 1.6, e); P.aB = mix(2.3, 1.2, e); P.aB2 = mix(2.6, 1.5, e); P.lF = 0.8; P.lF2 = -0.2; P.lB = -0.6; P.lB2 = -0.5; P.bob = 2; P.wind = 1; break; }
    // --- O: finisher poses
    case 'fPose': P.aF = 2.5; P.aF2 = 2.5; P.aB = -2.5; P.aB2 = -2.5; P.lF = 0.45; P.lB = -0.45; P.bob = -1 + s(t * 3) * 0.8; P.wind = 1; P.glow = 0; P.lean = -2; break;
    case 'fRaise': P.aF = 2.9; P.aF2 = 3.0; P.aB = -2.9; P.aB2 = -3.0; P.lF = 0.3; P.lB = -0.3; P.bob = -2 + s(t * 6) * 0.8; P.wind = 1; P.lean = -3; P.head = -1; break;
    default: break;
  }
  return P;
}

const FPS = 30, LOOPS = { idle: 2.4, stance: 2.4, victory: 2.4, win: 2.4, walk: 0.698, run: 0.449, fall: 0.314, bDribble: 0.4545, bDribbleRun: 0.4545, bReady: 1.57, bReadyRun: 0.5236, bHold: 2.1, bScore: 0.45, swing: 0.7, tackle: 0.26, fPose: 2.1, fRaise: 1.05 };
const cache = new Map();
export function aseFrame(anim, animT, skin = 0) {
  const L = LOOPS[anim], t0 = Math.max(0, animT);
  const q = L ? Math.floor((t0 % L) * FPS) : Math.min(Math.floor(t0 * FPS), 40), key = anim + ':' + q + ':' + skin;
  let f = cache.get(key);
  if (!f) {
    const P = asePose(anim, (q + 0.5) / FPS);
    f = new Pix(128, 112, 64, 92);
    if (P.rot) f.m = { a: P.rot, cx: 0, cy: -28, ty: Math.abs(P.rot) > 1.4 ? 22 : 8 };
    f.hands = paintAse(f, P, ASE_SKINS[skin] || ASE_SKINS[0]); f.outline(C.line); cache.set(key, f);
  }
  return f;
}
export function drawAse(g, anim, animT, x, y, dir, o = {}) {
  g.save(); g.translate(x + (o.dx || 0), y); if (o.rot) g.rotate(o.rot);
  blitSprite(g, aseFrame(anim, animT, o.costume || 0), 0, 0, dir, { alpha: o.alpha, tint: o.tintCol || (o.ghost ? '#10205a' : null) });
  g.restore();
}
