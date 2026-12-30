// Layered pixel VFX for Venom RED HAIR. Every effect has a short build-up or flash, a peak and a fade-out.
const HOT = ['#ffffff', '#ffe27a', '#ff8a2a', '#ff3a4a', '#8a1224'];   // value ramp: brightest first
const DUR = { hit: 0.3, smear: 0.14, wave: 0.45, charge: 0.28, pillar: 0.42 };

export function vfx(fx, type, x, y, o = {}) {
  (fx.vfx || (fx.vfx = [])).push({ type, x, y, t: 0, len: DUR[type], dir: o.dir || 1, s: o.s || 1, seed: Math.random() * 6.28 });
}
export function updateVfx(fx, dt) {
  if (fx.vfx) fx.vfx = fx.vfx.filter((e) => (e.t += dt) < e.len);
}
const px = (g, x, y, s, c) => { g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.max(1, Math.round(s)), Math.max(1, Math.round(s))); };
/** tapered ray of square pixels */
function ray(g, x, y, a, r0, r1, w, c) {
  for (let r = r0; r <= r1; r += 1) px(g, x + Math.cos(a) * r, y + Math.sin(a) * r, w * (1 - (r - r0) / (r1 - r0 + 1)), c);
}
const DRAW = {
  hit(g, e, u) {
    const s = e.s, fwd = e.dir > 0 ? 0 : Math.PI;
    if (u < 0.18) {                                  // impact frame: dark backing, white star
      for (let i = 0; i < 4; i++) ray(g, e.x, e.y, i * 1.571 + 0.4, 0, 17 * s, 7 * s, HOT[4]);
      for (let i = 0; i < 4; i++) ray(g, e.x, e.y, i * 1.571 + 0.4, 0, 14 * s, 5 * s, HOT[0]);
      px(g, e.x, e.y, 8 * s, HOT[0]); return;
    }
    const v = (u - 0.18) / 0.82, c = HOT[Math.min(4, 1 + Math.floor(v * 4))];
    for (let i = 0; i < 9; i++) {                    // shards, longest in the hit direction
      const spread = ((i / 8) - 0.5) * 2.4, a = fwd + spread, reach = (26 - Math.abs(spread) * 12) * s;
      ray(g, e.x, e.y, a, reach * v, reach * (0.45 + v * 0.75), 3.5 * s * (1 - v), c);
    }
    for (let i = 0; i < 6; i++) { const a = e.seed + i * 1.05; px(g, e.x + Math.cos(a) * 20 * s * v, e.y + Math.sin(a) * 14 * s * v + 10 * v * v, 2 * (1 - v) + 0.5, c); }
  },
  smear(g, e, u) {                                   // crescent that follows the swing, two brightest colours
    const R = 15 * e.s, head = -1.3 + Math.min(1, u * 1.8) * 2.5, tail = -1.3 + Math.max(0, u * 1.8 - 0.6) * 2.5;
    for (let a = tail; a <= head; a += 0.07) {
      const k = (a - tail) / (head - tail + 0.01), w = 7 * e.s * k * (1 - u * 0.5);
      for (let d = 0; d < w; d++) px(g, e.x + e.dir * Math.cos(a) * (R - d), e.y + Math.sin(a) * (R - d), 1.6, d < w * 0.45 ? HOT[0] : HOT[3]);
    }
  },
  wave(g, e, u) {                                    // ground ring + dust puffs
    const q = 1 - (1 - u) * (1 - u), r = 46 * e.s * q;
    for (let a = 0; a < 6.28; a += 0.14) px(g, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.2, 3 * (1 - u) + 0.5, u < 0.3 ? HOT[1] : HOT[3]);
    for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1; px(g, e.x + side * r * (0.3 + (i >> 1) * 0.2), e.y - 3 - q * (3 + (i >> 1) * 2), 5 * (1 - u), '#c9b79a'); }
  },
  charge(g, e, u) {                                  // anticipation: energy pulled inward
    for (let i = 0; i < 8; i++) { const a = e.seed + i * 0.785, far = (30 - 24 * u) * e.s; ray(g, e.x, e.y, a, far * 0.55, far, 2.5, i % 2 ? HOT[2] : HOT[3]); }
    if (u > 0.7) px(g, e.x, e.y, 7 * e.s * (1 - u) * 3, HOT[0]);
  },
  pillar(g, e, u) {
    const w = 20 * e.s * (1 - u);
    for (let y = 0; y < 130; y += 3) {
      const j = Math.sin(y * 0.3 + e.seed + u * 30) * 3;
      g.fillStyle = HOT[3]; g.fillRect(e.x - w / 2 + j, e.y - y, w, 3);
      g.fillStyle = HOT[u < 0.35 ? 0 : 1]; g.fillRect(e.x - w / 5 + j, e.y - y, w * 0.4, 3);
    }
  },
};
export function drawVfx(g, fx) {
  if (!fx.vfx) return;
  g.save(); g.globalAlpha = 1;
  for (const e of fx.vfx) DRAW[e.type](g, e, e.t / e.len);
  g.restore();
}
