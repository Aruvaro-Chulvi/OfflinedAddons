/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — lo propio de los recorridos de salida a meta
   De dónde se sale y, sobre todo, adónde se llega: el pueblo de la nieve, el
   faro, el embarcadero del fiordo, el gran templo y las pirámides.
   (El Puerto de Montaña tiene lo suyo en rc-dress5: summit.)
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { merge, scatter } from "./rc-props.js";
import { wrapI } from "./rc-track.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const vcm = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const pick = (a, k) => a[Math.floor(k * a.length) % a.length];

export function dressOpen({ group, def, T, heightAt, clear, keep = [], water = null }) {
  const ticks = [], n = T.n, fi = T.finishIdx, si = T.startIdx, E = n - 1;
  /** un punto a d metros de la valla (d > 0: derecha; d < 0: izquierda) y el giro de la pista ahí */
  const at = (i, d) => { const j = wrapI(T, i), w = Math.sign(d) * (T.hw[j] + T.edge[j] + Math.abs(d)); return [T.x[j] - T.tz[j] * w, T.z[j] + T.tx[j] * w, Math.atan2(-T.tz[j], T.tx[j])]; };
  /** un punto más allá del final de la pista: a metros hacia delante y b hacia la derecha */
  const past = (a, b = 0) => [T.x[E] + T.tx[E] * a - T.tz[E] * b, T.z[E] + T.tz[E] * a + T.tx[E] * b];
  const yawE = Math.atan2(-T.tz[E], T.tx[E]);
  const low = (x, z, r) => Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(x + a, z + b)));
  const mesh = (parts, x, y, z, ry = 0, s = 1) => { const m = new THREE.Mesh(merge(parts), vcm()); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  /** junto a la pista, en el primer sitio libre de los que se prueban, mirando a la pista */
  const beside = (parts, i, ds, r, s = 1) => { for (const d of ds) { const [x, z, y] = at(i, d); if (clear(x, z, r * s)) { keep.push([x, z, r * s]); return mesh(parts, x, low(x, z, r * s * 0.7) - 0.3, z, y + (d > 0 ? Math.PI : 0), s); } } return null; };
  /** casas a los lados de un tramo, sin tocarse */
  const houses = (i0, i1, N, d0, d1, roofs, kinds = ["house1", "house2"], ok = () => true) => {
    const H = {}, seen = []; for (let k = 0; k < 400 && seen.length < N; k++) { const [x, z, y] = at(Math.floor(i0 + hash(k, 1) * (i1 - i0)), (hash(1, k) > 0.5 ? 1 : -1) * (d0 + hash(k, 5) * (d1 - d0))); 
      if (!clear(x, z, 9) || !ok(low(x, z, 7)) || seen.some(([a, b]) => Math.hypot(a - x, b - z) < 15)) continue; seen.push([x, z]); keep.push([x, z, 6]);
      const kd = pick(kinds, hash(k, 7)); (H[kd] = H[kd] || []).push([x, low(x, z, 5) - 0.1, z, y + Math.round(hash(k, 3) * 4) * Math.PI / 2, 1, pick(roofs, hash(k, 9))]); }
    for (const k in H) scatter(group, k, H[k]);
  };

  if (def.id === "snow2") {   // del glaciar al pueblo
    const hut = [[box(12, 1.2, 8), "#8a8a84", M(0, 0, 0)], [box(11, 4, 7), "#7a4a2c", M(0, 2.6, 0)], [box(12.6, 0.5, 5.4), "#f4f8fb", M(0, 5.9, 2.1, 0.62)], [box(12.6, 0.5, 5.4), "#f4f8fb", M(0, 5.9, -2.1, -0.62)], [box(1.2, 3.4, 1.2), "#8a8a84", M(3.6, 7, 0)], [box(1.8, 2.8, 0.2), "#3a2418", M(-3.4, 2, 3.55)], ...[-0.4, 2, 4.2].map(x => [box(1.4, 1.3, 0.2), "#ffe6a8", M(x, 2.9, 3.55)])];
    beside(hut, si + 74, [20, -20, 30, -30], 9, 1.3);
    houses(fi - 105, n - 4, 26, 20, 75, ["#f2f6fa"]);
    // el gran abeto del pueblo, con sus luces, al final de la calle
    const tree = [[cyl(0.7, 1, 4, 8), "#6a4a30", M(0, 1.5, 0)]], CC = ["#d8332a", "#f2c230", "#2f7fbf", "#ffffff", "#e06aa0"];
    for (let k = 0; k < 6; k++) tree.push([cone(6.4 - k * 0.98, 5, 12), k % 2 ? "#2f5a40" : "#355f44", M(0, 5 + k * 2.9, 0)]);
    for (let k = 0; k < 60; k++) { const u = k / 60, a = k * 2.4, r = 6 * (1 - u) + 0.35; tree.push([sph(0.32, 6, 5), CC[k % 5], M(Math.cos(a) * r, 3.2 + u * 17.5, Math.sin(a) * r)]); }
    tree.push([sph(0.9, 8, 6), "#ffd23a", M(0, 23.4, 0)]);
    { const [x, z] = past(26); keep.push([x, z, 13]); mesh(tree, x, heightAt(x, z) - 0.3, z, 0, 1.7); }
    const church = [[box(8, 7, 14), "#f2f0ea", M(0, 3.5, 0)], [box(8.8, 0.5, 6), "#e6eef6", M(0, 0, 0, 0, Math.PI / 2, 0, 1.7, 1, 1).premultiply(M(2.1, 8.6, 0, 0, 0, -0.75))], [box(8.8, 0.5, 6), "#e6eef6", M(0, 0, 0, 0, Math.PI / 2, 0, 1.7, 1, 1).premultiply(M(-2.1, 8.6, 0, 0, 0, 0.75))], [box(4.4, 15, 4.4), "#f2f0ea", M(0, 7.5, 8.4)], [cone(3.5, 8, 4).rotateY(Math.PI / 4), "#7a4030", M(0, 19, 8.4)], [box(1.8, 3, 0.2), "#3a2418", M(0, 1.5, 10.7)], [cyl(1.1, 1.1, 0.2, 18).rotateX(Math.PI / 2), "#f2c230", M(0, 11.5, 10.65)]];
    beside(church, fi + 6, [-40, 40, -52, 52, -64], 11);
  }
  if (def.id === "coast2") {   // del puerto al faro
    const [x, z] = past(34), y = low(x, z, 5) - 0.3, L = [[cyl(5.4, 6.4, 3, 20), "#b9b2a5", M(0, 0.8, 0)]];
    for (let k = 0; k < 7; k++) L.push([cyl(3.9 - k * 0.24, 4.14 - k * 0.24, 4.4, 22), k % 2 ? "#d94a3a" : "#f6f3ea", M(0, 4.5 + k * 4.4, 0)]);
    L.push([cyl(3.6, 3, 0.7, 22), "#2d3034", M(0, 33.4, 0)], [cyl(1.8, 1.8, 3.4, 14), "#ffefb0", M(0, 35.4, 0)], [cone(2.6, 2.4, 16), "#d94a3a", M(0, 38.3, 0)], [box(1.6, 3, 0.4), "#7a4030", M(-4.3, 3.8, 0, 0, Math.PI / 2, 0)]);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; L.push([cyl(0.06, 0.06, 1.2, 4), "#2d3034", M(Math.cos(a) * 3.4, 34.3, Math.sin(a) * 3.4)]); }
    mesh(L, x, y, z, yawE); keep.push([x, z, 14]);
    const bg = new THREE.ConeGeometry(9, 130, 14, 1, true); bg.translate(0, -65, 0); bg.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.set(x, y + 35.4, z); beam.name = "haz"; beam.frustumCulled = false; group.add(beam); ticks.push(t => { beam.rotation.y = t * 0.6; });
    const home = [[box(10, 4.2, 7), "#f6f3ea", M(0, 2, 0)], [box(11, 0.5, 5), "#b0563d", M(0, 5.3, 2, 0.6)], [box(11, 0.5, 5), "#b0563d", M(0, 5.3, -2, -0.6)], [box(1.6, 2.8, 0.2), "#2f7fbf", M(-2.5, 1.4, 3.55)], [box(1.5, 1.4, 0.2), "#2f7fbf", M(1.5, 2.3, 3.55)]];
    { const [hx, hz] = past(20, -20); keep.push([hx, hz, 8]); mesh(home, hx, low(hx, hz, 5) - 0.2, hz, yawE - 0.4); }
  }
  if (def.id === "fjord") {   // de un pueblo a otro
    const CC = ["#c0392b", "#f2c230", "#2f6fa8", "#f4f2ea", "#3a8a4a"], dry = h => h > (water ?? 0) + 1;
    houses(0, 72, 22, 20, 70, CC, ["house1", "house2"], dry); houses(fi - 60, n - 4, 24, 20, 75, CC, ["house1", "house2"], dry);
    // la iglesia de madera, de tejados escalonados
    const st = [[box(13, 1, 17), "#8a8a84", M(0, 0.2, 0)]], roof = (w, d, y, h) => { for (const sg of [1, -1]) st.push([box(d, 0.4, w * 0.72), "#3a2a20", M(0, 0, 0, 0, Math.PI / 2, 0).premultiply(M(sg * w * 0.27, y, 0, 0, 0, -sg * h))]); };
    st.push([box(11, 4.4, 15), "#6a4028", M(0, 2.6, 0)]); roof(12.6, 16.4, 6.2, 0.7); st.push([box(6.6, 4, 10), "#7a4a2c", M(0, 8.4, 0)]); roof(8, 11.4, 11.8, 0.85); st.push([box(3.4, 4, 3.4), "#6a4028", M(0, 14.4, 0)], [cone(3, 7, 4).rotateY(Math.PI / 4), "#3a2a20", M(0, 19.8, 0)], [box(2, 3.2, 0.3), "#2a1c14", M(0, 2.2, 7.6)]);
    for (const z of [-5, -2, 1, 4]) for (const sg of [1, -1]) st.push([box(0.2, 1.4, 0.9), "#ffe6a8", M(sg * 5.55, 3, z)]);
    beside(st, fi - 4, [38, -38, 50, -50, 62], 11);
    // el embarcadero, más allá de la meta, con el barco vikingo amarrado
    let sx = null; for (let b = 30; b < 260 && !sx; b += 4) { const [px, pz] = past(-20, b); if (heightAt(px, pz) < (water ?? 0) - 1.6) { sx = [px, pz]; break; } }
    if (sx && water != null) {
      const pr = [[box(5, 0.4, 46), "#b88a5a", M(0, 1.5, 0)]]; for (let k = -21; k <= 21; k += 6) for (const s of [1, -1]) pr.push([cyl(0.2, 0.2, 6, 6), "#6e5038", M(s * 2.2, -0.6, k)]);
      for (let k = 0; k < 6; k++) pr.push([box(1.4, 1.2, 1.4), "#a87848", M((k % 2 ? 1 : -1) * 1.4, 2.3, -16 + k * 5)]);
      mesh(pr, sx[0], water, sx[1] - 6);
      const hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), sh = [[hull, "#7a5a3a", M(0, 1.6, 0, 0, 0, 0, 11, 2, 2.8)], [cyl(0.22, 0.22, 12, 6), "#6a4a30", M(0, 7, 0)], [cyl(0.3, 0.12, 5, 6), "#7a5a3a", M(10.6, 3.6, 0, 0, 0, -0.35)], [cyl(0.3, 0.12, 4, 6), "#7a5a3a", M(-10.6, 3.2, 0, 0, 0, 0.35)]];
      for (let k = 0; k < 7; k++) sh.push([box(0.14, 5.6, 1.15), k % 2 ? "#d94a3a" : "#f4f2ea", M(0.25, 8.4, (k - 3) * 1.15)]); for (const x of [-6, -3, 0, 3, 6]) for (const s of [1, -1]) sh.push([cyl(0.7, 0.7, 0.14, 12).rotateX(Math.PI / 2), (x + s) % 2 ? "#f2c230" : "#2f6fa8", M(x, 2.3, s * 2.65)]);
      const boat = mesh(sh, sx[0] + 9, water, sx[1] - 12, Math.PI / 2); ticks.push(t => { boat.position.y = water - 0.4 + Math.sin(t * 0.7) * 0.2; boat.rotation.z = Math.sin(t * 0.6) * 0.03; });
    }
  }
  if (def.id === "jungle") {   // hasta el gran templo
    const tp = [], S1 = ["#9a9a80", "#8a8a70"];
    for (let k = 0; k < 7; k++) { const s = 74 - k * 9.4; tp.push([box(s, 6, s), S1[k % 2], M(0, 2 + k * 6, 0)], [box(s + 1, 0.8, s + 1), "#76765e", M(0, 5.2 + k * 6, 0)]); }
    for (let k = 0; k < 44; k++) tp.push([box(1.4, 1.1, 13), k % 2 ? "#b4b498" : "#a6a68a", M(-45.5 + k * 0.85, 0.2 + k, 0)]);
    for (const s of [1, -1]) tp.push([box(40, 2.4, 2.4), "#76765e", M(-27, 23, s * 7.8, 0, 0, 0.866)]);
    tp.push([box(13, 9, 13), "#8a8a70", M(0, 49, 0)], [box(15, 1.6, 15), "#76765e", M(0, 54, 0)], [box(9, 3, 9), "#9a9a80", M(0, 56, 0)], [box(0.6, 6, 4.4), "#1c1a16", M(-6.6, 47.6, 0)], [sph(1.5, 10, 8), "#ffd23a", M(-7.8, 55.2, 0)]);
    for (let k = 0; k < 46; k++) { const lv = Math.floor(hash(k, 4) * 6), s = (74 - lv * 9.4) / 2, a = hash(k, 2) * 2 - 1, e = Math.floor(hash(k, 6) * 4), q = [[s, a * s], [-s, a * s], [a * s, s], [a * s, -s]][e]; if (e === 1 && Math.abs(q[1]) < 10) continue; tp.push([sph(1, 7, 5), hash(k, 8) > 0.5 ? "#4f8a34" : "#3f7a2c", M(q[0], 5.4 + lv * 6, q[1], 0, 0, 0, 2.6, 1.3, 2.6)]); }
    { const [x, z] = past(66); keep.push([x, z, 46]); for (const a of [6, 16]) keep.push([...past(a), 13]); mesh(tp, x, low(x, z, 30) - 0.5, z, yawE); }
    // cabezas de piedra y antorchas a los lados de la última recta
    const head = [[box(3.4, 1.2, 3.4), "#76765e", M(0, 0.3, 0)], [box(2.8, 4.6, 2.6), "#9a9a80", M(0, 3, 0)], [box(3.4, 1, 3.2), "#8a8a70", M(0, 5.6, 0)], [box(0.7, 1.5, 0.8), "#8a8a70", M(0, 3, 1.5)], [box(0.7, 0.4, 0.2), "#2b2a22", M(-0.75, 3.8, 1.32)], [box(0.7, 0.4, 0.2), "#2b2a22", M(0.75, 3.8, 1.32)], [box(1.5, 0.35, 0.2), "#2b2a22", M(0, 1.7, 1.32)], [sph(1, 7, 5), "#4f8a34", M(0.8, 6.2, 0, 0, 0, 0, 1.4, 0.5, 1.2)]];
    const flames = [], torch = [[cyl(0.22, 0.3, 3.4, 7), "#6a4a30", M(0, 1.7, 0)], [cyl(0.6, 0.3, 0.7, 8), "#3a3a3a", M(0, 3.6, 0)]];
    for (let i = fi - 58, k = 0; i < n - 2; i += 11, k++) for (const s of [1, -1]) { if (i > fi - 6 && i < fi + 6) continue; const [x, z, y] = at(i, s * 3); if (!clear(x, z, 1)) continue; keep.push([x, z, 3]); if (k % 2) mesh(head, x, heightAt(x, z) - 0.2, z, y + (s > 0 ? Math.PI : 0)); else { mesh(torch, x, heightAt(x, z), z); flames.push([x, heightAt(x, z) + 4.4, z]); } }
    if (flames.length) { const fm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1.6, 7), new THREE.MeshBasicMaterial({ color: 0xffa030 }), flames.length); fm.frustumCulled = false; group.add(fm); ticks.push(t => { flames.forEach(([x, y, z], k) => { const s = 0.85 + 0.25 * Math.sin(t * 11 + k * 2.1); fm.setMatrixAt(k, M(x, y, z, Math.sin(t * 7 + k) * 0.12, 0, Math.cos(t * 6 + k) * 0.12, s, s * 1.15, s)); }); fm.instanceMatrix.needsUpdate = true; }); }
  }
  if (def.id === "desert") {   // hasta las pirámides
    const pyr = (x, z, w, h) => { const p = [], N = 14; for (let k = 0; k < N; k++) p.push([box(w * (1 - k / N), h / N + 0.05, w * (1 - k / N)), k % 2 ? "#e2bc80" : "#d8ae70", M(0, h / N * (k + 0.5), 0)]); p.push([cone(w / N * 0.72, h / N * 1.3, 4).rotateY(Math.PI / 4), "#f2d8a0", M(0, h * 1.02, 0)]); mesh(p, x, low(x, z, w * 0.45) - 1.5, z, yawE); keep.push([x, z, w * 0.72]); };
    { const [x, z] = past(170, 26); pyr(x, z, 190, 122); } { const [x, z] = past(120, -170); pyr(x, z, 130, 84); } { const [x, z] = past(20, 170); pyr(x, z, 92, 58); }
    const ob = [[box(3.4, 1.4, 3.4), "#c8985a", M(0, 0.4, 0)], [new THREE.CylinderGeometry(0.75, 1.5, 11, 4).rotateY(Math.PI / 4), "#e2bc80", M(0, 6.4, 0)], [cone(1.06, 1.7, 4).rotateY(Math.PI / 4), "#f2c230", M(0, 12.7, 0)]]; for (let k = 0; k < 5; k++) ob.push([box(0.7, 0.8, 2.6 - k * 0.24), "#b8844a", M(0, 2.8 + k * 1.7, 0)]);
    for (let i = fi - 70; i < n - 2; i += 13) for (const s of [1, -1]) { if (Math.abs(i - fi) < 6) continue; const [x, z] = at(i, s * 4); if (clear(x, z, 1.5)) keep.push([x, z, 3]), mesh(ob, x, heightAt(x, z) - 0.2, z, yawE); }
    // el león de piedra que guarda la llegada
    const lion = [[box(22, 1.6, 9), "#c8985a", M(0, 0.4, 0)], [box(16, 5, 6), "#d8ae70", M(-2, 3.6, 0)], [box(5, 7, 6.4), "#d8ae70", M(5, 4.8, 0)], [box(9, 2, 1.9), "#e2bc80", M(9.4, 2.2, 2.1)], [box(9, 2, 1.9), "#e2bc80", M(9.4, 2.2, -2.1)], [box(4, 4.6, 4), "#e2bc80", M(6, 10.4, 0)], [box(3, 6.2, 6.6), "#c89a58", M(4.6, 9.8, 0)], [box(0.3, 0.7, 0.9), "#5a3a20", M(8.05, 11.3, 1)], [box(0.3, 0.7, 0.9), "#5a3a20", M(8.05, 11.3, -1)], [box(0.8, 1.2, 0.8), "#d8ae70", M(8.2, 10.3, 0)]];
    for (const d of [22, -22, 32, -32]) { const [x, z] = at(T.piece.indexOf((def.marks || {}).lion ?? 0) + 6, d); if (clear(x, z, 15)) { keep.push([x, z, 17]); mesh(lion, x, low(x, z, 9) - 0.4, z, yawE + Math.PI, 1.25); break; } }
    // el oasis de la salida
    for (const [i, d] of [[si + 30, 62], [si + 30, -62], [si + 44, 74]]) { const [x, z] = at(i, d); if (!clear(x, z, 34)) continue;
      const pond = new THREE.Mesh(new THREE.CircleGeometry(20, 30), new THREE.MeshPhongMaterial({ color: 0x2a9ab0, specular: 0xffffff, shininess: 110 })); pond.material.userData.keep = true; pond.rotation.x = -Math.PI / 2; pond.scale.set(1.25, 0.8, 1); pond.position.set(x, Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(k => heightAt(x + Math.cos(k * 0.785) * 18, z + Math.sin(k * 0.785) * 14))) + 0.12, z); group.add(pond);
      const pl = []; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.28, px = x + Math.cos(a) * (27 + hash(k, 9) * 9), pz = z + Math.sin(a) * (19 + hash(k, 3) * 9); if (clear(px, pz, 2)) pl.push([px, heightAt(px, pz) - 0.1, pz, hash(k, 2) * 6, 0.9 + hash(2, k) * 0.45, "#4f9a3a"]); } scatter(group, "palm", pl, { keepOrder: true }); keep.push([x, z, 34]); break; }
  }
  return t => ticks.forEach(f => f(t));
}
