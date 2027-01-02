/* ═══════════════════════════════════════════════════════════════════════════
   🌏 Offlined Karts — los escenarios nuevos
   · Jardín japonés: cerezos en flor, pagodas, toriis, farolillos de piedra,
     bambú, puentes rojos en los estanques y pétalos que caen.
   · Canales: casas de colores, campanarios, góndolas en la laguna, farolas.
   · Selva: árboles densos, templos escalonados con musgo, columnas caídas,
     loros y una cascada.
   · Viñedos: filas de viñas, cipreses, casas de piedra, barricas y un globo.
   · Puerto de montaña: pinos, vacas con cencerro, refugios y rocas.
   · Sabana: acacias, jirafas, elefantes, cebras, termiteros y un todoterreno.
   · Fiordo: casas de madera de colores, un barco vikingo, cascadas y pinos.
   · Desierto: pirámides, camellos, un oasis con palmeras y jaimas.
   Todo instanciado y fuera de la pista (con el test de sitio libre).
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { merge, scatter } from "./rc-props.js";
import { particles, bird } from "./rc-life.js";
import { wrapI } from "./rc-track.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
const sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
const vcm = (side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ vertexColors: true, side });
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (a, k) => a[Math.floor(k * a.length) % a.length];

/** Puntos libres alrededor de la pista (en una rejilla con algo de azar): test(x, z, h) → datos extra o null */
function around(T, heightAt, clear, step, test, pad = 300, m = 2) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
  const out = [];
  for (let z = z0 - pad; z < z1 + pad; z += step) for (let x = x0 - pad; x < x1 + pad; x += step) {
    const jx = x + (hash(x, z) - 0.5) * step * 1.4, jz = z + (hash(z, x) - 0.5) * step * 1.4;
    if (!clear(jx, jz, m)) continue;
    const h = heightAt(jx, jz), r = test(jx, jz, h); if (r) out.push([jx, h - 0.1, jz, ...r]);
  }
  return out;
}
/** Junto a la pista: cada `step` muestras, a `d` metros del borde, a un lado y a otro */
function beside(T, heightAt, clear, step, d, m = 0.6) {
  const out = [];
  for (let i = 0; i < T.n; i += step) for (const sg of [1, -1]) {
    const W = T.hw[i] + T.edge[i] + d, x = T.x[i] - T.tz[i] * sg * W, z = T.z[i] + T.tx[i] * sg * W;
    if (clear(x, z, m)) out.push([x, heightAt(x, z), z, Math.atan2(T.tz[i], T.tx[i]), i]);
  }
  return out;
}
function inst(group, g, mats, { shadow = true, side } = {}) {
  if (!mats.length) return null;
  const im = new THREE.InstancedMesh(g, vcm(side), mats.length); mats.forEach((m, k) => im.setMatrixAt(k, m)); im.computeBoundingSphere(); im.castShadow = shadow; group.add(im); return im;
}
function spots(T, heightAt, clear, n, dMin, dMax, r, seed, test = () => true) {
  const out = [];
  for (let k = 0; k < n * 12 && out.length < n; k++) {
    const i = Math.floor(hash(seed, k) * T.n), sg = hash(k, seed) > 0.5 ? 1 : -1, d = T.hw[i] + T.edge[i] + dMin + hash(seed + k, 7) * (dMax - dMin);
    const x = T.x[i] - T.tz[i] * sg * d, z = T.z[i] + T.tx[i] * sg * d;
    if (!clear(x, z, r) || out.some(p => Math.hypot(p[0] - x, p[2] - z) < r * 2.2)) continue;
    const h = heightAt(x, z); if (test(x, z, h)) out.push([x, h, z, hash(x, z) * 6.28]);
  }
  return out;
}

// ── los modelos nuevos (todos con su color en los vértices) ──
const G = {
  pagoda() { const p = [[box(6, 0.6, 6), "#8a8478", M(0, 0.3, 0)]];
    for (let k = 0; k < 4; k++) { const s = 4.4 - k * 0.8, y = 0.6 + k * 2.6; p.push([box(s, 2, s), "#c0392b", M(0, y + 1, 0)], [cone(s * 0.95, 1.2, 4).rotateY(Math.PI / 4), "#3a2a2a", M(0, y + 2.5, 0)]); }
    p.push([cyl(0.08, 0.08, 2.4, 6), "#c9a030", M(0, 12.6, 0)]); return merge(p); },
  torii() { return merge([[cyl(0.28, 0.32, 5, 10), "#c0392b", M(-2.4, 2.5, 0)], [cyl(0.28, 0.32, 5, 10), "#c0392b", M(2.4, 2.5, 0)], [box(6.6, 0.4, 0.5), "#2b2a2a", M(0, 5.1, 0)], [box(5.8, 0.3, 0.4), "#c0392b", M(0, 4.3, 0)]]); },
  lantern() { return merge([[cyl(0.25, 0.35, 0.3, 6), "#9a968c", M(0, 0.15, 0)], [cyl(0.1, 0.12, 0.9, 6), "#9a968c", M(0, 0.75, 0)], [box(0.5, 0.45, 0.5), "#b0aca0", M(0, 1.42, 0)], [box(0.3, 0.25, 0.52), "#ffe0a0", M(0, 1.42, 0)], [cone(0.55, 0.4, 4).rotateY(Math.PI / 4), "#8a867c", M(0, 1.85, 0)]]); },
  bamboo() { const p = []; for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.5 + (k % 3) * 0.3, h = 6 + (k % 4); p.push([cyl(0.08, 0.1, h, 6), k % 2 ? "#6a9a3a" : "#7aaa48", M(Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.05 * Math.sin(a), 0, 0.05 * Math.cos(a))], [sph(0.7, 6, 4), "#5a8a30", M(Math.cos(a) * r, h, Math.sin(a) * r, 0, 0, 0, 1, 1.6, 1)]); } return merge(p); },
  arcBridge() { const p = []; for (let k = 0; k <= 10; k++) { const u = k / 10, x = (u - 0.5) * 14, y = Math.sin(u * Math.PI) * 2.4; p.push([box(1.45, 0.25, 3), "#c0392b", M(x, y + 0.2, 0, 0, 0, Math.cos(u * Math.PI) * 0.6)], [box(0.12, 1, 0.12), "#c0392b", M(x, y + 0.8, 1.45)], [box(0.12, 1, 0.12), "#c0392b", M(x, y + 0.8, -1.45)]); } return merge(p); },
  campanile() { return merge([[box(4, 22, 4), "#c8a878", M(0, 11, 0)], [box(4.4, 0.4, 4.4), "#e8dcc8", M(0, 16, 0)], [box(3.4, 3.4, 3.4), "#e8dcc8", M(0, 23.7, 0)], [box(3.5, 1.6, 0.2), "#3a3a3a", M(0, 23.8, 1.7)], [cone(2.8, 5, 4).rotateY(Math.PI / 4), "#4a7a5a", M(0, 27.9, 0)]]); },
  gondola() { const h = sph(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); return merge([[h, "#1c1c1e", M(0, 0.4, 0, 0, 0, 0, 5, 0.5, 0.75)], [box(0.2, 1.2, 0.5), "#c9a030", M(4.6, 0.9, 0, 0, 0, -0.3)], [box(1.6, 0.6, 1.2), "#8a2a22", M(-0.5, 0.75, 0)], [sph(0.2), "#e8c4a0", M(-3.6, 1.9, 0)], [cyl(0.22, 0.25, 0.7, 6), "#f4f2ea", M(-3.6, 1.4, 0)], [cyl(0.03, 0.03, 3, 4), "#6a4a30", M(-3.4, 1.2, 0.3, 0.4, 0, 0)]]); },
  temple() { const p = []; for (let k = 0; k < 5; k++) { const s = 22 - k * 4; p.push([box(s, 3, s), k % 2 ? "#8a8a70" : "#9a9a80", M(0, 1.5 + k * 3, 0)]); } p.push([box(4, 4, 4), "#7a7a62", M(0, 17, 0)], [box(2, 2.6, 0.3), "#2b2a22", M(0, 16.4, 2.05)], [box(3, 15, 6), "#7a7a62", M(0, 7.5, 11, -0.7, 0, 0)]);
    for (let k = 0; k < 8; k++) p.push([sph(1.2, 6, 4), "#4f8a34", M((hash(k, 1) - 0.5) * 18, 3 + hash(k, 2) * 12, (hash(k, 3) - 0.5) * 18, 0, 0, 0, 1.4, 0.5, 1.4)]); return merge(p); },
  ruin() { return merge([[cyl(0.7, 0.8, 5, 8), "#9a9a80", M(0, 2.5, 0)], [box(2, 0.6, 2), "#8a8a70", M(0, 5.2, 0)], [cyl(0.7, 0.7, 3.5, 8), "#9a9a80", M(2.6, 0.6, 0.5, 0, 0.3, Math.PI / 2)], [sph(0.9, 6, 4), "#4f8a34", M(0.3, 5.6, 0.3, 0, 0, 0, 1.3, 0.5, 1.3)]]); },
  vineRow() { const p = [[box(12, 0.05, 0.05), "#7a6a50", M(0, 1.4, 0)]]; for (let k = 0; k < 6; k++) p.push([cyl(0.04, 0.04, 1.5, 4), "#6a5a40", M(-6 + k * 2.4, 0.75, 0)], [sph(0.7, 6, 4), k % 2 ? "#4f7a2c" : "#5a8a34", M(-5 + k * 2, 1.1, 0, 0, 0, 0, 1.6, 0.8, 0.6)], [sph(0.12, 5, 4), "#5a2a5a", M(-5 + k * 2, 0.75, 0.3)]); return merge(p); },
  barrel() { return merge([[cyl(0.55, 0.55, 1.2, 12).rotateZ(Math.PI / 2), "#8a5a34", M(0, 0.55, 0)], [cyl(0.57, 0.57, 0.08, 12).rotateZ(Math.PI / 2), "#3a3a3a", M(0.35, 0.55, 0)], [cyl(0.57, 0.57, 0.08, 12).rotateZ(Math.PI / 2), "#3a3a3a", M(-0.35, 0.55, 0)]]); },
  balloon() { return merge([[sph(5, 14, 10), "#ffffff", M(0, 6, 0, 0, 0, 0, 1, 1.2, 1)], [cone(2.2, 3, 10).rotateX(Math.PI), "#ffffff", M(0, 0.6, 0)], [box(1.4, 1, 1.4), "#8a5a34", M(0, -2.2, 0)], [cyl(0.03, 0.03, 2.2, 4), "#3a3a3a", M(0.6, -1, 0.6)], [cyl(0.03, 0.03, 2.2, 4), "#3a3a3a", M(-0.6, -1, -0.6)]]); },
  acacia() { return merge([[cyl(0.25, 0.4, 5, 7), "#5a3a20", M(0, 2.5, 0, 0, 0, 0.12)], [cyl(0.15, 0.2, 2.4, 6), "#5a3a20", M(0.8, 5, 0, 0, 0, -0.6)], [cyl(0.15, 0.2, 2.4, 6), "#5a3a20", M(-0.6, 5, 0.3, 0.3, 0, 0.6)], [sph(1, 10, 6), "#5a7a2a", M(0.2, 6.3, 0, 0, 0, 0, 5, 0.9, 4), true]]); },
  giraffe() { return merge([[sph(1, 10, 6), "#e8b048", M(0, 2.6, 0, 0, 0, 0, 1.3, 0.8, 0.6)], ...[[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]].map(([a, b]) => [cyl(0.1, 0.08, 2.2, 6), "#e8b048", M(a, 1.1, b)]),
    [cyl(0.18, 0.25, 2.6, 8), "#e8b048", M(1.3, 4.2, 0, 0, 0, -0.35)], [box(0.9, 0.4, 0.4), "#e8b048", M(1.95, 5.5, 0)], [cyl(0.03, 0.03, 0.4, 4), "#6a4a2a", M(1.8, 5.85, 0.1)], [cyl(0.03, 0.03, 0.4, 4), "#6a4a2a", M(1.8, 5.85, -0.1)],
    ...[[0.3, 0.5], [-0.4, 0.4], [0.1, -0.5], [-0.3, -0.45], [0.6, 0.1]].map(([a, b]) => [sph(0.22, 6, 4), "#a8682a", M(a, 2.9, b * 0.9, 0, 0, 0, 1, 0.5, 0.3)])]); },
  elephant() { return merge([[sph(1.6, 12, 8), "#8a8a90", M(0, 2.4, 0, 0, 0, 0, 1.4, 1, 1)], [sph(0.9, 10, 8), "#8a8a90", M(2.1, 2.9, 0)], [cyl(0.25, 0.15, 2, 8), "#8a8a90", M(2.8, 1.9, 0, 0, 0, 0.2)], [box(0.1, 1.2, 1.4), "#7a7a80", M(1.8, 2.9, 0.9, 0, 0.5, 0)], [box(0.1, 1.2, 1.4), "#7a7a80", M(1.8, 2.9, -0.9, 0, -0.5, 0)],
    ...[[1, 0.7], [1, -0.7], [-1, 0.7], [-1, -0.7]].map(([a, b]) => [cyl(0.4, 0.4, 1.6, 8), "#8a8a90", M(a, 0.8, b)])]); },
  zebra() { const p = [[sph(0.8, 10, 6), "#f4f2ea", M(0, 1.4, 0, 0, 0, 0, 1.3, 0.75, 0.6)], [box(0.8, 0.5, 0.4), "#f4f2ea", M(1.2, 1.9, 0, 0, 0, -0.4)], ...[[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]].map(([a, b]) => [cyl(0.08, 0.07, 1.1, 5), "#f4f2ea", M(a, 0.55, b)])];
    for (let k = 0; k < 6; k++) p.push([box(0.12, 1.0, 1.0), "#1c1c1e", M(-0.8 + k * 0.32, 1.45, 0, 0, 0, 0.2)]); return merge(p); },
  mound() { return merge([[cone(1.6, 4.5, 8), "#b07a48", M(0, 2.25, 0)], [cone(0.8, 2.5, 6), "#a06a38", M(0.9, 1.25, 0.4)]]); },
  jeep() { return merge([[box(4, 1.2, 2), "#c9a050", M(0, 1.1, 0)], [box(1.8, 0.9, 1.9), "#c9a050", M(-0.6, 2, 0)], [box(1.7, 0.7, 1.95), "#2b3a4a", M(-0.6, 2.05, 0)], ...[[1.3, 1], [1.3, -1], [-1.3, 1], [-1.3, -1]].map(([a, b]) => [cyl(0.5, 0.5, 0.35, 12).rotateX(Math.PI / 2), "#24252c", M(a, 0.5, b)])]); },
  viking() { const h = sph(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); return merge([[h, "#7a5a3a", M(0, 1.4, 0, 0, 0, 0, 10, 1.6, 2.6)], [cyl(0.2, 0.2, 11, 6), "#6a4a30", M(0, 6.5, 0)], [box(0.1, 6, 7), "#ffffff", M(0.2, 7.5, 0)], [cyl(0.25, 0.1, 4, 6), "#7a5a3a", M(10.2, 2.4, 0, 0, 0, -0.5)], [sph(0.6, 8, 6), "#c9a030", M(11.2, 4, 0)],
    ...[-6, -3, 0, 3, 6].flatMap(x => [[cyl(0.6, 0.6, 0.12, 12).rotateX(Math.PI / 2), "#c0392b", M(x, 2.2, 2.5)], [cyl(0.6, 0.6, 0.12, 12).rotateX(Math.PI / 2), "#f2c230", M(x, 2.2, -2.5)]])]); },
  pyramid() { return merge([[cone(1, 1, 4).rotateY(Math.PI / 4), "#e2bc80", M(0, 0.5, 0)]]); },
  camel() { return merge([[sph(0.9, 10, 6), "#c8984a", M(0, 2, 0, 0, 0, 0, 1.4, 0.7, 0.7)], [sph(0.6, 8, 6), "#c8984a", M(0, 2.6, 0)], [cyl(0.15, 0.22, 1.4, 6), "#c8984a", M(1.3, 2.6, 0, 0, 0, -0.6)], [box(0.7, 0.35, 0.35), "#c8984a", M(1.8, 3.2, 0)],
    ...[[0.7, 0.3], [0.7, -0.3], [-0.7, 0.3], [-0.7, -0.3]].map(([a, b]) => [cyl(0.09, 0.07, 1.6, 5), "#b8883a", M(a, 0.8, b)]), [box(1.2, 0.1, 1.3), "#c0392b", M(0, 2.6, 0)]]); },
  jaima() { return merge([[cone(3.6, 3, 6), "#8a5a3a", M(0, 1.5, 0)], [box(1.4, 1.6, 0.1), "#1c1c1e", M(0, 0.8, 2.8)], [cyl(0.05, 0.05, 1, 4), "#6a4a30", M(0, 3.4, 0)]]); },
  waterfall() {   // un peñasco escalonado con hierba arriba, la lámina de agua que cae en dos saltos y su poza
    const p = [], rk = ["#7d8084", "#8a8d8e", "#6e7276"], ic = r => new THREE.IcosahedronGeometry(r, 0);
    p.push([ic(6), rk[2], M(0, 4.6, -7.6, 0.3, 0.5, 0, 1.25, 1.35, 0.62)]);
    for (const [x, y, z, r, k] of [[-5, 2.6, -2.4, 3.6, 0], [5, 2.4, -2.2, 3.5, 1], [-4, 7.2, -3.8, 3.4, 1], [4.1, 7, -3.9, 3.3, 0], [-3.6, 11, -5, 2.6, 2], [3.6, 10.8, -5, 2.7, 1], [-7.4, 0.8, 0.4, 1.7, 2], [7.2, 0.7, 0.6, 1.6, 0], [-4.6, 0.4, 3.6, 1.2, 1], [4.4, 0.4, 3.8, 1.3, 2]]) p.push([ic(r), rk[k], M(x, y, z, r, y, x)]);
    for (const [x, y, z, r] of [[-3.9, 12.9, -5.2, 2.2], [3.8, 12.8, -5.3, 2.3], [0, 12.7, -7.4, 3.2], [-5.4, 5.5, -2.6, 1.9], [5.5, 5.2, -2.4, 1.8]]) p.push([sph(r, 9, 6), "#5a8a48", M(x, y, z, 0, 0, 0, 1.25, 0.42, 1)]);
    // el agua: arriba corre plana, cae, da en una repisa y vuelve a caer
    p.push([box(3.2, 0.3, 3.4), "#bfe4f0", M(0, 13, -4.6)], [box(3.2, 6.4, 0.5), "#cdeaf4", M(0, 9.9, -2.9)], [box(3.9, 0.4, 1.7), "#ffffff", M(0, 6.7, -2.3)], [box(4.1, 6.6, 0.5), "#bfe4f0", M(0, 3.4, -1.4)]);
    for (const [x, y, h, z, w] of [[-0.9, 10, 5.4, -2.62, 0.35], [0.4, 9.7, 4.6, -2.62, 0.5], [1.2, 10.3, 4.4, -2.62, 0.25], [-1.4, 3.6, 5.4, -1.12, 0.4], [-0.3, 3.2, 5.8, -1.12, 0.3], [0.9, 3.7, 5, -1.12, 0.55]]) p.push([box(w, h, 0.06), "#f6fcff", M(x, y, z)]);
    p.push([cyl(5, 5.2, 0.5, 18), "#8fd0e4", M(0, 0.45, 1.6)], [sph(1, 12, 6), "#ffffff", M(0, 0.6, -0.6, 0, 0, 0, 2.7, 0.7, 1)]);
    return merge(p); },
};

/** Un radio para una vuelta en elipse (rx = r, rz = r·k) alrededor de (cx, cz) que no pise nunca la pista; null si no hay */
function loopR(clear, cx, cz, r0, k, m = 6) {
  for (const f of [1, 1.15, 1.3, 1.5, 1.75, 2, 0.85, 0.7, 0.55]) { const r = r0 * f; let ok = true;
    for (let q = 0; q < 96 && ok; q++) { const a = q / 96 * Math.PI * 2; if (!clear(cx + Math.cos(a) * r, cz + Math.sin(a) * r * k, m)) ok = false; }
    if (ok) return r; }
  return null;
}
/** El Puerto de Montaña: el pueblo del valle en la salida y, en la cima, el observatorio, el refugio y el mar de nubes */
function summit({ group, T, heightAt, clear, ticks }) {
  const at = (i, d) => { const j = wrapI(T, i), w = Math.sign(d) * (T.hw[j] + T.edge[j] + Math.abs(d)); return [T.x[j] - T.tz[j] * w, T.z[j] + T.tx[j] * w, Math.atan2(-T.tz[j], T.tx[j])]; };
  const low = (x, z, r) => Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(x + a, z + b)));
  // casas a los dos lados del primer tramo, detrás de gradas y boxes
  const H = { house1: [], house2: [], house3: [] }, seen = [], CC = ["#8a4a32", "#7a4030", "#9a5a3a", "#6a4a3a"];
  for (let k = 0; k < 90 && seen.length < 26; k++) { const [x, z, y] = at(Math.floor(hash(k, 1) * T.n * 0.17), (hash(1, k) > 0.5 ? 1 : -1) * (22 + hash(k, 5) * 55));
    if (!clear(x, z, 9) || seen.some(([a, b]) => Math.hypot(a - x, b - z) < 15)) continue; seen.push([x, z]);
    H[pick(["house1", "house2", "house3"], hash(k, 7))].push([x, low(x, z, 5) - 0.1, z, y + Math.round(hash(k, 3) * 4) * Math.PI / 2, 1, pick(CC, hash(k, 9))]); }
  for (const k in H) if (H[k].length) scatter(group, k, H[k]);
  // la cima
  const fi = T.finishIdx, put = (g, i, d, r, rot = 0) => { for (const dd of [d, d + 8, d + 16, -d, -d - 8]) { const [x, z, y] = at(i, dd); if (!clear(x, z, r)) continue; const m = new THREE.Mesh(g, vcm()); m.position.set(x, low(x, z, r * 0.7) - 0.3, z); m.rotation.y = y + (dd > 0 ? Math.PI : 0) + rot; m.castShadow = m.receiveShadow = true; group.add(m); return m; } return null; };
  const dome = [[cyl(6.4, 7, 2, 24), "#8a8a84", M(0, 0, 0)], [cyl(6, 6, 6, 24), "#f2f0ea", M(0, 4, 0)], [cyl(6.3, 6.3, 0.6, 24), "#2f7fbf", M(0, 7.1, 0)], [sph(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), "#dfe5ea", M(0, 7.3, 0)], [box(1.7, 7, 5.2), "#2b2f3a", M(0, 10.4, 3.1, -0.62)], [cyl(0.8, 1, 5, 12), "#4a5262", M(0, 12.6, 4.4, 0.95)], [box(2, 3, 0.4), "#7a4030", M(0, 2.4, 6)], [box(9, 4, 7), "#e6e2d8", M(9.5, 2, 0)], [box(9.8, 0.5, 7.8), "#8a4a32", M(9.5, 4.2, 0)]];
  for (const x of [7, 9.5, 12]) dome.push([box(1.3, 1.4, 0.2), "#ffe6a8", M(x, 2.2, 3.5)]);
  put(merge(dome), fi + 18, 26, 13);
  const hut = [[box(12, 1.2, 8), "#8a8a84", M(0, 0, 0)], [box(11, 4, 7), "#7a4a2c", M(0, 2.6, 0)], [box(12.6, 0.5, 5.4), "#f4f8fb", M(0, 5.9, 2.1, 0.62)], [box(12.6, 0.5, 5.4), "#f4f8fb", M(0, 5.9, -2.1, -0.62)], [box(1.2, 3.4, 1.2), "#8a8a84", M(3.6, 7, 0)], [box(1.8, 2.8, 0.2), "#3a2418", M(-3.4, 2, 3.55)]];
  for (const x of [-0.4, 2, 4.2]) hut.push([box(1.4, 1.3, 0.2), "#ffe6a8", M(x, 2.9, 3.55)]);
  put(merge(hut), fi - 26, 24, 9);
  const mark = [[cyl(1.6, 2.4, 1.6, 8), "#8a8a84", M(0, 0.6, 0)], [cyl(0.9, 1.5, 1.4, 8), "#9a9a94", M(0, 2, 0)], [cyl(0.12, 0.12, 7, 6), "#dddddd", M(0, 5.6, 0)], [box(3, 1.8, 0.06), "#d94a3a", M(1.55, 8, 0)], [box(3, 0.5, 0.08), "#f4f2ec", M(1.55, 8, 0)]];
  put(merge(mark), fi + 34, 9, 4);
  // banderines de colores de poste a poste al acercarse a la meta
  const pos = [], cl = [], C5 = ["#2f7fbf", "#f4f2ec", "#d94a3a", "#3aa35b", "#f2c230"].map(c => new THREE.Color(c)), posts = [];
  for (const sg of [1, -1]) for (let i = fi - 60; i < fi - 8; i += 10) { const [ax, az] = at(i, sg * 2.2), [bx, bz] = at(i + 10, sg * 2.2), ya = heightAt(ax, az) + 4, yb = heightAt(bx, bz) + 4; posts.push(M(ax, ya - 2, az));
    for (let q = 0; q < 14; q++) { const f = t => [ax + (bx - ax) * t, ya + (yb - ya) * t - Math.sin(t * Math.PI) * 0.9, az + (bz - az) * t], a = f(q / 14), b = f((q + 0.75) / 14), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.75, (a[2] + b[2]) / 2], c = C5[q % 5]; pos.push(...a, ...b, ...m); for (let e = 0; e < 3; e++) cl.push(c.r, c.g, c.b); } }
  { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); }
  inst(group, merge([[cyl(0.07, 0.09, 4.2, 6), "#7a5a3a", M(0, 0, 0)]]), posts);
  // el mar de nubes, por debajo de la cima
  const [tx, tz] = [T.x[fi], T.z[fi]], ty = T.y[fi], ux = tx - T.x[0], uz = tz - T.z[0], ul = Math.hypot(ux, uz), N = 46, cm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ color: 0xf6f9fc, transparent: true, opacity: 0.88, depthWrite: false }), N), list = [];
  for (let k = 0; list.length < N && k < 900; k++) { const a = hash(k, 11) * Math.PI * 2, r = 260 + hash(11, k) * 520, x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r, y = ty - 24 - hash(k, 13) * 10; if (((x - tx) * ux + (z - tz) * uz) / ul > 60 && heightAt(x, z) < y - 4 && clear(x, z, 60))   /* solo más allá de la cima: desde el pueblo taparían el cielo */
      list.push([x, y, z, 40 + hash(k, 17) * 55]); }
  cm.count = list.length; cm.frustumCulled = false; cm.name = "nubesValle"; group.add(cm);
  const upd = t => { list.forEach(([x, y, z, s], k) => cm.setMatrixAt(k, M(x + Math.sin(t * 0.02 + k) * 14, y, z, 0, k, 0, s, s * 0.13, s * 0.62))); cm.instanceMatrix.needsUpdate = true; }; upd(0); let lt = 0; ticks.push(t => { if (t - lt > 0.1 || t < lt) { lt = t; upd(t); } });
}
export function dressNew({ group, def, T, heightAt, clear, water = null }) {
  const ticks = [], th = def.theme;
  const P = particles(500); group.add(P.obj); P.mat.uniforms.uH.value = 700;
  let lastT = null, DT = 0; ticks.push(t => { DT = lastT == null ? 0 : Math.max(0, Math.min(0.05, t - lastT)); lastT = t; P.update(DT); });
  const dry = (x, z, h) => water == null || h > water + 0.8;
  let cx = 0, cz = 0; for (let i = 0; i < T.n; i++) { cx += T.x[i]; cz += T.z[i]; } cx /= T.n; cz /= T.n;
  const flyers = (n, body, wing, span, y0, rr) => { for (let k = 0; k < n; k++) { const b = bird({ body, wing, tip: 0x2b2c30, span, len: span * 0.6 }); group.add(b); const r = rr + k * 9, a0 = k, ox = cx + (hash(k, 3) - 0.5) * 300, oz = cz + (hash(3, k) - 0.5) * 300;
    ticks.push(t => { const a = a0 + t * (0.25 + k * 0.03) * (k % 2 ? 1 : -1); b.position.set(ox + Math.cos(a) * r, heightAt(ox, oz) + y0 + (k % 3) * 4, oz + Math.sin(a) * r); b.rotation.set(0, -a - (k % 2 ? Math.PI : 0), 0.3); if (b.userData.flap) b.userData.flap(Math.sin(t * 6 + k) * 0.6); }); } };

  if (th === "japan") {
    scatter(group, "maple", around(T, heightAt, clear, 15, (x, z, h) => dry(x, z, h) && hash(x * 2, z) > 0.4 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.5, pick(["#f6c0d8", "#f8d0e2", "#eeaacb", "#f4b8d0"], hash(x, z * 3))] : null));
    scatter(group, "pine", around(T, heightAt, clear, 40, (x, z, h) => dry(x, z, h) && hash(x, z * 5) > 0.6 ? [hash(z, x) * 6, 0.7 + hash(x, z) * 0.3, "#2f5a40"] : null));
    inst(group, G.pagoda(), spots(T, heightAt, clear, 4, 14, 60, 7, 11, dry).map(([x, y, z, r]) => M(x, y - 0.2, z, 0, r, 0)));
    inst(group, G.torii(), beside(T, heightAt, clear, 90, 2.5, 1).map(([x, y, z, r]) => M(x, y, z, 0, -r, 0)));
    inst(group, G.lantern(), beside(T, heightAt, clear, 22, 1.3, 0.4).map(([x, y, z]) => M(x, y, z)));
    inst(group, G.bamboo(), spots(T, heightAt, clear, 14, 6, 40, 2.5, 13, dry).map(([x, y, z, r]) => M(x, y - 0.1, z, 0, r, 0)));
    for (const [px, pz] of [[-470, 120], [460, 300], [60, -330]]) if (clear(px, pz, 10)) inst(group, G.arcBridge(), [M(px, (water ?? 0) + 0.2, pz, 0, hash(px, pz) * 3, 0)]);
    // pétalos que caen alrededor de los karts
    let a = 0; ticks.push((t) => { a += DT * 26; while (a >= 1) { a -= 1; const x = cx + (Math.random() - 0.5) * 500, z = cz + (Math.random() - 0.5) * 500; P.emit(x, heightAt(x, z) + 6 + Math.random() * 6, z, Math.sin(t) * 0.8, -0.7, Math.cos(t * 0.7) * 0.8, 7, 0.2, 0.18, 0.95, Math.random() < 0.5 ? "#f8c8dc" : "#f2b0cc"); } });
  }
  if (th === "canals") {
    const H = { house1: [], house2: [], house3: [] }, CC = ["#e8a87a", "#d8705a", "#f2d088", "#c8a0b8", "#e8c4a0", "#a8c8a0"];
    for (const [x, y, z] of around(T, heightAt, clear, 24, (x, z, h) => dry(x, z, h) && hash(x, z * 7) > 0.3 ? [1] : null, 200, 4)) H[pick(["house1", "house2", "house3"], hash(x, z))].push([x, y - 0.2, z, Math.round(hash(z, x) * 4) * Math.PI / 2, 1, pick(CC, hash(z, z))]);
    for (const k in H) scatter(group, k, H[k]);
    inst(group, G.campanile(), spots(T, heightAt, clear, 2, 12, 50, 5, 17, dry).map(([x, y, z]) => M(x, y - 0.3, z)));
    scatter(group, "lamp", beside(T, heightAt, clear, 18, 1.4, 0.4).map(([x, y, z, r]) => [x, y, z, r + Math.PI / 2, 1, "#fff2c0"]), { keepOrder: true });
    scatter(group, "cafe", spots(T, heightAt, clear, 10, 3, 10, 1.5, 19, dry).map(([x, y, z, r]) => [x, y, z, r, 1, pick(["#d94a3a", "#2f7fbf", "#3aa35b"], hash(x, z))]), { keepOrder: true });
    // góndolas que van y vienen por la laguna
    if (water != null) { const gs = []; for (let k = 0; k < 400 && gs.length < 8; k++) { const a = hash(k, 1) * 6.28, r = 470 + hash(1, k) * 120, x = Math.cos(a) * r, z = 150 + Math.sin(a) * r; if (heightAt(x, z) < water - 1.5) gs.push([x, z, a]); }
      const im = new THREE.InstancedMesh(G.gondola(), vcm(), gs.length); im.frustumCulled = false; group.add(im);
      ticks.push(t => { gs.forEach(([x, z, a], k) => { const s = Math.sin(t * 0.1 + k) * 18, px = x - Math.sin(a) * s, pz = z + Math.cos(a) * s; im.setMatrixAt(k, M(px, water + Math.sin(t + k) * 0.08, pz, 0, -a - Math.PI / 2, Math.sin(t * 0.8 + k) * 0.04)); }); im.instanceMatrix.needsUpdate = true; }); }
    flyers(5, 0xf4f4f2, 0xe8eaec, 0.8, 22, 30);
  }
  if (th === "jungle") {
    const wf = spots(T, heightAt, clear, 2, 40, 90, 10, 31, dry);
    const libre = (x, z, r) => clear(x, z, r) && wf.every(p => Math.hypot(p[0] - x, p[2] - z) > 16);   // nada crece dentro de la cascada
    scatter(group, "maple", around(T, heightAt, libre, 14, (x, z, h) => dry(x, z, h) && hash(x * 2, z) > 0.3 ? [hash(z, x) * 6, 0.9 + hash(x, z) * 0.7, pick(["#2f6a2c", "#3f8a34", "#2a5a28", "#4a9a3a"], hash(x, z * 3))] : null));
    scatter(group, "palm", around(T, heightAt, libre, 22, (x, z, h) => dry(x, z, h) && hash(x, z * 2) > 0.5 ? [hash(z, x) * 6, 0.9 + hash(x, z) * 0.4, "#3f8a30"] : null));
    scatter(group, "bush", around(T, heightAt, libre, 10, (x, z, h) => dry(x, z, h) && hash(x * 3, z) > 0.6 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.9, pick(["#3f8a34", "#2f6a2c", "#e8405a"], hash(x, z * 5))] : null, 200, 0.8));
    inst(group, G.temple(), spots(T, heightAt, libre, 3, 25, 80, 14, 23, dry).map(([x, y, z, r]) => M(x, y - 0.5, z, 0, r, 0)));
    inst(group, G.ruin(), spots(T, heightAt, libre, 12, 4, 30, 3, 29, dry).map(([x, y, z, r]) => M(x, y - 0.2, z, 0, r, 0)));
    inst(group, G.waterfall(), wf.map(([x, y, z, r]) => M(x, y - 0.5, z, 0, r, 0)), { shadow: true }).name = "cascada";
    ticks.push(() => { for (const [x, y, z] of wf) if (Math.random() < 0.6) P.emit(x + (Math.random() - 0.5) * 4, y + 1, z + 2, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, 1 + Math.random(), 1.2, 1.2, 3, 0.5, "#e8f6fa"); });
    flyers(8, 0xe8403a, 0x2f7fbf, 0.6, 18, 35);
  }
  if (th === "vineyard") {
    const rows = []; for (const [x, y, z] of around(T, heightAt, clear, 14, (x, z, h) => hash(x * 0.3, z * 0.3) > 0.35 ? [1] : null, 220, 7)) rows.push(M(x, y, z, 0, 0.3, 0));
    inst(group, G.vineRow(), rows, { shadow: false });
    scatter(group, "cypress", around(T, heightAt, clear, 26, (x, z) => hash(x, z * 3) > 0.55 ? [0, 0.9 + hash(x, z) * 0.4, "#2f5a30"] : null));
    const HS = []; for (const [x, y, z, r] of spots(T, heightAt, clear, 8, 14, 70, 7, 37)) HS.push([x, y - 0.2, z, r, 1, "#d8c8a8"]); scatter(group, "house1", HS, { keepOrder: true });
    inst(group, G.barrel(), spots(T, heightAt, clear, 18, 3, 14, 1.2, 41).map(([x, y, z, r]) => M(x, y, z, 0, r, 0)));
    // el globo que flota despacio
    const bm = new THREE.InstancedMesh(G.balloon(), vcm(), 2); bm.frustumCulled = false; bm.setColorAt(0, new THREE.Color("#e8405a")); bm.setColorAt(1, new THREE.Color("#f2c230")); group.add(bm);
    ticks.push(t => { for (let k = 0; k < 2; k++) { const a = t * 0.02 + k * 3, x = cx + Math.cos(a) * (260 + k * 80), z = cz + Math.sin(a) * (220 + k * 60); bm.setMatrixAt(k, M(x, heightAt(x, z) + 60 + k * 15 + Math.sin(t * 0.3 + k) * 3, z)); } bm.instanceMatrix.needsUpdate = true; });
  }
  if (th === "mountain") {
    scatter(group, "pine", around(T, heightAt, clear, 13, (x, z, h) => h < (def.snow ? def.snow[1] - 4 : 160) && hash(x * 2, z) > (def.snow ? 0.35 + 0.4 * Math.max(0, Math.min(1, (h - def.snow[0] + 14) / 20)) : 0.35) ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.6, pick(["#2f5a40", "#355f44", "#2a503a"], hash(z, z))] : null));
    scatter(group, "rock", around(T, heightAt, clear, 24, (x, z) => hash(x, z * 9) > 0.7 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 2, "#8a8a84"] : null));
    scatter(group, "cow", spots(T, heightAt, clear, 14, 8, 50, 2, 43).map(([x, y, z, r]) => [x, y, z, r, 1, pick(["#f4f2ea", "#8a5a34", "#2b2c30"], hash(x, z))]), { keepOrder: true });
    scatter(group, "cabin", spots(T, heightAt, clear, 4, 16, 60, 7, 47).map(([x, y, z, r]) => [x, y - 0.1, z, r, 1]), { keepOrder: true });
    flyers(3, 0x2b2420, 0x3a302a, 1.6, 60, 40);   // águilas
    if (def.open) summit({ group, T, heightAt, clear, ticks });
  }
  if (th === "savanna") {
    inst(group, G.acacia(), around(T, heightAt, clear, 30, (x, z) => hash(x, z * 2) > 0.45 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.6] : null).map(([x, y, z, r, s]) => M(x, y, z, 0, r, 0, s, s, s)));
    scatter(group, "tuft", around(T, heightAt, clear, 5, (x, z) => hash(x * 3, z) > 0.6 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.6, "#c9a050"] : null, 160, 0.5), { shadow: false });
    inst(group, G.mound(), spots(T, heightAt, clear, 8, 6, 40, 2, 53).map(([x, y, z, r]) => M(x, y - 0.2, z, 0, r, 0)));
    inst(group, G.jeep(), spots(T, heightAt, clear, 2, 6, 14, 3, 59).map(([x, y, z, r]) => M(x, y, z, 0, r, 0)));
    // los animales: jirafas y elefantes paseando despacio, y una manada de cebras
    const herd = (g, n, sp, d0, d1, seed) => { const L = spots(T, heightAt, clear, n, d0, d1, 5, seed).map(([x, y, z, r], k) => ({ x, z, r, k })); const im = new THREE.InstancedMesh(g, vcm(), L.length); im.frustumCulled = false; group.add(im);
      ticks.push(t => { L.forEach((a, k) => { const s = Math.sin(t * sp + k * 2) * 10, px = a.x + Math.cos(a.r) * s, pz = a.z + Math.sin(a.r) * s; im.setMatrixAt(k, M(px, heightAt(px, pz), pz, 0, -a.r + (Math.cos(t * sp + k * 2) < 0 ? Math.PI : 0), 0)); }); im.instanceMatrix.needsUpdate = true; }); };
    herd(G.giraffe(), 6, 0.05, 30, 120, 61); herd(G.elephant(), 4, 0.04, 40, 140, 67); herd(G.zebra(), 10, 0.07, 20, 90, 71);
    flyers(4, 0x2b2420, 0x3a302a, 1.6, 50, 40);
  }
  if (th === "fjord") {
    const wf = spots(T, heightAt, clear, 2, 50, 110, 14, 73, (x, z, h) => h > 20);
    const libre = (x, z, r) => clear(x, z, r) && wf.every(p => Math.hypot(p[0] - x, p[2] - z) > 24);   // nada crece dentro de la cascada
    const H = { house1: [], house2: [] }, CC = ["#c0392b", "#f2c230", "#2f6fa8", "#f4f2ea", "#3a8a4a"];
    for (const [x, y, z] of around(T, heightAt, libre, 20, (x, z, h) => dry(x, z, h) && h < 20 && hash(x, z * 7) > 0.5 ? [1] : null, 260, 5)) H[hash(x, z) < 0.5 ? "house1" : "house2"].push([x, y - 0.2, z, Math.round(hash(z, x) * 4) * Math.PI / 2, 1, pick(CC, hash(z, z))]);
    for (const k in H) scatter(group, k, H[k]);
    scatter(group, "pine", around(T, heightAt, libre, 14, (x, z, h) => dry(x, z, h) && hash(x * 2, z) > 0.4 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.6, pick(["#2f5a40", "#355f44"], hash(z, z))] : null));
    if (water != null) { let pos = null; for (let k = 0; k < 400 && !pos; k++) { const x = cx + (hash(k, 4) - 0.5) * 1200, z = cz + (hash(4, k) - 0.5) * 1200; if (heightAt(x, z) < water - 6) pos = [x, z]; }
      if (pos) { const sh = new THREE.InstancedMesh(G.viking(), vcm(), 1); sh.frustumCulled = false; group.add(sh); ticks.push(t => { sh.setMatrixAt(0, M(pos[0] + Math.sin(t * 0.03) * 60, water - 0.5 + Math.sin(t * 0.6) * 0.2, pos[1], Math.sin(t * 0.5) * 0.03, Math.cos(t * 0.03) > 0 ? 0 : Math.PI, Math.sin(t * 0.4) * 0.04)); sh.instanceMatrix.needsUpdate = true; }); } }
    inst(group, G.waterfall(), wf.map(([x, y, z, r]) => M(x, y - 0.5, z, 0, r, 0, 1.5, 2, 1.5)), { shadow: true }).name = "cascada";
    ticks.push(() => { for (const [x, y, z] of wf) if (Math.random() < 0.6) P.emit(x + (Math.random() - 0.5) * 6, y + 1, z + 3, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, 1 + Math.random(), 1.2, 1.5, 4, 0.5, "#e8f6fa"); });
    flyers(5, 0xf4f4f2, 0xe8eaec, 0.8, 25, 30);
  }
  if (th === "desert") {
    // las pirámides, grandes y lejos
    const pyr = []; for (let k = 0; !def.open && k < 40 && pyr.length < 3; k++) { const a = -0.8 + k * 0.37, r = 520 + (k % 3) * 140, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (clear(x, z, 80)) pyr.push(M(x, heightAt(x, z) - 2, z, 0, a, 0, 120 - pyr.length * 25, 80 - pyr.length * 17, 120 - pyr.length * 25)); }
    if (pyr.length) inst(group, G.pyramid(), pyr);
    // el oasis
    const oasis = [], ox = 420, oz = 420; for (let k = 0; !def.open && k < 16; k++) { const a = k / 16 * 6.28, r = 40 + hash(k, 9) * 25, x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r; if (clear(x, z, 2) && dry(x, z, heightAt(x, z))) oasis.push([x, heightAt(x, z) - 0.1, z, hash(k, 2) * 6, 0.9 + hash(2, k) * 0.4, "#4f9a3a"]); }
    if (oasis.length) scatter(group, "palm", oasis, { keepOrder: true });
    scatter(group, "rock", around(T, heightAt, clear, 30, (x, z) => hash(x, z * 9) > 0.75 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 2, "#c8985a"] : null));
    inst(group, G.jaima(), spots(T, heightAt, clear, 5, 12, 40, 5, 79).map(([x, y, z, r]) => M(x, y - 0.1, z, 0, r, 0)));
    // la caravana de camellos que cruza las dunas
    const cam = new THREE.InstancedMesh(G.camel(), vcm(), 7); cam.frustumCulled = false; group.add(cam);
    const RC = loopR(clear, cx, cz, 380, 0.8, 6); if (!RC) cam.visible = false;   // una vuelta que nunca cruce la pista
    ticks.push(t => { if (!RC) return; for (let k = 0; k < 7; k++) { const a = t * 0.012 - k * 0.025, r = RC, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8; cam.setMatrixAt(k, M(x, heightAt(x, z) + Math.abs(Math.sin(t * 2 + k)) * 0.1, z, 0, -a - Math.PI / 2, 0)); } cam.instanceMatrix.needsUpdate = true; });
    flyers(3, 0x2b2420, 0x3a302a, 1.6, 55, 40);
  }
  return t => ticks.forEach(f => f(t));
}
