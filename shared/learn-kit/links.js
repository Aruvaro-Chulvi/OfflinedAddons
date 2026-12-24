/* Aprende — conexiones con Offlined (común): Wikipedia y Wikivoyage locales,
   lector de artículos y mensajes a la app. Cada juego añade sus botones
   (GAME.linkButtons) y extras asíncronos (GAME.extraLinks). */
"use strict";

const LINKS = { wiki: undefined, voy: undefined, cache: {} };
const PROXY = { wiki: "/proxy/wiki", voy: "/proxy/wikivoyage" };

// Arranca (si hace falta) el servidor local de Wikipedia/Wikivoyage del idioma activo
async function zimOf(kind) {
  if (LINKS[kind] !== undefined) return LINKS[kind];
  const url = kind === "wiki" ? `/api/wiki?lang=${LANG}` : `/api/wikivoyage?lang=${LANG}`;
  try {
    const d = await fetch(url).then(r => r.json());
    LINKS[kind] = (d && d.status === "ok" && d.zim_file) ? d.zim_file.replace(/\.zim$/, "") : null;
  } catch { LINKS[kind] = null; }
  return LINKS[kind];
}
function _norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }

// Títulos EXACTOS de cada elemento en los 10 idiomas, por wiki ("wiki" = Wikipedia,
// "voy" = Wikivoyage): sacados de Wikidata y verificados en las wikis descargadas
// (wiki.json, voy.json de cada juego). Sin título en el idioma = sin página exacta:
// no se enlaza (nunca se adivina).
const WIKI_TITLES = {};
async function loadWikiTitles(url, kind = "wiki") {
  try { WIKI_TITLES[kind] = await fetch(url).then(r => (r.ok ? r.json() : null)); } catch { WIKI_TITLES[kind] = null; }
}
// undefined = no hay tabla (se busca por nombre, como antes); null = sin página exacta
function wikiTitleOf(key, kind = "wiki") {
  if (!WIKI_TITLES[kind]) return undefined;
  return ((WIKI_TITLES[kind][key] || {})[LANG]) || null;
}
// check: comprobar que la página existe (Wikivoyage en idiomas cuyo título no se pudo
// verificar porque esa wiki no estaba descargada)
async function articleByTitle(kind, title, check = kind !== "wiki") {
  const zim = await zimOf(kind);
  if (!zim || !title) return null;
  const path = title.replace(/ /g, "_").split("/").map(encodeURIComponent).join("/");
  const url = `${PROXY[kind]}/content/${encodeURIComponent(zim)}/${path}`;
  if (check) { try { if (!(await fetch(url)).ok) return null; } catch { return null; } }
  return { title, url };
}

// Busca un artículo en el ZIM local; names = nombres candidatos por orden de preferencia
async function findArticle(kind, names) {
  const zim = await zimOf(kind);
  names = (Array.isArray(names) ? names : [names]).filter(Boolean);
  if (!zim || !names.length) return null;
  for (const name of names) {
    try {
      const sg = await fetch(`${PROXY[kind]}/suggest?content=${encodeURIComponent(zim)}&term=${encodeURIComponent(name)}&count=8`).then(r => r.ok ? r.json() : []);
      const hits = (Array.isArray(sg) ? sg : []).filter(x => x && x.kind === "path" && x.path);
      const want = _norm(name);
      // Primero el título exacto (con tildes: "París" ≠ "Paris", el troyano)
      const hit = hits.find(x => String(x.value).trim() === name.trim()) || hits.find(x => _norm(x.value) === want)
               || hits.find(x => _norm(x.value).startsWith(want + " ("));
      if (hit) return { title: String(hit.value), url: `${PROXY[kind]}/content/${encodeURIComponent(zim)}/${hit.path}` };
    } catch {}
  }
  return null;
}

// Primeras dos frases con texto (máx. ~280 caracteres) y primera imagen de un artículo
async function articleSummary(art) {
  if (LINKS.cache[art.url]) return LINKS.cache[art.url];
  const html = await fetch(art.url).then(r => r.ok ? r.text() : "");
  const doc = new DOMParser().parseFromString(html, "text/html");
  let img = null;
  for (const im of doc.querySelectorAll("img")) {
    const w = +(im.getAttribute("width") || 0), h = +(im.getAttribute("height") || 0);
    if ((w && w < 90) || (h && h < 60)) continue;
    const src = im.getAttribute("src"); if (!src) continue;
    img = new URL(src, location.origin + art.url).pathname;
    break;
  }
  doc.querySelectorAll("table, .infobox, style, script, sup, .mw-editsection").forEach(e => e.remove());
  let text = "";
  for (const p of doc.querySelectorAll("p")) {
    const s = p.textContent.replace(/\s+/g, " ").trim();
    if (s.length > 80) { text = s; break; }
  }
  const parts = text.split(/(?<=[.!?。！？])\s+(?=[\p{Lu}\p{Lo}])/u);
  text = parts.slice(0, 2).join(" ");
  if (text.length > 280) text = text.slice(0, 280).replace(/\s+\S*$/, "") + "…";
  const out = { text, img };
  LINKS.cache[art.url] = out;
  return out;
}

// Abre otra parte de Offlined: antes se quita la pantalla completa, que la taparía
function postToApp(msg) {
  if (window.parent === window) return;
  fsSet(false);
  window.parent.postMessage(msg, location.origin);
}

// Rellena la zona de enlaces de la ficha (#pcLinks) del elemento indicado
async function fillPlaceLinks() {
  const box = $("#pcLinks"); if (!box) return;
  const it = GAME.itemByGid(box.dataset.id); if (!it) return;
  const token = Symbol(); box._token = token;
  const alive = () => box.isConnected && box._token === token;
  const btn = (id, label) => `<button type="button" class="ui-btn ui-btn--secondary ui-btn--sm" data-link="${id}">${label}</button>`;
  const actions = {};
  const own = (GAME.linkButtons ? GAME.linkButtons(it) : []);
  own.forEach(b => { actions[b.id] = b.run; });
  const buttons = own.map(b => btn(b.id, b.label));
  box.innerHTML = buttons.join("");
  box.onclick = e => { const b = e.target.closest("[data-link]"); if (b && actions[b.dataset.link]) actions[b.dataset.link](); };

  const names = GAME.wikiNames ? GAME.wikiNames(it) : [nm(it)];
  const exact = GAME.wikiTitle ? GAME.wikiTitle(it) : undefined;
  const exactVoy = GAME.wikiTitle ? GAME.wikiTitle(it, "voy") : undefined;
  const [art, voy, extra] = await Promise.all([
    exact === undefined ? findArticle("wiki", names) : articleByTitle("wiki", exact),
    !(GAME.wantsVoyage && GAME.wantsVoyage(it)) ? Promise.resolve(null)
      : exactVoy === undefined ? findArticle("voy", names) : articleByTitle("voy", exactVoy),
    GAME.extraLinks ? GAME.extraLinks(it) : Promise.resolve(null),
  ]);
  if (!alive()) return;
  if (art) { buttons.unshift(btn("wiki", "📖 " + esc(t("pc_wiki")))); actions.wiki = () => openReader(art.url, art.title); }
  // Estudiar el artículo con Michael Knowledge en la sección Wikipedia de Offlined
  // (panel: explicar, ponerte a prueba, examen oral, repasar falladas).
  // Sin el botón si la IA está desactivada en Offlined (Ajustes → IA)
  let appAiOff = false;
  try { appAiOff = !!(parent.oflAiOff && parent.oflAiOff()); } catch (e) {}
  if (art && !appAiOff && art.url.startsWith(PROXY.wiki + "/")) { buttons.splice(1, 0, btn("study", "🎓 " + esc(t("pc_study")))); actions.study = () => postToApp({ action: "studyArticle", url: art.url }); }
  if (voy) { buttons.push(btn("voy", "🧳 " + esc(t("pc_voyage")))); actions.voy = () => openReader(voy.url, voy.title); }
  (extra && extra.buttons || []).forEach(b => { buttons.push(btn(b.id, b.label)); actions[b.id] = b.run; });
  box.innerHTML = buttons.join("");
  if (extra && extra.node) box.after(extra.node);
  if (art) {
    try {
      const sm = await articleSummary(art);
      const pic = it.k !== "country" && sm.img;   // en un país, la primera imagen es su bandera, que ya está arriba
      if (!alive() || (!sm.text && !pic)) return;
      const wk = document.createElement("div");
      wk.className = "pc-wiki";
      wk.innerHTML = `${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : ""}<p>${esc(sm.text)}</p>`;
      box.before(wk);
    } catch {}
  }
}

// Lector de artículos dentro del juego
// Siempre en oscuro: se invierte la página y se contra-invierten imágenes y vídeos, como en la vista de Wikipedia de
// Offlined. Se hace en cuanto llega el contenido, sin esperar a las imágenes, para que no haya destello blanco.
const READER_DARK_CSS = "html{filter:invert(1) hue-rotate(180deg)!important;background:#fff!important}" +
  "img,picture,video,canvas,svg,.mwe-math-fallback-image-inline,.mwe-math-fallback-image-display{filter:invert(1) hue-rotate(180deg)!important}";
let _readerTimer = null;
function openReader(url, title) {
  const f = $("#readerFrame");
  $("#readerTitle").textContent = title; $("#reader").hidden = false;
  f.style.visibility = "hidden"; f.src = url;
  clearInterval(_readerTimer);
  // sigue mirando mientras el lector esté abierto: al pulsar un enlace, el artículo nuevo también se oscurece
  _readerTimer = setInterval(() => {
    let doc = null;
    try { doc = f.contentDocument; } catch { f.style.visibility = ""; return; }
    if (!doc || !doc.body || doc.URL === "about:blank" || doc.getElementById("lk-dark")) return;
    const st = doc.createElement("style"); st.id = "lk-dark"; st.textContent = READER_DARK_CSS;
    (doc.head || doc.documentElement).appendChild(st);
    f.style.visibility = "";
  }, 30);
}
function closeReader() { clearInterval(_readerTimer); $("#reader").hidden = true; $("#readerFrame").src = "about:blank"; }
