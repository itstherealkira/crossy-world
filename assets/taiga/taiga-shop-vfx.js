// Gekochte J-, K- en aura-VFX (frames uit eigen afbeeldingen). Alleen tekenen: de simulatie wordt nooit aangepast.
const load = (n) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = `./assets/taiga/shopvfx/${n}.png`; return i; };
// n = frames, w = breedte in spelpixels, t = duur in s, ax/ay = ankerpunt in het beeld (0..1)
export const SHEETS = {
  'j-swing': { n: 6, w: 70, t: 0.24, ax: 0.62, ay: 0.50 }, 'j-hit': { n: 7, w: 70, t: 0.30, ax: 0.69, ay: 0.51 },
  'k-swing': { n: 8, w: 92, t: 0.42, ax: 0.70, ay: 0.55 }, 'k-text': { n: 8, w: 92, t: 0.42, ax: 0.70, ay: 0.55, tx: 0.385 },
  'k-hit': { n: 11, w: 100, t: 0.55, ax: 0.685, ay: 0.536 }, 'k-hit-text': { n: 11, w: 100, t: 0.55, ax: 0.685, ay: 0.536, tx: 0.407 }, aura: { n: 8, w: 76, t: 0.64, ax: 0.49, ay: 0.93 },
  // Menace Rush (J): boog, letters (nooit gespiegeld) en inslag
  'menace-swing': { n: 8, w: 66, t: 0.36, ax: 0.78, ay: 0.55 }, 'menace-text': { n: 8, w: 66, t: 0.42, ax: 0.78, ay: 0.55, tx: 0.42 }, 'menace-hit': { n: 8, w: 56, t: 0.42, ax: 0.5, ay: 0.5 },
};
for (const [k, s] of Object.entries(SHEETS)) s.img = load(k);
const ready = (s) => s.img && s.img.complete && s.img.naturalWidth;
/** flip spiegelt het beeld; keep = alleen de plaats spiegelen (letters blijven leesbaar). */
function frame(g, name, i, x, y, dir, keep) {
  const s = SHEETS[name]; if (!ready(s)) return;
  const fw = s.img.naturalWidth / s.n, fh = s.img.naturalHeight, w = s.w, h = w * fh / fw;
  g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(x), Math.round(y));
  let left = -w * s.ax;
  if (dir < 0) { if (keep) left = w * (s.ax - 2 * s.tx); else g.scale(-1, 1); }
  g.drawImage(s.img, i * fw, 0, fw, fh, left, -h * s.ay, w, h); g.restore();
}
/** welk gekocht effect hoort bij de knop waarmee deze aanval begon */
const sheetSet = (f) => (f.vfxOn === 'j' && f.shop && f.shop.jfx === 'menace' ? 'menace' : f.vfxOn);
export class ShopVfx {
  constructor() { this.clear(); this.off = false; }
  clear() { this.list = []; this.seen = new WeakMap(); this.t = 0; }
  add(name, x, y, dir, follow) { if (this.list.length < 24) this.list.push({ name, x, y, dir, follow, t: 0 }); }
  update(dt, fighters) {
    this.t += dt; if (dt <= 0) return;
    for (const e of this.list) e.t += dt;
    this.list = this.list.filter((e) => e.t < SHEETS[e.name].t);
    for (const f of fighters) {
      let m = this.seen.get(f); if (!m) this.seen.set(f, (m = { seq: f.vfxSeq || 0, dmg: f.damage, at: -9, hit: -9, idle: 0 }));
      // nieuwe J- of K-aanval: slag tekenen
      if ((f.vfxSeq || 0) !== m.seq) {
        m.seq = f.vfxSeq; m.at = this.t;
        if (!this.off && f.vfxOn) {
          const dx = f.dir * 20, dy = -(f.bh || 34) * 0.6;
          const set = sheetSet(f);
          this.add(set + '-swing', dx, dy, f.dir, f);
          if (set === 'k') this.add('k-text', dx, dy - 4, f.dir, f);
          if (set === 'menace') this.add('menace-text', dx, dy - 6, f.dir, f);
        }
      }
      const calm = f.grounded && !f.dead && !f.act && Math.abs(f.vx) < 8 && !(f.hitstun > 0) && !(f.stun > 0) && !(f.pose && f.pose.hidden);
      m.idle = calm ? m.idle + dt : 0;
    }
    // raak = schade van een ander gaat omhoog kort na jouw J of K (werkt voor slag, worp en projectiel)
    for (const v of fighters) {
      const m = this.seen.get(v);
      if (v.damage > m.dmg) {
        let best = null, when = -9;
        for (const a of fighters) {
          if (a === v) continue; const am = this.seen.get(a);
          if (a.vfxKey && this.t - am.at < 1.6 && am.at > when) { best = a; when = am.at; }
        }
        if (best && best.vfxOn && !this.off) {
          const am = this.seen.get(best);
          if (this.t - am.hit > 0.14) { am.hit = this.t; const hy = v.y - (v.bh || 34) * 0.55; this.add(sheetSet(best) + '-hit', v.x, hy, best.dir);
            if (best.vfxOn === 'k') this.add('k-hit-text', v.x, hy, best.dir); }
        }
      }
      m.dmg = v.damage;
    }
  }
  aura(g, f, x, y) {
    if (this.off || !f.shop || f.shop.aura !== 'gogo') return;
    const m = this.seen.get(f); if (!m || m.idle < 0.25) return;
    const s = SHEETS.aura;
    g.save(); g.globalAlpha = Math.min(1, (m.idle - 0.25) * 5);
    frame(g, 'aura', Math.floor(this.t / s.t * s.n) % s.n, x, y + 1, 1);
    g.restore();
  }
  draw(g) {
    for (const e of this.list) {
      const s = SHEETS[e.name], f = e.follow;
      frame(g, e.name, Math.min(s.n - 1, Math.floor(e.t / s.t * s.n)), f ? f.x + e.x : e.x, f ? f.y + e.y : e.y, e.dir, e.name.endsWith('text'));
    }
  }
}
