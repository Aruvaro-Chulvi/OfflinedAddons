/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: volar alto es peligroso y volar bajo, rentable
   · Por encima de HIGH_Y las baterías enemigas te van fijando: aviso, cuenta atrás y misil. Bajando entre los edificios te
     pierden. Se puede subir a por los bombarderos y el jefe, pero no quedarse.
   · Pasar rozando fachadas, pasar por debajo de los puentes y derrapar carga la energía del turbo, que se gasta acelerando.
   Parte de combat.js (que lo junta todo): lo compartido va en C.
   ═══════════════════════════════════════════════════════════════════════════ */
export const HIGH_Y = 560;                       // m: por encima de todos los tejados (el más alto, 460)
const LOCK_S = 9, WARN_S = 2, AGAIN_S = 5;       // s arriba hasta el misil · desde cuándo se avisa · hasta el siguiente
const GRACE_S = 6;                               // s sin contar al salir y al reaparecer
export const TURBO_NRG_S = 3.5;                  // lo que dura la energía entera
const CRATE_S = 38;                              // cada cuánto aparece un potenciador en una calle

export function initRisk(C) {
  const { api, S, V, rnd, game, pl, snd, rum } = C;
  const _p = V(), _f = V();
  const bAt = (x, y, z) => (api.buildingAt ? api.buildingAt(x, y, z) : null);
  const PROBE = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  /** Cada fotograma, con cada piloto */
  function pilotRisk(dt) {
    const f = S.flight; if (!f || !pl.alive || S.crashT > 0) { pl.hiT = 0; pl.near = 0; pl.under = false; return; }
    pl.airT += dt;
    // ── Alto ──
    const hot = C.city && game.phase === "fight" && !game.over && !game.training && pl.airT > GRACE_S && f.pos.y > HIGH_Y;
    pl.hiT = hot ? pl.hiT + dt * (game.bossAlive ? 0.6 : 1) : Math.max(0, pl.hiT - dt * 2.5);
    if (hot && pl.hiT > WARN_S) snd("samLock", pl.hiT / LOCK_S);
    if (pl.hiT >= LOCK_S) {
      pl.hiT = LOCK_S - AGAIN_S; const a = rnd() * 6.283;
      _p.set(f.pos.x + Math.cos(a) * 1500, Math.max(HIGH_Y - 20, f.pos.y - 450), f.pos.z + Math.sin(a) * 1500);
      if (C.fireAtPlayer(_p, _f.copy(f.pos).sub(_p).setLength(200))) game.sams = (game.sams || 0) + 1;
    }
    // ── Cerca de las fachadas: energía ──
    let near = 0; const fast = f.speed > S.P.vmax * 0.5;
    if (C.city && fast) {
      const { right, up } = f.axes();
      for (const [a, b] of PROBE) for (const d of [14, 27]) {
        if (bAt(f.pos.x + (right.x * a + up.x * b) * d, f.pos.y + (right.y * a + up.y * b) * d, f.pos.z + (right.z * a + up.z * b) * d) !== null) { near = Math.max(near, d < 20 ? 1 : 0.55); break; }
      }
      const u = api.roofAt(f.pos.x, f.pos.z), under = u !== null && u > f.pos.y;   // debajo de un puente, un arco o una galería
      if (under && !pl.under) { charge(0.22); snd("whoosh", 1); rum(0.15, 0.25, 110); game.unders = (game.unders || 0) + 1; pl.unders++; }
      pl.under = under;
    }
    if (near > 0) {
      if (pl.near <= 0.05 && pl.nearT <= 0) { snd("whoosh", near); pl.nearT = 0.5; }
      pl.nrg = Math.min(1, pl.nrg + dt * 0.24 * near);
    }
    if (pl.drift > 0.5) { pl.nrg = Math.min(1, pl.nrg + dt * 0.16); if (!pl.drifting) { pl.drifting = true; snd("drift"); } } else if (pl.drift < 0.2) pl.drifting = false;
    pl.nearT = Math.max(0, pl.nearT - dt);
    pl.near += (near - pl.near) * Math.min(1, dt * 8);
  }
  function charge(k) { pl.nrg = Math.min(1, pl.nrg + k); }
  /** Un potenciador en una calle cada CRATE_S s, si no hay ninguno: siempre hay algo que ir a buscar abajo */
  function updateCrates(dt) {
    if (!C.city || game.over || game.training || game.phase !== "fight") return;
    game.crateT = (game.crateT ?? 15) - dt; if (game.crateT > 0) return;
    if (C.powers.length >= C.N) { game.crateT = 5; return; }
    game.crateT = CRATE_S / C.N;
    const g = C.rng(200 + game.crateN++), a = g() * 6.283, r = 900 + g() * 1300; C.streetPower(_p.set(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  // La cámara acompaña: más campo de visión con el turbo y a ras de calle, algo más baja, e inclinada en el derrape.
  // Va por fuera de la del motor: before quita lo del fotograma anterior y after lo vuelve a poner
  const feel = { before(cam) { cam.fov -= pl.fovA || 0; }, after(cam, dt, turn, on) {
    const k = 1 - Math.exp(-dt * 4), boost = pl.boosting || pl.turbo > 0;
    pl.fovA = (pl.fovA || 0) + ((on ? (boost ? 13 : 0) + (pl.low ? 6 : 0) + 3 * pl.near : 0) - (pl.fovA || 0)) * k;
    pl.lowK = (pl.lowK || 0) + ((on && pl.low ? 1 : 0) - (pl.lowK || 0)) * Math.min(1, dt * 1.6);
    if (on) { cam.position.y -= 1.6 * pl.lowK; cam.rotateX(0.05 * pl.lowK); cam.rotateZ(-(turn || 0) * pl.drift * 0.09); }
    cam.fov += pl.fovA; cam.updateProjectionMatrix();
  } };
  Object.assign(C, { feel, HIGH_Y, LOCK_S, WARN_S, pilotRisk, charge, updateCrates });
}
