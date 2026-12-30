// Maggs · speelbaar character. Classic (non-module) script, geladen vóór de game-bundle.
// - definieert de kaartillustratie die het character-/collectiesysteem via `window.MAGGS_CARD_SVG` ophaalt
// - opent Maggs' Neon Arcade (assets/maggs/maggs-arcade.js, lazy) bij het `maggs:open` event of de #maggs hash
(function () {
  'use strict';
  if (window.MaggsArcade) return;

  window.MAGGS_CARD_SVG =
    '<circle cx="75" cy="72" r="64" fill="#8fe3ee"/><circle cx="75" cy="72" r="64" fill="none" stroke="#ff7fb2" stroke-width="3"/>' +
    '<image href="./assets/maggs/maggs-card.webp" x="26" y="0" width="98" height="140" preserveAspectRatio="xMidYMid slice"/>';

  var modPromise = null, opening = false;
  function load() { return modPromise || (modPromise = import(new URL('./assets/maggs/maggs-arcade.js', document.baseURI).href)); }

  window.MaggsArcade = {
    game: null,
    pendingEvent: 0,   // test/oefenen: #maggs-event-3 of MaggsArcade.forceEvent(3)
    forceEvent: function (n) { if (this.game) this.game.forceEvent(n); else this.pendingEvent = n; },
    open: function () {
      if (this.game || opening || document.querySelector('.mg-overlay')) return Promise.resolve(this.game);
      opening = true;
      return load().then(function (m) { m.open(); }).catch(function (err) {
        modPromise = null;
        console.warn('[Maggs] arcade kon niet laden:', err);
      }).then(function () { opening = false; });
    },
    close: function () {
      if (!modPromise) return;
      modPromise.then(function (m) { m.close(); }).catch(function () { });
    },
  };

  window.addEventListener('maggs:open', function () { window.MaggsArcade.open(); });

  var hm = /^#maggs(?:-event-([1-5]))?$/.exec(location.hash);
  if (hm) {
    if (hm[1]) window.MaggsArcade.pendingEvent = +hm[1];
    var tryOpen = function () { document.body ? window.MaggsArcade.open() : setTimeout(tryOpen, 50); };
    setTimeout(tryOpen, 300);
  }

  // laad de module alvast als de browser stil is, zodat START direct werkt
  (window.requestIdleCallback || function (f) { return setTimeout(f, 2500); })(function () { load().catch(function () { }); });
})();
