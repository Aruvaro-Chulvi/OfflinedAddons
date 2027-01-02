/* ═══════════════════════════════════════════════════════════════════════════
   🌇 Arcade Flow Sky Defender — el cielo y la hora de la partida
   La partida empieza con la luz dorada de la tarde y anochece poco a poco, siempre en el mismo minuto: dayAt(min) mezcla
   los momentos de DAY (los mismos tonos que los circuitos de Offlined Karts). El cielo es un degradado con el sol, la luna,
   las estrellas y unas nubes pintadas; no se mueve con la cámara, así que vale el mismo para todas las vistas.
   ═══════════════════════════════════════════════════════════════════════════ */
import { TONE, rng } from "./toon.js";

// min: minuto de la partida · top/hor/low: cielo · sun: de dónde viene la luz (al anochecer pasa a la luna, con la luz casi apagada)
const DAY = [
  { min: 0,   top: "#2f8fe4", hor: "#d8ecec", low: "#e6dcc0", fog: "#dbe6dc", sun: [-0.72, 0.62, 0.5],  col: "#fff0d0", i: 2.45, hs: "#e2eefc", hg: "#8a8ab4", hi: 1.2,  cloud: "#ffffff", sh: [0.8, 0.84, 1.14], li: [1.02, 1.01, 0.97], night: 0,    lit: 0 },
  { min: 2.2, top: "#2f8ae0", hor: "#ffe6b8", low: "#ecd0a0", fog: "#f4e0ba", sun: [-0.8, 0.42, 0.45],  col: "#ffcf86", i: 2.4,  hs: "#ffe2b8", hg: "#7a78a8", hi: 1.2,  cloud: "#ffe9cc", sh: [0.84, 0.78, 1.12], li: [1.05, 1.01, 0.93], night: 0.05, lit: 0.04 },
  { min: 4.2, top: "#4a3a8a", hor: "#ff9e62", low: "#e0805a", fog: "#f0a57a", sun: [-0.92, 0.2, 0.4],   col: "#ffa860", i: 2.3,  hs: "#ffc6a0", hg: "#6a4a80", hi: 1.2,  cloud: "#ffb890", sh: [0.88, 0.74, 1.12], li: [1.06, 1.0, 0.92],  night: 0.25, lit: 0.22 },
  { min: 5.6, top: "#2a2766", hor: "#c8689a", low: "#7a4a7c", fog: "#8a5a8e", sun: [-0.96, 0.12, 0.36], col: "#e08aa8", i: 0.5,  hs: "#b89ad8", hg: "#54427a", hi: 1.55, cloud: "#b0709c", sh: [0.86, 0.78, 1.14], li: [1.02, 1.0, 1.0],   night: 0.52, lit: 0.42 },
  { min: 5.8, top: "#26255f", hor: "#b4629a", low: "#6c4478", fog: "#7c548a", sun: [-0.4, 0.62, 0.5],   col: "#b4b0f0", i: 0.4,  hs: "#aa96d8", hg: "#4e4078", hi: 1.55, cloud: "#9c689a", sh: [0.84, 0.79, 1.15], li: [1.01, 1.01, 1.0],  night: 0.62, lit: 0.45 },
  { min: 7.2, top: "#0c1640", hor: "#34458e", low: "#1a2352", fog: "#2b376f", sun: [-0.4, 0.62, 0.5],   col: "#b4c6ff", i: 1.3,  hs: "#8c9ce0", hg: "#3a3c70", hi: 1.3,  cloud: "#55609a", sh: [0.78, 0.8, 1.2],   li: [1.0, 1.02, 1.04],  night: 1,    lit: 0.5 },
];
const COLS = ["top", "hor", "low", "fog", "col", "hs", "hg", "cloud"], NUMS = ["i", "hi", "night", "lit"], VECS = ["sun", "sh", "li"];

function cloudTexture(THREE) {   // cuatro nubes pintadas: borde nítido, blancas arriba y con una sombra plana abajo
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512; const g = cv.getContext("2d"), r = rng(41);
  for (let q = 0; q < 4; q++) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const k = c.getContext("2d"), nb = 9 + (r() * 7 | 0), hump = 34 + r() * 34, L = [];
    for (let i = 0; i < nb; i++) { const t = i / (nb - 1); L.push([74 + t * 364 + (r() - 0.5) * 20, 158 - Math.sin(t * Math.PI) * hump - r() * 18, 22 + Math.sin(t * Math.PI) * (22 + r() * 20) + r() * 12]); }
    const blob = (dx, dy, s) => { k.beginPath(); for (const [x, y, a] of L) { k.moveTo(x + dx + a * s, y + dy); k.arc(x + dx, y + dy, a * s, 0, 7); } k.fill(); };
    k.beginPath(); k.rect(0, 0, 512, 186); k.clip(); k.fillStyle = "#fff"; blob(0, 0, 1);
    k.globalCompositeOperation = "source-atop"; k.fillStyle = "#c3cbe4"; k.fillRect(0, 0, 512, 256); k.fillStyle = "#e4e8f4"; blob(-4, -14, 1); k.fillStyle = "#fff"; blob(-9, -26, 0.92);
    g.drawImage(c, (q & 1) * 512, (q >> 1) * 256);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** El cielo de la arena. set(min): la hora de la partida · tint(SKY, atm): los colores y la luz, para el motor */
export function createSky(THREE) {
  const C = h => new THREE.Color(h), K = DAY.map(d => ({ ...d, ...Object.fromEntries(COLS.map(c => [c, C(d[c])])), ...Object.fromEntries(VECS.map(c => [c, new THREE.Vector3(...d[c])])) }));
  const D = { ...Object.fromEntries(COLS.map(c => [c, C("#fff")])), ...Object.fromEntries(VECS.map(c => [c, new THREE.Vector3()])), i: 1, hi: 1, night: 0, lit: 0 };
  const grp = new THREE.Group(); grp.name = "sg-arena-sky";
  // pegado al fondo: sin la posición de la cámara y sin profundidad, lo primero que se dibuja
  const VP = "varying vec3 vP; varying vec2 vUv; void main() { vP = position; vUv = uv; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }";
  const u = { top: { value: D.top }, hor: { value: D.hor }, low: { value: D.low }, sc: { value: D.col }, sd: { value: new THREE.Vector3() }, md: { value: new THREE.Vector3(-0.4, 0.62, 0.5).normalize() }, uN: { value: 0 }, uGray: { value: 0 }, uFl: { value: 0 }, cc: { value: D.cloud }, uFog: { value: D.fog } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: u, vertexShader: VP,
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 low; uniform vec3 sc; uniform vec3 sd; uniform vec3 md; uniform vec3 uFog; uniform float uN; uniform float uGray; uniform float uFl; varying vec3 vP;
      void main() {
        vec3 n = normalize(vP); float h = n.y;
        vec3 c = h > 0.0 ? mix(hor, top, pow(h, 0.6)) : mix(hor, low, clamp(-h * 5.0, 0.0, 1.0));
        c = mix(uFog, c, smoothstep(-0.02, 0.09, h));
        float d = max(dot(n, sd), 0.0), day = 1.0 - smoothstep(0.5, 0.75, uN), cl = 1.0 - uGray, w = fwidth(d) * 0.7 + 1e-6;
        c += sc * day * cl * (smoothstep(0.99885 - w, 0.99885 + w, d) * 1.3 + pow(d, 60.0) * 0.4 + pow(d, 8.0) * 0.14);
        float nt = smoothstep(0.55, 1.0, uN) * cl, m = max(dot(n, md), 0.0), w2 = fwidth(m) * 0.7 + 1e-6, bite = smoothstep(0.99905 - w2, 0.99905 + w2, dot(n, normalize(md + vec3(0.02, 0.012, 0.0))));
        c += vec3(0.75, 0.83, 1.0) * nt * (smoothstep(0.9988 - w2, 0.9988 + w2, m) * (1.0 - bite * 0.85) * 1.1 + pow(m, 60.0) * 0.18 + pow(m, 8.0) * 0.05);
        vec3 q = floor(n * 260.0); float st = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        c += vec3(0.9, 0.92, 1.0) * step(0.9965, st) * smoothstep(0.02, 0.25, h) * nt * (0.5 + 0.5 * fract(st * 910.0)) * (1.0 - smoothstep(0.3, 0.5, length(fract(n * 260.0) - 0.5)));
        float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(g) * vec3(0.78, 0.82, 0.9), uGray * 0.75) + uFl * 0.5;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; grp.add(dome);
  const P = [], U = [], I = [], r = rng(97), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 30; i++) {
    const az = (i + r() * 0.8) / 30 * 6.2832 * 3, el = i < 18 ? 0.05 + 0.1 * r() : 0.2 + 0.3 * r(), w = (i < 18 ? 120 : 150) * (0.7 + 0.7 * r()), q = r() * 4 | 0, fl = r() < 0.5;
    a.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); b.crossVectors(up, a).normalize(); const c = new THREE.Vector3().crossVectors(a, b), n = P.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = a.clone().multiplyScalar(480).addScaledVector(b, x * w * 0.5).addScaledVector(c, y * w * 0.25); P.push(p.x, p.y, p.z); U.push(((q & 1) + ((x > 0) !== fl ? 0.996 : 0.004)) / 2, 1 - ((q >> 1) + (y > 0 ? 0.004 : 0.996)) / 2); }
    I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); cg.setIndex(I);
  const tx = cloudTexture(THREE), clouds = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.CustomBlending, depthWrite: false, depthTest: false, fog: false, uniforms: { ...u, tC: { value: tx } }, vertexShader: VP,
    fragmentShader: `uniform sampler2D tC; uniform vec3 cc; uniform vec3 hor; uniform vec3 uFog; uniform float uGray; uniform float uFl; varying vec2 vUv; varying vec3 vP;
      void main() { vec4 t = texture2D(tC, vUv); if (t.a < 0.02) discard; vec3 c = mix(t.rgb * cc, hor, 0.18);
        float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(g) * vec3(0.7, 0.74, 0.84), uGray * 0.8) + uFl * 0.6; float h = normalize(vP).y;
        gl_FragColor = vec4(mix(uFog, c, smoothstep(0.0, 0.1, h)), t.a * 0.94);
        #include <colorspace_fragment>
      }` }));
  clouds.frustumCulled = false; clouds.renderOrder = -9; grp.add(clouds);
  function set(min) {
    let i = 0; while (i < K.length - 2 && min > K[i + 1].min) i++;
    const A = K[i], B = K[i + 1], x = Math.max(0, Math.min(1, (min - A.min) / (B.min - A.min))), k = x * x * (3 - 2 * x);
    for (const c of COLS) D[c].copy(A[c]).lerp(B[c], k);
    for (const c of VECS) D[c].copy(A[c]).lerp(B[c], k);
    for (const c of NUMS) D[c] = A[c] + (B[c] - A[c]) * k;
    D.sun.normalize(); u.uN.value = D.night;
    if (D.night < 0.55) u.sd.value.copy(D.sun);
    if (TONE.uShade.value) { TONE.uShade.value.copy(D.sh); TONE.uLit.value.copy(D.li); } TONE.uCut.value = Math.max(0.05, Math.min(0.24, D.sun.y * 0.5));
  }
  set(0);
  const fogc = C("#fff"), gr = C("#8a93a8");
  return {
    group: grp, D, set,
    /** La luz y los colores en el SKY del motor (antes de aplicarlos). atm: el tiempo (gray, dim, flash) */
    tint(SKY, atm) {
      const g = atm ? atm.gray : 0, fl = atm ? atm.flash : 0; u.uGray.value = g; u.uFl.value = fl * (0.3 + 0.5 * D.night);
      fogc.copy(D.fog); const l = fogc.r * 0.3 + fogc.g * 0.59 + fogc.b * 0.11; fogc.lerp(gr.setRGB(l * 0.78, l * 0.82, l * 0.9), g * 0.75);
      SKY.night = D.night; SKY.zen.copy(D.top); SKY.hor.copy(fogc); SKY.sun.copy(D.col); SKY.sunI = D.i * (1 - 0.45 * g); if (SKY.hemS) SKY.hemS.copy(D.hs); if (SKY.hemG) SKY.hemG.copy(D.hg); SKY.hemI = D.hi * (1 + 0.1 * g) + fl * 1.6;
      return { hideSun: true, light: D.sun };
    },

    dispose() { dome.geometry.dispose(); dome.material.dispose(); cg.dispose(); clouds.material.dispose(); tx.dispose(); },
  };
}
