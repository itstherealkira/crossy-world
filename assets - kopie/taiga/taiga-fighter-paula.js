// PAULA: J = microfoonzwaai met groene muziekgolf. Frames: paula-frames.png (cel 112x156, voeten op 34,150, op 1/3 getekend).
// VFX: paula-slash.png (bij elke J), paula-hit.png (alleen bij raak), paula-aura.png (bij stilstaan).
export const PAULA_MOVES = {
  pa1: { anim: 'pa1', dmg: 6, kb: 60, ang: 24, lift: 0, hit: { x: 2, y: -46, w: 40, h: 28 }, t: [0.11, 0.1, 0.2], chainWindow: 0.55, lunge: 40, sfx: 'punchHeavy', slide: true, fxp: 1 },
};
export const paulaMethods = {
  paulaActions(f) {
    const I = f.in, a = f.act;
    if (!I.buf.atk) return;
    if (a && !(a.type === 'move' && a.phase === 2 && a.t > a.m.t[0] + a.m.t[1] + a.m.t[2] * 0.5)) return;
    delete I.buf.atk;
    this.startMove(f, 'pa1');
  },
  /** alleen aanroepen als de klap echt schade deed (puur beeld) */
  paulaHitFx(f, x, y) { this.fx.paula.push({ x, y, t: 0, life: 0.34, dir: f.dir }); },
};

/* ---------------- tekenen ---------------- */
const IMG = {};
if (typeof Image !== 'undefined') for (const n of ['frames', 'slash', 'hit', 'aura']) { IMG[n] = new Image(); IMG[n].src = new URL(`./paula-${n}.png`, import.meta.url).href; }
const ok = (i) => i && i.complete && i.naturalWidth;
const CW = 112, CH = 156, AX = 34, AY = 150;
const SEQ = { idle: [0, 4], walk: [4, 8], run: [12, 8], jump: [20, 1], fall: [21, 1], land: [22, 1], hurt: [23, 2], stunned: [25, 2], victory: [27, 2], pa1: [29, 6] };
const TIMES = [0, .04, .11, .19, .27, .34];                   // raakframe valt op het einde van de startup
export function paulaFrame(anim, t) {
  if (anim === 'pa1') { let k = 0; while (k + 1 < TIMES.length && t >= TIMES[k + 1]) k++; return SEQ.pa1[0] + k; }
  const alias = { dash: 'run', knockback: 'hurt', ko: 'hurt', crouch: 'land', block: 'land', shield: 'land' }[anim] || anim;
  const [a, n] = SEQ[alias] || SEQ.idle, fps = { idle: 3, walk: 11, run: 15, hurt: 8, stunned: 4, victory: 4 }[alias] || 1;
  return a + (Math.floor(t * fps) % n);
}
export function drawPaula(g, anim, animT, x, y, dir, o = {}) {
  if (!ok(IMG.frames)) return;
  const k = paulaFrame(anim, animT);
  g.save(); g.translate(Math.round((x + (o.dx || 0)) * 3) / 3, Math.round(y * 3) / 3); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(22, -7); g.rotate(-Math.PI / 2); }
  g.imageSmoothingEnabled = false;
  g.drawImage(IMG.frames, (k % 8) * CW, Math.floor(k / 8) * CH, CW, CH, -AX / 3, -AY / 3, CW / 3, CH / 3);
  g.restore();
  if (!o.ghost && !o.noFx && anim === 'pa1') slash(g, animT, x, y, dir);
}
// golf uit foto 2: ster laag achter haar, microfoonring vooraan op borsthoogte
function slash(g, t, x, y, dir) {
  const u = (t - 0.07) / 0.34; if (!ok(IMG.slash) || u < 0 || u >= 1) return;
  const k = Math.min(7, Math.floor(u * 8)), w = 80, h = w * 160 / 240;
  g.save(); g.translate(x + 24 * dir, y - 32); g.scale(dir, 1); g.imageSmoothingEnabled = false;
  g.drawImage(IMG.slash, k * 240, 0, 240, 160, -w * 0.5, -h * 0.5, w, h); g.restore();
}
export function drawPaulaFx(g, list) {
  if (!list || !ok(IMG.hit)) return;
  for (const e of list) {
    const k = Math.min(5, Math.floor(e.t / e.life * 6));
    g.save(); g.translate(e.x, e.y); g.scale(e.dir, 1); g.imageSmoothingEnabled = false;
    g.drawImage(IMG.hit, k * 136, 0, 136, 132, -20, -19.4, 40, 38.8); g.restore();
  }
}
/** Aura uit foto 3: 16 frames, lust in 1,3 s. (x,y) = voeten. */
export function drawPaulaAura(g, x, y, t, alpha) {
  if (!ok(IMG.aura) || alpha <= 0) return;
  const k = Math.floor(t / 1.3 * 16) % 16;
  g.save(); g.globalAlpha = Math.min(1, alpha); g.imageSmoothingEnabled = false;
  g.drawImage(IMG.aura, (k % 8) * 168, Math.floor(k / 8) * 197, 168, 197, x - 79 / 3, y + 2 - 190 / 3, 56, 197 / 3);
  g.restore();
}
