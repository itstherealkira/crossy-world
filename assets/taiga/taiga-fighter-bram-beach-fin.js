// BRAM beach finisher "Shark Fatality": platforms vanish, both grow 3x, a diving board appears and everything else turns
// into shark water. Punch, neck grab, lift, tighten, pull back, throw, splash, underwater chase, the sharks, FATALITY.
import * as X from './taiga-fighter-pix.js';
import { snapshot, stamp } from './taiga-fighter-sally.js';
import { beachArt, drawBeach, splashFrame, waveFrame, handPoint, SEA } from './taiga-fighter-bram-beach.js';
const { clamp, mix, ease } = X;

export const BFIN = { big: 3, deck: 178, water: 204, board: 0.8, windup: 2.1, hit1: 2.7, hit2: 3.3, grab: 3.9, lift: 4.3, tight: 5.4, back: 6.3, throw: 7.0, splash: 8.1, under: 9.0, flee: 10.6, chase: 11.0, bite: 12.0, fatal: 13.8, end: 16.6 };
const AX = 160, TX = 262, GX = 226, HITX = 404, NECK = 24;   // NECK = neck height of the victim in unscaled px

export const beachCineMethods = {
  updateBeachCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, o = C.o, F = BFIN;
    C.camX = 240; C.camY = 135; C.zoom = 1;
    const g = ease(T / 1.2);
    f.pose.big = t.pose.big = 1 + (F.big - 1) * g;
    if (at(0.05)) { fx.tint.to = 0.1; fx.tint.color = '#04142a'; this.emit('sfx', 'bbBig'); }
    if (at(F.board)) { o.noStage = true; fx.doFlash('#bff1ff', 0.35, 2.5); fx.shake = 5; this.emit('sfx', 'bbSplash'); }
    f.dir = 1; t.dir = -1;
    if (T < 1.3) { f.x = mix(C.ax0, AX, g); f.y = mix(C.ay0, F.deck, g); t.x = mix(C.tx0, TX, g); t.y = mix(C.ty0, F.deck, g); setA(f, 'idle'); setA(t, 'idle'); }
    else if (T < F.windup) { f.x = AX; t.x = TX; f.y = t.y = F.deck; setA(f, 'idle'); setA(t, 'idle'); }
    else if (T < F.grab) {                                 // two punches, stepping in
      f.y = t.y = F.deck;
      const first = T < F.hit2 - 0.12;
      f.x = first ? mix(AX, AX + 38, ease((T - F.windup) / 0.55)) : mix(AX + 38, AX + 58, ease((T - F.hit2 + 0.12) / 0.2));
      if (first) { if (f.pose.anim !== 'bbPunch') setA(f, 'bbPunch'); if (at(F.hit1 - 0.08)) f.animT = 0; }
      else { if (at(F.hit2 - 0.08)) { f.pose.anim = 'bbPunch'; f.animT = 0; } }
      t.x = T < F.hit1 ? TX : T < F.hit2 ? mix(TX, TX + 14, ease((T - F.hit1) / 0.2)) : mix(TX + 14, TX + 24, ease((T - F.hit2) / 0.2));
      setA(t, T < F.hit1 ? 'idle' : 'hurt');
    } else if (T < F.throw) {                              // grab by the neck, lift off the ground, tighten, pull back
      f.y = F.deck; f.x = mix(AX + 58, GX - 10, ease((T - F.grab) / 0.3));
      setA(f, T < F.lift ? 'bbGrab' : T < F.tight ? 'bbLift' : T < F.back ? 'bbTight' : 'bbBack');
      const up = ease((T - F.lift) / 0.9), pull = ease((T - F.back) / 0.5), shake = T > F.tight && T < F.back ? Math.sin(T * 52) * 1.6 : 0;
      const [hx, hy] = handPoint(f.pose.anim, f.animT), reachIn = ease((T - F.grab) / 0.25);      // the neck stays in his fist
      t.x = mix(TX + 24, f.x + hx * F.big + 8, reachIn) + shake;
      t.y = mix(F.deck, f.y + hy * F.big + NECK * F.big, Math.max(up, pull));
      setA(t, 'hurt');
    } else {
      f.y = F.deck; f.x = T < F.fatal ? GX - 10 : f.x; setA(f, T < F.under ? 'bbThrow' : 'idle');
      if (at(F.throw)) { t.pose.hidden = t.pose.gone = true; this.emit('sfx', 'bbWave'); fx.shake = 3; }
    }
    if (at(F.hit1) || at(F.hit2)) { fx.shake = 7; fx.doFlash('#ffffff', 0.2, 6); this.emit('sfx', 'punchHeavy'); this.emit('sfx', 'bbSplash'); }
    if (at(F.grab)) { this.emit('sfx', 'punchHeavy'); fx.shake = 4; }
    if (at(F.tight)) this.emit('sfx', 'bbGrip');
    if (at(F.splash)) { this.emit('sfx', 'bbBig'); this.emit('sfx', 'bbSplash'); fx.shake = 10; fx.doFlash('#dff6ff', 0.5, 3); }
    if (at(F.under)) { f.pose.hidden = f.pose.gone = true; fx.doFlash('#0b4f9e', 0.7, 2.5); this.emit('sfx', 'bbShark'); }
    if (at(F.flee)) this.emit('sfx', 'bbShark');
    for (let i = 0; i < 5; i++) if (at(F.bite + i * 0.32)) { this.emit('sfx', 'bbBite'); fx.shake = 8 - i; }
    if (at(F.fatal)) { fx.tint.to = 0; fx.shake = 12; fx.doFlash('#c0101c', 0.6, 2); this.emit('sfx', 'bbFatal'); this.emit('victory', f); }
  },
};

/* ---------------- drawing ---------------- */
const rnd = (i, n = 1) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
const SW = 104, SH = 56;
/** shark sheet: 0-3 swim, 4 wide open, 5 snap */
function shark(g, frame, x, y, dir, size, angle = 0, alpha = 1) {
  const s = beachArt.shark; if (!s?.complete || !s.naturalWidth) return;
  g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(angle); g.globalAlpha *= alpha; g.imageSmoothingEnabled = false;
  g.drawImage(s, frame * SW, 0, SW, SH, -SW * size / 2, -SH * size / 2, SW * size, SH * size);
  g.restore();
}
const swim = (T, i) => Math.floor(T * 9 + i * 2) % 4;
const fin = (g, x, y, dir, s, col = '#2f4a66') => { g.fillStyle = '#0c1a30'; g.beginPath(); g.moveTo(x - 13 * s * dir, y); g.quadraticCurveTo(x, y - 6 * s, x + 4 * s * dir, y - 18 * s); g.lineTo(x + 11 * s * dir, y); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x - 10 * s * dir, y); g.quadraticCurveTo(x, y - 5 * s, x + 4 * s * dir, y - 15 * s); g.lineTo(x + 9 * s * dir, y); g.fill(); X.line(g, SEA[2], x - 24 * s * dir, y + 1, x + 14 * s * dir, y + 1, 1); };

function seaAbove(g, T) {
  const F = BFIN;
  const sky = g.createLinearGradient(0, 0, 0, F.water); sky.addColorStop(0, '#2b83e6'); sky.addColorStop(1, '#a9e2ff');
  g.fillStyle = sky; g.fillRect(-20, -20, 520, F.water + 20);
  for (let i = 0; i < 6; i++) { const x = ((i * 97 + T * 6) % 560) - 40, y = 24 + rnd(i) * 60; for (let k = 0; k < 4; k++) X.disc(g, '#f2fbff', x + k * 11, y + (k % 2) * -5, 8 - Math.abs(k - 1.5) * 2); }
  const sea = g.createLinearGradient(0, F.water - 26, 0, 270); sea.addColorStop(0, '#1ea4e6'); sea.addColorStop(1, '#063a7a');
  g.fillStyle = sea; g.fillRect(-20, F.water - 26, 520, 320);
  for (let i = 0; i < 60; i++) { const y = F.water - 22 + rnd(i) * 90, x = ((rnd(i, 2) * 520 + T * (8 + rnd(i, 3) * 22)) % 520) - 20; X.px(g, rnd(i, 4) > 0.5 ? '#6fd2f7' : '#0f6fb8', x, y, 6 + rnd(i, 5) * 14, 1); }
}
function divingBoard(g, T) {
  const F = BFIN, y = F.deck + Math.sin(T * 9) * (T > F.hit1 && T < F.under ? 1.2 : 0.3), slide = (1 - ease((T - F.board) / 0.5)) * -330;
  g.save(); g.translate(slide, 0);
  // pool-side stand: tiled block, steel posts and the fulcrum bar
  g.fillStyle = '#0c2440'; g.fillRect(-20, F.deck + 30, 86, 100); g.fillStyle = '#d9e7ef'; g.fillRect(-20, F.deck + 32, 83, 98);
  for (let j = F.deck + 32; j < 270; j += 10) for (let i = -20; i < 60; i += 14) { g.fillStyle = '#b7cbd9'; g.fillRect(i, j, 1, 10); g.fillRect(i, j, 14, 1); }
  for (const px of [18, 92]) { g.fillStyle = '#31455c'; g.fillRect(px - 1, F.deck + 6, 8, 30); g.fillStyle = '#c3d2df'; g.fillRect(px + 1, F.deck + 6, 3, 30); }
  g.fillStyle = '#31455c'; g.fillRect(84, F.deck + 9, 24, 7); g.fillStyle = '#9fb2c4'; g.fillRect(86, F.deck + 10, 20, 2);
  // the springboard itself: dips a little at the free end
  for (let x = -20; x < 318; x += 2) { const bend = Math.pow(Math.max(0, (x - 100) / 218), 2) * (T > F.lift && T < F.throw ? 4 : 2), yy = y + bend; g.fillStyle = '#082a5c'; g.fillRect(x, yy - 1, 2, 11); g.fillStyle = '#2a8ae8'; g.fillRect(x, yy, 2, 4); g.fillStyle = '#1560b4'; g.fillRect(x, yy + 4, 2, 4); g.fillStyle = (x / 2) % 6 < 2 ? '#dff3ff' : '#7cc4ff'; g.fillRect(x, yy, 2, 1); }
  g.fillStyle = '#f4fbff'; g.fillRect(311, y + 3, 6, 8);
  // hand rails
  g.strokeStyle = '#31455c'; g.lineWidth = 4; for (const s of [0, 34]) { g.beginPath(); g.moveTo(8 + s, F.deck); g.lineTo(8 + s, F.deck - 34); g.stroke(); } g.beginPath(); g.moveTo(8, F.deck - 34); g.lineTo(42, F.deck - 34); g.stroke();
  g.strokeStyle = '#dbe8f2'; g.lineWidth = 1.5; for (const s of [0, 34]) { g.beginPath(); g.moveTo(8 + s, F.deck); g.lineTo(8 + s, F.deck - 34); g.stroke(); } g.beginPath(); g.moveTo(8, F.deck - 34); g.lineTo(42, F.deck - 34); g.stroke();
  g.restore();
}
function circling(g, T) {                                  // fins and jumping sharks around the board
  const F = BFIN;
  for (let i = 0; i < 4; i++) { const sp = 26 + i * 9, span = 420, p = (T * sp + i * 137) % (span * 2), x = p < span ? 40 + p : 40 + span * 2 - p, dir = p < span ? 1 : -1; fin(g, x, F.water + 10 + i * 13, dir, 0.75 + i * 0.12); }
  for (const [start, x0, x1, h] of [[1.3, 380, 462, 78], [3.0, 130, 40, 26], [4.6, 440, 350, 92], [6.0, 330, 430, 66]]) {
    const u = (T - start) / 1.05; if (u <= 0 || u >= 1) continue;
    const x = mix(x0, x1, u), y = F.water + 34 - Math.sin(u * Math.PI) * (h + 34), dir = x1 > x0 ? 1 : -1;
    g.save(); g.beginPath(); g.rect(-20, -20, 520, F.water + 46); g.clip(); shark(g, u > 0.35 && u < 0.65 ? 4 : swim(T, 1), x, y, dir, 0.9, mix(-0.95, 0.95, u)); g.restore();
    if (u < 0.2 || u > 0.8) splashFrame(g, u < 0.5 ? 1 + Math.floor(u * 15) : 3 + Math.floor((u - 0.8) * 15), u < 0.5 ? x0 : x1, F.water + 26, dir, 0.55);
  }
}
function foreWater(g, T) {
  const F = BFIN;
  g.globalAlpha = 0.72; g.fillStyle = '#0d6fc0';
  for (let x = -20; x < 500; x += 4) { const y = F.water + 40 + Math.sin(x * 0.07 + T * 4) * 3 + Math.sin(x * 0.023 - T * 2) * 2; g.fillRect(x, y, 4, 270 - y + 10); }
  g.globalAlpha = 1;
  for (let x = -20; x < 500; x += 4) { const y = F.water + 40 + Math.sin(x * 0.07 + T * 4) * 3 + Math.sin(x * 0.023 - T * 2) * 2; X.px(g, x % 12 ? '#9fe4ff' : '#ffffff', x, y, 4, 2); }
}
/** where the thrown opponent is (an arc from the hand into the water) */
function thrown(T) {
  const F = BFIN, u = clamp((T - F.throw) / (F.splash - F.throw), 0, 1);
  return { u, x: mix(GX - 52, HITX, u), y: mix(F.deck - 96, F.water + 58, u) - Math.sin(u * Math.PI) * 96, a: u * 7.2 };
}

/** dark shape of someone swimming: head to the left, arms and legs stroking */
function swimmer(g, x, y, ang, T, col, rim, part = -1) {
  const s = Math.sin(T * 13), c = Math.cos(T * 13);
  g.save(); g.translate(x, y); g.rotate(ang); g.lineCap = 'round'; g.lineJoin = 'round';
  const limb = (pts, w) => { for (const [st, lw] of [[rim, w + 2], [col, w]]) { g.strokeStyle = st; g.lineWidth = lw; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); } };
  if (part < 0 || part === 0) { limb([[-14, -3], [-28, -10 + s * 10], [-44, -6 + s * 16]], 7); limb([[-14, 3], [-24, 14 - s * 8], [-40, 14 - s * 14]], 7); g.fillStyle = rim; g.beginPath(); g.arc(-27, -1, 12, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(-27, -1, 11, 0, 7); g.fill(); }
  if (part < 0 || part === 1) limb([[-14, 0], [12, 1]], 17);
  if (part < 0 || part === 2) { limb([[12, -3], [30, -6 + c * 8], [48, -4 + c * 15]], 8); limb([[12, 4], [28, 10 - c * 8], [45, 11 - c * 14]], 8); }
  g.restore();
}
function underwater(g, C, T) {
  const F = BFIN, t = C.tgt;
  const sea = g.createLinearGradient(0, 0, 0, 270); sea.addColorStop(0, '#1b86cf'); sea.addColorStop(1, '#021a44');
  g.fillStyle = sea; g.fillRect(-20, -20, 520, 310);
  g.globalAlpha = 0.09; g.fillStyle = '#dff6ff'; for (let i = 0; i < 7; i++) { const x = i * 78 + Math.sin(T * 0.8 + i) * 14; g.beginPath(); g.moveTo(x, -20); g.lineTo(x + 22, -20); g.lineTo(x - 34, 270); g.lineTo(x - 74, 270); g.fill(); } g.globalAlpha = 1;
  for (let x = -20; x < 500; x += 6) X.px(g, '#bff1ff', x, 8 + Math.sin(x * 0.08 + T * 3) * 3, 5, 2);
  for (let i = 0; i < 34; i++) { const y = 280 - ((T * (18 + rnd(i) * 30) + rnd(i, 2) * 300) % 300); X.ring(g, '#bff1ff', rnd(i, 3) * 480, y, 1 + rnd(i, 4) * 2, 1 + rnd(i, 4) * 2); }
  // the victim: a dark shape that sinks, is spotted, and tries to swim away to the left
  const sink = ease((T - F.under) / 1.0), flee = clamp((T - F.flee) / (F.bite - F.flee), 0, 1);
  const vx = mix(280, 190, ease(flee)) + (T >= F.flee && T < F.bite ? Math.sin(T * 17) * 3 : 0);
  const vy = mix(40, 154, sink) + Math.sin(T * 3) * 4;
  const lie = T < F.flee ? Math.sin(T * 2.6) * 0.35 + 0.9 * (1 - sink) : 0.12 + Math.sin(T * 8) * 0.1;
  if (T < F.bite) {
    swimmer(g, vx, vy, lie, T < F.flee ? T * 0.35 : T, '#04101f', '#8fdcff');
    if (T >= F.flee) for (let i = 0; i < 9; i++) { const u = (T * 2.6 + i / 9) % 1; X.ring(g, '#e8fbff', vx + 24 + u * 46, vy - 18 + rnd(i) * 22 - u * 16, 2 + u * 2, 2 + u * 2); }
  }
  // the sharks: they notice (!), close in, chase and bite
  const home = [[-70, 46, 1], [545, 52, -1], [-90, 205, 1], [560, 214, -1], [250, 340, -1]];
  home.forEach(([hx, hy, d], i) => {
    const approach = ease((T - F.under - 0.3 - i * 0.14) / 1.2), chase = ease((T - F.chase - i * 0.08) / (F.bite - F.chase));
    const near = [vx + (d > 0 ? -118 : 118), mix(70, 190, i / 4)];
    let x = mix(hx, near[0], approach), y = mix(hy, near[1], approach) + Math.sin(T * 2.4 + i) * 6, frame = swim(T, i), dir = d, ang = 0;
    if (T >= F.chase) { x = mix(near[0], vx - d * 40, chase); y = mix(near[1], vy + (i - 2) * 9, chase); dir = x < vx ? 1 : -1; frame = chase > 0.45 ? (Math.floor(T * 9 + i) % 2 ? 4 : 5) : swim(T * 1.8, i); ang = clamp(Math.atan2(vy - y, Math.abs(vx - x) + 1), -0.6, 0.6); }
    if (T >= F.bite) { x = vx - d * (40 + Math.sin(T * 13 + i * 2) * 13); y = vy + (i - 2) * 11 + Math.cos(T * 11 + i) * 7; dir = d; frame = Math.floor(T * 11 + i) % 2 ? 4 : 5; ang = Math.sin(T * 15 + i) * 0.22; }
    shark(g, frame, x, y, dir, i === 4 ? 1.15 : 1.4 - (i % 2) * 0.2, ang);
    if (T > F.flee - 0.6 && T < F.flee) { X.px(g, '#ffe23a', x + dir * 34, y - 46, 4, 11); X.px(g, '#ffe23a', x + dir * 34, y - 32, 4, 4); }
  });
  if (T >= F.bite) {                                       // the shape is torn apart in a red cloud
    const u = clamp((T - F.bite) / (F.fatal - F.bite), 0, 1);
    for (let i = 0; i < 3; i++) {                          // dark pieces drifting apart
      const dx = (i - 1) * 46 * u, dy = (i === 1 ? 22 : -18) * u;
      swimmer(g, vx + dx, vy + dy, (i - 1) * u * 1.6, F.bite, '#22050a', '#b01820', i);
    }
    for (let i = 0; i < 46; i++) { const born = rnd(i) * 0.7; if (u < born) continue; const a = rnd(i, 2) * Math.PI * 2, d = (u - born) * (30 + rnd(i, 3) * 90); g.globalAlpha = clamp(0.85 - (u - born) * 0.45, 0.25, 0.85); X.disc(g, i % 3 ? '#9c0f18' : '#c8202a', vx + Math.cos(a) * d, vy + Math.sin(a) * d * 0.7, 2 + rnd(i, 4) * 8 * Math.min(1, (u - born) * 3)); }
    g.globalAlpha = 1;
    for (let i = 0; i < 60; i++) { const ph = (T * 1.7 + rnd(i, 5)) % 1, a = rnd(i, 6) * Math.PI * 2; X.px(g, i % 2 ? '#e0242c' : '#7a0a12', vx + Math.cos(a) * ph * 110, vy + Math.sin(a) * ph * 80 + ph * ph * 18, 2, 2); }
    if (((T - F.bite) % 0.32) < 0.09) X.burst(g, vx, vy, ((T - F.bite) % 0.32) / 0.09, 30, ['#ffffff', '#ff6a6a']);
  }
}

let word = null;
function fatalWord() {                                     // big dripping letters, built once
  if (word) return word;
  const c = document.createElement('canvas'); c.width = 176; c.height = 52; const q = c.getContext('2d');
  q.font = '900 34px Impact, "Arial Narrow", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.letterSpacing = '1px'; q.lineWidth = 4; q.strokeStyle = '#1c0003'; q.strokeText('FATALITY', 88, 21); q.fillStyle = '#e0121e'; q.fillText('FATALITY', 88, 21);
  const d = q.getImageData(0, 0, 176, 52), a = d.data;
  for (let x = 3; x < 176; x += 5) {                       // drips under the letters
    let low = -1; for (let y = 40; y > 8; y--) { const i = (y * 176 + x) * 4; if (a[i + 3] > 150 && a[i] > 150) { low = y; break; } }
    if (low < 0) continue;
    const len = 2 + Math.floor(rnd(x) * 11);
    for (let y = low; y < Math.min(52, low + len); y++) for (let k = 0; k < (y > low + len - 3 ? 3 : 2); k++) { const i = (y * 176 + x + k) * 4; a[i] = 190; a[i + 1] = 10; a[i + 2] = 22; a[i + 3] = 255; }
  }
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
  q.putImageData(d, 0, 0); word = c; return c;
}
function fatalScreen(g, C, T) {
  const F = BFIN, u = ease((T - F.fatal) / 0.25);
  g.fillStyle = '#14030a'; g.fillRect(-20, -20, 520, 310);
  for (let i = 0; i < 34; i++) { const x = rnd(i) * 480, y = rnd(i, 2) * 200, r = 3 + rnd(i, 3) * 14 * u; g.globalAlpha = 0.85; X.disc(g, i % 3 ? '#5c060c' : '#8c0c14', x, y, r); for (let k = 0; k < 8; k++) { const a = rnd(i, k + 4) * Math.PI * 2, d = r + 2 + rnd(i, k + 14) * 16 * u; X.px(g, '#8c0c14', x + Math.cos(a) * d, y + Math.sin(a) * d, 2, 2); } }
  g.globalAlpha = 1;
  g.fillStyle = '#5a0710'; g.fillRect(-20, 218, 520, 80); for (let x = -20; x < 500; x += 5) X.px(g, x % 15 ? '#9c111c' : '#d83038', x, 218 + Math.sin(x * 0.09 + T * 3) * 2, 5, 2);
  fin(g, 232 + Math.sin(T * 1.3) * 26, 232, 1, 1.5, '#3b4a5c'); fin(g, 408 - Math.sin(T) * 30, 244, -1, 1.7, '#3b4a5c');
  X.disc(g, '#2a0308', 320, 240, 14); X.disc(g, '#2a0308', 338, 243, 8);
  g.save(); g.translate(92, 236); g.scale(3.3, 3.3); drawBeach(g, 'idle', T, 0, 0, 1, {}); g.restore();
  const w = fatalWord(), k = mix(3.2, 1.95, ease((T - F.fatal) / 0.3));
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(w, 306 - 88 * k, 92 - 21 * k, 176 * k, 52 * k); g.restore();
  if (T > F.fatal + 0.6) { g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText('BRAM WINS', 308, 172); g.fillStyle = '#ffffff'; g.fillText('BRAM WINS', 306, 170); g.textAlign = 'left'; }
}

export function drawBeachCine(g, C, front, draw) {
  const T = C.t, F = BFIN;
  if (!front) {
    if (!C.o.noStage) return;
    if (T < F.under) { seaAbove(g, T); circling(g, T); divingBoard(g, T); }
    else if (T < F.fatal) underwater(g, C, T);
    else fatalScreen(g, C, T);
    return;
  }
  if (!C.o.noStage || T >= F.under) return;
  if (T >= F.hit1 && T < F.hit1 + 0.4) splashFrame(g, Math.floor((T - F.hit1) / 0.067), C.tgt.x - 8, F.deck - 92, 1, 1.6);
  if (T >= F.hit2 && T < F.hit2 + 0.4) splashFrame(g, Math.floor((T - F.hit2) / 0.067), C.tgt.x - 8, F.deck - 84, 1, 1.9);
  if (T > F.tight && T < F.back) for (let i = 0; i < 6; i++) { const a = i * 1.05 + Math.floor(T * 14); X.line(g, '#ffffff', C.tgt.x + Math.cos(a) * 26, C.tgt.y - 84 + Math.sin(a) * 26, C.tgt.x + Math.cos(a) * 34, C.tgt.y - 84 + Math.sin(a) * 34, 1); }
  if (T >= F.throw && T < F.splash) {
    const p = thrown(T), sil = snapshot(draw, C.tgt, false);
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); stamp(g, sil, 0, 54, 3, 0); g.restore();
    for (let i = 1; i < 7; i++) { const q = thrown(T - i * 0.05); X.disc(g, i % 2 ? SEA[2] : '#ffffff', q.x, q.y, Math.max(1, 5 - i * 0.6)); }
  }
  if (T >= F.grab && T < F.throw) {                        // Bram again on top, so his fist is on the collar and he stays in view
    const f = C.att; g.save(); g.translate(f.x, f.y); g.scale(F.big, F.big); drawBeach(g, f.pose.anim, f.animT, 0, 0, f.dir, {}); g.restore();
  }
  foreWater(g, T);
  if (T >= F.splash) {                                     // the big splash where they went under
    const u = (T - F.splash) / (F.under - F.splash), frame = Math.min(5, Math.floor(u * 6.5));
    for (const [dx, tilt, size] of [[0, 0, 2.3], [-24, -0.55, 1.5], [24, 0.55, 1.5]]) { g.save(); g.translate(HITX + dx, F.water + 2 - Math.sin(u * Math.PI) * 14); g.rotate(-Math.PI / 2 + tilt); splashFrame(g, frame, 0, 0, 1, size); g.restore(); }
    waveFrame(g, Math.floor(T * 14) % 8, HITX - 8, F.water + 56, 120 + u * 40, 1, 0.45); waveFrame(g, Math.floor(T * 14 + 4) % 8, HITX + 8, F.water + 56, 120 + u * 40, -1, 0.45);
    for (let i = 0; i < 40; i++) { const a = -Math.PI * rnd(i), sp = 60 + rnd(i, 2) * 130; X.disc(g, i % 2 ? SEA[2] : '#ffffff', HITX + Math.cos(a) * sp * u, F.water + 30 + Math.sin(a) * sp * u + 120 * u * u, 1 + rnd(i, 3) * 3 * (1 - u)); }
  }
}
