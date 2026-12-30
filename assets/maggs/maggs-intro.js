// Maggs · cinematic intro controller.
// Deterministic: every frame is a pure function of the timeline time `t`, so the sequence can be scrubbed (seek) and tested.
// Screen space: the viewport is [-W, W] x [-1, 1] world units at depth z = 0. The camera is fixed, the black curtain sits at
// z = 0 and Maggs stands in front of it at z = ZC. The curtain is a real 3D cloth with a rolled hem that her hands wrap around.
import * as THREE from './vendor/three.module.min.js';
import { createMaggs } from './maggs-character.js';
import * as A from './maggs-animations.js';
import { MAGGS_CONFIG as CFG } from './maggs-config.js';

const { P, mix, sstep, easeOut, easeInOut, seg, lerp, clamp, fist, openHand, peaceHand, squatLegs } = A;
const FOV = 22, ZC = 0.08, GZ = 0.04;
const D = 1 / Math.tan((FOV / 2) * Math.PI / 180);
const FLOOR = -0.84;
const HEM_TOP = 1.0;
const TAU = Math.PI * 2;
const SHOULDER_Y = 1.25, ARM_LEN = 0.627;

export const STATES = ['Idle', 'Reach', 'Grab', 'Peek', 'Laugh', 'Enter', 'Run', 'Brake', 'Crouch', 'Jump', 'Hang', 'Pull', 'Reveal', 'Release', 'Final'];

// monotone cubic interpolation through keyframes [[t, v], ...]
function monotone(keys) {
  const n = keys.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = keys[i + 1][0] - keys[i][0]; d[i] = (keys[i + 1][1] - keys[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const q = 3 / Math.sqrt(s); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const u = (t - keys[i][0]) / h[i], u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h[i] * m[i + 1];
  };
}

/* ------------------------------------------------------------------ tiny synth sfx */
class Sfx {
  constructor(on) { try { this.ctx = on ? new (window.AudioContext || window.webkitAudioContext)() : null; } catch (e) { this.ctx = null; } }
  tone(f0, f1, dur, type = 'sine', vol = 0.07, when = 0) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, f0, f1, vol = 0.05) {
    const c = this.ctx; if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(f).connect(g).connect(c.destination); s.start();
  }
  giggle(n = 6) { for (let i = 0; i < n; i++) this.tone(640 + (i % 2) * 130 + i * 12, 440 + (i % 2) * 90, 0.09, 'triangle', 0.055, i * 0.13); }
  thump() { this.tone(130, 50, 0.14, 'sine', 0.16); }
  sparkle() { [880, 1175, 1568, 2093].forEach((f, i) => this.tone(f, f * 1.02, 0.18, 'sine', 0.045, i * 0.07)); }
  close() { try { this.ctx && this.ctx.close(); } catch (e) { /* ignore */ } }
}

/* ------------------------------------------------------------------ intro */
export class MaggsIntro {
  constructor({ container = document.body, paused = false, sfx = CFG.intro.sfx } = {}) {
    this.container = container; this.paused = paused; this.sfxOn = sfx;
    this.t = 0; this.state = 'Idle'; this.done = false; this.running = false; this.mounted = false; this.skipping = false;
    this.W = 1.6; this.k = 0.5; this.prevT = 0; this.listeners = [];
    this.debug = { ikError: { L: 0, R: 0 }, hem: HEM_TOP, grounded: false };
  }

  /* ---------- DOM + three setup */
  mount() {
    if (this.mounted) return;
    const root = document.createElement('div');
    root.id = 'maggs-intro'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Maggs introductie');
    root.innerHTML = '<div class="mi-black"></div><canvas class="mi-canvas"></canvas><button type="button" class="mi-skip">Skip intro <span aria-hidden="true">›</span></button>';
    this.container.appendChild(root);
    this.el = root; this.canvas = root.querySelector('canvas'); this.skipBtn = root.querySelector('.mi-skip'); this.blackEl = root.querySelector('.mi-black');
    this.skipBtn.addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: this.paused });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40); this.camera.position.set(0, 0, D); this.camera.lookAt(0, 0, 0);
    this.stage = new THREE.Group(); this.scene.add(this.stage);
    this.scene.add(new THREE.HemisphereLight(0xfff2f8, 0x7a5a9a, 1.25));
    const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-1.2, 2, 3); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xff9ed0, 1.6); rim.position.set(2, 1, -1.2); this.scene.add(rim);

    this.buildCurtain();
    this.maggs = createMaggs();
    this.stage.add(this.maggs.root);
    this.sfx = new Sfx(this.sfxOn && !this.paused);
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize); window.addEventListener('orientationchange', this.onResize);
    this.resize();
    this.mounted = true;
  }

  buildCurtain() {
    this.clothGeo = new THREE.PlaneGeometry(1, 1, 48, 44);
    this.clothBase = this.clothGeo.attributes.position.array.slice();
    this.clothGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(this.clothGeo.attributes.position.count * 3), 3));
    // pure black cloth; only the folds travelling down it get a faint sheen (vertex colours), so it never reads as grey at rest
    this.cloth = new THREE.Mesh(this.clothGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }));
    this.hem = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1, 24), new THREE.MeshStandardMaterial({ color: 0x1d1830, roughness: 0.4, metalness: 0.15 }));
    this.hem.rotation.z = Math.PI / 2;
    this.cloth.frustumCulled = this.hem.frustumCulled = false;
    this.stage.add(this.cloth, this.hem);
  }

  resize() {
    const w = innerWidth || 1, h = innerHeight || 1;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.W = w / h; this.camera.aspect = this.W; this.camera.updateProjectionMatrix();
    const charH = Math.min(CFG.intro.characterHeightOfViewport, 2.3 * this.W);
    this.k = charH / CFG.heightMeters;
    this.clothW = this.W * 2.6; this.clothH = 4.4;
    this.cloth.scale.set(this.clothW, this.clothH, 1);
    this.hem.scale.set(1, this.clothW, 1);
    if (this.T) this.render();
  }

  /* ---------- geometry helpers */
  fz(z) { return (D - z) / D; }
  X(nx, z = ZC) { return nx * this.fz(z); }
  edgeL() { return -this.W * this.fz(GZ) + 0.016; }

  /* ---------- timeline */
  buildTimeline() {
    const W = this.W, k = this.k, T = {};
    T.idle = 0.7; T.reach = 1.9; T.grip = 2.6; T.peek = 4.5; T.laugh = 6.0; T.enter = 6.9;
    T.runX0 = this.edgeL() + 0.3; T.runX1 = -0.16;
    const runDist = Math.abs(T.runX1 - T.runX0), runDur = clamp(runDist / 1.7, 1.15, 2.4);
    T.run0 = T.enter; T.run1 = T.run0 + runDur;
    T.brakeEnd = T.run1 + 0.55; T.crouchEnd = T.brakeEnd + 0.4; T.J = T.crouchEnd + 0.62;
    const J = T.J;
    T.hemFn = monotone([[0, HEM_TOP], [J, HEM_TOP], [J + 0.5, 0.955], [J + 1.1, 0.64], [J + 1.7, 0.32], [J + 2.15, 0.1], [J + 2.55, 0.02], [J + 3.0, -0.12], [J + 3.3, -0.12], [J + 3.9, -0.4], [J + 4.2, -0.42], [J + 4.9, -0.68]]);
    T.release = J + 4.9; T.fallEnd = T.release + 0.6;
    T.hop0 = T.release + 0.42; T.hop1 = T.hop0 + 0.7; T.land1 = T.hop1 + 0.42; T.pose = T.land1 + 0.55;
    T.fade = T.pose + 2.6; T.end = T.fade + 0.6;
    T.runFreq = clamp((runDist / runDur / k) / 2.2, 1.5, 3.3);
    // the moment her feet touch the ground while hanging
    T.land = T.release;
    for (let t = J; t < T.release; t += 0.01) { const gy = T.hemFn(t) - 0.024; if (gy - this.hangDrop() <= FLOOR) { T.land = t; break; } }
    this.T = T;
    this.stateTimes = [['Idle', 0], ['Reach', T.idle], ['Grab', T.reach], ['Peek', T.grip], ['Laugh', T.peek], ['Enter', T.laugh], ['Run', T.run0], ['Brake', T.run1], ['Crouch', T.brakeEnd], ['Jump', T.crouchEnd],
      ['Hang', J], ['Pull', T.land], ['Reveal', J + 3.0], ['Release', T.release], ['Final', T.hop0]];
    this.events = [
      [T.reach + 0.55, (s) => s.thump()], [T.reach + 0.75, (s) => s.thump()], [T.peek, (s) => s.giggle(7)], [T.laugh, (s) => s.noise(0.25, 800, 2500, 0.03)],
      [T.run1, (s) => s.noise(0.3, 2200, 400, 0.04)], [T.crouchEnd, (s) => s.tone(280, 900, 0.3, 'sine', 0.07)], [J, (s) => s.thump()],
      [J + 0.55, (s) => s.noise(0.7, 400, 140, 0.05)], [T.land, (s) => s.thump()], [J + 2.6, (s) => s.noise(0.6, 380, 140, 0.05)], [J + 3.4, (s) => s.noise(0.7, 380, 140, 0.05)],
      [T.release - 0.5, (s) => s.noise(0.6, 420, 150, 0.06)], [T.release, (s) => s.noise(0.55, 1800, 200, 0.07)], [T.hop1, (s) => s.thump()], [T.land1, (s) => s.sparkle()],
    ];
    for (let t = T.run0 + 0.2; t < T.run1; t += 0.5 / T.runFreq) this.events.push([t, (s) => s.tone(95, 55, 0.05, 'square', 0.025)]);
    this.events.sort((a, b) => a[0] - b[0]);
  }
  hangDrop() { return (SHOULDER_Y + ARM_LEN * 0.96) * this.k; } // vertical distance from her feet to the grip point while hanging
  stateAt(t) { let s = 'Idle'; for (const [n, tt] of this.stateTimes) if (t >= tt) s = n; return s; }
  hemAt(t) {
    const T = this.T;
    if (t < T.release) return T.hemFn(t);
    const r = T.hemFn(T.release), u = t - T.release;
    return Math.max(-4, r - 0.5 * u - 0.5 * 7.5 * u * u);
  }
  // model point -> world, using a placement {x,y,z,yaw}
  mw(pl, mx, my, mz) {
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw), k = this.k;
    return [pl.x + (mx * c + mz * s) * k, pl.y + my * k, pl.z + (-mx * s + mz * c) * k];
  }

  /* ---------- pose pieces */
  edgeGrip(w, curl, yR, yL, xR, xL) {
    return {
      ikWR: w, ikXR: xR, ikYR: yR, ikZR: GZ, hnXR: 0, hnYR: 0, hnZR: -1, plXR: -0.4, plYR: -1, plZR: 0.5,
      ikWL: w, ikXL: xL, ikYL: yL, ikZL: GZ, hnXL: 0, hnYL: 0, hnZL: -1, plXL: -0.4, plYL: -1, plZL: 0.5,
      ...fist('R', curl), ...fist('L', curl),
    };
  }
  hemGrip(w, gripY, curl = 1, spread = 0.13) {
    return {
      ikWL: w, ikXL: this.X(spread, GZ), ikYL: gripY, ikZL: GZ, hnXL: 0, hnYL: 0, hnZL: -1, plXL: 0.8, plYL: -0.7, plZL: 0.35,
      ikWR: w, ikXR: this.X(-spread, GZ), ikYR: gripY, ikZR: GZ, hnXR: 0, hnYR: 0, hnZR: -1, plXR: -0.8, plYR: -0.7, plZR: 0.35,
      ...fist('L', curl), ...fist('R', curl),
    };
  }
  // peeking around the left edge: leaning into the screen with both hands on the edge
  peekPose(t, lean, laughing, w = 1, curl = 1) {
    const edge = this.edgeL(), yaw = 0.95 + 0.1 * lean, sh = laughing ? Math.sin(t * 36) : 0;
    return P({
      ...this.edgeGrip(w, curl, -0.08, -0.24, edge + 0.07, edge + 0.055), ...squatLegs(0.04 * (1 - lean)),
      pitch: 0.52 * lean + (laughing ? 0.05 : 0), spX: 0.1 * lean, chX: 0.05 * lean + 0.05 * sh, heX: -0.5 * lean, heY: -yaw * 0.95, heZ: 0.2 * lean + (laughing ? 0.08 * Math.sin(t * 2.4) : 0),
      lift: 0.004 * Math.abs(sh), expr: laughing ? 'laugh' : 'playful', mouth: laughing ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : 0.15 * lean,
    });
  }

  /* ---------- the frame: pose + placement for time t */
  sample(t) {
    const T = this.T, W = this.W, k = this.k, edge = this.edgeL(), offX = edge - 0.15;
    const hem = this.hemAt(t), gripY = hem - 0.024;
    const f = { place: { x: offX - 0.6, y: FLOOR, z: ZC, yaw: 0, scale: k }, pose: null, hem, tug: 0, tugX: 0, shake: 0 };
    const dHem = (this.hemAt(t + 0.02) - this.hemAt(t - 0.02)) / 0.04;
    f.tug = clamp(Math.abs(dHem) * 0.6, 0, 1);

    if (t < T.idle) {
      f.pose = A.CLIPS.idle(t, A.IDENTITY_CTX); f.pose.expr = 'playful';
    } else if (t < T.laugh) {
      // ----- Scene 2: hands reach in, grab the left edge, head peeks round, she laughs
      const reachU = seg(t, T.idle, T.reach), gripU = seg(t, T.reach, T.grip), peekU = seg(t, T.grip, T.peek);
      const laughing = t >= T.peek, lean = easeInOut(peekU) + (laughing ? 0 : 0);
      const slide = easeInOut(reachU);
      const w = sstep(seg(t, T.idle, T.idle + 0.5));
      const xR = lerp(edge - 0.3, edge + 0.07, easeOut(reachU)), xL = xR - 0.015;
      const curl = lerp(0.15, 1.0, sstep((reachU - 0.65) / 0.35));
      const yR = lerp(0.06, -0.08, slide), yL = lerp(-0.08, -0.24, slide);
      f.place.x = offX - 0.02 * lean; f.place.yaw = 0.95 + 0.1 * lean;
      const p = this.peekPose(t, lean, laughing, w, curl);
      Object.assign(p, this.edgeGrip(w, curl, yR, yL, xR, xL));
      if (!laughing && peekU > 0.45 && peekU < 0.72) p.expr = 'wink'; else if (!laughing && peekU >= 0.72) p.expr = 'happy';
      f.pose = p;
      const tug = gripU > 0 && gripU < 1 ? Math.sin(gripU * Math.PI * 3) * (1 - gripU) : 0;
      f.tugX = Math.abs(tug); f.shake = Math.abs(tug) * 0.004;
    } else if (t < T.run0) {
      // ----- Scene 3a: she pulls herself fully in, lets go of the edge
      const u = seg(t, T.laugh, T.enter), e = easeInOut(u);
      f.place.x = lerp(offX - 0.02, T.runX0, e); f.place.yaw = lerp(1.05, 1.25, e);
      const rel = sstep(u / 0.3);
      const a = this.peekPose(t, 1, u < 0.45, 1 - rel, 1 - 0.85 * rel);
      const b = A.runPose((t - T.laugh) * T.runFreq * TAU, {});
      f.pose = mix(a, b, sstep((u - 0.1) / 0.8));
      f.pose.ikWL = f.pose.ikWR = 1 - rel; f.pose.heY = lerp(a.heY, -0.95, sstep(u / 0.6));
      f.pose.expr = u < 0.45 ? 'laugh' : 'happy';
    } else if (t < T.run1) {
      // ----- Scene 3b: run to the centre
      const u = seg(t, T.run0, T.run1);
      f.place.x = lerp(T.runX0, T.runX1, u); f.place.yaw = 1.25;
      f.pose = A.runPose((t - T.laugh) * T.runFreq * TAU, { mouth: 0.25 + 0.2 * Math.sin(t * 7) });
      f.pose.heY = -0.95;
    } else if (t < T.brakeEnd) {
      // ----- Scene 4a: brake and turn to the camera
      const u = seg(t, T.run1, T.brakeEnd);
      f.place.x = lerp(T.runX1, 0, easeOut(u)); f.place.yaw = lerp(1.25, 0, easeInOut(u));
      const runEnd = A.runPose((T.run1 - T.laugh) * T.runFreq * TAU + u * 2, {});
      const sk = P({ ...squatLegs(0.45), hpXR: -0.2, knR: 0.5, spX: -0.12, shXL: 0.2, shXR: 0.2, shZL: 0.7, shZR: -0.7, elXL: 0.5, elXR: 0.5, expr: 'excited', ...openHand('L', 0.2), ...openHand('R', 0.2) });
      f.pose = mix(runEnd, sk, easeOut(u * 1.6));
      f.pose.heY = lerp(-0.95, 0, easeInOut(u)); f.pose.pitch = -0.08 * Math.sin(u * Math.PI);
    } else if (t < T.crouchEnd) {
      // ----- Scene 4b: crouch (anticipation)
      const u = seg(t, T.brakeEnd, T.crouchEnd);
      f.place.x = 0; f.place.yaw = 0;
      f.pose = mix(P({ ...squatLegs(0.45), shXL: 0.2, shXR: 0.2, shZL: 0.7, shZR: -0.7, elXL: 0.5, elXR: 0.5, expr: 'excited' }), A.crouchPose(1), easeInOut(u));
      f.pose.expr = 'excited'; f.pose.mouth = 0.3;
    } else if (t < T.J) {
      // ----- Scene 4c: the big jump up to the hem
      const u = seg(t, T.crouchEnd, T.J);
      const topRoot = HEM_TOP - 0.024 - this.hangDrop();
      f.place.x = 0; f.place.yaw = 0; f.place.y = lerp(FLOOR, topRoot, easeOut(u));
      const air = A.airPose(clamp(u * 1.4, 0, 1));
      f.pose = mix(A.crouchPose(1), air, sstep(u * 5));
      const wIK = sstep((u - 0.2) / 0.6), curl = sstep((u - 0.78) / 0.22);
      Object.assign(f.pose, this.hemGrip(wIK, HEM_TOP - 0.024, Math.max(0.1, curl)));
      f.pose.snap = 1 - sstep(u / 0.12); f.pose.expr = 'excited'; f.pose.mouth = 0.5; f.pose.stretch = 0.06 * Math.sin(u * Math.PI);
      f.hem = HEM_TOP; f.shake = 0;
    } else if (t < T.release) {
      // ----- Scenes 5 + 6: hanging from the hem, pulling it down, revealing the map
      const hang = gripY - this.hangDrop();                       // root height if she dangles
      const air = clamp((hang - FLOOR) / 0.06, 0, 1);            // 1 = feet off the ground
      f.place.x = 0; f.place.yaw = 0; f.place.y = Math.max(hang, FLOOR);
      const hm = (gripY - FLOOR) / k;                             // grip height above the floor in metres
      const s = clamp((1.72 - hm) / 1.4, 0, 1.12);
      const sway = Math.sin((t - T.J) * 3.1);
      const landedU = seg(t, T.land, T.land + 0.5);
      const dangling = P({
        hpXL: -0.12 + 0.2 * Math.sin((t - T.J) * 4), hpXR: -0.05 - 0.2 * Math.sin((t - T.J) * 4), knL: 0.5 + 0.3 * Math.max(0, sway), knR: 0.45 + 0.3 * Math.max(0, -sway),
        anL: 0.4, anR: 0.4, pelZ: 0.06 * sway * air, spZ: -0.04 * sway, heX: -0.12, snap: 0,
        expr: t < T.J + 0.6 ? 'surprised' : 'effort', mouth: 0,
      });
      const pull = P({ ...squatLegs(0.06 + 0.95 * s), spX: 0.36 * s, chX: 0.16 * s, pelX: 0.0, heX: -0.18 - 0.1 * s, heZ: 0.04 * Math.sin(t * 2), expr: landedU < 0.5 && t < T.land + 0.5 ? 'surprised' : 'effort', snap: 1 });
      if (t > T.J + 3.0 && t < T.release - 0.2) pull.expr = 'effort';
      f.pose = mix(pull, dangling, air);
      Object.assign(f.pose, this.hemGrip(1, gripY, 1, 0.13 + 0.03 * s));
      f.pose.snap = 1 - air;
      if (t >= T.land) f.shake = Math.exp(-(t - T.land) * 7) * 0.014 * Math.sin((t - T.land) * 38);
      this.debug.grounded = air < 0.5;
    } else {
      // ----- Scene 7: release, hop, land, final pose
      const squatEnd = this.squatAtRelease();
      f.place.x = 0; f.place.yaw = 0; f.place.y = FLOOR;
      if (t < T.hop0) {
        const u = seg(t, T.release, T.hop0);
        const cur = mix(squatEnd, A.crouchPose(1), easeOut(u));
        const releaseW = 1 - sstep(u / 0.25);
        Object.assign(cur, this.hemGrip(releaseW, gripY, lerp(1, 0.2, sstep(u / 0.25))));
        cur.expr = u < 0.35 ? 'surprised' : 'excited'; f.pose = cur;
      } else if (t < T.hop1) {
        const u = seg(t, T.hop0, T.hop1);
        const up = mix(A.crouchPose(1), A.airPose(clamp(u * 1.8, 0, 1)), sstep(u * 6));
        up.snap = 1; up.lift = 0.85 * 4 * u * (1 - u); up.expr = 'excited'; up.mouth = 0.7;
        f.pose = up;
      } else if (t < T.land1) {
        const u = seg(t, T.hop1, T.land1);
        f.pose = A.landPose(u); f.pose.expr = 'happy'; f.pose.mouth = 0.5; f.shake = u < 0.5 ? Math.exp(-u * 10) * 0.01 * Math.sin(u * 60) : 0;
      } else {
        const u = seg(t, T.land1, T.pose);
        f.place.yaw = lerp(0, 0.28, easeInOut(u));
        f.pose = mix(A.landPose(1), this.finalPose(t, f.place), sstep(u));
      }
    }
    // gentle blink (not during closed-eye expressions)
    const bt = (t + 0.4) % 3.2, closedEyes = f.pose.expr === 'laugh' || f.pose.expr === 'wink';
    f.pose.blink = !closedEyes && bt < 0.13 ? Math.sin((bt / 0.13) * Math.PI) : 0;
    f.state = this.stateAt(t);
    return f;
  }

  squatAtRelease() {
    const T = this.T, k = this.k, gripY = this.hemAt(T.release) - 0.024, hm = (gripY - FLOOR) / k;
    const s = clamp((1.72 - hm) / 1.4, 0, 1.12);
    return P({ ...squatLegs(0.06 + 0.95 * s), spX: 0.36 * s, chX: 0.16 * s, heX: -0.28, expr: 'effort', snap: 1 });
  }

  // contrapposto pose: peace sign by the eye, hand on hip, wink
  finalPose(t, place) {
    const T = this.T, tt = t - T.land1, bob = Math.sin(tt * 2.6);
    const pl = { ...place, yaw: 0.28 };
    const tgt = this.mw(pl, -0.15, 1.5, 0.23);
    const wink = (tt % 2.4) > 1.0 && (tt % 2.4) < 1.5;
    return P({
      expr: wink ? 'wink' : 'happy', mouth: 0.3, ...peaceHand('R'), ...openHand('L', 0.3),
      ikWR: 1, ikXR: tgt[0], ikYR: tgt[1], ikZR: tgt[2], hnXR: 0.2, hnYR: 0, hnZR: 1, plXR: -1, plYR: -0.2, plZR: -0.2,
      shZL: 0.55, shXL: 0.1, elXL: 1.95, wrYL: -0.2, wrXL: 0.1,
      pelZ: 0.07, spZ: -0.05, heZ: 0.2 + 0.03 * bob, heY: -0.28, heX: -0.05, hpZL: 0.0, hpXL: -0.05, knL: 0.12, hpXR: 0.06, knR: 0.02, py: 0, lift: 0.006 * Math.abs(bob), snap: 1,
    });
  }

  /* ---------- rendering */
  frame(t, dt, doRender = true) {
    const f = this.sample(t);
    this.state = f.state; this.t = t;
    this.maggs.place(f.place);
    this.maggs.apply(f.pose);
    this.maggs.update(dt);
    this.debug.ikError = { L: this.maggs.ikError.L, R: this.maggs.ikError.R };
    this.debug.hem = f.hem;
    this.updateCloth(f.hem, t, f.tug, f.tugX);
    this.stage.position.set(f.shake * Math.sin(t * 91), f.shake * Math.cos(t * 77), 0);
    this.fadeAlpha = 1 - sstep(seg(t, this.T.fade, this.T.end));
    if (doRender) this.render();
  }

  updateCloth(hem, t, tug, tugX = 0) {
    const pos = this.clothGeo.attributes.position, col = this.clothGeo.attributes.color, base = this.clothBase, H = this.clothH, Wd = this.clothW, W = this.W;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1];
      const dy = (0.5 - by) * H, wx = bx * Wd, dx = Math.max(0, wx + W);          // dx = distance from the left screen edge
      const env = Math.min(1, dy * 5) * Math.exp(-dy * 0.55);
      const envX = Math.exp(-dx * 0.9) * Math.min(1, (dx + 0.05) * 6);
      const p1 = dy * 7 - t * 10, p2 = wx * 2.6 + dy * 1.8 + t * 1.3, p3 = dx * 9 - t * 12;
      const A1 = 0.05 * tug, A2 = 0.01, A3 = 0.04 * tugX;
      pos.setZ(i, env * (A1 * Math.sin(p1) + A2 * Math.sin(p2)) + envX * A3 * Math.sin(p3));
      const slope = env * (A1 * 7 * Math.cos(p1) + A2 * 1.8 * Math.cos(p2)) + envX * A3 * 9 * Math.cos(p3);
      const b = clamp(Math.abs(slope) * 0.045, 0, 0.02);                          // linear colour: very faint sheen, black at rest
      col.setXYZ(i, b, b * 0.92, b * 1.15);
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    this.cloth.position.set(0, hem - H / 2, 0);
    this.hem.position.set(0, hem - 0.012, 0.0);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
    this.canvas.style.opacity = String(this.fadeAlpha ?? 1);
    if (!this.firstDrawn) { this.firstDrawn = true; this.blackEl.style.display = 'none'; }
  }

  /* ---------- control */
  seek(t) {
    if (!this.T) this.buildTimeline();
    this.maggs.resetSprings();
    const step = 1 / 60;
    for (let x = 0; x < t; x += step) this.frame(Math.min(x, t), step, false);
    this.frame(t, step, true);
  }

  start() {
    this.mount(); this.buildTimeline();
    this.running = true; this.t = 0; this.prevT = -1;
    this.blockInput(true);
    return new Promise((resolve) => {
      this.resolve = resolve;
      this.frame(0, 1 / 60);
      let last = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!this.skipping) {
          const nt = this.t + dt;
          for (const [et, fn] of this.events) if (et > this.prevT && et <= nt) { try { fn(this.sfx); } catch (e) { /* ignore */ } }
          this.prevT = nt;
          this.frame(nt, dt);
          if (nt >= this.T.end) return this.finish('done');
        }
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    });
  }

  skip() {
    if (this.skipping || this.done) return;
    this.skipping = true;
    this.skipBtn.style.visibility = 'hidden';
    this.el.style.transition = 'opacity .4s ease'; this.el.style.opacity = '0';
    setTimeout(() => this.finish('skipped'), 420);
  }

  blockInput(on) {
    const root = document.getElementById('root');
    if (on) {
      this.keyBlock = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); this.skip(); }
        e.stopImmediatePropagation(); e.preventDefault();
      };
      for (const ev of ['keydown', 'keyup', 'keypress']) window.addEventListener(ev, this.keyBlock, true);
      if (root) { root.inert = true; root.setAttribute('aria-hidden', 'true'); }
      this.skipBtn.focus({ preventScroll: true });
    } else {
      for (const ev of ['keydown', 'keyup', 'keypress']) window.removeEventListener(ev, this.keyBlock, true);
      if (root) { root.inert = false; root.removeAttribute('aria-hidden'); }
    }
  }

  finish(reason) {
    if (this.done) return;
    this.done = true; this.running = false; cancelAnimationFrame(this.raf);
    this.blockInput(false);
    window.removeEventListener('resize', this.onResize); window.removeEventListener('orientationchange', this.onResize);
    this.sfx && this.sfx.close();
    this.maggs.dispose();
    try { this.renderer.dispose(); this.renderer.forceContextLoss(); } catch (e) { /* ignore */ }
    this.el.remove();
    this.resolve && this.resolve(reason);
  }
}
