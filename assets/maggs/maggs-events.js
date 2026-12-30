// Maggs · Neon Arcade — random survival events.
// 5 events, willekeurig gekozen tijdens het spel. Alle gevaren zijn herbruikbare "systemen" die door de events
// worden gecombineerd (Event 5 gebruikt de systemen van Event 1 + 2). Ze praten met het spel via de host
// (MaggsArcade): positie/sprong van Maggs, damage(), ground()-hook voor de bestaande physics, sterren en HUD.
import * as THREE from './vendor/three.module.min.js';

export const HALF = 9;           // arena is 18 x 18 m (zelfde als maggs-arcade.js)
const PR = 0.3;                  // botsradius van Maggs
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mb = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const BOX = new THREE.BoxGeometry(1, 1, 1);
const DISC = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const RING1 = new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2);

/* =============================================================== basis voor alle gevaren */
class Sys {
  constructor(host) {
    this.h = host; this.enabled = false; this.ending = false;
    this.group = new THREE.Group(); host.scene.add(this.group);
  }
  update() { } collide() { } support() { return null; } placeable() { return true; }
  stop() { this.enabled = false; this.ending = true; }
  isClear() { return true; }
  dispose() {
    this.group.traverse((o) => { if (o.userData.ownGeo && o.geometry) o.geometry.dispose(); if (o.userData.ownMat && o.material) o.material.dispose(); });
    this.group.parent && this.group.parent.remove(this.group);
  }
}
const own = (mesh, geo = true, mat = true) => { mesh.userData.ownGeo = geo; mesh.userData.ownMat = mat; return mesh; };

/* =============================================================== muren (event 1 + 5) */
const BS = 0.8, COLS = 23, Z0 = -COLS * BS / 2;   // 0,8 m blokken: 1 blok is te beklimmen met een sprong, 2 blokken niet
const WALL_HUES = [0.95, 0.52, 0.13, 0.76, 0.33];

export class WallSystem extends Sys {
  constructor(h) {
    super(h); this.walls = []; this.timer = 0.4;
    this.cellGeo = new THREE.BoxGeometry(BS * 0.95, BS * 0.95, BS * 0.95);
    this.cellMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.markGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.markGap = mb(0x7dffb0, { transparent: true, opacity: 0.42, depthTest: false });
    this.markStep = mb(0xffe27a, { transparent: true, opacity: 0.42, depthTest: false });
  }
  spawn(d) {
    const thick = rint(1, d < 0.3 ? 1 : d < 0.65 ? 2 : 3);                  // breedte (in blokken) wordt groter
    const base = rint(4, 4 + Math.round(d * 3));                             // hoogte 4..7 blokken, minimaal 4
    const ht = []; for (let c = 0; c < COLS; c++) ht.push(clamp(base + rint(-1, 1), 4, 8));
    // 4 willekeurige openingen (leeg = doorlopen, 1 blok = erop springen / eroverheen)
    const starts = []; for (let i = 0; i < 80 && starts.length < 4; i++) { const c = rint(1, COLS - 3); if (starts.every((s) => Math.abs(s - c) >= 3)) starts.push(c); }
    while (starts.length < 4) starts.push(rint(1, COLS - 3));
    const stepP = 0.3 + 0.4 * d, marks = [];
    starts.forEach((c, i) => {
      const wide = d < 0.45 ? rint(1, 2) : 1, step = !(i === 0 && d < 0.7) && Math.random() < stepP;
      for (let k = 0; k < wide && c + k < COLS - 1; k++) ht[c + k] = step ? 1 : 0;
      marks.push({ c, wide, step });
    });
    const v = clamp(rnd(2.0, 3.3) + d * 1.8, 2, 5.1), tx = thick * BS;
    let count = 0; for (const n of ht) count += n * thick;
    const inst = new THREE.InstancedMesh(this.cellGeo, this.cellMat, count);
    const hue = pick(WALL_HUES), col = new THREE.Color(), m4 = new THREE.Matrix4(); let n = 0;
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ht[c]; r++) for (let k = 0; k < thick; k++) {
      m4.makeTranslation((k + 0.5) * BS, (r + 0.5) * BS, Z0 + (c + 0.5) * BS); inst.setMatrixAt(n, m4);
      col.setHSL((hue + (c % 2) * 0.015) % 1, 0.62, 0.4 + 0.05 * (r % 2) + (r === ht[c] - 1 ? 0.14 : 0)); inst.setColorAt(n++, col);
    }
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; inst.frustumCulled = false;
    const g = new THREE.Group(); g.add(inst);
    for (const mk of marks) {
      const q = new THREE.Mesh(this.markGeo, mk.step ? this.markStep : this.markGap); q.scale.set(tx, 1, mk.wide * BS);
      q.position.set(tx / 2, 0.05, Z0 + (mk.c + mk.wide / 2) * BS); q.renderOrder = 6; g.add(q);
    }
    g.position.x = HALF + 0.6; this.group.add(g);
    this.walls.push({ x: HALF + 0.6, tx, v, ht, g, inst, dying: 0 });
  }
  update(dt, d) {
    if (this.enabled && !this.ending) { this.timer -= dt; if (this.timer <= 0) { this.spawn(d); this.timer = lerp(4.6, 2.1, d) * rnd(0.85, 1.2); if (d > 0.55 && Math.random() < 0.22) this.timer *= 0.45; } }
    for (let i = this.walls.length - 1; i >= 0; i--) {
      const w = this.walls[i];
      if (w.dying > 0) { w.dying -= dt; w.g.scale.y = Math.max(0.001, w.dying / 0.4); if (w.dying <= 0) this.remove(i); continue; }
      w.x -= w.v * dt; w.g.position.x = w.x;
      if (w.x + w.tx < -HALF - 2.5) this.remove(i);
    }
  }
  remove(i) { const w = this.walls[i]; this.group.remove(w.g); w.inst.dispose(); w.g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { /* marker geo/mat zijn gedeeld */ } }); this.walls.splice(i, 1); }
  overlaps(w, c) {
    const top = w.ht[c] * BS; if (!w.ht[c] || this.h.py >= top - 0.2) return false;
    const cz0 = Z0 + c * BS, cx = clamp(this.h.px, w.x, w.x + w.tx), cz = clamp(this.h.pz, cz0, cz0 + BS);
    return (this.h.px - cx) ** 2 + (this.h.pz - cz) ** 2 < PR * PR;
  }
  collide() {
    const h = this.h; if (this.ending) return;
    for (let pass = 0; pass < 3; pass++) for (const w of this.walls) {
      if (w.dying || h.px + PR < w.x - 0.05 || h.px - PR > w.x + w.tx + 0.05) continue;
      for (let c = 0; c < COLS; c++) {
        const top = w.ht[c] * BS; if (!w.ht[c] || h.py >= top - 0.2) continue;
        const cz0 = Z0 + c * BS, cx = clamp(h.px, w.x, w.x + w.tx), cz = clamp(h.pz, cz0, cz0 + BS);
        const dx = h.px - cx, dz = h.pz - cz, d2 = dx * dx + dz * dz;
        if (d2 >= PR * PR) continue;
        if (d2 > 1e-8) { const dd = Math.sqrt(d2), push = PR - dd; h.px += dx / dd * push; h.pz += dz / dd * push; }
        else h.px = w.x - PR;                                    // middelpunt in blok: naar links duwen
      }
      h.px = clamp(h.px, -HALF + 0.45, HALF - 0.45); h.pz = clamp(h.pz, -HALF + 0.45, HALF - 0.45);
    }
    // nog steeds ingeklemd tegen de rand? -> geplet: hartje kwijt en aan de andere kant van de muur uitkomen
    for (let guard = 0; guard < 6; guard++) {
      const w = this.walls.find((q) => !q.dying && h.px - PR < q.x + q.tx && h.px + PR > q.x && q.ht.some((_, c) => this.overlaps(q, c)));
      if (!w) break;
      if (guard === 0) h.loseHeart(); h.px = Math.min(HALF - 0.45, w.x + w.tx + PR + 0.2); h.vx = 0;
    }
  }
  support(px, pz, py) {
    let best = null; const r = PR * 0.85;
    for (const w of this.walls) {
      if (w.dying || px + r < w.x || px - r > w.x + w.tx) continue;
      for (let c = 0; c < COLS; c++) {
        const top = w.ht[c] * BS; if (!w.ht[c] || py < top - 0.2) continue;
        const cz0 = Z0 + c * BS, cx = clamp(px, w.x, w.x + w.tx), cz = clamp(pz, cz0, cz0 + BS);
        if ((px - cx) ** 2 + (pz - cz) ** 2 < r * r && (!best || top > best.y)) best = { y: top, vx: -w.v };
      }
    }
    return best;
  }
  stop() { super.stop(); for (const w of this.walls) if (!w.dying) w.dying = 0.4; }
  isClear() { return !this.walls.length; }
  dispose() { for (const w of this.walls) w.inst.dispose(); this.walls.length = 0; this.cellGeo.dispose(); this.cellMat.dispose(); this.markGeo.dispose(); this.markGap.dispose(); this.markStep.dispose(); super.dispose(); }
}

/* =============================================================== lasers (event 2 + 5) */
const LASER_LEN = HALF * 2 + 0.6;
export class LaserSystem extends Sys {
  constructor(h) { super(h); this.list = []; this.timer = 0.8; this.warnMat = mb(0xff3b6b, { transparent: true, opacity: 0.5 }); this.coreMat = mb(0xffffff); this.glowMat = mb(0xff4d8d, { transparent: true, opacity: 0.4 }); }
  spawn(d) {
    const axis = Math.random() < 0.5 ? 'x' : 'z';             // 'x' = horizontaal over het veld, 'z' = verticaal (boven → onder over de vloer)
    let pos = rnd(-HALF + 0.8, HALF - 0.8);
    if (Math.random() < 0.45) pos = clamp((axis === 'x' ? this.h.pz : this.h.px) + rnd(-1.6, 1.6), -HALF + 0.6, HALF - 0.6);
    const sweep = Math.random() < 0.28 + d * 0.3 ? rnd(1.4, 3.2) * (Math.random() < 0.5 ? -1 : 1) : 0;
    const L = { axis, pos, state: 'warn', t: 0, warn: lerp(1.4, 0.8, d) * rnd(0.9, 1.15), fire: sweep ? rnd(1.5, 2.5) : rnd(0.7, 1.0), sweep };
    const dim = (sx, sy, sz) => axis === 'x' ? [sx, sy, sz] : [sz, sy, sx];
    L.warnM = own(new THREE.Mesh(BOX, this.warnMat), false, false); L.warnM.scale.set(...dim(LASER_LEN, 0.02, 0.14)); L.warnM.position.y = 0.04;
    L.core = own(new THREE.Mesh(BOX, this.coreMat), false, false); L.core.scale.set(...dim(LASER_LEN, 0.12, 0.16)); L.core.position.y = 0.3; L.core.visible = false;
    L.glow = own(new THREE.Mesh(BOX, this.glowMat), false, false); L.glow.scale.set(...dim(LASER_LEN, 0.3, 0.46)); L.glow.position.y = 0.3; L.glow.visible = false;
    L.root = new THREE.Group(); L.root.add(L.warnM, L.core, L.glow); this.setPos(L); this.group.add(L.root); this.list.push(L); this.h.sfx.warn();
  }
  setPos(L) { if (L.axis === 'x') L.root.position.set(0, 0, L.pos); else L.root.position.set(L.pos, 0, 0); }
  update(dt, d) {
    if (this.enabled && !this.ending) {
      this.timer -= dt;
      if (this.timer <= 0) { this.spawn(d); if (Math.random() < d * 0.5) this.spawn(d); this.timer = lerp(2.3, 0.85, d) * rnd(0.8, 1.2); }
    }
    const h = this.h;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const L = this.list[i]; L.t += dt;
      if (this.ending && L.state !== 'out') { L.state = 'out'; L.t = 0; }
      if (L.state === 'warn') {
        L.warnM.visible = Math.floor(L.t * 14) % 2 === 0 || L.t > L.warn - 0.25;
        if (L.t >= L.warn) { L.state = 'fire'; L.t = 0; L.warnM.visible = false; L.core.visible = L.glow.visible = true; h.sfx.laser(); }
      } else if (L.state === 'fire') {
        if (L.sweep) { L.pos += L.sweep * dt; if (Math.abs(L.pos) > HALF - 0.4) { L.sweep = -L.sweep; L.pos = clamp(L.pos, -HALF + 0.4, HALF - 0.4); } this.setPos(L); }
        L.glow.scale.y = 0.3 + Math.sin(L.t * 40) * 0.05;
        const c = L.axis === 'x' ? h.pz : h.px;
        if (!h.hurtT && h.py < 0.42 && Math.abs(c - L.pos) < 0.15 + PR) h.damage(L.axis === 'x' ? h.px : L.pos, L.axis === 'x' ? L.pos : h.pz, 8);
        if (L.t >= L.fire) { L.state = 'out'; L.t = 0; }
      } else {   // uitdoven
        const k = 1 - L.t / 0.18; L.core.scale.y = Math.max(0.001, 0.12 * k); L.glow.scale.y = Math.max(0.001, 0.3 * k);
        if (L.t >= 0.18) { this.group.remove(L.root); this.list.splice(i, 1); }
      }
    }
  }
  stop() { super.stop(); }
  isClear() { return !this.list.length; }
  dispose() { this.warnMat.dispose(); this.coreMat.dispose(); this.glowMat.dispose(); this.list.length = 0; super.dispose(); }
}

/* =============================================================== verdwijnende vloer + vallende objecten (event 2 + 5) */
const FN = 6, FT = (HALF * 2) / FN, MIN_SOLID = 12;
function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#4a367e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#34265f'; g.fillRect(8, 8, 112, 112);
  g.strokeStyle = 'rgba(255,120,190,.9)'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
  g.strokeStyle = 'rgba(80,230,240,.55)'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 8); g.lineTo(i * 32, 120); g.moveTo(8, i * 32); g.lineTo(120, i * 32); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export class FloorSystem extends Sys {
  constructor(h) { super(h); this.tiles = []; this.drops = []; this.fx = []; this.active = false; this.disabling = false; this.dropT = 1.6; this.tex = null; this.rockGeo = new THREE.IcosahedronGeometry(0.55, 0); this.rockMat = mb(0xff8a3d); this.warnDisc = mb(0xff3b3b, { transparent: true, opacity: 0.28, depthWrite: false }); this.warnRing = mb(0xff6b6b, { transparent: true, opacity: 0.9, depthWrite: false }); this.boomMat = mb(0xffd27a, { transparent: true, opacity: 0.8, depthWrite: false }); }
  build() {
    this.tex = tileTexture(); const geo = new THREE.BoxGeometry(FT - 0.1, 0.4, FT - 0.1); this.tileGeo = geo;
    for (let i = 0; i < FN; i++) for (let j = 0; j < FN; j++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex })); const x = -HALF + (i + 0.5) * FT, z = -HALF + (j + 0.5) * FT;
      m.position.set(x, -0.2, z); this.group.add(m);
      this.tiles.push({ i, j, x, z, mesh: m, state: 'solid', t: 0, stand: 0, ret: 0, vy: 0 });
    }
    this.h.floor.visible = false; this.active = true;
  }
  enable() { if (!this.active) this.build(); this.enabled = true; this.disabling = false; this.ending = false; this.dropT = 1.2; }
  disable() { this.enabled = false; this.disabling = true; for (const t of this.tiles) if (t.state === 'crack') this.setSolid(t); }
  stop() { this.ending = true; this.disable(); }
  finalize() {
    for (const t of this.tiles) { this.group.remove(t.mesh); t.mesh.material.dispose(); }
    this.tiles.length = 0; this.tileGeo && this.tileGeo.dispose(); this.tex && this.tex.dispose(); this.tileGeo = this.tex = null;
    this.h.floor.visible = true; this.active = false; this.disabling = false;
  }
  setSolid(t) { t.state = 'solid'; t.stand = 0; t.mesh.visible = true; t.mesh.position.set(t.x, -0.2, t.z); t.mesh.material.color.setHex(0xffffff); }
  tileAt(x, z) { const i = Math.floor((x + HALF) / FT), j = Math.floor((z + HALF) / FT); return i < 0 || j < 0 || i >= FN || j >= FN ? null : this.tiles[i * FN + j]; }
  solidCount() { let n = 0; for (const t of this.tiles) if (t.state === 'solid' || t.state === 'crack') n++; return n; }
  crack(t, time) { if (t.state === 'solid') { t.state = 'crack'; t.t = time; } else if (t.state === 'crack' && t.t > time) t.t = time; }
  floorGround(x, z) { if (!this.active) return true; const t = this.tileAt(x, z); return !!t && (t.state === 'solid' || t.state === 'crack'); }
  placeable(x, z) { return this.floorGround(x, z); }
  safeSpot() {
    let best = null, bd = 1e9; for (const t of this.tiles) if (t.state === 'solid') { const d = (t.x - this.h.px) ** 2 + (t.z - this.h.pz) ** 2; if (d < bd) { bd = d; best = t; } }
    return best ? [best.x, best.z] : [0, 0];
  }
  breakTile(t) {
    if (this.solidCount() <= MIN_SOLID) { t.t = 0.6; return; }  // altijd genoeg vloer over
    t.state = 'gone'; t.ret = rnd(5, 7.5); t.vy = 0; t.mesh.material.color.setHex(0xffffff); this.h.relocateStars((x, z) => !this.floorGround(x, z));
  }
  spawnDrop(d) {
    const near = Math.random() < 0.5, H = this.h;
    const x = near ? clamp(H.px + rnd(-2.2, 2.2), -HALF + 1, HALF - 1) : rnd(-HALF + 1, HALF - 1), z = near ? clamp(H.pz + rnd(-2.2, 2.2), -HALF + 1, HALF - 1) : rnd(-HALF + 1, HALF - 1);
    const rock = own(new THREE.Mesh(this.rockGeo, this.rockMat), false, false), disc = own(new THREE.Mesh(DISC, this.warnDisc), false, false), ring = own(new THREE.Mesh(RING1, this.warnRing), false, false);
    disc.scale.set(1.2, 1, 1.2); ring.scale.set(1.2, 1, 1.2); disc.position.set(x, 0.05, z); ring.position.set(x, 0.06, z); rock.position.set(x, 14, z);
    this.group.add(rock, disc, ring); this.drops.push({ x, z, t: 0, warn: lerp(1.3, 0.8, d) * rnd(0.9, 1.15), rock, disc, ring });
  }
  boom(x, z, r, mat = this.boomMat) {
    const m = own(new THREE.Mesh(RING1, mat.clone()), false, true); m.position.set(x, 0.1, z); this.group.add(m); this.fx.push({ m, t: 0, r });
  }
  update(dt, d) {
    if (!this.active) return; const H = this.h;
    const life = lerp(3.4, 1.5, d), pt = this.enabled ? this.tileAt(H.px, H.pz) : null;
    for (const t of this.tiles) {
      if (t.state === 'solid') {
        if (t === pt && !H.air) { t.stand += dt; if (t.stand > life) this.crack(t, 0.7); } else t.stand = Math.max(0, t.stand - dt * 1.2);
        t.mesh.material.color.setScalar(1 - Math.min(0.25, t.stand / life * 0.25));
        if (t === pt && t.stand > life * 0.45) t.mesh.material.color.setRGB(1, 1 - (t.stand / life) * 0.45, 1 - (t.stand / life) * 0.7);
      } else if (t.state === 'crack') {
        t.t -= dt; t.mesh.position.set(t.x + Math.sin(this.h.t * 70 + t.i) * 0.05, -0.2 + Math.sin(this.h.t * 55 + t.j) * 0.03, t.z);
        t.mesh.material.color.setHex(Math.floor(this.h.t * 14) % 2 ? 0xff8a3d : 0xff3b3b);
        if (t.t <= 0) this.breakTile(t);
      } else if (t.state === 'gone') {
        t.vy += 22 * dt; t.mesh.position.y -= t.vy * dt; if (t.mesh.position.y < -9) t.mesh.visible = false;
        t.ret -= dt * (this.disabling ? 4 : 1); if (t.ret <= 0) { t.state = 'return'; t.t = 0.7; t.mesh.visible = true; t.mesh.position.set(t.x, -2.5, t.z); }
      } else if (t.state === 'return') {
        t.t -= dt; const k = 1 - Math.max(0, t.t) / 0.7; t.mesh.position.y = lerp(-2.5, -0.2, k * k); t.mesh.material.color.setScalar(0.6 + 0.4 * k);
        if (t.t <= 0) this.setSolid(t);
      }
    }
    if (this.enabled) { this.dropT -= dt; if (this.dropT <= 0) { this.spawnDrop(d); this.dropT = lerp(1.6, 0.55, d) * rnd(0.8, 1.25); } }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const o = this.drops[i]; o.t += dt; const f = Math.min(1, o.t / o.warn);
      o.rock.position.y = 0.6 + 14 * (1 - f * f); o.rock.rotation.set(o.t * 3, o.t * 2, 0);
      const pulse = 1.2 + (1 - f) * 0.35; o.ring.scale.set(pulse, 1, pulse); o.disc.material.opacity = 0.18 + f * 0.3;
      if (o.t >= o.warn) {
        if (!H.hurtT && Math.hypot(o.x - H.px, o.z - H.pz) < 1.2 + PR * 0.3) H.damage(o.x, o.z, 8);
        for (const t of this.tiles) if (Math.hypot(t.x - o.x, t.z - o.z) < FT * 0.62 + 0.5) this.crack(t, 0.3);
        this.boom(o.x, o.z, 2.2); H.sfx.boom();
        this.group.remove(o.rock, o.disc, o.ring); this.drops.splice(i, 1);
      }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) { const e = this.fx[i]; e.t += dt; const k = e.t / 0.35, s = 0.5 + k * e.r; e.m.scale.set(s, 1, s); e.m.material.opacity = Math.max(0, 0.8 * (1 - k)); if (k >= 1) { this.group.remove(e.m); e.m.material.dispose(); this.fx.splice(i, 1); } }
    if (this.disabling) {
      if (this.tiles.every((t) => t.state === 'solid') && !this.drops.length) this.finalize();
      else for (const t of this.tiles) if (t.state === 'gone') t.ret = Math.min(t.ret, 0.6);
    }
  }
  isClear() { return !this.active && !this.drops.length; }
  dispose() { if (this.active) this.finalize(); this.rockGeo.dispose(); this.rockMat.dispose(); this.warnDisc.dispose(); this.warnRing.dispose(); this.boomMat.dispose(); this.drops.length = 0; this.fx.length = 0; super.dispose(); }
}

/* =============================================================== draaiende balken + schokgolven (event 3) */
export class SweeperSystem extends Sys {
  constructor(h) {
    super(h); this.bars = []; this.rings = []; this.barT = 0.5; this.ringT = 3;
    this.barMat = mb(0xff4d8d); this.capMat = mb(0xffe27a); this.hubMat = mb(0x3bd0e6); this.ringMat = mb(0x3bd0e6, { transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    this.hubGeo = new THREE.CylinderGeometry(0.5, 0.6, 0.5, 18); this.capGeo = new THREE.SphereGeometry(0.34, 12, 8);
  }
  addBar(d) {
    let x, z; for (let i = 0; i < 20; i++) { x = rnd(-5.5, 5.5); z = rnd(-5.5, 5.5); if (Math.hypot(x - this.h.px, z - this.h.pz) > 4 && this.bars.every((b) => Math.hypot(b.bx - x, b.bz - z) > 4)) break; }
    const len = rnd(6, 9), dir = Math.random() < 0.5 ? -1 : 1, w = { bx: x, bz: z, len, ang: rnd(0, Math.PI), dir, om: rnd(0.7, 1.05), spd: 0, warm: 1.5, flipT: rnd(5, 9), flash: 0, ph: rnd(0, 6), drift: rnd(1.2, 2.2), root: new THREE.Group() };
    const bar = own(new THREE.Mesh(BOX, this.barMat), false, false); bar.scale.set(len, 0.36, 0.4); bar.position.y = 0.2;
    const c1 = own(new THREE.Mesh(this.capGeo, this.capMat), false, false), c2 = own(new THREE.Mesh(this.capGeo, this.capMat), false, false); c1.position.set(len / 2, 0.22, 0); c2.position.set(-len / 2, 0.22, 0);
    const hub = own(new THREE.Mesh(this.hubGeo, this.hubMat), false, false); hub.position.y = 0.25;
    w.bar = bar; w.root.add(bar, c1, c2, hub); w.root.position.set(x, 0, z); w.root.scale.setScalar(0.01); this.group.add(w.root); this.bars.push(w); this.h.sfx.warn();
  }
  addRing(d) {
    const near = Math.random() < 0.4, cx = near ? clamp(this.h.px + rnd(-3, 3), -HALF + 1, HALF - 1) : rnd(-HALF + 1, HALF - 1), cz = near ? clamp(this.h.pz + rnd(-3, 3), -HALF + 1, HALF - 1) : rnd(-HALF + 1, HALF - 1);
    const m = new THREE.Mesh(RING1, this.ringMat); m.userData.ownGeo = false; m.position.set(cx, 0.08, cz); m.scale.set(0.01, 1, 0.01); this.group.add(m);
    this.rings.push({ cx, cz, R: 0, sp: rnd(3.6, 5.6) + d * 1.2, warm: 0.8, m, geo: null }); this.h.sfx.warn();
  }
  update(dt, d) {
    const H = this.h, want = d < 0.3 ? 1 : d < 0.65 ? 2 : 3;
    if (this.enabled && !this.ending) {
      this.barT -= dt; if (this.barT <= 0 && this.bars.length < want) { this.addBar(d); this.barT = rnd(2.5, 5); }
      this.ringT -= dt; if (this.ringT <= 0) { this.addRing(d); this.ringT = lerp(3.4, 1.3, d) * rnd(0.8, 1.3); }
    }
    for (let i = this.bars.length - 1; i >= 0; i--) {
      const b = this.bars[i];
      if (this.ending) { b.warm = Math.min(b.warm, 0) - dt; b.root.scale.setScalar(Math.max(0.001, 1 + b.warm * 3)); if (b.warm < -0.33) { this.group.remove(b.root); this.bars.splice(i, 1); } continue; }
      if (b.warm > 0) { b.warm -= dt; b.root.scale.setScalar(Math.max(0.01, 1 - b.warm / 1.5)); b.barMatFlash = true; }
      b.flipT -= dt; if (b.flipT < 0.6 && b.flipT > 0) b.bar.material = Math.floor(this.h.t * 16) % 2 ? this.capMat : this.barMat; else b.bar.material = this.barMat;
      if (b.flipT <= 0) { b.dir = -b.dir; b.flipT = rnd(5, 10) * lerp(1, 0.6, d); b.om = rnd(0.7, 1.05) + d * 0.9; }
      b.spd = lerp(b.spd, b.dir * b.om * (b.warm > 0 ? 0.3 : 1), 1 - Math.exp(-dt * 3)); b.ang += b.spd * dt;
      if (d > 0.5) { b.ph += dt * 0.6; b.root.position.set(clamp(b.bx + Math.cos(b.ph) * b.drift, -6, 6), 0, clamp(b.bz + Math.sin(b.ph * 1.3) * b.drift, -6, 6)); }
      b.root.rotation.y = -b.ang;
      if (b.warm <= 0 && !H.hurtT && H.py < 0.45) {
        const c = Math.cos(b.ang), s = Math.sin(b.ang), px = H.px - b.root.position.x, pz = H.pz - b.root.position.z, t = clamp(px * c + pz * s, -b.len / 2, b.len / 2);
        const nx = px - c * t, nz = pz - s * t;
        if (nx * nx + nz * nz < (0.2 + PR) ** 2) H.damage(H.px - nx, H.pz - nz, 9);
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      if (this.ending) { this.group.remove(r.m); r.geo && r.geo.dispose(); this.rings.splice(i, 1); continue; }
      if (r.warm > 0) { r.warm -= dt; const k = 1 - r.warm / 0.8; r.m.geometry = RING1; r.m.scale.set(0.3 + k * 0.4, 1, 0.3 + k * 0.4); r.m.material.opacity = 0.85; continue; }
      r.R += r.sp * dt; if (r.R > 17) { this.group.remove(r.m); r.geo && r.geo.dispose(); this.rings.splice(i, 1); continue; }
      r.geo && r.geo.dispose(); r.geo = new THREE.RingGeometry(Math.max(0.01, r.R - 0.22), r.R + 0.22, 56).rotateX(-Math.PI / 2); r.m.geometry = r.geo; r.m.scale.set(1, 1, 1);
      if (!H.hurtT && H.py < 0.45) { const dist = Math.hypot(H.px - r.cx, H.pz - r.cz); if (Math.abs(dist - r.R) < 0.22 + PR * 0.8) H.damage(r.cx, r.cz, 9); }
    }
  }
  isClear() { return !this.bars.length && !this.rings.length; }
  dispose() { for (const r of this.rings) r.geo && r.geo.dispose(); this.bars.length = this.rings.length = 0; [this.barMat, this.capMat, this.hubMat, this.ringMat, this.hubGeo, this.capGeo].forEach((o) => o.dispose()); super.dispose(); }
}

/* =============================================================== chaos: wisselende modifiers + meteorieten (event 4) */
const DEF_MODS = () => ({ invert: false, grav: 1, jump: 1, grip: 1, speed: 1, windx: 0, windz: 0, fog: false });
const CHAOS = [
  { id: 'invert', label: '🔄 BESTURING OMGEKEERD', apply: (m) => { m.invert = true; } },
  { id: 'lowgrav', label: '🪶 LAGE ZWAARTEKRACHT', apply: (m) => { m.grav = 0.55; } },
  { id: 'ice', label: '🧊 IJSVLOER', apply: (m) => { m.grip = 0.13; } },
  { id: 'turbo', label: '⚡ TURBO', apply: (m) => { m.speed = 1.4; } },
  { id: 'heavy', label: '🪨 ZWAAR (traag, lage sprong)', apply: (m) => { m.speed = 0.7; m.jump = 0.85; } },
  { id: 'wind', label: '💨 STORM', apply: (m) => { const a = rnd(0, Math.PI * 2); m.windx = Math.cos(a) * 3.2; m.windz = Math.sin(a) * 3.2; } },
  { id: 'fog', label: '🌫️ MIST', apply: (m) => { m.fog = true; } },
];
export class ChaosSystem extends Sys {
  constructor(h, setMods, setLabel) {
    super(h); this.setMods = setMods; this.setLabel = setLabel; this.meteors = []; this.fx = []; this.metT = 3; this.modT = 4; this.cur = []; this.pending = null; this.pendT = 0;
    this.rockGeo = new THREE.IcosahedronGeometry(0.75, 0); this.rockMat = mb(0xc94a2a); this.disc = mb(0xff3b3b, { transparent: true, opacity: 0.25, depthWrite: false }); this.rim = mb(0xff8a6b, { transparent: true, opacity: 0.95, depthWrite: false }); this.boomMat = mb(0xffd27a, { transparent: true, opacity: 0.8, depthWrite: false });
    this.streakMat = mb(0xffffff, { transparent: true, opacity: 0.55 }); this.streaks = [];
    for (let i = 0; i < 36; i++) { const s = own(new THREE.Mesh(BOX, this.streakMat), false, false); s.scale.set(0.9, 0.02, 0.03); s.position.set(rnd(-HALF, HALF), rnd(0.2, 1.6), rnd(-HALF, HALF)); s.visible = false; this.group.add(s); this.streaks.push(s); }
  }
  meteor(d, cx, cz, delay = 0) {
    const near = cx === undefined, r = rnd(1.1, 2.0);
    const x = cx ?? (Math.random() < 0.5 ? clamp(this.h.px + rnd(-2.5, 2.5), -HALF + 1, HALF - 1) : rnd(-HALF + 1, HALF - 1)), z = cz ?? (near && Math.random() < 0.5 ? clamp(this.h.pz + rnd(-2.5, 2.5), -HALF + 1, HALF - 1) : rnd(-HALF + 1, HALF - 1));
    const rock = own(new THREE.Mesh(this.rockGeo, this.rockMat), false, false), disc = own(new THREE.Mesh(DISC, this.disc), false, false), ring = own(new THREE.Mesh(RING1, this.rim), false, false);
    disc.scale.set(r, 1, r); ring.scale.set(r, 1, r); disc.position.set(x, 0.05, z); ring.position.set(x, 0.06, z); rock.position.set(x, 16, z); rock.scale.setScalar(r * 0.8);
    this.group.add(rock, disc, ring); this.meteors.push({ x, z, r, t: -delay, warn: lerp(1.5, 0.95, d) * rnd(0.9, 1.1), rock, disc, ring });
  }
  chooseMods(d) {
    const n = d > 0.5 && Math.random() < 0.6 ? 2 : 1, pool = CHAOS.filter((c) => !this.cur.includes(c)), next = [];
    while (next.length < n && pool.length) { const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (next.every((q) => !(q.id === 'turbo' && c.id === 'heavy') && !(q.id === 'heavy' && c.id === 'turbo'))) next.push(c); }
    return next;
  }
  applyMods(list) { const m = DEF_MODS(); list.forEach((c) => c.apply(m)); this.cur = list; this.setMods(m); this.setLabel(list.map((c) => c.label).join('  +  ')); this.h.sfx.warn(); }
  update(dt, d) {
    const H = this.h;
    if (this.enabled && !this.ending) {
      this.modT -= dt;
      if (!this.pending && this.modT <= 1.6) { this.pending = this.chooseMods(d); this.setLabel('⚠ Straks: ' + this.pending.map((c) => c.label).join(' + ')); }
      if (this.pending && this.modT <= 0) { this.applyMods(this.pending); this.pending = null; this.modT = rnd(8, 13) * lerp(1, 0.75, d); }
      this.metT -= dt;
      if (this.metT <= 0) {
        if (Math.random() < 0.1 + d * 0.25) { const cx = rnd(-6, 6), cz = rnd(-6, 6), n = rint(3, 5); for (let i = 0; i < n; i++) this.meteor(d, clamp(cx + rnd(-3, 3), -8, 8), clamp(cz + rnd(-3, 3), -8, 8), i * 0.28); this.metT = lerp(3.4, 1.6, d); }
        else { this.meteor(d); this.metT = lerp(2.6, 0.9, d) * rnd(0.8, 1.25); }
      }
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const o = this.meteors[i]; o.t += dt; if (o.t < 0) { o.rock.visible = o.disc.visible = o.ring.visible = false; continue; } o.rock.visible = o.disc.visible = o.ring.visible = true;
      const f = Math.min(1, o.t / o.warn); o.rock.position.y = 0.8 + 16 * (1 - f * f); o.rock.rotation.set(o.t * 4, o.t * 2.5, 0); o.disc.material.opacity = 0.14 + f * 0.3; o.ring.scale.set(o.r * (1 + (1 - f) * 0.12), 1, o.r * (1 + (1 - f) * 0.12));
      if (o.t >= o.warn) {
        if (!this.ending && !H.hurtT && Math.hypot(o.x - H.px, o.z - H.pz) < o.r * 0.95) H.damage(o.x, o.z, 10);
        const m = own(new THREE.Mesh(RING1, this.boomMat.clone()), false, true); m.position.set(o.x, 0.1, o.z); this.group.add(m); this.fx.push({ m, t: 0, r: o.r * 1.6 }); H.sfx.boom();
        this.group.remove(o.rock, o.disc, o.ring); this.meteors.splice(i, 1);
      }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) { const e = this.fx[i]; e.t += dt; const k = e.t / 0.35, s = 0.4 + k * e.r; e.m.scale.set(s, 1, s); e.m.material.opacity = Math.max(0, 0.8 * (1 - k)); if (k >= 1) { this.group.remove(e.m); e.m.material.dispose(); this.fx.splice(i, 1); } }
    const wx = this.h.events.mods.windx, wz = this.h.events.mods.windz, wind = Math.hypot(wx, wz) > 0.1;
    for (const s of this.streaks) {
      s.visible = wind; if (!wind) continue; s.rotation.y = -Math.atan2(wz, wx); s.position.x += wx * dt * 2.2; s.position.z += wz * dt * 2.2;
      if (Math.abs(s.position.x) > HALF) s.position.x = -Math.sign(s.position.x) * HALF * 0.98; if (Math.abs(s.position.z) > HALF) s.position.z = -Math.sign(s.position.z) * HALF * 0.98;
    }
  }
  stop() { super.stop(); this.setMods(DEF_MODS()); this.setLabel(''); }
  isClear() { return !this.meteors.length; }
  dispose() { this.setMods(DEF_MODS()); [this.rockGeo, this.rockMat, this.disc, this.rim, this.boomMat, this.streakMat].forEach((o) => o.dispose()); this.meteors.length = this.fx.length = 0; super.dispose(); }
}

/* =============================================================== events */
const DEFS = {
  1: { id: 1, name: 'Moving Wall Survival', tip: 'Muren komen van rechts! Ga in een opening staan, of spring op de lage blokken.', min: 30, max: 120, orbs: false, lift: true },
  2: { id: 2, name: 'Laser & Disappearing Floor', tip: 'Ontwijk de lasers (of spring eroverheen)… en blijf daarna in beweging!', min: 60, max: 80, orbs: false },
  3: { id: 3, name: 'Spin Cycle', tip: 'Draaiende balken en schokgolven: spring op het juiste moment!', min: 20, max: 120, orbs: false },
  4: { id: 4, name: 'Chaos Roulette', tip: 'Meteorieten én de regels veranderen steeds. Blijf alert!', min: 60, max: 180, orbs: true },
  5: { id: 5, name: 'ULTIMATE COMBO', tip: 'Muren, lasers en een instortende vloer — door elkaar. Veel succes!', min: 30, max: 120, orbs: false, lift: true },
};

class Ev {
  constructor(dir, def, dur) { this.dir = dir; this.h = dir.h; this.def = def; this.dur = dur; this.t = 0; this.prep = 2.6; this.ending = false; this.endT = 0; this.done = false; this.systems = []; this.sub = def.tip; }
  get d() { return clamp((this.t - this.prep) / Math.max(1, this.dur - this.prep), 0, 1); }
  get live() { return this.t >= this.prep && !this.ending; }
  tick() { } dFor() { return this.d; }
  update(dt) {
    this.t += dt;
    if (!this.ending && this.t >= this.dur) { this.ending = true; for (const s of this.systems) s.stop(); }
    if (this.ending) { this.endT += dt; for (const s of this.systems) s.update(dt, 1); if (this.systems.every((s) => s.isClear()) || this.endT > 3) this.done = true; return; }
    this.tick(dt); for (const s of this.systems) s.update(dt, this.dFor(s));
  }
  collide() { for (const s of this.systems) s.collide(); }
  dispose() { for (const s of this.systems) s.dispose(); this.systems.length = 0; }
}
class Ev1 extends Ev {   // Moving Wall Survival
  constructor(dir, def, dur) { super(dir, def, dur); this.walls = new WallSystem(this.h); this.systems = [this.walls]; this.lift = true; }
  tick() { this.walls.enabled = this.live; }
}
class Ev2 extends Ev {   // Laser (40 s) -> Disappearing Floor (20-40 s)
  constructor(dir, def) { super(dir, def, 40 + rnd(20, 40)); this.lasers = new LaserSystem(this.h); this.floor = new FloorSystem(this.h); this.systems = [this.lasers, this.floor]; this.phase = 1; this.sub = 'Fase 1: ontwijk de lasers (spring eroverheen kan ook).'; }
  tick() {
    if (this.phase === 1 && this.t >= 40) { this.phase = 2; this.lasers.stop(); this.floor.enable(); this.sub = 'Fase 2: de vloer verdwijnt! Blijf bewegen, pas op voor vallende objecten.'; this.dir.toast('FASE 2', 'De vloer verdwijnt! Blijf bewegen!'); }
    this.lasers.enabled = this.phase === 1 && this.live;
  }
  dFor(s) { return s === this.lasers ? clamp((this.t - this.prep) / (40 - this.prep)) : clamp((this.t - 40) / (this.dur - 40)); }
}
class Ev3 extends Ev {   // Spin Cycle
  constructor(dir, def, dur) { super(dir, def, dur); this.sw = new SweeperSystem(this.h); this.systems = [this.sw]; }
  tick() { this.sw.enabled = this.live; }
}
class Ev4 extends Ev {   // Chaos Roulette
  constructor(dir, def, dur) { super(dir, def, dur); this.ch = new ChaosSystem(this.h, (m) => dir.setMods(m), (t) => dir.setModLabel(t)); this.systems = [this.ch]; }
  tick() { this.ch.enabled = this.live; }
}
class Ev5 extends Ev {   // Ultimate: muren + lasers + vloer, in willekeurige volgorde en overlap
  constructor(dir, def, dur) {
    super(dir, def, dur); this.walls = new WallSystem(this.h); this.lasers = new LaserSystem(this.h); this.floor = new FloorSystem(this.h);
    this.systems = [this.walls, this.lasers, this.floor]; this.mods = [{ k: 'walls', s: this.walls, icon: '🧱' }, { k: 'lasers', s: this.lasers, icon: '⚡' }, { k: 'floor', s: this.floor, icon: '🕳️' }];
    this.swT = 0; this.on = new Set(); this.lift = true;
  }
  setOn(m, on) { if (on) { this.on.add(m.k); if (m.k === 'floor') m.s.enable(); else { m.s.enabled = true; m.s.timer = 0.5; } } else { this.on.delete(m.k); if (m.k === 'floor') m.s.disable(); else m.s.enabled = false; } }
  tick(dt) {
    if (!this.live) return; const d = this.dd;
    this.swT -= dt;
    if (this.swT <= 0) {
      const max = d < 0.25 ? 1 : d < 0.6 ? 2 : 3, off = this.mods.filter((m) => !this.on.has(m.k)), act = this.mods.filter((m) => this.on.has(m.k));
      if (!act.length || (act.length < max && off.length && Math.random() < 0.7)) this.setOn(pick(off), true);
      else if (act.length >= max || (act.length > 1 && Math.random() < 0.3)) { const a = pick(act); if (act.length > 1) this.setOn(a, false); if (off.length && act.length >= max) this.setOn(pick(off.concat(a)), true); }
      this.swT = lerp(8, 3.5, d) * rnd(0.7, 1.3);
    }
    this.sub = [...this.on].map((k) => this.mods.find((m) => m.k === k).icon).join(' ') + '  ' + (this.on.size > 1 ? 'meerdere gevaren tegelijk!' : 'één gevaar actief');
  }
  get dd() { return lerp(0.3, 1, this.d); }          // begint al pittig en wordt het zwaarst van de vijf
  dFor() { return this.dd; }
  update(dt) { this.walls.enabled = this.walls.enabled && !this.ending; super.update(dt); }
}
const CLASSES = { 1: Ev1, 2: Ev2, 3: Ev3, 4: Ev4, 5: Ev5 };

/* =============================================================== director */
export class EventDirector {
  constructor(host) {
    this.h = host; this.cur = null; this.nextIn = 15; this.last = 0; this.count = 0; this.forced = 0; this.mods = DEF_MODS(); this.camLift = 0; this.modLabel = '';
    this.fogGoal = { near: 18, far: 44 }; this.toastTO = 0; this._g = { y: 0, vx: 0 };
    const q = (s) => host.q(s); this.el = { box: q('.mg-event'), name: q('.mg-evname'), sub: q('.mg-evsub'), bar: q('.mg-evbar i'), mod: q('.mg-evmod'), toast: q('.mg-toast'), toastT: q('.mg-toast b'), toastS: q('.mg-toast span') };
  }
  get active() { return !!this.cur; }
  reset(forced = 0) { this.abort(); this.forced = forced; this.nextIn = forced ? 1.5 : rnd(13, 20); this.count = 0; this.last = 0; }
  abort() {
    if (this.cur) { this.cur.dispose(); this.cur = null; }
    this.mods = DEF_MODS(); this.camLift = 0; this.modLabel = ''; this.h.orbsPaused = false; this.fogGoal = { near: 18, far: 44 };
    if (this.h.scene.fog) { this.h.scene.fog.near = 18; this.h.scene.fog.far = 44; }
    this.h.floor.visible = true; this.el.box.hidden = true; this.el.toast.classList.remove('on'); clearTimeout(this.toastTO);
  }
  setMods(m) { this.mods = m; this.fogGoal = m.fog ? { near: 3, far: 15 } : { near: 18, far: 44 }; }
  setModLabel(t) { this.modLabel = t; this.el.mod.textContent = t; this.el.mod.hidden = !t; }
  toast(title, sub, ms = 2300) {
    const e = this.el; e.toastT.textContent = title; e.toastS.textContent = sub || ''; e.toast.classList.add('on'); clearTimeout(this.toastTO); this.toastTO = setTimeout(() => e.toast.classList.remove('on'), ms);
  }
  pick() { const ids = [1, 2, 3, 4, 5].filter((i) => i !== this.last && (i !== 5 || this.count >= 1)); return pick(ids); }
  start(id) {
    const def = DEFS[id], dur = id === 2 ? null : rnd(def.min, def.max), cls = CLASSES[id];
    this.cur = new cls(this, def, dur); this.last = id; this.count++; this.forced = 0;
    this.h.orbsPaused = !def.orbs; this.el.box.hidden = false; this.el.name.textContent = '⚡ ' + def.name; this.el.mod.hidden = true;
    this.toast('EVENT: ' + def.name, def.tip, 2500); this.h.sfx.warn();
  }
  force(id) { if (!DEFS[id]) return; if (this.cur) { this.cur.dispose(); this.cur = null; this.abort(); } this.start(id); }
  update(dt) {
    const k = this.cur && this.cur.lift && !this.cur.ending ? 1 : 0, fog = this.h.scene.fog;
    this.camLift = lerp(this.camLift, k, 1 - Math.exp(-dt * 2.5));
    if (fog) { fog.near = lerp(fog.near, this.fogGoal.near, 1 - Math.exp(-dt * 2)); fog.far = lerp(fog.far, this.fogGoal.far, 1 - Math.exp(-dt * 2)); }
    if (!this.cur) { this.nextIn -= dt; if (this.nextIn <= 0) this.start(this.forced || this.pick()); return; }
    const ev = this.cur; ev.update(dt);
    this.el.sub.textContent = ev.sub || ''; this.el.bar.style.width = (clamp(1 - ev.t / ev.dur, 0, 1) * 100).toFixed(1) + '%';
    if (ev.done) this.finish();
  }
  finish() {
    const ev = this.cur, h = this.h, bonus = Math.round(ev.dur) * 2 + 30; this.cur.dispose(); this.cur = null;
    this.abort(); h.score += bonus; h.timeLeft = Math.min(90, h.timeLeft + 6); const heart = h.hearts_n < 3; if (heart) h.hearts_n++;
    h.joyT = 1; h.sfx.end(true); this.toast('Event overleefd!', `+${bonus} punten · +6 s${heart ? ' · +1 hartje' : ''}`, 2600); this.nextIn = rnd(10, 18);
  }
  /* ---- physics-haken (door de host aangeroepen) */
  collide() { if (this.cur && !this.cur.ending) this.cur.collide(); }
  ground(px, pz, py) {
    const g = this._g; g.y = 0; g.vx = 0; if (!this.cur) return g;
    let sup = null;
    for (const s of this.cur.systems) {
      if (s.floorGround && s.floorGround(px, pz) === false) g.y = -Infinity;
      if (s.support) { const r = s.support(px, pz, py); if (r && (!sup || r.y > sup.y)) sup = r; }
    }
    if (sup && sup.y > g.y) { g.y = sup.y; g.vx = sup.vx; }
    return g;
  }
  placeable(x, z) { if (!this.cur) return true; return this.cur.systems.every((s) => s.placeable(x, z)) && !this.inWall(x, z); }
  inWall(x, z) { const w = this.cur && this.cur.walls; return !!w && w.walls.some((q) => x > q.x - 0.9 && x < q.x + q.tx + 0.9); }
  fell() { const f = this.cur && this.cur.systems.find((s) => s.safeSpot); const [x, z] = f ? f.safeSpot() : [0, 0]; this.h.loseHeart(); this.h.teleport(x, z); }
  dispose() { this.abort(); clearTimeout(this.toastTO); }
}
