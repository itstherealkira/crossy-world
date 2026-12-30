// Liya VFX: blade crescents, impact stars, dust, ODM cables and the finisher overlays.
const c01 = (u) => Math.max(0, Math.min(1, u));
export function arc(g, x, y, dir, r, a0, a1, u, col = '#8fd0ff') {
  const head = a0 + (a1 - a0) * c01(u / 0.4), tail = a0 + (a1 - a0) * c01((u - 0.25) / 0.75); if (Math.abs(head - tail) < 0.05) return;
  g.save(); g.translate(x, y); g.scale(dir, 1); g.globalAlpha = 1 - c01((u - 0.7) / 0.3);
  for (const [w, c, k] of [[0.42, '#1b2340', 1.04], [0.32, col, 1], [0.14, '#ffffff', 0.97]]) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i <= 16; i++) { const a = tail + (head - tail) * i / 16; g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); }
    for (let i = 16; i >= 0; i--) { const v = i / 16, a = tail + (head - tail) * v, q = r * k * (1 - w * Math.sin(v * Math.PI * 0.85)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    g.fill();
  }
  g.restore();
}
export function star(g, x, y, r, u, col = '#ffe9a8') {
  if (u >= 1) return; g.save(); g.translate(x, y); g.globalAlpha = 1 - u * u;
  for (const [c, k] of [['#21120f', 1.15], [col, 1], ['#ffffff', 0.55]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.3, q = r * k * (0.45 + u * 0.75) * (i % 2 ? 0.28 : i % 4 ? 0.65 : 1); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }
  g.restore();
}
export function dust(g, x, y, w, u) {
  if (u >= 1) return; g.save();
  for (let i = -5; i <= 5; i++) { if (!i) continue; const px = x + i / 5 * w * (0.35 + u * 0.65), r = w * 0.09 * (1.4 - Math.abs(i) / 7) * (1 - u * 0.5); g.globalAlpha = (1 - u) * 0.9; g.fillStyle = '#8d8178'; g.beginPath(); g.arc(px, y - r * 0.5, r, 0, 7); g.fill(); g.fillStyle = '#cfc5ba'; g.beginPath(); g.arc(px - 1, y - r * 0.8, r * 0.65, 0, 7); g.fill(); }
  g.restore();
}
export function cable(g, x0, y0, x1, y1, t) {
  g.save(); g.lineCap = 'round';
  for (const off of [-2.5, 2.5]) { for (const [c, w] of [['#11131a', 2.2], ['#aeb9cc', 0.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0 + off); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + Math.sin(t * 40 + off) * 1.5 + off, x1, y1); g.stroke(); } }
  const a = Math.atan2(y1 - y0, x1 - x0); g.translate(x1, y1); g.rotate(a); g.fillStyle = '#e8eef8'; g.strokeStyle = '#11131a'; g.lineWidth = 1; g.beginPath(); g.moveTo(6, 0); g.lineTo(-3, -5); g.lineTo(-1, -1); g.lineTo(-5, 0); g.lineTo(-1, 1); g.lineTo(-3, 5); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
/** attack animation -> effect: [radius, start angle, end angle, height above the feet, forward offset, colour] */
/** J combo contact: jab / cross = star with speed lines, knee = upward burst, roundhouse = big cross burst */
export function hit(g, x, y, dir, n, u) {
  if (u >= 1) return; const r = [13, 15, 19, 30][n - 1];
  g.save(); g.translate(x, y); g.scale(dir, 1); if (n === 3) g.rotate(-0.9); g.globalAlpha = 1 - u * u;
  for (let i = 0; i < 3 + n; i++) { const a = (i - (2 + n) / 2) * 0.32, d0 = r * (0.4 + u), d1 = r * (1.3 + u * 1.2); g.fillStyle = i % 2 ? '#ffffff' : '#ffb35c'; g.beginPath(); g.moveTo(Math.cos(a) * d1, Math.sin(a) * d1); g.lineTo(Math.cos(a + 0.12) * d0, Math.sin(a + 0.12) * d0); g.lineTo(Math.cos(a - 0.12) * d0, Math.sin(a - 0.12) * d0); g.fill(); }
  g.restore(); star(g, x, y, r, u, n === 4 ? '#ff7a3a' : '#ffd27a');
}
export function splat(g, x, y, r, seed, t) {
  g.save(); g.globalAlpha = 0.92 * c01((1.5 - t) / 0.6); g.fillStyle = '#8c0713';
  g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * 0.449, q = r * (i % 2 ? 0.55 : 0.85 + ((i * 7 + seed * 10) % 5) / 10); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
  for (let i = 0; i < 5; i++) { const a = seed + i * 1.7, d = r * (1.3 + (i % 3) * 0.45); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.12 + 0.8, 0, 7); g.fill(); }
  if (r > 9) for (let i = -1; i <= 1; i += 2) { const l = t * r * (1.6 + i * 0.4); g.fillRect(x + i * r * 0.3 - 1, y, 2.4, l); g.beginPath(); g.arc(x + i * r * 0.3 + 0.2, y + l, 2, 0, 7); g.fill(); }
  g.fillStyle = '#c4152a'; g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r * 0.3, 0, 7); g.fill(); g.restore();
}
export const SWINGS = { lP4: [30, -2.6, 0.5, 30, 10, '#ff9a5a'],
  lS1: [40, -2.3, 1.0, 26, 4, '#8fd0ff'], lS2: [40, 1.6, -1.6, 26, 4, '#8fd0ff'], lS3: [52, -2.8, 1.4, 26, 4, '#b9a4ff'], lUpper: [30, 1.4, -1.7, 28, 6, '#ffe2b0'], lHook: [32, 2.4, -0.4, 24, 6, '#ffc680'],
  tP1: [62, -1.0, 0.8, 92, 26, '#ffd9b8'], tP2: [66, 1.2, -0.9, 92, 26, '#ffd9b8'], tSlam: [96, -2.0, 1.2, 74, 18, '#ffb070'] };
