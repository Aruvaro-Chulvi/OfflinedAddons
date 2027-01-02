/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — ver venir las curvas
   · Antes de cada curva: un cartel con flechas (1 = curva grande, 2 = media,
     3 = horquilla) y, en las medias y las horquillas, marcas de frenada de
     100 y 50 m por fuera.
   · Por fuera de cada curva, flechas pequeñas en el muro, una cada ~10 m.
   · La trazada (opcional, igual para todos): una línea fina en el asfalto que
     va de fuera a dentro y otra vez fuera; verde donde se va a fondo,
     amarilla donde hay que soltar y roja donde hay que frenar.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { wrapI } from "./rc-track.js";
import { splitPoints, dressSplits } from "./rc-splits.js";

const INK = "#231d2b";
function tex(draw, w = 256, h = 128) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Cartel con n flechas (blanco sobre rojo, con contorno de tinta) */
function chevTex(n) {
  return tex((g, w, h) => {
    g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = n === 3 ? "#d8332a" : n === 2 ? "#e8762a" : "#f2c230"; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = n === 1 ? INK : "#ffffff";
    const sp = 56, x0 = w / 2 - (n - 1) * sp / 2 - 22;
    for (let i = 0; i < n; i++) { const x = x0 + i * sp; g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 40, h / 2); g.lineTo(x, h - 22); g.lineTo(x + 20, h - 22); g.lineTo(x + 60, h / 2); g.lineTo(x + 20, 22); g.fill(); }
  });
}
function markerTex(txt) {
  return tex((g, w, h) => {
    g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = INK; g.font = "900 150px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 8, w - 30);
  }, 256, 256);
}

/** La señal de un punto de tiempo: su número sobre amarillo */
function splitTex(txt) {
  return tex((g, w, h) => {
    g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23a"; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = INK; g.font = "900 200px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 12);
  }, 256, 256);
}

/** Los tramos curvos: [inicio, fin, gravedad 1–3, signo] */
function corners(T) {
  const n = T.n, out = [], cIn = 0.0075;
  let i0 = -1;
  for (let k = 0; k <= n; k++) {
    const i = wrapI(T, k), on = T.curv[i] > cIn;
    if (on && i0 < 0) i0 = k;
    if ((!on || k === n) && i0 >= 0) {
      let mx = 0, sg = 0; for (let j = i0; j < k; j++) { const c = T.curv[wrapI(T, j)]; if (c > mx) { mx = c; sg = Math.sign(T.scurv[wrapI(T, j)]); } }
      if (k - i0 > 6) out.push([i0, k, mx > 0.034 ? 3 : mx > 0.016 ? 2 : 1, sg]);
      i0 = -1;
    }
  }
  return out;
}

export function dressSigns({ group, T, heightAt, covered }) {
  const n = T.n, W = i => { const j = wrapI(T, i); return T.hw[j] + T.edge[j]; }, step = T.len / n;
  const P = (i, lat) => { const j = wrapI(T, i); return [T.x[j] - T.tz[j] * lat, T.y[j] - lat * Math.tan(T.bank[j] || 0), T.z[j] + T.tx[j] * lat, j]; };
  const C = corners(T), mats = [1, 2, 3].map(k => new THREE.MeshLambertMaterial({ map: chevTex(k), side: THREE.DoubleSide })), small = [1, 2, 3].map(k => new THREE.MeshLambertMaterial({ map: chevTex(k), side: THREE.DoubleSide }));
  const m100 = new THREE.MeshLambertMaterial({ map: markerTex("100") }), m50 = new THREE.MeshLambertMaterial({ map: markerTex("50") });
  const post = new THREE.MeshLambertMaterial({ color: 0x9aa0a6 });
  // un cartel de cara a los que llegan (su eje x a lo ancho de la pista); mirror: flechas hacia el otro lado
  const V = (a, b, c) => new THREE.Vector3(a, b, c), UP = V(0, 1, 0);
  const board = (i, lat, w, h, mat, mirror, y = 1.6) => {
    const [x, , z, j] = P(i, lat), gy = heightAt(x, z);
    const pn = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const m = new THREE.Matrix4().makeBasis(V(-T.tz[j], 0, T.tx[j]), UP, V(-T.tx[j], 0, -T.tz[j]));
    if (mirror) m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    m.setPosition(x, gy + y, z); pn.matrixAutoUpdate = false; pn.matrix.copy(m); group.add(pn);
    for (const sx of [-w * 0.35, w * 0.35]) { const ps = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, y, 6), post); ps.position.set(x - T.tz[j] * sx, gy + y / 2 - h / 4, z + T.tx[j] * sx); group.add(ps); }
  };
  // los puntos de tiempo: la línea pintada y una señal a cada lado
  if (T.custom && !T.def.hidden) {
    dressSplits({ group, T });
    splitPoints(T).forEach((p, q) => { if (T.br[p.i] || T.over[p.i] || (covered && covered[p.i])) return; const m = new THREE.MeshLambertMaterial({ map: splitTex(String(q + 1)) }); for (const sg of [-1, 1]) board(p.i, sg * (W(p.i) + 0.5 + 0.7), 1.4, 1.4, m, false, 2.4); });
  }
  const wallArrows = [];
  for (const [a, b, sev, sg] of C) {
    if (covered && covered[a % n]) continue;
    const out = -sg;   // por fuera de la curva (el centro de la curva queda hacia sg·N)
    const back = k => a - Math.round(k / step);
    // detrás de la valla entero (el cartel es ancho: su centro, medio ancho más allá)
    board(back(30), out * (W(back(30)) + 0.5 + 1.8), 3.6, 1.8, mats[sev - 1], sg < 0, 2.6);   // el cartel grande, ~30 m antes, las flechas hacia donde gira
    if (sev >= 2) { board(back(100), out * (W(back(100)) + 0.5 + 0.75), 1.5, 1.5, m100, false, 1.6); board(back(50), out * (W(back(50)) + 0.5 + 0.75), 1.5, 1.5, m50, false, 1.6); }
    // flechas pequeñas por fuera, a lo largo de la curva (en el muro), apuntando hacia delante
    for (let i = a + 3; i < b - 2; i += Math.max(3, Math.round(10 / step))) wallArrows.push([i, out, sev]);
  }
  // las flechas del muro: una malla por gravedad (instancias)
  for (let sev = 1; sev <= 3; sev++) {
    const L = wallArrows.filter(w => w[2] === sev); if (!L.length) continue;
    const geo = new THREE.PlaneGeometry(1.8, 0.9), im = new THREE.InstancedMesh(geo, small[sev - 1], L.length);
    L.forEach(([i, out], k) => {
      const [x, y, z, j] = P(i, out * (W(i) - 0.2));
      const m = new THREE.Matrix4().makeBasis(V(T.tx[j], 0, T.tz[j]), UP, V(-T.tz[j], 0, T.tx[j]));
      if (out > 0) m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      m.setPosition(x, y + 1.35, z); im.setMatrixAt(k, m);
    });
    im.computeBoundingSphere(); im.name = "signArrows"; group.add(im);
  }
}

