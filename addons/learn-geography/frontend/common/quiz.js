/* Aprende — partidas (común). Las preguntas, la evaluación en el mapa y los
   modos especiales (zona, esta noche…) los aporta GAME. */
"use strict";

const Q = { s: null };   // partida en curso
const DIFF_MULT = { 1: 1, 2: 1.5, 3: 2 };

// cfg: { mode, deck, filter, diff, keys?, … }
function startSession(cfg) {
  const s = Q.s = {
    cfg, n: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0, queue: [], q: null,
    started: Date.now(), done: false, answered: false, log: [], distSum: 0, prev: null,
  };
  const diff = cfg.diff || 1;
  const special = GAME.buildQueue ? GAME.buildQueue(cfg) : null;
  if (special) {
    s.queue = special;
    s.total = special.length;
  } else if (cfg.mode === "review" || cfg.mode === "weak") {
    s.queue = cfg.keys.map(k => cardItem(k)).filter(x => x.item);
    s.total = s.queue.length;
  } else {
    // clásico (10 preguntas): vencidas del mazo, luego nuevas, luego el resto
    const items = deckItems(cfg.deck, cfg.filter, diff);
    const today = dayStr();
    const due = [], fresh = [], rest = [];
    for (const it of shuffle(items)) {
      const c = card(cardKey(cfg.deck, it));
      (!c ? fresh : c.due <= today ? due : rest).push(it);
    }
    const ordered = [...due, ...fresh, ...rest.sort((a, b) => card(cardKey(cfg.deck, a)).b - card(cardKey(cfg.deck, b)).b)];
    s.queue = ordered.map(item => ({ deckId: cfg.deck, item }));
    s.total = Math.min(10, s.queue.length);
    s.queue = s.queue.slice(0, s.total);
  }
  if (!s.queue.length) { Q.s = null; return false; }
  return true;
}

function nextQuestion() {
  const s = Q.s;
  if (!s || s.done) return null;
  if (isFinite(s.total) && s.n >= s.total) return null;
  const nx = s.queue.shift();
  if (!nx) return null;
  s.q = nx.q || GAME.buildQuestion(nx.deckId, nx.item, s.cfg.mode, nx);
  if (s.q.key === undefined) s.q.key = cardKey(s.q.deckId, s.q.item);   // null = sin tarjeta
  s.q.t0 = Date.now();
  s.answered = false;
  s.n++;
  return s.q;
}

// ans: {choiceIdx} | {lat, lon} | {order: [items]}
function answer(ans) {
  const s = Q.s, q = s.q;
  if (!q || s.answered) return null;
  s.answered = true;
  const ms = Date.now() - q.t0;
  const diff = s.cfg.diff || 1;
  let ok = false, dist = null, close = false;

  if (q.expects === "choice") ok = !!(q.choices[ans.choiceIdx] || {}).ok;
  else if (q.expects === "order") ok = ans.order.every((x, i) => x === q.answer[i]);
  else if (q.expects === "map") {
    const r = GAME.evalMap(q, ans, diff);
    ok = r.ok; dist = r.dist; close = !!r.close;
    s.distSum += Math.round(dist || 0);
  }

  let xp = 0;
  if (ok) {
    s.correct++; s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
    xp = Math.round(10 * DIFF_MULT[diff]) + (ms < 3000 ? 5 : ms < 6000 ? 2 : 0) + Math.min(s.combo - 1, 10);
    if (dist === 0) xp += 5;
  } else s.combo = 0;
  s.xp += xp;
  if (xp) addXP(xp);

  const before = q.key ? isMastered(q.key) : true;
  recordAnswer(q.key, ok);
  const events = [];
  if (!before && isMastered(q.key)) events.push(...challengeEvent({ type: "mastered" }));
  events.push(...challengeEvent({ type: "answer", ok, deck: q.deckId, filter: GAME.filterOf ? GAME.filterOf(q.item) : null,
                                  combo: s.combo, close: q.expects === "map" && close }));
  s.log.push({ key: q.key, ok, dist });
  return { ok, xp, dist, ms, challenges: events };
}

// Fin de partida: récords, retos y logros
function finishSession() {
  const s = Q.s;
  if (!s) return null;
  s.done = true;
  const m = s.cfg.mode;
  const res = { mode: m, correct: s.correct, total: s.n, xp: s.xp, bestCombo: s.bestCombo, newRecord: false, challenges: [] };
  if (m === "review") {
    const d = _STORE.days[dayStr()] || {}; d.reviewDone = true; _STORE.days[dayStr()] = d;
    addXP(30); res.xp += 30;
    res.challenges.push(...challengeEvent({ type: "review_done" }));
  }
  saveStore();
  res.achievements = checkAchievements();
  return res;
}

// Tarjetas con peor acierto (≥2 intentos) — "Practicar puntos débiles"
function weakKeys(deckId = null, n = 10) {
  return Object.entries(_STORE.cards)
    .filter(([k, c]) => c.n >= 2 && (!deckId || k.startsWith(deckId + "|")) && cardItem(k).item)
    .sort((a, b) => (a[1].ok / a[1].n) - (b[1].ok / b[1].n) || a[1].b - b[1].b)
    .filter(([, c]) => c.ok / c.n < 0.8)
    .slice(0, n).map(([k]) => k);
}
