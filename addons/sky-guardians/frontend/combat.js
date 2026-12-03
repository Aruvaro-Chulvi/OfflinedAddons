/* ═══════════════════════════════════════════════════════════════════════════
   ⚔️ Arcade Flow Sky Defender — combate
   Junta las piezas (combat-*.js) y lleva el fotograma, el comienzo y el final de la partida y lo que ven los demás
   módulos (createCombat). Cada pieza recibe C, el estado compartido:
   · combat-data.js: constantes (armas, ventajas, potenciadores, misiles, oleadas, colores)
   · combat-fx.js: partículas, explosiones y reserva de proyectiles
   · combat-weapons.js: armas del jugador, apuntado, daño al jugador, racha, bengalas y misiles contra ti
   · combat-enemies.js: enemigos, élites, su IA y sus disparos contra la torre
   · combat-waves.js: la torre (vida y daño) y las oleadas
   · combat-perks.js: kits, anillo, potenciadores y ventajas
   · combat-allies.js: torretas, reflectores y compañero IA
   · combat-hud.js: HUD de combate y de la repetición
   · combat-replay.js: repetición de los últimos 30 s
   Mandos (por defecto; se reasignan en controls.js):
   · Teclado: Espacio = arma 1 · V = arma 2 · Tab / E = siguiente objetivo · F = bengalas · N = llamar ya a la
     oleada · 1-2-3 = elegir ventaja. Ratón (con el puntero capturado): clic izquierdo = arma 1, derecho = arma 2.
   · Mando: RT = arma 1 · LT = arma 2 (mantener para fijar misiles) · Y = siguiente objetivo · B = bengalas ·
     X = llamar ya a la oleada · cruceta ← ↓ → = elegir ventaja.
   ═══════════════════════════════════════════════════════════════════════════ */
import { WEAPONS, HULL, BLITZ_S, COMBO_MAX, comboWin, POWER, FLARES, SHIELD, SHIELD_WAIT, SHIELD_REGEN } from "./combat-data.js";
import { TOWER_SCALE as TS } from "./tower.js";
import { enemyModels, ENEMY_RIM } from "./models.js";
import { createSearchlights } from "./lights.js";
import { bindings as B, kbHas, kbAny, firstPad } from "./controls.js";
import { initFx } from "./combat-fx.js";
import { initWeapons } from "./combat-weapons.js";
import { initEnemies } from "./combat-enemies.js";
import { initWaves } from "./combat-waves.js";
import { initPerks } from "./combat-perks.js";
import { initAllies } from "./combat-allies.js";
import { initHud } from "./combat-hud.js";
import { initReplay } from "./combat-replay.js";
export { WEAPONS, PERKS } from "./combat-data.js";

export function createCombat(api, { t, towers, onGameOver, sound, onWeather }) {
  // Lo que comparten los módulos del combate (combat-*.js)
  const C = { api, t, towers, onGameOver, sound, onWeather };
  C.ASSIST_CONE = 0.12; C.ASSIST_K = 0.8;   // ayuda de apuntado (setAssist): 0,12 rad ≈ 7°
  const snd = (n, ...a) => { if (sound) sound.play(n, ...a); };
  const rum = (a, b, ms) => { if (sound) sound.rumble(a, b, ms); };
  const distToMe = p => (S.flight ? S.flight.pos.distanceTo(p) : 9999);
  const { THREE, S, scene, camera } = api;
  const V = () => new THREE.Vector3();
  const rnd = Math.random;
  C.wrnd = Math.random;   // azar de las oleadas (composición, tema, lados); con semilla en la partida diaria
  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  const ZONE = 5500;
  // Centro de la zona: la torre (o el monumento), no el punto elegido en el mapa
  const zc = () => { const o = towers()[0]; return o ? o : { x: 0, z: 0 }; };
  // ── Jugador ──
  const pl = { hull: HULL, shield: SHIELD, sinceHit: 99, heat: 0, over: false, gunCD: 0, ammo: 0, reloadT: 0, salvoLeft: 0, salvoCD: 0, salvoSide: 0,
    locks: [], lockT: 0, lockTarget: null, streak: 0, alive: true, hitT: 0, dmgT: 0, pw: {}, flares: FLARES, flareT: 0, flareCD: 0, firedT: 0 };
  C.W = WEAPONS["sg-attack"]; C.playerCruise = 120;
  const game = { on: false, wave: 0, lv: 1, phase: "rest", restT: 6, score: 0, kills: 0, spawnT: 0, banner: null, bannerT: 0, feed: [], queue: [], sectors: [],
    D: null, diff: "normal", time: 0, shots: 0, hits: 0, killsBy: {}, bestStreak: 0, kitsDelivered: 0, over: false, overT: 0, reported: false,
    perks: {}, perkList: [], offer: null, weather: "clear", wxMode: "auto" };
  // Ventajas: nivel de cada una y lo que cambian
  const pk = k => game.perks[k] || 0;
  const maxHull = () => HULL + 25 * pk("armor"), maxShield = () => SHIELD + 20 * pk("shield");
  const ammoMax = () => Math.round(C.W.sec.ammo * (1 + 0.25 * pk("sec")));
  const flaresMax = () => FLARES + pk("flares");
  const reach = r => r * (pk("magnet") ? 1.8 : 1);
  // Repetición: los últimos 32 s de la partida (20 fotos por segundo) y las explosiones
  const REC = { on: false, frames: [], ev: [], acc: 0, eid: 0 };
  let warmCache = null;   // muestras para compilar los shaders en la carga (warmObjects)
  // ── Mandos ──
  const keys = new Set(); let mouseR = false, mouseL = false, padPrev = [false, false, false, false, false, false, false, false]; C.mouseAim = null;
  // Mando: se lee una vez por fotograma (pollPad, al principio de frame) y todo lo demás usa padNow
  C.padNow = null;
  // El mismo mando que el vuelo y los menús (firstPad, controls.js): con varios conectados, antes podía ser otro
  function pollPad() { C.padNow = firstPad(); }
  // «Reducir efectos» (ajustes): sin sacudidas ni cámara lenta en los derribos, sin parpadeos fuertes
  C.calm = false;
  C.gfxLevel = "bal";   // gráficos elegidos en Ajustes (perf / bal / quality): tope de enemigos sin __fsDbg
  const blink = ms => C.calm || (performance.now() / ms | 0) % 2 === 0;   // en calma, siempre «encendido» (fijo)
  addEventListener("keydown", e => {
    if (C.RP.on) { C.replayKey(e.code); e.preventDefault(); return; }
    if (!game.on) return;
    if (kbHas("fire1", e.code) || kbHas("fire2", e.code) || kbHas("target", e.code)) { keys.add(e.code); e.preventDefault(); }
    if (kbHas("target", e.code) && !e.repeat) C.cycleLock();
    if (kbHas("flare", e.code) && !e.repeat && !S.paused) C.dropFlares();
    if (kbHas("callWave", e.code) && !e.repeat && !S.paused) C.callWave();
    const pi = C.PERK_KEYS.indexOf(e.code) % 3; if (game.offer && pi >= 0 && !e.repeat && !S.paused) C.choosePerk(pi);
  });
  addEventListener("keyup", e => keys.delete(e.code));
  addEventListener("blur", () => { keys.clear(); mouseR = false; mouseL = false; });
  addEventListener("contextmenu", e => { if (game.on) e.preventDefault(); });
  // Ratón: con el puntero capturado (apuntado con el ratón), clic izquierdo = arma 1 y derecho = arma 2
  addEventListener("pointerdown", e => { if (!game.on) return; if (e.button === 2) mouseR = true; if (e.button === 0 && document.pointerLockElement) mouseL = true; });
  addEventListener("pointerup", e => { if (e.button === 2) mouseR = false; if (e.button === 0) mouseL = false; });
  const padNowB = [false, false, false, false, false, false, false, false], padOut = { fire1: false, fire2: false };
  function readPad() {
    const gp = C.padNow;
    // Mando: RT = arma 1, LT = arma 2 (mantener para fijar misiles), Y = siguiente objetivo
    const v = i => (gp && gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0);
    const now = padNowB;
    now[0] = v(B.pad.fire1) > 0.3; now[1] = v(B.pad.fire2) > 0.3; now[2] = v(B.pad.target) > 0.5; now[3] = v(B.pad.flare) > 0.5;
    now[4] = v(14) > 0.5; now[5] = v(13) > 0.5; now[6] = v(15) > 0.5; now[7] = v(B.pad.callWave) > 0.5;
    if (now[2] && !padPrev[2]) C.cycleLock();
    if (now[3] && !padPrev[3]) C.dropFlares();
    if (now[7] && !padPrev[7] && !S.paused) C.callWave();
    if (game.offer) for (let i = 0; i < 3; i++) if (now[4 + i] && !padPrev[4 + i]) { C.choosePerk(i); break; }   // cruceta ← ↓ →
    for (let i = 0; i < 8; i++) padPrev[i] = now[i];
    padOut.fire1 = now[0]; padOut.fire2 = now[1];
    return padOut;
  }
  const enemies = [];
  const models = enemyModels(api);
  function banner(txt, sec = 2.5, kind = "info", sub = "") { game.banner = txt; game.bannerT = sec; game.bannerMax = sec; game.bannerKind = kind; game.bannerSub = sub; }
  // Sensación: cámara lenta / parón (S.timeScale del motor, en tiempo real) y sacudida de cámara (rig.shake)
  C.slowUntil = 0;
  function slowMo(scale, ms) { S.timeScale = Math.min(S.timeScale ?? 1, scale); C.slowUntil = Math.max(C.slowUntil, performance.now() + ms); }
  function shake(m) { if (C.calm) return; api.rig.shake = Math.max(api.rig.shake || 0, m); }
  // Vectores de trabajo compartidos (los mismos objetos que cuando todo estaba en un archivo)
  const T = { _a: V(), _b: V(), _c: V(), _d: V(), _q: new THREE.Quaternion(), _I: new THREE.Quaternion(), UP: new THREE.Vector3(0, 1, 0), _look: V(),
    _e1: V(), _e2: V(), _e3: V(), _prev: V(), _m4: new THREE.Matrix4(), _s3: V(), _z: new THREE.Vector3(0, 0, 1) };
  Object.assign(C, { towers, onGameOver, sound, onWeather, snd, rum, distToMe, V, rnd, seeded, ZONE, zc, game, pl, pk, maxHull, maxShield, ammoMax, flaresMax, reach, REC, enemies, models, blink, banner, slowMo, shake, THREE, S, scene, camera, T });
  const { _a, _b, _c, _d, _q, _I, UP, _look, _e1, _e2, _e3, _prev, _m4, _s3, _z } = T;
  initFx(C);
  initWeapons(C);
  initEnemies(C);
  initWaves(C);
  initPerks(C);
  initAllies(C);
  initHud(C);
  initReplay(C);
  function stats() {
    return { wave: game.wave, score: game.score, kills: game.kills, killsBy: { ...game.killsBy }, time: game.time, diff: game.diff,
      accuracy: game.shots ? Math.min(1, game.hits / game.shots) : 0, bestStreak: game.bestStreak, kits: game.kitsDelivered,
      shots: game.shots, lastStand: !!game.lastStand, perfectUpTo: game.perfectUpTo || 0, saves: game.saves || 0, aaKills: game.aaKills || 0, mode: game.mode, won: !!game.won, wing: !!game.wing, wingKills: game.wingKills || 0, perks: game.perkList.slice(), weather: game.wxMode, dodged: game.dodged || 0, flaresUsed: game.flaresUsed || 0, hpLog: game.hpLog.slice(), waveTimes: game.waveTimes.slice() };
  }
  // ── Cada fotograma ──
  function frame(dt, frozen) {
    if (C.slowUntil && performance.now() > C.slowUntil) { C.slowUntil = 0; S.timeScale = 1; }
    pollPad();   // el mando, una sola vez por fotograma
    if (C.RP.on) { C.replayFrame(dt); return; }
    if (!game.on) { C.drawHud(0); return; }
    if (frozen) { C.drawHud(0); return; }
    const f = S.flight, playing = f && pl.alive && !(S.crashT > 0);
    if (pl.firedT > 0) pl.firedT -= dt;
    const pad = readPad();
    if (playing) {
      // la nave tocada echa humo (y fuego con poco casco)
      if (pl.hull < 40 && (pl.smokeAcc = (pl.smokeAcc || 0) + dt) > 0.05) {
        pl.smokeAcc = 0; const bk = _b.copy(f.pos).addScaledVector(f.axes().fwd, -S.P.len * 0.5);
        C.fx.smoke.spawn(bk.x, bk.y, bk.z, 0, 1, 0, 2.2, 2.5, 8, [0.14, 0.13, 0.12, 0.55], [0.3, 0.3, 0.3, 0], 0.6, -0.3);
        if (pl.hull < 20) C.fx.fire.spawn(bk.x, bk.y, bk.z, 0, 0, 0, 0.25, 3, 1.2, [1, 0.75, 0.3, 1], [1, 0.3, 0.05, 0], 0, 0);
      }
      const fire1 = kbAny("fire1", keys) || mouseL || pad.fire1, fire2 = kbAny("fire2", keys) || mouseR || pad.fire2;
      if (fire1) C.firePlayerGun(dt); else pl.gunCD = Math.max(0, pl.gunCD - dt);
      pl.heat = Math.max(0, pl.heat - (fire1 && !pl.over ? 0 : C.W.gun.cool) * dt);
      if (pl.over && pl.heat < 0.35) pl.over = false;
      C.secondary(dt, fire2);
      pl.sinceHit += dt;
      if (pl.sinceHit > SHIELD_WAIT - 0.8 * pk("shield")) pl.shield = Math.min(maxShield(), pl.shield + SHIELD_REGEN * (1 + 0.3 * pk("shield")) * dt);
    }
    game.time += dt;
    // derribado o estrellado (contra el suelo, un edificio…): la racha se pierde entera
    if (pl.streak > 0 && (!pl.alive || S.crashT > 0)) C.streakReset(pl.alive ? "streakCrash" : "streakShot");
    if (pl.kit && S.crashT > 0) pl.kit = false;   // estrellado: el kit se pierde ya (como al ser derribado)
    // Racha: el reloj solo corre en combate (en el respiro no hay a quién derribar)
    if (pl.streak > 0 && game.phase === "fight" && !game.over && !game.training && (pl.comboT -= dt) <= 0) {
      if (pl.streak > 1) game.feed.push({ txt: t("comboLost"), t: 1.6, col: "#ff9a6a" });
      pl.streak = 0;
    }
    // Blitz: 5 minutos desde la primera oleada
    if (game.mode === "blitz" && !game.over && game.wave > 0 && (game.left -= dt) <= 0) { game.left = 0; C.timeUp(); }
    // vida de la torre a lo largo de la partida (para la gráfica de los resultados), cada 2 s
    if (!game.over && (game.logT = (game.logT || 0) + dt) >= 2) { game.logT = 0; const o = towers()[0]; if (o) game.hpLog.push([Math.round(game.time), Math.round(o.hp)]); }
    if (sound) {
      const danger = enemies.some(e => e.alive && e.kind === "boss") || towers().some(o => o.hp > 0 && o.hp < 30);
      sound.intensity(game.over ? 0 : game.phase === "fight" && !game.training ? (danger ? 2 : 1) : 0);
      if (pl.alive && pl.hull < 30 && !(S.crashT > 0)) snd("lowHull");
    }
    if (game.best != null && !game.recordShown && game.score > game.best && game.best > 0) { game.recordShown = true; banner(t("newRecord"), 2.5, "good"); snd("record"); }
    C.updateWaves(dt);
    for (const e of enemies) if (e.alive) C.updateEnemy(e, dt);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!e.alive && e.expl && !e.expl.update(dt, api.groundAt)) { e.expl.dispose(); e.expl = null; }
      if (!e.alive && !e.expl) enemies.splice(i, 1);
    }
    C.updateBullets(dt);
    C.updateShots(dt);
    C.updateEnemyShots(dt);
    C.updateKits(dt);
    C.updatePowers(dt);
    C.updateTurrets(dt);
    C.updateFlares(dt);
    C.updateEMissiles(dt);
    C.lights.update(dt, api.SKY.night || 0, enemies, C.goesForTower);
    if (C.missileOnMe() && pl.alive && !(S.crashT > 0)) snd("missileWarn");
    if (!game.over) C.updateWing(dt);
    if (game.cruiseWarnT > 0) game.cruiseWarnT -= dt;
    // repetición: 20 fotos por segundo de lo que pasa (hasta que salen los resultados)
    if (REC.on && !game.reported && !game.training && (REC.acc += dt) >= 0.05) { REC.acc = 0; C.recFrame(); }
    if (game.over && !game.reported && (game.overT += dt) > 4) { game.reported = true; if (onGameOver) onGameOver(stats()); }
    const scale = api.pointScale(), light = 1 - 0.85 * api.SKY.night;
    C.fx.fire.update(dt, 0, 0, scale); C.fx.smoke.update(dt, 2, 1, scale, light); C.fx.sparks.update(dt, 0, 0, scale);
    C.drawHud(dt);
  }

  function clearAll() {
    for (const e of enemies) { scene.remove(e.model); if (e.expl) e.expl.dispose(); }
    enemies.length = 0;
    // proyectiles: de vuelta a su reserva (fuera de la escena); balas, también
    for (const s of C.shots) C.dropProj(s);
    C.shots.length = 0; C.clearBullets();
    for (const s of C.eshots) C.dropProj(s);
    C.eshots.length = 0;
    for (let i = C.kits.length - 1; i >= 0; i--) C.removeKit(i);   // y su material de brillo, liberado
    if (C.ring.mesh) C.ring.mesh.visible = false; C.ring.for = null; pl.kit = false;
    for (const w of C.powers) scene.remove(w.mesh);
    C.powers.length = 0;
    for (const m of C.emissiles) C.dropProj(m);
    C.emissiles.length = 0; C.flares.length = 0;
    pl.streakHitT = -99; C.dmgA = 0; pl.dmgT = 0;
    C.perkBox.classList.add("sg-hide");
    for (const p of Object.values(C.fx)) p.clear();
  }

  return {
    start(planeId, diff = "normal", opts = {}) {
      C.W = WEAPONS[planeId] || WEAPONS["sg-attack"];
      { const P = api.AIRCRAFT.find(a => a.id === planeId); C.playerCruise = P ? P.vmax * 0.72 : 120; }
      clearAll();
      Object.assign(game, { on: true, wave: 0, lv: 1, phase: "rest", restT: 6, score: 0, kills: 0, banner: null, bannerT: 0, feed: [], queue: [], sectors: [], lastStand: false, recordShown: false, training: false, perfectUpTo: 0, perfectBroken: false, waveMinHp: 100, hpLog: [[0, 100]], waveTimes: [], logT: 0,
        D: C.DIFF[diff] || C.DIFF.normal, diff, time: 0, shots: 0, hits: 0, killsBy: {}, bestStreak: 0, kitsDelivered: 0, over: false, overT: 0, reported: false, saves: 0, aaKills: 0,
        mode: opts.mode || "survival", maxWave: opts.mode === "short" ? 10 : 0, left: BLITZ_S, won: false, next: null, theme: null, lastTheme: null,
        perks: {}, perkList: [], offer: null, dodged: 0, flaresUsed: 0, wxMode: ["clear", "storm", "night"].includes(opts.weather) ? opts.weather : "auto", cold: !!opts.cold, wxPlan: null, weather: null });
      C.wrnd = opts.seed ? seeded(opts.seed) : Math.random;
      C.prnd = opts.seed ? seeded(opts.seed ^ 0x5bd1e995) : Math.random;   // ventajas: su propio azar (no cambia las oleadas de la diaria)
      C.replayStop(true); REC.frames = []; REC.ev = []; REC.acc = 0; REC.on = true;
      game.wing = !!opts.wing; game.wingKills = 0;
      if (opts.wing) C.makeWing(planeId); else C.removeWing();
      game.next = C.planWave(1); C.setWx(game.next.weather);
      { const o = towers()[0]; if (o) Object.assign(o, { hp: 100, n: 1, attackedT: 0, warnT: 0 }); }   // n: los textos dicen «torre {n}»
      C.buildTurrets();
      pl.streak = 0; pl.comboT = 0; C.resetPlayer();
      banner(t("getReady"), 3);
    },
    stop() { C.replayStop(true); REC.on = false; REC.frames = []; REC.ev = []; game.on = false; C.slowUntil = 0; C.removeTurrets(); C.removeWing(); S.timeScale = 1; api.rig.shake = 0; clearAll(); C.clearHud(); keys.clear(); },
    resetPlayer: C.resetPlayer,
    frame,
    respawnDelay: () => (game.D || C.DIFF.normal).respawn,
    stats,
    setMouseAim(v) { C.mouseAim = v; },
    setHudScale(k) { C.hudScale = k || 1; },   // la elegida en ajustes; drawHud la reduce sola si la ventana es pequeña (hudK)
    /** «Reducir efectos»: sin sacudidas ni cámara lenta en los derribos; viñeta de daño suave y fija; sin parpadeos fuertes */
    setCalm(on) { C.calm = !!on; if (C.calm && api.rig) api.rig.shake = 0; },
    setGfx(g) { C.gfxLevel = g || "bal"; },
    setMouseHint(on) { C.mouseHint = !!on; },
    setAssist(level) { [C.ASSIST_CONE, C.ASSIST_K] = { low: [0.07, 0.55], mid: [0.12, 0.8], high: [0.2, 1] }[level] || [0.12, 0.8]; },
    setBest(score, wave) { game.best = score || 0; game.bestWave = wave || 0; game.recordShown = false; },
    /** Entrenamiento: sin oleadas; spawn de blancos y kits a mano */
    training(on) { game.training = !!on; },
    spawnDummy(at) { return C.spawn("dummy", at, { home: at }); },
    dropPower(k, at) { C.dropPower(k, at); },
    dropKit(at) { C.addKit(at); },
    damageTowerTo(o, hp) { if (hp <= 0 && o.hp > 0) C.damageTower(o, 1e9); else C.setTowerHp(o, hp, true); },
    /** Enemigo al que mira la cámara al objetivo: el fijado, o el más cercano al centro */
    focusTarget() {
      if (pl.lockTarget && pl.lockTarget.alive) return pl.lockTarget;
      C.cycleLock(); return pl.lockTarget && pl.lockTarget.alive ? pl.lockTarget : null;
    },
    /** Puerta «Flow» cruzada: +1 a la racha (y su tiempo, entero) y puntos según la oleada */
    flowGate() {
      if (game.over || !game.on) return 0;
      pl.streak = Math.min(pl.streak + 1, COMBO_MAX); pl.comboT = comboWin(pl.streak); game.bestStreak = Math.max(game.bestStreak, pl.streak);
      const p = 40 * (game.wave + 1) * Math.max(1, pl.streak); game.score += p; game.gates = (game.gates || 0) + 1;
      game.feed.push({ txt: t("flowGate", { p: p.toLocaleString(api.LOCALE) }), t: 1.8, col: "#7ff0ff" }); snd("powerup"); rum(0.25, 0.2, 140);
      return p;
    },
    /** Arena Neón: antiaéreos oscuros con neón, reflectores de colores y perfil luminoso en los enemigos (null = normal) */
    setNeon(pal) {
      C.tMat.color.setHex(pal ? 0x2a2633 : 0x5a6068); C.tDark.color.setHex(pal ? 0x141218 : 0x2a2e33);
      C.tMat.emissive.set(pal ? pal.accB : 0x000000); C.tMat.emissiveIntensity = pal ? 0.35 : 1;
      C.tLampOn.color.set(pal ? pal.accA : 0x6dff8a);
      C.lights.setTint(pal ? pal.accA : null, pal ? pal.accB : null);
      ENEMY_RIM.k.value = pal ? 0.9 : 0; if (pal) (ENEMY_RIM.col.value || (ENEMY_RIM.col.value = new THREE.Color())).set(pal.accB);
    },
    get state() { return { game, pl, enemies, kits: C.kits, turrets: C.turrets, wing: C.wing, kill: C.killEnemy, callWave: C.callWave, emissiles: C.emissiles, choosePerk: C.choosePerk, offerPerks: C.offerPerks, fireAtPlayer: C.fireAtPlayer, dropFlares: C.dropFlares, REC, hurtTower: C.damageTower, hurtPlayer: C.damagePlayer }; },   // para pruebas desde la consola
    /** Muestras de todo lo que aparece durante la partida (enemigos, kits, potenciadores, proyectiles, torretas,
     *  reflector), para que el motor compile sus shaders en la pantalla de carga y no a mitad de combate.
     *  No se liberan: así sus programas siguen en la tarjeta toda la sesión */
    warmObjects() {
      if (warmCache) return warmCache;
      const g = new THREE.Group(); g.name = "sg-warm";
      for (const k of Object.keys(C.KIND)) if (k !== "dummy") g.add(models(k));
      g.add(C.kitMesh()); for (const k of Object.keys(POWER)) g.add(C.powerMesh(k));
      g.add(new THREE.Mesh(C.rGeo, C.rMat), new THREE.Mesh(C.mGeo, C.rMat), new THREE.Mesh(C.bombGeo, C.bombMat), new THREE.Mesh(C.emGeo, C.emMat), new THREE.Mesh(C.eliteGeo, C.eliteMat));
      g.add(C.turretMesh().g);
      const tl = createSearchlights(api); tl.build(null, [{ x: 0, y: 0, z: 0 }], TS); for (const L of tl.list) { scene.remove(L.base); g.add(L.base); }
      if (!C.ring.mesh) { C.ring.mesh = new THREE.Mesh(new THREE.TorusGeometry(26, 1.6, 10, 48), new THREE.MeshBasicMaterial({ color: 0x5dff7a, transparent: true, opacity: 0.85 })); C.ring.mesh.visible = false; scene.add(C.ring.mesh); }
      g.position.set(0, -5000, 0);   // lejos de todo (el motor la quita al acabar de compilar)
      return (warmCache = g);
    },
    /** Repetición de los últimos 30 s (al acabar la partida): false si no hay bastante grabado */
    replay(onEnd) { return C.replayStart(onEnd); },
    stopReplay() { C.replayStop(); },
    get replaying() { return C.RP.on; },
    get canReplay() { return REC.frames.length >= 40; },
    replayCamera: dt => C.replayCam(dt),
    /** Depuración (panel.html?perf): ms que tarda el HUD en dibujarse por fotograma (media del último segundo) */
    hudCost: () => C.hudCost(),
    /** Teclas que usa el juego en este momento además de las de los controles (las ventajas, 1-2-3) */
    ownsKey: code => C.RP.on || (!!game.offer && C.PERK_KEYS.includes(code)),
    get weather() { return game.weather; },
  };
}
