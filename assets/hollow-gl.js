/*
 * HollowGL — a tiny WebGL toolkit for Hollow's Last Station (see /assets/hollow-station.js).
 * ------------------------------------------------------------------------------------------
 * Own renderer (no external library): batched meshes built from boxes / cylinders / quads,
 * per-pixel lighting with up to 6 warm point lights + purple ambient, drifting purple mist,
 * glossy tile reflections (specular), emissive surfaces and alpha-blended glass.
 *  - `HollowGL.Mesh()`            builder: box(), cyl(), quad(), arcRibs(); build(gl) → Mesh
 *  - `HollowGL.create(canvas)`    renderer: draw(items, camera, lights, env)
 *  - `HollowGL.rayBox()`          picking against an object-space box (pos / rotY / scale)
 * Nothing here knows about the game; the game only passes meshes + transforms.
 */
(() => {
  "use strict";
  const TAU = Math.PI * 2;

  const colCache = new Map();
  function rgb(c) {
    if (Array.isArray(c)) return c;
    let v = colCache.get(c);
    if (!v) {
      let h = c.slice(1);
      if (h.length === 3) h = h.split("").map((x) => x + x).join("");
      v = [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
      colCache.set(c, v);
    }
    return v;
  }

  /* ----------------------------------------------------------------- matrices (column-major) */
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  };
  const persp = (fov, asp, n, f) => {
    const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f);
    return o;
  };
  /** First-person view matrix from position, yaw (around y) and pitch. */
  const view = (p, yaw, pitch) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // forward = (sin(yaw)cos(p), sin(p), -cos(yaw)cos(p))... we use yaw 0 = looking -z
    const f = [sy * cp, sp, -cy * cp];
    const r = [cy, 0, sy];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const o = new Float32Array(16);
    o[0] = r[0]; o[4] = r[1]; o[8] = r[2];
    o[1] = u[0]; o[5] = u[1]; o[9] = u[2];
    o[2] = -f[0]; o[6] = -f[1]; o[10] = -f[2];
    o[12] = -(r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);
    o[13] = -(u[0] * p[0] + u[1] * p[1] + u[2] * p[2]);
    o[14] = f[0] * p[0] + f[1] * p[1] + f[2] * p[2];
    o[15] = 1;
    return { m: o, f, r, u };
  };
  /** Model matrix: translate · rotY · rotX · rotZ · scale */
  const model = (pos, ry = 0, s = 1, rx = 0, rz = 0) => {
    const sx = Array.isArray(s) ? s[0] : s, sy = Array.isArray(s) ? s[1] : s, sz = Array.isArray(s) ? s[2] : s;
    const cy = Math.cos(ry), sY = Math.sin(ry), cx = Math.cos(rx), sX = Math.sin(rx), cz = Math.cos(rz), sZ = Math.sin(rz);
    // R = Ry * Rx * Rz
    const m00 = cy * cz + sY * sX * sZ, m01 = -cy * sZ + sY * sX * cz, m02 = sY * cx;
    const m10 = cx * sZ, m11 = cx * cz, m12 = -sX;
    const m20 = -sY * cz + cy * sX * sZ, m21 = sY * sZ + cy * sX * cz, m22 = cy * cx;
    const o = new Float32Array(16);
    o[0] = m00 * sx; o[1] = m10 * sx; o[2] = m20 * sx;
    o[4] = m01 * sy; o[5] = m11 * sy; o[6] = m21 * sy;
    o[8] = m02 * sz; o[9] = m12 * sz; o[10] = m22 * sz;
    o[12] = pos[0]; o[13] = pos[1]; o[14] = pos[2]; o[15] = 1;
    return o;
  };

  /* ----------------------------------------------------------------- mesh builder */
  // vertex: pos3 normal3 colour3 emissive1 gloss1 uv2 = 13 floats
  const STRIDE = 13;
  function Mesh() {
    const v = [];
    const api = {
      v,
      tri(a, b, c, n, col, e = 0, g = 0, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
        const P = [a, b, c], U = [ua, ub, uc];
        for (let i = 0; i < 3; i++) { const p = P[i]; v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], e, g, U[i][0], U[i][1]); }
      },
      quad(a, b, c, d, color, o = {}) {
        const col = rgb(color), e = o.e || 0, g = o.g || 0;
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
        let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
        const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
        const k = o.uvs || [1, 1], ua = [0, k[1]], ub = [k[0], k[1]], uc = [k[0], 0], ud = [0, 0];
        api.tri(a, b, c, n, col, e, g, ua, ub, uc); api.tri(a, c, d, n, col, e, g, ua, uc, ud);
        if (o.both) { const m = [-n[0], -n[1], -n[2]]; api.tri(a, c, b, m, col, e, g, ua, uc, ub); api.tri(a, d, c, m, col, e, g, ua, ud, uc); }
      },
      /** axis-aligned box (bottom at y0) with optional separate top colour */
      box(cx, y0, cz, sx, sy, sz, color, o = {}) {
        const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
        const top = o.top || color;
        api.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, o); // +z
        api.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, o); // -z
        api.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, o); // +x
        api.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, o); // -x
        api.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, o); // top
        if (!o.noBottom) api.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, o);
        return api;
      },
      /** cylinder along an axis; centred on (cx,cy,cz) with length h */
      cyl(cx, cy, cz, r, h, color, o = {}) {
        const seg = o.seg || 12, ax = o.axis || "y", rt = o.rt ?? r, col = rgb(color), cap = o.cap ? rgb(o.cap) : col;
        const P = (th, t, rr) => {
          const c = Math.cos(th) * rr, s = Math.sin(th) * rr;
          return ax === "y" ? [cx + c, cy + t, cz + s] : ax === "x" ? [cx + t, cy + c, cz + s] : [cx + c, cy + s, cz + t];
        };
        const N = (th) => { const c = Math.cos(th), s = Math.sin(th); return ax === "y" ? [c, 0, s] : ax === "x" ? [0, c, s] : [c, s, 0]; };
        const A = ax === "y" ? [0, 1, 0] : ax === "x" ? [1, 0, 0] : [0, 0, 1];
        for (let j = 0; j < seg; j++) {
          const t0 = (j / seg) * TAU, t1 = ((j + 1) / seg) * TAU;
          const a = P(t0, -h / 2, r), b = P(t1, -h / 2, r), c = P(t1, h / 2, rt), d = P(t0, h / 2, rt);
          const n0 = N(t0), n1 = N(t1);
          api.tri(a, c, b, n1, col, o.e || 0, o.g || 0); // winding: outward
          api.tri(a, d, c, n0, col, o.e || 0, o.g || 0);
          if (!o.open) {
            api.tri([cx + A[0] * h / 2, cy + A[1] * h / 2, cz + A[2] * h / 2], P(t0, h / 2, rt), P(t1, h / 2, rt), A, cap, o.e || 0, 0);
            api.tri([cx - A[0] * h / 2, cy - A[1] * h / 2, cz - A[2] * h / 2], P(t1, -h / 2, r), P(t0, -h / 2, r), [-A[0], -A[1], -A[2]], cap, o.e || 0, 0);
          }
        }
        return api;
      },
      /** vaulted roof: ribs (thin boxes along an arc) every `step` along x, plus glass panels between */
      vault(x0, x1, halfW, baseY, rise, step, ribColor, glassColor, o = {}) {
        const seg = o.seg || 10;
        const pt = (i) => { const a = Math.PI * (i / seg); return [Math.cos(a) * halfW, baseY + Math.sin(a) * rise]; };
        for (let x = x0; x <= x1 + 0.01; x += step) {
          for (let i = 0; i < seg; i++) {
            const p = pt(i), q = pt(i + 1);
            const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
            // thin rib as a rotated slab: build 4 corners
            const nx = -Math.sin(ang) * 0.14, ny = Math.cos(ang) * 0.14;
            const c0 = [p[0] - nx, p[1] - ny], c1 = [q[0] - nx, q[1] - ny], c2 = [q[0] + nx, q[1] + ny], c3 = [p[0] + nx, p[1] + ny];
            // two faces (inner / outer) + two sides
            api.quad([x - 0.1, c0[1], c0[0]], [x + 0.1, c0[1], c0[0]], [x + 0.1, c1[1], c1[0]], [x - 0.1, c1[1], c1[0]], ribColor, { both: true });
            api.quad([x - 0.1, c3[1], c3[0]], [x + 0.1, c3[1], c3[0]], [x + 0.1, c2[1], c2[0]], [x - 0.1, c2[1], c2[0]], ribColor, { both: true });
            api.quad([x - 0.1, c0[1], c0[0]], [x - 0.1, c1[1], c1[0]], [x - 0.1, c2[1], c2[0]], [x - 0.1, c3[1], c3[0]], ribColor, { both: true });
            api.quad([x + 0.1, c0[1], c0[0]], [x + 0.1, c1[1], c1[0]], [x + 0.1, c2[1], c2[0]], [x + 0.1, c3[1], c3[0]], ribColor, { both: true });
          }
        }
        // glass between ribs: one quad strip per segment, glowing violet
        for (let x = x0; x < x1 - 0.01; x += step) {
          for (let i = 0; i < seg; i++) {
            const p = pt(i), q = pt(i + 1);
            api.quad([x + 0.12, p[1], p[0]], [x + step - 0.12, p[1], p[0]], [x + step - 0.12, q[1], q[0]], [x + 0.12, q[1], q[0]], glassColor, { e: o.glow ?? 0.55, both: true });
          }
        }
        return api;
      },
      build(gl) {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        return { buf, count: v.length / STRIDE, gl };
      },
    };
    return api;
  }

  /* ----------------------------------------------------------------- shaders */
  const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec3 aC; attribute vec2 aEG; attribute vec2 aUV;
uniform mat4 uM; uniform mat4 uVP;
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec2 vEG; varying vec2 vUV;
void main(){
  vec4 w = uM * vec4(aP,1.0);
  vW = w.xyz;
  vN = normalize(mat3(uM) * aN);
  vC = aC; vEG = aEG; vUV = aUV;
  gl_Position = uVP * w;
}`;
  const FS = `
precision mediump float;
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec2 vEG; varying vec2 vUV;
uniform sampler2D uTex; uniform float uUseTex;
uniform vec3 uCam; uniform vec3 uTint; uniform float uAlpha; uniform float uEmit; uniform float uTime;
uniform vec3 uAmb; uniform vec3 uFog; uniform float uFogD; uniform float uMist;
uniform vec4 uLP[6]; uniform vec3 uLC[6];
void main(){
  vec3 n = normalize(vN);
  vec3 V = normalize(uCam - vW);
  if (dot(n, V) < 0.0 && uAlpha < 0.999) n = -n; // glass seen from behind
  vec3 base = uUseTex > 0.5 ? texture2D(uTex, vUV).rgb : vC;
  vec3 col = base * uTint;
  float hemi = 0.55 + 0.45 * n.y;
  vec3 light = uAmb * hemi;
  vec3 spec = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec3 d = uLP[i].xyz - vW;
    float dist = length(d);
    float r = uLP[i].w;
    if (r > 0.0) {
      vec3 L = d / max(dist, 0.001);
      float att = clamp(1.0 - dist / r, 0.0, 1.0); att *= att;
      float nl = max(dot(n, L), 0.0) * 0.85 + 0.15;
      light += uLC[i] * att * nl;
      if (vEG.y > 0.0) {
        vec3 H = normalize(L + V);
        spec += uLC[i] * att * pow(max(dot(n, H), 0.0), 38.0) * vEG.y * 1.6;
      }
    }
  }
  vec3 lit = col * light + spec;
  float em = vEG.x + uEmit;
  lit = mix(lit, col * 1.25 + vec3(0.04), clamp(em, 0.0, 1.0));
  float dist = length(uCam - vW);
  float mist = 0.8 + 0.2 * sin(vW.x * 0.35 + uTime * 0.22) * sin(vW.z * 0.28 - uTime * 0.17);
  float f = 1.0 - exp(-dist * uFogD * mist * (1.0 + uMist * smoothstep(3.5, 0.0, vW.y) * 0.9));
  lit = mix(lit, uFog, clamp(f, 0.0, 0.94));
  gl_FragColor = vec4(lit, uAlpha);
}`;

  function create(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const U = {};
    for (const n of ["uM", "uVP", "uCam", "uTint", "uAlpha", "uEmit", "uTime", "uAmb", "uFog", "uFogD", "uMist", "uLP", "uLC", "uTex", "uUseTex"]) U[n] = gl.getUniformLocation(prog, n);
    const A = { aP: gl.getAttribLocation(prog, "aP"), aN: gl.getAttribLocation(prog, "aN"), aC: gl.getAttribLocation(prog, "aC"), aEG: gl.getAttribLocation(prog, "aEG"), aUV: gl.getAttribLocation(prog, "aUV") };
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(U.uTex, 0);

    const lp = new Float32Array(24), lc = new Float32Array(18);
    const R = {
      gl, canvas, scale: 1,
      resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const sc = R.scale || 1, w = Math.max(2, Math.floor(canvas.clientWidth * dpr * sc)), h = Math.max(2, Math.floor(canvas.clientHeight * dpr * sc));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, canvas.width, canvas.height);
        return w / h;
      },
      /**
       * items: [{ mesh, m (model matrix), tint?:[r,g,b], alpha?, emit? }]
       * cam: { pos, yaw, pitch, fov };  lights: [{ p:[x,y,z], c:[r,g,b], r }]  env: { amb, fog, fogD, mist, time }
       */
      draw(items, cam, lights, env) {
        const asp = R.resize();
        const vw = view(cam.pos, cam.yaw, cam.pitch);
        const vp = mul(persp(cam.fov || 1.15, asp, 0.08, 120), vw.m);
        const fog = rgb(env.fog);
        gl.clearColor(fog[0], fog[1], fog[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(U.uVP, false, vp);
        gl.uniform3fv(U.uCam, cam.pos);
        gl.uniform1f(U.uTime, env.time || 0);
        gl.uniform3fv(U.uAmb, rgb(env.amb));
        gl.uniform3fv(U.uFog, fog);
        gl.uniform1f(U.uFogD, env.fogD ?? 0.03);
        gl.uniform1f(U.uMist, env.mist ?? 0.5);
        // nearest 8 lights to the camera
        const ls = lights.filter((l) => l.r > 0 && l.k > 0.01).map((l) => ({ l, d: (l.p[0] - cam.pos[0]) ** 2 + (l.p[1] - cam.pos[1]) ** 2 + (l.p[2] - cam.pos[2]) ** 2 }));
        ls.sort((a, b) => a.d - b.d);
        lp.fill(0); lc.fill(0);
        for (let i = 0; i < Math.min(6, ls.length); i++) {
          const L = ls[i].l, c = rgb(L.c), k = L.k;
          lp[i * 4] = L.p[0]; lp[i * 4 + 1] = L.p[1]; lp[i * 4 + 2] = L.p[2]; lp[i * 4 + 3] = L.r;
          lc[i * 3] = c[0] * k; lc[i * 3 + 1] = c[1] * k; lc[i * 3 + 2] = c[2] * k;
        }
        gl.uniform4fv(U.uLP, lp); gl.uniform3fv(U.uLC, lc);
        const pass = (alphaPass) => {
          for (const it of items) {
            if (!it.mesh || it.hidden) continue;
            const a = it.alpha ?? 1;
            if ((a < 0.999) !== alphaPass) continue;
            gl.uniformMatrix4fv(U.uM, false, it.m);
            const t = it.tint || [1, 1, 1];
            gl.uniform3f(U.uTint, t[0], t[1], t[2]);
            gl.uniform1f(U.uAlpha, a);
            gl.uniform1f(U.uEmit, it.emit || 0);
            if (it.tex) { gl.bindTexture(gl.TEXTURE_2D, it.tex); gl.uniform1f(U.uUseTex, 1); } else gl.uniform1f(U.uUseTex, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, it.mesh.buf);
            const s = STRIDE * 4;
            gl.enableVertexAttribArray(A.aP); gl.vertexAttribPointer(A.aP, 3, gl.FLOAT, false, s, 0);
            gl.enableVertexAttribArray(A.aN); gl.vertexAttribPointer(A.aN, 3, gl.FLOAT, false, s, 12);
            gl.enableVertexAttribArray(A.aC); gl.vertexAttribPointer(A.aC, 3, gl.FLOAT, false, s, 24);
            gl.enableVertexAttribArray(A.aEG); gl.vertexAttribPointer(A.aEG, 2, gl.FLOAT, false, s, 36);
            gl.enableVertexAttribArray(A.aUV); gl.vertexAttribPointer(A.aUV, 2, gl.FLOAT, false, s, 44);
            gl.drawArrays(gl.TRIANGLES, 0, it.mesh.count);
          }
        };
        gl.depthMask(true); pass(false);
        gl.depthMask(false); pass(true); gl.depthMask(true);
        return vw;
      },
      /** Upload (or re-upload) a 2D canvas as a texture. */
      texture(cv, tex, repeat) {
        tex = tex || gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        const wr = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
        return tex;
      },
      dispose() { const e = gl.getExtension("WEBGL_lose_context"); e && e.loseContext(); },
    };
    return R;
  }

  /** Ray (o, d) against a box given in object space: centre c, half-size h; object has pos / rotY / uniform scale. */
  function rayBox(o, d, pos, ry, s, c, h) {
    const cy = Math.cos(-ry), sy = Math.sin(-ry);
    const rel = [o[0] - pos[0], o[1] - pos[1], o[2] - pos[2]];
    const lo = [(rel[0] * cy + rel[2] * sy) / s, rel[1] / s, (-rel[0] * sy + rel[2] * cy) / s];
    const ld = [d[0] * cy + d[2] * sy, d[1], -d[0] * sy + d[2] * cy];
    let t0 = 0, t1 = 1e9;
    for (let i = 0; i < 3; i++) {
      const lo_ = c[i] - h[i], hi_ = c[i] + h[i];
      if (Math.abs(ld[i]) < 1e-6) { if (lo[i] < lo_ || lo[i] > hi_) return null; continue; }
      let a = (lo_ - lo[i]) / ld[i], b = (hi_ - lo[i]) / ld[i];
      if (a > b) { const t = a; a = b; b = t; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) return null;
    }
    return t0 * s;
  }

  window.HollowGL = { Mesh, create, rgb, mul, view, model, rayBox, TAU };
})();
