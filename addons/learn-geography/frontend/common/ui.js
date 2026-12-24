/* Aprende — interfaz común (Edu Games Aprende Geografía y Edu Games Aprende Astronomía), con el estilo de la familia
   Arcade Flow / Edu Games: portada ilustrada, menús a pantalla completa y la partida con el mapa a toda la pantalla.
   Conecta la página con GAME (juego) y MAP (mapa del juego). Siempre en oscuro, sea cual sea el tema de Offlined. */
"use strict";

const UI = { screen: "home", deck: null, filter: "all", mode: "classic", orderPicked: [], name: "", avatar: "",
             paused: false, pausedAt: 0, last: null, back: "home" };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmtNum(n) { try { return Number(n).toLocaleString(LANG); } catch { return String(n); } }

// ── Estructura de la página: el mapa detrás y las pantallas (#scr) encima ────
function buildShell() {
  document.body.innerHTML = `
<header id="gbar">
  <div id="gbPlay" class="gb" hidden>
    <div class="gb-cnt"><b id="hudProgress"></b></div>
    <div class="gb-q" aria-live="polite"><small id="qKind"></small><b id="qPrompt"></b></div>
    <div class="gb-cnt gb-combo"><b id="hudCombo"></b></div>
    <div class="gb-cnt"><b id="hudXp"></b></div>
    <button type="button" class="af-mb af-mb--sm" id="pauseBtn" title="${esc(t("pause"))}" aria-label="${esc(t("pause"))}">☰</button>
  </div>
  <div id="gbExplore" class="gb" hidden>
    <button type="button" class="af-mb af-mb--sm" id="expBack">‹ ${esc(t("sum_exit"))}</button>
    <div class="gb-q gb-q--plain"><b>${esc(t("explore"))}</b><small>${esc(t("explore_hint"))}</small></div>
    ${GAME.progressLegend ? GAME.progressLegend() : ""}
  </div>
</header>
<main id="stage">
  <div id="map"></div>
  <div class="map-tools" id="mapTools">${(GAME.mapTools || []).map(b => `<button type="button" class="icon-btn" id="${b.id}" title="${esc(t(b.titleKey))}" aria-label="${esc(t(b.titleKey))}">${b.icon}</button>`).join("")}</div>
  <div id="qVisual" class="panel q-visual" hidden></div>
  <div id="mapHint" class="map-hint" hidden>${esc(t("map_hint"))}</div>
  <div id="choices" class="choices" hidden></div>
  <div id="order" class="panel order" hidden></div>
  <div id="fb" class="panel fb" hidden>
    <button type="button" class="icon-btn fb-close" id="fbClose" title="${esc(t("close"))}" aria-label="${esc(t("close"))}" hidden>✕</button>
    <div class="fb-in"><div class="fb-result" id="fbResult"></div><div class="fb-answer" id="fbAnswer"></div><div class="fb-place" id="fbPlace"></div></div>
    <button type="button" class="af-mb af-mb--main" id="fbNext">${esc(t("next"))}</button>
  </div>
</main>
<div id="scr"><section class="lk-home"><img class="lk-bg" src="home.webp" alt=""></section></div>
<div id="pause" class="lk-pause" role="dialog" aria-modal="true" aria-label="${esc(t("pause"))}" hidden><div class="lk-pause-in">
  <h2>${esc(t("pause"))}</h2>
  <button type="button" class="af-mb af-mb--main" id="pauseResume">▶ ${esc(t("resume"))}</button>
  <button type="button" class="af-mb" data-full></button>
  <button type="button" class="af-mb" data-mute></button>
  <button type="button" class="af-mb" id="pauseEnd">🏁 ${esc(t("end_game"))}</button>
</div></div>
<div id="toasts" role="status"></div>
<div id="reader" class="overlay" hidden>
  <div class="panel reader">
    <div class="reader-head"><b id="readerTitle"></b><button type="button" class="icon-btn" id="readerClose" title="${esc(t("close"))}" aria-label="${esc(t("close"))}">✕</button></div>
    <iframe id="readerFrame" title="" src="about:blank"></iframe>
  </div>
</div>
<div id="confirm" class="overlay" hidden>
  <div class="panel confirm" role="alertdialog" aria-modal="true" aria-labelledby="cfTitle"><div class="cf-title" id="cfTitle"></div><p id="cfBody"></p>
    <div class="cf-actions"><button type="button" class="ui-btn ui-btn--secondary" id="cfCancel">${esc(t("cancel"))}</button><button type="button" class="ui-btn ui-btn--danger" id="cfOk"></button></div>
  </div>
</div>
${GAME.extraShell ? GAME.extraShell() : ""}`;
  document.title = t("title");
}

// ── Perfil (nombre y avatar del usuario de Offlined) ─────────────────────
async function loadProfile() {
  let name = "";
  try { const p = await fetch("/api/prefs").then(r => r.json()); name = (p.userName || "").trim(); } catch {}
  UI.name = name || t("player");
  const img = new Image();
  img.alt = "";
  img.onload = () => { UI.avatar = `<img src="${esc(img.src)}" alt="">`; refreshAll(); };
  img.onerror = () => { UI.avatar = esc((name || "?").slice(0, 1).toUpperCase()); refreshAll(); };
  img.src = "/api/user/avatar?t=" + Date.now();
}
function levelText() { const lv = levelOf(_STORE.xp), r = rankOf(lv); return `${r.icon} ${t("rank_" + r.id)} · ${t("level_n", { n: lv })}`; }
function goalText() { return `${Math.min(todayAnswers(), DAILY_GOAL)}/${DAILY_GOAL}`; }
function meHtml() {
  return `<div class="lk-me"><span class="lk-av">${UI.avatar}</span><div><b>${esc(UI.name)}</b><small>${esc(levelText())} · 🔥 ${streakNow()} · <span title="${esc(t("stat_goal"))}">🎯 ${goalText()}</span></small></div></div>`;
}

// ── Pantallas ────────────────────────────────────────────────────────────
function page(title, body, { foot = "", tabs = "" } = {}) {
  return `<section class="af-page"><header class="af-head"><button type="button" class="af-mb af-mb--sm" data-back>‹ ${esc(t("sum_exit"))}</button><h2>${title}</h2>${tabs}</header>
    <div class="af-body"><div class="af-in">${body}</div></div>${foot ? `<footer class="af-foot">${foot}</footer>` : ""}</section>`;
}
const SCREENS = {
  home() {
    const [a, b] = t("logo").split("|"), word = w => w.startsWith("*") ? `<b>${esc(w.slice(1))}</b>` : `<span>${esc(w)}</span>`;
    const done = reviewDoneToday(), due = dueCount();
    const go = (id, icon, label, sub = "") => `<button type="button" class="af-mb" data-go="${id}">${icon} ${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
    return `<section class="lk-home"><img class="lk-bg" src="home.webp" alt=""><div class="lk-shade"></div><div class="lk-menu">
      <h1 class="lk-logo" aria-label="${esc(t("title"))}"><small>Edu Games</small>${word(a)}${word(b)}</h1><p class="lk-tag">${esc(t("tag"))}</p>
      <nav class="lk-btns">
        <button type="button" class="af-mb af-mb--main" data-go="play">${esc(t("play_btn"))}</button>
        ${go("review", done ? "✅" : "🔁", t("review_title"), done ? t("review_done_title") : due ? t("review_due", { n: due }) : t("review_new"))}
        ${go("explore", GAME.exploreIcon, t("explore"))}${go("progress", "🏆", t("tab_progress"))}${go("chal", "🎯", t("tab_chal"))}${go("how", "❓", t("how"))}
        <button type="button" class="af-mb af-mb--exit" data-full></button>
      </nav>${meHtml()}</div></section>`;
  },
  play() {
    const deckBtn = d => {
      const total = deckItems(d.id).length, m = deckMastered(d.id), best = _STORE.records[bestKey(d.id)];
      return `<button type="button" class="af-panel lk-deck${UI.deck === d.id ? " is-on" : ""}" data-deck="${d.id}" aria-pressed="${UI.deck === d.id}">
        <i>${d.icon}</i><span><b>${esc(t("deck_" + d.id))}</b><span class="bar"><span style="width:${total ? Math.round(m / total * 100) : 0}%"></span></span><small>${m}/${total}${best ? ` · 🏆 ${fmtNum(best)} XP` : ""}</small></span></button>`;
    };
    const grid = ds => `<div class="lk-decks">${ds.map(deckBtn).join("")}</div>`;
    const n = deckItems(UI.deck, UI.filter).length;
    return page(esc(t("tab_play")), `
      ${GAME.groups ? GAME.groups.map(g => `<h3 class="lk-h">${esc(t("group_" + g))}</h3>${grid(GAME.decks.filter(d => d.group === g))}`).join("") : grid(GAME.decks)}
      <div class="af-panel lk-opts">
        ${GAME.filterExtraHtml ? GAME.filterExtraHtml() : ""}
        <div><h3>${esc(t(GAME.filterTitle || "h_region"))}</h3><div class="lk-chips" id="filterChips">${GAME.filters.map(v => `<button type="button" class="lk-chip${UI.filter === v ? " is-on" : ""}" data-filter="${v}" aria-pressed="${UI.filter === v}">${esc(GAME.filterLabel(v))}</button>`).join("")}</div></div>
      </div>`, { foot: `${meHtml()}${n < 4 ? `<p class="lk-warn">${esc(t("play_empty"))}</p>` : ""}<button type="button" class="af-mb af-mb--main" id="playBtn"${n < 4 ? " disabled" : ""}>▶ ${esc(t("review_start"))}</button>` });
  },
  progress() {
    const xp = _STORE.xp, lp = levelProgress(xp);
    const rows = GAME.decks.map(d => {
      const items = deckItems(d.id), keys = items.map(i => cardKey(d.id, i));
      const seen = keys.filter(k => card(k)).length, m = keys.filter(isMastered).length;
      const cs = keys.map(card).filter(Boolean);
      const n = cs.reduce((a, c) => a + c.n, 0), ok = cs.reduce((a, c) => a + c.ok, 0);
      return `<div class="prog-row"><i>${d.icon}</i><div>
        <div class="prog-top"><b>${esc(t("deck_" + d.id))}</b><span>${m}/${items.length}</span></div>
        <div class="bar"><span class="seen" style="width:${items.length ? seen / items.length * 100 : 0}%"></span><span style="width:${items.length ? m / items.length * 100 : 0}%"></span></div>
        <small>${esc(t("prog_sub", { seen, acc: n ? Math.round(ok / n * 100) + "%" : "—" }))}</small></div></div>`;
    }).join("");
    const weak = weakKeys(null, 6);
    const weakHtml = weak.length ? `<ul class="weak-list">${weak.map(k => { const { deckId, item } = cardItem(k), c = card(k);
      return `<li><span>${deckById(deckId).icon} ${esc(labelOf(deckId, item))}</span><b>${Math.round(c.ok / c.n * 100)}%</b></li>`; }).join("")}</ul>
      <button type="button" class="af-mb af-mb--sm" id="weakBtn">🎯 ${esc(t("weak_btn"))}</button>` : `<p class="muted">${esc(t("weak_none"))}</p>`;
    const achs = allAchievements(), got = new Set(_STORE.ach.filter(id => achs.some(a => a.id === id)));
    const mastered = Object.values(_STORE.cards).filter(c => c.b >= MASTER_BOX).length;
    const nums = [["🔥", streakNow(), "stat_streak"], ["⭐", fmtNum(_STORE.streak.best || 0), "rec_streak"], ["🎯", goalText(), "stat_goal"], ["🧠", fmtNum(mastered), "stat_mastered"]];
    return page(esc(t("tab_progress")), `<div class="lk-cols"><div>
        <div class="af-panel"><div class="lk-lv"><span class="lk-av">${UI.avatar}</span><div><b>${esc(UI.name)}</b> <small>${esc(levelText())}</small>
          <div class="bar bar--big"><span style="width:${lp.pct}%"></span></div><small>${esc(lp.next === null ? t("xp_total", { n: fmtNum(xp) }) : t("xp_next", { n: fmtNum(xp), m: fmtNum(lp.next) }))}</small></div></div>
          <div class="lk-nums">${nums.map(([i, v, l]) => `<div class="lk-num"><b>${i} ${v}</b><span>${esc(t(l))}</span></div>`).join("")}</div></div>
        <div class="af-panel"><h3>${esc(t("h_decks"))}</h3><div class="prog-list">${rows}</div></div>
      </div><div>
        <div class="af-panel"><h3>${esc(t("h_weak"))}</h3>${weakHtml}</div>
        <div class="af-panel"><h3>${esc(t("h_achievements"))} · ${got.size}/${achs.length}</h3>
          <div class="lk-achs">${achs.map(a => `<div class="lk-ach${got.has(a.id) ? " is-got" : ""}"><i>${a.icon}</i><div><b>${esc(t("ach_" + a.id + "_name"))}</b><small>${esc(t("ach_" + a.id + "_desc"))}</small></div></div>`).join("")}</div>
          <button type="button" class="lk-reset" id="resetBtn">🗑 ${esc(t("reset_btn"))}</button></div>
      </div></div>`);
  },
  chal() {
    const block = (kind, title) => `<div class="af-panel"><h3>${esc(t(title))}</h3>${buildChallenges(kind).map(ch => `
      <div class="chal${ch.done ? " is-done" : ""}"><div class="chal-top"><span>${ch.done ? "✅" : "🎯"} ${esc(chalText(ch))}</span><b>+${ch.xp} XP</b></div>
        <div class="bar"><span style="width:${Math.round(ch.prog / ch.goal * 100)}%"></span></div><small>${ch.prog}/${ch.goal}</small></div>`).join("")}</div>`;
    return page(esc(t("tab_chal")), `<div class="lk-cols">${block("daily", "h_daily")}${block("weekly", "h_weekly")}</div>`);
  },
  how() {
    const step = (img, n) => `<li class="af-panel"><img src="common/mk-${img}.webp" alt=""><b>${n}</b><span>${esc(t("how_" + n))}</span></li>`;
    return page(esc(t("how")), `<ol class="lk-steps">${step("explicativo", 1)}${step("reflexivo", 2)}${step("entusiasta", 3)}</ol><div class="af-panel">⌨️ ${esc(t("how_keys"))}</div>`);
  },
  result() {
    const { res, cfg, missed, title } = UI.last;
    const pct = res.total ? res.correct / res.total * 100 : 0, stars = pct >= 90 ? 3 : pct >= 60 ? 2 : pct > 0 ? 1 : 0;
    const nums = [[`${res.correct}/${res.total}`, t("sum_correct")], [res.bestCombo, t("sum_combo")], [`+${res.xp}`, "XP", "is-xp"]];
    const news = [res.newRecord && `🏆 ${t("sum_record")}`, ...(res.achievements || []).map(a => `${a.icon} ${t("ach_unlocked")}: ${t("ach_" + a.id + "_name")}`)].filter(Boolean);
    const deck = deckById(cfg.deck), what = cfg.mode === "classic" ? `${deck.icon} ${t("deck_" + deck.id)}` : "";
    return page(esc(title), `
      <div class="af-panel lk-end"><img src="common/mk-${pct >= 80 ? "entusiasta" : pct >= 50 ? "convencido" : "preocupado"}.webp" alt="">
        <div><div class="lk-stars" aria-label="${stars}/3">${"★".repeat(stars)}<i>${"★".repeat(3 - stars)}</i></div><p>${esc(what)}</p></div>
        <div class="lk-nums">${nums.map(([v, l, c]) => `<div class="lk-num ${c || ""}"><b>${v}</b><span>${esc(l)}</span></div>`).join("")}</div></div>
      ${news.length ? `<div class="lk-news">${news.map(x => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      ${missed.length ? `<div class="af-panel"><h3>${esc(t("missed"))}</h3><div class="lk-missed">${missed.map((k, i) => { const { deckId, item } = cardItem(k);
        return `<button type="button" data-missed="${i}"><i>${deckById(deckId).icon}</i> ${esc(labelOf(deckId, item))}</button>`; }).join("")}</div></div>` : ""}`,
      { foot: `${missed.length ? `<button type="button" class="af-mb af-mb--sm" id="missedBtn">🔁 ${esc(t("missed_btn"))}</button>` : ""}<button type="button" class="af-mb af-mb--main" id="againBtn">▶ ${esc(t("sum_again"))}</button>` });
  },
};
function labelOf(deckId, item) { return GAME.cardLabel ? GAME.cardLabel(deckId, item) : nm(item); }
function chalText(ch) {
  return t("ch_" + ch.t, { n: ch.goal, deck: ch.deck ? t("deck_" + ch.deck) : "", filter: ch.filter ? GAME.filterLabel(ch.filter) : "", d: GAME.closeLabel || "" });
}

function show(screen) {
  const onMap = screen === "game" || screen === "explore";
  if (UI.screen !== screen) $(".af-body")?.scrollTo(0, 0);
  UI.screen = screen;
  document.body.classList.toggle("in-game", screen === "game");
  $("#scr").hidden = onMap;
  $("#gbPlay").hidden = screen !== "game";
  $("#gbExplore").hidden = screen !== "explore";
  if (onMap) $("#scr").innerHTML = "";
  else {
    const top = $(".af-body")?.scrollTop || 0;   // al elegir una opción se repinta: la página no debe saltar
    $("#scr").innerHTML = SCREENS[screen]();
    if ($(".af-body")) $(".af-body").scrollTop = top;
    if (screen === "play" && GAME.bindUi) GAME.bindUi();
    fsUi();
  }
}
function refreshAll() {
  if (UI.screen === "game") return;
  if (UI.screen === "explore") { if (MAP.paintShades) MAP.paintShades(true); return; }
  show(UI.screen);
}
function goBack() { if (UI.screen === "explore") return exitExplore(); if (UI.screen !== "home") show("home"); }
function go(id) {
  if (id === "review") play({ mode: "review", keys: dailyReviewKeys(10) });
  else if (id === "explore") explore();
  else show(id);
}

// ── Explorar: el mapa libre; un clic abre la ficha del lugar ─────────────
function explore(item = null) {
  UI.back = item ? "result" : "home";
  hidePanels(); MAP.clear();
  show("explore");
  MAP.onPick = GAME.onFreeClick || null;
  if (MAP.paintShades) MAP.paintShades(true);
  if (item) showPlaceCard(item); else MAP.home();
}
function exitExplore() { MAP.onPick = null; hidePanels(); MAP.clear(); show(UI.back); }

// ── Jugar ────────────────────────────────────────────────────────────────
function play(cfg) {
  cfg = Object.assign({ mode: UI.mode, deck: UI.deck, filter: UI.filter }, cfg || {});
  if (!startSession(cfg)) { toast(t("play_empty")); return; }
  UI.paused = false; $("#pause").hidden = true;
  show("game");
  MAP.clear();
  if (MAP.paintShades) MAP.paintShades(false);
  if (GAME.playView) GAME.playView(cfg); else MAP.home();
  showNext();
}
function updateHud() {
  const s = Q.s; if (!s) return;
  $("#hudProgress").textContent = `${Math.min(s.n, s.total)}/${s.total}`;
  $("#hudXp").textContent = `+${s.xp} XP`;
  $("#hudCombo").textContent = s.combo >= 2 ? `🔥 ×${s.combo}` : "";
}
// Pausa: tapa la partida y el tiempo de la pregunta no corre
function setPause(on) {
  const s = Q.s;
  if (UI.screen !== "game" || !s || s.done || on === UI.paused) return;
  UI.paused = on;
  $("#pause").hidden = !on;
  if (on) { UI.pausedAt = Date.now(); fsUi(); $("#pauseResume").focus(); }
  else if (s.q) { s.q.t0 += Date.now() - UI.pausedAt; if (!$("#fb").hidden) $("#fbNext").focus(); }
}

function showNext() {
  hidePanels();
  MAP.clear();
  const q = nextQuestion();
  if (!q) return endGame();
  updateHud();
  $("#qPrompt").textContent = q.prompt;
  $("#qKind").textContent = GAME.qKindLabel ? GAME.qKindLabel(q) : `${deckById(q.deckId).icon} ${t("deck_" + q.deckId)}`;
  $("#qVisual").innerHTML = q.visual || "";
  $("#qVisual").hidden = !q.visual;
  if (q.showOnMap) { MAP.focusItem(q.item, MAP.C.focus); MAP.fitItem(q.item); }
  if (q.expects === "choice") {
    const box = $("#choices");
    box.className = "choices" + (q.imgChoices ? " flags" : "");
    box.innerHTML = q.choices.map((c, i) => `<button type="button" class="choice" data-i="${i}">
        ${q.imgChoices ? c.img : (c.mini || "")}
        ${q.imgChoices ? "" : `<span>${esc(c.label)}</span>`}${c.sub ? `<small>${esc(c.sub)}</small>` : ""}
        <kbd>${i + 1}</kbd></button>`).join("");
    box.hidden = false;
  } else if (q.expects === "order") {
    UI.orderPicked = [];
    renderOrder();
  } else if (q.expects === "map") {
    $("#mapHint").hidden = false;
    MAP.onPick = (lat, lon) => onAnswer({ lat, lon });
    if (GAME.beforeMapQuestion) GAME.beforeMapQuestion(q, Q.s);
  }
  if (GAME.afterShow) GAME.afterShow(q, Q.s);
}
function renderOrder() {
  const q = Q.s.q, picked = UI.orderPicked;
  const box = $("#order");
  box.innerHTML = `<div class="order-slots">${q.set.map((_, i) => `<span class="slot${picked[i] ? " filled" : ""}">${picked[i] ? esc(nm(picked[i])) : i + 1}</span>`).join('<span class="arrow">→</span>')}</div>
    <div class="order-opts">${q.set.map((x, i) => `<button type="button" class="choice" data-o="${i}" ${picked.includes(x) ? "disabled" : ""}><span>${esc(nm(x))}</span></button>`).join("")}</div>
    <div class="order-foot"><span class="muted small">${esc(q.orderHint || t("order_hint"))}</span>${picked.length ? `<button type="button" class="ui-btn ui-btn--ghost ui-btn--sm" id="orderUndo">↶ ${esc(t("undo"))}</button>` : ""}</div>`;
  box.hidden = false;
  $$("#order [data-o]").forEach(b => b.addEventListener("click", () => {
    picked.push(q.set[+b.dataset.o]);
    if (picked.length === q.set.length) onAnswer({ order: picked }); else renderOrder();
  }));
  $("#orderUndo")?.addEventListener("click", () => { picked.pop(); renderOrder(); });
}

function onAnswer(ans) {
  const s = Q.s; if (!s || s.answered) return;
  const q = s.q;
  MAP.onPick = null;
  $("#mapHint").hidden = true;
  const res = answer(ans);
  if (!res) return;
  playSound(res.ok ? "ok" : "err");
  if (q.expects === "choice") {
    $$("#choices .choice").forEach((b, i) => {
      b.disabled = true;
      if (q.choices[i].ok) b.classList.add("ok"); else if (i === ans.choiceIdx) b.classList.add("err");
    });
  }
  if (q.expects === "order") $$("#order .choice").forEach(b => b.disabled = true);

  const C = MAP.C;
  if (q.expects === "map") {
    const tgt = q.target || q.item;
    MAP.focusItem(tgt, res.ok ? C.ok : C.err);
    MAP.addMarker(ans.lat, ans.lon, "📍", "pin");
    if (res.dist > 0) {
      const np = MAP.nearestPoint(ans.lat, ans.lon, tgt);
      MAP.addLine([ans.lat, ans.lon], np, res.ok ? C.ok : C.err);
      MAP.addMarker((ans.lat + np[0]) / 2, (ans.lon + np[1]) / 2, esc(GAME.fmtDist(res.dist)), "km");
      MAP.fitPoints([[ans.lat, ans.lon], np]);
    } else MAP.fitItem(tgt);
    } else if (q.reveal) {
    MAP.focusMany(q.reveal.map(x => ({ item: x, color: x === q.item ? C.focus : C.guess })));
    MAP.fitPoints(q.reveal.map(x => x.ll), 120);
  } else if (!q.noMap) {
    MAP.focusItem(q.item, res.ok ? C.ok : C.err);
    MAP.fitItem(q.item);
  }
  updateHud();
  res.challenges.forEach(ch => toast(`🎯 ${t("chal_done")}: ${chalText(ch)} (\u2066+${ch.xp} XP\u2069)`));
  showFeedback(q, res);
}

function showFeedback(q, res) {
  const it = q.item;
  const answerLbl = GAME.answerLabel ? GAME.answerLabel(q) : nm(it);
  $("#fbResult").className = "fb-result " + (res.ok ? "ok" : "err");
  $("#fbResult").innerHTML = res.ok
    ? `✔ ${esc(res.dist ? t("fb_ok_dist", { d: GAME.fmtDist(res.dist) }) : t("fb_ok"))} <b>+${res.xp} XP</b>`
    : `✘ ${esc(res.dist != null ? t("fb_err_dist", { d: GAME.fmtDist(res.dist) }) : t("fb_err"))}`;
  $("#fbAnswer").innerHTML = res.ok ? "" : `${esc(t("fb_answer"))}: <b>${esc(answerLbl)}</b>`;
  $("#fbPlace").innerHTML = GAME.placeHtml(it, q.deckId);
  $("#fbNext").hidden = false;
  $("#fb").hidden = false; $(".fb-in").scrollTop = 0;
  document.body.classList.add("has-fb");
  $("#fbNext").focus(); fillPlaceLinks();
}
// Ficha suelta, al explorar
function showPlaceCard(it) {
  hidePanels(); MAP.clear();
  if (it.sky !== false) { MAP.focusItem(it, MAP.C.focus); MAP.fitItem(it); }   // la Tierra y los planetas enanos no están en el mapa del cielo
  $("#fbResult").className = "fb-result"; $("#fbResult").innerHTML = "";
  $("#fbAnswer").innerHTML = "";
  $("#fbPlace").innerHTML = GAME.placeHtml(it);
  $("#fbNext").hidden = true;
  $("#fbClose").hidden = false;
  $("#fb").hidden = false;
  fillPlaceLinks();
}
function hidePanels() {
  ["#qVisual", "#choices", "#order", "#fb", "#mapHint", "#fbClose"].forEach(s => { $(s).hidden = true; });
  document.body.classList.remove("has-fb");
}

function endGame() {
  const s = Q.s; if (!s) return;
  MAP.onPick = null;
  UI.paused = false; $("#pause").hidden = true;
  hidePanels(); MAP.clear();
  if (!s.log.length) { Q.s = null; show("home"); return; }   // sin ninguna respuesta no hay nada que contar
  const res = finishSession();
  const byMode = t("sum_" + res.mode), missed = [...new Set(s.log.filter(x => !x.ok && x.key).map(x => x.key))];
  UI.last = { res, cfg: s.cfg, missed, title: res.complete && byMode !== "sum_" + res.mode ? byMode : t("sum_classic") };
  Q.s = null;
  show("result");
  res.challenges.forEach(ch => toast(`🎯 ${t("chal_done")}: ${chalText(ch)} (\u2066+${ch.xp} XP\u2069)`));
  if (res.achievements?.length || res.newRecord) playSound("win");
}
function playAgain() {
  const cfg = UI.last.cfg;
  if (cfg.mode === "review") play({ mode: "review", keys: dailyReviewKeys(10) });
  else if (cfg.mode === "weak") { const keys = weakKeys(null, 10); play(keys.length ? { mode: "weak", keys } : { mode: "classic" }); }
  else play(cfg);
}

// ── Avisos, confirmación y sonido ────────────────────────────────────────
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  $("#toasts").appendChild(el);
  setTimeout(() => el.classList.add("out"), 3200);
  setTimeout(() => el.remove(), 3700);
}
function confirmBox(title, body, okLbl, onOk) {
  const ov = $("#confirm");
  $("#cfTitle").textContent = title; $("#cfBody").textContent = body; $("#cfOk").textContent = okLbl;
  ov.hidden = false;
  $("#cfOk").onclick = () => { ov.hidden = true; onOk(); };
  $("#cfCancel").onclick = () => { ov.hidden = true; };
  $("#cfCancel").focus();
}
let _actx = null, _oflMute = false;
addEventListener("message", e => { if (e.origin === location.origin && e.data && e.data.type === "ofl:mute") _oflMute = !!e.data.on; });   // 🔇 de Offlined
function playSound(kind) {
  if (_STORE.settings.mute || _oflMute) return;
  try {
    _actx = _actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [660, 880], err: [300, 220], win: [523, 659, 784, 1046] }[kind] || [440];
    notes.forEach((f, i) => {
      const o = _actx.createOscillator(), g = _actx.createGain();
      o.type = kind === "err" ? "triangle" : "sine"; o.frequency.value = f;
      const t0 = _actx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.connect(g).connect(_actx.destination); o.start(t0); o.stop(t0 + 0.2);
    });
  } catch {}
}

// ── Pantalla completa, como los demás juegos de la familia: se pide al abrir; el navegador solo la concede tras un clic
// o una tecla, así que vale también el primero que se haga dentro. «Salir» la quita. Si Esc la quita a mitad de partida
// se pone la pausa y, al seguir, vuelve. ─────────────────────────────────
const FS = { on: false, want: true }, IN_APP = window.parent !== window;
function fsUi() {
  $$("[data-full]").forEach(b => { b.textContent = !FS.on ? `⛶ ${t("full")}` : b.closest("#pause") ? `⛶ ${t("full_off")}` : `🚪 ${t("exit")}`; });
  $$("[data-mute]").forEach(b => { b.textContent = _STORE.settings.mute ? `🔊 ${t("sound_on")}` : `🔇 ${t("sound_off")}`; });
}
function fsSet(on) {
  FS.want = on;
  if (IN_APP) window.parent.postMessage({ action: on ? "requestFullscreen" : "exitFullscreen" }, location.origin);
  else if (on) { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); }
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
function fsState(on) {
  if (FS.on && !on && FS.want) { if (UI.screen === "game") setPause(true); else FS.want = false; }   // la ha quitado Esc, no el botón
  FS.on = on;
  fsUi();
  try { const kb = (IN_APP ? window.parent : window).navigator.keyboard; if (kb) { if (on) kb.lock(["Escape"]).catch(() => {}); else kb.unlock(); } } catch {}
}
document.addEventListener("fullscreenchange", () => { if (!IN_APP) fsState(!!document.fullscreenElement); });
for (const ev of ["click", "keydown"]) window.addEventListener(ev, e => {
  if (FS.want && !FS.on && e.isTrusted && !["Escape", "f", "F"].includes(e.key) && !e.target?.closest?.("[data-full], .pc-links, .pc-photos, .pc-obs")) fsSet(true);
}, true);

window.addEventListener("message", e => {
  const d = e.data || {};
  if (IN_APP && e.source === window.parent && d.type === "fullscreenState") fsState(!!d.value);
  // La ficha de país de Offlined guarda respuestas de su mini quiz en este mismo
  // progreso: se recarga para que el próximo guardado de aquí no las pise.
  if (d.type === "learnStoreReload") loadStore().then(() => { if (!Q.s) refreshAll(); });
});

// ── Eventos ──────────────────────────────────────────────────────────────
function bindEvents() {
  document.body.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    const d = b.dataset;
    if ("full" in d) return fsSet(!FS.on);
    if ("mute" in d) { _STORE.settings.mute = !_STORE.settings.mute; saveStore(); return fsUi(); }
    if ("back" in d) return goBack();
    if (d.go) return go(d.go);
    if (d.deck) { UI.deck = d.deck; return show("play"); }
    if (d.filter) { UI.filter = d.filter; return show("play"); }
    if (d.missed) return explore(cardItem(UI.last.missed[+d.missed]).item);
    switch (b.id) {
      case "playBtn": return play();
      case "weakBtn": return play({ mode: "weak", keys: weakKeys(null, 10) });
      case "missedBtn": return play({ mode: "weak", keys: UI.last.missed });
      case "againBtn": return playAgain();
      case "resetBtn": return confirmBox(t("reset_title"), t("reset_body"), t("reset_ok"), () => { resetStore(); refreshAll(); toast(t("reset_done")); });
      case "pauseBtn": return setPause(true);
      case "pauseResume": return setPause(false);
      case "pauseEnd": return endGame();
      case "expBack": return exitExplore();
      case "fbNext": return showNext();
      case "fbClose": hidePanels(); return MAP.clear();
      case "readerClose": return closeReader();
    }
  });
  $("#choices").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b && !b.disabled) onAnswer({ choiceIdx: +b.dataset.i }); });
  (GAME.mapTools || []).forEach(b => $("#" + b.id)?.addEventListener("click", e => b.onClick(e.currentTarget)));
  document.addEventListener("keydown", e => {
    const k = e.key, open = $$(".overlay").find(o => !o.hidden);
    if (k === "Escape") {
      e.preventDefault();
      if (open) { if (open.id === "reader") closeReader(); else open.hidden = true; }
      else if (UI.screen === "game") setPause(!UI.paused);
      else if (UI.screen === "explore" && !$("#fb").hidden) { hidePanels(); MAP.clear(); }
      else goBack();
      return;
    }
    if (open || e.target.closest?.("input,textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^f$/i.test(k)) return fsSet(!FS.on);
    if (UI.screen !== "game") return;
    if (/^p$/i.test(k)) return setPause(!UI.paused);
    if (UI.paused) return;
    if (/^[1-4]$/.test(k) && !$("#choices").hidden) { const b = $$("#choices .choice")[+k - 1]; if (b && !b.disabled) b.click(); }
    else if ((k === "Enter" || k === " ") && !$("#fb").hidden && !e.target.closest?.("button")) { e.preventDefault(); showNext(); }
  });
}

async function learnInit() {
  document.documentElement.lang = LANG;
  if (LANG === "ar") document.documentElement.dir = "rtl";
  UI.deck = GAME.decks[0].id;
  UI.filter = GAME.defaultFilter || "all";
  UI.name = t("player");
  if (IN_APP) fsSet(true);
  buildShell();
  try {
    await Promise.all([GAME.loadData(), loadStore()]);
  } catch (e) {
    console.error("[Aprende] datos", e);
    $("#scr").innerHTML = `<p class="lk-error">${esc(t("data_error"))}</p>`;
    return;
  }
  bindEvents();
  show("home");
  loadProfile();
  // La portada no espera al mapa: en un panel oculto el navegador pausa el dibujado
  await new Promise(res => setTimeout(res, 50));   // primero se pinta la portada; después, el mapa
  MAP.init();
  if (GAME.afterInit) GAME.afterInit();
  for (const m of ["explicativo", "reflexivo", "entusiasta", "convencido", "preocupado"]) new Image().src = `common/mk-${m}.webp`;   // sin huecos al abrir Cómo se juega o el final
}
document.addEventListener("DOMContentLoaded", learnInit);
