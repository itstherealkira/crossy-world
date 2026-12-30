// EGGI finisher "Seraph Lullaby" (10 s): beide 3,5× groot; veren-sprints, haarzweep, strik, komeetduik en ze valt in slaap.
import * as X from './taiga-fighter-pix.js';
import { ribbon } from './taiga-fighter-eggi.js';
const { clamp, mix, ease } = X, FLOOR = 232, BIG = 3.5, TX = 300;
const add = (fx, k, x, y, life, o = {}) => fx.lia.push({ k, x, y, t: 0, life, dir: 1, size: 1, ...o });
const PEARL = ['#b9a6c9', '#ffe9f2', '#ffffff'], ROSE = ['#d98ca6', '#ffc4d6', '#ffffff'], FEA = ['#8d8290', '#f4eef2', '#c9bebb'];

export const eggiCineMethods = {
  updateEggiCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, g = ease(T / 1.1);
    f.pose.big = t.pose.big = 1 + (BIG - 1) * g;
    const hit = (y, c, n, s) => { add(fx, 'spark', t.x, y, 0.25, { size: 2.4 }); fx.burst(t.x, y, c, n, 240, 0.5, 3, 40); fx.ring(t.x, y, '#ffffff', 6, 70, 0.3, 2); fx.shake = s; this.emit('sfx', 'punchHeavy'); };
    const say = (txt) => fx.text(txt, 240, 56, { color: '#ffd6e4', size: 14, vy: -6, life: 1.1 });
    if (at(0.1)) { fx.tint.to = 0.18; fx.tint.color = '#2a1c3c'; }
    if (T < 1.5) {                                     // vleugels open, allebei groeien
      f.x = mix(C.ax0, 130, g); f.y = mix(C.ay0, FLOOR, g); t.x = mix(C.tx0, TX, g); t.y = mix(C.ty0, FLOOR, g); f.dir = 1; t.dir = -1;
      setA(f, T > 0.8 ? 'egCast' : 'idle'); setA(t, 'idle'); if (at(0.9)) say('SERAPH LULLABY');
    } else if (T < 3.6) {                              // vijf veren-sprints dwars door hem heen
      const i = Math.floor((T - 1.5) / 0.42), k = (T - 1.5) % 0.42, side = i % 2 ? -1 : 1;
      f.dir = side; f.x = TX - side * mix(150, -110, ease(k / 0.26)); f.y = FLOOR - (i % 3) * 18; setA(f, 'egDash'); f.animT = Math.min(0.3, k + 0.06);
      setA(t, 'hit'); t.x = TX + side * (k > 0.12 ? 5 : 0);
      for (let n = 0; n < 5; n++) if (at(1.5 + n * 0.42 + 0.14)) hit(FLOOR - 60 - (n % 3) * 26, n % 2 ? '#ffc4d6' : '#ffffff', 16, 6);
    } else if (T < 5.0) {                              // haarzweep gooit hem de lucht in
      f.dir = 1; f.x = TX - 92; f.y = FLOOR; setA(f, 'egHair'); if (at(3.62) || at(4.25)) { f.animT = 0; }
      const up = clamp((T - 4.35) / 0.55, 0, 1); setA(t, up > 0 ? 'knockback' : 'hit'); t.x = TX; t.y = FLOOR - ease(up) * 78;
      if (at(3.71)) hit(FLOOR - 80, '#ffffff', 24, 7); if (at(4.34)) { hit(FLOOR - 40, '#ffc4d6', 36, 9); say('UP YOU GO!'); }
    } else if (T < 6.4) {                              // reuzenstrik bindt hem vast
      f.x = TX - 118; f.y = FLOOR; setA(f, T < 5.3 ? 'egRibbon' : 'egCast'); if (at(5.0)) f.animT = 0; if (f.anim === 'egRibbon') f.animT = Math.min(f.animT, 0.3);
      setA(t, 'hit'); t.x = TX; t.y = FLOOR - 78 + Math.sin(T * 8) * 3;
      if (at(5.45)) { hit(t.y - 70, '#ffffff', 30, 5); say('STAY STILL~'); }
    } else if (T < 7.7) {                              // ze vliegt omhoog en duikt als een komeet
      const up = clamp((T - 6.4) / 0.55, 0, 1), dive = clamp((T - 7.2) / 0.28, 0, 1);
      if (dive <= 0) { f.x = mix(TX - 118, TX - 110, up); f.y = mix(FLOOR, FLOOR - 90, ease(up)); setA(f, 'egAscent'); f.animT = Math.min(0.3, 0.09 + up * 0.2); }
      else { const u = dive * dive; f.x = mix(TX - 110, TX - 46, u); f.y = mix(FLOOR - 90, FLOOR - 6, u); setA(f, 'egAxe'); f.animT = 0.22; }
      setA(t, 'hit'); t.x = TX; t.y = FLOOR - 78;
      if (at(7.2)) this.emit('sfx', 'wrath');
      if (at(7.48)) { add(fx, 'impactframe', TX, FLOOR - 80, 0.1); add(fx, 'crack', TX, FLOOR, 2, { size: 3 }); hit(FLOOR - 70, '#ffffff', 60, 15); fx.burst(TX, FLOOR, '#ffc4d6', 50, 300, 0.9, 3, 380); this.emit('sfx', 'rfSmash'); }
    } else {                                           // hij slaapt, zij landt zachtjes
      const k = ease((T - 7.7) / 0.6), away = ease((T - 9.1) / 0.8);
      f.dir = 1; f.x = mix(TX - 46, 150, k); f.y = mix(FLOOR - 6, FLOOR, k); setA(f, T > 8.6 ? 'victory' : 'land');
      setA(t, 'ko'); t.x = TX; t.y = mix(FLOOR - 78, FLOOR, ease((T - 7.7) / 0.35)) - away * 130; t.pose.alpha = 1 - away;
      if (at(8.15)) say('SWEET DREAMS');
    }
    if (at(0.02)) this.emit('sfx', 'wrath');
  },
};

/** tekenlaag van de finisher (achter en voor de vechters) */
export function drawEggiCine(g, C, front) {
  const T = C.t, f = C.att, t = C.tgt;
  g.save();
  if (!front) {
    const al = ease((T - 0.4) / 0.6) * (1 - ease((T - 9.3) / 0.6)); g.globalAlpha = al;
    // reuzenvleugels van licht achter haar
    const bx = f.x - f.dir * 16, by = f.y - 92, beat = Math.sin(T * 5) * 0.14;
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + side * (0.35 + i * 0.19 + beat), len = 92 - i * 5; X.feather(g, bx + side * 8, by + i * 3, a, len * ease((T - 0.5) / 0.7), i % 2 ? FEA : ['#b9a6c9', '#ffe9f2', '#d8c8dc']); }
    for (let i = 0; i < 34; i++) { const x = (i * 97 + Math.sin(T + i) * 20) % 480, y = 40 + ((T * (18 + i % 5 * 7) + i * 53) % 250); if (i % 3) X.feather(g, x, y, 1.9 + Math.sin(T * 2 + i), 7, FEA); else X.spark4(g, x, y, (Math.floor(T * 6 + i) % 3) + 1, PEARL[1]); }
  } else {
    if (T > 1.5 && T < 3.6) { const i = Math.floor((T - 1.5) / 0.42), k = (T - 1.5) % 0.42; for (let n = 0; n <= i; n++) { const age = T - (1.5 + n * 0.42 + 0.14); if (age > 0 && age < 0.55) { const y = FLOOR - 60 - (n % 3) * 26, s = n % 2 ? -1 : 1; X.line(g, ROSE[1], TX - 80 * s, y + 30, TX + 80 * s, y - 30, 4 * (1 - age / 0.55)); X.line(g, '#ffffff', TX - 80 * s, y + 30, TX + 80 * s, y - 30, 1); } } if (k < 0.3) for (let j = 0; j < 12; j++) X.feather(g, f.x - f.dir * (30 + j * 11), f.y - 80 + Math.sin(j * 2.2) * 46, j + T * 9, 9, FEA); }
    if (T > 5.0 && T < 7.9) {                          // strik vliegt naar hem toe en groeit
      const u = ease((T - 5.05) / 0.4), x = mix(f.x + 30, t.x, u), y = mix(f.y - 110, t.y - 66, u), s = mix(8, 34, u) * (T > 7.48 ? 1 - ease((T - 7.48) / 0.35) : 1);
      if (s > 2) { if (u >= 1) for (let j = 0; j < 3; j++) { X.ring(g, '#5f5454', t.x, t.y - 92 + j * 30, 40 - j * 3, 9, 4); X.ring(g, j % 2 ? '#ffc4d6' : '#f7f1ef', t.x, t.y - 92 + j * 30, 40 - j * 3, 9, 2); } ribbon(g, x, y, s, Math.sin(T * 6) * 0.1); } }
    if (T > 7.2 && T < 7.52) { for (let j = 0; j < 14; j++) X.line(g, j % 2 ? '#ffffff' : ROSE[1], f.x - 20 - j * 3, f.y - 60 - j * 7 + (j % 3) * 9, f.x - 52 - j * 6, f.y - 104 - j * 11 + (j % 3) * 9, j % 3 ? 2 : 4); X.disc(g, '#ffe9f2', f.x + 34, f.y - 8, 9 + Math.sin(T * 60) * 2); X.disc(g, '#ffffff', f.x + 34, f.y - 8, 5); }
    if (T > 7.48 && T < 8.6) { const u = (T - 7.48) / 1.1; X.burst(g, TX, FLOOR - 70, u * 2, 80, [ROSE[0], ROSE[1]]); g.globalAlpha = 1 - ease((u - 0.55) / 0.45); X.ring(g, ROSE[1], TX, FLOOR - 6, 30 + u * 220, 8 + u * 30, 4); X.heart(g, TX, FLOOR - 120 - u * 20, 8 + ease(u * 3) * 34, ROSE[0], null); X.heart(g, TX, FLOOR - 119 - u * 20, 6 + ease(u * 3) * 30, ROSE[1], '#ffffff'); for (let j = 0; j < 30; j++) { const a = j * 2.399, v = 40 + (j * 23) % 150; X.feather(g, TX + Math.cos(a) * v * Math.sqrt(u), FLOOR - 60 + Math.sin(a) * v * 0.7 * Math.sqrt(u) + u * u * 70, a + u * 6, 11, FEA); } g.globalAlpha = 1; }
    if (T > 8.0 && T < 9.6) for (let j = 0; j < 3; j++) { const k = (T * 0.9 + j / 3) % 1, x = t.x + 30 + k * 34 + Math.sin(k * 6) * 4, y = t.y - 60 - k * 80, s = 3 + Math.round(k * 4); g.globalAlpha = 1 - ease((k - 0.7) / 0.3); for (const [c, o] of [['#5f5454', 1], ['#ffffff', 0]]) { X.line(g, c, x - s, y - s + o, x + s, y - s + o, 2); X.line(g, c, x + s, y - s + o, x - s, y + s + o, 2); X.line(g, c, x - s, y + s + o, x + s, y + s + o, 2); } g.globalAlpha = 1; }
  }
  g.restore();
}
