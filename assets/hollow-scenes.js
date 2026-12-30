/*
 * Hollow's Last Station — scene builders (hall, platform + parked train, train interior).
 * Uses HollowWorldKit (meshes/textures). Every scene is deterministic per platform number so the
 * NORMAL situation is always the same; `base` states are frozen at the end of each build.
 */
(() => {
  "use strict";
  const { rng, clone, C } = window.HollowWorldKit;
  const PI = Math.PI;
  const DEST = ["MEMORIA", "ELSEWHERE", "STILTE", "NOVEMBER", "VERGETEN", "HOLLOW CTR", "LETHE", "VESPER"];
  const NAMES = ["M. Verhoeven", "A. Lindqvist", "J. de Wit", "S. Okafor", "L. Moreau", "T. Brandt"];
  const BIN_CONTENT = ["Leeg.", "Een verkreukeld treinkaartje.", "Een lege koffiebeker.", "Een oude krant van gisteren."];
  const row = (t, d, p) => `${t}  ${d.padEnd(13)} ${p}`;
  const trainDest = (n) => DEST[n % DEST.length];
  const pad2 = (n) => String(n).padStart(2, "0");
  const fmtTime = (m) => { m = ((m % 1440) + 1440) % 1440; return `${pad2(Math.floor(m / 60))}:${pad2(Math.floor(m % 60))}`; };

  function defaults() { return { hidden: false, dx: 0, dy: 0, dz: 0, dry: 0, tint: [1, 1, 1], emit: 0 }; }

  function build(kit, kind, cfg) {
    const { M, T, mesh, POSTERS } = kit;
    const r = rng(cfg.seed || 1);
    const S = { kind, cfg, objs: [], byId: {}, lights: [], statics: [], walls: [], spawn: null, bounds: null, tex: null, trainOff: 0 };

    const add = (o) => {
      o.scene = kind; o.pos = o.pos || [0, 0, 0]; o.ry = o.ry || 0; o.s = o.s || 1;
      o.parts = (o.parts || []).map((p) => ({ off: [0, 0, 0], ry: 0, rx: 0, rz: 0, s: 1, ...p }));
      o.st = { ...defaults(), ...(o.st || {}) };
      o.label = o.label || o.kind;
      S.objs.push(o); S.byId[o.id] = o; return o;
    };
    const stat = (b, tx, opt = {}) => S.statics.push({ mesh: b.build(kit.gl), m: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), tex: tx, ...opt });
    const light = (o, p, c, rr, k = 1) => { const L = { o, p: p.slice(), c, r: rr, k, base: p.slice() }; S.lights.push(L); return L; };

    /* ----------------------------------------------------------- generic object factories */
    const mkLamp = (id, x, z, hang, ry = 0) => {
      const o = add({
        id, kind: "lamp", label: "Stationslamp", pos: [x, hang ? 6.1 : 0, z], ry,
        parts: [{ mesh: hang ? M.lampHang() : M.lampPost(), name: "body" }],
        pick: { c: [0, hang ? 0 : 3.4, 0], h: [0.5, hang ? 0.5 : 1.0, 0.5] }, st: { flicker: 0, swing: 0, lc: [1, 0.69, 0.36], on: 1 }, hang,
        describe: (o) => [o.st.on ? `Een oude stationslamp. Het licht is ${o.st.flicker === 1 ? "iets onrustig, zoals altijd" : o.st.flicker === 2 ? "onregelmatig en snel flikkerend" : "rustig en warm"}.` : "Een stationslamp. Hij is uit.", o.st.swing ? "De lamp schommelt zachtjes." : "De lamp hangt stil.", `Lichtkleur: ${lampColorName(o.st.lc)}.`],
        dyn(o, t) {
          const L = o.light; if (!L) return;
          const s = o.st; let k = s.on && !o.st.hidden ? 1 : 0; k *= (o.dim ?? 1);
          if (s.flicker === 1) k *= 0.88 + 0.12 * Math.sin(t * 2.6 + o.phase);
          else if (s.flicker === 2) k *= (Math.sin(t * 31 + o.phase) > -0.15 && Math.sin(t * 7.3 + o.phase * 3) > -0.75) ? 1 : 0.12;
          L.k = k * 1.8; L.c = s.lc.map((v) => v);
          o.parts[0].tint = [Math.max(0.2, s.lc[0]), Math.max(0.2, s.lc[1] / 0.69), Math.max(0.2, s.lc[2] / 0.36)].map((v) => Math.min(1.4, v)); o.parts[0].emit = k > 0.1 ? 0.0 : 0;
          const sw = s.swing ? Math.sin(t * 1.5 + o.phase) * s.swing : 0; o.swingA = sw; o.parts[0].rz = sw * 0.6;
          L.p = [L.base[0] + sw * 2.2 + (s.dx || 0), L.base[1], L.base[2] + (s.dz || 0)];
        },
      });
      o.phase = r() * 6; o.baseHang = hang;
      o.light = light(o, [x, hang ? 4.1 : 3.8, z], [1, 0.69, 0.36], 15, 1);
      if (hang) { o.parts.push({ mesh: kit.mesh('girder', (b) => b.box(0, 0, 0, 2.6, 0.18, 0.18, C.iron2)), off: [0, 0.02, 0], name: 'girder' }); }
      return o;
    };
    function lampColorName(c) { const [R, G, B] = c; if (R > 0.9 && G > 0.6 && B < 0.5) return "warm geel-oranje"; if (B > R) return "koud blauw"; if (G > R) return "groenig"; if (R > 0.9 && G < 0.5) return "rood"; return "afwijkend"; }

    const mkBench = (id, x, z, ry, spare) => add({
      id, kind: "bench", label: "Houten bank", pos: [x, 0, z], ry, st: { hidden: !!spare, shadow: 0 },
      parts: [{ mesh: M.bench() }, { mesh: M.shadowM(), off: [0, 0, 0], s: [2.1, 1, 0.9], alpha: 0.5, name: "shadow" }],
      pick: { c: [0, 0.55, 0.05], h: [0.95, 0.55, 0.32] }, col: { hx: 0.95, hz: 0.32 },
      describe: (o) => ["Een houten bank met ijzeren poten.", `Op de rugleuning staat een plaatje: 'BANK ${o.idx + 1} · PERRON ${cfg.n || "—"}'.`, o.st.shadow ? "De schaduw onder de bank draait langzaam." : "De schaduw ligt stil onder de bank."],
      dyn(o, t) { o.parts[1].ry = o.st.shadow ? t * o.st.shadow : 0; },
    });
    const mkBin = (id, x, z, spare) => add({
      id, kind: "bin", label: "Prullenbak", pos: [x, 0, z], st: { hidden: !!spare, content: 0, shadow: 0 },
      parts: [{ mesh: M.binM(C.bin) }, { mesh: M.shadowM(), s: [1.0, 1, 1.0], alpha: 0.5 }],
      pick: { c: [0, 0.45, 0], h: [0.34, 0.5, 0.34] }, col: { hx: 0.32, hz: 0.32 },
      describe: (o) => ["Een metalen prullenbak.", `Je kijkt erin: ${BIN_CONTENT[o.st.content % BIN_CONTENT.length]}`],
      dyn(o, t) { o.parts[1].ry = o.st.shadow ? t * o.st.shadow : 0; },
    });
    const caseCols = [C.red, "#6a4630", "#2c4a7a", "#5a6a3a", "#7a5a90"];
    const mkCase = (id, x, z, ry, ci, spare) => {
      const o = add({
        id, kind: "case", label: "Koffer", pos: [x, 0, z], ry, st: { hidden: !!spare, name: ci % NAMES.length, drift: 0, shadow: 0 }, colIdx: ci,
        parts: [{ mesh: M.caseM(caseCols[ci % caseCols.length]), name: "body" }, { mesh: M.shadowM(), s: [0.95, 1, 0.5], alpha: 0.5 }],
        pick: { c: [0, 0.28, 0], h: [0.4, 0.3, 0.2] }, col: { hx: 0.4, hz: 0.25 },
        describe: (o) => ["Een achtergelaten koffer. Hij is dicht.", `Aan het handvat hangt een label: '${NAMES[o.st.name]} · PERRON ${cfg.n || "—"}'.`, o.st.drift ? "De koffer schuift heel langzaam over de grond." : "De koffer staat stil."],
        dyn(o, t, dt) { if (o.st.drift) { o.st.dz += o.st.drift * dt * 0.6; o.st.dx += o.st.drift * dt * 0.25; } o.parts[1].ry = o.st.shadow ? t * o.st.shadow : 0; },
      });
      return o;
    };
    const mkClock = (id, x, y, z, ry, sc, pole) => add({
      id, kind: "clock", label: "Stationsklok", pos: [x, y, z], ry, s: sc, st: { t: 430, mode: "stopped", tick: 0 },
      parts: [{ mesh: M.clockM() }, { mesh: M.faceM(), tex: T.clock() }, { mesh: M.faceBackM(), tex: T.clock() }, { mesh: M.hand(0.34, 0.07, "#1b1626"), off: [0, 0, 0.14], name: "hh" }, { mesh: M.hand(0.52, 0.045, "#1b1626"), off: [0, 0, 0.16], name: "mh" }, { mesh: M.hand(0.58, 0.02, "#b3303a"), off: [0, 0, 0.18], name: "sh" },
        { mesh: M.hand(0.34, 0.07, "#1b1626"), off: [0, 0, -0.14], ry: PI, name: "hhb" }, { mesh: M.hand(0.52, 0.045, "#1b1626"), off: [0, 0, -0.16], ry: PI, name: "mhb" }, { mesh: M.hand(0.58, 0.02, "#b3303a"), off: [0, 0, -0.18], ry: PI, name: "shb" },
        ...(pole ? [{ mesh: kit.mesh("clockpole", (b) => b.cyl(0, -1.3, 0, 0.06, 2.4, C.iron, { seg: 6 })), off: [0, -0.05, 0] }] : [])],
      pick: { c: [0, 0, 0], h: [0.8, 0.8, 0.3] },
      describe: (o) => [o.st.mode === "stopped" ? `De stationsklok staat stil op ${fmtTime(o.st.t)}.` : o.st.mode === "back" ? `De klok loopt, maar de wijzers draaien achteruit (${fmtTime(o.st.t)}).` : o.st.mode === "fwd" ? `De klok loopt gewoon vooruit (${fmtTime(o.st.t)}).` : `De klok tikt zenuwachtig (${fmtTime(o.st.t)}).`, "Onderaan staat in kleine letters: 'Hollow Central · 1911'."],
      dyn(o, t, dt) {
        const s = o.st;
        if (s.mode === "back") s.t -= dt * 4; else if (s.mode === "fwd") s.t += dt * 4; else if (s.mode === "jitter") s.t += Math.sin(t * 9) * dt * 6;
        const h = ((s.t / 60) % 12) / 12 * PI * 2, m = ((s.t % 60) / 60) * PI * 2, sec = s.mode === "stopped" ? 0 : (t * 2) % (PI * 2);
        const P = o.parts; P[3].rz = -h; P[4].rz = -m; P[5].rz = s.mode === "stopped" ? -PI / 2 * 0 : -sec;
        P[6].rz = h; P[7].rz = m; P[8].rz = s.mode === "stopped" ? 0 : sec;
      },
    });
    const boardRows = (n) => n === 0 ? [row("07:25", trainDest(1), "P2"), row("07:40", trainDest(2), "P3"), row("08:05", trainDest(3), "P4"), row("08:30", trainDest(4), "P5")] : [row("07:10", trainDest(n), `P${n}`), row("07:25", trainDest(n + 1), `P${(n % 5) + 1}`), row("07:40", trainDest(n + 2), `P${((n + 1) % 5) + 1}`), row("08:05", trainDest(n + 3), `P${((n + 2) % 5) + 1}`)];
    const mkBoard = (id, x, y, z, ry, hangs) => add({
      id, kind: "board", label: "Vertrekbord", pos: [x, y, z], ry, st: { rows: boardRows(cfg.n === undefined ? 1 : cfg.n), hue: "amber", blank: false, blink: true, scroll: 0 },
      parts: [{ mesh: M.frame(2.9, 1.5, 0.2, "#1a1626", "bframe"), off: [0, 0.75, 0] }, { mesh: M.flatPanel(2.6, 1.3, "bpanel"), off: [0, 0, 0.11], name: "scr" }, { mesh: M.flatPanel(2.6, 1.3, "bpanel"), off: [0, 0, -0.11], ry: PI, name: "scrB" }, ...(hangs ? [{ mesh: kit.mesh("brods", (b) => { b.cyl(-1.2, 1.2, 0, 0.02, 2.4, C.iron, { seg: 4 }); b.cyl(1.2, 1.2, 0, 0.02, 2.4, C.iron, { seg: 4 }); }), off: [0, 0.8, 0] }] : [])],
      pick: { c: [0, 0, 0], h: [1.5, 0.8, 0.25] },
      describe: (o) => o.st.blank ? ["Het vertrekbord is zwart. Er staat niets op."] : ["Het vertrekbord toont:", ...o.st.rows.slice(0, 5)],
      dyn(o, t) {
        const s = o.st, ph = Math.floor(t * 0.8) % 2, rows = s.scroll ? s.rows.map((_, i, a) => a[(i + Math.floor(t * 0.7)) % a.length]) : s.rows;
        const tx = T.board(rows, s.hue, s.blink && ph, s.blank); o.parts[1].tex = tx; o.parts[2].tex = tx;
      },
    });
    const mkPoster = (id, x, y, z, ry, v) => add({
      id, kind: "poster", label: "Reclameposter", pos: [x, y, z], ry, st: { variant: v, small: 0, hang: 0 }, baseVariant: v,
      parts: [{ mesh: M.frame(0.95, 1.4, 0.06, "#2a2038", "pframe"), off: [0, 0.7, 0] }, { mesh: M.flatPanel(0.82, 1.26, "ppanel"), off: [0, 0, 0.04], name: "art" }],
      pick: { c: [0, 0, 0], h: [0.5, 0.72, 0.15] },
      describe: (o) => [`Een oude reclameposter: '${POSTERS[o.st.variant % POSTERS.length].title}'.`, `Kleine letters onderaan: 'Geldig t/m ${o.st.small ? "31/12" : "12/04"} · Perron ${cfg.n || "—"}'.`],
      dyn(o) { o.parts[1].tex = T.poster(o.st.variant); o.parts[0].rz = o.st.hang; o.parts[1].rz = o.st.hang; },
    });
    const mkSign = (id, x, y, z, ry, text, sub, arrow, bg, hang) => add({
      id, kind: "sign", label: hang ? "Perronbord" : "Informatiebord", pos: [x, y, z], ry, st: { text, sub, arrow }, baseText: text,
      parts: [{ mesh: M.frame(1.5, 0.78, 0.1, "#141028", "sframe"), off: [0, 0.39, 0] }, { mesh: M.flatPanel(1.4, 0.7, "spanel"), off: [0, 0, 0.06], name: "f" }, { mesh: M.flatPanel(1.4, 0.7, "spanel"), off: [0, 0, -0.06], ry: PI, name: "b" },
        ...(hang ? [{ mesh: kit.mesh("srods", (b) => { b.cyl(-0.6, 1.3, 0, 0.015, 2.6, C.iron, { seg: 4 }); b.cyl(0.6, 1.3, 0, 0.015, 2.6, C.iron, { seg: 4 }); }), off: [0, 0.8, 0] }] : [])],
      pick: { c: [0, 0, 0], h: [0.75, 0.4, 0.15] }, bg,
      describe: (o) => [`Een bord met de tekst '${o.st.text}${o.st.sub ? " · " + o.st.sub : ""}'${o.st.arrow ? ` en een pijl ${o.st.arrow}` : ""}.`],
      dyn(o) { const tx = T.sign(o.st.text, o.st.sub, o.st.arrow, bg); o.parts[1].tex = tx; o.parts[2].tex = tx; },
    });
    const mkMachine = (id, x, z, ry) => add({
      id, kind: "machine", label: "Kaartjesautomaat", pos: [x, 0, z], ry, st: { hue: "blue", msg: 0 },
      parts: [{ mesh: M.machineM() }, { mesh: M.flatPanel(0.5, 0.5, "mscreen"), off: [-0.02, 1.35, 0.385], name: "scr" }, { mesh: M.shadowM(), s: [1.4, 1, 1.1], alpha: 0.5 }],
      pick: { c: [0, 1.0, 0], h: [0.56, 1.0, 0.4] }, col: { hx: 0.55, hz: 0.4 },
      use: (o, g) => g.say(["Je tikt op het scherm.", "De automaat piept: 'GEEN KAARTJES MEER BESCHIKBAAR'.", `Onderaan: 'Perron 0: niet in verkoop'.`]),
      describe: (o) => [`Het scherm toont: ${["'KIES UW BESTEMMING'", "'KIES UW BESTEMMING?'", "'U BENT AL HIER'"][o.st.msg % 3]}.`, o.st.hue === "red" ? "Het scherm is rood verkleurd." : "Het scherm gloeit blauw.", "Je kunt erop tikken om hem te gebruiken."],
      dyn(o) { const lines = [["KIES UW", "BESTEMMING", "", "▶ 1  2  3"], ["KIES UW", "BESTEMMING?", "", "▶ 1  2  3"], ["U BENT", "AL HIER", "", "▶ — — —"]][o.st.msg % 3]; o.parts[1].tex = T.screen(lines, o.st.hue); },
    });
    const mkSpeaker = (id, x, z, ry) => add({
      id, kind: "speaker", label: "Luidspreker", pos: [x, 0, z], ry, st: { msg: 0, mute: 0 },
      parts: [{ mesh: M.speakerM() }], pick: { c: [0, 1.85, 0.2], h: [0.3, 0.3, 0.3] }, col: { hx: 0.1, hz: 0.1 },
      use: (o, g) => g.announce(o), describe: (o) => ["Een luidspreker op een paal.", "Je kunt hem activeren om de omroep te laten klinken."],
    });
    const mkSwitch = (id, x, y, z, ry) => add({
      id, kind: "switch", label: "Lichtschakelaar", pos: [x, y, z], ry, st: { on: 1, want: 1 },
      parts: [{ mesh: M.switchM() }, { mesh: M.leverM(), off: [0, 0.16, 0.07], name: "lv" }], pick: { c: [0, 0.1, 0], h: [0.18, 0.25, 0.15] },
      use: (o, g) => { o.st.want = o.st.want ? 0 : 1; g.toggleLights(o.st.want); g.say([o.st.want ? "Klik. De lampen branden weer." : "Klik. Een deel van de lampen dooft."]); g.touched(o); },
      describe: (o) => ["Een lichtschakelaar. De hendel staat " + (o.st.want ? "omhoog." : "omlaag."), "Wat je zelf aanzet of uitzet, herstelt zich na een paar seconden."],
      dyn(o) { o.parts[1].rx = o.st.want ? -0.5 : 0.5; },
    });
    const mkLoket = (id, x, z, ry, n) => add({
      id, kind: "loket", label: "Kaartjesloket", pos: [x, 0, z], ry, st: {}, parts: [{ mesh: M.loket() }], pick: { c: [0, 1.4, 0], h: [1.5, 1.4, 0.8] }, col: { hx: 1.5, hz: 0.8 },
      describe: () => [`Loket ${n}. Het glas is beslagen, het lampje brandt nog.`, "Een briefje: 'Terug over 5 minuten.' Het is vergeeld."],
    });

    /* ----------------------------------------------------------- shell helpers */
    const shell = Mesh(), shellTiles = Mesh(), shellBrick = Mesh(), shellGlow = Mesh();
    void shell; void shellTiles; void shellBrick; void shellGlow;
    function Mesh() { return window.HollowGL.Mesh(); }

    function archShell(b, glow, x0, x1, halfW, wallZ0, wallZ1, len) {
      // far walls + window arches + roof
      for (const sx of [-1, 1]) {
        const wx = sx * (halfW + 0.3);
        // wall tiles handled by brick quad; windows as glowing panes
        for (let z = wallZ0 + 3; z < wallZ1 - 2; z += 5) {
          glow.quad([wx - sx * 0.05, 2.6, z + 1.2], [wx - sx * 0.05, 2.6, z - 1.2], [wx - sx * 0.05, 6.2, z - 1.2], [wx - sx * 0.05, 6.2, z + 1.2], "#7050e8", { e: 0.7 });
          for (let k = 0; k < 3; k++) glow.box(wx - sx * 0.1, 2.6 + k * 1.2, z, 0.1, 0.06, 2.6, C.iron);
          glow.box(wx - sx * 0.1, 2.6, z, 0.1, 3.6, 0.07, C.iron);
        }
      }
    }

    /* ============================================================ HALL */
    if (kind === "hall") {
      const W = 15, Dh = 22;
      const floor = Mesh(), walls = Mesh(), glow = Mesh(), roof = Mesh();
      floor.quad([-W, 0, Dh], [W, 0, Dh], [W, 0, -Dh], [-W, 0, -Dh], "#ffffff", { g: 0.7, uvs: [W / 2, Dh / 2] });
      stat(floor, T.tiles());
      walls.quad([-W, 0, -Dh], [W, 0, -Dh], [W, 9, -Dh], [-W, 9, -Dh], "#ffffff", { uvs: [6, 3.5] });
      walls.quad([W, 0, Dh], [-W, 0, Dh], [-W, 9, Dh], [W, 9, Dh], "#ffffff", { uvs: [6, 3.5] });
      walls.quad([-W, 0, Dh], [-W, 0, -Dh], [-W, 9, -Dh], [-W, 9, Dh], "#ffffff", { uvs: [9, 3.5] });
      walls.quad([W, 0, -Dh], [W, 0, Dh], [W, 9, Dh], [W, 9, -Dh], "#ffffff", { uvs: [9, 3.5] });
      stat(walls, T.brick());
      for (const sx of [-1, 1]) for (let z = -Dh + 4; z < Dh - 3; z += 6) {
        const x = sx * (W - 0.05);
        glow.quad([x, 3.2, z + 1.4], [x, 3.2, z - 1.4], [x, 7.6, z - 1.4], [x, 7.6, z + 1.4], "#7050e8", { e: 0.75, both: true });
        glow.box(x - sx * 0.05, 3.2, z, 0.1, 4.4, 0.08, C.iron); glow.box(x - sx * 0.05, 5.4, z, 0.1, 0.08, 2.9, C.iron);
      }
      glow.quad([-9, 3.2, -Dh + 0.05], [9, 3.2, -Dh + 0.05], [9, 8.4, -Dh + 0.05], [-9, 8.4, -Dh + 0.05], "#6a42dc", { e: 0.55, both: true });
      for (let x = -9; x <= 9; x += 3) glow.box(x, 3.2, -Dh + 0.1, 0.1, 5.2, 0.1, C.iron);
      glow.vault(-Dh + 0.5, Dh - 0.5, W, 8.8, 5.6, 4, C.iron2, "#6a44d8", { seg: 12, glow: 0.5 });
      stat(glow, null);
      const pill = Mesh();
      for (const sx of [-1, 1]) for (let z = -Dh + 5; z < Dh - 2; z += 8) { pill.box(sx * 9, 0, z, 1.2, 0.5, 1.2, C.stoneL); pill.box(sx * 9, 0.5, z, 0.9, 7.6, 0.9, C.stone); pill.box(sx * 9, 8.1, z, 1.2, 0.4, 1.2, C.stoneL); }
      stat(pill, null);
      // gate arch to platforms
      const gate = Mesh();
      gate.box(-3.2, 0, -Dh + 0.6, 0.8, 5.4, 1.2, C.stoneL); gate.box(3.2, 0, -Dh + 0.6, 0.8, 5.4, 1.2, C.stoneL); gate.box(0, 5.4, -Dh + 0.6, 7.2, 0.8, 1.2, C.stoneL);
      gate.quad([-2.8, 0, -Dh + 0.1], [2.8, 0, -Dh + 0.1], [2.8, 5.4, -Dh + 0.1], [-2.8, 5.4, -Dh + 0.1], "#0b0716", { e: 0.1 });
      stat(gate, null);
      // objects
      mkClock("hall-clock", 0, 6.6, -Dh + 1.2, 0, 2.0, false);
      mkBoard("hall-board", -7, 4.4, -Dh + 1.2, 0, false);
      mkBoard("hall-board2", 7, 4.4, -Dh + 1.2, 0, false);
      mkSign("hall-sign", 0, 5.9, -Dh + 1.3, 0, "NAAR DE PERRONS", "", "", "#1c2d6b", false).s = 1.6;
      [-1, 1].forEach((sx, i) => { for (let k = 0; k < 3; k++) mkLoket(`loket${i}${k}`, sx * -13.5 + (sx > 0 ? 0 : 0), -8 + k * 6, sx > 0 ? PI / 2 : -PI / 2, i * 3 + k + 1).pos[0] = sx * 13.6; });
      S.objs.filter((o) => o.kind === "loket").forEach((o) => { o.ry = o.pos[0] < 0 ? PI / 2 : -PI / 2; });
      mkMachine("hall-machine", -11.6, 9, PI / 2);
      [[-3, 10, 0.2], [3, 10, -0.15], [-5, -2, PI / 2], [6, -3, -PI / 2]].forEach((b, i) => { mkBench(`hall-bench${i}`, b[0], b[1], b[2]).idx = i; });
      [[-8, 4], [8, 3], [0, -8]].forEach((b, i) => mkBin(`hall-bin${i}`, b[0], b[1]));
      [[-2, 12.5, 0.4, 0], [4.5, 9, -0.6, 1], [-6.2, -2.4, 1.2, 2], [7, -4, 0.2, 3]].forEach((c, i) => mkCase(`hall-case${i}`, c[0], c[1], c[2], c[3]));
      [-1, 1].forEach((sx, i) => mkPoster(`hall-poster${i}`, sx * 14.9, 1.4, 10 - i * 4, sx > 0 ? -PI / 2 : PI / 2, i * 2));
      mkSpeaker("hall-speaker", 1.5, 16, 0);
      mkSwitch("hall-switch", -14.7, 1.4, 14, PI / 2);
      for (let i = 0; i < 6; i++) mkLamp(`hall-lamp${i}`, (i % 2 ? 4.5 : -4.5), 6.4, -16 + Math.floor(i / 2) * 15, true);
      const gateObj = add({ id: "hall-gate", kind: "gate", label: "Perronpoort", pos: [0, 0, -Dh + 0.7], st: {}, parts: [], pick: { c: [0, 2.2, 0], h: [3, 2.6, 0.6] }, describe: () => ["De poort naar de perrons. Daarachter hoor je een trein stilstaan."], use: (o, g) => g.gate() });
      void gateObj;
      for (const o of S.objs) if (o.kind === "bench") o.idx = parseInt(o.id.slice(-1), 10);
      S.walls = [[-W, -Dh, W, -Dh + 0.4]];
      S.bounds = { x0: -W + 0.8, x1: W - 0.8, z0: -Dh + 1.4, z1: Dh - 0.8 };
      S.spawn = { pos: [0, 1.65, 17], yaw: 0, pitch: -0.04 };
      S.env = { amb: "#8a76d0", fog: "#221848", fogD: 0.014, mist: 0.5 };
      for (let i = 0; i < 4; i++) light(null, [-9 + (i % 2) * 18, 5, -10 + Math.floor(i / 2) * 20], "#8a60ff", 18, 0.5);
    }

    /* ============================================================ PLATFORM (+ exterior train) */
    if (kind === "platform") {
      const n = cfg.n, Z0 = -12, Z1 = 60, HW = 16, PX = 4.8, TX = 6.6, WAG = cfg.wagons;
      const floor = Mesh(), edge = Mesh(), track = Mesh(), walls = Mesh(), glow = Mesh(), pill = Mesh(), tun = Mesh();
      floor.quad([-PX, 0, Z1], [PX, 0, Z1], [PX, 0, Z0], [-PX, 0, Z0], "#ffffff", { g: 0.85, uvs: [PX * 2 / 4, (Z1 - Z0) / 4] });
      floor.quad([10.2, 0, Z1], [15.5, 0, Z1], [15.5, 0, Z0], [10.2, 0, Z0], "#ffffff", { g: 0.8, uvs: [1.3, (Z1 - Z0) / 4] });
      floor.quad([-15.5, 0, Z1], [-10.2, 0, Z1], [-10.2, 0, Z0], [-15.5, 0, Z0], "#ffffff", { g: 0.8, uvs: [1.3, (Z1 - Z0) / 4] });
      stat(floor, T.tiles());
      // platform sides, yellow line, track bed
      for (const [x0, x1] of [[-PX, PX], [10.2, 15.5], [-15.5, -10.2]]) { edge.box((x0 + x1) / 2, -1.15, (Z0 + Z1) / 2, x1 - x0, 1.15, Z1 - Z0, C.stoneD, { top: C.stoneD }); }
      edge.box(4.05, 0.004, (Z0 + Z1) / 2, 0.3, 0.01, Z1 - Z0, C.yellow, { e: 0.12, noBottom: true });
      edge.box(-4.05, 0.004, (Z0 + Z1) / 2, 0.3, 0.01, Z1 - Z0, C.yellow, { e: 0.12, noBottom: true });
      edge.box(PX - 0.04, -0.03, (Z0 + Z1) / 2, 0.18, 0.08, Z1 - Z0, "#7a7090");
      edge.box(-PX + 0.04, -0.03, (Z0 + Z1) / 2, 0.18, 0.08, Z1 - Z0, "#7a7090");
      for (const tx of [TX, -TX]) {
        track.box(tx, -1.15, (Z0 + Z1) / 2, 4.6, 0.25, Z1 - Z0, C.ballast);
        for (let z = Z0 + 0.3; z < Z1; z += 0.72) track.box(tx, -0.9, z, 2.5, 0.12, 0.26, C.sleeper);
        for (const dx of [-0.72, 0.72]) track.box(tx + dx, -0.78, (Z0 + Z1) / 2, 0.1, 0.14, Z1 - Z0, C.rail, { g: 0.5 });
      }
      track.box(0, -1.15, (Z0 + Z1) / 2, 0.01, 0.01, 0.01, C.ballast);
      stat(edge, null); stat(track, null);
      walls.quad([-HW, -1.2, Z0], [HW, -1.2, Z0], [HW, 10, Z0], [-HW, 10, Z0], "#ffffff", { uvs: [8, 5] });
      walls.quad([HW, -1.2, Z1], [-HW, -1.2, Z1], [-HW, 10, Z1], [HW, 10, Z1], "#ffffff", { uvs: [8, 5] });
      walls.quad([-HW, -1.2, Z1], [-HW, -1.2, Z0], [-HW, 10, Z0], [-HW, 10, Z1], "#ffffff", { uvs: [(Z1 - Z0) / 8, 5] });
      walls.quad([HW, -1.2, Z0], [HW, -1.2, Z1], [HW, 10, Z1], [HW, 10, Z0], "#ffffff", { uvs: [(Z1 - Z0) / 8, 5] });
      stat(walls, T.brick());
      archShell(null, glow, 0, 0, HW - 0.3, Z0, Z1);
      glow.vault(Z0 + 0.5, Z1 - 0.5, HW, 6.5, 6.2, 4, C.iron2, "#6a44d8", { seg: 12, glow: cfg.dark ? 0.36 : 0.52 });
      stat(glow, null);
      for (let z = Z0 + 6; z < Z1 - 2; z += 8) { pill.box(-3.5, 0, z, 1.1, 0.5, 1.1, C.stoneL); pill.box(-3.5, 0.5, z, 0.8, 5.6, 0.8, C.stone); pill.box(-3.5, 6.1, z, 1.1, 0.4, 1.1, C.stoneL); }
      for (const z of [Z0 + 0.4, Z1 - 0.4]) for (const tx of [TX, -TX]) {
        const zz = z < 0 ? Z0 + 0.08 : Z1 - 0.08, sg = z < 0 ? 1 : -1;
        tun.box(tx - 2.6, -1.2, zz, 0.7, 6.1, 0.4, C.stoneL); tun.box(tx + 2.6, -1.2, zz, 0.7, 6.1, 0.4, C.stoneL); tun.box(tx, 4.9, zz, 6.0, 0.9, 0.4, C.stoneL);
        tun.quad([tx - 2.3, -1.2, zz + 0.2 * sg], [tx + 2.3, -1.2, zz + 0.2 * sg], [tx + 2.3, 4.9, zz + 0.2 * sg], [tx - 2.3, 4.9, zz + 0.2 * sg], "#05030c", { both: true });
        for (const dx of [-0.8, 0.8]) tun.box(tx + dx, 0.6, zz - sg * 0.4, 0.2, 0.2, 0.1, "#ffa24a", { e: 1 });
      }
      stat(pill, null); stat(tun, null);
      for (const sz of [Z0 + 0.4, Z1 - 0.4]) for (const sx of [0]) light(null, [sx, 1, sz + (sz < 0 ? 3 : -3)], "#ff9a40", 11, 0.55);
      // lamps along the platform (posts at the yellow line + a few hanging)
      let li = 0;
      for (let z = Z0 + 14; z < Z1 - 4; z += 12) mkLamp(`lamp${li++}`, 2.7, z + (r() * 2 - 1), false, 0);
      for (let z = Z0 + 8; z < Z1 - 4; z += 14) mkLamp(`lamp${li++}`, -1.2, z, true);
      // layout cells (stable per platform)
      const cells = []; for (let z = 2; z < 56; z += 3.6) for (const x of [-2.4, 0.2, 2.1]) cells.push([x + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.6]);
      for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      const take = () => cells.pop();
      const ncase = cfg.cases, nbench = cfg.benches, nbin = cfg.bins;
      for (let i = 0; i < nbench; i++) { const c = take(); const o = mkBench(`bench${i}`, c[0] > 1 ? 1.6 : c[0], c[1], r() > 0.6 ? 0.12 : -0.08); o.idx = i; }
      for (let i = 0; i < nbin; i++) { const c = take(); mkBin(`bin${i}`, c[0], c[1]).st.content = i % 3; }
      for (let i = 0; i < ncase; i++) { const c = take(); mkCase(`case${i}`, c[0], c[1], r() * PI, i); }
      // spare (hidden at baseline) objects: can appear as "extra object" anomalies
      { const c = take(); mkCase("case-extra", c[0], c[1], 0.5, 4, true); const c2 = take(); mkBench("bench-extra", c2[0] > 1 ? 1.6 : c2[0], c2[1], 0, true).idx = 9; const c3 = take(); mkBin("bin-extra", c3[0], c3[1], true); }
      // posters on the pillars
      for (let i = 0; i < cfg.posters; i++) mkPoster(`poster${i}`, -3.5 + 0.42, 1.5, Z0 + 6 + (3 + i * 2) * 8, PI / 2, (n + i * 2) % 5);
      // clock, boards, signs
      mkClock("clock", -2.0, 4.0, 26, 0, 1, true).pos[1] = 3.9;
      mkBoard("board", 0.3, 4.0, 14, 0, true);
      mkSign("platsign", 1.0, 4.4, 38, 0, n === 0 ? "PERRON 0" : `PERRON ${n}`, "", "→", "#1c2d6b", true);
      mkSign("infosign", -3.0 + 0.45, 2.6, Z0 + 6 + 8 * 6, PI / 2, "UITGANG", "", "←", "#22503a", false);
      if (cfg.machine) mkMachine("machine", -3.0, 46, PI / 2).pos[0] = -3.1;
      mkSpeaker("speaker", -2.4, 8, 0);
      mkSwitch("switch", -3.1, 1.4, Z0 + 6 + 8 * 4, PI / 2);
      // exterior train
      const tz0 = 7;
      for (let i = 0; i < WAG + 1; i++) {
        const zc = tz0 + 5 + i * 10.2, g = `w${i}`, spare = i === WAG;
        add({ id: `wagon${i}`, kind: "wagon", label: `Wagon ${i + 1}`, group: g, train: true, pos: [TX + 0.7 + 0.0, 0, zc], st: { hidden: spare }, parts: [{ mesh: M.wagonM() }], pick: { c: [0, 1.0, 0], h: [1.6, 2.0, 5.0] },
          describe: (o) => [`Wagon ${i + 1} van de oude passagierstrein.`, `Op de zijkant: '${n === 0 ? "—" : "HC " + (1100 + i * 7 + n)}'.`] });
        [-2.5, 2.5].forEach((dz, k) => add({ id: `tdoor${i}-${k}`, kind: "tdoor", label: "Treindeur", group: g, train: true, wagon: i, side: k, pos: [PX + 0.23, 0.12 + 1.02, zc + dz], st: { hidden: spare, want: i === 0 && k === 0 ? 1 : 0, open: i === 0 && k === 0 ? 1 : 0, auto: 0 },
          parts: [{ mesh: M.doorM(), name: "d" }], pick: { c: [0, 0, 0], h: [0.3, 1.0, 0.7] },
          describe: (o) => [o.st.open > 0.9 ? "De schuifdeur staat open. Je kunt instappen." : "De schuifdeur is dicht.", o.st.auto ? "De deur beweegt vanzelf, zonder dat iemand hem aanraakt." : "Een rode strook loopt over de onderkant."],
          use: (o, g2) => g2.door(o),
          dyn(o, t, dt) { const s = o.st; if (s.auto) s.want = (Math.floor(t / 4) % 2) ? 1 : 0; s.open += Math.sign(s.want - s.open) * Math.min(Math.abs(s.want - s.open), dt * 1.1); o.parts[0].off = [0, 0, s.open * 1.15]; } }));
        [-4.0, -0.85, 0.85, 4.0].forEach((dz, k) => add({ id: `twin${i}-${k}`, kind: "twin", label: "Treinraam", group: g, train: true, wagon: i, pos: [PX + 0.2, 0.12 + 1.5, zc + dz], st: { hidden: spare, dark: 0 },
          parts: [{ mesh: M.winM(), name: "glass" }, { mesh: M.winFrame() }], pick: { c: [0, 0, 0], h: [0.2, 0.55, 0.65] },
          describe: (o) => [o.st.dark ? "Het raam is donker. Er brandt geen licht in de coupé erachter." : "Door het raam zie je de verlichte coupé: rode stoelen en een warm plafondlicht."],
          dyn(o) { o.parts[0].tint = o.st.dark ? [0.05, 0.04, 0.12] : [1, 1, 1]; o.parts[0].emit = o.st.dark ? -0.6 : 0; } }));
        add({ id: `tdest${i}`, kind: "tdest", label: "Bestemmingsbord", group: g, train: true, wagon: i, pos: [PX + 0.22, 0.12 + 2.5, zc], st: { hidden: spare, text: trainDest(n), hue: "amber" },
          parts: [{ mesh: M.frame(1.8, 0.3, 0.05, "#120e1e", "dframe"), off: [0, 0.15, 0] }, { mesh: M.flatPanel(1.7, 0.26, "dpanel"), off: [0, 0, 0.03], name: "t" }], ry: -PI / 2, pick: { c: [0, 0, 0], h: [0.95, 0.2, 0.15] },
          describe: (o) => [`Op het bestemmingsbord staat: '${o.st.text}'.`],
          dyn(o) { o.parts[1].tex = T.dest("→ " + o.st.text, o.st.hue); } });
      }
      // fix exterior door/window/dest orientation: they live on the platform-facing (-x) side of the wagon
      for (const o of S.objs) if (o.kind === "tdoor" || o.kind === "twin") o.ry = 0;
      S.walls = [];
      S.bounds = { x0: -PX + 0.5, x1: PX - 0.7, z0: Z0 + 1.0, z1: Z1 - 1.0 };
      S.spawn = { pos: [1.2, 1.65, 52], yaw: 0, pitch: -0.03 };
      S.env = { amb: cfg.dark ? "#52428f" : "#7a68c4", fog: cfg.dark ? "#120c28" : "#1e1540", fogD: cfg.dark ? 0.034 : 0.02, mist: 0.7 };
      S.trainZ0 = tz0;
    }

    /* ============================================================ TRAIN INTERIOR */
    if (kind === "train") {
      const WAG = cfg.wagons, n = cfg.n, L = 10;
      const sh = Mesh(), win = Mesh();
      // one long shell for all baseline wagons is built per wagon as an object so a missing wagon disappears with its contents
      for (let i = 0; i < WAG; i++) {
        const z0 = i * L, g = `w${i}`, b = Mesh();
        b.quad([-1.5, 0, z0], [1.5, 0, z0], [1.5, 0, z0 + L], [-1.5, 0, z0 + L], "#4c4452", { g: 0.35 });
        b.quad([-1.5, 2.7, z0 + L], [1.5, 2.7, z0 + L], [1.5, 2.7, z0], [-1.5, 2.7, z0], "#8e7a66", { e: 0.1 });
        b.quad([-1.5, 0, z0 + L], [-1.5, 2.7, z0 + L], [-1.5, 2.7, z0], [-1.5, 0, z0], "#8c7864");
        b.quad([1.5, 0, z0], [1.5, 2.7, z0], [1.5, 2.7, z0 + L], [1.5, 0, z0 + L], "#8c7864");
        b.quad([1.5, 0, z0], [-1.5, 0, z0], [-1.5, 2.7, z0], [1.5, 2.7, z0], "#7d6b5b");
        b.quad([-1.5, 0, z0 + L], [1.5, 0, z0 + L], [1.5, 2.7, z0 + L], [-1.5, 2.7, z0 + L], "#7d6b5b");
        for (const sx of [-1, 1]) { b.box(sx * 1.46, 0, z0 + L / 2, 0.08, 0.9, L, "#4c3f4a"); b.box(sx * 1.46, 2.2, z0 + L / 2, 0.08, 0.5, L, "#5c4c56"); for (const dz of [0, 2.5, 5, 7.5, 10]) b.box(sx * 1.46, 0.9, z0 + dz, 0.1, 1.3, 0.14, "#5e5160"); }
        // partition (two coupés) with a doorway
        b.box(-1.0, 0, z0 + 5, 1.0, 2.7, 0.08, "#8a7664"); b.box(1.0, 0, z0 + 5, 1.0, 2.7, 0.08, "#8a7664"); b.box(0, 2.1, z0 + 5, 1.2, 0.6, 0.08, "#8a7664");
        // sliding connection doors (decor, glass)
        if (i > 0) { b.box(-0.8, 0, z0 + 0.02, 0.6, 2.2, 0.06, "#394594"); b.box(0.8, 0, z0 + 0.02, 0.6, 2.2, 0.06, "#394594"); }
        if (i === 0) b.quad([-0.55, 0.05, z0 + 0.03], [0.55, 0.05, z0 + 0.03], [0.55, 2.2, z0 + 0.03], [-0.55, 2.2, z0 + 0.03], "#1a1430", { e: 0.2 });
        // ceiling light frames
        const o = add({ id: `ishell${i}`, kind: "ishell", label: "Wagon", group: g, train: true, pos: [0, 0, 0], st: {}, parts: [{ mesh: b.build(kit.gl) }] });
        void o;
        // lights + panel light objects
        [1.8, 5, 8.2].forEach((dz, k) => {
          const tl = add({ id: `tlight${i}-${k}`, kind: "tlight", label: "Binnenverlichting", group: g, train: true, coupe: `${g}${k < 2 ? "a" : "b"}`, pos: [0, 2.66, z0 + dz], st: { lc: [1, 0.9, 0.7], on: 1, flick: 0 }, parts: [{ mesh: M.panelLight() }], pick: { c: [0, 0, 0], h: [0.3, 0.2, 0.55] },
            describe: (o) => [o.st.on ? `Een plafondlamp. Het licht is ${lampColorName(o.st.lc)}.` : "Een plafondlamp. Hij is uit.", o.st.flick ? "De lamp flikkert." : "De lamp brandt gelijkmatig."],
            dyn(o, t) { const s = o.st; let kk = s.on ? 1 : 0; if (s.flick) kk *= (Math.sin(t * 23 + o.ph) > -0.2 ? 1 : 0.2); o.light.k = kk * 0.95; o.light.c = s.lc; o.parts[0].tint = s.on ? s.lc.map((v) => Math.min(1.2, v)) : [0.12, 0.1, 0.14]; o.parts[0].emit = s.on ? 0.9 : -0.9; } });
          tl.ph = r() * 6; tl.light = light(tl, [0, 2.4, z0 + dz], [1, 0.9, 0.7], 8, 1.7);
        });
        // seats
        const seatCols = [C.seat, C.seat];
        const rows = { l: [1.0, 4.0, 6.0, 9.0], r: [0.9, 1.9, 2.9, 3.9, 6.1, 7.1, 8.1, 9.1] };
        for (const [side, zs] of Object.entries(rows)) zs.forEach((dz, k) => {
          const x = side === "l" ? -1.02 : 1.02, co = dz < 5 ? "a" : "b";
          add({ id: `seat${i}-${side}${k}`, kind: "seat", label: "Zitplaats", group: g, train: true, coupe: `${g}${co}`, pos: [x, 0, z0 + dz], ry: 0, st: { col: 0 }, parts: [{ mesh: M.seatM(seatCols[0]), name: "s" }], pick: { c: [0, 0.55, 0], h: [0.45, 0.55, 0.3] }, col: { hx: 0.4, hz: 0.28 },
            describe: (o) => ["Een rode zitbank voor twee personen.", o.st.col === 1 ? "De bekleding heeft een andere kleur dan de rest." : "De bekleding is versleten maar heel."],
            dyn(o) { o.parts[0].tint = o.st.col === 1 ? [0.55, 0.7, 1.3] : o.st.col === 2 ? [1.1, 1.0, 0.55] : [1, 1, 1]; } });
        });
        // luggage racks
        for (const sx of [-1, 1]) add({ id: `rack${i}-${sx < 0 ? "l" : "r"}`, kind: "rack", label: "Bagagerek", group: g, train: true, pos: [sx * 1.25, 1.85, z0 + 5], st: { item: 0 }, parts: [{ mesh: M.rackM() }, { mesh: M.caseM("#6a4630"), off: [0, 0.04, -2.2], s: 0.7, name: "bag" }], pick: { c: [0, 0.1, 0], h: [0.3, 0.2, 4.8] },
          describe: (o) => ["Een metalen bagagerek boven de stoelen.", o.st.item ? "Op het rek ligt een tas." : "Het rek is leeg."], dyn(o) { o.parts[1].alpha = o.st.item ? 1 : 0; o.parts[1].s = o.st.item ? 0.8 : 0.0001; } });
        // luggage on a seat (spare)
        add({ id: `luggage${i}`, kind: "case", label: "Koffer", group: g, train: true, pos: [0.95, 0.5, z0 + 3.0], ry: 0.2, st: { hidden: i !== 0, name: i % NAMES.length, drift: 0, shadow: 0 }, parts: [{ mesh: M.caseM("#4a3a30") }], pick: { c: [0, 0.28, 0], h: [0.4, 0.3, 0.2] },
          describe: (o) => ["Een koffer op de zitplaats.", `Label: '${NAMES[o.st.name]} · PERRON ${n || "—"}'.`] });
        // interior destination sign above the connecting door
        add({ id: `idest${i}`, kind: "tdest", label: "Bestemmingsbord", group: g, train: true, wagon: i, pos: [0, 2.35, z0 + 0.12], st: { text: trainDest(n), hue: "amber" }, ry: 0,
          parts: [{ mesh: M.frame(1.5, 0.28, 0.05, "#120e1e", "idframe"), off: [0, 0.14, 0] }, { mesh: M.flatPanel(1.42, 0.24, "idpanel"), off: [0, 0, 0.03], name: "t" }], pick: { c: [0, 0, 0], h: [0.8, 0.18, 0.12] },
          describe: (o) => [`Het bestemmingsbord toont: '${o.st.text}'.`], dyn(o) { o.parts[1].tex = T.dest("→ " + o.st.text, o.st.hue); } });
        // windows (both sides, 4 each) with the violet outside + exit doors on the platform side
        for (const sx of [-1, 1]) [0.9, 3.9, 6.1, 9.1].forEach((dz, k) => {
          if (sx < 0 && (dz === 3.9 || dz === 6.1)) { /* keep: still windows */ }
          add({ id: `iwin${i}-${sx < 0 ? "l" : "r"}${k}`, kind: "iwin", label: "Raam", group: g, train: true, pos: [sx * 1.49, 1.3, z0 + dz + (dz === 3.9 ? -0.1 : dz === 6.1 ? 0.1 : 0)], ry: sx < 0 ? 0 : PI, st: { view: 0, dark: 0 },
            parts: [{ mesh: kit.mesh("iwin", (bb) => { bb.quad([0, -0.45, -0.5], [0, -0.45, 0.5], [0, 0.45, 0.5], [0, 0.45, -0.5], "#7a55e8", { e: 0.6 }); bb.box(0, -0.5, 0, 0.05, 0.06, 1.1, C.iron); bb.box(0, 0.45, 0, 0.05, 0.06, 1.1, C.iron); }), name: "g" }], pick: { c: [0, 0, 0], h: [0.15, 0.5, 0.55] },
            describe: (o) => [o.st.dark ? "Het raam is zwart. Je ziet alleen je eigen spiegelbeeld niet." : o.st.view === 1 ? "Door het raam zie je een groen verlicht station dat er niet hoort te zijn." : o.st.view === 2 ? "Buiten brandt een rood licht." : "Buiten zie je paarse mist en de schaduw van pilaren."],
            dyn(o, t) { const v = o.st.view; o.parts[0].tint = o.st.dark ? [0.03, 0.02, 0.06] : v === 1 ? [0.45, 1.1, 0.6] : v === 2 ? [1.5, 0.4, 0.4] : [0.8 + 0.08 * Math.sin(t * 0.8), 0.8, 1.0]; } });
        });
        // exit doors on the platform side (x = -1.5)
        [2.5, 7.5].forEach((dz, k) => add({ id: `edoor${i}-${k}`, kind: "edoor", label: "Uitgang", group: g, train: true, wagon: i, side: k, pos: [-1.47, 0, z0 + dz], st: {}, parts: [{ mesh: kit.mesh("edoor", (bb) => { bb.box(0, 0, 0, 0.08, 2.1, 1.2, "#394594"); bb.box(0, 0.9, 0, 0.1, 0.8, 0.8, "#cfe8ff", { e: 0.5 }); }) }], pick: { c: [0, 1.05, 0], h: [0.2, 1.05, 0.65] },
          describe: () => ["Een schuifdeur naar het perron."], use: (o, g2) => g2.exitTrain(o) }));
      }
      S.bounds = { x0: -1.2, x1: 1.2, z0: 0.4, z1: WAG * L - 0.4 };
      S.spawn = { pos: [-0.5, 1.65, 3], yaw: PI / 2, pitch: 0 };
      S.env = { amb: "#7d6a62", fog: "#2a1e3c", fogD: 0.03, mist: 0.0 };
    }

    // freeze normal states
    for (const o of S.objs) { o.base = clone(o.st); }
    S.resetState = () => { for (const o of S.objs) { o.st = clone(o.base); o.forced = false; o.touchedAt = 0; } for (const L of S.lights) { L.k = 1; } };
    return S;
  }

  window.HollowScenes = { build, DEST, NAMES, trainDest, fmtTime, row, boardRows: null, BIN_CONTENT };
})();
