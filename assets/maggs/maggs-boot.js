// Maggs · boot script. Classic (non-module) script: hooks the game's existing PLAY button ("Start your adventure", or Space)
// and plays the Maggs intro first. The game itself is never modified: when the intro ends (or is skipped, or fails to load)
// the original button is clicked, so the original start logic runs exactly as before.
(function () {
  'use strict';
  if (window.__maggsBoot) return;
  window.__maggsBoot = true;

  var params = new URLSearchParams(location.search);
  var mode = params.get('maggs');                       // "off" = disabled, "always" = play on every PLAY press
  var START_RE = /start your adventure/i;
  var state = { running: false, seen: false, bypass: false };
  var modPromise = null;

  function reducedMotion() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function hasWebGL() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  function findStart() {
    var list = document.querySelectorAll('button.primary-button');
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (START_RE.test(b.textContent || '') && !b.disabled && b.offsetParent !== null) return b;
    }
    return null;
  }
  function shouldPlay() {
    if (mode === 'off' || reducedMotion() || document.querySelector('.mg-overlay')) return false;
    if (window.TaigaIntro && window.TaigaIntro.stageActive()) return false;   // Taiga is gekozen: alleen Taiga's intro, nooit de Maggs-intro
    if (state.seen && mode !== 'always') return false;
    return hasWebGL();
  }
  function load() { return modPromise || (modPromise = import(new URL('./assets/maggs/maggs-intro.js', document.baseURI).href)); }

  function cover() {
    var c = document.createElement('div'); c.id = 'maggs-cover'; document.body.appendChild(c); return c;
  }
  function proceed(btn) {
    // run the game's original PLAY action
    state.bypass = true;
    try { (document.body.contains(btn) ? btn : (findStart() || btn)).click(); } finally { state.bypass = false; }
  }

  function begin(btn) {
    state.running = true;
    var c = cover();                                    // instant black, before any asset has loaded
    load().then(function (mod) {
      var intro = new mod.MaggsIntro({});
      window.Maggs.current = intro;
      var p = intro.start();
      if (c.parentNode) c.parentNode.removeChild(c);
      return p;
    }).then(function (reason) {
      state.seen = true; state.running = false; window.Maggs.current = null;
      window.Maggs.lastResult = reason;
      proceed(btn);
    }).catch(function (err) {
      console.warn('[Maggs] intro unavailable, starting the game directly:', err);
      if (c.parentNode) c.parentNode.removeChild(c);
      var stale = document.getElementById('maggs-intro'); if (stale) stale.remove();
      var root = document.getElementById('root'); if (root) { root.inert = false; root.removeAttribute('aria-hidden'); }
      state.seen = true; state.running = false; window.Maggs.lastResult = 'error';
      proceed(btn);
    });
  }

  document.addEventListener('click', function (e) {
    if (state.bypass) return;
    var t = e.target; var b = t && t.closest ? t.closest('button.primary-button') : null;
    if (!b || !START_RE.test(b.textContent || '')) return;
    if (state.running) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (!shouldPlay()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    begin(b);
  }, true);

  window.addEventListener('keydown', function (e) {
    if (state.bypass || e.code !== 'Space' || e.repeat) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (state.running) return;
    var b = findStart(); if (!b || !shouldPlay()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    begin(b);
  }, true);

  window.Maggs = {
    version: '1.0',
    current: null, lastResult: null,
    playIntro: function () { var b = findStart(); if (state.running) return; state.seen = false; begin(b || document.body.appendChild(document.createElement('button'))); },
    // test helper: mount the intro paused at time t (used by the automated tests, not by the game)
    debugIntro: function (t) { var self = this; return load().then(function (m) { var i = self._dbg; if (!i || i.done) { i = self._dbg = new m.MaggsIntro({ paused: true }); i.mount(); i.buildTimeline(); } i.seek(t || 0); return i; }); },
  };

  // warm the cache while the browser is idle so the first PLAY press starts instantly
  (window.requestIdleCallback || function (f) { return setTimeout(f, 1500); })(function () { load().catch(function () { }); });
})();
