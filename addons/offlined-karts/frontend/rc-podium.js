/* ═══════════════════════════════════════════════════════════════════════════
   🏆 Offlined Karts — la ceremonia del podio
   Se celebra a pantalla completa en la meta del propio circuito (con sus
   gradas, su faro o su templo detrás). Los cajones suben uno a uno (3.º, 2.º
   y 1.º), los pilotos saltan con sus copas y sus medallas, y delante están
   aparcados sus karts. La escena cuelga del mundo de la carrera: mismo sol,
   misma tinta y mismo estilo de dibujo.
   En coordenadas de la ceremonia: +z mira a la cámara, x a la derecha.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { kartModel, roundedBox } from "./rc-kart.js";
import { toonify } from "./rc-toon.js";
import { merge } from "./rc-props.js";
import { wrapI } from "./rc-track.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), sph = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
const caps = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12), tor = (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 7, 26, a);
const vcm = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const INK = "#231d2b", NAVY = "#2a2438", FONT = '"Segoe UI Black", "Arial Black", system-ui, sans-serif';
const METAL = [["#ffd23a", "#e0a01c", "#fff0a8"], ["#dfe5ee", "#a4aebd", "#ffffff"], ["#e59a5a", "#b06a30", "#ffd0a0"]];   // oro, plata y bronce: [color, sombra, brillo]
const DAIS = 0.5, STEPS = [[0, 1.75], [-3.75, 1.2], [3.75, 0.85]];   // [x, altura] de cada cajón
const T_UP = [1.45, 0.85, 0.3];                                       // cuándo sube cada uno (s): primero el 3.º, al final el 1.º
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const back = u => { u = clamp(u); const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };   // llega, se pasa un poco y vuelve

function tex(w, h, paint) { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** Letras de cartel: cursivas, blancas (o de color) y con contorno de tinta; encoge si no caben */
function lettering(g, s, x, y, px, maxW, fill = "#ffffff", line = 0.2) {
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `italic 900 ${px}px ${FONT}`;
  const w = g.measureText(s).width; if (w > maxW) { px *= maxW / w; g.font = `italic 900 ${px}px ${FONT}`; }
  if (line) { g.lineWidth = px * line; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
}
/** El frente de un cajón: metal en diagonales, el puesto en grande y el nombre en una cinta de su color */
function plate(i, name, color, w, h) {
  const [c0, c1, c2] = METAL[i], W = 512, H = Math.round(512 * h / w);
  return tex(W, H, g => {
    g.fillStyle = c0; g.fillRect(0, 0, W, H);
    g.fillStyle = c1; g.beginPath(); g.moveTo(0, H * 0.35); g.lineTo(W, H * 0.02); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = c2; g.globalAlpha = 0.65; for (const [x, b] of [[60, 34], [112, 12]]) { g.beginPath(); g.moveTo(x + H * 0.4, 0); g.lineTo(x + H * 0.4 + b, 0); g.lineTo(x + b, H); g.lineTo(x, H); g.fill(); } g.globalAlpha = 1;
    const rib = Math.min(82, H * 0.36), top = H - rib;
    lettering(g, String(i + 1), W / 2, top * 0.54, top * 0.98, W);
    g.fillStyle = INK; g.fillRect(0, top - 7, W, rib + 7); g.fillStyle = color; g.fillRect(0, top, W, rib);
    lettering(g, name, W / 2, top + rib * 0.54, rib * 0.76, W - 30);
  });
}
function backdropTex(title, two) {
  return tex(2048, 916, (g, W, H) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    g.fillStyle = "#342c46"; for (let x = -H; x < W; x += 190) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * 0.6, 0); g.lineTo(x + H * 0.6 + 84, 0); g.lineTo(x + 84, H); g.fill(); }
    for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#f4f2ec" : INK; g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(i * 32, H - 64 + j * 32, 32, 32); }
    if (two) return lettering(g, title, W * 0.27, 150, 110, W * 0.46, "#ffd23a"); const [a, b] = title.split(" "); lettering(g, a, W * 0.2, 158, 132, W * 0.31, "#ffd23a"); lettering(g, b, W * 0.8, 158, 132, W * 0.31, "#ffffff");   // a los lados: en medio va el ganador
  });
}

/** La copa, de torno: dorada, plateada o de bronce, con su peana y su estrella */
function trophy(i) {
  const [c0, c1, c2] = METAL[i], P = [[0, 0.3], [0.09, 0.3], [0.07, 0.42], [0.1, 0.5], [0.24, 0.6], [0.33, 0.78], [0.37, 1.02], [0.41, 1.06], [0.36, 1.06], [0.3, 0.85], [0, 0.66]].map(([x, y]) => new THREE.Vector2(x, y));
  const star = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.055 : 0.13; star[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const parts = [[new THREE.LatheGeometry(P, 22), c0, null, true], [cyl(0.2, 0.24, 0.2), INK, M(0, 0.1, 0)], [cyl(0.13, 0.17, 0.12), c1, M(0, 0.25, 0)], [new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: false }), c2, M(0, 0.86, 0.33, -0.12)]];
  for (const s of [1, -1]) parts.push([tor(0.16, 0.035, Math.PI * 1.25), c1, M(s * 0.36, 0.84, 0, 0, s > 0 ? 0 : Math.PI, -Math.PI * 0.62), true]);
  return new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/** El piloto de pie, cabezón y simpático: mono del color del kart, su casco con su dibujo, ojos y la medalla al cuello.
 *  Mide unos 2,3 m. Devuelve { g, armL, armR, head }: los brazos cuelgan del hombro (z = 0 abajo; ±π arriba) */
function driver(look, i) {
  const c = look.c || "#d94a3a", h = look.h || "#f6f3ea", W = "#f6f3ea", dark = "#2c2f3a", [c0, c1] = METAL[i];
  const g = new THREE.Group(), mat = vcm(), add = (parts, to = g) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; to.add(m); return m; };
  const P = [[roundedBox(0.8, 0.78, 0.5, 0.2, 3), c, M(0, 1.08, 0), true], [roundedBox(0.7, 0.12, 0.48, 0.05), dark, M(0, 0.76, 0)], [roundedBox(0.16, 0.1, 0.06, 0.03), c0, M(0, 0.76, 0.25)], [cyl(0.17, 0.22, 0.14), dark, M(0, 1.48, 0)]];
  for (const s of [1, -1]) P.push([caps(0.165, 0.34), c, M(s * 0.2, 0.46, 0), true], [box(0.03, 0.44, 0.1), W, M(s * 0.36, 0.46, 0)], [roundedBox(0.28, 0.24, 0.46, 0.1, 3), dark, M(s * 0.2, 0.12, 0.06), true], [box(0.05, 0.6, 0.3), W, M(s * 0.385, 1.08, 0)]);
  // la medalla: la cinta en uve y el disco
  for (const s of [1, -1]) P.push([box(0.07, 0.42, 0.02), "#d8332a", M(s * 0.09, 1.27, 0.262, 0, 0, -s * 0.38)]);
  P.push([cyl(0.13, 0.13, 0.05, 20), c0, M(0, 1.04, 0.29, Math.PI / 2)], [cyl(0.085, 0.085, 0.06, 20), c1, M(0, 1.04, 0.29, Math.PI / 2)]);
  add(P);
  const head = new THREE.Group(); head.position.y = 1.92; g.add(head);
  const H = [[sph(0.5, 26, 18), h, M(0, 0, 0, 0, 0, 0, 1, 0.96, 1.02), true], [roundedBox(0.66, 0.2, 0.34, 0.09, 3), h, M(0, -0.33, 0.3), true], [cyl(0.13, 0.13, 1.06, 18), dark, M(0, -0.04, -0.04, 0, 0, Math.PI / 2)],
    [new THREE.SphereGeometry(0.507, 26, 12, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.36, Math.PI * 0.26), dark, M(0, 0, 0, 0, 0, 0, 1, 0.96, 1.04), true]];
  for (const s of [1, -1]) H.push([sph(0.115, 14, 10), "#ffffff", M(s * 0.155, 0.02, 0.475, 0, s * 0.25, 0, 0.85, 1.12, 0.45), true], [sph(0.058, 12, 8), INK, M(s * 0.142, 0.025, 0.522, 0, 0, 0, 1, 1.2, 0.5), true], [sph(0.02, 8, 6), "#ffffff", M(s * 0.142 + 0.022, 0.058, 0.55)]);
  const d = look.d ?? 1, st = z => H.push([tor(0.497, 0.035, 3.4), c, M(z, 0, 0, 0, Math.PI / 2, -1.05, 1.02, 0.96, 1), true]);   // de la nuca a la frente, sin tapar los ojos
  if (d === 1) st(0); if (d === 2) { st(0.13); st(-0.13); } if (d === 3) { H.push([tor(0.44, 0.04), c, M(0, 0.24, 0, Math.PI / 2), true], [sph(0.11), c, M(0, 0.52, 0), true]); }
  add(H, head);
  const arm = s => { const a = new THREE.Group(); a.position.set(s * 0.44, 1.36, 0); g.add(a); add([[sph(0.17, 14, 10), c, null, true], [caps(0.125, 0.36), c, M(0, -0.28, 0), true], [cyl(0.135, 0.135, 0.08), W, M(0, -0.5, 0)], [sph(0.155, 14, 10), dark, M(0, -0.62, 0), true]], a); return a; };
  return { g, head, armL: arm(-1), armR: arm(1) };
}

export class Podium {
  /** R: la carrera (escena, pista, mundo y efectos) · top: hasta tres { name, color, look } en orden de llegada */
  constructor(R, top) {
    this.R = R; this.t = 0; this.cam = new THREE.PerspectiveCamera(40, 1, R.racers[0].cam.near, R.racers[0].cam.far); this.panel = null; this.boom = [0, 0, 0]; this.canT = 2.6;
    const T = R.T, open = !T.loop, i = wrapI(T, open ? T.finishIdx + 27 : 9), g = this.g = new THREE.Group(); g.name = "podio";
    // de salida a meta se mira hacia delante (lo que hay más allá de la meta); en un circuito, hacia el pórtico y las gradas
    this.f = open ? -1 : 1; const fx = T.tx[i] * this.f, fz = T.tz[i] * this.f;
    g.position.set(T.x[i], T.y[i] + 0.02, T.z[i]); g.rotation.y = Math.atan2(fx, fz); this.slope = k => T.y[wrapI(T, i + Math.round(k / 2) * this.f)] - T.y[i];
    this.build(top); toonify(g);
    // con poca luz (de noche o con el sol a la espalda) la ceremonia tiene luz propia; sin focos nuevos, que obligarían a rehacer el mundo
    const sd = R.world.sunDir, dim = R.world.night ? 0.55 : sd && sd.x * fx + sd.z * fz < 0.15 ? 0.24 : 0.1, seen = new Set();
    g.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m.isMeshToonMaterial || seen.has(m)) continue; seen.add(m); const b0 = m.onBeforeCompile, k0 = m.customProgramCacheKey();
      m.onBeforeCompile = sh => { b0(sh); sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${dim.toFixed(2)};`); }; m.customProgramCacheKey = () => k0 + "pod" + dim; m.fog = false; } });
    R.scene.add(g); this.pose(0);
  }
  build(top) {
    const g = this.g, add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; }, W = 12.4, X = top.length === 2 ? [1.95, -1.95] : STEPS.map(s => s[0]);   // con dos, los cajones van centrados
    // la tarima, con su canto a cuadros, dos escalones y la alfombra roja
    const D = [[box(W, 1.6, 4.6), NAVY, M(0, DAIS - 0.8, 0)], [box(W + 0.16, 0.1, 4.76), "#cfc9c0", M(0, DAIS - 0.02, 0)], [box(4.6, 1.3, 0.8), "#3a3350", M(X[0], DAIS * 0.5 - 0.65, 2.6)], [box(2.7, 0.03, 4.4), "#c8322c", M(X[0], DAIS + 0.05, 0.1)], [box(2.7, 0.03, 0.84), "#c8322c", M(X[0], DAIS * 0.5 + 0.02, 2.62)]];
    for (let k = 0; k < 32; k++) D.push([box(W / 32, 0.17, 0.04), k % 2 ? "#f4f2ec" : INK, M(-W / 2 + (k + 0.5) * W / 32, DAIS - 0.2, 2.31)]);
    // el telón: el panel con el rótulo, su marco y dos torres con banderas
    for (const s of [1, -1]) { D.push([box(0.42, 7.1, 0.42), INK, M(s * 6.35, 2.85, -2.1)], [box(0.6, 0.18, 0.6), "#ffd23a", M(s * 6.35, 6.45, -2.1)], [sph(0.24), "#ffd23a", M(s * 6.35, 6.75, -2.1), true]); }
    D.push([box(12.7, 0.24, 0.5), INK, M(0, 5.97, -2.1)], [box(12.7, 0.1, 0.54), "#ffd23a", M(0, 6.13, -2.1)]);
    const base = new THREE.Mesh(merge(D), vcm()); base.castShadow = base.receiveShadow = true; g.add(base);
    add(new THREE.Mesh(new THREE.PlaneGeometry(12.3, 5.5), new THREE.MeshLambertMaterial({ map: backdropTex("OFFLINED KARTS", top.length === 2) })), 0, 3.2, -1.98);
    add(new THREE.Mesh(box(12.3, 5.5, 0.1), new THREE.MeshLambertMaterial({ color: NAVY })), 0, 3.2, -2.06);
    // la corona de laurel, detrás del ganador
    { const L = []; for (const s of [1, -1]) for (let k = 0; k < 13; k++) { const a = -Math.PI / 2 + s * (0.25 + k * 0.205); for (const r of [1.42, 1.72]) L.push([sph(0.2, 8, 6), k % 2 ? "#e0a01c" : "#ffd23a", M(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a + s * (r > 1.5 ? 0.9 : 2.2), 1.05, 0.42, 0.25), true]); }
      add(new THREE.Mesh(merge(L), vcm()), X[0], 3.35, -1.86); }
    // las banderas de las torres, a cuadros
    this.flags = [1, -1].map(s => { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.15, 10, 1).translate(0.95, 0, 0), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(256, 160, q => { for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) { q.fillStyle = (a + b) % 2 ? "#f4f2ec" : INK; q.fillRect(a * 32, b * 32, 32, 32); } }) })); if (s < 0) f.scale.x = -1; return add(f, s * 6.35, 7.7, -2.1); });
    { const p = [1, -1].map(s => [cyl(0.05, 0.05, 1.9, 8), "#c9cdd6", M(s * 6.35, 7.5, -2.1)]); g.add(new THREE.Mesh(merge(p), vcm())); }
    // los cañones de confeti, a los lados
    { const p = []; for (const s of [1, -1]) p.push([cyl(0.3, 0.38, 1.1, 14), "#ffd23a", M(s * 5.7, DAIS + 0.55, 1.7, 0, 0, s * 0.35)], [cyl(0.33, 0.33, 0.14, 14), INK, M(s * 5.52, DAIS + 1.02, 1.7, 0, 0, s * 0.35)], [box(0.8, 0.24, 0.8), INK, M(s * 5.75, DAIS + 0.1, 1.7)]); const m = new THREE.Mesh(merge(p), vcm()); m.castShadow = true; g.add(m); }
    // los cajones y su gente
    const shadows = !this.R.world.sun.castShadow, blob = shadows && tex(64, 64, q => { const r = q.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, "rgba(20,14,30,.55)"); r.addColorStop(1, "rgba(20,14,30,0)"); q.fillStyle = r; q.fillRect(0, 0, 64, 64); });
    const shade = (to, w, d, y, z = 0) => { if (!blob) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); m.position.set(0, y, z); to.add(m); };
    this.men = top.slice(0, 3).map((p, i) => {
      const x = X[i], h = STEPS[i][1], look = typeof p.look === "object" && p.look ? p.look : { c: p.color }, [c0, c1] = METAL[i], s = add(new THREE.Group(), x, DAIS, i ? 0.15 : 0), w = 3.5, d = 2.9;
      const b = new THREE.Mesh(merge([[box(w, h, d), c1, M(0, h / 2, 0)], [box(w + 0.14, 0.13, d + 0.14), INK, M(0, h - 0.02, 0)], [box(w, 0.05, d), c0, M(0, h + 0.07, 0)], [box(2.2, 0.03, 2.1), "#c8322c", M(0, h + 0.1, 0)]]), vcm()); b.castShadow = b.receiveShadow = true; s.add(b);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.14), new THREE.MeshLambertMaterial({ map: plate(i, p.name, p.color, w - 0.12, h - 0.14) })); f.position.set(0, (h - 0.1) / 2, d / 2 + 0.012); s.add(f);
      const m = driver(look, i), cup = trophy(i); m.g.position.set(0, h + 0.11, 0.1); m.g.scale.setScalar(i ? 1 : 1.08); s.add(m.g); cup.castShadow = true;
      if (i) { cup.scale.setScalar(0.92); cup.position.set(0, -0.6, 0); cup.rotation.x = Math.PI; m.armR.add(cup); } else { cup.scale.setScalar(1.25); cup.position.set(0, 2.62, 0.12); m.g.add(cup); }   // el ganador la levanta con las dos manos
      shade(s, 1.7, 1.5, h + 0.13, 0.1);
      // su kart, aparcado delante
      const k = new THREE.Group(), kart = kartModel(look); kart.rotation.y = -Math.PI / 2; k.add(kart); k.rotation.y = top.length === 1 ? 0.35 : [0, 0.3, -0.3][i]; add(k, top.length === 2 ? [2.2, -2.2][i] : [0, -4.25, 4.25][i], 0, i ? 6 : top.length === 1 ? 5.4 : 6.6);
      for (const mt of kart.userData.mats || []) mt.transparent = false;
      k.position.y = this.slope(k.position.z) + 0.01; shade(k, 2.9, 5.2, 0.03);
      return { ...m, s, x, h, i, cup, kart: k };
    });
  }
  /** t: segundos desde que empezó la ceremonia */
  pose(t) {
    for (const m of this.men) {
      const u = t - T_UP[m.i], r = back(u / 0.55), jt = Math.max(0, u - 0.62);
      m.s.position.y = DAIS - (m.h + 0.2) * (1 - r); m.s.visible = u > 0;
      m.g.visible = u > 0.18; const fall = clamp((u - 0.18) / 0.36), drop = 5 * (1 - fall * fall);   // cae sobre su cajón…
      const per = [0.62, 0.86, 0.95][m.i], ph = (jt % per) / per, on = jt > 0.15 && (m.i === 0 ? (t % 5) < 3.4 : (t + m.i * 1.7) % 4.6 < 1.75), y = on ? Math.sin(ph * Math.PI) * [0.5, 0.3, 0.26][m.i] : 0;
      const sq = fall < 1 ? 1.06 : jt < 0.22 ? 1 - 0.16 * Math.sin(jt / 0.22 * Math.PI) : on && (ph < 0.1 || ph > 0.9) ? 0.94 : 1 + 0.012 * Math.sin(t * 3 + m.i), S = m.i ? 1 : 1.08;   // …se aplasta un poco, y a saltar
      m.g.position.y = m.h + 0.11 + drop + y; m.g.scale.set(S * (2 - sq), S * sq, S * (2 - sq));
      m.head.rotation.set(0.05 * Math.sin(t * 2.3 + m.i), 0.28 * Math.sin(t * 0.9 + m.i * 2.1), 0.07 * Math.sin(t * 1.7 + m.i));
      if (m.i === 0) { const up = smooth(jt / 0.35), w = Math.sin(t * 5) * 0.05; m.armL.rotation.set(-0.1 * up, 0, -(0.15 + 2.68 * up) + w); m.armR.rotation.set(-0.1 * up, 0, 0.15 + 2.68 * up + w); m.cup.visible = up > 0.5; m.cup.position.set(w * 1.4, 2.0 + 0.62 * up, 0.12); m.cup.rotation.y = Math.sin(t * 0.8) * 0.5; m.g.rotation.y = Math.sin(t * 0.7) * 0.16; }
      else { const s = smooth(jt / 0.35), sg = 1; m.armR.rotation.set(-0.15, 0, sg * (0.15 + 2.45 * s) + Math.sin(t * 4 + m.i) * 0.07); m.cup.rotation.set(Math.PI, 0, 0);
        m.armL.rotation.set(-0.2 * s, 0, -(0.2 + (m.i === 1 ? 1.9 + Math.sin(t * 9) * 0.35 : 0.35 + 1.5 * Math.abs(Math.sin(t * 3))) * s)); m.g.rotation.y = -Math.sign(m.x) * 0.2 + Math.sin(t * 0.8 + m.i) * 0.12; }
      m.kart.visible = true;
    }
    for (const [q, f] of this.flags.entries()) { const p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setZ(k, Math.sin(x * 3.2 - t * 6 + q) * 0.13 * x); } p.needsUpdate = true; }
  }
  /** Un punto de la ceremonia en coordenadas del mundo */
  at(x, y, z) { return this.g.localToWorld(new THREE.Vector3(x, y, z)); }
  tick(dt) {
    const t = this.t += dt, fx = this.R.fx; this.pose(t); this.g.updateMatrixWorld();
    for (const m of this.men) if (!this.boom[m.i] && t > T_UP[m.i] + 0.55) { this.boom[m.i] = 1; const p = this.at(m.x, m.h + 2.6, 0.4); fx.burst(p.x, p.y, p.z, m.i ? 60 : 200, m.i ? 7 : 11, 1.4); if (!m.i && this.onWin) this.onWin(); }
    if (t > this.canT) { this.canT = t + 2.6; for (const s of [1, -1]) { const p = this.at(s * 5.4, 2, 1.7); fx.burst(p.x, p.y, p.z, 55, 12, 0.6); } }
    // la cámara: arranca cerca y baja, y se abre hasta que cabe todo en lo que deja libre el panel de resultados
    const { W, H } = this.R, B = this.panel || { x: 0, y: 0, w: 0, h: 0 }, side = B.w > 0 && B.h > H * 0.75, fw = side ? W - B.w : W, fh = B.w > 0 && !side ? H - B.h : H;
    const cam = this.cam, tan = Math.tan(cam.fov * Math.PI / 360) * fh / H, D = Math.max([6.3, 6.7, 7.1][this.men.length - 1] / (tan * fw / fh), 4.95 / tan) + 3.6, u = smooth(t / 2.7), sw = Math.sin(t * 0.22) * 0.14 * u;
    const d = D * (0.62 + 0.38 * u), p = this.at(Math.sin(sw + (1 - u) * 0.45) * d, 1.9 + 2.5 * u, Math.cos(sw + (1 - u) * 0.45) * d), l = this.at(0, 2.35 + 0.2 * u, 0.6);
    cam.position.copy(p); cam.aspect = W / H; cam.lookAt(l);
    // el centro del hueco libre pasa a ser el centro de la imagen
    const ox = side ? (B.x > W / 2 - B.w / 2 ? B.w / 2 : -B.w / 2) : 0, oy = side || !B.w ? 0 : B.h / 2;
    if (ox || oy) cam.setViewOffset(W, H, ox, oy, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  dispose() { this.g.removeFromParent(); this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); }); }
}
