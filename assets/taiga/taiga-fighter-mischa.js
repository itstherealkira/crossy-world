import { kbLane } from './taiga-fighter-keyboard.js';
// MISCHA · J = combo (kraaggreep + 3 klappen), U = greep, I = Sneeuwstap / Hollow-golf, K = Ichi ("Click me") bij 100%+ → Hollow (20 s).
// Frames komen uit haar eigen sprites (mischa-*-frames.png), VFX uit de aangeleverde sheets. Zie mischa-frames.json / mischa-vfx.json.
// Simulatie (mischaMethods) is deterministisch zoals de rest: alleen Math.random binnen de stap.
const CEL=[320,252], ANKER=[142,234];
const FRAMES={"idle":[0,4],"walk":[4,8],"run":[12,8],"jump":[20,1],"fall":[21,1],"land":[22,1],"block":[23,1],"hurt":[24,2],"stunned":[26,2],"victory":[28,2],"mj1":[30,5],"mj2":[35,5],"mj3":[40,5],"mj4":[45,5],"mj5":[50,5],"mj6":[55,6],"mj7":[61,5],"mj8":[66,5]};
const HFRAMES={"idle":[0,4],"walk":[4,8],"run":[12,8],"jump":[20,1],"fall":[21,1],"land":[22,1],"block":[23,1],"hurt":[24,2],"stunned":[26,2],"victory":[28,2],"mh1":[30,5],"mh2":[35,5],"mh3":[40,5],"mh4":[45,5],"mh5":[50,5],"mh6":[55,5]};
const VFXD={"j-slash-a":{"cel":[122,60],"kolommen":4,"pivot":[31,30],"maat":0.95,"ms":[33,33,50,50,50,66,66]},"j-slash-b":{"cel":[122,59],"kolommen":4,"pivot":[31,29],"maat":0.95,"ms":[33,33,50,50,50,66,66]},"j-impact":{"cel":[87,72],"kolommen":4,"pivot":[43,36],"maat":0.55,"ms":[33,50,50,50,50,66,66,83]},"hollow-slash":{"cel":[130,62],"kolommen":4,"pivot":[34,31],"maat":0.95,"ms":[33,33,50,50,50,66,66]},"grab-impact":{"cel":[115,79],"kolommen":4,"pivot":[57,39],"maat":0.55,"ms":[33,50,50,50,50,66,66,83]}};

/* ---------------- moves (J) ---------------- */
// t = [uithaal+smear, raak, herstel] · stop = hitstop · fx = [sheet, x, y, draaiing, schaal]
const mv = (anim, dmg, kb, ang, [x, y, w, h], t, extra = {}) => ({ anim, dmg, kb, ang, hit: { x, y, w, h }, t, chainWindow: 0.5, lunge: 44, sfx: 'punch', slide: true, fxp: 0, stop: 0.055, ...extra });
export const MISCHA_MOVES = {
  mj1: mv('mj1', 3, 10, 82, [-2, -50, 38, 40], [0.075, 0.06, 0.13], { sfx: 'slHit', fx: ['j-slash-a', 4, -24, -0.75, 1] }),        // zwaard-uppercut
  mj2: mv('mj2', 3, 10, 6, [-2, -38, 28, 16], [0.06, 0.05, 0.11], { stop: 0.04 }),                                                  // jab
  mj3: mv('mj3', 4, 12, 10, [-2, -36, 32, 20], [0.08, 0.07, 0.13], { sfx: 'kickHeavy', fx: ['j-slash-b', 2, -24, 0.1, 0.8] }),      // karatetrap
  mj4: mv('mj4', 3, 10, 6, [-2, -36, 30, 16], [0.06, 0.05, 0.12], { lunge: 52 }),                                                   // cross
  mj7: mv('mj7', 5, 16, 85, [-4, -62, 40, 54], [0.09, 0.07, 0.15], { sfx: 'slHit', stop: 0.09, fxp: 1, fx: ['j-slash-b', 4, -30, -1.05, 1.2] }),
  mj8: mv('mj8', 8, 200, 40, [0, -38, 46, 22], [0.11, 0.08, 0.24], { sfx: 'kickHeavy', stop: 0.14, fxp: 3, lunge: 80, fx: ['j-slash-a', 8, -25, 0, 1.4] }),
  // Hollow: zes zwaardaanvallen
  mh1: mv('mh1', 4, 12, 8, [-2, -50, 42, 42], [0.08, 0.06, 0.13], { sfx: 'slHit', fx: ['hollow-slash', 2, -28, 0.55, 1] }),
  mh2: mv('mh2', 4, 12, 82, [-2, -56, 42, 48], [0.07, 0.06, 0.13], { sfx: 'slHit', fx: ['hollow-slash', 4, -28, -0.7, 1] }),
  mh3: mv('mh3', 5, 14, 8, [-2, -42, 48, 24], [0.08, 0.07, 0.13], { sfx: 'slHit', fx: ['hollow-slash', 4, -28, 0, 1.15] }),
  mh4: mv('mh4', 5, 14, 6, [0, -38, 54, 18], [0.07, 0.06, 0.14], { sfx: 'slHit', lunge: 72, stop: 0.07, fx: ['hollow-slash', 14, -26, 0, 0.9] }),
  mh5: mv('mh5', 6, 18, 60, [-22, -54, 64, 48], [0.10, 0.08, 0.15], { sfx: 'slSpin', stop: 0.08, fxp: 1, fx: ['hollow-slash', -2, -28, -0.25, 1.35] }),
  mh6: mv('mh6', 9, 220, 44, [-4, -58, 50, 56], [0.13, 0.08, 0.26], { sfx: 'slSpin', stop: 0.15, fxp: 3, fx: ['hollow-slash', 6, -30, 0.9, 1.5] }),
  // I: Sneeuwstap (normaal)
  miDash: mv('mj8', 7, 130, 35, [-6, -38, 40, 28], [0.11, 0.13, 0.2], { sfx: 'kickHeavy', stop: 0.09, fxp: 2, slide: false, lunge: 0, drive: 300, fx: ['j-slash-b', 6, -25, 0, 1.2] }),
};
export const MISCHA = {
  combo: ['mj1', 'mj2', 'mj3', 'mj4', 'grab', 'mj7', 'mj8'],       // stap 5+6 = kraaggreep + 3 klappen
  hollowCombo: ['mh1', 'mh2', 'mh3', 'mh4', 'mh5', 'mh6'],
  link: 0.03,                // zo vroeg in het herstel mag de volgende slag
  keep: 0.85,                // zo lang blijft de combostand staan
  hollow: { time: 20, need: 100, speed: 1.12, trans: 1.6 },
  grab: { open: 0.08, shut: 0.19, range: 30, hRange: 44, cd: 8, hcd: 6, cost: 3 },
  dash: { cd: 6 }, wave: { cd: 4, cost: 2, dmg: 9, speed: 270, life: 0.75 },
};
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fresh = (f) => ({ hollow: 0, x: f.x - f.dir * 18, y: f.y - 30, t: 0 });
export const mischaState = (f) => f.mi || (f.mi = fresh(f));
export const mischaPrompt = (f) => f.id === 'mischa' && f.alive && !f.miUsed && !(f.mi && f.mi.hollow > 0) && f.damage >= MISCHA.hollow.need && !(f.act && f.act.kind === 'trans');

/* ================================================================= simulatie */
export const mischaMethods = {
  mischaActions(f) {
    const I = f.in, a = f.act, free = !a, st = mischaState(f), hol = st.hollow > 0;
    delete I.buf.fin;
    if (free && I.buf.kick && f.grounded && mischaPrompt(f)) { delete I.buf.kick; this.mischaTransform(f); return; }
    if (free && I.buf.sk1 && !(f.cd.miU > 0)) { delete I.buf.sk1; f.vx = 0; f.act = { type: 'mischa', kind: 'reach', anim: hol ? 'mh4' : 'mj5', t: 0, combo: false }; this.emit('sfx', 'slSwish'); return; }
    if (free && I.buf.sk2 && !(f.cd.miI > 0)) {
      delete I.buf.sk2;
      if (hol) { f.cd.miI = MISCHA.wave.cd; st.hollow = Math.max(0.5, st.hollow - MISCHA.wave.cost); f.act = { type: 'mischa', kind: 'wave', anim: 'mh3', t: 0 }; this.emit('sfx', 'slSpin'); }
      else { f.cd.miI = MISCHA.dash.cd; this.startMove(f, 'miDash'); this.fx.burst(f.x, f.y - 2, '#eaf6ff', 10, 80, 0.4, 2, 60); }
      return;
    }
    // J: een druk tijdens de slag wordt onthouden, zodat de volgende direct in het herstel vertrekt
    const inCombo = a && a.type === 'move' && a.mi;
    if (I.buf.atk && inCombo) { delete I.buf.atk; f.miQ = true; }
    const linkable = inCombo && a.t >= a.m.t[0] + a.m.t[1] + MISCHA.link;
    if (!((free && I.buf.atk) || (linkable && f.miQ))) return;
    delete I.buf.atk; f.miQ = false;
    const list = hol ? MISCHA.hollowCombo : MISCHA.combo;
    const step = this.time - (f.miLast ?? -9) < MISCHA.keep ? ((f.miStep ?? -1) + 1) % list.length : 0;
    f.miStep = step; f.miLast = this.time;
    const e = this.nearestEnemy(f, 70); if (e && Math.abs(e.x - f.x) > 3) f.dir = e.x > f.x ? 1 : -1;
    if (list[step] === 'grab') { f.vx = f.dir * 60; f.act = { type: 'mischa', kind: 'reach', anim: 'mj5', t: 0, combo: true }; this.emit('sfx', 'slSwish'); return; }
    this.startMove(f, list[step]); if (f.act) f.act.mi = true;
  },

  mischaTransform(f) {
    const st = mischaState(f);
    f.miUsed = true; f.vx = f.vy = 0; f.invuln = 0.3;
    f.act = { type: 'mischa', kind: 'trans', anim: 'block', t: 0, hold: true, from: { x: st.x, y: st.y } };
    this.freeze = Math.max(this.freeze, 0.12); this.fx.text('Click me!', st.x, st.y - 14, { color: '#bfe6ff', size: 7, vy: -20, life: 0.6 });
    this.emit('sfx', 'miClick');
  },

  mischaVfx(f, k, ox, oy, rot, s, life = 0.26, follow = true) {
    (this.fx.mischa || (this.fx.mischa = [])).push({ k, f: follow ? f : null, x: follow ? 0 : ox, y: follow ? 0 : oy, ox, oy, dir: f.dir, rot, s, t: 0, life });
  },
  mischaStrikeFx(f, a) {
    const x = a.m.fx; if (x) this.mischaVfx(f, x[0], x[1], x[2], x[3], x[4], x[0] === 'hollow-slash' ? 0.3 : 0.24);
  },
  mischaHitFx(f, m, v, hx, hy) {
    const hol = f.mi && f.mi.hollow > 0, big = m.fxp >= 2;
    this.mischaVfx(f, 'j-impact', hx, hy, rnd(-0.5, 0.5), big ? 0.85 : 0.5, big ? 0.34 : 0.22, false);
    this.fx.burst(hx, hy, hol ? '#8fc8ff' : '#eaf6ff', big ? 18 : 7, big ? 200 : 110, 0.35, 2, 140);
    this.freeze = Math.max(this.freeze, m.stop);
    if (big) { this.fx.shake = Math.max(this.fx.shake, 8); this.fx.doFlash('#dff0ff', 0.18); }
    v.miTouched = this.time; this.emit('sfx', 'slHit');
  },

  mischaAct(f, a, dt) {
    const T = (a.t += dt), st = mischaState(f), hol = st.hollow > 0, G = MISCHA.grab;
    if (a.kind === 'trans') {
      f.vx = f.vy = 0; f.invuln = Math.max(f.invuln, 0.25); a.hold = true;
      if (T < 1.1 && Math.random() < 0.8) {          // Ichi valt uiteen in sneeuw die naar haar toe trekt
        const u = T / 1.1, x = a.from.x + (f.x - a.from.x) * u, y = a.from.y + (f.y - 24 - a.from.y) * u;
        this.fx.burst(x + rnd(-9, 9), y + rnd(-9, 9), Math.random() < 0.5 ? '#ffffff' : '#bfe6ff', 2, 30, 0.45, 2, 20);
      }
      if (T >= 1.1 && T - dt < 1.1) {
        st.hollow = MISCHA.hollow.time; f.speedMul = MISCHA.hollow.speed; f.miStep = -1; f.cd.miU = f.cd.miI = 0; a.anim = 'victory';
        this.fx.ring(f.x, f.y - 24, '#ffffff', 6, 70, 0.5, 3); this.fx.burst(f.x, f.y - 24, '#ffffff', 40, 220, 0.8, 2, 60); this.fx.shake = 10; this.fx.doFlash('#ffffff', 0.35);
        this.fx.text('HOLLOW', f.x, f.y - 62, { color: '#dff0ff', size: 11, vy: -18, life: 1 });
        for (const v of this.enemies(f)) if (Math.hypot(v.x - f.x, v.y - f.y) < 55 && v.invuln <= 0 && !v.held && kbLane(f, v)) { v.vx = (v.x >= f.x ? 1 : -1) * 220; v.vy = -170; v.grounded = false; v.plat = null; v.hitstun = 0.35; }
        this.emit('sfx', 'miSnow');
      }
      if (T >= MISCHA.hollow.trans) { f.act = null; f.invuln = 0.5; }
    } else if (a.kind === 'reach') {
      if (f.grounded) f.vx *= 0.9;
      if (T >= G.open && T <= G.shut) {
        const range = hol ? G.hRange : G.range;
        const v = this.enemies(f).find((o) => { const dx = (o.x - f.x) * f.dir; return kbLane(f, o) && o.invuln <= (a.combo && o.miTouched > this.time - 0.5 ? 0.5 : 0) && !o.held && !o.sallyVoid && !o.koing && !(o.liya && (o.liya.armor || o.liya.form === 'titan')) && dx > -8 && dx < range && Math.abs(o.y - f.y) < 28; });
        if (v) {
          if (v.act) this.cancelAct(v);
          v.act = null; v.stun = 0; v.hitstun = 0; v.knock = null; v.sit = null; v.showNote = false; v.alpha = 1; v.spin = 0; v.chain = null;
          v.held = f; v.vx = v.vy = 0; v.dir = -f.dir;
          a.kind = 'hold'; a.victim = v; a.t = 0; a.n = 0; a.anim = hol ? 'mh3' : 'mj6';
          if (!a.combo) { f.cd.miU = hol ? G.hcd : G.cd; if (hol) st.hollow = Math.max(0.8, st.hollow - G.cost); }
          this.freeze = Math.max(this.freeze, 0.09); this.fx.text('GRAB!', v.x, v.y - 48, { color: '#eaf6ff', size: 8, vy: -20, life: 0.5 }); this.emit('sfx', 'slHit');
        }
      }
      if (a.kind === 'reach' && T > 0.38) { if (!a.combo) f.cd.miU = 2; f.miStep = -1; f.act = null; }
    } else if (a.kind === 'hold') {
      const v = a.victim;
      if (!v || !v.alive || v.held !== f) { this.releaseGrab(v || {}); f.act = null; return; }
      f.vx = 0; f.invuln = Math.max(f.invuln, 0.12);
      v.x = v.px = f.x + f.dir * 18; v.y = v.py = f.y; v.vx = v.vy = 0; v.invuln = 0.2;
      const beat = 0.16, n = Math.floor((T - 0.08) / beat);
      a.anim = hol ? ['mh1', 'mh2', 'mh3'][clamp(a.n, 0, 2)] : 'mj6';
      if (n >= a.n && a.n < 3 && !v.koing) {           // drie klappen; slachtoffer kan niet los
        a.n++;
        const last = a.n === 3, dmg = (hol ? (last ? 7 : 4) : (last ? 4 : 2.5)) * (f.diff.dmg || 1), hx = v.x - f.dir * 3, hy = v.y - 24 - (a.n === 2 ? -6 : 0);
        v.damage = Math.min(200, v.damage + dmg);
        this.fx.text(String(Math.round(dmg)), hx, hy - 12, { color: '#ffd24a', size: 7, vy: -34, life: 0.6 });
        this.mischaVfx(f, last ? 'grab-impact' : 'j-impact', hx, hy, rnd(-0.4, 0.4), last ? 0.8 : 0.5, last ? 0.34 : 0.18, false);
        if (hol) this.mischaVfx(f, 'hollow-slash', 4, -28, [0.5, -0.7, 0][a.n - 1], 1.1);
        this.freeze = Math.max(this.freeze, last ? 0.1 : 0.05); this.fx.shake = Math.max(this.fx.shake, last ? 7 : 3);
        this.emit('sfx', last ? 'kickHeavy' : 'slHit'); this.checkKO(v, f);
      }
      if (T >= 0.08 + beat * 3 + 0.04 || v.koing) {
        v.held = null; v.invuln = 0;
        if (!v.koing) {
          if (a.combo) { v.vx = f.dir * 20; v.vy = -70; v.grounded = false; v.plat = null; v.hitstun = 0.42; f.miStep = 4; f.miLast = this.time; }   // combo loopt door met de uppercut
          else this.applyHit(f, v, { dmg: (hol ? 3 : 2) * (f.diff.dmg || 1), kb: 190, ang: 45, dir: f.dir, sfx: 'kickHeavy', fxp: 2 }, v.x, v.y - 20);
        }
        f.act = null;
      }
    } else if (a.kind === 'wave') {
      if (f.grounded) f.vx = 0;
      if (T >= 0.14 && !a.done) {
        a.done = true; this.mischaVfx(f, 'hollow-slash', 4, -28, 0, 1.2);
        (this.mwaves || (this.mwaves = [])).push({ owner: f, x: f.x + f.dir * 20, y: f.y - 24, dir: f.dir, t: 0, hit: new Set() });
      }
      if (T >= 0.42) f.act = null;
    }
  },

  updateMischa(dt) {
    for (const e of this.fx.mischa || []) e.t += dt;
    if (this.fx.mischa) this.fx.mischa = this.fx.mischa.filter((e) => e.t < e.life);
    for (const w of this.mwaves || []) {
      const W = MISCHA.wave; w.t += dt; w.x += w.dir * W.speed * dt;
      if (Math.random() < 0.6) this.fx.burst(w.x - w.dir * 8, w.y + rnd(-9, 9), '#bfe6ff', 1, 25, 0.35, 2, 30);
      for (const v of this.fighters) {
        if (v === w.owner || !v.alive || v.invuln > 0 || w.hit.has(v)) continue;
        const h = v.hurtbox();
        if (h.x < w.x + 12 && h.x + h.w > w.x - 12 && h.y < w.y + 16 && h.y + h.h > w.y - 16) {
          w.hit.add(v); this.applyHit(w.owner, v, { dmg: W.dmg * (w.owner.diff.dmg || 1), kb: 150, ang: 35, dir: w.dir, sfx: 'slHit', fxp: 1 }, v.x, w.y);
          this.mischaVfx(w.owner, 'grab-impact', v.x, w.y, 0, 0.6, 0.3, false);
        }
      }
    }
    if (this.mwaves) this.mwaves = this.mwaves.filter((w) => w.t < MISCHA.wave.life);
    for (const f of this.fighters) {
      if (f.id !== 'mischa') continue;
      const st = mischaState(f); st.t += dt;
      const k = Math.min(1, dt * 5); st.x += (f.x - f.dir * 20 - st.x) * k; st.y += (f.y - 34 + Math.sin(st.t * 3) * 2 - st.y) * k;
      if (st.hollow > 0) {
        if (!f.act || f.act.kind !== 'trans') st.hollow -= dt;
        if (Math.random() < 0.25) this.fx.burst(f.x + rnd(-9, 9), f.y - rnd(0, 40), '#dff0ff', 1, 12, 0.6, 1.4, -20);
        if (st.hollow <= 0 && f.act) st.hollow = 0.01;                     // eerst de aanval afmaken
        else if (st.hollow <= 0) { st.hollow = 0; f.speedMul = 1; f.miStep = -1; this.fx.burst(f.x, f.y - 24, '#ffffff', 24, 120, 0.6, 2, 80); this.emit('sfx', 'miSnow'); }
      }
    }
  },
};

/* ================================================================= tekenen */
const IMG = {};
if (typeof Image !== 'undefined') {
  for (const n of ['frames', 'xmas-frames', 'hollow-frames', 'j-slash-a', 'j-slash-b', 'j-impact', 'hollow-slash', 'grab-impact']) { IMG[n] = new Image(); IMG[n].src = new URL(`./mischa-${n}.png`, import.meta.url).href; }
  for (const n of ['pet-ichi', 'snow-burst']) { IMG[n] = new Image(); IMG[n].src = new URL(`./${n}.png`, import.meta.url).href; }
}
export const mischaImg = IMG;
const ok = (i) => i && i.complete && i.naturalWidth;

// welk frame hoort bij animatie + tijd: uithaal → smear → raak → doorzwaai → herstel, precies op de hitbox-timing
function pick(T, anim, t) {
  const m = MISCHA_MOVES[anim];
  if (m && T[anim]) { const [s, c, r] = m.t; return T[anim][0] + (t < s * 0.62 ? 0 : t < s ? 1 : t < s + c ? 2 : t < s + c + r * 0.4 ? 3 : 4); }
  const at = (n, i) => T[n][0] + i;
  if (anim === 'mj5' && T.mj5) return at('mj5', t < 0.04 ? 0 : t < 0.08 ? 1 : t < 0.22 ? 2 : 4);
  if (anim === 'mj6' && T.mj6) return at('mj6', clamp(Math.floor(t / 0.08), 0, 5));
  if (anim === 'walk') return at('walk', Math.floor(t * 11) % 8);
  if (anim === 'run') return at('run', Math.floor(t * 15) % 8);
  if (anim === 'idle') return at('idle', Math.floor(t * 4.5) % 4);
  if (anim === 'hurt' || anim === 'knockback' || anim === 'ko') return at('hurt', t < 0.09 ? 0 : 1);
  if (anim === 'stunned') return at('stunned', Math.floor(t * 4) % 2);
  if (anim === 'victory' || anim === 'win') return at('victory', Math.floor(t * 3) % 2);
  return T[anim] ? T[anim][0] : 0;
}
export function drawMischa(g, anim, animT, x, y, dir, o = {}) {
  const hol = !!o.hollow, sheet = hol ? IMG['hollow-frames'] : o.skin === 'xmas' && ok(IMG['xmas-frames']) ? IMG['xmas-frames'] : IMG.frames;
  if (!ok(sheet)) return;
  const k = pick(hol ? HFRAMES : FRAMES, anim, animT || 0), [cw, ch] = CEL, [ax, ay] = ANKER;
  g.save(); g.translate(x + (o.dx || 0), y); g.scale(dir, 1); if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  g.imageSmoothingEnabled = false;
  if (anim === 'ko') { g.translate(20, -7); g.rotate(-Math.PI / 2); }
  if (anim === 'knockback') { g.translate(0, -20); g.rotate(-0.35); g.translate(0, 20); }
  if (o.rot) { g.translate(0, -20); g.rotate(o.rot); g.translate(0, 20); }
  g.drawImage(sheet, (k % 8) * cw, Math.floor(k / 8) * ch, cw, ch, -ax / 3, -ay / 3, cw / 3, ch / 3);
  g.restore();
}

/** achter de vechter: Ichi, zijn "Click me" en de Hollow-aura */
export function drawMischaBack(g, f, x, y, t) {
  const st = f.mi; if (!st) return;
  if (st.hollow > 0) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { g.globalAlpha = 0.07; g.fillStyle = '#7fb8ff'; g.beginPath(); g.ellipse(x, y - 22, 13 + i * 4 + Math.sin(t * 9 + i) * 1.5, 25 + i * 4, 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
    g.fillStyle = '#0b1a2a'; g.fillRect(x - 11, y - 55, 22, 3); g.fillStyle = '#bfe6ff'; g.fillRect(x - 10.5, y - 54.5, 21 * clamp(st.hollow / MISCHA.hollow.time, 0, 1), 2);
    return;                                              // Ichi zit nu "in" haar
  }
  const a = f.act && f.act.kind === 'trans' ? f.act : null;
  if (f.miUsed && !a) return;
  const u = a ? clamp(a.t / 1.1, 0, 1) : 0, p = IMG['pet-ichi'];
  if (ok(p) && u < 1) {
    const h = 17 * (1 - u * 0.6), w = h * 94 / 111, n = Math.floor(t * 8) % Math.round(p.naturalWidth / 94);
    g.save(); g.globalAlpha = 1 - u; g.translate(st.x, st.y); g.scale(f.dir, 1); g.drawImage(p, n * 94, 0, 94, 111, -w / 2, -h / 2, w, h); g.restore();
  }
  if (mischaPrompt(f)) {
    const by = st.y - 20 + Math.sin(t * 7) * 1.5;
    g.fillStyle = '#eaf6ff'; g.fillRect(st.x - 19, by - 5, 38, 10); g.fillRect(st.x - 2, by + 5, 4, 2);
    g.fillStyle = '#0b1a2a'; g.font = 'bold 6px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Click me', st.x, by + 0.5);
  }
}
export function drawMischaSnow(g, f, x, y) {
  const a = f.act, s = IMG['snow-burst'];
  if (!a || a.kind !== 'trans' || a.t < 0.85 || !ok(s)) return;
  const k = clamp(Math.floor((a.t - 0.85) / 0.13), 0, 4); g.save(); g.globalAlpha = clamp((1.55 - a.t) * 3, 0, 1); g.drawImage(s, k * 400, 0, 400, 400, x - 48, y - 72, 96, 96); g.restore();
}

function sprite(g, k, x, y, dir, rot, s, u) {
  const d = VFXD[k], im = IMG[k]; if (!ok(im)) return;
  let n = 0, left = clamp(u, 0, 0.999) * d.ms.reduce((q, v) => q + v, 0);          // frameduur uit de JSON
  while (n < d.ms.length - 1 && left >= d.ms[n]) left -= d.ms[n++];
  const [cw, ch] = d.cel, sc = d.maat * 0.52 * s;
  g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(rot); g.imageSmoothingEnabled = false;
  g.drawImage(im, (n % d.kolommen) * cw, Math.floor(n / d.kolommen) * ch, cw, ch, -d.pivot[0] * sc, -d.pivot[1] * sc, cw * sc, ch * sc); g.restore();
}
export function drawMischaFx(g, list, waves) {
  for (const w of waves || []) sprite(g, 'hollow-slash', w.x - w.dir * 14, w.y, w.dir, 0, 1.1, 0.4 + (w.t % 0.1));
  for (const e of list || []) {
    const x = e.f ? e.f.x + e.ox * e.dir : e.x, y = e.f ? e.f.y + e.oy : e.y;
    sprite(g, e.k, x, y, e.dir, e.rot, e.s, e.t / e.life);
  }
}
