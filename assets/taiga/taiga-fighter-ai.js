// Taiga · THE LAST NIGHT — NPC AI. Only sets f.in (x/down/buffered presses): exactly the same input as a human.
import { ARENA, MOVES } from './taiga-fighter-config.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const MAIN = ARENA.platforms[0];

export class AI {
  constructor(style) { this.style = style; this.t = rnd(0, 0.2); this.mode = 'approach'; this.last = null; this.wait = 0; this.jumpT = 0; this.strafe = 1; this.modeT = 0; }

  platformUnder(x, y) { let best = null; for (const p of ARENA.platforms) if (x > p.x1 - 6 && x < p.x2 + 6 && p.y >= y - 4 && (!best || p.y < best.y)) best = p; return best; }

  update(f, g, dt) {
    const I = f.in, d = f.diff, tgt = g.nearestEnemy(f);
    this.t -= dt; this.jumpT -= dt; this.modeT -= dt; this.wait -= dt;
    if (!tgt) { I.x = 0; return; }
    if (f.act && f.act.type === 'sally' && f.act.kind === 'drive') { I.x = Math.abs(tgt.y - f.y) < 40 ? Math.sign(tgt.x - f.x) || f.dir : 0; I.down = false; return; }   // Sally at the wheel
    if ((this.style === 'driver' || this.style === 'surfer') && f.act && f.act.type === 'move' && f.act.phase === 2 && Math.abs(tgt.x - f.x) < 36 && Math.random() < 0.3 * d.aggro) f.press('atk');   // keep the combo going
    // --- dodge Kage's telegraphed Teleport Strike (the destination marker is visible to everybody, also to the AI)
    if (this.dodgeTeleport(f, g, d, I)) return;
    // --- recovery (always, every frame): back to the stage
    if (f.id === 'hisoka' && !f.grounded && f.cd.sk1 <= 0 && f.hitstun <= 0 && f.stun <= 0 && !f.act && g.gumAnchor(f)) { f.press('sk1'); return; }   // Bungee Gum recovery
    if (f.id === 'liya' && g.liyaCanHarpoon(f)) { f.press('harp'); I.x = f.x < 240 ? 1 : -1; return; }   // harpoon recovery
    const offStage = f.y > MAIN.y + 4 && !f.grounded || f.x < MAIN.x1 - 30 || f.x > MAIN.x2 + 30;
    const under = this.platformUnder(f.x, f.y);
    if (f.hitstun <= 0 && f.stun <= 0 && (!under || (f.y > MAIN.y && !f.grounded))) {
      I.x = f.x < 240 ? 1 : -1; I.down = false;
      if (f.vy > 40 && f.jumps > 0 && (f.y > MAIN.y - 10 || !under) && this.jumpT <= 0) { f.press('jump'); this.jumpT = 0.35; }
      return;
    }
    // being swept by Venom: hold DOWN during the late wake-up zone to block her Ground Dunk
    if (f.knock && f.knock.kind === 'sweep' && f.knock.t > 0.5 && f.grounded) { I.down = true; return; }
    this.avoidTraps(f, g, I);
    // Kael (CPU) keeps his combo going between decisions
    if (this.style === 'duelist' && f.act && f.act.type === 'move' && f.act.next && f.act.phase === 2 && f.act.hitAny !== false && Math.random() < 0.25 * d.aggro) f.press('atk');
    if (this.t > 0) return;                       // reaction time: decisions at an interval
    this.t = d.react * rnd(0.7, 1.3);
    const dx = tgt.x - f.x, dy = tgt.y - f.y, adx = Math.abs(dx), dir = Math.sign(dx) || f.dir;
    I.down = false; I.x = 0;
    const edge = f.grounded && f.plat && (f.x - f.plat.x1 < 14 && dx < 0 || f.plat.x2 - f.x < 14 && dx > 0) && f.plat.id === 'main' && dy > -10;
    const ready = (f.stun <= 0 && f.hitstun <= 0 && !f.act);
    const rolls = Math.random();

    // --- finisher: when the opponent has 150%+ damage
    if (ready && g.canFinisher(f) && rolls < 0.6) { f.press('fin'); return; }

    // --- vertical: jump up to a higher platform
    if (dy < -36 && f.grounded) {
      const p = this.platformAbove(f, tgt);
      if (p) { const cx = Math.max(p.x1 + 8, Math.min(p.x2 - 8, f.x)); const need = cx - f.x; if (Math.abs(need) > 10) I.x = Math.sign(need); else f.press('jump'); }
      else I.x = dir;
      if (Math.abs(f.x - tgt.x) < 70 || Math.random() < 0.3) f.press('jump');
    } else if (dy < -30 && !f.grounded && f.jumps > 0 && f.vy > -40 && Math.random() < 0.5) f.press('jump');
    if (dy > 40 && f.grounded && f.plat && !f.plat.solid && adx < 50 && Math.random() < 0.5) I.down = true;   // drop through the platform

    const style = this.style;
    if (style === 'aggressive') this.akuma(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'trickster') this.hisoka(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'duelist') this.kael(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'baller') this.venom(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'hooper') this.ase(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'climber') this.liya(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'driver') this.sally(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'hollow') this.mischa(f, g, tgt, dx, dy, adx, dir, ready, d);
    else if (style === 'surfer') this.surfer(f, g, tgt, dx, dy, adx, dir, ready, d);
    else this.kage(f, g, tgt, dx, dy, adx, dir, ready, d);
    if (edge && !I.x) I.x = 0;
    if (edge && Math.sign(I.x) === dir && f.grounded) I.x = 0;       // do not walk off the edge
  }

  platformAbove(f, tgt) {
    let best = null;
    for (const p of ARENA.platforms) if (p.y < f.y - 20 && f.y - p.y < 110 && Math.abs((p.x1 + p.x2) / 2 - tgt.x) < 110) if (!best || Math.abs(p.y - tgt.y) < Math.abs(best.y - tgt.y)) best = p;
    return best;
  }

  pick(options) {                                  // weighted choice, avoids repeating the same attack
    let tot = 0; const w = options.map(([n, wt]) => { const v = n === this.last ? wt * 0.25 : wt; tot += v; return v; });
    let r = Math.random() * tot; for (let i = 0; i < options.length; i++) { r -= w[i]; if (r <= 0) { this.last = options[i][0]; return options[i][0]; } }
    return options[0][0];
  }

  surfer(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, level = Math.abs(dy) < 30;
    if (ready && level && adx < 38 && Math.random() < d.aggro) { f.dir = dir; f.press('atk'); return; }
    if (ready && level && f.grounded && adx > 40 && adx < 150 && !(f.cd.bbK > 0) && Math.random() < 0.5 * d.aggro) { f.dir = dir; f.press('kick'); return; }
    I.x = adx > 24 ? dir : 0;
    if (f.grounded && adx < 80 && level && Math.random() < 0.06) f.press('jump');
  }

  mischa(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, level = Math.abs(dy) < 30, hol = f.mi && f.mi.hollow > 0;
    if (ready && f.grounded && f.damage >= 100 && !f.miUsed && adx > 45) { f.press('kick'); return; }     // Ichi, op veilige afstand (of dichtbij bij 130%+)
    if (ready && f.grounded && f.damage >= 130 && !f.miUsed) { f.press('kick'); return; }
    if (ready && level && adx < (hol ? 46 : 36)) {
      f.dir = dir;
      if (!(f.cd.miU > 0) && Math.random() < 0.25 * d.aggro) { f.press('sk1'); return; }
      if (Math.random() < d.aggro) { f.press('atk'); return; }
    }
    if (ready && level && adx > 55 && adx < (hol ? 190 : 110) && !(f.cd.miI > 0) && Math.random() < 0.55 * d.aggro) { f.dir = dir; f.press('sk2'); return; }
    if (f.act && f.act.mi && Math.random() < 0.6 * d.aggro) f.press('atk');        // combo doorzetten
    I.x = adx > 22 ? dir : 0;
    if (f.grounded && adx < 80 && level && Math.random() < 0.06) f.press('jump');
  }

  sally(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, level = Math.abs(dy) < 30;
    if (ready && level && adx < 38) {
      f.dir = dir;
      if (!(f.cd.slU > 0) && Math.random() < 0.3 * d.aggro) { f.press('sk1'); return; }
      if (Math.random() < d.aggro) { f.press('atk'); return; }
    }
    if (ready && level && f.grounded && adx > 70 && adx < 190 && !(f.cd.slK > 0) && Math.random() < 0.6 * d.aggro) { f.dir = dir; f.press('kick'); return; }
    I.x = adx > 24 ? dir : 0;
    if (f.grounded && adx < 80 && level && Math.random() < 0.06) f.press('jump');
  }

  akuma(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in;
    const sameLevel = Math.abs(dy) < 40;
    if (ready && sameLevel && adx < 36 && Math.random() < d.aggro) { f.press('atk'); I.x = dir * 0.3; return; }
    if (ready && sameLevel && adx > 60 && adx < 190 && f.cd.sk1 <= 0 && Math.random() < d.aggro * 0.7) {
      I.x = dir; const a = this.pick([['rush', 3], ['slash', 1]]); if (a === 'rush') { f.dir = dir; f.press('sk1'); } else I.x = dir; return;
    }
    I.x = adx > 22 ? dir : (Math.random() < 0.3 ? -dir : 0);       // always press forward
    if (f.grounded && adx < 80 && sameLevel && Math.random() < 0.08) f.press('jump');
  }

  kage(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, sameLevel = Math.abs(dy) < 36;
    if (!this.mode || this.modeT <= 0) { this.mode = this.pick([['kite', 3], ['dash', 2], ['hold', 1]]); this.modeT = rnd(1.0, 2.2); this.strafe = Math.random() < 0.5 ? 1 : -1; }
    const tpOK = f.cd.sk1 <= 0 && adx < MOVES.teleportStrike.range && (tgt.grounded || this.platformUnder(tgt.x, tgt.y));
    if (ready && tpOK && Math.random() < d.aggro * 0.55 && (adx > 70 || Math.random() < 0.3)) { f.press('sk1'); return; }
    if (ready && sameLevel && adx > 50 && f.cd.atk <= 0 && Math.random() < d.aggro) { f.dir = dir; I.x = 0; f.press('atk'); return; }
    if (adx < 60) { I.x = -dir * 0.9; if (f.grounded && Math.random() < 0.2) f.press('jump'); if (ready && adx < 40 && Math.random() < 0.3) f.press('atk'); }   // keep distance
    else if (adx > 170) I.x = dir; else I.x = this.mode === 'hold' ? 0 : this.strafe * 0.5 * (Math.random() < 0.7 ? 1 : -1);
    if (f.grounded && Math.random() < 0.06) f.press('jump');
  }

  /** Step away from (or jump over) the marker of an incoming Teleport Strike. Reaction depends on difficulty. */
  dodgeTeleport(f, g, d, I) {
    if (f.hitstun > 0 || f.stun > 0 || f.act) return false;
    for (const e of g.fighters) {
      const a = e.act; if (e === f || !e.alive || !a || a.id !== 'teleportStrike' || a.phase !== 0 || !a.dest) continue;
      if (this.dodgeAct !== a) { this.dodgeAct = a; this.dodgeYes = Math.random() < 0.9 - d.react; }
      if (!this.dodgeYes || a.t < d.react + 0.1) return false;
      const dd = f.x - a.dest.x;
      if (Math.abs(dd) < 44 && Math.abs(f.y - a.dest.y) < 44) {
        I.x = (Math.sign(dd) || -f.dir); I.down = false;
        if (f.grounded && Math.abs(dd) < 26 && !this.jumped) { f.press('jump'); this.jumped = true; }
        return true;
      }
    }
    this.jumped = false; return false;
  }

  /** Jump over a (visible) Texture Surprise trap that lies right ahead. */
  avoidTraps(f, g, I) {
    if (!f.grounded || f.act || f.hitstun > 0 || f.stun > 0 || !g.traps.length) return;
    for (const T of g.traps) {
      if (T.owner === f || T.age < 0.5) continue;
      const dx = T.x - f.x;
      if (Math.abs(dx) < 30 && Math.abs(T.y - f.y) < 8 && Math.sign(dx) === (Math.sign(I.x) || f.dir) && Math.random() < 0.55) { f.press('jump'); return; }
    }
  }

  /** Liya (CPU): J combo -> car -> uppercut -> follow-up; Titan form when the opponent is damaged; U bites, J smashes; finisher at 150% */
  liya(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, L = f.liya, sameLevel = Math.abs(dy) < 30;
    if (f.act) return;
    if (ready && g.canFinisher(f)) { f.press('fin'); return; }
    if (L.form === 'titan') {
      this.titanT = (this.titanT || 0) + 0.2;
      if (ready && f.grounded && this.titanT > 16) { this.titanT = 0; f.press('kick'); return; }
      if (ready && adx < 70 && Math.random() < 0.5 && f.cd.sk1 <= 0 && tgt.grounded) { f.dir = dir; I.x = 0; f.press('sk1'); return; }
      if (ready && adx < 80 && sameLevel && f.cd.atk <= 0) { f.dir = dir; I.x = 0; f.press('atk'); return; }
      I.x = adx > 50 ? dir : 0; return;
    }
    if (ready && f.grounded && L.tCd <= 0 && tgt.damage > 45 && Math.random() < 0.06 * d.aggro && L.carReady <= 0 && L.follow <= 0) { I.x = 0; f.press('kick'); return; }
    if (L.follow > 0) { I.x = adx > 24 ? dir : 0; f.dir = dir; if (adx < 34) f.press('atk'); return; }
    if (L.carReady > 0) {
      f.dir = dir; I.x = 0;
      if (L.carHeld && L.throws < 2) { f.press('car'); return; }
      if (!L.carHeld && L.throws < 2) { const c = g.liyaNearestCar(f); if (c) { f.press('car'); return; } }
      f.press('atk'); return;                                // J = on to the uppercut
    }
    if (ready && sameLevel && adx < 34 && Math.random() < d.aggro + 0.15) { f.dir = dir; I.x = dir * 0.2; f.press('atk'); return; }
    if (adx > 40) I.x = dir;
    if (f.grounded && adx < 90 && sameLevel && Math.random() < 0.05) f.press('jump');
  }

  /** Ase (CPU): special ball for the finisher, tackle + throw, and the normal ball when the enemy is far away */
  ase(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, A = f.ase, h = g.hoop, sameLevel = Math.abs(dy) < 24;
    if (f.act && f.act.type === 'ase' && f.act.kind === 'grabFeet' && f.act.phase === 'swing') { I.x = Math.sign(tgt.x - f.x) || f.dir; if (f.act.t > 0.9 + Math.random() * 0.4) f.press('sk1'); return; }
    if (A.follow && ready && Math.abs(A.follow.v.x - f.x) < 50) { I.x = 0; f.press('sk1'); return; }
    if (A.finisherReady && ready && g.canFinisher(f)) { f.press('fin'); return; }
    if (A.mode === 'hold') { if (h && f.holdAI === undefined) f.holdAI = Math.random() * 0.25; if (A.holdT > 0.18 + (f.holdAI || 0)) { f.press('jump'); f.holdAI = undefined; } I.x = h ? Math.sign(h.rimX - f.x) * 0.6 : 0; return; }
    if (A.mode === 'ready') { f.press('kick'); return; }
    if (A.mode === 'dribble') {
      if (!h) { A.mode = 'ready'; return; }
      const dxh = h.rimX - f.x; I.x = Math.abs(dxh) > 70 ? Math.sign(dxh) : 0;
      if (Math.abs(dxh) < 130 && f.grounded && Math.random() < 0.5) f.press('jump');
      else if (Math.abs(dxh) < 260 && f.grounded && f.y <= (h.y + 10) && Math.random() < 0.12) f.press('jump');
      return;
    }
    if (A.mode === 'special' || A.mode === 'pull' || A.mode === 'shoot' || A.mode === 'dunk') return;
    if (ready && f.grounded && !A.finisherReady && f.cd.sk2 <= 0 && Math.random() < 0.05 * (0.5 + d.aggro) && adx > 40) { I.x = 0; f.press('sk2'); return; }
    if (ready && f.grounded && f.cd.sk1 <= 0 && sameLevel && adx < 150 && tgt.grounded && Math.random() < d.aggro * 0.6) { f.dir = dir; f.press('sk1'); return; }
    if (ready && f.grounded && f.cd.atk <= 0 && adx > 90 && Math.random() < 0.08 * d.aggro) { f.press('atk'); return; }
    I.x = adx > 40 ? dir : 0;
    if (f.grounded && adx < 90 && sameLevel && Math.random() < 0.06) f.press('jump');
  }

  /** Venom (CPU): combo up close, sweep → Ground Dunk follow-up, Sky Dunk at mid range, Ultimate Dunk at 150%+. Defends the wake-up by holding DOWN. */
  venom(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, V = f.venom, sameLevel = Math.abs(dy) < 30;
    if (V.follow && ready && f.grounded) { I.x = 0; if (Math.random() < 0.9) f.press('h'); return; }
    if (ready && sameLevel && adx < 34 && f.cd.atk <= 0 && V.cd.k <= 0 && Math.random() < d.aggro * 0.45) { f.dir = dir; f.press('kick'); return; }
    if (ready && sameLevel && adx < 40 && V.cd.j <= 0 && Math.random() < d.aggro) { f.dir = dir; f.press('atk'); I.x = dir * 0.2; return; }
    if (ready && f.grounded && sameLevel && adx > 36 && adx < 130 && V.cd.u <= 0 && Math.random() < d.aggro * 0.4) { f.dir = dir; I.x = 0; f.press('sk1'); return; }
    I.x = adx > 26 ? dir : (Math.random() < 0.3 ? -dir : 0);
    if (f.grounded && adx < 90 && sameLevel && Math.random() < 0.06) f.press('jump');
  }

  kael(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, sameLevel = Math.abs(dy) < 20;
    if (ready && f.grounded && f.cd.grab <= 0 && sameLevel && adx < 28 && tgt.grounded && Math.random() < d.aggro * 0.55) { f.dir = dir; f.press('kick'); return; }
    if (ready && sameLevel && adx < 40 && Math.random() < d.aggro) { f.dir = dir; f.press('atk'); I.x = dir * 0.2; return; }
    I.x = adx > 24 ? dir : (Math.random() < 0.3 ? -dir : 0);
    if (f.grounded && adx < 90 && sameLevel && Math.random() < 0.07) f.press('jump');
  }

  hisoka(f, g, tgt, dx, dy, adx, dir, ready, d) {
    const I = f.in, sameLevel = Math.abs(dy) < 40, gum = MOVES.bungeeGum;
    if (!this.mode || this.modeT <= 0) { this.mode = this.pick([['stalk', 3], ['toy', 2], ['rush', 1]]); this.modeT = rnd(1.2, 2.4); this.strafe = Math.random() < 0.5 ? 1 : -1; }
    // sticky trap in the middle distance
    if (ready && f.grounded && f.cd.sk2 <= 0 && adx > 50 && adx < 170 && sameLevel && Math.random() < 0.3 * d.aggro + 0.05) { f.dir = dir; I.x = 0; f.press('sk2'); return; }
    // Bungee Gum to reel the enemy in
    if (ready && f.cd.sk1 <= 0 && adx > 70 && adx < gum.range && Math.abs(dy) < 90 && Math.random() < d.aggro * 0.45) { f.dir = dir; I.x = 0; f.press('sk1'); return; }
    // slice up close (also the free follow-up after a gum pull)
    if (ready && adx < 44 && Math.abs(dy) < 36 && Math.random() < d.aggro + 0.1) { f.dir = dir; f.press('atk'); I.x = dir * 0.2; return; }
    // flick cards from range
    if (ready && sameLevel && adx >= 44 && adx < 270 && f.cd.atk <= 0 && Math.random() < d.aggro * 0.9) { f.dir = dir; I.x = 0; f.press('atk'); return; }
    if (adx < 64) { I.x = -dir * 0.8; if (f.grounded && Math.random() < 0.12) f.press('jump'); }
    else if (adx > 200) I.x = dir;
    else I.x = this.mode === 'rush' ? dir : this.mode === 'toy' ? 0 : this.strafe * 0.5;
    if (f.grounded && Math.random() < 0.05) f.press('jump');
  }
}
