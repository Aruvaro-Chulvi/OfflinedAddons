/* ═══════════════════════════════════════════════════════════════════════════
   🛡️ Arcade Flow Sky Defender — módulo del juego
   Wiki Flight lo carga con ?plugin= y llama a init(api). Aquí se junta todo:
   menús (menu.js), torres (tower.js), naves (planes.js), mandos arcade (arcade.js), combate y oleadas
   (combat.js), partidas/ranking/logros (stats.js), entrenamiento (training.js) y textos (texts.js).
   ═══════════════════════════════════════════════════════════════════════════ */
import { createTower, BASE_HALF, TOWER_SCALE, TOWER_H, VIEW_K } from "./tower.js";
import { sgPlanes, SG_ATTACK, applyLivery, crewLivery } from "./planes.js";
import { logoSvg } from "./logo.js";
import { createCombat } from "./combat.js";
import { createArcade } from "./arcade.js";
import { createStats, PERF_DEBUG } from "./stats.js";
import { createMenu } from "./menu.js";
import { createFamily } from "./family.js";
import { createFull } from "./fullscreen.js";
import { createTraining } from "./training.js";
import { NAME, TX } from "./texts.js";
import { createAudio } from "./audio.js";
import { bindings as KB, ACTIONS, firstPad } from "./controls.js";
import { createPerf } from "./perf.js";
import { createArena, ARENA_LL } from "./arena.js";

const VERSION = "3.0.0";   // con stats.RULES = 8 (menos enemigos y más duros; ciudad de dibujo)
const PLANE = SG_ATTACK;              // todos juegan igual: una nave, una ciudad y una dificultad (récords comparables)
const CITY_SEED = 7;
const MAX_H = 460;   // rascacielos: hasta tres cuartos de la torre (600 m)
const PLAZA = BASE_HALF * TOWER_SCALE; // media anchura de la explanada a escala (141 m)
const ZONE_WARN = 4500, ZONE_MAX = 6000;
const LS = "sg_last";
// Gráficos: resolución interna como mucho esta parte de la de la pantalla (0 = sin límite). En una gráfica integrada
// a 1080p, 0,67 ≈ 40 % menos de tiempo de dibujo que la resolución completa
const GFX_CAP = { perf: 0.67, bal: 0.85, quality: 0 };
// Terreno: calidad del motor, distancia de dibujo (la zona de juego mide 6 km de radio) y detalle. Medido en un APU
// en Madrid: con 28 km y calidad media se montaban 400+ teselas, ~6 M de triángulos y 900 MB, y caía a 1 fps.
const GFX_TERRAIN = { perf: { q: "low", far: 12000, lod: 0.85, cache: 130 }, bal: { q: "mid", far: 16000, lod: 0.9, cache: 170 }, quality: { q: null, far: 24000, lod: 1, cache: 0 } };

export default function init(api) {
  const { THREE, S, HOOK, LANG } = api;
  const t = (k, p) => { let s = (TX[LANG] || TX.en)[k] ?? TX.en[k] ?? k; if (p) s = s.replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? String(p[x]) : "")); return s; };
  const st = (() => { try { return JSON.parse(localStorage.getItem(LS) || "{}"); } catch { return {}; } })();
  const save = () => { try { localStorage.setItem(LS, JSON.stringify({ livery: st.livery, res: st.res })); } catch { } };
  if (LANG === "ar") document.documentElement.dir = "rtl";
  document.documentElement.lang = LANG;   // para partir bien las palabras largas (guiones)
  const title = NAME[LANG] || NAME.en;
  document.title = title;
  // Las naves de los Guardianes, en la lista del motor (una vez)
  for (const P of sgPlanes()) if (!api.AIRCRAFT.some(a => a.id === P.id)) api.AIRCRAFT.push(P);
  applyLivery(api.AIRCRAFT, st.livery);   // librea elegida (se desbloquean por rango; menu.js comprueba el rango)

  // ── Capas propias en vuelo: aviso de derribo y de zona; lo que sobra del HUD de Wiki Flight, oculto ──
  const css = document.createElement("style");
  css.textContent = `
  #help { display: none !important; }   /* las teclas de Wiki Flight no valen aquí: están en Controles */
  #sg-down, #sg-load, #sg-zone { --hf: "Segoe UI Black", "Arial Black", "Helvetica Neue", system-ui, sans-serif; --it: italic; } html:is(:lang(ar), :lang(hi), :lang(zh)) :is(#sg-down, #sg-load, #sg-zone) { --it: normal; }
  #sg-down { position: fixed; inset: 0; z-index: 49; display: grid; place-items: center; pointer-events: none; font: 15px system-ui, sans-serif; color: #fff; }
  #sg-down .box { background: rgba(22,17,32,.9); border-radius: 14px; padding: 20px 30px; text-align: center; min-width: 260px; }
  #sg-down h2, #sg-load h2 { margin: 0 0 8px; font: 900 30px/1.1 var(--hf); font-style: var(--it); }
  #sg-zone { position: fixed; left: 50%; top: 22%; transform: translateX(-50%); z-index: 48; pointer-events: none; font: 600 20px system-ui, sans-serif;
             color: #ffd2c8; background: rgba(120,22,16,.72); border: 1px solid rgba(255,120,100,.55); border-radius: 10px; padding: 10px 18px; }
  #sg-zone.blink { animation: sgblink 0.8s steps(2) infinite; }
  .sg-hide { display: none !important; }
  body.fs-plugin #loading { display: none !important; }
  #sg-load { position: fixed; inset: 0; z-index: 47; display: grid; place-items: center; background: radial-gradient(ellipse at 50% 40%, rgba(58,30,78,.94), rgba(14,9,24,.98)); font: 15px/1.5 system-ui, sans-serif; color: #fff; }
  #sg-load .box { width: min(560px, calc(100vw - 40px)); text-align: center; }
  #sg-load .where { color: #cfc8dc; margin-bottom: 26px; }
  #sg-load .tip { min-height: 4.5em; padding: 14px 18px; background: rgba(22,17,32,.84); border-radius: 12px; border-inline-start: 6px solid #ffd23a; text-align: start; }
  #sg-load .tip b { display: block; color: #ffd23a; font: 900 14px/1.3 var(--hf); font-style: var(--it); margin-bottom: 4px; }
  #sg-load .bar { height: 7px; background: rgba(255,255,255,.14); margin: 22px 0 6px; overflow: hidden; } #sg-load .bar i { display: block; height: 100%; width: 0; background: #ffd23a; transition: width .3s; }
  #sg-load .step { display: block; color: #cfc8dc; font-size: .9rem; background: none; border: 0; padding: 0; margin: 0; }
  #sg-load button { margin-top: 14px; font: 900 17px/1.15 var(--hf); font-style: var(--it); color: #1c1d1f; background: #d7d8d6; border: 0; padding: 12px 28px; cursor: pointer; clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); } #sg-load button:hover { background: #fff; }
  body.fs-plugin #panel6, body.fs-plugin #minimap, body.fs-plugin #mm-zoom, body.fs-plugin #h-left, body.fs-plugin #hudc, body.fs-plugin #h-info { display: none !important; }
  body.fs-plugin #flash { bottom: 14px; }
  body.sg-replay #hud, body.sg-replay #hudc, body.sg-replay #cams, body.sg-replay #sg-zone, body.sg-replay #sg-down { display: none !important; }   /* repetición: solo la imagen */
  /* pantalla partida: sin la brújula ni las cámaras del motor (cada uno las lleva en su móvil); la barra, solo al mover el ratón */
  body.sg-multi #hudc, body.sg-multi #cams { display: none !important; } body.sg-multi #h-tr { opacity: 0; transition: opacity .3s; } body.sg-multi.sg-mouse #h-tr { opacity: 1; }
  @keyframes sgblink { 50% { opacity: .35; } }`;
  document.head.appendChild(css);
  const down = document.createElement("div"); down.id = "sg-down"; down.className = "sg-hide";
  down.innerHTML = `<div class="box"><h2>${t("down")}</h2><div id="sg-down-why">${t("back2")}</div></div>`;
  document.body.appendChild(down);
  // Pantalla de carga con consejos (lee el avance de la de Wiki Flight)
  const load = document.createElement("div"); load.id = "sg-load"; load.className = "sg-hide";
  load.innerHTML = `<div class="box">${logoSvg(70)}<h2>${title}</h2><div class="where" id="sg-load-where"></div><div class="tip"><b>${t("tipLbl")}</b><span id="sg-load-tip"></span></div>
    <div class="bar"><i id="sg-load-bar"></i></div><div class="step" id="sg-load-step"></div><button id="sg-load-go" class="sg-hide">${t("goNow")}</button></div>`;
  document.body.appendChild(load);
  const NTIPS = 26;
  let tipI = Math.floor(Math.random() * NTIPS), tipT = 0;
  document.getElementById("sg-load-go").onclick = () => { const b = document.getElementById("loading-go"); if (b) b.click(); };
  setInterval(() => {
    const on = !!(S.running && S.waitT);
    load.classList.toggle("sg-hide", !on); if (!on) return;
    const pct = document.getElementById("loading-pct"), step = document.getElementById("loading-step"), go = document.getElementById("loading-go");
    document.getElementById("sg-load-bar").style.width = (pct && pct.textContent) || "0%";
    document.getElementById("sg-load-step").textContent = `${step ? step.textContent : ""} · ${(pct && pct.textContent) || ""}`;
    document.getElementById("sg-load-go").classList.toggle("sg-hide", !go || go.classList.contains("hidden"));
    document.getElementById("sg-load-where").textContent = t("arenaName");
    if ((tipT += 0.25) >= 6 || !document.getElementById("sg-load-tip").textContent) { tipT = 0; tipI = (tipI + 1) % NTIPS; document.getElementById("sg-load-tip").textContent = t("tip" + (tipI + 1)); }
  }, 250);
  const zone = document.createElement("div"); zone.id = "sg-zone"; zone.className = "sg-hide";
  document.body.appendChild(zone);
  const $ = id => document.getElementById(id);

  // ── La torre: una lista de uno, que es lo que espera el combate (towers()); siempre en el centro de la arena ──
  let towers = null;
  function baseY(x, z) {   // la losa se apoya en lo más bajo de su planta
    let m = Infinity;
    const h = PLAZA;
    for (const [dx, dz] of [[0, 0], [h, h], [-h, h], [h, -h], [-h, -h], [h, 0], [-h, 0], [0, h], [0, -h]]) m = Math.min(m, api.groundAt(x + dx, z + dz));
    return m;
  }
  function buildTowers() {
    clearTowers();
    const tw = createTower(THREE, { seed: 1000, scale: TOWER_SCALE });
    tw.root.rotation.y = 0;
    api.scene.add(tw.root);
    tw.root.position.set(0, baseY(0, 0), 0);
    towers = [{ tw, vx: 0, vz: 0, x: 0, z: 0, H: TOWER_H * TOWER_SCALE, R: PLAZA }];
    window.__sgTowers = towers;   // pruebas desde la consola
  }
  function clearTowers() { if (towers) for (const o of towers) o.tw.dispose(); towers = null; }

  // ── Piezas ──
  const sound = createAudio();
  window.__sgSound = sound;   // pruebas desde la consola
  // El navegador solo deja sonar tras un gesto: el primer clic o tecla enciende el audio y la música
  const unlock = () => { if (sound.init()) sound.music(true); };
  addEventListener("pointerdown", unlock, true); addEventListener("keydown", unlock, true);
  const stats = createStats();
  let mode = "game";   // "game", "training" o "family"
  const combat = createCombat(api, { t, towers: () => towers || [], sound, onWeather: w => { if (api.setWeather) api.setWeather(w); }, onGameOver: r => {
    savePerf();
    const res = r.crew ? { team: r.crew.length > 1 ? stats.addTeam(r) : null } : stats.addRun(r, { plane: S.P.id });
    if (r.crew) family.results(r, res.team);
    quietPause(true);
    menu.showResults(r, res);
  } });
  window.__sgCombat = combat;
  // Registro de rendimiento de cada partida (se guarda al acabar o al abandonar; ver perf.js)
  const perf = createPerf(api, () => { const s = combat.state; let en = 0; for (const e of s.enemies) if (e.alive) en++; return { kills: s.game.kills, wave: s.game.wave, phase: s.game.phase, enemies: en, hud: combat.hudCost() }; },
    { full: PERF_DEBUG, fpsOn: () => !!settingsCache.fps });   // el registro completo, solo depurando; si no, solo el contador de fps
  window.__sgPerf = perf;
  const savePerf = () => { if (!perf.on) return; perf.stop(); if (PERF_DEBUG) stats.savePerf(perf.report({ gfx: settingsCache.gfx })); };
  // Contador de fps (Ajustes): esquina de arriba a la izquierda
  const fpsEl = document.createElement("div"); fpsEl.id = "sg-fps";
  Object.assign(fpsEl.style, { position: "fixed", left: "10px", top: "8px", zIndex: 45, font: "600 12px system-ui, sans-serif", color: "#cfd6dd", background: "rgba(10,13,18,.6)", padding: "3px 8px", borderRadius: "7px", pointerEvents: "none", display: "none" });
  document.body.appendChild(fpsEl);
  setInterval(() => { const on = !!settingsCache.fps && perf.on; fpsEl.style.display = on ? "" : "none"; const l = perf.lastSec; if (on && l) fpsEl.textContent = `${l.fps} fps · ${t("fpsWorst")} ${l.worst} ms${PERF_DEBUG && combat.hudCost() != null ? ` · HUD ${combat.hudCost()} ms` : ""}`; }, 1000);   // HUD: solo depurando
  const arcade = createArcade(api, combat);
  HOOK.input = arcade.input;
  const training = createTraining(api, { t, combat, towers: () => towers || [], camOnTarget: () => arcade.camOnTarget,
    onDone: () => { const n = stats.trained(); quietPause(true); menu.showTrainingDone(n); },
    onSkip: () => quit() });
  // La resolución, según lo que aguante el equipo: el motor no la baja hasta los 27 fps, y un juego de reflejos necesita más.
  // Tres segundos seguidos por debajo de MIN_FPS, un escalón menos; si bajar no ayuda (el freno es otro), se deshace y se deja.
  // Se recuerda; cada vez que se abre el juego se prueba un escalón más. En «Calidad» manda el motor
  const res = (() => {
    const MIN_FPS = 45, STEP = 0.1, FLOOR = { perf: 0.5, bal: 0.6 };
    let gfx = "", k = 0, n = 0, t0 = 0, low = 0, wait = 0, before = 0, done = false;
    const top = () => Math.min(GFX_CAP[gfx] || 0, devicePixelRatio || 1), put = v => { k = v; st.res = { gfx, k: +v.toFixed(2) }; save(); api.setResolutionCap(v); };
    return {
      begin(g) { gfx = g; low = 0; before = 0; done = !FLOOR[g]; const o = st.res; if (!GFX_CAP[g]) return k = 0; return k = o && o.gfx === g && o.k > 0 ? Math.min(top(), Math.max(FLOOR[g], o.k + STEP)) : GFX_CAP[g]; },
      rest() { t0 = 0; low = 0; wait = performance.now() + 3000; },   // en pausa, al despegar…: no cuenta
      tick() {
        if (done || !api.setResolutionCap || document.hidden) return;
        const now = performance.now(); if (now < wait) return; if (!t0) { t0 = now; n = 0; return; }
        n++; if (now - t0 < 1000) return;
        const fps = n * 1000 / (now - t0), min = S.fpsCap ? Math.min(MIN_FPS, S.fpsCap * 0.87) : MIN_FPS; t0 = now; n = 0;
        if (fps >= min || fps < 5) { low = 0; if (fps >= min) before = 0; return; }
        if (++low < 3) return; low = 0;
        if (before && fps < before.fps * 1.04) { done = true; put(before.k); return; }
        const v = Math.max(FLOOR[gfx], Math.min(k, top()) - STEP); if (v >= Math.min(k, top()) - 0.01) { done = true; return; }
        before = { fps, k }; put(v); wait = now + 3000; t0 = 0;
      },
      get k() { return k; },
    };
  })();
  let pausedByUs = false, settingsCache = {}, lastGfx = null;
  // Pausa sin la ventana de pausa (resultados, fin del entrenamiento, «Otra vez»). El motor llama a HOOK.pause
  // en el acto, así que la marca se pone antes y se quita después: nunca se queda colgada.
  function quietPause(on) { pausedByUs = true; api.pause(on); pausedByUs = false; }
  const TURBO_S = 3;
  // Cielo de la arena (motor v2+): la hora la marca el minuto de partida (sky.js)
  HOOK.sky = SKY => (arena && arena.root.parent && S.arena ? arena.skyTint(SKY, S.atm) : null);
  const full = createFull();   // pantalla completa al entrar y «Salir» en el menú
  // «Jugar en familia»: la sala y los móviles (family.js); necesita el servidor de sala y el motor v4 de Offlined
  const family = createFamily({ lang: LANG, onAgain: () => { if (menu.overlayKind === "results") { menu.closeOverlay(); restart(); } },
    onTaken: () => { if (S.running && mode === "family") quit(); } });   // la partida sigue en otra pantalla: aquí se deja
  const menu = createMenu(api, { full, family, canFamily: (api.version || 1) >= 4, onFamily: () => launch("family"),
    t, stats, state: st, plane: PLANE, title, version: VERSION, sound,
    applySettings: s => { if (s.gfx !== lastGfx) {   // solo si cambian los gráficos: reajustar la calidad automática a media partida la reinicia
        lastGfx = s.gfx; if (api.setResolutionCap) api.setResolutionCap(res.begin(s.gfx)); if (api.gameBudget) api.gameBudget(GFX_TERRAIN[s.gfx] || GFX_TERRAIN.bal); } S.invert = !!s.invert; arcade.setSens(s.sens); combat.setHudScale({ s: 0.85, m: 1, l: 1.2 }[s.hud] || 1);
      if (combat.setGfx) combat.setGfx(s.gfx);   // con «Rendimiento», el HUD lleva menos adornos
      settingsCache = s; },
    setLivery: id => { st.livery = id; save(); applyLivery(api.AIRCRAFT, id); },
    previewLivery: id => applyLivery(api.AIRCRAFT, id || st.livery),
    onPlay: () => launch("game"), onTraining: () => launch("training"),
    // repetición de los últimos 30 s: al acabar vuelve a los resultados
    onReplay: () => { if (!combat.replay(() => { menu.reopenResults(); })) menu.reopenResults(); },
    city: () => { if (S.running) return null; prepareCity(); return arena; },   // la enseña «Mi nave»
    canReplay: () => mode !== "family" && combat.canReplay && (api.version || 1) >= 2,   // la cámara de la repetición necesita HOOK.camera (motor v2)
    onResume: () => api.pause(false), onQuit: () => quit(), onAgain: () => restart(),
  });
  // Start del mando (arcade.js): no quita la pausa con los resultados o el fin del entrenamiento delante
  arcade.startBlocked = () => menu.overlayKind === "results" || menu.overlayKind === "trainDone";
  stats.ready.then(() => { menu.show("home"); prepareSoon(); });

  // ── La ciudad: siempre la misma (CITY_SEED), para que los récords se comparen.
  // Se construye mientras se está en el menú: al pulsar «Jugar» ya está hecha. Ningún edificio pasa de MAX_H ──
  let arena = null, prepT = 0;
  function prepareCity() {
    const shadows = settingsCache.gfx !== "perf", key = String(shadows);   // en «Rendimiento», sin sombras de los edificios
    if (arena && arena.key === key) return;
    if (arena) arena.dispose();
    arena = createArena(THREE, { seed: CITY_SEED, shadows, maxH: MAX_H }); arena.key = key;
  }
  function prepareSoon() { clearTimeout(prepT); prepT = setTimeout(() => { if (!S.running) prepareCity(); }, 1200); }
  function launch(m) {
    clearTimeout(prepT);
    mode = m;
    prepareCity(); arena.resetLife();
    if (m === "family") { family.takeOff(); dressAs(0); }   // la nave que construye el motor es la del primero
    if (arena.root.parent !== api.scene) api.scene.add(arena.root);   // puede venir de «Mi nave», que enseña la misma ciudad
    arena.showGates(m !== "training");
    combat.setCity(arena);
    if (api.toon) api.toon(true);   // contornos de tinta (motor v5); con uno anterior, el mismo dibujo sin contornos
    api.start({ arena: { groundAt: arena.groundAt, buildingAt: arena.buildingAt }, lat: ARENA_LL.lat, lon: ARENA_LL.lon, name: t("arenaName"), plane: PLANE, assist: true, weather: "clear" });
  }
  // En familia, cada nave con el color de su jugador. dressAs(i): el modelo que construya el motor; planeOf(i): el de los demás
  const planeP = () => api.AIRCRAFT.find(a => a.id === PLANE);
  function dressAs(i) { const P = planeP(), c = i == null ? null : family.crew[i].color; if (c) { P.liv = crewLivery(c); P.color = P.liv.wing; P.trim = P.liv.trim; } else { P.liv = null; applyLivery(api.AIRCRAFT, st.livery); } }
  const planeOf = i => { const L = crewLivery(family.crew[i].color); return { ...planeP(), liv: L, color: L.wing, trim: L.trim }; };
  function recapture() {   // volver a capturar el ratón al seguir (si no se juega con mando)
    const c = api.renderer.domElement;
    if (mode !== "family" && !firstPad()) c.requestPointerLock && Promise.resolve(c.requestPointerLock()).catch(() => { });
  }

  // ── Enganches con el motor ──
  let groundMsgT = 0;
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  function begin() {
    // Calidad automática de Wiki Flight: en combate solo baja (cada cambio da un tirón)
    S.aqNoUp = true;
    api.clock.setTime(12, 0); api.clock.speed = 1;   // el cielo y la luz los pone la arena, no el reloj del motor
    if (api.audio) api.audio.kind = "jet";   // suena a reactor, no a hélice
    buildTowers();
    api.setCam(settingsCache.cam || "chase");
    const fam = mode === "family";
    if (fam) { if (!combat.crew.src) combat.crew.board(family.crew, planeOf, respawnPose); } else combat.crew.leave();
    takeoff();
    document.body.classList.toggle("sg-multi", combat.crew.N > 1);
    // El entrenamiento, con lo más suave y siempre despejado
    combat.start(S.P.id, mode === "training" ? "easy" : "normal", { clear: mode === "training" });
    const b = fam ? (combat.crew.N > 1 ? stats.bestTeam() : null) : stats.best();
    combat.setBest(mode === "training" || !b ? 0 : b.time);
    arcade.start();
    if (mode !== "training") perf.start(); else perf.stop();
    if (mode === "training") training.start();
    else if (!fam) api.flash(firstPad() ? t("keysPad") : t("keys"), 8000);
  }
  // Siempre se sale igual: por la avenida principal, entre los edificios y de cara a la torre. En familia, en formación:
  // dos delante y los otros dos detrás, un poco más abiertos y más altos
  const FORM = { 1: [[0, 0]], 2: [[-16, 0], [16, 0]], 3: [[0, 0], [-34, 45], [34, 45]], 4: [[-15, 0], [15, 0], [-42, 50], [42, 50]] };
  function takeoff() {
    const o = towers[0], hdg = Math.PI, form = FORM[combat.crew.N] || FORM[4];
    combat.crew.each(i => {
      const [dx, back] = form[i] || [0, 0], p = new THREE.Vector3(o.x + dx, 0, o.z - 2000 - back);
      p.y = api.groundAt(p.x, p.z) + (mode === "training" ? 480 : 75) + back * 0.16;
      S.flight.reset(p, hdg, S.P.vmax * 0.6); S.crashT = 0; S.model.visible = true; api.rig.off.set(0, S.P.camDist * 0.28, -S.P.camDist);
    });
  }
  // Shaders de todo lo del juego (enemigos, efectos, la torre…) compilados en la pantalla de carga (motor v2)
  let warmTower = null;
  HOOK.warmup = () => {
    const g = combat.warmObjects();
    warmTower ||= createTower(THREE, { seed: 1000, scale: TOWER_SCALE });
    g.add(warmTower.root);
    return g;
  };
  // De noche, sin nombres ni líneas de constelaciones: en un combate no se miran y en gráficas modestas cuestan mucho
  if (api.skyLabels) api.skyLabels(false);
  // Modo juego del motor: sin nubes, niebla, halos ni Vía Láctea (adornan pero en combate no se miran)
  if (api.lite) api.lite(true);
  HOOK.ready = begin;
  HOOK.camera = dt => combat.replayCamera(dt) || combat.crew.cameras(S.paused ? 0 : dt) || chaseCam(dt);   // la repetición y la pantalla partida llevan la suya
  // Con un piloto: la cámara del motor, sin que se meta en los edificios al doblar una esquina
  function chaseCam(dt) {
    if (!S.running || !S.flight || !S.model || S.crashT > 0 || S.photo) return false;
    const feel = combat.state.C.feel; feel.before(api.camera);
    api.rig.update(dt, S.flight, S.P, S.model, api.groundAt); feel.after(api.camera, dt, arcade.turn, api.rig.mode === "chase"); combat.clearCam(api.camera, S.flight.pos);
    return true;
  }
  // Pantalla partida (motor v4): una vista por piloto. Antes de cada una, lo que depende de su cámara y de su tamaño
  HOOK.views = () => (S.running && !S.waitT ? combat.crew.views() : null);
  HOOK.viewStart = (i, v, px) => { VIEW_K.value = px / api.pointScale(); };
  HOOK.mute = m => sound.setMuted(m);   // botón 🔊 de arriba a la derecha y tecla M de Wiki Flight
  // Partida en curso: Offlined pregunta antes de cambiar de sección (si no, se cerraría y se perdería)
  let busyNow = false;
  setInterval(() => {
    const g = combat.state.game, busy = mode !== "training" && !!g.on && !g.over;
    if (busy === busyNow) return; busyNow = busy;
    try { if (parent !== window) parent.postMessage({ type: "oflAddonBusy", busy, title: t("quitConfirm"), msg: t("quitConfirmSub"), stay: t("quitNo"), leave: t("quitYes") }, location.origin); } catch { }
  }, 500);
  sound.setMuted(!api.audio.on);
  HOOK.ownsKey = code => combat.ownsKey(code) || (code !== "Escape" && code !== "KeyC" && !!combat.state.game.on && ACTIONS.some(a => KB.kb[a].includes(code)));
  const autoPause = why => {
    if (!S.running || S.paused || S.waitT || !combat.state.game.on || combat.state.game.over) return;
    api.pause(true); if (why) api.flash(why, 4000);
  };
  let mouseT = 0; addEventListener("mousemove", () => { document.body.classList.add("sg-mouse"); clearTimeout(mouseT); mouseT = setTimeout(() => document.body.classList.remove("sg-mouse"), 2500); });
  full.onLost = () => { const g = combat.state.game, on = mode !== "training" && !!g.on && !g.over; if (on) autoPause(); return on; };
  if (!family.tele) addEventListener("blur", () => autoPause());   // en la tele no: sin teclado, la pausa no se quita desde los móviles
  document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); });
  addEventListener("gamepaddisconnected", () => { if (mode !== "family") autoPause(t("padLost")); });
  // Ratón soltado en plena partida (Esc del navegador, otra ventana, Alt+Tab…): pausa con su ventana, como Esc.
  // No en menús, ni en pausa, ni en la repetición, ni con los resultados o el fin del entrenamiento delante
  let lockLostAt = -1e9;
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement || combat.replaying || menu.overlayKind) return;
    if (!S.running || S.paused || S.waitT || !combat.state.game.on || combat.state.game.over) return;
    lockLostAt = performance.now();
    api.pause(true);
  });
  // Si el navegador suelta el ratón con Esc y además entrega la tecla, el motor quitaría en el acto la pausa que se
  // acaba de poner: esa Esc se descarta (en captura, antes que el motor)
  addEventListener("keydown", e => {
    if (e.code === "Escape" && performance.now() - lockLostAt < 400) { lockLostAt = -1e9; e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  HOOK.frame = (dt, frozen) => {
    perf.tick(frozen || S.paused || combat.replaying);
    if (frozen || S.paused || S.waitT || !S.running || combat.replaying) res.rest(); else res.tick();
    const inA = !!(arena && arena.root.parent && S.arena);
    if (inA) { const vs = combat.crew.views(), G = combat.state.game; arena.update(frozen ? 0 : dt, vs && vs.length ? vs.map(v => v.camera) : api.camera); if (!frozen && towers) arena.cityLife(dt, G.on && !G.training ? G.time / 60 : 0, towers[0].hp); }
    if (!towers || !S.running) { combat.frame(dt, true); return; }
    if (!frozen) combat.crew.fly(dt);   // las naves de los demás (la primera ya la ha movido el motor)
    combat.frame(dt, frozen);
    if (!frozen) { combat.crew.each(i => pilotWorld(dt, i, inA)); training.frame(dt); }
    if (mode === "family" && !S.paused) {
      const G = combat.state.game, o = towers[0], C = combat.crew;
      family.tell(dt, { t: Math.floor(G.time), tw: Math.round(o.hp) }, i => { let m; C.each(j => { if (j === i) m = combat.phoneState(); }); return m; });
    }
    // «Clic para apuntar»: mientras no hay ratón capturado ni mando (firstPad: una lectura por fotograma, compartida)
    combat.setMouseHint(mode !== "family" && !S.paused && !(S.crashT > 0) && !arcade.mouseOn && !firstPad());
    if (frozen && !combat.replaying) dt = 0;   // en la repetición la torre sí se mueve (se ve caer)
    const ctx = { night: api.SKY.night > 0.5, light: 1 - 0.85 * api.SKY.night, camPos: api.camera.position, scale: api.pointScale() };
    for (const o of towers) {
      o.tw.update(dt, ctx);
    }
    if (!S.flight || frozen || S.crashT > 0 || combat.crew.N > 1) zone.classList.add("sg-hide");
    if (groundMsgT > 0 && !frozen) groundMsgT -= dt;
  };
  // Lo de cada nave con el mundo: giro directo, puertas «Flow», turbo, choque con la torre y borde de la zona
  function pilotWorld(dt, i, inA) {
    const pl = combat.state.pl, f = S.flight;
    arcade.post(dt);
    // Al cruzar una puerta, turbo unos segundos y la racha sube
    if (inA && !S.paused && f) arena.updateGates(i ? 0 : dt, S.crashT > 0 ? null : f.pos, () => { combat.flowGate(); pl.turbo = TURBO_S; }, i);
    pl.zone = 0;
    if (!f || S.crashT > 0) return;
    if (pl.turbo > 0 || pl.boosting) {
      pl.turbo = Math.max(0, pl.turbo - dt);
      const v = f.vel.length(), tgt = S.P.vmax * 1.25;
      if (v > 1 && v < tgt) f.vel.multiplyScalar(Math.min(tgt / v, 1 + 1.4 * dt));
    }
    // Choque contra una torre
    for (const o of towers) if (o.tw.hit(f.pos)) { why(t("tower")); api.crash("building"); return; }
    // Zona de combate: aviso y, más allá, la nave vuelve sola hacia el centro
    const zx = towers[0].x, zz = towers[0].z;
    const d = Math.hypot(f.pos.x - zx, f.pos.z - zz);
    if (d > ZONE_WARN) {
      const back = d > ZONE_MAX;
      pl.zone = back ? 2 : 1;
      zone.textContent = back ? t("zoneBack") : t("zoneWarn"); zone.classList.remove("sg-hide"); zone.classList.toggle("blink", !back);
      if (back) {
        const { fwd } = f.axes();
        const want = Math.atan2(zx - f.pos.x, zz - f.pos.z), cur = Math.atan2(fwd.x, fwd.z);   // ángulo φ de (x, z) = atan2(x, z): girar +θ sobre Y lo suma
        let da = want - cur; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        const step = Math.sign(da) * Math.min(Math.abs(da), 0.9 * dt);
        _q.setFromAxisAngle(UP, step); f.q.premultiply(_q).normalize(); f.vel.applyQuaternion(_q);
      }
    } else zone.classList.add("sg-hide");
  }
  // Por qué ha caído el piloto que esté puesto: con uno, en la ventana del centro; en familia, en su vista (combat-hud.js)
  function why(x) { combat.state.pl.why = x; $("sg-down-why").textContent = x; }
  // Roce con un edificio: qué parte de la nave ha entrado (centro, morro o punta de un ala) y por qué cara. De refilón, la
  // nave resbala por la pared, con chispas y daño; de frente (más de unos 35°), derribo
  const HEAD_ON = 0.57, _n = new THREE.Vector3(), _nf = new THREE.Vector3(), _gp = new THREE.Vector3();
  function graze(f) {
    if (!arena || !S.arena) return false;
    const { fwd, right } = f.axes(), P = S.P; let w = null;
    for (const [a, b] of [[0, 0], [P.len * 0.45, 0], [0, -P.span * 0.48], [0, P.span * 0.48]]) {
      _gp.copy(f.pos).addScaledVector(fwd, a).addScaledVector(right, b);
      const q = arena.wallAt(_gp.x, _gp.y, _gp.z); if (q) { w = q; break; }
    }
    if (!w) return true;   // el borde justo: nada que resolver
    // la cara más cercana; si por esa va de frente pero es solo la esquina (sale por otra en menos de 12 m), por la otra
    let into = 1, pen = 99;
    for (const c of w.all) { _n.set(c[0], c[1], c[2]); into = Math.max(0, -fwd.dot(_n)); pen = c[3]; if (pen > 12 || into <= HEAD_ON) break; }
    if (into > HEAD_ON || pen > 12) return false;
    f.pos.addScaledVector(_n, pen + 0.6);
    const sp = f.vel.length();
    _nf.copy(fwd).addScaledVector(_n, into + 0.05).normalize();   // morro paralelo a la pared, apenas hacia fuera
    _q.setFromUnitVectors(fwd, _nf); f.q.premultiply(_q).normalize();
    f.vel.copy(_nf).multiplyScalar(sp * (1 - 0.25 * into));
    combat.graze(6 + 30 * into, _gp);
    return true;
  }
  // Vuelo arcade: ni el suelo ni los edificios derriban, salvo de frente
  HOOK.crashFilter = (cause, f) => {
    if (cause === "building") { if (graze(f)) return true; why(t("back2")); return "crash"; }
    const { fwd } = f.axes();
    if (fwd.y < -0.65) { why(t("back2")); return "crash"; }   // en picado contra el suelo
    const hdg = Math.atan2(fwd.x, -fwd.z), g = api.groundAt(f.pos.x, f.pos.z);
    const sp = Math.max(f.speed, f.P.vstall * 1.5);
    f.reset(_v.set(f.pos.x, g + f.P.gear + 6, f.pos.z), hdg, sp);
    f.vel.y = 9;
    _q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.18); f.q.multiply(_q);   // morro un poco arriba
    if (groundMsgT <= 0 && combat.crew.N < 2) { api.flash(t("ground"), 1800); groundMsgT = 3; }
    return true;
  };
  HOOK.pause = paused => {
    if (pausedByUs) { pausedByUs = false; return; }   // pausa puesta por los resultados: su propia ventana
    sound.setPaused(paused);   // en pausa, la música más baja
    if (paused && document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    menu.showPause(paused);
    // Al seguir (botón, Esc o Start) se vuelve a capturar el ratón; con mando, recapture() no hace nada
    if (!paused) recapture();
  };
  // Rueda dentada y botón de controles de la barra de arriba (motor): abren los del juego, ya en pausa.
  // Antes abrían los ajustes de Wiki Flight, que quedaban por debajo de la pausa y repetían los del juego.
  HOOK.openSettings = () => menu.pauseSettings();
  HOOK.openControls = () => menu.pauseControls();
  HOOK.crash = cause => {
    if (cause === "shot") why(t("shot"));
    if (cause === "building" && !combat.state.pl.why) why(t("back2"));
    combat.crew.crashCam();
    zone.classList.add("sg-hide"); down.classList.toggle("sg-hide", combat.crew.N > 1);
    S.crashT = combat.respawnDelay();   // según la dificultad
  };
  HOOK.respawnAt = () => {
    down.classList.add("sg-hide"); why(t("back2"));
    combat.resetPlayer(); if (combat.crew.src) arcade.respawn(); else setTimeout(() => arcade.respawn(), 0);
    return respawnPose();
  };
  // Reaparecer a 1,6 km de la torre, por encima de ella, mirándola
  function respawnPose(ang) {
    const o = towers && towers[0], tx = o ? o.x : 0, tz = o ? o.z : 0, a = typeof ang === "number" && !Number.isInteger(ang) ? ang : Math.random() * Math.PI * 2;
    const x = tx + Math.cos(a) * 1600, z = tz + Math.sin(a) * 1600;
    const y = Math.max(api.groundAt(x, z), o ? o.tw.root.position.y : 0) + 470;   // por encima de los tejados y por debajo de donde te fijan los misiles
    return { pos: new THREE.Vector3(x, y, z), hdg: Math.atan2(tx - x, -(tz - z)) };
  }
  function quit() {
    savePerf();   // también la partida abandonada: el registro sirve igual
    sound.setPaused(false);   // si se sale desde la pausa, la música vuelve entera en el menú
    down.classList.add("sg-hide"); zone.classList.add("sg-hide");
    training.stop(); combat.stop(); arcade.stop(); combat.crew.leave(); menu.closeOverlay();
    if (mode === "family") { dressAs(null); family.land(); }
    clearTowers();
    S.aqNoUp = false;
    if (arena) { arena.showGates(false); arena.root.removeFromParent(); }   // se queda hecha para la próxima partida
    api.end();
    VIEW_K.value = 1; document.body.classList.remove("sg-multi");
    menu.show(mode === "family" ? "family" : "home"); prepareSoon();
  }
  // Otra partida en la misma ciudad, sin volver a cargar: torre nueva y la nave en su sitio
  function restart() {
    combat.stop(); sound.setPaused(false);
    if (mode === "family") family.takeOff();
    const f = S.flight;
    if (f) { const r = respawnPose(); f.reset(r.pos, r.hdg, S.P.vmax * 0.6); S.crashT = 0; if (S.model) S.model.visible = true; }
    down.classList.add("sg-hide");
    begin();
    if (S.paused) quietPause(false);
    recapture();
  }
}
