// Maggs · animation library.
// A pose is a flat object of numbers (joint angles in radians, offsets in metres) plus an expression name.
// Clips are pure functions of time that return a pose, so they can be blended, scrubbed and tested.
// Conventions: limbs hang along -Y; +X rotation on a limb swings it backwards; hips use hpX = -forward angle.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t) => Math.pow(clamp(t, 0, 1), 2);
export const easeInOut = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOutBack = (t) => { t = clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

export function rest() {
  return {
    expr: 'neutral', mouth: 0, blink: 0, lookX: 0, lookY: 0,
    px: 0, py: 0, pz: 0, pitch: 0, roll: 0, yaw: 0, lift: 0, stretch: 0, snap: 1, gripOff: 0.092,
    pelX: 0, pelY: 0, pelZ: 0, spX: 0, spY: 0, spZ: 0, chX: 0, chY: 0, chZ: 0, neX: 0, neY: 0, neZ: 0, heX: 0, heY: 0, heZ: 0,
    shXL: 0.04, shYL: 0, shZL: 0.1, elXL: 0.14, wrXL: 0, wrYL: -1.1, wrZL: 0,
    shXR: 0.04, shYR: 0, shZR: -0.1, elXR: 0.14, wrXR: 0, wrYR: 1.1, wrZR: 0,
    thL: 0.2, inL: 0.25, miL: 0.28, riL: 0.32, piL: 0.36, spL: 0.15,
    thR: 0.2, inR: 0.25, miR: 0.28, riR: 0.32, piR: 0.36, spR: 0.15,
    hpXL: 0, hpYL: 0, hpZL: 0.02, knL: 0.02, anL: 0, hpXR: 0, hpYR: 0, hpZR: -0.02, knR: 0.02, anR: 0,
    ikWL: 0, ikXL: 0, ikYL: 0, ikZL: 0, hnXL: 0, hnYL: 0, hnZL: 1, plXL: 0.5, plYL: -1, plZL: -0.3,
    ikWR: 0, ikXR: 0, ikYR: 0, ikZR: 0, hnXR: 0, hnYR: 0, hnZR: 1, plXR: -0.5, plYR: -1, plZR: -0.3,
  };
}
export const P = (o) => Object.assign(rest(), o);

// linear blend of two poses; string values switch at the half-way point
export function mix(a, b, t) {
  t = clamp(t, 0, 1);
  const o = {};
  for (const k in a) o[k] = typeof a[k] === 'string' ? (t < 0.5 ? a[k] : b[k]) : a[k] + (b[k] - a[k]) * t;
  return o;
}

export const fist = (side, c = 1) => ({ ['th' + side]: c * 0.9, ['in' + side]: c, ['mi' + side]: c, ['ri' + side]: c, ['pi' + side]: c, ['sp' + side]: 0 });
export const openHand = (side, c = 0.08) => ({ ['th' + side]: 0.1, ['in' + side]: c, ['mi' + side]: c, ['ri' + side]: c, ['pi' + side]: c, ['sp' + side]: 0.8 });
export const peaceHand = (side) => ({ ['th' + side]: 0.95, ['in' + side]: 0.02, ['mi' + side]: 0.02, ['ri' + side]: 1, ['pi' + side]: 1, ['sp' + side]: 1.6 });

// legs from a thigh angle (forward, rad). Keeps the ankle under the hip and the foot flat.
export function squatLegs(alpha, side = 'both') {
  const ratio = clamp((0.4 * Math.sin(alpha)) / 0.36, -0.98, 0.98);
  const beta = alpha + Math.asin(ratio);
  const o = {};
  for (const s of ['L', 'R']) { o['hpX' + s] = -alpha; o['kn' + s] = beta; o['an' + s] = alpha - beta; }
  return o;
}

/* ----------------------------------------------------------------- clips */
const TAUv = Math.PI * 2;
export const CLIPS = {};
export const CLIP_INFO = {};
const def = (name, loop, dur, fn) => { CLIPS[name] = fn; CLIP_INFO[name] = { loop, dur }; };

def('idle', true, 4, (t) => {
  const b = Math.sin(t * 1.6), sw = Math.sin(t * 0.75);
  return P({
    expr: 'smile', chX: 0.025 * b, spX: 0.012 * b, heX: -0.03 * b + 0.02, heZ: 0.05 * sw, heY: 0.06 * Math.sin(t * 0.5), pelZ: 0.025 * sw, pelY: 0.03 * sw,
    shXL: 0.04 + 0.025 * b, shXR: 0.04 - 0.02 * b, hpZL: 0.03 + 0.01 * sw, hpZR: -0.03 + 0.01 * sw, elXL: 0.16, elXR: 0.2,
    mouth: 0, pelX: 0.01,
  });
});

def('walk', true, 1.1, (t) => {
  const phi = (t / 1.1) * TAUv, o = {};
  for (const [s, ph] of [['L', 0], ['R', Math.PI]]) {
    const a = phi + ph, sn = Math.sin(a), cs = Math.cos(a);
    o['hpX' + s] = -0.46 * sn - 0.04; o['kn' + s] = 0.08 + 0.85 * Math.pow(Math.max(0, cs), 2);
    o['an' + s] = 0.18 * sn - 0.08 * Math.max(0, cs);
    o['shX' + s] = 0.42 * sn * (s === 'L' ? 1 : 1) * 1; o['elX' + s] = 0.3 + 0.2 * Math.max(0, -sn);
  }
  o.shXR = -0.42 * Math.sin(phi) * -1 * -1; // opposite swing
  o.shXL = 0.42 * Math.sin(phi); o.shXR = 0.42 * Math.sin(phi + Math.PI);
  return P({ ...o, expr: 'smile', spY: 0.1 * Math.sin(phi), pelY: -0.12 * Math.sin(phi), chY: 0.05 * Math.sin(phi), spX: 0.04, heX: -0.03, heY: -0.05 * Math.sin(phi), lift: 0.012 * Math.cos(phi * 2), pelZ: 0.04 * Math.sin(phi) });
});

export function runPose(phi, o = {}) {
  const r = {};
  for (const [s, ph] of [['L', 0], ['R', Math.PI]]) {
    const a = phi + ph, sn = Math.sin(a), cs = Math.cos(a);
    r['hpX' + s] = -(0.2 + 0.85 * sn); r['kn' + s] = 0.35 + 1.55 * Math.max(0, cs) * (cs > 0 ? 1 : 0) + 0.2 * Math.max(0, -sn);
    r['an' + s] = 0.3 * sn;
  }
  const sA = Math.sin(phi), sB = Math.sin(phi + Math.PI);
  r.shXL = 0.95 * sA - 0.1; r.shXR = 0.95 * sB - 0.1; r.elXL = 1.45 - 0.2 * sA; r.elXR = 1.45 - 0.2 * sB;
  r.shZL = 0.22; r.shZR = -0.22; r.wrYL = -0.5; r.wrYR = 0.5;
  Object.assign(r, fist('L', 0.55), fist('R', 0.55));
  return P({
    ...r, spX: 0.22, chX: 0.1, heX: -0.24, spY: 0.2 * sA, chY: 0.05 * sA, pelY: -0.18 * sA, pelZ: 0.03 * sA, lift: 0.06 * Math.max(0, Math.sin(phi * 2 + 0.6)),
    expr: 'happy', mouth: 0.2, ...o,
  });
}
def('run', true, 0.62, (t) => runPose((t / 0.62) * TAUv));

// jump building blocks (also used by the intro)
export function crouchPose(u) {
  const s = easeInOut(u);
  return P({ ...squatLegs(0.35 + 0.8 * s), spX: 0.3 * s, chX: 0.15 * s, heX: -0.3 * s, shXL: 0.6 * s, shXR: 0.6 * s, elXL: 0.3, elXR: 0.3, expr: 'excited', ...fist('L', 0.6), ...fist('R', 0.6), pelZ: 0 });
}
export function airPose(u) {
  const s = sstep(u);
  return P({
    ...squatLegs(lerp(0.45, 0.25, s)), hpXR: -lerp(0.55, 0.15, s), knR: lerp(1.3, 0.5, s), anR: -0.5, snap: 0,
    shXL: lerp(0.5, -2.9, s), shXR: lerp(0.5, -2.9, s), shZL: lerp(0.3, 0.35, s), shZR: lerp(-0.3, -0.35, s), elXL: 0.1, elXR: 0.1, spX: lerp(0.1, -0.05, s), expr: 'excited', stretch: 0.05 * s,
    ...openHand('L', 0.1), ...openHand('R', 0.1),
  });
}
export function landPose(u) {
  const s = Math.sin(clamp(u, 0, 1) * Math.PI);
  const down = 1 - easeOut(u);
  return P({ ...squatLegs(0.2 + 0.85 * (0.6 * s + 0.4 * down)), spX: 0.28 * s, heX: -0.2 * s, shXL: -0.2 * s, shXR: -0.2 * s, shZL: 0.5 * s, shZR: -0.5 * s, expr: 'happy', stretch: -0.04 * s });
}
def('jump', true, 2.0, (t) => {
  const u = t % 2.0;
  if (u < 0.4) return crouchPose(u / 0.4);
  if (u < 1.2) {
    const a = (u - 0.4) / 0.8, p = airPose(Math.min(1, a * 1.6));
    p.lift = 0.5 * 4 * a * (1 - a); return p;
  }
  if (u < 1.6) return landPose((u - 1.2) / 0.4);
  return mix(landPose(1), CLIPS.idle(u), sstep((u - 1.6) / 0.4));
});
def('land', true, 1.6, (t) => { const u = t % 1.6; return u < 0.6 ? landPose(u / 0.6) : mix(landPose(1), CLIPS.idle(u), sstep((u - 0.6) / 0.6)); });

// grab: both arms reach for a bar above her head and close their hands on it
export function reachUp(ctx, w, bar = 2.02, close = 1, spread = 0.2) {
  const L = ctx.W(spread, bar, 0.0), R = ctx.W(-spread, bar, 0.0), pl = ctx.D(0.7, -0.4, 0.2), pr = ctx.D(-0.7, -0.4, 0.2), h = ctx.D(0, 0, -1);
  return {
    ikWL: w, ikXL: L[0], ikYL: L[1], ikZL: L[2], plXL: pl[0], plYL: pl[1], plZL: pl[2], hnXL: h[0], hnYL: h[1], hnZL: h[2],
    ikWR: w, ikXR: R[0], ikYR: R[1], ikZR: R[2], plXR: pr[0], plYR: pr[1], plZR: pr[2], hnXR: h[0], hnYR: h[1], hnZR: h[2],
    ...fist('L', close), ...fist('R', close),
  };
}
def('grab', true, 3.0, (t, ctx) => {
  const u = t % 3.0, w = sstep(u / 0.8), c = sstep((u - 0.7) / 0.3) * (1 - sstep((u - 2.4) / 0.4));
  return P({ ...reachUp(ctx, w * (1 - sstep((u - 2.4) / 0.5)), 2.0, c), expr: u < 1 ? 'playful' : 'effort', ...squatLegs(0.04 + 0.05 * w), heX: -0.2 * w, snap: 1 });
});
def('pull', true, 2.4, (t, ctx) => {
  const u = (t % 2.4) / 2.4, pul = 0.5 - 0.5 * Math.cos(u * TAUv);
  const bar = 2.0 - 0.75 * pul, sq = pul * 0.9;
  return P({ ...reachUp(ctx, 1, bar, 1), ...squatLegs(0.05 + 0.9 * sq), spX: 0.18 * sq, chX: 0.1 * sq, heX: -0.25 + 0.1 * sq, expr: 'effort', mouth: 0 });
});

def('wave', true, 2.4, (t) => {
  const u = t % 2.4, up = sstep(u / 0.4) * (1 - sstep((u - 2.0) / 0.4)), w = Math.sin(u * 13);
  return P({
    expr: 'happy', mouth: 0.25 + 0.2 * Math.sin(u * 5), shZL: lerp(0.1, 2.35, up), shXL: lerp(0.04, -0.15, up), elXL: lerp(0.14, 1.0 + 0.1 * w, up), wrXL: 0.0, wrYL: lerp(-1.1, -0.2, up), wrZL: 0.55 * w * up,
    ...openHand('L', 0.05), heZ: 0.1 * up, heY: 0.12 * up, spZ: -0.05 * up, pelZ: 0.04 * up, chZ: -0.05 * up, shXR: 0.04 + 0.04 * up,
  });
});

def('celebrate', true, 1.4, (t) => {
  const u = (t % 1.4) / 1.4, hop = Math.max(0, Math.sin(u * TAUv));
  const arms = 2.55 + 0.25 * Math.sin(u * TAUv * 2);
  return P({
    expr: u < 0.7 ? 'excited' : 'happy', mouth: 0.5, lift: 0.22 * hop, snap: 1, shZL: arms, shZR: -arms, shXL: -0.2, shXR: -0.2, elXL: 0.3, elXR: 0.3,
    ...squatLegs(0.12 + 0.35 * (1 - hop)), hpXR: -0.12 - 0.3 * hop, knR: 0.3 + 0.9 * hop, heZ: 0.12 * Math.sin(u * TAUv), spZ: 0.07 * Math.sin(u * TAUv), stretch: 0.04 * hop,
    ...fist('L', 0.9), ...fist('R', 0.9), wrYL: -0.3, wrYR: 0.3,
  });
});

def('laugh', true, 2.0, (t) => {
  const sh = Math.sin(t * 38), sl = Math.sin(t * 9);
  return P({
    expr: 'laugh', mouth: 0.5 + 0.5 * Math.abs(Math.sin(t * 9)), heX: -0.28 + 0.05 * sl, heZ: 0.1 * Math.sin(t * 1.3), chX: -0.1 + 0.05 * sh, spX: -0.06 + 0.02 * sh, py: 0.006 * sh, pelZ: 0.02 * sl,
    shXL: -0.35, elXL: 1.2, shZL: 0.3, wrYL: -0.2, shXR: -0.1, elXR: 1.0, shZR: -0.25, wrYR: 0.2, ...fist('L', 0.4), ...fist('R', 0.4), lift: 0.005 * Math.abs(sh),
  });
});

export const CLIP_ORDER = ['idle', 'walk', 'run', 'jump', 'land', 'grab', 'pull', 'wave', 'celebrate', 'laugh'];

// a context that places model-space points directly in world space (root at origin, no yaw, scale 1)
export const IDENTITY_CTX = { W: (x, y, z) => [x, y, z], D: (x, y, z) => [x, y, z] };

// Facial expression library (names understood by the face painter)
export const EXPRESSIONS = ['neutral', 'smile', 'playful', 'happy', 'laugh', 'surprised', 'excited', 'wink', 'effort'];
