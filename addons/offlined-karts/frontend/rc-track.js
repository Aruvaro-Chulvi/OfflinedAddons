/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — la pista
   Lo común a todas: muestras cada 2 m y consultas por posición.
   ═══════════════════════════════════════════════════════════════════════════ */

export const STEP = 2;                     // m entre muestras
export const SIDEWALK = 2.6;               // acera a cada lado (se puede pisar, frena)
/** La muestra i de una pista: en un circuito se da la vuelta (después de la última viene la primera); en un recorrido de
 *  salida a meta, se queda en la punta. Todo lo que mire «unas muestras más allá» tiene que pasar por aquí */
export const wrapI = (T, i) => (T.loop ? ((i % T.n) + T.n) % T.n : i < 0 ? 0 : i >= T.n ? T.n - 1 : i);
// ── Consultas ──
const GC = 16;
export function buildGrid(T) {
  const g = new Map();
  for (let i = 0; i < T.n; i++) {
    const k = Math.floor(T.x[i] / GC) + "," + Math.floor(T.z[i] / GC);
    let c = g.get(k); if (!c) g.set(k, c = []); c.push(i);
  }
  return g;
}
/** Distancia lateral con signo a la línea central en la muestra i (positivo = izquierda) */
export function lateral(T, i, x, z) { return (x - T.x[i]) * -T.tz[i] + (z - T.z[i]) * T.tx[i]; }
