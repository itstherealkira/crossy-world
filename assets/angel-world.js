/* Angel's world: Hemelhof — a closed, celestial lane map with an original character design. */
export const angelArt = `<defs>
<radialGradient id="angelAura"><stop offset="0" stop-color="#fff3b0" stop-opacity=".8"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>
<linearGradient id="angelDress" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff9e8"/><stop offset="1" stop-color="#d8c8ff"/></linearGradient>
</defs>
<circle cx="76" cy="68" r="64" fill="url(#angelAura)"/>
<path d="M47 83 Q13 43 26 30 Q48 29 62 70 Q37 54 34 42 Q33 65 58 89Z" fill="#fff" stroke="#c6b8ee" stroke-width="2"/>
<path d="M105 83 Q139 43 126 30 Q104 29 90 70 Q115 54 118 42 Q119 65 94 89Z" fill="#fff" stroke="#c6b8ee" stroke-width="2"/>
<ellipse cx="76" cy="19" rx="20" ry="5" fill="none" stroke="#f3c85b" stroke-width="4" transform="rotate(-12 76 19)"/>
<path d="M56 47 Q53 18 76 20 Q101 18 97 51 L91 69 60 67Z" fill="#b9a2df"/>
<circle cx="76" cy="49" r="22" fill="#f3c8ad"/>
<path d="M54 48 Q52 20 77 23 Q101 22 99 48 Q88 38 81 35 Q70 45 54 48Z" fill="#a88acb"/>
<path d="M57 42 Q49 65 60 80 Q52 73 50 58Z" fill="#8f76b9"/>
<path d="M95 42 Q108 65 96 81 Q105 73 107 58Z" fill="#8f76b9"/>
<ellipse cx="68" cy="50" rx="2.5" ry="3.5" fill="#57476f"/><ellipse cx="84" cy="50" rx="2.5" ry="3.5" fill="#57476f"/>
<path d="M72 61 Q76 64 80 61" fill="none" stroke="#b66d80" stroke-width="2" stroke-linecap="round"/>
<path d="M59 73 Q76 65 93 73 L104 111 Q76 124 48 111Z" fill="url(#angelDress)" stroke="#b9a2df" stroke-width="2"/>
<path d="M59 82 L45 108 54 113 68 91 M93 82 L107 108 98 113 84 91" fill="#fff" stroke="#c6b8ee" stroke-width="2"/>
<path d="M64 82 L76 94 88 82" fill="none" stroke="#f0c65c" stroke-width="3"/>
<path d="M62 112 L57 127 M90 112 L95 127" stroke="#f0d7c7" stroke-width="7" stroke-linecap="round"/>
<path d="M56 128 Q64 123 70 130 M86 130 Q94 123 100 128" fill="none" stroke="#9e8bc5" stroke-width="5" stroke-linecap="round"/>
<path d="M110 76 L120 53 130 76 120 70Z" fill="#ffe58b" stroke="#d7a93e" stroke-width="2"/>
<path d="M120 45 V85 M111 65 H129" stroke="#f0c65c" stroke-width="2"/>
<path d="M76 91 l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#f2c65d"/>
`;
const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PATTERN = 'GGRRGWWGRRRGGF';
const GATE = PATTERN.indexOf('F');

export function installAngel(Engine) {
  const p = Engine.prototype, original = {};
  for (const name of ['reset', 'kind', 'tree', 'decoration', 'obstacle', 'character', 'drawOverlay'])
    original[name] = p[name];
  const inWorld = (game) => game.world?.id === 'angel';
  const gateRow = (row) => row > 1 && mod(row, PATTERN.length) === GATE;
  const gateAt = (row) => 1 + Math.floor(hash(row * 7.13 + 19.4) * 8);
  const inGate = (row, x) => x === gateAt(row) || x === gateAt(row) + 1;

  p.reset = function () {
    const result = original.reset.call(this);
    if (inWorld(this)) this.angelGates = 0;
    return result;
  };
  p.kind = function (row) {
    if (!inWorld(this)) return original.kind.call(this, row);
    if (row <= 1) return 'grass';
    const k = PATTERN[mod(row, PATTERN.length)];
    return k === 'W' ? 'water' : k === 'R' ? 'road' : 'grass';
  };
  p.tree = function (row, x) {
    if (!inWorld(this)) return original.tree.call(this, row, x);
    if (x < 0 || x > 10) return true;
    if (gateRow(row)) return !inGate(row, x);
    if ((gateRow(row - 1) && inGate(row - 1, x)) || (gateRow(row + 1) && inGate(row + 1, x))) return false;
    return original.tree.call(this, row, x);
  };
  p.decoration = function (x, row) {
    if (!inWorld(this)) return original.decoration.call(this, x, row);
    const c = this.ctx, rm = this.reducedMotion, t = rm ? 0 : this.time;
    const at = this.project(x, row, 0);
    // Cloud banks form the outer walls of the sky sanctuary.
    if (x < 0 || x > 10) {
      c.save(); c.globalAlpha = 0.78;
      c.fillStyle = '#fff8ff';
      c.beginPath(); c.ellipse(at.x, at.y - 7, 18, 8, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#d7c8f2';
      c.beginPath(); c.ellipse(at.x - 4, at.y - 3, 12, 5, 0, 0, Math.PI * 2); c.fill();
      c.restore(); return;
    }
    const h = hash(row * 31 + x * 17);
    if (h > 0.91 && this.kind(row) === 'grass') {
      c.save();
      const bob = rm ? 0 : Math.sin(t * 2 + x + row) * 2;
      c.globalAlpha = 0.85;
      c.fillStyle = '#fff0a8'; c.shadowColor = '#ffe58b'; c.shadowBlur = 12;
      c.beginPath(); c.arc(at.x, at.y - 17 - bob, 4, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0; c.strokeStyle = '#fff7d6'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(at.x, at.y - 28 - bob); c.lineTo(at.x, at.y - 6 - bob); c.moveTo(at.x - 10, at.y - 17 - bob); c.lineTo(at.x + 10, at.y - 17 - bob); c.stroke();
      c.restore();
    } else if (h < 0.035 && this.kind(row) === 'grass') {
      c.save(); c.globalAlpha = 0.8;
      c.fillStyle = '#b9a2df'; c.strokeStyle = '#fff4c7'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(at.x, at.y - 2); c.lineTo(at.x - 8, at.y - 22); c.lineTo(at.x, at.y - 39); c.lineTo(at.x + 8, at.y - 22); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
  };
  p.obstacle = function (x, row, len, water, index) {
    if (!inWorld(this)) return original.obstacle.call(this, x, row, len, water, index);
    const c = this.ctx, width = Math.max(0.65, len);
    if (water) {
      this.cube(x, row, width, 0.62, 5, '#fff9ff', '#c9b9e8', '#e9dcff', 5);
      this.cube(x, row - 0.03, width * 0.72, 0.38, 9, '#f5eaff', '#b9a2df', '#fff4c7', 8);
      for (let side of [-1, 1]) {
        const q = this.project(x + side * width * 0.32, row, 12);
        c.save(); c.fillStyle = '#ffe58b'; c.beginPath(); c.arc(q.x, q.y - 5, 3.2, 0, Math.PI * 2); c.fill(); c.restore();
      }
    } else {
      this.cube(x, row, width, 0.54, 14, '#fff0bd', '#b68e4d', '#f7d879', 12);
      this.cube(x, row - 0.02, width * 0.76, 0.3, 21, '#fffaf0', '#b9a2df', '#e4d4fa', 20);
      this.cube(x - width * 0.24, row - 0.02, 0.18, 0.18, 7, '#8e7bad', '#584c70', '#b6a1d9', 8);
      this.cube(x + width * 0.24, row - 0.02, 0.18, 0.18, 7, '#8e7bad', '#584c70', '#b6a1d9', 8);
      const star = this.project(x, row, 29);
      c.save(); c.fillStyle = '#ffe58b'; c.shadowColor = '#ffe58b'; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(star.x, star.y - 6); c.lineTo(star.x + 3, star.y - 1); c.lineTo(star.x + 8, star.y); c.lineTo(star.x + 3, star.y + 3); c.lineTo(star.x, star.y + 8); c.lineTo(star.x - 3, star.y + 3); c.lineTo(star.x - 8, star.y); c.lineTo(star.x - 3, star.y - 1); c.closePath(); c.fill(); c.restore();
    }
  };
  p.character = function (x, row, z = 0, scale = 1) {
    if (!inWorld(this)) return original.character.call(this, x, row, z, scale);
    const c = this.ctx, rm = this.reducedMotion, t = this.time;
    const at = this.project(x, row, z), ground = this.project(x, row, 0);
    const bob = rm ? 0 : Math.sin(t * 3.2) * 2;
    const flap = rm ? 0 : Math.sin(t * 5) * 0.12;
    c.save(); c.translate(at.x, at.y + bob); c.scale(scale, scale);
    c.fillStyle = '#44345b33'; c.beginPath(); c.ellipse(0, ground.y - at.y + 3, 17, 6, 0, 0, Math.PI * 2); c.fill();
    // Distinct feathered wings, lavender hair, gold halo and star staff.
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 9, -23); c.rotate(side * (0.25 + flap));
      c.fillStyle = '#fff'; c.strokeStyle = '#b9a2df'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(side * 34, -35, side * 31, -8); c.quadraticCurveTo(side * 26, 13, side * 4, 18); c.closePath(); c.fill(); c.stroke();
      for (let i = 0; i < 4; i++) {
        c.beginPath(); c.moveTo(side * (7 + i * 3), 2 + i * 2); c.quadraticCurveTo(side * (20 + i * 3), -12 + i * 4, side * (26 + i), -6 + i * 4); c.stroke();
      }
      c.restore();
    }
    c.fillStyle = '#f1d8c7'; c.fillRect(-7, 12, 5, 13); c.fillRect(3, 12, 5, 13);
    c.fillStyle = '#9b86c4'; c.fillRect(-9, 23, 9, 4); c.fillRect(1, 23, 9, 4);
    c.fillStyle = '#fff7e8'; c.strokeStyle = '#c9b9e8'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-13, -12); c.lineTo(13, -12); c.lineTo(10, 15); c.quadraticCurveTo(0, 23, -10, 15); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#f0c65c'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 2); c.lineTo(0, 8); c.lineTo(-5, 2); c.closePath(); c.fill();
    c.fillStyle = '#f2c9b1'; c.beginPath(); c.arc(0, -25, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#a88acb'; c.beginPath(); c.arc(-1, -29, 11, Math.PI, Math.PI * 2); c.lineTo(10, -20); c.quadraticCurveTo(3, -23, -10, -17); c.closePath(); c.fill();
    c.fillStyle = '#57476f'; c.fillRect(-4, -26, 2, 2); c.fillRect(3, -26, 2, 2);
    c.strokeStyle = '#b66d80'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -21, 3, 0.2, 2.8); c.stroke();
    c.strokeStyle = '#f0c65c'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, -42, 12, 3.5, -0.15, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#e5c15b'; c.lineWidth = 2; c.beginPath(); c.moveTo(15, -4); c.lineTo(23, -38); c.stroke();
    c.fillStyle = '#ffe58b'; c.beginPath(); c.moveTo(23, -47); c.lineTo(26, -40); c.lineTo(33, -39); c.lineTo(27, -34); c.lineTo(29, -27); c.lineTo(23, -31); c.lineTo(17, -27); c.lineTo(19, -35); c.lineTo(13, -39); c.lineTo(21, -40); c.closePath(); c.fill();
    c.restore();
  };
  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!inWorld(this)) return;
    const c = this.ctx;
    c.save(); c.font = 'bold 15px sans-serif'; c.textAlign = 'center';
    const gate = Math.floor(this.bestRow / PATTERN.length) * PATTERN.length + GATE;
    const text = this.bestRow < 50 ? `HEMELHOF · Wolkenpoorten vanaf ${gate} m` : `HEMELHOF · De sterrenpoort is ${Math.floor(this.bestRow / PATTERN.length)} keer gepasseerd`;
    const w = Math.max(390, c.measureText(text).width + 36);
    c.fillStyle = '#30254acc'; c.beginPath(); c.roundRect(500 - w / 2, 12, w, 34, 10); c.fill();
    c.fillStyle = '#fff1b8'; c.fillText(text, 500, 34);
    c.restore();
  };
}

export function startAngelMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.035; master.connect(context.destination);
  const notes = [76, 79, 83, 86, 83, 79, 81, 84, 88, 84, 81, 79, 74, 78, 81, 86];
  const bass = [48, 55, 53, 57];
  let step = 0, next = context.currentTime + 0.04;
  const active = new Set();
  const play = (pitch, when, duration, volume, type = 'sine') => {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(440 * 2 ** ((pitch - 69) / 12), when);
    gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(volume, when + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain); gain.connect(master);
    active.add(osc); osc.onended = () => { active.delete(osc); osc.disconnect(); gain.disconnect(); };
    osc.start(when); osc.stop(when + duration + 0.03);
  };
  const schedule = () => {
    while (next < context.currentTime + 0.2) {
      const n = notes[step % notes.length], root = bass[Math.floor(step / 4) % bass.length];
      if (step % 2 === 0) play(n, next, 0.48, 0.13, 'sine');
      if (step % 4 === 0) play(root, next, 0.9, 0.16, 'triangle');
      if (step % 8 === 4) play(n + 12, next, 0.22, 0.045, 'sine');
      step++; next += 0.24;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 80);
  return () => {
    window.clearInterval(timer);
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.02);
    for (const osc of active) { try { osc.stop(context.currentTime + 0.05); } catch {} }
    window.setTimeout(() => master.disconnect(), 100);
  };
}
