/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: la ciudad como campo de batalla: rutas de los enemigos por las avenidas, el rastro que
   dejas entre los edificios (por él te siguen los cazas) y los choques de los enemigos contra las fachadas
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   C.city: la arena (arena.js). Sin ella (o en un sitio sin edificios) todos vuelan a cielo abierto, como antes.
   ═══════════════════════════════════════════════════════════════════════════ */
const AV = 800;                       // una avenida cada 800 m (AVENUE en arena.js)
const OUT_R = 950;                    // a esta distancia de la torre se acaba la ruta y van directos
const CRUMB_S = 0.12, CRUMBS = 80;    // el rastro: un punto cada 0,12 s, los últimos ~10 s

export function initRoutes(C) {
  const { api, S, V, rnd, game, pl, t } = C;
  const _g = V(), _s = V();
  C.city = null;
  const bAt = (x, y, z) => (api.buildingAt ? api.buildingAt(x, y, z) : null);

  // ── Rutas: de cruce en cruce hasta la torre (o hasta el cruce «to») ──
  const node = p => { let i = Math.round(p.x / AV), j = Math.round(p.z / AV); while (Math.hypot(i, j) * AV > 4700) { if (Math.abs(i) > Math.abs(j)) i -= Math.sign(i); else j -= Math.sign(j); } if (!i && !j) i = 1; return [i, j]; };
  /** Camino por las avenidas desde el cruce más cercano a p: lista de cruces */
  function planPath(p, to = [0, 0]) {
    let [i, j] = node(p), ax = rnd() < 0.5 ? 0 : 1; const pts = [[i * AV, j * AV]];
    for (let g = 0; (i !== to[0] || j !== to[1]) && g < 24; g++) {
      const di = to[0] - i, dj = to[1] - j;
      if (!di) ax = 1; else if (!dj) ax = 0; else if (rnd() < 0.4) ax = 1 - ax;   // gira de vez en cuando
      if (ax) j += Math.sign(dj); else i += Math.sign(di);
      pts.push([i * AV, j * AV]);
    }
    return pts;
  }
  /** Pone a un enemigo en el primer cruce de su camino. lane: cuánto se aparta del eje de la avenida; back: cuánto va por detrás (m) */
  function putOnRoute(e, { lane = (rnd() - 0.5) * 50, back = 0, to, alt = 62 + rnd() * 24, pts = planPath(e.pos, to) } = {}) {
    if (pts.length < 2) return;
    e.route = { pts, i: 0, lane, alt };
    const dx = Math.sign(pts[1][0] - pts[0][0]), dz = Math.sign(pts[1][1] - pts[0][1]);
    e.pos.set(pts[0][0] - dz * lane - dx * back, api.groundAt(pts[0][0], pts[0][1]) + alt, pts[0][1] + dx * lane - dz * back);
    e.dir.set(dx, 0, dz);
  }
  /** Hacia dónde tirar para seguir la ruta (en desired). false: se ha acabado */
  function follow(e, desired, stopR = OUT_R) {
    const r = e.route; if (!r) return false;
    if (Math.hypot(e.pos.x, e.pos.z) < stopR) { e.route = null; return false; }
    const look = Math.max(70, e.speed * 0.8);
    for (;;) {
      const a = r.pts[r.i], b = r.pts[r.i + 1]; if (!b) { e.route = null; return false; }
      const L = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      const s = (e.pos.x - a[0]) * dx + (e.pos.z - a[1]) * dz, c = r.pts[r.i + 2];
      if (s > L - (c ? look * 0.5 : 5)) { r.i++; continue; }
      const q = s + look; let tx, tz;
      if (q > L && c) { const M = Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1]), ex = (c[0] - b[0]) / M, ez = (c[1] - b[1]) / M; tx = b[0] + ex * (q - L) - ez * r.lane * 0.5; tz = b[1] + ez * (q - L) + ex * r.lane * 0.5; }
      else { tx = a[0] + dx * q - dz * r.lane; tz = a[1] + dz * q + dx * r.lane; }
      desired.set(tx - e.pos.x, 0, tz - e.pos.z).normalize();
      desired.y = Math.max(-0.35, Math.min(0.35, (api.groundAt(e.pos.x, e.pos.z) + r.alt - e.pos.y) / 90));
      return true;
    }
  }

  // ── Choque contra una fachada ──
  const SOLID = { escort: 1, attacker: 1, drone: 1, cruise: 1, hmissile: 1 };
  /** true: se ha estrellado (y ya está quitado). Si te perseguía o lo acababas de tocar, el derribo es tuyo */
  function crashed(e) {
    if (!SOLID[e.kind] || e.pos.y > 520 || bAt(e.pos.x, e.pos.y, e.pos.z) === null) return false;
    const mine = e.kind === "escort" && e.lured > 0 || game.time - (e.hurtAt ?? -99) < 4;
    if (mine) {
      game.lured = (game.lured || 0) + 1; pl.lured++; pl.nrg = 1;
      game.feed.push({ txt: t("lured"), t: 2.2, col: "#7ff0ff" });
    }
    C.killEnemy(e, mine);
    return true;
  }

  // ── El rastro del piloto puesto y si va metido entre los edificios ──
  function pilotTrail(dt) {
    const f = S.flight; if (!f || !pl.alive || S.crashT > 0) { pl.trail = []; pl.low = false; return; }
    if ((pl.trT -= dt) > 0) return;
    pl.trT = CRUMB_S;
    pl.trail.push(f.pos.clone()); pl.trN++; if (pl.trail.length > CRUMBS) pl.trail.shift();
    if (!C.city) { pl.low = false; return; }
    const { right } = f.axes(), y = f.pos.y; let n = 0;
    for (const k of [-160, -110, 110, 160]) { const r = api.roofAt(f.pos.x + right.x * k, f.pos.z + right.z * k); if (r !== null && r > y + 10) n++; }
    pl.low = n > 0 || y - api.groundAt(f.pos.x, f.pos.z) < 100;
  }
  /** Un caza detrás de ti por las calles: 1 = pegado a tu rastro (sin mirar tejados), 2 = bajando hacia él, 0 = a cielo abierto */
  function chase(e, dt, desired) {
    const tr = pl.trail, n = tr.length;
    if (!pl.low || n < 14 || !C.city) { e.trk = null; return 0; }
    const first = pl.trN - n; if (e.trk != null && e.trk < first) e.trk = null;
    if (e.trk == null) {
      let bd = 300 * 300, bi = -1;
      for (let i = 0; i < n; i += 3) { const d = tr[i].distanceToSquared(e.pos); if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) { desired.copy(tr[Math.max(0, n - 24)]).sub(e.pos); return 2; }
      e.trk = first + bi;
    }
    const look = e.speed * 0.75; let i = e.trk - first;
    while (i < n - 1 && tr[i].distanceTo(e.pos) < look) i++;
    e.trk = first + i;
    if (i >= n - 1) return 0.5;                       // te tiene delante: directo a por ti
    desired.copy(tr[i]).sub(e.pos).normalize();
    // ve la pared a tiempo… o no: cada uno tiene sus reflejos
    e.react ??= 0.45 + rnd() * 0.75;
    _s.copy(e.pos).addScaledVector(e.dir, e.speed * e.react);
    if (bAt(_s.x, _s.y, _s.z) !== null) desired.y += 0.7;
    return 1;
  }
  /** Punto de la calle más cercano a p, a la altura de vuelo: ahí se dejan los premios */
  function street(p, y = 70) {
    if (!C.city) return p.clone();
    const [i, j] = [Math.round(p.x / AV), Math.round(p.z / AV)]; _g.copy(p);
    if (Math.abs(p.x - i * AV) < Math.abs(p.z - j * AV)) _g.x = i * AV; else _g.z = j * AV;
    const r = Math.hypot(_g.x, _g.z), k = r < 620 ? 620 / Math.max(r, 1) : r > 4300 ? 4300 / r : 1;   // ni en la explanada ni en las afueras
    if (k !== 1) { if (_g.x === i * AV && i === 0) _g.z *= k; else if (_g.z === j * AV && j === 0) _g.x *= k; else { _g.x = Math.round(_g.x * k / AV) * AV; _g.z = Math.round(_g.z * k / AV) * AV || AV; } }
    _g.y = api.groundAt(_g.x, _g.z) + y; return _g.clone();
  }
  Object.assign(C, { planPath, putOnRoute, follow, crashed, pilotTrail, chase, street, AV });
}
