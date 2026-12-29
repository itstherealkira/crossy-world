# Samenvoeging Crossy Worlds

Basis: versie 1 (collection-grabbel). Daarin zijn alle bestanden van versie 2 (sally-update) samengevoegd.

## Overgenomen uit versie 1
collection-core.js, collection.js, grabbel-machine.js, limited-gate.js, styles/collection.css; Collection/Grabbel-hooks in minigames-bhsnqk3p.js; limited-locks in character-maps.js; stylesheet- en script-tag in index.html.

## Overgenomen uit versie 2
sally-catalogue.js, sally-renovation.js, sally-minigames.js, nieuwe sally-bedroom.js (3 ruimtes, reparaties, hartjes, kleurvarianten); bijbehorende script-tags in index.html; README/AGENTS-uitleg.

## Conflicten en oplossingen
- sally-bedroom.js: alleen in v2 gewijzigd, v2 gebruikt. De knop en sneltoets Kopie (Ctrl+D) ontbraken in v2 en zijn teruggezet.
- minigames-bhsnqk3p.js en character-maps.js: alleen v1 had wijzigingen t.o.v. de gemeenschappelijke basis, dus v1 behouden.
- Bestaande fout (ook in v2): op touch sloot de eindtik van een Sally-minigame direct het resultaatscherm. Opgelost in sally-bedroom.js.
- Opslagsleutels botsen niet (cw-* voor collectie, crossyworlds.sally.* voor Sally).

## Tests (Chrome, desktop 1280x900 en iPhone 13 met touch)
- Geen console-errors of 404's bij start, menu, alle 22 personages, alle 7 open maps en lane-maps.
- Directe links #choso #necro #layla #jae #sally #zain #hollow op / en /minigames; Limited-links blijven geblokkeerd tot gewonnen.
- Collection (6 categorieën), Grabbel Machine (6 trekkingen, alle Limited Characters gewonnen en speelbaar), vergrendelingen.
- Sally: inrichten, toevoegen, kopie, kleur, verwijderen, 3 slots, foto, deuren naar gang en verlaten kamer, alle 10 reparaties met echte muis- en touch-invoer, opslag na herladen, oud v1-opslagbestand laadt.
- Abby Story Mode-menu, toetsen in Sally lekken niet naar de achterliggende game.

## Niet getest / beperkingen
- /api/progress, /api/gift en /api/taiga zitten niet in de ZIP; in de test zijn ze nagebootst. Muziek/geluid is niet beluisterd.
- Alleen Chrome getest; geen echte telefoon.
- Alle Abby-scènes en alle lane-skills zijn niet volledig uitgespeeld (alleen gestart).

## 29-12-2026: aya-v2 + aya-v3-scythe + paula
- Basis: aya-v3-scythe (bevat alles van aya-v2 plus Taiga's scythe).
- Toegevoegd uit paula: vechter Paula, pets Ichi en Kony, loading screen Death Note (10 bestanden + haken in core, render, game, ui, mobile, shop).
- Conflict: Aya en Paula hadden allebei `order: 12`; Paula is nu 13. Selectiescherm: 8 kolommen (16 vechters, 2 rijen).
- Getest: alle 16 vechters spelen een gevecht uit, zeis bij alle 16, simulatie deterministisch (cosmetica verandert niets).
- Bekend: bij Paula, Aya en andere sprite-vechters blijft de eigen arm zichtbaar naast de zeis (zat al zo in v3).
