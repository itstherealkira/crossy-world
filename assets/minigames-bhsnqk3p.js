import { installBram, bramArt, startSchoolMusic } from "./bram-school.js";
import { installAbby, abbyArt, startFactoryMusic, abbyHasTrophy } from "./abby-factory.js";
import { installLewis, lewisArt, startCreatorsMusic } from "./lewis-creators.js";
import { installGlitch, glitchArt, startServerMusic } from "./glitch-server.js";
import { installMissha, misshaArt, startNotebookMusic } from "./missha-notebook.js";
import { installAngel, angelArt, startAngelMusic } from "./angel-world.js";
import { installEmko, emkoArt, startEmkoMusic } from "./emko-world.js";
import { installCharacterMaps, CM } from "./character-maps.js";
import { installCollection, CL } from "./collection.js"; // cw-collection
import {
  g as zi,
  r as Ai,
  a as U,
  R as Ls,
  j as Is,
  J as Oi,
} from "./index-xpua7puj.js";
function Li(e, t) {
  for (var s = 0; s < t.length; s++) {
    const r = t[s];
    if (typeof r != "string" && !Array.isArray(r)) {
      for (const i in r)
        if (i !== "default" && !(i in e)) {
          const o = Object.getOwnPropertyDescriptor(r, i);
          o &&
            Object.defineProperty(
              e,
              i,
              o.get ? o : { enumerable: !0, get: () => r[i] },
            );
        }
    }
  }
  return Object.freeze(
    Object.defineProperty(e, Symbol.toStringTag, { value: "Module" }),
  );
}
var Ds = Ai();
const Ii = zi(Ds),
  Di = Li({ __proto__: null, default: Ii }, [Ds]);
function Ws(e) {
  var t,
    s,
    r = "";
  if (typeof e == "string" || typeof e == "number") r += e;
  else if (typeof e == "object")
    if (Array.isArray(e)) {
      var i = e.length;
      for (t = 0; t < i; t++)
        e[t] && (s = Ws(e[t])) && (r && (r += " "), (r += s));
    } else for (s in e) e[s] && (r && (r += " "), (r += s));
  return r;
}
function Wi() {
  for (var e, t, s = 0, r = "", i = arguments.length; s < i; s++)
    (e = arguments[s]) && (t = Ws(e)) && (r && (r += " "), (r += t));
  return r;
}
const $i = (e, t) => {
    const s = new Array(e.length + t.length);
    for (let r = 0; r < e.length; r++) s[r] = e[r];
    for (let r = 0; r < t.length; r++) s[e.length + r] = t[r];
    return s;
  },
  Fi = (e, t) => ({ classGroupId: e, validator: t }),
  $s = (e = new Map(), t = null, s) => ({
    nextPart: e,
    validators: t,
    classGroupId: s,
  }),
  Mt = "-",
  Fs = [],
  Gi = "arbitrary..",
  Bi = (e) => {
    const t = Vi(e),
      { conflictingClassGroups: s, conflictingClassGroupModifiers: r } = e;
    return {
      getClassGroupId: (i) => {
        if (i.startsWith("[") && i.endsWith("]")) return qi(i);
        const o = i.split(Mt),
          a = o[0] === "" && o.length > 1 ? 1 : 0;
        return Gs(o, a, t);
      },
      getConflictingClassGroupIds: (i, o) => {
        if (o) {
          const a = r[i],
            c = s[i];
          return a ? (c ? $i(c, a) : a) : c || Fs;
        }
        return s[i] || Fs;
      },
    };
  },
  Gs = (e, t, s) => {
    if (e.length - t === 0) return s.classGroupId;
    const r = e[t],
      i = s.nextPart.get(r);
    if (i) {
      const l = Gs(e, t + 1, i);
      if (l) return l;
    }
    const o = s.validators;
    if (o === null) return;
    const a = t === 0 ? e.join(Mt) : e.slice(t).join(Mt),
      c = o.length;
    for (let l = 0; l < c; l++) {
      const d = o[l];
      if (d.validator(a)) return d.classGroupId;
    }
  },
  qi = (e) =>
    e.slice(1, -1).indexOf(":") === -1
      ? void 0
      : (() => {
          const t = e.slice(1, -1),
            s = t.indexOf(":"),
            r = t.slice(0, s);
          return r ? Gi + r : void 0;
        })(),
  Vi = (e) => {
    const { theme: t, classGroups: s } = e;
    return _i(s, t);
  },
  _i = (e, t) => {
    const s = $s();
    for (const r in e) {
      const i = e[r];
      qt(i, s, r, t);
    }
    return s;
  },
  qt = (e, t, s, r) => {
    const i = e.length;
    for (let o = 0; o < i; o++) {
      const a = e[o];
      Ui(a, t, s, r);
    }
  },
  Ui = (e, t, s, r) => {
    if (typeof e == "string") {
      Hi(e, t, s);
      return;
    }
    if (typeof e == "function") {
      Ki(e, t, s, r);
      return;
    }
    Xi(e, t, s, r);
  },
  Hi = (e, t, s) => {
    const r = e === "" ? t : Bs(t, e);
    r.classGroupId = s;
  },
  Ki = (e, t, s, r) => {
    if (Yi(e)) {
      qt(e(r), t, s, r);
      return;
    }
    (t.validators === null && (t.validators = []), t.validators.push(Fi(s, e)));
  },
  Xi = (e, t, s, r) => {
    const i = Object.entries(e),
      o = i.length;
    for (let a = 0; a < o; a++) {
      const [c, l] = i[a];
      qt(l, Bs(t, c), s, r);
    }
  },
  Bs = (e, t) => {
    let s = e;
    const r = t.split(Mt),
      i = r.length;
    for (let o = 0; o < i; o++) {
      const a = r[o];
      let c = s.nextPart.get(a);
      (c || ((c = $s()), s.nextPart.set(a, c)), (s = c));
    }
    return s;
  },
  Yi = (e) => "isThemeGetter" in e && e.isThemeGetter === !0,
  Zi = (e) => {
    if (e < 1) return { get: () => {}, set: () => {} };
    let t = 0,
      s = Object.create(null),
      r = Object.create(null);
    const i = (o, a) => {
      ((s[o] = a), t++, t > e && ((t = 0), (r = s), (s = Object.create(null))));
    };
    return {
      get(o) {
        let a = s[o];
        if (a !== void 0) return a;
        if ((a = r[o]) !== void 0) return (i(o, a), a);
      },
      set(o, a) {
        o in s ? (s[o] = a) : i(o, a);
      },
    };
  },
  Vt = "!",
  qs = ":",
  Qi = [],
  Vs = (e, t, s, r, i) => ({
    modifiers: e,
    hasImportantModifier: t,
    baseClassName: s,
    maybePostfixModifierPosition: r,
    isExternal: i,
  }),
  Ji = (e) => {
    const { prefix: t, experimentalParseClassName: s } = e;
    let r = (i) => {
      const o = [];
      let a = 0,
        c = 0,
        l = 0,
        d;
      const f = i.length;
      for (let y = 0; y < f; y++) {
        const v = i[y];
        if (a === 0 && c === 0) {
          if (v === qs) {
            (o.push(i.slice(l, y)), (l = y + 1));
            continue;
          }
          if (v === "/") {
            d = y;
            continue;
          }
        }
        v === "[" ? a++ : v === "]" ? a-- : v === "(" ? c++ : v === ")" && c--;
      }
      const h = o.length === 0 ? i : i.slice(l);
      let u = h,
        g = !1;
      h.endsWith(Vt)
        ? ((u = h.slice(0, -1)), (g = !0))
        : h.startsWith(Vt) && ((u = h.slice(1)), (g = !0));
      const x = d && d > l ? d - l : void 0;
      return Vs(o, g, u, x);
    };
    if (t) {
      const i = t + qs,
        o = r;
      r = (a) =>
        a.startsWith(i) ? o(a.slice(i.length)) : Vs(Qi, !1, a, void 0, !0);
    }
    if (s) {
      const i = r;
      r = (o) => s({ className: o, parseClassName: i });
    }
    return r;
  },
  eo = (e) => {
    const t = new Map();
    return (
      e.orderSensitiveModifiers.forEach((s, r) => {
        t.set(s, 1e6 + r);
      }),
      (s) => {
        const r = [];
        let i = [];
        for (let o = 0; o < s.length; o++) {
          const a = s[o],
            c = a[0] === "[",
            l = t.has(a);
          c || l
            ? (i.length > 0 && (i.sort(), r.push(...i), (i = [])), r.push(a))
            : i.push(a);
        }
        return (i.length > 0 && (i.sort(), r.push(...i)), r);
      }
    );
  },
  to = (e) => ({
    cache: Zi(e.cacheSize),
    parseClassName: Ji(e),
    sortModifiers: eo(e),
    postfixLookupClassGroupIds: so(e),
    ...Bi(e),
  }),
  so = (e) => {
    const t = Object.create(null),
      s = e.postfixLookupClassGroups;
    if (s) for (let r = 0; r < s.length; r++) t[s[r]] = !0;
    return t;
  },
  ro = /\s+/,
  io = (e, t) => {
    const {
        parseClassName: s,
        getClassGroupId: r,
        getConflictingClassGroupIds: i,
        sortModifiers: o,
        postfixLookupClassGroupIds: a,
      } = t,
      c = [],
      l = e.trim().split(ro);
    let d = "";
    for (let f = l.length - 1; f >= 0; f -= 1) {
      const h = l[f],
        {
          isExternal: u,
          modifiers: g,
          hasImportantModifier: x,
          baseClassName: y,
          maybePostfixModifierPosition: v,
        } = s(h);
      if (u) {
        d = h + (d.length > 0 ? " " + d : d);
        continue;
      }
      let N = !!v,
        S;
      if (N) {
        const L = y.substring(0, v);
        S = r(L);
        const C = S && a[S] ? r(y) : void 0;
        C && C !== S && ((S = C), (N = !1));
      } else S = r(y);
      if (!S) {
        if (!N) {
          d = h + (d.length > 0 ? " " + d : d);
          continue;
        }
        if (((S = r(y)), !S)) {
          d = h + (d.length > 0 ? " " + d : d);
          continue;
        }
        N = !1;
      }
      const k = g.length === 0 ? "" : g.length === 1 ? g[0] : o(g).join(":"),
        O = x ? k + Vt : k,
        I = O + S;
      if (c.indexOf(I) > -1) continue;
      c.push(I);
      const $ = i(S, N);
      for (let L = 0; L < $.length; ++L) {
        const C = $[L];
        c.push(O + C);
      }
      d = h + (d.length > 0 ? " " + d : d);
    }
    return d;
  },
  oo = (...e) => {
    let t = 0,
      s,
      r,
      i = "";
    for (; t < e.length;)
      (s = e[t++]) && (r = _s(s)) && (i && (i += " "), (i += r));
    return i;
  },
  _s = (e) => {
    if (typeof e == "string") return e;
    let t,
      s = "";
    for (let r = 0; r < e.length; r++)
      e[r] && (t = _s(e[r])) && (s && (s += " "), (s += t));
    return s;
  },
  ao = (e, ...t) => {
    let s, r, i, o;
    const a = (l) => {
        const d = t.reduce((f, h) => h(f), e());
        return (
          (s = to(d)),
          (r = s.cache.get),
          (i = s.cache.set),
          (o = c),
          c(l)
        );
      },
      c = (l) => {
        const d = r(l);
        if (d) return d;
        const f = io(l, s);
        return (i(l, f), f);
      };
    return ((o = a), (...l) => o(oo(...l)));
  },
  no = [],
  ae = (e) => {
    const t = (s) => s[e] || no;
    return ((t.isThemeGetter = !0), (t.themeKey = e), t);
  },
  Us = /^\[(?:(\w[\w-]*):)?(.+)\]$/i,
  Hs = /^\((?:(\w[\w-]*):)?(.+)\)$/i,
  lo = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/,
  co = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/,
  ho =
    /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/,
  fo = /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix|color|light-dark)\(.+\)$/,
  uo = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/,
  po =
    /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/,
  Ue = (e) => lo.test(e),
  W = (e) => !!e && !Number.isNaN(Number(e)),
  ze = (e) => !!e && Number.isInteger(Number(e)),
  _t = (e) => e.endsWith("%") && W(e.slice(0, -1)),
  We = (e) => co.test(e),
  Ks = () => !0,
  mo = (e) => ho.test(e) && !fo.test(e),
  Ut = () => !1,
  go = (e) => uo.test(e),
  bo = (e) => po.test(e),
  xo = (e) => !T(e) && !E(e),
  yo = (e) =>
    e.startsWith("@container") &&
    ((e[10] === "/" && e[11] !== void 0) ||
      (e[11] === "s" && e[16] !== void 0 && e.startsWith("-size/", 10)) ||
      (e[11] === "n" && e[18] !== void 0 && e.startsWith("-normal/", 10))),
  vo = (e) => He(e, er, Ut),
  T = (e) => Us.test(e),
  Ze = (e) => He(e, tr, mo),
  Xs = (e) => He(e, Eo, W),
  wo = (e) => He(e, rr, Ks),
  ko = (e) => He(e, sr, Ut),
  Ys = (e) => He(e, Qs, Ut),
  jo = (e) => He(e, Js, bo),
  St = (e) => He(e, ir, go),
  E = (e) => Hs.test(e),
  yt = (e) => Qe(e, tr),
  Mo = (e) => Qe(e, sr),
  Zs = (e) => Qe(e, Qs),
  So = (e) => Qe(e, er),
  Co = (e) => Qe(e, Js),
  Ct = (e) => Qe(e, ir, !0),
  To = (e) => Qe(e, rr, !0),
  He = (e, t, s) => {
    const r = Us.exec(e);
    return r ? (r[1] ? t(r[1]) : s(r[2])) : !1;
  },
  Qe = (e, t, s = !1) => {
    const r = Hs.exec(e);
    return r ? (r[1] ? t(r[1]) : s) : !1;
  },
  Qs = (e) => e === "position" || e === "percentage",
  Js = (e) => e === "image" || e === "url",
  er = (e) => e === "length" || e === "size" || e === "bg-size",
  tr = (e) => e === "length",
  Eo = (e) => e === "number",
  sr = (e) => e === "family-name",
  rr = (e) => e === "number" || e === "weight",
  ir = (e) => e === "shadow",
  Ro = () => {
    const e = ae("color"),
      t = ae("font"),
      s = ae("text"),
      r = ae("font-weight"),
      i = ae("tracking"),
      o = ae("leading"),
      a = ae("breakpoint"),
      c = ae("container"),
      l = ae("spacing"),
      d = ae("radius"),
      f = ae("shadow"),
      h = ae("inset-shadow"),
      u = ae("text-shadow"),
      g = ae("drop-shadow"),
      x = ae("blur"),
      y = ae("perspective"),
      v = ae("aspect"),
      N = ae("ease"),
      S = ae("animate"),
      k = () => [
        "auto",
        "avoid",
        "all",
        "avoid-page",
        "page",
        "left",
        "right",
        "column",
      ],
      O = () => [
        "center",
        "top",
        "bottom",
        "left",
        "right",
        "top-left",
        "left-top",
        "top-right",
        "right-top",
        "bottom-right",
        "right-bottom",
        "bottom-left",
        "left-bottom",
      ],
      I = () => [...O(), E, T],
      $ = () => ["auto", "hidden", "clip", "visible", "scroll"],
      L = () => ["auto", "contain", "none"],
      C = () => [E, T, l],
      B = () => [Ue, "full", "auto", ...C()],
      Z = () => [ze, "none", "subgrid", E, T],
      F = () => ["auto", { span: ["full", ze, E, T] }, ze, E, T],
      _ = () => [ze, "auto", E, T],
      he = () => ["auto", "min", "max", "fr", E, T],
      ye = () => [
        "start",
        "end",
        "center",
        "between",
        "around",
        "evenly",
        "stretch",
        "baseline",
        "center-safe",
        "end-safe",
      ],
      we = () => [
        "start",
        "end",
        "center",
        "stretch",
        "center-safe",
        "end-safe",
      ],
      le = () => ["auto", ...C()],
      Ee = () => [
        Ue,
        "auto",
        "full",
        "dvw",
        "dvh",
        "lvw",
        "lvh",
        "svw",
        "svh",
        "min",
        "max",
        "fit",
        ...C(),
      ],
      mt = () => [
        c,
        Ue,
        "screen",
        "full",
        "dvw",
        "lvw",
        "svw",
        "min",
        "max",
        "fit",
        ...C(),
      ],
      tt = () => [
        Ue,
        "screen",
        "full",
        "lh",
        "dvh",
        "lvh",
        "svh",
        "min",
        "max",
        "fit",
        ...C(),
      ],
      j = () => [e, E, T],
      Pe = () => [...O(), Zs, Ys, { position: [E, T] }],
      gt = () => ["no-repeat", { repeat: ["", "x", "y", "space", "round"] }],
      st = () => ["auto", "cover", "contain", So, vo, { size: [E, T] }],
      fe = () => [_t, yt, Ze],
      ue = () => ["", "none", "full", d, E, T],
      ie = () => ["", W, yt, Ze],
      ve = () => ["solid", "dashed", "dotted", "double"],
      be = () => [
        "normal",
        "multiply",
        "screen",
        "overlay",
        "darken",
        "lighten",
        "color-dodge",
        "color-burn",
        "hard-light",
        "soft-light",
        "difference",
        "exclusion",
        "hue",
        "saturation",
        "color",
        "luminosity",
      ],
      Q = () => [W, _t, Zs, Ys],
      Ne = () => ["", "none", x, E, T],
      J = () => ["none", W, E, T],
      Be = () => ["none", W, E, T],
      Ie = () => [W, E, T],
      je = () => [Ue, "full", ...C()];
    return {
      cacheSize: 500,
      theme: {
        animate: ["spin", "ping", "pulse", "bounce"],
        aspect: ["video"],
        blur: [We],
        breakpoint: [We],
        color: [Ks],
        container: [We],
        "drop-shadow": [We],
        ease: ["in", "out", "in-out"],
        font: [xo],
        "font-weight": [
          "thin",
          "extralight",
          "light",
          "normal",
          "medium",
          "semibold",
          "bold",
          "extrabold",
          "black",
        ],
        "inset-shadow": [We],
        leading: ["none", "tight", "snug", "normal", "relaxed", "loose"],
        perspective: [
          "dramatic",
          "near",
          "normal",
          "midrange",
          "distant",
          "none",
        ],
        radius: [We],
        shadow: [We],
        spacing: ["px", W],
        text: [We],
        "text-shadow": [We],
        tracking: ["tighter", "tight", "normal", "wide", "wider", "widest"],
      },
      classGroups: {
        aspect: [{ aspect: ["auto", "square", Ue, T, E, v] }],
        container: ["container"],
        "container-type": [{ "@container": ["", "normal", "size", E, T] }],
        "container-named": [yo],
        columns: [{ columns: [W, "auto", T, E, c] }],
        "break-after": [{ "break-after": k() }],
        "break-before": [{ "break-before": k() }],
        "break-inside": [
          { "break-inside": ["auto", "avoid", "avoid-page", "avoid-column"] },
        ],
        "box-decoration": [{ "box-decoration": ["slice", "clone"] }],
        box: [{ box: ["border", "content"] }],
        display: [
          "block",
          "inline-block",
          "inline",
          "flex",
          "inline-flex",
          "table",
          "inline-table",
          "table-caption",
          "table-cell",
          "table-column",
          "table-column-group",
          "table-footer-group",
          "table-header-group",
          "table-row-group",
          "table-row",
          "flow-root",
          "grid",
          "inline-grid",
          "contents",
          "list-item",
          "hidden",
        ],
        sr: ["sr-only", "not-sr-only"],
        float: [{ float: ["right", "left", "none", "start", "end"] }],
        clear: [{ clear: ["left", "right", "both", "none", "start", "end"] }],
        isolation: ["isolate", "isolation-auto"],
        "object-fit": [
          { object: ["contain", "cover", "fill", "none", "scale-down"] },
        ],
        "object-position": [{ object: I() }],
        overflow: [{ overflow: $() }],
        "overflow-x": [{ "overflow-x": $() }],
        "overflow-y": [{ "overflow-y": $() }],
        overscroll: [{ overscroll: L() }],
        "overscroll-x": [{ "overscroll-x": L() }],
        "overscroll-y": [{ "overscroll-y": L() }],
        position: ["static", "fixed", "absolute", "relative", "sticky"],
        inset: [{ inset: B() }],
        "inset-x": [{ "inset-x": B() }],
        "inset-y": [{ "inset-y": B() }],
        start: [{ "inset-s": B(), start: B() }],
        end: [{ "inset-e": B(), end: B() }],
        "inset-bs": [{ "inset-bs": B() }],
        "inset-be": [{ "inset-be": B() }],
        top: [{ top: B() }],
        right: [{ right: B() }],
        bottom: [{ bottom: B() }],
        left: [{ left: B() }],
        visibility: ["visible", "invisible", "collapse"],
        z: [{ z: [ze, "auto", E, T] }],
        basis: [{ basis: [Ue, "full", "auto", c, ...C()] }],
        "flex-direction": [
          { flex: ["row", "row-reverse", "col", "col-reverse"] },
        ],
        "flex-wrap": [{ flex: ["nowrap", "wrap", "wrap-reverse"] }],
        flex: [{ flex: [W, Ue, "auto", "initial", "none", T] }],
        grow: [{ grow: ["", W, E, T] }],
        shrink: [{ shrink: ["", W, E, T] }],
        order: [{ order: [ze, "first", "last", "none", E, T] }],
        "grid-cols": [{ "grid-cols": Z() }],
        "col-start-end": [{ col: F() }],
        "col-start": [{ "col-start": _() }],
        "col-end": [{ "col-end": _() }],
        "grid-rows": [{ "grid-rows": Z() }],
        "row-start-end": [{ row: F() }],
        "row-start": [{ "row-start": _() }],
        "row-end": [{ "row-end": _() }],
        "grid-flow": [
          { "grid-flow": ["row", "col", "dense", "row-dense", "col-dense"] },
        ],
        "auto-cols": [{ "auto-cols": he() }],
        "auto-rows": [{ "auto-rows": he() }],
        gap: [{ gap: C() }],
        "gap-x": [{ "gap-x": C() }],
        "gap-y": [{ "gap-y": C() }],
        "justify-content": [{ justify: [...ye(), "normal"] }],
        "justify-items": [{ "justify-items": [...we(), "normal"] }],
        "justify-self": [{ "justify-self": ["auto", ...we()] }],
        "align-content": [{ content: ["normal", ...ye()] }],
        "align-items": [{ items: [...we(), { baseline: ["", "last"] }] }],
        "align-self": [{ self: ["auto", ...we(), { baseline: ["", "last"] }] }],
        "place-content": [{ "place-content": ye() }],
        "place-items": [{ "place-items": [...we(), "baseline"] }],
        "place-self": [{ "place-self": ["auto", ...we()] }],
        p: [{ p: C() }],
        px: [{ px: C() }],
        py: [{ py: C() }],
        ps: [{ ps: C() }],
        pe: [{ pe: C() }],
        pbs: [{ pbs: C() }],
        pbe: [{ pbe: C() }],
        pt: [{ pt: C() }],
        pr: [{ pr: C() }],
        pb: [{ pb: C() }],
        pl: [{ pl: C() }],
        m: [{ m: le() }],
        mx: [{ mx: le() }],
        my: [{ my: le() }],
        ms: [{ ms: le() }],
        me: [{ me: le() }],
        mbs: [{ mbs: le() }],
        mbe: [{ mbe: le() }],
        mt: [{ mt: le() }],
        mr: [{ mr: le() }],
        mb: [{ mb: le() }],
        ml: [{ ml: le() }],
        "space-x": [{ "space-x": C() }],
        "space-x-reverse": ["space-x-reverse"],
        "space-y": [{ "space-y": C() }],
        "space-y-reverse": ["space-y-reverse"],
        size: [{ size: Ee() }],
        "inline-size": [{ inline: ["auto", ...mt()] }],
        "min-inline-size": [{ "min-inline": ["auto", ...mt()] }],
        "max-inline-size": [{ "max-inline": ["none", ...mt()] }],
        "block-size": [{ block: ["auto", ...tt()] }],
        "min-block-size": [{ "min-block": ["auto", ...tt()] }],
        "max-block-size": [{ "max-block": ["none", ...tt()] }],
        w: [{ w: [c, "screen", ...Ee()] }],
        "min-w": [{ "min-w": [c, "screen", "none", ...Ee()] }],
        "max-w": [
          { "max-w": [c, "screen", "none", "prose", { screen: [a] }, ...Ee()] },
        ],
        h: [{ h: ["screen", "lh", ...Ee()] }],
        "min-h": [{ "min-h": ["screen", "lh", "none", ...Ee()] }],
        "max-h": [{ "max-h": ["screen", "lh", "none", ...Ee()] }],
        "font-size": [{ text: ["base", s, yt, Ze] }],
        "font-smoothing": ["antialiased", "subpixel-antialiased"],
        "font-style": ["italic", "not-italic"],
        "font-weight": [{ font: [r, To, wo] }],
        "font-stretch": [
          {
            "font-stretch": [
              "ultra-condensed",
              "extra-condensed",
              "condensed",
              "semi-condensed",
              "normal",
              "semi-expanded",
              "expanded",
              "extra-expanded",
              "ultra-expanded",
              _t,
              T,
            ],
          },
        ],
        "font-family": [{ font: [Mo, ko, t] }],
        "font-features": [{ "font-features": [T] }],
        "fvn-normal": ["normal-nums"],
        "fvn-ordinal": ["ordinal"],
        "fvn-slashed-zero": ["slashed-zero"],
        "fvn-figure": ["lining-nums", "oldstyle-nums"],
        "fvn-spacing": ["proportional-nums", "tabular-nums"],
        "fvn-fraction": ["diagonal-fractions", "stacked-fractions"],
        tracking: [{ tracking: [i, E, T] }],
        "line-clamp": [{ "line-clamp": [W, "none", E, Xs] }],
        leading: [{ leading: ["none", o, ...C()] }],
        "list-image": [{ "list-image": ["none", E, T] }],
        "list-style-position": [{ list: ["inside", "outside"] }],
        "list-style-type": [{ list: ["disc", "decimal", "none", E, T] }],
        "text-alignment": [
          { text: ["left", "center", "right", "justify", "start", "end"] },
        ],
        "placeholder-color": [{ placeholder: j() }],
        "text-color": [{ text: j() }],
        "text-decoration": [
          "underline",
          "overline",
          "line-through",
          "no-underline",
        ],
        "text-decoration-style": [{ decoration: [...ve(), "wavy"] }],
        "text-decoration-thickness": [
          { decoration: [W, "from-font", "auto", E, Ze] },
        ],
        "text-decoration-color": [{ decoration: j() }],
        "underline-offset": [{ "underline-offset": [W, "auto", E, T] }],
        "text-transform": [
          "uppercase",
          "lowercase",
          "capitalize",
          "normal-case",
        ],
        "text-overflow": ["truncate", "text-ellipsis", "text-clip"],
        "text-wrap": [{ text: ["wrap", "nowrap", "balance", "pretty"] }],
        indent: [{ indent: C() }],
        "tab-size": [{ tab: [ze, E, T] }],
        "vertical-align": [
          {
            align: [
              "baseline",
              "top",
              "middle",
              "bottom",
              "text-top",
              "text-bottom",
              "sub",
              "super",
              E,
              T,
            ],
          },
        ],
        whitespace: [
          {
            whitespace: [
              "normal",
              "nowrap",
              "pre",
              "pre-line",
              "pre-wrap",
              "break-spaces",
            ],
          },
        ],
        break: [{ break: ["normal", "words", "all", "keep"] }],
        wrap: [{ wrap: ["break-word", "anywhere", "normal"] }],
        hyphens: [{ hyphens: ["none", "manual", "auto"] }],
        content: [{ content: ["none", E, T] }],
        "bg-attachment": [{ bg: ["fixed", "local", "scroll"] }],
        "bg-clip": [{ "bg-clip": ["border", "padding", "content", "text"] }],
        "bg-origin": [{ "bg-origin": ["border", "padding", "content"] }],
        "bg-position": [{ bg: Pe() }],
        "bg-repeat": [{ bg: gt() }],
        "bg-size": [{ bg: st() }],
        "bg-image": [
          {
            bg: [
              "none",
              {
                linear: [
                  { to: ["t", "tr", "r", "br", "b", "bl", "l", "tl"] },
                  ze,
                  E,
                  T,
                ],
                radial: ["", E, T],
                conic: ["", ze, E, T],
              },
              Co,
              jo,
            ],
          },
        ],
        "bg-color": [{ bg: j() }],
        "gradient-from-pos": [{ from: fe() }],
        "gradient-via-pos": [{ via: fe() }],
        "gradient-to-pos": [{ to: fe() }],
        "gradient-from": [{ from: j() }],
        "gradient-via": [{ via: j() }],
        "gradient-to": [{ to: j() }],
        rounded: [{ rounded: ue() }],
        "rounded-s": [{ "rounded-s": ue() }],
        "rounded-e": [{ "rounded-e": ue() }],
        "rounded-t": [{ "rounded-t": ue() }],
        "rounded-r": [{ "rounded-r": ue() }],
        "rounded-b": [{ "rounded-b": ue() }],
        "rounded-l": [{ "rounded-l": ue() }],
        "rounded-ss": [{ "rounded-ss": ue() }],
        "rounded-se": [{ "rounded-se": ue() }],
        "rounded-ee": [{ "rounded-ee": ue() }],
        "rounded-es": [{ "rounded-es": ue() }],
        "rounded-tl": [{ "rounded-tl": ue() }],
        "rounded-tr": [{ "rounded-tr": ue() }],
        "rounded-br": [{ "rounded-br": ue() }],
        "rounded-bl": [{ "rounded-bl": ue() }],
        "border-w": [{ border: ie() }],
        "border-w-x": [{ "border-x": ie() }],
        "border-w-y": [{ "border-y": ie() }],
        "border-w-s": [{ "border-s": ie() }],
        "border-w-e": [{ "border-e": ie() }],
        "border-w-bs": [{ "border-bs": ie() }],
        "border-w-be": [{ "border-be": ie() }],
        "border-w-t": [{ "border-t": ie() }],
        "border-w-r": [{ "border-r": ie() }],
        "border-w-b": [{ "border-b": ie() }],
        "border-w-l": [{ "border-l": ie() }],
        "divide-x": [{ "divide-x": ie() }],
        "divide-x-reverse": ["divide-x-reverse"],
        "divide-y": [{ "divide-y": ie() }],
        "divide-y-reverse": ["divide-y-reverse"],
        "border-style": [{ border: [...ve(), "hidden", "none"] }],
        "divide-style": [{ divide: [...ve(), "hidden", "none"] }],
        "border-color": [{ border: j() }],
        "border-color-x": [{ "border-x": j() }],
        "border-color-y": [{ "border-y": j() }],
        "border-color-s": [{ "border-s": j() }],
        "border-color-e": [{ "border-e": j() }],
        "border-color-bs": [{ "border-bs": j() }],
        "border-color-be": [{ "border-be": j() }],
        "border-color-t": [{ "border-t": j() }],
        "border-color-r": [{ "border-r": j() }],
        "border-color-b": [{ "border-b": j() }],
        "border-color-l": [{ "border-l": j() }],
        "divide-color": [{ divide: j() }],
        "outline-style": [{ outline: [...ve(), "none", "hidden"] }],
        "outline-offset": [{ "outline-offset": [W, E, T] }],
        "outline-w": [{ outline: ["", W, yt, Ze] }],
        "outline-color": [{ outline: j() }],
        shadow: [{ shadow: ["", "inner", "none", f, Ct, St] }],
        "shadow-color": [{ shadow: j() }],
        "inset-shadow": [{ "inset-shadow": ["none", h, Ct, St] }],
        "inset-shadow-color": [{ "inset-shadow": j() }],
        "ring-w": [{ ring: ie() }],
        "ring-w-inset": ["ring-inset"],
        "ring-color": [{ ring: j() }],
        "ring-offset-w": [{ "ring-offset": [W, Ze] }],
        "ring-offset-color": [{ "ring-offset": j() }],
        "inset-ring-w": [{ "inset-ring": ie() }],
        "inset-ring-color": [{ "inset-ring": j() }],
        "text-shadow": [{ "text-shadow": ["none", u, Ct, St] }],
        "text-shadow-color": [{ "text-shadow": j() }],
        opacity: [{ opacity: [W, E, T] }],
        "mix-blend": [
          { "mix-blend": [...be(), "plus-darker", "plus-lighter"] },
        ],
        "bg-blend": [{ "bg-blend": be() }],
        "mask-clip": [
          {
            "mask-clip": [
              "border",
              "padding",
              "content",
              "fill",
              "stroke",
              "view",
            ],
          },
          "mask-no-clip",
        ],
        "mask-composite": [
          { mask: ["add", "subtract", "intersect", "exclude"] },
        ],
        "mask-image-linear-pos": [{ "mask-linear": [W] }],
        "mask-image-linear-from-pos": [{ "mask-linear-from": Q() }],
        "mask-image-linear-to-pos": [{ "mask-linear-to": Q() }],
        "mask-image-linear-from-color": [{ "mask-linear-from": j() }],
        "mask-image-linear-to-color": [{ "mask-linear-to": j() }],
        "mask-image-t-from-pos": [{ "mask-t-from": Q() }],
        "mask-image-t-to-pos": [{ "mask-t-to": Q() }],
        "mask-image-t-from-color": [{ "mask-t-from": j() }],
        "mask-image-t-to-color": [{ "mask-t-to": j() }],
        "mask-image-r-from-pos": [{ "mask-r-from": Q() }],
        "mask-image-r-to-pos": [{ "mask-r-to": Q() }],
        "mask-image-r-from-color": [{ "mask-r-from": j() }],
        "mask-image-r-to-color": [{ "mask-r-to": j() }],
        "mask-image-b-from-pos": [{ "mask-b-from": Q() }],
        "mask-image-b-to-pos": [{ "mask-b-to": Q() }],
        "mask-image-b-from-color": [{ "mask-b-from": j() }],
        "mask-image-b-to-color": [{ "mask-b-to": j() }],
        "mask-image-l-from-pos": [{ "mask-l-from": Q() }],
        "mask-image-l-to-pos": [{ "mask-l-to": Q() }],
        "mask-image-l-from-color": [{ "mask-l-from": j() }],
        "mask-image-l-to-color": [{ "mask-l-to": j() }],
        "mask-image-x-from-pos": [{ "mask-x-from": Q() }],
        "mask-image-x-to-pos": [{ "mask-x-to": Q() }],
        "mask-image-x-from-color": [{ "mask-x-from": j() }],
        "mask-image-x-to-color": [{ "mask-x-to": j() }],
        "mask-image-y-from-pos": [{ "mask-y-from": Q() }],
        "mask-image-y-to-pos": [{ "mask-y-to": Q() }],
        "mask-image-y-from-color": [{ "mask-y-from": j() }],
        "mask-image-y-to-color": [{ "mask-y-to": j() }],
        "mask-image-radial": [{ "mask-radial": [E, T] }],
        "mask-image-radial-from-pos": [{ "mask-radial-from": Q() }],
        "mask-image-radial-to-pos": [{ "mask-radial-to": Q() }],
        "mask-image-radial-from-color": [{ "mask-radial-from": j() }],
        "mask-image-radial-to-color": [{ "mask-radial-to": j() }],
        "mask-image-radial-shape": [{ "mask-radial": ["circle", "ellipse"] }],
        "mask-image-radial-size": [
          {
            "mask-radial": [
              { closest: ["side", "corner"], farthest: ["side", "corner"] },
            ],
          },
        ],
        "mask-image-radial-pos": [{ "mask-radial-at": O() }],
        "mask-image-conic-pos": [{ "mask-conic": [W] }],
        "mask-image-conic-from-pos": [{ "mask-conic-from": Q() }],
        "mask-image-conic-to-pos": [{ "mask-conic-to": Q() }],
        "mask-image-conic-from-color": [{ "mask-conic-from": j() }],
        "mask-image-conic-to-color": [{ "mask-conic-to": j() }],
        "mask-mode": [{ mask: ["alpha", "luminance", "match"] }],
        "mask-origin": [
          {
            "mask-origin": [
              "border",
              "padding",
              "content",
              "fill",
              "stroke",
              "view",
            ],
          },
        ],
        "mask-position": [{ mask: Pe() }],
        "mask-repeat": [{ mask: gt() }],
        "mask-size": [{ mask: st() }],
        "mask-type": [{ "mask-type": ["alpha", "luminance"] }],
        "mask-image": [{ mask: ["none", E, T] }],
        filter: [{ filter: ["", "none", E, T] }],
        blur: [{ blur: Ne() }],
        brightness: [{ brightness: [W, E, T] }],
        contrast: [{ contrast: [W, E, T] }],
        "drop-shadow": [{ "drop-shadow": ["", "none", g, Ct, St] }],
        "drop-shadow-color": [{ "drop-shadow": j() }],
        grayscale: [{ grayscale: ["", W, E, T] }],
        "hue-rotate": [{ "hue-rotate": [W, E, T] }],
        invert: [{ invert: ["", W, E, T] }],
        saturate: [{ saturate: [W, E, T] }],
        sepia: [{ sepia: ["", W, E, T] }],
        "backdrop-filter": [{ "backdrop-filter": ["", "none", E, T] }],
        "backdrop-blur": [{ "backdrop-blur": Ne() }],
        "backdrop-brightness": [{ "backdrop-brightness": [W, E, T] }],
        "backdrop-contrast": [{ "backdrop-contrast": [W, E, T] }],
        "backdrop-grayscale": [{ "backdrop-grayscale": ["", W, E, T] }],
        "backdrop-hue-rotate": [{ "backdrop-hue-rotate": [W, E, T] }],
        "backdrop-invert": [{ "backdrop-invert": ["", W, E, T] }],
        "backdrop-opacity": [{ "backdrop-opacity": [W, E, T] }],
        "backdrop-saturate": [{ "backdrop-saturate": [W, E, T] }],
        "backdrop-sepia": [{ "backdrop-sepia": ["", W, E, T] }],
        "border-collapse": [{ border: ["collapse", "separate"] }],
        "border-spacing": [{ "border-spacing": C() }],
        "border-spacing-x": [{ "border-spacing-x": C() }],
        "border-spacing-y": [{ "border-spacing-y": C() }],
        "table-layout": [{ table: ["auto", "fixed"] }],
        caption: [{ caption: ["top", "bottom"] }],
        transition: [
          {
            transition: [
              "",
              "all",
              "colors",
              "opacity",
              "shadow",
              "transform",
              "none",
              E,
              T,
            ],
          },
        ],
        "transition-behavior": [{ transition: ["normal", "discrete"] }],
        duration: [{ duration: [W, "initial", E, T] }],
        ease: [{ ease: ["linear", "initial", N, E, T] }],
        delay: [{ delay: [W, E, T] }],
        animate: [{ animate: ["none", S, E, T] }],
        backface: [{ backface: ["hidden", "visible"] }],
        perspective: [{ perspective: [y, E, T] }],
        "perspective-origin": [{ "perspective-origin": I() }],
        rotate: [{ rotate: J() }],
        "rotate-x": [{ "rotate-x": J() }],
        "rotate-y": [{ "rotate-y": J() }],
        "rotate-z": [{ "rotate-z": J() }],
        scale: [{ scale: Be() }],
        "scale-x": [{ "scale-x": Be() }],
        "scale-y": [{ "scale-y": Be() }],
        "scale-z": [{ "scale-z": Be() }],
        "scale-3d": ["scale-3d"],
        skew: [{ skew: Ie() }],
        "skew-x": [{ "skew-x": Ie() }],
        "skew-y": [{ "skew-y": Ie() }],
        transform: [{ transform: [E, T, "", "none", "gpu", "cpu"] }],
        "transform-origin": [{ origin: I() }],
        "transform-style": [{ transform: ["3d", "flat"] }],
        translate: [{ translate: je() }],
        "translate-x": [{ "translate-x": je() }],
        "translate-y": [{ "translate-y": je() }],
        "translate-z": [{ "translate-z": je() }],
        "translate-none": ["translate-none"],
        zoom: [{ zoom: [ze, E, T] }],
        accent: [{ accent: j() }],
        appearance: [{ appearance: ["none", "auto"] }],
        "caret-color": [{ caret: j() }],
        "color-scheme": [
          {
            scheme: [
              "normal",
              "dark",
              "light",
              "light-dark",
              "only-dark",
              "only-light",
            ],
          },
        ],
        cursor: [
          {
            cursor: [
              "auto",
              "default",
              "pointer",
              "wait",
              "text",
              "move",
              "help",
              "not-allowed",
              "none",
              "context-menu",
              "progress",
              "cell",
              "crosshair",
              "vertical-text",
              "alias",
              "copy",
              "no-drop",
              "grab",
              "grabbing",
              "all-scroll",
              "col-resize",
              "row-resize",
              "n-resize",
              "e-resize",
              "s-resize",
              "w-resize",
              "ne-resize",
              "nw-resize",
              "se-resize",
              "sw-resize",
              "ew-resize",
              "ns-resize",
              "nesw-resize",
              "nwse-resize",
              "zoom-in",
              "zoom-out",
              E,
              T,
            ],
          },
        ],
        "field-sizing": [{ "field-sizing": ["fixed", "content"] }],
        "pointer-events": [{ "pointer-events": ["auto", "none"] }],
        resize: [{ resize: ["none", "", "y", "x"] }],
        "scroll-behavior": [{ scroll: ["auto", "smooth"] }],
        "scrollbar-thumb-color": [{ "scrollbar-thumb": j() }],
        "scrollbar-track-color": [{ "scrollbar-track": j() }],
        "scrollbar-gutter": [
          { "scrollbar-gutter": ["auto", "stable", "both"] },
        ],
        "scrollbar-w": [{ scrollbar: ["auto", "thin", "none"] }],
        "scroll-m": [{ "scroll-m": C() }],
        "scroll-mx": [{ "scroll-mx": C() }],
        "scroll-my": [{ "scroll-my": C() }],
        "scroll-ms": [{ "scroll-ms": C() }],
        "scroll-me": [{ "scroll-me": C() }],
        "scroll-mbs": [{ "scroll-mbs": C() }],
        "scroll-mbe": [{ "scroll-mbe": C() }],
        "scroll-mt": [{ "scroll-mt": C() }],
        "scroll-mr": [{ "scroll-mr": C() }],
        "scroll-mb": [{ "scroll-mb": C() }],
        "scroll-ml": [{ "scroll-ml": C() }],
        "scroll-p": [{ "scroll-p": C() }],
        "scroll-px": [{ "scroll-px": C() }],
        "scroll-py": [{ "scroll-py": C() }],
        "scroll-ps": [{ "scroll-ps": C() }],
        "scroll-pe": [{ "scroll-pe": C() }],
        "scroll-pbs": [{ "scroll-pbs": C() }],
        "scroll-pbe": [{ "scroll-pbe": C() }],
        "scroll-pt": [{ "scroll-pt": C() }],
        "scroll-pr": [{ "scroll-pr": C() }],
        "scroll-pb": [{ "scroll-pb": C() }],
        "scroll-pl": [{ "scroll-pl": C() }],
        "snap-align": [{ snap: ["start", "end", "center", "align-none"] }],
        "snap-stop": [{ snap: ["normal", "always"] }],
        "snap-type": [{ snap: ["none", "x", "y", "both"] }],
        "snap-strictness": [{ snap: ["mandatory", "proximity"] }],
        touch: [{ touch: ["auto", "none", "manipulation"] }],
        "touch-x": [{ "touch-pan": ["x", "left", "right"] }],
        "touch-y": [{ "touch-pan": ["y", "up", "down"] }],
        "touch-pz": ["touch-pinch-zoom"],
        select: [{ select: ["none", "text", "all", "auto"] }],
        "will-change": [
          { "will-change": ["auto", "scroll", "contents", "transform", E, T] },
        ],
        fill: [{ fill: ["none", ...j()] }],
        "stroke-w": [{ stroke: [W, yt, Ze, Xs] }],
        stroke: [{ stroke: ["none", ...j()] }],
        "forced-color-adjust": [{ "forced-color-adjust": ["auto", "none"] }],
      },
      conflictingClassGroups: {
        "container-named": ["container-type"],
        overflow: ["overflow-x", "overflow-y"],
        overscroll: ["overscroll-x", "overscroll-y"],
        inset: [
          "inset-x",
          "inset-y",
          "inset-bs",
          "inset-be",
          "start",
          "end",
          "top",
          "right",
          "bottom",
          "left",
        ],
        "inset-x": ["start", "end", "right", "left"],
        "inset-y": ["inset-bs", "inset-be", "top", "bottom"],
        flex: ["basis", "grow", "shrink"],
        gap: ["gap-x", "gap-y"],
        p: ["px", "py", "ps", "pe", "pbs", "pbe", "pt", "pr", "pb", "pl"],
        px: ["ps", "pe", "pr", "pl"],
        py: ["pbs", "pbe", "pt", "pb"],
        m: ["mx", "my", "ms", "me", "mbs", "mbe", "mt", "mr", "mb", "ml"],
        mx: ["ms", "me", "mr", "ml"],
        my: ["mbs", "mbe", "mt", "mb"],
        size: ["w", "h"],
        "font-size": ["leading"],
        "fvn-normal": [
          "fvn-ordinal",
          "fvn-slashed-zero",
          "fvn-figure",
          "fvn-spacing",
          "fvn-fraction",
        ],
        "fvn-ordinal": ["fvn-normal"],
        "fvn-slashed-zero": ["fvn-normal"],
        "fvn-figure": ["fvn-normal"],
        "fvn-spacing": ["fvn-normal"],
        "fvn-fraction": ["fvn-normal"],
        "line-clamp": ["display", "overflow"],
        rounded: [
          "rounded-s",
          "rounded-e",
          "rounded-t",
          "rounded-r",
          "rounded-b",
          "rounded-l",
          "rounded-ss",
          "rounded-se",
          "rounded-ee",
          "rounded-es",
          "rounded-tl",
          "rounded-tr",
          "rounded-br",
          "rounded-bl",
        ],
        "rounded-s": ["rounded-ss", "rounded-es"],
        "rounded-e": ["rounded-se", "rounded-ee"],
        "rounded-t": ["rounded-tl", "rounded-tr"],
        "rounded-r": ["rounded-tr", "rounded-br"],
        "rounded-b": ["rounded-br", "rounded-bl"],
        "rounded-l": ["rounded-tl", "rounded-bl"],
        "border-spacing": ["border-spacing-x", "border-spacing-y"],
        "border-w": [
          "border-w-x",
          "border-w-y",
          "border-w-s",
          "border-w-e",
          "border-w-bs",
          "border-w-be",
          "border-w-t",
          "border-w-r",
          "border-w-b",
          "border-w-l",
        ],
        "border-w-x": ["border-w-s", "border-w-e", "border-w-r", "border-w-l"],
        "border-w-y": [
          "border-w-bs",
          "border-w-be",
          "border-w-t",
          "border-w-b",
        ],
        "border-color": [
          "border-color-x",
          "border-color-y",
          "border-color-s",
          "border-color-e",
          "border-color-bs",
          "border-color-be",
          "border-color-t",
          "border-color-r",
          "border-color-b",
          "border-color-l",
        ],
        "border-color-x": [
          "border-color-s",
          "border-color-e",
          "border-color-r",
          "border-color-l",
        ],
        "border-color-y": [
          "border-color-bs",
          "border-color-be",
          "border-color-t",
          "border-color-b",
        ],
        translate: ["translate-x", "translate-y", "translate-none"],
        "translate-none": [
          "translate",
          "translate-x",
          "translate-y",
          "translate-z",
        ],
        "scroll-m": [
          "scroll-mx",
          "scroll-my",
          "scroll-ms",
          "scroll-me",
          "scroll-mbs",
          "scroll-mbe",
          "scroll-mt",
          "scroll-mr",
          "scroll-mb",
          "scroll-ml",
        ],
        "scroll-mx": ["scroll-ms", "scroll-me", "scroll-mr", "scroll-ml"],
        "scroll-my": ["scroll-mbs", "scroll-mbe", "scroll-mt", "scroll-mb"],
        "scroll-p": [
          "scroll-px",
          "scroll-py",
          "scroll-ps",
          "scroll-pe",
          "scroll-pbs",
          "scroll-pbe",
          "scroll-pt",
          "scroll-pr",
          "scroll-pb",
          "scroll-pl",
        ],
        "scroll-px": ["scroll-ps", "scroll-pe", "scroll-pr", "scroll-pl"],
        "scroll-py": ["scroll-pbs", "scroll-pbe", "scroll-pt", "scroll-pb"],
        touch: ["touch-x", "touch-y", "touch-pz"],
        "touch-x": ["touch"],
        "touch-y": ["touch"],
        "touch-pz": ["touch"],
      },
      conflictingClassGroupModifiers: { "font-size": ["leading"] },
      postfixLookupClassGroups: ["container-type"],
      orderSensitiveModifiers: [
        "*",
        "**",
        "after",
        "backdrop",
        "before",
        "details-content",
        "file",
        "first-letter",
        "first-line",
        "marker",
        "placeholder",
        "selection",
      ],
    };
  },
  Po = ao(Ro);
var No = Object.defineProperty,
  Ht = (e, t) => No(e, "name", { value: t, configurable: !0 });
function Kt(e, t) {
  if (typeof e == "function") return e(t);
  e != null && (e.current = t);
}
Ht(Kt, "setRef");
function or(...e) {
  return (t) => {
    let s = !1;
    const r = e.map((i) => {
      const o = Kt(i, t);
      return (!s && typeof o == "function" && (s = !0), o);
    });
    if (s)
      return () => {
        for (let i = 0; i < r.length; i++) {
          const o = r[i];
          typeof o == "function" ? o() : Kt(e[i], null);
        }
      };
  };
}
Ht(or, "composeRefs");
function ot(...e) {
  return U.useCallback(or(...e), e);
}
Ht(ot, "useComposedRefs");
var zo = Object.defineProperty,
  Se = (e, t) => zo(e, "name", { value: t, configurable: !0 });
function Xt(e) {
  const t = U.forwardRef((s, r) => {
    let { children: i, ...o } = s,
      a = null,
      c = !1;
    const l = [];
    ((i = hr(i)),
      U.Children.forEach(i, (u) => {
        if (cr(u)) {
          c = !0;
          const g = u;
          let x = "child" in g.props ? g.props.child : g.props.children;
          for (; Yt(x) && typeof Tt == "function";) x = Tt(x._payload);
          ((a = Oo(g, x)), l.push(a?.props?.children));
        } else l.push(u);
      }),
      a
        ? (a = U.cloneElement(a, void 0, l))
        : !c && U.Children.count(i) === 1 && U.isValidElement(i) && (a = i));
    const d = a ? lr(a) : void 0,
      f = ot(r, d);
    if (!a) {
      if (i || i === 0) throw new Error(c ? Do(e) : Io(e));
      return i;
    }
    const h = nr(o, a.props ?? {});
    return (a.type !== U.Fragment && (h.ref = r ? f : d), U.cloneElement(a, h));
  });
  return ((t.displayName = `${e}.Slot`), t);
}
Se(Xt, "createSlot");
var ar = Symbol.for("radix.slottable");
function Ao(e) {
  const t = Se(
    (s) => ("child" in s ? s.children(s.child) : s.children),
    "Slottable",
  );
  return ((t.displayName = `${e}.Slottable`), (t.__radixId = ar), t);
}
Se(Ao, "createSlottable");
var Oo = Se(
  (e, t) =>
    "child" in e.props
      ? U.isValidElement(t)
        ? U.cloneElement(t, void 0, e.props.children(t.props.children))
        : null
      : U.isValidElement(t)
        ? t
        : null,
  "getSlottableElementFromSlottable",
);
function nr(e, t) {
  const s = { ...t };
  for (const r in t) {
    const i = e[r],
      o = t[r];
    /^on[A-Z]/.test(r)
      ? i && o
        ? (s[r] = (...a) => {
            const c = o(...a);
            return (i(...a), c);
          })
        : i && (s[r] = i)
      : r === "style"
        ? (s[r] = { ...i, ...o })
        : r === "className"
          ? (s[r] = [i, o].filter(Boolean).join(" "))
          : r === "aria-describedby" && (s[r] = fr(o, i));
  }
  return { ...e, ...s };
}
Se(nr, "mergeProps");
function lr(e) {
  let t = Object.getOwnPropertyDescriptor(e.props, "ref")?.get,
    s = t && "isReactWarning" in t && t.isReactWarning;
  return s
    ? e.ref
    : ((t = Object.getOwnPropertyDescriptor(e, "ref")?.get),
      (s = t && "isReactWarning" in t && t.isReactWarning),
      s ? e.props.ref : e.props.ref || e.ref);
}
Se(lr, "getElementRef");
function cr(e) {
  return (
    U.isValidElement(e) &&
    typeof e.type == "function" &&
    "__radixId" in e.type &&
    e.type.__radixId === ar
  );
}
Se(cr, "isSlottable");
var Lo = Symbol.for("react.lazy");
function Yt(e) {
  return (
    e != null &&
    typeof e == "object" &&
    "$$typeof" in e &&
    e.$$typeof === Lo &&
    "_payload" in e &&
    dr(e._payload)
  );
}
Se(Yt, "isLazyComponent");
function dr(e) {
  return typeof e == "object" && e !== null && "then" in e;
}
Se(dr, "isPromiseLike");
function hr(e) {
  let t = e;
  for (; Yt(t) && typeof Tt == "function";) t = Tt(t._payload);
  return t;
}
Se(hr, "useUnwrappedLazy");
function fr(...e) {
  const t = new Set();
  for (const s of e)
    if (typeof s == "string")
      for (const r of String(s).trim().split(/\s+/)) r && t.add(r);
  return t.size > 0 ? Array.from(t).join(" ") : void 0;
}
Se(fr, "concatAriaDescribedby");
var Io = Se(
    (e) =>
      `${e} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`,
    "createSlotError",
  ),
  Do = Se(
    (e) =>
      `${e} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`,
    "createSlottableError",
  ),
  Tt = Ls[" use ".trim().toString()],
  Wo = Object.defineProperty,
  Te = (e, t) => Wo(e, "name", { value: t, configurable: !0 });
function $o(e, t) {
  const s = U.createContext(t);
  s.displayName = e + "Context";
  const r = Te((o) => {
    const { children: a, ...c } = o,
      l = U.useMemo(() => c, Object.values(c));
    return Is.jsx(s.Provider, { value: l, children: a });
  }, "Provider");
  r.displayName = e + "Provider";
  function i(o, a = {}) {
    const { optional: c = !1 } = a,
      l = U.useContext(s);
    if (l) return l;
    if (t !== void 0) return t;
    if (!c) throw new Error(`\`${o}\` must be used within \`${e}\``);
  }
  return (Te(i, "useContext"), [r, i]);
}
Te($o, "createContext");
function ur(e, t = []) {
  let s = [];
  function r(o, a) {
    const c = U.createContext(a);
    c.displayName = o + "Context";
    const l = s.length;
    s = [...s, a];
    const d = Te((h) => {
      const { scope: u, children: g, ...x } = h,
        y = u?.[e]?.[l] || c,
        v = U.useMemo(() => x, Object.values(x));
      return Is.jsx(y.Provider, { value: v, children: g });
    }, "Provider");
    d.displayName = o + "Provider";
    function f(h, u, g = {}) {
      const { optional: x = !1 } = g,
        y = u?.[e]?.[l] || c,
        v = U.useContext(y);
      if (v) return v;
      if (a !== void 0) return a;
      if (!x) throw new Error(`\`${h}\` must be used within \`${o}\``);
    }
    return (Te(f, "useContext"), [d, f]);
  }
  Te(r, "createContext");
  const i = Te(() => {
    const o = s.map((a) => U.createContext(a));
    return Te(function (a) {
      const c = a?.[e] || o;
      return U.useMemo(() => ({ [`__scope${e}`]: { ...a, [e]: c } }), [a, c]);
    }, "useScope");
  }, "createScope");
  return ((i.scopeName = e), [r, pr(i, ...t)]);
}
Te(ur, "createContextScope");
function pr(...e) {
  const t = e[0];
  if (e.length === 1) return t;
  const s = Te(() => {
    const r = e.map((i) => ({ useScope: i(), scopeName: i.scopeName }));
    return Te(function (i) {
      const o = r.reduce((a, { useScope: c, scopeName: l }) => {
        const d = c(i)[`__scope${l}`];
        return { ...a, ...d };
      }, {});
      return U.useMemo(() => ({ [`__scope${t.scopeName}`]: o }), [o]);
    }, "useComposedScopes");
  }, "createScope");
  return ((s.scopeName = t.scopeName), s);
}
Te(pr, "composeContextScopes");
const Fo = (e) => e.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase(),
  mr = (...e) =>
    e
      .filter((t, s, r) => !!t && t.trim() !== "" && r.indexOf(t) === s)
      .join(" ")
      .trim();
var Go = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
const Bo = U.forwardRef(
    (
      {
        color: e = "currentColor",
        size: t = 24,
        strokeWidth: s = 2,
        absoluteStrokeWidth: r,
        className: i = "",
        children: o,
        iconNode: a,
        ...c
      },
      l,
    ) =>
      U.createElement(
        "svg",
        {
          ref: l,
          ...Go,
          width: t,
          height: t,
          stroke: e,
          strokeWidth: r ? (Number(s) * 24) / Number(t) : s,
          className: mr("lucide", i),
          ...c,
        },
        [
          ...a.map(([d, f]) => U.createElement(d, f)),
          ...(Array.isArray(o) ? o : [o]),
        ],
      ),
  ),
  qo = (e, t) => {
    const s = U.forwardRef(({ className: r, ...i }, o) =>
      U.createElement(Bo, {
        ref: o,
        iconNode: t,
        className: mr(`lucide-${Fo(e)}`, r),
        ...i,
      }),
    );
    return ((s.displayName = `${e}`), s);
  },
  Et = (...e) => Po(Wi(e)),
  H = (e) => qo(e.name, e.node),
  Vo = () => Ls,
  _o = () => Di,
  Uo = () => Oi,
  gr = (e) => e,
  R = (e) => {
    const t = Math.sin(e * 127.1 + 311.7) * 43758.5453;
    return t - Math.floor(t);
  },
  me = (e, t) => ((e % t) + t) % t,
  m = (e, t) => e + Math.random() * (t - e),
  ne = (e) => e[Math.floor(Math.random() * e.length)],
  w = Math.PI * 2,
  at = ["#ffd1e6", "#ff9ccc", "#ffb3d1", "#fff0f6", "#f58ab8"],
  br = ["#8ff3ff", "#b18cff", "#ff6fb5", "#ffe38a", "#ffffff"],
  Ke = ["#ff4fa3", "#4ff0ff", "#ffd84f", "#9b7bff", "#7dff9b"],
  Rt = [
    "\u6771\u4EAC",
    "\u30E9\u30FC\u30E1\u30F3",
    "\u5BFF\u53F8",
    "\u9F8D",
    "\u30AB\u30E9\u30AA\u30B1",
    "\u591C",
    "\u661F",
    "\u796D",
    "\u5C45\u9152\u5C4B",
    "\u672C\u5C4B",
  ],
  xr = [
    "\u304C\u3093\u3070\u308C!",
    "Hi!",
    "\u266A",
    "\u3059\u3054\u3044!",
    "\u9F8D\u3060!",
    "\u2665",
    "Yatta!",
    "\u304A\u30FC\u3044!",
  ],
  yr = {
    hanabi: {
      name: "HANABI FESTIVAL",
      jp: "\u82B1\u706B\u5927\u4F1A",
      life: 9,
      color: "#ffb347",
      msg: "HANABI FESTIVAL! Fireworks light up the Tokyo sky.",
    },
    meteor: {
      name: "METEOR SHOWER",
      jp: "\u6D41\u661F\u7FA4",
      life: 9,
      color: "#ff8a5c",
      msg: "METEOR SHOWER! Dodge the glowing impact circles.",
    },
    kitsune: {
      name: "KITSUNE PARADE",
      jp: "\u72D0\u306E\u884C\u5217",
      life: 8,
      color: "#8ff3ff",
      msg: "KITSUNE PARADE! Fox spirits grant you a 3s spirit shield.",
    },
    blackout: {
      name: "NEON BLACKOUT",
      jp: "\u505C\u96FB",
      life: 8,
      color: "#b18cff",
      msg: "NEON BLACKOUT! Tokyo goes dark. Stay close to the lantern light.",
    },
    sakura: {
      name: "SAKURA STORM",
      jp: "\u685C\u5439\u96EA",
      life: 8,
      color: "#ff9ccc",
      msg: "SAKURA STORM! A blizzard of petals sweeps through the city.",
    },
  },
  Ho = {
    initExtras() {
      ((this.fx = []),
        (this.rings = []),
        (this.fireworks = []),
        (this.eventMeteors = []),
        (this.flashText = null),
        (this.flash = 0),
        (this.flashColor = "255,255,255"),
        (this.event = null),
        (this.eventsOn = !1),
        (this.nextEvent = 0),
        (this.lastEventId = null),
        (this.trainSeen = new Set()),
        (this.bellTimer = 0),
        (this.prevFlight = 0),
        (this.trailTimer = 0),
        (this.sfxTimer = 0),
        (this.rocks = []),
        (this.rockTimer = 0.9),
        (this.rockSeq = 0),
        (this.power = 0),
        (this.tier = 1),
        (this.powerFx = 0),
        (this.popups = []),
        (this.spaceZoom = 1),
        (this.leap = null),
        (this.lily = null),
        (this.giftRoll = Math.random() < 0.7),
        (this.giftRow = this.world?.id === "chicken" ? 41 : 40),
        (this.giftX = this.world?.id === "chicken" ? 8 : 1),
        (this.punch = null),
        (this.luffyTimer = 0),
        (this.giftOpened = !1),
        (this.giftFx = 0),
        (this.kingTimer = 0),
        this.events?.power?.(0, 1));
    },
    sfx(e) {
      this.events.sfx?.(e);
    },
    spaceMinX: -3,
    spaceMaxX: 13,
    giftRow: 40,
    giftX: 1,
    rockZ(e) {
      return 14 + Math.max(0, e - this.spaceDistance - 1) * 11;
    },
    tierInfo(e) {
      return [
        null,
        {
          name: "STARLIGHT",
          jp: "\u30B9\u30BF\u30FC\u30E9\u30A4\u30C8",
          color: "#ff9ccc",
          rgb: "255,156,204",
          core: "160,240,255",
        },
        {
          name: "TWIN STAR",
          jp: "\u30C4\u30A4\u30F3\u30B9\u30BF\u30FC",
          color: "#a8f4ff",
          rgb: "120,230,255",
          core: "255,200,240",
        },
        {
          name: "NOVA BURST",
          jp: "\u30CE\u30F4\u30A1\u30D0\u30FC\u30B9\u30C8",
          color: "#ffe38a",
          rgb: "255,210,110",
          core: "255,150,200",
        },
        {
          name: "SUPERNOVA",
          jp: "\u8D85\u65B0\u661F",
          color: "#ff8a5c",
          rgb: "255,130,80",
          core: "255,240,160",
        },
        {
          name: "GALAXY RAY",
          jp: "\u9280\u6CB3\u30EC\u30A4",
          color: "#b18cff",
          rgb: "170,130,255",
          core: "150,255,240",
        },
        {
          name: "COSMIC STORM",
          jp: "\u5B87\u5B99\u5D50",
          color: "#7dff9b",
          rgb: "110,255,160",
          core: "255,255,255",
        },
        {
          name: "INFINITY",
          jp: "\u7121\u9650",
          color: "#ffffff",
          rgb: "255,235,250",
          core: "255,120,220",
        },
      ][Math.max(1, Math.min(7, e))];
    },
    laserStats() {
      const e = Math.min(this.power, 60),
        t = this.tier;
      return {
        offs:
          t >= 6
            ? [-1.6, -0.8, 0, 0.8, 1.6]
            : t >= 4
              ? [-0.9, 0, 0.9]
              : t >= 2
                ? [-0.45, 0.45]
                : [0],
        half: 0.3 + e * 0.011,
        dmg: 1 + Math.floor((t - 1) / 2),
        pierce: Math.floor((t - 1) / 2),
        range: 12 + t,
        width: 1 + e * 0.025,
      };
    },
    spawnRock() {
      const e = this.spaceDistance - 50,
        t = Math.random() < 0.35,
        s = Math.random() < 0.55 ? "meteor" : "debris",
        r = s === "meteor" && e > 40 && Math.random() < Math.min(0.45, e / 300);
      let i = t
        ? Math.round(this.x)
        : Math.floor(m(this.spaceMinX, this.spaceMaxX + 1));
      ((i = Math.max(this.spaceMinX, Math.min(this.spaceMaxX, i))),
        this.rocks.push({
          id: ++this.rockSeq,
          x: i,
          r: this.spaceDistance + m(16, 19),
          vr: m(1.8, 3.2) + Math.min(2.5, e * 0.012),
          kind: s,
          big: r,
          rad: r ? 0.75 : 0.5,
          hp: r ? 3 : 1,
          max: r ? 3 : 1,
          rot: Math.random() * w,
          vrot: m(-2.5, 2.5),
          flash: 0,
          dead: !1,
        }));
    },
    updateRocks(e) {
      const t = this.spaceDistance - 50;
      ((this.powerFx = Math.max(0, this.powerFx - e)),
        (this.spaceZoom += (0.84 - this.spaceZoom) * Math.min(1, e * 2)),
        (this.rockTimer -= e),
        this.rockTimer <= 0 &&
          ((this.rockTimer = Math.max(0.22, 0.75 - t * 0.0035) * m(0.7, 1.3)),
          this.spawnRock(),
          t > 80 && Math.random() < 0.3 && this.spawnRock()));
      for (const s of this.rocks)
        if (
          !s.dead &&
          ((s.r -= s.vr * e),
          (s.rot += s.vrot * e),
          (s.flash = Math.max(0, s.flash - e * 4)),
          !this.reducedMotion &&
            Math.random() < 0.35 &&
            this.spawn({
              k: "ember",
              x: s.x + m(-0.2, 0.2),
              r: s.r + m(0, 0.3),
              z: this.rockZ(s.r) + m(-4, 8),
              vx: m(-0.3, 0.3),
              vr: m(0.5, 1.5),
              vz: m(10, 40),
              g: 0,
              life: m(0.25, 0.5),
              size: m(2, 4) * (s.big ? 1.6 : 1),
              color: ne(
                s.kind === "meteor"
                  ? ["#ffb36b", "#ff8a5c", "#ffe38a"]
                  : ["#a8f4ff", "#c1d5df", "#ff9ccc"],
              ),
            }),
          !this.death &&
            Math.abs(s.r - this.row) < (s.big ? 0.7 : 0.5) &&
            Math.abs(s.x - this.x) < s.rad + 0.32)
        ) {
          if (this.flight > 0) continue;
          if (
            ((s.dead = !0),
            this.blastRock(s),
            this.shield > 0 || this.launchShield > 0)
          ) {
            this.shake = Math.max(this.shake, 0.2);
            continue;
          }
          this.lose(
            s.kind === "meteor"
              ? "A falling meteor smashed your ship! Blast them with Q \u2014 every hit powers up your lasers."
              : "Space debris crashed into your ship! Blast it with Q \u2014 every hit powers up your lasers.",
          );
        }
      this.rocks = this.rocks.filter((s) => !s.dead && s.r > this.row - 3);
      for (const s of this.popups) s.age += e;
      this.popups = this.popups.filter((s) => s.age < 0.9);
    },
    blastRock(e) {
      const t = this.rockZ(e.r),
        s = e.kind === "meteor",
        r = s
          ? ["#ffffff", "#ffb36b", "#ff8a5c", "#ffe38a"]
          : ["#ffffff", "#a8f4ff", "#9ba8bd", "#ff9ccc"],
        i = this.reducedMotion ? 10 : e.big ? 46 : 28;
      for (let o = 0; o < i; o++) {
        const a = Math.random() * w,
          c = m(1.5, 5.5) * (e.big ? 1.3 : 1);
        this.sparks.push({
          x: e.x,
          r: e.r,
          z: t,
          vx: Math.cos(a) * c,
          vr: Math.sin(a) * c,
          vz: m(-60, 140),
          age: 0,
          life: m(0.4, 0.9),
          color: ne(r),
        });
      }
      for (let o = 0; o < (this.reducedMotion ? 2 : 6); o++)
        this.spawn({
          k: "smoke",
          x: e.x + m(-0.3, 0.3),
          r: e.r + m(-0.3, 0.3),
          z: t + m(-6, 10),
          vz: m(10, 40),
          life: m(0.5, 0.9),
          size: m(10, 18) * (e.big ? 1.5 : 1),
          color: s ? "#e0a88f" : "#a9b6d6",
        });
      for (let o = 0; o < (this.reducedMotion ? 2 : 8); o++) {
        const a = Math.random() * w;
        this.spawn({
          k: "debris",
          x: e.x,
          r: e.r,
          z: t,
          vx: Math.cos(a) * m(2, 5),
          vr: Math.sin(a) * m(2, 5),
          vz: m(60, 180),
          g: 380,
          life: m(0.5, 0.9),
          size: m(3, 7),
          rot: Math.random() * w,
          vrot: m(-12, 12),
          color: ne(
            s
              ? ["#ac8e9f", "#d4b5c0", "#796b87"]
              : ["#9ba8bd", "#6488a7", "#c1d5df"],
          ),
        });
      }
      (this.ring(
        e.x,
        e.r,
        t,
        s ? "#ffb36b" : "#a8f4ff",
        e.big ? 140 : 90,
        0.45,
        7,
      ),
        this.sfx("boom"));
    },
    hitRock(e, t) {
      ((e.hp -= t),
        (e.flash = 1),
        this.addPower(e),
        e.hp <= 0
          ? ((e.dead = !0), this.blastRock(e))
          : this.emit(
              e.x,
              e.r,
              this.rockZ(e.r),
              10,
              "spark",
              ["#ffffff", "#ffe38a"],
              3,
              80,
            ));
    },
    addPower(e) {
      this.power++;
      const t = Math.min(7, 1 + Math.floor(this.power / 5)),
        s = this.tierInfo(this.tier);
      (this.popups.push({
        x: e.x,
        r: e.r,
        z: this.rockZ(e.r) + 24,
        age: 0,
        text: "+1 POWER",
        color: s.color,
      }),
        this.popups.length > 14 && this.popups.shift(),
        t > this.tier
          ? ((this.tier = t), this.onPowerUp())
          : this.ring(this.x, this.row, 22, s.color, 55, 0.3, 3),
        this.events.power?.(this.power, this.tier));
    },
    onPowerUp() {
      const e = this.tierInfo(this.tier);
      ((this.powerFx = 1.6),
        this.ring(this.x, this.row, 22, e.color, 230, 0.9, 12),
        this.ring(this.x, this.row, 22, "#ffffff", 160, 0.6, 6),
        this.ring(this.x, this.row, 22, e.color, 95, 0.45, 4),
        this.emit(
          this.x,
          this.row,
          24,
          44,
          "star",
          [e.color, "#ffffff", "#ffe38a"],
          6,
          220,
        ),
        this.emit(
          this.x,
          this.row,
          24,
          24,
          "spark",
          [e.color, "#ffffff"],
          7,
          160,
        ),
        this.showText(
          e.jp,
          `LASER TIER ${["", "I", "II", "III", "IV", "V", "VI", "VII"][this.tier]} \xB7 ${e.name}`,
          e.color,
        ),
        (this.flash = 0.55),
        (this.flashColor = e.rgb),
        (this.shake = Math.max(this.shake, 0.3)),
        this.sfx("powerup"));
    },
    drawRocks() {
      const e = this.ctx,
        t = this.reducedMotion ? 0 : this.time,
        s = this.rocks.filter((r) => !r.dead).sort((r, i) => i.r - r.r);
      for (const r of s) {
        const i = r.kind === "meteor",
          o = this.rockZ(r.r),
          a = this.project(r.x, r.r, o),
          c = this.project(r.x, r.r, 0),
          l = Math.max(0, 1 - Math.abs(r.r - this.row) / 10),
          d = r.big ? 1.5 : 1;
        (e.save(),
          (e.strokeStyle = i
            ? `rgba(255,140,90,${0.2 + l * 0.6})`
            : `rgba(140,220,255,${0.18 + l * 0.55})`),
          (e.lineWidth = 1.5 + l * 2.5),
          e.setLineDash && e.setLineDash([6, 5]),
          e.beginPath(),
          e.ellipse(c.x, c.y, 22 * d, 10 * d, 0, 0, w),
          e.stroke(),
          e.setLineDash && e.setLineDash([]),
          l > 0.6 &&
            ((e.fillStyle = i
              ? `rgba(255,120,80,${(l - 0.6) * 0.5})`
              : `rgba(120,200,255,${(l - 0.6) * 0.45})`),
            e.beginPath(),
            e.ellipse(c.x, c.y, 22 * d * l, 10 * d * l, 0, 0, w),
            e.fill()),
          e.restore());
        const f = this.project(r.x, r.r + 2.4, this.rockZ(r.r + 2.4));
        (e.save(), (e.globalCompositeOperation = "lighter"));
        const h = e.createLinearGradient(a.x, a.y, f.x, f.y);
        if (
          (h.addColorStop(
            0,
            i ? "rgba(255,190,120,0.75)" : "rgba(160,230,255,0.4)",
          ),
          h.addColorStop(1, "rgba(255,90,170,0)"),
          (e.strokeStyle = h),
          (e.lineWidth = 18 * d),
          (e.lineCap = "round"),
          e.beginPath(),
          e.moveTo(a.x, a.y),
          e.lineTo(f.x, f.y),
          e.stroke(),
          this.glow(a.x, a.y, 34 * d, i ? "255,140,110" : "120,200,255", 0.35),
          e.restore(),
          e.save(),
          e.translate(a.x, a.y),
          e.scale(d, d),
          e.rotate(this.reducedMotion ? 0 : r.rot),
          i
            ? (this.poly(
                [
                  [-24, -4],
                  [-13, -22],
                  [12, -19],
                  [24, 1],
                  [13, 20],
                  [-15, 15],
                ],
                "#ac8e9f",
              ),
              this.poly(
                [
                  [-13, -22],
                  [12, -19],
                  [2, 0],
                  [-24, -4],
                ],
                "#d4b5c0",
              ),
              (e.fillStyle = "#796b87"),
              e.fillRect(4, 4, 7, 5),
              e.fillRect(-12, -6, 5, 4),
              (e.fillStyle = "#ffb38a"),
              e.fillRect(-16, 6, 4, 4))
            : ((e.fillStyle = "#9ba8bd"),
              e.fillRect(-9, -13, 18, 26),
              (e.fillStyle = "#6488a7"),
              e.fillRect(-32, -10, 20, 20),
              e.fillRect(12, -10, 20, 20),
              (e.strokeStyle = "#c1d5df"),
              (e.lineWidth = 2),
              e.beginPath(),
              e.moveTo(-32, 0),
              e.lineTo(32, 0),
              e.stroke(),
              (e.fillStyle =
                Math.floor(t * 3 + r.id) % 2 ? "#ff5f8f" : "#5f2f4f"),
              e.fillRect(-2, -18, 4, 4)),
          r.flash > 0 &&
            ((e.globalCompositeOperation = "lighter"),
            (e.globalAlpha = r.flash),
            this.glow(0, 0, 32, "255,255,255", 0.95)),
          e.restore(),
          r.big && r.hp < r.max)
        )
          for (let u = 0; u < r.max; u++)
            ((e.fillStyle = u < r.hp ? "#ffe38a" : "rgba(255,255,255,0.25)"),
              e.fillRect(a.x - 15 + u * 11, a.y - 46, 8, 4));
      }
    },
    drawPowerAura() {
      if (this.death) return;
      const e = this.ctx,
        t = this.tierInfo(this.tier),
        s = this.project(this.x, this.row, 22 + (this.flight > 0 ? 30 : 0)),
        r = this.reducedMotion ? 0 : this.time,
        i = this.powerFx;
      (e.save(),
        (e.globalCompositeOperation = "lighter"),
        this.tier > 1 &&
          this.glow(
            s.x,
            s.y,
            46 + this.tier * 6 + Math.sin(r * 6) * 4,
            t.rgb,
            0.16 + this.tier * 0.03,
          ));
      for (let o = 0; o < this.tier - 1; o++) {
        const a = r * (1.6 + this.tier * 0.15) + (o * w) / (this.tier - 1),
          c = s.x + Math.cos(a) * 54,
          l = s.y + Math.sin(a) * 22;
        (this.glow(c, l, 11, t.rgb, 0.9),
          this.star4(c, l, 5, a * 2, "#ffffff"));
      }
      if (i > 0) {
        const o = 1 - i / 1.6,
          a = i / 1.6;
        for (let c = 0; c < 18; c++) {
          const l = (c * w) / 18 + o * 2,
            d = 30 + o * 40,
            f = 90 + o * 280;
          ((e.strokeStyle = `rgba(${t.rgb},${0.55 * a})`),
            (e.lineWidth = c % 2 ? 2 : 4),
            e.beginPath(),
            e.moveTo(s.x + Math.cos(l) * d, s.y + Math.sin(l) * d * 0.6),
            e.lineTo(s.x + Math.cos(l) * f, s.y + Math.sin(l) * f * 0.6),
            e.stroke());
        }
        ((e.strokeStyle = `rgba(255,255,255,${a})`),
          (e.lineWidth = 3),
          e.beginPath());
        for (let c = 0; c <= 6; c++) {
          const l = (c * w) / 6 + r,
            d = 40 + o * 120;
          e.lineTo(s.x + Math.cos(l) * d, s.y + Math.sin(l) * d * 0.62);
        }
        (e.stroke(),
          this.glow(s.x, s.y, 80 + o * 60, t.rgb, 0.5 * a),
          this.star4(
            s.x,
            s.y - 4,
            34 * a + 6,
            r * 5,
            `rgba(255,255,255,${a})`,
          ));
      }
      e.restore();
    },
    drawPopups() {
      const e = this.ctx;
      (e.save(),
        (e.textAlign = "center"),
        (e.textBaseline = "middle"),
        (e.font = "italic 900 15px 'Barlow Condensed', 'DM Sans', sans-serif"),
        (e.lineWidth = 4),
        (e.strokeStyle = "#1b1440"));
      for (const t of this.popups) {
        const s = this.project(t.x, t.r, t.z + t.age * 50);
        ((e.globalAlpha = Math.min(1, (0.9 - t.age) / 0.3)),
          e.strokeText(t.text, s.x, s.y),
          (e.fillStyle = t.color),
          e.fillText(t.text, s.x, s.y));
      }
      e.restore();
    },
    leapPos() {
      if (!this.leap) return { x: this.x, r: this.row, z: 0 };
      const e = Math.min(1, this.leap.t / this.leap.dur);
      return {
        x: this.x,
        r:
          this.leap.r0 +
          (this.leap.r1 - this.leap.r0) * (1 - (1 - e) * (1 - e)),
        z: Math.sin(e * Math.PI) * 95,
      };
    },
    frogLeap() {
      if (this.flightCooldown > 0 || this.leap || this.eagle) return !1;
      const e = Math.max(0, Math.min(10, Math.round(this.x)));
      let t = 0;
      for (let r = 3; r >= 1; r--)
        if (!this.tree(this.row + r, e)) {
          t = this.row + r;
          break;
        }
      if (!t) return !1;
      const s = this.row;
      ((this.x = e),
        (this.leap = { r0: s, r1: t, t: 0, dur: 0.62 }),
        (this.row = t),
        (this.flight = 0.64),
        (this.flightCooldown = 10),
        (this.idle = 0),
        (this.lastMove = this.time),
        (this.hop = 0),
        t > this.bestRow && ((this.bestRow = t), this.events.score(t)),
        this.ring(e, s, 4, "#7dffb0", 120, 0.5, 8),
        this.ring(e, s, 4, "#ffffff", 70, 0.35, 4),
        this.emit(
          e,
          s,
          8,
          26,
          "spark",
          ["#9be7ff", "#7dffb0", "#e9ffd8"],
          3,
          170,
        ));
      for (let r = 0; r < 8; r++)
        this.spawn({
          k: "smoke",
          x: e + m(-0.5, 0.5),
          r: s + m(-0.4, 0.4),
          z: 4,
          vx: m(-1, 1),
          vr: m(-1, 1),
          vz: m(5, 20),
          life: m(0.4, 0.7),
          size: m(8, 14),
          color: "#b9d6a8",
        });
      return (
        this.showText(
          "\u30EA\u30EA\u30FC\u30EA\u30FC\u30D7",
          "LILY LEAP",
          "#7dffb0",
        ),
        (this.flash = 0.22),
        (this.flashColor = "150,255,190"),
        this.sfx("leap"),
        !0
      );
    },
    landLeap() {
      const e = this.leap,
        t = this.x,
        s = e.r1,
        r = this.kind(s);
      ((this.leap = null),
        this.ring(t, s, 6, "#7dffb0", 180, 0.6, 10),
        this.ring(t, s, 6, "#d9ff8a", 115, 0.45, 6),
        this.ring(t, s, 6, "#ffffff", 60, 0.3, 3),
        this.emit(
          t,
          s,
          10,
          30,
          "spark",
          r === "water"
            ? ["#9be7ff", "#d8fff4", "#7dffb0"]
            : ["#d9ff8a", "#7dffb0", "#a3895f"],
          4,
          180,
        ));
      for (let i = 0; i < 10; i++)
        this.spawn({
          k: "smoke",
          x: t + m(-0.7, 0.7),
          r: s + m(-0.5, 0.5),
          z: 4,
          vx: m(-1.6, 1.6),
          vr: m(-1.2, 1.2),
          vz: m(4, 18),
          life: m(0.4, 0.8),
          size: m(9, 16),
          color: r === "water" ? "#cfeee4" : "#9c8a68",
        });
      for (let i = s - 1; i <= s + 1; i++)
        if (this.kind(i) === "road")
          for (const o of this.hazards(i))
            Math.abs(o.x - t) < 3 &&
              (this.cleared.add(`${i}:${o.index}`),
              this.emit(
                o.x,
                i,
                14,
                14,
                "debris",
                ["#6e8c4d", "#9bad69", "#5a4632", "#bdac83"],
                4,
                170,
              ),
              this.ring(o.x, i, 8, "#d9ff8a", 70, 0.35, 5));
      if (r === "water") {
        const i = this.hazards(s).find(
          (o) => Math.abs(o.x - t) < o.len / 2 + 0.05,
        );
        (!i || (this.croc(s, i.index) && !this.safeCroc(s, i.index))) &&
          (this.lily = { r: s, x: t, until: this.time + 3, born: this.time });
      }
      ((this.shake = Math.max(this.shake, 0.2)), this.sfx("land"));
    },
    onLily() {
      return (
        !!this.lily &&
        this.lily.r === this.row &&
        Math.abs(this.x - this.lily.x) < 0.6 &&
        this.time < this.lily.until
      );
    },
    updateFrog(e) {
      const t = this.leapPos();
      if (
        (this.frogSkin === "king" &&
          !this.reducedMotion &&
          ((this.kingTimer -= e),
          this.kingTimer <= 0 &&
            ((this.kingTimer = this.hop > 0 || this.leap ? 0.02 : 0.14),
            this.spawn({
              k: "star",
              x: t.x + m(-0.35, 0.35),
              r: t.r + m(-0.3, 0.3),
              z: t.z + m(8, 44),
              vx: m(-0.4, 0.4),
              vr: m(-0.4, 0.4),
              vz: m(10, 40),
              g: 20,
              life: m(0.4, 0.8),
              size: m(2, 4.5),
              rot: Math.random() * w,
              vrot: m(-4, 4),
              color: ne(["#ffe38a", "#7dffc8", "#ffffff", "#c6ff8a"]),
            }))),
        this.leap &&
          ((this.leap.t += e),
          this.reducedMotion ||
            this.spawn({
              k: "spark",
              x: t.x + m(-0.2, 0.2),
              r: t.r + m(-0.2, 0.2),
              z: t.z + 20,
              vx: m(-0.3, 0.3),
              vr: m(-0.6, -0.2),
              vz: m(-10, 10),
              life: m(0.3, 0.5),
              size: m(2, 4),
              color: ne(["#7dffb0", "#d9ff8a", "#ffffff"]),
            }),
          this.leap.t >= this.leap.dur && this.landLeap()),
        this.giftAvailable &&
          this.giftRoll &&
          !this.giftOpened &&
          !this.leap &&
          this.row === this.giftRow &&
          Math.round(this.x) === this.giftX &&
          this.hop < 0.06 &&
          this.openGift(),
        (this.giftFx = Math.max(0, this.giftFx - e)),
        this.lily && this.time > this.lily.until && (this.lily = null),
        !this.reducedMotion && Math.random() < 0.05)
      ) {
        const s = Math.floor(this.camera) + Math.floor(Math.random() * 14) - 2;
        this.kind(s) === "water" &&
          this.spawn({
            k: "bubble",
            x: m(-2, 12),
            r: s + m(-0.3, 0.3),
            z: 10,
            vz: m(6, 14),
            life: m(0.8, 1.4),
            size: m(2, 4),
            color: "#d8fff0",
          });
      }
    },
    updateChicken(e) {
      if (
        (this.giftAvailable &&
          this.giftRoll &&
          !this.giftOpened &&
          this.row === this.giftRow &&
          Math.round(this.x) === this.giftX &&
          this.hop < 0.06 &&
          this.openGift(),
        (this.giftFx = Math.max(0, this.giftFx - e)),
        this.punch &&
          ((this.punch.t += e),
          this.punch.t >= this.punch.dur && (this.punch = null)),
        this.chickenChar === "luffy" && !this.reducedMotion && this.punch)
      ) {
        const t = this.punch.t / this.punch.dur,
          s = Math.sin(Math.min(1, t) * Math.PI) * this.punch.reach;
        this.spawn({
          k: "spark",
          x: this.x + m(-0.15, 0.15),
          r: this.row + 0.3 + s,
          z: 30,
          vx: m(-0.6, 0.6),
          vr: m(-0.8, 0.8),
          vz: m(20, 60),
          life: m(0.25, 0.45),
          size: m(2, 4),
          color: ne(["#ffe38a", "#ffffff", "#ff7a5c"]),
        });
      }
      if (!this.reducedMotion && Math.random() < 0.025) {
        const t = Math.floor(this.camera) + Math.floor(Math.random() * 14) - 2;
        this.kind(t) === "grass" &&
          this.spawn({
            k: "petal",
            x: m(-2, 12),
            r: t + m(-0.3, 0.3),
            z: m(20, 60),
            vx: m(0.3, 1),
            vr: m(-0.3, 0.3),
            vz: m(-5, 5),
            g: 8,
            life: m(1.4, 2.4),
            size: m(2, 3.5),
            rot: Math.random() * w,
            vrot: m(-3, 3),
            color: ne(["#fff6c8", "#ffe38a", "#f3f0e0"]),
          });
      }
    },
    celebrateGift(e, t) {
      const s =
        this.world.id === "chicken"
          ? ["#ff5a4a", "#ffd34d", "#2d5fae", "#ffffff", "#f6dc7c"]
          : ["#ff6fa8", "#ffd34d", "#7dffc8", "#ffffff", "#b18cff"];
      (this.ring(e, t, 60, "#ffffff", 260, 1.2, 5),
        this.ring(e, t, 90, s[0], 180, 1, 6));
      for (let r = 0; r < 3; r++)
        setTimeout(
          () => {
            this.mode !== "over" &&
              (this.ring(e, t, 20 + r * 25, s[r + 1], 170 + r * 40, 0.9, 8),
              this.emit(
                e,
                t,
                40 + r * 20,
                40,
                r % 2 ? "star" : "petal",
                s,
                4 + r,
                240 + r * 40,
              ));
          },
          180 + r * 220,
        );
      for (let r = 0; r < (this.reducedMotion ? 2 : 6); r++)
        this.fireworks.push({
          x: m(140, 860),
          y: 640,
          ty: m(60, 230),
          vy: -m(560, 700),
          color: ne(s),
          trail: [],
        });
      this.events.found?.();
    },
    luffyPistol() {
      if (this.flightCooldown > 0 || this.eagle) return !1;
      const e = 4;
      let t = 0;
      target: for (let s = this.row; s <= this.row + e; s++)
        if (this.kind(s) === "road")
          for (const r of this.hazards(s))
            if (Math.abs(r.x - this.x) < 2.8) {
              (this.cleared.add(`${s}:${r.index}`),
                this.explode(r.x, s),
                this.ring(r.x, s, 14, "#ffd34d", 80, 0.45, 6),
                t++);
              break target;
            }
      return (
        (this.punch = { t: 0, dur: 0.6, reach: e }),
        (this.flightCooldown = 20),
        (this.idle = 0),
        this.ring(this.x, this.row, 24, "#ff5a4a", 90, 0.4, 6),
        this.showText(
          "ゴムゴムのピストル!",
          t ? `GUM-GUM PISTOL \xB7 ${t} KO!` : "GUM-GUM PISTOL!",
          "#ff5a4a",
        ),
        (this.shake = Math.max(this.shake, t ? 0.32 : 0.12)),
        (this.flash = t ? 0.25 : 0),
        (this.flashColor = "255,200,150"),
        this.sfx(t ? "boom" : "leap"),
        !0
      );
    },
    drawLuffy(e, t, s = 0, r = !1) {
      const i = this.ctx,
        o = "#f5c9a0",
        a = "#d9a77e",
        c = this.reducedMotion ? 0 : this.time,
        l = this.hop > 0 ? 0 : Math.sin(c * 5) * 1.2;
      if (!r) {
        const d = this.project(e, t, s);
        ((i.fillStyle = "#314b342d"),
          i.beginPath(),
          i.ellipse(d.x, d.y + 3, 17, 7, 0, 0, Math.PI * 2),
          i.fill());
      }
      for (const d of [-0.12, 0.12])
        (this.cube(e, t + d, 0.14, 0.14, 7, o, a, o, s),
          this.cube(
            e + 0.02,
            t + d,
            0.2,
            0.17,
            2,
            "#8a5a32",
            "#6b4426",
            "#7a4e2c",
            s,
          ));
      if (
        (this.cube(e, t, 0.46, 0.48, 9, "#3f6fc4", "#2c4f92", "#3560ad", s + 7),
        this.cube(e, t, 0.5, 0.52, 2, "#f3d36b", "#c9a646", "#dfbd55", s + 15),
        this.cube(
          e,
          t,
          0.42,
          0.46,
          13,
          "#e0382c",
          "#a82419",
          "#c42d22",
          s + 17,
        ),
        this.cube(e + 0.2, t, 0.05, 0.16, 12, o, o, a, s + 18),
        this.punch && !r)
      ) {
        const d = Math.min(1, this.punch.t / this.punch.dur),
          f = Math.sin(d * Math.PI) * this.punch.reach,
          h = this.project(e, t + 0.32, s + 24),
          u = this.project(e, t + 0.32 + f, s + 24);
        (i.save(),
          (i.lineCap = "round"),
          (i.strokeStyle = a),
          (i.lineWidth = 8),
          i.beginPath(),
          i.moveTo(h.x, h.y),
          i.lineTo(u.x, u.y),
          i.stroke(),
          (i.strokeStyle = o),
          (i.lineWidth = 5),
          i.beginPath(),
          i.moveTo(h.x, h.y),
          i.lineTo(u.x, u.y),
          i.stroke(),
          (i.strokeStyle = "rgba(255,255,255,0.75)"),
          (i.lineWidth = 2));
        for (let g = 0; g < 4; g++) {
          const x = this.project(
              e + (g % 2 ? 0.25 : -0.25),
              t + 0.32 + f * (0.3 + g * 0.15),
              s + 24 + (g - 1.5) * 8,
            ),
            y = this.project(
              e + (g % 2 ? 0.25 : -0.25),
              t + 0.32 + f * (0.1 + g * 0.15),
              s + 24 + (g - 1.5) * 8,
            );
          (i.beginPath(), i.moveTo(x.x, x.y), i.lineTo(y.x, y.y), i.stroke());
        }
        ((i.globalCompositeOperation = "lighter"),
          this.glow(u.x, u.y, 30, "255,220,140", 0.6),
          i.restore(),
          this.cube(e, t + 0.32 + f, 0.24, 0.24, 12, o, a, o, s + 18));
      } else this.cube(e, t + 0.3, 0.14, 0.14, 13, o, a, o, s + 16);
      if (
        (this.cube(e, t - 0.3, 0.14, 0.14, 13, o, a, o, s + 16),
        this.cube(e, t, 0.4, 0.4, 17, o, a, o, s + 30),
        this.cube(
          e - 0.04,
          t,
          0.42,
          0.42,
          4,
          "#1d1a1a",
          "#121010",
          "#1a1616",
          s + 45,
        ),
        this.cube(
          e - 0.19,
          t,
          0.06,
          0.42,
          12,
          "#1d1a1a",
          "#121010",
          "#1a1616",
          s + 34,
        ),
        !r || !0)
      ) {
        for (const d of [-0.1, 0.1]) {
          const f = this.project(e + 0.21, t + d, s + 40);
          ((i.fillStyle = "#1d1a1a"), i.fillRect(f.x - 1.5, f.y - 2, 3, 4));
        }
        const d = this.project(e + 0.21, t + 0.1, s + 36);
        ((i.strokeStyle = "#9e2a22"),
          (i.lineWidth = 1.2),
          i.beginPath(),
          i.moveTo(d.x - 3, d.y + 1),
          i.lineTo(d.x + 2, d.y),
          i.stroke());
        const f = this.project(e + 0.21, t, s + 33);
        ((i.strokeStyle = "#6b2a1f"),
          (i.lineWidth = 1.6),
          i.beginPath(),
          i.arc(f.x, f.y - 2, 3.2, 0.25, Math.PI - 0.25),
          i.stroke());
      }
      const d = s + 48 + l;
      (this.cube(e, t, 0.78, 0.76, 3, "#f3d36b", "#c9a646", "#dfbd55", d),
        this.cube(e, t, 0.46, 0.44, 3, "#d9362b", "#a82419", "#c42d22", d + 3),
        this.cube(e, t, 0.44, 0.42, 7, "#f6dc7c", "#c9a646", "#e2c05a", d + 6));
    },
    tractor(e, t, s, r) {
      const i = t % 2 == 0 ? 1 : -1,
        o = r % 2 == 0;
      if (o) {
        const a = ["#d8432f", "#3f8f3a", "#2f6fb4"][r % 3];
        (this.cube(
          e - i * 0.55,
          t - 0.36,
          0.5,
          0.14,
          20,
          "#3a3a3a",
          "#262626",
          "#303030",
        ),
          this.cube(
            e - i * 0.55,
            t + 0.36,
            0.5,
            0.14,
            20,
            "#3a3a3a",
            "#262626",
            "#303030",
          ),
          this.cube(
            e + i * 0.55,
            t - 0.32,
            0.3,
            0.12,
            11,
            "#3a3a3a",
            "#262626",
            "#303030",
          ),
          this.cube(
            e + i * 0.55,
            t + 0.32,
            0.3,
            0.12,
            11,
            "#3a3a3a",
            "#262626",
            "#303030",
          ),
          this.cube(e, t, s * 0.9, 0.62, 14, a, a, a, 6),
          this.cube(e + i * 0.45, t, 0.6, 0.5, 8, a, a, a, 20),
          this.cube(
            e - i * 0.35,
            t,
            0.6,
            0.6,
            20,
            "#bfe3ef",
            "#6b8a95",
            "#8fb5c2",
            20,
          ),
          this.cube(e - i * 0.35, t, 0.7, 0.7, 3, a, a, a, 40),
          this.cube(
            e + i * 0.6,
            t,
            0.07,
            0.07,
            16,
            "#4a4a4a",
            "#333",
            "#3d3d3d",
            24,
          ));
      } else {
        (this.cube(
          e - 0.55,
          t - 0.33,
          0.24,
          0.12,
          10,
          "#3a3a3a",
          "#262626",
          "#303030",
        ),
          this.cube(
            e + 0.55,
            t - 0.33,
            0.24,
            0.12,
            10,
            "#3a3a3a",
            "#262626",
            "#303030",
          ),
          this.cube(
            e - 0.55,
            t + 0.33,
            0.24,
            0.12,
            10,
            "#3a3a3a",
            "#262626",
            "#303030",
          ),
          this.cube(
            e + 0.55,
            t + 0.33,
            0.24,
            0.12,
            10,
            "#3a3a3a",
            "#262626",
            "#303030",
          ),
          this.cube(
            e,
            t,
            s * 0.95,
            0.72,
            6,
            "#a3653a",
            "#7a4a2a",
            "#8d5832",
            8,
          ));
        for (const a of [-0.5, 0, 0.5])
          this.cube(
            e + a,
            t,
            0.44,
            0.6,
            13,
            "#f1d27a",
            "#c8a24c",
            "#dcb95e",
            14,
          );
        this.cube(e, t, 0.44, 0.6, 11, "#f6dc8a", "#c8a24c", "#dcb95e", 27);
      }
    },
    drawFarmRow(e, t) {
      const s = this.ctx;
      if (t === "grass" && e > 1) {
        const r = dt(e, 3);
        if (r === 0) {
          s.globalAlpha = 0.35;
          for (let i = -5; i < 17; i++) {
            const o = this.project(i, e - 0.25),
              a = this.project(i, e + 0.25);
            ((s.fillStyle = i % 2 ? "#7d5a35" : "#8f6a40"),
              s.fillRect(o.x - 10, o.y - 1, 22, 3),
              s.fillRect(a.x - 10, a.y - 1, 22, 3));
          }
          s.globalAlpha = 1;
          for (let i = -4; i < 16; i++)
            !this.tree(e, i) &&
              !(e === this.giftRow && i === this.giftX) &&
              xe(e * 3 + i) > 0.35 &&
              this.cube(
                i,
                e,
                0.08,
                0.5,
                4 + xe(e + i * 7) * 4,
                "#7fbf4a",
                "#5c8f35",
                "#6ea43f",
              );
        } else if (r === 1)
          for (let i = -4; i < 16; i++) {
            if (
              this.tree(e, i) ||
              (e === this.giftRow && i === this.giftX) ||
              xe(e * 7.3 + i * 1.9) < 0.8
            )
              continue;
            const o = this.project(i + 0.2, e - 0.2, 6);
            ((s.fillStyle = xe(e + i) > 0.5 ? "#fff6c8" : "#ffd34d"),
              s.beginPath(),
              s.arc(o.x, o.y, 2.4, 0, w),
              s.fill(),
              (s.fillStyle = "#e39a2d"),
              s.fillRect(o.x - 0.6, o.y - 0.6, 1.2, 1.2));
          }
        for (const i of [-0.62, 10.62]) {
          (this.cube(i, e, 0.06, 0.98, 5, "#b78a55", "#8a6338", "#a07446", 14),
            this.cube(i, e, 0.06, 0.98, 4, "#b78a55", "#8a6338", "#a07446", 5));
          for (const o of [-0.45, 0.05])
            this.cube(i, e + o, 0.1, 0.1, 20, "#c99c63", "#8a6338", "#a07446");
        }
      }
      if (t === "road") {
        s.globalAlpha = 0.22;
        for (let r = -5; r < 17; r++)
          for (const i of [-0.22, 0.22]) {
            const o = this.project(r, e + i);
            ((s.fillStyle = "#5b3f24"), s.fillRect(o.x - 11, o.y - 1, 20, 2));
          }
        s.globalAlpha = 1;
        for (let r = -4; r < 16; r += 1)
          if (xe(e * 2.1 + r) > 0.88) {
            const i = this.project(r + 0.3, e + 0.3, 1);
            ((s.fillStyle = "#c9a77a"), s.fillRect(i.x, i.y, 3, 2));
          }
      }
    },
    openGift() {
      const e = this.giftX,
        t = this.giftRow;
      ((this.giftOpened = !0),
        (this.giftFx = 2.4),
        this.ring(e, t, 20, "#ffd34d", 210, 0.9, 12),
        this.ring(e, t, 20, "#ff6fa8", 145, 0.7, 8),
        this.ring(e, t, 20, "#ffffff", 90, 0.5, 4),
        this.emit(
          e,
          t,
          36,
          70,
          "petal",
          ["#ff6fa8", "#ffd34d", "#7dffc8", "#ffffff", "#b18cff"],
          5,
          260,
        ),
        this.emit(
          e,
          t,
          36,
          30,
          "star",
          ["#ffffff", "#ffe38a", "#7dffc8"],
          4,
          220,
        ),
        this.celebrateGift(e, t),
        this.showText(
          "\u30B5\u30D7\u30E9\u30A4\u30BA!",
          this.world.id === "chicken"
            ? "EASTER EGG FOUND \xB7 LUFFY INSIDE!"
            : "EASTER EGG FOUND!",
          "#ffd34d",
        ),
        (this.flash = 0.7),
        (this.flashColor = "255,230,150"),
        (this.shake = Math.max(this.shake, 0.25)),
        this.sfx("gift"),
        this.events.gift?.());
    },
    drawGift() {
      const e = this.ctx,
        t = this.reducedMotion ? 0 : this.time,
        s = this.giftX,
        r = this.giftRow,
        i = this.project(s, r, 30);
      if (this.giftOpened) {
        if (this.giftFx <= 0) return;
        const c = 1 - this.giftFx / 2.4,
          l = Math.min(1, this.giftFx / 0.6);
        (e.save(),
          (e.globalAlpha = l),
          (e.globalCompositeOperation = "lighter"));
        for (let d = 0; d < 12; d++) {
          const f =
              -Math.PI / 2 + (d - 5.5) * 0.17 + Math.sin(t * 3 + d) * 0.03,
            h = 120 + c * 160;
          ((e.strokeStyle =
            d % 2 ? "rgba(255,227,138,0.5)" : "rgba(125,255,200,0.4)"),
            (e.lineWidth = 7),
            e.beginPath(),
            e.moveTo(i.x, i.y),
            e.lineTo(i.x + Math.cos(f) * h, i.y + Math.sin(f) * h),
            e.stroke());
        }
        (this.glow(i.x, i.y, 70 + c * 40, "255,230,150", 0.6),
          e.restore(),
          e.save(),
          (e.globalAlpha = l),
          this.cube(s, r, 0.62, 0.62, 22, "#ff8fbd", "#c23f78", "#e2558f", 6),
          this.cube(s, r, 0.14, 0.64, 23, "#ffe38a", "#c99a22", "#e6b53a", 6),
          this.cube(s, r, 0.64, 0.14, 23, "#ffe38a", "#c99a22", "#e6b53a", 6),
          this.cube(
            s - c * 0.6,
            r + c * 0.4,
            0.72,
            0.72,
            6,
            "#ff8fbd",
            "#c23f78",
            "#e2558f",
            30 + c * 160,
          ),
          this.world.id === "chicken" &&
            this.drawLuffy(
              s,
              r,
              10 +
                Math.min(1, c * 2.5) * 46 +
                Math.sin(c * Math.PI * 6) * 6 * (1 - c),
              !0,
            ),
          e.restore());
        return;
      }
      const o =
          !this.reducedMotion && me(t, 3) < 0.45 ? Math.sin(t * 40) * 0.04 : 0,
        a = Math.sin(t * 3) * 2;
      (e.save(),
        (e.globalCompositeOperation = "lighter"),
        this.glow(i.x, i.y, 46 + Math.sin(t * 4) * 6, "255,220,140", 0.32),
        e.restore(),
        this.cube(s + o, r, 0.62, 0.62, 22, "#ff8fbd", "#c23f78", "#e2558f", 6),
        this.cube(s + o, r, 0.14, 0.64, 23, "#ffe38a", "#c99a22", "#e6b53a", 6),
        this.cube(s + o, r, 0.64, 0.14, 23, "#ffe38a", "#c99a22", "#e6b53a", 6),
        this.cube(
          s + o,
          r,
          0.72,
          0.72,
          6,
          "#ff8fbd",
          "#c23f78",
          "#e2558f",
          28 + a,
        ),
        this.cube(
          s + o,
          r,
          0.15,
          0.74,
          7,
          "#ffe38a",
          "#c99a22",
          "#e6b53a",
          28 + a,
        ),
        this.cube(
          s + o,
          r,
          0.74,
          0.15,
          7,
          "#ffe38a",
          "#c99a22",
          "#e6b53a",
          28 + a,
        ));
      for (const c of [-1, 1])
        this.cube(
          s + o + c * 0.14,
          r,
          0.16,
          0.12,
          9,
          "#ffe38a",
          "#c99a22",
          "#e6b53a",
          35 + a,
        );
      this.world.id === "chicken" &&
        (this.cube(
          s + o - 0.05,
          r,
          0.5,
          0.5,
          2,
          "#f3d36b",
          "#c9a646",
          "#dfbd55",
          42 + a,
        ),
        this.cube(
          s + o - 0.05,
          r,
          0.3,
          0.3,
          2,
          "#d9362b",
          "#a82419",
          "#c42d22",
          44 + a,
        ),
        this.cube(
          s + o - 0.05,
          r,
          0.28,
          0.28,
          5,
          "#f6dc7c",
          "#c9a646",
          "#e2c05a",
          46 + a,
        ));
      for (let c = 0; c < 4; c++) {
        const l = t * 1.8 + (c * w) / 4,
          d = this.project(
            s + Math.cos(l) * 0.55,
            r + Math.sin(l) * 0.4,
            30 + Math.sin(t * 3 + c) * 10,
          );
        this.star4(
          d.x,
          d.y,
          3 + Math.sin(t * 6 + c) * 1.5,
          l,
          c % 2 ? "#fff6c8" : "#ffffff",
        );
      }
    },
    drawLily() {
      const e = this.lily,
        t = this.ctx,
        s = this.reducedMotion ? 0 : this.time,
        r = s - e.born,
        i = e.until - this.time,
        o =
          Math.min(1, r / 0.25) *
          (i < 0.8 && Math.floor(this.time * 12) % 2 ? 0.8 : 1),
        a = this.project(e.x, e.r, 11);
      (t.save(),
        (t.globalCompositeOperation = "lighter"),
        this.glow(a.x, a.y, 44 * o, "125,255,176", 0.35),
        t.restore(),
        t.save(),
        (t.fillStyle = "#4f9a45"),
        t.beginPath(),
        t.ellipse(a.x, a.y, 30 * o, 14 * o, 0, 0.35, w - 0.05),
        t.lineTo(a.x, a.y),
        t.closePath(),
        t.fill(),
        (t.fillStyle = "#6fc25a"),
        t.beginPath(),
        t.ellipse(a.x, a.y - 2, 26 * o, 11 * o, 0, 0.35, w - 0.05),
        t.lineTo(a.x, a.y - 2),
        t.closePath(),
        t.fill(),
        (t.strokeStyle = "#3d7a36"),
        (t.lineWidth = 1.2));
      for (let l = 0; l < 6; l++) {
        const d = 0.6 + l * 0.9;
        (t.beginPath(),
          t.moveTo(a.x, a.y - 2),
          t.lineTo(a.x + Math.cos(d) * 22 * o, a.y - 2 + Math.sin(d) * 9 * o),
          t.stroke());
      }
      for (let l = 0; l < 6; l++)
        this.petal(
          a.x - 16 * o + Math.cos((l * w) / 6) * 5 * o,
          a.y - 8 + Math.sin((l * w) / 6) * 2.5 * o,
          5 * o,
          (l * w) / 6,
          l % 2 ? "#ffc4dd" : "#ff9ccc",
        );
      ((t.fillStyle = "#ffe38a"),
        t.beginPath(),
        t.arc(a.x - 16 * o, a.y - 8, 2.2 * o, 0, w),
        t.fill(),
        (t.strokeStyle = `rgba(216,255,240,${0.6 * o})`),
        (t.lineWidth = 1.5));
      const c = me(s * 0.9, 1);
      (t.beginPath(),
        t.ellipse(a.x, a.y, (30 + c * 30) * o, (14 + c * 14) * o, 0, 0, w),
        (t.globalAlpha = 1 - c),
        t.stroke(),
        t.restore());
    },
    drawKingSkin(e, t, s) {
      const r = this.ctx,
        i = this.reducedMotion ? 0 : this.time,
        o = Math.sin(i * 4) * 2;
      this.cube(
        e,
        t + 0.12,
        0.38,
        0.34,
        6,
        "#ffd34d",
        "#c99a22",
        "#e6b53a",
        s + 53 + o,
      );
      for (const [d, f] of [
        [-0.13, -0.11],
        [0.13, -0.11],
        [0, 0.13],
        [-0.13, 0.13],
        [0.13, 0.13],
      ])
        this.cube(
          e + d,
          t + 0.12 + f,
          0.07,
          0.07,
          8,
          "#ffe38a",
          "#c99a22",
          "#e6b53a",
          s + 59 + o,
        );
      const a = this.project(e + 0.2, t + 0.12, s + 56 + o);
      (r.save(),
        (r.globalCompositeOperation = "lighter"),
        this.glow(a.x, a.y, 8, "255,111,181", 0.9),
        r.restore(),
        (r.fillStyle = "#ff6fb5"),
        r.fillRect(a.x - 2, a.y - 2, 4, 4));
      const c = this.project(e, t, s + 2),
        l = me(i * 0.8, 1);
      (r.save(),
        (r.strokeStyle = `rgba(255,211,77,${0.7 * (1 - l)})`),
        (r.lineWidth = 2),
        r.beginPath(),
        r.ellipse(c.x, c.y, 18 + l * 22, 7 + l * 9, 0, 0, w),
        r.stroke(),
        (r.globalCompositeOperation = "lighter"));
      for (const [d, f, h] of [
        [-0.2, -0.12, 18],
        [-0.05, 0.18, 22],
        [-0.22, 0.2, 12],
        [0.05, -0.2, 14],
      ]) {
        const u = this.project(e + d, t + f, s + h),
          g = 0.5 + Math.sin(i * 5 + d * 20) * 0.5;
        this.glow(u.x, u.y, 7 + g * 3, "120,255,200", 0.5 + g * 0.4);
      }
      for (let d = 0; d < 5; d++) {
        const f = i * 2.1 + (d * w) / 5,
          h = this.project(
            e + Math.cos(f) * 0.75,
            t + Math.sin(f) * 0.5,
            s + 28 + Math.sin(i * 3 + d) * 12,
          ),
          u = 0.55 + Math.sin(i * 7 + d * 2) * 0.45;
        (this.glow(h.x, h.y, 10, "220,255,120", 0.75 * u),
          (r.fillStyle = `rgba(255,255,210,${u})`),
          r.fillRect(h.x - 1.5, h.y - 1.5, 3, 3));
      }
      r.restore();
    },
    drawSwampSky() {
      const e = this.ctx,
        t = this.reducedMotion ? 0 : this.time,
        s = e.createLinearGradient(0, -100, 0, 700);
      (s.addColorStop(0, "#16231f"),
        s.addColorStop(0.45, "#2a4031"),
        s.addColorStop(1, "#46593a"),
        (e.fillStyle = s),
        e.fillRect(-1e3, -1e3, 3e3, 2500),
        e.save(),
        (e.globalCompositeOperation = "lighter"),
        this.glow(840, 80, 170, "200,240,170", 0.16),
        e.restore(),
        (e.fillStyle = "rgba(236,246,206,0.85)"),
        e.beginPath(),
        e.arc(840, 80, 30, 0, w),
        e.fill(),
        (e.fillStyle = "rgba(160,190,150,0.35)"),
        e.beginPath(),
        e.arc(830, 74, 6, 0, w),
        e.arc(851, 90, 4, 0, w),
        e.fill());
      for (let r = 0; r < 11; r++) {
        const i = R(r * 4.3) * 1100 - 50,
          o = 90 + R(r * 2.1) * 120,
          a = Math.sin(t * 0.4 + r) * 3;
        ((e.fillStyle = r % 2 ? "#14201b" : "#1b2a22"),
          e.fillRect(i - 5, 210 - o, 10, o + 40),
          e.beginPath(),
          e.ellipse(
            i + a,
            210 - o,
            60 + R(r) * 30,
            34 + R(r + 7) * 12,
            0,
            0,
            w,
          ),
          e.fill(),
          (e.strokeStyle = "rgba(122,156,84,0.35)"),
          (e.lineWidth = 2));
        for (let c = 0; c < 4; c++)
          (e.beginPath(),
            e.moveTo(i - 40 + c * 26 + a, 220 - o),
            e.lineTo(i - 40 + c * 26 + a * 2, 250 - o + R(r * 3 + c) * 50),
            e.stroke());
      }
    },
    drawSwampRow(e, t) {
      const s = this.ctx,
        r = this.reducedMotion ? 0 : this.time;
      if (t === "water") {
        for (let i = -4; i < 17; i++)
          if (R(e * 7.3 + i * 1.7) > 0.55) {
            const o = this.project(
              i + R(e + i) * 0.6,
              e + (R(e * 3 + i) - 0.5) * 0.7,
              10,
            );
            ((s.fillStyle = "rgba(127,160,74,0.75)"),
              s.beginPath(),
              s.ellipse(
                o.x,
                o.y,
                4 + R(i + e * 2) * 5,
                2 + R(i * 3 + e) * 2,
                0,
                0,
                w,
              ),
              s.fill());
          }
        for (let i = 0; i < 3; i++) {
          const o = me(r * 0.7 + R(e * 3 + i) * 5, 1),
            a = this.project(
              -2 + R(e * 11 + i) * 13,
              e + (R(e + i * 9) - 0.5) * 0.5,
              10 + o * 6,
            );
          ((s.strokeStyle = `rgba(216,255,240,${0.6 * (1 - o)})`),
            (s.lineWidth = 1.2),
            s.beginPath(),
            s.arc(a.x, a.y, 2 + o * 3, 0, w),
            s.stroke());
        }
      } else if (t === "road")
        for (let i = -4; i < 17; i += 2) {
          const o = this.project(
            i + R(e * 5 + i) * 1.2,
            e + (R(e + i * 3) - 0.5) * 0.5,
            10,
          );
          ((s.fillStyle = "rgba(40,30,20,0.35)"),
            s.beginPath(),
            s.ellipse(
              o.x,
              o.y,
              14 + R(i + e) * 10,
              5 + R(i * 2 + e) * 3,
              0,
              0,
              w,
            ),
            s.fill(),
            (s.fillStyle = "rgba(190,220,200,0.12)"),
            s.beginPath(),
            s.ellipse(o.x - 3, o.y - 1, 6, 2, 0, 0, w),
            s.fill());
        }
      else
        for (let i = -4; i < 16; i++) {
          if (
            R(e * 5.1 + i * 2.3) < 0.88 ||
            this.tree(e, i) ||
            (e === this.giftRow && i === this.giftX)
          )
            continue;
          const o = 0.5 + Math.sin(r * 2 + i + e) * 0.5;
          (this.cube(
            i + 0.3,
            e + 0.2,
            0.08,
            0.08,
            7,
            "#e8e2c8",
            "#bdb59a",
            "#d6cfb4",
            8,
          ),
            this.cube(
              i + 0.3,
              e + 0.2,
              0.26,
              0.26,
              4,
              "#6fe0d0",
              "#3a9a90",
              "#52bcb0",
              15,
            ));
          const a = this.project(i + 0.3, e + 0.2, 19);
          (s.save(),
            (s.globalCompositeOperation = "lighter"),
            this.glow(a.x, a.y, 14, "110,240,220", 0.25 + o * 0.3),
            s.restore());
        }
    },
    drawSwampFog() {
      const e = this.ctx,
        t = this.reducedMotion ? 0 : this.time;
      e.save();
      for (let r = 0; r < 7; r++) {
        const i = me(r * 190 + t * (8 + r * 3), 1400) - 200,
          o = 110 + r * 75 + Math.sin(t * 0.3 + r) * 10,
          a = e.createRadialGradient(i, o, 10, i, o, 270);
        (a.addColorStop(0, "rgba(205,228,196,0.14)"),
          a.addColorStop(1, "rgba(205,228,196,0)"),
          (e.fillStyle = a),
          e.fillRect(i - 270, o - 270, 540, 540));
      }
      e.globalCompositeOperation = "lighter";
      for (let r = 0; r < 26; r++) {
        const i = R(r * 3.1) * 1e3 + Math.sin(t * 0.7 + r) * 30,
          o = R(r * 5.7) * 560 + Math.cos(t * 0.9 + r * 1.3) * 20,
          a = 0.5 + Math.sin(t * 3 + r * 2.1) * 0.5;
        (this.glow(i, o, 11, "220,255,120", 0.5 * a),
          (e.fillStyle = `rgba(250,255,200,${0.9 * a})`),
          e.fillRect(i - 1, o - 1, 2.5, 2.5));
      }
      e.globalCompositeOperation = "source-over";
      for (let r = 0; r < 13; r++) {
        const i = R(r * 9.7 + 3) * 1040 - 20,
          o = 40 + R(r * 2.9) * 110,
          a = Math.sin(t * 0.8 + r * 1.7) * 8;
        ((e.strokeStyle = r % 2 ? "#243d27" : "#2f5131"),
          (e.lineWidth = 3),
          e.beginPath(),
          e.moveTo(i, -10),
          e.quadraticCurveTo(i + a, o * 0.5, i + a * 1.6, o),
          e.stroke(),
          (e.fillStyle = "#3f6b3a"));
        for (let c = 1; c < 5; c++) {
          const l = c / 5;
          (e.beginPath(),
            e.ellipse(
              i + a * 1.6 * l + (c % 2 ? 5 : -5),
              o * l,
              6,
              3,
              c % 2 ? 0.6 : -0.6,
              0,
              w,
            ),
            e.fill());
        }
      }
      const s = e.createRadialGradient(500, 320, 260, 500, 320, 700);
      (s.addColorStop(0, "rgba(10,20,14,0)"),
        s.addColorStop(1, "rgba(10,20,14,0.45)"),
        (e.fillStyle = s),
        e.fillRect(-200, -200, 1400, 1e3),
        e.restore());
    },
    spawn(e) {
      (this.fx.length > 700 && this.fx.splice(0, this.fx.length - 700),
        this.fx.push({
          age: 0,
          vx: 0,
          vr: 0,
          vz: 0,
          vy: 0,
          g: 0,
          rot: 0,
          vrot: 0,
          size: 4,
          ...e,
        }));
    },
    ring(e, t, s, r, i = 90, o = 0.5, a = 6) {
      this.rings.push({
        x: e,
        r: t,
        z: s,
        color: r,
        max: i,
        life: o,
        w: a,
        age: 0,
      });
    },
    emit(e, t, s, r, i, o, a = 3, c = 120) {
      const l = Math.round(r * (this.reducedMotion ? 0.35 : 1));
      for (let d = 0; d < l; d++) {
        const f = Math.random() * w,
          h = a * (0.35 + Math.random());
        this.spawn({
          k: i,
          x: e,
          r: t,
          z: s,
          vx: Math.cos(f) * h,
          vr: Math.sin(f) * h,
          vz: c * (0.3 + Math.random()),
          g: i === "petal" ? 120 : 220,
          life: m(0.5, 1.2),
          size: m(3, 6),
          rot: Math.random() * w,
          vrot: m(-9, 9),
          color: ne(o),
        });
      }
    },
    showText(e, t, s) {
      this.flashText = { text: e, sub: t, color: s, age: 0, life: 1.5 };
    },
    sakuraDash() {
      return this.flightCooldown > 0
        ? !1
        : ((this.flight = 3),
          (this.flightCooldown = 12),
          (this.burst = 0.8),
          this.ring(this.x, this.row, 10, "#ff9ccc", 120, 0.6, 8),
          this.ring(this.x, this.row, 30, "#ffffff", 70, 0.4, 4),
          this.emit(this.x, this.row, 30, 36, "petal", at, 3.5, 160),
          this.showText(
            "\u685C\u30C0\u30C3\u30B7\u30E5",
            "SAKURA DASH",
            "#ffb3d1",
          ),
          (this.flash = 0.25),
          (this.flashColor = "255,200,225"),
          this.sfx("dash"),
          this.events.skills?.(
            Math.ceil(this.flightCooldown),
            Math.ceil(this.shieldCooldown),
          ),
          !0);
    },
    onSakuraPulse() {
      (this.ring(this.x, this.row, 14, "#ff9ccc", 260, 0.9, 12),
        this.ring(this.x, this.row, 14, "#a8f4ff", 200, 0.75, 6),
        this.ring(this.x, this.row, 14, "#ffffff", 140, 0.5, 4),
        this.emit(this.x, this.row, 24, 60, "petal", at, 6, 200),
        this.emit(
          this.x,
          this.row,
          24,
          24,
          "star",
          ["#ffffff", "#ffe38a", "#a8f4ff"],
          5,
          160,
        ),
        this.showText("\u685C\u30D1\u30EB\u30B9", "SAKURA PULSE", "#ff9ccc"),
        (this.flash = 0.45),
        (this.flashColor = "255,170,210"),
        (this.shake = Math.max(this.shake, 0.18)),
        this.sfx("pulse"));
    },
    onLaser(e, t, s) {
      this.lasers.length > 30 && this.lasers.splice(0, this.lasers.length - 30);
      const r = this.space ? 22 : 40;
      for (let a = 0; a < 5; a++)
        this.spawn({
          k: "star",
          x: e + m(-0.15, 0.15),
          r: this.row + 0.3,
          z: r,
          vx: m(-1.5, 1.5),
          vr: m(0.5, 2.5),
          vz: m(20, 80),
          g: 60,
          life: m(0.2, 0.4),
          size: m(2, 4),
          color: ne(["#ffffff", "#a8f4ff", "#ff9ccc"]),
        });
      const i = this.space ? this.rockZ(t) : 16,
        o = this.tierInfo(this.tier);
      s &&
        (this.ring(e, t, i, o.color, 95, 0.45, 7),
        this.ring(e, t, i, "#a8f4ff", 60, 0.3, 4),
        this.emit(e, t, i + 2, 12, "petal", at, 4, 140),
        (this.flash = Math.max(this.flash, 0.12)),
        (this.flashColor = "255,190,230"));
    },
    explode(e, t) {
      const s = ["#ffffff", "#ff9ccc", "#9ff3ff", "#ffe38a", "#d8a6ff"],
        r = this.reducedMotion ? 10 : 34;
      for (let i = 0; i < r; i++) {
        const o = Math.random() * w,
          a = 1.5 + Math.random() * 4.5;
        this.sparks.push({
          x: e,
          r: t,
          z: 16,
          vx: Math.cos(o) * a,
          vr: Math.sin(o) * a,
          vz: 40 + Math.random() * 160,
          age: 0,
          life: 0.45 + Math.random() * 0.5,
          color: s[i % s.length],
        });
      }
      for (let i = 0; i < (this.reducedMotion ? 2 : 6); i++)
        this.spawn({
          k: "smoke",
          x: e + m(-0.3, 0.3),
          r: t + m(-0.3, 0.3),
          z: m(10, 30),
          vz: m(10, 40),
          life: m(0.5, 0.9),
          size: m(10, 18),
          color: "#c9b8e8",
        });
      for (let i = 0; i < (this.reducedMotion ? 2 : 7); i++) {
        const o = Math.random() * w;
        this.spawn({
          k: "debris",
          x: e,
          r: t,
          z: 18,
          vx: Math.cos(o) * m(2, 5),
          vr: Math.sin(o) * m(2, 5),
          vz: m(80, 200),
          g: 400,
          life: m(0.5, 0.9),
          size: m(3, 6),
          rot: Math.random() * w,
          vrot: m(-12, 12),
          color: ne(["#ac8e9f", "#9ba8bd", "#d4b5c0"]),
        });
      }
    },
    onDragonFlight() {
      (this.ring(this.x, this.row, 8, "#8ff3ff", 170, 0.7, 10),
        this.ring(this.x, this.row, 8, "#ff6fb5", 120, 0.55, 6),
        this.ring(this.x, this.row, 50, "#ffe38a", 90, 0.45, 4),
        this.emit(this.x, this.row, 40, 46, "star", br, 5, 200));
      for (let e = 0; e < 10; e++)
        this.spawn({
          k: "smoke",
          x: this.x + m(-0.6, 0.6),
          r: this.row + m(-0.6, 0.6),
          z: 4,
          vx: m(-1, 1),
          vr: m(-1, 1),
          vz: m(5, 25),
          life: m(0.5, 0.9),
          size: m(12, 20),
          color: "#a99bd6",
        });
      (this.showText("\u9F8D\u306E\u98DB\u7FD4", "DRAGON FLIGHT", "#8ff3ff"),
        (this.flash = 0.4),
        (this.flashColor = "160,240,255"),
        (this.shake = Math.max(this.shake, 0.22)),
        this.sfx("roar"));
    },
    onAegis() {
      (this.ring(this.x, this.row, 20, "#ffe38a", 120, 0.6, 8),
        this.emit(
          this.x,
          this.row,
          30,
          20,
          "star",
          ["#ffe38a", "#ffffff"],
          3,
          120,
        ),
        this.sfx("aegis"));
    },
    onLaunch() {
      (this.ring(this.x, this.row, 10, "#a8f4ff", 200, 0.8, 10),
        this.ring(this.x, this.row, 10, "#ff9ccc", 140, 0.6, 6),
        this.showText(
          "\u30B9\u30BF\u30FC\u30ED\u30FC\u30F3\u30C1",
          "STARLAUNCH \xB7 LASERS ONLINE",
          "#a8f4ff",
        ),
        (this.flash = 0.5),
        (this.flashColor = "200,240,255"),
        this.sfx("launch"));
    },
    updateExtras(e) {
      for (const s of this.fx)
        ((s.age += e),
          (s.rot += s.vrot * e),
          s.s
            ? ((s.x += s.vx * e), (s.y += s.vy * e), (s.vy += s.g * e))
            : ((s.x += s.vx * e),
              (s.r += s.vr * e),
              (s.z = Math.max(0, s.z + s.vz * e)),
              (s.vz -= s.g * e),
              s.k === "petal" &&
                ((s.vx *= 1 - e * 1.5),
                (s.vr *= 1 - e * 1.5),
                (s.vz = Math.max(s.vz, -40)))));
      this.fx = this.fx.filter((s) => s.age < s.life);
      for (const s of this.rings) s.age += e;
      if (
        ((this.rings = this.rings.filter((s) => s.age < s.life)),
        this.flashText &&
          (this.flashText.age += e) > this.flashText.life &&
          (this.flashText = null),
        (this.flash = Math.max(0, this.flash - e * 2.5)),
        this.updateFireworks(e),
        this.death)
      )
        return;
      const t = this.world.id;
      if (
        (t === "frog" && this.updateFrog(e),
        t === "chicken" && this.updateChicken(e),
        (this.trailTimer -= e),
        this.trailTimer <= 0 &&
          ((this.trailTimer = this.reducedMotion ? 0.12 : 0.03),
          t === "nova" &&
            this.flight > 0 &&
            !this.space &&
            this.spawn({
              k: "petal",
              x: this.x + m(-0.4, 0.4),
              r: this.row + m(-0.5, 0.2),
              z: 50 + m(-10, 15),
              vx: m(-0.6, 0.6),
              vr: m(-1.4, -0.4),
              vz: m(-20, 10),
              g: 30,
              life: m(0.7, 1.3),
              size: m(3, 5.5),
              rot: Math.random() * w,
              vrot: m(-6, 6),
              color: ne(at),
            }),
          t === "dragon" &&
            this.flight > 0 &&
            (this.spawn({
              k: "star",
              x: this.x + m(-0.5, 0.5),
              r: this.row + m(-0.4, 0.4),
              z: 60 + m(-14, 14),
              vx: m(-0.5, 0.5),
              vr: m(-2, -0.8),
              vz: m(-30, 10),
              g: 0,
              life: m(0.5, 0.9),
              size: m(2.5, 5),
              color: ne(br),
            }),
            Math.random() < 0.5 &&
              this.spawn({
                k: "spark",
                x: this.x + m(-0.3, 0.3),
                r: this.row - 0.3,
                z: 55,
                vx: m(-0.4, 0.4),
                vr: m(-3, -1.5),
                vz: m(-10, 10),
                life: 0.35,
                size: 3,
                color: ne(["#8ff3ff", "#ff6fb5"]),
              })),
          t === "nova" && this.space))
      ) {
        const s = this.project(this.x, this.row, 12);
        this.spawn({
          k: "ember",
          s: !0,
          x: s.x + m(-4, 4),
          y: s.y + 30,
          vx: m(-25, -5),
          vy: m(60, 130),
          life: m(0.3, 0.6),
          size: m(2, 4.5),
          color: ne(["#ffd1e6", "#ffe38a", "#a8f4ff", "#ff9ccc"]),
        });
      }
      if (
        this.prevFlight > 0 &&
        this.flight <= 0 &&
        (t === "dragon" || (t === "nova" && !this.space))
      ) {
        this.ring(
          this.x,
          this.row,
          4,
          t === "dragon" ? "#8ff3ff" : "#ff9ccc",
          90,
          0.45,
          6,
        );
        for (let s = 0; s < 8; s++)
          this.spawn({
            k: "smoke",
            x: this.x + m(-0.5, 0.5),
            r: this.row + m(-0.5, 0.5),
            z: 2,
            vx: m(-1.2, 1.2),
            vr: m(-1.2, 1.2),
            vz: m(4, 20),
            life: m(0.4, 0.7),
            size: m(8, 14),
            color: t === "dragon" ? "#9d90cf" : "#f3c6d9",
          });
      }
      ((this.prevFlight = this.flight),
        t === "dragon" &&
          (this.updateTrains(e), this.updateVillageFx(), this.updateEvents(e)));
    },
    railRoll(e) {
      return e >= 5 && R(this.seed * 0.71 + e * 7.13) < 0.17;
    },
    isRail(e) {
      return this.railRoll(e) && !this.railRoll(e - 1);
    },
    trainInfo(e) {
      const t = 7 + R(e * 3.1 + this.seed) * 5,
        s = R(e * 9.7 + this.seed * 0.5) * t,
        r = this.hard ? 30 : 22,
        i = 34 / r,
        o = me(this.time + s, t),
        a = me(e, 2) === 0 ? 1 : -1,
        c = o < i;
      return {
        P: t,
        ph: o,
        travel: i,
        dir: a,
        speed: r,
        passing: c,
        warn: c || o > t - 2,
        pass: Math.floor((this.time + s) / t),
        x: a > 0 ? -11 + o * r : 23 - o * r,
      };
    },
    trainHazards(e) {
      const t = this.trainInfo(e);
      return t.passing
        ? [{ index: 0, x: t.x, len: 8, dir: t.dir, speed: t.speed, train: !0 }]
        : [];
    },
    updateTrains(e) {
      this.bellTimer -= e;
      let t = !1;
      for (let s = this.row - 2; s <= this.row + 6; s++) {
        if (this.kind(s) !== "rail") continue;
        const r = this.trainInfo(s);
        r.warn && !r.passing && Math.abs(s - this.row) <= 4 && (t = !0);
        const i = `${s}:${r.pass}`;
        if (
          (r.passing &&
            !this.trainSeen.has(i) &&
            (this.trainSeen.add(i),
            Math.abs(s - this.row) <= 3 && this.sfx("train"),
            Math.abs(s - this.row) <= 1 &&
              (this.shake = Math.max(this.shake, 0.14))),
          r.passing && Math.random() < 0.5)
        ) {
          const o = r.x + m(-3.5, 3.5);
          o > -4 &&
            o < 16 &&
            this.spawn({
              k: "spark",
              x: o,
              r: s - 0.1,
              z: 40,
              vx: m(-2, 2) - r.dir * 3,
              vr: m(-1, 1),
              vz: m(40, 120),
              g: 300,
              life: m(0.2, 0.45),
              size: 2.5,
              color: ne(["#fff7c2", "#8ff3ff", "#ffffff"]),
            });
        }
      }
      (t && this.bellTimer <= 0 && ((this.bellTimer = 0.5), this.sfx("bell")),
        this.trainSeen.size > 60 &&
          (this.trainSeen = new Set([...this.trainSeen].slice(-30))));
    },
    isVillage(e) {
      return (
        this.kind(e) === "grass" && e > 1 && R(e * 2.9 + this.seed * 0.3) > 0.5
      );
    },
    updateVillageFx() {
      if (this.reducedMotion || Math.random() > 0.25) return;
      const e = Math.floor(this.camera) + Math.floor(Math.random() * 16) - 3;
      this.isVillage(e) &&
        (Math.floor(R(e * 5.1 + this.seed) * 4) === 1
          ? this.spawn({
              k: "smoke",
              x: 13.4 + m(-0.1, 0.1),
              r: e + m(-0.1, 0.1),
              z: 30,
              vx: 0.1,
              vr: m(0.1, 0.3),
              vz: m(15, 30),
              life: m(0.9, 1.5),
              size: m(6, 10),
              color: "#e8e2f4",
            })
          : this.spawn({
              k: "petal",
              x: m(11.5, 15),
              r: e + m(-0.4, 0.4),
              z: m(40, 60),
              vx: m(-0.8, -0.2),
              vr: m(-0.3, 0.3),
              vz: m(-20, -5),
              g: 10,
              life: m(1.2, 2),
              size: m(2.5, 4),
              rot: Math.random() * w,
              vrot: m(-5, 5),
              color: ne(at),
            }));
    },
    updateEvents(e) {
      if (this.bestRow < 70 || this.mode !== "playing") return;
      this.eventsOn ||
        ((this.eventsOn = !0), (this.nextEvent = 2.5 + Math.random() * 3));
      const t = this.event;
      if (t) {
        ((t.age += e),
          this.tickEvent(t, e),
          t.age >= t.life &&
            ((this.lastEventId = t.id),
            (this.event = null),
            (this.nextEvent = 9 + Math.random() * 11)));
        return;
      }
      (this.updateEventMeteors(e),
        (this.nextEvent -= e),
        this.nextEvent <= 0 && this.startEvent());
    },
    startEvent() {
      const e = Object.keys(yr).filter((r) => r !== this.lastEventId),
        t = ne(e),
        s = yr[t];
      ((this.event = { id: t, ...s, age: 0, spawn: 0 }),
        this.events.message?.(s.msg),
        this.showText(s.jp, s.name, s.color),
        this.sfx("event"),
        t === "kitsune" &&
          ((this.shield = Math.max(this.shield, 3)),
          this.ring(this.x, this.row, 20, "#8ff3ff", 140, 0.7, 8)),
        t === "blackout" &&
          ((this.flash = 0.3), (this.flashColor = "180,140,255")));
    },
    tickEvent(e, t) {
      e.spawn -= t;
      const s = e.age < e.life - 0.8;
      if (
        (e.id === "hanabi" &&
          s &&
          e.spawn <= 0 &&
          ((e.spawn = m(0.3, 0.75)),
          this.fireworks.push({
            x: m(80, 920),
            y: 640,
            ty: m(50, 250),
            vy: -m(520, 680),
            color: ne([
              "#ff4fa3",
              "#ffd84f",
              "#4ff0ff",
              "#9b7bff",
              "#ff8a5c",
              "#7dff9b",
            ]),
            trail: [],
          })),
        e.id === "meteor" && s && e.spawn <= 0)
      ) {
        e.spawn = m(0.45, 0.8);
        const r = Math.random() < 0.35,
          i = r
            ? this.row
            : Math.max(this.bestRow - 5, this.row + Math.floor(m(-1, 6))),
          o = r
            ? Math.round(this.x)
            : Math.max(0, Math.min(10, Math.round(this.x + m(-4, 4))));
        this.eventMeteors.push({ x: o, r: i, t: 1.25, life: 1.25 });
      }
      (this.updateEventMeteors(t),
        e.id === "kitsune" &&
          s &&
          e.spawn <= 0 &&
          ((e.spawn = m(0.18, 0.35)),
          this.spawn({
            k: "spirit",
            s: !0,
            x: -40,
            y: m(110, 520),
            vx: m(110, 190),
            vy: m(-18, 18),
            life: 10,
            size: m(9, 15),
            color: ne(["#8ff3ff", "#c6b4ff", "#ffffff", "#ffb36b"]),
            ph: Math.random() * w,
          })),
        e.id === "sakura" &&
          e.spawn <= 0 &&
          ((e.spawn = this.reducedMotion ? 0.08 : 0.015),
          s &&
            this.spawn({
              k: "petal",
              s: !0,
              x: m(-100, 950),
              y: -20,
              vx: m(140, 260),
              vy: m(70, 150),
              life: 6,
              size: m(4, 8),
              rot: Math.random() * w,
              vrot: m(-8, 8),
              color: ne(at),
            })));
    },
    updateEventMeteors(e) {
      for (const t of this.eventMeteors)
        ((t.t -= e),
          t.t <= 0 &&
            !t.done &&
            ((t.done = !0),
            this.explode(t.x, t.r),
            this.ring(t.x, t.r, 4, "#ff8a5c", 110, 0.5, 8),
            this.ring(t.x, t.r, 4, "#ffe38a", 70, 0.35, 4),
            (this.shake = Math.max(this.shake, 0.2)),
            this.sfx("boom"),
            !this.death &&
              this.flight <= 0 &&
              this.row === t.r &&
              Math.abs(this.x - t.x) < 0.6 &&
              this.lose(
                "A falling star hit you! Watch the glowing circles during meteor showers.",
              )));
      this.eventMeteors = this.eventMeteors.filter((t) => !t.done);
    },
    updateFireworks(e) {
      for (const t of this.fireworks)
        if (
          (t.trail.push([t.x, t.y]),
          t.trail.length > 8 && t.trail.shift(),
          (t.y += t.vy * e),
          (t.vy += 260 * e),
          !t.done && (t.y <= t.ty || t.vy >= -40))
        ) {
          t.done = !0;
          const s = this.reducedMotion ? 18 : 56,
            r = ne(["#ffffff", "#ffe38a", t.color]);
          for (let i = 0; i < s; i++) {
            const o = (i / s) * w + Math.random() * 0.1,
              a = m(120, 230) * (i % 2 ? 1 : 0.65);
            this.spawn({
              k: "fw",
              s: !0,
              x: t.x,
              y: t.y,
              vx: Math.cos(o) * a,
              vy: Math.sin(o) * a,
              g: 120,
              life: m(1, 1.6),
              size: m(2, 3.5),
              color: i % 3 ? t.color : r,
            });
          }
          this.sfxTimer <= this.time &&
            ((this.sfxTimer = this.time + 0.25), this.sfx("firework"));
        }
      this.fireworks = this.fireworks.filter((t) => !t.done);
    },
    faceT(e, t, s, r, i, o) {
      const a = this.project(e, s, r),
        c = this.project(t, s, r),
        l = this.project(t, s, i),
        d = this.project(e, s, i);
      this.poly(
        [
          [a.x, a.y],
          [c.x, c.y],
          [l.x, l.y],
          [d.x, d.y],
        ],
        o,
      );
    },
    faceX(e, t, s, r, i, o) {
      const a = this.project(e, t, r),
        c = this.project(e, s, r),
        l = this.project(e, s, i),
        d = this.project(e, t, i);
      this.poly(
        [
          [a.x, a.y],
          [c.x, c.y],
          [l.x, l.y],
          [d.x, d.y],
        ],
        o,
      );
    },
    glow(e, t, s, r, i = 1) {
      const o = this.ctx,
        a = o.createRadialGradient(e, t, 0, e, t, s);
      (a.addColorStop(0, `rgba(${r},${i})`),
        a.addColorStop(1, `rgba(${r},0)`),
        (o.fillStyle = a),
        o.beginPath(),
        o.arc(e, t, s, 0, w),
        o.fill());
    },
    star4(e, t, s, r, i) {
      const o = this.ctx;
      (o.save(),
        o.translate(e, t),
        o.rotate(r),
        (o.fillStyle = i),
        o.beginPath());
      for (let a = 0; a < 8; a++) {
        const c = (a * Math.PI) / 4,
          l = a % 2 ? s * 0.28 : s;
        o.lineTo(Math.cos(c) * l, Math.sin(c) * l);
      }
      (o.closePath(), o.fill(), o.restore());
    },
    petal(e, t, s, r, i, o = 1) {
      const a = this.ctx;
      (a.save(),
        (a.globalAlpha *= o),
        a.translate(e, t),
        a.rotate(r),
        (a.fillStyle = i),
        a.beginPath(),
        a.moveTo(0, s),
        a.quadraticCurveTo(-s * 0.9, 0, -s * 0.25, -s),
        a.lineTo(0, -s * 0.7),
        a.lineTo(s * 0.25, -s),
        a.quadraticCurveTo(s * 0.9, 0, 0, s),
        a.fill(),
        a.restore());
    },
    sakuraFlower(e, t, s, r, i, o = 1) {
      for (let c = 0; c < 5; c++) {
        const l = r + (c * w) / 5;
        this.petal(
          e + Math.cos(l) * s * 0.55,
          t + Math.sin(l) * s * 0.55,
          s * 0.55,
          l + Math.PI / 2,
          i,
          o,
        );
      }
      const a = this.ctx;
      (a.save(),
        (a.globalAlpha *= o),
        (a.fillStyle = "#ffe38a"),
        a.beginPath(),
        a.arc(e, t, s * 0.18, 0, w),
        a.fill(),
        a.restore());
    },
    behindCharacter(e, t, s) {
      const r = this.ctx,
        i = this.world.id,
        o = this.reducedMotion ? 0 : this.time;
      if (i === "nova" && this.flight > 0 && !this.space) {
        const a = this.project(e - 0.1, t, s + 40),
          c = Math.sin(o * 14) * 0.35;
        (r.save(),
          (r.globalCompositeOperation = "lighter"),
          this.glow(a.x, a.y, 70, "255,150,200", 0.35),
          r.restore());
        for (const l of [-1, 1])
          for (let d = 0; d < 2; d++) {
            (r.save(),
              r.translate(a.x, a.y),
              r.rotate(l * (0.9 + d * 0.5) + l * c));
            const f = d ? 38 : 52,
              h = r.createLinearGradient(0, 0, 0, -f);
            (h.addColorStop(0, "rgba(255,200,225,0.95)"),
              h.addColorStop(1, "rgba(255,120,180,0.25)"),
              (r.fillStyle = h),
              r.beginPath(),
              r.moveTo(0, 0),
              r.quadraticCurveTo(-f * 0.45, -f * 0.5, 0, -f),
              r.quadraticCurveTo(f * 0.45, -f * 0.5, 0, 0),
              r.fill(),
              (r.strokeStyle = "rgba(255,255,255,0.7)"),
              (r.lineWidth = 1.2),
              r.stroke(),
              r.restore());
          }
      }
      if (i === "dragon") {
        const a = this.project(e, t, s + 26),
          c = this.flight > 0;
        (r.save(), (r.globalCompositeOperation = "lighter"));
        const l = 0.5 + Math.sin(o * 4) * 0.5;
        if (
          (this.glow(
            a.x,
            a.y,
            (c ? 78 : 44) + l * 8,
            c ? "120,220,255" : "140,110,255",
            c ? 0.45 : 0.22,
          ),
          c)
        )
          for (let f = 0; f < 7; f++) {
            const h =
                -Math.PI / 2 + (f - 3) * 0.32 + Math.sin(o * 9 + f) * 0.08,
              u = 50 + Math.sin(o * 13 + f * 2) * 14;
            ((r.strokeStyle =
              f % 2 ? "rgba(255,111,181,0.5)" : "rgba(143,243,255,0.55)"),
              (r.lineWidth = 6),
              (r.lineCap = "round"),
              r.beginPath(),
              r.moveTo(a.x + Math.cos(h) * 18, a.y + 10 + Math.sin(h) * 18),
              r.quadraticCurveTo(
                a.x + Math.cos(h) * u * 0.6 + Math.sin(o * 7 + f) * 6,
                a.y + Math.sin(h) * u * 0.6,
                a.x + Math.cos(h) * u,
                a.y + Math.sin(h) * u,
              ),
              r.stroke());
          }
        if ((r.restore(), c)) {
          const f = Math.sin(o * 20) * 16;
          for (const h of [-1, 1]) {
            const u = this.project(e - 0.1, t + h * 0.25, s + 34),
              g = this.project(e - 0.45, t + h * 1.25, s + 60 + f),
              x = this.project(e - 0.6, t + h * 0.85, s + 30 + f * 0.4),
              y = this.project(e - 0.15, t + h * 0.8, s + 18 + f * 0.2),
              v = r.createLinearGradient(u.x, u.y, g.x, g.y);
            (v.addColorStop(0, "rgba(80,60,200,0.95)"),
              v.addColorStop(1, "rgba(143,243,255,0.75)"),
              (r.fillStyle = v),
              r.beginPath(),
              r.moveTo(u.x, u.y),
              r.lineTo(g.x, g.y),
              r.quadraticCurveTo(x.x, x.y, y.x, y.y),
              r.closePath(),
              r.fill(),
              (r.strokeStyle = "#ffe38a"),
              (r.lineWidth = 2),
              r.beginPath(),
              r.moveTo(u.x, u.y),
              r.lineTo(g.x, g.y),
              r.stroke(),
              (r.strokeStyle = "rgba(255,111,181,0.8)"),
              (r.lineWidth = 1.2),
              r.beginPath(),
              r.moveTo(u.x, u.y),
              r.lineTo(x.x, x.y),
              r.stroke());
          }
        }
        for (let f = 1; f <= 5; f++) {
          const h = Math.sin(o * 4 - f * 0.7) * 0.07 * f,
            u = 1 - f * 0.14;
          this.cube(
            e - 0.28 - f * 0.15,
            t - 0.05 + h,
            0.2 * u,
            0.18 * u,
            9 * u,
            f % 2 ? "#5a4bd6" : "#4c3fc4",
            "#3a2f9e",
            "#ffcf5a",
            s + 6 + f * 2.5,
          );
        }
        const d = this.project(
          e - 1.08,
          t - 0.05 + Math.sin(o * 4 - 3.5) * 0.35,
          s + 22,
        );
        (r.save(),
          (r.globalCompositeOperation = "lighter"),
          this.glow(d.x, d.y, 12, "255,111,181", 0.8),
          r.restore());
      }
    },
    afterCharacter(e, t, s) {
      if (
        (this.world.id === "frog" &&
          this.frogSkin === "king" &&
          this.drawKingSkin(e, t, s),
        this.world.id !== "dragon")
      )
        return;
      const r = this.ctx,
        i = this.reducedMotion ? 0 : this.time,
        o = this.flight > 0;
      for (let l = 0; l < 3; l++)
        for (let d = 0; d < 4; d++) {
          const f = e - 0.22 + d * 0.14 + (l % 2) * 0.07,
            h = this.project(f, t - 0.276, s + 9 + l * 6);
          ((r.fillStyle = l % 2 ? "#7a6cf0" : "#8d82ff"),
            r.beginPath(),
            r.moveTo(h.x, h.y - 2.5),
            r.lineTo(h.x + 2.6, h.y),
            r.lineTo(h.x, h.y + 2.5),
            r.lineTo(h.x - 2.6, h.y),
            r.fill());
        }
      const a = this.project(e + 0.3, t, s + 17);
      (r.save(),
        (r.globalCompositeOperation = "lighter"),
        this.glow(a.x, a.y, 9, "143,243,255", 0.9),
        r.restore(),
        this.star4(a.x, a.y, 4, i * 2, "#ffffff"));
      for (const l of [-1, 1]) {
        const d = this.project(e - 0.02, t + 0.12 + l * 0.13, s + 47),
          f = this.project(e - 0.14, t + 0.12 + l * 0.13, s + 47),
          h = this.project(e - 0.34, t + 0.12 + l * 0.3, s + 68);
        ((r.fillStyle = "#ffcf5a"),
          r.beginPath(),
          r.moveTo(d.x, d.y),
          r.quadraticCurveTo(d.x - 2, (d.y + h.y) / 2, h.x, h.y),
          r.lineTo(f.x, f.y),
          r.closePath(),
          r.fill(),
          (r.strokeStyle = "#b8862a"),
          (r.lineWidth = 1),
          r.stroke());
      }
      for (let l = 0; l < 5; l++) {
        const d = Math.sin(i * (o ? 14 : 5) + l * 0.9) * (o ? 7 : 3),
          f = this.project(
            e - 0.24,
            t + 0.12 + (l - 2) * 0.09,
            s + 30 + l * 3.5,
          ),
          h = this.project(
            e - 0.6 - l * 0.03,
            t + 0.12 + (l - 2) * 0.14,
            s + 38 + l * 3 + d,
          );
        ((r.fillStyle = l % 2 ? "#ff6fb5" : "#8ff3ff"),
          r.beginPath(),
          r.moveTo(f.x - 3, f.y),
          r.quadraticCurveTo((f.x + h.x) / 2, (f.y + h.y) / 2 - 6, h.x, h.y),
          r.lineTo(f.x + 3, f.y + 3),
          r.closePath(),
          r.fill());
      }
      const c = !this.reducedMotion && me(this.time, 4.2) < 0.12;
      for (const l of [-0.11, 0.1]) {
        const d = this.project(e + 0.24, t + 0.12 + l, s + 35);
        if (c) {
          ((r.strokeStyle = "#1b1440"),
            (r.lineWidth = 2),
            r.beginPath(),
            r.moveTo(d.x - 4, d.y),
            r.lineTo(d.x + 4, d.y - 2),
            r.stroke());
          continue;
        }
        ((r.fillStyle = "#1b1440"),
          r.beginPath(),
          r.ellipse(d.x, d.y, 4.4, 6.4, -0.4, 0, w),
          r.fill());
        const f = r.createLinearGradient(d.x, d.y - 5, d.x, d.y + 5);
        (f.addColorStop(0, o ? "#ffffff" : "#8ff3ff"),
          f.addColorStop(1, "#6d4dff"),
          (r.fillStyle = f),
          r.beginPath(),
          r.ellipse(d.x + 0.4, d.y + 0.8, 3.3, 5, -0.4, 0, w),
          r.fill(),
          (r.fillStyle = "#1b1440"),
          r.beginPath(),
          r.ellipse(d.x + 0.5, d.y + 0.8, 0.9, 3.4, -0.4, 0, w),
          r.fill(),
          (r.fillStyle = "#ffffff"),
          r.fillRect(d.x - 2, d.y - 3.6, 2.4, 2.4),
          r.fillRect(d.x + 1.2, d.y + 1.4, 1.1, 1.1),
          (r.strokeStyle = "#1b1440"),
          (r.lineWidth = 1.6),
          r.beginPath(),
          r.moveTo(d.x - 4.5, d.y - 5.5),
          r.lineTo(d.x + 4.5, d.y - 8.5),
          r.stroke(),
          o &&
            (r.save(),
            (r.globalCompositeOperation = "lighter"),
            this.glow(d.x, d.y, 9, "143,243,255", 0.7),
            r.restore()));
      }
      for (let l = 0; l < 3; l++) {
        const d = i * 2.2 + (l * w) / 3,
          f = this.project(
            e + Math.cos(d) * 0.7,
            t + Math.sin(d) * 0.5,
            s + 30 + Math.sin(d * 2) * 12,
          );
        this.star4(
          f.x,
          f.y,
          4 + Math.sin(i * 6 + l) * 1.5,
          d,
          l === 1 ? "#ffe38a" : "#ffffff",
        );
      }
      if (o) {
        const l = this.project(e, t, s + 20);
        (r.save(), (r.globalCompositeOperation = "lighter"));
        for (let f = 0; f < 14; f++) {
          const h = R(f * 3.7 + Math.floor(this.time * 18)) * w,
            u = 50 + R(f * 1.3 + Math.floor(this.time * 18)) * 30;
          ((r.strokeStyle = `rgba(220,245,255,${0.25 + R(f) * 0.35})`),
            (r.lineWidth = 1.5),
            r.beginPath(),
            r.moveTo(l.x + Math.cos(h) * u, l.y + Math.sin(h) * u * 0.7),
            r.lineTo(
              l.x + Math.cos(h) * (u + 40),
              l.y + Math.sin(h) * (u + 40) * 0.7,
            ),
            r.stroke());
        }
        const d = this.project(e, t, 0);
        for (let f = 0; f < 2; f++) {
          const h = me(this.time * 1.8 + f * 0.5, 1);
          ((r.strokeStyle = `rgba(143,243,255,${(1 - h) * 0.7})`),
            (r.lineWidth = 2),
            r.beginPath(),
            r.ellipse(d.x, d.y, 14 + h * 40, 6 + h * 18, 0, 0, w),
            r.stroke());
        }
        r.restore();
      }
    },
    drawLasers() {
      if (!this.lasers.length && !this.sparks.length) return this.drawSparks();
      const e = this.ctx;
      (e.save(), (e.globalCompositeOperation = "lighter"));
      const t = this.space ? 22 : 40;
      for (const s of this.lasers) {
        const r = s.age / 0.35,
          i = 1 - r,
          o = Math.min(1, s.age / 0.05),
          a = s.offs || (this.space ? [-0.45, 0, 0.45] : [0]),
          c = this.tierInfo(s.tier || 1),
          l = s.width || 1,
          d = a.length > 1;
        let f = s.from,
          h = t;
        if (
          (a.forEach((u, g) => {
            const x = s.ends ? s.ends[g] : s.to,
              y = s.from + (x - s.from) * o,
              v = this.space ? Math.max(t, this.rockZ(y)) : t,
              N = u === 0 || !d,
              S = this.project(s.x + u, s.from + 0.3, t),
              k = this.project(s.x + u, y, v),
              O = (N ? 1 : 0.7) * l;
            u === 0 && ((f = y), (h = v));
            for (const [Z, F] of [
              [34, `rgba(${c.rgb},0.16)`],
              [20, `rgba(${c.rgb},0.32)`],
              [10, `rgba(${c.core},0.85)`],
              [4, "rgba(255,255,255,1)"],
            ])
              ((e.strokeStyle = F),
                (e.lineWidth = Z * i * O + 0.6),
                (e.lineCap = "round"),
                e.beginPath(),
                e.moveTo(S.x, S.y),
                e.lineTo(k.x, k.y),
                e.stroke());
            const I = k.x - S.x,
              $ = k.y - S.y,
              L = Math.hypot(I, $) || 1,
              C = -$ / L,
              B = I / L;
            for (const [Z, F] of [
              [0, c.rgb],
              [Math.PI, c.core],
            ]) {
              ((e.strokeStyle = `rgba(${F},${0.85 * i})`),
                (e.lineWidth = (N ? 2.2 : 1.4) * Math.sqrt(l)),
                e.beginPath());
              for (let _ = 0; _ <= 28; _++) {
                const he = _ / 28,
                  ye = (N ? 8 : 5) * l * i * Math.min(1, he * 4),
                  we = Math.sin((he * L) / 13 - this.time * 34 + Z) * ye;
                e.lineTo(S.x + I * he + C * we, S.y + $ * he + B * we);
              }
              e.stroke();
            }
            if (
              (this.glow(S.x, S.y, (30 * i + 4) * Math.sqrt(l), c.rgb, 0.9),
              this.star4(
                S.x,
                S.y,
                ((N ? 26 : 16) * i + 3) * Math.sqrt(l),
                this.time * 8,
                `rgba(255,255,255,${i})`,
              ),
              (o < 1 || r < 0.3) &&
                this.glow(k.x, k.y, 18 * i * l + 4, c.core, 0.9),
              s.hits && s.hits[g])
            ) {
              const Z = 22 + r * 80 * Math.sqrt(l),
                F = e.createRadialGradient(k.x, k.y, 0, k.x, k.y, Z);
              (F.addColorStop(0, `rgba(255,255,255,${i})`),
                F.addColorStop(0.3, `rgba(${c.rgb},${0.85 * i})`),
                F.addColorStop(0.7, `rgba(${c.core},${0.35 * i})`),
                F.addColorStop(1, `rgba(${c.rgb},0)`),
                (e.fillStyle = F),
                e.beginPath(),
                e.arc(k.x, k.y, Z, 0, w),
                e.fill(),
                this.star4(
                  k.x,
                  k.y,
                  40 * i + 6,
                  r * 3,
                  `rgba(255,240,250,${i})`,
                ),
                (e.strokeStyle = `rgba(255,227,138,${i})`),
                (e.lineWidth = 3 * i + 0.5),
                e.beginPath(),
                e.ellipse(k.x, k.y, Z * 0.9, Z * 0.5, 0, 0, w),
                e.stroke());
            }
          }),
          !d || a.includes(0))
        )
          for (let u = 0; u < 4; u++) {
            const g = (r * 2.4 + u / 4) % 1,
              x = this.project(s.x, s.from + (f - s.from) * g, t + (h - t) * g);
            ((e.strokeStyle = `rgba(${c.core},${0.8 * i})`),
              (e.lineWidth = 2),
              e.beginPath(),
              e.ellipse(
                x.x,
                x.y,
                (10 * i + 2) * l,
                (5 * i + 1) * l,
                -0.4,
                0,
                w,
              ),
              e.stroke());
          }
        if (s.hit && !s.hits) {
          const u = this.project(s.x, s.to, t),
            g = 22 + r * 80,
            x = e.createRadialGradient(u.x, u.y, 0, u.x, u.y, g);
          (x.addColorStop(0, `rgba(255,255,255,${i})`),
            x.addColorStop(0.3, `rgba(255,156,204,${0.85 * i})`),
            x.addColorStop(0.7, `rgba(160,240,255,${0.35 * i})`),
            x.addColorStop(1, "rgba(255,156,204,0)"),
            (e.fillStyle = x),
            e.beginPath(),
            e.arc(u.x, u.y, g, 0, w),
            e.fill(),
            this.star4(u.x, u.y, 40 * i + 6, r * 3, `rgba(255,240,250,${i})`),
            (e.strokeStyle = `rgba(255,227,138,${i})`),
            (e.lineWidth = 3 * i + 0.5),
            e.beginPath(),
            e.ellipse(u.x, u.y, g * 0.9, g * 0.5, 0, 0, w),
            e.stroke());
        }
      }
      (e.restore(), this.drawSparks());
    },
    drawSparks() {
      if (!this.sparks.length) return;
      const e = this.ctx;
      (e.save(),
        (e.globalCompositeOperation = "lighter"),
        (e.lineCap = "round"));
      for (const t of this.sparks) {
        const s = this.project(t.x, t.r, Math.max(0, t.z)),
          r = this.project(
            t.x - t.vx * 0.04,
            t.r - t.vr * 0.04,
            Math.max(0, t.z - t.vz * 0.04),
          ),
          i = 1 - t.age / t.life;
        ((e.strokeStyle = t.color),
          (e.globalAlpha = i),
          (e.lineWidth = 1.5 + i * 3),
          e.beginPath(),
          e.moveTo(r.x, r.y),
          e.lineTo(s.x, s.y),
          e.stroke());
      }
      e.restore();
    },
    drawPulse() {
      if (this.pulse <= 0) return;
      const e = this.ctx,
        t = 1 - this.pulse / 1.2,
        s = this.project(this.x, this.row, 20);
      (e.save(),
        (e.globalCompositeOperation = "lighter"),
        this.glow(s.x, s.y, 60 + t * 160, "255,140,200", 0.45 * (1 - t)));
      for (let r = 0; r < 12; r++) {
        const i = (r * w) / 12 + t * 1.5,
          o = 30 + t * 60,
          a = 80 + t * 260;
        ((e.strokeStyle = `rgba(255,210,235,${0.5 * (1 - t)})`),
          (e.lineWidth = 3),
          e.beginPath(),
          e.moveTo(s.x + Math.cos(i) * o, s.y + Math.sin(i) * o * 0.6),
          e.lineTo(s.x + Math.cos(i) * a, s.y + Math.sin(i) * a * 0.6),
          e.stroke());
      }
      e.restore();
      for (let r = 0; r < 3; r++) {
        const i = t - r * 0.12;
        i <= 0 ||
          (e.save(),
          (e.globalAlpha = Math.max(0, 1 - i)),
          (e.strokeStyle = r === 1 ? "#a8f4ff" : "#f6b9d5"),
          (e.lineWidth = 10 * (1 - i) + 2),
          e.beginPath(),
          e.ellipse(s.x, s.y, 40 + i * 300, 25 + i * 170, 0, 0, w),
          e.stroke(),
          e.restore());
      }
      this.sakuraFlower(s.x, s.y - 20, 26 + t * 30, t * 4, "#ffc4dd", 1 - t);
    },
    drawNovaBarrier() {
      if (
        this.world.id !== "nova" ||
        this.shield <= 0 ||
        this.launchShield > 0 ||
        this.death
      )
        return;
      const e = this.ctx,
        t = this.project(this.x, this.row, this.space ? 22 : 26),
        s =
          Math.min(1, this.shield / 0.5) *
          (this.shield < 1 && Math.floor(this.time * 14) % 2 ? 0.5 : 1);
      (e.save(), (e.globalAlpha = s));
      const r = e.createRadialGradient(t.x, t.y, 18, t.x, t.y, 60);
      (r.addColorStop(0, "rgba(255,180,215,0)"),
        r.addColorStop(0.8, "rgba(255,180,215,0.18)"),
        r.addColorStop(1, "rgba(168,244,255,0.5)"),
        (e.fillStyle = r),
        e.beginPath(),
        e.ellipse(t.x, t.y, 54, 60, 0, 0, w),
        e.fill(),
        (e.strokeStyle = "rgba(255,220,240,0.8)"),
        (e.lineWidth = 1.5),
        e.beginPath());
      for (let i = 0; i <= 6; i++) {
        const o = (i * w) / 6 + this.time * 0.8;
        e.lineTo(t.x + Math.cos(o) * 54, t.y + Math.sin(o) * 60);
      }
      e.stroke();
      for (let i = 0; i < 6; i++) {
        const o = this.time * 2 + (i * w) / 6;
        this.sakuraFlower(
          t.x + Math.cos(o) * 52,
          t.y + Math.sin(o) * 30,
          7,
          o,
          "#ffc4dd",
        );
      }
      e.restore();
    },
    drawSpace() {
      const e = this.ctx,
        t = this.reducedMotion ? 0 : this.time,
        s = e.createLinearGradient(0, -200, 300, 700);
      (s.addColorStop(0, "#070a22"),
        s.addColorStop(0.55, "#141238"),
        s.addColorStop(1, "#2a1446"),
        (e.fillStyle = s),
        e.fillRect(-1e3, -1e3, 3e3, 2500),
        e.save(),
        (e.globalCompositeOperation = "lighter"));
      for (const [c, l, d, f] of [
        [200, 120, 340, "255,90,170"],
        [760, 420, 380, "70,170,255"],
        [520, 80, 260, "160,100,255"],
        [90, 520, 300, "90,255,220"],
      ])
        this.glow(
          c + Math.sin(t * 0.1 + c) * 30,
          l + Math.cos(t * 0.12 + l) * 20,
          d,
          f,
          0.13,
        );
      (e.save(), e.translate(300, 150), e.rotate(t * 0.05));
      for (let c = 0; c < 160; c++) {
        const l = c % 2 ? Math.PI : 0,
          d = (c / 160) * 90,
          f = l + d * 0.07;
        ((e.fillStyle =
          c % 5 ? "rgba(210,200,255,0.5)" : "rgba(255,180,220,0.8)"),
          e.fillRect(
            Math.cos(f) * d + (R(c) - 0.5) * 8,
            (Math.sin(f) * d + (R(c + 9) - 0.5) * 8) * 0.45,
            1.6,
            1.6,
          ));
      }
      (this.glow(0, 0, 26, "255,230,250", 0.6), e.restore(), e.restore());
      for (const [c, l, d, f] of [
        [90, 10, 1.4, 0.55],
        [60, 28, 2, 0.8],
        [26, 90, 2.6, 1],
      ])
        for (let h = 0; h < c; h++) {
          const u = h * 13.7 + l,
            g = me(R(u) * 1600 + t * l, 1600),
            x = 1200 - g + R(u + 1) * 300 - 150,
            y = -200 + g * 0.95 + (R(u + 2) - 0.5) * 900,
            v = 0.6 + Math.sin(t * 3 + h) * 0.4;
          ((e.globalAlpha = f * v),
            (e.fillStyle =
              h % 4 === 0 ? "#ffc4dd" : h % 5 === 0 ? "#a8f4ff" : "#e6ecff"),
            l > 50
              ? ((e.strokeStyle = e.fillStyle),
                (e.lineWidth = d * 0.7),
                e.beginPath(),
                e.moveTo(x, y),
                e.lineTo(x + 26, y - 26),
                e.stroke())
              : e.fillRect(x, y, d, d));
        }
      e.globalAlpha = 1;
      const r = me(t, 5.5);
      if (r < 0.8) {
        const c = r / 0.8,
          l = 980 - c * 700,
          d = 40 + c * 260,
          f = e.createLinearGradient(l, d, l + 120, d - 45);
        (f.addColorStop(0, "rgba(255,255,255,0.95)"),
          f.addColorStop(1, "rgba(255,180,220,0)"),
          (e.strokeStyle = f),
          (e.lineWidth = 2.5),
          e.beginPath(),
          e.moveTo(l, d),
          e.lineTo(l + 120, d - 45),
          e.stroke());
      }
      const i = e.createRadialGradient(780, 70, 10, 800, 85, 62);
      (i.addColorStop(0, "#f3d9f0"),
        i.addColorStop(0.6, "#b58fc8"),
        i.addColorStop(1, "#5d4a86"),
        (e.strokeStyle = "rgba(240,190,225,0.55)"),
        (e.lineWidth = 7),
        e.beginPath(),
        e.ellipse(800, 85, 96, 20, -0.35, Math.PI, w),
        e.stroke(),
        (e.fillStyle = i),
        e.beginPath(),
        e.arc(800, 85, 57, 0, w),
        e.fill(),
        (e.strokeStyle = "rgba(255,210,235,0.85)"),
        e.beginPath(),
        e.ellipse(800, 85, 96, 20, -0.35, 0, Math.PI),
        e.stroke());
      const o = t * 0.4;
      ((e.fillStyle = "#d8e6ff"),
        e.beginPath(),
        e.arc(800 + Math.cos(o) * 130, 85 + Math.sin(o) * 40, 9, 0, w),
        e.fill());
      const a = e.createRadialGradient(120, 470, 4, 130, 480, 40);
      (a.addColorStop(0, "#c9f6ff"),
        a.addColorStop(0.7, "#3f8fd6"),
        a.addColorStop(1, "#1d3a7a"),
        (e.fillStyle = a),
        e.beginPath(),
        e.arc(130, 480, 38, 0, w),
        e.fill(),
        e.save(),
        (e.globalCompositeOperation = "lighter"),
        this.glow(130, 480, 60, "110,200,255", 0.25),
        e.restore(),
        e.save(),
        (e.globalCompositeOperation = "lighter"));
      for (
        let c = Math.floor(this.camera) - 8;
        c <= Math.floor(this.camera) + 21;
        c++
      ) {
        const l = this.project(this.spaceMinX - 0.5, c),
          d = this.project(this.spaceMaxX + 0.5, c);
        ((e.strokeStyle = `rgba(160,140,255,${c % 5 === 0 ? 0.28 : 0.1})`),
          (e.lineWidth = 1),
          e.beginPath(),
          e.moveTo(l.x, l.y),
          e.lineTo(d.x, d.y),
          e.stroke());
      }
      for (const [c, l] of [
        [this.spaceMinX - 0.5, "255,111,181"],
        [this.spaceMaxX + 0.5, "120,230,255"],
      ]) {
        const d = this.project(c, this.camera - 8),
          f = this.project(c, this.camera + 20);
        ((e.strokeStyle = `rgba(${l},0.35)`),
          (e.lineWidth = 6),
          e.beginPath(),
          e.moveTo(d.x, d.y),
          e.lineTo(f.x, f.y),
          e.stroke(),
          (e.strokeStyle = `rgba(${l},0.9)`),
          (e.lineWidth = 1.6),
          e.stroke());
        for (let h = 0; h < 4; h++) {
          const u = me(t * 0.5 + h / 4, 1),
            g = this.project(c, this.camera + 20 - u * 28);
          this.glow(g.x, g.y, 12, l, 0.9);
        }
      }
      if ((e.restore(), this.drawRocks(), !this.death)) {
        const c = this.project(
          this.x,
          this.row,
          12 + (this.flight > 0 ? 30 : 0),
        );
        (e.save(),
          (e.globalCompositeOperation = "lighter"),
          this.glow(
            c.x,
            c.y + 28,
            34 + Math.sin(t * 30) * 4,
            "255,150,200",
            0.6,
          ),
          this.glow(c.x, c.y, 50, "150,220,255", 0.2),
          e.restore(),
          this.spaceship(this.x, this.row, this.flight > 0 ? 30 : 0),
          this.drawPowerAura());
      }
      if (this.flight > 0 || this.shield > 0) {
        const c = this.project(this.x, this.row, 20);
        ((e.strokeStyle = this.flight > 0 ? "#a4e1eb" : "#f5b7d4"),
          (e.lineWidth = 3),
          e.beginPath(),
          e.ellipse(c.x, c.y, 46, 57, 0, 0, w),
          e.stroke());
      }
      (this.drawLaunchShield(),
        this.drawLasers(),
        this.drawPulse(),
        this.drawOverlay(),
        this.drawPopups());
    },
    drawTokyoSky() {
      const e = this.ctx,
        t = this.reducedMotion ? 0 : this.time,
        s = e.createLinearGradient(0, -100, 0, 700);
      (s.addColorStop(0, "#080620"),
        s.addColorStop(0.5, "#1d1242"),
        s.addColorStop(1, "#43204f"),
        (e.fillStyle = s),
        e.fillRect(-1e3, -1e3, 3e3, 2500));
      for (let r = 0; r < 70; r++)
        ((e.globalAlpha = 0.4 + Math.sin(t * 2 + r * 1.7) * 0.3),
          (e.fillStyle = r % 6 ? "#e6e2ff" : "#ffc4dd"),
          e.fillRect(
            R(r + 40) * 1e3,
            R(r + 90) * 420,
            r % 5 ? 1.5 : 2.5,
            r % 5 ? 1.5 : 2.5,
          ));
      ((e.globalAlpha = 1),
        e.save(),
        (e.globalCompositeOperation = "lighter"),
        this.glow(870, 80, 110, "255,180,220", 0.25),
        e.restore(),
        (e.fillStyle = "#fff1f7"),
        e.beginPath(),
        e.arc(870, 80, 38, 0, w),
        e.fill(),
        (e.fillStyle = "#ffd6e7"),
        e.beginPath(),
        e.arc(858, 72, 7, 0, w),
        e.arc(882, 92, 5, 0, w),
        e.fill());
    },
    tokyoBuilding(e, t, s) {
      const r = this.ctx,
        i = t * 5.3 + s * 1.7 + this.seed * 0.01,
        o = 70 + R(i) * 130,
        a = 0.85,
        c = 0.8,
        l = [
          ["#2f3168", "#212251", "#2a2c5e"],
          ["#3a2c5c", "#281e45", "#332652"],
          ["#24395c", "#192a46", "#203352"],
        ][Math.floor(R(i + 3) * 3)];
      this.cube(e, t, a, c, o, l[0], l[1], l[2]);
      const d = this.event?.id === "blackout";
      for (let h = 0; h < Math.floor(o / 12); h++)
        for (let u = 0; u < 3; u++) {
          if (!(R(i + h * 7 + u * 3) > (d ? 0.93 : 0.45))) continue;
          const g =
              R(i + h + u * 11) > 0.75
                ? "#8ff3ff"
                : R(i + h * 2 + u) > 0.85
                  ? "#ff9ccc"
                  : "#ffd98a",
            x = e - a / 2 + 0.08 + u * 0.25;
          this.faceT(x, x + 0.15, t - c / 2, 6 + h * 12, 12 + h * 12, g);
          const y = t - c / 2 + 0.08 + u * 0.24;
          this.faceX(e + a / 2, y, y + 0.14, 6 + h * 12, 12 + h * 12, g);
        }
      const f = this.project(e, t, o + 4);
      if (
        (Math.floor(this.time * 1.5 + s) % 2 === 0 &&
          (r.save(),
          (r.globalCompositeOperation = "lighter"),
          this.glow(f.x, f.y, 10, "255,60,90", 0.9),
          r.restore()),
        R(i + 9) > 0.45)
      ) {
        const h = this.project(
            e + a / 2 + 0.02,
            t - c / 2 + 0.05,
            o * 0.45 + 30,
          ),
          u = Rt[Math.floor(R(i + 5) * Rt.length)],
          g = Ke[Math.floor(R(i + 6) * Ke.length)],
          x = d ? 0.15 : R(Math.floor(this.time * 8) + i) > 0.08 ? 1 : 0.3,
          y = u.length * 13 + 8;
        (r.save(),
          (r.globalAlpha = x),
          (r.globalCompositeOperation = "lighter"),
          (r.shadowColor = g),
          (r.shadowBlur = 14),
          (r.fillStyle = "rgba(20,10,40,0.85)"),
          r.fillRect(h.x - 9, h.y - y, 18, y),
          (r.strokeStyle = g),
          (r.lineWidth = 2),
          r.strokeRect(h.x - 9, h.y - y, 18, y),
          (r.fillStyle = g),
          (r.font =
            "bold 12px 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', sans-serif"),
          (r.textAlign = "center"),
          (r.textBaseline = "top"),
          [...u].forEach((v, N) => r.fillText(v, h.x, h.y - y + 5 + N * 13)),
          r.restore());
      }
    },
    tokyoTower(e, t) {
      const s = this.ctx,
        r = this.project(e, t, 0),
        i = 250;
      for (let o = 0; o < 10; o++) {
        const a = r.y - (o * i) / 10,
          c = r.y - ((o + 1) * i) / 10,
          l = 34 * (1 - o / 11),
          d = 34 * (1 - (o + 1) / 11);
        (this.poly(
          [
            [r.x - l, a],
            [r.x + l, a],
            [r.x + d, c],
            [r.x - d, c],
          ],
          o % 2 ? "#f4f1f6" : "#e8452f",
        ),
          (s.strokeStyle = "rgba(60,20,30,0.45)"),
          (s.lineWidth = 1),
          s.beginPath(),
          s.moveTo(r.x - l, a),
          s.lineTo(r.x + d, c),
          s.moveTo(r.x + l, a),
          s.lineTo(r.x - d, c),
          s.stroke());
      }
      ((s.fillStyle = "#ffd98a"),
        s.fillRect(r.x - 16, r.y - i * 0.42, 32, 8),
        s.fillRect(r.x - 9, r.y - i * 0.72, 18, 6),
        s.save(),
        (s.globalCompositeOperation = "lighter"),
        this.glow(r.x, r.y - i, 22, "255,120,90", 0.8),
        this.glow(r.x, r.y - i * 0.42, 40, "255,200,120", 0.35),
        s.restore());
    },
    torii(e, t, s = 40) {
      for (const r of [-0.32, 0.32])
        this.cube(e, t + r, 0.1, 0.1, s, "#ff5a3c", "#c23a24", "#e04a30");
      (this.cube(e, t, 0.16, 1, 5, "#2a1a1a", "#1a1010", "#241515", s),
        this.cube(e, t, 0.12, 0.82, 4, "#ff5a3c", "#c23a24", "#e04a30", s - 9));
    },
    lantern(e, t, s, r = "255,90,70") {
      const i = this.ctx,
        o = e + s;
      (i.save(),
        (i.globalCompositeOperation = "lighter"),
        this.glow(o, t, 18, r, 0.55),
        i.restore(),
        (i.fillStyle = `rgb(${r})`),
        i.beginPath(),
        i.ellipse(o, t, 5, 7, 0, 0, w),
        i.fill(),
        (i.fillStyle = "#2a1a1a"),
        i.fillRect(o - 3, t - 8, 6, 2),
        i.fillRect(o - 3, t + 6, 6, 2));
    },
    house(e, t, s) {
      const r = ["#f1e3c8", "#e8d6b8", "#f5ead8"][s % 3];
      (this.cube(e, t, 0.9, 0.78, 22, r, "#b99a78", "#d8c19d"),
        this.faceT(e - 0.42, e + 0.42, t - 0.391, 0, 6, "#6b4a35"));
      for (let a = 0; a < 3; a++)
        this.faceT(
          e - 0.4 + a * 0.28,
          e - 0.28 + a * 0.28,
          t - 0.392,
          6,
          20,
          "#8a5a3c",
        );
      (this.faceX(
        e + 0.451,
        t - 0.15,
        t + 0.15,
        4,
        16,
        `rgba(255,210,140,${0.75 + Math.sin(this.time * 3 + t) * 0.15})`,
      ),
        this.faceX(
          e + 0.452,
          t - 0.2,
          t + 0.2,
          13,
          19,
          s % 2 ? "#2c3f7a" : "#7a2c3f",
        ));
      const i = (a, c, l) => {
        const d = this.project(a, c, l);
        return [d.x, d.y];
      };
      (this.poly(
        [i(e - 0.58, t + 0.5, 22), i(e - 0.58, t - 0.5, 22), i(e - 0.2, t, 38)],
        "#2d2640",
      ),
        this.poly(
          [
            i(e - 0.58, t + 0.5, 22),
            i(e + 0.58, t + 0.5, 22),
            i(e + 0.2, t, 38),
            i(e - 0.2, t, 38),
          ],
          "#2d2640",
        ),
        this.poly(
          [
            i(e - 0.58, t - 0.5, 22),
            i(e + 0.58, t - 0.5, 22),
            i(e + 0.2, t, 38),
            i(e - 0.2, t, 38),
          ],
          "#4a3f66",
        ),
        this.poly(
          [
            i(e + 0.58, t - 0.5, 22),
            i(e + 0.58, t + 0.5, 22),
            i(e + 0.2, t, 38),
          ],
          "#3a3152",
        ));
      const o = this.project(e + 0.58, t - 0.5, 19);
      this.lantern(
        o.x,
        o.y + 4,
        this.reducedMotion ? 0 : Math.sin(this.time * 2 + t) * 2,
      );
    },
    npc(e, t, s, r) {
      const i = this.ctx,
        o = this.reducedMotion ? 0 : this.time,
        a = Math.abs(t - this.row) < 3;
      if (s === "cat") {
        (this.cube(e, t, 0.26, 0.2, 9, "#f5f0e6", "#cfc6b6", "#e4dccd"),
          this.cube(
            e + 0.05,
            t,
            0.2,
            0.2,
            9,
            "#f5f0e6",
            "#cfc6b6",
            "#e4dccd",
            9,
          ));
        for (const g of [-0.06, 0.06])
          this.cube(
            e + 0.05,
            t + g,
            0.05,
            0.05,
            4,
            "#ff9ccc",
            "#cfc6b6",
            "#ff9ccc",
            18,
          );
        const h = this.project(e - 0.16, t, 8);
        ((i.strokeStyle = "#e9e1d2"),
          (i.lineWidth = 3),
          (i.lineCap = "round"),
          i.beginPath(),
          i.moveTo(h.x, h.y),
          i.quadraticCurveTo(
            h.x - 8,
            h.y - 8,
            h.x - 6 + Math.sin(o * 5 + r) * 6,
            h.y - 16,
          ),
          i.stroke());
        const u = this.project(
          e + 0.16,
          t - 0.08,
          16 + (Math.sin(o * 6 + r) > 0 ? 4 : 0),
        );
        ((i.fillStyle = "#f5f0e6"), i.fillRect(u.x - 2, u.y - 2, 4, 5));
        return;
      }
      const c = ["#ff6f91", "#6f8bff", "#ffb347", "#c38bff", "#ffffff"][
          Math.floor(r * 10) % 5
        ],
        l = Math.abs(Math.sin(o * 6 + r)) * 2;
      (this.cube(e, t, 0.22, 0.2, 18, c, c, c, l),
        this.cube(e, t, 0.24, 0.22, 3, "#2a1a3a", "#2a1a3a", "#2a1a3a", 8 + l),
        this.cube(e, t, 0.2, 0.19, 12, "#f5d7c7", "#e7bfae", "#f0cdbd", 18 + l),
        this.cube(
          e - 0.02,
          t,
          0.22,
          0.21,
          5,
          s === "miko" ? "#1a1430" : "#3a2a24",
          "#2a1e1a",
          "#33241e",
          28 + l,
        ));
      const d = this.project(e + 0.1, t, 23 + l);
      if (
        ((i.fillStyle = "#1b1440"),
        i.fillRect(d.x - 3, d.y - 1, 2, 2.5),
        i.fillRect(d.x + 2, d.y + 1, 2, 2.5),
        s === "waver" || (s === "walker" && a))
      ) {
        const h = this.project(e + 0.05, t - 0.12, 20 + l),
          u = Math.sin(o * 10 + r) * 0.6;
        ((i.strokeStyle = "#f5d7c7"),
          (i.lineWidth = 3),
          (i.lineCap = "round"),
          i.beginPath(),
          i.moveTo(h.x, h.y),
          i.lineTo(h.x + Math.sin(u) * 9, h.y - 10),
          i.stroke());
      }
      if (s === "miko") {
        const h = this.project(e + 0.16, t, 4);
        ((i.strokeStyle = "#c9a26a"),
          (i.lineWidth = 2),
          i.beginPath(),
          i.moveTo(h.x, h.y - 18),
          i.lineTo(h.x + Math.sin(o * 4 + r) * 6, h.y),
          i.stroke());
      }
      if (s === "kid") {
        const h = this.project(e, t, 52 + Math.sin(o * 2 + r) * 4),
          u = this.project(e, t, 30 + l);
        ((i.strokeStyle = "rgba(255,255,255,0.6)"),
          (i.lineWidth = 1),
          i.beginPath(),
          i.moveTo(u.x, u.y),
          i.lineTo(h.x, h.y),
          i.stroke(),
          (i.fillStyle = Ke[Math.floor(r * 7) % Ke.length]),
          i.beginPath(),
          i.ellipse(h.x, h.y - 6, 6, 8, 0, 0, w),
          i.fill());
      }
      const f = me(o + r * 7, 5);
      if (a && f < 1.6) {
        const h = this.project(e, t, 46 + f * 6),
          u = xr[Math.floor(r * 13) % xr.length];
        (i.save(),
          (i.globalAlpha = Math.min(1, (1.6 - f) * 2)),
          (i.font = "bold 11px 'Hiragino Sans', 'Noto Sans JP', sans-serif"));
        const g = i.measureText(u).width + 10;
        ((i.fillStyle = "rgba(255,255,255,0.92)"),
          i.beginPath(),
          i.roundRect
            ? i.roundRect(h.x - g / 2, h.y - 16, g, 16, 6)
            : i.rect(h.x - g / 2, h.y - 16, g, 16),
          i.fill(),
          (i.fillStyle = "#2a1a3a"),
          (i.textAlign = "center"),
          (i.textBaseline = "middle"),
          i.fillText(u, h.x, h.y - 8),
          i.restore());
      }
    },
    drawTokyoRow(e, t, s) {
      const r = this.ctx,
        i = this.reducedMotion ? 0 : this.time,
        o = this.event?.id === "blackout";
      if (s === 0) {
        if (t === "road") {
          (r.save(), (r.globalCompositeOperation = "lighter"));
          for (const [a, c] of [
            [-0.48, "79,240,255"],
            [0.48, "255,79,163"],
          ]) {
            const l = this.project(-6, e + a, 1),
              d = this.project(16, e + a, 1);
            ((r.strokeStyle = `rgba(${c},${o ? 0.12 : 0.45 + Math.sin(i * 3 + e) * 0.15})`),
              (r.lineWidth = 3),
              r.beginPath(),
              r.moveTo(l.x, l.y),
              r.lineTo(d.x, d.y),
              r.stroke());
          }
          r.restore();
        } else if (t === "water") {
          (r.save(), (r.globalCompositeOperation = "lighter"));
          for (let a = 0; a < 9; a++) {
            const c = -4 + a * 2.3 + Math.sin(i * 0.8 + a + e) * 0.3,
              l = this.project(c, e + (R(a + e) - 0.5) * 0.6, 1);
            ((r.fillStyle = `rgba(${["255,79,163", "79,240,255", "255,216,79"][a % 3]},${o ? 0.08 : 0.35})`),
              r.fillRect(l.x, l.y, 20 + R(a * 3 + e) * 14, 2));
          }
          r.restore();
        } else if (t === "rail") {
          for (let l = -6; l <= 16; l += 0.55)
            this.cube(l, e, 0.16, 0.86, 2, "#6a5848", "#43372d", "#584838", 1);
          for (const l of [-0.22, 0.22])
            this.cube(
              5,
              e + l,
              22,
              0.06,
              3,
              "#dfe2ea",
              "#8d909e",
              "#b8bbc8",
              3,
            );
          (r.save(), (r.globalCompositeOperation = "lighter"));
          const a = me(i * 0.6 + e * 0.3, 1),
            c = this.project(-6 + a * 22, e - 0.22, 6);
          if (
            (this.glow(c.x, c.y, 14, "255,255,255", 0.5),
            this.trainInfo(e).warn && Math.floor(this.time * 4) % 2 === 0)
          ) {
            const l = this.project(-6, e, 0),
              d = this.project(16, e, 0);
            ((r.strokeStyle = "rgba(255,60,80,0.35)"),
              (r.lineWidth = 22),
              r.beginPath(),
              r.moveTo(l.x, l.y),
              r.lineTo(d.x, d.y),
              r.stroke());
          }
          r.restore();
        } else if (t === "grass") {
          ((r.strokeStyle = "rgba(255,255,255,0.05)"), (r.lineWidth = 1));
          for (let c = -5; c < 16; c++) {
            const l = this.project(c + 0.5, e - 0.5, 0),
              d = this.project(c + 0.5, e + 0.5, 0);
            (r.beginPath(), r.moveTo(l.x, l.y), r.lineTo(d.x, d.y), r.stroke());
          }
          const a = R(e * 1.7 + this.seed * 0.02);
          a > 0.93
            ? this.tokyoTower(-2.6, e)
            : a > 0.84
              ? (this.torii(-1.6, e, 44),
                this.cube(-3, e, 0.9, 0.8, 30, "#c23a24", "#8a2618", "#a8301e"),
                this.cube(
                  -3,
                  e,
                  1.1,
                  1,
                  6,
                  "#2d2640",
                  "#1d1830",
                  "#262036",
                  30,
                ))
              : (this.tokyoBuilding(-3.2, e, 1),
                this.tokyoBuilding(-1.9, e, 0));
        }
        return;
      }
      if (t === "rail") {
        const a = this.trainInfo(e);
        for (const c of [-0.85, 10.85]) {
          this.cube(
            c,
            e - 0.42,
            0.08,
            0.08,
            44,
            "#e8e8ee",
            "#a4a6b0",
            "#c6c8d0",
          );
          const l = this.project(c, e - 0.42, 40);
          ((r.strokeStyle = "#f5f5f5"),
            (r.lineWidth = 3),
            r.beginPath(),
            r.moveTo(l.x - 9, l.y - 9),
            r.lineTo(l.x + 9, l.y + 3),
            r.moveTo(l.x + 9, l.y - 9),
            r.lineTo(l.x - 9, l.y + 3),
            r.stroke());
          const d = a.warn ? Math.floor(this.time * 4) % 2 : -1;
          for (const [f, h] of [
            [0, -6],
            [1, 6],
          ]) {
            const u = d === f;
            ((r.fillStyle = u ? "#ff3b4f" : "#4a1a22"),
              r.beginPath(),
              r.arc(l.x + h, l.y + 12, 3.5, 0, w),
              r.fill(),
              u &&
                (r.save(),
                (r.globalCompositeOperation = "lighter"),
                this.glow(l.x + h, l.y + 12, 18, "255,60,80", 0.9),
                r.restore()));
          }
        }
        return;
      }
      if (t === "grass") {
        if (this.isVillage(e)) {
          const a = Math.floor(R(e * 5.1 + this.seed) * 4);
          (this.house(12.3, e, a),
            a === 1
              ? (this.cube(
                  13.5,
                  e,
                  0.6,
                  0.5,
                  12,
                  "#7a3a2a",
                  "#4e2418",
                  "#633020",
                ),
                this.cube(
                  13.5,
                  e,
                  0.7,
                  0.6,
                  3,
                  "#e8452f",
                  "#a8301e",
                  "#c43a26",
                  22,
                ),
                this.faceT(13.22, 13.78, e - 0.301, 14, 21, "#f5f0e6"))
              : a === 2
                ? this.torii(13.6, e, 34)
                : a === 3
                  ? (this.cube(
                      13.5,
                      e,
                      0.36,
                      0.3,
                      30,
                      "#f1f4f8",
                      "#9aa3b4",
                      "#cdd3de",
                    ),
                    this.faceX(
                      13.681,
                      e - 0.12,
                      e + 0.12,
                      10,
                      26,
                      `rgba(140,240,255,${0.8 + Math.sin(this.time * 5 + e) * 0.15})`,
                    ))
                  : this.house(14.6, e, a + 1));
          const c = ["walker", "waver", "cat", "miko", "kid"],
            l = 1 + Math.floor(R(e * 8.3 + this.seed) * 2);
          for (let d = 0; d < l; d++) {
            const f = R(e * 3.3 + d * 5.7 + this.seed),
              h = c[Math.floor(f * c.length)],
              u =
                h === "walker" || h === "kid"
                  ? (Math.sin(i * 0.6 + f * 9) * 0.5 + 0.5) * 2.6
                  : 0;
            this.npc(11.2 + d * 0.5 + u, e + 0.28, h, f);
          }
          (r.save(), (r.globalCompositeOperation = "lighter"));
          for (let d = 0; d < 3; d++) {
            const f = this.project(
              12 + R(e + d) * 3 + Math.sin(i + d * 2) * 0.3,
              e + Math.cos(i * 0.7 + d) * 0.3,
              30 + Math.sin(i * 2 + d) * 10,
            );
            this.glow(
              f.x,
              f.y,
              6,
              "255,240,150",
              0.6 + Math.sin(i * 5 + d * 3) * 0.3,
            );
          }
          r.restore();
        } else if (me(e, 2) === 0) {
          this.cube(11.3, e, 0.06, 0.06, 40, "#4a4560", "#2e2a40", "#3a3550");
          const a = this.project(11.3, e, 42);
          (r.save(),
            (r.globalCompositeOperation = "lighter"),
            this.glow(a.x, a.y, o ? 8 : 26, "255,220,150", o ? 0.3 : 0.7),
            r.restore());
        }
      }
    },
    tokyoDecoration(e, t) {
      const s = this.ctx,
        r = R(t * 13 + e * 8 + 1);
      if (r < 0.3) {
        (this.cube(e, t, 0.18, 0.18, 36, "#6a4a5a", "#4a3040", "#5a3c4c"),
          this.cube(e, t, 1, 0.8, 22, "#ffb3d1", "#d27ba2", "#f099bf", 28),
          this.cube(
            e + 0.1,
            t,
            0.62,
            0.55,
            14,
            "#ffe0ec",
            "#e0a5c2",
            "#f5c4d8",
            50,
          ),
          s.save(),
          (s.globalCompositeOperation = "lighter"));
        for (let i = 0; i < 4; i++) {
          const o = this.project(
            e + (R(i + t) - 0.5) * 0.9,
            t + (R(i * 2 + e) - 0.5) * 0.6,
            32 + i * 6,
          );
          this.glow(
            o.x,
            o.y,
            5,
            "255,230,160",
            0.5 + Math.sin(this.time * 4 + i) * 0.3,
          );
        }
        s.restore();
      } else if (r < 0.55) {
        (this.cube(e, t, 0.5, 0.42, 36, "#e8452f", "#a8301e", "#c43a26"),
          this.faceX(
            e + 0.251,
            t - 0.16,
            t + 0.16,
            12,
            32,
            `rgba(160,245,255,${0.85 + Math.sin(this.time * 6 + e) * 0.1})`,
          ));
        for (let o = 0; o < 3; o++)
          this.faceX(
            e + 0.252,
            t - 0.14 + o * 0.1,
            t - 0.08 + o * 0.1,
            6,
            9,
            "#ffd84f",
          );
        const i = this.project(e + 0.25, t, 22);
        (s.save(),
          (s.globalCompositeOperation = "lighter"),
          this.glow(i.x, i.y, 22, "120,230,255", 0.35),
          s.restore());
      } else if (r < 0.8) {
        (this.cube(e, t, 0.4, 0.4, 6, "#8f8a9e", "#5f5a6e", "#77728a"),
          this.cube(e, t, 0.16, 0.16, 14, "#a7a2b6", "#6f6a80", "#878299", 6),
          this.cube(e, t, 0.34, 0.34, 9, "#a7a2b6", "#6f6a80", "#878299", 20),
          this.cube(e, t, 0.46, 0.46, 4, "#8f8a9e", "#5f5a6e", "#77728a", 29));
        const i = this.project(e, t, 24);
        (s.save(),
          (s.globalCompositeOperation = "lighter"),
          this.glow(
            i.x,
            i.y,
            16,
            "255,200,120",
            0.75 + Math.sin(this.time * 7 + t) * 0.1,
          ),
          s.restore());
      } else {
        this.cube(e, t, 0.08, 0.08, 34, "#4a4560", "#2e2a40", "#3a3550");
        const i = Ke[Math.floor(R(e + t * 3) * Ke.length)],
          o = this.project(e, t, 48),
          a = R(Math.floor(this.time * 6) + e + t) > 0.1;
        (s.save(),
          (s.globalAlpha = a ? 1 : 0.35),
          (s.shadowColor = i),
          (s.shadowBlur = 12),
          (s.fillStyle = "rgba(20,10,40,0.9)"),
          s.fillRect(o.x - 16, o.y - 12, 32, 18),
          (s.strokeStyle = i),
          (s.lineWidth = 2),
          s.strokeRect(o.x - 16, o.y - 12, 32, 18),
          (s.fillStyle = i),
          (s.font = "bold 11px 'Hiragino Sans', 'Noto Sans JP', sans-serif"),
          (s.textAlign = "center"),
          (s.textBaseline = "middle"),
          s.fillText(
            Rt[Math.floor(R(e * 3 + t) * Rt.length)].slice(0, 2),
            o.x,
            o.y - 3,
          ),
          s.restore());
      }
    },
    tokyoObstacle(e, t, s, r, i) {
      const o = this.ctx;
      if (this.kind(t) === "rail")
        return (this.drawTrain(e, t, s, me(t, 2) === 0 ? 1 : -1), !0);
      if (r) {
        (this.cube(e, t, s, 0.8, 6, "#5a3b2e", "#3e281f", "#4d3226"),
          this.cube(
            e,
            t,
            s - 0.5,
            0.62,
            14,
            "#f5ead8",
            "#cdb998",
            "#e3d3b5",
            6,
          ),
          this.cube(
            e,
            t,
            s - 0.3,
            0.78,
            3,
            "#2d2640",
            "#1d1830",
            "#262036",
            20,
          ));
        for (let g = 0; g < 5; g++) {
          const x = e - s / 2 + 0.5 + g * ((s - 1) / 4),
            y = this.project(x, t - 0.4, 17);
          this.lantern(
            y.x,
            y.y,
            this.reducedMotion ? 0 : Math.sin(this.time * 3 + g + t) * 1.5,
            g % 2 ? "255,90,70" : "255,200,110",
          );
        }
        return !0;
      }
      if (this.bestRow >= 50) {
        const g = this.project(e, t, 14);
        return (
          o.save(),
          (o.globalCompositeOperation = "lighter"),
          this.glow(g.x, g.y, 40, "255,140,90", 0.4),
          o.restore(),
          !1
        );
      }
      const a = me(t, 2) === 0 ? 1 : -1,
        c = ["#ffcf3f", "#2b2b3a", "#e9415f", "#45c7d8"][i % 4],
        l = Ke[i % Ke.length],
        d = this.project(e, t, 0);
      (o.save(),
        (o.globalCompositeOperation = "lighter"),
        (o.fillStyle = `${l}55`),
        o.beginPath(),
        o.ellipse(d.x, d.y, 42, 14, 0.4, 0, w),
        o.fill(),
        o.restore());
      for (const g of [-1, 1])
        for (const x of [-0.33, 0.33])
          this.cube(
            e + g * 0.5,
            t + x,
            0.26,
            0.12,
            9,
            "#1a1a22",
            "#111118",
            "#16161e",
          );
      (this.cube(e, t, s, 0.72, 14, c, c, c, 5),
        this.cube(
          e - a * 0.1,
          t,
          s * 0.55,
          0.62,
          11,
          "#323a5c",
          "#232a45",
          "#2a3252",
          19,
        ),
        this.faceT(
          e - a * 0.1 - s * 0.22,
          e - a * 0.1 + s * 0.22,
          t - 0.311,
          21,
          28,
          "rgba(150,230,255,0.75)",
        ),
        this.faceT(e - s / 2, e + s / 2, t - 0.361, 10, 12, l),
        (i % 4 === 0 || i % 4 === 1) &&
          this.cube(
            e - a * 0.1,
            t,
            0.3,
            0.2,
            5,
            "#fff3b0",
            "#d8c070",
            "#f0dc90",
            30,
          ));
      const f = this.project(e + a * (s / 2), t, 12);
      (o.save(),
        (o.globalCompositeOperation = "lighter"),
        this.glow(f.x, f.y, 14, "255,250,210", 0.9));
      const h = o.createLinearGradient(f.x, f.y, f.x + a * 90, f.y + a * 38);
      (h.addColorStop(0, "rgba(255,250,210,0.35)"),
        h.addColorStop(1, "rgba(255,250,210,0)"),
        (o.fillStyle = h),
        o.beginPath(),
        o.moveTo(f.x, f.y - 5),
        o.lineTo(f.x + a * 95, f.y + a * 40 - 18),
        o.lineTo(f.x + a * 85, f.y + a * 40 + 14),
        o.lineTo(f.x, f.y + 5),
        o.fill());
      const u = this.project(e - a * (s / 2), t, 12);
      return (this.glow(u.x, u.y, 10, "255,60,80", 0.8), o.restore(), !0);
    },
    drawTrain(e, t, s, r) {
      const i = this.ctx,
        o = 3,
        a = 0.12,
        c = (s - a * (o - 1)) / o;
      (i.save(), (i.globalCompositeOperation = "lighter"));
      for (let h = 0; h < 6; h++) {
        const u = 8 + h * 4,
          g = this.project(e - (r * s) / 2, t - 0.42 + (h % 2) * 0.05, u),
          x = this.project(
            e - r * (s / 2 + 2.5 + R(h + Math.floor(this.time * 20)) * 2),
            t - 0.42,
            u,
          );
        ((i.strokeStyle = "rgba(220,240,255,0.35)"),
          (i.lineWidth = 1.5),
          i.beginPath(),
          i.moveTo(g.x, g.y),
          i.lineTo(x.x, x.y),
          i.stroke());
      }
      i.restore();
      for (let h = 0; h < o; h++) {
        const u = r > 0 ? h : o - 1 - h,
          g = e - s / 2 + c / 2 + u * (c + a);
        (this.cube(g, t, c, 0.78, 26, "#eef1f6", "#b7bfcc", "#d3d9e2", 5),
          this.faceT(g - c / 2, g + c / 2, t - 0.391, 9, 13, "#7ed957"),
          this.faceT(g - c / 2, g + c / 2, t - 0.392, 15, 24, "#273656"));
        for (let v = 0; v < 5; v++) {
          const N = g - c / 2 + 0.2 + v * ((c - 0.4) / 4);
          this.faceT(
            N - 0.12,
            N + 0.12,
            t - 0.393,
            16,
            23,
            R(v + h * 7 + t) > 0.3 ? "#ffe9a8" : "#a8e6ff",
          );
        }
        const x = this.project(g, t, 31),
          y = this.project(g, t, 40);
        ((i.strokeStyle = "#5a5f70"),
          (i.lineWidth = 1.5),
          i.beginPath(),
          i.moveTo(x.x - 6, x.y),
          i.lineTo(y.x, y.y),
          i.lineTo(x.x + 6, x.y),
          i.stroke(),
          Math.random() < 0.3 &&
            (i.save(),
            (i.globalCompositeOperation = "lighter"),
            this.glow(y.x, y.y, 8, "150,230,255", 0.9),
            i.restore()));
      }
      const l = e + (r * s) / 2;
      r > 0 && this.faceX(l, t - 0.39, t + 0.39, 9, 13, "#7ed957");
      const d = this.project(l, t - 0.2, 12);
      (i.save(),
        (i.globalCompositeOperation = "lighter"),
        this.glow(d.x, d.y, 20, "255,250,220", 1));
      const f = i.createLinearGradient(d.x, d.y, d.x + r * 160, d.y + r * 67);
      (f.addColorStop(0, "rgba(255,250,220,0.45)"),
        f.addColorStop(1, "rgba(255,250,220,0)"),
        (i.fillStyle = f),
        i.beginPath(),
        i.moveTo(d.x, d.y - 6),
        i.lineTo(d.x + r * 170, d.y + r * 70 - 26),
        i.lineTo(d.x + r * 150, d.y + r * 70 + 24),
        i.lineTo(d.x, d.y + 6),
        i.fill(),
        i.restore());
    },
    drawOverlay() {
      const e = this.ctx,
        t = this.event;
      if (t?.id === "blackout") {
        const r = Math.min(1, t.age / 0.6, (t.life - t.age) / 0.6),
          i = this.project(this.x, this.row, 20),
          o = e.createRadialGradient(i.x, i.y, 50, i.x, i.y, 300);
        (o.addColorStop(0, "rgba(5,3,20,0)"),
          o.addColorStop(1, `rgba(5,3,20,${0.86 * r})`),
          (e.fillStyle = o),
          e.fillRect(-500, -500, 2e3, 1600));
      }
      for (const r of this.eventMeteors) {
        const i = 1 - r.t / r.life,
          o = this.project(r.x, r.r, 0);
        (e.save(),
          (e.strokeStyle = `rgba(255,120,80,${0.5 + i * 0.5})`),
          (e.lineWidth = 2 + i * 2),
          e.beginPath(),
          e.ellipse(o.x, o.y - 4, 30, 13, 0, 0, w),
          e.stroke(),
          (e.fillStyle = `rgba(255,120,80,${0.15 + i * 0.25})`),
          e.beginPath(),
          e.ellipse(o.x, o.y - 4, 30 * i, 13 * i, 0, 0, w),
          e.fill());
        const a = 420 * (1 - i),
          c = o.x - a * 0.5,
          l = o.y - 10 - a;
        e.globalCompositeOperation = "lighter";
        const d = e.createLinearGradient(c, l, c - 60, l - 120);
        (d.addColorStop(0, "rgba(255,220,150,0.9)"),
          d.addColorStop(1, "rgba(255,90,170,0)"),
          (e.strokeStyle = d),
          (e.lineWidth = 8),
          (e.lineCap = "round"),
          e.beginPath(),
          e.moveTo(c, l),
          e.lineTo(c - 60, l - 120),
          e.stroke(),
          this.glow(c, l, 18, "255,200,120", 1),
          e.restore());
      }
      e.save();
      for (const r of this.rings) {
        const i = r.age / r.life,
          o = 1 - (1 - i) * (1 - i),
          a = this.project(r.x, r.r, r.z);
        ((e.globalAlpha = 1 - i),
          (e.strokeStyle = r.color),
          (e.lineWidth = r.w * (1 - i) + 1),
          e.beginPath(),
          e.ellipse(a.x, a.y, 10 + r.max * o, 5 + r.max * o * 0.55, 0, 0, w),
          e.stroke());
      }
      (e.restore(),
        this.drawNovaBarrier(),
        this.world.id !== "nova" && this.drawSparks());
      for (const r of this.fireworks)
        (e.save(),
          (e.globalCompositeOperation = "lighter"),
          (e.strokeStyle = r.color),
          (e.lineWidth = 2),
          e.beginPath(),
          r.trail.forEach(([i, o], a) => (a ? e.lineTo(i, o) : e.moveTo(i, o))),
          e.stroke(),
          this.glow(r.x, r.y, 8, "255,240,200", 1),
          e.restore());
      for (const r of this.fx) {
        const i = Math.max(0, 1 - r.age / r.life),
          o = r.s ? r : this.project(r.x, r.r, r.z);
        switch ((e.save(), (e.globalAlpha = i), r.k)) {
          case "petal":
            this.petal(o.x, o.y, r.size, r.rot, r.color);
            break;
          case "star":
            ((e.globalCompositeOperation = "lighter"),
              this.star4(
                o.x,
                o.y,
                r.size * (0.6 + i * 0.6),
                r.rot + r.age * 4,
                r.color,
              ));
            break;
          case "spark":
          case "ember":
            ((e.globalCompositeOperation = "lighter"),
              (e.fillStyle = r.color),
              e.beginPath(),
              e.arc(o.x, o.y, r.size * (0.5 + i * 0.5), 0, w),
              e.fill());
            break;
          case "fw": {
            ((e.globalCompositeOperation = "lighter"),
              (e.strokeStyle = r.color),
              (e.lineWidth = r.size),
              (e.lineCap = "round"),
              e.beginPath(),
              e.moveTo(o.x, o.y),
              e.lineTo(o.x - r.vx * 0.05, o.y - r.vy * 0.05),
              e.stroke());
            break;
          }
          case "smoke":
            ((e.globalAlpha = i * 0.45),
              (e.fillStyle = r.color),
              e.beginPath(),
              e.arc(o.x, o.y, r.size * (1.4 - i * 0.6), 0, w),
              e.fill());
            break;
          case "debris":
            (e.translate(o.x, o.y),
              e.rotate(r.rot),
              (e.fillStyle = r.color),
              e.fillRect(-r.size / 2, -r.size / 2, r.size, r.size * 0.7));
            break;
          case "bubble":
            ((e.strokeStyle = r.color),
              (e.lineWidth = 1.3),
              e.beginPath(),
              e.arc(o.x, o.y, r.size * (1.6 - i * 0.6), 0, w),
              e.stroke(),
              (e.fillStyle = "rgba(255,255,255,0.6)"),
              e.fillRect(o.x - r.size * 0.4, o.y - r.size * 0.5, 1.5, 1.5));
            break;
          case "spirit": {
            e.globalCompositeOperation = "lighter";
            const a = o.y + Math.sin(this.time * 3 + r.ph) * 12;
            (this.glow(o.x, a, r.size * 2.6, "143,243,255", 0.35),
              (e.fillStyle = r.color),
              e.beginPath(),
              e.moveTo(o.x + r.size, a),
              e.quadraticCurveTo(
                o.x,
                a - r.size * 1.6,
                o.x - r.size * 2.4,
                a - Math.sin(this.time * 8 + r.ph) * 4,
              ),
              e.quadraticCurveTo(o.x, a + r.size * 1.2, o.x + r.size, a),
              e.fill(),
              e.beginPath(),
              e.moveTo(o.x + r.size * 0.4, a - r.size * 0.6),
              e.lineTo(o.x + r.size * 0.6, a - r.size * 1.5),
              e.lineTo(o.x + r.size * 0.95, a - r.size * 0.5),
              e.fill());
            break;
          }
        }
        e.restore();
      }
      (t?.id === "hanabi" &&
        (e.save(),
        (e.globalCompositeOperation = "lighter"),
        (e.fillStyle = `rgba(255,150,90,${0.05 + Math.sin(this.time * 6) * 0.03})`),
        e.fillRect(-500, -500, 2e3, 1600),
        e.restore()),
        this.flash > 0 &&
          !this.reducedMotion &&
          ((e.fillStyle = `rgba(${this.flashColor},${this.flash * 0.45})`),
          e.fillRect(-500, -500, 2e3, 1600)));
      const s = this.flashText;
      if (s) {
        const r = s.age / s.life,
          i =
            s.age < 0.15
              ? 0.6 + (s.age / 0.15) * 0.55
              : 1.15 - Math.min(0.15, (s.age - 0.15) * 0.5),
          o = Math.min(1, (s.life - s.age) / 0.4);
        (e.save(),
          (e.globalAlpha = o),
          e.translate(500, 190),
          e.rotate(-0.06),
          e.scale(i, i),
          (e.globalCompositeOperation = "lighter"));
        for (let c = 0; c < 18; c++) {
          const l = -40 + R(c * 3.3) * 80,
            d = -340 + R(c * 7.1) * 120 - r * 80;
          ((e.strokeStyle = `${s.color}66`),
            (e.lineWidth = 2),
            e.beginPath(),
            e.moveTo(d, l),
            e.lineTo(d + 140 + R(c) * 200, l),
            e.stroke());
        }
        ((e.globalCompositeOperation = "source-over"),
          (e.textAlign = "center"),
          (e.textBaseline = "middle"),
          (e.font =
            "900 46px 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', sans-serif"),
          (e.lineWidth = 8),
          (e.strokeStyle = "#1b1440"),
          e.strokeText(s.text, 0, -6));
        const a = e.createLinearGradient(0, -30, 0, 20);
        (a.addColorStop(0, "#ffffff"),
          a.addColorStop(1, s.color),
          (e.fillStyle = a),
          e.fillText(s.text, 0, -6),
          (e.font =
            "italic 900 20px 'Barlow Condensed', 'DM Sans', sans-serif"),
          (e.lineWidth = 5),
          e.strokeText(s.sub, 0, 32),
          (e.fillStyle = "#ffffff"),
          e.fillText(s.sub, 0, 32),
          e.restore());
      }
      if (t) {
        const r = Math.min(1, t.age / 0.3, (t.life - t.age) / 0.3);
        (e.save(),
          (e.globalAlpha = r),
          (e.fillStyle = "rgba(20,12,45,0.78)"),
          e.beginPath(),
          e.roundRect
            ? e.roundRect(380, 92, 240, 40, 14)
            : e.rect(380, 92, 240, 40),
          e.fill(),
          (e.strokeStyle = t.color),
          (e.lineWidth = 2),
          e.stroke(),
          (e.fillStyle = t.color),
          (e.font =
            "italic 900 17px 'Barlow Condensed', 'DM Sans', sans-serif"),
          (e.textAlign = "center"),
          (e.textBaseline = "middle"),
          e.fillText(`${t.jp} \xB7 ${t.name}`, 500, 108),
          (e.fillStyle = "rgba(255,255,255,0.2)"),
          e.fillRect(396, 122, 208, 4),
          (e.fillStyle = t.color),
          e.fillRect(396, 122, 208 * (1 - t.age / t.life), 4),
          e.restore());
      }
    },
  };
function Ko(e) {
  Object.assign(e.prototype, Ho);
}
var Xo = {
    name: "anchor",
    node: [
      ["path", { d: "M12 6v16", key: "nqf5sj" }],
      ["path", { d: "m19 13 2-1a9 9 0 0 1-18 0l2 1", key: "y7qv08" }],
      ["path", { d: "M9 11h6", key: "1fldmi" }],
      ["circle", { cx: "12", cy: "4", r: "2", key: "muu5ef" }],
    ],
  },
  Yo = H(Xo),
  Zo = {
    name: "arrow-down",
    node: [
      ["path", { d: "M12 5v14", key: "s699le" }],
      ["path", { d: "m19 12-7 7-7-7", key: "1idqje" }],
    ],
  },
  vr = H(Zo),
  Qo = {
    name: "arrow-left",
    node: [
      ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
      ["path", { d: "M19 12H5", key: "x3x0zl" }],
    ],
  },
  wr = H(Qo),
  Jo = {
    name: "arrow-right",
    node: [
      ["path", { d: "M5 12h14", key: "1ays0h" }],
      ["path", { d: "m12 5 7 7-7 7", key: "xquz4c" }],
    ],
  },
  Zt = H(Jo),
  ea = {
    name: "arrow-up-right",
    node: [
      ["path", { d: "M7 7h10v10", key: "1tivn9" }],
      ["path", { d: "M7 17 17 7", key: "1vkiza" }],
    ],
  },
  Ae = H(ea),
  ta = {
    name: "arrow-up",
    node: [
      ["path", { d: "m5 12 7-7 7 7", key: "hav0vg" }],
      ["path", { d: "M12 19V5", key: "x0mq9r" }],
    ],
  },
  kr = H(ta),
  sa = {
    name: "check",
    node: [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]],
  },
  Pt = H(sa),
  ra = {
    name: "chevron-right",
    node: [["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]],
  },
  ia = H(ra),
  oa = {
    name: "circle-question-mark",
    node: [
      ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
      ["path", { d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", key: "1u773s" }],
      ["path", { d: "M12 17h.01", key: "p32p05" }],
    ],
  },
  jr = H(oa),
  aa = {
    name: "earth",
    node: [
      ["path", { d: "M21.54 15H17a2 2 0 0 0-2 2v4.54", key: "1djwo0" }],
      [
        "path",
        {
          d: "M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",
          key: "1tzkfa",
        },
      ],
      [
        "path",
        {
          d: "M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",
          key: "14pb5j",
        },
      ],
      ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ],
  },
  Mr = H(aa),
  na = {
    name: "feather",
    node: [
      [
        "path",
        {
          d: "M14.086 18.412A2 2 0 0112.67 19H5v-7.672a2 2 0 01.586-1.414L11.75 3.75a6 6 0 118.49 8.49z",
          key: "1nq9jb",
        },
      ],
      ["path", { d: "M16 8 2 22", key: "vp34q" }],
      ["path", { d: "M17.488 15H9", key: "16yirz" }],
    ],
  },
  Qt = H(na),
  la = {
    name: "flag",
    node: [
      [
        "path",
        {
          d: "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528",
          key: "1jaruq",
        },
      ],
    ],
  },
  ca = H(la),
  da = {
    name: "gamepad-2",
    node: [
      ["line", { x1: "6", x2: "10", y1: "11", y2: "11", key: "1gktln" }],
      ["line", { x1: "8", x2: "8", y1: "9", y2: "13", key: "qnk9ow" }],
      ["line", { x1: "15", x2: "15.01", y1: "12", y2: "12", key: "krot7o" }],
      ["line", { x1: "18", x2: "18.01", y1: "10", y2: "10", key: "1lcuu1" }],
      [
        "path",
        {
          d: "M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z",
          key: "mfqc10",
        },
      ],
    ],
  },
  Sr = H(da),
  ha = {
    name: "lock-keyhole",
    node: [
      ["circle", { cx: "12", cy: "16", r: "1", key: "1au0dj" }],
      [
        "rect",
        { x: "3", y: "10", width: "18", height: "12", rx: "2", key: "6s8ecr" },
      ],
      ["path", { d: "M7 10V7a5 5 0 0 1 10 0v3", key: "1pqi11" }],
    ],
  },
  Jt = H(ha),
  fa = {
    name: "maximize-2",
    node: [
      ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
      ["path", { d: "m21 3-7 7", key: "1l2asr" }],
      ["path", { d: "m3 21 7-7", key: "tjx5ai" }],
      ["path", { d: "M9 21H3v-6", key: "wtvkvv" }],
    ],
  },
  ua = H(fa),
  pa = {
    name: "minimize-2",
    node: [
      ["path", { d: "m14 10 7-7", key: "oa77jy" }],
      ["path", { d: "M20 10h-6V4", key: "mjg0md" }],
      ["path", { d: "m3 21 7-7", key: "tjx5ai" }],
      ["path", { d: "M4 14h6v6", key: "rmj7iw" }],
    ],
  },
  ma = H(pa),
  ga = {
    name: "pause",
    node: [
      [
        "rect",
        { x: "14", y: "3", width: "5", height: "18", rx: "1", key: "kaeet6" },
      ],
      [
        "rect",
        { x: "5", y: "3", width: "5", height: "18", rx: "1", key: "1wsw3u" },
      ],
    ],
  },
  es = H(ga),
  ba = {
    name: "play",
    node: [
      [
        "path",
        {
          d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
          key: "10ikf1",
        },
      ],
    ],
  },
  Cr = H(ba),
  xa = {
    name: "rotate-ccw",
    node: [
      [
        "path",
        {
          d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
          key: "1357e3",
        },
      ],
      ["path", { d: "M3 3v5h5", key: "1xhq8a" }],
    ],
  },
  ya = H(xa),
  va = {
    name: "sparkles",
    node: [
      [
        "path",
        {
          d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
          key: "1s2grr",
        },
      ],
      ["path", { d: "M20 2v4", key: "1rf3ol" }],
      ["path", { d: "M22 4h-4", key: "gwowj6" }],
      ["circle", { cx: "4", cy: "20", r: "2", key: "6kqj1y" }],
    ],
  },
  Je = H(va),
  wa = {
    name: "trees",
    node: [
      [
        "path",
        {
          d: "M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z",
          key: "1l6gj6",
        },
      ],
      ["path", { d: "M7 16v6", key: "1a82de" }],
      ["path", { d: "M13 19v3", key: "13sx9i" }],
      [
        "path",
        {
          d: "M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5",
          key: "1sj9kv",
        },
      ],
    ],
  },
  ka = H(wa),
  ja = {
    name: "trophy",
    node: [
      [
        "path",
        { d: "M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2", key: "pwuv1l" },
      ],
      [
        "path",
        { d: "M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2", key: "1y54w1" },
      ],
      [
        "path",
        {
          d: "M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3",
          key: "e30mpu",
        },
      ],
      ["path", { d: "M4 22h16", key: "57wxv0" }],
      [
        "path",
        {
          d: "M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z",
          key: "1mhfuq",
        },
      ],
      [
        "path",
        {
          d: "M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3",
          key: "i0yafy",
        },
      ],
    ],
  },
  Tr = H(ja),
  Ma = {
    name: "volume-2",
    node: [
      [
        "path",
        {
          d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
          key: "uqj9uw",
        },
      ],
      ["path", { d: "M16 9a5 5 0 0 1 0 6", key: "1q6k2b" }],
      ["path", { d: "M19.364 18.364a9 9 0 0 0 0-12.728", key: "ijwkga" }],
    ],
  },
  Er = H(Ma),
  Sa = {
    name: "volume-x",
    node: [
      [
        "path",
        {
          d: "M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z",
          key: "1p7khw",
        },
      ],
      ["path", { d: "m16.5 14.5 5-5", key: "cul3yw" }],
      ["path", { d: "m16.5 9.5 5 5", key: "1akey5" }],
    ],
  },
  Rr = H(Sa),
  Ca = {
    name: "x",
    node: [
      ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
      ["path", { d: "m6 6 12 12", key: "d8bk6v" }],
    ],
  },
  Ta = H(Ca),
  Ea = {
    name: "zap",
    node: [
      [
        "path",
        {
          d: "M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z",
          key: "1v7up4",
        },
      ],
    ],
  },
  ts = H(Ea),
  p = gr(Vo()),
  Ra = Object.defineProperty,
  nt = (e, t) => Ra(e, "name", { value: t, configurable: !0 }),
  Pr = !!(
    typeof window < "u" &&
    window.document &&
    window.document.createElement
  );
function Xe(e, t, { checkForDefaultPrevented: s = !0 } = {}) {
  return nt(function (r) {
    if ((e?.(r), s === !1 || !r || !r.defaultPrevented)) return t?.(r);
  }, "handleEvent");
}
nt(Xe, "composeEventHandlers");
function Pa(e) {
  if (!Pr) throw Error("Cannot access window outside of the DOM");
  return e?.ownerDocument?.defaultView ?? window;
}
nt(Pa, "getOwnerWindow");
function ss(e) {
  if (!Pr) throw Error("Cannot access document outside of the DOM");
  return e?.ownerDocument ?? document;
}
nt(ss, "getOwnerDocument");
function Nr(e, t = !1) {
  let { activeElement: s } = ss(e);
  if (!s?.nodeName) return null;
  if (zr(s) && s.contentDocument) return Nr(s.contentDocument.body, t);
  if (t) {
    let r = s.getAttribute("aria-activedescendant");
    if (r) {
      let i = ss(s).getElementById(r);
      if (i) return i;
    }
  }
  return s;
}
nt(Nr, "getActiveElement");
function zr(e) {
  return e.tagName === "IFRAME";
}
nt(zr, "isFrame");
var Ar = gr(_o()),
  n = Uo(),
  Na = Object.defineProperty,
  za = (e, t) => Na(e, "name", { value: t, configurable: !0 }),
  et = [
    "a",
    "button",
    "div",
    "form",
    "h2",
    "h3",
    "img",
    "input",
    "label",
    "li",
    "nav",
    "ol",
    "p",
    "select",
    "span",
    "svg",
    "ul",
  ].reduce((e, t) => {
    let s = Xt(`Primitive.${t}`),
      r = p.forwardRef((i, o) => {
        let { asChild: a, ...c } = i,
          l = a ? s : t;
        return (
          typeof window < "u" && (window[Symbol.for("radix-ui")] = !0),
          (0, n.jsx)(l, { ...c, ref: o })
        );
      });
    return ((r.displayName = `Primitive.${t}`), { ...e, [t]: r });
  }, {});
function Or(e, t) {
  e && Ar.flushSync(() => e.dispatchEvent(t));
}
za(Or, "dispatchDiscreteCustomEvent");
var $e = globalThis?.document ? p.useLayoutEffect : () => {},
  Aa = Object.defineProperty,
  Oa = (e, t) => Aa(e, "name", { value: t, configurable: !0 }),
  Lr = p.useInsertionEffect;
function lt(e) {
  let t = p.useRef(e);
  return (
    typeof Lr == "function"
      ? Lr(() => {
          t.current = e;
        })
      : $e(() => {
          t.current = e;
        }),
    p.useMemo(
      () =>
        (...s) =>
          t.current?.(...s),
      [],
    )
  );
}
Oa(lt, "useCallbackRef");
var La = Object.defineProperty,
  de = (e, t) => La(e, "name", { value: t, configurable: !0 }),
  rs = "dismissableLayer.update",
  Ia = "dismissableLayer.pointerDownOutside",
  Da = "dismissableLayer.focusOutside",
  Ir,
  Dr = p.createContext({
    layers: new Set(),
    layersWithOutsidePointerEventsDisabled: new Set(),
    branches: new Set(),
    dismissableSurfaces: new Set(),
  }),
  Wa = p.forwardRef(
    de(function (e, t) {
      let {
          disableOutsidePointerEvents: s = !1,
          deferPointerDownOutside: r = !1,
          onEscapeKeyDown: i,
          onPointerDownOutside: o,
          onFocusOutside: a,
          onInteractOutside: c,
          onDismiss: l,
          ...d
        } = e,
        f = p.useContext(Dr),
        [h, u] = p.useState(null),
        g = h?.ownerDocument ?? globalThis?.document,
        [, x] = p.useState({}),
        y = ot(t, u),
        v = Array.from(f.layers),
        [N] = [...f.layersWithOutsidePointerEventsDisabled].slice(-1),
        S = N ? v.indexOf(N) : -1,
        k = h ? v.indexOf(h) : -1,
        O = f.layersWithOutsidePointerEventsDisabled.size > 0,
        I = k >= S,
        $ = p.useRef(!1),
        L = $r(
          (F) => {
            (o?.(F), c?.(F), F.defaultPrevented || l?.());
          },
          {
            ownerDocument: g,
            deferPointerDownOutside: r,
            isDeferredPointerDownOutsideRef: $,
            dismissableSurfaces: f.dismissableSurfaces,
            shouldHandlePointerDownOutside: p.useCallback(
              (F) => {
                if (!(F instanceof Node)) return !1;
                let _ = [...f.branches].some((he) => he.contains(F));
                return I && !_;
              },
              [f.branches, I],
            ),
          },
        ),
        C = Fr((F) => {
          if (r && $.current) return;
          let _ = F.target;
          [...f.branches].some((he) => he.contains(_)) ||
            (a?.(F), c?.(F), F.defaultPrevented || l?.());
        }, g),
        B = h ? k === v.length - 1 : !1,
        Z = lt((F) => {
          F.key === "Escape" &&
            (i?.(F), !F.defaultPrevented && l && (F.preventDefault(), l()));
        });
      return (
        p.useEffect(() => {
          if (B)
            return (
              g.addEventListener("keydown", Z, { capture: !0 }),
              () => g.removeEventListener("keydown", Z, { capture: !0 })
            );
        }, [g, B, Z]),
        p.useEffect(() => {
          if (h)
            return (
              s &&
                (f.layersWithOutsidePointerEventsDisabled.size === 0 &&
                  ((Ir = g.body.style.pointerEvents),
                  (g.body.style.pointerEvents = "none")),
                f.layersWithOutsidePointerEventsDisabled.add(h)),
              f.layers.add(h),
              is(),
              () => {
                s &&
                  (f.layersWithOutsidePointerEventsDisabled.delete(h),
                  f.layersWithOutsidePointerEventsDisabled.size === 0 &&
                    (g.body.style.pointerEvents = Ir));
              }
            );
        }, [h, g, s, f]),
        p.useEffect(
          () => () => {
            h &&
              (f.layers.delete(h),
              f.layersWithOutsidePointerEventsDisabled.delete(h),
              is());
          },
          [h, f],
        ),
        p.useEffect(() => {
          let F = de(() => x({}), "handleUpdate");
          return (
            document.addEventListener(rs, F),
            () => document.removeEventListener(rs, F)
          );
        }, []),
        (0, n.jsx)(et.div, {
          ...d,
          ref: y,
          style: {
            pointerEvents: O ? (I ? "auto" : "none") : void 0,
            ...e.style,
          },
          onFocusCapture: Xe(e.onFocusCapture, C.onFocusCapture),
          onBlurCapture: Xe(e.onBlurCapture, C.onBlurCapture),
          onPointerDownCapture: Xe(
            e.onPointerDownCapture,
            L.onPointerDownCapture,
          ),
        })
      );
    }, "DismissableLayer"),
  );
function Wr() {
  let e = p.useContext(Dr),
    [t, s] = p.useState(null);
  return (
    p.useEffect(() => {
      if (t)
        return (
          e.dismissableSurfaces.add(t),
          () => {
            e.dismissableSurfaces.delete(t);
          }
        );
    }, [t, e.dismissableSurfaces]),
    s
  );
}
de(Wr, "useDismissableLayerSurface");
var $a = de(() => !0, "IS_TRUE");
function $r(e, t) {
  let {
      ownerDocument: s = globalThis?.document,
      deferPointerDownOutside: r = !1,
      isDeferredPointerDownOutsideRef: i,
      dismissableSurfaces: o,
      shouldHandlePointerDownOutside: a = $a,
    } = t,
    c = lt(e),
    l = p.useRef(!1),
    d = p.useRef(!1),
    f = p.useRef(new Map()),
    h = p.useRef(() => {});
  return (
    p.useEffect(() => {
      function u() {
        ((d.current = !1), (i.current = !1), f.current.clear());
      }
      de(u, "resetOutsideInteraction");
      function g() {
        return Array.from(f.current.values()).some(Boolean);
      }
      de(g, "isOutsideInteractionIntercepted");
      function x(k) {
        if (!d.current) return;
        let O = k.target;
        ((O instanceof Node && [...o].some((I) => I.contains(O))) ||
          f.current.set(k.type, !0),
          k.type === "click" &&
            window.setTimeout(() => {
              d.current && h.current();
            }, 0));
      }
      de(x, "handleInteractionCapture");
      function y(k) {
        d.current && f.current.set(k.type, !1);
      }
      de(y, "handleInteractionBubble");
      let v = de((k) => {
          if (k.target && !l.current) {
            let O = function () {
              s.removeEventListener("click", h.current);
              let $ = g();
              (u(), $ || os(Ia, c, I, { discrete: !0 }));
            };
            if (
              (de(O, "handleAndDispatchPointerDownOutsideEvent"), !a(k.target))
            ) {
              (s.removeEventListener("click", h.current),
                u(),
                (l.current = !1));
              return;
            }
            let I = { originalEvent: k };
            ((d.current = !0),
              (i.current = r && k.button === 0),
              f.current.clear(),
              !r || k.button !== 0
                ? O()
                : (s.removeEventListener("click", h.current),
                  (h.current = O),
                  s.addEventListener("click", h.current, { once: !0 })));
          } else (s.removeEventListener("click", h.current), u());
          l.current = !1;
        }, "handlePointerDown"),
        N = [
          "pointerup",
          "mousedown",
          "mouseup",
          "touchstart",
          "touchend",
          "click",
        ];
      for (let k of N) (s.addEventListener(k, x, !0), s.addEventListener(k, y));
      let S = window.setTimeout(() => {
        s.addEventListener("pointerdown", v);
      }, 0);
      return () => {
        (window.clearTimeout(S),
          s.removeEventListener("pointerdown", v),
          s.removeEventListener("click", h.current));
        for (let k of N)
          (s.removeEventListener(k, x, !0), s.removeEventListener(k, y));
      };
    }, [s, c, r, i, o, a]),
    { onPointerDownCapture: de(() => (l.current = !0), "onPointerDownCapture") }
  );
}
de($r, "usePointerDownOutside");
function Fr(e, t = globalThis?.document) {
  let s = lt(e),
    r = p.useRef(!1);
  return (
    p.useEffect(() => {
      let i = de((o) => {
        o.target &&
          !r.current &&
          os(Da, s, { originalEvent: o }, { discrete: !1 });
      }, "handleFocus");
      return (
        t.addEventListener("focusin", i),
        () => t.removeEventListener("focusin", i)
      );
    }, [t, s]),
    {
      onFocusCapture: de(() => (r.current = !0), "onFocusCapture"),
      onBlurCapture: de(() => (r.current = !1), "onBlurCapture"),
    }
  );
}
de(Fr, "useFocusOutside");
function is() {
  let e = new CustomEvent(rs);
  document.dispatchEvent(e);
}
de(is, "dispatchUpdate");
function os(e, t, s, { discrete: r }) {
  let i = s.originalEvent.target,
    o = new CustomEvent(e, { bubbles: !1, cancelable: !0, detail: s });
  (t && i.addEventListener(e, t, { once: !0 }),
    r ? Or(i, o) : i.dispatchEvent(o));
}
de(os, "handleAndDispatchCustomEvent");
var Fa = Object.defineProperty,
  re = (e, t) => Fa(e, "name", { value: t, configurable: !0 }),
  as = "focusScope.autoFocusOnMount",
  ns = "focusScope.autoFocusOnUnmount",
  Gr = { bubbles: !1, cancelable: !0 },
  Ga = p.forwardRef(
    re(function (e, t) {
      let {
          loop: s = !1,
          trapped: r = !1,
          branches: i,
          onMountAutoFocus: o,
          onUnmountAutoFocus: a,
          ...c
        } = e,
        [l, d] = p.useState(null),
        f = lt(o),
        h = lt(a),
        u = p.useRef(null),
        g = ot(t, d),
        x = p.useRef(i);
      p.useEffect(() => {
        x.current = i;
      });
      let y = p.useCallback(
          (S) =>
            S
              ? l?.contains(S)
                ? !0
                : !!x.current?.some((k) => k.contains(S))
              : !1,
          [l],
        ),
        v = p.useRef({
          paused: !1,
          pause() {
            this.paused = !0;
          },
          resume() {
            this.paused = !1;
          },
        }).current;
      (p.useEffect(() => {
        if (r) {
          let S = function ($) {
              if (v.paused || !l) return;
              let L = $.target;
              y(L) ? (u.current = L) : Fe(u.current, { select: !0 });
            },
            k = function ($) {
              if (v.paused || !l) return;
              let L = $.relatedTarget;
              L !== null && (y(L) || Fe(u.current, { select: !0 }));
            },
            O = function ($) {
              if (document.activeElement === document.body)
                for (let L of $) L.removedNodes.length > 0 && Fe(l);
            };
          (re(S, "handleFocusIn"),
            re(k, "handleFocusOut"),
            re(O, "handleMutations"),
            document.addEventListener("focusin", S),
            document.addEventListener("focusout", k));
          let I = new MutationObserver(O);
          return (
            l && I.observe(l, { childList: !0, subtree: !0 }),
            () => {
              (document.removeEventListener("focusin", S),
                document.removeEventListener("focusout", k),
                I.disconnect());
            }
          );
        }
      }, [r, l, v.paused, y]),
        p.useEffect(() => {
          if (l) {
            Xr.add(v);
            let S = document.activeElement;
            if (!l.contains(S)) {
              let k = new CustomEvent(as, Gr);
              (l.addEventListener(as, f),
                l.dispatchEvent(k),
                k.defaultPrevented ||
                  (_r(Zr(ls(l)), { select: !0 }),
                  document.activeElement === S && Fe(l)));
            }
            return () => {
              l.removeEventListener(as, f);
              let k = l.ownerDocument,
                O = CustomEvent;
              setTimeout(() => {
                let I = new O(ns, Gr);
                (l.addEventListener(ns, h),
                  l.dispatchEvent(I),
                  I.defaultPrevented || Fe(S ?? k.body, { select: !0 }),
                  l.removeEventListener(ns, h),
                  Xr.remove(v));
              }, 0);
            };
          }
        }, [l, f, h, v]));
      let N = p.useCallback(
        (S) => {
          if ((!s && !r) || v.paused) return;
          let k = S.key === "Tab" && !S.altKey && !S.ctrlKey && !S.metaKey,
            O = document.activeElement;
          if (k && O) {
            let I = S.currentTarget,
              [$, L] = Ur(I);
            $ && L
              ? !S.shiftKey && O === L
                ? (S.preventDefault(), s && Fe($, { select: !0 }))
                : S.shiftKey &&
                  O === $ &&
                  (S.preventDefault(), s && Fe(L, { select: !0 }))
              : O === I && S.preventDefault();
          }
        },
        [s, r, v.paused],
      );
      return (0, n.jsx)(et.div, { tabIndex: -1, ...c, ref: g, onKeyDown: N });
    }, "FocusScope"),
  ),
  Br = p.createContext(null);
function qr({ registry: e, children: t }) {
  return e ? (0, n.jsx)(Br.Provider, { value: e, children: t }) : t;
}
re(qr, "FocusScopeBranchProvider");
function Vr() {
  let [e, t] = p.useState([]);
  return {
    nodes: e,
    registry: p.useMemo(
      () => ({
        add: re((s) => t((r) => (r.includes(s) ? r : [...r, s])), "add"),
        remove: re((s) => t((r) => r.filter((i) => i !== s)), "remove"),
      }),
      [],
    ),
  };
}
re(Vr, "useFocusScopeBranchRegistry");
function Ba(e) {
  let t = p.useContext(Br);
  p.useEffect(() => {
    if (e && t) return (t.add(e), () => t.remove(e));
  }, [e, t]);
}
re(Ba, "useFocusScopeBranch");
function _r(e, { select: t = !1 } = {}) {
  let s = document.activeElement;
  for (let r of e)
    if ((Fe(r, { select: t }), document.activeElement !== s)) return;
}
re(_r, "focusFirst");
function Ur(e) {
  let t = ls(e);
  return [cs(t, e), cs(t.reverse(), e)];
}
re(Ur, "getTabbableEdges");
function ls(e) {
  let t = [],
    s = e.ownerDocument.createTreeWalker(e, NodeFilter.SHOW_ELEMENT, {
      acceptNode: re((r) => {
        let i = r.tagName === "INPUT" && r.type === "hidden";
        return r.disabled || r.hidden || i
          ? NodeFilter.FILTER_SKIP
          : r.tabIndex >= 0
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP;
      }, "acceptNode"),
    });
  for (; s.nextNode();) t.push(s.currentNode);
  return t;
}
re(ls, "getTabbableCandidates");
function cs(e, t) {
  let s =
    typeof t.checkVisibility == "function" &&
    t.checkVisibility({ checkVisibilityCSS: !0 });
  for (let r of e)
    if (
      !(s ? !r.checkVisibility({ checkVisibilityCSS: !0 }) : Hr(r, { upTo: t }))
    )
      return r;
}
re(cs, "findVisible");
function Hr(e, { upTo: t }) {
  if (getComputedStyle(e).visibility === "hidden") return !0;
  for (; e;) {
    if (t !== void 0 && e === t) return !1;
    if (getComputedStyle(e).display === "none") return !0;
    e = e.parentElement;
  }
  return !1;
}
re(Hr, "isHidden");
function Kr(e) {
  return e.tagName === "INPUT" && typeof e.select == "function";
}
re(Kr, "isSelectableInput");
function Fe(e, { select: t = !1 } = {}) {
  if (e && e.focus) {
    let s = (e.ownerDocument ?? document).activeElement;
    (e.focus({ preventScroll: !0 }), e !== s && Kr(e) && t && e.select());
  }
}
re(Fe, "focus");
var Xr = Yr();
function Yr() {
  let e = [];
  return {
    add(t) {
      let s = e[0];
      (t !== s && s?.pause(), (e = ds(e, t)), e.unshift(t));
    },
    remove(t) {
      ((e = ds(e, t)), e[0]?.resume());
    },
  };
}
re(Yr, "createFocusScopesStack");
function ds(e, t) {
  let s = [...e],
    r = s.indexOf(t);
  return (r !== -1 && s.splice(r, 1), s);
}
re(ds, "arrayRemove");
function Zr(e) {
  return e.filter((t) => t.tagName !== "A");
}
re(Zr, "removeLinks");
var qa = Object.defineProperty,
  Va = (e, t) => qa(e, "name", { value: t, configurable: !0 }),
  _a = p.useId || (() => {}),
  Ua = 0;
function Nt(e) {
  let [t, s] = p.useState(_a());
  return (
    $e(() => {
      e || s((r) => r ?? String(Ua++));
    }, [e]),
    e || (t ? `radix-${t}` : "")
  );
}
Va(Nt, "useId");
var Ha = Object.defineProperty,
  Ka = p.forwardRef(
    ((e, t) => Ha(e, "name", { value: t, configurable: !0 }))(function (e, t) {
      let { container: s, ...r } = e,
        [i, o] = p.useState(!1);
      $e(() => o(!0), []);
      let a = s || (i && globalThis?.document?.body);
      return a
        ? Ar.createPortal((0, n.jsx)(et.div, { ...r, ref: t }), a)
        : null;
    }, "Portal"),
  ),
  Xa = Object.defineProperty,
  Ge = (e, t) => Xa(e, "name", { value: t, configurable: !0 });
function Qr(e, t) {
  return p.useReducer((s, r) => t[s][r] ?? s, e);
}
Ge(Qr, "useStateMachine");
var hs = Ge((e) => {
  let { present: t, children: s } = e,
    r = Jr(t),
    i =
      typeof s == "function" ? s({ present: r.isPresent }) : p.Children.only(s),
    o = ei(r.ref, ti(i));
  return typeof s == "function" || r.isPresent
    ? p.cloneElement(i, { ref: o })
    : null;
}, "Presence");
function Jr(e) {
  let [t, s] = p.useState(),
    r = p.useRef(null),
    i = p.useRef(e),
    o = p.useRef("none"),
    a = p.useRef(void 0),
    [c, l] = Qr(e ? "mounted" : "unmounted", {
      mounted: { UNMOUNT: "unmounted", ANIMATION_OUT: "unmountSuspended" },
      unmountSuspended: { MOUNT: "mounted", ANIMATION_END: "unmounted" },
      unmounted: { MOUNT: "mounted" },
    });
  return (
    p.useEffect(() => {
      c === "mounted"
        ? ((o.current = a.current ?? ct(r.current)), (a.current = void 0))
        : (o.current = "none");
    }, [c]),
    $e(() => {
      let d = r.current,
        f = i.current;
      if (f !== e) {
        let h = o.current,
          u = ct(d);
        (e
          ? ((a.current = u), l("MOUNT"))
          : u === "none" || d?.display === "none"
            ? l("UNMOUNT")
            : l(f && h !== u ? "ANIMATION_OUT" : "UNMOUNT"),
          (i.current = e));
      }
    }, [e, l]),
    $e(() => {
      if (t) {
        let d,
          f = t.ownerDocument.defaultView ?? window,
          h = Ge((g) => {
            let x = ct(r.current).includes(CSS.escape(g.animationName));
            if (g.target === t && x && (l("ANIMATION_END"), !i.current)) {
              let y = t.style.animationFillMode;
              ((t.style.animationFillMode = "forwards"),
                (d = f.setTimeout(() => {
                  t.style.animationFillMode === "forwards" &&
                    (t.style.animationFillMode = y);
                })));
            }
          }, "handleAnimationEnd"),
          u = Ge((g) => {
            g.target === t && (o.current = ct(r.current));
          }, "handleAnimationStart");
        return (
          t.addEventListener("animationstart", u),
          t.addEventListener("animationcancel", h),
          t.addEventListener("animationend", h),
          () => {
            (f.clearTimeout(d),
              t.removeEventListener("animationstart", u),
              t.removeEventListener("animationcancel", h),
              t.removeEventListener("animationend", h));
          }
        );
      }
      l("ANIMATION_END");
    }, [t, l]),
    {
      isPresent: ["mounted", "unmountSuspended"].includes(c),
      ref: p.useCallback((d) => {
        if (d) {
          let f = getComputedStyle(d);
          ((r.current = f), (a.current = ct(f)));
        } else r.current = null;
        s(d);
      }, []),
    }
  );
}
Ge(Jr, "usePresence");
function fs(e, t) {
  if (typeof e == "function") return e(t);
  e != null && (e.current = t);
}
Ge(fs, "setRef");
function ei(...e) {
  let t = p.useRef(e);
  return (
    (t.current = e),
    p.useCallback((s) => {
      let r = t.current,
        i = !1,
        o = r.map((a) => {
          let c = fs(a, s);
          return (!i && typeof c == "function" && (i = !0), c);
        });
      if (i)
        return () => {
          for (let a = 0; a < o.length; a++) {
            let c = o[a];
            typeof c == "function" ? c() : fs(r[a], null);
          }
        };
    }, [])
  );
}
Ge(ei, "useStableComposedRefs");
function ct(e) {
  return e?.animationName || "none";
}
Ge(ct, "getAnimationName");
function ti(e) {
  let t = Object.getOwnPropertyDescriptor(e.props, "ref")?.get,
    s = t && "isReactWarning" in t && t.isReactWarning;
  return s
    ? e.ref
    : ((t = Object.getOwnPropertyDescriptor(e, "ref")?.get),
      (s = t && "isReactWarning" in t && t.isReactWarning),
      s ? e.props.ref : e.props.ref || e.ref);
}
Ge(ti, "getElementRef");
var Ya = Object.defineProperty,
  Za = (e, t) => Ya(e, "name", { value: t, configurable: !0 }),
  si = p.useEffectEvent,
  ri = p.useInsertionEffect;
function ii(e) {
  if (typeof si == "function") return si(e);
  let t = p.useRef(() => {
    throw Error("Cannot call an event handler while rendering.");
  });
  return (
    typeof ri == "function"
      ? ri(() => {
          t.current = e;
        })
      : $e(() => {
          t.current = e;
        }),
    p.useMemo(
      () =>
        (...s) =>
          t.current?.(...s),
      [],
    )
  );
}
Za(ii, "useEffectEvent");
var Qa = Object.defineProperty,
  vt = (e, t) => Qa(e, "name", { value: t, configurable: !0 }),
  Ja = p.useInsertionEffect || $e;
function oi({
  prop: e,
  defaultProp: t,
  onChange: s = vt(() => {}, "onChange"),
  caller: r,
}) {
  let [i, o, a] = ai({ defaultProp: t, onChange: s }),
    c = e !== void 0;
  return [
    c ? e : i,
    p.useCallback(
      (l) => {
        if (c) {
          let d = ni(l) ? l(e) : l;
          d !== e && a.current?.(d);
        } else o(l);
      },
      [c, e, o, a],
    ),
  ];
}
vt(oi, "useControllableState");
function ai({ defaultProp: e, onChange: t }) {
  let [s, r] = p.useState(e),
    i = p.useRef(s),
    o = p.useRef(t);
  return (
    Ja(() => {
      o.current = t;
    }, [t]),
    p.useEffect(() => {
      i.current !== s && (o.current?.(s), (i.current = s));
    }, [s, i]),
    [s, r, o]
  );
}
vt(ai, "useUncontrolledState");
function ni(e) {
  return typeof e == "function";
}
vt(ni, "isFunction");
var li = Symbol("RADIX:SYNC_STATE");
function en(e, t, s, r) {
  let { prop: i, defaultProp: o, onChange: a, caller: c } = t,
    l = i !== void 0,
    d = ii(a),
    f = [{ ...s, state: o }];
  r && f.push(r);
  let [h, u] = p.useReducer(
      (v, N) => {
        if (N.type === li) return { ...v, state: N.state };
        let S = e(v, N);
        return (l && !Object.is(S.state, v.state) && d(S.state), S);
      },
      ...f,
    ),
    g = h.state,
    x = p.useRef(g);
  p.useEffect(() => {
    x.current !== g && ((x.current = g), l || d(g));
  }, [g, x, l]);
  let y = p.useMemo(() => (i === void 0 ? h : { ...h, state: i }), [h, i]);
  return (
    p.useEffect(() => {
      l && !Object.is(i, h.state) && u({ type: li, state: i });
    }, [i, h.state, l]),
    [y, u]
  );
}
vt(en, "useControllableStateReducer");
var dt = (e, t) => ((e % t) + t) % t,
  xe = (e) => {
    let t = Math.sin(e * 127.1 + 311.7) * 43758.5453;
    return t - Math.floor(t);
  },
  ci = class {
    canvas;
    ctx;
    world;
    events;
    mode = "ready";
    x = 5;
    row = 0;
    bestRow = 0;
    camera = 0;
    time = 0;
    idle = 0;
    hop = 0;
    death = 0;
    eagle = !1;
    lastMove = 0;
    flight = 0;
    flightCooldown = 0;
    shield = 0;
    shieldCooldown = 0;
    burst = 0;
    spaceDistance = 50;
    pulse = 0;
    laserCooldown = 0;
    launchShield = 0;
    wasSpace = !1;
    shake = 0;
    lasers = [];
    sparks = [];
    cleared = new Set();
    seed = Math.random() * 1e5;
    reducedMotion =
      typeof window < "u" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    width = 1e3;
    height = 600;
    constructor(e, t, s) {
      ((this.canvas = e),
        (this.ctx = e.getContext("2d")),
        (this.world = t),
        (this.events = s),
        this.initExtras());
    }
    get space() {
      return this.world.id === "nova" && this.bestRow >= 50;
    }
    reset() {
      (this.initExtras(),
        (this.spaceDistance = 50),
        (this.pulse = 0),
        (this.laserCooldown = this.launchShield = this.shake = 0),
        (this.wasSpace = !1),
        (this.lasers = []),
        (this.sparks = []),
        this.cleared.clear(),
        (this.flight =
          this.flightCooldown =
          this.shield =
          this.shieldCooldown =
          this.burst =
            0),
        (this.seed = Math.random() * 1e5),
        this.events.skills?.(0, 0),
        (this.x = 5),
        (this.row = 0),
        (this.bestRow = 0),
        (this.camera = 0),
        (this.time = 0),
        (this.idle = 0),
        (this.hop = 0),
        (this.death = 0),
        (this.eagle = !1),
        (this.lastMove = -1),
        (this.mode = "playing"),
        this.events.score(0));
    }
    get hard() {
      return this.bestRow >= (this.world.id === "dragon" ? 20 : 50);
    }
    activate(e) {
      if (this.mode !== "playing" || this.death) return !1;
      if (this.world.id === "nova") {
        if (e === "flight") return this.space ? this.fire() : this.sakuraDash();
        if (this.shieldCooldown > 0) return !1;
        ((this.shieldCooldown = 30), (this.pulse = 1.2), (this.shield = 4));
        for (let t = this.row - 3; t <= this.row + 8; t++)
          if (this.kind(t) === "road")
            for (let s of this.hazards(t))
              (this.cleared.add(`${t}:${s.index}`), this.explode(s.x, t));
        (this.space &&
          this.rocks.forEach((t) => {
            !t.dead &&
              t.r <= this.row + 9 &&
              ((t.dead = !0), this.blastRock(t));
          }),
          this.onSakuraPulse());
      } else if (
        e === "flight" &&
        this.world.id === "chicken" &&
        this.chickenChar === "luffy"
      ) {
        if (!this.luffyPistol()) return !1;
      } else if (e === "flight" && this.world.id === "frog") {
        if (!this.frogLeap()) return !1;
      } else if (e === "flight") {
        if (this.world.id !== "dragon" || this.flightCooldown > 0) return !1;
        ((this.flight = 3), (this.flightCooldown = 15), this.onDragonFlight());
      } else {
        if (this.bestRow < 150 || this.shieldCooldown > 0) return !1;
        ((this.shield = 4), (this.shieldCooldown = 18), this.onAegis());
      }
      return (
        (this.burst = 0.8),
        this.events.skills?.(
          Math.ceil(this.flightCooldown),
          Math.ceil(this.shieldCooldown),
        ),
        !0
      );
    }
    fire() {
      if (
        this.world.id !== "nova" ||
        this.mode !== "playing" ||
        this.death ||
        !this.space
      )
        return !1;
      this.laserCooldown = 0;
      const e = this.laserStats(),
        t = Math.round(this.x * 2) / 2;
      let s = this.rocks
        .filter(
          (c) =>
            !c.dead &&
            c.r >= this.row - 0.4 &&
            c.r <= this.row + e.range &&
            e.offs.some((l) => Math.abs(c.x - (t + l)) < c.rad + e.half),
        )
        .sort((c, l) => c.r - l.r)
        .slice(0, e.pierce + 1);
      const r = (c, l) => Math.abs(c.x - (t + l)) < c.rad + e.half,
        i = e.offs.map((c) => {
          const l = s.filter((d) => r(d, c));
          return l.length ? l[l.length - 1].r : this.row + e.range;
        }),
        o = e.offs.map((c) => s.some((l) => r(l, c))),
        a = s.length ? s[s.length - 1].r : this.row + e.range;
      for (const c of s) this.hitRock(c, e.dmg);
      return (
        this.lasers.push({
          x: t,
          from: this.row,
          to: a,
          ends: i,
          hits: o,
          offs: e.offs,
          tier: this.tier,
          width: e.width,
          age: 0,
          hit: s.length > 0,
        }),
        (this.shake = Math.max(this.shake, s.length ? 0.18 : 0.08)),
        this.onLaser(t, a, s.length > 0),
        !0
      );
    }
    explode(e, t) {
      let s = ["#ffffff", "#ff9ccc", "#9ff3ff", "#ffe38a", "#d8a6ff"];
      for (let r = 0; r < (this.reducedMotion ? 8 : 26); r++) {
        let i = xe(this.time * 97 + r) * Math.PI * 2,
          o = 1.5 + xe(this.time * 31 + r * 7) * 4;
        this.sparks.push({
          x: e,
          r: t,
          z: 16,
          vx: Math.cos(i) * o,
          vr: Math.sin(i) * o,
          vz: 40 + xe(r + this.time) * 120,
          age: 0,
          life: 0.45 + xe(r * 3 + this.time) * 0.45,
          color: s[r % s.length],
        });
      }
    }
    special(e) {
      if (this.world.id === "nova") return !1;
      let t = this.world.id === "dragon" ? 50 : 110;
      return (
        this.bestRow >= t && e >= t && this.kind(e) === "grass" && e % 3 == 0
      );
    }
    specialX(e) {
      return 1 + Math.floor(xe(e * 61) * 9);
    }
    trapPositions(e) {
      let t = this.specialX(e);
      return this.world.id === "dragon" && this.bestRow >= 110 && e >= 110
        ? [t, (t + 4) % 10]
        : [t];
    }
    specialActive(e) {
      return dt(this.time + xe(e) * 4, 3.6) > 1.4;
    }
    croc(e, t) {
      return this.world.id === "frog" && this.kind(e) === "water" && t % 2 == 0;
    }
    safeCroc(e, t) {
      return xe(this.seed + e * 37 + t * 19) < 0.25;
    }
    kind(e) {
      if (this.world.id === "nova" && e >= 50) return "road";
      if (e <= 1) return "grass";
      if (this.world.id === "dragon" && this.isRail(e)) return "rail";
      let t = {
        bram: "GGRRGGRGGRRG",
        abby: "GGRRGGRGGRRG",
        nova: "GGWRRGGWRRGG",
        chicken: "GGRRRGWWGRRG",
        frog: "GGWRGWWGRRGG",
        fox: "GGRRGGWWRRRG",
        penguin: "GGRGWWGRRGRG",
        robot: "GGRRRGWGRRGG",
        panda: "GGWRRGGWWRRG",
        dragon: "GGRRGWWGRRRG",
      }[this.world.id][dt(e, 12)];
      return t === "W" ? "water" : t === "R" ? "road" : "grass";
    }
    tree(e, t) {
      return (
        !(
          (this.world.id === "frog" || this.world.id === "chicken") &&
          e === this.giftRow &&
          Math.abs(t - this.giftX) <= 1
        ) &&
        !(this.world.id === "nova" && e >= 48) &&
        !(this.world.id === "dragon" && (t < 0 || t > 10)) &&
        e > 1 &&
        this.kind(e) === "grass" &&
        t !== 5 &&
        xe(e * 13 + t * 8) > 0.82
      );
    }
    move(e, t) {
      if (
        this.mode !== "playing" ||
        this.eagle ||
        this.time - this.lastMove < 0.12
      )
        return !1;
      let s = Math.round(this.x) + e,
        r = this.space ? Math.max(50, this.row + t) : this.row + t;
      return this.leap ||
        s < (this.space ? this.spaceMinX : 0) ||
        s > (this.space ? this.spaceMaxX : 10) ||
        r < Math.max(0, this.bestRow - 6) ||
        this.tree(r, s)
        ? !1
        : ((this.x = s),
          (this.row = r),
          (this.idle = 0),
          (this.hop = 0.18),
          (this.lastMove = this.time),
          r > this.bestRow && ((this.bestRow = r), this.events.score(r)),
          !0);
    }
    hazards(e) {
      if (this.world.id === "nova" && e >= 50) return [];
      if (this.world.id === "dragon" && this.kind(e) === "rail")
        return this.trainHazards(e);
      let t = this.kind(e) === "water",
        s = this.hard,
        r = t ? 3 : s ? 4 : 3,
        i = t ? 21 : 23,
        o = e % 2 == 0 ? 1 : -1,
        a = (t ? 0.65 : 1.1 + xe(e) * 0.8) * (s ? 2.15 : 1);
      return Array.from({ length: r }, (c, l) => ({
        index: l,
        x: dt((l * i) / r + this.time * a * o + xe(e) * 8 + 3, i) - 6,
        len: t
          ? 3.9
          : this.space
            ? 1.1
            : this.world.hazard === "meteor"
              ? 1.3
              : 1.65,
        dir: o,
        speed: a,
      })).filter((c) => !this.cleared.has(`${e}:${c.index}`));
    }
    lose(e, t = !1) {
      this.mode !== "playing" ||
        this.death ||
        (!t &&
          this.shield > 0 &&
          this.x >= (this.space ? this.spaceMinX : 0) - 0.5 &&
          this.x <= (this.space ? this.spaceMaxX : 10) + 0.5 &&
          this.kind(this.row) !== "water") ||
        ((this.eagle = t),
        (this.death = 0.001),
        this.events.warning(0),
        t || ((this.mode = "over"), this.events.end(e)));
    }
    update(e) {
      if (this.mode === "ready") {
        this.time += e * 0.3;
        return;
      }
      if (this.mode !== "playing") return;
      (this.updateExtras(e),
        (this.time += e),
        (this.flight = Math.max(0, this.flight - e)),
        (this.flightCooldown = Math.max(0, this.flightCooldown - e)),
        (this.shield = Math.max(0, this.shield - e)),
        (this.shieldCooldown = Math.max(0, this.shieldCooldown - e)),
        (this.burst = Math.max(0, this.burst - e)),
        (this.pulse = Math.max(0, this.pulse - e)),
        (this.laserCooldown = Math.max(0, this.laserCooldown - e)),
        (this.launchShield = Math.max(0, this.launchShield - e)),
        (this.shake = Math.max(0, this.shake - e)));
      for (let i of this.lasers) i.age += e;
      this.lasers = this.lasers.filter((i) => i.age < 0.35);
      for (let i of this.sparks)
        ((i.age += e),
          (i.x += i.vx * e),
          (i.r += i.vr * e),
          (i.z += i.vz * e),
          (i.vz -= 260 * e));
      if (
        ((this.sparks = this.sparks.filter((i) => i.age < i.life)),
        this.space &&
          !this.wasSpace &&
          ((this.shield = Math.max(this.shield, 2)),
          (this.launchShield = 2),
          (this.flightCooldown = 0),
          this.onLaunch()),
        (this.wasSpace = this.space),
        this.events.skills?.(
          Math.ceil(this.flightCooldown),
          Math.ceil(this.shieldCooldown),
        ),
        (this.hop = Math.max(0, this.hop - e)),
        (this.camera +=
          (Math.max(0, this.bestRow - 2) - this.camera) * Math.min(1, e * 7)),
        this.death)
      ) {
        ((this.death += e),
          this.eagle &&
            this.death > 1.4 &&
            ((this.mode = "over"),
            this.events.end(
              "The eagle carried you away. Keep hopping forward!",
            )));
        return;
      }
      if (this.space) {
        (this.events.warning(0),
          (this.spaceDistance =
            Math.max(this.spaceDistance, this.row) + e * 2.4));
        let i = Math.floor(this.spaceDistance);
        ((this.row = i),
          i > this.bestRow && ((this.bestRow = i), this.events.score(i)),
          this.updateRocks(e));
        for (let o of this.cleared)
          Number(o.split(":")[0]) < this.row - 10 && this.cleared.delete(o);
        return;
      }
      this.idle += e;
      let t = this.hard ? 5 : 7;
      if (
        (this.events.warning(this.idle > t - 2 ? Math.ceil(t - this.idle) : 0),
        this.idle >= t)
      ) {
        this.lose("The eagle carried you away.", !0);
        return;
      }
      this.special(this.row) &&
        this.specialActive(this.row) &&
        this.trapPositions(this.row).some((i) => Math.abs(this.x - i) < 0.65) &&
        this.flight <= 0 &&
        this.lose(
          "Caught by a world trap! Cross while its warning ring is quiet.",
        );
      let s = this.kind(this.row),
        r = this.hazards(this.row);
      if (
        (this.flight <= 0 &&
          (s === "road" || s === "rail") &&
          this.hop < 0.1 &&
          r.some((i) => Math.abs(i.x - this.x) < i.len / 2 + 0.22) &&
          this.lose(
            s === "rail"
              ? "A Tokyo express train flattened you! Cross when the signal lights are dark."
              : this.world.id === "dragon"
                ? this.bestRow >= 50
                  ? "Boom! A cosmic meteor crashed into you."
                  : "Honk! A neon taxi hit you."
                : "Oops! You hit " +
                  this.world.obstacle.split(" & ")[0].toLowerCase() +
                  ".",
          ),
        s === "water" && this.flight <= 0 && !this.onLily())
      ) {
        let i = r.find((o) => Math.abs(o.x - this.x) < o.len / 2 + 0.05);
        (i &&
        this.croc(this.row, i.index) &&
        !this.safeCroc(this.row, i.index) &&
        this.hop < 0.09
          ? this.lose("Snap! Only crocodiles with a golden saddle are safe.")
          : i
            ? (this.x += i.dir * i.speed * e)
            : this.hop < 0.09 &&
              this.lose("Splash! Try landing on a floating platform."),
          (this.x < -0.5 || this.x > 10.5) &&
            this.lose("You drifted off the map. Hop onward in time!"));
      }
    }
    project(e, t, s = 0) {
      return {
        x: 485 + (e - 5) * 43 + (t - this.camera) * 28,
        y: 433 + (e - 5) * 18 - (t - this.camera) * 28 - s,
      };
    }
    poly(e, t) {
      let s = this.ctx;
      ((s.fillStyle = t),
        s.beginPath(),
        e.forEach(([r, i], o) => (o ? s.lineTo(r, i) : s.moveTo(r, i))),
        s.closePath(),
        s.fill());
    }
    cube(e, t, s, r, i, o, a, c, l = 0) {
      let d = this.project(e - s / 2, t - r / 2, l),
        f = this.project(e + s / 2, t - r / 2, l),
        h = this.project(e + s / 2, t + r / 2, l),
        u = this.project(e - s / 2, t + r / 2, l);
      (this.poly(
        [
          [d.x, d.y],
          [f.x, f.y],
          [f.x, f.y - i],
          [d.x, d.y - i],
        ],
        a,
      ),
        this.poly(
          [
            [f.x, f.y],
            [h.x, h.y],
            [h.x, h.y - i],
            [f.x, f.y - i],
          ],
          c,
        ),
        this.poly(
          [
            [d.x, d.y - i],
            [f.x, f.y - i],
            [h.x, h.y - i],
            [u.x, u.y - i],
          ],
          o,
        ),
        this.poly(
          [
            [u.x, u.y],
            [d.x, d.y],
            [d.x, d.y - i],
            [u.x, u.y - i],
          ],
          a,
        ));
    }
    character(e, t, s = 0, r = 1) {
      if (this.world.id === "nova" && this.space) {
        this.spaceship(e, t, s);
        return;
      }
      if (this.world.id === "chicken" && this.chickenChar === "luffy") {
        this.drawLuffy(e, t, s);
        return;
      }
      this.behindCharacter(e, t, s, r);
      let i =
          this.world.id === "frog" && this.frogSkin === "king"
            ? {
                ...this.world,
                body: "#16946d",
                face: "#5fe8b4",
                accent: "#ffcf4d",
              }
            : this.world,
        o = this.project(e, t, s),
        a = this.ctx;
      if (
        ((a.fillStyle = "#314b342d"),
        a.beginPath(),
        a.ellipse(o.x, o.y + 3, 17 * r, 7 * r, 0, 0, Math.PI * 2),
        a.fill(),
        this.cube(
          e,
          t,
          0.58 * r,
          0.55 * r,
          25 * r,
          i.body,
          i.body,
          i.accent,
          s + 4,
        ),
        this.cube(
          e,
          t + 0.12,
          0.47 * r,
          0.44 * r,
          22 * r,
          i.face,
          i.face,
          i.body,
          s + 25 * r,
        ),
        i.id !== "nova")
      ) {
        let c = this.project(e + 0.22, t - 0.1, s + 36 * r);
        ((a.fillStyle = "#293c36"), a.fillRect(c.x - 2, c.y, 4 * r, 5 * r));
      }
      if (i.id === "nova") {
        let c = this.reducedMotion ? 0 : Math.sin(this.time * 6) * 5;
        for (let f of [-1, 1]) {
          for (let h = 0; h < 4; h++)
            this.cube(
              e + f * (0.36 + h * 0.05),
              t + 0.22 + h * 0.04,
              0.2 - h * 0.025,
              0.22 - h * 0.02,
              12,
              h % 2 ? "#c9a2d8" : "#b68fcb",
              "#7f5a96",
              "#a07bb8",
              s + 44 - h * 11 + c * f * (h / 3),
            );
          this.cube(
            e + f * 0.36,
            t + 0.12,
            0.3,
            0.14,
            6,
            "#ffb3d1",
            "#c2477f",
            "#e67aa8",
            s + 50,
          );
        }
        this.cube(
          e,
          t + 0.12,
          0.56,
          0.52,
          10,
          "#a07bb8",
          "#7f5a96",
          "#b68fcb",
          s + 44,
        );
        for (let [f, h] of [
          [-0.17, 9],
          [-0.04, 6],
          [0.08, 9],
          [0.19, 6],
        ])
          this.cube(
            e + 0.24,
            t + f,
            0.06,
            0.12,
            h,
            "#b68fcb",
            "#8d67a5",
            "#b68fcb",
            s + 47 - h,
          );
        for (let f of [-0.11, 0.1]) {
          let h = this.project(e + 0.24, t + f, s + 33);
          ((a.fillStyle = "#2a1c3d"),
            a.beginPath(),
            a.ellipse(h.x, h.y, 3.6, 5.6, -0.4, 0, Math.PI * 2),
            a.fill(),
            (a.fillStyle = "#8a6fe0"),
            a.beginPath(),
            a.ellipse(h.x + 0.4, h.y + 1.2, 2.6, 3.8, -0.4, 0, Math.PI * 2),
            a.fill(),
            (a.fillStyle = "#c7f0ff"),
            a.beginPath(),
            a.ellipse(h.x + 0.6, h.y + 2.6, 1.6, 1.4, 0, 0, Math.PI * 2),
            a.fill(),
            (a.fillStyle = "#ffffff"),
            a.fillRect(h.x - 1.8, h.y - 3.4, 2.2, 2.2),
            a.fillRect(h.x + 1, h.y + 0.6, 1, 1),
            (a.strokeStyle = "#2a1c3d"),
            (a.lineWidth = 1.4),
            a.beginPath(),
            a.moveTo(h.x - 3.8, h.y - 3),
            a.lineTo(h.x + 3.2, h.y - 6.2),
            a.lineTo(h.x + 5, h.y - 7.4),
            a.stroke());
          let u = this.project(e + 0.24, t + f * 1.3, s + 27);
          ((a.fillStyle = "#ff8fb8aa"),
            a.beginPath(),
            a.ellipse(u.x + 1, u.y, 3.2, 1.6, -0.4, 0, Math.PI * 2),
            a.fill());
        }
        let l = this.project(e + 0.24, t, s + 26);
        ((a.strokeStyle = "#b4466f"),
          (a.lineWidth = 1.2),
          a.beginPath(),
          a.arc(l.x, l.y - 1, 1.8, 0.2, Math.PI - 0.2),
          a.stroke());
        let d = this.project(e + 0.2, t - 0.2, s + 52);
        ((a.fillStyle = "#ffe38a"), a.beginPath());
        for (let f = 0; f < 10; f++) {
          let h = -Math.PI / 2 + (f * Math.PI) / 5,
            u = f % 2 ? 2.2 : 5;
          a.lineTo(d.x + Math.cos(h) * u, d.y + Math.sin(h) * u);
        }
        (a.closePath(), a.fill());
        for (let f = 0; f < 5; f++) {
          let h =
              (f * Math.PI * 2) / 5 + (this.reducedMotion ? 0 : this.time * 2),
            u = this.project(
              e + Math.cos(h) * 0.75,
              t + Math.sin(h) * 0.45,
              s + 20 + Math.sin(h) * 15,
            );
          ((a.fillStyle = "#ffe1ed"), a.fillRect(u.x, u.y, 5, 3));
        }
      }
      if (
        (i.id === "chicken"
          ? (this.cube(
              e,
              t + 0.1,
              0.12,
              0.25,
              7,
              i.accent,
              i.accent,
              "#aa3f2e",
              s + 47,
            ),
            this.cube(
              e + 0.32,
              t,
              0.24,
              0.18,
              5,
              "#edb85e",
              "#dba34f",
              "#eab45e",
              s + 27,
            ))
          : i.id === "frog"
            ? (this.cube(
                e - 0.15,
                t + 0.13,
                0.16,
                0.17,
                8,
                i.body,
                i.body,
                i.body,
                s + 45,
              ),
              this.cube(
                e + 0.19,
                t + 0.13,
                0.16,
                0.17,
                8,
                i.body,
                i.body,
                i.body,
                s + 45,
              ))
            : i.id === "fox" || i.id === "panda" || i.id === "dragon"
              ? (this.cube(
                  e - 0.18,
                  t + 0.2,
                  0.15,
                  0.17,
                  12,
                  i.accent,
                  i.body,
                  i.accent,
                  s + 44,
                ),
                this.cube(
                  e + 0.16,
                  t + 0.2,
                  0.15,
                  0.17,
                  12,
                  i.accent,
                  i.body,
                  i.accent,
                  s + 44,
                ))
              : i.id === "robot" &&
                this.cube(
                  e,
                  t,
                  0.05,
                  0.05,
                  10,
                  i.accent,
                  i.accent,
                  i.accent,
                  s + 48,
                ),
        this.cube(
          e - 0.17,
          t - 0.25,
          0.16,
          0.22,
          5,
          i.accent,
          i.accent,
          i.accent,
          s,
        ),
        this.cube(
          e + 0.18,
          t - 0.25,
          0.16,
          0.22,
          5,
          i.accent,
          i.accent,
          i.accent,
          s,
        ),
        i.id === "dragon")
      ) {
        let c = this.reducedMotion
          ? 0
          : Math.sin(this.time * (this.flight > 0 ? 22 : 9)) *
            (this.flight > 0 ? 18 : 12);
        (this.cube(
          e - 0.48,
          t,
          0.35,
          0.3,
          9,
          "#8ff3ff",
          "#5b4fd0",
          "#ff6fb5",
          s + 25 + c,
        ),
          this.cube(
            e + 0.48,
            t,
            0.35,
            0.3,
            9,
            "#8ff3ff",
            "#5b4fd0",
            "#ff6fb5",
            s + 25 - c,
          ));
      }
      this.afterCharacter(e, t, s, r);
    }
    decoration(e, t) {
      let s = this.world.decoration;
      if (s === "tokyo") {
        this.tokyoDecoration(e, t);
        return;
      }
      if (s === "swamp") {
        if (dt(t * 3 + e * 5, 4) === 0) {
          for (let r = 0; r < 4; r++) {
            const i = (r - 1.5) * 0.18,
              o = 34 + xe(t * 7 + e + r) * 18;
            (this.cube(
              e + i,
              t + (r % 2 ? 0.1 : -0.1),
              0.06,
              0.06,
              o,
              "#7d9a4a",
              "#55703a",
              "#688543",
            ),
              this.cube(
                e + i,
                t + (r % 2 ? 0.1 : -0.1),
                0.11,
                0.11,
                12,
                "#7a4e2e",
                "#5a3820",
                "#6b4428",
                o - 4,
              ));
          }
          return;
        }
        (this.cube(
          e - 0.22,
          t + 0.1,
          0.1,
          0.42,
          7,
          "#5a4632",
          "#46362a",
          "#3d2f24",
        ),
          this.cube(
            e + 0.2,
            t - 0.12,
            0.38,
            0.1,
            7,
            "#5a4632",
            "#46362a",
            "#3d2f24",
          ),
          this.cube(e, t, 0.24, 0.24, 34, "#5a4632", "#46362a", "#3d2f24"),
          this.cube(e, t, 0.98, 0.92, 22, "#3f6b3a", "#2c4d2b", "#355d33", 28),
          this.cube(
            e + 0.05,
            t - 0.05,
            0.62,
            0.6,
            14,
            "#4f8045",
            "#3a6236",
            "#43703d",
            50,
          ));
        for (const [r, i, o] of [
          [0.36, -0.3, 18],
          [-0.3, 0.32, 14],
          [0.32, 0.3, 11],
        ])
          this.cube(
            e + r,
            t + i,
            0.07,
            0.07,
            o,
            "#8fb35e",
            "#62813f",
            "#76994d",
            28 - o,
          );
        return;
      }
      if (s === "farm") {
        const r = dt(t * 3 + e * 5, 5);
        if (r === 0) {
          (this.cube(e, t, 0.86, 0.8, 26, "#c8442f", "#8f2a1d", "#a8351f"),
            this.cube(e, t, 0.92, 0.86, 4, "#f4efe4", "#c9c2b4", "#dcd6c8", 26),
            this.cube(e, t, 0.7, 0.66, 8, "#9b3122", "#6e2016", "#83291b", 30),
            this.cube(e, t, 0.46, 0.4, 6, "#9b3122", "#6e2016", "#83291b", 38),
            this.cube(
              e + 0.42,
              t,
              0.04,
              0.36,
              15,
              "#f4efe4",
              "#f4efe4",
              "#5b3a22",
              2,
            ));
          return;
        }
        if (r === 1) {
          this.cube(e, t, 0.72, 0.62, 20, "#f1d27a", "#c8a24c", "#dcb95e", 2);
          for (const i of [-0.2, 0.2])
            this.cube(
              e + 0.37,
              t + i,
              0.02,
              0.06,
              18,
              "#b8913f",
              "#b8913f",
              "#b8913f",
              3,
            );
          return;
        }
        if (r === 2) {
          for (let i = 0; i < 3; i++) {
            const o = (i - 1) * 0.26,
              a = 40 + xe(t * 5 + e + i) * 14;
            (this.cube(
              e + o,
              t + (i % 2 ? 0.12 : -0.1),
              0.07,
              0.07,
              a,
              "#7fae45",
              "#56802e",
              "#699a3a",
            ),
              this.cube(
                e + o + 0.06,
                t + (i % 2 ? 0.12 : -0.1),
                0.11,
                0.08,
                10,
                "#f2c94c",
                "#c99a22",
                "#e0b33a",
                a - 18,
              ),
              this.cube(
                e + o - 0.08,
                t + (i % 2 ? 0.12 : -0.1),
                0.2,
                0.05,
                4,
                "#8cbf52",
                "#5e8b35",
                "#74a443",
                a - 8,
              ));
          }
          return;
        }
        if (r === 3) {
          (this.cube(e, t, 0.56, 0.56, 52, "#c9d2d6", "#8c989e", "#a9b4b9"),
            this.cube(e, t, 0.6, 0.6, 3, "#7d8a90", "#5e6a70", "#6d7a80", 18),
            this.cube(e, t, 0.6, 0.6, 3, "#7d8a90", "#5e6a70", "#6d7a80", 36),
            this.cube(e, t, 0.44, 0.44, 8, "#d8443a", "#9e2a22", "#bb352c", 52),
            this.cube(
              e,
              t,
              0.24,
              0.24,
              6,
              "#d8443a",
              "#9e2a22",
              "#bb352c",
              60,
            ));
          return;
        }
        (this.cube(e, t, 0.2, 0.2, 30, "#92725a", "#846147", "#70583e"),
          this.cube(e, t, 0.84, 0.8, 30, "#6fa64e", "#4f7e3c", "#5e9046", 24));
        for (const [i, o] of [
          [0.3, -0.2],
          [-0.15, 0.3],
          [0.32, 0.25],
          [0, -0.36],
        ])
          this.cube(
            e + i,
            t + o,
            0.1,
            0.1,
            8,
            "#e2483a",
            "#a82e24",
            "#c53a2e",
            40 + i * 14,
          );
      } else if (s === "sakura")
        if (dt(t + e, 3) === 0) {
          for (let r of [-0.42, 0.42])
            this.cube(
              e + r,
              t,
              0.12,
              0.15,
              48,
              "#b56779",
              "#8c465d",
              "#a4556b",
            );
          (this.cube(e, t, 1.25, 0.24, 8, "#69495d", "#513c50", "#80566f", 46),
            this.cube(
              e,
              t,
              0.22,
              0.23,
              13,
              "#ffe2af",
              "#dba77d",
              "#eec291",
              25,
            ));
        } else
          (this.cube(e, t, 0.18, 0.18, 40, "#987187", "#765569", "#896077"),
            this.cube(e, t, 1, 0.8, 24, "#f3bdd3", "#c98fae", "#e4a5c3", 30),
            this.cube(
              e + 0.1,
              t,
              0.65,
              0.6,
              16,
              "#ffe0ec",
              "#dfa5c2",
              "#efc0d5",
              54,
            ));
      else if (s === "tree" || s === "autumn") {
        this.cube(e, t, 0.2, 0.2, 34, "#92725a", "#846147", "#70583e");
        let r = s === "autumn" ? "#d79c4d" : "#719d57";
        (this.cube(
          e,
          t,
          0.82,
          0.78,
          34,
          r,
          s === "autumn" ? "#ae793e" : "#527e45",
          s === "autumn" ? "#be8743" : "#608d4b",
          25,
        ),
          this.cube(
            e,
            t,
            0.55,
            0.52,
            20,
            s === "autumn" ? "#e5af5f" : "#85b163",
            r,
            r,
            59,
          ));
      } else if (s === "bamboo" || s === "reed")
        for (let r = 0; r < 3; r++)
          (this.cube(
            e + (r - 1) * 0.21,
            t,
            0.11,
            0.12,
            45 + r * 8,
            "#a3be70",
            "#618454",
            "#7c9d57",
          ),
            this.cube(
              e + (r - 1) * 0.21 + 0.14,
              t,
              0.3,
              0.12,
              6,
              "#8ba85e",
              "#688750",
              "#78984f",
              26 + r * 9,
            ));
      else
        s === "tower"
          ? (this.cube(e, t, 0.6, 0.6, 50, "#8b95a5", "#626c81", "#737c91"),
            this.cube(e, t, 0.64, 0.65, 6, "#c1deaa", "#9bb68a", "#a9c995", 40))
          : (this.cube(
              e,
              t,
              0.6,
              0.55,
              25,
              s === "ice" ? "#e8f5f3" : "#d1bbeb",
              s === "ice" ? "#a5cbd4" : "#9981b8",
              s === "ice" ? "#c8e3e7" : "#b19bcf",
            ),
            this.cube(
              e,
              t,
              0.3,
              0.3,
              23,
              s === "ice" ? "#effaf5" : "#eedcfa",
              s === "ice" ? "#a5cbd4" : "#9981b8",
              s === "ice" ? "#c8e3e7" : "#b19bcf",
              25,
            ));
    }
    obstacle(e, t, s, r, i) {
      let o = this.world;
      if (o.id === "dragon" && this.tokyoObstacle(e, t, s, r, i)) return;
      if (r && this.croc(t, i)) {
        let c = this.safeCroc(t, i);
        (this.cube(e, t, s, 0.66, 10, "#7a9959", "#506d43", "#65854c"),
          this.cube(
            e + s / 2 - 0.2,
            t,
            0.7,
            0.7,
            13,
            "#9aad71",
            "#506d43",
            "#65854c",
          ));
        for (let l = 0; l < 5; l++)
          this.cube(
            e - s / 2 + 0.3 + l * 0.55,
            t,
            0.14,
            0.15,
            6,
            "#bed092",
            "#65854c",
            "#65854c",
            10,
          );
        if (c)
          this.cube(e, t, 0.85, 0.65, 4, "#f4d583", "#c69848", "#dfb663", 12);
        else
          for (let l = 0; l < 3; l++)
            this.cube(
              e + s / 2 - 0.4 + l * 0.2,
              t - 0.3,
              0.1,
              0.12,
              5,
              "#fff4dc",
              "#ded4bc",
              "#ded4bc",
              5,
            );
        return;
      }
      if (r) {
        let c = {
          nova: ["#f5d4e4", "#ab809e", "#ce9fbd"],
          chicken: ["#bc956b", "#8b6a4e", "#a27c54"],
          frog: ["#a7c47b", "#6a945e", "#85ac69"],
          fox: ["#9c7957", "#785a42", "#8b6b4d"],
          penguin: ["#e3f3ee", "#a3ced8", "#c3e2e5"],
          robot: ["#b5d9d1", "#698b90", "#8ab8b2"],
          panda: ["#bec482", "#849a61", "#9eae6a"],
          dragon: ["#d3bbe9", "#9174b7", "#ac90cf"],
        }[o.id];
        if (o.id === "frog") {
          this.cube(e, t, s, 0.8, 2, "#3f6a3a", "#2e5230", "#365e34", 1);
          const l = Math.max(2, Math.round(s / 1.3)),
            d = this.ctx;
          for (let f = 0; f < l; f++) {
            const h = e - s / 2 + (f + 0.5) * (s / l),
              u = this.project(h, t + (f % 2 ? 0.08 : -0.08), 4),
              g = f * 1.3 + t;
            ((d.fillStyle = "#3f7d39"),
              d.beginPath(),
              d.ellipse(u.x, u.y + 1.5, 25, 12, 0, g % w, (g % w) + w - 0.45),
              d.lineTo(u.x, u.y + 1.5),
              d.closePath(),
              d.fill(),
              (d.fillStyle = f % 2 ? "#6fb257" : "#78bd5e"),
              d.beginPath(),
              d.ellipse(u.x, u.y, 23, 10.5, 0, g % w, (g % w) + w - 0.45),
              d.lineTo(u.x, u.y),
              d.closePath(),
              d.fill(),
              (d.strokeStyle = "rgba(47,90,40,0.7)"),
              (d.lineWidth = 1));
            for (let x = 0; x < 5; x++) {
              const y = g + 0.5 + x * 1.1;
              (d.beginPath(),
                d.moveTo(u.x, u.y),
                d.lineTo(u.x + Math.cos(y) * 19, u.y + Math.sin(y) * 8),
                d.stroke());
            }
            f === Math.floor(l / 2) &&
              xe(t * 3.3) > 0.4 &&
              (this.sakuraFlower(u.x + 8, u.y - 5, 7, g, "#ffc4dd"),
              (d.fillStyle = "#ffe38a"),
              d.beginPath(),
              d.arc(u.x + 8, u.y - 5, 1.5, 0, w),
              d.fill());
          }
          return;
        }
        if (
          (this.cube(
            e,
            t,
            s,
            0.72,
            o.id === "dragon" ? 16 : 9,
            c[0],
            c[1],
            c[2],
          ),
          o.id === "panda")
        )
          for (let l = 0; l < 5; l++)
            this.cube(
              e - s / 2 + 0.4 + l * 0.7,
              t,
              0.12,
              0.75,
              2,
              "#d1d79a",
              "#9eae6a",
              "#9eae6a",
              9,
            );
        (o.id === "fox" &&
          this.cube(e + 0.8, t, 0.2, 0.4, 9, c[0], c[1], c[2], 9),
          o.id === "chicken" &&
            i % 3 == 0 &&
            (this.cube(
              e + 0.6,
              t,
              0.26,
              0.22,
              8,
              "#fff3a8",
              "#e0c84a",
              "#f0d860",
              9,
            ),
            this.cube(
              e + 0.72,
              t,
              0.15,
              0.15,
              8,
              "#fff3a8",
              "#e0c84a",
              "#f0d860",
              17,
            ),
            this.cube(
              e + 0.84,
              t,
              0.08,
              0.08,
              3,
              "#f08a2c",
              "#c96a1a",
              "#e07a22",
              20,
            )),
          (o.id === "robot" || o.id === "dragon") &&
            this.cube(
              e,
              t,
              s - 0.25,
              0.45,
              3,
              o.accent,
              o.accent,
              o.accent,
              9,
            ));
        return;
      }
      if (o.id === "nova") {
        (this.cube(e, t, s, 0.78, 24, "#efd0e1", "#b47e9e", "#d09cb9", 7),
          this.cube(
            e,
            t,
            s + 0.1,
            0.86,
            5,
            "#765971",
            "#684b66",
            "#896580",
            31,
          ));
        for (let c of [-0.45, 0.05, 0.55])
          this.cube(
            e + c,
            t - 0.4,
            0.28,
            0.05,
            10,
            "#bce0df",
            "#8bb9c7",
            "#acd0d6",
            17,
          );
        this.cube(e, t, 0.04, 0.04, 14, "#79617c", "#79617c", "#79617c", 36);
        return;
      }
      if (o.hazard === "meteor" && this.bestRow >= 50) {
        (this.cube(e, t, 1.05, 0.9, 26, "#bf9c8d", "#846f79", "#a2868b"),
          this.cube(
            e - 0.6,
            t,
            0.8,
            0.35,
            9,
            "#e5bb72",
            "#bd9563",
            "#d7aa68",
            13,
          ));
        return;
      }
      if (o.hazard === "croc" || o.hazard === "boar") {
        let c = o.hazard === "croc" ? "#6e8c4d" : "#795f4a";
        if (
          (this.cube(
            e,
            t,
            s,
            0.64,
            17,
            c,
            c,
            o.hazard === "croc" ? "#9bad69" : "#8e735b",
          ),
          this.cube(e + 0.65, t, 0.5, 0.5, 12, c, c, "#bdac83", 4),
          o.hazard === "croc")
        )
          for (let l = 0; l < 4; l++)
            this.cube(
              e - 0.5 + l * 0.35,
              t,
              0.15,
              0.15,
              6,
              "#adb77c",
              c,
              c,
              17,
            );
        else
          (this.cube(e + 0.4, t, 0.15, 0.15, 10, c, c, c, 24),
            this.cube(
              e + 0.8,
              t - 0.25,
              0.15,
              0.1,
              8,
              "#ede3cb",
              "#d6cbb4",
              "#d6cbb4",
              7,
            ));
        return;
      }
      if (o.id === "chicken") {
        this.tractor(e, t, s, i);
        return;
      }
      let a =
        o.id === "robot"
          ? "#b8c9ab"
          : o.id === "penguin"
            ? "#e6ba66"
            : o.id === "panda"
              ? "#b0ae72"
              : ["#ecb965", "#e3ded0", "#d17c64", "#8ba9a0"][i % 4];
      (this.cube(
        e - 0.48,
        t - 0.33,
        0.28,
        0.15,
        12,
        "#46524f",
        "#394743",
        "#394743",
      ),
        this.cube(
          e + 0.48,
          t - 0.33,
          0.28,
          0.15,
          12,
          "#46524f",
          "#394743",
          "#394743",
        ),
        this.cube(e, t, s, 0.8, 18, a, a, a, 6),
        o.id === "robot"
          ? (this.cube(e, t, 0.8, 0.6, 14, "#c7d9b5", "#75858d", "#91a39d", 24),
            this.cube(
              e + 0.8,
              t,
              0.18,
              0.64,
              4,
              o.accent,
              o.accent,
              o.accent,
              20,
            ),
            this.cube(e, t, 0.05, 0.05, 15, o.accent, o.accent, o.accent, 38))
          : o.id !== "panda" &&
            this.cube(e - 0.1, t, 0.75, 0.68, 17, a, "#658080", "#719391", 24),
        o.id === "penguin" &&
          this.cube(
            e + 0.95,
            t,
            0.15,
            1.05,
            22,
            "#b5c4c8",
            "#7f949b",
            "#9cabb0",
          ),
        o.id === "panda" &&
          this.cube(e, t, 1.2, 0.55, 13, "#b5bd83", "#9aa772", "#aab57a", 30));
    }
    spaceship(e, t, s = 0) {
      let r = this.ctx,
        i = this.project(
          e,
          t,
          s + (this.reducedMotion ? 12 : 12 + Math.sin(this.time * 5) * 3),
        );
      (r.save(),
        r.translate(i.x, i.y),
        r.rotate(this.reducedMotion ? 0 : Math.sin(this.time * 3) * 0.055));
      let o = this.reducedMotion ? 23 : 22 + Math.sin(this.time * 30) * 8;
      (this.poly(
        [
          [-10, 12],
          [0, 26 + o],
          [10, 12],
        ],
        "#e9a2be",
      ),
        this.poly(
          [
            [-5, 12],
            [0, 23 + o * 0.65],
            [5, 12],
          ],
          "#fff0cf",
        ),
        this.poly(
          [
            [-34, 18],
            [-14, -7],
            [0, -43],
            [14, -7],
            [34, 18],
            [12, 12],
            [0, 22],
            [-12, 12],
          ],
          "#e9e1ed",
        ),
        this.poly(
          [
            [-34, 18],
            [-14, -7],
            [-9, 12],
          ],
          "#b86289",
        ),
        this.poly(
          [
            [34, 18],
            [14, -7],
            [9, 12],
          ],
          "#b86289",
        ),
        this.poly(
          [
            [0, -30],
            [9, -9],
            [0, 3],
            [-9, -9],
          ],
          "#8bcbda",
        ),
        (r.fillStyle = "#fff4dd"),
        r.fillRect(-2, -22, 3, 9),
        r.restore());
    }
    drawPulse() {
      if (this.pulse <= 0) return;
      let e = this.ctx,
        t = this.project(this.x, this.row, 20);
      ((e.strokeStyle = "#f6b9d5"),
        (e.lineWidth = 5),
        (e.globalAlpha = this.pulse / 1.2),
        e.beginPath(),
        e.ellipse(
          t.x,
          t.y,
          40 + (1.2 - this.pulse) * 240,
          25 + (1.2 - this.pulse) * 140,
          0,
          0,
          Math.PI * 2,
        ),
        e.stroke(),
        (e.globalAlpha = 1));
    }
    drawLasers() {
      if (!this.lasers.length && !this.sparks.length) return;
      let e = this.ctx;
      (e.save(), (e.globalCompositeOperation = "lighter"));
      let t = this.space ? 22 : 40;
      for (let s of this.lasers) {
        let r = s.age / 0.35,
          i = 1 - r,
          o = Math.min(1, s.age / 0.06),
          a = s.from + (s.to - s.from) * o,
          c = this.space ? [-0.45, 0, 0.45] : [0];
        for (let l of c) {
          let d = this.project(s.x + l, s.from + 0.3, t),
            f = this.project(s.x + l, a, t),
            h = l === 0;
          for (let [g, x] of [
            [(h ? 22 : 12) * i, "#ff5fa855"],
            [(h ? 11 : 6) * i, "#ff9ccc99"],
            [(h ? 5 : 3) * i, "#a8f4ff"],
            [(h ? 2 : 1) * i + 0.5, "#ffffff"],
          ])
            ((e.strokeStyle = x),
              (e.lineWidth = g),
              (e.lineCap = "round"),
              e.beginPath(),
              e.moveTo(d.x, d.y),
              e.lineTo(f.x, f.y),
              e.stroke());
          let u = e.createRadialGradient(d.x, d.y, 0, d.x, d.y, 26 * i);
          (u.addColorStop(0, "#ffffff"),
            u.addColorStop(0.4, "#ff9ccc"),
            u.addColorStop(1, "#ff9ccc00"),
            (e.fillStyle = u),
            e.beginPath(),
            e.arc(d.x, d.y, 26 * i + 1, 0, Math.PI * 2),
            e.fill());
        }
        for (let l = 0; l < 3; l++) {
          let d = (r * 2 + l / 3) % 1,
            f = this.project(s.x, s.from + (a - s.from) * d, t);
          ((e.strokeStyle = `rgba(168,244,255,${0.8 * i})`),
            (e.lineWidth = 2),
            e.beginPath(),
            e.ellipse(f.x, f.y, 9 * i + 2, 5 * i + 1, -0.4, 0, Math.PI * 2),
            e.stroke());
        }
        if (s.hit) {
          let l = this.project(s.x, s.to, t),
            d = 20 + r * 70,
            f = e.createRadialGradient(l.x, l.y, 0, l.x, l.y, d);
          (f.addColorStop(0, `rgba(255,255,255,${i})`),
            f.addColorStop(0.35, `rgba(255,156,204,${0.8 * i})`),
            f.addColorStop(1, "rgba(255,156,204,0)"),
            (e.fillStyle = f),
            e.beginPath(),
            e.arc(l.x, l.y, d, 0, Math.PI * 2),
            e.fill(),
            (e.strokeStyle = `rgba(255,227,138,${i})`),
            (e.lineWidth = 3 * i + 0.5),
            e.beginPath(),
            e.ellipse(l.x, l.y, d * 0.9, d * 0.5, 0, 0, Math.PI * 2),
            e.stroke(),
            (e.strokeStyle = `rgba(255,255,255,${i})`),
            (e.lineWidth = 2));
          for (let h = 0; h < 4; h++) {
            let u = (h * Math.PI) / 4 + r;
            (e.beginPath(),
              e.moveTo(
                l.x - Math.cos(u) * d * 0.7,
                l.y - Math.sin(u) * d * 0.7,
              ),
              e.lineTo(
                l.x + Math.cos(u) * d * 0.7,
                l.y + Math.sin(u) * d * 0.7,
              ),
              e.stroke());
          }
        }
      }
      for (let s of this.sparks) {
        let r = this.project(s.x, s.r, Math.max(0, s.z)),
          i = 1 - s.age / s.life;
        ((e.globalAlpha = i), (e.fillStyle = s.color));
        let o = 2 + i * 4;
        e.fillRect(r.x - o / 2, r.y - o / 2, o, o);
      }
      e.restore();
    }
    drawLaunchShield() {
      if (this.launchShield <= 0 || this.death) return;
      let e = this.ctx,
        t = this.project(this.x, this.row, 22),
        s = this.time,
        r = Math.min(1, this.launchShield / 0.4),
        i = this.launchShield < 0.6 && Math.floor(s * 16) % 2 ? 0.4 : 1;
      (e.save(), (e.globalAlpha = r * i));
      let o = e.createRadialGradient(t.x, t.y, 20, t.x, t.y, 64);
      (o.addColorStop(0, "rgba(168,244,255,0)"),
        o.addColorStop(0.75, "rgba(168,244,255,0.18)"),
        o.addColorStop(1, "rgba(255,156,204,0.55)"),
        (e.fillStyle = o),
        e.beginPath(),
        e.ellipse(t.x, t.y, 60, 66, 0, 0, Math.PI * 2),
        e.fill(),
        (e.strokeStyle = "#a8f4ff"),
        (e.lineWidth = 3),
        e.beginPath(),
        e.ellipse(t.x, t.y, 60, 66, 0, 0, Math.PI * 2),
        e.stroke(),
        (e.strokeStyle = "#ffd1e6"),
        (e.lineWidth = 2));
      let a = this.reducedMotion ? 0 : s * 1.6;
      for (let c = 0; c < 6; c++) {
        let l = a + (c * Math.PI) / 3;
        (e.beginPath(), e.arc(t.x, t.y, 52, l, l + 0.6), e.stroke());
      }
      e.restore();
    }
    drawSpace() {
      let e = this.ctx;
      ((e.fillStyle = "#171d36"), e.fillRect(-1e3, -1e3, 3e3, 2500));
      let t = e.createRadialGradient(700, 100, 10, 700, 100, 500);
      (t.addColorStop(0, "#655276"),
        t.addColorStop(1, "#171d36"),
        (e.fillStyle = t),
        e.fillRect(-200, -200, 1400, 1e3));
      for (let s = 0; s < 130; s++) {
        let r =
          dt(
            xe(s + 1e3) * 900 +
              (this.reducedMotion ? 0 : this.time * (12 + xe(s) * 20)),
            900,
          ) - 150;
        ((e.fillStyle = s % 3 ? "#d5dbea" : "#f6bad5"),
          e.fillRect(
            xe(s + 500) * 1400 - 200,
            r,
            s % 4 ? 2 : 3,
            s % 4 ? 2 : 5,
          ));
      }
      ((e.fillStyle = "#baa6c5"),
        e.beginPath(),
        e.arc(800, 85, 57, 0, Math.PI * 2),
        e.fill(),
        (e.strokeStyle = "#d0abc6"),
        (e.lineWidth = 7),
        e.beginPath(),
        e.ellipse(800, 85, 90, 18, -0.35, 0, Math.PI * 2),
        e.stroke());
      for (let s of [-0.5, 10.5]) {
        let r = this.project(s, this.camera - 8),
          i = this.project(s, this.camera + 20);
        ((e.strokeStyle = "#b6b9dd45"),
          (e.lineWidth = 2),
          e.beginPath(),
          e.moveTo(r.x, r.y),
          e.lineTo(i.x, i.y),
          e.stroke());
      }
      for (
        let s = Math.floor(this.camera) + 21;
        s >= Math.floor(this.camera) - 7;
        s--
      )
        if (!(s < 51))
          for (let r of this.hazards(s)) {
            if (r.x < -1 || r.x > 12) continue;
            let i = this.project(r.x, s);
            (e.save(),
              e.translate(i.x, i.y),
              e.rotate(
                this.reducedMotion
                  ? 0
                  : this.time * (r.index % 2 ? 0.7 : -0.5) + s,
              ),
              (s + r.index) % 2 == 0
                ? (this.poly(
                    [
                      [-24, -4],
                      [-13, -22],
                      [12, -19],
                      [24, 1],
                      [13, 20],
                      [-15, 15],
                    ],
                    "#ac8e9f",
                  ),
                  this.poly(
                    [
                      [-13, -22],
                      [12, -19],
                      [2, 0],
                      [-24, -4],
                    ],
                    "#d4b5c0",
                  ),
                  (e.fillStyle = "#796b87"),
                  e.fillRect(4, 4, 7, 5))
                : ((e.fillStyle = "#9ba8bd"),
                  e.fillRect(-9, -13, 18, 26),
                  (e.fillStyle = "#6488a7"),
                  e.fillRect(-32, -10, 20, 20),
                  e.fillRect(12, -10, 20, 20),
                  (e.strokeStyle = "#c1d5df"),
                  (e.lineWidth = 2),
                  e.beginPath(),
                  e.moveTo(-32, 0),
                  e.lineTo(32, 0),
                  e.stroke()),
              e.restore());
          }
      if (
        (this.death ||
          this.spaceship(this.x, this.row, this.flight > 0 ? 30 : 0),
        this.flight > 0 || this.shield > 0)
      ) {
        let s = this.project(this.x, this.row, 20);
        ((e.strokeStyle = this.flight > 0 ? "#a4e1eb" : "#f5b7d4"),
          (e.lineWidth = 3),
          e.beginPath(),
          e.ellipse(s.x, s.y, 46, 57, 0, 0, Math.PI * 2),
          e.stroke());
      }
      (this.drawLaunchShield(), this.drawLasers(), this.drawPulse());
    }
    draw() {
      let e = this.ctx,
        t = this.canvas.getBoundingClientRect(),
        s = Math.min(window.devicePixelRatio || 1, this.world.id === "abby" ? 1.5 : 2);
      ((this.canvas.width !== Math.round(t.width * s) ||
        this.canvas.height !== Math.round(t.height * s)) &&
        ((this.canvas.width = Math.round(t.width * s)),
        (this.canvas.height = Math.round(t.height * s))),
        e.setTransform(s, 0, 0, s, 0, 0),
        e.clearRect(0, 0, t.width, t.height));
      let r = Math.max(t.width / 1e3, t.height / 610);
      if (
        (e.translate((t.width - 1e3 * r) / 2, (t.height - 610 * r) / 2),
        e.scale(r, r),
        this.shake > 0 &&
          !this.reducedMotion &&
          e.translate(
            Math.sin(this.time * 90) * this.shake * 14,
            Math.cos(this.time * 77) * this.shake * 10,
          ),
        this.space)
      ) {
        (e.translate(500, 330),
          e.scale(this.spaceZoom, this.spaceZoom),
          e.translate(-500, -330),
          this.drawSpace());
        return;
      }
      this.world.id === "dragon"
        ? this.drawTokyoSky()
        : this.world.id === "frog"
          ? this.drawSwampSky()
          : ((e.fillStyle = this.world.color),
            e.fillRect(-1e3, -1e3, 3e3, 2500));
      let i = Math.floor(this.camera) - 9,
        o = Math.floor(this.camera) + 23;
      for (let a = o; a >= i; a--) {
        let c = this.kind(a),
          l = this.world,
          d =
            c === "rail"
              ? "#3d384c"
              : c === "road"
                ? l.road
                : c === "water"
                  ? l.water
                  : l.ground;
        if (
          (this.cube(
            5,
            a,
            22,
            1,
            10,
            d,
            c === "grass"
              ? l.id === "dragon"
                ? "#2c2748"
                : l.id === "frog"
                  ? "#3f5634"
                  : l.id === "chicken"
                    ? "#7e9f4c"
                    : "#829b64"
              : c === "road" && l.id === "chicken"
                ? "#7d5c38"
                : d,
            d,
          ),
          l.id === "bram" && this.drawSchoolRow(a, c),
          l.id === "abby" && this.drawFactoryRow(a, c),
          l.id === "lewis" && this.drawCreatorsRow(a, c),
          l.id === "glitch" && this.drawGlitchRow(a, c),
          l.id === "missha" && this.drawMisshaRow(a, c),
          c === "grass" && l.id !== "bram" && l.id !== "abby" && l.id !== "lewis" && l.id !== "glitch" && l.id !== "missha")
        ) {
          e.globalAlpha = 0.18;
          for (let f = -5; f < 16; f++)
            if (xe(a * 4 + f) > 0.58) {
              let h = this.project(f, a);
              ((e.fillStyle = l.dark), e.fillRect(h.x, h.y, 5, 2));
            }
          e.globalAlpha = 1;
        }
        if (
          (l.id === "frog" && this.drawSwampRow(a, c),
          l.id === "chicken" && this.drawFarmRow(a, c),
          c === "road" && l.id !== "frog" && l.id !== "chicken" && l.id !== "bram" && l.id !== "abby" && l.id !== "lewis" && l.id !== "glitch" && l.id !== "missha")
        )
          for (let f = -5; f < 17; f += 2) {
            let h = this.project(f, a);
            this.poly(
              [
                [h.x - 8, h.y],
                [h.x + 8, h.y + 6],
                [h.x + 12, h.y + 3],
                [h.x - 4, h.y - 3],
              ],
              "#e8e7d252",
            );
          }
        if (c === "water") {
          e.globalAlpha = l.id === "frog" ? 0.12 : 0.24;
          for (let f = -4; f < 17; f += 2) {
            let h = this.project(f + Math.sin(this.time + a) * 0.2, a);
            ((e.fillStyle = "#f1f5dd"), e.fillRect(h.x, h.y, 16, 2));
          }
          e.globalAlpha = 1;
        }
        (l.id === "dragon" && this.drawTokyoRow(a, c, 0),
          c !== "grass" &&
            this.hazards(a)
              .filter((f) => f.x > -5 - f.len / 2 && f.x < 17 + f.len / 2)
              .forEach((f) =>
                this.obstacle(f.x, a, f.len, c === "water", f.index),
              ));
        for (let f = -4; f < 16; f++) this.tree(a, f) && this.decoration(f, a);
        if ((l.id === "dragon" && this.drawTokyoRow(a, c, 1), this.special(a)))
          for (let f of this.trapPositions(a)) {
            let h = this.project(f, a),
              u = this.specialActive(a);
            if (
              ((e.strokeStyle = u ? "#e69050" : "#f5df9f"),
              (e.lineWidth = 3),
              e.beginPath(),
              e.ellipse(h.x, h.y, 28, 12, 0, 0, Math.PI * 2),
              e.stroke(),
              u)
            )
              if (l.id === "dragon")
                this.cube(
                  f,
                  a,
                  0.8,
                  0.7,
                  42,
                  "#e6ce99",
                  "#a68cbf",
                  "#c7addd",
                  5,
                );
              else {
                let [g, x] = {
                  chicken: ["#e5c47e", "#b48c50"],
                  fox: ["#b37958", "#744a40"],
                  frog: ["#b4c482", "#627849"],
                  penguin: ["#e4f3ed", "#8fb9ca"],
                  robot: ["#c9e59c", "#657a86"],
                  panda: ["#c4cc85", "#6b8a51"],
                }[l.id];
                this.cube(f, a, 0.95, 0.8, 7, x, x, x);
                for (let y = 0; y < 3; y++)
                  this.cube(
                    f + (y - 1) * 0.23,
                    a,
                    0.18,
                    0.35,
                    22 + y * 7,
                    g,
                    x,
                    g,
                    7,
                  );
              }
          }
        if (
          ((l.id === "frog" || l.id === "chicken") &&
            (this.giftAvailable &&
              this.giftRoll &&
              a === this.giftRow &&
              this.drawGift(),
            this.lily && a === this.lily.r && this.drawLily()),
          a === (this.leap ? Math.floor(this.leapPos().r) : this.row))
        ) {
          let f =
            Math.sin((this.hop / 0.18) * Math.PI) * 15 +
            (this.eagle ? Math.max(0, this.death - 0.5) * 250 : 0) +
            (this.leap
              ? this.leapPos().z
              : this.flight > 0
                ? 48
                : this.world.id === "dragon" && !this.reducedMotion
                  ? 5 + Math.sin(this.time * 3) * 4
                  : 0);
          if (
            !this.leap &&
            (this.flight > 0 || this.shield > 0 || this.burst > 0)
          ) {
            let h = this.project(this.x, this.row, f + 22);
            ((e.strokeStyle = this.flight > 0 ? "#f1d68b" : "#b9dfcf"),
              (e.lineWidth = 3),
              e.beginPath(),
              e.ellipse(
                h.x,
                h.y,
                37 + this.burst * 18,
                45 + this.burst * 18,
                0,
                0,
                Math.PI * 2,
              ),
              e.stroke());
            for (let u = 0; u < 8; u++) {
              let g =
                (u * Math.PI) / 4 + (this.reducedMotion ? 0 : this.time * 2);
              ((e.fillStyle = u % 2 ? "#f1d68b" : "#d8eddf"),
                e.fillRect(
                  h.x + Math.cos(g) * 44,
                  h.y + Math.sin(g) * 40,
                  4,
                  4,
                ));
            }
          }
          !this.death || this.eagle
            ? this.character(this.x, this.leap ? this.leapPos().r : this.row, f)
            : ((e.globalAlpha = 0.55),
              this.character(this.x, this.row),
              (e.globalAlpha = 1));
        }
      }
      if (
        (this.world.id === "frog" && this.drawSwampFog(),
        this.world.id === "nova" && (this.drawLasers(), this.drawPulse()),
        this.drawOverlay(),
        this.eagle)
      ) {
        let a = this.project(
            this.x,
            this.row,
            Math.max(0, this.death - 0.5) * 250 + 62,
          ),
          c = Math.max(0, 0.5 - this.death) * 1100;
        (this.poly(
          [
            [a.x - 100 - c, a.y - 35],
            [a.x - 30 - c, a.y - 15],
            [a.x - c, a.y - 28],
            [a.x + 30 - c, a.y - 15],
            [a.x + 100 - c, a.y - 35],
            [a.x + 48 - c, a.y + 6],
            [a.x - 48 - c, a.y + 6],
          ],
          "#634c3c",
        ),
          (e.fillStyle = "#f4e9cc"),
          e.fillRect(a.x - 9 - c, a.y - 18, 18, 21),
          (e.fillStyle = "#dba74a"),
          e.fillRect(a.x - 4 - c, a.y + 3, 12, 7));
      }
    }
  },
  ke = [
    {
      id: "chicken",
      name: "Chicken",
      world: "Sunny Farm",
      subtitle: "A little chicken. A big farm adventure.",
      at: 0,
      color: "#f1e8c4",
      dark: "#5a4a2a",
      ground: "#a6cf68",
      road: "#a88257",
      water: "#5fb3c8",
      obstacle: "Tractors, hay wagons & logs",
      hazard: "auto",
      decoration: "farm",
      body: "#fff9df",
      face: "#fffef0",
      accent: "#e35c3e",
    },
    {
      id: "frog",
      name: "Frog",
      world: "Misty Swamp",
      subtitle: "Hop through a misty swamp full of fireflies and secrets.",
      at: 0,
      color: "#cfdcc0",
      dark: "#2f4a35",
      ground: "#5d7a45",
      road: "#5b4a35",
      water: "#3d5a47",
      obstacle: "Crocodiles & lily pads",
      hazard: "croc",
      decoration: "swamp",
      body: "#7bac44",
      face: "#9bcf5c",
      accent: "#e6cc66",
    },
    {
      id: "fox",
      name: "Fox",
      world: "Autumn Forest",
      subtitle: "Sneak through a forest full of surprises.",
      at: 90,
      color: "#f3dfc3",
      dark: "#86543a",
      ground: "#c59d66",
      road: "#7c6353",
      water: "#789c9e",
      obstacle: "Wild boars & floating branches",
      hazard: "boar",
      decoration: "autumn",
      body: "#d5793d",
      face: "#f6e4c3",
      accent: "#774d36",
    },
    {
      id: "penguin",
      name: "Penguin",
      world: "Ice Valley",
      subtitle: "Keep your cool on the ice.",
      at: 130,
      color: "#dcebf1",
      dark: "#436974",
      ground: "#b9dce0",
      road: "#7c9ba9",
      water: "#548ea5",
      obstacle: "Snowplows & ice floes",
      hazard: "plow",
      decoration: "ice",
      body: "#34434b",
      face: "#f3f4e6",
      accent: "#eab556",
    },
    {
      id: "robot",
      name: "Robot",
      world: "Neon City",
      subtitle: "Dodge the traffic of the future.",
      at: 150,
      color: "#dce2f0",
      dark: "#505879",
      ground: "#999eb5",
      road: "#424653",
      water: "#6b86a4",
      obstacle: "Laser rovers & energy platforms",
      hazard: "rover",
      decoration: "tower",
      body: "#94b6b8",
      face: "#3f5b64",
      accent: "#c5ed96",
    },
    {
      id: "panda",
      name: "Panda",
      world: "Bamboo Garden",
      subtitle: "Find your way through the green maze.",
      at: 110,
      color: "#e0e6ce",
      dark: "#536441",
      ground: "#a5bc79",
      road: "#727a50",
      water: "#83aa8f",
      obstacle: "Bamboo carts & bamboo rafts",
      hazard: "cart",
      decoration: "bamboo",
      body: "#f1eee0",
      face: "#f8f3e5",
      accent: "#3c4842",
    },
    {
      id: "dragon",
      name: "Cosmic Dragon",
      world: "Neo Tokyo",
      subtitle: "An anime legend soaring over neon Tokyo.",
      at: 200,
      color: "#e4dded",
      dark: "#2c2452",
      ground: "#4a4368",
      road: "#2a2740",
      water: "#24406b",
      obstacle: "Neon taxis, express trains & meteors",
      hazard: "meteor",
      decoration: "tokyo",
      body: "#4c3fc4",
      face: "#7a6cf0",
      accent: "#ffcf5a",
    },
    {
      id: "nova",
      name: "Nova",
      world: "Sakura Skyport",
      subtitle: "A starlit heroine. From sakura skies to deep space.",
      limited: !0,
      at: 0,
      color: "#f3dfe5",
      dark: "#65465e",
      ground: "#cfa9ba",
      road: "#695c79",
      water: "#8ebbc9",
      obstacle: "Sky trams & spirit rafts",
      hazard: "tram",
      decoration: "sakura",
      body: "#f5eff7",
      face: "#f5d7c7",
      accent: "#b86289",
    },
    {
      id: "bram", name: "Bram", world: "Brams School",
      subtitle: "Ren door de gangen van je school. Druk op de pauzebel of sjees weg op je skateboard. Gevaarlijke events en afleidingen vanaf 50 m!",
      at: 0, color: "#e8dfc8", dark: "#294b52", ground: "#c9c6ad", road: "#8da6a3", water: "#8da6a3",
      obstacle: "Rollende bureaus & schoolkarren", hazard: "school", decoration: "school",
      body: "#365f68", face: "#e9bc91", accent: "#c89648"
    },
    {
      id: "abby", name: "Abby", world: "Speelgoedfabriek",
      subtitle: "Sluip door een verlaten speelgoedfabriek met je grijphand, piepspeeltje en flitslamp. Vanaf 50 m jaagt Huggy Wuggy op je en speel je Mommy's minigames. Vanaf 200 m wacht het Speelstation, vanaf 300 m de Speelopvang met afgesloten poorten en vanaf 400 m jaagt CatNap op je!",
      at: 0, color: "#e7dcf2", dark: "#3a2556", ground: "#646c80", road: "#2c2c35", water: "#2c2c35",
      obstacle: "Speelgoedkarren & cadeaudozen", hazard: "factory", decoration: "factory",
      body: "#7a4bc2", face: "#f0c6a4", accent: "#e2406b"
    },
    {
      id: "lewis", name: "Lewis", world: "Creators World",
      subtitle: "Bouw je pad door Creators World. Open een garganta (Q) of gum obstakels weg met de Creator-gum (E). Events vanaf 50 m, en vanaf 100 m kan er een garganta verschijnen die je naar de map van een willekeurig character brengt!",
      at: 0, color: "#e3e6fb", dark: "#2a2550", ground: "#cfd5f2", road: "#3b3f63", water: "#46b4dc",
      obstacle: "Rollende bouwblokken & cursor-drones", hazard: "creator", decoration: "creator",
      body: "#2b2d42", face: "#e9bc91", accent: "#3ef0a1"
    },
    {
      id: "glitch", name: "Glitch", world: "Afgesloten Server",
      subtitle: "Een gesloten map: een verzegelde server met firewall-muren aan alle kanten. Word ontastbaar met de Fase-glitch (Q) of laat de hele server haperen met de Lag-spike (E). Glip door de firewall-poorten en overleef de server-events vanaf 50 m!",
      at: 0, color: "#1b1834", dark: "#3a2f7a", ground: "#2c2a4a", road: "#1d1f3d", water: "#0b0a1c",
      obstacle: "Datapakketten & virus-bots", hazard: "glitch", decoration: "glitch",
      body: "#1c1a33", face: "#061219", accent: "#29f0ff"
    },
    {
      id: "missha", name: "Missha", world: "Gesloten Schetsboek",
      subtitle: "Een gesloten map: een schetsboek met een spiraalrug en bladranden aan beide kanten. Gum objecten weg met je notitieboek (Q) of teken een brug of muur die de hele ronde blijft staan (E). Gum je een weg door de krabbelmuren!",
      at: 0, color: "#6b4a33", dark: "#2f3d78", ground: "#fbf6e9", road: "#d6d0c1", water: "#1f2a66",
      obstacle: "Schuivende potloden & inktvlekken", hazard: "missha", decoration: "missha",
      body: "#5b8def", face: "#f2c6a0", accent: "#ff7a59"
    },
    {
      id: "angel", name: "Angel", world: "Hemelhof",
      subtitle: "Ren over wolkenbruggen, ontwijk vallende sterren en vind de verborgen hemelpoorten in Angels eigen wereld.",
      at: 0, color: "#f6edff", dark: "#594978", ground: "#e8def6", road: "#9b8cb5", water: "#9bd8e8",
      obstacle: "Hemelwagens & vallende sterren", hazard: "auto", decoration: "angel",
      body: "#fff7e8", face: "#f2c9b1", accent: "#a88acb"
    },
    {
      id: "emko", name: "Emko", world: "Kleurenstad",
      subtitle: "Een gesloten 3D-map: een kleurrijke stadsstraat tussen hoge gebouwen waar niets in of uit kan. Spring over taxi's, vaar mee op vlotten door de gracht en glip door de tolpoorten (elke 14 meter)!",
      at: 0, color: "#cfe9ff", dark: "#2b2a6b", ground: "#8be28f", road: "#565b78", water: "#3fbdf2",
      obstacle: "Stadstaxi's & drijvende vlotten", hazard: "auto", decoration: "emko",
      body: "#ff8a2a", face: "#ffcfa8", accent: "#46e0b8"
    },
  ],
  Lf_W = {
    id: "luffy",
    name: "Luffy",
    world: "Sunny Farm",
    subtitle:
      "The rubber-armed captain in his straw hat. Stretch-punch your way across the farm!",
    at: 0,
    color: "#f1e8c4",
    dark: "#5a4a2a",
    body: "#e0382c",
    face: "#f5c9a0",
    accent: "#3f6fc4",
  },
  tn = Object.defineProperty,
  us = (e, t) => tn(e, "name", { value: t, configurable: !0 }),
  zt = 0,
  wt = null;
Ko(ci);
installBram(ci);
installAbby(ci);
installLewis(ci, ke);
installGlitch(ci);
installMissha(ci); installAngel(ci); installEmko(ci);
// Character ↔ map koppeling (see /assets/character-maps.js)
installCharacterMaps({ React: p, jsx: n, Engine: ci, worlds: ke, luffy: Lf_W });
// Collection + Grabbel Machine (see /assets/collection.js)
installCollection({ React: p, jsx: n, Art: pt, CM, worlds: ke });
function sn(e) {
  return (ps(), e.children);
}
us(sn, "FocusGuards");
function ps() {
  p.useEffect(() => {
    wt ||= { start: ms(), end: ms() };
    let { start: e, end: t } = wt;
    return (
      document.body.firstElementChild !== e &&
        document.body.insertAdjacentElement("afterbegin", e),
      document.body.lastElementChild !== t &&
        document.body.insertAdjacentElement("beforeend", t),
      zt++,
      () => {
        (zt === 1 && (wt?.start.remove(), wt?.end.remove(), (wt = null)),
          (zt = Math.max(0, zt - 1)));
      }
    );
  }, []);
}
us(ps, "useFocusGuards");
function ms() {
  let e = document.createElement("span");
  return (
    e.setAttribute("data-radix-focus-guard", ""),
    (e.tabIndex = 0),
    (e.style.outline = "none"),
    (e.style.opacity = "0"),
    (e.style.position = "fixed"),
    (e.style.pointerEvents = "none"),
    e
  );
}
us(ms, "createFocusGuard");
var Oe = function () {
  return (
    (Oe =
      Object.assign ||
      function (e) {
        for (var t, s = 1, r = arguments.length; s < r; s++)
          for (var i in ((t = arguments[s]), t))
            Object.prototype.hasOwnProperty.call(t, i) && (e[i] = t[i]);
        return e;
      }),
    Oe.apply(this, arguments)
  );
};
function di(e, t) {
  var s = {};
  for (var r in e)
    Object.prototype.hasOwnProperty.call(e, r) &&
      t.indexOf(r) < 0 &&
      (s[r] = e[r]);
  if (e != null && typeof Object.getOwnPropertySymbols == "function")
    for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++)
      t.indexOf(r[i]) < 0 &&
        Object.prototype.propertyIsEnumerable.call(e, r[i]) &&
        (s[r[i]] = e[r[i]]);
  return s;
}
function rn(e, t, s) {
  for (var r = 0, i = t.length, o; r < i; r++)
    (o || !(r in t)) &&
      ((o ||= Array.prototype.slice.call(t, 0, r)), (o[r] = t[r]));
  return e.concat(o || Array.prototype.slice.call(t));
}
var At = "right-scroll-bar-position",
  Ot = "width-before-scroll-bar",
  on = "with-scroll-bars-hidden",
  an = "--removed-body-scroll-bar-size";
function gs(e, t) {
  return (typeof e == "function" ? e(t) : e && (e.current = t), e);
}
function nn(e, t) {
  var s = (0, p.useState)(function () {
    return {
      value: e,
      callback: t,
      facade: {
        get current() {
          return s.value;
        },
        set current(r) {
          var i = s.value;
          i !== r && ((s.value = r), s.callback(r, i));
        },
      },
    };
  })[0];
  return ((s.callback = t), s.facade);
}
var ln = typeof window < "u" ? p.useLayoutEffect : p.useEffect,
  hi = new WeakMap();
function cn(e, t) {
  var s = nn(null, function (r) {
    return e.forEach(function (i) {
      return gs(i, r);
    });
  });
  return (
    ln(
      function () {
        var r = hi.get(s);
        if (r) {
          var i = new Set(r),
            o = new Set(e),
            a = s.current;
          (i.forEach(function (c) {
            o.has(c) || gs(c, null);
          }),
            o.forEach(function (c) {
              i.has(c) || gs(c, a);
            }));
        }
        hi.set(s, e);
      },
      [e],
    ),
    s
  );
}
function dn(e) {
  return e;
}
function hn(e, t) {
  t === void 0 && (t = dn);
  var s = [],
    r = !1;
  return {
    read: function () {
      if (r)
        throw Error(
          "Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.",
        );
      return s.length ? s[s.length - 1] : e;
    },
    useMedium: function (i) {
      var o = t(i, r);
      return (
        s.push(o),
        function () {
          s = s.filter(function (a) {
            return a !== o;
          });
        }
      );
    },
    assignSyncMedium: function (i) {
      for (r = !0; s.length;) {
        var o = s;
        ((s = []), o.forEach(i));
      }
      s = {
        push: function (a) {
          return i(a);
        },
        filter: function () {
          return s;
        },
      };
    },
    assignMedium: function (i) {
      r = !0;
      var o = [];
      if (s.length) {
        var a = s;
        ((s = []), a.forEach(i), (o = s));
      }
      var c = function () {
          var d = o;
          ((o = []), d.forEach(i));
        },
        l = function () {
          return Promise.resolve().then(c);
        };
      (l(),
        (s = {
          push: function (d) {
            (o.push(d), l());
          },
          filter: function (d) {
            return ((o = o.filter(d)), s);
          },
        }));
    },
  };
}
function fn(e) {
  e === void 0 && (e = {});
  var t = hn(null);
  return ((t.options = Oe({ async: !0, ssr: !1 }, e)), t);
}
var fi = function (e) {
  var t = e.sideCar,
    s = di(e, ["sideCar"]);
  if (!t)
    throw Error(
      "Sidecar: please provide `sideCar` property to import the right car",
    );
  var r = t.read();
  if (!r) throw Error("Sidecar medium not found");
  return p.createElement(r, Oe({}, s));
};
fi.isSideCarExport = !0;
function un(e, t) {
  return (e.useMedium(t), fi);
}
var ui = fn(),
  bs = function () {},
  Lt = p.forwardRef(function (e, t) {
    var s = p.useRef(null),
      r = p.useState({
        onScrollCapture: bs,
        onWheelCapture: bs,
        onTouchMoveCapture: bs,
      }),
      i = r[0],
      o = r[1],
      a = e.forwardProps,
      c = e.children,
      l = e.className,
      d = e.removeScrollBar,
      f = e.enabled,
      h = e.shards,
      u = e.sideCar,
      g = e.noRelative,
      x = e.noIsolation,
      y = e.inert,
      v = e.allowPinchZoom,
      N = e.as,
      S = N === void 0 ? "div" : N,
      k = e.gapMode,
      O = di(e, [
        "forwardProps",
        "children",
        "className",
        "removeScrollBar",
        "enabled",
        "shards",
        "sideCar",
        "noRelative",
        "noIsolation",
        "inert",
        "allowPinchZoom",
        "as",
        "gapMode",
      ]),
      I = u,
      $ = cn([s, t]),
      L = Oe(Oe({}, O), i);
    return p.createElement(
      p.Fragment,
      null,
      f &&
        p.createElement(I, {
          sideCar: ui,
          removeScrollBar: d,
          shards: h,
          noRelative: g,
          noIsolation: x,
          inert: y,
          setCallbacks: o,
          allowPinchZoom: !!v,
          lockRef: s,
          gapMode: k,
        }),
      a
        ? p.cloneElement(p.Children.only(c), Oe(Oe({}, L), { ref: $ }))
        : p.createElement(S, Oe({}, L, { className: l, ref: $ }), c),
    );
  });
((Lt.defaultProps = { enabled: !0, removeScrollBar: !0, inert: !1 }),
  (Lt.classNames = { fullWidth: Ot, zeroRight: At }));
var pn = function () {
  if (typeof __webpack_nonce__ < "u") return __webpack_nonce__;
};
function mn() {
  if (!document) return null;
  var e = document.createElement("style");
  e.type = "text/css";
  var t = pn();
  return (t && e.setAttribute("nonce", t), e);
}
function gn(e, t) {
  e.styleSheet
    ? (e.styleSheet.cssText = t)
    : e.appendChild(document.createTextNode(t));
}
function bn(e) {
  (document.head || document.getElementsByTagName("head")[0]).appendChild(e);
}
var xn = function () {
    var e = 0,
      t = null;
    return {
      add: function (s) {
        (e == 0 && (t = mn()) && (gn(t, s), bn(t)), e++);
      },
      remove: function () {
        (e--,
          !e && t && (t.parentNode && t.parentNode.removeChild(t), (t = null)));
      },
    };
  },
  yn = function () {
    var e = xn();
    return function (t, s) {
      p.useEffect(
        function () {
          return (
            e.add(t),
            function () {
              e.remove();
            }
          );
        },
        [t && s],
      );
    };
  },
  pi = function () {
    var e = yn();
    return function (t) {
      var s = t.styles,
        r = t.dynamic;
      return (e(s, r), null);
    };
  },
  vn = { left: 0, top: 0, right: 0, gap: 0 },
  xs = function (e) {
    return parseInt(e || "", 10) || 0;
  },
  wn = function (e) {
    var t = window.getComputedStyle(document.body),
      s = t[e === "padding" ? "paddingLeft" : "marginLeft"],
      r = t[e === "padding" ? "paddingTop" : "marginTop"],
      i = t[e === "padding" ? "paddingRight" : "marginRight"];
    return [xs(s), xs(r), xs(i)];
  },
  kn = function (e) {
    if ((e === void 0 && (e = "margin"), typeof window > "u")) return vn;
    var t = wn(e),
      s = document.documentElement.clientWidth,
      r = window.innerWidth;
    return {
      left: t[0],
      top: t[1],
      right: t[2],
      gap: Math.max(0, r - s + t[2] - t[0]),
    };
  },
  jn = pi(),
  kt = "data-scroll-locked",
  Mn = function (e, t, s, r) {
    var i = e.left,
      o = e.top,
      a = e.right,
      c = e.gap;
    return (
      s === void 0 && (s = "margin"),
      `
  .${on} {
   overflow: hidden ${r};
   padding-right: ${c}px ${r};
  }
  body[${kt}] {
    overflow: hidden ${r};
    overscroll-behavior: contain;
    ${[
      t && `position: relative ${r};`,
      s === "margin" &&
        `
    padding-left: ${i}px;
    padding-top: ${o}px;
    padding-right: ${a}px;
    margin-left:0;
    margin-top:0;
    margin-right: ${c}px ${r};
    `,
      s === "padding" && `padding-right: ${c}px ${r};`,
    ]
      .filter(Boolean)
      .join("")}
  }
  
  .${At} {
    right: ${c}px ${r};
  }
  
  .${Ot} {
    margin-right: ${c}px ${r};
  }
  
  .${At} .${At} {
    right: 0 ${r};
  }
  
  .${Ot} .${Ot} {
    margin-right: 0 ${r};
  }
  
  body[${kt}] {
    ${an}: ${c}px;
  }
`
    );
  },
  mi = function () {
    var e = parseInt(
      document.body.getAttribute("data-scroll-locked") || "0",
      10,
    );
    return isFinite(e) ? e : 0;
  },
  Sn = function () {
    p.useEffect(function () {
      return (
        document.body.setAttribute(kt, (mi() + 1).toString()),
        function () {
          var e = mi() - 1;
          e <= 0
            ? document.body.removeAttribute(kt)
            : document.body.setAttribute(kt, e.toString());
        }
      );
    }, []);
  },
  Cn = function (e) {
    var t = e.noRelative,
      s = e.noImportant,
      r = e.gapMode,
      i = r === void 0 ? "margin" : r;
    Sn();
    var o = p.useMemo(
      function () {
        return kn(i);
      },
      [i],
    );
    return p.createElement(jn, { styles: Mn(o, !t, i, s ? "" : "!important") });
  },
  ys = !1;
if (typeof window < "u")
  try {
    var It = Object.defineProperty({}, "passive", {
      get: function () {
        return ((ys = !0), !0);
      },
    });
    (window.addEventListener("test", It, It),
      window.removeEventListener("test", It, It));
  } catch {
    ys = !1;
  }
var ht = ys ? { passive: !1 } : !1,
  Tn = function (e) {
    return e.tagName === "TEXTAREA";
  },
  gi = function (e, t) {
    if (!(e instanceof Element)) return !1;
    var s = window.getComputedStyle(e);
    return (
      s[t] !== "hidden" &&
      !(s.overflowY === s.overflowX && !Tn(e) && s[t] === "visible")
    );
  },
  En = function (e) {
    return gi(e, "overflowY");
  },
  Rn = function (e) {
    return gi(e, "overflowX");
  },
  bi = function (e, t) {
    var s = t.ownerDocument,
      r = t;
    do {
      if (
        (typeof ShadowRoot < "u" && r instanceof ShadowRoot && (r = r.host),
        xi(e, r))
      ) {
        var i = yi(e, r);
        if (i[1] > i[2]) return !0;
      }
      r = r.parentNode;
    } while (r && r !== s.body);
    return !1;
  },
  Pn = function (e) {
    return [e.scrollTop, e.scrollHeight, e.clientHeight];
  },
  Nn = function (e) {
    return [e.scrollLeft, e.scrollWidth, e.clientWidth];
  },
  xi = function (e, t) {
    return e === "v" ? En(t) : Rn(t);
  },
  yi = function (e, t) {
    return e === "v" ? Pn(t) : Nn(t);
  },
  zn = function (e, t) {
    return e === "h" && t === "rtl" ? -1 : 1;
  },
  An = function (e, t, s, r, i) {
    var o = zn(e, window.getComputedStyle(t).direction),
      a = o * r,
      c = s.target,
      l = t.contains(c),
      d = !1,
      f = a > 0,
      h = 0,
      u = 0;
    do {
      if (!c) break;
      var g = yi(e, c),
        x = g[0],
        y = g[1] - g[2] - o * x;
      (x || y) && xi(e, c) && ((h += y), (u += x));
      var v = c.parentNode;
      c = v && v.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? v.host : v;
    } while ((!l && c !== document.body) || (l && (t.contains(c) || t === c)));
    return (((f && Math.abs(h) < 1) || (!f && Math.abs(u) < 1)) && (d = !0), d);
  },
  Dt = function (e) {
    return "changedTouches" in e
      ? [e.changedTouches[0].clientX, e.changedTouches[0].clientY]
      : [0, 0];
  },
  vi = function (e) {
    return [e.deltaX, e.deltaY];
  },
  wi = function (e) {
    return e && "current" in e ? e.current : e;
  },
  On = function (e, t) {
    return e[0] === t[0] && e[1] === t[1];
  },
  Ln = function (e) {
    return `
  .block-interactivity-${e} {pointer-events: none;}
  .allow-interactivity-${e} {pointer-events: all;}
`;
  },
  In = 0,
  ft = [];
function Dn(e) {
  var t = p.useRef([]),
    s = p.useRef([0, 0]),
    r = p.useRef(),
    i = p.useState(In++)[0],
    o = p.useState(pi)[0],
    a = p.useRef(e);
  (p.useEffect(
    function () {
      a.current = e;
    },
    [e],
  ),
    p.useEffect(
      function () {
        if (e.inert) {
          document.body.classList.add(`block-interactivity-${i}`);
          var y = rn([e.lockRef.current], (e.shards || []).map(wi)).filter(
            Boolean,
          );
          return (
            y.forEach(function (v) {
              return v.classList.add(`allow-interactivity-${i}`);
            }),
            function () {
              (document.body.classList.remove(`block-interactivity-${i}`),
                y.forEach(function (v) {
                  return v.classList.remove(`allow-interactivity-${i}`);
                }));
            }
          );
        }
      },
      [e.inert, e.lockRef.current, e.shards],
    ));
  var c = p.useCallback(function (y, v) {
      if (
        ("touches" in y && y.touches.length === 2) ||
        (y.type === "wheel" && y.ctrlKey)
      )
        return !a.current.allowPinchZoom;
      var N = Dt(y),
        S = s.current,
        k = "deltaX" in y ? y.deltaX : S[0] - N[0],
        O = "deltaY" in y ? y.deltaY : S[1] - N[1],
        I,
        $ = y.target,
        L = Math.abs(k) > Math.abs(O) ? "h" : "v";
      if ("touches" in y && L === "h" && $.type === "range") return !1;
      var C = window.getSelection(),
        B = C && C.anchorNode;
      if (B && (B === $ || B.contains($))) return !1;
      var Z = bi(L, $);
      if (!Z) return !0;
      if ((Z ? (I = L) : ((I = L === "v" ? "h" : "v"), (Z = bi(L, $))), !Z))
        return !1;
      if (
        (!r.current && "changedTouches" in y && (k || O) && (r.current = I), !I)
      )
        return !0;
      var F = r.current || I;
      return An(F, v, y, F === "h" ? k : O);
    }, []),
    l = p.useCallback(function (y) {
      var v = y;
      if (ft.length && ft[ft.length - 1] === o) {
        var N = "deltaY" in v ? vi(v) : Dt(v),
          S = t.current.filter(function (O) {
            return (
              O.name === v.type &&
              (O.target === v.target || v.target === O.shadowParent) &&
              On(O.delta, N)
            );
          })[0];
        if (S && S.should) v.cancelable && v.preventDefault();
        else if (!S) {
          var k = (a.current.shards || [])
            .map(wi)
            .filter(Boolean)
            .filter(function (O) {
              return O.contains(v.target);
            });
          (k.length > 0 ? c(v, k[0]) : !a.current.noIsolation) &&
            v.cancelable &&
            v.preventDefault();
        }
      }
    }, []),
    d = p.useCallback(function (y, v, N, S) {
      var k = { name: y, delta: v, target: N, should: S, shadowParent: Wn(N) };
      (t.current.push(k),
        setTimeout(function () {
          t.current = t.current.filter(function (O) {
            return O !== k;
          });
        }, 1));
    }, []),
    f = p.useCallback(function (y) {
      ((s.current = Dt(y)), (r.current = void 0));
    }, []),
    h = p.useCallback(function (y) {
      d(y.type, vi(y), y.target, c(y, e.lockRef.current));
    }, []),
    u = p.useCallback(function (y) {
      d(y.type, Dt(y), y.target, c(y, e.lockRef.current));
    }, []);
  p.useEffect(function () {
    return (
      ft.push(o),
      e.setCallbacks({
        onScrollCapture: h,
        onWheelCapture: h,
        onTouchMoveCapture: u,
      }),
      document.addEventListener("wheel", l, ht),
      document.addEventListener("touchmove", l, ht),
      document.addEventListener("touchstart", f, ht),
      function () {
        ((ft = ft.filter(function (y) {
          return y !== o;
        })),
          document.removeEventListener("wheel", l, ht),
          document.removeEventListener("touchmove", l, ht),
          document.removeEventListener("touchstart", f, ht));
      }
    );
  }, []);
  var g = e.removeScrollBar,
    x = e.inert;
  return p.createElement(
    p.Fragment,
    null,
    x ? p.createElement(o, { styles: Ln(i) }) : null,
    g
      ? p.createElement(Cn, { noRelative: e.noRelative, gapMode: e.gapMode })
      : null,
  );
}
function Wn(e) {
  for (var t = null; e !== null;)
    (e instanceof ShadowRoot && ((t = e.host), (e = e.host)),
      (e = e.parentNode));
  return t;
}
var $n = un(ui, Dn),
  ki = p.forwardRef(function (e, t) {
    return p.createElement(Lt, Oe({}, e, { ref: t, sideCar: $n }));
  });
ki.classNames = Lt.classNames;
var Fn = function (e) {
    return typeof document > "u"
      ? null
      : (Array.isArray(e) ? e[0] : e).ownerDocument.body;
  },
  ut = new WeakMap(),
  Wt = new WeakMap(),
  $t = {},
  vs = 0,
  ji = function (e) {
    return e && (e.host || ji(e.parentNode));
  },
  Gn = function (e, t) {
    return t
      .map(function (s) {
        if (e.contains(s)) return s;
        var r = ji(s);
        return r && e.contains(r)
          ? r
          : (console.error(
              "aria-hidden",
              s,
              "in not contained inside",
              e,
              ". Doing nothing",
            ),
            null);
      })
      .filter(function (s) {
        return !!s;
      });
  },
  Bn = function (e, t, s, r) {
    var i = Gn(t, Array.isArray(e) ? e : [e]);
    $t[s] || ($t[s] = new WeakMap());
    var o = $t[s],
      a = [],
      c = new Set(),
      l = new Set(i),
      d = function (h) {
        h && !c.has(h) && (c.add(h), d(h.parentNode));
      };
    i.forEach(d);
    var f = function (h) {
      h &&
        !l.has(h) &&
        Array.prototype.forEach.call(h.children, function (u) {
          if (c.has(u)) f(u);
          else
            try {
              var g = u.getAttribute(r),
                x = g !== null && g !== "false",
                y = (ut.get(u) || 0) + 1,
                v = (o.get(u) || 0) + 1;
              (ut.set(u, y),
                o.set(u, v),
                a.push(u),
                y === 1 && x && Wt.set(u, !0),
                v === 1 && u.setAttribute(s, "true"),
                x || u.setAttribute(r, "true"));
            } catch (N) {
              console.error("aria-hidden: cannot operate on ", u, N);
            }
        });
    };
    return (
      f(t),
      c.clear(),
      vs++,
      function () {
        (a.forEach(function (h) {
          var u = ut.get(h) - 1,
            g = o.get(h) - 1;
          (ut.set(h, u),
            o.set(h, g),
            u || (Wt.has(h) || h.removeAttribute(r), Wt.delete(h)),
            g || h.removeAttribute(s));
        }),
          vs--,
          vs ||
            ((ut = new WeakMap()),
            (ut = new WeakMap()),
            (Wt = new WeakMap()),
            ($t = {})));
      }
    );
  },
  qn = function (e, t, s) {
    s === void 0 && (s = "data-aria-hidden");
    var r = Array.from(Array.isArray(e) ? e : [e]),
      i = Fn(e);
    return i
      ? (r.push.apply(r, Array.from(i.querySelectorAll("[aria-live], script"))),
        Bn(r, i, s, "aria-hidden"))
      : function () {
          return null;
        };
  },
  Vn = Object.defineProperty,
  Ce = (e, t) => Vn(e, "name", { value: t, configurable: !0 }),
  ws = "Dialog",
  [Mi, fl] = ur(ws),
  [_n, Le] = Mi(ws),
  Un = Ce((e) => {
    let {
        __scopeDialog: t,
        children: s,
        open: r,
        defaultOpen: i,
        onOpenChange: o,
        modal: a = !0,
      } = e,
      c = p.useRef(null),
      l = p.useRef(null),
      { nodes: d, registry: f } = Vr(),
      [h, u] = oi({ prop: r, defaultProp: i ?? !1, onChange: o, caller: ws }),
      [g, x] = p.useState(0),
      [y, v] = p.useState(0);
    return (0, n.jsx)(_n, {
      scope: t,
      triggerRef: c,
      contentRef: l,
      contentId: Nt(),
      titleId: Nt(),
      descriptionId: Nt(),
      titlePresent: g > 0,
      descriptionPresent: y > 0,
      setTitleCount: x,
      setDescriptionCount: v,
      open: h,
      onOpenChange: u,
      onOpenToggle: p.useCallback(() => u((N) => !N), [u]),
      modal: a,
      branchNodes: d,
      branchRegistry: f,
      children: s,
    });
  }, "Dialog"),
  Si = "DialogPortal",
  [Hn, Ci] = Mi(Si, { forceMount: void 0 }),
  Kn = Ce((e) => {
    let { __scopeDialog: t, forceMount: s, children: r, container: i } = e,
      o = Le(Si, t);
    return (0, n.jsx)(Hn, {
      scope: t,
      forceMount: s,
      children: p.Children.map(r, (a) =>
        (0, n.jsx)(hs, {
          present: s || o.open,
          children: (0, n.jsx)(Ka, { asChild: !0, container: i, children: a }),
        }),
      ),
    });
  }, "DialogPortal"),
  ks = "DialogOverlay",
  Xn = p.forwardRef(
    Ce(function (e, t) {
      let s = Ci(ks, e.__scopeDialog),
        { forceMount: r = s.forceMount, ...i } = e,
        o = Le(ks, e.__scopeDialog);
      return o.modal
        ? (0, n.jsx)(hs, {
            present: r || o.open,
            children: (0, n.jsx)(Zn, { ...i, ref: t }),
          })
        : null;
    }, "DialogOverlay"),
  ),
  Yn = Xt("DialogOverlay.RemoveScroll"),
  Zn = p.forwardRef(
    Ce(function (e, t) {
      let { __scopeDialog: s, ...r } = e,
        i = Le(ks, s),
        o = Wr(),
        a = ot(t, o);
      return (0, n.jsx)(ki, {
        as: Yn,
        allowPinchZoom: !0,
        shards: p.useMemo(
          () => [i.contentRef, ...i.branchNodes.map((c) => ({ current: c }))],
          [i.contentRef, i.branchNodes],
        ),
        children: (0, n.jsx)(et.div, {
          "data-state": js(i.open),
          ...r,
          ref: a,
          style: { pointerEvents: "auto", ...r.style },
        }),
      });
    }, "DialogOverlayImpl"),
  ),
  jt = "DialogContent",
  Qn = p.forwardRef(
    Ce(function (e, t) {
      let s = Ci(jt, e.__scopeDialog),
        { forceMount: r = s.forceMount, ...i } = e,
        o = Le(jt, e.__scopeDialog);
      return (0, n.jsx)(hs, {
        present: r || o.open,
        children: o.modal
          ? (0, n.jsx)(Jn, { ...i, ref: t })
          : (0, n.jsx)(el, { ...i, ref: t }),
      });
    }, "DialogContent"),
  ),
  Jn = p.forwardRef(
    Ce(function (e, t) {
      let s = Le(jt, e.__scopeDialog),
        r = p.useRef(null),
        i = ot(t, s.contentRef, r);
      return (
        p.useEffect(() => {
          let o = r.current;
          if (o) return qn(o);
        }, []),
        (0, n.jsx)(Ti, {
          ...e,
          ref: i,
          trapFocus: s.open,
          disableOutsidePointerEvents: s.open,
          onCloseAutoFocus: Xe(e.onCloseAutoFocus, (o) => {
            (o.preventDefault(), s.triggerRef.current?.focus());
          }),
          onPointerDownOutside: Xe(e.onPointerDownOutside, (o) => {
            let a = o.detail.originalEvent,
              c = a.button === 0 && a.ctrlKey === !0;
            (a.button === 2 || c) && o.preventDefault();
          }),
          onFocusOutside: Xe(e.onFocusOutside, (o) => o.preventDefault()),
        })
      );
    }, "DialogContentModal"),
  ),
  el = p.forwardRef(
    Ce(function (e, t) {
      let s = Le(jt, e.__scopeDialog),
        r = p.useRef(!1),
        i = p.useRef(!1);
      return (0, n.jsx)(Ti, {
        ...e,
        ref: t,
        trapFocus: !1,
        disableOutsidePointerEvents: !1,
        onCloseAutoFocus: (o) => {
          (e.onCloseAutoFocus?.(o),
            o.defaultPrevented ||
              (r.current || s.triggerRef.current?.focus(), o.preventDefault()),
            (r.current = !1),
            (i.current = !1));
        },
        onInteractOutside: (o) => {
          (e.onInteractOutside?.(o),
            o.defaultPrevented ||
              ((r.current = !0),
              o.detail.originalEvent.type === "pointerdown" &&
                (i.current = !0)));
          let a = o.target;
          (s.triggerRef.current?.contains(a) && o.preventDefault(),
            o.detail.originalEvent.type === "focusin" &&
              i.current &&
              o.preventDefault());
        },
      });
    }, "DialogContentNonModal"),
  ),
  Ti = p.forwardRef(
    Ce(function (e, t) {
      let {
          __scopeDialog: s,
          trapFocus: r,
          onOpenAutoFocus: i,
          onCloseAutoFocus: o,
          "aria-describedby": a,
          children: c,
          ...l
        } = e,
        d = Le(jt, s);
      return (
        ps(),
        (0, n.jsx)(qr, {
          registry: d.branchRegistry,
          children: (0, n.jsx)(Ga, {
            asChild: !0,
            loop: !0,
            trapped: r,
            branches: d.branchNodes,
            onMountAutoFocus: i,
            onUnmountAutoFocus: o,
            children: (0, n.jsx)(Wa, {
              role: "dialog",
              id: d.contentId,
              "aria-labelledby": d.titlePresent ? d.titleId : void 0,
              "aria-describedby": d.descriptionPresent
                ? Ei(a, d.descriptionId)
                : a,
              "data-state": js(d.open),
              ...l,
              ref: t,
              deferPointerDownOutside: !0,
              onDismiss: () => d.onOpenChange(!1),
              children: c,
            }),
          }),
        })
      );
    }, "DialogContentImpl"),
  ),
  tl = p.forwardRef(
    Ce(function (e, t) {
      let { __scopeDialog: s, ...r } = e,
        i = Le("DialogTitle", s),
        { setTitleCount: o } = i;
      return (
        $e(() => (o((a) => a + 1), () => o((a) => a - 1)), [o]),
        (0, n.jsx)(et.h2, { id: i.titleId, ...r, ref: t })
      );
    }, "DialogTitle"),
  ),
  sl = p.forwardRef(
    Ce(function (e, t) {
      let { __scopeDialog: s, ...r } = e,
        i = Le("DialogDescription", s),
        { setDescriptionCount: o } = i;
      return (
        $e(() => (o((a) => a + 1), () => o((a) => a - 1)), [o]),
        (0, n.jsx)(et.p, { id: i.descriptionId, ...r, ref: t })
      );
    }, "DialogDescription"),
  ),
  rl = "DialogClose",
  il = p.forwardRef(
    Ce(function (e, t) {
      let { __scopeDialog: s, ...r } = e,
        i = Le(rl, s);
      return (0, n.jsx)(et.button, {
        type: "button",
        ...r,
        ref: t,
        onClick: Xe(e.onClick, () => i.onOpenChange(!1)),
      });
    }, "DialogClose"),
  );
function Ei(...e) {
  let t = new Set();
  for (let s of e)
    if (typeof s == "string")
      for (let r of String(s).trim().split(/\s+/)) r && t.add(r);
  return t.size > 0 ? Array.from(t).join(" ") : void 0;
}
Ce(Ei, "concatAriaDescribedby");
function js(e) {
  return e ? "open" : "closed";
}
Ce(js, "getState");
function Ms({ ...e }) {
  return (0, n.jsx)(Un, { "data-slot": "dialog", ...e });
}
function ol({ ...e }) {
  return (0, n.jsx)(Kn, { "data-slot": "dialog-portal", ...e });
}
function al({ className: e, ...t }) {
  return (0, n.jsx)(Xn, {
    "data-slot": "dialog-overlay",
    className: Et(
      "fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
      e,
    ),
    ...t,
  });
}
function Ss({ className: e, children: t, showCloseButton: s = !0, ...r }) {
  return (0, n.jsxs)(ol, {
    "data-slot": "dialog-portal",
    children: [
      (0, n.jsx)(al, {}),
      (0, n.jsxs)(Qn, {
        "data-slot": "dialog-content",
        className: Et(
          "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:max-w-lg",
          e,
        ),
        ...r,
        children: [
          t,
          s &&
            (0, n.jsxs)(il, {
              "data-slot": "dialog-close",
              className:
                "absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
              children: [
                (0, n.jsx)(Ta, {}),
                (0, n.jsx)("span", { className: "sr-only", children: "Close" }),
              ],
            }),
        ],
      }),
    ],
  });
}
function Cs({ className: e, ...t }) {
  return (0, n.jsx)(tl, {
    "data-slot": "dialog-title",
    className: Et("text-lg leading-none font-semibold", e),
    ...t,
  });
}
function Ts({ className: e, ...t }) {
  return (0, n.jsx)(sl, {
    "data-slot": "dialog-description",
    className: Et("text-sm text-muted-foreground", e),
    ...t,
  });
}
function ge({ x: e, y: t, w: s, d: r, h: i, top: o, side: a, front: c }) {
  let l = [e, t],
    d = [e + s, t + s * 0.45],
    f = [e + s + r, t + s * 0.45 - r * 0.45],
    h = [e + r, t - r * 0.45],
    u = (g) => g.map((x) => x.join(",")).join(" ");
  return (0, n.jsxs)("g", {
    children: [
      (0, n.jsx)("polygon", {
        points: u([l, d, [d[0], d[1] - i], [l[0], l[1] - i]]),
        fill: a,
      }),
      (0, n.jsx)("polygon", {
        points: u([d, f, [f[0], f[1] - i], [d[0], d[1] - i]]),
        fill: c,
      }),
      (0, n.jsx)("polygon", {
        points: u([
          [l[0], l[1] - i],
          [d[0], d[1] - i],
          [f[0], f[1] - i],
          [h[0], h[1] - i],
        ]),
        fill: o,
      }),
    ],
  });
}
function pt({ world: e, className: t = "" }) {
  if (e.id === "bram") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:bramArt}});
  if (e.id === "abby") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:abbyArt}});
  if (e.id === "lewis") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:lewisArt}});
  if (e.id === "glitch") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:glitchArt}});
  if (e.id === "missha") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:misshaArt}});
  if (e.id === "angel") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:angelArt}});
  if (e.id === "emko") return (0,n.jsx)("svg", {className:t, viewBox:"0 0 150 140", "aria-hidden":true, dangerouslySetInnerHTML:{__html:emkoArt}});
  let s = e;
  return (0, n.jsxs)("svg", {
    className: `${t} ${s.id === "dragon" ? "dragon-art" : s.id === "nova" ? "nova-art" : ""}`,
    viewBox: "0 0 150 140",
    "aria-hidden": "true",
    children: [
      s.id === "nova" &&
        (0, n.jsxs)("g", {
          className: "nova-ribbons",
          children: [
            (0, n.jsx)("path", {
              d: "M51 42 Q17 30 25 84 L38 99 L42 51 M94 42 Q127 25 125 79 L111 101 L103 52",
              fill: "#a681b0",
            }),
            (0, n.jsx)("path", {
              d: "M34 72 Q10 95 25 111 M112 73 Q142 87 128 107",
              fill: "none",
              stroke: "#e4a2c0",
              strokeWidth: "7",
            }),
            (0, n.jsx)("path", {
              d: "M21 39 l4 -9 4 9 9 4 -9 4 -4 9 -4 -9 -9 -4Z M126 29 l3 -7 3 7 7 3 -7 3 -3 7 -3 -7 -7 -3Z",
              fill: "#db99b8",
            }),
          ],
        }),
      (0, n.jsx)("ellipse", {
        cx: "76",
        cy: "117",
        rx: "43",
        ry: "12",
        fill: s.dark,
        opacity: ".13",
      }),
      s.id === "dragon" &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)(ge, {
              x: 17,
              y: 88,
              w: 25,
              d: 14,
              h: 25,
              top: "#d3bfeb",
              side: "#9f86ba",
              front: "#baa4d4",
            }),
            (0, n.jsx)(ge, {
              x: 99,
              y: 90,
              w: 22,
              d: 12,
              h: 27,
              top: "#d3bfeb",
              side: "#9f86ba",
              front: "#baa4d4",
            }),
          ],
        }),
      (0, n.jsx)(ge, {
        x: 45,
        y: 109,
        w: 14,
        d: 15,
        h: 8,
        top: s.accent,
        side: s.accent,
        front: s.dark,
      }),
      (0, n.jsx)(ge, {
        x: 78,
        y: 116,
        w: 14,
        d: 15,
        h: 8,
        top: s.accent,
        side: s.accent,
        front: s.dark,
      }),
      (0, n.jsx)(ge, {
        x: 36,
        y: 97,
        w: 40,
        d: 32,
        h: 39,
        top: s.body,
        side: s.body,
        front: s.id === "panda" ? s.accent : s.body,
      }),
      (0, n.jsx)(ge, {
        x: 51,
        y: 66,
        w: 35,
        d: 28,
        h: 35,
        top: s.face,
        side: s.face,
        front: s.body,
      }),
      s.id === "nova" &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)("path", {
              d: "M51 30 L78 18 L112 33 L105 47 L88 33 L79 44 L69 33 L51 43Z",
              fill: "#795476",
            }),
            (0, n.jsx)("path", {
              d: "M55 85 L75 96 L92 80",
              fill: "none",
              stroke: "#b86289",
              strokeWidth: "6",
            }),
            (0, n.jsx)("path", {
              d: "M86 47 L94 49 L94 56 L86 54Z",
              fill: "#7463a4",
            }),
          ],
        }),
      (0, n.jsx)("polygon", {
        points: "78,45 84,48 84,56 78,53",
        fill: "#2c3c36",
      }),
      s.id === "luffy" &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)(ge, {
              x: 49,
              y: 40,
              w: 39,
              d: 30,
              h: 5,
              top: "#1d1a1a",
              side: "#121010",
              front: "#1a1616",
            }),
            (0, n.jsx)(ge, {
              x: 39,
              y: 36,
              w: 58,
              d: 44,
              h: 5,
              top: "#f3d36b",
              side: "#c9a646",
              front: "#dfbd55",
            }),
            (0, n.jsx)(ge, {
              x: 52,
              y: 30,
              w: 33,
              d: 25,
              h: 6,
              top: "#d9362b",
              side: "#a82419",
              front: "#c42d22",
            }),
            (0, n.jsx)(ge, {
              x: 53,
              y: 22,
              w: 31,
              d: 23,
              h: 9,
              top: "#f6dc7c",
              side: "#c9a646",
              front: "#e2c05a",
            }),
            (0, n.jsx)("polygon", {
              points: "88,54 94,57 94,62 88,59",
              fill: "#1d1a1a",
            }),
            (0, n.jsx)("path", {
              d: "M79 63 L86 61",
              stroke: "#9e2a22",
              strokeWidth: "1.6",
            }),
            (0, n.jsx)("path", {
              d: "M73 70 Q80 76 87 70",
              fill: "none",
              stroke: "#6b2a1f",
              strokeWidth: "2",
            }),
            (0, n.jsx)(ge, {
              x: 60,
              y: 96,
              w: 10,
              d: 14,
              h: 18,
              top: "#f5c9a0",
              side: "#d9a77e",
              front: "#f5c9a0",
            }),
            (0, n.jsx)(ge, {
              x: 33,
              y: 112,
              w: 46,
              d: 8,
              h: 4,
              top: "#f3d36b",
              side: "#c9a646",
              front: "#dfbd55",
            }),
          ],
        }),
      s.id === "chicken" &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)(ge, {
              x: 68,
              y: 32,
              w: 9,
              d: 17,
              h: 12,
              top: s.accent,
              side: "#c24732",
              front: s.accent,
            }),
            (0, n.jsx)(ge, {
              x: 83,
              y: 68,
              w: 18,
              d: 12,
              h: 9,
              top: "#edc265",
              side: "#e3a647",
              front: "#efb653",
            }),
            (0, n.jsx)(ge, {
              x: 76,
              y: 79,
              w: 8,
              d: 5,
              h: 11,
              top: s.accent,
              side: s.accent,
              front: "#c24732",
            }),
          ],
        }),
      (s.id === "fox" || s.id === "panda" || s.id === "dragon") &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)(ge, {
              x: 53,
              y: 33,
              w: 10,
              d: 10,
              h: 17,
              top: s.accent,
              side: s.body,
              front: s.accent,
            }),
            (0, n.jsx)(ge, {
              x: 86,
              y: 36,
              w: 10,
              d: 10,
              h: 17,
              top: s.accent,
              side: s.body,
              front: s.accent,
            }),
          ],
        }),
      s.id === "frog" &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)(ge, {
              x: 55,
              y: 35,
              w: 12,
              d: 10,
              h: 12,
              top: s.face,
              side: s.body,
              front: s.body,
            }),
            (0, n.jsx)(ge, {
              x: 85,
              y: 38,
              w: 12,
              d: 10,
              h: 12,
              top: s.face,
              side: s.body,
              front: s.body,
            }),
          ],
        }),
      s.id === "robot" &&
        (0, n.jsxs)(n.Fragment, {
          children: [
            (0, n.jsx)(ge, {
              x: 74,
              y: 26,
              w: 3,
              d: 3,
              h: 13,
              top: s.accent,
              side: s.dark,
              front: s.dark,
            }),
            (0, n.jsx)(ge, {
              x: 71,
              y: 13,
              w: 8,
              d: 6,
              h: 6,
              top: s.accent,
              side: s.accent,
              front: s.accent,
            }),
            (0, n.jsx)("polygon", {
              points: "57,42 83,54 83,64 57,52",
              fill: s.dark,
            }),
            (0, n.jsx)("polygon", {
              points: "60,46 79,55 79,59 60,50",
              fill: s.accent,
            }),
          ],
        }),
      s.id === "penguin" &&
        (0, n.jsx)(ge, {
          x: 85,
          y: 69,
          w: 15,
          d: 10,
          h: 8,
          top: s.accent,
          side: s.accent,
          front: "#d49a3d",
        }),
      (0, n.jsx)(ge, {
        x: 38,
        y: 91,
        w: 20,
        d: 10,
        h: 23,
        top: s.body,
        side: s.id === "panda" ? s.accent : s.face,
        front: s.body,
      }),
    ],
  });
}
function nl() {
  let [e, t] = (0, p.useState)(() => CM.initialIndex(8)),
    [s, r] = (0, p.useState)("ready"),
    [i, o] = (0, p.useState)(0),
    [a, c] = (0, p.useState)(0),
    [l, d] = (0, p.useState)({ flight: 0, shield: 0 }),
    [f, h] = (0, p.useState)(!1),
    [u, g] = (0, p.useState)(!1),
    [x, y] = (0, p.useState)(!0),
    [v, N] = (0, p.useState)(0),
    [S, k] = (0, p.useState)(""),
    [O, I] = (0, p.useState)(!1),
    [$, L] = (0, p.useState)(!1),
    [C, B] = (0, p.useState)(""),
    [Z, F] = (0, p.useState)("game"),
    [_, he] = (0, p.useState)(!1),
    [ye, we] = (0, p.useState)(() => {
      try {
        return localStorage.getItem("cw-frog-skin") === "king"
          ? "king"
          : "classic";
      } catch {
        return "classic";
      }
    }),
    [le, Ee] = (0, p.useState)(null),
    [LfClaimed, LfSetClaimed] = (0, p.useState)(null),
    [LfChar, LfSetChar] = (0, p.useState)(() => {
      try {
        let cmS = CM.load();
        if (cmS && cmS.mapId === "chicken") return cmS.key === "luffy" ? "luffy" : "chicken";
        return localStorage.getItem("cw-chicken-char") === "luffy"
          ? "luffy"
          : "chicken";
      } catch {
        return "chicken";
      }
    }),
    [LfFx, LfSetFx] = (0, p.useState)(null),
    [cmOpen, cmSetOpen] = (0, p.useState)(() => CM.initialOpen()),
    [glOpen, glSetOpen] = (0, p.useState)(null), // cw-collection: Grabbel Machine open voor map-id
    [cmPv, cmSetPv] = (0, p.useState)(null),
    cmOpenRef = (0, p.useRef)(null),
    [mt, tt] = (0, p.useState)(!1),
    [j, Pe] = (0, p.useState)("wrapped"),
    [gt, st] = (0, p.useState)(""),
    [fe, ue] = (0, p.useState)({ p: 0, t: 1, k: 0 }),
    ie = (0, p.useRef)(null),
    ve = (0, p.useRef)(null),
    be = (0, p.useRef)(0),
    Q = (0, p.useRef)(!0),
    Ne = (0, p.useRef)(null),
    J = (0, p.useRef)("ready"),
    Be = (0, p.useRef)(!1),
    Ie = (0, p.useRef)(!1),
    je = ke[e].id === "nova" && i >= 50,
    z = ke[e],
    LfC = z.id === "chicken",
    LfL = LfC && LfChar === "luffy" && LfClaimed === !0,
    cmKey = cmOpen || (LfL ? "luffy" : z.id),
    cmEntry = cmOpen ? CM.get(cmOpen) : null,
    cmSync = (cmOpenRef.current = cmOpen),
    bt = ke.filter((b) => b.at > a).sort((b, M) => b.at - M.at)[0],
    Ye = async (b) => {
      try {
        let M = await fetch(
          "/api/progress",
          b === void 0
            ? {}
            : {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ best: b }),
              },
        );
        if (!M.ok) throw Error("save");
        let A = await M.json();
        (A.frogGiftClaimed !== void 0 && Ee(!!A.frogGiftClaimed),
          A.frogGiftClaimed === !1 && we((K) => (K === "king" ? "classic" : K)),
          A.chickenGiftClaimed !== void 0 &&
            LfSetClaimed(!!A.chickenGiftClaimed),
          A.chickenGiftClaimed === !1 && LfSetChar("chicken"),
          (be.current = Math.max(be.current, A.best)),
          c(be.current),
          g(!1));
      } catch {
        g(!0);
      } finally {
        (h(!0), (Be.current = !0));
      }
    },
    qe = () => {
      if (Q.current)
        try {
          let b = (Ne.current ||= new AudioContext());
          b.resume();
          let M = b.createOscillator(),
            A = b.createGain();
          ((M.type = "square"),
            M.frequency.setValueAtTime(360, b.currentTime),
            M.frequency.exponentialRampToValueAtTime(650, b.currentTime + 0.07),
            A.gain.setValueAtTime(0.025, b.currentTime),
            A.gain.exponentialRampToValueAtTime(0.001, b.currentTime + 0.09),
            M.connect(A),
            A.connect(b.destination),
            M.start(),
            M.stop(b.currentTime + 0.1));
        } catch {}
    },
    Es = () => {
      if (Q.current)
        try {
          let b = (Ne.current ||= new AudioContext());
          b.resume();
          let M = b.currentTime;
          for (let [A, K, oe, X] of [
            ["sawtooth", 1800, 140, 0.05],
            ["square", 2600, 400, 0.025],
          ]) {
            let q = b.createOscillator(),
              pe = b.createGain();
            ((q.type = A),
              q.frequency.setValueAtTime(K, M),
              q.frequency.exponentialRampToValueAtTime(oe, M + 0.16),
              pe.gain.setValueAtTime(X, M),
              pe.gain.exponentialRampToValueAtTime(0.001, M + 0.18),
              q.connect(pe),
              pe.connect(b.destination),
              q.start(M),
              q.stop(M + 0.2));
          }
        } catch {}
    };
  const Ft = (b) => {
    if (Q.current)
      try {
        let M = (Ne.current ||= new AudioContext());
        M.resume();
        let A = M.currentTime,
          K = (X, q, pe, P, ee = "sine", Y) => {
            let V = M.createOscillator(),
              G = M.createGain();
            ((V.type = ee),
              V.frequency.setValueAtTime(X, A + q),
              Y && V.frequency.exponentialRampToValueAtTime(Y, A + q + pe),
              G.gain.setValueAtTime(0, A + q),
              G.gain.linearRampToValueAtTime(P, A + q + 0.01),
              G.gain.exponentialRampToValueAtTime(0.001, A + q + pe),
              V.connect(G),
              G.connect(M.destination),
              V.start(A + q),
              V.stop(A + q + pe + 0.03));
          },
          oe = (X, q, pe, P) => {
            let ee = M.createBuffer(
                1,
                Math.floor(M.sampleRate * q),
                M.sampleRate,
              ),
              Y = ee.getChannelData(0);
            for (let rt = 0; rt < Y.length; rt++)
              Y[rt] = (Math.random() * 2 - 1) * (1 - rt / Y.length);
            let V = M.createBufferSource(),
              G = M.createBiquadFilter(),
              Re = M.createGain();
            ((V.buffer = ee),
              (G.type = "lowpass"),
              (G.frequency.value = P),
              (Re.gain.value = pe),
              V.connect(G),
              G.connect(Re),
              Re.connect(M.destination),
              V.start(A + X));
          };
        b === "bell" && z.id === "bram"
          ? ([79, 76, 77, 72].forEach((pitch, index) => K(440 * 2 ** ((pitch - 69) / 12), index * 0.19, 0.65, 0.035, "sine")))
          : b === "powerup"
          ? ([60, 64, 67, 72, 76, 79, 84].forEach((X, q) =>
              K(440 * 2 ** ((X - 69) / 12), q * 0.05, 0.28, 0.05, "triangle"),
            ),
            K(220, 0, 0.6, 0.04, "sawtooth", 880))
          : b === "boom"
            ? oe(0, 0.25, 0.09, 900)
            : b === "gift"
              ? ([72, 76, 79, 84, 88, 91].forEach((X, q) =>
                  K(440 * 2 ** ((X - 69) / 12), q * 0.07, 0.5, 0.05, "sine"),
                ),
                K(1568, 0.45, 0.9, 0.03, "triangle"))
              : b === "leap"
                ? (K(260, 0, 0.32, 0.07, "sine", 980),
                  K(520, 0.02, 0.25, 0.03, "triangle", 1400))
                : b === "land" &&
                  (K(140, 0, 0.22, 0.09, "sine", 60), oe(0, 0.2, 0.06, 1800));
      } catch {}
  };
  ((0, p.useEffect)(
    () => (
      Ye(),
      () => {
        (Ne.current?.close(), (Ne.current = null));
      }
    ),
    [],
  ),
    (0, p.useEffect)(() => {
      Q.current = x;
    }, [x]),
    (0, p.useEffect)(() => {
      if (z.id !== "bram" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startSchoolMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "abby" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startFactoryMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "lewis" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startCreatorsMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "glitch" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startServerMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "missha" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startNotebookMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "angel" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startAngelMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "emko" || s !== "playing" || !x) return;
      try {
        const context = (Ne.current ||= new AudioContext());
        context.resume().catch(() => {});
        return startEmkoMusic(context);
      } catch {}
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (z.id !== "nova" || s !== "playing" || !x) return;
      let b = Ne.current;
      if (!b) return;
      let M = b.createGain();
      ((M.gain.value = 0.045), M.connect(b.destination));
      let A = je
          ? [76, 79, 83, 86, 83, 79, 74, 78, 81, 85, 81, 78, 72, 76, 79, 83]
          : [76, 79, 81, 83, 81, 79, 76, 74, 72, 76, 79, 81, 79, 76, 74, 71],
        K = 0,
        oe = (pe, P, ee, Y) => {
          let V = b.createOscillator(),
            G = b.createGain(),
            Re = b.currentTime;
          ((V.type = Y),
            (V.frequency.value = 440 * 2 ** ((pe - 69) / 12)),
            G.gain.setValueAtTime(0, Re),
            G.gain.linearRampToValueAtTime(ee, Re + 0.012),
            G.gain.exponentialRampToValueAtTime(0.001, Re + P),
            V.connect(G),
            G.connect(M),
            V.start(),
            V.stop(Re + P + 0.02),
            (V.onended = () => {
              (V.disconnect(), G.disconnect());
            }));
        },
        X = () => {
          (oe(A[K % A.length], 0.3, 0.6, je ? "sine" : "triangle"),
            K % 4 == 0 &&
              oe([48, 53, 57, 55][Math.floor(K / 4) % 4], 0.65, 0.45, "sine"),
            K % 2 == 0 && oe(A[K % A.length] + 12, 0.12, 0.15, "sine"),
            K++);
        };
      X();
      let q = window.setInterval(X, je ? 160 : 190);
      return () => {
        (window.clearInterval(q), M.disconnect());
      };
    }, [z.id, s, x, je]),
    (0, p.useEffect)(() => {
      f && CM.save(cmKey);
    }, [f, cmKey]),
    // cw-collection: een Limited Character dat nog niet is gewonnen kan niet gespeeld worden
    (0, p.useEffect)(() => {
      f && !cmOpen && CL.isLocked(z.id) && t(8);
    }, [f, z.id, cmOpen]),
    // cw-collection: beste afstand PER Closed Map bijhouden (vrijspeelstatus Grabbel Machine, 350 m)
    (0, p.useEffect)(() => {
      if (!f || cmOpen || s === "ready") return;
      CL.recordDistance(z.id, i) === "unlocked" &&
        B(`Grabbel Machine vrijgespeeld voor ${z.world}! Open hem via pauze of game over.`);
    }, [i, z.id, f, cmOpen, s]),
    (0, p.useEffect)(() => {
      f && !cmOpen && ke[e].at > a && t(8);
    }, [f, a, e, cmOpen]),
    (0, p.useEffect)(() => {
      if (!ie.current) return;
      let b = new ci(ie.current, z, {
        score: (P) => {
          // Choso limited skin "Taiga": reach distance 450 in the chicken world (see /assets/choso-openmap.js)
          z.id === "chicken" &&
            P >= 450 &&
            window.chosoEarnTaiga?.(P) &&
            B("LIMITED SKIN UNLOCKED: Choso \u00B7 Taiga! Play him on the Cursed Shibuya map.");
          if ((o(P), P > be.current)) {
            let ee = be.current;
            ((be.current = P), c(P));
            let Y = ke.find((V) => V.at > ee && V.at <= P);
            (Y && (B(`${Y.name} unlocked!`), Ye(P)),
              ee < 200 &&
                P >= 200 &&
                ((b.mode = "paused"),
                (J.current = "paused"),
                r("paused"),
                L(!0)));
          }
          (P === (z.id === "dragon" ? 20 : 50) &&
            B("SPEED UP! More obstacles, over twice the speed."),
            P === 50 &&
              z.id === "dragon" &&
              B("COSMIC RIFTS! Cross the crystal traps between pulses."),
            P === 50 &&
              z.id === "lewis" &&
              B("CREATORS WORLD EVENTS! Events uit Brams School, de Speelgoedfabriek en Creators World beginnen nu."),
            P === 50 &&
              z.id === "glitch" &&
              B("SERVER-EVENTS! Firewall-scans, corrupte sectoren, virus-regen en lockdowns beginnen nu."),
            P === 50 &&
              z.id === "missha" &&
              B("SNELLER! Potloden en inktvlekken schuiven nu sneller over de bladzijde. Teken een muur (E) om ze tegen te houden."),
            P === 100 &&
              z.id === "lewis" &&
              B("GARGANTA-KANS! Bij elke 100 m is er 50% kans dat er een garganta opent naar een willekeurige map."),
            P === 50 &&
              z.id === "nova" &&
              B(
                "STARLAUNCH! The lane is wider now and meteors & debris rain from above. Every laser hit (Q) makes your lasers stronger!",
              ),
            P === 110 &&
              z.id !== "nova" &&
              z.id !== "lewis" &&
              z.id !== "glitch" &&
              z.id !== "missha" &&
              B("WORLD TRAPS! Watch their warning rings before crossing."),
            P === 150 &&
              z.id !== "nova" &&
              z.id !== "lewis" &&
              z.id !== "glitch" &&
              z.id !== "missha" &&
              B(
                "EPIC SKILL! Press E for a 4-second road & trap shield this run.",
              ));
        },
        end: (P) => {
          ((J.current = "over"), r("over"), k(P), Ye(be.current));
        },
        warning: N,
        sfx: (P) => Ft(P),
        power: (P, ee) =>
          ue((Y) => ({ p: P, t: ee, k: ee > Y.t ? Y.k + 1 : Y.k })),
        gift: () => {
          (LfSetFx(Date.now()),
            setTimeout(() => {
              b.mode === "playing" &&
                ((b.mode = "paused"), (J.current = "paused"), r("paused"));
            }, 900),
            setTimeout(() => {
              (LfSetFx(null), st(""), Pe("wrapped"), tt(!0));
            }, 2300));
        },
        skills: (P, ee) =>
          d((Y) =>
            Y.flight === P && Y.shield === ee ? Y : { flight: P, shield: ee },
          ),
      });
      ve.current = b;
      let M = 0,
        A = 0,
        K = (P) => {
          let ee = A ? Math.min((P - A) / 1e3, 0.04) : 0;
          ((A = P), b.update(ee), b.draw(), (M = requestAnimationFrame(K)));
        };
      M = requestAnimationFrame(K);
      let oe = (P) => {
          if (document.querySelector('[role="dialog"]')) return;
          if (P.code === "Space" && P.repeat) {
            P.preventDefault();
            return;
          }
          if (
            ["q", "e"].includes(P.key.toLowerCase()) &&
            (!P.repeat || (z.id === "nova" && P.key.toLowerCase() === "q"))
          ) {
            let Y = P.key.toLowerCase() === "q";
            b.activate(Y ? "flight" : "shield") &&
              (Y && z.id === "nova" ? Es() : qe());
          }
          let ee = {
            ArrowUp: [0, 1],
            w: [0, 1],
            W: [0, 1],
            ArrowDown: [0, -1],
            s: [0, -1],
            S: [0, -1],
            ArrowLeft: [-1, 0],
            a: [-1, 0],
            A: [-1, 0],
            ArrowRight: [1, 0],
            d: [1, 0],
            D: [1, 0],
          };
          if (
            (ee[P.key] &&
              J.current === "playing" &&
              (P.preventDefault(), b.move(ee[P.key][0], ee[P.key][1]) && qe()),
            P.code === "Space" && !(P.target instanceof HTMLButtonElement))
          ) {
            if ((P.preventDefault(), !Be.current)) return;
            if (cmOpenRef.current) {
              CM.startOpen(cmOpenRef.current);
              return;
            }
            b.mode === "ready" || b.mode === "over"
              ? (qe(), b.reset(), (J.current = "playing"), r("playing"))
              : ((b.mode = b.mode === "playing" ? "paused" : "playing"),
                (J.current = b.mode),
                r(b.mode));
          }
          P.key === "Escape" &&
            b.mode === "playing" &&
            ((b.mode = "paused"), (J.current = "paused"), r("paused"));
        },
        X = () => {
          document.hidden &&
            b.mode === "playing" &&
            ((b.mode = "paused"),
            (J.current = "paused"),
            r("paused"),
            Ye(be.current));
        },
        q = (P) => {
          P.origin === window.location.origin &&
            P.source === window.parent &&
            P.data?.type === "crossy-pause" &&
            b.mode === "playing" &&
            ((b.mode = "paused"),
            (J.current = "paused"),
            r("paused"),
            Ye(be.current));
        },
        pe = () => {
          Be.current &&
            be.current > 0 &&
            navigator.sendBeacon(
              "/api/progress",
              new Blob([JSON.stringify({ best: be.current })], {
                type: "application/json",
              }),
            );
        };
      return (
        window.addEventListener("message", q),
        window.addEventListener("keydown", oe),
        document.addEventListener("visibilitychange", X),
        window.addEventListener("pagehide", pe),
        () => {
          (cancelAnimationFrame(M),
            window.removeEventListener("message", q),
            window.removeEventListener("keydown", oe),
            document.removeEventListener("visibilitychange", X),
            window.removeEventListener("pagehide", pe));
        }
      );
    }, [z]),
    (0, p.useEffect)(() => {
      let b = ve.current;
      b &&
        ((b.frogSkin = z.id === "frog" ? ye : "classic"),
        (b.chickenChar =
          z.id === "chicken" && LfClaimed === !0 ? LfChar : "chicken"),
        (b.giftAvailable =
          z.id === "frog"
            ? le === !1
            : z.id === "chicken" && LfClaimed === !1));
      try {
        (localStorage.setItem("cw-frog-skin", ye),
          localStorage.setItem("cw-chicken-char", LfChar));
      } catch {}
    }, [z, ye, le, LfClaimed, LfChar]),
    (0, p.useEffect)(() => {
      if (z.id !== "frog" || s !== "playing" || !x) return;
      let b = Ne.current;
      if (!b) return;
      let M = b.createGain();
      ((M.gain.value = 0.06), M.connect(b.destination));
      let A = b.createBuffer(1, Math.floor(b.sampleRate * 0.2), b.sampleRate),
        K = A.getChannelData(0);
      for (let D = 0; D < K.length; D++) K[D] = Math.random() * 2 - 1;
      let oe = (D) => 440 * 2 ** ((D - 69) / 12),
        X = (D, te, se, ce, Me = "sine", De) => {
          let _e = b.createOscillator(),
            it = b.createGain();
          ((_e.type = Me),
            _e.frequency.setValueAtTime(D, te),
            De && _e.frequency.exponentialRampToValueAtTime(De, te + se * 0.8),
            it.gain.setValueAtTime(0, te),
            it.gain.linearRampToValueAtTime(ce, te + 0.006),
            it.gain.exponentialRampToValueAtTime(0.001, te + se),
            _e.connect(it),
            it.connect(M),
            _e.start(te),
            _e.stop(te + se + 0.03),
            (_e.onended = () => {
              (_e.disconnect(), it.disconnect());
            }));
        },
        q = (D, te) => {
          let se = b.createBufferSource(),
            ce = b.createBiquadFilter(),
            Me = b.createGain();
          ((se.buffer = A),
            (ce.type = "bandpass"),
            (ce.frequency.value = 7e3),
            (ce.Q.value = 1.2),
            Me.gain.setValueAtTime(te, D),
            Me.gain.exponentialRampToValueAtTime(0.001, D + 0.06),
            se.connect(ce),
            ce.connect(Me),
            Me.connect(M),
            se.start(D),
            se.stop(D + 0.08),
            (se.onended = () => {
              (se.disconnect(), ce.disconnect(), Me.disconnect());
            }));
        },
        pe = (D) => {
          let te = b.createOscillator(),
            se = b.createOscillator(),
            ce = b.createGain(),
            Me = b.createBiquadFilter(),
            De = b.createGain();
          ((te.type = "sawtooth"),
            te.frequency.setValueAtTime(120, D),
            te.frequency.linearRampToValueAtTime(95, D + 0.22),
            (se.frequency.value = 28),
            (ce.gain.value = 0.5),
            (Me.type = "lowpass"),
            (Me.frequency.value = 700),
            De.gain.setValueAtTime(0.35, D),
            De.gain.exponentialRampToValueAtTime(0.001, D + 0.24),
            se.connect(ce),
            ce.connect(De.gain),
            te.connect(Me),
            Me.connect(De),
            De.connect(M),
            te.start(D),
            se.start(D),
            te.stop(D + 0.26),
            se.stop(D + 0.26),
            (te.onended = () => {
              (te.disconnect(),
                se.disconnect(),
                ce.disconnect(),
                Me.disconnect(),
                De.disconnect());
            }));
        },
        P = [
          69,
          null,
          72,
          74,
          76,
          null,
          74,
          72,
          69,
          null,
          67,
          69,
          72,
          null,
          null,
          69,
          76,
          null,
          79,
          76,
          74,
          null,
          72,
          74,
          76,
          74,
          72,
          null,
          69,
          null,
          67,
          null,
        ],
        ee = [45, 41, 43, 40],
        Y = 0.135,
        V = 0,
        G = b.currentTime + 0.06,
        Re = () => {
          for (; G < b.currentTime + 0.25;) {
            let D = V % 16,
              te = Math.floor(V / 16),
              se = P[V % 32];
            (se !== null &&
              (X(oe(se), G, 0.32, 0.5, "sine"),
              X(oe(se) * 4, G, 0.06, 0.12, "sine")),
              V % 64 >= 32 &&
                D % 4 === 2 &&
                X(oe(P[(V + 3) % 32] ?? 81) * 2, G, 0.18, 0.12, "triangle"));
            let ce = ee[te % 4];
            ((D === 0 || D === 6 || D === 8 || D === 14) &&
              X(oe(ce) * 2, G, 0.4, 0.75, "sine", oe(ce)),
              D % 2 === 0 ? q(G, D % 4 === 0 ? 0.14 : 0.08) : q(G, 0.04),
              (D === 3 || D === 7 || D === 11 || D === 12) &&
                X(
                  D === 12 ? 330 : 250,
                  G,
                  0.12,
                  0.35,
                  "sine",
                  D === 12 ? 220 : 170,
                ),
              D === 10 && te % 2 === 1 && pe(G),
              D === 4 &&
                te % 4 === 3 &&
                (X(2400, G, 0.08, 0.06, "sine", 3400),
                X(2600, G + 0.1, 0.08, 0.05, "sine", 3600)),
              D === 0 && X(oe(ce + 12), G, 0.9, 0.12, "triangle"),
              D === 0 && X(oe(ce + 19), G, 0.9, 0.08, "triangle"),
              V++,
              (G += Y));
          }
        };
      Re();
      let rt = window.setInterval(Re, 60);
      return () => {
        (window.clearInterval(rt), M.disconnect());
      };
    }, [z.id, s, x]),
    (0, p.useEffect)(() => {
      if (!C) return;
      let b = setTimeout(() => B(""), 4500);
      return () => clearTimeout(b);
    }, [C]));
  let Rs = () => {
      he(!0);
      let b = document.documentElement;
      document.fullscreenEnabled &&
        b.requestFullscreen &&
        b
          .requestFullscreen({ navigationUI: "hide" })
          .then(() => {
            Ie.current = !0;
          })
          .catch(() => {});
    },
    Ri = () => {
      (he(!1),
        document.fullscreenElement &&
          document.exitFullscreen &&
          document.exitFullscreen().catch(() => {}),
        (Ie.current = !1));
    },
    Pi = () => (_ ? Ri() : Rs());
  ((0, p.useEffect)(() => {
    let b = () => {
      !document.fullscreenElement && Ie.current && ((Ie.current = !1), he(!1));
    };
    return (
      document.addEventListener("fullscreenchange", b),
      () => document.removeEventListener("fullscreenchange", b)
    );
  }, []),
    (0, p.useEffect)(() => {
      let b = document.documentElement;
      b.classList.toggle("crossy-fullscreen", _);
      let M = (A) => {
        document.querySelector('[role="dialog"]') ||
          (A.key === "Escape" && _ && !document.fullscreenElement && he(!1),
          A.repeat ||
            A.key.toLowerCase() !== "f" ||
            A.ctrlKey ||
            A.metaKey ||
            A.altKey ||
            (A.preventDefault(),
            _
              ? (he(!1),
                document.fullscreenElement &&
                  document.exitFullscreen().catch(() => {}),
                (Ie.current = !1))
              : Rs()));
      };
      return (
        window.addEventListener("keydown", M),
        () => {
          (window.removeEventListener("keydown", M),
            b.classList.remove("crossy-fullscreen"));
        }
      );
    }, [_]));
  let Ps = () => {
      f &&
        (ve.current?.reset(),
        r("playing"),
        (J.current = "playing"),
        N(0),
        k(""),
        B(""),
        qe());
    },
    xt = () => {
      let b = J.current === "playing" ? "paused" : "playing";
      (ve.current && (ve.current.mode = b), (J.current = b), r(b));
    },
    Ve = (b, M) => {
      ve.current?.move(b, M) && qe();
    },
    Gt = (b) => {
      ke[b].at > a ||
        CL.isLocked(ke[b].id) ||
        ((J.current === "playing" || J.current === "paused") && Ye(be.current),
        cmSetOpen(null),
        cmSetPv(null),
        t(b),
        b !== e && (r("ready"), (J.current = "ready"), o(0), N(0)));
    },
    cmSelect = (en) => {
      if (!en || CL.isLocked(en.key)) return;
      if (en.kind === "lane") {
        if (en.world.at > a) return;
        en.mapId === "chicken" && LfSetChar(en.key === "luffy" ? "luffy" : "chicken");
        Gt(en.index);
      } else {
        ((J.current === "playing" || J.current === "paused") && Ye(be.current),
          ve.current && (ve.current.mode = "ready"),
          r("ready"),
          (J.current = "ready"),
          o(0),
          N(0),
          cmSetOpen(en.key));
      }
      (cmSetPv(null), CM.save(en.key), setTimeout(CM.scrollToStage, 60));
    },
    Ns = () => {
      (J.current === "playing" &&
        ((ve.current.mode = "paused"), r("paused"), (J.current = "paused")),
        I(!0));
    },
    zs = () => {
      (F("characters"),
        document
          .getElementById("characters")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }));
    },
    As = () => {
      (Pe("opening"), Ft("gift"), setTimeout(() => Pe("revealed"), 1100));
    },
    Ni = async () => {
      (st(""), Pe("claiming"));
      try {
        let b = await fetch(LfC ? "/api/gift?world=chicken" : "/api/gift", {
            method: "POST",
          }),
          M = await b.json().catch(() => ({}));
        if (b.status === 409) {
          (LfC ? LfSetClaimed(!0) : Ee(!0), Pe("already"));
          return;
        }
        if (!b.ok) throw Error("claim");
        (LfC ? (LfSetClaimed(!0), LfSetChar("luffy")) : (Ee(!0), we("king")),
          Pe("claimed"),
          Ft("powerup"));
      } catch {
        (st("The gift couldn't be claimed right now. Try again in a moment."),
          Pe("revealed"));
      }
    },
    Bt = (b) => {
      (tt(!1), b && J.current === "paused" && xt());
    },
    Os = (0, n.jsxs)(n.Fragment, {
      children: [
        z.id === "bram" && (0,n.jsxs)("button", {
          className: "skill-bram", disabled: s !== "playing" || l.flight > 0,
          onClick: () => { ve.current?.activate("flight") && qe(); },
          children: [(0,n.jsx)(Je,{size:18}), (0,n.jsxs)("span",{children:[
            (0,n.jsx)("strong",{children:"Pauzebel · Q"}),
            (0,n.jsx)("small",{children:l.flight > 0 ? `${l.flight}s herladen` : "Alle bureaus en events staan 3s stil · 14s herladen"})
          ]})]
        }),
        z.id === "lewis" && (0,n.jsxs)("button", {
          className: "skill-lewis", disabled: s !== "playing" || l.flight > 0,
          onClick: () => { ve.current?.activate("flight") && qe(); },
          children: [(0,n.jsx)(Je,{size:18}), (0,n.jsxs)("span",{children:[
            (0,n.jsx)("strong",{children:"Garganta · Q"}),
            (0,n.jsx)("small",{children:l.flight > 0 ? `${l.flight}s herladen` : "Stap 4 rijen vooruit door je eigen garganta · bij een open map-garganta reis je erdoorheen · 12s herladen"})
          ]})]
        }),
        z.id === "glitch" && (0,n.jsxs)("button", {
          className: "skill-glitch", disabled: s !== "playing" || l.flight > 0,
          onClick: () => { ve.current?.activate("flight") && qe(); },
          children: [(0,n.jsx)(Je,{size:18}), (0,n.jsxs)("span",{children:[
            (0,n.jsx)("strong",{children:"Fase-glitch · Q"}),
            (0,n.jsx)("small",{children:l.flight > 0 ? `${l.flight}s herladen` : "2,5s ontastbaar: door datapakketten, events, het datalek en firewall-muren · 12s herladen"})
          ]})]
        }),
        z.id === "missha" && (0,n.jsxs)("button", {
          className: "skill-missha", disabled: s !== "playing" || l.flight > 0,
          onClick: () => { ve.current?.activate("flight") && qe(); },
          children: [(0,n.jsx)(Je,{size:18}), (0,n.jsxs)("span",{children:[
            (0,n.jsx)("strong",{children:"Gum · Q"}),
            (0,n.jsx)("small",{children:l.flight > 0 ? `${l.flight}s herladen` : "Gumt objecten, krabbelmuren en potloden vlak voor Missha weg, de hele ronde · 9s herladen"})
          ]})]
        }),
        z.id === "abby" && (0,n.jsxs)("div", { className: "abby-skin-controls", children: [
          (0,n.jsx)("button", {disabled:s !== "playing", onClick:()=>{ve.current?.activate("skin");qe();}, children: `Skin-skill · R${ve.current?.abbySkinCooldown > 0 ? ' · '+Math.ceil(ve.current.abbySkinCooldown)+'s' : ''}`}),
          (0,n.jsx)("small", {children:"IJsnova: 6 s bevriezen · 22 s herladen. Stormschild: terugduwen + 3 s bescherming · 18 s herladen."})
        ]}),
        z.id === "abby" && (0,n.jsxs)("button", {
          className: "skill-abby", disabled: s !== "playing" || l.flight > 0,
          onClick: () => { ve.current?.activate("flight") && qe(); },
          children: [(0,n.jsx)(Je,{size:18}), (0,n.jsxs)("span",{children:[
            (0,n.jsx)("strong",{children:"Grijphand · Q"}),
            (0,n.jsx)("small",{children:l.flight > 0 ? `${l.flight}s herladen` : "Zwiep 4–6 rijen vooruit (stijgt per level), richt zelf om kratten heen · 12→8s"})
          ]})]
        }),
        LfL &&
          (0, n.jsxs)("button", {
            className: "skill-luffy",
            disabled: s !== "playing" || l.flight > 0,
            onClick: () => {
              ve.current?.activate("flight") && qe();
            },
            children: [
              (0, n.jsx)(Je, { size: 18 }),
              (0, n.jsxs)("span", {
                children: [
                  (0, n.jsx)("strong", { children: "Gum-Gum Pistol \xB7 Q" }),
                  (0, n.jsx)("small", {
                    children:
                      l.flight > 0
                        ? `${l.flight}s recharge`
                        : "Stretch-punch one car or object in the next 4 rows \xB7 20s",
                  }),
                ],
              }),
            ],
          }),
        z.id === "frog" &&
          (0, n.jsxs)("button", {
            className: "skill-frog",
            disabled: s !== "playing" || l.flight > 0,
            onClick: () => {
              ve.current?.activate("flight") && qe();
            },
            children: [
              (0, n.jsx)(Je, { size: 18 }),
              (0, n.jsxs)("span", {
                children: [
                  (0, n.jsx)("strong", { children: "Lily Leap \xB7 Q" }),
                  (0, n.jsx)("small", {
                    children:
                      l.flight > 0
                        ? `${l.flight}s recharge`
                        : "Leap 3 rows over anything \xB7 lily pad on water \xB7 10s",
                  }),
                ],
              }),
            ],
          }),
        (z.id === "dragon" || z.id === "nova") &&
          (0, n.jsxs)("button", {
            disabled: s !== "playing" || (z.id !== "nova" && l.flight > 0),
            onClick: () => {
              ve.current?.activate("flight") && (z.id === "nova" ? Es() : qe());
            },
            children: [
              (0, n.jsx)(Je, { size: 18 }),
              (0, n.jsxs)("span", {
                children: [
                  (0, n.jsx)("strong", {
                    children:
                      z.id === "nova"
                        ? "Starlight Laser \xB7 Q"
                        : "Dragon Flight \xB7 Q",
                  }),
                  (0, n.jsx)("small", {
                    children:
                      z.id === "nova"
                        ? je
                          ? `Tier ${fe.t} \xB7 every hit makes your lasers stronger`
                          : "Unlocks in space at 50 m"
                        : l.flight > 0
                          ? `${l.flight}s recharge`
                          : "Fly over water & moving hazards for 3s \xB7 15s recharge",
                  }),
                ],
              }),
            ],
          }),
        (0, n.jsxs)("button", {
          disabled:
            s !== "playing" || (z.id !== "nova" && z.id !== "bram" && z.id !== "abby" && z.id !== "lewis" && z.id !== "glitch" && z.id !== "missha" && i < 150) || l.shield > 0,
          className: z.id === "lewis" ? "skill-lewis-gum" : z.id === "glitch" ? "skill-glitch-lag" : z.id === "missha" ? "skill-missha-draw" : void 0,
          onClick: () => {
            ve.current?.activate("shield") && qe();
          },
          children: [
            (0, n.jsx)(ts, { size: 18 }),
            (0, n.jsxs)("span", {
              children: [
                (0, n.jsx)("strong", {
                  children:
                    z.id === "bram" ? "Skateboard · E" : z.id === "abby" ? "Piepspeeltje · E" : z.id === "lewis" ? "Creator-gum · E" : z.id === "glitch" ? "Lag-spike · E" : z.id === "missha" ? "Tekenen · E" : z.id === "nova"
                      ? "Sakura Pulse \xB7 E"
                      : "Epic Aegis \xB7 E",
                }),
                (0, n.jsx)("small", {
                  children:
                    i < 150 && z.id !== "nova" && z.id !== "bram" && z.id !== "abby" && z.id !== "lewis" && z.id !== "glitch" && z.id !== "missha"
                      ? "Reach 150 m this run to activate"
                      : l.shield > 0
                        ? (z.id === "bram" || z.id === "abby" || z.id === "lewis" || z.id === "glitch" || z.id === "missha" ? `${l.shield}s herladen` : `${l.shield}s recharge`)
                        : z.id === "lewis" ? "Gumt alle rollende obstakels rond Lewis weg, stopt een event · 2s beschermd · 16s herladen" : z.id === "glitch" ? "De hele server hapert 4s: pakketten, platforms en events op 25% snelheid · 16s herladen" : z.id === "missha" ? "Tekent een brug over de inktrivier of een muur die potloden tegenhoudt · blijft de hele ronde · 14s herladen" : z.id === "bram" ? "Sjees 3 rijen vooruit, onkwetsbaar tijdens de rit · 10s herladen" : z.id === "abby" ? "Leidt je achtervolger af, tot 4,5s veilig · Lv 3 blaast karren weg · 16→12s" : z.id === "nova"
                          ? "Clear nearby hazards + 4s barrier \xB7 30s cooldown"
                          : "Block road hazards & traps for 4s \xB7 18s recharge",
                }),
              ],
            }),
          ],
        }),
        z.id === "abby" && (0,n.jsxs)("button", {
          className: "skill-abby-flash", disabled: s !== "playing",
          onClick: () => { ve.current?.activate("flash") && qe(); },
          children: [(0,n.jsx)(Je,{size:18}), (0,n.jsxs)("span",{children:[
            (0,n.jsx)("strong",{children:"Flitslamp · T"}),
            (0,n.jsx)("small",{children:"Verblindt je achtervolger + 5s extra opdrachttijd · vanaf 50 m · 25→18s"})
          ]})]
        }),
      ],
    });
  return (0, n.jsxs)("div", {
    className: "app-shell",
    children: [
      LfFx &&
        (0, n.jsxs)(
          "div",
          {
            className: `egg-found ${LfC ? "egg-found-farm" : "egg-found-swamp"}`,
            role: "status",
            children: [
              (0, n.jsx)("span", { className: "egg-found-rays" }),
              (0, n.jsx)("span", { className: "egg-found-ring" }),
              (0, n.jsx)("span", {
                className: "egg-found-ring egg-found-ring-2",
              }),
              (0, n.jsx)("div", {
                className: "egg-found-confetti",
                "aria-hidden": "true",
                children: Array.from({ length: 40 }, (b, M) =>
                  (0, n.jsx)(
                    "i",
                    {
                      style: {
                        "--i": M,
                        "--x": `${((M * 37) % 100) - 50}`,
                        "--r": `${(M * 53) % 360}deg`,
                      },
                    },
                    M,
                  ),
                ),
              }),
              (0, n.jsxs)("div", {
                className: "egg-found-gift",
                "aria-hidden": "true",
                children: [
                  (0, n.jsxs)("span", {
                    className: "gift-lid",
                    children: [
                      (0, n.jsx)("b", { className: "gift-bow-l" }),
                      (0, n.jsx)("b", { className: "gift-bow-r" }),
                    ],
                  }),
                  (0, n.jsx)("span", { className: "gift-body" }),
                  LfC && (0, n.jsx)("span", { className: "egg-found-hat" }),
                ],
              }),
              (0, n.jsx)("strong", {
                className: "egg-found-title",
                children: "EASTER EGG FOUND!",
              }),
              (0, n.jsx)("span", {
                className: "egg-found-sub",
                children: LfC
                  ? "A straw hat is peeking out of the present\u2026"
                  : "Something royal is rustling inside\u2026",
              }),
            ],
          },
          LfFx,
        ),
      (0, n.jsxs)("header", {
        className: "site-header",
        children: [
          (0, n.jsxs)("a", {
            className: "brand",
            href: "/",
            target: "_top",
            "aria-label": "Teken AI home",
            children: [
              (0, n.jsx)("span", {
                className: "brand-icon",
                children: (0, n.jsx)(pt, { world: ke[0] }),
              }),
              (0, n.jsxs)("span", {
                children: [
                  "CROSSY",
                  (0, n.jsxs)("span", {
                    className: "brand-second",
                    children: [
                      "WORLDS",
                      (0, n.jsx)("span", {
                        className: "brand-dot",
                        children: ".",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          (0, n.jsxs)("nav", {
            "aria-label": "Main navigation",
            children: [
              (0, n.jsxs)("button", {
                className: Z === "game" ? "nav-active" : "",
                onClick: () => {
                  (F("game"),
                    document
                      .getElementById("game")
                      ?.scrollIntoView({ behavior: "smooth" }));
                },
                children: [(0, n.jsx)(Sr, { size: 17 }), " Play"],
              }),
              (0, n.jsxs)("button", {
                className: Z === "characters" ? "nav-active" : "",
                onClick: zs,
                children: [
                  (0, n.jsx)(Mr, { size: 17 }),
                  " Characters ",
                  (0, n.jsx)("span", { className: "nav-count", children: String(ke.length + 1) }),
                ],
              }),
            ],
          }),
          (0, n.jsxs)("div", {
            className: "header-actions",
            children: [
              (0, n.jsxs)("div", {
                className: "header-record",
                children: [
                  (0, n.jsx)(Tr, { size: 17 }),
                  (0, n.jsx)("span", { children: "YOUR BEST" }),
                  (0, n.jsx)("strong", { children: f ? a : "\u2014" }),
                ],
              }),
              (0, n.jsx)("span", { className: "header-separator" }),
              (0, n.jsx)("button", {
                className: "icon-button",
                "aria-label": x ? "Mute sound" : "Enable sound",
                onClick: () => y(!x),
                children: x
                  ? (0, n.jsx)(Er, { size: 20 })
                  : (0, n.jsx)(Rr, { size: 20 }),
              }),
              (0, n.jsx)("button", {
                className: "icon-button",
                "aria-label": "How to play",
                onClick: Ns,
                children: (0, n.jsx)(jr, { size: 20 }),
              }),
            ],
          }),
        ],
      }),
      (0, n.jsxs)("main", {
        children: [
          (0, n.jsxs)("section", {
            className: "page-heading",
            id: "game",
            children: [
              (0, n.jsxs)("div", {
                children: [
                  (0, n.jsxs)("div", {
                    className: "eyebrow",
                    children: [
                      (0, n.jsx)("span", { className: "status-dot" }),
                      " SMALL HOP. BIG ADVENTURE.",
                    ],
                  }),
                  (0, n.jsxs)("h1", {
                    children: [
                      "A new world.",
                      (0, n.jsx)("br", { className: "mobile-break" }),
                      " With every hop.",
                    ],
                  }),
                  (0, n.jsx)("p", {
                    children:
                      "Choose your character, explore your world, and see how far you can go.",
                  }),
                ],
              }),
              (0, n.jsxs)("div", {
                className: "heading-stamp",
                children: [
                  (0, n.jsxs)("span", { children: [ke.length, " WORLDS"] }),
                  (0, n.jsxs)("span", {
                    children: ["ONE MISSION ", (0, n.jsx)(Ae, { size: 17 })],
                  }),
                ],
              }),
            ],
          }),
          (0, n.jsxs)("div", {
            className: `game-layout${cmEntry ? " cm-open-selected" : ""}`,
            children: [
              (0, n.jsxs)("section", {
                className: `game-stage ${i >= (z.id === "dragon" ? 20 : 50) && s !== "ready" ? "hard-mode" : ""}${_ ? " stage-fullscreen" : ""}`,
                "aria-label": "Crossy Worlds game board",
                children: [
                  (0, n.jsx)("canvas", {
                    ref: ie,
                    "aria-label": `${z.world}. Use the arrow keys or the buttons below the game board.`,
                  }),
                  (0, n.jsx)("div", { className: "stage-vignette" }),
                  cmEntry &&
                    (0, n.jsx)(CM.OpenStage, {
                      entry: cmEntry,
                      onStart: () => CM.startOpen(cmOpen),
                      onBrowse: () => (cmSetPv(cmOpen), zs()),
                    }),
                  (0, n.jsxs)("div", {
                    className: "stage-top",
                    children: [
                      (0, n.jsxs)("div", {
                        className: "distance",
                        children: [
                          (0, n.jsx)("span", { children: "DISTANCE" }),
                          (0, n.jsxs)("strong", {
                            children: [
                              String(i).padStart(3, "0"),
                              (0, n.jsx)("small", { children: "m" }),
                            ],
                          }),
                        ],
                      }),
                      (0, n.jsxs)("div", {
                        className: "world-badge",
                        children: [
                          (0, n.jsx)("span", { className: "status-dot" }),
                          je ? "Nova \xB7 Starflight" : z.world,
                          s === "playing" &&
                            (0, n.jsx)("button", {
                              "aria-label": "Pause",
                              onClick: xt,
                              children: (0, n.jsx)(es, { size: 17 }),
                            }),
                          (0, n.jsxs)("button", {
                            className: "fullscreen-toggle",
                            "aria-label": _
                              ? "Exit full screen (F)"
                              : "Play full screen (F)",
                            "aria-pressed": _,
                            title: _ ? "Normal size (F)" : "Full screen (F)",
                            onClick: Pi,
                            children: [
                              _
                                ? (0, n.jsx)(ma, { size: 17 })
                                : (0, n.jsx)(ua, { size: 17 }),
                              (0, n.jsx)("span", {
                                children: _ ? "NORMAL SIZE" : "FULL SCREEN",
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                  i >= (z.id === "dragon" ? 20 : 50) &&
                    s !== "ready" &&
                    (0, n.jsxs)("div", {
                      className: "hard-badge",
                      children: [
                        (0, n.jsx)(ts, { size: 13, fill: "currentColor" }),
                        " ",
                        je ? "STARFLIGHT \xB7 WIDE LANE" : "OVERDRIVE",
                        " \xB7",
                        " ",
                        z.id === "dragon" ? "20+" : "50+",
                      ],
                    }),
                  je &&
                    s !== "ready" &&
                    (0, n.jsxs)(
                      "div",
                      {
                        className: `laser-meter laser-tier-${fe.t}`,
                        "aria-label": `Laser tier ${fe.t}, ${fe.p} hits`,
                        children: [
                          (0, n.jsx)(
                            "span",
                            { className: "laser-meter-burst" },
                            fe.k,
                          ),
                          (0, n.jsxs)("div", {
                            className: "laser-meter-top",
                            children: [
                              (0, n.jsx)("span", { children: "LASER POWER" }),
                              (0, n.jsxs)("strong", {
                                children: [
                                  "TIER ",
                                  [
                                    "",
                                    "I",
                                    "II",
                                    "III",
                                    "IV",
                                    "V",
                                    "VI",
                                    "VII",
                                  ][fe.t],
                                ],
                              }),
                            ],
                          }),
                          (0, n.jsx)("div", {
                            className: "laser-meter-name",
                            children: [
                              "",
                              "Starlight",
                              "Twin Star",
                              "Nova Burst",
                              "Supernova",
                              "Galaxy Ray",
                              "Cosmic Storm",
                              "Infinity",
                            ][fe.t],
                          }),
                          (0, n.jsx)("div", {
                            className: "laser-meter-track",
                            children: (0, n.jsx)("i", {
                              style: {
                                width: `${fe.t >= 7 ? 100 : (fe.p % 5) * 20}%`,
                              },
                            }),
                          }),
                          (0, n.jsx)("div", {
                            className: "laser-meter-pips",
                            children: Array.from({ length: 7 }, (b, M) =>
                              (0, n.jsx)(
                                "b",
                                { className: M < fe.t ? "on" : "" },
                                M,
                              ),
                            ),
                          }),
                          (0, n.jsxs)("small", {
                            children: [
                              fe.p,
                              " hits \xB7 ",
                              fe.t >= 7
                                ? "MAX POWER"
                                : `${5 - (fe.p % 5)} to next tier`,
                            ],
                          }),
                        ],
                      },
                      "laser-meter",
                    ),
                  v > 0 &&
                    s === "playing" &&
                    (0, n.jsxs)("div", {
                      className: "eagle-warning",
                      role: "alert",
                      children: [
                        (0, n.jsx)(Qt, { size: 19 }),
                        " Keep moving! The eagle arrives in",
                        " ",
                        v,
                        "\u2026",
                      ],
                    }),
                  C &&
                    !$ &&
                    (0, n.jsxs)("div", {
                      className: "game-notice",
                      role: "status",
                      children: [(0, n.jsx)(Je, { size: 18 }), C],
                    }),
                  s === "ready" &&
                    !cmEntry &&
                    (0, n.jsxs)("div", {
                      className: "start-overlay",
                      children: [
                        (0, n.jsx)("span", {
                          className: "stage-tag",
                          children: "YOUR ADVENTURE STARTS HERE",
                        }),
                        z.id === "abby" && (0,n.jsxs)("div", { className: "abby-skin-controls", children: [
          (0,n.jsx)("label", {children: "Abby’s outfit", htmlFor: "abby-outfit"}),
          (0,n.jsxs)("select", { id: "abby-outfit", defaultValue: ve.current?.abbySkin || "classic", onChange: (event) => { if (J.current === "ready" && ve.current) ve.current.abbySkin = event.target.value; qe(); }, children: [
            (0,n.jsx)("option", {value:"classic",children:"Klassieke Abby"}),
            (0,n.jsx)("option", {value:"ice",children:"IJs-Abby · IJsnova"}),
            (0,n.jsx)("option", {value:"storm",children:"Storm-Abby · Stormschild"})
          ]}),
                          (0,n.jsx)("small", {children: "Kies je skin voordat je begint. Deze blijft tijdens het spelen hetzelfde."})
                        ]}),
                        (0, n.jsxs)("button", {
                          className: "primary-button",
                          onClick: Ps,
                          disabled: !f,
                          children: [
                            (0, n.jsx)(Cr, { size: 18, fill: "currentColor" }),
                            f
                              ? "Start your adventure"
                              : "Loading your best\u2026",
                            (0, n.jsx)(Ae, { size: 18 }),
                          ],
                        }),
                        (0, n.jsx)("p", { children: "Press Space to start" }),
                      ],
                    }),
                  s === "paused" &&
                    !$ &&
                    (0, n.jsxs)("div", {
                      className: "game-cover",
                      children: [
                        (0, n.jsx)("div", {
                          className: "cover-symbol",
                          children: (0, n.jsx)(es, {}),
                        }),
                        (0, n.jsx)("h2", { children: "Take a breather." }),
                        (0, n.jsx)("p", {
                          children: "Your adventure is waiting.",
                        }),
                        !cmEntry &&
                          (0, n.jsx)(CL.GrabIcon, { world: z, onOpen: () => glSetOpen(z.id) }),
                        (0, n.jsxs)("button", {
                          className: "primary-button",
                          onClick: xt,
                          children: [
                            (0, n.jsx)(Cr, { size: 18 }),
                            " Resume game",
                          ],
                        }),
                      ],
                    }),
                  s === "over" &&
                    (0, n.jsxs)("div", {
                      className: "game-cover",
                      children: [
                        (0, n.jsx)("div", {
                          className: "cover-symbol",
                          children: S.toLowerCase().includes("eagle")
                            ? (0, n.jsx)(Qt, {})
                            : (0, n.jsx)(ca, {}),
                        }),
                        (0, n.jsx)("span", {
                          className: "eyebrow",
                          children: "NICE HOPS!",
                        }),
                        (0, n.jsxs)("h2", {
                          children: [i, " meters of adventure."],
                        }),
                        (0, n.jsx)("p", { children: S }),
                        (0, n.jsxs)("div", {
                          className: "result-record",
                          children: [
                            (0, n.jsx)(Tr, { size: 16 }),
                            " Personal best: ",
                            a,
                            " m",
                          ],
                        }),
                        !cmEntry &&
                          (0, n.jsx)(CL.GrabIcon, { world: z, onOpen: () => glSetOpen(z.id) }),
                        (0, n.jsxs)("button", {
                          className: "primary-button",
                          onClick: Ps,
                          children: [
                            (0, n.jsx)(ya, { size: 18 }),
                            " Play again",
                            (0, n.jsx)(Ae, { size: 18 }),
                          ],
                        }),
                        (0, n.jsxs)("button", {
                          className: "text-button",
                          onClick: zs,
                          children: [
                            "Choose another character ",
                            (0, n.jsx)(ia, { size: 15 }),
                          ],
                        }),
                      ],
                    }),
                  _ &&
                    (0, n.jsxs)("div", {
                      className: "fullscreen-controls",
                      children: [
                        (0, n.jsx)("div", {
                          className: "fullscreen-skills",
                          "aria-label": "Character skills",
                          children: Os,
                        }),
                        (0, n.jsxs)("div", {
                          className: "fullscreen-pad",
                          "aria-label": "Movement controls",
                          children: [
                            (0, n.jsx)("button", {
                              onClick: () => Ve(0, 1),
                              "aria-label": "Forward",
                              children: (0, n.jsx)(kr, {}),
                            }),
                            (0, n.jsx)("button", {
                              onClick: () => Ve(-1, 0),
                              "aria-label": "Left",
                              children: (0, n.jsx)(wr, {}),
                            }),
                            (0, n.jsx)("button", {
                              onClick: () => Ve(0, -1),
                              "aria-label": "Backward",
                              children: (0, n.jsx)(vr, {}),
                            }),
                            (0, n.jsx)("button", {
                              onClick: () => Ve(1, 0),
                              "aria-label": "Right",
                              children: (0, n.jsx)(Zt, {}),
                            }),
                          ],
                        }),
                      ],
                    }),
                  (0, n.jsxs)("div", {
                    className: "stage-footer",
                    children: [
                      (0, n.jsxs)("span", {
                        children: [
                          (0, n.jsx)("span", { className: "live-dot" }),
                          s === "playing"
                            ? "PLAYING"
                            : s === "paused"
                              ? "PAUSED"
                              : s === "over"
                                ? "ADVENTURE OVER"
                                : "READY TO HOP",
                        ],
                      }),
                      (0, n.jsxs)("span", {
                        children: [
                          "MAP ",
                          String(e + 1).padStart(2, "0"),
                          " / 07",
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              (0, n.jsxs)("aside", {
                className: `character-panel${cmEntry ? " cm-open" : ""}`,
                style: cmEntry
                  ? { "--world-color": cmEntry.color, "--world-dark": "#1d1b2b" }
                  : { "--world-color": z.color, "--world-dark": z.dark },
                children: [
                  cmEntry &&
                    (0, n.jsx)(CM.OpenAside, {
                      entry: cmEntry,
                      onStart: () => CM.startOpen(cmOpen),
                    }),
                  (0, n.jsxs)("div", {
                    className: "panel-top",
                    children: [
                      (0, n.jsx)("span", {
                        className: "eyebrow",
                        children: "YOUR CHARACTER",
                      }),
                      (0, n.jsxs)("span", {
                        className: `rarity ${e === 6 ? "legendary" : ""}`,
                        children: [
                          e === 6
                            ? (0, n.jsx)(Je, { size: 11 })
                            : (0, n.jsx)("span", { className: "tiny-square" }),
                          z.limited
                            ? "LIMITED EDITION"
                            : e === 6
                              ? "LEGENDARY"
                              : z.at === 0
                                ? "STARTER"
                                : "UNLOCKED",
                        ],
                      }),
                    ],
                  }),
                  (0, n.jsxs)("div", {
                    className: LfL
                      ? "character-portrait skin-luffy"
                      : z.id === "frog" && ye === "king"
                        ? "character-portrait skin-king"
                        : "character-portrait",
                    children: [
                      z.id === "frog" &&
                        ye === "king" &&
                        (0, n.jsxs)("span", {
                          className: "king-fx",
                          "aria-hidden": "true",
                          children: [
                            (0, n.jsx)("b", { className: "king-crown" }),
                            (0, n.jsx)("i", {}),
                            (0, n.jsx)("i", {}),
                            (0, n.jsx)("i", {}),
                            (0, n.jsx)("i", {}),
                            (0, n.jsx)("i", {}),
                          ],
                        }),
                      (0, n.jsx)("div", { className: "portrait-orbit" }),
                      (0, n.jsx)("span", {
                        className: "pixel-spark spark-one",
                      }),
                      (0, n.jsx)("span", {
                        className: "pixel-spark spark-two",
                      }),
                      (0, n.jsx)(pt, { world: LfL ? Lf_W : z }),
                      (0, n.jsx)("span", { className: "portrait-ground" }),
                    ],
                  }),
                  (0, n.jsxs)("div", {
                    className: "character-heading",
                    children: [
                      (0, n.jsx)("h2", { children: LfL ? "Luffy" : z.name }),
                      (0, n.jsx)("span", {
                        className: "selected-check",
                        children: (0, n.jsx)(Pt, { size: 15 }),
                      }),
                    ],
                  }),
                  (0, n.jsx)("p", {
                    className: "character-subtitle",
                    children: LfL ? Lf_W.subtitle : z.id === "abby" ? z.subtitle + (abbyHasTrophy() ? " 🏆 Gouden trofee behaald!" : " 🏆 Haal 500 m voor de gouden trofee!") : z.subtitle,
                  }),
                  (0, n.jsxs)("div", {
                    className: "world-info",
                    children: [
                      (0, n.jsx)("div", {
                        className: "world-info-icon",
                        children: (0, n.jsx)(ka, { size: 22 }),
                      }),
                      (0, n.jsxs)("div", {
                        children: [
                          (0, n.jsx)("span", { children: "YOUR WORLD" }),
                          (0, n.jsx)("strong", { children: z.world }),
                        ],
                      }),
                      (0, n.jsx)(Ae, { size: 18 }),
                    ],
                  }),
                  (0, n.jsxs)("div", {
                    className: "obstacle-info",
                    children: [
                      (0, n.jsx)("span", { children: "WATCH OUT FOR" }),
                      (0, n.jsx)("p", { children: z.obstacle }),
                      (0, n.jsx)("p", {
                        children:
                          z.id === "nova"
                            ? "50 m: launch into a much wider space lane! Meteors and space debris now rain down from above. Q: Starlight Laser \u2014 every hit powers it up (7 tiers). E: Sakura Pulse (30s)."
                            : z.id === "dragon"
                              ? "20 m: speed up. 50 m: pulsing cosmic rifts. Q: Dragon Flight."
                              : "110 m: pulsing world traps. Cross when the ring is quiet.",
                      }),
                      LfC &&
                        (0, n.jsxs)("div", {
                          className: "skin-picker skin-picker-farm",
                          children: [
                            (0, n.jsx)("span", { children: "FARM CHARACTERS" }),
                            (0, n.jsxs)("div", {
                              className: "skin-options",
                              children: [
                                (0, n.jsxs)("button", {
                                  className:
                                    LfChar !== "luffy" || LfClaimed !== !0
                                      ? "skin-option is-on"
                                      : "skin-option",
                                  "aria-pressed":
                                    LfChar !== "luffy" || LfClaimed !== !0,
                                  onClick: () => LfSetChar("chicken"),
                                  children: [
                                    (0, n.jsx)("i", {
                                      className: "skin-dot skin-dot-chicken",
                                    }),
                                    "Chicken",
                                  ],
                                }),
                                (0, n.jsxs)("button", {
                                  className: LfL
                                    ? "skin-option is-on skin-option-luffy"
                                    : "skin-option skin-option-luffy",
                                  "aria-pressed": LfL,
                                  disabled: LfClaimed !== !0,
                                  title:
                                    LfClaimed === !0
                                      ? "Play as Luffy"
                                      : "Find the secret gift hidden on the farm",
                                  onClick: () => LfSetChar("luffy"),
                                  children: [
                                    (0, n.jsx)("i", {
                                      className: "skin-dot skin-dot-luffy",
                                    }),
                                    LfClaimed === !0
                                      ? "Luffy"
                                      : "??? \xB7 Locked",
                                  ],
                                }),
                              ],
                            }),
                            (0, n.jsx)("small", {
                              children:
                                LfClaimed === !0
                                  ? "Luffy unlocked \u2014 press Q for Gum-Gum Pistol: stretch-punch the traffic out of your way."
                                  : "A wrapped gift with a straw hat on top is hidden on the farm\u2026 70% chance it appears each run.",
                            }),
                          ],
                        }),
                      LfL &&
                        (0, n.jsx)("p", {
                          children:
                            "Q: Gum-Gum Pistol \u2014 Luffy stretches his arm 4 rows ahead and knocks at most one car or object near your lane away. 20s recharge.",
                        }),
                      z.id === "frog" &&
                        (0, n.jsx)("p", {
                          children:
                            "Water crocodiles: only 1 in 4 is safe. Look for a golden saddle. Q: Lily Leap jumps 3 rows ahead.",
                        }),
                      z.id === "frog" &&
                        (0, n.jsxs)("div", {
                          className: "skin-picker",
                          children: [
                            (0, n.jsx)("span", { children: "FROG SKINS" }),
                            (0, n.jsxs)("div", {
                              className: "skin-options",
                              children: [
                                (0, n.jsxs)("button", {
                                  className:
                                    ye === "classic"
                                      ? "skin-option is-on"
                                      : "skin-option",
                                  "aria-pressed": ye === "classic",
                                  onClick: () => we("classic"),
                                  children: [
                                    (0, n.jsx)("i", {
                                      className: "skin-dot skin-dot-classic",
                                    }),
                                    "Classic",
                                  ],
                                }),
                                (0, n.jsxs)("button", {
                                  className:
                                    ye === "king"
                                      ? "skin-option is-on skin-option-king"
                                      : "skin-option skin-option-king",
                                  "aria-pressed": ye === "king",
                                  disabled: le !== !0,
                                  title:
                                    le === !0
                                      ? "Equip the Swamp King skin"
                                      : "Find the secret gift hidden in the swamp",
                                  onClick: () => we("king"),
                                  children: [
                                    (0, n.jsx)("i", {
                                      className: "skin-dot skin-dot-king",
                                    }),
                                    le === !0
                                      ? "Swamp King"
                                      : "??? \xB7 Locked",
                                  ],
                                }),
                              ],
                            }),
                            (0, n.jsx)("small", {
                              children:
                                le === !0
                                  ? "Swamp King claimed \u2014 crown, glowing spots and fireflies."
                                  : "A wrapped gift is hidden somewhere in the swamp\u2026 70% chance it appears each run. It can only be claimed once.",
                            }),
                          ],
                        }),
                    ],
                  }),
                  (0, n.jsx)("div", { className: "panel-divider" }),
                  bt
                    ? (0, n.jsxs)("div", {
                        className: "next-unlock",
                        children: [
                          (0, n.jsxs)("div", {
                            className: "next-unlock-top",
                            children: [
                              (0, n.jsxs)("span", {
                                children: [
                                  (0, n.jsx)(Jt, { size: 13 }),
                                  " NEXT UNLOCK",
                                ],
                              }),
                              (0, n.jsxs)("strong", {
                                children: [bt.at, " m"],
                              }),
                            ],
                          }),
                          (0, n.jsx)("div", {
                            className: "progress-track",
                            children: (0, n.jsx)("span", {
                              style: {
                                width: `${Math.min(100, (a / bt.at) * 100)}%`,
                              },
                            }),
                          }),
                          (0, n.jsxs)("p", {
                            children: [
                              "Just ",
                              (0, n.jsxs)("strong", {
                                children: [bt.at - a, " meters"],
                              }),
                              " until",
                              " ",
                              bt.name.toLowerCase(),
                              ".",
                            ],
                          }),
                        ],
                      })
                    : (0, n.jsxs)("div", {
                        className: "all-unlocked",
                        children: [
                          (0, n.jsx)(Je, { size: 18 }),
                          (0, n.jsx)("span", {
                            children: "All worlds are yours!",
                          }),
                        ],
                      }),
                ],
              }),
            ],
          }),
          (0, n.jsxs)("div", {
            className: "skill-bar",
            "aria-label": "Character skills",
            children: [
              !_ && Os,
              (0, n.jsx)("p", {
                children:
                  "Skills freeze while paused. Water, board edges and the eagle still defeat the shield.",
              }),
            ],
          }),
          (0, n.jsxs)("div", {
            className: "below-game",
            children: [
              (0, n.jsxs)("div", {
                className: "keyboard-help",
                children: [
                  (0, n.jsx)("span", { children: "HOW TO PLAY" }),
                  (0, n.jsxs)("div", {
                    className: "keycaps",
                    children: [
                      (0, n.jsx)("kbd", { children: "\u2190" }),
                      (0, n.jsx)("kbd", { children: "\u2191" }),
                      (0, n.jsx)("kbd", { children: "\u2193" }),
                      (0, n.jsx)("kbd", { children: "\u2192" }),
                    ],
                  }),
                  (0, n.jsx)("span", { children: "or WASD to hop" }),
                  (0, n.jsx)("span", { className: "control-divider" }),
                  (0, n.jsx)("kbd", {
                    className: "space-key",
                    children: "space",
                  }),
                  (0, n.jsx)("span", { children: "pause" }),
                ],
              }),
              (0, n.jsxs)("button", {
                className: "text-button",
                onClick: Ns,
                children: ["First time here? ", (0, n.jsx)(jr, { size: 15 })],
              }),
            ],
          }),
          (0, n.jsxs)("div", {
            className: "mobile-controls",
            "aria-label": "Movement controls",
            children: [
              (0, n.jsx)("button", {
                onClick: () => Ve(-1, 0),
                "aria-label": "Left",
                children: (0, n.jsx)(wr, {}),
              }),
              (0, n.jsxs)("div", {
                children: [
                  (0, n.jsx)("button", {
                    onClick: () => Ve(0, 1),
                    "aria-label": "Forward",
                    children: (0, n.jsx)(kr, {}),
                  }),
                  (0, n.jsx)("button", {
                    onClick: () => Ve(0, -1),
                    "aria-label": "Backward",
                    children: (0, n.jsx)(vr, {}),
                  }),
                ],
              }),
              (0, n.jsx)("button", {
                onClick: () => Ve(1, 0),
                "aria-label": "Right",
                children: (0, n.jsx)(Zt, {}),
              }),
              s === "playing" &&
                (0, n.jsx)("button", {
                  onClick: xt,
                  "aria-label": "Pause",
                  children: (0, n.jsx)(es, {}),
                }),
            ],
          }),
          u &&
            (0, n.jsxs)("div", {
              className: "save-error",
              role: "alert",
              children: [
                "Saving is temporarily unavailable. Keep this page open to keep your progress.",
                (0, n.jsx)("button", {
                  onClick: () => {
                    Ye(be.current);
                  },
                  children: "Try again",
                }),
              ],
            }),
          (0, n.jsxs)("section", {
            className: "characters-section",
            id: "characters",
            children: [
              (0, n.jsxs)("div", {
                className: "section-heading",
                children: [
                  (0, n.jsxs)("div", {
                    children: [
                      (0, n.jsx)("div", {
                        className: "eyebrow",
                        children: "NEW CHARACTER, NEW ADVENTURE",
                      }),
                      (0, n.jsxs)("h2", {
                        children: [
                          "Your little heroes",
                          (0, n.jsx)("span", { children: "." }),
                        ],
                      }),
                    ],
                  }),
                  (0, n.jsxs)("span", {
                    className: "collection-count",
                    children: [
                      (0, n.jsx)("span", {
                        children: ke.filter((b) => b.at <= a && !CL.isLocked(b.id)).length,
                      }),
                      " /",
                      " ",
                      ke.length,
                      "unlocked",
                    ],
                  }),
                ],
              }),
              (0, n.jsxs)("button", {
                className: "nova-feature",
                onClick: () => {
                  (cmSetPv("nova"),
                    document
                      .querySelector(".cm-carousel")
                      ?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
                },
                children: [
                  (0, n.jsx)(pt, { world: ke[7] }),
                  (0, n.jsxs)("span", {
                    children: [
                      (0, n.jsx)("small", {
                        children: "LIMITED EDITION \xB7 NEW HEROINE",
                      }),
                      (0, n.jsx)("strong", {
                        children: "Nova: Sakura to the stars",
                      }),
                      (0, n.jsx)("span", {
                        children:
                          "Anime skyport \u2192 spaceship at 50 m \xB7 Two unique skills \xB7 Original soundtrack",
                      }),
                    ],
                  }),
                  (0, n.jsx)(Ae, { size: 26 }),
                ],
              }),
              (0, n.jsx)(CM.Carousel, {
                entry: CM.get(cmPv) || CM.get(cmKey) || CM.get(z.id),
                selectedKey: cmKey,
                best: a,
                Art: pt,
                onSelect: cmSelect,
                onBrowse: cmSetPv,
                onPlay: () => (cmSetPv(null), CM.scrollToStage()),
              }),
            ],
          }),
          (0, n.jsx)(CL.CollectionSection, {
            best: a,
            onPick: (k) => {
              cmSetPv(k);
              document.querySelector(".cm-carousel")?.scrollIntoView({ behavior: "smooth", block: "center" });
            },
          }),
          glOpen &&
            (0, n.jsx)(CL.GrabbelMachine, {
              world: ke.find((w) => w.id === glOpen) || z,
              onClose: () => glSetOpen(null),
            }),
          (0, n.jsxs)("section", {
            className: "rules-strip",
            "aria-label": "Game rules",
            children: [
              (0, n.jsxs)("div", {
                children: [
                  (0, n.jsx)("span", {
                    className: "rule-icon",
                    children: (0, n.jsx)(ts, { size: 20 }),
                  }),
                  (0, n.jsxs)("div", {
                    children: [
                      (0, n.jsx)("strong", {
                        children: "50 m speeds up. Dragons: 20 m.",
                      }),
                      (0, n.jsx)("p", {
                        children: "More obstacles. Less time. More challenge.",
                      }),
                    ],
                  }),
                  (0, n.jsx)("span", {
                    className: "rule-number",
                    children: "01",
                  }),
                ],
              }),
              (0, n.jsxs)("div", {
                children: [
                  (0, n.jsx)("span", {
                    className: "rule-icon",
                    children: (0, n.jsx)(Qt, { size: 20 }),
                  }),
                  (0, n.jsxs)("div", {
                    children: [
                      (0, n.jsx)("strong", {
                        children: "Keep those feet moving.",
                      }),
                      (0, n.jsx)("p", {
                        children: "Keep moving or the eagle will catch you.",
                      }),
                    ],
                  }),
                  (0, n.jsx)("span", {
                    className: "rule-number",
                    children: "02",
                  }),
                ],
              }),
              (0, n.jsxs)("div", {
                children: [
                  (0, n.jsx)("span", {
                    className: "rule-icon",
                    children: (0, n.jsx)(Mr, { size: 20 }),
                  }),
                  (0, n.jsxs)("div", {
                    children: [
                      (0, n.jsx)("strong", {
                        children: "Every world is different.",
                      }),
                      (0, n.jsx)("p", {
                        children: "World traps at 110 m. Cosmic rifts at 50 m.",
                      }),
                    ],
                  }),
                  (0, n.jsx)("span", {
                    className: "rule-number",
                    children: "03",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, n.jsxs)("footer", {
        children: [
          (0, n.jsxs)("span", {
            className: "footer-brand",
            children: ["CROSSY WORLDS", (0, n.jsx)("span", { children: "." })],
          }),
          (0, n.jsx)("span", { children: "Keep hopping. Keep exploring." }),
          (0, n.jsxs)("span", {
            children: ["Made for the next hop ", (0, n.jsx)(Ae, { size: 14 })],
          }),
        ],
      }),
      (0, n.jsx)(Ms, {
        open: O,
        onOpenChange: I,
        children: (0, n.jsxs)(Ss, {
          className: "help-dialog",
          children: [
            (0, n.jsx)("div", {
              className: "modal-icon",
              children: (0, n.jsx)(Sr, { size: 28 }),
            }),
            (0, n.jsx)(Cs, { children: "One hop at a time." }),
            (0, n.jsx)(Ts, {
              children: "Discover every world in Crossy Worlds.",
            }),
            (0, n.jsxs)("div", {
              className: "help-rules",
              children: [
                (0, n.jsxs)("p", {
                  children: [
                    (0, n.jsx)("strong", { children: "01 \xB7 Hop forward" }),
                    "Use the arrow keys, WASD, or the buttons on your screen. Each new forward row counts as one meter; hopping back and forth adds no extra distance.",
                  ],
                }),
                (0, n.jsxs)("p", {
                  children: [
                    (0, n.jsx)("strong", { children: "02 \xB7 Look around" }),
                    "Dodge moving obstacles. Cross water on logs or your world\u2019s floating platforms. After 50 m, hazards move over twice as fast (20 m in the Star Realm). Only golden-saddled water crocodiles are safe: each has a 25% chance.",
                  ],
                }),
                (0, n.jsxs)("p", {
                  children: [
                    (0, n.jsx)("strong", { children: "03 \xB7 Keep moving" }),
                    "After 7 seconds without moving, the eagle catches you. From 50 m, you only have 5 seconds. A warning appears for the last 2 seconds. In the Star Realm, the shorter timer starts at 20 m.",
                  ],
                }),
                (0, n.jsxs)("p", {
                  children: [
                    (0, n.jsx)("strong", {
                      children: "04 \xB7 Unlock your heroes",
                    }),
                    "Reach 90, 110, 130, 150, and 200 m in a single run. Your personal best is saved for this browser. The cosmic dragon at 200 m is a special reward.",
                  ],
                }),
                (0, n.jsxs)("p", {
                  children: [
                    (0, n.jsx)("strong", { children: "05 \xB7 Power up" }),
                    "The dragon can fly for 3 seconds with Q or its skill button; recharge takes 15 seconds. Every character earns Epic Aegis at 150 m in the current run: press E for a 4-second road and trap shield, with an 18-second recharge. Nova is a limited-edition heroine available now: Q grants 3 seconds of phasing; E clears nearby hazards and grants a 4-second barrier. Each has a 30-second cooldown. At 50 m her spaceship flies forward automatically: steer to avoid meteors and debris. Sound toggles her original anime-inspired music. Water, the eagle and board edges remain dangerous. Flight must end above land or a safe platform.",
                  ],
                }),
                (0, n.jsxs)("p", {
                  children: [
                    (0, n.jsx)("strong", {
                      children: "06 \xB7 Read the rings",
                    }),
                    "World traps appear from 110 m. The Star Realm introduces cosmic rifts from 50 m. A pale ring warns before the obstacle rises; cross while it is quiet.",
                  ],
                }),
              ],
            }),
            (0, n.jsxs)("button", {
              className: "primary-button",
              onClick: () => I(!1),
              children: ["Got it!", (0, n.jsx)(Pt, { size: 18 })],
            }),
          ],
        }),
      }),
      (0, n.jsx)(Ms, {
        open: $,
        onOpenChange: (b) => {
          b || L(!1);
        },
        children: (0, n.jsxs)(Ss, {
          className: "celebration-dialog",
          children: [
            (0, n.jsx)("div", {
              className: "celebration-stars",
              "aria-hidden": "true",
              children: Array.from({ length: 18 }, (b, M) =>
                (0, n.jsx)("i", { style: { "--i": M } }, M),
              ),
            }),
            (0, n.jsxs)("div", {
              className: "eyebrow",
              children: [(0, n.jsx)(Je, { size: 15 }), " LEGENDARY UNLOCKED"],
            }),
            (0, n.jsx)(pt, { world: ke[6], className: "celebration-dragon" }),
            (0, n.jsx)(Cs, { children: "The Star Realm is yours." }),
            (0, n.jsx)(Ts, {
              children:
                "200 meters! You unlocked the cosmic dragon. Discover a world of meteors, floating crystals, and a little stardust.",
            }),
            (0, n.jsxs)("button", {
              className: "primary-button",
              onClick: () => {
                (L(!1), Gt(6));
              },
              children: [
                "Explore the Star Realm",
                (0, n.jsx)(Ae, { size: 18 }),
              ],
            }),
            (0, n.jsx)("button", {
              className: "text-button",
              onClick: () => {
                (L(!1), xt());
              },
              children: "Continue this run",
            }),
          ],
        }),
      }),
      (0, n.jsx)(Ms, {
        open: mt,
        onOpenChange: (b) => {
          b || Bt(!1);
        },
        children: (0, n.jsxs)(Ss, {
          className: `gift-dialog gift-stage-${j}`,
          children: [
            (0, n.jsx)("div", {
              className: "gift-confetti",
              "aria-hidden": "true",
              children: Array.from({ length: 24 }, (b, M) =>
                (0, n.jsx)("i", { style: { "--i": M } }, M),
              ),
            }),
            (0, n.jsxs)("div", {
              className: "eyebrow",
              children: [
                (0, n.jsx)(Je, { size: 15 }),
                LfC ? " FARM SECRET" : " SWAMP SECRET",
              ],
            }),
            j === "wrapped" || j === "opening"
              ? (0, n.jsxs)("button", {
                  className: LfC ? "gift-box gift-box-farm" : "gift-box",
                  "aria-label": "Open the gift",
                  onClick: () => j === "wrapped" && As(),
                  children: [
                    (0, n.jsx)("span", { className: "gift-rays" }),
                    (0, n.jsxs)("span", {
                      className: "gift-lid",
                      children: [
                        (0, n.jsx)("b", { className: "gift-bow-l" }),
                        (0, n.jsx)("b", { className: "gift-bow-r" }),
                      ],
                    }),
                    (0, n.jsx)("span", { className: "gift-body" }),
                  ],
                })
              : (0, n.jsxs)("div", {
                  className: LfC
                    ? "gift-reveal character-portrait skin-luffy"
                    : "gift-reveal character-portrait skin-king",
                  children: [
                    (0, n.jsxs)("span", {
                      className: "king-fx",
                      "aria-hidden": "true",
                      children: [
                        (0, n.jsx)("b", { className: "king-crown" }),
                        (0, n.jsx)("i", {}),
                        (0, n.jsx)("i", {}),
                        (0, n.jsx)("i", {}),
                        (0, n.jsx)("i", {}),
                        (0, n.jsx)("i", {}),
                      ],
                    }),
                    (0, n.jsx)("span", { className: "gift-reveal-rays" }),
                    (0, n.jsx)(pt, { world: LfC ? Lf_W : ke[1] }),
                  ],
                }),
            (0, n.jsx)(Cs, {
              children:
                j === "wrapped" || j === "opening"
                  ? "You found a hidden gift!"
                  : LfC
                    ? j === "claimed"
                      ? "Luffy joined your crew!"
                      : j === "already"
                        ? "Already claimed"
                        : "It's Luffy!"
                    : j === "claimed"
                      ? "Swamp King is yours!"
                      : j === "already"
                        ? "Already claimed"
                        : "Swamp King skin",
            }),
            (0, n.jsx)(Ts, {
              children:
                j === "wrapped" || j === "opening"
                  ? LfC
                    ? "A straw hat is sticking out of this present\u2026 Tap it to open."
                    : "Something is rustling inside this wrapped present\u2026 Tap it to open."
                  : LfC
                    ? j === "claimed"
                      ? "Luffy is now playable on the farm and already in the game. Press Q for Gum-Gum Pistol \u2014 he stretches his arm and punches the traffic away. Switch back to the chicken any time in the character panel."
                      : j === "already"
                        ? "This gift can only be claimed once \u2014 and Luffy is already yours. Pick him in the character panel."
                        : "The straw-hat captain jumped out of the present! Claim him to play as Luffy, with his own skill: Gum-Gum Pistol (Q). This gift can only be claimed once."
                    : j === "claimed"
                      ? "The skin is equipped. A golden crown, glowing spots and a swarm of fireflies follow your frog. Switch skins any time in the character panel."
                      : j === "already"
                        ? "This gift can only be claimed once \u2014 and it's already yours. Equip the Swamp King in the character panel."
                        : "A royal frog cosmetic with a golden crown, glowing swamp spots, firefly trail and sparkles. This gift can only be claimed once.",
            }),
            gt &&
              (0, n.jsx)("p", {
                className: "gift-error",
                role: "alert",
                children: gt,
              }),
            j === "wrapped" &&
              (0, n.jsxs)("button", {
                className: "primary-button",
                onClick: As,
                children: ["Open the gift", (0, n.jsx)(Ae, { size: 18 })],
              }),
            (j === "revealed" || j === "claiming") &&
              (0, n.jsxs)("button", {
                className: "primary-button",
                disabled: j === "claiming",
                onClick: Ni,
                children: [
                  j === "claiming"
                    ? "Claiming\u2026"
                    : LfC
                      ? "Claim Luffy"
                      : "Claim skin",
                  (0, n.jsx)(Pt, { size: 18 }),
                ],
              }),
            (j === "claimed" || j === "already") &&
              (0, n.jsxs)("button", {
                className: "primary-button",
                onClick: () => Bt(!0),
                children: ["Continue hopping", (0, n.jsx)(Ae, { size: 18 })],
              }),
            (0, n.jsx)("button", {
              className: "text-button",
              onClick: () => Bt(!1),
              children: "Close",
            }),
          ],
        }),
      }),
    ],
  });
}
function ll(e) {
  let t = e.createGain();
  ((t.gain.value = 0.12), t.connect(e.destination));
  let s = [
      62, 66, 69, 74, 73, 69, 66, 64, 62, 66, 69, 76, 74, 69, 66, 69, 67, 71,
      74, 79, 78, 74, 71, 69, 66, 69, 73, 76, 74, 69, 64, 62,
    ],
    r = 0,
    i = e.currentTime + 0.05,
    o = (l, d, f, h, u) => {
      let g = e.createOscillator(),
        x = e.createGain();
      ((g.type = u),
        (g.frequency.value = 440 * 2 ** ((l - 69) / 12)),
        x.gain.setValueAtTime(0, d),
        x.gain.linearRampToValueAtTime(h, d + 0.025),
        x.gain.exponentialRampToValueAtTime(0.001, d + f),
        g.connect(x),
        x.connect(t),
        g.start(d),
        g.stop(d + f + 0.03),
        (g.onended = () => {
          (g.disconnect(), x.disconnect());
        }));
    },
    a = () => {
      for (; i < e.currentTime + 0.2;)
        (o(s[r % s.length], i, 0.22, 0.5, "triangle"),
          r % 2 == 0 &&
            o([38, 38, 43, 45][Math.floor(r / 8) % 4], i, 0.29, 0.55, "sine"),
          r % 4 == 2 && o(81, i, 0.08, 0.08, "triangle"),
          r++,
          (i += 0.235));
    };
  a();
  let c = window.setInterval(a, 80);
  return () => {
    (window.clearInterval(c), t.disconnect());
  };
}
function cl() {
  let [e, t] = (0, p.useState)(0),
    [s, r] = (0, p.useState)(!1),
    [i, o] = (0, p.useState)(!0),
    [a, c] = (0, p.useState)(!1),
    [l, d] = (0, p.useState)(!1),
    f = (0, p.useRef)(null),
    h = e < 4500 ? "art" : e < 7700 ? "logo" : "done";
  return (
    (0, p.useEffect)(() => {
      let u = () => o(!document.hidden),
        g = (x) => {
          x.origin === window.location.origin &&
            x.source === window.parent &&
            (x.data?.type === "crossy-pause" && o(!1),
            x.data?.type === "crossy-visible" && o(!document.hidden));
        };
      return (
        u(),
        document.addEventListener("visibilitychange", u),
        window.addEventListener("message", g),
        () => {
          (document.removeEventListener("visibilitychange", u),
            window.removeEventListener("message", g));
        }
      );
    }, []),
    (0, p.useEffect)(() => {
      if (!i || !s || h === "done") return;
      let u = performance.now(),
        g = window.setInterval(() => {
          let x = performance.now();
          (t((y) => y + Math.min(x - u, 150)), (u = x));
        }, 50);
      return () => window.clearInterval(g);
    }, [i, s, h]),
    (0, p.useEffect)(() => {
      let u = f.current;
      if (u && a && i && h !== "done") return ll(u);
    }, [a, i, h]),
    (0, p.useEffect)(
      () => () => {
        f.current?.close();
      },
      [],
    ),
    h === "done"
      ? (0, n.jsx)(nl, {})
      : (0, n.jsxs)("main", {
          className: `minigames-intro intro-${h}${i ? "" : " intro-frozen"}`,
          "aria-label": "Minigames introduction",
          children: [
            (0, n.jsx)("div", {
              className: "intro-artwork",
              "aria-hidden": "true",
              children: (0, n.jsx)("img", {
                src: "./images/minigames-one-piece.webp",
                alt: "",
                onLoad: () => r(!0),
                onError: () => r(!0),
                fetchPriority: "high",
              }),
            }),
            (0, n.jsx)("div", { className: "intro-shade" }),
            (0, n.jsx)("div", { className: "intro-grain" }),
            (0, n.jsx)("div", {
              className: "intro-particles",
              "aria-hidden": "true",
              children: Array.from({ length: 18 }, (u, g) =>
                (0, n.jsx)(
                  "i",
                  { style: { "--i": g, "--x": `${(g * 37 + 7) % 100}%` } },
                  g,
                ),
              ),
            }),
            (0, n.jsxs)("header", {
              className: "intro-topbar",
              children: [
                (0, n.jsxs)("span", {
                  className: "intro-edition",
                  children: [
                    (0, n.jsx)(Yo, { size: 17 }),
                    " TEKEN ARCADE ",
                    (0, n.jsx)("span", { children: "/" }),
                    " MINIGAMES",
                  ],
                }),
                (0, n.jsxs)("button", {
                  className: "intro-sound",
                  onClick: async () => {
                    if (a) c(!1);
                    else
                      try {
                        ((f.current ??= new AudioContext()),
                          await f.current.resume(),
                          d(!1),
                          c(!0));
                      } catch {
                        d(!0);
                      }
                  },
                  "aria-pressed": a,
                  children: [
                    a
                      ? (0, n.jsx)(Er, { size: 18 })
                      : (0, n.jsx)(Rr, { size: 18 }),
                    a ? "Music on" : "Enable music",
                  ],
                }),
              ],
            }),
            l &&
              (0, n.jsx)("p", {
                className: "intro-audio-error",
                role: "status",
                children: "Music is unavailable. The adventure continues.",
              }),
            h === "art"
              ? (0, n.jsxs)("section", {
                  className: "intro-caption",
                  children: [
                    (0, n.jsx)("span", {
                      className: "intro-eyebrow",
                      children: "A NEW ADVENTURE AWAITS",
                    }),
                    (0, n.jsxs)("h1", {
                      children: [
                        "Beyond the",
                        (0, n.jsx)("br", {}),
                        (0, n.jsx)("em", { children: "horizon." }),
                      ],
                    }),
                    (0, n.jsx)("p", {
                      children: "Big dreams. Little hops. Endless adventure.",
                    }),
                    (0, n.jsxs)("div", {
                      className: "intro-loading",
                      role: "status",
                      children: [
                        (0, n.jsx)("span", { className: "intro-loading-dot" }),
                        " ",
                        s ? "Preparing your adventure" : "Loading artwork",
                        (0, n.jsx)("span", {
                          className: "intro-loading-dots",
                          children: "...",
                        }),
                      ],
                    }),
                  ],
                })
              : (0, n.jsxs)("section", {
                  className: "intro-logo-scene",
                  "aria-label": "Crossy Worlds",
                  children: [
                    (0, n.jsx)("div", {
                      className: "intro-sunburst",
                      "aria-hidden": "true",
                    }),
                    (0, n.jsx)("div", {
                      className: "intro-road",
                      "aria-hidden": "true",
                    }),
                    (0, n.jsx)("span", {
                      className: "intro-eyebrow",
                      children: "THE NEXT ADVENTURE IS A HOP AWAY",
                    }),
                    (0, n.jsxs)("h1", {
                      className: "intro-logo",
                      children: [
                        (0, n.jsx)("span", { children: "CROSSY" }),
                        (0, n.jsx)("span", { children: "WORLDS" }),
                      ],
                    }),
                    (0, n.jsx)("p", {
                      children: "Seven worlds. One more hop.",
                    }),
                    (0, n.jsx)("span", {
                      className: "intro-ready",
                      children: "LET\u2019S CROSS SOME WORLDS",
                    }),
                  ],
                }),
            (0, n.jsxs)("footer", {
              className: "intro-footer",
              children: [
                (0, n.jsxs)("div", {
                  className: "intro-sequence",
                  "aria-label":
                    h === "art" ? "Intro scene 1 of 2" : "Intro scene 2 of 2",
                  children: [
                    (0, n.jsxs)("span", {
                      className: h === "art" ? "active" : "",
                      children: [
                        "01 ",
                        (0, n.jsx)("b", { children: "THE ADVENTURE" }),
                      ],
                    }),
                    (0, n.jsx)("i", {}),
                    (0, n.jsxs)("span", {
                      className: h === "logo" ? "active" : "",
                      children: [
                        "02 ",
                        (0, n.jsx)("b", { children: "CROSSY WORLDS" }),
                      ],
                    }),
                  ],
                }),
                (0, n.jsxs)("button", {
                  className: "intro-skip",
                  onClick: () => t(7700),
                  children: ["Skip intro ", (0, n.jsx)(Zt, { size: 17 })],
                }),
              ],
            }),
            (0, n.jsx)("div", {
              className: "intro-progress",
              "aria-hidden": "true",
              children: (0, n.jsx)("i", {
                style: { transform: `scaleX(${Math.min(e / 7700, 1)})` },
              }),
            }),
          ],
        })
  );
}
var dl = cl;
export { dl as component };
