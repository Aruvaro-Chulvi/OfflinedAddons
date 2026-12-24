/* Aprende (motor común de Aprende Geografía y Aprende Astronomía):
   guardado, repaso espaciado, XP, rachas, retos y logros.
   Cada juego define un objeto global GAME (ver learn/<juego>/game.js). */
"use strict";

const LANG = (new URLSearchParams(location.search).get("lang") || "es").slice(0, 2).toLowerCase();

// Nombre de un elemento en el idioma activo ({n: {es, en…}} o el propio objeto de nombres)
function nm(obj) {
  if (!obj) return "";
  const n = obj.n || obj;
  return n[LANG] || n.en || n.es || "";
}

// ── Mazos (los define cada juego) ────────────────────────────────────────
function deckById(id) { return GAME.decks.find(d => d.id === id); }
function deckItems(deckId, filter = "all") { return GAME.deckItems(deckId, filter); }
function cardKey(deckId, item) { return deckId + "|" + item.id; }
function cardItem(key) {
  const i = key.indexOf("|");
  const deckId = key.slice(0, i), id = key.slice(i + 1);
  return { deckId, item: deckById(deckId) ? GAME.itemOf(deckId, id) : null };
}

// ── Guardado (Offlined Data/Database/learn/<juego>.json) ─────────────────
const STORE_VER = 2;
let _STORE = { settings: {} };   // Offlined puede avisar (pantalla completa) antes de cargar lo guardado
let _saveTimer = null;
const _storeUrl = () => `/api/learn/${GAME.id}/storage`;
function freshStore() {
  return { v: STORE_VER, xp: 0, cards: {}, days: {}, streak: { cur: 0, best: 0, last: "" },
           records: {}, ach: [], chal: {}, stats: { answers: 0, correct: 0 }, settings: {} };
}
// Si la carga FALLA (servidor ocupado, archivo dañado…) no se guarda nada en
// esta sesión: antes se jugaba con un progreso vacío y al salir se escribía
// encima del real (XP, rachas y logros perdidos).
let _storeLoadFailed = false;
async function loadStore() {
  try {
    const r = await fetch(_storeUrl());
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const d = (j && j.data) || {};
    _STORE = d.v === STORE_VER ? Object.assign(freshStore(), d) : freshStore();
    _storeLoadFailed = false;
  } catch (e) {
    console.warn("[learn] No se pudo cargar el progreso; no se guardará en esta sesión:", e);
    _STORE = freshStore();
    _storeLoadFailed = true;
  }
}
function saveStore() {
  if (_storeLoadFailed) return;
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    fetch(_storeUrl(), { method: "POST", headers: { "Content-Type": "application/json" },
                         body: JSON.stringify({ data: _STORE }) }).catch(() => {});
  }, 400);
}
function flushStore() {
  if (_storeLoadFailed) return;
  // keepalive: la petición termina aunque Offlined cierre el panel del addon justo después
  try { fetch(_storeUrl(), { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: _STORE }) }).catch(() => {}); } catch {}
}
window.addEventListener("pagehide", flushStore);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushStore(); });
function resetStore() { _storeLoadFailed = false; _STORE = freshStore(); saveStore(); flushStore(); }

// ── Fechas locales (YYYY-MM-DD) ──────────────────────────────────────────
function dayStr(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function addDays(s, n) { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return dayStr(d); }
function weekStr(d = new Date()) {
  const t = new Date(d); t.setHours(12); t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return dayStr(t);
}

// ── Repaso espaciado (cajas de Leitner) ──────────────────────────────────
const BOX_DAYS = [0, 1, 3, 7, 16, 35, 80];
const MASTER_BOX = 4;
function card(key) { return _STORE.cards[key]; }
function recordAnswer(key, ok) {
  const today = dayStr();
  // key null: pregunta sin tarjeta de repaso
  const c = key ? (_STORE.cards[key] || { b: 0, due: today, n: 0, ok: 0, last: "" }) : null;
  if (c) {
    c.n++; if (ok) c.ok++;
    c.b = ok ? Math.min(c.b + 1, BOX_DAYS.length - 1) : Math.max(0, c.b - 2);
    c.due = addDays(today, BOX_DAYS[c.b]);
    c.last = today;
    _STORE.cards[key] = c;
  }
  const d = _STORE.days[today] || { a: 0, c: 0, xp: 0 };
  d.a++; if (ok) d.c++;
  _STORE.days[today] = d;
  _STORE.stats.answers++; if (ok) _STORE.stats.correct++;
  touchStreak();
  saveStore();
  return c;
}
function isMastered(key) { const c = card(key); return !!c && c.b >= MASTER_BOX; }

// Repaso del día: vencidas primero; si faltan, novedades fáciles de varios mazos (máx. 3 por mazo)
function dailyReviewKeys(n = 10) {
  const today = dayStr();
  const due = Object.entries(_STORE.cards)
    .filter(([k, c]) => c.due <= today && cardItem(k).item)
    .sort((a, b) => (a[1].b - b[1].b) || (a[1].due < b[1].due ? -1 : 1))
    .map(([k]) => k);
  const out = due.slice(0, n);
  if (out.length < n) {
    const first = GAME.reviewFirst || [];
    const order = shuffle(GAME.reviewDecks || GAME.decks.filter(d => !d.hidden).map(d => d.id));
    order.sort((a, b) => first.includes(b) - first.includes(a));
    for (const deckId of order) {
      let added = 0;
      for (const it of shuffle(deckItems(deckId, "all", 1))) {
        const k = cardKey(deckId, it);
        if (!_STORE.cards[k] && !out.includes(k)) { out.push(k); added++; }
        if (out.length >= n || added >= 3) break;
      }
      if (out.length >= n) break;
    }
  }
  return out.slice(0, n);
}
function dueCount() { const today = dayStr(); return Object.values(_STORE.cards).filter(c => c.due <= today).length; }
function reviewDoneToday() { return !!(_STORE.days[dayStr()] || {}).reviewDone; }

// ── XP, niveles y rangos ─────────────────────────────────────────────────
const LEVEL_XP = [0, 150, 400, 750, 1200, 1800, 2600, 3600, 4800, 6300, 8000, 10000, 12500, 15500, 19000, 23000, 28000, 34000, 41000, 50000];
function levelOf(xp) { let lv = 1; for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) lv = i + 1; return lv; }
function levelProgress(xp) {
  const lv = levelOf(xp);
  if (lv >= LEVEL_XP.length) return { lv, pct: 100, next: null };
  const a = LEVEL_XP[lv - 1], b = LEVEL_XP[lv];
  return { lv, pct: Math.round((xp - a) / (b - a) * 100), next: b - xp };
}
function rankOf(lv) { let r = GAME.ranks[0]; for (const x of GAME.ranks) if (lv >= x.from) r = x; return r; }
function addXP(n) {
  _STORE.xp += n;
  const d = _STORE.days[dayStr()] || { a: 0, c: 0, xp: 0 };
  d.xp = (d.xp || 0) + n; _STORE.days[dayStr()] = d;
  saveStore();
}

// ── Racha de días y objetivo diario ──────────────────────────────────────
function touchStreak() {
  const today = dayStr(), s = _STORE.streak;
  if (s.last === today) return;
  if (s.last && s.last > today) return;   // reloj atrasado tras jugar «en el futuro»: no se reinicia ni se suma (B3)
  s.cur = (s.last === addDays(today, -1)) ? s.cur + 1 : 1;
  s.last = today;
  s.best = Math.max(s.best || 0, s.cur);
}
function streakNow() {
  const s = _STORE.streak, today = dayStr();
  return (s.last === today || s.last === addDays(today, -1)) ? s.cur : 0;
}
const DAILY_GOAL = 10;
function todayAnswers() { return (_STORE.days[dayStr()] || {}).a || 0; }

// ── Retos diarios y semanales (deterministas por fecha) ──────────────────
// Tipos: correct_deck, correct_filter, correct_any, review, combo,
// where_close, master_new, play_days. Las plantillas las da cada juego.
function seeded(seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
function buildChallenges(kind) {
  const period = kind === "daily" ? dayStr() : weekStr();
  const store = _STORE.chal[kind];
  if (store && store.period === period) {
    // retos guardados por el antiguo addon: "correct_cont" es hoy "correct_filter" (se conserva el progreso)
    for (const ch of store.list) if (ch.t === "correct_cont") { ch.t = "correct_filter"; ch.filter = ch.cont; delete ch.cont; }
    // retos de "juega una partida de <modo>": ya no hay modos de juego, se quitan
    store.list = store.list.filter(ch => ch.t !== "mode");
    return store.list;
  }
  const rnd = seeded(GAME.id + kind + period);
  const pool = [...(kind === "daily" ? GAME.dailyTemplates : GAME.weeklyTemplates)];
  const list = [];
  while (list.length < 3 && pool.length) {
    const tpl = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    const ch = { t: tpl.t, goal: tpl.goal, xp: tpl.xp, prog: 0, done: false };
    if (tpl.decks) ch.deck = tpl.decks[Math.floor(rnd() * tpl.decks.length)];
    if (tpl.filters) ch.filter = tpl.filters[Math.floor(rnd() * tpl.filters.length)];
    list.push(ch);
  }
  _STORE.chal[kind] = { period, list };
  saveStore();
  return list;
}
function challengeEvent(ev) {
  const done = [];
  for (const kind of ["daily", "weekly"]) {
    for (const ch of buildChallenges(kind)) {
      if (ch.done) continue;
      let inc = 0;
      switch (ch.t) {
        case "correct_deck":   inc = (ev.type === "answer" && ev.ok && ev.deck === ch.deck) ? 1 : 0; break;
        case "correct_filter": inc = (ev.type === "answer" && ev.ok && ev.filter === ch.filter) ? 1 : 0; break;
        case "correct_any":    inc = (ev.type === "answer" && ev.ok) ? 1 : 0; break;
        case "review":         inc = ev.type === "review_done" ? 1 : 0; break;
        case "combo":          if (ev.type === "answer" && ev.ok) ch.prog = Math.max(ch.prog, ev.combo); break;
        case "where_close":    inc = (ev.type === "answer" && ev.ok && ev.close) ? 1 : 0; break;
        case "master_new":     inc = ev.type === "mastered" ? 1 : 0; break;
        case "play_days":      if (ev.type === "answer") ch.prog = weekPlayDays(); break;
      }
      ch.prog = Math.min(ch.goal, ch.prog + inc);
      if (ch.prog >= ch.goal && !ch.done) { ch.done = true; addXP(ch.xp); done.push(ch); }
    }
  }
  saveStore();
  return done;
}
function weekPlayDays() {
  const start = weekStr(); let n = 0;
  for (let i = 0; i < 7; i++) if ((_STORE.days[addDays(start, i)] || {}).a) n++;
  return n;
}

// ── Logros (comunes + los de cada juego) ─────────────────────────────────
const COMMON_ACHS = [
  { id: "first",    icon: "🌱", test: s => s.stats.correct >= 1 },
  { id: "c100",     icon: "💯", test: s => s.stats.correct >= 100 },
  { id: "c1000",    icon: "🏅", test: s => s.stats.correct >= 1000 },
  { id: "streak7",  icon: "🔥", test: s => (s.streak.best || 0) >= 7 },
  { id: "streak30", icon: "🌋", test: s => (s.streak.best || 0) >= 30 },
];
function allAchievements() { return [...COMMON_ACHS, ...GAME.achievements]; }
function checkAchievements() {
  const got = new Set(_STORE.ach), fresh = [];
  for (const a of allAchievements()) if (!got.has(a.id) && a.test(_STORE)) { got.add(a.id); fresh.push(a); }
  if (fresh.length) { _STORE.ach = [...got]; saveStore(); }
  return fresh;
}
function deckMastered(deckId) {
  return Object.entries(_STORE.cards).filter(([k, c]) => k.startsWith(deckId + "|") && c.b >= MASTER_BOX).length;
}
// Álbumes: una lámina se consigue al acertar esa tarjeta dos veces
function albumHas(deckId, item) { const c = card(cardKey(deckId, item)); return !!c && c.ok >= 2; }
function albumCount(deckId) { return deckItems(deckId).filter(i => albumHas(deckId, i)).length; }

// ── Utilidades (geometría esférica: sirve para la Tierra y para el cielo) ─
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
// Distancia de círculo máximo. R = 6371 → km; R = 180/π → grados (cielo)
const R_KM = 6371, R_DEG = 180 / Math.PI;
function haversine(la1, lo1, la2, lo2, R = R_KM) {
  const dLa = (la2 - la1) * Math.PI / 180, dLo = (lo2 - lo1) * Math.PI / 180;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(la1 * Math.PI / 180) * Math.cos(la2 * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
// Distancia de un punto a una geometría GeoJSON (0 si cae dentro de un polígono)
function distToGeom(lat, lon, g, R = R_KM) {
  if (!g) return Infinity;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : null;
  if (polys && polys.some(p => pointInPoly(lon, lat, p))) return 0;
  if (g.type === "Point") return haversine(lat, lon, g.coordinates[1], g.coordinates[0], R);
  const lines = [];
  if (polys) polys.forEach(p => p.forEach(r => lines.push(r)));
  else if (g.type === "LineString") lines.push(g.coordinates);
  else if (g.type === "MultiLineString") g.coordinates.forEach(l => lines.push(l));
  let best = Infinity;
  const kx = Math.cos(lat * Math.PI / 180);
  for (const L of lines) {
    for (let i = 0; i < L.length - 1; i++) {
      const [ax, ay] = L[i], [bx, by] = L[i + 1];
      const px = (lon - ax) * kx, py = lat - ay, vx = (bx - ax) * kx, vy = by - ay;
      const tt = Math.max(0, Math.min(1, (px * vx + py * vy) / ((vx * vx + vy * vy) || 1)));
      best = Math.min(best, haversine(lat, lon, ay + (by - ay) * tt, ax + (bx - ax) * tt, R));
    }
  }
  return best;
}
function pointInPoly(x, y, rings) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
    }
  }
  return inside;
}
function geomBounds(g) {
  let W = 180, S = 90, E = -180, N = -90;
  const walk = a => { if (typeof a[0] === "number") { W = Math.min(W, a[0]); E = Math.max(E, a[0]); S = Math.min(S, a[1]); N = Math.max(N, a[1]); } else a.forEach(walk); };
  if (g) walk(g.coordinates);
  return [W, S, E, N];
}
// Distractores del mismo tipo (mejor si comparten grupo) y con nombre distinto
function distractors(item, pool, n, nameFn = nm, groupKey = "grp") {
  const own = nameFn(item);
  const same = shuffle(pool.filter(x => x !== item && x[groupKey] && x[groupKey] === item[groupKey]));
  const other = shuffle(pool.filter(x => x !== item && !(x[groupKey] && x[groupKey] === item[groupKey])));
  const out = [], seen = new Set([own]);
  for (const x of [...same, ...other]) {
    const nmx = nameFn(x);
    if (!nmx || seen.has(nmx)) continue;
    seen.add(nmx); out.push(x);
    if (out.length >= n) break;
  }
  return out;
}
