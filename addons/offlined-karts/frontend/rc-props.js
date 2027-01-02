/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — piezas de decorado (con colores en los vértices; copas,
   rocas y troncos suavizados, casas con ventanas, zócalo y tejado de teja). Cada pieza tiene una parte fija y otra «teñible» (la que
   cambia de color de un ejemplar a otro: copas de árbol, sombrillas…). Se
   dibujan con InstancedMesh: miles de ejemplares en dos llamadas.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { kitHas, kitScatter } from "./rc-kit.js";
/** Lo que se cambia por modelos del kit de Quaternius cuando está cargado (de cerca; de lejos, la versión sencilla) */
const KITMAP = {
  maple: { names: ["CommonTree_1", "CommonTree_2", "CommonTree_3", "CommonTree_4", "CommonTree_5"], tint: true },
  pine: { names: ["Pine_1", "Pine_2", "Pine_3", "Pine_4", "Pine_5"], tint: true },
  bush: { names: ["Bush_Common", "Bush_Common_Flowers"], tint: false },
};

const C = h => new THREE.Color(h);
/** Une geometrías (cada una con su color y su matriz) en una sola, con color por vértice.
    parts: [geo, color, matriz?, suave?]. Las «suaves» (copas, rocas redondas, cascos…) conservan las normales
    de sus vértices compartidos: sin facetas. Las demás (paredes, tejados) quedan con caras planas y nítidas. */
export function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, hex, M, smooth] of parts) {
    let g = g0.clone();
    if (M) g.applyMatrix4(M);
    if (smooth && g.index) { g.computeVertexNormals(); g = g.toNonIndexed(); }
    else { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = C(hex);
    // pintado a mano: cada pieza más oscura abajo y más clara arriba (como la luz que se cuela entre las cosas),
    // y las copas y matas con manchas suaves de otro tono (hojas): da volumen sin un solo triángulo más
    let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < p.length; i += 3) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
    const hgt = Math.max(1e-3, y1 - y0), grad = hgt > 0.12;
    for (let i = 0; i < p.length; i += 3) {
      pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]);
      let f = grad ? 0.76 + 0.3 * Math.pow((p[i + 1] - y0) / hgt, 0.8) : 1;
      if (smooth && grad) { const h = Math.sin(p[i] * 3.7 + p[i + 2] * 2.9) * Math.cos(p[i + 1] * 3.1 - p[i] * 1.3); f *= 1 + h * 0.07 + Math.max(0, n[i + 1]) * 0.06; }
      col.push(c.r * f, c.g * f, c.b * f);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cone = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s);
const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Una «bola» orgánica: esfera con bultos suaves (copas de árbol, arbustos, rocas). Indexada: se sombrea suave */
function blob(r, seed = 0, rough = 0.18, ws = 12, hs = 9) {
  const g = new THREE.SphereGeometry(r, ws, hs), p = g.attributes.position;
  const key = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let f = key.get(k);
    if (f === undefined) { const nx = x / r, ny = y / r, nz = z / r; f = 1 + rough * (Math.sin(nx * 3.1 + seed) * Math.cos(nz * 2.7 + seed * 1.7) * 0.6 + Math.sin(ny * 4.3 + nx * 2 + seed * 2.3) * 0.4) + rough * 0.5 * (hsh(Math.round(nx * 5), Math.round(nz * 5) + seed) - 0.5); key.set(k, f); }
    p.setXYZ(i, x * f, y * f, z * f);
  }
  return g;
}
/** La misma geometría con las caras al revés (la cara de abajo de un alero) */
const flip = g => { const p = g.attributes.position.array.slice(); for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return o; };
/** Hoja de palmera: tira curvada que cae hacia la punta */
/** Hoja de palmera «de verdad»: un nervio que se curva hacia abajo y foliolos a los dos lados (más cortos en la punta),
    que caen un poco: con la tinta del contorno se lee como una palmera dibujada */
function frondComb(len = 3.6, w = 0.75, n = 9) {
  const pos = [], idx = [];
  const P = t => { const x = t * len * (1 - 0.15 * t); return [x, len * (0.32 * t - 0.62 * t * t), 0]; };   // sube primero y luego cae en arco
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, a = P(t0), b = P(t1), L = w * 1.25 * Math.sin(Math.PI * (0.15 + 0.85 * t0)) * (1 - t0 * 0.55);
    for (const sg of [1, -1]) {
      const o = pos.length / 3;
      pos.push(a[0] - (b[0] - a[0]) * 0.3, a[1], 0, b[0] + (b[0] - a[0]) * 0.3, b[1], 0, (a[0] + b[0]) / 2 + L * 0.35, a[1] - L * 0.3, sg * L);   // foliolo: triángulo que cae hacia fuera
      idx.push(o, o + 1, o + 2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function frond(len = 3.6, w = 0.75) {
  const g = new THREE.PlaneGeometry(len, w, 8, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + len / 2, z = p.getY(i); const t = x / len; p.setXYZ(i, x, -0.9 * t * t * len * 0.35 + Math.abs(z) * 0.25, z * (1 - t * 0.85)); }
  return g;
}
// ── Casas: en metros, el frente (puerta) mira a +z; un zócalo de piedra baja 5 m para que nunca quede hueco en una ladera ──
function windowAt(parts, x, y, z, face, low = false, shutter = "#2f6fa8") {
  // face: 0 = frente (+z), 1 = detrás (−z), 2 = derecha (+x), 3 = izquierda (−x)
  const rot = [0, Math.PI, Math.PI / 2, -Math.PI / 2][face];
  const P = (dx, dy, dz) => { const c = Math.cos(rot), s = Math.sin(rot); return [x + dx * c + dz * s, y + dy, z - dx * s + dz * c]; };
  const add = (g, col, dx, dy, dz) => { const [px, py, pz] = P(dx, dy, dz); parts.push([g, col, M(px, py, pz, 0, rot, 0)]); };
  add(box(0.9, 1.15, 0.06), "#2b3036", 0, 0, 0.0);          // el hueco (cristal oscuro)
  add(box(0.42, 1.2, 0.05), shutter, -0.68, 0, 0.04);        // contraventanas abiertas
  add(box(0.42, 1.2, 0.05), shutter, 0.68, 0, 0.04);
  if (low) { if ((Math.round(x * 7 + y * 3 + z * 5) & 3) === 0) { add(box(1.0, 0.22, 0.26), "#8a5a3a", 0, -0.5, 0.2); add(box(1.0, 0.16, 0.2), "#e0473c", 0, -0.33, 0.22); } return; }   // de lejos: el hueco, las contraventanas y la jardinera
  add(box(1.1, 0.08, 0.2), "#d9d2c2", 0, -0.64, 0.08);        // alféizar
  add(box(1.0, 0.06, 0.06), "#ffffff", 0, 0.6, 0.04);         // dintel
  add(box(0.06, 1.15, 0.04), "#ffffff", 0, 0, 0.05);          // el parteluz y el travesaño: la ventana en cruz
  add(box(0.9, 0.05, 0.04), "#ffffff", 0, 0.12, 0.05);
  if ((Math.round(x * 7 + y * 3 + z * 5) & 3) === 0) {          // algunas con jardinera y flores
    add(box(1.0, 0.22, 0.26), "#8a5a3a", 0, -0.5, 0.2);
    for (let k = -2; k <= 2; k++) add(new THREE.SphereGeometry(0.11, 6, 4), ["#e0473c", "#f2c230", "#e86aa8"][(k + 9) % 3], k * 0.2, -0.33, 0.22);
  }
}
function house(w, d, floors, roof, low = false) {
  const fixed = [], tint = [], fh = 2.9, H = 0.35 + floors * fh;
  fixed.push([box(w + 0.35, 5.35, d + 0.35), "#b5ab9a", M(0, 0.35 - 2.675, 0)]);   // zócalo de piedra
  fixed.push([box(w, floors * fh, d), "#f5f2ea", M(0, 0.35 + floors * fh / 2, 0)]);
  // sillares en las esquinas, la imposta entre plantas, la cornisa bajo el alero y un bajante
  if (!low) for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let y = 0.6; y < H - 0.3; y += 0.62) fixed.push([box((y * 1.61) % 1.24 > 0.62 ? 0.7 : 0.45, 0.5, (y * 1.61) % 1.24 > 0.62 ? 0.45 : 0.7), "#d8cfbf", M(cx * (w / 2 - 0.15), y, cz * (d / 2 - 0.15))]);
  for (let f = 1; f < floors; f++) fixed.push([box(w + 0.16, 0.16, d + 0.16), "#e2d9c8", M(0, 0.35 + f * fh, 0)]);
  fixed.push([box(w + 0.3, 0.22, d + 0.3), "#e2d9c8", M(0, H - 0.12, 0)]);
  fixed.push([cyl(0.07, 0.07, H, 6), "#6d6a66", M(w / 2 + 0.12, H / 2, d / 2 - 0.4)]);
  for (let f = 0; f < floors; f++) {
    const y = 0.35 + f * fh + 1.6;
    const nf = Math.max(1, Math.floor(w / 2.7)), ns = Math.max(1, Math.floor(d / 2.9));
    for (let k = 0; k < nf; k++) {
      const x = -w / 2 + (k + 0.5) * w / nf;
      if (!(f === 0 && k === Math.floor(nf / 2))) windowAt(fixed, x, y, d / 2 + 0.03, 0, low);
      windowAt(fixed, x, y, -d / 2 - 0.03, 1, low);
    }
    for (let k = 0; k < ns; k++) { const z = -d / 2 + (k + 0.5) * d / ns; windowAt(fixed, w / 2 + 0.03, y, z, 2, low); windowAt(fixed, -w / 2 - 0.03, y, z, 3, low); }
  }
  // puerta, escalón y farolillo
  const dx = -w / 2 + (Math.floor(Math.max(1, Math.floor(w / 2.7)) / 2) + 0.5) * w / Math.max(1, Math.floor(w / 2.7));
  fixed.push([box(1.35, 2.4, 0.06), "#e2d9c8", M(dx, 0.35 + 1.2, d / 2 + 0.02)], [box(1.6, 0.1, 0.7), "#7a4a2c", M(dx, 0.35 + 2.55, d / 2 + 0.35)]);   // marco y tejadillo
  for (const sg of [1, -1]) fixed.push([box(0.06, 0.06, 0.7), "#2d2f33", M(dx + sg * 0.7, 0.35 + 2.3, d / 2 + 0.35, -0.6, 0, 0)]);
  fixed.push([box(1.05, 2.15, 0.08), "#7a4a2c", M(dx, 0.35 + 1.08, d / 2 + 0.04)], [box(1.3, 0.18, 0.5), "#c9c0ae", M(dx, 0.3, d / 2 + 0.25)], [box(0.14, 0.24, 0.14), "#2d2f33", M(dx + 0.85, 0.35 + 2.3, d / 2 + 0.12)]);
  if (floors >= 2) {   // balcón con barandilla de hierro
    const y = 0.35 + fh + 0.1;
    fixed.push([box(2.4, 0.14, 0.9), "#d9d2c2", M(dx, y, d / 2 + 0.45)]);
    if (!low) for (let k = 0; k <= 8; k++) fixed.push([box(0.04, 0.9, 0.04), "#2d2f33", M(dx - 1.15 + k * 0.2875, y + 0.5, d / 2 + 0.86)]);
    fixed.push([box(2.4, 0.06, 0.06), "#2d2f33", M(dx, y + 0.95, d / 2 + 0.86)]);
  }
  if (roof === "flat") {   // azotea con pretil
    for (const [px, pz, sx, sz] of [[0, d / 2, w + 0.1, 0.25], [0, -d / 2, w + 0.1, 0.25], [w / 2, 0, 0.25, d], [-w / 2, 0, 0.25, d]]) fixed.push([box(sx, 0.7, sz), "#f5f2ea", M(px, H + 0.35, pz)]);
    fixed.push([box(w * 0.3, 1.9, d * 0.3), "#f5f2ea", M(w * 0.22, H + 0.95, -d * 0.2)]);
    tint.push([box(w * 0.34, 0.18, d * 0.34), "#ffffff", M(w * 0.22, H + 1.95, -d * 0.2)]);
  } else {   // tejado a cuatro aguas de teja, con alero
    const r = Math.SQRT1_2, roofG = new THREE.ConeGeometry(1, 1, 4, 1); roofG.rotateY(Math.PI / 4);
    tint.push([roofG, "#ffffff", M(0, H + 1.05, 0, 0, 0, 0, (w + 0.9) * r, 2.1, (d + 0.9) * r)]);
    tint.push([box(w + 0.8, 0.12, d + 0.8), "#ffffff", M(0, H + 0.02, 0)]);
    // hileras de teja: tres escalones apenas salientes que la tinta dibuja como filas
    for (const t of [0.25, 0.5, 0.72]) { const c = new THREE.ConeGeometry(1, 1, 4, 1, true); c.rotateY(Math.PI / 4); tint.push([c, "#ffffff", M(0, H + t * 2.1 + (1 - t) * 1.05, 0, 0, 0, 0, (w + 0.9) * r * (1 - t) * 1.035 + 0.04, 2.1 * (1 - t), (d + 0.9) * r * (1 - t) * 1.035 + 0.04)]); }
    tint.push([box(0.25, 0.18, 0.25), "#ffffff", M(0, H + 2.12, 0)]);   // el remate
  }
  fixed.push([box(0.55, 1.4, 0.55), "#f5f2ea", M(w * 0.28, H + 1.3, d * 0.15)], [box(0.7, 0.12, 0.7), "#8d8780", M(w * 0.28, H + 2.05, d * 0.15)]);   // chimenea
  return { fixed: merge(fixed), tint: merge(tint) };
}

/** Catálogo: { fixed: geo|null, tint: geo|null } (unidades: metros; el pie en y = 0) */
export const PROPS = {
  palm() {
    const fixed = [], tint = [];
    let x = 0, y = 0;
    for (let i = 0; i < 9; i++) { fixed.push([cyl(0.2 - i * 0.01, 0.24 - i * 0.01, 1.08, 9), i % 2 ? "#8a6a48" : "#7a5c3c", M(x, y + 0.54, 0, 0, 0, -0.045 * i), true]); x += 0.045 * i; y += 1.05; }
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * Math.PI * 2 + hsh(k, 3) * 0.3, tilt = 0.25 - hsh(k, 7) * 0.5;
      tint.push([frondComb(3.6 + hsh(k, 1) * 0.9, 0.9), "#ffffff", M(x, y - 0.1, 0, 0, -a, tilt)]);
    }
    fixed.push([new THREE.SphereGeometry(0.42, 10, 8), "#6b4f2a", M(x, y - 0.25, 0), true]);
    for (let i = 0; i < 9; i++) fixed.push([new THREE.TorusGeometry(0.22 - i * 0.01, 0.035, 3, 9).rotateX(Math.PI / 2), "#5d4430", M(0.045 * i * (i - 1) / 2, i * 1.05 + 1.0, 0, 0, 0, -0.045 * i)]);   // los anillos del tronco
    for (let k = 0; k < 4; k++) fixed.push([new THREE.SphereGeometry(0.13, 8, 6), "#8a5a2a", M(x + Math.cos(k * 1.6) * 0.32, y - 0.5, Math.sin(k * 1.6) * 0.32), true]);   // cocos
    return { fixed: merge(fixed), tint: merge(tint), double: true };
  },
  stonePine() {   // pino piñonero: tronco que se abre en ramas y copa ancha y plana
    return { fixed: merge([[cyl(0.22, 0.34, 5.2, 9), "#6e5038", M(0, 2.6, 0, 0, 0, 0.08), true], [cyl(0.1, 0.16, 2.4, 7), "#6e5038", M(-0.9, 5.2, 0.3, 0.2, 0, 0.7), true], [cyl(0.1, 0.16, 2.2, 7), "#6e5038", M(0.9, 5.3, -0.2, -0.2, 0, -0.6), true]]),
      tint: merge([[blob(3.2, 1, 0.16), "#ffffff", M(0.3, 6.6, 0, 0, 0, 0, 1.3, 0.38, 1.2), true], [blob(2.3, 2, 0.2), "#ffffff", M(-1.9, 6.1, 1, 0, 0, 0, 1, 0.42, 1), true], [blob(2.1, 3, 0.2), "#ffffff", M(1.9, 6.3, -0.9, 0, 0, 0, 1, 0.42, 1), true]]) };
  },
  pine() {   // abeto: pisos de ramas que caen un poco
    const tint = [];
    for (let k = 0; k < 5; k++) { const r = 2.7 - k * 0.48, y = 2.2 + k * 1.35; const g = cone(r, 2.3, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const rr = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) - rr * 0.12 + Math.sin(a * 7 + k) * 0.08 * rr); } tint.push([g, "#ffffff", M(0, y, 0, 0, k * 0.7, 0), true]); }
    return { fixed: merge([[cyl(0.16, 0.28, 2.6, 8), "#5b4130", M(0, 1.3, 0), true]]), tint: merge(tint) };
  },
  maple() {
    return { fixed: merge([[cyl(0.2, 0.32, 3.4, 9), "#5d4433", M(0, 1.7, 0), true], [cyl(0.08, 0.12, 1.9, 6), "#5d4433", M(0.6, 3.5, 0, 0, 0, -0.7), true], [cyl(0.08, 0.12, 1.7, 6), "#5d4433", M(-0.5, 3.6, 0.3, 0.3, 0, 0.6), true]]),
      tint: merge([[blob(2.5, 4), "#ffffff", M(0, 4.9, 0), true], [blob(1.9, 5), "#ffffff", M(1.5, 4.3, 0.7), true], [blob(1.8, 6), "#ffffff", M(-1.3, 4.5, -0.8), true], [blob(1.5, 7), "#ffffff", M(0.2, 6.2, -0.4), true],
        // racimos de hojas más pequeños alrededor: la copa deja de ser una bola
        ...[0, 1, 2, 3, 4].map(k => [blob(0.95 + hsh(k, 2) * 0.4, 20 + k, 0.25, 7, 5), "#ffffff", M(Math.cos(k * 1.26) * 2.3, 4.2 + hsh(k, 5) * 1.6, Math.sin(k * 1.26) * 2.1), true])]) };
  },
  birch() {
    const fixed = [[cyl(0.13, 0.19, 6.4, 9), "#efeee8", M(0, 3.2, 0), true]];
    for (let i = 0; i < 7; i++) fixed.push([box(0.28, 0.05, 0.2), "#2b2b2b", M(Math.cos(i * 2.3) * 0.08, 0.7 + i * 0.85, Math.sin(i * 2.3) * 0.08, 0, i * 2.3, 0)]);
    return { fixed: merge(fixed), tint: merge([[blob(1.5, 8, 0.22), "#ffffff", M(0, 5.6, 0, 0, 0, 0, 1, 1.45, 1), true], [blob(1.0, 9, 0.22), "#ffffff", M(0.6, 4.6, 0.3, 0, 0, 0, 1, 1.2, 1), true],
      ...[0, 1, 2, 3].map(k => [blob(0.6 + hsh(k, 3) * 0.3, 30 + k, 0.25, 8, 6), "#ffffff", M(Math.cos(k * 1.6) * 1.1, 4.4 + k * 0.6, Math.sin(k * 1.6) * 1.0), true])]) };
  },
  bush() { return { fixed: null, tint: merge([[blob(1, 10, 0.22, 10, 7), "#ffffff", M(0, 0.55, 0, 0, 0, 0, 1.25, 0.78, 1.1), true], [blob(0.72, 11, 0.22, 10, 7), "#ffffff", M(0.85, 0.42, 0.25), true], [blob(0.6, 12, 0.22, 8, 6), "#ffffff", M(-0.7, 0.38, -0.3), true]]) }; },
  rock() { return { fixed: null, tint: merge([[blob(1, 13, 0.32, 9, 6), "#ffffff", M(0, 0.45, 0, 0.3, 0.5, 0.2, 1.35, 0.75, 1.05)]]) }; },
  cactus() {
    const g = "#4f7a3a", rib = (r, h, x, y, z, rz = 0) => { const c = cyl(r, r * 1.05, h, 14); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.cos(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return [c, g, M(x, y, z, 0, 0, rz), true]; };
    return { fixed: merge([rib(0.42, 6, 0, 3, 0), [new THREE.SphereGeometry(0.42, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), g, M(0, 6, 0), true],
      rib(0.27, 1.5, 0.85, 2.6, 0, Math.PI / 2), rib(0.27, 2.2, 1.55, 3.6, 0), [new THREE.SphereGeometry(0.27, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), g, M(1.55, 4.7, 0), true],
      rib(0.25, 1.1, -0.72, 3.4, 0, Math.PI / 2), rib(0.25, 1.6, -1.25, 4.1, 0), [new THREE.SphereGeometry(0.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), g, M(-1.25, 4.9, 0), true],
      [new THREE.SphereGeometry(0.12, 8, 6), "#f0c0d0", M(0, 6.4, 0), true]]), tint: null };
  },
  house1() { return house(8, 7, 1, "hip"); },
  house2() { return house(9, 8, 2, "hip"); },
  house3() { return house(7, 7, 2, "flat"); },
  house2Low() { return house(9, 8, 2, "hip", true); },
  house3Low() { return house(7, 7, 2, "flat", true); },
  cabin() {   // cabaña de troncos sobre un zócalo de piedra, tejado a dos aguas
    const fixed = [[box(7.4, 5.3, 6.4), "#8f8a80", M(0, 0.3 - 2.65, 0)]];
    for (let k = 0; k < 9; k++) { fixed.push([cyl(0.17, 0.17, 7.2, 8), k % 2 ? "#8a5d3b" : "#7d5233", M(0, 0.47 + k * 0.33, 3.0, 0, 0, Math.PI / 2), true], [cyl(0.17, 0.17, 7.2, 8), k % 2 ? "#8a5d3b" : "#7d5233", M(0, 0.47 + k * 0.33, -3.0, 0, 0, Math.PI / 2), true]); fixed.push([cyl(0.17, 0.17, 6.2, 8), k % 2 ? "#7d5233" : "#8a5d3b", M(3.5, 0.47 + k * 0.33, 0, Math.PI / 2, 0, 0), true], [cyl(0.17, 0.17, 6.2, 8), k % 2 ? "#7d5233" : "#8a5d3b", M(-3.5, 0.47 + k * 0.33, 0, Math.PI / 2, 0, 0), true]); }
    fixed.push([box(6.9, 3.0, 5.9), "#7d5233", M(0, 1.8, 0)]);
    fixed.push([box(1.1, 2.0, 0.1), "#4a2f1e", M(-1.2, 1.3, 3.2)], [box(1.0, 0.9, 0.1), "#f1d48a", M(1.4, 1.9, 3.2)], [box(1.2, 0.08, 0.25), "#5a3a24", M(1.4, 1.4, 3.3)]);
    const g = new THREE.BufferGeometry(); const hw = 4.2, hd = 3.8, y0 = 3.3, y1 = 5.6;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-hw, y0, hd, hw, y0, hd, hw, y1, 0, -hw, y0, hd, hw, y1, 0, -hw, y1, 0, hw, y0, -hd, -hw, y0, -hd, -hw, y1, 0, hw, y0, -hd, -hw, y1, 0, hw, y1, 0], 3));
    const gab = new THREE.BufferGeometry(); gab.setAttribute("position", new THREE.Float32BufferAttribute([3.45, y0, 3.0, 3.45, y0, -3.0, 3.45, y1 - 0.1, 0, -3.45, y0, -3.0, -3.45, y0, 3.0, -3.45, y1 - 0.1, 0], 3));
    fixed.push([g, "#4b3a33"], [flip(g).applyMatrix4(M(0, -0.12, 0)), "#3a2c26"], [gab, "#7d5233"], [box(0.6, 1.8, 0.6), "#6b6b6b", M(2.2, 5.2, -1.2)]);
    return { fixed: merge(fixed), tint: null };
  },
  umbrella() { return { fixed: merge([[cyl(0.03, 0.03, 2.2, 6), "#dddddd", M(0, 1.1, 0)], [box(0.7, 0.05, 1.8), "#f2efe6", M(0.9, 0.12, 0)]]), tint: merge([[cone(1.25, 0.5, 16), "#ffffff", M(0, 2.25, 0), true]]) }; },
  boat() {
    const hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);   // casco redondo
    const sail = new THREE.BufferGeometry(); sail.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.2, 0, 0, 7, 0, 2.6, 1.2, 0, 0, 1.2, 0, 2.6, 1.2, 0, 0, 7, 0], 3));
    const jib = new THREE.BufferGeometry(); jib.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.4, 0, 0, 6.2, 0, -1.9, 1.3, 0, 0, 1.4, 0, -1.9, 1.3, 0, 0, 6.2, 0], 3));
    return { fixed: merge([[hull, "#f4f4f2", M(0, 0.7, 0, 0, 0, 0, 2.6, 0.9, 0.95), true], [box(4.6, 0.12, 1.6), "#b88a5a", M(0, 0.72, 0)], [cyl(0.06, 0.06, 7, 6), "#cccccc", M(0, 3.8, 0)], [box(0.8, 0.5, 1.0), "#e8e8e4", M(-0.8, 1.0, 0)]]), tint: merge([[sail, "#ffffff", M(0.1, 0.2, 0)], [jib, "#ffffff", M(0.1, 0.2, 0)]]) };
  },
  tyres() {
    const t = []; for (let i = 0; i < 3; i++) t.push([new THREE.TorusGeometry(0.34, 0.15, 6, 10), "#1c1c1e", M(0, 0.15 + i * 0.28, 0, Math.PI / 2, 0, 0), true]);
    return { fixed: merge(t), tint: merge([[new THREE.TorusGeometry(0.34, 0.065, 4, 10), "#ffffff", M(0, 0.86, 0, Math.PI / 2, 0, 0), true]]) };
  },
  flag() {
    const cloth = new THREE.PlaneGeometry(1.4, 0.9, 6, 1);
    const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3) * 0.12);
    return { fixed: merge([[cyl(0.04, 0.05, 5, 6), "#e8e8e8", M(0, 2.5, 0)], [new THREE.SphereGeometry(0.08, 8, 6), "#e8e8e8", M(0, 5.02, 0), true]]), tint: merge([[cloth, "#ffffff", M(0.72, 4.45, 0)]]) };
  },
  // ── atrezo ──
  lamp() { return { fixed: merge([[cyl(0.07, 0.1, 4.6, 8), "#3a3f4a", M(0, 2.3, 0)], [cyl(0.04, 0.04, 0.9, 6), "#3a3f4a", M(0.4, 4.5, 0, 0, 0, Math.PI / 2)], [box(0.5, 0.18, 0.3), "#3a3f4a", M(0.85, 4.45, 0)]]), tint: merge([[box(0.38, 0.06, 0.22), "#ffffff", M(0.85, 4.33, 0)]]) }; },
  bench() { return { fixed: merge([[box(1.6, 0.08, 0.42), "#9a6a3c", M(0, 0.45, 0)], [box(1.6, 0.4, 0.06), "#9a6a3c", M(0, 0.75, -0.2, -0.2, 0, 0)], [box(0.08, 0.45, 0.42), "#33373f", M(-0.7, 0.22, 0)], [box(0.08, 0.45, 0.42), "#33373f", M(0.7, 0.22, 0)]]), tint: null }; },
  cypress() { return { fixed: merge([[cyl(0.12, 0.18, 1.2, 7), "#5b4130", M(0, 0.6, 0), true]]), tint: merge([[blob(1, 21, 0.12, 10, 10), "#ffffff", M(0, 4.4, 0, 0, 0, 0, 1.1, 3.6, 1.1), true]]) }; },
  pot() { return { fixed: merge([[cyl(0.32, 0.24, 0.5, 10), "#c0663f", M(0, 0.25, 0), true]]), tint: merge([[blob(0.42, 22, 0.25, 8, 6), "#ffffff", M(0, 0.7, 0), true]]) }; },
  cafe() {   // mesa redonda, dos sillas y sombrilla
    return { fixed: merge([[cyl(0.45, 0.45, 0.05, 14), "#f2efe6", M(0, 0.74, 0)], [cyl(0.04, 0.04, 0.74, 6), "#3a3f4a", M(0, 0.37, 0)], [cyl(0.03, 0.03, 2.3, 6), "#dddddd", M(0, 1.15, 0)],
      [box(0.42, 0.05, 0.42), "#3a3f4a", M(0.75, 0.45, 0)], [box(0.05, 0.45, 0.42), "#3a3f4a", M(0.96, 0.68, 0)], [box(0.42, 0.05, 0.42), "#3a3f4a", M(-0.75, 0.45, 0)], [box(0.05, 0.45, 0.42), "#3a3f4a", M(-0.96, 0.68, 0)]]),
      tint: merge([[cone(1.3, 0.45, 12), "#ffffff", M(0, 2.35, 0), true]]) };
  },
  hut() {   // caseta de playa de rayas
    return { fixed: merge([[box(1.8, 0.2, 1.6), "#d9cfb8", M(0, 0.1, 0)], [box(1.6, 2.1, 1.4), "#f6f3ea", M(0, 1.25, 0)], [box(0.7, 1.6, 0.04), "#5a4632", M(0, 1.0, 0.72)]]),
      tint: merge([[box(1.64, 0.35, 1.44), "#ffffff", M(0, 0.6, 0)], [box(1.64, 0.35, 1.44), "#ffffff", M(0, 1.3, 0)], [box(1.9, 0.14, 1.7), "#ffffff", M(0, 2.38, 0)], [cone(1.25, 0.6, 4), "#ffffff", M(0, 2.75, 0, 0, Math.PI / 4, 0)]]) };
  },
  lifeguard() {
    const f = []; for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) f.push([cyl(0.07, 0.07, 2.4, 6), "#f2efe6", M(x, 1.2, z)]);
    f.push([box(1.7, 0.1, 1.7), "#f2efe6", M(0, 2.4, 0)], [box(1.6, 1.0, 1.6), "#d94a3a", M(0, 3.0, 0)], [box(1.9, 0.12, 1.9), "#f2efe6", M(0, 3.6, 0)], [box(0.9, 0.5, 0.05), "#2b3036", M(0, 3.05, 0.81)], [cyl(0.03, 0.03, 1.5, 5), "#dddddd", M(0.7, 4.3, 0.7)], [box(0.5, 0.32, 0.02), "#f2c230", M(0.95, 4.85, 0.7)]);
    return { fixed: merge(f), tint: null };
  },
  dinghy() {   // barca de pesca
    const hull = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    return { fixed: merge([[box(3.2, 0.08, 1.0), "#b88a5a", M(0, 0.32, 0)], [box(0.3, 0.06, 1.1), "#8a5d3b", M(0.4, 0.42, 0)]]), tint: merge([[hull, "#ffffff", M(0, 0.4, 0, 0, 0, 0, 1.8, 0.55, 0.62), true]]) };
  },
  buoy() { return { fixed: merge([[cyl(0.04, 0.04, 0.8, 5), "#dddddd", M(0, 0.6, 0)]]), tint: merge([[new THREE.SphereGeometry(0.4, 12, 8), "#ffffff", M(0, 0.15, 0), true]]) }; },
  wallSeg() { return { fixed: merge([[box(4.2, 1.1, 0.6), "#d9cfb8", M(0, 0.55, 0)], [box(4.3, 0.12, 0.72), "#c9bea6", M(0, 1.14, 0)]]), tint: null }; },
  marshal() {   // puesto de comisario con su bandera
    return { fixed: merge([[box(1.6, 0.15, 1.6), "#b9bcc0", M(0, 1.4, 0)], [box(0.12, 1.4, 0.12), "#7a7f88", M(-0.7, 0.7, -0.7)], [box(0.12, 1.4, 0.12), "#7a7f88", M(0.7, 0.7, -0.7)], [box(0.12, 1.4, 0.12), "#7a7f88", M(-0.7, 0.7, 0.7)], [box(0.12, 1.4, 0.12), "#7a7f88", M(0.7, 0.7, 0.7)],
      [box(1.5, 1.2, 0.08), "#f2efe6", M(0, 2.05, -0.72)], [box(1.6, 0.1, 1.7), "#f2efe6", M(0, 2.7, 0)], [cyl(0.03, 0.03, 1.6, 5), "#dddddd", M(0.6, 3.4, 0.6)],
      [new THREE.SphereGeometry(0.14, 10, 8), "#f0c8a0", M(-0.1, 2.0, 0.1), true], [cyl(0.15, 0.17, 0.5, 8), "#f08a2a", M(-0.1, 1.72, 0.1), true]]), tint: merge([[box(0.7, 0.45, 0.02), "#ffffff", M(0.95, 3.9, 0.6)]]) };
  },
  crane() {   // grúa de cámara de televisión
    return { fixed: merge([[box(1.2, 0.4, 1.2), "#33373f", M(0, 0.2, 0)], [cyl(0.12, 0.14, 4.5, 8), "#d9cfb8", M(0, 2.6, 0)], [box(5.2, 0.16, 0.16), "#d9cfb8", M(1.6, 4.9, 0, 0, 0, 0.35)], [box(0.6, 0.5, 0.5), "#2b3036", M(4.0, 5.85, 0)], [cyl(0.1, 0.1, 0.3, 8), "#8aa0c8", M(4.35, 5.85, 0, 0, 0, Math.PI / 2)], [box(0.7, 0.7, 0.7), "#5a5f68", M(-1.1, 4.4, 0)]]), tint: null };
  },
  tuft() {   // mata de hierba alta junto a la pista
    const t = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; t.push([cone(0.08, 0.7 + hsh(k, 4) * 0.4, 4), "#ffffff", M(Math.cos(a) * 0.16, 0.35, Math.sin(a) * 0.16, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3)]); }
    return { fixed: null, tint: merge(t) };
  },
  kiosk() {
    return { fixed: merge([[cyl(1.3, 1.3, 2.4, 8), "#f6f3ea", M(0, 1.2, 0)], [box(1.4, 0.7, 0.05), "#2b3036", M(0, 1.5, 1.26)], [cyl(1.0, 1.0, 0.05, 8), "#c9bea6", M(0, 1.15, 1.6)]]), tint: merge([[cone(1.8, 1.1, 8), "#ffffff", M(0, 2.95, 0), true]]) };
  },
  tent() { return { fixed: merge([[cyl(0.05, 0.05, 2.4, 5), "#dddddd", M(-1.4, 1.2, -1.4)], [cyl(0.05, 0.05, 2.4, 5), "#dddddd", M(1.4, 1.2, -1.4)], [cyl(0.05, 0.05, 2.4, 5), "#dddddd", M(-1.4, 1.2, 1.4)], [cyl(0.05, 0.05, 2.4, 5), "#dddddd", M(1.4, 1.2, 1.4)], [box(2.2, 0.75, 0.6), "#f2efe6", M(0, 0.38, 0)]]), tint: merge([[cone(2.2, 1.0, 4), "#ffffff", M(0, 2.9, 0, 0, Math.PI / 4, 0)], [box(3.0, 0.3, 3.0), "#ffffff", M(0, 2.3, 0)]]) }; },
  towel() { return { fixed: null, tint: merge([[box(0.9, 0.03, 1.8), "#ffffff", M(0, 0.02, 0)]]) }; },
  sunbather() { return { fixed: merge([[new THREE.SphereGeometry(0.14, 10, 8), "#e8c4a0", M(0, 0.15, 0.75), true], [new THREE.CapsuleGeometry(0.15, 0.9, 4, 8), "#e8c4a0", M(0, 0.15, 0.05, Math.PI / 2, 0, 0), true]]), tint: merge([[box(0.34, 0.12, 0.4), "#ffffff", M(0, 0.2, 0.05)]]) }; },
  // ── atrezo del bosque ──
  deer() {   // ciervo en alerta: cuerpo largo, cuello alto, cabeza con orejas y astas pequeñas
    const b = "#ffffff", d = "#3a2a20";
    return { fixed: merge([[cyl(0.05, 0.035, 0.95, 6), d, M(0.5, 0.47, 0.16)], [cyl(0.05, 0.035, 0.95, 6), d, M(0.5, 0.47, -0.16)], [cyl(0.05, 0.035, 0.95, 6), d, M(-0.55, 0.47, 0.16)], [cyl(0.05, 0.035, 0.95, 6), d, M(-0.55, 0.47, -0.16)],
      [new THREE.SphereGeometry(0.05, 6, 4), "#1c1410", M(1.32, 1.72, 0)], [new THREE.SphereGeometry(0.11, 8, 6), "#f4efe6", M(-0.88, 1.12, 0), true],
      [cyl(0.02, 0.025, 0.45, 4), "#e0d0b0", M(0.98, 2.05, 0.1, 0.35, 0, -0.2)], [cyl(0.02, 0.025, 0.45, 4), "#e0d0b0", M(0.98, 2.05, -0.1, -0.35, 0, -0.2)]]),
      tint: merge([[new THREE.CapsuleGeometry(0.26, 1.05, 6, 12), b, M(-0.02, 1.05, 0, 0, 0, Math.PI / 2), true], [new THREE.CapsuleGeometry(0.1, 0.55, 4, 8), b, M(0.66, 1.42, 0, 0, 0, -0.55), true], [new THREE.CapsuleGeometry(0.11, 0.26, 4, 8), b, M(1.08, 1.74, 0, 0, 0, Math.PI / 2 - 0.25), true],
        [new THREE.ConeGeometry(0.06, 0.22, 5), b, M(0.92, 1.9, 0.13, 0.6, 0, 0)], [new THREE.ConeGeometry(0.06, 0.22, 5), b, M(0.92, 1.9, -0.13, -0.6, 0, 0)]]) };
  },
  fisher() {   // pescador sentado con su caña
    return { fixed: merge([[new THREE.SphereGeometry(0.15, 10, 8), "#e8c4a0", M(0, 1.0, 0), true], [cyl(0.17, 0.08, 0.16, 10), "#5a6a3a", M(0, 1.16, 0), true], [cyl(0.24, 0.24, 0.02, 12), "#5a6a3a", M(0, 1.09, 0)],
      [cyl(0.018, 0.008, 3.2, 5), "#6e5038", M(1.2, 1.3, 0, 0, 0, -1.1)], [cyl(0.004, 0.004, 2.2, 3), "#dddddd", M(2.6, 0.9, 0)], [box(0.5, 0.35, 0.4), "#6b8fb0", M(-0.5, 0.18, 0.3)]]),
      tint: merge([[new THREE.CapsuleGeometry(0.17, 0.3, 4, 8), "#ffffff", M(0, 0.66, 0), true], [cyl(0.09, 0.09, 0.5, 8), "#3a3d46", M(0.25, 0.3, 0.1, 0, 0, Math.PI / 2), true], [cyl(0.09, 0.09, 0.5, 8), "#3a3d46", M(0.25, 0.3, -0.1, 0, 0, Math.PI / 2), true]]) };
  },
  mushrooms() {   // corro de setas rojas con motas blancas
    const f = [], t = [];
    for (let k = 0; k < 5; k++) { const a = k * 2.4, r = 0.2 + hsh(k, 1) * 0.35, s = 0.6 + hsh(k, 2) * 0.6; f.push([cyl(0.05 * s, 0.07 * s, 0.25 * s, 5), "#f4efe6", M(Math.cos(a) * r, 0.12 * s, Math.sin(a) * r), true]); t.push([new THREE.SphereGeometry(0.16 * s, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), "#ffffff", M(Math.cos(a) * r, 0.24 * s, Math.sin(a) * r, 0, 0, 0, 1, 0.75, 1), true]); f.push([new THREE.SphereGeometry(0.035 * s, 4, 3), "#ffffff", M(Math.cos(a) * r + 0.05 * s, 0.34 * s, Math.sin(a) * r)]); }
    return { fixed: merge(f), tint: merge(t) };
  },
  logPile() {
    const f = []; let k = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) { const z = (c - (3 - r) / 2) * 0.42; f.push([cyl(0.2, 0.2, 2.4, 10), k++ % 2 ? "#8a5d3b" : "#7d5233", M(0, 0.2 + r * 0.36, z, Math.PI / 2, 0, 0), true], [cyl(0.17, 0.17, 0.02, 10), "#e0c08a", M(1.21, 0.2 + r * 0.36, z, 0, 0, Math.PI / 2)]); }
    return { fixed: merge(f), tint: null };
  },
  fallenLog() { return { fixed: merge([[cyl(0.32, 0.38, 5, 10), "#6e5038", M(0, 0.3, 0, 0, 0, Math.PI / 2), true], [cyl(0.3, 0.3, 0.02, 10), "#d9b98a", M(2.5, 0.3, 0, 0, 0, Math.PI / 2)], [cyl(0.08, 0.1, 1.2, 6), "#6e5038", M(-0.8, 0.8, 0.2, 0.4, 0, 0.6), true]]), tint: merge([[blob(0.35, 31, 0.3, 8, 5), "#ffffff", M(1.0, 0.62, 0, 0, 0, 0, 1.6, 0.4, 1), true]]) }; },
  picnic() { return { fixed: merge([[box(1.8, 0.08, 0.8), "#9a6a3c", M(0, 0.75, 0)], [box(1.8, 0.06, 0.3), "#9a6a3c", M(0, 0.45, 0.6)], [box(1.8, 0.06, 0.3), "#9a6a3c", M(0, 0.45, -0.6)], [box(0.08, 0.8, 1.6), "#7d5233", M(0.7, 0.38, 0, 0.0, 0, 0)], [box(0.08, 0.8, 1.6), "#7d5233", M(-0.7, 0.38, 0)]]), tint: null }; },
  fence() { return { fixed: merge([[box(0.12, 1.1, 0.12), "#7d5233", M(-1.5, 0.55, 0)], [box(0.12, 1.1, 0.12), "#7d5233", M(1.5, 0.55, 0)], [box(3.1, 0.1, 0.06), "#9a6a3c", M(0, 0.85, 0)], [box(3.1, 0.1, 0.06), "#9a6a3c", M(0, 0.45, 0)]]), tint: null }; },
  camptent() {   // tienda de campaña canadiense
    const g = new THREE.BufferGeometry(); const w = 1.3, h = 1.4, d = 1.6;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-w, 0, d, w, 0, d, 0, h, d, w, 0, -d, -w, 0, -d, 0, h, -d, -w, 0, -d, -w, 0, d, 0, h, d, -w, 0, -d, 0, h, d, 0, h, -d, w, 0, d, w, 0, -d, 0, h, -d, w, 0, d, 0, h, -d, 0, h, d], 3));
    return { fixed: merge([[box(0.5, 0.9, 0.04), "#2b3036", M(0, 0.45, 1.61)]]), tint: merge([[g, "#ffffff"]]) };
  },
  campfire() {   // piedras en corro y leña (la llama se anima aparte)
    const f = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; f.push([new THREE.DodecahedronGeometry(0.18, 0), "#8d8a84", M(Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55)]); }
    f.push([cyl(0.07, 0.07, 0.9, 6), "#6e5038", M(0, 0.15, 0, 0, 0.6, Math.PI / 2 - 0.25)], [cyl(0.07, 0.07, 0.9, 6), "#6e5038", M(0, 0.15, 0, 0, -0.9, Math.PI / 2 + 0.25)]);
    return { fixed: merge(f), tint: null };
  },
  signpost() { return { fixed: merge([[cyl(0.07, 0.08, 2.2, 6), "#7d5233", M(0, 1.1, 0)], [box(1.1, 0.26, 0.05), "#b88a5a", M(0.4, 1.9, 0, 0, 0, 0.08)], [box(1.0, 0.24, 0.05), "#b88a5a", M(-0.35, 1.55, 0.02, 0, 0.5, -0.06)]]), tint: null }; },
  // ── atrezo del cañón ──
  barrel() { return { fixed: merge([[cyl(0.32, 0.32, 0.9, 10), "#8a5d3b", M(0, 0.45, 0), true], [cyl(0.335, 0.335, 0.06, 10), "#3a3d46", M(0, 0.2, 0)], [cyl(0.335, 0.335, 0.06, 10), "#3a3d46", M(0, 0.7, 0)]]), tint: null }; },
  trough() { return { fixed: merge([[box(2.2, 0.5, 0.8), "#7d5233", M(0, 0.45, 0)], [box(2.0, 0.06, 0.6), "#5aa0c0", M(0, 0.62, 0)], [box(0.12, 0.25, 0.7), "#5d4433", M(-0.9, 0.12, 0)], [box(0.12, 0.25, 0.7), "#5d4433", M(0.9, 0.12, 0)]]), tint: null }; },
  hitch() { return { fixed: merge([[box(0.14, 1.0, 0.14), "#7d5233", M(-1.3, 0.5, 0)], [box(0.14, 1.0, 0.14), "#7d5233", M(1.3, 0.5, 0)], [cyl(0.06, 0.06, 2.8, 6), "#9a6a3c", M(0, 0.95, 0, 0, 0, Math.PI / 2)]]), tint: null }; },
  wagon() {   // carreta con toldo
    const f = [[box(3.2, 0.25, 1.4), "#8a5d3b", M(0, 0.95, 0)], [box(3.2, 0.5, 0.08), "#7d5233", M(0, 1.3, 0.68)], [box(3.2, 0.5, 0.08), "#7d5233", M(0, 1.3, -0.68)], [box(1.6, 0.08, 0.1), "#5d4433", M(2.4, 0.7, 0, 0, 0, -0.2)]];
    for (const [x, r] of [[1.1, 0.5], [-1.1, 0.65]]) for (const z of [0.8, -0.8]) f.push([new THREE.TorusGeometry(r, 0.06, 5, 14), "#5d4433", M(x, r, z)], [cyl(0.05, 0.05, r * 2, 5), "#5d4433", M(x, r, z)], [cyl(0.05, 0.05, r * 2, 5), "#5d4433", M(x, r, z, 0, 0, Math.PI / 2)]);
    const tarp = new THREE.CylinderGeometry(0.85, 0.85, 3.0, 12, 1, true, -Math.PI / 2, Math.PI); tarp.rotateZ(Math.PI / 2);
    return { fixed: merge(f), tint: merge([[tarp, "#ffffff", M(0, 1.45, 0), true]]) };
  },
  minecart() { return { fixed: merge([[box(1.3, 0.7, 0.9), "#6a5a4a", M(0, 0.6, 0)], [box(1.15, 0.1, 0.75), "#3a3d46", M(0, 0.98, 0)], [cyl(0.16, 0.16, 0.06, 8), "#2b2c30", M(0.4, 0.18, 0.47, Math.PI / 2, 0, 0)], [cyl(0.16, 0.16, 0.06, 8), "#2b2c30", M(-0.4, 0.18, 0.47, Math.PI / 2, 0, 0)], [cyl(0.16, 0.16, 0.06, 8), "#2b2c30", M(0.4, 0.18, -0.47, Math.PI / 2, 0, 0)], [cyl(0.16, 0.16, 0.06, 8), "#2b2c30", M(-0.4, 0.18, -0.47, Math.PI / 2, 0, 0)]]), tint: merge([[blob(0.45, 41, 0.3, 7, 5), "#ffffff", M(0, 1.0, 0, 0, 0, 0, 1.2, 0.5, 0.8)]]) }; },
  rail() {   // 4 m de vía: dos carriles y traviesas
    const f = [[box(4, 0.08, 0.08), "#8d9196", M(0, 0.2, 0.55)], [box(4, 0.08, 0.08), "#8d9196", M(0, 0.2, -0.55)]];
    for (let k = 0; k < 6; k++) f.push([box(0.22, 0.1, 1.5), "#6e5038", M(-1.7 + k * 0.68, 0.08, 0)]);
    return { fixed: merge(f), tint: null };
  },
  skull() { return { fixed: merge([[new THREE.SphereGeometry(0.22, 8, 6), "#f2ece0", M(0, 0.2, 0, 0, 0, 0, 1.3, 0.8, 0.8), true], [cyl(0.03, 0.05, 0.6, 5), "#f2ece0", M(0.05, 0.3, 0.3, 1.2, 0, 0.3)], [cyl(0.03, 0.05, 0.6, 5), "#f2ece0", M(0.05, 0.3, -0.3, -1.2, 0, 0.3)]]), tint: null }; },
  // ── atrezo de la ciudad ──
  utilityPole() {   // poste de hormigón con travesaño, aisladores y transformador (los cables, aparte)
    return { fixed: merge([[cyl(0.16, 0.22, 10, 8), "#b8b4ac", M(0, 5, 0)], [box(0.16, 0.16, 2.6), "#6a6a6a", M(0, 9.3, 0)], [box(0.16, 0.16, 2.0), "#6a6a6a", M(0, 8.4, 0)],
      [cyl(0.06, 0.06, 0.2, 6), "#e8e4dc", M(0, 9.5, 1.2)], [cyl(0.06, 0.06, 0.2, 6), "#e8e4dc", M(0, 9.5, -1.2)], [cyl(0.06, 0.06, 0.2, 6), "#e8e4dc", M(0, 9.5, 0.4)],
      [cyl(0.35, 0.35, 0.9, 10), "#8a9098", M(0.42, 7.2, 0)], [box(0.25, 0.4, 0.4), "#f2c230", M(0.18, 3.2, 0)]]), tint: null };
  },
  trafficLight() {
    return { fixed: merge([[cyl(0.08, 0.1, 4.6, 8), "#3a3f4a", M(0, 2.3, 0)], [cyl(0.06, 0.06, 3.0, 6), "#3a3f4a", M(1.5, 4.5, 0, 0, 0, Math.PI / 2)], [box(0.36, 1.05, 0.32), "#2b2c30", M(2.8, 4.1, 0)],
      [new THREE.SphereGeometry(0.11, 8, 6), "#4ad060", M(2.8, 3.78, 0.17)], [new THREE.SphereGeometry(0.11, 8, 6), "#5a4a20", M(2.8, 4.1, 0.17)], [new THREE.SphereGeometry(0.11, 8, 6), "#5a2020", M(2.8, 4.42, 0.17)]]), tint: null };
  },
  roadSign() {   // poste con una señal redonda (el color se tiñe: azul, rojo…) y un triángulo de peligro debajo
    return { fixed: merge([[cyl(0.04, 0.04, 2.8, 6), "#9aa0a8", M(0, 1.4, 0)], [cyl(0.47, 0.47, 0.05, 18).rotateX(Math.PI / 2), "#ffffff", M(0, 2.6, 0.01)],
      [new THREE.CylinderGeometry(0.42, 0.42, 0.05, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 6 * 3), "#d94a3a", M(0, 1.85, 0.01)], [new THREE.CylinderGeometry(0.3, 0.3, 0.06, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 6 * 3), "#ffffff", M(0, 1.85, 0.02)]]),
      tint: merge([[cyl(0.42, 0.42, 0.06, 18).rotateX(Math.PI / 2), "#ffffff", M(0, 2.6, 0.03)], [box(0.5, 0.1, 0.07), "#ffffff", M(0, 2.6, 0.05)]]) };
  },
  vending() {   // máquina expendedora (color teñible), escaparate de latas y bandeja
    const f = [[box(1.0, 1.85, 0.75), "#e8e8e4", M(0, 0.93, 0)], [box(0.8, 0.9, 0.05), "#cfe4f0", M(-0.05, 1.3, 0.38)], [box(0.5, 0.15, 0.05), "#2b2c30", M(-0.05, 0.3, 0.38)], [box(0.12, 0.3, 0.05), "#2b2c30", M(0.38, 1.0, 0.38)]];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) f.push([cyl(0.045, 0.045, 0.16, 6), ["#d94a3a", "#3f7fd0", "#f2c230", "#3aa35b", "#e06aa0"][(r + c) % 5], M(-0.37 + c * 0.16, 0.98 + r * 0.25, 0.39)]);
    return { fixed: merge(f), tint: merge([[box(1.02, 0.4, 0.77), "#ffffff", M(0, 1.72, 0)], [box(1.02, 0.5, 0.77), "#ffffff", M(0, 0.25, 0)]]) };
  },
  mailbox() { return { fixed: merge([[cyl(0.06, 0.06, 0.6, 6), "#3a3f4a", M(0, 0.3, 0)]]), tint: merge([[box(0.5, 0.7, 0.4), "#ffffff", M(0, 0.95, 0)], [cyl(0.25, 0.25, 0.4, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), "#ffffff", M(0, 1.3, 0, 0, Math.PI / 2, 0)]]) }; },
  bike() {
    const f = [[new THREE.TorusGeometry(0.32, 0.03, 5, 16), "#2b2c30", M(0.55, 0.35, 0)], [new THREE.TorusGeometry(0.32, 0.03, 5, 16), "#2b2c30", M(-0.55, 0.35, 0)], [box(0.18, 0.05, 0.12), "#2b2c30", M(-0.25, 0.9, 0)], [box(0.05, 0.05, 0.5), "#9aa0a8", M(0.42, 0.95, 0)]];
    return { fixed: merge(f), tint: merge([[box(1.1, 0.05, 0.05), "#ffffff", M(0, 0.6, 0, 0, 0, 0.1)], [box(0.05, 0.6, 0.05), "#ffffff", M(-0.25, 0.6, 0, 0, 0, 0.2)], [box(0.05, 0.6, 0.05), "#ffffff", M(0.42, 0.65, 0, 0, 0, -0.25)]]) };
  },
  busStop() {
    return { fixed: merge([[box(4.2, 0.1, 1.6), "#3a3f4a", M(0, 2.6, 0)], [box(0.1, 2.6, 0.1), "#3a3f4a", M(-2, 1.3, -0.7)], [box(0.1, 2.6, 0.1), "#3a3f4a", M(2, 1.3, -0.7)], [box(4.0, 2.0, 0.05), "#bfe0ec", M(0, 1.4, -0.75)], [box(3.0, 0.1, 0.45), "#9a6a3c", M(0, 0.5, -0.45)]]),
      tint: merge([[box(1.2, 1.9, 0.08), "#ffffff", M(1.4, 1.35, -0.7)]]) };
  },
  car() {   // coche pequeño de ciudad (carrocería teñible)
    const f = [[box(3.4, 0.5, 1.6), "#2b2c30", M(0, 0.42, 0)], [box(1.7, 0.6, 1.5), "#a8c8e0", M(-0.1, 1.25, 0)]];
    for (const [x, z] of [[1.1, 0.78], [-1.1, 0.78], [1.1, -0.78], [-1.1, -0.78]]) f.push([cyl(0.33, 0.33, 0.24, 12).rotateX(Math.PI / 2), "#1c1d20", M(x, 0.33, z)]);
    f.push([box(0.06, 0.18, 0.3), "#fff2c0", M(1.73, 0.75, 0.55)], [box(0.06, 0.18, 0.3), "#fff2c0", M(1.73, 0.75, -0.55)], [box(0.06, 0.15, 0.3), "#d94a3a", M(-1.73, 0.78, 0.55)], [box(0.06, 0.15, 0.3), "#d94a3a", M(-1.73, 0.78, -0.55)]);
    return { fixed: merge(f), tint: merge([[box(3.5, 0.6, 1.62), "#ffffff", M(0, 0.78, 0)], [box(1.9, 0.12, 1.55), "#ffffff", M(-0.1, 1.6, 0)], [box(0.1, 0.62, 1.5), "#ffffff", M(0.78, 1.25, 0)], [box(0.1, 0.62, 1.5), "#ffffff", M(-0.98, 1.25, 0)]]) };
  },
  scooter() {
    return { fixed: merge([[cyl(0.22, 0.22, 0.1, 10).rotateX(Math.PI / 2), "#1c1d20", M(0.6, 0.22, 0)], [cyl(0.22, 0.22, 0.1, 10).rotateX(Math.PI / 2), "#1c1d20", M(-0.6, 0.22, 0)], [box(0.08, 0.9, 0.08), "#9aa0a8", M(0.62, 0.7, 0, 0, 0, -0.25)], [box(0.06, 0.06, 0.6), "#2b2c30", M(0.72, 1.12, 0)], [box(0.6, 0.12, 0.35), "#2b2c30", M(-0.25, 0.78, 0)]]),
      tint: merge([[box(1.0, 0.35, 0.36), "#ffffff", M(-0.2, 0.5, 0)], [box(0.25, 0.5, 0.36), "#ffffff", M(0.48, 0.55, 0, 0, 0, -0.2)]]) };
  },
  bin() { return { fixed: merge([[cyl(0.26, 0.22, 0.9, 10), "#3a5a40", M(0, 0.45, 0)], [cyl(0.28, 0.28, 0.06, 10), "#2b3a2e", M(0, 0.92, 0)]]), tint: null }; },
  stall() {   // puesto de mercado: mesa, cajas de fruta y toldo de rayas (teñible)
    const f = [[box(2.6, 0.08, 1.2), "#9a6a3c", M(0, 0.9, 0)], [box(0.08, 0.9, 0.08), "#7d5233", M(-1.2, 0.45, -0.5)], [box(0.08, 0.9, 0.08), "#7d5233", M(1.2, 0.45, -0.5)], [box(0.08, 0.9, 0.08), "#7d5233", M(-1.2, 0.45, 0.5)], [box(0.08, 0.9, 0.08), "#7d5233", M(1.2, 0.45, 0.5)],
      [cyl(0.05, 0.05, 2.4, 6), "#7d5233", M(-1.25, 1.2, -0.55)], [cyl(0.05, 0.05, 2.4, 6), "#7d5233", M(1.25, 1.2, -0.55)]];
    const fruit = ["#e8892a", "#d94a3a", "#f2c230", "#6fa848", "#8e5bc4"];
    for (let k = 0; k < 5; k++) { f.push([box(0.45, 0.2, 0.4), "#b88a5a", M(-1.0 + k * 0.5, 1.04, 0.15)], [box(0.38, 0.1, 0.33), fruit[k], M(-1.0 + k * 0.5, 1.16, 0.15)]); }
    return { fixed: merge(f), tint: merge([[box(2.9, 0.08, 1.6), "#ffffff", M(0, 2.4, 0.1, -0.25, 0, 0)], [box(2.9, 0.3, 0.04), "#ffffff", M(0, 2.25, 0.9)]]) };
  },
  cow() {   // vaca (manchas teñibles: el cuerpo lleva el color)
    const d = "#2b2420";
    return { fixed: merge([[cyl(0.08, 0.07, 0.8, 6), d, M(0.55, 0.4, 0.22)], [cyl(0.08, 0.07, 0.8, 6), d, M(0.55, 0.4, -0.22)], [cyl(0.08, 0.07, 0.8, 6), d, M(-0.6, 0.4, 0.22)], [cyl(0.08, 0.07, 0.8, 6), d, M(-0.6, 0.4, -0.22)],
      [box(0.36, 0.32, 0.34), "#f2e6d8", M(1.12, 1.0, 0)], [box(0.16, 0.14, 0.3), "#e8a0a0", M(1.32, 0.92, 0)], [cyl(0.03, 0.02, 0.3, 4), "#f2ece0", M(1.05, 1.25, 0.18, 0.6, 0, 0)], [cyl(0.03, 0.02, 0.3, 4), "#f2ece0", M(1.05, 1.25, -0.18, -0.6, 0, 0)]]),
      tint: merge([[new THREE.CapsuleGeometry(0.38, 1.1, 6, 10), "#ffffff", M(0, 1.0, 0, 0, 0, Math.PI / 2), true], [box(0.3, 0.32, 0.3), "#ffffff", M(0.92, 1.05, 0)]]) };
  },
  canoe() { const hull = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); return { fixed: merge([[box(0.5, 0.06, 0.6), "#8a5d3b", M(0.5, 0.28, 0)], [box(0.5, 0.06, 0.6), "#8a5d3b", M(-0.6, 0.28, 0)]]), tint: merge([[hull, "#ffffff", M(0, 0.35, 0, 0, 0, 0, 2.3, 0.45, 0.42), true]]) }; },
  // ── versiones lejanas (pocos triángulos): se dibujan en lugar de la pieza cuando está lejos de la cámara ──
  mapleLow() { return { fixed: merge([[cyl(0.22, 0.32, 3.6, 5), "#5d4433", M(0, 1.8, 0)]]), tint: merge([[blob(3.0, 4, 0.15, 7, 5), "#ffffff", M(0.1, 5.0, 0, 0, 0, 0, 1.15, 0.95, 1.1), true]]) }; },
  pineLow() { return { fixed: merge([[cyl(0.16, 0.28, 2.6, 5), "#5b4130", M(0, 1.3, 0)]]), tint: merge([[cone(2.7, 4.2, 7), "#ffffff", M(0, 4.0, 0), true], [cone(1.8, 3.4, 7), "#ffffff", M(0, 6.6, 0), true]]) }; },
  birchLow() { return { fixed: merge([[cyl(0.14, 0.19, 6.4, 5), "#efeee8", M(0, 3.2, 0)]]), tint: merge([[blob(1.6, 8, 0.15, 7, 5), "#ffffff", M(0, 5.4, 0, 0, 0, 0, 1, 1.5, 1), true]]) }; },
  stonePineLow() { return { fixed: merge([[cyl(0.24, 0.34, 5.6, 5), "#6e5038", M(0, 2.8, 0)]]), tint: merge([[blob(3.6, 1, 0.12, 8, 5), "#ffffff", M(0, 6.4, 0, 0, 0, 0, 1.35, 0.42, 1.25), true]]) }; },
  palmLow() { const t = []; for (let k = 0; k < 6; k++) t.push([frond(3.6), "#ffffff", M(0.2, 9.3, 0, 0, -k * 1.05, -0.3)]); return { fixed: merge([[cyl(0.18, 0.24, 9.4, 5), "#7a5c3c", M(0.2, 4.7, 0, 0, 0, -0.04)]]), tint: merge(t) }; },
  bushLow() { return { fixed: null, tint: merge([[blob(1.1, 10, 0.2, 7, 5), "#ffffff", M(0, 0.55, 0, 0, 0, 0, 1.4, 0.8, 1.2), true]]) }; },
  cypressLow() { return { fixed: null, tint: merge([[blob(1, 21, 0.1, 6, 6), "#ffffff", M(0, 4.0, 0, 0, 0, 0, 1.1, 4.0, 1.1), true]]) }; },
  person() {
    // una persona «de dibujo»: cabeza grande con pelo, cuello, tronco que se estrecha, brazos con manos, dos piernas y zapatos
    const skin = "#e8c4a0", hair = ["#3a2a20", "#6a4a2a", "#c9a060", "#1d1a18"][0];
    return { fixed: merge([[new THREE.SphereGeometry(0.17, 8, 6), skin, M(0, 1.56, 0), true], [new THREE.SphereGeometry(0.178, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2.1), hair, M(0, 1.6, -0.015), true],
        [cyl(0.05, 0.06, 0.1, 5), skin, M(0, 1.38, 0), true], [new THREE.SphereGeometry(0.045, 4, 3), skin, M(0.27, 0.78, 0), true], [new THREE.SphereGeometry(0.045, 4, 3), skin, M(-0.27, 0.78, 0), true],
        [cyl(0.06, 0.055, 0.5, 6), "#3a3d46", M(0.08, 0.36, 0), true], [cyl(0.06, 0.055, 0.5, 6), "#3a3d46", M(-0.08, 0.36, 0), true],
        [box(0.11, 0.07, 0.2), "#2b2433", M(0.08, 0.04, 0.04)], [box(0.11, 0.07, 0.2), "#2b2433", M(-0.08, 0.04, 0.04)]]),
      tint: merge([[cyl(0.15, 0.2, 0.6, 8), "#ffffff", M(0, 1.04, 0), true], [new THREE.SphereGeometry(0.15, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), "#ffffff", M(0, 1.3, 0, 0, 0, 0, 1.25, 0.6, 1), true],
        [cyl(0.05, 0.045, 0.5, 6), "#ffffff", M(0.23, 1.03, 0, 0, 0, 0.16), true], [cyl(0.05, 0.045, 0.5, 6), "#ffffff", M(-0.23, 1.03, 0, 0, 0, -0.16), true]]) };
  },
};

/** Dos geometrías de merge() en una, con la máscara de tinte (0: color fijo, 1: el de cada ejemplar) */
function masked(a, b) {
  const out = new THREE.BufferGeometry(), n = a.attributes.position.count, N = n + b.attributes.position.count;
  for (const k of ["position", "normal", "color"]) { const v = new Float32Array(N * 3); v.set(a.attributes[k].array); v.set(b.attributes[k].array, n * 3); out.setAttribute(k, new THREE.BufferAttribute(v, 3)); }
  out.setAttribute("aTint", new THREE.BufferAttribute(new Float32Array(N).fill(1, n), 1)); out.computeBoundingSphere();
  return out;
}

/** Coloca muchos ejemplares de una pieza: list = [[x, y, z, giro, escala, color?]].
    Los reparte en zonas de TILE m: cada zona es una malla con su esfera, y cada vista dibuja solo las zonas que ve. */
const TILE = 360, TILE_SMALL = 140, TILE_TREE = 200, SMALL = new Set(["bin", "scooter", "barrel", "trough", "hitch", "skull", "mushrooms", "fence", "signpost", "picnic", "tuft", "pot", "bench", "towel", "sunbather", "cafe", "buoy", "lamp", "tyres", "umbrella"]);
export function scatter(group, kind, list, opt = {}) {
  if (!list.length) return null;
  const K = !opt.noKit && KITMAP[kind];
  if (K && kitHas(K.names) && PROPS[kind + "Low"]) {   // de cerca, el modelo del kit; de lejos, la pieza sencilla de siempre
    const near = kitScatter(group, K.names, list.map(it => [it[0], it[1], it[2], it[3], Array.isArray(it[4]) ? 1 : it[4] || 1, K.tint ? it[5] : null]), { tint: K.tint, name: kind, shadow: opt.shadow !== false });
    const low = scatter(group, kind + "Low", list, { ...opt, noKit: true }) || [];
    for (const m of low) { m.userData.lod = "low"; m.userData.lodD = 120; }
    for (const m of near) m.userData.lodD = 120;   // los del kit pesan más: solo de cerca
    return [...near, ...low];
  }
  const P = (PROPS[kind])(), mats = [];
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: opt.double || P.double ? THREE.DoubleSide : THREE.FrontSide });
  if (/tree|pine|palm|maple|birch|bush|cypress|oak|poplar|grass|reed|fern|willow|cactus|flower|hedge|olive|cedar|fir|spruce|bamboo|banana/i.test(kind)) mat.userData.sway = /grass|reed|flower|fern/i.test(kind) ? 0.06 : 0.018;   // se mece con el viento
  const tiles = new Map();
  if (opt.keepOrder) tiles.set("all", list.map((it, i) => [it, i]));
  else list.forEach((it, i) => { const ts = opt.tile || (SMALL.has(kind) ? TILE_SMALL : PROPS[kind + "Low"] ? TILE_TREE : TILE), k = Math.floor(it[0] / ts) + "," + Math.floor(it[2] / ts); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push([it, i]); });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  // la versión lejana se elige por zonas: con todo en una sola (keepOrder) y muy repartido, una pieza cercana saldría sencilla
  let span = 0; if (opt.keepOrder) { let a = 1e9, b = -1e9, d = 1e9, f = -1e9; for (const it of list) { a = Math.min(a, it[0]); b = Math.max(b, it[0]); d = Math.min(d, it[2]); f = Math.max(f, it[2]); } span = Math.hypot(b - a, f - d); }
  const LOW = PROPS[kind + "Low"] && span < 300 ? PROPS[kind + "Low"]() : null;
  // la parte de color fijo y la que se tiñe, en una sola pieza: una llamada de dibujo en vez de dos (aTint: cuánto toma del color de cada ejemplar)
  const whole = p => p.fixed && p.tint ? masked(p.fixed, p.tint) : p.fixed || p.tint, both = p => !!(p.fixed && p.tint);
  const parts = [[whole(P), !!P.tint, "", both(P)]]; if (LOW) parts.push([whole(LOW), !!LOW.tint, "low", both(LOW)]);
  const matM = parts.some(p => p[3]) ? mat.clone() : null; if (matM) matM.userData.mask = true;
  for (const items of tiles.values()) {
    for (const [g, tint, lod, mask] of parts) {
      if (!g) continue;
      const im = new THREE.InstancedMesh(g, mask ? matM : mat, items.length);
      im.castShadow = opt.shadow !== false && !lod; im.receiveShadow = true; im.name = kind;
      if (LOW) { im.userData.lod = lod || "near"; if (/^house/.test(kind)) im.userData.lodD = 300; }
      items.forEach(([[x, y, z, rot, s, col, sy]], i) => {
        q.setFromAxisAngle(up, rot || 0);
        if (Array.isArray(s)) sc.set(...s); else sc.set(s || 1, sy || s || 1, s || 1);
        m.compose(pos.set(x, y, z), q, sc);
        im.setMatrixAt(i, m); if (tint) im.setColorAt(i, c.set(col || "#ffffff"));
      });
      im.computeBoundingSphere();
      group.add(im); mats.push(im);
    }
  }
  return mats;
}
