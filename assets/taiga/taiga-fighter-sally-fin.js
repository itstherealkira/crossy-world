// SALLY finisher "Alien Abduction" (17 s): both grow 3x, the platforms vanish, they walk to the middle and talk,
// an alien sound, a ship flies in from the top right, green triangle beam, the opponent turns black and is pulled up,
// the ship leaves the way it came. SALLY WINS.
import * as X from './taiga-fighter-pix.js';
import { sallyImg, snapshot, stamp } from './taiga-fighter-sally.js';
const { clamp, mix, ease } = X;

export const FIN = { big: 3, floor: 244, sx: 168, tx: 312, shipY: 52, shipW: 150, inT: 6.5, hover: 8.6, beam: 9.6, black: 10.6, rise: 11.1, gone: 13.5, off: 13.9, leave: 14.4, win: 15.5 };
const BUBBLES = [   // [from, to, who, text]
  [3.3, 4.3, 'a', 'We need to talk.'], [4.4, 5.4, 't', 'Talk? Now?'], [5.5, 6.4, 'a', 'You never listen...'],
  [6.9, 7.8, 't', 'W-what was that?'], [8.0, 9.2, 'a', 'Oh. Your ride is here.'], [10.0, 10.8, 't', 'Wait, WHAT?!'],
];

export const sallyCineMethods = {
  updateSallyCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, o = C.o, F = FIN;
    C.camX = 240; C.camY = 135; C.zoom = 1;
    const g = ease(T / 1.2);
    f.pose.big = t.pose.big = 1 + (F.big - 1) * g;
    if (at(0.05)) { fx.tint.to = 0.12; fx.tint.color = '#021a14'; this.emit('sfx', 'slRift'); }
    if (at(0.7)) { o.noStage = true; fx.doFlash('#9affc8', 0.3, 2.5); fx.shake = 4; }
    if (T < 1.2) { setA(f, 'slSide'); setA(t, 'idle'); f.x = C.ax0; f.y = mix(C.ay0, F.floor, g); t.x = C.tx0; t.y = mix(C.ty0, F.floor, g); o.a0 = f.x; o.t0 = t.x; f.dir = t.x >= f.x ? 1 : -1; t.dir = -f.dir; }
    else if (T < 3.2) {                                    // walk to the middle
      const u = ease((T - 1.2) / 2.0);
      f.x = mix(o.a0, F.sx, u); t.x = mix(o.t0, F.tx, u); f.y = t.y = F.floor;
      f.dir = F.sx >= o.a0 ? 1 : -1; t.dir = F.tx >= o.t0 ? 1 : -1;
      setA(f, 'walk'); setA(t, 'walk');
    } else if (T < F.black) {
      f.x = F.sx; t.x = F.tx; f.y = t.y = F.floor; f.dir = 1; t.dir = -1; setA(f, 'slSide'); setA(t, 'idle');
      if (T > F.beam) t.pose.dx = Math.sin(T * 40) * 0.4;
    }
    for (const b of BUBBLES) if (at(b[0])) this.emit('sfx', 'slTalk');
    if (at(6.1)) this.emit('sfx', 'slAlien');
    if (at(F.inT)) this.emit('sfx', 'slUfo');
    if (at(F.hover)) this.emit('sfx', 'slAlien');
    if (at(F.beam)) { this.emit('sfx', 'slBeam'); fx.doFlash('#7dff9a', 0.25, 3); fx.shake = 4; }
    if (at(F.black)) { t.pose.dx = 0; t.pose.hidden = true; t.pose.gone = true; fx.tint.to = 0.22; this.emit('sfx', 'slBeam'); }
    if (at(F.gone)) { this.emit('sfx', 'slAbsorb'); fx.shake = 3; fx.ring(F.tx, F.shipY + 30, '#b8ffcc', 4, 50, 0.5, 2); }
    if (at(F.leave)) this.emit('sfx', 'slUfo');
    if (T >= F.win) setA(f, 'victory');
    if (at(F.win)) { fx.tint.to = 0.1; fx.banner = { text: 'SALLY WINS!', t: 0, life: 1.45, color: '#7dff9a' }; this.emit('victory', f); }
    if (T >= F.black && T < F.gone && Math.random() < 0.6) fx.parts.push({ x: F.tx + (Math.random() - 0.5) * 70, y: F.floor - 4, vx: 0, vy: -60 - Math.random() * 80, life: 1.1, max: 1.1, color: '#9affb4', size: 2, grav: 0 });
  },
};

/** ship position: in from the top right corner, hover, and back out the same way */
export function shipPos(T) {
  const F = FIN, off = { x: 590, y: -46 }, hov = { x: F.tx, y: F.shipY };
  if (T < F.inT) return null;
  if (T < F.hover) { const u = (T - F.inT) / (F.hover - F.inT), e = 1 - (1 - u) * (1 - u); return { x: mix(off.x, hov.x, e), y: mix(off.y, hov.y, e), tilt: -0.14 * (1 - e), moving: u < 0.8 }; }
  if (T < F.leave) return { x: hov.x, y: hov.y + Math.sin((T - F.hover) * 3) * 2, tilt: Math.sin((T - F.hover) * 2) * 0.015, moving: false };
  const u = clamp((T - F.leave) / 1.0, 0, 1), e = u * u; if (u >= 1) return null;
  return { x: mix(hov.x, off.x, e), y: mix(hov.y, off.y, e), tilt: 0.16 * u, moving: true };
}

function sky(g, al, T) {
  g.globalAlpha = al;
  const gr = g.createLinearGradient(0, 0, 0, 270); gr.addColorStop(0, '#04110f'); gr.addColorStop(0.65, '#0b2b27'); gr.addColorStop(1, '#071715');
  g.fillStyle = gr; g.fillRect(-20, -20, 520, 310);
  for (let i = 0; i < 70; i++) { const x = (i * 97.3) % 480, y = (i * 53.7) % 170; g.globalAlpha = al * (0.35 + 0.5 * Math.abs(Math.sin(T * 1.6 + i))); X.px(g, i % 9 ? '#cfeee4' : '#7dff9a', x, y); }
  g.globalAlpha = al;
  // distant ruined city
  for (let i = 0; i < 26; i++) { const x = i * 20 - 10, h = 22 + ((i * 37) % 41); g.fillStyle = '#0a201d'; g.fillRect(x, FIN.floor - h, 17, h); g.fillRect(x + 4, FIN.floor - h - 7, 5, 7); if (i % 3 === 0) { g.fillStyle = '#2f8f6a'; g.fillRect(x + 6, FIN.floor - h + 9, 2, 2); g.fillRect(x + 11, FIN.floor - h + 17, 2, 2); } }
  g.fillStyle = '#10302b'; g.fillRect(-20, FIN.floor, 520, 60); g.fillStyle = '#3fbf8f'; g.fillRect(-20, FIN.floor, 520, 1); g.fillStyle = '#071512';
  for (let i = 0; i < 24; i++) g.fillRect((i * 61) % 500 - 10, FIN.floor + 4 + (i % 4) * 5, 12, 1);
  g.globalAlpha = 1;
}
function bubble(g, x, y, text, u, tailDir) {
  g.save(); g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.ceil(g.measureText(text).width) + 14, pop = 0.7 + 0.3 * ease(u * 6);
  g.translate(clamp(x, w / 2 + 4, 476 - w / 2), y); g.scale(pop, pop);
  g.fillStyle = '#000'; g.fillRect(-w / 2 - 2, -11, w + 4, 22); g.fillStyle = '#fff'; g.fillRect(-w / 2, -9, w, 18);
  g.fillStyle = '#000'; g.beginPath(); g.moveTo(tailDir * 2 - 6, 9); g.lineTo(tailDir * 2 + 8, 9); g.lineTo(-tailDir * 12, 21); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(tailDir * 2 - 4, 8); g.lineTo(tailDir * 2 + 5, 8); g.lineTo(-tailDir * 9, 17); g.fill();
  g.fillStyle = '#10121c'; g.fillText(text, 0, 1); g.restore();
}

/** back layer (sky, ground, ship shadow) and front layer (beam, victim, ship, bubbles) */
export function drawSallyCine(g, C, front, draw) {
  const T = C.t, f = C.att, t = C.tgt, F = FIN;
  g.save();
  if (!front) { sky(g, ease((T - 0.2) / 0.55), T); g.restore(); return; }
  const ship = shipPos(T);
  const W = F.shipW, H = sallyImg.ufo && sallyImg.ufo.naturalWidth ? W * sallyImg.ufo.height / sallyImg.ufo.width : 66;
  const emit = F.shipY + H * 0.36;
  // beam: a triangle from the emitter to the ground around the opponent
  const grow = ease((T - F.beam) / 0.9), fade = 1 - ease((T - F.gone - 0.05) / 0.6);
  if (T >= F.beam && fade > 0) {
    const half = 8 + 58 * grow, bottom = mix(emit + 24, F.floor + 2, grow);
    g.globalAlpha = fade;
    const gr = g.createLinearGradient(0, emit, 0, F.floor); gr.addColorStop(0, 'rgba(190,255,205,.85)'); gr.addColorStop(1, 'rgba(60,255,120,.3)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(F.tx - 7, emit); g.lineTo(F.tx + 7, emit); g.lineTo(F.tx + half, bottom); g.lineTo(F.tx - half, bottom); g.fill();
    g.fillStyle = 'rgba(220,255,225,.35)'; g.beginPath(); g.moveTo(F.tx - 3, emit); g.lineTo(F.tx + 3, emit); g.lineTo(F.tx + half * 0.45, bottom); g.lineTo(F.tx - half * 0.45, bottom); g.fill();
    g.strokeStyle = '#8dffae'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(F.tx - 7, emit); g.lineTo(F.tx - half, bottom); g.moveTo(F.tx + 7, emit); g.lineTo(F.tx + half, bottom); g.stroke();
    for (let i = 0; i < 5; i++) { const u = 1 - ((T * 0.8 + i / 5) % 1), y = mix(emit, bottom, u), w = mix(7, half, u); X.ring(g, '#d6ffe0', F.tx, y, w, 2 + u * 4, 1); }
    if (grow > 0.5) { X.ring(g, '#b8ffcc', F.tx, F.floor + 1, half + 4 + Math.sin(T * 14) * 2, 8, 2); X.ring(g, '#3fe07a', F.tx, F.floor + 1, half + 10, 11, 1); }
    g.globalAlpha = 1;
  }
  // the opponent: black silhouette, feet leave the floor, floats up into the ship
  if (T >= F.black && T < F.gone) {
    const u = clamp((T - F.rise) / (F.gone - F.rise), 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const y = mix(F.floor, emit + 14, e), sc = F.big * (1 - e * 0.82);
    g.save(); g.beginPath(); g.rect(0, emit - 2, 480, 290); g.clip();
    stamp(g, snapshot(draw, t, true), F.tx + Math.sin(T * 3) * 3 * (1 - e) * (u > 0 ? 1 : 0), y - (u > 0 ? 2 : 0), sc, Math.sin(T * 2.2) * 0.09 * (u > 0 ? 1 : 0), '#39ff77');
    g.restore();
  }
  if (ship && sallyImg.ufo && sallyImg.ufo.naturalWidth) {
    g.save(); g.translate(ship.x, ship.y); g.rotate(ship.tilt);
    if (ship.moving) for (let i = 0; i < 6; i++) { const yy = -18 + i * 7, L = 24 + (i * 13 + Math.floor(T * 40)) % 30, dir = T < F.hover ? 1 : -1, x0 = dir * (W * 0.42 + (i % 3) * 6); g.globalAlpha = 0.7; X.line(g, i % 2 ? '#7dff9a' : '#e6fff0', x0, yy, x0 + dir * L, yy - dir * L * 0.3, i % 2 ? 1 : 2); }
    g.globalAlpha = 0.22 + 0.12 * Math.sin(T * 9); g.fillStyle = '#39ff77'; g.beginPath(); g.ellipse(0, H * 0.18, W * 0.34, H * 0.3, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.imageSmoothingEnabled = true; g.drawImage(sallyImg.ufo, -W / 2, -H / 2, W, H); g.imageSmoothingEnabled = false;
    for (let i = 0; i < 5; i++) if ((Math.floor(T * 6) + i) % 3 === 0) X.disc(g, '#eaffd8', -46 + i * 23, H * 0.1, 1.5);
    g.restore();
  }
  for (const [a, b, who, text] of BUBBLES) if (T >= a && T < b) { const p = who === 'a' ? f : t, off = who === 'a' ? -18 : 18; bubble(g, p.x + off, 68 + (who === 'a' ? 0 : 6), text, (T - a) / (b - a), who === 'a' ? -1 : 1); }
  g.restore();
}
