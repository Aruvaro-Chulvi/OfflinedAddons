/* Aprende Astronomía — cálculos del cielo (sin conexión).
   Coordenadas: lon = ascensión recta en grados normalizada a [-180, 180),
   lat = declinación (el mismo convenio que los datos de d3-celestial). */
"use strict";

const DEG = Math.PI / 180;
const norm180 = x => ((x + 180) % 360 + 360) % 360 - 180;
const norm360 = x => ((x % 360) + 360) % 360;
function julianDay(date = new Date()) { return date.getTime() / 86400000 + 2440587.5; }

// ── Planetas: elementos keplerianos aproximados de JPL (Standish), 1800-2050 ──
// [a, e, I, L, ϖ (long. perihelio), Ω (long. nodo)] y sus variaciones por siglo
const PLANET_ELEMENTS = {
  mer: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  ven: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  ter: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mar: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jup: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  sat: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  ura: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  nep: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};
function helio(id, T) {
  const [e0, rate] = PLANET_ELEMENTS[id];
  const [a, e, I, L, wbar, O] = e0.map((v, i) => v + rate[i] * T);
  const M = norm180(L - wbar), w = wbar - O;
  let E = M * DEG + e * Math.sin(M * DEG);
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M * DEG) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w * DEG), sw = Math.sin(w * DEG), cO = Math.cos(O * DEG), sO = Math.sin(O * DEG), cI = Math.cos(I * DEG), sI = Math.sin(I * DEG);
  return [(cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
          (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
          (sw * sI) * xp + (cw * sI) * yp];
}
const OBLIQ = 23.43928 * DEG;
function eclToEq([x, y, z]) {
  const ye = y * Math.cos(OBLIQ) - z * Math.sin(OBLIQ), ze = y * Math.sin(OBLIQ) + z * Math.cos(OBLIQ);
  return [norm180(Math.atan2(ye, x) / DEG), Math.atan2(ze, Math.hypot(x, ye)) / DEG];
}
// Posición aparente (lon=AR, lat=Dec) de un planeta, el Sol o la Luna
function bodyPosition(id, date = new Date()) {
  const jd = julianDay(date), T = (jd - 2451545) / 36525;
  if (id === "lun") {
    const d = jd - 2451545;
    const L0 = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.229350 * d;
    const lam = (L0 + 6.289 * Math.sin(M * DEG)) * DEG, bet = 5.128 * Math.sin(F * DEG) * DEG;
    return eclToEq([Math.cos(bet) * Math.cos(lam), Math.cos(bet) * Math.sin(lam), Math.sin(bet)]);
  }
  const earth = helio("ter", T);
  if (id === "sol") return eclToEq(earth.map(v => -v));
  const p = helio(id, T);
  return eclToEq([p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]]);
}

// ── Horizonte: altura de un punto del cielo desde (lat, lon) en una fecha ──
function localSiderealDeg(date, lonEast) {
  const d = julianDay(date) - 2451545;
  return norm360(280.46061837 + 360.98564736629 * d + lonEast);
}
function altitude(ra, dec, geo, date = new Date()) {
  const H = (localSiderealDeg(date, geo.lon) - ra) * DEG;
  const s = Math.sin(dec * DEG) * Math.sin(geo.lat * DEG) + Math.cos(dec * DEG) * Math.cos(geo.lat * DEG) * Math.cos(H);
  return Math.asin(Math.max(-1, Math.min(1, s))) / DEG;
}
// Punto del cielo que está en el cénit (para centrar la vista "esta noche")
function zenith(geo, date = new Date()) { return [norm180(localSiderealDeg(date, geo.lon)), geo.lat]; }

// ── ¿En qué constelación cae un punto? (fronteras oficiales IAU) ─────────
// Cada anillo se desenrolla de forma continua (sin saltos de 360°); los que dan
// la vuelta al polo (Osa Menor, Octante) se cierran pasando por el polo.
function _unwrapRings(c) {
  if (c._rings) return c._rings;
  const polys = c.boundsGeom.type === "Polygon" ? [c.boundsGeom.coordinates] : c.boundsGeom.coordinates;
  c._rings = polys.map(p => p.map(r => {
    const out = [[r[0][0], r[0][1]]];
    for (let i = 1; i < r.length; i++) out.push([out[i - 1][0] + norm180(r[i][0] - r[i - 1][0]), r[i][1]]);
    const span = out[out.length - 1][0] - out[0][0];
    if (Math.abs(span) > 180) {
      const pole = r.reduce((a, v) => a + v[1], 0) > 0 ? 90 : -90;
      out.push([out[out.length - 1][0], pole], [out[0][0], pole]);
    }
    return out;
  }));
  return c._rings;
}
function constellationAt(lat, lon) {
  for (const c of ASTRO.consts) {
    for (const rings of _unwrapRings(c)) {
      for (const k of [-360, 0, 360]) if (pointInPoly(lon + k, lat, rings)) return c;
      for (const k of [-720, 720]) if (pointInPoly(lon + k, lat, rings)) return c;
    }
  }
  return null;
}

// ── Altura y azimut (desde el norte, hacia el este) ──────────────────────
function altAz(ra, dec, geo, date = new Date()) {
  const H = (localSiderealDeg(date, geo.lon) - ra) * DEG, d = dec * DEG, L = geo.lat * DEG;
  const alt = Math.asin(Math.max(-1, Math.min(1, Math.sin(d) * Math.sin(L) + Math.cos(d) * Math.cos(L) * Math.cos(H))));
  const az = Math.atan2(-Math.sin(H) * Math.cos(d), Math.sin(d) * Math.cos(L) - Math.cos(d) * Math.sin(L) * Math.cos(H));
  return [alt / DEG, norm360(az / DEG)];
}

// ── Fase de la Luna: 0 = nueva, 0.25 = cuarto creciente, 0.5 = llena, 0.75 = cuarto menguante
const SYNODIC = 29.530588853;
function moonPhase(date = new Date()) { return (((julianDay(date) - 2451550.26) / SYNODIC) % 1 + 1) % 1; }
// Una de las 8 fases con nombre (0 nueva … 4 llena … 7 menguante)
function moonPhaseIndex(p) { return Math.floor(p * 8 + 0.5) % 8; }
