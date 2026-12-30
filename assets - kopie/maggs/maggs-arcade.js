// Maggs · Neon Arcade — de speelbare open map van Maggs.
// Opent via het `maggs:open` event (zie maggs-game-boot.js), net als de andere open-map-characters.
// Je bestuurt de echte 3D-Maggs (zelfde model/animaties als de intro): verzamel sterren, spring over glitch-orbs,
// pak hartjes en houd je combo vast. Geen build-stap, alleen three.js uit assets/maggs/vendor.
import * as THREE from './vendor/three.module.min.js';
import { createMaggs } from './maggs-character.js';
import { EventDirector } from './maggs-events.js';
import { CLIPS, IDENTITY_CTX, airPose, landPose, clamp, lerp, sstep } from './maggs-animations.js';

const BEST_KEY = 'cw-maggs-best-v1';
const HALF = 9;              // arena is 18 x 18 m
const SPEED = 5.2;           // m/s
const JUMP_V = 6.4, GRAV = 19;
const START_TIME = 60, TIME_CAP = 90, STAR_TIME = 2;
const MAX_HEARTS = 3;

const readBest = () => { try { const v = JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); return { score: +v.score || 0, stars: +v.stars || 0 }; } catch (e) { return { score: 0, stars: 0 }; } };
const writeBest = (b) => { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { } };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ------------------------------------------------------------------ audio (tiny synth, no assets) */
class Sfx {
  constructor() { this.ctx = null; this.on = true; }
  ensure() {
    if (this.ctx) return this.ctx;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.on = false; }
    return this.ctx;
  }
  tone(f0, f1, dur, type = 'sine', vol = 0.06, delay = 0) {
    if (!this.on) return; const c = this.ensure(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  star(combo) { const b = 660 * Math.pow(1.0595, Math.min(combo, 8) * 2); this.tone(b, b * 1.5, 0.14, 'triangle', 0.07); this.tone(b * 1.5, b * 2, 0.12, 'triangle', 0.05, 0.07); }
  jump() { this.tone(300, 620, 0.16, 'square', 0.035); }
  hurt() { this.tone(260, 70, 0.35, 'sawtooth', 0.07); }
  heart() { this.tone(520, 780, 0.12, 'sine', 0.07); this.tone(780, 1040, 0.16, 'sine', 0.06, 0.1); }
  warn() { this.tone(880, 880, 0.08, 'square', 0.04); this.tone(880, 880, 0.08, 'square', 0.04, 0.14); }
  laser() { this.tone(1400, 200, 0.25, 'sawtooth', 0.05); }
  boom() { this.tone(130, 40, 0.3, 'sawtooth', 0.08); }
  end(good) { (good ? [523, 659, 784, 1046] : [392, 330, 262]).forEach((f, i) => this.tone(f, f, 0.2, 'triangle', 0.06, i * 0.13)); }
  close() { try { this.ctx && this.ctx.close(); } catch (e) { } this.ctx = null; }
}

/* ------------------------------------------------------------------ textures / shapes */
function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const n = 8, s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? '#2b1f4d' : '#3a2a66'; g.fillRect(x * s, y * s, s, s); }
  g.strokeStyle = 'rgba(255,120,190,.55)'; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  g.fillStyle = 'rgba(80,230,240,.5)';
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) g.fillRect(x * s - 3, y * s - 3, 6, 6);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(HALF * 2 / 4.5, HALF * 2 / 4.5);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function starShape(R = 0.5, r = 0.23) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); return s;
}
function heartShape() {
  const s = new THREE.Shape(); s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.62, -0.02, -0.5, 0.46, -0.2, 0.44); s.bezierCurveTo(-0.08, 0.43, 0, 0.34, 0, 0.26);
  s.bezierCurveTo(0, 0.34, 0.08, 0.43, 0.2, 0.44); s.bezierCurveTo(0.5, 0.46, 0.62, -0.02, 0, -0.42); return s;
}

/* ------------------------------------------------------------------ DOM */
const CSS = `
html.mg-open, html.mg-open body { overflow: hidden; }
.mg-overlay { position: fixed; inset: 0; z-index: 9999; background: #150f26; color: #fff; font-family: "DM Sans", system-ui, sans-serif; user-select: none; -webkit-user-select: none; touch-action: none; -webkit-tap-highlight-color: transparent; overflow: hidden; }
.mg-overlay button { font: inherit; cursor: pointer; }
.mg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.mg-hud { z-index: 5; position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: max(12px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 0 max(14px, env(safe-area-inset-left)); pointer-events: none; }
.mg-pill { background: rgba(21,15,38,.72); border: 2px solid rgba(255,140,200,.55); border-radius: 16px; padding: 8px 14px; backdrop-filter: blur(6px); display: flex; gap: 14px; align-items: center; font-weight: 800; letter-spacing: .02em; }
.mg-pill small { display: block; font-size: 10px; font-weight: 700; opacity: .65; letter-spacing: .12em; }
.mg-pill b { font-size: 22px; line-height: 1; font-variant-numeric: tabular-nums; }
.mg-hearts { font-size: 24px; letter-spacing: 3px; color: #ff5c93; text-shadow: 0 0 10px rgba(255,92,147,.6); } .mg-hearts i { font-style: normal; opacity: .22; filter: grayscale(1); } .mg-hearts i.on { opacity: 1; filter: none; }
.mg-time b.low { color: #ff6b6b; animation: mg-blink .5s steps(2) infinite; } @keyframes mg-blink { 50% { opacity: .35; } }
.mg-event { position: absolute; left: 50%; top: 76px; transform: translateX(-50%); width: min(420px, 90vw); text-align: center; pointer-events: none; z-index: 4; }
.mg-event[hidden], .mg-evmod[hidden] { display: none; }
.mg-evname { font-weight: 900; letter-spacing: .04em; color: #ffe27a; text-shadow: 0 2px 0 #7a3a8c; font-size: 15px; }
.mg-evsub { font-size: 12px; color: #e6dcff; opacity: .9; margin: 2px 0 5px; }
.mg-evbar { height: 6px; border-radius: 4px; background: rgba(255,255,255,.18); overflow: hidden; } .mg-evbar i { display: block; height: 100%; width: 100%; background: linear-gradient(90deg, #ff6fa6, #ffe27a); }
.mg-evmod { margin-top: 6px; font-weight: 900; font-size: 15px; color: #fff; background: rgba(226,64,107,.85); border-radius: 10px; padding: 4px 10px; display: inline-block; }
.mg-toast { position: absolute; left: 50%; top: 32%; transform: translate(-50%, 0) scale(.9); text-align: center; pointer-events: none; opacity: 0; transition: opacity .25s, transform .25s; z-index: 4; width: min(520px, 92vw); }
.mg-toast.on { opacity: 1; transform: translate(-50%, 0) scale(1); }
.mg-toast b { display: block; font-size: 30px; font-weight: 900; color: #ffe27a; text-shadow: 0 3px 0 #7a3a8c, 0 0 22px rgba(255,226,122,.6); } .mg-toast span { display: block; margin-top: 6px; font-size: 15px; color: #fff; background: rgba(21,15,38,.7); border-radius: 10px; padding: 6px 12px; }
.mg-combo { position: absolute; left: 50%; top: 150px; transform: translateX(-50%); font-weight: 900; font-size: 26px; color: #ffe27a; text-shadow: 0 2px 0 #7a3a8c, 0 0 18px rgba(255,226,122,.7); pointer-events: none; opacity: 0; transition: opacity .2s, transform .2s; }
.mg-combo.on { opacity: 1; transform: translateX(-50%) scale(1.12); }
.mg-exit { white-space: nowrap; pointer-events: auto; background: rgba(21,15,38,.72); color: #fff; border: 2px solid rgba(255,255,255,.35); border-radius: 14px; padding: 10px 14px; font-weight: 800; }
.mg-exit:hover, .mg-exit:focus-visible { background: #ff5c93; border-color: #ff5c93; outline: none; }
.mg-panel { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 40%, rgba(70,30,110,.55), rgba(10,6,22,.86)); padding: 16px; }
.mg-panel[hidden] { display: none; }
.mg-card { width: min(460px, 100%); background: linear-gradient(180deg, #2c1f4f, #1b1233); border: 3px solid #ff8cc8; border-radius: 22px; padding: 22px 22px 20px; text-align: center; box-shadow: 0 18px 60px rgba(0,0,0,.55), 0 0 0 6px rgba(31,147,168,.35); }
.mg-card h2 { margin: 2px 0 4px; font-size: 28px; letter-spacing: .01em; } .mg-card h2 span { color: #ff7fb2; }
.mg-card p { margin: 6px 0; color: #e6dcff; line-height: 1.45; font-size: 15px; }
.mg-card ul { list-style: none; padding: 0; margin: 12px 0; display: grid; gap: 6px; text-align: left; font-size: 14px; color: #f1eaff; } .mg-card li { background: rgba(255,255,255,.07); border-radius: 10px; padding: 7px 10px; }
.mg-big { font-size: 46px; font-weight: 900; color: #ffe27a; text-shadow: 0 3px 0 #7a3a8c; margin: 4px 0; font-variant-numeric: tabular-nums; }
.mg-stats { display: flex; justify-content: center; gap: 18px; margin: 6px 0 10px; color: #ffd0e6; font-weight: 700; }
.mg-btn { display: inline-block; margin: 6px 4px 0; border: 0; border-radius: 14px; padding: 13px 24px; font-weight: 900; font-size: 16px; letter-spacing: .03em; color: #fff; background: linear-gradient(180deg, #ff6fa6, #e2406b); box-shadow: 0 4px 0 #8a1f45; }
.mg-btn:hover, .mg-btn:focus-visible { filter: brightness(1.1); outline: 3px solid #fff7; } .mg-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 #8a1f45; }
.mg-btn.alt { background: linear-gradient(180deg, #3bb8cc, #1f93a8); box-shadow: 0 4px 0 #0f5f6f; }
.mg-new { color: #ffe27a; font-weight: 900; letter-spacing: .1em; font-size: 13px; }
.mg-touch { position: absolute; inset: 0; pointer-events: none; display: none; }
.mg-touch.on { display: block; }
.mg-stick { position: absolute; width: 130px; height: 130px; margin: -65px 0 0 -65px; border-radius: 50%; background: rgba(255,255,255,.12); border: 3px solid rgba(255,255,255,.4); display: none; }
.mg-stick i { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%; background: rgba(255,140,200,.85); border: 3px solid #fff; }
.mg-jump { position: absolute; right: max(22px, env(safe-area-inset-right)); bottom: max(26px, env(safe-area-inset-bottom)); width: 92px; height: 92px; border-radius: 50%; border: 4px solid #fff; background: rgba(226,64,107,.88); color: #fff; font-weight: 900; font-size: 15px; pointer-events: auto; touch-action: none; }
.mg-jump:active { transform: scale(.94); }
.mg-hint { position: absolute; left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%); font-size: 13px; color: #d9ccff; opacity: .8; pointer-events: none; white-space: nowrap; }
@media (max-width: 640px) { .mg-exit { padding: 8px 11px; font-size: 13px; } .mg-pill { padding: 6px 10px; gap: 10px; } .mg-pill b { font-size: 18px; } .mg-hint { display: none; } .mg-card h2 { font-size: 24px; } }
`;

/* ------------------------------------------------------------------ game */
class MaggsArcade {
  constructor(host) {
    this.host = host; this.sfx = new Sfx();
    this.keys = new Set(); this.pad = { x: 0, y: 0 }; this.jumpQueued = false;
    this.state = 'ready'; // ready | play | pause | over
    this.raf = 0; this.last = 0; this.destroyed = false; this.t = 0;
    this.best = readBest();
    this.orbsPaused = false; this.gy = 0; this.buildDom(); this.buildScene(); this.events = new EventDirector(this); this.bindInput(); this.reset(); this.resize();
    this.showReady();
    this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }

  /* ---- dom */
  buildDom() {
    const o = this.el = document.createElement('div'); o.className = 'mg-overlay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Maggs · Neon Arcade');
    o.innerHTML = `
      <canvas class="mg-canvas"></canvas>
      <div class="mg-hud">
        <div class="mg-pill"><div><small>HARTJES</small><span class="mg-hearts"></span></div><div><small>STERREN</small><b class="mg-stars">0</b></div></div>
        <div class="mg-pill"><div class="mg-time"><small>TIJD</small><b class="mg-timev">60</b></div><div><small>SCORE</small><b class="mg-score">0</b></div></div>
        <button type="button" class="mg-exit" aria-label="Sluiten">✕ Sluiten</button>
      </div>
      <div class="mg-event" hidden><div class="mg-evname"></div><div class="mg-evsub"></div><div class="mg-evbar"><i></i></div><div class="mg-evmod" hidden></div></div>
      <div class="mg-toast"><b></b><span></span></div>
      <div class="mg-combo"></div>
      <div class="mg-hint">Pijltjes / WASD = lopen · Spatie = springen · Esc = pauze</div>
      <div class="mg-touch"><div class="mg-stick"><i></i></div><button type="button" class="mg-jump">SPRING</button></div>
      <div class="mg-panel mg-ready"><div class="mg-card">
        <p class="mg-new">MAGGS · NEON ARCADE</p>
        <h2>Verzamel de <span>sterren!</span></h2>
        <p>Maggs is in de arcade beland. Pak zoveel mogelijk sterren voordat de tijd om is.</p>
        <ul><li>⭐ Elke ster geeft punten en extra tijd. Snel achter elkaar = combo!</li><li>🟣 Spring (Spatie) over de glitch-orbs, anders verlies je een hartje.</li><li>💗 Pak hartjes om er weer bij te krijgen.</li><li>⚡ Soms start er een random EVENT (muren, lasers, instortende vloer, chaos…). Overleef het voor bonus!</li></ul>
        <div class="mg-stats"><span>Beste score: <b class="mg-bestv">0</b></span></div>
        <button type="button" class="mg-btn mg-go">START · Spatie</button>
      </div></div>
      <div class="mg-panel mg-pause" hidden><div class="mg-card"><h2>Pauze</h2>
        <button type="button" class="mg-btn mg-resume">Verder</button><button type="button" class="mg-btn alt mg-quit">Stoppen</button></div></div>
      <div class="mg-panel mg-over" hidden><div class="mg-card">
        <p class="mg-new mg-newbest" hidden>★ NIEUW RECORD ★</p>
        <h2 class="mg-overtitle">Tijd om!</h2>
        <div class="mg-big mg-overscore">0</div>
        <div class="mg-stats"><span>⭐ <b class="mg-overstars">0</b></span><span>Beste: <b class="mg-overbest">0</b></span></div>
        <button type="button" class="mg-btn mg-again">Nog een keer</button><button type="button" class="mg-btn alt mg-quit">Sluiten</button>
      </div></div>`;
    document.body.appendChild(o);
    document.documentElement.classList.add('mg-open');
    const q = (s) => o.querySelector(s); this.q = q;
    this.dom = { hearts: q('.mg-hearts'), stars: q('.mg-stars'), time: q('.mg-time b'), score: q('.mg-score'), combo: q('.mg-combo'), ready: q('.mg-ready'), pause: q('.mg-pause'), over: q('.mg-over'), touch: q('.mg-touch'), stick: q('.mg-stick'), knob: q('.mg-stick i') };
    if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) { this.dom.touch.classList.add('on'); q('.mg-hint').hidden = true; }
    q('.mg-exit').onclick = () => this.exit();
    q('.mg-go').onclick = () => this.start();
    q('.mg-resume').onclick = () => this.setPause(false);
    o.querySelectorAll('.mg-quit').forEach((b) => (b.onclick = () => this.exit()));
    q('.mg-again').onclick = () => this.start();
  }

  /* ---- 3D scene */
  buildScene() {
    const canvas = this.canvas = this.q('.mg-canvas');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x150f26); s.fog = new THREE.Fog(0x150f26, 18, 44);
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 80); this.cam.position.set(0, 10.3, 8.3);
    s.add(new THREE.HemisphereLight(0xdfe8ff, 0x6a3a7a, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-4, 9, 6); s.add(key);
    const rim = new THREE.DirectionalLight(0xff9ed0, 1.2); rim.position.set(5, 4, -6); s.add(rim);

    const floor = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshBasicMaterial({ map: floorTexture() }));
    floor.rotation.x = -Math.PI / 2; s.add(floor);
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: 0x1b1233 }));
    outside.rotation.x = -Math.PI / 2; outside.position.y = -0.02; s.add(outside);
    // neon rails
    const railMat = (c) => new THREE.MeshBasicMaterial({ color: c });
    [[0, -HALF - 0.15, HALF * 2 + 0.6, 0.3, 0xff5c93], [0, HALF + 0.15, HALF * 2 + 0.6, 0.3, 0x3bd0e6]].forEach(([x, z, w, d, c]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), railMat(c)); m.position.set(x, 0.17, z); s.add(m); });
    [[-HALF - 0.15, 0xffe27a], [HALF + 0.15, 0xb06cff]].forEach(([x, c]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, HALF * 2), railMat(c)); m.position.set(x, 0.17, 0); s.add(m); });
    // corner pylons
    for (const [x, z, c] of [[-1, -1, 0xff5c93], [1, -1, 0xffe27a], [-1, 1, 0x3bd0e6], [1, 1, 0xb06cff]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.4, 12), railMat(c)); p.position.set(x * (HALF + 0.15), 1.2, z * (HALF + 0.15)); s.add(p);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), railMat(0xffffff)); cap.position.set(p.position.x, 2.5, p.position.z); s.add(cap);
    }

    this.shadowGeo = new THREE.CircleGeometry(1, 20); this.shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false });
    this.maggs = createMaggs(); s.add(this.maggs.root); this.maggs.place({ x: 0, y: 0, z: 0, yaw: 0, scale: 1 });
    this.maggsShadow = this.shadow(0.42); s.add(this.maggsShadow);

    this.starGeo = new THREE.ExtrudeGeometry(starShape(), { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); this.starGeo.center();
    this.starMat = new THREE.MeshBasicMaterial({ color: 0xffd93a });
    this.starEdge = new THREE.MeshBasicMaterial({ color: 0xb36a00, side: THREE.BackSide });
    this.heartGeo = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); this.heartGeo.center();
    this.heartMat = new THREE.MeshBasicMaterial({ color: 0xff5c93 });
    this.orbGeo = new THREE.SphereGeometry(0.42, 20, 14); this.orbMat = new THREE.MeshBasicMaterial({ color: 0xc23bff });
    this.orbCore = new THREE.SphereGeometry(0.26, 14, 10); this.orbCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.ringGeo = new THREE.TorusGeometry(0.6, 0.05, 8, 28); this.ringMat = new THREE.MeshBasicMaterial({ color: 0x3bd0e6 });
    this.stars = []; this.orbs = []; this.hearts = [];
  }
  shadow(r) { const m = new THREE.Mesh(this.shadowGeo, this.shadowMat); m.scale.set(r, 1, r); m.position.y = 0.012; return m; }

  /* ---- input */
  bindInput() {
    const GAME = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'Escape', 'ShiftLeft', 'ShiftRight']);
    this.onKey = (e) => {
      if (this.destroyed) return;
      const down = e.type === 'keydown';
      // keep the page behind the overlay (lane game, carousel, intro hook) from ever seeing these keys
      if (GAME.has(e.code) || e.key === ' ') { e.stopImmediatePropagation(); if (e.target.tagName !== 'BUTTON' || e.code !== 'Enter') e.preventDefault(); } else return;
      const code = e.key === ' ' ? 'Space' : e.code;
      if (down) {
        if (e.repeat && code !== 'Space') { this.keys.add(code); return; }
        this.keys.add(code);
        if (code === 'Escape') { if (this.state === 'play') this.setPause(true); else if (this.state === 'pause') this.setPause(false); else this.exit(); }
        else if (code === 'Space' || code === 'Enter') {
          if (this.state === 'ready' || this.state === 'over') { if (!e.repeat) this.start(); }
          else if (this.state === 'play' && code === 'Space') this.jumpQueued = true;
          else if (this.state === 'pause' && code === 'Enter') this.setPause(false);
        }
      } else this.keys.delete(code);
    };
    for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, this.onKey, true);
    this.onBlur = () => { this.keys.clear(); this.pad = { x: 0, y: 0 }; if (this.state === 'play') this.setPause(true); };
    window.addEventListener('blur', this.onBlur);
    this.onResize = () => this.resize(); window.addEventListener('resize', this.onResize);

    // touch: floating stick on the left half, jump button on the right
    const t = this.dom.touch, stick = this.dom.stick, knob = this.dom.knob; let id = null, cx = 0, cy = 0;
    const set = (x, y) => { let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy), m = 55; if (d > m) { dx = dx / d * m; dy = dy / d * m; } knob.style.transform = `translate(${dx}px,${dy}px)`; const n = Math.hypot(dx, dy) / m; this.pad = n < 0.18 ? { x: 0, y: 0 } : { x: dx / m, y: dy / m }; };
    this.onTouchDown = (e) => {
      if (this.state !== 'play' || e.target.closest('button') || id !== null || e.clientX > innerWidth * 0.6) return;
      id = e.pointerId; cx = e.clientX; cy = e.clientY; stick.style.display = 'block'; stick.style.left = cx + 'px'; stick.style.top = cy + 'px'; set(cx, cy);
    };
    this.onTouchMove = (e) => { if (e.pointerId === id) set(e.clientX, e.clientY); };
    this.onTouchUp = (e) => { if (e.pointerId !== id) return; id = null; stick.style.display = 'none'; knob.style.transform = ''; this.pad = { x: 0, y: 0 }; };
    this.el.addEventListener('pointerdown', this.onTouchDown); window.addEventListener('pointermove', this.onTouchMove); window.addEventListener('pointerup', this.onTouchUp); window.addEventListener('pointercancel', this.onTouchUp);
    this.q('.mg-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (this.state === 'play') this.jumpQueued = true; });
    void t;
  }

  resize() {
    const w = this.el.clientWidth || innerWidth, h = this.el.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 0.8 ? 52 : 38; this.cam.updateProjectionMatrix();
  }

  /* ---- state */
  reset() {
    const clear = (arr) => { for (const o of arr) this.scene.remove(o.mesh, o.sh); arr.length = 0; };
    clear(this.stars); clear(this.orbs); clear(this.hearts);
    Object.assign(this, { px: 0, pz: 0, vy: 0, py: 0, yaw: 0, air: false, airT: 0, landT: 0, runT: 0, moveV: 0, vx: 0, vz: 0, hearts_n: MAX_HEARTS, starsGot: 0, score: 0, combo: 0, comboT: 0, timeLeft: START_TIME, elapsed: 0, hurtT: 0, joyT: 0, spawnHeartT: 14, spawnOrbT: 9, cheer: 0, endClip: 'idle', endT: 0 });
    this.orbsPaused = false; this.gy = 0; this.supVx = 0; this.events.abort();
    this.maggs.resetSprings(); this.maggs.root.visible = true;
    this.placeMaggs(); this.updateHud();
  }
  start() {
    if (this.state === 'play') return;
    this.sfx.ensure(); this.reset();
    for (let i = 0; i < 5; i++) this.spawnStar();
    for (let i = 0; i < 3; i++) this.spawnOrb();
    const MA = window.MaggsArcade || {}; this.events.reset(MA.pendingEvent || 0); MA.pendingEvent = 0;
    this.state = 'play'; this.hide(this.dom.ready); this.hide(this.dom.over); this.hide(this.dom.pause); this.keys.clear(); this.jumpQueued = false;
    this.dom.combo.classList.remove('on');
  }
  hide(el) { el.hidden = true; } show(el) { el.hidden = false; }
  showReady() { this.q('.mg-bestv').textContent = this.best.score; this.show(this.dom.ready); setTimeout(() => this.q('.mg-go')?.focus({ preventScroll: true }), 30); }
  setPause(on) {
    if (this.state !== 'play' && this.state !== 'pause') return;
    this.state = on ? 'pause' : 'play'; on ? this.show(this.dom.pause) : this.hide(this.dom.pause);
    if (on) { this.pad = { x: 0, y: 0 }; this.keys.clear(); setTimeout(() => this.q('.mg-resume')?.focus({ preventScroll: true }), 30); }
  }
  finish(why) {
    this.events.abort(); if (this.py < 0) { this.py = 0; this.air = false; this.vy = 0; }
    this.state = 'over'; this.endT = 0; this.keys.clear(); this.pad = { x: 0, y: 0 };
    const isBest = this.score > this.best.score;
    if (isBest || this.starsGot > this.best.stars) { this.best = { score: Math.max(this.best.score, this.score), stars: Math.max(this.best.stars, this.starsGot) }; writeBest(this.best); }
    const good = this.score >= 150; this.endClip = good ? 'celebrate' : 'laugh';
    this.sfx.end(good);
    this.q('.mg-overtitle').textContent = why === 'hearts' ? 'Uit de glitch geknald!' : 'Tijd om!';
    this.q('.mg-overscore').textContent = this.score; this.q('.mg-overstars').textContent = this.starsGot; this.q('.mg-overbest').textContent = this.best.score;
    this.q('.mg-newbest').hidden = !(isBest && this.score > 0);
    this.maggs.root.visible = true;
    setTimeout(() => { if (this.state === 'over') { this.show(this.dom.over); this.q('.mg-again')?.focus({ preventScroll: true }); } }, 650);
  }

  /* ---- spawning */
  freeSpot(minFromPlayer = 2.5) {
    for (let i = 0; i < 30; i++) {
      const x = rnd(-HALF + 1, HALF - 1), z = rnd(-HALF + 1, HALF - 1);
      if (Math.hypot(x - this.px, z - this.pz) < minFromPlayer) continue;
      if (this.orbs.some((o) => Math.hypot(o.x - x, o.z - z) < 1.6)) continue;
      if (!this.events.placeable(x, z)) continue;
      return [x, z];
    } return [rnd(-6, 6), rnd(-6, 6)];
  }
  spawnStar() { const [x, z] = this.freeSpot(); const m = new THREE.Mesh(this.starGeo, this.starMat); const e = new THREE.Mesh(this.starGeo, this.starEdge); e.scale.setScalar(1.12); m.add(e); const sh = this.shadow(0.4); this.scene.add(m, sh); this.stars.push({ mesh: m, sh, x, z, ph: Math.random() * 6 }); }
  spawnHeart() { const [x, z] = this.freeSpot(); const m = new THREE.Mesh(this.heartGeo, this.heartMat); const sh = this.shadow(0.4); this.scene.add(m, sh); this.hearts.push({ mesh: m, sh, x, z, ph: Math.random() * 6, life: 12 }); }
  spawnOrb() {
    // appear at a wall, far from Maggs, travelling inwards
    let x, z; for (let i = 0; i < 12; i++) { const side = Math.floor(Math.random() * 4), a = rnd(-HALF + 1, HALF - 1); [x, z] = side < 2 ? [side ? HALF - 0.5 : -HALF + 0.5, a] : [a, side === 2 ? HALF - 0.5 : -HALF + 0.5]; if (Math.hypot(x - this.px, z - this.pz) > 6) break; }
    const ang = Math.atan2(-z, -x) + rnd(-0.6, 0.6), sp = 2.4 + Math.min(2.2, this.elapsed * 0.03) + Math.random() * 0.8;
    const m = new THREE.Mesh(this.orbGeo, this.orbMat); m.add(new THREE.Mesh(this.orbCore, this.orbCoreMat)); const ring = new THREE.Mesh(this.ringGeo, this.ringMat); ring.rotation.x = Math.PI / 2.4; m.add(ring);
    const sh = this.shadow(0.5); this.scene.add(m, sh); this.orbs.push({ mesh: m, ring, sh, x, z, vx: Math.cos(ang) * sp, vz: Math.sin(ang) * sp, ph: Math.random() * 6 });
  }

  /* ---- update */
  placeMaggs() { this.maggs.place({ x: this.px, y: this.air ? 0 : this.py, z: this.pz, yaw: this.yaw, scale: 1 }); }

  inputVec() {
    let x = this.pad.x, z = this.pad.y; const k = this.keys;
    if (k.has('ArrowLeft') || k.has('KeyA')) x -= 1; if (k.has('ArrowRight') || k.has('KeyD')) x += 1;
    if (k.has('ArrowUp') || k.has('KeyW')) z -= 1; if (k.has('ArrowDown') || k.has('KeyS')) z += 1;
    const d = Math.hypot(x, z); if (d > 1) { x /= d; z /= d; } return [x, z];
  }

  step(dt) {
    const ev = this.events, m = ev.mods;
    this.elapsed += dt; if (!ev.active) this.timeLeft -= dt;       // tijdens een event staat de klok stil
    // movement with a little acceleration so it feels smooth (modifiers uit Chaos Roulette: omgekeerd, ijs, turbo, wind…)
    let [ix, iz] = this.inputVec(); if (m.invert) { ix = -ix; iz = -iz; }
    const run = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) ? 1.25 : 1, sp = SPEED * run * m.speed;
    const tx = ix * sp + m.windx, tz = iz * sp + m.windz, a = 1 - Math.exp(-dt * (ix || iz ? 14 : 18) * m.grip);
    this.vx = lerp(this.vx, tx, a); this.vz = lerp(this.vz, tz, a);
    this.px += (this.vx + this.supVx) * dt; this.pz += this.vz * dt;      // supVx: meegevoerd door een bewegend blok
    this.px = clamp(this.px, -HALF + 0.45, HALF - 0.45); this.pz = clamp(this.pz, -HALF + 0.45, HALF - 0.45);
    const rx = this.vx - m.windx, rz = this.vz - m.windz; this.moveV = Math.hypot(rx, rz);
    if (this.moveV > 0.4) { const ty = Math.atan2(rx, rz); let d = ty - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * (1 - Math.exp(-dt * 16)); }
    // events: gevaren bewegen, muren duwen Maggs weg (bestaande clamp/physics blijven leidend)
    ev.update(dt); ev.collide();
    this.px = clamp(this.px, -HALF + 0.45, HALF - 0.45); this.pz = clamp(this.pz, -HALF + 0.45, HALF - 0.45);
    // vloer onder Maggs: 0 normaal, -Infinity als de vloer weg is, bovenkant van een blok als ze erop staat
    let g = ev.ground(this.px, this.pz, this.py); this.gy = g.y;
    if (this.jumpQueued && !this.air && this.gy > -1) { this.air = true; this.vy = JUMP_V * m.jump; this.airT = 0; this.sfx.jump(); }
    this.jumpQueued = false;
    if (this.air) {
      this.airT += dt; this.vy -= GRAV * m.grav * dt; this.py += this.vy * dt;
      if (this.vy <= 0 && this.py <= this.gy) { this.py = this.gy; this.vy = 0; this.air = false; this.landT = 0.0001; }
    } else if (this.gy < this.py - 0.05) { this.air = true; this.vy = 0; this.airT = 0.3; }      // vloer weg of blok weggereden: vallen
    else { this.py = this.gy; if (this.landT > 0) { this.landT += dt; if (this.landT > 0.28) this.landT = 0; } }
    this.supVx = !this.air ? g.vx : 0;
    if (this.py < -7) ev.fell();                                                                 // van de map gevallen
    this.runT += dt * (0.4 + this.moveV * 0.19);
    this.hurtT = Math.max(0, this.hurtT - dt); this.joyT = Math.max(0, this.joyT - dt);
    this.comboT = Math.max(0, this.comboT - dt); if (!this.comboT && this.combo) { this.combo = 0; this.dom.combo.classList.remove('on'); }

    // stars
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      if (Math.hypot(s.x - this.px, s.z - this.pz) < 0.85 && this.py < 1.3) {
        this.combo = this.comboT > 0 ? Math.min(5, this.combo + 1) : 1; this.comboT = 3;
        this.score += 10 * this.combo; this.starsGot++; this.timeLeft = Math.min(TIME_CAP, this.timeLeft + STAR_TIME); this.joyT = 0.7;
        this.sfx.star(this.combo); this.scene.remove(s.mesh, s.sh); this.stars.splice(i, 1); this.spawnStar();
        this.dom.combo.textContent = this.combo > 1 ? `COMBO ×${this.combo}` : ''; this.dom.combo.classList.toggle('on', this.combo > 1);
      }
    }
    // hearts
    this.spawnHeartT -= dt;
    if (this.spawnHeartT <= 0) { this.spawnHeartT = 16; if (this.hearts_n < MAX_HEARTS && !this.hearts.length) this.spawnHeart(); }
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i]; h.life -= dt;
      if (Math.hypot(h.x - this.px, h.z - this.pz) < 0.85 && this.py < 1.3) { this.hearts_n = Math.min(MAX_HEARTS, this.hearts_n + 1); this.score += 5; this.sfx.heart(); this.joyT = 0.7; this.scene.remove(h.mesh, h.sh); this.hearts.splice(i, 1); }
      else if (h.life <= 0) { this.scene.remove(h.mesh, h.sh); this.hearts.splice(i, 1); }
    }
    // orbs
    if (!this.orbsPaused) { this.spawnOrbT -= dt; if (this.spawnOrbT <= 0 && this.orbs.length < 9) { this.spawnOrbT = 10; this.spawnOrb(); } }
    if (!this.orbsPaused) for (const o of this.orbs) {
      o.x += o.vx * dt; o.z += o.vz * dt;
      if (o.x < -HALF + 0.45) { o.x = -HALF + 0.45; o.vx = Math.abs(o.vx); } else if (o.x > HALF - 0.45) { o.x = HALF - 0.45; o.vx = -Math.abs(o.vx); }
      if (o.z < -HALF + 0.45) { o.z = -HALF + 0.45; o.vz = Math.abs(o.vz); } else if (o.z > HALF - 0.45) { o.z = HALF - 0.45; o.vz = -Math.abs(o.vz); }
      if (!this.hurtT && this.py < 0.5 && Math.hypot(o.x - this.px, o.z - this.pz) < 0.8) this.hit(o);
    }
    this.score = Math.max(0, this.score);
    if (this.hearts_n <= 0) this.finish('hearts'); else if (this.timeLeft <= 0) { this.timeLeft = 0; this.finish('time'); }
  }
  loseHeart() { this.hearts_n--; this.hurtT = 1.7; this.sfx.hurt(); this.combo = 0; this.comboT = 0; this.dom.combo.classList.remove('on'); }
  damage(fx, fz, kb = 9) {
    if (this.hurtT > 0) return false; this.loseHeart();
    if (kb) { const dx = this.px - fx, dz = this.pz - fz, d = Math.hypot(dx, dz) || 1; this.vx = dx / d * kb; this.vz = dz / d * kb; if (!this.air && this.py <= this.gy + 0.01) { this.air = true; this.vy = 3.2; this.airT = 0; } }
    return true;
  }
  hit(o) { if (this.damage(o.x, o.z)) { o.vx = -o.vx; o.vz = -o.vz; } }
  teleport(x, z) { this.px = x; this.pz = z; this.py = 0; this.vy = 0; this.vx = this.vz = 0; this.air = false; this.supVx = 0; }
  relocateStars(bad) {
    for (const arr of [this.stars, this.hearts]) for (const o of arr) if (bad(o.x, o.z)) { const [x, z] = this.freeSpot(1); o.x = x; o.z = z; }
  }
  forceEvent(n) { if (this.state === 'play') this.events.force(n); else window.MaggsArcade.pendingEvent = n; }

  /* ---- animation / render */
  pose(dt) {
    let p;
    if (this.state === 'over') { this.endT += dt; p = CLIPS[this.endClip](this.endT, IDENTITY_CTX); }
    else if (this.air) { p = airPose(clamp(this.airT / 0.32, 0, 1)); p.lift = this.py; if (this.hurtT > 1.2) p.expr = 'surprised'; }
    else if (this.landT > 0) p = landPose(this.landT / 0.28);
    else if (this.moveV > 0.6) { p = CLIPS.run(this.runT, IDENTITY_CTX); if (this.moveV < SPEED * 0.6) Object.assign(p, CLIPS.walk(this.runT * 1.6, IDENTITY_CTX), { expr: 'smile' }); }
    else p = CLIPS.idle(this.t, IDENTITY_CTX);
    if (this.state !== 'over') {
      if (this.hurtT > 1.2) p.expr = 'surprised'; else if (this.joyT > 0) p.expr = 'excited'; else if (this.timeLeft < 8 && !this.air) p.expr = 'effort';
    }
    const b = (this.t * 0.37) % 3.1; p.blink = b < 0.14 ? 1 - Math.abs(b - 0.07) / 0.07 : 0;
    return p;
  }

  frame(dt) {
    this.t += dt;
    if (this.state === 'play') this.step(dt);
    // pause keeps the pose frozen; ready/over keep animating
    const m = this.maggs;
    if (this.state !== 'pause') {
      this.placeMaggs();
      const p = this.pose(dt); m.apply(p); m.update(dt);
      m.root.visible = !(this.hurtT > 0 && Math.floor(this.t * 14) % 2 === 0 && this.state === 'play');
    }
    const gy = this.gy, over = Number.isFinite(gy); this.maggsShadow.visible = over; this.maggsShadow.position.set(this.px, (over ? gy : 0) + 0.012, this.pz); const sc = 0.42 * (1 - Math.min(0.5, Math.max(0, this.py - (over ? gy : 0)) * 0.35)); this.maggsShadow.scale.set(sc, 1, sc);
    for (const s of this.stars) { s.mesh.position.set(s.x, 0.85 + Math.sin(this.t * 3 + s.ph) * 0.12, s.z); s.mesh.rotation.y = this.t * 2 + s.ph; s.sh.position.set(s.x, 0.012, s.z); }
    for (const h of this.hearts) { const blink = h.life < 3 && Math.floor(this.t * 8) % 2 === 0; h.mesh.visible = !blink; h.mesh.position.set(h.x, 0.85 + Math.sin(this.t * 3 + h.ph) * 0.12, h.z); h.mesh.rotation.y = this.t * 2.2 + h.ph; h.mesh.scale.setScalar(1 + Math.sin(this.t * 6) * 0.08); h.sh.position.set(h.x, 0.012, h.z); }
    for (const o of this.orbs) { o.mesh.visible = o.sh.visible = !this.orbsPaused; o.mesh.position.set(o.x, 0.45 + Math.abs(Math.sin(this.t * 4 + o.ph)) * 0.08, o.z); o.ring.rotation.z = this.t * 3 + o.ph; o.sh.position.set(o.x, 0.012, o.z); }
    // camera follows gently, always keeping the arena in view
    const k = this.cam, aspect = k.aspect, dist = aspect < 0.8 ? 16 : 14;
    const fx = this.px * 0.4, fz = this.pz * 0.45, lift = this.events.camLift, hy = lerp(0.82, 1.02, lift), hz = lerp(0.66, 0.4, lift);   // bij muren meer van boven
    k.position.x = lerp(k.position.x, fx, 1 - Math.exp(-dt * 4)); k.position.y = dist * hy; k.position.z = lerp(k.position.z, fz + dist * hz, 1 - Math.exp(-dt * 4));
    k.lookAt(k.position.x * 0.9, 0.6, k.position.z - dist * hz - 0.4);
    this.updateHud();
    this.renderer.render(this.scene, k);
  }
  updateHud() {
    const d = this.dom, hs = []; for (let i = 0; i < MAX_HEARTS; i++) hs.push(`<i class="${i < this.hearts_n ? 'on' : ''}">♥</i>`);
    const hh = hs.join(''); if (d._h !== hh) { d.hearts.innerHTML = hh; d._h = hh; }
    d.stars.textContent = this.starsGot; d.score.textContent = this.score; const lab = this.events.active ? 'EVENT ⏸' : 'TIJD'; if (d._l !== lab) { d._l = lab; d.time.parentNode.querySelector('small').textContent = lab; }
    const tl = Math.ceil(Math.max(0, this.timeLeft)); if (d._t !== tl) { d._t = tl; d.time.textContent = tl; d.time.classList.toggle('low', tl <= 8); }
  }
  loop(now) {
    if (this.destroyed) return;
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016); this.last = now;
    try { this.frame(dt); } catch (err) { console.error('[Maggs arcade]', err); }
    this.raf = requestAnimationFrame(this.loop);
  }

  exit() { window.MaggsArcade && window.MaggsArcade.close(); }
  destroy() {
    if (this.destroyed) return; this.destroyed = true; cancelAnimationFrame(this.raf);
    for (const ev of ['keydown', 'keyup']) window.removeEventListener(ev, this.onKey, true);
    window.removeEventListener('blur', this.onBlur); window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onTouchMove); window.removeEventListener('pointerup', this.onTouchUp); window.removeEventListener('pointercancel', this.onTouchUp);
    this.sfx.close(); try { this.events.dispose(); } catch (e) { }
    try { this.maggs.dispose(); } catch (e) { }
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss();
    this.el.remove(); document.documentElement.classList.remove('mg-open');
  }
}

/* ------------------------------------------------------------------ public api */
let game = null;
function injectCss() { if (document.getElementById('mg-css')) return; const s = document.createElement('style'); s.id = 'mg-css'; s.textContent = CSS; document.head.appendChild(s); }

export function open() {
  if (game) return game;
  injectCss(); game = new MaggsArcade(document.body); window.MaggsArcade.game = game; return game;
}
export function close() {
  if (!game) return; const g = game; game = null; window.MaggsArcade.game = null; g.destroy();
}
