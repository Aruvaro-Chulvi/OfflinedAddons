/* ═══════════════════════════════════════════════════════════════════════════
   🕹️ Arcade Flow kit — lo común de los juegos Arcade Flow, sin dependencias:
   · ENV: idioma, tema, RTL, dentro de Offlined o suelto
   · i18n(): diccionarios por idioma con reserva en inglés y {variables}
   · busy(): avisar a Offlined de una partida en curso (oflAddonBusy) · onHidden()
   · createStats(): partidas, récords, ranking familiar (perfil de Offlined) y logros en el almacenamiento del addon
   · rng()/daySeed()/today(): semillas para el reto diario
   · loader, toast(), shout(): pantalla de carga, avisos cortos y texto grande arcade
   · createPerf(): contador de fps y resolución dinámica para no bajar de los fps objetivo
   · isIntegratedGPU(), wordmark(), esc(), fmtInt(), fmtTime()
   Se copia en cada addon con tools/sync_arcade_kit.py: edita el de shared/, no las copias.
   ═══════════════════════════════════════════════════════════════════════════ */

const Q = new URLSearchParams(location.search);
const LANGS = ["en", "es", "fr", "pt", "it", "de", "zh", "hi", "ar", "ru"];
const lang0 = (Q.get("lang") || navigator.language || "en").slice(0, 2).toLowerCase();
export const ENV = {
  lang: LANGS.includes(lang0) ? lang0 : "en",
  theme: Q.get("theme") || "dark",
  debug: Q.has("perf") || (() => { try { return localStorage.getItem("af-perf") === "1"; } catch { return false; } })(),
  inOfflined: (() => { try { return window.parent !== window && window.parent.location.origin === location.origin; } catch { return false; } })(),
};
ENV.rtl = ENV.lang === "ar";
ENV.locale = { en: "en-US", es: "es-ES", fr: "fr-FR", pt: "pt-PT", it: "it-IT", de: "de-DE", zh: "zh-CN", hi: "hi-IN", ar: "ar", ru: "ru-RU" }[ENV.lang];
document.documentElement.lang = ENV.lang;
if (ENV.rtl) document.documentElement.dir = "rtl";

export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const fmtInt = n => Math.round(n || 0).toLocaleString(ENV.locale);
export const fmtNum = (n, d = 1) => (n || 0).toLocaleString(ENV.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtTime = s => { s = Math.max(0, Math.round(s || 0)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;

/** dicts = { en: {...}, es: {...}, … }. t(key, {var}) → texto en el idioma de Offlined (o inglés). */
export function i18n(dicts) {
  const L = dicts[ENV.lang] || {}, E = dicts.en || {};
  return (k, v) => {
    let s = L[k] ?? E[k] ?? k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, n) => (v[n] != null ? v[n] : m));
    return s;
  };
}

// ── Offlined: partida en curso, página oculta ──
export function busy(on, texts = {}) {
  if (!ENV.inOfflined) return;
  try { window.parent.postMessage(Object.assign({ type: "oflAddonBusy", busy: !!on }, on ? texts : {}), location.origin); } catch { }
}
export function onHidden(cb) { document.addEventListener("visibilitychange", () => cb(document.hidden)); }

// ── Semillas ──
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
export function daySeed(id, day = today()) { let h = 2166136261; for (const c of id + ":" + day) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) || 1; }

// ── Gráfica integrada (Intel, AMD «Graphics», Apple…): se empieza en «Rendimiento» ──
export function isIntegratedGPU(gl) {
  try {
    const e = gl.getExtension("WEBGL_debug_renderer_info"); const n = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
    return /Intel|UHD|Iris|Custom GPU|Radeon\(TM\) Graphics|Radeon Graphics|Vega \d+ Graphics|Apple|Mali|Adreno|PowerVR|llvmpipe|SwiftShader/i.test(n) && !/RTX|GTX|RX \d{3,4}|Arc A/i.test(n);
  } catch { return false; }
}

// ── Ajustes del jugador (en este navegador; el ranking va al almacenamiento del addon) ──
export function settingsStore(key, defaults) {
  let v = {}; try { v = JSON.parse(localStorage.getItem(key) || "{}"); } catch { }
  const s = Object.assign({}, defaults, v);
  s.save = () => { try { const o = { ...s }; delete o.save; localStorage.setItem(key, JSON.stringify(o)); } catch { } };
  return s;
}

/* ══ Partidas, ranking y logros ══
   Todo en /api/addons/<id>/storage. Cada partida guarda el perfil de Offlined que la jugó, así el ranking puede
   ser familiar (todos los perfiles) o solo mío.
   opts.achievements = [{ id, icon, test(run, totals) }] · opts.totals(run, T) suma los acumulados propios */
export function createStats(id, opts = {}) {
  const MAX_RUNS = opts.maxRuns || 400;
  let data = { runs: [], prof: {} }, user = { id: "local", name: "", color: "#8a8f98" }, loaded = false;
  async function load() {
    try { const s = await fetch("/api/users/session").then(r => r.json()); const u = (s.users || []).find(x => x.id === (s.active || s.last_user)); if (u) user = { id: u.id, name: u.name, color: u.color || "#8a8f98" }; } catch { }
    try { const r = await fetch(`/api/addons/${id}/storage`); if (r.ok) { const j = await r.json(); if (j && j.data) data = Object.assign({ runs: [], prof: {} }, j.data); } loaded = true; } catch { }
    return api;
  }
  const save = () => { if (!loaded) return Promise.resolve(); return fetch(`/api/addons/${id}/storage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data }) }).catch(() => { }); };
  const prof = () => (data.prof[user.id] ||= { games: 0, time: 0, ach: {}, best: {}, extra: {} });
  function record(run) {
    run = Object.assign({ at: Date.now(), user: user.id, name: user.name, color: user.color }, run);
    data.runs.push(run); if (data.runs.length > MAX_RUNS) data.runs.splice(0, data.runs.length - MAX_RUNS);
    const P = prof(); P.games++; P.time += run.time || 0;
    const key = run.key || run.mode || "main";
    const prev = P.best[key];
    const isRecord = !prev || (run.score || 0) > (prev.score || 0);
    if (isRecord) P.best[key] = { score: run.score || 0, stars: Math.max(run.stars || 0, prev ? prev.stars || 0 : 0), at: run.at };
    else if ((run.stars || 0) > (prev.stars || 0)) prev.stars = run.stars;
    if (opts.totals) opts.totals(run, P.extra, P);
    const news = [];
    for (const a of opts.achievements || []) if (!P.ach[a.id]) { let ok = false; try { ok = a.test(run, P.extra, P); } catch { } if (ok) { P.ach[a.id] = run.at; news.push(a); } }
    save();
    return { isRecord: isRecord && !!prev, firstTime: !prev, prev, news };
  }
  // Ranking de una modalidad: la mejor partida de cada perfil (o todas las mías)
  function ranking(key, { mine = false, day = null, limit = 10 } = {}) {
    let rs = data.runs.filter(r => (r.key || r.mode || "main") === key && (!day || r.day === day));
    if (mine) rs = rs.filter(r => r.user === user.id);
    else { const best = new Map(); for (const r of rs) { const b = best.get(r.user); if (!b || r.score > b.score) best.set(r.user, r); } rs = [...best.values()]; }
    return rs.sort((a, b) => b.score - a.score).slice(0, limit);
  }
  const api = {
    load, save, record, ranking,
    get user() { return user; }, get data() { return data; },
    profile: prof, best: key => prof().best[key] || null,
    unlocked: aid => !!prof().ach[aid],
    reset: () => { data.prof[user.id] = undefined; delete data.prof[user.id]; data.runs = data.runs.filter(r => r.user !== user.id); return save(); },
  };
  return api;
}

// ── Pantalla de carga ──
export function loader(title, tips = []) {
  const el = document.createElement("div"); el.id = "af-load";
  el.innerHTML = `<div class="in">${title}<div class="af-bar"><i style="width:0%"></i></div><p></p></div>`;
  document.body.appendChild(el);
  const bar = el.querySelector(".af-bar i"), p = el.querySelector("p");
  let ti = 0; const tip = () => { if (tips.length) p.textContent = tips[ti++ % tips.length]; }; tip();
  const iv = setInterval(tip, 3800);
  return {
    set(k, msg) { bar.style.width = Math.round(clamp(k, 0, 1) * 100) + "%"; if (msg) p.textContent = msg; },
    done() { clearInterval(iv); bar.style.width = "100%"; el.classList.add("out"); setTimeout(() => el.remove(), 450); },
  };
}

// ── Avisos ──
let toastBox = null;
export function toast(text, ms = 2600) {
  if (!toastBox) { toastBox = document.createElement("div"); toastBox.id = "af-toast"; document.body.appendChild(toastBox); }
  const d = document.createElement("div"); d.textContent = text; toastBox.appendChild(d);
  setTimeout(() => d.remove(), ms);
}
let lastShout = null;
export function shout(text, sub = "", color = null) {
  if (lastShout) lastShout.remove();
  const d = document.createElement("div"); d.className = "af-shout"; d.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : "");
  if (color) d.style.setProperty("--af-neon", color);
  document.body.appendChild(d); lastShout = d;
  setTimeout(() => { d.remove(); if (lastShout === d) lastShout = null; }, 1650);
}

/** Rótulo ARCADE / FLOW + nombre del juego (en neón, --af-neon). logo = SVG opcional a la izquierda */
export function wordmark(sub, logo = "") {
  return `<div class="af-brand">${logo}<h1 class="af-word" aria-label="Arcade Flow ${esc(sub)}"><span class="w-main">Arcade</span><span class="w-main">Flow</span><span class="w-sub">${esc(sub)}</span></h1></div>`;
}

/* ══ Rendimiento: contador de fps y resolución dinámica ══
   Mide el tiempo de cada fotograma; si la media de 2 s queda por debajo de target, baja el pixelRatio en pasos
   (hasta minScale de la resolución base) y lo sube despacio si sobra margen. show(true) pinta el contador. */
export function createPerf(renderer, { target = 30, minScale = 0.5, maxRatio = 1.5 } = {}) {
  const base = Math.min(window.devicePixelRatio || 1, maxRatio);
  let scale = 1, acc = 0, n = 0, worst = 0, last = performance.now(), el = null, hold = 0, fps = 60, enabled = true;
  const t0 = performance.now();   // los primeros segundos (cargas, compilar shaders) no cuentan para la resolución
  const log = { samples: [], min: 999 };
  function apply() { renderer.setPixelRatio(base * scale); }
  apply();
  return {
    get fps() { return fps; }, get scale() { return scale; }, log,
    setMax(r) { /* cambia el tope (ajuste de calidad) */ const b2 = Math.min(window.devicePixelRatio || 1, r); if (Math.abs(b2 - base) > 1e-3) { scale = clamp(scale * base / b2, minScale, 1); } apply(); },
    auto(on) { enabled = !!on; if (!on) { scale = 1; apply(); } },
    show(on) { if (on && !el) { el = document.createElement("div"); el.id = "af-fps"; document.body.appendChild(el); } if (!on && el) { el.remove(); el = null; } },
    /** Llamar una vez por fotograma. Devuelve dt en segundos (con tope). */
    tick() {
      const now = performance.now(); const ms = now - last; last = now;
      acc += ms; n++; if (ms > worst) worst = ms;
      if (acc >= 2000) {
        fps = 1000 * n / acc;
        log.samples.push(Math.round(fps)); if (log.samples.length > 120) log.samples.shift(); if (fps < log.min) log.min = Math.round(fps);
        if (enabled && !document.hidden && now - t0 > 5000) {
          if (fps < target * 0.97 && scale > minScale) { scale = Math.max(minScale, scale * 0.88); apply(); hold = 2; }
          else if (fps > target * 1.45 && scale < 1 && --hold <= 0) { scale = Math.min(1, scale * 1.15); apply(); hold = 1; }
        }
        if (el) el.textContent = `${fps.toFixed(0)} fps · peor ${worst.toFixed(0)} ms · res ×${(base * scale).toFixed(2)}\n${renderer.info.render.calls} draws · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tri`;
        acc = 0; n = 0; worst = 0;
      }
      return Math.min(ms / 1000, 0.1);
    },
  };
}
