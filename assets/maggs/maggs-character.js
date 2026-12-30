// Maggs · 3D character (procedural, rigged).
// Builds a skinned-by-hierarchy character: every body part is parented to a named bone (THREE.Group),
// so the whole thing can be driven by pose data (see maggs-animations.js) and by arm IK.
// Units: metres, +Z = the direction she faces, +X = her left side, character height ~1.68 m.
import * as THREE from './vendor/three.module.min.js';
import { MAGGS_CONFIG as CFG } from './maggs-config.js';

const C = CFG.colors;
const V3 = THREE.Vector3;
const DOWN = new V3(0, -1, 0);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ materials */
const toonGradient = (() => {
  const d = new Uint8Array([60, 128, 206, 255]);
  const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const rimColor = new THREE.Color(C.rim);
function toon(color, { rim = 0.5, emissive = 0 } = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient });
  if (emissive) { m.emissive = new THREE.Color(color); m.emissiveIntensity = emissive; }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: rimColor };
    sh.uniforms.rimK = { value: rim };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimK;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' +
        'float rimF = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n' +
        'totalEmissiveRadiance += rimColor * rimF * rimK;');
  };
  m.customProgramCacheKey = () => 'maggs-toon';
  return m;
}

const outlineCache = new Map();
function outlineMaterial(t) {
  const key = Math.round(t * 20000);
  if (outlineCache.has(key)) return outlineCache.get(key);
  const m = new THREE.MeshBasicMaterial({ color: C.outline, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${t.toFixed(5)};`);
  };
  m.customProgramCacheKey = () => 'maggs-outline-' + key;
  outlineCache.set(key, m);
  return m;
}

const MAT = {};
function buildMaterials() {
  MAT.skin = toon(C.skin, { rim: 0.35 });
  MAT.hair = toon(C.hair, { rim: 0.3 });
  MAT.hairDark = toon(C.hairDark, { rim: 0.3 });
  MAT.hairLight = toon(C.hairLight, { rim: 0.3 });
  MAT.shirt = toon(C.turquoise, { rim: 0.5 });
  MAT.shirtDark = toon(C.turquoiseDark, { rim: 0.4 });
  MAT.pink = toon(C.pink, { rim: 0.4, emissive: 0.25 });
  MAT.sleeve = toon(C.sleeve, { rim: 1.0 });
  MAT.headset = toon(C.headset, { rim: 0.8 });
  MAT.headsetDark = toon(C.headsetDark, { rim: 0.8 });
  MAT.shoe = toon(C.shoe, { rim: 0.5 });
  MAT.sole = toon(C.sole, { rim: 0.4, emissive: 0.2 });
  MAT.white = toon(0xfff6f6, { rim: 0.3 });
  MAT.short = toon(0x3a2f52, { rim: 0.8 });
  MAT.mouthIn = toon(0x8a1f3d);
}

/* ------------------------------------------------------------------ geometry helpers */
// A tube with a per-ring radius function and optional flattening, using parallel-transport frames.
function taperedTube(points, radiusFn, seg = 8, flat = 1, refN = new V3(0, 0, 1)) {
  const n = points.length;
  const T = points.map((p, i) => points[Math.min(i + 1, n - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize());
  const pos = [], nor = [], idx = [], uv = [];
  let N = refN.clone().sub(T[0].clone().multiplyScalar(refN.dot(T[0])));
  if (N.lengthSq() < 1e-6) N.set(1, 0, 0);
  N.normalize();
  const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    if (i > 0) { q.setFromUnitVectors(T[i - 1], T[i]); N.applyQuaternion(q); N.sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize(); }
    const B = new V3().crossVectors(T[i], N).normalize();
    const r = radiusFn(i / (n - 1));
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU, c = Math.cos(a), s = Math.sin(a);
      const off = N.clone().multiplyScalar(c * flat * r).add(B.clone().multiplyScalar(s * r));
      pos.push(points[i].x + off.x, points[i].y + off.y, points[i].z + off.z);
      const nn = N.clone().multiplyScalar(c / flat).add(B.clone().multiplyScalar(s)).normalize();
      nor.push(nn.x, nn.y, nn.z);
      uv.push(j / seg, i / (n - 1));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function bezier(p0, p1, p2, n = 14) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), u = 1 - t;
    out.push(new V3(u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y, u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z));
  }
  return out;
}

// Anime head: unit sphere with a tapered jaw. Used for both the skin and the face decal so they stay aligned.
function jaw(g) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0.05) {
      const t = clamp((0.05 - y) / 1.05, 0, 1), e = t * t * (3 - 2 * t);
      p.setXYZ(i, x * (1 - 0.34 * e), y * (1 + 0.04 * e), z * (1 - 0.14 * e));
    }
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ face painter */
const FACE_PX = 1024;
const EYE_X = { L: 358, R: 154 }; // her left eye is on +X = the right side of the texture
const EYE_Y = 236;
const MOUTH = { x: 256, y: 412 };

const EXPR = {
  neutral:   { eye: 'open', open: 1.0, mouth: 'smile', brow: 0 },
  smile:     { eye: 'open', open: 1.0, mouth: 'smile', brow: 0.1, blush: 0.5 },
  playful:   { eye: 'open', open: 0.86, mouth: 'smirk', brow: 0.2, browAsym: 1, blush: 0.6 },
  happy:     { eye: 'open', open: 1.0, mouth: 'open', mouthBase: 0.5, brow: 0.25, blush: 0.7 },
  laugh:     { eye: 'arc', mouth: 'laugh', mouthBase: 0.75, brow: 0.35, blush: 1.0 },
  surprised: { eye: 'open', open: 1.15, small: true, mouth: 'o', brow: 0.9, blush: 0.3 },
  excited:   { eye: 'open', open: 1.1, sparkle: true, mouth: 'open', mouthBase: 0.8, brow: 0.5, blush: 0.9 },
  wink:      { eye: 'open', open: 1.0, winkL: true, mouth: 'smirk', brow: 0.2, browAsym: 1, blush: 0.8, tongue: true },
  effort:    { eye: 'open', open: 0.55, mouth: 'grit', brow: -0.7, blush: 0.6 },
};

function paintFace(ctx, st) {
  const S = FACE_PX / 512;
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.clearRect(0, 0, 512, 512);
  const e = EXPR[st.expr] || EXPR.neutral;
  const dark = '#3a0f24', irisA = '#' + C.eyeIris.toString(16).padStart(6, '0'), irisB = '#' + C.eyeIrisDark.toString(16).padStart(6, '0');
  const hairCol = '#' + C.hairDark.toString(16).padStart(6, '0');
  const blink = st.blink || 0;

  // blush
  const bl = (e.blush || 0.4);
  for (const x of [128, 384]) {
    const g = ctx.createRadialGradient(x, 336, 2, x, 336, 46);
    g.addColorStop(0, `rgba(255,96,140,${0.5 * bl})`); g.addColorStop(1, 'rgba(255,96,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, 336, 50, 30, 0, 0, TAU); ctx.fill();
  }
  // nose
  ctx.strokeStyle = 'rgba(214,120,110,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(256, 318); ctx.quadraticCurveTo(250, 338, 260, 340); ctx.stroke();

  // eyes
  for (const side of ['L', 'R']) {
    const cx = EYE_X[side], cy = EYE_Y, s = side === 'L' ? 1 : -1; // s>0 => outer corner towards +x
    const closedWink = e.winkL && side === 'L';
    const arc = e.eye === 'arc' || closedWink;
    if (arc) {
      ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy + (closedWink ? 22 : 26), closedWink ? 36 : 40, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx + s * 36, cy - 4); ctx.lineTo(cx + s * 50, cy - 12); ctx.stroke();
    } else {
      const open = clamp(e.open * (1 - blink), 0.04, 1.2);
      const w = 44, h = 56 * open;
      const look = st.look || [0, 0];
      // almond clip
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - s * w * 0.95, cy + 6);
      ctx.quadraticCurveTo(cx - s * w * 0.2, cy - h * 1.9 - 4, cx + s * w * 1.05, cy - 4 - h * 0.1);
      ctx.quadraticCurveTo(cx + s * w * 0.3, cy + h * 1.5 + 6, cx - s * w * 0.95, cy + 6);
      ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#fff7f7'; ctx.fillRect(cx - 70, cy - 90, 140, 180);
      // iris
      const ir = e.small ? 0.72 : 1;
      const ix = cx + look[0] * 10, iy = cy + 2 + look[1] * 8;
      const g = ctx.createLinearGradient(0, iy - 48, 0, iy + 48);
      g.addColorStop(0, irisB); g.addColorStop(0.55, irisA); g.addColorStop(1, '#ff8fb8');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ix, iy, 31 * ir, 48 * ir, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(ix, iy, 14 * ir, 24 * ir, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix - 10, iy - 16, 9 * ir, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ix + 10, iy + 20, 4.5 * ir, 0, TAU); ctx.fill();
      if (e.sparkle) {
        ctx.fillStyle = '#fff';
        for (const [dx, dy, r] of [[12, -2, 6], [-14, 22, 4]]) { ctx.beginPath(); ctx.moveTo(ix + dx, iy + dy - r * 2); ctx.lineTo(ix + dx + r * .5, iy + dy - r * .5); ctx.lineTo(ix + dx + r * 2, iy + dy); ctx.lineTo(ix + dx + r * .5, iy + dy + r * .5); ctx.lineTo(ix + dx, iy + dy + r * 2); ctx.lineTo(ix + dx - r * .5, iy + dy + r * .5); ctx.lineTo(ix + dx - r * 2, iy + dy); ctx.lineTo(ix + dx - r * .5, iy + dy - r * .5); ctx.closePath(); ctx.fill(); }
      }
      // upper lid shadow
      const sg = ctx.createLinearGradient(0, cy - h * 1.6, 0, cy - h * 0.2);
      sg.addColorStop(0, 'rgba(90,10,40,0.55)'); sg.addColorStop(1, 'rgba(90,10,40,0)');
      ctx.fillStyle = sg; ctx.fillRect(cx - 70, cy - h * 1.9 - 6, 140, h * 1.5);
      ctx.restore();
      // lash line
      ctx.strokeStyle = dark; ctx.lineCap = 'round'; ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx - s * w * 0.95, cy + 6);
      ctx.quadraticCurveTo(cx - s * w * 0.2, cy - h * 1.9 - 4, cx + s * w * 1.05, cy - 4 - h * 0.1);
      ctx.stroke();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx + s * w * 1.05, cy - 4 - h * 0.1); ctx.lineTo(cx + s * (w * 1.05 + 16), cy - 16 - h * 0.1); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(58,15,36,0.7)';
      ctx.beginPath(); ctx.moveTo(cx - s * w * 0.8, cy + 8); ctx.quadraticCurveTo(cx + s * w * 0.3, cy + h * 1.5 + 8, cx + s * w * 0.95, cy + 2); ctx.stroke();
    }
    // brows
    const raise = (e.brow || 0) * 22 + (e.browAsym && side === 'R' ? 12 : 0);
    const by = cy - 88 - raise, tilt = (e.brow || 0) < 0 ? -s * -14 : s * 6 * 0;
    ctx.fillStyle = hairCol; ctx.beginPath();
    ctx.moveTo(cx - s * 44, by + 10 + (e.brow < 0 ? -s * 0 : 0));
    ctx.quadraticCurveTo(cx - s * 6, by - 14 + tilt * 0.3, cx + s * 52, by + 6 + (e.brow < 0 ? 14 : -4));
    ctx.quadraticCurveTo(cx - s * 6, by - 5 + tilt * 0.3, cx - s * 44, by + 14);
    ctx.fill();
  }

  // mouth
  const mx = MOUTH.x, my = MOUTH.y;
  ctx.save(); ctx.translate(mx, my); ctx.scale(1.4, 1.4); ctx.translate(-mx, -my);
  const mo = clamp((e.mouthBase || 0) + (st.mouth || 0) * 0.6, 0, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const lip = '#7a1f3a';
  const openMouth = (w, depth, flat) => {
    ctx.beginPath();
    ctx.moveTo(mx - w, my - 4);
    ctx.quadraticCurveTo(mx, my - 4 + flat, mx + w, my - 4);
    ctx.quadraticCurveTo(mx + w * 0.7, my + depth, mx, my + depth + 6);
    ctx.quadraticCurveTo(mx - w * 0.7, my + depth, mx - w, my - 4);
    ctx.closePath();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#9a2547'; ctx.fillRect(mx - w - 4, my - 10, w * 2 + 8, depth + 30);
    ctx.fillStyle = '#ff7f9f'; ctx.beginPath(); ctx.ellipse(mx, my + depth + 4, w * 0.62, depth * 0.55, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fffafa'; ctx.fillRect(mx - w, my - 8, w * 2, 11 + mo * 4);
    ctx.restore();
    ctx.strokeStyle = lip; ctx.lineWidth = 5; ctx.stroke();
  };
  if (e.mouth === 'smile') {
    ctx.strokeStyle = lip; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx - 34, my - 4); ctx.quadraticCurveTo(mx, my + 20, mx + 34, my - 4); ctx.stroke();
    if (mo > 0.1) openMouth(30, 10 + mo * 26, 4);
  } else if (e.mouth === 'smirk') {
    ctx.strokeStyle = lip; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx - 32, my + 2); ctx.quadraticCurveTo(mx - 2, my + 22, mx + 38, my - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx + 38, my - 14); ctx.lineTo(mx + 46, my - 20); ctx.stroke();
    if (e.tongue) { ctx.fillStyle = '#ff7f9f'; ctx.beginPath(); ctx.ellipse(mx + 6, my + 17, 13, 9, 0.2, 0, Math.PI); ctx.fill(); ctx.strokeStyle = lip; ctx.lineWidth = 3; ctx.stroke(); }
    if (mo > 0.1) openMouth(28, 8 + mo * 22, 3);
  } else if (e.mouth === 'open') openMouth(40, 20 + mo * 36, 6);
  else if (e.mouth === 'laugh') openMouth(48, 30 + mo * 46, 2);
  else if (e.mouth === 'o') {
    ctx.fillStyle = '#9a2547'; ctx.beginPath(); ctx.ellipse(mx, my + 6, 17, 22 + mo * 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = lip; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#ff7f9f'; ctx.beginPath(); ctx.ellipse(mx, my + 17, 9, 7, 0, 0, TAU); ctx.fill();
  } else if (e.mouth === 'grit') {
    ctx.fillStyle = '#fffafa'; ctx.beginPath(); ctx.roundRect(mx - 34, my - 6, 68, 24, 8); ctx.fill();
    ctx.strokeStyle = lip; ctx.lineWidth = 5; ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(122,31,58,0.6)';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(mx + i * 13, my - 5); ctx.lineTo(mx + i * 13, my + 17); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(mx - 34, my + 6); ctx.lineTo(mx + 34, my + 6); ctx.stroke();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ character */
export function createMaggs() {
  buildMaterials();
  const geoms = [];
  const root = new THREE.Group(); root.name = 'Maggs'; root.rotation.order = 'YXZ';
  const B = {}; // named bones

  const bone = (name, parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); B[name] = g; return g;
  };
  const mesh = (geo, mat, parent, { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], ol = 0.0035, name } = {}) => {
    geoms.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p); m.scale.set(...s); m.rotation.set(...r);
    if (name) m.name = name;
    parent.add(m);
    if (ol) {
      const k = (Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2])) / 3;
      const o = new THREE.Mesh(geo, outlineMaterial(ol / k)); o.name = 'outline'; m.add(o);
    }
    return m;
  };
  const sph = (rad, mat, parent, opt = {}) => mesh(new THREE.SphereGeometry(rad, 20, 14), mat, parent, opt);
  const limb = (parent, len, r0, r1, mat, ol = 0.003) => {
    mesh(new THREE.CylinderGeometry(r0, r1, len, 16, 1), mat, parent, { p: [0, -len / 2, 0], ol });
    mesh(new THREE.SphereGeometry(r0, 16, 12), mat, parent, { ol });
  };

  /* ---- skeleton */
  const pelvis = bone('pelvis', root, 0, 0.86, 0);
  const spine = bone('spine', pelvis, 0, 0.0, 0);
  const chest = bone('chest', spine, 0, 0.19, 0);
  const neck = bone('neck', chest, 0, 0.27, 0);
  const head = bone('head', neck, 0, 0.06, 0);
  head.scale.setScalar(1.1);

  /* ---- torso (shirt) */
  mesh(new THREE.CapsuleGeometry(0.1, 0.1, 6, 16), MAT.shirt, spine, { p: [0, 0.095, 0], s: [1.05, 1, 0.74] });
  mesh(new THREE.CapsuleGeometry(0.118, 0.07, 6, 16), MAT.shirt, chest, { p: [0, 0.1, 0], s: [1.22, 1, 0.76] });
  mesh(new THREE.CapsuleGeometry(0.1, 0.02, 6, 16), MAT.short, pelvis, { p: [0, -0.02, 0], s: [1.2, 0.9, 0.85] });
  // neck + upper chest skin
  mesh(new THREE.CylinderGeometry(0.033, 0.038, 0.1, 14), MAT.skin, chest, { p: [0, 0.255, 0] });
  mesh(new THREE.SphereGeometry(0.075, 18, 12, 0, TAU, 0, Math.PI * 0.5), MAT.skin, chest, { p: [0, 0.205, 0.02], s: [1.1, 0.6, 0.8], ol: 0 });
  // collar + piping
  for (const s of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.075, 0.05, 0.012), MAT.shirtDark, chest, { p: [s * 0.04, 0.245, 0.092], r: [-0.45, s * 0.25, -s * 0.55], ol: 0.002 });
    mesh(new THREE.BoxGeometry(0.008, 0.075, 0.014), MAT.pink, chest, { p: [s * 0.062, 0.235, 0.099], r: [-0.45, s * 0.25, -s * 0.55 + s * 0.15], ol: 0 });
  }
  mesh(new THREE.TorusGeometry(0.056, 0.007, 8, 24), MAT.pink, chest, { p: [0, 0.262, 0.0], r: [Math.PI / 2, 0, 0], s: [1.05, 1.05, 1], ol: 0 });
  mesh(new THREE.BoxGeometry(0.012, 0.15, 0.01), MAT.shirtDark, chest, { p: [0, 0.1, 0.092], ol: 0 });
  mesh(new THREE.BoxGeometry(0.05, 0.045, 0.012), MAT.shirtDark, chest, { p: [0.07, 0.07, 0.093], ol: 0.002 });
  sph(0.008, MAT.pink, chest, { p: [0.07, 0.078, 0.101], ol: 0 });
  mesh(new THREE.TorusGeometry(0.108, 0.007, 8, 28), MAT.pink, spine, { p: [0, 0.015, 0], r: [Math.PI / 2, 0, 0], s: [1.08, 0.78, 1], ol: 0 });

  /* ---- skirt (pleated, on a spring node) */
  const skirt = bone('skirt', pelvis, 0, 0.02, 0);
  {
    const g = new THREE.CylinderGeometry(0.125, 0.255, 0.24, 40, 1, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x);
      const k = 1 + 0.07 * Math.cos(a * 10) * (0.4 + (0.12 - y) * 3);
      p.setXYZ(i, x * k, y, z * k * 0.92);
    }
    g.computeVertexNormals();
    const m = mesh(g, MAT.shirtDark, skirt, { p: [0, -0.12, 0], ol: 0 });
    m.material = m.material.clone(); m.material.side = THREE.DoubleSide;
    const o = new THREE.Mesh(g, outlineMaterial(0.0035)); m.add(o);
    mesh(new THREE.TorusGeometry(0.252, 0.011, 8, 48), MAT.pink, skirt, { p: [0, -0.238, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1], ol: 0 });
    mesh(new THREE.TorusGeometry(0.19, 0.006, 8, 40), MAT.pink, skirt, { p: [0, -0.15, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.92, 1], ol: 0 });
  }

  /* ---- legs */
  const feet = {};
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const hip = bone('hip' + side, pelvis, sx * 0.082, -0.02, 0);
    limb(hip, 0.4, 0.07, 0.052, MAT.skin);
    const knee = bone('knee' + side, hip, 0, -0.4, 0);
    limb(knee, 0.36, 0.052, 0.036, MAT.skin);
    const ankle = bone('ankle' + side, knee, 0, -0.36, 0);
    const foot = bone('foot' + side, ankle, 0, 0, 0);
    mesh(new THREE.SphereGeometry(1, 18, 12), MAT.shoe, foot, { p: [0, -0.034, 0.045], s: [0.046, 0.044, 0.112] });
    mesh(new THREE.SphereGeometry(1, 14, 10), MAT.shoe, foot, { p: [0, -0.012, -0.012], s: [0.042, 0.052, 0.05] });
    mesh(new THREE.BoxGeometry(0.088, 0.016, 0.24), MAT.sole, foot, { p: [0, -0.068, 0.05], ol: 0.002 });
    mesh(new THREE.TorusGeometry(0.042, 0.007, 8, 18), MAT.pink, foot, { p: [0, 0.018, -0.006], r: [Math.PI / 2, 0, 0], ol: 0 });
    mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.045, 14, 1, true), MAT.shoe, foot, { p: [0, 0.008, -0.008], ol: 0 });
    for (let i = 0; i < 3; i++) sph(0.0075, MAT.pink, foot, { p: [0, -0.014 + i * 0.0, 0.05 + i * 0.03], ol: 0 }).position.y = -0.01 - i * 0.004;
    feet[side] = foot;
  }

  /* ---- arms + hands */
  const ARM = { U: 0.28, F: 0.255 };
  const arms = {};
  const fingers = { L: [], R: [] };
  const FL = [0.034, 0.024, 0.02];
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const sh = bone('shoulder' + side, chest, sx * 0.168, 0.2, 0);
    sph(0.047, MAT.skin, sh, { ol: 0.003 });
    mesh(new THREE.CylinderGeometry(0.039, 0.034, ARM.U, 16), MAT.skin, sh, { p: [0, -ARM.U / 2, 0], ol: 0.003 });
    const el = bone('elbow' + side, sh, 0, -ARM.U, 0);
    sph(0.034, MAT.skin, el, { ol: 0.003 });
    // detached sleeve (dark) with pink rings
    mesh(new THREE.CylinderGeometry(0.043, 0.039, 0.205, 18, 1, true), MAT.sleeve, el, { p: [0, -0.125, 0], ol: 0.003 }).material.side = THREE.DoubleSide;
    mesh(new THREE.TorusGeometry(0.0425, 0.007, 8, 24), MAT.pink, el, { p: [0, -0.022, 0], r: [Math.PI / 2, 0, 0], ol: 0 });
    mesh(new THREE.TorusGeometry(0.039, 0.0075, 8, 24), MAT.pink, el, { p: [0, -0.224, 0], r: [Math.PI / 2, 0, 0], ol: 0 });
    mesh(new THREE.CylinderGeometry(0.031, 0.026, ARM.F - 0.2, 14), MAT.skin, el, { p: [0, -(0.2 + (ARM.F - 0.2) / 2), 0], ol: 0.002 });
    const wr = bone('wrist' + side, el, 0, -ARM.F, 0);
    wr.scale.setScalar(1.22);
    // hand
    mesh(new THREE.SphereGeometry(1, 16, 12), MAT.skin, wr, { p: [0, -0.04, 0], s: [0.037, 0.046, 0.017], ol: 0.0025 });
    mesh(new THREE.SphereGeometry(0.02, 10, 8), MAT.skin, wr, { p: [sx * 0.02, -0.03, 0.006], ol: 0 });
    const fx = [0.0265, 0.009, -0.009, -0.0265], fLen = [1.0, 1.08, 1.0, 0.82];
    fingers[side] = [];
    // thumb
    const t0 = bone('thumb0' + side, wr, sx * 0.03, -0.022, 0.006);
    t0.rotation.set(-0.35, 0, sx * -0.55); t0.userData.rest = t0.rotation.clone();
    mesh(new THREE.CapsuleGeometry(0.0095, 0.022, 4, 8), MAT.skin, t0, { p: [0, -0.016, 0], ol: 0.002 });
    const t1 = bone('thumb1' + side, t0, 0, -0.034, 0);
    mesh(new THREE.CapsuleGeometry(0.0085, 0.018, 4, 8), MAT.skin, t1, { p: [0, -0.013, 0], ol: 0.002 });
    fingers[side].push([t0, t1]);
    for (let f = 0; f < 4; f++) {
      const j0 = bone(`f${f}a${side}`, wr, sx * fx[f], -0.077, 0);
      const joints = [j0];
      let parent = j0;
      for (let k = 0; k < 3; k++) {
        const len = FL[k] * fLen[f], rad = 0.0088 - k * 0.0006;
        mesh(new THREE.CapsuleGeometry(rad, len - rad, 4, 8), MAT.skin, parent, { p: [0, -len / 2 - 0.002, 0], ol: 0.0018 });
        if (k < 2) { const n = bone(`f${f}${'abc'[k + 1]}${side}`, parent, 0, -len, 0); joints.push(n); parent = n; }
      }
      fingers[side].push(joints);
    }
    arms[side] = { sh, el, wr, sx };

    // "04" decal on her left upper arm (like the reference art)
    if (side === 'L') {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
      const c = cv.getContext('2d');
      c.fillStyle = '#ff4f86'; c.font = '900 64px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('04', 64, 54); c.fillRect(30, 94, 68, 7);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const g = new THREE.CylinderGeometry(0.0405, 0.0355, 0.1, 18, 1, true, Math.PI * 0.5 - 0.62, 1.24);
      const dm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      dm.position.set(0, -0.15, 0); dm.name = 'decal04'; sh.add(dm);
      // the art has the number on the outer arm, rotate so it faces outward and reads upright
    }
  }

  /* ---- head */
  const HR = 0.118, HC = new V3(0, 0.118, 0), HS = new V3(1.0, 1.07, 0.97);
  const skull = jaw(new THREE.SphereGeometry(1, 48, 32));
  mesh(skull, MAT.skin, head, { p: HC.toArray(), s: [HR * HS.x, HR * HS.y, HR * HS.z], ol: 0.0035, name: 'skull' });
  // ears
  for (const s of [-1, 1]) sph(0.02, MAT.skin, head, { p: [s * 0.114, 0.102, -0.005], s: [0.5, 1.1, 0.9], ol: 0.002 });

  // face decal (canvas texture that is repainted for every expression)
  const faceCv = document.createElement('canvas'); faceCv.width = faceCv.height = FACE_PX;
  const fctx = faceCv.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCv); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  const faceGeo = jaw(new THREE.SphereGeometry(1, 56, 36, Math.PI / 2 - 0.95, 1.9, Math.PI * 0.3, Math.PI * 0.48));
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const face = new THREE.Mesh(faceGeo, faceMat); face.name = 'face';
  face.position.copy(HC); face.scale.set(HR * HS.x * 1.004, HR * HS.y * 1.004, HR * HS.z * 1.004); head.add(face);
  const faceState = { expr: 'neutral', mouth: 0, blink: 0, look: [0, 0], key: '' };
  const repaint = () => {
    const key = [faceState.expr, Math.round(faceState.mouth * 5), Math.round(faceState.blink * 4), Math.round(faceState.look[0] * 3), Math.round(faceState.look[1] * 3)].join('|');
    if (key === faceState.key) return;
    faceState.key = key; paintFace(fctx, faceState); faceTex.needsUpdate = true;
  };
  repaint();

  /* ---- hair */
  const hairNodes = {}; // spring-driven nodes
  const hairCap = (mat, phiStart, phiLen, thStart, thLen, r, s = [1, 1, 1]) => {
    const g = new THREE.SphereGeometry(1, 40, 24, phiStart, phiLen, thStart, thLen);
    return mesh(g, mat, head, { p: [HC.x, HC.y + 0.004, HC.z - 0.003], s: [HR * HS.x * r * s[0], HR * HS.y * r * s[1], HR * HS.z * r * s[2]], ol: 0.0035 });
  };
  hairCap(MAT.hair, 0, TAU, 0, Math.PI * 0.335, 1.075);
  hairCap(MAT.hair, Math.PI / 2 + 0.78, TAU - 1.56, Math.PI * 0.335, Math.PI * 0.40, 1.075);
  const scalp = (a, th, r = 1.07) => new V3(Math.sin(th) * Math.sin(a) * HS.x, Math.cos(th) * HS.y, Math.sin(th) * Math.cos(a) * HS.z).multiplyScalar(HR * r).add(HC);
  const lock = (parent, a, th, end, bulge, w, mat = MAT.hair, flat = 0.45, ol = 0.0028) => {
    const p0 = scalp(a, th, 1.0), p2 = p0.clone().add(end);
    const mid = p0.clone().lerp(p2, 0.5), outward = mid.clone().sub(HC).normalize().multiplyScalar(bulge);
    const pts = bezier(p0, mid.add(outward), p2, 12);
    const g = taperedTube(pts, (t) => w * (1 - 0.82 * Math.pow(t, 1.5)) + 0.0012, 8, flat, p0.clone().sub(HC).normalize());
    return mesh(g, mat, parent, { ol });
  };
  // fringe, swept to the viewer's right like the reference
  const fringe = [
    [-0.6, 0.30, [0.05, -0.05, 0.03], 0.022, 0.034, 'hairDark'], [-0.32, 0.275, [0.09, -0.055, 0.035], 0.026, 0.036, 'hair'],
    [-0.05, 0.265, [0.13, -0.06, 0.03], 0.028, 0.038, 'hairLight'], [0.22, 0.27, [0.11, -0.075, 0.03], 0.028, 0.036, 'hair'],
    [0.5, 0.29, [0.07, -0.1, 0.02], 0.024, 0.034, 'hairDark'], [0.8, 0.33, [0.03, -0.12, 0.01], 0.022, 0.032, 'hair'],
    [-0.95, 0.37, [-0.01, -0.12, 0.03], 0.02, 0.03, 'hair'],
  ];
  for (const [a, th, e, b, w, m] of fringe) lock(head, a, th * Math.PI, new V3(...e), b, w, MAT[m]);
  // side strands by the cheeks / nape
  for (const s of [-1, 1]) {
    lock(head, s * 1.62, 0.5 * Math.PI, new V3(s * 0.012, -0.11, 0.035), 0.012, 0.03);
    lock(head, s * 1.9, 0.52 * Math.PI, new V3(s * 0.004, -0.15, -0.02), 0.01, 0.036, MAT.hairDark);
  }
  lock(head, Math.PI, 0.5 * Math.PI, new V3(0, -0.16, -0.03), 0.015, 0.05, MAT.hairDark);
  lock(head, Math.PI - 0.5, 0.52 * Math.PI, new V3(0.02, -0.14, -0.025), 0.012, 0.04);
  lock(head, Math.PI + 0.5, 0.52 * Math.PI, new V3(-0.02, -0.14, -0.025), 0.012, 0.04);

  // buns + drill curls on spring nodes
  const makeBun = (side, big) => {
    const s = side === 'L' ? 1 : -1;
    const sc = big ? 1.12 : 1;
    const anchor = bone('bunAnchor' + side, head, s * 0.125, 0.205, -0.012);
    anchor.rotation.set(0.1, 0, -s * 0.5);
    // bun = flat spiral coil
    const pts = [];
    const turns = 2.6;
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = t * turns * TAU, r = (0.082 - 0.052 * t) * sc;
      pts.push(new V3(Math.cos(a) * r, t * 0.034 * sc, Math.sin(a) * r));
    }
    const g = taperedTube(pts, (t) => (0.03 - 0.01 * t) * sc, 10, 1, new V3(0, 1, 0));
    mesh(g, MAT.hair, anchor, { p: [0, -0.01, 0], ol: 0.0035 });
    mesh(new THREE.CylinderGeometry(0.03 * sc, 0.03 * sc, 0.02, 14), MAT.hairDark, anchor, { p: [0, 0.03 * sc, 0], ol: 0 });
    // drill curls
    const mkDrill = (name, off, R0, len, turnsD, rad, mat, tilt) => {
      const node = bone(name + side, anchor, off[0], off[1], off[2]);
      const inner = new THREE.Group(); inner.rotation.set(tilt[0], 0, tilt[1] * s); node.add(inner);
      const h = [];
      const N = 90;
      for (let i = 0; i <= N; i++) {
        const t = i / N, a = t * turnsD * TAU, R = R0 * (1 - 0.3 * t);
        h.push(new V3(R * Math.cos(a) - R0, -len * t - 0.0 * t, R * Math.sin(a)));
      }
      const gg = taperedTube(h, (t) => rad * (1 - 0.55 * Math.pow(t, 1.4)) + 0.003, 10, 1, new V3(0, 0, 1));
      mesh(gg, mat, inner, { ol: 0.003 });
      return node;
    };
    hairNodes['drillA' + side] = mkDrill('drillA', [s * 0.02, -0.03, 0.01], 0.05 * sc, 0.34 * sc, 5.5, 0.027 * sc, MAT.hair, [0, -0.2]);
    hairNodes['drillB' + side] = mkDrill('drillB', [-s * 0.02, -0.035, -0.04], 0.038 * sc, 0.3 * sc, 5, 0.022 * sc, MAT.hairDark, [-0.05, -0.1]);
    return anchor;
  };
  makeBun('L', false); makeBun('R', true);

  // ahoge (small curved strand on top)
  {
    const node = bone('ahoge', head, 0.012, 0.228, 0.03);
    hairNodes.ahoge = node;
    const pts = bezier(new V3(0, 0, 0), new V3(-0.012, 0.085, 0.0), new V3(0.04, 0.1, 0.0), 8)
      .concat(bezier(new V3(0.04, 0.1, 0.0), new V3(0.075, 0.108, 0.0), new V3(0.083, 0.062, 0.0), 8).slice(1));
    mesh(taperedTube(pts, (t) => 0.0085 * (1 - 0.75 * t) + 0.0015, 8, 1, new V3(0, 0, 1)), MAT.hair, node, { ol: 0.0022 });
  }

  // headset
  {
    const arcPts = [];
    for (let i = 0; i <= 28; i++) { const a = Math.PI * (i / 28); arcPts.push(new V3(Math.cos(a) * 0.134, 0.118 + Math.sin(a) * 0.138, -0.012)); }
    mesh(taperedTube(arcPts, () => 0.0085, 8, 0.8, new V3(0, 0, 1)), MAT.headset, head, { ol: 0.0025 });
    for (const s of [-1, 1]) {
      const cup = bone('earcup' + (s > 0 ? 'L' : 'R'), head, s * 0.13, 0.1, -0.005);
      mesh(new THREE.CapsuleGeometry(0.03, 0.03, 6, 14), MAT.headset, cup, { s: [0.55, 1, 0.9], r: [0, 0, 0], ol: 0.003 });
      mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 16), MAT.headsetDark, cup, { p: [s * 0.016, 0, 0], r: [0, 0, Math.PI / 2], ol: 0 });
    }
    // mic boom on her right (viewer-left), like the reference
    const boom = bezier(new V3(-0.138, 0.085, 0.0), new V3(-0.125, 0.0, 0.09), new V3(-0.05, -0.052, 0.12), 12);
    mesh(taperedTube(boom, () => 0.0042, 6), MAT.headsetDark, head, { ol: 0.0018 });
    mesh(new THREE.CapsuleGeometry(0.0085, 0.016, 4, 8), MAT.headsetDark, head, { p: [-0.045, -0.052, 0.122], r: [0, 0, Math.PI / 2 - 0.2], ol: 0.0018 });
  }

  /* ---------------------------------------------------------------- spring nodes */
  const springs = [];
  const addSpring = (node, k, c, gain, grav, name) => springs.push({ node, k, c, gain, grav, name, x: 0, z: 0, vx: 0, vz: 0, sy: 1, vsy: 0 });
  for (const s of ['L', 'R']) {
    addSpring(hairNodes['drillA' + s], 85, 3.6, 0.03, 0.8);
    addSpring(hairNodes['drillB' + s], 70, 3.0, 0.034, 0.8);
  }
  addSpring(hairNodes.ahoge, 120, 3.0, 0.03, 0.5);
  addSpring(skirt, 150, 7, 0.012, 0.0, 'skirt');

  /* ---------------------------------------------------------------- state + API */
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), tmpV = new V3(), tmpV2 = new V3();
  let prevHead = null, prevVel = new V3(), accSmooth = new V3();
  const ikError = { L: 0, R: 0 };
  const gripWorld = { L: new V3(), R: new V3() };

  const E = (b, x = 0, y = 0, z = 0) => b.rotation.set(x, y, z);

  function setFingers(side, p) {
    const c = [p['th' + side] || 0, p['in' + side] || 0, p['mi' + side] || 0, p['ri' + side] || 0, p['pi' + side] || 0];
    const spread = p['sp' + side] || 0, sx = side === 'L' ? 1 : -1;
    const F = fingers[side];
    // thumb
    const th = F[0], tc = c[0];
    th[0].rotation.set(th[0].userData.rest.x - tc * 0.6, th[0].userData.rest.y, th[0].userData.rest.z + sx * tc * 0.7);
    th[1].rotation.set(-tc * 0.95, 0, 0);
    const fanOut = [1.5, 0.5, -0.5, -1.5];
    for (let f = 0; f < 4; f++) {
      const j = F[f + 1], cc = c[f + 1];
      j[0].rotation.set(-cc * 1.45, 0, sx * spread * fanOut[f] * 0.14);
      j[1].rotation.set(-cc * 1.7, 0, 0);
      j[2].rotation.set(-cc * 1.1, 0, 0);
    }
  }

  function applyFK(p) {
    root.rotation.set(p.pitch || 0, 0, p.roll || 0);
    pelvis.position.set(p.px || 0, 0.86 + (p.py || 0), p.pz || 0);
    E(pelvis, p.pelX, p.pelY, p.pelZ);
    E(spine, p.spX, p.spY, p.spZ);
    E(chest, p.chX, p.chY, p.chZ);
    E(neck, p.neX, p.neY, p.neZ);
    E(head, p.heX, p.heY, p.heZ);
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1, a = arms[s];
      E(a.sh, p['shX' + s], p['shY' + s], p['shZ' + s]);
      E(a.el, -(p['elX' + s] || 0), 0, 0);
      E(a.wr, p['wrX' + s], p['wrY' + s], p['wrZ' + s]);
      setFingers(s, p);
      E(B['hip' + s], p['hpX' + s], p['hpY' + s], p['hpZ' + s]);
      E(B['knee' + s], p['kn' + s] || 0, 0, 0);
      E(B['ankle' + s], p['an' + s] || 0, 0, 0);
    }
    const st = p.stretch || 0;
    pelvis.scale.set(1 - st * 0.35, 1 + st, 1 - st * 0.35);
  }

  // basis helper: limb extends along local -Y, local +Z is the "palm" hint.
  function setLimbWorld(boneObj, dirW, hintW) {
    const y = dirW.clone().multiplyScalar(-1).normalize();
    let z = hintW.clone().sub(y.clone().multiplyScalar(hintW.dot(y)));
    if (z.lengthSq() < 1e-5) z = new V3(0, 0, 1).sub(y.clone().multiplyScalar(y.z));
    z.normalize();
    const x = new V3().crossVectors(y, z).normalize();
    const m = new THREE.Matrix4().makeBasis(x, y, z);
    tmpQ.setFromRotationMatrix(m);
    boneObj.parent.getWorldQuaternion(tmpQ2);
    boneObj.quaternion.copy(tmpQ2.invert().multiply(tmpQ));
    boneObj.updateMatrixWorld(true);
  }

  function solveIK(p) {
    for (const s of ['L', 'R']) {
      const w = p['ikW' + s] || 0;
      ikError[s] = 0;
      if (w < 0.001) continue;
      const a = arms[s];
      root.updateMatrixWorld(true);
      const T = new V3(p['ikX' + s], p['ikY' + s], p['ikZ' + s]);          // world target (grip point)
      const hint = new V3(p['hnX' + s] ?? 0, p['hnY' + s] ?? 0, p['hnZ' + s] ?? 1).normalize();
      const pole = new V3(p['plX' + s] ?? 0, p['plY' + s] ?? -1, p['plZ' + s] ?? -0.3).normalize();
      const grip = p.gripOff ?? 0.078;
      const k = root.scale.x;
      const S = a.sh.getWorldPosition(new V3());
      const lu = ARM.U * k, lf = ARM.F * k;
      // the grip point lies along the forearm, so iterate: guess the forearm direction, solve, update the guess
      let fdir = T.clone().sub(S).normalize(), Epos = S.clone(), Wpos = S.clone();
      for (let it = 0; it < 4; it++) {
        const Wt = T.clone().sub(fdir.clone().multiplyScalar(grip * k));
        const dir = Wt.clone().sub(S), d = dir.length();
        const dc = clamp(d, Math.abs(lu - lf) + 0.01 * k, lu + lf - 0.003 * k);
        const dn = dir.clone().normalize();
        const alpha = Math.acos(clamp((lu * lu + dc * dc - lf * lf) / (2 * lu * dc), -1, 1));
        const poleP = pole.clone().sub(dn.clone().multiplyScalar(pole.dot(dn))).normalize();
        Epos = S.clone().add(dn.clone().multiplyScalar(lu * Math.cos(alpha))).add(poleP.multiplyScalar(lu * Math.sin(alpha)));
        Wpos = S.clone().add(dn.clone().multiplyScalar(dc));
        fdir = Wpos.clone().sub(Epos).normalize();
      }
      const fkU = a.sh.quaternion.clone(), fkF = a.el.quaternion.clone();
      setLimbWorld(a.sh, Epos.clone().sub(S).normalize(), hint);
      const ikU = a.sh.quaternion.clone();
      setLimbWorld(a.el, Wpos.clone().sub(Epos).normalize(), hint);
      const ikF = a.el.quaternion.clone();
      a.sh.quaternion.copy(fkU).slerp(ikU, w); a.el.quaternion.copy(fkF).slerp(ikF, w);
      a.sh.updateMatrixWorld(true);
      // measure how far the real grip point is from the target (used by the tests)
      const wrW = a.wr.getWorldPosition(new V3());
      const fdirNow = a.wr.getWorldPosition(new V3()).sub(a.el.getWorldPosition(new V3())).normalize();
      gripWorld[s].copy(wrW).add(fdirNow.multiplyScalar(grip * k));
      ikError[s] = gripWorld[s].distanceTo(T) / k;
    }
  }

  function groundSnap(p, baseY) {
    const w = p.snap ?? 0;
    root.position.y = baseY;
    if (w <= 0.001) return;
    root.updateMatrixWorld(true);
    let low = Infinity;
    const pts = [new V3(0, -0.075, -0.06), new V3(0, -0.075, 0.16), new V3(0.03, -0.075, 0.08), new V3(-0.03, -0.075, 0.08)];
    for (const f of [feet.L, feet.R]) for (const q of pts) {
      const lw = f.localToWorld(q.clone());
      low = Math.min(low, lw.y);
    }
    root.position.y = baseY + (baseY - low) * w;
  }

  const api = {
    root, bones: B, arms, fingers, feet, ARM, ikError, gripWorld, faceState, springs,
    place({ x = 0, y = 0, z = 0, yaw = 0, scale = 1 }) {
      root.position.set(x, y, z); root.scale.setScalar(scale);
      root.userData.baseY = y; root.userData.yaw = yaw;
    },
    apply(p) {
      applyFK(p);
      root.rotation.y = (root.userData.yaw || 0) + (p.yaw || 0);
      groundSnap(p, root.userData.baseY || 0);
      root.position.y += (p.lift || 0) * root.scale.x;
      solveIK(p);
      faceState.expr = p.expr || 'neutral';
      faceState.mouth = clamp((p.mouth || 0), 0, 1);
      faceState.blink = clamp(p.blink || 0, 0, 1);
      faceState.look = [p.lookX || 0, p.lookY || 0];
      repaint();
    },
    // spring secondary motion; call once per rendered frame after apply()
    update(dt) {
      dt = Math.min(dt, 1 / 20);
      if (dt <= 0) return;
      root.updateMatrixWorld(true);
      const hp = head.getWorldPosition(new V3());
      const k = root.scale.x || 1;
      let acc = new V3();
      if (prevHead) {
        const vel = hp.clone().sub(prevHead).divideScalar(dt);
        acc = vel.clone().sub(prevVel).divideScalar(dt).divideScalar(k);
        prevVel.copy(vel);
      }
      prevHead = hp;
      accSmooth.lerp(acc, 1 - Math.exp(-dt * 30));
      const hq = head.getWorldQuaternion(new THREE.Quaternion()).invert();
      const aLoc = accSmooth.clone().clamp(new V3(-60, -60, -60), new V3(60, 60, 60)).applyQuaternion(hq);
      const pq = pelvis.getWorldQuaternion(new THREE.Quaternion()).invert();
      const aPel = accSmooth.clone().applyQuaternion(pq);
      const gHead = new V3(0, -1, 0).applyQuaternion(hq);
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / steps;
      for (const sp of springs) {
        const isSkirt = sp.name === 'skirt';
        const a = isSkirt ? aPel : aLoc;
        const tx = clamp(a.z * sp.gain, -0.9, 0.9) - Math.asin(clamp(gHead.z, -1, 1)) * sp.grav;
        const tz = clamp(-a.x * sp.gain, -0.9, 0.9) + Math.asin(clamp(gHead.x, -1, 1)) * sp.grav;
        const ty = clamp(-a.y * 0.004, -0.25, 0.25);
        for (let i = 0; i < steps; i++) {
          sp.vx += (sp.k * (tx - sp.x) - sp.c * sp.vx) * h; sp.x += sp.vx * h;
          sp.vz += (sp.k * (tz - sp.z) - sp.c * sp.vz) * h; sp.z += sp.vz * h;
          sp.vsy += (sp.k * (ty - (sp.sy - 1)) - sp.c * sp.vsy) * h; sp.sy += sp.vsy * h;
        }
        sp.x = clamp(sp.x, -1.2, 1.2); sp.z = clamp(sp.z, -1.2, 1.2);
        sp.node.rotation.set(sp.x, 0, sp.z);
        if (!isSkirt) sp.node.scale.y = clamp(sp.sy, 0.8, 1.25);
      }
    },
    resetSprings() { prevHead = null; prevVel.set(0, 0, 0); accSmooth.set(0, 0, 0); for (const s of springs) { s.x = s.z = s.vx = s.vz = 0; s.sy = 1; s.vsy = 0; } },
    setShadowsAndLayers() {},
    dispose() { for (const g of geoms) g.dispose(); faceTex.dispose(); },
  };
  return api;
}
