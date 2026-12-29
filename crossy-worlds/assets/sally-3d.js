/*
 * SallyKit — a tiny software 3D toolkit for Sally's bedroom (see /assets/sally-bedroom.js).
 * Perspective look-at camera, rounded (bevelled) boxes, ellipsoids, cylinders, cones, flat polygons,
 * cel shading with soft cartoon outlines (inverted hull). Faces are back-face culled while they are built
 * and their screen polygons are cached, because the room camera never moves.
 */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (a, b) => ((a % b) + b) % b;
  const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };

  /* ---------- colour ---------- */
  const cache = new Map();
  function rgb(c) {
    if (Array.isArray(c)) return c;
    let v = cache.get(c);
    if (!v) {
      let h = c.slice(1);
      if (h.length === 3) h = h.split("").map((x) => x + x).join("");
      v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      cache.set(c, v);
    }
    return v;
  }
  const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  const hex = (c) => "#" + c.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, "0")).join("");

  /* ---------- matrices (3x4) ---------- */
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
  const mS = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
  const mRX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
  const mRY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
  const mRZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  const mp = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  const mn = (m, n) => {
    const x = m[0] * n[0] + m[1] * n[1] + m[2] * n[2], y = m[4] * n[0] + m[5] * n[1] + m[6] * n[2], z = m[8] * n[0] + m[9] * n[1] + m[10] * n[2];
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };

  /* ---------- camera ---------- */
  const CAM = { pos: [0, 0, 0], f: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0], F: 800, cx: 500, cy: 300 };
  function setCamera(target, yaw, pitch, dist, focal, cx, cy) {
    const dir = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
    CAM.pos = [target[0] + dir[0] * dist, target[1] + dir[1] * dist, target[2] + dir[2] * dist];
    const f = [-dir[0], -dir[1], -dir[2]];
    const r = [f[2], 0, -f[0]], rl = Math.hypot(r[0], r[2]);
    r[0] /= rl; r[2] /= rl;
    const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
    CAM.f = f; CAM.r = r; CAM.u = u; CAM.F = focal; CAM.cx = cx; CAM.cy = cy;
  }
  function project(x, y, z) {
    const rx = x - CAM.pos[0], ry = y - CAM.pos[1], rz = z - CAM.pos[2];
    const d = rx * CAM.f[0] + ry * CAM.f[1] + rz * CAM.f[2];
    const xc = rx * CAM.r[0] + ry * CAM.r[1] + rz * CAM.r[2];
    const yc = rx * CAM.u[0] + ry * CAM.u[1] + rz * CAM.u[2];
    const k = CAM.F / Math.max(d, 0.05);
    return [CAM.cx + xc * k, CAM.cy - yc * k, d];
  }
  // Ray through a screen point, intersected with a horizontal plane (y = h) or a vertical wall plane.
  function ray(sx, sy) {
    const a = (sx - CAM.cx) / CAM.F, b = (sy - CAM.cy) / CAM.F;
    return [CAM.f[0] + a * CAM.r[0] - b * CAM.u[0], CAM.f[1] + a * CAM.r[1] - b * CAM.u[1], CAM.f[2] + a * CAM.r[2] - b * CAM.u[2]];
  }
  function hitY(sx, sy, h) {
    const d = ray(sx, sy);
    if (Math.abs(d[1]) < 1e-5) return null;
    const t = (h - CAM.pos[1]) / d[1];
    return t > 0 ? [CAM.pos[0] + d[0] * t, h, CAM.pos[2] + d[2] * t, t] : null;
  }
  function hitAxis(sx, sy, axis, v) { // plane x = v (axis 0) or z = v (axis 2)
    const d = ray(sx, sy);
    if (Math.abs(d[axis]) < 1e-5) return null;
    const t = (v - CAM.pos[axis]) / d[axis];
    return t > 0 ? [CAM.pos[0] + d[0] * t, CAM.pos[1] + d[1] * t, CAM.pos[2] + d[2] * t, t] : null;
  }

  /* ---------- objects & primitives ---------- */
  const OUT_DEFAULT = [150, 74, 104];
  const LIGHT = (() => { const x = 0.3, y = 0.85, z = 0.5, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; })();

  function newObj(outline = 0, outlineColor = OUT_DEFAULT) {
    return { faces: [], hull: [], m: M_I, stack: [], outline, oc: outlineColor, lines: [], post: [], glows: [], done: null };
  }
  const push = (o, m) => { o.stack.push(o.m); o.m = mmul(o.m, m); };
  const pop = (o) => { o.m = o.stack.pop(); };

  function face(o, vs, n, c, flags = 0, hull = false) {
    const m = o.m, len = vs.length, wv = new Array(len);
    let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < len; i++) { const q = mp(m, vs[i]); wv[i] = q; sx += q[0]; sy += q[1]; sz += q[2]; }
    const wn = mn(m, n);
    const facing = (CAM.pos[0] - sx / len) * wn[0] + (CAM.pos[1] - sy / len) * wn[1] + (CAM.pos[2] - sz / len) * wn[2];
    if (hull ? facing > 0 : facing <= 0) return;
    (hull ? o.hull : o.faces).push({ v: wv, n: wn, c: hull ? o.oc : rgb(c), e: hull || !!(flags & 1), k: !!(flags & 8) });
  }
  const passes = (o, opt) => (o.outline && !opt.noOutline ? [0, o.outline] : [0]);

  // rounded (bevelled) box: bottom at y0, centred on x/z
  function rbox(o, cx, y0, cz, sx, sy, sz, color, opt = {}) {
    const top = opt.top ? rgb(opt.top) : rgb(color), side = rgb(color);
    for (const g of passes(o, opt)) {
      const hull = g > 0, hx = sx / 2 + g, hy = sy / 2 + g, hz = sz / 2 + g, cy = y0 + sy / 2;
      const r = Math.min((opt.r ?? 0.1) + g, hx - 0.001, hy - 0.001, hz - 0.001), fl = hull ? 1 : 8;
      const h = [hx, hy, hz], c = [cx, cy, cz];
      const P = (a, b, c2, va, vb, vc) => { // coordinates per axis
        const p = [0, 0, 0]; p[a[0]] = c[a[0]] + va; p[a[1]] = c[a[1]] + vb; p[a[2]] = c[a[2]] + vc; return p;
      };
      void P;
      // 6 main faces
      for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
        if (a === 1 && s < 0) continue;
        const b = (a + 1) % 3, d = (a + 2) % 3, q = (sb, sd) => { const p = [0, 0, 0]; p[a] = c[a] + s * h[a]; p[b] = c[b] + sb * (h[b] - r); p[d] = c[d] + sd * (h[d] - r); return p; };
        const n = [0, 0, 0]; n[a] = s;
        face(o, [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], n, a === 1 ? top : side, fl, hull);
      }
      // 12 edge bevels
      for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
        const d = 3 - a - b;
        for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
          if ((a === 1 && sa < 0) || (b === 1 && sb < 0)) continue;
          const p1 = (t) => { const p = [0, 0, 0]; p[a] = c[a] + sa * h[a]; p[b] = c[b] + sb * (h[b] - r); p[d] = c[d] + t * (h[d] - r); return p; };
          const p2 = (t) => { const p = [0, 0, 0]; p[a] = c[a] + sa * (h[a] - r); p[b] = c[b] + sb * h[b]; p[d] = c[d] + t * (h[d] - r); return p; };
          const n = [0, 0, 0]; n[a] = sa * 0.7071; n[b] = sb * 0.7071;
          face(o, [p1(-1), p1(1), p2(1), p2(-1)], n, (a === 1 || b === 1) && (a === 1 ? sa : sb) > 0 ? top : side, fl, hull);
        }
      }
      // 8 corners
      for (const sx2 of [-1, 1]) for (const sy2 of [1]) for (const sz2 of [-1, 1]) {
        const p = [[c[0] + sx2 * h[0], c[1] + sy2 * (h[1] - r), c[2] + sz2 * (h[2] - r)], [c[0] + sx2 * (h[0] - r), c[1] + sy2 * h[1], c[2] + sz2 * (h[2] - r)], [c[0] + sx2 * (h[0] - r), c[1] + sy2 * (h[1] - r), c[2] + sz2 * h[2]]];
        face(o, p, [sx2 * 0.577, sy2 * 0.577, sz2 * 0.577], top, fl, hull);
      }
    }
  }

  function ell(o, cx, cy, cz, rx, ry, rz, color, opt = {}) {
    const lat = opt.lat || 5, lon = opt.lon || 9, c = rgb(color), t0 = opt.t0 ?? -Math.PI / 2, t1 = opt.t1 ?? Math.PI / 2;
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
          face(o, vs, [mx / (ax * ax) / nl, my / (ay * ay) / nl, mz / (az * az) / nl], c, (opt.e ? 1 : 0), hull);
        }
      }
    }
  }

  // cylinder / frustum along an axis ('y' default). rt = top radius (defaults to r); colours may alternate per segment.
  function cyl(o, cx, cy, cz, r, h, color, opt = {}) {
    const seg = opt.seg || 12, axis = opt.axis || "y", c = rgb(color), alt = opt.alt ? rgb(opt.alt) : null, cap = opt.cap ? rgb(opt.cap) : c;
    const rt = opt.rt ?? r;
    const a = axis === "y" ? [0, 1, 0] : axis === "z" ? [0, 0, 1] : [1, 0, 0];
    const u = axis === "y" ? [1, 0, 0] : axis === "z" ? [1, 0, 0] : [0, 1, 0];
    const v = axis === "y" ? [0, 0, 1] : axis === "z" ? [0, 1, 0] : [0, 0, 1];
    for (const g of passes(o, opt)) {
      const hull = g > 0, hh = h / 2 + g;
      const P = (th, t, rr) => [cx + a[0] * t + (u[0] * Math.cos(th) + v[0] * Math.sin(th)) * rr, cy + a[1] * t + (u[1] * Math.cos(th) + v[1] * Math.sin(th)) * rr, cz + a[2] * t + (u[2] * Math.cos(th) + v[2] * Math.sin(th)) * rr];
      const r0 = r + g, r1 = rt + g, ring0 = [], ring1 = [];
      for (let j = 0; j < seg; j++) {
        const th0 = (j / seg) * TAU, th1 = ((j + 1) / seg) * TAU, mid = (th0 + th1) / 2;
        const n = [u[0] * Math.cos(mid) + v[0] * Math.sin(mid), u[1] * Math.cos(mid) + v[1] * Math.sin(mid), u[2] * Math.cos(mid) + v[2] * Math.sin(mid)];
        const slope = (r0 - r1) / (h || 1);
        n[0] += a[0] * slope; n[1] += a[1] * slope; n[2] += a[2] * slope;
        face(o, [P(th0, -hh, r0), P(th1, -hh, r0), P(th1, hh, r1), P(th0, hh, r1)], n, alt && j % 2 ? alt : c, 0, hull);
        ring0.push(P(th0, -hh, r0)); ring1.push(P(th0, hh, r1));
      }
      if (!opt.open) face(o, ring1, a, cap, 0, hull);
      if (hull || opt.bottom) face(o, ring0, [-a[0], -a[1], -a[2]], cap, 0, hull);
    }
  }

  function cone(o, cx, y0, cz, r, h, color, opt = {}) {
    const seg = opt.seg || 6, c = rgb(color);
    for (const g of passes(o, opt)) {
      const hull = g > 0, rr = r + g, hh = h + g * 1.6, yb = y0 - g, ring = [];
      for (let j = 0; j < seg; j++) {
        const th0 = (j / seg) * TAU, th1 = ((j + 1) / seg) * TAU, mid = (th0 + th1) / 2;
        const n = [Math.cos(mid) * hh, rr, Math.sin(mid) * hh], l = Math.hypot(n[0], n[1], n[2]);
        face(o, [[cx + Math.cos(th0) * rr, yb, cz + Math.sin(th0) * rr], [cx + Math.cos(th1) * rr, yb, cz + Math.sin(th1) * rr], [cx, yb + hh, cz]], [n[0] / l, n[1] / l, n[2] / l], c, 0, hull);
        ring.push([cx + Math.cos(th0) * rr, yb, cz + Math.sin(th0) * rr]);
      }
      if (hull) face(o, ring, [0, -1, 0], c, 0, true);
    }
  }

  const flat = (o, pts, n, color, flags = 0) => face(o, pts, n, color, flags);
  // flat horizontal ellipse
  function disc(o, cx, y, cz, rx, rz, color, flags = 0, n = 16) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]); }
    face(o, pts, [0, 1, 0], color, flags);
  }
  // flat ellipse in the local x/y plane at depth z, facing +z (or -z with dir = -1)
  function discXY(o, cx, cy, z, rx, ry, color, flags = 0, dir = 1, n = 12) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU * dir; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]); }
    face(o, pts, [0, 0, dir], color, flags);
  }
  // gingham: alternate light cells over a base. (origin p, edge vectors u and v, cell counts)
  function gingham(o, p, u, v, nu, nv, light, n, flags = 0) {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      if ((i + j) % 2) continue;
      const a = [p[0] + (u[0] * i) / nu + (v[0] * j) / nv, p[1] + (u[1] * i) / nu + (v[1] * j) / nv, p[2] + (u[2] * i) / nu + (v[2] * j) / nv];
      const b = [a[0] + u[0] / nu, a[1] + u[1] / nu, a[2] + u[2] / nu], d = [a[0] + v[0] / nv, a[1] + v[1] / nv, a[2] + v[2] / nv];
      face(o, [a, b, [b[0] + v[0] / nv, b[1] + v[1] / nv, b[2] + v[2] / nv], d], n, light, flags | 8);
    }
  }
  function line(o, pts, color, w) { o.lines.push({ pts: pts.map((p) => mp(o.m, p)), color, w }); }
  function glow(o, x, y, z, radius, color, alpha = 0.35) { o.glows.push({ p: mp(o.m, [x, y, z]), radius, color, alpha }); }

  /* ---------- baking & drawing ---------- */
  function shade(c, n, emissive) {
    if (emissive) return c;
    const ndl = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    const band = ndl > 0.8 ? 1.06 : ndl > 0.55 ? 0.99 : ndl > 0.3 ? 0.92 : 0.84;
    return [Math.min(255, c[0] * band), Math.min(255, c[1] * band), Math.min(255, c[2] * band)];
  }
  const css = (c, k = 1) => `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;

  // Project and depth-sort faces once (camera never moves) and cache the screen polygons.
  function bake(o) {
    const conv = (list, hull) => {
      const out = [];
      for (const f of list) {
        const pts = [], n = f.v.length;
        let d = 0, ok = true;
        for (let i = 0; i < n; i++) { const q = project(f.v[i][0], f.v[i][1], f.v[i][2]); if (q[2] < 0.4) { ok = false; break; } pts.push(q[0], q[1]); d += q[2]; }
        if (!ok) continue;
        const col = hull ? f.c : shade(f.c, f.n, f.e);
        out.push({ d: d / n, pts, fill: css(col), stroke: f.k || hull ? null : css(col, 0.97) });
      }
      out.sort((a, b) => b.d - a.d);
      return out;
    };
    o.done = { hull: conv(o.hull, true), faces: conv(o.faces, false) };
    o.lineDone = o.lines.map((l) => ({ pts: l.pts.map((p) => project(p[0], p[1], p[2])), color: css(rgb(l.color)), w: l.w }));
    o.glowDone = o.glows.map((g) => { const q = project(g.p[0], g.p[1], g.p[2]); return { x: q[0], y: q[1], r: g.radius * CAM.F / q[2], color: g.color, a: g.alpha }; });
    o.hull = o.faces = o.lines = o.glows = null; // geometry no longer needed
    return o;
  }
  function paint(ctx, o) {
    if (!o.done) bake(o);
    const dn = o.done;
    for (const f of dn.hull) { ctx.fillStyle = f.fill; poly(ctx, f.pts); ctx.fill(); }
    for (const f of dn.faces) {
      ctx.fillStyle = f.fill; poly(ctx, f.pts); ctx.fill();
      if (f.stroke) { ctx.strokeStyle = f.stroke; ctx.stroke(); }
    }
    for (const l of o.lineDone) {
      ctx.strokeStyle = l.color; ctx.lineWidth = l.w; ctx.beginPath();
      l.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.lineWidth = 1;
    }
    for (const fn of o.post) fn(ctx);
  }
  function poly(ctx, p) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
  }

  window.SallyKit = {
    TAU, clamp, lerp, mod, hash, rgb, mix, hex, css,
    M_I, mmul, mT, mS, mRX, mRY, mRZ, mp, mn,
    CAM, setCamera, project, ray, hitY, hitAxis,
    newObj, push, pop, face, rbox, ell, cyl, cone, flat, disc, discXY, gingham, line, glow, bake, paint, poly,
  };
})();
