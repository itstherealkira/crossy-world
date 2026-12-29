/*
 * Crossy Worlds — touch controls for phones and tablets.
 *
 * Adds three things on touch devices without touching the React bundle:
 *  1. Swipe / tap gestures directly on the game board (tap = hop forward).
 *  2. A large, thumb-friendly control bar pinned to the bottom of the screen
 *     (D-pad, the world's skills, pause) that stays reachable while playing.
 *  3. Auto-scrolling the board into view when a run starts.
 *
 * All input is forwarded as synthetic keydown events on `window`, so it goes
 * through exactly the same code path as the keyboard (arrow keys, Q, E, Space,
 * Escape). Skill buttons mirror the existing skill buttons so labels, cooldowns
 * and disabled states always match the selected world.
 */
(() => {
  "use strict";

  const coarse = window.matchMedia("(pointer: coarse)");
  const hover = window.matchMedia("(hover: hover)");
  const isTouch = () => coarse.matches || (navigator.maxTouchPoints > 0 && !hover.matches);

  const LS_SIDE = "cw-touch-side";
  const LS_HINT = "cw-touch-hint";
  const store = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
  };

  const KEYS = {
    up: { key: "ArrowUp", code: "ArrowUp" },
    down: { key: "ArrowDown", code: "ArrowDown" },
    left: { key: "ArrowLeft", code: "ArrowLeft" },
    right: { key: "ArrowRight", code: "ArrowRight" },
    space: { key: " ", code: "Space" },
    escape: { key: "Escape", code: "Escape" },
  };

  const press = (k) => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: k.key, code: k.code, bubbles: true, cancelable: true }),
    );
    window.dispatchEvent(
      new KeyboardEvent("keyup", { key: k.key, code: k.code, bubbles: true, cancelable: true }),
    );
  };

  const buzz = (ms = 8) => {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {}
    }
  };

  // ---- Game state, read from the DOM the React app renders ----------------
  const stageEl = () => document.querySelector(".game-stage");
  const blocked = () =>
    !!document.querySelector('[role="dialog"], .choso-overlay, .egg-found');
  const gameMode = (stage) => {
    if (!stage) return "none";
    if (stage.querySelector(".start-overlay")) return "ready";
    if (stage.querySelector(".game-cover")) return "cover";
    return "playing";
  };

  // Prefer the game's own pause button: Escape would also leave full screen.
  const pauseGame = () => {
    const b = document.querySelector('.game-stage .world-badge button[aria-label="Pause"]');
    if (b) b.click();
    else press(KEYS.escape);
  };

  // ---- Icons ---------------------------------------------------------------
  const arrow = (rot) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${rot}deg)"><path d="M12 5l7 8h-4.5v6h-5v-6H5z" fill="currentColor"/></svg>`;
  const pauseIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>';
  const swapIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---- Control bar ---------------------------------------------------------
  const bar = document.createElement("div");
  bar.id = "cw-touch";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Besturing voor touchscreens");
  bar.innerHTML = `
    <div class="cw-t-side cw-t-actions">
      <div class="cw-t-skills" aria-label="Skills"></div>
      <div class="cw-t-util">
        <button type="button" class="cw-t-pause" data-act="pause" aria-label="Pauze">${pauseIcon}</button>
        <button type="button" class="cw-t-swap" data-act="swap" aria-label="Wissel kant van de pijltjes">${swapIcon}</button>
      </div>
    </div>
    <div class="cw-t-side cw-t-pad" aria-label="Bewegen">
      <button type="button" class="cw-t-up" data-dir="up" aria-label="Vooruit">${arrow(0)}</button>
      <button type="button" class="cw-t-left" data-dir="left" aria-label="Links">${arrow(-90)}</button>
      <button type="button" class="cw-t-down" data-dir="down" aria-label="Achteruit">${arrow(180)}</button>
      <button type="button" class="cw-t-right" data-dir="right" aria-label="Rechts">${arrow(90)}</button>
    </div>`;
  const skillsBox = bar.querySelector(".cw-t-skills");
  const pauseBtn = bar.querySelector(".cw-t-pause");

  const applySide = () => {
    bar.classList.toggle("cw-t-left-hand", store.get(LS_SIDE) === "left");
  };
  applySide();

  // Hold-to-repeat for the D-pad: first hop instantly, then repeat while held.
  let hold = null;
  const stopHold = () => {
    if (!hold) return;
    clearTimeout(hold.t);
    clearInterval(hold.i);
    hold.btn.classList.remove("is-down");
    hold = null;
  };
  const hop = (dir) => {
    press(KEYS[dir]);
    buzz();
  };

  bar.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    e.preventDefault();
    if (btn.dataset.dir) {
      stopHold();
      const dir = btn.dataset.dir;
      btn.classList.add("is-down");
      hop(dir);
      hold = {
        btn,
        id: e.pointerId,
        t: setTimeout(() => {
          if (hold) hold.i = setInterval(() => hop(dir), 170);
        }, 320),
      };
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
      return;
    }
    btn.classList.add("is-down");
    setTimeout(() => btn.classList.remove("is-down"), 140);
    if (btn.dataset.act === "pause") {
      pauseGame();
      buzz();
    } else if (btn.dataset.act === "swap") {
      store.set(LS_SIDE, store.get(LS_SIDE) === "left" ? "right" : "left");
      applySide();
    } else if (btn.dataset.skill != null) {
      const src = skillSources()[Number(btn.dataset.skill)];
      if (src && !src.disabled) {
        src.click();
        buzz(18);
      }
    }
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) =>
    bar.addEventListener(t, (e) => {
      if (hold && hold.id === e.pointerId) stopHold();
    }),
  );
  // Keyboard / screen-reader activation still works through click.
  bar.addEventListener("click", (e) => {
    if (e.detail !== 0) return; // real taps are handled on pointerdown
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.dir) hop(btn.dataset.dir);
    else if (btn.dataset.act === "pause") pauseGame();
    else if (btn.dataset.act === "swap") {
      store.set(LS_SIDE, store.get(LS_SIDE) === "left" ? "right" : "left");
      applySide();
    } else if (btn.dataset.skill != null) skillSources()[Number(btn.dataset.skill)]?.click();
  });
  bar.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---- Skill mirroring -----------------------------------------------------
  const skillSources = () => {
    const fs = document.querySelectorAll(".fullscreen-skills button");
    return Array.from(fs.length ? fs : document.querySelectorAll(".skill-bar button"));
  };
  let skillSig = "";
  const syncSkills = () => {
    const src = skillSources();
    const info = src.map((b) => {
      const name = (b.querySelector("strong")?.textContent || b.textContent || "").trim();
      const m = name.match(/^(.*?)\s*[··]\s*([A-Z])$/);
      const small = (b.querySelector("small")?.textContent || "").trim();
      const cd = small.match(/^(\d+)\s*s\b/);
      return {
        label: m ? m[1] : name,
        key: m ? m[2] : "",
        cd: cd ? cd[1] : "",
        disabled: b.disabled,
        cls: (b.className || "").split(/\s+/).filter(Boolean).map((c) => `cw-src-${c}`).join(" "),
      };
    });
    const sig = info.map((s) => `${s.label}|${s.key}|${s.cls}`).join("#");
    if (sig !== skillSig) {
      skillSig = sig;
      skillsBox.innerHTML = info
        .map(
          (s, i) =>
            `<button type="button" class="cw-t-skill ${s.cls}" data-skill="${i}"><b class="cw-t-key"></b><span class="cw-t-name"></span><i class="cw-t-cd"></i></button>`,
        )
        .join("");
      Array.from(skillsBox.children).forEach((el, i) => {
        el.querySelector(".cw-t-name").textContent = info[i].label;
        el.querySelector(".cw-t-key").textContent = info[i].key;
        el.setAttribute("aria-label", info[i].label);
      });
    }
    Array.from(skillsBox.children).forEach((el, i) => {
      const s = info[i];
      if (!s) return;
      el.disabled = s.disabled;
      el.classList.toggle("is-cooling", !!s.cd);
      const cdEl = el.querySelector(".cw-t-cd");
      if (cdEl.textContent !== s.cd) cdEl.textContent = s.cd ? `${s.cd}s` : "";
    });
    bar.classList.toggle("cw-t-no-skills", info.length === 0);
  };

  // ---- Swipe / tap on the board -------------------------------------------
  const SWIPE = 22; // px before a drag counts as a swipe
  let g = null;
  const onBoard = (t) =>
    t instanceof Element &&
    t.closest(".game-stage") &&
    !t.closest("button, a, input, select, .game-cover, .start-overlay, .laser-meter, .fullscreen-controls");

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse" || !onBoard(e.target) || blocked()) return;
      g = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), done: false };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!g || g.id !== e.pointerId || g.done) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (Math.hypot(dx, dy) < SWIPE) return;
      g.done = true;
      if (gameMode(stageEl()) !== "playing") return;
      if (Math.abs(dx) > Math.abs(dy)) hop(dx > 0 ? "right" : "left");
      else hop(dy < 0 ? "up" : "down");
    },
    true,
  );
  const endGesture = (e) => {
    if (!g || g.id !== e.pointerId) return;
    const quick = performance.now() - g.t < 450;
    const still = Math.hypot(e.clientX - g.x, e.clientY - g.y) < 14;
    if (e.type === "pointerup" && !g.done && quick && still) {
      const mode = gameMode(stageEl());
      if (mode === "playing") hop("up");
      else if (mode === "ready" && !document.querySelector(".start-overlay .primary-button:disabled")) {
        press(KEYS.space);
      }
    }
    g = null;
  };
  document.addEventListener("pointerup", endGesture, true);
  document.addEventListener("pointercancel", endGesture, true);

  // ---- Visibility, layout and first-time hint -----------------------------
  let stageVisible = false;
  let observed = null;
  const io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            for (const en of entries) stageVisible = en.isIntersecting && en.intersectionRatio > 0.25;
          },
          { threshold: [0, 0.25, 0.5] },
        )
      : null;

  let lastMode = "none";
  let hintShown = store.get(LS_HINT) === "1";
  const showHint = (stage) => {
    if (hintShown) return;
    hintShown = true;
    store.set(LS_HINT, "1");
    const h = document.createElement("div");
    h.className = "cw-t-hint";
    h.setAttribute("role", "status");
    h.innerHTML =
      "<b>Tik</b> op het speelveld om vooruit te springen<br><b>Veeg</b> om naar links, rechts of terug te gaan";
    stage.appendChild(h);
    setTimeout(() => h.classList.add("is-out"), 3600);
    setTimeout(() => h.remove(), 4200);
  };

  const scrollStageIntoView = (stage) => {
    if (stage.classList.contains("stage-fullscreen")) return;
    const r = stage.getBoundingClientRect();
    const barH = bar.offsetHeight || 0;
    const room = window.innerHeight - barH;
    if (r.top >= 0 && r.bottom <= room) return;
    const top = window.scrollY + r.top - Math.max(8, (room - r.height) / 2);
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  const tick = () => {
    const stage = stageEl();
    if (stage !== observed && io) {
      if (observed) io.unobserve(observed);
      if (stage) io.observe(stage);
      observed = stage;
      stageVisible = !!stage;
    }
    const full = !!stage && stage.classList.contains("stage-fullscreen");
    const on = isTouch() && !!stage && !blocked() && (full || stageVisible || !io);
    const root = document.documentElement;
    root.classList.toggle("cw-touch", isTouch());
    root.classList.toggle("cw-touch-on", on);
    bar.classList.toggle("is-full", full);
    if (on) {
      document.documentElement.style.setProperty("--cw-pad-h", `${bar.offsetHeight}px`);
    }

    const mode = gameMode(stage);
    root.classList.toggle("cw-playing", isTouch() && mode === "playing");
    pauseBtn.disabled = mode !== "playing";
    if (on) syncSkills();
    if (stage && isTouch() && mode === "playing" && lastMode !== "playing") {
      scrollStageIntoView(stage);
      if (lastMode === "ready") showHint(stage);
    }
    lastMode = mode;
  };

  const start = () => {
    document.body.appendChild(bar);
    tick();
    setInterval(tick, 150);
    window.addEventListener("resize", tick);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
