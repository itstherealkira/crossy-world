/*
 * Zain: Hueco Mundo
 * ------------------------------------------------------------
 * A free-roaming top-down survival map for Crossy Worlds.
 * Opened from the Zain card in the character grid, which fires
 * `window.dispatchEvent(new CustomEvent("zain:open"))` (or visit /minigames#zain).
 *
 * - Zain has a "black dimension" look: a black void coat with violet glowing trim,
 *   a cracked black half-mask, a glowing violet eye, void shards orbiting him and a black blade.
 * - Basic attack: Zwarte Snede, an automatic black slash at the nearest hollow.
 * - 2 skills that fit Hueco Mundo:
 *     Q  Zwarte Cero     – charges a black cero and fires a long piercing beam.
 *     E  Dimensiescheur  – tears open a small black dimension: hollows are pulled in,
 *                          ground down and blasted away when it collapses.
 * - Every monster comes out of a Garganta (a black tear in the air) with an opening animation,
 *   sound (crackle, tearing, rumble, boom) and effects (shards, glow, screen shake).
 * - After every kill the hollows get stronger (HP, damage, speed) and more of them come out of
 *   each Garganta, and Gargantas open faster.
 * - The normal world is a moonlit ruined road swallowed by white Hueco Mundo sand. Distance counts in
 *   metres. At 120 m (and every 120 m after that) a huge Garganta opens: walk through it to travel to
 *   Hueco Mundo, an open terrain. Defeat the required number of hollows there and a return Garganta
 *   opens that takes Zain back to the normal world (fully healed, with more max HP).
 */
(() => {
  "use strict";

  // ---------- Card art (used by the character grid) ----------
  window.ZAIN_CARD_SVG = `
    <defs>
      <radialGradient id="zainAura" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#9b5cff" stop-opacity=".55"/>
        <stop offset="1" stop-color="#9b5cff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="76" cy="74" r="62" fill="url(#zainAura)"/>
    <ellipse cx="76" cy="126" rx="40" ry="8" fill="#000" opacity=".3"/>
    <path d="M112 30 L58 112" stroke="#07060b" stroke-width="7" stroke-linecap="round"/>
    <path d="M112 30 L58 112" stroke="#b78cff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
    <rect x="96" y="44" width="16" height="5" rx="2" transform="rotate(-57 104 46)" fill="#3b2a55"/>
    <path d="M48 80 Q76 70 104 80 L116 124 L104 118 L96 126 L86 118 L76 127 L66 118 L56 126 L48 118 L36 124 Z" fill="#0c0a12"/>
    <path d="M48 80 Q76 70 104 80 L116 124 L104 118 L96 126 L86 118 L76 127 L66 118 L56 126 L48 118 L36 124 Z" fill="none" stroke="#9b5cff" stroke-width="2"/>
    <path d="M64 77 L76 100 L88 77 Z" fill="#2a2338"/>
    <path d="M76 84 L76 120" stroke="#9b5cff" stroke-width="1.4" opacity=".7"/>
    <circle cx="76" cy="54" r="25" fill="#e9cdb8"/>
    <path d="M50 54 Q46 22 78 22 Q108 24 103 54 L98 40 L92 46 L88 34 L80 42 L74 30 L68 42 L60 34 L58 46 Z" fill="#0b0a10"/>
    <path d="M74 30 L76 22 M88 34 L92 26 M60 34 L56 27" stroke="#a979ff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M76 36 Q99 36 101 54 Q100 72 80 78 Z" fill="#111018"/>
    <path d="M84 44 L90 52 L86 60 M94 58 L88 66" stroke="#b78cff" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="89" cy="55" rx="5" ry="3.4" fill="#d2b3ff"/>
    <ellipse cx="89" cy="55" rx="9" ry="6" fill="#a76bff" opacity=".35"/>
    <path d="M60 54 Q65 51 70 54" stroke="#241a2e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="65" cy="56" r="2.3" fill="#3a2950"/>
    <path d="M68 68 Q73 70 77 68" stroke="#a86f5f" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M24 60 l6 -9 l6 9 l-6 9 Z" fill="#0b0a10" stroke="#9b5cff" stroke-width="1.5"/>
    <path d="M122 96 l5 -7 l5 7 l-5 7 Z" fill="#0b0a10" stroke="#9b5cff" stroke-width="1.5"/>
    <path d="M30 104 l4 -5 l4 5 l-4 5 Z" fill="#0b0a10" stroke="#9b5cff" stroke-width="1.2"/>
  `;

  // ---------- Helpers ----------
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash2 = (x, y, s) => (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(s | 0, 83492791)) >>> 0;
  function segDist2(px, py, ax, ay, dx, dy, len) {
    // distance² from point p to the segment that starts at a, direction (dx,dy) (unit), length len
    const t = clamp((px - ax) * dx + (py - ay) * dy, 0, len);
    return dist2(px, py, ax + dx * t, ay + dy * t);
  }

  // ---------- Tuning ----------
  const PX_PER_M = 30;
  const PORTAL_EVERY = 120; // metres
  const NORMAL_HALF_W = 760; // normal world: x in [-760, 760]
  const HM_SIZE = 3600; // Hueco Mundo: 0..3600 both ways
  const CHUNK = 520;
  const DOME = { x: HM_SIZE / 2, y: 420, r: 250 };
  const BEST_KEY = "zain-hueco-best";
  const MUTE_KEY = "zain-hueco-muted";

  const TYPES = {
    crawler: { name: "Kruiper", r: 13, hp: 24, dmg: 8, speed: 125 },
    mask: { name: "Maskerhollow", r: 18, hp: 42, dmg: 12, speed: 88 },
    spitter: { name: "Spuwer", r: 17, hp: 36, dmg: 9, speed: 72, ranged: true },
    brute: { name: "Reus", r: 30, hp: 140, dmg: 22, speed: 56 },
  };

  // ---------- Audio (Web Audio, all synthesised) ----------
  class Sfx {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem(MUTE_KEY) === "1";
      this.amb = null;
    }
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 2;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    }
    setMuted(m) {
      this.muted = m;
      localStorage.setItem(MUTE_KEY, m ? "1" : "0");
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
    tone(freq, dur, o = {}) {
      const c = this.ensure();
      if (!c) return;
      const t = c.currentTime + (o.delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + dur);
      const vol = o.vol ?? 0.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let node = osc;
      if (o.lp) {
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = o.lp;
        osc.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
    noise(dur, o = {}) {
      const c = this.ensure();
      if (!c) return;
      const t = c.currentTime + (o.delay || 0);
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = o.type || "bandpass";
      f.Q.value = o.q ?? 1;
      f.frequency.setValueAtTime(o.f0 || 1000, t);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
      const g = c.createGain();
      const vol = o.vol ?? 0.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(t, Math.random() * 1.5);
      src.stop(t + dur + 0.05);
    }
    // The Garganta: crackling, a tearing sweep, a deep rumble, an eerie whine and a boom when it opens
    garganta(big = false) {
      if (!this.ensure()) return;
      const s = big ? 1.7 : 1;
      const v = big ? 1 : 0.6;
      for (let i = 0; i < 7; i++) this.noise(0.05, { vol: 0.22 * v, type: "highpass", f0: 2600, delay: i * 0.065 + Math.random() * 0.03 });
      this.noise(0.75 * s, { vol: 0.42 * v, type: "bandpass", f0: 260, f1: 3200, q: 2.4, delay: 0.32, attack: 0.08 });
      this.tone(50, 1.9 * s, { type: "sine", vol: 0.55 * v, to: 26, delay: 0.25, attack: 0.15 });
      this.tone(100, 1.3 * s, { type: "sawtooth", vol: 0.07 * v, to: 38, delay: 0.3, lp: 380 });
      this.tone(880, 1.5 * s, { type: "triangle", vol: 0.05 * v, to: 600, delay: 0.55, attack: 0.3 });
      this.tone(1320, 1.2 * s, { type: "sine", vol: 0.025 * v, to: 990, delay: 0.6, attack: 0.3 });
      this.noise(0.6 * s, { vol: 0.5 * v, type: "lowpass", f0: 500, f1: 70, delay: 0.58 });
    }
    emerge() {
      this.noise(0.25, { vol: 0.14, type: "lowpass", f0: 900, f1: 200 });
      this.tone(160, 0.3, { type: "square", vol: 0.04, to: 70, lp: 600 });
    }
    slash() {
      this.noise(0.14, { vol: 0.18, type: "bandpass", f0: 4200, f1: 900, q: 1.4 });
    }
    ceroCharge() {
      this.tone(120, 0.5, { type: "sawtooth", vol: 0.08, to: 720, lp: 1400, attack: 0.1 });
      this.noise(0.45, { vol: 0.12, type: "bandpass", f0: 300, f1: 2400, q: 3, attack: 0.2 });
    }
    ceroFire() {
      this.tone(70, 0.9, { type: "sawtooth", vol: 0.2, to: 30, lp: 700 });
      this.noise(0.7, { vol: 0.42, type: "lowpass", f0: 2600, f1: 140 });
      this.tone(520, 0.5, { type: "square", vol: 0.04, to: 120, lp: 1600 });
    }
    rift() {
      this.tone(220, 1.6, { type: "sine", vol: 0.16, to: 55, attack: 0.05 });
      this.noise(1.4, { vol: 0.2, type: "bandpass", f0: 1800, f1: 160, q: 4, attack: 0.2 });
    }
    riftBurst() {
      this.noise(0.55, { vol: 0.45, type: "lowpass", f0: 1400, f1: 80 });
      this.tone(60, 0.6, { type: "sine", vol: 0.35, to: 28 });
    }
    hit() {
      this.tone(240, 0.08, { type: "square", vol: 0.035, to: 120, lp: 1600 });
    }
    kill() {
      this.noise(0.3, { vol: 0.18, type: "highpass", f0: 1800 });
      this.tone(300, 0.35, { type: "triangle", vol: 0.07, to: 80 });
    }
    hurt() {
      this.tone(150, 0.22, { type: "sawtooth", vol: 0.12, to: 60, lp: 900 });
    }
    pickup() {
      this.tone(660, 0.12, { type: "sine", vol: 0.08 });
      this.tone(990, 0.16, { type: "sine", vol: 0.06, delay: 0.06 });
    }
    spit() {
      this.tone(420, 0.18, { type: "square", vol: 0.03, to: 180, lp: 1200 });
    }
    travel() {
      this.garganta(true);
      this.noise(1.6, { vol: 0.3, type: "bandpass", f0: 120, f1: 3000, q: 1.2, delay: 0.2, attack: 0.5 });
    }
    clear() {
      [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, { type: "triangle", vol: 0.08, delay: i * 0.1 }));
    }
    ambient(world) {
      const c = this.ensure();
      if (!c) return;
      this.stopAmbient();
      const out = c.createGain();
      out.gain.value = 0.0001;
      out.gain.exponentialRampToValueAtTime(world === "hueco" ? 0.5 : 0.38, c.currentTime + 2);
      out.connect(this.master);
      const nodes = [];
      // desert wind
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 420;
      f.Q.value = 0.8;
      const lfo = c.createOscillator();
      const lfoG = c.createGain();
      lfo.frequency.value = 0.11;
      lfoG.gain.value = 260;
      lfo.connect(lfoG);
      lfoG.connect(f.frequency);
      const wg = c.createGain();
      wg.gain.value = 0.16;
      src.connect(f);
      f.connect(wg);
      wg.connect(out);
      src.start();
      lfo.start();
      nodes.push(src, lfo);
      // void drone
      const notes = world === "hueco" ? [41.2, 61.7, 82.4] : [55, 82.4];
      for (const n of notes) {
        const o = c.createOscillator();
        o.type = "sine";
        o.frequency.value = n;
        o.detune.value = rand(-8, 8);
        const g = c.createGain();
        g.gain.value = 0.07;
        o.connect(g);
        g.connect(out);
        o.start();
        nodes.push(o);
      }
      this.amb = { out, nodes };
    }
    stopAmbient() {
      if (!this.amb || !this.ctx) return;
      const { out, nodes } = this.amb;
      const t = this.ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0.0001, t, 0.3);
      nodes.forEach((n) => {
        try {
          n.stop(t + 1.2);
        } catch (_) {}
      });
      this.amb = null;
    }
  }
  const sfx = new Sfx();

  // ---------- Game ----------
  class ZainGame {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector("canvas");
      this.ctx = this.canvas.getContext("2d");
      this.keys = new Set();
      this.mouse = { x: 0, y: 0, active: false, last: -10 };
      this.joy = null;
      this.mode = "intro";
      this.best = this.loadBest();
      this.chunks = new Map();
      this.dust = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), s: rand(0.6, 2), v: rand(8, 26) }));
      this.bindInput();
      this.resize();
      this.reset();
      this.updateMute();
      this.showBest();
      this.lastT = performance.now();
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }

    loadBest() {
      try {
        return JSON.parse(localStorage.getItem(BEST_KEY)) || { dist: 0, kills: 0, trips: 0 };
      } catch (_) {
        return { dist: 0, kills: 0, trips: 0 };
      }
    }
    saveBest() {
      const b = this.best;
      b.dist = Math.max(b.dist, Math.floor(this.distance));
      b.kills = Math.max(b.kills, this.kills);
      b.trips = Math.max(b.trips, this.trips);
      localStorage.setItem(BEST_KEY, JSON.stringify(b));
    }
    showBest() {
      const b = this.best;
      const el = this.root.querySelector("[data-best]");
      if (el) el.textContent = b.dist ? `Record: ${b.dist} m · ${b.kills} hollows verslagen · ${b.trips}× in Hueco Mundo geweest` : "";
    }

    reset() {
      this.world = "normal";
      this.chunks.clear();
      this.player = { x: 0, y: 0, r: 15, hp: 120, maxHp: 120, face: { x: 0, y: -1 }, flip: 1, inv: 0, speed: 235, moving: false, slashT: 0.4 };
      this.startY = 0;
      this.minY = 0;
      this.distance = 0;
      this.enemies = [];
      this.shots = [];
      this.fx = [];
      this.gargs = [];
      this.orbs = [];
      this.beams = [];
      this.rifts = [];
      this.cero = null;
      this.kills = 0;
      this.hmKills = 0;
      this.hmGoal = 0;
      this.trips = 0;
      this.nextPortalAt = PORTAL_EVERY;
      this.portal = null;
      this.normalPos = null;
      this.spawnT = 1.6;
      this.cd = { q: 0, e: 0 };
      this.cdMax = { q: 6, e: 11 };
      this.time = 0;
      this.shake = 0;
      this.flash = 0;
      this.transition = null;
      this.cam = { x: 0, y: -120 };
      this.hudT = 0;
      this.ui(true);
    }

    start() {
      this.reset();
      sfx.ensure();
      sfx.ambient("normal");
      this.setMode("playing");
      this.toast("De Schemerwoestijn", "Hollows breken door Gargantas heen. Bij 120 m opent de weg naar Hueco Mundo.");
    }

    setMode(m) {
      this.mode = m;
      this.root.dataset.mode = m;
      if (m === "paused") this.keys.clear();
      if (m === "over" || m === "intro") sfx.stopAmbient();
    }

    // ----- Difficulty: grows after every single kill -----
    power() {
      return 1 + this.kills * 0.07;
    }
    groupSize() {
      return Math.min(1 + Math.floor(this.kills / 3), 9) + (this.world === "hueco" ? 1 : 0);
    }
    spawnInterval() {
      const base = Math.max(2.1, 6 - this.kills * 0.12);
      return this.world === "hueco" ? base * 0.75 : base;
    }
    dmgMul() {
      return 1 + this.kills * 0.025;
    }

    // ----- Input -----
    bindInput() {
      this.onKey = (e) => {
        if (!this.root.isConnected) return;
        e.stopImmediatePropagation();
        const k = (e.key || "").toLowerCase();
        if (e.type === "keydown") {
          if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
          if (k === "escape" || k === "p") {
            if (this.mode === "playing") this.setMode("paused");
            else if (this.mode === "paused") this.setMode("playing");
            return;
          }
          if ((k === "enter" || k === " ") && (this.mode === "intro" || this.mode === "over")) {
            this.start();
            return;
          }
          if (k === "m") this.toggleMute();
          if (k === "q" || k === "j") this.cast("q");
          if (k === "e" || k === "k") this.cast("e");
          this.keys.add(k);
        } else this.keys.delete(k);
      };
      window.addEventListener("keydown", this.onKey, true);
      window.addEventListener("keyup", this.onKey, true);
      this.onResize = () => this.resize();
      window.addEventListener("resize", this.onResize);
      this.onBlur = () => {
        this.keys.clear();
        if (this.mode === "playing") this.setMode("paused");
      };
      window.addEventListener("blur", this.onBlur);

      const c = this.canvas;
      c.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse") {
          this.mouse.x = e.offsetX;
          this.mouse.y = e.offsetY;
          this.mouse.active = true;
          this.mouse.last = this.time;
        } else if (this.joy && e.pointerId === this.joy.id) {
          this.joy.dx = e.offsetX - this.joy.x;
          this.joy.dy = e.offsetY - this.joy.y;
        }
      });
      c.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" && !this.joy) {
          c.setPointerCapture(e.pointerId);
          this.joy = { id: e.pointerId, x: e.offsetX, y: e.offsetY, dx: 0, dy: 0 };
        } else if (e.pointerType === "mouse" && this.mode === "playing") {
          this.mouse.x = e.offsetX;
          this.mouse.y = e.offsetY;
          this.mouse.active = true;
          this.mouse.last = this.time;
          this.cast(e.button === 2 ? "e" : "q");
        }
      });
      const endJoy = (e) => {
        if (this.joy && e.pointerId === this.joy.id) this.joy = null;
      };
      c.addEventListener("pointerup", endJoy);
      c.addEventListener("pointercancel", endJoy);
      c.addEventListener("contextmenu", (e) => e.preventDefault());

      const q = (s) => this.root.querySelector(s);
      q("[data-skill=q]").addEventListener("click", () => this.cast("q"));
      q("[data-skill=e]").addEventListener("click", () => this.cast("e"));
      q("[data-act=start]").addEventListener("click", () => this.start());
      q("[data-act=retry]").addEventListener("click", () => this.start());
      q("[data-act=resume]").addEventListener("click", () => this.setMode("playing"));
      q("[data-act=pause]").addEventListener("click", () => {
        if (this.mode === "playing") this.setMode("paused");
        else if (this.mode === "paused") this.setMode("playing");
      });
      q("[data-act=mute]").addEventListener("click", () => this.toggleMute());
      this.root.querySelectorAll("[data-act=close]").forEach((b) => b.addEventListener("click", () => closeZain()));
    }

    toggleMute() {
      sfx.ensure();
      sfx.setMuted(!sfx.muted);
      this.updateMute();
    }
    updateMute() {
      const b = this.root.querySelector("[data-act=mute]");
      if (b) {
        b.textContent = sfx.muted ? "🔇" : "🔊";
        b.setAttribute("aria-label", sfx.muted ? "Geluid aan" : "Geluid uit");
      }
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      sfx.stopAmbient();
      window.removeEventListener("keydown", this.onKey, true);
      window.removeEventListener("keyup", this.onKey, true);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("blur", this.onBlur);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = this.root.clientWidth || window.innerWidth;
      this.h = this.root.clientHeight || window.innerHeight;
      this.dpr = dpr;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.zoom = clamp(Math.min(this.w, this.h) / 720, 0.68, 1.15);
      const g = this.ctx.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.25, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(4,2,10,.78)");
      this.vignette = g;
    }

    toWorld(sx, sy) {
      return { x: (sx - this.w / 2) / this.zoom + this.cam.x, y: (sy - this.h / 2) / this.zoom + this.cam.y };
    }

    // ----- Aim: mouse if recently used, otherwise nearest hollow, otherwise facing -----
    aim() {
      const p = this.player;
      if (this.mouse.active && this.time - this.mouse.last < 2.5) {
        const m = this.toWorld(this.mouse.x, this.mouse.y);
        const dx = m.x - p.x;
        const dy = m.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) return { x: dx / d, y: dy / d, tx: m.x, ty: m.y };
      }
      const n = this.nearest(p.x, p.y, 900);
      if (n) {
        const dx = n.x - p.x;
        const dy = n.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        return { x: dx / d, y: dy / d, tx: n.x, ty: n.y };
      }
      return { x: p.face.x, y: p.face.y, tx: p.x + p.face.x * 200, ty: p.y + p.face.y * 200 };
    }
    nearest(x, y, maxD) {
      let best = null;
      let bd = maxD * maxD;
      for (const e of this.enemies) {
        if (e.spawn > 0 || e.dead) continue;
        const d = dist2(x, y, e.x, e.y);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      return best;
    }

    cast(k) {
      if (this.mode !== "playing" || this.transition) return;
      if (this.cd[k] > 0) return;
      const p = this.player;
      const a = this.aim();
      if (k === "q") {
        if (this.cero) return;
        this.cero = { t: 0, charge: 0.42, dir: { x: a.x, y: a.y } };
        this.cd.q = this.cdMax.q;
        sfx.ceroCharge();
      } else {
        const d = Math.min(Math.hypot(a.tx - p.x, a.ty - p.y), 260);
        const rx = p.x + a.x * Math.max(d, 120);
        const ry = p.y + a.y * Math.max(d, 120);
        this.rifts.push({ x: rx, y: ry, r: 150, t: 0, dur: 2.4, tick: 0 });
        this.cd.e = this.cdMax.e;
        this.shake = Math.max(this.shake, 5);
        sfx.rift();
        for (let i = 0; i < 26; i++) {
          const an = rand(0, TAU);
          this.fx.push({ k: "shard", x: rx, y: ry, vx: Math.cos(an) * rand(80, 260), vy: Math.sin(an) * rand(80, 260), life: rand(0.4, 0.8), max: 0.8, s: rand(3, 7), c: "#0a0710", rim: "#b37cff", rot: rand(0, TAU) });
        }
      }
    }

    // ----- Gargantas -----
    openGarganta(x, y, kind, count, silent) {
      const big = kind !== "spawn";
      const size = big ? 2.1 : rand(0.9, 1.15);
      const N = 16;
      const jag = [];
      for (let i = 0; i <= N; i++) jag.push([rand(0.55, 1), rand(0.55, 1)]);
      const g = { x, y, kind, size, t: 0, h: 120 * size, wMax: 48 * size, w: 0, jag, count: count || 0, spawned: 0, emitT: 0, closing: -1, eyes: Array.from({ length: big ? 6 : 3 }, () => [rand(-0.35, 0.35), rand(0.2, 0.85), rand(0, TAU)]) };
      this.gargs.push(g);
      if (!silent) sfx.garganta(big);
      this.shake = Math.max(this.shake, big ? 10 : 4);
      return g;
    }

    spawnSpot() {
      const p = this.player;
      for (let tries = 0; tries < 12; tries++) {
        let an;
        if (this.world === "normal") an = rand(-Math.PI * 0.95, -Math.PI * 0.05) + (Math.random() < 0.3 ? Math.PI : 0); // mostly ahead
        else an = rand(0, TAU);
        const d = rand(260, 430);
        let x = p.x + Math.cos(an) * d;
        let y = p.y + Math.sin(an) * d;
        if (this.world === "normal") x = clamp(x, -NORMAL_HALF_W + 60, NORMAL_HALF_W - 60);
        else {
          x = clamp(x, 80, HM_SIZE - 80);
          y = clamp(y, 160, HM_SIZE - 80);
          if (dist2(x, y, DOME.x, DOME.y) < (DOME.r + 60) ** 2) continue;
        }
        if (dist2(x, y, p.x, p.y) < 200 * 200) continue;
        return { x, y };
      }
      return { x: p.x + rand(-200, 200), y: p.y - 300 };
    }

    pickType() {
      const k = this.kills;
      const pool = [["crawler", 4], ["mask", 4]];
      if (k >= 6) pool.push(["spitter", 2 + Math.min(k / 10, 3)]);
      if (k >= 12) pool.push(["brute", 1 + Math.min(k / 20, 2)]);
      let sum = 0;
      for (const [, w] of pool) sum += w;
      let r = Math.random() * sum;
      for (const [t, w] of pool) if ((r -= w) <= 0) return t;
      return "mask";
    }

    emitHollow(g) {
      const type = this.pickType();
      const T = TYPES[type];
      const pw = this.power();
      const e = {
        type,
        x: g.x,
        y: g.y,
        fromX: g.x,
        fromY: g.y - g.h * 0.55,
        toX: g.x + rand(-50, 50),
        toY: g.y + rand(14, 46),
        r: T.r,
        hp: T.hp * pw,
        maxHp: T.hp * pw,
        dmg: T.dmg * (1 + (pw - 1) * 0.55),
        speed: T.speed * Math.min(1.65, 1 + (pw - 1) * 0.22),
        vx: 0,
        vy: 0,
        spawn: 0.55,
        spawnMax: 0.55,
        hitCd: 0,
        fireT: rand(1.2, 2.4),
        flash: 0,
        seed: rand(0, 100),
        dead: false,
      };
      this.enemies.push(e);
      sfx.emerge();
      for (let i = 0; i < 10; i++) {
        this.fx.push({ k: "shard", x: e.fromX, y: e.fromY, vx: rand(-120, 120), vy: rand(-140, 40), life: rand(0.3, 0.7), max: 0.7, s: rand(2, 5), c: "#06040a", rim: "#d14b6a", rot: rand(0, TAU) });
      }
    }

    updateGargs(dt) {
      for (const g of this.gargs) {
        g.t += dt;
        const openAt = 0.55;
        const fullAt = 1.0;
        if (g.closing >= 0) {
          g.closing += dt;
          g.w = g.wMax * Math.max(0, 1 - g.closing / 0.5);
          if (g.closing >= 0.5) g.dead = true;
          continue;
        }
        if (g.t < openAt) g.w = 0;
        else g.w = g.wMax * easeOut(clamp((g.t - openAt) / (fullAt - openAt), 0, 1)) * (g.kind === "spawn" ? 1 : 1 + Math.sin(this.time * 3) * 0.04);
        if (g.t >= openAt && g.t - dt < openAt) {
          // the moment it rips open: shards + dust
          for (let i = 0; i < (g.kind === "spawn" ? 22 : 50); i++) {
            const an = rand(0, TAU);
            const sp = rand(60, 260) * (g.kind === "spawn" ? 1 : 1.5);
            this.fx.push({ k: "shard", x: g.x, y: g.y - g.h * rand(0.2, 0.8), vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 40, life: rand(0.5, 1), max: 1, s: rand(2, 6), c: "#07050c", rim: "#a36bff", rot: rand(0, TAU) });
          }
          this.fx.push({ k: "ring", x: g.x, y: g.y, r: 10, vr: 260 * g.size, life: 0.5, max: 0.5, c: "#b98cff" });
          this.flash = Math.max(this.flash, g.kind === "spawn" ? 0.15 : 0.35);
        }
        if (g.kind === "spawn" && g.t >= fullAt) {
          if (g.spawned < g.count) {
            g.emitT -= dt;
            if (g.emitT <= 0) {
              this.emitHollow(g);
              g.spawned++;
              g.emitT = 0.32;
            }
          } else if (g.emitT <= -0.35) g.closing = 0;
          else g.emitT -= dt;
        }
      }
      this.gargs = this.gargs.filter((g) => !g.dead);
    }

    // ----- Main update -----
    update(dt) {
      this.time += dt;
      for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
      this.shake = Math.max(0, this.shake - dt * 28);
      this.flash = Math.max(0, this.flash - dt * 1.6);

      if (this.transition) {
        this.updateTransition(dt);
        this.updateFx(dt);
        return;
      }

      const p = this.player;
      // movement
      let mx = 0;
      let my = 0;
      const K = this.keys;
      if (K.has("a") || K.has("arrowleft")) mx -= 1;
      if (K.has("d") || K.has("arrowright")) mx += 1;
      if (K.has("w") || K.has("arrowup")) my -= 1;
      if (K.has("s") || K.has("arrowdown")) my += 1;
      if (this.joy) {
        const jl = Math.hypot(this.joy.dx, this.joy.dy);
        if (jl > 8) {
          mx = this.joy.dx / Math.max(jl, 50);
          my = this.joy.dy / Math.max(jl, 50);
        }
      }
      const ml = Math.hypot(mx, my);
      p.moving = ml > 0.05;
      if (p.moving) {
        const n = Math.max(ml, 1);
        mx /= n;
        my /= n;
        const sp = p.speed * (this.cero ? 0.35 : 1);
        p.x += mx * sp * dt;
        p.y += my * sp * dt;
        p.face.x = mx / (Math.hypot(mx, my) || 1);
        p.face.y = my / (Math.hypot(mx, my) || 1);
        if (Math.abs(mx) > 0.1) p.flip = mx < 0 ? -1 : 1;
      }
      this.clampToWorld(p, p.r);
      p.inv = Math.max(0, p.inv - dt);

      // distance (normal world only)
      if (this.world === "normal") {
        this.minY = Math.min(this.minY, p.y);
        p.y = Math.min(p.y, this.minY + 520); // can't run back forever
        this.distance = (this.startY - this.minY) / PX_PER_M;
        if (!this.portal && this.distance >= this.nextPortalAt) {
          this.portal = this.openGarganta(clamp(p.x * 0.5, -300, 300), p.y - 380, "travel");
          this.toast("Een Garganta naar Hueco Mundo!", "Loop door de grote Garganta om naar Hueco Mundo te reizen.");
        }
      }

      // spawning: every hollow comes out of a Garganta
      const cap = Math.min(10 + Math.floor(this.kills / 2), 45);
      const canSpawn = this.world === "normal" || this.hmKills < this.hmGoal;
      if (canSpawn) {
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
          if (this.enemies.length < cap) {
            const s = this.spawnSpot();
            this.openGarganta(s.x, s.y, "spawn", this.groupSize());
          }
          this.spawnT = this.spawnInterval();
        }
      }

      // portals
      if (this.portal && this.portal.t > 1) {
        if (dist2(p.x, p.y, this.portal.x, this.portal.y + 10) < 52 * 52) this.beginTransition(this.world === "normal" ? "hueco" : "normal");
      }

      this.updateGargs(dt);
      this.updatePlayerAttacks(dt);
      this.updateEnemies(dt);
      this.updateShots(dt);
      this.updateOrbs(dt);
      this.updateFx(dt);

      // camera
      const lead = 60;
      this.cam.x = lerp(this.cam.x, p.x + p.face.x * lead * 0.4, Math.min(1, dt * 5));
      this.cam.y = lerp(this.cam.y, p.y + p.face.y * lead * 0.4 - (this.world === "normal" ? 70 : 0), Math.min(1, dt * 5));

      if (p.hp <= 0) this.gameOver();
    }

    clampToWorld(o, r) {
      if (this.world === "normal") {
        o.x = clamp(o.x, -NORMAL_HALF_W + r, NORMAL_HALF_W - r);
      } else {
        o.x = clamp(o.x, r + 10, HM_SIZE - r - 10);
        o.y = clamp(o.y, r + 10, HM_SIZE - r - 10);
        const d2 = dist2(o.x, o.y, DOME.x, DOME.y);
        const min = DOME.r + r;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 1;
          o.x = DOME.x + ((o.x - DOME.x) / d) * min;
          o.y = DOME.y + ((o.y - DOME.y) / d) * min;
        }
      }
    }

    damage(e, amt, kx = 0, ky = 0) {
      if (e.dead || e.spawn > 0) return;
      e.hp -= amt;
      e.flash = 0.12;
      e.vx += kx;
      e.vy += ky;
      if (Math.random() < 0.6) this.fx.push({ k: "text", x: e.x + rand(-6, 6), y: e.y - e.r - 8, vy: -50, life: 0.6, max: 0.6, t: Math.round(amt) + "", c: "#e6d6ff" });
      if (e.hp <= 0) this.killEnemy(e);
    }

    killEnemy(e) {
      e.dead = true;
      this.kills++;
      if (this.world === "hueco") this.hmKills++;
      sfx.kill();
      for (let i = 0; i < 16; i++) {
        const an = rand(0, TAU);
        const sp = rand(60, 240);
        this.fx.push({ k: "shard", x: e.x, y: e.y - e.r * 0.6, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rand(0.4, 0.9), max: 0.9, s: rand(2, 6), c: i % 3 ? "#0b0910" : "#efe9dc", rim: "#7c55c7", rot: rand(0, TAU) });
      }
      this.fx.push({ k: "ring", x: e.x, y: e.y, r: e.r, vr: 160, life: 0.35, max: 0.35, c: "#efe9dc" });
      if (Math.random() < 0.33) this.orbs.push({ x: e.x, y: e.y, t: 0, heal: 9 });
      // each kill: hollows grow stronger and the next Garganta comes a little sooner
      this.spawnT = Math.max(0.4, this.spawnT - 0.35);
      if (this.kills % 5 === 0) this.toast(`Hollows worden sterker! ×${this.power().toFixed(2)}`, `Er komen nu ${this.groupSize()} hollows per Garganta.`, true);
      if (this.world === "hueco" && this.hmKills === this.hmGoal) this.openReturn();
    }

    openReturn() {
      const p = this.player;
      let x = clamp(p.x + rand(-160, 160), 200, HM_SIZE - 200);
      let y = clamp(p.y - 300, 300, HM_SIZE - 200);
      if (dist2(x, y, DOME.x, DOME.y) < (DOME.r + 160) ** 2) y = DOME.y + DOME.r + 260;
      this.portal = this.openGarganta(x, y, "return");
      sfx.clear();
      this.toast("De terugweg is open!", "Loop door de Garganta om terug te keren naar de normale wereld.");
    }

    updatePlayerAttacks(dt) {
      const p = this.player;
      const mul = this.dmgMul();
      // basic attack: Zwarte Snede
      p.slashT -= dt;
      if (p.slashT <= 0) {
        const n = this.nearest(p.x, p.y, 112);
        if (n) {
          const a = Math.atan2(n.y - p.y, n.x - p.x);
          for (const e of this.enemies) {
            if (e.dead || e.spawn > 0) continue;
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d > 112 + e.r) continue;
            let da = Math.abs(Math.atan2(e.y - p.y, e.x - p.x) - a);
            if (da > Math.PI) da = TAU - da;
            if (da < 1.25 || d < 30) this.damage(e, 17 * mul, Math.cos(a) * 120, Math.sin(a) * 120);
          }
          this.fx.push({ k: "slash", x: p.x, y: p.y - 6, a, life: 0.22, max: 0.22, flip: Math.random() < 0.5 ? 1 : -1 });
          sfx.slash();
          p.slashT = 0.48;
          if (Math.abs(Math.cos(a)) > 0.2) p.flip = Math.cos(a) < 0 ? -1 : 1;
        } else p.slashT = 0.05;
      }

      // Q: Zwarte Cero
      if (this.cero) {
        const c = this.cero;
        c.t += dt;
        if (Math.random() < 0.8) {
          const an = rand(0, TAU);
          const ox = p.x + c.dir.x * 24;
          const oy = p.y - 8 + c.dir.y * 24;
          this.fx.push({ k: "spark", x: ox + Math.cos(an) * 46, y: oy + Math.sin(an) * 46, tx: ox, ty: oy, life: 0.25, max: 0.25, c: "#b98cff" });
        }
        if (c.t >= c.charge) {
          const ox = p.x + c.dir.x * 20;
          const oy = p.y - 8 + c.dir.y * 20;
          const len = 780;
          const w = 44;
          for (const e of this.enemies) {
            if (e.dead || e.spawn > 0) continue;
            if (segDist2(e.x, e.y, ox, oy, c.dir.x, c.dir.y, len) < (w / 2 + e.r) ** 2) this.damage(e, 75 * mul, c.dir.x * 320, c.dir.y * 320);
          }
          this.beams.push({ x: ox, y: oy, dx: c.dir.x, dy: c.dir.y, len, w, life: 0.42, max: 0.42 });
          this.shake = Math.max(this.shake, 9);
          this.flash = Math.max(this.flash, 0.2);
          sfx.ceroFire();
          this.cero = null;
        }
      }

      // E: Dimensiescheur
      for (const r of this.rifts) {
        r.t += dt;
        r.tick -= dt;
        const pullR = r.r * 1.7;
        for (const e of this.enemies) {
          if (e.dead || e.spawn > 0) continue;
          const dx = r.x - e.x;
          const dy = r.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < pullR) {
            const f = (200 * (1 - d / pullR) + 50) * dt;
            e.x += (dx / d) * Math.min(f, d);
            e.y += (dy / d) * Math.min(f, d);
          }
        }
        if (r.tick <= 0) {
          r.tick = 0.25;
          for (const e of this.enemies) if (!e.dead && e.spawn <= 0 && dist2(e.x, e.y, r.x, r.y) < r.r * r.r) this.damage(e, 6 * mul);
        }
        if (r.t >= r.dur && !r.done) {
          r.done = true;
          for (const e of this.enemies) {
            if (e.dead || e.spawn > 0) continue;
            const dx = e.x - r.x;
            const dy = e.y - r.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < r.r * 1.15) this.damage(e, 55 * mul, (dx / d) * 520, (dy / d) * 520);
          }
          this.fx.push({ k: "ring", x: r.x, y: r.y, r: 20, vr: 520, life: 0.4, max: 0.4, c: "#a36bff" });
          this.fx.push({ k: "ring", x: r.x, y: r.y, r: 10, vr: 340, life: 0.5, max: 0.5, c: "#0a0710", lw: 10 });
          this.shake = Math.max(this.shake, 10);
          this.flash = Math.max(this.flash, 0.25);
          sfx.riftBurst();
        }
      }
      this.rifts = this.rifts.filter((r) => !r.done);
      for (const b of this.beams) b.life -= dt;
      this.beams = this.beams.filter((b) => b.life > 0);
    }

    updateEnemies(dt) {
      const p = this.player;
      const es = this.enemies;
      for (const e of es) {
        if (e.dead) continue;
        e.flash = Math.max(0, e.flash - dt);
        e.hitCd = Math.max(0, e.hitCd - dt);
        if (e.spawn > 0) {
          e.spawn -= dt;
          const k = easeOut(1 - Math.max(0, e.spawn) / e.spawnMax);
          e.x = lerp(e.fromX, e.toX, k);
          e.y = lerp(e.fromY, e.toY, k) - Math.sin(k * Math.PI) * 30;
          if (e.spawn <= 0) {
            e.x = e.toX;
            e.y = e.toY;
            this.fx.push({ k: "ring", x: e.x, y: e.y, r: 6, vr: 120, life: 0.3, max: 0.3, c: "#d8d2c4" });
          }
          continue;
        }
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        let want = 1;
        if (TYPES[e.type].ranged) {
          if (d < 210) want = -0.7;
          else if (d < 300) want = 0.1;
          e.fireT -= dt;
          if (e.fireT <= 0 && d < 520) {
            e.fireT = rand(2, 2.8) / Math.min(1.6, 1 + this.kills * 0.01);
            const sp = 250;
            this.shots.push({ x: e.x, y: e.y - 12, vx: (dx / d) * sp, vy: (dy / d) * sp, life: 3, dmg: e.dmg, r: 7 });
            sfx.spit();
          }
        }
        e.x += (dx / d) * e.speed * want * dt + e.vx * dt;
        e.y += (dy / d) * e.speed * want * dt + e.vy * dt;
        const damp = Math.exp(-dt * 6);
        e.vx *= damp;
        e.vy *= damp;
        this.clampToWorld(e, e.r);
        // contact damage
        if (d < e.r + p.r && e.hitCd <= 0) {
          e.hitCd = 0.85;
          this.hurtPlayer(e.dmg, dx / d, dy / d);
        }
      }
      // separation
      for (let i = 0; i < es.length; i++) {
        const a = es[i];
        if (a.dead || a.spawn > 0) continue;
        for (let j = i + 1; j < es.length; j++) {
          const b = es[j];
          if (b.dead || b.spawn > 0) continue;
          const min = a.r + b.r;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < min * min && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const push = (min - d) * 0.5;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
          }
        }
      }
      // forget hollows that fell far behind in the normal world
      if (this.world === "normal") for (const e of es) if (e.y > p.y + 1400) e.dead = true;
      this.enemies = es.filter((e) => !e.dead);
    }

    hurtPlayer(dmg, nx, ny) {
      const p = this.player;
      if (p.inv > 0 || this.transition) return;
      p.hp -= dmg;
      p.inv = 0.4;
      p.x += nx * 14;
      p.y += ny * 14;
      this.shake = Math.max(this.shake, 6);
      this.flash = Math.max(this.flash, 0.12);
      sfx.hurt();
      this.fx.push({ k: "text", x: p.x, y: p.y - 34, vy: -40, life: 0.7, max: 0.7, t: "-" + Math.round(dmg), c: "#ff5a76" });
    }

    updateShots(dt) {
      const p = this.player;
      for (const s of this.shots) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (dist2(s.x, s.y, p.x, p.y - 8) < (s.r + p.r) ** 2) {
          s.life = 0;
          this.hurtPlayer(s.dmg, s.vx / 250, s.vy / 250);
        }
        for (const r of this.rifts) if (dist2(s.x, s.y, r.x, r.y) < r.r * r.r) s.life = 0;
      }
      this.shots = this.shots.filter((s) => s.life > 0);
    }

    updateOrbs(dt) {
      const p = this.player;
      for (const o of this.orbs) {
        o.t += dt;
        const d2 = dist2(o.x, o.y, p.x, p.y);
        if (d2 < 120 * 120) {
          const d = Math.sqrt(d2) || 1;
          o.x += ((p.x - o.x) / d) * 320 * dt;
          o.y += ((p.y - o.y) / d) * 320 * dt;
        }
        if (d2 < 24 * 24) {
          o.used = true;
          p.hp = Math.min(p.maxHp, p.hp + o.heal);
          sfx.pickup();
          this.fx.push({ k: "text", x: p.x, y: p.y - 36, vy: -40, life: 0.6, max: 0.6, t: "+" + o.heal, c: "#8fffd0" });
        }
        if (o.t > 14) o.used = true;
      }
      this.orbs = this.orbs.filter((o) => !o.used);
    }

    updateFx(dt) {
      for (const f of this.fx) {
        f.life -= dt;
        if (f.k === "shard") {
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vx *= Math.exp(-dt * 2.5);
          f.vy *= Math.exp(-dt * 2.5);
          f.rot += dt * 6;
        } else if (f.k === "ring") f.r += f.vr * dt;
        else if (f.k === "text") f.y += f.vy * dt;
        else if (f.k === "spark") {
          const k = Math.min(1, dt * 14);
          f.x = lerp(f.x, f.tx, k);
          f.y = lerp(f.y, f.ty, k);
        }
      }
      this.fx = this.fx.filter((f) => f.life > 0);
      if (this.fx.length > 500) this.fx.splice(0, this.fx.length - 500);
    }

    // ----- World travel -----
    beginTransition(to) {
      this.transition = { t: 0, dur: 2.2, to, switched: false };
      this.cero = null;
      sfx.travel();
      this.shake = 12;
    }
    updateTransition(dt) {
      const tr = this.transition;
      tr.t += dt;
      if (!tr.switched && tr.t >= tr.dur * 0.5) {
        tr.switched = true;
        this.switchWorld(tr.to);
      }
      if (tr.t >= tr.dur) this.transition = null;
    }
    switchWorld(to) {
      const p = this.player;
      this.enemies = [];
      this.shots = [];
      this.orbs = [];
      this.rifts = [];
      this.beams = [];
      this.gargs = [];
      this.portal = null;
      this.chunks.clear();
      if (to === "hueco") {
        this.normalPos = { x: p.x, y: p.y + 160 };
        this.world = "hueco";
        this.trips++;
        this.hmKills = 0;
        this.hmGoal = 15 + (this.trips - 1) * 8;
        p.x = HM_SIZE / 2;
        p.y = HM_SIZE * 0.62;
        this.spawnT = 1.2;
        sfx.ambient("hueco");
        this.toast("Hueco Mundo", `Versla ${this.hmGoal} hollows om de Garganta terug te openen.`);
      } else {
        this.world = "normal";
        p.x = this.normalPos ? this.normalPos.x : 0;
        p.y = this.normalPos ? this.normalPos.y : this.minY;
        p.maxHp += 20;
        p.hp = p.maxHp;
        this.nextPortalAt = Math.floor(this.distance) + PORTAL_EVERY;
        this.spawnT = 2.5;
        sfx.ambient("normal");
        this.toast("Terug in de normale wereld", `Volledig hersteld · +20 max HP. Volgende Garganta bij ${this.nextPortalAt} m.`);
      }
      this.cam.x = p.x;
      this.cam.y = p.y;
    }

    gameOver() {
      this.saveBest();
      const s = this.root.querySelector("[data-over-stats]");
      s.innerHTML = `<div><b>${Math.floor(this.distance)} m</b><span>Afstand</span></div><div><b>${this.kills}</b><span>Hollows</span></div><div><b>${this.trips}</b><span>Hueco-reizen</span></div><div><b>×${this.power().toFixed(2)}</b><span>Hollow-kracht</span></div>`;
      const b = this.root.querySelector("[data-over-best]");
      b.textContent = `Record: ${this.best.dist} m · ${this.best.kills} hollows`;
      this.showBest();
      this.setMode("over");
    }

    toast(title, sub, small) {
      const el = this.root.querySelector("[data-banner]");
      if (!el) return;
      el.innerHTML = `<b></b><span></span>`;
      el.querySelector("b").textContent = title;
      el.querySelector("span").textContent = sub || "";
      el.classList.toggle("is-small", !!small);
      el.classList.remove("is-show");
      void el.offsetWidth;
      el.classList.add("is-show");
      clearTimeout(this.toastT);
      this.toastT = setTimeout(() => el.classList.remove("is-show"), small ? 2200 : 3600);
    }

    // ----- HUD -----
    ui(force) {
      const q = (s) => this.root.querySelector(s);
      const p = this.player;
      q("[data-hp]").style.width = `${clamp(p.hp / p.maxHp, 0, 1) * 100}%`;
      q("[data-hp-text]").textContent = `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`;
      q("[data-dist]").textContent = `${Math.floor(this.distance)} m`;
      q("[data-kills]").textContent = this.kills;
      q("[data-power]").textContent = `×${this.power().toFixed(2)}`;
      q("[data-world]").textContent = this.world === "hueco" ? "Hueco Mundo" : "Normale wereld";
      this.root.dataset.world = this.world;
      const goal = q("[data-goal]");
      const goalLbl = q("[data-goal-label]");
      if (this.world === "hueco") {
        goal.textContent = `${Math.min(this.hmKills, this.hmGoal)}/${this.hmGoal}`;
        goalLbl.textContent = this.hmKills >= this.hmGoal ? "Terugweg open" : "Te verslaan";
      } else {
        goal.textContent = this.portal ? "OPEN" : `${Math.max(0, Math.ceil(this.nextPortalAt - this.distance))} m`;
        goalLbl.textContent = "Garganta";
      }
      for (const k of ["q", "e"]) {
        const b = q(`[data-skill=${k}]`);
        const f = this.cd[k] / this.cdMax[k];
        b.style.setProperty("--cd", f.toFixed(3));
        b.classList.toggle("is-ready", this.cd[k] <= 0);
        b.querySelector(".zh-skill-cd").textContent = this.cd[k] > 0 ? Math.ceil(this.cd[k]) : "";
      }
      if (force) this.showBest();
    }

    // ----- Loop -----
    loop(now) {
      const dt = Math.min(0.05, (now - this.lastT) / 1000);
      this.lastT = now;
      if (this.mode === "playing") this.update(dt);
      else if (this.mode === "intro") {
        this.time += dt;
        this.cam.y -= dt * 18; // slow drift over the dunes behind the intro panel
        this.updateGargs(dt);
        this.updateFx(dt);
        if (Math.random() < dt * 0.25 && this.gargs.length < 2) {
          this.openGarganta(this.cam.x + rand(-300, 300), this.cam.y + rand(-160, 120), "spawn", 0, true);
          this.shake = 0;
        }
      }
      this.draw();
      this.hudT -= dt;
      if (this.hudT <= 0 && this.mode !== "intro") {
        this.hudT = 0.08;
        this.ui();
      }
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }

    // ---------- Drawing ----------
    draw() {
      const c = this.ctx;
      const { w, h, dpr, zoom } = this;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const hm = this.world === "hueco";
      c.fillStyle = hm ? "#d9d5c8" : "#a9a69a";
      c.fillRect(0, 0, w, h);
      const sx = this.shake ? rand(-this.shake, this.shake) : 0;
      const sy = this.shake ? rand(-this.shake, this.shake) : 0;
      c.save();
      c.translate(w / 2 + sx, h / 2 + sy);
      c.scale(zoom, zoom);
      c.translate(-this.cam.x, -this.cam.y);
      const vw = w / 2 / zoom + 80;
      const vh = h / 2 / zoom + 160;
      const view = { x0: this.cam.x - vw, x1: this.cam.x + vw, y0: this.cam.y - vh, y1: this.cam.y + vh };

      this.drawGround(c, view);

      // depth-sorted things
      const list = [];
      for (const d of this.visibleDecor(view, true)) list.push({ y: d.y, f: () => this.drawDecor(c, d) });
      if (hm) list.push({ y: DOME.y + DOME.r * 0.55, f: () => this.drawDome(c) });
      for (const g of this.gargs) list.push({ y: g.y, f: () => this.drawGarganta(c, g) });
      for (const e of this.enemies) list.push({ y: e.spawn > 0 ? e.toY : e.y, f: () => this.drawHollow(c, e) });
      if (this.mode !== "intro") list.push({ y: this.player.y, f: () => this.drawZain(c, this.player) });
      list.sort((a, b) => a.y - b.y);

      for (const o of this.orbs) this.drawOrb(c, o);
      for (const r of this.rifts) this.drawRift(c, r);
      for (const it of list) it.f();
      if (this.cero) this.drawCeroCharge(c);
      for (const b of this.beams) this.drawBeam(c, b);
      for (const s of this.shots) this.drawShot(c, s);
      this.drawFx(c);
      c.restore();

      // screen space
      this.drawDust(c);
      c.fillStyle = this.vignette;
      c.fillRect(0, 0, w, h);
      if (hm) {
        c.fillStyle = "rgba(40,10,70,.12)";
        c.fillRect(0, 0, w, h);
      }
      if (this.flash > 0) {
        c.fillStyle = `rgba(190,150,255,${this.flash * 0.6})`;
        c.fillRect(0, 0, w, h);
      }
      if (this.portal && this.mode === "playing") this.drawPortalArrow(c);
      if (this.joy) this.drawJoy(c);
      if (this.transition) this.drawTransition(c);
    }

    // --- terrain ---
    chunk(cx, cy) {
      const key = cx + "," + cy;
      let ch = this.chunks.get(key);
      if (ch) return ch;
      const hm = this.world === "hueco";
      const r = mulberry32(hash2(cx, cy, hm ? 911 : 37));
      const ox = cx * CHUNK;
      const oy = cy * CHUNK;
      const flat = [];
      const tall = [];
      const P = () => ({ x: ox + r() * CHUNK, y: oy + r() * CHUNK });
      const inside = (o) => (hm ? o.x > 40 && o.x < HM_SIZE - 40 && o.y > 40 && o.y < HM_SIZE - 40 && dist2(o.x, o.y, DOME.x, DOME.y) > (DOME.r + 50) ** 2 : Math.abs(o.x) < NORMAL_HALF_W - 30);
      for (let i = 0; i < 3; i++) flat.push({ k: "dune", ...P(), rx: 110 + r() * 170, ry: 40 + r() * 50, a: (r() - 0.5) * 0.8, light: r() < 0.5 });
      if (r() < (hm ? 0.4 : 0.5)) flat.push({ k: "crack", ...P(), seed: (r() * 1e9) | 0, len: 70 + r() * 110, a: r() * TAU });
      const forest = hm && r() < 0.35;
      const trees = forest ? 4 + ((r() * 4) | 0) : r() < (hm ? 0.6 : 0.45) ? 1 : 0;
      for (let i = 0; i < trees; i++) tall.push({ k: "tree", ...P(), seed: (r() * 1e9) | 0, s: 0.8 + r() * 0.6 });
      const rocks = (r() * 3) | 0;
      for (let i = 0; i < rocks; i++) tall.push({ k: "rock", ...P(), seed: (r() * 1e9) | 0, s: 0.6 + r() * 0.9 });
      if (r() < 0.45) flat.push({ k: "bone", ...P(), a: r() * TAU, s: 0.7 + r() * 0.5 });
      if (r() < (hm ? 0.22 : 0.18)) tall.push({ k: "pillar", ...P(), seed: (r() * 1e9) | 0, s: 0.8 + r() * 0.5 });
      if (!hm) {
        if ((cx === -1 || cx === 0) && r() < 0.6) tall.push({ k: "lamp", x: cx === -1 ? -150 : 150, y: oy + r() * CHUNK, tilt: (r() - 0.5) * 0.9, on: r() < 0.3 });
        if (r() < 0.35) tall.push({ k: "ruin", ...P(), seed: (r() * 1e9) | 0, s: 0.8 + r() * 0.6 });
      }
      ch = { flat: flat.filter(inside), tall: tall.filter(inside).filter((o) => hm || o.k === "lamp" || Math.abs(o.x) > 150) };
      this.chunks.set(key, ch);
      if (this.chunks.size > 400) this.chunks.delete(this.chunks.keys().next().value);
      return ch;
    }
    *visibleDecor(view, tall) {
      const cx0 = Math.floor(view.x0 / CHUNK);
      const cx1 = Math.floor(view.x1 / CHUNK);
      const cy0 = Math.floor(view.y0 / CHUNK);
      const cy1 = Math.floor(view.y1 / CHUNK);
      for (let cy = cy0; cy <= cy1; cy++)
        for (let cx = cx0; cx <= cx1; cx++) {
          const ch = this.chunk(cx, cy);
          yield* tall ? ch.tall : ch.flat;
        }
    }

    drawGround(c, v) {
      const hm = this.world === "hueco";
      // sand base with a moonlit gradient
      const g = c.createLinearGradient(v.x0, v.y0, v.x1, v.y1);
      if (hm) {
        g.addColorStop(0, "#eeebe2");
        g.addColorStop(1, "#cfcabd");
      } else {
        g.addColorStop(0, "#bdbaae");
        g.addColorStop(1, "#97948a");
      }
      c.fillStyle = g;
      c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);

      for (const d of this.visibleDecor(v, false)) this.drawDecor(c, d);

      if (!hm) {
        // the old road, half swallowed by white sand
        c.fillStyle = "rgba(52,50,60,.42)";
        c.fillRect(-120, v.y0, 240, v.y1 - v.y0);
        c.fillStyle = "rgba(235,232,220,.5)";
        const step = 140;
        for (let y = Math.floor(v.y0 / step) * step; y < v.y1; y += step) {
          const rr = mulberry32(hash2(7, y, 3));
          c.fillRect(-4, y, 8, 60);
          // sand drifts over the road
          c.fillStyle = "rgba(200,197,186,.75)";
          c.beginPath();
          c.ellipse(-120 + rr() * 240, y + rr() * step, 40 + rr() * 70, 12 + rr() * 16, rr() - 0.5, 0, TAU);
          c.fill();
          c.fillStyle = "rgba(235,232,220,.5)";
        }
        c.fillStyle = "rgba(20,18,26,.5)";
        c.fillRect(-124, v.y0, 4, v.y1 - v.y0);
        c.fillRect(120, v.y0, 4, v.y1 - v.y0);
        // void edges: the black dimension bleeding in
        this.drawVoidEdge(c, v, -NORMAL_HALF_W, "left");
        this.drawVoidEdge(c, v, NORMAL_HALF_W, "right");
      } else {
        this.drawVoidEdge(c, v, 0, "left");
        this.drawVoidEdge(c, v, HM_SIZE, "right");
        this.drawVoidEdge(c, v, 0, "top");
        this.drawVoidEdge(c, v, HM_SIZE, "bottom");
      }
    }

    drawVoidEdge(c, v, at, side) {
      const W = 70;
      let g;
      c.save();
      if (side === "left" || side === "right") {
        const out = side === "left" ? at - 4000 : at;
        const outW = 4000;
        if ((side === "left" && v.x0 > at + W) || (side === "right" && v.x1 < at - W)) {
          c.restore();
          return;
        }
        c.fillStyle = "#07050c";
        c.fillRect(out, v.y0, outW, v.y1 - v.y0);
        g = side === "left" ? c.createLinearGradient(at, 0, at + W, 0) : c.createLinearGradient(at, 0, at - W, 0);
        g.addColorStop(0, "rgba(130,70,230,.55)");
        g.addColorStop(1, "rgba(130,70,230,0)");
        c.fillStyle = g;
        c.fillRect(side === "left" ? at : at - W, v.y0, W, v.y1 - v.y0);
        // jagged rim
        c.fillStyle = "#07050c";
        c.beginPath();
        const s = Math.floor(v.y0 / 40) * 40;
        const dir = side === "left" ? 1 : -1;
        c.moveTo(at, s);
        for (let y = s; y <= v.y1 + 40; y += 40) {
          const rr = mulberry32(hash2(at, y, 5));
          c.lineTo(at + dir * (6 + rr() * 22), y + 20);
          c.lineTo(at, y + 40);
        }
        c.closePath();
        c.fill();
      } else {
        const out = side === "top" ? at - 4000 : at;
        if ((side === "top" && v.y0 > at + W) || (side === "bottom" && v.y1 < at - W)) {
          c.restore();
          return;
        }
        c.fillStyle = "#07050c";
        c.fillRect(v.x0, out, v.x1 - v.x0, 4000);
        g = side === "top" ? c.createLinearGradient(0, at, 0, at + W) : c.createLinearGradient(0, at, 0, at - W);
        g.addColorStop(0, "rgba(130,70,230,.55)");
        g.addColorStop(1, "rgba(130,70,230,0)");
        c.fillStyle = g;
        c.fillRect(v.x0, side === "top" ? at : at - W, v.x1 - v.x0, W);
      }
      c.restore();
    }

    drawDecor(c, d) {
      const hm = this.world === "hueco";
      switch (d.k) {
        case "dune": {
          c.fillStyle = d.light ? (hm ? "rgba(255,255,255,.38)" : "rgba(235,233,222,.28)") : "rgba(60,50,80,.08)";
          c.beginPath();
          c.ellipse(d.x, d.y, d.rx, d.ry, d.a, 0, TAU);
          c.fill();
          c.strokeStyle = "rgba(60,50,80,.08)";
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(d.x, d.y + d.ry * 0.4, d.rx * 0.8, d.ry * 0.5, d.a, Math.PI * 0.1, Math.PI * 0.9);
          c.stroke();
          break;
        }
        case "crack": {
          const r = mulberry32(d.seed);
          const pts = [];
          let x = d.x;
          let y = d.y;
          const n = 7;
          for (let i = 0; i <= n; i++) {
            pts.push([x, y]);
            const a = d.a + (r() - 0.5) * 1.2;
            x += Math.cos(a) * (d.len / n);
            y += Math.sin(a) * (d.len / n);
          }
          const pulse = 0.5 + Math.sin(this.time * 2 + d.seed) * 0.25;
          c.lineCap = "round";
          c.lineJoin = "round";
          c.strokeStyle = `rgba(150,90,255,${0.25 * pulse})`;
          c.lineWidth = 12;
          c.beginPath();
          pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
          c.stroke();
          c.strokeStyle = "#0a0710";
          c.lineWidth = 4;
          c.stroke();
          c.strokeStyle = `rgba(200,160,255,${0.7 * pulse})`;
          c.lineWidth = 1;
          c.stroke();
          break;
        }
        case "bone": {
          c.save();
          c.translate(d.x, d.y);
          c.rotate(d.a);
          c.scale(d.s, d.s);
          c.fillStyle = "#f3f0e6";
          c.strokeStyle = "rgba(80,70,90,.4)";
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(0, 0, 9, 7, 0, 0, TAU);
          c.fill();
          c.stroke();
          c.fillStyle = "#2a2430";
          c.beginPath();
          c.arc(-3, -1, 2, 0, TAU);
          c.arc(3, -1, 2, 0, TAU);
          c.fill();
          c.fillStyle = "#f3f0e6";
          c.fillRect(10, -2, 18, 4);
          c.beginPath();
          c.arc(29, -2.5, 2.5, 0, TAU);
          c.arc(29, 2.5, 2.5, 0, TAU);
          c.fill();
          c.restore();
          break;
        }
        case "tree": {
          // quartz tree: white, crystalline, leafless
          const r = mulberry32(d.seed);
          c.save();
          c.translate(d.x, d.y);
          c.scale(d.s, d.s);
          c.fillStyle = "rgba(40,30,60,.2)";
          c.beginPath();
          c.ellipse(14, 4, 34, 9, 0.2, 0, TAU);
          c.fill();
          const branch = (x, y, a, len, wdt, depth) => {
            const x2 = x + Math.cos(a) * len;
            const y2 = y + Math.sin(a) * len;
            c.strokeStyle = "#b8b3a6";
            c.lineWidth = wdt + 2;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x2, y2);
            c.stroke();
            c.strokeStyle = "#f6f4ee";
            c.lineWidth = wdt;
            c.stroke();
            if (depth > 0) {
              const n = 2;
              for (let i = 0; i < n; i++) branch(x2, y2, a + (i ? 1 : -1) * (0.35 + r() * 0.4), len * (0.6 + r() * 0.15), wdt * 0.65, depth - 1);
            } else {
              c.fillStyle = "#e9f2ff";
              c.beginPath();
              c.moveTo(x2, y2 - 5);
              c.lineTo(x2 + 3, y2);
              c.lineTo(x2, y2 + 4);
              c.lineTo(x2 - 3, y2);
              c.closePath();
              c.fill();
            }
          };
          c.lineCap = "round";
          branch(0, 0, -Math.PI / 2 + (r() - 0.5) * 0.2, 34, 7, 3);
          c.restore();
          break;
        }
        case "rock": {
          const r = mulberry32(d.seed);
          c.save();
          c.translate(d.x, d.y);
          c.scale(d.s, d.s);
          c.fillStyle = "rgba(40,30,60,.22)";
          c.beginPath();
          c.ellipse(4, 3, 22, 7, 0, 0, TAU);
          c.fill();
          c.fillStyle = hm ? "#c9c4b8" : "#8d8a82";
          c.strokeStyle = "rgba(30,25,40,.35)";
          c.lineWidth = 1.5;
          c.beginPath();
          const n = 7;
          for (let i = 0; i < n; i++) {
            const a = Math.PI + (i / (n - 1)) * Math.PI;
            const rr = 14 + r() * 8;
            const px = Math.cos(a) * rr * 1.2;
            const py = Math.sin(a) * rr;
            i ? c.lineTo(px, py) : c.moveTo(px, py);
          }
          c.closePath();
          c.fill();
          c.stroke();
          c.fillStyle = "rgba(255,255,255,.25)";
          c.beginPath();
          c.ellipse(-5, -10, 7, 3, -0.3, 0, TAU);
          c.fill();
          c.restore();
          break;
        }
        case "pillar": {
          const r = mulberry32(d.seed);
          c.save();
          c.translate(d.x, d.y);
          c.scale(d.s, d.s);
          c.fillStyle = "rgba(40,30,60,.22)";
          c.beginPath();
          c.ellipse(16, 2, 36, 9, 0.15, 0, TAU);
          c.fill();
          const H = 50 + r() * 40;
          const gr = c.createLinearGradient(-13, 0, 13, 0);
          gr.addColorStop(0, "#faf8f2");
          gr.addColorStop(1, "#bdb8ab");
          c.fillStyle = gr;
          c.beginPath();
          c.moveTo(-13, 0);
          c.lineTo(-13, -H);
          c.lineTo(-6, -H - 8 * r());
          c.lineTo(0, -H + 4);
          c.lineTo(6, -H - 10 * r());
          c.lineTo(13, -H + 2);
          c.lineTo(13, 0);
          c.closePath();
          c.fill();
          c.strokeStyle = "rgba(60,50,70,.25)";
          c.lineWidth = 1;
          c.stroke();
          c.strokeStyle = "rgba(60,50,70,.18)";
          for (const x of [-6, 0, 6]) {
            c.beginPath();
            c.moveTo(x, -4);
            c.lineTo(x, -H + 8);
            c.stroke();
          }
          c.fillStyle = "#d9d4c7";
          c.fillRect(-16, -6, 32, 6);
          c.restore();
          break;
        }
        case "lamp": {
          c.save();
          c.translate(d.x, d.y);
          c.fillStyle = "rgba(20,15,30,.25)";
          c.beginPath();
          c.ellipse(10, 2, 26, 6, 0, 0, TAU);
          c.fill();
          c.rotate(d.tilt);
          c.strokeStyle = "#3a3842";
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(0, -70);
          c.lineTo(14, -76);
          c.stroke();
          c.fillStyle = d.on ? "#d9c8ff" : "#5b5866";
          c.fillRect(10, -78, 12, 6);
          if (d.on && Math.sin(this.time * 9 + d.y) > -0.6) {
            const gl = c.createRadialGradient(16, -70, 2, 16, -70, 60);
            gl.addColorStop(0, "rgba(200,170,255,.45)");
            gl.addColorStop(1, "rgba(200,170,255,0)");
            c.fillStyle = gl;
            c.beginPath();
            c.arc(16, -70, 60, 0, TAU);
            c.fill();
          }
          c.restore();
          break;
        }
        case "ruin": {
          const r = mulberry32(d.seed);
          c.save();
          c.translate(d.x, d.y);
          c.scale(d.s, d.s);
          c.fillStyle = "rgba(20,15,30,.22)";
          c.beginPath();
          c.ellipse(10, 2, 60, 10, 0, 0, TAU);
          c.fill();
          const n = 3 + ((r() * 3) | 0);
          let x = -40;
          for (let i = 0; i < n; i++) {
            const bw = 16 + r() * 10;
            const bh = 18 + r() * 34;
            c.fillStyle = i % 2 ? "#6f6c74" : "#7c7982";
            c.fillRect(x, -bh, bw, bh);
            c.fillStyle = "rgba(0,0,0,.25)";
            c.fillRect(x + bw - 4, -bh, 4, bh);
            c.fillStyle = "#d8d5c9";
            c.beginPath();
            c.ellipse(x + bw / 2, -2, bw * 0.8, 6, 0, 0, TAU);
            c.fill();
            x += bw + 2;
          }
          c.restore();
          break;
        }
      }
    }

    drawDome(c) {
      const { x, y, r } = DOME;
      c.save();
      c.fillStyle = "rgba(30,20,50,.25)";
      c.beginPath();
      c.ellipse(x + 50, y + r * 0.55, r * 1.15, r * 0.32, 0, 0, TAU);
      c.fill();
      // walls
      c.fillStyle = "#d6d2c6";
      c.fillRect(x - r, y - r * 0.2, r * 2, r * 0.75);
      c.fillStyle = "rgba(0,0,0,.12)";
      for (let i = 0; i < 9; i++) c.fillRect(x - r + 10 + i * ((r * 2 - 20) / 9), y - r * 0.15, 6, r * 0.68);
      // dome
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.6, r * 0.1, x, y - r * 0.2, r * 1.1);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.6, "#e6e2d7");
      g.addColorStop(1, "#aaa598");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y - r * 0.2, r, r * 0.8, 0, Math.PI, TAU);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(60,50,70,.25)";
      c.lineWidth = 2;
      c.stroke();
      // towers
      for (const tx of [-0.7, 0.7, 0]) {
        const th = tx === 0 ? r * 1.25 : r * 0.9;
        const bx = x + tx * r;
        c.fillStyle = "#efece4";
        c.fillRect(bx - 10, y - r * 0.2 - th, 20, th);
        c.fillStyle = "rgba(0,0,0,.15)";
        c.fillRect(bx + 4, y - r * 0.2 - th, 6, th);
        c.fillStyle = "#14101c";
        c.fillRect(bx - 4, y - r * 0.2 - th + 10, 8, 10);
      }
      c.restore();
    }

    // --- Garganta ---
    drawGarganta(c, g) {
      const W = g.w;
      const H = g.h;
      const top = g.y - H - 12;
      const big = g.kind !== "spawn";
      c.save();
      // ground shadow + dust disc
      c.fillStyle = "rgba(10,5,20,.35)";
      c.beginPath();
      c.ellipse(g.x, g.y, Math.max(14, W * 0.95), 7 + W * 0.16, 0, 0, TAU);
      c.fill();
      if (big) {
        c.strokeStyle = `rgba(180,130,255,${0.35 + Math.sin(this.time * 4) * 0.15})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(g.x, g.y + 10, 70 + Math.sin(this.time * 3) * 6, 18, 0, 0, TAU);
        c.stroke();
      }
      // crack phase: lightning-like tear in the air
      if (g.t < 0.55 || W < 2) {
        const p = clamp(g.t / 0.55, 0, 1);
        const mid = top + H / 2;
        const half = (H / 2) * p;
        const r = mulberry32((g.x * 13 + g.y * 7) | 0);
        c.strokeStyle = "rgba(170,120,255,.6)";
        c.lineWidth = 6;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(g.x, mid - half);
        for (let i = 1; i <= 8; i++) c.lineTo(g.x + (r() - 0.5) * 10 * g.size, mid - half + (half * 2 * i) / 8);
        c.stroke();
        c.strokeStyle = "#fff";
        c.lineWidth = 1.6;
        c.stroke();
        // branches
        c.strokeStyle = "rgba(220,200,255,.8)";
        c.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          const by = mid + (r() - 0.5) * half * 2;
          c.beginPath();
          c.moveTo(g.x, by);
          c.lineTo(g.x + (r() - 0.5) * 40 * p * g.size, by + (r() - 0.5) * 20);
          c.stroke();
        }
      }
      if (W >= 2) {
        // glow behind the tear
        const cy = top + H / 2;
        const gl = c.createRadialGradient(g.x, cy, 4, g.x, cy, H * 0.85);
        gl.addColorStop(0, `rgba(120,50,220,${big ? 0.55 : 0.4})`);
        gl.addColorStop(0.5, "rgba(170,40,90,.12)");
        gl.addColorStop(1, "rgba(120,50,220,0)");
        c.fillStyle = gl;
        c.beginPath();
        c.arc(g.x, cy, H * 0.85, 0, TAU);
        c.fill();
        // jagged black opening
        const N = g.jag.length - 1;
        const path = () => {
          c.beginPath();
          for (let i = 0; i <= N; i++) {
            const v = i / N;
            const prof = Math.sin(Math.PI * v);
            const x = g.x - (W / 2) * prof * g.jag[i][0];
            const y = top + v * H;
            i ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          for (let i = N; i >= 0; i--) {
            const v = i / N;
            const prof = Math.sin(Math.PI * v);
            c.lineTo(g.x + (W / 2) * prof * g.jag[i][1], top + v * H);
          }
          c.closePath();
        };
        path();
        c.fillStyle = "#020104";
        c.fill();
        c.strokeStyle = "rgba(185,140,255,.95)";
        c.lineWidth = big ? 3 : 2;
        c.lineJoin = "miter";
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,.45)";
        c.lineWidth = 1;
        c.stroke();
        // things watching from inside the darkness
        c.save();
        path();
        c.clip();
        for (const [ex, ey, ph] of g.eyes) {
          const blink = Math.sin(this.time * 1.7 + ph) > -0.85;
          if (!blink) continue;
          const px = g.x + ex * W;
          const py = top + ey * H;
          c.fillStyle = "rgba(230,40,70,.85)";
          c.fillRect(px - 3, py, 2.5, 1.6);
          c.fillRect(px + 1, py, 2.5, 1.6);
        }
        // swirling void inside a travel portal
        if (big) {
          c.strokeStyle = "rgba(120,70,200,.35)";
          c.lineWidth = 2;
          for (let i = 0; i < 3; i++) {
            c.beginPath();
            c.ellipse(g.x, top + H / 2, W * 0.15 + i * 10, H * 0.2 + i * 18, 0, this.time * (1 + i * 0.3), this.time * (1 + i * 0.3) + 4);
            c.stroke();
          }
        }
        c.restore();
      }
      if (big && g.t > 0.8) {
        c.font = "800 18px 'Barlow Condensed', 'DM Sans', sans-serif";
        c.textAlign = "center";
        c.fillStyle = "rgba(10,6,18,.75)";
        const label = g.kind === "travel" ? "GARGANTA → HUECO MUNDO" : "GARGANTA → NORMALE WERELD";
        const tw = c.measureText(label).width + 20;
        c.fillRect(g.x - tw / 2, top - 34, tw, 24);
        c.fillStyle = "#d9c2ff";
        c.fillText(label, g.x, top - 16);
      }
      c.restore();
    }

    drawPortalArrow(c) {
      const g = this.portal;
      const sx = (g.x - this.cam.x) * this.zoom + this.w / 2;
      const sy = (g.y - g.h / 2 - this.cam.y) * this.zoom + this.h / 2;
      const m = 50;
      if (sx > m && sx < this.w - m && sy > m + 60 && sy < this.h - m) return;
      const cx = this.w / 2;
      const cy = this.h / 2;
      const a = Math.atan2(sy - cy, sx - cx);
      const ex = clamp(cx + Math.cos(a) * this.w, m, this.w - m);
      const ey = clamp(cy + Math.sin(a) * this.h, m + 70, this.h - m - 90);
      c.save();
      c.translate(ex, ey);
      c.rotate(a);
      const pulse = 1 + Math.sin(this.time * 6) * 0.12;
      c.scale(pulse, pulse);
      c.fillStyle = "#0a0710";
      c.strokeStyle = "#b98cff";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(18, 0);
      c.lineTo(-10, -12);
      c.lineTo(-4, 0);
      c.lineTo(-10, 12);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    // --- Zain: black dimension look ---
    drawZain(c, p) {
      const t = this.time;
      if (p.inv > 0 && Math.floor(t * 30) % 2) return;
      const bob = p.moving ? Math.sin(t * 14) * 1.6 : Math.sin(t * 3) * 0.8;
      c.save();
      c.translate(p.x, p.y);
      // void aura
      const au = c.createRadialGradient(0, -16, 4, 0, -16, 46);
      au.addColorStop(0, "rgba(140,80,255,.32)");
      au.addColorStop(1, "rgba(140,80,255,0)");
      c.fillStyle = au;
      c.beginPath();
      c.arc(0, -16, 46, 0, TAU);
      c.fill();
      c.fillStyle = "rgba(10,5,20,.4)";
      c.beginPath();
      c.ellipse(0, 4, 17, 5.5, 0, 0, TAU);
      c.fill();
      // orbiting void shards (behind)
      const shard = (a, front) => {
        const sxp = Math.cos(a) * 26;
        const syp = -16 + Math.sin(a) * 9;
        if (Math.sin(a) > 0 !== front) return;
        c.save();
        c.translate(sxp, syp);
        c.rotate(a * 2);
        c.fillStyle = "#08060d";
        c.strokeStyle = "#b37cff";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(0, -5);
        c.lineTo(3.5, 0);
        c.lineTo(0, 5);
        c.lineTo(-3.5, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      };
      for (let i = 0; i < 3; i++) shard(t * 2 + (i * TAU) / 3, false);
      c.translate(0, bob);
      c.scale(p.flip * 1.12, 1.12);
      // blade on the back
      c.lineCap = "round";
      c.strokeStyle = "#06050a";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(14, -40);
      c.lineTo(-12, -4);
      c.stroke();
      c.strokeStyle = "#b98cff";
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = "#3b2a55";
      c.fillRect(7, -32, 7, 3);
      // legs
      const step = p.moving ? Math.sin(t * 14) * 3 : 0;
      c.fillStyle = "#0a0910";
      c.fillRect(-6, -6 + step * 0.3, 4.5, 8);
      c.fillRect(2, -6 - step * 0.3, 4.5, 8);
      // coat with tattered hem
      c.fillStyle = "#0c0a12";
      c.beginPath();
      c.moveTo(-9, -24);
      c.quadraticCurveTo(0, -27, 9, -24);
      c.lineTo(13, -2);
      c.lineTo(9, -5);
      c.lineTo(6, -1);
      c.lineTo(3, -5);
      c.lineTo(0, 0);
      c.lineTo(-3, -5);
      c.lineTo(-6, -1);
      c.lineTo(-9, -5);
      c.lineTo(-13, -2);
      c.closePath();
      c.fill();
      c.strokeStyle = `rgba(160,100,255,${0.75 + Math.sin(t * 4) * 0.2})`;
      c.lineWidth = 1.3;
      c.stroke();
      c.fillStyle = "#2a2338";
      c.beginPath();
      c.moveTo(-4, -25);
      c.lineTo(0, -17);
      c.lineTo(4, -25);
      c.closePath();
      c.fill();
      // arms
      c.fillStyle = "#0c0a12";
      c.fillRect(-12, -23, 4, 13);
      c.fillRect(8, -23, 4, 13);
      c.fillStyle = "#e9cdb8";
      c.beginPath();
      c.arc(-10, -9, 2.4, 0, TAU);
      c.arc(10, -9, 2.4, 0, TAU);
      c.fill();
      // head
      c.fillStyle = "#e9cdb8";
      c.beginPath();
      c.arc(0, -33, 9, 0, TAU);
      c.fill();
      // hair: black spikes with violet tips
      c.fillStyle = "#0b0a10";
      c.beginPath();
      c.moveTo(-10, -32);
      c.quadraticCurveTo(-11, -45, 1, -45);
      c.quadraticCurveTo(11, -44, 10, -33);
      c.lineTo(8, -38);
      c.lineTo(5, -36);
      c.lineTo(3, -41);
      c.lineTo(-1, -37);
      c.lineTo(-4, -41);
      c.lineTo(-6, -36);
      c.closePath();
      c.fill();
      c.strokeStyle = "#a979ff";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-3, -45);
      c.lineTo(-4, -48);
      c.moveTo(3, -45);
      c.lineTo(5, -48);
      c.stroke();
      // cracked black half-mask
      c.fillStyle = "#111018";
      c.beginPath();
      c.moveTo(0, -40);
      c.quadraticCurveTo(10, -40, 9.5, -33);
      c.quadraticCurveTo(9, -26, 1, -24);
      c.closePath();
      c.fill();
      c.strokeStyle = "#b78cff";
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(3, -38);
      c.lineTo(6, -34);
      c.lineTo(4, -30);
      c.stroke();
      // eyes
      c.fillStyle = "#2a1f36";
      c.fillRect(-5, -34, 2.4, 1.8);
      const eg = c.createRadialGradient(5, -33.5, 0.5, 5, -33.5, 6);
      eg.addColorStop(0, "rgba(230,210,255,1)");
      eg.addColorStop(0.4, "rgba(170,110,255,.6)");
      eg.addColorStop(1, "rgba(170,110,255,0)");
      c.fillStyle = eg;
      c.beginPath();
      c.arc(5, -33.5, 6, 0, TAU);
      c.fill();
      c.restore();
      c.save();
      c.translate(p.x, p.y + bob);
      for (let i = 0; i < 3; i++) shard(t * 2 + (i * TAU) / 3, true);
      c.restore();
    }

    // --- Hollows ---
    drawHollow(c, e) {
      const t = this.time + e.seed;
      let k = 1;
      if (e.spawn > 0) k = 0.35 + 0.65 * (1 - e.spawn / e.spawnMax);
      const s = (e.r / 18) * k;
      c.save();
      if (e.spawn <= 0) {
        c.fillStyle = "rgba(10,5,20,.35)";
        c.beginPath();
        c.ellipse(e.x, e.y + 2, e.r * 1.1, e.r * 0.35, 0, 0, TAU);
        c.fill();
      }
      c.translate(e.x, e.y);
      c.scale(s, s);
      const body = "#141018";
      const rim = "#3a2f48";
      c.lineWidth = 1.5;
      c.strokeStyle = rim;
      const facing = this.player.x < e.x ? -1 : 1;
      if (e.type === "crawler") {
        c.strokeStyle = body;
        c.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const l = Math.sin(t * 16 + i) * 4;
          for (const sd of [-1, 1]) {
            c.beginPath();
            c.moveTo(sd * 6, -8 + i * 4);
            c.lineTo(sd * 16, -12 + i * 5 + l);
            c.lineTo(sd * 19, 0 + i * 2);
            c.stroke();
          }
        }
        c.fillStyle = body;
        c.beginPath();
        c.ellipse(0, -9, 13, 8, 0, 0, TAU);
        c.fill();
        c.strokeStyle = rim;
        c.lineWidth = 1.5;
        c.stroke();
        this.drawMask(c, facing * 8, -12, 0.75, e, t);
      } else if (e.type === "brute") {
        c.fillStyle = body;
        c.beginPath();
        c.moveTo(-16, 0);
        c.quadraticCurveTo(-22, -26, -10, -36);
        c.quadraticCurveTo(0, -42, 10, -36);
        c.quadraticCurveTo(22, -26, 16, 0);
        c.closePath();
        c.fill();
        c.stroke();
        const sw = Math.sin(t * 5) * 3;
        c.fillRect(-24, -30 + sw, 8, 26);
        c.fillRect(16, -30 - sw, 8, 26);
        this.drawHole(c, 0, -18, 6);
        // horns
        c.fillStyle = "#efe9dc";
        c.beginPath();
        c.moveTo(-8, -44);
        c.quadraticCurveTo(-18, -54, -14, -62);
        c.lineTo(-4, -46);
        c.moveTo(8, -44);
        c.quadraticCurveTo(18, -54, 14, -62);
        c.lineTo(4, -46);
        c.fill();
        this.drawMask(c, 0, -42, 1.05, e, t);
      } else {
        // mask & spitter: upright hollow
        const sw = Math.sin(t * 8) * 2;
        c.fillStyle = body;
        c.fillRect(-7, -6, 5, 7 + sw);
        c.fillRect(2, -6, 5, 7 - sw);
        c.beginPath();
        c.moveTo(-10, -4);
        c.quadraticCurveTo(-14, -22, -6, -28);
        c.lineTo(6, -28);
        c.quadraticCurveTo(14, -22, 10, -4);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = body;
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(-10, -22);
        c.lineTo(-17, -10 + sw);
        c.lineTo(-15, -2 + sw);
        c.moveTo(10, -22);
        c.lineTo(17, -10 - sw);
        c.lineTo(15, -2 - sw);
        c.stroke();
        this.drawHole(c, 0, -15, 4);
        this.drawMask(c, 0, -32, e.type === "spitter" ? 0.9 : 0.85, e, t, e.type === "spitter");
      }
      if (e.flash > 0) {
        c.fillStyle = `rgba(255,255,255,${(e.flash / 0.12) * 0.55})`;
        c.beginPath();
        c.ellipse(0, e.type === "crawler" ? -9 : -22, e.type === "brute" ? 22 : 15, e.type === "crawler" ? 10 : 22, 0, 0, TAU);
        c.fill();
      }
      c.restore();
      if (e.spawn <= 0 && e.hp < e.maxHp) {
        const bw = e.r * 1.8;
        const top = e.y - e.r * (e.type === "brute" ? 2.4 : 2.1) - 10;
        c.fillStyle = "rgba(10,6,18,.75)";
        c.fillRect(e.x - bw / 2 - 1, top - 1, bw + 2, 5);
        c.fillStyle = "#e0465e";
        c.fillRect(e.x - bw / 2, top, bw * clamp(e.hp / e.maxHp, 0, 1), 3);
      }
    }
    drawHole(c, x, y, r) {
      c.fillStyle = "#000";
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(140,110,170,.55)";
      c.lineWidth = 1;
      c.stroke();
    }
    drawMask(c, x, y, s, e, t, snout) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = "#f1eee6";
      c.strokeStyle = "rgba(60,50,70,.5)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-10, -4);
      c.quadraticCurveTo(-10, -13, 0, -13);
      c.quadraticCurveTo(10, -13, 10, -4);
      if (snout) {
        c.lineTo(8, 4);
        c.lineTo(4, 11);
        c.lineTo(-4, 11);
        c.lineTo(-8, 4);
      } else {
        c.lineTo(7, 7);
        c.lineTo(-7, 7);
      }
      c.closePath();
      c.fill();
      c.stroke();
      // markings
      c.fillStyle = "#a8162e";
      c.fillRect(-1, -13, 2, 6);
      c.beginPath();
      c.moveTo(-10, -2);
      c.lineTo(-6, -1);
      c.lineTo(-9, 2);
      c.fill();
      // eye holes
      c.fillStyle = "#050307";
      c.beginPath();
      c.ellipse(-4.5, -4, 3, 2.2, 0.3, 0, TAU);
      c.ellipse(4.5, -4, 3, 2.2, -0.3, 0, TAU);
      c.fill();
      const glow = 0.6 + Math.sin(t * 6) * 0.3;
      c.fillStyle = `rgba(255,50,80,${glow})`;
      c.beginPath();
      c.arc(-4.5, -4, 1.1, 0, TAU);
      c.arc(4.5, -4, 1.1, 0, TAU);
      c.fill();
      // teeth
      c.strokeStyle = "#2a2430";
      c.lineWidth = 0.8;
      const ty = snout ? 7 : 4;
      c.beginPath();
      c.moveTo(-5, ty);
      c.lineTo(5, ty);
      for (let i = -4; i <= 4; i += 2) {
        c.moveTo(i, ty - 1.5);
        c.lineTo(i, ty + 1.5);
      }
      c.stroke();
      if (snout) {
        const ch = clamp(1 - e.fireT / 0.6, 0, 1);
        if (ch > 0) {
          c.fillStyle = `rgba(230,40,80,${ch})`;
          c.beginPath();
          c.arc(0, 11, 2 + ch * 3, 0, TAU);
          c.fill();
        }
      }
      c.restore();
    }

    drawShot(c, s) {
      const g = c.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 2.2);
      g.addColorStop(0, "#ffd0da");
      g.addColorStop(0.4, "rgba(220,30,70,.9)");
      g.addColorStop(1, "rgba(220,30,70,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(s.x, s.y, s.r * 2.2, 0, TAU);
      c.fill();
    }

    drawOrb(c, o) {
      const bob = Math.sin(o.t * 5) * 3;
      const blink = o.t > 11 && Math.floor(o.t * 8) % 2;
      if (blink) return;
      const g = c.createRadialGradient(o.x, o.y - 8 + bob, 1, o.x, o.y - 8 + bob, 12);
      g.addColorStop(0, "#e6fff5");
      g.addColorStop(0.45, "rgba(110,240,190,.8)");
      g.addColorStop(1, "rgba(110,240,190,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(o.x, o.y - 8 + bob, 12, 0, TAU);
      c.fill();
    }

    drawRift(c, r) {
      const k = Math.min(1, r.t / 0.25);
      const end = r.t > r.dur - 0.3 ? 1 + (r.t - (r.dur - 0.3)) * 0.8 : 1;
      const R = r.r * k * end;
      c.save();
      c.translate(r.x, r.y);
      const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.25);
      g.addColorStop(0, "rgba(2,1,5,.95)");
      g.addColorStop(0.65, "rgba(25,10,45,.75)");
      g.addColorStop(0.85, "rgba(140,80,255,.35)");
      g.addColorStop(1, "rgba(140,80,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 0, R * 1.25, R * 0.9, 0, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(190,150,255,.6)";
      c.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const a0 = -r.t * 4 + (i * TAU) / 5;
        c.beginPath();
        for (let j = 0; j <= 20; j++) {
          const u = j / 20;
          const a = a0 + u * 2.4;
          const rr = R * (1 - u * 0.85);
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr * 0.72;
          j ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.stroke();
      }
      c.fillStyle = "#000";
      c.beginPath();
      c.ellipse(0, 0, R * 0.22, R * 0.16, 0, 0, TAU);
      c.fill();
      c.restore();
    }

    drawCeroCharge(c) {
      const p = this.player;
      const cr = this.cero;
      const k = clamp(cr.t / cr.charge, 0, 1);
      const x = p.x + cr.dir.x * 24;
      const y = p.y - 8 + cr.dir.y * 24;
      const R = 4 + k * 14 + Math.sin(this.time * 40) * 1.5;
      const g = c.createRadialGradient(x, y, 1, x, y, R * 2.2);
      g.addColorStop(0, "#000");
      g.addColorStop(0.45, "#0a0612");
      g.addColorStop(0.6, "rgba(170,110,255,.9)");
      g.addColorStop(1, "rgba(170,110,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, R * 2.2, 0, TAU);
      c.fill();
    }

    drawBeam(c, b) {
      const k = b.life / b.max;
      const x2 = b.x + b.dx * b.len;
      const y2 = b.y + b.dy * b.len;
      c.save();
      c.lineCap = "round";
      c.strokeStyle = `rgba(150,90,255,${0.45 * k})`;
      c.lineWidth = b.w * 1.8 * (0.7 + k * 0.3);
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(x2, y2);
      c.stroke();
      c.strokeStyle = `rgba(4,2,8,${0.95 * k})`;
      c.lineWidth = b.w * (0.6 + k * 0.4);
      c.stroke();
      c.strokeStyle = `rgba(230,210,255,${0.9 * k})`;
      c.lineWidth = 2;
      c.beginPath();
      const n = 18;
      const nx = -b.dy;
      const ny = b.dx;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * b.len;
        const off = (Math.random() - 0.5) * b.w * 0.5;
        const px = b.x + b.dx * u + nx * off;
        const py = b.y + b.dy * u + ny * off;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
      c.restore();
    }

    drawFx(c) {
      for (const f of this.fx) {
        const k = clamp(f.life / f.max, 0, 1);
        if (f.k === "shard") {
          c.save();
          c.globalAlpha = k;
          c.translate(f.x, f.y);
          c.rotate(f.rot);
          c.fillStyle = f.c;
          c.strokeStyle = f.rim;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(0, -f.s);
          c.lineTo(f.s * 0.6, 0);
          c.lineTo(0, f.s);
          c.lineTo(-f.s * 0.6, 0);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        } else if (f.k === "ring") {
          c.strokeStyle = f.c;
          c.globalAlpha = k;
          c.lineWidth = f.lw || 3;
          c.beginPath();
          c.ellipse(f.x, f.y, f.r, f.r * 0.6, 0, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
        } else if (f.k === "text") {
          c.globalAlpha = k;
          c.font = "800 14px 'Barlow Condensed', 'DM Sans', sans-serif";
          c.textAlign = "center";
          c.fillStyle = "#0a0710";
          c.fillText(f.t, f.x + 1, f.y + 1);
          c.fillStyle = f.c;
          c.fillText(f.t, f.x, f.y);
          c.globalAlpha = 1;
        } else if (f.k === "slash") {
          const p = 1 - k;
          c.save();
          c.translate(f.x, f.y);
          c.rotate(f.a);
          c.globalAlpha = k;
          const a0 = -1.2 * f.flip;
          const a1 = a0 + 2.4 * f.flip * Math.min(1, p * 2.2);
          c.lineCap = "round";
          c.strokeStyle = "rgba(160,100,255,.55)";
          c.lineWidth = 16;
          c.beginPath();
          c.arc(0, 0, 70, Math.min(a0, a1), Math.max(a0, a1));
          c.stroke();
          c.strokeStyle = "#07050c";
          c.lineWidth = 8;
          c.stroke();
          c.strokeStyle = "rgba(240,230,255,.85)";
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(0, 0, 74, Math.min(a0, a1), Math.max(a0, a1));
          c.stroke();
          c.restore();
        } else if (f.k === "spark") {
          c.fillStyle = f.c;
          c.globalAlpha = k;
          c.fillRect(f.x - 1.5, f.y - 1.5, 3, 3);
          c.globalAlpha = 1;
        }
      }
    }

    drawDust(c) {
      const hm = this.world === "hueco";
      c.fillStyle = hm ? "rgba(255,255,255,.55)" : "rgba(235,230,255,.4)";
      for (const d of this.dust) {
        d.x += (d.v / this.w) * 0.016;
        d.y += Math.sin(this.time + d.v) * 0.0003;
        if (d.x > 1) d.x -= 1;
        const x = ((d.x * this.w - (this.cam.x * 0.15) % this.w) + this.w * 2) % this.w;
        const y = ((d.y * this.h - (this.cam.y * 0.15) % this.h) + this.h * 2) % this.h;
        c.fillRect(x, y, d.s, d.s);
      }
    }

    drawJoy(c) {
      const j = this.joy;
      c.strokeStyle = "rgba(200,170,255,.5)";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(j.x, j.y, 50, 0, TAU);
      c.stroke();
      const l = Math.hypot(j.dx, j.dy);
      const f = l > 50 ? 50 / l : 1;
      c.fillStyle = "rgba(20,10,35,.7)";
      c.beginPath();
      c.arc(j.x + j.dx * f, j.y + j.dy * f, 22, 0, TAU);
      c.fill();
      c.stroke();
    }

    drawTransition(c) {
      const tr = this.transition;
      const u = tr.t / tr.dur;
      const { w, h } = this;
      // a huge Garganta tears across the screen, swallows everything, then releases you
      const open = u < 0.5 ? easeOut(u / 0.5) : 1 - easeOut((u - 0.5) / 0.5);
      const W = open * w * 1.6;
      const H = h * 1.3;
      const r = mulberry32(99);
      c.save();
      c.fillStyle = `rgba(120,60,220,${0.35 * open})`;
      c.fillRect(0, 0, w, h);
      c.beginPath();
      const N = 22;
      for (let i = 0; i <= N; i++) {
        const v = i / N;
        const x = w / 2 - (W / 2) * Math.sin(Math.PI * v) * (0.7 + r() * 0.3);
        const y = h / 2 - H / 2 + v * H;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      for (let i = N; i >= 0; i--) {
        const v = i / N;
        c.lineTo(w / 2 + (W / 2) * Math.sin(Math.PI * v) * (0.7 + r() * 0.3), h / 2 - H / 2 + v * H);
      }
      c.closePath();
      c.fillStyle = "#020104";
      c.fill();
      c.strokeStyle = "rgba(190,150,255,.9)";
      c.lineWidth = 4;
      c.stroke();
      if (open > 0.6) {
        c.globalAlpha = (open - 0.6) / 0.4;
        c.textAlign = "center";
        c.fillStyle = "#d9c2ff";
        c.font = `900 ${Math.round(Math.min(w, 900) / 11)}px 'Barlow Condensed', 'DM Sans', sans-serif`;
        c.fillText(tr.to === "hueco" ? "HUECO MUNDO" : "DE NORMALE WERELD", w / 2, h / 2);
        c.font = "600 16px 'DM Sans', sans-serif";
        c.fillStyle = "#a993d0";
        c.fillText(tr.to === "hueco" ? "Zain stapt door de Garganta…" : "De Garganta brengt Zain terug…", w / 2, h / 2 + 36);
      }
      c.restore();
    }
  }

  // ---------- Overlay mount / unmount ----------
  let game = null;
  let overlay = null;

  function openZain() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "zain-overlay";
    overlay.dataset.mode = "intro";
    overlay.dataset.world = "normal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Zain: Hueco Mundo");
    overlay.innerHTML = `
      <canvas class="zh-canvas" aria-label="Hueco Mundo. Beweeg met WASD of de pijltjestoetsen, Q en E voor Zains twee skills."></canvas>

      <div class="zh-hud zh-top">
        <div class="zh-who">
          <svg viewBox="0 0 150 140" aria-hidden="true">${window.ZAIN_CARD_SVG}</svg>
          <div class="zh-bars">
            <div class="zh-name">ZAIN <small>· Black Dimension · <span data-world>Normale wereld</span></small></div>
            <div class="zh-bar"><span data-hp></span><em data-hp-text></em></div>
          </div>
        </div>
        <div class="zh-stats">
          <div><b data-dist>0 m</b><span>Afstand</span></div>
          <div><b data-goal>120 m</b><span data-goal-label>Garganta</span></div>
          <div><b data-kills>0</b><span>Hollows</span></div>
          <div><b data-power>×1.00</b><span>Hollow-kracht</span></div>
        </div>
        <div class="zh-actions">
          <button type="button" data-act="mute" aria-label="Geluid uit">🔊</button>
          <button type="button" data-act="pause">Pauze</button>
          <button type="button" data-act="close" aria-label="Terug naar Crossy Worlds">✕</button>
        </div>
      </div>

      <div class="zh-banner" data-banner aria-live="polite"></div>

      <div class="zh-hud zh-skills">
        <button type="button" class="zh-skill" data-skill="q" title="Zwarte Cero (Q / linkermuisknop)">
          <span class="zh-skill-key">Q</span>
          <span class="zh-skill-icon">◉</span>
          <span class="zh-skill-name">Zwarte Cero</span>
          <span class="zh-skill-cd"></span>
        </button>
        <button type="button" class="zh-skill" data-skill="e" title="Dimensiescheur (E / rechtermuisknop)">
          <span class="zh-skill-key">E</span>
          <span class="zh-skill-icon">✦</span>
          <span class="zh-skill-name">Dimensiescheur</span>
          <span class="zh-skill-cd"></span>
        </button>
      </div>

      <div class="zh-panel zh-intro">
        <svg class="zh-portrait" viewBox="0 0 150 140" aria-hidden="true">${window.ZAIN_CARD_SVG}</svg>
        <p class="zh-eyebrow">NIEUW PERSONAGE · HUECO MUNDO</p>
        <h2>Zain</h2>
        <p class="zh-lead">Zain draagt de kracht van de zwarte dimensie. In de witte woestijn scheuren Gargantas de lucht open en hollows vallen eruit. Elke hollow die je verslaat maakt de volgende sterker, en ze komen met steeds meer tegelijk. Haal 120 m en stap door de grote Garganta naar Hueco Mundo. Daar versla je hollows om terug te kunnen.</p>
        <div class="zh-skill-cards">
          <div><b>Q · Zwarte Cero</b><span>Laadt een zwarte cero op en vuurt een lange straal die door alle hollows heen gaat.</span></div>
          <div><b>E · Dimensiescheur</b><span>Scheurt een stukje zwarte dimensie open: hollows worden naar binnen gezogen, vermalen en weggeblazen.</span></div>
        </div>
        <ul class="zh-controls">
          <li><kbd>WASD</kbd> / <kbd>←↑↓→</kbd> bewegen · telefoon: sleep om te bewegen</li>
          <li><b>Zwarte Snede</b> slaat automatisch naar de dichtstbijzijnde hollow</li>
          <li><kbd>Q</kbd> / <kbd>E</kbd> of muisklik links / rechts richt op je muis · <kbd>M</kbd> geluid</li>
          <li><span class="zh-green">● groene reiatsu</span> van verslagen hollows geneest je</li>
        </ul>
        <p class="zh-best" data-best></p>
        <div class="zh-row">
          <button type="button" class="zh-primary" data-act="start">Open de Garganta</button>
          <button type="button" class="zh-ghost" data-act="close">Terug naar Crossy Worlds</button>
        </div>
      </div>

      <div class="zh-panel zh-paused">
        <h2>Pauze</h2>
        <div class="zh-row">
          <button type="button" class="zh-primary" data-act="resume">Verder</button>
          <button type="button" class="zh-ghost" data-act="close">Terug naar Crossy Worlds</button>
        </div>
      </div>

      <div class="zh-panel zh-over">
        <p class="zh-eyebrow">ZAIN IS VERSLAGEN</p>
        <h2>De hollows waren te sterk</h2>
        <div class="zh-over-stats" data-over-stats></div>
        <p class="zh-best" data-over-best></p>
        <div class="zh-row">
          <button type="button" class="zh-primary" data-act="retry">Opnieuw</button>
          <button type="button" class="zh-ghost" data-act="close">Terug naar Crossy Worlds</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.documentElement.classList.add("zain-open");
    game = new ZainGame(overlay);
    overlay.querySelector("[data-act=start]").focus();
  }

  function closeZain() {
    if (!overlay) return;
    game?.destroy();
    game = null;
    overlay.remove();
    overlay = null;
    document.documentElement.classList.remove("zain-open");
  }

  window.addEventListener("zain:open", openZain);
  // Deep link: /minigames#zain opens the map directly
  if (location.hash === "#zain") {
    const tryOpen = () => (document.body ? openZain() : setTimeout(tryOpen, 50));
    setTimeout(tryOpen, 300);
  }
})();
