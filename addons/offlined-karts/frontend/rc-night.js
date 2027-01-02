/* ═══════════════════════════════════════════════════════════════════════════
   🌙 Offlined Karts — la noche de carrera (la ciudad)
   · Letreros de neón en postes junto a la pista (CAFÉ, HOTEL, PIZZA…), con su halo.
   · Semáforos con el ámbar parpadeando.
   · Reflejos alargados de cada luz en el asfalto mojado.
   · Escaparates iluminados a ras de calle.
   Todo con luces «pintadas» (halos y manchas), nunca luces reales: no baja los fps.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
/** Junta geometrías (posición, normal y uv) en una sola */
function mergeGeometries(list) {
  const A = { position: [], normal: [], uv: [] };
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; for (const k in A) { const a = g.attributes[k]; if (a) A[k].push(...a.array); } }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(A.position, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(A.normal, 3));
  if (A.uv.length) out.setAttribute("uv", new THREE.Float32BufferAttribute(A.uv, 2)); out.computeBoundingSphere(); return out;
}

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
let _g = null;
function glowTex() {
  if (_g) return _g;
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _g = new THREE.CanvasTexture(c); return _g;
}

/** Halos que miran a la cámara, cada uno con su color; `blink` (0/1 por halo) parpadea */
function glows(group, list) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap(l => l.p), 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(list.flatMap(l => new THREE.Color(l.c).toArray()), 3));
  g.setAttribute("size", new THREE.Float32BufferAttribute(list.map(l => l.s), 1));
  g.setAttribute("blink", new THREE.Float32BufferAttribute(list.map(l => l.b || 0), 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { tG: { value: glowTex() }, uH: { value: 700 }, uT: { value: 0 } },
    vertexShader: `attribute float size; attribute vec3 color; attribute float blink; uniform float uH; uniform float uT; varying vec3 vC; varying float vB;
      void main(){ vC = color; vB = blink > 0.5 ? step(0.0, sin(uT * 3.6 + position.x)) : (blink < -0.5 ? 0.75 + 0.25 * sin(uT * 2.0 + position.z) : 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * projectionMatrix[1][1] * uH * 0.5 / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D tG; varying vec3 vC; varying float vB; void main(){ float a = texture2D(tG, gl_PointCoord).r; a *= a * vB; gl_FragColor = vec4(vC * a * 0.85 + vec3(1.0) * pow(a, 6.0) * 0.3, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.name = "nightGlow"; group.add(p);
  return m;
}

/** El letrero: la palabra en neón (dos colores), sobre fondo oscuro con un marco */
function neonTex(word, c1, c2) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 96; const g = c.getContext("2d");
  g.fillStyle = "#14121c"; g.fillRect(0, 0, 256, 96);
  g.strokeStyle = c2; g.lineWidth = 5; g.shadowColor = c2; g.shadowBlur = 12; g.strokeRect(8, 8, 240, 80);
  g.font = "bold 54px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.shadowColor = c1; g.shadowBlur = 18;
  g.fillText(word, 128, 50); g.shadowBlur = 6; g.fillStyle = c1; g.globalAlpha = 0.5; g.fillText(word, 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function cityNight({ group, T, heightAt, clear, extraHeads = [] }) {
  const glow = [], streaks = [];
  const WORDS = [["CAFÉ", "#ff7ab8", "#ffd27a"], ["HOTEL", "#7ad8ff", "#ff7ab8"], ["PIZZA", "#ffb04a", "#7aff9a"], ["BAR", "#b98aff", "#7ad8ff"], ["24H", "#7aff9a", "#ffffff"], ["CINE", "#ff5a5a", "#ffd27a"], ["SUSHI", "#7ad8ff", "#ff7ab8"], ["DISCO", "#ff7ab8", "#b98aff"]];
  // ── letreros de neón en postes, junto a la pista ──
  const pole = new THREE.CylinderGeometry(0.1, 0.12, 6, 6), mPole = new THREE.MeshLambertMaterial({ color: 0x2b2c34 }), board = new THREE.PlaneGeometry(3.4, 1.28);
  const mats = WORDS.map(([w, a, b]) => new THREE.MeshBasicMaterial({ map: neonTex(w, a, b), side: THREE.DoubleSide, toneMapped: false }));
  const signs = new THREE.Group(); signs.name = "neon";
  const polesG = [], boardsG = WORDS.map(() => []);   // todo junto: una malla para los postes y una por letrero (con 8 vistas, cada pieza suelta eran 8 dibujos más)
  let last = -1e9, k = 0;
  for (let i = 0; i < T.n; i++) {
    if (T.s[i] - last < 38 || T.br[i]) continue;
    const sg = hash(i, 3) > 0.5 ? 1 : -1, off = sg * (T.hw[i] + T.edge[i] + 2.2), x = T.x[i] - T.tz[i] * off, z = T.z[i] + T.tx[i] * off;
    if (!clear(x, z, 1.8)) continue;
    last = T.s[i]; const y = heightAt(x, z), w = WORDS[k % WORDS.length], m = mats[k % WORDS.length]; k++;
    polesG.push(pole.clone().translate(x, y + 3, z));
    const o = new THREE.Object3D(); o.position.set(x, y + 6.4, z); o.lookAt(T.x[i], y + 6.4, T.z[i]); o.updateMatrix(); boardsG[(k - 1) % WORDS.length].push(board.clone().applyMatrix4(o.matrix));
    glow.push({ p: [x, y + 6.4, z], c: w[1], s: 3.4, b: -1 });
    streaks.push([x - T.tz[i] * -sg * (Math.abs(off) - 2.5), T.y[i], z + T.tx[i] * -sg * (Math.abs(off) - 2.5), Math.atan2(T.tz[i], T.tx[i]) + Math.PI / 2, w[1], 1.3, 7]);
  }
  if (polesG.length) { const pm = new THREE.Mesh(mergeGeometries(polesG), mPole); pm.castShadow = false; signs.add(pm); }
  boardsG.forEach((l, q) => { if (l.length) signs.add(new THREE.Mesh(mergeGeometries(l), mats[q])); });
  group.add(signs);
  // ── semáforos: el ámbar parpadea ──
  group.traverse(o => {
    if (!o.isInstancedMesh || o.name !== "trafficLight" || o.userData.lod === "low") return;
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.set(2.8, 4.1, 0.22).applyMatrix4(m); glow.push({ p: [v.x, v.y, v.z], c: "#ffb020", s: 1.6, b: 1 }); v.set(2.8, 3.78, 0.22).applyMatrix4(m); glow.push({ p: [v.x, v.y, v.z], c: "#4ad060", s: 1.2 }); }
  });
  // ── reflejos alargados de las farolas en el asfalto mojado ──
  for (const [x, y, z] of extraHeads) {
    let bi = 0, bd = 1e9; for (let i = 0; i < T.n; i += 3) { const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    if (bd > 30 * 30) continue;
    const lat = (x - T.x[bi]) * -T.tz[bi] + (z - T.z[bi]) * T.tx[bi], l = Math.sign(lat) * Math.max(0, Math.abs(lat) - 3);
    streaks.push([T.x[bi] - T.tz[bi] * l, T.y[bi], T.z[bi] + T.tx[bi] * l, Math.atan2(T.tz[bi], T.tx[bi]) + Math.PI / 2, "#ffd890", 1.1, 6]);
  }
  if (streaks.length) {
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), streaks.length);
    const o = new THREE.Object3D();
    streaks.forEach(([x, y, z, r, c, w, l], i) => { o.position.set(x, y + 0.32, z); o.rotation.set(0, -r, 0); o.scale.set(l, 1, w); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(c)); });
    im.computeBoundingSphere(); im.name = "nightPool"; group.add(im);
  }
  const gm = glows(group, glow);
  return { tick: t => { gm.uniforms.uT.value = t; }, view: h => { gm.uniforms.uH.value = h; } };
}
