// Taiga · THE LAST NIGHT — boot (classic script). Registers window.TaigaFighter and opens the game mode
// once the existing intro has finished (taiga-boot.js calls TaigaFighter.open()). Max. one instance at a time.
(function () {
  'use strict';
  if (window.TaigaFighter) return;
  var modPromise = null, opening = false;
  function load() { return modPromise || (modPromise = import(new URL('./assets/taiga/taiga-fighter-game.js', document.baseURI).href)); }
  window.TaigaFighter = {
    version: '1.0', current: null,
    open: function () {
      if (opening || window.TaigaFighter.current) return Promise.resolve('busy');
      opening = true;
      return load().then(function (m) {
        var g = new m.TaigaFighterGame(); window.TaigaFighter.current = g;
        return g.start();
      }).catch(function (err) {
        console.warn('[Taiga] game mode could not start:', err);
        var el = document.getElementById('taiga-fighter'); if (el) el.remove();
        document.body.classList.remove('tf-open');
        var root = document.getElementById('root'); if (root) { root.inert = false; root.removeAttribute('aria-hidden'); }
        return 'error';
      }).then(function (r) { window.TaigaFighter.current = null; opening = false; return r; });
    },
    close: function () { var c = window.TaigaFighter.current; if (c) c.exit(); },
  };
  // Test/deeplink: #taiga-fight opens the game mode directly (without the intro).
  if (/^#taiga-fight$/.test(location.hash)) { var go = function () { document.body ? window.TaigaFighter.open() : setTimeout(go, 50); }; setTimeout(go, 400); }
  if (/^#taiga-mp=[\w-]+$/.test(location.hash)) { var join = function () { document.body ? window.TaigaFighter.open() : setTimeout(join, 50); }; setTimeout(join, 400); }
  (window.requestIdleCallback || function (f) { return setTimeout(f, 3500); })(function () { load().catch(function () { }); });
})();
