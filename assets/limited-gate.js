/*
 * Limited-gate (klassiek script, laadt vóór de open-map-scripts)
 * ------------------------------------------------------------
 * Necro en Layla zijn Limited Characters: hun (ongewijzigde) open maps mogen alleen
 * starten als het character in de Grabbel Machine is gewonnen. Dit bestand wijzigt de
 * open-map-bestanden niet: het onderschept alleen de `<id>:open` events en de #necro / #layla hash.
 * Opslag: localStorage `cw-limited-v1` (zie assets/collection-core.js).
 */
(function () {
  var KEY = "cw-limited-v1";
  var GATED = { necro: "Necro", layla: "Layla" };

  function owned(id) {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      return !!(raw && Array.isArray(raw.owned) && raw.owned.indexOf(id) !== -1);
    } catch (e) {
      return false;
    }
  }

  function toast(name) {
    try {
      var el = document.createElement("div");
      el.className = "cl-gate-toast";
      el.setAttribute("role", "status");
      el.textContent =
        name + " is een Limited Character: alleen te winnen in de Grabbel Machine (haal 350 m in een Closed Map).";
      document.body.appendChild(el);
      setTimeout(function () {
        el.remove();
      }, 4200);
    } catch (e) {}
  }

  Object.keys(GATED).forEach(function (id) {
    // capture + stopImmediatePropagation: gaat vóór de listener van de open map
    window.addEventListener(
      id + ":open",
      function (ev) {
        if (!owned(id)) {
          ev.stopImmediatePropagation();
          toast(GATED[id]);
        }
      },
      true,
    );
    // directe link (#necro / #layla): hash weghalen vóór het open-map-script hem leest
    if (location.hash === "#" + id && !owned(id)) {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch (e) {}
    }
  });
})();
