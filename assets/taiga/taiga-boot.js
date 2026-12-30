// Taiga · boot script (klassiek script, geladen vóór de game-bundle en vóór maggs-boot.js).
// - levert de kaartillustratie voor het characterselectiescherm via `window.TAIGA_CARD_SVG`
// - luistert naar het `taiga:open` event (dat het bestaande Play/“Start your adventure” van het carousel afvuurt),
//   speelt de intro en opent daarna de gamemode TAIGA · THE LAST NIGHT (assets/taiga/taiga-fighter-*.js).
(function () {
  'use strict';
  if (window.TaigaIntro) return;

  window.TAIGA_CARD_SVG =
    '<defs><radialGradient id="tgm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbea"/><stop offset="1" stop-color="#c9d6f7"/></radialGradient>' +
    '<radialGradient id="tgg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9db8ff" stop-opacity=".5"/><stop offset="1" stop-color="#9db8ff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="tgs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060f"/><stop offset="1" stop-color="#1a2650"/></linearGradient></defs>' +
    '<circle cx="75" cy="72" r="64" fill="url(#tgs)"/>' +
    '<circle cx="52" cy="40" r="38" fill="url(#tgg)"/><circle cx="52" cy="40" r="17" fill="url(#tgm)"/>' +
    '<g fill="#fff" opacity=".8"><circle cx="102" cy="22" r="1.1"/><circle cx="118" cy="46" r="1"/><circle cx="90" cy="14" r=".9"/><circle cx="24" cy="78" r="1"/></g>' +
    '<path d="M11 104h128v14a64 64 0 0 1-128 0z" fill="#070a14"/><path d="M26 104v-26l13-12 13 12v26zM104 104v-22l11-10 11 10v22z" fill="#0b1020"/>' +
    '<rect x="33" y="86" width="5" height="7" fill="#ffb54f"/><rect x="112" y="88" width="5" height="7" fill="#ffb54f"/>' +
    // Taiga: lange donkere jas, rode sjaal, rode ogen
    '<path d="M75 58c-8 0-12 6-12 14v6c-6 6-14 24-16 44h56c-2-20-10-38-16-44v-6c0-8-4-14-12-14z" fill="#13101b"/>' +
    '<path d="M64 76q11 8 22 0l2 7q-13 9-26 0z" fill="#c4101e"/><path d="M84 80l4 24-6-3z" fill="#c4101e"/>' +
    '<ellipse cx="75" cy="64" rx="9" ry="11" fill="#e6d6c9"/><path d="M65 62q-3-14 10-15 13 1 10 15l-4-5-3 3-3-6-3 6-3-3z" fill="#09080e"/>' +
    '<circle cx="71" cy="64" r="1.9" fill="#d3162b"/><circle cx="79" cy="64" r="1.9" fill="#d3162b"/>' +
    '<circle cx="71" cy="64" r="5" fill="#ff2a3d" opacity=".25"/><circle cx="79" cy="64" r="5" fill="#ff2a3d" opacity=".25"/>' +
    '<rect x="86" y="82" width="9" height="12" rx="1" fill="#0a090d" stroke="#d4a24a" stroke-width=".8"/>';

  var modPromise = null, running = false;
  var params = new URLSearchParams(location.search);

  function reducedMotion() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function load() { return modPromise || (modPromise = import(new URL('./assets/taiga/taiga-intro.js', document.baseURI).href)); }
  function makeAudio() {
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; var c = new AC(); if (c.resume) c.resume(); return c; } catch (e) { return null; }
  }
  function toast(msg) {
    var old = document.querySelector('.tg-toast'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'tg-toast'; el.setAttribute('role', 'status'); el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('tg-toast-out'); }, 5200);
    setTimeout(function () { el.remove(); }, 6000);
  }
  // Is Taiga het gekozen character op het speelbord? (de OpenStage toont "TAIGA · ...")
  function stageActive() {
    var tags = document.querySelectorAll('.cm-open-stage .stage-tag');
    for (var i = 0; i < tags.length; i++) if (/^\s*TAIGA\b/i.test(tags[i].textContent || '')) return true;
    return false;
  }

  window.TaigaIntro = {
    version: '1.0',
    current: null,
    stageActive: stageActive,
    // speelt alleen de intro; geeft een Promise terug met 'done' | 'skipped' | 'error'
    play: function () {
      if (running || document.getElementById('taiga-intro') || (window.TaigaFighter && window.TaigaFighter.current)) return Promise.resolve('busy');   // nooit een intro of tweede instantie boven een lopende gamemode
      running = true;
      var audio = makeAudio();                                  // binnen het klik-/toetsgebaar aanmaken, anders blokkeert de browser geluid
      var cover = document.createElement('div'); cover.id = 'taiga-cover'; document.body.appendChild(cover); // direct zwart
      return load().then(function (mod) {
        var intro = new mod.TaigaIntro({ audioCtx: audio, reduced: reducedMotion() });
        window.TaigaIntro.current = intro;
        var p = intro.start(); if (cover.parentNode) cover.remove(); return p;
      }).catch(function (err) {
        console.warn('[Taiga] intro kon niet starten:', err);
        if (cover.parentNode) cover.remove();
        try { audio && audio.close(); } catch (e) { }
        var stale = document.getElementById('taiga-intro'); if (stale) stale.remove();
        var root = document.getElementById('root'); if (root) { root.inert = false; root.removeAttribute('aria-hidden'); }
        return 'error';
      }).then(function (reason) {
        running = false; window.TaigaIntro.current = null; window.TaigaIntro.lastResult = reason;
        // Na de intro (klaar, overgeslagen of mislukt) opent Taiga's eigen gamemode: THE LAST NIGHT.
        if (window.TaigaFighter) window.TaigaFighter.open(); else toast('Taiga’s gamemode kon niet worden geladen.');
        return reason;
      });
    },
    // test-hulp: toon de intro gepauzeerd op tijd t (wordt niet door de game gebruikt)
    debug: function (t) {
      var self = this;
      return load().then(function (m) {
        var i = self._dbg; if (!i || i.done) { i = self._dbg = new m.TaigaIntro({ paused: true }); i.mount(); }
        i.seek(t || 0); return i;
      });
    },
  };

  window.addEventListener('taiga:open', function () { window.TaigaIntro.play(); });

  // #taiga speelt dezelfde intro (handig om te delen/testen); opent nooit een map.
  if (/^#taiga$/.test(location.hash)) {
    var go = function () { document.body ? window.TaigaIntro.play() : setTimeout(go, 50); };
    setTimeout(go, 400);
  }

  (window.requestIdleCallback || function (f) { return setTimeout(f, 2500); })(function () { load().catch(function () { }); });
})();
