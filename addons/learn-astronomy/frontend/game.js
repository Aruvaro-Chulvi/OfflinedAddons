/* Aprende Astronomía — el juego: datos del cielo (los de la sección Cielo),
   mazos, preguntas y conexiones con Offlined. "Localizar sin perderse"
   (Fácil: 3 candidatas A/B/C) está en locate.js. */
"use strict";

const ASTRO = { consts: [], byConst: {}, stars: [], named: [], messier: [], solar: [], mw: null, byGid: {} };
const CDATA = "/vendor/celestial/data/";
const ZODIAC = ["Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Sgr", "Cap", "Aqr", "Psc"];
const LANGS10 = ["en", "es", "fr", "pt", "it", "de", "zh", "hi", "ar", "ru"];
const clean = s => String(s || "").replace(/[‎‏]/g, "").trim();
// Messier: tipo del catálogo → categoría del juego (los "pos" —asterismos, estrellas dobles— no entran)
const DSO_KIND = { s: "galaxy", e: "galaxy", i: "galaxy", sfr: "nebula", pn: "nebula", snr: "nebula", rn: "nebula", en: "nebula", oc: "open", gc: "globular" };
const DSO_ICON = { galaxy: "🌀", nebula: "☁️", open: "✨", globular: "🔮" };
const NEAR_DEG = { point: { 1: 10, 2: 6, 3: 3 }, const: { 1: 8, 2: 5, 3: 2 } };

// Sistema solar (datos de la NASA, redondeados). o = orden desde el Sol
const SOLAR = [
  { id: "sol", k: "body", kind: "star",  o: 0, diam: 1392700, moons: 0, au: 0, year: 0, color: "#ffd54a", sky: true,
    n: ["Sun", "Sol", "Soleil", "Sol", "Sole", "Sonne", "太阳", "सूर्य", "الشمس", "Солнце"] },
  { id: "mer", k: "body", kind: "rocky", o: 1, diam: 4879, moons: 0, au: 0.39, year: 88, color: "#c9bfae", sky: true,
    n: ["Mercury", "Mercurio", "Mercure", "Mercúrio", "Mercurio", "Merkur", "水星", "बुध", "عطارد", "Меркурий"] },
  { id: "ven", k: "body", kind: "rocky", o: 2, diam: 12104, moons: 0, au: 0.72, year: 225, color: "#f5e6b3", sky: true,
    n: ["Venus", "Venus", "Vénus", "Vénus", "Venere", "Venus", "金星", "शुक्र", "الزهرة", "Венера"] },
  { id: "ter", k: "body", kind: "rocky", o: 3, diam: 12742, moons: 1, au: 1, year: 365, color: "#6fa8ff", sky: false,
    n: ["Earth", "Tierra", "Terre", "Terra", "Terra", "Erde", "地球", "पृथ्वी", "الأرض", "Земля"] },
  { id: "mar", k: "body", kind: "rocky", o: 4, diam: 6779, moons: 2, au: 1.52, year: 687, color: "#ff7a50", sky: true,
    n: ["Mars", "Marte", "Mars", "Marte", "Marte", "Mars", "火星", "मंगल", "المريخ", "Марс"] },
  { id: "cer", k: "body", kind: "dwarf", o: 5, diam: 939, moons: 0, au: 2.77, year: 1682, color: "#aaa", sky: false,
    n: ["Ceres", "Ceres", "Cérès", "Ceres", "Cerere", "Ceres", "谷神星", "सेरेस", "سيريس", "Церера"] },
  { id: "jup", k: "body", kind: "gas",   o: 6, diam: 139820, moons: 95, au: 5.2, year: 4333, color: "#e8c9a0", sky: true,
    n: ["Jupiter", "Júpiter", "Jupiter", "Júpiter", "Giove", "Jupiter", "木星", "बृहस्पति", "المشتري", "Юпитер"] },
  { id: "sat", k: "body", kind: "gas",   o: 7, diam: 116460, moons: 146, au: 9.58, year: 10759, color: "#e6d27a", sky: true,
    n: ["Saturn", "Saturno", "Saturne", "Saturno", "Saturno", "Saturn", "土星", "शनि", "زحل", "Сатурн"] },
  { id: "ura", k: "body", kind: "ice",   o: 8, diam: 50724, moons: 28, au: 19.2, year: 30687, color: "#9fe3f0", sky: true,
    n: ["Uranus", "Urano", "Uranus", "Urano", "Urano", "Uranus", "天王星", "अरुण", "أورانوس", "Уран"] },
  { id: "nep", k: "body", kind: "ice",   o: 9, diam: 49244, moons: 16, au: 30.1, year: 60190, color: "#6f8cff", sky: true,
    n: ["Neptune", "Neptuno", "Neptune", "Neptuno", "Nettuno", "Neptun", "海王星", "वरुण", "نبتون", "Нептун"] },
  { id: "plu", k: "body", kind: "dwarf", o: 10, diam: 2377, moons: 5, au: 39.5, year: 90560, color: "#caa", sky: false,
    n: ["Pluto", "Plutón", "Pluton", "Plutão", "Plutone", "Pluto", "冥王星", "प्लूटो", "بلوتو", "Плутон"] },
  { id: "lun", k: "body", kind: "moon",  o: 3.5, diam: 3474, moons: 0, au: 1, year: 0, color: "#e5e7eb", sky: true,
    n: ["Moon", "Luna", "Lune", "Lua", "Luna", "Mond", "月球", "चंद्रमा", "القمر", "Луна"] },
];
const PLANETS_ORDER = ["mer", "ven", "ter", "mar", "jup", "sat", "ura", "nep"];
// Constelaciones "famosas": las que conviene aprender primero (filtro por defecto)
const FAMOUS = ["UMa", "UMi", "Cas", "Ori", "Cyg", "Lyr", "Aql", "Leo", "Sco", "Sgr", "Tau", "Gem", "CMa",
                "Peg", "And", "Per", "Boo", "Cru", "Cen", "Car"];
const LETTERS = ["A", "B", "C"];

// ── Hemisferio: el de tu ciudad; sin ciudad, el de la zona horaria; o el que elijas a mano ──
const SOUTH_TZ = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate|Port_Moresby|Tahiti|Rarotonga|Easter)|^America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Bahia|Recife|Fortaleza|Maceio|Belem|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Punta_Arenas|Araguaina|Noronha)|^Africa\/(Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Luanda|Lubumbashi|Blantyre|Dar_es_Salaam|Kigali|Bujumbura)|^Indian\/(Mauritius|Reunion|Antananarivo|Mayotte|Comoro)|^Atlantic\/(St_Helena|Stanley)|^Asia\/(Jakarta|Makassar|Jayapura|Dili)/;
function tzHemi() {
  try { return SOUTH_TZ.test(Intl.DateTimeFormat().resolvedOptions().timeZone || "") ? "south" : "north"; } catch { return "north"; }
}
function autoHemi() { const g = skyGeo(); return g ? (g.lat < 0 ? "south" : "north") : tzHemi(); }
function hemiNow() { return (_STORE.settings && _STORE.settings.hemi) || autoHemi(); }
// ¿Se ve bien (al menos 12° de altura al pasar por el sur/norte) desde ese hemisferio?
function visibleFrom(it, h = hemiNow()) {
  if (h === "both" || !it.ll || it.k === "body") return true;
  const g = skyGeo(), dec = it.ll[0];
  if (h === "north") { const lat = g && g.lat >= 0 ? g.lat : 40; return dec >= lat - 90 + 12; }
  const lat = g && g.lat < 0 ? g.lat : -35; return dec <= lat + 90 - 12;
}
function isFamous(it) {
  if (it.k === "const") return FAMOUS.includes(it.id);
  if (it.k === "star" || it.k === "dso") return it.tier === 1;
  return true;
}
function isZodiac(it) { return it.k === "const" ? it.zodiac : ZODIAC.includes(it.c); }
// Nombre dentro de una pregunta: el Sol, la Luna y la Tierra llevan artículo en muchos idiomas
function qName(it) { return it.k === "body" && ["sol", "lun", "ter"].includes(it.id) ? t("art_" + it.id) : objName(it); }
function objName(it) { return it.k === "dso" ? dsoLabel(it) : nm(it); }

function starColor(bv) {
  bv = Math.max(-0.4, Math.min(2, +bv || 0.6));
  if (bv < 0) return "#b7c8ff"; if (bv < 0.3) return "#dfe6ff"; if (bv < 0.6) return "#fff6e8";
  if (bv < 1.0) return "#ffe4b5"; if (bv < 1.5) return "#ffc98a"; return "#ffab70";
}
function toNames(obj, fallback) {
  const n = {};
  for (const l of LANGS10) n[l] = clean(obj && obj[l]) || fallback;
  return n;
}
function bestMonth(ra) {   // mes en que la constelación está alta a medianoche
  // el Sol está en AR 0h hacia el 21 de marzo y avanza 2 h por mes; a medianoche culmina AR(Sol)+12h
  const h = norm360(ra) / 15;
  const m = Math.floor((2.67 + ((h + 12) % 24) / 2) % 12);
  try { return new Intl.DateTimeFormat(LANG, { month: "long" }).format(new Date(2026, m, 15)); } catch { return String(m + 1); }
}
function skyGeo() { return _STORE.settings && _STORE.settings.loc; }
function refreshSolar(date = new Date()) {
  for (const b of ASTRO.solar) if (b.sky) { const [ra, dec] = bodyPosition(b.id, date); b.ll = [dec, ra]; }
}

const GAME = {
  id: "astro",
  decks: [
    { id: "constellations", icon: "✨" },
    { id: "stars", icon: "⭐" },
    { id: "messier", icon: "🌀" },
    { id: "solar", icon: "🪐" },
  ],
  reviewFirst: ["constellations", "solar"],
  filters: ["famous", "zodiac", "all"],
  defaultFilter: "famous",
  filterTitle: "h_sky",
  filterLabel: v => t("flt_" + v),
  filterOf: item => isZodiac(item) ? "zodiac" : isFamous(item) ? "famous" : "all",
  closeLabel: "5°",
  ranks: [{ from: 1, id: "stargazer", icon: "👀" }, { from: 5, id: "amateur", icon: "🔭" },
          { from: 10, id: "astronomer", icon: "🪐" }, { from: 15, id: "astrophysicist", icon: "🌌" }],
  dailyTemplates: [
    { t: "correct_deck", decks: ["constellations", "stars", "messier", "solar"], goal: 5, xp: 60 },
    { t: "correct_filter", filters: ["famous", "zodiac"], goal: 6, xp: 60 },
    { t: "review", goal: 1, xp: 80 }, { t: "combo", goal: 8, xp: 70 },
    { t: "where_close", goal: 3, xp: 70 },
  ],
  weeklyTemplates: [
    { t: "correct_any", goal: 60, xp: 300 }, { t: "master_new", goal: 8, xp: 300 }, { t: "play_days", goal: 4, xp: 250 },
    { t: "correct_deck", decks: ["constellations", "stars", "messier"], goal: 20, xp: 250 },
  ],
  achievements: [
    { id: "zodiac",   icon: "♈", test: () => ZODIAC.every(z => isMastered("constellations|" + z)) },
    { id: "const30",  icon: "✨", test: () => deckMastered("constellations") >= 30 },
    { id: "constall", icon: "🌌", test: () => ASTRO.consts.every(c => albumHas("constellations", c)) },
    { id: "stars20",  icon: "⭐", test: () => deckMastered("stars") >= 20 },
    { id: "marathon", icon: "🏃", test: () => ASTRO.messier.every(d => albumHas("messier", d)) },
    { id: "planets",  icon: "🪐", test: () => ASTRO.solar.every(b => isMastered("solar|" + b.id)) },
    { id: "astro15",  icon: "🎓", test: s => levelOf(s.xp) >= 15 },
  ],
  mapTools: [
    { id: "locBtn", icon: "📍", titleKey: "loc_btn", onClick: () => GAME.openLocation() },
  ],

  async loadData() {
    const get = f => fetch(CDATA + f).then(r => r.json());
    loadWikiTitles("/solar/wiki.json?v=3");   // títulos exactos de Wikipedia: los de Offlined (también los usan Cielo y Universo)
    const [cn, cl, cb, st, sn, ms, dn] = await Promise.all(["constellations.json", "constellations.lines.json", "constellations.bounds.json",
      "stars.6.json", "starnames.json", "messier.json", "dsonames.json"].map(get));
    // Constelaciones (Serpiente viene partida en dos: se une)
    const merge = (list, id, key) => {
      const parts = list.features.filter(f => f.id === id).map(f => f.geometry);
      const polys = [], lines = [];
      for (const g of parts) {
        if (g.type === "Polygon") polys.push(g.coordinates); else if (g.type === "MultiPolygon") polys.push(...g.coordinates);
        if (g.type === "MultiLineString") lines.push(...g.coordinates); else if (g.type === "LineString") lines.push(g.coordinates);
      }
      return key === "lines" ? { type: "MultiLineString", coordinates: lines } : { type: "MultiPolygon", coordinates: polys };
    };
    const seen = new Set();
    for (const f of cn.features) {
      if (seen.has(f.id)) continue; seen.add(f.id);
      const p = f.properties, disp = f.geometry.coordinates;
      const names = toNames(Object.assign({}, p, { en: p.name }), clean(p.name));   // en inglés se usa el nombre latino (Orion, Ursa Major…)
      if (typeof PT_CONST !== "undefined" && PT_CONST[f.id]) names.pt = PT_CONST[f.id];
      const c = { id: f.id, gid: "const:" + f.id, k: "const", n: names, ll: [disp[1], disp[0]], tier: +p.rank || 3,
                  zodiac: ZODIAC.includes(f.id), lines: merge(cl, f.id, "lines"), boundsGeom: merge(cb, f.id, "bounds") };
      c.hemi = c.ll[0] >= 0 ? "north" : "south"; c.grp = c.hemi;
      c.mLines = MAP.mg(c.lines); c.mBounds = MAP.mg(c.boundsGeom);
      let r = 0; const walk = a => { if (typeof a[0] === "number") r = Math.max(r, haversine(c.ll[0], c.ll[1], a[1], a[0], R_DEG)); else a.forEach(walk); };
      walk(c.boundsGeom.coordinates); c.radius = Math.min(r, 60);
      ASTRO.consts.push(c); ASTRO.byConst[c.id] = c; ASTRO.byGid[c.gid] = c;
    }
    // Estrellas (dibujo) y estrellas con nombre propio (mazo)
    const mag = {};
    for (const f of st.features) {
      const [lon, lat] = f.geometry.coordinates;
      ASTRO.stars.push({ ml: [-lon, lat], mag: f.properties.mag, col: starColor(f.properties.bv) });
      mag[f.id] = { mag: f.properties.mag, ll: [lat, lon] };
    }
    ASTRO.stars.sort((a, b) => b.mag - a.mag);
    for (const [hip, s] of Object.entries(sn)) {
      const m = mag[hip]; if (!s.name || !m || m.mag > 2.6) continue;
      const it = { id: hip, gid: "star:" + hip, k: "star", n: toNames(Object.assign({}, s, { en: s.name }), clean(s.name)), ll: m.ll, mag: m.mag, c: s.c,
                   tier: m.mag < 1 ? 1 : m.mag < 1.9 ? 2 : 3 };
      it.hemi = it.ll[0] >= 0 ? "north" : "south"; it.grp = it.hemi;
      ASTRO.named.push(it); ASTRO.byGid[it.gid] = it;
    }
    // Messier (nombre común traducido con dsonames si lo tiene)
    for (const f of ms.features) {
      const p = f.properties, kind = DSO_KIND[p.type]; if (!kind) continue;
      const [lon, lat] = f.geometry.coordinates, alt = clean(p.alt);
      const common = alt ? toNames(Object.assign({}, dn[p.desig] || {}, { en: alt }), alt) : null;
      const it = { id: p.name, gid: "dso:" + p.name, k: "dso", code: p.name, desig: p.desig, kind, mag: +p.mag || 9, ll: [lat, lon],
                   common, n: common || toNames({}, p.name) };
      it.tier = common && it.mag <= 6.5 ? 1 : it.mag <= 7.6 ? 2 : 3;
      it.hemi = it.ll[0] >= 0 ? "north" : "south"; it.grp = it.kind;
      ASTRO.messier.push(it); ASTRO.byGid[it.gid] = it;
    }
    // Sistema solar
    for (const b of SOLAR) {
      const it = Object.assign({}, b, { gid: "body:" + b.id, n: Object.fromEntries(LANGS10.map((l, i) => [l, b.n[i]])), ll: [0, 0], hemi: "all", grp: b.kind,
                                         tier: ["sol", "lun", "ter", "mar", "jup", "sat", "ven", "mer"].includes(b.id) ? 1 : 2 });
      ASTRO.solar.push(it); ASTRO.byGid[it.gid] = it;
    }
    refreshSolar();
    // Constelación de cada Messier (fronteras oficiales) y de las estrellas que no la traen
    for (const d of [...ASTRO.messier, ...ASTRO.named.filter(s => !ASTRO.byConst[s.c])]) { const c = constellationAt(d.ll[0], d.ll[1]); d.c = c ? c.id : null; }
    // Vía Láctea (decorativa, se carga después)
    get("mw.json").then(mw => { ASTRO.mw = mw.features.filter(f => ["ol1", "ol2"].includes(f.id)).map(f => MAP.mg(f.geometry)); MAP.draw(); }).catch(() => {});
  },
  deckItems(deckId, filter = "all", diff = 3) {
    let arr = { constellations: ASTRO.consts, stars: ASTRO.named, messier: ASTRO.messier, solar: ASTRO.solar }[deckId] || [];
    if (deckId === "solar") return arr.filter(i => (i.tier || 3) <= diff);
    const h = hemiNow();
    arr = arr.filter(i => visibleFrom(i, h));
    if (filter === "zodiac") arr = arr.filter(isZodiac);
    if (filter === "famous") return arr.filter(isFamous);   // las famosas, en cualquier dificultad
    return arr.filter(i => (i.tier || 3) <= diff);
  },
  itemOf(deckId, id) { return ASTRO.byGid[{ constellations: "const:", stars: "star:", messier: "dso:", solar: "body:" }[deckId] + id]; },
  itemByGid: gid => ASTRO.byGid[gid],
  cardLabel: (deckId, it) => objName(it),
  qKindLabel: q => q.kindKey ? `${q.kindIcon || ""} ${t(q.kindKey)}` : `${deckById(q.deckId).icon} ${t("deck_" + q.deckId)}`,
  fmtDist: d => `${fmtNum(Math.round(d))}°`,

  // ── Preguntas ──────────────────────────────────────────────────────────
  buildQuestion(deckId, item, mode, nx) {
    const diff = (Q.s && Q.s.cfg.diff) || 1;
    let T = [];
    if (item.k === "body" && item.sky) refreshSolar(new Date());
    const planetish = PLANETS_ORDER.includes(item.id) || item.kind === "dwarf";
    switch (item.k) {
      case "const": T.push("pick_name", "figure"); if (item.zodiac) T.push("zodiac"); T.push("locate", "locate"); break;
      case "star":  T.push("pick_name", "brighter"); if (item.c) T.push("in_const"); T.push("locate", "locate"); break;
      case "dso":   T.push("kind_dso"); if (item.c) T.push("in_const"); if (item.common) T.push("pick_name"); if (item.tier < 3) T.push("locate"); break;
      case "body":  T.push("kind_body"); if (item.id !== "sol") T.push("bigger"); if (planetish) T.push("order", "moons"); if (item.sky) T.push("locate"); break;
    }
    const forced = nx && nx.forced;
    let type = forced && T.includes(forced) ? forced : pick(T);
    // Fácil: en vez de tocar en cualquier punto del cielo, elegir entre 3 candidatas marcadas
    if (type === "locate" && diff === 1) { const q3 = pick3Question(deckId, item); if (q3) return q3; }
    const q = { deckId, item, type };
    const pool = this.pool(item);
    const four = (list, nameFn = nm) => shuffle([item, ...distractors(item, list, 3, nameFn)]);
    switch (type) {
      case "locate":
        q.expects = "map"; q.prompt = t("q_locate", { name: qName(item) }); break;
      case "pick_name":
        q.expects = "choice"; q.showOnMap = true;
        q.prompt = t({ const: "q_which_const", star: "q_which_star", dso: "q_which_dso" }[item.k]);
        q.choices = four(item.k === "dso" ? pool.filter(d => d.common) : pool).map(x => ({ label: nm(x), ok: x === item })); break;
      case "figure":
        q.expects = "choice"; q.prompt = t("q_figure"); q.visual = figureSVG(item);
        q.choices = four(pool).map(x => ({ label: nm(x), ok: x === item })); break;
      case "zodiac": {
        q.expects = "choice"; q.prompt = t("q_zodiac"); q.noMap = false;
        const others = shuffle(ASTRO.consts.filter(c => !c.zodiac && c.tier <= 2)).slice(0, 3);
        q.choices = shuffle([item, ...others]).map(x => ({ label: nm(x), ok: x === item })); break;
      }
      case "in_const": {
        q.expects = "choice";
        q.prompt = t("q_in_const", { name: item.k === "dso" ? dsoLabel(item) : nm(item) });
        const right = ASTRO.byConst[item.c];
        const wrong = distractors(right, ASTRO.consts.filter(c => c.tier <= 2 || c.hemi === right.hemi), 3);
        q.choices = shuffle([right, ...wrong]).map(x => ({ label: nm(x), ok: x === right })); break;
      }
      case "brighter": {
        const other = shuffle(ASTRO.named.filter(s => Math.abs(s.mag - item.mag) > 0.35 && s !== item))[0];
        q.expects = "choice"; q.prompt = t("q_brighter");
        const a = shuffle([item, other]), win = a[0].mag < a[1].mag ? a[0] : a[1];
        q.choices = a.map(x => ({ label: nm(x), ok: x === win, sub: ASTRO.byConst[x.c] ? nm(ASTRO.byConst[x.c]) : "" }));
        q.reveal = a; q.winner = win; break;
      }
      case "kind_dso": {
        q.expects = "choice"; q.prompt = t("q_kind_dso", { name: dsoLabel(item) }); q.showOnMap = true;
        q.choices = ["galaxy", "nebula", "open", "globular"].map(k => ({ label: t("dk_" + k), ok: k === item.kind, mini: DSO_ICON[k] }));
        break;
      }
      case "kind_body": {
        q.expects = "choice"; q.prompt = t("q_kind_body", { name: qName(item) }); q.noMap = !item.sky;
        const kinds = shuffle(["star", "rocky", "gas", "ice", "dwarf", "moon"].filter(k => k !== item.kind)).slice(0, 3);
        q.choices = shuffle([item.kind, ...kinds]).map(k => ({ label: t("bk_" + k), ok: k === item.kind })); break;
      }
      case "order": {
        q.expects = "order"; q.prompt = t("q_order_sun"); q.orderHint = t("order_hint_sun"); q.noMap = true;
        const planets = ASTRO.solar.filter(b => PLANETS_ORDER.includes(b.id) || b.kind === "dwarf");
        q.set = shuffle([item, ...shuffle(planets.filter(b => b !== item)).slice(0, 3)]);
        q.answer = [...q.set].sort((a, b) => a.o - b.o); break;
      }
      case "bigger": case "moons": {
        const key = type === "bigger" ? "diam" : "moons";
        const cands = ASTRO.solar.filter(b => b !== item && b[key] !== item[key] && b.id !== "sol" && (key === "diam" || PLANETS_ORDER.includes(b.id) || b.kind === "dwarf"));
        const other = pick(cands);
        q.expects = "choice"; q.noMap = true; q.prompt = t(type === "bigger" ? "q_bigger" : "q_moons");
        const a = shuffle([item, other]), win = a[0][key] > a[1][key] ? a[0] : a[1];
        q.choices = a.map(x => ({ label: nm(x), ok: x === win })); q.winner = win; break;
      }
    }
    return q;
  },
  pool(item) {
    if (item.k === "const") return ASTRO.consts;
    if (item.k === "star") return ASTRO.named;
    if (item.k === "dso") return ASTRO.messier;
    return ASTRO.solar;
  },
  evalMap(q, ans, diff) {
    const it = q.item;
    let d;
    if (it.k === "const") {
      const hit = constellationAt(ans.lat, ans.lon);
      d = hit === it ? 0 : haversine(ans.lat, ans.lon, ...MAP.nearestPoint(ans.lat, ans.lon, it), R_DEG);
      return { ok: d <= NEAR_DEG.const[diff], dist: Math.round(d), close: d < 5 };
    }
    d = haversine(ans.lat, ans.lon, it.ll[0], it.ll[1], R_DEG);
    return { ok: d <= NEAR_DEG.point[diff], dist: Math.round(d), close: d < 5 };
  },
  answerLabel(q) {
    if (q.type === "pick3") return objName(q.item);
    if (q.type === "in_const") return nm(ASTRO.byConst[q.item.c]);
    if (q.type === "kind_dso") return t("dk_" + q.item.kind);
    if (q.type === "kind_body") return t("bk_" + q.item.kind);
    if (q.type === "order") return q.answer.map(nm).join(" → ");
    if (q.winner) return nm(q.winner);
    return q.item.k === "dso" ? dsoLabel(q.item) : nm(q.item);
  },

  playView(cfg) {
    if (cfg.filter === "all" || cfg.filter === "famous") MAP.home(); else MAP.region(cfg.filter);
  },
  afterShow(q) { if (q.type === "pick3") pick3Show(q); },
  // Preguntas de mapa en el atlas: gira el cielo para que el objetivo quede a la vista, pero no en el centro
  beforeMapQuestion(q) {
    const dec = q.item.ll[0], ra = q.item.ll[1];
    if (haversine(MAP.center[1], MAP.center[0], dec, ra, R_DEG) < 65 && MAP.scale <= MAP._baseScale * 1.3) return;
    const ang = Math.random() * 2 * Math.PI, off = 30 + Math.random() * 25;
    const cdec = Math.max(-75, Math.min(75, dec + off * Math.sin(ang)));
    MAP.animateTo([norm180(ra + off * Math.cos(ang) / Math.max(0.35, Math.cos(dec * DEG))), cdec], MAP._baseScale);
  },
  // ── Tu ciudad: decide el hemisferio (ciudades de GeoNames, sin conexión) ──
  extraShell: () => `<div id="locDlg" class="overlay" hidden><div class="panel confirm loc-dlg">
      <div class="cf-title">${esc(t("loc_title"))}</div><p class="muted small" id="locCur"></p>
      <input type="search" id="locInput" class="loc-input" placeholder="${esc(t("loc_ph"))}" autocomplete="off">
      <div id="locList" class="loc-list"></div>
      <div class="cf-actions"><button type="button" class="ui-btn ui-btn--secondary" id="locCancel">${esc(t("cancel"))}</button></div></div></div>`,
  async openLocation(then) {
    const dlg = $("#locDlg"), inp = $("#locInput"), list = $("#locList");
    const g = skyGeo();
    $("#locCur").textContent = g ? t("loc_current", { name: g.name }) : "";
    dlg.hidden = false; inp.value = ""; list.innerHTML = ""; inp.focus();
    if (!ASTRO.cities) { try { ASTRO.cities = await fetch("/geo/cities.json").then(r => r.json()); } catch { ASTRO.cities = { cities: [], countries: {} }; } }
    const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    inp.oninput = () => {
      const qv = norm(inp.value.trim()); if (qv.length < 2) { list.innerHTML = ""; return; }
      const hits = [];
      for (const c of ASTRO.cities.cities) { if (norm(c[0]).startsWith(qv)) hits.push(c); if (hits.length >= 12) break; }
      list.innerHTML = hits.map((c, i) => `<button type="button" class="loc-item" data-i="${i}">${esc(c[0])}<small>${esc(ASTRO.cities.countries[c[1]] || c[1])}</small></button>`).join("");
      list.onclick = e => {
        const b = e.target.closest("[data-i]"); if (!b) return;
        const c = hits[+b.dataset.i];
        _STORE.settings.loc = { name: c[0], lat: c[2], lon: c[3] }; saveStore();
        if (typeof renderPlay === "function") renderPlay();
        dlg.hidden = true; toast(t("loc_saved", { name: c[0] }));
        if (then) then();
      };
    };
    $("#locCancel").onclick = () => { dlg.hidden = true; };
  },

  // ── Ficha y conexiones ─────────────────────────────────────────────────
  placeHtml(it) {
    const f = [];
    const cst = it.c && ASTRO.byConst[it.c];
    if (it.k === "const") {
      f.push(["🧭", t("f_hemi"), t("hemi_" + it.hemi)]);
      if (it.zodiac) f.push(["♈", t("f_zodiac"), ""]);
      f.push(["🗓️", t("f_best_month"), bestMonth(it.ll[1])]);
      const br = ASTRO.named.filter(s => s.c === it.id).sort((a, b) => a.mag - b.mag)[0];
      if (br) f.push(["⭐", t("f_brightest"), nm(br)]);
    } else if (it.k === "star") {
      if (cst) f.push(["✨", t("f_const"), nm(cst)]);
      f.push(["💡", t("f_magnitude"), fmtNum(it.mag)]);
    } else if (it.k === "dso") {
      f.push([DSO_ICON[it.kind], t("f_type"), t("dk_" + it.kind)]);
      if (cst) f.push(["✨", t("f_const"), nm(cst)]);
      f.push(["💡", t("f_magnitude"), fmtNum(it.mag)]);
      if (it.desig) f.push(["📚", t("f_catalog"), `${it.code} · ${it.desig}`]);
    } else {
      f.push(["🪐", t("f_type"), t("bk_" + it.kind)]);
      f.push(["📏", t("f_diameter"), fmtNum(it.diam) + " km"]);
      if (it.kind !== "star" && it.kind !== "moon") f.push(["🌙", t("f_moons"), fmtNum(it.moons)]);
      if (it.au && it.kind !== "moon") f.push(["☀️", t("f_dist_sun"), fmtNum(it.au) + " UA"]);
      if (it.year && it.kind !== "moon") f.push(["🔄", t("f_year"), t("f_days", { n: fmtNum(it.year) })]);
    }
    const kindLbl = it.k === "body" ? t("bk_" + it.kind) : t("kind_" + it.k);
    const title = it.k === "dso" ? dsoLabel(it) : nm(it);
    const icon = it.k === "const" ? figureSVG(it, 52) : it.k === "body" ? planetSVG(it.id, 52) : `<span class="pc-ico">${it.k === "dso" ? DSO_ICON[it.kind] : "⭐"}</span>`;
    return `<div class="pc-head">${icon}<div><div class="pc-name">${esc(title)}</div><div class="pc-kind">${esc(kindLbl)}</div></div></div>
      <dl class="pc-facts">${f.map(([i, k, v]) => `<div><dt>${i} ${esc(k)}</dt>${v ? `<dd>${esc(v)}</dd>` : ""}</div>`).join("")}</dl>
      <div class="pc-links" id="pcLinks" data-id="${esc(it.gid)}"></div>`;
  },
  wikiTitle: it => wikiTitleOf(it.gid),
  wikiNames(it) {
    const n = nm(it);
    if (it.k === "const") return [`${n} (${t("wiki_const")})`, n];
    if (it.k === "star") return [n, `${n} (${t("wiki_star")})`];
    if (it.k === "dso") return [it.common ? nm(it) : null, `Messier ${it.code.slice(1)}`, it.code].filter(Boolean);
    return [`${n} (${t(it.kind === "star" ? "wiki_star" : "wiki_planet")})`, n];
  },
  linkButtons: it => [
    ...((it.sky === false || !it.ll) ? [] : [{ id: "sky", label: "🌙 " + esc(t("pc_sky")),
      run: () => postToApp({ action: "openSky", ra: it.ll[1], dec: it.ll[0], key: it.gid, name: objName(it) }) }]),
    // Sistema Solar 3D (menú Mundo)
    ...(it.k === "body" ? [{ id: "solar3d", label: "🪐 " + esc(t("pc_solar3d")), run: () => postToApp({ action: "openSolar", id: it.id }) }] : []),
  ],
  // Tus observaciones del cuaderno de Cielo que mencionan el objeto
  async extraLinks(it) {
    if (!ASTRO.obs) {
      try { const r = await fetch("/api/media/file?sub=files&path=" + encodeURIComponent("sky_observations/observations.json")); ASTRO.obs = r.ok ? await r.json() : []; }
      catch { ASTRO.obs = []; }
    }
    const keys = [...new Set(Object.values(it.n || {}).concat(it.code ? [it.code, "Messier " + it.code.slice(1)] : []))]
      .filter(k => k && k.length > 2).map(k => k.toLowerCase());
    const mine = (Array.isArray(ASTRO.obs) ? ASTRO.obs : []).filter(o => {
      const txt = ((o.title || "") + " " + (o.body || "")).toLowerCase();
      return keys.some(k => new RegExp("(^|[^\\p{L}\\p{N}])" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^\\p{L}\\p{N}])", "u").test(txt));
    });
    const node = document.createElement("div");
    node.className = "pc-obs";
    node.innerHTML = mine.length ? `<div class="pc-sec">🔭 ${esc(t("pc_obs", { n: mine.length }))}</div>` +
      mine.slice(0, 4).map(o => `<button type="button" class="pc-obs-item" data-obs="${esc(o.id)}"><b>${esc(o.title || "—")}</b><small>${esc((o.date || "").slice(0, 10))}</small></button>`).join("") : "";
    node.addEventListener("click", e => { const b = e.target.closest("[data-obs]"); if (b) postToApp({ action: "openSkyLog", id: b.dataset.obs }); });
    return { node, buttons: [{ id: "note", label: "✍️ " + esc(t("pc_note")), run: () => postToApp({ action: "openSkyLog", newTitle: objName(it) }) }] };
  },
  filterExtraHtml: () => `<h3>${esc(t("h_hemi"))}</h3><div class="seg" id="hemiSeg">${["north", "south", "both"].map(h =>
    `<button type="button" data-hemi="${h}">${esc(t("hemi_opt_" + h))}</button>`).join("")}</div><p class="muted small" id="hemiHint"></p>`,
  renderPlayExtra() {
    const h = hemiNow(), g = skyGeo(), manual = !!_STORE.settings.hemi;
    $$("#hemiSeg button").forEach(b => b.classList.toggle("active", b.dataset.hemi === h));
    $("#hemiHint").innerHTML = manual
      ? `${esc(t("hemi_manual"))} · <button type="button" class="link-btn" id="hemiAuto">${esc(t("hemi_reset"))}</button>`
      : esc(g ? t("hemi_auto_loc", { name: g.name }) : t("hemi_auto_tz"));
    $("#hemiAuto")?.addEventListener("click", () => { delete _STORE.settings.hemi; saveStore(); refreshAll(); });
  },
  bindUi() {
    $("#hemiSeg").addEventListener("click", e => {
      const b = e.target.closest("[data-hemi]"); if (!b) return;
      if (b.dataset.hemi === autoHemi()) delete _STORE.settings.hemi; else _STORE.settings.hemi = b.dataset.hemi;
      saveStore(); refreshAll();
      if (!document.body.classList.contains("in-game") && b.dataset.hemi !== "both") MAP.region(b.dataset.hemi);
    });
  },
  onFreeClick(lat, lon) { const c = constellationAt(lat, lon); if (c) showPlaceCard(c); },
  afterInit() {
    MAP.draw();
    setInterval(() => { if (!Q.s) { refreshSolar(new Date()); MAP.draw(); } }, 60000);
  },
};
function dsoLabel(d) { return d.common ? `${d.code} · ${nm(d)}` : d.code; }
