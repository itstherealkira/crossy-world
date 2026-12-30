// Cosmetica in het gevecht. Alleen tekenen: leest de simulatie, schrijft er nooit in, eigen toevalsgetallen.
import { TINTS } from './taiga-shop-data.js';
let seed = 1234;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let buf = null;
/** Teken een vechter via `paint` en leg de skinkleur alleen over zijn eigen pixels. */
/** Skinkleur: hoofd blijft herkenbaar, het pak krijgt de volle kleur. */
export function tintGradient(g, cols, top, bottom) {
  const soft = cols[0].replace(/[\d.]+\)$/, (a) => (parseFloat(a) * 0.3).toFixed(2) + ')');
  const gr = g.createLinearGradient(0, top, 0, bottom); gr.addColorStop(0, soft); gr.addColorStop(0.3, soft); gr.addColorStop(0.45, cols[0]); gr.addColorStop(1, cols[1]); return gr;
}
export function drawSkinned(g, tint, x, y, ss, paint) {
  const cols = TINTS[tint]; if (!cols) { paint(g); return; }
  const W = 200, H = 200, ox = 100, oy = 150;
  if (!buf) buf = document.createElement('canvas');
  if (buf.width !== W * ss) { buf.width = W * ss; buf.height = H * ss; }
  const b = buf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, buf.width, buf.height);
  b.imageSmoothingEnabled = false; b.setTransform(ss, 0, 0, ss, (ox - Math.round(x)) * ss, (oy - Math.round(y)) * ss);
  b.save(); paint(b); b.restore();
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = 1;
  b.fillStyle = tintGradient(b, cols, (oy - 42) * ss, oy * ss); b.fillRect(0, 0, buf.width, buf.height); b.globalCompositeOperation = 'source-over';
  g.drawImage(buf, Math.round(x) - ox, Math.round(y) - oy, W, H);
}

/* Snow Burst: 5 getekende effecten (snow-burst.png, vakken van 400×400). */
const SNOW = typeof Image !== 'undefined' ? new Image() : null;
if (SNOW) SNOW.src = './assets/taiga/snow-burst.png';
const BURST = 0, SPIN = 1, CRESCENT = 2, ERUPT = 3, SLIDE = 4;
const COLORS = { snow: ['#ffffff', '#cfe8ff', '#9ecbff'], star: ['#ffe27a', '#fff6c2', '#ffb52e'], candy: ['#ff3b4e', '#ffffff', '#ff8a97'] };
function shape(g, kind, x, y, s) {
  if (kind === 'star') { g.fillRect(x - s, y, s * 3, 1); g.fillRect(x, y - s, 1, s * 3); }
  else if (kind === 'snow') { g.fillRect(x, y, 2, 2); if (s > 1) { g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x + 2, y + 2, 1, 1); g.fillRect(x + 2, y - 1, 1, 1); g.fillRect(x - 1, y + 2, 1, 1); } }
  else g.fillRect(x, y, s + 1, 2);
}
export class CosmeticFx {
  constructor() { this.parts = []; this.snow = []; this.t = 0; this.off = false; }
  clear() { this.parts = []; this.snow = []; }
  add(p) { if (this.parts.length < 260) this.parts.push(p); }
  addSnow(k, x, y, size, dir, life = 0.42) { if (this.snow.length < 24) this.snow.push({ k, x, y, size, dir, t: 0, life }); }
  hit(att, v, move, tier) {
    const kind = att && att.shop && att.shop.spark; if (!kind || this.off || !v || att.vfxOn) return;
    const y = v.y - (v.bh || 34) / 2;
    if (kind === 'snow') {
      const heavy = tier === 'strong' || (move && move.fxp >= 3), dir = att.dir || 1;
      if (heavy && v.grounded !== false) this.addSnow(ERUPT, v.x, v.y + 2, 76, dir, 0.55);
      else if (heavy) this.addSnow(SPIN, v.x, y, 78, dir, 0.5);
      else if (move && (move.lift || 0) >= 150) this.addSnow(CRESCENT, v.x, y - 6, 58, dir);
      else if (move && move.ang <= 8 && move.dmg >= 4) { this.addSnow(SLIDE, v.x, v.y + 2, 60, dir); this.addSnow(BURST, v.x, y, 38, dir, 0.3); }
      else this.addSnow(BURST, v.x, y, 46, dir, 0.36);
      for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, s = 25 + rnd() * 70; this.add({ kind, x: v.x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 25, g: 70, life: 0.6, max: 0.6, s: 1 + (i % 4 === 0 ? 1 : 0), c: COLORS.snow[i % 3] }); }
      return;
    }
    for (let i = 0; i < 18; i++) { const a = rnd() * Math.PI * 2, s = 30 + rnd() * 90; this.add({ kind, x: v.x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, g: 120, life: 0.45, max: 0.45, s: 1 + (i % 3 === 0 ? 1 : 0), c: COLORS[kind][i % 3] }); }
  }
  update(dt, fighters) {
    this.t += dt;
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const b of this.snow) b.t += dt;
    this.snow = this.snow.filter((b) => b.t < b.life);
    if (this.off || dt <= 0) return;
    for (const f of fighters) {                                   // eigen slagboog vervangen door een sneeuwboog
      if (f.shop && f.shop.spark === 'snow' && !f.vfxOn && f.act && f.act.type === 'move' && f.act.phase === 1 && f.snowSwing !== f.act) { f.snowSwing = f.act; this.addSnow(CRESCENT, f.x + f.dir * 18, f.y - (f.bh || 34) * 0.6, 30, f.dir, 0.18); }
    }
    for (const f of fighters) {
      const s = f.shop; if (!s || f.dead || (f.pose && f.pose.hidden)) continue;
      f.shopT = (f.shopT || 0) + dt;
      if (f.shopT < 0.05) continue; f.shopT = 0;
      if (s.trail && (Math.abs(f.vx) > 25 || !f.grounded)) this.add({ kind: s.trail, x: f.x - f.dir * 6 + rnd() * 4, y: f.y - 3 - rnd() * 16, vx: -f.dir * 8, vy: 6, g: 12, life: 0.55, max: 0.55, s: 1 + (rnd() < 0.3 ? 1 : 0), c: COLORS[s.trail][(rnd() * 3) | 0] });
      if (s.aura === 'snowfall' && rnd() < 0.6) this.add({ kind: 'snow', x: f.x - 14 + rnd() * 28, y: f.y - (f.bh || 34) - 10, vx: -4 + rnd() * 8, vy: 22, g: 0, life: 1.1, max: 1.1, s: 1, c: '#fff' });
    }
  }
  /** Lichtjes die om de vechter draaien: voor=true tekent de voorste helft. */
  lights(g, f, x, y, front) {
    if (this.off || !f.shop || f.shop.aura !== 'lights' || f.dead) return;
    const cols = ['#ff3b4e', '#3fe58a', '#ffd24a', '#56b8ff'], cy = y - (f.bh || 34) / 2;
    for (let i = 0; i < 8; i++) {
      const a = this.t * 2.2 + i * Math.PI / 4; if ((Math.sin(a) > 0) !== front) continue;
      const lx = Math.round(x + Math.cos(a) * 14), ly = Math.round(cy + Math.sin(a) * 5 + Math.sin(a * 2) * 2);
      g.globalAlpha = 0.3; g.fillStyle = cols[i % 4]; g.fillRect(lx - 1, ly - 1, 4, 4); g.globalAlpha = 1; g.fillRect(lx, ly, 2, 2);
    }
  }
  draw(g) {
    if (SNOW && SNOW.complete && SNOW.naturalWidth) for (const b of this.snow) {
      const u = b.t / b.life, grow = 0.55 + 0.55 * (1 - Math.pow(1 - Math.min(1, u * 2.2), 3)), s = b.size * grow, ground = b.k === ERUPT || b.k === SLIDE;
      g.save(); g.translate(Math.round(b.x), Math.round(b.y)); g.scale(b.dir, 1); g.imageSmoothingEnabled = false;
      if (b.k === SPIN) g.rotate(u * 0.7);
      g.globalAlpha = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
      g.drawImage(SNOW, b.k * 400, 0, 400, 400, -s / 2, ground ? -s : -s / 2, s, s);
      if (u < 0.2) { g.globalCompositeOperation = 'lighter'; g.drawImage(SNOW, b.k * 400, 0, 400, 400, -s * 0.6, ground ? -s * 1.2 : -s * 0.6, s * 1.2, s * 1.2); }
      g.restore();
    }
    for (const p of this.parts) { g.globalAlpha = Math.min(1, (p.life / p.max) * 1.6); g.fillStyle = p.c; shape(g, p.kind, Math.round(p.x), Math.round(p.y), p.s); }
    g.globalAlpha = 1;
  }
}
