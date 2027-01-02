/* ═══════════════════════════════════════════════════════════════════════════
   🌳 Offlined Karts — la vegetación y el atrezo, uno a uno
   rc-props y rc-kit reparten sus ejemplares en zonas de 140-360 m, y una zona
   se dibujaba entera en cuanto asomaba una esquina, con todos sus árboles en
   detalle máximo. Aquí se juntan las zonas de cada pieza y, en cada vista,
   solo se mandan a la gráfica los ejemplares que se ven, cada uno con su
   detalle según lo lejos que esté. Se ve igual (o mejor: el cambio de modelo
   ya no es de golpe para una zona entera) con muchos menos triángulos.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";

const CELL = 60, SHADOW_NEAR = 40, STEP = 3, TURN = Math.cos(3 * Math.PI / 180);   // celdas para descartar por grupos · hasta dónde la sombra sale del modelo detallado
const _m = new THREE.Matrix4(), _pv = new THREE.Matrix4(), _s = new THREE.Sphere(), _v = new THREE.Vector3(), _F = new THREE.Frustum(), _SF = new THREE.Frustum(), _WF = new THREE.Frustum(), ID = new THREE.Matrix4();

/** 0: fuera, 1: a medias, 2: dentro del todo */
function side(F, x, y, z, r) { let all = 2; for (let i = 0; i < 6; i++) { const p = F.planes[i], d = p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant; if (d < -r) return 0; if (d < r) all = 1; } return all; }

/** sc: lo que devuelve buildScenery. Lo que se puede llevar uno a uno sale de sc.small y pasa a sc.flocks */
export function buildFlocks(sc) {
  const root = sc.group, cand = sc.small.filter(e => e.m.isInstancedMesh && e.m.frustumCulled && !e.keep && !Array.isArray(e.m.material) && !Object.values(e.m.geometry.attributes).some(a => a.isInstancedBufferAttribute));
  // lo que se mueve se queda como estaba: se hace correr el decorado unos instantes y se mira qué cambia
  const ver = e => e.m.instanceMatrix.version + "," + (e.m.instanceColor ? e.m.instanceColor.version : 0) + "," + e.m.count + "," + e.m.visible, v0 = cand.map(ver);
  for (const t of [0.4, 1.7, 5.3, 0]) sc.tick(t, 0, []);
  root.updateMatrixWorld(true);
  const G = new Map(), taken = new Set();
  cand.forEach((e, k) => {
    const o = e.m; if (ver(e) !== v0[k] || !o.parent || o.children.length || !o.matrixWorld.equals(ID)) return;
    const key = [o.parent.uuid, o.geometry.uuid, o.material.uuid, o.castShadow, o.receiveShadow, e.d, !!e.far, !!o.instanceColor].join("|");
    if (!G.has(key)) G.set(key, { e, parent: o.parent, L: [] }); G.get(key).L.push(o); taken.add(e);
  });
  const sets = [];
  for (const { e, parent, L } of G.values()) {
    const g = e.m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const items = [];
    for (const o of L) for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, _m); if (_m.getMaxScaleOnAxis() < 1e-4) continue;   // los quitados de la pista (escala cero)
      _s.copy(g.boundingSphere).applyMatrix4(_m); items.push({ o, i, x: _s.center.x, y: _s.center.y, z: _s.center.z, r: _s.radius * 1.05 + 0.2, k: Math.floor(_s.center.x / CELL) * 100003 + Math.floor(_s.center.z / CELL) });
    }
    items.sort((a, b) => a.k - b.k);
    const n = items.length, S = { g, mat: e.m.material, parent, n, mtx: new Float32Array(n * 16), col: e.m.instanceColor ? new Float32Array(n * 3) : null, sp: new Float32Array(n * 4), cells: [], d: e.d, far: !!e.far, lod: !!e.m.userData.lod, cast: e.m.castShadow, recv: e.m.receiveShadow, name: e.m.name, v: [], sh: null, split: 0 };
    items.forEach((it, j) => {
      it.o.getMatrixAt(it.i, _m); _m.toArray(S.mtx, j * 16); if (S.col) for (let c = 0; c < 3; c++) S.col[j * 3 + c] = it.o.instanceColor.array[it.i * 3 + c];
      S.sp[j * 4] = it.x; S.sp[j * 4 + 1] = it.y; S.sp[j * 4 + 2] = it.z; S.sp[j * 4 + 3] = it.r;
      let c = S.cells[S.cells.length - 1]; if (!c || c.k !== it.k) S.cells.push(c = { k: it.k, a: j, b: j, box: new THREE.Box3() }); c.b = j + 1;
      c.box.expandByPoint(_v.set(it.x - it.r, it.y - it.r, it.z - it.r)); c.box.expandByPoint(_v.set(it.x + it.r, it.y + it.r, it.z + it.r));
    });
    for (const c of S.cells) { c.box.getBoundingSphere(_s); c.x = _s.center.x; c.y = _s.center.y; c.z = _s.center.z; c.r = _s.radius; delete c.box; }
    for (const o of L) { o.parent.remove(o); o.dispose(); }
    if (n) sets.push(S);
  }
  // piezas con dos detalles que dan sombra los dos: cerca, la del modelo detallado; más allá, la del sencillo
  for (const S of sets) if (S.lod && !S.far && S.cast) { const F = sets.filter(q => q.far && q.cast && q.name === S.name.split(":")[0] + "Low"); if (F.length) { S.split = SHADOW_NEAR; for (const q of F) q.split = SHADOW_NEAR; } }
  sc.small = sc.small.filter(e => !taken.has(e));
  return (sc.flocks = new Flocks(sets));
}

class Flocks {
  constructor(sets) { this.sets = sets; this.k = 1; this.at = []; this.wide = new THREE.PerspectiveCamera(); this.up = 0; for (const S of sets) this.slot(S, 0); this.sunCam = new THREE.OrthographicCamera(); }
  /** La malla de una pieza en una vista (cada vista la suya: la lista cambia y la gráfica aún está usando la anterior) */
  make(S, shadow) {
    const im = new THREE.InstancedMesh(S.g, S.mat, 0); im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(S.n * 16), 16); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (S.col) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(S.n * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    im.castShadow = shadow; im.receiveShadow = S.recv; im.frustumCulled = shadow; im.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.1); im.userData.ix = new Int32Array(S.n); im.matrixAutoUpdate = false; im.name = S.name; im.count = 0; im.visible = !shadow && !S.v.length;
    S.parent.add(im); return im;
  }
  slot(S, v) { return S.v[v] || (S.v[v] = this.make(S, false)); }
  /** Pasa a la malla im los ejemplares que ve F y que están entre lo y hi metros de (cx, cz). Solo se manda a la gráfica si la lista cambia */
  fill(S, im, F, cx, cz, lo, hi) {
    const ix = im.userData.ix, sp = S.sp, lo2 = lo * lo, hi2 = hi * hi, n0 = im.count; let n = 0, ch = false;
    for (const c of S.cells) {
      const dc = Math.hypot(c.x - cx, c.z - cz); if (dc - c.r > hi || dc + c.r < lo) continue;
      const w = side(F, c.x, c.y, c.z, c.r + STEP); if (!w) continue;
      for (let j = c.a; j < c.b; j++) {
        const a = j * 4, x = sp[a], z = sp[a + 2], d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
        if (d2 >= hi2 || d2 < lo2 || (w === 1 && !side(F, x, sp[a + 1], z, sp[a + 3] + STEP))) continue;
        if (ix[n] !== j || n >= n0) { ix[n] = j; ch = true; } n++;
      }
    }
    im.count = n; if (!n || !ch) return n;
    const M = im.instanceMatrix, A = M.array, K = im.instanceColor, C = K && K.array, B = S.mtx;
    for (let t = 0; t < n; t++) { const s = ix[t] * 16, o = t * 16; for (let q = 0; q < 16; q++) A[o + q] = B[s + q]; if (C) { const u = ix[t] * 3, v = t * 3; C[v] = S.col[u]; C[v + 1] = S.col[u + 1]; C[v + 2] = S.col[u + 2]; } }
    M.clearUpdateRanges(); M.addUpdateRange(0, n * 16); M.needsUpdate = true; if (C) { K.clearUpdateRanges(); K.addUpdateRange(0, n * 3); K.needsUpdate = true; }
    this.up++; return n;
  }
  /** Antes de dibujar la vista v: cam, q (cuánto se acorta el detalle) y, si esta vista calcula sombras, su sol.
   *  Las listas llevan un margen (STEP metros y unos grados) y se rehacen solo cuando la cámara se sale de él */
  view(v, cam, q = 1, sun = null) {
    cam.updateMatrixWorld(); _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _F.setFromProjectionMatrix(_pv);
    const cp = cam.position, e = cam.matrixWorld.elements, L = this.at[v] || (this.at[v] = { k: "" }), key = q * this.k + "," + cam.aspect.toFixed(3) + "," + Math.ceil(cam.fov / 3);
    const far = L.k !== key || Math.hypot(cp.x - L.x, cp.y - L.y, cp.z - L.z) > STEP || e[8] * L.fx + e[9] * L.fy + e[10] * L.fz < TURN || e[4] * L.ux + e[5] * L.uy + e[6] * L.uz < TURN || cam.view;
    if (far) {
      Object.assign(L, { k: key, x: cp.x, y: cp.y, z: cp.z, fx: e[8], fy: e[9], fz: e[10], ux: e[4], uy: e[5], uz: e[6] });
      let F = _F; if (!cam.view) { const w = this.wide; w.fov = Math.ceil(cam.fov / 3) * 3 + 8; w.aspect = cam.aspect * 1.06; w.near = cam.near; w.far = cam.far; w.updateProjectionMatrix(); _pv.multiplyMatrices(w.projectionMatrix, cam.matrixWorldInverse); F = _WF.setFromProjectionMatrix(_pv); }
      for (const S of this.sets) { const D = S.d * q * this.k; this.fill(S, this.slot(S, v), F, cp.x, cp.z, S.far ? D : 0, S.far ? 1e9 : D); }
    }
    for (const S of this.sets) { for (let i = 0; i < S.v.length; i++) if (S.v[i]) S.v[i].visible = i === v && S.v[i].count > 0; if (S.sh) S.sh.visible = false; }
    if (!sun) return;
    const c = this.sunCam, sc = sun.shadow.camera, t = sun.target.position, Z = this.sunAt || (this.sunAt = { x: 1e9, y: 0, z: 0, k: 0 });
    c.left = sc.left; c.right = sc.right; c.top = sc.top; c.bottom = sc.bottom; c.near = sc.near; c.far = sc.far; c.updateProjectionMatrix();
    c.position.copy(sun.position); c.lookAt(t); c.updateMatrixWorld(); _pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); _SF.setFromProjectionMatrix(_pv);
    // las mallas de sombra no deben salir en la vista: su esfera se pone en un punto que ve el sol y no ve la cámara
    let spot = false; for (let k = 0; k < 9 && !spot; k++) { const a = k * Math.PI / 4, R = k === 8 ? 0 : 70; _s.center.set(t.x + Math.cos(a) * R, t.y, t.z + Math.sin(a) * R); if (k === 8) _s.center.lerp(sun.position, 0.9); _s.radius = 0.1; spot = _SF.intersectsSphere(_s) && !_F.intersectsSphere(_s); }
    if (!spot) _s.center.copy(t);   // (si no hay ninguno, saldrían dos veces en el mismo sitio: no se nota)
    const redo = Math.hypot(t.x - Z.x, t.y - Z.y, t.z - Z.z) > STEP || Z.k !== this.k; if (redo) Object.assign(Z, { x: t.x, y: t.y, z: t.z, k: this.k });
    for (const S of this.sets) {
      if (!S.cast) continue; if (!S.sh) S.sh = this.make(S, true);
      if (redo) { const e = S.split || S.d * this.k; this.fill(S, S.sh, _SF, t.x, t.z, S.far ? e : 0, S.far ? 1e9 : e); }
      S.sh.boundingSphere.center.copy(_s.center); S.sh.visible = S.sh.count > 0;
    }
  }
}
