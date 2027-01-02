// Taiga · THE LAST NIGHT — renderer. Everything is drawn procedurally on a 480×270 logical canvas, rendered at SS× resolution
// (pixel-art fighters keep their blocky look; Hisoka is a detailed vector character). Background layers are pre-rendered once (loading screen).
import { ShopVfx } from './taiga-shop-vfx.js';
import { ScytheFx, drawScythe, scytheHides } from './taiga-scythe.js';
import { drawVaa, drawVaaFx, vaaReady } from './taiga-fighter-vaa.js';
import { drawNeo, drawNeoWorld } from './taiga-fighter-neo.js';
import { drawPaula, drawPaulaFx, drawPaulaAura } from './taiga-fighter-paula.js';
import { drawEl, drawElFx } from './taiga-fighter-emco.js';
import { Pets } from './taiga-pets.js';
import { CosmeticFx, drawSkinned } from './taiga-shop-fx.js';
import { drawVfx } from './taiga-fighter-venom-vfx.js';
import { W, H, SS, ARENA, MOVES, CHARACTERS, applyMap } from './taiga-fighter-config.js';
import { drawKeyboard, keyboardReady, offY, scaleZ } from './taiga-fighter-keyboard.js';
import { drawHisoka, drawCard, HISOKA_PAL } from './taiga-fighter-hisoka.js';
export { HISOKA_PAL };
import { drawSakura } from './taiga-fighter-sakura.js';
import { drawEggi } from './taiga-fighter-eggi.js';
import { drawEggiCine } from './taiga-fighter-eggi-fin.js';
import { drawSally, drawSallyCar, drawRifts, drawSallyFx, drawSallyVictim } from './taiga-fighter-sally.js';
import { drawAbi, drawAbiFx } from './taiga-fighter-abi.js';
import { drawMischa, drawMischaBack, drawMischaSnow, drawMischaFx } from './taiga-fighter-mischa.js';
import { isAya, drawAya, drawAyaFx, drawDown, drawAyaMoon, drawAyaStars } from './taiga-fighter-aya.js';
import { drawSallyCine } from './taiga-fighter-sally-fin.js';
import { drawBram, drawBramCine } from './taiga-fighter-bram.js';
import { drawBeachWaves, drawBeachFx, drawBeachSit } from './taiga-fighter-bram-beach.js';
import { drawBeachCine } from './taiga-fighter-bram-beach-fin.js';
import { drawChloe, drawChloeBack, drawChloeOver, chloeCineArm, drawWaves, drawOcean } from './taiga-fighter-chloe.js';
import { drawLia, drawBig, drawLiaOverlay, drawLiaFx } from './taiga-fighter-lia.js';
import { drawAse } from './taiga-fighter-ase-art.js';
import { drawVenom, paintBall as _pb } from './taiga-fighter-venom-art.js';
import { drawLiya, drawGiant, drawGiantPiece, giantInfo, drawSakuraTree, drawToyCar } from './taiga-fighter-liya-art.js';
import * as VFX from './taiga-fighter-liya-vfx.js';
import { drawKael, blitSprite, wardenFrame, houndFrame } from './taiga-fighter-kael-art.js';

/** Kael's official reference art (portrait on the selection card and in the HUD). */
const kaelRef = typeof Image !== 'undefined' ? new Image() : null;
if (kaelRef) kaelRef.src = './assets/taiga/kael-reference.png';
export function drawKaelRef(g, w, h, crop) {
  const draw = () => {
    if (crop) g.drawImage(kaelRef, 52, 0, 108, 108, 0, 0, w, h);
    else { const dh = h * 0.96, dw = dh * kaelRef.width / kaelRef.height; g.drawImage(kaelRef, (w - dw) / 2, h - dh - h * 0.02, dw, dh); }
  };
  if (kaelRef.complete && kaelRef.naturalWidth) draw(); else kaelRef.addEventListener('load', draw, { once: true });
}

const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ------------------------------------------------------------------ achtergrondlagen */
const steps = [];
const LAYERS = {};
steps.push(['Nachthemel', () => {
  const c = mk(), g = c.getContext('2d'), r = rng(7);
  const bands = ['#05030d', '#090514', '#0e0719', '#150a22', '#1d0c2a', '#2a0f33', '#3d1238', '#55143c'];
  const bh = H / bands.length;
  bands.forEach((b, i) => { R(g, 0, i * bh, W, bh + 1, b); if (i) for (let x = 0; x < W; x += 2) for (let y = 0; y < 3; y += 1) if (((x >> 1) + y) % 2 === 0) R(g, x, i * bh + y, 1, 1, bands[i - 1]); });
  for (let i = 0; i < 90; i++) R(g, r() * W, r() * H * 0.7, 1, 1, r() < 0.2 ? '#ffb0b0' : '#bfc8ff');
  LAYERS.sky = c;
}]);
steps.push(['Rode maan', () => {
  const c = mk(), g = c.getContext('2d');
  for (let i = 6; i > 0; i--) { g.globalAlpha = 0.05 * (7 - i) / 2; g.fillStyle = '#c4101e'; g.beginPath(); g.arc(240, 78, 50 + i * 9, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = '#e9dccb'; g.beginPath(); g.arc(240, 78, 46, 0, 7); g.fill();
  g.fillStyle = '#cdbcae'; [[222, 64, 9], [256, 90, 12], [236, 98, 6], [262, 62, 5], [216, 88, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  g.globalCompositeOperation = 'source-atop'; const gr = g.createRadialGradient(240, 78, 20, 240, 78, 50); gr.addColorStop(0, 'rgba(255,60,60,0)'); gr.addColorStop(1, 'rgba(200,16,30,.45)'); g.fillStyle = gr; g.fillRect(180, 20, 120, 120);
  LAYERS.moon = c;
}]);
steps.push(['Zwevende pagoden', () => {
  const c = mk(), g = c.getContext('2d'), col = '#1a0f2e', col2 = '#241338';
  const rock = (x, y, w, h) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.7, y + h * 0.6); g.lineTo(x + w * 0.5, y + h); g.lineTo(x + w * 0.25, y + h * 0.55); g.fill(); };
  const pagoda = (x, y, s) => { for (let i = 0; i < 4; i++) { const w = (34 - i * 6) * s, yy = y - i * 11 * s; R(g, x - w / 2, yy, w, 8 * s, col2); R(g, x - w / 2 - 4 * s, yy - 2 * s, w + 8 * s, 3 * s, col); R(g, x - 1, yy - 6, 2, 6, col); } R(g, x - 1, y - 52 * s, 2, 8, col); };
  rock(60, 120, 90, 50); pagoda(105, 118, 0.8); rock(330, 100, 100, 60); pagoda(385, 98, 1.0); rock(190, 150, 60, 30); rock(410, 170, 40, 30); rock(18, 190, 40, 24);
  g.strokeStyle = '#1a0f2e'; g.lineWidth = 1; g.beginPath(); g.moveTo(150, 130); g.quadraticCurveTo(190, 150, 200, 150); g.moveTo(330, 112); g.quadraticCurveTo(290, 140, 250, 150); g.stroke();
  // rode zegel-lichtjes
  R(g, 105, 100, 2, 2, '#ff2a3d'); R(g, 385, 78, 2, 2, '#ff2a3d');
  LAYERS.far = c;
}]);
steps.push(['Tempels', () => {
  const c = mk(), g = c.getContext('2d');
  const dark = '#0d0a14', mid = '#18121f', lite = '#2a2036';
  const wing = (x0, dirx, glow, glowSoft) => {
    const sx = (v, w = 0) => (dirx > 0 ? x0 + v : x0 - v - w);
    // pilaar + balkon
    R(g, sx(0, 18), 0, 18, 236, dark);                       R(g, sx(2, 14), 0, 3, 236, lite);
    R(g, sx(18, 78), 96, 78, 6, mid);  R(g, sx(18, 78), 100, 78, 2, glow);                 // balkonvloer + gloed
    for (let i = 0; i < 7; i++) R(g, sx(22 + i * 11, 3), 80, 3, 16, dark);                  // reling
    R(g, sx(18, 78), 80, 78, 2, dark);
    // dak (schuin, tegels)
    for (let i = 0; i < 12; i++) R(g, sx(-2 + i * 6, 8), 8 + i * 1, 8, 6, i % 2 ? lite : mid);
    R(g, sx(0, 92), 0, 92, 8, dark);
    // shoji-vensters
    R(g, sx(24, 44), 110, 44, 34, '#120d1a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R(g, sx(27 + i * 10, 8), 113 + j * 10, 8, 8, glowSoft);
    // oni-gezicht
    R(g, sx(10, 60), 150, 60, 36, dark); R(g, sx(14, 52), 154, 52, 26, mid);
    R(g, sx(28, 6), 160, 6, 6, glow); R(g, sx(42, 6), 160, 6, 6, glow); R(g, sx(32, 12), 172, 12, 3, glow);
    R(g, sx(10, 6), 148, 6, 6, lite); R(g, sx(64, 6), 148, 6, 6, lite);
    R(g, sx(0, 18), 186, 18, 80, dark);
  };
  wing(0, 1, '#ff7a2a', '#a8431a'); wing(W, -1, '#3da9ff', '#1a5a96');
  // kettingen + lantaarn
  g.strokeStyle = '#2a2230'; g.lineWidth = 3; g.setLineDash([3, 2]);
  g.beginPath(); g.moveTo(240, 40); g.quadraticCurveTo(160, 96, 92, 70); g.moveTo(240, 40); g.quadraticCurveTo(320, 96, 388, 70); g.moveTo(240, 0); g.lineTo(240, 20); g.stroke(); g.setLineDash([]);
  R(g, 218, 18, 44, 4, dark); R(g, 214, 14, 52, 6, '#1a1422');
  R(g, 220, 22, 40, 44, '#0b0810'); R(g, 222, 24, 18, 40, '#ff9a3a'); R(g, 240, 24, 18, 40, '#52b6ff');
  for (let i = 1; i < 4; i++) { R(g, 222, 24 + i * 10, 36, 1, '#2a1a14'); } for (let i = 1; i < 4; i++) R(g, 222 + i * 9, 24, 1, 40, '#2a1a14'); R(g, 239, 24, 2, 40, '#0b0810');
  R(g, 214, 66, 52, 6, '#1a1422'); R(g, 226, 72, 28, 4, '#0b0810');
  LAYERS.temples = c;
}]);
steps.push(['Platforms', () => {
  const c = mk(), g = c.getContext('2d'), r = rng(31);
  // hoofdeiland
  const m = ARENA.platforms[0];
  g.fillStyle = '#0a0710'; g.beginPath(); g.moveTo(m.x1 - 6, m.y); g.lineTo(m.x2 + 6, m.y); g.lineTo(m.x2 - 8, m.y + 24); g.lineTo(m.x2 - 40, m.y + 46); g.lineTo(240, m.y + 62); g.lineTo(m.x1 + 40, m.y + 44); g.lineTo(m.x1 + 8, m.y + 22); g.fill();
  g.fillStyle = '#1a1325'; for (let i = 0; i < 70; i++) { const x = m.x1 + r() * (m.x2 - m.x1), y = m.y + 4 + r() * 40; R(g, x, y, 6 + r() * 10, 3 + r() * 3, r() < 0.5 ? '#1a1325' : '#120d1b'); }
  R(g, m.x1 - 6, m.y, m.x2 - m.x1 + 12, 3, '#3a2d4d'); R(g, m.x1 - 6, m.y + 3, m.x2 - m.x1 + 12, 1, '#c4101e');
  for (let i = 0; i < 6; i++) R(g, m.x1 + 14 + i * 10, m.y + 6 + i * 5, 44 - i * 4, 3, '#2a2038');   // trap
  g.strokeStyle = '#c4101e'; g.globalAlpha = 0.5; g.lineWidth = 1; g.beginPath(); g.moveTo(150, m.y + 14); g.lineTo(170, m.y + 30); g.lineTo(200, m.y + 24); g.moveTo(290, m.y + 18); g.lineTo(312, m.y + 36); g.lineTo(340, m.y + 28); g.stroke(); g.globalAlpha = 1;
  // bonsai's (zwart/donkerpaars)
  const tree = (x, y, s, f) => { R(g, x, y - 18 * s, 4 * s, 18 * s, '#0b0710'); R(g, x + f * 6 * s, y - 24 * s, 3 * s, 8 * s, '#0b0710');
    [[-10, -26, 22, 8], [-4, -34, 22, 8], [4, -22, 18, 7], [-18, -20, 16, 6]].forEach(([dx, dy, w, h]) => { R(g, x + dx * s * f, y + dy * s, w * s, h * s, '#150b22'); R(g, x + dx * s * f + 2, y + dy * s, w * s - 4, 2 * s, '#2a1640'); }); };
  tree(122, m.y, 1.1, 1); tree(352, m.y, 1.2, -1); tree(300, m.y, 0.7, -1);
  // ander stenen platforms
  for (const p of ARENA.platforms.slice(1)) {
    const w = p.x2 - p.x1; const torii = p.id === 'c', balc = p.id === 'tl2' || p.id === 'tr2';
    R(g, p.x1, p.y, w, 7, balc ? '#1b1322' : '#17111f'); R(g, p.x1, p.y, w, 2, torii ? '#d3162b' : '#403056'); R(g, p.x1 + 3, p.y + 7, w - 6, 3, '#0d0912');
    for (let x = p.x1 + 6; x < p.x2 - 6; x += 14) R(g, x, p.y + 3, 1, 4, '#0b0710');
    if (torii) { R(g, p.x1 + 8, p.y - 14, 3, 14, '#a50f20'); R(g, p.x2 - 11, p.y - 14, 3, 14, '#a50f20'); R(g, p.x1 + 2, p.y - 18, w - 4, 4, '#d3162b'); R(g, p.x1 - 2, p.y - 21, w + 4, 3, '#13090e'); R(g, 236, p.y - 16, 8, 8, '#0b0710'); R(g, 238, p.y - 14, 4, 4, '#ffb54f'); }
    else R(g, p.x1 + w / 2 - 10, p.y + 10, 20, 4, '#c4101e');
  }
  LAYERS.stage = c;
}]);
steps.push(['Zegels & boek', () => {
  const c = mk(26, 26), g = c.getContext('2d'); g.strokeStyle = '#e0102a'; g.lineWidth = 1; g.beginPath(); g.arc(13, 13, 10, 0, 7); g.arc(13, 13, 6, 0, 7); g.stroke();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(13 + Math.cos(a) * 6, 13 + Math.sin(a) * 6); g.lineTo(13 + Math.cos(a + 2.1) * 6, 13 + Math.sin(a + 2.1) * 6); } g.stroke();
  LAYERS.seal = c;
}]);

export async function buildAssets(progress = () => {}) {
  applyMap('night'); await vaaReady(); await keyboardReady();
  for (let i = 0; i < steps.length; i++) {
    progress(i / steps.length, steps[i][0]);
    await new Promise((r) => setTimeout(r, 40));
    await steps[i][1]();
  }
  progress(1, 'Klaar');
}
export const assetsReady = () => !!LAYERS.stage;
export const stageLayers = () => [LAYERS.sky, LAYERS.moon, LAYERS.far, LAYERS.temples, LAYERS.stage].filter(Boolean);
/** the stage without the floating platforms (Venom's Ultimate Dunk): only the main island stays */
function stageMain() {
  if (LAYERS.stageMain) return LAYERS.stageMain;
  const c = document.createElement('canvas'); c.width = LAYERS.stage.width; c.height = LAYERS.stage.height; const g = c.getContext('2d'); g.drawImage(LAYERS.stage, 0, 0);
  for (const p of ARENA.platforms.slice(1)) g.clearRect(p.x1 - 6, p.y - 26, p.x2 - p.x1 + 12, 44);
  return (LAYERS.stageMain = c);
}

/* ------------------------------------------------------------------ sprites */
const SKIN = '#f0d2b4';
function limb(g, x0, y0, ang, len, w, col) {
  const dx = Math.sin(ang), dy = Math.cos(ang); let x = x0, y = y0;
  for (let i = 0; i <= len; i++) { R(g, x - w / 2, y - w / 2, w, w, col); x += dx; y += dy; }
  return [x, y];
}
function poseOf(anim, t, id) {
  const P = { bob: 0, lean: 0, aF: 0.15, aB: -0.15, lF: 0.1, lB: -0.1, aFl: 10, aBl: 10, head: 0, rot: 0, dx: 0, crouch: 0, mouth: 0, lLenF: 1, lLenB: 1, spin: 0 };
  const s = Math.sin;
  switch (anim) {
    case 'idle': P.bob = s(t * 3) * 0.7; P.aF = 0.2 + s(t * 3) * 0.05; P.aB = -0.2; break;
    case 'walk': { const w = s(t * 9); P.lF = w * 0.6; P.lB = -w * 0.6; P.aF = -w * 0.4; P.aB = w * 0.4; P.bob = Math.abs(w) * -0.8; break; }
    case 'run': { const w = s(t * 15); P.lF = w * 1.0; P.lB = -w * 1.0; P.aF = -w * 0.9; P.aB = w * 0.9; P.lean = 2; P.bob = Math.abs(w) * -1.2; break; }
    case 'jump': P.lF = 0.7; P.lB = -0.3; P.aF = 2.5; P.aB = -2.5; P.bob = -1; break;
    case 'fall': P.lF = 0.4; P.lB = -0.4; P.aF = 2.8; P.aB = -2.8; P.dx = s(t * 30) * 0.3; break;
    case 'land': P.crouch = 4; P.lF = 0.9; P.lB = -0.9; P.aF = 0.9; P.aB = -0.9; break;
    case 'hurt': P.lean = -3; P.head = -0.4; P.aF = -1.2; P.aB = 1.6; P.lF = 0.3; P.lB = -0.5; break;
    case 'knockback': P.rot = -1.0; P.aF = -2; P.aB = 2.4; P.lF = 0.9; P.lB = -0.7; break;
    case 'stunned': P.head = 0.5; P.aF = 0.1; P.aB = -0.1; P.dx = s(t * 40) * 0.6; P.lean = 1; P.crouch = 2; break;
    case 'ko': P.rot = -Math.PI / 2; P.aF = 2.4; P.aB = -2.4; break;
    case 'write': P.lean = 1; P.head = 0.4; P.aB = 1.3; P.aBl = 7; P.aF = 1.45 + s(t * 22) * 0.1; P.aFl = 9; P.bob = s(t * 5) * 0.4; break;
    case 'eat': { const u = Math.min(1, t / 0.7); P.aF = 0.5 + u * 2.0; P.aFl = 8; P.aB = -0.2; P.head = u * -0.1; P.mouth = t > 0.75 ? 1 : 0; P.bob = s(t * 12) * (t > 0.75 ? 0.6 : 0.2); break; }
    case 'punch': {      // jab  [0.07, 0.09, 0.13]
      const w = Math.min(1, t / 0.07), st = t < 0.07 ? 0 : Math.min(1, (t - 0.07) / 0.04), rc = t < 0.16 ? 0 : Math.min(1, (t - 0.16) / 0.13), k = st * (1 - rc);
      P.lean = -1.2 * w * (1 - st) + 4.5 * k - 0.5 * rc; P.aF = -0.9 * w * (1 - st) + 1.57 * k + 0.35 * rc; P.aFl = 6 + 9 * k; P.aB = 0.8 - 1.2 * st; P.aBl = 8;
      P.lF = 0.75 * st + 0.2; P.lB = -0.65 * st - 0.2; P.crouch = 1 + w * (1 - st); P.dx = k * 1.4; P.head = 0.1 * k; break; }
    case 'punch2': {     // heavy cross  [0.13, 0.1, 0.2]
      const w = Math.min(1, t / 0.13), st = t < 0.13 ? 0 : Math.min(1, (t - 0.13) / 0.05), rc = t < 0.23 ? 0 : Math.min(1, (t - 0.23) / 0.2), k = st * (1 - rc);
      P.lean = -3 * w * (1 - st) + 6 * k - rc; P.aF = -1.5 * w * (1 - st) + 1.5 * k + 0.4 * rc; P.aFl = 5 + 11 * k; P.aB = 1.1 * w - 2.0 * st * (1 - rc); P.aBl = 9;
      P.lF = 0.95 * st + 0.3; P.lB = -0.9 * st - 0.3; P.crouch = 2 * w * (1 - st) + 1 * k; P.dx = k * 2.2; P.head = -0.1 * w + 0.15 * k; P.rot = -0.12 * k; break; }
    case 'kick': {       // snap kick  [0.1, 0.1, 0.17]
      const w = Math.min(1, t / 0.1), st = t < 0.1 ? 0 : Math.min(1, (t - 0.1) / 0.04), rc = t < 0.2 ? 0 : Math.min(1, (t - 0.2) / 0.17), k = st * (1 - rc);
      P.lean = -1.5 * w * (1 - st) - 2.5 * k; P.lF = 1.1 * w * (1 - st) + 1.62 * k + 0.3 * rc; P.lLenF = 0.72 + 0.45 * k + 0.1 * w * (1 - st); P.lB = -0.15; P.aF = -0.9 * k; P.aB = 1.0 * k + 0.4 * w; P.aBl = 9; P.rot = -0.1 * k; P.dx = k * 1.2; break; }
    case 'kick2': {      // spinning crescent kick  [0.14, 0.12, 0.26]
      const w = Math.min(1, t / 0.14), st = t < 0.14 ? 0 : Math.min(1, (t - 0.14) / 0.12), rc = t < 0.26 ? 0 : Math.min(1, (t - 0.26) / 0.26), k = st * (1 - rc);
      P.crouch = 3.5 * w * (1 - st) + 0.8 * rc; P.lean = -3 * w * (1 - st) - 1.5 * k; P.aF = -1.2 * w + (1 - w) * -0.5; P.aB = 1.3; P.aBl = 8; P.aFl = 8;
      P.lF = 1.75 * k + 0.6 * w * (1 - st); P.lLenF = 1.12 * k + 0.8 * (1 - k); P.lB = -0.3 * k - 0.4 * w; P.spin = -Math.PI * 2 * st * (1 - Math.max(0, rc * 2 - 1)); P.dx = k * 2; break; }
    case 'laugh': P.head = -0.6; P.dx = s(t * 40) * 0.8; P.aF = 1.9; P.aB = -1.9; P.lean = -2; P.mouth = 2; P.bob = Math.abs(s(t * 20)) * -1.5; P.lF = 0.3; P.lB = -0.3; break;
    case 'victory': P.aF = 3.0; P.aB = -0.5; P.bob = s(t * 4) * 0.8; P.mouth = 3; break;
    case 'heart': P.lean = 2; P.head = 0.5; P.aF = 0.5; P.aFl = 5; P.aB = 0.2; P.aBl = 5; P.crouch = 3; P.mouth = 4; break;
    case 'slash': { const u = Math.min(1, t / 0.12); P.lean = 2; P.aF = 2.2 - u * 1.6; P.aFl = 10; P.aB = -0.5; P.lF = 0.7; P.lB = -0.6; break; }
    case 'rush': P.lean = 4; P.aF = 1.6; P.aFl = 10; P.aB = -1.0; P.lF = 1.0; P.lB = -1.0; P.crouch = 1; break;
    case 'charge': P.crouch = 3; P.aF = 0.8; P.aB = -0.8; P.dx = s(t * 50) * 0.5; P.lF = 0.7; P.lB = -0.7; break;
    case 'throw': { const u = Math.min(1, t / 0.12); P.aF = 2.4 - u * 1.2; P.aFl = 9; P.lean = 1; P.aB = -0.5; break; }
    case 'tpstrike': P.lean = 2; P.aF = 1.5; P.aFl = 10; P.aB = -1.4; P.lF = 0.8; P.lB = -0.8; break;
  }
  return P;
}

const PAL = {
  taiga: { shirt: '#ecedf2', shirt2: '#c9cad4', pants: '#23242e', shoe: '#0d0d12', hair: '#6b3f1e', hair2: '#8a5528', eye: '#3a1a10' },
  akuma: { shirt: '#7a0f1e', shirt2: '#14080c', pants: '#14080c', shoe: '#2a0a10', hair: '#0b0608', eye: '#ff2a3d' },
  kage: { shirt: '#111a40', shirt2: '#0a0f26', pants: '#0b1128', shoe: '#06080f', hair: '#b9bdc9', eye: '#6fe0ff' },
};

const ASE_RIM = 74;
/** Tekent één fighter. (x,y) = voeten; dir = ±1. opts: { alpha, ghost, tint } */
export function drawFighter(g, id, anim, animT, x, y, dir, o = {}) {
  if (id === 'hisoka') {
    drawHisoka(g, anim, animT, x, y, dir, o);
    return;
  }
  if (id === 'kael') { drawKael(g, anim, animT, x, y, dir, o); return; }
  if (id === 'eggi') { drawEggi(g, anim, animT, x, y, dir, o); return; }
  if (isAya(id)) { drawAya(g, id, anim, animT, x, y, dir, o); return; }
  if (id === 'vaa') { drawVaa(g, anim, animT, x, y, dir, o); return; }
  if (id === 'taiga') { drawNeo(g, anim, animT, x, y, dir, o); return; }
  if (id === 'emco' || id === 'lala') { drawEl(g, id, anim, animT, x, y, dir, o); return; }
  if (id === 'paula') { drawPaula(g, anim, animT, x, y, dir, o); return; }
  if (id === 'abi') { drawAbi(g, anim, animT, x, y, dir, o); return; }
  if (id === 'sally') { drawSally(g, anim, animT, x, y, dir, o); return; }
  if (id === 'mischa') { drawMischa(g, anim, animT, x, y, dir, o); return; }
  if (id === 'bram') { drawBram(g, anim, animT, x, y, dir, o); return; }
  if (id === 'chloe') { drawChloe(g, anim, animT, x, y, dir, o); return; }
  if (id === 'lia') { drawLia(g, anim, animT, x, y, dir, o); return; }
  if (id === 'ase') { drawAse(g, anim, animT, x, y, dir, o); return; }
  if (id === 'venom') { drawVenom(g, anim, animT, x, y, dir, o); return; }
  if (id === 'liya') { drawLiya(g, anim, animT, x, y, dir, o); return; }
  let P = poseOf(anim, animT, id); const pal = PAL[id] || PAL.taiga;
  if (o.prev && o.blend < 1 && (id === 'taiga')) { const A = poseOf(o.prev.anim, o.prev.t, id), u = o.blend * o.blend * (3 - 2 * o.blend); P = { ...P }; for (const k in P) if (typeof P[k] === 'number') P[k] = A[k] + (P[k] - A[k]) * u; }
  g.save(); g.translate(Math.round(x + P.dx), Math.round(y)); g.scale(dir, 1);
  if (P.spin) { g.translate(0, -15); g.rotate(P.spin); g.translate(0, 15); }
  if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (o.rot) g.rotate(o.rot);
  if (P.rot) { g.translate(0, -3); g.rotate(P.rot); g.translate(0, 3); }
  const cr = P.crouch, hipY = -15 + cr + P.bob, shY = -25 + cr + P.bob, hdY = -31 + cr + P.bob, lean = P.lean;
  const dark = o.ghost ? '#10205a' : (o.tintCol || null);
  const C = (c) => (dark ? dark : c);
  // achterste arm + been
  limb(g, lean - 1, shY, P.aB, P.aBl, 3, C(pal.shirt2 || pal.shirt)); const [bx, by] = limb(g, lean - 1, shY, P.aB, P.aBl, 3, C(pal.shirt2 || pal.shirt));
  if (id === 'akuma' && !['slash', 'rush', 'charge', 'tpstrike'].includes(anim)) { limb(g, bx, by - 1, -0.9, 20, 1, '#cfd3da'); R(g, bx - 1, by - 2, 3, 3, '#14080c'); }   // katana op de rug/zij
  if (id === 'kage' && anim !== 'ko') { R(g, bx, by - 1, 2, 5, '#b0b6c4'); }
  { const [lbx, lby] = limb(g, 0, hipY, P.lB, (15 - cr * 0.6) * P.lLenB, 3, C(pal.pants)); R(g, lbx - 1, lby - 3, 5, 3, C(pal.shoe)); }
  // romp
  R(g, lean - 3, shY, 7, 11 - cr * 0.3, C(pal.shirt));
  if (id === 'taiga') { R(g, lean + 0, shY, 2, 7, C('#c4101e')); R(g, lean - 1, shY, 4, 2, C('#c4101e')); R(g, lean - 3, shY, 7, 1, C('#fff')); }
  if (id === 'akuma') { R(g, lean - 3, shY + 5, 7, 2, C('#ff2a3d')); R(g, lean - 4, shY, 3, 3, C('#14080c')); R(g, lean + 2, shY, 3, 3, C('#14080c')); }
  if (id === 'kage') { R(g, lean - 3, shY + 4, 7, 2, C('#2a4fcf')); }
  // voorste been
  { const [lfx, lfy] = limb(g, 0, hipY, P.lF, (15 - cr * 0.6) * P.lLenF, 3, C(pal.pants)); R(g, lfx - 1 + (anim === 'kick' || anim === 'kick2' ? 2 : 0), lfy - 3, 5, 3, C(pal.shoe)); }
  // hoofd
  const hx = lean + Math.sin(P.head) * 2;
  R(g, hx - 4, hdY - 4, 9, 9, C(SKIN));
  if (id === 'taiga') {
    R(g, hx - 5, hdY - 6, 11, 4, C(pal.hair)); R(g, hx - 5, hdY - 4, 3, 5, C(pal.hair)); R(g, hx + 1, hdY - 4, 4, 3, C(pal.hair)); R(g, hx + 3, hdY - 3, 2, 3, C(pal.hair2)); R(g, hx - 1, hdY - 4, 2, 4, C(pal.hair2));
    R(g, hx + 1, hdY - 1, 2, 1, C(pal.eye)); R(g, hx + 2, hdY, 1, 1, C(anim === 'laugh' || anim === 'write' || anim === 'victory' ? '#d3162b' : pal.eye));
    if (anim === 'laugh') { R(g, hx - 1, hdY + 2, 5, 3, '#2a0008'); R(g, hx, hdY + 2, 3, 1, '#fff'); } else if (anim === 'victory' || anim === 'write') { R(g, hx - 1, hdY + 2, 5, 1, '#8a1020'); R(g, hx + 3, hdY + 1, 1, 1, '#8a1020'); } else if (anim === 'heart') R(g, hx, hdY + 2, 3, 2, '#40111a'); else R(g, hx, hdY + 2, 3, 1, '#a0605a');
    if (anim === 'stunned' || anim === 'hurt' || anim === 'knockback') { R(g, hx + 1, hdY - 1, 3, 1, '#222'); }
  } else if (id === 'akuma') {
    R(g, hx - 6, hdY - 8, 3, 5, C(pal.hair)); R(g, hx - 3, hdY - 9, 3, 5, C(pal.hair)); R(g, hx, hdY - 8, 3, 4, C(pal.hair)); R(g, hx - 6, hdY - 4, 4, 8, C(pal.hair)); R(g, hx + 3, hdY - 6, 3, 3, C(pal.hair));
    R(g, hx - 4, hdY - 1, 9, 6, C('#b3121f')); R(g, hx - 5, hdY - 7, 2, 4, C('#e9e2d4')); R(g, hx + 3, hdY - 7, 2, 3, C('#e9e2d4'));   // oni-masker + hoorns
    R(g, hx - 2, hdY - 1, 2, 2, C(pal.eye)); R(g, hx + 2, hdY - 1, 2, 2, C(pal.eye)); R(g, hx - 3, hdY + 3, 7, 1, C('#e9e2d4'));
    if (!dark) { g.globalAlpha *= 0.4; R(g, hx - 3, hdY - 2, 9, 4, '#ff2a3d'); g.globalAlpha /= 0.4; }
  } else if (id === 'kage') {
    R(g, hx - 5, hdY - 6, 11, 4, C(pal.hair)); R(g, hx - 6, hdY - 8, 2, 4, C(pal.hair)); R(g, hx - 2, hdY - 9, 2, 4, C(pal.hair)); R(g, hx + 2, hdY - 8, 3, 4, C(pal.hair)); R(g, hx - 6, hdY - 4, 3, 4, C(pal.hair));
    R(g, hx - 4, hdY + 1, 9, 4, C('#0a0f26')); R(g, hx - 1, hdY - 2, 3, 2, C(pal.eye)); R(g, hx + 3, hdY - 2, 2, 2, C(pal.eye));
    if (!dark) { g.globalAlpha *= 0.35; R(g, hx - 2, hdY - 3, 8, 4, '#5fd0ff'); g.globalAlpha /= 0.35; }
  }
  // voorste arm + props
  const sx = lean + 1, [fx, fy] = o.noArm ? [sx + 2, shY + 10] : limb(g, sx, shY, P.aF, P.aFl, 3, C(pal.shirt)); if (!o.noArm) R(g, fx - 1, fy - 1, 3, 3, C(SKIN));
  if (id === 'taiga' && o.note) { R(g, fx - 1, fy - 4, 8, 10, '#0a090d'); R(g, fx - 1, fy - 4, 8, 1, '#d4a24a'); R(g, fx + 2, fy - 1, 3, 4, '#c4101e'); }
  if (id === 'taiga' && o.noteB) { const [bx2, by2] = [lean + 3, shY + 8]; R(g, bx2 - 1, by2 - 5, 9, 11, '#0a090d'); R(g, bx2 - 1, by2 - 5, 9, 1, '#d4a24a'); R(g, bx2 + 2, by2 - 2, 3, 4, '#c4101e'); }
  if (id === 'taiga' && anim === 'eat') { const bit = animT > 0.78; R(g, fx - 1, fy - 5, 5, 5, '#d3162b'); R(g, fx, fy - 6, 1, 2, '#3a7a2a'); if (bit) R(g, fx + 2, fy - 5, 3, 3, '#000a'); }
  if (id === 'akuma' && ['slash', 'rush', 'charge', 'tpstrike', 'idle', 'walk', 'run', 'jump', 'fall'].includes(anim) && anim !== 'idle' && anim !== 'walk' && anim !== 'run' && anim !== 'jump' && anim !== 'fall') { limb(g, fx, fy, P.aF > 1 ? 1.2 : 2.2, 22, 1, '#e6eaf2'); R(g, fx - 1, fy - 1, 3, 3, '#14080c'); }
  if (id === 'kage' && (anim === 'throw' || anim === 'tpstrike' || anim === 'slash' || anim === 'kick' || anim === 'rush')) { limb(g, fx, fy, 1.5, 7, 1, '#cfd6e6'); }
  g.restore();
}

/* ------------------------------------------------------------------ hoofdrenderer */
export class Renderer {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.ss = SS; this.setScale(SS); this.t = 0; this.low = false; this.cos = new CosmeticFx(); this.vfx = new ShopVfx(); this.scy = new ScytheFx(); this.pets = new Pets(); }
  /** internal resolution = W×ss by H×ss (the game is always drawn in 480×270 logical units) */
  setScale(ss) { this.ss = ss; this.cv.width = W * ss; this.cv.height = H * ss; this.g.imageSmoothingEnabled = false; }
  draw(game, alpha, dt = 1 / 60) {
    const g = this.g, fx = game.fx, cam = game.cam; this.t += dt; const t = this.t;
    g.setTransform(this.ss, 0, 0, this.ss, 0, 0); g.imageSmoothingEnabled = false; g.save(); g.clearRect(0, 0, W, H);
    this.cos.update(game.state === 'over' || game.cine ? 0 : dt, game.fighters);
    this.vfx.update(game.state === 'over' || game.cine ? 0 : dt, game.fighters);
    this.scy.update(game.state === 'over' || game.cine ? 0 : dt, game.fighters);
    this.pets.update(dt, game);
    const shx = fx.shake ? (Math.random() - 0.5) * fx.shake : 0, shy = fx.shake ? (Math.random() - 0.5) * fx.shake : 0;
    const mid = game.fighters.reduce((s, f) => s + f.x, 0) / game.fighters.length, sway = (mid - 240) / 240;
    g.translate(W / 2 + shx, H / 2 + shy); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.y);
    const aya = game.cine && game.cine.kind === 'ayaFatality' ? game.cine : null;
    const hound = game.cine && game.cine.kind === 'crimsonHound' ? game.cine : null;
    const fat = game.cine && game.cine.kind === 'fatality' ? game.cine : null;
    const ult = game.cine && game.cine.kind === 'ultimateDunk' ? game.cine : null;
    if (ARENA.depth) drawKeyboard(g, game); else {
    g.drawImage(LAYERS.sky, -2 * sway, 0); 
    g.globalAlpha = 1 - (aya ? aya.o.moon || 0 : 0); g.drawImage(LAYERS.moon, -3 * sway, 0); g.globalAlpha = 1; if (aya) drawAyaMoon(g, aya);
    this.vael(g, t); g.drawImage(LAYERS.far, -6 * sway, 0);
    if (hound) this.redMoon(g, hound);
    if (fat) this.greenMoon(g, fat);
    g.drawImage(LAYERS.temples, 0, 0);
    if (ult && ult.o.plat > 0) { g.drawImage(stageMain(), 0, 0); if (ult.o.plat < 1) { g.globalAlpha = 1 - ult.o.plat; g.drawImage(LAYERS.stage, Math.sin(this.t * 60) * 1.2 * (1 - ult.o.plat), 0); g.globalAlpha = 1; } } else if (!(game.cine && game.cine.o.noStage)) g.drawImage(LAYERS.stage, 0, 0);
    if (hound) { g.globalAlpha = 0.45 * (hound.o.dark || 0); g.fillStyle = '#1c0006'; g.fillRect(-60, -60, W + 120, H + 120); g.globalAlpha = 1; }
    if (fat) this.greenAtmos(g, fat);
    // floating red seals + book + embers
    for (let i = 0; i < 3; i++) { const sx = [70, 410, 240][i], sy = [60, 70, 190][i] + Math.sin(t * 1.3 + i) * 4; g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2 + i); g.save(); g.translate(sx, sy); g.rotate(t * 0.4 * (i % 2 ? 1 : -1)); g.drawImage(LAYERS.seal, -13, -13); g.restore(); }
    g.globalAlpha = 1; R(g, 230, 204, 9, 3, '#0a090d'); R(g, 230, 203, 9, 1, '#d4a24a'); R(g, 233, 204, 3, 2, '#c4101e');   // Death Note op het podium
    if (!this.low) for (let i = 0; i < 14; i++) { const ex = (i * 97 + t * 8) % 480, ey = 270 - ((i * 53 + t * (12 + i)) % 290); R(g, ex, ey, 1, 1, i % 3 ? '#ff3a4a' : '#7a2a5a'); }
    }
    // Hisoka traps + Kage's teleport destination markers (under the fighters)
    this.traps(g, game);
    for (const f of game.fighters) if (f.act && f.act.id === 'teleportStrike' && f.act.phase === 0 && f.act.dest) this.tpMarker(g, f);
    // after-images (blink trails, attack smears)
    for (const gh of fx.ghosts) { const u = gh.life / gh.max; drawFighter(g, gh.id, gh.anim, gh.animT, gh.x, gh.y, gh.dir, { alpha: gh.alpha * u, tintCol: gh.color }); }
    for (const st of fx.streaks) { const u = st.life / st.max; g.globalAlpha = u; g.strokeStyle = st.color; g.lineWidth = st.w * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(st.x0, st.y0); g.lineTo(st.x1, st.y1); g.stroke(); }
    g.globalAlpha = 1;
    // fighters (a grabbed fighter circles around the grabber: behind, then in front)
    const order = [...game.fighters].sort((a, b) => (ARENA.depth ? a.z - b.z : 0) || this.depth(a) - this.depth(b));
    drawSakura(g, game, 0);
    drawLiaFx(g, fx.lia, 0);
    if (game.cine && game.cine.kind === 'chloeStones') drawChloeBack(g, game.cine);
    if (game.cine && game.cine.kind === 'chloeOcean') drawOcean(g, game.cine, false);
    if (game.cine && game.cine.kind === 'bramWhistle') drawBramCine(g, game.cine, false);
    if (game.cine && game.cine.kind === 'eggiLullaby') drawEggiCine(g, game.cine, false);
    if (game.cine && game.cine.kind === 'sallyAbduct') drawSallyCine(g, game.cine, false, drawFighter);
    if (!game.cine) drawRifts(g, game, t);
    if (game.cine && game.cine.kind === 'bramSharks') drawBeachCine(g, game.cine, false, drawFighter);
    if (!game.cine) drawBeachWaves(g, game, false, t);
    this.pets.draw(g);
    for (const f of order) this.row(g, f, alpha);
    // effecten en projectielen gebruiken platte simulatiecoördinaten: schuif ze mee met de rij
    g.save(); if (ARENA.depth) g.translate(0, order.reduce((s, f) => s + offY(f.x, f.z), 0) / order.length);
    if (!game.cine) for (const c of game.scars || []) drawSallyCar(g, c, t);
    if (!game.cine) drawBeachWaves(g, game, true, t);
    if (game.cine && game.cine.kind === 'bramSharks') drawBeachCine(g, game.cine, true, drawFighter);
    if (game.cine && game.cine.kind === 'sallyAbduct') drawSallyCine(g, game.cine, true, drawFighter);
    if (game.cine && game.cine.kind === 'chloeOcean') drawOcean(g, game.cine, true);
    if (game.cine && game.cine.kind === 'bramWhistle') drawBramCine(g, game.cine, true);
    if (game.cine && game.cine.kind === 'eggiLullaby') drawEggiCine(g, game.cine, true);
    if (hound) this.hounds(g, hound);
    this.hoop(g, game); this.balls(g, game); this.vballs(g, game); if (ult) this.ultFx(g, ult);
    this.vhoops(g, game);
    if (fat) this.fatalityFx(g, fat);
    for (const f of game.fighters) if (f.act && f.act.type === 'ase' && f.act.kind === 'grabFeet' && f.act.phase === 'swing') this.throwArrow(g, f);
    if (game.state === 'entrance' && game.entrance.warden && game.entrance.kind !== 'sakura') this.warden(g, game.entrance);
    this.liyaFx(g, game);
    for (const f of game.fighters) this.gumLines(g, f);
    for (const T of game.tethers) this.tether(g, T);
    for (const c of fx.clones) drawFighter(g, game.cine ? game.cine.att.id : 'kage', 'idle', t, c.x, c.y, c.dir, { alpha: c.alpha, ghost: true });
    // projectiles
    for (const p of game.proj) { if (p.kind === 'bullet') { this.bullet(g, p); continue; } if (p.kind === 'gum') { this.gumTip(g, p); continue; } if (p.kind === 'card') { this.cardProj(g, p); continue; } g.save(); g.translate(p.x, p.y); g.rotate(p.spin); R(g, -5, -1, 10, 2, '#dfe6f5'); R(g, -1, -5, 2, 10, '#9fb0d6'); g.restore(); R(g, p.x - p.dir * 12, p.y - 1, 8, 2, 'rgba(120,180,255,.5)'); }
    // melee swoosh
    for (const f of game.fighters) if (f.act && f.act.type === 'move' && f.act.phase === 1 && f.act.scythe === undefined && f.act.box && f.id !== 'mischa' && f.id !== 'taiga' && f.id !== 'kael' && f.id !== 'emco' && f.id !== 'lala' && f.id !== 'lia' && f.id !== 'sally' && f.id !== 'abi' && f.id !== 'vaa' && f.id !== 'paula' && f.id !== 'taiga' && !isAya(f.id) && !(f.id === 'bram' && f.costume) && !(f.shop && f.shop.replaceFx) && !f.vfxOn) this.swoosh(g, f);
    // cinematic cards + gum strands (Royal Straight Flush)
    for (const st of fx.gums) this.strand(g, st);
    for (const c of fx.cards) this.cineCard(g, c);
    // Kael: sword arcs and the green wind rings of the aerial slam
    drawVfx(g, fx);
    for (const a of fx.arcs) { const u = a.life / a.max, k = Math.min(1, (1 - u) * 2.2); g.save(); g.translate(a.x, a.y); g.scale(a.dir, 1); g.globalAlpha = Math.min(1, u * 1.8); g.strokeStyle = a.color; g.lineWidth = a.w; g.beginPath(); g.arc(0, 0, a.r, a.a0, a.a0 + (a.a1 - a.a0) * k, a.a1 < a.a0); g.stroke(); g.restore(); }
    for (const s of fx.swirls) { const u = 1 - s.life / s.max; g.globalAlpha = 1 - u; g.strokeStyle = s.c1 || '#5fe39a'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(s.x, s.y, s.r * (0.6 + u), s.r * 0.28 * (0.6 + u), -0.12, u * 6, u * 6 + 5); g.stroke(); g.strokeStyle = s.c2 || '#eafff2'; g.lineWidth = 1; g.beginPath(); g.ellipse(s.x, s.y + 4, s.r * (0.5 + u), s.r * 0.22, 0.1, u * 9, u * 9 + 3); g.stroke(); }
    g.globalAlpha = 1;
    // fx
    for (const r of fx.rings) { const u = 1 - r.life / r.max; g.globalAlpha = 1 - u; g.strokeStyle = r.color; g.lineWidth = r.w; g.beginPath(); g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * u, 0, 7); g.stroke(); }
    for (const s of fx.slashes) { const u = s.life / s.max; g.globalAlpha = u; g.strokeStyle = s.color; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x - Math.cos(s.ang) * s.len / 2, s.y - Math.sin(s.ang) * s.len / 2); g.lineTo(s.x + Math.cos(s.ang) * s.len / 2, s.y + Math.sin(s.ang) * s.len / 2); g.stroke(); }
    g.globalAlpha = 1;
    for (const p of fx.parts) { if (p.puff) { const k = p.life / p.max; g.globalAlpha = Math.max(0, Math.min(0.75, k)); g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.size * (1.9 - k), 0, 7); g.fill(); g.globalAlpha = 1; continue; } g.globalAlpha = Math.max(0, p.life / p.max); R(g, p.x, p.y, p.size, p.size, p.color); }
    for (const h of fx.hearts) { const u = h.t / h.life; g.globalAlpha = 1 - u; this.heart(g, h.x, h.y - u * 8, 6 + u * 10); }
    g.globalAlpha = 1;
    this.cos.draw(g);
    if (!game.cine) { this.vfx.draw(g); this.scy.draw(g); }
    drawSallyFx(g, fx);
    drawAbiFx(g, fx.abi); for (const f of game.fighters) if (f.id === 'mischa') drawMischaSnow(g, f, f.x, f.y); drawMischaFx(g, fx.mischa, game.mwaves);
    drawVaaFx(g, fx.vaa);
    drawAyaFx(g, fx.aya);
    drawPaulaFx(g, fx.paula);
    drawElFx(g, fx.el);
    drawNeoWorld(g, game.fighters, this.t, game);
    drawBeachFx(g, fx);
    drawSakura(g, game, 1);
    drawLiaFx(g, fx.lia, 1);
    if (!game.cine) drawWaves(g, game.waves || []);
    if (game.cine && game.cine.kind === 'sakura') drawLiaOverlay(g, { t: game.cine.t + 1 });
    if (game.cine && game.cine.kind === 'liaElbow') drawLiaOverlay(g, game.cine);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const tx of fx.texts) { const u = tx.life / tx.max, pop = tx.pop ? 1 + Math.max(0, 0.5 - (1 - u) * 2) : 1; g.save(); g.translate(Math.round(tx.x), Math.round(tx.y)); g.rotate(tx.rot); g.globalAlpha = Math.min(1, u * 2); g.font = `bold ${Math.round(tx.size * pop)}px monospace`; g.fillStyle = '#000'; g.fillText(tx.str, 1, 1); g.fillStyle = tx.color; g.fillText(tx.str, 0, 0); g.restore(); }
    g.restore();
    g.restore();
    // screen layers
    if (game.state === 'entrance' && game.entrance.kind === 'spotlight') this.spotlight(g, game, cam);
    if (fx.tint.a > 0.01) { g.globalAlpha = fx.tint.a; g.fillStyle = fx.tint.color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (game.cine) { const gr = g.createRadialGradient(W / 2, H / 2, 70, W / 2, H / 2, 260); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); R(g, 0, 0, W, 18, '#000'); R(g, 0, H - 18, W, 18, '#000'); }
    for (const s of fx.sigils) this.sigil(g, s);
    if (fx.flash) { g.globalAlpha = Math.min(1, fx.flash.a); g.fillStyle = fx.flash.color; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (fx.banner) this.banner(g, fx.banner);
    drawLiaFx(g, fx.lia, 2);
    if (game.cine && game.cine.kind === 'chloeStones') drawChloeOver(g, game.cine);
    if (fat) this.fatalityText(g, fat);
    if (game.cine && game.cine.kind === 'ayaFatality') drawAyaStars(g, game.cine);
    if (ult) this.ultText(g, ult);
    if (game.state === 'entrance' && game.entrance.kind === 'spotlight') this.spotName(g, game.entrance);
    if (game.state === 'countdown') { const n = Math.ceil(game.countdown); g.textAlign = 'center'; g.font = 'bold 40px monospace'; g.fillStyle = '#000'; g.fillText(game.countdown > 0.7 ? String(n) : 'FIGHT!', W / 2 + 2, 112); g.fillStyle = '#ff2a3d'; g.fillText(game.countdown > 0.7 ? String(n) : 'FIGHT!', W / 2, 110); }
    if (game.state === 'fight' && game.time < 0.9 + 2.2) { /* go-flash */ }
  }
  /* ---- Liya: sakura tree + petals, ropes, toy cars, giant Titan finisher ---- */
  liyaFx(g, game) {
    const E = game.entrance;
    if (game.state === 'entrance' && E && E.kind === 'sakura' && !E.tree.gone) { drawSakuraTree(g, E.tree.x, E.tree.y, E.tree.grow, E.tree.bloom, this.t, E.tree.fade); }
    if (E && E.kind === 'sakura') for (const q of E.petals) { g.globalAlpha = Math.min(1, q.life); g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), 3, 2); } g.globalAlpha = 1;
    for (const c of game.cars) { g.save(); g.globalAlpha = c.life < 2 ? Math.max(0.2, c.life / 2) : 1; drawToyCar(g, c.x, c.y, c.scale, c.dir, c.rot, c.hurt); g.restore(); }
    for (const f of game.fighters) { const R = f.liya && f.liya.rope; if (R && R.ext > 0) this.rope(g, R); }
    this.liyaSwings(g, game);
    const C = game.cine; if (C && C.kind === 'titanExecution') this.titanExec(g, C, game);
  }
  liyaSwings(g, game) {
    if (game.lhits) for (const h of game.lhits) { if (h.t === undefined) h.t = this.t; VFX.hit(g, h.x, h.y, h.dir, h.n, (this.t - h.t) / (h.n === 4 ? 0.3 : 0.2)); }
    if (game.lhits) game.lhits = game.lhits.filter((h) => this.t - h.t < 0.35);
    const list = this.lv || (this.lv = []);
    for (const f of game.fighters) {
      if (f.id !== 'liya') continue; const a = (f.pose && f.pose.anim) || f.anim, hidden = f.pose && f.pose.hidden;
      if (a !== f._va) { f._va = a; const w = !hidden && VFX.SWINGS[a]; if (w) list.push({ f, w, a, t: this.t + (a === 'tSlam' ? 0 : a[0] === 't' ? 0.1 : 0.07), dir: f.dir, dust: a === 'tSlam' }); }
    }
    this.lv = list.filter((e) => this.t - e.t < (e.dust ? 0.75 : 0.45));
    this.titanAura(g, game);
    for (const e of this.lv) {
      const u = (this.t - e.t) / (e.dust ? 0.4 : 0.26); if (u < 0) continue; const [r, a0, a1, h, fx, col] = e.w, x = e.f.x + e.dir * fx;
      if (e.a && e.a[0] === 't') { this.titanSwing(g, e, this.t - e.t); continue; }
      if (u < 1) { VFX.arc(g, x, e.f.y - h, e.dir, r, a0, a1, u, col); VFX.star(g, x + e.dir * r * 0.85, e.f.y - h, r * 0.3, u * 1.2, col); }
      if (e.dust) VFX.dust(g, e.f.x + e.dir * 60, e.f.y, 80, (this.t - e.t) / 0.45);
    }
  }
  titanAura(g, game) {                                       // stoom, gloeiende ogen en treffer-ontploffing; alleen tekenen
    const px = (c, x, y, s) => { g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); };
    for (const f of game.fighters) {
      if (f.id !== 'liya' || !f.liya || f.liya.form !== 'titan' || f.liya.xf || f.pose) continue;
      for (let i = 0; i < 16; i++) { const q = (this.t * (0.55 + (i % 4) * 0.1) + i * 0.137) % 1; g.globalAlpha = 0.45 * (1 - q); px(i % 3 ? '#f4efe6' : '#ffb59a', f.x + ((i * 37) % 52) - 26 + Math.sin(q * 6 + i) * 4, f.y - 30 - ((i * 23) % 80) - q * 40, 3 + Math.round(q * 6)); }
      g.globalAlpha = 0.35 + 0.15 * Math.sin(this.t * 9); px('#ff2a2a', f.x + f.dir * 9, f.y - 137, 7); g.globalAlpha = 1; px('#fff2b0', f.x + f.dir * 9, f.y - 137, 2);
    }
    game.thits = (game.thits || []).filter((h) => { if (h.t === undefined) h.t = this.t; return this.t - h.t < 0.28; });
    for (const h of game.thits) {
      const u = (this.t - h.t) / 0.28; g.globalAlpha = 1 - u * u;
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.2, len = (i % 2 ? 26 : 44) * (0.4 + u); for (let d = len * u; d < len; d += 3) px(d > len * 0.7 ? '#ff7a2a' : '#fff3c4', h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, d > len * 0.7 ? 3 : 5); }
      if (u < 0.3) px('#ffffff', h.x, h.y, 22);
    }
    g.globalAlpha = 1;
  }
  titanSwing(g, e, t) {                                       // pixel-smear van de vuist; bij de slam ook schokgolf, scheuren en rotsen
    if (t < 0) return;
    const [r, a0, a1, h, fx] = e.w, d = e.dir, cx = e.f.x + d * fx, cy = e.f.y - h;
    const px = (c, x, y, s) => { g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); };
    const u = Math.min(1, t / 0.1), fade = Math.max(0, 1 - Math.max(0, t - 0.1) / 0.18);
    if (fade > 0) {
      for (let i = 0, n = Math.ceil(r * Math.abs(a1 - a0) / 3); i <= n; i++) { const k = i / n, a = a0 + (a1 - a0) * u * k; g.globalAlpha = fade * (0.25 + 0.75 * k);
        for (const [dr, c, s] of [[0, '#fff8e0', 4], [-6, '#ffb45a', 6], [-13, '#e0442a', 7], [-20, '#7a1420', 5]]) px(c, cx + d * Math.cos(a) * (r + dr * k), cy + Math.sin(a) * (r + dr * k), Math.max(2, Math.round((s + (r > 80 ? 3 : 1)) * k))); }
      const a = a0 + (a1 - a0) * u; g.globalAlpha = fade;
      for (let i = 0; i < 5; i++) px('#ffffff', cx + d * (Math.cos(a) * r - i * 9 - 4), cy + Math.sin(a) * r + (i - 2) * 7, 3);
    }
    if (e.dust) {
      const q = t / 0.75, gx = e.f.x + d * 52, gy = e.f.y; g.globalAlpha = Math.max(0, 1 - q);
      for (const side of [-1, 1]) {
        const w = 14 + Math.sqrt(q) * 100;
        px('#fff', gx + side * w, gy - 4, 6); px('#ffd08a', gx + side * (w - 7), gy - 7, 8); px('#c9b8a0', gx + side * (w - 16), gy - 5, 10);
        for (let i = 1; i < 9; i++) px('#1d1015', gx + side * i * 8, gy + ((i % 2) * 3), 4);            // scheur
      }
      for (let i = 0; i < 9; i++) { const vx = (i - 4) * 26, y = gy - (150 + (i % 3) * 50) * t + 330 * t * t; if (y < gy) { px('#3a2c24', gx + vx * t * 2, y, 8 - (i % 3)); px('#a08a70', gx + vx * t * 2 - 1, y - 1, 4); } }
    }
    g.globalAlpha = 1;
  }
  rope(g, R) {
    const u = Math.min(1, R.ext), x1 = R.hx + (R.tx - R.hx) * u, y1 = R.hy + (R.ty - R.hy) * u;
    VFX.cable(g, R.hx, R.hy + 6, x1, y1, this.t);
    if (u >= 1) VFX.star(g, x1, y1, 9, (this.t * 3) % 1, '#dfe6f0');
    const a = Math.atan2(y1 - R.hy, x1 - R.hx); g.save();
    for (let i = 0; i < 7; i++) { const q = (this.t * 4 + i / 7) % 1; g.globalAlpha = 0.8 * (1 - q); g.fillStyle = i % 2 ? '#ffffff' : '#c9d3e0'; g.beginPath(); g.arc(R.hx - Math.cos(a) * q * 26, R.hy + 8 - Math.sin(a) * q * 26 + Math.sin(i * 9) * q * 7, 1.5 + q * 4.5, 0, 7); g.fill(); }
    g.restore();
  }
  titanExec(g, C, game) {
    const o = C.o; if (!o || o.gscale === undefined) return; const T = C.t, rope = C.att.liya.rope;
    if (o.beam > 0) { const u = o.beam / 0.5; g.save(); g.globalAlpha = u; for (const [c, w] of [['#ffb830', 46], ['#ffe98a', 24], ['#ffffff', 9]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(o.gx + 14, -300); for (let i = 1; i < 9; i++) g.lineTo(o.gx + Math.sin(i * 7 + this.t * 60) * 16, -300 + (o.gy + 300) * i / 8); g.stroke(); } g.restore(); }
    for (const c of o.cracks) { g.strokeStyle = '#0c0807'; g.globalAlpha = Math.min(1, c.life); for (let k = -3; k <= 3; k++) { g.lineWidth = 2.5 - Math.abs(k) * 0.5; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + k * 14, c.y + 4 + (k & 1) * 4); g.lineTo(c.x + k * 24, c.y + 2 + Math.abs(k) * 3); g.stroke(); } } g.globalAlpha = 1;
    if (o.impact > 0) { g.save(); g.fillStyle = o.impact > 0.12 ? '#ffffff' : '#c4101e'; g.fillRect(-500, -500, W + 1000, H + 1000); g.restore(); }
    if (o.fade < 1) { g.save(); g.translate(o.gx, o.gy); if (o.rot) g.rotate(o.rot); g.translate(-o.gx, -o.gy); drawGiant(g, o.ganim, o.ganimT, o.gx, o.gy, o.gdir, { scale: o.gscale, alpha: 1 - o.fade, tintCol: o.impact > 0 ? '#0a0406' : null, cut: (o.noArm ? 'a' : '') + (o.noHead ? 'h' : '') }); g.restore(); o.info = giantInfo(o.ganim, o.ganimT) || o.info; }
    for (const r of o.rocks) { g.save(); g.translate(r.x, r.y); g.rotate(r.rot); for (const [c, k] of [['#1d1613', 1.2], ['#7b6d62', 1], ['#a6978a', 0.5]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047, q = r.r * k * (0.7 + ((i * 37) % 5) / 8); g.lineTo(Math.cos(a) * q, Math.sin(a) * q - (k < 1 ? r.r * 0.25 : 0)); } g.fill(); } g.restore(); }
    o.trail.forEach((p, i) => { if (!i) return; const q = o.trail[i - 1], u = i / o.trail.length; g.lineCap = 'round'; for (const [c, w] of [['#3a6ea8', 9], ['#bfe6ff', 4], ['#ffffff', 1.5]]) { g.globalAlpha = u * 0.85; g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke(); } }); g.globalAlpha = 1;
    for (const q of o.pieces || []) drawGiantPiece(g, q.k, q.x, q.y, q.rot, o.gdir, o.gscale * (1 - o.fade * 0.6));
    if (rope && rope.ext > 0) this.rope(g, rope);
    for (const b of o.blood) { g.globalAlpha = Math.min(1, b.life * 2); g.strokeStyle = '#a80f1c'; g.lineWidth = b.s; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); g.stroke(); } g.globalAlpha = 1;
    for (const k of o.cuts) { const u = k.t / 0.45, len = k.len * Math.min(1, u * 5); g.save(); g.translate(k.x, k.y); g.rotate(k.ang); g.globalAlpha = 1 - u * u; for (const [c, w] of [['#c4101e', 9], ['#ffffff', 4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-len, 0); g.lineTo(0, -w * (1 - u)); g.lineTo(len, 0); g.lineTo(0, w * (1 - u)); g.fill(); } g.restore(); VFX.star(g, k.x, k.y, 24, u * 1.6); }
    if (o.splats && o.splats.length) { g.save(); g.setTransform(this.ss, 0, 0, this.ss, 0, 0); for (const q of o.splats) if (q.t >= 0) VFX.splat(g, q.x, q.y, q.r, q.seed, q.t); g.restore(); }
    if (o.crash !== undefined) { VFX.dust(g, o.gx - o.gdir * 80, o.gy, 190, o.crash / 1.3); }
  }
  vael(g, t) {
    const a = Math.max(0, Math.sin(t * 0.35)) * 0.22; if (a < 0.01) return;
    g.globalAlpha = a; g.fillStyle = '#05020a'; g.beginPath(); g.moveTo(228, 120); g.lineTo(240, 40); g.lineTo(252, 120); g.lineTo(264, 150); g.lineTo(216, 150); g.fill();
    g.globalAlpha = a * 3.5; R(g, 235, 62, 3, 2, '#ff2a3d'); R(g, 243, 62, 3, 2, '#ff2a3d'); g.globalAlpha = 1;
  }
  /* ---- Venom: aura, hoops, balls, spotlight, giant finisher scene ---- */
  venomGlow(g, f, x, cy, bh) { const sk = f.costume ? '#3dff86' : '#ff3a4a', k = 0.5 + 0.5 * Math.sin(this.t * 18); g.globalAlpha = 0.16 + 0.1 * k; g.fillStyle = sk; g.beginPath(); g.ellipse(x, cy, 13 + k * 2, bh / 2 + 6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  vballs(g, game) {
    for (const b of game.vballs) { const al = b.fade > 0 ? Math.max(0, b.fade / 0.3) : 1; g.globalAlpha = al; const r = b.r;
      g.fillStyle = b.color; g.globalAlpha = al * 0.35; g.beginPath(); g.arc(b.x, b.y, r + 3, 0, 7); g.fill(); g.globalAlpha = al; this.ball(g, b.x, b.y, r, b.spin); }
    g.globalAlpha = 1;
  }
  /** Venom's hoops: 1x for J/H/U, 3x for the Ultimate Dunk. Pole base (px, baseY), rim centre (rimX, rimY), s = side the rim extends to. */
  vhoops(g, game) {
    for (const h of game.vhoops) {
      const k = h.scale, s = h.s, ap = Math.min(1, (game.time - h.born) / (h.apT || 0.3)), e = ap * ap * (3 - 2 * ap), fade = h.dying > 0 ? Math.min(1, h.dying / 0.3) : 1;
      const rim = h.color, bx = h.px + s * 11 * k, rx = h.rimX, ry = h.rimY, sh = h.net > 0 ? Math.sin(h.net * 40) * 2.5 * k * Math.min(1, h.net / 0.4) : 0;
      g.save(); g.globalAlpha = fade;
      if (h.pole) { g.save(); g.translate(h.px, h.baseY); g.scale(1, e); R(g, -1.5 * k, -(h.baseY - ry) - 6 * k, 3 * k, h.baseY - ry + 6 * k, '#6b6878'); R(g, -4 * k, -2 * k, 9 * k, 2 * k, '#3b3848'); g.restore(); }
      g.globalAlpha = fade * e;
      if (h.pole) R(g, Math.min(h.px, bx), ry - 5 * k, Math.abs(bx - h.px), 2 * k, '#6b6878');
      R(g, bx - 1.5 * k, ry - 18 * k, 3 * k, 24 * k, '#f1f1f4'); R(g, bx - 1.5 * k, ry - 6 * k, 3 * k, 8 * k, h.acc);
      if (!h.pole) { g.globalAlpha = fade * e * 0.5; R(g, bx - 3 * k, ry - 18 * k, 6 * k, 24 * k, h.color); g.globalAlpha = fade * e; }
      g.strokeStyle = rim; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(rx - 10 * k, ry); g.lineTo(rx + 10 * k, ry); g.stroke();
      g.strokeStyle = '#e9e9f0'; g.lineWidth = 0.7 * k; g.globalAlpha = fade * e * 0.9;
      for (let i = 0; i <= 4; i++) { const u = i / 4; g.beginPath(); g.moveTo(rx - 9 * k + 18 * k * u, ry + 1); g.lineTo(rx - 5 * k + 10 * k * u + sh, ry + 13 * k); g.stroke(); }
      g.beginPath(); g.moveTo(rx - 7 * k, ry + 6 * k); g.lineTo(rx + 7 * k, ry + 6 * k); g.moveTo(rx - 6 * k + sh * 0.5, ry + 10 * k); g.lineTo(rx + 6 * k + sh * 0.5, ry + 10 * k); g.stroke();
      if (h.flash > 0) { g.globalAlpha = h.flash * 0.7; g.fillStyle = '#fff'; g.beginPath(); g.arc(rx, ry + 4 * k, (12 + (1 - h.flash) * 10) * k, 0, 7); g.fill(); g.globalAlpha = h.flash * 0.4; g.fillStyle = h.color; g.beginPath(); g.arc(rx, ry + 4 * k, (18 + (1 - h.flash) * 22) * k, 0, 7); g.fill(); }
      if (ap < 1) { g.globalAlpha = (1 - ap) * 0.8; g.fillStyle = h.colorL; for (let i = 0; i < 8; i++) R(g, rx + Math.sin(i * 2.3 + this.t * 30) * 14 * k, ry + Math.cos(i * 1.7 + this.t * 25) * 12 * k, 2, 2, h.colorL); }
      g.restore();
    }
    g.globalAlpha = 1;
  }
  /** THE SPOTLIGHT: darkness with a pixel-stepped light pool on the (still empty) spot + tinted beam */
  spotlight(g, game, cam) {
    const E = game.entrance, d = E.dark; if (d <= 0.01) return;
    const z = cam.zoom, sx = (E.spot.x - cam.x) * z + W / 2, sy = (E.spot.y - cam.y) * z + H / 2, b = E.beam, col = E.color;
    g.save(); g.fillStyle = '#02010a';
    const radii = [118, 88, 62, 40]; // stepped bands (pixel look): each layer darkens everything outside its ellipse
    for (const rx of radii) {
      g.globalAlpha = d / radii.length;
      g.beginPath(); g.rect(0, 0, W, H);
      if (b > 0.01) g.ellipse(sx, sy - 6 * z, rx * z * (0.35 + 0.65 * b), rx * 0.3 * z * (0.35 + 0.65 * b), 0, 0, Math.PI * 2, true);
      g.fill('evenodd');
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { g.globalAlpha = b * (0.06 + i * 0.025); g.fillStyle = col; const w0 = 6 + i * 3, w1 = 24 + i * 9; g.beginPath(); g.moveTo(sx - w0 * z, 0); g.lineTo(sx + w0 * z, 0); g.lineTo(sx + w1 * z, sy); g.lineTo(sx - w1 * z, sy); g.fill(); }
    for (let i = 0; i < 4; i++) { g.globalAlpha = b * (0.10 + i * 0.05); g.fillStyle = i > 2 ? '#ffffff' : col; g.beginPath(); g.ellipse(sx, sy, (44 - i * 9) * z, (10 - i * 2) * z, 0, 0, 7); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  spotName(g, E) {
    const a = E.name; if (a <= 0.01) return; const T = E.nameT, n = 'VENOM', shown = Math.min(5, Math.floor(T / 0.11) + 1), pop = Math.max(0, 1 - T / 0.5);
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 58px monospace'; const sp = 38, x0 = W / 2 - (n.length - 1) * sp / 2;
    for (let i = 0; i < shown; i++) { const k = Math.max(0, 1 - (T - i * 0.11) / 0.25), sc = 1 + k * 0.8, sh = k * (Math.random() - 0.5) * 4; g.save(); g.translate(x0 + i * sp + sh, 60 + sh); g.scale(sc, sc); g.lineWidth = 9; g.strokeStyle = '#06020a'; g.strokeText(n[i], 0, 0); g.shadowColor = E.color; g.shadowBlur = 18; g.fillStyle = E.colorL; g.fillText(n[i], 0, 0); g.shadowBlur = 0; g.fillStyle = E.color; g.fillText(n[i], 0, 3); g.restore(); }
    g.globalAlpha = a * 0.9; g.font = 'bold 9px monospace'; g.fillStyle = E.colorL; g.fillText('THE DUNK QUEEN', W / 2, 96); void pop;
    g.restore();
  }
  ultFx(g, C) {
    const o = C.o, sk = C.att.costume ? ['#3dff86', '#c2ffd8'] : ['#ff3a4a', '#ffb0b8'];
    if (o.ball) { const b = o.ball; g.globalAlpha = 0.25; g.fillStyle = sk[0]; g.beginPath(); g.arc(b.x, b.y, b.r + 8 + Math.sin(this.t * 30) * 2, 0, 7); g.fill(); g.globalAlpha = 0.5; g.beginPath(); g.arc(b.x, b.y, b.r + 4, 0, 7); g.fill(); g.globalAlpha = 1; this.ball(g, b.x, b.y, b.r, this.t * 12); }
    if (o.shock) { const s = o.shock, u = Math.min(1, s.t / 0.9); g.globalAlpha = 1 - u; g.strokeStyle = sk[1]; g.lineWidth = 6 * (1 - u) + 1; g.beginPath(); g.arc(s.x, s.y, 10 + u * 520, 0, 7); g.stroke(); g.strokeStyle = sk[0]; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, 10 + u * 420, 0, 7); g.stroke(); g.globalAlpha = 1; }
  }
  ultText(g, C) {
    const o = C.o, sk = C.att.costume ? ['#3dff86', '#c2ffd8', '#04190c'] : ['#ff3a4a', '#ffb0b8', '#1c0003'];
    if (o.words.you >= 0) {
      const f = o.words.you, sc = 1 + Math.max(0, 0.35 - f) * 6, al = Math.min(1, f * 10, (16.0 - C.t) * 4), sh = f < 0.7 ? (Math.random() - 0.5) * (7 - f * 8) : (Math.random() - 0.5) * 1.2;
      g.save(); g.translate(W / 2 + sh, 112 + sh); g.scale(sc, sc); g.globalAlpha = Math.max(0, Math.min(1, al)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 92px monospace'; g.lineJoin = 'round';
      for (const [txt, yy] of [['YOU GOT', -42], ['SHIT ON', 44]]) {
        g.shadowColor = '#ff1a1a'; g.shadowBlur = 24; g.lineWidth = 14; g.strokeStyle = '#150002'; g.strokeText(txt, 0, yy); g.shadowBlur = 0;
        const gr = g.createLinearGradient(0, yy - 40, 0, yy + 40); gr.addColorStop(0, '#ff4a4a'); gr.addColorStop(0.5, '#e01418'); gr.addColorStop(1, '#8a0810'); g.fillStyle = gr; g.fillText(txt, 0, yy);
        g.lineWidth = 2; g.strokeStyle = '#ffc0c0'; g.strokeText(txt, 0, yy - 1);
      }
      g.restore(); g.globalAlpha = 1;
    }
    if (o.words.wins >= 0) {
      const f = o.words.wins, sc = 1 + Math.max(0, 0.4 - f) * 3, al = Math.min(1, f * 5, (19.6 - C.t) * 4);
      g.save(); g.translate(W / 2, 112); g.scale(sc, sc); g.globalAlpha = Math.max(0, Math.min(1, al)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 60px monospace'; g.lineWidth = 11; g.strokeStyle = sk[2]; g.lineJoin = 'round'; g.strokeText('VENOM WINS', 0, 0);
      g.shadowColor = sk[0]; g.shadowBlur = 20; g.fillStyle = sk[1]; g.fillText('VENOM WINS', 0, 0); g.shadowBlur = 0; g.fillStyle = sk[0]; g.fillText('VENOM WINS', 0, 4); g.restore(); g.globalAlpha = 1;
    }
  }
  /* ---- Ase: hoop, balls, throw arrow ---- */
  ball(g, x, y, r, spin, glow) {
    if (glow) { g.globalAlpha = 0.35; g.fillStyle = '#7dffa0'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = '#e8812c'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#f6a85a'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, 7); g.fill();
    g.strokeStyle = '#3a1c0c'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x - Math.cos(spin) * r, y - Math.sin(spin) * r); g.lineTo(x + Math.cos(spin) * r, y + Math.sin(spin) * r); g.stroke();
  }
  balls(g, game) {
    for (const b of game.balls) { if (b.state === 'net' && !game.hoop) continue; g.globalAlpha = Math.min(1, b.life > 0 ? b.life * 3 : 1); this.ball(g, b.x, b.y, 4, b.spin || 0, b.glow); g.globalAlpha = 1; }
  }
  hoop(g, game) {
    const h = game.hoop; if (!h) return;
    const ap = Math.min(1, (game.time - h.born) / 0.35), fade = h.dying > 0 ? Math.min(1, h.dying / 0.3) : 1, sp = h.kind === 'special';
    const rim = h.gold ? '#ffd46a' : sp ? '#7dffa0' : '#e8812c', s = h.side, k = ap * ap * (3 - 2 * ap);
    g.save(); g.globalAlpha = fade; g.translate(h.x, h.y); g.scale(1, k); g.translate(0, 0);
    if (sp) { const p = 0.5 + 0.5 * Math.sin(this.t * 8); g.globalAlpha = fade * (0.12 + 0.1 * p); g.fillStyle = '#7dffa0'; g.beginPath(); g.arc(s * 22, -ASE_RIM, 22 + p * 3, 0, 7); g.fill(); g.globalAlpha = fade; }
    R(g, -1, -ASE_RIM - 6, 3, ASE_RIM + 6, '#6b6878'); R(g, -4, -2, 9, 2, '#3b3848');                              // pole + foot
    R(g, Math.min(0, s * 11), -ASE_RIM - 5, Math.abs(s * 11), 2, '#6b6878');                                     // arm
    R(g, s * 11 - 1, -ASE_RIM - 18, 3, 24, '#f1f1f4'); R(g, s * 11 - 1, -ASE_RIM - 6, 3, 8, '#c4101e');           // backboard
    g.restore(); g.save(); g.globalAlpha = fade;
    const rx = h.rimX, ry = h.rimY, sh = h.rimShake > 0 ? Math.sin(h.rimShake * 90) * 1.2 : 0;
    g.strokeStyle = rim; g.lineWidth = 2; g.beginPath(); g.moveTo(h.x + s * 12, ry + sh); g.lineTo(h.x + s * 32, ry + sh); g.stroke();
    const sw = h.net > 0 ? Math.sin(h.net * 40) * 2.5 * (h.net / 0.45) : 0;                                         // net
    g.strokeStyle = '#e9e9f0'; g.lineWidth = 0.7; g.globalAlpha = fade * 0.9;
    for (let i = 0; i <= 4; i++) { const u = i / 4, x0 = rx - 9 + 18 * u; g.beginPath(); g.moveTo(x0, ry + 1); g.lineTo(rx - 5 + 10 * u + sw, ry + 13); g.stroke(); }
    g.beginPath(); g.moveTo(rx - 7, ry + 6); g.lineTo(rx + 7, ry + 6); g.moveTo(rx - 6 + sw * 0.5, ry + 10); g.lineTo(rx + 6 + sw * 0.5, ry + 10); g.stroke();
    if (h.flash > 0) { g.globalAlpha = h.flash * 0.7; g.fillStyle = '#fff'; g.beginPath(); g.arc(rx, ry + 4, 12 + (1 - h.flash) * 10, 0, 7); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  throwArrow(g, f) {
    const a = f.act, x = f.x, y = f.y - 66, bl = Math.floor(this.t * 6) % 2;
    g.save(); g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const sd of [-1, 1]) { const on = a.dirSel === sd; g.fillStyle = on ? (bl ? '#ffffff' : '#7dffa0') : '#4a4658'; g.beginPath(); g.moveTo(x + sd * 30, y); g.lineTo(x + sd * 18, y - 6); g.lineTo(x + sd * 18, y + 6); g.fill(); }
    g.fillStyle = '#fff'; g.lineWidth = 2.5; g.strokeStyle = '#000'; g.strokeText('U = THROW', x, y - 14); g.fillText('U = THROW', x, y - 14); g.restore();
  }
  /* ---- FATALITY visuals ---- */
  greenMoon(g, C) {
    const o = C.o, m = o.moon || 0; if (m <= 0) return;
    const x = 240, y = 215 - 160 * m, r = 96;
    g.save();
    for (let i = 6; i > 0; i--) { g.globalAlpha = 0.07 * m; g.fillStyle = '#9dffb8'; g.beginPath(); g.arc(x, y, r + i * 14 + Math.sin(this.t * 2 + i) * 2, 0, 7); g.fill(); }
    g.globalAlpha = Math.min(1, m * 1.5); g.fillStyle = '#c9ffd6'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#8fe8a8'; for (const [dx, dy, cr] of [[-34, -24, 20], [28, 24, 26], [-10, 44, 12], [42, -30, 11], [-52, 14, 10], [6, -8, 15]]) { g.beginPath(); g.arc(x + dx, y + dy, cr, 0, 7); g.fill(); }
    g.fillStyle = '#f2fff5'; g.globalAlpha *= 0.55; g.beginPath(); g.arc(x - 20, y - 38, 22, 0, 7); g.fill(); g.restore();
    const cl = o.clouds || 0; if (cl <= 0) return;
    g.save();
    for (let i = 0; i < 11; i++) {
      const dark = i % 2 === 0, cx = ((i * 83 + this.t * (6 + (i % 3) * 3)) % 640) - 80, cy = y + 40 + ((i * 37) % 90) - 30, w = 50 + (i * 17) % 50;
      g.globalAlpha = cl * (dark ? 0.85 : 0.65); g.fillStyle = dark ? '#0f4a2a' : '#7ad99a';
      for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(cx + j * w * 0.28, cy + Math.sin(j * 1.7) * 5, w * 0.34, w * 0.17, 0, 0, 7); g.fill(); }
    }
    g.restore(); g.globalAlpha = 1;
  }
  greenAtmos(g, C) {
    const o = C.o, a = o.atmos || 0, l = o.light || 0; if (a <= 0.01) return;
    g.save(); g.globalAlpha = 0.5 * a; g.fillStyle = '#06301c'; g.fillRect(-80, -80, W + 160, H + 160);
    g.globalCompositeOperation = 'lighter'; const my = 215 - 160 * (o.moon || 0), gr = g.createRadialGradient(240, my, 10, 240, my, 120 + 520 * l);
    gr.addColorStop(0, 'rgba(150,255,185,' + (0.4 * l).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(20,120,70,0)'); g.fillStyle = gr; g.fillRect(-80, -80, W + 160, H + 160);
    for (let i = 0; i < 7; i++) { const ang = Math.PI / 2 + (i - 3) * 0.2 + Math.sin(this.t * 0.6 + i) * 0.04; g.globalAlpha = 0.07 * l; g.fillStyle = '#b8ffcc'; g.beginPath(); g.moveTo(240, my); g.lineTo(240 + Math.cos(ang - 0.05) * 600, my + Math.sin(ang - 0.05) * 600); g.lineTo(240 + Math.cos(ang + 0.05) * 600, my + Math.sin(ang + 0.05) * 600); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  fatalityFx(g, C) {
    const o = C.o, t = C.tgt, tx = t.x, ty = t.y;
    for (const c of o.chains || []) {
      const ex = tx + c.lx + (t.pose && t.pose.dx || 0), ey = ty + c.ly, p = c.p || 0; if (p <= 0) continue;
      const x1 = c.sx + (ex - c.sx) * p, y1 = c.sy + (ey - c.sy) * p, d = Math.hypot(x1 - c.sx, y1 - c.sy), n = Math.max(2, Math.floor(d / 6));
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = c.sx + (x1 - c.sx) * u, y = c.sy + (y1 - c.sy) * u + Math.sin(u * Math.PI) * (1 - p * 0.85) * 10;
        g.save(); g.translate(x, y); g.rotate(Math.atan2(y1 - c.sy, x1 - c.sx) + (i % 2 ? 1.57 : 0)); g.strokeStyle = '#06210f'; g.lineWidth = 3.2; g.beginPath(); g.ellipse(0, 0, 3.2, i % 2 ? 1.2 : 2, 0, 0, 7); g.stroke();
        g.strokeStyle = i % 3 ? '#7dffa0' : '#d8ffe0'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, 3.2, i % 2 ? 1.2 : 2, 0, 0, 7); g.stroke(); g.restore();
      }
      if (c.wrap > 0) { g.strokeStyle = '#06210f'; g.lineWidth = 4.2; g.beginPath(); g.ellipse(ex, ey, 4.5 * c.wrap, 3 * c.wrap, 0.4, 0, 7); g.stroke(); g.strokeStyle = '#9dffb8'; g.lineWidth = 2; g.beginPath(); g.ellipse(ex, ey, 4.5 * c.wrap, 3 * c.wrap, 0.4, 0, 7); g.stroke(); g.globalAlpha = 0.45 * c.wrap; g.fillStyle = '#7dffa0'; g.beginPath(); g.arc(ex, ey, 7, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    if (o.charge > 0 && o.boom <= 0 && !t.pose.hidden) {
      const cx = tx, cy = ty - 20, q = o.charge;
      g.globalAlpha = 0.25 + 0.4 * q; g.fillStyle = '#7dffa0'; g.beginPath(); g.arc(cx, cy, 10 + 22 * q + Math.sin(this.t * 40) * 2, 0, 7); g.fill();
      g.globalAlpha = 0.7; g.strokeStyle = '#e6ffe9'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const rr = (1 - ((this.t * 1.8 + i / 3) % 1)) * 70 * q + 6; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); } g.globalAlpha = 1;
    }
    if (o.boom > 0) {
      const cx = tx, cy = ty - 20, u = 1 - o.boom;
      g.globalAlpha = o.boom; g.fillStyle = '#d8ffe0'; g.beginPath(); g.arc(cx, cy, 20 + u * 200, 0, 7); g.fill(); g.fillStyle = '#7dffa0'; g.globalAlpha = o.boom * 0.7; g.beginPath(); g.arc(cx, cy, 10 + u * 280, 0, 7); g.fill(); g.globalAlpha = 1;
    }
  }
  fatalityText(g, C) {
    const o = C.o, T = C.t;
    if (o.fatal >= 0) {
      const f = o.fatal, sc = 1 + Math.max(0, 0.3 - f) * 12, al = Math.min(1, (13.2 - T) * 3), sh = f < 0.9 ? (Math.random() - 0.5) * (6 - f * 6) : 0;
      g.save(); g.translate(W / 2 + sh, 118 + sh); g.scale(sc, sc); g.globalAlpha = Math.max(0, Math.min(1, al, f * 8)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 86px monospace';
      g.shadowColor = '#ff1a1a'; g.shadowBlur = 26; g.lineWidth = 10; g.strokeStyle = '#1c0003'; g.strokeText('FATALITY', 0, 0); g.shadowBlur = 0;
      const gr = g.createLinearGradient(0, -40, 0, 40); gr.addColorStop(0, '#ff3a3a'); gr.addColorStop(0.5, '#d4101a'); gr.addColorStop(1, '#7a0610'); g.fillStyle = gr; g.fillText('FATALITY', 0, 0);
      g.lineWidth = 1.5; g.strokeStyle = '#ffb0b0'; g.strokeText('FATALITY', 0, -1); g.restore(); g.globalAlpha = 1;
    }
    if (o.wins >= 0) {
      const f = o.wins, sc = 1 + Math.max(0, 0.4 - f) * 2.5;
      g.save(); g.translate(W / 2, 214); g.scale(sc, sc); g.globalAlpha = Math.min(1, f * 4, (13.4 - T) * 4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 38px monospace';
      g.lineWidth = 7; g.strokeStyle = '#04190c'; g.strokeText('ASE WINS!', 0, 0); g.fillStyle = '#d8ffe0'; g.fillText('ASE WINS!', 0, 0); g.restore(); g.globalAlpha = 1;
    }
  }
  heart(g, x, y, s) { g.fillStyle = '#ff1a35'; g.beginPath(); g.moveTo(x, y + s * 0.35); g.bezierCurveTo(x - s * 0.9, y - s * 0.35, x - s * 0.5, y - s * 0.9, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.5, y - s * 0.9, x + s * 0.9, y - s * 0.35, x, y + s * 0.35); g.fill(); }
  depth(f) { if (f.id === 'lia' && f.act && f.act.type === 'lia') return 1; const h = f.held; return h && h.act ? (h.act.front ? 1 : -1) : 0; }
  redMoon(g, C) {
    const m = C.o.moon || 0; if (m <= 0) return;
    const x = 240, y = 210 - 118 * m, r = 62;
    g.save();
    for (let i = 5; i > 0; i--) { g.globalAlpha = 0.07 * m; g.fillStyle = '#ff1f38'; g.beginPath(); g.arc(x, y, r + i * 11, 0, 7); g.fill(); }
    g.globalAlpha = Math.min(1, m * 1.4); g.fillStyle = '#e0233a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#a80f28'; for (const [dx, dy, cr] of [[-24, -18, 14], [18, 16, 19], [-6, 30, 9], [28, -22, 8], [-34, 12, 7], [4, -6, 11]]) { g.beginPath(); g.arc(x + dx, y + dy, cr, 0, 7); g.fill(); }
    g.fillStyle = '#ff5a63'; g.globalAlpha *= 0.5; g.beginPath(); g.arc(x - 14, y - 26, 16, 0, 7); g.fill();
    g.restore();
  }
  hounds(g, C) {
    const o = C.o, t = C.tgt;
    for (const h of o.hounds || []) {
      if (h.rise <= 0) continue;
      g.save(); g.beginPath(); g.rect(-60, -200, W + 120, o.tp.y + 201); g.clip();          // they come out of / sink into the ground
      const y = h.y + (1 - h.rise) * 38;
      g.globalAlpha = 0.35 * h.rise; g.fillStyle = '#05020a'; g.beginPath(); g.ellipse(h.x, o.tp.y, 24, 4, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      blitSprite(g, houndFrame(Math.floor(h.frame), h.leap), h.x, y, h.dir, { alpha: Math.min(1, h.rise * 1.5) });
      g.restore();
    }
    const m = o.mass || 0;
    if (m > 0) {
      for (let i = 0; i < 18; i++) { const a = i * 2.4 + this.t * (3 + (i % 3)), r = 6 + (i % 5) * 4; g.globalAlpha = 0.85 * m; g.fillStyle = i % 4 === 0 ? '#6e0a1f' : '#08040b'; g.beginPath(); g.arc(t.x + Math.cos(a) * r * 1.3, t.y - 18 + Math.sin(a) * r * 0.7, 6 + (i % 4) * 2 * m, 0, 7); g.fill(); }
      g.globalAlpha = m; R(g, t.x - 8, t.y - 24, 3, 2, '#ff2138'); R(g, t.x + 6, t.y - 18, 3, 2, '#ff2138'); R(g, t.x - 1, t.y - 30, 2, 2, '#ff2138'); g.globalAlpha = 1;
    }
  }
  warden(g, E) {
    const W_ = E.warden; if (!W_.visible || W_.x < -90 || W_.y < -90 || W_.x > W + 90) return;
    blitSprite(g, wardenFrame(W_.state, E.t, W_.carry, W_.lower), W_.x, W_.y, W_.dir);
  }
  bullet(g, p) {
    const len = Math.min(34, Math.abs(p.x - p.x0));
    g.globalAlpha = 0.35; R(g, p.dir > 0 ? p.x - len : p.x, p.y - 0.5, len, 1, '#ffe9a8'); g.globalAlpha = 0.8; R(g, p.dir > 0 ? p.x - len / 3 : p.x, p.y - 0.5, len / 3, 1, '#ffd46a'); g.globalAlpha = 1;
    R(g, p.x - 2, p.y - 1, 4, 2, '#fff6d0');
  }
  /** 2.5D: schaal en hoogte per rij; bij W/S een eigen zijstap-animatie met nabeelden. */
  row(g, f, alpha) {
    if (!ARENA.depth) { this.fighter(g, f, alpha); return; }
    const x = f.px + (f.x - f.px) * alpha, floor = ARENA.platforms[0].y, off = offY(x, f.z), s = scaleZ(f.z);
    const draw = (dy, k = 1) => { g.save(); g.translate(x, floor + off + dy); g.scale(s * k, s / k); g.translate(-x, -floor); this.fighter(g, f, alpha); g.restore(); };
    if (!f.grounded && !f.dead) { g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, floor + off, 7 * s, 2 * s, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (!f.depthWalk) { draw(0); return; }
    const step = Math.sin(this.t * 22);
    for (let i = 2; i > 0; i--) { g.save(); g.globalAlpha = 0.18; drawFighter(g, f.id, 'run', f.animT, x, floor + off - f.depthWalk * i * 5, f.dir, { costume: f.costume, alpha: 0.22 / i }); g.restore(); }
    // W (weg van de camera): smal en verend; S (naar de camera): breder en zwaarder
    const was = f.anim; f.anim = 'run'; draw(-Math.abs(step) * 2, f.depthWalk < 0 ? 0.92 - 0.04 * Math.abs(step) : 1.05 + 0.04 * Math.abs(step)); f.anim = was;
  }
  fighter(g, f, alpha) {
    if (f.pose && f.pose.gone) return;                             // abducted
    if (f.sallyVoid && !f.pose) { drawSallyVictim(g, f, drawFighter, this.t); return; }
    if (f.bbSit > 0 && !f.pose && !f.dead && f.grounded && f.stun > 0) { drawBeachSit(g, f, drawFighter); return; }
    if (f.pose && f.pose.big) { drawBig(g, f, f.anim === 'chCine' ? (c, id, an, t, x, y, d, o) => drawFighter(c, id, an, t, x, y, d, { ...o, arm: chloeCineArm(t + f.chT0) }) : drawFighter); return; }
    const P = f.pose; if (P && P.hidden) return; if (f.dead && !P && !(f.pose)) { if (!(f.stocks <= 0)) return; }
    if (f.dead && f.stocks > 0 && !P) return;
    const x = f.px + (f.x - f.px) * alpha, y = f.py + (f.y - f.py) * alpha;
    let al = P && P.alpha !== undefined ? P.alpha : f.alpha;
    if (f.invuln > 0 && !f.dead && Math.floor(f.invuln * 16) % 2 && f.invuln > 0.3) al *= 0.45;
    const o = { alpha: al, note: f.showNote && f.anim !== 'eat', noteB: f.showNote && f.anim === 'write', rot: P && P.rot, costume: f.costume, skin: f.shop && f.shop.skin, noArm: scytheHides(f), noFx: !!(f.vfxOn || (f.shop && f.shop.replaceFx)), vx: f.vx, vy: f.vy, body: f, air: !f.grounded, xrev: !!(f.liya && f.liya.xf && f.liya.xf.rev) };
    if ((f.id === 'taiga' || f.id === 'hisoka') && f.prev && f.animT < 0.075) { o.prev = f.prev; o.blend = f.animT / 0.075; }     // smooth transitions between animations
    if (f.id === 'kage' && f.alpha < 1 && f.act && f.act.id === 'teleportStrike') o.alpha = f.alpha;
    if (P && P.dx) o.dx = P.dx;
    if (f.id === 'mischa') { o.hollow = !!(f.mi && f.mi.hollow > 0); if (!P) drawMischaBack(g, f, x, y, this.t); }
    const bh = f.bh || 34, cy = y - bh / 2;
    if (f.spin) { g.save(); g.translate(x, cy); g.rotate(f.spin * f.dir); g.translate(-x, -cy); }
    // shadow
    if (f.grounded) { g.globalAlpha = 0.35; R(g, x - 6, y - 1, 12, 2, '#000'); g.globalAlpha = 1; }
    // 160%+ : the fighter is in the danger zone (hits launch them far) -> red flickering aura
    if (f.damage >= 160 && !f.dead && !(P && P.hidden)) { const k = 0.5 + 0.5 * Math.sin(this.t * 14); g.globalAlpha = 0.12 + 0.1 * k; g.fillStyle = '#ff2a2a'; g.beginPath(); g.ellipse(x, cy, 12 + k * 2, bh / 2 + 5, 0, 0, 7); g.fill(); g.globalAlpha = 0.8; for (let i = 0; i < 3; i++) { const ph = (this.t * 1.6 + i / 3) % 1; R(g, x + Math.sin(i * 7 + this.t * 3) * 7, y - ph * (bh + 8), 1, 2, '#ff5a3a'); } g.globalAlpha = 1; }
    if (f.stun > 0) { const sc = f.stunKind === 'gum' ? '#ff7ac8' : '#ff2a3d'; for (let i = 0; i < 3; i++) { const a2 = f.animT * 5 + i * 2.1; R(g, x + Math.cos(a2) * 8, y - (f.stunKind === 'slam' && f.anim === 'ko' ? 22 : bh + 8) + Math.sin(a2) * 2, 2, 2, '#ffd24a'); } g.globalAlpha = f.stunKind === 'gum' ? 0.4 : f.stunKind === 'slam' ? 0 : 0.25; g.fillStyle = sc; g.beginPath(); g.arc(x, cy, f.stunKind === 'gum' ? 17 : 16, 0, 7); g.fill(); g.globalAlpha = 1; if (f.stunKind === 'gum') { g.strokeStyle = '#ff9ad8'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 10 + i * 6, y); g.lineTo(x - 8 + i * 5, y - 6 - (i % 2) * 5); g.stroke(); } } }
    if (f.id === 'akuma' && ((f.act && f.act.id === 'demonRush') || (P && P.anim === 'charge'))) { g.globalAlpha = 0.35; g.fillStyle = '#ff2a3d'; g.beginPath(); g.arc(x, y - 18, 20 + Math.sin(this.t * 30) * 2, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (f.id === 'ase' && f.ase.mode === 'special') { const k = 0.5 + 0.5 * Math.sin(this.t * 18); g.globalAlpha = 0.18 + 0.12 * k; g.fillStyle = '#7dffa0'; g.beginPath(); g.ellipse(x, cy, 13 + k * 2, bh / 2 + 6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (f.act && f.act.type === 'move' && f.act.scythe === undefined && f.id !== 'taiga' && f.id !== 'mischa' && f.id !== 'paula' && f.id !== 'emco' && f.id !== 'lala' && !isAya(f.id) && !f.vfxOn && !(f.shop && f.shop.replaceFx)) this.atkTrail(g, f, x, y, o);
    if (f.act && (f.act.id === 'bungeeGum' || (f.act.type === 'cast' && f.act.kind === 'texture') || f.act.type === 'recover')) { const u = Math.min(1, f.act.t / 0.3), k = 0.5 + 0.5 * Math.sin(this.t * 25); g.globalAlpha = 0.25 * u + 0.1 * k; g.fillStyle = '#ff7ac8'; g.beginPath(); g.ellipse(x, cy, 14, bh / 2 + 3, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    const pdy = P && P.dy ? P.dy : 0, clipY = P && P.clip != null ? P.clip : null, headless = f.noHead;
    if (clipY != null || headless) { g.save(); g.beginPath(); if (headless) g.rect(x - 160, y - bh * 0.7, 320, bh * 3); else g.rect(x - 160, y - 300, 320, clipY - (y - 300)); g.clip(); }
    const downK = P && P.ayKneel ? P.ayKneel : 0, down = !P && ((f.stun > 0 && f.stunKind === 'ayaDown') || f.ntDown > 0);
    if (downK || down) { drawDown(g, f, x, y, o, drawFighter, down, down ? 1 : downK); if (clipY != null || headless) g.restore(); if (f.spin) g.restore(); return; }
    const sc = P && P.scale && P.scale !== 1 ? P.scale : 1, sitK = f.sit && !f.held ? f.sit : null;
    if (sc !== 1 || sitK) { g.save(); g.translate(x, y); if (sc !== 1) g.scale(sc, sc); if (sitK) { g.translate(0, -5); g.rotate(-f.dir * (sitK === 'half' ? 1.05 : 0.3)); g.translate(0, 5 - (sitK === 'sit' ? 3 : 0)); } g.translate(-x, -y); }
    if (f.id === 'venom' && f.act && f.act.type === 'venom' && f.act.kind !== 'j') this.venomGlow(g, f, x, cy, bh);
    if (f.id === 'chloe' && f.act && f.act.type === 'chloe') o.arm = f.act.arm;
    const paint = (c) => drawFighter(c, f.id, f.anim, f.animT, x, y + pdy, f.dir, o);
    const body = () => { if (f.shop && f.shop.skin) drawSkinned(g, f.shop.skin, x, y, this.ss, paint); else paint(g); };
    this.vfx.aura(g, f, x, y);
    // Paula's eigen aura bij stilstaan (een gekochte Menacing Aura vervangt hem)
    if (f.id === 'paula' && !P && !(f.shop && f.shop.aura === 'gogo')) { const m = this.vfx.seen.get(f); if (m && m.idle > 0.25) drawPaulaAura(g, x, y, this.t, (m.idle - 0.25) * 4); }
    this.cos.lights(g, f, x, y, false);
    if (f.stun > 0 && f.stunKind === 'crouch') { g.save(); g.translate(x, y); g.scale(1.1, 0.65); g.translate(-x, -y); body(); g.restore(); }
    else if (f.chRot) { g.save(); g.translate(x, y - 20); g.rotate(f.chRot); g.translate(-x, 20 - y); body(); g.restore(); }
    else body();
    if (f.shop && f.shop.wpn === 'scythe' && !P && !f.held && !f.dead && !sitK && !f.spin) drawScythe(g, f, x, y + pdy, f.dir, this.t, al);
    this.cos.lights(g, f, x, y, true);
    if (sc !== 1 || sitK) g.restore();
    if (clipY != null || headless) g.restore();
    if (headless) { const ty = y - bh * 0.7; R(g, x - 5, ty, 10, 2, '#a30d1a'); R(g, x - 3, ty - 2, 6, 2, '#c4101e'); if (Math.random() < 0.5) R(g, x + (Math.random() - 0.5) * 8, ty - 3 - Math.random() * 6, 2, 2, '#c4101e'); }
    if (f.stun > 0 && f.stunKind === 'stars') { for (let i = 0; i < 5; i++) { const a2 = this.t * 4 + i * 1.2566, sx = x + Math.cos(a2) * 13, sy = y - bh - 8 + Math.sin(a2) * 3.5; g.fillStyle = '#ffd24a'; g.fillRect(Math.round(sx) - 1, Math.round(sy) - 3, 2, 6); g.fillRect(Math.round(sx) - 3, Math.round(sy) - 1, 6, 2); g.fillStyle = '#fff6b0'; g.fillRect(Math.round(sx), Math.round(sy), 1, 1); } }
    if (f.spin) g.restore();
  }
  /** Kage's Teleport Strike: locked destination, shown to everybody (silhouette + rune + beam + closing ring). */
  tpMarker(g, f) {
    const a = f.act, d = a.dest, s = a.m.t[0], u = Math.min(1, a.t / s), t = this.t, fl = 0.72 + 0.28 * Math.sin(t * 38);
    g.save();
    const beam = g.createLinearGradient(0, d.y - 78, 0, d.y);
    beam.addColorStop(0, 'rgba(95,166,255,0)'); beam.addColorStop(1, 'rgba(120,190,255,' + (0.2 + 0.35 * u).toFixed(2) + ')');
    g.fillStyle = beam; g.fillRect(d.x - 10, d.y - 78, 20, 78);
    // ground rune
    g.translate(d.x, d.y - 1); g.scale(1, 0.26);
    g.strokeStyle = 'rgba(150,210,255,' + (0.45 + 0.4 * u) + ')'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke();
    g.save(); g.rotate(t * 2.4); g.setLineDash([6, 5]); g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); g.restore();
    // closing "timer" ring: shrinks from 34 to 10 -> when it closes Kage arrives
    g.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.5 * u) + ')'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 34 - 24 * u, 0, 7); g.stroke();
    g.restore();
    // silhouette of Kage in strike pose
    drawFighter(g, 'kage', 'tpstrike', a.t, d.x, d.y, d.dir, { alpha: (0.14 + 0.5 * u) * fl, tintCol: '#3f8cff' });
    // dotted path + warning mark
    g.save(); g.globalAlpha = 0.3 + 0.3 * u; g.strokeStyle = '#8fc8ff'; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(f.x, f.y - 16); g.lineTo(d.x, d.y - 16); g.stroke(); g.restore();
    if (Math.floor(t * (6 + u * 10)) % 2 === 0) { g.textAlign = 'center'; g.font = 'bold 9px monospace'; g.fillStyle = '#000'; g.fillText('!', d.x + 1, d.y - 50 + 1); g.fillStyle = u > 0.7 ? '#ff5a6a' : '#9fd0ff'; g.fillText('!', d.x, d.y - 50); }
    g.globalAlpha = 1;
  }

  /** Taiga's smears + after-images while a punch/kick is striking, and Hisoka's card glints. */
  atkTrail(g, f, x, y, o) {
    const a = f.act, m = a.m, [s, c, r] = m.t, id = a.id, dir = f.dir;
    const inStrike = a.t >= s && a.t < s + c + 0.07;
    if (f.id === 'taiga' && inStrike) {
      const k = Math.min(1, (a.t - s) / c), power = m.fxp || 1, col = id === 'comboFinish' ? '#ff6a5a' : id === 'kick' ? '#ffe9b0' : '#ffffff';
      for (let i = 1; i <= 3; i++) { const slide = m.lunge ? m.lunge / 50 : 0.5; drawFighter(g, 'taiga', f.anim, Math.max(0, f.animT - i * 0.02), x - dir * i * 4.5 * slide, y, dir, { alpha: 0.2 / i, tintCol: col }); }
      g.save(); g.translate(x, y); g.scale(dir, 1); g.lineCap = 'round';
      if (id === 'kick' || id === 'comboFinish') {
        const R0 = id === 'kick' ? 22 : 26, a0 = id === 'kick' ? -1.0 : -2.4, a1 = id === 'kick' ? 0.35 : 0.9, sw = a0 + (a1 - a0) * k;
        for (let i = 0; i < 4; i++) { g.globalAlpha = (0.55 - i * 0.12); g.strokeStyle = i ? col : '#fff'; g.lineWidth = (power + 1) * (2.2 - i * 0.45); g.beginPath(); g.arc(2, -17, R0 - i * 1.6, a0 + (sw - a0) * i * 0.08, sw); g.stroke(); }
      } else {
        const len = 12 + 20 * k * power / 2, y0 = id === 'punchHeavy' ? -30 : -29;
        for (let i = -1; i <= 1; i++) { g.globalAlpha = 0.6 - Math.abs(i) * 0.22; g.strokeStyle = col; g.lineWidth = 1.5 - Math.abs(i) * 0.4; g.beginPath(); g.moveTo(6, y0 + i * 3); g.lineTo(6 + len, y0 + i * 3 * (1 - k * 0.4)); g.stroke(); }
        if (id === 'punchHeavy') { g.globalAlpha = 0.5; g.strokeStyle = '#ffd0c0'; g.lineWidth = 2.4; g.beginPath(); g.arc(4, -26, 17, -1.2, 0.35 * k * 2 - 0.4); g.stroke(); }
      }
      g.restore(); g.globalAlpha = 1;
    }
    if (f.id === 'hisoka' && (id === 'cardslash') && inStrike) {
      const k = Math.min(1, (a.t - s) / c); g.save(); g.translate(x, y); g.scale(dir, 1); g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { g.globalAlpha = 0.6 - i * 0.17; g.strokeStyle = i ? '#ff9ad8' : '#fff'; g.lineWidth = 3 - i * 0.8; g.beginPath(); g.arc(2, -24, 24 - i * 2, -1.9 + k * 2.2 - 1.0, -1.9 + k * 2.2 + 0.1); g.stroke(); }
      g.restore(); g.globalAlpha = 1;
    }
    if (f.id === 'hisoka' && id === 'cardflick') { /* card projectile is drawn by cardProj */ }
  }

  cardProj(g, p) {
    const tr = Math.min(10, 22 * (1 - p.life / 0.9) + 8);
    g.globalAlpha = 0.35; R(g, p.x - p.dir * tr - (p.dir > 0 ? 0 : 0), p.y - 0.5, tr, 1, '#ff9ad8'); g.globalAlpha = 1;
    drawCard(g, p.x, p.y, Math.sin(p.spin * 0.6) * 0.5 + (p.dir > 0 ? 0 : Math.PI), 0.9, 'back');
  }
  gumTip(g, p) {
    const o = p.owner, hx = o.x + o.dir * 15, hy = o.y - 26;
    this.gumLine(g, hx, hy, p.x, p.y, 1.0, 2.4);
    g.fillStyle = '#ff7ac8'; g.beginPath(); g.arc(p.x, p.y, 3.2, 0, 7); g.fill(); g.fillStyle = '#ffd0ea'; g.beginPath(); g.arc(p.x - 0.8, p.y - 0.8, 1.1, 0, 7); g.fill();
  }
  /** elastic Bungee Gum line (pink, with a bright core and a little wobble) */
  gumLine(g, x0, y0, x1, y1, tension = 1, w = 2.2) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + (1 - tension) * 10 + Math.sin(this.t * 40) * 0.6 * tension;
    g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1);
    g.strokeStyle = '#a02b78'; g.lineWidth = w + 1.2; g.stroke(); g.strokeStyle = '#ff7ac8'; g.lineWidth = w; g.stroke(); g.strokeStyle = '#ffd6ee'; g.lineWidth = Math.max(0.5, w * 0.3); g.stroke(); g.restore();
  }
  gumLines(g, f) {   // recovery tether
    const a = f.act; if (!a || a.type !== 'recover') return;
    this.gumLine(g, f.x + f.dir * 8, f.y - 26, a.ax, a.ay - 2, 1, 2.2);
    g.fillStyle = '#ff7ac8'; g.beginPath(); g.arc(a.ax, a.ay - 2, 3, 0, 7); g.fill();
  }
  tether(g, T) {
    const o = T.owner, v = T.victim, k = 1 - Math.min(1, T.t / T.life) * 0.5;
    this.gumLine(g, o.x + o.dir * 12, o.y - 26, v.x, v.y - 18, k, 2.6);
    g.fillStyle = '#ff7ac8'; g.beginPath(); g.arc(v.x, v.y - 18, 3.4, 0, 7); g.fill();
  }
  strand(g, st) { this.gumLine(g, st.ax, st.ay, st.bx, st.by, st.taut, st.w + 0.8); }
  cineCard(g, c) {
    const a = c.free ? Math.min(1, c.life / c.max * 2) : 1, flip = c.face, w = Math.abs(Math.cos(flip * Math.PI));
    g.save(); g.globalAlpha *= a; g.translate(c.x, c.y); g.rotate(c.rot); g.scale(Math.max(0.08, w) * 1.5, 1.5);
    drawCard(g, 0, 0, 0, 1, flip > 0.5 ? { rank: c.rank, suit: c.suit } : 'back', 1, c.glow);
    g.restore();
  }
  traps(g, game) {
    for (const T of game.traps) {
      const armed = T.age >= MOVES.textureSurprise.arm, fade = Math.min(1, T.life / 1.5), t = this.t;
      g.save(); g.translate(T.x, T.y - 0.5); g.globalAlpha = (armed ? 0.55 + 0.25 * Math.sin(t * 6) : 0.3) * fade;
      g.fillStyle = '#ff7ac8'; g.beginPath(); g.ellipse(0, 0, 11, 2.6, 0, 0, 7); g.fill();
      g.globalAlpha = 0.85 * fade; g.save(); g.scale(1, 0.32); drawCard(g, 0, -4, 0.3, 1.5, 'joker'); g.restore();
      if (armed) { g.globalAlpha = 0.9 * fade; for (let i = 0; i < 3; i++) { const ph = (t * 1.2 + i / 3) % 1; R(g, -8 + i * 8 + Math.sin(t * 3 + i) * 2, -2 - ph * 9, 1, 1, '#ffd0ea'); } }
      g.restore();
    }
    g.globalAlpha = 1;
  }
  swoosh(g, f) {
    const b = f.act.box, id = f.act.id; const col = id === 'shadowSlash' || id === 'demonRush' ? '#ff4a4a' : id === 'teleportStrike' ? '#7fb6ff' : '#fff';
    g.globalAlpha = 0.55; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(b.x + (f.dir > 0 ? 0 : b.w), b.y + b.h, b.h * 0.9 + 6, f.dir > 0 ? -1.3 : -1.84 - 0, f.dir > 0 ? 0.1 : -1.84 + 1.4 + 0.2, f.dir < 0); g.stroke(); g.globalAlpha = 1;
  }
  sigil(g, s) {
    const u = s.t / s.life, a = Math.min(1, s.t * 3) * Math.min(1, (1 - u) * 3), sc = 0.5 + Math.min(1, s.t * 2) * 0.7;
    g.save(); g.translate(s.x, s.y); g.scale(sc, sc); g.globalAlpha = a; g.lineWidth = 3;
    if (s.kind === 'demon') {
      g.strokeStyle = '#ff1a35'; g.fillStyle = 'rgba(120,0,10,.35)'; g.beginPath(); g.arc(0, 0, 80, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, 64, 0, 7); g.stroke(); g.rotate(s.t * 0.5);
      g.beginPath(); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * 4 * Math.PI / 5; g.lineTo(Math.cos(an) * 64, Math.sin(an) * 64); } g.closePath(); g.stroke();
      g.rotate(-s.t); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = '#ff1a35'; g.fillRect(-2, -80, 4, 10); }
      g.fillStyle = '#ff1a35'; g.beginPath(); g.moveTo(-18, -8); g.lineTo(0, -26); g.lineTo(18, -8); g.lineTo(0, 22); g.fill(); g.fillStyle = '#000'; g.fillRect(-9, -8, 6, 4); g.fillRect(3, -8, 6, 4);
    } else if (s.kind === 'joker') {
      g.strokeStyle = '#ff5fc0'; g.fillStyle = 'rgba(40,0,50,.55)'; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fill(); g.stroke();
      g.save(); g.rotate(s.t * 0.6); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = i % 2 ? '#ff4a8a' : '#e6dcff'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText(['♠', '♥', '♣', '♦'][i], 0, -62); } g.restore();
      g.save(); g.rotate(Math.sin(s.t * 2) * 0.08); g.scale(1.9, 1.9); drawCard(g, 0, 0, 0, 1, 'joker', 1, 1); g.restore();
    } else {
      g.strokeStyle = '#5fa6ff'; g.fillStyle = 'rgba(2,10,40,.55)'; g.beginPath(); g.arc(0, 0, 80, 0, 7); g.fill(); g.stroke();
      for (let k = 0; k < 3; k++) { g.save(); g.rotate(s.t * (1 + k * 0.4) * (k % 2 ? -1 : 1)); g.beginPath(); g.ellipse(0, 0, 70 - k * 16, 22 - k * 4, 0, 0, 7); g.stroke(); g.restore(); }
      g.fillStyle = '#0a1a50'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.fillStyle = '#9fe0ff'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.fillStyle = '#000'; g.fillRect(-1, -7, 3, 14);
    }
    g.restore(); g.globalAlpha = 1;
    g.textAlign = 'center'; g.font = 'bold 30px monospace'; g.globalAlpha = a; g.fillStyle = s.kind === 'demon' ? '#ff1a35' : s.kind === 'joker' ? '#ff5fc0' : '#8fc8ff'; g.fillText(s.kind === 'demon' ? '悪魔' : s.kind === 'joker' ? 'JOKER' : 'VOID', s.x, s.y + 112); g.globalAlpha = 1;
  }
  banner(g, b) {
    const u = b.t / b.life, sc = 1 + Math.max(0, 0.6 - b.t * 3), a = Math.min(1, (1 - u) * 4);
    g.save(); g.translate(W / 2, 128); g.scale(sc, sc); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 54px monospace';
    g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(b.text, 0, 0); g.fillStyle = b.color; g.fillText(b.text, 0, 0); g.restore(); g.globalAlpha = 1;
  }
}

/** HUD portrait: draws the fighter's head/shoulders into a square canvas. */
export function drawPortrait(cv, id, dir, costume = 0, skin = null) {
  const g = cv.getContext('2d'), n = cv.width; g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.fillStyle = '#12091c'; g.fillRect(0, 0, n, n);
  g.save();
  if (id === 'kael') { if (dir < 0) { g.translate(n, 0); g.scale(-1, 1); } drawKaelRef(g, n, n, true); }
  else if (id === 'hisoka') { const k = n / 64; g.translate(n / 2, n * 1.5); g.scale(k * 1.9, k * 1.9); drawHisoka(g, 'idle', 0.3, -2 * dir, 0, dir, { costume }); }
  else if (id === 'sally') { const k = n / 64; g.translate(n / 2 - 2 * k * dir, 122 * k); g.scale(2.4 * k, 2.4 * k); drawSally(g, 'idle', 0, 0, 0, dir, { skin }); }
  else if (isAya(id)) { const k = n / 64; g.translate(n / 2 - 2 * k * dir, 124 * k); g.scale(2.5 * k, 2.5 * k); drawAya(g, id, 'idle', 0, 0, 0, dir, {}); }
  else if (id === 'emco' || id === 'lala') { const k = n / 64; g.translate(n / 2, 130 * k); g.scale(2.5 * k, 2.5 * k); drawEl(g, id, 'idle', 0, 0, 0, dir, {}); }
  else if (id === 'paula') { const k = n / 64; g.translate(n / 2 - 3 * k * dir, 130 * k); g.scale(2.6 * k, 2.6 * k); drawPaula(g, 'idle', 0, 0, 0, dir, {}); }
  else if (id === 'mischa') { const k = n / 64; g.translate(n / 2 - 2 * k * dir, 124 * k); g.scale(2.4 * k, 2.4 * k); drawMischa(g, 'idle', 0, 0, 0, dir, { skin }); }
  else if (id === 'abi') { const k = n / 64; g.translate(n / 2 - 3 * k * dir, 122 * k); g.scale(2.6 * k, 2.6 * k); drawAbi(g, 'idle', 0, 0, 0, dir, {}); }
  else if (id === 'vaa') { const k = n / 64; g.translate(n / 2, 122 * k); g.scale(2.35 * k, 2.35 * k); drawVaa(g, 'idle', 0, 0, 0, dir, {}); }
  else if (id === 'eggi') { const k = n / 64; g.translate(n / 2, 100 * k); g.scale(1.9 * k, 1.9 * k); drawEggi(g, 'idle', 0, 0, 0, dir, {}); }
  else if (id === 'bram') { const k = n / 64; g.translate(n / 2, 128 * k); g.scale(2.6 * k, 2.6 * k); drawBram(g, 'idle', 0, 0, 0, dir, { costume }); }
  else if (id === 'chloe') { const k = n / 64; g.translate(n / 2, 128 * k); g.scale(2.6 * k, 2.6 * k); drawChloe(g, 'idle', 0, 0, 0, dir, { costume }); }
  else if (id === 'lia') { const k = n / 64; g.translate(n / 2, 128 * k); g.scale(2.6 * k, 2.6 * k); drawLia(g, 'idle', 0, 0, 0, dir, { costume, skin }); }
  else { const k = n / 64; g.translate(n / 2, 124 * k); g.scale(3 * k, 3 * k); drawFighter(g, id, 'idle', 0, 0, 0, dir, { costume }); }
  g.restore();
}
