// Green-variant van Lia (costume 1): sakuraboom, 4-slags J-combo + wortel-zwaardaanval, K-wortels, finisher.
import { ARENA } from './taiga-fighter-config.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * clamp(u, 0, 1);
const img = (n) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = './assets/taiga/' + n; return i; };
const TRUNK = img('sakura-trunk.png'), CAN = img('sakura-canopy.png'), PET = img('sakura-petals.png');
const TX = 240, TY = ARENA.platforms[0].y, SC = 0.8, FL = 232, STEPS = ['sak1', 'sak2', 'sak3', 'sak4', 'sak5', 'sak6'];
export const isGreen = (f) => f.id === 'lia' && f.costume === 1;

export const sakuraMethods = {
  sakuraActions(f) {
    const I = f.in, a = f.act, s = f.lia || (f.lia = { step: 0, t: 0, v: null, cdK: 0 });
    if (I.buf.fin && !a) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    if (I.buf.kick && !a && !(s.cdK > 0)) {                        // K: wortels onder de tegenstander
      delete I.buf.kick; const v = this.nearestEnemy(f); if (!v) return;
      s.cdK = 7; f.dir = v.x >= f.x ? 1 : -1; f.act = { type: 'lia', green: true, kind: 'root', t: 0, anim: 'sakCall', mx: v.x, my: v.y, target: v }; return;
    }
    const rec = a && a.type === 'move' && a.phase === 2;
    if (!I.buf.atk || (a && !rec)) return;
    delete I.buf.atk;
    if (!(s.gt > 0)) s.gn = 0;                                      // te lang niet gedrukt: opnieuw beginnen
    if (s.gn >= 6) { s.gn = 0; f.act = { type: 'lia', green: true, kind: 'blade', t: 0, n: 0, anim: 'sakCall' }; this.emit('liyaSfx', { k: 'xfPhase' }); return; }   // 7e druk
    this.startMove(f, STEPS[s.gn]); s.gn++; s.gt = 1.5;
  },
  sakuraAct(f, a, dt) {
    const T = (a.t += dt), at = (x) => T >= x && T - dt < x, fx = this.fx, tr = this.sakura;
    f.vx = f.vy = 0;
    if (a.kind === 'root') {
      const v = a.target;
      if (at(0.45) && v.alive && !v.held && v.invuln <= 0 && Math.abs(v.x - a.mx) < 22 && Math.abs(v.y - a.my) < 32) {
        v.act = null; v.vx = v.vy = 0; v.stun = 2.5; v.stunKind = 'root'; v.rooted = true; fx.shake = 4; fx.text('ROOTED!', v.x, v.y - 54, { color: '#ff8fbd', size: 9 });
      }
      if (T > 0.65) f.act = null;
      return;
    }
    // Sakura Blade: alleen blaadjes en zwaard; niemand wordt vastgepakt of gestund. Elke slag is een eigen J.
    const press = !!f.in.buf.atk, READY = 1.3; delete f.in.buf.atk;
    if (tr) tr.leaves = T < 0.2 ? 1 : T < READY ? 1 - (T - 0.2) * 0.8 : 1;
    if (at(READY) && f.human) fx.text('J!', f.x, f.y - 56, { color: '#ffd3e2', size: 11 });
    a.anim = T < READY ? 'sakCall' : a.swing && T - a.swing < 0.3 ? 'sak2' : 'liaReady';
    if (T >= READY && a.n < 2 && !a.pending && (!a.swing || T - a.swing > 0.3) && (press || (f.human === false && T - (a.swing || READY) > 0.45))) { a.swing = T; a.pending = true; }
    if (a.pending && T - a.swing >= 0.1) {
      a.pending = false; a.n++;
      const v = this.enemies(f).find((o) => o.alive && !o.held && o.invuln <= 0 && (o.x - f.x) * f.dir > -12 && (o.x - f.x) * f.dir < 62 && Math.abs(o.y - f.y) < 40);
      if (v) {
        this.applyHit(f, v, { dmg: 8, kb: 70, ang: 30, fxp: 2, dir: f.dir }, v.x, v.y - 24);
        v.hitstun = Math.min(v.hitstun, 0.1); this.emit('sfx', 'sakHit'); fx.burst(v.x, v.y - 24, '#ff6fa5', 20, 180, 0.5, 2, 200);
        a.cut = T; (a.cuts || (a.cuts = [])).push([v.x, v.y - 24, a.n === 1 ? 1 : -1, T]);
      }
    }
    if ((a.n >= 2 && !a.pending && T - a.swing > 0.45) || (!a.pending && T - (a.swing || READY) > 2)) f.act = null;
  },
  sakuraFinSetup(C) { C.zoom = 1; C.camX = 240; C.camY = 135; C.o.noStage = true; C.att.dir = C.tgt.dir = 1; C.tgt.dir = -1; },
  sakuraCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, P = f.pose, Q = t.pose, T = C.t, fx = this.fx, g = T / 1.2;
    P.big = Q.big = 1 + 2 * clamp(g, 0, 1); P.alpha = 1;
    f.y = lerp(C.ay0, FL, g); f.x = lerp(C.ax0, 45, g); t.x = lerp(C.tx0, 195, g); t.y = lerp(C.ty0, FL, g);
    setA(f, T < 1.4 ? 'idle' : T < 2.2 ? 'run' : T < 2.6 ? 'jump' : T < 3.3 ? 'liaUp' : 'victory');
    setA(t, T < 2.6 ? 'idle' : 'hurt');
    if (T > 1.4) f.x = lerp(45, 140, (T - 1.4) / 0.8);
    if (T > 2.2) { f.x = lerp(140, 165, (T - 2.2) / 0.4); f.y = FL - Math.sin(clamp((T - 2.2) / 1, 0, 1) * Math.PI) * 45; }
    if (at(2.6)) { fx.shake = 14; fx.doFlash('#fff', 0.6, 7); fx.burst(195, 170, '#ff6fa5', 40, 300, 0.8, 4, 200); this.emit('rfSmash', {}); }
    if (T > 2.6) { const u = clamp((T - 2.6) / 0.6, 0, 1); t.x = lerp(195, 215, u); t.y = lerp(FL, 100, 1 - (1 - u) * (1 - u)); Q.rot = -u; }
    if (T > 4.2) { const u = clamp((T - 4.2) / 1, 0, 1) ** 2; t.x = lerp(215, 368, u); t.y = lerp(100, 205, u); Q.big = 3 - 2.3 * u; }
    if (at(3.4) || at(4.2)) { fx.shake = 8; this.emit('rfWind', {}); }
    if (T > 5.2) Q.hidden = true;
    if (at(5.2)) { fx.shake = 16; fx.doFlash('#b5000f', 0.7, 3); fx.burst(372, 180, '#d0101c', 60, 260, 1.2, 4, 420); this.emit('rfSmash', {}); }
    if (at(7)) this.emit('victory', f);
  },
};

/* ---- tekenen ---- */
function tree(g, x, y, sc, grow, leaves) {
  if (!TRUNK.complete || !CAN.complete) return;
  const w = TRUNK.width, h = TRUNK.height, rise = clamp(grow / 1.2, 0, 1), bloom = clamp((grow - 1) / 1, 0, 1) * leaves, sh = Math.max(1, h * rise);
  g.save(); g.imageSmoothingEnabled = false; g.translate(x - 62 * sc, y - h * sc + 3); g.scale(sc, sc);
  g.drawImage(TRUNK, 0, 0, w, sh, 0, h - sh, w, sh);                       // komt uit de grond
  for (let ty = 0; ty < h; ty += 4) for (let tx = 0; tx < w; tx += 4)      // bloesem verschijnt in plukjes
    if ((Math.abs(Math.sin(tx * 12.9898 + ty * 78.233) * 43758.5453) % 1) < bloom) g.drawImage(CAN, tx, ty, 4, 4, tx, ty, 4, 4);
  g.restore();
}
function petal(g, i, x, y, rot, s = 0.6) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(PET, (i % 4) * 16, 0, 16, 16, -8 * s, -8 * s, 16 * s, 16 * s); g.restore(); }
function roots(g, x, y, u, s = 1) {
  g.strokeStyle = '#3a1934'; g.lineCap = 'round';
  for (let i = -2; i <= 2; i++) { if (!i) continue; g.lineWidth = (4 - Math.abs(i)) * s; g.beginPath(); g.moveTo(x + i * 11 * s, y + 3); g.quadraticCurveTo(x + i * 10 * s, y - 20 * s * u, x - i * 4 * s, y - (6 + 7 * Math.abs(i)) * s * u); g.stroke(); }
}
// Sakura Blade in hele pixels: gebogen lemmet, gloed, bloesem-stootplaat en kwastje.
function sword(g, x, y, ang, dir = 1, len = 34) {
  const c = Math.cos(ang), s = Math.sin(ang), dot = (col, d, o, w) => { g.fillStyle = col; g.fillRect(Math.round(x + dir * (c * d - s * o) - w / 2), Math.round(y + s * d + c * o - w / 2), w, w); };
  const bend = (d) => -3.5 * (d / len) ** 2;
  g.globalAlpha = 0.28; for (let d = 5; d < len; d += 3) dot('#ff8fbd', d, bend(d), 8); g.globalAlpha = 1;
  for (let d = 4; d <= len; d++) dot('#4a1030', d, bend(d), d > len - 4 ? 3 : 5);
  for (let d = 4; d < len; d++) { dot('#f9659b', d, bend(d) + 0.6, 2); dot('#ffd3e2', d, bend(d) - 0.6, d > len - 5 ? 1 : 2); }
  dot('#fff', 8 + ((performance.now() / 25) % (len - 8)), -1, 2);
  for (let d = -8; d < 3; d++) { dot('#2b0f1d', d, 0, 4); if (d % 3 === 0) dot('#c43e7a', d, 0, 2); }
  for (const [d, o] of [[3, -4], [3, 4], [1, -2], [1, 2], [5, 0]]) dot('#ff9ec0', d, o, 3); dot('#ffe27a', 3, 0, 2);
  for (let k = 1; k < 5; k++) dot(k % 2 ? '#c43e7a' : '#ff9ec0', -8 - k, k * 1.6 + Math.sin(performance.now() / 180 + k), 2);
}
// hoek volgt keyframes: opzet (traag), slag (snel), uitveren
function keys(t, k) { for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const u = clamp((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), 0, 1); return lerp(k[i - 1][1], k[i][1], u * u * (3 - 2 * u)); } return k[k.length - 1][1]; }
function trail(g, x, y, a0, a1, dir, len) {
  for (let i = 0; i < 40; i++) { const a = lerp(a0, a1, i / 39); g.globalAlpha = i / 44; for (let r = len - 2 - i / 5; r <= len; r += 2) { g.fillStyle = r > len - 3 ? '#fff' : '#ff6fa5'; g.fillRect(Math.round(x + dir * Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2); } }
  g.globalAlpha = 1;
}
function swing(g, x, y, t, k, dir, len = 34) { const a = keys(t, k), b = keys(t - 0.05, k); if (Math.abs(a - b) > 0.25) trail(g, x, y, b, a, dir, len); sword(g, x, y, a, dir, len); }
const COMBO = { sak1: [-2.2, 0.5], sak2: [0.9, -1.3], sak3: [2.6, -0.2], sak4: [-2.7, 1.2] };
// Eigen slag- en trapeffecten: pixelbogen per beweging (t = 0 op het moment van raken)
function moveFx(g, f, id, t) {
  if (t < -0.02 || t > 0.18) return;
  const d = f.dir, fade = 1 - clamp((t - 0.06) / 0.12, 0, 1), u = clamp((t + 0.02) / 0.06, 0, 1);
  const px = (c, x, y, s) => { g.fillStyle = c; g.fillRect(Math.round(f.x + d * x - s / 2), Math.round(f.y + y - s / 2), s, s); };
  const arc = (cx, cy, rx, ry, a0, a1) => { for (let i = 0; i <= 34; i++) { const k = i / 34, q = a0 + (a1 - a0) * u * k, x = cx + Math.cos(q) * rx, y = cy + Math.sin(q) * ry, s = 1 + Math.round(k * 3); px('#c43e7a', x, y, s + 2); px('#ff8fbd', x, y, s); if (k > 0.55) px('#fff', x, y, Math.max(1, s - 2)); } };
  g.save(); g.globalAlpha = fade;
  if (id === 'sak1' || id === 'sak2') { const n = id === 'sak1' ? 3 : 5, y = id === 'sak1' ? -28 : -26;
    for (let i = 0; i < n; i++) for (let x = 0; x < 16 + n * 2; x += 2) px(x > 12 ? '#fff' : '#ff8fbd', 6 + x + t * 60, y + (i - (n - 1) / 2) * 4, x > 8 ? 2 : 1);
    arc(18 + t * 40, y, 8 + n, 9 + n, -1.1, 1.1); }
  else if (id === 'sak3') { arc(2, -6, 34, 9, 2.6, -0.2); for (let i = 0; i < 7; i++) px('#d8cbd8', 8 + i * 5 + t * 40, -2 - (i % 3) * t * 30, 4 - (i % 2)); }
  else if (id === 'sak4') arc(4, -26, 17, 26, 1.7, -1.6);
  else if (id === 'sak5') { arc(2, -27, 31, 11, -3.4, 0.5); arc(2, -23, 24, 8, -3.0, 0.3); }
  else arc(0, -24, 30, 30, -2.4, 1.2);
  if (t > 0) for (let i = 0; i < 6; i++) px(i % 2 ? '#ffe27a' : '#ff9ec0', 26 + t * (60 + i * 25), -26 + (i - 2.5) * (3 + t * 45), 2);
  g.restore();
}
export function drawSakura(g, game, layer) {
  const C = game.cine && game.cine.kind === 'sakura' ? game.cine : null;
  if (!game.fighters.some(isGreen) || !TRUNK) return;
  if (game.state !== 'fight' && !game.sakura) return;
  const tr = game.sakura || (game.sakura = { born: game.time, leaves: 1 }), age = game.time - tr.born, T = C ? C.t : 0;
  const x = C ? lerp(TX, 390, T / 1.2) : TX, y = C ? lerp(TY, FL, T / 1.2) : TY, sc = C ? lerp(SC, 2.1, T / 1.2) : SC;
  if (layer === 0) { tree(g, x, y, sc, age, C ? 1 : tr.leaves); return; }
  if (!C && age > 2) for (let i = 0; i < 16; i++) {                        // zwevende blaadjes
    const px = TX - 90 + ((i * 53 + game.time * (9 + (i % 4) * 4)) % 180), py = TY - 90 + ((i * 37 + game.time * (13 + (i % 3) * 5)) % 92);
    petal(g, i, px + Math.sin(game.time * 2 + i) * 6, py, game.time * 2 + i, 0.45);
  }
  for (const f of game.fighters) {
    if (f.stun > 0 && f.rooted) roots(g, f.x, f.y, 1); else f.rooted = false;
    const a = f.act;
    if (isGreen(f) && a && a.type === 'move' && a.m.anim.startsWith('sak')) { const [w, h] = a.m.t; moveFx(g, f, a.m.anim, a.phase === 0 ? a.t - w : a.phase === 1 ? a.t : h + a.t); }
    if (!a || !a.green) continue;
    if (a.kind === 'root') { if (a.t > 0.3) roots(g, a.mx, a.my, clamp((a.t - 0.3) / 0.15, 0, 1)); continue; }
    const t = a.t + 0.8, d = f.dir, hx = f.x + d * 9, hy = f.y - 30;      // t loopt in de oude tijdlijn van blaadjes en zwaard
    if (t > 1 && t < 2.3) for (let i = 0; i < 40; i++) {                   // blaadjes van de boom naar haar hand
      const u = clamp((t - 1 - i * 0.012) / 0.55, 0, 1); if (u <= 0 || u >= 1) continue;
      petal(g, i, lerp(TX - 45 + ((i * 29) % 95), hx, u * u), lerp(TY - 82 + ((i * 17) % 45), hy, u) - Math.sin(u * 3.14) * 12, i + t * 9, 0.6);
    }
    if (t > 1.9) {
      const u = a.swing ? a.t - a.swing : -1, second = a.n === 2 || (a.n === 1 && a.pending);
      const k = u < 0 ? [[1.9, -1.57], [2.1, -1.4]] : second ? [[0, 1.1], [0.06, 2.3], [0.14, -0.9], [0.35, -0.7]] : [[0, -1.4], [0.06, -2.6], [0.14, 0.9], [0.35, 1.1]];
      swing(g, hx, hy + 4, u < 0 ? t : u, k, d, Math.round(clamp((t - 1.9) / 0.4, 0.3, 1) * 40));
    }
    for (const [cx, cy, s, at] of a.cuts || []) { if (a.t - at > 0.3) continue;
      g.strokeStyle = '#ff6fa5'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 24, cy - 26 * s); g.lineTo(cx + 24, cy + 26 * s); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  }
  if (C && T > 3.2 && T < 5.4) {                                           // wortels halen de tegenstander op
    const t = C.tgt, u = clamp((T - 3.2) / 0.7, 0, 1);
    for (let i = -1; i <= 1; i++) { g.strokeStyle = '#3a1934'; g.lineWidth = 9 - Math.abs(i) * 3; g.beginPath(); g.moveTo(375, 180 + i * 20); g.quadraticCurveTo(300, 40 + i * 60, lerp(375, t.x, u), lerp(180, t.y - 50, u) + i * 14); g.stroke(); }
  }
  if (C && T > 4.3 && T < 6.2) {                                                      // de boom eet
    const open = T < 5.2 ? clamp((T - 4.3) / 0.5, 0, 1) : Math.abs(Math.sin(T * 9)) * clamp(6.2 - T, 0, 1);
    g.fillStyle = '#12000a'; g.beginPath(); g.ellipse(378, 186, 24, 2 + 24 * open, 0, 0, 7); g.fill(); g.fillStyle = '#f3e6d0';
    for (let i = -2; i <= 2; i++) for (const d of [-1, 1]) { const by = 186 + d * (1 + 24 * open) * (1 - Math.abs(i) * 0.14); g.beginPath(); g.moveTo(375 + i * 9, by); g.lineTo(383 + i * 9, by); g.lineTo(379 + i * 9, by - d * 9); g.fill(); }
  }
}
