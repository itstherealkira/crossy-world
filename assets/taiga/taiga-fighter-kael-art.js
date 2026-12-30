// Taiga · THE LAST NIGHT — Kael Virest sprite art: a tiny pixel rasterizer (hard edges, 1px outline) plus the
// animation frames for Kael, the Jade Warden (his winged courier) and the shadow hounds.
// The rasterizer itself has no DOM dependency; canvases are only made in blitSprite().
export const ART = 1.5;                                   // art pixels per logical pixel (= 2×2 screen pixels at 3× render)

const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

export class Pix {
  /** w,h in art pixels; (ox,oy) = where local (0,0) lands inside the buffer */
  constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint8ClampedArray(w * h * 4); this.m = null; }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255;
  }
  filled(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  /** local -> buffer coordinates, applying the optional rotation {a, cx, cy, flip} */
  pt(x, y) {
    const m = this.m;
    if (m) { const dx = (x - m.cx) * (m.flip || 1), dy = y - m.cy, co = Math.cos(m.a), si = Math.sin(m.a); x = m.cx + dx * co - dy * si + (m.tx || 0); y = m.cy + dx * si + dy * co + (m.ty || 0); }
    return [x + this.ox, y + this.oy];
  }
  poly(points, color) {
    const c = hex(color), p = points.map((q) => this.pt(q[0], q[1]));
    let y0 = Infinity, y1 = -Infinity; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[i], b = p[j];
        if ((a[1] > yc) !== (b[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) this.set(x, y, c);
    }
  }
  /** thick tapered segment with square ends */
  seg(x0, y0, x1, y1, w0, w1, color) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    this.poly([[x0 + nx * w0 / 2, y0 + ny * w0 / 2], [x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [x0 - nx * w0 / 2, y0 - ny * w0 / 2]], color);
  }
  rect(x, y, w, h, color) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color); }
  dot(x, y, color) { const [a, b] = this.pt(x + 0.5, y + 0.5); this.set(Math.floor(a), Math.floor(b), hex(color)); }
  disc(x, y, r, color) { const n = 14, pts = []; for (let i = 0; i < n; i++) pts.push([x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r]); this.poly(pts, color); }
  outline(color) {
    const c = hex(color), edge = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.filled(x, y) && (this.filled(x - 1, y) || this.filled(x + 1, y) || this.filled(x, y - 1) || this.filled(x, y + 1))) edge.push([x, y]);
    for (const [x, y] of edge) this.set(x, y, c);
  }
  /** copy the opaque pixels of another buffer, its local origin placed at (x,y) here */
  put(src, x = 0, y = 0) {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const s = (j * src.w + i) * 4; if (!src.d[s + 3]) continue;
      this.set(Math.round(i - src.ox + x + this.ox), Math.round(j - src.oy + y + this.oy), [src.d[s], src.d[s + 1], src.d[s + 2]]);
    }
  }
}

/* ------------------------------------------------------------------ Kael */
const K = {
  line: '#08070c', hair: '#2f7a3d', hairD: '#1d5230', hairL: '#4aa258', skin: '#f2cdb4', skinD: '#c99a86', eye: '#35d060',
  coat: '#e4e0e8', coatS: '#a9a2b6', coatD: '#776f86', black: '#1c1a24', blackL: '#322e3e', sash: '#24603a', sashL: '#3b8a55',
  wrap: '#d8d2c6', wrapD: '#9b9488', boot: '#2a2630', bootL: '#453f4e', strap: '#3f7a48', steel: '#dfe6f0', steelD: '#8f9bb0', gun: '#4a4f5e', gunL: '#7d8499',
};

const dirv = (a, l) => [Math.sin(a) * l, Math.cos(a) * l];          // angle 0 = hanging down, +π/2 = forward
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const mix = (a, b, u) => a + (b - a) * u;
const clamp01 = (u) => Math.max(0, Math.min(1, u));

export const BASE = {
  bob: 0, lean: 0, hipX: 0, aF: 0.12, aF2: 0.22, aB: -0.12, aB2: 0.05, lF: 0.14, lF2: 0.02, lB: -0.12, lB2: -0.06,
  flare: 0, wind: 0, head: 0, sword: 0, swordA: 1.6, gun: 0, rot: 0, open: 0, flash: 0,
};

/** Draws Kael in pose P with feet at local (0,0), facing right. */
export function paintKael(p, P, part = 'all') {
  const bob = P.bob, hip = [P.hipX, -29 + bob], lean = P.lean;
  const sh = [hip[0] + lean, hip[1] - 17];
  const hd = [sh[0] + lean * 0.35 + P.head * 2, sh[1] - 9];
  const shF = [sh[0] + 1, sh[1] + 2], shB = [sh[0] - 2, sh[1] + 2];

  const arm = (s, a1, a2, far) => {
    const e = add(s, dirv(a1, 9)), h = add(e, dirv(a2, 8));
    p.seg(s[0], s[1], e[0], e[1], 5, 6, far ? K.black : K.blackL);           // wide black sleeve
    p.seg(e[0], e[1], mix(e[0], h[0], 0.35), mix(e[1], h[1], 0.35), 6, 5, far ? K.black : K.blackL);
    p.seg(mix(e[0], h[0], 0.3), mix(e[1], h[1], 0.3), h[0], h[1], 3.6, 3.2, far ? K.wrapD : K.wrap);
    p.seg(mix(e[0], h[0], 0.55), mix(e[1], h[1], 0.55), mix(e[0], h[0], 0.62), mix(e[1], h[1], 0.62), 3.8, 3.8, K.wrapD);
    p.disc(h[0], h[1], 2.2, far ? K.skinD : K.skin);
    return h;
  };
  const leg = (a1, a2, far, ox) => {
    const h = [hip[0] + ox, hip[1]], knee = add(h, dirv(a1, 14)), foot = add(knee, dirv(a2, 13));
    p.seg(h[0], h[1], knee[0], knee[1], 7, 6.4, far ? K.black : K.blackL);
    p.seg(knee[0], knee[1], mix(knee[0], foot[0], 0.55), mix(knee[1], foot[1], 0.55), 6.4, 6, far ? K.black : K.blackL);
    const a = [mix(knee[0], foot[0], 0.45), mix(knee[1], foot[1], 0.45)];
    p.seg(a[0], a[1], foot[0], foot[1], 5, 4.4, far ? K.boot : K.bootL);
    p.poly([[foot[0] - 2.5, foot[1] - 2], [foot[0] + 3, foot[1] - 2], [foot[0] + 6, foot[1] + 0.5], [foot[0] + 6, foot[1] + 2], [foot[0] - 2.5, foot[1] + 2]], far ? K.boot : K.bootL);
    for (const u of [0.55, 0.74]) p.seg(mix(knee[0], foot[0], u), mix(knee[1], foot[1], u), mix(knee[0], foot[0], u + 0.07), mix(knee[1], foot[1], u + 0.07), 5.2, 5.2, K.strap);
  };
  // ragged coat tail: jagged hem that trails behind when moving
  const tail = (front) => {
    const f = P.flare, w = P.wind, by = hip[1] + 21 - f * 6;
    const back = -9 - f * 13 - w * 3;
    if (!front) {
      p.poly([[sh[0] - 3, sh[1] + 14], [hip[0] + 2, hip[1] + 2], [hip[0] + 1, by - 3], [hip[0] - 2, by + 2], [hip[0] - 4, by - 3],
        [hip[0] + back + 4, by + 1], [hip[0] + back + 3, by - 5], [hip[0] + back - 3, by - 2 - f * 6], [hip[0] + back + 2, by - 10 - f * 4], [hip[0] - 5, hip[1]]], K.coatS);
      p.poly([[hip[0] - 3, hip[1] + 3], [hip[0] + back + 5, by - 6], [hip[0] - 4, by - 6]], K.coatD);
    } else {
      p.poly([[hip[0] - 5, hip[1] - 1], [hip[0] + 0, hip[1] - 1], [hip[0] - 1, by - 8], [hip[0] - 3, by], [hip[0] - 5, by - 6], [hip[0] - 8 - f * 9, by - 1 - f * 5], [hip[0] - 7 - f * 4, hip[1] + 6]], K.coat);
      p.seg(hip[0] - 4, hip[1] + 4, hip[0] - 6 - f * 7, by - 5 - f * 3, 1.4, 1, K.coatS);
    }
  };

  if (part === 'all' || part === 'back') {
    const hb = arm(shB, P.aB, P.aB2, true);
    if (P.gun && P.gun > 1) { p.seg(hb[0], hb[1], hb[0] + 4, hb[1], 2.4, 2.4, K.gun); }
    tail(false);
    leg(P.lB, P.lB2, true, -2);
  }
  if (part === 'all' || part === 'body') {
    leg(P.lF, P.lF2, false, 2);
    // torso: black under-clothes, white coat open at the front
    p.poly([[sh[0] - 5, sh[1]], [sh[0] + 5, sh[1]], [hip[0] + 5, hip[1] + 1], [hip[0] - 5, hip[1] + 1]], K.coat);
    p.poly([[sh[0] + 1, sh[1]], [sh[0] + 5, sh[1] + 1], [hip[0] + 5, hip[1]], [hip[0] + 2, hip[1]]], K.black);
    p.poly([[sh[0] - 5, sh[1] + 1], [sh[0] - 2, sh[1] + 3], [hip[0] - 3, hip[1] - 2], [hip[0] - 5, hip[1] - 2]], K.coatS);
    tail(true);
    p.poly([[hip[0] - 6, hip[1] - 4], [hip[0] + 5.5, hip[1] - 4], [hip[0] + 5.5, hip[1]], [hip[0] - 6, hip[1]]], K.sash);
    p.rect(hip[0] - 4, hip[1] - 3.4, 8, 1.2, K.sashL);
    // white shoulder with grey shading + tall black collar with white trim
    p.poly([[sh[0] - 6, sh[1] - 1], [sh[0] + 3, sh[1] - 1], [sh[0] + 4, sh[1] + 6], [sh[0] - 1, sh[1] + 9], [sh[0] - 6, sh[1] + 5]], K.coat);
    p.poly([[sh[0] - 6, sh[1] + 2], [sh[0] - 3, sh[1] + 4], [sh[0] - 2, sh[1] + 8], [sh[0] - 6, sh[1] + 5]], K.coatS);
    p.poly([[sh[0] - 4, sh[1] - 4], [sh[0] + 5, sh[1] - 4], [sh[0] + 4, sh[1] + 1], [sh[0] - 3, sh[1] + 1]], K.black);
    p.seg(sh[0] - 4.5, sh[1] - 4, sh[0] + 5.5, sh[1] - 4, 1.4, 1.4, K.coat);
  }
  if (part === 'all' || part === 'head') paintHead(p, hd, P);
  if (part === 'all' || part === 'arm') {
    const hf = arm(shF, P.aF, P.aF2, false);
    if (P.sword) {
      const tip = add(hf, dirv(P.swordA, 24)), g = add(hf, dirv(P.swordA, 3));
      p.seg(hf[0] - dirv(P.swordA, 4)[0], hf[1] - dirv(P.swordA, 4)[1], g[0], g[1], 2.2, 2.2, K.black);
      p.seg(g[0] - dirv(P.swordA + 1.57, 3)[0], g[1] - dirv(P.swordA + 1.57, 3)[1], g[0] + dirv(P.swordA + 1.57, 3)[0], g[1] + dirv(P.swordA + 1.57, 3)[1], 1.6, 1.6, K.sash);
      p.seg(g[0], g[1], tip[0], tip[1], 3, 1, K.steel);
      p.seg(g[0], g[1] + 1, tip[0], tip[1] + 0.6, 1, 0.6, K.steelD);
    }
    if (P.gun) {
      const u = dirv(P.aF2, 1), m = add(hf, [u[0] * 8, u[1] * 8]);
      p.seg(hf[0], hf[1] - 1, m[0], m[1] - 1, 3.2, 3, K.gun);
      p.seg(hf[0] + u[0] * 2, hf[1] - 2.4, m[0], m[1] - 2.4, 1, 1, K.gunL);
      p.seg(hf[0], hf[1], hf[0] - u[1] * 1 - 1, hf[1] + 4, 2.6, 2.4, K.black);
      if (P.flash) {
        const fx = m[0] + u[0] * 3, fy = m[1] - 1 + u[1] * 3;
        p.poly([[fx - 3, fy], [fx + 1, fy - 2], [fx + 2, fy - 5], [fx + 4, fy - 1], [fx + 9, fy], [fx + 4, fy + 2], [fx + 3, fy + 5], [fx + 1, fy + 2]], '#ffd46a');
        p.disc(fx + 2, fy, 2, '#ffffff');
      }
    }
    if (P.open) p.seg(hf[0], hf[1], hf[0] + 3, hf[1] - 2.5, 1.6, 1.4, K.skin);
  }
}

function paintHead(p, hd, P) {
  const [x, y] = hd, w = P.wind * 1.5 + P.flare * 1.5;
  // hair behind
  p.poly([[x - 1, y - 8], [x - 6, y - 7], [x - 11 - w, y - 8], [x - 8, y - 4], [x - 12 - w, y - 2], [x - 8, y - 1], [x - 11 - w, y + 3], [x - 6, y + 2], [x - 7 - w, y + 6], [x - 2, y + 3], [x, y]], K.hairD);
  // face + neck
  p.poly([[x - 3, y - 5], [x + 5, y - 5], [x + 6, y], [x + 7, y + 1.5], [x + 5.5, y + 2], [x + 5, y + 4.5], [x + 2, y + 6], [x - 3, y + 3]], K.skin);
  p.poly([[x - 2, y + 3], [x + 2, y + 5], [x + 2, y + 8], [x - 2, y + 8]], K.skinD);
  p.rect(x - 2.5, y - 1, 2, 3, K.skinD);
  // eye + mouth (calm, serious)
  p.rect(x + 2.4, y - 1.6, 3, 1, K.line); p.rect(x + 3, y - 0.6, 1.6, 1.6, K.eye); p.dot(x + 4, y + 3, K.skinD);
  // spiky fringe
  p.poly([[x - 6, y - 2], [x - 7, y - 7], [x - 9 - w, y - 11], [x - 4, y - 9], [x - 5, y - 14], [x - 0.5, y - 10], [x + 1, y - 15], [x + 3.5, y - 10], [x + 8, y - 12], [x + 6.5, y - 8], [x + 10, y - 6], [x + 7, y - 4], [x + 7.5, y - 0.5], [x + 4.5, y - 3], [x + 2.5, y + 1], [x + 1.5, y - 3.5], [x - 0.5, y - 1], [x - 2, y - 3.5], [x - 2.5, y + 2], [x - 5, y - 1]], K.hair);
  p.poly([[x - 3, y - 8], [x - 1, y - 11], [x + 1, y - 8]], K.hairL);
  p.poly([[x + 2, y - 8], [x + 5, y - 10], [x + 4, y - 6]], K.hairL);
  p.seg(x - 6, y - 6, x - 2, y - 4, 1.2, 1, K.hairD);
}

/** animation name + time -> pose. Times match the move timings in the config. */
export function kaelPose(anim, t) {
  const P = { ...BASE }, s = Math.sin;
  const phase = (s0, d) => clamp01((t - s0) / d);
  switch (anim) {
    case 'idle': P.bob = s(t * 2.6) * 0.8; P.wind = 0.3 + s(t * 2.1) * 0.3; P.flare = 0.06 + s(t * 2.1) * 0.05; break;
    case 'stance': case 'victory': P.aF = 0.45; P.aF2 = 1.5; P.aB = -0.5; P.aB2 = 0.7; P.lF = 0.35; P.lF2 = 0.05; P.lB = -0.35; P.lB2 = -0.2; P.bob = 1 + s(t * 2.6) * 0.6; P.wind = 0.5; break;
    case 'walk': { const w = s(t * 9); P.lF = w * 0.55; P.lB = -w * 0.55; P.lF2 = w * 0.3 - 0.15; P.lB2 = -w * 0.3 - 0.15; P.aF = -w * 0.3; P.aF2 = -w * 0.2 + 0.2; P.aB = w * 0.3; P.aB2 = w * 0.3; P.bob = -Math.abs(w); P.flare = 0.25; break; }
    case 'run': { const w = s(t * 14); P.lean = 4; P.lF = w * 0.9; P.lB = -w * 0.9; P.lF2 = w * 0.4 - 0.5; P.lB2 = -w * 0.4 - 0.5; P.aF = -w * 0.6 - 0.3; P.aF2 = -w * 0.5 + 0.6; P.aB = w * 0.6 - 0.3; P.aB2 = w * 0.5 + 0.4; P.bob = -Math.abs(w) * 1.6; P.flare = 0.85 + s(t * 22) * 0.1; P.wind = 1; break; }
    case 'jump': P.lF = 0.9; P.lF2 = -0.2; P.lB = -0.2; P.lB2 = -0.9; P.aF = 1.9; P.aF2 = 2.4; P.aB = -1.4; P.aB2 = -1.0; P.flare = 0.6; P.bob = -2; break;
    case 'fall': P.lF = 0.45; P.lF2 = -0.1; P.lB = -0.4; P.lB2 = -0.6; P.aF = 2.0; P.aF2 = 2.5; P.aB = -2.0; P.aB2 = -2.4; P.flare = 0.9 + s(t * 20) * 0.1; P.wind = 1; break;
    case 'land': P.bob = 6; P.lF = 1.0; P.lF2 = -0.35; P.lB = -0.5; P.lB2 = -1.2; P.aF = 0.6; P.aF2 = 1.2; P.aB = -0.9; P.flare = 0.3; break;
    case 'hurt': P.lean = -5; P.head = -1.5; P.aF = -0.9; P.aF2 = -0.2; P.aB = -1.7; P.aB2 = -1.2; P.lF = 0.35; P.lB = -0.45; P.bob = 1; break;
    case 'knockback': P.rot = -1.0; P.aF = 2.2; P.aF2 = 2.6; P.aB = -2.2; P.lF = 1.0; P.lB = -0.3; P.flare = 0.8; break;
    case 'stunned': P.lean = 2; P.head = 1.5; P.bob = 3; P.aF = 0.05; P.aF2 = 0.05; P.aB = 0; P.lF = 0.4; P.lF2 = -0.3; P.lB = -0.3; P.lB2 = -0.6; break;
    case 'ko': P.rot = -Math.PI / 2; P.aF = 2.4; P.aF2 = 2.6; P.aB = -2.2; P.aB2 = -2.4; break;
    // combo 1: left (rear) punch   [0.07, 0.08, 0.14]
    case 'k1': { const w = phase(0, 0.07), h = phase(0.05, 0.03), r = phase(0.17, 0.12), e = h * (1 - r);
      P.lean = mix(-1, 4, e); P.aB = mix(mix(-0.4, -1.0, w), 1.5, e); P.aB2 = mix(mix(1.4, 1.9, w), 1.57, e); P.aF = 0.2 - e * 0.7; P.aF2 = 1.8;
      P.lF = 0.2 + e * 0.45; P.lF2 = -0.05; P.lB = -0.2 - e * 0.35; P.lB2 = -0.3; P.bob = 1; P.hipX = e * 2; P.flare = e * 0.3; break; }
    // combo 2: right punch   [0.06, 0.08, 0.14]
    case 'k2': { const w = phase(0, 0.06), h = phase(0.045, 0.03), r = phase(0.16, 0.12), e = h * (1 - r);
      P.lean = mix(0, 5, e); P.aF = mix(mix(1.0, -0.9, w), 1.55, e); P.aF2 = mix(mix(1.6, 1.8, w), 1.57, e); P.aB = -0.4 - e * 0.5; P.aB2 = 1.5 - e;
      P.lF = 0.25 + e * 0.45; P.lB = -0.25 - e * 0.4; P.lB2 = -0.35; P.bob = 1; P.hipX = e * 2.5; P.flare = e * 0.4; break; }
    // combo 3: heavy punch   [0.14, 0.1, 0.2]
    case 'k3': { const w = phase(0, 0.14), h = phase(0.12, 0.035), r = phase(0.28, 0.16), e = h * (1 - r), wu = w * (1 - h);
      P.lean = -4 * wu + 8 * e; P.aF = mix(-1.9 * wu + 0.2 * (1 - wu), 1.6, e); P.aF2 = mix(mix(0.3, 1.0, wu), 1.62, e); P.aB = 1.3 * wu - 1.4 * e; P.aB2 = 1.8 * wu - 0.8 * e;
      P.lF = 0.2 + e * 0.8 + wu * 0.2; P.lF2 = e * -0.1; P.lB = -0.2 - e * 0.55; P.lB2 = -0.45 * e - 0.1; P.bob = 2 + wu * 2 + e; P.hipX = e * 4 - wu * 2; P.flare = e * 0.8 + wu * 0.2; P.head = e; break; }
    // combo 4a: two slashes   [0.12, 0.36, 0.26]  — slash 1 at .12, slash 2 at .32
    case 'kSword': {
      P.sword = 1; const d = phase(0, 0.12), a = phase(0.12, 0.05), b = phase(0.26, 0.06), c = phase(0.32, 0.05), r = phase(0.52, 0.2);
      if (t < 0.12) { P.aF = mix(-0.2, 2.7, d); P.aF2 = mix(0.3, 3.2, d); P.swordA = mix(0.4, 3.7, d); P.lean = -2 * d; P.aB = 0.5; P.aB2 = 1.4; }
      else if (t < 0.32) { P.aF = mix(mix(2.7, 0.55, a), -0.1, b); P.aF2 = mix(mix(3.2, 0.7, a), 0.2, b); P.swordA = mix(mix(3.7, 0.55, a), -0.5, b); P.lean = 6; P.aB = -1.0; P.aB2 = -0.4; }
      else { P.aF = mix(-0.1, 2.3, c); P.aF2 = mix(0.2, 2.45, c); P.swordA = mix(-0.5, 2.5, c); P.lean = 7 - r * 5; P.aB = -1.2; P.aB2 = -0.6; }
      P.lF = 0.75 - r * 0.45; P.lF2 = -0.05; P.lB = -0.65 + r * 0.35; P.lB2 = -0.55 + r * 0.4; P.bob = 2; P.hipX = 3 - r * 2; P.flare = 0.7 - r * 0.5; P.wind = 0.8; if (t > 0.66) P.sword = 0; break; }
    // combo 4b: reach into coat, three shots, holster   [0.2, 0.46, 0.3]  — shots at .22 .38 .54
    case 'kPistol': {
      const reach = phase(0, 0.1), draw = phase(0.1, 0.1), back = phase(0.68, 0.14), down = phase(0.82, 0.12);
      if (t < 0.1) { P.aF = mix(0.2, 0.5, reach); P.aF2 = mix(0.3, -1.3, reach); }
      else if (t < 0.68) { P.gun = 1; const kick = [0.22, 0.38, 0.54].reduce((m, s0) => Math.max(m, t >= s0 && t < s0 + 0.09 ? 1 - (t - s0) / 0.09 : 0), 0); P.aF = mix(0.5, 1.45, draw) + kick * 0.18; P.aF2 = mix(-1.3, 1.57, draw) + kick * 0.3; P.lean = draw * 1.5 - kick * 2; P.flash = [0.22, 0.38, 0.54].some((s0) => t >= s0 && t < s0 + 0.05) ? 1 : 0; }
      else { P.gun = t < 0.82 ? 1 : 0; P.aF = mix(1.45, 0.5, back) * (1 - down) + 0.12 * down; P.aF2 = mix(1.57, -1.3, back) * (1 - down) + 0.22 * down; }
      const k = draw * (1 - down); P.lF = 0.14 + k * 0.35; P.lB = -0.12 - k * 0.35; P.lB2 = -0.06 - k * 0.15; P.aB = -0.35; P.aB2 = 0.2; P.bob = k; break; }
    // grab: reach forward
    case 'kReach': { const e = phase(0, 0.14); P.lean = e * 6; P.aF = mix(0.2, 1.6, e); P.aF2 = mix(0.3, 1.65, e); P.open = 1; P.aB = mix(-0.2, -1.1, e); P.aB2 = -0.5; P.lF = 0.2 + e * 0.6; P.lB = -0.2 - e * 0.4; P.lB2 = -0.4; P.hipX = e * 2; P.flare = e * 0.4; break; }
    case 'kHold': P.aF = 1.75; P.aF2 = 2.0; P.aB = 1.2; P.aB2 = 1.7; P.lF = 0.8; P.lF2 = -0.7; P.lB = -0.1; P.lB2 = -1.0; P.flare = 0.9; P.wind = 1; break;
    case 'kSlam': P.aF = 1.4; P.aF2 = 1.8; P.aB = 1.0; P.aB2 = 1.5; P.lF = 0.3; P.lF2 = -0.2; P.lB = -0.4; P.lB2 = -0.7; P.flare = 1; P.wind = 1; break;
    case 'kCrouch': P.bob = 8; P.lF = 1.15; P.lF2 = -0.3; P.lB = -0.35; P.lB2 = -1.5; P.aF = 0.5; P.aF2 = 0.6; P.aB = -1.1; P.flare = 0.6; break;
    case 'kFin': { const e = phase(0, 0.4); P.aF = mix(0.2, 1.9, e); P.aF2 = mix(0.3, 2.9, e); P.aB = mix(-0.2, -0.7, e); P.aB2 = mix(0, -0.4, e); P.lF = 0.3; P.lB = -0.3; P.wind = 1; P.flare = 0.45 + s(t * 7) * 0.15; P.bob = s(t * 3) * 0.6; break; }
    case 'kPoint': P.aF = 1.55; P.aF2 = 1.6; P.open = 1; P.aB = -0.5; P.aB2 = -0.2; P.lF = 0.35; P.lB = -0.35; P.wind = 1; P.flare = 0.55 + s(t * 7) * 0.15; break;
    // being carried: sitting back in the courier's arms, legs dangling
    case 'carried': P.lean = -4; P.head = -0.5; P.aF = 1.0; P.aF2 = 1.9; P.aB = -0.6; P.aB2 = 0.4; P.lF = 1.25; P.lF2 = 0.2 + s(t * 6) * 0.15; P.lB = 1.0; P.lB2 = 0.0 - s(t * 6) * 0.15; P.flare = 0.35 + s(t * 9) * 0.1; P.wind = 1; break;
    case 'lowered': P.lF = 0.25; P.lF2 = 0.05; P.lB = -0.05; P.lB2 = 0; P.aF = 0.5; P.aF2 = 0.9; P.aB = -0.5; P.flare = 0.4; break;
    default: break;
  }
  return P;
}

const FPS = 30, LOOPS = { idle: 2.4, stance: 2.4, victory: 2.4, walk: 0.698, run: 0.449, fall: 0.314, carried: 1.047, kFin: 0, kPoint: 0 };
const cache = new Map();
function quant(anim, t) {
  const L = LOOPS[anim];
  if (L) return Math.floor((t % L) * FPS);
  return Math.min(Math.floor(t * FPS), 45);
}
/** cached sprite {pix} for one animation frame */
export function kaelFrame(anim, animT) {
  const q = quant(anim, Math.max(0, animT)), key = anim + ':' + q;
  let f = cache.get(key);
  if (!f) {
    const t = anim === 'kFin' ? q / FPS : (q + 0.5) / FPS, P = kaelPose(anim, t);
    f = new Pix(128, 112, 64, 92);
    if (P.rot) f.m = { a: P.rot, cx: 0, cy: -28, ty: Math.abs(P.rot) > 1.4 ? 22 : 8 };
    paintKael(f, P); f.outline(K.line); cache.set(key, f);
  }
  return f;
}

/* ------------------------------------------------------------------ the Jade Warden (original courier spirit) */
// An antlered guardian with a bronze mask, a jade robe and broad ivory-to-jade bird wings.
const W_ = { line: '#0c1512', robe: '#1f6b5c', robeD: '#134539', robeL: '#2f9079', gold: '#d9a441', goldD: '#94692a', mask: '#c98d4e', maskD: '#8d5a30', glow: '#aefce0', ivory: '#f1ead2', ivoryD: '#c8c09c', jade: '#57b894', jadeD: '#2e8267', skin: '#5e8c7c', skinD: '#3f6a5c' };

/** broad bird wing made of separate rounded feathers. flap: -1 (down) .. +1 (up) */
function wing(p, sx, sy, flap, spread, far) {
  const a = -0.25 - flap * 0.95;                                 // angle of the leading bone, measured from "pointing back"
  const bone = (len, ang) => [sx - Math.cos(ang) * len, sy + Math.sin(ang) * len];
  const elbow = bone(22 * spread, a), tip = [elbow[0] - Math.cos(a + 0.28 + flap * 0.25) * 30 * spread, elbow[1] + Math.sin(a + 0.28 + flap * 0.25) * 30 * spread];
  const feather = (x, y, ang, len, w, col, col2) => {
    const dx = -Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    p.poly([[x + nx * w / 2, y + ny * w / 2], [x + dx * len * 0.75 + nx * w / 2, y + dy * len * 0.75 + ny * w / 2], [x + dx * len, y + dy * len], [x + dx * len * 0.75 - nx * w / 2, y + dy * len * 0.75 - ny * w / 2], [x - nx * w / 2, y - ny * w / 2]], col);
    p.seg(x, y, x + dx * len * 0.82, y + dy * len * 0.82, 0.8, 0.8, col2);
  };
  const droop = 1.15 - flap * 0.25;
  for (let i = 6; i >= 0; i--) {                                 // primaries
    const u = i / 6, x = mix(elbow[0], tip[0], u), y = mix(elbow[1], tip[1], u);
    feather(x, y, mix(droop, a + 0.2, u * u), (15 + u * 9) * spread, 5.4, far ? W_.jadeD : W_.jade, W_.jadeD);
  }
  for (let i = 5; i >= 0; i--) {                                 // secondaries
    const u = i / 5; feather(mix(sx, elbow[0], u), mix(sy, elbow[1], u), droop + 0.12, (14 + u * 4) * spread, 5.6, far ? W_.ivoryD : W_.ivory, W_.ivoryD);
  }
  p.seg(sx, sy, elbow[0], elbow[1], 6, 4.6, far ? W_.jadeD : W_.jade);
  p.seg(elbow[0], elbow[1], tip[0], tip[1], 4.6, 1.6, far ? W_.jadeD : W_.jade);
  for (let i = 0; i < 4; i++) { const u = i / 4; feather(mix(sx, elbow[0], u), mix(sy, elbow[1], u) + 1, droop + 0.25, 8 * spread, 4.4, far ? W_.ivoryD : W_.ivory, W_.jade); }
}

function wardenBody(p, t, o) {
  const sway = Math.sin(t * 7) * 1.2, legA = o.legs;
  // legs
  for (const [ox, far] of [[-5, true], [3, false]]) {
    const knee = [ox - 3 * (1 - legA) + sway * 0.4, -20], foot = [knee[0] - 6 * (1 - legA) + sway, -4 + (1 - legA) * -3];
    p.seg(ox, -34, knee[0], knee[1], 6, 4.6, far ? W_.robeD : W_.robe);
    p.seg(knee[0], knee[1], foot[0], foot[1], 4.6, 3, far ? W_.skinD : W_.skin);
    p.seg(mix(knee[0], foot[0], 0.55), mix(knee[1], foot[1], 0.55), mix(knee[0], foot[0], 0.75), mix(knee[1], foot[1], 0.75), 4.8, 4.6, W_.gold);
    p.poly([[foot[0] - 2, foot[1] - 1], [foot[0] + 3, foot[1] - 1], [foot[0] + 6, foot[1] + 3], [foot[0] - 1, foot[1] + 2]], far ? W_.skinD : W_.skin);
  }
  // robe
  p.poly([[-7, -60], [7, -60], [9, -48], [8, -34], [11, -24 + sway], [5, -27], [2, -19 - sway], [-3, -27], [-9, -21 + sway], [-10, -36], [-10, -50]], W_.robe);
  p.poly([[-10, -50], [-5, -56], [-4, -30], [-9, -24], [-10, -36]], W_.robeD);
  p.poly([[1, -59], [6, -59], [7, -40], [3, -30], [1, -42]], W_.robeL);
  p.rect(-9, -38, 18, 4, W_.gold); p.rect(-9, -35, 18, 1, W_.goldD);
  p.disc(6, -30, 3, W_.gold); p.disc(6, -30, 1.4, W_.glow);       // lantern charm
  p.poly([[-10, -60], [9, -61], [6, -54], [0, -51], [-7, -54]], W_.gold); p.poly([[-7, -57], [6, -58], [0, -54]], W_.goldD);
}

function wardenHead(p, t) {
  const x = 2, y = -70;
  // antlers
  for (const [bx, col, k] of [[-3, W_.ivoryD, -1], [3, W_.ivory, 1]]) {
    p.seg(x + bx, y - 6, x + bx - 3 + k, y - 15, 2.6, 2, col);
    p.seg(x + bx - 3 + k, y - 15, x + bx - 9 + k * 2, y - 19, 2, 1, col);
    p.seg(x + bx - 3 + k, y - 15, x + bx - 1 + k * 3, y - 22, 2, 1, col);
    p.seg(x + bx - 1.6, y - 11, x + bx + 3 + k, y - 15, 1.6, 0.8, col);
  }
  p.poly([[x - 7, y - 4], [x - 2, y - 8], [x + 5, y - 7], [x + 8, y - 1], [x + 7, y + 4], [x + 3, y + 9], [x - 3, y + 7], [x - 7, y + 2]], W_.mask);
  p.poly([[x - 7, y - 4], [x - 3, y - 5], [x - 3, y + 7], [x - 7, y + 2]], W_.maskD);
  p.poly([[x + 1, y - 7], [x + 3, y - 2], [x + 2, y + 4], [x, y - 2]], W_.gold);
  p.rect(x + 3.6, y - 1.6, 3.4, 1.6, W_.glow); p.rect(x - 2.4, y - 1.6, 2.6, 1.6, W_.glow);
  p.seg(x + 2, y + 4, x + 6, y + 3.4, 1, 1, W_.maskD);
  p.poly([[x - 7, y - 3], [x - 12, y + 1 + Math.sin(t * 8)], [x - 9, y + 3], [x - 13, y + 8 + Math.sin(t * 8 + 1)], [x - 4, y + 6]], W_.jadeD);   // nape plume
}

/**
 * Composite courier sprite. o = { state:'fly'|'turn'|'descend'|'place'|'release'|'away', t, carry: pose|null, lower: 0..1 }
 * Kael is painted into the same buffer, between the far arm and the near arm, so the two always move as one.
 * Local origin = the courier's feet.
 */
export function wardenFrame(state, t, carry = null, lower = 0) {
  const flapSpeed = state === 'away' ? 13 : state === 'descend' || state === 'place' ? 8 : 10;
  let flap = Math.sin(t * flapSpeed), spread = 1;
  if (state === 'turn') { spread = 0.82; flap = 0.75; }
  if (state === 'release') { flap = 0.85; spread = 1.18; }          // wings spread wide
  const bob = -Math.round(flap * 2);
  const p = new Pix(230, 190, 128, 140);
  const layer = () => new Pix(230, 190, 128, 140);
  const far = layer(); wing(far, -2, -55 + bob, Math.max(-1, Math.min(1, flap * 0.9 + 0.12)), spread * 0.92, true); far.outline(W_.line); p.put(far);
  const near = layer(); wing(near, -8, -53 + bob, flap, spread, false); near.outline(W_.line); p.put(near);
  const holding = carry !== null;
  const reach = holding ? lower : 0;
  // hands: behind Kael's shoulders and under his knees; they travel down with him while lowering
  const handB = holding ? [mix(4, 9, reach), mix(-58 + bob, -41, reach)] : [-9, -38 + bob];
  const handF = holding ? [mix(24, 25, reach), mix(-43 + bob, -25, reach)] : [13, -36 + bob];
  const arm = (q, sx, sy, hand, col, skin) => {
    const e = [mix(sx, hand[0], 0.5) - 2, mix(sy, hand[1], 0.5) + 6];
    q.seg(sx, sy, e[0], e[1], 6, 4.4, col); q.seg(e[0], e[1], hand[0], hand[1], 4.4, 3, skin);
    q.seg(mix(e[0], hand[0], 0.6), mix(e[1], hand[1], 0.6), mix(e[0], hand[0], 0.78), mix(e[1], hand[1], 0.78), 5, 4.6, W_.gold);
    q.disc(hand[0], hand[1], 2.8, skin);
  };
  const body = layer(); body.oy -= bob; wardenBody(body, t, { legs: state === 'place' || state === 'release' ? 1 : 0 }); body.oy += bob; arm(body, -5, -56 + bob, handB, W_.robeD, W_.skinD); body.outline(W_.line); p.put(body);
  const head = layer(); head.oy += bob; wardenHead(head, t); head.outline(W_.line); p.put(head);
  if (holding) {
    const k = layer(), P = kaelPose(carry, t);
    // Kael's feet position relative to the courier: cradled -> set down in front of it
    k.ox += Math.round(mix(13, 18, reach)); k.oy += Math.round(mix(-19 + bob, 0, reach));
    paintKael(k, P); k.outline(K.line); p.put(k);
  }
  const front = layer(); arm(front, 6, -55 + bob, handF, W_.robe, W_.skin); front.outline(W_.line); p.put(front);
  return p;
}

/* ------------------------------------------------------------------ shadow hounds */
const H_ = { line: '#3a0614', body: '#0b070e', body2: '#1d1022', smoke: '#2a1230', eye: '#ff2138', fang: '#d9c9d2' };
export function paintHound(frame, leap) {
  const p = new Pix(104, 72, 52, 62), w = Math.sin(frame / 6 * 6.2832), lift = leap ? -8 : -Math.abs(w) * 2;
  const leg = (x, a1, a2, col) => { const h = [x, -20 + lift], k = add(h, dirv(a1, 10)), f = add(k, dirv(a2, 10)); p.seg(h[0], h[1], k[0], k[1], 8, 5, col); p.seg(k[0], k[1], f[0], f[1], 5, 3, col); p.poly([[f[0] - 2, f[1] - 2], [f[0] + 5, f[1] + 1], [f[0] - 1, f[1] + 2]], col); };
  if (leap) { leg(14, 1.9, 1.7, H_.smoke); leg(-14, -1.6, -1.2, H_.smoke); }
  else { leg(12, -w * 0.7, -w * 0.7 + 0.4, H_.smoke); leg(-13, w * 0.7, w * 0.5 - 0.5, H_.smoke); }
  p.poly([[-20, -24 + lift], [-12, -33 + lift], [-7, -30 + lift], [-2, -37 + lift], [3, -31 + lift], [9, -38 + lift], [12, -31 + lift], [20, -29 + lift], [21, -20 + lift], [10, -15 + lift], [-4, -18 + lift], [-16, -15 + lift]], H_.body);
  p.poly([[-12, -23 + lift], [4, -27 + lift], [14, -20 + lift], [-4, -20 + lift]], H_.body2);
  // smoke tail
  p.poly([[-18, -26 + lift], [-30, -34 + lift + w * 4], [-27, -28 + lift], [-40, -29 + lift - w * 5], [-30, -23 + lift], [-36, -17 + lift + w * 3], [-18, -19 + lift]], H_.smoke);
  // head with open jaws
  p.seg(14, -27 + lift, 24, -35 + lift, 13, 10, H_.body);
  p.poly([[18, -42 + lift], [28, -42 + lift], [42, -35 + lift], [41, -32 + lift], [28, -31 + lift], [20, -30 + lift]], H_.body);
  p.poly([[24, -30 + lift], [39, -28 + lift + (leap ? 4 : 0)], [37, -25 + lift + (leap ? 4 : 0)], [24, -25 + lift]], H_.body);
  p.poly([[18, -40 + lift], [19, -51 + lift], [24, -42 + lift]], H_.body); p.poly([[24, -41 + lift], [28, -49 + lift], [30, -40 + lift]], H_.body);
  for (const x of [30, 34, 38]) p.poly([[x, -32 + lift], [x + 2, -32 + lift], [x + 1, -29 + lift]], H_.fang);
  p.rect(27, -39 + lift, 4, 2, H_.eye); p.dot(31, -38 + lift, '#ffd0d6');
  if (leap) { leg(17, 1.7, 1.5, H_.body); leg(-11, -1.3, -0.9, H_.body); }
  else { leg(15, w * 0.7, w * 0.5 + 0.2, H_.body); leg(-10, -w * 0.7 + 0.1, -w * 0.5 - 0.4, H_.body); }
  p.outline(H_.line);
  return p;
}
const houndCache = new Map();
export function houndFrame(frame, leap) {
  const key = (leap ? 'L' : 'R') + (frame % 6); let f = houndCache.get(key);
  if (!f) { f = paintHound(frame % 6, leap); houndCache.set(key, f); }
  return f;
}

/* ------------------------------------------------------------------ canvas output */
const canvases = new WeakMap(), tints = new WeakMap();
function toCanvas(pix, tint) {
  const store = tint ? (tints.get(pix) || tints.set(pix, new Map()).get(pix)) : null;
  let cv = tint ? store.get(tint) : canvases.get(pix);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = pix.w; cv.height = pix.h;
  const g = cv.getContext('2d'), img = g.createImageData(pix.w, pix.h); img.data.set(pix.d);
  if (tint) { const c = hex(tint); for (let i = 0; i < img.data.length; i += 4) if (img.data[i + 3]) { img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; } }
  g.putImageData(img, 0, 0);
  if (tint) store.set(tint, cv); else canvases.set(pix, cv);
  return cv;
}
/** draw a sprite so that its local origin sits at (x,y) in logical coordinates */
export function blitSprite(g, pix, x, y, dir = 1, { alpha, tint, scale = 1 } = {}) {
  g.save(); g.translate(Math.round(x * ART) / ART, Math.round(y * ART) / ART); g.scale(dir * scale / ART, scale / ART);
  if (alpha !== undefined) g.globalAlpha *= alpha;
  g.imageSmoothingEnabled = Math.abs(g.getTransform().a) < 0.97; g.imageSmoothingQuality = 'high'; g.drawImage(toCanvas(pix, tint), -pix.ox, -pix.oy);
  g.restore();
}
export function drawKael(g, anim, animT, x, y, dir, o = {}) {
  g.save(); g.translate(x + (o.dx || 0), y); if (o.rot) g.rotate(o.rot);
  blitSprite(g, kaelFrame(anim, animT), 0, 0, dir, { alpha: o.alpha, tint: o.tintCol || (o.ghost ? '#10205a' : null) });
  g.restore();
}
