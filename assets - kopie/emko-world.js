/* Emko's world: Kleurenstad — a closed, real-3D street canyon.
 *
 * Unlike every other map (which uses the engine's isometric canvas projection), this map is drawn by its own
 * small software 3D renderer: a perspective chase camera, true 3D meshes (boxes, cylinders, cones, ellipsoids),
 * cel shading, inverted-hull cartoon outlines and depth fog. Game logic (lanes, hazards, collisions, score)
 * still comes from the engine; only drawing is replaced while the Emko world is active.
 */
export const emkoArt = `<defs>
<radialGradient id="emkoSkin" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#ffe2c4"/><stop offset="1" stop-color="#f2aa7e"/></radialGradient>
<radialGradient id="emkoHood" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#ffb04d"/><stop offset="1" stop-color="#e8641a"/></radialGradient>
<radialGradient id="emkoHair" cx=".4" cy=".2" r=".9"><stop offset="0" stop-color="#8bf5d6"/><stop offset="1" stop-color="#24c59c"/></radialGradient>
<radialGradient id="emkoGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3a8" stop-opacity=".75"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="75" cy="72" r="66" fill="url(#emkoGlow)"/>
<ellipse cx="75" cy="130" rx="34" ry="7" fill="#2b204044"/>
<g stroke="#2b2040" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="M58 106 L56 124" stroke-width="11" stroke="#2b2040"/><path d="M92 106 L94 124" stroke-width="11" stroke="#2b2040"/>
<path d="M58 106 L56 124" stroke-width="6" stroke="#2f4fcf"/><path d="M92 106 L94 124" stroke-width="6" stroke="#2f4fcf"/>
<ellipse cx="52" cy="127" rx="14" ry="8" fill="#fff"/><ellipse cx="98" cy="127" rx="14" ry="8" fill="#fff"/>
<path d="M40 126 H64 M86 126 H110" stroke="#ff5a5f" stroke-width="3"/>
<path d="M50 78 Q27 88 30 106" fill="none" stroke-width="13"/><path d="M100 78 Q123 88 120 106" fill="none" stroke-width="13"/>
<path d="M50 78 Q27 88 30 106" fill="none" stroke="#ff8a2a" stroke-width="7"/><path d="M100 78 Q123 88 120 106" fill="none" stroke="#ff8a2a" stroke-width="7"/>
<circle cx="30" cy="108" r="7.5" fill="url(#emkoSkin)"/><circle cx="120" cy="108" r="7.5" fill="url(#emkoSkin)"/>
<path d="M48 78 Q75 66 102 78 L106 112 Q75 122 44 112Z" fill="url(#emkoHood)"/>
<path d="M44 108 Q75 118 106 108 L106 114 Q75 124 44 114Z" fill="#e46a10" stroke-width="2.5"/>
<path d="M78 82 L66 98 L74 98 L70 112 L86 94 L77 94 L82 82Z" fill="#ffe14a" stroke-width="2.5"/>
<path d="M32 52 L22 26 L44 40 L48 12 L66 34 L78 6 L90 34 L108 12 L110 40 L130 26 L118 52Z" fill="url(#emkoHair)"/>
<ellipse cx="75" cy="55" rx="41" ry="38" fill="url(#emkoSkin)"/>
<path d="M36 50 Q42 20 75 18 Q108 20 114 50 Q96 38 84 32 Q66 46 36 50Z" fill="url(#emkoHair)" stroke-width="3.5"/>
<ellipse cx="35" cy="58" rx="6" ry="8" fill="url(#emkoSkin)" stroke-width="3"/><ellipse cx="115" cy="58" rx="6" ry="8" fill="url(#emkoSkin)" stroke-width="3"/>
<ellipse cx="60" cy="56" rx="10" ry="13" fill="#fff" stroke-width="3"/><ellipse cx="90" cy="56" rx="10" ry="13" fill="#fff" stroke-width="3"/>
</g>
<ellipse cx="62" cy="58" rx="5.5" ry="8.5" fill="#1b1530"/><ellipse cx="88" cy="58" rx="5.5" ry="8.5" fill="#1b1530"/>
<circle cx="64" cy="54" r="2.6" fill="#fff"/><circle cx="90" cy="54" r="2.6" fill="#fff"/>
<path d="M50 40 L68 43 M100 40 L82 43" stroke="#1d8a6e" stroke-width="3.5" stroke-linecap="round"/>
<ellipse cx="47" cy="74" rx="7" ry="4.5" fill="#ff8fa3" opacity=".8"/><ellipse cx="103" cy="74" rx="7" ry="4.5" fill="#ff8fa3" opacity=".8"/>
<path d="M62 72 Q75 90 88 72Z" fill="#7a1f3d" stroke="#2b2040" stroke-width="3" stroke-linejoin="round"/>
<path d="M68 79 Q75 86 82 79 Q75 77 68 79Z" fill="#ff7a8a"/>
<path d="M73 66 Q75 69 77 66" fill="none" stroke="#d98f68" stroke-width="2.5" stroke-linecap="round"/>
`;

const TAU = Math.PI * 2;
const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Lane layout deliberately differs from every other map: G grass, R road, W canal, T toll gate (walled, 2-tile opening).
const PATTERN = 'GRRWGRRRGWWGGT';
const GATE = PATTERN.indexOf('T');
const HEIGHT = { grass: 0.35, road: 0.1, water: -0.12 };
const RAFT_TOP = 0.26;
const MAP_MIN = -0.5, MAP_MAX = 10.5;

/* ------------------------------------------------------------------ colour */
const rgbCache = new Map();
function rgb(hex) {
  let c = rgbCache.get(hex);
  if (!c) {
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    rgbCache.set(hex, c);
  }
  return c;
}
const OUTLINE = [30, 20, 52];
const FOG = [226, 240, 255];

/* ------------------------------------------------------------------ matrices (3x4, row major) */
const M_I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const mmul = (a, b) => {
  const r = new Array(12);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j];
    r[i * 4 + 3] = a[i * 4] * b[3] + a[i * 4 + 1] * b[7] + a[i * 4 + 2] * b[11] + a[i * 4 + 3];
  }
  return r;
};
const mT = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
const mS = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
const mRX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
const mRY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
const mRZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
const mp = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
const mn = (m, n) => {
  const x = m[0] * n[0] + m[1] * n[1] + m[2] * n[2], y = m[4] * n[0] + m[5] * n[1] + m[6] * n[2], z = m[8] * n[0] + m[9] * n[1] + m[10] * n[2];
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/* ------------------------------------------------------------------ scene objects & primitive builders */
function newObj(key, outline = 0) { return { key, faces: [], hull: [], lines: [], m: M_I, stack: [], outline }; }
const push = (o, m) => { o.stack.push(o.m); o.m = mmul(o.m, m); };
const pop = (o) => { o.m = o.stack.pop(); };

function face(o, vs, n, c, flags = 0, hull = false) {
  const m = o.m, len = vs.length, wv = new Array(len);
  let sx = 0, sy = 0, sz = 0;
  for (let i = 0; i < len; i++) { const q = mp(m, vs[i]); wv[i] = q; sx += q[0]; sy += q[1]; sz += q[2]; }
  const wn = mn(m, n);
  // Back-face culling happens while building: the camera is fixed for the whole frame.
  const facing = (CAM.x - sx / len) * wn[0] + (CAM.y - sy / len) * wn[1] + (CAM.z - sz / len) * wn[2];
  if (hull ? facing > 0 : facing <= 0) return;
  (hull ? o.hull : o.faces).push({ v: wv, n: wn, c, e: !!(flags & 1), s: !!(flags & 2), g: !!(flags & 4), k: !!(flags & 8) });
}
const passes = (o, opt) => (o.outline && !opt.noOutline ? [0, o.outline] : [0]);

function box(o, cx, y0, cz, sx, sy, sz, color, opt = {}) {
  const base = rgb(color), top = opt.top ? rgb(opt.top) : base, side = opt.side ? rgb(opt.side) : base;
  for (const g of passes(o, opt)) {
    const hull = g > 0, x0 = cx - sx / 2 - g, x1 = cx + sx / 2 + g, ya = y0 - g, yb = y0 + sy + g, z0 = cz - sz / 2 - g, z1 = cz + sz / 2 + g;
    const col = (c) => (hull ? OUTLINE : c), fl = hull ? 1 : opt.seam ? 0 : 8;
    face(o, [[x0, yb, z0], [x1, yb, z0], [x1, yb, z1], [x0, yb, z1]], [0, 1, 0], col(top), fl, hull);
    face(o, [[x0, ya, z0], [x1, ya, z0], [x1, yb, z0], [x0, yb, z0]], [0, 0, -1], col(side), fl, hull);
    face(o, [[x0, ya, z1], [x1, ya, z1], [x1, yb, z1], [x0, yb, z1]], [0, 0, 1], col(side), fl, hull);
    face(o, [[x0, ya, z0], [x0, ya, z1], [x0, yb, z1], [x0, yb, z0]], [-1, 0, 0], col(side), fl, hull);
    face(o, [[x1, ya, z0], [x1, ya, z1], [x1, yb, z1], [x1, yb, z0]], [1, 0, 0], col(side), fl, hull);
    if (opt.bottom) face(o, [[x0, ya, z0], [x1, ya, z0], [x1, ya, z1], [x0, ya, z1]], [0, -1, 0], col(side), fl, hull);
  }
}

function ell(o, cx, cy, cz, rx, ry, rz, color, opt = {}) {
  const lat = opt.lat || 6, lon = opt.lon || 10, c = rgb(color);
  const t0 = opt.t0 ?? -Math.PI / 2, t1 = opt.t1 ?? Math.PI / 2;
  for (const g of passes(o, opt)) {
    const hull = g > 0, ax = rx + g, ay = ry + g, az = rz + g;
    const pt = (th, ph) => [cx + ax * Math.cos(th) * Math.cos(ph), cy + ay * Math.sin(th), cz + az * Math.cos(th) * Math.sin(ph)];
    for (let i = 0; i < lat; i++) {
      const a0 = lerp(t0, t1, i / lat), a1 = lerp(t0, t1, (i + 1) / lat);
      for (let j = 0; j < lon; j++) {
        const p0 = (j / lon) * TAU, p1 = ((j + 1) / lon) * TAU;
        const vs = [pt(a0, p0), pt(a0, p1), pt(a1, p1), pt(a1, p0)];
        const mx = (vs[0][0] + vs[1][0] + vs[2][0] + vs[3][0]) / 4 - cx, my = (vs[0][1] + vs[1][1] + vs[2][1] + vs[3][1]) / 4 - cy, mz = (vs[0][2] + vs[1][2] + vs[2][2] + vs[3][2]) / 4 - cz;
        const nl = Math.hypot(mx / (ax * ax), my / (ay * ay), mz / (az * az)) || 1;
        face(o, vs, [mx / (ax * ax) / nl, my / (ay * ay) / nl, mz / (az * az) / nl], hull ? OUTLINE : c, (hull ? 1 : 0) | (opt.e ? 1 : 0), hull);
      }
    }
  }
}

function cyl(o, cx, cy, cz, r, h, color, opt = {}) {
  const seg = opt.seg || 10, axis = opt.axis || 'y', c = rgb(color), cap = opt.cap ? rgb(opt.cap) : c;
  const a = axis === 'y' ? [0, 1, 0] : axis === 'z' ? [0, 0, 1] : [1, 0, 0];
  const u = axis === 'y' ? [1, 0, 0] : axis === 'z' ? [1, 0, 0] : [0, 1, 0];
  const v = axis === 'y' ? [0, 0, 1] : axis === 'z' ? [0, 1, 0] : [0, 0, 1];
  for (const g of passes(o, opt)) {
    const hull = g > 0, rr = r + g, hh = h / 2 + g;
    const P = (th, t) => [cx + a[0] * t + (u[0] * Math.cos(th) + v[0] * Math.sin(th)) * rr, cy + a[1] * t + (u[1] * Math.cos(th) + v[1] * Math.sin(th)) * rr, cz + a[2] * t + (u[2] * Math.cos(th) + v[2] * Math.sin(th)) * rr];
    const ring0 = [], ring1 = [];
    for (let j = 0; j < seg; j++) {
      const th0 = (j / seg) * TAU, th1 = ((j + 1) / seg) * TAU, mid = (th0 + th1) / 2;
      const n = [u[0] * Math.cos(mid) + v[0] * Math.sin(mid), u[1] * Math.cos(mid) + v[1] * Math.sin(mid), u[2] * Math.cos(mid) + v[2] * Math.sin(mid)];
      face(o, [P(th0, -hh), P(th1, -hh), P(th1, hh), P(th0, hh)], n, hull ? OUTLINE : c, hull ? 1 : 0, hull);
      ring0.push(P(th0, -hh)); ring1.push(P(th0, hh));
    }
    face(o, ring1, a, hull ? OUTLINE : cap, hull ? 1 : 0, hull);
    face(o, ring0, [-a[0], -a[1], -a[2]], hull ? OUTLINE : cap, hull ? 1 : 0, hull);
  }
}

function cone(o, cx, y0, cz, r, h, color, opt = {}) {
  const seg = opt.seg || 5, c = rgb(color);
  for (const g of passes(o, opt)) {
    const hull = g > 0, rr = r + g, hh = h + g * 1.6, yb = y0 - g;
    const ring = [];
    for (let j = 0; j < seg; j++) {
      const th0 = (j / seg) * TAU, th1 = ((j + 1) / seg) * TAU, mid = (th0 + th1) / 2;
      const n = [Math.cos(mid) * hh, rr, Math.sin(mid) * hh], l = Math.hypot(n[0], n[1], n[2]);
      face(o, [[cx + Math.cos(th0) * rr, yb, cz + Math.sin(th0) * rr], [cx + Math.cos(th1) * rr, yb, cz + Math.sin(th1) * rr], [cx, yb + hh, cz]], [n[0] / l, n[1] / l, n[2] / l], hull ? OUTLINE : c, hull ? 1 : 0, hull);
      ring.push([cx + Math.cos(th0) * rr, yb, cz + Math.sin(th0) * rr]);
    }
    if (hull) face(o, ring, [0, -1, 0], OUTLINE, 1, true);
  }
}

const flat = (o, pts, n, color, flags = 0) => face(o, pts, n, rgb(color), flags);

/* ------------------------------------------------------------------ camera, projection, flush */
const CAM = { x: 5, y: 4, z: -6, f: 740, cx: 500, cy: 292, sp: Math.sin(0.3), cp: Math.cos(0.3) };
const L = (() => { const x = -0.5, y = 0.85, z = -0.4, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; })();

function setCamera(focusRow, camX) {
  CAM.x = camX; CAM.y = 4.3; CAM.z = focusRow - 7.9;
  CAM.sp = Math.sin(0.24); CAM.cp = Math.cos(0.24);
}
function project(x, y, z) {
  const rx = x - CAM.x, ry = y - CAM.y, rz = z - CAM.z;
  const d = -ry * CAM.sp + rz * CAM.cp, up = ry * CAM.cp + rz * CAM.sp, k = CAM.f / Math.max(d, 0.05);
  return [CAM.cx + rx * k, CAM.cy - up * k, d];
}

function colourOf(f, d) {
  let c = f.c;
  if (!f.e) {
    const ndl = f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2];
    const band = ndl > 0.72 ? 1.07 : ndl > 0.42 ? 0.95 : ndl > 0.12 ? 0.83 : 0.72;
    c = [Math.min(255, c[0] * band), Math.min(255, c[1] * band), Math.min(255, c[2] * band)];
  }
  const fog = clamp((d - 14) / 16, 0, 0.92);
  return [c[0] + (FOG[0] - c[0]) * fog, c[1] + (FOG[1] - c[1]) * fog, c[2] + (FOG[2] - c[2]) * fog];
}
const css = (c, k = 1) => `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;

function drawFaces(ctx, list, hull) {
  const out = [];
  for (const f of list) {
    const v = f.v, n = v.length, pts = new Array(n);
    let depth = 0, ok = true;
    for (let i = 0; i < n; i++) {
      const p = project(v[i][0], v[i][1], v[i][2]);
      if (p[2] < 0.35) { ok = false; break; }
      pts[i] = p; depth += p[2];
    }
    if (ok) out.push([depth / n, f, pts]);
  }
  out.sort((a, b) => b[0] - a[0]);
  for (const [d, f, pts] of out) {
    const col = hull ? colourOf({ c: OUTLINE, e: true, n: f.n }, d) : colourOf(f, d);
    ctx.fillStyle = css(col);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
    if (!hull && !f.k) { ctx.strokeStyle = f.s ? 'rgba(30,20,52,.75)' : css(col, f.g ? 0.86 : 1); ctx.stroke(); }
  }
}

function flushObjs(ctx, objs) {
  objs.sort((a, b) => b.key - a.key);
  ctx.lineWidth = 1.1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const o of objs) {
    if (o.hull.length) drawFaces(ctx, o.hull, true);
    drawFaces(ctx, o.faces, false);
    for (const l of o.lines) {
      const d = project(l.pts[0][0], l.pts[0][1], l.pts[0][2])[2];
      ctx.strokeStyle = css(colourOf({ c: rgb(l.color), e: true, n: [0, 1, 0] }, d)); ctx.lineWidth = l.w;
      ctx.beginPath();
      l.pts.forEach((p, i) => { const q = project(p[0], p[1], p[2]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
      ctx.stroke();
    }
    ctx.lineWidth = 1.1;
  }
}

/* soft blob shadow on the ground */
function shadow(ctx, x, y, z, rx, rz, alpha = 0.28) {
  const pts = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; pts.push(project(x + Math.cos(a) * rx, y + 0.01, z + Math.sin(a) * rz)); }
  if (pts.some((p) => p[2] < 0.4)) return;
  ctx.fillStyle = `rgba(40,25,70,${alpha * (1 - clamp((pts[0][2] - 14) / 16, 0, 0.9))})`;
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
}

/* ------------------------------------------------------------------ the world */
export function installEmko(Engine) {
  const p = Engine.prototype, original = {};
  for (const name of ['reset', 'kind', 'tree', 'draw', 'drawOverlay', 'project'])
    original[name] = p[name];
  const inWorld = (game) => game.world?.id === 'emko';
  const gateRow = (row) => row > 1 && mod(row, PATTERN.length) === GATE;
  const gateAt = (row) => 1 + Math.floor(hash(row * 9.31 + 4.7) * 8);
  const inGate = (row, x) => x === gateAt(row) || x === gateAt(row) + 1;

  p.reset = function () {
    const result = original.reset.call(this);
    if (inWorld(this)) { this.emkoState = null; this.emkoGates = 0; }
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
    if (x < 0 || x > 10) return true; // closed map: the building walls are solid
    if (gateRow(row)) return !inGate(row, x);
    if ((gateRow(row - 1) && inGate(row - 1, x)) || (gateRow(row + 1) && inGate(row + 1, x))) return false;
    return original.tree.call(this, row, x);
  };
  // Anything that still asks for isometric screen coordinates (popups, effects) gets the 3D camera instead.
  p.project = function (x, row, z = 0) {
    if (!inWorld(this)) return original.project.call(this, x, row, z);
    const q = project(x, z / 40 + 0.3, row);
    return { x: q[0], y: q[1] };
  };

  const state = (g) => {
    if (!g.emkoState) {
      g.emkoState = { vx: g.x, vr: g.row, cx: g.x, last: performance.now(), px: g.x, pr: g.row, yaw: 0, tyaw: 0, deadT: 0, blink: 2, snap: true };
    }
    return g.emkoState;
  };

  p.draw = function () {
    if (!inWorld(this)) return original.draw.call(this);
    const ctx = this.ctx, rect = this.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(rect.width * dpr) || this.canvas.height !== Math.round(rect.height * dpr)) {
      this.canvas.width = Math.round(rect.width * dpr); this.canvas.height = Math.round(rect.height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    const k = Math.max(rect.width / 1000, rect.height / 610);
    ctx.translate((rect.width - 1000 * k) / 2, (rect.height - 610 * k) / 2);
    ctx.scale(k, k);
    if (this.shake > 0 && !this.reducedMotion) ctx.translate(Math.sin(this.time * 90) * this.shake * 14, Math.cos(this.time * 77) * this.shake * 10);
    render(this, ctx);
  };

  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!inWorld(this)) return;
    const c = this.ctx;
    c.save(); c.font = 'bold 15px sans-serif'; c.textAlign = 'center';
    const gate = Math.floor(this.bestRow / PATTERN.length) * PATTERN.length + GATE;
    const text = this.bestRow < 50 ? `KLEURENSTAD · Tolpoort vanaf ${gate} m` : `KLEURENSTAD · ${Math.floor(this.bestRow / PATTERN.length)} tolpoorten gepasseerd`;
    const w = Math.max(380, c.measureText(text).width + 36);
    c.fillStyle = '#241a44cc'; c.beginPath(); c.roundRect(500 - w / 2, 12, w, 34, 10); c.fill();
    c.fillStyle = '#ffe9a6'; c.fillText(text, 500, 34);
    c.restore();
  };

  /* ---------------- per-frame rendering ---------------- */
  function render(g, ctx) {
    const s = state(g), now = performance.now(), dt = clamp((now - s.last) / 1000, 0, 0.1);
    s.last = now;
    const rm = g.reducedMotion, t = rm ? 0 : g.time;

    // Smooth visible position (the engine moves in whole tiles) + facing direction.
    if (s.snap) { s.vx = g.x; s.vr = g.row; s.cx = g.x; s.snap = false; }
    const follow = 1 - Math.exp(-dt * 22);
    s.vx += (g.x - s.vx) * follow; s.vr += (g.row - s.vr) * follow;
    if (Math.abs(g.x - s.px) >= 0.9) s.tyaw = g.x > s.px ? Math.PI / 2 : -Math.PI / 2;
    if (Math.abs(g.row - s.pr) >= 0.9) s.tyaw = g.row > s.pr ? 0 : Math.PI;
    s.px = g.x; s.pr = g.row;
    const showOff = g.mode === 'ready' || (g.idle > 2.2 && g.mode === 'playing');
    const want = showOff ? Math.PI * 0.92 : s.tyaw;
    let dy = mod(want - s.yaw + Math.PI, TAU) - Math.PI;
    s.yaw += dy * (1 - Math.exp(-dt * 9));
    s.cx += ((5 + (s.vx - 5) * 0.32) - s.cx) * (1 - Math.exp(-dt * 4));
    if (g.death) s.deadT += dt; else s.deadT = 0;
    s.blink -= dt; if (s.blink < -0.14) s.blink = 1.6 + Math.random() * 2.6;

    const focus = g.camera + 2.1;
    setCamera(focus, s.cx);
    drawSky(ctx, t);

    const first = Math.floor(focus) - 5, last = Math.floor(focus) + 22;
    // The two building walls are always behind everything on the street, so they are painted first (far to near).
    for (let b = Math.floor(last / 3); b >= Math.floor(first / 3); b--) {
      const ol = newObj(0), or = newObj(0);
      wallBlock(ol, b, -1, focus); wallBlock(or, b, 1, focus);
      flushObjs(ctx, [ol, or]);
    }
    for (let r = last; r >= first; r--) drawRow(g, ctx, s, r, t);

    g.drawOverlay();
    if (g.eagle) drawEagle(g, ctx, s);
  }

  let skyStrip = null, sunSprite = null;
  function drawSky(ctx, t) {
    if (!skyStrip) {
      skyStrip = document.createElement('canvas'); skyStrip.width = 4; skyStrip.height = 610;
      const c = skyStrip.getContext('2d'), grad = c.createLinearGradient(0, 0, 0, 300);
      grad.addColorStop(0, '#4fb6ff'); grad.addColorStop(0.55, '#a9dcff'); grad.addColorStop(1, 'rgb(226,240,255)');
      c.fillStyle = grad; c.fillRect(0, 0, 4, 300); c.fillStyle = 'rgb(226,240,255)'; c.fillRect(0, 300, 4, 310);
      sunSprite = document.createElement('canvas'); sunSprite.width = sunSprite.height = 240;
      const sc = sunSprite.getContext('2d'), sun = sc.createRadialGradient(120, 120, 6, 120, 120, 120);
      sun.addColorStop(0, 'rgba(255,248,190,1)'); sun.addColorStop(0.18, 'rgba(255,236,150,.95)'); sun.addColorStop(1, 'rgba(255,236,150,0)');
      sc.fillStyle = sun; sc.fillRect(0, 0, 240, 240);
    }
    ctx.drawImage(skyStrip, -1200, 0, 3400, 610);
    ctx.fillStyle = 'rgb(226,240,255)'; ctx.fillRect(-1200, 610, 3400, 900); ctx.fillRect(-1200, -600, 3400, 600);
    ctx.fillStyle = '#4fb6ff'; ctx.fillRect(-1200, -600, 3400, 600);
    ctx.drawImage(sunSprite, 670, -68);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const cx = mod(i * 260 + t * (6 + i * 2.5), 1500) - 250, cy = 20 + (i % 3) * 22 + hash(i * 3.1) * 12;
      ctx.ellipse(cx, cy, 52, 15, 0, 0, TAU); ctx.moveTo(cx - 30 + 34, cy + 5); ctx.ellipse(cx - 30, cy + 5, 34, 12, 0, 0, TAU); ctx.moveTo(cx + 34 + 38, cy + 4); ctx.ellipse(cx + 34, cy + 4, 38, 13, 0, 0, TAU); ctx.moveTo(cx + 52, cy);
    }
    ctx.fill();
  }

  function drawRow(g, ctx, s, r, t) {
    const rm = g.reducedMotion;
    const kind = g.kind(r), top = HEIGHT[kind], gate = gateRow(r);
    const dist2 = (x, z) => (x - CAM.x) ** 2 + (z - CAM.z) ** 2;

    /* --- ground slab --- */
    const slab = newObj(0);
    const sideCol = kind === 'grass' ? (gate ? '#7f8fb3' : '#4fae5d') : kind === 'road' ? '#34374d' : '#1d7fb8';
    // slab body (sides) as one box, then the top drawn as tiles
    box(slab, 5, -1.2, r, 11, top + 1.2, 1, sideCol, { top: sideCol, side: sideCol, noOutline: true, seam: true });
    flushObjs(ctx, [slab]);
    const tiles = newObj(0);
    if (kind === 'grass') {
      for (let x = 0; x <= 10; x++) {
        const even = (x + r) % 2 === 0, c = gate ? (even ? '#d3def2' : '#c3d1ea') : even ? '#8be28f' : '#78d483';
        flat(tiles, [[x - 0.5, top, r - 0.5], [x + 0.5, top, r - 0.5], [x + 0.5, top, r + 0.5], [x - 0.5, top, r + 0.5]], [0, 1, 0], c, 4);
      }
    } else if (kind === 'road') {
      flat(tiles, [[-0.5, top, r - 0.5], [10.5, top, r - 0.5], [10.5, top, r + 0.5], [-0.5, top, r + 0.5]], [0, 1, 0], '#565b78', 0);
      if (g.kind(r - 1) === 'road') {
        for (let x = 0; x < 11; x += 2) flat(tiles, [[x - 0.35, top + 0.005, r - 0.53], [x + 0.35, top + 0.005, r - 0.53], [x + 0.35, top + 0.005, r - 0.47], [x - 0.35, top + 0.005, r - 0.47]], [0, 1, 0], '#fff7d6', 1);
      }
    } else {
      flat(tiles, [[-0.5, top, r - 0.5], [10.5, top, r - 0.5], [10.5, top, r + 0.5], [-0.5, top, r + 0.5]], [0, 1, 0], '#3fbdf2', 0);
      for (let i = 0; i < 6; i++) {
        const wx = mod(hash(r * 3.3 + i) * 11 + (rm ? 0 : t * (0.35 + (i % 3) * 0.12) * (r % 2 ? 1 : -1)), 11) - 0.5;
        flat(tiles, [[wx - 0.45, top + 0.004, r - 0.1 + (i % 2) * 0.28 - 0.1], [wx + 0.45, top + 0.004, r - 0.1 + (i % 2) * 0.28 - 0.1], [wx + 0.45, top + 0.004, r - 0.05 + (i % 2) * 0.28 - 0.1], [wx - 0.45, top + 0.004, r - 0.05 + (i % 2) * 0.28 - 0.1]], [0, 1, 0], '#bfeeff', 1);
      }
    }
    flushObjs(ctx, [tiles]);

    /* --- props on this row --- */
    const objs = [];
    if (kind === 'grass') {
      if (gate) gateProps(g, objs, r, top);
      else for (let x = 0; x <= 10; x++) {
        if (g.tree(r, x)) objs.push(treeProp(r, x, top, dist2(x, r)));
        else if (r > 1 && hash(r * 13.1 + x * 7.7) > 0.9) objs.push(flower(r, x, top, dist2(x, r), t, rm));
      }
    }
    if (kind !== 'grass') {
      for (const h of g.hazards(r)) {
        if (h.x < -1.2 || h.x > 11.2) continue;
        const o = newObj(dist2(h.x, r), dist2(h.x, r) < 200 ? 0.024 : 0);
        if (kind === 'water') buildRaft(o, h.x, r, h.len, h.index, t, rm);
        else buildCar(o, h.x, top, r, h.len, h.dir, h.index, t, rm);
        shadow(ctx, h.x, top, r, h.len * 0.55, kind === 'water' ? 0.5 : 0.36, kind === 'water' ? 0.18 : 0.3);
        objs.push(o);
      }
    }

    /* --- the player --- */
    if (r === g.row) {
      const o = newObj(dist2(s.vx, s.vr) - 0.01, 0.034);
      const hopT = g.hop > 0 ? Math.sin((g.hop / 0.18) * Math.PI) : 0;
      let y = kind === 'water' ? RAFT_TOP : top;
      const dying = g.death && !g.eagle, sink = dying && kind === 'water';
      if (sink) y -= Math.min(0.7, s.deadT * 1.2);
      if (g.eagle) y += Math.max(0, g.death - 0.5) * 7;
      const pose = { x: s.vx, y: y + (rm ? 0 : hopT * 0.5) , z: s.vr, yaw: s.yaw, hop: hopT, t, flat: dying && !sink, blink: s.blink < 0, wave: g.mode === 'ready' || (g.idle > 2.2 && g.mode === 'playing'), sinkT: dying ? s.deadT : 0, rm };
      if (!sink) shadow(ctx, s.vx, y > top + 0.5 ? top : y, s.vr, 0.3 - hopT * 0.07, 0.26 - hopT * 0.06, 0.34);
      buildEmko(o, pose);
      objs.push(o);
      if (sink) splash(ctx, s.vx, top, s.vr, s.deadT);
    }
    flushObjs(ctx, objs);

    /* --- both building walls (always after the row's props: they are behind everything on the street) --- */
    if (r % 6 === 0 && r > g.camera + 4.5) { const bo = newObj(0); bunting(bo, r); flushObjs(ctx, [bo]); }
    if (r % 7 === 3 && r > g.camera + 4.5) balloons(ctx, r, t, rm);
  }

  /* ---------------- props ---------------- */
  function treeProp(r, x, top, key) {
    const o = newObj(key, key < 200 ? 0.028 : 0), v = hash(r * 7.3 + x * 3.9);
    if (v < 0.42) { // cartoon tree
      cyl(o, x, top + 0.26, r, 0.085, 0.52, '#a8683a', { seg: 7 });
      ell(o, x, top + 0.78, r, 0.38, 0.36, 0.38, '#3dc45f', { lat: 4, lon: 8 });
      ell(o, x + 0.08, top + 1.08, r - 0.04, 0.24, 0.22, 0.24, '#58db78', { lat: 3, lon: 7 });
    } else if (v < 0.66) { // bush
      ell(o, x - 0.16, top + 0.24, r, 0.26, 0.24, 0.26, '#35b857', { lat: 4, lon: 7 });
      ell(o, x + 0.17, top + 0.22, r + 0.03, 0.24, 0.22, 0.24, '#47cd68', { lat: 4, lon: 7 });
      ell(o, x, top + 0.38, r - 0.04, 0.2, 0.19, 0.2, '#5fe07f', { lat: 3, lon: 7 });
    } else if (v < 0.84) { // gift box
      const cols = ['#ff5a8a', '#ffb400', '#6a8dff'], c = cols[Math.floor(hash(r + x * 2.1) * 3)];
      box(o, x, top, r, 0.62, 0.52, 0.62, c);
      box(o, x, top, r, 0.1, 0.54, 0.64, '#fff4c2', { noOutline: true });
      box(o, x, top, r, 0.64, 0.54, 0.1, '#fff4c2', { noOutline: true });
      ell(o, x - 0.1, top + 0.6, r, 0.12, 0.08, 0.08, '#fff4c2', { lat: 4, lon: 6, noOutline: true });
      ell(o, x + 0.1, top + 0.6, r, 0.12, 0.08, 0.08, '#fff4c2', { lat: 4, lon: 6, noOutline: true });
    } else { // street lamp
      cyl(o, x, top + 0.6, r, 0.05, 1.2, '#4a4468', { seg: 6 });
      box(o, x, top + 1.2, r, 0.3, 0.06, 0.3, '#4a4468');
      ell(o, x, top + 1.34, r, 0.15, 0.13, 0.15, '#fff3a0', { lat: 4, lon: 8, e: true });
    }
    return o;
  }
  function flower(r, x, top, key, t, rm) {
    const o = newObj(key, 0), cols = ['#ff7aa8', '#ffe14a', '#ffffff', '#b58cff'], c = cols[Math.floor(hash(r * 5.1 + x) * 4)];
    const sway = rm ? 0 : Math.sin(t * 2 + x + r) * 0.03;
    cyl(o, x + sway / 2, top + 0.09, r, 0.012, 0.18, '#3fa356', { seg: 4 });
    ell(o, x + sway, top + 0.2, r, 0.065, 0.055, 0.065, c, { lat: 4, lon: 6 });
    return o;
  }
  function gateProps(g, objs, r, top) {
    const gx = gateAt(r);
    for (let x = 0; x <= 10; x++) {
      if (x === gx || x === gx + 1) continue;
      const o = newObj((x - CAM.x) ** 2 + (r - CAM.z) ** 2, (r - CAM.z) < 14 ? 0.026 : 0);
      box(o, x, top, r, 0.96, 0.5, 0.34, '#fff7ee');
      for (let i = 0; i < 3; i++) box(o, x - 0.32 + i * 0.32, top, r - 0.0, 0.16, 0.5, 0.36, '#ff4d5e', { noOutline: true });
      box(o, x, top + 0.5, r, 1.0, 0.07, 0.4, '#ffd23f');
      objs.push(o);
    }
    const o = newObj((gx + 0.5 - CAM.x) ** 2 + (r - CAM.z) ** 2 - 0.4, 0.03);
    for (const px of [gx - 0.5, gx + 2.5 - 0.0]) {
      cyl(o, px, top + 0.9, r, 0.12, 1.8, '#ffffff', { seg: 8 });
      cyl(o, px, top + 0.5, r, 0.125, 0.3, '#ff4d5e', { seg: 8 }); cyl(o, px, top + 1.1, r, 0.125, 0.3, '#ff4d5e', { seg: 8 });
      ell(o, px, top + 1.88, r, 0.16, 0.14, 0.16, '#ffe14a', { lat: 4, lon: 8, e: true });
    }
    box(o, gx + 1, top + 1.86, r, 2.9, 0.22, 0.2, '#6a8dff', {});
    for (let i = 0; i < 6; i++) box(o, gx - 0.25 + i * 0.5, top + 1.88, r - 0.12, 0.22, 0.18, 0.04, i % 2 ? '#ffe14a' : '#ffffff', { noOutline: true });
    objs.push(o);
  }

  function buildCar(o, x, top, r, len, dir, index, t, rm) {
    const pal = ['#ff5a5f', '#ffb400', '#3ec6e0', '#8f6bff', '#59d65f', '#ff8fd0', '#ff8a2a'];
    const v = hash(r * 3.7 + index * 1.9), color = pal[Math.floor(hash(r * 1.3 + index * 5.1) * pal.length)];
    const bob = rm ? 0 : Math.sin(t * 9 + index * 2 + r) * 0.012;
    push(o, mmul(mT(x, top + bob, r), mRY(dir > 0 ? Math.PI / 2 : -Math.PI / 2)));
    const body = v > 0.8 ? '#ffd23f' : color, L2 = len * 0.96;
    const van = v > 0.5 && v <= 0.8;
    box(o, 0, 0.1, 0, 0.64, 0.3, L2, body);
    box(o, 0, 0.4, van ? -0.05 : -0.08, van ? 0.58 : 0.54, van ? 0.34 : 0.26, van ? L2 * 0.78 : L2 * 0.5, '#bfe9ff');
    box(o, 0, van ? 0.74 : 0.66, van ? -0.05 : -0.08, van ? 0.6 : 0.58, 0.06, van ? L2 * 0.8 : L2 * 0.54, body);
    if (v > 0.8) box(o, 0, 0.72, -0.08, 0.2, 0.1, 0.3, '#fff3a0', { noOutline: true });
    for (const sx of [-0.2, 0.2]) {
      box(o, sx, 0.2, L2 / 2, 0.14, 0.09, 0.04, '#fff6b0', { noOutline: true });
      box(o, sx, 0.2, -L2 / 2, 0.14, 0.09, 0.04, '#ff3b4a', { noOutline: true });
    }
    for (const wx of [-0.33, 0.33]) for (const wz of [-L2 * 0.3, L2 * 0.3]) {
      cyl(o, wx, 0.14, wz, 0.14, 0.12, '#2a2540', { axis: 'x', seg: 8, cap: '#cfd3ea', noOutline: true });
    }
    pop(o);
  }
  function buildRaft(o, x, r, len, index, t, rm) {
    const bob = rm ? 0 : Math.sin(t * 2.2 + index * 1.7 + r) * 0.035, w = 0.86;
    push(o, mT(x, bob, r));
    box(o, 0, -0.1, 0, len, 0.36, w, '#c98b4a', { top: '#e6a95e' });
    for (let i = 0; i < Math.floor(len); i++) box(o, -len / 2 + 0.5 + i, RAFT_TOP - 0.01, 0, 0.9, 0.02, 0.8, i % 2 ? '#ff6f91' : '#ffd23f', { noOutline: true });
    for (const sx of [-1, 1]) {
      cyl(o, sx * (len / 2 - 0.15), RAFT_TOP + 0.12, w / 2 - 0.1, 0.07, 0.24, '#7a4a28', { seg: 6 });
      cyl(o, sx * (len / 2 - 0.15), RAFT_TOP + 0.12, -(w / 2 - 0.1), 0.07, 0.24, '#7a4a28', { seg: 6 });
    }
    cyl(o, len / 2 - 0.4, RAFT_TOP + 0.45, 0, 0.025, 0.9, '#f4f0ff', { seg: 5 });
    const wave = rm ? 0 : Math.sin(t * 5 + index) * 0.06;
    flat(o, [[len / 2 - 0.4, RAFT_TOP + 0.88, 0], [len / 2 - 0.4, RAFT_TOP + 0.62, 0], [len / 2 - 0.05, RAFT_TOP + 0.75, wave]], [0, 0, -1], '#ff4d6d', 2);
    flat(o, [[len / 2 - 0.4, RAFT_TOP + 0.88, 0], [len / 2 - 0.05, RAFT_TOP + 0.75, wave], [len / 2 - 0.4, RAFT_TOP + 0.62, 0]], [0, 0, 1], '#ff4d6d', 2);
    pop(o);
  }

  /* ---------------- walls, bunting, balloons ---------------- */
  const WALLS = ['#ff9eb5', '#ffd36b', '#7fd6ff', '#b79cff', '#8ee6a8', '#ffa86b'];
  function wallBlock(o, b, side, focus) {
    const r0 = b * 3, zc = r0 + 1, hv = hash(b * 5.7 + (side > 0 ? 91 : 3)), h = 4.4 + hv * 5.2;
    const col = WALLS[Math.floor(hash(b * 3.3 + side * 7.7) * WALLS.length)];
    const inner = side < 0 ? MAP_MIN : MAP_MAX, cx = inner + side * 7, nx = -side;
    box(o, cx, -1.2, zc, 14, h + 1.2, 3, col, { top: '#fff4d9', side: col, noOutline: true, seam: true });
    for (let k = 0; k < 3; k++) {
      const r = r0 + k;
      // striped shop awning above the ground floor
      const ac = mod(r, 2) ? '#ff4d5e' : '#ffffff', ax = inner + nx * 0.46, ay = 1.0;
      flat(o, [[inner + nx * 0.01, ay + 0.1, r - 0.49], [ax, ay + 0.1, r - 0.49], [ax, ay + 0.1, r + 0.49], [inner + nx * 0.01, ay + 0.1, r + 0.49]], [0, 1, 0], ac, 2);
      flat(o, [[inner + nx * 0.01, ay, r - 0.49], [ax, ay, r - 0.49], [ax, ay + 0.1, r - 0.49], [inner + nx * 0.01, ay + 0.1, r - 0.49]], [0, 0, -1], ac, 0);
      if (r > focus + 15) continue; // windows too far away to notice
      for (let y = 1.4, f = 0; y + 0.75 < h - 0.3; y += 1.35, f++) {
        const lit = hash(r * 1.7 + f * 4.3 + side) > 0.35, x = inner + nx * 0.012;
        flat(o, [[x, y, r - 0.3], [x, y, r + 0.3], [x, y + 0.78, r + 0.3], [x, y + 0.78, r - 0.3]], [nx, 0, 0], lit ? '#ffe9a0' : '#7fa6df', 3);
      }
    }
    box(o, inner + nx * 0.07, -0.2, r0 - 0.5, 0.16, h + 0.2, 0.18, '#fff4d9', { noOutline: true });
    if (hv > 0.55) { cyl(o, inner + side * 2.5, h + 0.45, zc, 0.32, 0.9, '#9a7bd6', { seg: 8 }); cone(o, inner + side * 2.5, h + 0.9, zc, 0.4, 0.38, '#ff6f91', { seg: 8 }); }
  }
  function bunting(o, r) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([lerp(MAP_MIN, MAP_MAX, u), 4.35 - Math.sin(u * Math.PI) * 0.7, r]); }
    o.lines.push({ pts, color: '#fff7e0', w: 2 });
    const cols = ['#ff5a8a', '#ffd23f', '#3ec6e0', '#8f6bff', '#59d65f'];
    for (let i = 1; i < 12; i++) {
      const a = pts[i];
      flat(o, [[a[0] - 0.2, a[1], r], [a[0] + 0.2, a[1], r], [a[0], a[1] - 0.45, r]], [0, 0, -1], cols[i % 5], 3);
    }
  }
  function balloons(ctx, r, t, rm) {
    const o = newObj(0), cols = ['#ff5a8a', '#ffd23f', '#3ec6e0', '#8f6bff'];
    for (let i = 0; i < 2; i++) {
      const bx = 1.5 + hash(r * 2.1 + i * 7) * 7, by = 3.1 + hash(r + i) * 1.1 + (rm ? 0 : Math.sin(t * 1.4 + r + i * 2) * 0.18);
      ell(o, bx, by, r, 0.28, 0.34, 0.28, cols[(r + i) % 4], { lat: 4, lon: 8 });
      o.lines.push({ pts: [[bx, by - 0.34, r], [bx, by - 1.1, r]], color: '#ffffff', w: 1.4 });
    }
    o.outline = 0.02;
    flushObjs(ctx, [o]);
  }
  function splash(ctx, x, top, z, T) {
    for (let i = 0; i < 3; i++) {
      const k = clamp(T * 1.4 - i * 0.25, 0, 1);
      if (k <= 0 || k >= 1) continue;
      const pts = [];
      for (let a = 0; a < 16; a++) pts.push(project(x + Math.cos((a / 16) * TAU) * (0.2 + k * 0.7), top + 0.02, z + Math.sin((a / 16) * TAU) * (0.2 + k * 0.7)));
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; ctx.lineWidth = 3;
      ctx.beginPath(); pts.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.stroke();
    }
  }
  function drawEagle(g, ctx, s) {
    const a = project(s.vx, 0, s.vr), up = Math.max(0, g.death - 0.5) * 250, c = Math.max(0, 0.5 - g.death) * 1100;
    const x = a[0], y = a[1] - 80 - up;
    ctx.fillStyle = '#634c3c';
    ctx.beginPath(); [[-100, -35], [-30, -15], [0, -28], [30, -15], [100, -35], [48, 6], [-48, 6]].forEach(([px, py], i) => (i ? ctx.lineTo(x + px - c, y + py) : ctx.moveTo(x + px - c, y + py))); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e9cc'; ctx.fillRect(x - 9 - c, y - 18, 18, 21);
    ctx.fillStyle = '#dba74a'; ctx.fillRect(x - 4 - c, y + 3, 12, 7);
  }

  /* ---------------- Emko himself ---------------- */
  function buildEmko(o, P) {
    const skin = '#ffcfa8', hood = '#ff8a2a', hoodDark = '#e46a10', pants = '#2f4fcf', hair = '#46e0b8', hairDark = '#1d8a6e';
    const sq = P.flat ? [1.5, 0.22, 1.5] : [1 - P.hop * 0.08, 1 + P.hop * 0.16 + (P.rm ? 0 : Math.sin(P.t * 3.2) * 0.012), 1 - P.hop * 0.08];
    push(o, mmul(mT(P.x, P.y, P.z), mmul(mRY(P.yaw), mS(sq[0], sq[1], sq[2]))));
    const run = P.hop > 0.01 ? Math.sin(P.hop * 17) : 0, swing = run * 0.9;

    // legs & shoes
    for (const s of [-1, 1]) {
      push(o, mmul(mT(s * 0.12, 0.34, 0), mRX(s * swing * 0.8 - (P.hop > 0.01 ? 0.25 : 0))));
      cyl(o, 0, -0.12, 0, 0.075, 0.24, pants, { seg: 8, noOutline: false });
      ell(o, 0, -0.245, 0.05, 0.125, 0.085, 0.18, '#ffffff', { lat: 5, lon: 9 });
      ell(o, 0, -0.3, 0.05, 0.13, 0.035, 0.19, '#3b3b55', { lat: 3, lon: 9, noOutline: true });
      ell(o, 0, -0.225, 0.2, 0.07, 0.05, 0.05, '#ff5a5f', { lat: 4, lon: 7, noOutline: true });
      pop(o);
    }
    // torso (hoodie) with hem, hood and lightning bolts front and back
    ell(o, 0, 0.56, 0, 0.27, 0.26, 0.22, hood, { lat: 6, lon: 12 });
    ell(o, 0, 0.38, 0, 0.255, 0.075, 0.205, hoodDark, { lat: 3, lon: 12, noOutline: true });
    ell(o, 0, 0.77, -0.12, 0.2, 0.11, 0.11, hoodDark, { lat: 4, lon: 10 });
    const bolt = (zs) => [[0.05, 0.7], [-0.07, 0.54], [-0.005, 0.54], [-0.04, 0.42], [0.08, 0.59], [0.015, 0.59]].map(([x, y]) => [x * zs, y, 0.236 * zs]);
    flat(o, bolt(1), [0, 0, 1], '#ffe14a', 2);
    flat(o, bolt(-1), [0, 0, -1], '#ffe14a', 2);
    // arms
    for (const s of [-1, 1]) {
      const waving = P.wave && s === 1;
      const ang = waving ? 2.55 + (P.rm ? 0 : Math.sin(P.t * 9) * 0.4) : s * 0.2;
      push(o, mmul(mT(s * 0.29, 0.69, 0), mmul(mRZ(ang), mRX(waving ? 0 : -s * swing))));
      cyl(o, 0, -0.1, 0, 0.065, 0.22, hood, { seg: 8 });
      ell(o, 0, -0.22, 0, 0.072, 0.04, 0.072, hoodDark, { lat: 3, lon: 8, noOutline: true });
      ell(o, 0, -0.29, 0, 0.066, 0.066, 0.066, skin, { lat: 5, lon: 8 });
      pop(o);
    }
    // head
    push(o, mT(0, 0.82, 0));
    ell(o, 0, 0.24, 0, 0.4, 0.36, 0.38, skin, { lat: 9, lon: 16 });
    for (const s of [-1, 1]) ell(o, s * 0.4, 0.22, 0, 0.055, 0.075, 0.05, skin, { lat: 4, lon: 7 });
    // hair: cap, fringe and spikes
    ell(o, 0, 0.22, -0.06, 0.43, 0.34, 0.43, hair, { lat: 6, lon: 14, t0: 0.42, t1: Math.PI / 2 });
    ell(o, 0, 0.47, 0.25, 0.3, 0.08, 0.12, hair, { lat: 3, lon: 9 });
    ell(o, 0, 0.17, -0.34, 0.36, 0.17, 0.1, hair, { lat: 3, lon: 10 });
    for (const [sx, sz, tz, tx, h] of [[0, -0.02, 0, 0, 0.34], [0.22, 0, -0.6, 0, 0.28], [-0.22, 0, 0.6, 0, 0.28], [0, -0.22, 0, -0.55, 0.28], [0, 0.17, 0, 0.55, 0.22]]) {
      push(o, mmul(mT(sx, 0.52, sz), mmul(mRZ(tz), mRX(tx))));
      cone(o, 0, 0, 0, 0.11, h, hair, { seg: 5 });
      pop(o);
    }
    // face
    const blink = P.blink ? 0.12 : 1;
    for (const s of [-1, 1]) {
      ell(o, s * 0.14, 0.27, 0.335, 0.095, 0.12 * blink, 0.055, '#ffffff', { lat: 5, lon: 9, noOutline: true });
      ell(o, s * 0.14, 0.265, 0.375, 0.052, 0.078 * blink, 0.03, '#1b1530', { lat: 4, lon: 8, noOutline: true });
      if (!P.blink) ell(o, s * 0.14 + 0.02, 0.3, 0.395, 0.02, 0.025, 0.015, '#ffffff', { lat: 3, lon: 6, noOutline: true, e: true });
      push(o, mmul(mT(s * 0.15, 0.44, 0.34), mRZ(-s * (P.wave ? 0.1 : 0.22))));
      box(o, 0, -0.015, 0, 0.13, 0.03, 0.03, hairDark, { noOutline: true });
      pop(o);
      ell(o, s * 0.245, 0.14, 0.29, 0.06, 0.04, 0.03, '#ff8fa3', { lat: 3, lon: 8, noOutline: true });
    }
    ell(o, 0, 0.19, 0.375, 0.036, 0.03, 0.03, '#f0b48c', { lat: 4, lon: 7, noOutline: true });
    ell(o, 0, 0.085, 0.345, 0.1, 0.055, 0.035, '#7a1f3d', { lat: 4, lon: 10, noOutline: true });
    ell(o, 0, 0.058, 0.352, 0.05, 0.025, 0.022, '#ff7a8a', { lat: 3, lon: 8, noOutline: true });
    pop(o);
    // dizzy stars when knocked out
    if (P.sinkT) for (let i = 0; i < 3; i++) {
      const a = P.sinkT * 5 + (i * TAU) / 3;
      ell(o, Math.cos(a) * 0.4, 1.5, Math.sin(a) * 0.4, 0.07, 0.07, 0.07, '#ffe14a', { lat: 3, lon: 5, e: true, noOutline: true });
    }
    pop(o);
  }
}

/* ------------------------------------------------------------------ soundtrack */
export function startEmkoMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.04; master.connect(context.destination);
  const lead = [72, null, 76, 79, 76, null, 74, 72, 79, null, 76, 74, 72, null, 67, null, 69, null, 72, 76, 74, null, 72, 69, 67, null, 72, 74, 76, null, 79, null];
  const roots = [48, 48, 45, 43];
  const noise = context.createBuffer(1, context.sampleRate * 0.25, context.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const active = new Set();
  let step = 0, next = context.currentTime + 0.05;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const tone = (pitch, when, dur, vol, type) => {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(hz(pitch), when);
    gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(vol, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain); gain.connect(master);
    active.add(osc); osc.onended = () => { active.delete(osc); osc.disconnect(); gain.disconnect(); };
    osc.start(when); osc.stop(when + dur + 0.03);
  };
  const kick = (when) => {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.frequency.setValueAtTime(150, when); osc.frequency.exponentialRampToValueAtTime(42, when + 0.12);
    gain.gain.setValueAtTime(0.55, when); gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    osc.connect(gain); gain.connect(master);
    active.add(osc); osc.onended = () => { active.delete(osc); osc.disconnect(); gain.disconnect(); };
    osc.start(when); osc.stop(when + 0.2);
  };
  const tick = (when, vol, dur, freq) => {
    const src = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    src.buffer = noise; filter.type = 'highpass'; filter.frequency.value = freq;
    gain.gain.setValueAtTime(vol, when); gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    active.add(src); src.onended = () => { active.delete(src); src.disconnect(); filter.disconnect(); gain.disconnect(); };
    src.start(when); src.stop(when + dur + 0.02);
  };
  const schedule = () => {
    while (next < context.currentTime + 0.25) {
      const bar = Math.floor(step / 8), s8 = step % 8, root = roots[bar % 4], note = lead[step % lead.length];
      if (s8 % 2 === 0) kick(next);
      if (s8 % 2 === 1) tick(next, 0.12, 0.05, 7000);
      if (s8 === 4) tick(next, 0.2, 0.12, 1800);
      if (s8 === 0 || s8 === 3 || s8 === 6) tone(root, next, 0.2, 0.2, 'triangle');
      if (note) tone(note, next, 0.2, 0.09, 'square');
      if (s8 === 2 || s8 === 5) tone(root + 19, next, 0.1, 0.035, 'square');
      step++; next += 0.235;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 80);
  return () => {
    window.clearInterval(timer);
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.02);
    for (const node of active) { try { node.stop(context.currentTime + 0.05); } catch {} }
    window.setTimeout(() => master.disconnect(), 100);
  };
}
