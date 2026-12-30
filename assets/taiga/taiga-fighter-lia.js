// LIA: 5-staps J-combo (elke stap = 1x drukken): stoot, cross, haak, uppercut, Star Elbow (elleboogsprong),
// en finisher "Sterrenval". Animatieframes: lia-frames.png (gebouwd uit haar eigen sprite lia.png).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rnd = (a, b) => a + Math.random() * (b - a);
const STEPS = ['lia1', 'lia2', 'lia3', 'liaUp'];
const FLOOR = 232, BIG = 2.5;

// Elleboogsprong van de combo (seconden). Opzet, stijgen, hangen, vallen, klap, herstellen.
const DROP = { leap: 0.1, apex: 0.38, dive: 0.52, hit: 0.66, end: 1.05, height: 84, radius: 46, dmg: 12, stun: 1.1 };

const SHEET = { cw: 240, ch: 248, ax: 120, gy: 224, cols: 8, frames: { idle: [0, 1, 2, 3], run: [4, 5, 6, 7, 8, 9], jump: [10], fall: [11], land: [12], hurt: [13], lia1: [14, 15, 16], lia2: [17, 18, 19], lia3: [20, 21, 22], liaUp: [23, 24, 25], crouch: [26], rise: [27], apex: [28], dive: [29], impact: [30], charge: [31, 32], victory: [33, 34] } };
const sheet = typeof Image !== 'undefined' ? new Image() : null;
if (sheet) sheet.src = './assets/taiga/lia-frames.png';
const green = typeof Image !== 'undefined' ? new Image() : null;
if (green) green.src = './assets/taiga/lia-frames-green.png';
const xmas = typeof Image !== 'undefined' ? new Image() : null;
if (xmas) xmas.src = './assets/taiga/lia-xmas-frames.png';

const jab = (anim, dmg, sfx) => ({ anim, t: [0.07, 0.08, 0.14], hit: { x: 2, y: -32, w: 26, h: 18 }, dmg, kb: 0, ang: 10, lift: 0, sfx, lunge: 36, slide: true, fxp: 0 });
export const LIA_MOVES = {
  lia1: jab('lia1', 5, 'punch'), lia2: jab('lia2', 5, 'punch'), lia3: jab('lia3', 6, 'punchHeavy'),
  liaUp: { anim: 'liaUp', t: [0.1, 0.1, 0.2], hit: { x: 0, y: -44, w: 28, h: 40 }, dmg: 8, kb: 0, ang: 90, lift: 230, sfx: 'punchHeavy', lunge: 30, slide: true, fxp: 0 },
  sak1: { ...jab('sak1', 4, 'punch'), hit: { x: 2, y: -42, w: 26, h: 22 } },                                  // jab
  sak2: { ...jab('sak2', 4, 'punch'), hit: { x: 2, y: -40, w: 30, h: 22 } },                                  // cross
  sak3: { ...jab('sak3', 4, 'punch'), t: [0.1, 0.1, 0.16], hit: { x: 2, y: -20, w: 34, h: 20 } },              // lage veegtrap
  sak4: { ...jab('sak4', 5, 'punchHeavy'), t: [0.1, 0.1, 0.16], hit: { x: 0, y: -46, w: 28, h: 40 }, lift: 90, ang: 90 },  // uppercut
  sak5: { ...jab('sak5', 5, 'punchHeavy'), t: [0.13, 0.1, 0.16], hit: { x: -2, y: -40, w: 34, h: 24 } },       // draai-backfist
  sak6: { ...jab('sak6', 6, 'punchHeavy'), t: [0.16, 0.14, 0.2], hit: { x: -2, y: -44, w: 34, h: 36 } },       // salto-trap
};
// hitstop per stap: oplopend, zodat je de opbouw van de combo voelt
const STOP = { lia1: 0.06, lia2: 0.07, lia3: 0.1, liaUp: 0.12, sak1: 0.07, sak2: 0.09, sak3: 0.08, sak4: 0.1, sak5: 0.1, sak6: 0.13 };

const add = (fx, k, x, y, life, o = {}) => fx.lia.push({ k, x, y, t: 0, life, dir: 1, size: 1, ...o });

export const liaMethods = {
  liaActions(f) {
    const I = f.in, a = f.act, s = f.lia || (f.lia = { step: 0, t: 0, v: null });
    if (I.buf.fin && !a) { delete I.buf.fin; if (this.canFinisher(f)) this.startFinisher(f); return; }
    const recover = a && a.type === 'move' && a.phase === 2;
    if (!I.buf.atk || (a && !recover)) return;          // te vroeg gedrukt: blijft even in de buffer
    delete I.buf.atk;
    const v = s.v;
    if (v) {                                             // 5e druk: Star Elbow
      if (v.alive && Math.hypot(v.x - f.x, v.y - f.y) < 110) {
        s.v = null; s.step = 0; v.held = f; v.act = null; v.hitstun = 0;
        const d = v.x >= f.x ? 1 : -1; f.dir = d;
        let plat = null;                                 // de vloer onder de tegenstander
        for (const p of this.liaPlatforms) if (v.x > p.x1 && v.x < p.x2 && p.y >= Math.min(f.y, v.y) - 2 && (!plat || p.y < plat.y)) plat = p;
        const gy = plat ? plat.y : s.gy, gx = plat ? clamp(v.x, plat.x1 + 8, plat.x2 - 8) : v.x;
        f.act = { type: 'lia', t: 0, anim: 'liaCrouch', victim: v, x0: f.x, y0: f.y, vx0: v.x, vy0: v.y, gx, gy, plat };
        add(this.fx, 'dust', f.x, f.y, 0.35);
        this.emit('swing', { f, id: 'liaLeap' });
      }
      return;
    }
    const id = STEPS[s.step];
    this.startMove(f, id); s.t = 0.9; s.step = (s.step + 1) % STEPS.length;
  },
  liaTick(f, dt) {
    const s = f.lia; if (!s) return;
    if (s.gt > 0) s.gt -= dt;
    if (f.hitstun > 0 || f.stun > 0) { s.step = 0; s.v = null; return; }
    const a = f.act;
    if (s.cdK > 0) s.cdK -= dt;
    if (a && a.id === 'liaUp' && a.hit.size && !a.done) {
      a.done = true; const v = [...a.hit][0];
      s.v = v; s.t = 1; s.gy = f.y; v.vx = 0; v.hitstun = 0.9;
      this.fx.text('J!', v.x, v.y - 56, { color: '#ffd24a', size: 9, vy: -10, life: 0.6, pop: 1 });
    }
    if (s.v && s.v.vy > 0) s.v.vy *= 0.82;               // zweeft even, zodat je tijd hebt voor J
    s.t -= dt; if (s.t <= 0) { s.step = 0; s.v = null; }
  },
  /** veeg + stof op het moment dat de klap actief wordt */
  liaStrikeFx(f, a) {
    if (!STOP[a.id]) return;
    if (!a.id.startsWith('sak')) add(this.fx, 'smear', f.x, f.y, 0.16, { dir: f.dir, move: a.id });
    if (f.grounded) add(this.fx, 'dust', f.x - f.dir * 6, f.y, 0.28, { size: 0.7 });
  },
  /** wordt meteen bij de treffer aangeroepen (dus ook zichtbaar tijdens de hitstop) */
  liaHitFx(f, a, hx, hy) {
    if (!STOP[a.id]) return;
    const big = a.id === 'liaUp' ? 1.5 : a.id === 'lia3' ? 1.3 : 0.9;
    add(this.fx, 'spark', hx, hy, 0.2, { dir: f.dir, size: big });
    this.freeze = Math.max(this.freeze, STOP[a.id]);
  },
  liaSlamAct(f, a, dt) {
    const v = a.victim, T = (a.t += dt), d = f.dir, fx = this.fx;
    const at = (s) => T >= s && T - dt < s;
    f.vx = f.vy = 0; f.grounded = false;
    const landX = a.gx - d * 9, topX = a.gx - d * 30, topY = a.gy - DROP.height;
    if (!a.slammed) {
      v.vx = v.vy = 0; v.dir = -d;
      const uv = clamp(T / DROP.apex, 0, 1);             // tegenstander stort neer en blijft liggen
      v.x = a.vx0 + (a.gx - a.vx0) * ease(uv); v.y = a.vy0 + (a.gy - a.vy0) * uv * uv; a.down = uv >= 1;
      if (at(DROP.apex)) add(fx, 'dust', v.x, a.gy, 0.3);
      if (T < DROP.leap) { a.anim = 'liaCrouch'; f.x = a.x0; f.y = a.y0; }
      else if (T < DROP.apex) {                          // snel omhoog, uitremmen
        const u = (T - DROP.leap) / (DROP.apex - DROP.leap), q = 1 - (1 - u) * (1 - u);
        a.anim = 'liaRise'; f.x = a.x0 + (topX - a.x0) * u; f.y = a.y0 + (topY - a.y0) * q;
      } else if (T < DROP.dive) { a.anim = 'liaApex'; const u = (T - DROP.apex) / (DROP.dive - DROP.apex); f.x = topX; f.y = topY - Math.sin(u * Math.PI) * 4; }
      else {                                             // val: versnellen
        const u = clamp((T - DROP.dive) / (DROP.hit - DROP.dive), 0, 1);
        a.anim = 'liaDive'; f.x = topX + (landX - topX) * u; f.y = topY + (a.gy - topY) * u * u * u;
        add(fx, 'star', f.x + d * 6 + rnd(-4, 4), f.y - 12 + rnd(-4, 4), 0.28, { size: rnd(0.6, 1.1) });
        fx.streak(f.x - d * 16, f.y - 46, f.x - d * 2, f.y - 18, '#ffd24a', 0.12, 3);
      }
      if (at(DROP.leap)) { add(fx, 'shock', a.x0, a.y0, 0.3, { size: 0.5 }); add(fx, 'marker', a.gx, a.gy, DROP.hit - DROP.leap, { size: 1 }); }
      if (T >= DROP.hit) {
        a.slammed = true; a.anim = 'liaImpact'; f.x = landX; f.y = a.gy;
        v.held = null; v.x = a.gx; v.y = a.gy; v.grounded = true; v.plat = a.plat;
        v.damage = Math.min(200, v.damage + DROP.dmg); v.stun = DROP.stun; v.stunKind = 'crouch';
        this.freeze = 0.18; fx.shake = 9; fx.doFlash('#fff', 0.55, 7);
        add(fx, 'spark', a.gx + d * 4, a.gy - 4, 0.2, { dir: d, size: 1.5 }); add(fx, 'shock', a.gx, a.gy, 0.45, { size: 1.2 });
        add(fx, 'crack', a.gx, a.gy, 1.1); add(fx, 'dust', a.gx - 16, a.gy, 0.5, { size: 1.5 }); add(fx, 'dust', a.gx + 16, a.gy, 0.5, { size: 1.5 });
        fx.burst(a.gx, a.gy - 2, '#ffd24a', 18, 190, 0.55, 2, 420); fx.text(String(DROP.dmg), a.gx, a.gy - 46, { color: '#ffd24a', size: 9 });
        for (const o of this.enemies(f)) if (o !== v && Math.hypot(o.x - a.gx, o.y - a.gy) < DROP.radius) { o.vx = (o.x >= a.gx ? 1 : -1) * 180; o.vy = -160; o.grounded = false; o.hitstun = 0.3; }
        this.emit('liaSmash', {}); this.checkKO(v, f);
      }
    } else { a.anim = 'liaImpact'; f.grounded = true; f.plat = a.plat; }
    if (T > DROP.end) { f.act = null; if (a.plat) { f.grounded = true; f.plat = a.plat; } }
  },
  liaFinisherSetup(C) { C.zoom = 1; C.camX = 240; C.camY = 135; C.o.noStage = true; C.o.hold = 0; C.att.dir = 1; C.tgt.dir = -1; },
  updateLiaCine(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, P = f.pose, Q = t.pose;
    if (C.o.hold > 0) { C.o.hold -= dt; C.t -= dt; return; }          // hitstop in de cinematic
    const T = C.t, g = ease(T / 1.2), big = 1 + (BIG - 1) * g;
    P.big = Q.big = big; P.alpha = 1;
    t.x = C.tx0 + (330 - C.tx0) * g; t.y = C.ty0 + (FLOOR - C.ty0) * g;
    setA(t, T < 3.5 ? 'idle' : T < 6 ? 'stunned' : 'ko');
    if (at(0.1)) { fx.tint.to = 0.18; fx.tint.color = '#12001c'; add(fx, 'floor', 240, FLOOR, 9, {}); }
    if (T < 3) {                                                     // opladen
      f.x = C.ax0 + (120 - C.ax0) * g; f.y = C.ay0 + (FLOOR - C.ay0) * g; setA(f, T < 1.2 ? 'idle' : 'liaReady');
      if (T > 1.3 && Math.floor(T * 14) !== Math.floor((T - dt) * 14)) { const an = rnd(0, 7); add(fx, 'star', 120 + Math.cos(an) * 60, 180 + Math.sin(an) * 48, 0.45, { size: rnd(0.8, 1.6), tx: 126, ty: 180 }); }
      if (at(1.6) || at(2.2) || at(2.7)) { fx.ring(120, 180, '#ffd24a', 70, 8, 0.4, 2); fx.shake = 2; }
    } else if (T < 3.5) { setA(f, 'liaCrouch'); f.x = 120 + Math.sin(T * 90) * 1.2; f.y = FLOOR; }          // diepe buiging
    else if (T < 4.2) {                                              // afzet: het beeld uit
      const u = clamp((T - 3.5) / 0.45, 0, 1); setA(f, 'liaRise'); f.x = 120 + 30 * u; f.y = FLOOR - 420 * (1 - (1 - u) * (1 - u));
      if (u < 1) fx.streak(f.x, f.y + 40, f.x, f.y - 10, '#ffd24a', 0.14, 8);
    } else if (T < 5.4) { f.x = 60; f.y = -200; }                    // hangen: alleen het doelteken zie je nog
    else if (T < 6) {                                                // val als een ster
      const u = clamp((T - 5.4) / 0.6, 0, 1), q = u * u; setA(f, 'liaElbow');
      f.x = 90 + (306 - 90) * q; f.y = 62 + (FLOOR - 24 - 62) * q;
      add(fx, 'star', f.x - 18 + rnd(-10, 10), f.y - 44 + rnd(-10, 10), 0.4, { size: rnd(1.2, 2.4) });
      fx.streak(f.x - 70, f.y - 110, f.x - 8, f.y - 50, '#ffd24a', 0.1, 7);
    } else if (T < 7.4) { setA(f, 'liaImpact'); f.x = 302; f.y = FLOOR; }
    else { setA(f, 'victory'); const u = ease((T - 7.4) / 0.5); f.x = 302 - 190 * u; f.y = FLOOR - Math.sin(u * Math.PI) * 50; }
    if (at(1.3)) this.emit('wrathCharge', {});
    if (at(3.5)) { this.emit('rfWind', {}); add(fx, 'shock', 120, FLOOR, 0.5, { size: 2 }); add(fx, 'dust', 90, FLOOR, 0.6, { size: 3 }); add(fx, 'dust', 150, FLOOR, 0.6, { size: 3 }); fx.shake = 8; }
    if (at(4.2)) add(fx, 'marker', 330, FLOOR, 1.8, { size: 2.6 });
    if (at(4.3)) add(fx, 'call', 240, 66, 1.1, {});
    if (at(5.4)) this.emit('rfWind', {});
    if (at(6)) {
      C.o.hold = 0.3; fx.shake = 16; add(fx, 'impactframe', 322, FLOOR - 26, 0.1, {});
      add(fx, 'spark', 322, FLOOR - 24, 0.45, { size: 6 }); add(fx, 'shock', 326, FLOOR, 0.8, { size: 4.2 }); add(fx, 'crack', 326, FLOOR, 3, { size: 3.4 });
      for (let i = -3; i <= 3; i++) if (i) add(fx, 'dust', 326 + i * 34, FLOOR, 0.9, { size: 4 - Math.abs(i) * 0.5 });
      fx.burst(330, FLOOR - 10, '#ffd24a', 40, 300, 1.1, 4, 420); fx.burst(330, FLOOR - 20, '#d0101c', 40, 240, 1.1, 3, 420); fx.burst(330, FLOOR, '#6a5a70', 26, 220, 1.2, 5, 500);
      this.emit('rfSmash', {});
    }
    if (T >= 6) Q.flat = 1 - 0.78 * ease((T - 6) / 0.08);
    if (at(6.3)) fx.tint.to = 0;
    if (at(7.9)) this.emit('victory', f);
  },
};

/* ---- tekenen ---- */
/** welk frame hoort bij deze animatie op tijdstip t */
function pick(anim, t) {
  const F = SHEET.frames, loop = (n, fps) => F[n][Math.floor(t * fps) % F[n].length];
  const phase = (n, s, c) => F[n][t < s ? 0 : t < s + c ? 1 : 2];
  switch (anim) {
    case 'lia1': case 'lia2': case 'lia3': return phase(anim, 0.07, 0.1);
    case 'liaUp': return phase('liaUp', 0.1, 0.14);
    case 'sak1': return phase('lia1', 0.07, 0.1);
    case 'sak2': return phase('lia2', 0.07, 0.1);
    case 'sak3': return F.crouch[0];
    case 'sak4': return phase('liaUp', 0.1, 0.12);
    case 'sak5': return phase('lia3', 0.13, 0.1);
    case 'sak6': return F.apex[0];
    case 'sakCall': return F.liaUp[1];
    case 'walk': return loop('run', 8);
    case 'run': return loop('run', 13);
    case 'jump': case 'fall': case 'land': return F[anim][0];
    case 'hurt': case 'knockback': case 'ko': case 'stunned': return F.hurt[0];
    case 'liaCrouch': return F.crouch[0];
    case 'liaRise': return F.rise[0];
    case 'liaApex': return F.apex[0];
    case 'liaDive': case 'liaElbow': return F.dive[0];
    case 'liaImpact': return F.impact[0];
    case 'liaReady': return loop('charge', 10);
    case 'victory': return loop('victory', 3);
    default: return loop('idle', 5);
  }
}
export function drawLia(g, anim, animT, x, y, dir, o = {}) {
  if (!sheet || !sheet.complete || !sheet.naturalWidth) return;
  const k = 44 / 176, i = pick(anim, animT), { cw, ch, ax, gy, cols } = SHEET;
  g.save(); g.translate(x + (o.dx || 0), y); g.scale(dir, 1);
  if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  if (anim === 'ko') { g.translate(16, -9); g.rotate(-Math.PI / 2); }
  else if (anim === 'knockback') { g.translate(0, -22); g.rotate(-0.7); g.translate(0, 22); }
  if (anim === 'sak5' && animT < 0.09) g.scale(-1, 1);          // draai: eerst rug naar de tegenstander
  if (anim === 'sak6') {                        // salto-trap met bloesemboog
    const u = clamp((animT - 0.06) / 0.26, 0, 1);
    g.translate(0, -22 - Math.sin(u * Math.PI) * 10); g.rotate(-u * Math.PI * 2);
    if (u > 0 && u < 1) { g.lineCap = 'round'; for (const [w, c] of [[9, '#f9659b'], [3, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 27, -1.6, 1.1); g.stroke(); }
      g.strokeStyle = o.costume ? '#18301f' : '#50282e'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 6); g.lineTo(24, 10); g.stroke(); }
    g.translate(0, 22);
  }
  const q = o.skin === 'xmas' && xmas.complete && xmas.naturalWidth ? 2 : 1;
  g.drawImage(q === 2 ? xmas : o.costume === 1 ? green : sheet, (i % cols) * cw * q, Math.floor(i / cols) * ch * q, cw * q, ch * q, -ax * k, -gy * k, cw * k, ch * k);
  if (anim === 'sak3') {                        // gestrekt been veegt laag naar voren
    const e = clamp((animT - 0.03) / 0.08, 0, 1) * (1 - clamp((animT - 0.22) / 0.12, 0, 1));
    for (let i = 0; i <= 10; i++) { const u = i / 10, px = Math.round(3 + u * 22 * e), py = Math.round(-9 + u * 5); g.fillStyle = '#10221a'; g.fillRect(px - 3, py - 3, 7, 7); g.fillStyle = u > 0.7 ? '#1f4a2c' : '#c9efc0'; g.fillRect(px - 2, py - 2, 5, 5); }
  }
  g.restore();
}
/** Vergrote fighter tijdens de finisher (ook de tegenstander). */
export function drawBig(g, f, draw) {
  const P = f.pose, x = f.x, y = f.y, k = P.big;
  g.save(); g.translate(x, y); g.scale(k * (P.flat ? 1 + (1 - P.flat) * 0.4 : 1), k * (P.flat || 1));
  draw(g, f.id, f.anim, f.animT, 0, 0, f.dir, { alpha: P.alpha ?? 1, costume: f.costume, skin: f.shop && f.shop.skin });
  g.restore();
}

/* ---- VFX (eigen effecten; sterren horen bij Lia's hoed) ---- */
/** gevulde, spits toelopende boog: de "smear" achter een vuist */
function crescent(g, cx, cy, r, a0, a1, w, color) {
  const N = 12; g.fillStyle = color; g.beginPath();
  for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N, rr = r - w * Math.sin(Math.PI * Math.pow(i / N, 1.6)); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.fill();
}
function star(g, x, y, r, rot, color, inner = 0.45, n = 5) {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.fill();
}
const LAYERS_FX = { floor: 0, marker: 0, crack: 0, smear: 1, spark: 1, dust: 1, shock: 1, star: 1, call: 2, impactframe: 2 };
export function drawLiaFx(g, list, layer) {
  for (const e of list) {
    if (LAYERS_FX[e.k] !== layer) continue;
    const u = clamp(e.t / e.life, 0, 1), s = e.size;
    g.save();
    if (e.k === 'smear') {
      g.translate(e.x, e.y); g.scale(e.dir, 1); g.globalAlpha = 1 - u * u;
      const P = { lia1: [13, -13, 17, -1.0, 0.55, 5], lia2: [10, -18, 23, -1.25, 0.6, 7], lia3: [6, -20, 27, -1.9, 0.75, 10], liaUp: [4, -22, 27, 1.25, -1.5, 11], sak1: [13, -28, 17, -1.0, 0.55, 5], sak2: [4, -22, 27, 1.25, -1.5, 11], sak3: [0, -22, 28, -2.4, 1.2, 8], sak4: [8, -20, 30, -1.6, 0.75, 13] }[e.move];
      const [cx, cy, r, a0, a1, w] = P, head = a0 + (a1 - a0) * Math.min(1, 0.45 + u * 2), tail = a0 + (a1 - a0) * u * 0.8;
      crescent(g, cx, cy, r + 1.5, tail, head, w + 2.5, '#b03746'); crescent(g, cx, cy, r, tail, head, w, '#ffd24a'); crescent(g, cx, cy, r - 1, tail, head, w * 0.45, '#fff8e8');
      if (e.move === 'lia1' || e.move === 'lia2') { g.fillStyle = '#fff8e8'; for (const dy of [-4, 3]) g.fillRect(6 + u * 10, cy + dy, 14 * (1 - u), 1); }
    } else if (e.k === 'spark') {
      const r = (6 + 8 * Math.min(1, u * 3)) * s, rot = e.dir * 0.3 + u;
      g.globalAlpha = u < 0.5 ? 1 : (1 - u) * 2;
      star(g, e.x, e.y, r * 1.15, rot, '#b03746', 0.3, 8); star(g, e.x, e.y, r, rot, '#ffd24a', 0.3, 8); star(g, e.x, e.y, r * 0.55 * (1 - u), -rot - 1.57, '#fff', 0.45, 5);
    } else if (e.k === 'dust') {
      g.globalAlpha = 0.75 * (1 - u); g.fillStyle = '#c9bfd0';
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(e.x + i * (3 + 7 * u) * s, e.y - (2 + (i & 1) * 2 + u * 4) * s, (3 - Math.abs(i) * 0.6) * s * (1 - u * 0.4), 0, 7); g.fill(); }
    } else if (e.k === 'shock') {
      const q = 1 - (1 - u) * (1 - u), r = (6 + 46 * q) * s;
      g.globalAlpha = 1 - u;
      for (const [w, c, m] of [[5, '#b03746', 1], [2.5, '#ffd24a', 0.92], [1, '#fff', 0.82]]) { g.strokeStyle = c; g.lineWidth = w * (1 - u * 0.6); g.beginPath(); g.ellipse(e.x, e.y, r * m, r * m * 0.22, 0, 0, 7); g.stroke(); }
    } else if (e.k === 'crack') {
      g.globalAlpha = Math.min(1, (1 - u) * 2); g.strokeStyle = '#120818'; g.lineWidth = 1.4 * Math.sqrt(s);
      for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, len = (14 + (i * 7) % 16) * s; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + d * len * 0.4, e.y + (1 + i % 3) * s); g.lineTo(e.x + d * len * 0.65, e.y - (i % 2) * s); g.lineTo(e.x + d * len, e.y + (i % 3) * 1.6 * s); g.stroke(); }
    } else if (e.k === 'marker') {                        // doelteken: waar ze neerkomt (groeit naarmate ze dichterbij is)
      const r = (8 + 9 * u) * s, blink = Math.floor(e.t * (6 + u * 14)) % 2;
      g.translate(e.x, e.y); g.scale(1, 0.28); g.globalAlpha = 0.35 + 0.3 * u; g.fillStyle = '#08000e'; g.beginPath(); g.arc(0, 0, r * 0.8, 0, 7); g.fill();
      g.globalAlpha = 0.9; g.strokeStyle = blink ? '#fff' : '#ffd24a'; g.lineWidth = 2.5 * Math.sqrt(s); g.setLineDash([7 * s, 4 * s]); g.lineDashOffset = -e.t * 30; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
      g.setLineDash([]); star(g, 0, 0, r * 0.45, -1.57 + e.t * 3, '#ffd24a');
    } else if (e.k === 'star') {
      const q = e.tx === undefined ? 0 : u * u, x = e.x + ((e.tx ?? e.x) - e.x) * q, y = e.y + ((e.ty ?? e.y) - e.y) * q;
      g.globalAlpha = 1 - u * u; star(g, x, y, 3.6 * s * (1 - u * 0.5), e.t * 9, '#ffd24a'); star(g, x, y, 1.6 * s * (1 - u), e.t * 9, '#fff');
    } else if (e.k === 'floor') {
      g.globalAlpha = Math.min(1, e.t * 3); g.fillStyle = '#150c22'; g.fillRect(-60, e.y, 600, 80); g.fillStyle = '#4a3560'; g.fillRect(-60, e.y, 600, 2);
    } else if (e.k === 'call') {
      const pop = 1 + Math.max(0, 0.5 - e.t * 4);
      g.translate(e.x, e.y); g.rotate(-0.06); g.scale(pop, pop); g.globalAlpha = Math.min(1, (1 - u) * 4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 40px monospace';
      g.lineWidth = 7; g.strokeStyle = '#3a0814'; g.strokeText('STARFALL!', 0, 0); g.fillStyle = '#ffd24a'; g.fillText('STARFALL!', 0, 0);
    } else if (e.k === 'impactframe') {                   // 1 hoogcontrast-beeld: zwart met witte ster en snelheidslijnen
      g.fillStyle = '#06000a'; g.fillRect(-60, -60, 600, 390); g.fillStyle = '#fff';
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, w = 0.035; g.beginPath(); g.moveTo(e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); g.lineTo(e.x + Math.cos(a - w) * 420, e.y + Math.sin(a - w) * 420); g.lineTo(e.x + Math.cos(a + w) * 420, e.y + Math.sin(a + w) * 420); g.fill(); }
      star(g, e.x, e.y, 58, -0.4, '#fff', 0.35, 8);
    }
    g.restore();
  }
}
export function drawLiaOverlay(g, C) {
  const T = C.t; if (T < 6.3) return;
  g.save(); g.fillStyle = '#b5000f';
  const u = clamp((T - 6.3) / 0.12, 0, 1);
  for (let i = 0; i < 26; i++) {                         // bloedspetters "op het scherm", met druipers
    const bx = (i * 137) % 480, by = (i * 89) % 270, r = (3 + (i * 7) % 13) * u;
    if (bx > 110 && bx < 380 && by > 70 && by < 240) continue;   // midden vrij houden voor de actie
    g.globalAlpha = 0.85; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
    if (i % 3 === 0) g.fillRect(bx - 1.5, by, 3, (T - 6.3) * 16 * u);
    for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(bx + Math.cos(j * 2 + i) * r * 1.9, by + Math.sin(j * 2 + i) * r * 1.9, r * 0.2, 0, 7); g.fill(); }
  }
  if (T > 6.8) {
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 48px monospace';
    g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText('FATALITY', 240, 62); g.fillStyle = '#ff1f2e'; g.fillText('FATALITY', 240, 62);
    g.font = 'bold 16px monospace'; g.strokeText('LIA WINS', 240, 96); g.fillStyle = '#fff'; g.fillText('LIA WINS', 240, 96);
  }
  g.restore();
}
