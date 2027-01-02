/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — las zonas con nombre, los túneles y la estación
   · Cada circuito tiene sus tramos con nombre («Pueblo Blanco», «Gran
     Salto»…): un arco con el letrero sobre la pista al entrar, y el nombre
     sale un momento en la pantalla de quien pasa.
   · Túneles: un tubo de hormigón con su bóveda, lámparas en el techo y
     bocas de roca, y un cerro encima; dentro, el asfalto en penumbra.
   · La ciudad tiene un tramo por dentro de un edificio: la Estación Central,
     una nave con columnas, tragaluces y su fachada con el nombre.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { merge } from "./rc-props.js";
import { LANG } from "./rc-i18n.js";
import { mergeColored } from "./rc-kart.js";
import { wrapI } from "./rc-track.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const vcm = (side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ vertexColors: true, side });
const THEME_COL = { japan: "#c0392b", canals: "#8e5bc4", jungle: "#3a8a3a", vineyard: "#8a3a5a", mountain: "#2f7fbf", savanna: "#d07a2a", fjord: "#2a6ab0", desert: "#c0602f", coast: "#2f7fbf", forest: "#3a7a3a", city: "#8e5bc4", canyon: "#c0602f", snow: "#2a6ab0", tropic: "#e0702a", park: "#d8338a", port: "#3a4a5a" };
const ROCK = { japan: ["#8a8478", "#6a6a60"], canals: ["#b0a08a", "#9a8a72"], jungle: ["#6a7a5a", "#4a5a40"], vineyard: ["#b8a07a", "#9a8a6a"], mountain: ["#8a8a84", "#6a6a68"], savanna: ["#b8905a", "#9a7a4a"], fjord: ["#7a7a78", "#5a5a58"], desert: ["#d8a870", "#b88850"], coast: ["#b7a58a", "#9a8a72"], forest: ["#7c7a6a", "#6a6a58"], city: ["#9a9aa0", "#7a7a82"], canyon: ["#b85c34", "#9a4a2a"], snow: ["#9aa6b4", "#e8f0f6"], tropic: ["#4a4038", "#3a3430"], park: ["#9a9aa0", "#7a7a82"], port: ["#9a9aa0", "#7a7a82"] };
const HILL = { japan: "#88aa58", canals: "#c9b79a", jungle: "#3f8a34", vineyard: "#a8a060", mountain: "#7aa048", savanna: "#c9a050", fjord: "#5f8a42", desert: "#e8c48a", coast: "#8f9a55", forest: "#5f8a3a", city: "#7fa84a", canyon: "#c98a52", snow: "#f2f6fa", tropic: "#3f8a2c", park: "#7cc04a", port: "#9a9aa0" };
/** Las naves por las que pasa la pista: la estación, el túnel del terror y el almacén del puerto */
const HALLS = {
  hall: { wall: "#b0563d", roof: "#9ec4d8", iron: "#2f4f6a", win: "#ffe9a8", fac: "#c9a27a", trim: "#8a6a4a", sign: "#2f4f6a", shade: 0.28 },
  fun: { wall: "#5a2a7a", roof: "#2a1a3a", iron: "#f2c230", win: "#7affb0", fac: "#e8405a", trim: "#f2c230", sign: "#5a2a7a", shade: 0.5 },
  warehouse: { wall: "#5a7a9a", roof: "#8a9aa8", iron: "#e8892a", win: "#e8f0f6", fac: "#4a6a8a", trim: "#e8892a", sign: "#3a4a5a", shade: 0.4 },
};

/** El letrero de una zona: cinta de color con letras blancas y contorno de tinta */
function signTex(text, color) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 160; const g = c.getContext("2d");
  g.fillStyle = "#231d2b"; g.beginPath(); g.roundRect(4, 4, 1016, 152, 36); g.fill();
  g.fillStyle = color; g.beginPath(); g.roundRect(14, 14, 996, 132, 28); g.fill();
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(14, 14, 996, 40);
  g.font = "900 88px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 12; g.strokeStyle = "#231d2b"; g.lineJoin = "round"; g.strokeText(text, 512, 84, 940);
  g.fillStyle = "#ffffff"; g.fillText(text, 512, 84, 940);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Un punto de la pista: centro, tangente y normal (con la lateral a la derecha), y la altura con peralte */
function frame(T, i) {
  const j = wrapI(T, i);
  return { j, x: T.x[j], y: T.y[j], z: T.z[j], tx: T.tx[j], tz: T.tz[j], nx: -T.tz[j], nz: T.tx[j], bank: T.bank[j] || 0, W: T.hw[j] + T.edge[j] };
}

/** El arco con el nombre de la zona, sobre la pista */
function arch(group, T, i, text, color) {
  const f = frame(T, i), W = f.W + 0.8, yaw = Math.atan2(-f.nz, f.nx), mP = new THREE.MeshLambertMaterial({ color: 0x2d3034 });
  const g = new THREE.Group();
  for (const sg of [1, -1]) { const p = new THREE.Mesh(box(0.55, 7.4, 0.55), mP); p.position.set(sg * W, 3.7 - sg * Math.tan(f.bank) * W, 0); g.add(p); }
  const tex = signTex(text, color), mS = new THREE.MeshLambertMaterial({ map: tex });
  const ban = new THREE.Mesh(box(W * 2 + 0.6, (W * 2 + 0.6) * 160 / 1024 * 1.0, 0.3), [mP, mP, mP, mP, mS, mS]);
  ban.position.y = 6.7; g.add(ban);
  // la cara de atrás también se lee bien (la textura de un cubo se ve al revés por detrás)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 0.6, (W * 2 + 0.6) * 160 / 1024), mS); back.position.set(0, 6.7, -0.16); back.rotation.y = Math.PI; g.add(back);
  // banderines colgando
  for (let k = -4; k <= 4; k++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 3), new THREE.MeshLambertMaterial({ color: [0xff4a3d, 0xffd23a, 0x2f8ff0, 0x3dbb5a][(k + 8) % 4] })); fl.rotation.x = Math.PI; fl.position.set(k * W / 4.6, 5.55, 0); g.add(fl); }
  g.position.set(f.x, f.y, f.z); g.rotation.y = yaw; group.add(g);
}

/** Barre un perfil (lista de [lateral, altura]) a lo largo de la pista entre i0 e i1: una malla con colores por vértice */
function sweep(T, i0, i1, prof, colors, step = 2) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  let rows = 0;
  for (let i = i0; i <= i1; i += step) {
    const f = frame(T, i);
    for (let k = 0; k < prof.length; k++) {
      const [l, h] = prof[k];
      pos.push(f.x + f.nx * l, f.y + h, f.z + f.nz * l);
      c.set(colors[k] || colors[0]); col.push(c.r, c.g, c.b);
    }
    rows++;
  }
  const P = prof.length;
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < P - 1; k++) { const a = r * P + k, b = a + P; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** La penumbra sobre el asfalto dentro de un túnel (una tira oscura y semitransparente) */
function shade(group, T, i0, i1, op = 0.42) {
  const pos = [], idx = [], al = [];
  let rows = 0;
  for (let i = i0 - 3; i <= i1 + 3; i++) {
    const f = frame(T, i), W = f.W, fade = Math.min(1, (i - (i0 - 3)) / 5, ((i1 + 3) - i) / 5);
    for (const l of [-W, W]) { pos.push(f.x + f.nx * l, f.y - l * Math.tan(f.bank) + 0.13, f.z + f.nz * l); al.push(fade); }
    rows++;
  }
  for (let r = 0; r < rows - 1; r++) { const a = r * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("a", new THREE.Float32BufferAttribute(al, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ uniforms: { uO: { value: op } }, vertexShader: "attribute float a; varying float vA; void main(){ vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform float uO; varying float vA; void main(){ gl_FragColor = vec4(0.05, 0.05, 0.09, uO * vA); }", transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 1; group.add(mesh);
}

/** Lámparas del techo: cajitas que lucen (sin luz de verdad: cuestan nada) */
function ceilingLamps(T, i0, i1, h, every = 5, col = "#fff0c0") {
  const parts = [];
  for (let i = i0 + 2; i <= i1 - 2; i += every) { const f = frame(T, i); parts.push([box(1.6, 0.18, 0.5), col, M(f.x, f.y + h, f.z, 0, Math.atan2(-f.tz, f.tx), 0)]); }
  return parts.length ? new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })) : null;
}

function tunnel(group, T, i0, i1, theme, heightAt) {
  const W = Math.max(...Array.from({ length: i1 - i0 + 1 }, (_, k) => frame(T, i0 + k).W)) + 0.4, H = Math.max(5.2, W * 0.55), R = W, top = H * 1.3;
  // el perfil: paredes rectas y bóveda (media elipse)
  const prof = [[-W - 0.6, -1.5], [-W, 0], [-W, H * 0.55]];
  for (let k = 1; k < 10; k++) { const a = Math.PI - k / 10 * Math.PI; prof.push([Math.cos(a) * R, H * 0.55 + Math.sin(a) * H * 0.75]); }
  prof.push([W, H * 0.55], [W, 0], [W + 0.6, -1.5]);
  const cols = prof.map(([l, h]) => (h < 1.2 && h > -0.1 ? "#d8b030" : h < H * 0.55 ? "#b9b6ae" : "#8f8c86"));   // franja amarilla abajo, paredes claras, bóveda más oscura
  const tube = new THREE.Mesh(sweep(T, i0, i1, prof, cols), vcm(THREE.DoubleSide)); tube.castShadow = true; tube.receiveShadow = true; group.add(tube);
  const lamps = ceilingLamps(T, i0, i1, H * 0.55 + H * 0.75 - 0.25); if (lamps) group.add(lamps);
  shade(group, T, i0, i1);
  // el cerro encima y las bocas de roca
  const [r1, r2] = ROCK[theme], parts = [];
  for (let i = i0 + 4; i <= i1 - 4; i += 3) {   // el cerro: encima de la bóveda, sin salirse por las bocas
    const f = frame(T, i), sz = W + 3 + Math.sin(i) * 1.5;
    const vr = 4.5 + Math.sin(i * 0.7) * 1.2; parts.push([new THREE.IcosahedronGeometry(1, 1), HILL[theme], M(f.x, f.y + top + vr * 1.08, f.z, 0, Math.atan2(-f.nz, f.nx), 0, sz, vr, 6.5)]);
  }
  for (const [i, dir] of [[i0, -1], [i1, 1]]) {
    const f = frame(T, i), yaw = Math.atan2(-f.nz, f.nx);
    const add = (l, h, w, hh, d, c) => parts.push([box(w, hh, d), c, M(f.x + f.nx * l + f.tx * dir * 0.3, f.y + h, f.z + f.nz * l + f.tz * dir * 0.3, 0, yaw, 0)]);
    // la cara de la boca: un muro con el hueco de la bóveda
    { const sh = new THREE.Shape(); sh.moveTo(-W - 4.4, -1.5); sh.lineTo(W + 4.4, -1.5); sh.lineTo(W + 4.4, top + 2.4); sh.lineTo(-W - 4.4, top + 2.4); sh.closePath();
      const hole = new THREE.Path(); hole.moveTo(-W, -1.5); hole.lineTo(-W, H * 0.55); for (let k = 1; k < 16; k++) { const a = Math.PI - k / 16 * Math.PI; hole.lineTo(Math.cos(a) * R, H * 0.55 + Math.sin(a) * H * 0.75); } hole.lineTo(W, H * 0.55); hole.lineTo(W, -1.5); hole.closePath(); sh.holes.push(hole);
      const fg = new THREE.ShapeGeometry(sh); fg.applyMatrix4(M(f.x + f.tx * dir * 0.2, f.y, f.z + f.tz * dir * 0.2, 0, yaw, 0)); parts.push([fg, r2, null]); }
    add(-W - 2.2, top / 2, 4.4, top + 1, 2.2, r1); add(W + 2.2, top / 2, 4.4, top + 1, 2.2, r1);   // los lados de la boca
    add(0, top + 1.2, W * 2 + 8.8, 2.4, 2.2, r2);                                                     // el dintel
    for (let k = 0; k < 7; k++) { const l = (k - 3) * (W * 0.38), h = top + 2.6 + Math.random() * 0.8; parts.push([new THREE.DodecahedronGeometry(1.6 + Math.random() * 1.4, 0), k % 2 ? r1 : r2, M(f.x + f.nx * l, f.y + h, f.z + f.nz * l, Math.random(), Math.random(), 0)]); }
  }
  const rock = new THREE.Mesh(merge(parts), vcm(THREE.DoubleSide)); rock.castShadow = true; group.add(rock);
  return { i0, i1 };
}

/** La Estación Central: una nave de cristal y hierro por la que pasa la pista */
function hall(group, T, i0, i1, name, kind = "hall") {
  const K = HALLS[kind] || HALLS.hall;
  const W = Math.max(...Array.from({ length: i1 - i0 + 1 }, (_, k) => frame(T, i0 + k).W)) + 0.6, H = 11;
  // paredes de ladrillo con ventanales, cubierta a dos aguas de cristal
  const prof = [[-W, -0.5], [-W, H * 0.62], [-W * 0.5, H * 0.92], [0, H], [W * 0.5, H * 0.92], [W, H * 0.62], [W, -0.5]];
  const cols = [K.wall, K.wall, K.roof, K.roof, K.roof, K.wall, K.wall];
  const shell = new THREE.Mesh(sweep(T, i0, i1, prof, cols, 2), vcm(THREE.DoubleSide)); shell.castShadow = true; shell.receiveShadow = true; group.add(shell);
  const parts = [], f0 = frame(T, i0);
  for (let i = i0; i <= i1; i += 6) {   // columnas y cerchas de hierro, ventanales
    const f = frame(T, i), yaw = Math.atan2(-f.tz, f.tx);
    for (const sg of [1, -1]) {
      parts.push([box(0.5, H * 0.62, 0.5), K.iron, M(f.x + f.nx * sg * (W - 0.4), f.y + H * 0.31, f.z + f.nz * sg * (W - 0.4))]);
      parts.push([box(0.06, H * 0.3, 3.2), K.win, M(f.x + f.nx * sg * (W - 0.03), f.y + H * 0.38, f.z + f.nz * sg * (W - 0.03), 0, yaw, 0)]);   // ventanal (luce)
    }
    parts.push([box(0.35, 0.35, W * 2), K.iron, M(f.x, f.y + H * 0.62, f.z, 0, Math.atan2(-f.nz, f.nx) + Math.PI / 2, 0)]);
  }
  // el reloj colgado en medio
  { const f = frame(T, Math.round((i0 + i1) / 2)), yaw = Math.atan2(-f.nz, f.nx);
    parts.push([new THREE.CylinderGeometry(1.1, 1.1, 0.3, 20).rotateX(Math.PI / 2), "#f4f2ea", M(f.x, f.y + H * 0.62 - 1.6, f.z, 0, yaw + Math.PI / 2, 0)], [box(0.12, 1.2, 0.12), "#2b2c30", M(f.x, f.y + H * 0.62 - 0.6, f.z)]); }
  const iron = new THREE.Mesh(merge(parts), vcm()); group.add(iron);
  const lamps = ceilingLamps(T, i0, i1, H * 0.62 - 0.3, 6); if (lamps) group.add(lamps);
  shade(group, T, i0, i1, K.shade);
  // las fachadas, con el nombre en grande
  const tex = signTex(name, K.sign), mS = new THREE.MeshLambertMaterial({ map: tex });
  for (const [i, dir] of [[i0, -1], [i1, 1]]) {
    const f = frame(T, i), yaw = Math.atan2(-f.nz, f.nx), g = new THREE.Group(), fp = [];
    fp.push([box(4, H + 3, 1.2), K.fac, M(-W - 1.4, (H + 3) / 2 - 0.5, 0)], [box(4, H + 3, 1.2), K.fac, M(W + 1.4, (H + 3) / 2 - 0.5, 0)], [box(W * 2 + 6.8, 4.4, 1.2), K.fac, M(0, H + 0.5, 0)]);
    fp.push([box(W * 2 + 7.6, 0.6, 1.6), K.trim, M(0, H + 2.9, 0)], [box(2, 2, 1.4), K.trim, M(0, H + 3.8, 0)]);
    const fac = new THREE.Mesh(merge(fp), vcm()); fac.castShadow = true; g.add(fac);
    const sw = W * 2 + 2, sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw * 160 / 1024), mS); sign.position.set(0, H + 0.6, dir * -0.62 * -1 + 0.0); sign.rotation.y = dir > 0 ? Math.PI : 0;
    sign.position.z = dir > 0 ? -0.62 : 0.62; g.add(sign);
    g.position.set(f.x, f.y, f.z); g.rotation.y = yaw; group.add(g);
  }
  void f0;
}

/**
 * Las zonas y los tramos cubiertos de un circuito. Devuelve { zoneAt: zona de cada muestra (−1 si ninguna), names, covered: muestras bajo techo }
 */
export function dressZones({ group, def, T, heightAt }) {
  const zoneAt = new Int16Array(T.n).fill(-1), names = [], covered = new Uint8Array(T.n);
  if (!T.piece || !def.zones) return { zoneAt, names, covered };
  const first = pc => { for (let i = 0; i < T.n; i++) if (T.piece[i] === pc) return i; return -1; };
  const last = pc => { for (let i = T.n - 1; i >= 0; i--) if (T.piece[i] === pc) return i; return -1; };
  const color = THEME_COL[def.theme];
  // los tramos cubiertos primero (el arco de su zona no se pone: ya tiene la fachada o la boca)
  const coveredPc = new Set();
  for (const [a, b, kind] of def.covers || []) {
    const i0 = first(a), i1 = last(b); if (i0 < 0 || i1 < 0) continue;
    for (let i = i0; i <= i1; i++) covered[i] = 1;
    for (let p = a; p <= b; p++) coveredPc.add(p);
    const z = def.zones.find(z => z[0] === a), nm = z ? z[1][LANG] || z[1].en : "";
    if (HALLS[kind]) hall(group, T, i0, i1, nm, kind); else tunnel(group, T, i0, i1, def.theme, heightAt);
  }
  const put = [];
  def.zones.forEach(([pc, nm], k) => {
    const i0 = first(pc); if (i0 < 0) return;
    names.push(nm[LANG] || nm.en);
    // la zona dura hasta que empieza la siguiente
    const nextPc = def.zones[k + 1] ? def.zones[k + 1][0] : Infinity;
    for (let i = 0; i < T.n; i++) if (T.piece[i] >= pc && T.piece[i] < nextPc) zoneAt[i] = names.length - 1;
    // el arco, en el sitio más recto cerca del comienzo de la zona (en una horquilla, el arco recto colgaría sus banderines sobre la pista)
    if (!coveredPc.has(pc)) { let best = i0 + 1, bc = Infinity;
      for (let d = -40; d <= 90; d++) { const i = wrapI(T, i0 + d); let c = 0; for (let j = -10; j <= 10; j++) c = Math.max(c, T.curv[wrapI(T, i + j)]); const sc = c + Math.abs(d) * 0.0002 + (T.over[i] || (T.ceil && T.ceil[i] < 1e8) ? 1 : 0); if (sc < bc) { bc = sc; best = i; } }
      if (bc < 0.02 && !put.some(i => Math.abs(i - best) < 30) && put.push(best)) arch(group, T, best, names[names.length - 1], color); }   // sin un tramo recto cerca, o pegado a otro arco, sin arco (el nombre sale igual en pantalla)
  });
  return { zoneAt, names, covered };
}
