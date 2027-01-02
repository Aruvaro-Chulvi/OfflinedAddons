/* ═══════════════════════════════════════════════════════════════════════════
   🎪 Offlined Karts — más vida en cada escenario (lo que se mueve)
   · En todos: comisarios agitando la bandera, aficionados con banderines,
     un dirigible que da vueltas y muros de neumáticos en las curvas cerradas.
   · Costa: barcas que se mecen, faro con su haz, chiringuito y gaviotas.
   · Bosque: setas gigantes, el leñador con su hacha y un camión maderero.
   · Ciudad: fuente con su chorro, terrazas, quiosco y un tranvía parado.
   · Cañón: tren de vapor sobre su puente, diligencia y buitres en círculo.
   · Nieve: trineo de perros y patinadores en el lago helado.
   · Isla: lava en el volcán, tortugas en la playa y un barco pirata.
   · Parque: colas en los puestos, el trenecito y la mascota saludando.
   · Puerto: el contenedor que sube y baja de la grúa, un barco que entra y
     carretillas que van y vienen.
   Todo fuera de la pista (con el test de sitio libre) e instanciado.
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
const vcm = (side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ vertexColors: true, side });
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const firstOf = (T, pc) => { for (let i = 0; i < T.n; i++) if (T.piece[i] === pc) return i; return 0; };

/** Una malla instanciada con sus posiciones fijas */
function inst(group, g, list, { shadow = true, side } = {}) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(g, vcm(side), list.length);
  list.forEach((m, k) => im.setMatrixAt(k, m)); im.computeBoundingSphere(); im.castShadow = shadow; group.add(im); return im;
}
/** Una malla instanciada que se mueve (sus matrices cambian cada fotograma) */
function moving(group, g, n, side) { const im = new THREE.InstancedMesh(g, vcm(side), n); im.frustumCulled = false; im.castShadow = false; group.add(im); return im; }

/** Un radio para una vuelta en elipse (rx = r, rz = r·k) alrededor de (cx, cz) que no pise nunca la pista; null si no hay */
function loopR(clear, cx, cz, r0, k, m = 6) {
  for (const f of [1, 1.15, 1.3, 1.5, 1.75, 2, 0.85, 0.7, 0.55]) { const r = r0 * f; let ok = true;
    for (let q = 0; q < 96 && ok; q++) { const a = q / 96 * Math.PI * 2; if (!clear(cx + Math.cos(a) * r, cz + Math.sin(a) * r * k, m)) ok = false; }
    if (ok) return r; }
  return null;
}
export function dressLive({ group, def, T, heightAt, clear, water = null, night = false, scan = group }) {
  const ticks = [], th = def.theme;
  const P = particles(500); group.add(P.obj); P.mat.uniforms.uH.value = 700;
  let lastT = null, DT = 0;
  ticks.push(t => { DT = lastT == null ? 0 : Math.max(0, Math.min(0.05, t - lastT)); lastT = t; P.update(DT); });
  // un sitio libre a d metros del borde de la pista, cerca de la muestra i
  const at = (i, d, sg) => { const j = wrapI(T, i), W = T.hw[j] + T.edge[j] + d; return [T.x[j] - T.tz[j] * sg * W, T.z[j] + T.tx[j] * sg * W, j]; };
  const find = (i0, dMin, dMax, r, seed, test = () => true) => {
    for (let k = 0; k < 24; k++) { const i = i0 + Math.floor(hash(seed, k) * 60), sg = hash(k, seed) > 0.5 ? 1 : -1, [x, z] = at(i, dMin + hash(seed + k, 5) * (dMax - dMin), sg);
      const h = heightAt(x, z); if (clear(x, z, r) && (water == null || h > water + 0.6) && test(x, z, h)) return [x, h, z, i]; }
    return null;
  };
  let cx = 0, cz = 0; for (let i = 0; i < T.n; i++) { cx += T.x[i]; cz += T.z[i]; } cx /= T.n; cz /= T.n;

  // ── en todos: comisarios con bandera que se agita ──
  {
    const posts = [];
    for (let i = 20; i < T.n; i += 70) { const sg = T.curv[i] * (T.scurv ? Math.sign(T.scurv[i]) || 1 : 1) > 0 ? -1 : 1, [x, z, j] = at(i, 2.4, sg); if (clear(x, z, 1)) posts.push([x, heightAt(x, z), z, Math.atan2(T.tz[j], T.tx[j])]); }
    if (posts.length) {
      inst(group, merge([[cyl(0.16, 0.2, 0.9, 8), "#f08a2a", M(0, 1.15, 0), true], [sph(0.15), "#e8c4a0", M(0, 1.75, 0), true], [sph(0.16, 8, 4), "#f6f3ea", M(0, 1.8, 0), true],
        [cyl(0.07, 0.06, 0.75, 5), "#2b2c34", M(0.08, 0.37, 0)], [cyl(0.07, 0.06, 0.75, 5), "#2b2c34", M(-0.08, 0.37, 0)]]), posts.map(([x, y, z, r]) => M(x, y, z, 0, -r, 0)));
      const flagG = merge([[cyl(0.02, 0.02, 1.3, 4), "#dddddd", M(0, 0.65, 0)], [box(0.02, 0.5, 0.75), "#f2c230", M(0, 1.05, 0.38)]]);
      const fl = moving(group, flagG, posts.length);
      ticks.push(t => { posts.forEach(([x, y, z, r], k) => fl.setMatrixAt(k, M(x, y + 1.35, z, Math.sin(t * 5 + k) * 0.9, -r, 0))); fl.instanceMatrix.needsUpdate = true; });
    }
  }
  // ── aficionados con banderines junto a la valla (grupitos) ──
  {
    const fans = [], COLS = ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230", "#e86aa8", "#8e5bc4"];
    for (let i = 45; i < T.n; i += 95) { const sg = hash(i, 4) > 0.5 ? 1 : -1; for (let q = 0; q < 4; q++) { const [x, z, j] = at(i + q * 2, 3.2 + hash(i, q) * 1.5, sg); if (clear(x, z, 0.6)) fans.push([x, heightAt(x, z), z, Math.atan2(T.tz[j], T.tx[j]) + (sg > 0 ? -Math.PI / 2 : Math.PI / 2), COLS[(i + q) % COLS.length]]); } }
    if (fans.length) {
      scatter(group, "person", fans.map(([x, y, z, r, c]) => [x, y, z, r, 1, c]), { shadow: false, keepOrder: true });
      const fl = moving(group, merge([[cyl(0.015, 0.015, 0.9, 4), "#dddddd", M(0, 0.45, 0)], [box(0.02, 0.32, 0.5), "#ffffff", M(0, 0.75, 0.25)]]), fans.length);
      fans.forEach(([, , , , c], k) => fl.setColorAt(k, new THREE.Color(c)));
      ticks.push(t => { fans.forEach(([x, y, z, r], k) => { const fx = Math.cos(r), fz = -Math.sin(r); fl.setMatrixAt(k, M(x + fz * 0.3, y + 1.3, z - fx * 0.3, Math.sin(t * 6 + k * 1.3) * 0.7, -r, 0)); }); fl.instanceMatrix.needsUpdate = true; });
    }
  }
  // ── muros de neumáticos fuera de las curvas cerradas ──
  {
    const ty = [];
    for (let i = 0; i < T.n; i += 3) {
      if (T.curv[i] < 0.02) continue;
      const out = T.scurv ? -(Math.sign(T.scurv[i]) || 1) : 1, [x, z] = at(i, 1.4, out);
      if (clear(x, z, 0.5) && !ty.some(p => (p[0] - x) ** 2 + (p[2] - z) ** 2 < 1.4)) ty.push([x, heightAt(x, z), z, hash(i, 1) * 6, 1, ["#d94a3a", "#ffffff", "#2f7fbf", "#f2c230"][Math.floor(i / 3) % 4]]);
    }
    scatter(group, "tyres", ty, { keepOrder: true });
  }
  // ── el dirigible: da vueltas despacio sobre el circuito ──
  {
    const blimpG = merge([[sph(1, 18, 12), "#f6f3ea", M(0, 0, 0, 0, 0, 0, 9, 2.6, 2.6), true], [box(2.4, 0.8, 1), "#3a3f4a", M(0, -2.7, 0)],
      [box(2, 2, 0.12), "#d94a3a", M(-8.5, 0, 0)], [box(2, 0.12, 2), "#d94a3a", M(-8.5, 0, 0)], [box(9, 1.2, 0.05), "#d94a3a", M(0, 0, 2.6)], [box(9, 1.2, 0.05), "#d94a3a", M(0, 0, -2.6)]]);
    const b = moving(group, blimpG, 1);
    const R0 = 0.35 * Math.max(...Array.from({ length: 40 }, (_, k) => Math.hypot(T.x[Math.floor(k * T.n / 40)] - cx, T.z[Math.floor(k * T.n / 40)] - cz))) + 60, Y = heightAt(cx, cz) + 95;
    let glow = null;
    if (night) { const gm = new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.6 }); glow = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.3, 5.3), gm); glow.frustumCulled = false; group.add(glow); }
    ticks.push(t => { const a = t * 0.025, x = cx + Math.cos(a) * R0, z = cz + Math.sin(a) * R0, m = M(x, Y + Math.sin(t * 0.3) * 2, z, 0, -a - Math.PI / 2, 0); b.setMatrixAt(0, m); b.instanceMatrix.needsUpdate = true; if (glow) glow.matrix.copy(m), glow.matrixAutoUpdate = false; });
  }

  // ── Costa ──
  if (th === "coast") {
    // barcas de pesca que se mecen
    const boats = [];
    for (let k = 0; k < 400 && boats.length < 9; k++) { const x = cx + (hash(k, 1) - 0.5) * 1400, z = cz + (hash(1, k) - 0.5) * 1400; if (water != null && heightAt(x, z) < water - 2.5) boats.push([x, z, hash(k, 3) * 6]); }
    if (boats.length && water != null) {
      const g = merge([[sph(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), "#f4f2ea", M(0, 0.5, 0, 0, 0, 0, 2.6, 0.7, 0.95), true], [box(4.2, 0.1, 1.5), "#b88a5a", M(0, 0.52, 0)], [box(1.2, 1.1, 1.2), "#2f7fbf", M(-0.6, 1.1, 0)], [cyl(0.05, 0.05, 3.2, 5), "#dddddd", M(0.8, 2.1, 0)], [box(0.9, 0.5, 0.03), "#d94a3a", M(1.25, 3.1, 0)]]);
      const im = moving(group, g, boats.length);
      ticks.push(t => { boats.forEach(([x, z, r], k) => im.setMatrixAt(k, M(x, water + Math.sin(t * 0.8 + k) * 0.18, z, Math.sin(t * 0.9 + k) * 0.06, r, Math.sin(t * 0.7 + k * 2) * 0.05))); im.instanceMatrix.needsUpdate = true; });
    }
    // el faro con su haz que gira
    const lh = find(Math.floor(T.n * 0.6), 40, 120, 6, 11, (x, z, h) => water == null || h < water + 6);
    if (lh) {
      const [x, y, z] = lh;
      inst(group, merge([[cyl(1.6, 2.2, 14, 14), "#f6f3ea", M(0, 7, 0), true], [cyl(1.65, 1.95, 2, 14), "#d94a3a", M(0, 4, 0)], [cyl(1.65, 1.75, 2, 14), "#d94a3a", M(0, 10, 0)], [cyl(1.3, 1.3, 1.6, 10), "#ffe8a0", M(0, 14.8, 0)], [new THREE.ConeGeometry(1.7, 1.6, 12), "#d94a3a", M(0, 16.4, 0)], [cyl(2.2, 2.2, 0.3, 14), "#3a3f4a", M(0, 14, 0)]]), [M(x, y - 0.2, z)]);
      const beamM = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: night ? 0.35 : 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const bg = new THREE.ConeGeometry(4, 60, 12, 1, true); bg.translate(0, -30, 0); bg.rotateZ(Math.PI / 2);
      const beam = new THREE.Mesh(bg, beamM); beam.position.set(x, y + 14.8, z); beam.name = "haz"; beam.frustumCulled = false; group.add(beam);
      ticks.push(t => { beam.rotation.y = t * 0.6; });
    }
    // chiringuito: quiosco con mesas y sombrillas en la arena
    const ch = find(Math.floor(T.n * 0.25), 14, 40, 7, 12, (x, z, h) => water == null || h < water + 3);
    if (ch) { const [x, y, z] = ch; scatter(group, "kiosk", [[x, y, z, 0, 1, "#3fa0d8"]], { keepOrder: true }); const tb = []; for (let q = 0; q < 5; q++) { const a = q * 1.25, px = x + Math.cos(a) * 5, pz = z + Math.sin(a) * 5; if (clear(px, pz, 1)) tb.push([px, heightAt(px, pz), pz, a, 1, ["#e8405a", "#f2c230", "#3fa0d8"][q % 3]]); } scatter(group, "cafe", tb, { keepOrder: true }); }
    // gaviotas volando en círculo sobre la orilla
    for (let k = 0; k < 6; k++) { const b = bird({ body: 0xf4f4f2, wing: 0xe8eaec, tip: 0x3a3d42, span: 0.8, len: 0.5 }); group.add(b); const r = 30 + k * 12, a0 = k, y0 = 20 + (k % 3) * 5, ox = cx + (hash(k, 2) - 0.5) * 300, oz = cz + (hash(2, k) - 0.5) * 300;
      ticks.push(t => { const a = a0 + t * (0.3 + k * 0.03); b.position.set(ox + Math.cos(a) * r, heightAt(ox, oz) + y0, oz + Math.sin(a) * r); b.rotation.set(0, -a - Math.PI, 0.3); if (b.userData.flap) b.userData.flap(Math.sin(t * 4 + k) * 0.6); }); }
  }

  // ── Bosque ──
  if (th === "forest") {
    // corros de setas gigantes
    const sh = [];
    for (let k = 0; k < 6; k++) { const s = find(Math.floor(T.n * k / 6), 8, 30, 3, 20 + k); if (s) for (let q = 0; q < 4; q++) sh.push([s[0] + Math.cos(q * 1.6) * 1.8, s[1], s[2] + Math.sin(q * 1.6) * 1.8, 0.8 + hash(k, q) * 0.9]); }
    inst(group, merge([[cyl(0.35, 0.45, 1.8, 10), "#f2efe6", M(0, 0.9, 0), true], [sph(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#d8332a", M(0, 1.7, 0, 0, 0, 0, 1, 0.65, 1), true],
      ...[[0.5, 0.3], [-0.4, 0.5], [0.1, -0.6], [-0.6, -0.2], [0.6, -0.4]].map(([a, b]) => [sph(0.16, 6, 4), "#ffffff", M(a, 2.25 - Math.hypot(a, b) * 0.35, b)])]), sh.map(([x, y, z, s]) => M(x, y - 0.1, z, 0, s * 3, 0, s, s, s)));
    // el leñador: cabaña, montón de leña y él partiendo troncos
    const wc = find(Math.floor(T.n * 0.45), 18, 45, 8, 31);
    if (wc) {
      const [x, y, z] = wc;
      scatter(group, "cabin", [[x, y, z, 0.6, 1]], { keepOrder: true }); scatter(group, "logPile", [[x + 6, heightAt(x + 6, z + 3), z + 3, 0.3, 1]], { keepOrder: true });
      scatter(group, "person", [[x + 4, heightAt(x + 4, z + 6), z + 6, 1.2, 1, "#c0392b"]], { keepOrder: true });
      const axe = moving(group, merge([[cyl(0.03, 0.03, 0.9, 5), "#8a6040", M(0, 0.45, 0)], [box(0.05, 0.22, 0.3), "#9aa0a6", M(0, 0.85, 0.12)]]), 1);
      inst(group, merge([[cyl(0.4, 0.4, 0.6, 10), "#a07850", M(0, 0.3, 0)]]), [M(x + 4.6, heightAt(x + 4.6, z + 6.5), z + 6.5)]);
      ticks.push(t => { const s = Math.max(0, Math.sin(t * 2.2)); axe.setMatrixAt(0, M(x + 4.2, heightAt(x + 4, z + 6) + 1.25, z + 6.3, 0, -1.2, -0.4 + s * 1.8)); axe.instanceMatrix.needsUpdate = true; });
    }
    // un camión maderero aparcado en un claro
    const tr = find(Math.floor(T.n * 0.8), 12, 30, 7, 33);
    if (tr) { const [x, y, z, i] = tr; const logs = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) logs.push([cyl(0.35, 0.35, 6.5, 8).rotateZ(Math.PI / 2), "#8a6040", M(-1.6, 1.9 + r * 0.6, -0.9 + c * 0.6 + r * 0.3)]);
      inst(group, merge([[box(2.2, 1.9, 2.3), "#2f7fbf", M(2.6, 1.5, 0), true], [box(1.0, 0.9, 2.1), "#9ad0f0", M(3.3, 2.0, 0)], [box(8, 0.35, 2.3), "#3a3f4a", M(-0.6, 0.9, 0)], ...logs,
        ...[[2.8, 1.1], [2.8, -1.1], [-2, 1.1], [-2, -1.1], [-3.4, 1.1], [-3.4, -1.1]].map(([a, b]) => [cyl(0.5, 0.5, 0.4, 12).rotateX(Math.PI / 2), "#24252c", M(a, 0.5, b)])]), [M(x, y, z, 0, -Math.atan2(T.tz[i], T.tx[i]), 0)]); }
  }

  // ── Ciudad ──
  if (th === "city") {
    const fo = find(Math.floor(T.n * 0.3), 8, 22, 5, 41);
    if (fo) {
      const [x, y, z] = fo;
      inst(group, merge([[cyl(3, 3.2, 0.7, 20), "#c9c0ae", M(0, 0.35, 0), true], [cyl(2.7, 2.7, 0.1, 20), "#3a8ac0", M(0, 0.6, 0)], [cyl(0.4, 0.6, 1.6, 10), "#c9c0ae", M(0, 1.3, 0)], [cyl(1.1, 0.5, 0.3, 14), "#c9c0ae", M(0, 2.1, 0)]]), [M(x, y, z)]);
      let a = 0; ticks.push(t => { a += DT * 40; while (a >= 1) { a -= 1; const an = Math.random() * 6.28; P.emit(x, y + 2.3, z, Math.cos(an) * 1.2, 4.5 + Math.random(), Math.sin(an) * 1.2, 1.1, 0.25, 0.4, 0.75, "#cfeaff", 9.8); } });
      const tb = []; for (let q = 0; q < 6; q++) { const an = q * 1.05, px = x + Math.cos(an) * 6.5, pz = z + Math.sin(an) * 6.5; if (clear(px, pz, 1)) tb.push([px, heightAt(px, pz), pz, an, 1, ["#d94a3a", "#2f7fbf", "#3aa35b"][q % 3]]); }
      scatter(group, "cafe", tb, { keepOrder: true });
    }
    const ki = find(Math.floor(T.n * 0.65), 6, 16, 3, 42); if (ki) scatter(group, "kiosk", [[ki[0], ki[1], ki[2], 0, 1, "#3aa35b"]], { keepOrder: true });
    const tm = find(Math.floor(T.n * 0.5), 9, 20, 9, 43);
    if (tm) { const [x, y, z, i] = tm; inst(group, merge([[box(14, 2.8, 2.6), "#f2c230", M(0, 1.9, 0), true], [box(14.1, 0.9, 2.7), "#d8332a", M(0, 0.85, 0)], [box(12.5, 1.1, 2.65), "#2b3a4e", M(0, 2.3, 0)], [box(3, 0.2, 0.2), "#3a3f4a", M(0, 4.2, 0)], [cyl(0.03, 0.03, 1.2, 4), "#3a3f4a", M(0, 3.7, 0, 0, 0, 0.5)]]), [M(x, y, z, 0, -Math.atan2(T.tz[i], T.tx[i]), 0)]); }
  }

  // ── Cañón ──
  if (th === "canyon") {
    // el tren de vapor: va y viene por una vía lejana, con su humo
    const R0 = loopR(clear, cx, cz, 380, 0.8, 8), RS = loopR(clear, cx, cz, 260, 0.7, 5), ty = heightAt(cx, cz);   // vueltas que nunca cruzan la pista
    const train = moving(group, merge([[cyl(1.1, 1.1, 5, 12).rotateZ(Math.PI / 2), "#2b2c30", M(1.5, 2.2, 0), true], [box(2.4, 3.2, 2.4), "#2b2c30", M(-1.8, 2.4, 0)], [cyl(0.35, 0.5, 1.4, 8), "#2b2c30", M(3.3, 3.7, 0)], [box(0.6, 0.4, 2.6), "#d8332a", M(4.2, 1.0, 0)],
      ...[[2.8], [1.2], [-0.4], [-2]].map(([a]) => [cyl(0.75, 0.75, 0.3, 12).rotateX(Math.PI / 2), "#d8332a", M(a, 0.75, 1.25)]), ...[[2.8], [1.2], [-0.4], [-2]].map(([a]) => [cyl(0.75, 0.75, 0.3, 12).rotateX(Math.PI / 2), "#d8332a", M(a, 0.75, -1.25)]),
      [box(5, 2.6, 2.4), "#8a5d3b", M(-6.5, 2, 0)], [box(5, 2.6, 2.4), "#8a5d3b", M(-12, 2, 0)]]), 1);
    let pa = 0;
    ticks.push(t => { if (!R0) { train.visible = false; return; } const a = t * 0.06, x = cx + Math.cos(a) * R0, z = cz + Math.sin(a) * R0 * 0.8, y = Math.max(heightAt(x, z), ty) + 0.2;
      train.setMatrixAt(0, M(x, y, z, 0, -Math.atan2(Math.cos(a) * 0.8, -Math.sin(a)), 0)); train.instanceMatrix.needsUpdate = true;
      pa += DT * 10; while (pa >= 1) { pa -= 1; const hx = x + (-Math.sin(a)) * 3.3, hz = z + Math.cos(a) * 0.8 * 3.3; P.emit(hx, y + 4.6, hz, Math.random() - 0.5, 2.5, Math.random() - 0.5, 4, 1.2, 5, 0.6, "#e8e2da"); } });
    // diligencia por un camino
    const st = moving(group, merge([[box(3, 1.6, 1.6), "#8a3a2a", M(0, 1.6, 0), true], [box(3.1, 0.15, 1.7), "#f2c230", M(0, 2.45, 0)], [cyl(0.55, 0.55, 0.12, 12).rotateX(Math.PI / 2), "#5d4433", M(1, 0.55, 0.85)], [cyl(0.55, 0.55, 0.12, 12).rotateX(Math.PI / 2), "#5d4433", M(1, 0.55, -0.85)], [cyl(0.7, 0.7, 0.12, 12).rotateX(Math.PI / 2), "#5d4433", M(-1, 0.7, 0.85)], [cyl(0.7, 0.7, 0.12, 12).rotateX(Math.PI / 2), "#5d4433", M(-1, 0.7, -0.85)],
      [sph(0.5, 8, 6), "#6a4a30", M(3.6, 1.3, 0.4, 0, 0, 0, 1.6, 0.8, 0.7)], [sph(0.5, 8, 6), "#4a3220", M(3.6, 1.3, -0.4, 0, 0, 0, 1.6, 0.8, 0.7)]]), 1);
    ticks.push(t => { if (!RS) { st.visible = false; return; } const a = -t * 0.05 + 2, R = RS, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R * 0.7; st.setMatrixAt(0, M(x, heightAt(x, z) + Math.abs(Math.sin(t * 6)) * 0.08, z, 0, -Math.atan2(-Math.cos(a) * 0.7, Math.sin(a)), 0)); st.instanceMatrix.needsUpdate = true; });
    // buitres en círculo
    for (let k = 0; k < 5; k++) { const b = bird({ body: 0x2b2420, wing: 0x3a302a, tip: 0x1a1410, span: 1.6, len: 0.8 }); group.add(b); const r = 25 + k * 6, ox = cx + (hash(k, 7) - 0.5) * 200, oz = cz + (hash(7, k) - 0.5) * 200, y0 = 45 + k * 3;
      ticks.push(t => { const a = k + t * 0.18; b.position.set(ox + Math.cos(a) * r, heightAt(ox, oz) + y0, oz + Math.sin(a) * r); b.rotation.set(0, -a - Math.PI, 0.45); if (b.userData.flap) b.userData.flap(0.15); }); }
  }

  // ── Nieve ──
  if (th === "snow") {
    // trineo de perros dando la vuelta a un prado
    const sl = find(Math.floor(T.n * 0.3), 30, 60, 12, 51);
    if (sl) {
      const [ox, , oz] = sl;
      const dog = (dx, dz) => [[sph(0.3, 8, 6), "#9aa0a6", M(dx, 0.5, dz, 0, 0, 0, 1.6, 0.8, 0.8)], [sph(0.2, 8, 6), "#f2f2f2", M(dx + 0.45, 0.65, dz)], [cyl(0.04, 0.04, 0.35, 4), "#6a6e74", M(dx + 0.25, 0.18, dz + 0.1)], [cyl(0.04, 0.04, 0.35, 4), "#6a6e74", M(dx - 0.25, 0.18, dz - 0.1)]];
      const parts = [[box(2.2, 0.15, 0.9), "#8a5d3b", M(0, 0.4, 0)], [box(0.1, 0.9, 0.9), "#8a5d3b", M(-1.05, 0.85, 0)], [box(2.6, 0.05, 0.08), "#3a3f4a", M(0.1, 0.05, 0.4)], [box(2.6, 0.05, 0.08), "#3a3f4a", M(0.1, 0.05, -0.4)], [sph(0.16), "#e8c4a0", M(-0.9, 1.75, 0)], [cyl(0.22, 0.26, 0.7, 8), "#d8332a", M(-0.9, 1.3, 0)]];
      const g = merge(parts.concat([0, 1, 2].flatMap(r => [-1, 1].flatMap(s => dog(2 + r * 1.3, s * 0.45))), [[box(4, 0.03, 0.03), "#6a4a30", M(2.4, 0.5, 0)]]));
      const sled = moving(group, g, 1);
      ticks.push(t => { const a = t * 0.22, R = 18, x = ox + Math.cos(a) * R, z = oz + Math.sin(a) * R; sled.setMatrixAt(0, M(x, heightAt(x, z), z, 0, -(a + Math.PI / 2), 0)); sled.instanceMatrix.needsUpdate = true; if (Math.random() < 0.5) P.emit(x, heightAt(x, z) + 0.1, z, 0, 0.5, 0, 0.8, 0.4, 1.2, 0.5, "#ffffff"); });
    }
    // patinadores en el lago helado
    if (T.lakePos) { const [lx, lz] = T.lakePos, ly = heightAt(lx, lz) + 0.3;
      const N = 7, sk = moving(group, merge([[sph(0.16), "#e8c4a0", M(0, 1.55, 0)], [sph(0.17, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), "#d8332a", M(0, 1.6, 0)], [cyl(0.2, 0.25, 0.7, 8), "#ffffff", M(0, 1.05, 0)], [cyl(0.07, 0.06, 0.7, 5), "#2b2c30", M(0, 0.4, 0.1, 0.3, 0, 0)], [cyl(0.07, 0.06, 0.7, 5), "#2b2c30", M(0, 0.4, -0.1, -0.3, 0, 0)], [box(0.5, 0.05, 0.06), "#cfd6dc", M(0.05, 0.03, 0.2)], [box(0.5, 0.05, 0.06), "#cfd6dc", M(0.05, 0.03, -0.2)]]), N);
      ticks.push(t => { for (let k = 0; k < N; k++) { const r = 10 + (k % 3) * 9, w = (k % 2 ? 0.35 : -0.28), a = k + t * w; sk.setMatrixAt(k, M(lx + Math.cos(a) * r * 1.1, ly, lz + Math.sin(a) * r * 0.7, 0, -(a + Math.sign(w) * Math.PI / 2), Math.sin(t * 3 + k) * 0.15)); } sk.instanceMatrix.needsUpdate = true; }); }
  }

  // ── Isla ──
  if (th === "tropic") {
    // la lava del volcán (al fondo): ríos que brillan y la boca encendida
    { const VX = -1100, VZ = -900, glow = [];
      const g = new THREE.BufferGeometry(), pts = [], cols = [];
      for (let r = 0; r < 5; r++) { const a = r * 1.3 + 0.4; for (let k = 0; k < 18; k++) { const f = k / 18; pts.push(VX + Math.cos(a + Math.sin(f * 5) * 0.1) * (20 + f * 300), 690 - f * 520, VZ + Math.sin(a + Math.sin(f * 5) * 0.1) * (20 + f * 300)); cols.push(1, 0.35 + f * 0.2, 0.05); } }
      pts.push(VX, 705, VZ); cols.push(1, 0.6, 0.15);
      g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      const m = new THREE.PointsMaterial({ size: 46, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const p = new THREE.Points(g, m); p.frustumCulled = false; group.add(p); void glow;
      ticks.push(t => { m.opacity = 0.7 + 0.2 * Math.sin(t * 1.5); }); }
    // tortugas en la playa
    const tu = []; for (let k = 0; k < 300 && tu.length < 10; k++) { const x = cx + (hash(k, 9) - 0.5) * 900, z = cz + (hash(9, k) - 0.5) * 900, h = heightAt(x, z); if (water != null && h > water + 0.2 && h < water + 1.6 && clear(x, z, 1)) tu.push([x, h, z, hash(k, 2) * 6]); }
    const tim = inst(group, merge([[sph(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), "#5a7a3a", M(0, 0.1, 0, 0, 0, 0, 1.2, 0.7, 1), true], [sph(0.2, 8, 6), "#8aa060", M(0.8, 0.2, 0)], ...[[0.4, 0.5], [0.4, -0.5], [-0.4, 0.5], [-0.4, -0.5]].map(([a, b]) => [box(0.35, 0.08, 0.2), "#8aa060", M(a, 0.1, b, 0, b > 0 ? 0.5 : -0.5, 0)])]), tu.map(([x, y, z, r]) => M(x, y, z, 0, r, 0)));
    if (tim) ticks.push(t => { tu.forEach(([x, y, z, r], k) => { const d = (t * 0.08 + k) % 6; tim.setMatrixAt(k, M(x + Math.cos(r) * d, heightAt(x + Math.cos(r) * d, z - Math.sin(r) * d), z - Math.sin(r) * d, 0, r, 0)); }); tim.instanceMatrix.needsUpdate = true; });
    // el barco pirata fondeado
    if (water != null) { let pos = null; for (let k = 0; k < 400 && !pos; k++) { const x = cx + (hash(k, 4) - 0.5) * 1300, z = cz + (hash(4, k) - 0.5) * 1300; if (heightAt(x, z) < water - 6 && Math.hypot(x - cx, z - cz) > 250) pos = [x, z]; }
      if (pos) { const sail = (y, w) => [box(0.15, w * 0.8, w), "#f2ead6", M(0, y, 0)];
        const ship = moving(group, merge([[sph(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), "#5a3a24", M(0, 1.6, 0, 0, 0, 0, 9, 2.4, 3), true], [box(17, 0.3, 5.6), "#8a5d3b", M(0, 1.6, 0)], [box(4, 2.2, 5.4), "#5a3a24", M(-6.5, 2.8, 0)],
          [cyl(0.25, 0.3, 16, 8), "#5a3a24", M(2, 9.6, 0)], [cyl(0.22, 0.26, 13, 8), "#5a3a24", M(-3.5, 8, 0)], sail(9, 7), sail(14, 5), sail(7.5, 6).map((v, i) => (i === 2 ? M(-3.5, 7.5, 0) : v)), [box(0.05, 1.2, 1.8), "#1c1c1e", M(2, 17.8, 0.9)]]), 1);
        ticks.push(t => { ship.setMatrixAt(0, M(pos[0], water - 0.4 + Math.sin(t * 0.5) * 0.3, pos[1], Math.sin(t * 0.4) * 0.03, 0.8, Math.sin(t * 0.55) * 0.04)); ship.instanceMatrix.needsUpdate = true; }); } }
  }

  // ── Parque ──
  if (th === "park") {
    // colas de gente delante de los puestos (los puestos ya están: busca los suyos)
    const q = []; scan.traverse(o => { if (!o.isInstancedMesh || !/^(stall|kiosk)$/.test(o.name)) return; const m = new THREE.Matrix4(), v = new THREE.Vector3(), qq = new THREE.Quaternion(), s = new THREE.Vector3();
      for (let k = 0; k < Math.min(o.count, 10); k++) { o.getMatrixAt(k, m); m.decompose(v, qq, s); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(qq); for (let p = 0; p < 4; p++) { const x = v.x + f.x * (2.2 + p * 0.9), z = v.z + f.z * (2.2 + p * 0.9); if (clear(x, z, 0.4)) q.push([x, heightAt(x, z), z, Math.atan2(f.x, f.z) + Math.PI, 0.85 + hash(k, p) * 0.3, ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230", "#e86aa8"][(k + p) % 5]]); } } });
    if (q.length) scatter(group, "person", q, { shadow: false, keepOrder: true });
    // el trenecito dando vueltas
    const tp = find(Math.floor(T.n * 0.55), 25, 50, 14, 61);
    if (tp) { const [ox, , oz] = tp, N = 4, COLS = ["#d8332a", "#2f7fbf", "#f2c230", "#3aa35b"];
      const car = moving(group, merge([[box(2.2, 1, 1.3), "#ffffff", M(0, 0.9, 0), true], [cyl(0.3, 0.3, 0.15, 10).rotateX(Math.PI / 2), "#2b2c30", M(0.7, 0.3, 0.68)], [cyl(0.3, 0.3, 0.15, 10).rotateX(Math.PI / 2), "#2b2c30", M(-0.7, 0.3, 0.68)], [cyl(0.3, 0.3, 0.15, 10).rotateX(Math.PI / 2), "#2b2c30", M(0.7, 0.3, -0.68)], [cyl(0.3, 0.3, 0.15, 10).rotateX(Math.PI / 2), "#2b2c30", M(-0.7, 0.3, -0.68)], [cyl(0.05, 0.05, 1, 4), "#dddddd", M(0.9, 1.9, 0.55)], [cyl(0.05, 0.05, 1, 4), "#dddddd", M(-0.9, 1.9, 0.55)], [box(2.3, 0.1, 1.4), "#ffffff", M(0, 2.4, 0)]]), N);
      COLS.forEach((c, k) => car.setColorAt(k, new THREE.Color(c)));
      ticks.push(t => { for (let k = 0; k < N; k++) { const a = t * 0.25 - k * 0.2, x = ox + Math.cos(a) * 11, z = oz + Math.sin(a) * 7; car.setMatrixAt(k, M(x, heightAt(x, z), z, 0, -Math.atan2(Math.cos(a) * 7, -Math.sin(a) * 11), 0)); } car.instanceMatrix.needsUpdate = true; }); }
    // la mascota (un oso gigante) saludando junto a la entrada
    const ms = find(0, 4, 9, 2, 62);
    if (ms) { const [x, y, z, i] = ms, face = -Math.atan2(T.tz[i], T.tx[i]) + Math.PI / 2;
      inst(group, merge([[sph(0.9, 12, 10), "#b5793a", M(0, 1.5, 0, 0, 0, 0, 1, 1.25, 0.9), true], [sph(0.65, 12, 10), "#b5793a", M(0, 3.0, 0), true], [sph(0.22, 8, 6), "#b5793a", M(0.45, 3.5, 0), true], [sph(0.22, 8, 6), "#b5793a", M(-0.45, 3.5, 0), true],
        [sph(0.28, 8, 6), "#f2d8b0", M(0, 2.85, 0.5)], [sph(0.08, 6, 4), "#1c1c1e", M(0, 2.95, 0.75)], [sph(0.07, 6, 4), "#1c1c1e", M(0.22, 3.15, 0.55)], [sph(0.07, 6, 4), "#1c1c1e", M(-0.22, 3.15, 0.55)], [sph(0.5, 10, 8), "#f2d8b0", M(0, 1.5, 0.6, 0, 0, 0, 1, 1.2, 0.4)],
        [cyl(0.25, 0.25, 0.8, 8), "#b5793a", M(0.35, 0.4, 0)], [cyl(0.25, 0.25, 0.8, 8), "#b5793a", M(-0.35, 0.4, 0)], [cyl(0.2, 0.2, 0.9, 8), "#b5793a", M(-0.95, 1.6, 0, 0, 0, -0.4)], [box(1.2, 0.3, 0.1), "#d8332a", M(0, 2.4, 0.62)]]), [M(x, y, z, 0, face, 0)]);
      const arm = moving(group, merge([[cyl(0.2, 0.2, 0.9, 8), "#b5793a", M(0, 0.45, 0)], [sph(0.24, 8, 6), "#b5793a", M(0, 0.95, 0)]]), 1);
      ticks.push(t => { const o = new THREE.Vector3(0.95, 2.1, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), face); arm.setMatrixAt(0, M(x + o.x, y + o.y, z + o.z, 0, face, -0.3 + Math.sin(t * 4) * 0.5)); arm.instanceMatrix.needsUpdate = true; }); }
  }

  // ── Puerto ──
  if (th === "port") {
    // el contenedor colgado de una grúa: sube, va y baja
    const cranes = []; for (let z = -60; z <= 340; z += 95) { const x = 292; if (clear(x, z, 6)) cranes.push([x, heightAt(x, z), z]); }
    if (cranes.length) {
      const cg = merge([[box(6, 2.6, 2.4), "#ffffff", M(0, -1.3, 0)], [cyl(0.03, 0.03, 4, 4), "#2b2c30", M(0, 2, 0)]]), ct = moving(group, cg, cranes.length);
      ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230", "#f08a2a"].forEach((c, k) => k < cranes.length && ct.setColorAt(k, new THREE.Color(c)));
      ticks.push(t => { cranes.forEach(([x, y, z], k) => { const u = (t * 0.08 + k * 0.37) % 1, s = u < 0.5 ? u * 2 : 2 - u * 2, lift = Math.min(1, Math.min(s, 1 - s) * 6); ct.setMatrixAt(k, M(x + 10 + s * 40, y + 6 + lift * 16, z, 0, 0, 0)); }); ct.instanceMatrix.needsUpdate = true; });
    }
    // un barco grande que entra y sale del puerto despacio
    if (water != null) { const sg = merge([[box(60, 6, 12), "#2f4a6a", M(0, 2, 0), true], [box(60.2, 1.2, 12.2), "#d94a3a", M(0, -0.6, 0)], [box(10, 9, 11), "#f2efe6", M(-22, 9.5, 0)], [cyl(1.2, 1.2, 5, 10), "#d94a3a", M(-22, 16, 0)],
      ...[0, 1, 2, 3].flatMap(r => [0, 1].map(c => [box(10, 2.5, 5), ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230"][(r + c) % 4], M(-8 + r * 11, 6.3, -2.6 + c * 5.2)]))]);
      const sh = moving(group, sg, 1);
      ticks.push(t => { const u = (t * 0.004) % 1, z = -900 + u * 1700, x = 520; sh.setMatrixAt(0, M(x, water + Math.sin(t * 0.4) * 0.2, z, 0, Math.PI / 2, 0)); sh.instanceMatrix.needsUpdate = true; }); }
    // carretillas que van y vienen por el muelle
    // (van y vienen en paralelo a la pista y solo hasta donde no la tocan)
    const fk = []; for (let k = 0; k < 4; k++) { const s = find(Math.floor(T.n * k / 4), 6, 18, 4, 71 + k); if (!s) continue; const [x, , z, i] = s, a = Math.atan2(T.tz[i], T.tx[i]);
      let amp = 8; while (amp > 0 && !(clear(x + Math.cos(a) * amp, z + Math.sin(a) * amp, 3) && clear(x - Math.cos(a) * amp, z - Math.sin(a) * amp, 3))) amp -= 2; fk.push([x, s[1], z, a, amp]); }
    if (fk.length) {
      const fg = merge([[box(1.8, 1, 1.1), "#f2c230", M(0, 0.7, 0), true], [box(0.1, 2.2, 0.9), "#3a3f4a", M(1, 1.3, 0)], [box(0.9, 0.08, 0.2), "#3a3f4a", M(1.45, 0.3, 0.3)], [box(0.9, 0.08, 0.2), "#3a3f4a", M(1.45, 0.3, -0.3)], [box(1.2, 0.08, 1.1), "#3a3f4a", M(-0.1, 2.1, 0)], [sph(0.15), "#e8c4a0", M(-0.2, 1.7, 0)],
        ...[[0.5, 0.55], [0.5, -0.55], [-0.5, 0.55], [-0.5, -0.55]].map(([a, b]) => [cyl(0.25, 0.25, 0.2, 10).rotateX(Math.PI / 2), "#24252c", M(a, 0.25, b)])]);
      const im = moving(group, fg, fk.length);
      ticks.push(t => { fk.forEach(([x, y, z, a, amp], k) => { const d = Math.sin(t * 0.4 + k * 2) * amp; im.setMatrixAt(k, M(x + Math.cos(a) * d, heightAt(x + Math.cos(a) * d, z + Math.sin(a) * d), z + Math.sin(a) * d, 0, -a + (Math.cos(t * 0.4 + k * 2) < 0 ? Math.PI : 0), 0)); }); im.instanceMatrix.needsUpdate = true; });
    }
  }
  return t => ticks.forEach(f => f(t));
}
