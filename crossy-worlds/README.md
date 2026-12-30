# Crossy Worlds

Een Nederlandstalige browsergame met verschillende personages en werelden. Abby’s Story Mode bevat een scènemenu, een doorzoekbare fabrieksopslag en een ontsnapping uit de speelgoedfabriek.

De aangeleverde game is een statische HTML/CSS/JavaScript-export. Er is geen installatie of buildstap nodig. Start lokaal bijvoorbeeld `python3 -m http.server 8889` in de projectmap en open `http://localhost:8889`.

Kies Abby, start haar wereld en kies Story Mode. Het keuzescherm toont het hoofdstuk met vijf speelbare scènes plus de finale. In de opslagruimte beweeg je met de pijltjestoetsen of aanraakbesturing. Loop tegen een object, druk E als je ernaast staat of tik erop om het te doorzoeken. Gebruik de sleutel bij de opslagdeur om verder te gaan. De verstopplek wordt bij iedere nieuwe start bepaald.

## Scène 4 · The Factory Core (Engelstalig)

In het centrum van de fabriek staat Huggy Wuggy vastgeketend aan de hoofdmachine. Hij kan niet bewegen en niet aanvallen, maar blokkeert wel de weg. Om verder te komen:

1. Zoek de videoband die in een van de kratten verstopt zit (elke start een andere krat) en bekijk hem op de oude tv.
2. Herstel de stroom bij de generator: zet de naald vijf keer achter elkaar in de groene zone. De zone wordt kleiner en de naald sneller; één misser zet de teller terug op 0.
3. Pak de juiste knuffel uit de knuffelmachine. De kleur wordt nergens genoemd; een verkeerde knuffel kost een hartje.
4. Speel de memory-minigame op het slot van de deur (8 paren). Daarna loop je door naar scène 5.

## Glitch · De Afgesloten Server (gesloten map)

Glitch is een ontsnapte fout in het systeem: een pixelwezen in een donkere hoodie met een gebarsten scherm als gezicht en een foutteken op zijn borst. Je kiest hem gewoon in het personagerooster (hij is meteen speelbaar).

Zijn wereld is bewust een **gesloten map** en geen open map: je loopt rij voor rij vooruit door een verzegelde serverruimte met firewall-muren aan beide kanten. Niets komt erin of eruit: datapakketten en geheugenblokken verschijnen uit de muren en verdwijnen er weer in, en een drijvend platform kan je nooit van de map af laten drijven. De muur houdt je tegen, en als het platform onder je wegglijdt val je in het datalek. Elke 14 meter sluit een firewall-rij de hele breedte af, op één poort van twee tegels na.

- **Fase-glitch (Q):** Glitch valt 2,5 s uiteen in pixels. Datapakketten, server-events en het datalek kunnen hem niet raken, en hij loopt dwars door firewall-muren. 12 s herladen.
- **Lag-spike (E):** de hele server hapert 4 s. Pakketten, platforms en events lopen op 25% snelheid terwijl Glitch op volle snelheid blijft bewegen. 16 s herladen.

Vanaf 50 m volgen server-events elkaar op: firewall-scan (een straal veegt door je rij), corrupte sector (flikkerende tegels), virus-regen (jouw kolom) en lockdown (de muren schuiven naar binnen, blijf in het midden). Omdat de map gesloten is, kan Lewis’ garganta hem ook als bestemming kiezen.

## Missha · Het Gesloten Schetsboek (gesloten map)

Missha is een creatief meisje met een ronde bril, een zijstaart en een potlood achter haar oor. Ze gaat nergens heen zonder haar koraalrode notitieboek: wat ze daarin uitgumt verdwijnt van de map, en wat ze erin tekent verschijnt op de map. Je kiest haar gewoon in het personagerooster (ze is meteen speelbaar).

Haar wereld is een **gesloten map**, geen open map. Het is een opengeslagen schetsboek op een bureau, met de spiraalrug aan de ene kant en de gestapelde bladranden aan de andere. Potloden, inktvlekken en drijvende linialen schuiven onder de rug en de bladranden vandaan en verdwijnen er weer in. Een liniaal kan je nooit van de bladzijde laten drijven. Elke 14 meter sluit een krabbelmuur de hele bladzijde af, op één opening van twee tegels na.

- **Gum (Q):** Missha gumt in haar notitieboek alles vlak voor haar weg, drie tegels breed en tot drie rijen vooruit: rekwisieten (proppen papier, puntenslijpers, memoblaadjes, getekende boompjes), stukken krabbelmuur en schuivende potloden of inktvlekken. Wat weg is, blijft de rest van de ronde weg. 9 s herladen.
- **Tekenen (E):** Missha tekent een object in haar notitieboek en het verschijnt op de map. Het blijft de rest van de ronde staan. Voor een inktrivier tekent ze een brug over de hele rivier in haar kolom. Op een potloodbaan tekent ze een muur die alles tegenhoudt wat op haar af komt. 14 s herladen.

Vanaf 50 m schuiven potloden en inktvlekken sneller. Omdat de map gesloten is, kan Lewis’ garganta het schetsboek ook als bestemming kiezen.


## Angel · Hemelhof

Angel is toegevoegd als speelbaar personage met een eigen wereld. Hemelhof is een gesloten hemelroute met wolkenranden, sterrenlichten, kristallen, gouden wolkenwagens en poorten die telkens een opening vrijlaten. Angel heeft een eigen uiterlijk met lavendelkleurig haar, een gouden halo, gevederde vleugels, een lichte outfit en een sterrenstaf. De map speelt een eigen originele, door Web Audio gegenereerde melodie af tijdens het spelen.

**Technisch:** Crossy Worlds is een statische canvasgame, geen 3D-engineproject. Angel is daarom als een eigen canvas-character en kaartstijl gemaakt in de bestaande visuele techniek van de game; dit is geen los exporteerbaar Blender/FBX 3D-model.

## Emko — Kleurenstad
Nieuw character met een echte 3D-map (`assets/emko-world.js`): perspectiefcamera, cel-shading, gesloten stadsstraat tussen gebouwen, tolpoort elke 14 m. Eigen renderer; spel-logica komt uit de engine.

## Sally's slaapkamer
Sally is speelbaar via haar roze kaart (Open map) of via `/minigames#sally`. Haar 3D-slaapkamer (`assets/sally-3d.js` = klein 3D-gereedschap, `assets/sally-bedroom.js` = kamer, meubels, Sally en spel) is een inrichtspel met één kamer: loop rond (WASD/klik/touch-pijltjes), kies Inrichten (Tab) om meubels en decoraties te verplaatsen (slepen/pijltjes), draaien (R of knoppen), kopiëren, weghalen (Del) en toevoegen, wand- en vloerkleur en muurpatroon te wijzigen, en op te slaan in 3 slots (localStorage `crossyworlds.sally.bedroom.v1.slotN`). Foto-knop exporteert een PNG.

### Verlaten gang en Sally's Abandoned Bedroom
Door de roze deur in Sally's slaapkamer kom je in een verlaten gangetje; achter de oude deur ligt **Sally's Abandoned Bedroom**. Loop naar een deur, klik erop of druk E.

- **Repareren:** klik op een 🔨-bolletje (of de knop "Reparaties"). Er zijn 10 reparaties met 9 soorten minigames. Hoe meer er af is, hoe moeilijker de volgende.
- **Hartjes:** maximaal 5. Elke poging kost er 1. Elke 5 minuten komt er 1 terug, ook als het spel dicht is.
- **Vrijspelen:** in de verlaten kamer is alles eerst op slot; elke reparatie speelt eigen objecten (en bij vloer/muren ook de kleuren) vrij.
- **Menu:** toont per kamer alleen wat er nog niet staat. Elk object heeft twee kleuren.
- **Opslag:** `crossyworlds.sally.house.v1` (hartjes, reparaties, verlaten kamer, concept van de slaapkamer); de 3 slots van de slaapkamer werken als voorheen.

## Hollow · Hollow's Last Station (gesloten map)
Hollow is een aparte observatiegame (maptype `closed`, geen lane-map en geen gewone character-map). Open via haar paarse kaart of `/minigames#hollow`. Ze arriveert op een verlaten treinstation: eerst een **referentiebezoek** (loop rond, onderzoek objecten en de trein en prent de normale situatie in; het logboek onthoudt wat je zag), dan een **testbezoek** waarin er een anomalie kan zitten. Kies **NORMAL** of **ANOMALY FOUND** en wijs dan het afwijkende object aan (of "Geluid / omgeving"). Gokken kost een hartje (3 per perron). Genoeg goede bezoeken → stationsomroep, lichtverschuiving, trein, rit (met bonusanomalie) → volgend perron. 5 vaste perrons (Arrival, The Forgotten Platform, The Silent Train, The Dark Platform, Platform Zero) en daarna een oplopende reeks. 67 anomaliesoorten (visueel, beweging, omgeving, trein) in 5 moeilijkheidstiers; perron 5+ bevat anomalieën die alleen bij onderzoek zichtbaar zijn.
Bestanden: `assets/hollow-gl.js` (eigen WebGL-renderer, geen Blender/bibliotheek), `hollow-world.js` (meshes/textures), `hollow-scenes.js` (hal, perron, trein buiten/binnen; per object een opgeslagen `base`-toestand), `hollow-anomalies.js` (catalogus, profielen, rondegenerator), `hollow-station.js` (spel, UI, geluid, opslag). Voortgang: localStorage `crossyworlds.hollow.station.v1`. Besturing: WASD/pijltjes, slepen = kijken, E = onderzoeken, N = normal, M = anomaly, Tab = logboek; op touch joystick + tikken.

## Character en map
Het selectiemenu is één horizontale, Crossy-Road-achtige carousel: alle characters staan naast elkaar, het gekozen character staat groot in het midden en de bijbehorende map verschijnt eronder en wisselt mee terwijl je swipet. Bladeren kan met swipen (mobiel), slepen of scrollen (desktop), de ‹ › knoppen of de pijltjestoetsen. Vergrendelde characters kun je bekijken (met hun map en hoeveel meter je nodig hebt). Met **SELECT** kies je character en map tegelijk; het speelbord wisselt direct mee. Bij open-map-characters (Choso, Necro, Layla, Jae, Sally, Zain, Hollow) opent “Start your adventure” of Spatie hun eigen map. De keuze wordt bewaard (`cw-character-map-v1`) en staat er weer als je de game opnieuw opent.

## Collection en Grabbel Machine
Zie `assets/collection-core.js`, `collection.js`, `grabbel-machine.js`, `limited-gate.js` en `styles/collection.css`. Haal 350 m in een Closed Map, open de Grabbel Machine via pauze of game over en win Limited Characters (Lewis, Glitch, Missha, Nova, Necro, Layla). Opslag: `cw-limited-v1`, `cw-grabbel-best-v1`, `cw-grabbel-seen-v1`.

## Starten
Geen buildstap. Start `python3 -m http.server 8889` in deze map en open `http://localhost:8889/` voor de game. GitHub Pages publiceert de Teken AI-pagina uit `document/` op de site-root en deze game onder `/minigames/`, zodat de ingebedde minigame en de link naar volledig scherm allebei werken. De voortgangs-API (`/api/progress`) is niet meegeleverd; zonder die API werkt de game in offline-modus.

## Taiga · THE LAST NIGHT
Kies Taiga in het carousel en druk op Play: eerst zijn cinematische intro (Skip/Esc), daarna zijn platform-fighter-gamemode met loading screen, Singleplayer (Akuma → Kage) en lokale Multiplayer. Besturing P1: WASD, J aanval (K trap), U Death Note, I appel, O finisher; P2: pijltjes + . , ; ' /. Op telefoon: joystick + knoppen (landscape). Zie `AGENTS.md` → "Taiga · THE LAST NIGHT".

## Taiga Fighter: Venom
Venom is een speelbare vechter met twee kledingvarianten (RED HAIR, GREEN & BLACK) die je op haar selectiekaart kiest. Entree: THE SPOTLIGHT. Moves: J Dunk Combo, K Shadow Sweep, H Ground Dunk (na een sweep), U Venom Sky Dunk, O Ultimate Dunk (vijand op 150%+). Zie `AGENTS.md` voor de bestanden en instellingen.
