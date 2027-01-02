/* ═══════════════════════════════════════════════════════════════════════════
   ✈️ Arcade Flow Sky Defender — modelos de los enemigos (bando ficticio: pizarra y rojo; los cascos, en ships.js)
   Se hacen una vez con ships.js y se dibujan por lotes (batch.js).
   ═══════════════════════════════════════════════════════════════════════════ */
import { raider, striker, dart, lance, gunship, bigWing } from "./ships.js";
import { createBatches } from "./batch.js";
import { toon, toonify } from "./toon.js";

const DARK = 0x5c5674, RED = 0xff3a2a;

/** Libera lo propio de un modelo hecho con api.buildModel (compañero, naves de la repetición, nave de la portada):
 *  geometrías, materiales y texturas. api.buildModel hace piezas nuevas en cada llamada, pero algunas texturas son
 *  de todos y no se tocan: el reflejo del cielo (envMap) del motor, el brillo de las luces de navegación (los
 *  sprites), el disco de la hélice (malla «disc», textura en caché del motor) y la librea del fuselaje (caché de
 *  planes.js, marcada con userData.sgShared). No usar con los enemigos: comparten la caché de aquí. */
export function disposeModel(root) {
  if (!root) return;
  if (root.parent) root.parent.remove(root);
  const geos = new Set(), mats = new Set(), texs = new Set();
  root.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (!o.material) return;
    for (const m of [].concat(o.material)) {
      mats.add(m);
      if (o.isSprite || o.name === "disc") continue;   // texturas en caché del motor
      for (const [k, v] of Object.entries(m)) if (v && v.isTexture && k !== "envMap" && !(v.userData && v.userData.sgShared)) texs.add(v);
    }
  });
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  for (const t of texs) t.dispose();
}

// Más grandes que su casco original: son pocos, y así cada duelo se ve bien
const SIZE = { escort: 1.25, attacker: 1.25, drone: 1.4, cruise: 1.2, hmissile: 0.45, heli: 1.2, bomber: 1.12, boss: 1 };

/** Fábrica de modelos: cada tipo se hace una vez y se clona */
export function enemyModels(api) {
  const base = api.AIRCRAFT.find(a => a.id === "fighter");
  const cache = {};   // el modelo entero, pieza a pieza (para las explosiones)
  const lots = createBatches(api.THREE, api.scene, { moving: ["rotor", "trotor"], paint: p => toon(api.THREE, p, { ship: true }) });
  const P = (id, extra) => ({ ...base, id, color: DARK, trim: RED, trim2: DARK, ...extra });
  const make = {
    escort: () => api.buildModel(P("sge-escort", { model: "raider", len: 13, span: 12, eye: [0, 0.6, -2], build: raider })),
    attacker: () => api.buildModel(P("sge-attacker", { model: "striker", len: 12, span: 14, eye: [0, 0.8, -1.5], build: striker })),
    drone: () => api.buildModel(P("sge-drone", { model: "drone", len: 3.5, span: 2.7, eye: [0, 0, 0], build: dart })),
    cruise: () => api.buildModel(P("sge-cruise", { model: "cruise", len: 6.3, span: 2.9, eye: [0, 0, 0], build: lance })),
    hmissile: () => api.buildModel(P("sge-hmissile", { model: "cruise", len: 6.3, span: 2.9, eye: [0, 0, 0], build: lance })),
    heli: () => api.buildModel(P("sge-heli", { model: "heli", len: 14, span: 13, eye: [0, 0.8, -2.6], build: gunship })),
    bomber: () => api.buildModel(P("sge-bomber", { model: "bomber", len: 26, span: 24, eye: [0, 0.9, -10], build: bigWing })),
    boss: () => api.buildModel(P("sge-boss", { model: "bomber", boss: true, len: 50, span: 57, eye: [0, 1.5, -20], build: bigWing })),
  };
  /** Un enemigo nuevo: un grupo ligero (se mueve y se quita como un modelo); lo dibujan los lotes de batch.js */
  const models = kind => {
    if (!cache[kind]) {
      const m = toonify(api.THREE, make[kind](), { ship: true });
      m.traverse(o => { if (o.name === "cockpit" || o.name === "gear") o.visible = false; });
      m.scale.setScalar(SIZE[kind]);
      cache[kind] = m;
      lots.add(kind, m, { shadow: kind !== "drone" && kind !== "hmissile" });
    }
    const c = lots.make(kind); c.scale.copy(cache[kind].scale);
    c.userData.engines = cache[kind].userData.engines || (cache[kind].children[0] && cache[kind].children[0].userData.engines);
    return c;
  };
  /** El modelo entero, colocado donde está ese enemigo: de sus piezas salen los trozos de la explosión */
  models.pieces = h => { const m = cache[h.userData.sgKind]; m.position.copy(h.position); m.quaternion.copy(h.quaternion); return m; };
  return models;
}
