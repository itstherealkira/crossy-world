// AYA en EID AYA (alleen in de shop). J = 6 slagen, O = finisher "Fatality" (tegenstander 150%+).
export const isAya = (id) => id === 'aya';
const mv = (n, t, hit, dmg, kb, ang, lift, sfx, fxp = 0) => ({ anim: 'ay' + n, t, hit: { x: hit[0], y: hit[1], w: hit[2], h: hit[3] }, dmg, kb, ang, lift, sfx, fxp, lunge: 48, slide: true, chainWindow: 0.55 });
export const AYA_MOVES = {
  ay1: mv(1, [0.07, 0.07, 0.12], [0, -37, 22, 16], 3, 8, 6, 0, 'punch'),
  ay2: mv(2, [0.11, 0.08, 0.15], [0, -33, 24, 20], 4, 8, 8, 0, 'punchHeavy'),
  ay3: mv(3, [0.11, 0.09, 0.17], [-4, -52, 20, 36], 4, 12, 85, 80, 'punchHeavy'),
  ay4: mv(4, [0.13, 0.1, 0.2], [-2, -12, 30, 12], 4, 10, 10, 0, 'kick'),
  ay5: mv(5, [0.14, 0.09, 0.2], [-2, -42, 26, 22], 5, 8, 10, 0, 'kickHeavy', 2),
  ay6: mv(6, [0.1, 0.09, 0.18], [0, -39, 28, 18], 4, 8, 8, 0, 'punchHeavy', 1),
  ay7: mv(7, [0.13, 0.09, 0.2], [0, -26, 30, 18], 5, 10, 8, 0, 'kick', 2),
  ay8: mv(8, [0.17, 0.1, 0.28], [0, -40, 30, 34], 9, 200, 40, 160, 'kickHeavy', 3),
};
/** gemeten raakpunt (vuist of voet) per slag, vanaf haar voeten */
const TIP = [[15, -29], [17, -23], [6, -43], [17, -3], [13, -31], [19, -31], [20, -18], [20, -20]];
const DOWN = 1.1, isDown = (o) => o.stun > 0 && o.stunKind === 'ayaDown';
export const ayaMethods = {
  ayaActions(f) {
    const I = f.in, a = f.act;
    if (I.buf.fin && this.canFinisher(f)) { delete I.buf.fin; this.startFinisher(f); return; }
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    if (this.enemies(f).some((o) => isDown(o) && Math.abs(o.x - f.x) < 90)) return;   // niet slaan zolang hij zit
    f.ayStep = this.time - (f.ayLast ?? -9) < 2.2 ? ((f.ayStep || 0) + 1) % 8 : 0; f.ayLast = this.time;
    this.startMove(f, 'ay' + (f.ayStep + 1));
    if (!f.vfxOn && !(f.shop && f.shop.replaceFx)) { const n = f.ayStep + 1; this.fx.aya.push({ k: 'swing', n, f, t: 0.05 - AYA_MOVES['ay' + n].t[0], life: 0.42 }); }
  },
  /** na een echte treffer: omvallen (low sweep) en het inslag-effect */
  ayaHit(f, m, v, x, y, fxOn) {
    const n = +m.anim.slice(2);
    if (n === 4 && !v.koing) { v.stun = DOWN; v.stunKind = 'ayaDown'; v.hitstun = 0; v.invuln = DOWN + 0.05; v.vx = f.dir * 25; v.vy = 0; v.act = null; }
    if (!fxOn) return;
    const tx = f.x + f.dir * TIP[n - 1][0];
    this.fx.aya.push({ k: 'hit', n, x: Math.max(v.x - 7, Math.min(v.x + 7, tx)), y: f.y + TIP[n - 1][1], t: 0, life: n === 8 ? 0.6 : 0.42, dir: f.dir, size: [11, 13, 15, 12, 16, 12, 15, 24][n - 1] });
    if (n === 5 || n === 8) { this.fx.shake = Math.max(this.fx.shake, 7); this.freeze = Math.max(this.freeze, 0.12); }
  },
  updateAyaCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, o = C.o, floor = 206;
    const side = o.side || (o.side = C.ax0 <= C.tx0 ? 1 : -1), ax = 240 - 20 * side, tx = 240 + 20 * side;
    const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    C.camX = 240; C.camY = 135; C.zoom = 1; f.dir = side; t.dir = -side;
    if (at(0.05)) { fx.tint.to = 0.3; fx.tint.color = '#06061c'; }
    if (T < 1) { const u = ease(T); f.y = C.ay0 + (floor - C.ay0) * u; t.y = C.ty0 + (floor - C.ty0) * u; setA(f, 'idle'); setA(t, 'idle'); return; }
    f.y = t.y = floor;
    const w = ease((T - 1) / 2); f.x = C.ax0 + (ax - C.ax0) * w; t.x = C.tx0 + (tx - C.tx0) * w;
    if (T < 3) { setA(f, 'walk'); setA(t, 'walk'); return; }
    t.pose.ayKneel = ease((T - 3) / 1); setA(t, 'idle');
    setA(f, T < 4.2 ? 'idle' : T < 12.6 ? 'pray' : 'victory');
    o.moon = ease((T - 5) / 2);
    const d = ease((T - 7) / 3.5);
    if (d > 0) t.pose.clip = floor + 1 - 44 * d;
    if (d >= 1) { t.pose.hidden = true; t.pose.gone = true; }
    if (at(5)) fx.doFlash('#ffe58a', 0.25, 2);
    if (at(11)) { fx.doFlash('#ffd24a', 0.45, 2); fx.shake = 5; }
    if (at(12.8)) { fx.banner = { text: 'AYA WINS!', t: 0, life: 2, color: '#ffd24a' }; this.emit('victory', f); }
  },
};

/* ---------------- tekenen ---------------- */
const CW = 300, CH = 240, AX = 120, AY = 232;
const ROWS = ['idle', 'walk', 'run', 'jump', 'fall', 'land', 'hurt', 'stunned', 'victory', 'pray', 'ay1', 'ay2', 'ay3', 'ay4', 'ay5', 'ay7', 'ay8', 'ay6'];
const IMG = {};
if (typeof Image !== 'undefined') for (const n of ['aya-frames', 'eidaya-frames']) { IMG[n] = new Image(); IMG[n].src = new URL(`./${n}.png`, import.meta.url).href; }
const ok = (i) => i && i.complete && i.naturalWidth;
function frameOf(anim, t) {
  const m = AYA_MOVES[anim];
  if (m) { const [s, a, r] = m.t, T = [0, s * 0.4, s * 0.72, s, s + a, s + a + r * 0.5]; let k = 0; while (k < 5 && t >= T[k + 1]) k++; return [ROWS.indexOf(anim), k]; }
  const n = { dash: 'run', knockback: 'hurt', ko: 'hurt', crouch: 'land', block: 'land', shield: 'land' }[anim] || anim;
  const row = Math.max(0, ROWS.indexOf(n));
  if (n === 'pray') { const k = Math.floor(t * 5); return [row, k < 5 ? k : 4 + (Math.floor(t * 1.6) % 2)]; }
  return [row, Math.floor(t * ({ idle: 4, walk: 10, run: 14, victory: 5, stunned: 5, hurt: 8 }[n] || 1)) % 6];
}
/* VFX: elk beeld wordt opnieuw opgebouwd uit pixelblokjes, dus alles beweegt */
const CREAM = '#fff3cf', GOLD = '#f2b83c', DEEP = '#a86a18', GREEN = '#1f4a38';
const dot = (g, x, y, s, c) => { g.fillStyle = c; g.fillRect(Math.round((x - s / 2) * 2) / 2, Math.round((y - s / 2) * 2) / 2, s, s); };
const spark = (g, x, y, r, c = GOLD) => { for (let i = -r; i <= r; i += 0.7) { dot(g, x + i, y, 0.8, c); dot(g, x, y + i, 0.8, c); } dot(g, x, y, 1.4, '#fff'); };
const bit = (g, i, x, y, s, rot) => {                       // 0 = lantaarn, 1 = halve maan
  g.save(); g.translate(x, y); g.rotate(rot); const k = s / 10; g.scale(k, k);
  if (i) { for (let a = 0.5; a < 5.8; a += 0.16) { const w = 2.6 * Math.sin((a - 0.5) / 5.3 * Math.PI) + 0.6; dot(g, Math.cos(a) * 4, Math.sin(a) * 4, w, GOLD); dot(g, Math.cos(a) * 3.6, Math.sin(a) * 3.6, w * 0.45, CREAM); } }
  else { g.fillStyle = DEEP; g.fillRect(-0.4, -6, 0.8, 2); g.fillRect(-3, -4, 6, 1.4); g.fillRect(-3, 3, 6, 1.4); g.fillRect(-1.5, 4.4, 3, 1); g.fillStyle = GOLD; g.fillRect(-2.4, -2.6, 4.8, 5.6); g.fillStyle = CREAM; g.fillRect(-1.2, -1.6, 2.4, 3.6); g.fillStyle = DEEP; g.fillRect(-0.3, -2.6, 0.6, 5.6); }
  g.restore();
};
// per slag: [soort, beginhoek, eindhoek, straal, afplatting]  (0 = vooruit, -90 = omhoog)
const SHAPE = [['jab'], ['arc', -130, 10, 17, 1], ['arc', 95, -80, 18, 1], ['arc', 185, 5, 22, 0.3], ['arc', 100, -40, 21, 1], ['jab'], ['jab'], ['arc', -150, 45, 23, 1]];
function drawSwing(g, e) {
  const u = e.t / e.life, f = e.f, [type, a0, a1, r, sy] = SHAPE[e.n - 1], [tx, ty] = TIP[e.n - 1];
  const head = 1 - (1 - Math.min(1, u / 0.4)) ** 2, tail = Math.max(0, (u - 0.25) / 0.75);
  g.save(); g.translate(f.x, f.y); g.scale(f.dir, 1);
  const rad = Math.PI / 180, cx = type === 'arc' ? tx - r * Math.cos(a1 * rad) : 0, cy = type === 'arc' ? ty - r * sy * Math.sin(a1 * rad) : 0;
  const at = (p, off) => {                                   // punt op de baan, p = 0..1
    if (type === 'jab') return [tx - 30 + 30 * p, ty + off * (0.4 + p * 0.3) + Math.sin(p * 9 - e.t * 40) * 1.6 * (1 - p)];
    const a = (a0 + (a1 - a0) * p) * rad; return [cx + Math.cos(a) * (r + off), cy + Math.sin(a) * (r + off) * sy];
  };
  for (let p = tail; p <= head; p += 0.018) {
    const w = 7 * Math.sin(Math.PI * Math.min(1, (p - tail) / Math.max(0.05, head - tail) * 0.85 + 0.05)) * (1 - tail * 0.6);
    const [gx, gy] = at(p, -w * 0.55); dot(g, gx, gy, Math.max(0.8, w * 0.4), GREEN);
    if (Math.floor(p * 40 - e.t * 30) % 4 === 0) dot(g, gx, gy, 1, GOLD);       // patroon dat meeschuift
    for (let o = -w * 0.3; o <= w * 0.5; o += 0.8) { const [x, y] = at(p, o); dot(g, x, y, 1, o > w * 0.3 ? DEEP : o > 0 ? GOLD : CREAM); }
  }
  const [hx, hy] = at(head, 0); if (u < 0.6) spark(g, hx, hy, 5 * (1 - u));
  for (let i = 0; i < 10; i++) {
    const p = (i + 0.5) / 10; if (p > head) continue;
    const age = Math.max(0, u - p * 0.4), [x, y] = at(p, (i % 2 ? 1 : -1) * age * 16);
    if (age < 0.6) spark(g, x - age * 8, y + age * age * 14, (1 - age / 0.6) * (1.6 + (i % 3)), i % 3 ? GOLD : CREAM);
  }
  g.globalAlpha = Math.max(0, 1 - u * u);
  const [bx, by] = at(Math.max(tail, head * 0.6), 9); bit(g, 1, bx, by, 9, u * 7);
  if (e.n === 8 || e.n === 3) { const [lx, ly] = at(Math.max(tail, head * 0.35), 11); bit(g, 0, lx, ly + u * 5, 10, Math.sin(e.t * 22) * 0.4); }
  g.restore();
}
function drawHit(g, e) {
  const u = e.t / e.life, out = 1 - (1 - u) ** 3, S = e.size, big = e.n === 8;
  g.save(); g.translate(e.x, e.y); g.scale(e.dir, 1);
  if (u < 0.18) { g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(0, 0, S * (0.25 + u * 2), 0, 7); g.fill(); }
  const len = S * (u < 0.25 ? u * 6 : 1.5 * (1 - (u - 0.25) / 0.75));
  for (let i = 0; i < 8; i++) {                               // achtpuntige ster die uitschiet en krimpt
    const a = i * Math.PI / 4 + u * 0.9, l = len * (i % 2 ? 0.6 : 1);
    for (let d = out * S * 0.5; d < l; d += 0.8) dot(g, Math.cos(a) * d, Math.sin(a) * d, Math.max(0.8, 3.4 * (1 - d / (l + 0.1))), d < l * 0.45 ? CREAM : d < l * 0.75 ? GOLD : DEEP);
  }
  for (const [k, speed, spin, col] of [[1, 1.15, 2.2, GOLD], [2, 0.8, -2.6, GREEN]]) {   // draaiende sterringen
    const R = S * speed * out * k ** 0.3;
    for (let i = 0; i < 64; i++) { if (i / 64 < u - 0.45) continue; const a = i / 64 * 6.283 + u * spin, m = R * (i % 8 < 4 ? 1 - (i % 4) * 0.07 : 0.79 + (i % 4) * 0.07); dot(g, Math.cos(a) * m, Math.sin(a) * m, 1.3 * (1 - u) + 0.5, col); }
  }
  for (let i = 0; i < (big ? 22 : 12); i++) {                 // scherven met zwaartekracht
    const a = i * 2.39, v = S * (1.2 + (i % 5) * 0.35), x = Math.cos(a) * v * out, y = Math.sin(a) * v * out + u * u * 18;
    if (i % 3) dot(g, x, y, 2.2 * (1 - u), i % 2 ? GOLD : CREAM); else spark(g, x, y, 2.6 * (1 - u) * (0.6 + Math.abs(Math.sin(e.t * 30 + i))));
  }
  g.globalAlpha = Math.max(0, 1 - u);
  bit(g, 1, -S * out, -S * 0.7 * out, S * 0.8, -u * 6);
  if (big) bit(g, 0, S * out, -S * 0.5 * out + u * u * 16, S * 0.8, u * 5);
  g.restore();
}
export function drawAya(g, id, anim, animT, x, y, dir, o = {}) {
  const img = IMG[o.skin === 'eid' ? 'eidaya-frames' : 'aya-frames']; if (!ok(img)) return;
  const [row, k] = frameOf(anim, animT);
  g.save(); g.translate(x + (o.dx || 0), y); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(20, -7); g.rotate(-Math.PI / 2); }
  g.imageSmoothingEnabled = false;
  g.drawImage(img, k * CW, row * CH, CW, CH, -AX / 4, -AY / 4, CW / 4, CH / 4);
  g.restore();
}
export function drawAyaFx(g, list) {
  for (const e of list || []) if (e.t >= 0) (e.k === 'swing' ? drawSwing : drawHit)(g, e);
}
/** zittend op de billen (k = 1, sit) of knielend (sit = false), voor elk character */
export function drawDown(g, f, x, y, o, drawFighter, sit, k = 1) {
  const hh = (f.bh || 34) * 0.45, dir = f.dir;
  const half = (py, rot, upper) => {
    g.save(); g.translate(x, py); g.rotate(rot); g.translate(-x, -(y - hh));
    g.beginPath(); g.rect(x - 80, upper ? y - 120 : y - hh, 160, upper ? 121 - hh : hh + 12); g.clip();
    drawFighter(g, f.id, sit ? 'hurt' : 'idle', 0, x, y, dir, { ...o, alpha: 1, noFx: true, rot: 0 }); g.restore();
  };
  if (sit) { half(y - 3, -dir * Math.PI / 2, false); half(y - 3, -dir * 0.3, true); }
  else { half(y - hh * (1 - 0.6 * k), dir * k * Math.PI / 2, false); half(y - hh * (1 - 0.55 * k), dir * 0.22 * k, true); }
}

/* ---- finisher: maan, gouden sterren en het woord ---- */
let moonC = null, pts = null;
export function drawAyaMoon(g, C) {
  const a = C.o.moon || 0; if (a <= 0) return;
  if (!moonC) {
    moonC = document.createElement('canvas'); moonC.width = moonC.height = 140; const c = moonC.getContext('2d');
    const gr = c.createRadialGradient(70, 70, 30, 70, 70, 70); gr.addColorStop(0, 'rgba(255,220,90,.35)'); gr.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, 140, 140);
    const m = document.createElement('canvas'); m.width = m.height = 140; const d = m.getContext('2d');
    d.fillStyle = '#ffdc4a'; d.beginPath(); d.arc(70, 70, 44, 0, 7); d.fill(); d.globalCompositeOperation = 'destination-out'; d.beginPath(); d.arc(90, 58, 40, 0, 7); d.fill(); c.drawImage(m, 0, 0);
  }
  g.globalAlpha = a; g.drawImage(moonC, 170, 8 + (1 - a) * 30); g.globalAlpha = 1;
}
const star = (g, x, y, r) => { g.fillStyle = '#ffc933'; g.fillRect(x - r, y - 0.4, r * 2, 0.9); g.fillRect(x - 0.4, y - r, 0.9, r * 2); g.fillStyle = '#fff6c4'; g.fillRect(x - 0.6, y - 0.6, 1.3, 1.3); };
export function drawAyaStars(g, C) {
  const T = C.t; if (T < 7) return;
  if (!pts) {
    const c = document.createElement('canvas'); c.width = 480; c.height = 90; const d = c.getContext('2d', { willReadFrequently: true });
    d.font = '900 62px Georgia, serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText('Fatality', 240, 45);
    const a = d.getImageData(0, 0, 480, 90).data; pts = [];
    for (let y = 0; y < 90; y += 3) for (let x = 0; x < 480; x += 3) if (a[(y * 480 + x) * 4 + 3] > 128) pts.push([x, y + 43]);
  }
  const tx = C.tgt.x, N = pts.length;
  for (let i = 0; i < N; i++) {
    const r = ((i * 7919) % N) / N, t0 = 7 + r * 3.2, u = Math.min(1, (T - t0) / 1.4); if (u <= 0) continue;
    const e = u * u * (3 - 2 * u), sx = tx + ((i * 37) % 17) - 8, sy = 205 - ((t0 - 7) / 3.2) * 36, [px, py] = pts[i];
    const x = sx + (px - sx) * e + Math.sin(u * Math.PI) * (((i * 53) % 61) - 30), y = sy + (py - sy) * e - Math.sin(u * Math.PI) * 24;
    star(g, x, y, u < 1 ? 2 : 1.4 + Math.max(0, Math.sin(T * 6 + i)) * 1.1);
  }
  if (T > 11) {
    g.save(); g.globalAlpha = Math.min(1, T - 11); g.font = '900 62px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = '#6b4300'; g.strokeText('Fatality', 240, 88); g.fillStyle = '#ffd24a'; g.fillText('Fatality', 240, 88); g.restore();
  }
}
