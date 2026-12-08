/* Aprende — interfaz común. Construye la página (panel lateral + escenario
   del mapa) y la conecta con GAME (juego) y MAP (mapa del juego). */
"use strict";

const UI = { tab: "play", deck: null, filter: "all", diff: 1, mode: "classic", theme: "light", orderPicked: [] };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmtNum(n) { try { return Number(n).toLocaleString(LANG); } catch { return String(n); } }

// ── Estructura de la página ──────────────────────────────────────────────
function buildShell() {
  document.body.innerHTML = `
<div class="app">
  <aside id="side">
    <header class="prof">
      <img id="profAvatar" class="prof-avatar" alt="">
      <div class="prof-main">
        <div class="prof-name" id="profName"></div>
        <div class="prof-rank" id="profRank"></div>
        <div class="xp-bar"><span id="profXpFill"></span></div>
        <div class="prof-xp" id="profXpText"></div>
      </div>
      <button type="button" class="icon-btn" id="muteBtn">🔊</button>
    </header>
    <div class="prof-stats"><div id="statStreak"></div><div id="statGoal"></div><div id="statMastered"></div></div>
    <nav class="tabs" role="tablist">
      <button type="button" class="tab active" data-tab="play">${esc(t("tab_play"))}</button>
      <button type="button" class="tab" data-tab="progress">${esc(t("tab_progress"))}</button>
      <button type="button" class="tab" data-tab="chal">${esc(t("tab_chal"))}</button>
    </nav>
    <div class="side-scroll">
      <section class="tab-panel" id="tab-play">
        <div class="review-card">
          <div><div class="review-title" id="reviewTitle"></div><div class="review-sub" id="reviewSub"></div></div>
          <button type="button" class="ui-btn ui-btn--primary" id="reviewBtn"></button>
        </div>
        <!-- Primero cómo se juega (dificultad), después qué (región, mazo) -->
        <h3>${esc(t("h_diff"))}</h3>
        <div class="seg" id="diffSeg">${[1, 2, 3].map(d => `<button type="button" data-diff="${d}">${esc(t("diff_" + d))}</button>`).join("")}</div>
        ${GAME.filterExtraHtml ? GAME.filterExtraHtml() : ""}
        <h3>${esc(t(GAME.filterTitle || "h_region"))}</h3>
        <div class="chips" id="filterChips">${GAME.filters.map(v => `<button type="button" class="chip" data-filter="${v}">${esc(GAME.filterLabel(v))}</button>`).join("")}</div>
        <h3>${esc(t("h_deck"))}</h3>
        <div id="deckList"></div>
        <div class="play-bar"><button type="button" class="ui-btn ui-btn--primary ui-btn--block" id="playBtn"></button></div>
        ${GAME.playExtraHtml ? GAME.playExtraHtml() : ""}
      </section>
      <section class="tab-panel" id="tab-progress" hidden></section>
      <section class="tab-panel" id="tab-chal" hidden></section>
    </div>
  </aside>
  <main id="stage">
    <div id="map"></div>
    <div id="hud">
      <span id="hudProgress"></span>
      <span id="hudCombo"></span><span id="hudXp"></span>
      <button type="button" class="icon-btn" id="hudExit" title="${esc(t("exit"))}" aria-label="${esc(t("exit"))}">✕</button>
    </div>
    <div id="qcard" class="panel" hidden><div class="q-kind" id="qKind"></div><div class="q-prompt" id="qPrompt"></div><div class="q-visual" id="qVisual" hidden></div></div>
    <div id="mapHint" class="map-hint" hidden>${esc(t("map_hint"))}</div>
    <div id="choices" class="choices" hidden></div>
    <div id="order" class="panel order" hidden></div>
    <div id="fb" class="panel fb" hidden>
      <button type="button" class="icon-btn fb-close" id="fbClose" hidden>✕</button>
      <div class="fb-result" id="fbResult"></div><div class="fb-answer" id="fbAnswer"></div><div class="fb-place" id="fbPlace"></div>
      <button type="button" class="ui-btn ui-btn--primary ui-btn--block" id="fbNext">${esc(t("next"))}</button>
    </div>
    <div id="summary" class="panel summary" hidden></div>
    <div class="map-tools" id="mapTools">${(GAME.mapTools || []).map(b => `<button type="button" class="icon-btn" id="${b.id}" title="${esc(t(b.titleKey))}" aria-label="${esc(t(b.titleKey))}">${b.icon}</button>`).join("")}</div>
    <div id="toasts"></div>
  </main>
</div>
<div id="reader" class="overlay" hidden>
  <div class="panel reader">
    <div class="reader-head"><b id="readerTitle"></b><button type="button" class="icon-btn" id="readerClose" title="${esc(t("close"))}" aria-label="${esc(t("close"))}">✕</button></div>
    <iframe id="readerFrame" title="" src="about:blank"></iframe>
  </div>
</div>
<div id="confirm" class="overlay" hidden>
  <div class="panel confirm"><div class="cf-title" id="cfTitle"></div><p id="cfBody"></p>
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
  $("#profName").textContent = name || t("player");
  const img = $("#profAvatar");
  img.onerror = () => { img.replaceWith(Object.assign(document.createElement("div"), { className: "prof-avatar prof-avatar--empty", textContent: (name || "?").slice(0, 1).toUpperCase() })); };
  img.src = "/api/user/avatar?t=" + Date.now();
}
function renderProfile() {
  const xp = _STORE.xp, lp = levelProgress(xp), r = rankOf(lp.lv);
  $("#profRank").textContent = `${r.icon} ${t("rank_" + r.id)} · ${t("level_n", { n: lp.lv })}`;
  $("#profXpFill").style.width = lp.pct + "%";
  $("#profXpText").textContent = lp.next === null ? t("xp_total", { n: fmtNum(xp) }) : t("xp_next", { n: fmtNum(xp), m: fmtNum(lp.next) });
  $("#statStreak").innerHTML = `🔥 <b>${streakNow()}</b> <span>${esc(t("stat_streak"))}</span>`;
  const a = todayAnswers();
  $("#statGoal").innerHTML = `🎯 <b>${Math.min(a, DAILY_GOAL)}/${DAILY_GOAL}</b> <span>${esc(t("stat_goal"))}</span>`;
  $("#statGoal").classList.toggle("done", a >= DAILY_GOAL);
  const mastered = Object.values(_STORE.cards).filter(c => c.b >= MASTER_BOX).length;
  $("#statMastered").innerHTML = `⭐ <b>${mastered}</b> <span>${esc(t("stat_mastered"))}</span>`;
}

// ── Pestañas ─────────────────────────────────────────────────────────────
function setTab(tab) {
  UI.tab = tab;
  $$(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  $$(".tab-panel").forEach(p => p.hidden = p.id !== "tab-" + tab);
  ({ play: renderPlay, progress: renderProgress, chal: renderChallenges })[tab]();
}

function renderPlay() {
  const due = dueCount(), done = reviewDoneToday();
  $("#reviewTitle").textContent = done ? t("review_done_title") : t("review_title");
  $("#reviewSub").textContent = done ? t("review_done_sub") : (due ? t("review_due", { n: due }) : t("review_new"));
  $("#reviewBtn").textContent = done ? t("review_again") : t("review_start");
  // Con GAME.groups, una cuadrícula por grupo con su título; sin grupos, todas juntas
  const deckBtn = d => {
    const total = deckItems(d.id).length, m = deckMastered(d.id);
    return `<button type="button" class="deck-btn${UI.deck === d.id ? " active" : ""}" data-deck="${d.id}">
          <span class="deck-ico">${d.icon}</span><span class="deck-name">${esc(t("deck_" + d.id))}</span>
          <span class="deck-bar"><span style="width:${total ? Math.round(m / total * 100) : 0}%"></span></span>
          <span class="deck-count">${m}/${total}</span></button>`;
  };
  $("#deckList").innerHTML = GAME.groups ? GAME.groups.map(g => `
    <div class="deck-group">
      <div class="deck-group-title">${esc(t("group_" + g))}</div>
      <div class="deck-grid">${GAME.decks.filter(d => d.group === g).map(deckBtn).join("")}</div>
    </div>`).join("")
    : `<div class="deck-grid">${GAME.decks.map(deckBtn).join("")}</div>`;
  $$("#filterChips .chip").forEach(b => b.classList.toggle("active", b.dataset.filter === UI.filter));
  $$("#diffSeg button").forEach(b => b.classList.toggle("active", +b.dataset.diff === UI.diff));
  const n = deckItems(UI.deck, UI.filter, UI.diff).length;
  $("#playBtn").disabled = n < 4;
  $("#playBtn").textContent = n < 4 ? t("play_empty") : t("play_btn");
  if (GAME.renderPlayExtra) GAME.renderPlayExtra();
}

function renderProgress() {
  const rows = GAME.decks.filter(d => !d.hidden).map(d => {
    const items = deckItems(d.id), keys = items.map(i => cardKey(d.id, i));
    const seen = keys.filter(k => card(k)).length, m = keys.filter(isMastered).length;
    const cs = keys.map(card).filter(Boolean);
    const n = cs.reduce((a, c) => a + c.n, 0), ok = cs.reduce((a, c) => a + c.ok, 0);
    return `<div class="prog-row"><span class="deck-ico">${d.icon}</span>
      <div class="prog-main"><div class="prog-top"><b>${esc(t("deck_" + d.id))}</b><span>${m}/${items.length}</span></div>
      <div class="prog-bar"><span class="seen" style="width:${items.length ? seen / items.length * 100 : 0}%"></span><span class="mast" style="width:${items.length ? m / items.length * 100 : 0}%"></span></div>
      <div class="prog-sub">${esc(t("prog_sub", { seen, acc: n ? Math.round(ok / n * 100) + "%" : "—" }))}</div></div></div>`;
  }).join("");
  const weak = weakKeys(null, 6);
  const weakHtml = weak.length ? weak.map(k => { const { deckId, item } = cardItem(k); const c = card(k);
      return `<li><span>${deckById(deckId).icon} ${esc(GAME.cardLabel ? GAME.cardLabel(deckId, item) : nm(item))}</span><span class="muted">${Math.round(c.ok / c.n * 100)}%</span></li>`; }).join("")
    : `<li class="muted">${esc(t("weak_none"))}</li>`;
  const achs = allAchievements(), got = new Set(_STORE.ach.filter(id => achs.some(a => a.id === id)));
  const recs = [["🔥", fmtNum(_STORE.streak.best || 0), t("rec_streak")]];
  $("#tab-progress").innerHTML = `
    ${GAME.progressLegend ? GAME.progressLegend() : ""}
    <h3>${esc(t("h_decks"))}</h3><div class="prog-list">${rows}</div>
    <h3>${esc(t("h_weak"))}</h3><ul class="weak-list">${weakHtml}</ul>
    ${weak.length ? `<button type="button" class="ui-btn ui-btn--secondary" id="weakBtn">🎯 ${esc(t("weak_btn"))}</button>` : ""}
    <h3>${esc(t("h_records"))}</h3>
    <div class="records">${recs.map(([i, v, l]) => `<div>${i} <b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>
    <h3>${esc(t("h_achievements"))} <span class="muted">${got.size}/${achs.length}</span></h3>
    <div class="ach-grid">${achs.map(a => `<div class="ach${got.has(a.id) ? " got" : ""}" title="${esc(t("ach_" + a.id + "_name") + " — " + t("ach_" + a.id + "_desc"))}"><span>${a.icon}</span><small>${esc(t("ach_" + a.id + "_name"))}</small></div>`).join("")}</div>
    <button type="button" class="ui-btn ui-btn--ghost danger-link" id="resetBtn">${esc(t("reset_btn"))}</button>`;
  $("#weakBtn")?.addEventListener("click", () => play({ mode: "weak", keys: weakKeys(null, 10) }));
  $("#resetBtn").addEventListener("click", () => confirmBox(t("reset_title"), t("reset_body"), t("reset_ok"), () => { resetStore(); refreshAll(); toast(t("reset_done")); }));
}

function chalText(ch) {
  return t("ch_" + ch.t, { n: ch.goal, deck: ch.deck ? t("deck_" + ch.deck) : "", filter: ch.filter ? GAME.filterLabel(ch.filter) : "",
                           d: GAME.closeLabel || "" });
}
function renderChallenges() {
  const block = kind => buildChallenges(kind).map(ch => `
    <div class="chal${ch.done ? " done" : ""}">
      <div class="chal-top"><span>${ch.done ? "✅" : "🎯"} ${esc(chalText(ch))}</span><b>+${ch.xp} XP</b></div>
      <div class="prog-bar"><span class="mast" style="width:${Math.round(ch.prog / ch.goal * 100)}%"></span></div>
      <small class="muted">${ch.prog}/${ch.goal}</small></div>`).join("");
  $("#tab-chal").innerHTML = `<h3>${esc(t("h_daily"))}</h3>${block("daily")}<h3>${esc(t("h_weekly"))}</h3>${block("weekly")}`;
}
function refreshAll() { renderProfile(); setTab(UI.tab); if (MAP.paintShades) MAP.paintShades(!document.body.classList.contains("in-game")); }

// ── Jugar ────────────────────────────────────────────────────────────────
function play(cfg) {
  cfg = Object.assign({ mode: UI.mode, deck: UI.deck, filter: UI.filter, diff: UI.diff }, cfg || {});
  if (GAME.beforePlay && GAME.beforePlay(cfg) === false) return;
  if (!startSession(cfg)) { toast(t("play_empty")); return; }
  document.body.classList.add("in-game");
  MAP.clear();
  if (MAP.paintShades) MAP.paintShades(false);
  if (GAME.playView) GAME.playView(cfg); else MAP.home();
  showNext();
}
function updateHud() {
  const s = Q.s; if (!s) return;
  $("#hudProgress").textContent = isFinite(s.total) ? `${Math.min(s.n, s.total)}/${s.total}` : `✔ ${s.correct}`;
  $("#hudXp").textContent = `+${s.xp} XP`;
  $("#hudCombo").textContent = s.combo >= 2 ? `🔥 ×${s.combo}` : "";
}

function showNext() {
  hidePanels();
  MAP.clear();
  const q = nextQuestion();
  if (!q) return endGame();
  updateHud();
  const vis = q.visual || "";
  $("#qPrompt").textContent = q.prompt;
  $("#qKind").textContent = GAME.qKindLabel ? GAME.qKindLabel(q) : `${deckById(q.deckId).icon} ${t("deck_" + q.deckId)}`;
  $("#qVisual").innerHTML = vis;
  $("#qVisual").hidden = !vis;
  $("#qcard").hidden = false;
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
    if (GAME.afterMapAnswer) GAME.afterMapAnswer(q, s);
  } else if (q.reveal) {
    MAP.focusMany(q.reveal.map(x => ({ item: x, color: x === q.item ? C.focus : C.guess })));
    MAP.fitPoints(q.reveal.map(x => x.ll), 120);
  } else if (!q.noMap) {
    MAP.focusItem(q.item, res.ok ? C.ok : C.err);
    MAP.fitItem(q.item);
  }
  updateHud();
  renderProfile();
  res.challenges.forEach(ch => toast(`🎯 ${t("chal_done")}: ${chalText(ch)} (+${ch.xp} XP)`));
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
  $("#fb").hidden = false;
  document.body.classList.add("has-fb");
  $("#fbNext").focus(); fillPlaceLinks();
}
// Ficha suelta (desde el álbum o al hacer clic en el mapa fuera de partida)
function showPlaceCard(it) {
  hidePanels(); MAP.clear();
  MAP.focusItem(it, MAP.C.focus); MAP.fitItem(it);
  $("#fbResult").className = "fb-result"; $("#fbResult").innerHTML = "";
  $("#fbAnswer").innerHTML = "";
  $("#fbPlace").innerHTML = GAME.placeHtml(it);
  $("#fbNext").hidden = true;
  $("#fbClose").hidden = false;
  $("#fb").hidden = false;
  fillPlaceLinks();
}
function hidePanels() {
  ["#qcard", "#choices", "#order", "#fb", "#summary", "#mapHint"].forEach(s => $(s).hidden = true);
  document.body.classList.remove("has-fb");
  $("#fbClose").hidden = true;
}

function endGame() {
  const s = Q.s; if (!s) return;
  const res = finishSession();
  MAP.onPick = null;
  hidePanels();
  const title = t("sum_" + res.mode) !== "sum_" + res.mode ? t("sum_" + res.mode) : t("sum_classic");
  const pct = res.total ? Math.round(res.correct / Math.min(res.total, s.total) * 100) : 0;
  const stars = pct >= 90 ? 3 : pct >= 60 ? 2 : pct > 0 ? 1 : 0;
  $("#summary").innerHTML = `
    <div class="sum-title">${esc(title)}</div>
    ${isFinite(s.total) ? `<div class="sum-stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>` : ""}
    <div class="sum-grid">
      <div><b>${res.correct}${isFinite(s.total) ? "/" + res.total : ""}</b><span>${esc(t("sum_correct"))}</span></div>
      <div><b>+${res.xp}</b><span>XP</span></div>
      <div><b>${res.bestCombo}</b><span>${esc(t("sum_combo"))}</span></div>
      ${res.dist != null ? `<div><b>${esc(GAME.fmtDist(res.dist))}</b><span>${esc(t("sum_dist"))}</span></div>` : ""}
      ${(res.extra || []).map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}
    </div>
    ${res.newRecord ? `<div class="sum-record">🏆 ${esc(t("sum_record"))}</div>` : ""}
    ${(res.achievements || []).map(a => `<div class="sum-ach">${a.icon} ${esc(t("ach_unlocked"))}: <b>${esc(t("ach_" + a.id + "_name"))}</b></div>`).join("")}
    <div class="sum-actions">
      <button type="button" class="ui-btn ui-btn--primary" id="againBtn">${esc(t("sum_again"))}</button>
      <button type="button" class="ui-btn ui-btn--secondary" id="exitBtn">${esc(t("sum_exit"))}</button>
    </div>`;
  $("#summary").hidden = false;
  res.challenges.forEach(ch => toast(`🎯 ${t("chal_done")}: ${chalText(ch)} (+${ch.xp} XP)`));
  const cfg = s.cfg;
  $("#againBtn").addEventListener("click", () => {
    if (cfg.mode === "review") play({ mode: "review", keys: dailyReviewKeys(10) });
    else if (cfg.mode === "weak") play({ mode: "weak", keys: weakKeys(null, 10) });
    else play(cfg);
  });
  $("#exitBtn").addEventListener("click", exitGame);
  if (res.achievements?.length || res.newRecord) playSound("win");
}
function exitGame() {
  Q.s = null;
  MAP.onPick = GAME.onFreeClick || null;
  hidePanels(); MAP.clear();
  document.body.classList.remove("in-game");
  refreshAll();
  if (GAME.exitView) GAME.exitView(); else MAP.home();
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

// ── Tema (la app avisa con postMessage {type:"theme"}) ───────────────────
function applyTheme(theme) {
  UI.theme = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", UI.theme);
  MAP.setTheme(UI.theme);
  if (MAP.paintShades) MAP.paintShades(!document.body.classList.contains("in-game"));
}
window.addEventListener("message", e => {
  const d = e.data || {};
  if (d.type === "theme" && (d.value === "dark" || d.value === "light")) applyTheme(d.value);
  // La ficha de país de Offlined guarda respuestas de su mini quiz en este mismo
  // progreso: se recarga para que el próximo guardado de aquí no las pise.
  if (d.type === "learnStoreReload") loadStore().then(() => { if (!Q.s) refreshAll(); });
});

// ── Eventos ──────────────────────────────────────────────────────────────
function bindEvents() {
  $$(".tab").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
  $("#deckList").addEventListener("click", e => { const b = e.target.closest("[data-deck]"); if (b) { UI.deck = b.dataset.deck; renderPlay(); } });
  $("#filterChips").addEventListener("click", e => { const b = e.target.closest("[data-filter]"); if (b) { UI.filter = b.dataset.filter; renderPlay(); if (!document.body.classList.contains("in-game") && MAP.region) MAP.region(UI.filter); } });
  $("#diffSeg").addEventListener("click", e => { const b = e.target.closest("[data-diff]"); if (b) { UI.diff = +b.dataset.diff; renderPlay(); } });
  $("#playBtn").addEventListener("click", () => play());
  $("#reviewBtn").addEventListener("click", () => play({ mode: "review", keys: dailyReviewKeys(10) }));
  $("#choices").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b && !b.disabled) onAnswer({ choiceIdx: +b.dataset.i }); });
  $("#fbNext").addEventListener("click", showNext);
  $("#fbClose").addEventListener("click", () => { hidePanels(); MAP.clear(); });
  $("#hudExit").addEventListener("click", () => { if (Q.s && Q.s.n > 1 && !Q.s.done) endGame(); else exitGame(); });
  $("#readerClose").addEventListener("click", closeReader);
  $("#muteBtn").addEventListener("click", () => { _STORE.settings.mute = !_STORE.settings.mute; saveStore(); syncMute(); });
  (GAME.mapTools || []).forEach(b => $("#" + b.id)?.addEventListener("click", e => b.onClick(e.currentTarget)));
  if (GAME.bindUi) GAME.bindUi();
  document.addEventListener("keydown", e => {
    if (!Q.s || e.target.closest("input,textarea")) return;
    if (/^[1-4]$/.test(e.key) && !$("#choices").hidden) { const b = $$("#choices .choice")[+e.key - 1]; if (b && !b.disabled) b.click(); }
    else if ((e.key === "Enter" || e.key === " ") && !$("#fbNext").hidden && !$("#fb").hidden) { e.preventDefault(); showNext(); }
    else if (e.key === "Escape") { if (!$("#reader").hidden) closeReader(); else $("#hudExit").click(); }
  });
}
function syncMute() { $("#muteBtn").textContent = _STORE.settings.mute ? "🔇" : "🔊"; $("#muteBtn").title = t(_STORE.settings.mute ? "sound_on" : "sound_off"); }

async function learnInit() {
  const theme = new URLSearchParams(location.search).get("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.lang = LANG;
  if (LANG === "ar") document.documentElement.dir = "rtl";
  UI.theme = theme;
  UI.deck = GAME.decks[0].id;
  UI.filter = GAME.defaultFilter || "all";
  buildShell();
  try {
    await Promise.all([GAME.loadData(), loadStore()]);
  } catch (e) {
    console.error("[Aprende] datos", e);
    $("#side").innerHTML = `<p class="muted" style="padding:16px">${esc(t("data_error"))}</p>`;
    return;
  }
  loadProfile();
  bindEvents();
  syncMute();
  // El panel no espera al mapa: en un panel oculto el navegador pausa el dibujado
  MAP.init(theme).then(() => { if (MAP.paintShades) MAP.paintShades(!document.body.classList.contains("in-game")); });
  MAP.onPick = GAME.onFreeClick || null;
  refreshAll();
  if (GAME.afterInit) GAME.afterInit();
}
document.addEventListener("DOMContentLoaded", learnInit);
