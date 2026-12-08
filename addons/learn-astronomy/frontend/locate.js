/* Aprende Astronomía — "Localizar sin perderse" (Fácil): en vez de tocar el
   cielo a ciegas, elegir entre 3 candidatas marcadas A, B y C en el mapa. */
"use strict";

// ── Localizar sin perderse (Fácil): 3 candidatas marcadas A, B, C ──────────
function pick3Question(deckId, item, keep = () => true) {
  let pool;
  if (item.k === "const") pool = ASTRO.consts.filter(c => c.tier <= 2 || FAMOUS.includes(c.id));
  else if (item.k === "star") pool = ASTRO.named;
  else if (item.k === "dso") pool = ASTRO.messier;
  else if (item.k === "body" && item.sky) pool = [...ASTRO.solar.filter(b => b.sky && b.id !== "sol"), ...ASTRO.named.filter(s => s.tier === 1)];
  else return null;
  pool = pool.filter(x => x !== item && visibleFrom(x) && keep(x));
  const d = (a, b) => haversine(a.ll[0], a.ll[1], b.ll[0], b.ll[1], R_DEG);
  const [lo, hi] = item.k === "const" ? [14, 50] : [6, 45];
  let near = pool.filter(x => { const v = d(item, x); return v >= lo && v <= hi; });
  if (near.length < 2) near = pool.filter(x => d(item, x) >= 5).sort((a, b) => d(item, a) - d(item, b)).slice(0, 6);
  if (near.length < 2) return null;
  const a = pick(near), apart = near.filter(x => x !== a && d(a, x) >= lo * 0.7);
  const b = pick(apart.length ? apart : near.filter(x => x !== a));
  const cands = shuffle([item, a, b]);
  return { deckId, item, type: "pick3", expects: "choice", prompt: t("q_pick3", { name: qName(item) }), cands, reveal: cands,
           choices: cands.map((x, i) => ({ label: LETTERS[i], ok: x === item })) };
}
function pick3Show(q) {
  MAP.focusMany(q.cands.map(x => ({ item: x, color: MAP.C.guess })));
  q.cands.forEach((x, i) => MAP.addMarker(x.ll[0], x.ll[1], LETTERS[i], "letter"));
  MAP.fitPoints(q.cands.map(x => x.ll));
  // también vale tocar la candidata en el mapa
  MAP.onPick = (lat, lon) => {
    let idx = q.cands.indexOf(constellationAt(lat, lon));
    if (idx < 0) {
      let bd = Infinity;
      q.cands.forEach((x, i) => { const v = haversine(lat, lon, x.ll[0], x.ll[1], R_DEG); if (v < bd) { bd = v; idx = i; } });
      if (bd > 20) return;
    }
    onAnswer({ choiceIdx: idx });
  };
}
