// Nieuwe TAIGA: J = 2 jabs, uppercut, low sweep, 2 stoten + 2 trappen. K = notebook schrijven en een auto oproepen.
import { ARENA } from './taiga-fighter-config.js';
const mv = (dmg, kb, ang, hit, t = [0.08, 0.07, 0.13], lift = 0) => ({ anim: '', dmg, kb, ang, lift, hit, t, chainWindow: 0.7, lunge: 30, sfx: 'punchHeavy', slide: true });
const HI = { x: 2, y: -46, w: 30, h: 20 }, MID = { x: 2, y: -34, w: 32, h: 20 }, LOW = { x: 0, y: -12, w: 36, h: 14 };
const STEPS = [mv(3, 30, 20, HI), mv(3, 30, 20, HI), mv(5, 70, 80, HI, [0.12, 0.08, 0.18], 60), mv(4, 20, 10, LOW, [0.14, 0.09, 0.22]),
  mv(3, 30, 20, HI), mv(4, 30, 20, MID), mv(5, 40, 30, MID, [0.12, 0.08, 0.14]), mv(7, 230, 45, HI, [0.15, 0.1, 0.3], 90)];
export const NEO_MOVES = Object.fromEntries(STEPS.map((m, i) => ['nt' + i, { ...m, anim: 'nt' + i }]));
const WRITE = 2.2, SUMMON = 0.8, COOLDOWN = 8;

export const neoMethods = {
  neoActions(f) {
    const I = f.in, a = f.act, rec = a && a.type === 'move' && a.id.startsWith('nt') && a.phase === 2;
    if (a && !rec) return;
    if (I.buf.kick) { delete I.buf.kick; if (!a && f.grounded && !f.neoCar && !(f.neoCd > 0)) { f.act = { type: 'neo', t: 0 }; f.vx = 0; } return; }
    if (!I.buf.atk) return;
    delete I.buf.atk;
    const n = f.neoChain > 0 ? f.neoStep : 0;
    this.startMove(f, 'nt' + n); f.neoStep = (n + 1) % STEPS.length; f.neoChain = 0.9;
  },
  neoTick(f, dt) {
    f.neoChain = Math.max(0, (f.neoChain || 0) - dt); f.neoCd = Math.max(0, (f.neoCd || 0) - dt);
    for (const v of this.enemies(f)) {
      if (v.ntDown > 0) v.ntDown -= dt;
      const a = f.act;                                  // sweep raak: omvallen, niet verdoofd, even niet te raken
      if (a && a.id === 'nt3' && a.hit.has(v) && !a.spawned) { a.spawned = true; v.ntDown = 0.9; v.invuln = Math.max(v.invuln, 0.9); v.hitstun = 0.1; }
    }
    const act = f.act;
    if (act && act.type === 'neo') {                    // een klap zet f.act op null: move geannuleerd
      act.t += dt; f.vx = 0; f.neoCd = COOLDOWN;
      if (act.t > WRITE) f.invuln = Math.max(f.invuln, 0.1);
      if (act.t >= WRITE + SUMMON) { f.act = null; this.neoSpawn(f); }
    }
    const c = f.neoCar; if (!c) return;
    c.t += dt;
    if (c.drop) { c.y += c.vy * dt; c.vy += 500 * dt; }
    else if (c.t > 0.4) { c.v = Math.min(c.max, c.v + 500 * dt); c.x += c.v * c.dir * dt; }
    const box = c.drop ? { x: c.x - 18, y: c.y - 30, w: 36, h: 60 } : { x: c.x - 34, y: c.y - 24, w: 68, h: 22 };
    for (const v of this.enemies(f)) {
      const h = v.hurtbox();
      if (!v.alive || v.invuln > 0 || c.hit.includes(v) || (!c.drop && c.t <= 0.4)) continue;
      if (box.x < h.x + h.w && box.x + box.w > h.x && box.y < h.y + h.h && box.y + box.h > h.y) {
        c.hit.push(v); this.applyHit(f, v, { dmg: 18, kb: 260, ang: c.drop ? 75 : 35, dir: c.dir, sfx: 'punchHeavy', id: 'neoCar' }, v.x, v.y - 20);
        f.neoFx = { x: v.x, y: v.y, t: this.time || 0, drop: c.drop, dir: c.dir, age: 0 }; this.fx.shake = 7;
      }
    }
    if (c.drop ? c.y >= c.floor - 26 : (c.x < -80 || c.x > 560 || c.t > 5)) { if (c.drop) this.fx.shake = 6; f.neoCar = null; }
  },
  neoSpawn(f) {
    const v = this.enemies(f).find((o) => o.alive); if (!v) return;
    f.neoUses = (f.neoUses || 0) + 1;
    const under = ARENA.platforms.filter((p) => v.x > p.x1 && v.x < p.x2);
    const floor = Math.min(...under.filter((p) => p.y >= v.y - 2).map((p) => p.y), 206);
    const drop = !under.some((p) => p.y < v.y - 10) && f.neoUses % 2 === 0;      // om en om: rijden / uit de lucht
    const dir = v.x >= f.x ? 1 : -1, max = Math.min(420, 170 + 40 * (f.neoUses - 1));
    f.neoCar = drop ? { drop, x: v.x, y: floor - 190, vy: 60 + 30 * f.neoUses, floor, dir, t: 0, hit: [] }
      : { drop, x: v.x - dir * 120, y: floor, v: 0, max, dir, t: 0, hit: [] };
  },
  /* alleen beeld: tref-flits op de plek waar vuist/voet het doel raakt */
  neoHitFx(f, a, v) {
    const k = +a.id.slice(2), [tx, ty] = tip(pose(k, a.m.t[0]), LIMB_OF[k]);
    const hx = Math.max(v.x - 7, Math.min(v.x + 7, f.x + tx * f.dir)), hy = Math.max(v.y - v.bh, Math.min(v.y - 2, f.y + ty));
    (f.neoHits || (f.neoHits = [])).push({ x: hx, y: hy, dir: f.dir, big: k === 2 || k === 7, t0: null });
  },
};

/* ---------------- tekenen ---------------- */

/* ---------- beeld ---------- */
const IMG = {};
for (const k of ['rig', 'swing', 'hit', 'book', 'car', 'crash', 'slam']) {
  const i = new Image(); i.src = new URL(`./neo-${k}.png`, import.meta.url).href; IMG[k] = i;
}
const ready = (i) => i.complete && i.naturalWidth > 0;

/* houding: [romp, vArm, vElleboog, aArm, aElleboog, vBeen, vKnie, aBeen, aKnie, zak, verschuiving x] */
const GUARD = [4, -28, -70, 8, -55, -8, 10, 10, 4, 0, 0];
const LIMB_OF = ['fh', 'bh', 'fh', 'ff', 'fh', 'bh', 'ff', 'ff'];
const KEY = [ // [uithalen, raken, doorzwaaien] per comboslag
  [[-6, 40, -110, -20, -60, -6, 8, 8, 4, 2, -2], [10, -92, -4, 15, -70, -24, 20, 18, 2, 4, 3], [12, -80, -20, 12, -65, -20, 18, 16, 4, 3, 3]],
  [[-10, -55, -80, 55, -90, -4, 10, 12, 6, 2, -2], [13, 5, -120, -95, -4, -28, 24, 22, 0, 5, 4], [15, 10, -110, -82, -20, -24, 22, 20, 2, 4, 4]],
  [[18, 35, -50, -15, -60, -20, 45, 25, 30, 26, -1], [-8, -100, -48, 30, -50, -10, 6, 14, 2, -4, 4], [-14, -132, -40, 35, -45, -6, 4, 12, 2, -8, 3]],
  [[18, -40, -80, 20, -60, -50, 80, 35, 40, 44, -3], [24, 45, -40, -70, -40, -58, 2, 44, 84, 66, 3], [20, 30, -40, -55, -45, -50, 10, 38, 70, 52, 2]],
  [[0, -20, -120, -10, -60, -10, 12, 12, 6, 0, -2], [11, -96, -2, 20, -75, -30, 22, 24, 0, 6, 4], [8, -75, -45, 12, -65, -24, 20, 20, 4, 4, 3]],
  [[-18, -70, -60, 70, -70, -8, 12, 10, 6, 0, -3], [16, 25, -90, -70, -8, -34, 30, 26, 0, 14, 7], [22, 40, -70, -45, -30, -30, 28, 24, 2, 10, 6]],
  [[4, -30, -70, 10, -60, -70, 110, 6, 8, 0, -2], [-24, 35, -70, -50, -60, -92, 2, 12, 6, -2, 3], [-16, 20, -70, -30, -60, -65, 40, 10, 8, 0, 2]],
  [[6, -40, -80, 20, -60, -60, 100, 8, 10, 6, -3], [-36, 75, -35, -85, -35, -132, 0, 8, 4, -4, 4], [-28, 60, -40, -70, -40, -110, 30, 8, 6, 0, 3]],
];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const out = (k) => 1 - (1 - clamp01(k)) ** 2;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp01(k));
function pose(n, t) {
  const [su, ac, rc] = NEO_MOVES['nt' + n].t, [w, h, f] = KEY[n];
  if (t < su * 0.65) return mix(GUARD, w, out(t / (su * 0.65)));            // uithalen
  if (t < su) return mix(w, h, ((t - su * 0.65) / (su * 0.35)) ** 2);       // versnellen naar de treffer
  if (t < su + ac) return mix(h, f, ((t - su) / ac) * 0.35);                // impact vasthouden
  const k = (t - su - ac) / rc;
  return k < 0.45 ? mix(mix(h, f, 0.35), f, out(k / 0.45)) : mix(f, GUARD, out((k - 0.45) / 0.55));
}

const S = 46 / 371, R = Math.PI / 180;
const LIMBS = {
  fh: { p: [114, 120], j: [114, 164], end: [117, 225], dx: 0, arm: 1, i: [1, 2] },
  bh: { p: [118, 120], j: [118, 164], end: [117, 225], dx: 14, arm: 1, i: [3, 4] },
  ff: { p: [126, 212], j: [122, 285], end: [142, 366], dx: 4, i: [5, 6] },
};
const rot = ([x, y], [px, py], d) => { const c = Math.cos(d * R), s = Math.sin(d * R); return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]; };
/* vuist-/voetpunt in game-px t.o.v. de voeten, kijkrichting rechts */
export function tip(P, limb) {
  const L = LIMBS[limb]; let q = rot(rot(L.end, L.j, P[L.i[1]]), L.p, P[L.i[0]]);
  q = [q[0] + L.dx, q[1]]; if (L.arm) q = rot(q, [128, 212], P[0]);
  return [(q[0] - 128) * S + P[10], (q[1] - 374 + P[9]) * S];
}

/* lichaamshouding voor elke animatie */
function bodyPose(anim, t, o) {
  const f = o.body, sc = f && f.act && f.act.scythe !== undefined ? f.act : null, s = Math.sin, br = s(t * 2.4);
  if (sc) { // zeis: romp en benen zwaaien mee (de arm tekent taiga-scythe.js)
    const su = sc.m.t[0], ac = sc.m.t[1], W = [-14, 0, 0, 50, -70, -6, 14, 16, 8, 8, -2], H = [20, 0, 0, -55, -20, -36, 30, 30, 2, 12, 5];
    return sc.t < su ? mix(GUARD, W, out(sc.t / su)) : sc.t < su + ac ? mix(W, H, out((sc.t - su) / 0.05)) : mix(H, GUARD, out((sc.t - su - ac) / sc.m.t[2]));
  }
  if (anim && anim.length === 3 && anim.startsWith('nt')) return pose(+anim[2], t);
  if (anim === 'walk' || anim === 'run') {
    const r = anim === 'run', w = t * (r ? 13 : 8), a = r ? 40 : 24, c = s(w);
    return [r ? 13 : 4, c * a * 0.9, r ? -75 : -25, -c * a * 0.9, r ? -75 : -25, -c * a,
      Math.max(0, Math.cos(w)) * (r ? 75 : 35), c * a, Math.max(0, -Math.cos(w)) * (r ? 75 : 35), Math.abs(Math.cos(w)) * (r ? 12 : 6), 0];
  }
  if (anim === 'jump') return mix([10, 20, -30, -10, -40, -10, 20, 5, 10, 10, 0], [6, -40, -60, 30, -40, -45, 80, 20, 45, 0, 0], out(t / 0.16));
  if (anim === 'fall') return [2, -70 + s(t * 14) * 6, -30, 55 - s(t * 14) * 6, -20, -18, 30, 22, 40, 0, 0];
  if (anim === 'land') return mix([16, -20, -40, 30, -40, -40, 70, 30, 60, 48, 0], GUARD, out(t / 0.14));
  if (anim === 'hurt') return mix([-26, -55, -30, 40, -30, -28, 30, 20, 20, 8, -4], [-14, -30, -40, 20, -40, -16, 20, 14, 12, 4, -2], out(t / 0.25));
  if (anim === 'stunned') return [s(t * 5) * 9, 5 + s(t * 5) * 10, -15, -5 - s(t * 5) * 10, -15, -12, 22, 14, 20, 14 + s(t * 10) * 3, s(t * 5) * 1.5];
  if (anim === 'knockback' || anim === 'ko') return [-18, -110 + s(t * 20) * 8, -20, -70 - s(t * 20) * 8, -20, -40, 30, 10, 50, 0, 0];
  if (anim === 'write') return [10, -52 + s(t * 23) * 3, -78 + Math.cos(t * 17) * 8, -34, -74, -8, 10, 10, 4, 2 + br, 0];
  if (anim === 'eat') {
    const hold = [0, -20, -60, 8, -30, -8, 10, 10, 4, 0, 0], mouth = [-5, -52, -128, 12, -40, -8, 10, 10, 4, 0, 0];
    if (t < 0.25) return mix(GUARD, hold, out(t / 0.25));
    if (t < 0.8) return mix(hold, mouth, out((t - 0.25) / 0.45));
    const chew = s((t - 0.8) * 28); return [-5 + chew * 2, -42, -112 + chew * 6, 12, -40, -8, 10, 10, 4, 2 + chew * 2, 0];
  }
  if (anim === 'laugh') { const j = Math.abs(s(t * 11)); return mix(GUARD, [-15 - j * 5, -68, -118 + j * 7, 38 + j * 6, -30, -18, 16, 18, 4, j * 9, 0], out(t / 0.25)); }
  if (anim === 'victory') return [-4, -150 + br * 4, -15, 12, -40, -10, 10, 12, 4, br * 2, 0];
  return [2 + br * 0.8, br * 2.5, -8 - br * 2, -br * 2, -8, 0, br, 0, br, (br + 1) * 2.5, 0]; // idle: ademen
}

const dot = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
/* veeg langs het echte pad van vuist/voet */
function smear(g, n, t) {
  const [su, ac] = NEO_MOVES['nt' + n].t, t0 = su * 0.65, end = su + ac + 0.07;
  if (t < t0 || t > end) return;
  const head = Math.min(t, su), tail = t0 + clamp01((t - su) / (end - su)) * (su - t0) * 0.92;
  const pts = []; for (let i = 0; i <= 14; i++) pts.push(tip(pose(n, tail + (head - tail) * (i / 14)), LIMB_OF[n]));
  const W = (n === 2 || n === 7 ? 4.2 : n === 3 || n === 6 ? 3.4 : 2.6) * (t > su + ac ? 0.6 : 1);
  for (const [k, col] of [[1, '#3a0509'], [0.68, '#d01830'], [0.3, '#fff1ec']]) {
    const a = [], b = [];
    pts.forEach(([x, y], i) => {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(14, i + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const w = W * k * (i / 14), nx = -(q[1] - p[1]) / L * w, ny = (q[0] - p[0]) / L * w;
      a.push([x + nx, y + ny]); b.unshift([x - nx, y - ny]);
    });
    const [hx, hy] = pts[14], [px, py] = pts[12], L = Math.hypot(hx - px, hy - py) || 1;
    g.fillStyle = col; g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineTo(hx + (hx - px) / L * W * k * 1.6, hy + (hy - py) / L * W * k * 1.6); b.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
  }
  if (t >= su && t < su + 0.05) {
    const [x, y] = tip(pose(n, su), LIMB_OF[n]);
    dot(g, x - 3.5, y - 0.5, 7, 1, '#fff'); dot(g, x - 0.5, y - 3.5, 1, 7, '#fff'); dot(g, x - 1.5, y - 1.5, 3, 3, '#ff5566');
  }
}

/* van 1 plaatje een echte frame-reeks bakken, scherp op schermresolutie (3x) */
const BAKED = {};
const noise = (x, y) => { const v = Math.sin((x >> 2) * 12.9898 + (y >> 2) * 78.233) * 43758.5453; return v - Math.floor(v); };
function bake(key, count, gw, ax, ay, mode) {
  const id = key + gw; if (BAKED[id]) return BAKED[id];
  const img = IMG[key]; if (!ready(img)) return null;
  const W = gw * 3, H = Math.round(W * img.naturalHeight / img.naturalWidth), frames = [];
  for (let i = 0; i < count; i++) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    const u = i / (count - 1), k = mode === 'arc' ? 0.92 + 0.08 * out(u * 2) : 0.45 + 0.55 * out(u * 2.4);
    g.translate(W * ax, H * ay); g.scale(k, k); g.drawImage(img, -W * ax, -H * ay, W, H);
    const d = g.getImageData(0, 0, W, H), p = d.data, gone = clamp01((u - 0.45) / 0.55);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 4; if (!p[j + 3]) continue;
      let keep = p[j + 3] > 100 && noise(x, y) >= gone * 0.95;
      if (mode === 'arc') keep = keep && x / W <= out(u * 2.6 + 0.2) && x / W >= gone * 0.9;
      if (mode === 'burst' && Math.hypot(x - W * ax, y - H * ay) < gone * W * 0.28) keep = false;
      p[j + 3] = keep ? 255 : 0;
      if (keep && i === 0) { p[j] = 255; p[j + 1] = (p[j + 1] + 510) / 3; p[j + 2] = (p[j + 2] + 510) / 3; } // frame 0: wit
    }
    g.putImageData(d, 0, 0); frames.push(c);
  }
  return (BAKED[id] = frames);
}
/* frame tekenen met het ankerpunt (ax, ay) precies op (x, y) */
function anim(g, frames, u, x, y, dir, ax, ay) {
  if (!frames || u < 0 || u >= 1) return;
  const c = frames[Math.floor(u * frames.length)], w = c.width / 3, h = c.height / 3;
  g.save(); g.translate(x, y); g.scale(dir, 1); g.imageSmoothingEnabled = false; g.drawImage(c, -w * ax, -h * ay, w, h); g.restore();
}

function apple(g, x, y, bitten) {
  dot(g, x - 2.5, y - 2, 5, 4.5, '#3a0509'); dot(g, x - 2, y - 1.5, 4, 3.5, '#d61f2c'); dot(g, x - 1.5, y - 1, 1.2, 1.2, '#ff9a9a'); dot(g, x, y - 3.5, 0.8, 1.8, '#3f7a2a');
  if (bitten) dot(g, x - 3, y - 0.8, 2, 2.4, '#f3e3b0');
}
function book(g, x, y, t) {
  if (!ready(IMG.book)) return;
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(IMG.book, x - 6.5, y - 5, 13, 9);
  const k = Math.cos(t * 9); dot(g, k > 0 ? x : x + 4.5 * k, y - 4.5, Math.max(0.6, 4.5 * Math.abs(k)), 6.5, '#f3ead6'); // omslaande bladzijde
  g.restore();
}
/* Neo-lichaam: modulaire rig. anim 'nt0'..'nt7' = combo, de rest = lopen/springen/skills/finisher. */
export function drawNeo(g, name, animT, x, y, dir, o = {}) {
  if (!ready(IMG.rig)) return;
  const n = name && name.length === 3 && name.startsWith('nt') ? +name[2] : -1;
  let P = bodyPose(name, animT, o);
  if (o.prev && n < 0 && o.blend < 1) P = mix(bodyPose(o.prev.anim, o.prev.t, { ...o, prev: null }), P, o.blend);
  g.save(); g.globalAlpha = o.alpha ?? 1; g.translate(x, y); g.scale(dir, 1); g.imageSmoothingEnabled = false;
  if (name === 'ko') { const k = out(animT / 0.35); g.translate(-5 * k, -4 * k); g.rotate(-1.48 * k); }
  else if (name === 'knockback') g.rotate(-0.25 - 0.35 * out(animT / 0.2));
  const cut = (i, sy = 0, sh = 384, dy = sy, dh = sh) => g.drawImage(IMG.rig, i * 256, sy, 256, sh, 0, dy, 256, dh);
  const seg = (u, l, px, py, qx, qy, a, b, dx) => {
    g.save(); g.translate(dx, 0); g.translate(px, py); g.rotate(a * R); g.translate(-px, -py); u();
    g.translate(qx, qy); g.rotate(b * R); g.translate(-qx, -qy); l(); g.restore();
  };
  const thigh = () => cut(3, 232, 60, 212, 80); // bovenste strook (losse hand in het plaatje) overslaan
  const shin = () => cut(4), upper = () => cut(1), fore = () => cut(2);
  const torso = (draw) => { g.save(); g.translate(128, 212); g.rotate(P[0] * R); g.translate(-128, -212); draw(); g.restore(); };
  g.save(); g.translate(P[10], 0); g.scale(S, S); g.translate(-128, -374 + P[9]);
  seg(thigh, shin, 126, 212, 122, 285, P[7], P[8], -8);
  torso(() => seg(upper, fore, 118, 120, 118, 164, P[3], P[4], 14));
  seg(thigh, shin, 126, 212, 122, 285, P[5], P[6], 4);
  torso(() => { cut(0); if (!o.noArm) seg(upper, fore, 114, 120, 114, 164, P[1], P[2], 0); });
  g.restore();
  if (name === 'eat' && animT > 0.12) {
    const [hx, hy] = tip(P, 'fh'); apple(g, hx + 0.8, hy - 1, animT >= 0.8);
    if (animT >= 0.8 && animT < 1.15) for (let i = 0; i < 6; i++) { const k = (animT - 0.8) / 0.35; dot(g, hx + Math.cos(i * 1.9) * k * 9, hy - 2 + Math.sin(i * 1.9) * k * 5 + k * k * 8, 1.2, 1.2, i % 2 ? '#f3e3b0' : '#d61f2c'); }
  }
  if (name === 'write') {
    const [bx, by] = tip(P, 'bh'), [px, py] = tip(P, 'fh'); book(g, bx + 1, by - 1, animT);
    g.strokeStyle = '#111'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 2.5, py - 4); g.stroke(); dot(g, px - 0.5, py - 0.5, 1, 1, '#fff');
  } else if (o.noteB) { const [bx, by] = tip(P, 'fh'); book(g, bx + 1, by - 5, animT); }
  if (n >= 0 && !o.ghost && !o.noFx) {
    smear(g, n, animT);
    const su = NEO_MOVES['nt' + n].t[0];
    if ((n === 2 || n === 7) && animT >= su) { const [hx, hy] = tip(pose(n, su), LIMB_OF[n]); anim(g, bake('swing', 8, 30, 0.72, 0.45, 'arc'), (animT - su) / 0.2, hx, hy, 1, 0.72, 0.45); }
  }
  g.restore();
}

function page(g, x, y, t) { const w = 1 + Math.abs(Math.cos(t * 11)) * 3; dot(g, x - w / 2, y - 2, w, 4, '#f3ead6'); dot(g, x - w / 2, y - 0.5, w, 0.6, '#8a1c24'); }
function car(g, c, t) {
  const w = 80, h = w * 132 / 270, k = w / 270;
  if (c.drop) { // waarschuwingsring op de grond + tuimelende auto
    const p = 0.5 + 0.5 * Math.sin(c.t * 24), u = Math.min(1, c.t / 0.6);
    g.strokeStyle = `rgba(230,20,40,${0.5 + 0.5 * p})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(c.x, c.floor - 1, 30 + p * 6, 5 + p, 0, 0, 7); g.stroke();
    g.fillStyle = 'rgba(196,16,30,.6)'; for (let i = -2; i <= 2; i++) g.fillRect(c.x + i * 9, c.y - 70 - (i & 1) * 14, 2, 30);
    g.save(); g.translate(c.x, c.y); g.rotate((Math.PI / 2 + (1 - u) * Math.PI * 4) * c.dir); g.scale(c.dir, 1); g.imageSmoothingEnabled = false; g.drawImage(IMG.car, -w / 2, -h / 2, w, h); g.restore();
    return;
  }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(c.x, c.y - 1, 40, 3, 0, 0, 7); g.fill();
  g.save(); g.translate(c.x, c.y); g.scale(c.dir, 1); g.imageSmoothingEnabled = false;
  const bob = Math.sin(t * 26) * 0.6, top = -h + 2 + bob, form = clamp01(c.t / 0.35);
  if (c.v > 60) {
    g.fillStyle = 'rgba(255,240,200,.18)'; g.beginPath(); g.moveTo(w / 2 - 4, -12); g.lineTo(w / 2 + 54, -20); g.lineTo(w / 2 + 54, -2); g.closePath(); g.fill();
    for (let i = 0; i < 3; i++) { const u = (t * 5 + i / 3) % 1; g.fillStyle = `rgba(255,45,60,${0.8 * (1 - u)})`; g.fillRect(-w / 2 - 6 - u * 18, -22 + i * 7, 8, 1); g.fillStyle = `rgba(210,200,210,${0.55 * (1 - u)})`; g.beginPath(); g.arc(-w / 2 - u * 24, -3 - u * 7, 2 + u * 4, 0, 7); g.fill(); }
  }
  const parts = Math.max(1, Math.ceil(form * 8)); // verschijnt in 8 stappen uit de bladzijden
  g.save(); g.beginPath(); g.rect(w / 2 - w * parts / 8, -h * 2, w * parts / 8, h * 3); g.clip();
  g.drawImage(IMG.car, -w / 2, top, w, h);
  const spin = (c.x * c.dir) / 5;
  for (const [wx, wy] of [[42, 91], [146, 93]]) { // draaiende wielen
    g.save(); g.translate(-w / 2 + wx * k, top + wy * k); g.beginPath(); g.arc(0, 0, 17 * k, 0, 7); g.clip(); g.rotate(spin);
    g.drawImage(IMG.car, -wx * k, -wy * k, w, h); g.restore();
  }
  g.restore();
  if (form < 1) for (let i = 0; i < 7; i++) page(g, w / 2 - w * form + Math.sin(i * 7) * 5, -4 - i * 5, t + i);
  g.restore();
}
function heart(g, x, y, s, col) { ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') dot(g, x + (i - 3.5) * s, y + (j - 3) * s, s + 0.1, s + 0.1, col); })); }
function heartAttack(g, x, y, k, t) { // k: 0..1 opbouw
  const beat = 1 + Math.max(0, Math.sin(t * (9 + k * 16))) * 0.3;
  heart(g, x, y, 1.35 * beat, '#3a0509'); heart(g, x, y, 1.05 * beat, '#e0202f');
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 2, r = 24 - k * 15; g.strokeStyle = i % 2 ? '#fff1ec' : '#ff2d3c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5)); g.stroke(); }
}

/* auto, boek, hartaanval, tref- en klap-effecten, in wereldcoordinaten */
export function drawNeoWorld(g, fighters, t, game) {
  const C = game && game.cine && game.cine.kind === 'deathNoteExecution' ? game.cine : null;
  for (const f of fighters) {
    if (f.id !== 'taiga') continue;
    const a = f.act && f.act.type === 'neo' ? f.act : null, off = f.vfxOn || (f.shop && f.shop.replaceFx);
    if (a && ready(IMG.book)) {
      const bx = f.x + f.dir * 17, by = f.y - 38 + Math.sin(t * 5) * 1.5;
      book(g, bx, by, t);
      for (let i = 0; i < 4; i++) { const u = (a.t * 0.9 + i / 4) % 1; page(g, bx + Math.sin(i * 2.4 + t * 2) * (5 + u * 12), by - 4 - u * 22, t + i); }
      dot(g, bx - 7, by + 7, 14, 2, '#1a0a0e'); dot(g, bx - 6.5, by + 7.5, 13 * clamp01(a.t / WRITE), 1, '#ff2d3c');
    }
    if (f.neoCar && ready(IMG.car)) car(g, f.neoCar, t);

    const c = f.act;
    if (c && c.type === 'cast' && c.kind === 'deathNote' && c.target && !off) {
      const v = c.target, cx = v.x, cy = v.y - v.bh * 0.62;
      if (!c.applied) heartAttack(g, cx, cy, clamp01(c.t), t);
      else if (!c.fxDone) { c.fxDone = true; (f.neoHits || (f.neoHits = [])).push({ x: cx, y: cy, dir: 1, big: true, t0: null }); }
    }
    if (C && C.att === f && !off) {
      const v = C.tgt;
      if (f.anim === 'write') for (let i = 0; i < 8; i++) { const u = (t * 1.3 + i / 8) % 1; dot(g, f.x + f.dir * (4 + Math.sin(i * 2.1) * 9), f.y - 24 - u * 34, 1.4, 3 * (1 - u) + 1, i % 3 ? '#ff2d3c' : '#fff1ec'); }
      if (f.anim === 'laugh') for (let i = 0; i < 12; i++) { const u = (t * 2.2 + i * 0.37) % 1, px = f.x + (i - 5.5) * 2.6; dot(g, px, f.y - u * (i < 3 || i > 8 ? 52 : 16), 1.6, 5 * (1 - u) + 1, u > 0.6 ? '#7a0c18' : '#ff2d3c'); }
      if (v && v.anim === 'heart') heartAttack(g, v.x, v.y - v.bh * 0.62, clamp01(v.animT / 1.5), t);
    }

    if (f.neoHits && f.neoHits.length) {
      for (const h of f.neoHits) {
        if (h.t0 === null) h.t0 = t;
        const gw = h.big ? 46 : 28; anim(g, bake('hit', 8, gw, 0.55, 0.42, 'burst'), (t - h.t0) / (h.big ? 0.3 : 0.22), h.x, h.y, h.dir, 0.55, 0.42);
      }
      f.neoHits = f.neoHits.filter((h) => t - h.t0 < 0.3);
    }
    const e = f.neoFx; // klap van de auto: { x, y, dir, drop }
    if (e && !off) {
      if (e.born === undefined) e.born = t;
      const u = (t - e.born) / 0.55;
      if (u >= 1) f.neoFx = null;
      else if (!e.drop) anim(g, bake('crash', 10, 96, 0.66, 0.72, 'burst'), u, e.x, e.y, e.dir, 0.66, 0.72);
      else anim(g, bake('slam', 10, 100, 0.5, 0.7, 'burst'), u, e.x, e.y, 1, 0.5, 0.7);
    }
  }
}
