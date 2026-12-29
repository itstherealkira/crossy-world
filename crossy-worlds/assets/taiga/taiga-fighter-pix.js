// Pixel-effecten: alles is opgebouwd uit hele blokjes op het spelraster (1 eenheid = 1 blok van 3×3 schermpixels).
// Alleen tekenlaag: niets hier verandert de simulatie.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
export function disc(g, c, x, y, r) { x = Math.round(x); y = Math.round(y); r = Math.max(0, r); g.fillStyle = c; for (let j = -Math.floor(r); j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.6)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
export function line(g, c, x0, y0, x1, y1, t = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) px(g, c, x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t); }
/** sikkelvormige veeg: dun aan de staart, dik aan de kop; cols = [rand, midden, kern] */
export function smear(g, cx, cy, r, a0, a1, th, cols, sy = 1) {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r * 1.2));
  cols.forEach((c, j) => { g.fillStyle = c;
    for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + (a1 - a0) * k, w = th * Math.sin(Math.PI * Math.min(0.97, Math.pow(k, 1.5))) * (1 - j * 0.34), rr = r - (th - w) * 0.25;
      for (let q = 0; q < w; q++) g.fillRect(Math.round(cx + Math.cos(a) * (rr - q)), Math.round(cy + Math.sin(a) * (rr - q) * sy), 2, 1); } });
}
export function ring(g, c, x, y, rx, ry, t = 1, gap = 0, rot = 0, a0 = 0, a1 = Math.PI * 2) {
  const n = Math.max(8, Math.ceil((rx + ry) * Math.abs(a1 - a0) / 2));
  for (let i = 0; i <= n; i++) { if (gap && Math.floor((i + rot) / gap) % 2) continue; const a = a0 + (a1 - a0) * i / n; px(g, c, x + Math.cos(a) * rx - (t - 1) / 2, y + Math.sin(a) * ry - (t - 1) / 2, t, t); }
}
/** flits bij een rake klap: 1e helft wit en groot, daarna spaken die uit elkaar vliegen */
export function burst(g, x, y, u, r, cols) {
  if (u < 0 || u >= 1) return;
  if (u < 0.3) { disc(g, cols[1], x, y, r * 0.55); disc(g, '#ffffff', x, y, r * 0.35); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.35, len = r * (i % 2 ? 0.55 : 1), a0 = r * 0.3 + u * r, a1 = a0 + len * (1 - u);
    line(g, cols[0], x + Math.cos(a) * a0, y + Math.sin(a) * a0, x + Math.cos(a) * a1, y + Math.sin(a) * a1, u < 0.4 ? 3 : 2); line(g, '#ffffff', x + Math.cos(a) * a0, y + Math.sin(a) * a0, x + Math.cos(a) * (a0 + len * (1 - u) * 0.5), y + Math.sin(a) * (a0 + len * (1 - u) * 0.5), 1); }
}
/** waterspetters in bogen met zwaartekracht */
export function drops(g, x, y, u, n, spread, cols, up = 1) {
  if (u < 0 || u >= 1) return;
  for (let i = 0; i < n; i++) { const a = -Math.PI * (0.08 + 0.84 * ((i * 0.618) % 1)), v = spread * (0.45 + ((i * 7) % 10) / 16), X = x + Math.cos(a) * v * u, Y = y + Math.sin(a) * v * u * up + u * u * spread * 0.7, s = u < 0.5 && i % 3 === 0 ? 3 : 2;
    px(g, cols[0], X, Y + 1, s, s); px(g, cols[i % 2 ? 1 : 2], X, Y, s, s - 1); }
}
export function spark4(g, x, y, r, c) { px(g, c, x, y - r, 1, r * 2 + 1); px(g, c, x - r, y, r * 2 + 1, 1); if (r > 2) px(g, '#ffffff', x - 1, y - 1, 3, 3); }
export function feather(g, x, y, a, len, cols) { const dx = Math.cos(a), dy = Math.sin(a); for (let i = 0; i < len; i++) { const k = i / len, w = Math.sin(Math.PI * Math.min(0.95, k * 0.9 + 0.08)) * len * 0.22; line(g, cols[0], x + dx * i - dy * (w + 1), y + dy * i + dx * (w + 1), x + dx * i + dy * (w + 1), y + dy * i - dx * (w + 1)); if (w > 0.8) line(g, cols[1], x + dx * i - dy * w, y + dy * i + dx * w, x + dx * i + dy * w, y + dy * i - dx * w); } line(g, cols[2], x, y, x + dx * len * 0.85, y + dy * len * 0.85); }
export function petal(g, x, y, a, cols) { const dx = Math.cos(a), dy = Math.sin(a); px(g, cols[0], x - 1, y - 1, 3, 3); px(g, cols[1], x + dx * 2, y + dy * 2, 2, 2); px(g, cols[2], x, y, 1, 1); }
export function heart(g, x, y, s, c, hi) { disc(g, c, x - s * 0.5, y, s * 0.55); disc(g, c, x + s * 0.5, y, s * 0.55); for (let j = 0; j <= s; j++) px(g, c, x - (s - j), y + j * 0.9, (s - j) * 2 + 1, 1); if (hi) disc(g, hi, x - s * 0.55, y - s * 0.15, s * 0.18); }

/* ---------- grote zijaanzicht-golf (pixel art, 1 blok = 2 spel-eenheden) ----------
 * front = x van de golfneus, floor = waterlijn, h = hoogte, crash 0..1 = de lip slaat neer */
const W = { line: '#06213f', deep: '#0a3763', mid: '#11619a', body: '#1d8fc4', light: '#4cc6e2', thin: '#a5ecf4', foam: '#f6ffff', shade: '#bfe3ee' };
export function wave(g, front, floor, h, t, crash = 0, dir = 1) {
  if (h < 2) return;
  const U = 2; g.save(); g.translate(Math.round(front), Math.round(floor)); g.scale(dir * U, U);
  const H = h / U * (1 - crash * 0.62), R = H * 0.3, back = Math.ceil((front + 90) / U), B = (x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(hh)); };
  const top = (x) => { const d = -x - R * 1.5, hump = d < 0 ? 1 - Math.pow(-d / (R * 1.5), 2) * 0.12 : 0.55 + 0.45 * Math.exp(-((d / (H * 0.9 + 8)) ** 2)); return H * hump + Math.sin(x * 0.12 + t * 7) * 2.4 + Math.sin(x * 0.047 - t * 4) * 3; };
  // rug en holle voorkant, kolom voor kolom: donker onderin, licht en dun bij de kam
  for (let x = -back; x <= 0; x++) {
    let y1 = top(x), y0 = 0;
    if (x > -R * 1.5) {                              // holle voorkant: van de kam in een boog naar de voet
      const k = (x + R * 1.5) / (R * 1.5), face = H * (1 - 0.9 * Math.pow(k, 0.95)) * (1 - Math.pow(k, 6));
      B(x, -face, 1, face, W.mid); B(x, -face * 0.7, 1, face * 0.7, W.deep); if (k < 0.3) B(x, -face, 1, face * (0.3 - k), W.body);
      B(x, -face - 1, 1, 2, k < 0.45 ? W.light : W.body); if ((x + Math.floor(t * 14)) % 6 === 0) B(x, -face * 0.85, 1, face * 0.6, W.body); continue;
    }
    const n = Math.sin(x * 0.3 + t * 9) * 1.5;
    B(x, -y1, 1, y1 - y0, W.deep); B(x, -y1, 1, y1 * 0.7 + n, W.mid); B(x, -y1, 1, y1 * 0.4 - n, W.body); B(x, -y1, 1, y1 * 0.16 + n, W.light); B(x, -y1, 1, 3, W.thin); B(x, -y1 - 1, 1, 2, W.foam);
  }
  // stroomlijnen die langs het golfvlak omhoog trekken
  for (let i = 0; i < 16; i++) { const s = (t * (0.7 + (i % 3) * 0.2) + i * 0.137) % 1, x0 = -R * 1.5 - 4 - i * 9; for (let j = 0; j < 10; j++) { const k = clamp(s - j * 0.035, 0, 1), y = top(x0 + k * 14) * k * 0.92; B(x0 + k * 14 + Math.sin(k * 3) * 4, -y, j < 3 ? 2 : 1, 1, j < 3 ? W.thin : W.light); } }
  // omkrullende lip: boog die naar voren en omlaag gooit, met schaduwtunnel eronder
  const cx = -R * 0.15, cy = -H + R, end = -1.35 + 2.5 * clamp(0.55 + crash * 0.6, 0, 1.15);
  const bx = cx + Math.cos(-2.35) * R, by = cy + Math.sin(-2.35) * R;
  for (let i = 0; i <= 24; i++) { const k = i / 24, x = mix(-R * 1.75, bx, k), y = mix(-H * 0.8, by, Math.sin(k * 1.57)), th = R * mix(0.22, 0.34, k); disc(g, W.mid, x, y, th); disc(g, W.body, x, y - th * 0.35, th * 0.6); disc(g, W.light, x, y - th * 0.7, th * 0.3); }
  for (let i = 0; i <= 40; i++) { const k = i / 40, a = mix(-2.35, end, k), rr = R * (1 + crash * k * 0.8), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, th = R * 0.34 * (1 - k * 0.55);
    if (k > 0.2) disc(g, W.line, x, y, th + 1.5); }
  for (let i = 0; i <= 40; i++) { const k = i / 40, a = mix(-2.35, end, k), rr = R * (1 + crash * k * 0.8), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, th = R * 0.34 * (1 - k * 0.55);
    disc(g, W.mid, x, y, th); disc(g, W.body, x + Math.cos(a) * th * 0.25, y + Math.sin(a) * th * 0.25, th * 0.68); disc(g, k > 0.5 ? W.thin : W.light, x + Math.cos(a) * th * 0.55, y + Math.sin(a) * th * 0.55, th * 0.34); }
  // gerafeld schuim op de kam en aan de punt van de lip
  for (let i = 0; i < 30; i++) { const k = i / 29, a = mix(-2.6, end + 0.12, k), rr = R * (1.3 - k * 0.12 + crash * k * 0.8), wob = Math.sin(t * 14 + i * 2.3), x = cx + Math.cos(a) * rr + wob, y = cy + Math.sin(a) * rr + Math.cos(t * 11 + i) * 1.5, r = (2 + (i * 5) % 4) * (0.4 + k * 0.8) * Math.min(1, H / 40);
    disc(g, W.shade, x, y + 1, r); disc(g, W.foam, x - 1, y - 1, r * 0.75); }
  const tipX = cx + Math.cos(end) * R * (1 + crash * 0.8), tipY = cy + Math.sin(end) * R * (1 + crash * 0.8);
  for (let i = 0; i < 26; i++) { const u = (t * 1.9 + i * 0.173) % 1, x = tipX + u * (10 + (i * 13) % 26) - (i % 4) * 2, y = tipY + u * u * (-tipY) + Math.sin(i * 2.1) * 6 * u; B(x, y, i % 3 ? 1 : 2, i % 3 ? 2 : 3, i % 4 ? W.foam : W.thin); }
  // schuimmassa aan de voet; bij het neerslaan spat die uit elkaar
  for (let i = 0; i < 26; i++) { const x = -R * 1.9 + i * R * 0.11 + Math.sin(t * 9 + i) * 2, y = -Math.abs(Math.sin(t * 6 + i * 1.7)) * (3 + crash * 16), r = (3 + (i * 7) % 5 + crash * 7) * Math.min(1, H / 30); disc(g, W.shade, x + crash * i, y, r); disc(g, W.foam, x + crash * i - 1, y - 2, r * 0.7); }
  if (crash > 0) for (let i = 0; i < 70; i++) { const a = -0.15 - ((i * 0.618) % 1) * 2.7, v = (20 + (i * 17) % 60) * Math.sqrt(crash), x = Math.cos(a) * v, y = Math.sin(a) * v * 1.3 + crash * crash * 45; B(x, y, i % 5 ? 2 : 3, i % 5 ? 2 : 3, i % 3 ? W.foam : W.thin); }
  g.restore();
}
