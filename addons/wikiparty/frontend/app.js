/* ═══════════════════════════════════════════════════════════════════════════
   🎉 WikiParty — pantalla de la tele / PC (2026-12-13, ronda de mejoras).
   La tele es el tablero; los móviles son los mandos. El trabajo de red lo hace
   Offlined (/api/party/*, backend/features/party_server.py): un servidor
   pequeño en la red local que solo sirve frontend/phone/ de este addon y las
   rutas de la partida. La tele espera cambios con long polling.

   Las REGLAS viven aquí (el servidor solo guarda el tablero, recoge y corrige):
     · Tablero: una fila por jugador y una columna por rama (8 colores). En su
       turno, el jugador elige rama en el móvil (no la de su turno anterior) y
       sale una pregunta; responden todos a la vez, cada uno la de su edad.
     · Cada acierto del jugador del turno = 1 punto en esa rama. El 3.º es la
       «pregunta de color» (más difícil, 75 % del tiempo, sin robo): si la
       acierta, el color es suyo y pasa el turno; si la falla, pasa el turno.
     · Si acierta sigue, hasta 2 seguidas. Si falla, pasa el turno.
     · Robo: si el del turno falla una pregunta normal, el que acierta más
       rápido de los demás suma un punto en esa rama (nunca completa un color).
     · Cada 5 turnos, ⚡ relámpago para todos: el más rápido en acertar suma un
       punto en esa rama (tampoco completa un color).
     · Con los colores de la partida (4, 6 u 8): pregunta final de una rama que
       votan los rivales en sus móviles. Si la acierta, gana.
     · Un jugador desconectado pierde su turno. Los puntos por rapidez del
       servidor solo desempatan y salen al final.
     · Un jugador (2026-12-22): responde en esta pantalla (/api/party/answer), sin red ni
       móviles. Modos: contra Michael Knowledge («coop» con uno solo), Ronda temática y
       Racha (3 vidas). Sus récords van en su perfil, no en el Salón de la fama.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const QS = new URLSearchParams(location.search);
  // La pantalla en la tele por la red (?tele=1, servida por el servidor de partida en /tele).
  // Cada pantalla abierta tiene su id de «cerebro»: solo la que lleva la partida puede cambiarla.
  const TELE = QS.has("tele");
  // (se guarda en la pestaña: al recargar la página sigue siendo la misma pantalla)
  const BRAIN = (() => {
    try { const b = sessionStorage.getItem("wikiparty:brain"); if (b) return b; } catch (_) {}
    const b = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `b${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    try { sessionStorage.setItem("wikiparty:brain", b); } catch (_) {}
    return b;
  })();
  const DATA_LANG = (QS.get("lang") || navigator.language || "en").slice(0, 2).toLowerCase();
  const LANG = window.WP_TX[DATA_LANG] ? DATA_LANG : "en";
  document.documentElement.lang = LANG;
  if (["ar", "he", "fa", "ur"].includes(LANG)) document.documentElement.dir = "rtl";   // árabe: de derecha a izquierda
  const t = (k, vars) => {
    // jugando solo, si hay un texto propio («<clave>Solo»), ese: los demás hablan de móviles y rivales
    if (S && S.solo && window.WP_TX.en[`${k}Solo`] !== undefined) k = `${k}Solo`;
    let s = (window.WP_TX[LANG] || window.WP_TX.en)[k] ?? window.WP_TX.en[k] ?? k;
    if (vars && typeof s === "string") for (const [a, b] of Object.entries(vars)) s = s.split(`{${a}}`).join(b);
    return s;
  };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LETTERS = ["A", "B", "C", "D"];
  // Las columnas de la partida: las 8 de siempre o las que se elijan (con categorías especiales)
  let BR = window.WPQ.BRANCHES;
  const brName = (id) => window.WPQ.branchName(id, DATA_LANG);
  const brById = (id) => BR.find((b) => b.id === id) || window.WPQ.category(id);
  /** El icono propio de una categoría (phone/wp-icons.js); el emoji, si falta. */
  const ico = (id, px) => { const c = brById(id) || {}; return window.WPIcon ? window.WPIcon.html(id, c.color, px, c.emoji) : esc(c.emoji || ""); };
  const FAST = QS.has("fast");                  // ?fast=1 solo para pruebas
  const STEPS_DEFAULT = 3;
  const stepsN = () => STEPS_DEFAULT;
  const MAX_STREAK = 2;
  const FLASH_EVERY = 5;
  const CHOOSE_SECS = 20;
  const VOTE_SECS = 20;
  const LIVES = 3;   // Racha
  const AUTO_NEXT = FAST ? 2 : 8;
  const MOMENT_MS = FAST ? 700 : 2600;
  const SUSPENSE_MS = FAST ? 300 : 2400;   // las falsas se apagan una a una y luego se enciende la buena   // «Y la respuesta correcta es…» antes de iluminarla
  const suspenseMs = () => (S && S.solo && !FAST ? 1300 : SUSPENSE_MS);   // jugando solo no hay a quién tener en vilo
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (n) => Math.floor(Math.random() * n);
  const snd = (name, arg) => { if (window.WPSound) window.WPSound.play(name, arg); };
  const mus = (fn, v) => { if (window.WPSound && window.WPSound[fn]) window.WPSound[fn](v); };   // música: setStyle / setIntensity

  const FS = { on: false, want: true }, IN_APP = window.parent !== window;   // pantalla completa (ver fsSet)
  function fsUi() {
    const quit = `🚪 ${t("quit")}`, full = `⛶ ${t("fullShort")}`;
    $("wpHomeFs").textContent = FS.on ? quit : full;
    $("wpPmFull").textContent = FS.on ? `⛶ ${t("fullOff")}` : full;
  }
  var S = null;            // (var: t() la mira antes de llegar aquí) último estado de la sala (servidor)
  let G = null;            // partida en juego (reglas)
  let ver = -1;
  let polling = false;
  let closing = false;
  let timerRaf = 0;
  let chooseRaf = 0;
  let qrFor = "";
  let lobbyGreeted = false;
  let qEnd = 0, qKey = "", lastTickSec = -1;
  const known = new Set();
  const PREFS_KEY = "wikiparty:prefs";
  const prefs = Object.assign({ sound: true, music: true, crowd: true, big: false, contrast: false, kidsTime: true },
    (() => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); } catch (_) { return {}; } })());  // Opciones de la partida: se recuerda lo último que se eligió en esta pantalla
  const room = (prefs.room ||= {});
  const settings = { target: [4, 6, 8].includes(room.target) ? room.target : 6, seconds: [15, 20, 30].includes(room.seconds) ? room.seconds : 20 };


  // ── Categorías de la partida: las de siempre o especiales (2026-12-17) ──────
  // Se eligen en la sala (de 4 a 8) y se recuerdan en esta tele. Con alguna especial
  // (fútbol, cine…), todos juegan como adultos: una sola versión de cada pregunta.
  const DEFAULT_CATS = window.WPQ.BRANCHES.map((b) => b.id);
  const PRESETS = [
    { k: "presetDefault", ids: DEFAULT_CATS },
    { k: "presetFun", ids: ["anime", "games", "comics", "film", "tv", "music"] },
    { k: "presetCulture", ids: ["books", "paintings", "music", "film", "monuments", "inventions"] },
    { k: "presetHistory", ids: ["rulers", "nobel", "inventions", "monuments", "history", "science"] },
    { k: "presetSports", ids: ["football", "sports", "geo", "peoples"] },
  ];
  const MIN_AVAIL = 60;   // elementos mínimos de una categoría especial en el idioma de la partida
  const packOk = (id) => { const p = window.WPQ.packs().find((x) => x.id === id); return !p || ((p.avail || {})[DATA_LANG] || 0) >= MIN_AVAIL; };
  const catsList = (ids) => ids.map((id) => window.WPQ.category(id)).filter(Boolean);
  const isDefaultCats = (ids) => ids.length === DEFAULT_CATS.length && ids.every((id, i) => id === DEFAULT_CATS[i]);
  const hasSpecial = (ids) => ids.some((id) => window.WPQ.isPack(id));
  const rband = (r) => (G && G.allAdult ? "adult" : (r.band || "adult"));
  function currentCats() {
    const c = (prefs.cats || []).filter((id) => window.WPQ.category(id) && packOk(id));
    return c.length >= 4 && c.length <= 8 ? c : DEFAULT_CATS.slice();
  }
  function renderCatsBtn() {
    const ids = currentCats();
    // El botón enseña los iconos de las categorías elegidas: así se ve qué tablero va a salir
    $("txCatsLbl").textContent = `${t("cats")} · ${isDefaultCats(ids) ? t("catsDefault") : ids.length}`;
    $("wpCats").innerHTML = `<span class="wp-cats-icons">${ids.map((id) => ico(id)).join("")}</span><span class="wp-cats-edit" aria-hidden="true">✎</span>`;
    $("wpCats").title = ids.map(brName).join(" · ");
    $("wpCats").setAttribute("aria-label", `${t("catsTitle")}: ${ids.map(brName).join(", ")}`);
    $("wpCatsNote").textContent = t("catsAdult");
    $("wpCatsNote").hidden = !hasSpecial(ids);
    if (!G) BR = catsList(ids);
    // la duración no puede pedir más colores que columnas
    const len = $("wpLength");
    for (const o of len.options) o.disabled = Number(o.value) > ids.length;
    if (Number(len.value) > ids.length) len.value = String([4, 6, 8].filter((n) => n <= ids.length).pop());
    renderOptsSum();
  }
  /** Lo elegido, en una línea junto al botón de opciones. */
  function renderOptsSum() {
    const sel = (id) => { const o = $(id).selectedOptions[0]; return o ? o.textContent : ""; };
    const cats = currentCats();
    $("wpOptsSum").textContent = [`${t("cats")}: ${isDefaultCats(cats) ? t("catsDefault") : cats.length}`, sel("wpLength"), sel("wpSeconds"), S && S.teams ? t("teamsTitle") : ""].filter(Boolean).join(" · ");
  }
  function openCats() {
    let sel = currentCats().slice();
    const back = document.createElement("div");
    back.className = "wp-dlg-back is-page af-page";
    const chip = (id) => {
      const c = window.WPQ.category(id), ok = packOk(id), on = sel.includes(id);
      return `<button type="button" class="wp-chip${on ? " is-on" : ""}" data-id="${esc(id)}" style="--c:${esc(c.color)}"${ok ? "" : " disabled"} aria-pressed="${on}">
        <span class="wp-chip-em">${ico(id)}</span><span>${esc(brName(id))}</span>${on ? `<b class="wp-chip-n">${sel.indexOf(id) + 1}</b>` : ""}${ok ? "" : `<small>${esc(t("catsFew"))}</small>`}</button>`;
    };
    const draw = () => {
      const top = (back.querySelector(".af-body") || {}).scrollTop || 0;
      back.innerHTML = `<div class="wp-dlg wp-cats-dlg" role="dialog" aria-modal="true" aria-label="${esc(t("catsTitle"))}">
        <header class="af-head"><button type="button" class="af-mb af-mb--sm" data-cancel>‹ ${esc(t("back"))}</button><h2>${esc(t("catsTitle"))}</h2>
          <nav class="af-tabs">${PRESETS.map((p, i) => `<button type="button" class="af-mb af-mb--sm" data-preset="${i}">${esc(t(p.k))}</button>`).join("")}</nav></header>
        <div class="af-body"><div class="af-in">
        <p class="af-lead">${esc(t("catsHint"))}</p>
        <h4>${esc(t("catsStd"))}</h4><div class="wp-chips">${DEFAULT_CATS.map(chip).join("")}</div>
        <h4>${esc(t("catsSpecial"))}</h4><div class="wp-chips">${window.WPQ.packs().map((p) => chip(p.id)).join("")}</div>
        <p class="wp-famq-note">${esc(t("famQNote"))} <button type="button" class="ui-btn ui-btn--secondary wp-famq-open">${esc(t("famQBtn"))}</button></p>
        </div></div>
        <footer class="af-foot"><b>${esc(t("catsCount", { n: sel.length }))}</b>
          <button type="button" class="af-mb af-mb--main" data-done${sel.length < 4 ? " disabled" : ""}>${esc(t("catsDone"))}</button></footer></div>`;
      back.querySelector(".af-body").scrollTop = top;
    };
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey, true); ($("scSolo").hidden ? $("wpCats") : $("wpSoloCats")).focus(); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    back.addEventListener("click", (e) => {
      const c = e.target.closest("[data-id]"), p = e.target.closest("[data-preset]");
      if (c && !c.disabled) {
        const id = c.dataset.id;
        if (sel.includes(id)) sel = sel.filter((x) => x !== id);
        else if (sel.length < 8) sel.push(id);
        else toast(t("catsMax"));
        draw();
      } else if (p) { sel = PRESETS[Number(p.dataset.preset)].ids.filter(packOk); draw(); }
      else if (e.target.closest("[data-done]")) { prefs.cats = isDefaultCats(sel) ? null : sel; applyPrefs(); renderCatsBtn(); if (!$("scSolo").hidden) renderSolo(); close(); }
      else if (e.target.closest("[data-cancel]") || e.target === back) close();
    });
    document.addEventListener("keydown", onKey, true);
    draw();
    document.body.appendChild(back);
    const first = back.querySelector("[data-done]");
    if (first) first.focus();
  }

  // ── Textos fijos y preferencias ──────────────────────────────────────────
  if ((prefs.pv || 0) < 2) { prefs.music = true; prefs.crowd = true; prefs.pv = 2; }   // 2026-12-19: música nueva, encendida por defecto
  function staticTexts() {
    $("wpClose").textContent = t("close");
    $("wpPmResume").textContent = t("resume");
    fsUi();
    $("wpPmClose").textContent = t("close");
    $("wpMenu").title = t("menu"); $("wpMenu").setAttribute("aria-label", t("menu"));
    $("txHomeTag").textContent = t("tagline");
    $("txHomeHelp").textContent = t("familyHelp");
    $("wpCreate").textContent = `🎉 ${t("menuFamily")}`;
    $("wpHomeSolo").textContent = `👤 ${t("menuSolo")}`;
    $("wpHomeSolo").hidden = TELE;   // la tele solo enseña la partida de la casa
    for (const b of document.querySelectorAll(".af-mb.wp-set-open")) b.textContent = `⚙️ ${t("settingsSum")}`;
    for (const id of ["wpSoloBack", "wpLobbyBack", "wpSetBack"]) $(id).textContent = `‹ ${t("back")}`;
    $("txLobbyTitle").textContent = t("menuFamily");
    $("txSoloTitle").textContent = t("menuSolo");
    $("wpLobbyFull").title = t("fullTitle"); $("wpLobbyFull").setAttribute("aria-label", t("fullTitle"));
    $("txSoloSecs").textContent = t("seconds");
    $("wpSoloSecs").innerHTML = [15, 20, 30, 60].map((n) => `<option value="${n}">${esc(t("secondsOpt", { n }))}</option>`).join("");
    $("txSoloAge").textContent = t("ageL");
    $("wpSoloAge").innerHTML = ["kids", "teen", "adult"].map((k) => `<option value="${k}">${esc(t("bands")[k])}</option>`).join("");
    $("txSoloKeys").textContent = t("soloKeys");
    $("wpSoloGo").textContent = `▶ ${t("play")}`;
    $("txJoinTitle").textContent = t("joinTitle");
    $("txJoinOr").textContent = t("joinOr");
    $("txCode").textContent = t("code");
    $("txHelpSum").textContent = t("helpSum");
    $("txHelpBody").textContent = t("helpBody");
    $("txPlayers").textContent = t("players");
    $("txLength").textContent = t("length");
    $("txSeconds").textContent = t("seconds");
    $("wpLength").innerHTML = [4, 6, 8].map((n) => `<option value="${n}"${n === settings.target ? " selected" : ""}>${esc(t("lengthOpts")[n])}</option>`).join("");
    $("wpSeconds").innerHTML = [15, 20, 30].map((n) => `<option value="${n}"${n === settings.seconds ? " selected" : ""}>${esc(t("secondsOpt", { n }))}</option>`).join("");
    $("wpStart").textContent = t("start");
    $("txMode").textContent = t("mode");
    $("wpMode").innerHTML = ["solo", "teams"].map((k) => `<option value="${k}">${esc(t("modeOpts")[k])}</option>`).join("");
    $("txFact").textContent = t("fact");
    $("wpReport").textContent = t("report");
    $("txRulesSum").textContent = t("rulesSum");
    $("txSettingsSum").textContent = t("settingsSum");
    $("txOptsTitle").textContent = t("roomOpts");
    $("wpOptsOpen").textContent = `🎛️ ${t("roomOpts")}`;
    $("wpOptsBack").textContent = $("wpSetBack").textContent;
    $("wpBringHere").textContent = t("bringHere");
    $("wpEndFame").textContent = t("fameBtn");
    $("wpHomeFame").textContent = t("fameBtn");
    $("wpLobbyFame").textContent = t("fameBtn");
    $("wpHomeFamQ").textContent = t("famQBtn");
    $("wpElseClose").textContent = t("close");
    renderCatsBtn();
    $("txRules").innerHTML = [t("bandsNote"), ...t("rules")].map((s) => `<li>${esc(s)}</li>`).join("");
    $("wpSkip").textContent = t("skip");
    $("wpAgain").textContent = t("again");
    $("wpToLobby").textContent = t("toLobby");
    $("txSound").textContent = t("sound");
    $("txMusic").textContent = t("music");
    $("txBig").textContent = t("big");
    $("txContrast").textContent = t("contrast");
    $("txKidsTime").textContent = t("kidsTime");
    $("txKeys").textContent = t("keys");
    $("txPaused").textContent = t("paused");
    $("txPausedHint").textContent = t("pausedHint");
    $("wpFull").textContent = "⛶";
    $("wpFull").title = t("fullTitle");
    $("wpFull").setAttribute("aria-label", t("fullTitle"));
    $("wpOptSound").checked = prefs.sound;
    $("wpOptMusic").checked = prefs.music;
    $("wpOptBig").checked = prefs.big;
    $("wpOptContrast").checked = prefs.contrast;
    $("wpOptKids").checked = prefs.kidsTime;
    $("wpOptCrowd").checked = prefs.crowd;
    $("txCrowd").textContent = t("crowd");
  }

  function applyPrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
    document.documentElement.classList.toggle("wp-big", !!prefs.big);
    document.documentElement.classList.toggle("wp-contrast", !!prefs.contrast);
    if (window.WPSound) {
      window.WPSound.setOn(prefs.sound); window.WPSound.setCrowd(prefs.crowd !== false);
      window.WPSound.setMusic(prefs.sound && prefs.music && !!(S && S.open));   // también en la sala, en calma
    }
  }

  // ── Avisos ───────────────────────────────────────────────────────────────
  let toastT = 0;
  function toast(msg) {
    const el = $("wpToast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function confirmBox(msg) {   // sin avisos nativos del navegador
    return new Promise((res) => {
      const back = document.createElement("div");
      back.className = "wp-dlg-back";
      back.innerHTML = `<div class="wp-dlg" role="dialog" aria-modal="true"><p>${esc(msg)}</p>
        <div class="wp-dlg-btns"><button class="ui-btn ui-btn--secondary" data-v="0">${esc(t("no"))}</button>
        <button class="ui-btn ui-btn--primary" data-v="1">${esc(t("yes"))}</button></div></div>`;
      const done = (v) => { back.remove(); document.removeEventListener("keydown", onKey, true); res(v); };
      const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(false); } };
      back.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (b) done(b.dataset.v === "1"); else if (e.target === back) done(false);
      });
      document.addEventListener("keydown", onKey, true);
      document.body.appendChild(back);
      back.querySelector('[data-v="1"]').focus();
    });
  }

  /** Momento grande a pantalla completa unos segundos (color conseguido, relámpago, ganador…),
   *  con la cara de Michael Knowledge si se indica. */
  /** Cartel de ronda a pantalla completa: «¡Pregunta de color!», «Relámpago», «La pregunta final». */
  function roundCard(kind, branchId, sub) {
    const b = brById(branchId) || {};
    const el = $("wpCard");
    el.style.setProperty("--c", b.color || "#555");
    el.dataset.kind = kind;
    $("wpCardIcon").innerHTML = kind === "flash" ? "⚡" : kind === "final" ? "🏁" : ico(branchId);
    $("wpCardTitle").textContent = t({ color: "cardColor", flash: "cardFlash", final: "cardFinal" }[kind]);
    $("wpCardSub").textContent = sub || "";
    el.hidden = false;
    el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
    snd(kind === "final" ? "final" : kind === "flash" ? "flash" : "whoosh");
    if (kind === "color") setTimeout(() => snd("sparkle"), 250);
    return wait(FAST ? 250 : 1700).then(() => { el.hidden = true; });
  }
  function moment(icon, title, text, color, ms, expr) {
    momentOpen(icon, title, text, color, expr);
    return wait(ms || MOMENT_MS).then(() => { $("wpMoment").hidden = true; });
  }
  function momentOpen(icon, title, text, color, expr) {
    const el = $("wpMoment");
    if (String(icon || "").startsWith("<")) $("wpMomentIcon").innerHTML = icon; else $("wpMomentIcon").textContent = icon || "";
    $("wpMomentTitle").textContent = title || "";
    $("wpMomentText").textContent = text || "";
    $("wpMomentFace").hidden = !expr;
    if (expr) $("wpMomentFace").src = face(expr);
    el.style.setProperty("--c", color || "var(--ink)");
    el.hidden = false;
    el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
  }

  // ── Michael Knowledge, el presentador ───────────────────────────────────
  // 10 expresiones (phone/mk-<nombre>.webp, fondo transparente; las usa también el móvil).
  // Habla letra a letra con un «blip», cambia de cara con un fundido y respira cuando está quieto.
  // Sitio fijo: una columna a la izquierda (más ancha con el tablero) para no tapar nada.
  const HOST_EXPR = ["explicativo", "entusiasta", "reflexivo", "sorprendido", "preocupado", "esceptico", "divertido", "convencido", "complicidad", "conclusivo"];
  const face = (e) => `phone/mk-${HOST_EXPR.includes(e) ? e : "explicativo"}.webp`;
  for (const e of HOST_EXPR) { const im = new Image(); im.src = face(e); }   // se precargan para que no parpadee
  const REDUCED = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lastLine = {};
  let typeT = 0, faceT = 0, hostAt = 0, tipIdx = 0;
  const listFmt = (names) => { try { return new Intl.ListFormat(DATA_LANG, { type: "conjunction" }).format(names); } catch (_) { return names.join(", "); } };

  /** Elige una frase de la clave (sin repetir la última); con niños mezcla también la versión «Kids». */
  function hostLine(key, vars, kids, seq) {
    let lines = t(key);
    if (!Array.isArray(lines)) lines = [String(lines || "")];
    if (kids) { const k = t(key + "Kids"); if (Array.isArray(k)) lines = [...lines, ...k, ...k]; }
    let line;
    if (seq !== undefined) line = lines[seq % lines.length];
    else {
      const pool = lines.length > 1 ? lines.filter((l) => l !== lastLine[key]) : lines;
      line = pool[rnd(pool.length)];
    }
    lastLine[key] = line;
    for (const [a, b] of Object.entries(vars || {})) line = line.split(`{${a}}`).join(b);
    return line;
  }

  function host(expr, key, vars, opts = {}) {
    if (!S || !$("wpElsewhere").hidden) return;   // la partida la lleva otra pantalla
    const who = opts.who ? player(opts.who) : null;
    const kids = G && G.allAdult ? false : who ? who.band === "kids" : S.players.some((p) => p.band === "kids");
    const line = hostLine(key, vars, kids, opts.seq);
    const img = $("wpHostImg");
    const src = face(expr);
    if (!img.getAttribute("src")) img.src = src;
    else if (img.getAttribute("src") !== src) {
      clearTimeout(faceT);
      img.classList.add("is-fade");
      faceT = setTimeout(() => { img.src = src; img.classList.remove("is-fade"); }, REDUCED ? 0 : 150);
    }
    $("wpHost").hidden = false;
    hostAt = performance.now();
    typeLine(line);
    // Gesto al hablar (inclina la cabeza, asiente o se sorprende, según la cara)
    const gest = { sorprendido: "jump", entusiasta: "jump", preocupado: "shake", esceptico: "tilt", reflexivo: "tilt", conclusivo: "nod", convencido: "nod" }[expr] || "nod";
    img.dataset.g = ""; void img.offsetWidth; img.dataset.g = gest;
    // Y la misma frase en la barra del móvil del anfitrión
    if (G) { G.say = { l: line.slice(0, 220), e: expr }; clearTimeout(sayT); sayT = setTimeout(() => { if (G && S && S.open) api("board", { board: boardObj() }).then(apply).catch(() => {}); }, 450); }
  }
  let sayT = 0;
  /** Solo la cara de Michael, sin frase nueva (reacciona en vivo durante la pregunta). */
  function hostFace(expr) {
    const img = $("wpHostImg"), src = face(expr);
    if ($("wpHost").hidden || img.getAttribute("src") === src) return;
    img.classList.add("is-fade");
    clearTimeout(faceT);
    faceT = setTimeout(() => { img.src = src; img.classList.remove("is-fade"); }, REDUCED ? 0 : 150);
  }

  function typeLine(line) {
    clearInterval(typeT);
    const say = $("wpHostSay");
    const bub = say.parentElement;
    bub.classList.remove("is-talk"); void bub.offsetWidth; bub.classList.add("is-talk");
    if (REDUCED) { say.textContent = line; return; }
    const chars = [...line];
    let i = 0;
    say.textContent = "";
    typeT = setInterval(() => {
      i++;
      say.textContent = chars.slice(0, i).join("");
      if (i % 3 === 1 && /[\p{L}\p{N}]/u.test(chars[i - 1] || "")) snd("blip");
      if (i >= chars.length) clearInterval(typeT);
    }, 30);
  }

  /** Michael Knowledge en grande en el centro un momento (apertura). */
  async function hostBig(expr, key, vars, ms) {
    host(expr, key, vars);
    $("wpHost").classList.add("is-big");
    await wait(ms);
    $("wpHost").classList.remove("is-big");
  }

  const hideHost = () => { $("wpHost").hidden = true; document.body.dataset.host = ""; };
  /** Columna del presentador: «side» (ancha, con el tablero) o «corner» (estrecha, con la pregunta). */
  function hostPlace(place) {
    document.body.dataset.host = $("wpHost").hidden ? "" : place;
  }

  // Sala de espera: consejos que van rotando mientras no pasa nada más
  setInterval(() => {
    if (!S || G || S.phase !== "lobby" || performance.now() - hostAt < 9000) return;
    host("explicativo", "hostTips", {}, { seq: tipIdx++ });
  }, 1500);

  // ── Red ──────────────────────────────────────────────────────────────────
  async function api(path, body) {
    const r = await fetch(`/api/party/${path}`, body === undefined ? { headers: { "X-Brain": BRAIN } } : {
      method: "POST", headers: { "Content-Type": "application/json", "X-Brain": BRAIN }, body: JSON.stringify(body),
    });
    if (!r.ok) {
      let code = String(r.status);
      try { code = (await r.json()).detail || code; } catch (_) {}
      throw new Error(code);
    }
    return r.json();
  }

  async function pollLoop() {
    if (polling) return;
    polling = true;
    while (S && S.open && !closing) {
      try {
        apply(await api(`state?since=${ver}`));
      } catch (_) {
        await wait(1500);
      }
    }
    polling = false;
  }

  // ── Jugadores ────────────────────────────────────────────────────────────
  const player = (pid) => (S && S.players.find((p) => p.id === pid)) || null;
  const pname = (pid) => (player(pid) || {}).name || "?";

  function avatar(p) {
    if (!p) return `<span class="wp-av">?</span>`;
    if (p.uid && p.has_photo)
      return `<span class="wp-av" style="background:${esc(p.color)}"><img alt="" src="/api/users/${esc(p.uid)}/avatar"></span>`;
    return `<span class="wp-av" style="background:${esc(p.color)}">${esc((p.name || "?").trim().charAt(0).toUpperCase())}</span>`;
  }

  // ── Michael conoce a la casa (Salón de la fama) ─────────────────────────
  const newcomers = new Set();
  /** Las medallas de oro de una persona en las categorías de esta partida (o en todas). */
  function goldsOf(p, cats) {
    if (!fameCache || !window.WPFame || !p) return [];
    const k = famePersonKey(p);
    return (cats || [...new Set(Object.values(fameCache.people || {}).flatMap((x) => Object.keys(x.cats || {})))])
      .filter((c) => window.WPFame.medalsOf(fameCache, c)[0] === k);
  }
  /** La categoría que mejor se le da (con 8 preguntas o más), o null. */
  function favCat(p) {
    const P = fameCache && p && (fameCache.people || {})[famePersonKey(p)];
    if (!P) return null;
    const best = Object.entries(P.cats || {}).filter(([, x]) => x.a >= 8).sort((a, z) => z[1].r / z[1].a - a[1].r / a[1].a)[0];
    return best && best[1].r / best[1].a >= 0.6 ? best[0] : null;
  }
  /** Bienvenida a quien entra: si ya ha jugado aquí, Michael se acuerda (título, oro). */
  function welcome(p) {
    const P = fameCache && !S.teams && (fameCache.people || {})[famePersonKey(p)];
    if (P && P.games) {
      const gold = goldsOf(p)[0];
      if (gold) return host("complicidad", "hostWelcomeGold", { name: p.name, cat: brName(gold) }, { who: p.id });
      return host("entusiasta", "hostWelcomeBack", { name: p.name, title: personTitle(p) || "", n: P.wins || 0 }, { who: p.id });
    }
    host("entusiasta", "hostWelcome", { name: p.name }, { who: p.id });
  }
  /** Al empezar: si juega alguien con un oro de las categorías de hoy o con un récord, lo dice. */
  async function fameIntro() {
    if (!fameCache || S.teams || !G || G.duel) return;
    const cats = BR.map((b) => b.id);
    for (const id of G.order) {
      const p = player(id), g = goldsOf(p, cats)[0];
      if (g) { host("complicidad", "hostFameGold", { name: p.name, cat: brName(g) }, { who: id }); await wait(FAST ? 300 : 3200); return; }
    }
    const rec = Object.values(fameCache.rec || {}).find((r) => G.order.some((id) => famePersonKey(player(id)) === r.k));
    if (rec) { host("divertido", "hostFameRec", { name: rec.n }); await wait(FAST ? 300 : 3000); }
  }

  // ── Pantallas ────────────────────────────────────────────────────────────
  function show(id) {
    if (id !== "scLobby") $("ovOpts").hidden = true;   // p. ej. el anfitrión empieza desde su móvil
    for (const s of document.querySelectorAll(".wp-screen")) s.hidden = s.id !== id;
    document.body.classList.toggle("wp-af", id !== "scGame");   // menús: ilustración de fondo y sin barra de arriba
    fitSoon();
  }

  function joinAddress() {
    const u = (S && S.urls && S.urls[0]) || "";
    return u.replace(/^https?:\/\//, "").replace(/\/\?c=.*$/, "");
  }

  let soloWas = false;
  function apply(st) {
    if (!st || !st.open) {
      S = null; ver = -1; G = null;
      dropSave();
      $("wpClose").hidden = $("wpPause").hidden = $("wpFull").hidden = true;
      $("wpCodeTop").hidden = true;
      $("wpPaused").hidden = true;
      // Fuera de la partida: vuelve la barra de arriba y se apaga el fondo de la categoría
      document.body.classList.remove("wp-ingame", "wp-fxbg", "wp-branch");
      $("wpMenu").hidden = true; $("wpCard").hidden = true;
      if (window.WPFx) window.WPFx.bg(null);
      applyPrefs();
      show("scHome");
      hideHost();
      fameBadge();
      return;
    }
    if (st.ver < ver) return;   // respuesta vieja que llega tarde
    const first = !S;
    S = st; ver = st.ver;
    if (st.brain && st.brain !== BRAIN) { showElsewhere(); return; }
    if (!$("wpElsewhere").hidden) $("wpElsewhere").hidden = true;
    hostCommand(st, first);
    for (const p of st.players) {
      if (!known.has(p.id)) {
        known.add(p.id);
        if (!first) {
          toast(t("joined", { name: p.name }));
          snd("join");
          if (st.phase === "lobby" && !G) { S = st; welcome(p); }
          G || (newcomers.add(p.id), setTimeout(() => newcomers.delete(p.id), 1200));
        }
      }
    }
    if (soloWas !== !!st.solo) {   // botones que cambian de texto al jugar solo
      soloWas = !!st.solo;
      for (const [id, k] of [["wpClose", "close"], ["wpPmClose", "close"], ["wpAgain", "again"], ["wpToLobby", "toLobby"]]) $(id).textContent = t(k);
      document.body.classList.toggle("wp-is-solo", soloWas);
    }
    $("wpClose").hidden = $("wpFull").hidden = false;
    $("wpPause").hidden = st.phase === "lobby" || st.phase === "end" || !G;
    $("wpPause").textContent = G && G.paused ? t("resume") : t("pause");
    $("wpPaused").hidden = !(G && G.paused);
    // En partida no hay barra de web: solo el código en una esquina y ☰ (menú de pausa)
    const inGame = !!G && st.phase !== "lobby" && st.phase !== "end";
    document.body.classList.toggle("wp-ingame", inGame);
    $("wpMenu").hidden = !inGame;
    $("wpPmJoin").textContent = t("joinCorner", { url: joinAddress(), code: st.code }).replace(/<\/?b>/g, "");
    $("wpPmJoin").hidden = !!st.solo;
    $("wpCodeTop").hidden = st.phase === "lobby" || !!st.solo;
    $("wpCodeTop").innerHTML = esc(t("joinCorner", { url: joinAddress(), code: st.code }));
    $("wpCodeTop").dataset.code = `📱 ${st.code}`;   // en partida solo el código (la dirección está en el menú de pausa)
    if (st.phase === "lobby" && st.solo) return;   // un jugador no tiene sala: startSolo() empieza enseguida
    if (st.phase === "lobby") {
      if (G || !lobbyGreeted) { lobbyGreeted = true; host("explicativo", "hostHello"); }
      G = null; renderLobby(); hostPlace("corner"); return;
    }
    if (G) drive();
    renderGame();
    saveGame();
  }

  // ── Guardar y recuperar la partida (si la tele se recarga a mitad) ──────
  // Las reglas viven en la tele: se guardan en localStorage y, si al volver la sala sigue
  // abierta (el servidor espera 25 s), se recuperan y la partida sigue donde iba.
  const SAVE_KEY = "wikiparty:game";
  const SAVE_SKIP = new Set(["busy", "vote", "asked", "autoEnd", "chooseEnd", "voteEnd", "pausedAt", "suspenseQn", "suspenseUntil", "suspenseAt", "revealAt", "rankMove", "nextQn"]);
  let saveT = 0, srvSaveT = 0;
  const snapshot = () => {
    const o = {};
    for (const [k, v] of Object.entries(G)) if (!SAVE_SKIP.has(k)) o[k] = v instanceof Set ? { __set: [...v] } : v;
    return { code: S.code, at: Date.now(), G: o };
  };
  function saveGame() {
    if (!G || !S) return;
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (!G || !S) return;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch (_) {}
    }, 300);
    // y en el servidor, cada poco: si otra pantalla (la tele o el PC) se queda con la partida, sigue donde iba
    if (!srvSaveT) srvSaveT = setTimeout(() => {
      srvSaveT = 0;
      if (G && S && (!S.brain || S.brain === BRAIN)) api("save", { data: snapshot() }).catch(() => {});
    }, 1500);
  }
  const dropSave = () => { clearTimeout(saveT); try { localStorage.removeItem(SAVE_KEY); } catch (_) {} };

  function loadSaved(st, given) {
    try {
      const sv = given || JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!sv || sv.code !== st.code || Date.now() - sv.at > 3 * 3600e3) return null;
      const g = {};
      for (const [k, v] of Object.entries(sv.G)) g[k] = v && v.__set ? new Set(v.__set) : v;
      return g;
    } catch (_) { return null; }
  }

  function resumeGame(st, given) {
    const g = loadSaved(st, given);
    if (!g || st.phase === "lobby") return false;
    G = g;
    if (G.cats) BR = catsList(G.cats);
    G.token = (G.token || 0) + 1;
    G.busy = false; G.vote = null;
    G.autoEnd = G.chooseEnd = G.voteEnd = 0;
    G.paused = !!st.paused;
    if (G.paused) G.pausedAt = performance.now();
    G.asked = new Set([...(G.banned || []), ...(G.gameKeys || [])]);
    api("recent").then((r) => { for (const k of r.recent || []) if (G) G.asked.add(k); }).catch(() => {});
    for (const p of st.players) known.add(p.id);
    const now = performance.now();
    if (st.phase === "choose" && st.choose) {
      if (st.choose.vote) { G.vote = { tok: G.token, voters: st.choose.voters || [] }; G.voteEnd = now + st.choose.remain_ms; }
      else { G.awaitChoose = G.token; G.chooseOpen = st.choose.options.map((o) => o.id); G.chooseEnd = now + st.choose.remain_ms; }
    }
    S = null;
    apply(st);   // si faltaba corregir la última pregunta, drive() lo hace ahora
    if (!G) return true;
    if (st.phase === "reveal" && st.q && G.appliedQn === st.q.n && !G.winner) startAuto();
    if (st.phase === "board") { const tok = G.token; setTimeout(() => { if (G && G.token === tok) beginTurn({ resume: true }); }, 1500); }
    if (st.phase !== "end") host("entusiasta", "hostBack");
    applyPrefs();
    return true;
  }

  function renderLobby() {
    show("scLobby");
    mus("setStyle", "board"); mus("setIntensity", 0);
    if (window.WPFx) { window.WPFx.bg(null); document.body.classList.remove("wp-fxbg"); }
    const url = (S.urls && S.urls[0]) || "";
    $("wpNoNet").hidden = !!url;
    $("wpNoNet").textContent = t("noNet");
    $("wpUrl").innerHTML = (S.urls || []).map((u) => esc(u.replace(/\/\?c=.*$/, ""))).join("<br>");
    $("wpCode").textContent = S.code;
    const tele = (S.tele || [])[0];
    $("wpTele").hidden = TELE || !tele;
    if (tele) $("wpTele").innerHTML = `📺 ${esc(t("teleHint"))}<br><b>${esc(tele.replace(/^https?:\/\//, ""))}</b>`;
    if (url && qrFor !== url) {
      qrFor = url;
      try {
        const qr = qrcode(0, "M");
        qr.addData(url);
        qr.make();
        $("wpQr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
      } catch (_) { $("wpQr").textContent = ""; }
    }
    $("wpCount").textContent = `${S.players.length}/${S.max}`;
    $("txPlayers").textContent = S.teams ? t("teamsTitle") : t("players");
    $("wpMode").value = S.teams ? "teams" : "solo";
    renderOptsSum();
    const slots = [];
    // Los que han entrado y un solo hueco «Libre» (el recuento n/máx ya dice cuántos caben)
    for (let i = 0; i < Math.min(S.max, S.players.length + 1); i++) {
      const p = S.players[i];
      if (!p) { slots.push(`<li class="wp-slot is-empty">${esc(t("empty"))}</li>`); continue; }
      const isHost = S.host === p.id, title = personTitle(p);
      slots.push(`<li class="wp-slot${p.online ? "" : " is-off"}${isHost ? " is-host" : ""}${newcomers.has(p.id) ? " is-new" : ""}" style="--pc:${esc(p.color || "")}">${avatar(p)}
        <span class="wp-name-wrap"><span class="wp-name">${esc(p.name)}${p.online ? "" : ` <span class="wp-off">· ${esc(t("offline"))}</span>`}</span>
        <span class="wp-chips-row">${isHost ? `<span class="wp-band wp-host-chip">🎮 ${esc(t("hostChip"))}</span>` : ""}${p.band ? `<span class="wp-band">${esc(t("bands")[p.band] || "")}</span>` : ""}${title ? `<span class="wp-band wp-title-chip">${esc(title)}</span>` : ""}</span></span>
        ${isHost || S.teams ? "" : `<button class="wp-mkhost" data-host="${esc(p.id)}" title="${esc(t("makeHost"))}" aria-label="${esc(t("makeHost"))}">🎮</button>`}
        <button class="wp-kick" data-kick="${esc(p.id)}" title="${esc(t("kick"))}" aria-label="${esc(t("kick"))}">✕</button></li>`);
    }
    $("wpSlots").innerHTML = slots.join("");
    $("wpStart").disabled = !S.players.length;
    $("wpStart").title = S.players.length ? "" : t("needPlayers");
  }

  // ── Reglas ───────────────────────────────────────────────────────────────
  const activePid = () => (G && G.order.length ? G.order[G.turn % G.order.length] : null);
  const prog = (pid, b) => ((G.progress[pid] || {})[b] || 0);
  const colorsOf = (pid) => BR.filter((b) => prog(pid, b.id) >= stepsN()).length;
  const stat = (pid) => (G.stats[pid] ||= { right: 0, answered: 0, ms: 0, steals: 0 });

  function boardObj() {
    return {
      target: G.target, steps: stepsN(), turn: activePid(), final: G.final, winner: G.winner,
      branch: G.branch, msg: G.msgs.join(" "), title: G.title || "",
      branches: BR.map((b) => ({ id: b.id, emoji: b.emoji, color: b.color, label: brName(b.id) })),
      progress: G.progress,
      fact: G.fact && S && S.q && G.fact.key === S.q.meta.key ? { title: G.fact.title, text: G.fact.text, wiki: G.fact.wiki } : null,
      mode: G.mode || "classic", points: G.points, fam: G.fam, mk: G.mk, coopTarget: G.coopTarget, qCount: G.qCount, qTotal: G.qTotal,
      coopWon: !!G.coopWon, learned: (G.learned || []).map((x) => x.title).slice(-40), say: G.say || null,
      fame: G.fameByPid || null,
    };
  }

  function syncOrder() {
    const ids = S.players.map((p) => p.id);
    const cur = activePid();
    G.order = G.order.filter((id) => ids.includes(id));
    for (const id of ids) if (!G.order.includes(id)) { G.order.push(id); G.progress[id] ||= {}; }
    const i = G.order.indexOf(cur);
    if (i >= 0) G.turn = i; else if (G.order.length) G.turn = G.turn % G.order.length;
  }

  async function scene(phase, extra = {}) {
    apply(await api("scene", Object.assign({ phase, board: boardObj() }, extra)));
  }

  /** Sorteo de quién empieza: los nombres pasan cada vez más despacio hasta pararse. */
  async function drawStarter(order) {
    if (order.length < 2) return 0;
    const pick = rnd(order.length);
    const el = $("wpMoment");
    momentOpen("🎲", t("drawTitle"), "", "var(--ink)", "complicidad");
    const steps = FAST ? 6 : 14 + pick;
    for (let i = 0; i <= steps; i++) {
      const id = order[(pick - steps + i + order.length * 20) % order.length];
      $("wpMomentText").textContent = pname(id);
      snd("tick");
      await wait(FAST ? 40 : 70 + i * i * 2.2);
    }
    $("wpMomentText").textContent = t("drawStarts", { name: pname(order[pick]) });
    $("wpMomentFace").src = face("entusiasta");
    snd("choose");
    await wait(FAST ? 400 : 1600);
    el.hidden = true;
    return pick;
  }

  async function startGame(opts = {}) {
    if (!S || !S.players.length) { toast(t("needPlayers")); return; }
    const solo = opts.solo || null;   // un jugador: { mode: coop | theme | streak, cat, seconds }
    settings.target = Number($("wpLength").value) || 6;
    settings.seconds = Number($("wpSeconds").value) || 20;
    const duel = opts.duel || null;   // retar por una medalla: una Ronda temática corta entre dos
    const mode = duel ? "theme" : solo ? solo.mode : "classic";   // en familia, siempre el Clásico
    const cats = currentCats();
    BR = catsList(cats);
    if (G) clearTimers();
    let banned = [], recent = [];
    try { banned = (await api("banned")).banned || []; } catch (_) {}
    try { recent = (await api("recent")).recent || []; } catch (_) {}
    const order = S.players.map((p) => p.id);
    G = { target: settings.target, seconds: solo ? solo.seconds : settings.seconds, solo, lives: LIVES, stats: {}, fact: null, picks: {},
          order, turn: 0, streak: 0, progress: {}, asked: new Set([...banned, ...recent]),
          banned: new Set(banned), gameKeys: [], lastBranch: {}, turnCount: 0,
          appliedQn: S.q ? S.q.n : 0, final: false, winner: null, branch: null, msgs: [], title: "",
          token: 0, awaitChoose: 0, keep: false, flashResume: false, busy: false, paused: false,
          chooseEnd: 0, autoEnd: 0, voteEnd: 0, vote: null,
          mode, learned: [],
          theme: duel ? duel.cat : solo ? (solo.cat || "geo") : "", qTotal: duel ? 7 : 12, qCount: 0, points: {}, fam: 0, mk: 0, coopTarget: 5, cats, duel };
    // Con alguna categoría especial, todos juegan como adultos (una sola versión de cada pregunta)
    G.allAdult = mode === "theme" ? window.WPQ.isPack(G.theme) : hasSpecial(cats);
    G.target = Math.min(G.target, BR.length);
    for (const id of G.order) G.progress[id] = {};
    applyPrefs();
    G.msgs = [];
    G.title = "";
    await scene("board");
    if (duel) {   // presentación del duelo
      const cat = brById(duel.cat) || window.WPQ.category(duel.cat) || {};
      snd("flash");
      await moment("⚔️", t("duelTitle", { a: pname(duel.a), b: pname(duel.b) }), t("duelSub", { medal: t(["", "mGold", "mSilver", "mBronze"][duel.m] || "mGold"), cat: `${cat.emoji || ""} ${brName(duel.cat)}` }), cat.color, FAST ? 700 : 3600, "entusiasta");
      if (!G) return;
      host("entusiasta", "hostStart", { name: pname(duel.a) });
      await beginTurn();
      return;
    }
    snd("jingle");
    if (solo) {
      await hostBig(mode === "coop" ? "divertido" : "explicativo", { theme: "hostOpenTheme", streak: "hostOpenStreak", coop: "hostOpenCoop" }[mode],
        { n: mode === "theme" ? G.qTotal : G.coopTarget, branch: brName(G.theme) }, FAST ? 300 : 3400);
      if (G && G.solo) await beginTurn();
      return;
    }
    await hostBig("explicativo", "hostOpen",
      { names: listFmt(G.order.map(pname)), n: G.target }, FAST ? 600 : 5200);
    if (!G) return;
    await fameIntro();
    if (!G) return;
    G.turn = await drawStarter(G.order);
    host("entusiasta", "hostStart", { name: pname(G.order[G.turn]) });
    await beginTurn();
  }

  async function beginTurn(opts = {}) {
    clearTimers();
    if (G.mode !== "theme") mus("setStyle", "board");
    mus("setIntensity", 1);
    syncOrder();
    if (!G.order.length) { await toLobby(); return; }
    const tok = ++G.token;
    G.branch = null;
    G.msgs = [];
    G.fact = null;
    G.vote = null;
    // Nadie conectado: se espera
    if (!S.players.some((p) => p.online)) {
      G.title = t("nobodyOnline");
      await scene("board");
      setTimeout(() => { if (G && G.token === tok) beginTurn(opts); }, 3000);
      return;
    }
    // Racha (un jugador): categorías al azar hasta quedarse sin vidas
    if (G.mode === "streak") {
      if (G.lives <= 0) { G.winner = G.order[0]; await finish(); return; }
      G.qCount++;
      const ids = BR.map((b) => b.id).filter((id) => BR.length < 2 || id !== G.lastCat);
      G.lastCat = ids[rnd(ids.length)];
      await askQuestion(G.lastCat, tok, { theme: true });
      return;
    }
    // Ronda temática: todos responden a la vez, sin turnos
    if (G.mode === "theme") {
      if (G.qCount >= G.qTotal && G.duel) {   // duelo: gana quien más acierte de los dos; si empatan, se queda quien tenía la medalla
        const pa = G.points[G.duel.a] || 0, pb = G.points[G.duel.b] || 0;
        G.winner = pa > pb ? G.duel.a : G.duel.b;
        await finish(); return;
      }
      if (G.qCount >= G.qTotal) { const best = [...G.order].filter((id) => player(id)).sort((a, z) => ((G.points[z] || 0) - (G.points[a] || 0)) || (((player(z) || {}).score || 0) - ((player(a) || {}).score || 0)))[0];
        G.winner = best || null; await finish(); return; }
      G.qCount++;
      await askQuestion(G.theme, tok, { theme: true });
      return;
    }
    // Familia contra Michael Knowledge: gana el primero a coopTarget
    if (G.mode === "coop" && (G.fam >= G.coopTarget || G.mk >= G.coopTarget)) { G.winner = null; await finish(); return; }
    const pid = activePid();
    const p = player(pid);
    // Desconectado: pierde el turno
    if (!p || !p.online) {
      G.title = t("offlineSkip", { name: pname(pid) });
      await scene("board");
      await wait(FAST ? 300 : 2200);
      if (!G || G.token !== tok) return;
      G.turn = (G.turn + 1) % G.order.length;
      G.streak = 0;
      await beginTurn();
      return;
    }
    // Relámpago cada FLASH_EVERY turnos (antes del turno normal, que luego sigue)
    if (!opts.resume) {
      G.turnCount++;
      if (G.mode !== "coop" && G.turnCount > 1 && G.turnCount % FLASH_EVERY === 0 && G.order.length > 1) {
        G.flashResume = true;
        snd("flash");
        await moment("⚡", t("momentFlash"), "", "#f9a825", MOMENT_MS, "sorprendido");
        if (!G || G.token !== tok) return;
        await askQuestion(BR[rnd(BR.length)].id, tok, { flash: true });
        return;
      }
    }
    // Pregunta final: los rivales votan la rama
    if (G.mode !== "coop" && colorsOf(pid) >= G.target) {
      G.final = true;
      G.title = t("voteTitle", { name: pname(pid) });
      const voters = S.players.filter((x) => x.id !== pid && x.online).map((x) => x.id);
      if (!voters.length) { await askQuestion(BR[rnd(BR.length)].id, tok, { hard: true }); return; }
      host("preocupado", "hostFinal", { name: pname(pid) }, { who: pid });
      snd("final");
      snd("flash");
      await moment("🏁", t("momentFinal", { name: pname(pid) }), "", (player(pid) || {}).color, MOMENT_MS, "preocupado");
      if (!G || G.token !== tok) return;
      G.vote = { tok, voters };
      G.voteEnd = performance.now() + VOTE_SECS * 1000;
      await scene("choose", { choose: { voters, title: G.title, seconds: VOTE_SECS,
        options: BR.map((b) => ({ id: b.id, label: brName(b.id), emoji: b.emoji })) } });
      return;
    }
    G.final = false;
    let open = G.mode === "coop" ? BR.slice() : BR.filter((b) => prog(pid, b.id) < stepsN());
    if (open.length > 1) open = open.filter((b) => b.id !== G.lastBranch[pid]);   // no repetir la del turno anterior
    G.title = t("chooseNow", { name: pname(pid) });
    boardComment(pid);
    G.awaitChoose = tok;
    G.chooseOpen = open.map((b) => b.id);
    G.chooseEnd = performance.now() + CHOOSE_SECS * 1000;
    await scene("choose", { choose: { pid, title: G.title, seconds: CHOOSE_SECS,
      options: open.map((b) => ({ id: b.id, label: brName(b.id), emoji: b.emoji })) } });
  }

  function chosenBranch(branchId, tok) {
    const pid = activePid();
    G.awaitChoose = 0;
    G.curBranch = branchId;   // la última rama de este turno; al pasar el turno queda vetada para su siguiente turno
    G.picks[branchId] = (G.picks[branchId] || 0) + 1;
    snd(`br${Math.max(0, BR.findIndex((b) => b.id === branchId))}`);
    askQuestion(branchId, tok, { hard: G.mode !== "coop" && prog(pid, branchId) === stepsN() - 1 });
  }

  function resolveVote() {
    const v = G.vote;
    if (!v) return;
    G.vote = null;
    const counts = {};
    for (const b of Object.values((S.choose && S.choose.votes) || {})) counts[b] = (counts[b] || 0) + 1;
    const max = Math.max(0, ...Object.values(counts));
    const top = Object.keys(counts).filter((b) => counts[b] === max);
    const branch = top.length ? top[rnd(top.length)] : BR[rnd(BR.length)].id;
    toast(t("voteResult", { branch: brName(branch) }));
    askQuestion(branch, v.tok, { hard: true });
  }

  async function askQuestion(branchId, tok, opts = {}) {
    // Con una respuesta rapidísima, la pregunta anterior aún puede estar terminando: se espera, no se pierde el turno
    for (let i = 0; G && G.token === tok && G.busy && i < 100; i++) await new Promise((r) => setTimeout(r, 50));
    if (!G || G.token !== tok || G.busy) return;
    G.busy = true;
    try {
      const flash = !!opts.flash;
      const theme = !!opts.theme;
      const pid = flash || theme ? null : activePid();
      const bands = G.allAdult ? ["adult"] : [...new Set(S.players.map((p) => p.band || "adult"))];
      const mainBand = G.allAdult ? "adult" : pid ? ((player(pid) || {}).band || "adult") : (bands.includes("adult") ? "adult" : bands[0]);
      if (!bands.includes(mainBand)) bands.push(mainBand);
      const hard = !!opts.hard && !flash;
      let set = null;
      const tried = [];
      G.recentTpl ||= {};
      const imageProbe = async (title) => {
        if (!title) return null;
        try { const r = await api(`artimg?title=${encodeURIComponent(title)}&lang=${encodeURIComponent(DATA_LANG)}`); return r.ok ? r.id : null; } catch (_) { return null; }
      };
      const tryBranch = async (b) => { try { return await window.WPQ.questionSet(b, DATA_LANG, bands, { asked: G.asked, hard, recentTpl: G.recentTpl, imageProbe }); } catch (_) { return null; } };
      set = await tryBranch(branchId);
      if (!set) {   // sin preguntas nuevas: se permiten las de partidas anteriores (no las vetadas)
        G.asked = new Set([...G.banned, ...G.gameKeys]);
        set = await tryBranch(branchId);
      }
      for (let i = 0; i < 3 && !set; i++) {
        tried.push(branchId);
        const rest = BR.filter((x) => !tried.includes(x.id));
        branchId = rest[rnd(rest.length)].id;
        set = await tryBranch(branchId);
      }
      if (!set) { toast(t("noQuestion")); G.nextQn = 0; return; }
      const q = set[mainBand];
      if (!G || G.token !== tok) return;
      G.branch = branchId;
      mus("setStyle", branchId);   // música de la categoría; más tensa en la pregunta de color y en la final
      mus("setIntensity", hard || G.final ? 2 : 1);
      const b = brById(branchId);
      G.title = G.mode === "streak" ? `${b.emoji} ${brName(branchId)} · ${hearts()}`
              : theme ? t("themeQ", { emoji: b.emoji, branch: brName(branchId), n: G.qCount, total: G.qTotal })
              : flash ? t("flashQ", { branch: brName(branchId) })
              : G.final ? t("finalQ", { name: pname(pid) })
              : hard ? t("colorQ", { branch: brName(branchId), name: pname(pid) })
              : t("branchQ", { emoji: b.emoji, branch: brName(branchId), name: pname(pid) });
      await api("board", { board: boardObj() });
      // Cartel antes de las preguntas especiales (no en la ronda temática ni contra Michael)
      if (flash || G.final || hard) {
        await roundCard(flash ? "flash" : G.final ? "final" : "color", branchId,
          flash ? `${brName(branchId)} · ${t("cardAll")}` : `${brName(branchId)} · ${pname(pid)}`);
        if (!G || G.token !== tok) return;
      }
      const variants = {};
      for (const [band, v] of Object.entries(set)) variants[band] = { kind: v.kind || "choice", text: v.text, options: v.options, correct: v.correct, image: v.image || null, wiki: v.meta.wiki || "",
        claim: v.claim, ends: v.ends, num: v.num, map: v.map };
      G.curKeys = Object.fromEntries(Object.entries(set).map(([band, v]) => [band, { key: v.meta.key, text: v.text }]));
      const keys = Object.values(set).map((v) => v.meta.key).filter(Boolean);
      G.gameKeys.push(...keys);
      api("recent", { keys }).catch(() => {});
      G.fact = null;
      if (q.meta.wiki) {
        const fkey = q.meta.key;
        api(`article?title=${encodeURIComponent(q.meta.wiki)}&lang=${encodeURIComponent(DATA_LANG)}`)
          .then((a) => {
            if (!G || !a || !a.ok) return;
            G.fact = { key: fkey, title: a.title, text: a.text, wiki: q.meta.wiki };
            if (S && S.phase === "reveal") { renderGame(); api("board", { board: boardObj() }).catch(() => {}); }
          })
          .catch(() => {});
      }
      const seconds = hard ? Math.max(8, Math.round(G.seconds * 0.75)) : G.seconds;
      if (q.meta.wiki && !G.learned.some((x) => x.title === q.meta.wiki)) G.learned.push({ title: q.meta.wiki, branch: branchId });
      if (flash) host("sorprendido", "hostFlash");
      else if (G.final) host("preocupado", "hostFinalQ", { name: pname(pid) }, { who: pid });
      else if (hard) host("esceptico", "hostColorQ", { name: pname(pid) }, { who: pid });
      else if (pid && favCat(player(pid)) === branchId && Math.random() < 0.6) host("complicidad", "hostFavCat", { name: pname(pid), cat: brName(branchId) }, { who: pid });
      else host("reflexivo", "hostQuestion");
      const mixed = !G.allAdult && S.players.some((p) => p.band === "kids") && S.players.some((p) => p.band !== "kids");
      const kidsX = prefs.kidsTime && mixed ? Math.max(4, Math.round(seconds * 0.25)) : 0;
      apply(await api("question", { variants, seconds, extra: kidsX ? { kids: kidsX } : {},
        meta: Object.assign({}, q.meta, { turn: pid, mainBand, final: G.final, flash, hard, theme, coop: G.mode === "coop", emoji: b.emoji,
          label: brName(branchId), title: G.title, color: b.color }) }));
    } finally {
      if (G) G.busy = false;
    }
  }

  /** Reacciona a lo que pasa en la sala (elección hecha, votos, corrección). */
  function drive() {
    if (S.phase === "choose" && S.chosen && G.awaitChoose && G.awaitChoose === G.token) chosenBranch(S.chosen, G.awaitChoose);
    if (S.phase === "choose" && G.vote && S.choose && S.choose.vote) {
      const voted = Object.keys(S.choose.votes || {});
      if (voted.length > (G.vote.seen || 0)) { G.vote.seen = voted.length; snd("vote"); }
      const online = G.vote.voters.filter((id) => (player(id) || {}).online);
      if (online.every((id) => voted.includes(id))) resolveVote();
    }
    if (S.phase === "reveal" && S.q && S.q.n !== G.appliedQn && G.suspenseQn !== S.q.n && S.q.meta && (S.q.meta.turn || S.q.meta.flash || S.q.meta.theme)) {
      const n = S.q.n, tok = G.token;
      G.suspenseQn = n;
      G.suspenseUntil = performance.now() + suspenseMs();
      snd("drum");
      G.suspenseAt = performance.now();
      const v0 = (S.q.variants || {})[S.q.meta.mainBand] || Object.values(S.q.variants || {})[0] || {};
      if (["choice", "tf"].includes(v0.kind || "choice") && !REDUCED)
        outDelays(v0).forEach((d) => setTimeout(() => { if (G && G.suspenseQn === n) snd("pop"); }, d));
      setTimeout(() => {
        if (!G || G.token !== tok || !S || !S.q || S.q.n !== n || G.appliedQn === n) return;
        G.suspenseUntil = 0;
        G.appliedQn = n;
        G.revealAt = performance.now();
        applyRules();
        renderGame();
      }, suspenseMs());
    }
  }

  function applyRules() {
    const meta = S.q.meta;
    const pid = meta.turn, b = meta.branch;
    const res = S.results || [];
    for (const r of res) {
      const st = stat(r.id);
      if (r.choice !== null && r.choice !== undefined) {
        st.answered++;
        const c = ((G.catStats ||= {})[r.id] ||= {})[b] ||= { r: 0, a: 0 };   // para el Salón de la fama
        c.a++; if (r.right) c.r++;
      }
      if (r.right) { st.right++; st.ms += r.ms || 0; if (r.ms > 0) st.fast = Math.min(st.fast || 1e9, r.ms); }
    }
    const msgs = [];
    let colorWon = null;
    let sum = null;  // resumen para el titular de la tele (sumHtml)
    let ev = null;   // [cara, clave, variables, jugador, «plain» si se puede cambiar por un comentario de contexto]
    const nRight = res.filter((r) => r.right).length;
    if (meta.theme || meta.coop) {
      for (const r of res) { const st = stat(r.id); st.run = r.right ? (st.run || 0) + 1 : 0; st.best = Math.max(st.best || 0, st.run); }
      if (G.solo) soloRules(res, meta);
      else if (meta.theme) {
        for (const r of res) if (r.right) G.points[r.id] = (G.points[r.id] || 0) + 1;
        G.msgs = [t("themeRight", { n: nRight, total: res.length })];
        G.sum = null;
        const c = revealComment(res, meta) || (nRight ? ["divertido", "hostRight", { name: pname((res.find((r) => r.right) || {}).id) }, null] : ["esceptico", "hostNobody", {}, null]);
        host(c[0], c[1], c[2], { who: c[3] });
        snd(nRight ? "right" : "wrong");
      } else {
        const fam = res.length > 0 && nRight * 2 >= res.length;   // al menos la mitad acierta: punto para la familia
        if (fam) G.fam++; else G.mk++;
        G.keep = false;
        G.msgs = [t(fam ? "coopFam" : "coopMk", { n: nRight, total: res.length }), t("coopScore", { f: G.fam, m: G.mk })];
        G.sum = null;
        host(fam ? "preocupado" : "divertido", fam ? "hostCoopFam" : "hostCoopMk");
        snd(fam ? "right" : "wrong");
      }
      api("board", { board: boardObj() }).then(apply).catch(() => {});
      startAuto();
      return;
    }
    G.changed = null;
    for (const r of res) { const st = stat(r.id); st.run = r.right ? (st.run || 0) + 1 : 0; st.best = Math.max(st.best || 0, st.run); }
    const step = (who, cap) => {
      const cur = prog(who, b);
      if (cur >= cap) return null;
      (G.progress[who] ||= {})[b] = cur + 1;
      G.changed = { pid: who, branch: b, shown: false };
      return cur + 1;
    };
    const fastestRight = (filter) => res.filter((r) => r.right && filter(r)).sort((a, z) => ((a.err || 0) - (z.err || 0)) || (a.ms - z.ms))[0];
    if (meta.flash) {
      const w = fastestRight((r) => prog(r.id, b) < stepsN() - 1);
      if (w) { step(w.id, stepsN() - 1); stat(w.id).flashes = (stat(w.id).flashes || 0) + 1; msgs.push(t("flashWin", { name: pname(w.id), branch: brName(b) })); snd("steal"); ev = ["divertido", "hostFlashWin", { name: pname(w.id) }, w.id]; }
      else { msgs.push(t("flashNobody")); snd("wrong"); ev = ["esceptico", "hostNobody", {}, null]; }
      sum = { flash: true, who: w ? w.id : null, branch: b };
      G.keep = true;            // el turno normal que tocaba sigue después
    } else {
      const mine = res.find((r) => r.id === pid);
      const right = !!(mine && mine.right);
      if (meta.final) {
        if (right) { G.winner = pid; msgs.push(t("winner", { name: pname(pid) })); G.msgs = msgs; finish(); return; }
        msgs.push(t("finalWrong", { name: pname(pid) }));
        if (window.WPSound) window.WPSound.crowd("aww");
        G.keep = false;
        sum = { who: pid, ok: false, branch: b, pass: true };
        snd("wrong");
        ev = ["preocupado", "hostFinalWrong", { name: pname(pid) }, pid];
      } else if (right) {
        const s = step(pid, stepsN());
        const bn = brName(b);
        if (s === null) {
          msgs.push(t("already", { name: pname(pid), branch: bn }));
          G.streak++;
          G.keep = G.streak < MAX_STREAK;
          if (!G.keep) msgs.push(t("streakEnd"));
          sum = { who: pid, ok: true, branch: b, pass: !G.keep };
          snd("right");
          ev = ["divertido", "hostRight", { name: pname(pid) }, pid, "plain"];
        } else if (s >= stepsN()) {
          msgs.push(t("fruit", { name: pname(pid), branch: bn }));
          colorWon = { pid, b };
          G.keep = false;
          sum = { who: pid, ok: true, branch: b, pass: true };
          snd("color");
          ev = ["entusiasta", "hostColor", { name: pname(pid), branch: bn }, pid];
        } else {
          msgs.push(t("flower", { name: pname(pid), branch: bn, k: s }));
          G.streak++;
          G.keep = G.streak < MAX_STREAK;
          msgs.push(G.keep ? t("keep", { name: pname(pid) }) : t("streakEnd"));
          sum = { who: pid, ok: true, branch: b, pass: !G.keep };
          snd("right");
          ev = ["divertido", "hostRight", { name: pname(pid) }, pid, "plain"];
        }
      } else if (meta.hard) {
        msgs.push(t("colorFail", { name: pname(pid) }));
        G.keep = false;
        sum = { who: pid, ok: false, branch: b, pass: true };
        snd("wrong");
        ev = ["preocupado", "hostColorFail", { name: pname(pid) }, pid];
      } else {
        msgs.push(t("wrong", { name: pname(pid) }));
        const th = fastestRight((r) => r.id !== pid && prog(r.id, b) < stepsN() - 1);
        if (th) { step(th.id, stepsN() - 1); stat(th.id).steals++; if (th.ms > 0) stat(th.id).fastSteal = Math.min(stat(th.id).fastSteal || 1e9, th.ms); msgs.push(t("steal", { name: pname(th.id), branch: brName(b) })); snd("steal"); ev = ["divertido", "hostSteal", { name: pname(th.id) }, th.id]; }
        else { if (!res.some((r) => r.id !== pid && r.right)) msgs.push(t("nobody")); snd("wrong"); ev = ["preocupado", "hostWrong", { name: pname(pid) }, pid, "plain"]; }
        msgs.push(t("pass"));
        G.keep = false;
        sum = { who: pid, ok: false, branch: b, thief: th ? th.id : null, nobody: !res.some((r) => r.right), pass: true };
      }
    }
    G.msgs = msgs;
    G.sum = sum;
    if (ev) {
      const c = ev[4] === "plain" || meta.flash ? revealComment(res, meta) : null;
      const [ex, k, vars, who] = c || ev;
      host(ex, k, vars, { who });
    }
    api("board", { board: boardObj() }).then(apply).catch(() => {});
    if (colorWon) {
      const br = brById(colorWon.b);
      if (window.WPFx) window.WPFx.confetti([br.color, "#ffffff", br.color, "#ffd54f"]);
      moment(ico(colorWon.b), t("momentColor"), `${pname(colorWon.pid)} · ${brName(colorWon.b)}`, br.color, MOMENT_MS, "entusiasta").then(() => startAuto());
    } else startAuto();
  }

  /** Comentario con contexto al corregir (si toca): todos, nadie, rachas, muy rápidos. */
  function revealComment(res, meta) {
    if (res.length >= 3 && res.every((r) => r.right)) return ["entusiasta", "hostAllRight", {}, null];
    if (res.length >= 2 && !res.some((r) => r.right)) return ["esceptico", "hostNobody", {}, null];
    const run = res.map((r) => [r.id, stat(r.id).run || 0]).filter(([, n]) => n >= 3 && n % 2 === 1).sort((a, z) => z[1] - a[1])[0];
    if (run && Math.random() < 0.7) return ["divertido", "hostRun", { name: pname(run[0]), n: run[1] }, run[0]];
    const secs = (S.q && S.q.seconds) || G.seconds;
    if (res.length >= 2 && res.every((r) => r.choice !== null && r.choice !== undefined && r.ms < secs * 350) && Math.random() < 0.5) return ["sorprendido", "hostFast", {}, null];
    return null;
  }

  /** Al elegir rama: a un color de la final, partida reñida, ánimo al que va último, o lo normal. */
  function boardComment(pid) {
    const mine = colorsOf(pid);
    const all = G.order.filter((id) => player(id)).map(colorsOf);
    const max = Math.max(0, ...all);
    const lead = all.filter((n) => n === max).length;
    if (mine === G.target - 1 && Math.random() < 0.8) return host("convencido", "hostNearFinal", { name: pname(pid) }, { who: pid });
    if (max >= 1 && mine === max && lead >= 2 && Math.random() < 0.6) return host("sorprendido", "hostClose", { name: pname(pid) }, { who: pid });
    if (G.order.length > 1 && max - mine >= 2 && Math.random() < 0.7) return host("entusiasta", "hostCheer", { name: pname(pid) }, { who: pid });
    host("convencido", "hostChoose", { name: pname(pid) }, { who: pid });
  }

  // ── Tiempos (con pausa) ──────────────────────────────────────────────────
  function startAuto() {
    if (!G) return;
    G.autoEnd = performance.now() + AUTO_NEXT * 1000;
    $("wpGo").textContent = t("autoIn", { n: AUTO_NEXT });
  }
  function clearTimers() { if (G) { G.autoEnd = 0; G.chooseEnd = 0; G.voteEnd = 0; } }

  function tick() {
    if (!G || !S) return;
    const now = performance.now();
    if (G.paused) return;
    if (G.autoEnd) {
      const left = Math.ceil((G.autoEnd - now) / 1000);
      if (left <= 0) { G.autoEnd = 0; nextTurn(); }
      else $("wpGo").textContent = t("autoIn", { n: left });
    }
    if (G.chooseEnd && now >= G.chooseEnd && G.awaitChoose === G.token && S.phase === "choose") {
      G.chooseEnd = 0;
      toast(t("chooseLate"));
      const open = G.chooseOpen || BR.map((b) => b.id);
      chosenBranch(open[rnd(open.length)], G.token);
    }
    if (G.voteEnd && now >= G.voteEnd && G.vote) { G.voteEnd = 0; resolveVote(); }
    // Cuenta atrás de la pregunta: número grande y «tic» los últimos 5 segundos
    if (S.phase === "question" && qEnd && !S.paused) {
      const xm = Math.max(0, ...Object.values((S.q && S.q.extra) || {}));
      const all = Math.max(0, Math.ceil((qEnd - now) / 1000));
      const secs = Math.max(0, all - xm);   // el tiempo de todos; luego, el extra de los niños
      const el = $("wpCount2");
      el.textContent = secs > 0 || !xm ? String(secs) : `🧒 ${all}`;
      el.classList.toggle("is-low", secs <= 5 && (secs > 0 || !xm));
      el.classList.toggle("is-mid", secs > 5 && secs <= 10);
      $("wpQBox").classList.toggle("is-low", secs <= 5);
      $("wpQBox").classList.toggle("is-mid", secs > 5 && secs <= 10);
      if (secs !== lastTickSec) {
        lastTickSec = secs;
        if (secs > 0 && secs <= 5) snd("tick", secs);   // acelera en los últimos segundos
        if (secs === 3) hostFace("preocupado");
        if (secs <= 5) mus("setIntensity", 2);
        if (secs === 5 && S.q && G.hurryFor !== S.q.n && (S.answered || []).length < S.players.filter((p) => p.online).length) {
          G.hurryFor = S.q.n;
          host("preocupado", "hostHurry");
        }
      }
    }
  }
  setInterval(tick, 200);

  async function togglePause() {
    if (!G || !S || S.phase === "end") return;
    const now = performance.now();
    if (!G.paused) {
      G.paused = true;
      G.pausedAt = now;
      snd("pause");
      host("complicidad", "hostPause");
    } else {
      const d = now - (G.pausedAt || now);
      G.paused = false;
      if (G.autoEnd) G.autoEnd += d;
      if (G.chooseEnd) G.chooseEnd += d;
      if (G.voteEnd) G.voteEnd += d;
    }
    try { apply(await api("pause", { on: G.paused })); } catch (_) { apply(S); }
  }

  async function nextTurn() {
    if (!G || G.winner || G.paused) return;
    // Una sola vez por pregunta: con doble clic o Enter repetido se saltaban preguntas o se cerraba la partida dos veces
    const qn = S && S.q ? S.q.n : 0;
    if (qn && G.nextQn === qn) return;
    G.nextQn = qn;
    try { await advance(); } catch (e) { if (G) G.nextQn = 0; throw e; }
  }
  async function advance() {
    G.autoEnd = 0;
    if (G.flashResume) { G.flashResume = false; await beginTurn({ resume: true }); return; }
    const keep = G.keep;
    G.keep = false;
    if (keep) { await beginTurn({ resume: true }); return; }   // sigue el mismo jugador: no cuenta como turno nuevo
    if (G.curBranch) G.lastBranch[activePid()] = G.curBranch;
    G.curBranch = null;
    G.turn = (G.turn + 1) % Math.max(1, G.order.length);
    G.streak = 0;
    await beginTurn();
  }

  async function finish() {
    clearTimers();
    G.token++;
    if (G.solo) { await soloFinish(); return; }
    const coopWon = G.mode === "coop" && G.fam >= G.coopTarget;
    G.coopWon = coopWon;
    G.title = G.mode === "coop" ? t(coopWon ? "coopWinTitle" : "coopLoseTitle") : t("winner", { name: pname(G.winner) });
    const stats = {};
    for (const id of G.order) stats[id] = { right: stat(id).right, fruits: colorsOf(id) };
    G.endNote = S.teams ? t("teamsNote") : (S.players.some((p) => p.uid) ? t("pointsSaved") : "");
    try { await api("finish", { winner: G.winner, stats }); } catch (_) { G.endNote = ""; }
    await fameAddGame(coopWon);
    snd("win");
    if (G.mode === "coop") {
      host(coopWon ? "sorprendido" : "divertido", coopWon ? "hostCoopEndFam" : "hostCoopEndMk");
      if (coopWon && window.WPFx) window.WPFx.confetti(S.players.map((p) => p.color).concat(["#ffd54f"]));
      await moment(coopWon ? "🏆" : "🎓", G.title, t("coopScore", { f: G.fam, m: G.mk }), coopWon ? "#2e7d32" : "#8d6e63", FAST ? 700 : 3200, coopWon ? "sorprendido" : "divertido");
    } else {
      host("conclusivo", "hostWin", { name: pname(G.winner) }, { who: G.winner });
      if (window.WPFx) window.WPFx.confetti(S.players.map((p) => p.color).concat(["#ffd54f", "#ffffff"]));
      await moment("🏆", t("winner", { name: pname(G.winner) }), "", (player(G.winner) || {}).color, FAST ? 700 : 3200, "conclusivo");
    }
    if (window.WPSound) window.WPSound.setMusic(false);
    host("conclusivo", G.learned.length ? "hostLearned" : "hostBye", { n: G.learned.length });
    await scene("end");   // podio, premios y lo aprendido, todo en la misma pantalla
  }

  /** Premios de la partida: más rápido, más certero, rey del robo y rama favorita. */
  function awards() {
    const ids = G.order.filter((id) => player(id));
    const best = (score, ok) => ids.filter(ok).sort((a, z) => score(z) - score(a))[0];
    const out = [];
    const fast = best((id) => -stat(id).ms / stat(id).right, (id) => stat(id).right > 0);
    if (fast) out.push({ title: t("awFastest"), id: fast, name: pname(fast), val: t("secs", { s: (stat(fast).ms / stat(fast).right / 1000).toLocaleString(DATA_LANG, { maximumFractionDigits: 1 }) }) });
    const acc = best((id) => stat(id).right / stat(id).answered, (id) => stat(id).answered >= 3);
    if (acc) out.push({ title: t("awAccurate"), id: acc, name: pname(acc), val: t("pct", { n: Math.round((100 * stat(acc).right) / stat(acc).answered) }) });
    const thief = best((id) => stat(id).steals, (id) => stat(id).steals > 0);
    if (thief) out.push({ title: t("awThief"), id: thief, name: pname(thief), val: t("steals", { n: stat(thief).steals }) });
    const fav = Object.entries(G.picks).sort((a, z) => z[1] - a[1])[0];
    if (fav) out.push({ title: t("awBranch"), branch: fav[0], name: `${brById(fav[0]).emoji} ${brName(fav[0])}`, color: brById(fav[0]).color, val: t("picks", { n: fav[1] }) });
    for (const a of out) if (a.id && !a.color) a.color = (player(a.id) || {}).color;
    return out;
  }

  async function toLobby() {
    if (S && S.solo) { await soloClose(); openSolo(); return; }
    clearTimers();
    G = null;
    dropSave();
    if (window.WPSound) window.WPSound.setMusic(false);
    try { apply(await api("lobby", {})); } catch (_) {}
  }

  // ── Dibujo de la partida ─────────────────────────────────────────────────
  function renderGame() {
    show("scGame");
    if (!G) {   // la tele se recargó a mitad: sin reglas no se puede seguir
      $("wpBanner").textContent = "";
      setVisible({ tree: true, q: false, end: false });
      showButtons({ toLobby: true });
      renderGrid();
      return;
    }
    const ph = S.phase;
    hostPlace(ph === "board" || ph === "choose" || ph === "end" ? "side" : "corner");
    // Fondo del color de la rama mientras se pregunta
    const br = G.branch && (ph === "question" || ph === "reveal") ? brById(G.branch) : null;
    document.body.classList.toggle("wp-branch", !!br);
    if (br) document.body.style.setProperty("--branch", br.color);
    // Fondo animado: formas de la categoría en la pregunta; puntos neutros en el tablero
    if (window.WPFx) {
      const on = br ? [G.branch, br.color] : (ph === "board" || ph === "choose") ? ["board", "#8a8a8a"] : [null];
      window.WPFx.bg(on[0], on[1]);
      document.body.classList.toggle("wp-fxbg", !!on[0]);
    }
    if (ph === "board" || ph === "choose") {
      setVisible({ tree: true, q: false, end: false });
      $("wpBanner").textContent = G.title || t("turnOf", { name: pname(activePid()) });
      renderGrid();
      showButtons({});
      if (ph === "choose" && S.choose) runBar($("wpChooseBar"), S.choose.remain_ms, S.choose.seconds * 1000, true);
      else $("wpChooseTimer").hidden = true;
    } else if (ph === "question" || ph === "reveal") {
      setVisible({ tree: false, q: true, end: false });
      renderQuestion();
    } else if (ph === "end") {
      setVisible({ tree: false, q: false, end: true });
      renderEnd();
    }
    fitSoon();
  }

  // ── Que la partida llene la pantalla sin desplazarse ──
  // Se mide lo que ocupa el contenido: si no cabe, se encoge entero (zoom de Chromium) hasta
  // un mínimo; si sobra sitio (pocos jugadores, tele grande), crece hasta FIT_MAX para que se
  // lea bien desde el sofá. Al crecer, el ancho se divide por el zoom para que no se salga.
  const FIT_MIN = 0.55, FIT_MAX = 1.6, FIT_MINW = 1000;
  let fitRaf = 0;
  const fitSoon = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitGame); };
  function fitMeasure(stage) {
    let top = Infinity, bottom = -Infinity, right = 0;
    for (const k of stage.querySelectorAll(":scope > *, .wp-q > *, .wp-end > *, .wp-orchard-box > *")) {
      if (k.hidden) continue;
      const b = k.getBoundingClientRect();
      if (!b.height) continue;
      top = Math.min(top, b.top); bottom = Math.max(bottom, b.bottom); right = Math.max(right, b.right);
    }
    if (top === Infinity) { const b = stage.getBoundingClientRect(); top = b.top; bottom = b.bottom; right = b.right; }
    return { top, bottom, right };
  }
  function setZoom(game, z) {
    game.style.zoom = z === 1 ? "" : String(z);
    game.style.width = z > 1 ? `calc(100% / ${z})` : "";
    game.style.maxWidth = z > 1 ? `calc(1500px * ${Math.min(z, 1.25)} / ${z})` : "";   // en pantallas anchas, algo más ancho, sin pasarse
  }
  function fitGame() {
    const main = $("wpMain"), game = document.querySelector(".wp-game");
    if (!game) return;
    setZoom(game, 1);
    if ($("scGame").hidden) return;
    const stage = game.querySelector(".wp-stage");
    const mr = main.getBoundingClientRect();
    const unit = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;   // zoom de las teles grandes
    const sc = getComputedStyle($("scGame"));
    const pad = (parseFloat(sc.paddingBottom) || 14) * unit + 6;
    const padT = (parseFloat(sc.paddingTop) || 14) * unit;
    const m = fitMeasure(stage);
    const sh = (mr.bottom - pad - m.top) / Math.max(1, m.bottom - m.top);
    const sw = (mr.right - pad) / Math.max(1, m.right);
    const s = Math.min(1, sh, sw);
    if (s < 0.985) { setZoom(game, Math.max(FIT_MIN, Math.floor(s * 100) / 100)); return; }
    // Sobra sitio: crecer (el contenido está centrado en vertical, así que se mide con todo el alto)
    const avail = mr.height - pad - padT;
    // y sin estrechar el tablero: tras crecer le tienen que quedar al menos FIT_MINW px de ancho
    const wide = game.parentElement.getBoundingClientRect().width / (unit * FIT_MINW);
    let z = Math.min(FIT_MAX, wide, avail / Math.max(1, m.bottom - m.top));
    if (z < 1.04) return;
    for (let i = 0; i < 3; i++) {
      z = Math.floor(z * 100) / 100;
      setZoom(game, z);
      const n = fitMeasure(stage);
      const over = Math.max((n.bottom - n.top) / avail, (n.right - mr.left) / Math.max(1, mr.width - pad), n.top < mr.top + padT - 2 ? 1.02 : 0, n.bottom > mr.bottom - pad + 2 ? 1.02 : 0);
      if (over <= 1.001) return;
      z = z / over;
      if (z < 1.04) { setZoom(game, 1); return; }
    }
  }
  window.addEventListener("resize", fitSoon);
  $("wpQImg").addEventListener("load", fitSoon);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(fitSoon);
    for (const id of ["wpBanner", "wpQBox", "wpTreeBox", "wpEndBox"]) ro.observe($(id));
  }

  function setVisible(v) {
    // Paso suave entre tablero, pregunta y final (con un «whoosh» al ir a la pregunta)
    for (const [id, show] of [["wpTreeBox", v.tree], ["wpQBox", v.q], ["wpEndBox", v.end]]) {
      const el = $(id);
      if (show && el.hidden) { el.classList.remove("wp-in"); void el.offsetWidth; el.classList.add("wp-in"); if (id === "wpQBox") snd("whoosh"); }
    }
    $("wpTreeBox").hidden = !v.tree;
    $("wpQBox").hidden = !v.q;
    $("wpEndBox").hidden = !v.end;
    if (!v.tree) $("wpChooseTimer").hidden = true;
  }

  function showButtons(v) {
    $("wpGo").hidden = !v.go;
    if (!v.go) $("wpReport").hidden = true;
    $("wpSkip").hidden = !v.skip;
    $("wpAgain").hidden = !v.again;
    $("wpToLobby").hidden = !v.toLobby;
  }

  // ── Un jugador (2026-12-22) ──────────────────────────────────────────────
  // Responde en esta misma pantalla. La sala la abre el servidor sin puerto en la red.
  const hearts = () => "❤️".repeat(Math.max(0, G.lives)) + "🖤".repeat(Math.max(0, LIVES - G.lives));
  const SOLO_MODES = [["coop", "esceptico", "smMk"], ["theme", "reflexivo", null], ["streak", "entusiasta", "smStreak"]];
  const soloPrefs = () => (prefs.solo ||= {});
  let soloInfo = { me: null, best: { games: 0, wins: 0, streak: 0, theme: {} } };
  const soloBand = () => (soloInfo.me && soloInfo.me.band) || soloPrefs().band || "adult";
  const soloModeName = (m) => (m === "theme" ? t("gameOpts").theme : t(SOLO_MODES.find((x) => x[0] === m)[2]));
  const soloMode = () => (SOLO_MODES.some((x) => x[0] === soloPrefs().mode) ? soloPrefs().mode : "coop");
  function soloCat() {
    const c = soloPrefs().cat;
    return c && window.WPQ.category(c) && packOk(c) ? c : "geo";
  }

  async function openSolo() {
    show("scSolo");
    $("wpSoloErr").hidden = true;
    renderSolo();
    try { soloInfo = await api("solo"); } catch (_) {}
    renderSolo();
    $("wpSoloGo").focus();
  }

  function renderSolo() {
    const mode = soloMode(), best = soloInfo.best, cat = soloCat(), cats = currentCats();
    const bestOf = (m) => m === "coop" ? (best.wins ? t("smWins", { n: best.wins }) : "")
      : m === "streak" ? (best.streak ? t("smBest", { n: best.streak }) : "") : (best.theme[cat] ? `${brName(cat)} · ${t("smBest", { n: `${best.theme[cat]}/12` })}` : "");
    const desc = { coop: t("smMkD", { n: 5 }), theme: t("smThemeD", { n: 12 }), streak: t("smStreakD") };
    $("wpSoloModes").innerHTML = SOLO_MODES.map(([m, f]) => `<button type="button" class="af-panel wp-sm-card${m === mode ? " is-on" : ""}" data-mode="${m}" aria-pressed="${m === mode}">
      <img alt="" src="${face(f)}"><span><b>${esc(soloModeName(m))}</b><small>${esc(desc[m])}</small><em>${esc(bestOf(m) || t("recNone"))}</em></span></button>`).join("");
    const theme = mode === "theme";
    $("wpSoloCatsBox").hidden = theme;
    $("txSoloCats").textContent = `${t("cats")} · ${isDefaultCats(cats) ? t("catsDefault") : cats.length}`;
    $("wpSoloCats").innerHTML = `<span class="wp-cats-icons">${cats.map((id) => ico(id)).join("")}</span><span class="wp-cats-edit" aria-hidden="true">✎</span>`;
    $("wpSoloCats").setAttribute("aria-label", `${t("catsTitle")}: ${cats.map(brName).join(", ")}`);
    $("wpSoloThemes").hidden = !theme;
    if (theme) $("wpSoloThemes").innerHTML = [...DEFAULT_CATS, ...window.WPQ.packs().map((p) => p.id).filter(packOk)].map((id) => `<button type="button" class="wp-chip${id === cat ? " is-on" : ""}" data-cat="${esc(id)}" aria-pressed="${id === cat}" style="--c:${esc(brById(id).color)}">
      <span class="wp-chip-em">${ico(id)}</span><span>${esc(brName(id))}</span>${best.theme[id] ? `<i class="wp-chip-best">${best.theme[id]}/12</i>` : ""}</button>`).join("");
    $("wpSoloSecs").value = String(soloPrefs().seconds || 20);
    $("wpSoloAgeBox").hidden = !!(soloInfo.me && soloInfo.me.band);
    $("wpSoloAge").value = soloBand();
    const adult = soloBand() !== "adult" && (theme ? window.WPQ.isPack(cat) : hasSpecial(cats));
    $("wpSoloNote").hidden = !adult;
    $("wpSoloNote").textContent = t("catsAdult");
    $("wpSoloMe").innerHTML = soloInfo.me ? `${avatar({ ...soloInfo.me, uid: soloInfo.me.id })} ${esc(soloInfo.me.name)}` : "";
    $("wpSoloSum").textContent = soloModeName(mode) + (theme ? ` · ${brName(cat)}` : "");
  }

  async function startSolo() {
    const b = $("wpSoloGo");
    b.disabled = true;
    $("wpSoloErr").hidden = true;
    try {
      const st = await api("open", { lang: DATA_LANG, solo: true, band: soloBand(), name: t("you") });
      known.clear();
      for (const p of st.players) known.add(p.id);
      S = st; ver = st.ver;
      applyPrefs();
      pollLoop();
      await startGame({ solo: { mode: soloMode(), cat: soloCat(), seconds: Number($("wpSoloSecs").value) || 20 } });
    } catch (e) {
      if (S && S.solo) await soloClose();
      show("scSolo");
      $("wpSoloErr").textContent = String(e.message) === "room_open" ? t("roomOpen") : t("noQuestion");
      $("wpSoloErr").hidden = false;
    } finally { b.disabled = false; }
  }

  async function soloClose() {
    clearTimers();
    closing = true;
    try { await api("close", {}); } catch (_) {}
    closing = false;
    known.clear();
    $("wpMoment").hidden = true;
    $("wpHost").classList.remove("is-big");
    apply({ open: false });
  }

  /** Corrección: punto, vida o punto para Michael Knowledge. */
  function soloRules(res, meta) {
    const pid = G.order[0], ok = !!(res[0] && res[0].right);
    const c = revealComment(res, meta);
    G.sum = null;
    if (meta.coop) {
      if (ok) G.fam++; else G.mk++;
      G.keep = false;
      G.msgs = [t(ok ? "coopFam" : "coopMk"), t("coopScore", { f: G.fam, m: G.mk })];
      host(ok ? "preocupado" : "divertido", ok ? "hostCoopFam" : "hostCoopMk");
    } else {
      if (ok) G.points[pid] = (G.points[pid] || 0) + 1;
      else if (G.mode === "streak") G.lives--;
      G.msgs = [t(ok ? "soloRight" : "soloWrong") + (G.mode === "streak" ? ` ${hearts()}` : "")];
      if (c) host(c[0], c[1], c[2], { who: c[3] });
      else host(ok ? "divertido" : "complicidad", ok ? "hostRight" : "hostWrong", { name: pname(pid) }, { who: pid });
    }
    snd(ok ? "right" : "wrong");
  }

  async function soloFinish() {
    const pid = G.order[0], won = G.mode === "coop" && G.fam >= G.coopTarget;
    const score = G.mode === "coop" ? G.fam : G.points[pid] || 0;
    G.coopWon = won;
    G.title = G.mode === "coop" ? t(won ? "coopWinTitle" : "coopLoseTitle") : G.mode === "streak" ? t("streakEndT", { n: score }) : t("soloOf", { n: score, total: G.qTotal });
    G.endNote = "";
    try {
      await api("finish", { winner: won ? pid : null, stats: { [pid]: { right: stat(pid).right, fruits: 0 } } });
      if ((player(pid) || {}).uid) G.endNote = t("soloSaved");
    } catch (_) {}
    let rec = null;
    try { rec = await api("solo", { mode: G.mode, cat: G.mode === "theme" ? G.theme : "", score, won }); soloInfo.best = rec.best; } catch (_) {}
    if (!G) return;
    G.soloEnd = { score, record: !!(rec && rec.record), prev: rec ? rec.prev : 0 };
    const good = won || G.soloEnd.record;
    snd(good || G.mode !== "coop" ? "win" : "wrong");
    if (good && window.WPFx) window.WPFx.confetti([(player(pid) || {}).color || "#ffd54f", "#ffd54f", "#ffffff"]);
    if (G.mode === "coop") host(won ? "sorprendido" : "divertido", won ? "hostCoopEndFam" : "hostCoopEndMk");
    else host(G.soloEnd.record ? "sorprendido" : "conclusivo", G.soloEnd.record ? "hostRecord" : "hostLearned", { n: G.learned.length });
    if (window.WPSound) window.WPSound.setMusic(false);
    await scene("end");
  }

  function soloEndHtml() {
    const e = G.soloEnd || { score: 0 }, pid = G.order[0], st = stat(pid);
    const pct = st.answered ? Math.round((100 * st.right) / st.answered) : 0;
    const rec = e.record ? `<p class="wp-solo-rec">🏅 ${esc(t("newRecord"))}</p>` : G.mode !== "coop" && e.prev ? `<p class="wp-subtle">${esc(t("prevBest", { n: e.prev }))}</p>` : "";
    return `${G.mode === "coop" ? `<p class="wp-solo-score">${G.fam} – ${G.mk}</p>` : `<p class="wp-solo-score">${e.score}${G.mode === "theme" ? `<small>/${G.qTotal}</small>` : ""}</p>`}
      ${rec}<p class="wp-solo-stats">🎯 ${esc(t("pct", { n: pct }))}${st.best > 1 ? ` · 🔥 ${esc(t("colRun"))}: ${st.best}` : ""}${st.fast ? ` · ⚡ ${esc(t("secs", { s: (st.fast / 1000).toLocaleString(DATA_LANG, { maximumFractionDigits: 1 }) }))}` : ""}</p>`;
  }

  /** Elegir categoría en pantalla (contra Michael Knowledge). */
  function renderSoloPick() {
    const on = !!(G.solo && S.phase === "choose" && G.awaitChoose === G.token);
    const box = $("wpSoloPick");
    box.hidden = !on;
    if (!on) { box.dataset.k = ""; return; }
    const k = `${S.code}:${G.token}`;
    if (box.dataset.k === k) return;
    box.dataset.k = k;
    box.innerHTML = G.chooseOpen.map((id, i) => `<button type="button" data-pick="${esc(id)}" style="--c:${esc(brById(id).color)}">${ico(id)}<span>${esc(brName(id))}</span><kbd>${i + 1}</kbd></button>`).join("");
  }
  function soloPick(id) {
    if (!G || G.paused || !G.awaitChoose || G.awaitChoose !== G.token || !(G.chooseOpen || []).includes(id)) return;
    G.chooseEnd = 0;
    chosenBranch(id, G.token);
    $("wpSoloPick").hidden = true;
  }

  /** Ordenar, número y mapa: controles en pantalla. Se pintan una vez por pregunta. */
  let soloDraft = null, soloTap = null, soloSent = "";
  async function renderSoloBox(q, v, kind, live) {
    const box = $("wpSoloBox");
    const on = !!(S.solo && live && ["order", "number", "map"].includes(kind));
    box.hidden = !on;
    if (!on) { box.dataset.k = ""; return; }
    const key = `${S.code}:${q.n}`;
    if (box.dataset.k === key) return;
    box.dataset.k = key;
    soloDraft = null; soloTap = null;
    const send = `<button type="button" class="ui-btn ui-btn--primary ui-btn--big wp-solo-send" disabled>${esc(t("answer"))}</button>`;
    const ready = (y) => { const b = box.querySelector(".wp-solo-send"); if (b) b.disabled = !y; };
    if (kind === "order") {
      const ends = v.ends || [], n = v.options.length;
      soloDraft = [];
      box.innerHTML = `<p class="wp-subtle">${esc(t("orderKeys", { a: ends[0] || "1", b: ends[1] || String(n) }))}</p><div class="wp-solo-ord">${v.options.map((o, i) => `<button type="button" class="wp-opt" data-ord="${i}"><span class="wp-letter"></span><span>${esc(o)}</span></button>`).join("")}</div>${send}`;
      soloTap = (i) => {
        if (i >= n) return;
        const k = soloDraft.indexOf(i);
        if (k >= 0) soloDraft.splice(k); else soloDraft.push(i);
        if (soloDraft.length === n - 1) soloDraft.push(v.options.findIndex((_, x) => !soloDraft.includes(x)));   // el último va solo
        for (const b of box.querySelectorAll("[data-ord]")) { const p = soloDraft.indexOf(Number(b.dataset.ord)); b.classList.toggle("is-mine", p >= 0); b.querySelector(".wp-letter").textContent = p >= 0 ? p + 1 : ""; }
        ready(soloDraft.length === n);
      };
    } else if (kind === "number") {
      const nm = v.num, f = (x) => fmtNum(x, nm.unit, nm.plain);
      const snap = (x) => Math.min(nm.max, Math.max(nm.min, Math.round((x - nm.min) / nm.step) * nm.step + nm.min));
      box.innerHTML = `<output class="wp-solo-val"></output><input type="range" min="${nm.min}" max="${nm.max}" step="${nm.step}" aria-label="${esc(v.text)}">
        <div class="wp-solo-ends"><span>${esc(f(nm.min))}</span><span class="wp-solo-steps">${[-10, -1, 1, 10].map((d) => `<button type="button" class="ui-btn ui-btn--secondary" data-step="${d}">${d < 0 ? "−" : "+"}${Math.abs(d) > 1 ? (d < 0 ? "−" : "+") : ""}</button>`).join("")}</span><span>${esc(f(nm.max))}</span></div>${send}`;
      const r = box.querySelector("input");
      const set = (x) => { soloDraft = snap(x); r.value = soloDraft; box.querySelector("output").textContent = f(soloDraft); };
      set((nm.min + nm.max) / 2);
      r.addEventListener("input", () => set(Number(r.value)));
      for (const b of box.querySelectorAll("[data-step]")) b.addEventListener("click", () => set(soloDraft + Number(b.dataset.step) * nm.step));
      ready(true);
      r.focus();
    } else {
      const svgText = await world();
      if (box.dataset.k !== key) return;
      box.innerHTML = `<p class="wp-subtle">${esc(t("mapTap"))}</p><div class="wp-map is-live">${svgText}</div>${send}`;
      const svg = box.querySelector("svg");
      if (svg) {
        const [w, s, e, n] = v.map.view, vw = e - w, vh = n - s;
        svg.setAttribute("viewBox", `${w} ${-n} ${vw} ${vh}`);
        const pin = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        pin.setAttribute("r", String(Math.max(0.5, vw / 80)));
        pin.setAttribute("class", "wp-map-pin"); pin.setAttribute("fill", (player(G.order[0]) || {}).color || "#c0504d");
        pin.style.display = "none";
        svg.appendChild(pin);
        // (con el rectángulo real y no con getScreenCTM: la partida lleva zoom de CSS)
        svg.addEventListener("click", (ev) => {
          const b = svg.getBoundingClientRect(), k = Math.min(b.width / vw, b.height / vh);
          if (!k) return;
          const x = w + vw / 2 + (ev.clientX - b.left - b.width / 2) / k, y = -n + vh / 2 + (ev.clientY - b.top - b.height / 2) / k;
          soloDraft = [Math.max(-90, Math.min(90, -y)), Math.max(-180, Math.min(180, x))];
          pin.setAttribute("cx", x); pin.setAttribute("cy", y); pin.style.display = "";
          ready(true);
        });
      }
      fitSoon();
    }
  }

  async function soloAnswer(choice) {
    if (!S || !S.solo || S.phase !== "question" || !S.q || (G && G.paused)) return;
    const key = `${S.code}:${S.q.n}`;
    if (soloSent === key) return;
    soloSent = key;
    snd("choose");
    try { apply(await api("answer", { choice })); }
    catch (_) { soloSent = ""; }   // fuera de tiempo: la corrección llega sola
  }
  const soloSend = () => { const b = $("wpSoloBox").querySelector(".wp-solo-send"); if (b && !b.disabled) soloAnswer(soloDraft); };
  /** Teclas de un jugador: 1–8 / A–D responden o eligen; Enter envía. Devuelve true si la usa. */
  function soloKey(k, e) {
    if (!G || G.paused) return false;
    const i = /^[1-8]$/.test(k) ? Number(k) - 1 : "abcd".includes(k) && k.length === 1 ? "abcd".indexOf(k) : -1;
    if (S.phase === "choose") { if (i >= 0 && G.chooseOpen && G.chooseOpen[i]) { soloPick(G.chooseOpen[i]); return true; } return false; }
    if (S.phase !== "question") return false;
    const box = !$("wpSoloBox").hidden;
    if (k === "enter" || k === " ") {
      const o = e.target.closest("[data-ans]");
      if (o) { soloAnswer(Number(o.dataset.ans)); return true; }
      if (box && !e.target.closest("button")) { soloSend(); return true; }
      return false;
    }
    if (i < 0) return false;
    if (box) { if (soloTap) soloTap(i); return true; }
    if ($("wpOptions").querySelector(`[data-ans="${i}"]`)) soloAnswer(i);
    return true;
  }

  $("wpHomeSolo").addEventListener("click", openSolo);
  $("wpSoloBack").addEventListener("click", () => { show("scHome"); });
  $("wpSoloGo").addEventListener("click", startSolo);
  $("wpSoloCats").addEventListener("click", () => openCats());
  $("wpSoloModes").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) { soloPrefs().mode = b.dataset.mode; applyPrefs(); renderSolo(); $("wpSoloModes").querySelector(`[data-mode="${b.dataset.mode}"]`).focus(); } });
  $("wpSoloThemes").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { soloPrefs().cat = b.dataset.cat; applyPrefs(); renderSolo(); $("wpSoloThemes").querySelector(`[data-cat="${b.dataset.cat}"]`).focus(); } });
  $("wpSoloSecs").addEventListener("change", () => { soloPrefs().seconds = Number($("wpSoloSecs").value); applyPrefs(); });
  $("wpSoloAge").addEventListener("change", () => { soloPrefs().band = $("wpSoloAge").value; applyPrefs(); renderSolo(); });
  $("wpSoloPick").addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b) soloPick(b.dataset.pick); });
  $("wpOptions").addEventListener("click", (e) => { const o = e.target.closest("[data-ans]"); if (o) { o.classList.add("is-mine"); soloAnswer(Number(o.dataset.ans)); } });
  $("wpSoloBox").addEventListener("click", (e) => {
    const o = e.target.closest("[data-ord]");
    if (o && soloTap) soloTap(Number(o.dataset.ord)); else if (e.target.closest(".wp-solo-send")) soloSend();
  });
  $("wpSoloBox").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); soloSend(); } });

  /** Cuándo se apaga cada opción falsa durante el redoble (ms desde que empieza). */
  function outDelays(v) {
    const wrong = (v.options || []).map((_, i) => i).filter((i) => i !== v.correct);
    const span = suspenseMs() * 0.62, first = suspenseMs() * 0.14;
    return wrong.map((_, k) => Math.round(first + (wrong.length > 1 ? (span * k) / (wrong.length - 1) : span / 2)));
  }
  function renderQuestion() {
    const q = S.q;
    if (!q) return;
    const realReveal = S.phase === "reveal";
    const suspense = realReveal && G.appliedQn !== q.n && (G.suspenseUntil || 0) > performance.now();
    const reveal = realReveal && !suspense;
    // Al corregir, el titular es corto y visual (✓/✗, nombre, rama y puntos); el comentario lo pone Michael
    if (reveal && G.appliedQn === q.n && G.sum) $("wpBanner").innerHTML = sumHtml(G.sum);
    else $("wpBanner").textContent = suspense ? t("suspense") : reveal ? (G.appliedQn === q.n ? G.msgs.join(" ") : "") : (q.meta.title || "");
    $("wpBanner").classList.toggle("is-result", reveal);
    $("wpBanner").classList.toggle("is-suspense", suspense);
    $("wpQBox").classList.toggle("is-suspense", suspense);
    renderMini(q);
    $("wpQBox").style.setProperty("--qc", q.meta.color || "var(--subtle)");
    $("wpQBox").classList.toggle("is-hard", !!q.meta.hard);
    $("wpQBox").classList.toggle("is-flash", !!q.meta.flash);
    $("wpQMeta").textContent = reveal ? (q.meta.title || "") : "";
    const variants = q.variants || {};
    const mb = variants[q.meta.mainBand] ? q.meta.mainBand : Object.keys(variants)[0];
    const v = variants[mb];
    const bandOf = (id) => (G && G.allAdult ? "adult" : (player(id) || {}).band || "adult");
    $("wpQText").textContent = v.text;
    const kind = v.kind || "choice";
    $("wpQBox").dataset.kind = kind;
    const img = tvImg(v.image);
    $("wpQImg").hidden = !img;
    $("wpQImg").dataset.kind = (v.image && v.image.kind) || "";
    if (img) $("wpQImg").src = img; else $("wpQImg").removeAttribute("src");
    $("wpClaim").hidden = kind !== "tf";
    if (kind === "tf") $("wpClaim").textContent = v.claim || "";
    const byChoice = {};
    if (reveal && S.results) for (const r of S.results) if (r.choice !== null && rband(r) === mb) (byChoice[r.choice] ||= []).push(r.id);
    if (kind === "choice" || kind === "tf") {
      // Corrección por pasos: durante el redoble se apagan las falsas (con el tiempo ya pasado,
      // así un repintado no reinicia la animación); al corregir, la buena crece y brilla una vez.
      const now = performance.now();
      const outAt = suspense ? outDelays(v) : [];
      const sinceS = suspense ? now - (G.suspenseAt || now) : 0;
      const sinceR = reveal ? now - (G.revealAt || 0) : 1e9;
      $("wpOptions").style.setProperty("--since", `${-Math.round(suspense ? sinceS : sinceR)}ms`);
      $("wpOptions").classList.toggle("is-staging", suspense && !REDUCED);
      $("wpOptions").classList.toggle("is-crowning", reveal && sinceR < 1400 && !REDUCED);
      let wk = 0;
      // Un jugador: las opciones son botones. No se repintan mientras se piensa (un repintado se comería el clic)
      const live = S.solo && !realReveal, key = `${S.code}:${q.n}`;
      const mine = S.solo && realReveal && S.results && S.results[0] ? S.results[0].choice : null;
      const same = live && $("wpOptions").dataset.k === key;
      $("wpOptions").dataset.k = live ? key : "";
      if (!same) $("wpOptions").innerHTML = v.options.map((o, i) => {
        const outD = suspense && i !== v.correct ? outAt[wk++] : null;
        const cls = (reveal ? (i === v.correct ? " is-right" : " is-wrong") : "") + (outD !== null ? " is-out" : "") + (mine === i ? " is-mine" : "");
        const sty = outD !== null ? ` style="--d:${outD}ms"` : "";
        const who = reveal ? (byChoice[i] || []).map((id) => avatar(player(id))).join("") : "";
        const tot = Object.values(byChoice).reduce((a, l) => a + l.length, 0);
        const cnt = (byChoice[i] || []).length;
        const bar = reveal && tot && !S.solo ? `<span class="wp-bar" style="--p:${Math.round((100 * cnt) / tot)}%"></span><b class="wp-cnt">${cnt}</b>` : "";
        const badge = kind === "tf" ? `<span class="wp-letter wp-tf${i}">${i === 0 ? "✓" : "✗"}</span>` : `<span class="wp-letter">${LETTERS[i]}</span>`;
        return `<li class="wp-opt${cls}"${sty}${live ? ` data-ans="${i}" role="button" tabindex="0"` : ""}>${badge}<span>${esc(o)}</span><span class="wp-who">${who}</span>${bar}</li>`;
      }).join("");
    } else if (kind === "order" && S.solo && !reveal) {
      $("wpOptions").innerHTML = ""; $("wpOptions").dataset.k = "";
    } else if (kind === "order") {
      const seq = reveal ? v.correct : v.options.map((_, i) => i);
      const ends = v.ends || [];
      $("wpOptions").innerHTML = seq.map((i, k) => `<li class="wp-opt${reveal ? " is-right" : ""}"><span class="wp-letter">${reveal ? k + 1 : "•"}</span><span>${esc(v.options[i])}</span>
        <span class="wp-who wp-end-lbl">${reveal && k === 0 ? esc(ends[0] || "") : reveal && k === seq.length - 1 ? esc(ends[1] || "") : ""}</span></li>`).join("");
    } else $("wpOptions").innerHTML = "";
    renderExtra(v, kind, reveal, mb);
    renderSoloBox(q, v, kind, !realReveal);
    // Cuenta atrás (la lleva tick())
    const key = `${q.n}:${S.paused}`;
    if (!realReveal && key !== qKey) { qKey = key; qEnd = performance.now() + q.remain_ms; lastTickSec = -1; }
    if (realReveal) { qEnd = 0; $("wpCount2").textContent = ""; }
    $("wpCount2").hidden = realReveal;
    // Corrección: cuántos aciertan y quién fue el más rápido
    const res = Object.fromEntries((S.results || []).map((r) => [r.id, r]));
    if (reveal && S.results && !S.solo) {
      const rights = S.results.filter((r) => r.right);
      const near = ["number", "map"].includes(kind) ? S.results.filter((r) => rband(r) === mb && r.err !== null && r.err !== undefined).sort((a, z) => a.err - z.err)[0] : null;
      // «Más rápido» no sale aquí: cada edad responde su pregunta y confundía (los rápidos salen en los premios)
      $("wpRevealStats").textContent = t("revealStats", { right: rights.length, total: S.results.length })
        + (near ? `  ·  ${t("closest", { name: pname(near.id) })}` : "");
      $("wpRevealStats").hidden = false;
    } else $("wpRevealStats").hidden = true;
    // Las otras franjas: su pregunta y, al corregir, su respuesta y quién acertó
    $("wpOthers").innerHTML = Object.keys(variants).filter((bd) => bd !== mb).map((bd) => {
      const ov = variants[bd];
      const who = S.players.filter((p) => bandOf(p.id) === bd).map((p) => {
        const r = res[p.id];
        const mark = reveal ? (r && r.right ? "✓" : "✗") : "";
        return `<span class="wp-other-p${reveal ? (r && r.right ? " is-right" : " is-wrong") : ""}">${avatar(p)}${mark ? `<b>${mark}</b>` : ""}</span>`;
      }).join("");
      const ans = reveal ? `<span class="wp-other-ans">✓ ${esc(answerText(ov))}</span>` : "";
      const ck = (G.curKeys || {})[bd];
      const flag = reveal && ck && ck.key && !(G.reportedKeys || new Set()).has(ck.key)
        ? `<button class="wp-flag" data-report="${esc(bd)}" title="${esc(t("report"))}" aria-label="${esc(t("report"))}">🚩</button>` : "";
      return `<li>${flag}<span class="wp-band">${esc(t("bands")[bd] || bd)}</span><span class="wp-other-q">${esc(ov.text)}${ov.claim ? ` → ${esc(ov.claim)}` : ""}</span>${ov.image ? `<img class="wp-other-img" alt="" src="${esc(tvImg(ov.image))}">` : ""}${ans}<span class="wp-other-who">${who}</span></li>`;
    }).join("");
    // Las preguntas de las otras edades solo salen al corregir: mientras se responde, cada uno tiene la suya en el móvil
    $("wpOthers").hidden = !reveal || !$("wpOthers").innerHTML;
    const fact = reveal && G.fact && G.fact.key === q.meta.key ? G.fact : null;
    $("wpFact").hidden = !fact;
    if (fact) {
      $("wpFactTitle").textContent = fact.title;
      $("wpFactText").textContent = fact.text;
      if (G.factSaid !== q.n) {
        G.factSaid = q.n;
        const n = q.n;
        setTimeout(() => { if (G && S && S.phase === "reveal" && S.q && S.q.n === n) host("complicidad", "hostFact", { title: fact.title }); }, FAST ? 800 : 3800);
      }
    }
    $("wpReport").hidden = !reveal || !q.meta.key || (G.reportedKeys || new Set()).has(q.meta.key);
    $("wpAnswered").hidden = realReveal || !!S.solo;
    if (!realReveal) {
      const done = new Set(S.answered || []);
      if (G.doneQ !== q.n) { G.doneQ = q.n; G.doneSeen = []; }
      const fresh = [...done].filter((id) => !G.doneSeen.includes(id));
      if (fresh.length) { G.doneSeen.push(...fresh); snd("pop"); }
      if (fresh.length && done.size >= S.players.filter((p) => p.online).length) hostFace("convencido");   // ya ha contestado todo el mundo
      $("wpAnswered").innerHTML = S.players.map((p) => `<li class="${done.has(p.id) ? "is-done" : "is-wait"}${fresh.includes(p.id) ? " is-pop" : ""}${p.id === q.meta.turn ? " is-turn" : ""}">
        ${avatar(p)}<span>${esc(p.name)}</span><span>${esc(done.has(p.id) ? t("answered") : t("waiting"))}</span></li>`).join("");
    }
    showButtons({ go: reveal && !G.winner, skip: !realReveal && !S.solo });
    runBar($("wpTimerBar"), realReveal || S.paused ? (S.paused ? q.remain_ms : 0) : q.remain_ms, q.seconds * 1000, false, S.paused);
  }

  /** Titular de la corrección: «✓ Ana 🧪 ●●○ · ¡Sigue!», «✗ Leo · ¡Robo! Sara 🧪 ●○○ · Pasa el turno.» */
  function sumHtml(s) {
    const b = brById(s.branch);
    if (!b) return esc(G.msgs.join(" "));
    const dots = (pid) => `<span class="wp-bdots" style="--c:${b.color}">${Array.from({ length: stepsN() }, (_, k) => `<i class="${k < prog(pid, s.branch) ? "on" : ""}"></i>`).join("")}</span>`;
    const who = (pid) => `<b>${esc(pname(pid))}</b>`;
    const parts = [];
    if (s.flash) parts.push(s.who ? `⚡ ${who(s.who)} ${b.emoji} ${dots(s.who)}` : esc(t("flashNobody")));
    else {
      parts.push(`<span class="${s.ok ? "wp-ok" : "wp-ko"}">${s.ok ? "✓" : "✗"}</span> ${who(s.who)}${s.ok ? ` ${b.emoji} ${dots(s.who)}` : ""}`);
      if (s.thief) parts.push(`${esc(t("stealShort"))} ${who(s.thief)} ${b.emoji} ${dots(s.thief)}`);
      else if (s.nobody) parts.push(esc(t("nobody")));
      parts.push(esc(s.pass ? t("pass") : t("keepShort")));
    }
    return parts.join(`<span class="wp-sep">·</span>`);
  }

  /** Mini marcador durante la pregunta: cada jugador con sus 8 colores. */
  function renderMini(q) {
    if (G.mode === "coop") { $("wpMini").innerHTML = `<li class="wp-mini-coop">${esc(t("coopScore", { f: G.fam, m: G.mk }))}</li>`; return; }
    if (G.mode === "streak") { $("wpMini").innerHTML = `<li class="wp-mini-coop">${hearts()} · ${esc(t("pointsN", { n: G.points[G.order[0]] || 0 }))}</li>`; return; }
    if (G.mode === "theme") {
      $("wpMini").innerHTML = G.order.filter((id) => player(id)).map((id) => `<li>${avatar(player(id))}<span class="wp-mini-name">${esc(pname(id))}</span><b>${G.points[id] || 0}</b></li>`).join("");
      return;
    }
    $("wpMini").innerHTML = G.order.filter((id) => player(id)).map((id) => {
      const dots = BR.map((b) => { const v = prog(id, b.id); return `<i class="${v >= stepsN() ? "on" : v ? "half" : ""}" style="--c:${b.color}"></i>`; }).join("");
      return `<li class="${id === q.meta.turn ? "is-turn" : ""}">${avatar(player(id))}<span class="wp-mini-name">${esc(pname(id))}</span><span class="wp-mini-dots">${dots}</span></li>`;
    }).join("");
  }

  // ── Formatos nuevos en la tele ──────────────────────────────────────────
  const tvImg = (im) => !im ? "" : im.kind === "flag" ? `/vendor/flag-icons/flags/4x3/${encodeURIComponent(im.id)}.svg`
    : im.kind === "shape" ? `/api/party/img/shape/${encodeURIComponent(im.id)}.svg` : im.kind === "art" ? `/api/party/img/art/${encodeURIComponent(im.id)}` : "";
  const fmtNum = (x, unit, plain) => `${plain ? String(Math.round(Number(x))) : Number(x).toLocaleString(DATA_LANG)}${unit ? " " + unit : ""}`;
  function answerText(v) {
    const k = v.kind || "choice";
    if (k === "order") return (v.correct || []).map((i) => v.options[i]).join(" → ");
    if (k === "number") return fmtNum(v.correct, (v.num || {}).unit, (v.num || {}).plain);
    if (k === "map") return "📍";
    return v.options[v.correct] ?? "";
  }
  function guessText(v, val) {
    const k = v.kind || "choice";
    if (val === null || val === undefined) return "—";
    if (k === "order") return val.map((i) => v.options[i]).join(" → ");
    if (k === "number") return fmtNum(val, (v.num || {}).unit, (v.num || {}).plain);
    return v.options[val] ?? "";
  }
  let worldSvg = null;
  async function world() {
    if (worldSvg === null) { try { worldSvg = await (await fetch("/api/party/img/world.svg")).text(); } catch (_) { worldSvg = ""; } }
    return worldSvg;
  }

  /** Lo que no son opciones: rango del número, mapa, y al corregir, lo que respondió cada uno. */
  async function renderExtra(v, kind, reveal, mb) {
    const ex = $("wpExtra"), gl = $("wpGuesses");
    ex.hidden = !["number", "map"].includes(kind) || (S.solo && !reveal);   // jugando solo, el número y el mapa se marcan en wpSoloBox
    gl.hidden = !(reveal && ["number", "map", "order"].includes(kind));
    if (kind === "number") {
      const nm = v.num || {};
      ex.innerHTML = reveal ? `<div class="wp-num-ans">${esc(fmtNum(v.correct, nm.unit, nm.plain))}</div>`
        : `<div class="wp-num-range">${esc(t("range", { min: fmtNum(nm.min, nm.unit, nm.plain), max: fmtNum(nm.max, nm.unit, nm.plain) }))}</div><p class="wp-subtle">${esc(t("answerOnPhone"))}</p>`;
    }
    if (kind === "map") {
      const key = `${S.q.n}:${reveal}`;
      if (ex.dataset.key !== key) {
        ex.dataset.key = key;
        ex.innerHTML = `<div class="wp-map">${await world()}</div>${reveal ? "" : `<p class="wp-subtle">${esc(t("mapOnPhone"))}</p>`}`;
        const svg = ex.querySelector("svg");
        if (svg) {
          const [w, s, e, n] = v.map.view;
          svg.setAttribute("viewBox", `${w} ${-n} ${e - w} ${n - s}`);
          if (reveal) {
            const r0 = Math.max(0.5, (e - w) / 90);
            const NS = "http://www.w3.org/2000/svg";
            const dot = (lon, lat, fill, r, cls) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", lon); c.setAttribute("cy", -lat); c.setAttribute("r", r); c.setAttribute("fill", fill); c.setAttribute("class", cls); svg.appendChild(c); };
            if (v.map.country) { const pth = svg.querySelector(`path[data-c="${v.map.country}"]`); if (pth) pth.classList.add("is-target"); }
            dot(v.map.target[1], v.map.target[0], "#fdd835", r0 * 1.6, "wp-map-target");
            for (const r of S.results || []) if (rband(r) === mb && Array.isArray(r.choice)) dot(r.choice[1], r.choice[0], (player(r.id) || {}).color || "#888", r0, "wp-map-pin");
          }
        }
      }
    }
    if (!gl.hidden) {
      const res = (S.results || []).filter((r) => rband(r) === mb);
      res.sort((a, z) => (z.right - a.right) || ((a.err ?? 1e12) - (z.err ?? 1e12)) || ((a.ms ?? 1e12) - (z.ms ?? 1e12)));
      gl.innerHTML = res.map((r) => {
        const extra = kind === "map" && r.err !== null && r.err !== undefined ? t("km", { n: Number(r.err).toLocaleString(DATA_LANG) }) : guessText(v, r.choice);
        return `<li class="${r.right ? "is-right" : "is-wrong"}">${avatar(player(r.id))}<b>${esc(pname(r.id))}</b><span>${esc(kind === "map" && r.choice === null ? "—" : extra)}</span><i>${r.right ? "✓" : "✗"}</i></li>`;
      }).join("");
    }
  }

  function pipsHtml(pid) {
    return BR.map((b) => {
      const v = prog(pid, b.id);
      return `<span class="wp-fc${v >= stepsN() ? " is-full" : ""}" style="--c:${b.color}" title="${esc(brName(b.id))}">${v >= stepsN() ? b.emoji : ""}</span>`;
    }).join("");
  }

  function renderEnd() {
    $("wpBanner").textContent = "";
    $("wpSoloEnd").hidden = !G.solo;
    $("wpPodium").hidden = $("wpAwards").hidden = !!G.solo;
    document.querySelector(".wp-end-fame").hidden = !!G.solo;
    $("wpEndTitle").textContent = G.title;
    const rows = G.order.map((id) => ({ id, f: colorsOf(id), p: player(id) }))
      .sort((a, z) => (z.id === G.winner) - (a.id === G.winner) || z.f - a.f || ((z.p || {}).score || 0) - ((a.p || {}).score || 0));
    $("wpEndNote").textContent = G.endNote || "";
    const L = G.learned || [];
    $("wpLearned").hidden = !L.length;
    $("wpLearned").innerHTML = L.length ? `<h3>${esc(t("learnedTitle", { n: L.length }))}</h3><ul>${L.map((x) => { const b = brById(x.branch) || BR[0];
      return `<li style="--c:${b.color}">${ico(b.id)}${esc(x.title)}</li>`; }).join("")}</ul>${G.solo ? "" : `<p class="wp-subtle">${esc(t("learnedHint"))}</p>`}` : "";
    if (G.solo) { $("wpSteps").hidden = true; $("wpSoloEnd").innerHTML = soloEndHtml(); showButtons({ again: true, toLobby: true }); return; }
    // Podio en escalones (2.º · 1.º · 3.º), que suben uno a uno
    const top = G.mode === "coop" ? [] : rows.slice(0, 3);
    // En el tema cuentan los puntos; en los demás, los colores (sus iconos, sin texto)
    const stepVal = (r) => G.mode === "theme" ? esc(t("pointsN", { n: G.points[r.id] || 0 }))
      : `<span class="wp-step-cols">${BR.filter((b) => prog(r.id, b.id) >= stepsN()).map((b) => ico(b.id)).join("")}</span>`;
    $("wpSteps").hidden = top.length < 2;
    $("wpSteps").innerHTML = [1, 0, 2].filter((i) => top[i]).map((i) => `<div class="wp-step wp-step--${i + 1}" style="--c:${esc((top[i].p || {}).color || "#888")}">
      <div class="wp-step-who">${avatar(top[i].p)}<b>${esc(pname(top[i].id))}</b><small>${stepVal(top[i])}</small>${G.mode === "theme" ? "" : `<small>${esc(t("points", { n: (top[i].p || {}).score || 0 }))}</small>`}</div>
      <div class="wp-step-box"><span>${["🥇", "🥈", "🥉"][i]}</span></div></div>`).join("");
    // Debajo, solo los que no caben en el podio
    const rest = top.length < 2 ? 0 : 3;
    $("wpPodium").hidden = rows.length <= rest;
    $("wpPodium").innerHTML = rows.map((r, i) => i < rest ? "" : `<li class="${r.id === G.winner ? "is-win" : ""}"><span class="wp-pos">${i + 1}</span>
      ${avatar(r.p)}<span class="wp-name">${esc(pname(r.id))}</span>
      <span class="wp-fruits">${G.mode === "theme" ? esc(t("pointsN", { n: G.points[r.id] || 0 })) : G.mode === "coop" ? "" : pipsHtml(r.id)}</span><span class="wp-total">${esc(t("points", { n: (r.p || {}).score || 0 }))}</span></li>`).join("");
    // Premios y novedades del Salón, juntos
    const aw = awards().map((a) => `<li style="--c:${esc(a.color || "")}">${a.branch ? ico(a.branch) : avatar(player(a.id))}<span><small>${esc(a.title)}</small><b>${esc(a.branch ? brName(a.branch) : a.name)} · ${esc(a.val)}</b></span></li>`);
    for (const n of (G.fameNews || []).slice(0, 4)) aw.push(`<li style="--c:${esc((player(n.pid) || {}).color || "")}"><i>${n.icon}</i><span><small>${esc(t("fameTitle"))}</small><b>${esc(n.text)}</b></span></li>`);
    $("wpAwards").hidden = !aw.length;
    $("wpAwards").innerHTML = aw.join("");
    showButtons({ again: true, toLobby: true });
  }

  /** Tablero: una fila por jugador, una columna por rama (3 puntos por casilla) y la meta.
   *  Se ilumina la fila del turno y la columna de la rama elegida; la casilla que acaba
   *  de cambiar da un salto. Un color completo rellena la casilla con su icono. */
  /** Marcador de los modos sin colores: ronda temática (aciertos) y familia contra Michael Knowledge. */
  function renderScoreboard() {
    const g = $("wpGrid");
    g.style.gridTemplateColumns = "";
    g.classList.add("wp-scoreboard");
    if (G.mode === "coop") {
      const fam = G.order.filter((id) => player(id)).map((id) => avatar(player(id))).join("");
      const pct = (n) => Math.round((100 * n) / G.coopTarget);
      g.innerHTML = `<div class="wp-coop"><div class="wp-coop-side"><div class="wp-coop-avs">${fam}</div><b>${esc(G.solo ? pname(G.order[0]) : t("family"))}</b>
          <span class="wp-coop-n">${G.fam}</span><span class="wp-o-bar"><i style="width:${pct(G.fam)}%"></i></span></div>
        <div class="wp-coop-vs">VS</div>
        <div class="wp-coop-side"><img class="wp-coop-mk" alt="" src="phone/mk-${G.mk > G.fam ? "divertido" : "esceptico"}.webp"><b>Michael Knowledge</b>
          <span class="wp-coop-n">${G.mk}</span><span class="wp-o-bar"><i style="width:${pct(G.mk)}%"></i></span></div></div>`;
      $("wpLegend").textContent = t("legendCoop", { n: G.coopTarget });
    } else if (G.mode === "streak") {
      g.innerHTML = `<div class="wp-solo-hearts">${hearts()}</div>`;
      $("wpLegend").textContent = "";
    } else {
      const rows = G.order.filter((id) => player(id)).sort((a, z) => (G.points[z] || 0) - (G.points[a] || 0));
      const b = brById(G.theme);
      g.innerHTML = `<ol class="wp-theme-rank" style="--c:${b.color}">${rows.map((id, i) => `<li><span class="wp-pos">${i + 1}</span>${avatar(player(id))}<b>${esc(pname(id))}</b>
          <span class="wp-o-bar"><i style="width:${Math.round((100 * (G.points[id] || 0)) / G.qTotal)}%"></i></span><span class="wp-total">${esc(t("pointsN", { n: G.points[id] || 0 }))}</span></li>`).join("")}</ol>`;
      $("wpLegend").textContent = G.duel ? t("duelLegend", { a: pname(G.duel.a), b: pname(G.duel.b), total: G.qTotal })
        : t("legendTheme", { total: G.qTotal, branch: `${b.emoji} ${brName(G.theme)}` });
    }
  }

  function renderGrid() {
    if (G && ["theme", "coop", "streak"].includes(G.mode)) { renderScoreboard(); renderSoloPick(); return; }
    $("wpSoloPick").hidden = true;
    $("wpGrid").classList.remove("wp-scoreboard");
    // En partida, las filas van por puesto (colores, luego casillas) y se deslizan al cambiar
    const ids = G ? rankOrder() : S.players.map((p) => p.id);
    const turn = G ? activePid() : null;
    const hiB = G ? G.branch : null;
    const choosing = S.phase === "choose" && !(S.choose && S.choose.vote);
    const target = G ? G.target : settings.target;
    const ch = G && G.changed && !G.changed.shown ? G.changed : null;
    let h = `<div class="wp-o-head wp-o-corner"></div>`;
    for (const b of BR)
      h += `<div class="wp-o-head wp-o-col${hiB === b.id ? " is-hi" : ""}" style="--c:${b.color}">
        <span class="wp-o-em">${ico(b.id)}</span><span class="wp-o-lbl">${esc(brName(b.id))}</span></div>`;
    h += `<div class="wp-o-head wp-o-trunkh"><span class="wp-o-em">🏁</span><span class="wp-o-lbl">${esc(t("trunk"))}</span></div>`;
    for (const id of ids) {
      const p = player(id);
      if (!p) continue;
      const isT = id === turn;
      const f = G ? colorsOf(id) : 0;
      const rc = `${isT ? " is-turn" : ""}${p.online ? "" : " is-off"}`;
      const mv = G && G.rankMove && G.rankMove.at > performance.now() - 4000 ? G.rankMove.d[id] || 0 : 0;
      const arrow = mv ? `<span class="wp-o-move ${mv > 0 ? "is-up" : "is-down"}">${mv > 0 ? "▲" : "▼"}</span>` : "";
      h += `<div class="wp-o-player${rc}" data-row="${esc(id)}">${arrow}${avatar(p)}
        <span class="wp-o-pn"><b>${esc(p.name)}</b><small>${esc(p.online ? (G && G.allAdult ? "" : (t("bands")[p.band] || "")) : t("offline"))}</small></span></div>`;
      for (const b of BR) {
        const v = G ? prog(id, b.id) : 0;
        const full = v >= stepsN();
        const pop = ch && ch.pid === id && ch.branch === b.id ? " is-pop" : "";
        const open = isT && choosing && !full && (G.chooseOpen || []).includes(b.id) ? " is-open" : "";
        const pips = full ? `<span class="wp-cell-em">${ico(b.id)}</span>`
          : Array.from({ length: stepsN() }, (_, k) => `<i class="${k < v ? "on" : ""}"></i>`).join("");
        h += `<div class="wp-o-cell${rc}${hiB === b.id ? " is-hi" : ""}" data-row="${esc(id)}" style="--c:${b.color}">
          <span class="wp-bud${full ? " is-full" : ""}${pop}${open}">${pips}</span></div>`;
      }
      const pct = Math.min(100, Math.round((100 * f) / target));
      const ready = !!G && f >= target;
      const bumped = G && (G.lastF ||= {})[id] !== undefined && G.lastF[id] < f;
      if (G) G.lastF[id] = f;
      h += `<div class="wp-o-trunk${rc}${ready ? " is-ready" : ""}" data-row="${esc(id)}">
        <span class="wp-o-count${bumped ? " is-bump" : ""}">${ready ? esc(t("readyTrunk")) : `${f}/${target}`}</span>
        <span class="wp-o-bar"><i style="width:${pct}%"></i></span></div>`;
    }
    const g = $("wpGrid");
    g.style.gridTemplateColumns = `minmax(120px, 2.1fr) repeat(${BR.length}, minmax(0, 1fr)) minmax(64px, 1.2fr)`;
    flipRows(g, () => { g.innerHTML = h; });
    if (ch) { ch.shown = true; snd("sparkle"); }
    $("wpLegend").textContent = t("legend", { n: target });
    $("wpLegend").hidden = !!G && G.order.some((id) => colorsOf(id) > 0);   // cuando ya hay un color, se entiende solo: menos texto en pantalla
  }

  /** Orden por puesto: colores completos, luego casillas sumadas; empate → orden de turno. */
  function rankOrder() {
    const score = (id) => colorsOf(id) * 1000 + BR.reduce((s, b) => s + prog(id, b.id), 0);
    const ids = G.order.slice().sort((a, z) => score(z) - score(a) || G.order.indexOf(a) - G.order.indexOf(z));
    const prev = G.rankPrev || ids;
    if (prev.join() !== ids.join() && G.rankPrev) {
      const d = {};
      for (const id of ids) if (prev.includes(id)) d[id] = prev.indexOf(id) - ids.indexOf(id);
      G.rankMove = { at: performance.now(), d };
    }
    G.rankPrev = ids;
    return ids;
  }
  /** Repinta y desliza cada fila desde donde estaba (técnica FLIP). */
  function flipRows(box, paint) {
    const before = {};
    if (!REDUCED) for (const el of box.querySelectorAll(".wp-o-player[data-row]")) before[el.dataset.row] = el.getBoundingClientRect().top;
    paint();
    if (REDUCED || !Object.keys(before).length) return;
    const shift = {};
    for (const el of box.querySelectorAll(".wp-o-player[data-row]")) {
      const dy = (before[el.dataset.row] ?? el.getBoundingClientRect().top) - el.getBoundingClientRect().top;
      if (Math.abs(dy) > 2) shift[el.dataset.row] = dy;
    }
    if (!Object.keys(shift).length) return;
    const z = parseFloat(getComputedStyle(box.closest(".wp-game") || box).zoom) || 1;   // fitGame encoge con zoom
    for (const el of box.querySelectorAll("[data-row]")) {
      const dy = shift[el.dataset.row];
      if (!dy) continue;
      el.style.transition = "none";
      el.style.transform = `translateY(${dy / z}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "transform .7s cubic-bezier(.3, .9, .3, 1)"; el.style.transform = ""; }));
    }
    snd("whoosh");
  }
  function runBar(bar, remain, total, chooseBar, frozen) {
    if (chooseBar) { cancelAnimationFrame(chooseRaf); $("wpChooseTimer").hidden = false; }
    else cancelAnimationFrame(timerRaf);
    const end = performance.now() + remain;
    const tickBar = () => {
      const left = frozen ? remain : Math.max(0, end - performance.now());
      bar.style.transform = `scaleX(${total ? left / total : 0})`;
      if (left > 0 && !frozen) { const id = requestAnimationFrame(tickBar); if (chooseBar) chooseRaf = id; else timerRaf = id; }
    };
    tickBar();
  }

  // ── Salón de la fama de la casa (wp-fame.js) ────────────────────────────
  const FAME_SEEN = "wikiparty:fameSeen";
  const famePersonKey = (p) => (p && p.uid ? p.uid : `g:${String((p && p.name) || "?").trim().toLowerCase()}`);
  const fameCat = (id) => { const c = window.WPQ.category(id) || { emoji: "❓", color: "#7f7f7f" }; return { emoji: c.emoji, color: c.color, name: brName(id), ico: ico(id) }; };
  let fameCache = null;   // el Salón, para los títulos de la sala
  async function fameRefresh() { fameCache = await fameLoad(); if (S && S.phase === "lobby" && !G) renderLobby(); }
  function personTitle(p) {
    if (!fameCache || !window.WPFame || (S && S.teams)) return "";
    return window.WPFame.titleOf(fameCache.people[famePersonKey(p)], t);
  }
  async function fameLoad() { try { return Object.assign(window.WPFame.blank(), (await api("fame")).fame || {}); } catch (_) { return window.WPFame.blank(); } }

  /** Suma la partida que acaba de terminar y deja sus novedades para el final y los móviles. */
  async function fameAddGame(coopWon) {
    G.fameNews = []; G.fameByPid = {};
    if (!window.WPFame || S.teams) return;   // por equipos no cuenta (como en el ranking familiar)
    try {
      const DB = await fameLoad();
      const keyOf = {};
      const players = G.order.filter((id) => player(id)).map((id) => {
        const p = player(id), st = stat(id);
        keyOf[famePersonKey(p)] = id;
        return { key: famePersonKey(p), name: p.name, color: p.color,
                 won: G.mode === "coop" ? !!coopWon : id === G.winner,
                 right: st.right, answered: st.answered, steals: st.steals, bestRun: st.best || 0, flashes: st.flashes || 0,
                 fast: st.fast || null, fastSteal: st.fastSteal || null,
                 cats: (G.catStats || {})[id] || {} };
      });
      const ctx = { std: window.WPQ.BRANCHES.map((b) => b.id), packs: window.WPQ.packs().map((x) => x.id) };
      const dl = G.duel ? { cat: G.duel.cat, m: G.duel.m, w: famePersonKey(player(G.winner)), l: famePersonKey(player(G.winner === G.duel.a ? G.duel.b : G.duel.a)), challengerWon: G.winner === G.duel.a } : null;
      const news = window.WPFame.addGame(DB, players, { mode: G.duel ? "duel" : G.mode, target: G.target, duel: dl }, ctx);
      await api("fame", { data: DB });
      fameCache = DB;
      for (const e of news) {
        const pid = keyOf[e.key];
        const text = window.WPFame.newsText(DB, e, t, (c) => fameCat(c).name);
        const icon = e.t === "duel" ? "⚔️" : e.t === "medal" ? window.WPFame.MED[e.m] : e.t === "record" ? (window.WPFame.RECORDS.find((x) => x.id === e.id) || {}).e || "🏅"
          : (window.WPFame.TROPHIES.find((x) => x.id === e.id) || {}).e || "🏆";
        G.fameNews.push({ pid, icon, text: text.replace(/^\S+\s/, "") });   // el icono va aparte
        if (pid) (G.fameByPid[pid] ||= []).push(text);
      }
    } catch (_) {}
  }

  /** Portada: cuántas novedades hay en el Salón desde la última vez que se miró en esta pantalla. */
  async function fameBadge() {
    const DB = await fameLoad();
    let seen = 0;
    try { seen = Number(localStorage.getItem(FAME_SEEN) || 0); } catch (_) {}
    const n = seen ? (DB.ev || []).filter((e) => e.d > seen).length : 0;
    $("wpHomeFame").innerHTML = `${esc(t("fameBtn"))}${n ? ` <i class="wp-badge">${n > 9 ? "9+" : n}</i>` : ""}`;
  }

  /** El Salón de la fama: Medallas · Vitrina · Récords · Personas · Novedades · Últimas partidas. */
  async function openFame() {
    const [DB, games] = await Promise.all([fameLoad(), historyHtml()]);
    try { localStorage.setItem(FAME_SEEN, String(Date.now())); } catch (_) {}
    const inRoom = (k) => S && S.open && S.players.find((p) => p.online && famePersonKey(p) === k);
    const o = { tx: t, lang: DATA_LANG, cat: fameCat,
                cats: [...DEFAULT_CATS, ...window.WPQ.packs().map((p) => p.id)],
                canDuel: (k) => !!(S && S.open && S.phase === "lobby" && !G && !S.teams && (!S.brain || S.brain === BRAIN)
                                  && inRoom(k) && S.players.some((p) => p.online && famePersonKey(p) !== k)) };
    const tabs = [["medals", "fameMedals", () => window.WPFame.renderMedals(DB, o)], ["case", "fameCase", () => window.WPFame.renderCase(DB, o)],
                  ["records", "fameRecords", () => window.WPFame.renderRecords(DB, o)],
                  ["people", "famePeople", () => window.WPFame.renderPeople(DB, o)], ["news", "fameNews", () => window.WPFame.renderNews(DB, o)],
                  ["games", "historyTitle", () => games || `<p class="wp-fame-empty">${esc(t("fameEmpty"))}</p>`]];
    let cur = "medals";
    const back = document.createElement("div");
    back.className = "wp-dlg-back is-page af-page";
    const draw = () => {
      back.innerHTML = `<div class="wp-dlg wp-fame" role="dialog" aria-modal="true" aria-label="${esc(t("fameTitle"))}">
        <header class="af-head"><button type="button" class="af-mb af-mb--sm" data-close>‹ ${esc(t("back"))}</button><h2>${esc(t("fameTitle"))}</h2>
          <nav class="af-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" class="af-mb af-mb--sm${k === cur ? " is-on" : ""}" data-tab="${k}" aria-selected="${k === cur}">${esc(t(l))}</button>`).join("")}
          <button type="button" class="af-mb af-mb--sm" data-poster>🖼️ ${esc(t("famePoster"))}</button></nav></header>
        <div class="af-body"><div class="af-in wp-fame-body">${tabs.find((x) => x[0] === cur)[2]()}</div></div></div>`;
    };
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey, true); if (!S) fameBadge(); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    back.addEventListener("click", (e) => {
      const tb = e.target.closest("[data-tab]");
      if (tb) { cur = tb.dataset.tab; draw(); back.querySelector(`[data-tab="${cur}"]`).focus(); }
      else if (e.target.closest("[data-duel]")) {
        const [cat, k, m] = e.target.closest("[data-duel]").dataset.duel.split("|");
        const holder = inRoom(k);
        pickChallenger(holder).then((ch) => {
          if (!ch) return;
          close();
          startGame({ duel: { cat, a: ch.id, b: holder.id, m: Number(m) || 1 } }).catch((er) => toast(String(er.message || er)));
        });
      }
      else if (e.target.closest("[data-poster]")) {
        window.WPFame.poster(DB, o).toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob), link = document.createElement("a");
          link.href = url; link.download = `wiki-party-${new Date().toISOString().slice(0, 10)}.png`;
          document.body.appendChild(link); link.click(); link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        }, "image/png");
      }
      else if (e.target.closest("[data-close]") || e.target === back) close();
    });
    document.addEventListener("keydown", onKey, true);
    draw();
    document.body.appendChild(back);
    back.querySelector("[data-close]").focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest(".wp-fame-open")) openFame(); });

  /** ¿Quién reta? Los jugadores conectados de la sala, menos quien tiene la medalla. */
  function pickChallenger(holder) {
    return new Promise((done) => {
      const list = S.players.filter((p) => p.online && p.id !== holder.id);
      const back = document.createElement("div");
      back.className = "wp-dlg-back";
      back.style.zIndex = 800;
      back.innerHTML = `<div class="wp-dlg" role="dialog" aria-modal="true"><p><b>⚔️ ${esc(t("duelWho", { name: holder.name }))}</b></p>
        <div class="wp-duel-list">${list.map((p) => `<button type="button" class="ui-btn ui-btn--secondary" data-pick="${esc(p.id)}">${avatar(p)} ${esc(p.name)}</button>`).join("")}</div>
        <div class="wp-dlg-btns"><button type="button" class="ui-btn ui-btn--secondary" data-v="0">${esc(t("cancel"))}</button></div></div>`;
      const end = (v) => { back.remove(); done(v); };
      back.addEventListener("click", (e) => {
        const b = e.target.closest("[data-pick]");
        if (b) end(list.find((p) => p.id === b.dataset.pick));
        else if (e.target.closest("[data-v]") || e.target === back) end(null);
      });
      document.body.appendChild(back);
    });
  }

  // ── Preguntas de la familia: las escribe la casa y son una categoría más ──
  const famCatName = () => ({ [DATA_LANG]: t("famCat"), en: window.WP_TX.en.famCat });
  let famItems = [];
  async function loadFamily() {
    try { famItems = (await api("familyq")).items || []; } catch (_) { return; }   // la tele aún sin código: luego
    window.WPQ.setFamily(famItems, famCatName());
  }
  function openFamilyQ() {
    let items = famItems.slice();
    const back = document.createElement("div");
    back.className = "wp-dlg-back is-page af-page";
    back.style.zIndex = 820;
    const draw = (err) => {
      back.innerHTML = `<form class="wp-dlg wp-famq" autocomplete="off"><header class="af-head"><button type="button" class="af-mb af-mb--sm" data-close>‹ ${esc(t("back"))}</button><h2>${esc(t("famQTitle"))}</h2></header>
        <div class="af-body"><div class="af-in">
        <p class="af-lead">${esc(t("famQHint"))}</p>
        <div class="wp-famq-form af-panel">
          <input name="q" maxlength="220" placeholder="${esc(t("famQQ"))}" aria-label="${esc(t("famQQ"))}">
          <input name="a" maxlength="90" class="is-ok" placeholder="✓ ${esc(t("famQA"))}" aria-label="${esc(t("famQA"))}">
          ${[1, 2, 3].map((n) => `<input name="w${n}" maxlength="90" placeholder="✗ ${esc(t("famQW", { n }))}" aria-label="${esc(t("famQW", { n }))}">`).join("")}
          <input name="by" maxlength="40" placeholder="${esc(t("famQBy"))}" aria-label="${esc(t("famQBy"))}">
          <button type="submit" class="ui-btn ui-btn--primary">${esc(t("famQAdd"))}</button>
          <p class="wp-err" ${err ? "" : "hidden"}>${esc(err || "")}</p>
        </div>
        <h4>${esc(t("famQCount", { n: items.length }))}</h4>
        <ul class="wp-famq-list">${items.length ? items.map((x, i) => `<li><div><b>${esc(x.q)}</b><small>✓ ${esc(x.a)} · ✗ ${x.w.map(esc).join(" · ")}${x.by ? ` · ${esc(x.by)}` : ""}</small></div>
          <button type="button" class="wp-kick" data-del="${i}" title="${esc(t("famQDel"))}" aria-label="${esc(t("famQDel"))}">✕</button></li>`).join("") : `<li class="wp-subtle">${esc(t("famQEmpty"))}</li>`}</ul></div></div></form>`;
    };
    const save = async () => {
      try { famItems = (await api("familyq", { items })).items || []; items = famItems.slice(); } catch (_) { toast(t("famQBad")); }
      window.WPQ.setFamily(famItems, famCatName());
      renderCatsBtn();
    };
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey, true); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    back.addEventListener("click", async (e) => {
      const d = e.target.closest("[data-del]");
      if (d) { items.splice(Number(d.dataset.del), 1); await save(); draw(); }
      else if (e.target.closest("[data-close]") || e.target === back) close();
    });
    back.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, v = (n) => (f.elements[n].value || "").trim();
      const x = { q: v("q"), a: v("a"), w: [v("w1"), v("w2"), v("w3")], by: v("by") };
      if (!x.q || !x.a || x.w.some((w) => !w) || new Set([x.a, ...x.w].map((s) => s.toLowerCase())).size !== 4) { draw(t("famQBad")); return; }
      items.unshift(x);
      await save();
      draw();
      back.querySelector('[name="by"]').value = x.by;   // quien escribe varias seguidas no tiene que repetir su nombre
      back.querySelector('[name="q"]').focus();
    });
    document.addEventListener("keydown", onKey, true);
    draw();
    document.body.appendChild(back);
    back.querySelector('[name="q"]').focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest(".wp-famq-open")) openFamilyQ(); });

  // ── Historial de partidas en familia (pestaña del Salón) ────────────────
  async function historyHtml() {
    let h = [];
    try { h = (await api("history")).history || []; } catch (_) {}
    if (!h.length) return "";
    const weekAgo = Date.now() - 7 * 86400000;
    const wins = {};
    for (const g of h) {
      const d = Date.parse((g.at || "").replace(" ", "T"));
      if (!(d >= weekAgo)) continue;
      for (const p of g.players || []) if (p.won) wins[p.name] = (wins[p.name] || 0) + 1;
    }
    const top = Object.entries(wins).sort((a, z) => z[1] - a[1])[0];
    const champ = top ? `<p class="wp-champ">${esc(t("champion", { name: top[0], n: top[1] === 1 ? t("winOne") : t("winsN", { n: top[1] }) }))}</p>` : "";
    return `<div class="wp-history">${champ}<ul>${h.slice(0, 20).map((g) => {
      const ps = [...(g.players || [])].sort((a, z) => (z.won - a.won) || (z.fruits - a.fruits));
      return `<li><span class="wp-h-date">${esc((g.at || "").slice(0, 16))}</span>${ps.map((p) =>
        `<span class="wp-h-p${p.won ? " is-win" : ""}"><span class="wp-h-dot" style="background:${esc(p.color || "#888")}"></span>${p.won ? "🏆 " : ""}${esc(p.name)} · ${p.fruits}</span>`).join("")}</li>`;
    }).join("")}</ul></div>`;
  }

  // ── Acciones ─────────────────────────────────────────────────────────────
  async function create() {
    const b = $("wpCreate");
    const label = b.textContent;
    b.disabled = true; b.textContent = t("creating");
    $("wpHomeErr").hidden = true;
    try {
      apply(await api("open", { lang: DATA_LANG }));
      if (room.teams) try { apply(await api("mode", { teams: true })); } catch (_) {}
      snd("jingle"); applyPrefs();
      pollLoop();
      fameRefresh();   // títulos de la sala
    } catch (_) {
      $("wpHomeErr").textContent = t("createErr");
      $("wpHomeErr").hidden = false;
    } finally {
      b.disabled = false; b.textContent = label;
    }
  }

  async function closeGame() {
    const ask = !S || S.phase !== "lobby" || S.players.length > 0;   // una sala vacía se cierra sin preguntar
    if (ask && !(await confirmBox(t("closeQ")))) return;
    if (S && S.solo) { const msg = t("closed"); await soloClose(); toast(msg); return; }
    clearTimers();
    closing = true;
    try { await api("close", {}); } catch (_) {}
    closing = false;
    known.clear(); qrFor = "";
    apply({ open: false });
    toast(t("closed"));
  }

  // ── Pantalla completa: como Offlined Karts y Sky Defender. El juego la pide al abrirse (Offlined esconde su
  // cabecera y su pie) y «Salir» la quita. El navegador solo la concede tras un clic o una tecla: vale el clic con el que
  // se abre el juego y, si no llega a tiempo, el primero que se haga dentro. Esc se reserva para el juego donde el
  // navegador deja (keyboard.lock); donde no, si Esc la quita a mitad de partida se pone la pausa y, al seguir, vuelve.
  function fsSet(on) {
    FS.want = on;
    if (IN_APP) window.parent.postMessage({ action: on ? "requestFullscreen" : "exitFullscreen" }, location.origin);
    else if (on) { const r = document.documentElement.requestFullscreen; if (r && !document.fullscreenElement) r.call(document.documentElement).catch(() => {}); }
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  function fsState(on) {
    if (FS.on && !on && FS.want) {   // la ha quitado Esc, no el botón
      if (G && S && S.phase !== "end" && S.phase !== "lobby") { if (!G.paused) togglePause(); } else FS.want = false;
    }
    FS.on = on; fsUi();
    try { const kb = (IN_APP ? window.parent : window).navigator.keyboard; if (kb) { if (on) kb.lock(["Escape"]).catch(() => {}); else kb.unlock(); } } catch (_) {}
  }
  const toggleFull = () => fsSet(!FS.on);
  const FS_BTNS = ["wpHomeFs", "wpFull", "wpLobbyFull", "wpPmFull"];
  window.addEventListener("message", (e) => { if (IN_APP && e.source === window.parent && e.data && e.data.type === "fullscreenState") fsState(!!e.data.value); });
  document.addEventListener("fullscreenchange", () => { if (!IN_APP) fsState(!!document.fullscreenElement); });
  for (const ev of ["click", "keydown"]) window.addEventListener(ev, (e) => {
    const b = e.target && e.target.closest && e.target.closest("button");
    if (FS.want && !FS.on && e.isTrusted && !["Escape", "f", "F"].includes(e.key) && !(b && FS_BTNS.includes(b.id))) fsSet(true);
  }, true);
  if (IN_APP) fsSet(true);
  $("wpHomeFs").addEventListener("click", toggleFull);

  $("wpCreate").addEventListener("click", create);
  $("wpLobbyBack").addEventListener("click", closeGame);
  $("wpLobbyFull").addEventListener("click", toggleFull);
  $("wpLength").addEventListener("change", () => { room.target = settings.target = Number($("wpLength").value); applyPrefs(); renderOptsSum(); });
  $("wpSeconds").addEventListener("change", () => { room.seconds = settings.seconds = Number($("wpSeconds").value); applyPrefs(); renderOptsSum(); });
  const closeOpts = () => { $("ovOpts").hidden = true; $("wpOptsOpen").focus(); };
  $("wpOptsOpen").addEventListener("click", () => { $("ovOpts").hidden = false; $("wpOptsBack").focus(); });
  $("wpOptsBack").addEventListener("click", closeOpts);
  $("wpMode").addEventListener("change", async () => {
    room.teams = $("wpMode").value === "teams"; applyPrefs();
    try { apply(await api("mode", { teams: $("wpMode").value === "teams" })); } catch (_) {}
  });
  for (const [id, k] of [["wpOptSound", "sound"], ["wpOptMusic", "music"], ["wpOptCrowd", "crowd"], ["wpOptBig", "big"], ["wpOptContrast", "contrast"], ["wpOptKids", "kidsTime"]])
    $(id).addEventListener("change", () => { prefs[k] = $(id).checked; applyPrefs(); });
  async function reportBand(band) {
    if (!S || !S.q || !G || S.phase !== "reveal") return;
    const ck = (G.curKeys || {})[band];
    if (!ck || !ck.key) return;
    try {
      await api("report", { key: ck.key, text: ck.text || "", band, lang: DATA_LANG });
      G.asked.add(ck.key);
      G.banned.add(ck.key);
      (G.reportedKeys ||= new Set()).add(ck.key);
      toast(t("reported"));
      renderGame();
    } catch (_) {}
  }
  $("wpReport").addEventListener("click", () => { if (S && S.q) reportBand(S.q.meta.mainBand); });
  $("wpOthers").addEventListener("click", (e) => {
    const b = e.target.closest("[data-report]");
    if (b) reportBand(b.dataset.report);
  });
  $("wpCats").addEventListener("click", openCats);
  $("wpClose").addEventListener("click", closeGame);
  $("wpPause").addEventListener("click", togglePause);
  $("wpMenu").addEventListener("click", () => { if (G && !G.paused) togglePause(); });
  $("wpPmResume").addEventListener("click", () => { if (G && G.paused) togglePause(); });
  $("wpPmFull").addEventListener("click", toggleFull);
  $("wpPmClose").addEventListener("click", closeGame);
  $("wpFull").addEventListener("click", toggleFull);
  $("wpStart").addEventListener("click", () => { startGame().catch((e) => toast(String(e.message || e))); });
  $("wpGo").addEventListener("click", () => { nextTurn().catch(() => {}); });
  $("wpSkip").addEventListener("click", async () => { try { apply(await api("reveal", {})); } catch (_) {} });
  $("wpAgain").addEventListener("click", () => { startGame(G && G.solo ? { solo: G.solo } : {}).catch((e) => toast(String(e.message || e))); });
  $("wpToLobby").addEventListener("click", () => { toLobby(); });
  $("wpSlots").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-kick]");
    if (!b || !S) return;
    const p = S.players.find((x) => x.id === b.dataset.kick);
    if (p && await confirmBox(t("kickQ", { name: p.name }))) {
      try { apply(await api("kick", { id: p.id })); } catch (_) {}
    }
  });
  // Atajos de la tele: espacio = continuar, P = pausa, F = pantalla completa
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, textarea") || document.querySelector(".wp-dlg-back")) return;
    const k = e.key.toLowerCase();
    if (!$("ovOpts").hidden) { if (k === "escape") { e.preventDefault(); closeOpts(); } return; }
    if (!$("ovSet").hidden) { if (k === "escape") { e.preventDefault(); closeSettings(); } return; }
    if (k === "escape" && !$("scSolo").hidden) { e.preventDefault(); show("scHome"); return; }
    if (S && S.solo && soloKey(k, e)) { e.preventDefault(); return; }
    if (k === " " || k === "enter") {
      if (!$("wpGo").hidden) { e.preventDefault(); $("wpGo").click(); }
    } else if (k === "p" || (k === "escape" && document.body.classList.contains("wp-ingame"))) { e.preventDefault(); togglePause(); }
    else if (k === "f") { e.preventDefault(); toggleFull(); }
  });
  // Al cerrar el panel se cierra la partida (y el servidor de la red local).
  window.addEventListener("pagehide", () => {
    if (S && S.open) fetch("/api/party/close?grace=25", { method: "POST", keepalive: true, headers: { "X-Brain": BRAIN } }).catch(() => {});
  });

  // ── El anfitrión manda desde su móvil (y juega como los demás) ─────────
  let lastCmd = -1;
  function hostCommand(st, first) {
    const c = st.cmd;
    if (lastCmd < 0) { lastCmd = c ? c.n : 0; return; }   // al abrir o recargar no se repite la última orden
    if (!c || c.n <= lastCmd) return;
    lastCmd = c.n;
    const click = (id) => { if (!$(id).hidden && !$(id).disabled) $(id).click(); };
    setTimeout(() => {   // después de pintar el estado nuevo
      if (c.c === "start" && st.phase === "lobby") click("wpStart");
      else if (c.c === "pause" && G) togglePause();
      else if (c.c === "next") click("wpGo");
      else if (c.c === "skip") click("wpSkip");
      else if (c.c === "again") click("wpAgain");
      else if (c.c === "lobby") click("wpToLobby");
    }, 0);
  }
  $("wpSlots").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-host]");
    if (!b) return;
    try { apply(await api("host", { id: b.dataset.host })); } catch (_) {}
  });

  // ── La pantalla en la tele, sin cables ─────────────────────────────────
  /** Otra pantalla lleva la partida: esta se aparta (sin reglas ni temporizadores) y ofrece traerla. */
  function showElsewhere() {
    if (G) { clearTimers(); G = null; }
    hideHost();
    $("wpElseTitle").textContent = TELE ? t("onOther") : t("onTele");
    $("wpElseText").textContent = t("onTeleHint");
    $("wpElsewhere").hidden = false;
  }
  /** Esta pantalla se queda con la partida y la sigue donde iba (la guarda el servidor). */
  async function claimHere() {
    try {
      const r = await api("claim", {});
      await loadFamily(); renderCatsBtn();   // en la tele, ya con la llave
      const st = await api("state?since=-1&wait=0");
      $("wpElsewhere").hidden = true;
      S = null; G = null; ver = -1;
      for (const p of st.players || []) known.add(p.id);
      if (!(st.open && st.phase !== "lobby" && r.save && resumeGame(st, r.save))) apply(st);
      applyPrefs();
    } catch (_) { toast(t("noQuestion")); }
  }
  /** En la tele: el código de la sala da la llave de pantalla (cookie) y luego el estado. */
  async function teleStart() {
    try { return await api("state?since=-1&wait=0"); }
    catch (e) { if (String(e.message) !== "403") throw e; }
    await teleCode();
    return api("state?since=-1&wait=0");
  }
  function teleCode() {
    return new Promise((done) => {
      const back = document.createElement("div");
      back.className = "wp-dlg-back wp-tele-code";
      back.innerHTML = `<form class="wp-dlg" autocomplete="off"><h2>📺 ${esc(t("teleTitle"))}</h2><p class="wp-subtle">${esc(t("teleCodeHint"))}</p>
        <input id="wpTeleCode" maxlength="4" inputmode="text" autocapitalize="characters" spellcheck="false" aria-label="${esc(t("code"))}">
        <p class="wp-err" hidden></p><div class="wp-dlg-btns"><button class="ui-btn ui-btn--primary ui-btn--big" type="submit">${esc(t("teleGo"))}</button></div></form>`;
      document.body.appendChild(back);
      const inp = back.querySelector("input"), err = back.querySelector(".wp-err");
      inp.focus();
      back.querySelector("form").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
        try {
          const r = await fetch("/p/screen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: inp.value.trim().toUpperCase() }) });
          if (r.ok) { back.remove(); done(); return; }
          err.textContent = t(r.status === 429 ? "teleWait" : "teleBad");
        } catch (_) { err.textContent = t("teleBad"); }
        err.hidden = false; inp.select();
      });
    });
  }
  // Ajustes: pantalla propia (y olvidar las teles que entran sin código, si hay alguna)
  let setFrom = null;
  async function openSettings(from) {
    setFrom = from || null;
    $("ovSet").hidden = false;
    $("wpSetBack").focus();
    if (TELE) return;
    try { const r = await api("teles"); $("wpTeleForget").hidden = !r.n; $("wpTeleForget").textContent = `📺 ${t("teleForget")} (${r.n})`; } catch (_) {}
  }
  function closeSettings() { $("ovSet").hidden = true; if (setFrom) setFrom.focus(); }
  document.addEventListener("click", (e) => { const b = e.target.closest(".wp-set-open"); if (b) openSettings(b); });
  $("wpSetBack").addEventListener("click", closeSettings);
  $("wpTeleForget").addEventListener("click", async () => {
    if (!(await confirmBox(t("teleForgetQ")))) return;
    try { await api("teles/forget", {}); $("wpTeleForget").hidden = true; toast(t("teleForgot")); } catch (_) {}
  });
  $("wpBringHere").addEventListener("click", () => { claimHere(); });
  $("wpElseClose").addEventListener("click", () => { closeGame(); });

  staticTexts();
  applyPrefs();
  // ¿Había una partida abierta (p. ej. el panel se recargó)? Se recupera la sala.
  // Antes, la lista de categorías especiales (la partida guardada puede usarlas).
  const boot = TELE ? teleStart : () => api("state?since=-1&wait=0");
  window.WPQ.loadPacks().catch(() => {}).then(() => loadFamily()).then(() => { renderCatsBtn(); return boot(); }).then(async (st) => {
    if (st.open && st.solo) {   // un jugador: se sigue si se puede; si no, se cierra
      if (st.brain === BRAIN && resumeGame(st)) { pollLoop(); return; }
      if (st.brain === BRAIN) await api("close", {}).catch(() => {});
      apply({ open: false }); return;
    }
    if (st.open) fameRefresh();
    if (TELE && st.open && st.brain !== BRAIN) { await claimHere(); pollLoop(); return; }   // la tele se queda con la partida
    if (!(st.open && resumeGame(st))) apply(st);
    if (st.open) pollLoop();
  }).catch(() => apply({ open: false }));
  window.__wp = () => ({ S, G });   // depuración
})();
