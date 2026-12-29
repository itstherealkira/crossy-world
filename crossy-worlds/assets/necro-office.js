/*
 * Necro: Night Shift at Twilight Pizzeria
 * ------------------------------------------------------------
 * A night-guard survival map for Crossy Worlds (spooky animatronic-pizzeria style).
 * Opened from the Necro card in the character grid, which fires
 * `window.dispatchEvent(new CustomEvent("necro:open"))`.
 *
 * - Necro sits in the security office from 12 AM to 6 AM (90 seconds per night).
 * - He has two doors, two door lights, a vent hatch and a camera tablet. Everything drains power.
 * - Four original animatronics walk towards the office:
 *     Bolt   (rusty robot dog)        → west hall → left door
 *     Mira   (porcelain ballerina)    → east hall → right door
 *     Knars  (cymbal jester monkey)   → workshop → vent      (from night 2)
 *     Shade  (shadow puppet)          → either door, fast    (from night 3)
 * - You only win after surviving all 5 nights; every night the animatronics are more active,
 *   move faster, attack sooner and the office uses more power.
 * - Necro's 2 special skills (necromancer powers):
 *     Q  Soul Chain   – a chain of souls drags the animatronic closest to the office back to its start.
 *     E  Death Vigil  – spirits guard the office: all animatronics freeze for 8 s and no power is used.
 * - Watching The Shade on camera keeps it frozen in place (it hates being watched).
 * - Shining the light on an animatronic at the door gives a flash + sting so you know to close it.
 * - After winning all 5 nights the bonus "Night of the Dead" (night 6) unlocks: everyone at maximum.
 */
(() => {
  "use strict";

  window.NECRO_CARD_SVG = `
    <ellipse cx="76" cy="126" rx="40" ry="8" fill="#000" opacity=".25"/>
    <circle cx="76" cy="62" r="46" fill="#5dff9a" opacity=".12"/>
    <path d="M34 124 Q38 78 76 70 Q114 78 118 124 Z" fill="#1d2a24"/>
    <path d="M60 80 L76 112 L92 80 Z" fill="#2f4d3e"/>
    <rect x="66" y="92" width="20" height="10" rx="2" fill="#c9b458"/>
    <text x="76" y="100" font-size="7" font-weight="800" text-anchor="middle" fill="#1d2a24">GUARD</text>
    <path d="M40 60 Q40 16 76 14 Q112 16 112 60 Q112 82 76 84 Q40 82 40 60 Z" fill="#14201a"/>
    <path d="M54 56 Q54 32 76 30 Q98 32 98 56 Q98 76 76 78 Q54 76 54 56 Z" fill="#e8e2cf"/>
    <ellipse cx="67" cy="54" rx="6.5" ry="7.5" fill="#0d1410"/><ellipse cx="85" cy="54" rx="6.5" ry="7.5" fill="#0d1410"/>
    <circle cx="67" cy="55" r="2.6" fill="#5dff9a"/><circle cx="85" cy="55" r="2.6" fill="#5dff9a"/>
    <path d="M73 63 L76 67 L79 63 Z" fill="#0d1410"/>
    <path d="M64 70 H88 M68 68 V73 M72 68 V73 M76 68 V73 M80 68 V73 M84 68 V73" stroke="#0d1410" stroke-width="1.6"/>
    <circle cx="124" cy="100" r="9" fill="#ffd36a" opacity=".9"/><rect x="121" y="104" width="6" height="16" fill="#e8e2cf"/>
    <path d="M22 98 l6 -10 l6 10 z" fill="#5dff9a" opacity=".6"/>
  `;

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  const VW = 1000, VH = 600;
  const HOUR = 15; // seconds per in-game hour → 90 s per night
  const NIGHTS = 5;
  const BONUS = 6; // Night of the Dead: unlocked after surviving all 5 nights

  // ---------- Night difficulty ----------
  // AI level 0–20: chance per movement opportunity is ai / 20.
  const NIGHT = [
    null,
    { ai: { bolt: 4, mira: 3, knars: 0, schim: 0 }, step: 5.2, wait: 7.5, drain: 0.12, call: "Hello, new night guard! Take it easy tonight: Bolt and Mira sometimes wander around. Use the lights to see who is standing at the door." },
    { ai: { bolt: 7, mira: 6, knars: 4, schim: 0 }, step: 4.7, wait: 6.4, drain: 0.15, call: "Night 2. Hear that rattling in the vent? That's Knars. Close the hatch in time!" },
    { ai: { bolt: 10, mira: 9, knars: 7, schim: 5 }, step: 4.2, wait: 5.4, drain: 0.18, call: "Night 3. Now there's a shadow roaming around too... The Shade picks its own door. Stay sharp." },
    { ai: { bolt: 13, mira: 12, knars: 10, schim: 9 }, step: 3.8, wait: 4.6, drain: 0.21, call: "Night 4. They're getting restless. Save your power and use your skills wisely." },
    { ai: { bolt: 17, mira: 16, knars: 14, schim: 13 }, step: 3.3, wait: 3.8, drain: 0.25, call: "Night 5. The final night. Survive this one and you're free. Good luck, Necro..." },
    { ai: { bolt: 20, mira: 20, knars: 18, schim: 18 }, step: 3.0, wait: 3.3, drain: 0.27, call: "Night of the Dead... The spirits of the pizzeria are awake. Everyone is at full strength. Only a true necromancer survives this." },
  ];
  const HOUR_CALLS = [
    null,
    "1 AM. Check the cameras now and then. Do you remember who is where?",
    "2 AM. Hear footsteps? Shine the light before you close a door.",
    "3 AM. Halfway there! The Shade stays put as long as you watch it on camera.",
    "4 AM. Watch your power. Death Vigil (E) uses no power while it's active.",
    "5 AM. One more hour. Hang in there, Necro!",
  ];

  const ROOMS = {
    podium: { name: "Stage", cam: "1A", mx: 500, my: 70 },
    backstage: { name: "Backstage", cam: "1C", mx: 640, my: 70 },
    eetzaal: { name: "Dining Hall", cam: "1B", mx: 500, my: 150 },
    westgang: { name: "West Hall", cam: "2A", mx: 400, my: 230 },
    westhoek: { name: "West Corner", cam: "2B", mx: 400, my: 310 },
    oostgang: { name: "East Hall", cam: "4A", mx: 600, my: 230 },
    oosthoek: { name: "East Corner", cam: "4B", mx: 600, my: 310 },
    opslag: { name: "Storage Room", cam: "5", mx: 330, my: 120 },
    werkplaats: { name: "Workshop", cam: "6", mx: 300, my: 210 },
    ventilatie: { name: "Vent", cam: "7", mx: 500, my: 300 },
  };
  const CAM_ORDER = ["podium", "eetzaal", "backstage", "westgang", "westhoek", "oostgang", "oosthoek", "opslag", "werkplaats", "ventilatie"];

  const ANIMS = {
    bolt: { name: "Bolt", what: "the rusty robot dog", door: "L", path: ["podium", "eetzaal", "westgang", "westhoek"] },
    mira: { name: "Mira", what: "the porcelain ballerina", door: "R", path: ["podium", "eetzaal", "oostgang", "oosthoek"] },
    knars: { name: "Knars", what: "the cymbal-clashing jester", door: "V", path: ["opslag", "werkplaats", "ventilatie"] },
    schim: { name: "The Shade", what: "the shadow puppet", door: "L", path: ["backstage", "eetzaal", "westgang", "westhoek"] },
  };
  const schimPath = (side) => (side === "L" ? ["backstage", "eetzaal", "westgang", "westhoek"] : ["backstage", "eetzaal", "oostgang", "oosthoek"]);

  const SKILLS = {
    chain: { key: "Q", name: "Soul Chain", cd: 30 },
    vigil: { key: "E", name: "Death Vigil", cd: 55, dur: 8 },
  };

  const DOOR_NAME = { L: "left door", R: "right door", V: "vent hatch" };
  const TIPS = {
    bolt: "Bolt always comes through the west hall to the left door. Shine your left light (Z).",
    mira: "Mira dances through the east hall to the right door. Shine your right light (C).",
    knars: "Hear rattling in the vent? Close the hatch (W) when Knars is on camera 7.",
    schim: "Watch The Shade on camera: as long as you're looking, it won't move.",
  };

  // ---------- Game ----------
  class NecroGame {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector("canvas");
      this.ctx = this.canvas.getContext("2d");
      this.mode = "intro"; // intro | playing | paused | scare | nightdone | over | win
      this.unlocked = clamp(Number(lsGet("cw-necro-night")) || 1, 1, NIGHTS);
      this.won = lsGet("cw-necro-won") === "1";
      this.bonusWon = lsGet("cw-necro-bonus") === "1";
      this.night = this.unlocked;
      this.reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      this.hit = [];
      this.bind();
      this.resize();
      this.reset();
      this.renderNightPicker();
      this.last = performance.now();
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
    }

    reset() {
      const N = NIGHT[this.night];
      this.t = 0;
      this.power = 100;
      this.doors = { L: false, R: false, V: false };
      this.doorAnim = { L: 0, R: 0, V: 0 };
      this.lights = { L: 0, R: 0 }; // seconds remaining
      this.cam = false;
      this.camAnim = 0;
      this.camSel = "podium";
      this.glitch = 0;
      this.powerOut = false;
      this.powerOutT = 0;
      this.freeze = 0;
      this.chainFx = null;
      this.skill = { chain: 0, vigil: 0 };
      this.msg = { text: N.call, t: 0, dur: 7 };
      this.flash = 0;
      this.scare = null;
      this.time = 0;
      this.hour = 0;
      this.stats = { blocks: 0, skills: 0, cams: 0 };
      this.anims = Object.keys(ANIMS).map((id, i) => {
        const side = Math.random() < 0.5 ? "L" : "R";
        return {
          id, idx: 0, timer: N.step + i * 0.9 + rand(0, 1.5), doorT: 0,
          side: id === "schim" ? side : ANIMS[id].door,
          path: id === "schim" ? schimPath(side) : ANIMS[id].path,
          ai: N.ai[id],
          seen: false, watched: 0,
        };
      });
      this.ui();
    }

    // ----- Input -----
    bind() {
      this.onKey = (e) => {
        if (!this.root.isConnected) return;
        e.stopImmediatePropagation();
        if (e.type !== "keydown") return;
        const k = (e.key || "").toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
        if (k === "escape" || k === "p") {
          if (this.mode === "playing") this.setMode("paused");
          else if (this.mode === "paused") this.setMode("playing");
          return;
        }
        if (k === "enter" && (this.mode === "intro" || this.mode === "over")) return this.start();
        if (k === "enter" && this.mode === "nightdone") return this.nextNight();
        if (this.mode !== "playing" || e.repeat) return;
        if (k === "a" || k === "arrowleft") this.toggleDoor("L");
        else if (k === "d" || k === "arrowright") this.toggleDoor("R");
        else if (k === "w" || k === "arrowup") this.toggleDoor("V");
        else if (k === "z") this.toggleLight("L");
        else if (k === "c" || k === "x") this.toggleLight("R");
        else if (k === "s" || k === " " || k === "arrowdown") this.toggleCam();
        else if (k === "q") this.castChain();
        else if (k === "e") this.castVigil();
        else if (/^[0-9]$/.test(k) && this.cam) {
          const i = k === "0" ? 9 : Number(k) - 1;
          if (CAM_ORDER[i]) this.selectCam(CAM_ORDER[i]);
        }
      };
      window.addEventListener("keydown", this.onKey, true);
      window.addEventListener("keyup", this.onKey, true);
      this.onResize = () => this.resize();
      window.addEventListener("resize", this.onResize);
      this.onBlur = () => { if (this.mode === "playing") this.setMode("paused"); };
      window.addEventListener("blur", this.onBlur);
      this.onVis = () => { if (document.hidden && this.mode === "playing") this.setMode("paused"); };
      document.addEventListener("visibilitychange", this.onVis);
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.mode !== "playing") return;
        const r = this.canvas.getBoundingClientRect();
        const vx = (e.clientX - r.left - this.ox) / this.sc;
        const vy = (e.clientY - r.top - this.oy) / this.sc;
        for (let i = this.hit.length - 1; i >= 0; i--) {
          const h = this.hit[i];
          if (vx >= h.x && vx <= h.x + h.w && vy >= h.y && vy <= h.y + h.h) { h.fn(); break; }
        }
      });
      const $ = (s) => this.root.querySelectorAll(s);
      $("[data-act=start]").forEach((b) => b.addEventListener("click", () => this.start()));
      $("[data-act=next]").forEach((b) => b.addEventListener("click", () => this.nextNight()));
      $("[data-act=retry]").forEach((b) => b.addEventListener("click", () => this.start()));
      $("[data-act=resume]").forEach((b) => b.addEventListener("click", () => this.setMode("playing")));
      $("[data-act=pause]").forEach((b) => b.addEventListener("click", () => {
        if (this.mode === "playing") this.setMode("paused"); else if (this.mode === "paused") this.setMode("playing");
      }));
      $("[data-act=bonus]").forEach((b) => b.addEventListener("click", () => { this.night = BONUS; this.start(); }));
      $("[data-act=restart5]").forEach((b) => b.addEventListener("click", () => { this.night = 1; this.renderNightPicker(); this.setMode("intro"); }));
      $("[data-act=close]").forEach((b) => b.addEventListener("click", () => closeNecro()));
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("keydown", this.onKey, true);
      window.removeEventListener("keyup", this.onKey, true);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("blur", this.onBlur);
      document.removeEventListener("visibilitychange", this.onVis);
      this.stopHum();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.root.clientWidth, h = this.root.clientHeight;
      this.w = w; this.h = h; this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.sc = Math.min(w / VW, h / VH);
      this.ox = (w - VW * this.sc) / 2;
      this.oy = (h - VH * this.sc) / 2;
    }

    renderNightPicker() {
      const box = this.root.querySelector("[data-nights]");
      if (!box) return;
      box.innerHTML = "";
      for (let n = 1; n <= BONUS; n++) {
        const bonus = n === BONUS, locked = bonus ? !this.won : n > this.unlocked;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "nk-night" + (bonus ? " is-bonus" : "") + (n === this.night ? " is-on" : "");
        b.disabled = locked;
        b.title = bonus ? (locked ? "Win all 5 nights first" : "Night of the Dead: everyone at full strength") : `Night ${n}`;
        b.innerHTML = bonus ? `<b>☠</b><small>${locked ? "🔒" : "bonus"}</small>` : `<b>${n}</b><small>${locked ? "🔒" : "night"}</small>`;
        b.addEventListener("click", () => { this.night = n; this.renderNightPicker(); });
        box.appendChild(b);
      }
      const best = this.root.querySelector("[data-progress]");
      if (best) best.textContent = this.bonusWon ? "☠ You even survived the Night of the Dead!" : this.won ? "★ You survived all 5 nights! The Night of the Dead is now unlocked." : `Reached: night ${this.unlocked} of ${NIGHTS}`;
    }

    start() {
      this.reset();
      this.setMode("playing");
      this.startHum();
      this.sfx("start");
    }

    nextNight() {
      if (this.night < NIGHTS) this.night++;
      else if (this.night === NIGHTS && this.won) this.night = BONUS;
      this.start();
    }

    setMode(m) {
      this.mode = m;
      this.root.dataset.mode = m;
      if (m !== "playing") this.cam = this.cam && m === "paused";
      if (m === "over" || m === "win" || m === "nightdone" || m === "intro") this.stopHum();
      if (m === "intro") this.renderNightPicker();
      this.ui();
    }

    // ----- Office actions -----
    toggleDoor(d) {
      if (this.powerOut) return this.sfx("deny");
      this.doors[d] = !this.doors[d];
      this.sfx("door");
    }
    toggleLight(d) {
      if (this.powerOut) return this.sfx("deny");
      this.lights[d] = this.lights[d] > 0 ? 0 : 3.5;
      if (this.lights[d] > 0) this.sfx("light");
    }
    toggleCam() {
      if (this.powerOut) return this.sfx("deny");
      this.cam = !this.cam;
      if (this.cam) this.stats.cams++;
      this.glitch = 0.25;
      this.sfx("cam");
    }
    selectCam(id) {
      this.camSel = id;
      this.glitch = 0.3;
      this.sfx("blip");
    }

    castChain() {
      if (this.skill.chain > 0) return this.sfx("deny");
      // The animatronic closest to the office (furthest along its path)
      let best = null, prog = 0;
      for (const a of this.anims) {
        if (a.ai <= 0) continue;
        const pr = a.idx / a.path.length;
        if (a.idx > 0 && pr > prog) { prog = pr; best = a; }
      }
      if (!best) { this.say("Soul Chain: there's no one nearby to drag back."); return this.sfx("deny"); }
      const from = best.idx >= best.path.length ? DOOR_NAME[best.side] : ROOMS[best.path[best.idx]].name;
      best.idx = 0;
      best.doorT = 0;
      best.seen = false;
      best.timer = NIGHT[this.night].step * 1.5;
      this.skill.chain = SKILLS.chain.cd;
      this.stats.skills++;
      this.chainFx = { t: 0, side: best.side };
      this.say(`SOUL CHAIN! ${ANIMS[best.id].name} is dragged from the ${from.toLowerCase()} back to the ${ROOMS[best.path[0]].name.toLowerCase()}.`);
      this.sfx("chain");
    }

    castVigil() {
      if (this.skill.vigil > 0) return this.sfx("deny");
      this.freeze = SKILLS.vigil.dur;
      this.skill.vigil = SKILLS.vigil.cd;
      this.stats.skills++;
      this.say("DEATH VIGIL! The spirits guard the office: everything freezes for 8 seconds and you use no power.");
      this.sfx("vigil");
    }

    say(text) { this.msg = { text, t: 0, dur: 4.5 }; }

    // ----- Simulation -----
    loop(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.time += dt;
      if (this.mode === "playing") this.update(dt);
      if (this.mode === "scare") {
        this.scare.t += dt;
        if (this.scare.t > 1.6) this.lose();
      }
      this.draw();
      this.raf = requestAnimationFrame(this.loop);
    }

    update(dt) {
      const N = NIGHT[this.night];
      this.t += dt;
      if (this.msg) { this.msg.t += dt; if (this.msg.t > this.msg.dur) this.msg = null; }
      this.glitch = Math.max(0, this.glitch - dt);
      this.flash = Math.max(0, this.flash - dt);
      for (const k of ["chain", "vigil"]) this.skill[k] = Math.max(0, this.skill[k] - dt);
      if (this.chainFx) { this.chainFx.t += dt; if (this.chainFx.t > 1.2) this.chainFx = null; }
      for (const d of ["L", "R"]) this.lights[d] = Math.max(0, this.lights[d] - dt);
      for (const d of ["L", "R", "V"]) this.doorAnim[d] += ((this.doors[d] ? 1 : 0) - this.doorAnim[d]) * Math.min(1, dt * 12);
      this.camAnim += ((this.cam ? 1 : 0) - this.camAnim) * Math.min(1, dt * 10);

      // 6 AM: night survived
      if (this.t >= HOUR * 6) return this.surviveNight();
      const hr = Math.floor(this.t / HOUR);
      if (hr > this.hour) {
        this.hour = hr;
        if (HOUR_CALLS[hr]) this.say(HOUR_CALLS[hr]);
        this.sfx("hour");
      }

      // Light reveals who is standing at the door: flash + sting the first time
      for (const a of this.anims) {
        if (a.ai <= 0 || a.seen || a.idx < a.path.length || a.side === "V") continue;
        if (this.lights[a.side] > 0 && !this.powerOut) {
          a.seen = true;
          this.flash = 0.35;
          this.sfx("sting");
          this.say(`${ANIMS[a.id].name} is at the ${DOOR_NAME[a.side]}! Close it!`);
        }
      }

      const frozen = this.freeze > 0;
      if (frozen) this.freeze -= dt;

      // Power
      if (!this.powerOut && !frozen) {
        let use = N.drain;
        use += (this.doors.L ? 0.32 : 0) + (this.doors.R ? 0.32 : 0) + (this.doors.V ? 0.26 : 0);
        use += (this.lights.L > 0 ? 0.24 : 0) + (this.lights.R > 0 ? 0.24 : 0);
        use += this.cam ? 0.16 : 0;
        this.power -= use * dt;
        if (this.power <= 0) {
          this.power = 0;
          this.powerOut = true;
          this.powerOutT = rand(7, 14);
          this.doors = { L: false, R: false, V: false };
          this.lights = { L: 0, R: 0 };
          this.cam = false;
          this.say("POWER OUTAGE! Everything shuts down... hold out until 6 AM!");
          this.sfx("powerdown");
          this.stopHum();
        }
      }
      if (this.powerOut && !frozen) {
        this.powerOutT -= dt;
        if (this.powerOutT <= 0) {
          const act = this.anims.filter((a) => a.ai > 0);
          return this.jumpscare(act.length ? act[Math.floor(Math.random() * act.length)].id : "bolt");
        }
      }
      if (frozen) return;

      // Animatronics
      for (const a of this.anims) {
        if (a.ai <= 0) continue;
        const atDoor = a.idx >= a.path.length;
        if (atDoor) {
          a.doorT -= dt;
          if (a.doorT <= 0) {
            if (this.doors[a.side] && !this.powerOut) {
              // Blocked: it gives up and walks back
              a.idx = Math.random() < 0.5 ? 0 : 1;
              a.timer = N.step + rand(0, 2);
              if (a.id === "schim") { a.side = Math.random() < 0.5 ? "L" : "R"; a.path = schimPath(a.side); a.idx = Math.min(a.idx, 1); }
              this.power = Math.max(0, this.power - 1);
              this.stats.blocks++;
              a.seen = false;
              this.sfx("bonk");
            } else return this.jumpscare(a.id);
          }
          continue;
        }
        // The Shade hates being watched: it does not move while you look at its room on camera
        if (a.id === "schim" && this.cam && this.camSel === a.path[a.idx]) { a.watched += dt; continue; }
        a.timer -= dt;
        if (a.timer > 0) continue;
        a.timer = N.step * (a.id === "schim" ? 0.75 : 1) * rand(0.85, 1.15);
        if (Math.random() * 20 >= a.ai) continue;
        const leaving = a.path[a.idx];
        a.idx++;
        if (this.cam && (this.camSel === leaving || this.camSel === a.path[a.idx])) this.glitch = 0.7;
        if (a.idx >= a.path.length) {
          a.doorT = N.wait * (a.id === "schim" ? 0.8 : 1);
          this.sfx(a.side === "V" ? "vent" : "step");
        } else if (a.idx === a.path.length - 1) this.sfx(a.side === "V" ? "vent" : "step");
      }
      this.uiT = (this.uiT || 0) - dt;
      if (this.uiT <= 0) { this.uiT = 0.25; this.ui(); }
    }

    jumpscare(id) {
      this.cam = false;
      this.scare = { id, t: 0 };
      this.setMode("scare");
      this.sfx("scare");
    }

    lose() {
      const id = this.scare?.id || "bolt";
      const el = this.root.querySelector("[data-over-text]");
      if (el) el.textContent = `${ANIMS[id].name}, ${ANIMS[id].what}, caught Necro on ${this.nightName()} at ${this.clock()}. Tip: ${TIPS[id]}`;
      this.fillStats();
      this.setMode("over");
    }

    surviveNight() {
      this.sfx("chime");
      this.fillStats();
      if (this.night === BONUS) {
        this.bonusWon = true;
        lsSet("cw-necro-bonus", "1");
        const w = this.root.querySelector("[data-win-text]");
        if (w) w.textContent = "Not even the Night of the Dead could break Necro. He is the undisputed king of the night shift!";
        this.setMode("win");
        return;
      }
      if (this.night >= NIGHTS) {
        const w = this.root.querySelector("[data-win-text]");
        if (w) w.textContent = "Necro has defeated the animatronics of Twilight Pizzeria. His soul is free and the pizzeria can reopen… for now. Dare to face the Night of the Dead?";
        this.won = true;
        lsSet("cw-necro-won", "1");
        this.unlocked = NIGHTS;
        lsSet("cw-necro-night", String(NIGHTS));
        this.setMode("win");
        return;
      }
      this.unlocked = Math.max(this.unlocked, this.night + 1);
      lsSet("cw-necro-night", String(this.unlocked));
      const el = this.root.querySelector("[data-done-text]");
      if (el) el.textContent = `Night ${this.night} survived with ${Math.round(this.power)}% power left. Night ${this.night + 1} will be even harder...`;
      this.setMode("nightdone");
    }

    nightName() { return this.night === BONUS ? "the Night of the Dead" : `night ${this.night}`; }

    fillStats() {
      const html = `<div><b>${Math.round(this.power)}%</b><span>power left</span></div><div><b>${this.stats.blocks}</b><span>blocked</span></div><div><b>${this.stats.skills}</b><span>skills used</span></div><div><b>${this.stats.cams}</b><span>camera checks</span></div>`;
      this.root.querySelectorAll("[data-stats]").forEach((el) => (el.innerHTML = html));
    }

    clock() {
      const h = Math.floor(this.t / HOUR);
      return h === 0 ? "12 AM" : `${h} AM`;
    }

    ui() {
      const $ = (s) => this.root.querySelector(s);
      $("[data-night-label]").textContent = this.night === BONUS ? "Night of the Dead" : `Night ${this.night}`;
      $("[data-act=pause]").textContent = this.mode === "paused" ? "Resume" : "Pause";
    }

    // ----- Audio -----
    ac() {
      try {
        this._ac ||= new AudioContext();
        if (this._ac.state === "suspended") this._ac.resume();
        return this._ac;
      } catch { return null; }
    }
    startHum() {
      const ac = this.ac();
      if (!ac || this.hum) return;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sawtooth"; o.frequency.value = 55;
      g.gain.value = 0.012;
      o.connect(g).connect(ac.destination);
      o.start();
      this.hum = { o, g };
    }
    stopHum() {
      if (!this.hum) return;
      try { this.hum.o.stop(); } catch {}
      this.hum = null;
    }
    sfx(kind) {
      const ac = this.ac();
      if (!ac) return;
      const now = ac.currentTime;
      const tone = (f0, f1, dur, vol, type, delay = 0) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, now + delay);
        o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now + delay + dur);
        g.gain.setValueAtTime(vol, now + delay);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        o.connect(g).connect(ac.destination);
        o.start(now + delay); o.stop(now + delay + dur + 0.02);
      };
      const noise = (dur, vol) => {
        const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const s = ac.createBufferSource(), g = ac.createGain();
        s.buffer = buf; g.gain.value = vol;
        s.connect(g).connect(ac.destination); s.start(now);
      };
      try {
        if (kind === "door") { tone(140, 60, 0.25, 0.08, "square"); noise(0.15, 0.05); }
        else if (kind === "light") tone(900, 880, 0.08, 0.03, "square");
        else if (kind === "cam") tone(500, 1200, 0.1, 0.03, "triangle");
        else if (kind === "blip") { tone(1400, 1400, 0.04, 0.02, "square"); noise(0.08, 0.03); }
        else if (kind === "deny") tone(200, 150, 0.15, 0.04, "square");
        else if (kind === "step") { tone(80, 50, 0.15, 0.07, "sine"); tone(80, 50, 0.15, 0.06, "sine", 0.45); }
        else if (kind === "vent") { noise(0.5, 0.06); tone(300, 200, 0.3, 0.02, "square", 0.1); }
        else if (kind === "bonk") { tone(110, 50, 0.3, 0.12, "square"); noise(0.2, 0.08); }
        else if (kind === "scare") { noise(1.4, 0.3); tone(600, 90, 1.3, 0.16, "sawtooth"); tone(420, 1200, 1.0, 0.1, "square"); }
        else if (kind === "chime") [0, 0.35, 0.7, 1.05, 1.6].forEach((dl, i) => tone([784, 659, 523, 659, 1047][i], [784, 659, 523, 659, 1047][i], 0.6, 0.07, "triangle", dl));
        else if (kind === "chain") { tone(220, 880, 0.5, 0.06, "sawtooth"); noise(0.4, 0.05); }
        else if (kind === "vigil") { tone(110, 440, 1.2, 0.06, "sine"); tone(165, 660, 1.2, 0.04, "triangle"); }
        else if (kind === "powerdown") tone(400, 30, 1.6, 0.1, "sawtooth");
        else if (kind === "start") tone(330, 660, 0.3, 0.03, "triangle");
        else if (kind === "hour") { tone(523, 523, 0.5, 0.04, "triangle"); tone(392, 392, 0.6, 0.035, "triangle", 0.4); }
        else if (kind === "sting") { tone(1200, 300, 0.45, 0.08, "sawtooth"); noise(0.3, 0.07); }
      } catch {}
    }

    // ----- Rendering -----
    draw() {
      const c = this.ctx;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.fillStyle = "#050806";
      c.fillRect(0, 0, this.w, this.h);
      c.save();
      c.translate(this.ox, this.oy);
      c.scale(this.sc, this.sc);
      c.beginPath(); c.rect(0, 0, VW, VH); c.clip();
      this.hit = [];
      if (this.mode === "scare") this.drawScare(c);
      else {
        this.drawOffice(c);
        if (this.camAnim > 0.02) this.drawCams(c);
        this.drawHud(c);
      }
      c.restore();
    }

    btn(x, y, w, h, fn) { this.hit.push({ x, y, w, h, fn }); }

    drawOffice(c) {
      const t = this.time, dark = this.powerOut;
      // Back wall
      const g = c.createLinearGradient(0, 0, 0, VH);
      g.addColorStop(0, dark ? "#050605" : "#1a2420");
      g.addColorStop(0.65, dark ? "#070807" : "#26302a");
      g.addColorStop(0.66, dark ? "#030303" : "#141614");
      g.addColorStop(1, dark ? "#020202" : "#0c0d0c");
      c.fillStyle = g; c.fillRect(0, 0, VW, VH);
      // Checkered stripe
      for (let i = 0; i < 40; i++) {
        c.fillStyle = i % 2 ? (dark ? "#0a0a0a" : "#d8d2bf") : (dark ? "#050505" : "#1d1d1d");
        c.fillRect(200 + i * 15, 330, 15, 14);
      }
      if (!dark) {
        // Posters
        this.poster(c, 270, 120, "#c84b3a", "PARTY!", "bolt");
        this.poster(c, 650, 110, "#c9b458", "SMILE!", "mira");
        // Kid drawings
        c.fillStyle = "#f2ecd8"; c.fillRect(380, 245, 50, 40); c.fillRect(570, 250, 44, 36);
        c.strokeStyle = "#3a6bd0"; c.lineWidth = 2; c.beginPath(); c.arc(405, 263, 10, 0, TAU); c.stroke();
        c.strokeStyle = "#d04a3a"; c.beginPath(); c.moveTo(578, 278); c.lineTo(590, 258); c.lineTo(604, 278); c.stroke();
      }
      // Vent (back wall)
      this.drawVent(c, 440, 135, 120, 80);
      // Doorways
      this.drawDoorway(c, "L", 40, 110, 165, 420);
      this.drawDoorway(c, "R", 795, 110, 165, 420);
      // Desk
      c.fillStyle = dark ? "#0b0a08" : "#4a3a2a"; c.fillRect(250, 430, 500, 30);
      c.fillStyle = dark ? "#070605" : "#33281d"; c.fillRect(270, 460, 460, 140);
      // Monitor
      c.fillStyle = "#1b1d1b"; c.fillRect(330, 350, 130, 85);
      c.fillStyle = dark ? "#020302" : `rgba(60,160,110,${0.5 + 0.1 * Math.sin(t * 3)})`; c.fillRect(338, 358, 114, 66);
      if (!dark) { c.fillStyle = "#b6ffd6"; c.font = "700 11px monospace"; c.fillText("SECURITY v1.9", 346, 376); c.fillText(`POWER ${Math.round(this.power)}%`, 346, 394); }
      // Fan
      c.save(); c.translate(560, 395);
      c.fillStyle = "#2c2f2c"; c.fillRect(-6, 10, 12, 30); c.fillRect(-22, 36, 44, 6);
      c.strokeStyle = "#555"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.stroke();
      c.rotate(dark ? 0 : t * 18);
      c.fillStyle = "#6a6e6a";
      for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.ellipse(0, -12, 6, 12, 0, 0, TAU); c.fill(); }
      c.restore();
      // Necro's skull candle and soul book
      c.fillStyle = "#e8e2cf"; c.beginPath(); c.arc(660, 412, 14, 0, TAU); c.fill(); c.fillRect(652, 418, 16, 10);
      c.fillStyle = "#0d1410"; c.beginPath(); c.arc(655, 410, 3.5, 0, TAU); c.arc(665, 410, 3.5, 0, TAU); c.fill();
      c.fillStyle = "#e8e2cf"; c.fillRect(657, 382, 6, 18);
      const fl = 1 + Math.sin(t * 11) * 0.15;
      c.fillStyle = this.freeze > 0 ? "#5dff9a" : "#ffd36a";
      c.beginPath(); c.ellipse(660, 376, 4 * fl, 8 * fl, 0, 0, TAU); c.fill();
      c.fillStyle = "#2f1f3a"; c.fillRect(480, 410, 56, 20); c.fillStyle = "#5dff9a"; c.fillRect(484, 418, 48, 2);
      // Door controls
      this.drawControls(c, "L", 212, 230);
      this.drawControls(c, "R", 752, 230);
      // Vent button
      const vOn = this.doors.V;
      c.fillStyle = "#222"; c.fillRect(470, 222, 60, 26);
      c.fillStyle = vOn ? "#ff5d4a" : "#5a1f1a"; c.fillRect(474, 226, 52, 18);
      c.fillStyle = "#fff"; c.font = "800 10px sans-serif"; c.textAlign = "center"; c.fillText("HATCH (W)", 500, 239); c.textAlign = "left";
      this.btn(440, 135, 120, 115, () => this.toggleDoor("V"));
      // Darkness vignette
      const vg = c.createRadialGradient(500, 330, 120, 500, 330, 620);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${dark ? 0.9 : 0.65})`);
      c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
      if (dark) {
        // Glowing eyes appear in the dark before the power-out attack
        if (this.powerOutT < 4 && Math.sin(t * 6) > -0.3) {
          c.fillStyle = "#ff3a2a"; c.shadowColor = "#ff3a2a"; c.shadowBlur = 14;
          c.beginPath(); c.arc(110, 300, 5, 0, TAU); c.arc(140, 300, 5, 0, TAU); c.fill(); c.shadowBlur = 0;
        }
      }
      // Death Vigil: green spirits
      if (this.freeze > 0) {
        c.save();
        c.fillStyle = `rgba(60,255,150,${0.08 + 0.04 * Math.sin(t * 4)})`; c.fillRect(0, 0, VW, VH);
        for (let i = 0; i < 6; i++) {
          const a = t * 0.8 + (i * TAU) / 6, x = 500 + Math.cos(a) * 380, y = 300 + Math.sin(a) * 150;
          c.globalAlpha = 0.55;
          c.fillStyle = "#a8ffcf";
          c.beginPath(); c.arc(x, y, 16, Math.PI, 0); c.lineTo(x + 16, y + 22);
          for (let k = 0; k < 4; k++) c.lineTo(x + 16 - (k + 1) * 8, y + (k % 2 ? 22 : 14));
          c.closePath(); c.fill();
          c.fillStyle = "#0d1410"; c.beginPath(); c.arc(x - 5, y - 2, 3, 0, TAU); c.arc(x + 5, y - 2, 3, 0, TAU); c.fill();
        }
        c.restore();
      }
      if (this.chainFx) {
        const k = this.chainFx.t / 1.2, x = this.chainFx.side === "R" ? 880 : this.chainFx.side === "V" ? 500 : 120;
        c.save(); c.globalAlpha = 1 - k; c.strokeStyle = "#5dff9a"; c.lineWidth = 6; c.setLineDash([14, 8]);
        c.shadowColor = "#5dff9a"; c.shadowBlur = 16;
        c.beginPath(); c.moveTo(500, 520); c.quadraticCurveTo((x + 500) / 2, 200, x, 300 - k * 200); c.stroke();
        c.restore();
      }
    }

    poster(c, x, y, col, text, who) {
      c.fillStyle = "#e9e1c8"; c.fillRect(x, y, 80, 105);
      c.fillStyle = col; c.fillRect(x + 4, y + 4, 72, 80);
      c.save(); c.beginPath(); c.rect(x + 4, y + 4, 72, 80); c.clip();
      this.drawAnim(c, who, x + 40, y + 150, 0.32, 1);
      c.restore();
      c.fillStyle = "#1a1a1a"; c.font = "800 13px sans-serif"; c.textAlign = "center"; c.fillText(text, x + 40, y + 99); c.textAlign = "left";
    }

    drawVent(c, x, y, w, h) {
      const knars = this.anims.find((a) => a.id === "knars");
      const near = knars && knars.ai > 0 && knars.idx >= knars.path.length - 1;
      const at = knars && knars.ai > 0 && knars.idx >= knars.path.length;
      const shake = near && !this.reduced && this.freeze <= 0 ? Math.sin(this.time * 40) * 1.5 : 0;
      c.fillStyle = "#0a0b0a"; c.fillRect(x, y, w, h);
      if (at && !this.doors.V) {
        c.fillStyle = "#ffe36a"; c.shadowColor = "#ffe36a"; c.shadowBlur = 12;
        c.beginPath(); c.arc(x + w / 2 - 16, y + h / 2, 6, 0, TAU); c.arc(x + w / 2 + 16, y + h / 2, 6, 0, TAU); c.fill(); c.shadowBlur = 0;
        c.strokeStyle = "#ffe36a"; c.lineWidth = 2; c.beginPath(); c.arc(x + w / 2, y + h / 2 + 10, 18, 0.2, Math.PI - 0.2); c.stroke();
      }
      c.strokeStyle = "#4d544e"; c.lineWidth = 4;
      for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + 6 + shake, y + (i * h) / 6); c.lineTo(x + w - 6 + shake, y + (i * h) / 6); c.stroke(); }
      c.strokeStyle = "#6b736c"; c.lineWidth = 5; c.strokeRect(x, y, w, h);
      const k = this.doorAnim.V;
      if (k > 0.01) {
        c.fillStyle = "#59605a"; c.fillRect(x, y, w, h * k);
        c.fillStyle = "#c9b458";
        for (let i = 0; i < 6; i++) c.fillRect(x + i * 20 + 4, y + h * k - 10, 10, 6);
      }
    }

    drawDoorway(c, side, x, y, w, h) {
      const dark = this.powerOut;
      const lit = this.lights[side] > 0 && !dark;
      c.fillStyle = "#020302"; c.fillRect(x, y, w, h);
      if (lit) {
        const g = c.createRadialGradient(x + w / 2, y + h * 0.6, 20, x + w / 2, y + h * 0.6, h * 0.7);
        g.addColorStop(0, "rgba(255,240,190,.65)"); g.addColorStop(1, "rgba(255,240,190,.04)");
        c.fillStyle = g; c.fillRect(x, y, w, h);
        c.fillStyle = "rgba(90,80,60,.6)"; c.fillRect(x, y + h - 40, w, 40);
        const here = this.anims.filter((a) => a.ai > 0 && a.side === side && a.idx >= a.path.length);
        here.forEach((a, i) => this.drawAnim(c, a.id, x + w / 2 + (i ? 30 : 0) * (side === "L" ? 1 : -1), y + h + 10, 1.05, 1));
      }
      // Frame
      c.strokeStyle = dark ? "#111" : "#3b443e"; c.lineWidth = 10; c.strokeRect(x, y, w, h);
      // Shutter
      const k = this.doorAnim[side];
      if (k > 0.01) {
        c.fillStyle = "#4f5650"; c.fillRect(x + 5, y + 5, w - 10, (h - 10) * k);
        c.strokeStyle = "#3a403b"; c.lineWidth = 3;
        for (let yy = y + 30; yy < y + (h - 10) * k; yy += 32) { c.beginPath(); c.moveTo(x + 5, yy); c.lineTo(x + w - 5, yy); c.stroke(); }
        c.fillStyle = "#c9b458";
        for (let i = 0; i < 6; i++) c.fillRect(x + 10 + i * 26, y + (h - 10) * k - 6, 14, 6);
      }
      this.btn(x, y, w, h, () => this.toggleLight(side));
    }

    drawControls(c, side, x, y) {
      c.fillStyle = "#1e211f"; c.fillRect(x, y, 36, 110);
      const door = this.doors[side], light = this.lights[side] > 0;
      c.fillStyle = door ? "#ff4a3a" : "#5a1f1a"; c.beginPath(); c.arc(x + 18, y + 28, 13, 0, TAU); c.fill();
      c.fillStyle = light ? "#fff6cf" : "#4f4b3c"; c.beginPath(); c.arc(x + 18, y + 80, 13, 0, TAU); c.fill();
      c.fillStyle = "#cfd6cf"; c.font = "800 9px sans-serif"; c.textAlign = "center";
      c.fillText("DOOR", x + 18, y + 52); c.fillText(side === "L" ? "(A)" : "(D)", x + 18, y + 62);
      c.fillText("LIGHT", x + 18, y + 104);
      c.textAlign = "left";
      this.btn(x, y, 36, 55, () => this.toggleDoor(side));
      this.btn(x, y + 55, 36, 55, () => this.toggleLight(side));
    }

    drawCams(c) {
      const k = this.camAnim;
      c.save();
      c.translate(0, (1 - k) * VH);
      c.fillStyle = "#0b0f0d"; c.fillRect(20, 20, 960, 520);
      c.strokeStyle = "#3a4a40"; c.lineWidth = 6; c.strokeRect(20, 20, 960, 520);
      // Room view
      const vx = 40, vy = 40, vw = 560, vh = 400;
      c.save(); c.beginPath(); c.rect(vx, vy, vw, vh); c.clip();
      this.drawRoom(c, this.camSel, vx, vy, vw, vh);
      // Static noise
      const n = this.reduced ? 120 : 600;
      c.fillStyle = "rgba(255,255,255,.08)";
      for (let i = 0; i < n * (0.4 + this.glitch * 3); i++) c.fillRect(vx + Math.random() * vw, vy + Math.random() * vh, 2, 2);
      if (this.glitch > 0) { c.fillStyle = `rgba(200,220,210,${this.glitch * 0.7})`; c.fillRect(vx, vy, vw, vh); }
      c.fillStyle = "rgba(0,0,0,.18)";
      for (let yy = vy; yy < vy + vh; yy += 4) c.fillRect(vx, yy, vw, 1);
      c.restore();
      c.fillStyle = "#e33"; if (Math.sin(this.time * 4) > 0) { c.beginPath(); c.arc(vx + 20, vy + 20, 6, 0, TAU); c.fill(); }
      c.fillStyle = "#d8f5e4"; c.font = "800 18px monospace";
      c.fillText(`CAM ${ROOMS[this.camSel].cam} · ${ROOMS[this.camSel].name.toUpperCase()}`, vx + 34, vy + 27);
      const schim = this.anims.find((a) => a.id === "schim");
      if (schim && schim.ai > 0 && schim.idx < schim.path.length && schim.path[schim.idx] === this.camSel) {
        c.fillStyle = "#b98cff"; c.font = "800 14px monospace"; c.fillText("THE SHADE FREEZES WHILE YOU WATCH", vx + 34, vy + vh - 16);
      }
      // Map
      c.strokeStyle = "#2e4a3c"; c.lineWidth = 3;
      c.strokeRect(640, 40, 320, 400);
      c.fillStyle = "#9fd8b8"; c.font = "800 12px monospace"; c.fillText("MAP · PICK A CAMERA (1-0)", 652, 60);
      const mapX = (mx) => 640 + (mx - 260) * 0.7, mapY = (my) => 70 + my * 0.95;
      c.strokeStyle = "#2a3d33"; c.lineWidth = 8;
      const links = [["podium", "eetzaal"], ["backstage", "eetzaal"], ["eetzaal", "westgang"], ["eetzaal", "oostgang"], ["westgang", "westhoek"], ["oostgang", "oosthoek"], ["opslag", "werkplaats"], ["werkplaats", "ventilatie"], ["opslag", "eetzaal"]];
      for (const [a, b] of links) { c.beginPath(); c.moveTo(mapX(ROOMS[a].mx), mapY(ROOMS[a].my)); c.lineTo(mapX(ROOMS[b].mx), mapY(ROOMS[b].my)); c.stroke(); }
      // Office
      c.fillStyle = "#5dff9a"; c.fillRect(mapX(500) - 24, mapY(380) - 12, 48, 24);
      c.fillStyle = "#0b0f0d"; c.font = "800 10px monospace"; c.textAlign = "center"; c.fillText("YOU", mapX(500), mapY(380) + 4);
      CAM_ORDER.forEach((id, i) => {
        const R = ROOMS[id], bx = mapX(R.mx) - 30, by = mapY(R.my) - 13;
        const on = id === this.camSel;
        c.fillStyle = on ? "#5dff9a" : "#1d2b24"; c.fillRect(bx, by, 60, 26);
        c.strokeStyle = "#5dff9a"; c.lineWidth = 1.5; c.strokeRect(bx, by, 60, 26);
        c.fillStyle = on ? "#0b0f0d" : "#cfeedd"; c.font = "800 11px monospace";
        c.fillText(`${(i + 1) % 10}·${R.cam}`, bx + 30, by + 17);
        this.btn(bx, by, 60, 26, () => this.selectCam(id));
      });
      c.textAlign = "left";
      c.restore();
    }

    drawRoom(c, id, x, y, w, h) {
      const t = this.time;
      const base = { podium: "#2a1d2e", backstage: "#1a1a22", eetzaal: "#2a2420", westgang: "#1c2420", westhoek: "#161d1a", oostgang: "#1c2024", oosthoek: "#161a1d", opslag: "#22201a", werkplaats: "#20201c", ventilatie: "#101212" }[id];
      c.fillStyle = base; c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x, y + h * 0.68, w, h * 0.32);
      if (id === "podium") {
        c.fillStyle = "#5a1f2a"; for (let i = 0; i < 8; i++) c.fillRect(x + i * 70, y, 40, h * 0.6);
        c.fillStyle = "#3a2a1f"; c.fillRect(x + 40, y + h * 0.62, w - 80, 40);
        c.fillStyle = "#c9b458"; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(x + 60 + i * 50, y + 30, 6, 0, TAU); c.fill(); }
      } else if (id === "eetzaal") {
        for (let i = 0; i < 3; i++) {
          c.fillStyle = "#e9e1c8"; c.fillRect(x + 40 + i * 180, y + h * 0.7, 140, 18);
          c.fillStyle = "#c84b3a"; for (let j = 0; j < 4; j++) c.beginPath(), c.moveTo(x + 50 + i * 180 + j * 34, y + h * 0.7), c.lineTo(x + 62 + i * 180 + j * 34, y + h * 0.7 - 26), c.lineTo(x + 74 + i * 180 + j * 34, y + h * 0.7), c.fill();
        }
        c.fillStyle = "#9fd8b8"; c.font = "800 22px sans-serif"; c.fillText("TWILIGHT PIZZERIA", x + 140, y + 50);
      } else if (id === "backstage") {
        c.fillStyle = "#33333c"; c.fillRect(x + 30, y + 120, 140, 160);
        for (let i = 0; i < 4; i++) { c.fillStyle = "#3f3a33"; c.beginPath(); c.arc(x + 260 + i * 70, y + 150, 24, 0, TAU); c.fill(); c.fillStyle = "#111"; c.beginPath(); c.arc(x + 252 + i * 70, y + 146, 4, 0, TAU); c.arc(x + 268 + i * 70, y + 146, 4, 0, TAU); c.fill(); }
      } else if (id.includes("gang") || id.includes("hoek")) {
        c.fillStyle = "rgba(255,255,255,.05)";
        c.beginPath(); c.moveTo(x + w * 0.3, y + h * 0.2); c.lineTo(x + w * 0.7, y + h * 0.2); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
        for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#d8d2bf22" : "#00000033"; c.fillRect(x + i * (w / 10), y + h * 0.52, w / 10, 14); }
        c.fillStyle = "#e9e1c8"; c.fillRect(x + 60, y + 110, 50, 60); c.fillRect(x + w - 120, y + 90, 46, 56);
        if (id.includes("hoek")) { c.fillStyle = "#3a1f1a"; c.fillRect(x + w / 2 - 40, y + 80, 80, 180); }
      } else if (id === "opslag") {
        for (let i = 0; i < 5; i++) { c.fillStyle = "#5a4630"; c.fillRect(x + 30 + i * 105, y + h * 0.5 - (i % 2) * 40, 90, 90 + (i % 2) * 40); }
      } else if (id === "werkplaats") {
        c.fillStyle = "#3a3a36"; c.fillRect(x + 20, y + h * 0.58, w - 40, 30);
        c.strokeStyle = "#777"; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + 70 + i * 80, y + 100, 18, 0, TAU); c.stroke(); }
      } else if (id === "ventilatie") {
        c.strokeStyle = "#2c3330"; c.lineWidth = 12;
        for (let i = 0; i < 6; i++) { c.beginPath(); c.rect(x + w / 2 - 40 - i * 45, y + h / 2 - 30 - i * 30, 80 + i * 90, 60 + i * 60); c.stroke(); }
      }
      // Animatronics in this room
      const here = this.anims.filter((a) => a.ai > 0 && a.idx < a.path.length && a.path[a.idx] === id);
      here.forEach((a, i) => {
        const ax = x + w / 2 + (i - (here.length - 1) / 2) * 150;
        const sc = id === "ventilatie" ? 0.6 : id.includes("hoek") ? 1.05 : 0.8;
        this.drawAnim(c, a.id, ax, y + h * 0.95, sc, 0.95);
      });
      // Flashlight cone flicker
      c.fillStyle = `rgba(0,0,0,${0.25 + 0.1 * Math.sin(t * 13)})`; c.fillRect(x, y, w, h);
    }

    /** Draws one of the four original animatronics, feet at (x, y). */
    drawAnim(c, id, x, y, s, alpha) {
      const t = this.time;
      c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = alpha;
      if (id === "bolt") {
        // Rusty robot dog standing upright
        c.fillStyle = "#5a3a24"; c.fillRect(-38, -120, 22, 120); c.fillRect(16, -120, 22, 120);
        c.fillStyle = "#8a5a32"; c.fillRect(-50, -240, 100, 130);
        c.fillStyle = "#6e4528"; for (let i = 0; i < 4; i++) c.fillRect(-46, -230 + i * 30, 92, 4);
        c.fillStyle = "#8a5a32"; c.fillRect(-72, -232, 22, 100); c.fillRect(50, -232, 22, 100);
        c.fillStyle = "#9c6a3c"; c.fillRect(-52, -330, 104, 86);
        c.fillStyle = "#5a3a24"; c.fillRect(-60, -350, 26, 46); c.fillRect(34, -350, 26, 46);
        c.fillStyle = "#3a2618"; c.fillRect(-36, -268, 72, 22);
        c.fillStyle = "#e9e1c8"; for (let i = 0; i < 6; i++) c.fillRect(-32 + i * 12, -268, 7, 9);
        c.fillStyle = "#1a1210"; c.fillRect(-36, -312, 26, 22); c.fillRect(10, -312, 26, 22);
        c.fillStyle = "#ff3a2a"; c.shadowColor = "#ff3a2a"; c.shadowBlur = 16;
        c.beginPath(); c.arc(-23, -301, 6, 0, TAU); c.fill(); c.shadowBlur = 0;
        c.fillStyle = "#555"; c.fillRect(-3, -372, 6, 42); c.fillStyle = "#ff3a2a"; c.beginPath(); c.arc(0, -376, 6 + Math.sin(t * 8), 0, TAU); c.fill();
        c.fillStyle = "#c9b458"; c.fillRect(-14, -200, 28, 18);
      } else if (id === "mira") {
        // Porcelain ballerina doll
        c.fillStyle = "#e9e4dc"; c.fillRect(-14, -120, 10, 120); c.fillRect(6, -120, 10, 120);
        c.fillStyle = "#f2a6c2"; c.beginPath(); c.ellipse(0, -130, 78, 26, 0, 0, TAU); c.fill();
        c.fillStyle = "#e88fb0"; c.beginPath(); c.ellipse(0, -136, 60, 16, 0, 0, TAU); c.fill();
        c.fillStyle = "#f2a6c2"; c.fillRect(-30, -240, 60, 104);
        c.fillStyle = "#e9e4dc"; c.save(); c.translate(-30, -230); c.rotate(-2.4 + Math.sin(t * 1.5) * 0.1); c.fillRect(-6, 0, 12, 100); c.restore();
        c.save(); c.translate(30, -230); c.rotate(2.4 - Math.sin(t * 1.5) * 0.1); c.fillRect(-6, 0, 12, 100); c.restore();
        c.fillStyle = "#e9e4dc"; c.fillRect(-8, -262, 16, 24);
        c.beginPath(); c.ellipse(0, -310, 44, 52, 0, 0, TAU); c.fill();
        c.fillStyle = "#3a2a2a"; c.beginPath(); c.arc(0, -370, 26, 0, TAU); c.fill();
        c.fillStyle = "#0a0a0a"; c.beginPath(); c.ellipse(-16, -316, 10, 13, 0, 0, TAU); c.ellipse(16, -316, 10, 13, 0, 0, TAU); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(-16, -318, 2.5, 0, TAU); c.arc(16, -318, 2.5, 0, TAU); c.fill();
        c.fillStyle = "#e66a8a"; c.beginPath(); c.arc(-26, -296, 7, 0, TAU); c.arc(26, -296, 7, 0, TAU); c.fill();
        c.strokeStyle = "#7a5a5a"; c.lineWidth = 2; c.beginPath(); c.moveTo(18, -350); c.lineTo(8, -330); c.lineTo(14, -320); c.lineTo(4, -300); c.stroke();
        c.fillStyle = "#8a2a3a"; c.fillRect(-10, -286, 20, 5);
      } else if (id === "knars") {
        // Cymbal-clapping jester monkey
        const clap = Math.abs(Math.sin(t * 6)) * 20;
        c.fillStyle = "#6a4a2a"; c.fillRect(-30, -90, 20, 90); c.fillRect(10, -90, 20, 90);
        c.fillStyle = "#8a5a30"; c.beginPath(); c.ellipse(0, -150, 56, 70, 0, 0, TAU); c.fill();
        c.fillStyle = "#c84b3a"; c.fillRect(-40, -190, 80, 70);
        c.fillStyle = "#c9b458"; for (let i = 0; i < 3; i++) c.beginPath(), c.arc(0, -180 + i * 22, 5, 0, TAU), c.fill();
        c.fillStyle = "#d9b45a";
        c.beginPath(); c.ellipse(-70 + clap, -160, 10, 34, 0, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(70 - clap, -160, 10, 34, 0, 0, TAU); c.fill();
        c.fillStyle = "#8a5a30"; c.beginPath(); c.arc(0, -250, 48, 0, TAU); c.fill();
        c.fillStyle = "#e0b48a"; c.beginPath(); c.ellipse(0, -240, 34, 30, 0, 0, TAU); c.fill();
        c.fillStyle = "#0a0a0a"; c.beginPath(); c.arc(-14, -256, 8, 0, TAU); c.arc(14, -256, 8, 0, TAU); c.fill();
        c.fillStyle = "#ffe36a"; c.beginPath(); c.arc(-14, -256, 3, 0, TAU); c.arc(14, -256, 3, 0, TAU); c.fill();
        c.fillStyle = "#3a1a1a"; c.beginPath(); c.arc(0, -232, 18, 0, Math.PI); c.fill();
        c.fillStyle = "#e9e1c8"; for (let i = 0; i < 5; i++) c.fillRect(-15 + i * 6.5, -232, 4, 6);
        c.fillStyle = "#c84b3a"; c.beginPath(); c.moveTo(-50, -284); c.quadraticCurveTo(-80, -340, -40, -330); c.lineTo(0, -296); c.fill();
        c.fillStyle = "#3a6bd0"; c.beginPath(); c.moveTo(50, -284); c.quadraticCurveTo(80, -340, 40, -330); c.lineTo(0, -296); c.fill();
        c.fillStyle = "#ffe36a"; c.beginPath(); c.arc(-42, -332, 8, 0, TAU); c.arc(42, -332, 8, 0, TAU); c.fill();
      } else if (id === "schim") {
        // Tall shadow puppet with strings
        c.strokeStyle = "rgba(220,220,220,.25)"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(-40, -420); c.lineTo(-40, -230); c.moveTo(40, -420); c.lineTo(40, -230); c.moveTo(0, -460); c.lineTo(0, -380); c.stroke();
        c.fillStyle = "#050507";
        c.beginPath(); c.moveTo(-30, 0); c.lineTo(-16, -260); c.lineTo(16, -260); c.lineTo(30, 0); c.fill();
        c.save(); c.translate(-18, -250); c.rotate(0.25 + Math.sin(t * 2) * 0.1); c.fillRect(-5, 0, 10, 170); c.restore();
        c.save(); c.translate(18, -250); c.rotate(-0.25 - Math.sin(t * 2) * 0.1); c.fillRect(-5, 0, 10, 170); c.restore();
        c.beginPath(); c.ellipse(0, -320, 40, 60, 0, 0, TAU); c.fill();
        c.fillStyle = "#f4f4f4"; c.shadowColor = "#fff"; c.shadowBlur = 12;
        c.beginPath(); c.ellipse(-15, -330, 7, 4, 0.3, 0, TAU); c.ellipse(15, -330, 7, 4, -0.3, 0, TAU); c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = "#f4f4f4"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-24, -300); c.quadraticCurveTo(0, -280, 24, -300); c.stroke();
      }
      c.restore();
    }

    drawScare(c) {
      const s = this.scare, k = s.t;
      c.fillStyle = k < 0.15 ? "#fff" : "#000"; c.fillRect(0, 0, VW, VH);
      c.fillStyle = `rgba(160,0,0,${0.3 + 0.3 * Math.sin(k * 30)})`; c.fillRect(0, 0, VW, VH);
      const jx = this.reduced ? 0 : rand(-16, 16), jy = this.reduced ? 0 : rand(-12, 12);
      const sc = 1.6 + Math.min(1, k * 3) * 0.9;
      this.drawAnim(c, s.id, 500 + jx, 290 + 290 * sc + jy, sc, 1);
    }

    drawHud(c) {
      const t = this.time;
      // Top-left: night and clock
      c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(14, 14, 190, 64);
      c.fillStyle = "#d8f5e4"; c.font = "800 30px 'Barlow Condensed', sans-serif"; c.fillText(this.clock(), 26, 48);
      c.font = "700 14px 'DM Sans', sans-serif"; c.fillStyle = "#9fd8b8"; c.fillText(this.night === BONUS ? "Night of the Dead ☠" : `Night ${this.night} of ${NIGHTS}`, 26, 68);
      // Hour progress
      c.fillStyle = "#1d2b24"; c.fillRect(110, 34, 84, 8);
      c.fillStyle = "#5dff9a"; c.fillRect(110, 34, 84 * clamp(this.t / (HOUR * 6), 0, 1), 8);
      // Bottom-left: power
      const usage = 1 + (this.doors.L ? 1 : 0) + (this.doors.R ? 1 : 0) + (this.doors.V ? 1 : 0) + (this.lights.L > 0 ? 1 : 0) + (this.lights.R > 0 ? 1 : 0) + (this.cam ? 1 : 0);
      c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(14, VH - 74, 230, 60);
      c.fillStyle = this.power < 20 ? "#ff5d4a" : "#d8f5e4"; c.font = "800 22px 'Barlow Condensed', sans-serif";
      c.fillText(`Power: ${Math.ceil(this.power)}%`, 26, VH - 48);
      c.font = "700 12px 'DM Sans', sans-serif"; c.fillStyle = "#9fd8b8"; c.fillText("Usage:", 26, VH - 26);
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i < usage ? (i < 2 ? "#5dff9a" : i < 4 ? "#ffd36a" : "#ff5d4a") : "#1d2b24";
        c.fillRect(90 + i * 20, VH - 36, 14, 14);
      }
      if (this.freeze > 0) { c.fillStyle = "#5dff9a"; c.fillText(`Death Vigil: ${this.freeze.toFixed(1)} s`, 110, VH - 52); }
      // Camera toggle bar
      if (!this.powerOut) {
        c.fillStyle = this.cam ? "rgba(93,255,154,.35)" : "rgba(93,255,154,.18)";
        c.fillRect(330, VH - 44, 340, 32);
        c.strokeStyle = "#5dff9a"; c.lineWidth = 2; c.strokeRect(330, VH - 44, 340, 32);
        c.fillStyle = "#d8f5e4"; c.font = "800 15px 'DM Sans', sans-serif"; c.textAlign = "center";
        c.fillText(this.cam ? "▼ CLOSE CAMERA (S / space)" : "▲ OPEN CAMERA (S / space)", 500, VH - 23);
        c.textAlign = "left";
        this.btn(330, VH - 44, 340, 32, () => this.toggleCam());
      }
      // Skills (top-right)
      const sk = [["chain", "Q", "Soul Chain", "#5dff9a"], ["vigil", "E", "Death Vigil", "#b98cff"]];
      sk.forEach(([id, key, name, col], i) => {
        const x = VW - 214 + i * 102, y = 14, cd = this.skill[id], max = SKILLS[id].cd;
        c.fillStyle = "rgba(0,0,0,.65)"; c.fillRect(x, y, 96, 64);
        c.strokeStyle = cd <= 0 ? col : "#333"; c.lineWidth = 2; c.strokeRect(x, y, 96, 64);
        if (cd > 0) { c.fillStyle = "rgba(255,255,255,.08)"; c.fillRect(x, y + 64 * (1 - cd / max), 96, 64 * (cd / max)); }
        c.fillStyle = cd <= 0 ? col : "#777"; c.font = "800 22px 'Barlow Condensed', sans-serif"; c.textAlign = "center";
        c.fillText(cd > 0 ? Math.ceil(cd) + "s" : key, x + 48, y + 30);
        c.font = "700 12px 'DM Sans', sans-serif"; c.fillStyle = "#d8f5e4"; c.fillText(name, x + 48, y + 52);
        c.textAlign = "left";
        this.btn(x, y, 96, 64, () => (id === "chain" ? this.castChain() : this.castVigil()));
      });
      // Messages (phone call / skill text)
      if (this.msg) {
        const a = clamp(Math.min(this.msg.t * 4, (this.msg.dur - this.msg.t) * 2), 0, 1);
        c.save(); c.globalAlpha = a;
        c.font = "600 15px 'DM Sans', sans-serif";
        const lines = wrap(c, this.msg.text, 560);
        const h = 18 + lines.length * 20;
        c.fillStyle = "rgba(5,12,8,.85)"; c.fillRect(500 - 300, 90, 600, h);
        c.strokeStyle = "#5dff9a"; c.lineWidth = 1.5; c.strokeRect(500 - 300, 90, 600, h);
        c.fillStyle = "#d8f5e4"; c.textAlign = "center";
        lines.forEach((l, i) => c.fillText(l, 500, 113 + i * 20));
        c.restore();
      }
      // Warning when something stands at an open door (only noticeable with light)
      if (!this.reduced && this.flash > 0) { c.fillStyle = `rgba(255,255,255,${this.flash})`; c.fillRect(0, 0, VW, VH); }
      void t;
    }
  }

  function wrap(c, text, max) {
    const words = text.split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (c.measureText(test).width > max && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // ---------- Overlay ----------
  let game = null, overlay = null;

  function openNecro() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "nk-overlay necro-overlay";
    overlay.dataset.mode = "intro";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Necro: Night Shift at Twilight Pizzeria");
    overlay.innerHTML = `
      <canvas class="nk-canvas" aria-label="Necro's office. A/D doors, W vent hatch, Z/C lights, S camera, Q and E skills."></canvas>
      <div class="nk-top">
        <span class="nk-chip" data-night-label>Night 1</span>
        <button type="button" data-act="pause">Pause</button>
        <button type="button" data-act="close" aria-label="Back to Crossy Worlds">✕</button>
      </div>

      <div class="nk-panel nk-intro">
        <p class="nk-eyebrow">NEW CHARACTER · NIGHT SHIFT</p>
        <h2>Necro at Twilight Pizzeria</h2>
        <p class="nk-lead">Necro the necromancer has taken a side job as a night guard. Survive in the office from midnight to 6 in the morning while the animatronics Bolt, Mira, Knars and The Shade come after you. You only win once you survive <b>5 nights</b>, and every night gets harder!</p>
        <div class="nk-skill-cards">
          <div><b>Q · Soul Chain</b><span>A chain of souls drags the animatronic closest to your office back to where it started. 30 s cooldown.</span></div>
          <div><b>E · Death Vigil</b><span>Spirits guard your office: all animatronics freeze for 8 seconds and you use no power. 55 s cooldown.</span></div>
        </div>
        <ul class="nk-controls">
          <li><kbd>A</kbd> / <kbd>D</kbd> left/right door · <kbd>W</kbd> vent hatch · <kbd>Z</kbd> / <kbd>C</kbd> lights</li>
          <li><kbd>S</kbd> or <kbd>space</kbd> camera · <kbd>1</kbd>–<kbd>0</kbd> pick a camera · you can also click everything</li>
          <li>Doors, lights and cameras use power. When the power runs out, everything goes dark…</li>
          <li>Tip: The Shade won't move as long as you watch it on camera.</li>
        </ul>
        <p class="nk-sub">Pick a night</p>
        <div class="nk-nights" data-nights></div>
        <p class="nk-best" data-progress></p>
        <div class="nk-row">
          <button type="button" class="nk-primary" data-act="start">Start the night</button>
          <button type="button" class="nk-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="nk-panel nk-paused">
        <h2>Paused</h2>
        <div class="nk-row">
          <button type="button" class="nk-primary" data-act="resume">Resume</button>
          <button type="button" class="nk-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="nk-panel nk-nightdone">
        <p class="nk-eyebrow">6 AM</p>
        <h2>You survived the night!</h2>
        <p class="nk-lead" data-done-text></p>
        <div class="nk-stats" data-stats></div>
        <div class="nk-row">
          <button type="button" class="nk-primary" data-act="next">Next night</button>
          <button type="button" class="nk-ghost" data-act="close">Quit</button>
        </div>
      </div>

      <div class="nk-panel nk-over">
        <p class="nk-eyebrow">GAME OVER</p>
        <h2>Caught!</h2>
        <p class="nk-lead" data-over-text></p>
        <div class="nk-stats" data-stats></div>
        <div class="nk-row">
          <button type="button" class="nk-primary" data-act="retry">Retry this night</button>
          <button type="button" class="nk-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="nk-panel nk-win">
        <div class="nk-big">★</div>
        <p class="nk-eyebrow">VICTORY</p>
        <h2>You made it!</h2>
        <p class="nk-lead" data-win-text></p>
        <div class="nk-stats" data-stats></div>
        <div class="nk-row">
          <button type="button" class="nk-primary" data-act="bonus">Play the Night of the Dead</button>
          <button type="button" class="nk-ghost" data-act="restart5">Start over from night 1</button>
          <button type="button" class="nk-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.documentElement.classList.add("nk-open");
    game = new NecroGame(overlay);
    overlay.querySelector("[data-act=start]").focus();
  }

  function closeNecro() {
    if (!overlay) return;
    game?.destroy();
    game = null;
    overlay.remove();
    overlay = null;
    document.documentElement.classList.remove("nk-open");
  }

  window.addEventListener("necro:open", openNecro);
  if (location.hash === "#necro") {
    const tryOpen = () => (document.body ? openNecro() : setTimeout(tryOpen, 50));
    setTimeout(tryOpen, 300);
  }
})();
