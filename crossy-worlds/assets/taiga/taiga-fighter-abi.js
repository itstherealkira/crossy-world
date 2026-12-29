// ABI: J = 6 verschillende fysieke aanvallen (jab, elleboog, stijgende knie, lage veeg, draaitrap, bijltrap).
// Frames: abi-frames.png (cel 210x180, voeten op 86,172, op 1/3 getekend). VFX: abi-slash.png (zwiep) en abi-impact.png (alleen bij raak).
const mv = (n, dmg, kb, ang, lift, x, y, w, h, extra = {}) => ({ anim: 'ab' + n, dmg, kb, ang, lift, hit: { x, y, w, h }, t: [0.09, 0.08, 0.15], chainWindow: 0.55, lunge: 48, sfx: 'punch', slide: true, fxp: 0, ...extra });
export const ABI_MOVES = {
  ab1: mv(1, 3, 10, 6, 0, -2, -38, 28, 14, { t: [0.07, 0.07, 0.13] }),                      // jab
  ab2: mv(2, 4, 12, 8, 0, -2, -40, 30, 18, { sfx: 'punchHeavy' }),                          // elleboog
  ab3: mv(3, 4, 14, 80, 80, -4, -46, 32, 36, { sfx: 'kick' }),                              // stijgende knie
  ab4: mv(4, 4, 14, 8, 0, -2, -14, 40, 14, { t: [0.1, 0.09, 0.17], sfx: 'kick' }),          // lage veeg
  ab5: mv(5, 5, 18, 12, 0, -4, -44, 40, 26, { t: [0.11, 0.09, 0.17], sfx: 'kickHeavy' }),   // draaitrap
  ab6: mv(6, 8, 200, 52, 230, -6, -52, 42, 52, { t: [0.15, 0.1, 0.26], lunge: 58, sfx: 'kickHeavy', fxp: 3 }),   // bijltrap
};
export const abiMethods = {
  abiActions(f) {
    const I = f.in, a = f.act;
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    f.abStep = this.time - (f.abLast ?? -9) < 0.9 ? ((f.abStep || 0) + 1) % 6 : 0; f.abLast = this.time;
    this.startMove(f, 'ab' + (f.abStep + 1));
  },
  /** alleen aanroepen als de klap echt schade deed (puur beeld) */
  abiHitFx(f, m, v, x, y) {
    const n = +m.anim.slice(2), last = n === 6;
    this.fx.abi.push({ x, y, t: 0, life: last ? 0.42 : 0.3, dir: f.dir, size: [0.14, 0.16, 0.17, 0.16, 0.19, 0.27][n - 1], rot: [0, -0.1, -0.9, 0.35, -0.25, 0.9][n - 1] });
    for (let i = 0; i < (last ? 16 : 7); i++) { const s = 60 + Math.random() * (last ? 180 : 100), q = (Math.random() - 0.5) * 2; this.fx.parts.push({ x, y, vx: f.dir * Math.cos(q) * s, vy: Math.sin(q) * s - 40, life: 0.35, max: 0.35, color: i % 3 ? '#e10e16' : '#ffeeda', size: i % 4 ? 1.4 : 2, grav: 340 }); }
    if (last) { this.fx.shake = Math.max(this.fx.shake, 8); this.freeze = Math.max(this.freeze, 0.13); }
  },
};

/* ---------------- tekenen ---------------- */
const IMG = {};
if (typeof Image !== 'undefined') for (const n of ['frames', 'slash', 'impact']) { IMG[n] = new Image(); IMG[n].src = new URL(`./abi-${n}.png`, import.meta.url).href; }
const ok = (i) => i && i.complete && i.naturalWidth;
const CW = 210, CH = 180, AX = 86, AY = 172;
const SEQ = { idle: [0, 4], walk: [4, 8], run: [12, 8], jump: [20, 1], fall: [21, 1], land: [22, 1], hurt: [23, 2], stunned: [25, 2], victory: [27, 2], ab1: [29, 6], ab2: [35, 6], ab3: [41, 6], ab4: [47, 6], ab5: [53, 6], ab6: [59, 7] };
// tijdstip waarop elk aanvalsframe begint; het raakframe valt precies op het einde van de startup
const TIMES = { ab1: [0, .035, .07, .09, .15, .21], ab2: [0, .045, .09, .11, .19, .25], ab3: [0, .045, .09, .12, .2, .27], ab4: [0, .05, .1, .13, .21, .29], ab5: [0, .055, .11, .14, .22, .3], ab6: [0, .05, .1, .15, .2, .29, .39] };
export function abiFrame(anim, t) {
  if (TIMES[anim]) { let k = 0; while (k + 1 < TIMES[anim].length && t >= TIMES[anim][k + 1]) k++; return SEQ[anim][0] + k; }
  const alias = { dash: 'run', knockback: 'hurt', ko: 'hurt', crouch: 'land', block: 'land', shield: 'land' }[anim] || anim;
  const [a, n] = SEQ[alias] || SEQ.idle, fps = { idle: 3, walk: 11, run: 15, hurt: 8, stunned: 4, victory: 4 }[alias] || 1;
  return a + (Math.floor(t * fps) % n);
}
// zwiep per aanval: [x, y, draaiing, breedte, hoogte, spiegel-verticaal]
const SWING = { ab1: [20, -34, 0.05, 40, 8, 1], ab2: [15, -35, -0.12, 42, 20, 1], ab3: [13, -32, -1.25, 46, 22, 1], ab4: [14, -7, 0.06, 66, 15, -1], ab5: [11, -35, -0.2, 68, 30, 1], ab6: [17, -30, 1.3, 70, 32, 1] };
const SW = 360, SH = 120, SCX = 216, SCY = 71;
function swing(g, anim, t, x, y, dir, hitAt) {
  const s = SWING[anim]; if (!s || !ok(IMG.slash)) return;
  const u = (t - (hitAt - 0.025)) / 0.24; if (u < 0 || u >= 1) return;
  const k = Math.min(9, Math.floor(u * 10)), [ox, oy, rot, w, h, fy] = s;
  g.save(); g.translate(x + ox * dir, y + oy); g.scale(dir, 1); g.rotate(rot); g.scale(1, fy); g.imageSmoothingEnabled = false;
  g.drawImage(IMG.slash, k * SW, 0, SW, SH, -w * SCX / SW, -h * SCY / SH, w, h);
  g.restore();
}
export function drawAbi(g, anim, animT, x, y, dir, o = {}) {
  if (!ok(IMG.frames)) return;
  const k = abiFrame(anim, animT);
  g.save(); g.translate(Math.round((x + (o.dx || 0)) * 3) / 3, Math.round(y * 3) / 3); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(20, -7); g.rotate(-Math.PI / 2); }
  g.imageSmoothingEnabled = false;
  g.drawImage(IMG.frames, (k % 8) * CW, Math.floor(k / 8) * CH, CW, CH, -AX / 3, -AY / 3, CW / 3, CH / 3);
  g.restore();
  if (!o.ghost && !o.noFx && TIMES[anim]) swing(g, anim, animT, x, y, dir, ABI_MOVES[anim].t[0]);
}
export function drawAbiFx(g, list) {
  if (!list || !ok(IMG.impact)) return;
  const n = 11, w = IMG.impact.naturalWidth / n, h = IMG.impact.naturalHeight, cx = 0.604 * w, cy = 0.521 * h;
  for (const e of list) {
    const k = Math.min(n - 1, Math.floor((e.t / e.life) * n)), s = e.size * (1 + e.t * 0.5);
    g.save(); g.translate(e.x, e.y); g.scale(e.dir, 1); g.rotate(e.rot); g.imageSmoothingEnabled = false;
    g.drawImage(IMG.impact, k * w, 0, w, h, -cx * s, -cy * s, w * s, h * s);
    g.restore();
  }
}
