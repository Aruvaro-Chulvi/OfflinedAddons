/* ═══════════════════════════════════════════════════════════════════════════
   🧪 Offlined Karts — prueba automática de todos los circuitos
   Se abre con ?selftest=1 en la dirección del panel. Para cada circuito:
   · un robot da una vuelta (solo física): ¿termina?, tiempo, roces con la
     valla, tiempo en el aire, y ningún escalón brusco en la altura de la pista;
   · se construye su escenario y se mide cuánto tarda y si da algún error.
   Al final, una tabla con ✔ o ⚠ por circuito (y la misma tabla en la consola).
   ═══════════════════════════════════════════════════════════════════════════ */
import { CIRCUITS, buildCircuit } from "./rc-circuits.js";
import { Kart, TICK } from "./rc-kart.js";
import { wrapI } from "./rc-track.js";

/** El plan de velocidades: lo más rápido que se puede ir en cada punto (agarre lateral) y frenando a tiempo antes de cada curva */
function speedPlan(T, aLat, dec = 28) {
  const n = T.n, step = T.len / n, v = new Float32Array(n);
  for (let i = 0; i < n; i++) { let c = 0; for (let j = -3; j <= 3; j++) c = Math.max(c, T.curv[wrapI(T, i + j)]); v[i] = Math.min(75, Math.sqrt((aLat + 9.8 * Math.abs(T.bank[i]) * 1.2) / Math.max(c, 1e-4))); }
  for (let pass = 0; pass < 2; pass++) for (let q = 2 * n; q > 0; q--) { const i = q % n, j = wrapI(T, i + 1); v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * dec * step)); }
  return v;
}
/** El robot: sigue el centro de la pista y el plan de velocidades (prueba varios agarres y se queda con la vuelta más rápida) */
export function robotLap(T, maxT = 180) {
  let best = null;
  for (const aLat of [28, 32, 36, 39]) {
    const P = speedPlan(T, aLat), k = new Kart(T, "#f00", 0), dt = TICK, d0 = k.dist;
    let t = 0, hits = 0, wasHit = false, air = 0, airMax = 0, ok = false;
    while (t < maxT) {
      const i = k.idx, v = Math.hypot(k.vx, k.vz), ah = wrapI(T, i + Math.round(4 + v * 0.24));
      let da = Math.atan2(T.z[ah] - k.z, T.x[ah] - k.x) - k.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
      const vt = P[wrapI(T, i + 3)];
      k.update(dt, { steer: Math.max(-1, Math.min(1, da * 2.6)), throttle: v < vt ? 1 : 0, brake: v > vt + 1.5 ? 1 : 0 });
      if (k.hit > 0.34 && !wasHit) hits++; wasHit = k.hit > 0.34;
      air = k.air ? air + dt : 0; airMax = Math.max(airMax, air);
      t += dt; if (T.loop ? k.dist - d0 >= T.len : k.dist >= T.s[T.finishIdx] - T.s[T.startIdx]) { ok = true; break; }
    }
    const r = ok ? { ok, t, hits, airMax } : { ok, t, hits, airMax, stuck: Math.round(k.dist - d0) };
    if (!best || (r.ok && (!best.ok || r.t < best.t))) best = r;
  }
  return best;
}

/** La pista: el mayor cambio de altura entre dos muestras seguidas y el mayor cambio de pendiente (baches) */
function profile(T) {
  let step = 0, bump = 0;
  for (let i = 1; i < T.n - 1; i++) { step = Math.max(step, Math.abs(T.y[i + 1] - T.y[i])); if (!T.ramp[i]) bump = Math.max(bump, Math.abs(T.y[i + 1] - 2 * T.y[i] + T.y[i - 1])); }
  return { step, bump };
}

export async function selfTest({ buildScenery, renderer, onRow = () => { } }) {
  const rows = [];
  for (const def of CIRCUITS) {
    const r = { id: def.id };
    try {
      const T = buildCircuit(def), L = robotLap(T), P = profile(T);
      Object.assign(r, { len: Math.round(T.len), lap: +L.t.toFixed(1), done: L.ok, hits: L.hits, air: +L.airMax.toFixed(2), step: +P.step.toFixed(2), bump: +P.bump.toFixed(2) });
      if (buildScenery && !def.hidden) { const t0 = performance.now(); const sc = buildScenery({ def, T, renderer }); r.build = Math.round(performance.now() - t0); sc.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      const warn = [];
      if (!L.ok) warn.push("no termina la vuelta");
      if (L.hits > 8) warn.push(`${L.hits} golpes`);
      if (P.step > 0.7) warn.push(`escalón de ${P.step.toFixed(2)} m`);
      if (P.bump > 0.12) warn.push(`bache ${P.bump.toFixed(2)}`);
      r.ok = !warn.length; r.warn = warn.join(", ");
    } catch (e) { r.ok = false; r.warn = "error: " + e.message; }
    rows.push(r); onRow(r);
    await new Promise(res => setTimeout(res, 0));
  }
  console.table(rows);
  return rows;
}
