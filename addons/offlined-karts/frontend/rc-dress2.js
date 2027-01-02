/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — el decorado de los cuatro circuitos nuevos
   · Pueblo Nevado: chalets con el tejado blanco, pinos (unos nevados), un
     telesilla con las sillas subiendo, muñecos de nieve, un lago helado.
   · Isla del Volcán: palmeras, matas con flores, cabañas de playa,
     sombrillas, barcas, antorchas, loros y el humo del volcán.
   · Parque de Atracciones: noria girando, montaña rusa con su tren,
     carrusel, carpas, puestos, globos y banderines.
   · Puerto Industrial: pilas de contenedores, grúas pórtico en el muelle,
     barcos atracados, un faro, bolardos y bidones.
   Todo con colores en los vértices y en pocas mallas (las que giran o se
   mueven van aparte).
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { scatter, merge } from "./rc-props.js";
import { particles, bird } from "./rc-life.js";
import { wrapI } from "./rc-track.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
const sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const vcm = (side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ vertexColors: true, side });
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Puntos libres alrededor de la pista: test(x, z, h) → datos o null */
function around(T, heightAt, clear, step, test, pad = 260) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
  const out = [];
  for (let z = z0 - pad; z < z1 + pad; z += step) for (let x = x0 - pad; x < x1 + pad; x += step) {
    const jx = x + (hash(x, z) - 0.5) * step * 1.4, jz = z + (hash(z, x) - 0.5) * step * 1.4;
    if (!clear(jx, jz, 2)) continue;
    const r = test(jx, jz, heightAt(jx, jz)); if (r) out.push([jx, heightAt(jx, jz) - 0.1, jz, ...r]);
  }
  return out;
}
/** Un punto al lado de la pista, a cierta distancia del borde */
const side = (T, i, d) => { const j = wrapI(T, i), W = T.hw[j] + T.edge[j] + d; return [T.x[j] - T.tz[j] * W, T.z[j] + T.tx[j] * W, j]; };
/** El primer sitio libre junto a la pista: prueba esas distancias (− al otro lado) y, si no cabe en ninguna, avanza por el circuito */
function nearFree(T, clear, i0, ds, r) {
  for (let q = 0; q < T.n; q += 12) for (const d of ds) { const p = side(T, i0 + q, d); if (clear(p[0], p[1], r)) return p; }
  return side(T, i0, ds[0]);
}
/** La primera muestra de la pieza marcada con ese nombre en el circuito (def.marks) o, si no lleva marca, la de una fracción del recorrido */
const markOf = (T, k, f) => (T.def && T.def.marks && T.def.marks[k] != null ? firstOf(T, T.def.marks[k]) : Math.floor(T.n * f));
const firstOf = (T, pc) => { for (let i = 0; i < T.n; i++) if (T.piece[i] === pc) return i; return 0; };

// ── Pueblo Nevado ──
export function dressSnow({ group, T, heightAt, clear }) {
  const ticks = [];
  const pines = around(T, heightAt, clear, 15, (x, z, h) => (hash(x * 2, z) > 0.32 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.7, hash(x, z * 3) < 0.4 ? "#d6e2ea" : ["#2f5a40", "#355f44", "#2a503a"][Math.floor(hash(z, z) * 3)]] : null));
  scatter(group, "pine", pines);
  // los chalets: madera oscura y tejado blanco
  const ch = { house1: [], house2: [] }, placed = [];
  for (const [x, y, z, rot] of around(T, heightAt, clear, 22, (x, z) => (hash(x, z * 7) > 0.72 ? [Math.round(hash(z, x) * 4) * Math.PI / 2] : null), 160)) {
    if (!clear(x, z, 9) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 14)) continue;
    placed.push([x, z]); ch[hash(x, z) < 0.5 ? "house1" : "house2"].push([x, y - 0.2, z, rot, 1, "#f2f6fa"]);
  }
  for (const k in ch) scatter(group, k, ch[k]);
  // muñecos de nieve junto a la pista
  const sm = [];
  for (let i = 0; i < T.n; i += 37) { const [x, z] = side(T, i, 4 + hash(i, 1) * 6); if (clear(x, z, 1)) sm.push([x, heightAt(x, z), z, hash(i, 2) * 6]); }
  if (sm.length) {
    const g = merge([[sph(0.8, 12, 10), "#f8fbfd", M(0, 0.7, 0), true], [sph(0.55, 12, 10), "#f8fbfd", M(0, 1.75, 0), true], [sph(0.38, 12, 10), "#f8fbfd", M(0, 2.5, 0), true],
      [new THREE.ConeGeometry(0.08, 0.5, 8).rotateX(Math.PI / 2), "#f08a2a", M(0, 2.5, 0.55)], [cyl(0.32, 0.32, 0.45, 12), "#2b2c30", M(0, 2.95, 0)], [cyl(0.5, 0.5, 0.05, 14), "#2b2c30", M(0, 2.74, 0)],
      [box(0.9, 0.16, 0.14), "#d8332a", M(0, 2.15, 0.15)], [sph(0.05), "#2b2c30", M(-0.13, 2.6, 0.33)], [sph(0.05), "#2b2c30", M(0.13, 2.6, 0.33)], [cyl(0.03, 0.03, 1.1, 5), "#6a4a30", M(0.7, 1.9, 0, 0, 0, 1.0)]]);
    const im = new THREE.InstancedMesh(g, vcm(), sm.length); sm.forEach(([x, y, z, r], k) => im.setMatrixAt(k, M(x, y, z, 0, r, 0))); im.computeBoundingSphere(); im.castShadow = true; group.add(im);
  }
  // el lago helado (a un lado de la recta larga)
  // (un sitio donde quepa entero sin tocar la pista; los patinadores lo buscan en T.lakePos)
  let lake = null; for (let q = 0; q < 60 && !lake; q++) { const i = (markOf(T, "lake", 0.75) + 30 + q * 37) % T.n; for (const d of [70, -70, 90, -90]) { const [x, z] = side(T, i, Math.abs(d) * (d > 0 ? 1 : -1)); if (clear(x, z, 58)) { lake = [x, z]; break; } } }
  if (lake) { const [x, z] = lake; T.lakePos = lake;
    const ice = new THREE.Mesh(new THREE.CircleGeometry(55, 40), new THREE.MeshPhongMaterial({ color: 0xcfe6f4, specular: 0xffffff, shininess: 120 })); ice.material.userData.keep = true;
    ice.rotation.x = -Math.PI / 2; ice.position.set(x, heightAt(x, z) + 0.25, z); ice.scale.set(1, 0.7, 1); group.add(ice); }
  // el telesilla: torres hacia la montaña, el cable y las sillas que suben y bajan
  // (donde todas las torres caigan lejos de la pista)
  let lift = null;
  for (let q = 0; q < 50 && !lift; q++) { const i0 = (markOf(T, "lift", 0.55) + q * 29) % T.n; for (const sg of [1, -1]) { const [ax, az] = side(T, i0, 30 * sg), dx = ax - T.x[i0], dz = az - T.z[i0], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const P = []; for (let k = 0; k <= 8; k++) P.push([ax + ux * k * 45, az + uz * k * 45]); if (P.every(([x, z]) => clear(x, z, 4))) { lift = { ax, az, ux, uz }; break; } } }
  if (lift) { const { ax, az, ux, uz } = lift;
    const pts = []; for (let k = 0; k <= 8; k++) { const x = ax + ux * k * 45, z = az + uz * k * 45; pts.push([x, heightAt(x, z), z]); }
    const parts = [];
    for (const [x, y, z] of pts) { parts.push([cyl(0.35, 0.5, 12, 8), "#5a6270", M(x, y + 6, z)], [box(5, 0.4, 0.4), "#5a6270", M(x, y + 12, z, 0, -Math.atan2(uz, ux) + Math.PI / 2, 0)]); }
    group.add(new THREE.Mesh(merge(parts), vcm()));
    const cab = []; for (let k = 0; k < pts.length - 1; k++) for (const s of [-2.2, 2.2]) { const a = pts[k], b = pts[k + 1], ox = -uz * s, oz = ux * s; cab.push(a[0] + ox, a[1] + 11.8, a[2] + oz, b[0] + ox, b[1] + 11.8, b[2] + oz); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(cab, 3)); group.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0x2b2c30 })));
    const chairG = merge([[box(1.4, 0.12, 0.7), "#d8332a", M(0, -1.6, 0)], [box(1.4, 0.7, 0.1), "#d8332a", M(0, -1.25, -0.32)], [cyl(0.03, 0.03, 1.6, 4), "#2b2c30", M(0, -0.8, 0)]]);
    const NCH = 14, chairs = new THREE.InstancedMesh(chairG, vcm(), NCH); chairs.frustumCulled = false; group.add(chairs);
    const total = (pts.length - 1) * 45;
    ticks.push(t => {
      for (let c = 0; c < NCH; c++) {
        let u = ((t * 3 + c * total * 2 / NCH) % (total * 2)); const up = u < total; if (!up) u = total * 2 - u;
        const k = Math.min(pts.length - 2, Math.floor(u / 45)), f = (u - k * 45) / 45, a = pts[k], b = pts[k + 1], s = up ? 2.2 : -2.2;
        chairs.setMatrixAt(c, M(a[0] + (b[0] - a[0]) * f - uz * s, a[1] + (b[1] - a[1]) * f + 11.8, a[2] + (b[2] - a[2]) * f + ux * s, 0, -Math.atan2(uz, ux) + (up ? 0 : Math.PI), 0));
      }
      chairs.instanceMatrix.needsUpdate = true;
    });
  }
  // farolas del pueblo
  const lamps = []; for (let i = 5; i < T.n; i += 24) { const [x, z, j] = side(T, i, 1.4); if (clear(x, z, 0.3)) lamps.push([x, heightAt(x, z), z, Math.atan2(-T.tz[j], T.tx[j]) + Math.PI / 2 + Math.PI, 1, "#fff2c0"]); }
  scatter(group, "lamp", lamps);
  return t => ticks.forEach(f => f(t));
}

// ── Isla del Volcán ──
export function dressTropic({ group, T, heightAt, clear, water = 0 }) {
  const ticks = [];
  scatter(group, "palm", around(T, heightAt, clear, 14, (x, z, h) => (h > water + 0.8 && hash(x, z * 2) > 0.45 ? [hash(z, x) * 6, 0.85 + hash(x, z) * 0.45, ["#4f9a3a", "#5aa63f", "#3f8a30"][Math.floor(hash(z, x * 3) * 3)]] : null)));
  scatter(group, "bush", around(T, heightAt, clear, 9, (x, z, h) => (h > water + 1.5 && hash(x * 3, z) > 0.55 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.9, hash(x, z * 5) > 0.6 ? ["#e8405a", "#f08a2a", "#e86aa8", "#f2c230"][Math.floor(hash(z, z) * 4)] : "#3f8a30"] : null), 200));
  scatter(group, "rock", around(T, heightAt, clear, 26, (x, z, h) => (hash(x, z * 9) > 0.8 ? [hash(z, x) * 6, 0.7 + hash(x, z) * 1.8, "#6a5a4a"] : null)));
  // la playa: casetas, sombrillas, toallas y barcas en la orilla
  const um = [], tw = [], hut = [], dg = [];
  for (const [x, y, z, r] of around(T, heightAt, clear, 8, (x, z, h) => (h > water + 0.3 && h < water + 2.2 ? [hash(z, x) * 6] : null), 300)) {
    const q = hash(x * 5, z);
    if (q < 0.18) um.push([x, y, z, r, 1, ["#e8405a", "#f2c230", "#3fa0d8", "#ffffff"][Math.floor(hash(x, x) * 4)]]);
    else if (q < 0.3) tw.push([x, y + 0.05, z, r, 1, ["#e8405a", "#3fa0d8", "#f2c230"][Math.floor(hash(z, z) * 3)]]);
    else if (q < 0.33) hut.push([x, y, z, r, 1, "#e8405a"]);
  }
  for (const [x, y, z, r] of around(T, heightAt, clear, 30, (x, z, h) => (h < water - 0.8 && h > water - 4 && hash(x, z) > 0.7 ? [hash(z, x) * 6] : null), 320)) dg.push([x, water - 0.2, z, r, 1, ["#d8332a", "#2f7fbf", "#f2c230"][Math.floor(hash(x, z * 2) * 3)]]);
  scatter(group, "umbrella", um); scatter(group, "towel", tw); scatter(group, "hut", hut); scatter(group, "dinghy", dg);
  // antorchas tiki junto a la pista (con su llama)
  const tk = []; for (let i = 3; i < T.n; i += 18) for (const s of [1, -1]) { const [x, z] = side(T, i, 1.2 * s > 0 ? 1.2 : 1.2); const [x2, z2] = s > 0 ? [x, z] : side(T, i + 9, 1.2); if (clear(x2, z2, 0.2)) tk.push([x2, heightAt(x2, z2), z2]); }
  if (tk.length) {
    const g = merge([[cyl(0.07, 0.1, 2.4, 6), "#8a6040", M(0, 1.2, 0)], [cyl(0.16, 0.12, 0.35, 8), "#6a4a30", M(0, 2.45, 0)]]);
    const im = new THREE.InstancedMesh(g, vcm(), tk.length), fl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.5, 7), new THREE.MeshBasicMaterial({ color: 0xffa030 }), tk.length);
    tk.forEach(([x, y, z], k) => { im.setMatrixAt(k, M(x, y, z)); fl.setMatrixAt(k, M(x, y + 2.85, z)); }); im.computeBoundingSphere(); fl.computeBoundingSphere(); group.add(im, fl);
    ticks.push(t => { for (let k = 0; k < tk.length; k++) { const [x, y, z] = tk[k]; fl.setMatrixAt(k, M(x, y + 2.85, z, 0, t * 3 + k, 0, 1, 0.85 + 0.25 * Math.sin(t * 13 + k * 1.7), 1)); } fl.instanceMatrix.needsUpdate = true; });
  }
  // loros de colores volando en círculo
  const cols = [[0xe8403a, 0x2f7fbf], [0x3aa35b, 0xf2c230], [0x2f7fbf, 0xf2c230]], birds = [];
  let cx = 0, cz = 0; for (let i = 0; i < T.n; i++) { cx += T.x[i]; cz += T.z[i]; } cx /= T.n; cz /= T.n;
  for (let k = 0; k < 7; k++) { const [b, w] = cols[k % 3], p = bird({ body: b, wing: w, tip: 0x2b2c30, span: 0.6, len: 0.45 }); group.add(p); birds.push({ p, r: 40 + k * 9, y: 18 + (k % 3) * 4, w: (k % 2 ? 1 : -1) * (0.25 + k * 0.02), a: k }); }
  ticks.push(t => { for (const b of birds) { const an = b.a + t * b.w; b.p.position.set(cx + Math.cos(an) * b.r, heightAt(cx, cz) + b.y + Math.sin(t + b.a) * 2, cz + Math.sin(an) * b.r); b.p.rotation.set(0, -an - Math.sign(b.w) * Math.PI / 2, 0); b.p.userData.flap(Math.sin(t * 12 + b.a) * 0.6); } });
  // el humo del volcán (allá al fondo): grandes bocanadas grises que suben y se deshacen
  const smoke = particles(160); group.add(smoke.obj); smoke.mat.uniforms.uH.value = 600; smoke.mat.fog = false;
  let lastT = null, acc = 0;
  ticks.push(t => {
    const dt = lastT == null ? 0 : Math.max(0, Math.min(0.05, t - lastT)); lastT = t; acc += dt * 2.5;
    while (acc >= 1) { acc -= 1; smoke.emit(-1100 + (Math.random() - 0.5) * 60, 700, -900 + (Math.random() - 0.5) * 60, 8 + Math.random() * 6, 14 + Math.random() * 6, 3, 14 + Math.random() * 6, 60, 260, 0.55, Math.random() < 0.5 ? "#9a9590" : "#7a7570"); }
    smoke.update(dt);
  });
  return t => ticks.forEach(f => f(t));
}

// ── Parque de Atracciones ──
export function dressPark({ group, T, heightAt, clear }) {
  const ticks = [];
  scatter(group, "maple", around(T, heightAt, clear, 21, (x, z) => (hash(x, z * 2) > 0.52 ? [hash(z, x) * 6, 0.7 + hash(x, z) * 0.3, ["#5f9a3a", "#6fa848", "#4f8a34"][Math.floor(hash(z, x) * 3)]] : null)));
  scatter(group, "bush", around(T, heightAt, clear, 14, (x, z) => (hash(x * 3, z) > 0.66 ? [hash(z, x) * 6, 0.7, ["#e86aa8", "#f2c230", "#e8405a", "#5f9a3a"][Math.floor(hash(z, z) * 4)]] : null), 160));
  // carpas, puestos y quioscos de la feria
  const tents = [], stalls = [], kiosks = [];
  for (let i = 4; i < T.n; i += 7) { const s = hash(i, 4) > 0.5 ? 1 : -1, [x, z, j] = side(T, i, s * 0 + 6 + hash(i, 5) * 6); const [xx, zz] = s > 0 ? [x, z] : side(T, i + 7, 7); if (!clear(xx, zz, 2.5)) continue;
    const r = Math.atan2(-T.tz[j], T.tx[j]) + Math.PI / 2, q = hash(i, 9); (q < 0.4 ? tents : q < 0.75 ? stalls : kiosks).push([xx, heightAt(xx, zz), zz, r, 1, ["#e8405a", "#f2c230", "#3fa0d8", "#8e5bc4", "#3aa35b"][i % 5]]); }
  scatter(group, "tent", tents); scatter(group, "stall", stalls); scatter(group, "kiosk", kiosks);
  // casetas de colores (taquillas, tiendas de recuerdos, bares) en grupos, y una gran carpa de circo
  { const kinds = { house1: [], house2: [], house3: [] }, placed = [], bright = ["#e8405a", "#f2c230", "#3fa0d8", "#8e5bc4", "#3aa35b", "#f08a2a"];
    for (const [x, y, z, rot] of around(T, heightAt, clear, 22, (x, z) => (hash(x, z * 5) > 0.7 ? [Math.round(hash(z, x) * 4) * Math.PI / 2] : null), 170)) {
      if (!clear(x, z, 8) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 16)) continue;
      placed.push([x, z]); kinds[["house1", "house2", "house3"][Math.floor(hash(x, z) * 3)]].push([x, y - 0.2, z, rot, 0.8, bright[Math.floor(hash(z, x * 3) * bright.length)]]);
    }
    for (const k in kinds) scatter(group, k, kinds[k]);
    const i = markOf(T, "tent", 0.5) + 12, [x, z] = nearFree(T, clear, i, [55, -55, 70, -70, 90], 19), y = heightAt(x, z), p = [];
    for (let k = 0; k < 16; k++) p.push([new THREE.CylinderGeometry(16, 16, 9, 16, 1, true, k * Math.PI / 8, Math.PI / 8), k % 2 ? "#e8405a" : "#f4f2ea", M(0, 4.5, 0)], [new THREE.ConeGeometry(17, 10, 16, 1, true, k * Math.PI / 8, Math.PI / 8), k % 2 ? "#f4f2ea" : "#e8405a", M(0, 14, 0)]);
    p.push([cyl(0.3, 0.3, 6, 6), "#f2c230", M(0, 21, 0)], [new THREE.ConeGeometry(1.4, 2.2, 3), "#3fa0d8", M(1.2, 23, 0, 0, 0, -Math.PI / 2)]);
    const big = new THREE.Mesh(merge(p), vcm(THREE.DoubleSide)); big.position.set(x, y, z); big.castShadow = true; group.add(big); }
  // la noria, girando (por fuera de su curva)
  { const i = markOf(T, "wheel", 0.25) + 18, [x, z, j] = nearFree(T, clear, i, [40, -40, 55, -55, 30, -30], 9), y = heightAt(x, z), R = 22;
    const base = merge([[box(1.2, R + 4, 1.2), "#8a8f98", M(-3, (R + 4) / 2, 0, 0, 0, 0.18)], [box(1.2, R + 4, 1.2), "#8a8f98", M(3, (R + 4) / 2, 0, 0, 0, -0.18)], [box(10, 0.6, 3), "#d8c8b0", M(0, 0.3, 0)]]);
    const wb = new THREE.Mesh(base, vcm()); wb.position.set(x, y, z); wb.rotation.y = Math.atan2(-T.tz[j], T.tx[j]); group.add(wb);
    const parts = [[new THREE.TorusGeometry(R, 0.35, 8, 64), "#e8405a", null], [new THREE.TorusGeometry(R * 0.6, 0.25, 6, 48), "#f2c230", null]];
    for (let k = 0; k < 16; k++) parts.push([box(0.2, R * 2, 0.2), "#f4f2ea", M(0, 0, 0, 0, 0, k * Math.PI / 16)]);
    const wheel = new THREE.Mesh(merge(parts), vcm(THREE.DoubleSide)); wb.add(wheel); wheel.position.set(0, R + 4, 0);
    const gond = []; const GN = 16, gm = new THREE.InstancedMesh(merge([[box(2, 1.6, 1.6), "#ffffff", M(0, -1.4, 0)], [cyl(0.05, 0.05, 1.2, 4), "#2b2c30", M(0, -0.4, 0)]]), vcm(), GN);
    const gc = [0xe8405a, 0x3fa0d8, 0xf2c230, 0x3aa35b]; for (let k = 0; k < GN; k++) gm.setColorAt(k, new THREE.Color(gc[k % 4]));
    gm.frustumCulled = false; wb.add(gm); void gond;
    ticks.push(t => { const a = t * 0.12; wheel.rotation.z = a; for (let k = 0; k < GN; k++) { const b = a + k * Math.PI * 2 / GN; gm.setMatrixAt(k, M(Math.cos(b) * R, R + 4 + Math.sin(b) * R, 0)); } gm.instanceMatrix.needsUpdate = true; });
  }
  // el carrusel
  { const i = markOf(T, "carousel", 0.35) + 10, [x, z] = nearFree(T, clear, i, [18, -18, 26, -26, 36], 9), y = heightAt(x, z);
    const fixed = new THREE.Mesh(merge([[cyl(6.5, 6.5, 0.6, 28), "#d8c8b0", M(0, 0.3, 0)], [cyl(0.4, 0.4, 6, 10), "#f2c230", M(0, 3, 0)]]), vcm()); fixed.position.set(x, y, z); group.add(fixed);
    const parts = [[new THREE.ConeGeometry(7.2, 3, 24, 1, true), "#e8405a", M(0, 7.3, 0)], [cyl(7.2, 7.2, 0.6, 24, 1, true), "#f4f2ea", M(0, 5.6, 0)], [cyl(6.2, 6.2, 0.3, 28), "#8e5bc4", M(0, 0.75, 0)]];
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, hx = Math.cos(a) * 4.6, hz = Math.sin(a) * 4.6; parts.push([cyl(0.06, 0.06, 4.6, 5), "#f2c230", M(hx, 3.2, hz)], [box(0.5, 1.1, 1.8), ["#ffffff", "#f2c230", "#3fa0d8"][k % 3], M(hx, 2.2 + (k % 2) * 0.5, hz, 0, -a, 0)]); }
    const rot = new THREE.Mesh(merge(parts), vcm(THREE.DoubleSide)); rot.position.set(x, y, z); group.add(rot);
    ticks.push(t => { rot.rotation.y = t * 0.6; });
  }
  // la montaña rusa: un lazo con subidas y bajadas por encima de la pista, y su tren
  { const i = markOf(T, "coaster", 0.7) + 6, cx0 = T.x[i], cz0 = T.z[i], y0 = heightAt(cx0, cz0);
    const N = 160, path = [];
    for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, r = 60 + 14 * Math.sin(a * 3); path.push(new THREE.Vector3(cx0 + Math.cos(a) * r * 1.3, y0 + 13 + 9 * Math.sin(a * 2) + 4 * Math.sin(a * 5), cz0 + Math.sin(a) * r)); }
    // por encima de la pista, siempre alta (7,5 m como poco), y suavizada para que no haga escalones
    for (const p of path) p.y = Math.max(p.y, heightAt(p.x, p.z) + (clear(p.x, p.z, 4) ? 2.5 : 7.5));
    for (let r = 0; r < 4; r++) { const ys = path.map(p => p.y); path.forEach((p, k) => { const ny = (ys[(k - 2 + N) % N] + ys[(k - 1 + N) % N] + ys[k] + ys[(k + 1) % N] + ys[(k + 2) % N]) / 5; p.y = Math.max(ny, clear(p.x, p.z, 4) ? 0 : heightAt(p.x, p.z) + 7.5); }); }
    const curve = new THREE.CatmullRomCurve3(path, true);
    const rails = [];
    for (const off of [-0.7, 0.7]) rails.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map((p, k) => { const t = curve.getTangent(k / N), nx = -t.z, nz = t.x, l = Math.hypot(nx, nz) || 1; return new THREE.Vector3(p.x + nx / l * off, p.y, p.z + nz / l * off); }), true), 400, 0.16, 5, true), "#e8405a", null]);
    for (let k = 0; k < N; k += 4) { const p = path[k], g = heightAt(p.x, p.z); if (!clear(p.x, p.z, 1)) continue; rails.push([cyl(0.25, 0.3, p.y - g, 6), "#f4f2ea", M(p.x, g + (p.y - g) / 2, p.z)]); }
    group.add(new THREE.Mesh(merge(rails), vcm()));
    const carG = merge([[box(1.8, 0.8, 1.6), "#3fa0d8", M(0, 0.6, 0)], [box(0.3, 0.7, 1.6), "#f2c230", M(0.8, 1.2, 0)]]), NC = 5, cars = new THREE.InstancedMesh(carG, vcm(), NC); cars.frustumCulled = false; group.add(cars);
    const q = new THREE.Quaternion(), mtx = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    ticks.push(t => { const u0 = (t * 0.035) % 1; for (let c = 0; c < NC; c++) { const u = (u0 + 1 - c * 0.006) % 1, p = curve.getPointAt(u), tg = curve.getTangentAt(u); mtx.lookAt(new THREE.Vector3(), tg, up); q.setFromRotationMatrix(mtx); q.multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2)); cars.setMatrixAt(c, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1))); } cars.instanceMatrix.needsUpdate = true; });
  }
  // globos de colores atados a los puestos y banderines
  const bal = []; for (let i = 0; i < T.n; i += 21) { const [x, z] = side(T, i, 2.5); if (clear(x, z, 0.3)) bal.push([x, heightAt(x, z), z, i]); }
  if (bal.length) {
    const g = merge([[sph(0.55, 10, 8), "#ffffff", M(0, 3.4, 0), true], [sph(0.5, 10, 8), "#ffffff", M(0.6, 3.0, 0.2), true], [sph(0.5, 10, 8), "#ffffff", M(-0.5, 3.1, -0.2), true], [cyl(0.01, 0.01, 2.8, 3), "#dddddd", M(0, 1.4, 0)]]);
    const im = new THREE.InstancedMesh(g, vcm(), bal.length); bal.forEach(([x, y, z, i], k) => { im.setMatrixAt(k, M(x, y, z)); im.setColorAt(k, new THREE.Color([0xe8405a, 0xf2c230, 0x3fa0d8, 0x8e5bc4][i % 4])); }); im.computeBoundingSphere(); group.add(im);
    ticks.push(t => { bal.forEach(([x, y, z, i], k) => im.setMatrixAt(k, M(x, y + Math.sin(t * 1.5 + i) * 0.15, z, Math.sin(t + i) * 0.06, 0, Math.cos(t * 0.8 + i) * 0.06))); im.instanceMatrix.needsUpdate = true; });
  }
  const lamps = []; for (let i = 5; i < T.n; i += 20) { const [x, z, j] = side(T, i, 1.3); if (clear(x, z, 0.3)) lamps.push([x, heightAt(x, z), z, Math.atan2(-T.tz[j], T.tx[j]) + Math.PI / 2 + Math.PI, 1, "#fff2c0"]); }
  scatter(group, "lamp", lamps);
  return t => ticks.forEach(f => f(t));
}

// ── Puerto Industrial ──
function containerTex() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 64);
  for (let x = 0; x < 128; x += 6) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x, 0, 2, 64); g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(x + 3, 0, 1, 64); }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 0, 128, 3); g.fillRect(0, 61, 128, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function dressPort({ group, T, heightAt, clear, water = 0 }) {
  const ticks = [];
  // pilas de contenedores en los patios (1 a 4 de alto), en filas
  const list = [], CC = ["#c0392b", "#2f6fa8", "#e8892a", "#3a8a4a", "#8e5bc4", "#d8c8a0", "#5a6a7a", "#d94a3a"];
  for (const [x, y, z] of around(T, heightAt, clear, 20, (x, z, h) => (h > water + 2 && hash(x, z * 3) > 0.45 ? [1] : null), 230)) {
    if (!clear(x, z, 8)) continue;
    const rot = hash(x, z) < 0.5 ? 0 : Math.PI / 2, nh = 1 + Math.floor(hash(z, x) * 4);
    for (let a = 0; a < 2; a++) for (let k = 0; k < nh - (a && hash(x, a) < 0.5 ? 1 : 0); k++) {
      const ox = a * 2.6 * Math.cos(rot + Math.PI / 2), oz = a * 2.6 * Math.sin(rot + Math.PI / 2);
      list.push([x + ox, y + 1.3 + k * 2.6, z + oz, rot, CC[Math.floor(hash(x + a, z + k) * CC.length)]]);
    }
  }
  if (list.length) {
    const im = new THREE.InstancedMesh(box(12, 2.6, 2.45), new THREE.MeshLambertMaterial({ map: containerTex() }), list.length);
    list.forEach(([x, y, z, r, c], k) => { im.setMatrixAt(k, M(x, y, z, 0, r, 0)); im.setColorAt(k, new THREE.Color(c)); }); im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; group.add(im);
  }
  // grúas pórtico en el muelle (junto al mar, al este)
  const cranes = [];
  for (let z = -60; z <= 340; z += 95) { const x = 292; if (!clear(x, z, 6)) continue; cranes.push([x, heightAt(x, z), z]); }
  if (cranes.length) {
    const p = [];
    for (const sx of [-6, 6]) for (const sz of [-5, 5]) p.push([box(1.1, 30, 1.1), "#e8892a", M(sx, 15, sz)]);
    p.push([box(14, 1.6, 12), "#e8892a", M(0, 30, 0)], [box(60, 1.6, 2.2), "#e8892a", M(20, 34, 0)], [box(4, 3.4, 4), "#f2f2f2", M(2, 36.5, 0)], [box(0.3, 14, 0.3), "#2b2c30", M(34, 26, 0)], [box(3, 0.6, 3), "#2b2c30", M(34, 19, 0)]);
    for (let k = 0; k < 8; k++) p.push([box(0.4, 0.4, 12.4), "#c86f1a", M(k % 2 ? 6 : -6, 4 + k * 3.4, 0, 0.35 * (k % 2 ? 1 : -1), 0, 0)]);
    const g = merge(p), im = new THREE.InstancedMesh(g, vcm(), cranes.length);
    cranes.forEach(([x, y, z], k) => im.setMatrixAt(k, M(x, y, z))); im.computeBoundingSphere(); im.castShadow = true; group.add(im);
  }
  // barcos atracados en el mar, con contenedores en cubierta
  { const ships = [[380, -40], [390, 150], [375, 330]];
    const p = [[box(90, 9, 20), "#2b3a4a", M(0, 2, 0)], [box(90.2, 2, 20.2), "#c0392b", M(0, -2, 0)], [box(14, 12, 18), "#f2f2f2", M(-34, 12, 0)], [box(16, 1, 19), "#2b2c30", M(-34, 18.5, 0)], [cyl(1.2, 1.2, 6, 10), "#d8332a", M(-38, 21, 0)]];
    for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) for (let h = 0; h < 2; h++) p.push([box(11.5, 2.5, 2.3), CC[(a * 3 + b + h) % CC.length], M(-18 + a * 12, 7.8 + h * 2.6, -5 + b * 5)]);
    const g = merge(p), im = new THREE.InstancedMesh(g, vcm(), ships.length);
    ships.forEach(([x, z], k) => im.setMatrixAt(k, M(x, water, z, 0, Math.PI / 2, 0))); im.computeBoundingSphere(); group.add(im);
    ticks.push(t => { ships.forEach(([x, z], k) => im.setMatrixAt(k, M(x, water + Math.sin(t * 0.6 + k) * 0.25, z, Math.sin(t * 0.5 + k) * 0.01, Math.PI / 2, 0))); im.instanceMatrix.needsUpdate = true; });
  }
  // el faro en la punta del muelle (junto a su curva)
  { const i = markOf(T, "light", 0.85) + 4, [x, z] = nearFree(T, clear, i, [26, -26, 40, -40], 5), y = heightAt(x, z), p = [];
    for (let k = 0; k < 6; k++) p.push([cyl(2.4 - k * 0.2, 2.6 - k * 0.2, 3.4, 16), k % 2 ? "#d8332a" : "#f4f2ea", M(0, 1.7 + k * 3.4, 0)]);
    p.push([cyl(2.0, 2.0, 2.4, 16), "#2b2c30", M(0, 21.6, 0)], [cyl(1.6, 1.6, 2.0, 16), "#fff2c0", M(0, 21.6, 0)], [new THREE.ConeGeometry(2.4, 2.2, 16), "#d8332a", M(0, 24, 0)]);
    const lh = new THREE.Mesh(merge(p), vcm()); lh.position.set(x, y, z); lh.castShadow = true; group.add(lh); }
  // bolardos y bidones por el muelle, farolas altas
  const bar = [], lamps = [];
  for (let i = 3; i < T.n; i += 9) { const [x, z] = side(T, i, 3 + hash(i, 3) * 6); if (clear(x, z, 0.5) && hash(i, 7) < 0.4) bar.push([x, heightAt(x, z), z, hash(i, 1) * 6, 1]); }
  for (let i = 5; i < T.n; i += 22) { const [x, z, j] = side(T, i, 1.4); if (clear(x, z, 0.3)) lamps.push([x, heightAt(x, z), z, Math.atan2(-T.tz[j], T.tx[j]) + Math.PI / 2 + Math.PI, 1.25, "#fff2c0"]); }
  scatter(group, "barrel", bar); scatter(group, "lamp", lamps);
  return t => ticks.forEach(f => f(t));
}
