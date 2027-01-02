/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: los recorridos Flow: seis aros dorados seguidos por las avenidas, contra el reloj.
   El primero espera a que alguien lo cruce; desde ahí hay GATE_S segundos para cada uno. Al completarlo, la torre recupera
   RUN_REPAIR y quien cruza el último se lleva el turbo y las bengalas llenos. Salen siempre los mismos y en el mismo orden:
   los récords se comparan. En familia el recorrido es de todos: cualquiera puede cruzar el siguiente aro.
   Parte de combat.js (que lo junta todo): lo compartido va en C.
   ═══════════════════════════════════════════════════════════════════════════ */
import { RUN_REPAIR } from "./combat-data.js";
const R = 32, GATE_S = 14, FIRST_S = 40, NEXT_S = 60, RETRY_S = 25;
// En manzanas (800 m): siempre a media avenida, con giros en los cruces. Comprobado que en ninguno hay nada delante
const SHAPES = {
  L: [[2, -.5], [2, .5], [1.5, 1], [1, 1.5], [.5, 2], [-.5, 2]], S: [[1, -1.5], [1.5, -1], [2, -.5], [2, .5], [2.5, 1], [3, 1.5]],
  Z: [[3, -.5], [2.5, 0], [2, .5], [1.5, 1], [1, 1.5], [1, 2.5]], U: [[1.5, -1], [2.5, -1], [3, -.5], [3, .5], [2.5, 1], [1.5, 1]],
  W: [[3, 1.5], [2.5, 2], [2, 2.5], [1.5, 2], [1, 1.5], [.5, 1]],
};
const ORDER = [["U", 0, 1], ["L", 2, 1], ["Z", 1, 1], ["W", 3, 1], ["S", 0, -1], ["U", 2, -1], ["L", 3, 1], ["Z", 2, 1]];   // forma, cuartos de vuelta y espejo

export function initFlow(C) {
  const { api, THREE, S, V, scene, game, pl, snd, rum, t } = C;
  const F = C.flow = { gates: [], n: 0, idx: 0, cd: FIRST_S, T: 0, next: null };
  const geo = new THREE.TorusGeometry(R, 2.2, 8, 40), beamGeo = new THREE.CylinderGeometry(3, 3, 500, 10, 1, true).translate(0, 285, 0);
  const mat = (o, add) => new THREE.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: o, fog: false, ...(add ? { blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide } : {}) });
  const mOn = mat(1), mOff = mat(0.28), mBeam = mat(0.3, true);
  const beam = new THREE.Mesh(beamGeo, mBeam), prev = [], _q = V();
  const clear = (x, z, y) => { for (let a = 0; a < 8; a++) { const X = Math.cos(a * Math.PI / 4) * R, Y = y + Math.sin(a * Math.PI / 4) * R; if (api.buildingAt(x + X, Y, z) !== null || api.buildingAt(x, Y, z + X) !== null) return false; } return true; };

  function drop() { for (const g of F.gates) scene.remove(g.mesh); scene.remove(beam); F.gates = []; F.next = null; F.n = 0; }
  function reset() { drop(); F.idx = 0; F.cd = FIRST_S; prev.length = 0; }
  function place() {
    const [s, rot, m] = ORDER[F.idx % ORDER.length];
    F.gates = SHAPES[s].map(([i, j]) => {
      j *= m; for (let k = 0; k < rot; k++) [i, j] = [-j, i];
      const x = i * C.AV, z = j * C.AV, g = api.groundAt(x, z), along = Number.isInteger(j), y = clear(x, z, g + 72) ? g + 72 : g + 64;   // j entero: la avenida va por x
      const mesh = new THREE.Mesh(geo, mOff); mesh.position.set(x, y, z); if (along) mesh.rotation.y = Math.PI / 2; scene.add(mesh);
      return { p: mesh.position, nx: along ? 1 : 0, nz: along ? 0 : 1, mesh };
    });
    scene.add(beam); aim(0);
  }
  function aim(n) {
    F.n = n; F.gates.forEach((g, i) => { g.mesh.visible = i >= n; g.mesh.material = i === n ? mOn : mOff; });
    F.next = F.gates[n].p; beam.position.copy(F.next);
  }
  const active = () => C.city && game.phase === "fight" && !game.over && !game.training;
  function update(dt) {
    if (!active()) { if (F.gates.length && (game.over || !C.city)) drop(); return; }
    if (!F.gates.length) { if ((F.cd -= dt) <= 0) place(); return; }
    F.gates[F.n].mesh.scale.setScalar(1 + 0.07 * Math.sin(game.time * 6));
    if (F.n > 0 && (F.T -= dt) <= 0) { drop(); F.cd = RETRY_S; game.feed.push({ txt: t("flowLost"), t: 2.2, col: "#ff9a6a" }); }   // el mismo recorrido, otra vez, dentro de un rato
  }
  /** Cada fotograma, con cada piloto: ¿ha cruzado el aro que toca? */
  function pass() {
    const f = S.flight, L = prev[C.cur] || (prev[C.cur] = { p: V(), on: false });
    if (!f || !pl.alive || S.crashT > 0) { L.on = false; return; }
    const g = L.on && active() && F.gates[F.n];
    if (g) {
      const a = (L.p.x - g.p.x) * g.nx + (L.p.z - g.p.z) * g.nz, b = (f.pos.x - g.p.x) * g.nx + (f.pos.z - g.p.z) * g.nz;
      if ((a < 0) !== (b < 0) && _q.copy(L.p).lerp(f.pos, a / (a - b)).distanceTo(g.p) < R + 4) {
        const n = F.n + 1; rum(0.25, 0.25, 140);
        if (n < F.gates.length) { aim(n); F.T = GATE_S; pl.nrg = Math.min(1, pl.nrg + 0.2); snd("powerup"); game.feed.push({ txt: `${t("flowRun")}  ${n}/${F.gates.length}`, t: 1.8, col: "#ffd23a" }); }
        else {
          drop(); F.idx++; F.cd = NEXT_S; game.runs = (game.runs || 0) + 1; pl.runs++; pl.nrg = 1; pl.flares = C.flaresMax();
          const o = C.liveTower(); if (o) C.setTowerHp(o, o.hp + RUN_REPAIR, false);
          C.tell(t("flowDone"), 2.5, "good", t("flowDoneSub", { n: RUN_REPAIR })); snd("kit");
        }
      }
    }
    L.p.copy(f.pos); L.on = true;
  }
  Object.assign(C, { flowUpdate: update, flowPass: pass, flowReset: reset });
}
