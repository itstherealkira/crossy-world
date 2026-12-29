# Maggs – 3D character + cinematic intro

Added on top of the existing Crossy Worlds project. Nothing existing was removed or replaced; the game only gained
one stylesheet link and one script tag in `index.html`.

## What happens
Press **Start your adventure** (or Space) on the Play board → the screen goes black → Maggs grabs the left edge, peeks round
it and laughs → runs to the centre → jumps and grabs the top edge of the black curtain → pulls it down (real 3D cloth with a
rolled hem her hands are IK-locked to) → the untouched map is revealed from top to bottom → she hops, lands and ends in a
peace-sign pose → the intro ends and the game's **original** start action runs.
While it plays, the page is `inert` and all keys are swallowed. **Skip intro** button / **Esc** skips it.

URL switches: `?maggs=off` disables the intro, `?maggs=always` plays it on every PLAY press
(default: once per page load). `prefers-reduced-motion` and missing WebGL also skip it. If the intro fails to load,
the game starts directly. Character viewer: `/maggs-preview.html` (all clips, expressions, orbit camera).

## Files
| File | Purpose |
|---|---|
| `assets/maggs/maggs-boot.js` | classic script; hooks the existing PLAY button / Space, lazy-loads the intro, falls back safely |
| `assets/maggs/maggs-intro.js` | intro controller: timeline, state machine, 3D curtain, camera, input blocking, skip, sfx |
| `assets/maggs/maggs-character.js` | Maggs: skeleton, meshes, materials, face, hair, hands, arm IK, spring physics |
| `assets/maggs/maggs-animations.js` | pose format, blending, the 10 clips + facial expressions |
| `assets/maggs/maggs-config.js` | colours, size, intro options |
| `assets/maggs/vendor/` | three.js r170 (MIT) – the project had no 3D library |
| `styles/maggs-intro.css`, `maggs-preview.html` | overlay styling, preview page |

States managed by the controller: Idle, Reach, Grab, Peek, Laugh, Enter, Run, Brake, Crouch, Jump, Hang, Pull, Reveal, Release, Final.

## IMPORTANT – what is NOT what you asked for
* **Meshy was not used.** The build environment cannot reach `api.meshy.ai` and Meshy needs an interactive browser sign-in,
  so no Meshy model, texture, auto-rig or animation was generated. There is no GLB/FBX in this package.
* Maggs is therefore a **procedurally modelled** 3D character built in code (toon shading + outlines), rigged with a real bone
  hierarchy (pelvis/spine/neck/head, arms, 3-bone fingers, legs, feet) and animated by pose data + IK – not Meshy's mesh.
  She follows your reference (crimson twin buns with drill curls, ahoge, purple headset + mic, turquoise top/skirt with
  pink trim, dark detached sleeves, "04" on the upper arm, matching shoes) but it is a stylised interpretation, not a
  textured scan of the artwork.
* Facial expressions are painted to a face texture (happy, laugh, surprised, excited, playful, wink, effort + blinking, lip flap).
* Sounds are tiny synthesised effects (no voice).

## Upgrading to a real Meshy model later
1. In Meshy: image-to-3D from your reference art → auto-rig → apply idle/walk/run/jump/wave/etc. animations → export GLB.
2. Put it in `assets/maggs/` and add a `GLTFLoader`. A Meshy skeleton has different bone names, so the pose/IK layer in
   `maggs-character.js` needs a small retarget map (or play Meshy's own clips with `AnimationMixer`). The grab/pull scenes
   need arm IK onto the curtain hem, which exported clips do not contain.

## Tested (Chromium headless, software WebGL)
Real click on PLAY → intro → original game starts and responds to keys; Skip; Esc; Space start; module-load failure fallback;
`?maggs=off`; repeated clicks start only one intro; keys blocked during the intro; 1280×800, 1366×768, 1024×768, 820×1180,
390×844; hand-to-edge/hem error < 1 cm in all grab phases; no Maggs-related console errors.
**Not tested:** Safari, Firefox, real GPUs / touch devices, audio output. Frame rate on real hardware is unmeasured.
Pre-existing, unrelated console errors: Google Fonts offline and a missing `/api/progress` (already noted in SAMENVOEGING.md).

## Run
Static site, no build: `python3 -m http.server` in the project root won't rewrite `/minigames`; use any SPA-style static server
(Netlify config is unchanged) or open `/` and navigate via the UI.

## Maggs als speelbaar character (Neon Arcade)
Maggs staat nu ook in het character-/collectiesysteem, als open-map-character (zoals Sally/Jae/Zain).
* **Code / sleutels:** character `key` = `maggs`, map `Neon Arcade` (`mapId` `maggs-neon-arcade`), event `maggs:open`, hash `#maggs`, kaartart `window.MAGGS_CARD_SVG`, overlay-klasse `.mg-overlay`, opslag `cw-maggs-best-v1` (beste score) en `cw-character-map-v1` (gekozen character).
* **Registratie:** `OPEN_MAPS` in `assets/character-maps.js` (+ `.mg-overlay` in `OPEN_OVERLAYS`); categorie *CITY & SCHOOL* in `assets/collection-core.js`; kaartachtergrond (`SCENES.maggs`) en kleuren (`THEME.maggs`) in `assets/collection.js`.
* **Bestanden:** `assets/maggs/maggs-game-boot.js` (klassiek script, kaartart + event/hash, lazy-load), `assets/maggs/maggs-arcade.js` (de 3D-minigame met de echte Maggs), `assets/maggs/maggs-card.webp` (portret), `images/map-previews/maggs.webp` (map-preview).
* **Spelen:** pijltjes/WASD lopen, Spatie springen, Shift sneller, Esc pauze; op touch een zwevende stick links + SPRING-knop. Verzamel sterren (tijd + combo), spring over glitch-orbs, pak hartjes. Maggs is geen Limited Character: altijd te kiezen.

## Random events (assets/maggs/maggs-events.js)
Tijdens het spel start na 13–20 s een random event (daarna steeds 10–18 s na het vorige; nooit twee dezelfde na elkaar; Event 5 pas vanaf het tweede event). De klok staat stil tijdens een event; overleven geeft bonuspunten, +6 s en een hartje.
1. **Moving Wall Survival** (30–120 s): muren van blokken (0,8 m, min. 4 hoog) schuiven van rechts binnen. 4 openingen per muur: leeg (doorlopen) of 1 blok (erop springen). Muren worden hoger/breder/sneller, duwen Maggs weg en pletten haar tegen de rand (hartje kwijt).
2. **Laser & Disappearing Floor** (60–80 s): 40 s lasers (horizontaal/verticaal over de vloer, sommige schuiven; eroverheen springen kan), daarna 20–40 s vloer die verdwijnt onder je voeten + vallende objecten die tegels sneller laten barsten. Vallen = hartje kwijt en respawn op een vaste tegel.
3. **Spin Cycle** (20–120 s): draaiende balken (wisselen van richting, gaan driften) en schokgolven die je moet overspringen.
4. **Chaos Roulette** (60–180 s): meteorieten met waarschuwingscirkel + steeds wisselende regels (besturing omgekeerd, lage zwaartekracht, ijs, turbo, zwaar, storm, mist), later 2 tegelijk.
5. **ULTIMATE COMBO** (30–120 s): muren + lasers + verdwijnende vloer + vallende objecten, in willekeurige volgorde en overlap; begint al pittig en wordt het zwaarst.
Oefenen/testen: `#maggs-event-3` in de URL of `MaggsArcade.forceEvent(3)` in de console. Alles wordt bij einde/game over/herstart opgeruimd (`EventDirector.abort()`).
