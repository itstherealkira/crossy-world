// Pets uit de shop (Ichi en Kony). Alleen tekenwerk: ze staan niet in de simulatie en kunnen dus niet geraakt worden.
// Sheets van 12 frames: 0-1 stilstaan, 2-7 lopen, 8 afzet, 9 omhoog, 10 omlaag, 11 landen.
import { ARENA } from './taiga-fighter-config.js';
export const PETS = { ichi: { w: 94, h: 111 }, kony: { w: 78, h: 92 }, pando: { w: 88, h: 82, left: true, gap: 26 } };
if (typeof Image !== 'undefined') for (const [k, p] of Object.entries(PETS)) { p.img = new Image(); p.img.src = new URL(`./pet-${k}.png`, import.meta.url).href; }
const GAP = 22, DELAY = 0.12;                                 // afstand achter de speler (spelpixels) en reactietijd
/** Is er een finisher bezig of net het gevecht mee beslist? Dan zijn de pets weg. */
export const petsHidden = (game) => !!(game.cine || game.pendingResult?.how === 'finisher' || game.over?.how === 'finisher');
export class Pets {
  constructor() { this.clear(); }
  clear() { this.state = new Map(); this.t = 0; this.hidden = false; }
  update(dt, game) {
    this.hidden = petsHidden(game);
    if (this.hidden) { this.state.clear(); return; }          // na de finisher verschijnen ze opnieuw
    if (dt <= 0) return;
    this.t += dt;
    for (const f of game.fighters) {
      const kind = f.shop && f.shop.pet;
      if (!PETS[kind]) continue;
      if (f.dead) { this.state.delete(f); continue; }
      let p = this.state.get(f);
      const d = PETS[kind], gap = d.gap || GAP;
      const far = p && Math.hypot(f.x - p.x, f.y - p.y) > 110;
      if (!p || far) { p = { kind, x: f.x - (d.left ? 1 : f.dir) * gap, y: f.y, hist: [], born: this.t, anim: 0, air: false, landAt: -9, jumpAt: -9, speed: 0, dir: f.dir }; this.state.set(f, p); }
      p.hist.push({ t: this.t, x: f.x, y: f.y, g: f.grounded, dir: f.dir });
      while (p.hist.length > 1 && p.hist[1].t <= this.t - DELAY) p.hist.shift();
      const s = p.hist[0], oldX = p.x, oldY = p.y;
      let tx = d.left ? Math.min(s.x, f.x) - gap : s.x - s.dir * gap;
      if (s.g) { const pl = ARENA.platforms.find((q) => Math.abs(q.y - s.y) < 2 && s.x > q.x1 - 4 && s.x < q.x2 + 4); if (pl) tx = Math.max(pl.x1 + 6, Math.min(pl.x2 - 6, tx)); }
      p.x += (tx - p.x) * Math.min(1, dt * 9);
      p.y = s.y;
      const vx = (p.x - oldX) / dt;
      p.speed = Math.abs(vx); p.vy = (p.y - oldY) / dt;
      if (p.speed > 14) p.dir = vx > 0 ? 1 : -1; else p.dir = s.dir;
      if (!p.air && !s.g) p.jumpAt = this.t;
      if (p.air && s.g) p.landAt = this.t;
      p.air = !s.g;
      p.anim += dt * (p.speed > 14 ? Math.min(16, 7 + p.speed / 12) : 2.5);
    }
  }
  frameOf(p) {
    if (p.air) return this.t - p.jumpAt < 0.06 ? 8 : p.vy < 0 ? 9 : 10;
    if (this.t - p.landAt < 0.12) return 11;
    return p.speed > 14 ? 2 + (Math.floor(p.anim) % 6) : Math.floor(p.anim) % 2;
  }
  draw(g) {
    if (this.hidden) return;
    for (const p of this.state.values()) {
      const d = PETS[p.kind]; if (!d.img || !d.img.complete || !d.img.naturalWidth) continue;
      const age = this.t - p.born, w = d.w / 3, h = d.h / 3;
      g.save(); g.imageSmoothingEnabled = false;
      if (!p.air) { g.globalAlpha = 0.3; g.fillStyle = '#000'; g.fillRect(p.x - 5, p.y - 1, 10, 2); }
      g.globalAlpha = Math.min(1, age * 4 + 0.15);
      g.translate(Math.round(p.x * 3) / 3, Math.round(p.y * 3) / 3); g.scale(p.dir, 1);
      g.drawImage(d.img, this.frameOf(p) * d.w, 0, d.w, d.h, -w / 2, -(d.h - 4) / 3, w, h);
      g.restore();
      if (age < 0.4) {                                        // verschijnwolkje
        g.globalAlpha = 1 - age / 0.4; g.fillStyle = '#fff';
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 4 + age * 34; g.fillRect(Math.round(p.x + Math.cos(a) * r), Math.round(p.y - 9 + Math.sin(a) * r * 0.7), 2, 2); }
        g.globalAlpha = 1;
      }
    }
  }
}
