/*
 * Hollow's Last Station — a closed observation game mode for Crossy Worlds.
 * ------------------------------------------------------------------------------------------
 * Opened from Hollow's card in the carousel (`window.dispatchEvent(new CustomEvent("hollow:open"))`)
 * or by visiting /minigames#hollow. Needs: hollow-gl.js (renderer), hollow-world.js (meshes/textures),
 * hollow-scenes.js (hall / platform / train), hollow-anomalies.js (anomalies + rounds).
 *
 * Map type: `closed` (a sealed station: the player can never leave the walkable area). This is NOT a lane
 * map and not a character map: it has its own overlay, controls, progress and save.
 *
 * Loop:  hall → platform N (REFERENTIE: learn the normal situation, inspect objects) → "Klaar" →
 *        blackout → test visit (maybe an anomaly) → report NORMAL or ANOMALY FOUND (then point at it) →
 *        enough correct tests → station announcement, light shift, train arrives, ride → platform N+1.
 * Save:  localStorage "crossyworlds.hollow.station.v1".
 */
(() => {
  "use strict";
  const GL = window.HollowGL, Kit = window.HollowWorldKit, Sc = window.HollowScenes, An = window.HollowAnomalies;
  if (!GL || !Kit || !Sc || !An) return;
  const SAVE_KEY = "crossyworlds.hollow.station.v1";
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

  /* ====================================================================== card art */
  window.HOLLOW_CARD_SVG = `<circle cx="75" cy="72" r="64" fill="#241a45"/><circle cx="75" cy="72" r="64" fill="none" stroke="#8a63ff" stroke-width="3"/>
<path d="M18 112 L60 84 H90 L132 112" fill="none" stroke="#5a4a96" stroke-width="3"/><path d="M26 118 L64 92 M124 118 L86 92" stroke="#43366f" stroke-width="2"/>
<rect x="104" y="52" width="4" height="46" fill="#2a2342"/><circle cx="106" cy="50" r="9" fill="#ffb15c" opacity=".35"/><circle cx="106" cy="50" r="4.5" fill="#ffcf8a"/>
<path d="M44 44 C40 70 40 92 50 108 H100 C110 92 110 70 106 44 C100 24 50 24 44 44Z" fill="#1c1236"/>
<path d="M52 98 C54 84 62 80 75 80 C88 80 96 84 98 98 L104 116 H46Z" fill="#6f48e0"/><path d="M64 84 L75 100 L86 84" fill="#cdbdff"/>
<ellipse cx="75" cy="60" rx="19" ry="22" fill="#efe6ff"/>
<path d="M54 52 C56 34 94 34 96 52 C88 44 80 42 75 46 C68 42 60 44 54 52Z" fill="#1c1236"/>
<ellipse cx="67" cy="62" rx="4.4" ry="6" fill="#120a24"/><ellipse cx="83" cy="62" rx="4.4" ry="6" fill="#120a24"/>
<circle cx="68.2" cy="60.6" r="1.4" fill="#b99aff"/><circle cx="84.2" cy="60.6" r="1.4" fill="#b99aff"/>
<path d="M70 74 Q75 77 80 74" fill="none" stroke="#7a5ab0" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="50" cy="104" r="6" fill="#ffb15c" opacity=".4"/><rect x="47" y="100" width="6" height="9" rx="2" fill="#ffcf8a"/>`;

  /* ====================================================================== styles */
  const CSS = `
.hl-overlay{position:fixed;inset:0;z-index:9999;background:#0d0820;color:#efe9ff;font-family:"DM Sans",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent;overflow:hidden}
.hl-overlay *{box-sizing:border-box}.hl-overlay button{font:inherit;cursor:pointer;color:inherit}
.hl-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.hl-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(8,4,22,.55) 100%)}
.hl-mist{position:absolute;inset:0;pointer-events:none;opacity:.5;mix-blend-mode:screen;background:radial-gradient(60% 40% at 20% 85%,rgba(120,80,230,.16),transparent 70%),radial-gradient(50% 35% at 80% 78%,rgba(150,110,255,.12),transparent 70%);animation:hlmist 14s ease-in-out infinite alternate}
@keyframes hlmist{from{transform:translateX(-3%)}to{transform:translateX(3%)}}
.hl-fade{position:absolute;inset:0;background:#05020d;opacity:0;pointer-events:none;transition:opacity .9s ease}
.hl-fade.on{opacity:1;pointer-events:auto}
.hl-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 8px;background:linear-gradient(180deg,rgba(10,6,26,.85),transparent);pointer-events:none}
.hl-top>*{pointer-events:auto}
.hl-btn{background:rgba(32,22,70,.78);border:1px solid rgba(160,130,255,.4);border-radius:12px;min-width:40px;height:40px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:700;backdrop-filter:blur(6px)}
.hl-btn:active{transform:scale(.96)}
.hl-title{display:flex;flex-direction:column;line-height:1.15;flex:1;min-width:0}.hl-title b{font-size:15px;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hl-title span{font-size:12px;color:#b9a6ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hl-stats{display:flex;gap:6px;align-items:center}.hl-hearts{font-size:17px;letter-spacing:2px;color:#ff6b86;text-shadow:0 0 8px rgba(255,80,120,.5)}.hl-score{font-weight:800;font-variant-numeric:tabular-nums;font-size:14px;color:#ffd98a;min-width:46px;text-align:right}
.hl-goal{position:absolute;top:calc(max(10px,env(safe-area-inset-top)) + 50px);left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:rgba(20,12,48,.8);border:1px solid rgba(160,130,255,.35);font-size:13px;font-weight:700;white-space:nowrap;display:none}
.hl-goal.show{display:block}.hl-goal.ok{border-color:#7dffaf;color:#bfffd8}
.hl-cross{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid rgba(255,255,255,.55);pointer-events:none;transition:all .12s}
.hl-cross.hot{border-color:#ffd98a;transform:scale(1.5);background:rgba(255,217,138,.2)}
.hl-prompt{position:absolute;left:50%;top:calc(50% + 28px);transform:translateX(-50%);padding:6px 12px;border-radius:10px;background:rgba(14,8,34,.85);border:1px solid rgba(255,217,138,.55);font-size:14px;font-weight:700;white-space:nowrap;pointer-events:none;display:none}
.hl-prompt kbd{display:inline-block;background:#ffd98a;color:#2a1c05;border-radius:5px;padding:0 6px;margin-right:6px;font:800 13px inherit}
.hl-prompt.show{display:block}
.hl-subbar{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(92vw,620px);padding:8px 14px;border-radius:10px;background:rgba(10,6,26,.82);font-size:14px;text-align:center;opacity:0;transition:opacity .4s;pointer-events:none;border-left:3px solid #8a63ff}
.hl-subbar.show{opacity:1}
.hl-toast{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 96px);transform:translateX(-50%) translateY(-8px);padding:9px 16px;border-radius:12px;background:rgba(30,18,70,.94);border:1px solid rgba(160,130,255,.5);font-weight:700;font-size:14px;opacity:0;transition:all .3s;pointer-events:none;max-width:92vw;text-align:center}
.hl-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
.hl-info{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(92vw,460px);padding:12px 14px;border-radius:14px;background:rgba(16,10,40,.94);border:1px solid rgba(160,130,255,.5);display:none;pointer-events:auto}
.hl-info.show{display:block}.hl-info h4{margin:0 0 4px;font-size:15px;color:#ffd98a;letter-spacing:.05em;text-transform:uppercase}.hl-info p{margin:3px 0;font-size:14px;line-height:1.35;color:#e8e0ff}
.hl-info .hl-x{position:absolute;right:8px;top:6px;background:none;border:0;font-size:18px;opacity:.7}
.hl-report{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;gap:10px;padding:10px 12px max(14px,env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(10,6,26,.9),transparent);pointer-events:none}
.hl-report>button{pointer-events:auto;flex:1;max-width:260px;height:58px;border-radius:16px;font-weight:900;letter-spacing:.08em;font-size:15px;border:2px solid;transition:transform .1s,opacity .2s}
.hl-report button:active{transform:scale(.97)}
.hl-b-normal{background:#13503a;border-color:#6dffb0;color:#d4ffe6}.hl-b-anom{background:#5a1a38;border-color:#ff7ab0;color:#ffe0ec}.hl-b-ready{background:#3b2a86;border-color:#b9a6ff;color:#fff;max-width:340px!important}
.hl-report button[disabled]{opacity:.35;filter:grayscale(.5)}.hl-report button[hidden]{display:none}
.hl-pick{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 96px);transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:8px;padding:10px 14px;border-radius:14px;background:rgba(70,16,44,.94);border:2px solid #ff7ab0;text-align:center;font-weight:700;font-size:14px;width:min(94vw,420px);z-index:5}
.hl-pick.show{display:flex}.hl-pick div{display:flex;gap:8px}.hl-pick button{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.35);border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px}
.hl-joy{position:absolute;left:18px;bottom:calc(86px + env(safe-area-inset-bottom));width:124px;height:124px;border-radius:50%;background:rgba(120,90,230,.16);border:2px solid rgba(180,150,255,.4);display:none;touch-action:none}
.hl-joy i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(190,160,255,.55);border:2px solid rgba(255,255,255,.6)}
.hl-act{position:absolute;right:18px;bottom:calc(92px + env(safe-area-inset-bottom));width:76px;height:76px;border-radius:50%;background:rgba(255,217,138,.9);color:#2a1c05;border:3px solid #fff3d0;font-weight:900;font-size:13px;display:none;line-height:1.1;box-shadow:0 0 18px rgba(255,200,100,.5)}
.hl-act[disabled]{opacity:.45}
.hl-touch .hl-joy,.hl-touch .hl-act{display:block}
.hl-modal{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(6,3,18,.78);backdrop-filter:blur(5px);z-index:20;touch-action:pan-y}
.hl-modal.show{display:flex}
.hl-card{width:min(96vw,560px);max-height:92vh;overflow:auto;border-radius:20px;background:linear-gradient(180deg,#241a4e,#150e33);border:1px solid rgba(170,140,255,.5);padding:20px 20px 18px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.hl-card h2{margin:0 0 4px;font-size:22px;letter-spacing:.06em;text-transform:uppercase}.hl-card h3{margin:14px 0 6px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#b9a6ff}
.hl-card p{margin:6px 0;line-height:1.45;font-size:14.5px;color:#e8e0ff}.hl-card small{color:#a89bd6}
.hl-card .hl-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.hl-card .hl-row button{flex:1;min-width:120px;padding:12px;border-radius:12px;border:1px solid rgba(180,150,255,.5);background:#3b2a86;font-weight:800}
.hl-card .hl-row button.ghost{background:rgba(255,255,255,.07)}
.hl-card ul{margin:6px 0;padding-left:18px;font-size:14px;line-height:1.5}
.hl-tabs{display:flex;gap:6px;margin:10px 0}.hl-tabs button{flex:1;padding:8px 6px;border-radius:10px;background:rgba(255,255,255,.07);border:1px solid transparent;font-weight:700;font-size:12.5px}.hl-tabs button.on{background:#3b2a86;border-color:#b9a6ff}
.hl-entry{padding:8px 10px;margin:6px 0;border-radius:10px;background:rgba(255,255,255,.06);font-size:13.5px;line-height:1.4}.hl-entry b{color:#ffd98a}
.hl-plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:10px}.hl-plist button{padding:12px 8px;border-radius:12px;background:#2f2270;border:1px solid rgba(180,150,255,.45);font-weight:800}.hl-plist button small{display:block;font-weight:500;color:#cbbdff;margin-top:3px}.hl-plist button[disabled]{opacity:.35}
.hl-res{text-align:center}.hl-res .hl-ic{font-size:46px;line-height:1}.hl-res.ok h2{color:#7dffaf}.hl-res.bad h2{color:#ff8aa8}
.hl-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;font-size:14px}.hl-grid b{color:#ffd98a;text-align:right}
.hl-nowebgl{padding:30px;text-align:center}
@media (max-width:480px){.hl-mu{display:none!important}.hl-btn{min-width:36px;padding:0 8px}.hl-title b{font-size:13px}.hl-touch .hl-subbar,.hl-touch .hl-info{bottom:calc(228px + env(safe-area-inset-bottom));width:min(94vw,360px)}}
@media (max-height:520px){.hl-subbar,.hl-info{bottom:92px}.hl-report>button{height:46px}.hl-joy{bottom:62px;width:100px;height:100px}.hl-act{bottom:66px}}
`;

  /* ====================================================================== audio (Web Audio, synthesized) */
  class Sound {
    constructor() { this.ctx = null; this.muted = false; this.hum = null; this.t = { drip: 3, rumble: 12, extra: 7, ann: 30 }; this.on = false; }
    init() {
      if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const c = (this.ctx = new AC()); this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8; this.master.connect(c.destination);
        const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); let last = 0;
        for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
        this.noise = nb;
        // station hum (brown noise, low) + lamp buzz
        const src = c.createBufferSource(); src.buffer = nb; src.loop = true; const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380;
        this.humG = c.createGain(); this.humG.gain.value = 0.16; src.connect(lp); lp.connect(this.humG); this.humG.connect(this.master); src.start();
        const o = c.createOscillator(); o.type = "sine"; o.frequency.value = 100; this.buzzG = c.createGain(); this.buzzG.gain.value = 0.012; o.connect(this.buzzG); this.buzzG.connect(this.master); o.start();
        const o2 = c.createOscillator(); o2.type = "sine"; o2.frequency.value = 50; const g2 = c.createGain(); g2.gain.value = 0.02; o2.connect(g2); g2.connect(this.humG.gain); o2.start();
        const dl = c.createDelay(1); dl.delayTime.value = 0.23; const fb = c.createGain(); fb.gain.value = 0.35; dl.connect(fb); fb.connect(dl); this.echo = dl; dl.connect(this.master);
        this.on = true;
      } catch (e) { this.ctx = null; }
    }
    setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.8; }
    blip(f, dur, type = "sine", vol = 0.15, f2, send = false, delay = 0) {
      const c = this.ctx; if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master); if (send) g.connect(this.echo); o.start(t); o.stop(t + dur + 0.05);
    }
    burst(dur, f1, f2, vol = 0.2, q = 1, type = "bandpass", delay = 0) {
      const c = this.ctx; if (!c) return; const t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1 + Math.random() * 0.2;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur); f.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.1);
    }
    step(v = 1) { this.burst(0.07, 420, 160, 0.16 * v, 0.8, "lowpass"); }
    drip() { this.blip(1500, 0.09, "sine", 0.1, 620, true); }
    rumble() { this.burst(4.2, 160, 50, 0.45, 0.5, "lowpass"); }
    chime() { [659, 523, 392].forEach((f, i) => this.blip(f, 0.9, "sine", 0.12, 0, true, i * 0.38)); }
    door() { this.burst(0.7, 300, 1100, 0.22, 2, "bandpass"); this.blip(180, 0.2, "triangle", 0.08, 120, false, 0.55); }
    ok() { [523, 659, 784].forEach((f, i) => this.blip(f, 0.32, "triangle", 0.14, 0, true, i * 0.09)); }
    bad() { this.blip(170, 0.5, "sawtooth", 0.13, 90); this.blip(150, 0.5, "square", 0.05, 80, false, 0.08); }
    tick() { this.blip(2100, 0.025, "square", 0.04); }
    click() { this.blip(900, 0.05, "square", 0.05); }
    bell() { this.blip(1318, 1.6, "sine", 0.07, 0, true); }
    steps() { for (let i = 0; i < 5; i++) this.burst(0.07, 380, 150, 0.1 * (1 - i * 0.15), 0.8, "lowpass", i * 0.42); }
    clack() { this.burst(0.06, 900, 400, 0.1, 1, "bandpass"); }
    ride(on) {
      const c = this.ctx; if (!c) return;
      if (on && !this.rideG) { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 220; this.rideG = c.createGain(); this.rideG.gain.value = 0.0001; s.connect(f); f.connect(this.rideG); this.rideG.connect(this.master); s.start(); this.rideSrc = s; }
      if (this.rideG) { this.rideG.gain.cancelScheduledValues(c.currentTime); this.rideG.gain.linearRampToValueAtTime(on ? 0.5 : 0.0001, c.currentTime + 1.2); }
    }
    /** Ambient scheduler. env: { soundMissing, soundExtra } ; near: nearest lamp distance */
    update(dt, env, inTrain) {
      if (!this.ctx || !this.on) return;
      const miss = env && env.soundMissing;
      if (this.humG) this.humG.gain.value = inTrain ? 0.1 : miss === "hum" ? 0.04 : 0.16;
      if (this.buzzG) this.buzzG.gain.value = miss === "hum" ? 0 : inTrain ? 0.004 : 0.012;
      const T = this.t;
      if ((T.drip -= dt) < 0) { T.drip = 5.5 + Math.random() * 3; if (miss !== "drip" && !inTrain) this.drip(); }
      if ((T.rumble -= dt) < 0) { T.rumble = 26 + Math.random() * 14; if (!inTrain) this.rumble(); }
      if ((T.extra -= dt) < 0) { T.extra = 8 + Math.random() * 3; const x = env && env.soundExtra; if (x === "bell") this.bell(); else if (x === "steps") this.steps(); }
    }
  }

  /* ====================================================================== save */
  const DEFAULT_SAVE = { v: 1, best: 1, score: 0, bestScore: 0, errors: 0, investigated: 0, rounds: 0, correct: 0, found: {}, introSeen: false, mute: false, sens: 1 };
  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); if (!raw || typeof raw !== "object") return { ...DEFAULT_SAVE, found: {} };
      const n = (k, d) => (Number.isFinite(raw[k]) ? Math.max(0, Math.floor(raw[k])) : d);
      const found = {}; if (raw.found && typeof raw.found === "object") for (const [k, v] of Object.entries(raw.found)) if (Number.isFinite(v) && v > 0) found[String(k).slice(0, 40)] = Math.floor(v);
      return { v: 1, best: Math.max(1, n("best", 1)), score: n("score", 0), bestScore: n("bestScore", 0), errors: n("errors", 0), investigated: n("investigated", 0), rounds: n("rounds", 0), correct: n("correct", 0), found, introSeen: !!raw.introSeen, mute: !!raw.mute, sens: clamp(Number(raw.sens) || 1, 0.5, 2) };
    } catch { return { ...DEFAULT_SAVE, found: {} }; }
  }
  function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} }

  /* ====================================================================== platform config */
  const PNAMES = { 1: ["Platform 1", "Arrival"], 2: ["Platform 2", "The Forgotten Platform"], 3: ["Platform 3", "The Silent Train"], 4: ["Platform 4", "The Dark Platform"], 5: ["Platform 5", "Platform Zero"] };
  function pName(n) { return PNAMES[n] || [`Platform ${n}`, ["The Long Way", "The Last Call", "Beyond The Timetable", "The Empty Hour"][n % 4]]; }
  function platformCfg(n) {
    const t = {
      1: { wagons: 2, benches: 2, bins: 1, cases: 2, posters: 1, machine: false },
      2: { wagons: 2, benches: 3, bins: 2, cases: 4, posters: 2, machine: true },
      3: { wagons: 4, benches: 3, bins: 2, cases: 4, posters: 2, machine: true },
      4: { wagons: 3, benches: 3, bins: 3, cases: 5, posters: 2, machine: true, dark: true },
      5: { wagons: 3, benches: 4, bins: 3, cases: 5, posters: 3, machine: true, zero: true },
    }[n] || { wagons: 3 + (n % 2), benches: 4, bins: 3, cases: 5, posters: 3, machine: true, dark: n % 3 === 0 };
    return { ...t, n: t.zero ? 0 : n, num: n, seed: 100 + n * 17 };
  }
  const DECOYS = [
    "De statusstip op het vertrekbord knippert. Dat is normaal.",
    "Af en toe rommelt er een trein in de verte.",
    "De mist drijft langzaam over het perron.",
    "Eén lamp gonst en dimt heel zacht. Dat hoort zo.",
    "De omroep klinkt af en toe met dezelfde mededeling.",
    "Ergens druppelt water.",
  ];

  /* ====================================================================== the game */
  const Mat = GL;
  const clone = Kit.clone;
  const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const NORMAL_ANN = (n) => `Aandacht op perron ${n || "—"}. Laat uw bagage niet onbeheerd achter. Dank u wel.`;
  const WEIRD_ANN = "Aandacht. U bent al aangekomen. U bent al hier.";

  class Game {
    constructor() {
      this.save = loadSave(); this.sound = new Sound(); this.sound.muted = this.save.mute;
      this.time = 0; this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.timers = []; this.cache = new Map();
      this.player = { x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, moving: 0 };
      this.phase = "hall"; this.n = 1; this.hearts = 3; this.wins = 0; this.round = null; this.inspected = new Set(); this.learned = {};
      this.env = { mistK: 1, fogK: 1, fog: null, ambK: 1, soundMissing: null, soundExtra: null };
      this.pickMode = false; this.cooldown = 0; this.annT = 24; this.shift = 0; this.hudT = 0; this.stepT = 0; this.prevNormals = 0; this.modalOpen = false; this.rnd = Kit.rng((Math.random() * 1e9) | 0);
      this.api = {
        say: (lines) => this.showInfo(this.target ? this.target.label : "", lines), announce: (o) => this.announce(o), toggleLights: (on) => this.toggleLights(on),
        gate: () => this.gate(), door: (o) => this.door(o), exitTrain: (o) => this.exitTrain(o), touched: (o) => { o.touchedAt = this.time; },
      };
    }
    /* ------------------------------------------------------------------ helpers */
    after(ms, fn) { const id = setTimeout(() => { this.timers = this.timers.filter((x) => x !== id); fn(); }, ms); this.timers.push(id); }
    fade(on) { this.ui.fade.classList.toggle("on", !!on); }
    toast(t, ms = 2400) { const e = this.ui.toast; e.textContent = t; e.classList.add("show"); clearTimeout(this._tt); this._tt = setTimeout(() => e.classList.remove("show"), ms); }
    subtitle(t, s = 5) { const e = this.ui.sub; e.textContent = t; e.classList.add("show"); clearTimeout(this._st); this._st = setTimeout(() => e.classList.remove("show"), s * 1000); }
    showInfo(title, lines) { const e = this.ui.info; e.innerHTML = `<button class="hl-x" aria-label="Sluiten">✕</button><h4>${esc(title)}</h4>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}`; e.classList.add("show"); clearTimeout(this._it); this._it = setTimeout(() => e.classList.remove("show"), 9000); }
    need() { return An.profile(this.cfg ? this.cfg.num : 1).need; }
    commit() { this.save.bestScore = Math.max(this.save.bestScore, this.save.score); writeSave(this.save); }
    addScore(v) { this.save.score += v; this.commit(); }

    getPlat(n) {
      let e = this.cache.get(n);
      if (!e) { const cfg = platformCfg(n); e = { cfg, P: Sc.build(this.kit, "platform", cfg), T: Sc.build(this.kit, "train", cfg) }; this.cache.set(n, e); if (this.cache.size > 4) { const k = this.cache.keys().next().value; if (k !== n) this.cache.delete(k); } }
      return e;
    }
    setScene(S, name, spawn, yaw) {
      this.S = S; this.sceneName = name; const sp = spawn || S.spawn;
      Object.assign(this.player, { x: sp.pos[0], z: sp.pos[2], yaw: yaw ?? sp.yaw, pitch: sp.pitch || 0 });
      this.ui.info.classList.remove("show"); this.target = null;
    }

    /* ------------------------------------------------------------------ flow */
    enterHall() {
      this.phase = "hall"; this.pickMode = false; this.round = null; this.env = { mistK: 1, fogK: 1, fog: null, ambK: 1, soundMissing: null, soundExtra: null };
      this.hall.resetState(); this.setScene(this.hall, "hall"); this.inspected = new Set(); this.sound.ride(false); this.fade(false);
      this.subtitle("Stationshal. Loop rond, onderzoek de objecten en ga door de poort naar de perrons.", 6); this.hud();
    }
    gate() {
      if (this.save.best <= 1) return this.startPlatform(1, true);
      this.openPlatformMenu();
    }
    startPlatform(n, withFade) {
      const go = () => {
        const e = this.getPlat(n); this.cfg = e.cfg; this.P = e.P; this.T = e.T; this.n = n; this.hearts = 3; this.wins = 0; this.prevNormals = 0; this.pickMode = false;
        this.P.resetState(); this.T.resetState(); for (const S of [this.P, this.T]) for (const o of S.objs) o.round = clone(o.st);
        this.P.trainOff = 0; this.P.creep = 0; this.P.arrive = false; this.phase = "learn"; this.round = null; this.inspected = new Set(); this.learned = {};
        this.env = { mistK: 1, fogK: 1, fog: null, ambK: 1, soundMissing: null, soundExtra: null }; this.shift = 0; this.ride = null; this.sound.ride(false);
        this.save.best = Math.max(this.save.best, n); this.commit(); this.setScene(this.P, "platform"); this.fade(false);
        const [a, b] = pName(n); this.showBanner(`${a.toUpperCase()} · ${b}`, "REFERENTIE — loop rond, onderzoek de objecten en prent de normale situatie in.");
        this.hud();
      };
      if (withFade) { this.fade(true); this.after(900, go); } else go();
    }
    showBanner(t, s) { this.toast(t, 3200); this.subtitle(s, 7); }
    startTest() {
      this.fade(true); this.pickMode = false; this.hudHide();
      this.after(1300, () => {
        this.sound.chime();
        const ctx = { cfg: this.cfg, n: this.cfg.n, P: this.P, T: this.T, rnd: this.rnd, prevNormals: this.prevNormals };
        this.round = An.generate(ctx); this.env = this.round.env; this.prevNormals = this.round.normal ? this.prevNormals + 1 : 0;
        this.P.trainOff = 0; this.P.arrive = false; this.phase = "test"; this.inspected = new Set(); this.testStart = this.time; this.foundN = 0; this.cooldown = 0;
        this.setScene(this.P, "platform"); this.P.lightsOff = false; this.toggleLights(true, true); this.fade(false);
        this.subtitle("Bezoek " + (this.wins + 1) + ". Is alles zoals het was? Onderzoek, vergelijk en meld dan.", 6); this.hud();
      });
    }
    evalNormal() {
      if (!this.canReport()) return;
      this.save.rounds++;
      if (this.round.normal) { this.sound.ok(); this.save.correct++; this.addScore(80 + this.n * 10 + this.speedBonus()); this.successRound("Correct: alles was normaal.", ["Je hebt goed opgelet. Er was niets veranderd."]); }
      else { this.loseHeart(); const a = this.round.anomalies.filter((x) => !x.found); this.failRound("Fout: er was wel een afwijking.", a.map((x) => "• " + x.desc + "."), true); }
    }
    startPick() { if (!this.canReport()) return; this.pickMode = true; this.ui.pick.classList.add("show"); this.hud(); }
    cancelPick() { this.pickMode = false; this.ui.pick.classList.remove("show"); this.hud(); }
    pickResult(id) {
      this.pickMode = false; this.ui.pick.classList.remove("show");
      if (this.phase === "ride") return this.ridePick(id);
      if (this.cooldown > 0) return;
      const hit = this.round.anomalies.find((a) => !a.found && a.targets.includes(id));
      if (hit) {
        hit.found = true; this.foundN++; this.sound.ok(); this.save.found[hit.defId] = (this.save.found[hit.defId] || 0) + 1; this.save.correct++; this.addScore(100 + hit.tier * 40 + this.speedBonus());
        if (this.round.anomalies.every((a) => a.found)) { this.save.rounds++; this.successRound("Correct! Je vond de anomalie.", this.round.anomalies.map((a) => "• " + a.desc + ".")); }
        else { this.toast(`Goed gevonden! Er is nog meer… (${this.foundN}/${this.round.anomalies.length})`); this.hud(); }
      } else {
        this.save.rounds += this.round.normal ? 1 : 0; this.loseHeart();
        if (this.round.normal) this.failRound("Fout: er was niets veranderd.", ["Dit perron was normaal. Je meldde een anomalie die er niet was."], true);
        else if (this.hearts > 0) { this.sound.bad(); this.cooldown = 3; this.toast(id === "env" ? "Niets bijzonders aan het geluid of de omgeving." : "Dat is normaal. Een hartje verloren."); this.hud(); }
      }
    }
    speedBonus() { return clamp(Math.round(60 - (this.time - this.testStart)), 0, 60); }
    canReport() { return (this.phase === "test" && this.inspected.size >= this.need() && this.cooldown <= 0 && !this.modalOpen) || this.phase === "ride"; }
    loseHeart() { this.hearts = Math.max(0, this.hearts - 1); this.save.errors++; this.commit(); this.sound.bad(); this.hud(); }
    successRound(title, lines) {
      this.wins++; this.hud();
      const prof = An.profile(this.cfg.num), done = this.wins >= prof.wins;
      this.resultModal(true, title, [...lines, done ? "Perron onderzocht! Er komt een trein." : `Nog ${prof.wins - this.wins} bezoek${prof.wins - this.wins > 1 ? "en" : ""} op dit perron.`], () => {
        if (done) { this.save.investigated++; this.save.best = Math.max(this.save.best, this.n + 1); this.commit(); this.depart(this.n + 1); } else this.startTest();
      });
    }
    failRound(title, lines, restart) {
      if (this.hearts <= 0) return this.gameOver();
      this.resultModal(false, title, [...lines, `Hartjes over: ${this.hearts}`], () => this.startTest());
    }
    gameOver() {
      this.addScore(-Math.min(this.save.score, 50)); this.pickMode = false;
      this.showModal(`<div class="hl-card hl-res bad"><div class="hl-ic">✖</div><h2>Het station sluit zich</h2><p>Je hebt al je hartjes verloren. Het station zet zichzelf terug naar het begin van dit perron. (−50 punten)</p>
        <div class="hl-row"><button data-a="retry">Opnieuw: Perron ${this.n}</button><button class="ghost" data-a="hall">Naar de hal</button></div></div>`, (a) => { this.closeModal(); a === "hall" ? this.enterHall() : this.startPlatform(this.n, true); });
    }
    resultModal(ok, title, lines, next) {
      this.showModal(`<div class="hl-card hl-res ${ok ? "ok" : "bad"}"><div class="hl-ic">${ok ? "✔" : "✖"}</div><h2>${ok ? "Correct" : "Incorrect"}</h2><p><b>${esc(title)}</b></p>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}
        <div class="hl-row"><button data-a="go">Verder</button></div></div>`, () => { this.closeModal(); next(); });
    }

    /* train transition ------------------------------------------------------------------- */
    depart(next) {
      this.phase = "depart"; this.pending = next; this.pickMode = false; this.P.arrive = true; this.arrived = false; this.shift = 1;
      this.P.resetTrainOnly = true;
      for (const o of this.P.objs) if (o.train) { o.st = clone(o.base); o.round = clone(o.st); }
      this.T.resetState(); for (const o of this.T.objs) o.round = clone(o.st);
      this.P.creep = 0; this.P.trainOff = 70; this.sound.chime(); this.after(1800, () => this.sound.rumble());
      this.subtitle(`Aandacht op perron ${this.cfg.num}: de trein naar ${Sc.trainDest(next)} komt aan. Ga niet over de gele lijn.`, 7);
      this.toast("De lichten veranderen… er komt een trein.", 3500); this.hud();
    }
    door(o) {
      if (o.st.auto) return this.showInfo("Treindeur", ["De deur beweegt op eigen houtje. Hij reageert niet op jou."]);
      if (o.st.open < 0.9) { o.st.want = 1; this.api.touched(o); this.sound.door(); this.markInspected(o); return this.showInfo("Treindeur", ["De schuifdeur opent met een zucht."]); }
      this.markInspected(o);
      if (this.phase === "depart") { if (this.arrived) this.startRide(); else this.toast("De trein is er nog niet."); return; }
      if (this.phase === "learn" || this.phase === "test") this.enterTrain(o);
    }
    enterTrain(o) {
      const spawn = { pos: [-0.5, 1.65, o.wagon * 10 + (o.side ? 7.5 : 2.5)], yaw: PI / 2, pitch: 0 }; this.fromDoor = o;
      this.fade(true); this.after(450, () => { this.setScene(this.T, "train", spawn); this.fade(false); this.sound.door(); this.hud(); });
    }
    exitTrain(o) {
      if (this.phase === "ride") return this.showInfo("Uitgang", ["De deuren zijn vergrendeld terwijl de trein rijdt."]);
      const door = this.P.byId[`tdoor${o.wagon}-${o.side}`] || this.fromDoor;
      const zc = this.P.trainZ0 + 5 + o.wagon * 10.2 + (o.side ? 2.5 : -2.5);
      this.fade(true); this.after(450, () => { this.setScene(this.P, "platform", { pos: [3.5, 1.65, zc], yaw: -PI / 2, pitch: 0 }); this.fade(false); this.sound.door(); this.hud(); }); void door;
    }
    startRide() {
      this.phase = "ride"; this.fade(true); this.pickMode = false; this.sound.door();
      this.after(900, () => {
        this.sound.chime(); this.T.resetState(); for (const o of this.T.objs) o.round = clone(o.st);
        this.ride = { t: 0, dur: 20, next: this.pending, anom: null, done: false };
        if (this.rnd() < 0.6) {
          const ids = ["t_seat_missing", "t_seat_color", "t_dest_inside", "t_light_off", "t_light_color", "t_rack_item", "t_window_view", "t_luggage"];
          const ctx = { cfg: this.cfg, n: this.cfg.n, P: this.P, T: this.T, rnd: this.rnd, used: new Set(), tier: Math.min(4, 1 + Math.floor(this.n / 2)), all: () => this.T.objs };
          for (let k = 0; k < 8 && !this.ride.anom; k++) { const d = An.defs.find((x) => x.id === ids[Math.floor(this.rnd() * ids.length)]); const out = d && d.run(ctx); if (out) this.ride.anom = { defId: d.id, name: d.name, ...out }; }
          for (const o of this.T.objs) o.round = clone(o.st);
        }
        this.env = { mistK: 1, fogK: 1, fog: null, ambK: 1, soundMissing: null, soundExtra: null };
        this.setScene(this.T, "train", { pos: [0, 1.65, 4], yaw: 0, pitch: 0 }); this.fade(false); this.sound.ride(true);
        this.subtitle("De deuren sluiten. De trein vertrekt. Blijf opletten, ook onderweg.", 6); this.hud();
      });
    }
    ridePick(id) {
      const a = this.ride && this.ride.anom;
      if (a && !this.ride.done && a.targets.includes(id)) { this.ride.done = true; this.sound.ok(); this.addScore(60); this.save.found[a.defId] = (this.save.found[a.defId] || 0) + 1; this.commit(); this.toast("Goed gezien! Anomalie tijdens de rit gevonden (+60)"); }
      else { this.loseHeart(); this.toast(this.hearts > 0 ? "Daar was niets aan de hand. Een hartje verloren." : "Je laatste hartje is op."); if (this.hearts <= 0) { this.sound.ride(false); this.gameOver(); } }
      this.hud();
    }
    arrive() {
      this.fade(true); this.sound.ride(false); this.sound.door();
      this.after(1100, () => { const next = this.ride.next; this.ride = null; this.hearts = Math.max(this.hearts, 2); this.startPlatform(next); });
    }

    /* ------------------------------------------------------------------ objects & interaction */
    toggleLights(on, silent) { if (!this.S) return; this.S.lightsOff = !on; for (const o of this.S.objs) if (o.kind === "lamp") o.dim = on ? 1 : (o.id.length % 2 ? 0.1 : 1); if (!silent) this.sound.click(); }
    markInspected(o) {
      if (o.kind === "gate" || o.kind === "loket" && false) return;
      if (!this.inspected.has(o.id)) { this.inspected.add(o.id); }
      if ((this.phase === "learn" || this.phase === "hall") && o.describe && this.sceneName !== "hall") this.learned[o.id] = { label: o.label, scene: o.scene, lines: o.describe(o, this) };
      this.hud();
    }
    interact(o) {
      if (!o || this.modalOpen) return;
      this.sound.click();
      this.target = o;
      if (o.use) { o.use(o, this.api); if (o.kind !== "tdoor" && o.kind !== "edoor" && o.kind !== "gate") this.markInspected(o); return; }
      this.markInspected(o); this.showInfo(o.label, o.describe(o, this));
    }
    announce(spk) {
      const weird = spk && spk.st.msg; this.sound.chime(); this.subtitle(weird ? WEIRD_ANN : NORMAL_ANN(this.cfg ? this.cfg.num : ""), 6);
    }
    announceAuto() {
      const spk = this.S.objs.find((o) => o.kind === "speaker" && !o.st.hidden); if (!spk || this.phase === "ride" || this.phase === "depart") return; this.announce(spk);
    }
    visible(o) { return !o.st.hidden; }
    ghost(o) { return o.st.hidden && o.base && !o.base.hidden; }
    camPos() { const p = this.player; return [p.x, 1.65 + Math.sin(p.bob) * 0.035, p.z]; }
    fwd() { const p = this.player, c = Math.cos(p.pitch); return [Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c]; }
    rayAt(sx, sy) {
      const rc = this.R.canvas.getBoundingClientRect(), nx = ((sx - rc.left) / rc.width) * 2 - 1, ny = 1 - ((sy - rc.top) / rc.height) * 2, asp = rc.width / rc.height, th = Math.tan(this.fov / 2);
      const p = this.player, cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), f = [Math.sin(p.yaw) * cp, sp, -Math.cos(p.yaw) * cp], r = [Math.cos(p.yaw), 0, Math.sin(p.yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const d = [f[0] + r[0] * nx * asp * th + u[0] * ny * th, f[1] + r[1] * nx * asp * th + u[1] * ny * th, f[2] + r[2] * nx * asp * th + u[2] * ny * th], l = Math.hypot(d[0], d[1], d[2]);
      return [d[0] / l, d[1] / l, d[2] / l];
    }
    cast(dir, maxD, ghost, pad = 0.1) {
      const o3 = this.camPos(); let best = null, bt = maxD;
      for (const o of this.S.objs) {
        if (!o.pick) continue; const g = this.ghost(o);
        if (o.st.hidden && !(ghost && g)) continue; if (this.S.kind === "train" && o.kind === "ishell") continue;
        const st = o.st, tz = o.train ? this.S.trainOff || 0 : 0;
        const pos = g ? o.pos : [o.pos[0] + st.dx, o.pos[1] + st.dy, o.pos[2] + st.dz + tz];
        const h = o.pick.h.map((v) => v + pad), t = Mat.rayBox(o3, dir, pos, o.ry + (g ? 0 : st.dry), o.s, o.pick.c, h);
        if (t !== null && t < bt) { bt = t; best = o; }
      }
      return best ? { o: best, t: bt } : null;
    }
    findTarget() {
      if (this.pickMode) { const c = this.cast(this.fwd(), 40, true, 0.2); return c ? c.o : null; }
      const c = this.cast(this.fwd(), 3.6, false); return c ? c.o : null;
    }

    /* ------------------------------------------------------------------ update */
    update(dt) {
      this.time += dt; const S = this.S, p = this.player; if (!S) return;
      for (const o of S.objs) if (o.dyn) o.dyn(o, this.time, dt);
      for (const L of S.lights) if (L.o && L.o.kind === "lamp") { /* position/colour handled in lamp dyn */ }
      // creeping / arriving train
      if (this.sceneName === "platform" || this.P) {
        const P = this.P; if (P) {
          if (P.creep) P.trainOff = clamp((P.trainOff || 0) + P.creep * dt, -14, 14);
          if (this.phase === "depart" && P.arrive && P.trainOff > 0) { P.trainOff = Math.max(0, P.trainOff - Math.min(10, 0.7 + P.trainOff * 0.45) * dt); if (P.trainOff === 0) { this.arrived = true; const d = P.byId["tdoor0-0"]; d.st.want = 1; this.sound.door(); this.toast("De trein staat klaar. Stap in!"); this.hud(); } }
        }
      }
      // auto-revert of things the player touched
      for (const o of S.objs) if (o.touchedAt && this.time - o.touchedAt > 9) {
        o.touchedAt = 0; const r = o.round || o.base;
        if (o.kind === "tdoor" && !o.st.auto) { o.st.want = r.want; this.sound.door(); }
        if (o.kind === "switch") { o.st.want = r.want; this.toggleLights(!!r.want, true); }
      }
      if (this.cooldown > 0) { this.cooldown -= dt; if (this.cooldown <= 0) this.hud(); }
      // ride
      if (this.phase === "ride" && this.ride) {
        const r = this.ride; r.t += dt; const k = r.t / r.dur; this.shift = clamp(k * 1.2, 0, 1);
        r.clack = (r.clack || 0) - dt; if (r.clack <= 0) { r.clack = 0.5; this.sound.clack(); }
        if (r.t >= r.dur && !r.leaving) { r.leaving = true; this.arrive(); }
      }
      if (this.phase === "depart" || this.phase === "learn" || this.phase === "test") this.shift = this.phase === "depart" ? Math.min(1, this.shift) : 0;
      // movement
      if (!this.modalOpen) this.move(dt);
      // announcements
      if (this.sound.ctx && !this.modalOpen && (this.annT -= dt) < 0) { this.annT = 38 + this.rnd() * 14; this.announceAuto(); }
      this.sound.update(dt, this.env, this.sceneName === "train");
      // target + prompt
      const tg = this.modalOpen ? null : this.findTarget(); this.target = tg;
      const cross = this.ui.cross, pr = this.ui.prompt;
      cross.classList.toggle("hot", !!tg);
      if (tg) { const verb = this.pickMode ? "Meld dit object" : tg.kind === "tdoor" ? (tg.st.open > 0.9 ? "Instappen" : "Deur openen") : tg.kind === "edoor" ? "Uitstappen" : tg.kind === "gate" ? "Naar de perrons" : tg.use ? "Gebruik" : "Onderzoek"; pr.innerHTML = `<kbd>${this.pickMode ? "E" : "E"}</kbd>${esc(verb)} · ${esc(tg.label)}`; pr.classList.add("show"); }
      else pr.classList.remove("show");
      this.ui.act.disabled = !tg;
      if ((this.hudT -= dt) < 0) { this.hudT = 0.5; this.hud(); }
    }
    move(dt) {
      const p = this.player, k = this.keys, S = this.S;
      let fw = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - this.joy.y, st = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) + this.joy.x;
      const turn = (k.has("ArrowRight") ? 1 : 0) - (k.has("ArrowLeft") ? 1 : 0); p.yaw += turn * 1.9 * dt * this.save.sens;
      const l = Math.hypot(fw, st); if (l > 1) { fw /= l; st /= l; }
      const sp = (k.has("ShiftLeft") || k.has("ShiftRight") ? 5.4 : 3.3) * (this.phase === "ride" ? 0.8 : 1);
      p.moving = lerp(p.moving, l > 0.05 ? 1 : 0, 0.2);
      let nx = p.x + (Math.sin(p.yaw) * fw + Math.cos(p.yaw) * st) * sp * dt, nz = p.z + (-Math.cos(p.yaw) * fw + Math.sin(p.yaw) * st) * sp * dt;
      let b = S.bounds; if (S.kind === "train") { let vis = 0; for (let i = 0; i < this.cfg.wagons; i++) if (!S.byId[`ishell${i}`].st.hidden) vis = i + 1; b = { ...b, z1: Math.max(1, vis) * 10 - 0.5 }; }
      nx = clamp(nx, b.x0, b.x1); nz = clamp(nz, b.z0, b.z1);
      const R0 = 0.22;
      for (const o of S.objs) {
        if (!o.col || o.st.hidden) continue; const sw = Math.abs(Math.sin(o.ry + o.st.dry)) > 0.7, hx = (sw ? o.col.hz : o.col.hx) + R0, hz = (sw ? o.col.hx : o.col.hz) + R0, cx = o.pos[0] + o.st.dx, cz = o.pos[2] + o.st.dz;
        if (Math.abs(nx - cx) < hx && Math.abs(nz - cz) < hz) { if (Math.abs(p.x - cx) >= hx) nx = p.x; else if (Math.abs(p.z - cz) >= hz) nz = p.z; else { nx = p.x; nz = p.z; } }
      }
      const moved = Math.hypot(nx - p.x, nz - p.z); p.x = nx; p.z = nz;
      if (moved > 0.001) { p.bob += moved * 2.4; this.stepT -= moved; if (this.stepT <= 0) { this.stepT = 0.9; this.sound.step(this.sceneName === "train" ? 0.6 : 1); } }
    }

    /* ------------------------------------------------------------------ render */
    frame() {
      const S = this.S; if (!S) return; const items = [], t = this.time;
      for (const s of S.statics) items.push(s);
      const hiddenWagonGroups = null; void hiddenWagonGroups;
      for (const o of S.objs) {
        const st = o.st; if (st.hidden) continue;
        const tz = o.train && S.kind === "platform" ? S.trainOff || 0 : 0;
        const pos = [o.pos[0] + st.dx, o.pos[1] + st.dy + (st.hover ? Math.sin(t * 1.6) * st.hover + st.hover : 0), o.pos[2] + st.dz + tz];
        const M0 = Mat.model(pos, o.ry + st.dry, o.s, 0, st.wob ? Math.sin(t * 2.4) * st.wob : 0);
        for (const p of o.parts) {
          if (!p.mesh) continue; const lt = p.off[0] || p.off[1] || p.off[2] || p.ry || p.rx || p.rz || p.s !== 1;
          items.push({ mesh: p.mesh, m: lt ? Mat.mul(M0, Mat.model(p.off, p.ry, p.s, p.rx, p.rz)) : M0, tex: p.tex, alpha: p.alpha, emit: (p.emit || 0) + st.emit, tint: p.tint ? [p.tint[0] * st.tint[0], p.tint[1] * st.tint[1], p.tint[2] * st.tint[2]] : st.tint });
        }
      }
      // window streaks while the train rides
      if (S.kind === "train" && this.phase === "ride" && this.ride) {
        const L = this.cfg.wagons * 10 + 30, sp = 14 + this.ride.t * 0.4;
        for (let i = 0; i < 26; i++) for (const sx of [-1, 1]) {
          const z = (((i * 13.7 + t * sp * (0.8 + (i % 3) * 0.15)) % L) + L) % L - 12, y = 0.8 + ((i * 7) % 9) * 0.28;
          items.push({ mesh: this.kit.M.ghostM(), m: Mat.model([sx * 2.3 + sx * (i % 4) * 0.5, y, L - z - 12], 0, [0.05, 0.1, 1.8 + (i % 3)]), tint: i % 5 === 0 ? [1, 0.7, 0.35] : [0.6, 0.5, 1], emit: 1, alpha: 0.9 });
        }
      }
      const lights = S.lights.slice(); const cp = this.camPos();
      lights.push({ p: [cp[0], cp[1] + 0.2, cp[2]], c: "#ffe2b8", r: 7, k: S.kind === "train" ? 0.15 : 0.4 });
      const e = S.env, shift = this.shift || 0, ride = this.phase === "ride" && this.ride ? clamp(this.ride.t / this.ride.dur, 0, 1) : 0, ev = this.env;
      const amb = Mat.rgb(e.amb).map((v, i) => v * ev.ambK * (1 - 0.55 * ride) * (1 - 0.18 * shift) * (i === 2 ? 1 + 0.12 * shift : 1));
      const fog = ev.fog && S.kind !== "train" ? ev.fog : e.fog;
      const cam = { pos: cp, yaw: this.player.yaw, pitch: this.player.pitch, fov: this.fov };
      this.R.draw(items, cam, lights, { amb, fog: this.phase === "ride" ? Mat.rgb(fog).map((v) => v * (1 - 0.6 * ride)) : fog, fogD: e.fogD * ev.fogK * (1 + ride * 0.8), mist: e.mist * ev.mistK, time: t });
    }

    /* ------------------------------------------------------------------ HUD */
    hud() {
      const u = this.ui; if (!u) return; const ph = this.phase, n = this.n;
      const lab = { hall: "Verken het station", learn: "Referentie · prent het in", test: `Bezoek ${this.wins + 1} · ${An.DIFF[Math.max(...An.profile(this.cfg ? this.cfg.num : 1).tiers)]}`, depart: "De trein komt eraan", ride: "Treinreis · blijf opletten" }[ph] || "";
      u.plat.textContent = ph === "hall" ? "Stationshal" : pName(n)[0]; u.psub.textContent = ph === "hall" ? lab : `${pName(n)[1]} · ${lab}`;
      u.hearts.textContent = "♥".repeat(this.hearts) + "♡".repeat(3 - this.hearts); u.score.textContent = this.save.score;
      const need = ph === "learn" || ph === "test" ? this.need() : 0, got = Math.min(this.inspected.size, need);
      u.goal.classList.toggle("show", need > 0); u.goal.classList.toggle("ok", need > 0 && got >= need); u.goal.textContent = need ? (got >= need ? `✔ Genoeg onderzocht (${this.inspected.size})` : `Onderzocht ${got}/${need}`) : "";
      u.normal.hidden = ph !== "test"; u.anom.hidden = !(ph === "test" || ph === "ride"); u.ready.hidden = !(ph === "learn" || (ph === "depart" && this.arrived));
      const can = this.canReport(); u.normal.disabled = !can; u.anom.disabled = !can;
      if (ph === "learn") { u.ready.disabled = this.inspected.size < need; u.ready.textContent = this.inspected.size < need ? `Onderzoek nog ${need - this.inspected.size} objecten` : "KLAAR — START HET ONDERZOEK"; }
      else if (ph === "depart") { u.ready.disabled = false; u.ready.textContent = "INSTAPPEN"; }
      u.normal.textContent = "NORMAL"; u.anom.textContent = ph === "ride" ? "ANOMALY FOUND (bonus)" : this.cooldown > 0 ? `WACHT ${Math.ceil(this.cooldown)}…` : "ANOMALY FOUND";
      if (ph === "test" && !can && this.cooldown <= 0 && this.inspected.size < need) u.anom.textContent = `ONDERZOEK NOG ${need - this.inspected.size}`;
      u.mute.textContent = this.sound.muted ? "🔇" : "🔊";
    }
    hudHide() { const u = this.ui; u.normal.hidden = u.anom.hidden = u.ready.hidden = true; u.goal.classList.remove("show"); u.pick.classList.remove("show"); }

    /* ------------------------------------------------------------------ modals */
    showModal(html, cb) { const m = this.ui.modal; m.innerHTML = html; m.classList.add("show"); this.modalOpen = true; this.modalCb = cb || null; this.keys.clear(); this.joy = { x: 0, y: 0 }; this.ui.knob.style.transform = ""; }
    closeModal() { this.ui.modal.classList.remove("show"); this.ui.modal.innerHTML = ""; this.modalOpen = false; this.modalCb = null; this.hud(); }
    introModal() {
      this.showModal(`<div class="hl-card"><h2>Hollow's Last Station</h2><p><small>Gesloten kaart · observatiegame</small></p>
        <p>Hollow stapt uit op een enorm, verlaten treinstation. Niemand te zien. De klok staat stil, de vertrekborden tonen bestemmingen die ze niet kent en een trein wacht zonder machinist.</p>
        <p>Het station verandert steeds. Soms is alles normaal. Soms klopt er iets niet.</p>
        <h3>Zo werkt het</h3><ul><li><b>Onthoud:</b> op elk nieuw perron zie je eerst de <b>normale situatie</b>. Onderzoek objecten (ook in de trein) en lees het logboek.</li>
        <li><b>Vergelijk:</b> daarna kom je terug. Is alles hetzelfde, of is er iets verdwenen, verplaatst, bewogen of veranderd (ook geluid en licht)?</li>
        <li><b>Meld:</b> kies <b>NORMAL</b> of <b>ANOMALY FOUND</b>, en wijs dan het object aan. Gokken kost een hartje.</li></ul>
        <h3>Besturing</h3><p><small>Computer: WASD of pijltjes lopen · sleep met de muis om rond te kijken · E onderzoekt · N = normal · M = anomaly · Tab = logboek.<br>Telefoon: joystick links, sleep rechts om te kijken, tik op een object of op de gele knop.</small></p>
        <div class="hl-row"><button data-a="go">Begin</button></div></div>`, () => { this.save.introSeen = true; this.commit(); this.closeModal(); this.sound.init(); this.enterHall(); });
    }
    menuModal() {
      this.showModal(`<div class="hl-card"><h2>Pauze</h2><div class="hl-row" style="flex-direction:column">
        <button data-a="resume">Verder spelen</button><button data-a="plat">Perron kiezen</button><button data-a="book">Logboek &amp; statistieken</button>
        <button data-a="help">Uitleg</button><button data-a="mute" class="ghost">Geluid: ${this.sound.muted ? "uit" : "aan"}</button>
        <button data-a="sens" class="ghost">Draaigevoeligheid: ${this.save.sens.toFixed(1)}×</button>
        <button data-a="hall" class="ghost">Naar de stationshal</button><button data-a="exit" class="ghost">Terug naar Crossy Worlds</button></div></div>`, (a) => {
        if (a === "resume") this.closeModal(); else if (a === "plat") this.openPlatformMenu(); else if (a === "book") this.bookModal(); else if (a === "help") this.introModal2();
        else if (a === "mute") { this.sound.setMuted(!this.sound.muted); this.save.mute = this.sound.muted; this.commit(); this.menuModal(); }
        else if (a === "sens") { this.save.sens = this.save.sens >= 2 ? 0.6 : +(this.save.sens + 0.2).toFixed(1); this.commit(); this.menuModal(); }
        else if (a === "hall") { this.closeModal(); this.fade(true); this.after(700, () => this.enterHall()); } else if (a === "exit") window.HollowStation.close();
      });
    }
    introModal2() { this.introModal(); this.modalCb = () => { this.closeModal(); }; }
    openPlatformMenu() {
      const b = this.save.best, btns = []; for (let i = 1; i <= Math.min(b, 24); i++) btns.push(`<button data-a="p${i}">${i}<small>${esc(pName(i)[1])}</small></button>`);
      this.showModal(`<div class="hl-card"><h2>Kies een perron</h2><p><small>Je hebt perron ${b} bereikt. Elk perron begint met een referentiebezoek.</small></p><div class="hl-plist">${btns.join("")}</div><div class="hl-row"><button class="ghost" data-a="back">Terug</button></div></div>`,
        (a) => { if (a === "back") return this.closeModal(); if (a[0] === "p") { this.closeModal(); this.startPlatform(+a.slice(1), true); } });
    }
    bookModal(tab = this.nbTab || "log") {
      this.nbTab = tab; const s = this.save;
      let body = "";
      if (tab === "log") {
        const ents = Object.values(this.learned);
        body = ents.length ? `<p><small>Wat je op dit perron als NORMAAL hebt gezien (referentiebezoek):</small></p>` + ents.map((e) => `<div class="hl-entry"><b>${esc(e.label)}</b> <small>(${e.scene === "train" ? "trein" : "perron"})</small><br>${e.lines.map(esc).join("<br>")}</div>`).join("") : `<p>Nog niets onderzocht op dit perron. Ga naar een object en druk op E of tik erop. Wat je tijdens het referentiebezoek bekijkt, komt hier te staan.</p>`;
      } else if (tab === "norm") body = `<p><small>Deze dingen gebeuren normaal en zijn <b>geen</b> anomalie:</small></p>` + DECOYS.map((d) => `<div class="hl-entry">${esc(d)}</div>`).join("") + `<div class="hl-entry">Wat je zelf aanraakt (deuren, schakelaars) herstelt zich na een paar seconden.</div>`;
      else if (tab === "ano") { const tot = An.defs.length, got = An.defs.filter((d) => s.found[d.id]).length; body = `<p><b>${got}/${tot}</b> soorten anomalieën gevonden.</p>` + An.defs.map((d) => s.found[d.id] ? `<div class="hl-entry">✔ <b>${esc(d.name)}</b> <small>×${s.found[d.id]}</small></div>` : "").join("") + (got ? "" : "<p><small>Nog geen anomalieën gevonden.</small></p>") + `<p><small>Onbekend: ${tot - got} soorten (visueel, beweging, omgeving, trein).</small></p>`; }
      else body = `<div class="hl-grid"><span>Score</span><b>${s.score}</b><span>Beste score</span><b>${s.bestScore}</b><span>Bereikt perron</span><b>${s.best}</b><span>Perrons onderzocht</span><b>${s.investigated}</b><span>Bezoeken beoordeeld</span><b>${s.rounds}</b><span>Correcte meldingen</span><b>${s.correct}</b><span>Fouten</span><b>${s.errors}</b></div>`;
      this.showModal(`<div class="hl-card"><h2>Logboek</h2><div class="hl-tabs">${[["log", "Referentie"], ["norm", "Normaal"], ["ano", "Anomalieën"], ["st", "Stats"]].map(([k, v]) => `<button data-a="t:${k}" class="${k === tab ? "on" : ""}">${v}</button>`).join("")}</div>${body}<div class="hl-row"><button data-a="x">Sluiten</button></div></div>`,
        (a) => { if (a.startsWith("t:")) this.bookModal(a.slice(2)); else this.closeModal(); });
    }

    /* ------------------------------------------------------------------ mount / input */
    mount() {
      const root = document.createElement("div"); root.className = "hl-overlay"; root.setAttribute("role", "application"); root.setAttribute("aria-label", "Hollow's Last Station");
      root.innerHTML = `<canvas class="hl-canvas"></canvas><div class="hl-mist"></div><div class="hl-vig"></div>
        <div class="hl-top"><button class="hl-btn hl-m" aria-label="Menu">☰</button><div class="hl-title"><b class="hl-plat"></b><span class="hl-psub"></span></div>
          <div class="hl-stats"><span class="hl-hearts"></span><span class="hl-score"></span><button class="hl-btn hl-bk" aria-label="Logboek">📓</button><button class="hl-btn hl-mu" aria-label="Geluid">🔊</button><button class="hl-btn hl-cl" aria-label="Sluiten">✕</button></div></div>
        <div class="hl-goal"></div><div class="hl-cross"></div><div class="hl-prompt"></div><div class="hl-subbar"></div><div class="hl-toast"></div><div class="hl-info"></div>
        <div class="hl-pick"><span>Richt op de afwijking en tik of druk E.</span><div><button data-p="env">🔊 Geluid / omgeving</button><button data-p="cancel">Annuleer</button></div></div>
        <div class="hl-joy"><i></i></div><button class="hl-act">ONDER-<br>ZOEK</button>
        <div class="hl-report"><button class="hl-b-normal" hidden>NORMAL</button><button class="hl-b-anom" hidden>ANOMALY FOUND</button><button class="hl-b-ready" hidden>KLAAR</button></div>
        <div class="hl-modal"></div><div class="hl-fade on"></div>`;
      document.body.appendChild(root); this.root = root;
      const q = (s) => root.querySelector(s);
      this.ui = { canvas: q(".hl-canvas"), plat: q(".hl-plat"), psub: q(".hl-psub"), hearts: q(".hl-hearts"), score: q(".hl-score"), goal: q(".hl-goal"), cross: q(".hl-cross"), prompt: q(".hl-prompt"), sub: q(".hl-subbar"), toast: q(".hl-toast"), info: q(".hl-info"), pick: q(".hl-pick"), joy: q(".hl-joy"), knob: q(".hl-joy i"), act: q(".hl-act"), normal: q(".hl-b-normal"), anom: q(".hl-b-anom"), ready: q(".hl-b-ready"), modal: q(".hl-modal"), fade: q(".hl-fade"), mute: q(".hl-mu") };
      try { this.R = GL.create(this.ui.canvas); if (!this.R) throw new Error("no webgl"); this.kit = Kit.create(this.R); this.hall = Sc.build(this.kit, "hall", { seed: 3 }); }
      catch (e) { this.failed = true; this.ui.modal.innerHTML = `<div class="hl-card hl-nowebgl"><h2>WebGL nodig</h2><p>Hollow's Last Station gebruikt WebGL voor het 3D-station. Jouw browser of apparaat ondersteunt dat nu niet.</p><div class="hl-row"><button data-a="x">Sluiten</button></div></div>`; this.ui.modal.classList.add("show"); this.modalCb = () => window.HollowStation.close(); }
      const touch = (window.matchMedia && matchMedia("(pointer:coarse)").matches) || "ontouchstart" in window; root.classList.toggle("hl-touch", touch);
      this.fov = 1.15;
      // buttons
      this.ui.modal.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && this.modalCb) { this.sound.click(); this.modalCb(b.dataset.a); } });
      q(".hl-m").onclick = () => { this.sound.init(); this.modalOpen ? this.closeModal() : this.menuModal(); };
      q(".hl-bk").onclick = () => { this.modalOpen ? this.closeModal() : this.bookModal(); };
      q(".hl-mu").onclick = () => { this.sound.init(); this.sound.setMuted(!this.sound.muted); this.save.mute = this.sound.muted; this.commit(); this.hud(); };
      q(".hl-cl").onclick = () => window.HollowStation.close();
      this.ui.normal.onclick = () => this.evalNormal(); this.ui.anom.onclick = () => this.startPick();
      this.ui.ready.onclick = () => { if (this.phase === "learn") this.startTest(); else if (this.phase === "depart" && this.arrived) this.startRide(); };
      this.ui.pick.addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; if (b.dataset.p === "cancel") this.cancelPick(); else this.pickResult(b.dataset.p); });
      this.ui.info.addEventListener("click", () => this.ui.info.classList.remove("show"));
      this.ui.act.onclick = () => this.act();
      // pointer look / tap
      const cv = this.ui.canvas; let look = null, joyId = null;
      cv.addEventListener("pointerdown", (e) => { this.sound.init(); if (look || this.modalOpen) return; look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", (e) => { if (!look || e.pointerId !== look.id) return; const k = this.save.sens; this.player.yaw += (e.clientX - look.x) * 0.0052 * k; this.player.pitch = clamp(this.player.pitch - (e.clientY - look.y) * 0.0046 * k, -1.2, 1.2); look.x = e.clientX; look.y = e.clientY; });
      const up = (e) => { if (!look || e.pointerId !== look.id) return; const d = Math.hypot(e.clientX - look.sx, e.clientY - look.sy), dt = performance.now() - look.t; look = null; if (d < 9 && dt < 380 && e.type === "pointerup") this.tap(e.clientX, e.clientY); };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      const jy = this.ui.joy, setJoy = (e) => { const r = jy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / 52, dy = (e.clientY - cy) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } this.joy = { x: Math.abs(dx) < 0.12 ? 0 : dx, y: Math.abs(dy) < 0.12 ? 0 : -dy }; this.ui.knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; };
      jy.addEventListener("pointerdown", (e) => { this.sound.init(); joyId = e.pointerId; jy.setPointerCapture(e.pointerId); setJoy(e); });
      jy.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) setJoy(e); });
      const jend = (e) => { if (e.pointerId !== joyId) return; joyId = null; this.joy = { x: 0, y: 0 }; this.ui.knob.style.transform = ""; }; jy.addEventListener("pointerup", jend); jy.addEventListener("pointercancel", jend);
      // keys
      this._kd = (e) => {
        if (!this.active) return; const c = e.code, mv = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
        if (c === "Escape") { e.preventDefault(); e.stopPropagation(); if (this.pickMode) this.cancelPick(); else if (this.modalOpen && this.modalCb) this.closeModal(); else this.menuModal(); return; }
        if (this.modalOpen) { if ((c === "Enter" || c === "Space") && this.modalCb) { const b = this.ui.modal.querySelector("[data-a]"); if (b) { e.preventDefault(); b.click(); } } e.stopPropagation(); return; }
        if (mv.includes(c)) { this.keys.add(c); e.preventDefault(); e.stopPropagation(); return; }
        if (c === "KeyE" || c === "Enter" || c === "Space") { e.preventDefault(); e.stopPropagation(); this.act(); }
        else if (c === "KeyN") { e.stopPropagation(); this.evalNormal(); } else if (c === "KeyM" || c === "KeyF") { e.stopPropagation(); this.startPick(); }
        else if (c === "Tab" || c === "KeyB") { e.preventDefault(); e.stopPropagation(); this.bookModal(); }
      };
      this._ku = (e) => { if (!this.active) return; this.keys.delete(e.code); };
      window.addEventListener("keydown", this._kd, true); window.addEventListener("keyup", this._ku, true);
      window.addEventListener("blur", () => this.keys.clear());
    }
    act() {
      if (this.modalOpen) return; const t = this.target;
      if (this.pickMode) { if (t) this.pickResult(t.id); else this.toast("Richt op een object (of kies Geluid / omgeving)."); return; }
      if (t) this.interact(t);
      else if (this.phase === "depart" && this.arrived) this.toast("Loop naar de open deur van de trein.");
    }
    tap(x, y) {
      if (this.modalOpen || !this.S) return; const dir = this.rayAt(x, y);
      if (this.pickMode) { const c = this.cast(dir, 40, true, 0.2); if (c) this.pickResult(c.o.id); else this.toast("Tik op het object dat afwijkt."); return; }
      const c = this.cast(dir, 3.8, false); if (c) this.interact(c.o);
    }

    /* ------------------------------------------------------------------ open / close / loop */
    open() {
      if (!this.root) this.mount(); this.root.style.display = ""; this.active = true; this.sound.init(); this.sound.setMuted(this.save.mute);
      if (this.failed) return;
      this.fade(true); this.last = performance.now();
      if (!this.save.introSeen) this.introModal(); else { this.enterHall(); this.after(300, () => this.toast(`Welkom terug · bereikt: perron ${this.save.best}`, 3000)); }
      if (!this.raf) this.raf = requestAnimationFrame((t) => this.loop(t));
    }
    close() {
      this.active = false; if (this.root) this.root.style.display = "none"; cancelAnimationFrame(this.raf); this.raf = 0; this.timers.forEach(clearTimeout); this.timers = []; this.keys.clear(); this.pickMode = false;
      if (this.sound.ctx) { this.sound.ride(false); this.sound.ctx.suspend && this.sound.ctx.suspend(); }
      if (this.ui) { this.ui.modal.classList.remove("show"); this.ui.pick.classList.remove("show"); } this.modalOpen = false; this.phase = "hall";
      if (location.hash === "#hollow") history.replaceState(null, "", location.pathname + location.search);
      window.dispatchEvent(new CustomEvent("hollow:closed"));
    }
    loop(now) {
      if (!this.active) { this.raf = 0; return; }
      const raw = (now - this.last) / 1000, dt = Math.min(0.05, raw); this.last = now;
      try {
        const cv = this.ui.canvas; this.fov = cv.clientWidth / Math.max(1, cv.clientHeight) < 1 ? 1.4 : 1.15;
        this.update(dt); this.frame();
        // adaptive resolution: keep the frame rate playable on weak devices
        this.ema = lerp(this.ema || 0.016, Math.min(raw, 0.5), 0.3); this.qT = (this.qT || 0) + Math.min(raw, 0.5);
        if (this.qT > 1.2) { this.qT = 0; if (this.ema > 0.036 && this.R.scale > 0.4) this.R.scale = Math.max(0.4, this.R.scale - 0.2); else if (this.ema < 0.019 && this.R.scale < 1) this.R.scale = Math.min(1, this.R.scale + 0.06); }
      } catch (e) { console.error("[hollow]", e); }
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  /* ====================================================================== public API */
  let game = null;
  if (!document.getElementById("hl-style")) { const st = document.createElement("style"); st.id = "hl-style"; st.textContent = CSS; document.head.appendChild(st); }
  window.HollowStation = {
    open() { if (!game) game = new Game(); game.open(); },
    close() { if (game) game.close(); },
    get game() { return game; },
    version: 1,
  };
  window.addEventListener("hollow:open", () => window.HollowStation.open());
  const hashOpen = () => { if (location.hash === "#hollow") window.HollowStation.open(); };
  window.addEventListener("hashchange", hashOpen); if (document.readyState !== "loading") hashOpen(); else document.addEventListener("DOMContentLoaded", hashOpen);
})();
