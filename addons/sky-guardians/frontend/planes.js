/* ═══════════════════════════════════════════════════════════════════════════
   ✈️ Arcade Flow Sky Defender — la nave del jugador
   Se añade a la lista de naves del motor (AIRCRAFT) en modo complemento, con su modelo propio (ships.js).
   · Libreas por rango: se desbloquean al subir de rango (cadete → guardián).
   ═══════════════════════════════════════════════════════════════════════════ */
import { buildShip } from "./ships.js";
import { toonify } from "./toon.js";

const KMH = 1 / 3.6;
export const SG_ATTACK = "sg-attack";

// Libreas por rango (índice = rango de stats.js: cadete, piloto, teniente, capitán, as, guardián)
// base: el color de la nave · belly: los paneles claros · stripe: puntas y detalles
export const LIVERIES = [
  { id: "std",      rank: 0, base: "#1456d8", belly: "#eef2fa", stripe: "#ff9a1a" },
  { id: "desert",   rank: 1, base: "#e08a1c", belly: "#f6e6c4", stripe: "#6e2a0c" },
  { id: "navy",     rank: 2, base: "#0f2250", belly: "#8fa6d0", stripe: "#ffc81a" },
  { id: "arctic",   rank: 3, base: "#f2f6fa", belly: "#a8d8f2", stripe: "#e0202c" },
  { id: "night",    rank: 4, base: "#14131c", belly: "#34303f", stripe: "#a01cff" },
  { id: "guardian", rank: 5, base: "#d49a14", belly: "#17223c", stripe: "#fff0b0" },
];
for (const L of LIVERIES) { L.wing = parseInt(L.base.slice(1), 16); L.trim = parseInt(L.stripe.slice(1), 16); }
/** Librea de un jugador de «Jugar en familia»: su color, para distinguirse de lejos. col: "#rrggbb" */
export function crewLivery(col) {
  const n = parseInt(col.slice(1), 16), mix = (k, to) => "#" + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - k) + to * k).toString(16).padStart(2, "0")).join("");
  return { id: "crew" + col, base: col, belly: mix(0.65, 255), stripe: "#f4f4f0", wing: n, trim: 0xf4f4f0 };
}
export const liveryOf = id => LIVERIES.find(l => l.id === id) || LIVERIES[0];
/** Pone la librea en la nave (colores de alas y detalles; el fuselaje la lee al construirse) */
export function applyLivery(AIRCRAFT, id) {
  const L = liveryOf(id);
  for (const P of AIRCRAFT) if (P.id === SG_ATTACK) { P.livery = L.id; P.color = L.wing; P.trim = L.trim; }
}
export const buildAttack = (THREE, K, P) => toonify(THREE, buildShip(THREE, K, P, P.liv || liveryOf(P.livery)), { ship: true });

/** La nave de los Guardianes, con los valores del motor (ver aircraft.js) */
export function sgPlanes() {
  return [
    { id: SG_ATTACK, name: { es: "Nave de combate", en: "Combat ship" }, desc: { es: "", en: "" },
      vmax: 590 * KMH, vstall: 125 * KMH, accel: 9.5, roll: 3.3, pitch: 1.7, yaw: 0.65, spawnAlt: 500, camDist: 23, gear: 1.6,
      model: "sgattack", len: 11.4, span: 12, color: LIVERIES[0].wing, trim: LIVERIES[0].trim, trim2: 0x2b3440,
      eye: [0, 1.0, -1.9], cruise: 0.75, runway: 400, build: buildAttack },
  ];
}
