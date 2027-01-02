/* ═══════════════════════════════════════════════════════════════════════════
   🎨 Arcade Flow Sky Defender — el estilo de dibujo animado, el mismo de Offlined Karts
   Tres tonos de corte limpio (sombra, medio, luz) y una sombra que vira de color según la hora. Los contornos de tinta los
   pone el motor (api.toon, desde la versión 5): las naves se marcan escribiendo alfa 64 en su búfer, y así llevan un trazo
   más gordo que el decorado, que adelgaza con la distancia. Con un motor anterior se ve igual pero sin contornos.
   ═══════════════════════════════════════════════════════════════════════════ */

/** La luz de la hora: el corte entre sombra y luz y el tono de cada una (los mueve sky.js) */
export const TONE = { uCut: { value: 0.2 }, uShade: { value: null }, uLit: { value: null } };
const CUT_F = `
  uniform float uCut; uniform vec3 uShade; uniform vec3 uLit;
  vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {   // tres tonos con el borde apenas suavizado
    float n = dot(normal, lightDirection), w = fwidth(n) * 0.75 + 0.004;
    return vec3(0.3 + 0.32 * smoothstep(uCut - 0.16 - w, uCut - 0.16 + w, n) + 0.38 * smoothstep(uCut - w, uCut + w, n));
  }`;
// La sombra, con cuatro toques en vez de los más de veinte del filtro suave: borde limpio, de dibujo, y mucho más barata
const SHADOW_F = `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  float sgShadow(sampler2D m, vec2 size, float k, float bias, float radius, vec4 q) {
    q.xyz /= q.w; q.z += bias; if (k <= 0.0 || q.z > 1.0 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 1.0;
    vec2 t = 1.0 / size, p = q.xy * size - 0.5, f = fract(p), o = (floor(p) + 0.5) * t;
    float a = texture2DCompare(m, o, q.z), b = texture2DCompare(m, o + vec2(t.x, 0.0), q.z), c = texture2DCompare(m, o + vec2(0.0, t.y), q.z), d = texture2DCompare(m, o + t, q.z);
    return mix(1.0, smoothstep(0.25, 0.75, mix(mix(a, b, f.x), mix(c, d, f.x), f.y)), k);
  }
  #define getShadow sgShadow
  #endif`;
const TONE_F = `
  #if NUM_DIR_LIGHTS > 0
  { vec3 full = diffuseColor.rgb * RECIPROCAL_PI * directionalLights[0].color;
    float lit = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(full, vec3(1.0))), 0.0, 1.0);
    vec3 em = totalEmissiveRadiance; outgoingLight = (outgoingLight - em) * mix(uShade, uLit, lit) + em; }
  #endif`;
// Un brillo fino en el borde (luz de contra) en lo que no mira al cielo
const RIM_F = `
  { float rimF = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    outgoingLight += vec3(1.0, 0.96, 0.88) * smoothstep(0.6, 0.92, rimF) * (1.0 - smoothstep(0.45, 0.85, normal.y)) * 0.14; }`;
const MARK_F = "\n  #ifdef OPAQUE\n    gl_FragColor.a = 64.0;\n  #endif";

function tone(THREE) { if (!TONE.uShade.value) { TONE.uShade.value = new THREE.Vector3(0.84, 0.78, 1.12); TONE.uLit.value = new THREE.Vector3(1.05, 1.01, 0.93); } return TONE; }

/** Material de dibujo. ship: es una nave (marca para la tinta y luz de contra) · patch(sh): cambios propios, con su key */
export function toon(THREE, params = {}, { ship = false, key = "", patch = null } = {}) {
  const { roughness, metalness, envMap, envMapIntensity, ...own } = params;   // de los materiales realistas; aquí no pintan nada
  const m = new THREE.MeshToonMaterial(own); tone(THREE);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, TONE);
    if (patch) patch(sh);
    sh.fragmentShader = sh.fragmentShader.replace("#include <gradientmap_pars_fragment>", CUT_F).replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>" + SHADOW_F)
      .replace("#include <opaque_fragment>", () => TONE_F + (ship ? RIM_F : "") + "\n#include <opaque_fragment>" + (ship ? MARK_F : ""));
  };
  m.customProgramCacheKey = () => "sgToon" + (ship ? "S" : "") + key;
  return m;
}
/** El material de dibujo que sustituye a otro (los lisos y los transparentes se quedan; los lisos de una nave, marcados) */
function toonOf(THREE, m, ship) {
  if (!m || m.isMeshToonMaterial || m.userData.sgToon) return m;
  if (m.isMeshBasicMaterial && ship && !m.transparent) {
    m.userData.sgToon = true; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>" + MARK_F); };
    m.customProgramCacheKey = () => "sgBasicS"; m.needsUpdate = true; return m;
  }
  if (!(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial)) return m;
  const t = toon(THREE, { color: m.color.clone(), map: m.map || null, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite, alphaTest: m.alphaTest || 0,
    emissive: m.emissive.clone(), emissiveMap: m.emissiveMap || null, emissiveIntensity: m.emissiveIntensity }, { ship });
  t.name = m.name; t.userData = { ...m.userData }; return t;
}
/** Pasa a dibujo todo lo que cuelga de root (los materiales repetidos, una sola vez) */
export function toonify(THREE, root, { ship = false } = {}) {
  const done = new Map(), sw = m => { if (!done.has(m)) done.set(m, toonOf(THREE, m, ship)); return done.get(m); };
  root.traverse(o => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(sw) : sw(o.material); });
  return root;
}
/** Generador pseudoaleatorio con semilla */
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
