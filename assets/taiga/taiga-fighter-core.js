// Taiga · THE LAST NIGHT — game core: physics, combat, knockback, skills, finishers. No DOM, no rendering
// (so it is testable in Node and stable at any framerate: fixed step + accumulator in the loop).
import { scytheMove } from './taiga-scythe.js';
import { vaaMethods, VAA_MOVES } from './taiga-fighter-vaa.js';
import { neoMethods, NEO_MOVES } from './taiga-fighter-neo.js';
import { elMethods, EL_MOVES, elFxStep } from './taiga-fighter-emco.js';
import { paulaMethods, PAULA_MOVES } from './taiga-fighter-paula.js';
import { STEP, PHYS, COMBAT, ARENA, CHARACTERS, MOVES, FINISHERS, DIFFICULTY, KAEL_DEFAULT_WEAPON, VENOM } from './taiga-fighter-config.js';
import { kbMethods, kbLane } from './taiga-fighter-keyboard.js';
import { liaMethods, LIA_MOVES } from './taiga-fighter-lia.js';
import { eggiMethods, EGGI_MOVES } from './taiga-fighter-eggi.js';
import { abiMethods, ABI_MOVES } from './taiga-fighter-abi.js';
import { ayaMethods, AYA_MOVES, isAya } from './taiga-fighter-aya.js';
import { sallyMethods, SALLY_MOVES } from './taiga-fighter-sally.js';
import { mischaMethods, MISCHA_MOVES } from './taiga-fighter-mischa.js';
import { bramMethods, BRAM_MOVES } from './taiga-fighter-bram.js';
import { beachMethods, BEACH_MOVES } from './taiga-fighter-bram-beach.js';
import { chloeMethods, CHLOE_MOVES } from './taiga-fighter-chloe.js';
import { sakuraMethods, isGreen } from './taiga-fighter-sakura.js';
import { kaelMethods } from './taiga-fighter-kael.js';
import { liyaMethods, liyaState } from './taiga-fighter-liya.js';
import { aseMethods, aseState } from './taiga-fighter-ase.js';
import { venomMethods, venomState } from './taiga-fighter-venom.js';
import { venomCineMethods } from './taiga-fighter-venom-cine.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/* ------------------------------------------------------------------ effects (pure data, drawn by the renderer) */
Object.assign(MOVES, LIA_MOVES, CHLOE_MOVES, BRAM_MOVES, BEACH_MOVES, EGGI_MOVES, SALLY_MOVES, MISCHA_MOVES, ABI_MOVES, AYA_MOVES, PAULA_MOVES, EL_MOVES, NEO_MOVES, VAA_MOVES);

const HIT_LISTS = ['parts', 'rings', 'slashes', 'sally', 'abi', 'aya', 'paula', 'el', 'vaa', 'bbeach', 'lia', 'streaks', 'arcs', 'swirls'];
export class FX {
  constructor() { this.reset(); }
  /* Voor shop-VFX die de eigen VFX vervangt: onthoud de lengtes en haal weg wat er daarna bij kwam (puur beeld). */
  mark() { return HIT_LISTS.map((k) => this[k].length); }
  dropSince(m) { HIT_LISTS.forEach((k, i) => { if (this[k].length > m[i]) this[k].length = m[i]; }); }
  reset() {
    this.parts = []; this.texts = []; this.rings = []; this.slashes = []; this.sigils = []; this.clones = [];
    this.lia = []; this.abi = []; this.aya = []; this.paula = []; this.el = []; this.vaa = []; this.sally = []; this.mischa = []; this.bbeach = []; this.cards = []; this.gums = []; this.streaks = []; this.ghosts = []; this.arcs = []; this.swirls = [];
    this.flash = null; this.tint = { color: '#000', a: 0, to: 0 }; this.shake = 0; this.banner = null; this.hearts = [];
  }
  burst(x, y, color, n = 10, sp = 120, life = 0.5, size = 2, grav = 200) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rnd(sp * 0.3, sp);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, color, size, grav });
    }
  }
  spark(x, y, dir, color, n = 8) {
    for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: dir * rnd(40, 200), vy: rnd(-120, 40), life: 0.35, max: 0.35, color, size: 2, grav: 300 });
  }
  text(str, x, y, o = {}) { this.texts.push({ str, x, y, vx: o.vx || 0, vy: o.vy ?? -22, life: o.life || 0.9, max: o.life || 0.9, color: o.color || '#fff', size: o.size || 8, rot: o.rot || 0, pop: o.pop || 0 }); }
  ring(x, y, color, r0 = 4, r1 = 40, life = 0.4, w = 2) { this.rings.push({ x, y, color, r0, r1, life, max: life, w }); }
  slash(x, y, ang, len, color, life = 0.18) { this.slashes.push({ x, y, ang, len, color, life, max: life }); }
  doFlash(color, a = 0.6, decay = 3) { this.flash = { color, a, decay }; }
  streak(x0, y0, x1, y1, color, life = 0.28, w = 3) { this.streaks.push({ x0, y0, x1, y1, color, life, max: life, w }); }
  ghost(id, anim, animT, x, y, dir, color, life = 0.3, alpha = 0.5) { this.ghosts.push({ id, anim, animT, x, y, dir, color, life, max: life, alpha }); }
  /** impact burst: radial speed lines + ring; pw = 1..3 */
  impact(x, y, dir, pw, color) {
    const n = 2 + pw * 2;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2); this.slashes.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, ang: a, len: 14 + pw * 8 + rnd(0, 8), color: i % 2 ? '#fff' : color, life: 0.16 + pw * 0.03, max: 0.16 + pw * 0.03 }); }
    this.ring(x, y, color, 3, 18 + pw * 10, 0.28, 2 + (pw > 2 ? 1 : 0));
    if (pw >= 3) this.doFlash('#fff', 0.22, 5);
  }
  update(dt) {
    for (const e of this.vaa) e.t += dt; this.vaa = this.vaa.filter((e) => e.t < e.life);
    for (const e of this.aya) e.t += dt; this.aya = this.aya.filter((e) => e.t < e.life);
    this.el = elFxStep(this.el, dt); for (const e of this.paula) e.t += dt; this.paula = this.paula.filter((e) => e.t < e.life);
    for (const e of this.abi) e.t += dt; this.abi = this.abi.filter((e) => e.t < e.life);
    for (const e of this.sally) e.t += dt; this.sally = this.sally.filter((e) => e.t < e.life);
    for (const e of this.bbeach) e.t += dt; this.bbeach = this.bbeach.filter((e) => e.t < e.life);
    for (const e of this.lia) e.t += dt; this.lia = this.lia.filter((e) => e.t < e.life);
    for (const p of this.parts) { p.life -= dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const t of this.texts) { t.life -= dt; t.x += t.vx * dt; t.y += t.vy * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const r of this.rings) r.life -= dt; this.rings = this.rings.filter((r) => r.life > 0);
    for (const s of this.slashes) s.life -= dt; this.slashes = this.slashes.filter((s) => s.life > 0);
    for (const s of this.sigils) s.t += dt; this.sigils = this.sigils.filter((s) => s.t < s.life);
    for (const h of this.hearts) h.t += dt; this.hearts = this.hearts.filter((h) => h.t < h.life);
    for (const s of this.streaks) s.life -= dt; this.streaks = this.streaks.filter((s) => s.life > 0);
    for (const s of this.ghosts) s.life -= dt; this.ghosts = this.ghosts.filter((s) => s.life > 0);
    for (const s of this.arcs) s.life -= dt; this.arcs = this.arcs.filter((s) => s.life > 0);
    for (const s of this.swirls) s.life -= dt; this.swirls = this.swirls.filter((s) => s.life > 0);
    for (const c of this.cards) { if (c.free) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += (c.grav || 0) * dt; c.rot += (c.vr || 0) * dt; c.life -= dt; } }
    this.cards = this.cards.filter((c) => !c.free || c.life > 0);
    if (this.flash) { this.flash.a -= this.flash.decay * dt; if (this.flash.a <= 0) this.flash = null; }
    this.tint.a += (this.tint.to - this.tint.a) * Math.min(1, dt * 5);
    this.shake = Math.max(0, this.shake - dt * 30);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.life) this.banner = null; }
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
  }
}

/* ------------------------------------------------------------------ fighter */
export class Fighter {
  constructor(charId, slot, opts = {}) {
    const def = CHARACTERS[charId];
    this.def = def; this.id = charId; this.slot = slot; this.name = def.name;
    this.human = !!opts.human; this.ai = null; this.diff = opts.diff || DIFFICULTY[0];
    this.maxHP = def.maxHP; this.stocks = COMBAT.stocks; this.bw = def.w || PHYS.w; this.bh = def.h || PHYS.h; this.costume = opts.costume || 0; this.weapon = opts.weapon || KAEL_DEFAULT_WEAPON;
    this.in = { x: 0, down: false, buf: {} };
    this.ase = aseState(); this.venom = venomState(); this.liya = liyaState(); this.biteStacks = 0; this.noHead = false; this.sizeK = 1; this.speedMul = 1; this.knock = null; this.sit = null; this.venomLock = 0;
    this.resetRound();
  }
  resetRound() {
    this.stocks = COMBAT.stocks; this.finisherUsed = false; this.miUsed = false; this.cd = { sk1: 0, sk2: 0, atk: 0, grab: 0 };
    this.spawn(false);
  }
  spawn(respawn) {
    const sp = respawn ? ARENA.respawnPoint : ARENA.spawns[this.slot % 2];
    this.x = this.px = sp.x + (respawn ? rnd(-30, 30) : 0); this.y = this.py = sp.y; this.vx = 0; this.vy = 0;
    this.dir = this.slot === 0 ? 1 : -1; this.grounded = false; this.plat = null; this.jumps = PHYS.maxJumps; this.coyote = 0;
    this.damage = 0; this.hitstun = 0; this.stun = 0; this.stunImmune = 0; this.invuln = respawn ? COMBAT.respawnInvuln : 0.6;
    this.act = null; this.chain = null; this.comboN = 0; this.comboT = 0; this.landT = 0; this.dropT = 0;
    this.z = 0; this.depthWalk = 0; this.kbMem = null; this.dead = false; this.koing = 0; this.respawnT = 0; this.pose = null; this.alpha = 1; this.kbSpeed = 0;
    if (this.id === 'mischa') { this.mi = null; this.speedMul = 1; this.miStep = -1; this.miQ = false; this.cd.miU = this.cd.miI = 0; }
    this.held = null; this.sallyVoid = null; this.sallyDown = false; this.bbDown = false; this.bbSit = 0; this.spin = 0; this.knock = null; this.sit = null; this.venomLock = 0; this.biteStacks = 0; this.noHead = false;
    this.anim = 'idle'; this.animT = 0; this.prev = null; this.showNote = false; this.in.buf = {}; this.stunKind = 'note'; this.tripped = false;
  }
  // Damage is a percentage (0..200). The bar shows what is left of the 200% (so 150%+ damage = 25% bar left).
  get hp() { return Math.max(0, this.maxHP * this.hpFrac); }
  get pct() { return Math.round(this.damage); }
  get hpFrac() { return Math.max(0, 1 - this.damage / COMBAT.maxDamage); }
  get alive() { return !this.dead && !this.koing; }
  hurtbox() { const h = this.sit ? this.bh * (this.sit === 'sit' ? 0.62 : 0.5) : this.bh; return { x: this.x - this.bw / 2, y: this.y - h, w: this.bw, h }; }
  press(name) { this.in.buf[name] = 0.12; }
}

/* ------------------------------------------------------------------ game */
export class FightGame {
  /** players: [{ char, human, diff }]  events: (name, data) => void */
  constructor(players, events = () => {}, opts = {}) {
    this.emit = events; this.fx = new FX();
    this.fighters = players.map((p, i) => new Fighter(p.char, i, p));
    this.kbBroken = new Set(); this.kbWaves = []; this.scars = []; this.bwaves = []; this.rifts = []; this.balls = []; this.cars = []; this.hoop = null; this.vhoops = []; this.vballs = []; this.vcam = null; this.proj = []; this.waves = []; this.tethers = []; this.traps = []; this.cine = null; this.freeze = 0; this.timeScale = 1; this.time = 0;
    this.state = 'countdown'; this.countdown = 2.2; this.over = null; this.cam = { x: 240, y: 135, zoom: 1 }; this.overT = 0; this.endDelay = 0;
    this.pendingResult = null; this.entrance = null;
    if (opts.entrance) this.setupEntrance();
  }
  enemies(f) { return this.fighters.filter((o) => o !== f && o.alive); }
  nearestEnemy(f, maxD = Infinity) {
    let best = null, bd = maxD;
    for (const o of this.enemies(f)) { const d = Math.hypot(o.x - f.x, (o.y - o.x * 0) - f.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  /** Finisher target: nearest living opponent with <= 25% of the bar left (150%+ damage) in range. Otherwise null. */
  finisherTarget(f) {
    if (!f.def.kit.fin || f.finisherUsed || !f.alive || this.cine || this.state !== 'fight') return null;
    if (f.id === 'ase') return f.ase.finisherReady ? this.nearestEnemy(f) : null;   // Ase: unlocked by the special ball, not by damage
    if (isAya(f.id)) return this.enemies(f).find((o) => o.alive && o.damage >= 150 && o.invuln <= 1.2 && !o.held) || null;
    if (f.id === 'venom') {                                          // Venom: enemy needs at least VENOM.finisherDamage % (exactly 150 unlocks it)
      let b = null; for (const o of this.enemies(f)) if (o.damage >= VENOM.finisherDamage && o.invuln <= 1.0 && !o.held && (!b || o.damage > b.damage)) b = o;
      return b;
    }
    let best = null, bd = f.id === 'lia' || f.id === 'chloe' || f.id === 'bram' || f.id === 'eggi' || f.id === 'sally' ? Infinity : COMBAT.finisherRange;
    for (const o of this.enemies(f)) {
      if (o.hpFrac > COMBAT.finisherThreshold || o.invuln > 1.0) continue;
      const d = Math.hypot(o.x - f.x, o.y - f.y); if (d <= bd) { bd = d; best = o; }
    }
    return best;
  }
  canFinisher(f) { const t = this.finisherTarget(f); return !!t && !t.depthWalk && f.hitstun <= 0 && f.stun <= 0 && !f.act; }

  /* ---------------- main step (fixed dt) ---------------- */
  step(rawDt) {
    const dt = rawDt * this.timeScale;
    this.time += dt;
    this.fx.update(rawDt);
    if (this.state === 'entrance') {                       // fly-in: nobody moves, no cooldowns or match time run
      this.time -= dt; this.updateEntrance(rawDt);
      for (const f of this.fighters) if (!f.pose) this.animate(f, rawDt);
      this.updateCam(rawDt); return;
    }
    if (this.state === 'countdown') {
      this.countdown -= rawDt;
      for (const f of this.fighters) { this.physics(f, dt, true); this.animate(f, dt); }
      if (this.countdown <= 0) { this.state = 'fight'; this.emit('go'); }
      this.updateCam(rawDt); return;
    }
    if (this.cine) { this.updateCine(rawDt); this.updateCam(rawDt); return; }
    if (this.state === 'over') { this.overT += rawDt; for (const f of this.fighters) this.animate(f, dt); this.updateCam(rawDt); return; }
    if (this.endDelay > 0) { this.endDelay -= rawDt; if (this.endDelay <= 0) this.finishMatch(); }
    if (this.freeze > 0) { this.freeze -= rawDt; this.updateCam(rawDt); return; }
    this.updateTethers(dt);
    for (const f of this.fighters) { const m = f.shop && this.fx.mark(); this.updateFighter(f, dt); if (m && (f.shop.replaceFx || (f.vfxOn && f.act))) this.fx.dropSince(m); }
    this.updateProjectiles(dt);
    this.updateWaves(dt);
    this.updateTraps(dt);
    this.updateAse(dt);
    this.updateVenom(dt);
    this.updateLiya(dt);
    this.updateSally(dt); this.updateMischa(dt);
    this.updateBeach(dt);
    for (const f of this.fighters) this.animate(f, dt);
    this.kbStep(dt);
    this.updateCam(rawDt);
  }

  updateCam(dt) {
    const c = this.cam; let tx = 240, ty = 135, tz = 1;
    if (this.cine) { tx = this.cine.camX; ty = this.cine.camY; tz = this.cine.zoom; }
    else if (this.state === 'entrance' && this.entrance.kind === 'spotlight') {
      const E = this.entrance, T = E.t, sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, u = sm((T - 2.3) / 0.6) * (1 - sm((T - 4.3) / 0.6));
      tz = 1 + 0.55 * u; tx = 240 + (E.spot.x - 240) * u; ty = 135 + (E.spot.y - 28 - 135) * u;
    } else if (this.state === 'entrance') {
      const E = this.entrance, u = Math.max(0, Math.min(1, (E.t - 2.9) / 1.2)) * (1 - Math.max(0, Math.min(1, (E.t - 5.5) / 0.8)));
      tz = 1 + 0.3 * u; tx = 240 + (E.spot.x - 240) * u; ty = 135 + (E.spot.y - 40 - 135) * u;
    }
    if (!this.cine && this.state !== 'entrance' && this.vcam) { tx = this.vcam.x; ty = this.vcam.y; tz = this.vcam.zoom; }
    if (tz > 1) { tx = Math.max(240 / tz, Math.min(480 - 240 / tz, tx)); ty = Math.max(135 / tz, Math.min(270 - 135 / tz, ty)); }
    const k = Math.min(1, dt * 5); c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.zoom += (tz - c.zoom) * k;
  }

  /* ---------------- per fighter ---------------- */
  updateFighter(f, dt) {
    const I = f.in;
    for (const k in I.buf) { I.buf[k] -= dt; if (I.buf[k] <= 0) delete I.buf[k]; }
    f.px = f.x; f.py = f.y; f.depthWalk = 0;
    f.invuln = Math.max(0, f.invuln - dt); f.stunImmune = Math.max(0, f.stunImmune - dt); f.landT = Math.max(0, f.landT - dt);
    f.cd.sk1 = Math.max(0, f.cd.sk1 - dt); f.cd.sk2 = Math.max(0, f.cd.sk2 - dt); f.cd.atk = Math.max(0, f.cd.atk - dt); f.cd.grab = Math.max(0, f.cd.grab - dt); f.cd.wave = Math.max(0, (f.cd.wave || 0) - dt); f.cd.prison = Math.max(0, (f.cd.prison || 0) - dt); for (const c of ['brK', 'brU', 'brI', 'egK', 'egU', 'egI', 'slK', 'slU']) f.cd[c] = Math.max(0, (f.cd[c] || 0) - dt);
    f.dropT = Math.max(0, f.dropT - dt); f.coyote = Math.max(0, f.coyote - dt);
    if (f.chain) { f.chain.t -= dt; if (f.chain.t <= 0) f.chain = null; }
    if (f.comboT > 0) { f.comboT -= dt; if (f.comboT <= 0) f.comboN = 0; }

    if (f.sallyVoid) return;                                      // inside the Garganta: the rift moves this fighter
    if (f.id === 'ase') this.aseTick(f, dt);
    if (f.id === 'lia') this.liaTick(f, dt);
    if (f.id === 'venom') this.venomTick(f, dt);
    if (f.id === 'liya') this.liyaTick(f, dt);
    if (f.thrown) this.aseThrownTick(f, dt);
    if (f.koing > 0) {                                           // KO by damage: let them fall briefly, then remove
      f.koing -= dt; f.vy += PHYS.gravity * dt; f.vx *= 0.97; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.koing <= 0) this.removeFighter(f, 'damage'); return;
    }
    if (f.dead) { f.respawnT -= dt; if (f.respawnT <= 0 && f.stocks > 0 && this.state === 'fight') { f.spawn(true); this.emit('respawn', f); } return; }
    if (f.held) {                                                // grabbed: fully controlled by the grabber
      const g = f.held; if (!g.alive || !g.act || (g.act.type !== 'grab' && g.act.type !== 'ase' && g.act.type !== 'lia' && g.act.type !== 'chloe' && g.act.type !== 'bram' && g.act.type !== 'eggi' && g.act.type !== 'sally' && g.act.type !== 'mischa' && g.act.type !== 'venom' && g.act.type !== 'liya') || g.act.victim !== f) this.releaseGrab(f); else return;
    }

    if (f.hitstun > 0) f.hitstun -= dt;
    if (f.stun > 0) { f.stun -= dt; if (f.stun <= 0) { f.stunImmune = Math.max(f.stunImmune, 0.8); f.tripped = false; } }
    const locked = f.hitstun > 0 || f.stun > 0;
    if (locked && f.act) this.cancelAct(f);

    if (f.ai && f.human === false && this.state === 'fight') f.ai.update(f, this, dt);

    // ---- start actions
    if (!locked) this.handleActions(f);
    if (f.act && f.act.type === 'ase') { this.aseUpdateAct(f, dt); return; }
    if (f.act && f.act.type === 'venom') { this.venomUpdateAct(f, dt); return; }
    if (f.act && f.act.type === 'liya') { this.liyaUpdateAct(f, dt); return; }
    if (f.act && f.act.type === 'grab') { if (f.act.victim) f.invuln = Math.max(f.invuln, 0.2); this.updateGrab(f, f.act, dt); return; }
    if (f.id === 'taiga') this.neoTick(f, dt);
    if (f.act && f.act.type !== 'neo') this.updateAct(f, dt);
    if (f.act && f.act.hold) return;                                // Sally in her car
    this.kbDepth(f, dt);

    // ---- horizontal movement
    const speed = PHYS.runSpeed * f.def.runMul * f.diff.speed * (f.speedMul || 1) * this.kbSpeed(f);
    const control = !locked && (!f.act || f.act.moveOK);
    if (control) {
      const want = I.x * speed;
      if (Math.abs(I.x) > 0.15) f.dir = I.x > 0 ? 1 : -1;
      const acc = f.grounded ? PHYS.accelGround : PHYS.accelAir;
      f.vx += clamp(want - f.vx, -acc * dt, acc * dt);
    } else if (f.grounded && !(f.act && f.act.dashing) && f.hitstun <= 0) {
      f.vx -= clamp(f.vx, -PHYS.frictionGround * dt, PHYS.frictionGround * dt);
    } else if (!f.grounded) { f.vx *= 1 - PHYS.airDrag * dt; }
    if (f.hitstun > 0 && f.grounded) f.vx -= clamp(f.vx, -400 * dt, 400 * dt);   // light friction during knockback on the ground

    // ---- jumping (buffer + coyote + double jump)
    if (!locked && (!f.act || f.act.moveOK) && I.buf.jump) {
      if (f.grounded || f.coyote > 0) { f.vy = -PHYS.jumpV * f.def.jumpMul * this.kbJump(f); f.grounded = false; f.coyote = 0; f.plat = null; f.jumps = PHYS.maxJumps - 1; delete I.buf.jump; this.emit('jump', f); f.fxJump = 'jump'; this.fx.burst(f.x, f.y, '#9aa', 4, 40, 0.3, 1, 0); }
      else if (f.jumps > 0) { f.vy = -PHYS.doubleJumpV * f.def.jumpMul; f.jumps--; delete I.buf.jump; this.emit('jump', f); this.fx.ring(f.x, f.y, '#cfd', 3, 14, 0.25, 1); }
    }
    if (!locked && I.down && f.grounded && f.plat && !f.plat.solid && (!f.act)) { f.dropT = PHYS.dropThrough; f.grounded = false; f.plat = null; f.y += 2; }

    // ---- gravity
    const casting = f.act && f.act.hover;
    if (casting && !f.grounded) f.vy = Math.min(f.vy + PHYS.gravity * dt, PHYS.fallMax); else {
      f.vy += PHYS.gravity * dt;
      const cap = (I.down && !locked && f.vy > 0 && !f.grounded) ? PHYS.fastFall : PHYS.fallMax;
      if (f.hitstun <= 0) f.vy = Math.min(f.vy, cap);
    }
    this.physics(f, dt, false);
    this.blastCheck(f);
  }

  physics(f, dt, simple) {
    if (simple) { f.px = f.x; f.py = f.y; f.vy += PHYS.gravity * dt; }
    const prevY = f.y;
    f.x += f.vx * dt; f.y += f.vy * dt;
    // platform landing: from above only, swept so fast falls never tunnel through
    const wasG = f.grounded; f.grounded = false;
    if (f.vy >= 0 && f.dropT <= 0) {
      for (const p of ARENA.platforms) {
        if (f.x > p.x1 - 3 && f.x < p.x2 + 3 && prevY <= p.y + 0.5 && f.y >= p.y) {
          f.y = p.y; f.vy = 0; f.grounded = true; f.plat = p; f.jumps = PHYS.maxJumps; f.coyote = PHYS.coyote;
          if (!wasG) { if (f.kbSpeed > 0 && f.hitstun <= 0) f.kbSpeed = 0; if (!f.act && f.hitstun <= 0) f.landT = PHYS.landLag; this.emit('land', f); this.fx.burst(f.x, f.y, '#889', 3, 30, 0.25, 1, 0); }
          break;
        }
      }
    }
    if (!f.grounded && wasG) { f.coyote = PHYS.coyote; f.plat = null; }
    if (f.grounded) f.kbSpeed = 0;
  }

  blastCheck(f) {
    const b = COMBAT.blast;
    if (f.x < b.l || f.x > b.r || f.y > b.b || f.y < b.t) this.removeFighter(f, 'ringout');
  }

  /* ---------------- actions ---------------- */
  handleActions(f) {
    // onthoud of deze actie met J of K gestart is (alleen voor gekochte VFX, verandert niets aan het gevecht)
    const j = !!f.in.buf.atk, k = !!f.in.buf.kick, before = f.act;
    this.doActions(f);
    if (f.act && f.act !== before) {
      const key = k && !f.in.buf.kick ? 'k' : j && !f.in.buf.atk ? 'j' : null;
      f.vfxKey = key; f.vfxOn = key && f.act.scythe === undefined && f.shop && !f.shop.fxOff && f.shop[key + 'fx'] ? key : null;
      if (key) f.vfxSeq = (f.vfxSeq || 0) + 1;
    }
  }
  /** Met Taiga's scythe vervangt J de eigen aanval: 5 vormen op rij. true = J is afgehandeld. */
  scytheActions(f) {
    if (!(f.shop && f.shop.wpn === 'scythe')) return false;
    const a = f.act, mine = a && a.scythe !== undefined;
    if (mine && !f.in.buf.atk) return a.phase !== 2;
    if (!f.in.buf.atk) return !!mine;
    if (a && !(mine && a.phase === 2)) { delete f.in.buf.atk; return !!mine; }   // nooit de eigen J starten
    delete f.in.buf.atk;
    const n = mine ? (a.scythe + 1) % 5 : f.scyT > this.time ? f.scyN : 0, m = scytheMove(f, n);
    f.scyN = (n + 1) % 5; f.scyT = this.time + 0.9;
    f.act = { type: 'move', id: 'scy' + (n + 1), m, scythe: n, t: 0, phase: 0, hit: new Set(), moveOK: false, chainOK: true, spawned: false, next: null, dashing: false };
    f.chain = null; if (f.grounded) f.vx = f.dir * m.lunge;
    this.emit('swing', { f, id: 'punchLight' });
    return true;
  }
  doActions(f) {
    if (this.scytheActions(f)) return;
    if (isGreen(f)) { this.sakuraActions(f); return; }
    if (f.id === 'lia') { this.liaActions(f); return; }
    if (f.id === 'chloe') { this.chloeActions(f); return; }
    if (f.id === 'eggi') { this.eggiActions(f); return; }
    if (f.id === 'mischa') { this.mischaActions(f); return; }
    if (f.id === 'sally') { this.sallyActions(f); return; }
    if (f.id === 'abi') { this.abiActions(f); return; }
    if (f.id === 'vaa') { this.vaaActions(f); return; }
    if (isAya(f.id)) { this.ayaActions(f); return; }
    if (f.id === 'paula') { this.paulaActions(f); return; }
    if (f.id === 'emco' || f.id === 'lala') { this.elActions(f); return; }
    if (f.id === 'bram') { this.bramActions(f); return; }
    if (f.id === 'kael') { this.kaelActions(f); return; }
    if (f.id === 'ase') { this.aseActions(f); return; }
    if (f.id === 'venom') { this.venomActions(f); return; }
    if (f.id === 'liya') { this.liyaActions(f); return; }
    if (f.id === 'taiga') { this.neoActions(f); if (f.act) return; delete f.in.buf.atk; }
    const I = f.in, k = f.def.kit, busy = !!f.act;
    // Chain cancel: a combo move can be cancelled during recovery; Taiga's other moves late in their recovery (smooth flow between attacks)
    const act = f.act;
    const recover = act && act.type === 'move' && act.phase === 2 && (act.chainOK || (f.id === 'taiga' && act.t > act.m.t[0] + act.m.t[1] + act.m.t[2] * 0.5));
    if (busy && !recover) return;
    if (I.buf.fin && !busy) { delete I.buf.fin; if (this.canFinisher(f)) { this.startFinisher(f); return; } }
    if (I.buf.sk1 && !busy && k.s1) { delete I.buf.sk1; this.useSkill(f, k.s1, 'sk1'); if (f.act) return; }
    if (I.buf.sk2 && !busy && k.s2) { delete I.buf.sk2; this.useSkill(f, k.s2, 'sk2'); if (f.act) return; }
    if (I.buf.kick && f.id === 'taiga') { delete I.buf.kick; this.startMove(f, 'kick'); return; }
    if (I.buf.atk && f.cd.atk <= 0) {
      delete I.buf.atk;
      if (f.id === 'taiga') {
        if (!f.grounded || I.down) this.startMove(f, 'kick');
        else if (recover || f.chain) {
          const nxt = (f.act && f.act.next) || (f.chain && f.chain.next) || 'punchLight';
          this.startMove(f, nxt);
        } else this.startMove(f, 'punchLight');
      } else this.startMove(f, this.pickAtk(f));
    }
  }

  /** Hisoka: slice with the card when the enemy is close, otherwise flick it. Everyone else has one attack. */
  pickAtk(f) {
    const k = f.def.kit;
    if (f.id === 'hisoka') {
      const e = this.nearestEnemy(f, 80);
      if (e && f.grounded && Math.abs(e.x - f.x) < MOVES.cardSlash.closeRange && Math.abs(e.y - f.y) < 36) return 'cardSlash';
    }
    return k.atk;
  }

  useSkill(f, name, slot) {
    const m = MOVES[name]; if (!m) return;
    switch (name) {
      case 'deathNote': {
        if (f.cd.sk1 > 0 || !f.grounded) return;
        const t = this.nearestEnemy(f, m.range); if (!t) { this.fx.text('NO TARGET', f.x, f.y - 44, { color: '#aaa', size: 6 }); return; }
        f.cd.sk1 = m.cd; f.vx = 0; f.dir = t.x >= f.x ? 1 : -1;
        f.act = { type: 'cast', kind: 'deathNote', t: 0, target: t, hover: false, applied: false, moveOK: false, len: m.cast };
        f.showNote = true; this.emit('noteOpen', f); break;
      }
      case 'apple': {
        if (f.cd.sk2 > 0 || !f.grounded) return;
        f.cd.sk2 = m.cd; f.vx = 0;
        f.act = { type: 'cast', kind: 'apple', t: 0, applied: false, moveOK: false, len: m.cast }; break;
      }
      case 'demonRush': {
        if (f.cd.sk1 > 0) return;
        f.cd.sk1 = m.cd; this.startMove(f, name); break;
      }
      case 'teleportStrike': {
        if (f.cd.sk1 > 0) return;
        const t = this.nearestEnemy(f, m.range); const dest = t && this.teleportDest(f, t);
        if (!dest) { this.fx.text('NO TARGET', f.x, f.y - 44, { color: '#7fb6ff', size: 6 }); return; }
        f.cd.sk1 = m.cd; this.startMove(f, name);
        f.act.dest = dest; f.act.from = { x: f.x, y: f.y };          // destination is locked now and shown to everybody
        this.fx.ring(dest.x, dest.y - 2, '#6fb0ff', 4, 26, 0.5, 2);
        this.emit('tpWarn', { f, dest }); break;
      }
      case 'bungeeGum': {
        if (f.cd.sk1 > 0) return;
        const rec = this.gumAnchor(f);
        if (rec) {                                                    // off the stage: Bungee Gum is a recovery
          f.cd.sk1 = m.recoverCd; f.dir = rec.x >= f.x ? 1 : -1; f.vx = 0;
          f.act = { type: 'recover', t: 0, ax: rec.x, ay: rec.y, p: rec.p, len: 0.55, moveOK: false, hover: true };
          this.fx.ring(f.x, f.y - 24, '#ff7ac8', 3, 22, 0.3, 2); this.emit('gumRecover', f); break;
        }
        const t = this.nearestEnemy(f, m.range);
        if (!t) { this.fx.text('NO TARGET', f.x, f.y - 50, { color: '#ff7ac8', size: 6 }); return; }
        f.cd.sk1 = m.cd; f.dir = t.x >= f.x ? 1 : -1; this.startMove(f, name); break;
      }
      case 'textureSurprise': {
        if (f.cd.sk2 > 0 || !f.grounded) return;
        f.cd.sk2 = m.cd; f.vx = 0;
        f.act = { type: 'cast', kind: 'texture', t: 0, applied: false, moveOK: false, len: m.cast }; break;
      }
    }
  }

  startMove(f, id) {
    const m = MOVES[id]; if (!m) return;
    f.act = { type: 'move', id, m, t: 0, phase: 0, hit: new Set(), moveOK: false, chainOK: false, spawned: false,
      next: id === 'punchLight' ? 'punchHeavy' : id === 'punchHeavy' ? 'comboFinish' : null, dashing: false };
    f.chain = null;
    if (m.lunge && f.grounded && !m.slide) f.vx = f.dir * m.lunge;
    const isAtk = id === f.def.kit.atk || id === 'cardSlash';
    if (f.id !== 'taiga') f.cd.atk = isAtk ? (m.cd || 0) : f.cd.atk;
    if (id === 'comboFinish' || id === 'punchHeavy') f.act.chainOK = true;
    if (id === 'punchLight') f.act.chainOK = true;
    this.emit('swing', { f, id });
  }

  cancelAct(f) { if (f.act && f.act.type === 'liya') this.liyaCancel(f); if (f.act && f.act.type === 'venom') { this.venomCancel(f); return; } if (f.act && f.act.type === 'chloe' && f.act.victim) { f.act.victim.chRot = 0; this.releaseGrab(f.act.victim); } if (f.act && f.act.type === 'lia' && f.act.victim) this.releaseGrab(f.act.victim); if (f.act && f.act.type === 'cast') f.showNote = false; if (f.act && f.act.type === 'grab' && f.act.victim) this.releaseGrab(f.act.victim); f.spin = 0; f.act = null; f.alpha = 1; }

  /** Where Kage will appear: behind the target if there is floor there, otherwise in front of it. null = no valid floor. */
  teleportDest(f, t) {
    const floorAt = (x, y0) => { let best = null; for (const p of ARENA.platforms) if (x > p.x1 + 3 && x < p.x2 - 3 && p.y >= y0 - 8 && p.y - y0 < 90 && (!best || p.y < best.y)) best = p; return best; };
    const behind = -(t.dir || 1);
    for (const side of [behind, -behind]) {
      const nx = t.x + side * 26, p = floorAt(nx, t.y);
      if (p) return { x: nx, y: p.y, p, dir: t.x >= nx ? 1 : -1 };
    }
    const p = floorAt(t.x, t.y); if (!p) return null;
    const nx = clamp(t.x - (f.x < t.x ? 1 : -1) * 26, p.x1 + 8, p.x2 - 8);
    return { x: nx, y: p.y, p, dir: t.x >= nx ? 1 : -1 };
  }

  /** Bungee Gum recovery anchor: nearest platform ledge, only when Hisoka is really off the stage. */
  gumAnchor(f) {
    if (f.grounded) return null;
    const under = ARENA.platforms.some((p) => f.x > p.x1 - 4 && f.x < p.x2 + 4 && p.y >= f.y - 2 && p.y - f.y < 70);
    if (under) return null;
    let best = null, bd = 270;
    for (const p of ARENA.platforms) {
      if (p.y > f.y + 30) continue;
      for (const ex of [p.x1 + 6, p.x2 - 6]) { const d = Math.hypot(ex - f.x, p.y - f.y); if (d < bd) { bd = d; best = { x: ex, y: p.y, p }; } }
    }
    return best;
  }

  updateAct(f, dt) {
    if (f.act.type === 'eggi') { this.eggiAct(f, f.act, dt); return; }
    if (f.act.type === 'sally') { this.sallyAct(f, f.act, dt); return; }
    if (f.act.type === 'mischa') { this.mischaAct(f, f.act, dt); return; }
    if (f.act.type === 'bram') { this.bramAct(f, f.act, dt); return; }
    if (f.act.type === 'chloe') { this.chloeAct(f, f.act, dt); return; }
    if (f.act.type === 'lia' && f.act.green) { this.sakuraAct(f, f.act, dt); return; }
    if (f.act.type === 'lia') { this.liaSlamAct(f, f.act, dt); return; }
    const a = f.act; a.t += dt;
    if (a.type === 'recover') { this.updateRecover(f, a, dt); return; }
    if (a.type === 'cast') {
      if (a.kind === 'deathNote') {
        if (a.t > 0.3 && a.t - dt <= 0.3 + 1e-6) this.emit('noteWrite', f);
        if (a.t > 0.3 && Math.floor(a.t * 6) !== Math.floor((a.t - dt) * 6)) { this.emit('scribble', f); this.fx.parts.push({ x: f.x + f.dir * 10, y: f.y - 14, vx: rnd(-10, 10), vy: -20, life: 0.4, max: 0.4, color: '#111', size: 1, grav: 0 }); }
        if (!a.applied && a.t >= 1.0) {
          a.applied = true; const t = a.target, m = MOVES.deathNote;
          if (t && t.alive && Math.hypot(t.x - f.x, t.y - f.y) < m.range * 1.5) {
            t.damage += m.dmg * (f.diff.dmg || 1);
            this.fx.ring(t.x, t.y - 18, '#e0102a', 6, 46, 0.6, 2); this.fx.burst(t.x, t.y - 18, '#ff2a3d', 18, 90, 0.7, 2, -30);
            if (t.stun <= 0 && t.stunImmune <= 0) { t.stun = m.stun; t.stunKind = 'note'; t.stunImmune = m.stunImmune + m.stun; t.vx = 0; this.fx.text('STUN', t.x, t.y - 46, { color: '#ff2a3d', size: 8 }); t.act = null; this.emit('stunned', t); }
            else this.fx.text('RESIST', t.x, t.y - 46, { color: '#aaa', size: 6 });
            this.emit('noteHit', t); this.checkKO(t, f);
          }
        }
        if (a.t >= a.len) { f.showNote = false; f.act = null; }
      } else if (a.kind === 'apple') {
        if (!a.applied && a.t >= 0.8) {
          a.applied = true; const before = f.damage; f.damage = Math.max(0, f.damage - MOVES.apple.heal);
          this.fx.ring(f.x, f.y - 18, '#6fe08a', 4, 34, 0.6, 2); this.fx.burst(f.x, f.y - 20, '#7dffa0', 16, 60, 0.9, 2, -60);
          this.fx.text('+' + Math.round(before - f.damage), f.x, f.y - 46, { color: '#7dffa0', size: 9 }); this.emit('heal', f);
        }
        if (a.t >= a.len) f.act = null;
      } else if (a.kind === 'texture') {
        if (a.t < 0.32 && Math.random() < 0.7) this.fx.burst(f.x + f.dir * 12, f.y - 10 + rnd(-3, 3), '#ff7ac8', 1, 30, 0.4, 2, -30);
        if (!a.applied && a.t >= 0.32) { a.applied = true; this.placeTrap(f); }
        if (a.t >= a.len) f.act = null;
      }
      return;
    }
    // ---- move
    const m = a.m, [s, c, r] = m.t; const prevPhase = a.phase;
    if (f.id === 'kael') this.kaelStrikes(f, a, a.t - dt);
    a.phase = a.t < s ? 0 : a.t < s + c ? 1 : a.t < s + c + r ? 2 : 3;
    if (a.id === 'teleportStrike') this.updateTeleportAct(f, a, prevPhase, dt);
    if (a.phase === 1 && prevPhase === 0) {
      if (f.id === 'mischa') this.mischaStrikeFx(f, a);
      if (f.id === 'lia') this.liaStrikeFx(f, a);
      if (a.id === 'demonRush') { a.dashing = true; this.emit('rush', f); }
      if (a.id === 'bungeeGum') this.spawnGum(f);
      if (m.proj) this.spawnProjectile(f, m);
      if (a.id === 'kick' && !f.grounded) { f.vx = f.dir * 135; f.vy = Math.max(f.vy, 70); }     // flying kick dives forward
    }
    if (a.id === 'demonRush') {
      if (a.phase === 0) { f.vx = 0; if (Math.random() < 0.6) this.fx.burst(f.x, f.y - 14, '#ff2a3d', 1, 50, 0.4, 2, -60); }
      if (a.phase === 1) { f.vx = f.dir * m.dash; if (Math.random() < 0.9) this.fx.burst(f.x - f.dir * 10, f.y - 14, '#ff4a4a', 1, 40, 0.3, 2, 0); }
      if (a.phase >= 2) { a.dashing = false; f.vx *= 0.8; }
    }
    if (m.slide && f.grounded) this.slideStep(f, a, prevPhase);
    if (m.dive) this.vaaDive(f, a, prevPhase);
    if (m.drive) {                                                  // charge attack (Surf Rush, Feather Dash): keeps moving while active
      if (a.phase === 1) { let v = f.dir * m.drive; const p = f.plat; if (p && ((v > 0 && f.x + v * STEP * 2 > p.x2 - 1) || (v < 0 && f.x + v * STEP * 2 < p.x1 + 1))) v = 0; f.vx = v; }
      else if (a.phase === 2 && prevPhase === 1) f.vx *= 0.25;
    }
    if (a.phase === 1 && m.hit) this.meleeHit(f, a);
    if (a.phase === 2 && prevPhase !== 2) { f.alpha = 1; a.dashing = false; }
    if (a.phase === 3) { f.alpha = 1; if (a.chainOK && a.next) f.chain = { next: a.next, t: m.chainWindow || 0.4 }; f.act = null; }
  }

  /** Forward slide during the strike of a slide-move: real step-in, never off the ledge, never through the enemy. */
  slideStep(f, a, prevPhase) {
    const m = a.m;
    if (a.phase === 0) { a.dashing = false; return; }
    if (a.phase === 1) {
      a.dashing = true;
      let v = f.dir * m.lunge * 3.1;
      const e = this.nearestEnemy(f, 60);
      if (e) { const gap = (e.x - f.x) * f.dir; if (gap > -6 && gap < 15) v = 0; }
      const p = f.plat;
      if (p && ((v > 0 && f.x + v * STEP * 2 > p.x2 - 1) || (v < 0 && f.x + v * STEP * 2 < p.x1 + 1))) v = 0;
      f.vx = v;
      if (prevPhase !== 1) { this.fx.burst(f.x - f.dir * 4, f.y - 1, '#aab', 5, 50, 0.3, 1, 0); }
      if (Math.random() < 0.7) this.fx.parts.push({ x: f.x - f.dir * 6, y: f.y - rnd(1, 3), vx: -f.dir * rnd(10, 40), vy: -rnd(5, 25), life: 0.25, max: 0.25, color: '#9a93b0', size: 1, grav: 0 });
    } else a.dashing = false;
  }

  updateTeleportAct(f, a, prevPhase, dt) {
    const m = a.m, s = m.t[0], dest = a.dest, fx = this.fx;
    if (!dest) return;
    if (a.phase === 0) {                                   // telegraph: Kage dissolves, the destination glows
      const u = Math.min(1, a.t / s);
      f.alpha = Math.max(0.14, 1 - u * 0.9) * (0.8 + 0.2 * Math.sin(a.t * 46));
      f.vx = 0;
      if (Math.random() < 0.55) fx.burst(f.x + rnd(-5, 5), f.y - rnd(4, 32), '#5fa6ff', 1, 30, 0.5, 2, -40);
      if (Math.random() < 0.35 + u * 0.5) fx.burst(dest.x + rnd(-9, 9), dest.y - rnd(0, 34), '#9fd0ff', 1, 24, 0.5, 2, -70);
    }
    if (a.phase === 1 && prevPhase === 0) this.doTeleport(f, a);
  }

  doTeleport(f, a) {
    const dest = a.dest, fx = this.fx;
    const x0 = f.x, y0 = f.y - 16;
    fx.streak(x0, y0, dest.x, dest.y - 16, '#7fb6ff', 0.3, 4); fx.streak(x0, y0 + 3, dest.x, dest.y - 13, '#cfe6ff', 0.2, 1.5);
    for (let i = 0; i < 6; i++) { const u = i / 6; fx.ghost('kage', 'tpstrike', 0, x0 + (dest.x - x0) * u, f.y + (dest.y - f.y) * u, dest.dir, '#2a5fff', 0.32 - u * 0.16, 0.5 - u * 0.25); }
    fx.burst(x0, y0, '#4f8dff', 14, 90, 0.5, 2, -20);
    f.x = dest.x; f.y = dest.y; f.px = f.x; f.py = f.y; f.vx = 0; f.vy = 0; f.grounded = true; f.plat = dest.p; f.jumps = PHYS.maxJumps; f.dir = dest.dir; f.alpha = 1;
    fx.burst(f.x, f.y - 16, '#4f8dff', 18, 110, 0.5, 2, -20); fx.ring(f.x, f.y - 16, '#9fd0ff', 3, 38, 0.35, 2); fx.shake = Math.max(fx.shake, 2);
    a.hit = new Set(); this.emit('teleport', f);
  }

  updateRecover(f, a, dt) {
    const dx = a.ax - f.x, dy = a.ay - f.y, dist = Math.hypot(dx, dy), fx = this.fx;
    if (dist < 10 || a.t > a.len) {
      f.x = a.ax; f.y = a.p ? a.p.y : a.ay; f.px = f.x; f.py = f.y; f.vx = 0; f.vy = 0; f.grounded = true; f.plat = a.p; f.jumps = PHYS.maxJumps; f.act = null;
      fx.burst(f.x, f.y - 6, '#ff7ac8', 10, 70, 0.4, 2, -10); fx.ring(f.x, f.y - 4, '#ff7ac8', 3, 22, 0.3, 2); this.emit('gumSnap', f); return;
    }
    const sp = MOVES.bungeeGum.pullSpeed * 0.95; f.vx = dx / dist * sp; f.vy = dy / dist * sp;
    if (Math.random() < 0.6) fx.burst(f.x, f.y - 18, '#ff9ad8', 1, 30, 0.3, 2, 0);
  }

  /* ---------------- Hisoka: Bungee Gum + Texture Surprise ---------------- */
  spawnGum(f) {
    const m = MOVES.bungeeGum, t = this.nearestEnemy(f, m.range * 1.25);
    const hx = f.x + f.dir * 15, hy = f.y - 26;
    let vx = f.dir, vy = 0;
    if (t) { const dx = t.x - hx, dy = t.y - 20 - hy, d = Math.hypot(dx, dy) || 1; vx = dx / d; vy = dy / d; }
    this.proj.push({ kind: 'gum', owner: f, x: hx, y: hy, vx: vx * m.speed, vy: vy * m.speed, life: (m.range * 1.25) / m.speed, w: 12, h: 12, dmg: m.dmg * f.diff.dmg, dir: f.dir, hit: false, spin: 0, travelled: 0 });
    this.emit('gumShot', f);
  }
  gumHit(att, v, hx, hy) {
    const m = MOVES.bungeeGum, fx = this.fx; v.damage += m.dmg * (att.diff.dmg || 1);
    v.act = null; v.alpha = 1; v.showNote = false; v.chain = null; v.grounded = false; v.plat = null; v.vx = 0; v.vy = 0; v.kbSpeed = 0;
    v.comboN = v.comboT > 0 ? v.comboN + 1 : 1; v.comboT = COMBAT.comboWindow;
    v.hitstun = 0.5; v.invuln = 0.05; v.dir = v.x >= att.x ? -1 : 1;
    this.tethers.push({ owner: att, victim: v, t: 0, life: 0.55 });
    this.freeze = Math.max(this.freeze, 0.05); fx.shake = Math.max(fx.shake, 3);
    fx.burst(hx, hy, '#ff7ac8', 12, 100, 0.5, 2, 0); fx.ring(hx, hy, '#ff9ad8', 3, 22, 0.3, 2); fx.text('GUM', hx, hy - 12, { color: '#ff7ac8', size: 7, vy: -30, life: 0.6 });
    this.emit('gumHit', { att, v }); this.checkKO(v, att);
  }
  updateTethers(dt) {
    for (const T of this.tethers) {
      T.t += dt; const o = T.owner, v = T.victim;
      if (!v.alive || !o.alive || v.dead) { T.done = true; continue; }
      const tx = o.x + o.dir * 24, ty = o.y;
      const dx = tx - v.x, dy = ty - v.y, dist = Math.hypot(dx, dy);
      if (dist < 9 || T.t > T.life || v.hitstun <= 0 && T.t > 0.1) {
        T.done = true; v.vx = o.dir * 25; v.vy = Math.min(v.vy * 0.2, -40); v.hitstun = Math.max(v.hitstun, 0.34);       // free follow-up window
        this.fx.burst(v.x, v.y - 18, '#ff7ac8', 8, 70, 0.3, 2, 0); this.emit('gumSnap', o); continue;
      }
      const sp = MOVES.bungeeGum.pullSpeed; v.vx = dx / dist * sp; v.vy = dy / dist * sp; v.hitstun = Math.max(v.hitstun, 0.15); v.grounded = false; v.dir = v.x < o.x ? 1 : -1;
    }
    this.tethers = this.tethers.filter((T) => !T.done);
  }
  placeTrap(f) {
    const m = MOVES.textureSurprise;
    this.traps = this.traps.filter((t) => t.owner !== f);
    const p = f.plat, x = clamp(f.x + f.dir * 18, p ? p.x1 + 8 : 10, p ? p.x2 - 8 : 470);
    this.traps.push({ owner: f, x, y: f.y, plat: p, age: 0, life: m.life });
    this.fx.burst(x, f.y - 2, '#ff7ac8', 10, 60, 0.5, 2, -30); this.fx.ring(x, f.y - 2, '#ff9ad8', 3, 20, 0.35, 1); this.emit('trapSet', f);
  }
  updateTraps(dt) {
    const m = MOVES.textureSurprise;
    for (const T of this.traps) {
      T.age += dt; T.life -= dt; if (T.age < m.arm) continue;
      for (const v of this.fighters) {
        if (v === T.owner || !v.alive || v.held || v.invuln > 0 || v.stun > 0 || v.stunImmune > 0) continue;
        if (Math.abs(v.x - T.x) < 12 && v.y >= T.y - 14 && v.y <= T.y + 5) {
          T.life = 0; v.damage += m.dmg * (T.owner.diff.dmg || 1); v.stun = m.stun; v.stunKind = 'gum'; v.stunImmune = m.stunImmune + m.stun; v.vx = 0; v.vy = Math.min(v.vy, 0); v.act = null; v.showNote = false;
          this.fx.burst(T.x, T.y - 8, '#ff7ac8', 22, 110, 0.7, 2, 40); this.fx.ring(T.x, T.y - 8, '#ff9ad8', 4, 34, 0.45, 2); this.fx.text('STUCK!', v.x, v.y - 46, { color: '#ff7ac8', size: 8 });
          this.freeze = Math.max(this.freeze, 0.06); this.emit('trapTrigger', { f: v, T }); this.checkKO(v, T.owner); break;
        }
      }
    }
    this.traps = this.traps.filter((T) => T.life > 0);
  }

  spawnProjectile(f, m) {
    const p = m.proj, card = p.kind === 'card';
    const vy = card && !f.grounded ? p.speed * 0.42 : 0;
    this.proj.push({ kind: p.kind || 'knife', owner: f, x: f.x + f.dir * 14, y: f.y - (card ? 27 : 22), vx: f.dir * p.speed, vy, life: p.life, w: p.w, h: p.h, dmg: m.dmg * f.diff.dmg, kb: m.kb, ang: m.ang, dir: f.dir, hit: false, spin: 0 });
  }

  updateProjectiles(dt) {
    for (const p of this.proj) {
      p.x += p.vx * dt; p.y += (p.vy || 0) * dt; p.life -= dt; p.spin += dt * 30;
      if (p.kind === 'gum') {
        p.travelled += Math.hypot(p.vx, p.vy) * dt;
        if (!p.owner.alive) { p.life = 0; continue; }
        const box = { x: p.x - 7, y: p.y - 7, w: 14, h: 14 };
        for (const v of this.fighters) {
          if (v === p.owner || !v.alive || v.invuln > 0 || p.hit) continue;
          if (overlap(box, v.hurtbox())) { p.hit = true; this.gumHit(p.owner, v, p.x, p.y); }
        }
        if (p.life <= 0 && !p.hit) { p.owner.cd.sk1 = Math.min(p.owner.cd.sk1, 2.4); this.fx.burst(p.x, p.y, '#ff7ac8', 6, 50, 0.3, 2, 0); }
        continue;
      }
      const box = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
      for (const v of this.fighters) {
        if (v === p.owner || !v.alive || v.invuln > 0 || p.hit) continue;
        if (overlap(box, v.hurtbox())) { p.hit = true; this.applyHit(p.owner, v, { dmg: p.dmg, kb: p.kb, ang: p.ang, dir: p.dir, sfx: 'knifeHit', fxp: p.kind === 'bullet' ? 1 : 0 }, p.x, p.y); }
      }
      if (p.x < -40 || p.x > 520 || p.y > 330 || p.y < -80) p.life = 0;
    }
    this.proj = this.proj.filter((p) => p.life > 0 && !p.hit);
  }

  meleeHit(f, a) {
    const m = a.m, h = m.hit;
    const box = { x: f.dir > 0 ? f.x + h.x : f.x - h.x - h.w, y: f.y + h.y, w: h.w, h: h.h };
    a.box = box;
    for (const v of this.fighters) {
      if (v === f || !v.alive || a.hit.has(v) || v.invuln > 0 || !kbLane(f, v)) continue;     // one hit per swing per opponent
      if (overlap(box, v.hurtbox())) {
        a.hit.add(v);
        const before = v.damage;
        if (a.scythe !== undefined) { this.applyHit(f, v, { dmg: m.dmg * (f.diff.dmg || 1), kb: m.kb, ang: m.ang, dir: f.dir, sfx: m.sfx, id: a.id, fxp: m.fxp }, v.x, v.y - v.bh / 2);
          if (v.damage > before) (f.scyHits || (f.scyHits = [])).push({ x: v.x, y: v.grounded || v.y - f.y < 8 ? Math.min(v.y, f.y) : v.y, bh: v.bh, dir: f.dir, n: a.scythe });
          continue; }
        const dmg = Math.min(m.dmg, a.id === 'comboFinish' ? 20 : m.dmg) * (f.diff.dmg || 1);
        this.applyHit(f, v, { dmg, kb: m.kb, ang: m.ang, dir: f.dir, sfx: m.sfx, id: a.id, fxp: m.fxp }, clamp(f.x + f.dir * (h.x + h.w / 2), v.x - 8, v.x + 8), box.y + box.h / 2);
        // Trip (beensveeg): in de simulatie, dus ook mét gekochte VFX en online gelijk
        if (f.id === 'taiga' && a.id.startsWith('nt') && v.damage > before && !f.vfxOn && !(f.shop && f.shop.replaceFx)) this.neoHitFx(f, a, v);
        if (m.trip && v.damage > before && v.alive && !(v.liya && v.liya.armor)) {
          v.stun = 0.75; v.stunKind = 'slam'; v.tripped = true; v.hitstun = 0; v.vx = f.dir * 35; v.vy = -40;
        }
        if (f.id === 'abi' && v.damage > before && !f.vfxOn && !(f.shop && f.shop.replaceFx)) this.abiHitFx(f, m, v, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), box.y + box.h / 2);
        if (f.id === 'vaa' && v.damage > before) this.vaaHitFx(f, m, v, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), m.anim === 'v_beam' ? box.y + box.h / 2 : clamp(box.y + box.h / 2, v.y - 34, v.y - 6), !!(f.vfxOn || (f.shop && f.shop.replaceFx)));
        if (isAya(f.id) && v.damage > before) this.ayaHit(f, m, v, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), box.y + box.h / 2, !f.vfxOn && !(f.shop && f.shop.replaceFx));
        if (f.id === 'paula' && v.damage > before && !f.vfxOn && !(f.shop && f.shop.replaceFx)) this.paulaHitFx(f, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), box.y + box.h / 2);
        if ((f.id === 'emco' || f.id === 'lala') && v.damage > before && !f.vfxOn && !(f.shop && f.shop.replaceFx)) this.elHitFx(f, m, v, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), box.y + box.h / 2);
        if (f.id === 'mischa' && v.damage > before) this.mischaHitFx(f, m, v, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), box.y + box.h / 2);
        if (f.id === 'lia') this.liaHitFx(f, a, v.x, box.y + box.h / 2);
        if (isGreen(f)) { if (m.anim.startsWith('sak')) { v.hitstun = Math.min(v.hitstun, 0.1); v.vx *= 0.15; }   // wel raak, maar meteen weer vrij om terug te slaan
          this.emit('sfx', 'sakHit'); this.fx.burst(v.x, box.y + box.h / 2, '#ff8fbd', 12, 150, 0.4, 2, 120); }
        if (m.anim.startsWith('chw')) { const hy = box.y + box.h / 2; this.fx.burst(v.x, hy, '#35d0e0', 16, 190, 0.45, 3, 380); this.fx.burst(v.x, hy, '#eaffff', 9, 130, 0.35, 2, 260); this.fx.ring(v.x, hy, '#7fe8f0', 3, 24, 0.25, 2); }
        if (f.id === 'eggi') { const hy = box.y + box.h / 2, last = m.anim === 'egAxe' || m.anim === 'egDash' || m.anim === 'egAscent'; this.fx.burst(v.x, hy, '#ffc4d6', last ? 22 : 8, last ? 210 : 130, 0.35, 2, 160); this.fx.ring(v.x, hy, '#ffffff', 2, last ? 30 : 14, 0.2, 1); if (last) { this.fx.shake = 7; this.freeze = Math.max(this.freeze, 0.12); } }
        if (f.id === 'sally') { const hy = box.y + box.h / 2, last = m.anim === 'sl7'; this.fx.sally.push({ k: 'hit', x: clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 7, v.x + 7), y: hy, t: 0, life: last ? 0.32 : 0.22, dir: f.dir, size: last ? 0.46 : 0.27 }); this.fx.burst(v.x, hy, '#38e6ea', last ? 20 : 7, last ? 220 : 130, 0.35, 2, 160); if (last) { this.fx.shake = 8; this.freeze = Math.max(this.freeze, 0.13); } this.emit('sfx', 'slHit'); }
        if (f.id === 'bram' && f.costume) this.beachHit(f, m, v, clamp(f.x + f.dir * (h.x + h.w * 0.8), v.x - 8, v.x + 8), box.y + box.h / 2);
        else if (f.id === 'bram') { const hy = box.y + box.h / 2, last = m.anim === 'bmRise' || m.anim === 'bmSurf'; this.fx.burst(v.x, hy, '#4fe0e8', last ? 22 : 8, last ? 210 : 130, 0.35, 2, 260); this.fx.ring(v.x, hy, '#b8fbff', 2, last ? 30 : 14, 0.2, 1); if (last) { this.fx.shake = 7; this.fx.doFlash('#fff', 0.22, 8); this.freeze = Math.max(this.freeze, 0.12); } }
        if (f.id === 'chloe') { this.emit('sfx', 'chlHit'); this.fx.burst(v.x, box.y + box.h / 2, f.costume ? '#7ff0f0' : '#ff4055', m.lift ? 20 : 9, 170, 0.35, 2, 100); if (m.lift) { this.fx.shake = 5; this.fx.doFlash('#fff', 0.25, 8); } }
      }
    }
  }

  /* ---------------- damage + dynamic knockback ---------------- */
  /** Knockback multiplier from the victim's damage% BEFORE the hit:
   *  below 160%  -> small knockback (gently rising);   160%..200% -> strong knockback (rising to the max). */
  tierFor(pct) {
    const C = COMBAT;
    if (pct < C.strongAt) { const u = clamp(pct / C.strongAt, 0, 1); return { mult: C.weakMult[0] + (C.weakMult[1] - C.weakMult[0]) * u, name: 'small', strong: false }; }
    const u = clamp((pct - C.strongAt) / (C.maxDamage - C.strongAt), 0, 1);
    return { mult: C.strongMult[0] + (C.strongMult[1] - C.strongMult[0]) * u, name: 'strong', strong: true };
  }
  knockbackFor(dmgPoints, victim, move, pctBefore) {
    const tier = this.tierFor(pctBefore);
    return { speed: (move.kb + dmgPoints * COMBAT.kbPerDamage) * tier.mult, tier };
  }
  applyHit(att, v, move, hx, hy) {
    const m = att && att.shop && (att.shop.replaceFx || att.vfxOn) && this.fx.mark();
    this.resolveHit(att, v, move, hx, hy);
    if (m) this.fx.dropSince(m);
  }
  resolveHit(att, v, move, hx, hy) {
    if (att && !kbLane(att, v)) return;                        // andere rij of aan het ontwijken (W/S)
    // Liya: +4% outgoing damage per successful bite (stacks); victims of her bites take +20% per bite (stacks)
    let mul = 1; if (att && att.id === 'liya' && att.liya.dmgStack) mul += att.liya.dmgStack * 0.04; if (v.biteStacks) mul += v.biteStacks * 0.2;
    if (mul !== 1) move = { ...move, dmg: move.dmg * mul };
    if (v.liya && v.liya.armor) {                       // transformation / combo armour: damage goes through, but no knockback, stun or cancel
      v.damage = Math.min(COMBAT.maxDamage, v.damage + move.dmg); v.hitstun = 0; v.stun = 0; v.invuln = Math.max(v.invuln, 0.12);
      this.fx.text(String(Math.round(move.dmg)), hx, hy - 10, { color: '#ffd24a', size: 7, vy: -34, life: 0.6 }); this.fx.spark(hx, hy, att.dir, '#fff', 4); this.checkKO(v, att); return;
    }
    const pctBefore = (v.damage / COMBAT.maxDamage) * 200;               // damage% (0..200) before this hit
    v.damage = Math.min(COMBAT.maxDamage, v.damage + move.dmg);
    const { speed, tier } = this.knockbackFor(move.dmg, v, move, pctBefore);
    const rad = (move.ang * Math.PI) / 180, dir = move.dir || att.dir;
    v.vx = Math.cos(rad) * speed * dir; v.vy = -Math.sin(rad) * speed;
    const lift = move.lift ?? 90;
    if (v.grounded && v.vy > -lift) v.vy = -lift;
    if (v.act && v.act.type === 'grab' && v.act.victim) this.releaseGrab(v.act.victim);
    v.spin = 0;
    v.grounded = false; v.plat = null; v.kbSpeed = speed;
    if (v.tripped) { v.stun = 0; v.tripped = false; }                 // een volgende treffer slaat de liggende tegenstander weer weg
    v.comboN = v.comboT > 0 ? v.comboN + 1 : 1; v.comboT = COMBAT.comboWindow;
    const scale = Math.max(COMBAT.comboMinStun, 1 - COMBAT.comboDecay * (v.comboN - 1));       // never locked forever
    v.hitstun = clamp((COMBAT.hitstunBase + speed * COMBAT.hitstunPerKb) * scale, 0.08, COMBAT.hitstunMax);
    v.invuln = COMBAT.hitInvuln; v.act = null; v.alpha = 1; v.showNote = false; v.dir = -dir; v.chain = null;
    this.freeze = Math.max(this.freeze, (COMBAT.hitstopMs / 1000) * (speed > 300 ? 1.4 : 1));
    this.fx.shake = Math.max(this.fx.shake, clamp(speed / 120, 1, 7));
    const col = att.def.color;
    const own = !!(att && ((att.act && att.act.scythe !== undefined) || att.vfxOn || att.id === 'abi' || att.id === 'taiga' || att.id === 'mischa' || att.id === 'vaa' || att.id === 'paula' || att.id === 'emco' || att.id === 'lala' || isAya(att.id)));                 // gekochte VFX: standaard trefeffect weglaten
    if (!own) { this.fx.spark(hx, hy, dir, '#fff', 6); this.fx.burst(hx, hy, col, 8, 110, 0.4, 2); }
    if (!own) this.fx.ring(hx, hy, '#fff', 2, 16 + Math.min(speed, 700) / 40, 0.22, 1);
    this.fx.text(String(Math.round(move.dmg)), hx, hy - 10, { color: '#ffd24a', size: 7, vy: -34, life: 0.6 });
    if (move.fxp) { if (!own) this.fx.impact(hx, hy, dir, move.fxp, col); this.fx.shake = Math.max(this.fx.shake, 2 + move.fxp * 1.2); this.freeze = Math.max(this.freeze, 0.018 * move.fxp + 0.04); }
    if (tier.strong) { this.fx.shake = Math.max(this.fx.shake, 9); this.fx.ring(hx, hy, '#ff3a3a', 4, 60, 0.4, 3); this.fx.text('SMASH!', v.x, v.y - 46, { color: '#ff3a3a', size: 9, vy: -26, life: 0.7 }); this.freeze = Math.max(this.freeze, 0.09); }
    this.emit('hit', { att, v, move, speed, tier: tier.name });
    this.checkKO(v, att);
  }
  checkKO(v, att) {
    if (v.alive && v.damage >= COMBAT.koDamage && !v.koing) {
      v.damage = COMBAT.koDamage; v.koing = 0.7; v.act = null; v.vx = clamp(v.vx, -180, 180); v.vy = Math.min(v.vy, -140);
      this.fx.burst(v.x, v.y - 18, '#fff', 20, 160, 0.6, 2); this.emit('ko', v);
    }
  }

  removeFighter(f, how) {
    if (f.dead) return; if (f.act && f.act.type === 'grab' && f.act.victim) this.releaseGrab(f.act.victim); f.held = null; f.spin = 0; f.dead = true; f.koing = 0; f.stocks--; f.act = null; f.respawnT = COMBAT.respawnTime; f.alpha = 1;
    const cx = clamp(f.x, 10, 470), cy = clamp(f.y, 10, 260);
    this.fx.burst(cx, cy, '#fff', 24, 220, 0.8, 2, 0); this.fx.ring(cx, cy, '#ff4a4a', 6, 80, 0.5, 3); this.fx.shake = 8; this.fx.doFlash('#fff', 0.35, 4);
    this.emit('koBlast', { f, how });
    if (f.stocks <= 0) this.endMatch(this.enemies(f)[0] || this.fighters.find((o) => o !== f), f, 'ko');
  }

  endMatch(winner, loser, how) {
    if (this.endDelay > 0 || this.state === 'over') return;
    this.pendingResult = { winner, loser, how }; this.endDelay = how === 'finisher' ? 0.01 : 1.3; this.timeScale = how === 'finisher' ? 1 : 0.45;
  }
  finishMatch() {
    this.timeScale = 1; this.state = 'over'; this.over = this.pendingResult; this.overT = 0; this.cine = null;
    this.fx.tint.to = 0; this.emit('over', this.over);
  }

  /* ---------------- animation ---------------- */
  animate(f, dt) {
    let a = 'idle';
    if (f.pose) a = f.pose.anim;
    else if (f.dead) a = 'ko';
    else if (f.koing > 0) a = 'ko';
    else if (this.state === 'over' && this.over) a = this.over.winner === f ? 'victory' : 'ko';
    else if (f.id === 'ase' && f.ase.blockT > 0) a = 'bBlock';
    else if (f.sit && !f.held) a = 'stunned';
    else if (f.held) a = f.held.act && f.held.act.type === 'lia' && f.held.act.down ? 'ko' : 'hurt';
    else if (f.hitstun > 0) a = f.kbSpeed > 240 ? 'knockback' : 'hurt';
    else if (f.stun > 0 && f.stunKind === 'crouch') a = 'land';
    else if (f.act && (f.act.type === 'lia' || f.act.type === 'chloe' || f.act.type === 'bram' || f.act.type === 'eggi' || f.act.type === 'sally' || f.act.type === 'mischa')) a = f.act.anim;
    else if (f.stun > 0) a = f.stunKind === 'slam' ? 'ko' : 'stunned';
    else if (f.id === 'ase' && this.aseAnim(f)) a = f._aa;
    else if (f.id === 'venom' && this.venomAnim(f)) a = f._va;
    else if (f.id === 'liya' && this.liyaAnim(f)) a = f._la;
    else if (f.act && f.act.type === 'grab') a = { reach: 'kReach', whiff: 'kReach', rise: 'kHold', flip: 'kSlam', dive: 'kSlam', recover: 'kCrouch' }[f.act.phase];
    else if (f.act && f.act.type === 'neo') a = 'idle';
    else if (f.act) a = f.act.type === 'recover' ? 'gum' : f.act.type === 'cast' ? (f.act.kind === 'deathNote' ? 'write' : f.act.kind === 'texture' ? 'tex' : 'eat') : (f.act.m.anim);
    else if (f.landT > 0) a = 'land';
    else if (!f.grounded) a = f.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(f.vx) > 78) a = 'run'; else if (Math.abs(f.vx) > 8) a = 'walk';
    if (f.id === 'liya' && f.liya.form === 'titan' && !f.pose && a !== 'xf') a = this.liyaTitanize(a);
    if (a !== f.anim) { f.prev = { anim: f.anim, t: f.animT }; f.anim = a; f.animT = 0; } else f.animT += dt;
    if (!f.held) f.chRot = 0;
    if ((f.id === 'lia' || f.id === 'chloe' || f.id === 'bram' || f.id === 'eggi' || f.id === 'sally' || f.id === 'mischa' || f.id === 'abi' || f.id === 'paula' || f.id === 'emco' || f.id === 'lala' || f.id === 'taiga' || isAya(f.id)) && !f.pose && f.act && f.act.type === 'move' && a === f.act.m.anim) f.animT = f.act.t;   // pose loopt exact gelijk met de hitbox, ook tijdens hitstop
    if (!f.pose && f.act && f.act.type === 'mischa' && a === f.act.anim) f.animT = f.act.t;
  }

  /* ---------------- finishers (cinematic) ---------------- */
  startFinisher(f) {
    const t = this.finisherTarget(f); if (!t) return;
    const kind = isGreen(f) ? 'sakura' : f.id === 'chloe' && f.costume ? 'chloeOcean' : f.id === 'bram' && f.costume ? 'bramSharks' : f.def.kit.fin;
    f.finisherUsed = true; f.act = null; f.vx = 0; t.vx = 0; t.act = null; t.hitstun = 0; t.stun = 0;
    const midx = (f.x + t.x) / 2, midy = (f.y + t.y) / 2 - 20;
    f.dir = t.x >= f.x ? 1 : -1; if (Math.abs(t.x - f.x) < 4) f.dir = -t.dir;
    this.cine = { kind, att: f, tgt: t, t: 0, camX: midx, camY: midy, zoom: kind === 'deathNoteExecution' ? 2.1 : kind === 'royalFlush' ? 1.55 : 1.7, step: 0, len: FINISHERS[kind].length, o: {}, tx0: t.x, ty0: t.y, ax0: f.x, ay0: f.y };
    for (const o of this.fighters) o.pose = { anim: 'idle', hidden: false };
    this.proj = []; this.waves = []; this.mwaves = []; this.fx.mischa = []; this.scars = []; this.rifts = []; this.fx.sally = []; this.bwaves = []; this.fx.bbeach = [];
    for (const o of this.fighters) { o.sallyVoid = null; o.sallyDown = false; o.bbDown = false; o.bbSit = 0; }
    if (kind === 'bramWhistle' || kind === 'eggiLullaby' || kind === 'sallyAbduct' || kind === 'bramSharks') { this.cine.zoom = 1; this.cine.camX = 240; this.cine.camY = 160; }
    if (kind === 'crimsonHound') this.kaelFinisherSetup(this.cine);
    if (kind === 'liaElbow') this.liaFinisherSetup(this.cine);
    if (kind === 'fatality') this.aseFinisherSetup(this.cine);
    if (kind === 'sakura') this.sakuraFinSetup(this.cine);
    if (kind === 'chloeStones') this.chloeFinSetup(this.cine);
    if (kind === 'chloeOcean') this.oceanFinSetup(this.cine);
    if (kind === 'ultimateDunk') this.venomFinisherSetup(this.cine);
    if (kind === 'titanExecution') this.liyaFinisherSetup(this.cine);
    this.emit('finisherStart', this.cine);
  }

  updateCine(dt) {
    const C = this.cine, f = C.att, t = C.tgt, fx = this.fx; C.t += dt; const T = C.t;
    const at = (s) => T >= s && T - dt < s;                       // true at the moment T passes s
    const setA = (o, a) => { if (o.pose.anim !== a) { o.pose.anim = a; o.animT = 0; } };
    t.y = t.y; t.px = t.x; t.py = t.y; f.px = f.x; f.py = f.y;
    if (C.kind === 'sakura') this.sakuraCine(C, dt, at, setA);
    else if (C.kind === 'ayaFatality') this.updateAyaCine(C, dt, at, setA);
    else if (C.kind === 'eggiLullaby') this.updateEggiCine(C, dt, at, setA);
    else if (C.kind === 'sallyAbduct') this.updateSallyCine(C, dt, at, setA);
    else if (C.kind === 'bramWhistle') this.updateBramCine(C, dt, at, setA);
    else if (C.kind === 'bramSharks') this.updateBeachCine(C, dt, at, setA);
    else if (C.kind === 'chloeOcean') this.updateOceanCine(C, dt, at, setA);
    else if (C.kind === 'chloeStones') this.updateChloeCine(C, dt, at, setA);
    else if (C.kind === 'liaElbow') this.updateLiaCine(C, dt, at, setA);
    else if (C.kind === 'deathNoteExecution') {
      C.camX = (f.x + t.x) / 2; C.camY = (f.y + t.y) / 2 - 22;
      if (at(0.1)) fx.tint.to = 0.35, fx.tint.color = '#10000a';
      if (at(0.7)) { f.showNote = true; this.emit('noteOpen', f); }
      if (T >= 0.9 && T < 3.0) { setA(f, 'write'); if (Math.floor(T * 5) !== Math.floor((T - dt) * 5)) { this.emit('scribble', f); fx.parts.push({ x: f.x + f.dir * 10, y: f.y - 14, vx: rnd(-14, 14), vy: -24, life: 0.5, max: 0.5, color: '#e0102a', size: 1, grav: 0 }); } }
      if (at(0.9)) fx.text(t.name, t.x, t.y - 52, { color: '#ff2a3d', size: 7, vy: -2, life: 2.0 });
      if (at(3.0)) { setA(t, 'heart'); fx.tint.to = 0.5; fx.tint.color = '#5a0010'; this.emit('heartbeat', t); }
      if (T >= 3.0 && T < 4.2) {
        if (Math.floor(T * 2.4) !== Math.floor((T - dt) * 2.4)) { this.emit('heartbeat', t); fx.hearts.push({ x: t.x, y: t.y - 22, t: 0, life: 0.7 }); fx.ring(t.x, t.y - 22, '#ff1a35', 4, 38, 0.6, 2); fx.shake = 3; fx.doFlash('#ff0a28', 0.22, 2.5); }
        t.pose.dx = Math.sin(T * 60) * 0.8;
      }
      if (at(4.2)) { setA(t, 'ko'); t.pose.dx = 0; this.emit('koThud', t); fx.shake = 5; fx.burst(t.x, t.y, '#aa1020', 12, 70, 0.6, 2); }
      if (at(4.9)) { f.showNote = false; setA(f, 'laugh'); fx.tint.to = 0.45; fx.tint.color = '#3a0008'; this.emit('laugh', f); }
      if (T >= 4.9 && T < 9.3 && Math.floor(T * 7) !== Math.floor((T - dt) * 7)) {
        const ang = Math.random() * Math.PI * 2, r = rnd(26, 70), s = ['HA', 'HAHA', 'HAHAHA', 'HA!'][Math.floor(Math.random() * 4)];
        fx.text(s, f.x + Math.cos(ang) * r * 1.2, f.y - 20 + Math.sin(ang) * r * 0.9, { color: '#ff1a35', size: rnd(8, 16), vy: -10, life: rnd(0.5, 0.85), rot: rnd(-0.4, 0.4), pop: 1 });
      }
      if (at(9.3)) { setA(f, 'idle'); fx.tint.to = 0.2; }
      if (at(9.4)) { fx.banner = { text: 'VICTORY', t: 0, life: 1.3, color: '#ff2a3d' }; this.emit('victory', f); fx.doFlash('#ff2a3d', 0.4, 2); }
    } else if (C.kind === 'demonsWrath') {
      C.camX = (f.x + t.x) / 2; C.camY = (f.y + t.y) / 2 - 22;
      if (at(0.05)) { fx.tint.to = 0.55; fx.tint.color = '#1a0004'; this.emit('wrathCharge', f); }
      if (T < 0.7) { setA(f, 'charge'); if (Math.random() < 0.8) fx.burst(f.x + rnd(-8, 8), f.y - rnd(0, 30), '#ff2a3d', 1, 50, 0.7, 2, -80); }
      if (at(0.7)) { f.pose.alpha = 0; fx.burst(f.x, f.y - 18, '#ff2a3d', 26, 160, 0.6, 2, 0); this.emit('teleport', f); }
      if (at(1.0)) { f.x = t.x - t.dir * 28; f.y = t.y; f.dir = t.dir; f.pose.alpha = 1; setA(f, 'slash'); fx.burst(f.x, f.y - 18, '#ff2a3d', 20, 140, 0.5, 2, 0); fx.ring(f.x, f.y - 18, '#ff2a3d', 4, 40, 0.4, 2); }
      if (at(1.35)) {
        t.vx = f.dir * 480; t.vy = -170; C.o.fly = true; setA(t, 'knockback'); this.emit('wrathHit', f);
        for (let i = 0; i < 4; i++) fx.slash(t.x, t.y - 18, rnd(-0.5, 0.5) + (f.dir > 0 ? 0 : Math.PI), 60, '#ff4a4a', 0.35);
        fx.doFlash('#ff2a3d', 0.7, 3); fx.shake = 9;
      }
      if (C.o.fly) { t.vy += 380 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.pose.rot = (t.pose.rot || 0) + dt * 14 * f.dir; if (t.x < -50 || t.x > 530 || t.y > 320) { C.o.fly = false; t.pose.hidden = true; } }
      if (at(1.7)) { fx.sigils.push({ kind: 'demon', t: 0, life: 2.8, x: 240, y: 120 }); this.emit('sigil', f); }
      if (at(2.0)) setA(f, 'idle');
    } else if (C.kind === 'voidExecution') {
      C.camX = (f.x + t.x) / 2; C.camY = (f.y + t.y) / 2 - 22;
      if (at(0.05)) { fx.tint.to = 0.5; fx.tint.color = '#020a22'; this.emit('voidStart', f); }
      if (at(0.2)) { f.pose.alpha = 0; fx.burst(f.x, f.y - 16, '#4f8dff', 30, 130, 0.7, 3, -20); this.emit('teleport', f); }
      if (at(0.6)) { fx.clones = [-70, -34, 34, 70].map((o, i) => ({ x: t.x + o, y: t.y, dir: o < 0 ? 1 : -1, alpha: 0, id: i, born: T })); for (const c of fx.clones) fx.burst(c.x, c.y - 16, '#2a5fff', 8, 70, 0.4, 2, -20); this.emit('teleport', f); }
      for (const c of fx.clones) c.alpha = Math.min(0.6, (T - c.born) * 1.2);
      if (at(1.3)) { fx.clones = []; f.x = t.x - t.dir * 26; f.y = t.y; f.dir = t.dir; f.pose.alpha = 1; setA(f, 'slash'); fx.burst(f.x, f.y - 16, '#4f8dff', 24, 150, 0.5, 2, 0); this.emit('teleport', f); }
      if (T >= 1.45 && T < 2.5 && Math.floor((T - 1.45) / 0.13) !== Math.floor((T - 1.45 - dt) / 0.13)) {
        const i = Math.floor((T - 1.45) / 0.13); f.pose.anim = i % 2 ? 'slash' : 'kick'; f.animT = 0;
        fx.slash(t.x + rnd(-8, 8), t.y - 18 + rnd(-10, 10), rnd(-1.2, 1.2) + (i % 2 ? 0.8 : -0.8), 46, '#7fb6ff', 0.16); fx.burst(t.x, t.y - 18, '#7fb6ff', 5, 110, 0.3, 2, 0); fx.shake = 4; this.emit('voidSlash', f);
        t.pose.dx = (i % 2 ? 2 : -2);
      }
      if (at(2.6)) {
        t.pose.dx = 0; t.vx = f.dir * 300; t.vy = -440; C.o.fly = true; setA(t, 'knockback'); this.emit('voidBlast', f);
        fx.ring(t.x, t.y - 18, '#6fa8ff', 4, 120, 0.7, 4); fx.burst(t.x, t.y - 18, '#9fd0ff', 40, 260, 0.8, 3, 0); fx.doFlash('#7fb6ff', 0.8, 2.4); fx.shake = 12;
      }
      if (C.o.fly) { t.vy += 300 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.pose.rot = (t.pose.rot || 0) + dt * 12; if (t.y < -90 || t.x < -50 || t.x > 530) { C.o.fly = false; t.pose.hidden = true; } }
      if (at(3.2)) { fx.sigils.push({ kind: 'void', t: 0, life: 2.0, x: 240, y: 120 }); this.emit('sigil', f); }
      if (at(3.4)) setA(f, 'idle');
    } else if (C.kind === 'royalFlush') this.cineRoyalFlush(C, dt, at, setA);
    else if (C.kind === 'crimsonHound') this.cineCrimsonHound(C, dt, at, setA);
    else if (C.kind === 'fatality') this.cineFatality(C, dt, at, setA);
    else if (C.kind === 'ultimateDunk') this.cineUltimateDunk(C, dt, at, setA);
    else if (C.kind === 'titanExecution') this.cineTitanExec(C, dt, at, setA);
    if (this.cine === C) { this.animate(f, dt); this.animate(t, dt); }
    if (T >= C.len) this.endCine();
  }


  /** HISOKA — ROYAL STRAIGHT FLUSH (original finisher, ~9 s).
   *  Aura -> 5 cards form a pentagon around the target -> Bungee Gum strands hoist them up -> the cards flip into a
   *  10-J-Q-K-A straight flush -> the gum snaps taut and drags the target into a JOKER SMASH that blasts them out of the arena. */
  cineRoyalFlush(C, dt, at, setA) {
    const f = C.att, t = C.tgt, fx = this.fx, T = C.t, o = C.o;
    const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['10', 'J', 'Q', 'K', 'A'];
    const ease = (u) => u * u * (3 - 2 * u), cl = (u) => clamp(u, 0, 1);
    C.camX = (f.x + t.x) / 2; C.camY = (f.y + t.y) / 2 - 26;
    if (!o.init) { o.init = true; o.ty0 = t.y; o.tx0 = t.x; o.cards = []; }
    if (at(0.05)) { fx.tint.to = 0.5; fx.tint.color = '#14001e'; setA(f, 'finFan'); this.emit('rfStart', f); }
    // aura + floating suits while he gathers his hand
    if (T < 1.4) {
      if (Math.random() < 0.9) fx.burst(f.x + rnd(-8, 8), f.y - rnd(0, 36), Math.random() < 0.5 ? '#ff5fc0' : '#a07aff', 1, 50, 0.8, 2, -90);
      if (Math.floor(T * 8) !== Math.floor((T - dt) * 8)) { const i = Math.floor(Math.random() * 4); fx.text(SUITS[i], f.x + rnd(-24, 24), f.y - rnd(6, 44), { color: i % 2 ? '#ff4a8a' : '#d6c8ff', size: rnd(8, 13), vy: -24, life: 1.1 }); }
    }
    // 5 cards fly into a pentagon around the target
    for (let i = 0; i < 5; i++) {
      const st = 1.35 + i * 0.1;
      if (at(st)) {
        const ang = -Math.PI / 2 + i * (Math.PI * 2 / 5), R = 46;
        const c = { x: f.x + f.dir * 14, y: f.y - 28, x0: f.x + f.dir * 14, y0: f.y - 28, tx: t.x + Math.cos(ang) * R, ty: t.y - 18 + Math.sin(ang) * R * 0.85, rot: 0, rotEnd: ang + Math.PI / 2, sc: 1, rank: RANKS[i], suit: '♥', face: 0, glow: 0, t0: st, free: false };
        fx.cards.push(c); o.cards.push(c); this.emit('rfCard', f); f.pose.anim = i % 2 ? 'finFlick' : 'finFan'; f.animT = 0;
      }
    }
    for (const c of o.cards) {
      if (c.free) continue;
      const u = cl((T - c.t0) / 0.36), e = ease(u);
      c.x = c.x0 + (c.tx - c.x0) * e; c.y = c.y0 + (c.ty - c.y0) * e - Math.sin(u * Math.PI) * 18; c.rot = (1 - e) * 10 + c.rotEnd * e;
      if (u >= 1 && !c.landed) { c.landed = true; fx.ring(c.tx, c.ty, '#ff5fc0', 2, 12, 0.3, 1); fx.burst(c.tx, c.ty, '#ff9ad8', 4, 40, 0.3, 2, 0); }
      if (T > 3.9) c.face = cl((T - 3.9 - c.t0 * 0 - RANKS.indexOf(c.rank) * 0.12) / 0.3);
      if (T > 5.0) c.glow = 0.5 + 0.5 * Math.sin(T * 14);
    }
    // Bungee Gum strands hoist the target
    if (at(2.2)) { setA(t, 'hurt'); this.emit('rfGum', f); fx.doFlash('#ff5fc0', 0.25, 3); }
    if (T >= 2.2 && T < 5.6) {
      const u = ease(cl((T - 2.2) / 1.0));
      t.y = o.ty0 - 30 * u + Math.sin(T * 3) * 1.2 * u; t.vx = 0; t.vy = 0; t.pose.dx = Math.sin(T * 55) * 0.5 * u;
      f.pose.anim = f.pose.anim === 'finSnap' ? 'finSnap' : (T < 3.7 ? 'finFan' : f.pose.anim);
    }
    if (T >= 2.2 && T < 5.9) {
      const tension = T < 3.7 ? 0.5 : 0.85;
      fx.gums = o.cards.filter((c) => !c.free).map((c) => ({ ax: c.x, ay: c.y, bx: t.x, by: t.y - 18, taut: tension + 0.15 * Math.sin(T * 30), w: 1.6 }));
    }
    if (at(3.7)) { setA(f, 'finSnap'); this.emit('rfSnap', f); fx.shake = 5; fx.doFlash('#a07aff', 0.3, 3); for (let i = 0; i < 4; i++) fx.text(SUITS[i], f.x + rnd(-30, 30), f.y - rnd(20, 56), { color: i % 2 ? '#ff4a8a' : '#d6c8ff', size: 14, vy: -30, life: 1.0 }); }
    for (let i = 0; i < 5; i++) if (at(3.9 + i * 0.12)) this.emit('rfFlip', i);
    if (at(5.0)) { fx.banner = { text: 'ROYAL FLUSH', t: 0, life: 1.5, color: '#ff5fc0' }; fx.doFlash('#ffe08a', 0.55, 2.4); fx.shake = 6; this.emit('rfBanner', f); fx.tint.to = 0.6; fx.tint.color = '#2a0030'; }
    // the gum snaps taut: target dragged into the smash
    if (at(5.6)) { setA(f, 'finPunch'); this.emit('rfWind', f); }
    if (T >= 5.6 && T < 6.0) {
      const u = ease(cl((T - 5.6) / 0.4)), gx = f.x + f.dir * 22, gy = f.y;
      t.x = o.tx0 + (gx - o.tx0) * u; t.y = (o.ty0 - 30) + (gy - (o.ty0 - 30)) * u;
    }
    if (at(6.0)) {
      t.x = f.x + f.dir * 22; t.y = f.y;
      t.vx = f.dir * 560; t.vy = -330; o.fly = true; setA(t, 'knockback'); this.emit('rfSmash', f);
      for (const c of o.cards) { c.free = true; c.vx = rnd(-230, 230); c.vy = rnd(-280, -40); c.grav = 320; c.vr = rnd(-14, 14); c.life = 2.2; c.max = 2.2; }
      fx.gums = []; fx.doFlash('#fff', 0.95, 2.2); fx.shake = 14; fx.ring(t.x, t.y - 18, '#ff5fc0', 4, 140, 0.7, 4); fx.ring(t.x, t.y - 18, '#fff', 4, 90, 0.5, 2);
      fx.burst(t.x, t.y - 18, '#ff9ad8', 40, 280, 0.8, 3, 0); fx.burst(t.x, t.y - 18, '#fff', 20, 200, 0.6, 2, 0);
      for (let i = 0; i < 9; i++) fx.slash(t.x, t.y - 18, (i / 9) * Math.PI * 2, 70, i % 2 ? '#fff' : '#ff5fc0', 0.4);
      setA(f, 'finPunch');
    }
    if (o.fly) { t.vy += 380 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.pose.rot = (t.pose.rot || 0) + dt * 13 * f.dir; if (t.x < -60 || t.x > 540 || t.y < -100 || t.y > 340) { o.fly = false; t.pose.hidden = true; } }
    if (at(6.3)) { fx.sigils.push({ kind: 'joker', t: 0, life: 2.7, x: 240, y: 118 }); this.emit('sigil', f); }
    if (at(7.2)) { setA(f, 'finBow'); fx.tint.to = 0.25; this.emit('rfBow', f); }
    if (at(8.3)) { fx.banner = { text: 'VICTORY', t: 0, life: 1.2, color: '#ff5fc0' }; this.emit('victory', f); fx.doFlash('#ff5fc0', 0.4, 2); }
  }

  endCine() {
    const C = this.cine; if (!C) return;
    const { att, tgt } = C;
    if (C.kind === 'titanExecution') this.liyaFinisherEnd(C);
    if (C.kind === 'crimsonHound' && tgt.stocks > 1) {       // takes one stock, then normal play continues
      att.pose = null; tgt.pose = null; this.cine = null; this.fx.tint.to = 0;
      att.invuln = 1.0; tgt.stocks--; tgt.dead = true; tgt.koing = 0; tgt.respawnT = COMBAT.respawnTime;
      for (const f of this.fighters) f.in.buf = {};
      return;
    }
    if (C.kind === 'liaElbow' || C.kind === 'sakura' || C.kind === 'chloeStones' || C.kind === 'chloeOcean' || C.kind === 'bramWhistle' || C.kind === 'eggiLullaby' || C.kind === 'sallyAbduct' || C.kind === 'bramSharks') { att.x = att.px = 190; att.y = att.py = ARENA.platforms[0].y; }
    if (C.kind === 'ultimateDunk') { this.vhoops = []; this.vballs = []; this.vcam = null; tgt.sit = null; }
    tgt.stocks = 0; tgt.dead = true; tgt.pose = null; att.pose = null; att.showNote = false; this.fx.clones = []; this.fx.cards = []; this.fx.gums = [];
    this.fx.tint.to = 0; this.cine = null;
    this.endMatch(att, tgt, 'finisher'); this.endDelay = 0.01; this.timeScale = 1;
  }
}
Object.assign(FightGame.prototype, mischaMethods, neoMethods, ayaMethods, abiMethods, paulaMethods, elMethods, kaelMethods, aseMethods, liaMethods, sakuraMethods, chloeMethods, bramMethods, beachMethods, eggiMethods, sallyMethods, venomMethods, venomCineMethods, liyaMethods, vaaMethods, kbMethods);
FightGame.prototype.liaPlatforms = ARENA.platforms;
