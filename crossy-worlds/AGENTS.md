# Architecture

This is an existing static game restored from the supplied deployment ZIP, without original framework sources or a package manifest. Netlify publishes the project root. No build step is required.

- `index.html`: entry point and Dutch sharing metadata.
- `assets/index-xpua7puj.js`: exported application bundle.
- `assets/minigames-bhsnqk3p.js`: game engine and minigames.
- `assets/abby-factory.js`: readable Abby factory extension, story data, menus, storage exploration, input handlers and canvas rendering.
- `assets/lewis-creators.js`: Lewis' Creators World lane map (garganta travel to other lane maps).
- `assets/glitch-server.js`: Glitch' Afgesloten Server, a closed lane map (see below).
- `assets/missha-notebook.js`: Missha's Gesloten Schetsboek, a closed lane map (see below).
- `assets/angel-world.js`: Angel's Hemelhof, a closed celestial lane map with a custom canvas character and original Web Audio soundtrack.
- `styles/`: existing game styles.
- `document/`, `images/`: original supplied static assets.

Preserve the original application and other characters. Prefer editing readable extensions rather than compiled bundles. The Abby extension wraps engine prototype methods and delegates other worlds to their original implementations. Canvas coordinates are 1000 × 610. Match existing Dutch copy and canvas drawing helpers.

There is only one authored story chapter. The chapter screen exposes all five scenes and the finale. Scenes 1–4 (indices 0–3) are exploration rooms with a safe floor (`kind`/`tree` overrides up to `STORY[3].gate`); scene 5 and the finale use the arcade mission code. `abbyRoom()` / `abbyRoomInteract()` route input to the current room. Scene zero uses a safe floor and allows full backtracking; its camera follows the current row rather than the furthest row. Searchable props are session-only game state. Exactly one searchable container receives the key per fresh start, and the door requires explicit interaction after finding it. The Grijphand is awarded at the unlocked door to support subsequent scenes. Existing checkpoint handling belongs to the supplied game.

Scene 4 (`STORY[3]`, THE FACTORY CORE, rows 61–88, all copy in English) lives in the `abbyCore*` functions and `drawCoreObject` / `drawCoreUI`. Huggy Wuggy is a static, chained prop (`drawHuggy` with `chained: true`) occupying blocking tiles; he never attacks there and the Grab Hand is disabled in this scene. The videotape is placed in one random crate per start and counts as story tape 4. Its full-screen screens reuse `abbyWorkshopUI` with `core: true` (kinds `corevideo`, `power`, `claw`, `memory`). The claw machine must never name the required plush colour in any text (the right plush is the pink one, flagged `right: true`; the tape only hints at it visually). A wrong plush costs a heart; at zero hearts the catch type `claw` ends the run. Solving the memory lock clears `abbyLock`, and walking through the gate starts scene 5. The assembly-wing door (scene 3) now also leads on to scene 4.

## Glitch · Afgesloten Server (`assets/glitch-server.js`)

Glitch is a lane-map character (the user explicitly wanted a *closed* map, not one of the free-roaming open maps like Choso, Necro, Layla, Jae or Zain). It follows the Lewis pattern: `installGlitch(ci)` runs after `installLewis` in `minigames-bhsnqk3p.js` and wraps the engine prototype, delegating to the original methods for every other world. The bundle hooks are all marked by `"glitch"`: the world entry at the end of `ke`, `drawGlitchRow` in the row loop, card art in `pt()`, `startServerMusic`, the 50 m toast, and the Q (`skill-glitch`) and E (`skill-glitch-lag`) buttons. Button styles live in `styles/game-extras.css` and `styles/touch-controls.css`.

- `inWorld(game)` is about the map (`world.id === 'glitch'`); `isHero(game)` additionally requires `!game.lewisHome`, because Lewis' garganta can drop Lewis into this map. Look and skills belong to the hero, the map rules to the world. Death copy uses `heroName()`.
- "Closed" is enforced in code: `tree()` blocks every x outside 0–10 (the decoration pass draws walls only at x = -1 and x = 11; the near wall is kept low so it never hides the player), obstacles are clipped to the room, and the engine's "drifted off" loss is converted into a clamp against the wall.
- Lane pattern `GGRRGWWGRRRGGF`; `F` rows are grass rows walled across except a 2-tile gate (`gapAt(row)`). Gate tiles are kept free on the rows directly before and after.
- Q Fase-glitch: `glitchPhase` timer; `lose()` ignores non-eagle losses while phased, and `move()` lets Glitch step into firewall-row wall tiles. It does not use the engine's `flight` field (that would lift the sprite and draw the dragon ring).
- E Lag-spike: `glitchLag` timer; `hazards()` runs on `time - glitchShift` and scales `speed` by `LAG_SCALE` so drifting matches; events and their wait timer age at the same scale.
- Events from 50 m: `scan`, `corrupt`, `virus`, `lockdown`. They kill by calling `this.lose('event')`; the message is swapped for the themed one while `glitchRunning` is set.
- All copy is Dutch, like the other lane characters.

## Missha · Gesloten Schetsboek (`assets/missha-notebook.js`)

Missha is a lane-map character whose map is deliberately *closed* (the user asked for a closed map, not an open map). It follows the Glitch pattern: `installMissha(ci)` runs after `installGlitch` in `minigames-bhsnqk3p.js` and wraps the engine prototype, delegating to the original methods for every other world. The bundle hooks are all marked by `"missha"`: the world entry at the end of `ke`, `drawMisshaRow` in the row loop (and the grass/road exclusions next to it), card art in `pt()`, `startNotebookMusic`, the 50 m toast (and the 110/150 m toast exclusions), and the Q (`skill-missha`) and E (`skill-missha-draw`) buttons. Button styles live in `styles/game-extras.css` and `styles/touch-controls.css`.

- `inWorld` / `isHero` / `heroName` work exactly like Glitch: map rules belong to the world, look and skills to the hero (Lewis' garganta can drop Lewis here).
- "Closed" is enforced in code: `tree()` blocks every x outside 0–10 (spiral binding drawn at x = -1, low page-edge stack at x = 11), obstacles are clipped to the page, and the engine's "drifted off" loss becomes a clamp.
- Lane pattern `GGRRGWWGRRRGGK`; `K` rows are scribble walls across the page except a 2-tile gap (`gapAt(row)`).
- Round state (reset by `misshaInit()` on every `reset()`): `misshaErased` (Map `"row:x"` → time), `misshaBridges` (Map `"row:x"` → `{born}`), `misshaWalls` (Map row → `{x, born}`). Entries far behind the camera are pruned once per second.
- Q Gum (`misshaErase`): 3 columns wide, from 1 row behind to 3 rows ahead. Static tiles (props and scribble-wall tiles) go into `misshaErased`, which `tree()` checks before anything else except drawn walls; rolling road hazards are added to the engine's `cleared` set (same mechanism as Lewis' Creator-gum). Water platforms are never erased. With nothing to erase it shows a hint and does not start the cooldown.
- E Tekenen (`misshaDraw`): scans the current row and up to 4 rows ahead. The first road row without a wall gets a drawn wall one tile *upstream* of Missha (`x - laneDir(row)`; at the page edge this plugs the opening at x = -1/11). `hazards()` clips every hazard at the wall, so the lane downstream stays empty. The first water row gets a bridge in Missha's column across the whole ink river; `onLily()` treats bridge tiles as safe ground, and rulers are drawn split around bridges.
- All copy is Dutch, like the other lane characters.


## Angel · Hemelhof (`assets/angel-world.js`)

Angel is a selectable character with a custom halo, lavender hair, feathered wings, light outfit and star staff. Her closed lane map uses a cloud-and-crystal sky theme, celestial carriage/platform obstacle art, and a bespoke synthesized soundtrack. The project is a canvas game, so the character is drawn in the existing canvas style rather than supplied as a standalone 3D mesh.

- Emko (`assets/emko-world.js`) overschrijft `draw()` met een eigen software-3D-renderer; alleen tekenen, de logica blijft van de engine.

- Hollow (maptype `closed`): `assets/hollow-{gl,world,scenes,anomalies,station}.js`, register-entry `hollow` in `OPEN_MAPS` (`character-maps.js`, kaart via `window.HOLLOW_CARD_SVG`, preview `images/map-previews/hollow.webp`), event `hollow:open`, hash `#hollow`, overlay-klasse `.hl-overlay`. Normale objecttoestand (`o.base`) staat los van anomalieën (`o.st` na `resetState()`). Nieuwe anomalie = één `def(...)` in `hollow-anomalies.js`; nieuw perron = case in `platformCfg()`.
- Sally: `assets/sally-3d.js` + `assets/sally-bedroom.js`, kaart in de bundle (`sally:open` event, `#sally` hash), kaartafbeelding `assets/sally-card.webp`. Script tags staan in `index.html` (volgorde: `sally-3d`, `sally-catalogue`, `sally-renovation`, `sally-minigames`, `sally-bedroom`).
  - Nieuw object: definitie in `DEFS` of `sally-catalogue.js`, plus altijd een entry in `VARIANTS` (2 kleuren) en in `UNLOCKS` (reparatie). Het menu filtert op object-type per kamer, dus nooit twee van hetzelfde type plaatsen.
  - Ruimtes: `bedroom` (poppenhuisaanzicht) en `hall`/`abandoned` (vooraanzicht, in `sally-renovation.js`). Reparaties staan in `REPAIRS`, spellen in `GAMES` (`sally-minigames.js`).
  - Hartjes en voortgang uitsluitend via `SallyReno.store`.

## Character ↔ Map koppeling + carousel (`assets/character-maps.js`)

The old character card grid (`.character-grid` / `.character-card`) and the side panel are gone. The character selection is ONE horizontal Crossy-Road-style carousel: `CM.Carousel` (rendered in `minigames-bhsnqk3p.js` inside `#characters`, below the Nova banner). Every character is bound to exactly one existing map; no maps were created or changed.

- Register: `installCharacterMaps({ React: p, jsx: n, Engine: ci, worlds: ke, luffy: Lf_W })` (after `installEmko`). Lane characters → their own `ke` world (Luffy → Sunny Farm, still chosen with the existing Chicken button); open-map characters (Choso, Necro, Layla, Jae, Sally, Zain, Hollow) → their open map via the `<id>:open` event.
- Carousel: `scroll-snap-type: x mandatory`, centred active item (scale/opacity follow scroll via the `--p` custom property set in `measure()`), mouse drag (pointer events), wheel/trackpad, ‹ › buttons, ←/→/Home/End keys, native touch swipe. The centred character drives `cmPv` (preview) through `onBrowse`; the map card below (live engine preview for lane maps, capture in `images/map-previews/<id>.webp` for open maps) changes with it. Engine previews are debounced (140 ms) while swiping.
- Bundle state in `nl()`: `cmOpen`, `cmPv`, `cmKey`, `cmSelect` (SELECT button). `Gt()` clears `cmOpen`. Locked characters can be viewed, not selected.
- With an open-map character selected, `CM.OpenStage` covers the board, `CM.OpenAside` replaces the character panel, lane start overlay/skill bar/touch controls are hidden and Space calls `CM.startOpen()`.
- Persistence: localStorage `cw-character-map-v1` = `{ character, map, mapName, kind }`; the map is always re-derived from the register on load. Saved only after `/api/progress` has loaded; a restored locked lane character falls back to Bram.
- Styles: `styles/character-maps.css` (state classes are `cm-*` prefixed on purpose: plain `is-locked` etc. collide with legacy card CSS). Legacy `.character-card` rules in `app.css`/`choso.css`/… are now unused.

## Character ↔ Map koppeling + carousel (`assets/character-maps.js`)

The old character card grid (`.character-grid` / `.character-card`) and the side panel are gone. The character selection is ONE horizontal Crossy-Road-style carousel: `CM.Carousel` (rendered in `minigames-bhsnqk3p.js` inside `#characters`, below the Nova banner). Every character is bound to exactly one existing map; no maps were created or changed.

- Register: `installCharacterMaps({ React: p, jsx: n, Engine: ci, worlds: ke, luffy: Lf_W })` (after `installEmko`). Lane characters → their own `ke` world (Luffy → Sunny Farm, still chosen with the existing Chicken button); open-map characters (Choso, Necro, Layla, Jae, Sally, Zain, Hollow) → their open map via the `<id>:open` event.
- Carousel: `scroll-snap-type: x mandatory`, centred active item (scale/opacity follow scroll via the `--p` custom property set in `measure()`), mouse drag (pointer events), wheel/trackpad, ‹ › buttons, ←/→/Home/End keys, native touch swipe. The centred character drives `cmPv` (preview) through `onBrowse`; the map card below (live engine preview for lane maps, capture in `images/map-previews/<id>.webp` for open maps) changes with it. Engine previews are debounced (140 ms) while swiping.
- Bundle state in `nl()`: `cmOpen`, `cmPv`, `cmKey`, `cmSelect` (SELECT button). `Gt()` clears `cmOpen`. Locked characters can be viewed, not selected.
- With an open-map character selected, `CM.OpenStage` covers the board, `CM.OpenAside` replaces the character panel, lane start overlay/skill bar/touch controls are hidden and Space calls `CM.startOpen()`.
- Persistence: localStorage `cw-character-map-v1` = `{ character, map, mapName, kind }`; the map is always re-derived from the register on load. Saved only after `/api/progress` has loaded; a restored locked lane character falls back to Bram.
- Styles: `styles/character-maps.css` (state classes are `cm-*` prefixed on purpose: plain `is-locked` etc. collide with legacy card CSS). Legacy `.character-card` rules in `app.css`/`choso.css`/… are now unused.

## Collection · Grabbel Machine
`collection-core.js` (opslag, categorieën), `collection.js` (Collection-pagina, kaarten, GrabIcon), `grabbel-machine.js` (machine en onthulling), `limited-gate.js` (klassiek script: blokkeert #necro/#layla en de open-events tot gewonnen). De bundle roept `installCollection` aan na `installCharacterMaps`; hooks zijn gemarkeerd met `cw-collection`. Scriptvolgorde in `index.html`: `limited-gate` vóór de open-map-scripts; Sally: `sally-3d`, `sally-catalogue`, `sally-renovation`, `sally-minigames`, `sally-bedroom`.

## Maggs · Neon Arcade (`assets/maggs/`)
Maggs is een open-map-character met een 3D-minigame (`maggs-arcade.js`, three.js uit `assets/maggs/vendor`). Registratie: `OPEN_MAPS` (`character-maps.js`, event `maggs:open`, hash `#maggs`, kaart via `window.MAGGS_CARD_SVG` uit `maggs-game-boot.js`, preview `images/map-previews/maggs.webp`), categorie *CITY & SCHOOL* (`collection-core.js`), `SCENES.maggs`/`THEME.maggs` (`collection.js`). Overlay-klasse `.mg-overlay`; de Maggs-intro (`maggs-boot.js`) speelt niet boven een open arcade. Details: `assets/maggs/MAGGS-README.md`.
Events: `assets/maggs/maggs-events.js` (EventDirector + gevaar-systemen). Haken in `maggs-arcade.js`: `step()` (ev.update/collide/ground), `damage()/loseHeart()/teleport()`, `orbsPaused`, camera-lift. Zie MAGGS-README.md.


## Taiga · THE LAST NIGHT (Closed Map, platform fighter) (`assets/taiga/`)
Taiga (`OPEN_MAPS`-entry `taiga`, `mapType: "closed"`, tag CLOSED MAP, kaartart `window.TAIGA_CARD_SVG`) is geen verzegelde wereld meer. Flow: Play → `taiga:open` → `taiga-boot.js` speelt de bestaande intro (`taiga-intro.js`, ongewijzigd) → daarna `window.TaigaFighter.open()` (`taiga-fighter-boot.js`) → loading → kerstmenu (Singleplayer / Multiplayer / volume / Shop / Back to Maggs) → eigen selectiemenu → gevecht. Overlay `#taiga-fighter.tg-overlay.tf-overlay` (valt onder `OPEN_OVERLAYS`); `taiga-boot.js` start geen intro boven een lopende gamemode. `#taiga-fight` opent de gamemode direct (test). Stijlen: `styles/taiga-fighter.css`.
- `taiga-fighter-config.js`: ALLE tuning (physics, `COMBAT.tiers` = knockback-tabel, `MOVES` met hitboxen/schade/cooldowns, arena-platforms, `CHARACTERS`-catalogus, `DIFFICULTY`, toetsen). Nieuw character = entry in `CHARACTERS` + moves + sprite in `taiga-fighter-render.js` (`PAL`/`drawFighter`/`poseOf`).
- `taiga-fighter-core.js`: DOM-vrije spelkern (vaste stap 1/60 s, eenzijdige platforms met gezweepte landing, hitboxen, `applyHit` = knockback `(kb + dmg·kbPerDamage)·tier(damage%)`, hitstun met combo-afbouw, skills, 3 finishers als tijdlijn in `updateCine`). Schade % = verloren HP (100 HP); 100% = KO; ring-out via blast zones; 2 stocks; finisher alleen bij ≤ 25% HP, 1× per gevecht, altijd fataal.
- `taiga-fighter-ai.js` (Akuma agressief, Kage tactisch; zelfde invoer als een mens), `taiga-fighter-render.js` (480×270 pixel-canvas, voorgerenderde lagen in de loading screen), `taiga-fighter-audio.js` (Web Audio-synthese), `taiga-fighter-ui.js` (schermen/HUD), `taiga-fighter-mobile.js` (joystick + multitouch-knoppen), `taiga-fighter-game.js` (controller, loop, invoer, ladder, opruimen via `destroy()`).
- Multiplayer is **lokaal** (2 spelers, één scherm; P2 vereist toetsenbord). Online kan niet: er is geen server/netwerklaag (geen WebSocket/WebRTC-signalering, geen matchmaking). De simulatie is deterministisch-vriendelijk en gescheiden van rendering/invoer, dus een netwerklaag kan later `f.in` per speler voeden.
- Niet verwarren met Choso's limited skin "Taiga" (`choso-openmap.js`). Test intro: `TaigaIntro.debug(s)`.

## Taiga Fighter update (200% damage / Hisoka)
- Damage is a percentage 0–200 (`COMBAT.maxDamage`); KO at 200%. Knockback: small below 160% (`weakMult`), strong from 160% (`strongMult`), based on the victim's damage *before* the hit. Finisher unlocks at 150%+ (25% of the bar left).
- Kage's Teleport Strike locks its destination at cast time and shows a silhouette marker for 0.8 s (`MOVES.teleportStrike.t[0]`).
- Renderer draws at `SS`× (config) the 480×270 logical canvas; auto-lowers on slow devices. Hisoka lives in `assets/taiga/taiga-fighter-hisoka.js` (vector IK rig, 2 costumes). All Taiga fighter UI text is English.

## Taiga Fighter: Kael Virest
- Fifth fighter (`CHARACTERS.kael`). Logic in `assets/taiga/taiga-fighter-kael.js` (mixed into `FightGame.prototype`): 4-hit combo with `strikes`/`shots`, Grab & Aerial Slam (`MOVES.kaelGrab`, 12 s cooldown, `f.held`), finisher `crimsonHound` (150%+, once per fight, takes one stock; play resumes if the enemy has a stock left), pre-fight fly-in (`state: 'entrance'`, timings in `ENTRANCE`, only for a human-picked Kael, skip with Esc/Enter/Space/button).
- Art in `taiga-fighter-kael-art.js`: procedural pixel frames for Kael, the Jade Warden (original antlered winged courier) and the shadow hounds. `kael-reference.png` is the user's reference art, used as portrait.
- 4th combo hit (sword or pistol) is chosen on the selection screen (C); default in `KAEL_DEFAULT_WEAPON`.

## Taiga Fighter: Ase
- Files: `assets/taiga/taiga-fighter-ase.js` (logic, mixed into FightGame like Kael), `taiga-fighter-ase-art.js` (procedural sprites + 2 skins), `ase-reference.png` (design reference), tuning in `ASE` (config).
- Keys: J ball (+hoop) · K dribble toggle · jump = hold ball · W in the air = shoot/dunk (dunk within `ASE.dunkRange` of the rim) · U tackle, U again = feet grab/swing (A/D aims, U throws) · I special ball (exactly 40%, miss = Ase takes 20%) · O FATALITY (only after a special score, `ase.finisherReady`).
- Normal-ball chance falls with distance (`shotChance`); long shots (>= `shotLong` px) add 30% to the opponent; blocked shot/dunk adds 20% to Ase. Steal only while ball is held but not dribbled.
- Skins: `ASE_SKINS` (hoodie + hair only); selection stored in localStorage `STORE_KEY`.aseSkin, passed as `costume`.
- CPU style `hooper` in the AI module.

## Taiga Fighter: Lia
- `assets/taiga/taiga-fighter-lia.js`: 5-staps J-combo (jab, cross, haak, uppercut, Star Elbow = elleboogsprong, timings in `DROP`), finisher Starfall, eigen VFX-lijst `fx.lia` (`drawLiaFx`, laag 0 achter, 1 voor, 2 boven beeld). Geen K-move.
- Frames: `assets/taiga/lia-frames.png` (cel 240×248, voeten op (120,224), 8 kolommen; indeling in `SHEET`). Gebouwd uit `lia.png`: hoofd/romp/laarzen zijn originele pixels, armen/benen in dezelfde kleuren. Teken geen losse lijn-armen over de sprite.
- De move-pose volgt `act.t` (niet `animT`), zodat de slagpose ook tijdens hitstop klopt.
## Taiga Fighter: Venom
- Zesde vechter (`CHARACTERS.venom`), "The Dunk Queen". Bestanden: `assets/taiga/taiga-fighter-venom-art.js` (sprites + 2 kledingvarianten), `-venom.js` (J/K/H/U-moves), `-venom-cine.js` (entree THE SPOTLIGHT + finisher Ultimate Dunk). Rendering zit in `taiga-fighter-render.js` (venomGlow, vhoops, vballs, spotlight, ultFx, ultText).
- Varianten: RED HAIR / GREEN & BLACK (`VENOM_SKINS`). RED HAIR (skin 0) wordt getekend door `taiga-fighter-venom-red.js`: pixels van het roodharige character in losse delen, geposed met `venomPose`.
- Besturing: J combo (3 stoten, uppercut, dunk; niet blokkeerbaar), K Shadow Sweep, H Ground Dunk (alleen na geslaagde sweep, venster `VENOM.gdWindow`; te laat = blokkeerbaar door DOWN vast te houden), U Sky Dunk (stun `VENOM.sky.stun`), O finisher (vijand >= 150%). Alle waarden staan in `VENOM` in `taiga-fighter-config.js`.
- Tests: `FightGame` is DOM-vrij; stap `game.step(1/60)` handmatig in Node of in de browser met `T.paused = true`.
## Liya (7th fighter) + second map + map loading screen
- Sprites are cut-out parts in `assets/taiga/taiga-fighter-liya-sprites.js` (2 variants + Titan), posed by `rig()` in the art file. Older notes below about colour variants and the furry Titan are outdated.
- `assets/taiga/taiga-fighter-liya.js` (logic mix-in), `taiga-fighter-liya-art.js` (sprites: human, Titan, giant finisher Titan, sakura tree), config: `CHARACTERS.liya`, `LIYA`, `LIYA_VARIANTS`, `MAPS`/`applyMap`.
- Keys: J punch · Y car · H harpoon (P2: `[` / `]`) · K Titan toggle · U bite (Titan) · O finisher (opponent >=150%).
- Maps: `ARENA` is mutated in place by `applyMap(id)` (`night`, `wall`). Every fight start goes through the `mapload` screen (`startFight` -> `startMatchNow`). Test hooks: `game.mapRandom`, `game.failMaps`.
- The fortress background `wall-map.png` has the banner emblem replaced by a generic crest.
- Tests live outside the repo; see the delivery notes.

## Samenvoeging 24-12-2026: Venom en Liya toegevoegd (10 fighters)
- Roster-volgorde via `order`: Venom 8, Liya 9 (tweede rij, na Chloe; raster = 7 kolommen in `styles/taiga-fighter.css`).
- Venom: `taiga-fighter-venom*.js`, toetsen J/K/H/U/O. Liya: `taiga-fighter-liya*.js`, toetsen J/Y/H/K/U/O. KeyH stuurt zowel `h` (Venom) als `harp` (Liya).
- Niet meegenomen uit Liya v4: de tweede map (THE FORTRESS BRIDGE) en het map-laadscherm. Alle gevechten spelen op THE LAST NIGHT.
- Online lockstep: nieuwe acties gaan als gewone presses over de lijn. Getest in twee browsers met een lokale PeerJS-server.
- Let op: Liya's finisher leest `o.info` dat de renderer invult (alleen beeldposities); houd de simulatie hier niet van afhankelijk.

## 25-12-2026: Bram, Chloe en Eggi
- Nieuwe fighter Eggi: taiga-fighter-eggi.js, taiga-fighter-eggi-fin.js, eggi-*.png. J 7 slagen, K Feather Dash, U Ribbon Bind, I Wing Spiral, O Seraph Lullaby (150%+).
- Bram: J 8 slagen, K Surf Rush, U Rescue Ring, I Riptide Slam, langere finisher. (De beachskin is op 26-12-2026 volledig vervangen, zie hieronder.)
- Chloe: pixel-tsunami in Ocean-finisher, nieuwe VFX bij normale aanvallen. taiga-fighter-pix.js bevat de pixelprimitieven.
- Scherpte: resolutie zakt niet meer blijvend (taiga-fighter-game.js perf); taiga-fighter-mip.js voor verkleinde delen.
- Nieuwe move-eigenschap `drive`: snelheid tijdens de actieve fase.

## Taiga Fighter: Sally
- `CHARACTERS.sally`. Logica: `assets/taiga/taiga-fighter-sally.js` (J-combo `sa1`-`sa8`, K auto, U Garganta, tekenen), finisher `sallyAbduct` in `taiga-fighter-sally-fin.js`. Tuning in `SALLY` en `FIN`.
- Toetsen: J combo · K auto (A/D rijden) · U Garganta · O finisher (tegenstander 150%+).
- Beelden: `sally-frames.png` (cel 220x180, anker 90,170, getekend op 1/3), `sally-slash/crescent/garganta/ufo/side.png`.
- Multiplayer in het menu is online via uitnodigingslink (`taiga-fighter-net.js`, PeerJS); de simulatie moet deterministisch blijven.

## 26-12-2026: nieuwe beach-variant van Bram (costume 1)
- Alleen de beach-variant. De normale Bram (costume 0) is ongewijzigd in gedrag (45 AI-gevechten gelijk aan de vorige versie).
- Bestanden: `assets/taiga/taiga-fighter-bram-beach.js` (moves `brb1`-`brb6`, K Surf Tsunami in `BEACH.surf`, rig en golf-/spattekenen), `taiga-fighter-bram-beach-fin.js` (finisher `bramSharks`, tijden in `BFIN`), `bbeach-*.png`.
- De beach-variant heeft alleen J, K en O. U en I doen niets.
- De oude `bram-*-beach.png` en oude beach-code zijn verwijderd.

## Taiga · kerstmenu en shop (27-12-2026)
- Menu: `.tf-menu` in `taiga-fighter-ui.js`; tekening `assets/taiga/shop/menu.webp` (1586×992), de knoppen zijn hotspots met dezelfde uitsnede (`.xm-btn`). Schalen: `fitMenu()` in `taiga-fighter-game.js`.
- Shop: `taiga-shop-ui.js` (scherm, kaarten, VFX, geluid), `taiga-shop-data.js` (items, prijzen, dagdeals, opslag `cw-taiga-shop-v1`), `taiga-shop-fx.js` (skins/trails/sparks/aura's in het gevecht), `styles/taiga-shop.css`.
- Achtergrond `shop.webp` en kaarten `card.webp` (standaard) / `deal.webp` (dagdeal). Vakposities staan in `RECT` en `TALL` in `taiga-shop-ui.js`.
- Shopknoppen gebruiken `data-tab`/eigen listeners, niet `data-a` (dat vangt de game af).
- Cosmetica is alleen tekenwerk: de simulatie leest `fighter.shop` nooit (anders lopen online spellen uit de pas). Loadout van de tegenstander gaat door `cleanLoadout`.
- Munten: alleen verdiend (winst 150, verlies 40, dagcadeau 200), in localStorage; niet server-gecontroleerd.
- Nieuw item: regel toevoegen in `ITEMS`; voor een nieuwe `kind`/`key` ook een tekening in `icon()`.


## Taiga Fighter: Abi (28-12-2026)
- `taiga-fighter-abi.js`: J = 6-hit combo `ab1`-`ab6` (jab, elleboog, stijgende knie, lage veeg, draaitrap, bijltrap). Geen K/U/O.
- `abi-frames.png` (cel 210x180, voeten 86,172, op 1/3), `abi-slash.png` (10 frames), `abi-impact.png` (11 frames, alleen bij echte schade).
- Alleen te koop in de shop onder Skins (`char-abi`, 1000 coins, geen dagdeal of cadeau). `shopOnly` in CHARACTERS vergrendelt de kaart; CPU en online tegenstander mogen haar wel tonen.

## Taiga Fighter: Paula, pets, loading screen, scythe (samengevoegd 29-12-2026)
- `taiga-fighter-paula.js` (J = `pa1`, geen finisher, eigen aura), `taiga-pets.js` (alleen tekenwerk), `taiga-loadscreen.js`, `taiga-scythe.js` (wapen, zit wél in de simulatie via `f.shop.wpn`).
- Elke `order` in `CHARACTERS` moet uniek zijn.
