/* ═══════════════════════════════════════════════════════════════════════════
   🧩 Offlined Karts — el decorado fijo, agrupado
   Muelles, carteles, bolardos, cajas… son cientos de mallas pequeñas, y cada
   ventana de la pantalla partida las volvería a pedir una a una. Al terminar el
   escenario se juntan por zonas las que comparten material (el color liso pasa
   a los vértices): se ve igual y se piden muchas menos.
   Lo que se mueve se queda suelto: se mira qué cambia al hacer correr el
   decorado unos instantes, y lo que solo se mueve al acercarse un kart (aves)
   se reconoce por sus alas (userData.flap).
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { toonRamp } from "./rc-toon.js";

const CELL = 150, BIG = 4000;   // zonas de 150 m; lo que ya es grande de por sí no gana nada
const triN = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function mergeScenery(sc) {
  const root = sc.group, list = [];
  root.updateMatrixWorld(true);
  const okMat = m => m && m.isMeshToonMaterial && !m.transparent && m.visible && !m.userData.sway && !m.userData.keep && !m.normalMap && !m.vertexColorsOff;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.name || o.children.length || !o.frustumCulled || o.renderOrder || !o.geometry.attributes.position || !o.geometry.attributes.normal) return;
    if (triN(o.geometry) > BIG || Object.keys(o.geometry.morphAttributes).length || o.geometry.drawRange.count !== Infinity) return;
    if (![].concat(o.material).every(okMat)) return;
    let top = o;
    for (let p = o; p && p !== root; p = p.parent) { if (!p.visible || (p.userData && p.userData.flap)) return; top = p; }
    list.push({ o, top: top !== o && (top.name === "more" || top.name === "live") ? top : root, m: o.matrixWorld.clone(), c: [].concat(o.material).map(m => m.color.getHex()) });
  });
  // ¿qué se mueve? unos instantes del decorado, sin karts (los relojes van con la hora de la carrera: luego empiezan en cero)
  const rev = list.map(e => e.o.geometry.attributes.position.version);
  for (const t of [0.4, 1.7, 5.3, 11.9, 0]) {
    sc.tick(t, 0, []); root.updateMatrixWorld(true);
    list.forEach((e, k) => { if (!e.o.matrixWorld.equals(e.m) || !e.o.visible || e.o.geometry.attributes.position.version !== rev[k] || [].concat(e.o.material).some((m, i) => m.color.getHex() !== e.c[i])) e.live = true; });
  }
  // trozos: cada malla (o cada cara con su material) a su zona y su material
  const B = new Map(), inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), v = new THREE.Vector3(), out = [];
  for (const e of list) {
    if (e.live) continue;
    const { o } = e, g = o.geometry, arr = Array.isArray(o.material), P = arr ? g.groups.map(q => [o.material[q.materialIndex], q.start, q.count]) : [[o.material, 0, g.index ? g.index.count : g.attributes.position.count]];
    if (!g.boundingSphere) g.computeBoundingSphere();
    v.copy(g.boundingSphere.center).applyMatrix4(e.m);
    const zone = Math.floor(v.x / CELL) + "," + Math.floor(v.z / CELL) + (e.top === root ? "" : e.top.name) + (o.castShadow ? "c" : "") + (o.receiveShadow ? "r" : "");
    e.parts = P.filter(p => p[0] && p[2]).map(([m, s, n]) => {
      const tex = m.map || m.emissiveMap, k = `${zone}|${m.side}|${m.alphaTest}|${m.fog}|${m.polygonOffset ? m.polygonOffsetFactor + "/" + m.polygonOffsetUnits : ""}|${m.emissive.getHex()}/${m.emissiveIntensity}|${tex ? (m.map ? m.map.uuid : "") + "/" + (m.emissiveMap ? m.emissiveMap.uuid : "") : ""}`;
      if (!B.has(k)) B.set(k, { m, top: e.top, o, parts: [] });
      const b = B.get(k); b.parts.push({ e, m, s, n }); return b;
    });
  }
  // solo merece la pena si se juntan de verdad: una malla cuyos trozos quedan todos solos se deja como está
  for (const e of list) if (e.parts) e.keep = !e.parts.length || e.parts.every(b => b.parts.length < 2) && !Array.isArray(e.o.material);
  const nm = new THREE.Matrix3(), rel = new THREE.Matrix4(), c = new THREE.Color();
  for (const b of B.values()) {
    const ps = b.parts.filter(p => !p.e.keep); if (!ps.length) continue;
    let N = 0; for (const p of ps) N += p.n;
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = b.m.map || b.m.emissiveMap ? new Float32Array(N * 2) : null;
    let k = 0;
    for (const { e, m, s, n } of ps) {
      const g = e.o.geometry, A = g.attributes, ix = g.index, cc = m.vertexColors && A.color;
      rel.multiplyMatrices(inv, e.m); nm.getNormalMatrix(rel);
      const flip = rel.determinant() < 0; c.copy(m.color);
      for (let i = 0; i < n; i++, k++) {
        const j = s + (flip ? i - i % 3 + (2 - i % 3) : i), q = ix ? ix.getX(j) : j;
        v.fromBufferAttribute(A.position, q).applyMatrix4(rel); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z;
        v.fromBufferAttribute(A.normal, q).applyMatrix3(nm).normalize(); nor[k * 3] = v.x; nor[k * 3 + 1] = v.y; nor[k * 3 + 2] = v.z;
        col[k * 3] = c.r * (cc ? cc.getX(q) : 1); col[k * 3 + 1] = c.g * (cc ? cc.getY(q) : 1); col[k * 3 + 2] = c.b * (cc ? cc.getZ(q) : 1);
        if (uv && A.uv) { uv[k * 2] = A.uv.getX(q); uv[k * 2 + 1] = A.uv.getY(q); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (uv) g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    const src = b.m, mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp(), map: src.map, side: src.side, alphaTest: src.alphaTest, fog: src.fog, emissive: src.emissive, emissiveMap: src.emissiveMap, emissiveIntensity: src.emissiveIntensity, polygonOffset: src.polygonOffset, polygonOffsetFactor: src.polygonOffsetFactor, polygonOffsetUnits: src.polygonOffsetUnits });
    mat.onBeforeCompile = src.onBeforeCompile; mat.customProgramCacheKey = src.customProgramCacheKey;   // el mismo brillo del borde
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = b.o.castShadow; mesh.receiveShadow = b.o.receiveShadow; mesh.matrixAutoUpdate = false;
    b.top.add(mesh); out.push(mesh);
  }
  const gone = list.filter(e => e.parts && !e.keep);
  for (const e of gone) e.o.parent.remove(e.o);
  return { from: gone.length, to: out.length, gone, live: list.filter(e => e.live).length };
}
