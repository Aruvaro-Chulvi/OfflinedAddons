/* ═══════════════════════════════════════════════════════════════════════════
   ✨ Arcade Flow Sky Defender — estelas de luz de las naves: cintas que miran a la cámara, todas en un solo dibujo
   La cinta la ensancha el sombreador, así que con la pantalla partida vale la misma para todas las vistas.
   ═══════════════════════════════════════════════════════════════════════════ */
const N = 22, STEP = 0.035;   // puntos por estela y cada cuánto se deja uno (s)

export function createTrails(THREE, scene, max = 40) {
  const nv = max * N * 2, P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), S = new Float32Array(nv), C = new Float32Array(nv * 4), I = [];
  for (let m = 0; m < max; m++) for (let i = 0; i < N; i++) {
    const v = (m * N + i) * 2; S[v] = 1; S[v + 1] = -1;
    if (i < N - 1) I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const g = new THREE.BufferGeometry(), at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const aP = at("position", P, 3), aQ = at("aNext", Q, 3), aS = at("aSide", S, 1), aC = at("aCol", C, 4); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aNext; attribute float aSide; attribute vec4 aCol; varying vec4 vC; varying float vS;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vec3 d = aNext - position, c = cross(d, cameraPosition - position); float l = length(c);
  float far = distance(cameraPosition, position);
  vec3 p = position + (l > 1e-4 ? c / l : vec3(0.0)) * aSide * (1.0 + far * 0.0011);   // de lejos, algo más ancha: que se siga viendo
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vC = aCol; vC.a *= smoothstep(5.0, 16.0, far); vS = sign(aSide);
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: `varying vec4 vC; varying float vS;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  float k = 1.0 - abs(vS); k = k * k * 0.75 + smoothstep(0.0, 1.0, k) * 0.25;
  gl_FragColor = vec4(vC.rgb * (0.6 + 0.8 * k), vC.a * k);
}` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = "sg-trails"; scene.add(mesh);
  const live = new Map(), free = Array.from({ length: max }, (_, i) => max - 1 - i);   // clave → estela
  /** list: [{ key, x, y, z, w (medio ancho, m), c: [r, g, b], a }] de lo que deja estela en este fotograma */
  function update(dt, list) {
    for (const T of live.values()) T.seen = false;
    for (const o of list) {
      let T = live.get(o.key);
      if (!T) { if (!free.length) continue; T = { i: free.pop(), h: [], acc: 0, w: 1, c: o.c, a: 1 }; live.set(o.key, T); }
      T.seen = true; T.w = o.w; T.c = o.c; T.a = o.a ?? 1; T.acc += dt;
      const L = T.h[0]; if (L && Math.hypot(L[0] - o.x, L[1] - o.y, L[2] - o.z) > 160) T.h.length = 0;   // ha reaparecido en otro sitio
      if (!T.h.length || T.acc >= STEP) { T.acc = 0; T.h.unshift([o.x, o.y, o.z]); if (T.h.length > N) T.h.pop(); } else { T.h[0][0] = o.x; T.h[0][1] = o.y; T.h[0][2] = o.z; }
    }
    for (const [k, T] of live) {
      if (!T.seen && (T.acc += dt) >= STEP) { T.acc = 0; T.h.pop(); T.a *= 0.9; }
      const n = T.h.length, b = T.i * N * 2;
      for (let i = 0; i < N; i++) {
        const p = T.h[Math.min(i, n - 1)] || [0, -9000, 0], q = T.h[Math.min(i + 1, n - 1)] || p, f = n < 2 || i >= n - 1 ? 0 : 1 - i / (N - 1), v = b + i * 2;
        let nx = q[0], ny = q[1], nz = q[2]; if (i >= n - 1 && n > 1) { const r = T.h[n - 2]; nx = 2 * p[0] - r[0]; ny = 2 * p[1] - r[1]; nz = 2 * p[2] - r[2]; }
        for (let s = 0; s < 2; s++) { const j = v + s; P[j * 3] = p[0]; P[j * 3 + 1] = p[1]; P[j * 3 + 2] = p[2]; Q[j * 3] = nx; Q[j * 3 + 1] = ny; Q[j * 3 + 2] = nz; S[j] = (s ? -1 : 1) * T.w * (0.35 + 0.65 * f); C[j * 4] = T.c[0]; C[j * 4 + 1] = T.c[1]; C[j * 4 + 2] = T.c[2]; C[j * 4 + 3] = T.a * f * f; }
      }
      if (!n) { live.delete(k); free.push(T.i); }
    }
    aP.needsUpdate = aQ.needsUpdate = aS.needsUpdate = aC.needsUpdate = true;
  }
  function clear() { for (const T of live.values()) free.push(T.i); live.clear(); C.fill(0); aC.needsUpdate = true; }
  return { mesh, update, clear };
}
