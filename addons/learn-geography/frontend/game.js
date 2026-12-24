/* Edu Games Aprende Geografía — el juego: datos (Natural Earth), mazos, preguntas,
   modo propio (zona) y conexiones con Offlined. */
"use strict";

const GEO = { countries: [], byIso: {}, countryGeo: null, items: [], byId: {}, geo: {}, base: null };
const KIND_ICON = { country: "🗺️", city: "🏙️", peak: "🏔️", range: "⛰️", river: "🌊", lake: "💧",
  sea: "🌊", island: "🏝️", desert: "🏜️", glacier: "🧊", wonder: "🏛" };
const POINT_KINDS = new Set(["city", "peak", "wonder", "glacier"]);
// Radio (km) para dar por buena una respuesta en el mapa
const NEAR_KM = { point: 250, shape: 70, country: 30 };

function capName(c) { return c && c.cap ? (c.cap[LANG] || c.cap.en) : ""; }
function flagImg(iso, cls = "") { return `<img class="${cls}" src="/vendor/flag-icons/flags/4x3/${iso.toLowerCase()}.svg" alt="">`; }
function countryAt(lat, lon) {
  for (const f of GEO.countryGeo.features) {
    const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    if (polys.some(p => pointInPoly(lon, lat, p))) return f.id;
  }
  return null;
}
// Nivel de dominio de un país para colorear el mapa (0 nada … 3 dominado)
function countryShade(iso) {
  let sum = 0, seen = false;
  for (const d of ["countries", "capitals", "flags"]) {
    const c = card(d + "|" + iso);
    if (c) { seen = true; sum += Math.min(c.b, MASTER_BOX); }
  }
  if (!seen) return 0;
  const avg = sum / 3;
  return avg >= MASTER_BOX - 0.01 ? 3 : avg >= 2 ? 2 : 1;
}
function contMastered(cont) {
  const arr = GEO.countries.filter(c => c.cont === cont);
  return arr.length > 0 && arr.every(c => isMastered("countries|" + c.id));
}

const GAME = {
  id: "geo",
  exploreIcon: "🗺️",
  decks: [
    { id: "countries", group: "world",   icon: "🗺️", kinds: ["country"] },
    { id: "capitals",  group: "world",   icon: "🏛️", kinds: ["country"] },
    { id: "flags",     group: "world",   icon: "🚩", kinds: ["country"] },
    { id: "cities",    group: "world",   icon: "🏙️", kinds: ["city"] },
    { id: "peaks",     group: "nature",  icon: "🏔️", kinds: ["peak"] },
    { id: "ranges",    group: "nature",  icon: "⛰️", kinds: ["range"] },
    { id: "rivers",    group: "nature",  icon: "🌊", kinds: ["river"] },
    { id: "waters",    group: "nature",  icon: "💧", kinds: ["lake", "sea"] },
    { id: "islands",   group: "nature",  icon: "🏝️", kinds: ["island"] },
    { id: "deserts",   group: "nature",  icon: "🏜️", kinds: ["desert", "glacier"] },
    { id: "wonders",   group: "world",   icon: "🏛", kinds: ["wonder"] },
  ],
  groups: ["world", "nature"],
  reviewDecks: ["countries", "capitals", "flags", "cities", "wonders", "rivers", "peaks", "waters", "islands"],
  reviewFirst: ["countries", "capitals", "flags"],
  filters: ["all", "europe", "asia", "africa", "namerica", "samerica", "oceania"],
  filterTitle: "h_region",
  filterLabel: v => t("cont_" + v),
  filterOf: item => item.cont,
  closeLabel: "\u2066100 km\u2069",
  ranks: [{ from: 1, id: "tourist", icon: "🎒" }, { from: 5, id: "traveler", icon: "🧭" },
          { from: 10, id: "explorer", icon: "🗺️" }, { from: 15, id: "cartographer", icon: "📜" }],
  dailyTemplates: [
    { t: "correct_deck", decks: ["countries", "capitals", "flags", "cities", "rivers", "peaks", "wonders", "waters", "islands"], goal: 5, xp: 60 },
    { t: "correct_filter", filters: ["europe", "asia", "africa", "namerica", "samerica", "oceania"], goal: 6, xp: 60 },
    { t: "review", goal: 1, xp: 80 }, { t: "combo", goal: 8, xp: 70 },
    { t: "where_close", goal: 3, xp: 70 },
  ],
  weeklyTemplates: [
    { t: "correct_any", goal: 60, xp: 300 }, { t: "master_new", goal: 8, xp: 300 }, { t: "play_days", goal: 4, xp: 250 },
    { t: "correct_deck", decks: ["countries", "capitals", "flags", "cities", "rivers", "peaks", "wonders"], goal: 20, xp: 250 },
  ],
  achievements: [
    { id: "europe",   icon: "🏰", test: () => contMastered("europe") },
    { id: "africa",   icon: "🦁", test: () => contMastered("africa") },
    { id: "america",  icon: "🦅", test: () => contMastered("namerica") && contMastered("samerica") },
    { id: "asia",     icon: "🐉", test: () => contMastered("asia") },
    { id: "flags50",  icon: "🚩", test: () => albumCount("flags") >= 50 },
    { id: "flagsall", icon: "🎌", test: () => albumCount("flags") >= deckItems("flags").length },
    { id: "wonders",  icon: "🏛", test: () => albumCount("wonders") >= deckItems("wonders").length },
    { id: "rivers10", icon: "🌊", test: () => deckMastered("rivers") >= 10 },
    { id: "peaks10",  icon: "🏔️", test: () => deckMastered("peaks") >= 10 },
    { id: "carto",    icon: "📜", test: s => levelOf(s.xp) >= 15 },
  ],
  mapTools: [{ id: "globeBtn", icon: "🌐", titleKey: "globe", onClick: btn => btn.classList.toggle("active", MAP.toggleGlobe()) }],

  async loadData() {
    loadWikiTitles("/geo/titles_wiki.json?v=1");
    loadWikiTitles("/geo/titles_voy.json?v=1", "voy");
    // países y lugares: los de la app (los usan también Mapas y la ficha de país); base (ríos y lagos): del addon
    const [c, p, b] = await Promise.all(["/geo/countries.json", "/geo/places.json", "./data/base.json"].map(u => fetch(u).then(r => r.json())));
    GEO.countries = c.countries.map(x => Object.assign(x, { k: "country", ll: x.lab, grp: x.cont }));
    GEO.countries.forEach(x => { GEO.byIso[x.id] = x; });
    GEO.countryGeo = c.geo;
    const geoById = {};
    c.geo.features.forEach(f => { geoById[f.id] = f.geometry; });
    GEO.countries.forEach(x => { GEO.geo["country:" + x.id] = geoById[x.id]; x.gid = "country:" + x.id; });
    Object.assign(GEO.geo, p.geo);
    // Tres cordilleras vienen dos veces con el mismo código y un solo dibujo: vale la que está en ese dibujo
    const off = x => GEO.geo[x.id] ? distToGeom(x.ll[0], x.ll[1], GEO.geo[x.id]) : 0;
    p.items.forEach(x => {
      x.gid = x.id; x.grp = x.cont;
      const prev = GEO.byId[x.id];
      if (!prev || off(x) < off(prev)) GEO.byId[x.id] = x;
    });
    GEO.items = Object.values(GEO.byId);
    GEO.base = b;
  },
  deckItems(deckId, cont = "all") {
    const d = deckById(deckId);
    let arr = d.kinds.includes("country") ? GEO.countries : GEO.items.filter(i => d.kinds.includes(i.k));
    if (deckId === "capitals") arr = arr.filter(c => c.cap);
    return cont === "all" ? arr : arr.filter(i => i.cont === cont);
  },
  itemOf(deckId, id) { return deckById(deckId).kinds.includes("country") ? GEO.byIso[id] : GEO.byId[id]; },
  itemByGid(gid) { return gid.startsWith("country:") ? GEO.byIso[gid.slice(8)] : GEO.byId[gid]; },
  wikiTitle: (it, kind = "wiki") => wikiTitleOf(it.gid, kind),
  cardLabel: (deckId, item) => deckId === "capitals" ? capName(item) : nm(item),
  qKindLabel: q => `${KIND_ICON[q.item.k] || ""} ${t("deck_" + q.deckId)}`,
  fmtDist: km => `\u2066${fmtNum(Math.round(km))} km\u2069`,

  // ── Preguntas ──────────────────────────────────────────────────────────
  questionTypes(deckId, item) {
    const T = [];
    switch (deckId) {
      case "countries": T.push("pick_name", "silhouette", "locate", "locate"); break;
      case "capitals":  T.push("capital_of", "capital_country", "locate_capital"); break;
      case "flags":     T.push("flag_name", "name_flag"); break;
      case "cities":    T.push("in_country", "north", "order", "locate", "locate"); break;
      default:
        T.push("pick_name");
        if (item.c && item.c.length && item.k !== "sea") T.push("in_country");
        if (POINT_KINDS.has(item.k) || item.k === "island" || item.k === "lake") T.push("north");
        if (item.k === "peak" || item.k === "wonder") T.push("order");
        T.push("locate", "locate");
    }
    return T;
  },
  pool(deckId, item) {
    if (deckById(deckId).kinds.includes("country")) return GEO.countries.filter(c => deckId !== "capitals" || c.cap);
    return GEO.items.filter(i => i.k === item.k);
  },
  buildQuestion(deckId, item) {
    const types = this.questionTypes(deckId, item);
    let type = pick(types);
    const pool = this.pool(deckId, item);
    const q = { deckId, item, type };
    if (type === "north" || type === "order") {
      const n = type === "north" ? 1 : 3, ax = type === "north" ? 0 : 1;
      const others = distractors(item, pool, n).filter(x => Math.abs(x.ll[ax] - item.ll[ax]) > 1.5);
      if (others.length < n) type = q.type = (types.includes("pick_name") ? "pick_name" : "in_country");
      else q.others = others;
    }
    if (type === "in_country" && !(item.c && item.c.length && GEO.byIso[item.c[0]])) type = q.type = "pick_name";
    const four = (nameFn = nm) => shuffle([item, ...distractors(item, pool, 3, nameFn)]);
    switch (type) {
      case "locate":
        q.expects = "map"; q.prompt = t(item.k === "country" ? "q_locate_country" : "q_locate", { name: nm(item) }); break;
      case "locate_capital":
        q.expects = "map"; q.prompt = t("q_locate_capital", { name: capName(item), country: nm(item) });
        q.target = { ll: item.capLL, gid: null, k: "city" }; break;
      case "pick_name":
        q.expects = "choice"; q.showOnMap = true;
        q.prompt = t(item.k === "country" ? "q_which_country" : "q_which_place");
        q.choices = four().map(x => ({ label: nm(x), ok: x === item })); break;
      case "silhouette":
        q.expects = "choice"; q.prompt = t("q_silhouette"); q.visual = silhouetteSVG(item);
        q.choices = four().map(x => ({ label: nm(x), ok: x === item })); break;
      case "capital_of":
        q.expects = "choice"; q.prompt = t("q_capital_of", { country: nm(item) }); q.visual = flagImg(item.id, "q-flag-small");
        q.choices = four(capName).map(x => ({ label: capName(x), ok: x === item })); break;
      case "capital_country":
        q.expects = "choice"; q.prompt = t("q_capital_country", { city: capName(item) });
        q.choices = four().map(x => ({ label: nm(x), ok: x === item, mini: flagImg(x.id, "choice-mini") })); break;
      case "flag_name":
        q.expects = "choice"; q.prompt = t("q_flag_name"); q.visual = flagImg(item.id, "q-flag");
        q.choices = four().map(x => ({ label: nm(x), ok: x === item })); break;
      case "name_flag":
        q.expects = "choice"; q.prompt = t("q_name_flag", { country: nm(item) }); q.imgChoices = true;
        q.choices = four().map(x => ({ label: nm(x), ok: x === item, img: flagImg(x.id, "choice-flag") })); break;
      case "in_country": {
        q.expects = "choice";
        const truth = item.c.filter(c => GEO.byIso[c]);
        q.prompt = t("q_in_country", { name: nm(item) });
        const right = GEO.byIso[truth[0]];
        const wrong = distractors(right, GEO.countries, 6).filter(c => !truth.includes(c.id)).slice(0, 3);
        q.choices = shuffle([right, ...wrong]).map(x => ({ label: nm(x), ok: truth.includes(x.id), mini: flagImg(x.id, "choice-mini") }));
        break;
      }
      case "north": {
        q.expects = "choice"; q.prompt = t("q_north");
        const a = shuffle([item, q.others[0]]), nth = a[0].ll[0] > a[1].ll[0] ? a[0] : a[1];
        q.choices = a.map(x => ({ label: nm(x), ok: x === nth, sub: x.c && x.c[0] && GEO.byIso[x.c[0]] ? nm(GEO.byIso[x.c[0]]) : "" }));
        q.reveal = a; q.northWinner = nth; break;
      }
      case "order":
        q.expects = "order"; q.prompt = t("q_order_we");
        q.set = shuffle([item, ...q.others]); q.answer = [...q.set].sort((a, b) => a.ll[1] - b.ll[1]); q.reveal = q.set; break;
    }
    return q;
  },
  evalMap(q, ans) {
    const tgt = q.target || q.item;
    let km, ok;
    if (tgt === q.item && q.item.k === "country") {
      km = countryAt(ans.lat, ans.lon) === q.item.id ? 0 : distToGeom(ans.lat, ans.lon, GEO.geo[q.item.gid]);
      ok = km <= NEAR_KM.country;
    } else if (tgt.gid && GEO.geo[tgt.gid] && !POINT_KINDS.has(tgt.k)) {
      km = distToGeom(ans.lat, ans.lon, GEO.geo[tgt.gid]); ok = km <= NEAR_KM.shape;
    } else {
      km = haversine(ans.lat, ans.lon, tgt.ll[0], tgt.ll[1]); ok = km <= NEAR_KM.point;
    }
    return { ok, dist: Math.round(km), close: km < 100 };
  },
  answerLabel(q) {
    const it = q.item;
    if (q.deckId === "capitals") return `${capName(it)} (${nm(it)})`;
    if (q.type === "order") return q.answer.map(nm).join(" → ");
    if (q.type === "north") return nm(q.northWinner);
    return nm(it);
  },

  playView(cfg) {
    if (cfg.filter === "all") MAP.home(); else MAP.region(cfg.filter);
  },
  progressLegend: () => `<div class="legend">${[1, 2, 3].map(s => `<span><i class="sw sw${s}"></i>${esc(t("shade_" + s))}</span>`).join("")}</div>`,

  // ── Ficha del lugar y conexiones ───────────────────────────────────────
  placeHtml(it) {
    const facts = [];
    const cty = it.k === "country" ? null : (it.c || []).map(c => GEO.byIso[c]).filter(Boolean);
    if (it.k === "country") {
      if (it.cap) facts.push(["🏛️", t("f_capital"), capName(it)]);
      if (it.pop) facts.push(["👥", t("f_population"), fmtNum(it.pop)]);
      facts.push(["🌍", t("f_continent"), t("cont_" + it.cont)]);
    } else {
      if (cty && cty.length) facts.push(["📍", t(cty.length > 1 ? "f_countries" : "f_country"), cty.slice(0, 4).map(nm).join(", ")]);
      if (it.x && it.x.pop) facts.push(["👥", t("f_population"), fmtNum(it.x.pop)]);
      if (it.x && it.x.cap) facts.push(["🏛️", t("f_is_capital"), ""]);
      if (it.x && it.x.elev) facts.push(["⛰️", t("f_elevation"), fmtNum(it.x.elev) + " m"]);
      if (it.cont) facts.push(["🌍", t("f_continent"), t("cont_" + it.cont)]);
    }
    const flag = it.k === "country" ? flagImg(it.id, "pc-flag") : (cty && cty[0] ? flagImg(cty[0].id, "pc-flag") : "");
    return `<div class="pc-head">${flag}<div><div class="pc-name">${esc(nm(it))}</div><div class="pc-kind">${KIND_ICON[it.k] || ""} ${esc(t("kind_" + it.k))}</div></div></div>
      <dl class="pc-facts">${facts.map(([i, k, v]) => `<div><dt>${i} ${esc(k)}</dt>${v ? `<dd>${esc(v)}</dd>` : ""}</div>`).join("")}</dl>
      <div class="pc-links" id="pcLinks" data-id="${esc(it.gid)}"></div>`;
  },
  wantsVoyage: it => ["city", "country", "wonder", "island"].includes(it.k),
  linkButtons: it => {
    const out = [{ id: "map", label: "🗺️ " + esc(t("pc_map")),
      run: () => postToApp({ action: "openMap", lat: it.ll[0], lon: it.ll[1], zoom: it.k === "country" ? 5 : 9 }) }];
    // Ficha de país de Offlined (vista completa en la app): del propio país, o
    // del país al que pertenece el lugar si es solo uno (ciudad, pico…).
    const iso = it.k === "country" ? it.id : ((it.c || []).length === 1 ? it.c[0] : null);
    if (iso && GEO.byIso[iso]) out.push({ id: "card", label: "🌍 " + esc(t("pc_card")), run: () => postToApp({ action: "openCountry", iso }) });
    return out;
  },
  // Tus fotos cerca del lugar (etiquetas de ubicación de Imágenes)
  async extraLinks(it) {
    if (!GEO.photos) { try { GEO.photos = (await fetch("/api/media/geo-all").then(r => r.json())).groups || []; } catch { GEO.photos = []; } }
    const g = GEO.geo[it.gid], radius = it.k === "city" ? 30 : 60, rels = [];
    for (const grp of GEO.photos) {
      let inside;
      if (it.k === "country") inside = countryAt(grp.lat, grp.lon) === it.id;
      else if (g && g.type !== "Point" && !POINT_KINDS.has(it.k)) inside = distToGeom(grp.lat, grp.lon, g) <= radius;
      else inside = haversine(grp.lat, grp.lon, it.ll[0], it.ll[1]) <= radius;
      if (inside) rels.push(...(grp.rels || []));
    }
    if (!rels.length) return null;
    const node = document.createElement("div");
    node.className = "pc-photos";
    node.innerHTML = `<div class="pc-sec">📷 ${esc(t("pc_photos", { n: rels.length }))}</div><div class="pc-thumbs">${rels.slice(0, 6).map(rel =>
      `<button type="button" data-rel="${esc(rel)}"><img src="/api/media/thumb?sub=images&path=${encodeURIComponent(rel)}&w=160" alt=""></button>`).join("")}</div>`;
    node.addEventListener("click", e => { const b = e.target.closest("[data-rel]"); if (b) postToApp({ action: "openImage", rel: b.dataset.rel }); });
    return { node };
  },
  // Fuera de partida: clic en un país → su ficha
  onFreeClick(lat, lon) { const iso = countryAt(lat, lon); if (iso && GEO.byIso[iso]) showPlaceCard(GEO.byIso[iso]); },
};
