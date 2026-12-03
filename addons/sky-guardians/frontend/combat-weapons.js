/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: armas del jugador (balas, cohetes, misiles, ayuda de apuntado, fijar), daño al jugador y racha, bengalas y misiles enemigos contra ti
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { ASSIST_RANGE, PLAYER_R, MSL, STREAK_GRACE, PC, FLARE_RECHARGE, FLARE_GAP } from "./combat-data.js";

export function initWeapons(C) {
  const { api, THREE, S, scene, t, snd, rum, distToMe, V, rnd, game, pl, pk, maxHull, maxShield, ammoMax, flaresMax, enemies, shake } = C;
  const { _a, _b, _c, _d, _q, _I, _prev, _m4, _s3, _z } = C.T;
  // ── Balas (una InstancedMesh: trazadoras alargadas) ──
  const MAXB = 700;
  const bGeo = new THREE.BoxGeometry(0.45, 0.45, 1);
  const bMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const bMesh = new THREE.InstancedMesh(bGeo, bMat, MAXB); bMesh.frustumCulled = false; bMesh.count = 0; scene.add(bMesh);
  const bullets = [], bPool = [];   // { p, v, life, dmg, own: "p"|"e", len } · bPool: las que se pueden reutilizar
  let bRep = 0;                     // con el cupo lleno, se reutiliza una de las que vuelan (en rueda)
  function clearBullets() { for (const b of bullets) bPool.push(b); bullets.length = 0; bMesh.count = 0; }
  const C_PB = new THREE.Color(1.0, 0.82, 0.45), C_EB = new THREE.Color(1.0, 0.3, 0.18), C_AB = new THREE.Color(0.7, 1.0, 0.78);
  // ── Cohetes y misiles ──
  const rGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8); rGeo.rotateX(Math.PI / 2);
  const mGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.8, 8); mGeo.rotateX(Math.PI / 2);
  const rMat = new THREE.MeshStandardMaterial({ color: 0xd8dadc, roughness: 0.5, metalness: 0.3 });
  const shots = [];     // { kind, mesh, p, v, life, target, dmg, splash }

  // ── Daño al jugador ──
  function damagePlayer(d) {
    if (!pl.alive || S.crashT > 0) return;
    pl.sinceHit = 0; pl.dmgT = 0.35;
    snd("playerHit"); rum(0.55, 0.4, 170); shake(1.2);
    if (pl.shield > 0 && pl.shield <= d) snd("shieldDown");
    const s = Math.min(pl.shield, d); pl.shield -= s; d -= s;
    pl.hull -= d;
    if (pl.hull <= 0) { pl.hull = 0; pl.alive = false; pl.kit = false; streakReset("streakShot"); api.crash("shot"); }
    else streakHit(false);
  }
  // Racha: un escalón menos (×n → ×n-1, nunca por debajo de ×1), como mucho uno cada STREAK_GRACE s; el reloj sigue igual
  function streakHit(tower) {
    if (pl.streak <= 1 || game.time - (pl.streakHitT ?? -99) < STREAK_GRACE) return;
    pl.streakHitT = game.time; pl.streak--;
    if (!game.training) game.feed.push({ txt: (tower ? "🗼 " : "") + t("streak", { n: pl.streak }), t: 1.6, col: "#ff6a50" });
  }
  // Derribado o estrellado: la racha, a cero
  function streakReset(why) {
    if (pl.streak > 1 && !game.training) game.feed.push({ txt: t(why), t: 1.6, col: "#ff9a6a" });
    pl.streak = 0; pl.comboT = 0;
  }
  function resetPlayer() {
    Object.assign(pl, { hull: maxHull(), shield: maxShield(), sinceHit: 99, heat: 0, over: false, gunCD: 0, ammo: ammoMax(), reloadT: 0, salvoLeft: 0, locks: [], lockT: 0, alive: true, pw: {},
      flares: flaresMax(), flareT: 0, kit: false });   // el kit se pierde igual al estrellarse que al ser derribado
    for (const m of emissiles) m.target = null;   // los misiles que te perseguían se pierden
  }

  // ── Bengalas: desvían los misiles que te persiguen (se recargan de una en una) ──
  const flares = [];   // { p, v, life }
  function dropFlares() {
    const f = S.flight; if (!f || !pl.alive || S.crashT > 0 || !game.on || game.over || pl.flareCD > 0) return;
    if (pl.flares <= 0) { snd("empty"); return; }
    pl.flares--; pl.flareCD = FLARE_GAP; game.flaresUsed = (game.flaresUsed || 0) + 1;
    const { fwd, up, right } = f.axes();
    const fresh = [];
    for (let i = 0; i < 6; i++) {
      const side = (i % 2 ? 1 : -1) * (0.6 + rnd() * 0.6);
      const v = f.vel.clone().multiplyScalar(0.55).addScaledVector(right, side * 28).addScaledVector(up, -12 - rnd() * 14).addScaledVector(fwd, -25 - rnd() * 20);
      const r = { p: f.pos.clone().addScaledVector(fwd, -S.P.len * 0.4), v, life: 3.2 + rnd() * 0.8 }; flares.push(r); fresh.push(r);
    }
    snd("flare"); rum(0.1, 0.25, 90);
    // cada misil que te persigue se va (casi siempre) detrás de una bengala
    for (const m of emissiles) if (m.target === "player" && m.p.distanceTo(f.pos) < 2800 && rnd() < MSL.decoyP[game.diff]) { m.target = null; m.decoy = fresh[(rnd() * fresh.length) | 0]; m.decoyed = true; }
  }
  function updateFlares(dt) {
    if (pl.flareCD > 0) pl.flareCD -= dt;
    if (pl.flares < flaresMax() && (pl.flareT += dt) >= FLARE_RECHARGE * (1 - 0.25 * pk("flares"))) { pl.flareT = 0; pl.flares++; }
    if (pl.flares >= flaresMax()) pl.flareT = 0;
    for (let i = flares.length - 1; i >= 0; i--) {
      const r = flares[i]; r.life -= dt; r.v.y -= 9.8 * dt * 0.5; r.v.multiplyScalar(1 - 0.6 * dt); r.p.addScaledVector(r.v, dt);
      C.fx.sparks.spawn(r.p.x, r.p.y, r.p.z, 0, 0, 0, 0.12, 4.5, 2, PC.fl0, PC.fl1, 0, 0);
      if ((r.sm = (r.sm || 0) + dt) > 0.05) { r.sm = 0; C.fx.smoke.spawn(r.p.x, r.p.y, r.p.z, 0, 0.6, 0, 2, 1.5, 6, PC.fls0, PC.fls1, 0.5, -0.2); }
      if (r.life <= 0) C.swapOut(flares, i);
    }
  }

  // ── Misiles enemigos contra el jugador ──
  const emissiles = [];   // { mesh, p, v, life, target: "player"|null, decoy }
  const emGeo = new THREE.CylinderGeometry(0.18, 0.18, 3, 8); emGeo.rotateX(Math.PI / 2);
  const emMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, metalness: 0.3 });
  function fireAtPlayer(from, vel0) {
    const f = S.flight; if (!f || !pl.alive || S.crashT > 0 || game.over || game.training) return false;
    let onMe = 0; for (const m of emissiles) if (m.target === "player") onMe++;
    if (onMe >= MSL.max[game.diff]) return false;
    const m = C.takeProj("em", emGeo, emMat); m.mesh.position.copy(from);
    m.p.copy(from); m.v.copy(vel0); m.v.setLength(m.v.length() + MSL.speed0);
    Object.assign(m, { life: MSL.life, target: "player", decoy: null, decoyed: false, trail: 0, sp: m.v.length() });
    emissiles.push(m);
    snd("missileLaunch", distToMe(from));
    return true;
  }
  const _mW = V(), _mQ = new THREE.Quaternion();
  function updateEMissiles(dt) {
    const f = S.flight, alive = f && pl.alive && !(S.crashT > 0);
    for (let i = emissiles.length - 1; i >= 0; i--) {
      const m = emissiles[i]; m.life -= dt; _prev.copy(m.p);
      if (m.target === "player" && !alive) m.target = null;
      m.sp = Math.min(Math.max(C.playerCruise * 1.9, 330), m.sp + MSL.accel * dt);
      const dir = _a.copy(m.v).normalize();
      let aim = null;
      if (m.target === "player") aim = leadPoint(m.p, _mW.set(0, 0, 0), { pos: f.pos, vel: f.vel }, m.sp, _c);
      else if (m.decoy && m.decoy.life > 0) aim = _c.copy(m.decoy.p);
      if (aim) {
        const want = _b.copy(aim).sub(m.p).normalize(), ang = dir.angleTo(want);
        const turn = MSL.turn * (game.weather === "storm" ? 0.85 : 1);
        if (ang > 1e-4) { _mQ.setFromUnitVectors(dir, want); _mQ.slerp(_I, 1 - Math.min(1, turn * dt / ang)); dir.applyQuaternion(_mQ); }
      }
      m.v.copy(dir).multiplyScalar(m.sp);
      m.p.addScaledVector(m.v, dt);
      m.mesh.position.copy(m.p); m.mesh.lookAt(_b.copy(m.p).add(m.v));
      if ((m.trail += dt) > 0.025) { m.trail = 0; C.fx.smoke.spawn(_prev.x, _prev.y, _prev.z, 0, 0.4, 0, 1.8, 1.2, 5, PC.em0, PC.tr1, 0.6, -0.2); C.fx.fire.spawn(_prev.x, _prev.y, _prev.z, 0, 0, 0, 0.05, 2, 0.6, PC.trf0, PC.trf1, 0, 0); }
      let done = m.life <= 0 || m.p.y < api.groundAt(m.p.x, m.p.z), hitMe = false;
      if (!done && m.target === "player" && segSphere(_prev, m.p, f.pos, MSL.fuse)) { damagePlayer(MSL.dmg[game.diff]); done = hitMe = true; }
      if (!done && m.decoy && m.p.distanceTo(m.decoy.p) < 16) done = true;
      if (!done && m.decoy && m.decoy.life <= 0) m.decoy = null;
      if (done) {
        // esquivado: se lo llevó una bengala o se quedó sin combustible persiguiéndote
        if (!hitMe && alive && (m.decoyed || m.target === "player")) { game.dodged = (game.dodged || 0) + 1; game.feed.push({ txt: t("dodged"), t: 1.6, col: "#7ee08a" }); }
        C.boom(m.p, 0.5); snd("explosion", distToMe(m.p), 0.5); C.dropProj(m); C.swapOut(emissiles, i);
      }
    }
  }
  const missileOnMe = () => emissiles.some(m => m.target === "player");

  // ── Apuntado ──
  // Todo apunta al morro (la mira desplazable de antes, aimPitch, siempre valía 0)
  const _aimV = V();
  function aimFwd(f) { return _aimV.copy(f.axes().fwd); }
  function leadPoint(from, fromVel, e, speed, out) {
    out.copy(e.pos); let tt = 0;
    for (let k = 0; k < 3; k++) { tt = out.distanceTo(from) / speed; out.copy(e.pos).addScaledVector(_d.copy(e.vel).sub(fromVel), tt); }
    return out;
  }
  // El enemigo más alineado con el morro dentro del cono (o el fijado si está dentro)
  function assistTarget(from, fwd, speed) {
    let best = null, ba = C.ASSIST_CONE;
    const lk = pl.lockTarget && pl.lockTarget.alive ? pl.lockTarget : null;
    const test = e => {   // true = es el fijado y vale (no hace falta mirar más)
      if (!e.alive) return false;
      const d = e.pos.distanceTo(from); if (d > ASSIST_RANGE) return false;
      leadPoint(from, S.flight.vel, e, speed, _c);
      const ang = _a.copy(_c).sub(from).normalize().angleTo(fwd);
      const lim = e === pl.lockTarget ? C.ASSIST_CONE * 1.3 : C.ASSIST_CONE;
      if (ang < Math.min(ba, lim)) { ba = ang; best = e; if (e === pl.lockTarget) return true; }
      return false;
    };
    if (lk && test(lk)) return best;
    for (const e of enemies) if (test(e)) break;
    return best;
  }
  // Dirección de disparo: el morro (o la mira), desviado hacia el punto de impacto según lo centrado que esté
  function assistDir(p, f, fwd, tgt, speed) {
    const dir = _a.copy(fwd);
    if (!tgt) return dir;
    const lead = leadPoint(p, f.vel, tgt, speed, _c).sub(p).normalize();
    const cone = tgt === pl.lockTarget ? C.ASSIST_CONE * 1.3 : C.ASSIST_CONE;
    const k = Math.max(0, 1 - dir.angleTo(lead) / cone) * C.ASSIST_K;
    return dir.lerp(lead, k).normalize();
  }
  function cycleLock() {   // el siguiente enemigo más cerca del centro de la pantalla
    const f = S.flight; if (!f) return;
    const fwd = aimFwd(f);
    const list = enemies.filter(e => e.alive).map(e => [e, _a.copy(e.pos).sub(f.pos).normalize().angleTo(fwd)]).sort((a, b) => a[1] - b[1]);   // primero los de delante; si no hay, cualquiera (como en los juegos modernos)
    if (!list.length) { pl.lockTarget = null; return; }
    const i = list.findIndex(x => x[0] === pl.lockTarget);
    pl.lockTarget = list[(i + 1) % list.length][0];
  }

  // ── Disparos ──
  function muzzle(m, f, out) { const { fwd, up, right } = f.axes(); return out.copy(f.pos).addScaledVector(right, m[0]).addScaledVector(up, m[1]).addScaledVector(fwd, -m[2]); }
  function addBullet(p, v, dmg, own, len, tower = null) {
    let b;
    if (bullets.length >= MAXB) { bRep = (bRep + 1) % MAXB; b = bullets[bRep]; }
    else { b = bPool.pop() || { p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, dmg: 0, own: "p", len: 0, tower: null }; bullets.push(b); }
    b.p.copy(p); b.v.copy(v); b.life = 1.8; b.dmg = dmg; b.own = own; b.len = len; b.tower = tower;
    if (own === "p") game.shots++;
  }
  const _fw1 = V(), _fwH = V();   // dirección de la mira: disparos (_fw1) y HUD (_fwH)
  function firePlayerGun(dt) {
    const f = S.flight, G = C.W.gun;
    pl.gunCD -= dt;
    if (pl.over || pl.gunCD > 0) return;
    const rapid = pl.pw.rapid > 0;
    pl.gunCD += 1 / (G.rate * (rapid ? 1.6 : 1) * (1 + 0.15 * pk("rate"))); if (pl.gunCD < 0) pl.gunCD = 0;
    pl.firedT = 0.12;
    const fwd = _fw1.copy(aimFwd(f));
    const tgt = assistTarget(f.pos, fwd, G.speed);
    for (const m of G.muzzles) {
      const p = muzzle(m, f, _b);
      const dir = assistDir(p, f, fwd, tgt, G.speed);
      dir.x += (rnd() - 0.5) * G.spread * 2; dir.y += (rnd() - 0.5) * G.spread * 2; dir.z += (rnd() - 0.5) * G.spread * 2; dir.normalize();
      addBullet(p, _d.copy(f.vel).addScaledVector(dir, G.speed), G.dmg * (1 + 0.2 * pk("dmg")), "p", G.len);
      C.fx.fire.spawn(p.x, p.y, p.z, f.vel.x, f.vel.y, f.vel.z, 0.05, 2.2, 1, PC.mz0, PC.mz1, 0, 0);
    }
    if (!rapid) { pl.heat += G.heat * (1 - 0.15 * pk("rate")); if (pl.heat >= 1) { pl.heat = 1; pl.over = true; } }
    snd(G.name === "cannon" ? "cannon" : "gun"); rum(0, 0.12, 35);
  }
  function launch(kind, p, v, target, sec) {
    const s = C.takeProj(kind, kind === "missile" ? mGeo : rGeo, rMat); s.mesh.position.copy(p);
    s.p.copy(p); s.v.copy(v); s.kind = kind; s.life = kind === "missile" ? 7 : 4; s.target = target; s.sec = sec; s.trailAcc = 0;
    shots.push(s);
    game.shots++;
  }
  function fireRocket() {
    snd("rocket"); rum(0.15, 0.3, 80);
    const f = S.flight, R = C.W.sec, fwd = _fw1.copy(aimFwd(f));
    const m = R.muzzles[pl.salvoSide++ % R.muzzles.length], p = muzzle(m, f, _b);
    const tgt = assistTarget(f.pos, fwd, R.speed);
    const dir = assistDir(p, f, fwd, tgt, R.speed);
    dir.x += (rnd() - 0.5) * 0.02; dir.y += (rnd() - 0.5) * 0.02; dir.z += (rnd() - 0.5) * 0.02; dir.normalize();
    launch("rocket", p, _d.copy(f.vel).addScaledVector(dir, R.speed), null, R);
  }
  function fireMissile(target) {
    snd("missile"); rum(0.2, 0.3, 120);
    const f = S.flight, Mi = C.W.sec, fwd = _fw1.copy(aimFwd(f));
    const m = Mi.muzzles[pl.salvoSide++ % Mi.muzzles.length], p = muzzle(m, f, _b);
    launch("missile", p, _d.copy(f.vel).addScaledVector(fwd, Mi.speed * 0.3), target, Mi);
  }
  C.fire2Prev = false;
  function secondary(dt, fire2) {
    const sec = C.W.sec;
    const AM = ammoMax(), RL = sec.reload * (1 - 0.2 * pk("sec"));
    if (pl.pw.ammo > 0) { pl.ammo = AM; pl.reloadT = 0; }
    // Recarga: de uno en uno
    if (pl.ammo < AM) { pl.reloadT += dt; if (pl.reloadT >= RL) { pl.reloadT = 0; pl.ammo++; } } else pl.reloadT = 0;
    if (sec.kind === "rockets") {
      if (fire2 && !C.fire2Prev && pl.salvoLeft === 0 && pl.ammo > 0) pl.salvoLeft = Math.min(sec.salvo, pl.ammo);
      if (pl.salvoLeft > 0) {
        pl.salvoCD -= dt;
        if (pl.salvoCD <= 0) { pl.salvoCD = sec.gap; pl.salvoLeft--; pl.ammo--; fireRocket(); }
      }
    } else {
      // Misiles: mantener = fijar hasta 4 en el cono; soltar = lanzar uno a cada fijado
      const f = S.flight, fwd = _fw1.copy(aimFwd(f));
      if (fire2) {
        pl.lockT += dt;
        if (pl.lockT >= sec.lockTime && pl.locks.length < Math.min(sec.maxLock, pl.ammo)) {
          let best = null, bd = sec.range;   // el más cercano dentro del cono que no esté ya fijado
          for (const e of enemies) {
            if (!e.alive || pl.locks.includes(e)) continue;
            const d = e.pos.distanceTo(f.pos);
            if (d < bd && _a.copy(e.pos).sub(f.pos).normalize().angleTo(fwd) < sec.cone) { bd = d; best = e; }
          }
          if (best) { pl.locks.push(best); pl.lockT = 0; snd("lock"); }
          else snd("locking");
        }
      } else if (C.fire2Prev) {
        if (pl.locks.length) { for (const e of pl.locks) if (pl.ammo > 0) { pl.ammo--; fireMissile(e); } }
        else if (pl.ammo > 0) { pl.ammo--; fireMissile(pl.lockTarget && pl.lockTarget.alive ? pl.lockTarget : null); }
        pl.locks.length = 0; pl.lockT = 0;
      }
      { let n = 0; for (const e of pl.locks) if (e.alive) pl.locks[n++] = e; pl.locks.length = n; }
    }
    C.fire2Prev = fire2;
  }

  // ── Proyectiles ──
  const _seg = V(), _rel = V();
  function segSphere(a, b, c, r) {   // ¿el segmento a→b pasa a menos de r de c?
    _seg.subVectors(b, a); const L2 = _seg.lengthSq();
    const tt = L2 > 0 ? Math.max(0, Math.min(1, _rel.subVectors(c, a).dot(_seg) / L2)) : 0;
    return _rel.copy(a).addScaledVector(_seg, tt).distanceToSquared(c) < r * r;
  }
  const _V0 = new THREE.Vector3();   // cero (solo se lee)
  function updateBullets(dt) {
    const f = S.flight;
    let n = 0;
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; b.life -= dt;
      _prev.copy(b.p); b.v.y -= 9.8 * dt * 0.3; b.p.addScaledVector(b.v, dt);
      let dead = b.life <= 0;
      if (!dead && (b.own === "p" || b.own === "a" || b.own === "w")) {
        for (const e of enemies) if (e.alive && segSphere(_prev, b.p, e.pos, e.R)) { C.damageEnemy(e, b.dmg, b.p, b.own === "p", b.own); dead = true; break; }
      } else if (!dead && b.own === "e" && f && pl.alive && !(S.crashT > 0)) {
        if (segSphere(_prev, b.p, f.pos, PLAYER_R)) { damagePlayer(b.dmg); C.sparkBurst(b.p, 4, 10); dead = true; }
      } else if (!dead && b.own === "t" && b.tower && b.tower.hp > 0 && b.tower.tw.hit(b.p)) { C.damageTower(b.tower, b.dmg, b.p); dead = true; }
      if (!dead && b.p.y < api.groundAt(b.p.x, b.p.z)) { dead = true; C.puff(b.p, 2, 2, 0.45); }
      if (dead) { bPool.push(b); C.swapOut(bullets, i); continue; }
    }
    for (const b of bullets) {
      if (n >= MAXB) break;
      _q.setFromUnitVectors(_z, _a.copy(b.v).normalize());
      _m4.compose(b.p, _q, _s3.set(1, 1, b.len)); bMesh.setMatrixAt(n, _m4); bMesh.setColorAt(n, b.own === "p" || b.own === "w" ? C_PB : b.own === "a" ? C_AB : C_EB); n++;
    }
    bMesh.count = n; bMesh.instanceMatrix.needsUpdate = true; if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
  }
  function explodeAt(p, sec) {
    C.boom(p, sec.kind === "missiles" ? 0.8 : 0.6);
    let counted = false;   // un disparo = como mucho un acierto (antes cada enemigo de la explosión inflaba la precisión)
    for (const e of enemies) if (e.alive) {
      const d = e.pos.distanceTo(p), r = (sec.splash || 14) + e.R * 0.5;
      if (d < r) { C.damageEnemy(e, sec.dmg * (1 - d / r * 0.6), p, true, "a", !counted); counted = true; }
    }
  }
  function updateShots(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.life -= dt; _prev.copy(s.p);
      if (s.kind === "missile") {
        const Mi = s.sec, sp = Math.min(Mi.vmax, s.v.length() + Mi.accel * dt);
        let dir = _a.copy(s.v).normalize();
        if (s.target && s.target.alive) {
          const want = leadPoint(s.p, _V0, s.target, sp, _c).sub(s.p).normalize();
          const ang = dir.angleTo(want);
          if (ang > 1e-4) { _q.setFromUnitVectors(dir, want); _q.slerp(_I, 1 - Math.min(1, Mi.turn * dt / ang)); dir.applyQuaternion(_q); }
        }
        s.v.copy(dir).multiplyScalar(sp);
      } else s.v.y -= 9.8 * dt * 0.5;
      s.p.addScaledVector(s.v, dt);
      s.mesh.position.copy(s.p); s.mesh.lookAt(_b.copy(s.p).add(s.v));
      // estela
      if ((s.trailAcc += dt) > 0.02) { s.trailAcc = 0; C.fx.smoke.spawn(_prev.x, _prev.y, _prev.z, 0, 0.5, 0, 1.6, 1.2, 4.5, PC.tr0, PC.tr1, 0.6, -0.2); C.fx.fire.spawn(_prev.x, _prev.y, _prev.z, 0, 0, 0, 0.06, 1.8, 0.6, PC.trf0, PC.trf1, 0, 0); }
      let hit = s.life <= 0 || s.p.y < api.groundAt(s.p.x, s.p.z);
      if (!hit) for (const e of enemies) if (e.alive && segSphere(_prev, s.p, e.pos, s.kind === "missile" ? e.R + 8 : e.R + 2)) { hit = true; break; }
      if (hit) { explodeAt(s.p, s.sec); C.dropProj(s); C.swapOut(shots, i); }
    }
  }

  Object.assign(C, { MAXB, bMesh, bullets, clearBullets, C_PB, C_EB, C_AB, rGeo, mGeo, rMat, shots, damagePlayer, streakHit, streakReset, resetPlayer, flares, dropFlares, updateFlares, emissiles, emGeo, emMat, fireAtPlayer, updateEMissiles, missileOnMe, aimFwd, leadPoint, assistTarget, assistDir, cycleLock, muzzle, addBullet, _fwH, firePlayerGun, launch, fireRocket, fireMissile, secondary, segSphere, updateBullets, explodeAt, updateShots });
}
