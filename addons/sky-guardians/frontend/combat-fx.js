/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: efectos compartidos: partículas (fuego, humo, chispas), explosiones y la reserva de proyectiles con malla
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { PC } from "./combat-data.js";
import { Particles } from "./tower.js";

export function initFx(C) {
  const { THREE, scene, t, rnd, game, REC } = C;

  // ── Efectos compartidos ──
  const fx = {
    fire: new Particles(THREE, 900, fxTex("fire"), true),
    smoke: new Particles(THREE, 900, fxTex("smoke"), false),
    sparks: new Particles(THREE, 700, fxTex("fire"), true),
  };
  for (const p of Object.values(fx)) scene.add(p.points);
  function fxTex(kind) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (kind === "fire") { gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); }
    else { gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(0.6, "rgba(255,255,255,.25)"); gr.addColorStop(1, "rgba(255,255,255,0)"); }
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }
  const _pf0 = [0, 0, 0, 0.5], _pf1 = [0, 0, 0, 0];
  const puff = (p, n = 6, size = 4, dark = 0.3) => {
    _pf0[0] = _pf0[1] = _pf0[2] = dark; _pf1[0] = _pf1[1] = _pf1[2] = dark * 1.4;
    for (let i = 0; i < n; i++) fx.smoke.spawn(p.x, p.y, p.z, (rnd() - 0.5) * 6, rnd() * 4, (rnd() - 0.5) * 6, 2 + rnd() * 2, size, size * 3, _pf0, _pf1, 0.8, -0.5);
  };
  const sparkBurst = (p, n = 10, v0 = 18) => { for (let i = 0; i < n; i++) { const v = v0 * (0.4 + rnd()); fx.sparks.spawn(p.x, p.y, p.z, (rnd() - 0.5) * v, (rnd() - 0.3) * v, (rnd() - 0.5) * v, 0.3 + rnd() * 0.5, 0.6, 0.2, PC.spk0, PC.spk1, 0.5, 9.8); } };
  const boom = (p, size = 1) => {
    if (REC.on) REC.ev.push({ t: game.time, p: [p.x, p.y, p.z], s: size });   // para la repetición
    for (let i = 0; i < 22 * size; i++) { const v = (8 + rnd() * 20) * size; fx.fire.spawn(p.x, p.y, p.z, (rnd() - 0.5) * v, (rnd() - 0.4) * v, (rnd() - 0.5) * v, 0.3 + rnd() * 0.4, 7 * size + rnd() * 5 * size, 2, PC.fire0, PC.fire1, 2.5, 0); }
    for (let i = 0; i < 10 * size; i++) fx.smoke.spawn(p.x, p.y, p.z, (rnd() - 0.5) * 10, rnd() * 6, (rnd() - 0.5) * 10, 3 + rnd() * 3, 6 * size, 22 * size, PC.smk0, PC.smk1, 0.8, -0.4);
    sparkBurst(p, 30 * size, 25 * size);
  };
  // Proyectiles con malla (cohetes, misiles, bombas, misiles enemigos): se reutilizan en vez de crear uno por disparo
  const projPool = new Map();
  function takeProj(key, geo, mat) {
    const l = projPool.get(key), o = l && l.pop();
    if (o) { o.mesh.visible = true; scene.add(o.mesh); return o; }
    const mesh = new THREE.Mesh(geo, mat); scene.add(mesh);
    return { key, mesh, p: new THREE.Vector3(), v: new THREE.Vector3() };
  }
  function dropProj(o) {
    scene.remove(o.mesh); o.target = null; o.decoy = null; o.tower = null; o.sec = null;
    let l = projPool.get(o.key); if (!l) projPool.set(o.key, l = []); l.push(o);
  }
  // Quita el elemento i cambiándolo por el último (el orden no importa; recorriendo hacia atrás, el último ya se ha visto)
  function swapOut(arr, i) { const last = arr.pop(); if (i < arr.length) arr[i] = last; }

  Object.assign(C, { fx, puff, sparkBurst, boom, takeProj, dropProj, swapOut });
}
