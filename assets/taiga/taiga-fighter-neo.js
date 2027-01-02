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
  /** J raakt echt (alleen beeld): vonkjes bovenop de treffer-sheet die drawNeoWorld al tekent. */
  neoHitFx(f, a, v) {
    const low = a.id === 'nt3', heavy = +a.id.slice(2) >= 6, y = v.y - (low ? 6 : 24);
    this.fx.burst(v.x, y, '#e0102a', heavy ? 10 : 5, heavy ? 140 : 90, 0.3, 2);
    this.fx.burst(v.x, y, '#f4ead8', heavy ? 6 : 3, 70, 0.25, 1);
    if (heavy) this.fx.shake = Math.max(this.fx.shake, 4);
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
};

/* ---------------- tekenen ---------------- */
const IMG = {};
if (typeof Image !== 'undefined') for (const n of ['rig', 'swing', 'hit', 'book', 'car', 'crash', 'slam']) { IMG[n] = new Image(); IMG[n].src = new URL(`./neo-${n}.png`, import.meta.url).href; }
const S = 46 / 371;                                       // rigpixels -> spelpixels
const R = Math.PI / 180;
function seg(g, i, px, py, deg) { g.translate(px, py); g.rotate(deg * R); g.translate(-px, -py); g.drawImage(IMG.rig, i * 256, 0, 256, 384, 0, 0, 256, 384); }
// ledemaat met gewricht: bovenste deel draait om schouder/heup, onderste om elleboog/knie
function limb(g, i, px, py, jx, jy, a, bend, dx, dark) {
  g.save(); g.translate(dx, 0); if (dark) g.filter = 'brightness(0.6)';
  seg(g, i, px, py, a); seg(g, i + 1, jx, jy, bend); g.restore();
}
const pic = (g, i, x, y, w, rot = 0, flip = 1, alpha = 1) => {
  if (!i || !i.complete || !i.naturalWidth) return;
  const h = w * i.naturalHeight / i.naturalWidth; g.save(); g.translate(x, y); g.rotate(rot); g.scale(flip, 1); g.globalAlpha *= alpha; g.drawImage(i, -w / 2, -h / 2, w, h); g.restore();
};
// [romp, voorarm, elleboog, achterarm, elleboog, voorbeen, knie, achterbeen, knie, zak]
const GUARD = [4, -35, -95, 10, -110, -10, 12, 12, 8, 2];
const KEY = [ // per stap: uithalen, raken, doorzwaaien
  [[-4, 5, -120, -40, -95, -10, 14, 14, 8, 2], [9, -92, -4, 15, -115, -16, 14, 16, 4, 3], [5, -65, -45, 12, -110, -12, 12, 14, 6, 2]],
  [[-8, -40, -100, 35, -110, -10, 14, 12, 10, 2], [13, 5, -120, -95, -4, -18, 16, 18, 4, 3], [7, -20, -110, -60, -45, -14, 14, 14, 8, 2]],
  [[24, 30, -100, -20, -100, -35, 60, 10, 45, 12], [-12, -125, -55, 25, -90, -6, 4, 14, 0, -5], [-16, -165, -30, 30, -80, -4, 4, 16, 6, -4]],
  [[22, 20, -80, -50, -80, -50, 95, 5, 70, 34], [34, 45, -40, -70, -40, -84, 3, 40, 80, 46], [30, 30, -50, -60, -50, -55, 30, 30, 70, 38]],
  [[-8, 10, -125, -35, -100, -12, 16, 14, 8, 3], [11, -96, -2, 20, -115, -20, 18, 18, 4, 4], [6, -60, -55, 15, -110, -14, 14, 14, 6, 3]],
  [[16, -20, -105, 50, -90, -20, 30, 16, 20, 9], [-4, 25, -90, -135, -35, -14, 12, 16, 8, 0], [-8, 30, -80, -150, -25, -10, 8, 14, 8, 0]],
  [[-6, -30, -90, 20, -100, -70, 110, 4, 12, 0], [-24, 35, -70, -50, -60, -92, 2, 8, 6, 0], [-18, 25, -80, -40, -70, -60, 60, 6, 8, 0]],
  [[14, -10, -90, 30, -90, -40, 100, 16, 35, 12], [-36, 75, -35, -85, -35, -132, 0, 6, 0, -6], [-20, 50, -50, -60, -50, -70, 50, 4, 10, 0]]];
const ease = (u) => 1 - (1 - u) * (1 - u) * (1 - u);
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * ease(Math.max(0, Math.min(1, u))));
function pose(n, t) {
  const [su, ac, rc] = STEPS[n].t, [w, hit, over] = KEY[n];
  if (t < su * 0.65) return mix(GUARD, w, t / (su * 0.65));
  if (t < su) return mix(w, hit, (t - su * 0.65) / (su * 0.35));
  if (t < su + ac) return hit;
  return t < su + ac + rc * 0.45 ? mix(hit, over, (t - su - ac) / (rc * 0.45)) : mix(over, GUARD, (t - su - ac - rc * 0.45) / (rc * 0.55));
}
export function drawNeo(g, anim, animT, x, y, dir, o = {}) {
  if (!IMG.rig || !IMG.rig.complete) return;
  const n = /^nt\d/.test(anim) ? +anim[2] : -1, run = anim === 'run' || anim === 'dash', s = Math.sin(animT * (run ? 13 : 8)), c = Math.cos(animT * (run ? 13 : 8)), br = Math.sin(animT * 2.6);
  let P = [br, 3 * br, -8, 3 * br, -8, 0, 0, 0, 0, br];
  if (n >= 0) P = pose(n, animT);
  else if (run) P = [14, s * 55, -85, -s * 55, -85, -s * 45, 25 + 45 * Math.max(0, c), s * 45, 25 + 45 * Math.max(0, -c), -Math.abs(c) * 3];
  else if (anim === 'walk') P = [3, s * 22, -18, -s * 22, -18, -s * 25, 5 + 25 * Math.max(0, c), s * 25, 5 + 25 * Math.max(0, -c), -Math.abs(c) * 1.5];
  else if (anim === 'jump') P = [6, -70, -50, 30, -40, -60, 85, -5, 55, 0];
  else if (anim === 'fall') P = [2, -95, -30, -70, -30, -30, 30, 10, 40, 0];
  else if (anim === 'land' || anim === 'crouch' || anim === 'block') P = [18, -30, -80, -10, -80, -50, 90, 10, 60, 30];
  else if (anim === 'hurt' || anim === 'knockback' || anim === 'ko' || anim === 'stunned') P = [-20, 40, -40, 65, -50, -28, 30, 10, 20, 2];
  else if (o.note || o.noteB) P = [8, -30, -85 + s * 7, -40, -80, 0, 0, 0, 0, 0];
  const [b, fa, fe, ba, be, fl, fk, bl, bk, sink] = P;
  g.save(); g.translate(x, y); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha; if (anim === 'ko') { g.translate(20, -6); g.rotate(-90 * R); }
  g.scale(S, S); g.translate(-128, -374 + sink); g.imageSmoothingEnabled = false;
  const torso = () => { g.save(); g.translate(128, 212); g.rotate(b * R); g.translate(-128, -212); };
  torso(); limb(g, 1, 118, 120, 118, 164, ba, be, 14, true); g.restore();
  limb(g, 3, 126, 212, 122, 285, bl, bk, -8, true); limb(g, 3, 126, 212, 122, 285, fl, fk, 4);
  torso(); seg(g, 0, 128, 212, 0); limb(g, 1, 114, 120, 114, 164, fa, fe, 0); g.restore();
  g.restore();
  if (o.note || o.noteB) pic(g, IMG.book, x + 11 * dir, y - 28, 11, 0.1 * dir);
  if (n >= 0 && !o.ghost) { const t = STEPS[n].t, u = (animT - t[0] * 0.6) / 0.2; if (u >= 0 && u < 1) { const low = n === 3; pic(g, IMG.swing, x + (14 + u * 6) * dir, y - (low ? 8 : n > 5 ? 28 : 35), 34 + (n > 6 ? 16 : u * 8), n === 2 ? -1.2 * dir : (n % 2 ? 0.2 : -0.1) * dir, dir, 1 - u * u); } }
}
/** Notebook, auto en trefeffecten in de wereld. */
export function drawNeoWorld(g, fighters, now) {
  for (const f of fighters) {
    if (f.id !== 'taiga') continue;
    const a = f.act;
    if (a && a.type === 'neo') {                          // boek uit de zak, dan zichtbaar schrijven
      const pull = Math.min(1, a.t / 0.4), bx = f.x + 12 * f.dir * pull, by = f.y - 22 - 12 * pull;
      pic(g, IMG.book, bx, by, 8 + 8 * pull);
      if (pull === 1) {
        const k = Math.min(1, (a.t - 0.4) / (WRITE - 0.4));
        g.save(); g.fillStyle = '#f4ead8'; g.fillRect(f.x - 20, f.y - 68, 40, 12); g.strokeStyle = '#111'; g.lineWidth = 0.8; g.beginPath();
        for (let i = 0; i < 34 * k; i++) g.lineTo(f.x - 17 + i, f.y - 62 + Math.sin(i * 2.1) * 3);
        g.stroke(); g.fillStyle = '#b3101c'; g.fillRect(f.x - 17 + 34 * k, f.y - 66, 2, 7); g.restore();
      }
    }
    const c = f.neoCar;
    if (c && c.drop) { const u = Math.min(1, c.t / 0.6), p = 0.5 + 0.5 * Math.sin(c.t * 24);
      g.strokeStyle = `rgba(230,20,40,${0.5 + 0.5 * p})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(c.x, c.floor - 1, 30 + p * 6, 5 + p, 0, 0, 7); g.stroke(); pic(g, IMG.car, c.x, c.y, 76, (Math.PI / 2 + (1 - u) * Math.PI * 4) * c.dir, c.dir);
      g.fillStyle = 'rgba(196,16,30,.6)'; for (let i = -2; i <= 2; i++) g.fillRect(c.x + i * 9, c.y - 75 - (i & 1) * 14, 2, 30); }
    else if (c) {
      const shake = c.t < 0.4 ? Math.sin(c.t * 90) : 0;
      for (let i = 0; i < 6; i++) { const q = (c.t * 3 + i / 6) % 1; g.fillStyle = `rgba(150,130,130,${0.6 * (1 - q)})`; g.beginPath(); g.arc(c.x - c.dir * (32 + q * 30), c.y - 4 - q * 6, 2 + q * 6, 0, 7); g.fill(); }
      if (c.v > 80) { g.fillStyle = '#c4101e'; for (let i = 0; i < 3; i++) g.fillRect(c.x - c.dir * 40 - (c.dir > 0 ? 30 : 0), c.y - 8 - i * 8, 30, 1); }
      const bob = c.v > 80 ? Math.sin(c.t * 38) * 0.8 : shake, tilt = c.t > 0.4 && c.v < c.max ? -0.05 * c.dir : 0;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(c.x, c.y - 1, 40, 3, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,230,170,.18)'; g.beginPath(); g.moveTo(c.x + 36 * c.dir, c.y - 15); g.lineTo(c.x + 90 * c.dir, c.y - 24); g.lineTo(c.x + 90 * c.dir, c.y); g.fill();
      pic(g, IMG.car, c.x, c.y - 17 + bob, 80, tilt, c.dir);
      g.strokeStyle = '#ddd'; g.lineWidth = 0.7;
      for (const wx of [-30, 2.5]) for (let i = 0; i < 3; i++) { const q = c.x * 0.22 + i * 2.09, cx = c.x + wx * c.dir, cy = c.y - 10.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(q) * 3.6, cy + Math.sin(q) * 3.6); g.stroke(); }
    }
    const e = f.neoFx;
    if (e) { e.born = e.born ?? now; const u = (now - e.born) / 0.45; if (u < 1) pic(g, e.drop ? IMG.slam : IMG.crash, e.x, e.y - (e.drop ? 24 : 22), (e.drop ? 90 : 100) * (0.7 + 0.3 * Math.min(1, u * 3)), 0, e.dir, 1 - u * u); else f.neoFx = null; }
    for (const v of fighters) {                           // J-treffer: alleen als de klap echt raakte
      if (v === f || !a || a.type !== 'move' || !a.id.startsWith('nt') || !a.hit.has(v)) continue;
      a.fxAt = a.fxAt ?? now; const u = (now - a.fxAt) / 0.2; if (u < 1) pic(g, IMG.hit, v.x - 4 * f.dir, v.y - (a.id === 'nt3' ? 6 : 34), 30 + u * 12, 0, f.dir, 1 - u);
    }
  }
}
