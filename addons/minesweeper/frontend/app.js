/* Minesweeper addon for Offlined — the panel. MIT licence. */
(function () {
  'use strict';

  const ID = 'minesweeper';
  const E = window.MinesEngine;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  // ── Language ────────────────────────────────────────────────────────────────────────────────────────
  const I18N = window.MINES_I18N;
  let lang = (params.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!I18N[lang]) lang = 'en';
  const plural = (() => { try { return new Intl.PluralRules(lang); } catch (_) { return null; } })();
  const t = (k, vars) => {
    let s = I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.en[k];
    // textos con número: {one, few, many, other…} elegidos con las reglas de plural del idioma (árabe y ruso
    // tienen varias formas); «zero» sirve también para el 0 en idiomas donde la regla lo junta con el 1
    if (s && typeof s === 'object' && !Array.isArray(s)) {
      const n = Number(vars && vars.n);
      s = (n === 0 && s.zero) || s[plural ? plural.select(n) : n === 1 ? 'one' : 'other'] || s.other;
    }
    if (vars && typeof s === 'string') for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  };
  const lvName = (l) => t('lv')[l - 1];
  document.documentElement.lang = lang;
  if (lang === 'ar') document.documentElement.dir = 'rtl';
  function applyTexts() {
    document.title = t('appName');
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tt]').forEach((el) => { el.title = t(el.dataset.tt); el.setAttribute('aria-label', t(el.dataset.tt)); });
    // tools keep a name when their label is hidden in narrow windows: tooltip + screen readers
    document.querySelectorAll('.tool').forEach((b) => { const l = b.querySelector('.l[data-t]'); if (l && !b.dataset.tt) { b.title = l.textContent; b.setAttribute('aria-label', l.textContent); } });
    // los interruptores toman el nombre del texto de su fila
    document.querySelectorAll('.sw').forEach((s) => { const l = s.parentElement.querySelector('span[data-t]'); if (l) s.setAttribute('aria-label', l.textContent); });
  }
  const fmtTime = (s) => {
    s = Math.max(0, s | 0);
    const h = (s / 3600) | 0, m = ((s % 3600) / 60) | 0, x = s % 60;
    const mm = String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0');
    return h ? h + ':' + mm : mm;
  };

  // ── Theme ───────────────────────────────────────────────────────────────────────────────────────────
  let DB = null, storeMode = 'offlined', saveTimer = null;
  let offlinedTheme = params.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function applyTheme() {
    const pref = DB ? settings().theme : 'auto';
    document.documentElement.dataset.theme = pref === 'auto' ? offlinedTheme : pref;
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin) return;   // solo Offlined (mismo origen) puede cambiar el tema
    if (e.data && e.data.type === 'theme' && (e.data.value === 'light' || e.data.value === 'dark')) { offlinedTheme = e.data.value; applyTheme(); }
  });
  applyTheme();

  // ── Storage ─────────────────────────────────────────────────────────────────────────────────────────
  const DEFAULTS = { noGuess: true, chord: true, colorNums: false, timer: true, sound: 'soft', theme: 'auto', level: 1 };
  // sounds and effects (engine/puzzle-fx.js)
  const SFX = window.PuzzleFX;
  const snd = (name, opts) => { try { SFX.play(name, opts); } catch (_) {} };
  async function loadDB() {
    try {
      const r = await fetch(`/api/addons/${ID}/storage`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      DB = (await r.json()).data;
    } catch (_) {
      storeMode = 'local';
      try { DB = JSON.parse(localStorage.getItem('ofl_mines') || '{}'); } catch (__) { DB = {}; }
    }
    if (!DB || typeof DB !== 'object') DB = {};
    DB.v = 1;
    DB.users = DB.users && typeof DB.users === 'object' ? DB.users : {};
  }
  function save(now) { clearTimeout(saveTimer); saveTimer = setTimeout(doSave, now ? 0 : 700); }
  // Si un guardado falla se avisa una sola vez (hasta que vuelva a ir bien) y se reintenta más tarde
  let saveWarned = false, saveRetryMs = 5000;
  function saveFailed(retry) {
    if (!saveWarned) { saveWarned = true; showToast(t('saveFailed')); }
    if (!retry) return;
    clearTimeout(saveTimer); saveTimer = setTimeout(doSave, saveRetryMs);
    saveRetryMs = Math.min(60000, saveRetryMs * 2);
  }
  function saveOk() { saveWarned = false; saveRetryMs = 5000; }
  function doSave() {
    if (!DB) return;
    if (storeMode === 'local') {
      // sin reintento: el almacén del navegador lleno no se arregla solo; el siguiente guardado ya lo vuelve a probar
      try { localStorage.setItem('ofl_mines', JSON.stringify(DB)); saveOk(); } catch (_) { saveFailed(false); }
      return;
    }
    const body = JSON.stringify({ data: DB });
    fetch(`/api/addons/${ID}/storage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 })
      .then((r) => { if (!r.ok) throw new Error(r.status); saveOk(); })
      .catch(() => saveFailed(true));
  }
  let UID = 'default', USER = { name: '', color: '', photo: false, id: null };
  async function loadUser() {
    try {
      const s = await (await fetch('/api/users/session', { cache: 'no-store' })).json();
      const id = s.active || s.last_user;
      if (id) UID = String(id);
      const u = (s.users || []).find((x) => x.id === id);
      if (u) USER = { name: u.name || '', color: u.color || '', photo: !!u.has_photo, id: u.id };
    } catch (_) {}
  }
  function me() {
    const u = DB.users[UID] || (DB.users[UID] = {});
    u.settings = Object.assign({}, DEFAULTS, u.settings || {});
    u.stats = u.stats || {};
    u.streak = u.streak || 0;
    return u;
  }
  const settings = () => (DB ? me().settings : DEFAULTS);
  const statsOf = (l) => {
    const st = me().stats, s = st[l] || (st[l] = { played: 0, won: 0, best: 0, cleanWon: 0, cleanTotal: 0 });
    if (typeof s.cleanWon !== 'number') { s.cleanWon = 0; s.cleanTotal = 0; }   // datos dañados o muy antiguos: sin NaN
    return s;
  };
  // El récord solo sale de victorias limpias, y cada victoria limpia lo fija o lo mejora: si hay alguna,
  // best = 0 es un récord de verdad (ganar en menos de 1 s), no «sin récord». best > 0 cubre datos antiguos.
  const hasBest = (s) => typeof s.best === 'number' && (s.best > 0 || s.cleanWon > 0);

  // ── Game state ──────────────────────────────────────────────────────────────────────────────────────
  // G: {level, R, C, total, mines:null|[...], open:[0/1], flags:[0/1], time, hints, helped, over:null|'win'|'lose', exploded}
  let G = null, mineSet = null, num = null, nb = null;
  let flagMode = false, paused = false, snapshot = null, hint = null, hl = { from: [], target: [], wrong: [] };
  let hintSeen = null;             // { key, step, data } of the last position whose hint was counted
  let uiLevel = 1, statLevel = 1;

  function newGame(level) {
    const cfg = E.LEVELS[level];
    G = { level, R: cfg.R, C: cfg.C, total: cfg.mines, mines: null, open: new Array(cfg.R * cfg.C).fill(0), flags: new Array(cfg.R * cfg.C).fill(0),
      time: 0, hints: 0, helped: false, over: null, exploded: -1 };
    derive();
    settings().level = level;
    me().game = G;
    uiLevel = statLevel = level;
    snapshot = null; hint = null; hintSeen = null; hl = { from: [], target: [], wrong: [] }; flagMode = false;
    cancelGen();
    setPause(false); hideToast();
    buildBoard();
    renderAll();
    save();
    closeDrawer();
    MENU.hide();
  }
  function derive() {
    nb = E.neighbours(G.R, G.C);
    mineSet = null; num = null;
    if (G.mines) {
      mineSet = new Uint8Array(G.R * G.C); for (const m of G.mines) mineSet[m] = 1;
      num = E.counts(G.R, G.C, mineSet);
    }
  }
  const started = () => !!(G && G.mines);
  const live = () => G && !G.over && !paused && !genJob;
  function requestNew(level) {
    if (started() && !G.over) {
      pendingLevel = level;
      // abandonar una partida empezada corta la racha: el diálogo lo avisa si hay racha que perder
      const n = me().streak;
      $('confirmStreak').hidden = !n;
      $('confirmStreak').textContent = n ? t('confirmStreak', { n }) : '';
      openDlg('confirmDlg');
    } else newGame(level);
  }
  let pendingLevel = 1;
  // abandonar no cuenta como derrota en las estadísticas, pero sí pone la racha a 0
  $('confirmYes').onclick = () => { closeDlg('confirmDlg'); if (started() && !G.over) me().streak = 0; newGame(pendingLevel); };
  $('confirmNo').onclick = () => closeDlg('confirmDlg');

  // ── Dialogs: foco dentro al abrir y de vuelta al cerrar ─────────────────────────────────────────────
  const dlgReturn = {};
  function openDlg(id) {
    const o = $(id);
    if (o.classList.contains('show')) return;
    dlgReturn[id] = document.activeElement;
    o.classList.add('show');
    const f = o.querySelector('.btn.cta:not([hidden])') || o.querySelector('button:not([hidden])');
    if (f) f.focus();
  }
  function closeDlg(id) {
    const o = $(id);
    if (!o.classList.contains('show')) return;
    o.classList.remove('show');
    const back = dlgReturn[id]; dlgReturn[id] = null;
    if (back && back.isConnected && typeof back.focus === 'function') back.focus();
    else focusCursor();
  }
  // Tab no sale del diálogo abierto
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const o = document.querySelector('.overlay.show'); if (!o) return;
    const items = [...o.querySelectorAll('button')].filter((b) => !b.hidden && !b.disabled && b.offsetParent);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (!o.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // ── Board ───────────────────────────────────────────────────────────────────────────────────────────
  const board = $('board');
  let cellEls = [];
  let cursor = 0;   // casilla del cursor de teclado (tabindex itinerante: solo ella tiene tabindex 0)
  function setCursor(i, focus) {
    if (!cellEls.length) return;
    i = Math.min(Math.max(i, 0), cellEls.length - 1);
    if (cellEls[cursor]) cellEls[cursor].tabIndex = -1;
    cursor = i; cellEls[i].tabIndex = 0;
    if (focus) cellEls[i].focus();
  }
  function focusCursor() { if (cellEls[cursor]) cellEls[cursor].focus({ preventScroll: true }); }
  function fitBoard() {
    if (!G) return;
    const main = $('main').getBoundingClientRect();
    // 1 px gaps between cells and a 1 px border on each side
    const availW = main.width - 44 - (G.C + 1), availH = main.height - 200 - (G.R + 1);
    let cs = Math.floor(Math.min(availW / G.C, availH / G.R, 44));
    // touch screens need bigger cells (the board scrolls); with a mouse, smaller cells fit the big levels
    cs = Math.max(cs, matchMedia('(pointer: coarse)').matches ? 26 : 16);
    board.style.setProperty('--cs', cs + 'px');
    board.style.setProperty('--cols', G.C);
    const bw = Math.min(cs * G.C + G.C + 1, main.width - 32);
    $('main').style.setProperty('--bw', Math.max(bw, 320) + 'px');
  }
  window.addEventListener('resize', fitBoard);
  function buildBoard() {
    board.innerHTML = '';
    cellEls = [];
    const frag = document.createDocumentFragment();
    // filas con display: contents para que role="grid" tenga su estructura (fila → casilla) sin cambiar la rejilla CSS
    for (let r = 0; r < G.R; r++) {
      const row = document.createElement('div'); row.className = 'mrow'; row.setAttribute('role', 'row');
      for (let c = 0; c < G.C; c++) {
        const d = document.createElement('div'); d.className = 'mc'; d.dataset.i = r * G.C + c;
        d.setAttribute('role', 'gridcell'); d.tabIndex = -1;
        row.appendChild(d); cellEls.push(d);
      }
      frag.appendChild(row);
    }
    board.appendChild(frag);
    board.setAttribute('aria-rowcount', G.R); board.setAttribute('aria-colcount', G.C);
    cursor = Math.min(Math.max(cursor | 0, 0), cellEls.length - 1);
    // al empezar, el cursor de teclado va al centro, como el desplazamiento
    if (!started()) cursor = ((G.R / 2) | 0) * G.C + ((G.C / 2) | 0);
    cellEls[cursor].tabIndex = 0;
    fitBoard();
    // on small screens the big boards scroll: start in the middle, where the first click usually is
    const wrap = $('boardWrap');
    requestAnimationFrame(() => { wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; wrap.scrollTop = (wrap.scrollHeight - wrap.clientHeight) / 2; });
  }
  const ICON_FLAG = '<svg viewBox="0 0 24 24"><use href="#i-flag" class="flag"/></svg>';
  const ICON_MINE = '<svg viewBox="0 0 24 24"><use href="#i-bomb"/></svg>';
  function renderBoard() {
    if (!G) return;
    board.classList.toggle('colornums', !!settings().colorNums);
    board.setAttribute('aria-label', t('appName') + ' · ' + lvName(G.level) + ' · ' + G.C + '×' + G.R);
    const over = G.over;
    const cellT = t('cellLbl'), stHidden = t('cellHidden'), stFlag = t('cellFlag'), stEmpty = t('cellEmpty'), stMine = t('cellMine');
    for (let i = 0; i < cellEls.length; i++) {
      const el = cellEls[i];
      let cls = 'mc', html = '', st = stHidden;
      if (G.open[i]) {
        const n = num ? num[i] : 0;
        cls += ' op n' + n;
        if (n > 0) html = String(n);
        st = n > 0 ? String(n) : stEmpty;
      } else if (over === 'lose' && mineSet && mineSet[i]) {
        cls += ' op'; html = G.flags[i] ? ICON_FLAG : ICON_MINE;
        if (i === G.exploded) cls += ' boom';
        st = G.flags[i] ? stFlag : stMine;
      } else if (G.flags[i]) {
        html = ICON_FLAG;
        if (over === 'lose' && mineSet && !mineSet[i]) cls += ' wrongflag';
        st = stFlag;
      }
      if (hl.from.includes(i)) cls += ' hint';
      if (hl.target.includes(i)) cls += ' target';
      if (hl.wrong.includes(i)) cls += ' wrongflag';
      if (el.className !== cls) el.className = cls;
      if (el._h !== html) { el.innerHTML = html; el._h = html; }
      // nombre para lectores de pantalla: fila, columna y estado (solo se reescribe si cambia)
      const lbl = cellT.replace('{r}', ((i / G.C) | 0) + 1).replace('{c}', (i % G.C) + 1).replace('{s}', st);
      if (el._l !== lbl) { el.setAttribute('aria-label', lbl); el._l = lbl; }
    }
    renderInfo();
  }
  function renderInfo() {
    if (!G) return;
    let flags = 0, opened = 0;
    for (let i = 0; i < G.open.length; i++) { if (G.flags[i]) flags++; if (G.open[i]) opened++; }
    const safe = G.R * G.C - G.total;
    $('stLvl').textContent = lvName(G.level);
    $('minesLeft').textContent = G.total - flags;
    $('time').textContent = fmtTime(G.time);
    $('timerPill').style.visibility = settings().timer ? 'visible' : 'hidden';
    $('infoLvl').textContent = lvName(G.level);
    $('infoSize').textContent = G.C + '×' + G.R;
    $('infoMines').textContent = G.total;
    $('infoFlags').textContent = flags;
    $('infoHints').textContent = G.hints;
    const pct = Math.round((opened / safe) * 100);
    $('infoPct').textContent = pct + ' %';
    $('pctBar').style.width = pct + '%';
  }
  function renderTools() {
    const off = !G || !!G.over;
    $('flagBtn').classList.toggle('on', flagMode);
    $('flagBtn').setAttribute('aria-pressed', String(flagMode));
    $('flagBtn').disabled = off; $('hintBtn').disabled = off;
    $('pauseBtn').disabled = off || !started();
    $('pauseBtn').innerHTML = `<svg class="i"><use href="#i-${paused ? 'play' : 'pause'}"/></svg>`;
    const pl = t(paused ? 'resume' : 'pause'); $('pauseBtn').title = pl; $('pauseBtn').setAttribute('aria-label', pl);
  }
  // botón de opción: clase .on para el estilo y aria-pressed para los lectores de pantalla
  const press1 = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  function renderLevels() { document.querySelectorAll('#levels .lvl').forEach((b, k) => press1(b, k + 1 === uiLevel)); }
  function renderStats() {
    document.querySelectorAll('#statTabs button').forEach((b, k) => press1(b, k + 1 === statLevel));
    const s = statsOf(statLevel);
    $('stPlayed').textContent = s.played; $('stWon').textContent = s.won;
    $('stRate').textContent = s.played ? Math.round((s.won / s.played) * 100) + ' %' : t('empty');
    $('stBest').textContent = hasBest(s) ? fmtTime(s.best) : t('empty');
    $('stAvg').textContent = s.cleanWon ? fmtTime(s.cleanTotal / s.cleanWon) : t('empty');
    let wins = 0; for (const l in me().stats) wins += me().stats[l].won || 0;
    $('userSub').textContent = t('streakLine', { n: me().streak, w: t('wonN', { n: wins }) });
  }
  function renderSettings() {
    const S = settings();
    document.querySelectorAll('.sw').forEach((s) => { s.classList.toggle('on', !!S[s.dataset.k]); s.setAttribute('aria-checked', String(!!S[s.dataset.k])); });
    document.querySelectorAll('#themeSeg button').forEach((b) => press1(b, b.dataset.v === S.theme));
    document.querySelectorAll('#soundSeg button').forEach((b) => press1(b, b.dataset.v === S.sound));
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

  // ── Playing ─────────────────────────────────────────────────────────────────────────────────────────
  function takeSnapshot() { snapshot = { open: G.open.slice(), flags: G.flags.slice() }; }
  // Generar el tablero puede tardar más de 1 s (Maestro sin adivinar): se hace en un worker; si no carga,
  // en la página pero un fotograma después, para que el aviso «Preparando…» llegue a pintarse.
  let genJob = null, genSeq = 0, genWorker = null, genCoverTimer = null;
  function makeWorker() {
    try {
      const w = new Worker('worker.js');
      w.onmessage = (e) => {
        const m = e.data || {};
        if (!genJob || m.id !== genJob.id) return;
        if (m.error) { genWorker = null; w.terminate(); genInline(); return; }
        genDone(m.result);
      };
      // si el worker no llega a cargar, se pasa al modo en la página sin perder el clic
      w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); if (genWorker === w) genWorker = null; try { w.terminate(); } catch (_) {} if (genJob) genInline(); };
      return w;
    } catch (_) { return null; }
  }
  genWorker = makeWorker();
  function genOpts() { return { noGuess: !!settings().noGuess, timeMs: 2500 }; }
  function firstClick(i) {
    genJob = { id: ++genSeq, g: G, i, opts: genOpts() };
    clearTimeout(genCoverTimer);
    // el aviso solo aparece si tarda: en los niveles pequeños no da tiempo ni a verse
    genCoverTimer = setTimeout(() => { if (genJob) $('genCover').hidden = false; }, 150);
    if (genWorker) genWorker.postMessage({ id: genJob.id, level: G.level, first: i, opts: genJob.opts });
    else genInline();
  }
  function genInline() {
    const job = genJob; if (!job) return;
    $('genCover').hidden = false;
    requestAnimationFrame(() => setTimeout(() => {
      if (genJob !== job) return;
      let r;
      try { r = E.generate(job.g.level, job.i, job.opts); } catch (_) { cancelGen(); return; }
      genDone(r);
    }, 0));
  }
  function cancelGen() {
    if (genJob && genWorker) { genWorker.terminate(); genWorker = makeWorker(); }  // que no siga calculando un tablero que ya no sirve
    genJob = null;
    clearTimeout(genCoverTimer); $('genCover').hidden = true;
  }
  function genDone(r) {
    const job = genJob; genJob = null;
    clearTimeout(genCoverTimer); $('genCover').hidden = true;
    if (!job || G !== job.g || G.mines) return;
    G.mines = r.mines;
    derive();
    statsOf(G.level).played++;
    renderStats();
    if (job.opts.noGuess && !r.noGuess) showToast(t('notNoGuess'));
    doReveal(job.i);
    renderTools();
  }
  function reveal(i) {
    if (!live()) return;
    clearHint();
    if (G.flags[i]) return;   // antes de generar: clicar una bandera no debe crear el tablero ni gastar el primer clic seguro
    if (!started()) { firstClick(i); return; }
    doReveal(i);
  }
  function doReveal(i) {
    takeSnapshot();
    const before = snapshot.open;
    if (G.open[i]) {
      // chord: a number with all its flags opens the rest around it
      if (!settings().chord || num[i] <= 0) return;
      let f = 0; for (const j of nb[i]) if (G.flags[j]) f++;
      if (f !== num[i]) { snd('chordFail'); SFX.shake(cellEls[i]); return; }
      for (const j of nb[i]) if (!G.open[j] && !G.flags[j]) { if (open1(j)) return; }
    } else if (open1(i)) return;
    if (!afterMove()) openedFx(before, i);
  }
  /** Sound and ripple for the cells a move just opened (after renderBoard): they appear ring by ring from the click. */
  function openedFx(before, from) {
    const fresh = [];
    for (let j = 0; j < G.open.length; j++) if (G.open[j] && !before[j]) fresh.push(j);
    if (!fresh.length) return;
    if (fresh.length === 1) { snd('open'); return; }
    snd('cascade', { n: Math.ceil(fresh.length / 6) });
    if (SFX.reduced()) return;
    const r0 = (from / G.C) | 0, c0 = from % G.C;
    const ring = (j) => Math.max(Math.abs(((j / G.C) | 0) - r0), Math.abs((j % G.C) - c0));
    let far = 1; for (const j of fresh) far = Math.max(far, ring(j));
    const dur = 170, step = Math.min(12, (450 - dur) / far);
    for (const j of fresh) {
      cellEls[j].animate([{ opacity: 0.25, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: dur, delay: ring(j) * step, easing: 'ease-out', fill: 'backwards' });
    }
  }
  // Opens one cell; returns true if it was a mine (game lost).
  function open1(i) {
    if (mineSet[i]) { lose(i); return true; }
    const op = Uint8Array.from(G.open);
    for (const j of E.flood(G.R, G.C, num, op, i)) { G.open[j] = 1; G.flags[j] = 0; }
    return false;
  }
  function toggleFlag(i) {
    if (!live() || G.open[i]) return;
    clearHint();
    G.flags[i] = G.flags[i] ? 0 : 1;
    renderBoard(); save();
    snd(G.flags[i] ? 'flag' : 'unflag'); SFX.pop(cellEls[i]);
  }
  // Renders after a move; returns true if it won the game.
  function afterMove() {
    renderBoard(); renderTools(); save();
    let opened = 0; for (const v of G.open) if (v) opened++;
    if (opened === G.R * G.C - G.total) { win(); return true; }
    return false;
  }
  function lose(i) {
    G.over = 'lose'; G.exploded = i;
    me().streak = 0;
    renderAll(); save(true);
    // the mine you hit flashes, then the others show up from it outwards; the dialog waits for them
    snd('lose');
    let total = 0;
    if (!SFX.reduced()) {
      cellEls[i].animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0.35, transform: 'scale(1.25)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 240, iterations: 3, easing: 'ease-in-out' });
      const r0 = (i / G.C) | 0, c0 = i % G.C, others = [];
      for (const m of G.mines) if (m !== i && !G.flags[m]) others.push([m, Math.hypot(((m / G.C) | 0) - r0, (m % G.C) - c0)]);
      const dur = 220, far = others.reduce((a, o) => Math.max(a, o[1]), 1), k = (900 - dur - 250) / far;
      for (const [m, d] of others) {
        const delay = 250 + d * k;
        cellEls[m].animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }],
          { duration: dur, delay, easing: 'ease-out', fill: 'backwards' });
        total = Math.max(total, delay + dur);
      }
      total = Math.max(total, 720);
    }
    const lost = G;
    setTimeout(() => {
      if (G !== lost || G.over !== 'lose') return; // undone or a new game meanwhile
      $('loseUndo').hidden = !snapshot; openDlg('loseDlg');
    }, Math.max(600, total + 100));
  }
  $('loseAgain').onclick = () => { closeDlg('loseDlg'); finishLost(); newGame(G.level); };
  $('loseClose').onclick = () => { closeDlg('loseDlg'); finishLost(); };
  $('loseUndo').onclick = () => {
    closeDlg('loseDlg');
    if (!snapshot) return;
    G.open = snapshot.open; G.flags = snapshot.flags; snapshot = null;
    G.over = null; G.exploded = -1;
    const first = !G.helped; G.helped = true;
    renderAll(); save();
    if (first) showToast(t('helpNote'));
  };
  function finishLost() { if (G && G.over === 'lose') { me().game = null; save(); } }

  function win() {
    G.over = 'win';
    for (const m of G.mines) G.flags[m] = 1;
    const s = statsOf(G.level), u = me();
    s.won++;
    let record = false;
    if (!G.helped) {
      // récord: la primera victoria limpia o una que mejore el mejor tiempo limpio (hasBest antes de contarla)
      record = !hasBest(s) || G.time < s.best;
      s.cleanWon++; s.cleanTotal += G.time;
      if (record) s.best = G.time;
      u.streak++;
    } else u.streak = 0;
    u.game = null;
    hideToast(); clearHint();
    renderAll(); save(true);
    $('winLvl').textContent = lvName(G.level) + ' · ' + G.C + '×' + G.R + (G.helped ? ' · ' + t('withHelp') : '');
    $('winRec').hidden = !record;
    $('winTime').textContent = fmtTime(G.time);
    $('winHints').textContent = G.hints;
    $('winRate').textContent = Math.round((s.won / s.played) * 100) + ' %';
    $('winStreak').textContent = u.streak;
    // a diagonal wave across the board with the fanfare, then the result
    const step = Math.min(40, 700 / (G.R + G.C));
    const wave = SFX.sweep(cellEls.map((el, k) => [el, (((k / G.C) | 0) + (k % G.C)) * step]), { scale: 1.08 });
    snd('win');
    const won = G;
    setTimeout(() => { if (G === won) openDlg('winDlg'); }, Math.max(500, wave - 150));
  }
  $('winAgain').onclick = () => { closeDlg('winDlg'); newGame(G.level); };
  $('winLevel').onclick = () => { closeDlg('winDlg'); MENU.open('new'); };
  $('winClose').onclick = () => closeDlg('winDlg');

  // Pointer: click opens, right click / long press / flag mode puts a flag.
  let press = null;
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  board.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.mc'); if (!el || !G) return;
    const i = +el.dataset.i;
    setCursor(i, false);   // el cursor de teclado sigue al ratón
    if (e.button === 2) { toggleFlag(i); return; }
    if (e.button === 1) { e.preventDefault(); if (G.open[i]) reveal(i); return; }
    if (e.button !== 0) return;
    press = { i, done: false, timer: setTimeout(() => { if (press && press.i === i) { press.done = true; if (G.open[i]) reveal(i); else toggleFlag(i); if (navigator.vibrate) try { navigator.vibrate(20); } catch (_) {} } }, 420) };
  });
  function endPress(e, cancel) {
    if (!press) return;
    clearTimeout(press.timer);
    const p = press; press = null;
    if (p.done || cancel) return;
    const el = e.target.closest && e.target.closest('.mc');
    if (!el || +el.dataset.i !== p.i) return;
    if (flagMode && !G.open[p.i]) toggleFlag(p.i); else reveal(p.i);
  }
  board.addEventListener('pointerup', (e) => endPress(e, false));
  board.addEventListener('pointercancel', (e) => endPress(e, true));
  board.addEventListener('pointerleave', (e) => endPress(e, true));

  // Teclado: flechas mueven el cursor, Intro/Espacio descubre (sobre un número abierto hace el acorde si
  // está activado), F pone o quita bandera. El tablero va siempre de izquierda a derecha (direction: ltr).
  board.addEventListener('keydown', (e) => {
    if (!G || !e.target.closest || !e.target.closest('.mc') || e.ctrlKey || e.metaKey || e.altKey) return;
    const r = (cursor / G.C) | 0, c = cursor % G.C;
    let to = -1;
    switch (e.key) {
      case 'ArrowUp': to = r > 0 ? cursor - G.C : cursor; break;
      case 'ArrowDown': to = r < G.R - 1 ? cursor + G.C : cursor; break;
      case 'ArrowLeft': to = c > 0 ? cursor - 1 : cursor; break;
      case 'ArrowRight': to = c < G.C - 1 ? cursor + 1 : cursor; break;
      case 'Home': to = r * G.C; break;
      case 'End': to = r * G.C + G.C - 1; break;
      case 'Enter': case ' ':
        e.preventDefault(); e.stopPropagation();
        reveal(cursor);   // siempre descubre (la bandera va con F), aunque esté el modo bandera
        return;
      default:
        if (e.key.toLowerCase() === 'f') { e.preventDefault(); e.stopPropagation(); toggleFlag(cursor); }
        return;
    }
    e.preventDefault(); e.stopPropagation();
    setCursor(to, true);
  });

  // ── Hints ───────────────────────────────────────────────────────────────────────────────────────────
  function clearHint() {
    if (!hint && !hl.from.length && !hl.target.length && !hl.wrong.length) return;
    hint = null; hl = { from: [], target: [], wrong: [] };
    if (toastKind === 'hint') hideToast();
    renderBoard();
  }
  function hintPress() {
    if (!live()) return;
    if (!started()) { showToast(t('firstClick'), null, null, 'hint'); return; }
    const key = G.open.join('') + G.flags.join('');
    if (!hint || hint.key !== key) {
      const seen = hintSeen && hintSeen.key === key ? hintSeen : null; // same position: same hint, same step
      hint = { key, step: seen ? seen.step : 0, data: seen ? seen.data : E.hint(G.level, G.mines, G.open, G.flags) };
    }
    showHintStep();
  }
  function nextHint() { if (hint) { hint.step++; showHintStep(); } }
  function markHelp() { G.hints++; if (!G.helped) { G.helped = true; } }
  // One hint = one board position: asking again on the same position shows the same step and is not
  // counted again; the steps of a hint («Más ayuda») are part of that same hint.
  function showHintStep() {
    const d = hint.data;
    hl = { from: [], target: [], wrong: [] };
    if (!d) { hint = null; showToast(t('hintNone'), null, null, 'hint'); renderBoard(); return; }
    if (!hintSeen || hintSeen.key !== hint.key) markHelp();
    hintSeen = { key: hint.key, step: hint.step, data: d };
    snd('hint');
    if (d.wrong) {
      hl.wrong = d.wrong.slice();
      showToast(t('hintWrong', { n: d.wrong.length }), t('removeThem'), () => {
        for (const i of d.wrong) G.flags[i] = 0;
        hint = null; hl = { from: [], target: [], wrong: [] }; hideToast(); renderBoard(); save();
      }, 'hint');
    } else if (d.tech === 'guess') {
      hl.target = d.safe.slice();
      hint = null;
      showToast(t('hintGuess'), null, null, 'hint');
      const i = d.safe[0];
      takeSnapshot();
      const before = snapshot.open;
      open1(i); if (!afterMove()) openedFx(before, i);
      return;
    } else if (hint.step === 0) {
      hl.from = d.from.length ? d.from.slice() : d.safe.concat(d.mines);
      showToast(t('hintRegion'), t('moreHelp'), nextHint, 'hint');
    } else if (hint.step === 1) {
      hl.from = d.from.slice(); hl.target = d.safe.concat(d.mines);
      showToast(t('hintTech', { t: t('t_' + d.tech) }), t('moreHelp'), nextHint, 'hint');
    } else {
      hint = null;
      for (const m of d.mines) G.flags[m] = 1;
      showToast(d.safe.length ? t('hintSafe') : t('hintMine'), null, null, 'hint');
      takeSnapshot();
      const before = snapshot.open;
      for (const s of d.safe) if (!G.open[s]) open1(s);
      if (!afterMove()) { if (d.safe.length) openedFx(before, d.safe[0]); else snd('flag'); }
      return;
    }
    renderBoard(); save();
  }

  // ── Toast ───────────────────────────────────────────────────────────────────────────────────────────
  let toastTimer = null, toastKind = '';
  function showToast(text, btnText, onBtn, kind) {
    toastKind = kind || '';
    $('toastTxt').textContent = text;
    const b = $('toastBtn');
    b.hidden = !btnText; b.textContent = btnText || ''; b.onclick = onBtn || null;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    if (!btnText) toastTimer = setTimeout(hideToast, 4000);
  }
  function hideToast() { $('toast').classList.remove('show'); toastKind = ''; }

  // ── Pause and timer ─────────────────────────────────────────────────────────────────────────────────
  function setPause(p) {
    paused = !!p && !!G && !G.over && started();
    $('pauseCover').hidden = !paused;
    renderTools();
    if (paused) save(true);
  }
  setInterval(() => {
    if (!G || G.over || paused || !started() || document.visibilityState !== 'visible') return;
    G.time++;
    $('time').textContent = fmtTime(G.time);
    if (G.time % 15 === 0) save();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (G && !G.over && started()) setPause(true); save(true); }
  });
  window.addEventListener('pagehide', () => doSave());

  // ── Side panel ──────────────────────────────────────────────────────────────────────────────────────
  function buildLevels() {
    for (let l = 1; l <= 4; l++) {
      const cfg = E.LEVELS[l];
      const b = document.createElement('button');
      b.className = 'lvl';
      b.innerHTML = '<span class="n"></span><small></small>';
      b.querySelector('.n').textContent = lvName(l);
      b.querySelector('small').textContent = cfg.C + '×' + cfg.R + ' · ' + cfg.mines;
      b.title = lvName(l) + ' · ' + cfg.C + '×' + cfg.R + ' · ' + t('minesN', { n: cfg.mines });
      b.onclick = () => { uiLevel = statLevel = l; settings().level = l; renderLevels(); renderStats(); save(); };
      $('levels').appendChild(b);
      const tb = document.createElement('button');
      tb.textContent = lvName(l);
      tb.onclick = () => { statLevel = l; renderStats(); };
      $('statTabs').appendChild(tb);
    }
  }
  $('genBtn').onclick = () => requestNew(uiLevel);
  $('restartBtn').onclick = () => requestNew(G ? G.level : uiLevel);
  const secExp = (h) => h.setAttribute('aria-expanded', String(!h.parentElement.classList.contains('closed')));
  document.querySelectorAll('.sec-h').forEach((h) => { secExp(h); h.onclick = () => { h.parentElement.classList.toggle('closed'); secExp(h); }; });
  document.querySelectorAll('.sw').forEach((s) => { s.onclick = () => { const S = settings(); S[s.dataset.k] = !S[s.dataset.k]; renderSettings(); renderBoard(); save(); }; });
  document.querySelectorAll('#themeSeg button').forEach((b) => { b.onclick = () => { settings().theme = b.dataset.v; renderSettings(); applyTheme(); save(); }; });
  document.querySelectorAll('#soundSeg button').forEach((b) => { b.onclick = () => { settings().sound = b.dataset.v; SFX.setLevel(b.dataset.v); renderSettings(); save(); snd('tap'); }; });
  const openDrawer = () => $('app').classList.add('drawer');
  const closeDrawer = () => $('app').classList.remove('drawer');
  $('menuBtn').onclick = openDrawer;
  $('drawerClose').onclick = closeDrawer;
  $('main').addEventListener('pointerdown', (e) => { if (!e.target.closest('#menuBtn')) closeDrawer(); });
  $('flagBtn').onclick = () => { flagMode = !flagMode; renderTools(); };
  $('hintBtn').onclick = hintPress;
  $('pauseBtn').onclick = () => setPause(!paused);
  $('resumeBtn').onclick = () => { setPause(false); focusCursor(); };   // el botón desaparece: el foco vuelve al tablero
  document.addEventListener('pointerdown', (e) => {
    if (toastKind === 'hint' && !e.target.closest('#toast, #hintBtn')) clearHint();
  }, true);
  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') {
      for (const id of ['confirmDlg', 'winDlg', 'loseDlg']) if ($(id).classList.contains('show')) { closeDlg(id); if (id === 'loseDlg') finishLost(); return; }
      hideToast(); clearHint(); closeDrawer(); return;
    }
    if (document.querySelector('.overlay.show') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'f') { flagMode = !flagMode; renderTools(); }
    else if (k === 'h') hintPress();
    else if (k === 'n') requestNew(G ? G.level : uiLevel);
    // Espacio sobre un botón lo pulsa (teclado); solo pausa si el foco no está en un control
    else if (k === 'p' || (k === ' ' && !e.target.closest('button, input, select, textarea'))) { e.preventDefault(); if (G && !G.over) setPause(!paused); }
  });

  // ── Menú Classic Games (menu.js): portada, nueva partida, estadísticas, ajustes y cómo se juega ─────────
  const MENU = window.ClassicMenu;
  function mountMenu() {
    MENU.mount({
      lang, t, infoId: 'infoLvl', startBtn: '#genBtn', cols: 4, keys: t('keysHowto'),
      levels: t('lv').map((name, i) => { const c = E.LEVELS[i + 1]; return { name, art: MENU.ART.grid(c.R, c.C), sub: c.C + '×' + c.R, desc: t('minesN', { n: c.mines }) }; }),
      now: [{ node: document.querySelector('.sw[data-k=noGuess]').closest('.opt') }],
      saved: () => (started() && !G.over ? [lvName(G.level), fmtTime(G.time), $('infoPct').textContent].join(' · ') : ''),
      stats: () => ({ head: [t('played'), t('won'), t('winRate'), t('best'), t('avg')],
        rows: t('lv').map((_, i) => { const s = statsOf(i + 1); return [s.played, s.won, s.played ? Math.round((s.won / s.played) * 100) + ' %' : t('empty'), hasBest(s) ? fmtTime(s.best) : t('empty'), s.cleanWon ? fmtTime(s.cleanTotal / s.cleanWon) : t('empty')]; }) }),
      pause: () => { cancelGen(); hideToast(); clearHint(); setPause(true); },
      resume: () => { setPause(false); focusCursor(); },
    });
  }

  // ── Start ───────────────────────────────────────────────────────────────────────────────────────────
  async function init() {
    applyTexts();
    buildLevels();
    await Promise.all([loadUser(), loadDB()]);
    $('storeNote').hidden = storeMode !== 'local';
    SFX.init({ level: settings().sound });
    applyTheme();
    renderUser();
    // un nivel guardado fuera de 1–4 (datos dañados o de otra versión) rompía el arranque: se usa el de siempre
    if (!E.LEVELS[settings().level]) settings().level = DEFAULTS.level;
    uiLevel = statLevel = settings().level;
    const saved = me().game;
    if (saved && !saved.over && Array.isArray(saved.open) && E.LEVELS[saved.level]) {
      G = saved; derive();
      uiLevel = statLevel = G.level;
      buildBoard(); renderAll();
    } else { renderLevels(); renderStats(); renderSettings(); renderTools(); } // sin partida a medias: se elige en el menú
    mountMenu();
    MENU.open();
  }
  init();
})();
