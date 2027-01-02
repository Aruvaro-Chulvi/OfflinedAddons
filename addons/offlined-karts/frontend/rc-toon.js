/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — el estilo de dibujo animado
   · Sombreado «de dibujo»: todos los materiales pasan a MeshToonMaterial, con
     tres tonos de corte limpio (sombra, medio, luz). La sombra no es el mismo
     color más oscuro: vira al tono de la hora (azul de día, violeta al ocaso).
   · Contornos de tinta: la escena se dibuja en una textura y una pasada busca
     los saltos de profundidad (siluetas y pliegues). El trazo es del color de
     lo que rodea, oscurecido; gordo en los karts, fino en el decorado, y se
     desvanece a lo lejos. Otra pasada suaviza los bordes y lo lleva a la
     pantalla. Son dos para toda la pantalla, aunque haya 8 vistas.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";

let RAMP = null;
/** La rampa de tonos (sombra azulada, medio, luz) */
export function toonRamp() {
  if (RAMP) return RAMP;
  const d = new Uint8Array([150, 205, 255]);
  RAMP = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.generateMipmaps = false; RAMP.needsUpdate = true;
  return RAMP;
}

/** La luz de cada circuito: el corte entre sombra y luz (según lo alto que esté el sol: el suelo llano nunca queda en sombra) y el tono de cada una */
const TONE = { uCut: { value: 0.2 }, uShade: { value: new THREE.Vector3(1, 1, 1) }, uLit: { value: new THREE.Vector3(1, 1, 1) } };
const TINTS = { morning: [[0.84, 0.82, 1.12], [1.02, 1.0, 0.97]], noon: [[0.78, 0.86, 1.16], [1.01, 1.01, 0.99]], sunset: [[0.88, 0.74, 1.12], [1.06, 1.0, 0.92]], golden: [[0.84, 0.78, 1.12], [1.05, 1.01, 0.93]], night: [[0.78, 0.8, 1.2], [1.0, 1.02, 1.04]] };
export function setTone(sc) {
  const [a, b] = TINTS[sc.night ? "night" : sc.tod] || TINTS.noon;
  TONE.uShade.value.set(...a); TONE.uLit.value.set(...b); TONE.uCut.value = Math.max(0.03, Math.min(0.24, (sc.sunDir ? sc.sunDir.y : 0.6) * 0.5));
}
const CUT_F = `
  uniform float uCut; uniform vec3 uShade; uniform vec3 uLit;
  vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {   // tres tonos con el borde apenas suavizado
    float n = dot(normal, lightDirection), w = fwidth(n) * 0.75 + 0.004;
    return vec3(0.3 + 0.32 * smoothstep(uCut - 0.16 - w, uCut - 0.16 + w, n) + 0.38 * smoothstep(uCut - w, uCut + w, n));
  }`;
const TONE_F = `
  #if NUM_DIR_LIGHTS > 0
  { vec3 full = diffuseColor.rgb * RECIPROCAL_PI * directionalLights[0].color;
    float lit = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(full, vec3(1.0))), 0.0, 1.0);
    outgoingLight *= mix(uShade, uLit, lit); }
  #endif`;
/** Marca de «decorado» en el canal alfa: la pasada de tinta distingue así los karts (alfa 1), que llevan el trazo gordo */
const MARK_F = `
  #ifdef OPAQUE
    gl_FragColor.a = 0.6;
  #endif`;

/** Solo en los karts: las juntas de la carrocería (líneas finas en su sitio, que se borran de lejos) y un brillo de corte duro en lo redondeado */
const SEAM_F = `
  { float dk = 9.0, px = max(fwidth(vKP.x), max(fwidth(vKP.y), fwidth(vKP.z)));
    if (abs(vKP.x) > 0.5) {
      dk = min(min(abs(vKP.x - 1.22), abs(vKP.x - 0.58)), min(abs(vKP.x + 0.62), abs(vKP.x + 1.2)));
      if (vKP.x < -1.7 && vKP.y > 0.86) dk = min(dk, abs(abs(vKP.z) - 0.3)); }          // el alerón de atrás, en tres tramos
    float hw = 0.007, ln = 1.0 - smoothstep(hw, hw + px, dk);
    diffuseColor.rgb *= 1.0 - 0.62 * ln * (1.0 - smoothstep(0.012, 0.04, px)); }`;
const GLINT_F = `
  { float curv = length(fwidth(normal)) / max(1e-5, length(fwidth(vViewPosition)));      // en lo plano no hay brillo: parpadearía la cara entera
    float gl = dot(normal, normalize(vec3(-0.38, 0.78, 0.5))), gw = fwidth(gl) + 0.004;
    float g1 = smoothstep(0.955 - gw, 0.955 + gw, gl);
    float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), pint = smoothstep(0.02, 0.12, lum);   // la goma y lo oscuro brillan poco
    #if NUM_DIR_LIGHTS > 0
      float gs = dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition))), gv = fwidth(gs) + 0.004;
      g1 = max(g1 * 0.75, smoothstep(0.965 - gv, 0.965 + gv, gs) * pint * clamp(dot(reflectedLight.directDiffuse, vec3(3.0)), 0.0, 1.0));
    #endif
    outgoingLight = mix(outgoingLight, vec3(1.0, 0.98, 0.94), g1 * smoothstep(0.9, 2.2, curv) * mix(0.18, 0.8, pint)); }`;

/** Lo fino del kart (aFat: su medio grosor en metros) nunca baja de píxel y medio en pantalla: más estrecho saldría a puntitos */
const PXH = { value: 1080 };
const FAT_V = `
  vKP = position; vFat = step(0.0001, aFat);
  if (aFat > 0.0) { float dz = max(0.3, -(modelViewMatrix * vec4(transformed, 1.0)).z);
    transformed += objectNormal * clamp(1.5 * dz / (projectionMatrix[1][1] * uPxH) - aFat, 0.0, 0.05); }`;

/** El viento: el reloj que mueve árboles, arbustos y hierba (lo avanza el bucle del juego) */
export const WIND = { value: 0 };
const SWAY_V = `
  #ifdef USE_INSTANCING
  { vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
    float sw = max(0.0, transformed.y) * uSway * (0.75 + 0.25 * sin(uWind * 0.37 + ip.x * 0.05));
    transformed.x += sin(uWind * 1.3 + ip.x * 0.21 + ip.z * 0.17) * sw; transformed.z += cos(uWind * 1.05 + ip.x * 0.13 + ip.z * 0.23) * sw * 0.6; }
  #endif`;
/** Un material de dibujo con las mismas propiedades que el que sustituye */
export function toonOf(m) {
  if (!m || m.isSpriteMaterial || m.isMeshToonMaterial || m.isShaderMaterial || m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.userData.keep) return m;
  const t = new THREE.MeshToonMaterial({
    color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, vertexColors: !!m.vertexColors, gradientMap: toonRamp(),
    transparent: m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite, alphaTest: m.alphaTest || 0,
    emissive: m.emissive ? m.emissive.clone() : 0x000000, emissiveMap: m.emissiveMap || null, emissiveIntensity: m.emissiveIntensity ?? 1, normalMap: m.normalMap || null,
    polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
  });
  if (m.normalScale && t.normalScale) t.normalScale.copy(m.normalScale);
  t.userData = { ...m.userData };
  // un brillo fino en el borde (luz de contra, como en los dibujos animados), solo en lo que no mira al cielo
  const sway = m.userData.sway || 0, mask = !!m.userData.mask, kart = !!m.userData.kart, rim = !(m.alphaTest > 0);
  t.onBeforeCompile = sh => {
    if (sway) {   // se mece con el viento: más cuanto más alto (la base no se mueve)
      sh.uniforms.uWind = WIND; sh.uniforms.uSway = { value: sway };
      sh.vertexShader = "uniform float uWind; uniform float uSway;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>" + SWAY_V);
    }
    if (mask) sh.vertexShader = "attribute float aTint;\n" + sh.vertexShader.replace("#include <color_vertex>", THREE.ShaderChunk.color_vertex.replace("vColor.xyz *= instanceColor.xyz;", "vColor.xyz *= mix(vec3(1.0), instanceColor.xyz, aTint);"));   // el color de cada ejemplar, solo en las partes que se tiñen
    Object.assign(sh.uniforms, TONE);
    sh.fragmentShader = sh.fragmentShader.replace("#include <gradientmap_pars_fragment>", CUT_F).replace("#include <opaque_fragment>", TONE_F + "\n#include <opaque_fragment>" + MARK_F);
    if (kart) {
      sh.uniforms.uPxH = PXH; sh.vertexShader = "attribute float aFat; uniform float uPxH; varying float vFat; varying vec3 vKP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>" + FAT_V);
      sh.fragmentShader = "varying float vFat; varying vec3 vKP;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>" + SEAM_F).replace(TONE_F, () => TONE_F + GLINT_F).replace(MARK_F, () => MARK_F + "\n  if (vFat > 0.5) gl_FragColor.a *= 0.98;");   // 0,98: es kart, pero la tinta no la pisa
    }
    if (rim) sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
      { float rimF = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        rimF = smoothstep(0.6, 0.92, rimF) * (1.0 - smoothstep(0.45, 0.85, normal.y));
        outgoingLight += vec3(1.0, 0.96, 0.88) * rimF * 0.14; }
      #include <opaque_fragment>`);
  };
  t.customProgramCacheKey = () => "rc2-" + (rim ? "rim" : "") + (mask ? "mask" : "") + (kart ? "kart" : "") + (sway ? "sway" + sway : "");
  return t;
}

/** Pasa a estilo de dibujo todo lo que cuelga de root (los materiales repetidos se cambian una sola vez) */
export function toonify(root) {
  const done = new Map();
  const sw = m => { if (!done.has(m)) done.set(m, toonOf(m)); const t = done.get(m);
    if (t && t.isMeshBasicMaterial && !t.transparent && !t.userData.mark) { t.userData.mark = true; t.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>" + MARK_F); }; t.customProgramCacheKey = () => "rc2-basic"; }   // los lisos (letreros) también son decorado
    return t; };
  root.traverse(o => {
    // la lista de materiales del kart (para hacerlo fantasma) cuelga del grupo, que no tiene material: se cambia también
    if (o.userData && Array.isArray(o.userData.mats)) o.userData.mats = o.userData.mats.map(sw);
    if (!o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map(sw) : sw(o.material);
  });
  return done;
}

/** Lo transparente (nieve, humo, halos, polvo) pinta su color pero no toca la marca del canal alfa: si no, un copo pasaría por kart */
export function keepMark(root, karts) {
  const body = new Set(karts.flatMap(k => k.userData.mats || []));
  // el kart escribe su propia marca sin mezclarla con la que hubiera debajo (de fantasma no: borraría la del kart que tapa; lo cambia rc-kart)
  for (const m of body) { m.blending = THREE.CustomBlending; m.blendEquation = m.blendEquationAlpha = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = m.opacity < 1 ? THREE.OneMinusSrcAlphaFactor : THREE.ZeroFactor; m.needsUpdate = true; }
  root.traverse(o => { for (const m of [].concat(o.material || [])) {
    if (!m.transparent || body.has(m) || m.premultipliedAlpha || (m.blending !== THREE.NormalBlending && m.blending !== THREE.AdditiveBlending)) continue;
    m.blendDst = m.blending === THREE.AdditiveBlending ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrc = THREE.SrcAlphaFactor; m.blendEquation = THREE.AddEquation;
    m.blending = THREE.CustomBlending; m.blendEquationAlpha = THREE.AddEquation; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.needsUpdate = true;
  } });
}
const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const target = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(w, h, { samples: 0, type: THREE.UnsignedByteType, ...o }); t.texture.colorSpace = THREE.SRGBColorSpace; return t; };   // 8 bits en sRGB: sin escalones en los oscuros

/** Los contornos de tinta: dibujar en rt, y luego present() con las pasadas de tinta y de suavizado */
export class Ink {
  constructor(renderer) {
    this.r = renderer;
    this.rt = null; this.w = 0; this.h = 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, tD: { value: null }, uPx: { value: new THREE.Vector2() }, uNear: { value: 0.3 }, uFar: { value: 2000 }, uInk: { value: new THREE.Color(0x231d2b) }, uT: { value: 1 }, uMir: { value: [new THREE.Vector4(), new THREE.Vector4()] } },
      vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D tC; uniform sampler2D tD; uniform vec2 uPx; uniform float uNear; uniform float uFar; uniform vec3 uInk; uniform float uT; uniform vec4 uMir[2];
        varying vec2 vUv;
        float I(vec2 o) { float z = texture2DLodEXT(tD, vUv + o * uPx, 0.0).r * 2.0 - 1.0; return (uFar + uNear - z * (uFar - uNear)) / (2.0 * uNear * uFar); }   // la inversa de la distancia: en un plano cambia en línea recta
        float K(vec2 o) { return step(0.97, texture2DLodEXT(tC, vUv + o * uPx, 0.0).a); }   // ¿kart?
        bool inMir(vec4 m) { return vUv.x > m.x && vUv.x < m.z && vUv.y > m.y && vUv.y < m.w; }
        void main() {
          vec4 c = texture2DLodEXT(tC, vUv, 0.0);
          float i0 = I(vec2(0.0)), sky = 1.02 / uFar, k = uT * 1.9;
          // cerca de un kart, trazo gordo por dentro y por fuera; en el decorado, fino y solo por dentro de la silueta
          float me = i0 > sky ? K(vec2(0.0)) : 0.0;
          float kart = max(me, max(max(K(vec2(k, 0.0)) * step(sky, I(vec2(k, 0.0))), K(vec2(-k, 0.0)) * step(sky, I(vec2(-k, 0.0)))), max(K(vec2(0.0, k)) * step(sky, I(vec2(0.0, k))), K(vec2(0.0, -k)) * step(sky, I(vec2(0.0, -k))))));
          if (kart > 0.5 || i0 > sky) {
            float t = kart > 0.5 ? k : max(1.0, uT * (0.9 + 0.6 * smoothstep(0.012, 0.09, i0)));
            vec2 A[4]; A[0] = vec2(t, 0.0); A[1] = vec2(0.0, t); A[2] = vec2(t, t) * 0.75; A[3] = vec2(t, -t) * 0.75;
            float e = 0.0, im = i0; vec2 o = vec2(0.0);
            for (int q = 0; q < 4; q++) { float a = I(A[q]), b = I(-A[q]); e = max(e, abs(a + b - 2.0 * i0)); if (a > im) { im = a; o = A[q]; } if (b > im) { im = b; o = -A[q]; } }
            float d = 1.0 / im; if (inMir(uMir[0]) || inMir(uMir[1])) d *= 3.0;   // en el retrovisor todo es más pequeño: como si estuviera más lejos
            float own = kart > 0.5 ? 1.0 : smoothstep(0.55, 0.8, i0 / im);
            // cuanto más lejos, solo las siluetas de verdad, y cada vez más tenues
            float lo = 0.04 + 0.22 * smoothstep(12.0, 110.0, d); e = smoothstep(lo, lo * 2.2, e / im) * own;
            if (kart > 0.5 && me < 0.5) e = 1.0;                             // alrededor del kart, el contorno entero, sin huecos
            e *= kart > 0.5 ? 1.0 - smoothstep(120.0, 400.0, d) : 0.95 * (1.0 - smoothstep(60.0, 280.0, d));
            // la tinta: el color de lo que rodea, muy oscurecido y algo más vivo
            vec3 b = o == vec2(0.0) ? c.rgb : texture2DLodEXT(tC, vUv + o * uPx, 0.0).rgb; float g = dot(b, vec3(0.3, 0.59, 0.11));
            vec3 ink = mix(uInk, max(vec3(0.0), mix(vec3(g), b, 1.35)) * 0.13, kart > 0.5 ? 0.45 : 0.75);
            if (me > 0.5 && c.a < 0.99) e = 0.0;                             // la franja blanca de la rueda queda entera
            c.rgb = mix(c.rgb, ink, e);
            if (me > 0.5 && c.a > 0.99 && e < 0.9) {   // los pliegues del propio kart: más finos y más suaves que su contorno
              float t2 = max(1.0, uT * 0.85), f = 0.0;
              f = max(abs(I(vec2(t2, 0.0)) + I(vec2(-t2, 0.0)) - 2.0 * i0), abs(I(vec2(0.0, t2)) + I(vec2(0.0, -t2)) - 2.0 * i0)) / i0;
              c.rgb = mix(c.rgb, ink, (1.0 - e) * 0.62 * smoothstep(0.006, 0.013, f) * (1.0 - smoothstep(9.0, 22.0, 1.0 / i0)));
            }
          }
          gl_FragColor = vec4(c.rgb, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    // el suavizado (FXAA): busca hacia dónde va cada borde y mezcla a lo largo de él
    this.aa = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, uPx: { value: new THREE.Vector2() } }, vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D tC; uniform vec2 uPx; varying vec2 vUv;
        float L(vec3 c) { return sqrt(dot(c, vec3(0.299, 0.587, 0.114))); }
        vec3 S(vec2 p) { return texture2DLodEXT(tC, p, 0.0).rgb; }
        void main() {
          vec3 m = S(vUv); float a = L(S(vUv + vec2(-0.75, -0.75) * uPx)), b = L(S(vUv + vec2(0.75, -0.75) * uPx)), c = L(S(vUv + vec2(-0.75, 0.75) * uPx)), d = L(S(vUv + vec2(0.75, 0.75) * uPx)), l = L(m);
          float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d)));
          if (hi - lo > max(0.04, hi * 0.1)) {
            vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
            dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -6.0, 6.0) * uPx;
            vec3 A = 0.5 * (S(vUv + dir * (1.0 / 3.0 - 0.5)) + S(vUv + dir * (2.0 / 3.0 - 0.5))), B = A * 0.5 + 0.25 * (S(vUv - dir * 0.5) + S(vUv + dir * 0.5));
            float lb = L(B); m = lb < lo || lb > hi ? A : B;
          }
          gl_FragColor = vec4(m, 1.0);
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false,
    });
    // ampliar sin más, para cuando la textura es más pequeña que la pantalla
    this.up = new THREE.ShaderMaterial({ uniforms: { tC: { value: null } }, vertexShader: VERT, fragmentShader: `
        uniform sampler2D tC; varying vec2 vUv;
        void main() { gl_FragColor = vec4(texture2DLodEXT(tC, vUv, 0.0).rgb, 1.0);
          #include <colorspace_fragment>
        }`, depthTest: false, depthWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.nm = 0;
  }
  setSize(w, h) {
    if (this.rt && this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    if (this.rt) { this.rt.dispose(); this.rt.depthTexture && this.rt.depthTexture.dispose(); this.r2.dispose(); }
    const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
    this.rt = target(w, h, { depthTexture: dt }); this.r2 = target(w, h, { depthBuffer: false });
    this.mat.uniforms.tC.value = this.rt.texture; this.mat.uniforms.tD.value = dt; this.mat.uniforms.uPx.value.set(1 / w, 1 / h);
    this.aa.uniforms.tC.value = this.r2.texture; this.up.uniforms.tC.value = this.rt.texture; this.aa.uniforms.uPx.value.set(1 / w, 1 / h);
  }
  /** Dibujar en la textura: viewport y scissor en píxeles reales (de abajo arriba); mir: es un retrovisor */
  view(x, y, w, h, mir) { this.rt.viewport.set(x, y, w, h); this.rt.scissor.set(x, y, w, h); this.rt.scissorTest = true; PXH.value = h;
    if (mir && this.nm < 2) this.mat.uniforms.uMir.value[this.nm++].set(x / this.w, y / this.h, (x + w) / this.w, (y + h) / this.h);
    this.r.setRenderTarget(this.rt); }   // al fijarla otra vez, three aplica este viewport: el de renderer.setViewport va a escala del lienzo, no de la textura
  begin() { this.nm = 0; for (const m of this.mat.uniforms.uMir.value) m.set(0, 0, 0, 0); this.r.setRenderTarget(this.rt); }
  /** A la pantalla, a tamaño completo (la textura puede ser más pequeña); w, h: la pantalla en puntos; vh: el alto de cada vista */
  present(near, far, w, h, vh) {
    this.rt.scissorTest = false;
    const u = this.mat.uniforms; u.uNear.value = near; u.uFar.value = far;
    u.uT.value = Math.max(0.6, 1.35 * Math.sqrt(vh / 1080) * this.h / h * Math.sqrt(h / 1080));   // el mismo grosor en pantalla aunque la textura sea más pequeña
    this.r.setScissorTest(false);
    this.quad.material = this.mat; this.r.setRenderTarget(this.r2); this.r.render(this.scene, this.cam);
    this.quad.material = this.aa;
    if (this.h < this.r.domElement.height - 1) {   // se suaviza a su tamaño y luego se amplía: las dos cosas a la vez dejaban puntitos en los bordes
      this.rt.viewport.set(0, 0, this.w, this.h); this.rt.scissor.set(0, 0, this.w, this.h); this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam);
      this.quad.material = this.up;
    }
    this.r.setRenderTarget(null); this.r.setViewport(0, 0, w, h); this.r.render(this.scene, this.cam);
  }
}
