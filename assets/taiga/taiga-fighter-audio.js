// Taiga · THE LAST NIGHT — audio. Everything is synthesized with Web Audio (no files, so royalty-free).
// The AudioContext is only created/resumed inside a user gesture (browser restriction).
import { STORE_KEY } from './taiga-fighter-config.js';

export class FighterAudio {
  constructor() {
    this.ctx = null; this.vol = 0.7; this.muted = false; this.nodes = new Set(); this.musicOn = false; this.musicTimer = null; this.mood = 'menu';
    try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); if (typeof s.vol === 'number') this.vol = s.vol; } catch (e) { }
  }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate; this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); s.vol = v; localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { } }
  tone(f, dur, o = {}) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + (o.at || 0);
    const osc = c.createOscillator(), g = c.createGain(); osc.type = o.type || 'square'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    const v = (o.vol ?? 0.2); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.atk || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); let out = g; if (o.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; g.connect(lp); out = lp; }
    out.connect(this.master); osc.start(t); osc.stop(t + dur + 0.05); this.track(osc);
  }
  noise(dur, o = {}) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + (o.at || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur); f.Q.value = o.q || 1; const g = c.createGain(); g.gain.setValueAtTime(o.vol ?? 0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); this.track(s);
  }
  track(n) { this.nodes.add(n); n.onended = () => this.nodes.delete(n); }
  sfx(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      // Sally
      case 'kbClick': this.noise(0.018, { f: 3400, q: 3, vol: 0.09 }); this.tone(190, 0.025, { type: 'triangle', to: 120, vol: 0.06 }); break;
      case 'kbThock': this.noise(0.04, { f: 1300, q: 2, vol: 0.16 }); this.tone(110, 0.09, { type: 'triangle', to: 60, vol: 0.24 }); this.noise(0.025, { f: 2600, q: 4, vol: 0.06, at: 0.05 }); break;
      case 'kbSpring': this.tone(130, 0.22, { type: 'sine', to: 520, vol: 0.2 }); this.noise(0.05, { f: 1200, q: 2, vol: 0.14 }); break;
      case 'kbCrack': this.noise(0.09, { f: 4200, to: 700, q: 1.2, vol: 0.34 }); this.tone(220, 0.14, { type: 'square', to: 48, vol: 0.2 }); [0.07, 0.12, 0.19].forEach((at, i) => this.noise(0.02, { f: 3000 + i * 700, q: 5, vol: 0.1, at })); break;
      case 'slSwish': this.noise(0.09, { f: 2400, to: 900, q: 2, vol: 0.14 }); break;
      case 'slSpin': this.noise(0.28, { f: 600, to: 3200, q: 3, vol: 0.2 }); break;
      case 'slHit': this.noise(0.07, { f: 3200, to: 900, q: 1.5, vol: 0.22 }); this.tone(130, 0.11, { type: 'triangle', to: 55, vol: 0.3 }); this.tone(1800, 0.07, { type: 'triangle', to: 1200, vol: 0.07 }); break;
      case 'slCar': [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', at: i * 0.12, vol: 0.1 })); this.noise(0.55, { f: 800, to: 5000, q: 4, vol: 0.08 }); break;
      case 'slDoor': this.tone(110, 0.1, { type: 'square', to: 60, vol: 0.18 }); this.noise(0.06, { f: 900, vol: 0.18 }); break;
      case 'slEngine': this.tone(62, 0.22, { type: 'sawtooth', to: 118, vol: 0.14, lp: 700 }); this.tone(124, 0.18, { type: 'square', to: 190, vol: 0.04, lp: 900 }); break;
      case 'slCarOff': this.tone(700, 0.3, { type: 'triangle', to: 180, vol: 0.09 }); break;
      case 'slCrash': this.tone(60, 0.5, { type: 'sine', to: 26, vol: 0.7 }); this.noise(0.35, { f: 2800, to: 120, vol: 0.45 }); this.tone(300, 0.16, { type: 'square', to: 70, vol: 0.18 }); this.noise(0.2, { f: 5200, to: 3000, q: 6, vol: 0.14, at: 0.08 }); break;
      case 'slRift': this.noise(0.55, { f: 3500, to: 160, q: 2.5, vol: 0.3 }); this.tone(52, 0.6, { type: 'sawtooth', to: 92, vol: 0.24, lp: 400 }); this.noise(0.12, { f: 5000, q: 1, vol: 0.2 }); break;
      case 'slRiftShut': this.noise(0.3, { f: 200, to: 2600, q: 2, vol: 0.2 }); this.tone(120, 0.3, { type: 'sine', to: 30, vol: 0.4 }); break;
      case 'slTalk': this.tone(440, 0.05, { type: 'square', vol: 0.05 }); this.tone(520, 0.05, { type: 'square', vol: 0.05, at: 0.07 }); break;
      case 'slAlien': [0, 0.16, 0.32, 0.48].forEach((at, i) => this.tone(i % 2 ? 620 : 940, 0.2, { type: 'sine', to: i % 2 ? 1180 : 420, vol: 0.13, at })); this.tone(98, 0.9, { type: 'sawtooth', to: 74, vol: 0.14, lp: 500 }); break;
      case 'slUfo': this.tone(180, 1.6, { type: 'sine', to: 320, vol: 0.14, atk: 0.3 }); this.tone(187, 1.6, { type: 'sine', to: 334, vol: 0.12, atk: 0.3 }); this.noise(1.4, { f: 300, to: 900, q: 3, vol: 0.06 }); break;
      case 'slBeam': this.tone(220, 2.2, { type: 'sine', to: 660, vol: 0.14, atk: 0.2 }); this.tone(331, 2.2, { type: 'triangle', to: 992, vol: 0.08, atk: 0.4 }); this.noise(1.8, { f: 2000, to: 7000, q: 5, vol: 0.06 }); break;
      case 'slAbsorb': this.tone(900, 0.4, { type: 'sine', to: 90, vol: 0.2 }); this.noise(0.25, { f: 4000, to: 500, vol: 0.14 }); break;
      case 'bbSwing': this.noise(0.14, { f: 900, to: 2600, q: 1.6, vol: 0.13 }); break;
      case 'bbSplash': this.noise(0.26, { f: 3800, to: 500, q: 0.8, vol: 0.2 }); this.tone(340, 0.09, { type: 'sine', to: 120, vol: 0.14 }); break;
      case 'bbWave': this.noise(0.8, { f: 250, to: 1500, q: 0.9, vol: 0.24 }); this.tone(80, 0.6, { type: 'sine', to: 46, vol: 0.2 }); break;
      case 'bbBig': this.noise(1.0, { f: 2400, to: 160, q: 0.7, vol: 0.34 }); this.tone(64, 0.8, { type: 'sine', to: 28, vol: 0.5 }); break;
      case 'bbGrip': this.tone(95, 0.35, { type: 'sawtooth', to: 140, vol: 0.14, lp: 600 }); break;
      case 'bbShark': [98, 104, 98, 104, 110].forEach((f, i) => this.tone(f, 0.18, { type: 'sawtooth', vol: 0.18, lp: 500, at: i * (0.26 - i * 0.03) })); break;
      case 'bbBite': this.noise(0.1, { f: 1800, to: 300, q: 1.2, vol: 0.34 }); this.tone(150, 0.12, { type: 'square', to: 45, vol: 0.2 }); break;
      case 'bbFatal': this.tone(55, 1.4, { type: 'sawtooth', to: 40, vol: 0.3, lp: 500 }); this.tone(110, 1.1, { type: 'square', to: 104, vol: 0.1, lp: 900 }); this.noise(0.5, { f: 1200, to: 150, vol: 0.34 }); break;
      case 'sakHit': this.noise(0.12, { f: 3800, to: 1200, q: 2, vol: 0.28 }); this.tone(1500, 0.16, { type: 'triangle', to: 900, vol: 0.14 }); this.tone(120, 0.12, { type: 'triangle', to: 55, vol: 0.3 }); break;
      case 'chlHit': this.noise(0.08, { f: 1700, to: 500, vol: 0.22 }); this.tone(95, 0.15, { type: 'square', to: 45, vol: 0.18 }); break;
      // Venom
      case 'vSwing': this.noise(0.09, { f: 1400, to: 700, q: 1.5, vol: 0.16 }); break;
      case 'vUpper': this.noise(0.2, { f: 500, to: 2200, vol: 0.2 }); this.tone(180, 0.2, { type: 'sawtooth', to: 420, vol: 0.1 }); break;
      case 'vHoop': this.tone(520, 0.18, { type: 'triangle', to: 880, vol: 0.12 }); this.noise(0.1, { f: 3000, vol: 0.06 }); break;
      case 'vBall': this.tone(330, 0.14, { type: 'triangle', to: 520, vol: 0.12 }); break;
      case 'vDunk': this.noise(0.18, { f: 300, to: 1800, vol: 0.28 }); this.tone(100, 0.4, { type: 'sawtooth', to: 45, vol: 0.28, lp: 600 }); this.noise(0.25, { f: 2500, to: 600, vol: 0.12, at: 0.05 }); break;
      case 'vBounce': this.tone(150, 0.09, { type: 'sine', to: 70, vol: 0.3 }); this.noise(0.04, { f: 500, vol: 0.1 }); break;
      case 'vSweep': this.noise(0.22, { f: 900, to: 300, q: 2, vol: 0.2 }); break;
      case 'vSweepHit': this.tone(120, 0.16, { type: 'square', to: 60, vol: 0.22 }); this.noise(0.08, { f: 1600, vol: 0.18 }); break;
      case 'vBlocked': this.tone(240, 0.12, { type: 'square', to: 200, vol: 0.16 }); this.noise(0.06, { f: 3000, vol: 0.1 }); break;
      case 'vGrab': this.tone(200, 0.1, { type: 'square', to: 140, vol: 0.12 }); this.noise(0.05, { f: 1000, vol: 0.1 }); break;
      case 'vSpin': this.noise(0.5, { f: 600, to: 2400, q: 3, vol: 0.14 }); this.tone(200, 0.5, { type: 'sawtooth', to: 700, vol: 0.07 }); break;
      case 'vDive': this.noise(0.4, { f: 2600, to: 400, q: 1.5, vol: 0.22 }); this.tone(600, 0.4, { type: 'sawtooth', to: 120, vol: 0.1 }); break;
      case 'vLights': this.noise(0.5, { f: 200, to: 80, vol: 0.2 }); this.tone(70, 0.6, { type: 'sine', to: 40, vol: 0.3 }); break;
      case 'vSpot': this.tone(900, 0.15, { type: 'square', to: 700, vol: 0.1 }); this.noise(0.1, { f: 4000, vol: 0.08 }); break;
      case 'vJumpIn': this.noise(0.25, { f: 400, to: 2200, vol: 0.15 }); break;
      case 'vLand': this.tone(90, 0.25, { type: 'sine', to: 35, vol: 0.5 }); this.noise(0.2, { f: 900, to: 150, vol: 0.3 }); break;
      case 'vName': this.tone(220, 0.35, { type: 'sawtooth', to: 330, vol: 0.14, lp: 1200 }); this.tone(330, 0.35, { type: 'square', to: 440, vol: 0.07, at: 0.05 }); break;
      case 'vUltStart': this.tone(60, 1.2, { type: 'sine', to: 35, vol: 0.5 }); this.noise(1.0, { f: 300, to: 3000, q: 2, vol: 0.2 }); break;
      case 'vUltShake': this.tone(50, 0.6, { type: 'sine', to: 28, vol: 0.55 }); this.noise(0.5, { f: 600, to: 80, vol: 0.4 }); break;
      case 'vGrow': this.tone(80, 1.0, { type: 'sawtooth', to: 240, vol: 0.18, lp: 900 }); this.noise(0.9, { f: 200, to: 1800, vol: 0.14 }); break;
      case 'vThrow': this.noise(0.15, { f: 1200, to: 500, vol: 0.2 }); this.tone(260, 0.15, { type: 'triangle', to: 180, vol: 0.14 }); break;
      case 'vBoard': this.tone(180, 0.25, { type: 'square', to: 90, vol: 0.3 }); this.noise(0.18, { f: 2400, to: 400, vol: 0.35 }); break;
      case 'vStep': this.tone(70, 0.1, { type: 'sine', to: 40, vol: 0.3 }); this.noise(0.06, { f: 500, vol: 0.12 }); break;
      case 'vLeap': this.noise(0.3, { f: 500, to: 2500, vol: 0.18 }); break;
      case 'vCatch': this.tone(320, 0.08, { type: 'square', to: 260, vol: 0.14 }); this.noise(0.05, { f: 2000, vol: 0.12 }); break;
      case 'vUltSlam': this.noise(0.5, { f: 200, to: 3500, vol: 0.4 }); this.tone(55, 1.1, { type: 'sine', to: 24, vol: 0.9 }); this.noise(0.9, { f: 2200, to: 60, vol: 0.5, at: 0.05 }); break;
      case 'vWord': this.tone(70, 0.5, { type: 'sine', to: 30, vol: 0.6 }); this.noise(0.3, { f: 1400, to: 200, vol: 0.3 }); break;
      case 'vWins': this.tone(392, 0.2, { type: 'square', vol: 0.12 }); this.tone(523, 0.2, { type: 'square', vol: 0.12, at: 0.15 }); this.tone(784, 0.5, { type: 'square', vol: 0.14, at: 0.3 }); break;
      // Ase
      case 'asePull': this.noise(0.12, { f: 900, to: 400, q: 2, vol: 0.12 }); this.tone(330, 0.16, { type: 'triangle', to: 520, vol: 0.12, at: 0.12 }); break;
      case 'aseBounce': this.tone(150, 0.09, { type: 'sine', to: 70, vol: 0.32 }); this.noise(0.04, { f: 500, vol: 0.1 }); break;
      case 'aseGrab': this.tone(260, 0.08, { type: 'square', to: 180, vol: 0.08 }); break;
      case 'aseShoot': this.noise(0.18, { f: 700, to: 1800, q: 2, vol: 0.14 }); this.tone(300, 0.2, { type: 'triangle', to: 620, vol: 0.1 }); break;
      case 'aseDunk': this.noise(0.12, { f: 400, to: 1500, vol: 0.2 }); this.tone(110, 0.3, { type: 'sawtooth', to: 60, vol: 0.18, lp: 700, at: 0.2 }); break;
      case 'aseScore': this.noise(0.4, { f: 5000, to: 9000, q: 3, vol: 0.14, type: 'highpass' }); this.tone(660, 0.12, { type: 'square', vol: 0.12 }); this.tone(880, 0.12, { type: 'square', vol: 0.12, at: 0.1 }); this.tone(1320, 0.3, { type: 'square', vol: 0.12, at: 0.2 }); break;
      case 'aseRim': this.tone(520, 0.3, { type: 'triangle', to: 480, vol: 0.2 }); this.tone(780, 0.22, { type: 'sine', vol: 0.1 }); break;
      case 'aseBlock': this.noise(0.14, { f: 1200, to: 300, vol: 0.4 }); this.tone(180, 0.2, { type: 'square', to: 60, vol: 0.28 }); break;
      case 'aseSteal': this.noise(0.1, { f: 1800, q: 3, vol: 0.2 }); this.tone(500, 0.16, { type: 'sawtooth', to: 180, vol: 0.14, lp: 1800 }); break;
      case 'aseTackle': this.noise(0.22, { f: 500, to: 1800, q: 1, vol: 0.2 }); break;
      case 'aseTackleHit': this.tone(90, 0.35, { type: 'sine', to: 40, vol: 0.7 }); this.noise(0.2, { f: 1200, to: 120, vol: 0.4 }); break;
      case 'aseSwing': this.noise(0.2, { f: 500, to: 1600, q: 2, vol: 0.14 }); break;
      case 'aseThrow': this.noise(0.3, { f: 1800, to: 300, vol: 0.35 }); this.tone(220, 0.25, { type: 'sawtooth', to: 70, vol: 0.2, lp: 1200 }); break;
      case 'aseSpecial': this.tone(196, 0.5, { type: 'sine', to: 392, vol: 0.14, atk: 0.2 }); this.tone(294, 0.5, { type: 'sine', to: 588, vol: 0.1, atk: 0.2, at: 0.1 }); break;
      case 'aseSpecialHit': this.tone(523, 0.18, { type: 'square', vol: 0.14 }); this.tone(659, 0.18, { type: 'square', vol: 0.14, at: 0.14 }); this.tone(784, 0.18, { type: 'square', vol: 0.14, at: 0.28 }); this.tone(1047, 0.6, { type: 'square', vol: 0.16, at: 0.42 }); this.noise(0.8, { f: 6000, to: 12000, q: 3, vol: 0.12, type: 'highpass', at: 0.4 }); break;
      case 'aseSpecialMiss': this.tone(300, 0.5, { type: 'sawtooth', to: 80, vol: 0.2, lp: 900 }); break;
      case 'fatalityMoon': this.tone(62, 2.6, { type: 'sawtooth', to: 93, vol: 0.22, lp: 300, atk: 0.6 }); this.tone(246, 2.4, { type: 'sine', to: 233, vol: 0.07, atk: 0.8 }); break;
      case 'fatalityChain': this.noise(0.14, { f: 3200, to: 1400, q: 8, vol: 0.16 }); this.tone(900, 0.06, { type: 'square', vol: 0.06 }); this.tone(1400, 0.05, { type: 'square', vol: 0.05, at: 0.05 }); break;
      case 'fatalityBoom': this.tone(42, 1.4, { type: 'sine', to: 20, vol: 0.95 }); this.noise(1.2, { f: 3500, to: 60, vol: 0.55 }); this.tone(520, 0.9, { type: 'sawtooth', to: 90, vol: 0.18, lp: 1400 }); break;
      case 'fatalityWord': this.tone(70, 1.6, { type: 'sawtooth', to: 38, vol: 0.5, lp: 420 }); this.tone(140, 1.2, { type: 'square', to: 50, vol: 0.22, lp: 700 }); this.noise(0.6, { f: 900, to: 90, vol: 0.4 }); break;
      // Kael Virest
      case 'kReach': this.noise(0.1, { f: 1500, q: 2, vol: 0.1 }); break;
      case 'kReload': this.noise(0.05, { f: 2600, q: 6, vol: 0.14 }); this.tone(420, 0.05, { type: 'square', vol: 0.08, at: 0.07 }); break;
      case 'kSlash': this.noise(0.2, { f: 2800, to: 7000, q: 4, vol: 0.24, type: 'highpass' }); this.tone(1500, 0.16, { type: 'sawtooth', to: 420, vol: 0.08, lp: 3500 }); break;
      case 'kShot': this.noise(0.14, { f: 2200, to: 200, vol: 0.45 }); this.tone(190, 0.1, { type: 'square', to: 50, vol: 0.25 }); break;
      case 'kGrab': this.tone(120, 0.14, { type: 'triangle', to: 60, vol: 0.35 }); this.noise(0.1, { f: 800, vol: 0.2 }); break;
      case 'kSpin': this.noise(0.14, { f: 600, to: 2400, q: 2, vol: 0.12 }); break;
      case 'kSlam': this.tone(65, 0.8, { type: 'sine', to: 24, vol: 0.85 }); this.noise(0.7, { f: 1800, to: 70, vol: 0.5 }); break;
      case 'kMoon': this.tone(55, 2.4, { type: 'sawtooth', to: 82, vol: 0.25, lp: 350, atk: 0.4 }); this.tone(220, 2.2, { type: 'sine', to: 207, vol: 0.08, atk: 0.5 }); break;
      case 'kHowl': this.tone(230, 0.9, { type: 'sawtooth', to: 520, vol: 0.14, lp: 900, atk: 0.12 }); this.tone(236, 1.0, { type: 'sawtooth', to: 390, vol: 0.12, lp: 800, at: 0.18, atk: 0.12 }); this.noise(0.5, { f: 500, to: 200, vol: 0.12 }); break;
      case 'kBurst': this.tone(48, 1.2, { type: 'sine', to: 22, vol: 0.85 }); this.noise(1.0, { f: 2500, to: 50, vol: 0.5 }); this.tone(130, 0.7, { type: 'sawtooth', to: 40, vol: 0.2, lp: 600 }); break;
      case 'kFlap': this.noise(0.22, { f: 380, to: 130, vol: 0.28 }); this.noise(0.2, { f: 420, to: 140, vol: 0.2, at: 0.3 }); break;
      case 'kLand': this.tone(95, 0.16, { type: 'triangle', to: 50, vol: 0.3 }); this.noise(0.1, { f: 350, vol: 0.16 }); break;
      case 'jump': this.tone(240, 0.14, { type: 'square', to: 520, vol: 0.1 }); break;
      case 'land': this.noise(0.06, { f: 300, vol: 0.1 }); break;
      case 'punch': case 'punchHeavy': this.noise(0.09, { f: 900, vol: 0.2 }); this.tone(name === 'punch' ? 150 : 110, 0.1, { type: 'triangle', to: 60, vol: 0.3 }); break;
      case 'kick': case 'kickHeavy': this.noise(0.12, { f: 700, to: 300, vol: 0.25 }); this.tone(90, 0.16, { type: 'triangle', to: 45, vol: 0.4 }); break;
      case 'hit': this.noise(0.1, { f: 1800, vol: 0.18 }); this.tone(180, 0.09, { type: 'sawtooth', to: 60, vol: 0.18 }); break;
      case 'knock': this.tone(70, 0.35, { type: 'sine', to: 30, vol: 0.5 }); this.noise(0.25, { f: 400, to: 100, vol: 0.2 }); break;
      case 'sword': this.noise(0.18, { f: 2400, to: 5000, q: 3, vol: 0.2, type: 'highpass' }); break;
      case 'rush': this.noise(0.5, { f: 300, to: 1800, vol: 0.2 }); this.tone(90, 0.5, { type: 'sawtooth', to: 220, vol: 0.2, lp: 600 }); break;
      case 'throw': this.noise(0.12, { f: 3000, q: 4, vol: 0.15 }); break;
      case 'knifeHit': this.tone(1400, 0.07, { type: 'square', to: 600, vol: 0.12 }); this.noise(0.06, { f: 3000, vol: 0.15 }); break;
      case 'teleport': this.noise(0.35, { f: 4000, to: 300, q: 2, vol: 0.2 }); this.tone(900, 0.3, { type: 'sine', to: 120, vol: 0.12 }); break;
      case 'noteOpen': this.noise(0.12, { f: 500, vol: 0.12 }); this.tone(330, 0.2, { type: 'triangle', vol: 0.1 }); break;
      case 'scribble': this.noise(0.06, { f: 5200 + Math.random() * 1500, q: 6, vol: 0.12 }); break;
      case 'stun': this.tone(520, 0.5, { type: 'sawtooth', to: 140, vol: 0.2, lp: 800 }); this.tone(60, 0.6, { type: 'sine', vol: 0.4 }); break;
      case 'bite': this.noise(0.09, { f: 1400, vol: 0.3 }); this.tone(260, 0.06, { type: 'square', vol: 0.12 }); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', at: i * 0.07, vol: 0.15 })); break;
      case 'ko': this.tone(200, 0.8, { type: 'sawtooth', to: 40, vol: 0.35, lp: 700 }); this.noise(0.5, { f: 600, to: 80, vol: 0.3 }); break;
      case 'thud': this.tone(60, 0.35, { type: 'sine', to: 28, vol: 0.6 }); break;
      case 'heartbeat': this.tone(55, 0.18, { type: 'sine', vol: 0.7 }); this.tone(48, 0.2, { type: 'sine', vol: 0.55, at: 0.16 }); break;
      case 'wrath': this.tone(70, 1.2, { type: 'sawtooth', to: 140, vol: 0.28, lp: 400 }); this.tone(105, 1.2, { type: 'sawtooth', to: 210, vol: 0.18, lp: 500 }); break;
      case 'sigil': this.tone(55, 2, { type: 'sawtooth', to: 40, vol: 0.4, lp: 300 }); this.noise(1.2, { f: 200, vol: 0.2 }); break;
      case 'void': this.tone(300, 1.2, { type: 'sine', to: 40, vol: 0.3 }); this.noise(1.2, { f: 2000, to: 100, vol: 0.2 }); break;
      case 'voidSlash': this.noise(0.1, { f: 3500, q: 3, vol: 0.2 }); this.tone(1100, 0.08, { type: 'square', to: 500, vol: 0.1 }); break;
      case 'voidBlast': this.noise(0.9, { f: 3000, to: 60, vol: 0.45 }); this.tone(60, 1, { type: 'sine', to: 25, vol: 0.7 }); break;
      case 'card': this.noise(0.07, { f: 5200, q: 5, vol: 0.13, type: 'highpass' }); this.tone(1800, 0.06, { type: 'triangle', to: 900, vol: 0.07 }); break;
      case 'slice': this.noise(0.14, { f: 3200, to: 6500, q: 4, vol: 0.2, type: 'highpass' }); this.tone(1200, 0.1, { type: 'sawtooth', to: 500, vol: 0.07, lp: 3000 }); break;
      case 'gum': this.tone(180, 0.25, { type: 'sine', to: 620, vol: 0.2 }); this.tone(240, 0.2, { type: 'triangle', to: 760, vol: 0.1, at: 0.04 }); break;
      case 'gumHit': this.tone(520, 0.2, { type: 'sine', to: 110, vol: 0.3 }); this.noise(0.1, { f: 900, vol: 0.14 }); break;
      case 'gumSnap': this.tone(900, 0.09, { type: 'square', to: 200, vol: 0.14 }); this.tone(140, 0.2, { type: 'sine', to: 70, vol: 0.3 }); break;
      case 'trapSet': this.tone(660, 0.12, { type: 'triangle', to: 990, vol: 0.1 }); this.tone(990, 0.14, { type: 'triangle', at: 0.08, vol: 0.08 }); break;
      case 'trapTrigger': this.tone(400, 0.3, { type: 'sine', to: 90, vol: 0.35 }); this.noise(0.2, { f: 700, to: 200, vol: 0.2 }); break;
      case 'tpWarn': this.tone(300, 0.7, { type: 'sine', to: 1200, vol: 0.12 }); this.tone(310, 0.7, { type: 'triangle', to: 1230, vol: 0.06 }); this.noise(0.6, { f: 1500, to: 5000, q: 3, vol: 0.05, type: 'highpass' }); break;
      case 'rfStart': this.tone(98, 1.6, { type: 'sawtooth', to: 130, vol: 0.2, lp: 500 }); [523, 659, 784, 988].forEach((f, i) => this.tone(f, 0.9, { type: 'sine', at: 0.2 + i * 0.12, vol: 0.07 })); break;
      case 'rfFlip': this.tone(1100 + Math.random() * 400, 0.12, { type: 'triangle', vol: 0.12 }); this.noise(0.05, { f: 4000, q: 3, vol: 0.08 }); break;
      case 'rfBanner': [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.7, { type: 'triangle', at: i * 0.07, vol: 0.14 })); this.tone(98, 1.2, { type: 'sawtooth', lp: 350, vol: 0.2 }); break;
      case 'rfSmash': this.tone(70, 0.9, { type: 'sine', to: 25, vol: 0.8 }); this.noise(0.8, { f: 3500, to: 80, vol: 0.5 }); [880, 1320, 1760].forEach((f, i) => this.tone(f, 0.6, { type: 'square', at: i * 0.05, to: f * 0.5, vol: 0.08 })); break;
      case 'respawn': this.tone(300, 0.3, { type: 'triangle', to: 800, vol: 0.15 }); break;
      case 'go': this.tone(440, 0.12, { type: 'square', vol: 0.18 }); this.tone(880, 0.3, { type: 'square', at: 0.12, vol: 0.18 }); break;
      case 'liya_punch': this.noise(0.06, { f: 1800, to: 700, vol: 0.14 }); this.tone(180, 0.07, { type: 'square', to: 100, vol: 0.12 }); break;
      case 'liya_punchHeavy': this.noise(0.1, { f: 1200, to: 400, vol: 0.2 }); this.tone(120, 0.14, { type: 'square', to: 60, vol: 0.2 }); break;
      case 'liya_pocket': this.tone(520, 0.08, { type: 'triangle', vol: 0.12 }); this.tone(780, 0.1, { type: 'triangle', at: 0.08, vol: 0.12 }); break;
      case 'liya_car': this.tone(300, 0.4, { type: 'square', to: 900, vol: 0.12 }); this.tone(90, 0.5, { type: 'sawtooth', to: 140, lp: 500, vol: 0.12, at: 0.05 }); break;
      case 'liya_carHit': this.tone(200, 0.1, { type: 'square', to: 80, vol: 0.16 }); this.noise(0.08, { f: 2400, vol: 0.12 }); break;
      case 'liya_uppercut': this.tone(200, 0.2, { type: 'sawtooth', to: 700, vol: 0.16, lp: 1800 }); this.noise(0.1, { f: 1500, to: 600, vol: 0.14 }); break;
      case 'liya_special': this.tone(440, 0.1, { type: 'square', vol: 0.12 }); this.tone(660, 0.1, { type: 'square', at: 0.08, vol: 0.12 }); this.tone(880, 0.18, { type: 'square', at: 0.16, vol: 0.12 }); break;
      case 'liya_throw': this.tone(160, 0.25, { type: 'sawtooth', to: 500, lp: 1200, vol: 0.16 }); break;
      case 'liya_draw': this.noise(0.12, { f: 3000, to: 1500, vol: 0.1 }); this.tone(1200, 0.06, { type: 'square', vol: 0.06 }); break;
      case 'liya_shoot': this.noise(0.18, { f: 2600, to: 900, vol: 0.2 }); this.tone(220, 0.16, { type: 'square', to: 60, vol: 0.16 }); break;
      case 'liya_hook': this.tone(1400, 0.05, { type: 'square', vol: 0.12 }); this.tone(700, 0.12, { type: 'triangle', to: 300, vol: 0.12, at: 0.04 }); break;
      case 'liya_hook2': this.noise(0.16, { f: 1000, to: 200, vol: 0.28 }); this.tone(90, 0.25, { type: 'square', to: 40, vol: 0.28 }); break;
      case 'liya_crash': this.noise(0.5, { f: 600, to: 80, vol: 0.34 }); this.tone(60, 0.5, { type: 'sawtooth', to: 30, lp: 300, vol: 0.3 }); break;
      case 'liya_sword': this.noise(0.2, { f: 5000, to: 2500, vol: 0.1 }); this.tone(2200, 0.2, { type: 'triangle', to: 3200, vol: 0.06 }); break;
      case 'liya_slash': this.noise(0.12, { f: 4200, to: 1200, vol: 0.18 }); this.tone(900, 0.1, { type: 'sawtooth', to: 200, lp: 2400, vol: 0.12 }); break;
      case 'liya_xform': this.tone(70, 1.4, { type: 'sawtooth', to: 40, lp: 400, vol: 0.28 }); this.noise(1.2, { f: 400, to: 90, vol: 0.2 }); break;
      case 'liya_xformBack': this.tone(50, 1.0, { type: 'sawtooth', to: 220, lp: 500, vol: 0.22 }); break;
      case 'liya_xfPhase': this.tone(110, 0.3, { type: 'square', to: 55, vol: 0.2 }); this.noise(0.2, { f: 700, to: 150, vol: 0.16 }); break;
      case 'liya_tpunch': this.noise(0.12, { f: 700, to: 200, vol: 0.26 }); this.tone(70, 0.18, { type: 'square', to: 40, vol: 0.26 }); break;
      case 'liya_slam': this.noise(0.4, { f: 500, to: 60, vol: 0.4 }); this.tone(50, 0.4, { type: 'sawtooth', to: 28, lp: 250, vol: 0.34 }); break;
      case 'liya_grab': this.tone(120, 0.2, { type: 'sawtooth', to: 90, lp: 500, vol: 0.2 }); break;
      case 'liya_bite': this.noise(0.18, { f: 900, to: 200, vol: 0.34 }); this.tone(60, 0.3, { type: 'square', to: 30, vol: 0.32 }); this.tone(1500, 0.08, { type: 'square', to: 300, vol: 0.12 }); break;
      case 'liya_gulp': this.tone(120, 0.2, { type: 'sine', to: 70, vol: 0.22 }); break;
      case 'liya_roar': this.tone(80, 1.6, { type: 'sawtooth', to: 45, lp: 600, vol: 0.36 }); this.noise(1.6, { f: 500, to: 120, vol: 0.3 }); break;
      case 'liya_sakura': [660, 784, 988, 1175, 1319].forEach((fq, i) => this.tone(fq, 0.5, { type: 'sine', at: i * 0.18, vol: 0.09 })); break;
      case 'liya_petals': [1319, 1568, 1976, 2349].forEach((fq, i) => this.tone(fq, 0.4, { type: 'sine', at: i * 0.06, vol: 0.07 })); break;
      case 'tick': this.tone(660, 0.05, { type: 'square', vol: 0.08 }); break;
      case 'select': this.tone(520, 0.08, { type: 'square', vol: 0.12 }); this.tone(780, 0.1, { type: 'square', at: 0.06, vol: 0.12 }); break;
      case 'victory': [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', at: i * 0.12, vol: 0.2 })); this.tone(98, 1.4, { type: 'sawtooth', lp: 300, vol: 0.2 }); break;
      case 'gameover': [330, 294, 247, 196].forEach((f, i) => this.tone(f, 0.6, { type: 'sawtooth', at: i * 0.25, vol: 0.18, lp: 700 })); break;
    }
  }
  /** Taiga's psychotic laugh: descending "ha ha ha" with vibrato, scheduled sequence. */
  laugh(dur = 4.4) {
    if (!this.ctx || this.muted) return; const n = Math.floor(dur / 0.27);
    for (let i = 0; i < n; i++) {
      const base = 210 + (i % 3) * 22 - i * 1.6, at = i * 0.27;
      this.tone(base * 1.05, 0.2, { type: 'sawtooth', to: base * 0.7, vol: 0.2, at, lp: 1500, atk: 0.02 }); this.noise(0.18, { f: 1100, q: 1.2, vol: 0.1, at });
      this.tone(base * 0.5, 0.2, { type: 'square', to: base * 0.35, vol: 0.06, at });
    }
  }
  /** Dark ambient music (drone + sparse chords). mood: menu | battle | silent. */
  music(mood) {
    this.mood = mood; clearInterval(this.musicTimer); this.musicTimer = null; if (mood === 'silent' || !this.ctx) return;
    const notes = mood === 'battle' ? [55, 55, 65.4, 49, 55, 73.4, 65.4, 49] : [55, 65.4, 49, 55], step = mood === 'battle' ? 0.45 : 1.6; let i = 0;
    const tick = () => {
      if (this.muted || !this.ctx) return; const f = notes[i % notes.length]; i++;
      this.tone(f, step * 1.6, { type: 'sawtooth', vol: mood === 'battle' ? 0.07 : 0.05, lp: 320, atk: 0.1 });
      if (mood === 'battle') { if (i % 2 === 0) this.tone(f * 4, 0.12, { type: 'square', vol: 0.025, lp: 1200 }); if (i % 4 === 0) this.noise(0.08, { f: 6000, type: 'highpass', vol: 0.03 }); }
      else if (i % 2 === 0) { this.tone(f * 8, 1.4, { type: 'sine', vol: 0.03 }); this.tone(f * 9.5, 1.4, { type: 'sine', vol: 0.02, at: 0.2 }); }
    };
    tick(); this.musicTimer = setInterval(tick, step * 1000);
  }
  destroy() {
    clearInterval(this.musicTimer); this.musicTimer = null;
    for (const n of this.nodes) { try { n.stop(); } catch (e) { } } this.nodes.clear();
    if (this.ctx) { try { this.ctx.close(); } catch (e) { } this.ctx = null; }
  }
}
