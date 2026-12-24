/* 🔗 Edu Games Wiki Links — lo que el juego tomaba de Offlined cuando venía dentro de la app:
   tema, idioma, nombre y avatar del jugador, iconos Lucide, avisos, diálogo de
   confirmación y el resumen del artículo de llegada. Va antes de game.js. */
"use strict";

const BASE_URL = "";
const KIWIX_ORIGIN = "/proxy/wiki";   // la Wikipedia descargada, servida por Offlined (mismo origen)
const _OFL_Q = new URLSearchParams(location.search);
const state = { lang: (_OFL_Q.get("lang") || "en").slice(0, 2).toLowerCase(), wiki: { zimId: null } };
// Artículo en oscuro: se invierte la página y se contra-invierten imágenes y vídeos (como en Offlined)
var _WIKI_DARK_MEDIA_CSS =
  "img,picture,video,canvas,svg,.mwe-math-fallback-image-inline,.mwe-math-fallback-image-display{filter:invert(1) hue-rotate(180deg)!important}";

// ── Tema e idioma ──
function _oflTheme(v) { document.documentElement.setAttribute("data-theme", v === "dark" ? "dark" : "light"); }
_oflTheme(_OFL_Q.get("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
document.documentElement.lang = state.lang;
if (state.lang === "ar") document.documentElement.dir = "rtl";
window.addEventListener("message", e => {
  if (e.origin !== location.origin) return;
  if (e.data?.type === "theme") _oflTheme(e.data.value);
});

// ── Jugador ──
let _oflPrefs = {};
function getPref(k, d) { return Object.prototype.hasOwnProperty.call(_oflPrefs, k) ? _oflPrefs[k] : d; }
function _userAvatarSrc() { return "/api/user/avatar?t=" + Date.now(); }
function _prvLocale() { return { zh: "zh-CN", pt: "pt-PT" }[state.lang] || state.lang; }

// Antes de abrir el juego: preferencias (nombre) e iconos (sprite de Lucide de Offlined, en línea)
function oflReady() {
  const prefs = fetch("/api/prefs").then(r => (r.ok ? r.json() : {})).then(p => { _oflPrefs = p || {}; }).catch(() => {});
  const icons = fetch("/vendor/lucide/sprite.svg").then(r => (r.ok ? r.text() : "")).then(svg => {
    if (!svg) return;
    const box = document.createElement("div");
    box.hidden = true;
    box.innerHTML = svg;
    document.body.prepend(box);
  }).catch(() => {});
  return Promise.all([prefs, icons]);
}

// ── Aviso flotante ──
let _oflToastTimer = null;
function toast(msg, ms = 4000) {
  let el = document.getElementById("oflToast");
  if (!el) { el = document.createElement("div"); el.id = "oflToast"; el.className = "ofl-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = String(msg || "");
  el.classList.add("is-on");
  clearTimeout(_oflToastTimer);
  _oflToastTimer = setTimeout(() => el.classList.remove("is-on"), ms);
}

// ── Diálogo de confirmación ──
function showConfirmDialog({ title = "", message = "", confirmLabel = "OK", cancelLabel = "", onConfirm, onCancel } = {}) {
  document.getElementById("oflConfirm")?.remove();
  const ov = document.createElement("div");
  ov.id = "oflConfirm";
  ov.className = "ofl-confirm";
  ov.innerHTML = `<div class="ofl-confirm-card" role="alertdialog" aria-modal="true">
      <div class="ofl-confirm-title"></div><p class="ofl-confirm-msg"></p>
      <div class="ofl-confirm-actions"><button type="button" class="ui-btn ui-btn--secondary" data-a="no"></button>
        <button type="button" class="ui-btn ui-btn--danger" data-a="yes"></button></div></div>`;
  ov.querySelector(".ofl-confirm-title").textContent = title;
  ov.querySelector(".ofl-confirm-msg").textContent = message;
  ov.querySelector('[data-a="yes"]').textContent = confirmLabel;
  ov.querySelector('[data-a="no"]').textContent = cancelLabel || "✕";
  const done = ok => { ov.remove(); document.removeEventListener("keydown", onKey, true); (ok ? onConfirm : onCancel)?.(); };
  const onKey = e => { if (e.key === "Escape") { e.preventDefault(); done(false); } };
  ov.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) done(b.dataset.a === "yes"); else if (e.target === ov) done(false); });
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(ov);
  ov.querySelector('[data-a="no"]').focus();
}

// ── Resumen de un artículo (la llegada): hasta 3 párrafos y su primera imagen ──
async function wtdFetchPreview(contentUrl) {
  const res = await fetch(contentUrl);
  if (!res.ok) return {};
  const doc = new DOMParser().parseFromString(await res.text(), "text/html");
  doc.querySelectorAll("style, script").forEach(el => el.remove());
  const paras = [];
  for (const p of doc.querySelectorAll("p")) {
    const txt = (p.textContent || "").trim();
    if (txt.length > 40) { paras.push(txt); if (paras.length >= 3) break; }
  }
  let para = paras.join("\n\n");
  if (para.length > 900) para = para.slice(0, 900) + "…";
  let img = "";
  for (const el of doc.querySelectorAll(".infobox img, figure img, img")) {
    const w = +el.getAttribute("width") || 0;
    if (w && w < 80) continue;   // iconos y banderitas
    try { img = new URL(el.getAttribute("src") || "", new URL(contentUrl, location.href)).href; } catch {}
    if (img) break;
  }
  return { para, img };
}
