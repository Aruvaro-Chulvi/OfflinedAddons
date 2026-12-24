/* Aprende — partidas (común). Las preguntas, la evaluación en el mapa y los
   modos especiales (zona, esta noche…) los aporta GAME. */
"use strict";

const Q = { s: null };   // partida en curso

// cfg: { mode, deck, filter, keys?, … }
function startSession(cfg) {
  const s = Q.s = {
    cfg, n: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0, queue: [], q: null,
    started: Date.now(), done: false, answered: false, log: [], distSum: 0, prev: null,
  };
  const special = GAME.buildQueue ? GAME.buildQueue(cfg) : null;
  if (special) {
    s.queue = special;
    s.total = special.length;
  } else if (cfg.mode === "review" || cfg.mode === "weak") {
    s.queue = cfg.keys.map(k => cardItem(k)).filter(x => x.item);
    s.total = s.queue.length;
  } else {
    // clásico (10 preguntas): vencidas del mazo, luego nuevas (primero lo más conocido, con algo de
    // mezcla; lo raro va llegando según se avanza), luego el resto
    const items = deckItems(cfg.deck, cfg.filter);
    const today = dayStr();
    const due = [], fresh = [], rest = [];
    for (const it of shuffle(items)) {
      const c = card(cardKey(cfg.deck, it));
      (!c ? fresh : c.due <= today ? due : rest).push(it);
    }
    const known = new Map(fresh.map(it => [it, (it.tier || 3) + Math.random() * 1.4]));
    fresh.sort((a, b) => known.get(a) - known.get(b));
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
  let ok = false, dist = null, close = false;

  if (q.expects === "choice") ok = !!(q.choices[ans.choiceIdx] || {}).ok;
  else if (q.expects === "order") ok = ans.order.every((x, i) => x === q.answer[i]);
  else if (q.expects === "map") {
    const r = GAME.evalMap(q, ans);
    ok = r.ok; dist = r.dist; close = !!r.close;
    s.distSum += Math.round(dist || 0);
  }

  let xp = 0;
  if (ok) {
    s.correct++; s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
    xp = 15 + (ms < 3000 ? 5 : ms < 6000 ? 2 : 0) + Math.min(s.combo - 1, 10);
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

// Récord de XP por temática, en una partida clásica completa
// (la clave acaba en «|2» por el antiguo «Medio», el que quedó: así no se pierden esos récords)
function bestKey(deck) { return `best|${deck}|2`; }

// Fin de partida: récords, retos y logros
function finishSession() {
  const s = Q.s;
  if (!s) return null;
  s.done = true;
  const m = s.cfg.mode;
  // complete: contestada entera; si se termina antes desde la pausa, ni cuenta como repaso del día ni opta al récord
  const res = { mode: m, correct: s.correct, total: s.log.length, complete: s.log.length >= s.total, xp: s.xp, bestCombo: s.bestCombo, newRecord: false, challenges: [] };
  if (m === "classic" && res.complete) {
    const k = bestKey(s.cfg.deck);
    if (s.xp > (_STORE.records[k] || 0)) { _STORE.records[k] = s.xp; res.newRecord = true; }
  }
  if (m === "review" && res.complete) {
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
