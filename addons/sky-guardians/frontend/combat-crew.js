/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: los pilotos («Jugar en familia»)
   El combate se escribió para una nave: S.flight, pl (vida, armas…), game.perks… son «los del piloto». Con varios, cada
   uno tiene su ficha (slot) con esos mismos campos, y use(i) pone en su sitio los del piloto i: lo que se ejecuta después
   —sus armas, el enemigo que lo persigue, su cámara, su HUD— es lo de siempre, sin saber que hay más. Al terminar cada
   parte del fotograma vuelve a estar puesto el 0, que es la nave que mueve el motor.
   Con un solo piloto todo esto no hace nada: C.N = 1 y use() vuelve en el acto.
   ═══════════════════════════════════════════════════════════════════════════ */
import { disposeModel } from "./models.js";

export const MAX_CREW = 4;   // cambiarlo aquí, en race_server.py (MAX_PLAYERS del juego) y en VIEWS

// Reparto de la pantalla según cuántos son (en partes, desde arriba a la izquierda). Con tres, el hueco es el marcador
const VIEWS = { 1: [[0, 0, 1, 1]], 2: [[0, 0, .5, 1], [.5, 0, .5, 1]], 3: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5]],
  4: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]] };

const OF_S = ["flight", "model", "shadow", "crashT", "explosion", "trailAcc", "lastInp", "airT", "crashPos"];
const OF_GAME = ["perks", "perkList", "offer", "offersDue", "feed", "banner", "bannerT", "bannerMax", "bannerKind", "bannerSub"];
const OF_C = ["fire2Prev", "mouseAim", "dmgA", "src", "who", "stick"];

export function initCrew(C) {
  const { api, THREE, S, scene, game, pl } = C;
  const slots = [];
  let cur = 0;
  C.N = 1; C.cur = 0; C.src = null; C.who = null; C.stick = null;   // src: lo que pulsa en su móvil · who: { id, name, color }
  C.crew = slots;

  function save(s) { for (const k of OF_S) s.S[k] = S[k]; for (const k of OF_GAME) s.game[k] = game[k]; for (const k of OF_C) s.C[k] = C[k]; Object.assign(s.pl, pl); }
  function use(i) {
    if (i === cur || C.N < 2) return;
    save(slots[cur]);
    const s = slots[i];
    for (const k of OF_S) S[k] = s.S[k]; for (const k of OF_GAME) game[k] = s.game[k]; for (const k of OF_C) C[k] = s.C[k];
    Object.assign(pl, s.pl); api.rig = s.rig;
    cur = C.cur = i;
  }
  /** fn(i) con cada piloto puesto; al acabar queda puesto el que estaba */
  function each(fn) { if (C.N < 2) { fn(0); return; } const was = cur; for (let i = 0; i < C.N; i++) { use(i); fn(i); } use(was); }
  /** El primer piloto para el que test() se cumple, ya puesto; false (y sin cambiar de piloto) si ninguno */
  function find(test) { if (C.N < 2) return test(); const was = cur; for (let i = 0; i < C.N; i++) { use(i); if (test()) return true; } use(was); return false; }
  function any(test) { let r = false; each(() => { r = r || !!test(); }); return r; }
  function sum(fn) { let n = 0; each(() => { n += fn(); }); return n; }
  // Sin cambiar de piloto: su nave, y si está en el aire
  const flightOf = i => (i === cur || C.N < 2 ? S.flight : slots[i].S.flight);
  const up = i => (i === cur || C.N < 2 ? !!S.flight && pl.alive && !(S.crashT > 0) : slots[i].pl.alive && !(slots[i].S.crashT > 0));
  /** Distancia a la nave más cercana (para el volumen de los sonidos) */
  function nearest(p) { let d = 9999; for (let i = 0; i < C.N; i++) { const f = flightOf(i); if (f) d = Math.min(d, f.pos.distanceTo(p)); } return d; }
  /** Sacudida de cámara por algo que pasa en p: a cada piloto, según lo cerca que esté (k a 0 m, nada a R m) */
  function quake(p, R, k) { each(() => { const d = S.flight ? S.flight.pos.distanceTo(p) : 9999; if (d < R) C.shake(k * (1 - d / R)); }); }
  /** El piloto con el que se las tiene un enemigo: los cazas, uno fijo (se reparten); los demás, el que tengan más cerca */
  function preyOf(e, dt) {
    if (C.N < 2) return 0;
    if (e.kind === "escort") {
      if (e.ply == null) { const n = new Array(C.N).fill(0); for (const x of C.enemies) if (x.alive && x !== e && x.kind === "escort" && x.ply != null) n[x.ply]++; e.ply = n.indexOf(Math.min(...n)); }
      if (up(e.ply)) return e.ply;   // el suyo está derribado: mientras vuelve, al más cercano
    }
    if (e.preyT > 0 && up(e.prey)) { e.preyT -= dt; return e.prey; }
    let b = e.prey || 0, bd = Infinity;
    for (let i = 0; i < C.N; i++) if (up(i)) { const d = flightOf(i).pos.distanceToSquared(e.pos); if (d < bd) { bd = d; b = i; } }
    e.prey = b; e.preyT = 0.5; return b;
  }

  // ── Montar y desmontar el equipo ──
  const noDom = { addEventListener() { }, setPointerCapture() { } };   // sus cámaras no se giran con el ratón
  const mainRig = api.rig;
  let views = null;
  /** list: [{ id, name, color, src }]. La nave 0 es la del motor; las demás se construyen aquí. poseOf(i) → { pos, hdg } */
  function board(list, planeOf, poseOf) {
    leave();
    C.N = Math.max(1, list.length); cur = C.cur = 0;
    C.src = list[0].src; C.who = list[0]; C.stick = {};
    if (C.N < 2) return;
    for (let i = 0; i < C.N; i++) {
      const cam = api.camera.clone(), rig = new api.CameraRig(cam, noDom); rig.lockDrag = true; rig.setMode(mainRig.mode);
      const s = { S: {}, game: {}, C: {}, pl: {}, rig, cam };
      save(s); slots.push(s);
      if (i) {
        const f = new api.Flight(S.P), at = poseOf(i), model = api.buildModel(planeOf(i));
        model.traverse(o => { if (o.name === "cockpit") o.visible = false; });
        f.reset(at.pos, at.hdg, S.P.vmax * 0.6); f.throttle = S.P.cruise; scene.add(model);
        Object.assign(s.S, { flight: f, model, shadow: null, crashT: 0, explosion: null, trailAcc: 0, lastInp: null, airT: 0, crashPos: null });
        Object.assign(s.pl, { locks: [], pw: {}, lockTarget: null, trail: [] });
      }
      Object.assign(s.game, { perks: {}, perkList: [], offer: null, offersDue: 0, feed: [], banner: null, bannerT: 0 });
      Object.assign(s.C, { fire2Prev: false, mouseAim: null, dmgA: 0, src: list[i].src, who: list[i], stick: {} });
    }
    Object.assign(game, slots[0].game); Object.assign(C, slots[0].C); api.rig = slots[0].rig;
    views = VIEWS[C.N].map(([x, y, w, h], i) => ({ camera: slots[i].cam, x, y, w, h, vel: null }));
  }
  function leave() {
    if (C.N > 1) use(0);
    slots.forEach((s, i) => { if (!i) return; if (s.S.explosion) s.S.explosion.dispose(); s.S.model.removeFromParent(); disposeModel(s.S.model); });
    slots.length = 0; views = null; C.N = 1; cur = C.cur = 0; C.src = C.who = C.stick = null; api.rig = mainRig;
  }
  /** Física de las naves 1, 2, 3… (la 0 la ha movido el motor) y sus explosiones */
  function fly(dt) {
    for (let i = 1; i < C.N; i++) {
      use(i); api.flyTick(dt);
      if (S.explosion && !S.explosion.update(dt, api.groundAt)) { S.explosion.dispose(); S.explosion = null; }
    }
    use(0);
  }
  /** Las cámaras de todos (HOOK.camera). Derribado: la suya se queda mirando el fuego */
  function cameras(dt) {
    if (C.N < 2) return false;
    each(i => {
      const s = slots[i];
      if (S.crashT > 0) { if (S.crashPos) s.cam.lookAt(S.crashPos); }
      else { if (i) api.modelTick(dt); C.feel.before(s.cam); s.rig.update(dt, S.flight, S.P, S.model, api.groundAt); C.feel.after(s.cam, dt, s.stick?.turn, s.rig.mode === "chase"); C.clearCam(s.cam, S.flight.pos); }
      views[i].vel = S.flight.vel;
    });
    api.camera.position.copy(slots[0].cam.position); api.camera.quaternion.copy(slots[0].cam.quaternion); api.camera.fov = slots[0].cam.fov;   // el motor coloca el cielo con la suya
    return true;
  }
  /** Nave del piloto puesto estrellada: su cámara, apartada y mirando el fuego (como hace el motor con la 0) */
  function crashCam() {
    if (C.N < 2) return;
    const f = S.flight, back = f.vel.clone().setY(0).normalize().multiplyScalar(-Math.max(60, S.P.len * 5));
    slots[cur].cam.position.copy(f.pos).add(back).add(new THREE.Vector3(0, Math.max(25, S.P.len * 2), 0));
  }
  Object.assign(C, { use, each, find, any, sum, flightOf, up, nearest, quake, preyOf, board, leave, fly, cameras, crashCam, views: () => views });
}
