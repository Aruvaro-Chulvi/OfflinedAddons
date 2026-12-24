/* Chess addon for Offlined — the panel. MIT licence. */
(function () {
  'use strict';

  const ID = 'chess';
  const C = window.ChessEngine;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const W = C.WHITE, Bk = C.BLACK;
  const TYPE = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

  // ── Language ────────────────────────────────────────────────────────────────────────────────────────
  const I18N = window.CHESS_I18N;
  let lang = (params.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!I18N[lang]) lang = 'en';
  const t = (k, vars) => {
    let s = I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.en[k];
    if (vars && typeof s === 'string') for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  };
  // plurales: la clave puede ser {one, few, many, other…} (formas de Intl.PluralRules); pt es el de Portugal (0 va en plural)
  const plural = new Intl.PluralRules(lang === 'pt' ? 'pt-PT' : lang);
  const tn = (k, n, vars) => {
    const v = I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.en[k];
    const s = typeof v === 'string' ? v : (v[plural.select(n)] || v.other);
    return s.split('{n}').join(n).replace(/\{(\w+)\}/g, (m, x) => (vars && x in vars ? vars[x] : m));
  };
  const lvName = (l) => t('lv')[l - 1];
  document.documentElement.lang = lang;
  if (lang === 'ar') document.documentElement.dir = 'rtl';
  function applyTexts() {
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tt]').forEach((el) => { el.title = t(el.dataset.tt); el.setAttribute('aria-label', t(el.dataset.tt)); });
    // tools keep a name when their label is hidden in narrow windows: tooltip + screen readers
    document.querySelectorAll('.tool').forEach((b) => { const l = b.querySelector('.l[data-t]'); if (l && !b.dataset.tt) { b.title = l.textContent; b.setAttribute('aria-label', l.textContent); } });
    document.querySelectorAll('#clockSeg button').forEach((b) => { if (b.dataset.v !== '0') b.textContent = t('min', { n: b.dataset.v }); });
    // los interruptores se llaman como el texto de su fila; los grupos de segmentos, como su etiqueta
    document.querySelectorAll('.sw').forEach((s) => { const l = s.previousElementSibling; if (l) s.setAttribute('aria-label', l.textContent); });
    document.querySelectorAll('.opt > .seg').forEach((g) => { const l = g.previousElementSibling; g.setAttribute('role', 'group'); if (l) g.setAttribute('aria-label', l.textContent); });
    $('board').setAttribute('aria-label', t('board'));
  }
  // las piezas dibujadas son decorativas: el nombre accesible lo dan la casilla o el botón
  const PZ = (type, color, extra) => `<svg aria-hidden="true" class="pz ${color === undefined ? 'line' : color === W ? 'w' : 'b'}${extra ? ' ' + extra : ''}"><use href="#p-${type}"/></svg>`;

  // ── Theme ───────────────────────────────────────────────────────────────────────────────────────────
  let DB = null, storeMode = 'offlined', saveTimer = null;
  let offlinedTheme = params.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function applyTheme() {
    const pref = DB ? settings().theme : 'auto';
    document.documentElement.dataset.theme = pref === 'auto' ? offlinedTheme : pref;
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin) return; // solo Offlined (mismo origen) cambia el tema
    if (e.data && e.data.type === 'theme' && (e.data.value === 'light' || e.data.value === 'dark')) { offlinedTheme = e.data.value; applyTheme(); }
  });
  applyTheme();

  // ── Storage (one object, a section per Offlined user) ───────────────────────────────────────────────
  const DEFAULTS = { legal: true, last: true, coords: true, sound: 'soft', theme: 'auto', level: 2, color: 'w', clock: 0 };
  // sounds and effects (engine/puzzle-fx.js)
  const SFX = window.PuzzleFX;
  const snd = (name, opts) => { try { SFX.play(name, opts); } catch (_) {} };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function normDB(d) {
    if (!d || typeof d !== 'object') d = {};
    d.v = 1;
    d.users = d.users && typeof d.users === 'object' ? d.users : {};
    return d;
  }
  async function fetchDB() {
    const r = await fetch(`/api/addons/${ID}/storage`, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    return normDB((await r.json()).data);
  }
  // Partidas terminadas mientras se guardaba en el navegador: al volver el almacén de Offlined se suman a lo que haya allí.
  let sessionLog = [], localSettings0 = '', reconnectTimer = null;
  async function loadDB() {
    // Offlined puede estar aún arrancando: unos reintentos cortos antes de rendirse al navegador
    for (let i = 0; i < 4; i++) {
      try { DB = await fetchDB(); storeMode = 'offlined'; return; } catch (_) { if (i < 3) await sleep(500 * (i + 1)); }
    }
    storeMode = 'local';
    try { DB = JSON.parse(localStorage.getItem('ofl_chess') || '{}'); } catch (__) { DB = {}; }
    DB = normDB(DB);
    scheduleReconnect();
  }
  function scheduleReconnect() { clearTimeout(reconnectTimer); reconnectTimer = setTimeout(tryReconnect, 15000); }
  /** En modo local, vuelve al almacén de Offlined en cuanto responda y le fusiona lo jugado en esta sesión. */
  async function tryReconnect() {
    if (storeMode !== 'local') return;
    let srv;
    try { srv = await fetchDB(); } catch (_) { scheduleReconnect(); return; }
    if (storeMode !== 'local') return;
    const mine = me(), su = srv.users[UID] || (srv.users[UID] = {});
    for (const r of sessionLog) recordResult(su, r.level, r.out, r.helped);
    sessionLog = [];
    // ajustes: si se tocaron en esta sesión mandan los locales; si no, los de Offlined
    const touched = JSON.stringify(mine.settings) !== localSettings0;
    su.settings = touched ? mine.settings : Object.assign({}, DEFAULTS, su.settings || {});
    su.game = mine.game || null; // la partida en curso es la de esta sesión
    DB = srv; storeMode = 'offlined';
    $('storeNote').hidden = true;
    applyTheme(); try { SFX.setLevel(settings().sound); } catch (_) {}
    renderAll();
    save(true);
    toast(t('storeBack'));
  }
  function save(now) { clearTimeout(saveTimer); saveTimer = setTimeout(doSave, now ? 0 : 600); }
  let saveWarned = false, saveRetryMs = 5000;
  function doSave() {
    if (!DB) return;
    if (storeMode === 'local') { try { localStorage.setItem('ofl_chess', JSON.stringify(DB)); } catch (_) {} return; }
    const body = JSON.stringify({ data: DB });
    fetch(`/api/addons/${ID}/storage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 })
      .then((r) => { if (!r.ok) throw new Error(r.status); saveWarned = false; saveRetryMs = 5000; })
      .catch(() => {
        // copia de reserva en el navegador y nuevo intento más tarde; se avisa una sola vez hasta que vuelva a ir bien
        try { localStorage.setItem('ofl_chess', JSON.stringify(DB)); } catch (_) {}
        if (!saveWarned) { saveWarned = true; toast(t('saveFailed')); }
        clearTimeout(saveTimer); saveTimer = setTimeout(doSave, saveRetryMs);
        saveRetryMs = Math.min(60000, saveRetryMs * 2);
      });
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
  const statsOf = (l) => { const s = me().stats; return s[l] || (s[l] = { won: 0, draw: 0, lost: 0, wonHelped: 0 }); };
  /** Suma un resultado a las estadísticas y la racha de un usuario (también al fusionar lo jugado sin almacén). */
  function recordResult(u, level, out, helped) {
    const st = u.stats || (u.stats = {});
    const s = st[level] || (st[level] = { won: 0, draw: 0, lost: 0, wonHelped: 0 });
    u.streak = u.streak || 0;
    if (out === 'win') { s.won++; if (helped) s.wonHelped++; u.streak = helped ? 0 : u.streak + 1; }
    else if (out === 'draw') { s.draw++; u.streak = 0; }
    else { s.lost++; u.streak = 0; }
  }

  // ── Game state ──────────────────────────────────────────────────────────────────────────────────────
  // G (saved): {moves:[uci], level, me:0|1, clock:{base, t:[msWhite, msBlack]}|null, helped, result:{result, reason}|null}
  let G = null, pos = null, legal = [], sel = -1, userFlip = false, thinking = false, endShown = false;
  let worker = null, jobId = 0, turnStart = 0, hintArrow = null, drag = null;
  let clockPaused = document.visibilityState === 'hidden'; // ventana oculta: los relojes no corren

  function rebuild() {
    // replay only the legal prefix: a saved game with a bad move (older versions) is cut there instead of freezing
    const p = C.fromMoves([]);
    let n = 0;
    for (const u of G.moves) { const m = p.fromUci(u); if (!m) break; p.make(m); n++; }
    if (n < G.moves.length) G.moves.length = n;
    pos = p;
    legal = G.result ? [] : pos.legalMoves();
  }
  /** The promotion choice belongs to one position: close it whenever the game moves on. */
  function closePromo() { closeDlg($('promo')); }
  const myTurn = () => G && !G.result && pos.side === G.me && !thinking;

  function newGame() {
    const S = settings();
    const meColor = S.color === 'r' ? (Math.random() < 0.5 ? W : Bk) : S.color === 'b' ? Bk : W;
    const base = (+S.clock || 0) * 60000;
    G = { moves: [], level: S.level, me: meColor, clock: base ? { base, t: [base, base] } : null, helped: false, result: null };
    me().game = G;
    stopWorker();
    closePromo();
    clearSlides();
    MENU.hide(); clockPaused = document.visibilityState === 'hidden';
    sel = -1; userFlip = false; hintArrow = null; endShown = false;
    rebuild();
    turnStart = performance.now();
    renderAll();
    save();
    closeDrawer();
    if (pos.side !== G.me) engineTurn();
  }
  // ── Diálogos: foco dentro al abrir y de vuelta a donde estaba al cerrar ──────────────────────────────
  const dlgReturn = new Map();
  function openDlg(el, focusEl) {
    if (!el.classList.contains('show')) dlgReturn.set(el, document.activeElement);
    el.classList.add('show');
    const f = focusEl || el.querySelector('button');
    if (f) setTimeout(() => { if (el.classList.contains('show')) f.focus(); }, 0);
  }
  function closeDlg(el) {
    if (!el.classList.contains('show')) return;
    el.classList.remove('show');
    const back = dlgReturn.get(el); dlgReturn.delete(el);
    if (back && back.isConnected && back !== document.body && back.focus) back.focus();
  }
  /** El diálogo abierto que está encima (para Tab y Escape). */
  const topDlg = () => ['confirmDlg', 'endDlg', 'promo'].map($).find((d) => d.classList.contains('show')) || null;

  let pendingConfirm = null;
  function confirmBox(text, yes, fn) {
    $('confirmText').textContent = text; $('confirmYes').textContent = yes;
    pendingConfirm = fn; openDlg($('confirmDlg'), $('confirmNo'));
  }
  $('confirmYes').onclick = () => { closeDlg($('confirmDlg')); const f = pendingConfirm; pendingConfirm = null; if (f) f(); };
  $('confirmNo').onclick = () => { closeDlg($('confirmDlg')); pendingConfirm = null; };
  function requestNew() {
    // decisión de diseño: dejar a medias una partida empezada cuenta como abandono (derrota y racha a 0), igual que rendirse
    if (G && !G.result && G.moves.length >= 2) confirmBox(t('confirmNew'), t('yesNew'), () => {
      if (G && !G.result) { spendClock(); finish(G.me === W ? '0-1' : '1-0', 'resign'); }
      newGame();
    });
    else newGame();
  }

  // ── Worker (the computer thinks there) ──────────────────────────────────────────────────────────────
  // Nunca se cuelga el turno: si el worker no carga o falla, se repite en la página (inlineWorker); si también falla,
  // se responde «sin resultado» y engineTurn juega una jugada legal cualquiera.
  function inlineWorker() {
    const w = { onmessage: null, inline: true, terminate() { w.dead = true; } };
    w.postMessage = (m) => setTimeout(() => {
      if (w.dead) return;
      let data;
      try {
        if (m.type === 'think') data = { type: 'move', id: m.id, result: C.think(m.moves, m.level, { timeMs: m.timeMs }) };
        else data = { type: 'draw', id: m.id, accept: C.acceptsDraw(m.moves, m.engineColor) };
      } catch (err) { data = { type: 'error', id: m.id, message: String((err && err.message) || err) }; }
      if (!w.dead && w.onmessage) w.onmessage({ data });
    }, 30);
    return w;
  }
  let workerBroken = false; // el archivo del worker no carga aquí: el resto de la sesión se piensa en la página
  function getWorker() {
    if (worker) return worker;
    if (!workerBroken) { try { worker = new Worker('worker.js'); } catch (_) { workerBroken = true; } }
    if (!worker) worker = inlineWorker();
    const w = worker;
    w.onmessage = onWorker;
    if (!w.inline) w.onerror = w.onmessageerror = (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); workerFailed(w); };
    return w;
  }
  function workerFailed(w) {
    if (worker !== w) return;
    workerBroken = true;
    try { w.terminate(); } catch (_) {}
    worker = null;
    for (const id in pending) runInline(pending[id]);
  }
  function runInline(job) {
    if (job.inline) { resolveJob(job.msg.id, fallbackReply(job.msg)); return; }
    job.inline = true;
    const w = inlineWorker(); w.onmessage = onWorker; job.w = w;
    w.postMessage(job.msg);
  }
  /** Respuesta segura cuando no hay motor: sin jugada (engineTurn elige una legal), sin pista, tablas rechazadas. */
  const fallbackReply = (msg) => (msg.type === 'draw' ? { type: 'draw', id: msg.id, accept: false } : { type: 'move', id: msg.id, result: null });
  function stopWorker() {
    if (worker) { worker.terminate(); worker = null; }
    for (const id in pending) { const j = pending[id]; clearTimeout(j.timer); if (j.w) j.w.terminate(); delete pending[id]; }
    thinking = false; jobId++;
  }
  const pending = {};
  function ask(msg) {
    const id = ++jobId;
    return new Promise((res) => {
      const job = pending[id] = { res, msg: Object.assign({ id }, msg), inline: false };
      // vigilante: un worker que ni responde ni da error (colgado) no deja la partida esperando para siempre
      job.timer = setTimeout(() => {
        if (pending[id] !== job) return;
        if (worker && !worker.inline) { try { worker.terminate(); } catch (_) {} worker = null; }
        resolveJob(id, fallbackReply(job.msg));
      }, (msg.timeMs || 3000) + 20000);
      getWorker().postMessage(job.msg);
    });
  }
  function resolveJob(id, m) {
    const job = pending[id];
    if (!job) return;
    delete pending[id];
    clearTimeout(job.timer);
    if (+id === jobId) job.res(m);
  }
  function onWorker(e) {
    const m = e.data || {}, job = pending[m.id];
    if (!job) return;
    if (m.type === 'error') { runInline(job); return; } // falló el motor: otra vez en la página; si ya era ahí, respuesta segura
    resolveJob(m.id, m);
  }

  function engineTurn() {
    if (!G || G.result) return;
    thinking = true; renderStatus(); renderTools();
    const started = performance.now();
    // el tiempo de cada nivel lo pone el motor (LEVELS); aquí solo se recorta con reloj, a 1/30 de lo que le quede
    const timeMs = G.clock ? Math.max(150, G.clock.t[pos.side] / 30) : undefined;
    const forGame = G;
    ask({ type: 'think', moves: G.moves.slice(), level: G.level, timeMs }).then((m) => {
      if (G !== forGame || !thinking) return;
      const wait = Math.max(0, 450 - (performance.now() - started));
      setTimeout(() => {
        if (G !== forGame || !thinking) return;
        thinking = false;
        const before = G.moves.length;
        if (m.type === 'move' && m.result) applyMove(m.result.uci);
        // sin jugada válida del motor: una legal cualquiera, para que la partida nunca se quede parada
        if (G === forGame && !G.result && G.moves.length === before && pos.side !== G.me && legal.length) {
          applyMove(pos.uci(legal[(Math.random() * legal.length) | 0]));
        } else if (G.moves.length === before) renderAll();
      }, wait);
    });
  }

  // ── Moves ───────────────────────────────────────────────────────────────────────────────────────────
  function spendClock() {
    if (!G.clock || G.result) return;
    const now = performance.now();
    // con la ventana oculta el reloj está parado (al ocultarse ya se cobró hasta ese momento): si el motor
    // termina de pensar estando oculta, ese rato no se le descuenta
    if (!clockPaused) G.clock.t[pos.side] = Math.max(0, G.clock.t[pos.side] - (now - turnStart));
    turnStart = now;
  }
  /** Apply a move. noSlide: the piece is already there (dropped by drag), so it does not glide. */
  function applyMove(uci, noSlide) {
    if (!G || G.result || !legal.some((m) => pos.uci(m) === uci)) return;   // never store a move that is not legal now
    closePromo();
    spendClock();
    const info = moveInfo(pos.board, uci);
    const mover = pos.side, said = moveText(pos.board, uci);
    G.moves.push(uci);
    hintArrow = null; sel = -1;
    rebuild();
    const st = pos.status();
    // lector de pantalla: quién movió qué (la del ordenador es la que importa; la propia confirma la jugada)
    announce(t(mover === G.me ? 'youMove' : 'aiMove', said) + (said.extra ? ', ' + said.extra : '') +
      (st.over && st.reason === 'checkmate' ? ', ' + t('r_checkmate') : pos.inCheck() ? ', ' + t('check') : ''));
    if (st.over) finish(st.result, st.reason);
    clearSlides();
    renderAll();
    // the piece glides; its sound lands with it
    const land = !noSlide && slide(info.pairs) ? SLIDE_MS / 1000 : 0;
    snd(info.kind, { delay: land });
    if (pos.inCheck()) {
      if (!G.result) snd('check', { delay: land + 0.12 });
      pulseCheck(land * 1000);
    }
    save();
    if (!G.result && pos.side !== G.me) engineTurn();
  }
  function tryMove(from, to, noSlide) {
    const cand = legal.filter((m) => C.mFrom(m) === from && C.mTo(m) === to);
    if (!cand.length) return false;
    if (cand.length > 1) { askPromo(cand, noSlide); return true; }
    applyMove(pos.uci(cand[0]), noSlide);
    return true;
  }
  function askPromo(cand, noSlide) {
    const box = $('promoPieces'); box.innerHTML = '';
    const forGame = G, forPly = G.moves.length, uciOf = (m) => pos.uci(m);
    for (const pr of [C.Q, C.R, C.B, C.N]) {
      const m = cand.find((x) => C.mPromo(x) === pr);
      if (!m) continue;
      const u = uciOf(m);
      const b = document.createElement('button');
      b.innerHTML = PZ(TYPE[pr], G.me);
      b.setAttribute('aria-label', t('pn')[pr - 1]); b.title = t('pn')[pr - 1];
      b.onclick = () => {
        closePromo();
        if (G !== forGame || G.moves.length !== forPly || G.result) { sel = -1; renderBoard(); return; }   // the game moved on
        applyMove(u, noSlide);
      };
      box.appendChild(b);
    }
    openDlg($('promo'));
  }
  /** Close the promotion choice without moving (Escape or a click outside the pieces). */
  function cancelPromo() { closeDlg($('promo')); sel = -1; renderBoard(); }

  function resultFor(result) { // from my side
    if (result === '1/2-1/2') return 'draw';
    return (result === '1-0') === (G.me === W) ? 'win' : 'loss';
  }
  function finish(result, reason) {
    if (G.result) return;
    G.result = { result, reason };
    stopWorker();
    closePromo();
    const out = resultFor(result), u = me();
    recordResult(u, G.level, out, G.helped);
    if (storeMode === 'local') sessionLog.push({ level: G.level, out, helped: G.helped });
    u.game = null;
    legal = [];
    save(true);
    setTimeout(showEnd, 500);
  }
  function showEnd() {
    if (!G || !G.result || endShown) return;
    endShown = true;
    const out = resultFor(G.result.result), s = statsOf(G.level);
    $('endTitle').textContent = out === 'win' ? t('win') : out === 'loss' ? t('loss') : t('drawT');
    $('endBadge').classList.toggle('lose', out !== 'win');
    $('endBadge').innerHTML = PZ(out === 'draw' ? 'p' : 'k', undefined);
    const moves = Math.ceil(G.moves.length / 2);
    $('endSub').textContent = t('endSub', { reason: t('r_' + G.result.reason), moves: tn('movesN', moves), lv: lvName(G.level) }) + (G.helped ? ' · ' + t('withHelp') : '');
    $('endW').textContent = s.won; $('endD').textContent = s.draw; $('endL').textContent = s.lost;
    snd(out === 'win' ? 'win' : out === 'loss' ? 'lose' : 'draw');
    renderAll();
    openDlg($('endDlg'), $('endAgain'));
  }
  $('endAgain').onclick = () => { closeDlg($('endDlg')); newGame(); };
  $('endClose').onclick = () => closeDlg($('endDlg'));
  $('endPgn').onclick = () => copyPgn();

  // ── Board ───────────────────────────────────────────────────────────────────────────────────────────
  // role=grid con 8 filas (display:contents en CSS) y una celda enfocable por casilla
  const board = $('board'), sqEls = [];
  for (let r = 0; r < 8; r++) {
    const row = document.createElement('div'); row.className = 'row'; row.setAttribute('role', 'row');
    for (let c = 0; c < 8; c++) {
      const d = document.createElement('div');
      d.setAttribute('role', 'gridcell'); d.tabIndex = -1;
      row.appendChild(d); sqEls.push(d);
    }
    board.appendChild(row);
  }
  let kbSq = -1; // casilla con el foco de teclado (0x88): una sola casilla tiene tabindex=0 (roving tabindex)

  // ── Nombres para el lector de pantalla ─────────────────────────────────────────────────────────────
  const pieceName = (p) => t((p >> 3) === W ? 'pw' : 'pb')[(p & 7) - 1];
  /** Texto de una jugada sobre el tablero b (antes de hacerla): {piece, from, to, extra}. */
  function moveText(b, uci) {
    const from = C.sqParse(uci.slice(0, 2)), to = C.sqParse(uci.slice(2, 4)), p = b[from];
    const parts = [];
    let victim = b[to];
    if (!victim && (p & 7) === C.P && (to & 7) !== (from & 7)) victim = b[(from & 0x70) | (to & 7)]; // al paso
    if (victim) parts.push(t('mvTakes', { piece: pieceName(victim) }));
    if (uci.length > 4) parts.push(t('mvPromo', { piece: t('pn')['pnbrqk'.indexOf(uci[4])] }));
    return { piece: p ? pieceName(p) : '', from: uci.slice(0, 2), to: uci.slice(2, 4), extra: parts.join(', ') };
  }
  function announce(text) {
    const el = $('sr');
    el.textContent = '';
    setTimeout(() => { el.textContent = text; }, 60); // vaciar y volver a escribir: así se anuncia aunque se repita el texto
  }
  function sqLabel(s, p, isSel, isDest) {
    const name = C.sqName(s);
    let l = p ? t('sqPiece', { piece: pieceName(p), sq: name }) : t('sqEmpty', { sq: name });
    if (isSel) l += ', ' + t('sqSel');
    if (isDest) l += ', ' + t('sqDest');
    return l;
  }
  const flipped = () => (G ? G.me === Bk : false) !== userFlip;
  function sqOfIndex(k) { // display index (row-major from the top) → 0x88 square
    const row = k >> 3, col = k & 7;
    return flipped() ? row * 16 + (7 - col) : (7 - row) * 16 + col;
  }
  function indexOfSq(s) { const r = s >> 4, f = s & 7; return flipped() ? r * 8 + (7 - f) : (7 - r) * 8 + f; }
  function sqAtPoint(x, y) {
    const rc = board.getBoundingClientRect();
    const col = Math.floor(((x - rc.left) / rc.width) * 8), row = Math.floor(((y - rc.top) / rc.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
    return sqOfIndex(row * 8 + col);
  }

  function renderBoard() {
    const S = settings();
    const b = pos ? pos.board : new Int8Array(128);
    const last = G && G.moves.length ? G.moves[G.moves.length - 1] : null;
    const lastF = last ? C.sqParse(last.slice(0, 2)) : -1, lastT = last ? C.sqParse(last.slice(2, 4)) : -1;
    const dests = sel >= 0 && S.legal ? legal.filter((m) => C.mFrom(m) === sel).map((m) => C.mTo(m)) : [];
    const checkSq = pos && !G.result && pos.inCheck() ? pos.king[pos.side] : (G && G.result && G.result.reason === 'checkmate' ? pos.king[pos.side] : -1);
    const bottomRow = 7, leftCol = 0;
    if (kbSq < 0) kbSq = C.sqParse(G && G.me === Bk ? 'e7' : 'e2');
    const hadFocus = board.contains(document.activeElement);
    for (let k = 0; k < 64; k++) {
      const s = sqOfIndex(k), r = s >> 4, f = s & 7, el = sqEls[k];
      let cls = 'sq ' + ((r + f) % 2 ? 'l' : 'd');
      if (S.last && (s === lastF || s === lastT)) cls += ' last';
      if (s === sel) cls += ' sel';
      if (s === checkSq) cls += ' check';
      if (drag && drag.moved && drag.sq === s) cls += ' dragging';
      let html = '';
      const p = b[s];
      if (p) html += PZ(TYPE[p & 7], p >> 3);
      if (dests.includes(s)) html += p ? '<div class="ring"></div>' : '<div class="dot"></div>';
      if (S.coords) {
        const row = k >> 3, col = k & 7;
        if (row === bottomRow) html += `<span class="co f">${'abcdefgh'[f]}</span>`;
        if (col === leftCol) html += `<span class="co r">${r + 1}</span>`;
      }
      if (el.className !== cls) el.className = cls;
      const ti = s === kbSq ? 0 : -1;
      if (el.tabIndex !== ti) el.tabIndex = ti;
      const lab = sqLabel(s, p, s === sel, dests.includes(s));
      if (el._l !== lab) { el.setAttribute('aria-label', lab); el.setAttribute('aria-selected', s === sel ? 'true' : 'false'); el._l = lab; }
      if (el._h !== html) {
        el.innerHTML = html; el._h = html;
        // a piece still gliding into this square: its new element picks the glide up where it was
        const sl = slides.find((x) => x.to === s);
        if (sl) startSlide(sl);
      }
    }
    // al girar el tablero la casilla enfocada cambia de celda: el foco la sigue
    const fe = sqEls[indexOfSq(kbSq)];
    if (hadFocus && document.activeElement !== fe) fe.focus();
    renderArrow();
  }

  // ── Teclado: flechas por el tablero (en pantalla, también girado), Intro/Espacio elige pieza y luego destino ──
  function activateSq(s) {
    if (!G || G.result) return;
    if (!myTurn()) { snd('error'); return; }
    const p = pos.board[s];
    if (sel >= 0 && s !== sel && tryMove(sel, s)) return;
    if (p && (p >> 3) === G.me) sel = sel === s ? -1 : s;
    else if (sel >= 0) { snd('error'); return; } // destino no válido: se mantiene la pieza elegida
    renderBoard();
  }
  board.addEventListener('keydown', (e) => {
    const k = sqEls.indexOf(e.target);
    if (k < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    let row = k >> 3, col = k & 7;
    switch (e.key) {
      case 'ArrowUp': row--; break;
      case 'ArrowDown': row++; break;
      case 'ArrowLeft': col--; break;
      case 'ArrowRight': col++; break;
      case 'Home': col = 0; break;
      case 'End': col = 7; break;
      case 'PageUp': row = 0; break;
      case 'PageDown': row = 7; break;
      case 'Enter': case ' ': e.preventDefault(); activateSq(sqOfIndex(k)); return;
      default: return;
    }
    e.preventDefault();
    row = Math.max(0, Math.min(7, row)); col = Math.max(0, Math.min(7, col));
    kbSq = sqOfIndex(row * 8 + col);
    renderBoard();
    sqEls[row * 8 + col].focus();
  });
  board.addEventListener('focusin', (e) => {
    const k = sqEls.indexOf(e.target);
    if (k >= 0 && sqOfIndex(k) !== kbSq) { kbSq = sqOfIndex(k); renderBoard(); }
  });

  // ── Slides: a moved piece glides from its old square (FLIP with the Web Animations API) ─────────────
  // The board keeps each square's markup until it changes, so clock ticks never touch a gliding piece;
  // if a square is rebuilt mid-glide (selection dots, flip), renderBoard starts the glide again at the same point.
  const SLIDE_MS = 170;
  let slides = []; // [{from, to, t0, anim}] in 0x88 squares
  /** What a move does on board b (before it): squares that glide and the sound it makes. */
  function moveInfo(b, uci) {
    const from = C.sqParse(uci.slice(0, 2)), to = C.sqParse(uci.slice(2, 4)), p = b[from];
    const pairs = [[from, to]];
    let kind = 'move';
    if ((p & 7) === C.K && Math.abs((to & 7) - (from & 7)) === 2) { // castling: the rook glides too
      const r = from & 0x70, long = (to & 7) === 2;
      pairs.push([r + (long ? 0 : 7), r + (long ? 3 : 5)]);
      kind = 'castle';
    } else if (uci.length > 4) kind = 'promote';
    else if (b[to] || ((p & 7) === C.P && (to & 7) !== (from & 7))) kind = 'capture'; // en passant: diagonal to an empty square
    return { pairs, kind };
  }
  function startSlide(sl) {
    const el = sqEls[indexOfSq(sl.to)].querySelector('.pz');
    const left = SLIDE_MS - (performance.now() - sl.t0);
    if (sl.anim) { try { sl.anim.cancel(); } catch (_) {} sl.anim = null; }
    if (!el || !el.animate || left <= 0) return;
    const size = board.clientWidth / 8, kf = indexOfSq(sl.from), kt = indexOfSq(sl.to);
    const dx = ((kf & 7) - (kt & 7)) * size, dy = ((kf >> 3) - (kt >> 3)) * size;
    el.style.zIndex = 3; // above the pieces and dots it passes over
    const a = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: SLIDE_MS, easing: 'cubic-bezier(.2, .7, .3, 1)' });
    a.currentTime = SLIDE_MS - left;
    sl.anim = a;
    a.onfinish = a.oncancel = () => { if (sl.anim === a) { el.style.zIndex = ''; slides = slides.filter((x) => x !== sl); } };
  }
  /** Glide pieces along [from, to] pairs (they must already stand on `to`). Returns false if nothing glides. */
  function slide(pairs) {
    if (!pairs || !pairs.length || SFX.reduced()) return false;
    const t0 = performance.now();
    for (const [from, to] of pairs) { const sl = { from, to, t0, anim: null }; slides.push(sl); startSlide(sl); }
    return true;
  }
  function clearSlides() {
    const old = slides; slides = [];
    for (const sl of old) if (sl.anim) { try { sl.anim.cancel(); } catch (_) {} }
  }
  /** A short pulse of the red glow on the king in check (after the glide lands). */
  function pulseCheck(delay) {
    if (SFX.reduced() || !pos) return;
    const el = sqEls[indexOfSq(pos.king[pos.side])];
    if (!el || !el.animate) return;
    const opts = { duration: 520, delay: delay || 0, easing: 'ease-out' };
    try { el.animate([{ opacity: 1, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.4 }, { opacity: 1, transform: 'scale(1)' }], Object.assign({ pseudoElement: '::after' }, opts)); } catch (_) {}
    const k = el.querySelector('.pz');
    if (k) k.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'scale(1)' }], opts);
  }
  function renderArrow() {
    const a = $('arrow');
    if (!hintArrow) { a.innerHTML = ''; return; }
    const xy = (s) => { const k = indexOfSq(s); return [(k & 7) + 0.5, (k >> 3) + 0.5]; };
    const [p, q] = [xy(hintArrow[0]), xy(hintArrow[1])];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ex = q[0] - (dx / len) * 0.25, ey = q[1] - (dy / len) * 0.25;
    a.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--acc)"/></marker></defs>` +
      `<line x1="${p[0]}" y1="${p[1]}" x2="${ex}" y2="${ey}" stroke="var(--acc)" stroke-width=".17" stroke-linecap="round" opacity=".9" marker-end="url(#ah)"/>`;
  }

  // Captured pieces and material balance.
  // Las capturas salen de las jugadas (lo que de verdad se comió), no de restar al material inicial:
  // así un peón coronado no figura como peón capturado y la dama comida tras coronar sí aparece.
  const VAL = [0, 1, 3, 3, 5, 9, 0];
  function renderCaps() {
    if (!pos) return;
    const cnt = [new Array(7).fill(0), new Array(7).fill(0)], taken = [new Array(7).fill(0), new Array(7).fill(0)];
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = pos.board[s]; if (p) cnt[p >> 3][p & 7]++; }
    const rp = new C.Position();
    for (const u of G.moves) {
      const m = rp.fromUci(u); if (!m) break;
      const to = C.mTo(m), victim = C.mFlag(m) & C.FLAG_EP ? rp.board[to + (rp.side === W ? -16 : 16)] : rp.board[to];
      if (victim) taken[victim >> 3][victim & 7]++;
      rp.make(m);
    }
    let mat = [0, 0];
    const html = (byColor) => { // pieces of the other colour taken by `byColor`
      const victim = byColor ^ 1; let h = '';
      for (const ty of [5, 4, 3, 2, 1]) for (let i = 0; i < taken[victim][ty]; i++) h += PZ(TYPE[ty], victim);
      return h;
    };
    for (let c = 0; c < 2; c++) for (let ty = 1; ty <= 5; ty++) mat[c] += cnt[c][ty] * VAL[ty];
    const meC = G.me, ai = meC ^ 1, diff = mat[meC] - mat[ai];
    $('capsBot').innerHTML = html(meC) + (diff > 0 ? `<b>+${diff}</b>` : '');
    $('capsTop').innerHTML = html(ai) + (diff < 0 ? `<b>+${-diff}</b>` : '');
  }

  function sanHtml(san) {
    return san.replace(/^([KQRBN])/, (_, l) => PZ(l.toLowerCase())).replace(/=([QRBN])/, (_, l) => '=' + PZ(l.toLowerCase()));
  }
  function renderMoves() {
    const box = $('moves');
    if (!G || !G.moves.length) { box.innerHTML = `<div class="empty">${t('noMoves')}</div>`; return; }
    const p = new C.Position(); const sans = [];
    for (const u of G.moves) { const m = p.fromUci(u); if (!m) break; sans.push(p.san(m)); p.make(m); }
    let h = '';
    for (let i = 0; i < sans.length; i += 2) {
      h += `<span class="n">${i / 2 + 1}.</span><span class="m${i === sans.length - 1 ? ' cur' : ''}">${sanHtml(sans[i])}</span>` +
        `<span class="m${i + 1 === sans.length - 1 ? ' cur' : ''}">${sans[i + 1] ? sanHtml(sans[i + 1]) : ''}</span>`;
    }
    box.innerHTML = h;
    box.scrollTop = box.scrollHeight;
  }
  function fmtClock(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), x = s % 60;
    return m + ':' + String(x).padStart(2, '0');
  }
  function renderClocks() {
    const on = !!(G && G.clock);
    $('clockTop').hidden = $('clockBot').hidden = !on;
    if (!on) return;
    const running = !G.result && !clockPaused && document.visibilityState === 'visible';
    for (const [el, c] of [[$('clockBot'), G.me], [$('clockTop'), G.me ^ 1]]) {
      let ms = G.clock.t[c];
      const active = running && pos.side === c;
      if (active) ms -= performance.now() - turnStart;
      el.textContent = fmtClock(ms);
      el.classList.toggle('run', active && ms > 20000);
      el.classList.toggle('low', ms <= 20000 && (active || ms <= 0));
      if (active && ms <= 0 && !G.result) timeout(c);
    }
  }
  function timeout(c) {
    G.clock.t[c] = 0;
    // Gana quien tiene tiempo, salvo que no pueda dar mate: rey solo o rey + un caballo o un alfil son tablas (FIDE 6.9)
    const extra = [];
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const q = pos.board[s]; if (q && (q >> 3) !== c && (q & 7) !== C.K) extra.push(q & 7); }
    const winnerCanMate = extra.length > 1 || (extra.length === 1 && extra[0] !== C.N && extra[0] !== C.B);
    finish(winnerCanMate ? (c === W ? '0-1' : '1-0') : '1/2-1/2', 'timeout');
    renderAll();
  }
  function renderStatus() {
    if (!G) return;
    $('aiLvl').textContent = lvName(G.level);
    $('thinking').hidden = !thinking;
    $('meColor').textContent = G.me === W ? t('white') : t('black');
    $('aiAv').innerHTML = PZ('k', G.me ^ 1);
    $('pBot').classList.toggle('turn', !G.result && pos.side === G.me);
    $('pTop').classList.toggle('turn', !G.result && pos.side !== G.me);
  }
  function renderTools() {
    const live = G && !G.result;
    $('undoBtn').disabled = !live || G.moves.length < (G.me === W ? 1 : 2);
    $('hintBtn').disabled = !myTurn();
    $('drawBtn').disabled = !live || thinking || G.moves.length < 2;
    $('resignBtn').disabled = !live;
  }
  function renderLevels() {
    const S = settings();
    pressed('#levels .lvl', (b, k) => k + 1 === S.level);
    pressed('#colors button', (b) => b.dataset.v === S.color);
    pressed('#clockSeg button', (b) => +b.dataset.v === +S.clock);
  }
  /** Marca el botón elegido de un grupo: clase .on (aspecto) + aria-pressed (lector de pantalla). */
  function pressed(selector, isOn) {
    document.querySelectorAll(selector).forEach((b, k) => { const on = !!isOn(b, k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  let statLevel = 2;
  function renderStats() {
    pressed('#statTabs button', (b, k) => k + 1 === statLevel);
    const s = statsOf(statLevel);
    $('stW').textContent = s.won; $('stD').textContent = s.draw; $('stL').textContent = s.lost;
    $('stHelp').textContent = s.wonHelped ? tn('wonHelped', s.wonHelped) : '';
    let wins = 0; for (const l in me().stats) wins += me().stats[l].won || 0;
    const n = me().streak;
    $('userSub').textContent = t('streakLine', { s: n === 0 ? t('streak0') : n === 1 ? t('streak1') : tn('streakN', n), w: tn('wonN', wins) });
  }
  function renderSettings() {
    const S = settings();
    document.querySelectorAll('.sw').forEach((s) => { const on = !!S[s.dataset.k]; s.classList.toggle('on', on); s.setAttribute('aria-checked', on ? 'true' : 'false'); });
    pressed('#themeSeg button', (b) => b.dataset.v === S.theme);
    pressed('#soundSeg button', (b) => b.dataset.v === S.sound);
  }
  function renderUser() {
    const name = USER.name || t('you');
    $('userName').textContent = name;
    for (const av of [$('avatar'), $('meAv')]) {
      av.style.background = USER.color || '#6b7280';
      if (USER.photo && USER.id) av.innerHTML = `<img alt="" src="/api/users/${encodeURIComponent(USER.id)}/avatar">`;
      else av.textContent = (name.trim()[0] || '?').toUpperCase();
    }
  }
  function renderAll() {
    if (!G) return;
    renderBoard(); renderCaps(); renderMoves(); renderStatus(); renderTools(); renderClocks(); renderLevels(); renderStats(); renderSettings();
  }

  // ── Pointer: click-click and drag ───────────────────────────────────────────────────────────────────
  const wrap = $('boardWrap');
  wrap.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !G) return;
    // un segundo puntero (otro dedo, ratón + táctil) mientras se arrastra no cuenta: si no, el primer arrastre
    // perdía su fantasma, que se quedaba pintado sobre el tablero
    if (drag) return;
    // the promotion choice sits on top of the board: its clicks must not reach the squares underneath
    if (e.target.closest('#promo')) { if (!e.target.closest('.box')) cancelPromo(); return; }
    const s = sqAtPoint(e.clientX, e.clientY);
    if (s < 0) return;
    if (sel >= 0 && s !== sel && myTurn() && tryMove(sel, s)) { e.preventDefault(); return; }
    const p = pos.board[s];
    if (myTurn() && p && (p >> 3) === G.me) {
      sel = sel === s ? -1 : s;
      drag = { sq: s, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
      if (sel === -1) { sel = s; drag.toggleOff = true; }
      wrap.setPointerCapture(e.pointerId);
      e.preventDefault();
    } else sel = -1;
    renderBoard();
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      const p = pos.board[drag.sq];
      const g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = PZ(TYPE[p & 7], p >> 3);
      wrap.appendChild(g); drag.ghost = g;
      renderBoard();
    }
    const rc = wrap.getBoundingClientRect();
    drag.ghost.style.left = (e.clientX - rc.left) + 'px';
    drag.ghost.style.top = (e.clientY - rc.top) + 'px';
  });
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return; // solo lo termina el puntero que lo empezó
    const d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    if (d.moved && !cancel) {
      const s = sqAtPoint(e.clientX, e.clientY);
      if (s >= 0 && s !== d.sq) {
        if (tryMove(d.sq, s, true)) return; // dropped: the piece is already there, no glide
        snd('error'); // dropped on a square it cannot reach
      }
    } else if (!d.moved && d.toggleOff) sel = -1;
    renderBoard();
  }
  wrap.addEventListener('pointerup', (e) => endDrag(e, false));
  wrap.addEventListener('pointercancel', (e) => endDrag(e, true));
  // si el navegador le quita la captura sin pointerup, el arrastre se cancela (y no bloquea los siguientes)
  wrap.addEventListener('lostpointercapture', (e) => endDrag(e, true));

  // ── Tools ───────────────────────────────────────────────────────────────────────────────────────────
  let toastTimer = null;
  function toast(text) {
    const el = $('toast'); el.textContent = text; el.classList.add('show');
    // al ocultarlo se vacía: el lector no lo relee y el siguiente aviso, aunque sea igual, se vuelve a anunciar
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.classList.remove('show'); el.textContent = ''; }, 3200);
  }
  function markHelped() { if (!G.helped) { G.helped = true; return true; } return false; }

  $('undoBtn').onclick = () => {
    if (!G || G.result) return;
    stopWorker();
    closePromo();
    spendClock();
    // take back to the last position where it is my turn
    let n = 0;
    if (pos.side !== G.me) n = 1; else n = 2;
    n = Math.min(n, G.moves.length);
    const before = G.moves.slice();
    G.moves.splice(G.moves.length - n, n);
    if (C.fromMoves(G.moves).side !== G.me && G.moves.length) G.moves.pop();
    const first = markHelped();
    sel = -1; hintArrow = null;
    rebuild(); turnStart = performance.now();
    clearSlides();
    renderAll(); save();
    // the taken-back pieces glide home (one or two moves never share a landing square)
    const removed = before.slice(G.moves.length), back = [];
    if (removed.length && removed.length <= 2) {
      const p = C.fromMoves(G.moves);
      for (const u of removed) {
        for (const [f, to] of moveInfo(p.board, u).pairs) back.push([to, f]);
        const m = p.fromUci(u); if (m) p.make(m);
      }
    }
    snd('move', { delay: slide(back) ? SLIDE_MS / 1000 : 0 });
    if (first) toast(t('helpNote'));
    if (pos.side !== G.me) engineTurn();
  };
  $('hintBtn').onclick = () => {
    if (!myTurn()) return;
    const forGame = G, ply = G.moves.length;
    $('hintBtn').disabled = true;
    ask({ type: 'think', moves: G.moves.slice(), level: 'hint' }).then((m) => {
      if (G !== forGame || G.moves.length !== ply || !m.result) { renderTools(); return; }
      const u = m.result.uci;
      hintArrow = [C.sqParse(u.slice(0, 2)), C.sqParse(u.slice(2, 4))];
      const first = markHelped();
      renderBoard(); renderTools(); save();
      snd('hint');
      // la flecha no se ve con lector de pantalla: el aviso dice también la jugada
      const mt = moveText(pos.board, u);
      toast(t('hintShown') + ' (' + mt.piece + ': ' + mt.from + '–' + mt.to + ')' + (first ? ' ' + t('helpNote') : ''));
    });
  };
  $('flipBtn').onclick = () => { userFlip = !userFlip; renderBoard(); };
  $('drawBtn').onclick = () => {
    if (!G || G.result || thinking) return;
    const forGame = G;
    $('drawBtn').disabled = true;
    ask({ type: 'draw', moves: G.moves.slice(), engineColor: G.me ^ 1 }).then((m) => {
      if (G !== forGame || G.result) return;
      if (m.accept) { spendClock(); finish('1/2-1/2', 'agreed'); renderAll(); }
      else { toast(t('drawDeclined')); renderTools(); }
    });
  };
  $('resignBtn').onclick = () => {
    if (!G || G.result) return;
    confirmBox(t('confirmResign'), t('yesResign'), () => { spendClock(); finish(G.me === W ? '0-1' : '1-0', 'resign'); renderAll(); });
  };
  function pgnText() {
    const name = USER.name || t('you');
    const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const ai = `Offlined (${lvName(G.level)})`;
    return C.pgn(G.moves, { Event: 'Offlined', Site: 'Offlined', Date: date, White: G.me === W ? name : ai, Black: G.me === W ? ai : name, Result: G.result ? G.result.result : '*' });
  }
  async function copyPgn() {
    if (!G) return;
    const text = pgnText();
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (__) {} ta.remove();
    }
    toast(t(ok ? 'copied' : 'copyFailed'));
  }
  $('pgnBtn').onclick = copyPgn;

  // ── Side panel controls ─────────────────────────────────────────────────────────────────────────────
  function buildLevels() {
    for (let l = 1; l <= 4; l++) {
      const b = document.createElement('button');
      b.className = 'lvl';
      b.innerHTML = '<span></span><small></small>';
      b.firstChild.textContent = lvName(l); b.lastChild.textContent = t('lvDesc')[l - 1];
      b.onclick = () => { settings().level = l; statLevel = l; renderLevels(); renderStats(); save(); };
      $('levels').appendChild(b);
      const tb = document.createElement('button');
      tb.textContent = lvName(l);
      tb.onclick = () => { statLevel = l; renderStats(); };
      $('statTabs').appendChild(tb);
    }
  }
  document.querySelectorAll('#colors button').forEach((b) => { b.onclick = () => { settings().color = b.dataset.v; renderLevels(); save(); }; });
  document.querySelectorAll('#clockSeg button').forEach((b) => { b.onclick = () => { settings().clock = +b.dataset.v; renderLevels(); save(); }; });
  $('newBtn').onclick = requestNew;
  document.querySelectorAll('.sec-h').forEach((h) => {
    const sync = () => h.setAttribute('aria-expanded', h.parentElement.classList.contains('closed') ? 'false' : 'true');
    h.onclick = () => { h.parentElement.classList.toggle('closed'); sync(); };
    sync();
  });
  document.querySelectorAll('.sw').forEach((s) => { s.onclick = () => { const S = settings(); S[s.dataset.k] = !S[s.dataset.k]; renderSettings(); renderBoard(); save(); }; });
  document.querySelectorAll('#themeSeg button').forEach((b) => { b.onclick = () => { settings().theme = b.dataset.v; renderSettings(); applyTheme(); save(); }; });
  document.querySelectorAll('#soundSeg button').forEach((b) => { b.onclick = () => { settings().sound = b.dataset.v; SFX.setLevel(b.dataset.v); renderSettings(); save(); snd('move'); }; });
  const closeDrawer = () => $('app').classList.remove('drawer');
  $('menuBtn').onclick = () => $('app').classList.add('drawer');
  $('drawerClose').onclick = closeDrawer;
  $('main').addEventListener('pointerdown', (e) => { if (!e.target.closest('#menuBtn')) closeDrawer(); });

  document.addEventListener('keydown', (e) => {
    const dlg = topDlg();
    if (e.key === 'Tab' && dlg) {
      // el foco no sale del diálogo abierto (aria-modal)
      const f = [...dlg.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (dlg && e.key !== 'Escape') return; // con un diálogo abierto, los atajos del tablero no actúan
    if (e.key === 'Escape') {
      if ($('promo').classList.contains('show')) cancelPromo();
      else if ($('confirmDlg').classList.contains('show')) $('confirmNo').click();
      else if ($('endDlg').classList.contains('show')) $('endClose').click();
      else { sel = -1; closeDrawer(); renderBoard(); }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (!$('undoBtn').disabled) $('undoBtn').click(); }
    else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) $('flipBtn').click();
  });

  // Clocks tick; they stop while the addon is hidden.
  setInterval(() => { if (G && G.clock && !G.result) renderClocks(); }, 200);
  document.addEventListener('visibilitychange', () => {
    const hidden = document.visibilityState === 'hidden';
    if (!G || !G.clock || G.result) { clockPaused = hidden || MENU.isOpen(); if (hidden) save(true); return; }
    if (hidden) { spendClock(); clockPaused = true; save(true); }
    else if (!MENU.isOpen()) { clockPaused = false; turnStart = performance.now(); }
  });
  window.addEventListener('pagehide', () => { if (G && G.clock && !G.result) spendClock(); doSave(); });

  // ── Menú Classic Games (menu.js): portada, nueva partida, estadísticas, ajustes y cómo se juega ─────────
  const MENU = window.ClassicMenu;
  function mountMenu() {
    MENU.mount({
      lang, t, infoId: 'moves', startBtn: '#newBtn', cols: 4,
      levels: t('lv').map((name, i) => ({ name, art: MENU.ART.piece('p-' + 'pnrk'[i]), desc: t('lvDesc')[i] })),
      now: [{ label: t('playAs'), node: $('colors') }, { label: t('clock'), node: $('clockSeg') }],
      saved: () => (G && !G.result && G.moves.length ? lvName(G.level) + ' · ' + tn('movesN', Math.ceil(G.moves.length / 2)) : ''),
      stats: () => ({ head: [t('won'), t('draws'), t('lost')], rows: t('lv').map((_, i) => { const s = statsOf(i + 1); return [s.won, s.draw, s.lost]; }) }),
      // los relojes no corren con el menú abierto
      pause: () => { if (G) { spendClock(); } clockPaused = true; if (G) save(true); },
      resume: () => { clockPaused = document.visibilityState === 'hidden'; turnStart = performance.now(); if (G) renderClocks(); },
    });
  }

  // ── Start ───────────────────────────────────────────────────────────────────────────────────────────
  async function init() {
    applyTexts();
    buildLevels();
    await Promise.all([loadUser(), loadDB()]);
    $('storeNote').hidden = storeMode !== 'local';
    if (storeMode === 'local') localSettings0 = JSON.stringify(me().settings);
    SFX.init({ level: settings().sound });
    applyTheme();
    renderUser();
    statLevel = settings().level;
    const saved = me().game;
    if (saved && Array.isArray(saved.moves) && !saved.result) {
      G = saved;
      rebuild();
      if (pos.status().over) { const st = pos.status(); finish(st.result, st.reason); }
      turnStart = performance.now();
      renderAll();
      mountMenu(); MENU.open(); // antes de pensar: con el menú abierto los relojes están parados
      if (!G.result && pos.side !== G.me) engineTurn();
    } else { renderLevels(); renderStats(); renderSettings(); mountMenu(); MENU.open(); } // sin partida a medias: se elige en el menú
  }
  init();
})();
