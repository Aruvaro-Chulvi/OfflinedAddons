/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — dibujo por lotes
   Un enemigo son de 15 a 55 piezas y la torre, unas 200: cada pieza, una llamada de dibujo, y con la pantalla
   partida en cuatro, por cuatro. Aquí las piezas fijas se funden por material y las repetidas (enemigos, ventanas,
   balizas) se dibujan de una vez con InstancedMesh. El aspecto es el mismo.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Funde varias mallas en una geometría, en el espacio cuya inversa se da. uv: con coordenadas de textura.
 *  paint: el color de cada material, por vértice */
export function mergeGeo(THREE, meshes, inv, { uv = false, paint = false } = {}) {
  let nv = 0, ni = 0;
  for (const m of meshes) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = uv ? new Float32Array(nv * 2) : null, C = paint ? new Float32Array(nv * 3) : null;
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), M = new THREE.Matrix4(), NM = new THREE.Matrix3();
  let b = 0, k = 0;
  for (const m of meshes) {
    let g = m.geometry; if (!g.attributes.normal) { g = g.clone(); g.computeVertexNormals(); }
    M.multiplyMatrices(inv, m.matrixWorld); NM.getNormalMatrix(M);
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, flip = M.determinant() < 0, mt = m.material;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (b + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize().toArray(N, (b + i) * 3);
      if (U && t) { U[(b + i) * 2] = t.getX(i); U[(b + i) * 2 + 1] = t.getY(i); }
      if (C) mt.color.toArray(C, (b + i) * 3);
    }
    const ix = g.index, cnt = ix ? ix.count : p.count, at = i => b + (ix ? ix.getX(i) : i);
    for (let i = 0; i < cnt; i += 3) { I[k++] = at(i); I[k++] = at(flip ? i + 2 : i + 1); I[k++] = at(flip ? i + 1 : i + 2); }
    b += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  if (U) g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  if (C) g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}

/** Halos que miran a la cámara (como los Sprite de three.js), todos en un dibujo. Cada uno: posición, tamaño fijo o
 *  que crece con la distancia (base + distancia · k), color y opacidad */
export function createGlows(THREE, map, max) {
  const g = new THREE.PlaneGeometry(1, 1), size = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2), op = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  g.setAttribute("aSize", size); g.setAttribute("aOp", op);
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = "attribute vec2 aSize; attribute float aOp; varying float vOp;\n" + sh.vertexShader.replace("#include <project_vertex>", `
      vec4 mvPosition = modelViewMatrix * vec4( instanceMatrix[3].xyz, 1.0 );
      mvPosition.xy += position.xy * ( aSize.x + length( mvPosition.xyz ) * aSize.y );
      gl_Position = projectionMatrix * mvPosition; vOp = aOp;`);
    sh.fragmentShader = "varying float vOp;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.a *= vOp;");
  };
  mat.customProgramCacheKey = () => "sgGlow";
  const mesh = new THREE.InstancedMesh(g, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color(1, 1, 1));   // que el material se compile ya con color por halo
  const E = mesh.instanceMatrix.array;
  return {
    mesh, max,
    set(i, x, y, z, base, k, color, opacity) {
      E[i * 16 + 12] = x; E[i * 16 + 13] = y; E[i * 16 + 14] = z; size.array[i * 2] = base; size.array[i * 2 + 1] = k; op.array[i] = opacity;
      color.toArray(mesh.instanceColor.array, i * 3);
    },
    flush(n) { mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = size.needsUpdate = op.needsUpdate = true; },
    dispose() { g.dispose(); mat.dispose(); mesh.dispose(); },
  };
}

/** Lotes de modelos repetidos. add(kind, modelo) reparte sus piezas; make(kind) da un «mango»: un grupo casi vacío que se
 *  mueve, se esconde y se quita de la escena como cualquier modelo, y cuyas piezas dibuja el lote.
 *  moving: nombres de los grupos que giran dentro del modelo (rotores). paint: el material de lo pintado. En cada copia, userData.tint
 *  (un color) lo multiplica: lo oscurece el daño y lo aclara un impacto */
export function createBatches(THREE, scene, { moving = [], paint, max = 128 } = {}) {
  const root = new THREE.Group(); root.name = "sg-lotes"; root.matrixAutoUpdate = false;
  const kinds = {}, live = new Set();
  let glows = null;
  const paintMat = src => paint({ vertexColors: true, side: src.side });   // material común de lo pintado sin textura: el color va por vértice
  function add(kind, model, { shadow = true } = {}) {
    model.updateMatrixWorld(true);
    const nodes = [{ name: "", o: model }], K = kinds[kind] = { nodes, parts: [], glow: [] };
    const groups = new Map(), inv0 = model.matrixWorld.clone().invert();
    const walk = (o, ni) => {
      if (!o.visible) return;
      if (moving.includes(o.name)) { nodes.push({ name: o.name, o, m: new THREE.Matrix4().multiplyMatrices(inv0, o.matrixWorld) }); ni = nodes.length - 1; }
      if (o.isSprite) { const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv0); K.glow.push({ p, s: o.scale.x, c: o.material.color, op: o.material.opacity }); glows ||= mkGlows(o.material.map); }
      else if (o.isMesh) {
        const mt = o.material, plain = mt.isMeshToonMaterial && !mt.map && !mt.alphaMap && !mt.transparent && mt.emissive.getHex() === 0;
        const key = ni + "|" + (plain ? "p|" + mt.side : [mt.type, mt.color.getHex(), mt.roughness, mt.metalness, mt.opacity, mt.side, mt.map && mt.map.uuid].join("|"));
        if (!groups.has(key)) groups.set(key, { ni, plain, list: [] });
        groups.get(key).list.push(o);
      }
      for (const c of o.children) walk(c, ni);
    };
    walk(model, 0);
    for (const g of groups.values()) {
      const src = g.list[0].material, mat = g.plain ? paintMat(src) : src;
      const geo = mergeGeo(THREE, g.list, nodes[g.ni].o.matrixWorld.clone().invert(), { uv: !!(src.map || src.alphaMap), paint: g.plain });
      const im = new THREE.InstancedMesh(geo, mat, max);
      if (g.plain) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = shadow && !src.transparent; im.count = 0; im.visible = false; im.renderOrder = g.list[0].renderOrder;
      root.add(im); K.parts.push({ im, ni: g.ni });
    }
  }
  function mkGlows(map) { const g = createGlows(THREE, map, max * 5); root.add(g.mesh); return g; }
  function make(kind) {
    const K = kinds[kind], h = new THREE.Group(); h.userData.sgKind = kind; h.userData.sgNodes = [h];
    for (const n of K.nodes.slice(1)) { const c = new THREE.Object3D(); c.name = n.name; n.m.decompose(c.position, c.quaternion, c.scale); h.add(c); h.userData.sgNodes.push(c); }
    h.addEventListener("added", () => live.add(h)); h.addEventListener("removed", () => live.delete(h));
    return h;
  }
  const WHITE = new THREE.Color(1, 1, 1), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const inScene = h => { for (let o = h; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
  /** Lo que haya en la escena, a los lotes (con las matrices del mundo ya al día) */
  function sync() {
    for (const k in kinds) kinds[k].n = 0;
    let ng = 0;
    for (const h of live) {
      const K = kinds[h.userData.sgKind]; if (K.n >= max || !inScene(h)) continue;
      const tn = h.userData.tint || WHITE;
      for (const p of K.parts) { h.userData.sgNodes[p.ni].matrixWorld.toArray(p.im.instanceMatrix.array, K.n * 16); if (p.im.instanceColor) tn.toArray(p.im.instanceColor.array, K.n * 3); }
      K.n++;
      if (glows && K.glow.length) { const sc = _s.setFromMatrixColumn(h.matrixWorld, 0).length(); for (const g of K.glow) { if (ng >= glows.max) break; _p.copy(g.p).applyMatrix4(h.matrixWorld); glows.set(ng++, _p.x, _p.y, _p.z, g.s * sc, 0, g.c, g.op); } }
    }
    for (const k in kinds) { const n = kinds[k].n; for (const { im } of kinds[k].parts) { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) { im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, n * 3); im.instanceColor.needsUpdate = true; } } } }
    if (glows) glows.flush(ng);
  }
  scene.add(root);
  // Justo antes de dibujar, con todo ya en su sitio (también en pausa, en la portada y en la repetición)
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) { if (prev) prev.apply(this, a); if (scene.matrixWorldAutoUpdate) sync(); };   // con la pantalla partida, solo en la primera vista (el motor lo apaga en las demás): reescribir los lotes cuatro veces por fotograma dejaba a la gráfica esperando
  return { root, add, make, has: k => !!kinds[k], kinds };
}
