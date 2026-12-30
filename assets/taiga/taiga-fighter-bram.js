// BRAM: J = 8-hit combo, K = Surf Rush (board), U = Rescue Ring (gooit en sleurt terug), I = Riptide Slam (grijpworp), O = Final Whistle (150%+).
import { part } from './taiga-fighter-mip.js';
import * as X from './taiga-fighter-pix.js';
import { chloePose } from './taiga-fighter-chloe.js';
import { drawBeach } from './taiga-fighter-bram-beach.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const img = (n) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = './assets/taiga/bram-' + n + '.png'; return i; };
const P = { hair: img('hair') };
for (const n of ['torso', 'uarm', 'farm', 'thigh', 'shin', 'uarm-far', 'farm-far', 'thigh-far', 'shin-far']) { P[n] = img(n); }
const H = 44, K = H / 398, HIPY = 214, KNEE = 76, SOLE = 108, FLOOR = 232;

const add = (fx, k, x, y, life, o = {}) => fx.lia.push({ k, x, y, t: 0, life, dir: 1, size: 1, ...o });
const mv = (anim, dmg, kb, ang, lift, x, y, w, h, extra = {}) => ({ anim, t: [0.09, 0.08, 0.15], hit: { x, y, w, h }, dmg, kb, ang, lift, sfx: lift ? 'punchHeavy' : 'punch', lunge: 46, slide: true, chainWindow: 0.5, fxp: lift ? 2 : 1, ...extra });
// Combo-opbouw: 2 snelle starters, 4 midden-slagen, 1 opening (veeg/hakschop), 1 launcher als afsluiter.
const lt = (anim, dmg, extra) => mv(anim, dmg, 12, 8, 0, 0, -38, 30, 24, { t: [0.07, 0.07, 0.13], chainWindow: 0.55, lunge: 56, ...extra });
export const BRAM_MOVES = {
  br1: lt('bmJab', 3), br2: lt('bmCross', 3), br3: lt('bmElbow', 3), br4: lt('bmKnee', 3, { hit: { x: 0, y: -30, w: 28, h: 24 } }),
  br5: lt('bmSpin', 4, { hit: { x: -4, y: -42, w: 40, h: 24 }, kb: 14 }), br6: lt('bmSweep', 4, { hit: { x: 0, y: -16, w: 36, h: 16 }, sfx: 'kickHeavy', kb: 14 }),
  br7: lt('bmAxe', 4, { hit: { x: 0, y: -50, w: 34, h: 50 }, sfx: 'kickHeavy', kb: 16 }),
  br8: mv('bmRise', 9, 190, 82, 240, -2, -54, 32, 54, { t: [0.1, 0.1, 0.24], lunge: 60 }),
  brSlide: mv('bmSurf', 11, 160, 55, 190, -4, -30, 36, 30, { t: [0.1, 0.34, 0.2], lunge: 90, drive: 250, slide: false, sfx: 'kickHeavy' }),
};
// [armA, elleboog, armVer, elleboogVer, been, knie, beenVer, knieVer, romp, lift]
const REST = [0.05, -0.1, -0.05, -0.1, -0.05, 0.05, 0.08, 0.05, 0, 0];
const ATK = {
  bmJab: [[0.3, -2, -0.4, -1.6, -0.2, 0.3, 0.3, 0.3, -0.1, 0], [-1.55, 0, 0.5, -1.8, -0.4, 0.4, 0.4, 0.2, 0.15, 0]],
  bmElbow: [[0.9, -2.3, -0.4, -1.5, -0.2, 0.3, 0.3, 0.3, -0.2, 0], [-1.5, -2.4, 0.6, -1.2, -0.6, 0.6, 0.5, 0.2, 0.3, 0]],
  bmKnee: [[-1, -1.2, -0.8, -1.2, 0.2, 0.4, 0.2, 0.3, 0.1, 0], [0.5, -1, -0.9, -1.4, -1.7, 2.0, 0.3, 0.1, -0.15, 3]],
  bmSpin: [[1.2, -0.5, -1.2, -0.8, -0.2, 0.3, 0.3, 0.3, -0.3, 0], [-1.7, -0.1, 1.5, -0.2, -0.5, 0.3, 0.6, 0.3, 0.25, 4]],
  bmSweep: [[0.4, -1, -0.5, -1, -0.8, 1.6, 0.3, 1.5, 0.3, 0], [0.9, -0.4, -1.1, -0.6, -1.45, 0.05, 0.4, 2.2, -0.25, 0]],
  bmCross: [[-0.8, -1.8, 0.8, -2.2, -0.25, 0.3, 0.3, 0.4, -0.18, 0], [0.4, -2.0, -1.7, 0, -0.8, 0.7, 0.75, 0.2, 0.36, 0]],
  bmAxe: [[0.9, -0.9, -1.2, -0.7, -2.7, 0.15, 0.15, 0.2, -0.3, 6], [0.3, -0.8, -0.8, -0.9, -1.0, 0.05, 0.45, 0.7, 0.3, 0]],
  bmThrow: [[1.6, -0.9, -0.8, -1.2, -0.4, 0.5, 0.4, 0.3, -0.3, 0], [-1.6, -0.05, 0.9, -0.5, -0.8, 0.7, 0.7, 0.2, 0.3, 0]],
  bmSurf: [[0.5, -0.5, -0.4, -0.5, -0.5, 0.9, 0.2, 0.6, 0.1, 0], [-1.3, -0.4, 1.5, -0.3, -0.9, 1.3, 0.55, 0.9, 0.25, 0]],
  bmRise: [[0.6, -1.8, -0.5, -1.4, -0.8, 1.4, 0.4, 1.2, 0.35, 0], [-2.95, -0.1, 0.7, -0.8, -0.9, 1.4, 0.2, 0.3, -0.15, 12]],
  bmSlide: [[0.8, -0.6, -0.8, -0.8, -0.6, 0.8, 0.3, 0.8, -0.3, 0], [1.4, -0.3, -1.9, -0.3, -1.4, 0.05, -0.4, 1.9, -0.75, 0]],
  bmWhistle: [[-1.2, -1.9, 0.4, -0.5, -0.2, 0.2, 0.3, 0.2, -0.1, 0], [-1.35, -2.2, 0.9, -0.3, -0.4, 0.3, 0.45, 0.2, -0.22, 0]],
  bmCarry: [[-2.8, -0.3, -2.7, -0.3, -0.5, 0.8, 0.4, 0.7, -0.1, 0], [-0.9, -0.2, -0.8, -0.2, -0.8, 1.2, 0.5, 1.0, 0.45, 0]],
};
function pose(anim, t) {
  const a = ATK[anim]; if (!a) return chloePose(anim, t, {});
  const [w, s] = a, long = anim === 'bmSurf' ? 0.34 : anim === 'bmWhistle' || anim === 'bmThrow' ? 0.4 : 0.09;
  const mixP = (p, q, u) => p.map((v, i) => mix(v, q[i], ease(u)));
  const over = w.map((v, i) => s[i] + (s[i] - v) * (i < 4 ? 0.1 : 0.04));
  return t < 0.08 ? mixP(REST, w, t / 0.08) : t < 0.11 ? mixP(w, over, (t - 0.08) / 0.03) : t < 0.15 ? mixP(over, s, (t - 0.11) / 0.04) : t < 0.11 + long ? s : mixP(s, REST, (t - 0.11 - long) / 0.18);
}
// Het haar volgt met vertraging (veer). Alleen tekenlaag: netcode merkt niets.
function sway(body, q, o) {
  const now = (typeof performance === 'undefined' ? 0 : performance.now()) / 1000, dt = clamp(now - (body.brT ?? now - 0.016), 0, 0.04); body.brT = now;
  const s = body.br || (body.br = { x: 0, y: 0, vx: 0, vy: 0 });
  const tx = clamp(-Math.abs(o.vx || 0) / 18 + (body.brQ ? (body.brQ[0] - q[0]) * 6 + (body.brQ[8] - q[8]) * 30 : 0), -11, 11);
  const ty = clamp(-(o.vy || 0) / 35 + (body.brQ ? (q[9] - body.brQ[9]) * 2 : 0), -8, 8); body.brQ = q;
  s.vx += ((tx - s.x) * 220 - s.vx * 11) * dt; s.vy += ((ty - s.y) * 220 - s.vy * 11) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
  return s;
}
// Pixel-VFX per aanval (alleen water, schuim, plank en boei; geen extra ledematen)
const SEA = ['#0a4e66', '#1fb6c6', '#b8fbff'], SUN = ['#8a5208', '#ffc22e', '#fff3c0'];
function attackFx(g, anim, t, x, y, dir) {
  if (!ATK[anim] || anim === 'bmWhistle' || anim === 'bmCarry' || anim === 'bmThrow' || t < 0.045 || t > 0.4) return;
  const C = ['#1c2f7a', '#5f8cff', '#e8f0ff'], u = X.clamp((t - 0.055) / 0.07, 0, 1), f = X.clamp((t - 0.09) / 0.25, 0, 1);
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1);
  const sw = (cx, cy, r, a0, a1, th, cols = C, sy) => { if (t < 0.22) X.smear(g, cx, cy, r, a0 + (a1 - a0) * Math.max(0, f * 2.2 - 0.3), a0 + (a1 - a0) * u, th * (1 - f * 0.7), cols, sy); };
  const hit = (hx, hy, r) => { X.burst(g, hx, hy, (t - 0.085) / 0.16, r, [C[1], C[2]]); X.drops(g, hx, hy, f, 6 + r / 2, r * 1.8, C); };
  if (anim === 'bmJab') { for (const o of [-3, 3]) X.line(g, C[1], 6 + f * 18, -35 + o, 20 + u * 6, -35 + o); hit(27, -35, 8); }
  else if (anim === 'bmCross') { X.line(g, C[0], 0, -34, 26 * u, -34, 4 * (1 - f)); X.line(g, C[2], 4, -34, 26 * u, -34, 1); hit(29, -34, 11); }
  else if (anim === 'bmElbow') { sw(4, -34, 22, -2.1, 0.4, 7); hit(23, -34, 11); }
  else if (anim === 'bmKnee') { sw(0, -20, 24, 1.8, -0.6, 8); hit(21, -28, 12); }
  else if (anim === 'bmSpin') { sw(0, -32, 30, 3.4, 0, 9, C, 0.45); sw(0, -26, 24, -0.4, -3.4, 4, SUN, 0.45); hit(31, -33, 12); }
  else if (anim === 'bmSweep') { sw(0, -9, 33, 2.9, 0, 8, C, 0.35); hit(31, -6, 10); if (f > 0 && f < 1) for (let i = 0; i < 6; i++) X.disc(g, '#cfc3a8', 6 + i * 6 + f * 6, -2 - f * (i % 3) * 3, 2.5 * (1 - f)); }
  else if (anim === 'bmAxe') { sw(2, -30, 30, -2.0, 0.9, 11, SUN); hit(26, -12, 13); if (t > 0.1 && f < 1) for (let i = -3; i <= 3; i++) X.line(g, i % 2 ? SUN[1] : SUN[2], 26 + i * 4, -1, 26 + i * (5 + f * 6), -2 - (8 - Math.abs(i) * 2) * (1 - f), 1); }
  else if (anim === 'bmRise') { sw(0, -30, 34, 2.1, -1.9, 13); sw(-2, -30, 25, 2.3, -1.6, 6, SUN); const h = 70 * X.ease((t - 0.07) / 0.14) * (1 - f);
    for (let j = 0; j < h; j += 3) { const w = 5 * (1 - j / 75) + 1; X.px(g, C[1], 16 - w + Math.sin(j * 0.3 + t * 40) * 3, -6 - j, w, 3); X.px(g, C[2], 17 + Math.cos(j * 0.25 + t * 34) * 4, -6 - j, 2, 3); }
    hit(20, -54, 17); }
  else if (anim === 'bmSurf') {                                    // surfplank met golfje eronder
    const g2 = 1 - X.ease((t - 0.52) / 0.12), bob = Math.round(Math.sin(t * 30));
    if (g2 > 0) { for (let i = 0; i < 40; i++) { const k = i / 40, w = (4 + 9 * Math.sin(Math.PI * Math.min(0.95, k * 0.85))) * g2; X.px(g, SEA[0], 16 - i, -w + 3, 1, w); X.px(g, SEA[1], 16 - i, -w + 4, 1, w * 0.55); X.px(g, '#f6ffff', 16 - i, -w + 2 + (i % 4 === 0 ? -1 : 0), 1, 2); }
      for (let i = 0; i < 26; i++) { const k = i / 25, w = Math.max(1, 3.6 * Math.sin(Math.PI * (0.08 + k * 0.86))); X.px(g, '#4a1010', -12 + i, -w / 2 + bob - 1, 1, w + 2); X.px(g, i % 9 < 3 ? '#ffffff' : '#e8323c', -12 + i, -w / 2 + bob, 1, w); }
      X.drops(g, -20, -8, (t * 4) % 1, 9, 24, SEA); X.drops(g, -10, -4, (t * 4 + 0.5) % 1, 9, 18, SEA); for (let i = 0; i < 4; i++) X.line(g, '#f6ffff', -34 - i * 7, -36 + i * 9, -22 - i * 4, -36 + i * 9); }
    if (t > 0.1 && t < 0.3) hit(22, -20, 14); }
  g.restore();
}
// reddingsboei (rood-wit) met touw
function buoy(g, x, y, r, spin) {
  X.disc(g, '#4a0c10', x, y, r + 1); X.disc(g, '#f4f4f4', x, y, r);
  for (let i = 0; i < 4; i++) { const a = spin + i * Math.PI / 2; for (let k = -0.38; k <= 0.38; k += 0.12) X.line(g, '#e0242c', x + Math.cos(a + k) * r * 0.5, y + Math.sin(a + k) * r * 0.5, x + Math.cos(a + k) * r, y + Math.sin(a + k) * r); }
  X.disc(g, '#4a0c10', x, y, r * 0.48); X.disc(g, '#241c38', x, y, r * 0.48 - 1);
}
const rope = (g, x0, y0, x1, y1, sag, t) => { let px0 = x0, py0 = y0; for (let i = 1; i <= 16; i++) { const k = i / 16, x = X.mix(x0, x1, k), y = X.mix(y0, y1, k) + Math.sin(k * Math.PI) * sag + Math.sin(k * 14 - t * 30) * 1.2 * Math.sin(k * Math.PI); X.line(g, i % 2 ? '#e0242c' : '#f4f4f4', px0, py0, x, y, 1); px0 = x; py0 = y; } };
// U: fluitsignaal (geluidsbogen) + boei. I: waterhoos tijdens de sprong.
function auras(g, anim, t, x, y, dir, act) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1);
  if ((anim === 'bmWhistle' || anim === 'bmThrow') && t < 0.3) for (let i = 0; i < 3; i++) { const u = (t - i * 0.05) / 0.2; if (u < 0 || u > 1) continue; X.ring(g, i % 2 ? '#ffffff' : '#ffd93a', 8, -36, 6 + u * 34, 6 + u * 24, u < 0.5 ? 2 : 1, 0, 0, -0.7, 0.7); }
  if (act && act.kind === 'ring' && act.r !== undefined) { rope(g, 10, -28, act.r, -28, act.back ? 1 : 7, t); buoy(g, act.r, -28, 7, t * 24); if (act.r > 20 && !act.back) for (let i = 1; i < 4; i++) X.line(g, '#b8fbff', act.r - 8 - i * 8, -34 + i * 3, act.r - 3 - i * 8, -34 + i * 3); }
  if (anim === 'bmCarry') { for (let i = 0; i < 9; i++) { const a0 = t * 18 + i * 1.4, rx = 8 + i * 3; X.ring(g, SEA[i % 2], 4, 4 - i * 7, rx, 3 + i * 0.4, 2, 0, 0, a0, a0 + 4.2); X.ring(g, SEA[2], 4, 3 - i * 7, rx - 1, 3, 1, 0, 0, a0 + 2.4, a0 + 4.2); } X.drops(g, 0, -40, (t * 2.4) % 1, 12, 40, SEA); }
  g.restore();
}
export function drawBram(g, anim, animT, x, y, dir, o = {}) {
  if (o.costume) { drawBeach(g, anim, animT, x, y, dir, o); return; }           // beach variant: its own module
  if (!P.torso?.complete || !P.torso.naturalWidth) return;
  const q = pose(anim, animT), body = o.body || {}, s = sway(body, q, o);
  const air = anim === 'jump' || anim === 'fall';
  const foot = (h, k) => KNEE * Math.cos(h) + SOLE * Math.cos(h + k), drop = air ? 0 : KNEE + SOLE - Math.max(foot(q[4], q[5]), foot(q[6], q[7]));
  const turn = (px, py, a) => { g.translate(px, py); g.rotate(a); g.translate(-px, -py); };
  const limb = (up, low, px, py, a, jx, jy, c) => { g.save(); turn(px, py, a); part(g, P[up]); turn(jx, jy, c); part(g, P[low]); g.restore(); };
  const lunge = ATK[anim] && anim !== 'bmCarry' ? (animT < 0.05 ? -2.5 * ease(animT / 0.05) : animT < 0.09 ? mix(-2.5, 4, (animT - 0.05) / 0.04) : 4 * (1 - ease((animT - 0.14) / 0.14))) : 0;
  g.save(); g.translate(x + (o.dx || 0) + lunge * dir, y - q[9] + drop * K - (anim === 'bmSurf' && animT < 0.55 ? 4 : 0)); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(20, -7); g.rotate(-Math.PI / 2); }
  g.scale(K, K); g.translate(-66, -398);
  limb('thigh-far', 'shin-far', 64, HIPY, q[6], 64, HIPY + KNEE, q[7]);
  g.save(); turn(64, HIPY, q[8]); limb('uarm-far', 'farm-far', 58, 98, q[2], 58, 157, q[3]); g.restore();
  limb('thigh', 'shin', 68, HIPY, q[4], 68, HIPY + KNEE, q[5]);
  g.save(); turn(64, HIPY, q[8]); part(g, P.torso);
  if (P.hair.naturalWidth) { g.save(); turn(68, 45, s.x * 0.012); (g.translate(s.x * 0.25, s.y * 0.35), part(g, P.hair)); g.restore(); }
  limb('uarm', 'farm', 56, 98, q[0], 58, 157, q[1]); g.restore();
  g.restore();
  if (!o.ghost) attackFx(g, anim, animT, x + lunge * dir, y, dir);
  auras(g, anim, animT, x, y, dir, body.act && body.act.type === 'bram' ? body.act : null);
}

export const bramMethods = {
  bramActions(f) {
    if (f.costume) { this.beachActions(f); return; }               // beach variant has its own moves
    const I = f.in, a = f.act, free = !a;
    const go = (kind, anim) => { f.act = { type: 'bram', kind, anim, t: 0, victim: null }; this.emit('sfx', 'wrath'); };
    if (I.buf.fin && free) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    if (I.buf.sk1 && free && !(f.cd.brU > 0)) { delete I.buf.sk1; f.cd.brU = 8; go('ring', 'bmThrow'); return; }
    if (I.buf.sk2 && free && f.grounded && !(f.cd.brI > 0)) { delete I.buf.sk2; f.cd.brI = 8; go('slam', 'bmSlide'); return; }
    if (I.buf.kick && free && !(f.cd.brK > 0)) { delete I.buf.kick; f.cd.brK = 4; this.startMove(f, 'brSlide'); return; }
    if (!I.buf.atk || (a && !(a.type === 'move' && a.phase === 2))) return;
    delete I.buf.atk;
    f.brStep = this.time - (f.brLast ?? -9) < 0.9 ? ((f.brStep || 0) + 1) % 8 : 0; f.brLast = this.time;
    this.startMove(f, 'br' + (f.brStep + 1));
  },
  bramAct(f, a, dt) {
    if (a.kind === 'surf') { this.beachSurf(f, a, dt); return; }
    const T = (a.t += dt), d = f.dir, fx = this.fx, at = (s) => T >= s && T - dt < s;
    if (a.kind === 'ring') {                           // Rescue Ring: fluit, gooi de boei, haal de drenkeling binnen
      if (f.grounded) f.vx = 0;
      if (at(0.02)) this.emit('sfx', 'wrath');
      if (T < 0.11) return;
      if (!a.back) {
        a.r = Math.min(150, 14 + (T - 0.11) * 520);
        const v = this.enemies(f).find((o) => !o.invuln && !o.held && (o.x - f.x) * d > 0 && Math.abs(Math.abs(o.x - f.x) - a.r) < 13 && Math.abs(o.y - f.y) < 26);
        if (v) { this.cancelAct(v); v.act = null; v.damage = Math.min(200, v.damage + 7); v.stun = 0.85; v.stunKind = 'dizzy'; v.hitstun = 0; a.got = v; a.back = T; a.r = Math.abs(v.x - f.x); this.freeze = 0.09; fx.shake = 4; add(fx, 'spark', v.x, v.y - 24, 0.25, { size: 1.4 }); fx.burst(v.x, v.y - 24, '#b8fbff', 14, 140, 0.35, 2, 200); fx.text('GOTCHA!', v.x, v.y - 48, { color: '#ffe680', size: 8, vy: -24, life: 0.8 }); this.emit('sfx', 'punchHeavy'); this.checkKO(v, f); }
        else if (a.r >= 150) a.back = T;
      } else {
        a.r = Math.max(14, a.r - dt * 560);
        const v = a.got; if (v && v.alive) { const tx = f.x + d * Math.max(22, a.r); v.x += (tx - v.x) * Math.min(1, dt * 22); v.vx = 0; }
        if (a.r <= 14) f.act = null;
      }
      return;
    }
    if (!a.victim) {                                   // Tidal Slam: aanloop en grijpen
      f.vx = d * 210;
      const v = this.enemies(f).find((o) => !o.invuln && !o.held && Math.abs(o.x - f.x) < 24 && Math.abs(o.y - f.y) < 24);
      if (v) { this.cancelAct(v); v.act = null; v.held = f; v.hitstun = 0; a.victim = v; a.t = 0; a.y0 = f.y; a.anim = 'bmCarry'; this.emit('sfx', 'punchHeavy'); fx.shake = 3; }
      else if (T > 0.36) { f.act = null; f.vx = 0; }
      return;
    }
    const v = a.victim, u = clamp(T / 0.7, 0, 1); v.chRot = -d * Math.PI * ease(u / 0.8);
    f.grounded = false; f.vx = d * 40; f.vy = 0; f.y = a.y0 - Math.sin(u * Math.PI) * 70;
    v.x = f.x + d * mix(-2, 18, ease((u - 0.6) / 0.4)); v.y = f.y - mix(40, 0, ease((u - 0.6) / 0.4)); v.vx = v.vy = 0; v.dir = -d;
    if (u >= 1) {
      v.held = null; v.chRot = 0; f.act = null; this.freeze = 0.14; add(fx, 'impactframe', v.x, v.y - 10, 0.08); add(fx, 'shock', v.x, v.y, 0.5, { size: 1.8 }); add(fx, 'crack', v.x, v.y, 1.2, { size: 1.5 }); for (const o of [-20, 20]) add(fx, 'dust', v.x + o, v.y, 0.55, { size: 1.8 }); v.damage = Math.min(200, v.damage + 16); v.hitstun = 0.45; v.vx = d * 150; v.vy = -220; v.grounded = false;
      fx.burst(v.x, v.y - 4, '#7fe8f0', 30, 190, 0.5, 2, 300); fx.shake = 8; this.emit('sfx', 'punchHeavy'); this.checkKO(v, f);
    }
  },
  updateBramCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, g = ease(T / 0.9);
    f.pose.big = t.pose.big = 1 + 1.4 * g;
    const tx = 300, hit = (c, n, s) => { add(fx, 'spark', t.x, t.y - 55, 0.25, { size: 2.4 }); add(fx, 'shock', t.x, t.y - 55, 0.3, { size: 1.6 }); add(fx, 'impactframe', t.x, t.y - 55, 0.05); fx.burst(t.x, t.y - 50, c, n, 220, 0.45, 3, 0); fx.shake = s; this.emit('sfx', 'punchHeavy'); };
    const say = (txt) => fx.text(txt, 240, 70, { color: '#ffe680', size: 14, vy: -8, life: 1 });
    if (at(0.1)) { fx.tint.to = 0.35; fx.tint.color = '#04142a'; }
    for (let i = 0; i < 6; i++) if (at(1.62 + i * 0.45)) { const side = i % 2 ? 1 : -1; for (const o of [-30, 0, 30]) fx.streak(tx + side * 150, FLOOR - 60 + o, tx - side * 60, FLOOR - 60 + o * 0.4, i % 2 ? '#7fe8f0' : '#ffe680', 0.25, o ? 3 : 7); add(fx, 'dust', tx + side * 60, FLOOR, 0.5, { size: 2.4 }); }
    if (T < 1.6) {
      f.x = mix(C.ax0, 140, g); f.y = mix(C.ay0, FLOOR, g); t.x = mix(C.tx0, tx, g); t.y = mix(C.ty0, FLOOR, g); f.dir = 1; t.dir = -1;
      setA(f, T > 0.9 ? 'bmWhistle' : 'idle'); setA(t, 'idle'); if (at(1)) say('FINAL WHISTLE!');
    } else if (T < 4.3) {                              // zes flitsaanvallen, om en om
      const n = Math.floor((T - 1.6) / 0.45), side = n % 2 ? 1 : -1;
      f.dir = -side; f.x = tx + side * (50 - 70 * ease(((T - 1.6) % 0.45) / 0.3)); setA(t, 'hurt');
      setA(f, ['bmElbow', 'bmKnee', 'bmSpin', 'bmJab', 'bmSweep', 'bmElbow'][n] || 'bmJab');
      for (let i = 0; i < 6; i++) if (at(1.75 + i * 0.45)) hit(i % 2 ? '#7fe8f0' : '#ffffff', 16, 5);
    } else if (T < 5.2) {                              // opstoot
      const u = ease((T - 4.5) / 0.7); f.dir = 1; f.x = tx - 34; f.y = FLOOR; setA(f, T < 4.5 ? 'idle' : 'bmRise'); t.x = tx; t.y = FLOOR - 95 * u;
      if (at(4.55)) hit('#ffe680', 30, 9);
    } else if (T < 6.2) {                              // boei om de tegenstander en omlaag rukken
      f.x = tx - 100; f.y = FLOOR; f.dir = 1; setA(f, T < 5.6 ? 'bmThrow' : 'bmElbow'); setA(t, 'knockback');
      t.y = T < 5.75 ? FLOOR - 95 : mix(FLOOR - 95, FLOOR, (T - 5.75) / 0.14);
      if (at(5.35)) { hit('#ffe680', 18, 5); say('RESCUE... DENIED!'); }
      if (at(5.9)) { hit('#7fe8f0', 34, 9); add(fx, 'crack', tx, FLOOR, 1.6, { size: 3 }); }
    } else if (T < 8.3) {                              // hij surft een reuzegolf recht door hem heen
      const u = clamp((T - 6.3) / 1.3, 0, 1), nose = mix(-60, 520, u * u * 0.6 + u * 0.4);
      f.dir = 1; f.x = nose - 62; f.y = FLOOR - 62 - Math.sin(T * 9) * 4; setA(f, 'bmSurf'); f.animT = 0.2;
      if (nose < tx) { setA(t, 'ko'); t.y = FLOOR; t.x = tx; } else { setA(t, 'knockback'); t.x = nose + 6; t.y = FLOOR - clamp((T - 7.2) * 4, 0, 1) * 98 - Math.sin(clamp((T - 7.2) * 2.4, 0, 3)) * 36; t.chRot = (T - 7.2) * 11; }
      fx.shake = Math.max(fx.shake, 3);
      if (at(6.35)) { say('SURF\'S UP!'); this.emit('sfx', 'rfSmash'); }
      if (at(7.25)) { add(fx, 'impactframe', tx, t.y - 55, 0.1); hit('#dffcff', 70, 16); fx.burst(tx, FLOOR, '#dffcff', 60, 300, 0.9, 3, 420); this.emit('sfx', 'thud'); }
    } else { t.pose.alpha = 0; if (at(8.3)) say('GAME OVER'); f.x = mix(f.x, 170, 0.12); f.y = mix(f.y, FLOOR, 0.12); f.dir = 1; setA(f, T > 8.8 ? 'victory' : 'land'); }
  },
};

/** tekenlaag van de finisher: boeitouw en de golf waarop hij surft */
export function drawBramCine(g, C, front) {
  const T = C.t, f = C.att, t = C.tgt;
  if (front && T > 5.2 && T < 6.2) { const u = ease((T - 5.2) / 0.2), s = f.pose.big || 1, hx = f.x + 12 * s, hy = FLOOR - 30 * s, bx = mix(hx, t.x, u), by = mix(hy, t.y - 24 * s, u); rope(g, hx, hy, bx, by, T > 5.6 ? 1 : 10, T); buoy(g, bx, by, 10 * s / 2 + 4, T < 5.4 ? T * 24 : 0.4); }
  if (T < 6.3 || T > 8.7) return;
  const u = clamp((T - 6.3) / 1.3, 0, 1), nose = mix(-60, 520, u * u * 0.6 + u * 0.4);
  g.save();
  if (!front) X.wave(g, nose + 4, FLOOR + 22, 118, T);
  else { g.globalAlpha = 1 - ease((T - 8.1) / 0.5);                       // plank onder zijn voeten en schuim ervoor
    if (T < 8.3) { const bx = f.x, by = f.y + 4; for (let i = -44; i <= 44; i++) { const w = 9 * Math.sqrt(Math.max(0, 1 - (i / 45) ** 2)); X.px(g, '#4a1010', bx + i, by - w / 2 - 1, 1, w + 2); X.px(g, Math.abs(i) < 7 || (i > 24 && i < 30) ? '#ffffff' : '#e8323c', bx + i, by - w / 2, 1, w); } }
    for (let x = -20; x < 500; x += 9) { if (x > nose + 40) break; const r = 7 + Math.sin(x * 0.3 + T * 12) * 3; X.disc(g, '#bfe3ee', x, FLOOR + 20, r + 1); X.disc(g, '#f6ffff', x - 2, FLOOR + 18, r * 0.7); }
    X.drops(g, nose, FLOOR - 40, (T * 2.6) % 1, 30, 90, ['#0a3763', '#a5ecf4', '#f6ffff']); }
  g.restore();
}
