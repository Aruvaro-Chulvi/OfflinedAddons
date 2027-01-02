/* ═══════════════════════════════════════════════════════════════════════════
   🌳 Offlined Karts — los modelos de naturaleza de Quaternius (CC0)
   «Stylized Nature MegaKit» (quaternius.com, CC0): árboles, pinos, arbustos,
   helechos, flores, setas y rocas con texturas pintadas a mano. Convertidos a
   un formato propio (kit/kit.json: índice y geometría compacta en base64) con texturas de 512 px.
   Se cargan una vez; luego scatter() los usa de cerca (a lo lejos siguen las
   versiones sencillas, que cuestan muy poco).
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";

let KIT = null, loading = null;
const WHITE = new THREE.Color(1, 1, 1);
/** La altura que tiene cada modelo en el juego (m), antes de la escala de cada ejemplar */
const HEIGHT = {
  CommonTree: 10, Pine: 11, TwistedTree: 9, DeadTree: 8, Bush_Common: 1.7, Bush_Common_Flowers: 1.7, Fern_1: 1.1, Flower_3_Group: 0.7, Flower_4_Group: 0.8,
  Mushroom_Common: 0.5, Plant_1_Big: 1.3, Plant_7_Big: 1.0, Grass_Wispy_Tall: 0.8, Clover_2: 0.35, Rock_Medium: 1.6, Pebble_Round: 0.45,
  Grass_Common_Short: 0.4, Grass_Common_Tall: 0.8, Grass_Wispy_Short: 0.45, Clover_1: 0.3, Plant_1: 0.6, Plant_7: 0.5, Flower_3_Single: 0.5, Flower_4_Single: 0.55,
  Mushroom_Laetiporus: 0.6, RockPath_Round_Small: 0.3, RockPath_Square_Small: 0.3, RockPath_Round_Thin: 0.3, RockPath_Round_Wide: 0.35, RockPath_Square_Thin: 0.3, RockPath_Square_Wide: 0.35, Pebble_Square: 0.35,
};
const hOf = name => HEIGHT[name] ?? HEIGHT[name.replace(/_\d+$/, "")] ?? 1;

/** Carga el kit (una sola vez). Si falla, el juego sigue con sus modelos de siempre */
export function loadKit(base = "kit/") {
  if (KIT) return Promise.resolve(KIT);
  if (loading) return loading;
  loading = (async () => {
    try {
      const idx = await fetch(base + "kit.json").then(r => r.json()), txt = atob(idx.data), by = new Uint8Array(txt.length);
      for (let i = 0; i < txt.length; i++) by[i] = txt.charCodeAt(i);
      const bin = by.buffer; idx.data = null;
      // posiciones y texturas van en 16 bits entre su mínimo y su máximo (lo = mínimo, st = paso)
      const unq = (at, n, k, lo, st) => { const q = new Uint16Array(bin, at, n * k), out = new Float32Array(n * k); for (let i = 0; i < out.length; i++) out[i] = lo[i % k] + q[i] * st[i % k]; return out; };
      const loader = new THREE.TextureLoader(), tex = {};
      await Promise.all(Object.entries(idx.textures).map(([k, f]) => new Promise(res => loader.load(base + f, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[k] = t; res(); }, undefined, () => res()))));
      const mats = new Map(), models = {};
      for (const [name, m] of Object.entries(idx.models)) {
        const s = hOf(name) / Math.max(0.01, m.max[1] - m.min[1]), y0 = m.min[1];
        models[name] = m.prims.map(p => {
          const g = new THREE.BufferGeometry();
          const pos = unq(p.pos, p.n, 3, p.pl, p.ps); for (let i = 0; i < pos.length; i += 3) { pos[i] *= s; pos[i + 1] = (pos[i + 1] - y0) * s; pos[i + 2] *= s; }
          g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          g.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(new Int8Array(bin, p.nor, p.n * 3), v => v / 127), 3));
          g.setAttribute("uv", new THREE.BufferAttribute(unq(p.uv, p.n, 2, p.ul, p.us), 2));
          if (p.col != null) g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(bin, p.col, p.n * 3).slice(), 3, true));
          g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, p.idx, p.ni).slice(), 1));
          g.computeBoundingSphere();
          const key = p.tex + (p.cut ? ":c" : "") + (p.col != null ? ":v" : "");
          if (!mats.has(key)) { const mm = new THREE.MeshLambertMaterial({ map: tex[p.tex] || null, vertexColors: p.col != null, alphaTest: p.cut ? 0.45 : 0, side: p.double || p.cut ? THREE.DoubleSide : THREE.FrontSide });
            if (!/Rock|Pebble|Path/i.test(p.tex)) mm.userData.sway = /Grass|Flower|Clover|Fern|Plant/i.test(p.tex) ? 0.05 : 0.018;   // se mece con el viento
            mats.set(key, mm); }
          return { g, m: mats.get(key), grey: /Leaves_NormalTree|Leaf_Pine|Leaves_TwistedTree/.test(p.tex) };   // hojas en gris: llevan el color del ejemplar
        });
      }
      KIT = { models };
    } catch (e) { console.warn("kit de naturaleza", e); KIT = null; }
    return KIT;
  })();
  return loading;
}
// con muchas vistas (más de 4 jugadores) se usan los modelos sencillos de siempre: los del kit pesan más y bajarían de 30 fps
let ON = true;
export const setKitOn = on => { ON = !!on; };
export const kit = () => (ON ? KIT : null);
/** ¿Están los modelos de estos nombres? */
export const kitHas = names => ON && !!KIT && names.every(n => KIT.models[n]);

/**
 * Coloca modelos del kit: items = [[x, y, z, giro, escala, color?]], names = la lista de modelos (se elige uno por ejemplar).
 * Un InstancedMesh por zona y por pieza; userData.lod = "near" (rc-scenery los dibuja solo cerca).
 */
export function kitScatter(group, names, items, { tile = 200, lod = "near", tint = true, shadow = true, name = "kit" } = {}) {
  if (!KIT || !items.length) return [];
  const pick = (x, z) => names[Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 * names.length)];
  const groups = new Map();
  for (const it of items) { const nm = pick(it[0], it[2]), k = nm + "|" + Math.floor(it[0] / tile) + "," + Math.floor(it[2] / tile); if (!groups.has(k)) groups.set(k, { nm, list: [] }); groups.get(k).list.push(it); }
  const out = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  for (const { nm, list } of groups.values()) {
    for (const part of KIT.models[nm] || []) {
      const im = new THREE.InstancedMesh(part.g, part.m, list.length);
      // el color de cada ejemplar tiñe la textura a medias (otoño, escarcha…), sin oscurecerla del todo
      // las hojas toman algo del color de cada ejemplar (otoño, escarcha…) sobre su textura verde; el tronco y las rocas, el suyo
      list.forEach(([x, y, z, rot, s = 1, col], i) => { q.setFromAxisAngle(up, rot || 0); m4.compose(v.set(x, y, z), q, sc.set(s, s, s)); im.setMatrixAt(i, m4); im.setColorAt(i, part.grey ? c.set(tint && col ? col : "#5f9a3a") : WHITE); });
      im.computeBoundingSphere(); im.castShadow = shadow; im.receiveShadow = true; im.userData.lod = lod; im.name = name + ":" + nm;
      group.add(im); out.push(im);
    }
  }
  return out;
}
