// VAA: elf J-aanvallen. Grond: J J J J J = stoot, kap, knie, opstoot, bijltrap. Rennen + J = sneeuwstap. S + J = veegtrap.
// Vijand ver weg = vriespunt-straal. Lucht: J, J = sneeuwkruis, sterrentol. Lucht + S + J = komeetstamp.
// Sprites: vaa-frames.png (cel 200x205, voeten op 100,185, 1 sheetpixel = 1 schermpixel). VFX: vaafx-*.png.
import { STEP } from './taiga-fighter-config.js';

const mv = (anim, dmg, kb, ang, lift, x, y, w, h, t, extra = {}) => ({ anim, dmg, kb, ang, lift, hit: { x, y, w, h }, t, chainWindow: 0.55, lunge: 40, sfx: 'punch', slide: true, fxp: 0, ...extra });
export const VAA_MOVES = {
  v_jab: mv('v_jab', 3, 10, 6, 0, 2, -31, 27, 13, [0.07, 0.08, 0.12]),
  v_chop: mv('v_chop', 4, 14, 8, 0, 2, -33, 27, 21, [0.09, 0.09, 0.14], { sfx: 'punchHeavy' }),
  v_knee: mv('v_knee', 4, 16, 78, 80, -2, -38, 22, 32, [0.09, 0.09, 0.15], { sfx: 'kick' }),
  v_upper: mv('v_upper', 5, 45, 82, 165, -2, -52, 22, 36, [0.1, 0.1, 0.17], { sfx: 'punchHeavy', lunge: 34 }),
  v_axe: mv('v_axe', 8, 200, 48, 220, 0, -40, 29, 40, [0.15, 0.1, 0.24], { sfx: 'kickHeavy', lunge: 52, fxp: 3 }),
  v_dash: mv('v_dash', 6, 90, 14, 70, 4, -30, 29, 15, [0.12, 0.1, 0.2], { sfx: 'punchHeavy', lunge: 82 }),
  v_sweep: mv('v_sweep', 4, 30, 72, 125, 2, -12, 28, 12, [0.1, 0.1, 0.2], { sfx: 'kick', lunge: 30 }),
  v_beam: mv('v_beam', 5, 50, 10, 40, 14, -30, 96, 10, [0.2, 0.07, 0.26], { slide: false, lunge: 0, sfx: 'punchHeavy' }),
  v_air1: mv('v_air1', 5, 40, 32, 110, 0, -28, 30, 24, [0.08, 0.12, 0.14], { slide: false, lunge: 0, sfx: 'kick' }),
  v_air2: mv('v_air2', 6, 90, 46, 140, -20, -44, 45, 42, [0.1, 0.16, 0.16], { slide: false, lunge: 0, sfx: 'kickHeavy', fxp: 1 }),
  v_dive: mv('v_dive', 7, 120, 42, 160, -4, -20, 24, 24, [0.12, 0.26, 0.18], { slide: false, lunge: 0, sfx: 'kickHeavy', fxp: 2, dive: true }),
};
const CHAIN = ['v_jab', 'v_chop', 'v_knee', 'v_upper', 'v_axe'];

export const vaaMethods = {
  vaaActions(f) {
    const I = f.in, a = f.act;
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    let id;
    if (!f.grounded) {
      if (I.down) id = 'v_dive';
      else { id = f.vAir === 'v_air1' && this.time - (f.vLast ?? -9) < 0.8 ? 'v_air2' : 'v_air1'; f.vAir = id; }
      f.vStep = null;
    } else {
      const going = f.vStep != null && this.time - (f.vLast ?? -9) < 0.9;
      if (I.down) { id = 'v_sweep'; f.vStep = null; }
      else if (going) { f.vStep = (f.vStep + 1) % CHAIN.length; id = CHAIN[f.vStep]; }
      else if (!a && Math.abs(f.vx) > 78) { id = 'v_dash'; f.vStep = null; }
      else {
        const e = this.nearestEnemy(f, 130), gap = e ? (e.x - f.x) * f.dir : 0;
        if (e && gap > 55 && Math.abs(e.y - f.y) < 20) { id = 'v_beam'; f.vStep = null; } else { id = 'v_jab'; f.vStep = 0; }
      }
    }
    f.vLast = this.time;
    this.startMove(f, id);
    if (id === 'v_dash') for (let i = 0; i < 3; i++) this.fx.ghost('vaa', 'run', i * 0.09, f.x - f.dir * i * 9, f.y, f.dir, '#1f8f74', 0.22 + i * 0.03, 0.45 - i * 0.1);
  },
  /** komeetstamp: even hangen, dan schuin omlaag; landen beëindigt de klap */
  vaaDive(f, a, prevPhase) {
    const [s, c] = a.m.t;
    if (a.phase === 0) { f.vy = Math.min(f.vy, -20); f.vx *= 0.9; return; }
    if (a.phase !== 1) return;
    if (f.grounded && prevPhase === 1) {
      a.t = s + c; f.vx = 0; this.fx.shake = Math.max(this.fx.shake, 4);
      this.fx.vaa.push({ k: 'wave', x: f.x + f.dir * 6, y: f.y - 4, t: 0, life: 0.34, dir: f.dir, size: 0.34, rot: 0 });
      return;
    }
    f.vx = f.dir * 110; f.vy = 250;
    const p = f.plat; if (p && ((f.dir > 0 && f.x > p.x2 - 4) || (f.dir < 0 && f.x < p.x1 + 4))) f.vx = 0;
  },
  /** alleen aanroepen als de klap echt schade deed (puur beeld) */
  vaaHitFx(f, m, v, x, y, quiet) {
    const big = m.anim === 'v_axe' || m.anim === 'v_dive', mid = m.anim === 'v_air2' || m.anim === 'v_dash' || m.anim === 'v_upper';
    // hitstop hoort bij de simulatie: altijd, ook als een gekocht effect het eigen effect vervangt
    if (big) this.freeze = Math.max(this.freeze, 0.12);
    if (quiet) return;
    if (big) this.fx.shake = Math.max(this.fx.shake, 7);
    // eigen ruis voor de vonkjes, zodat de toevalsreeks van de online-simulatie niet verschuift
    let seed = (x * 73 + y * 151) | 0; const noise = () => { seed = (Math.imul(seed, 1103515245) + 12345) | 0; return ((seed >>> 8) & 0xffff) / 65536; };
    const rot = { v_jab: 0, v_chop: 0.35, v_knee: -0.6, v_upper: -0.9, v_axe: 0.2, v_sweep: -0.25, v_air1: 0.5, v_air2: -0.3 }[m.anim] || 0;
    this.fx.vaa.push({ k: 'hit', x, y, t: 0, life: big ? 0.42 : 0.3, dir: f.dir, size: big ? 0.38 : mid ? 0.29 : 0.22, rot });
    if (m.anim === 'v_axe') this.fx.vaa.push({ k: 'wave', x, y: v.y - 3, t: 0, life: 0.36, dir: f.dir, size: 0.4, rot: 0 });
    for (let i = 0; i < (big ? 14 : 6); i++) { const s = 60 + noise() * (big ? 170 : 100), q = (noise() - 0.5) * 2; this.fx.parts.push({ x, y, vx: f.dir * Math.cos(q) * s, vy: Math.sin(q) * s - 40, life: 0.32, max: 0.32, color: i % 3 ? '#5fe0b8' : '#eafff8', size: 1, grav: 260 }); }
  },
};

/* ---------------- tekenen ---------------- */
const IMG = {};
const loads = [];
if (typeof Image !== 'undefined') for (const n of ['frames', 'fx-swing', 'fx-hit', 'fx-lance', 'fx-wave']) {
  const i = (IMG[n] = new Image()); loads.push(new Promise((r) => { i.onload = i.onerror = r; })); i.src = new URL(n === 'frames' ? './vaa-frames.png' : `./vaa${n}.png`, import.meta.url).href;
}
export const vaaReady = () => Promise.all(loads);
const ok = (i) => i && i.complete && i.naturalWidth;
const CW = 200, CH = 205, AX = 100, AY = 185;
const SEQ = {idle: [0, 4], walk: [4, 8], run: [12, 8], jump: [20, 3], fall: [23, 2], land: [25, 2], hurt: [27, 2], stunned: [29, 2], victory: [31, 4], v_jab: [35, 6], v_chop: [41, 6], v_knee: [47, 6], v_upper: [53, 6], v_axe: [59, 6], v_dash: [65, 6], v_sweep: [71, 6], v_beam: [77, 6], v_air1: [83, 6], v_air2: [89, 6], v_dive: [95, 6]};
export function vaaFrame(anim, t) {
  const m = VAA_MOVES[anim];
  if (m) {                                                     // houding volgt de hitbox-teller (ook tijdens hitstop)
    const [s, c, r] = m.t, at = [0, s * 0.5, s, s + c * 0.6, s + c + r * 0.25, s + c + r * 0.65];
    let k = 0; while (k < 5 && t >= at[k + 1]) k++; return SEQ[anim][0] + k;
  }
  const alias = { dash: 'run', knockback: 'hurt', ko: 'hurt', crouch: 'land', block: 'land', shield: 'land' }[anim] || anim;
  const [a, n] = SEQ[alias] || SEQ.idle;
  if (alias === 'jump') return a + (t < 0.05 ? 0 : t < 0.2 ? 1 : 2);
  if (alias === 'land') return a + (t < 0.05 ? 0 : 1);
  const fps = { idle: 4, walk: 12, run: 16, fall: 8, hurt: 8, stunned: 4, victory: 6 }[alias] || 1;
  return a + (Math.floor(t * fps) % n);
}
// zwiep (foto 4) per aanval: [midden-x, midden-y, draaiing, schaal, verticaal spiegelen]; maten volgen de hitbox
const SWING = {
  v_jab: [14, -24, 0, 0.2, 1], v_chop: [15, -23, 0.5, 0.27, 1], v_knee: [9, -22, -1.3, 0.27, 1], v_upper: [8, -34, -1.35, 0.32, -1],
  v_axe: [13, -24, 1.25, 0.37, 1], v_dash: [15, -22, 0, 0.3, 1], v_sweep: [13, -6, 0.05, 0.3, -1], v_air1: [13, -13, 0.3, 0.3, 1],
  v_air2: [2, -20, -0.5, 0.4, 1], v_dive: [7, -12, 0.95, 0.32, 1],
};
function strip(g, img, n, k, cw, px, py, s) { g.drawImage(img, k * cw, 0, cw, img.naturalHeight, -px * s, -py * s, cw * s, img.naturalHeight * s); }
function swing(g, anim, t, x, y, dir) {
  const m = VAA_MOVES[anim], [s, c] = m.t;
  if (anim === 'v_beam') {
    // oplaadpunt bij de vinger, daarna de lans precies zo lang als de hitbox
    g.save(); g.translate(x, y); g.scale(dir, 1);
    if (t < s && t > 0.06) { const u = t / s, r = 1 + u * 3; g.fillStyle = '#0f5a48'; g.beginPath(); g.arc(23, -26, r + 1.5, 0, 7); g.fill(); g.fillStyle = '#7ff5cf'; g.beginPath(); g.arc(23, -26, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(22, -27, 2, 2); }
    const u = (t - s) / 0.2, img = IMG['fx-lance'];
    if (u >= 0 && u < 1 && ok(img)) { const k = 2 + Math.min(2, Math.floor(u * 3)), h = m.hit; g.imageSmoothingEnabled = false; g.translate(h.x + h.w / 2 + 3, h.y + h.h / 2); g.scale(-1, 1); g.drawImage(img, k * 177, 0, 177, img.naturalHeight, -h.w / 2 - 8, -32, h.w + 16, 64); }
    g.restore(); return;
  }
  const w = SWING[anim], img = IMG['fx-swing']; if (!w || !ok(img)) return;
  const u = (t - (s - 0.02)) / Math.max(0.24, c + 0.14); if (u < 0 || u >= 1) return;
  const [ox, oy, rot, sc, fy] = w;
  g.save(); g.translate(x + ox * dir, y + oy); g.scale(dir, 1); g.rotate(rot); g.scale(1, fy); g.imageSmoothingEnabled = false;
  strip(g, img, 7, Math.min(6, Math.floor(u * 7)), 162, 81, 48, sc);
  g.restore();
}
export function drawVaa(g, anim, animT, x, y, dir, o = {}) {
  if (!ok(IMG.frames)) return;
  const k = vaaFrame(anim, animT);
  g.save(); g.translate(Math.round((x + (o.dx || 0)) * 3) / 3, Math.round(y * 3) / 3); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(22, -8); g.rotate(-Math.PI / 2); }
  g.imageSmoothingEnabled = false;
  g.drawImage(IMG.frames, (k % 8) * CW, Math.floor(k / 8) * CH, CW, CH, -AX / 3, -AY / 3, CW / 3, CH / 3);
  g.restore();
  if (!o.ghost && VAA_MOVES[anim] && (!o.noFx || anim === 'v_beam')) swing(g, anim, animT, x, y, dir);
}
export function drawVaaFx(g, list) {
  if (!list) return;
  for (const e of list) {
    const img = IMG['fx-' + e.k]; if (!ok(img)) continue;
    const [cw, px, py] = e.k === 'hit' ? [177, 88, 75] : [199, 100, 35], u = e.t / e.life;
    g.save(); g.translate(e.x, e.y); g.scale(e.dir, 1); g.rotate(e.rot); g.imageSmoothingEnabled = false;
    strip(g, img, 8, Math.min(7, Math.floor(u * 8)), cw, px, py, e.size * (1 + u * 0.15));
    g.restore();
  }
}
