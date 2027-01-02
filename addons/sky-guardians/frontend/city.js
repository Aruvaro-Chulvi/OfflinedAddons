/* ═══════════════════════════════════════════════════════════════════════════
   🌆 Arcade Flow Sky Defender — el aspecto de la ciudad, con el estilo de dibujo de Offlined Karts
   arena.js decide el trazado y los choques (parts: las cajas de los edificios); aquí se viste:
   · edificios: InstancedMesh por sectores con la textura de fachadas (facades.js); de noche, las ventanas se encienden una a una;
   · suelo pintado en el sombreador: calzadas, carriles, pasos de cebra, aceras, plazas, parques, río y campos;
   · detalle de cerca: pretiles, cornisas, depósitos, aires, farolas, árboles, coches aparcados, terrazas… por sectores de 500 m: solo
     se dibujan los de alrededor que entran en la vista; al alejarse, encogen hasta desaparecer (sin saltos);
   · vida: coches por las avenidas, tren elevado, barcas y dirigibles.
   Nada de rojo vivo en la ciudad: es el color de los enemigos (la torre, rojiblanca, es la excepción).
   ═══════════════════════════════════════════════════════════════════════════ */
import { toon, rng } from "./toon.js";
import { facadeArray, signTexture, STYLE, WIDE_N, TALL_N } from "./facades.js";

const CELL = 9.5, SHOP_H = 9;                  // una ventana son 9,5 m; la planta baja, 9
const SEC = 500;   // sectores del detalle de cerca
// Cada barrio, su gama y sus fachadas
const GAMA = [
  { col: ["#f4e3c4", "#e8d8c8", "#a9cbd6", "#d8d0e0", "#f2c9a0", "#cfe4e6"], sty: ["glass", "deco", "stone", "ribbon", "glass"] },
  { col: ["#e8986e", "#cf7f62", "#c08a6a", "#e6b25a", "#f2c9a0", "#d8a07a"], sty: ["brick", "brick", "stone", "deco", "balcony"] },
  { col: ["#fff0d8", "#ffd98a", "#f7b88a", "#f4c4b0", "#a8d4cc", "#fff4e4"], sty: ["med", "med", "balcony", "stone", "panels"] },
  { col: ["#d6ece4", "#9cc4d4", "#f4f0e6", "#8fb0cc", "#f0cc7a", "#e4e8ee"], sty: ["ribbon", "glass", "panels", "ribbon", "balcony"] },
  { col: ["#d8c8e4", "#f4d8d0", "#c4d09c", "#e8bca8", "#fff4e0", "#b8c4e4"], sty: ["stone", "balcony", "deco", "brick", "panels"] },
];
const ROOFS = ["#c8b8a8", "#b9a99c", "#a8a4b0", "#c4b49a", "#9cae9c"], TILES = ["#4f8f86", "#d08a4a", "#e2b24a", "#5a7a9c", "#7a6a9c"], LEAF = ["#8fb848", "#6fa044", "#a8c04c", "#5f9a4c", "#e0a040", "#d8b848"];

export function dress(THREE, A) {
  const { root, keep, parts, parks, special, signs, tall, crossings, shadows, heightFn, river, riv, districtOf, K, seed } = A;
  const { BLOCK, AVENUE, AVE_HALF, CITY_R, PLAZA_R, RAIL_R, RAIL_Y, RAIL_W, RIV_W, RIV_A, RIV_F } = K, F1 = v => v.toFixed(1);
  const NEAR_R = shadows ? 1300 : 850, BIT_R = shadows ? 750 : 500;   // hasta dónde se dibuja el detalle y lo menudo; en «Rendimiento», menos
  const R = rng(seed * 991 + 17), C = h => new THREE.Color(h), pick = a => a[(R() * a.length) | 0], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const U = { uLitK: { value: 0 }, uTime: { value: 0 }, uOn: { value: [1, 1, 1, 1, 1] }, uNightK: { value: 0 } };
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qY = new THREE.Quaternion(), UP = V(0, 1, 0), p = V(), s = V(), e3 = new THREE.Euler();
  const inst = [];

  // ── Edificios ──
  const uFac = { value: keep(facadeArray(THREE)) };
  const bMat = keep(toon(THREE, { color: 0xffffff }, { key: "fac", patch: sh => {
    Object.assign(sh.uniforms, U, { uFac });
    sh.vertexShader = "attribute vec4 aFac;\nattribute vec4 aInf;\nattribute vec3 aRoof;\nvarying vec2 vFuv;\nvarying vec3 vTint;\nflat varying vec4 vInf;\nflat varying float vLay;\nflat varying float vNv;\nvarying float vGy;\nuniform float uOn[5];\n" +
      sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        { bool roof = abs(normal.y) > 0.6; vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vInf = vec4(aInf.x, uOn[int(aInf.y + 0.5)], aInf.z, normal.y < -0.6 ? 2.0 : roof ? 1.0 : 0.0); vNv = aFac.z; vGy = position.y * sz.y + aInf.w;
          vTint = roof ? aRoof : instanceColor.rgb; vLay = roof ? (aFac.w > 9.5 ? 10.0 : 9.0) : aFac.w;
          vFuv = roof ? position.xz * sz.xz / 9.0 : vec2(uv.x * (abs(normal.x) > 0.5 ? aFac.y : aFac.x), position.y * aFac.z); }`)
        .replace("#include <color_vertex>", "vColor = vec3(1.0);");
    sh.fragmentShader = "precision highp sampler2DArray;\nuniform sampler2DArray uFac;\nuniform float uLitK;\nuniform float uTime;\nvarying vec2 vFuv;\nvarying vec3 vTint;\nflat varying vec4 vInf;\nflat varying float vLay;\nflat varying float vNv;\nvarying float vGy;\nvec3 fLit;\n" +
      sh.fragmentShader.replace("#include <color_fragment>", `
        { vec2 sh4 = floor(fract(vInf.x * vec2(7.13, 3.77)) * 4.0) / 4.0;
          vec2 uvF = vFuv / 4.0 + sh4; vec4 tx = texture(uFac, vec3(uvF, vLay));
          vec3 wall = tx.rgb * vTint; float gl = tx.a, side = 1.0 - step(0.5, vInf.w);
          float shop = step(7.5, vLay) * (1.0 - step(8.5, vLay)); wall = mix(wall, tx.rgb, shop);
          diffuseColor.rgb = mix(wall, tx.rgb, gl);
          float top = (vNv - vFuv.y) * ${F1(CELL)}, bl = (1.0 - shop) * side * step(vLay, 7.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vTint * 1.14, bl * step(top, 2.4)); diffuseColor.rgb *= 1.0 - 0.32 * bl * step(2.4, top) * step(top, 3.6);   // cornisa pintada, con su sombra
          float bandN = mod(floor(vFuv.y + 0.001), 7.0), fb = fract(vFuv.y); diffuseColor.rgb = mix(diffuseColor.rgb, vTint * 1.1, bl * step(6.5, bandN) * step(0.88, fb) * step(12.0, top));
          diffuseColor.rgb *= mix(0.8, 1.0, smoothstep(0.0, 34.0, vGy)) * mix(1.0, 1.06, smoothstep(120.0, 420.0, vGy));
          if (vInf.z > 0.5) { float by = vFuv.y * ${F1(CELL)}; vec2 hz = vFuv * ${F1(CELL)}; if (vInf.w > 1.5) diffuseColor.rgb = vTint * 0.8; else if (side > 0.5 && by < 3.2) diffuseColor.rgb = mix(vec3(0.96, 0.62, 0.05), vec3(0.09, 0.07, 0.12), step(0.5, fract((hz.x + by) / 7.0))); }
          // ventanas encendidas: cada una a su hora; de lejos, la media (sin parpadeos)
          float fw = max(fwidth(vFuv.x), fwidth(vFuv.y)); fLit = vec3(0.0);
          if (uLitK > 0.0 && side * gl > 0.0) { vec2 cl = floor(vFuv); float hs = fract(sin(dot(cl + vInf.x * 311.0, vec2(12.9898, 78.233))) * 43758.5453), hc = fract(hs * 57.31);
          float lit = mix(step(1.0 - uLitK, hs), uLitK, smoothstep(0.35, 0.9, fw)); if (shop > 0.5) lit = step(0.02, uLitK) * smoothstep(0.02, 0.2, uLitK);
          vec3 lc = hc < 0.45 ? vec3(1.0, 0.68, 0.24) : hc < 0.8 ? vec3(1.0, 0.8, 0.45) : hc < 0.93 ? vec3(1.0, 0.55, 0.16) : vec3(0.55, 0.8, 1.0);
          fLit = side * gl * lit * vInf.y * lc * 0.92 * (0.75 + 0.25 * fract(hs * 9.7)); diffuseColor.rgb *= 1.0 - 0.8 * side * gl * lit * vInf.y; } }`)
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += fLit;");
  } }));
  const bGeo = keep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const flat = g => { const f = g.toNonIndexed(); g.dispose(); f.computeVertexNormals(); return keep(f); };
  const oGeo = flat(new THREE.CylinderGeometry(0.541, 0.541, 1, 8, 1).rotateY(Math.PI / 8).translate(0, 0.5, 0));
  const sGeo = flat(new THREE.ConeGeometry(0.7071, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0));

  // El detalle: cada tipo, su lista de copias [x, y, z, escala xyz, giro, color]
  const near = {}, add = (k, x, y, z, a, b, d, col, ry = 0) => { (near[k] ||= []).push([x, y, z, a, b, d, ry, col.isColor ? col : C(col)]); };
  const box = (x, y, z, w, h, d, col, ry = 0) => add(Math.max(w, h, d) < 13 ? "bit" : "box", x, y, z, w, h, d, col, ry), cyl = (x, y, z, r, h, col) => add("cyl", x, y, z, r * 2, h, r * 2, col), cone = (x, y, z, r, h, col) => add("cone", x, y, z, r * 2, h, r * 2, col);
  const tree = (x, y, z, k, col) => add("tree", x, y, z, k, k * (0.9 + 0.25 * R()), k, col || pick(LEAF), R() * 6.28);
  const far = [];   // cajas que se ven siempre (grúas, puentes…): [x, y, z, w, h, d, color, giro y, giro z]

  // Lo de encima de una azotea. y: su altura · w, d: lo que mide · oct: de ocho lados
  function roofTop(b, y, big) {
    const { x, z, w, d } = b, k = b.oct ? 0.62 : 1, trim = b.trim, H = 1.9, T = 1.5, y0 = y - 0.2;
    if (!b.oct) { box(x, y0, z - d / 2 + T / 2, w + 1, H, T, trim); box(x, y0, z + d / 2 - T / 2, w + 1, H, T, trim); box(x - w / 2 + T / 2, y0, z, T, H, d - 2, trim); box(x + w / 2 - T / 2, y0, z, T, H, d - 2, trim); }
    if (!big) return;
    const W = w * k * 0.5 - 5, D = d * k * 0.5 - 5, at = () => [x + (R() * 2 - 1) * W, z + (R() * 2 - 1) * D]; if (W < 4 || D < 4) return;
    const n = 1 + Math.min(3, (w * d) / 2600 | 0); let used = R() * 9 | 0;
    for (let i = 0; i < n; i++, used++) {
      const [a, c] = at(), kd = used % 9;
      if (kd === 0) { for (const [u, v] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) box(a + u, y, c + v, 0.9, 7, 0.9, C("#6a5a58")); cyl(a, y + 6.5, c, 5, 9, C("#c08a5c")); cyl(a, y + 9, c, 5.15, 0.8, C("#6a5a58")); cone(a, y + 15.5, c, 5.8, 4.4, C("#6f7f8e")); }   // depósito de agua
      else if (kd === 1 || kd === 5) for (let j = 0; j < 3; j++) { const u = a + (j - 1) * 6.5; box(u, y, c, 5, 3.4, 5, C("#e6e2da")); cyl(u, y + 3.4, c, 1.9, 0.6, C("#6c7484")); }   // aires
      else if (kd === 2) { box(a, y, c, 11, 8, 9, trim); box(a, y + 8, c, 12.5, 0.9, 10.5, b.roof); box(a + 5.6, y, c, 0.4, 5.6, 3.4, C("#4f7a8a")); box(a - 2, y + 8.9, c, 0.5, 12, 0.5, C("#565c6c")); box(a - 2, y + 17, c, 5, 0.4, 0.4, C("#565c6c")); box(a - 2, y + 14, c, 7, 0.4, 0.4, C("#565c6c")); }   // caseta con antena
      else if (kd === 3) { box(a, y, c, 16, 0.7, 13, C("#8fb858")); for (let j = 0; j < 4; j++) tree(a + (R() - 0.5) * 13, y + 0.5, c + (R() - 0.5) * 10, 0.45 + 0.25 * R()); box(a + 9.5, y, c, 1, 1.4, 7, C("#c08a5c")); }   // jardín
      else if (kd === 4 && W > 13 && D > 13) { cyl(x, y, z, 12, 1.4, C("#8a90a0")); cyl(x, y + 1.4, z, 10.6, 0.25, C("#5f6678")); box(x - 3.4, y + 1.5, z, 1.7, 0.3, 10, C("#fff6dc")); box(x + 3.4, y + 1.5, z, 1.7, 0.3, 10, C("#fff6dc")); box(x, y + 1.5, z, 5.2, 0.3, 1.7, C("#fff6dc")); return; }   // helipuerto
      else if (kd === 6) { box(a, y, c, 17, 1.6, 10, C("#fff6e8")); box(a, y + 1.65, c, 14, 0.1, 7, C("#3fb4d0")); for (let j = 0; j < 3; j++) { cyl(a - 7 + j * 7, y, c + 8.5, 0.2, 4, C("#ffffff")); cone(a - 7 + j * 7, y + 3.4, c + 8.5, 2.6, 1.5, C(["#f2b63a", "#4aa0c8", "#f09a6a"][j])); } }   // piscina
      else if (kd === 7) for (let j = 0; j < 3; j++) { box(a, y + 1.4, c + (j - 1) * 4.4, 13, 0.35, 3.4, C("#33517e")); box(a, y, c + (j - 1) * 4.4, 12, 1.4, 0.4, C("#c8ccd4")); }   // placas solares
      else { box(a - 8, y, c, 0.4, 5, 0.4, C("#565c6c")); box(a + 8, y, c, 0.4, 5, 0.4, C("#565c6c")); box(a, y + 4.7, c, 16, 0.15, 0.15, C("#fffaf0")); for (let j = 0; j < 6; j++) box(a - 6.6 + j * 2.6, y + 1.8 + (j % 3) * 0.4, c, 1.9, 2.9 - (j % 3) * 0.4, 0.15, C(["#ffffff", "#7ab8e0", "#f2c84a", "#f09a6a", "#a8d08a", "#d8a8d8"][j])); }   // la colada
    }
  }
  const awnings = (x, y, z, w, d) => {   // toldos de verdad sobre los escaparates
    const c = pick(["#e08a3a", "#3f9a8a", "#4a7ac0", "#e8b83a", "#8a5ab0", "#4f9a4a", "#d8709a"]), cream = C("#fffaf0"), cc = C(c);
    for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const L = ax ? d : w; if (L < 40) continue; const n = Math.floor(L / 26); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 26; for (let j = 0; j < 4; j++) box(ax ? x + sg * (w / 2 + 2) : x + o + (j - 1.5) * 4, y + 6, ax ? z + o + (j - 1.5) * 4 : z + sg * (d / 2 + 2), ax ? 4.4 : 4, 0.7, ax ? 4 : 4.4, j & 1 ? cream : cc); } }
  };

  const items = [], push = (b, style, tint, roof, o = {}) => items.push({ ...b, style, tint, roofC: roof, ...o });
  let cur = null;   // la paleta del edificio, para que sus pisos de arriba sean iguales
  for (let bi = 0; bi < parts.length; bi++) {
    const b = parts[bi];
    if (b.mast) { b.w < 2 ? far.push([b.x, b.y, b.z, 1.4, b.h, 1.4, C("#5a6072")]) : far.push([b.x, b.y, b.z, b.w, b.h, b.d, C("#d8d0c4")]); continue; }
    const dst = districtOf(b.x, b.z);
    if (b.pylon) { far.push([b.x, b.y, b.z, 6, b.h, 6, C("#4a9a94")]); far.push([b.x, 44, b.z, 8, 4, 8, C("#fff6e4")]); continue; }
    if (b.cross) { push(b, b.cross === "arch" ? "deco" : "ribbon", C(b.cross === "arch" ? "#f0dcc0" : "#b8d8dc"), C("#c4b49a"), { cr: 1, dst }); b.trim = C("#fffaf0"); if (b.cross !== "arch") roofTop({ ...b, roof: C("#c4b49a") }, b.top, false); continue; }
    if (b.y < heightFn(b.x, b.z)) {
      const G = GAMA[dst], st = b.h > 150 && R() < 0.45 ? pick(["glass", "deco", "ribbon"]) : pick(G.sty), t = C(pick(G.col)); t.offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.05);
      cur = { x: b.x, z: b.z, style: st, tint: t, roof: C(pick(ROOFS)), trim: C("#fffaf0").lerp(t, 0.25), tile: C(pick(TILES)) };
    }
    b.trim = cur.trim; b.roof = cur.roof;
    if (b.spire) { push(b, "TILE", cur.tile, cur.tile, { dst }); add("cyl", b.x, b.top - 2, b.z, 1.2, 16, 1.2, C("#e8b84a")); continue; }
    if (b.y < heightFn(b.x, b.z)) {
      push({ ...b, h: SHOP_H + 2, w: b.w + 0.8, d: b.d + 0.8, top: b.y + SHOP_H + 2 }, "SHOP", C("#ffffff"), cur.trim, { dst });
      if (!b.oct) { awnings(b.x, b.y + 2, b.z, b.w, b.d); box(b.x, b.y + SHOP_H + 1.8, b.z, b.w + 3, 1.5, b.d + 3, cur.trim); }
    }
    push(b, cur.style, cur.tint, cur.roof, { dst });
    if (!b.oct) {   // impostas: cada siete plantas, una repisa que sobresale
      for (let y = b.y + CELL * 7; y < b.top - 18; y += CELL * 7) box(b.x, y - 1, b.z, b.w + 2.2, 1.5, b.d + 2.2, cur.trim);
      box(b.x, b.top - 2.6, b.z, b.w + 2.6, 2.1, b.d + 2.6, cur.trim);
      if ((cur.style === "balcony" || cur.style === "med") && b.h < 150) for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const L = ax ? b.d : b.w, n = Math.max(1, Math.round(L / CELL)); for (let i = 1; i < n; i += 3) for (let j = 2; j < b.h / CELL - 1; j += 2) { const o = (i + 0.5) * L / n - L / 2, y = b.y + j * CELL, px = ax ? b.x + sg * (b.w / 2 + 1.3) : b.x + o, pz = ax ? b.z + o : b.z + sg * (b.d / 2 + 1.3); box(px, y + 0.5, pz, ax ? 2.8 : 7.6, 3.2, ax ? 7.6 : 2.8, j & 2 ? cur.trim : cur.roof); } }
    }
    const next = parts[bi + 1], covered = next && next.x === b.x && next.z === b.z && next.y >= b.top - 0.5 && !next.mast;
    if (!covered) roofTop(b, b.top, true); else if (!b.oct) roofTop(b, b.top, false);
    if (next && next.mast && next.x === b.x) box(b.x, b.top, b.z, 7, 5, 7, cur.trim);
  }
  // Las cajas, por sectores de 1,3 km: la gráfica se ahorra los que quedan fuera de la vista y pinta antes los de cerca
  const SECB = 1300, sectors = new Map();
  for (const b of items) if (!b.oct && !b.spire) { const k = Math.floor(b.x / SECB) + "," + Math.floor(b.z / SECB); (sectors.get(k) || sectors.set(k, []).get(k)).push(b); }
  const meshes = [...[...sectors.values()].map(L => [keep(bGeo.clone()), L]), [oGeo, items.filter(b => b.oct)], [sGeo, items.filter(b => b.spire)]].map(([g, L]) => {
    const n = Math.max(1, L.length), im = new THREE.InstancedMesh(g, bMat, n), f = new Float32Array(n * 4), o = new Float32Array(n * 4), rf = new Float32Array(n * 3); im.count = L.length; im.name = "sg-arena-city";
    L.forEach((b, i) => {
      im.setMatrixAt(i, m4.compose(p.set(b.x, b.y, b.z), q0, s.set(b.w, b.h, b.d))); im.setColorAt(i, b.tint);
      const c = v => Math.max(1, Math.round(v / CELL)), oc = b.oct ? 8 * c(b.w * 0.414) : 0; f.set([oc || c(b.w), oc || c(b.d), b.style === "SHOP" ? 1 : b.spire ? 4 : c(b.h), STYLE[b.style]], i * 4);
      o.set([R(), b.dst || 0, b.cr || 0, b.y], i * 4); b.roofC.toArray(rf, i * 3);
    });
    g.setAttribute("aFac", new THREE.InstancedBufferAttribute(f, 4)); g.setAttribute("aInf", new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute("aRoof", new THREE.InstancedBufferAttribute(rf, 3));
    im.castShadow = !!shadows; im.receiveShadow = true; im.computeBoundingSphere(); root.add(im); return im;
  });

  // ── Carteles: rótulos verticales en los cañones y vallas en las fachadas altas que miran a la torre ──
  const posters = [], pGeo = keep(new THREE.PlaneGeometry(1, 1)), onMat = [];
  const signMat = (kind, tl) => { const map = keep(signTexture(THREE, kind, tl)), m = keep(toon(THREE, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.15, side: THREE.DoubleSide })); onMat.push(m); return m; };
  function put(L, mat) {
    if (!L.length) return; const im = new THREE.InstancedMesh(pGeo, mat, L.length), d = L.map(b => districtOf(b.x, b.z));
    L.forEach((b, i) => { im.setMatrixAt(i, m4.compose(p.set(b.x, b.y, b.z), qY.setFromAxisAngle(UP, b.rot), s.set(b.w, b.h, 1))); im.setColorAt(i, C("#ffffff")); });
    im.computeBoundingSphere(); root.add(im); posters.push({ im, d });
  }
  const byKind = Array.from({ length: WIDE_N }, () => []), spots = tall.filter(() => R() < Math.min(0.6, 110 / tall.length));
  spots.forEach((t, i) => {
    const ax = Math.abs(t.x) > Math.abs(t.z), sx = ax ? -Math.sign(t.x) : 0, sz = ax ? 0 : -Math.sign(t.z), face = ax ? t.w / 2 : t.d / 2, w = (ax ? t.d : t.w) * 0.72, h = Math.min(w * 0.5, 34);
    const b = { x: t.x + sx * (face + 1.4), z: t.z + sz * (face + 1.4), y: t.base + (t.topY - t.base) * (0.5 + 0.25 * R()), rot: Math.atan2(sx, sz), w, h }; byKind[i % WIDE_N].push(b);
    far.push([b.x - sx * 0.8, b.y - h / 2 - 1, b.z - sz * 0.8, ax ? 1.2 : w + 2, h + 2, ax ? w + 2 : 1.2, C("#3a3448")]);
  });
  byKind.forEach((L, k) => put(L, signMat(k, false)));
  for (const b of signs) { const nx = Math.sin(b.rot), nz = Math.cos(b.rot); b.x += nx * 1.3; b.z += nz * 1.3; far.push([b.x - nx * 0.8, b.y - b.h / 2 - 0.8, b.z - nz * 0.8, Math.abs(nx) > 0.5 ? 1.2 : b.w + 1.6, b.h + 1.6, Math.abs(nx) > 0.5 ? b.w + 1.6 : 1.2, C("#3a3448")]); }
  for (let k = 0; k < TALL_N; k++) put(signs.filter((_, i) => i % TALL_N === k), signMat(k, true));

  // ── Calles: árboles, farolas, coches aparcados y terrazas por las aceras de las avenidas ──
  const aveOk = (x, z, m = 0) => { const r = Math.hypot(x, z); return r > PLAZA_R + 30 && r < CITY_R - 60 && river(x, z) > RIV_W + 12 + m && Math.abs(r - RAIL_R) > 26; };
  const nA = Math.floor(CITY_R / AVENUE), CARC = ["#f2c84a", "#4a90c8", "#f4f0e6", "#5aa88a", "#f09a4a", "#8a7ac0", "#3f4a66", "#c8d4dc"].map(C);
  for (let k = -nA; k <= nA; k++) for (const ax of [0, 1]) for (let v = -CITY_R + 40; v < CITY_R; v += 20) {
    const md = Math.abs(v - Math.round(v / AVENUE) * AVENUE), st = Math.abs(v - Math.round(v / BLOCK) * BLOCK), u = k * AVENUE, i = Math.round((v + CITY_R) / 20), P = (o, w = v) => (ax ? [w, u + o] : [u + o, w]);
    if (md < 92) continue;
    const [cx, cz] = P(0); if (!aveOk(cx, cz)) continue;
    if (st > 24) { const [a, b] = P(0); if (i % 2) tree(a, 0, b, 1.35 + 0.4 * R()); else add("bush", a, 0, b, 1.5, 1.1, 1.5, pick(LEAF), R() * 6); }
    if (st > 24) for (const sd of [-1, 1]) {
      const [a, b] = P(sd * 64);
      if (i % 2) tree(a, 0, b, 1.25 + 0.4 * R()); else add("lamp", a, 0, b, 1, 1, 1, C("#ffffff"), ax ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2));
      if (R() < 0.6) { const [c, d] = P(sd * 54.5, v + 5); add("car", c, 0, d, 1.5, 1.5, 1.5, pick(CARC), ax ? Math.PI / 2 : 0); }
      if (R() < 0.2) { const [c, d] = P(sd * 70, v + 6); cyl(c, 0, d, 0.2, 4.6, C("#ffffff")); cone(c, 3.8, d, 3.4, 1.8, pick(["#f2b63a", "#4aa0c8", "#f09a6a", "#5aa88a"].map(C))); cyl(c, 0, d, 1.4, 1.5, C("#fff6e4")); }
    }
  }
  // Calles pequeñas: coches aparcados y algún árbol
  for (let i = -26; i < 26; i++) for (let j = -26; j < 26; j++) {
    const x = (i + 0.5) * BLOCK, z = (j + 0.5) * BLOCK; if (Math.hypot(x, z) > CITY_R - 100 || Math.hypot(x, z) < PLAZA_R + 100) continue;
    if (((i % 4) + 4) % 4 !== 0) for (let q = -3; q <= 3; q++) { const a = i * BLOCK + (q & 1 ? 12 : -12), b = z + q * 20; if (R() < 0.55 && aveOk(a, b)) add("car", a, 0, b, 1.5, 1.5, 1.5, pick(CARC), 0); if (R() < 0.3 && aveOk(a, b)) tree(i * BLOCK + (q & 1 ? 21 : -21), 0, b + 9, 0.9); }
    if (((j % 4) + 4) % 4 !== 0) for (let q = -3; q <= 3; q++) { const b = j * BLOCK + (q & 1 ? 12 : -12), a = x + q * 20; if (R() < 0.55 && aveOk(a, b)) add("car", a, 0, b, 1.5, 1.5, 1.5, pick(CARC), Math.PI / 2); }
  }
  // Parques: árboles, templete, bancos, parterres y un puesto
  for (const k of parks) {
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = 34 + 40 * Math.sqrt(R()); tree(k.x + Math.cos(a) * d, 0, k.z + Math.sin(a) * d, 1.2 + 0.9 * R()); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; box(k.x + Math.cos(a) * 29, 0, k.z + Math.sin(a) * 29, 1.6, 1.6, 5, C("#b07a4a"), -a); add("bush", k.x + Math.cos(a + 0.39) * 20, 0.6, k.z + Math.sin(a + 0.39) * 20, 1, 0.8, 1, C(["#f2c84a", "#e889a8", "#f4f0e6", "#a88ad8"][i % 4]), a); }
    if (R() < 0.5) { cyl(k.x, 0, k.z, 8, 1.6, C("#f0e4d0")); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cyl(k.x + Math.cos(a) * 6.6, 1.6, k.z + Math.sin(a) * 6.6, 0.4, 6.4, C("#fffaf0")); } cone(k.x, 8, k.z, 9, 5, C("#4f8f86")); }
    else { cyl(k.x, 0, k.z, 9, 1.8, C("#e4d8c4")); cyl(k.x, 1.7, k.z, 7.8, 0.3, C("#58bcd4")); cyl(k.x, 0, k.z, 2, 5, C("#e4d8c4")); cyl(k.x, 5, k.z, 3.6, 0.9, C("#e4d8c4")); cone(k.x, 5.8, k.z, 1.4, 5, C("#d4f0f8")); }   // templete o fuente
  }
  for (let q = 0; q < 56; q++) { const a = (q + 0.5) / 56 * 6.2832; if (Math.abs(Math.sin(2 * a)) < 0.45) continue; tree(Math.cos(a) * 318, 0, Math.sin(a) * 318, 1.8 + 0.5 * R()); if (q % 2) tree(Math.cos(a) * 268, 0, Math.sin(a) * 268, 1.3 + 0.4 * R()); }
  // Orillas del río: árboles y farolas
  const rivAt = (u, off) => { const v = riv.o + RIV_A * Math.sin(u * RIV_F + riv.p), dv = RIV_A * RIV_F * Math.cos(u * RIV_F + riv.p), l = Math.hypot(1, dv), a = u - dv / l * off, b = v + off / l; return [a * riv.c - b * riv.s, a * riv.s + b * riv.c, Math.atan2(riv.s + dv * riv.c, riv.c - dv * riv.s)]; };
  const offAve = (x, z, m) => [x, z].every(c => Math.abs(c - Math.round(c / AVENUE) * AVENUE) > AVE_HALF + m);
  for (let u = -5400; u < 5400; u += 26) for (const sd of [-1, 1]) { const [x, z] = rivAt(u, sd * (RIV_W + 13)); if (offAve(x, z, 8) && Math.abs(Math.hypot(x, z) - RAIL_R) > 20) (Math.round(u / 26) % 3 ? tree(x, heightFn(x, z), z, 1.1 + 0.5 * R()) : add("lamp", x, heightFn(x, z), z, 1, 1, 1, C("#ffffff"), R() * 6)); }
  // Puentes: barandillas, tirantes y pasarelas de los cañones
  for (const b of parts) if (b.pylon) { const dx = b.ax ? 1 : 0, sg = b.end; for (let i = 1; i <= 4; i++) { const L = i * 16, h = 42, len = Math.hypot(L, h); far.push([b.x + (dx ? sg * L / 2 : 0), 22 - len / 2 + 1, b.z + (dx ? 0 : sg * L / 2), 0.9, len, 0.9, C("#fff6e4"), 0, dx ? sg * Math.atan2(L, h) : 0, dx ? 0 : -sg * Math.atan2(L, h)]); } }
  for (const b of A.bridges) for (const sd of [-1, 1]) { const o = sd * (AVE_HALF + 1), L = b.b - b.a, m = (b.a + b.b) / 2; far.push([b.ax ? m : b.k + o, -0.5, b.ax ? b.k + o : m, b.ax ? L : 2, 5, b.ax ? 2 : L, C("#f0e0c8")]); }
  // Grúas en lo alto de unos cuantos edificios (por debajo del tope de altura)
  const cr = tall.filter(t => t.y === undefined && t.topY < A.maxH - 80 && t.topY > 120).slice(0, 60); for (let i = 0; i < 9 && cr.length; i++) { const t = cr.splice(R() * cr.length | 0, 1)[0], yel = C("#f2b83a"), a = R() * 3, x = t.x + t.w * 0.3, z = t.z + t.d * 0.3, y = t.topY; far.push([x, y, z, 3, 46, 3, yel], [x + Math.cos(a) * 14, y + 42, z - Math.sin(a) * 14, 56, 2.6, 2.6, yel, a], [x - Math.cos(a) * 12, y + 37, z + Math.sin(a) * 12, 7, 5, 5, C("#6c7484"), a], [x, y + 46, z, 2, 9, 2, yel], [x + Math.cos(a) * 30, y + 18, z - Math.sin(a) * 30, 0.5, 24, 0.5, C("#3a3f52")], [x + Math.cos(a) * 30, y + 13, z - Math.sin(a) * 30, 6, 5, 6, C("#b9a99c")]); }
  // Afueras: casas con tejado, bosquecillos y graneros
  for (let i = 0; i < 2300; i++) {
    const an = R() * 6.2832, r = CITY_R + 80 + R() ** 1.4 * 2400, x = Math.cos(an) * r, z = Math.sin(an) * r; if (river(x, z) < RIV_W + 40) continue; const y = heightFn(x, z), h = 9 + 7 * R(), w = 16 + 10 * R(), ry = R() * 3;
    if (i % 4 === 0) { const c = C(pick(GAMA[2].col)); far.push([x, y - 3, z, w, h + 3, w * 0.7, c, ry]); (near.cone4 ||= []).push([x, y + h, z, w * 1.12, 7, w * 0.82, ry, C(pick(["#d08a4a", "#c0784a", "#7a6a9c"]))]); }
    else for (let j = 0; j < 4; j++) { const a = x + (R() - 0.5) * 110, b = z + (R() - 0.5) * 110; tree(a, heightFn(a, b) - 0.5, b, 1.8 + 1.4 * R()); }
  }

  // ── Las formas del detalle: caras planas, con el color por vértice donde hace falta ──
  const merge = L => {   // [geometría, color o null (el de cada copia)]
    const P = [], N = [], Cc = [], c = new THREE.Color();
    for (const [g0, col] of L) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position, n = g.attributes.normal; c.set(col || "#ffffff"); for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); Cc.push(c.r, c.g, c.b, col ? 0 : 1); } g0.dispose(); if (g !== g0) g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(Cc, 4)); return keep(g);
  };
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), ico = (r, d, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, d); g.computeVertexNormals(); const a = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).normalize(); n.setXYZ(i, p.x, p.y, p.z); } return g.translate(x, y, z); };
  const carG = [[bx(3.3, 1.5, 7.4, 0, 0.7, 0), null], [bx(2.9, 1.35, 3.8, 0, 2.2, 0.3), "#3d5878"], [bx(3, 0.3, 3.4, 0, 3.5, 0.3), null], [bx(3.5, 1.3, 1.4, 0, 0, -2.3), "#2a2836"], [bx(3.5, 1.3, 1.4, 0, 0, 2.3), "#2a2836"]];
  const cyl8 = () => new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1).translate(0, 0.5, 0);
  const shapes = {
    box: [[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), null]], bit: [[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), null]], cyl: [[cyl8(), null]], cone: [[new THREE.ConeGeometry(0.5, 1, 10, 1).translate(0, 0.5, 0), null]], cone4: [[new THREE.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), null]],
    tree: [[new THREE.CylinderGeometry(0.45, 0.7, 5, 5, 1, true).translate(0, 2.5, 0), "#7a5038"], [ico(4.2, 1, 0, 8.6, 0), null], [ico(2.9, 0, 2.6, 7, 1.2), null], [ico(2.6, 0, -2.4, 7.3, -1.2), null]],
    treeLo: [[new THREE.CylinderGeometry(0.5, 0.7, 5, 3, 1, true).translate(0, 2.5, 0), "#7a5038"], [ico(5, 0, 0.3, 8.3, 0), null]],
    bush: [[ico(2, 1, 0, 1, 0), null], [ico(1.5, 0, 1.8, 0.8, 0.4), null]],
    lamp: [[new THREE.CylinderGeometry(0.22, 0.34, 10, 6).translate(0, 5, 0), "#46506a"], [bx(0.35, 0.35, 4.4, 0, 9.8, -2), "#46506a"], [bx(1, 0.5, 2, 0, 9.4, -3.8), null]],
    car: carG,
  };
  const fade = r => `\n{ float dc = distance(cameraPosition, instanceMatrix[3].xyz); transformed *= 1.0 - smoothstep(${F1(r * 0.8)}, ${F1(r * 0.98)}, dc); }`;
  const propMat = (r, key, extra = "") => keep(toon(THREE, { color: 0xffffff }, { key: "prop" + key + r, patch: sh => {
    sh.uniforms.uNightK = U.uNightK; sh.vertexShader = "attribute vec4 aCol;\n" + sh.vertexShader.replace("#include <color_vertex>", "vColor = aCol.rgb * mix(vec3(1.0), instanceColor.rgb, aCol.a);").replace("#include <begin_vertex>", "#include <begin_vertex>" + (r ? fade(r) : ""));
    if (extra) sh.fragmentShader = "uniform float uNightK;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", extra);
  } }));
  const FAR_T = { box: 1, tree: 1, cone4: 1 };   // lo que se ve también de lejos; lo demás es menudo
  const nMat = propMat(NEAR_R, "n"), bitMat = propMat(BIT_R, "b"), lMat = propMat(BIT_R, "l", "if (vColor.r > 0.9) totalEmissiveRadiance += vec3(1.0, 0.8, 0.45) * uNightK;"), fMat = propMat(0, "f");
  const secs = new Map(), geos = Object.fromEntries(Object.entries(shapes).map(([k, L]) => [k, merge(L)])), nDet = {};
  for (const [k, L] of Object.entries(near)) {
    nDet[k] = L.length; const by = new Map(); for (const o of L) { const c = Math.floor(o[0] / SEC) + "," + Math.floor(o[2] / SEC); (by.get(c) || by.set(c, []).get(c)).push(o); }
    for (const [c, Q] of by) {
      let e = secs.get(c); if (!e) { const [i, j] = c.split(",").map(Number), g = new THREE.Group(); g.matrixAutoUpdate = false; secs.set(c, e = { g, x: (i + 0.5) * SEC, z: (j + 0.5) * SEC, bits: [], tree: null }); }
      const im = new THREE.InstancedMesh(geos[k], k === "lamp" ? lMat : FAR_T[k] ? nMat : bitMat, Q.length); im.name = "sg-near-" + k;
      Q.forEach((o, i) => { im.setMatrixAt(i, m4.compose(p.set(o[0], o[1], o[2]), qY.setFromAxisAngle(UP, o[6]), s.set(o[3], o[4], o[5]))); im.setColorAt(i, o[7]); });
      im.receiveShadow = k === "box" || k === "tree"; im.computeBoundingSphere(); im.matrixAutoUpdate = false; e.g.add(im); inst.push(im);
      if (k === "tree") e.tree = im; else if (!FAR_T[k]) e.bits.push(im);
    }
  }
  const DIAG = SEC * 0.7072;
  /** Qué sectores se dibujan: los que estén cerca de alguna cámara (en pantalla partida hay varias) */
  function refill(cams) {
    for (const e of secs.values()) {
      let d = 1e9; for (const c of cams) d = Math.min(d, Math.hypot(e.x - c.position.x, e.z - c.position.z)); d -= DIAG;
      if (d >= NEAR_R) { if (e.g.parent) root.remove(e.g); continue; }
      if (!e.g.parent) root.add(e.g);   // los de lejos, ni en la escena: son miles de objetos que recorrer en cada fotograma
      for (const b of e.bits) b.visible = d < BIT_R;
      if (e.tree) { const n = d < 220; e.tree.geometry = n ? geos.tree : geos.treeLo; e.tree.castShadow = !!shadows && n; }
    }
  }
  { // lo que se ve siempre
    const im = new THREE.InstancedMesh(merge(shapes.box.map(() => [new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), null])), fMat, far.length);
    far.forEach((o, i) => { const rot = o[7] || o[8] || o[9]; if (o[8] || o[9]) { qY.setFromEuler(e3.set(o[9] || 0, 0, o[8] || 0)); p.set(0, -0.5 * o[4], 0).applyQuaternion(qY); p.x += o[0]; p.y += o[1] + o[4] / 2; p.z += o[2]; } else { qY.setFromAxisAngle(UP, rot || 0); p.set(o[0], o[1], o[2]); } im.setMatrixAt(i, m4.compose(p, qY, s.set(o[3], o[4], o[5]))); im.setColorAt(i, o[6]); });
    im.frustumCulled = false; im.receiveShadow = true; root.add(im); inst.push(im);
  }

  // ── Luces de las antenas (ámbar, todas a la vez) ──
  const masts = tall.filter(t => t.y), lights = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(2.2, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0xffc24a, fog: true })), Math.max(1, masts.length)); lights.count = masts.length;
  masts.forEach((t, i) => lights.setMatrixAt(i, m4.makeTranslation(t.x, t.y + 1.5, t.z))); lights.computeBoundingSphere(); root.add(lights); inst.push(lights);

  // ── Tráfico de las avenidas: lo mueve el sombreador ──
  {
    const n = 2000, g0 = merge(carG.map(([g, c]) => [g, c])), g = keep(new THREE.InstancedBufferGeometry()); for (const k of ["position", "normal", "aCol"]) g.setAttribute(k, g0.attributes[k]);
    const a = new Float32Array(n * 4), cl = new Float32Array(n * 3), L2 = CITY_R * 2;
    for (let i = 0; i < n; i++) { const ax = i & 1, k = ((R() * (2 * nA + 1)) | 0) - nA, lane = [15, 25, 36, 46][R() * 4 | 0] * (R() < 0.5 ? 1 : -1); a.set([ax, k * AVENUE + lane, R() * L2, (17 + 14 * R()) * (lane > 0 ? 1 : -1)], i * 4); pick(CARC).toArray(cl, i * 3); }
    g.setAttribute("aCar", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("aPaint", new THREE.InstancedBufferAttribute(cl, 3)); g.instanceCount = n;
    const mt = keep(toon(THREE, { color: 0xffffff, vertexColors: true }, { key: "cars", patch: sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = "attribute vec4 aCol; attribute vec4 aCar; attribute vec3 aPaint; uniform float uTime; varying vec3 vLp;\n" + sh.vertexShader.replace("attribute vec3 color;", "")
        .replace("#include <color_vertex>", "vColor = aCol.rgb * mix(vec3(1.0), aPaint, aCol.a);")
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal; if (aCar.w < 0.0) objectNormal.xz *= -1.0; if (aCar.x < 0.5) objectNormal = vec3(-objectNormal.z, objectNormal.y, objectNormal.x);")
        .replace("#include <begin_vertex>", `float cv = mod(aCar.z + uTime * aCar.w, ${F1(L2)}) - ${F1(CITY_R)}; vLp = position; vec3 lp = position * 1.55; if (aCar.w < 0.0) lp.xz *= -1.0;
          vec2 cw = aCar.x > 0.5 ? vec2(aCar.y, cv) : vec2(cv, aCar.y); if (aCar.x < 0.5) lp = vec3(-lp.z, lp.y, lp.x);
          float cd = distance(cameraPosition, vec3(cw.x, 0.0, cw.y)), cr = length(cw); lp *= step(${F1(PLAZA_R + 6)}, cr) * step(cr, ${F1(CITY_R - 40)}) * (1.0 - smoothstep(1900.0, 2300.0, cd));
          vec3 transformed = vec3(cw.x, 0.3, cw.y) + lp;`);
      sh.fragmentShader = "uniform float uNightK; varying vec3 vLp;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", "if (vLp.y < 1.9 && vLp.y > 0.8 && abs(vLp.x) > 0.7 && abs(vLp.z) > 3.69) totalEmissiveRadiance += (vLp.z > 0.0 ? vec3(1.0, 0.92, 0.7) : vec3(0.9, 0.35, 0.1)) * uNightK;");
    } }));
    const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.name = "sg-cars"; root.add(m);
  }

  // ── Tren elevado ──
  const rail = (pts, col) => { const m = new THREE.Mesh(keep(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(RAIL_R + a, RAIL_Y + b)), 180)), keep(toon(THREE, { color: col, side: THREE.DoubleSide }))); m.receiveShadow = true; root.add(m); };
  rail([[-RAIL_W, 0], [RAIL_W, 0], [RAIL_W, 3], [-RAIL_W, 3], [-RAIL_W, 0]], "#d8cbb8"); rail([[-RAIL_W - 0.5, 0.6], [-RAIL_W - 0.5, 4.6], [-RAIL_W + 0.4, 4.6], [-RAIL_W + 0.4, 3]], "#4a9a94"); rail([[RAIL_W + 0.5, 0.6], [RAIL_W + 0.5, 4.6], [RAIL_W - 0.4, 4.6], [RAIL_W - 0.4, 3]], "#4a9a94"); rail([[-3.9, 3.2], [-2.5, 3.2]], "#5a5668"); rail([[2.5, 3.2], [3.9, 3.2]], "#5a5668");
  const CARS = 6, TRAINS = 4, trainG = [[bx(4, 1.4, 17, 0, 0.4, 0), "#f2a83a"], [bx(3.9, 3.6, 17, 0, 1.8, 0), "#fff6e4"], [bx(3.4, 0.6, 16, 0, 5.4, 0), "#8a90a0"]]; for (let i = 0; i < 5; i++) trainG.push([bx(4.1, 1.7, 2.4, 0, 2.9, -6.4 + i * 3.2), "#3d5878"]);
  const train = new THREE.InstancedMesh(merge(trainG), fMat, CARS * TRAINS); for (let i = 0; i < CARS * TRAINS; i++) train.setColorAt(i, C("#ffffff")); train.frustumCulled = false; root.add(train); inst.push(train);
  // ── Barcas del río ──
  const boatG = [[bx(8, 2.4, 22, 0, 0, 0), null], [bx(7, 0.5, 20, 0, 2.4, 0), "#e0b884"], [bx(5, 3.4, 8, 0, 2.8, -2), "#fffaf0"], [bx(5.2, 1.3, 6.6, 0, 3.8, -2), "#3d5878"], [bx(5.8, 0.5, 9, 0, 6.2, -2), null], [bx(5, 2, 4, 0, 0.3, 12), null]];
  const NB = 26, boats = new THREE.InstancedMesh(merge(boatG), fMat, NB), bo = []; for (let i = 0; i < NB; i++) { bo.push({ u: -6000 + 12000 * (i + R()) / NB, off: (i & 1 ? 1 : -1) * (22 + 30 * R()), v: 7 + 6 * R(), k: 0.8 + 0.6 * R() }); boats.setColorAt(i, C(pick(["#4a90c8", "#fff6e4", "#5aa88a", "#f2b63a", "#f09a4a"]))); } boats.frustumCulled = false; root.add(boats); inst.push(boats);
  // ── Dirigibles con publicidad, lejos y por encima de la batalla ──
  const blimp = new THREE.Group(), bl = [], hullG = keep(new THREE.SphereGeometry(1, 28, 16).scale(17, 17, 52)), adG = keep(new THREE.PlaneGeometry(62, 22, 12, 1));
  { const a = adG.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getX(i), y = a.getY(i); a.setXYZ(i, z, y, 17 * Math.sqrt(Math.max(0, 1 - (z / 52) ** 2 - (y / 17) ** 2)) + 0.8); } }
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(), c = ["#f2c84a", "#fff6e4", "#8fd0d8"][i]; g.add(new THREE.Mesh(hullG, keep(toon(THREE, { color: c }))));
    const fin = keep(toon(THREE, { color: ["#4a7ac0", "#f09a4a", "#6a35b0"][i] })); for (const q of [0, 1, 2, 3]) { const f = new THREE.Mesh(bGeo, fin); f.scale.set(1.6, 22, 18); f.position.set(0, 0, 40); f.rotation.z = q * Math.PI / 2 + Math.PI / 4; g.add(f); }
    const gd = new THREE.Mesh(bGeo, keep(toon(THREE, { color: "#5a6072" }))); gd.scale.set(6, 6, 18); gd.position.set(0, -22, -4); g.add(gd);
    const am = signMat([0, 5, 2][i], false); for (const sd of [-1, 1]) { const pl = new THREE.Mesh(adG, am); pl.rotation.y = sd * Math.PI / 2; g.add(pl); }
    blimp.add(g); bl.push({ g, a: i * 2.1 + 0.6, r: 3300 + i * 700, y: 690 + i * 60 });
  }
  root.add(blimp);

  // ── Estadio y noria ──
  let wheel = null;
  for (const o of special.values()) {
    const g = new THREE.Group(); g.position.set(o.x, 0, o.z); root.add(g);
    const mk = (geo, col, y = 0, ex = {}) => { const m = new THREE.Mesh(keep(geo), keep(toon(THREE, { color: col, side: THREE.DoubleSide, ...ex }))); m.position.y = y; m.castShadow = !!shadows; m.receiveShadow = true; g.add(m); return m; };
    if (o.kind === "stadium") {
      mk(new THREE.CylinderGeometry(76, 64, 30, 36, 1, true), "#f0e4d0", 15); ["#4a90c8", "#fff6e4", "#f2b63a"].forEach((c, i) => mk(new THREE.CylinderGeometry(64 - i * 10, 54 - i * 10, 8, 36, 1, true), c, 23 - i * 8));
      mk(new THREE.CircleGeometry(36, 32).rotateX(-Math.PI / 2), "#6fae4a", 2.2); for (let i = 0; i < 4; i++) { const m = mk(new THREE.PlaneGeometry(6, 34).rotateX(-Math.PI / 2), "#85c058", 2.4); m.position.x = -21 + i * 14; } mk(new THREE.RingGeometry(7, 7.8, 28).rotateX(-Math.PI / 2), "#fffaf0", 2.6); const ln = mk(new THREE.PlaneGeometry(0.8, 50).rotateX(-Math.PI / 2), "#fffaf0", 2.6); void ln;
      mk(new THREE.RingGeometry(58, 78, 36).rotateX(-Math.PI / 2), "#fffaf0", 30); mk(new THREE.TorusGeometry(78, 1.4, 5, 48).rotateX(Math.PI / 2), "#4a90c8", 30);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; const t = mk(new THREE.BoxGeometry(2, 34, 2), "#6c7484", 32); t.position.x = Math.cos(a) * 80; t.position.z = Math.sin(a) * 80; const l = mk(new THREE.BoxGeometry(13, 7, 2), "#fff6c8", 50, { emissive: 0xffe9a0, emissiveIntensity: 0.5 }); l.position.x = Math.cos(a) * 80; l.position.z = Math.sin(a) * 80; l.rotation.y = -a + Math.PI / 2; }
    } else {
      const WR = 52, WY = 60, w = new THREE.Group(), white = keep(toon(THREE, { color: "#fffaf0" })), teal = keep(toon(THREE, { color: "#4a9a94" })); w.position.y = WY; g.rotation.y = -A.rivA; g.add(w);
      const ring = (r, tb, mat, z) => { const m = new THREE.Mesh(keep(new THREE.TorusGeometry(r, tb, 6, 48)), mat); m.position.z = z; w.add(m); };
      ring(WR, 1, white, -3); ring(WR, 1, white, 3); ring(WR * 0.55, 0.6, teal, 0);
      const sp = new THREE.InstancedMesh(bGeo, white, 32), cab = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(3.3, 10, 8)), keep(toon(THREE, { color: 0xffffff })), 16), col = ["#f2c84a", "#4a90c8", "#f09a4a", "#5aa88a", "#a88ad8", "#e889a8", "#fff6e4", "#8fd0d8"].map(C);
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; qY.setFromAxisAngle(V(0, 0, 1), a); for (const z of [0, 1]) sp.setMatrixAt(i * 2 + z, m4.compose(p.set(0, 0, z ? 3 : -3), qY, s.set(0.7, WR, 0.7))); cab.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * WR, Math.sin(a) * WR, 0)); cab.setColorAt(i, col[i % 8]); }
      w.add(sp, cab); inst.push(sp, cab); const hub = new THREE.Mesh(keep(new THREE.CylinderGeometry(5, 5, 12, 16).rotateX(Math.PI / 2)), teal); w.add(hub);
      for (const z of [-6, 6]) for (const d of [-1, 1]) { const L = Math.hypot(26, WY), m = mk(new THREE.BoxGeometry(2.8, L, 2.8), "#4a9a94", WY / 2); m.position.x = d * 13; m.position.z = z; m.rotation.z = d * Math.atan2(26, WY); }
      wheel = w;
    }
  }

  // ── Suelo ──
  const nT = 64, kind = new Uint8Array(nT * nT * 4), typeTex = keep(new THREE.DataTexture(kind, nT, nT)); typeTex.magFilter = typeTex.minFilter = THREE.NearestFilter;
  for (let i = 0; i < nT * nT; i++) kind[i * 4] = R() * 200; const setT = (x, z, v) => { kind[((Math.floor(z / BLOCK) + 32) * nT + Math.floor(x / BLOCK) + 32) * 4] = v; };
  for (const k of parks) setT(k.x, k.z, 255); for (const o of special.values()) setT(o.x, o.z, 230); typeTex.needsUpdate = true;
  const gMat = keep(toon(THREE, { vertexColors: true }, { key: "ground", patch: sh => {
    Object.assign(sh.uniforms, U, { uType: { value: typeTex }, uRiv: { value: new THREE.Vector4(riv.c, riv.s, riv.o, riv.p) } });
    sh.vertexShader = "varying vec3 vWP;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = `uniform sampler2D uType; uniform vec4 uRiv; uniform float uTime; uniform float uNightK; varying vec3 vWP; vec3 gEm;
      float h1(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float riverD(vec2 q, out float u) { u = dot(q, uRiv.xy); float v = dot(q, vec2(-uRiv.y, uRiv.x)), a = u * ${RIV_F} + uRiv.w, k = ${(RIV_A * RIV_F).toFixed(4)} * cos(a); return (v - uRiv.z - ${F1(RIV_A)} * sin(a)) / sqrt(1.0 + k * k); }
      float px; float bel(float d, float e) { return 1.0 - smoothstep(e - px, e + px, d); }                        // 1 si d < e, con el borde suave
      float lin(float d, float w) { return bel(d, w) * min(1.0, w / px + 0.25); }                                   // raya de medio ancho w: de lejos se apaga en vez de parpadear
      vec3 hx(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      {
        vec2 w = vWP.xz; float D = length(w); px = max(length(dFdx(w)), length(dFdy(w))) * 0.6 + 0.02; gEm = vec3(0.0);
        vec2 aB = abs(fract(w / ${F1(BLOCK)} + 0.5) - 0.5) * ${F1(BLOCK)}, aA = abs(fract(w / ${F1(AVENUE)} + 0.5) - 0.5) * ${F1(AVENUE)};
        vec3 paint = hx(250.0, 243.0, 222.0), asp = hx(112.0, 118.0, 138.0), side = hx(222.0, 209.0, 190.0), stone = hx(198.0, 184.0, 168.0), grass = hx(140.0, 184.0, 84.0), grass2 = hx(122.0, 168.0, 74.0);
        vec3 c = diffuseColor.rgb; float city = 1.0 - step(${F1(CITY_R)}, D);
        if (city < 0.5) {   // campos de labor, con sus setos y caminos
          float fl = 1.0 - smoothstep(60.0, 150.0, vWP.y);
          if (fl > 0.0) { vec2 q = mat2(0.94, -0.34, 0.34, 0.94) * w / vec2(330.0, 240.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q); float h = h1(id);
            vec3 fc = h < 0.3 ? grass : h < 0.48 ? hx(228.0, 200.0, 108.0) : h < 0.62 ? hx(178.0, 196.0, 92.0) : h < 0.74 ? hx(196.0, 158.0, 112.0) : h < 0.82 ? hx(176.0, 150.0, 206.0) : grass2;
            vec2 e = min(f, 1.0 - f) * vec2(330.0, 240.0); float row = h > 0.3 ? sin((h > 0.6 ? f.x * 330.0 : f.y * 240.0) * 0.55) : 0.0; fc *= 1.0 + 0.05 * row * (1.0 - smoothstep(1.5, 5.0, px)); fc = mix(fc, hx(96.0, 138.0, 66.0), bel(min(e.x, e.y), 4.0)); c = mix(c, fc, fl); }
        } else if (D < ${F1(PLAZA_R)}) {   // la explanada de la torre
          float an = atan(w.y, w.x), s8 = abs(fract(an / 0.7854 + 0.5) - 0.5) * 0.7854 * D;
          c = mix(side, stone, step(0.5, fract(D / 26.0)) * 0.5); float gr = bel(D, 338.0) * (1.0 - bel(D, 232.0)) * (1.0 - bel(s8, 16.0)); c = mix(c, mix(grass, grass2, step(0.5, fract(D / 18.0))), gr);
          c = mix(c, hx(226.0, 150.0, 88.0), lin(abs(D - 212.0), 5.0)); c = mix(c, hx(74.0, 154.0, 148.0), lin(abs(D - 350.0), 4.0)); c = mix(c, paint, lin(abs(D - 224.0), 1.4)); c = mix(c, stone * 0.85, lin(abs(fract(an / 0.19635 + 0.5) - 0.5) * 0.19635 * D, 0.7) * bel(D, 205.0));
        } else {
          vec2 cell = floor(w / ${F1(BLOCK)}), lo = fract(w / ${F1(BLOCK)}) * ${F1(BLOCK)}, in2 = min(lo, ${F1(BLOCK)} - lo); float ty = texture2D(uType, (cell + 32.5) / ${F1(nT)}).r * 255.0, h = h1(cell);
          float inn = min(in2.x, in2.y);   // la manzana: acera, patio, y según cuál, jardín, aparcamiento o pistas
          c = mix(side, stone, step(26.0, inn)); c = mix(c, stone * 0.82, lin(min(abs(fract(lo.x / 6.0) - 0.5), abs(fract(lo.y / 6.0) - 0.5)) * 6.0, 0.14) * (1.0 - smoothstep(0.4, 1.4, px)));
          if (ty > 250.0) { vec2 q = lo - 100.0; float r = length(q); c = mix(side, mix(grass, grass2, step(0.5, fract((q.x + q.y) / 22.0))), step(22.0, inn)); float path = max(bel(abs(r - 27.0), 4.5), max(bel(abs(q.x - q.y) * 0.707, 3.5), bel(abs(q.x + q.y) * 0.707, 3.5)) * step(27.0, r)) * step(22.0, inn); c = mix(c, hx(238.0, 214.0, 170.0), path); c = mix(c, hx(238.0, 214.0, 170.0), bel(r, 14.0)); }
          else if (ty > 220.0) c = mix(side, stone, step(0.5, fract((lo.x + lo.y) / 14.0)) * 0.4);
          else if (inn > 26.0) { if (ty < 70.0) c = mix(grass, grass2, step(0.5, fract(lo.x / 12.0)));
            else if (ty < 110.0) { c = asp * 1.12; float bay = lin(abs(fract(lo.x / 5.0) - 0.5) * 5.0, 0.25) * step(abs(fract(lo.y / 24.0) - 0.5), 0.3); c = mix(c, paint, bay); }
            else if (ty < 135.0) { vec2 q = abs(lo - 100.0); c = hx(74.0, 154.0, 148.0); c = mix(c, hx(230.0, 160.0, 96.0), bel(max(q.x - 24.0, q.y - 13.0), 0.0)); c = mix(c, paint, lin(abs(max(q.x - 24.0, q.y - 13.0)), 0.5) + lin(q.x, 0.4) * step(q.y, 13.0) + lin(abs(length(q) - 5.0), 0.4)); } }
          float sN = min(aB.x, aB.y), along = aB.x < aB.y ? w.y : w.x;   // calle pequeña
          float inX = aB.x < aB.y ? aB.y : aB.x;
          c = mix(c, hx(168.0, 160.0, 160.0), bel(sN, 17.4)); c = mix(c, asp, bel(sN, 16.6)); if (inX > 24.0) { c = mix(c, paint, lin(sN, 0.32) * step(0.5, fract(along / 12.0)) * step(31.0, inX)); c = mix(c, paint, lin(abs(inX - 26.0), 3.0) * step(0.5, fract(sN / 3.4)) * bel(sN, 15.5)); }
          float aN = min(aA.x, aA.y), aL = aA.x < aA.y ? w.y : w.x, aO = max(aA.x, aA.y), st = abs(fract(aL / ${F1(BLOCK)} + 0.5) - 0.5) * ${F1(BLOCK)};
          if (aN < 76.0) {   // avenida: mediana con árboles, cuatro carriles por lado, aparcamiento y acera ancha
            float cross2 = step(aO, 80.0) * step(aO, 62.0), nearX = step(aO, 80.0), mouth = 1.0 - step(17.0, st);
            vec3 sw = mix(side, stone, 0.35 * step(0.5, fract((aN - 58.0) / 6.0)));
            c = mix(sw, hx(168.0, 160.0, 160.0), bel(aN, 58.8)); c = mix(c, asp, max(bel(aN, 58.0), mouth)); if (cross2 > 0.5) c = asp;
            if (nearX < 0.5) {
              c = mix(c, asp * 0.93, step(50.5, aN) * bel(aN, 58.0));
              float ds = step(0.5, fract(aL / 16.0)); c = mix(c, paint, (lin(abs(aN - 20.0), 0.4) + lin(abs(aN - 30.5), 0.4) + lin(abs(aN - 41.0), 0.4)) * ds * (1.0 - mouth)); c = mix(c, paint, (lin(abs(aN - 50.5), 0.45) + lin(abs(aN - 10.0), 0.45)) * (1.0 - mouth));
              float med = bel(aN, 8.0) * (1.0 - bel(st, 20.0)); c = mix(c, side, med); c = mix(c, mix(grass, grass2, step(0.5, fract(aL / 14.0))), bel(aN, 6.8) * (1.0 - bel(st, 21.2)));
              c = mix(c, paint, lin(abs(aO - 86.0), 4.0) * step(0.5, fract(aN / 5.2)) * bel(aN, 56.0));   // paso de cebra
              c = mix(c, paint, lin(abs(aO - 93.5), 0.8) * bel(aN, 56.0) * (1.0 - bel(aN, 9.0)));
            }
            float lamp = 1.0 - smoothstep(0.0, 24.0, length(vec2(aN - 57.0, (abs(fract(aL / 40.0) - 0.5)) * 40.0))); gEm += c * vec3(1.0, 0.72, 0.36) * lamp * lamp * 0.75 * uNightK * step(62.0, aO);
          }
        }
        // el río: muelle, barandilla, espuma y agua a pinceladas
        float ru, rd = riverD(w, ru), rv = abs(rd), onB = step(min(aA.x, aA.y), ${F1(AVE_HALF)}) * city;
        if (onB < 0.5 && rv < ${F1(RIV_W + 22)}) {
          vec3 q = mix(hx(232.0, 212.0, 178.0), stone, step(0.5, fract(ru / 9.0)) * 0.3); c = mix(c, q, bel(rv, ${F1(RIV_W + 20)}) * city); c = mix(c, hx(146.0, 128.0, 122.0), bel(rv, ${F1(RIV_W + 3)}));
          float wv = sin(ru * 0.07 + uTime * 0.7) * 1.6; vec3 wt = mix(hx(62.0, 158.0, 194.0), hx(42.0, 128.0, 178.0), smoothstep(80.0, 20.0, rv + wv * 4.0)); wt = mix(wt, hx(120.0, 206.0, 222.0), bel(abs(rv - ${F1(RIV_W - 9)} - wv), 2.2)); wt = mix(wt, vec3(0.95), bel(abs(rv - ${F1(RIV_W - 2)} - wv * 0.6), 1.5));
          vec2 g = vec2(ru / 34.0 + uTime * 0.12, rd / 9.0); g.x += 0.5 * mod(floor(g.y), 2.0) + h1(vec2(floor(g.y), 3.0)); vec2 gi = floor(g), gf = fract(g) - 0.5; float on = step(0.62, h1(gi)); wt = mix(wt, hx(168.0, 226.0, 236.0), on * bel(abs(gf.y * 9.0 + cos(gf.x * 6.283) * 1.1), 0.55) * step(abs(gf.x), 0.36) * (1.0 - smoothstep(1.2, 3.5, px)));
          float wm = bel(rv, ${F1(RIV_W)}); c = mix(c, wt, wm); gEm += wm * wt * 0.12 * uNightK;
        }
        diffuseColor.rgb = c;
      }`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += gEm;");
  } }));
  A.ground.material = gMat;

  // ── Cada fotograma ──
  let t = 0; const blk = [1, 1, 1, 1, 1], _c = new THREE.Color();
  function update(dt, D, cams) {
    t += dt; U.uTime.value = t; U.uLitK.value = D.lit; U.uNightK.value = THREE.MathUtils.smoothstep(D.night, 0.3, 0.8);
    for (const m of onMat) m.emissiveIntensity = 0.12 + 0.62 * U.uNightK.value;
    lights.visible = D.night > 0.3 && (t % 1.6) < 0.7;
    for (let i = 0; i < CARS * TRAINS; i++) { const tr = (i / CARS) | 0, dir = tr & 1 ? -1 : 1, a = tr * Math.PI / 2 + dir * (t * 38 - (i % CARS) * 18) / RAIL_R, rr = RAIL_R + dir * 3.2; train.setMatrixAt(i, m4.compose(p.set(Math.cos(a) * rr, RAIL_Y + 3.2, Math.sin(a) * rr), qY.setFromAxisAngle(UP, -a), s.set(1, 1, 1))); }
    train.instanceMatrix.needsUpdate = true;
    bo.forEach((b, i) => { const dir = b.off > 0 ? 1 : -1, u = ((b.u + dir * t * b.v + 6000) % 12000 + 12000) % 12000 - 6000, [x, z, a] = rivAt(u, b.off); boats.setMatrixAt(i, m4.compose(p.set(x, heightFn(x, z) + 0.2 + 0.25 * Math.sin(t * 1.3 + i), z), qY.setFromAxisAngle(UP, Math.PI / 2 - a + (dir > 0 ? 0 : Math.PI)), s.setScalar(b.k))); }); boats.instanceMatrix.needsUpdate = true;
    for (const b of bl) { const a = b.a + t * 0.004; b.g.position.set(Math.cos(a) * b.r, b.y + 8 * Math.sin(t * 0.2 + b.a), Math.sin(a) * b.r); b.g.rotation.y = -a + Math.PI; }
    if (wheel) wheel.rotation.z = t * 0.06;
    refill(cams);
  }
  /** La luz de cada barrio (0–1): si la torre sufre, se quedan a oscuras */
  function power(on) {
    for (let i = 0; i < 5; i++) U.uOn.value[i] = on[i];
    if (on.every((v, i) => v === blk[i])) return; on.forEach((v, i) => { blk[i] = v; });
    for (const { im, d } of posters) { for (let i = 0; i < d.length; i++) im.setColorAt(i, _c.setScalar(on[d[i]] > 0.5 ? 1 : 0.25)); im.instanceColor.needsUpdate = true; }
  }
  return { update, power, count: { edificios: items.length, detalle: nDet, fijo: far.length }, dispose() { for (const im of [...meshes, ...inst, ...posters.map(o => o.im)]) im.dispose(); } };
}
