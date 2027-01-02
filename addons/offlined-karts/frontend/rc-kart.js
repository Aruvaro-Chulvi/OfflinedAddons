/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — el kart: modelo, física de juego y cámara
   Física arcade rápida: mucho agarre y volante inmediato. Avanza SIEMPRE a pasos
   iguales (TICK), así la misma carrera da el mismo resultado en cualquier equipo.
   Girando a buena velocidad, el freno lo pone de lado hasta que se suelta el volante; en
   recta solo frena. Rozar la valla cuesta poco; dársela de frente, mucho.
   El kart sigue su sitio en la pista (muestra más cercana en una ventana), así
   nunca se confunde con otro trozo de la pista que pase cerca.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { SIDEWALK, STEP, lateral, wrapI } from "./rc-track.js";

/** El paso de la física (s): fijo, no depende de los fotogramas */
export const TICK = 1 / 120;
/** vmax: la punta en llano · lift0 + lift1 · velocidad: lo que frena levantar el pie (m/s²), entre rodar libre y pisar el freno
 *  g: la gravedad en los saltos (más que la real: vuelos cortos y con peso) */
export const K = {
  vmax: 56, brake: 34, rev: 9, turn: 2.9, grip: 36, g: 17,
  half: 0.78, boostV: 1.15, lift0: 1, lift1: 0.165, drag1: 0.02, drag2: 0.0008, curb: 0.16, wheelW: 1.03, wheelL: 1.7,
};
/** Lo que empuja el motor según la velocidad: [m/s, m/s²]. Fuerte al salir y, arriba, sigue empujando más suave */
export const ENG = [[0, 18], [14, 16], [28, 11.5], [42, 8], [56, 3.7], [64, 0]];
const engine = v => { if (v <= 0) return ENG[0][1]; for (let i = 1; i < ENG.length; i++) if (v < ENG[i][0]) { const [a, p] = ENG[i - 1], [b, q] = ENG[i]; return p + (q - p) * (v - a) / (b - a); } return 0; };
/** Las marchas: hasta qué parte de la punta llega cada una, y lo que el motor deja de empujar al subir (de lado, más) */
export const GEARS = [0, 0.2, 0.38, 0.56, 0.74, 0.92, 9], SHIFT = { t: 0.1, slide: 0.2 };
/** De frente se pierde casi todo; de lado, casi nada. Mientras sigues pegado, frena según lo que aprietes contra ella */
export const WALL = { vHit: 1.2, base: 0.02, perAng: 1.3, pow: 1.5, vStun: 7, stun: 0.3, drag: 1.5, mu: 0.45, rMax: 2.4 };   // rMax: lo más rápido que endereza el morro (rad/s)
/** El volante: segundos del centro al tope (y al volver) */
export const STEER = { tFull: 0.09 };
/** Agarrando (la única conducción: la misma para todos): dos ejes, cada uno con su agarre y su carga, e inercia de giro */
export const PH = {
  A: 1.15, B: 1.35, Iz: 2,        // del centro al eje de delante y al de detrás (m); inercia de giro por unidad de masa (m²)
  H: 0.03,                           // altura del centro de gravedad / batalla: cuánto peso pasa de un eje a otro
  PK: 0.065, lo: 0.84,               // ángulo de deriva del pico de agarre (≈ 4°) y lo que queda muy pasado del pico
  steerA: 0.075, steerB: 95, steerC: 90,   // giro de las ruedas a fondo: steerA + steerB / (v² + steerC) radianes; justo lo que da todo el agarre, así cada punto de volante cuenta
  hand: 40,                          // con cuánta fuerza (1/s) el morro busca el giro que toca a cada punto de volante: sin vaivenes, la misma curva sale siempre igual
};
/** El derrape empieza al pisar el freno a más de esta velocidad (m/s; 19 ≈ 68 km/h) cuando ya se está girando */
export const DRIFT_V = 19;
/** Derrapando manda la TRAYECTORIA (por dónde va el coche) y el morro va por delante unos grados. Todo sale de un solo valor,
 *  `sl` (0 agarrado … 1 de lado): sube mientras se pisa el freno y, al soltarlo, SE QUEDA donde estaba mientras se siga girando:
 *  un solo derrape dura toda la curva. El freno lo abre más, aflojar el volante lo cierra y soltarlo lo termina.
 *  Cuanto más se alarga, más velocidad cuesta: compensa en las curvas cerradas, no en todas.
 *  Al soltar el volante, morro y trayectoria se juntan enseguida: no se gira nada que no pidas. */
export const DR = {
  lean0: 0.2, lean1: 0.13,           // lo que hay que llevar girando antes de que el freno lo suelte (s), y lo que baja a mucha velocidad
  tIn: 0.24, tOut: 0.75, kick: 0.15, // lo que tarda en ponerse de lado, en volver a agarrar, y lo mínimo que empuja un toque (s)
  k0: 0.55, k1: 0.9,                 // al soltar el freno sin dejar de girar, entre qué valores de `sl` se mantiene
  s0: 0.25, s1: 0.65,                // con menos volante que s0 se acaba; desde s1 se mantiene entero
  vEnd: 12,                          // m/s: más despacio ya no se sostiene
  long: 12, longT0: 0.5, longT: 1,    // m/s² (a 160 km/h): lo que frena además un derrape largo, desde cuándo y lo que tarda en notarse del todo (s)
  more: 0.42,                        // de lado, la curva se cierra este tanto más que agarrando
  b0: 0.1, b1: 0.3, bHold: 0.14, tHold: 1.2,   // el ángulo del morro (rad): con poco volante, lo que suma a tope y lo que crece si se sigue frenando
  bLift: 0.09,                       // sin gas, algo más cruzado
  w: 9, bvMax: 1.2, rMax: 2.8, wMax: 2.6,      // rapidez con la que el morro busca su ángulo, y límites para que nunca haya un giro brusco (rad/s)
  bite: 6.5, biteC: 10, aBite: 45,   // al soltar el volante: rapidez con la que se juntan morro y trayectoria (con contravolante, más) y el tope de la trayectoria (m/s²)
  back: 0.7, backC: 0.88, tBite: 0.16, tBiteC: 0.06,   // de lo que hay que juntar, cuánto pone el morro volviendo (el resto, la trayectoria) y lo que tarda en morder
  push: 9.5, l1: 5, brk: 13,         // m/s²: lo que empuja el motor de lado (a poca velocidad menos que agarrando; a mucha, algo más), lo que frena ir cruzado y lo que frena pisar el freno
};

/** Junta los hijos directos de un grupo en UNA malla con el color de cada material en los vértices (una llamada de dibujo) */
export function mergeColored(g, skip = new Set(), opts = {}) {
  const list = [];
  for (const o of [...g.children]) {
    if (!o.isMesh || skip.has(o.material)) continue;
    o.updateMatrix();
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    list.push([geo, o.material.color || new THREE.Color(1, 1, 1)]); g.remove(o);
  }
  if (!list.length) return null;
  let n = 0; for (const [q] of list) n += q.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fat = list.some(([q]) => q.attributes.aFat) ? new Float32Array(n) : null; let k = 0;
  for (const [q, c] of list) { const m = q.attributes.position.count; pos.set(q.attributes.position.array, k * 3); nor.set(q.attributes.normal.array, k * 3); for (let i = 0; i < m; i++) { col[(k + i) * 3] = c.r; col[(k + i) * 3 + 1] = c.g; col[(k + i) * 3 + 2] = c.b; } if (fat && q.attributes.aFat) fat.set(q.attributes.aFat.array, k); k += m; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); if (fat) geo.setAttribute("aFat", new THREE.BufferAttribute(fat, 1)); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, opts.material || new THREE.MeshLambertMaterial({ vertexColors: true, side: opts.side || THREE.FrontSide })); mesh.castShadow = true; g.add(mesh);
  return mesh;
}

/** Caja con las esquinas redondeadas (para formas gruesas de dibujo animado) */
export function roundedBox(w, h, d, r, seg = 2) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute("normal"); const m = mergeVerts(g); m.computeVertexNormals(); return m;
}
function mergeVerts(g) {   // une los vértices repetidos de una BoxGeometry (para que se sombree suave)
  const p = g.attributes.position, map = new Map(), pos = [], idx = [], remap = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } remap[i] = j; }
  const src = g.index.array; for (let i = 0; i < src.length; i++) idx.push(remap[src[i]]);
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o;
}

/** Las pegatinas que se pueden elegir (dibujadas, con contorno de tinta) */
export const STICKERS = ["star", "bolt", "heart", "flame", "flower", "paw"];
function drawSticker(g, k, cx, cy, R) {
  g.lineWidth = R * 0.14; g.strokeStyle = "#231d2b"; g.lineJoin = "round";
  const path = () => {
    g.beginPath();
    if (k === "star") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.42 : R; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
    else if (k === "bolt") { const p = [[0.15, -1], [-0.55, 0.1], [-0.05, 0.1], [-0.25, 1], [0.6, -0.2], [0.1, -0.2], [0.35, -1]]; p.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, cx + x * R, cy + y * R)); g.closePath(); }
    else if (k === "heart") { g.moveTo(cx, cy + R * 0.85); g.bezierCurveTo(cx - R * 1.3, cy - R * 0.1, cx - R * 0.6, cy - R * 1.1, cx, cy - R * 0.4); g.bezierCurveTo(cx + R * 0.6, cy - R * 1.1, cx + R * 1.3, cy - R * 0.1, cx, cy + R * 0.85); }
    else if (k === "flame") { g.moveTo(cx, cy - R); g.bezierCurveTo(cx + R * 0.9, cy - R * 0.1, cx + R * 0.8, cy + R * 0.9, cx, cy + R * 0.9); g.bezierCurveTo(cx - R * 0.8, cy + R * 0.9, cx - R * 0.9, cy, cx - R * 0.2, cy - R * 0.4); g.quadraticCurveTo(cx - R * 0.1, cy - R * 0.1, cx, cy - R); }
    else if (k === "flower") { for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; g.moveTo(cx + Math.cos(a) * R * 0.55 + R * 0.42, cy + Math.sin(a) * R * 0.55); g.arc(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, R * 0.42, 0, Math.PI * 2); } }
    else { g.moveTo(cx + R * 0.55, cy + R * 0.35); g.ellipse(cx, cy + R * 0.35, R * 0.55, R * 0.45, 0, 0, Math.PI * 2); for (const [x, y] of [[-0.62, -0.25], [-0.22, -0.7], [0.22, -0.7], [0.62, -0.25]]) { g.moveTo(cx + x * R + R * 0.22, cy + y * R); g.arc(cx + x * R, cy + y * R, R * 0.22, 0, Math.PI * 2); } }
  };
  const fill = { star: "#f2c230", bolt: "#ffd84a", heart: "#e8403a", flame: "#f08a2a", flower: "#e86aa8", paw: "#9a6ad0" }[k];
  path(); g.fillStyle = fill; g.fill(); g.stroke();
  if (k === "flower") { g.beginPath(); g.arc(cx, cy, R * 0.32, 0, Math.PI * 2); g.fillStyle = "#ffe27a"; g.fill(); g.stroke(); }
  if (k === "flame") { g.beginPath(); g.ellipse(cx, cy + R * 0.4, R * 0.3, R * 0.42, 0, 0, Math.PI * 2); g.fillStyle = "#ffe27a"; g.fill(); }
}
const _plates = new Map();
/** Textura del dorsal: a la izquierda el número en un disco blanco, a la derecha la pegatina (fondo transparente) */
function plateTex(num, sticker) {
  const key = num + ":" + sticker;
  if (_plates.has(key)) return _plates.get(key);
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d");
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#231d2b"; g.stroke();
  g.fillStyle = "#231d2b"; g.font = "900 64px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(num), 64, 68, 96);
  drawSticker(g, STICKERS[sticker] || "star", 192, 64, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  _plates.set(key, t); return t;
}

/** look: un color (como antes) o { c: carrocería, h: casco, n: dorsal, s: pegatina } */
export function kartModel(look = "#d94a3a") {
  if (typeof look === "string") look = { c: look };
  const color = look.c || "#d94a3a";
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color }), dark = new THREE.MeshLambertMaterial({ color: 0x2c2f3a });
  const light = new THREE.MeshLambertMaterial({ color: 0xf6f3ea }), helmetM = new THREE.MeshLambertMaterial({ color: look.h || 0xf6f3ea }), metal = new THREE.MeshLambertMaterial({ color: 0xb9c0cc });
  const rubber = new THREE.MeshLambertMaterial({ color: 0x24252c }), visor = new THREE.MeshLambertMaterial({ color: 0x2a3b55 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const rb = (w, h, d, r, mat, x, y, z, rx, ry, rz) => add(roundedBox(w, h, d, r), mat, x, y, z, rx, ry, rz);
  // ── un monoplaza de fórmula «de dibujo»: morro largo, alerones con derivas, pontones, halo y ruedas grandes ──
  const tube = (x0, y0, z0, x1, y1, z1, r, mat) => { const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), L = v.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 6), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.castShadow = true; g.add(m); return m; };
  // el suelo plano, el monocasco y el morro
  rb(3.05, 0.06, 1.34, 0.03, dark, -0.18, 0.1, 0);
  rb(0.9, 0.06, 0.7, 0.03, dark, 1.4, 0.13, 0);
  rb(1.7, 0.44, 0.66, 0.16, body, 0.32, 0.4, 0);                                             // el monocasco
  { const nose = new THREE.CylinderGeometry(0.1, 0.24, 1.05, 14); nose.rotateZ(Math.PI / 2); nose.scale(1, 0.62, 1); add(nose, body, 1.66, 0.4, 0, 0, 0, 0.13); }
  add(new THREE.SphereGeometry(0.1, 10, 6), dark, 2.17, 0.33, 0, 0, 0, 0).scale.set(1, 0.6, 1);
  // el alerón delantero: dos planos y las derivas
  rb(0.46, 0.05, 1.96, 0.02, dark, 2.12, 0.15, 0);
  rb(0.32, 0.05, 1.8, 0.02, body, 2.02, 0.24, 0, 0, 0, 0.28);
  rb(0.24, 0.04, 1.64, 0.02, light, 1.96, 0.31, 0, 0, 0, 0.42);
  for (const sg of [1, -1]) { rb(0.56, 0.3, 0.04, 0.02, dark, 2.08, 0.26, sg * 0.98); rb(0.4, 0.06, 0.05, 0.02, body, 2.1, 0.4, sg * 0.98); tube(2.02, 0.17, sg * 0.1, 1.9, 0.34, sg * 0.08, 0.025, dark); }
  // los pontones con su toma de aire, y el capó que baja hasta atrás con su aleta de tiburón
  for (const sg of [1, -1]) {
    rb(1.25, 0.36, 0.44, 0.15, body, -0.15, 0.38, sg * 0.5);
    rb(0.08, 0.24, 0.32, 0.06, dark, 0.47, 0.42, sg * 0.5);                                   // la boca
    rb(0.9, 0.12, 0.3, 0.05, light, -0.2, 0.22, sg * 0.56);                                   // el bajo del pontón (rebaje)
  }
  rb(1.15, 0.46, 0.52, 0.18, body, -0.85, 0.6, 0, 0, 0, 0.12);
  rb(0.7, 0.3, 0.34, 0.12, body, -1.55, 0.48, 0, 0, 0, 0.1);
  rb(1.05, 0.34, 0.035, 0.015, body, -1.25, 0.92, 0, 0, 0, 0.12);                           // la aleta
  rb(0.36, 0.36, 0.32, 0.12, body, -0.36, 1.02, 0);                                          // la toma de aire sobre el piloto
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), dark, -0.2, 1.04, 0, 0, 0, Math.PI / 2);
  // el halo
  { const h = new THREE.TorusGeometry(0.33, 0.035, 6, 20, Math.PI * 1.25); h.rotateX(Math.PI / 2); add(h, dark, 0.12, 0.88, 0, 0, Math.PI * 0.375 + Math.PI, 0); tube(0.62, 0.6, 0, 0.44, 0.88, 0, 0.035, dark); }
  // retrovisores
  for (const sg of [1, -1]) { tube(0.48, 0.6, sg * 0.3, 0.5, 0.72, sg * 0.44, 0.018, dark); rb(0.06, 0.09, 0.18, 0.02, body, 0.5, 0.75, sg * 0.46); }
  // el alerón de atrás: plano, flap, derivas, pilón; el difusor y la luz de lluvia
  rb(0.38, 0.05, 1.12, 0.02, body, -1.98, 0.98, 0);
  rb(0.26, 0.05, 1.12, 0.02, light, -1.86, 1.1, 0, 0, 0, -0.35);
  for (const sg of [1, -1]) rb(0.66, 0.66, 0.04, 0.02, dark, -1.92, 0.8, sg * 0.58);
  tube(-1.86, 0.55, 0, -1.9, 0.96, 0, 0.04, dark);
  rb(0.5, 0.05, 0.9, 0.02, dark, -1.9, 0.62, 0);                                             // ala inferior
  rb(0.5, 0.05, 1.0, 0.02, dark, -1.85, 0.18, 0, 0, 0, -0.35);                              // difusor
  add(new THREE.BoxGeometry(0.04, 0.08, 0.16), new THREE.MeshBasicMaterial({ color: 0xff3a2c }), -2.06, 0.44, 0);
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 10), metal, -1.86, 0.48, 0, 0, 0, Math.PI / 2);   // el escape
  // suspensiones (brazos en doble triángulo hasta las ruedas)
  for (const [wx, wz, wy] of [[1.3, 0.8, 0.34], [-1.32, 0.8, 0.38]]) for (const sg of [1, -1]) {
    const cz = sg * 0.3, x0 = wx > 0 ? wx - 0.12 : wx + 0.12;
    tube(x0 - 0.18, wy + 0.1, cz, wx, wy + 0.12, sg * (wz - 0.12), 0.022, dark); tube(x0 + 0.18, wy + 0.1, cz, wx, wy + 0.12, sg * (wz - 0.12), 0.022, dark);
    tube(x0 - 0.18, wy - 0.12, cz, wx, wy - 0.1, sg * (wz - 0.12), 0.022, dark); tube(x0 + 0.18, wy - 0.12, cz, wx, wy - 0.1, sg * (wz - 0.12), 0.022, dark);
  }
  // el piloto: hombros con el mono del color del coche, guantes en el volante y el casco que asoma
  for (const sg of [1, -1]) add(new THREE.SphereGeometry(0.13, 10, 6), body, -0.12, 0.66, sg * 0.18).scale.set(1, 0.8, 1);
  add(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 10), dark, -0.08, 0.72, 0);
  rb(0.06, 0.12, 0.22, 0.03, dark, 0.32, 0.68, 0);                                           // volante
  for (const sg of [1, -1]) add(new THREE.SphereGeometry(0.05, 8, 5), dark, 0.3, 0.7, sg * 0.12);
  const helm = add(new THREE.SphereGeometry(0.22, 16, 10), helmetM, -0.06, 0.88, 0);
  add(new THREE.SphereGeometry(0.224, 14, 6, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.38, Math.PI * 0.24), visor, -0.06, 0.88, 0, 0, Math.PI, 0);
  // el dibujo del casco (lo elige cada uno): 0 liso, 1 una franja, 2 dos franjas, 3 un anillo con remate arriba
  const dsg = look.d ?? 1;
  if (dsg === 1) add(new THREE.TorusGeometry(0.221, 0.016, 4, 20), body, -0.06, 0.88, 0, 0, 0, Math.PI / 2);
  if (dsg === 2) for (const sg of [1, -1]) add(new THREE.TorusGeometry(0.21, 0.014, 4, 20), body, -0.06, 0.88, sg * 0.07, 0, 0, Math.PI / 2);
  if (dsg === 3) { add(new THREE.TorusGeometry(0.212, 0.018, 4, 22), body, -0.06, 0.95, 0, Math.PI / 2, 0, 0); add(new THREE.SphereGeometry(0.06, 8, 6), body, -0.06, 1.1, 0); }
  add(new THREE.CapsuleGeometry(0.018, 0.08, 2, 6), light, 0.1, 0.96, 0.06, 0.5, 0, 0.3);
  // ruedas grandes de fórmula: neumático con franja en el flanco, llanta oscura con aro de color
  const tyre = (r, w) => { const pts = []; const rr = Math.min(0.11, w * 0.32); for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + k / 6 * Math.PI; pts.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, Math.sin(a) * (w / 2))); } pts.unshift(new THREE.Vector2(r * 0.62, -w / 2)); pts.push(new THREE.Vector2(r * 0.62, w / 2)); const t = new THREE.LatheGeometry(pts, 18); t.rotateX(Math.PI / 2); return t; };
  const tF = tyre(0.34, 0.32), tR = tyre(0.38, 0.44);
  const rim = (r, w) => { const c = new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 0.86, 14); c.rotateX(Math.PI / 2); return c; };
  const rF = rim(0.34, 0.32), rR = rim(0.38, 0.44), hub = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8).rotateX(Math.PI / 2);
  const wheels = [], dirtM = new THREE.MeshLambertMaterial({ color: 0x7a5a3a, transparent: true, opacity: 0, depthWrite: false });
  for (const [x, z, front] of [[1.3, 0.8, 1], [1.3, -0.8, 1], [-1.32, 0.8, 0], [-1.32, -0.8, 0]]) {
    const r = front ? 0.34 : 0.38, w0 = front ? 0.32 : 0.44;
    const piv = new THREE.Group(); piv.position.set(x, r, z); g.add(piv);
    const w = new THREE.Group(); piv.add(w);
    const t = new THREE.Mesh(front ? tF : tR, rubber); t.castShadow = true; w.add(t);
    const dz = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, r * 0.13, 4, 18), dirtM); dz.position.z = Math.sign(z) * (w0 / 2 - 0.02); w.add(dz);   // el barro (aparece al pisar tierra)
    const sideZ = Math.sign(z) * (w0 / 2 + 0.002);
    const ringG = new THREE.TorusGeometry(r * 0.8, 0.018, 4, 24); ringG.setAttribute("aFat", new THREE.BufferAttribute(new Float32Array(ringG.attributes.position.count).fill(0.018), 1));   // su grosor: rc-toon no la deja bajar de píxel y medio
    const ring = new THREE.Mesh(ringG, light); ring.position.z = sideZ; w.add(ring);   // la franja del flanco
    w.add(new THREE.Mesh(front ? rF : rR, dark));
    const rr = new THREE.Mesh(new THREE.TorusGeometry(r * 0.6, 0.03, 4, 20), body); rr.position.z = Math.sign(z) * (w0 * 0.43); w.add(rr);
    for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, r * 1.15, 0.03), metal); sp.rotation.z = k * Math.PI / 6 * 2; sp.position.z = Math.sign(z) * (w0 * 0.42); w.add(sp); }
    const h = new THREE.Mesh(hub, body); h.position.z = Math.sign(z) * (w0 * 0.45); w.add(h);
    wheels.push({ piv, w, front, r });
  }
  // brillo del turbo (dos bolitas detrás)
  const spark = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const sparks = [add(new THREE.SphereGeometry(0.1, 8, 6), spark, -2.02, 0.48, 0.06), add(new THREE.SphereGeometry(0.1, 8, 6), spark, -2.02, 0.48, -0.06)];
  sparks.forEach(s => (s.castShadow = false));
  // el dorsal (número) en el morro y en los pontones, con la pegatina al lado: una malla con su textura
  {
    const quads = [], add4 = (pts, uv) => quads.push([pts, uv]);
    const nU = [0, 0, 0.5, 1], sU = [0.5, 0, 1, 1];
    // morro: el número, plano y mirando arriba
    add4([[1.3, 0.52, -0.16], [1.68, 0.47, -0.13], [1.68, 0.47, 0.13], [1.3, 0.52, 0.16]], nU);
    for (const sg of [1, -1]) {
      const z = sg * 0.725;   // costados de los pontones: número delante; la pegatina en el capó
      const quad = (x0, x1, uv, y0 = 0.27, y1 = 0.52, zz = z) => add4(sg > 0 ? [[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]] : [[x1, y0, zz], [x0, y0, zz], [x0, y1, zz], [x1, y1, zz]], uv);
      quad(0.0, 0.3, nU); quad(-1.1, -0.75, sU, 0.5, 0.78, sg * 0.27);
      quad(-2.16, -1.68, nU, 0.58, 1.02, sg * 0.605);   // el número también en las derivas del alerón de atrás
    }
    const pos = [], uv = [], idx = [];
    quads.forEach(([pts, [u0, v0, u1, v1]], q) => { pts.forEach(p => pos.push(...p)); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); pg.setIndex(idx); pg.computeVertexNormals();
    const pm = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: plateTex(look.n ?? 1, look.s ?? 0), alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    pm.userData.keepAlone = true; g.add(pm);
  }
  // las piezas fijas, juntas por material (con 8 karts en 8 vistas, cada pieza suelta era una llamada de dibujo más)
  const kmat = new THREE.MeshLambertMaterial({ vertexColors: true }); kmat.userData.kart = true;   // con sus juntas y su brillo de dibujo (rc-toon)
  mergeColored(g, new Set([spark, ...g.children.filter(o => o.userData && o.userData.keepAlone).map(o => o.material)]), { material: kmat });
  for (const w of wheels) mergeColored(w.w, new Set([dirtM]), { material: kmat });
  // fantasma: todos los materiales del kart, para hacerlo traslúcido en las pantallas de los demás
  const mats = new Set(); g.traverse(o => { if (o.isMesh && o.material !== spark && o.material !== dirtM) mats.add(o.material); });
  for (const m of mats) { m.transparent = true; m.opacity = 1; }
  g.userData = { wheels, sparks, spark, helm, mats: [...mats], dirt: dirtM };
  return g;
}

export class Kart {
  constructor(T, look, lat = 0) {
    this.T = T; this.mesh = kartModel(look);
    this.reset(T.loop ? (T.n - 4) % T.n : Math.max(0, T.startIdx - 4), false, lat);
  }
  /** Traslúcido (los demás, vistos desde mi pantalla) u opaco */
  /** Medio fantasma (en las vistas de los demás): se ve el circuito a través, sin sombra ni contorno (no escribe profundidad)
      y con un brillo suave de su color para saber quién es. a = 1: sólido (el tuyo) */
  ghost(a, col) {
    if (this._a === a) return; this._a = a; const solid = a > 0.99;
    for (const m of this.mesh.userData.mats) { m.opacity = a; m.depthWrite = solid; m.blendDstAlpha = solid ? THREE.ZeroFactor : THREE.OneMinusSrcAlphaFactor; if (m.emissive) { if (solid) m.emissive.setRGB(0, 0, 0); else m.emissive.set(col || "#ffffff").multiplyScalar(0.35); } }
    if (this._solid !== solid) { this._solid = solid; this.mesh.traverse(o => { if (o.isMesh && o.userData.cs !== false) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = solid && o.userData.cs; } }); }
  }
  reset(i, keepDist = false, lat = 0) {
    const T = this.T;
    this.idx = i; this.x = T.x[i] - T.tz[i] * lat; this.z = T.z[i] + T.tx[i] * lat; this.y = T.y[i];
    this.yaw = Math.atan2(T.tz[i], T.tx[i]);
    this.vx = 0; this.vz = 0; this.vy = 0; this.vyPrev = null; this.gyPrev = null; this.air = false; this.flying = false; this.shake = 0; this.scrape = 0; this.braking = false; this.slope = 0; this.roll = 0;
    this.r = 0; this.rs = 0; this.dm = 0; this.bV = 0; this.dOut = 0; this.axS = 0; this.sl = 0; this.kick = 0; this.turnT = 0; this.bMem = 0; this.bArm = 0; this.bPrev = false; this.gear = 1; this.cut = 0; this.stun = 0; this.wallCd = 0; this.scrapeT = 0; this.land = 0; this.thud = 0; this.thudL = 0; this.sus = 0; this.susV = 0; this.drop = 0; this.bRoll = 0; this.bPitch = 0; this.dT = 0; this.nose = 0; this._pv = this._rl = null;
    this.v = 0; this.steer = 0; this.drift = 0; this.charge = 0; this.boost = 0; this.slip = 0; this.hit = 0; this.onWalk = false;
    this.wrong = 0; this.spin = 0; this.lat = 0; this.pitch = 0;
    if (!keepDist) {
      this.dist = this.sAt() - this.startS();
      if (this.T.loop && this.dist > this.T.len / 2) this.dist -= this.T.len;   // detrás de la línea
    }
  }
  // ── El dibujo entre dos pasos de la física: lo que se ve va siempre suave, a los fotogramas que sea ──
  /** Un paso de la física (siempre TICK) */
  tick(inp) { this.real(); this._pv = [this.x, this.y, this.z, this.yaw]; return this.update(TICK, inp); }
  /** Coloca el kart donde se tiene que ver (a: 0–1 entre el paso anterior y este); real() lo devuelve a su sitio */
  show(a) {
    const p = this._pv; if (!p || this._rl) return;
    this._rl = [this.x, this.y, this.z, this.yaw]; const L = i => p[i] + (this._rl[i] - p[i]) * a;
    this.x = L(0); this.y = L(1); this.z = L(2); this.yaw = L(3);
  }
  real() { if (this._rl) { [this.x, this.y, this.z, this.yaw] = this._rl; this._rl = null; } }
  /** Los metros recorridos, exactos (dist va de muestra en muestra) */
  distP() { const T = this.T, i = this.idx; return this.dist + (this.x - T.x[i]) * T.tx[i] + (this.z - T.z[i]) * T.tz[i]; }
  startS() { return this.T.s[this.T.startIdx]; }
  sAt() {   // distancia por la pista donde está (con la proyección en la muestra)
    const T = this.T, i = this.idx;
    return T.s[i] + (this.x - T.x[i]) * T.tx[i] + (this.z - T.z[i]) * T.tz[i];
  }
  track() {   // vuelve a buscar la muestra más cercana cerca de la de antes
    const T = this.T, n = T.n;
    let best = this.idx, bd = Infinity;
    for (let k = -14; k <= 30; k++) {
      let j = this.idx + k;
      if (T.loop) j = (j + n) % n; else if (j < 0 || j >= n) continue;
      const d = (T.x[j] - this.x) ** 2 + (T.z[j] - this.z) ** 2;
      if (d < bd) { bd = d; best = j; }
    }
    const old = this.idx; this.idx = best;
    // distancia recorrida: lo que avanza por la pista (en un circuito, cruzando la meta sigue sumando)
    let ds = T.s[best] - T.s[old];
    if (T.loop) { if (ds < -T.len / 2) ds += T.len; else if (ds > T.len / 2) ds -= T.len; }
    this.dist += ds;
  }
  update(dt, inp) {
    const T = this.T, g = 9.8;
    // el volante va hacia lo que se pide a velocidad fija (del centro al tope en menos de una décima): un toque corto es una
    // corrección pequeña y siempre igual. Con el dedo o inclinando el móvil, sigue a la mano
    { const tgt = Math.max(-1, Math.min(1, inp.steer || 0)), m = dt / STEER.tFull; this.steer += Math.max(-m, Math.min(m, tgt - this.steer)); }
    // el suelo donde está
    const i = this.idx, hw = T.hw[i], edge = T.edge ? T.edge[i] : SIDEWALK, bank = T.bank ? T.bank[i] : 0;
    const bankIn = Math.max(-0.2, bank * (T.scurv ? Math.sign(T.scurv[i]) || 1 : 1));   // + a favor de la curva, − en contra (contraperalte)
    // en los circuitos propios no hay tierra: la valla está pegada al piano (el piano vibra y agarra un poco menos)
    const latA = Math.abs(this.lat), off = T.custom ? false : latA > hw + 0.35, curb = !off && T.custom && latA > hw - 0.25;
    if (off && Math.abs(this.v) > 4) this.dirt = Math.min(1, (this.dirt || 0) + dt * 0.35);   // las ruedas se manchan de barro al pisar tierra
    // velocidad en los ejes del kart
    let fx = Math.cos(this.yaw), fz = Math.sin(this.yaw);
    let vf = this.vx * fx + this.vz * fz, vr = this.vx * -fz + this.vz * fx;
    const sp = Math.abs(vf);
    // ¿derrape? El freno frena; pero si se pisa cuando ya se va girando (o a la vez), a buena velocidad, el kart se va de lado.
    // Manda el orden: frenando antes de girar, solo frena. Un toque corto vale igual que mantenerlo
    const brk = inp.drift ? 1 : inp.brake || 0, bOn = brk > 0.5, st0 = inp.steer || 0;
    if (Math.abs(st0) > 0.55 && st0 * this.steer > 0) this.turnT += dt; else this.turnT = 0;
    const press = bOn && !this.bPrev; this.bPrev = bOn;
    if (press) { this.bT = 0; this.kick = DR.kick; } else { this.bT = (this.bT || 0) + dt; this.kick = Math.max(0, this.kick - dt); }
    if (press) this.bArm = Math.abs(st0) > 0.55; else if (!this.bArm && bOn && this.bT < 0.07) this.bArm = Math.abs(st0) > 0.55;
    this.bMem = bOn ? 0.18 : Math.max(0, this.bMem - dt);
    const lean = DR.lean0 - DR.lean1 * Math.max(0, Math.min(1, (vf - DRIFT_V) / 28)), waiting = this.bArm && !this.rs && this.turnT < lean && vf > DRIFT_V;
    const slideNow = this.bArm && this.bMem > 0 && this.turnT >= lean;
    if (this.drift) this.dT = (this.dT || 0) + dt;
    if (this.boost > 0) this.boost -= dt;
    // motor, frenos y rozamientos (en el aire, nada)
    const boostK = this.boost > 0 ? 1.4 : 1, vmax = (this.boost > 0 ? K.boostV : 1) * (off ? 0.5 : 1) * ENG[ENG.length - 1][0];
    this.braking = false;
    const vf0 = vf, gas = Math.min(1, inp.throttle || 0);
    // las marchas: al subir una, el motor suelta un instante (de lado, algo más)
    { const r = vf / K.vmax, g0 = this.gear; while (this.gear < 6 && r > GEARS[this.gear]) this.gear++; while (this.gear > 1 && r < GEARS[this.gear - 1] - 0.04) this.gear--;
      if (this.gear > g0 && gas > 0.3) this.cut = this.rs ? SHIFT.slide : SHIFT.t; this.cut = Math.max(0, this.cut - dt); }
    if (!this.air) {
      this.stun = Math.max(0, (this.stun || 0) - dt);
      if (this.rs) {
        // de lado: el empuje pasa poco a poco del de siempre al de derrapar. Con el freno pisado el gas no cuenta: así da igual
        // si se conduce con teclado, con mando o con un solo pulgar en el móvil
        const e = Math.min(1, (this.dAng || 0) / 0.3);
        if (bOn) vf -= DR.brk * dt;
        else vf += (engine(vf) * (1 - e) + DR.push * Math.min(1, vf / 12) * e) * gas * (this.cut > 0 ? 0.15 : 1) * dt;
      } else {
        if (gas > 0) vf += engine(vf / (off ? 0.5 : 1)) * gas * boostK * (this.stun > 0 ? 0.45 : 1) * (this.cut > 0 ? 0.15 : 1) * dt;
        if (brk > 0) {
          if (vf > 0.5) { vf = Math.max(0, vf - K.brake * brk * dt * (waiting ? 0.35 : 1)); this.braking = !waiting && brk > 0.5 && vf > 9; }
          else if (!gas) vf = Math.max(-K.rev, vf - 9.5 * brk * dt);   // parado: marcha atrás
        }
      }
      // levantar el pie frena de verdad (freno motor), sin tocar el agarre: no hace derrapar; con medio pie, la mitad
      if (!brk && vf > 0.5) vf -= Math.min(vf, (K.lift0 + K.lift1 * vf) * (1 - gas) * (this.rs ? 0.6 : 1) * dt);
      vf -= (K.drag1 + (off ? 1.3 : 0)) * vf * dt + K.drag2 * vf * Math.abs(vf) * dt;
      if (vf > vmax) vf -= (vf - vmax) * Math.min(1, dt * 2.5);
      // cuestas; parado y sin pisar nada, se queda quieto (si no, en las salidas en cuesta rodaría solo)
      if (!gas && !brk && Math.abs(vf) < 0.5) vf = 0; else vf -= g * this.slope * dt;
    }
    // el peso pasa de un eje a otro con el freno y el gas (no con el freno motor: levantar el pie no cruza el coche), sin saltos
    { const axT = (brk > 0 && vf0 > 0.5 ? -K.brake * brk * (this.rs ? 0.4 : 1) : 0) + (this.cut > 0 ? 0 : engine(vf0) * gas); this.axS += (axT - this.axS) * Math.min(1, dt * 10); }
    const wx = fx * vf - fz * vr, wz = fz * vf + fx * vr;            // velocidad en el mundo
    if (!this.air) {
      if (!this.rs && !off && slideNow && vf > DRIFT_V) { this.rs = Math.sign(this.steer); this.bArm = false; this.dT = 0; this.sl = 0; this.slK = 0; this.bV = 0; this.dOut = 0; this.bLong = 0; this.kick = Math.max(this.kick, DR.kick * 0.7); }
      const gripK = Math.max(4, K.grip * 1.12 * (off ? 0.5 : 1) + g * bankIn * 1.3 + (curb ? -2 : 0));
      if (this.rs) {
        const s0 = this.rs, into = Math.max(0, this.steer * s0), counter = st0 * s0 < -0.12;
        let spd = Math.hypot(vf, vr), be = -Math.atan2(vr, Math.max(0.1, vf)) * s0, hv = this.yaw - be * s0;   // be: cuánto mira el morro hacia dentro
        const push = bOn || this.kick > 0, hold = st0 * s0 > 0.12;
        // lo que se sostiene solo, sin freno: lo que se abrió, según el volante que se siga dando
        const m = Math.max(0, Math.min(1, (into - DR.s0) / (DR.s1 - DR.s0))), keep = hold && spd > DR.vEnd ? Math.min(DR.k1, Math.max(DR.k0, this.slK || 0)) * m : 0;
        if (push) { this.sl = Math.min(1, this.sl + dt / DR.tIn); this.slK = this.sl; }
        else if (this.sl > keep) { this.sl = Math.max(keep, this.sl - dt / (hold ? DR.tOut : 0.3)); if (!hold) this.slK = this.sl; }
        this.bLong = bOn ? (this.bLong || 0) + dt : Math.max(0, (this.bLong || 0) - dt * 2);
        // si se vuelve a girar antes de que se enderece, continúa (así se lleva a toques)
        this.dOut = hold && !(this.dOut > 0 && be < 0.035) ? 0 : (this.dOut || 0) + dt;
        if (this.dOut === 0 && spd > 9 && !off) {
          const e = this.sl * this.sl * (3 - 2 * this.sl);
          const bT = e * (DR.b0 + DR.b1 * into + DR.bHold * into * Math.min(1, this.bLong / DR.tHold) + (bOn ? 0 : DR.bLift * (1 - gas)));
          this.bV = Math.max(-DR.bvMax * 0.6, Math.min(DR.bvMax, this.bV + (DR.w * DR.w * (bT - be) - 2 * DR.w * this.bV) * dt)); be = Math.max(0, be + this.bV * dt);
          const aLat = gripK * 0.92 * Math.min(1, into * 1.6) * (1 + DR.more * e * (0.35 + 0.65 * into));
          hv += s0 * Math.min(DR.wMax, aLat / Math.max(6, spd)) * dt;
          this.r = dt > 0 ? Math.max(-DR.rMax, Math.min(DR.rMax, (hv + be * s0 - this.yaw) / dt)) : 0; this.yaw += this.r * dt; be = Math.max(0, (this.yaw - hv) * s0); hv = this.yaw - be * s0;
          if (this.sl <= 0 && be < 0.05) this.rs = 0;                                              // ya agarra: sigue la curva sin que se note el paso
        } else {
          // la salida: el morro deja de girar (o hace lo que pida el volante) y se junta a medio camino con la trayectoria
          const st = Math.abs(st0) < 0.1 ? 0 : this.steer, turn = st * Math.min(K.turn, gripK * 0.92 / Math.max(6, spd));
          this.r += (turn - this.r) * Math.min(1, dt * 30); this.bV = 0;
          const soft = Math.min(1, this.dOut / (counter ? DR.tBiteC : DR.tBite)), back = counter ? DR.backC : DR.back, pull = ((counter ? DR.biteC : DR.bite) * Math.max(0, be) + 0.1) * soft;
          const pv = Math.min(pull * (1 - back), DR.aBite / Math.max(6, spd));                    // lo que pone la trayectoria
          hv += s0 * pv * dt; this.yaw += (this.r - s0 * pull * back) * dt; be = Math.max(0, (this.yaw - hv) * s0); hv = this.yaw - be * s0;
          if (be < 0.02) { this.rs = 0; be = 0; }
        }
        if (!this.rs) this.sl = 0;
        spd = Math.max(0, spd - (DR.l1 * Math.sin(be) + DR.long * this.sl * spd / 45 * Math.max(0, Math.min(1, (this.dT - DR.longT0) / DR.longT))) * dt);
        this.drift = this.rs && be > 0.05 ? this.rs : 0; this.dAng = be;
        vf = spd * Math.cos(be); vr = -s0 * spd * Math.sin(be);
      } else {
        const { A, B, Iz, H, PK } = PH, L = A + B, sgV = vf >= 0 ? 1 : -1, brakeHold = brk > 0.3;
        let fS = B / L - this.axS * H / g; fS = Math.max(0.3, Math.min(0.7, fS));          // frenando, más peso delante
        const capF = gripK * fS * 0.97, capR = gripK * (1 - fS) * 1.03 * (brakeHold ? 1.15 : 1);
        // el neumático: sube hasta el pico y luego cae un poco (delante casi nada: girar de más no frena de golpe)
        const tyre = (al, cap, lo) => { const x = Math.abs(al) / PK; const k = x < 1 ? 1.5 * x - 0.5 * x * x * x : Math.max(lo, 1 - (x - 1) * 0.05); return -Math.sign(al) * cap * k; };
        const N = 4, h = dt / N; let r = this.r, beta = 0;
        for (let q = 0; q < N; q++) {
          const u = Math.max(Math.abs(vf), 0.5), dFull = Math.min(0.5, PH.steerA + PH.steerB / (u * u + PH.steerC)), delta = this.steer * dFull;
          const af = Math.atan2(vr + A * r, u) - delta * sgV, ar = Math.atan2(vr - B * r, u), Ff = tyre(af, capF, 0.93), Fr = tyre(ar, capR, PH.lo);
          let dr = (A * Ff * Math.cos(delta) - B * Fr) / Iz;
          beta = -Math.atan2(vr, u);
          { const x = Math.abs(this.steer), rT = Math.sign(this.steer) * sgV * (1.5 * x - 0.5 * x * x * x) * Math.min(K.turn, gripK * 0.95 / u); dr += PH.hand * Math.min(1, u / 12) * (rT - r); }
          dr -= (brakeHold ? 30 : 16) * Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.05);   // agarrando (y frenando, más): el coche no se cruza solo
          const dvr = Ff * Math.cos(delta) + Fr - vf * r, dvf = -Ff * Math.sin(delta) * (Math.abs(af) > PK ? 1 : 0.15) + vr * r * 0.15;   // agarrado, casi no frena
          r += dr * h; vr += dvr * h; vf += dvf * h;
          // muy despacio, como un coche de juguete: sin deriva, gira lo que manden las ruedas
          const w = Math.max(0, Math.min(1, (u - 3) / 5));
          if (w < 1) { r = r * w + (1 - w) * (vf * Math.tan(delta) / L); vr *= w; }
        }
        this.r = r; this.yaw += r * dt; this.drift = 0; this.dAng = Math.abs(beta);
      }
      fx = Math.cos(this.yaw); fz = Math.sin(this.yaw);
    } else {   // en el aire: el giro que traía al despegar se va apagando; el freno (o girar al revés) lo para enseguida
      this.r = Math.max(-0.7, Math.min(0.7, this.r)); this.r -= this.r * Math.min(1, dt * (brk > 0.3 ? 9 : st0 * this.r < -0.02 ? 6 : 2.2));
      this.yaw += (this.r + this.steer * 0.12) * dt; if (this.rs) { this.sl = Math.max(0, this.sl - dt / 0.6); if (!this.sl) { this.rs = 0; this.drift = 0; } }
      fx = Math.cos(this.yaw); fz = Math.sin(this.yaw);
      vf = wx * fx + wz * fz; vr = wx * -fz + wz * fx;
    }
    this.vx = fx * vf - fz * vr; this.vz = fz * vf + fx * vr;
    this.v = vf;
    this.slip += (Math.atan2(vr, Math.max(2, Math.abs(vf))) - this.slip) * Math.min(1, dt * 10);
    // mover
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.track();
    // vallas: rebote suave (pierde parte de la velocidad)
    // el contorno de verdad: las cuatro ruedas (hasta 1,03 m a cada lado y 1,7 m hacia delante y atrás); con el coche
    // cruzado respecto a la pista, las esquinas sobresalen más. Así ninguna rueda se mete en la valla
    const j0 = this.idx, rel = this.yaw - Math.atan2(T.tz[j0], T.tx[j0]), ext = T.custom ? Math.abs(Math.cos(rel)) * K.wheelW + Math.abs(Math.sin(rel)) * K.wheelL : K.half;
    const lim = T.hw[j0] + (T.edge ? T.edge[j0] : SIDEWALK) - ext - 0.08;
    let lat = lateral(T, j0, this.x, this.z);
    this.hit = Math.max(0, this.hit - dt); this.wallCd = Math.max(0, (this.wallCd || 0) - dt);
    let bump = 0;
    this.scrapeT = Math.max(0, (this.scrapeT || 0) - dt);   // el roce dura un instante (el rebote lo separa del muro enseguida)
    if (Math.abs(lat) > lim) {
      const sg = Math.sign(lat), d = (Math.abs(lat) - lim) * sg, nx = -T.tz[j0] * sg, nz = T.tx[j0] * sg;
      this.x -= nx * Math.abs(d); this.z -= nz * Math.abs(d); lat = sg * lim;
      // sin rebote: se quita la velocidad contra la valla y el kart sigue pegado a ella, deslizando.
      // El golpe cuesta UNA vez, según lo de frente que entres: de lado casi nada, de frente casi todo. Mientras sigue pegado,
      // el roce frena según lo que aprieta: apoyarse en la valla para tomar una curva nunca compensa
      const vn = Math.max(0, this.vx * nx + this.vz * nz), spd = Math.hypot(this.vx, this.vz);
      this.vx -= vn * nx; this.vz -= vn * nz;
      if (this.wallCd <= 0 && vn > WALL.vHit) {
        const lose = 1 - Math.min(0.8, WALL.base + WALL.perAng * (vn / Math.max(1, spd)) ** WALL.pow); this.vx *= lose; this.vz *= lose; if (vn > WALL.vStun) this.stun = Math.max(this.stun || 0, WALL.stun);
        this.wallCd = 0.25;
      } else { const v1 = Math.hypot(this.vx, this.vz), f = 1 - Math.min(1, (WALL.drag + Math.min(40, WALL.mu * vn / dt)) * dt / Math.max(0.5, v1)); this.vx *= f; this.vz *= f; }
      const ty = Math.atan2(T.tz[j0], T.tx[j0]) + (this.v < 0 ? Math.PI : 0);
      { const tIn = ty - sg * 0.012 * (this.v < 0 ? -1 : 1);   // la valla endereza el coche y lo deja apuntando un pelín hacia dentro: se despega solo
        const dy = Math.atan2(Math.sin(tIn - this.yaw), Math.cos(tIn - this.yaw)) * Math.min(1, dt * 10), my = T.custom ? WALL.rMax * dt : 9;
        this.yaw += Math.max(-my, Math.min(my, dy)); this.r *= 1 - Math.min(1, dt * 8); if (T.custom) { this.rs = 0; this.drift = 0; } }
      if (this.hit <= 0 && vn > 2) { bump = Math.min(1, vn / 12); this.hit = 0.35; if (vn > 6) { this.drift = 0; this.rs = 0; } }
      // el roce (para las chispas): por dónde toca y a qué velocidad va contra el muro
      this.scrape = Math.hypot(this.vx, this.vz); this.scrapeT = 0.1; this.wallX = this.x + nx * ext; this.wallZ = this.z + nz * ext;
    }
    if (!T.loop) {   // las puntas de un recorrido de ida
      const s = this.sAt();
      if (s < 0.5 || s > T.len - 0.5) {
        const e = s < 0.5 ? 0.5 - s : T.len - 0.5 - s, j = s < 0.5 ? 0 : T.n - 1;
        this.x += T.tx[j] * e; this.z += T.tz[j] * e; if (this.hit <= 0) { bump = Math.min(1, Math.abs(this.v) / 15); this.hit = 0.35; } this.vx *= 0.3; this.vz *= 0.3;
      }
    }
    this.lat = lat;
    this.onWalk = Math.abs(lat) > T.hw[this.idx] + 0.15;
    // altura: la de la pista (con su peralte), y en el aire, gravedad
    // el tramo en el que está de verdad (si se ha pasado hacia atrás de su muestra, el anterior): sin escalones
    let i2 = this.idx, pr = (this.x - T.x[i2]) * T.tx[i2] + (this.z - T.z[i2]) * T.tz[i2];
    if (pr < 0 && (T.loop || i2 > 0)) { i2 = T.loop ? (i2 - 1 + T.n) % T.n : i2 - 1; pr += STEP; }
    const j = T.loop ? (i2 + 1) % T.n : Math.min(T.n - 1, i2 + 1);
    const u = Math.max(0, Math.min(1, pr / STEP));
    const bk = T.bank ? T.bank[i2] + ((T.bank[j] - T.bank[i2]) * u) : 0;
    const gy = T.y[i2] + (T.y[j] - T.y[i2]) * u - lat * Math.tan(bk) + (!T.custom && this.onWalk ? K.curb : 0);
    const gvy = dt > 0 && this.gyPrev != null ? (gy - this.gyPrev) / dt : 0;
    // gravedad siempre; el suelo solo empuja hacia arriba: si la pista cae más deprisa que la gravedad, el kart vuela
    const wasAir = this.air;
    this.vy -= K.g * dt; this.y += this.vy * dt;
    if (this.y <= gy) {
      if (wasAir) bump = Math.max(bump, Math.min(1, (gvy - this.vy) / 9));
      if (wasAir && this.vy < gvy - 3) {
        this.land = 0.25; this.thud = Math.min(1, (gvy - this.vy) / 12);
        // caer con el morro bajo cuesta un pelín de velocidad; frenando en el aire se mantiene recto y no cuesta nada
        const k = 1 - Math.min(0.05, 0.16 * Math.max(0, this.nose - 0.06)); this.vx *= k; this.vz *= k; this.v *= k;
      }
      this.y = gy; this.vy = Math.max(this.vy, Math.min(gvy, 8)); this.flying = false;
    } else if (T.custom && !this.flying && !(T.ramp && T.ramp[i2]) && this.y - gy < 0.6) {
      // circuitos propios: en los baches pequeños (cruzar el peralte de lado en una horquilla) el kart va pegado al suelo;
      // solo vuela en la rampa del salto o si el suelo se le va de verdad
      this.y = gy; this.vy = Math.max(-9, Math.min(gvy, 8));
    } else this.flying = true;
    this.air = this.y > gy + 0.18;
    this.gyPrev = gy;
    this.land = Math.max(0, (this.land || 0) - dt);
    if (bump > 0) this.shake = Math.max(this.shake || 0, bump * 0.5); else this.shake = Math.max(0, (this.shake || 0) - dt * 1.6);
    const slope = (T.y[j] - T.y[i2]) / STEP, fw = Math.cos(this.yaw) * T.tx[i2] + Math.sin(this.yaw) * T.tz[i2];
    this.slope = this.air ? 0 : slope * fw;
    // en el aire el morro va cayendo poco a poco; pisar el freno lo sujeta
    if (this.air) this.nose = Math.max(0, Math.min(0.5, this.nose + (brk > 0.3 ? -1.6 : 0.42) * dt)); else this.nose = 0;
    this.pitch += ((this.air ? Math.max(-0.25, this.vy / Math.max(12, Math.abs(this.v))) - this.nose : slope * fw) - this.pitch) * Math.min(1, dt * (this.air ? 8 : 14));
    this.roll = bk * fw;
    this.curb = curb;
    // dirección contraria
    if (fw < -0.35 && this.v > 3) this.wrong += dt; else this.wrong = Math.max(0, this.wrong - dt * 2);
    return { bump };
  }
  /** Coloca el modelo */
  pose(dt, time) {
    const m = this.mesh, U = m.userData;
    this.hop = Math.max(0, (this.hop || 0) - dt);
    const hopY = this.hop > 0 ? Math.sin((this.hop / 0.22) * Math.PI) * 0.35 : 0;
    const shake = this.onWalk || this.curb ? Math.sin(time * 55) * (this.curb ? 0.035 : 0.025) * Math.min(1, Math.abs(this.v) / 8) : 0;
    // la suspensión: la carrocería sube y baja con su muelle y las ruedas se quedan en el suelo. Al caer de un salto se hunde y vuelve
    if (this.thud > 0) { this.thudL = this.thud; this.susV = (this.susV || 0) - 1.1 - 2 * this.thud; this.thud = 0; }
    { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let q = 0; q < n; q++) { this.susV = (this.susV || 0) + (-260 * (this.sus || 0) - 17 * (this.susV || 0)) * h; this.sus = Math.max(-0.13, Math.min(0.07, (this.sus || 0) + this.susV * h)); } }
    this.drop = (this.drop || 0) + ((this.air ? 0.09 : 0) - (this.drop || 0)) * Math.min(1, dt * 14);   // en el aire, las ruedas cuelgan
    m.position.set(this.x, this.y + hopY + shake + this.sus, this.z);
    m.rotation.set(0, 0, 0); m.rotation.order = "YZX";
    m.rotation.y = -this.yaw;
    // y se inclina hacia fuera en las curvas y cabecea al frenar y al acelerar: se ve cuánto está apoyado
    const latG = Math.max(-1.4, Math.min(1.4, (this.r || 0) * this.v / 32)), lonG = Math.max(-1, Math.min(1, (this.axS || 0) / 30));
    this.bRoll = (this.bRoll || 0) + ((this.air ? 0 : -latG * 0.062) - (this.bRoll || 0)) * Math.min(1, dt * 11);
    this.bPitch = (this.bPitch || 0) + ((this.air ? 0 : lonG * 0.04) - (this.bPitch || 0)) * Math.min(1, dt * 9);
    m.rotation.z = Math.atan(this.pitch) + this.bPitch;   // frenando, el morro baja
    m.rotation.x = this.bRoll + (this.roll || 0);
    for (const w of U.wheels) w.piv.position.y = w.r - this.sus - this.drop - w.piv.position.x * this.bPitch + w.piv.position.z * this.bRoll;
    for (const w of U.wheels) { w.w.rotation.z -= this.v * dt / 0.36; if (w.front) w.piv.rotation.y = -this.steer * 0.45; }
    if (U.dirt) U.dirt.opacity = Math.min(0.85, (this.dirt || 0) * (this._a ?? 1));
    const on = this.boost > 0 ? 2 : 0;
    U.spark.opacity = on ? 0.55 + 0.4 * Math.sin(time * 40) : 0;
    for (const s of U.sparks) s.visible = !!on;   // apagadas, ni se dibujan
    U.spark.color.set(on >= 2 ? 0xffc23d : on >= 1 ? 0xfff2b8 : 0xffffff);
  }
}

/** Cámara de persecución, que nunca se mete detrás de la valla */
/** Las tres cámaras: cerca (la de siempre), lejos y alta (desde arriba, se ven mejor las curvas que vienen) */
export const CAMS = [{ back: 5.1, up: 1.65, ahead: 5, ly: 0.95, fov: 62 }, { back: 9.5, up: 3.4, ahead: 8, ly: 1.0, fov: 60 }, { back: 12.5, up: 8.5, ahead: 9, ly: 0, fov: 56 }];
export class ChaseCam {
  constructor(camera, T, mode = 0) { this.cam = camera; this.T = T; this.p = new THREE.Vector3(); this.l = new THREE.Vector3(); this.init = false; this.mode = mode; this.cp = { ...CAMS[mode] }; }
  update(dt, k, look = 0) {
    const T = this.T;
    // el rumbo de la cámara, con inercia: en el derrape mira hacia donde va el kart (entre el morro y la trayectoria)
    // y le sigue con algo de retraso, así se ve el kart cruzarse sin que gire toda la pantalla de golpe
    let want0 = k.yaw; const sp3 = Math.hypot(k.vx, k.vz);
    if (sp3 > 3 && k.v > 0) { const hv = Math.atan2(k.vz, k.vx), d = Math.atan2(Math.sin(hv - k.yaw), Math.cos(hv - k.yaw)); want0 = k.yaw + Math.max(-0.6, Math.min(0.6, d)) * 0.75; }
    if (this.cy == null || !this.init) this.cy = want0;
    { const d = Math.atan2(Math.sin(want0 - this.cy), Math.cos(want0 - this.cy)); this.cy += d * (1 - Math.exp(-dt * 10)); }
    // va cogida al kart: solo se suavizan el rumbo y la altura (los baches no la mueven). A más velocidad, un poco más atrás
    if (this.ky == null || !this.init) { this.ky = k.y; this.ox = this.oz = 0; } else this.ky += (k.y - this.ky) * (1 - Math.exp(-dt * 13));
    const yaw = this.cy + look;
    // al cambiar de cámara, se desliza a la nueva en medio segundo (sin saltos)
    const tg = CAMS[this.mode] || CAMS[0], f = this.init ? 1 - Math.exp(-dt * 5) : 1;
    for (const key in tg) this.cp[key] += (tg[key] - this.cp[key]) * f;
    const back = this.cp.back + 0.7 * Math.min(1, Math.max(0, k.v) / K.vmax), up = this.cp.up;
    const want = new THREE.Vector3(k.x - Math.cos(yaw) * back, this.ky + up, k.z - Math.sin(yaw) * back), wx0 = want.x, wz0 = want.z;
    // dentro del ancho de la pista
    const i = k.idx, lat = lateral(T, i, want.x, want.z), lim = T.hw[i] + SIDEWALK - 0.4;
    if (Math.abs(lat) > lim) { const d = (Math.abs(lat) - lim) * Math.sign(lat); want.x -= -T.tz[i] * d; want.z -= T.tx[i] * d; }
    if (T.ceil) want.y = Math.min(want.y, T.ceil[i], T.ceil[wrapI(T, i - Math.round(back / STEP))]);   // por debajo de un puente de la propia pista
    want.y = Math.max(want.y, T.y[i] + 1.4);
    // en un recorrido de ida, nunca detrás de las vallas de las puntas
    if (!T.loop) for (const [e, sg] of [[0, 1], [T.n - 1, -1]]) {
      if (Math.abs(k.idx - e) > 25) continue;   // solo cerca de esa punta
      const s = ((want.x - T.x[e]) * T.tx[e] + (want.z - T.z[e]) * T.tz[e]) * sg;
      if (s < 0.8) { want.x += T.tx[e] * sg * (0.8 - s); want.z += T.tz[e] * sg * (0.8 - s); }
    }
    const lookAt = new THREE.Vector3(k.x + Math.cos(yaw) * this.cp.ahead, this.ky + this.cp.ly, k.z + Math.sin(yaw) * this.cp.ahead);
    // lo que haya que apartarla de la valla, poco a poco
    { const e = this.init ? 1 - Math.exp(-dt * 12) : 1; this.ox += (want.x - wx0 - this.ox) * e; this.oz += (want.z - wz0 - this.oz) * e; }
    this.init = true; this.p.set(wx0 + this.ox, want.y, wz0 + this.oz); this.l.copy(lookAt);
    this.cam.position.copy(this.p);
    // sacudida al chocar o al aterrizar fuerte (suave, sin marear: ruido de senos y se apaga enseguida)
    this.t = (this.t || 0) + dt;
    const sh = Math.min(0.5, k.shake || 0) + (k.land > 0 ? 0.05 + 0.08 * (k.thudL || 0) : 0) + (k.boost > 0 ? 0.035 : 0);
    if (sh > 0.005) { const t = this.t; this.cam.position.x += Math.sin(t * 47) * sh * 0.3; this.cam.position.y += Math.sin(t * 59 + 1) * sh * 0.4; this.cam.position.z += Math.sin(t * 53 + 2) * sh * 0.3; }
    this.cam.lookAt(this.l);
    const fov = this.cp.fov + (k.boost > 0 ? 6 : 0) + Math.pow(Math.min(1, Math.max(0, k.v) / K.vmax), 1.5) * (this.mode === 2 ? 9 : 19);
    if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 4); this.cam.updateProjectionMatrix(); }
  }
}
