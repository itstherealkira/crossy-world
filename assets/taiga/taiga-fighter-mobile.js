// Taiga · THE LAST NIGHT — touch controls: virtual joystick on the left, buttons on the right. Pointer events per finger
// (real multitouch), touch-action:none (no scroll/zoom), works in Android and iOS browsers.
import { ARENA } from './taiga-fighter-config.js';
export class TouchControls {
  constructor(host, getFighter, getGame) {
    this.host = host; this.getF = getFighter; this.getG = getGame; this.x = 0; this.down = false; this.ptr = new Map(); this.js = null; this.dead = false; this.cbs = [];
    const el = this.el = document.createElement('div'); el.className = 'tf-touch'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="tf-joy"><div class="tf-joy-base"><div class="tf-joy-knob"></div></div></div>' +
      '<div class="tf-btns">' +
      '<button class="tf-b tf-b-fin" data-k="fin" hidden>FINISH</button>' +
      '<button class="tf-b tf-b-kick" data-k="kick" hidden>DRIBBLE</button>' +
      '<button class="tf-b tf-b-h" data-k="h" hidden>GROUND</button>' +
      '<button class="tf-b tf-b-sk2" data-k="sk2">🍎</button>' +
      '<button class="tf-b tf-b-harp" data-k="harp" hidden>HARPOON</button>' +
      '<button class="tf-b tf-b-car" data-k="car" hidden>CAR</button>' +
      '<button class="tf-b tf-b-sk1" data-k="sk1">📓</button>' +
      '<button class="tf-b tf-b-atk" data-k="atk">ATTACK</button>' +
      '<button class="tf-b tf-b-jump" data-k="jump">JUMP</button></div>';
    host.appendChild(el);
    this.joy = el.querySelector('.tf-joy'); this.base = el.querySelector('.tf-joy-base'); this.knob = el.querySelector('.tf-joy-knob');
    this.btnEls = {}; el.querySelectorAll('.tf-b').forEach((b) => { this.btnEls[b.dataset.k] = b; });
    this.on(this.joy, 'pointerdown', (e) => this.jDown(e)); this.on(this.joy, 'pointermove', (e) => this.jMove(e));
    this.on(this.joy, 'pointerup', (e) => this.jUp(e)); this.on(this.joy, 'pointercancel', (e) => this.jUp(e));
    for (const k in this.btnEls) {
      const b = this.btnEls[k];
      this.on(b, 'pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } b.classList.add('on'); const f = this.getF(); if (f && !this.dead) f.press(k); if (navigator.vibrate) try { navigator.vibrate(6); } catch (x) { } });
      this.on(b, 'pointerup', () => b.classList.remove('on')); this.on(b, 'pointercancel', () => b.classList.remove('on'));
      this.on(b, 'contextmenu', (e) => e.preventDefault());
    }
    this.on(el, 'touchmove', (e) => e.preventDefault(), { passive: false });
  }
  on(t, ev, fn, o) { t.addEventListener(ev, fn, o); this.cbs.push([t, ev, fn, o]); }
  jDown(e) { e.preventDefault(); if (this.js !== null) return; this.js = e.pointerId; try { this.joy.setPointerCapture(e.pointerId); } catch (x) { } const r = this.base.getBoundingClientRect(); this.cx = r.left + r.width / 2; this.cy = r.top + r.height / 2; this.rad = r.width / 2; this.jMove(e); }
  jMove(e) {
    if (e.pointerId !== this.js) return; e.preventDefault();
    let dx = (e.clientX - this.cx) / this.rad, dy = (e.clientY - this.cy) / this.rad; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    this.knob.style.transform = `translate(${dx * this.rad * 0.55}px, ${dy * this.rad * 0.55}px)`;
    this.x = Math.abs(dx) < 0.2 ? 0 : dx; this.y = dy; this.down = dy > 0.65;
    if (!ARENA.depth && dy < -0.75 && !this.upLatch) { this.upLatch = true; const f = this.getF(); if (f) f.press('jump'); } if (dy > -0.5) this.upLatch = false;
  }
  jUp(e) { if (e.pointerId !== this.js) return; this.js = null; this.y = 0; this.x = 0; this.down = false; this.upLatch = false; this.knob.style.transform = ''; }
  /** per frame: labels, button visibility, finisher button */
  refresh(f, g) {
    if (!f) return; const kit = f.def.kit;
    const lab = f.id === 'sally' ? { atk: 'COMBO', sk1: 'RIFT', kick: 'CAR' } : f.id === 'eggi' ? { atk: 'COMBO', sk1: 'RIBBON', sk2: 'WINGS', kick: 'DASH' } : f.id === 'bram' ? { atk: 'COMBO', sk1: 'RING', sk2: 'SLAM', kick: 'SURF' } : f.id === 'lia' ? { atk: 'PUNCH' } : f.id === 'taiga' ? { atk: 'ATTACK', sk1: '📓', sk2: '🍎' } : f.id === 'akuma' ? { atk: 'SLASH', sk1: 'RUSH' } : f.id === 'hisoka' ? { atk: 'CARD', sk1: 'GUM', sk2: 'TRAP' } : f.id === 'kael' ? { atk: 'ATTACK', sk1: f.cd.grab > 0 ? String(Math.ceil(f.cd.grab)) : 'SLAM' } : f.id === 'venom' ? { atk: 'COMBO', sk1: 'SKY', kick: 'SWEEP', h: 'GROUND' } : f.id === 'ase' ? { atk: 'BALL', sk1: f.ase.follow ? 'GRAB' : 'TACKLE', sk2: 'SPECIAL', jump: f.ase.mode === 'hold' ? 'SHOOT' : 'JUMP' } : { atk: 'THROW', sk1: 'TELEPORT' };
    for (const k in lab) if (this.btnEls[k].textContent !== lab[k]) this.btnEls[k].textContent = lab[k];
    this.btnEls.sk2.hidden = !kit.s2 && f.id !== 'ase'; const lg = f.id === 'lia' && f.costume === 1; this.btnEls.kick.hidden = f.id !== 'ase' && f.id !== 'venom' && !lg; this.btnEls.h.hidden = f.id !== 'venom'; this.btnEls.kick.textContent = lg ? 'ROOTS' : f.id === 'venom' ? 'SWEEP' : 'DRIBBLE';
    if (this.btnEls.sk1) this.btnEls.sk1.hidden = f.id === 'lia'; if (f.id === 'chloe') { this.btnEls.kick.hidden = false; this.btnEls.kick.textContent = 'SPEAR'; this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = !f.costume; this.btnEls.sk1.textContent = 'WAVE'; this.btnEls.sk2.textContent = 'PRISON'; } if (f.id === 'bram') { this.btnEls.sk2.hidden = this.btnEls.kick.hidden = false; this.btnEls.sk1.textContent = 'RING'; this.btnEls.sk2.textContent = 'SLAM'; this.btnEls.kick.textContent = 'SURF'; if (f.costume) { this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = true; this.btnEls.kick.textContent = 'TSUNAMI'; } }
    if (f.id === 'sally') { this.btnEls.sk1.hidden = this.btnEls.kick.hidden = false; this.btnEls.sk2.hidden = true; this.btnEls.sk1.textContent = 'RIFT'; this.btnEls.kick.textContent = 'CAR'; }
    if (f.id === 'eggi') { this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = this.btnEls.kick.hidden = false; this.btnEls.sk1.textContent = 'RIBBON'; this.btnEls.sk2.textContent = 'WINGS'; this.btnEls.kick.textContent = 'DASH'; }
    if (f.id === 'aya') { this.btnEls.atk.textContent = 'COMBO'; this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = this.btnEls.kick.hidden = true; }
    if (f.id === 'emco' || f.id === 'lala') { this.btnEls.atk.textContent = 'J'; this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = this.btnEls.kick.hidden = true; }
    if (f.id === 'paula') { this.btnEls.atk.textContent = 'MIC'; this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = this.btnEls.kick.hidden = true; }
    if (f.id === 'abi') { this.btnEls.atk.textContent = 'COMBO'; this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = this.btnEls.kick.hidden = true; }
    if (f.id === 'mischa') { const h = f.mi && f.mi.hollow > 0; this.btnEls.atk.textContent = 'COMBO'; this.btnEls.sk1.hidden = this.btnEls.sk2.hidden = this.btnEls.kick.hidden = false; this.btnEls.sk1.textContent = h ? 'REAP' : 'GRAB'; this.btnEls.sk2.textContent = h ? 'WAVE' : 'DASH'; this.btnEls.kick.textContent = 'ICHI'; }
    this.btnEls.kick.hidden = this.btnEls.kick.hidden && f.id !== 'liya' && f.id !== 'mischa';
    this.btnEls.harp.hidden = f.id !== 'liya' || f.liya.form === 'titan'; this.btnEls.car.hidden = f.id !== 'liya' || f.liya.form === 'titan';
    if (f.id === 'liya') { const Ti = f.liya.form === 'titan'; this.btnEls.kick.textContent = Ti ? 'HUMAN' : 'TITAN'; this.btnEls.sk1.textContent = Ti ? 'BITE' : 'U'; this.btnEls.atk.textContent = Ti ? 'SMASH' : 'PUNCH'; this.btnEls.sk2.hidden = true; }
    if (f.id !== 'ase' && this.btnEls.jump.textContent !== 'JUMP') this.btnEls.jump.textContent = 'JUMP';
    const fin = g && g.canFinisher(f); if (this.btnEls.fin.hidden === !!fin) this.btnEls.fin.hidden = !fin;
    const cd = (k, c) => this.btnEls[k].classList.toggle('cd', c > 0.05); cd('sk1', f.id === 'kael' ? f.cd.grab : f.cd.sk1); cd('sk2', f.cd.sk2);
  }
  destroy() { for (const [t, ev, fn, o] of this.cbs) t.removeEventListener(ev, fn, o); this.cbs = []; this.el.remove(); }
}
