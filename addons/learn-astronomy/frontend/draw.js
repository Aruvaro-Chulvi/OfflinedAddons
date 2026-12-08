/* Aprende Astronomía — dibujos (SVG) de planetas y fases de la Luna para los minijuegos. */
"use strict";

let _svgN = 0;
// Planeta dibujado con sus rasgos: anillos de Saturno, bandas y mancha de Júpiter, casquete de Marte…
function planetSVG(id, size = 150) {
  const u = "p" + (++_svgN), r = 40, c = 60;
  const ball = (c1, c2) => `<radialGradient id="${u}g" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`;
  const shade = `<radialGradient id="${u}s" cx="35%" cy="32%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>`;
  const clip = `<clipPath id="${u}c"><circle cx="${c}" cy="${c}" r="${r}"/></clipPath>`;
  const body = (fill, extra = "") => `<circle cx="${c}" cy="${c}" r="${r}" fill="${fill}"/><g clip-path="url(#${u}c)">${extra}</g><circle cx="${c}" cy="${c}" r="${r}" fill="url(#${u}s)"/>`;
  const bands = (cols) => cols.map((col, i) => `<rect x="0" y="${c - r + i * (2 * r / cols.length)}" width="120" height="${2 * r / cols.length + 0.5}" fill="${col}"/>`).join("");
  let defs = shade + clip, g = "";
  switch (id) {
    case "sol":
      defs += `<radialGradient id="${u}g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff7c2"/><stop offset=".7" stop-color="#ffc233"/><stop offset="1" stop-color="#ff8a00"/></radialGradient>
               <radialGradient id="${u}h" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#ffb300" stop-opacity=".5"/><stop offset="1" stop-color="#ffb300" stop-opacity="0"/></radialGradient>`;
      g = `<circle cx="${c}" cy="${c}" r="56" fill="url(#${u}h)"/><circle cx="${c}" cy="${c}" r="${r + 2}" fill="url(#${u}g)"/>`; break;
    case "mer":
      defs += ball("#d9d4cc", "#8d8780");
      g = body(`url(#${u}g)`, [[45, 48, 7], [72, 60, 5], [58, 80, 8], [80, 40, 4], [40, 72, 4]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#000" opacity=".16"/>`).join("")); break;
    case "ven":
      defs += ball("#fff4d6", "#d9b56b");
      g = body(`url(#${u}g)`, `<path d="M20 50 Q60 40 100 52 M20 68 Q60 60 100 72" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none"/>`); break;
    case "ter":
      defs += ball("#6ab7ff", "#1f4fa8");
      g = body(`url(#${u}g)`, `<path d="M38 36 q12 -6 20 4 q-4 10 6 16 q-2 12 -14 10 q-10 -10 -16 -4 q-8 -12 4 -26z" fill="#3fa34d"/><path d="M70 58 q10 0 14 10 q-2 14 -12 18 q-6 -6 -4 -14 q-6 -6 2 -14z" fill="#4caf50"/>
             <ellipse cx="60" cy="22" rx="22" ry="6" fill="#fff" opacity=".9"/><ellipse cx="60" cy="99" rx="18" ry="5" fill="#fff" opacity=".9"/><path d="M26 58 Q50 50 80 56" stroke="#fff" stroke-width="3" opacity=".5" fill="none"/>`); break;
    case "mar":
      defs += ball("#ff8a5c", "#a8391c");
      g = body(`url(#${u}g)`, `<ellipse cx="60" cy="22" rx="16" ry="5" fill="#fff" opacity=".85"/><path d="M34 60 q14 -8 30 2 q10 6 22 -2" stroke="#7a2a12" stroke-width="5" opacity=".45" fill="none"/>`); break;
    case "jup":
      defs += ball("#f3dcc0", "#b58a60");
      g = body(`url(#${u}g)`, bands(["#e9d2b4", "#c79a6e", "#f2e2cb", "#b98458", "#efdcc2", "#c9a07a", "#e8d3b8", "#b88a60"]) +
        `<ellipse cx="72" cy="72" rx="9" ry="5.5" fill="#c1502e"/>`); break;
    case "sat":
      defs += ball("#f5e6b8", "#c9a45f");
      // anillo: la mitad de arriba por detrás del planeta y la de abajo por delante
      g = `<g transform="rotate(-18 60 60)"><path d="M2 60 A58 14 0 0 1 118 60" fill="none" stroke="#cdb57c" stroke-width="7" opacity=".85"/></g>` +
          body(`url(#${u}g)`, bands(["#f3e4bc", "#e0c88f", "#f5e8c6", "#d7bb80", "#f1e1b6"])) +
          `<g transform="rotate(-18 60 60)"><path d="M2 60 A58 14 0 0 0 118 60" fill="none" stroke="#e3cf98" stroke-width="7"/></g>`; break;
    case "ura":
      defs += ball("#c8f4f8", "#5fb9c8");
      g = `<ellipse cx="${c}" cy="${c}" rx="9" ry="54" fill="none" stroke="#bfe9ef" stroke-width="2" opacity=".6"/>` + body(`url(#${u}g)`); break;
    case "nep":
      defs += ball("#7aa2ff", "#1f3fa0");
      g = body(`url(#${u}g)`, `<ellipse cx="46" cy="52" rx="8" ry="5" fill="#13286e" opacity=".8"/><path d="M26 70 Q60 64 96 72" stroke="#fff" stroke-width="2.5" opacity=".35" fill="none"/>`); break;
    case "lun":
      defs += ball("#f1f1f1", "#9e9e9e");
      g = body(`url(#${u}g)`, [[48, 46, 10], [70, 58, 7], [56, 74, 8], [78, 38, 5]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#6b6b6b" opacity=".35"/>`).join("")); break;
    case "plu":
      defs += ball("#ecd9c2", "#9a7b62");
      g = body(`url(#${u}g)`, `<path d="M64 62 c-6 -10 -20 -6 -16 6 c2 8 16 16 16 16 s14 -8 16 -16 c4 -12 -10 -16 -16 -6z" fill="#fff4e6" opacity=".85"/>`); break;
    default:   // Ceres y cualquier otro
      defs += ball("#cfcfcf", "#7d7d7d");
      g = body(`url(#${u}g)`);
  }
  return `<svg class="planet" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><defs>${defs}</defs>${g}</svg>`;
}

// Fase de la Luna p (0 nueva … 0.5 llena). En el hemisferio sur se ve al revés (espejo izquierda-derecha).
function moonSVG(p, size = 120, south = false) {
  const r = 50, cx = 60, cy = 60, u = "m" + (++_svgN);
  const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r;
  const waxing = p < 0.5, gibbous = k < 0;
  let lit;
  if (p < 0.02 || p > 0.98) lit = "";
  else if (Math.abs(p - 0.5) < 0.02) lit = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${u}l)"/>`;
  else {
    const limb = waxing ? 1 : 0;                       // borde iluminado: derecha al crecer, izquierda al menguar
    const term = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
    lit = `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 ${limb} ${cx} ${cy + r} A${rx} ${r} 0 0 ${term} ${cx} ${cy - r}Z" fill="url(#${u}l)"/>`;
  }
  const flip = south ? ` transform="translate(120 0) scale(-1 1)"` : "";
  return `<svg class="moon" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
    <defs><radialGradient id="${u}l" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fbfbf4"/><stop offset="1" stop-color="#cfcfc4"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#2b3040"/><g${flip}>${lit}</g></svg>`;
}
// Fase representativa de cada una de las 8 fases con nombre
const MOON_PHASES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];
