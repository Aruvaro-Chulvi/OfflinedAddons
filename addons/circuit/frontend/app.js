/* Circuit addon for Offlined — the panel. MIT licence. */
(function () {
  'use strict';

  const ID = 'circuit';
  const E = window.CircuitEngine;
  const { UNK, LINE, CROSS } = E;
  const POOL_TARGET = 2, LEVEL_COUNT = 6;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  // ── Language ────────────────────────────────────────────────────────────────────────────────────────
  const I18N = window.CIRCUIT_I18N;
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
  const lvName = (l) => t('lv')[l - 1] || String(l);
  const techName = (id) => (id ? t('t_' + id) : '—');
  // the general rule of a technique (never where it applies); English, then nothing, as fallback
  const TECH_DESC = window.CIRCUIT_TECH_DESC || {};
  const techDesc = (id) => (TECH_DESC[lang] && TECH_DESC[lang][id]) || (TECH_DESC.en && TECH_DESC.en[id]) || '';
  const techLine = (id) => { const d = techDesc(id); return t('hintTech', { t: techName(id) }) + (d ? '\n' + d : ''); };
  const sizeOf = (l) => E.LEVELS[l].R + '×' + E.LEVELS[l].C;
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
  const daysText = (n) => t('days', { n });
  // técnicas de más difícil a más fácil dentro de un nivel; los ids son los del motor (TIERS)
  const TECH_ORDER = ['basic', 'pattern', 'loop', 'pair', 'color', 'contradiction'];
  const TIER_TECH = ['', 'basic', 'pattern', 'loop', 'color', 'contradiction'];
  function hardestText() {
    const ok = Array.isArray(G.techs) ? G.techs.filter((x) => TECH_ORDER.includes(x)) : [];
    if (!ok.length) return techName(TIER_TECH[G.tier]);
    return ok.sort((a, b) => TECH_ORDER.indexOf(a) - TECH_ORDER.indexOf(b)).map(techName).join(' · ');
  }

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
  const DEFAULTS = { errMode: 'free', dimDone: true, timer: true, sound: 'soft', theme: 'auto', level: 2 };
  // sounds and effects (engine/puzzle-fx.js)
  const SFX = window.PuzzleFX;
  const snd = (name, opts) => { try { SFX.play(name, opts); } catch (_) {} };
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    d.v = 1;
    d.pool = d.pool && typeof d.pool === 'object' ? d.pool : {};
    for (let l = 1; l <= LEVEL_COUNT; l++) d.pool[l] = (d.pool[l] || []).filter((p) => p && p.engine === E.ENGINE_VERSION && p.clues && p.solution);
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
      try { DB = normalize(JSON.parse(localStorage.getItem('ofl_circuit') || '{}')); } catch (__) { DB = normalize({}); }
    }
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
    keepHistory();
    if (storeMode === 'local') {
      // sin reintento: el almacén del navegador lleno no se arregla solo; el siguiente guardado ya lo vuelve a probar
      try { localStorage.setItem('ofl_circuit', JSON.stringify(DB)); saveOk(); } catch (_) { saveFailed(false); }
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
    u.streak = u.streak || { last: '', days: 0 };
    return u;
  }
  const settings = () => (DB ? me().settings : DEFAULTS);
  // total/won cuentan todas las victorias; cleanTotal/cleanWon solo las sin pistas (para el tiempo medio).
  // Estadísticas de antes (sin cleanWon): no se sabe cuáles llevaron pistas, se toman todas como limpias.
  const statsOf = (l) => {
    const st = me().stats, s = st[l] || (st[l] = { played: 0, won: 0, best: 0, total: 0, cleanWon: 0, cleanTotal: 0 });
    if (typeof s.cleanWon !== 'number') { s.cleanWon = s.won || 0; s.cleanTotal = s.total || 0; }
    return s;
  };

  // ── Game state ──────────────────────────────────────────────────────────────────────────────────────
  let G = null, geom = null, clues = null, sol = null, noClues = null;
  let crossMode = false, paused = false, busy = false, showErrors = false;
  let undoStack = [], redoStack = [], hint = null, hl = { cells: [], edges: [], wrong: [] };
  let hintSeen = null;             // { key, step, data } of the last position whose hint was counted
  let uiLevel = 2, statLevel = 2, paint = null;
  // Deshacer/rehacer y la pista ya contada viajan dentro de la partida guardada (G.undo, G.redo, G.hintSeen)
  // para no perderlos al salir del addon; se guardan como mucho las últimas HIST_SAVE jugadas de cada pila.
  const HIST_SAVE = 200;
  function keepHistory() {
    if (!G || G.done) return;
    G.undo = undoStack.slice(-HIST_SAVE);
    G.redo = redoStack.slice(-HIST_SAVE);
    G.hintSeen = hintSeen;
  }
  // partidas antiguas (sin historial) o datos dañados: pila vacía en vez de fallar
  function loadStack(a) {
    if (!Array.isArray(a)) return [];
    const ok = (x) => Number.isInteger(x) && x >= 0 && x <= 2;
    return a.filter((p) => Array.isArray(p) && p.length && p.every((q) => Array.isArray(q) && q.length === 3 &&
      Number.isInteger(q[0]) && q[0] >= 0 && q[0] < geom.NE && ok(q[1]) && ok(q[2]))).slice(-HIST_SAVE);
  }
  function loadHistory() {
    undoStack = loadStack(G.undo); redoStack = loadStack(G.redo);
    const h = G.hintSeen;
    hintSeen = h && typeof h === 'object' && typeof h.key === 'string' && Number.isInteger(h.step) ? h : null;
  }

  function derive() {
    geom = E.geo(G.R, G.C);
    clues = E.parseClues(G.clues);
    sol = E.parseSol(G.solution);
    noClues = new Int8Array(geom.NC).fill(-1);
    // partidas y reservas de antes no traen las técnicas: solo hace falta saberlas en el nivel 3 de técnicas
    // («bucle» o «pares»); un tablero de ese nivel se gradúa enseguida
    if (!Array.isArray(G.techs) && G.tier === 3) { try { G.techs = E.grade(geom, clues, { maxTier: 3 }).techs; } catch (_) {} }
    if (!(cur.r >= 0 && cur.r <= G.R && cur.c >= 0 && cur.c <= G.C)) centerCursor();
  }
  function startGame(p) {
    G = { code: p.code, level: p.level, R: p.R, C: p.C, clues: p.clues, solution: p.solution, tier: p.tier, techs: p.techs, clueCount: p.clueCount,
      edges: new Array(E.geo(p.R, p.C).NE).fill(0), time: 0, counted: false, errors: 0, hints: 0, done: false };
    derive(); centerCursor();
    settings().level = p.level;
    me().game = G;
    uiLevel = statLevel = p.level;
    undoStack = []; redoStack = []; hint = null; hintSeen = null; hl = { cells: [], edges: [], wrong: [] };
    showErrors = false; crossMode = false; setPause(false);
    hideToast();
    renderAll();
    save();
  }
  const hasProgress = () => G && !G.done && (G.time > 20 || G.edges.some((v) => v));

  // ── Generators ──────────────────────────────────────────────────────────────────────────────────────
  // Generador en la página (si worker.js no carga): mismos mensajes que el worker, pausa y ritmo incluidos
  function inlineWorker() {
    const w = { onmessage: null, job: null };
    const send = (data) => { w.onmessage && w.onmessage({ data }); };
    const sched = (job, ms) => { clearTimeout(job.timer); job.timer = setTimeout(() => run(job), ms); };
    const run = (job) => {
      if (w.job !== job || job.paused) return;
      const t0 = Date.now(); let r = null;
      // un fallo del motor se avisa como en el worker ({type:'error'}): sin esto se quedaba «Generando…» fijo
      try {
        if (!job.it) job.it = E.generate(job.level, job.seed >>> 0);
        while (Date.now() - t0 < job.slice) {
          r = job.it.next();
          if (r.done) { w.job = null; send({ type: 'done', id: job.id, result: r.value }); return; }
        }
      } catch (err) {
        w.job = null; send({ type: 'error', id: job.id, message: String((err && err.message) || err) }); return;
      }
      send({ type: 'progress', id: job.id, info: r && r.value });
      if (!job.paused) sched(job, job.rest);
    };
    // en la página nunca más de 30 ms seguidos ni menos de 15 ms de respiro: la interfaz debe seguir viva
    const pace = (job, m) => { job.slice = Math.min(m.slice || 30, 30); job.rest = Math.max(m.rest || 0, 15); };
    w.postMessage = (m) => {
      const job = w.job;
      if (m.type === 'cancel') { if (job) clearTimeout(job.timer); w.job = null; return; }
      if (m.type === 'pause') { if (job) { job.paused = true; clearTimeout(job.timer); } return; }
      if (m.type === 'resume') { if (job && job.paused) { job.paused = false; sched(job, 0); } return; }
      if (m.type === 'speed') { if (job) { pace(job, m); if (!job.paused) sched(job, 0); } return; }
      if (job) clearTimeout(job.timer);
      const nj = { id: m.id, level: m.level, seed: m.seed, it: null, paused: false, timer: 0 };
      pace(nj, m); w.job = nj; sched(nj, 0);
    };
    return w;
  }
  // Generador con la misma forma que un Worker. Si worker.js no llega a cargar (evento «error»), pasa al modo
  // en la página y repite el último encargo pendiente, en vez de quedarse «Generando…» para siempre.
  function makeWorker() {
    const w = { onmessage: null, impl: null, pending: null };
    const deliver = (e) => {
      const m = e.data || {};
      if (w.pending && m.id === w.pending.id && m.type !== 'progress') w.pending = null;
      if (w.onmessage) w.onmessage(e);
    };
    const goInline = () => { const iw = inlineWorker(); iw.onmessage = deliver; w.impl = iw; };
    try {
      const real = new Worker('worker.js');
      real.onmessage = deliver;
      real.onerror = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (w.impl !== real) return;
        try { real.terminate(); } catch (_) {}
        goInline();
        if (w.pending) { w.impl.postMessage(w.pending); if (w.pending.paused) w.impl.postMessage({ type: 'pause' }); }
      };
      w.impl = real;
    } catch (_) { goInline(); }
    w.postMessage = (m) => {
      // el encargo pendiente se recuerda con su ritmo y su pausa, para repetirlo igual si hay que pasar a la página
      if (m.type === 'generate') w.pending = Object.assign({}, m);
      else if (m.type === 'cancel') w.pending = null;
      else if (w.pending) {
        if (m.type === 'pause') w.pending.paused = true;
        else if (m.type === 'resume') w.pending.paused = false;
        else if (m.type === 'speed') { w.pending.slice = m.slice; w.pending.rest = m.rest; }
      }
      w.impl.postMessage(m);
    };
    return w;
  }
  const fg = makeWorker(), bg = makeWorker();
  // Reserva: 2 tableros por nivel y 3 de Maestro, que es el que más tarda en salir (CIR-M1)
  const poolTarget = (l) => (l === LEVEL_COUNT ? 3 : POOL_TARGET);
  // Ritmos: la reserva va despacio para no notarse; si el jugador espera ese mismo tablero, a toda máquina
  const BG_PACE = { slice: 40, rest: 60 }, FG_PACE = { slice: 60, rest: 0 };
  let fgJob = 0, bgJob = 0, bgLevel = 0, bgPaused = false, adopted = false, genLevel = 0, genPct = 0;
  const randomSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { return (Math.random() * 4294967296) >>> 0; } };
  // Progreso real del intento en curso, a partir de lo que cuenta el motor (fase y parte recorrida). En Maestro
  // la segunda pasada (contradicción) cuesta tanto como la primera, así que cada una es media barra.
  function showProgress(info, level) {
    if (!info) return;
    const deep = E.LEVELS[level] && E.LEVELS[level].tier === 5, d = Math.min(1, Math.max(0, +info.done || 0));
    let p = info.phase === 'carve' ? d * (deep ? 0.45 : 0.95) : info.phase === 'deep' ? 0.45 + d * 0.5 : info.phase === 'grade' ? 0.97 : 0;
    p = Math.min(99, Math.round(p * 100));
    // dentro de un intento la barra no retrocede; un intento nuevo empieza de cero y lo dice
    genPct = info.attempt > 0 && info.phase === 'loop' ? 0 : Math.max(genPct, p);
    const pct = t('genProgress', { n: genPct });
    $('genSub').textContent = info.attempt > 0 ? t('attempt', { n: info.attempt + 1 }) + ' · ' + pct : pct;
  }
  function pauseBg() { if (bgJob && !bgPaused) { bgPaused = true; bg.postMessage({ type: 'pause' }); } }
  function resumeBg() {
    if (bgJob && bgPaused) { bgPaused = false; bg.postMessage({ type: 'resume' }); }
    else setTimeout(refill, 800);
  }
  function stopFg() { fgJob = 0; showGen(false); resumeBg(); }
  fg.onmessage = (e) => {
    const m = e.data;
    if (m.id !== fgJob) return;
    if (m.type === 'progress') { showProgress(m.info, genLevel); return; }
    stopFg();
    if (m.type === 'done') startGame(m.result); else showToast(t('genError'));
  };
  bg.onmessage = (e) => {
    const m = e.data;
    if (m.id !== bgJob) return;
    if (m.type === 'progress') { if (adopted) showProgress(m.info, bgLevel); return; }
    bgJob = 0; bgPaused = false;
    if (adopted) {
      // el jugador estaba esperando justo este tablero de la reserva: se juega directamente
      adopted = false; showGen(false);
      if (m.type === 'done') startGame(m.result); else showToast(t('genError'));
    } else if (m.type === 'done' && DB) { DB.pool[bgLevel] = (DB.pool[bgLevel] || []).concat([m.result]).slice(-poolTarget(bgLevel)); save(); }
    setTimeout(refill, 800);
  };
  function refill() {
    // nunca a la vez que una generación en primer plano: le quitaría CPU (CIR-M1)
    if (!DB || bgJob || fgJob || adopted || document.visibilityState === 'hidden') return;
    // primero el nivel elegido y luego el Maestro, que es el que más hace esperar; después el resto
    const order = [uiLevel, LEVEL_COUNT, 1, 2, 3, 4, 5];
    const l = order.find((x) => (DB.pool[x] || []).length < poolTarget(x));
    if (!l) return;
    bgLevel = l; bgJob = Date.now() + Math.random(); bgPaused = false;
    bg.postMessage(Object.assign({ type: 'generate', id: bgJob, level: l, seed: randomSeed() }, BG_PACE));
  }
  function showGen(on, level) {
    busy = on;
    $('genCover').hidden = !on;
    if (on) { genLevel = level; genPct = 0; $('genTitle').textContent = t('searching', { lv: lvName(level) }); $('genSub').textContent = t('genProgress', { n: 0 }); }
    renderTools();
  }
  function go(level, seed) {
    closeDrawer();
    MENU.hide();
    // se pide otro tablero mientras se esperaba uno de la reserva: ese vuelve a ser solo para la reserva
    if (adopted) { adopted = false; bg.postMessage(Object.assign({ type: 'speed' }, BG_PACE)); }
    if (fgJob) { fg.postMessage({ type: 'cancel' }); fgJob = 0; }
    if (seed === undefined && DB.pool[level] && DB.pool[level].length) {
      const p = DB.pool[level].shift(); save(); startGame(p); refill(); return;
    }
    showGen(true, level);
    // la reserva ya está haciendo un tablero de este nivel: se espera ese a toda velocidad en vez de empezar otro
    if (seed === undefined && bgJob && bgLevel === level) {
      adopted = true;
      if (bgPaused) { bgPaused = false; bg.postMessage({ type: 'resume' }); }
      bg.postMessage(Object.assign({ type: 'speed' }, FG_PACE));
      return;
    }
    pauseBg();
    fgJob = Date.now() + Math.random();
    fg.postMessage(Object.assign({ type: 'generate', id: fgJob, level, seed: seed === undefined ? randomSeed() : seed }, FG_PACE));
  }
  let pendingConfirm = null;
  function confirmBox(text, yes, fn) { $('confirmText').textContent = text; $('confirmYes').textContent = yes; pendingConfirm = fn; openDlg('confirmDlg'); }
  $('confirmYes').onclick = () => { closeDlg('confirmDlg'); const f = pendingConfirm; pendingConfirm = null; if (f) f(); };
  $('confirmNo').onclick = () => { closeDlg('confirmDlg'); pendingConfirm = null; };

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
    if (back && back.isConnected && back !== document.body && typeof back.focus === 'function') back.focus();
    else board.focus({ preventScroll: true });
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
  function requestNew(level, seed) {
    if (hasProgress()) confirmBox(t('confirmNew'), t('yes'), () => go(level, seed));
    else go(level, seed);
  }
  $('genCancel').onclick = () => {
    // si se esperaba un tablero de la reserva, sigue haciéndose despacio para la reserva en vez de tirarlo
    if (adopted) { adopted = false; bg.postMessage(Object.assign({ type: 'speed' }, BG_PACE)); showGen(false); } else { fg.postMessage({ type: 'cancel' }); stopFg(); }
    // si no hay otra partida, el tablero vacío no sirve de nada: de vuelta al menú
    if (MENU.isOpen()) return;
    if (!G || G.done) MENU.open('new'); else setPause(false);
  };

  // ── Board (SVG) ─────────────────────────────────────────────────────────────────────────────────────
  const board = $('board');
  function isBad(e) {
    if (!G) return false;
    if (hl.wrong.includes(e)) return true;
    if (settings().errMode !== 'strict' && !showErrors) return false;
    const v = G.edges[e];
    return (v === LINE && sol[e] !== LINE) || (v === CROSS && sol[e] === LINE);
  }
  function edgeXY(e) { // endpoints in board units
    const g = geom;
    if (e < g.NH) { const r = (e / g.C) | 0, c = e % g.C; return [c, r, c + 1, r]; }
    const k = e - g.NH, r = (k / (g.C + 1)) | 0, c = k % (g.C + 1);
    return [c, r, c, r + 1];
  }
  function insideCells() {
    const g = geom, out = [];
    for (let r = 0; r < g.R; r++) {
      let inside = false;
      for (let c = 0; c < g.C; c++) {
        if (sol[g.v(r, c)] === LINE) inside = !inside;
        if (inside) out.push(r * g.C + c);
      }
    }
    return out;
  }
  // ── Cursor de teclado sobre los puntos de la rejilla ──
  let cur = { r: 0, c: 0 };
  function centerCursor() { cur = { r: (G.R / 2) | 0, c: (G.C / 2) | 0 }; }
  // borde que sale del punto (r, c) hacia un lado, o -1 si se sale del tablero
  function edgeFrom(r, c, dir) {
    const g = geom;
    if (dir === 'up') return r > 0 ? g.v(r - 1, c) : -1;
    if (dir === 'down') return r < g.R ? g.v(r, c) : -1;
    if (dir === 'left') return c > 0 ? g.h(r, c - 1) : -1;
    return c < g.C ? g.h(r, c) : -1;
  }
  const DIRS = [['up', 'dirUp'], ['right', 'dirRight'], ['down', 'dirDown'], ['left', 'dirLeft']];
  const escAttr = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  function ptLabel(r, c) {
    const parts = [];
    for (const [d, k] of DIRS) {
      const e = edgeFrom(r, c, d); if (e < 0) continue;
      const v = G.edges[e];
      if (v) parts.push(t(k) + ': ' + t(v === LINE ? 'edgeLine' : 'edgeCross'));
    }
    let s = parts.length ? parts.join(', ') : t('ptEmpty');
    // el número de la casilla que queda abajo a la derecha del punto (si la hay)
    if (r < geom.R && c < geom.C && clues[r * geom.C + c] >= 0) s += ' · ' + t('ptClue', { n: clues[r * geom.C + c] });
    return escAttr(t('ptLbl', { r: r + 1, c: c + 1, s }));
  }
  function renderBoard() {
    if (!G) { board.innerHTML = ''; board.removeAttribute('aria-activedescendant'); return; }
    const g = geom, S = settings();
    const m = 0.5;
    board.setAttribute('viewBox', `${-m} ${-m} ${g.C + 2 * m} ${g.R + 2 * m}`);
    board.setAttribute('aria-label', t('appName') + ' · ' + lvName(G.level) + ' · ' + G.R + '×' + G.C);
    let h = '<g aria-hidden="true">';
    if (G.done) for (const i of insideCells()) h += `<rect class="inside" x="${i % g.C}" y="${(i / g.C) | 0}" width="1" height="1"/>`;
    for (const i of hl.cells) h += `<rect class="hint-cell" x="${i % g.C}" y="${(i / g.C) | 0}" width="1" height="1"/>`;
    for (const e of hl.edges) { const [x1, y1, x2, y2] = edgeXY(e); h += `<line class="hint-edge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width=".28"/>`; }
    for (let e = 0; e < g.NE; e++) {
      const v = G.edges[e];
      if (!v) continue;
      const [x1, y1, x2, y2] = edgeXY(e), bad = isBad(e) ? ' bad' : '';
      if (v === LINE) h += `<line class="ln${bad}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width=".12"/>`;
      else {
        const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, d = 0.09;
        h += `<path class="x${bad}" d="M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}" stroke-width=".045"/>`;
      }
    }
    for (let i = 0; i < g.NC; i++) {
      const n = clues[i]; if (n < 0) continue;
      let L = 0, X = 0;
      for (const e of g.cellEdges[i]) { if (G.edges[e] === LINE) L++; else if (G.edges[e] === CROSS) X++; }
      const cls = L > n || 4 - X < n ? ' over' : (S.dimDone && L === n && L + X === 4 ? ' done' : '');
      h += `<text class="clue${cls}" x="${(i % g.C) + 0.5}" y="${((i / g.C) | 0) + 0.53}" font-size=".6">${n}</text>`;
    }
    h += '</g>';
    // los puntos son las casillas de role="grid": una fila por fila de puntos, con nombre para lectores de pantalla
    for (let r = 0; r <= g.R; r++) {
      h += '<g role="row">';
      for (let c = 0; c <= g.C; c++) h += `<circle class="dot" id="cp-${r}-${c}" role="gridcell" aria-label="${ptLabel(r, c)}" cx="${c}" cy="${r}" r=".075"/>`;
      h += '</g>';
    }
    // cursor de teclado (solo visible tras usar las flechas, ver .kb en circuit.css)
    h += `<circle class="cur" aria-hidden="true" cx="${cur.c}" cy="${cur.r}" r=".22" fill="none" stroke-width=".05"/>`;
    board.innerHTML = h;
    board.setAttribute('aria-activedescendant', `cp-${cur.r}-${cur.c}`);
    renderInfo();
  }
  function renderInfo() {
    const strict = settings().errMode === 'strict';
    $('errPill').hidden = !strict;
    $('infoErrRow').hidden = !strict;
    $('timerPill').style.visibility = settings().timer ? 'visible' : 'hidden';
    if (!G) return;
    $('stLvl').textContent = lvName(G.level);
    $('time').textContent = fmtTime(G.time);
    $('errs').textContent = G.errors;
    $('infoLvl').textContent = lvName(G.level);
    $('infoSize').textContent = G.R + '×' + G.C;
    $('infoTech').textContent = hardestText();
    $('infoErr').textContent = G.errors;
    $('infoHints').textContent = G.hints;
    $('code').textContent = G.code;
    let ok = 0, total = 0;
    for (let e = 0; e < geom.NE; e++) if (sol[e] === LINE) { total++; if (G.edges[e] === LINE) ok++; }
    const pct = total ? Math.round((ok / total) * 100) : 0;
    $('infoPct').textContent = pct + ' %';
    $('pctBar').style.width = pct + '%';
  }
  function renderTools() {
    const off = !G || G.done || busy;
    $('crossBtn').classList.toggle('on', crossMode);
    $('crossBtn').setAttribute('aria-pressed', String(crossMode));
    $('undoBtn').disabled = off || !undoStack.length;
    $('redoBtn').disabled = off || !redoStack.length;
    ['crossBtn', 'restartBtn', 'hintBtn'].forEach((id) => { $(id).disabled = off; });
    $('pauseBtn').disabled = off;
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
    $('stBest').textContent = s.best ? fmtTime(s.best) : t('empty');
    $('stAvg').textContent = s.cleanWon ? fmtTime(s.cleanTotal / s.cleanWon) : t('empty');   // como el récord: sin pistas
    let wins = 0; for (const l in me().stats) wins += me().stats[l].won || 0;
    $('userSub').textContent = t('streakLine', { d: daysText(streakDays()), w: t('wonN', { n: wins }) });
  }
  function renderSettings() {
    const S = settings();
    document.querySelectorAll('.sw').forEach((s) => { s.classList.toggle('on', !!S[s.dataset.k]); s.setAttribute('aria-checked', String(!!S[s.dataset.k])); });
    document.querySelectorAll('#errMode button').forEach((b) => press1(b, b.dataset.v === S.errMode));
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

  // ── Drawing ─────────────────────────────────────────────────────────────────────────────────────────
  const canEdit = () => G && !G.done && !paused && !busy;
  function edgeAt(ev) {
    const ctm = board.getScreenCTM(); if (!ctm || !G) return -1;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    const g = geom, x = p.x, y = p.y;
    let best = -1, bd = 0.36;
    const hr = Math.round(y), hc = Math.floor(x);
    if (hr >= 0 && hr <= g.R && hc >= 0 && hc < g.C) { const d = Math.abs(y - hr); if (d < bd) { bd = d; best = g.h(hr, hc); } }
    const vc = Math.round(x), vr = Math.floor(y);
    if (vc >= 0 && vc <= g.C && vr >= 0 && vr < g.R) { const d = Math.abs(x - vc); if (d < bd) { bd = d; best = g.v(vr, vc); } }
    return best;
  }
  /** Returns 0 if nothing changed, 1 if it changed, 2 if it changed into a strict-mode error. */
  function setEdge(patch, e, v) {
    if (G.edges[e] === v) return 0;
    patch.push([e, G.edges[e], v]);
    let r = 1;
    if (settings().errMode === 'strict' && ((v === LINE && sol[e] !== LINE) || (v === CROSS && sol[e] === LINE))) { G.errors++; r = 2; }
    G.edges[e] = v;
    return r;
  }
  // one sound per changed edge, but never more than one every ~35 ms while dragging
  let lastEdgeSnd = 0;
  function edgeSound(v, r) {
    if (!r) return;
    const now = performance.now();
    if (r !== 2 && now - lastEdgeSnd < 35) return;
    lastEdgeSnd = now;
    snd(r === 2 ? 'error' : v === LINE ? 'line' : v === CROSS ? 'cross' : 'unline');
  }
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  board.addEventListener('pointerdown', (ev) => {
    board.classList.remove('kb');
    if (G) {
      const ctm = board.getScreenCTM();
      if (ctm) {
        const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
        cur = { r: Math.min(Math.max(Math.round(q.y), 0), G.R), c: Math.min(Math.max(Math.round(q.x), 0), G.C) };
      }
    }
    if (!canEdit() || (ev.button !== 0 && ev.button !== 2)) return;
    const e = edgeAt(ev);
    if (e < 0) return;
    ev.preventDefault();
    clearHint();
    const cur = G.edges[e];
    let v;
    if (ev.button === 2 || crossMode) v = cur === CROSS ? UNK : CROSS;
    else v = cur === UNK ? LINE : cur === LINE ? CROSS : UNK;
    paint = { v, patch: [], seen: new Set([e]), last: { x: ev.clientX, y: ev.clientY } };
    edgeSound(v, setEdge(paint.patch, e, v));
    board.setPointerCapture(ev.pointerId);
    renderBoard();
  });
  board.addEventListener('pointermove', (ev) => {
    if (!paint) return;
    // sample the path since the last event so a fast drag does not skip edges
    const last = paint.last || { x: ev.clientX, y: ev.clientY };
    const steps = Math.max(1, Math.ceil(Math.hypot(ev.clientX - last.x, ev.clientY - last.y) / 6));
    let changed = false, res = 0;
    for (let k = 1; k <= steps; k++) {
      const pt = { clientX: last.x + ((ev.clientX - last.x) * k) / steps, clientY: last.y + ((ev.clientY - last.y) * k) / steps };
      const e = edgeAt(pt);
      if (e < 0 || paint.seen.has(e)) continue;
      paint.seen.add(e);
      res = Math.max(res, setEdge(paint.patch, e, paint.v));
      changed = true;
    }
    paint.last = { x: ev.clientX, y: ev.clientY };
    edgeSound(paint.v, res);
    if (changed) renderBoard();
  });
  function endPaint() {
    if (!paint) return;
    const p = paint; paint = null;
    commit(p.patch);
  }
  board.addEventListener('pointerup', endPaint);
  board.addEventListener('pointercancel', endPaint);

  // Teclado: flechas mueven el cursor por los puntos; Mayús+flecha traza o borra la línea hacia ese lado
  // (y el cursor la sigue, para dibujar seguido); Ctrl+flecha pone o quita la cruz de ese lado.
  // Ctrl y no Alt: Alt+flecha es «atrás/adelante» en el navegador.
  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const STEP = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  board.addEventListener('keydown', (ev) => {
    const dir = ARROWS[ev.key];
    if (!dir || !G || ev.altKey || ev.metaKey || paused || busy) return;
    ev.preventDefault(); ev.stopPropagation();
    board.classList.add('kb');
    const [dr, dc] = STEP[dir];
    const nr = cur.r + dr, nc = cur.c + dc, inside = nr >= 0 && nr <= G.R && nc >= 0 && nc <= G.C;
    if (ev.shiftKey || ev.ctrlKey) {
      const e = edgeFrom(cur.r, cur.c, dir);
      if (e < 0 || !canEdit()) return;
      clearHint();
      const v = ev.ctrlKey ? (G.edges[e] === CROSS ? UNK : CROSS) : (G.edges[e] === LINE ? UNK : LINE);
      const patch = [];
      edgeSound(v, setEdge(patch, e, v));
      if (!ev.ctrlKey && inside) cur = { r: nr, c: nc };
      commit(patch);
      return;
    }
    if (inside) { cur = { r: nr, c: nc }; renderBoard(); }
  });
  board.addEventListener('blur', () => board.classList.remove('kb'));
  // al llegar con Tab se ve ya el cursor; con el ratón no
  board.addEventListener('focus', () => { try { if (board.matches(':focus-visible')) board.classList.add('kb'); } catch (_) {} });

  function commit(patch) {
    if (!patch.length) { renderBoard(); return; }
    undoStack.push(patch); if (undoStack.length > 800) undoStack.shift();
    // «Jugadas» cuenta al primer cambio, no al abrir: volver a entrar tras ganar ya no suma una partida
    if (G.counted === false) { G.counted = true; statsOf(G.level).played++; renderStats(); }
    redoStack = []; showErrors = false; hl.wrong = [];
    renderBoard(); renderTools(); save();
    checkComplete();
  }
  function undo() {
    if (!canEdit() || !undoStack.length) return;
    clearHint();
    const p = undoStack.pop();
    for (let k = p.length - 1; k >= 0; k--) G.edges[p[k][0]] = p[k][1];
    redoStack.push(p); renderBoard(); renderTools(); save(); snd('unline');
    checkComplete();   // deshacer una línea de más también puede dejar la solución
  }
  function redo() {
    if (!canEdit() || !redoStack.length) return;
    clearHint();
    const p = redoStack.pop();
    for (const [e, , v] of p) G.edges[e] = v;
    undoStack.push(p); renderBoard(); renderTools(); save(); snd('line');
    checkComplete();
  }
  function restart() {
    if (!canEdit()) return;
    confirmBox(t('confirmRestart'), t('yesRestart'), () => {
      clearHint();
      const patch = []; for (let e = 0; e < geom.NE; e++) if (G.edges[e]) patch.push([e, G.edges[e], UNK]), G.edges[e] = UNK;
      commit(patch); if (patch.length) snd('erase');
    });
  }
  function checkComplete() {
    const st = Int8Array.from(G.edges, (v) => (v === LINE ? LINE : CROSS));
    let same = true;
    for (let e = 0; e < geom.NE; e++) if ((st[e] === LINE) !== (sol[e] === LINE)) { same = false; break; }
    if (same) { win(); return; }
    if (E.isSolution(geom, noClues, st) && settings().errMode !== 'strict') {
      showToast(t('loopWrong'), t('showErrors'), () => { showErrors = true; renderBoard(); hideToast(); }, 'alert');
    }
  }

  // ── Hints ───────────────────────────────────────────────────────────────────────────────────────────
  function clearHint() {
    // también las marcas rojas de «no encajan» (hl.wrong): al descartar la pista no deben quedarse
    if (!hint && !hl.cells.length && !hl.edges.length && !hl.wrong.length) return;
    hint = null; hl.cells = []; hl.edges = []; hl.wrong = [];
    if (toastKind === 'hint') hideToast();
    renderBoard();
  }
  // One hint = one board position: asking again on the same position shows the same step and is not
  // counted again; the steps of a hint («Más ayuda») are part of that same hint (see hintSeen).
  function hintPress() {
    if (!canEdit()) return;
    const key = G.edges.join(',');
    if (!hint || hint.key !== key) {
      const seen = hintSeen && hintSeen.key === key ? hintSeen : null; // same position: same hint, same step
      hint = { key, step: seen ? seen.step : 0, data: seen ? seen.data : E.hint(G.R, G.C, G.clues, G.solution, Int8Array.from(G.edges)) };
    }
    showHintStep();
  }
  function nextHint() { if (hint) { hint.step++; showHintStep(); } }
  function showHintStep() {
    const d = hint.data;
    hl.cells = []; hl.edges = []; hl.wrong = [];
    if (!d) { hint = null; showToast(t('hintNone'), null, null, 'hint'); renderBoard(); return; }
    if (!hintSeen || hintSeen.key !== hint.key) G.hints++;
    hintSeen = { key: hint.key, step: hint.step, data: d };
    snd('hint');
    if (d.wrong) {
      hl.wrong = d.wrong.slice();
      showToast(t('hintWrong', { n: d.wrong.length }), t('removeThem'), () => {
        const patch = []; for (const e of d.wrong) { patch.push([e, G.edges[e], UNK]); G.edges[e] = UNK; }
        hint = null; commit(patch); hideToast();
      }, 'hint');
    } else if (hint.step === 0) {
      hl.cells = d.cells.slice();
      showToast(t('hintRegion'), t('moreHelp'), nextHint, 'hint');
    } else if (hint.step === 1) {
      hl.cells = d.cells.slice(); hl.edges = d.deductions.map((x) => x[0]);
      showToast(techLine(d.tech), t('moreHelp'), nextHint, 'hint');
    } else {
      const patch = [];
      for (const [e, v] of d.deductions) { patch.push([e, G.edges[e], v]); G.edges[e] = v; }
      hint = null;
      showToast(t('hintPlace'), null, null, 'hint');
      commit(patch);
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
    // the remaining unknown edges are not part of the loop
    for (let e = 0; e < geom.NE; e++) if (G.edges[e] !== LINE) G.edges[e] = UNK;
    const s = statsOf(G.level);
    if (G.counted === false) { G.counted = true; s.played++; }
    s.won++; s.total += G.time;
    if (G.hints === 0) { s.cleanWon++; s.cleanTotal += G.time; }
    // récord solo sin pistas: la primera victoria limpia o una que mejore el mejor tiempo limpio
    const record = G.hints === 0 && (!s.best || G.time < s.best);
    if (record) s.best = G.time;
    const st = me().streak;
    if (st.last !== today()) { st.days = st.last === today(1) ? st.days + 1 : 1; st.last = today(); }
    me().game = null;
    hideToast(); clearHint(); paint = null;
    renderAll();
    save(true);
    $('winLvl').textContent = lvName(G.level) + ' · ' + G.R + '×' + G.C;
    $('winRec').hidden = !record;
    $('winTime').textContent = fmtTime(G.time);
    $('winErrBox').hidden = settings().errMode !== 'strict';
    $('winErr').textContent = G.errors;
    $('winHints').textContent = G.hints;
    $('winStreak').textContent = daysText(st.days);
    // the loop is traced with the fanfare, then the result (only if this game is still the one on screen)
    const wonG = G, dur = traceLoop();
    snd('win');
    setTimeout(() => { if (G === wonG) openDlg('winDlg'); }, Math.max(700, dur + 150));
  }
  /** Win effect: an overlay path runs along the loop while the drawn lines and the inside wait dimmed.
   *  Pure decoration on top of the rendered board: a later renderBoard just drops it. Returns its length in ms. */
  function traceLoop() {
    if (SFX.reduced() || !board.animate) return 0;
    const g = geom, W = g.C + 1, adj = new Map();
    const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); };
    let n = 0;
    for (let e = 0; e < g.NE; e++) {
      if (G.edges[e] !== LINE) continue;
      const [x1, y1, x2, y2] = edgeXY(e), a = y1 * W + x1, b = y2 * W + x2;
      link(a, b); link(b, a); n++;
    }
    if (!n) return 0;
    // walk every loop (normally just one) into a single path
    let d = '';
    const seen = new Set();
    for (const start of adj.keys()) {
      if (seen.has(start)) continue;
      let prev = -1, cur = start;
      d += `M${start % W} ${(start / W) | 0}`;
      while (!seen.has(cur)) {
        seen.add(cur);
        const next = adj.get(cur).find((x) => x !== prev && (!seen.has(x) || x === start));
        if (next === undefined) break;
        if (next === start) { d += 'Z'; break; }
        d += `L${next % W} ${(next / W) | 0}`;
        prev = cur; cur = next;
      }
    }
    const dur = Math.round(Math.min(1200, Math.max(700, 400 + n * 5)));
    const NS = 'http://www.w3.org/2000/svg';
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', 'ln');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-width', '.14');
    p.setAttribute('stroke-linejoin', 'round');
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-dasharray', '1 1');
    p.setAttribute('stroke-dashoffset', '1');
    board.appendChild(p);
    p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' })
      .finished.then(() => p.remove(), () => p.remove());
    board.querySelectorAll('line.ln').forEach((el) => el.animate([{ opacity: 0.2 }, { opacity: 0.2 }], { duration: dur }));
    board.querySelectorAll('rect.inside').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: dur + 300 }));
    return dur;
  }
  $('winAgain').onclick = () => { closeDlg('winDlg'); go(G.level); };
  $('winLevel').onclick = () => { closeDlg('winDlg'); MENU.open('new'); };
  $('winClose').onclick = () => closeDlg('winDlg');

  // ── Side panel ──────────────────────────────────────────────────────────────────────────────────────
  function buildLevels() {
    for (let l = 1; l <= LEVEL_COUNT; l++) {
      const b = document.createElement('button');
      b.className = 'lvl';
      b.innerHTML = '<span class="n"></span><small class="sz"></small>';
      b.querySelector('.n').textContent = lvName(l);
      b.querySelector('.sz').textContent = sizeOf(l);
      b.title = lvName(l) + ' · ' + sizeOf(l);
      b.onclick = () => { uiLevel = statLevel = l; settings().level = l; renderLevels(); renderStats(); save(); refill(); };
      $('levels').appendChild(b);
      const tb = document.createElement('button');
      tb.textContent = lvName(l);
      tb.onclick = () => { statLevel = l; renderStats(); };
      $('statTabs').appendChild(tb);
    }
  }
  $('genBtn').onclick = () => requestNew(uiLevel);
  $('codeBtn').onclick = () => { const f = $('codeForm'); f.hidden = !f.hidden; $('codeErr').hidden = true; if (!f.hidden) $('codeInput').focus(); };
  $('codeForm').onsubmit = (e) => {
    e.preventDefault();
    const d = E.decodeCode($('codeInput').value);
    // un código de otra versión del motor daría otro tablero: se avisa en vez de jugarlo
    const bad = !d ? 'codeInvalid' : d.version !== E.ENGINE_VERSION ? 'codeOtherVersion' : '';
    if (bad) { $('codeErr').textContent = t(bad); $('codeErr').hidden = false; return; }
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
  const secExp = (h) => h.setAttribute('aria-expanded', String(!h.parentElement.classList.contains('closed')));
  document.querySelectorAll('.sec-h').forEach((h) => { secExp(h); h.onclick = () => { h.parentElement.classList.toggle('closed'); secExp(h); }; });
  document.querySelectorAll('.sw').forEach((s) => { s.onclick = () => { const S = settings(); S[s.dataset.k] = !S[s.dataset.k]; renderSettings(); renderBoard(); save(); }; });
  document.querySelectorAll('#errMode button').forEach((b) => { b.onclick = () => { settings().errMode = b.dataset.v; renderSettings(); renderBoard(); save(); }; });
  document.querySelectorAll('#themeSeg button').forEach((b) => { b.onclick = () => { settings().theme = b.dataset.v; renderSettings(); applyTheme(); save(); }; });
  document.querySelectorAll('#soundSeg button').forEach((b) => { b.onclick = () => { settings().sound = b.dataset.v; SFX.setLevel(b.dataset.v); renderSettings(); save(); snd('tap'); }; });
  const openDrawer = () => $('app').classList.add('drawer');
  const closeDrawer = () => $('app').classList.remove('drawer');
  $('menuBtn').onclick = openDrawer;
  $('drawerClose').onclick = closeDrawer;
  $('main').addEventListener('pointerdown', (e) => { if (!e.target.closest('#menuBtn')) closeDrawer(); });

  $('crossBtn').onclick = () => { crossMode = !crossMode; renderTools(); };
  $('undoBtn').onclick = undo;
  $('redoBtn').onclick = redo;
  $('restartBtn').onclick = restart;
  $('hintBtn').onclick = hintPress;
  $('pauseBtn').onclick = () => setPause(!paused);
  $('resumeBtn').onclick = () => { setPause(false); board.focus({ preventScroll: true }); };   // el botón desaparece: el foco vuelve al tablero
  document.addEventListener('pointerdown', (e) => {
    if (toastKind === 'hint' && !e.target.closest('#toast, #hintBtn, #board')) clearHint();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') {
      if ($('confirmDlg').classList.contains('show')) $('confirmNo').click();
      else if ($('winDlg').classList.contains('show')) $('winClose').click();
      else { hideToast(); clearHint(); closeDrawer(); }
      return;
    }
    if ($('winDlg').classList.contains('show') || $('confirmDlg').classList.contains('show')) return;
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'x') { crossMode = !crossMode; renderTools(); }
    else if (k === 'h') hintPress();
    else if (k === 'n') { if (!busy) requestNew(G ? G.level : uiLevel); }
    // Espacio sobre un botón lo pulsa (teclado); solo pausa si el foco no está en un control
    else if (k === 'p' || (k === ' ' && !e.target.closest('button, select'))) { e.preventDefault(); if (G && !G.done) setPause(!paused); }
  });

  // ── Menú Classic Games (menu.js): portada, nueva partida, estadísticas, ajustes y cómo se juega ─────────
  const MENU = window.ClassicMenu;
  function mountMenu() {
    MENU.mount({
      lang, t, infoId: 'infoLvl', startBtn: '#genBtn', cols: 6, keys: t('keysHowto'),
      levels: t('lv').map((name, i) => { const c = E.LEVELS[i + 1]; return { name, art: MENU.ART.grid(c.R, c.C, true), sub: sizeOf(i + 1), desc: techName(TIER_TECH[c.tier]) }; }),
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
    renderTools();
    await Promise.all([loadUser(), loadDB()]);
    $('storeNote').hidden = storeMode !== 'local';
    SFX.init({ level: settings().sound });
    applyTheme();
    renderUser();
    if (!E.LEVELS[settings().level]) settings().level = DEFAULTS.level;   // nivel guardado dañado: el de siempre
    uiLevel = statLevel = settings().level;
    const saved = me().game;
    if (saved && !saved.done && saved.clues && saved.solution && Array.isArray(saved.edges)) {
      G = saved; derive(); loadHistory();
      uiLevel = statLevel = G.level;
      renderAll();
    } else renderAll(); // sin partida a medias no se crea ninguna: se elige en el menú
    mountMenu();
    MENU.open();
    setTimeout(refill, 1500);
  }
  init();
})();
