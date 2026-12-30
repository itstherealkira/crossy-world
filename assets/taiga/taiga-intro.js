// Taiga · cinematische intro (alleen de intro; Taiga's eigen map en minigame zijn bewust nog niet speelbaar).
// Eén 2D-canvas (1280×720), alles in code getekend. Eigen elementen: Vael (schaduwgeest), het Zwarte Zegelboek,
// een eigen lachpose en de slotzin "THE NIGHT IS MINE".
import { TaigaSound } from './taiga-audio.js';

const W = 1280, H = 720, BAR = 46;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x) => 1 - Math.pow(1 - x, 3);
const eback = (x) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const mk = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function col(hex, k = 1, r2 = 0) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round((n >> 16) * k + r2)), g = Math.min(255, Math.round(((n >> 8) & 255) * k)), b = Math.min(255, Math.round((n & 255) * k));
  return `rgb(${r},${g},${b})`;
}

// tijdlijn (seconden)
const T = {
  moon: [1.2, 7.4], sky: [1.6, 9], houses: [7.8, 14.5], trees: [9, 15.5], bench: [8.6, 12.5],
  walk: [15.5, 23.6], turn: [23.6, 24.5], sit: [24.5, 26.8],
  attack: 31, slump: [36, 37.6], dissolve: [38.5, 43.5],
  taiga: [46, 54], vael: [50.2, 53.8], laugh: [54.6, 69], fade: [67.6, 73.4], text: [74, 84.5], end: 88,
};
const GROUND = 598, BENCH_X = 640, TX = 880;

export class TaigaIntro {
  constructor(opts = {}) {
    this.opts = opts; this.paused = !!opts.paused; this.reduced = !!opts.reduced;
    this.t = 0; this.done = false; this.sound = null;
    this._build();
  }

  /* ------------------------------------------------------------------ opbouw van de wereld */
  _build() {
    const R = mk(7);
    this.stars = Array.from({ length: 170 }, () => ({ x: R() * W, y: R() * 430, r: 0.4 + R() * 1.3, p: R() * 6.28, s: 0.6 + R() * 1.8 }));
    this.clouds = Array.from({ length: 6 }, (_, i) => ({ x: R() * W, y: 90 + R() * 200, w: 260 + R() * 320, h: 26 + R() * 30, v: 4 + R() * 7, a: 0.1 + R() * 0.12 }));
    const mkHouse = (x, w, h, base, roof, row, win, delay) => ({ x, w, h, base, roof, row, win, delay });
    const wins = (w, h, lit) => {
      const o = []; const cols = Math.max(2, Math.floor(w / 52)), rows = h > 150 ? 2 : 1;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const ww = 22, gap = (w - cols * ww) / (cols + 1);
        o.push({ x: gap + c * (ww + gap), y: 26 + r * 62, w: ww, h: 32, lit: lit.includes(r * cols + c), fl: (r + c) % 3 === 0, d: R() * 1.5 });
      }
      return o;
    };
    this.houses = [
      mkHouse(-30, 170, 150, 512, 58, 0, wins(170, 150, [1]), 0.3), mkHouse(150, 120, 120, 512, 48, 0, wins(120, 120, []), 0.9),
      mkHouse(290, 150, 170, 514, 62, 0, wins(150, 170, [2]), 0.5), mkHouse(790, 140, 140, 514, 52, 0, wins(140, 140, []), 1.1),
      mkHouse(955, 170, 165, 512, 60, 0, wins(170, 165, [0, 2]), 0.2), mkHouse(1150, 160, 130, 512, 50, 0, wins(160, 130, [1]), 0.8),
      mkHouse(-60, 250, 200, 556, 78, 1, wins(250, 200, [1, 4]), 1.4), mkHouse(262, 190, 156, 556, 62, 1, wins(190, 156, [0]), 2.1),
      mkHouse(770, 200, 176, 556, 66, 1, wins(200, 176, [1, 2]), 1.7), mkHouse(1000, 290, 210, 556, 80, 1, wins(290, 210, [2, 5]), 2.4),
    ];
    this.trees = [
      { x: 245, base: 520, h: 150, type: 'pine', d: 0 }, { x: 700, base: 522, h: 170, type: 'pine', d: 0 }, { x: 930, base: 520, h: 140, type: 'pine', d: 0 },
      { x: 120, base: 560, h: 220, type: 'oak', d: 1 }, { x: 520, base: 556, h: 190, type: 'oak', d: 1 }, { x: 1110, base: 556, h: 230, type: 'oak', d: 1 },
      { x: -10, base: 640, h: 380, type: 'oak', d: 2 }, { x: 1238, base: 650, h: 400, type: 'oak', d: 2 },
    ].map((t, i) => {
      const r = mk(40 + i * 13), blobs = [];
      if (t.type === 'oak') { const n = 11 + t.d * 3; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = r(); blobs.push({ x: Math.cos(a) * d * t.h * 0.32, y: -t.h * 0.78 + Math.sin(a) * d * t.h * 0.26, r: t.h * (0.11 + r() * 0.1) }); } }
      return { ...t, blobs, p: r() * 6, tr: t.h * 0.05 };
    });
    this.fire = Array.from({ length: 26 }, () => ({ x: 380 + R() * 560, y: 470 + R() * 110, p: R() * 6.28, s: 0.3 + R() * 0.6 }));
    this.leaves = Array.from({ length: 28 }, () => ({ x: R() * W, y: 300 + R() * 300, v: 20 + R() * 40, p: R() * 6.28, s: 1.5 + R() * 2.5 }));
    // stof van het lichaam
    this.dust = Array.from({ length: 260 }, () => {
      const part = R(); let x, y;
      if (part < 0.18) { const a = R() * 6.28, d = R() * 17; x = BENCH_X + Math.cos(a) * d; y = GROUND - 164 + Math.sin(a) * d; }
      else if (part < 0.7) { x = BENCH_X + (R() - 0.5) * 50; y = GROUND - 150 + R() * 62; }
      else { x = BENCH_X + (R() - 0.5) * 56; y = GROUND - 90 + R() * 80; }
      return { x, y, vx: (R() - 0.3) * 26, vy: -(18 + R() * 52), s: 0.8 + R() * 2.4, d: R() * 1.2 };
    });
    // grain
    const g = document.createElement('canvas'); g.width = g.height = 200; const gc = g.getContext('2d'), id = gc.createImageData(200, 200);
    for (let i = 0; i < id.data.length; i += 4) { const v = R() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 34; }
    gc.putImageData(id, 0, 0); this.grain = g;
    this.body = document.createElement('canvas'); this.body.width = 420; this.body.height = 420;
    this.drips = []; const Rd = mk(91);
    this.lines = ['THE NIGHT', 'IS MINE'];
    this.has = []; // HAHAHA-teksten
    const Rh = mk(5);
    for (let i = 0; i < 24; i++) {
      const a = (-1.2 + (i * 2.399963)) % 6.2832, rad = 190 + Rh() * 150;
      this.has.push({ t: 55.6 + i * 0.52, ox: Math.cos(a) * rad * 1.3, oy: -50 + Math.sin(a) * rad * 0.62 - (i % 3 === 0 ? 70 : 0), rot: (Rh() - 0.5) * 0.7, s: 0.7 + Rh() * 0.8, txt: ['HAHAHA', 'HA HA HA', 'HAHAHAHA', 'HA-HA-HA!'][i % 4], c: i % 3 === 0 ? '#ffffff' : '#e0162b' });
    }
    this.dripSeeds = Array.from({ length: 22 }, () => ({ u: Rd(), len: 40 + Rd() * 170, d: Rd() * 3, w: 4 + Rd() * 5 }));
  }

  /* ------------------------------------------------------------------ controller */
  mount() {
    const o = this.el = document.createElement('div'); o.id = 'taiga-intro'; o.className = 'tg-overlay' + (this.paused ? ' tg-static' : ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Taiga intro');
    const cv = this.cv = document.createElement('canvas'); cv.className = 'tg-canvas'; cv.width = W; cv.height = H; o.appendChild(cv);
    this.ctx = cv.getContext('2d');
    if (!this.paused) {
      const b = this.skip = document.createElement('button'); b.type = 'button'; b.className = 'tg-skip'; b.textContent = 'Intro overslaan';
      b.addEventListener('click', () => this.finish('skipped')); o.appendChild(b);
      const cap = this.cap = document.createElement('div'); cap.className = 'tg-sr'; cap.setAttribute('aria-live', 'polite'); cap.textContent = 'Taiga-intro gestart. Druk op Esc om over te slaan.'; o.appendChild(cap);
    }
    document.body.appendChild(o);
    this.root = document.getElementById('root');
    if (this.root && !this.paused) { this.root.inert = true; this.root.setAttribute('aria-hidden', 'true'); }
    if (!this.paused) { this._key = (e) => { if (e.key === 'Escape') this.finish('skipped'); e.preventDefault(); e.stopPropagation(); }; window.addEventListener('keydown', this._key, true); window.addEventListener('keyup', this._key, true); this.skip.focus({ preventScroll: true }); }
  }
  start() {
    this.mount();
    return new Promise((res) => {
      this._res = res;
      const ctx = this.opts.audioCtx;
      if (ctx) { try { this.sound = new TaigaSound(ctx); this.sound.schedule(); ctx.resume && ctx.resume(); } catch (e) { console.warn('[Taiga] geluid niet beschikbaar', e); this.sound = null; } }
      this.t = 0; this._last = performance.now();
      this._vis = () => { if (document.hidden) { this._hid = true; this.sound && this.sound.ctx.suspend && this.sound.ctx.suspend(); } else { this._hid = false; this._last = performance.now(); this.sound && this.sound.ctx.resume && this.sound.ctx.resume(); } };
      document.addEventListener('visibilitychange', this._vis);
      const loop = (now) => {
        if (this.done) return;
        if (!this._hid) { this.t += Math.min(0.1, (now - this._last) / 1000); }
        this._last = now;
        try { this.render(this.t); } catch (e) { console.warn('[Taiga] render', e); this.finish('error'); return; }
        if (this.t >= T.end) { this.finish('done'); return; }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    });
  }
  seek(t) { this.t = t; this.render(t); }
  finish(reason) {
    if (this.done) return; this.done = true;
    cancelAnimationFrame(this._raf);
    document.removeEventListener('visibilitychange', this._vis);
    window.removeEventListener('keydown', this._key, true); window.removeEventListener('keyup', this._key, true);
    this.sound && this.sound.stop(reason === 'done' ? 0.2 : 0.5);
    const o = this.el; o.classList.add('tg-out');
    setTimeout(() => { o.remove(); if (this.root) { this.root.inert = false; this.root.removeAttribute('aria-hidden'); } this._res && this._res(reason); }, 650);
  }

  /* ------------------------------------------------------------------ camera */
  camera(t) {
    let fx = 640, fy = 360, z = 1.12, rot = 0;
    if (t < 15.5) { fx = 640; fy = lerp(392, 360, eo(seg(t, 1, 10))); z = lerp(1.2, 1.12, eo(seg(t, 1, 15))); }
    else if (t < 31) { const p = seg(t, 15.5, 31); fx = lerp(600, 650, eio(p)); fy = 372; z = lerp(1.12, 1.32, eio(p)); }
    else if (t < 38.5) { const p = eio(seg(t, 31, 36.5)); fx = 640; fy = lerp(380, 470, p); z = lerp(1.32, 1.95, p); rot = Math.sin(t * 26) * 0.003 * seg(t, 31.4, 36); }
    else if (t < 46) { const p = eio(seg(t, 38.5, 46)); fx = 640; fy = lerp(470, 400, p); z = lerp(1.95, 1.3, p); }
    else if (t < 54.6) { const p = eio(seg(t, 46, 54.6)); fx = lerp(700, 800, p); fy = lerp(400, 420, p); z = lerp(1.3, 1.45, p); }
    else { const p = eio(seg(t, 54.6, 69)); fx = lerp(800, TX, Math.min(1, p * 1.6)); fy = lerp(420, 395, p); z = lerp(1.45, 2.4, p); rot = lerp(-0.045, 0.05, p); }
    if (t > 54.6 && t < 69 && !this.reduced) { const k = 1.2 * (0.5 + 0.5 * Math.sin(t * 9)); fx += Math.sin(t * 31) * k; fy += Math.cos(t * 27) * k; }
    return { fx, fy, z, rot };
  }
  _cam(c, f) {
    const x = this.ctx;
    x.translate(W / 2, H / 2); x.rotate(c.rot * f); const z = 1 + (c.z - 1) * f; x.scale(z, z);
    x.translate(-(W / 2 + (c.fx - W / 2) * f), -(H / 2 + (c.fy - H / 2) * f));
  }

  /* ------------------------------------------------------------------ render */
  render(t) {
    const x = this.ctx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const c = this.camera(t);
    // ① hemel + maan (parallax 0.55)
    x.save(); this._cam(c, 0.55); this.sky(t); x.restore();
    // ② wereld
    x.save(); this._cam(c, 1); this.world(t); x.restore();
    // ③ licht, donker, filmlook
    this.post(t, c);
    this.letterbox(t);
    if (t > T.text[0] - 0.5) this.title(t);
  }

  sky(t) {
    const x = this.ctx, sa = eo(seg(t, T.sky[0], T.sky[1]));
    const g = x.createLinearGradient(0, -200, 0, 560); g.addColorStop(0, '#02040c'); g.addColorStop(0.55, '#0a1330'); g.addColorStop(1, '#1b2a52');
    x.globalAlpha = sa; x.fillStyle = g; x.fillRect(-400, -400, W + 800, 1100);
    for (const s of this.stars) { x.globalAlpha = sa * (0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p))); x.fillStyle = '#dfe8ff'; x.fillRect(s.x, s.y, s.r, s.r); }
    x.globalAlpha = 1;
    // maan
    const my = lerp(H + 170, 196, eio(seg(t, T.moon[0], T.moon[1]))) - Math.sin(t * 0.15) * 2, mx = 430, mr = 118;
    x.globalCompositeOperation = 'lighter';
    for (const [r, a] of [[620, 0.10], [380, 0.16], [210, 0.28]]) { const rg = x.createRadialGradient(mx, my, mr * 0.5, mx, my, r); rg.addColorStop(0, `rgba(170,195,255,${a})`); rg.addColorStop(1, 'rgba(120,150,255,0)'); x.fillStyle = rg; x.fillRect(mx - r, my - r, r * 2, r * 2); }
    // lichtbundels
    if (t > 6) { x.globalAlpha = 0.05 * eo(seg(t, 6, 12)); x.fillStyle = '#bcd0ff'; for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.28 + Math.sin(t * 0.2 + i) * 0.03; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.sin(a - 0.05) * 900, my + Math.cos(a - 0.05) * 900); x.lineTo(mx + Math.sin(a + 0.05) * 900, my + Math.cos(a + 0.05) * 900); x.fill(); } x.globalAlpha = 1; }
    x.globalCompositeOperation = 'source-over';
    const mg = x.createRadialGradient(mx - 30, my - 34, 8, mx, my, mr); mg.addColorStop(0, '#fffbea'); mg.addColorStop(0.7, '#e8eeff'); mg.addColorStop(1, '#bfcdf2');
    x.fillStyle = mg; x.beginPath(); x.arc(mx, my, mr, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(120,140,190,.18)'; [[-40, -30, 26], [34, -48, 18], [48, 20, 30], [-22, 44, 20], [-62, 14, 12], [8, 8, 14]].forEach(([dx, dy, r]) => { x.beginPath(); x.arc(mx + dx, my + dy, r, 0, 6.2832); x.fill(); });
    // wolken die langs de maan trekken
    for (const cl of this.clouds) { const cx = ((cl.x + t * cl.v) % (W + 600)) - 300; x.globalAlpha = cl.a * sa; const cg = x.createLinearGradient(0, cl.y - cl.h, 0, cl.y + cl.h); cg.addColorStop(0, 'rgba(60,76,130,0)'); cg.addColorStop(0.5, 'rgba(60,76,130,1)'); cg.addColorStop(1, 'rgba(30,40,80,0)'); x.fillStyle = cg; x.beginPath(); x.ellipse(cx, cl.y, cl.w, cl.h, 0, 0, 6.2832); x.fill(); }
    x.globalAlpha = 1;
  }

  world(t) {
    const x = this.ctx;
    const ha = (d) => eo(seg(t, T.houses[0] + d, T.houses[0] + d + 3.2));
    // achterste rij huizen + bomen
    const back = [...this.houses.filter((h) => h.row === 0).map((h) => ({ z: 0, h })), ...this.trees.filter((q) => q.d === 0).map((q) => ({ z: 0, q }))];
    const fog = (a, y) => { const g = x.createLinearGradient(0, y - 140, 0, y + 40); g.addColorStop(0, 'rgba(70,88,140,0)'); g.addColorStop(1, `rgba(80,100,160,${a})`); x.fillStyle = g; x.fillRect(-200, y - 140, W + 400, 180); };
    const rev = eo(seg(t, T.houses[0], T.houses[0] + 4));
    if (rev > 0) { x.globalAlpha = 1; x.fillStyle = col('#0b1220', 1); x.fillRect(-300, 512, W + 600, 70); }
    for (const b of back) { if (b.h) this.house(b.h, ha(b.h.delay), t, 0.75); else this.tree(b.q, eo(seg(t, T.trees[0] + 0.5, T.trees[0] + 4.5)), t, 0.8); }
    if (rev > 0) fog(0.28 * rev, 540);
    // grond
    const ga = eo(seg(t, 7.4, 12)); x.globalAlpha = ga;
    const gg = x.createLinearGradient(0, 548, 0, 740); gg.addColorStop(0, '#0d1524'); gg.addColorStop(0.4, '#080d17'); gg.addColorStop(1, '#030509');
    x.fillStyle = gg; x.fillRect(-300, 548, W + 600, 260);
    x.fillStyle = 'rgba(100,125,185,.10)'; x.beginPath(); x.moveTo(400, 560); x.lineTo(880, 560); x.lineTo(1180, 740); x.lineTo(60, 740); x.fill(); // pad
    const sh = x.createRadialGradient(470, 640, 10, 470, 640, 420); sh.addColorStop(0, 'rgba(160,190,255,.16)'); sh.addColorStop(1, 'rgba(160,190,255,0)'); x.fillStyle = sh; x.fillRect(-200, 560, 1300, 200);
    x.globalAlpha = 1;
    // middelste rij
    for (const q of this.trees.filter((q) => q.d === 1)) this.tree(q, eo(seg(t, T.trees[0] + 1.2, T.trees[0] + 5.5)), t, 0.55);
    for (const h of this.houses.filter((h) => h.row === 1)) this.house(h, ha(h.delay), t, 1);
    if (rev > 0) fog(0.18 * rev, 590);
    this.lamp(t);
    this.bench(t);
    this.actors(t);
    // vuurvliegjes + bladeren
    x.globalCompositeOperation = 'lighter';
    const fa = eo(seg(t, 12, 17)) * (1 - seg(t, 45, 48) * 0.7);
    for (const f of this.fire) { const px = f.x + Math.sin(t * f.s + f.p) * 26, py = f.y + Math.cos(t * f.s * 1.3 + f.p) * 14, a = fa * (0.35 + 0.65 * Math.sin(t * 2 + f.p) ** 2); const rg = x.createRadialGradient(px, py, 0, px, py, 9); rg.addColorStop(0, `rgba(255,236,150,${a})`); rg.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = rg; x.fillRect(px - 9, py - 9, 18, 18); }
    x.globalCompositeOperation = 'source-over';
    // voorgrond-bomen
    for (const q of this.trees.filter((q) => q.d === 2)) this.tree(q, eo(seg(t, T.trees[0] + 2, T.trees[0] + 6.5)), t, 0.3);
    x.fillStyle = 'rgba(175,195,235,.55)';
    if (t > 12) for (const l of this.leaves) { const px = ((l.x - t * l.v * 1.3) % (W + 80) + W + 80) % (W + 80) - 40, py = l.y + Math.sin(t * 1.5 + l.p) * 30 + ((t * 8) % 60); x.globalAlpha = 0.5 * fa; x.save(); x.translate(px, py); x.rotate(t + l.p); x.fillRect(-l.s, -l.s * 0.5, l.s * 2, l.s); x.restore(); }
    x.globalAlpha = 1;
    this.vael(t); this.hahas(t);
  }

  house(h, a, t, k) {
    if (a <= 0.003) return; const x = this.ctx; x.save(); x.globalAlpha = a;
    const top = h.base - h.h, g = x.createLinearGradient(h.x, 0, h.x + h.w, 0);
    g.addColorStop(0, col('#1d2740', k)); g.addColorStop(0.15, col('#131a2c', k)); g.addColorStop(1, col('#080c16', k));
    x.fillStyle = g; x.fillRect(h.x, top, h.w, h.h);
    x.fillStyle = col('#0a0f1b', k); x.beginPath(); x.moveTo(h.x - 10, top + 2); x.lineTo(h.x + h.w * 0.5, top - h.roof); x.lineTo(h.x + h.w + 10, top + 2); x.fill();
    x.strokeStyle = `rgba(150,176,235,${0.5 * k})`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(h.x - 10, top + 2); x.lineTo(h.x + h.w * 0.5, top - h.roof); x.stroke();
    x.beginPath(); x.moveTo(h.x, top + 2); x.lineTo(h.x, h.base); x.stroke();
    x.fillStyle = col('#0a0f1b', k); x.fillRect(h.x + h.w * 0.72, top - h.roof * 0.7, 14, h.roof * 0.7);
    x.fillStyle = col('#05080f', k); x.fillRect(h.x + h.w * 0.5 - 12, h.base - 44, 24, 44);
    for (const w of h.win) {
      const wx = h.x + w.x, wy = top + w.y; let on = 0;
      if (w.lit) { const p = seg(t, T.houses[0] + h.delay + 2.4 + w.d, T.houses[0] + h.delay + 3.6 + w.d); on = p > 0 ? (p < 0.5 ? (Math.sin(p * 90) > 0 ? 0.5 : 0.1) : 1) : 0; if (w.fl && on === 1) on = 0.82 + 0.18 * Math.sin(t * 11 + w.d * 9) * Math.sin(t * 3.1); }
      x.fillStyle = on ? `rgb(${Math.round(255 * (0.55 + on * 0.45))},${Math.round(190 * (0.45 + on * 0.5))},${Math.round(90 * (0.4 + on * 0.3))})` : col('#0b101c', k * 1.2);
      x.fillRect(wx, wy, w.w, w.h);
      x.strokeStyle = 'rgba(5,7,12,.9)'; x.lineWidth = 2; x.strokeRect(wx, wy, w.w, w.h); x.beginPath(); x.moveTo(wx + w.w / 2, wy); x.lineTo(wx + w.w / 2, wy + w.h); x.moveTo(wx, wy + w.h / 2); x.lineTo(wx + w.w, wy + w.h / 2); x.stroke();
      if (on) { x.globalCompositeOperation = 'lighter'; const r = 70 + h.row * 20, rg = x.createRadialGradient(wx + w.w / 2, wy + w.h / 2, 3, wx + w.w / 2, wy + w.h / 2, r); rg.addColorStop(0, `rgba(255,170,70,${0.34 * on})`); rg.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = rg; x.fillRect(wx - r, wy - r, r * 2 + w.w, r * 2 + w.h);
        if (h.row === 1) { x.fillStyle = `rgba(255,165,70,${0.07 * on})`; x.beginPath(); x.moveTo(wx, wy + w.h); x.lineTo(wx + w.w, wy + w.h); x.lineTo(wx + w.w + 70, h.base + 70); x.lineTo(wx - 40, h.base + 70); x.fill(); }
        x.globalCompositeOperation = 'source-over'; }
    }
    x.restore();
  }

  tree(q, a, t, k) {
    if (a <= 0.003) return; const x = this.ctx; x.save(); x.globalAlpha = a; x.translate(q.x, q.base);
    const sw = Math.sin(t * 0.9 + q.p) * (q.d === 2 ? 1.8 : 1.1) + Math.sin(t * 2.3 + q.p) * 0.5;
    const base = col('#070b14', k * 1.2), rim = col('#33446e', k * 1.5);
    if (q.type === 'pine') {
      const h = q.h; for (const [c, off] of [[rim, -2], [base, 0]]) { x.fillStyle = c; for (let i = 0; i < 5; i++) { const yy = -h * 0.2 - i * h * 0.17, ww = h * (0.34 - i * 0.055); x.beginPath(); x.moveTo(off + sw * (i / 5), yy - h * 0.26); x.lineTo(off - ww + sw * (i / 6), yy); x.lineTo(off + ww + sw * (i / 6), yy); x.fill(); } }
      x.fillRect(-4, -h * 0.2, 8, h * 0.2);
    } else {
      x.fillStyle = base; x.beginPath(); x.moveTo(-q.tr, 0); x.lineTo(-q.tr * 0.5 + sw * 0.4, -q.h * 0.6); x.lineTo(q.tr * 0.5 + sw * 0.4, -q.h * 0.6); x.lineTo(q.tr, 0); x.fill();
      x.strokeStyle = base; x.lineWidth = q.tr * 0.35; x.beginPath(); x.moveTo(0, -q.h * 0.5); x.lineTo(-q.h * 0.22 + sw, -q.h * 0.78); x.moveTo(0, -q.h * 0.5); x.lineTo(q.h * 0.2 + sw, -q.h * 0.76); x.stroke();
      for (const [c, off] of [[rim, -3], [base, 0]]) { x.fillStyle = c; for (const b of q.blobs) { const s = sw * (1 - b.y / (-q.h)) * 0.8; x.beginPath(); x.arc(b.x + off + s + Math.sin(t * 1.4 + b.x) * 1.2, b.y + off, b.r, 0, 6.2832); x.fill(); } }
    }
    x.restore();
  }

  lamp(t) {
    const x = this.ctx, a = eo(seg(t, 10, 13)); if (a <= 0) return;
    let on = 1;
    if (t > T.attack && t < 37.8) { const p = t - T.attack; on = p < 1 ? 1 : (Math.sin(p * 37) * Math.sin(p * 13) > -0.2 ? 0.8 : 0.05); if (t > 36.4) on = 0; }
    else if (t >= 37.8 && t < 46) on = 0;
    else if (t >= 46 && t < 52) on = 0.12 * (Math.sin(t * 17) > 0.7 ? 1 : 0); else if (t >= 52) on = 0;
    const px = 470;
    x.save(); x.globalAlpha = a; x.fillStyle = '#05080f'; x.fillRect(px - 3, 360, 6, 232); x.fillRect(px - 5, 586, 10, 8); x.beginPath(); x.moveTo(px - 12, 360); x.lineTo(px + 12, 360); x.lineTo(px + 7, 346); x.lineTo(px - 7, 346); x.fill();
    x.fillStyle = on ? `rgb(255,${Math.round(200 * on + 40)},${Math.round(120 * on + 20)})` : '#1a1e2a'; x.fillRect(px - 8, 360, 16, 7);
    if (on) { x.globalCompositeOperation = 'lighter'; const rg = x.createRadialGradient(px, 366, 4, px, 366, 230); rg.addColorStop(0, `rgba(255,190,100,${0.5 * on})`); rg.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = rg; x.fillRect(px - 230, 140, 460, 460);
      const cg = x.createLinearGradient(0, 367, 0, 640); cg.addColorStop(0, `rgba(255,185,100,${0.12 * on})`); cg.addColorStop(1, 'rgba(255,185,100,0)'); x.fillStyle = cg; x.beginPath(); x.moveTo(px - 8, 367); x.lineTo(px + 8, 367); x.lineTo(px + 150, 640); x.lineTo(px - 150, 640); x.fill(); }
    x.restore();
  }

  bench(t) {
    const a = eo(seg(t, T.bench[0], T.bench[1])); if (a <= 0) return; const x = this.ctx; x.save(); x.globalAlpha = a;
    const cx = BENCH_X, dark = '#06090f', wood = '#171b27';
    // ‘gedeeltelijk zichtbaar’: de linkerkant ligt in het donker, rechts raakt het maanlicht
    x.fillStyle = dark; for (const lx of [cx - 108, cx + 98]) { x.fillRect(lx, 532, 7, 54); x.fillRect(lx - 6, 580, 19, 6); }
    x.fillStyle = wood; for (let i = 0; i < 3; i++) x.fillRect(cx - 124, 452 + i * 20, 248, 13);       // rugleuning
    x.fillStyle = dark; x.fillRect(cx - 118, 444, 7, 96); x.fillRect(cx + 111, 444, 7, 96);
    x.fillStyle = '#1c2130'; x.fillRect(cx - 128, 538, 256, 9); x.fillStyle = dark; x.fillRect(cx - 128, 547, 256, 4);
    x.strokeStyle = 'rgba(140,170,235,.45)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx - 124, 452); x.lineTo(cx + 124, 452); x.moveTo(cx - 128, 538); x.lineTo(cx + 128, 538); x.stroke();
    const dk = x.createRadialGradient(cx - 90, 520, 10, cx - 90, 520, 170); dk.addColorStop(0, 'rgba(0,0,6,.8)'); dk.addColorStop(1, 'rgba(0,0,6,0)');
    x.fillStyle = dk; x.fillRect(cx - 280, 400, 320, 220);
    x.restore();
  }

  /* ------------------------------------------------------------------ figuren */
  manState(t) {
    // geeft {kind, ...} voor de onbekende man
    if (t < T.walk[0]) return null;
    if (t < T.turn[0]) { const p = seg(t, T.walk[0], T.walk[1]); return { kind: 'walk', x: lerp(-90, BENCH_X, eio(p) * 0.15 + p * 0.85), phase: (t - T.walk[0]) * 4.7 }; }
    if (t < T.turn[1]) return { kind: 'turn', p: seg(t, T.turn[0], T.turn[1]) };
    return { kind: 'sit' };
  }
  actors(t) {
    const x = this.ctx, m = this.manState(t); if (!m) { this.taiga(t); return; }
    const k = 1;
    if (t < T.dissolve[0]) {
      if (m.kind === 'walk') this.side(m.x, m.phase);
      else if (m.kind === 'turn') { if (m.p < 0.5) this.side(BENCH_X, 0, lerp(1, 0.25, eo(m.p * 2))); else this.front({ x: BENCH_X, y: GROUND, sit: 0, sx: lerp(0.25, 1, eo((m.p - 0.5) * 2)), k, ...this.manPose(t) }); }
      else this.front({ x: BENCH_X, y: GROUND, k, ...this.manPose(t) });
    } else if (t < T.dissolve[0] + 8.2) this.dissolve(t);
    this.taiga(t);
  }
  manPose(t) {
    const P = { style: 'man', sit: eio(seg(t, T.sit[0], T.sit[1])), a: { L: [0.1, 0.12], R: [0.1, 0.12] }, mouth: 0, eyes: 0.55, brow: 0, lean: 0, roll: 0, up: 0, sh: 0 };
    if (P.sit > 0.95) { const b = Math.sin(t * 1.8) * 0.6; P.sh = b; P.a = { L: [0.2, 1.25], R: [0.2, 1.25] }; P.a.L[1] = -1.5; P.a.R[1] = 1.5; P.a = { L: [0.12, 0.35], R: [-0.1, -0.05] }; }
    // zittend: handen rusten op de dijen
    if (t > T.sit[1] - 0.6 && t < T.attack) { const p = eo(seg(t, T.sit[0] + 1, T.sit[1] + 1)); P.a = { L: [lerp(0.1, 0.35, p), lerp(0.12, 0.25, p)], R: [lerp(0.1, -0.3, p), lerp(0.12, -0.55, p)] }; P.a.R = [lerp(0.1, 0.4, p), lerp(0.12, 0.25, p)]; }
    if (t >= T.attack - 0.3) {
      const a = t - T.attack, tr = this.reduced ? 0 : 1;
      const p = eo(seg(t, T.attack, T.attack + 0.9)), q = seg(t, 35, 36), sl = eio(seg(t, T.slump[0], T.slump[1]));
      P.mouth = lerp(0, 0.9, p) * (1 - sl * 0.6); P.eyes = lerp(0.55, 1.5, p) * (1 - sl); P.brow = 1;
      P.a = { L: [lerp(0.4, -0.2, p), lerp(0.3, -2.0, p)], R: [lerp(0.4, 0.2, p), lerp(0.25, 2.25, p)] };
      P.a.L = [lerp(0.35, 0.05, p), lerp(0.25, -2.05, p)]; P.a.R = [lerp(0.35, 0.05, p), lerp(0.25, -2.35, p)];
      P.lean = lerp(0, 0.32, p) + Math.sin(a * 24) * 0.012 * p * tr - sl * 0.75 + q * 0.12;
      P.roll = -0.12 * p + sl * 0.6; P.sh = Math.sin(a * 20) * 1.6 * p * tr;
      if (sl > 0) { P.a.L = [lerp(0.05, 0.55, sl), lerp(-2.05, 0.35, sl)]; P.a.R = [lerp(0.05, -0.3, sl), lerp(-2.35, 0.1, sl)]; P.eyes = 0.05; }
      P.slide = sl;
    }
    return P;
  }
  side(px, phase, sx = 1) {
    const x = this.ctx; x.save(); x.translate(px, GROUND); x.scale(sx, 1);
    const legs = [0, Math.PI].map((o) => { const p = phase + o; const th = 0.5 * Math.sin(p), ph = th - 0.25 - 0.75 * Math.max(0, -Math.sin(p + 0.9)); return { th, ph, y: 51 * Math.cos(th) + 48 * Math.cos(ph) }; });
    const hy = -Math.max(legs[0].y, legs[1].y) + Math.abs(Math.sin(phase)) * -2, lean = 0.1, sh = [Math.sin(lean) * 78, hy - Math.cos(lean) * 78];
    const limb = (x0, y0, a1, l1, a2, l2, w, c) => { const kx = x0 + Math.sin(a1) * l1, ky = y0 + Math.cos(a1) * l1, ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2; x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(kx, ky); x.lineTo(ex, ey); x.stroke(); return [ex, ey]; };
    const cs = [col('#0d1018', 1), col('#171b25', 1)];
    const leg = (l, c) => { const [fx, fy] = limb(0, hy, l.th, 51, l.ph, 48, 14, c); x.fillStyle = '#05070b'; x.beginPath(); x.ellipse(fx + 6, fy - 1, 11, 5, 0, 0, 6.2832); x.fill(); };
    const arm = (a, c) => limb(sh[0], sh[1] + 6, a, 30, a + 0.3, 28, 10, c);
    arm(0.45 * Math.sin(phase + Math.PI), cs[0]); leg(legs[1], cs[0]);
    x.fillStyle = cs[1]; x.beginPath(); x.moveTo(sh[0] - 16, sh[1]); x.lineTo(sh[0] + 14, sh[1]); x.lineTo(14, hy + 36); x.lineTo(-16, hy + 38); x.fill();
    x.strokeStyle = 'rgba(150,176,235,.4)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(sh[0] - 16, sh[1]); x.lineTo(-16, hy + 38); x.stroke();
    leg(legs[0], cs[1]); arm(0.45 * Math.sin(phase), cs[1]);
    x.fillStyle = '#c5ac98'; x.beginPath(); x.arc(sh[0] + 3, sh[1] - 22, 15, 0, 6.2832); x.fill(); x.beginPath(); x.moveTo(sh[0] + 17, sh[1] - 22); x.lineTo(sh[0] + 23, sh[1] - 17); x.lineTo(sh[0] + 16, sh[1] - 14); x.fill();
    x.fillStyle = '#0e0d12'; x.beginPath(); x.arc(sh[0] + 1, sh[1] - 26, 15, 3.4, 6.1); x.lineTo(sh[0] + 3, sh[1] - 22); x.fill();
    x.restore();
  }
  front(P) {
    const x = this.ctx, tm = this.t, s = P.s || 1, k = P.k ?? 1, sit = P.sit || 0, tg = P.style === 'taiga';
    const C = tg ? { coat: '#15121e', coat2: '#2a2140', skin: '#e6d6c9', hair: '#09080e', pants: '#0b0a11' } : { coat: '#2f3340', coat2: '#4b5266', skin: '#d4baa4', hair: '#15131a', pants: '#1a1d27' };
    x.save(); x.translate(P.x + (P.shx || 0), P.y); x.scale(s * (P.sx || 1), s); if (P.alpha != null) x.globalAlpha = P.alpha;
    const hipY = lerp(-103, -62, sit) + (P.slide || 0) * 4, kneeY = lerp(-52, -32, sit), kx = lerp(15, 25, sit), fx = lerp(14, 22, sit);
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const sd of [-1, 1]) { x.strokeStyle = col(C.pants, k); x.lineWidth = 15; x.beginPath(); x.moveTo(sd * 8, hipY); x.lineTo(sd * kx, kneeY); x.lineTo(sd * fx, -4); x.stroke(); x.fillStyle = col('#07080c', k); x.beginPath(); x.ellipse(sd * fx, -1, 11, 5, 0, 0, 6.2832); x.fill(); }
    x.save(); x.translate(0, hipY); x.rotate(P.lean || 0); x.translate(0, -hipY + (P.sh || 0));
    const shY = hipY - 78;
    // jas
    const sp = P.spread || 0, wv = Math.sin(tm * 2.4) * 2;
    const cg = x.createLinearGradient(-34, 0, 34, 0); cg.addColorStop(0, col(C.coat2, k * 1.15, tg && P.rim ? 40 * P.rim : 0)); cg.addColorStop(0.35, col(C.coat, k)); cg.addColorStop(1, col(C.coat, k * 0.8));
    x.fillStyle = cg; x.beginPath(); x.moveTo(-27, shY); x.lineTo(27, shY);
    if (tg) { x.lineTo(23, hipY); x.quadraticCurveTo(34 + sp, hipY + 32, 36 + sp, -20 + wv); x.lineTo(-36 - sp, -20 - wv); x.quadraticCurveTo(-34 - sp, hipY + 32, -23, hipY); }
    else { x.lineTo(22, hipY + 6); x.lineTo(24, hipY + 22); x.lineTo(-24, hipY + 22); x.lineTo(-22, hipY + 6); }
    x.fill();
    if (tg) { x.strokeStyle = col('#7a0f1e', k * 1.1); x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, shY + 6); x.lineTo(0, -20); x.stroke(); x.fillStyle = col('#d4a24a', k); for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(0, shY + 22 + i * 18, 1.8, 0, 6.2832); x.fill(); } }
    else { x.strokeStyle = col('#171a22', k); x.lineWidth = 2; x.beginPath(); x.moveTo(0, shY + 8); x.lineTo(0, hipY + 22); x.stroke(); }
    // armen
    const arm = (sd, A) => {
      const sx = sd * 26, sy = shY + 6, e = [sx + sd * Math.sin(A[0]) * 29, sy + Math.cos(A[0]) * 29], h = [e[0] + sd * Math.sin(A[1]) * 27, e[1] + Math.cos(A[1]) * 27];
      x.strokeStyle = col(C.coat, k * 1.05); x.lineWidth = 12; x.beginPath(); x.moveTo(sx, sy); x.lineTo(e[0], e[1]); x.lineTo(h[0], h[1]); x.stroke();
      x.fillStyle = tg ? col('#0a0910', k) : col(C.skin, k); x.beginPath(); x.arc(h[0], h[1], 5.6, 0, 6.2832); x.fill(); return h;
    };
    const hl = arm(-1, P.a.L), hr = arm(1, P.a.R);
    if (P.book) this.book(hr, P.bookRot || 0, P.bookGlow || 0, k, tm);
    // sjaal + kraag (Taiga)
    if (tg) {
      x.fillStyle = col('#0b0912', k); x.beginPath(); x.moveTo(-18, shY - 14); x.lineTo(-8, shY + 4); x.lineTo(-27, shY + 2); x.fill(); x.beginPath(); x.moveTo(18, shY - 14); x.lineTo(8, shY + 4); x.lineTo(27, shY + 2); x.fill();
      x.strokeStyle = col('#c4101e', k * 1.2); x.lineWidth = 9; x.beginPath(); x.moveTo(-14, shY - 3); x.quadraticCurveTo(0, shY + 6, 14, shY - 3); x.stroke();
      x.lineWidth = 8; x.beginPath(); x.moveTo(10, shY + 2); x.bezierCurveTo(16 + Math.sin(tm * 2) * 4, shY + 24, 8 + Math.sin(tm * 2.4) * 9 + sp * 0.4, shY + 44, 14 + Math.sin(tm * 2.1) * 12 + sp * 0.5, shY + 66); x.stroke();
    }
    // nek + hoofd
    x.strokeStyle = col(C.skin, k * 0.8); x.lineWidth = 9; x.beginPath(); x.moveTo(0, shY + 2); x.lineTo(0, shY - 10); x.stroke();
    x.save(); x.translate(0, shY - 24); x.rotate(P.roll || 0); this.head(P, C, k, tg); x.restore();
    x.restore(); x.restore();
  }
  head(P, C, k, tg) {
    const x = this.ctx, up = P.up || 0, ey = P.eyes ?? 0.6, m = P.mouth || 0;
    x.fillStyle = col(C.skin, k * 0.62); x.beginPath(); x.ellipse(-14.5, 1, 3, 5, 0, 0, 6.2832); x.ellipse(14.5, 1, 3, 5, 0, 0, 6.2832); x.fill();
    const fg = x.createLinearGradient(-15, -10, 15, 14); fg.addColorStop(0, col(C.skin, k * 1.05, tg ? 0 : 0)); fg.addColorStop(1, col(C.skin, k * 0.72));
    x.fillStyle = fg; x.beginPath(); x.moveTo(-14.5, -6); x.quadraticCurveTo(-14.5, 15, -6, 17); x.quadraticCurveTo(0, 19.5, 6, 17); x.quadraticCurveTo(14.5, 15, 14.5, -6); x.quadraticCurveTo(14, -19, 0, -19); x.quadraticCurveTo(-14, -19, -14.5, -6); x.fill();
    // haar
    x.fillStyle = col(C.hair, Math.max(k, 0.5));
    if (tg) { x.beginPath(); x.moveTo(-17, -4); x.quadraticCurveTo(-19, -24, 0, -24); x.quadraticCurveTo(19, -24, 17, -4); x.lineTo(15, -9); x.lineTo(11, -14); x.lineTo(7, -8); x.lineTo(2, -15); x.lineTo(-3, -7); x.lineTo(-8, -14); x.lineTo(-12, -8); x.lineTo(-15, -12); x.closePath(); x.fill();
      for (const [a, b, c2, d2] of [[-15, -10, -21, 2], [15, -10, 21, 4], [-6, -22, -12, -30], [6, -22, 13, -29]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d2); x.lineTo(a + (c2 > a ? 5 : -5), b + 5); x.fill(); } }
    else { x.beginPath(); x.moveTo(-15, -6); x.quadraticCurveTo(-16, -22, 0, -22); x.quadraticCurveTo(16, -22, 15, -6); x.quadraticCurveTo(10, -14, 0, -13); x.quadraticCurveTo(-10, -14, -15, -6); x.fill(); }
    // gezicht
    const ye = -3 - up * 3, op = 0.45 + 0.55 * Math.min(1.6, ey);
    for (const sd of [-1, 1]) {
      x.fillStyle = col('#f3efe8', Math.min(1.2, k * 1.1)); x.beginPath(); x.ellipse(sd * 6.4, ye, 3.9, 2.9 * op, 0, 0, 6.2832); x.fill();
      if (ey > 0.08) { x.fillStyle = tg ? '#d3162b' : col('#1b1511', k); x.beginPath(); x.arc(sd * 6.4 + (P.look || 0), ye, tg ? 2.3 : 1.6 + (ey > 1 ? -0.3 : 0), 0, 6.2832); x.fill(); if (tg) { x.globalCompositeOperation = 'lighter'; const rg = x.createRadialGradient(sd * 6.4, ye, 0, sd * 6.4, ye, 8); rg.addColorStop(0, `rgba(255,40,50,${0.45 * Math.max(k, 0.3)})`); rg.addColorStop(1, 'rgba(255,40,50,0)'); x.fillStyle = rg; x.fillRect(sd * 6.4 - 8, ye - 8, 16, 16); x.globalCompositeOperation = 'source-over'; } }
      else { x.strokeStyle = '#1b1511'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(sd * 3, ye); x.lineTo(sd * 10, ye); x.stroke(); }
      const br = P.brow || 0; x.strokeStyle = col(C.hair, Math.max(k, 0.6)); x.lineWidth = 1.9; x.beginPath();
      if (tg) { x.moveTo(sd * 2.2, ye - 5 + 2.2 * Math.abs(br + 0.8)); x.lineTo(sd * 10.8, ye - 8.4 - br); } else { x.moveTo(sd * 2.6, ye - 6.5 - br * 2); x.lineTo(sd * 10.4, ye - 5 + br * 1.6); }
      x.stroke();
    }
    x.strokeStyle = col(C.skin, k * 0.55); x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, ye + 3); x.lineTo(-1.6, ye + 10); x.lineTo(1.2, ye + 10.6); x.stroke();
    const my = 9 - up * 2.5;
    if (m < 0.06) { x.strokeStyle = col('#5a2a2a', k); x.lineWidth = 1.7; x.beginPath(); if (tg) { x.moveTo(-5.5, my); x.quadraticCurveTo(0, my + 3.4, 5.5, my - 0.8); } else { x.moveTo(-4, my); x.lineTo(4, my); } x.stroke(); }
    else { const w = 4.5 + m * 6.2, hh = 1.4 + m * 9.5; x.fillStyle = col('#2a0509', Math.max(k, 0.5)); x.beginPath(); x.ellipse(0, my + hh * 0.35, w, hh, 0, 0, 6.2832); x.fill();
      if (tg || m > 0.5) { x.fillStyle = col('#f4eee6', k * 1.1); x.beginPath(); x.ellipse(0, my - hh * 0.35, w * 0.86, Math.min(hh * 0.4, 3.6), 0, 0, Math.PI); x.fill(); } }
  }
  book(h, rot, glow, k, tm) {
    const x = this.ctx; x.save(); x.translate(h[0], h[1]); x.rotate(rot);
    x.fillStyle = col('#0a090d', Math.max(k, 0.55)); x.fillRect(-12, -33, 24, 36); x.fillStyle = col('#16121c', Math.max(k, 0.55)); x.fillRect(-12, -33, 4, 36);
    x.strokeStyle = col('#d4a24a', Math.max(k, 0.55)); x.lineWidth = 1.1; x.strokeRect(-9, -30, 19, 30);
    x.strokeStyle = `rgba(255,50,70,${0.75 + 0.25 * Math.sin(tm * 3)})`; x.lineWidth = 1.5; x.beginPath(); x.arc(1, -15, 5.5, 0.9, 5.4); x.moveTo(1, -23); x.lineTo(1, -7); x.stroke();
    if (glow > 0) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(1, -15, 0, 1, -15, 46); g.addColorStop(0, `rgba(255,40,60,${0.5 * glow})`); g.addColorStop(1, 'rgba(255,40,60,0)'); x.fillStyle = g; x.fillRect(-46, -62, 94, 94); }
    x.restore();
  }

  dissolve(t) {
    const x = this.ctx, b = this.body, bc = b.getContext('2d'), q = t - T.dissolve[0], ox = BENCH_X - 210, oy = GROUND - 340;
    const speed = 74, edge = 400 - q * speed;                       // y (in lichaam-canvas) waar het lichaam wegvalt, van onder naar boven
    if (edge > -140) {
      const save = this.ctx; this.ctx = bc; bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, 420, 420); bc.translate(-ox, -oy);
      this.front({ x: BENCH_X, y: GROUND, k: 1, ...this.manPose(T.slump[1] + 0.5) });
      bc.setTransform(1, 0, 0, 1, 0, 0); bc.globalCompositeOperation = 'destination-out';
      const gr = bc.createLinearGradient(0, edge, 0, edge + 70); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      bc.fillStyle = gr; bc.fillRect(0, edge, 420, 520); bc.globalCompositeOperation = 'source-over';
      this.ctx = save; x.drawImage(b, ox, oy);
    }
    x.save(); x.globalCompositeOperation = 'lighter';
    const wipeY = oy + edge;
    for (const d of this.dust) {
      const age = (d.y - wipeY) / speed - d.d * 0.15; if (age < 0 || age > 3.4) continue;
      const px = d.x + d.vx * age + Math.sin(age * 3 + d.d * 9) * 9, py = d.y + d.vy * age, a = Math.min(1, age * 3) * Math.max(0, 1 - age / 3.4) * 0.9;
      x.fillStyle = `rgba(${215 + (d.d * 30) | 0},${200 - (d.d * 60) | 0},${235 - (d.d * 50) | 0},${a})`; x.fillRect(px, py, d.s, d.s);
    }
    x.restore();
  }

  taiga(t) {
    if (t < T.taiga[0] - 1) return; const x = this.ctx;
    const e = seg(t, T.taiga[0], T.taiga[1]), la = eio(seg(t, T.laugh[0], T.laugh[0] + 2.4));
    // schaduwpoel
    const pool = eo(seg(t, T.taiga[0] - 0.8, T.taiga[0] + 4)); x.save(); x.globalAlpha = pool * (1 - la * 0.5);
    const pg = x.createRadialGradient(TX, GROUND, 4, TX, GROUND, 230); pg.addColorStop(0, 'rgba(0,0,0,.95)'); pg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = pg; x.beginPath(); x.ellipse(TX, GROUND + 4, 250, 38, 0, 0, 6.2832); x.fill(); x.restore();
    // schaduwranken die omhoog kruipen
    if (e < 0.9) { x.save(); x.globalAlpha = 0.5 * (1 - e); x.fillStyle = '#000'; for (let i = 0; i < 7; i++) { const h = 40 + 140 * eo(seg(t, T.taiga[0] + i * 0.15, T.taiga[0] + 3)), bx = TX - 70 + i * 24; x.beginPath(); x.moveTo(bx - 7, GROUND); x.quadraticCurveTo(bx + Math.sin(t * 2 + i) * 14, GROUND - h * 0.6, bx + Math.sin(t * 3 + i) * 5, GROUND - h); x.quadraticCurveTo(bx + 5, GROUND - h * 0.5, bx + 7, GROUND); x.fill(); } x.restore(); }
    // rode ogen: eerst alleen die
    const eyeA = eo(seg(t, T.taiga[0] + 2.0, T.taiga[0] + 3.2)) * (1 - (t > 46.6 + 7 ? 0 : 0));
    const lit = 0.06 + 0.9 * eio(seg(t, T.taiga[0] + 2.6, T.taiga[1] + 0.5));
    const walk = eo(seg(t, T.taiga[0] + 1, T.taiga[1] - 1));
    const P = { style: 'taiga', x: lerp(TX + 40, TX, walk), y: GROUND, s: 1.12, k: lit, alpha: eo(seg(t, T.taiga[0] + 1.6, T.taiga[0] + 4.2)), rim: lit,
      a: { L: [lerp(0.12, 0.2, la), 0.05], R: [0.28, -1.95] }, mouth: 0, eyes: 1.05, brow: -0.2, spread: 0, up: 0, roll: 0, lean: 0, sh: Math.sin(t * 1.6) * 0.7, book: true, bookRot: -0.12, bookGlow: eo(seg(t, 50.8, 53.5)) * (1 - la * 0.3) };
    if (la > 0) {
      const ha = Math.sin(t * 28) * 0.5 + 0.5, jolt = this.reduced ? 0 : Math.max(0, Math.sin(t * 14.5)) ** 3;
      P.a = { L: [lerp(0.2, 2.25, la), lerp(0.05, 2.75, la)], R: [lerp(0.28, 2.0, la), lerp(-1.95, 2.55, la)] };
      P.mouth = la * (0.8 + 0.2 * ha); P.eyes = lerp(1.05, 1.5, la); P.brow = lerp(-0.2, -1, la); P.up = la; P.roll = lerp(0, -0.16, la) + Math.sin(t * 6) * 0.03 * la; P.lean = lerp(0, -0.12, la) + jolt * 0.02;
      P.spread = 26 * la + jolt * 4; P.sh = -2 * la * jolt - 1.5 * la; P.bookRot = lerp(-0.12, 0.35, la); P.bookGlow = 1; P.k = lerp(lit, 1.12, la); P.rim = 1 + la; P.s = 1.12 + la * 0.04;
    }
    if (eyeA > 0 && lit < 0.25) { x.save(); x.globalCompositeOperation = 'lighter'; const by = GROUND - 205 * 1.12 - 6; for (const sd of [-1, 1]) { const g = x.createRadialGradient(TX + sd * 7, by, 0, TX + sd * 7, by, 16); g.addColorStop(0, `rgba(255,30,45,${0.9 * eyeA})`); g.addColorStop(1, 'rgba(255,30,45,0)'); x.fillStyle = g; x.fillRect(TX + sd * 7 - 16, by - 16, 32, 32); } x.restore(); }
    this.front(P);
    // maanlicht-schijnsel op Taiga + rode gloed tijdens de lach
    if (la > 0) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(TX, GROUND - 160, 20, TX, GROUND - 160, 300); g.addColorStop(0, `rgba(210,20,40,${0.3 * la})`); g.addColorStop(1, 'rgba(210,20,40,0)'); x.fillStyle = g; x.fillRect(TX - 300, GROUND - 460, 600, 600); x.restore(); }
  }

  vael(t) {
    if (t < T.vael[0] || t > T.vael[1]) return; const x = this.ctx, p = seg(t, T.vael[0], T.vael[1]), e = eio(p);
    const vx = lerp(-200, 1480, e), vy = 270 - Math.sin(p * Math.PI) * 60 + Math.sin(p * 22) * 8 + (1 - Math.abs(p - 0.55) * 2) * 70, fl = Math.sin(t * 9.5);
    x.save(); x.translate(vx, vy); x.scale(1.15, 1.15);
    // sleep
    x.globalAlpha = 0.5; for (let i = 1; i < 9; i++) { x.fillStyle = `rgba(4,3,10,${0.5 - i * 0.05})`; x.beginPath(); x.ellipse(-i * 26, i * 3 + Math.sin(i + t * 6) * 6, 40 - i * 3, 13 - i, 0, 0, 6.2832); x.fill(); } x.globalAlpha = 1;
    const dk = '#04030a', rim = 'rgba(205,215,255,.55)';
    // vleugels
    for (const sd of [-1, 1]) {
      x.save(); x.scale(1, 1); x.fillStyle = dk; x.strokeStyle = rim; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(0, -10); x.quadraticCurveTo(-40 * sd + 10, -90 - fl * 36, -150 * sd, -60 - fl * 80 * 0.7); for (let i = 0; i < 5; i++) { const q = i / 5; x.quadraticCurveTo((-140 + q * 120) * sd, -20 - fl * 36 * (1 - q) + 10, (-150 + (q + 0.2) * 130) * sd, 8 + i * 8 - fl * 20 * (1 - q)); } x.quadraticCurveTo(-30 * sd, 10, 0, 6); x.fill(); x.stroke(); x.restore();
    }
    // lichaam + mantel
    x.fillStyle = dk; x.beginPath(); x.moveTo(-18, -58); x.quadraticCurveTo(-34, 0, -26, 70 + fl * 6); x.lineTo(-12, 52); x.lineTo(-4, 84); x.lineTo(6, 54); x.lineTo(16, 90); x.lineTo(22, 52); x.quadraticCurveTo(34, 0, 18, -58); x.fill();
    x.strokeStyle = dk; x.lineWidth = 7; x.lineCap = 'round'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * 16, -44); x.quadraticCurveTo(sd * 46, -20, sd * 56, 12 + fl * 6); x.stroke(); for (let f = -1; f <= 1; f++) { x.lineWidth = 2.5; x.beginPath(); x.moveTo(sd * 56, 12 + fl * 6); x.lineTo(sd * (66 + f * 4), 30 + f * 8 + fl * 6); x.stroke(); } x.lineWidth = 7; }
    // hoofd + hoorns + grijns
    x.fillStyle = dk; x.beginPath(); x.ellipse(0, -76, 21, 25, 0, 0, 6.2832); x.fill();
    for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * 10, -94); x.quadraticCurveTo(sd * 30, -118, sd * 22, -142); x.quadraticCurveTo(sd * 22, -112, sd * 4, -98); x.fill(); }
    x.strokeStyle = rim; x.lineWidth = 1.3; x.beginPath(); x.ellipse(0, -76, 21, 25, 0, Math.PI * 1.05, Math.PI * 1.7); x.stroke();
    x.globalCompositeOperation = 'lighter'; for (const sd of [-1, 1]) { const g = x.createRadialGradient(sd * 8, -80, 0, sd * 8, -80, 22); g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = g; x.fillRect(sd * 8 - 22, -102, 44, 44); }
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#f2ead8'; x.beginPath(); x.moveTo(-14, -64); for (let i = 0; i < 8; i++) x.lineTo(-14 + i * 4 + 2, -64 + (i % 2 ? 7 : -2)); x.lineTo(14, -64); x.lineTo(12, -62); x.lineTo(-12, -62); x.fill();
    x.restore();
  }

  hahas(t) {
    if (t < 55.4 || t > 69.5) return; const x = this.ctx, hx = TX, hy = GROUND - 235;
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const h of this.has) {
      const age = t - h.t; if (age < 0 || age > 3) continue;
      const p = eback(clamp(age / 0.28)), fade = 1 - seg(age, 1.9, 3), shake = this.reduced ? 0 : 1;
      const jx = Math.sin(t * 61 + h.rot * 90) * 2.2 * shake, jy = Math.cos(t * 53 + h.ox) * 2.2 * shake;
      x.save(); x.translate(hx + h.ox + jx, hy + h.oy + jy - age * 6); x.rotate(h.rot + Math.sin(t * 17 + h.ox) * 0.03 * shake); const sc = p * h.s * (1 + Math.sin(age * 20) * 0.02 * (1 - clamp(age)));
      x.scale(sc, sc * 1.05); x.globalAlpha = fade;
      x.font = '900 62px Impact, Haettenschweiler, "Arial Black", "DM Sans", sans-serif'; x.lineWidth = 11; x.strokeStyle = '#0a0004'; x.strokeText(h.txt, 3, 4); x.strokeText(h.txt, 0, 0);
      x.shadowColor = h.c === '#ffffff' ? 'rgba(255,255,255,.7)' : 'rgba(255,20,40,.9)'; x.shadowBlur = 22; x.fillStyle = h.c; x.fillText(h.txt, 0, 0); x.shadowBlur = 0;
      x.fillStyle = 'rgba(255,255,255,.28)'; x.save(); x.beginPath(); x.rect(-200, -34, 400, 20); x.clip(); x.fillText(h.txt, 0, 0); x.restore();
      x.restore();
    }
    x.restore();
  }

  /* ------------------------------------------------------------------ licht en filmlook */
  post(t, c) {
    const x = this.ctx;
    // koel maanlicht over alles (zacht) + warme lampgloed wordt al in de wereld gedaan
    // hartslag-flitsen tijdens de aanval
    if (t > 31.4 && t < 36.6 && !this.reduced) {
      const bs = [31.45, 32.35, 33.1, 33.7, 34.2, 34.62, 35.0, 35.35]; let a = 0;
      for (const b of bs) { for (const d of [0, 0.17]) { const q = t - b - d; if (q > 0 && q < 0.4) a = Math.max(a, (1 - q / 0.4) * (d ? 0.14 : 0.24)); } }
      if (a > 0) { x.fillStyle = `rgba(190,10,30,${a})`; x.fillRect(0, 0, W, H); }
    }
    if (t > 31 && t < 37.5) { const a = eio(seg(t, 31, 36)) * 0.55 * (1 - seg(t, 36.8, 37.5)); const g = x.createRadialGradient(W / 2, H / 2 + 40, 160, W / 2, H / 2 + 40, 700); g.addColorStop(0, 'rgba(90,0,10,0)'); g.addColorStop(1, `rgba(90,0,10,${a})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    // stilte na de dood: iets ontkleurd
    if (t > 37 && t < 46) { x.fillStyle = `rgba(10,16,34,${0.18 * Math.min(seg(t, 37, 39), 1 - seg(t, 44, 46))})`; x.fillRect(0, 0, W, H); }
    // lach: rode tint + pulsen
    if (t > T.laugh[0] && t < 69) { const a = eio(seg(t, T.laugh[0], T.laugh[0] + 2.5)); const pu = this.reduced ? 0 : Math.max(0, Math.sin(t * 14.5)) ** 4 * 0.1; x.fillStyle = `rgba(120,0,16,${0.22 * a + pu * a})`; x.fillRect(0, 0, W, H); }
    // donker wordt het beeld
    const dk = eio(seg(t, T.fade[0], T.fade[1]));
    if (dk > 0) { x.fillStyle = `rgba(0,0,0,${0.985 * dk})`; x.fillRect(0, 0, W, H);
      // alleen twee rode ogen blijven nog even over
      const ge = (1 - seg(t, 70.4, 73.6)) * seg(t, 68.2, 69.6);
      if (ge > 0) { x.save(); this._cam(c, 1); x.globalCompositeOperation = 'lighter'; const by = GROUND - 205 * 1.16 - 6; for (const sd of [-1, 1]) { const g = x.createRadialGradient(TX + sd * 7, by, 0, TX + sd * 7, by, 22); g.addColorStop(0, `rgba(255,30,45,${0.95 * ge})`); g.addColorStop(1, 'rgba(255,30,45,0)'); x.fillStyle = g; x.fillRect(TX + sd * 7 - 22, by - 22, 44, 44); } x.restore(); }
    }
    // vignet
    const vg = x.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.98); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.72)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    // fade-in van zwart aan het begin en fade-out aan het einde
    const fo = seg(t, T.end - 3.4, T.end - 0.3); if (fo > 0) { x.fillStyle = `rgba(0,0,0,${fo})`; x.fillRect(0, 0, W, H); }
    // filmkorrel
    x.globalAlpha = 0.5; const ox = (Math.random() * 200) | 0, oy = (Math.random() * 200) | 0; x.fillStyle = x.createPattern(this.grain, 'repeat'); x.save(); x.translate(-ox, -oy); x.fillRect(0, 0, W + 200, H + 200); x.restore(); x.globalAlpha = 1;
  }
  letterbox(t) {
    const x = this.ctx, a = eio(seg(t, 0.2, 2.4)), b = BAR * a * (1 + 0.35 * eio(seg(t, 54.6, 57)) * 0), l = t > T.laugh[0] ? 1.4 * eio(seg(t, T.laugh[0], T.laugh[0] + 3)) : 0;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, b + 18 * l); x.fillRect(0, H - b - 18 * l, W, b + 18 * l);
  }

  /* ------------------------------------------------------------------ titel: THE NIGHT IS MINE */
  title(t) {
    const x = this.ctx, t0 = T.text[0], q = t - t0; if (q < -0.5) return;
    // aanloop: dreigende rode lijn
    if (q < 0) { x.save(); x.globalAlpha = eo(seg(q, -0.5, 0)); x.fillStyle = '#b00018'; x.fillRect(W / 2 - 3, H / 2 - 150, 6, 300); x.restore(); return; }
    x.save(); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    const fs = 168, gap = 8, font = `900 ${fs}px Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif`; x.font = font;
    const fade = 1 - seg(t, 84, T.end - 0.5);
    // bloed-ader op de achtergrond
    const slam = Math.max(0, 1 - q / 0.5), shake = this.reduced ? 0 : slam * 8;
    x.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const glow = 20 + 12 * Math.sin(q * 2.3);
    let ci = 0, ly = H / 2 - 18;
    const lay = this.lines.map((s) => { const ws = [...s].map((ch) => x.measureText(ch).width + gap), tot = ws.reduce((a, b) => a + b, 0) - gap; return { s, ws, tot }; });
    const letters = [];
    lay.forEach((L, li) => { let px = (W - L.tot) / 2; [...L.s].forEach((ch, i) => { if (ch !== ' ') letters.push({ ch, x: px, y: ly + li * (fs * 0.92), w: L.ws[i] - gap, n: ci }); px += L.ws[i]; ci++; }); });
    const nL = letters.length;
    // achtergrondgloed
    x.globalCompositeOperation = 'lighter'; const bg = x.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 560); bg.addColorStop(0, `rgba(160,0,20,${0.3 * eo(seg(q, 0, 2)) * fade})`); bg.addColorStop(1, 'rgba(160,0,20,0)'); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    // druipsel eerst (achter de letters)
    for (let i = 0; i < this.dripSeeds.length; i++) {
      const d = this.dripSeeds[i], L = letters[Math.floor(d.u * nL) % nL], start = 1.3 + L.n * 0.14 + d.d, age = q - start; if (age <= 0) continue;
      const len = d.len * (1 - Math.exp(-age * 0.55)), px = L.x + L.w * (0.2 + (i * 0.37 % 0.6)), py = L.y - fs * 0.12;
      const g = x.createLinearGradient(0, py, 0, py + len); g.addColorStop(0, '#c0001a'); g.addColorStop(1, '#6a0010');
      x.globalAlpha = fade; x.fillStyle = g; x.beginPath(); x.moveTo(px - d.w / 2, py); x.lineTo(px - d.w * 0.28, py + len); x.arc(px, py + len, d.w * 0.34 + 1.5, Math.PI, 0, true); x.lineTo(px + d.w / 2, py); x.fill();
      x.fillStyle = 'rgba(255,120,130,.35)'; x.fillRect(px - d.w * 0.28, py + 4, 1.6, Math.max(0, len - 10));
    }
    for (const L of letters) {
      const a = seg(q, 0.6 + L.n * 0.14, 1.4 + L.n * 0.14); if (a <= 0) continue; const e = eo(a);
      x.save(); x.globalAlpha = e * fade; x.translate(L.x + L.w / 2, L.y - fs * 0.34); const sc = lerp(1.35, 1, eo(a)); x.scale(sc, sc); x.translate(-L.w / 2, fs * 0.34);
      try { x.filter = `blur(${((1 - e) * 10).toFixed(1)}px)`; } catch (e2) { }
      x.lineWidth = 14; x.strokeStyle = '#120003'; x.strokeText(L.ch, 0, 0);
      x.shadowColor = 'rgba(255,0,30,.85)'; x.shadowBlur = glow;
      const g = x.createLinearGradient(0, -fs * 0.8, 0, 0); g.addColorStop(0, '#ff4a4a'); g.addColorStop(0.45, '#c8001c'); g.addColorStop(1, '#5c000b'); x.fillStyle = g; x.fillText(L.ch, 0, 0); x.shadowBlur = 0;
      x.lineWidth = 2; x.strokeStyle = 'rgba(255,170,170,.5)'; x.strokeText(L.ch, -1.5, -1.5);
      x.save(); x.beginPath(); x.rect(-4, -fs * 0.8, L.w + 8, fs * 0.22); x.clip(); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillText(L.ch, 0, 0); x.restore();
      x.restore();
    }
    // bloedspatten
    if (q < 1.6) { const k = eo(seg(q, 0, 0.35)) * (1 - seg(q, 0.5, 1.6)); x.fillStyle = `rgba(150,0,20,${0.7 * k})`; const R = mk(3); for (let i = 0; i < 36; i++) { const a = R() * 6.28, r = 120 + R() * 420 * eo(seg(q, 0, 0.4)); x.beginPath(); x.arc(W / 2 + Math.cos(a) * r * 1.5, H / 2 + Math.sin(a) * r * 0.6, 1.5 + R() * 5, 0, 6.2832); x.fill(); } }
    x.restore();
  }
}
