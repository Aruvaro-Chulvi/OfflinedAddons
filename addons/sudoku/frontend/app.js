/* Sudoku addon for Offlined — the panel. MIT licence. */
(function () {
  'use strict';

  const ID = 'sudoku';
  const E = window.SudokuEngine;
  // Sudokus ya hechos que se guardan por nivel. El 4 (Difícil) es el que más tarda en salir (hasta ~3 s, el
  // generador descarta muchos intentos): se guardan 4 para que casi nunca haya que esperarlo.
  const POOL_SIZE = { 4: 4 };
  const poolTarget = (l) => POOL_SIZE[l] || 2;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  // ── Language ────────────────────────────────────────────────────────────────────────────────────────
  const I18N = window.SUDOKU_I18N, TECH = window.SUDOKU_TECH, TECH_DESC = window.SUDOKU_TECH_DESC || {};
  let lang = (params.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!I18N[lang]) lang = 'en';
  const raw = (k) => ((I18N[lang] && I18N[lang][k] !== undefined) ? I18N[lang][k] : I18N.en[k]);
  const fill = (s, vars) => { if (vars && typeof s === 'string') for (const v in vars) s = s.split('{' + v + '}').join(vars[v]); return s; };
  const isPlural = (s) => !!s && typeof s === 'object' && !Array.isArray(s);
  const t = (k, vars) => { const s = raw(k); return fill(isPlural(s) ? s.other : s, vars); };
  // Textos con número: Intl.PluralRules elige la forma del idioma (one, two, few, many, other…); si falta, «other»
  const PLURAL = (() => { try { return new Intl.PluralRules(lang); } catch (_) { return null; } })();
  const tn = (k, n, vars) => {
    let s = raw(k);
    if (isPlural(s)) s = s[PLURAL ? PLURAL.select(n) : (n === 1 ? 'one' : 'other')] || s.other;
    return fill(s, Object.assign({ n }, vars));
  };
  const lvName = (l) => t('lv')[l - 1] || String(l);
  const techName = (id) => (TECH[lang] && TECH[lang][id]) || TECH.en[id] || id || '—';
  // the general rule of a technique (never where it applies); English, then nothing, as fallback
  const techDesc = (id) => (TECH_DESC[lang] && TECH_DESC[lang][id]) || (TECH_DESC.en && TECH_DESC.en[id]) || '';
  const techLine = (id) => { const d = techDesc(id); return t('hintTech', { t: techName(id) }) + (d ? '\n' + d : ''); };
  document.documentElement.lang = lang;
  if (lang === 'ar') document.documentElement.dir = 'rtl';
  function applyTexts() {
    document.title = t('appName');
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tt]').forEach((el) => { el.title = t(el.dataset.tt); el.setAttribute('aria-label', t(el.dataset.tt)); });
    // tools keep a name when their label is hidden in narrow windows: tooltip + screen readers
    document.querySelectorAll('.tool').forEach((b) => { const l = b.querySelector('.l[data-t]'); if (l && !b.dataset.tt) { b.title = l.textContent; b.setAttribute('aria-label', l.textContent); } });
    // los interruptores no tienen texto propio: su nombre accesible es el de su fila de ajustes
    document.querySelectorAll('.sw').forEach((s) => { const l = s.parentElement.querySelector('span[data-t]'); if (l) s.setAttribute('aria-label', l.textContent); });
    $('board').setAttribute('aria-label', t('board'));
  }
  const fmtTime = (s) => {
    s = Math.max(0, s | 0);
    const h = (s / 3600) | 0, m = ((s % 3600) / 60) | 0, x = s % 60;
    const mm = String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0');
    return h ? h + ':' + mm : mm;
  };
  const daysText = (n) => tn('days', n);

  // ── Theme: Offlined's, unless the user picked one here ──────────────────────────────────────────────
  let DB = null, storeMode = 'offlined', saveTimer = null;
  let offlinedTheme = params.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function applyTheme() {
    const pref = (DB && settings().theme) || 'auto';
    document.documentElement.dataset.theme = pref === 'auto' ? offlinedTheme : pref;
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin) return; // solo Offlined (mismo origen) puede cambiar el tema
    if (e.data && e.data.type === 'theme' && (e.data.value === 'light' || e.data.value === 'dark')) { offlinedTheme = e.data.value; applyTheme(); }
  });
  applyTheme();

  // ── Storage: one JSON object for the addon, a section per Offlined user ─────────────────────────────
  const DEFAULTS = { errMode: 'free', peers: true, same: true, autoclean: true, timer: true, sound: 'soft', theme: 'auto', level: 3 };
  // sounds and effects (engine/puzzle-fx.js)
  const SFX = window.PuzzleFX;
  const snd = (name, opts) => { try { SFX.play(name, opts); } catch (_) {} };
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    d.v = 1;
    d.pool = d.pool && typeof d.pool === 'object' ? d.pool : {};
    for (let l = 1; l <= 8; l++) d.pool[l] = (d.pool[l] || []).filter((p) => p && p.engine === E.ENGINE_VERSION && p.puzzle && p.solution);
    d.users = d.users && typeof d.users === 'object' ? d.users : {};
    return d;
  }
  async function loadDB() {
    try {
      const r = await fetch(`/api/addons/${ID}/storage`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      DB = normalize((await r.json()).data);
    } catch (_) {
      storeMode = 'local';
      try { DB = normalize(JSON.parse(localStorage.getItem('ofl_sudoku') || '{}')); } catch (__) { DB = normalize({}); }
    }
  }
  function save(now) { clearTimeout(saveTimer); saveTimer = setTimeout(doSave, now ? 0 : 700); }
  // Si un guardado falla: aviso discreto una sola vez (hasta que vuelva a guardarse bien) y otro intento más tarde
  let saveWarned = false, saveRetry = null;
  function saveOk() { saveWarned = false; clearTimeout(saveRetry); saveRetry = null; }
  function saveFailed(err) {
    console.warn('[' + ID + '] no se pudo guardar', err);
    if (!saveRetry) saveRetry = setTimeout(() => { saveRetry = null; save(true); }, 15000);
    // no tapa una pista ni otro aviso con botón: se intentará avisar en el siguiente fallo
    if (saveWarned || ($('toast').classList.contains('show') && toastKind)) return;
    saveWarned = true;
    showToast(t('saveFail'));
  }
  function doSave() {
    if (!DB) return;
    syncHistory();
    if (storeMode === 'local') { try { localStorage.setItem('ofl_sudoku', JSON.stringify(DB)); saveOk(); } catch (e) { saveFailed(e); } return; }
    const body = JSON.stringify({ data: DB });
    fetch(`/api/addons/${ID}/storage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); saveOk(); })
      .catch(saveFailed);
  }

  // ── Who is playing ──────────────────────────────────────────────────────────────────────────────────
  let UID = 'default', USER = { name: '', color: '', photo: false, id: null };
  async function loadUser() {
    try {
      const s = await (await fetch('/api/users/session', { cache: 'no-store' })).json();
      const id = s.active || s.last_user;
      if (id) UID = String(id);
      const u = (s.users || []).find((x) => x.id === id);
      if (u) USER = { name: u.name || '', color: u.color || '', photo: !!u.has_photo, id: u.id };
    } catch (_) { /* outside Offlined: one anonymous player */ }
  }
  function me() {
    const u = DB.users[UID] || (DB.users[UID] = {});
    u.settings = Object.assign({}, DEFAULTS, u.settings || {});
    u.stats = u.stats || {};
    u.streak = u.streak || { last: '', days: 0 };
    return u;
  }
  const settings = () => (DB ? me().settings : DEFAULTS);
  const statsOf = (l) => { const s = me().stats; return s[l] || (s[l] = { played: 0, won: 0, best: 0, total: 0 }); };

  // ── Game state ──────────────────────────────────────────────────────────────────────────────────────
  let G = null;                    // the game (saved)
  let given = [], sol = [];
  let sel = 40, notesMode = false, paused = false, showErrors = false, busy = false;
  let undoStack = [], redoStack = [], hint = null, hl = { region: [], cells: [], target: -1, wrong: [] };
  let hintSeen = null;             // { key, step, data } of the last position whose hint was counted
  const UNDO_MAX = 200;            // tope de jugadas que se pueden deshacer (y que se guardan con la partida)
  let uiLevel = 3, statLevel = 3, popCell = -1;
  const bit = (d) => 1 << (d - 1);

  function derive() {
    given = [...G.puzzle].map((c) => c !== '0');
    sol = [...G.solution].map(Number);
  }
  function startGame(p) {
    G = { code: p.code, level: p.level, puzzle: p.puzzle, solution: p.solution, tech: p.tech, clues: p.clues,
      values: [...p.puzzle].map(Number), notes: new Array(81).fill(0), time: 0, counted: false, errors: 0, hints: 0, done: false };
    derive();
    settings().level = p.level;
    me().game = G;
    uiLevel = statLevel = p.level;
    undoStack = []; redoStack = []; hint = null; hintSeen = null; hl = { region: [], cells: [], target: -1, wrong: [] };
    showErrors = false; notesMode = false; setPause(false);
    sel = G.values.findIndex((v) => !v); if (sel < 0) sel = 40;
    hideToast();
    renderAll();
    save();
  }
  // Deshacer/rehacer y la pista ya contada viajan dentro de la partida guardada: así no se pierden al salir del addon
  function syncHistory() {
    if (!G || G.done) return;
    G.undo = undoStack.slice(-UNDO_MAX); G.redo = redoStack.slice(-UNDO_MAX); G.hintSeen = hintSeen;
  }
  // Al cargar: las partidas antiguas no traen nada; si algo no cuadra se empieza sin historial (mejor que deshacer mal)
  function restoreHistory() {
    const n = G.values.length;
    const okPatch = (p) => Array.isArray(p) && p.length > 0 && p.every((e) => Array.isArray(e) && e.length === 5 && e.every(Number.isInteger) && e[0] >= 0 && e[0] < n);
    const okStack = (a) => Array.isArray(a) && a.every(okPatch);
    undoStack = okStack(G.undo) ? G.undo.slice(-UNDO_MAX) : [];
    redoStack = okStack(G.redo) ? G.redo.slice(-UNDO_MAX) : [];
    const hs = G.hintSeen;
    hintSeen = hs && typeof hs.key === 'string' && Number.isInteger(hs.step) && hs.data && typeof hs.data === 'object' ? hs : null;
  }
  const hasProgress = () => G && !G.done && (G.time > 20 || G.values.some((v, i) => v && !given[i]));

  // ── Generators (Web Workers, with an in-page fallback) ──────────────────────────────────────────────
  function inlineWorker() {
    const w = { onmessage: null, job: null };
    w.postMessage = (m) => {
      if (m.type === 'cancel') { w.job = null; return; }
      const job = { id: m.id, it: E.generate(m.level, m.seed >>> 0), slice: Math.min(m.slice || 30, 30), rest: Math.max(m.rest || 0, 15) };
      w.job = job;
      const run = () => {
        if (w.job !== job) return;
        const t0 = Date.now(); let r = null;
        try {
          while (Date.now() - t0 < job.slice) {
            r = job.it.next();
            if (r.done) { w.job = null; w.onmessage && w.onmessage({ data: { type: 'done', id: job.id, result: r.value } }); return; }
          }
        } catch (err) { // como en worker.js: un fallo del generador llega como mensaje, no deja «Generando…» colgado
          w.job = null; w.onmessage && w.onmessage({ data: { type: 'error', id: job.id, message: String((err && err.message) || err) } }); return;
        }
        w.onmessage && w.onmessage({ data: { type: 'progress', id: job.id, info: r && r.value } });
        setTimeout(run, job.rest);
      };
      setTimeout(run, 0);
    };
    return w;
  }
  // Si worker.js no llega a cargar (falta el archivo, lo bloquea el navegador…) el Worker solo avisa con un evento
  // error: entonces se pasa al modo en la página y se repite el trabajo en marcha, en vez de quedarse «Generando…».
  function makeWorker() {
    let impl;
    try { impl = new Worker('worker.js'); } catch (_) { return inlineWorker(); }
    const w = { onmessage: null, pending: null };
    const relay = (e) => {
      const m = e.data;
      if (w.pending && m && m.id === w.pending.id && m.type !== 'progress') w.pending = null;
      if (w.onmessage) w.onmessage(e);
    };
    impl.onmessage = relay;
    impl.onerror = (ev) => {
      if (ev && ev.preventDefault) ev.preventDefault();
      console.warn('[' + ID + '] worker.js no disponible, se genera en la página', (ev && ev.message) || '');
      try { impl.terminate(); } catch (_) {}
      impl = inlineWorker(); impl.onmessage = relay;
      if (w.pending) impl.postMessage(w.pending);
    };
    w.postMessage = (m) => { w.pending = m.type === 'generate' ? m : null; impl.postMessage(m); };
    return w;
  }
  const fg = makeWorker(), bg = makeWorker();
  let fgJob = 0, bgJob = 0, bgLevel = 0;
  const randomSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { return (Math.random() * 4294967296) >>> 0; } };

  fg.onmessage = (e) => {
    const m = e.data;
    if (m.id !== fgJob) return;
    if (m.type === 'progress') { $('genSub').textContent = t('attempt', { n: ((m.info && m.info.attempt) || 0) + 1 }); return; }
    fgJob = 0; showGen(false);
    if (m.type === 'done') startGame(m.result);
    else { console.error('[' + ID + '] error del generador:', m.message); showToast(t('genError'), null, null, 'alert'); }
  };
  bg.onmessage = (e) => {
    const m = e.data;
    if (m.id !== bgJob || m.type === 'progress') return;
    bgJob = 0;
    if (m.type === 'done' && DB) { DB.pool[bgLevel] = (DB.pool[bgLevel] || []).concat([m.result]).slice(-poolTarget(bgLevel)); save(); }
    setTimeout(refill, 800);
  };
  function refill() {
    if (!DB || bgJob || document.visibilityState === 'hidden') return;
    const order = [uiLevel, 1, 2, 3, 4, 5, 6, 7, 8];
    const l = order.find((x) => (DB.pool[x] || []).length < poolTarget(x));
    if (!l) return;
    bgLevel = l; bgJob = Date.now() + Math.random();
    bg.postMessage({ type: 'generate', id: bgJob, level: l, seed: randomSeed(), slice: 40, rest: 60 });
  }
  function showGen(on, level) {
    busy = on;
    $('genCover').hidden = !on;
    if (on) { $('genTitle').textContent = t('searching', { lv: lvName(level) }); $('genSub').textContent = ''; }
    renderTools();
  }
  function go(level, seed) {
    if (!DB) return; // aún cargando el almacén: no hay reserva ni partida donde guardar
    closeDrawer();
    MENU.hide();
    if (seed === undefined && DB.pool[level] && DB.pool[level].length) {
      const p = DB.pool[level].shift();
      save();
      startGame(p);
      refill();
      return;
    }
    fgJob = Date.now() + Math.random();
    showGen(true, level);
    fg.postMessage({ type: 'generate', id: fgJob, level, seed: seed === undefined ? randomSeed() : seed, slice: 60, rest: 0 });
  }
  // Diálogos: el foco entra al abrir (Tab no se escapa, ver keydown) y vuelve adonde estaba al cerrar
  let dlgReturn = null;
  function openDlg(id, focusId) {
    const o = $(id); if (o.classList.contains('show')) return;
    dlgReturn = document.activeElement;
    o.classList.add('show');
    $(focusId).focus();
  }
  function closeDlg(id) {
    const o = $(id); if (!o.classList.contains('show')) return;
    o.classList.remove('show');
    const r = dlgReturn; dlgReturn = null;
    if (r && r !== document.body && r.isConnected && !r.disabled && typeof r.focus === 'function') r.focus();
    else $('board').focus({ preventScroll: true });
  }
  let pendingNew = null;
  function requestNew(level, seed) {
    if (hasProgress()) { pendingNew = [level, seed]; openDlg('confirmDlg', 'confirmNo'); return; }
    go(level, seed);
  }
  $('confirmYes').onclick = () => { closeDlg('confirmDlg'); if (pendingNew) go(pendingNew[0], pendingNew[1]); pendingNew = null; };
  $('confirmNo').onclick = () => { closeDlg('confirmDlg'); pendingNew = null; };
  // si se cancela y no hay otra partida, el tablero vacío no sirve de nada: de vuelta al menú
  $('genCancel').onclick = () => { fg.postMessage({ type: 'cancel' }); fgJob = 0; showGen(false); if (!MENU.isOpen() && (!G || G.done)) MENU.open('new'); else if (!MENU.isOpen()) setPause(false); };

  // ── Board ───────────────────────────────────────────────────────────────────────────────────────────
  const board = $('board'), cells = [];
  let row = null;
  for (let i = 0; i < 81; i++) {
    // filas con role=row (display: contents) para que sea una cuadrícula accesible sin cambiar el diseño
    if (i % 9 === 0) { row = document.createElement('div'); row.className = 'brow'; row.setAttribute('role', 'row'); board.appendChild(row); }
    const d = document.createElement('div');
    d.id = 'c' + i; d.setAttribute('role', 'gridcell');
    d.addEventListener('pointerdown', () => { sel = i; renderBoard(); });
    row.appendChild(d); cells.push(d);
  }
  const pad = $('pad'), padBtns = [];
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement('button');
    b.className = 'num'; b.innerHTML = `<b>${n}</b><small></small>`;
    b.onclick = () => { if (b._lp) { b._lp = false; return; } input(n, false); };   // tras una pulsación larga, sin clic
    holdForNote(b, n);
    pad.appendChild(b); padBtns.push(b);
  }
  // Pulsación larga (~450 ms, dedo o ratón) en un número del teclado = poner/quitar esa nota sin pasar al modo
  // notas. Se avisa al reconocerla (destello + vibración corta si la hay) y el clic que llega al soltar se ignora.
  const HOLD_MS = 450, HOLD_SLOP = 10;
  function holdForNote(b, n) {
    let timer = 0, x0 = 0, y0 = 0, pid = null;
    const stop = () => { clearTimeout(timer); timer = 0; pid = null; };
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      b._lp = false; stop();
      pid = e.pointerId; x0 = e.clientX; y0 = e.clientY;
      timer = setTimeout(() => {
        timer = 0;
        b._lp = true;
        b.classList.remove('lp'); void b.offsetWidth; b.classList.add('lp');
        setTimeout(() => b.classList.remove('lp'), 320);
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
        input(n, true);
      }, HOLD_MS);
    });
    // si el dedo se desliza (o sale del botón) no es una pulsación larga
    b.addEventListener('pointermove', (e) => { if (timer && e.pointerId === pid && Math.hypot(e.clientX - x0, e.clientY - y0) > HOLD_SLOP) stop(); });
    b.addEventListener('pointerup', () => { stop(); if (b._lp) setTimeout(() => { b._lp = false; }, 400); });   // el clic llega antes
    b.addEventListener('pointercancel', () => { stop(); b._lp = false; });
    b.addEventListener('pointerleave', () => { if (timer) stop(); if (b._lp) setTimeout(() => { b._lp = false; }, 400); });
    b.addEventListener('contextmenu', (e) => e.preventDefault());   // sin menú del sistema al mantener pulsado
  }

  function isBad(i) {
    if (!G || given[i] || !G.values[i]) return false;
    if (hl.wrong.includes(i)) return true;
    if (settings().errMode === 'strict' || showErrors) return G.values[i] !== sol[i];
    return false;
  }
  function renderBoard() {
    const S = settings();
    const v = G ? G.values : new Array(81).fill(0);
    const selV = v[sel] || 0;
    for (let i = 0; i < 81; i++) {
      const r = (i / 9) | 0, c = i % 9;
      let cls = 'cell' + (c === 3 || c === 6 ? ' c' + c : '') + (r === 3 || r === 6 ? ' r' + r : '');
      if (G) {
        if (given[i]) cls += ' given'; else if (v[i]) cls += ' user';
        if (S.peers && i !== sel && E.SEES[sel * 81 + i]) cls += ' peer';
        if (S.same && selV && v[i] === selV && i !== sel) cls += ' same';
        if (hl.region.includes(i) || hl.cells.includes(i)) cls += ' hint';
        if (hl.target === i) cls += ' hint-cell';
        if (i === sel && !G.done) cls += ' sel';
        if (isBad(i)) cls += ' bad';
        if (i === popCell) cls += ' pop';
      }
      const el = cells[i];
      if (el.className !== cls) el.className = cls;
      // lector de pantalla: fila, columna, valor o «vacía», notas; dadas = solo lectura
      let al = t('cellAria', { r: r + 1, c: c + 1, v: G && v[i] ? String(v[i]) : t('cellEmpty') });
      const ns = []; if (G && !v[i]) for (let n = 1; n <= 9; n++) if (G.notes[i] & bit(n)) ns.push(n);
      if (ns.length) al += ', ' + t('cellNotes', { n: ns.join(' ') });
      if (cls.includes(' bad')) al += ', ' + t('cellWrong');
      if (el._al !== al) { el.setAttribute('aria-label', al); el._al = al; }
      const isSel = i === sel, ro = !!given[i];
      if (el._as !== isSel) { el.setAttribute('aria-selected', String(isSel)); el._as = isSel; }
      if (el._ro !== ro) { el.setAttribute('aria-readonly', String(ro)); el._ro = ro; }
      let html = '';
      if (G && v[i]) html = String(v[i]);
      else if (G && G.notes[i]) {
        html = '<div class="notes">';
        for (let n = 1; n <= 9; n++) html += `<span${S.same && n === selV ? ' class="hl"' : ''}>${G.notes[i] & bit(n) ? n : ''}</span>`;
        html += '</div>';
      }
      if (el._h !== html) { el.innerHTML = html; el._h = html; }
    }
    popCell = -1;
    board.setAttribute('aria-activedescendant', 'c' + sel);
    // number pad
    const cnt = new Array(10).fill(0);
    for (let i = 0; i < 81; i++) if (v[i]) cnt[v[i]]++;
    padBtns.forEach((b, k) => {
      const n = k + 1, left = 9 - cnt[n];
      b.querySelector('small').textContent = left > 0 ? left : '✓';
      b.classList.toggle('done', left <= 0);
      b.classList.toggle('on', !!G && n === selV);
    });
    pad.classList.toggle('notes-mode', notesMode);
    renderInfo();
  }
  function renderInfo() {
    const strict = settings().errMode === 'strict';
    $('errPill').hidden = !strict;
    $('infoErrRow').hidden = !strict;
    $('timerPill').style.visibility = settings().timer ? 'visible' : 'hidden';
    $('errsLbl').textContent = tn('errorsShort', G ? G.errors : 0);
    if (!G) return;
    $('stLvl').textContent = lvName(G.level);
    $('time').textContent = fmtTime(G.time);
    $('errs').textContent = G.errors;
    $('infoLvl').textContent = lvName(G.level);
    $('infoGiven').textContent = G.clues;
    $('infoTech').textContent = techName(G.tech);
    $('infoErr').textContent = G.errors;
    $('infoHints').textContent = G.hints;
    $('code').textContent = G.code;
    let ok = 0, empty = 0;
    for (let i = 0; i < 81; i++) if (!given[i]) { empty++; if (G.values[i] === sol[i]) ok++; }
    const pct = empty ? Math.round((ok / empty) * 100) : 0;
    $('infoPct').textContent = pct + ' %';
    $('pctBar').style.width = pct + '%';
  }
  function renderTools() {
    const off = !G || G.done || busy;
    $('notesBtn').classList.toggle('on', notesMode); $('notesBtn').setAttribute('aria-pressed', String(notesMode));
    $('undoBtn').disabled = off || !undoStack.length;
    $('redoBtn').disabled = off || !redoStack.length;
    ['notesBtn', 'autoBtn', 'eraseBtn', 'hintBtn'].forEach((id) => { $(id).disabled = off; });
    $('pauseBtn').disabled = off;
    $('pauseBtn').innerHTML = `<svg class="i"><use href="#i-${paused ? 'play' : 'pause'}"/></svg>`;
  }
  function renderLevels() {
    document.querySelectorAll('#levels .lvl').forEach((b, k) => { b.classList.toggle('on', k + 1 === uiLevel); b.setAttribute('aria-pressed', String(k + 1 === uiLevel)); });
  }
  function renderStats() {
    document.querySelectorAll('#statTabs button').forEach((b, k) => { b.classList.toggle('on', k + 1 === statLevel); b.setAttribute('aria-pressed', String(k + 1 === statLevel)); });
    const s = statsOf(statLevel);
    $('stPlayed').textContent = s.played;
    $('stWon').textContent = s.won;
    $('stBest').textContent = s.best ? fmtTime(s.best) : t('empty');
    $('stAvg').textContent = s.won ? fmtTime(s.total / s.won) : t('empty');
    const u = me();
    let wins = 0; for (const l in u.stats) wins += u.stats[l].won || 0;
    const days = streakDays();
    $('userSub').textContent = t('streakLine', { d: daysText(days), w: tn('wonN', wins) });
  }
  function renderSettings() {
    const S = settings();
    document.querySelectorAll('.sw').forEach((s) => { s.classList.toggle('on', !!S[s.dataset.k]); s.setAttribute('aria-checked', String(!!S[s.dataset.k])); });
    const seg = (sel, v) => document.querySelectorAll(sel).forEach((b) => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
    seg('#errMode button', S.errMode); seg('#themeSeg button', S.theme); seg('#soundSeg button', S.sound);
  }
  function renderUser() {
    const name = USER.name || t('appName');
    $('userName').textContent = name;
    const av = $('avatar');
    av.style.background = USER.color || '';
    if (USER.photo && USER.id) av.innerHTML = `<img alt="" src="/api/users/${encodeURIComponent(USER.id)}/avatar">`;
    else av.textContent = (name.trim()[0] || '?').toUpperCase();
  }
  function renderAll() { renderBoard(); renderTools(); renderLevels(); renderStats(); renderSettings(); }

  // ── Editing ─────────────────────────────────────────────────────────────────────────────────────────
  function change(patch, i, v, n) {
    if (G.values[i] === v && G.notes[i] === n) return;
    patch.push([i, G.values[i], G.notes[i], v, n]);
    G.values[i] = v; G.notes[i] = n;
  }
  function commit(patch) {
    if (!patch.length) return false;
    undoStack.push(patch); if (undoStack.length > UNDO_MAX) undoStack.shift();
    // «Jugadas» cuenta al primer cambio, no al abrir: volver a entrar tras ganar ya no suma una partida
    if (G.counted === false) { G.counted = true; statsOf(G.level).played++; renderStats(); }
    redoStack = [];
    showErrors = false; hl.wrong = [];
    renderBoard(); renderTools(); save();
    return true;
  }
  function canEdit() { return G && !G.done && !paused && !busy; }
  function placeDigit(patch, i, n) {
    change(patch, i, n, 0);
    if (n && settings().autoclean) for (const p of E.PEERS[i]) if (G.notes[p] & bit(n)) change(patch, p, G.values[p], G.notes[p] & ~bit(n));
  }
  function input(n, forceNote) {
    if (!canEdit() || given[sel]) return;
    clearHint();
    const patch = [];
    if (forceNote || notesMode) {
      if (G.values[sel]) return;
      change(patch, sel, 0, G.notes[sel] ^ bit(n));
      if (commit(patch)) snd('note');
      return;
    }
    const nv = G.values[sel] === n ? 0 : n;
    placeDigit(patch, sel, nv);
    const wrong = nv && settings().errMode === 'strict' && nv !== sol[sel];
    if (wrong) G.errors++;
    if (nv) popCell = sel;
    if (commit(patch)) {
      if (!nv) snd('erase');
      else if (wrong) { snd('error'); SFX.shake(cells[sel]); }
      else if (!unitsDone(sel)) snd('tap');
      checkComplete();
    }
  }
  /** A row, column or box just filled with nine different digits: it lights up from the cell outwards.
   *  (Not when the whole board is solved: the win has its own wave.) Returns true if something lit up. */
  function unitsDone(i) {
    if (G.values.every((v, k) => v === sol[k])) return true;
    const full = E.UNITS.filter((u) => u.includes(i) && new Set(u.map((k) => G.values[k]).filter(Boolean)).size === 9);
    if (!full.length) return false;
    const delay = new Map();
    for (const u of full) u.forEach((k, pos) => { const d = Math.abs(pos - u.indexOf(i)) * 40; delay.set(k, Math.min(delay.has(k) ? delay.get(k) : 1e9, d)); });
    SFX.sweep([...delay].map(([k, d]) => [cells[k], d]));
    snd('unit', { n: full.length });
    return true;
  }
  function erase() {
    if (!canEdit() || given[sel]) return;
    clearHint();
    const patch = []; change(patch, sel, 0, 0); if (commit(patch)) snd('erase');
  }
  function autoNotes() {
    if (!canEdit()) return;
    clearHint();
    const patch = [];
    for (let i = 0; i < 81; i++) {
      if (G.values[i]) continue;
      let m = 511;
      for (const p of E.PEERS[i]) if (G.values[p]) m &= ~bit(G.values[p]);
      change(patch, i, 0, m);
    }
    if (commit(patch)) snd('note');
  }
  function undo() {
    if (!canEdit() || !undoStack.length) return;
    clearHint();
    const p = undoStack.pop();
    for (let k = p.length - 1; k >= 0; k--) { const [i, ov, on] = p[k]; G.values[i] = ov; G.notes[i] = on; }
    redoStack.push(p); sel = p[0][0];
    renderBoard(); renderTools(); save(); snd('erase');
  }
  function redo() {
    if (!canEdit() || !redoStack.length) return;
    clearHint();
    const p = redoStack.pop();
    for (const [i, , , nv, nn] of p) { G.values[i] = nv; G.notes[i] = nn; }
    undoStack.push(p); sel = p[0][0];
    renderBoard(); renderTools(); save(); snd('tap');
    checkComplete(); // rehacer la última jugada también termina el tablero
  }
  function checkComplete() {
    if (G.values.some((v) => !v)) return;
    if (G.values.every((v, i) => v === sol[i])) { win(); return; }
    snd('error');
    if (settings().errMode !== 'strict') showToast(t('fullWrong'), t('showErrors'), () => { showErrors = true; renderBoard(); hideToast(); }, 'alert');
  }

  // ── Hints: zone → technique → digit ─────────────────────────────────────────────────────────────────
  function clearHint() {
    if (!hint && !hl.region.length && !hl.cells.length && hl.target < 0) return;
    hint = null; hl.region = []; hl.cells = []; hl.target = -1;
    if (toastKind === 'hint') hideToast();
    renderBoard();
  }
  // One hint = one board position: asking again on the same position shows the same step and is not
  // counted again; the steps of a hint («Más ayuda») are part of that same hint (see hintSeen).
  function hintPress() {
    if (!canEdit()) return;
    const key = G.values.join('');
    if (!hint || hint.key !== key) {
      const seen = hintSeen && hintSeen.key === key ? hintSeen : null; // same position: same hint, same step
      hint = { key, step: seen ? seen.step : 0, data: seen ? seen.data : E.hint(Int8Array.from(G.values), Int8Array.from(sol)) };
    }
    showHintStep();
  }
  function nextHint() { if (hint) { hint.step++; showHintStep(); } }
  function showHintStep() {
    const d = hint.data;
    hl.region = []; hl.cells = []; hl.target = -1; hl.wrong = [];
    if (!d) { hint = null; showToast(t('hintNone'), null, null, 'hint'); renderBoard(); return; }
    if (!hintSeen || hintSeen.key !== hint.key) G.hints++;
    hintSeen = { key: hint.key, step: hint.step, data: d };
    snd('hint');
    if (d.wrong) {
      hl.wrong = d.wrong.slice();
      showToast(tn('hintWrong', d.wrong.length), t('removeThem'), () => {
        const patch = []; for (const i of d.wrong) change(patch, i, 0, 0);
        hint = null; commit(patch); hideToast();
      }, 'hint');
    } else if (hint.step === 0) {
      hl.region = d.region.slice();
      showToast(t('hintRegion'), t('moreHelp'), nextHint, 'hint');
    } else if (hint.step === 1) {
      hl.cells = d.techCells.slice(); hl.target = d.cell;
      showToast(techLine(d.tech), t('moreHelp'), nextHint, 'hint');
    } else {
      sel = d.cell;
      const patch = []; placeDigit(patch, d.cell, d.digit); popCell = d.cell;
      hint = null;
      showToast(t('hintPlace', { d: d.digit }), null, null, 'hint');
      if (commit(patch)) checkComplete();
      return;
    }
    renderBoard(); renderInfo(); save();
  }

  // ── Toast ───────────────────────────────────────────────────────────────────────────────────────────
  let toastTimer = null, toastKind = '';
  function showToast(text, btnText, onBtn, kind) {
    toastKind = kind || '';
    $('toastTxt').textContent = text;
    // región aria-live siempre presente (el aviso visible está en display:none al cerrarse y no se anunciaría)
    const live = $('liveMsg'); live.textContent = ''; setTimeout(() => { live.textContent = text; }, 50);
    const b = $('toastBtn');
    b.hidden = !btnText; b.textContent = btnText || ''; b.onclick = onBtn || null;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    if (!btnText) toastTimer = setTimeout(hideToast, 4000);
  }
  function hideToast() { $('toast').classList.remove('show'); toastKind = ''; }

  // ── Pause, timer, win ───────────────────────────────────────────────────────────────────────────────
  function setPause(p) {
    paused = !!p && !!G && !G.done;
    $('pauseCover').hidden = !paused;
    renderTools();
    if (paused) save(true);
  }
  setInterval(() => {
    if (!G || G.done || paused || busy || document.visibilityState !== 'visible' || $('winDlg').classList.contains('show')) return;
    G.time++;
    $('time').textContent = fmtTime(G.time);
    if (G.time % 15 === 0) save();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (G && !G.done && !busy) setPause(true); save(true); }
    else refill();
  });
  window.addEventListener('pagehide', () => doSave());

  const today = (off) => { const d = new Date(); d.setDate(d.getDate() - (off || 0)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function streakDays() { const s = me().streak; return s.last === today() || s.last === today(1) ? s.days : 0; }
  function win() {
    G.done = true;
    const s = statsOf(G.level);
    if (G.counted === false) { G.counted = true; s.played++; }
    s.won++; s.total += G.time;
    const record = G.hints === 0 && (!s.best || G.time < s.best); // records only without hints
    if (record) s.best = G.time;
    const st = me().streak;
    if (st.last !== today()) { st.days = st.last === today(1) ? st.days + 1 : 1; st.last = today(); }
    me().game = null;
    hideToast(); clearHint();
    renderAll();
    save(true);
    $('winLvl').textContent = lvName(G.level) + ' · ' + techName(G.tech);
    $('winRec').hidden = !record; // record ya exige 0 pistas: la primera victoria limpia también lo anuncia
    $('winTime').textContent = fmtTime(G.time);
    $('winErrBox').hidden = settings().errMode !== 'strict';
    $('winErr').textContent = G.errors;
    $('winHints').textContent = G.hints;
    $('winStreak').textContent = daysText(st.days);
    // a diagonal wave across the board with the fanfare, then the result
    const wave = SFX.sweep(cells.map((el, i) => [el, (((i / 9) | 0) + (i % 9)) * 40]), { scale: 1.08 });
    snd('win');
    setTimeout(() => openDlg('winDlg', 'winAgain'), Math.max(350, wave - 150));
  }
  $('winAgain').onclick = () => { closeDlg('winDlg'); go(G.level); };
  $('winLevel').onclick = () => { closeDlg('winDlg'); MENU.open('new'); };
  $('winClose').onclick = () => closeDlg('winDlg');

  // ── Side panel controls ─────────────────────────────────────────────────────────────────────────────
  function buildLevels() {
    const box = $('levels'), tabs = $('statTabs');
    for (let l = 1; l <= 8; l++) {
      const b = document.createElement('button');
      b.className = 'lvl';
      b.innerHTML = `<span class="n"></span><span class="dots">${Array.from({ length: 8 }, (_, j) => `<i class="${j < l ? 'f' : ''}"></i>`).join('')}</span>`;
      b.querySelector('.n').textContent = lvName(l);
      b.title = lvName(l);
      b.onclick = () => { uiLevel = statLevel = l; settings().level = l; renderLevels(); renderStats(); save(); };
      box.appendChild(b);
      const tb = document.createElement('button');
      tb.textContent = lvName(l);
      tb.onclick = () => { statLevel = l; renderStats(); };
      tabs.appendChild(tb);
    }
  }
  $('genBtn').onclick = () => requestNew(uiLevel);
  $('codeBtn').onclick = () => { const f = $('codeForm'); f.hidden = !f.hidden; $('codeErr').hidden = true; if (!f.hidden) $('codeInput').focus(); };
  $('codeForm').onsubmit = (e) => {
    e.preventDefault();
    const d = E.decodeCode($('codeInput').value);
    // un código de otra versión del motor daría otro tablero: se avisa en vez de jugarlo
    if (!d || !d.current) { $('codeErr').textContent = t(d ? 'codeOld' : 'codeInvalid'); $('codeErr').hidden = false; return; }
    $('codeErr').hidden = true; $('codeForm').hidden = true; $('codeInput').value = '';
    uiLevel = statLevel = d.level; renderLevels(); renderStats();
    requestNew(d.level, d.seed);
  };
  $('copyBtn').onclick = async () => {
    if (!G) return;
    let ok = false;
    try { await navigator.clipboard.writeText(G.code); ok = true; } catch (_) {
      const ta = document.createElement('textarea'); ta.value = G.code; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (__) {} ta.remove();
    }
    if (ok) showToast(t('copied') + ': ' + G.code);
  };
  document.querySelectorAll('.sec-h').forEach((h) => { h.onclick = () => h.parentElement.classList.toggle('closed'); });
  document.querySelectorAll('.sw').forEach((s) => { s.onclick = () => { const S = settings(); S[s.dataset.k] = !S[s.dataset.k]; renderSettings(); renderBoard(); save(); }; });
  document.querySelectorAll('#errMode button').forEach((b) => { b.onclick = () => { settings().errMode = b.dataset.v; renderSettings(); renderBoard(); save(); }; });
  document.querySelectorAll('#themeSeg button').forEach((b) => { b.onclick = () => { settings().theme = b.dataset.v; renderSettings(); applyTheme(); save(); }; });
  document.querySelectorAll('#soundSeg button').forEach((b) => { b.onclick = () => { settings().sound = b.dataset.v; SFX.setLevel(b.dataset.v); renderSettings(); save(); snd('tap'); }; });
  const openDrawer = () => $('app').classList.add('drawer');
  const closeDrawer = () => $('app').classList.remove('drawer');
  $('menuBtn').onclick = openDrawer;
  $('drawerClose').onclick = closeDrawer;
  $('main').addEventListener('pointerdown', (e) => { if (!e.target.closest('#menuBtn')) closeDrawer(); });

  // ── Tools & keyboard ────────────────────────────────────────────────────────────────────────────────
  $('notesBtn').onclick = () => { notesMode = !notesMode; renderBoard(); renderTools(); };
  $('autoBtn').onclick = autoNotes;
  $('eraseBtn').onclick = erase;
  $('undoBtn').onclick = undo;
  $('redoBtn').onclick = redo;
  $('hintBtn').onclick = hintPress;
  $('pauseBtn').onclick = () => setPause(!paused);
  $('resumeBtn').onclick = () => setPause(false);
  document.addEventListener('pointerdown', (e) => {
    if (toastKind === 'hint' && !e.target.closest('#toast, #hintBtn, .cell')) clearHint();
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'Escape') {
      if ($('confirmDlg').classList.contains('show')) $('confirmNo').click();
      else if ($('winDlg').classList.contains('show')) $('winClose').click();
      else { hideToast(); clearHint(); closeDrawer(); }
      return;
    }
    const od = document.querySelector('.overlay.show');
    if (od) {
      // con un diálogo abierto, Tab da la vuelta dentro de él; el resto de teclas no llega al tablero
      if (e.key === 'Tab') {
        const f = [...od.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent);
        if (f.length) {
          const k = f.indexOf(document.activeElement);
          e.preventDefault();
          f[e.shiftKey ? (k <= 0 ? f.length - 1 : k - 1) : (k < 0 || k === f.length - 1 ? 0 : k + 1)].focus();
        }
      }
      return;
    }
    // El número sale de e.key si es un dígito (en AZERTY hace falta Mayús para escribirlo) y si no, de la tecla física.
    // Nota = Mayús solo si la tecla no da ya un dígito (QWERTY: Mayús+1 = «!»), o Alt+número en cualquier teclado.
    const kd = /^[1-9]$/.test(e.key) ? e.key : null;
    const cd = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
    const dg = kd || (cd && cd[1]);
    if (dg && !e.ctrlKey && !e.metaKey) { e.preventDefault(); input(+dg, e.altKey || (e.shiftKey && !kd)); return; }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const mv = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }[k];
    if (mv) {
      e.preventDefault();
      const r = (sel / 9) | 0, c = sel % 9;
      sel = ((r + mv[0] + 9) % 9) * 9 + ((c + mv[1] + 9) % 9);
      renderBoard();
    } else if (k === 'backspace' || k === 'delete' || k === '0') { e.preventDefault(); erase(); }
    else if (k === 'n' || e.code === 'KeyN') { notesMode = !notesMode; renderBoard(); renderTools(); }
    else if (k === 'p' || k === ' ') { e.preventDefault(); if (G && !G.done) setPause(!paused); }
    else if (k === 'h') hintPress();
  });

  // ── Menú Classic Games (menu.js): portada, nueva partida, estadísticas, ajustes y cómo se juega ─────────
  const MENU = window.ClassicMenu;
  // técnicas que caracterizan cada nivel (las del motor, con sus nombres ya traducidos)
  const LV_TECH = [['full_house', 'hidden_single_box'], ['hidden_single_line', 'naked_single'], ['naked_pair', 'naked_triple'], ['hidden_pair', 'hidden_triple'],
    ['x_wing', 'xy_wing', 'swordfish'], ['skyscraper', 'two_string_kite', 'w_wing'], ['x_chain', 'xy_chain'], ['cell_forcing', 'forcing_net']];
  function mountMenu() {
    MENU.mount({
      lang, t, infoId: 'infoLvl', startBtn: '#genBtn', cols: 4, rows: true,
      levels: t('lv').map((name, i) => ({ name, art: MENU.ART.bars(i + 1, 8), desc: LV_TECH[i].map(techName).join(' · ') })),
      now: [{ node: $('errMode').closest('.opt') }],
      saved: () => (G && !G.done ? [lvName(G.level), fmtTime(G.time), $('infoPct').textContent].join(' · ') : ''),
      stats: () => ({ head: [t('played'), t('won'), t('best'), t('avg')],
        rows: t('lv').map((_, i) => { const s = statsOf(i + 1); return [s.played, s.won, s.best ? fmtTime(s.best) : t('empty'), s.won ? fmtTime(s.total / s.won) : t('empty')]; }) }),
      pause: () => { if (busy) $('genCancel').onclick(); hideToast(); clearHint(); setPause(true); },
      resume: () => { setPause(false); $('board').focus({ preventScroll: true }); },
    });
  }

  // ── Start ───────────────────────────────────────────────────────────────────────────────────────────
  async function init() {
    applyTexts();
    buildLevels();
    renderBoard(); renderTools();
    await Promise.all([loadUser(), loadDB()]);
    $('storeNote').hidden = storeMode !== 'local';
    SFX.init({ level: settings().sound });
    applyTheme();
    renderUser();
    uiLevel = statLevel = settings().level;
    const saved = me().game;
    if (saved && !saved.done && saved.puzzle && saved.solution && Array.isArray(saved.values)) {
      G = saved; derive(); restoreHistory();
      G.notes = Array.isArray(G.notes) ? G.notes : new Array(81).fill(0);
      uiLevel = statLevel = G.level;
      sel = G.values.findIndex((v, i) => !v && !given[i]); if (sel < 0) sel = 40;
      renderAll();
    } else {
      renderAll(); // sin partida a medias no se crea ninguna: se elige en el menú
    }
    mountMenu();
    MENU.open();
    setTimeout(refill, 1500);
  }
  init();
})();
