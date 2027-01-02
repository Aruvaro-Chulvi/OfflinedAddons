/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: enemigos: tipos, aparición, élites, derribos y daño, su IA y sus cohetes y bombas contra la torre
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { COMBO_MAX, LOW_AGL, comboWin, SAVE_R, MSL, WX_SPREAD, ELITE, PC, duelMax } from "./combat-data.js";
import { TOWER_SCALE as TS } from "./tower.js";
import { toon } from "./toon.js";

export function initEnemies(C) {
  const { api, THREE, S, scene, t, towers, snd, rum, distToMe, V, rnd, ZONE, zc, game, pl, REC, enemies, models, banner, slowMo, shake } = C;
  const { _a, _b, _c, _d, _q, _I, UP, _look, _e1, _e2, _e3, _prev } = C.T;
  // ── Enemigos ──
  const KIND = {   // radio para los impactos, vida, puntos y si va a por la torre
    escort:   { R: 10,   hp: 132,  pts: 100,  tower: false },
    attacker: { R: 10,   hp: 200,  pts: 150,  tower: true },
    drone:    { R: 6,   hp: 14,  pts: 50,   tower: true },
    cruise:   { R: 5,   hp: 10,  pts: 120,  tower: true },
    hmissile: { R: 3.5, hp: 4,   pts: 20,   tower: true },
    heli:     { R: 11,  hp: 252, pts: 200,  tower: true },
    bomber:   { R: 17,  hp: 512, pts: 300,  tower: true },
    boss:     { R: 28,  hp: 1170, pts: 2000, tower: true },
    dummy:    { R: 10,  hp: 40,  pts: 0,    tower: false },   // blanco de prácticas (entrenamiento)
  };
  const goesForTower = e => KIND[e.kind].tower;
  // El blanco de los que van a por la torre: la torre (o el monumento) si sigue en pie (antes, una de 5)
  const liveTower = () => { const o = towers()[0]; return o && o.hp > 0 ? o : null; };
  // Medidas del blanco: la torre (600 m, explanada de 141 m) o un monumento 3D (su altura y su radio)
  const tH = o => o.H || 132 * TS, tR = o => o.R || 31 * TS;
  const towerAim = (o, out, y = 100) => out.set(o.x, o.tw.root.position.y + y / 132 * tH(o), o.z);   // y: altura en la torre sin escalar (0–132)
  function spawnPoint(r = ZONE - 150) {   // a r m de la torre, por uno de los lados del plan de este minuto
    const s = game.sectors[(rnd() * game.sectors.length) | 0] ?? rnd() * Math.PI * 2, a = s + (rnd() - 0.5) * 0.7, c = zc();
    return new THREE.Vector3(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
  }
  const MSL_MAX = 6;   // misiles contra la torre a la vez en el aire, por piloto
  function spawn(kind, at = null, opts = {}) {
    const K0 = KIND[kind], lv = game.lv;
    if (kind === "hmissile") { let n = 0; for (const x of enemies) if (x.alive && x.kind === "hmissile") n++; if (n >= MSL_MAX * C.N) return null; }   // que el cielo no se llene de misiles
    const p = at ? at.clone() : opts.from || spawnPoint();
    if (!at) p.y = api.groundAt(p.x, p.z) + { escort: 700 + rnd() * 500, attacker: 600 + rnd() * 200, drone: 300 + rnd() * 80, cruise: 70, hmissile: 0, heli: 450, bomber: 760 + rnd() * 120, boss: 1000 }[kind];
    const model = models(kind === "dummy" ? "attacker" : kind); scene.add(model);
    const dir = opts.dir ? opts.dir.clone().normalize() : new THREE.Vector3(zc().x - p.x, 0, zc().z - p.z).normalize();
    // Vida: +3 % por nivel hasta el 20 y, desde ahí, ×1,03 por nivel. El jefe: según la dificultad y cuántas veces ha venido
    const bossN = kind === "boss" ? Math.max(1, game.bossN || 1) : 0, bossK = bossN ? (game.D.bossK || 1) * (1 + 0.2 * (bossN - 1)) : 1;
    const hpK = kind === "boss" ? bossK : (1 + Math.min(lv, 20) * 0.03) * Math.pow(1.03, Math.max(0, lv - 20));
    const elite = !!opts.elite && kind !== "boss" && kind !== "dummy" && kind !== "hmissile";
    const e = { id: ++REC.eid, kind, model, pos: p, dir, vel: V(), bank: 0, R: K0.R, hp: K0.hp * hpK, maxHp: K0.hp * hpK, alive: true, smokeAcc: 0, expl: null,
      state: "go", stT: 0, fireCD: 2 + rnd() * 2, burst: 0, burstCD: 0, gunT: 0, breakDir: V(), tgt: null, turn: 1, speed: 100, cur: 0,
      elite, shield: 0, shieldMax: 0, shieldMesh: null, fireK: 1, ptsK: 1, bossN };
    e.dmg = 1.5 + 0.09 * Math.min(lv, 15); e.spread = Math.max(0.022, 0.072 - lv * 0.003);   // viven más y disparan más rato: cada bala, algo más floja
    const sp = C.playerCruise * game.D.speedK;
    switch (kind) {
      case "escort":   e.speed = sp * Math.min(1.02, 0.8 + 0.018 * lv); e.turn = Math.min(1.05, 0.5 + 0.035 * lv); e.state = "attack"; e.fireCD = 3 + rnd() * 2; e.mslCD = 6 + rnd() * MSL.cd[game.diff]; break;
      case "attacker": e.speed = sp * Math.min(0.95, 0.72 + 0.012 * lv); e.turn = Math.min(0.9, 0.55 + 0.02 * lv); break;
      case "drone":    e.speed = sp * 0.85 + lv * 2; e.turn = 1.5; break;
      case "cruise":   e.speed = Math.max(200, sp * 1.1); e.turn = 1.7; break;
      case "hmissile": e.speed = 150; e.turn = 2.2; break;
      case "heli":     e.speed = 70; e.turn = 1.0; e.fireCD = 3; break;
      case "bomber":   e.speed = sp * 0.5; e.turn = 0.32; e.fireCD = 2; break;
      case "dummy":    e.speed = 60; e.turn = 0.5; e.home = (opts.home || p).clone(); break;
      case "boss":     e.speed = e.baseSpeed = sp * 0.42; e.turn = 0.22; e.fireCD = 2; e.droneT = 20; e.phase = 1;
        e.engines = (model.userData.engines || []).map(o => ({ off: new THREE.Vector3(...o), hp: 220 * bossK, alive: true, w: V(), smoke: 0 }));
        // Cada vez que vuelve, algo nuevo: 2.º escolta de cazas y drones desde el principio · 3.º andanadas de misiles
        // contra la torre · 4.º y siguientes, las dos cosas y más rápido
        e.ptsK = 1 + 0.25 * (bossN - 1);
        if (bossN >= 2) { e.droneT = 6; e.escorts = true; }
        if (bossN >= 3) e.salvoT = 12;
        if (bossN >= 4) { e.speed = e.baseSpeed = sp * 0.42 * 1.15; e.turn = 0.27; e.salvoGap = 10; }
        break;
    }
    if (elite) {   // élite: escudo que se come los primeros impactos, más rápido, dispara más y mejor
      e.shield = e.shieldMax = Math.max(6, e.maxHp * ELITE.shield);
      e.speed *= ELITE.speed; e.fireK = ELITE.fire; e.spread *= ELITE.spread; e.ptsK = ELITE.pts;
      if (e.mslCD !== undefined) e.mslCD *= ELITE.fire;
      const sm = new THREE.Mesh(eliteGeo, eliteMat); sm.scale.setScalar(e.R * 1.35); sm.renderOrder = 3; model.add(sm); e.shieldMesh = sm;
    }
    if (K0.tower) e.tgt = opts.tgt || liveTower();
    if (opts.route && C.city) { if (kind === "heli") heliRoute(e); else C.putOnRoute(e, opts); }
    enemies.push(e);
    if (bossN >= 2 && !opts.noEscort) {   // escolta del jefe: dos cazas a sus lados
      const side = V().set(-dir.z, 0, dir.x);
      for (const s of [-1, 1]) spawn("escort", p.clone().addScaledVector(side, s * 160).addScaledVector(dir, -60), { dir, elite: bossN >= 4 });
    }
    return e;
  }
  // Escudo de las élites: una burbuja violeta (aditiva) alrededor del avión, compartida por todos
  const eliteGeo = new THREE.SphereGeometry(1, 16, 10);
  const eliteMat = new THREE.MeshBasicMaterial({ color: 0xc58cff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  function dropShield(e) { if (e.shieldMesh) { e.model.remove(e.shieldMesh); e.shieldMesh = null; } }
  function killEnemy(e, byPlayer = true) {
    if (!e.alive) return;
    e.alive = false; dropShield(e);
    const big = { boss: 3, bomber: 2, drone: 0.6, hmissile: 0.4, cruise: 0.7 }[e.kind] || 1.2;
    // explosión con trozos solo para los aviones; drones y misiles, solo fuego y humo (en enjambre pesa mucho)
    if (!["hmissile", "drone", "cruise", "dummy"].includes(e.kind)) e.expl = new api.Explosion(scene, models.pieces(e.model), e.pos, e.vel, e.R * 1.5);
    scene.remove(e.model);
    C.boom(e.pos, big);
    { const d = distToMe(e.pos); snd("explosion", d, Math.min(2, big)); if (d < 400) rum(0.35, 0.5, 160); C.quake(e.pos, 700, 2.6 * Math.min(2, big)); }
    if (byPlayer) { if (e.kind === "boss") { slowMo(0.3, 1600); shake(5); } else slowMo(0.15, 70); }
    if (byPlayer) {
      // Racha (combo): cada derribo sube el multiplicador hasta ×8, pero hay que encadenarlos: si pasa
      // demasiado tiempo sin derribar (cada vez menos cuanto más alta), se pierde. El daño a la torre o a ti la
      // baja un escalón (streakHit); que te derriben, entera.
      // Vuelo rasante: derribo volando a menos de LOW_AGL sobre el suelo → dos escalones de golpe
      const fp = S.flight && S.flight.pos, low = !!fp && fp.y - api.groundAt(fp.x, fp.z) < LOW_AGL;
      pl.streak = Math.min(pl.streak + (low ? 2 : 1), COMBO_MAX); pl.comboT = comboWin(pl.streak); game.bestStreak = Math.max(game.bestStreak, pl.streak);
      game.kills++; pl.kills++; game.killsBy[e.kind] = (game.killsBy[e.kind] || 0) + 1; if (low) game.lowKills = (game.lowKills || 0) + 1;
      if (low || pl.streak > 1) game.feed.push({ txt: `${pl.streak > 1 ? "×" + pl.streak : ""}${low ? `  ${t("lowBonus")}` : ""}`, t: 1.4, col: low ? "#7ff0ff" : undefined });
      // ¡Salvada!: derribado cuando ya estaba encima de la torre
      if (KIND[e.kind].tower && e.kind !== "boss" && !game.training && e.tgt && e.tgt.hp > 0 && Math.hypot(e.pos.x - e.tgt.x, e.pos.z - e.tgt.z) < SAVE_R) {
        game.saves = (game.saves || 0) + 1; pl.saves++; game.feed.push({ txt: t("saved"), t: 1.8, col: "#7ee08a" }); snd("saved");
      }
      C.maybeKit(e); C.maybePower(e);
      if (e.kind === "boss" && e.p3 === "avenue") game.bossAve = (game.bossAve || 0) + 1;   // derribado ya en la avenida
      if (e.kind === "boss") C.tell(t("bossDown"), 3, "good");
    }
    C.each(() => { if (pl.locks.length) pl.locks = pl.locks.filter(l => l !== e); if (pl.lockTarget === e) pl.lockTarget = null; });
  }
  function damageEnemy(e, dmg, at, mine = true, src = "a", countHit = true) {
    const other = () => { if (src === "w") { game.wingKills = (game.wingKills || 0) + 1; if (rnd() < 0.5) game.feed.push({ txt: t("wingKill"), t: 1.8, col: "#8fd0ff" }); } else game.aaKills = (game.aaKills || 0) + 1; };
    if (!e.alive) return;
    if (mine) { pl.hitT = 0.15; e.hurtAt = game.time; if (countHit) game.hits++; }
    if (at) C.sparkBurst(at, 5, 12);
    e.flash = 1;
    if (e.shield > 0) {   // élite: el escudo se come el daño hasta que se agota
      const a = Math.min(e.shield, dmg); e.shield -= a; dmg -= a;
      if (e.shield <= 0) { e.shield = 0; dropShield(e); C.sparkBurst(e.pos, 24, 22); }
      if (mine) snd("hit");
      if (dmg <= 0) return;
    }
    if (e.kind === "boss") {   // los motores reciben el daño entero; el fuselaje, la cuarta parte
      let eng = null, bd = Infinity;
      if (at) for (const m of e.engines) if (m.alive) { const d = m.w.distanceTo(at); if (d < 10 && d < bd) { bd = d; eng = m; } }
      if (eng) { eng.hp -= dmg; if (eng.hp <= 0) { eng.alive = false; C.boom(eng.w, 1.3); e.speed *= 0.85; game.feed.push({ txt: t("engineDown"), t: 1.8 }); } }
      else e.hp -= dmg * 0.25;
      if (e.hp <= 0 || !e.engines.some(m => m.alive)) { if (!mine) other(); killEnemy(e, mine); }
      return;
    }
    e.hp -= dmg; if (mine) snd("hit");
    if (e.hp <= 0) { if (!mine) other(); killEnemy(e, mine); }
  }

  // ── IA de los enemigos ──
  function steer(e, desired, dt) {
    desired.normalize();
    const ang = e.dir.angleTo(desired);
    const prevDir = _b.copy(e.dir);
    if (ang > 1e-4) { _q.setFromUnitVectors(e.dir, desired); const k = Math.min(1, e.turn * dt / ang); _q.slerp(_I, 1 - k); e.dir.applyQuaternion(_q).normalize(); }
    const turnY = prevDir.x * e.dir.z - prevDir.z * e.dir.x;   // alabeo hacia dentro de la curva
    const rate = dt > 0 ? Math.asin(Math.max(-1, Math.min(1, turnY))) / dt : 0;
    const want = Math.max(-1.25, Math.min(1.25, rate * e.speed / 9.81 * 0.12));
    e.bank += (want - e.bank) * Math.min(1, dt * 3);
  }
  // Los edificios de delante (hasta 3,5 s de vuelo): si no los pasa por encima, sube
  const AHEAD = [0, 0.6, 1.3, 2.3, 3.5];
  function overRoofs(e, desired) {
    if (!api.roofAt) return;
    let rf = -Infinity;
    for (const s of AHEAD) { const k = s * e.speed, r = api.roofAt(e.pos.x + e.dir.x * k, e.pos.z + e.dir.z * k); if (r !== null && r > rf) rf = r; }
    if (e.pos.y < rf + 40) desired.y = Math.max(desired.y, 0.25) + Math.min(1.5, (rf + 40 - e.pos.y) / 110);
  }
  // Suelo, techo, zona y (salvo si la ataca en ese momento) la torre
  function avoid(e, desired, minAgl = 220, skip = null, towersToo = true) {
    const agl = e.pos.y - api.groundAt(e.pos.x, e.pos.z);
    if (agl < minAgl) desired.y += (minAgl - agl) / 80;
    if (agl > 2500) desired.y -= 0.5;
    overRoofs(e, desired);
    const c = zc(), r = Math.hypot(e.pos.x - c.x, e.pos.z - c.z); if (r > ZONE) desired.addScaledVector(_a.set(c.x - e.pos.x, 0, c.z - e.pos.z).normalize(), (r - ZONE) / 300);
    if (towersToo) for (const o of towers()) {
      if (o === skip) continue;
      const dx = e.pos.x - o.x, dz = e.pos.z - o.z, hd = Math.hypot(dx, dz) || 1, top = o.tw.root.position.y + tH(o) * 1.14 + 30, rr = Math.max(160, tR(o) * 3.66);
      if (hd < rr && e.pos.y < top) { desired.x += dx / hd * (rr - hd) / 80; desired.z += dz / hd * (rr - hd) / 80; desired.y += 0.3; }
    }
  }
  function move(e, dt) {
    e.vel.copy(e.dir).multiplyScalar(e.speed * (e.kind !== "boss" && e.hp < e.maxHp * 0.3 ? 0.85 : 1));   // muy tocado, vuela peor
    e.pos.addScaledVector(e.vel, dt);
    if (C.crashed(e)) return false;
    if (e.pos.y < api.groundAt(e.pos.x, e.pos.z) + 3) { killEnemy(e, false); return false; }
    _look.copy(e.pos).sub(e.dir);
    e.model.position.copy(e.pos); e.model.up.copy(UP); e.model.lookAt(_look); e.model.rotateZ(-e.bank);
    wounds(e, dt);
    return true;
  }
  // El daño se ve: humo desde el 70 % de vida, un trozo que salta en cada tercio, fuego y tumbos al final, el casco cada vez
  // más negro y un destello al recibir. Solo adorna: con Math.random, para no tocar la suerte de la partida (rnd)
  const chunkMat = toon(THREE, { color: 0x6a6480 }), chunkGeo = new THREE.BoxGeometry(2.4, 0.35, 1.7), chunks = [], pz = () => Math.random() - 0.5;
  function wounds(e, dt) {
    if (e.kind === "hmissile" || e.kind === "dummy") return;
    const k = e.hp / e.maxHp, tn = e.model.userData.tint ||= new THREE.Color(1, 1, 1);
    e.flash = Math.max(0, (e.flash || 0) - dt * 7); tn.setScalar((k < 0.7 ? 0.5 + 0.5 * k / 0.7 : 1) + 1.4 * e.flash);
    if (k < 0.3 && e.kind !== "boss") { e.wob = (e.wob || 0) + dt; e.model.rotateZ(0.2 * Math.sin(e.wob * 9) + 0.1 * Math.sin(e.wob * 23)); }
    const st = k < 0.34 ? 2 : k < 0.67 ? 1 : 0;
    if (st > (e.hurtSt || 0)) {
      e.hurtSt = st;
      if (e.kind !== "drone" && e.kind !== "cruise") for (let i = 0; i <= st && chunks.length < 24; i++) {
        const m = new THREE.Mesh(chunkGeo, chunkMat); m.position.copy(e.pos); m.scale.setScalar((0.7 + 0.6 * Math.random()) * e.R / 10); scene.add(m);
        chunks.push({ m, t: 1.8, v: new THREE.Vector3(pz() * 40, 8 + pz() * 24, pz() * 40).addScaledVector(e.vel, 0.55), w: new THREE.Vector3(pz() * 14, pz() * 14, pz() * 14) });
      }
      for (let i = 0; i < 7; i++) C.fx.fire.spawn(e.pos.x, e.pos.y, e.pos.z, pz() * 20, pz() * 16, pz() * 20, 0.35, 5, 1.5, PC.fire0, PC.fire1, 2, 0);
    }
    if (k > 0.7 || (e.smokeAcc += dt) < (k < 0.34 ? 0.03 : 0.06)) return;
    e.smokeAcc = 0; const p = _b.copy(e.pos).addScaledVector(e.dir, -e.R * 0.8), z = k < 0.34 ? 1.5 : 1;
    C.fx.smoke.spawn(p.x, p.y, p.z, 0, 1, 0, 2 * z, 3 * z, 8 * z, PC.dmg0, PC.dmg1, 0.5, -0.3);
    if (k < 0.34) C.fx.fire.spawn(p.x, p.y, p.z, pz() * 3, pz() * 3, pz() * 3, 0.25, 4, 1, PC.fire0, PC.fire1, 1, 0);
  }
  function updateChunks(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]; c.v.y -= 22 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
      if ((c.t -= dt) < 0.4) c.m.scale.multiplyScalar(Math.max(0, 1 - 6 * dt));
      if (c.t <= 0) { scene.remove(c.m); C.swapOut(chunks, i); }
    }
  }
  // Ráfaga contra el jugador (balas «e») o contra una torre (balas «t»)
  function shoot(e, from, at, speed, dmg, spread, own, tower = null) {
    const dir = _a.copy(at).sub(from).normalize();
    dir.x += (rnd() - 0.5) * spread * 2; dir.y += (rnd() - 0.5) * spread * 2; dir.z += (rnd() - 0.5) * spread * 2; dir.normalize();
    C.addBullet(from, _d.copy(e.vel).addScaledVector(dir, speed), dmg, own, 12, tower);
  }
  function burstAtPlayer(e, dt, from, maxDist, cone, n, rate, spread) {
    const f = S.flight; if (!f || !pl.alive || S.crashT > 0) return;
    e.fireCD -= dt;
    if (e.burst > 0) {
      e.burstCD -= dt;
      if (e.burstCD <= 0) { e.burstCD = 1 / rate; e.burst--; C.leadPoint(from, e.vel, { pos: f.pos, vel: f.vel }, 800, _e3); shoot(e, from, _e3, 800, e.dmg, spread * (WX_SPREAD[game.weather] || 1), "e"); }
      return;
    }
    const d = f.pos.distanceTo(from);
    if (e.fireCD <= 0 && d < maxDist && cone(f) && C.los(from, f.pos)) { e.burst = n; e.fireCD = (2.2 + rnd() * 1.6 - Math.min(game.lv, 10) * 0.08) * e.fireK; }
  }
  // Cazas: cuándo dejan la persecución. Antes solo al pasar a 230 m, y girando los dos en círculo eso no llegaba nunca
  const TANGLE_S = 3;
  function disengage(e) {
    e.state = "break"; e.stT = 0; e.tangT = 0;
    e.breakDir.copy(e.dir).setY(0).normalize().applyAxisAngle(UP, (rnd() - 0.5) * 0.6).setY(e.trk != null ? 0.9 : 0.08 + rnd() * 0.1).normalize();   // entre edificios, la salida es hacia arriba
    e.trk = null; e.blind = 0;
  }
  /** ¿Le toca atacar? Solo unos pocos a la vez por piloto (duelMax); los que ya estaban, primero */
  function mayDuel(e) {
    let n = 0;
    for (const x of enemies) {
      if (x === e) break;
      if (x.alive && x.kind === "escort" && x.state === "attack" && x.ply === e.ply) n++;
    }
    return n < duelMax(game.lv);
  }
  // Helicóptero en la ciudad: su escondite es un cruce a 1,8 km de la torre, detrás de los rascacielos
  const HIDES = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  function heliRoute(e) {
    let b = HIDES[0], bd = Infinity;
    for (const h of HIDES) {
      const x = h[0] * C.AV, z = h[1] * C.AV; let d = Math.hypot(e.pos.x - x, e.pos.z - z);
      for (const q of enemies) if (q.alive && q.hide && q.hide[0] === x && q.hide[1] === z) d += 2500;
      if (d < bd) { bd = d; b = h; }
    }
    e.hide = [b[0] * C.AV, b[1] * C.AV]; C.putOnRoute(e, { to: b, lane: 0, alt: 85 });
  }
  /** Hasta dónde tiene que subir para ver la torre */
  function peekY(e, o) { const a = towerAim(o, _pk0, 100); for (let y = 160; y < 480; y += 20) if (C.los(_pk1.copy(e.pos).setY(y), a)) return y + 30; return 500; }
  const _pk0 = V(), _pk1 = V(), _trk = V();
  const AI = {
    escort(e, dt) {
      const f = S.flight, alive = pl.alive && !(S.crashT > 0), desired = _c;
      let slow = 1, tail = 0;   // tail: te sigue por las calles (combat-routes.js)
      if (e.lured > 0) e.lured -= dt;
      if (e.state === "attack" && alive) {
        C.leadPoint(e.pos, e.vel, { pos: f.pos, vel: f.vel }, 800, desired); desired.sub(e.pos);
        const dist = f.pos.distanceTo(e.pos), ang = e.dir.angleTo(_e1.copy(desired).normalize());
        // Enredados: cerca y sin conseguir apuntar (dando vueltas el uno sobre el otro). A los TANGLE_S s lo deja y se va recto
        e.tangT = dist < 1000 && ang > 0.35 ? (e.tangT || 0) + dt : Math.max(0, (e.tangT || 0) - dt);
        if (dist < (pl.low ? 120 : 230) || e.tangT > TANGLE_S) disengage(e);
        else if (dist < 1500 && !mayDuel(e)) disengage(e);   // ya te atacan bastantes: espera su turno lejos
        burstAtPlayer(e, dt, _e2.copy(e.pos).addScaledVector(e.dir, 8), 950, () => ang < 0.1, 8, 12, e.spread);
        if (e.state === "attack" && dist < 2000) {
          tail = C.chase(e, dt, _trk);
          if (tail === 1 || tail === 2) desired.copy(_trk);
          if (tail === 1 || tail === 0.5) { e.lured = 2.5; slow = 1.08; }
          // metido entre los edificios te pierde de vista: a los 5 s sin verte, lo deja
          if (pl.low && tail !== 1 && (e.seeT = (e.seeT || 0) - dt) <= 0) { e.seeT = 0.5; e.blind = C.los(e.pos, f.pos) ? 0 : (e.blind || 0) + 0.5; if (e.blind >= 5) disengage(e); }
        }
        // misil contra el jugador (desde el nivel 4): de frente o por detrás, a media distancia
        if (game.lv >= MSL.lv && e.mslCD !== undefined && (e.mslCD -= dt) <= 0) {
          const ma = e.dir.angleTo(_e1.copy(f.pos).sub(e.pos).normalize());
          if (dist < 1800 && dist > 350 && ma < 0.45 && C.los(e.pos, f.pos)) e.mslCD = C.fireAtPlayer(_e2.copy(e.pos).addScaledVector(e.dir, 6).addScaledVector(UP, -1.5), e.vel) ? MSL.cd[game.diff] * (0.8 + 0.4 * rnd()) * e.fireK : 3;
        }
      } else if (e.state === "break") {
        // se aleja en línea recta y sin prisa: es el momento de ponerse detrás y dispararle
        desired.copy(e.breakDir); slow = 0.85;
        if (e.stT > 9 || (e.stT > 5 && (!f || f.pos.distanceTo(e.pos) > 900))) { e.state = "attack"; e.stT = 0; e.tangT = 0; }
      } else desired.set(-e.pos.x, 0, -e.pos.z).normalize().addScaledVector(e.dir, 2);
      desired.normalize(); if (tail !== 1) avoid(e, desired, pl.low && e.state === "attack" ? 60 : 220); steer(e, desired, dt);
      const sp = e.speed; e.speed *= slow; move(e, dt); e.speed = sp;
    },
    // Avión de ataque: llega por arriba, pasada en picado con cañón y cohetes contra la torre, sale y vuelve
    attacker(e, dt) {
      const o = e.tgt, desired = _c;
      if (!o) desired.set(-e.pos.x, 0, -e.pos.z).normalize().addScaledVector(e.dir, 3);
      else {
        const aim = towerAim(o, _e1, 95), d = aim.distanceTo(e.pos);
        if (e.route && C.follow(e, desired)) { const tn = e.turn; e.turn = Math.max(1.15, tn); steer(e, desired, dt); e.turn = tn; move(e, dt); return; }   // rasante por las avenidas; cerca de la torre, sube
        if (e.state === "go") {
          desired.copy(aim).sub(e.pos); desired.y += 150 * Math.min(1, d / 2000);
          if (d < 2200 && e.dir.angleTo(_e2.copy(aim).sub(e.pos).normalize()) < 0.9) { e.state = "run"; e.stT = 0; e.rk = e.elite ? 3 : 2; e.rkT = 0; }
        } else if (e.state === "run") {
          desired.copy(aim).sub(e.pos);
          const ang = e.dir.angleTo(_e2.copy(desired).normalize());
          if (d < 1200 && ang < 0.2 && (e.gunT -= dt) <= 0) { e.gunT = 0.1; shoot(e, _e3.copy(e.pos).addScaledVector(e.dir, 8), aim, 800, 0.15, 0.007, "t", o); }
          if (d < 850 && e.rk > 0 && (e.rkT -= dt) <= 0) { e.rk--; e.rkT = 0.35; enemyShot("erocket", _e3.copy(e.pos).addScaledVector(e.dir, 6), _e2.copy(aim).sub(e.pos).normalize().multiplyScalar(e.speed + 260), o, 1.6); }
          if (d < 400 || e.stT > 14) { e.state = "out"; e.stT = 0; e.breakDir.copy(e.dir).setY(0).normalize().applyAxisAngle(UP, (rnd() < 0.5 ? 1 : -1) * 0.7).setY(0.25).normalize(); }
        } else {
          desired.copy(e.breakDir);
          if (e.stT > 7) { e.state = "go"; e.stT = 0; }   // salida larga y recta: da tiempo a ponerse detrás
        }
      }
      desired.normalize(); avoid(e, desired, e.state === "run" ? 50 : 150, e.state === "run" ? o : null); steer(e, desired, dt); move(e, dt);
    },
    // Blanco de prácticas: da vueltas despacio alrededor de su punto, sin disparar
    dummy(e, dt) {
      const to = _e1.copy(e.home).sub(e.pos); to.y = 0;
      const desired = _c.set(-to.z, 0, to.x).normalize().addScaledVector(to.normalize(), Math.max(0, e.pos.distanceTo(e.home) - 500) / 300);
      desired.y = (e.home.y - e.pos.y) / 200; desired.normalize();
      steer(e, desired, dt); move(e, dt);
    },
    // Dron kamikaze, misil de crucero y misil del helicóptero: directos contra la torre
    drone(e, dt) { kamikaze(e, dt, 5, 0); },
    cruise(e, dt) { kamikaze(e, dt, 12, 70); },
    hmissile(e, dt) { kamikaze(e, dt, 2, 0); if (Math.random() < 0.5) C.fx.smoke.spawn(e.pos.x, e.pos.y, e.pos.z, 0, 0.4, 0, 1.2, 1, 3.5, PC.hm0, PC.tr1, 0.6, -0.2); },
    // Helicóptero: se aparta a 1,3 km de su torre, se queda quieto y le lanza misiles
    heli(e, dt) {
      const o = e.tgt, city = !!e.hide;
      const rotor = e.model.getObjectByName("rotor"); if (rotor) rotor.rotation.y += dt * 28;
      const tr = e.model.getObjectByName("trotor"); if (tr) tr.rotation.y -= dt * 28;
      let want = 70;
      const desired = _c;
      if (!o) { desired.set(-e.pos.x, 0, -e.pos.z); }
      else {
        if (!e.hold || e.holdFor !== o) { const away = _e1.set(e.pos.x - o.x, 0, e.pos.z - o.z).normalize(); e.hold = new THREE.Vector3(o.x + away.x * 1300, 0, o.z + away.z * 1300); e.holdFor = o; }
        if (city) e.hold.set(e.hide[0], 0, e.hide[1]);
        e.hold.y = city ? 85 : Math.max(o.tw.root.position.y + 430, ((api.roofAt && api.roofAt(e.pos.x, e.pos.z)) ?? 0) + 60);
        const hd = Math.hypot(e.hold.x - e.pos.x, e.hold.z - e.pos.z);
        if (city && e.route && C.follow(e, desired, 0)) { /* por las avenidas hasta su escondite */ }
        else if (hd > 90) desired.set(e.hold.x - e.pos.x, 0, e.hold.z - e.pos.z);
        else {
          want = 0;
          const aim = towerAim(o, _e1, 100);
          desired.set(aim.x - e.pos.x, 0, aim.z - e.pos.z);
          if (city) {   // escondido tras los edificios · se asoma · dispara · vuelve a bajar
            e.peek ??= peekY(e, o); e.popT = (e.popT ?? 2) - dt;
            if (e.up) { e.hold.y = e.peek; if (Math.abs(e.pos.y - e.peek) < 12 && !(e.shotsLeft > 0) && e.popT <= 0) { e.up = false; e.popT = Math.max(2, 4 - game.lv * 0.12) * e.fireK; } }
            else if (e.popT <= 0) { e.up = true; e.shotsLeft = e.elite ? 3 : 2; e.popT = 1.2; }
            if (e.up && e.shotsLeft > 0 && Math.abs(e.pos.y - e.peek) < 12 && e.popT <= 0) {
              e.popT = --e.shotsLeft ? 1.3 : 1.6;
              spawn("hmissile", _e2.copy(e.pos).addScaledVector(e.dir, 5).setY(e.pos.y - 1.5), { tgt: o, dir: _e3.copy(aim).sub(e.pos) });
            }
          } else if ((e.fireCD -= dt) <= 0) {
            e.fireCD = Math.max(3.5, 6 - game.lv * 0.12) * e.fireK;
            spawn("hmissile", _e2.copy(e.pos).addScaledVector(e.dir, 5).setY(e.pos.y - 1.5), { tgt: o, dir: _e3.copy(aim).sub(e.pos) });
          }
        }
        { const dy = (e.hold.y - e.pos.y) * Math.min(1, dt * (city ? 1.5 : 0.5)); e.pos.y += city ? Math.max(-55 * dt, Math.min(55 * dt, dy)) : dy; }
      }
      desired.y = 0; if (desired.lengthSq() < 1e-6) desired.copy(e.dir); desired.normalize();
      e.dir.y = 0; e.dir.normalize();
      const ang = e.dir.angleTo(desired); if (ang > 1e-4) { _q.setFromUnitVectors(e.dir, desired); _q.slerp(_I, 1 - Math.min(1, e.turn * dt / ang)); e.dir.applyQuaternion(_q).normalize(); }
      e.cur += (want - e.cur) * Math.min(1, dt * 0.8);
      e.vel.copy(e.dir).multiplyScalar(e.cur);
      e.pos.addScaledVector(e.vel, dt);
      const gY = api.groundAt(e.pos.x, e.pos.z); if (e.pos.y < gY + 60) e.pos.y = gY + 60;
      _look.copy(e.pos).sub(e.dir);
      e.model.position.copy(e.pos); e.model.up.copy(UP); e.model.lookAt(_look); e.model.rotateX(-0.15 * e.cur / 70);
      wounds(e, dt);
    },
    // Bombardero: pasa por encima de su torre soltando bombas; ametralladora de cola contra el jugador
    bomber(e, dt) { bomberRun(e, dt, 760, 6, 2.5, 800, false); },
    // Jefe: bombardero estratégico; cada pasada sobre una torre le quita un 40 %; motores destruibles, torretas y drones
    boss(e, dt) {
      e.model.updateMatrixWorld(true);
      for (const m of e.engines) {
        m.w.copy(m.off).applyMatrix4(e.model.matrixWorld);
        if (!m.alive && (m.smoke += dt) > 0.04) { m.smoke = 0; C.fx.smoke.spawn(m.w.x, m.w.y, m.w.z, 0, 1, 0, 3, 4, 14, [0.1, 0.09, 0.09, 0.7], [0.25, 0.25, 0.25, 0], 0.5, -0.3); C.fx.fire.spawn(m.w.x, m.w.y, m.w.z, 0, 0, 0, 0.3, 4, 1.5, [1, 0.7, 0.3, 1], [1, 0.3, 0.05, 0], 0, 0); }
      }
      // Fases: 1 con 3–4 motores · 2 (furioso) con 2: más drones y misiles contra la torre · 3 con 1: se lanza contra la torre
      let nEng = 0; for (const m of e.engines) if (m.alive) nEng++;
      const ph = nEng >= 3 ? 1 : nEng === 2 ? 2 : 3;
      if (ph > e.phase) {
        e.phase = ph; snd("boss"); C.shakeAll(2.5); C.rumAll(0.4, 0.3, 600);
        if (ph === 2) { C.tell(t("bossP2"), 3, "boss"); e.droneT = 0; e.speed = Math.max(e.speed, e.baseSpeed); }
        else { C.tell(t(C.city ? "bossP3a" : "bossP3"), 4.5, "warn", t("bossP3sub")); e.speed = e.baseSpeed * 1.6; e.turn = 0.5; e.aimY = 70; e.bombs = 0; e.p3 = "out"; if (C.city) bossAxis(e);
          if (!e.tgt || e.tgt.hp <= 0) e.tgt = liveTower(); }
      }
      if (e.phase === 3) {
        if (e.axis && bossAvenue(e, dt)) return;
        // primero se aleja hasta 2 km de la torre (tiempo para reaccionar) y luego se lanza contra ella
        const o = e.tgt;
        if (e.p3 === "out" && o) {
          const out = _c.set(e.pos.x - o.x, 0, e.pos.z - o.z); const hd = out.length(); out.normalize(); out.y = (o.tw.root.position.y + 900 - e.pos.y) / 400;
          if (hd > 2000) e.p3 = "dive";
          out.normalize(); avoid(e, out, 300, null, false); steer(e, out, dt); move(e, dt); return;
        }
        kamikaze(e, dt, BOSS_RAM, 0);
        if (!e.alive) C.tell(t("bossRam"), 3, "warn");
        return;
      }
      // furioso: también misiles contra ti si andas cerca
      if (e.phase >= 2 && (e.pmT = (e.pmT ?? 8) - dt) <= 0) { e.pmT = 16; if (S.flight && S.flight.pos.distanceTo(e.pos) < 2500) C.fireAtPlayer(_e2.copy(e.pos).addScaledVector(UP, -6), e.vel); }
      if (e.phase === 2 && (e.msT = (e.msT ?? 3) - dt) <= 0) {
        e.msT = 10; const o = liveTower();
        if (o) for (let k = 0; k < 2; k++) spawn("hmissile", _e2.copy(e.pos).add(_e3.set((k ? 1 : -1) * 14, -8, 0)), { tgt: o, dir: _e3.set(o.x - e.pos.x, -200, o.z - e.pos.z) });
      }
      // 3.ª visita en adelante: andanadas de 4 misiles contra la torre también en la fase 1
      if (e.salvoT !== undefined && (e.salvoT -= dt) <= 0) {
        e.salvoT = e.salvoGap || 14; const o = liveTower();
        if (o) for (let k = 0; k < 4; k++) spawn("hmissile", _e2.copy(e.pos).add(_e3.set((k - 1.5) * 12, -8, 0)), { tgt: o, dir: _e3.set(o.x - e.pos.x, -200, o.z - e.pos.z) });
      }
      if ((e.droneT -= dt) <= 0) {
        e.droneT = e.phase >= 2 ? 20 : e.escorts ? 24 : 30;
        const nd = Math.min(4, 1 + e.bossN, C.room() + 2);   // vuelos de 2 drones la primera visita, 3 la segunda y 4 desde la tercera
        for (let k = 0; k < nd; k++) spawn("drone", _e2.copy(e.pos).add(_e3.set((k - (nd - 1) / 2) * 25, -12, 0)), { dir: e.dir, tgt: liveTower() });
      }
      bomberRun(e, dt, 1000, Math.min(10, 4 + 2 * e.bossN), 3, 1100, true);   // el primero suelta menos bombas: 6, 8, 10…
    },
  };
  // El final del jefe en la ciudad: se aleja, da la vuelta y baja en picado a una de las avenidas que llevan a la torre;
  // la recorre a ras de calle (72 m: por debajo de puentes y arcos) y se lanza contra ella. La avenida del oeste no: hay
  // vigas a 100 m en todo el camino y las atravesaría al bajar
  const BOSS_RAM = 24, AXES = [[1, 0], [0, 1], [0, -1]], B_OUT = 3500, B_DIVE = 3100, B_ALT = 72;
  function bossAxis(e) {
    e.axis = AXES.reduce((a, b) => (e.pos.x * b[0] + e.pos.z * b[1] > e.pos.x * a[0] + e.pos.z * a[1] ? b : a));
  }
  function bossAvenue(e, dt) {
    const [ax, az] = e.axis, s = e.pos.x * ax + e.pos.z * az, g = api.groundAt(e.pos.x, e.pos.z), d = _c;
    if (e.p3 === "out") {
      e.speed = e.baseSpeed * 2.4;
      if (s > B_OUT - 250) e.p3 = "avenue";
      d.set(ax * B_OUT - e.pos.x, 0, az * B_OUT - e.pos.z).normalize(); d.y = Math.max(-0.4, Math.min(0.4, (g + 640 - e.pos.y) / 300));
    } else {
      if (s < 950) { e.axis = null; return false; }   // la explanada: directo contra la torre
      e.speed = e.baseSpeed * 1.7;
      const q = s - 260, y = g + B_ALT + Math.max(0, Math.min(640 - B_ALT, (q - (B_DIVE - 800)) * 0.7));
      d.set(ax * q - e.pos.x, y - e.pos.y, az * q - e.pos.z);
      // se defiende: la ametralladora de cola, contra quien lo sigue
      burstAtPlayer(e, dt, _e2.copy(e.pos).addScaledVector(e.dir, -40), 900, f => _a.copy(f.pos).sub(e.pos).normalize().angleTo(_e1.copy(e.dir).negate()) < 1.2, 6, 9, 0.045);
    }
    // la vuelta, siempre de lado y sin perder altura
    if (e.p3 === "avenue" && e.dir.x * ax + e.dir.z * az > 0.1) d.set(-az, 0, ax);
    d.normalize(); steer(e, d, dt); move(e, dt); return true;
  }
  function kamikaze(e, dt, dmg, cruiseAgl) {
    const o = e.tgt, desired = _c;
    if (!o) { killEnemy(e, false); return; }
    if (e.aimY === undefined) e.aimY = 60 + rnd() * 55;   // a qué altura de la torre va
    const aim = towerAim(o, _e1, e.aimY), d = aim.distanceTo(e.pos);
    if (e.route && C.follow(e, desired)) { steer(e, desired, dt); move(e, dt); return; }
    desired.copy(aim).sub(e.pos);
    if (cruiseAgl && d > 700) { const agl = e.pos.y - api.groundAt(e.pos.x, e.pos.z); desired.y = 0; desired.normalize(); desired.y = (cruiseAgl - agl) / 120; }
    else if (!cruiseAgl && d > 900 && !(C.city && e.kind === "hmissile")) { desired.normalize(); desired.y *= 0.3; }
    desired.normalize();
    if (cruiseAgl || d > 900) avoid(e, desired, cruiseAgl ? 40 : 120, o, false);
    steer(e, desired, dt);
    if (!move(e, dt)) return;
    if (o.tw.hit(e.pos) || e.pos.distanceTo(aim) < 14 * TS) { C.damageTower(o, dmg, e.pos.clone()); killEnemy(e, false); }
  }
  function bomberRun(e, dt, alt, nBombs, bombDmg, gunRange, boss) {
    let o = e.tgt;
    if (!o || o.hp <= 0) o = e.tgt = liveTower();
    const desired = _c, base = o ? o.tw.root.position.y : api.groundAt(e.pos.x, e.pos.z);
    if (!o) desired.copy(e.dir);
    else if (e.state === "go") {
      desired.set(o.x - e.pos.x, 0, o.z - e.pos.z);
      const hd = desired.length(); desired.normalize(); desired.y = (base + alt - e.pos.y) / 300;
      // Suelta cuando, con lo que avanza la bomba al caer, va a dar en la torre
      const fallT = Math.sqrt(2 * Math.max(10, e.pos.y - base) / 9.8), lead = e.speed * 0.3 * fallT;
      if (hd < lead + 40 && !e.dropped && e.dir.angleTo(_e1.set(o.x - e.pos.x, 0, o.z - e.pos.z).normalize()) < 0.5) {
        e.dropped = true; e.bombs = nBombs; e.bombT = 0; e.state = "out"; e.stT = 0;
      }
    } else {
      desired.copy(e.dir).setY(0).normalize().setY((base + alt - e.pos.y) / 300);
      if (e.stT > 14) { e.state = "go"; e.dropped = false; if (boss) e.tgt = liveTower(); }
    }
    if (e.bombs > 0 && (e.bombT -= dt) <= 0) { e.bombT = 0.2; e.bombs--; enemyShot("bomb", _e2.copy(e.pos).addScaledVector(UP, -3), _e3.copy(e.vel).multiplyScalar(0.3), e.tgt, bombDmg); }
    // Ametralladora de cola (y torreta de arriba en el jefe) contra el jugador si lo tiene cerca y por detrás o al lado
    burstAtPlayer(e, dt, _e2.copy(e.pos).addScaledVector(e.dir, boss ? -40 : -14), gunRange, f => _a.copy(f.pos).sub(e.pos).normalize().angleTo(_e1.copy(e.dir).negate()) < (boss ? 2.2 : 1.3), boss ? 8 : 5, 9, boss ? 0.035 : 0.05);
    desired.y = Math.max(-0.25, Math.min(0.25, desired.y));
    desired.normalize(); avoid(e, desired, 300, null, false); steer(e, desired, dt); move(e, dt);
  }
  function updateEnemy(e, dt) {
    e.stT += dt;
    if (KIND[e.kind].tower && e.tgt && e.tgt.hp <= 0 && e.kind !== "boss" && e.kind !== "bomber") e.tgt = liveTower();
    AI[e.kind](e, dt);
  }

  // Proyectiles enemigos contra la torre: cohetes y bombas
  const eshots = [];
  const bombGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.8, 8); bombGeo.rotateX(Math.PI / 2);
  const bombMat = toon(THREE, { color: 0x2c3035, roughness: 0.6 });
  function enemyShot(kind, p, v, tower, dmg) {
    const s = C.takeProj(kind === "bomb" ? "bomb" : "erocket", kind === "bomb" ? bombGeo : C.rGeo, kind === "bomb" ? bombMat : C.rMat); s.mesh.position.copy(p);
    s.p.copy(p); s.v.copy(v); s.kind = kind; s.tower = tower; s.dmg = dmg; s.life = 12; s.trailAcc = 0;
    eshots.push(s);
  }
  function updateEnemyShots(dt) {
    for (let i = eshots.length - 1; i >= 0; i--) {
      const s = eshots[i]; s.life -= dt; _prev.copy(s.p);
      s.v.y -= 9.8 * dt * (s.kind === "bomb" ? 1 : 0.2);
      s.p.addScaledVector(s.v, dt);
      s.mesh.position.copy(s.p); s.mesh.lookAt(_b.copy(s.p).add(s.v));
      if (s.kind === "erocket" && (s.trailAcc += dt) > 0.03) { s.trailAcc = 0; C.fx.smoke.spawn(_prev.x, _prev.y, _prev.z, 0, 0.5, 0, 1.4, 1, 4, PC.er0, PC.er1, 0.6, -0.2); }
      const g = api.groundAt(s.p.x, s.p.z);
      let done = s.life <= 0, hitTower = false;
      if (s.tower && s.tower.hp > 0 && s.tower.tw.hit(s.p)) { done = true; hitTower = true; }
      if (!done && C.wall(_prev, s.p, s.p)) done = true;   // contra un edificio
      if (!done && s.p.y < g) {
        done = true;
        if (s.kind === "bomb" && s.tower && Math.hypot(s.p.x - s.tower.x, s.p.z - s.tower.z) < Math.max(60, tR(s.tower) * 1.45)) hitTower = true;
      }
      if (done) {
        if (hitTower) C.damageTower(s.tower, s.dmg, s.p); else if (s.p.y < g + 2) C.puff(s.p, 8, 6, 0.3);
        C.boom(s.p, s.kind === "bomb" ? 0.9 : 0.5);
        { const d = distToMe(s.p); snd("explosion", d, s.kind === "bomb" ? 1 : 0.6); C.quake(s.p, 400, 1.6); }
        C.dropProj(s); C.swapOut(eshots, i);
      }
    }
  }

  Object.assign(C, { KIND, goesForTower, liveTower, tH, tR, towerAim, spawnPoint, spawn, eliteGeo, eliteMat, dropShield, updateChunks, killEnemy, damageEnemy, steer, avoid, move, shoot, burstAtPlayer, AI, kamikaze, bomberRun, updateEnemy, eshots, bombGeo, bombMat, enemyShot, updateEnemyShots });
}
