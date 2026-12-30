// Taiga · THE LAST NIGHT — HISOKA (Hunter x Hunter). Hand-built vector character, NOT the pixel-block rig of the other fighters.
// Designed from the two reference images:
//   costume 0 "HUNTER EXAM"   — light-blue puffed jacket with spade, pink turtleneck + suit, yellow sash, baggy blue pants, navy curled shoes
//   costume 1 "HEAVENS ARENA" — dark purple vest with yellow rings, heart + diamond, pink bands, white-lavender pants, pink striped socks
// Both share: pale skin, amber half-lidded eyes, flame-swept crimson/pink hair with purple streaks, green star + pink teardrop face markings.
// The whole body is posed with 2-bone IK (hands/feet are targets), so poses blend smoothly and feet stay planted.
// Units: 1 unit = 1 game pixel (the renderer draws at SS× resolution). Origin = feet, y up is negative, drawn facing right.

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (u) => u * u * (3 - 2 * u);

export const HISOKA_PAL = [
  { // 0 HUNTER EXAM (reference 2)
    name: 'HUNTER EXAM',
    jacket: '#bfe3f4', jacketSh: '#8fbfe0', jacketHi: '#e6f6fd', under: '#243f6b', spade: '#5c2f96',
    suit: '#e2668b', suitSh: '#b8486e', collar: '#e97f9c', collarSh: '#c2587a', band: '#e8728f', bandSh: '#bf5072',
    sash: '#f6ea9a', sashSh: '#d3c468', pants: '#bfe3f4', pantsSh: '#8dbbdd', shoe: '#2d437d', shoeSh: '#1d2d5b', sock: '#e8728f',
  },
  { // 1 HEAVENS ARENA (reference 1)
    name: 'HEAVENS ARENA',
    vest: '#3c2c78', vestSh: '#281b56', ring: '#eee08c', ringSh: '#bfb165', heart: '#e5405d', diamond: '#ea4660',
    waist: '#f07db0', waistSh: '#cd5b92', band: '#f8abc9', bandSh: '#df819f', pants: '#e7e7f5', pantsSh: '#b5b2d2',
    sock: '#dc5a8c', sockSh: '#b4416b', shoe: '#3b2a75', shoeSh: '#271a52',
  },
];
const SKIN = '#f5eaef', SKIN_SH = '#d9c3d3', SKIN_HI = '#fff7fb', LINE = '#2b1a3c', LIP = '#d9809f', IRIS = '#dba92a';
const HAIR = { base: '#e2314f', mid: '#f0527a', hi: '#ff8aa8', dark: '#4b2b92', darker: '#321c6b' };

/* ------------------------------------------------------------------ poses */
const REST = {
  bob: 0, lean: 0, crouch: 0, head: 0, rot: 0, dx: 0, wind: 0.7, sway: 0, mouth: 0, eye: 0, tilt: 0,
  hF: [8, -28], hB: [-4, -19], fF: [4, 0], fB: [-4, 0], eF: 1, eB: -1,
  kindF: 'card', kindB: 'hip', cardAng: -0.5, flash: 0,
};
const clone = (o) => JSON.parse(JSON.stringify(o));

/** Returns the target pose for an animation at time t. Only numbers/arrays are blended; strings switch at 50%. */
export function hPose(anim, t) {
  const P = clone(REST), s = Math.sin, c = Math.cos, ph = t * 9;
  switch (anim) {
    case 'idle': {
      P.bob = s(t * 2.6) * 0.5; P.lean = 0.6 + s(t * 2.6) * 0.3; P.sway = s(t * 1.7) * 0.5; P.head = -0.05 + s(t * 1.3) * 0.03;
      P.hF = [9.4 + s(t * 2.6) * 0.3, -27.5 + s(t * 2.6 + 1) * 0.5]; P.cardAng = -0.7 + s(t * 2.2) * 0.12; P.hB = [-3.6, -18.6]; P.kindB = 'hip';
      P.fF = [4.2, 0]; P.fB = [-4.6, 0]; P.mouth = 0; P.eF = 1; P.eB = -1; break;
    }
    case 'walk': {
      const w = s(ph); P.bob = Math.abs(w) * -0.8; P.lean = 1.2; P.wind = 0.5;
      P.fF = [3 + w * 6, -Math.max(0, c(ph)) * 3.2]; P.fB = [-3 - w * 6, -Math.max(0, -c(ph)) * 3.2];
      P.hF = [9 + w * -1.4, -27.5]; P.hB = [-3.4 + w * 1.6, -19]; P.kindB = 'hip'; P.cardAng = -0.7; break;
    }
    case 'run': {
      const pr = t * 15, w = s(pr); P.bob = Math.abs(w) * -1.3; P.lean = 3.6; P.crouch = 1.2; P.head = 0.06; P.wind = 1.1; P.mouth = 0;
      P.fF = [2 + w * 11, -Math.max(0, c(pr)) * 7]; P.fB = [-2 - w * 11, -Math.max(0, -c(pr)) * 7];
      P.hF = [4 - w * 9, -25 - c(pr) * 2.5]; P.hB = [-3 + w * 9, -25 + c(pr) * 2.5]; P.kindF = 'relax'; P.kindB = 'relax'; P.eF = 1; P.eB = -1; break;
    }
    case 'jump': P.bob = -1; P.lean = 1; P.fF = [5, -9]; P.fB = [-3, -6]; P.hF = [10.5, -36]; P.hB = [-9, -32]; P.kindF = 'open'; P.kindB = 'open'; P.wind = -0.4; P.mouth = 0; break;
    case 'fall': P.lean = 0; P.fF = [3, -3]; P.fB = [-3, -4]; P.hF = [9, -42]; P.hB = [-9, -40]; P.kindF = 'open'; P.kindB = 'open'; P.dx = s(t * 30) * 0.3; P.wind = -1.3; P.mouth = 3; P.eye = 1; break;
    case 'land': P.crouch = 5; P.lean = 2; P.fF = [6, 0]; P.fB = [-6, 0]; P.hF = [7, -16]; P.hB = [-6, -16]; P.kindF = 'relax'; P.kindB = 'relax'; P.head = 0.1; break;
    case 'hurt': P.lean = -3.2; P.head = -0.5; P.crouch = 1; P.fF = [5, 0]; P.fB = [-5, -1]; P.hF = [-2, -30]; P.hB = [5, -34]; P.kindF = 'open'; P.kindB = 'open'; P.mouth = 3; P.eye = 3; P.wind = 0.7; break;
    case 'knockback': P.rot = -1.0; P.lean = -2; P.head = -0.6; P.fF = [6, -10]; P.fB = [-1, -6]; P.hF = [-4, -34]; P.hB = [7, -40]; P.kindF = 'open'; P.kindB = 'open'; P.mouth = 3; P.eye = 3; P.wind = 1.4; break;
    case 'stunned': P.crouch = 2.2; P.lean = 2; P.head = 0.6; P.dx = s(t * 40) * 0.6; P.fF = [5, 0]; P.fB = [-5, 0]; P.hF = [5, -17]; P.hB = [-3, -17]; P.kindF = 'relax'; P.kindB = 'relax'; P.mouth = 3; P.eye = 3; break;
    case 'ko': P.rot = -Math.PI / 2 + 0.05; P.head = -0.3; P.fF = [5, -3]; P.fB = [-4, -1]; P.hF = [7, -32]; P.hB = [-8, -30]; P.kindF = 'open'; P.kindB = 'open'; P.eye = 2; P.mouth = 3; break;
    case 'heart': P.crouch = 3.4; P.lean = 2.4; P.head = 0.55; P.fF = [5, 0]; P.fB = [-5, 0]; P.hF = [4.2, -25]; P.hB = [2.4, -22]; P.kindF = 'relax'; P.kindB = 'relax'; P.mouth = 3; P.eye = 3; P.dx = s(t * 50) * 0.35; break;
    case 'victory': P.bob = s(t * 4) * 0.6; P.head = -0.35; P.lean = -0.6; P.hF = [4, -39]; P.kindF = 'fan'; P.cardAng = -1.2; P.hB = [-3.6, -18.6]; P.kindB = 'hip'; P.mouth = 2; P.eye = 0; P.sway = s(t * 3); break;
    case 'laugh': P.head = -0.7; P.lean = -2; P.dx = s(t * 40) * 0.6; P.hF = [3, -40]; P.kindF = 'fan'; P.hB = [-4, -17]; P.kindB = 'hip'; P.mouth = 2; P.bob = Math.abs(s(t * 20)) * -1.2; break;
    // ---- attacks
    case 'flick': {                                              // [0.09 windup, 0.02 strike, 0.2 recover]
      const u = t < 0.09 ? sm(t / 0.09) : 1, r = t < 0.11 ? 0 : sm(Math.min(1, (t - 0.11) / 0.16));
      P.lean = lerp(-1.4, 3.4, u) - r * 2.2; P.head = -0.06; P.crouch = 0.8;
      P.hF = [lerp(5, 18.5, u) - r * 6, lerp(-35, -27.5, u) + r * 3]; P.kindF = 'card'; P.cardAng = lerp(-1.9, -0.1, u) + r * 0.8;
      P.hB = [-5, -23]; P.kindB = 'open'; P.fF = [lerp(3, 7, u), 0]; P.fB = [-6, 0]; P.mouth = 1; P.flash = u < 1 ? 0 : 1; break;
    }
    case 'cardslash': {                                          // [0.08, 0.1, 0.17]
      const wu = t < 0.08 ? sm(t / 0.08) : 1, st = t < 0.08 ? 0 : sm(Math.min(1, (t - 0.08) / 0.09)), rc = t < 0.18 ? 0 : sm(Math.min(1, (t - 0.18) / 0.17));
      P.lean = lerp(-2.2, 5.2, st) - rc * 2.4; P.crouch = 1.6 * (1 - st) + 0.7; P.head = lerp(-0.2, 0.18, st);
      P.hF = [lerp(-7, 19, st) * (t < 0.08 ? 1 : 1) + (t < 0.08 ? 0 : 0), lerp(-36 * wu + (1 - wu) * -27, -17, st)]; P.hF[0] = lerp(lerp(8, -6, wu), 19, st) - rc * 7;
      P.kindF = 'card'; P.cardAng = lerp(-2.4, 0.9, st); P.hB = [-6.5, -26]; P.kindB = 'open';
      P.fF = [lerp(3, 9, st), 0]; P.fB = [lerp(-6, -8, st), 0]; P.mouth = 1; break;
    }
    case 'gum': {                                                // [0.2, 0.12, 0.3]: reach out with spread fingers, gum glows
      const u = sm(Math.min(1, t / 0.2)), rc = t < 0.32 ? 0 : sm(Math.min(1, (t - 0.32) / 0.3));
      P.lean = lerp(0, 3.4, u) - rc * 2.4; P.crouch = 1; P.head = 0.04; P.hF = [lerp(8, 20, u) - rc * 8, lerp(-27, -30.5, u)]; P.kindF = 'spread';
      P.hB = [-3.6, -18.6]; P.kindB = 'hip'; P.fF = [lerp(4, 8, u), 0]; P.fB = [-6, 0]; P.mouth = 1; P.flash = u; break;
    }
    case 'tex': {                                                // [cast 0.55]: crouch and press a hidden card/gum onto the floor
      const u = sm(Math.min(1, t / 0.28)), rc = t < 0.4 ? 0 : sm(Math.min(1, (t - 0.4) / 0.15));
      P.crouch = 6 * u * (1 - rc * 0.4); P.lean = 3.4 * u; P.head = 0.3 * u; P.hF = [lerp(8, 14, u), lerp(-27, -2.5, u)]; P.kindF = 'spread'; P.hB = [-2, -14]; P.kindB = 'relax';
      P.fF = [7, 0]; P.fB = [-7, 0]; P.mouth = 1; P.flash = u; break;
    }
    // ---- finisher poses
    case 'finFan': P.bob = s(t * 3) * 0.4; P.lean = -1.2; P.head = -0.4; P.hF = [8.5, -40]; P.kindF = 'fan'; P.cardAng = -1.1; P.hB = [-9, -36]; P.kindB = 'open'; P.fF = [5, 0]; P.fB = [-5.5, 0]; P.mouth = 2; P.wind = 1.2; P.flash = 1; break;
    case 'finFlick': { const u = sm(Math.min(1, t / 0.12)); P.lean = lerp(-1.4, 3, u); P.head = -0.2; P.hF = [lerp(2, 20, u), lerp(-40, -29, u)]; P.kindF = 'card'; P.cardAng = lerp(-2, -0.2, u); P.hB = [-8, -35]; P.kindB = 'open'; P.fF = [5, 0]; P.fB = [-5, 0]; P.mouth = 1; P.wind = 1; break; }
    case 'finSnap': P.lean = 0.4; P.head = -0.25; P.hF = [6.5, -41.5]; P.kindF = 'point'; P.hB = [-3.6, -18.6]; P.kindB = 'hip'; P.fF = [4, 0]; P.fB = [-4.5, 0]; P.mouth = 2; P.bob = s(t * 18) * 0.3; P.wind = 0.8; break;
    case 'finPunch': {
      const wu = t < 0.4 ? sm(Math.min(1, t / 0.4)) : 1, st = t < 0.4 ? 0 : sm(Math.min(1, (t - 0.4) / 0.1)), rc = t < 0.7 ? 0 : sm(Math.min(1, (t - 0.7) / 0.5));
      P.lean = lerp(0, -3.4, wu) + st * 10.5 - rc * 4; P.crouch = 3 * wu * (1 - st) + 1 * st; P.head = lerp(0, -0.25, wu) + st * 0.4;
      P.hF = [lerp(8, -9, wu) + st * 36 - rc * 14, lerp(-27, -27, wu)]; P.kindF = 'fist'; P.hB = [-6, lerp(-24, -30, wu)]; P.kindB = 'open';
      P.fF = [lerp(4, -2, wu) + st * 11, 0]; P.fB = [lerp(-4, -10, wu) - st * 1, 0]; P.mouth = st > 0.5 ? 1 : 0; P.wind = 1.6 * st; P.flash = wu; break;
    }
    case 'finBow': { const u = sm(Math.min(1, t / 0.6)); P.lean = 7.5 * u; P.crouch = 1.5 * u; P.head = 0.7 * u; P.hF = [lerp(9, 5.5, u), lerp(-27.5, -24, u)]; P.kindF = 'fan'; P.cardAng = -0.8; P.hB = [-8, lerp(-19, -14, u)]; P.kindB = 'open'; P.fF = [5, 0]; P.fB = [-5, 0]; P.mouth = 0; P.eye = 2; break; }
    // fall-backs (anims of other fighters that may be applied to Hisoka as a victim)
    default: return hPose('idle', t);
  }
  return P;
}

function blendPose(A, B, u) {
  if (u >= 1) return B; if (u <= 0) return A;
  const out = {};
  for (const k in B) {
    const a = A[k], b = B[k];
    if (typeof b === 'number') out[k] = lerp(a, b, u);
    else if (Array.isArray(b)) out[k] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    else out[k] = u < 0.5 ? a : b;
  }
  return out;
}

/* ------------------------------------------------------------------ drawing helpers */
function seg(g, x0, y0, x1, y1, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
function ellipse(g, x, y, rx, ry, rot, fill, line, lw = 0.4) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); }
}
function poly(g, pts, fill, line, lw = 0.4, close = true) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
}
/** two-bone IK. Returns [jointX, jointY, endX, endY]. sign picks the side the joint bends towards. */
function ik(sx, sy, tx, ty, a, b, sign) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 0.001; const th = Math.atan2(dy, dx);
  const dd = clamp(d, Math.abs(a - b) + 0.05, a + b - 0.02);
  const A = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
  const jx = sx + Math.cos(th + sign * A) * a, jy = sy + Math.sin(th + sign * A) * a;
  const ex = sx + Math.cos(th) * dd, ey = sy + Math.sin(th) * dd;
  return [jx, jy, ex, ey];
}

/** playing card (face or back). Drawn centred, w 5 × h 7.2 */
export function drawCard(g, x, y, rot, sc = 1, face = 'joker', alpha = 1, glow = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.globalAlpha *= alpha;
  if (glow > 0) { g.shadowColor = '#ff7ac8'; g.shadowBlur = 6 * glow; }
  const w = 5, h = 7.2;
  g.fillStyle = face === 'back' ? '#7c3a9e' : '#fbf8fb'; g.strokeStyle = face === 'back' ? '#e9c8f5' : '#3b2750'; g.lineWidth = 0.35; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 0.6); g.fill(); g.stroke(); g.shadowBlur = 0;
  if (face === 'back') {
    g.strokeStyle = '#d9a8ee'; g.lineWidth = 0.25; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-w / 2 + 0.5, i * 1.3); g.lineTo(w / 2 - 0.5, i * 1.3 + 1.2); g.moveTo(i * 1.0, -h / 2 + 0.5); g.lineTo(i * 1.0 + 1.2, h / 2 - 0.5); g.stroke(); }
  } else if (face === 'joker') {
    ellipse(g, 0, -0.6, 1.2, 1.2, 0, '#f4dfe8', '#3b2750', 0.2); poly(g, [[-1.5, -1.4], [-0.9, -3.2], [0, -1.8], [0.9, -3.2], [1.5, -1.4]], '#e0405d', '#3b2750', 0.2);
    g.fillStyle = '#3b9a3f'; g.fillRect(-0.9, 0.2, 0.5, 0.5); g.fillStyle = '#e86fa8'; g.fillRect(0.4, 0.2, 0.4, 0.8); poly(g, [[-1.8, 1.6], [0, 0.9], [1.8, 1.6], [1.4, 3], [-1.4, 3]], '#2a8ad8', '#3b2750', 0.2);
    g.fillStyle = '#d33'; g.font = 'bold 1.4px monospace'; g.fillText('J', -2.1, -2.6);
  } else { // rank + suit
    const red = face.suit === '♥' || face.suit === '♦'; g.fillStyle = red ? '#d8324e' : '#2b1a3c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 2.6px monospace'; g.fillText(face.rank, -0.9, -2.2); g.font = 'bold 2.2px monospace'; g.fillText(face.suit, -0.9, -0.1); g.font = 'bold 5px monospace'; g.fillText(face.suit, 0.3, 1.9);
  }
  g.restore();
}

function hand(g, x, y, kind, ang, pal, o) {
  g.save(); g.translate(x, y); g.rotate(ang);
  if (kind === 'fist') { g.beginPath(); g.roundRect(-2.6, -2.1, 5.2, 4.3, 1.3); g.fillStyle = SKIN; g.fill(); g.strokeStyle = LINE; g.lineWidth = 0.4; g.stroke(); seg(g, -1.2, -1.8, -1.2, 1.9, 0.22, SKIN_SH); seg(g, 0.2, -1.9, 0.2, 2.0, 0.22, SKIN_SH); seg(g, 1.5, -1.8, 1.5, 1.9, 0.22, SKIN_SH); }
  else if (kind === 'spread') { ellipse(g, 0, 0, 2.3, 1.9, 0, SKIN, LINE, 0.4); for (let i = -2; i <= 2; i++) { const a = i * 0.42; seg(g, Math.cos(a) * 1.5, Math.sin(a) * 1.5, Math.cos(a) * 4.7, Math.sin(a) * 4.7, 0.95, LINE); seg(g, Math.cos(a) * 1.5, Math.sin(a) * 1.5, Math.cos(a) * 4.7, Math.sin(a) * 4.7, 0.5, SKIN); } }
  else if (kind === 'open') { ellipse(g, 0, 0, 2.3, 1.9, 0, SKIN, LINE, 0.4); for (let i = -1; i <= 2; i++) { const a = -0.15 + i * 0.28; seg(g, Math.cos(a) * 1.6, Math.sin(a) * 1.6, Math.cos(a) * 4.3, Math.sin(a) * 4.3, 0.9, LINE); seg(g, Math.cos(a) * 1.6, Math.sin(a) * 1.6, Math.cos(a) * 4.3, Math.sin(a) * 4.3, 0.46, SKIN); } }
  else if (kind === 'point') { ellipse(g, 0, 0, 2.1, 1.7, 0, SKIN, LINE, 0.4); seg(g, 1.2, -0.4, 5.2, -1.3, 0.95, LINE); seg(g, 1.2, -0.4, 5.2, -1.3, 0.5, SKIN); seg(g, 1.0, 0.4, 3.6, 1.4, 0.95, LINE); seg(g, 1.0, 0.4, 3.6, 1.4, 0.5, SKIN); }
  else if (kind === 'hip') { ellipse(g, 0, 0, 2.2, 1.8, 0, SKIN, LINE, 0.4); seg(g, 0.8, 1.0, 1.6, 3.2, 1.7, LINE); seg(g, 0.8, 1.0, 1.6, 3.2, 1.2, SKIN); }
  else { ellipse(g, 0, 0, 2.2, 1.8, 0, SKIN, LINE, 0.4); seg(g, 1.0, 0.6, 3.0, 2.4, 0.85, LINE); seg(g, 1.0, 0.6, 3.0, 2.4, 0.44, SKIN); }   // relax
  if (kind === 'card') {                                   // card pinched between two fingers (iconic pose)
    seg(g, 1.0, -0.4, 3.4, -1.4, 0.9, LINE); seg(g, 1.0, -0.4, 3.4, -1.4, 0.46, SKIN); seg(g, 0.8, 0.5, 3.0, 1.0, 0.9, LINE); seg(g, 0.8, 0.5, 3.0, 1.0, 0.46, SKIN);
    drawCard(g, 2.6, -0.3, -0.3, 0.95, o.cardFace || 'joker');
  }
  if (kind === 'fan') {                                    // a fan of cards
    for (let i = 0; i < 5; i++) drawCard(g, 1.4 + Math.cos(-1.3 + i * 0.3) * 3.2, Math.sin(-1.3 + i * 0.3) * 3.2 - 1.6, -1.3 + i * 0.3 + 1.57, 0.95, i === 4 ? 'joker' : { rank: ['10', 'J', 'Q', 'K'][i], suit: i % 2 ? '♥' : '♠' });
    ellipse(g, 0, 0.6, 2.1, 1.7, 0, SKIN, LINE, 0.4);
  }
  g.restore();
}

/* ------------------------------------------------------------------ parts */
function drawLeg(g, pal, cos, hx, hy, fx, fy, sign, back) {
  const [kx, ky, ex, ey] = ik(hx, hy, fx, fy, 9.2, 9.2, sign);
  const tone = (a, b) => (back ? b : a);
  const wid = cos === 0 ? [6.8, 5.6] : [5.6, 4.6];
  const col = cos === 0 ? tone(pal.pants, pal.pantsSh) : tone(pal.pants, pal.pantsSh);
  // outline pass, fill pass, shade strip
  seg(g, hx, hy, kx, ky, wid[0] + 0.9, LINE); seg(g, kx, ky, ex, ey, wid[1] + 0.9, LINE);
  seg(g, hx, hy, kx, ky, wid[0], col); seg(g, kx, ky, ex, ey, wid[1], col);
  if (!back) { g.globalAlpha *= 0.55; seg(g, hx - 1.3, hy + 0.6, kx - 1.3, ky, wid[0] * 0.32, cos === 0 ? pal.pantsSh : pal.pantsSh); seg(g, kx - 1.0, ky, ex - 1.0, ey - 1, wid[1] * 0.3, pal.pantsSh); g.globalAlpha /= 0.55; }
  // ankle band / sock
  const ax = ex - (ex - kx) * 0.16, ay = ey - (ey - ky) * 0.16; g.lineCap = 'butt';
  if (cos === 0) { seg(g, ax, ay, ex, ey - 0.6, 4.8, LINE); seg(g, ax, ay, ex, ey - 0.6, 4.1, pal.sock); for (let i = 1; i < 3; i++) seg(g, ax + (ex - ax) * i / 3 - 2.4, ay + (ey - ay) * i / 3, ax + (ex - ax) * i / 3 + 2.4, ay + (ey - ay) * i / 3, 0.3, pal.bandSh); }
  else { seg(g, ax, ay, ex, ey - 0.6, 4.8, LINE); seg(g, ax, ay, ex, ey - 0.6, 4.1, pal.sock); for (let i = 0; i < 4; i++) seg(g, ax + (ex - ax) * (i + 0.5) / 4 - 2.2, ay + (ey - ay) * (i + 0.5) / 4, ax + (ex - ax) * (i + 0.5) / 4 + 2.2, ay + (ey - ay) * (i + 0.5) / 4, 0.38, pal.sockSh); }
  g.lineCap = 'round';
  // shoe (follows the shin direction a little when the foot is off the ground)
  const lift = clamp((0 - fy) / 12, 0, 1), fa = Math.atan2(ey - ky, ex - kx), ang = lift > 0.05 ? (fa - Math.PI / 2) * 0.75 : 0;
  g.save(); g.translate(ex, ey); g.rotate(ang);
  const sc = pal.shoe, ss = pal.shoeSh;
  if (cos === 0) poly(g, [[-2.8, -1.2], [2.4, -1.4], [4.6, -1.0], [6.4, -2.8], [7.0, -0.6], [4.6, 1.0], [-3.0, 1.2]], back ? ss : sc, LINE, 0.4);   // curled navy toe
  else poly(g, [[-2.8, -1.6], [2.2, -1.7], [5.0, -0.4], [5.4, 1.1], [-3.0, 1.2]], back ? ss : sc, LINE, 0.4);
  g.restore();
  return [kx, ky, ex, ey];
}

function drawArm(g, pal, cos, sx, sy, tx, ty, sign, back, kind, handAng, o) {
  const [jx, jy, ex, ey] = ik(sx, sy, tx, ty, 7.6, 7.8, sign);
  const bulky = cos === 1;
  const w1 = bulky ? 3.9 : 2.9, w2 = bulky ? 3.6 : 2.6;
  seg(g, sx, sy, jx, jy, w1 + 0.9, LINE); seg(g, jx, jy, ex, ey, w2 + 0.9, LINE);
  seg(g, sx, sy, jx, jy, w1, back ? SKIN_SH : SKIN); seg(g, jx, jy, ex, ey, w2, back ? SKIN_SH : SKIN);
  if (!back) { g.globalAlpha *= 0.5; seg(g, jx + 0.3, jy + 0.9, ex + 0.2, ey + 0.8, w2 * 0.3, SKIN_SH); g.globalAlpha /= 0.5; }
  // forearm muscle line for the vest costume
  if (bulky) seg(g, jx, jy, ex, ey, 0.25, SKIN_SH);
  // bands: upper arm + wrist
  const bandAt = (ax, ay, bx, by, u, w, wd) => { const px = ax + (bx - ax) * u, py = ay + (by - ay) * u, a = Math.atan2(by - ay, bx - ax) + Math.PI / 2; const dx = Math.cos(a) * wd / 2, dy = Math.sin(a) * wd / 2; seg(g, px - dx, py - dy, px + dx, py + dy, w + 0.7, LINE); seg(g, px - dx, py - dy, px + dx, py + dy, w, back ? pal.bandSh : pal.band); };
  bandAt(sx, sy, jx, jy, 0.62, 1.1, bulky ? 4.4 : 3.4); bandAt(sx, sy, jx, jy, 0.78, 1.0, bulky ? 4.4 : 3.4);
  bandAt(jx, jy, ex, ey, 0.8, 0.9, bulky ? 4.2 : 3.2); bandAt(jx, jy, ex, ey, 0.92, 0.9, bulky ? 4.2 : 3.2);
  const ha = Math.atan2(ey - jy, ex - jx) + handAng;
  hand(g, ex, ey, kind, ha, pal, o);
  return [jx, jy, ex, ey, ha];
}

function drawSleeve(g, pal, cos, sx, sy, back) {
  if (cos === 0) {                                          // big puffed light-blue sleeve
    ellipse(g, sx, sy + 0.5, 4.9, 4.4, 0, back ? pal.jacketSh : pal.jacket, LINE, 0.45);
    g.globalAlpha *= 0.65; ellipse(g, sx - 1.4, sy + 1.2, 2.4, 2.3, 0, pal.jacketSh); g.globalAlpha /= 0.65;
    ellipse(g, sx + 1.2, sy - 1.2, 1.9, 1.1, -0.5, pal.jacketHi);
    seg(g, sx - 3.4, sy + 3.3, sx + 3.0, sy + 3.7, 0.35, LINE);
  } else {                                                  // vest: yellow shoulder ring
    ellipse(g, sx, sy + 1.2, 2.6, 1.9, 0.2, null, LINE, 1.5); ellipse(g, sx, sy + 1.2, 2.6, 1.9, 0.2, null, back ? pal.ringSh : pal.ring, 0.8);
  }
}

function drawTorso(g, pal, cos, hx, hy, sx, sy, P, t, back) {
  const lean = sx - hx;
  if (cos === 0) {
    // pink fitted suit (waist -> chest)
    poly(g, [[hx - 4.2, hy + 1.5], [hx + 4.4, hy + 1.5], [sx + 5.2, sy + 1.0], [sx - 5.4, sy + 1.0]], pal.suit, LINE, 0.45);
    g.globalAlpha *= 0.55; poly(g, [[hx - 4.2, hy + 1.5], [hx - 1.2, hy + 1.5], [sx - 1.4, sy + 1.0], [sx - 5.4, sy + 1.0]], pal.suitSh); g.globalAlpha /= 0.55;
    // light-blue cropped jacket with navy opening and the purple spade
    poly(g, [[sx - 5.8, sy - 0.4], [sx + 5.8, sy - 0.4], [sx + 5.0, sy + 6.2], [hx + 3.8, hy - 4.2], [hx - 3.8, hy - 4.2], [sx - 5.0, sy + 6.2]], pal.jacket, LINE, 0.45);
    poly(g, [[sx - 1.8, sy - 0.2], [sx + 2.4, sy - 0.2], [sx + 0.5, sy + 5.6]], pal.under, null);
    g.globalAlpha *= 0.5; poly(g, [[sx - 5.8, sy + 3], [sx - 2, sy + 4], [hx - 3.6, hy - 4.0], [sx - 5.0, sy + 6.2]], pal.jacketSh); g.globalAlpha /= 0.5;
    const spx = sx + 2.9 + lean * 0.05, spy = sy + 2.4;      // spade
    g.fillStyle = pal.spade; g.beginPath(); g.moveTo(spx, spy - 2.2); g.bezierCurveTo(spx + 3.0, spy + 0.2, spx + 2.0, spy + 2.6, spx, spy + 1.4); g.bezierCurveTo(spx - 2.0, spy + 2.6, spx - 3.0, spy + 0.2, spx, spy - 2.2); g.fill(); g.strokeStyle = LINE; g.lineWidth = 0.3; g.stroke();
    poly(g, [[spx - 0.5, spy + 1.2], [spx + 0.5, spy + 1.2], [spx + 0.8, spy + 2.9], [spx - 0.8, spy + 2.9]], pal.spade, LINE, 0.25);
    // yellow sash tied at the hip with sway
    const sw = P.sway + Math.sin(t * 4) * 0.4 + P.lean * 0.15;
    poly(g, [[hx - 4.8, hy - 1.6], [hx + 5.0, hy - 1.6], [hx + 5.0, hy + 2.6], [hx - 4.8, hy + 2.6]], pal.sash, LINE, 0.45);
    poly(g, [[hx - 4.8, hy + 0.8], [hx + 5.0, hy + 0.8], [hx + 5.0, hy + 2.6], [hx - 4.8, hy + 2.6]], pal.sashSh, null);
    // knot + tails
    ellipse(g, hx - 4.0, hy + 0.6, 2.6, 2.2, 0, pal.sash, LINE, 0.4);
    poly(g, [[hx - 5.4, hy + 1.8], [hx - 8.4 - sw - P.wind * 1.4, hy + 7.6], [hx - 5.2 - sw * 0.5 - P.wind * 0.6, hy + 9.2], [hx - 2.8, hy + 2.6]], pal.sash, LINE, 0.4);
    poly(g, [[hx - 3.2, hy + 2.2], [hx - 4.0 - sw * 0.6 - P.wind, hy + 8.6], [hx - 0.6 - sw * 0.3, hy + 8.0], [hx - 0.8, hy + 2.8]], pal.sashSh, LINE, 0.4);
  } else {
    // dark purple sleeveless vest
    poly(g, [[sx - 5.6, sy - 0.4], [sx + 5.6, sy - 0.4], [sx + 4.6, sy + 5.6], [hx + 4.4, hy - 3.2], [hx - 4.2, hy - 3.2], [sx - 4.8, sy + 5.6]], pal.vest, LINE, 0.45);
    g.globalAlpha *= 0.55; poly(g, [[sx - 5.6, sy - 0.4], [sx - 1.0, sy - 0.2], [hx - 1.0, hy - 3.2], [hx - 4.2, hy - 3.2], [sx - 4.8, sy + 5.6]], pal.vestSh); g.globalAlpha /= 0.55;
    // heart (upper chest) + diamond (belly)
    const hx0 = sx + 1.0, hy0 = sy + 2.2; g.fillStyle = pal.heart; g.beginPath(); g.moveTo(hx0, hy0 + 2.4); g.bezierCurveTo(hx0 - 3.2, hy0 - 0.4, hx0 - 1.6, hy0 - 2.6, hx0, hy0 - 0.8); g.bezierCurveTo(hx0 + 1.6, hy0 - 2.6, hx0 + 3.2, hy0 - 0.4, hx0, hy0 + 2.4); g.fill(); g.strokeStyle = LINE; g.lineWidth = 0.28; g.stroke();
    const dx0 = hx + 0.8 + lean * 0.3, dy0 = (sy + hy) / 2 + 2.6; poly(g, [[dx0, dy0 - 2.3], [dx0 + 1.9, dy0], [dx0, dy0 + 2.3], [dx0 - 1.9, dy0]], pal.diamond, LINE, 0.28);
    // pink waistband
    poly(g, [[hx - 4.6, hy - 3.2], [hx + 4.8, hy - 3.2], [hx + 5.0, hy + 2.6], [hx - 4.8, hy + 2.6]], pal.waist, LINE, 0.45);
    poly(g, [[hx - 4.8, hy + 0.2], [hx + 5.0, hy + 0.2], [hx + 5.0, hy + 2.6], [hx - 4.8, hy + 2.6]], pal.waistSh, null);
  }
}

function drawNeckAndHead(g, pal, cos, nx, ny, P, t, wind) {
  // neck
  poly(g, [[nx - 1.8, ny + 1.8], [nx + 1.9, ny + 1.8], [nx + 1.6, ny - 2.8], [nx - 1.4, ny - 2.8]], SKIN, LINE, 0.4);
  g.globalAlpha *= 0.5; poly(g, [[nx - 1.8, ny + 1.8], [nx - 0.2, ny + 1.8], [nx - 0.2, ny - 2.8], [nx - 1.4, ny - 2.8]], SKIN_SH); g.globalAlpha /= 0.5;
  if (cos === 0) {                                          // stacked pink turtleneck
    for (let i = 0; i < 3; i++) { const yy = ny + 1.6 - i * 1.25; poly(g, [[nx - 3.0, yy], [nx + 3.2, yy], [nx + 2.8, yy - 1.3], [nx - 2.6, yy - 1.3]], i % 2 ? pal.collarSh : pal.collar, LINE, 0.34); }
  } else {                                                  // yellow ring collar
    ellipse(g, nx + 0.1, ny + 1.6, 3.6, 1.4, 0, null, LINE, 1.4); ellipse(g, nx + 0.1, ny + 1.6, 3.6, 1.4, 0, null, pal.ring, 0.8);
  }
  g.save(); g.translate(nx + 0.4, ny - 6.2); g.rotate(P.head + P.tilt); g.scale(1.18, 1.18);
  head(g, pal, P, t, wind);
  g.restore();
}

function hairTuft(g, bx, by, tx, ty, w, bend, col, line) {
  const nx = -(ty - by), ny = tx - bx, nl = Math.hypot(nx, ny) || 1, ux = nx / nl * w / 2, uy = ny / nl * w / 2;
  g.beginPath(); g.moveTo(bx - ux, by - uy); g.quadraticCurveTo((bx + tx) / 2 - ux * 0.4 + bend, (by + ty) / 2 - uy * 0.4 - Math.abs(bend) * 0.2, tx, ty); g.quadraticCurveTo((bx + tx) / 2 + ux * 0.5 + bend, (by + ty) / 2 + uy * 0.5, bx + ux, by + uy); g.closePath();
  g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = LINE; g.lineWidth = 0.3; g.lineJoin = 'round'; g.stroke(); }
}

function head(g, pal, P, t, wind) {
  const fl = Math.sin(t * 7) * 0.25, W = wind, sway = P.sway * 0.3;
  const tilt = (k) => W * k;                                 // wind pulls the hair back/down
  // ---- back hair (purple nape) behind the head
  hairTuft(g, -3.4, -0.4, -7.2 - tilt(1.4), 1.2 + tilt(0.5) + sway, 3.6, -0.4, HAIR.darker, true);
  hairTuft(g, -3.0, 1.9, -5.8 - tilt(1.2), 4.4 + tilt(0.6), 3.2, -0.2, HAIR.dark, true);
  hairTuft(g, -3.6, -2.4, -8.2 - tilt(1.8), -2.4 + tilt(0.2), 3.8, -0.5, HAIR.dark, true);
  // ---- ear
  ellipse(g, -2.9, 0.8, 1.15, 1.7, 0.1, SKIN, LINE, 0.35); seg(g, -3.0, 0.2, -2.7, 1.4, 0.2, SKIN_SH);
  // ---- face (3/4 view, facing right)
  g.beginPath();
  g.moveTo(3.2, -4.4); g.bezierCurveTo(4.3, -3.6, 4.5, -2.2, 4.4, -0.9);            // forehead -> brow
  g.lineTo(4.6, -0.3); g.lineTo(5.9, 1.3); g.lineTo(4.7, 1.8);                       // nose
  g.bezierCurveTo(4.8, 2.4, 4.9, 2.7, 4.6, 3.1);                                      // lip
  g.bezierCurveTo(4.3, 4.3, 3.4, 5.4, 2.4, 5.5);                                      // chin tip
  g.bezierCurveTo(0.6, 5.1, -1.6, 4.4, -2.9, 2.4); g.lineTo(-3.4, -2.8); g.bezierCurveTo(-1.8, -4.6, 1.4, -5.2, 3.2, -4.4); g.closePath();
  g.fillStyle = SKIN; g.fill(); g.strokeStyle = LINE; g.lineWidth = 0.42; g.lineJoin = 'round'; g.stroke();
  g.globalAlpha *= 0.55; g.beginPath(); g.moveTo(-3.3, -2.5); g.lineTo(-2.9, 2.4); g.bezierCurveTo(-1.6, 4.0, 0.2, 4.7, 1.4, 5.0); g.bezierCurveTo(0, 3.0, -0.8, 0.5, -1.0, -3.4); g.closePath(); g.fillStyle = SKIN_SH; g.fill(); g.globalAlpha /= 0.55;
  // ---- eyes (half-lidded amber)
  const closed = P.eye === 2, hurt = P.eye === 3, wide = P.eye === 1;
  const eye = (ex, ey, sc, near) => {
    g.save(); g.translate(ex, ey); g.scale(sc, sc);
    if (closed) { seg(g, -1.5, 0.3, 1.5, 0.3, 0.5, LINE); g.restore(); return; }
    if (hurt) { seg(g, -1.2, -0.9, 1.2, 0.9, 0.45, LINE); seg(g, -1.2, 0.9, 1.2, -0.9, 0.45, LINE); g.restore(); return; }
    const lid = wide ? -1.2 : -0.55;
    g.beginPath(); g.moveTo(-1.7, 0.4); g.quadraticCurveTo(0, lid - 0.9, 1.8, 0.2); g.quadraticCurveTo(0.2, 1.2, -1.7, 0.4); g.closePath(); g.fillStyle = '#fffafc'; g.fill();
    g.save(); g.clip(); ellipse(g, 0.5, 0.1, 1.15, 1.25, 0, IRIS); ellipse(g, 0.55, 0.15, 0.55, 0.85, 0, '#2d1a2a'); ellipse(g, 0.15, -0.3, 0.3, 0.3, 0, '#fff'); g.restore();
    g.beginPath(); g.moveTo(-2.0, 0.5); g.quadraticCurveTo(0, lid - 1.2, 2.1, 0.1); g.strokeStyle = LINE; g.lineWidth = 0.62; g.stroke();        // heavy upper lid
    seg(g, -2.0, 0.5, -2.6, 0.1, 0.35, LINE);
    g.beginPath(); g.moveTo(-1.5, 0.7); g.quadraticCurveTo(0.3, 1.4, 1.8, 0.5); g.strokeStyle = SKIN_SH; g.lineWidth = 0.25; g.stroke();
    g.restore();
  };
  eye(0.6, -0.5, 1.0, true); eye(3.7, -0.55, 0.72, false);
  // brows
  g.strokeStyle = '#3c2260'; g.lineCap = 'round';
  g.lineWidth = 0.5; g.beginPath(); g.moveTo(-1.3, hurt ? -1.0 : -2.0); g.quadraticCurveTo(1.0, hurt ? -2.8 : -2.9, 2.5, hurt ? -2.2 : -1.9); g.stroke();
  g.lineWidth = 0.42; g.beginPath(); g.moveTo(3.1, -2.1); g.quadraticCurveTo(4.0, -2.6, 4.6, -2.0); g.stroke();
  // nose shade
  seg(g, 4.7, -0.1, 5.5, 1.2, 0.24, SKIN_SH);
  // ---- face markings: green star (near cheek) + pink teardrop (far cheek)
  g.save(); g.translate(-0.9, 2.3); g.rotate(-0.2);
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.55 : 1.35; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
  g.fillStyle = '#74c44d'; g.fill(); g.strokeStyle = '#2e6a2a'; g.lineWidth = 0.18; g.stroke(); g.restore();
  g.beginPath(); g.moveTo(3.1, 0.8); g.bezierCurveTo(3.9, 1.8, 3.9, 2.8, 3.1, 3.0); g.bezierCurveTo(2.3, 2.8, 2.3, 1.8, 3.1, 0.8); g.fillStyle = '#ec6ea8'; g.fill(); g.strokeStyle = '#8a2f66'; g.lineWidth = 0.18; g.stroke();
  // ---- mouth
  const m = P.mouth;
  if (m === 0) { g.beginPath(); g.moveTo(1.2, 3.5); g.quadraticCurveTo(3.0, 4.2, 4.4, 3.1); g.strokeStyle = '#7a2d55'; g.lineWidth = 0.46; g.stroke(); seg(g, 4.4, 3.1, 4.8, 2.6, 0.4, '#7a2d55'); seg(g, 2.1, 4.1, 3.4, 4.3, 0.3, LIP); }
  else if (m === 1) { g.beginPath(); g.moveTo(1.3, 3.2); g.quadraticCurveTo(3.0, 4.0, 4.6, 2.8); g.quadraticCurveTo(3.2, 5.0, 1.3, 3.2); g.fillStyle = '#5b1a3c'; g.fill(); g.strokeStyle = '#7a2d55'; g.lineWidth = 0.35; g.stroke(); seg(g, 1.9, 3.5, 4.2, 3.2, 0.3, '#fff'); }
  else if (m === 2) { g.beginPath(); g.moveTo(1.0, 3.0); g.quadraticCurveTo(3.0, 4.2, 4.8, 2.6); g.quadraticCurveTo(4.0, 6.0, 2.4, 5.6); g.quadraticCurveTo(1.0, 5.0, 1.0, 3.0); g.fillStyle = '#4a1230'; g.fill(); g.strokeStyle = '#7a2d55'; g.lineWidth = 0.35; g.stroke(); seg(g, 1.6, 3.5, 4.4, 3.1, 0.45, '#fff'); ellipse(g, 3.0, 5.0, 1.0, 0.6, 0, '#e0607f'); }
  else { g.beginPath(); g.ellipse(3.0, 3.7, 0.9, 0.6, 0, 0, TAU); g.fillStyle = '#5b1a3c'; g.fill(); }
  // ---- hair front: flame swept crown, 3 tones + streaks
  const wk = 1 + 0.12 * Math.sin(t * 6), wf = tilt(1), up = 1 - Math.min(0.6, Math.max(0, W - 0.8) * 0.45);
  const crown = [
    [3.1, -4.4, 5.0 - wf * 0.6, -9.6 * up + 0.5, 3.2, 0.4], [1.9, -5.3, 2.8 - wf * 0.8, -12.2 * up, 3.4, 0.5], [0.4, -5.7, -0.2 - wf * 1.1, -13.0 * up - fl, 3.6, 0.3],
    [-1.2, -5.5, -3.0 - wf * 1.5, -12.3 * up + fl, 3.6, -0.3], [-2.7, -4.7, -6.0 - wf * 1.9, -10.4 * up, 3.4, -0.6], [-3.6, -3.2, -8.2 - wf * 2.2, -7.0 * up, 3.2, -0.8],
  ];
  // purple under-layer
  for (const [bx, by, tx, ty, w, bd] of crown) hairTuft(g, bx - 0.6, by + 0.6, tx - 0.5, ty + 1.2, w + 1.2, bd, HAIR.dark, true);
  // base mass over the skull
  g.beginPath(); g.moveTo(3.6, -4.0); g.bezierCurveTo(3.4, -6.4, 0.4, -7.4, -2.6, -6.4); g.bezierCurveTo(-4.4, -5.2, -4.4, -1.2, -3.6, 0.6); g.lineTo(-3.4, -2.8); g.bezierCurveTo(-1.6, -4.4, 1.2, -4.8, 3.6, -4.0); g.closePath();
  g.fillStyle = HAIR.base; g.fill(); g.strokeStyle = LINE; g.lineWidth = 0.35; g.stroke();
  // fringe locks sweeping back over the forehead
  hairTuft(g, 3.6, -4.1, 0.8 - wf, -4.9, 2.2, -0.3, HAIR.mid, true); hairTuft(g, 2.6, -5.0, -0.8 - wf, -6.8, 2.4, -0.4, HAIR.base, true);
  for (let i = 0; i < crown.length; i++) { const [bx, by, tx, ty, w, bd] = crown[i]; hairTuft(g, bx, by, tx, ty, w, bd, i % 2 ? HAIR.mid : HAIR.base, true); hairTuft(g, bx + 0.2, by - 0.2, tx * 0.97, ty * 0.97 + 0.6, w * 0.38, bd, i % 2 ? HAIR.hi : HAIR.mid, false); }
  // purple streaks flowing through the crimson
  g.strokeStyle = HAIR.dark; g.lineCap = 'round'; g.lineWidth = 0.55;
  for (let i = 0; i < 4; i++) { const k = i * 1.6; g.beginPath(); g.moveTo(2.4 - k, -4.8 - i * 0.4); g.quadraticCurveTo(0.6 - k - wf, -7.6 - i * 0.6, -2.4 - k - wf * 1.5, -9.0 - i * 0.7); g.stroke(); }
  g.strokeStyle = HAIR.hi; g.lineWidth = 0.28; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(2.8 - i * 1.7, -5.2); g.quadraticCurveTo(1.6 - i * 1.7 - wf * 0.5, -8.0, 0.2 - i * 1.9 - wf, -9.6); g.stroke(); }
  // loose strand hanging in front of the ear
  g.beginPath(); g.moveTo(-2.7, -2.4); g.quadraticCurveTo(-3.4 - wf, 0.4, -2.6 - wf * 0.5, 3.6); g.strokeStyle = HAIR.darker; g.lineWidth = 0.6; g.stroke();
}

/* ------------------------------------------------------------------ main entry */
/** Draws Hisoka. (x,y) = feet; dir = ±1. o: { alpha, ghost, tintCol, costume, prev:{anim,t}, blend, rot, vx } */
export function drawHisoka(g, anim, t, x, y, dir, o = {}) {
  const cos = o.costume ? 1 : 0, pal = HISOKA_PAL[cos];
  let P = hPose(anim, t);
  if (o.prev && o.blend < 1) P = blendPose(hPose(o.prev.anim, o.prev.t), P, sm(clamp(o.blend, 0, 1)));
  g.save();
  g.imageSmoothingEnabled = true; g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(x + P.dx, y); g.scale(dir, 1);
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  if (o.rot) g.rotate(o.rot);
  if (P.rot) { g.translate(0, -3); g.rotate(P.rot); g.translate(0, 3); }
  const hipY = -18 + P.crouch + P.bob, hx = P.lean * 0.12, shY = hipY - 13.6, shX = P.lean;
  const wind = P.wind + (o.vx ? clamp(Math.abs(o.vx) / 120, 0, 1) * 0.5 : 0);
  // ghost / tint mode: draw everything as a silhouette (used for Kage-style markers, afterimages)
  if (o.tintCol) { g.filter = 'none'; }
  // order: back arm, back leg, torso, front leg, head, front arm
  const bShX = shX - 3.0, fShX = shX + 3.0;
  if (cos === 1) drawSleeve(g, pal, 1, bShX, shY + 0.6, true);
  drawArm(g, pal, cos, bShX, shY + 0.9, bShX + P.hB[0] + 0.0, P.hB[1] + P.bob * 0 + (P.crouch ? 0 : 0), P.eB, true, P.kindB, P.kindB === 'hip' ? 0.35 : 0, o);
  if (cos === 0) drawSleeve(g, pal, 0, bShX, shY + 0.6, true);
  drawLeg(g, pal, cos, hx - 1.8, hipY + 1, P.fB[0], P.fB[1], -1, true);
  drawTorso(g, pal, cos, hx, hipY, shX, shY, P, t, false);
  drawLeg(g, pal, cos, hx + 1.8, hipY + 1, P.fF[0], P.fF[1], -1, false);
  drawNeckAndHead(g, pal, cos, shX + 0.8, shY - 0.6, P, t, wind);
  if (cos === 0) drawSleeve(g, pal, 0, fShX, shY + 0.6, false);
  const fa = drawArm(g, pal, cos, fShX, shY + 0.9, P.hF[0] + 0, P.hF[1], P.eF, false, P.kindF, P.kindF === 'card' ? P.cardAng + 0.5 : P.kindF === 'fan' ? P.cardAng + 1.5 : 0, o);
  if (cos === 1) drawSleeve(g, pal, 1, fShX, shY + 0.6, false);
  g.restore();
  return P;
}

/** Hand position helper for the renderer (spawn points of effects), in character space (dir already applied by caller). */
export function hisokaHand(anim, t) { const P = hPose(anim, t); return { x: P.hF[0], y: P.hF[1], flash: P.flash }; }
