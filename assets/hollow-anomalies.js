/*
 * Hollow's Last Station — anomaly catalogue, difficulty profiles and round generator.
 * ------------------------------------------------------------------------------------------
 * An anomaly NEVER edits an object's `base` (the stored normal state). It only changes the live
 * `st` of one or more objects (or the global `env` of the round) after `scene.resetState()`.
 * Every definition has a category (visual / motion / env / train), a tier 1–5 (how subtle it is)
 * and an optional `inspect` flag (only visible when the player examines the object).
 * `run(ctx)` returns { targets:[objectId | 'env'], desc } or null when it cannot be applied.
 */
(() => {
  "use strict";
  const { DEST, trainDest, row } = window.HollowScenes;
  const defs = [];
  const def = (id, cat, tier, name, run, opt = {}) => defs.push({ id, cat, tier, name, run, inspect: !!opt.inspect, tiers: opt.tiers });

  const live = (ctx, kinds, scene) => ctx.all().filter((o) => kinds.includes(o.kind) && !o.st.hidden && !ctx.used.has(o.id) && (!scene || o.scene === scene));
  const choose = (ctx, arr) => (arr.length ? arr[Math.floor(ctx.rnd() * arr.length)] : null);
  const mark = (ctx, o) => ctx.used.add(o.id);
  const byTier = (t, a) => a[Math.min(a.length - 1, Math.max(0, t - 1))];

  /* ---------------------------------------------------------------- VISUAL */
  for (const [kind, nm, tr] of [["bench", "Een bank is verdwenen", 1], ["case", "Een koffer is verdwenen", 1], ["bin", "Een prullenbak is verdwenen", 2], ["poster", "Een poster is verdwenen", 2], ["sign", "Een bord is verdwenen", 3], ["machine", "De kaartjesautomaat is verdwenen", 3], ["speaker", "Een luidspreker is verdwenen", 4]]) {
    def(`v_vanish_${kind}`, "visual", tr, nm, (ctx) => {
      const o = choose(ctx, live(ctx, [kind], "platform").filter((x) => x.id !== "infosign" || true)); if (!o) return null;
      o.st.hidden = true; mark(ctx, o); return { targets: [o.id], desc: `${o.label} (${o.id}) is verdwenen` };
    });
  }
  def("v_vanish_lamp", "visual", 2, "Een stationslamp is uitgevallen", (ctx) => { const o = choose(ctx, live(ctx, ["lamp"], "platform")); if (!o) return null; o.st.on = 0; mark(ctx, o); return { targets: [o.id], desc: "Een stationslamp brandt niet meer" }; });

  for (const [kind, nm] of [["case", "Een koffer staat op een andere plek"], ["bench", "Een bank staat op een andere plek"], ["bin", "Een prullenbak staat op een andere plek"]]) {
    def(`v_move_${kind}`, "visual", 1, nm, (ctx) => {
      const o = choose(ctx, live(ctx, [kind], "platform")); if (!o) return null;
      const d = byTier(ctx.tier, [3.0, 1.6, 0.75, 0.38, 0.2]), ax = ctx.rnd() > 0.5 ? 0 : 2, dir = ctx.rnd() > 0.5 ? 1 : -1;
      const bnd = ctx.P.bounds, np = o.pos[ax] + dir * d, lo = ax === 0 ? bnd.x0 : bnd.z0, hi = ax === 0 ? bnd.x1 : bnd.z1;
      const v = np < lo || np > hi ? -dir * d : dir * d;
      if (ax === 0) o.st.dx = v; else o.st.dz = v; if (ctx.tier >= 4) o.st.dry = 0.28;
      mark(ctx, o); return { targets: [o.id], desc: `${o.label} staat ${d < 0.5 ? "iets" : "een stuk"} verderop dan normaal` };
    }, { tiers: [1, 2, 3, 4, 5] });
  }
  for (const [kind, nm] of [["case", "Een koffer heeft een andere kleur"], ["bench", "Een bank heeft een andere kleur"], ["bin", "Een prullenbak heeft een andere kleur"]]) {
    def(`v_color_${kind}`, "visual", 1, nm, (ctx) => {
      const o = choose(ctx, live(ctx, [kind], "platform")); if (!o) return null;
      o.st.tint = byTier(ctx.tier, [[0.4, 1.5, 0.6], [1.4, 0.7, 0.5], [0.72, 0.85, 1.25], [0.84, 0.92, 1.15], [0.9, 0.95, 1.1]]);
      mark(ctx, o); return { targets: [o.id], desc: `${o.label} heeft een andere kleur` };
    }, { tiers: [1, 2, 3, 4, 5] });
  }
  def("v_color_machine", "visual", 2, "Het scherm van de kaartjesautomaat is rood", (ctx) => { const o = choose(ctx, live(ctx, ["machine"], "platform")); if (!o) return null; o.st.hue = "red"; mark(ctx, o); return { targets: [o.id], desc: "Het scherm van de automaat is rood" }; });
  def("v_machine_msg", "visual", 3, "De automaat toont een andere tekst", (ctx) => { const o = choose(ctx, live(ctx, ["machine"], "platform")); if (!o) return null; o.st.msg = ctx.tier >= 4 ? 1 : 2; mark(ctx, o); return { targets: [o.id], desc: "De automaat toont een andere tekst dan normaal" }; });
  def("v_extra_case", "visual", 1, "Er staat een extra koffer", (ctx) => { const o = ctx.P.byId["case-extra"]; if (!o || ctx.used.has(o.id)) return null; o.st.hidden = false; mark(ctx, o); return { targets: [o.id], desc: "Er staat een koffer die er normaal niet staat" }; });
  def("v_extra_bench", "visual", 2, "Er staat een extra bank", (ctx) => { const o = ctx.P.byId["bench-extra"]; if (!o || ctx.used.has(o.id)) return null; o.st.hidden = false; mark(ctx, o); return { targets: [o.id], desc: "Er staat een extra bank" }; });
  def("v_extra_bin", "visual", 2, "Er staat een extra prullenbak", (ctx) => { const o = ctx.P.byId["bin-extra"]; if (!o || ctx.used.has(o.id)) return null; o.st.hidden = false; mark(ctx, o); return { targets: [o.id], desc: "Er staat een extra prullenbak" }; });
  def("v_poster_art", "visual", 1, "Een poster toont een andere afbeelding", (ctx) => { const o = choose(ctx, live(ctx, ["poster"], "platform")); if (!o) return null; o.st.variant = (o.base.variant + 2) % 5; mark(ctx, o); return { targets: [o.id], desc: "Een poster toont een andere afbeelding" }; });
  def("v_poster_tilt", "visual", 4, "Een poster hangt scheef", (ctx) => { const o = choose(ctx, live(ctx, ["poster"], "platform")); if (!o) return null; o.st.hang = byTier(ctx.tier, [0.4, 0.3, 0.2, 0.12, 0.07]); mark(ctx, o); return { targets: [o.id], desc: "Een poster hangt scheef" }; });
  def("v_poster_small", "visual", 5, "De kleine letters op een poster zijn veranderd", (ctx) => { const o = choose(ctx, live(ctx, ["poster"], "platform")); if (!o) return null; o.st.small = 1; mark(ctx, o); return { targets: [o.id], desc: "De kleine letters op een poster zijn anders" }; }, { inspect: true });
  def("v_sign_number", "visual", 1, "Een perronbord toont het verkeerde nummer", (ctx) => {
    const o = ctx.P.byId.platsign; if (!o || o.st.hidden || ctx.used.has(o.id)) return null; const n = ctx.n;
    o.st.text = ctx.tier <= 2 ? "PERRON 9" : ctx.tier === 3 ? `PERRON ${n + 1}` : `PERRON ${n}`; if (ctx.tier >= 4) o.st.arrow = "←";
    mark(ctx, o); return { targets: [o.id], desc: ctx.tier >= 4 ? "De pijl op het perronbord wijst de andere kant op" : "Het perronbord toont het verkeerde nummer" };
  }, { tiers: [1, 2, 3, 4] });
  def("v_info_sign", "visual", 2, "Een informatiebord toont verkeerde informatie", (ctx) => { const o = ctx.P.byId.infosign; if (!o || o.st.hidden || ctx.used.has(o.id)) return null; if (ctx.tier >= 3) o.st.arrow = "→"; else o.st.text = "GEEN UITGANG"; mark(ctx, o); return { targets: [o.id], desc: "Het uitgangbord klopt niet" }; });
  def("v_board_blank", "visual", 1, "Het vertrekbord is leeg", (ctx) => { const o = ctx.P.byId.board; if (!o || ctx.used.has(o.id)) return null; o.st.blank = true; mark(ctx, o); return { targets: [o.id], desc: "Het vertrekbord is zwart" }; });
  def("v_board_color", "visual", 2, "Het vertrekbord heeft een andere kleur", (ctx) => { const o = ctx.P.byId.board; if (!o || ctx.used.has(o.id)) return null; o.st.hue = ctx.tier >= 4 ? "green" : "red"; mark(ctx, o); return { targets: [o.id], desc: "Het vertrekbord heeft een andere kleur" }; });
  def("v_board_row", "visual", 2, "Een regel op het vertrekbord is verkeerd", (ctx) => {
    const o = ctx.P.byId.board; if (!o || ctx.used.has(o.id)) return null; const rows = o.st.rows.slice(); if (rows.length < 2) return null; const i = 1 + Math.floor(ctx.rnd() * (rows.length - 1)); const n = ctx.n;
    if (ctx.tier <= 2) rows[i] = row("07:25", "NIET BEKEND", "P?");
    else if (ctx.tier === 3) rows[i] = row("07:52", trainDest(n + 1), `P${(n % 5) + 1}`);
    else rows[i] = rows[i].replace(/P(\d)$/, (m, d) => `P${(+d % 5) + 1}`);
    o.st.rows = rows; mark(ctx, o); return { targets: [o.id], desc: "Een regel op het vertrekbord klopt niet" };
  }, { tiers: [2, 3, 4, 5] });
  def("v_board_missing", "visual", 3, "Een regel op het vertrekbord ontbreekt", (ctx) => { const o = ctx.P.byId.board; if (!o || ctx.used.has(o.id)) return null; o.st.rows = o.st.rows.slice(0, o.st.rows.length - 1); mark(ctx, o); return { targets: [o.id], desc: "Het vertrekbord toont één regel minder" }; });
  def("v_case_tag", "visual", 5, "Het label van een koffer is veranderd", (ctx) => { const o = choose(ctx, live(ctx, ["case"], "platform")); if (!o) return null; o.st.name = (o.base.name + 2) % 6; mark(ctx, o); return { targets: [o.id], desc: "Het label van een koffer toont een andere naam" }; }, { inspect: true });
  def("v_bin_content", "visual", 5, "De inhoud van een prullenbak is veranderd", (ctx) => { const o = choose(ctx, live(ctx, ["bin"], "platform")); if (!o) return null; o.st.content = (o.base.content + 1) % 4; mark(ctx, o); return { targets: [o.id], desc: "Er ligt iets anders in een prullenbak" }; }, { inspect: true });
  def("v_bench_plaque", "visual", 5, "Een bank staat een tikje gedraaid", (ctx) => { const o = choose(ctx, live(ctx, ["bench"], "platform")); if (!o) return null; o.st.dry = 0.16; mark(ctx, o); return { targets: [o.id], desc: "Een bank staat licht gedraaid" }; });

  /* ---------------------------------------------------------------- MOTION */
  def("m_clock_fwd", "motion", 1, "De klok loopt vooruit terwijl hij stil hoort te staan", (ctx) => { const o = ctx.P.byId.clock; if (!o || ctx.used.has(o.id)) return null; o.st.mode = "fwd"; mark(ctx, o); return { targets: [o.id], desc: "De stationsklok loopt, terwijl hij hoort stil te staan" }; });
  def("m_clock_back", "motion", 2, "De klok loopt achteruit", (ctx) => { const o = ctx.P.byId.clock; if (!o || ctx.used.has(o.id)) return null; o.st.mode = "back"; mark(ctx, o); return { targets: [o.id], desc: "De klok loopt achteruit" }; });
  def("m_clock_time", "motion", 3, "De klok staat op een andere tijd", (ctx) => { const o = ctx.P.byId.clock; if (!o || ctx.used.has(o.id)) return null; o.st.t = byTier(ctx.tier, [250, 340, 400, 415, 421]); mark(ctx, o); return { targets: [o.id], desc: "De klok staat op een andere tijd dan 07:10" }; });
  def("m_clock_jitter", "motion", 5, "De klok trilt zacht", (ctx) => { const o = ctx.P.byId.clock; if (!o || ctx.used.has(o.id)) return null; o.st.mode = "jitter"; mark(ctx, o); return { targets: [o.id], desc: "De wijzers van de klok trillen" }; });
  def("m_case_drift", "motion", 2, "Een koffer schuift langzaam", (ctx) => { const o = choose(ctx, live(ctx, ["case"], "platform")); if (!o) return null; o.st.drift = byTier(ctx.tier, [0.5, 0.35, 0.2, 0.12, 0.07]); mark(ctx, o); return { targets: [o.id], desc: "Een koffer beweegt langzaam over de grond" }; }, { tiers: [2, 3, 4, 5] });
  def("m_door_auto", "motion", 2, "Een treindeur opent en sluit vanzelf", (ctx) => { const a = ctx.P.objs.filter((o) => o.kind === "tdoor" && !o.st.hidden && !(o.wagon === 0 && o.side === 0) && !ctx.used.has(o.id)); const o = choose(ctx, a); if (!o) return null; o.st.auto = 1; mark(ctx, o); return { targets: [o.id], desc: "Een treindeur opent en sluit vanzelf" }; });
  def("m_lamp_swing", "motion", 3, "Een lamp schommelt", (ctx) => { const o = choose(ctx, live(ctx, ["lamp"], "platform").filter((l) => l.hang)); if (!o) return null; o.st.swing = byTier(ctx.tier, [0.3, 0.3, 0.2, 0.12, 0.06]); mark(ctx, o); return { targets: [o.id], desc: "Een hangende lamp schommelt" }; });
  def("m_bin_hover", "motion", 4, "Een prullenbak zweeft een beetje", (ctx) => { const o = choose(ctx, live(ctx, ["bin"], "platform")); if (!o) return null; o.st.hover = byTier(ctx.tier, [0.3, 0.25, 0.18, 0.1, 0.05]); mark(ctx, o); return { targets: [o.id], desc: "Een prullenbak zweeft op en neer" }; });
  def("m_bench_rock", "motion", 4, "Een bank wiebelt vanzelf", (ctx) => { const o = choose(ctx, live(ctx, ["bench"], "platform")); if (!o) return null; o.st.wob = byTier(ctx.tier, [0.15, 0.12, 0.08, 0.05, 0.03]); mark(ctx, o); return { targets: [o.id], desc: "Een bank wiebelt zonder dat iemand hem aanraakt" }; });
  def("m_train_creep", "motion", 3, "De trein rijdt langzaam weg terwijl hij geparkeerd staat", (ctx) => { ctx.P.creep = byTier(ctx.tier, [1.2, 0.8, 0.4, 0.15, 0.06]); ctx.used.add("train-creep"); return { targets: ["wagon0", "wagon1", "tdoor0-0", "tdest0"], desc: "De trein beweegt langzaam, terwijl hij stilstaat" }; });
  def("m_board_scroll", "motion", 3, "De regels op het vertrekbord scrollen", (ctx) => { const o = ctx.P.byId.board; if (!o || ctx.used.has(o.id)) return null; o.st.scroll = 1; mark(ctx, o); return { targets: [o.id], desc: "De regels van het vertrekbord schuiven door" }; });
  def("m_shadow", "motion", 4, "Een schaduw beweegt anders dan normaal", (ctx) => { const o = choose(ctx, live(ctx, ["case", "bench", "bin"], "platform")); if (!o) return null; o.st.shadow = byTier(ctx.tier, [1.4, 1.0, 0.7, 0.45, 0.3]); mark(ctx, o); return { targets: [o.id], desc: "De schaduw onder een object draait langzaam rond" }; });

  /* ---------------------------------------------------------------- ENVIRONMENT */
  def("e_lamp_flicker", "env", 2, "Een lamp flikkert anders dan normaal", (ctx) => { const o = choose(ctx, live(ctx, ["lamp"], "platform").filter((l) => l.base.flicker === 0)); if (!o) return null; o.st.flicker = 2; mark(ctx, o); return { targets: [o.id], desc: "Een lamp flikkert onregelmatig en snel" }; });
  def("e_lamp_color", "env", 3, "Een lamp heeft een andere lichtkleur", (ctx) => { const o = choose(ctx, live(ctx, ["lamp"], "platform")); if (!o) return null; o.st.lc = byTier(ctx.tier, [[0.4, 1, 0.55], [0.4, 0.9, 1], [0.6, 0.95, 0.7], [0.9, 0.8, 0.9], [0.95, 0.78, 0.55]]); mark(ctx, o); return { targets: [o.id], desc: "Een lamp geeft een andere kleur licht" }; }, { tiers: [2, 3, 4, 5] });
  def("e_mist", "env", 2, "De mist is anders", (ctx) => { ctx.env.mistK = ctx.tier <= 2 ? 3.2 : ctx.tier === 3 ? 0.0 : 1.7; ctx.env.fogK = ctx.tier <= 2 ? 2.2 : ctx.tier === 3 ? 0.35 : 1.45; ctx.used.add("env-mist"); return { targets: ["env"], desc: ctx.tier === 3 ? "De mist is bijna verdwenen" : "De mist is veel dikker dan normaal" }; }, { tiers: [2, 3, 4, 5] });
  def("e_fog_hue", "env", 3, "De mist heeft een andere kleur", (ctx) => { ctx.env.fog = ctx.tier <= 3 ? "#3a0f1c" : "#0f2a30"; ctx.used.add("env-hue"); return { targets: ["env"], desc: "De mist heeft een andere kleur" }; });
  def("e_ambient", "env", 4, "Het omgevingslicht is veranderd", (ctx) => { ctx.env.ambK = ctx.tier >= 5 ? 1.18 : 0.72; ctx.used.add("env-amb"); return { targets: ["env"], desc: "Het omgevingslicht is lichter of donkerder dan normaal" }; });
  def("e_speaker_msg", "env", 3, "Een luidspreker speelt een afwijkend bericht", (ctx) => { const o = choose(ctx, live(ctx, ["speaker"], "platform")); if (!o) return null; o.st.msg = 1; mark(ctx, o); return { targets: [o.id], desc: "De omroep zegt iets anders dan normaal" }; });
  def("e_sound_missing", "env", 3, "Een normaal geluid ontbreekt", (ctx) => { ctx.env.soundMissing = ctx.rnd() > 0.5 ? "drip" : "hum"; ctx.used.add("env-snd"); return { targets: ["env"], desc: ctx.env.soundMissing === "drip" ? "Het druppelende water is verdwenen" : "Het zachte gezoem van de lampen is verdwenen" }; });
  def("e_sound_extra", "env", 4, "Er klinkt een extra geluid", (ctx) => { ctx.env.soundExtra = ctx.rnd() > 0.5 ? "steps" : "bell"; ctx.used.add("env-snd2"); return { targets: ["env"], desc: ctx.env.soundExtra === "steps" ? "Er klinken voetstappen die er niet horen te zijn" : "Er klinkt een klokje dat er normaal niet is" }; });

  /* ---------------------------------------------------------------- TRAIN */
  def("t_wagon_missing", "train", 1, "Een wagon ontbreekt", (ctx) => { const i = ctx.cfg.wagons - 1; const o = ctx.P.byId[`wagon${i}`]; if (!o || ctx.used.has("wagonchg")) return null; for (const x of ctx.all()) if (x.group === `w${i}`) x.st.hidden = true; ctx.used.add("wagonchg"); return { targets: [o.id, ...ctx.P.objs.filter((x) => x.group === `w${i}`).map((x) => x.id)], desc: "De laatste wagon ontbreekt" }; });
  def("t_wagon_extra", "train", 1, "Er is een extra wagon", (ctx) => { const i = ctx.cfg.wagons; const o = ctx.P.byId[`wagon${i}`]; if (!o || ctx.used.has("wagonchg")) return null; for (const x of ctx.P.objs) if (x.group === `w${i}`) x.st.hidden = false; ctx.used.add("wagonchg"); return { targets: ctx.P.objs.filter((x) => x.group === `w${i}`).map((x) => x.id), desc: "Er hangt een extra wagon aan de trein" }; });
  def("t_window_dark", "train", 2, "Een treinraam is donker", (ctx) => { const o = choose(ctx, live(ctx, ["twin"], "platform")); if (!o) return null; o.st.dark = 1; mark(ctx, o); return { targets: [o.id], desc: "Een raam van de trein is donker" }; });
  def("t_window_view", "train", 3, "Een treinraam toont een andere omgeving", (ctx) => { const o = choose(ctx, live(ctx, ["iwin"], "train")); if (!o) return null; o.st.view = ctx.rnd() > 0.5 ? 1 : 2; mark(ctx, o); return { targets: [o.id], desc: "Door een raam van de trein zie je een andere omgeving" }; });
  def("t_door_open", "train", 2, "Een extra treindeur staat open", (ctx) => { const a = ctx.P.objs.filter((o) => o.kind === "tdoor" && !o.st.hidden && !(o.wagon === 0 && o.side === 0) && !ctx.used.has(o.id)); const o = choose(ctx, a); if (!o) return null; o.st.want = 1; o.st.open = 1; mark(ctx, o); return { targets: [o.id], desc: "Een treindeur staat open die normaal dicht is" }; });
  def("t_door_closed", "train", 2, "De instapdeur is dicht", (ctx) => { const o = ctx.P.byId["tdoor0-0"]; if (!o || ctx.used.has(o.id)) return null; o.st.want = 0; o.st.open = 0; mark(ctx, o); return { targets: [o.id], desc: "De deur die normaal openstaat is dicht" }; });
  def("t_seat_missing", "train", 2, "Een stoel in de trein ontbreekt", (ctx) => { const o = choose(ctx, live(ctx, ["seat"], "train")); if (!o) return null; o.st.hidden = true; mark(ctx, o); return { targets: [o.id], desc: "Een zitplaats in de trein ontbreekt" }; });
  def("t_seat_color", "train", 3, "Een stoel in de trein heeft een andere kleur", (ctx) => { const o = choose(ctx, live(ctx, ["seat"], "train")); if (!o) return null; o.st.col = ctx.tier >= 4 ? 2 : 1; mark(ctx, o); return { targets: [o.id], desc: "Een zitplaats heeft een andere kleur" }; });
  def("t_dest", "train", 2, "Een bestemmingsbord is veranderd", (ctx) => { const o = choose(ctx, live(ctx, ["tdest"], "platform")); if (!o) return null; o.st.text = ctx.tier >= 4 ? trainDest(ctx.n + 1) : "GEEN"; if (ctx.tier >= 5) o.st.hue = "cyan"; mark(ctx, o); return { targets: [o.id], desc: "Een bestemmingsbord toont een andere bestemming" }; });
  def("t_dest_inside", "train", 3, "Het bestemmingsbord in de trein is veranderd", (ctx) => { const o = choose(ctx, live(ctx, ["tdest"], "train")); if (!o) return null; o.st.text = trainDest(ctx.n + 2); mark(ctx, o); return { targets: [o.id], desc: "Het bord in de trein toont een andere bestemming" }; });
  def("t_light_off", "train", 2, "Een binnenlamp in de trein is uit", (ctx) => { const o = choose(ctx, live(ctx, ["tlight"], "train")); if (!o) return null; o.st.on = 0; mark(ctx, o); return { targets: [o.id], desc: "Een plafondlamp in de trein is uit" }; });
  def("t_light_color", "train", 3, "De binnenverlichting heeft een andere kleur", (ctx) => { const o = choose(ctx, live(ctx, ["tlight"], "train")); if (!o) return null; o.st.lc = ctx.tier >= 4 ? [0.85, 0.95, 1] : [0.6, 0.7, 1]; mark(ctx, o); return { targets: [o.id], desc: "Een plafondlamp in de trein geeft een andere kleur licht" }; });
  def("t_light_flick", "train", 3, "Een binnenlamp flikkert", (ctx) => { const o = choose(ctx, live(ctx, ["tlight"], "train")); if (!o) return null; o.st.flick = 1; mark(ctx, o); return { targets: [o.id], desc: "Een plafondlamp in de trein flikkert" }; });
  def("t_rack_item", "train", 3, "Er ligt een tas op het bagagerek", (ctx) => { const o = choose(ctx, live(ctx, ["rack"], "train")); if (!o) return null; o.st.item = 1; mark(ctx, o); return { targets: [o.id], desc: "Er ligt een tas op een bagagerek" }; });
  def("t_luggage", "train", 2, "Er ligt een koffer op een stoel", (ctx) => { const a = ctx.T.objs.filter((o) => o.id.startsWith("luggage") && o.st.hidden && !ctx.used.has(o.id) && !ctx.all().some((x) => x.group === o.group && x.st.hidden && x.kind === "ishell")); const o = choose(ctx, a); if (!o) return null; o.st.hidden = false; mark(ctx, o); return { targets: [o.id], desc: "Er ligt een koffer op een stoel in de trein" }; });
  def("t_coupe", "train", 4, "Een coupé ziet er anders uit", (ctx) => {
    const seats = ctx.T.objs.filter((o) => o.kind === "seat" && !o.st.hidden), groups = [...new Set(seats.map((o) => o.coupe))]; const g = choose(ctx, groups); if (!g) return null;
    const mem = ctx.T.objs.filter((o) => o.coupe === g); for (const o of mem) { if (o.kind === "seat") o.st.col = 2; if (o.kind === "tlight") o.st.lc = [0.75, 0.85, 1]; }
    return { targets: mem.map((o) => o.id), desc: "Een hele coupé heeft andere stoelen en ander licht" };
  });

  /* ---------------------------------------------------------------- profiles */
  function profile(n) {
    if (n <= 1) return { tiers: [1], count: [1, 1], pAnom: 0.72, need: 3, wins: 2 };
    if (n === 2) return { tiers: [1, 2], count: [1, 1], pAnom: 0.72, need: 4, wins: 2 };
    if (n === 3) return { tiers: [2, 3], count: [1, 1], pAnom: 0.74, need: 5, wins: 3, trainBias: true };
    if (n === 4) return { tiers: [2, 3, 4], count: [1, 2], pAnom: 0.78, need: 5, wins: 3 };
    if (n === 5) return { tiers: [3, 4, 5], count: [1, 2], pAnom: 0.8, need: 6, wins: 3, inspectBias: true };
    return { tiers: [3, 4, 5], count: [1, Math.min(4, 2 + Math.floor((n - 6) / 2))], pAnom: 0.82, need: 6, wins: 3, inspectBias: true };
  }
  // difficulty label for the HUD
  const DIFF = ["", "Duidelijk", "Opvallend", "Subtiel", "Zeer subtiel", "Bijna onzichtbaar"];

  /** Roll a round on already-built scenes. ctx: { cfg, n, P, T, rnd, prevNormals } */
  function generate(ctx) {
    const prof = profile(ctx.cfg.num || ctx.n); ctx.used = new Set(); ctx.env = { mistK: 1, fogK: 1, fog: null, ambK: 1, soundMissing: null, soundExtra: null };
    ctx.all = () => ctx.P.objs.concat(ctx.T.objs);
    for (const S of [ctx.P, ctx.T]) { S.resetState(); S.creep = 0; }
    const normal = ctx.forceNormal || (ctx.rnd() > prof.pAnom && ctx.prevNormals < 2);
    const res = { n: ctx.n, normal, anomalies: [], env: ctx.env, prof };
    if (!normal) {
      const want = prof.count[0] + Math.floor(ctx.rnd() * (prof.count[1] - prof.count[0] + 1));
      let tries = 0;
      while (res.anomalies.length < want && tries++ < 60) {
        ctx.tier = prof.tiers[Math.floor(ctx.rnd() * prof.tiers.length)];
        let pool = defs.filter((d) => (d.tiers ? d.tiers.includes(ctx.tier) : d.tier <= ctx.tier && d.tier >= ctx.tier - 2) && !res.anomalies.some((a) => a.defId === d.id));
        if (prof.trainBias && ctx.rnd() < 0.5) { const t = pool.filter((d) => d.cat === "train"); if (t.length) pool = t; }
        if (prof.inspectBias && ctx.rnd() < 0.35) { const t = defs.filter((d) => d.inspect); if (t.length) pool = t; }
        if (res.anomalies.length) pool = pool.filter((d) => !res.anomalies.some((a) => a.cat === d.cat) || ctx.rnd() < 0.3);
        if (!pool.length) continue;
        const cats = [...new Set(pool.map((d) => d.cat))], cat = cats[Math.floor(ctx.rnd() * cats.length)]; pool = pool.filter((d) => d.cat === cat);
        const d = pool[Math.floor(ctx.rnd() * pool.length)], out = d.run(ctx);
        if (out) res.anomalies.push({ defId: d.id, cat: d.cat, tier: ctx.tier, name: d.name, inspect: d.inspect, found: false, ...out });
      }
      if (!res.anomalies.length) res.normal = true;
    }
    for (const S of [ctx.P, ctx.T]) for (const o of S.objs) o.round = JSON.parse(JSON.stringify(o.st)); // authoritative state of this round
    return res;
  }

  window.HollowAnomalies = { defs, profile, generate, DIFF, count: () => defs.length };
})();
