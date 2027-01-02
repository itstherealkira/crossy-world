// Taiga's scythe: vasthouden, 5 J-aanvallen en eigen VFX. MOVES/scytheMove zijn zonder DOM.
// Hand en schouder per character, gemeten op de idle-sprite: [handX, handY, schouderX, schouderY, mouwkleur, huid]
const BODY = {
  taiga: [-1.4, -18.8, -1.5, -31, '#b99b83'], akuma: [3.3, -13.8, .4, -24.5, '#7a0f1e'], kage: [3.2, -13.8, .4, -24.5, '#111a40'],
  hisoka: [7, -27, 2.6, -31.7, '#bfe2f5', '#f4e3ee'], kael: [2.4, -18.5, -.8, -29.6, '#2a2a38'], ase: [-1, -21, 0, -29.5, '#7cc0f5'],
  lia: [3.8, -12.8, 1.7, -23, '#f2c4a8'], chloe: [1.6, -19.7, 1, -31, '#e8d4d0'], bram: [.5, -18.4, -.8, -32, '#1a1f38'],
  eggi: [.8, -23.5, .3, -29.5, '#f0ece8'], venom: [-1, -15, 0, -24, '#e8b9a0'], liya: [3, -17.5, -1, -28, '#7a4a28'],
  mischa: [5, -22, 2, -30, '#a35a3c', '#a35a3c'], sally: [8.5, -24, 2.4, -28, '#b5703f', '#b5703f'], abi: [-.3, -20, -1.6, -29, '#f5c518', '#b5764c'], aya: [1.3, -20.7, -.8, -29, '#e8dcc8'],
};
const body = (id) => BODY[id] || BODY.taiga;
const RIG = ['taiga', 'akuma', 'kage'];
// arm/wpn = [aanzet, einde] in radialen; box(bh) = hitbox t.o.v. de voeten (kijkrichting rechts); vfx = [draaiing, hoogteschaal]
export const SCYTHE = [
  { name: 'Reaping Cut', t: [.09, .09, .16], dmg: 6, kb: 100, ang: 25, arm: [-2.2, .5], wpn: [-1.5, .9], box: (h) => [2, -h - 4, 30, h - 4], vfx: [[.4, 1]] },
  { name: 'Rising Crescent', t: [.08, .09, .16], dmg: 6, kb: 130, ang: 75, arm: [1.2, -1.3], wpn: [1.2, -1.3], box: (h) => [2, -h - 12, 28, h + 6], vfx: [[-.5, -1]] },
  { name: 'Grave Sweep', t: [.1, .1, .17], dmg: 7, kb: 120, ang: 60, arm: [1.7, .3], wpn: [-.4, 1], box: () => [2, -15, 36, 15], vfx: [[0, -.5]] },
  { name: 'Full Moon', t: [.11, .2, .18], dmg: 8, kb: 150, ang: 40, arm: [-3.1, 3.1], wpn: [-1.6, 4.7], box: (h) => [-28, -h - 4, 58, h], vfx: [[0, 1], [Math.PI, 1]] },
  { name: 'Death Harvest', t: [.18, .12, .28], dmg: 14, kb: 300, ang: 45, arm: [-2.8, .8], wpn: [-2.4, 1.3], box: (h) => [0, -h - 14, 42, h + 14], vfx: [[.65, 1.15]] },
];
export const scytheMove = (f, n) => { const s = SCYTHE[n], [x, y, w, h] = s.box(f.bh || 34);
  return { anim: 'idle', t: s.t, hit: { x, y, w, h }, dmg: s.dmg, kb: s.kb, ang: s.ang, sfx: 'punch', lunge: n === 4 ? 90 : 40, slide: true, fxp: n === 4 ? 3 : 1 }; };

const load = (n) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = `./assets/taiga/shopvfx/scy-${n}.png`; return i; };
const IMG = { weapon: load('weapon'), aura: load('aura'), swing: load('swing'), hit: load('hit') };
const ok = (i) => i && i.complete && i.naturalWidth;
const out = (u) => 1 - (1 - u) ** 3, mix = (a, b, u) => a + (b - a) * u, clamp = (u) => Math.max(0, Math.min(1, u));
/** Waar hand en zeis nu zijn (lokaal, kijkrichting rechts). */
export function scythePose(f, t) {
  const [hx, hy, sx, sy] = body(f.id), rest = { gx: hx, gy: hy, rot: -.15 + Math.sin(t * 2.5) * .06, sx, sy, swing: false };
  const a = f.act; if (!a || a.scythe === undefined) return rest;
  const s = SCYTHE[a.scythe], [st, ac, rc] = s.t, len = Math.max(8, Math.hypot(hx - sx, hy - sy));
  const ra = Math.atan2(hy - sy, hx - sx);
  let arm, rot, k = 1;
  if (a.t < st) { const u = out(clamp(a.t / (st * .7))); arm = mix(ra, s.arm[0], u); rot = mix(-.15, s.wpn[0], u); k = u; }
  else if (a.t < st + ac) { const u = out((a.t - st) / ac); arm = mix(s.arm[0], s.arm[1], u); rot = mix(s.wpn[0], s.wpn[1], u); }
  else { const u = out(clamp(((a.t - st - ac) / rc - .35) / .65)), turn = Math.round((s.wpn[1] + .15) / 6.283) * 6.283; arm = mix(s.arm[1], ra, u); rot = mix(s.wpn[1], turn - .15, u); k = 1 - u; }
  const reach = mix(len, len + 1.5, k);
  return { gx: mix(hx, sx + Math.cos(arm) * reach, k), gy: mix(hy, sy + Math.sin(arm) * reach, k), rot, sx, sy, swing: true };
}
export const scytheHides = (f) => !!(f.act && f.act.scythe !== undefined && RIG.includes(f.id));
export function drawScythe(g, f, x, y, dir, t, alpha = 1) {
  if (!ok(IMG.weapon)) return;
  const p = scythePose(f, t), [, , , , sleeve, skin = '#f2cfae'] = body(f.id), k = (f.bh || 34) * 1.2 / 470;
  const dot = (X, Y, w, c) => { g.fillStyle = c; g.fillRect(Math.round((X - w / 2) * 2) / 2, Math.round((Y - w / 2) * 2) / 2, w, w); };
  g.save(); g.globalAlpha = alpha; g.translate(Math.round(x), Math.round(y)); g.scale(dir, 1); g.imageSmoothingEnabled = false;
  g.save(); g.translate(p.gx, p.gy); g.rotate(p.rot); g.scale(k, k); g.translate(-205, -320);
  g.drawImage(IMG.weapon, 0, 0);
  if (dir < 0) { g.save(); g.beginPath(); [[253, 86], [305, 63], [338, 135], [284, 160]].forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.clip();   // boek niet spiegelen
    g.translate(296, 111); g.rotate(-.38); g.scale(-1, 1); g.rotate(.38); g.translate(-296, -111); g.drawImage(IMG.weapon, 0, 0); g.restore(); }
  if (p.swing && ok(IMG.aura)) g.drawImage(IMG.aura, Math.sin(t * 20) * 6, 0);
  g.restore();
  if (p.swing) for (const [w, c] of [[4, '#14101a'], [2.5, sleeve]]) for (let i = 0; i <= 12; i++) dot(mix(p.sx, p.gx, i / 13), mix(p.sy, p.gy, i / 13), w, c);   // arm van schouder naar steel
  dot(p.gx, p.gy, 4, '#14101a'); dot(p.gx, p.gy, 3, skin); dot(p.gx, p.gy, 1, '#14101a');   // vuist om de steel
  g.restore();
}
export class ScytheFx {
  constructor() { this.list = []; this.seen = new WeakSet(); this.t = 0; }
  update(dt, fighters) {
    this.t += dt; if (dt <= 0) return;
    this.list.forEach((e) => { e.t += dt; }); this.list = this.list.filter((e) => e.t < e.len);
    for (const f of fighters) {
      const a = f.act;
      if (a && a.scythe !== undefined && a.t >= a.m.t[0] && !this.seen.has(a)) { this.seen.add(a);
        for (const [rot, sy] of SCYTHE[a.scythe].vfx) this.list.push({ k: 'swing', f, box: a.m.hit, rot, sy, dir: f.dir, t: 0, len: a.scythe === 3 ? .34 : .26 }); }
      if (f.scyHits) { for (const h of f.scyHits) this.list.push({ k: 'hit', ...h, t: 0, len: h.n === 4 ? .5 : .36 }); f.scyHits = null; }
    }
  }
  draw(g) {
    for (const e of this.list) {
      const img = IMG[e.k]; if (!ok(img)) continue;
      const n = e.k === 'swing' ? 8 : 10, fw = img.naturalWidth / n, fh = img.naturalHeight, i = Math.min(n - 1, Math.floor(e.t / e.len * n));
      g.save(); g.imageSmoothingEnabled = false;
      if (e.k === 'swing') {           // past in de hitbox van deze aanval
        const b = e.box, w = b.w * 1.6, h = w / 2 * e.sy;
        g.translate(e.f.x + e.dir * (b.x + b.w / 2), e.f.y + b.y + b.h / 2); g.scale(e.dir, 1); g.rotate(e.rot); g.scale(1, Math.sign(h));
        g.drawImage(img, i * fw, 0, fw, fh, -w / 2, -Math.abs(h) / 2, w, Math.abs(h));
      } else {                         // grootte volgt de lengte van wie geraakt wordt; kern op het trefpunt
        const w = e.bh * (e.n === 4 ? 2.4 : 1.5), h = w * fh / fw;
        g.translate(e.x, e.y); g.scale(e.dir, 1); g.drawImage(img, i * fw, 0, fw, fh, -w * .66, -h * .85, w, h);
      }
      g.restore();
    }
  }
}
