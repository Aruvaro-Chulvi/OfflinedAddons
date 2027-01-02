/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — las postales de los circuitos
   · backdrop(tema): el paisaje pintado de cada circuito (cielo, montañas,
     mar o lago, casas, árboles, mesetas), para el garaje y las postales.
   · postcard(def): la postal con su marco y su sello.
   · plan(def): el plano del circuito (sale de sus piezas), con salida y saltos.
   · facts(def): la ficha: longitud, curvas, saltos y túneles.
   ═══════════════════════════════════════════════════════════════════════════ */
import { pieceGeom } from "./rc-circuits.js";
const B = 32;
const INK = "#231d2b";
const rnd = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const SKY = { japan: ["#5fa8e0", "#f6dce8"], canals: ["#3f9ad8", "#f6e2c2"], jungle: ["#4fa8c8", "#dff2dc"], vineyard: ["#4a9ad8", "#f8e2b8"], mountain: ["#2f7fd0", "#d4e6f6"], savanna: ["#3c4a8e", "#ff9e62"], fjord: ["#3f86cc", "#dcebf4"], desert: ["#3a9ad8", "#f8e0b0"], coast: ["#22a9c4", "#bdeeee"], forest: ["#3f9fc8", "#f2e0c0"], city: ["#1fb0c6", "#c4f0ee"], canyon: ["#3c2d6e", "#ff9e62"], snow: ["#3f86cc", "#d6e8f6"], tropic: ["#12a6d8", "#c8f2f0"], park: ["#2aa8e0", "#cdeefa"], port: ["#3a9ac8", "#d4e8ee"] };
const cache = new Map();
/** Las fotos de cada circuito (cards/<id>.jpg, sacadas del propio juego): si están, la postal las usa en vez del dibujo */
export const SHOTS = new Map();
export function loadShots(ids, done) {
  let left = ids.length;
  for (const id of ids) { const im = new Image(); im.onload = () => { SHOTS.set(id, im); for (const k of [...cache.keys()]) if (k.startsWith("pc:" + id)) cache.delete(k); if (--left === 0 && done) done(); }; im.onerror = () => { if (--left === 0 && done) done(); }; im.src = "cards/" + id + ".jpg"; }
}

/** El paisaje de un circuito, pintado a mano (sin 3D: cuesta nada) */
export function backdrop(theme, w = 1024, h = 480) {
  const key = theme + w + "x" + h; if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), R = rnd(theme.length * 977 + 13);
  const [top, hor] = SKY[theme] || SKY.coast, gr = g.createLinearGradient(0, 0, 0, h * 0.7); gr.addColorStop(0, top); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.lineJoin = "round"; g.lineWidth = Math.max(2, w / 300); g.strokeStyle = INK;
  // el sol
  const low = theme === "canyon" || theme === "savanna", sunY = low ? h * 0.55 : h * 0.22, sunX = low ? w * 0.68 : w * 0.8;
  g.fillStyle = low ? "#ffd27a" : "#fff6d0"; g.beginPath(); g.arc(sunX, sunY, h * 0.08, 0, 7); g.fill();
  // nubes
  g.fillStyle = theme === "canyon" ? "#ffc8a8" : "#ffffff";
  for (let k = 0; k < 4; k++) { const x = R() * w, y = h * (0.1 + R() * 0.2), s = h * (0.05 + R() * 0.04); g.beginPath(); for (let q = 0; q < 5; q++) g.arc(x + q * s * 0.9, y - Math.sin(q / 4 * Math.PI) * s * 0.6, s, 0, 7); g.fill(); }
  const ridge = (y0, amp, col, flat = false, seed = 1) => {
    const r = rnd(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    let y = y0; for (let x = 0; x <= w; x += w / 40) { y = flat ? (r() < 0.25 ? y0 - amp * r() : y) : y0 - amp * (0.4 + 0.6 * Math.abs(Math.sin(x / w * 7 + seed) * Math.cos(x / w * 3 + seed * 2))); g.lineTo(x, y); if (flat) g.lineTo(x + w / 40, y); }
    g.lineTo(w, h); g.closePath(); g.fill(); g.stroke();
  };
  if (theme === "coast") {
    ridge(h * 0.5, h * 0.2, "#8fb0a0", false, 3); ridge(h * 0.6, h * 0.16, "#6f8f6a", false, 7);
    g.fillStyle = "#2a7fae"; g.fillRect(0, h * 0.72, w, h * 0.28); g.strokeRect(-5, h * 0.72, w + 10, h);
    g.fillStyle = "#e9dcae"; g.beginPath(); g.moveTo(0, h * 0.72); g.quadraticCurveTo(w * 0.4, h * 0.78, w, h * 0.7); g.lineTo(w, h * 0.66); g.lineTo(0, h * 0.68); g.fill();
    for (let k = 0; k < 9; k++) { const x = w * (0.08 + k * 0.07), y = h * (0.58 - (k % 3) * 0.035), s = h * 0.07; g.fillStyle = "#f5f2ea"; g.fillRect(x, y, s * 1.2, s); g.strokeRect(x, y, s * 1.2, s); g.fillStyle = "#b0563d"; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + s * 0.6, y - s * 0.55); g.lineTo(x + s * 1.2 + 4, y); g.closePath(); g.fill(); g.stroke(); }
    const lx = w * 0.88, ly = h * 0.4; g.fillStyle = "#f5f2ea"; g.fillRect(lx, ly, w * 0.025, h * 0.2); g.strokeRect(lx, ly, w * 0.025, h * 0.2); g.fillStyle = "#d94a3a"; g.fillRect(lx, ly + h * 0.06, w * 0.025, h * 0.04); g.fillRect(lx - 3, ly - h * 0.04, w * 0.025 + 6, h * 0.04); g.strokeRect(lx - 3, ly - h * 0.04, w * 0.025 + 6, h * 0.04);
    for (let k = 0; k < 3; k++) { const x = w * (0.3 + k * 0.18), y = h * 0.85; g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.1); g.lineTo(x + h * 0.06, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#d94a3a"; g.fillRect(x - h * 0.04, y, h * 0.12, h * 0.02); }
  } else if (theme === "forest") {
    ridge(h * 0.42, h * 0.25, "#a9bccb", false, 5); g.fillStyle = "#f4f6fa"; ridge(h * 0.52, h * 0.18, "#7f93a0", false, 9);
    g.fillStyle = "#76933f"; g.fillRect(0, h * 0.68, w, h); g.strokeRect(-5, h * 0.68, w + 10, h);
    g.fillStyle = "#3d6f7a"; g.beginPath(); g.ellipse(w * 0.55, h * 0.82, w * 0.25, h * 0.07, 0, 0, 7); g.fill(); g.stroke();
    const leaf = ["#d9541e", "#e8892a", "#f0b42c", "#b8321c", "#c96a28"];
    for (let k = 0; k < 16; k++) { const x = R() * w, y = h * (0.62 + R() * 0.12), s = h * (0.05 + R() * 0.04); g.fillStyle = "#6a4a30"; g.fillRect(x - 3, y, 6, s * 1.2); g.fillStyle = leaf[k % 5]; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#8a5a3a"; g.fillRect(w * 0.12, h * 0.6, h * 0.12, h * 0.09); g.strokeRect(w * 0.12, h * 0.6, h * 0.12, h * 0.09); g.fillStyle = "#5a3a2a"; g.beginPath(); g.moveTo(w * 0.12 - 5, h * 0.6); g.lineTo(w * 0.12 + h * 0.06, h * 0.54); g.lineTo(w * 0.12 + h * 0.12 + 5, h * 0.6); g.fill(); g.stroke();
  } else if (theme === "city") {
    const cols = ["#f2e6d0", "#e8d9c4", "#dfe6ee", "#f0dcd0", "#d8e2d8"];
    for (let L = 0; L < 2; L++) for (let x = -10; x < w; x += w * (0.05 + R() * 0.05)) {
      const bw = w * (0.05 + R() * 0.05), bh = h * (L ? 0.25 + R() * 0.25 : 0.4 + R() * 0.25), y = h * 0.72 - bh;
      g.fillStyle = L ? cols[Math.floor(R() * 5)] : "#9ab2c6"; g.fillRect(x, y, bw, bh); g.strokeRect(x, y, bw, bh);
      if (L) { g.fillStyle = "#3d5f80"; for (let yy = y + 8; yy < y + bh - 14; yy += 16) for (let xx = x + 6; xx < x + bw - 10; xx += 14) g.fillRect(xx, yy, 7, 9); }
    }
    g.fillStyle = "#cfcac1"; g.fillRect(0, h * 0.72, w, h); g.strokeRect(-5, h * 0.72, w + 10, h);
    g.strokeStyle = INK; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, h * (0.3 + k * 0.03)); g.quadraticCurveTo(w / 2, h * (0.4 + k * 0.03), w, h * (0.3 + k * 0.03)); g.stroke(); }
  } else if (theme === "snow") {
    ridge(h * 0.4, h * 0.28, "#c0d0e2", false, 6); ridge(h * 0.55, h * 0.2, "#e8f0f8", false, 11);
    g.fillStyle = "#f4f8fb"; g.fillRect(0, h * 0.7, w, h); g.strokeRect(-5, h * 0.7, w + 10, h);
    for (let k = 0; k < 14; k++) { const x = R() * w, y = h * (0.6 + R() * 0.15), s = h * (0.08 + R() * 0.05); g.fillStyle = k % 3 ? "#2f5a40" : "#d6e2ea"; g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.6, y); g.lineTo(x - s * 0.6, y); g.closePath(); g.fill(); g.stroke(); }
    for (let k = 0; k < 3; k++) { const x = w * (0.2 + k * 0.25), y = h * 0.66, s = h * 0.09; g.fillStyle = "#8a5a3a"; g.fillRect(x, y - s, s * 1.4, s); g.strokeRect(x, y - s, s * 1.4, s); g.fillStyle = "#f4f8fb"; g.beginPath(); g.moveTo(x - 6, y - s); g.lineTo(x + s * 0.7, y - s * 1.7); g.lineTo(x + s * 1.4 + 6, y - s); g.closePath(); g.fill(); g.stroke(); }
  } else if (theme === "tropic") {
    g.fillStyle = "#8a7a6a"; g.beginPath(); g.moveTo(w * 0.05, h * 0.68); g.lineTo(w * 0.28, h * 0.22); g.lineTo(w * 0.34, h * 0.24); g.lineTo(w * 0.58, h * 0.68); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(150,145,140,0.85)"; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(w * (0.31 + k * 0.03), h * (0.17 - k * 0.04), h * (0.04 + k * 0.015), 0, 7); g.fill(); }
    g.fillStyle = "#20b0c0"; g.fillRect(0, h * 0.74, w, h); g.strokeRect(-5, h * 0.74, w + 10, h);
    g.fillStyle = "#e8d7a2"; g.beginPath(); g.moveTo(0, h * 0.74); g.quadraticCurveTo(w * 0.5, h * 0.84, w, h * 0.72); g.lineTo(w, h * 0.66); g.lineTo(0, h * 0.68); g.fill();
    for (let k = 0; k < 6; k++) { const x = w * (0.55 + k * 0.08), y = h * 0.72, s = h * 0.18; g.strokeStyle = "#7a5c3c"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - s * 0.6, x + 4, y - s); g.stroke(); g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300); g.fillStyle = "#3f8a2c"; for (let q = 0; q < 5; q++) { g.beginPath(); g.ellipse(x + 4 + Math.cos(q * 1.3) * s * 0.25, y - s + Math.sin(q * 1.3) * s * 0.1, s * 0.3, s * 0.08, q * 1.3, 0, 7); g.fill(); g.stroke(); } }
  } else if (theme === "park") {
    ridge(h * 0.6, h * 0.12, "#8fb0a0", false, 3);
    g.fillStyle = "#7cc04a"; g.fillRect(0, h * 0.7, w, h); g.strokeRect(-5, h * 0.7, w + 10, h);
    const cx = w * 0.25, cy = h * 0.4, r = h * 0.28; g.strokeStyle = "#e8405a"; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.strokeStyle = "#f4f2ea"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); g.fillStyle = ["#e8405a", "#3fa0d8", "#f2c230"][k % 3]; g.fillRect(cx + Math.cos(a) * r - 8, cy + Math.sin(a) * r, 16, 14); }
    g.strokeStyle = "#e8405a"; g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.5, h * 0.66); for (let x = 0; x <= 1; x += 0.02) g.lineTo(w * (0.5 + x * 0.5), h * (0.5 - Math.sin(x * 9) * 0.15 - Math.sin(x * 3) * 0.08)); g.stroke();
    for (let k = 0; k < 5; k++) { const x = w * (0.08 + k * 0.2), y = h * 0.72; g.fillStyle = ["#e8405a", "#f2c230", "#3fa0d8"][k % 3]; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x, y - 40); g.lineTo(x + 30, y); g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300); g.stroke(); }
  } else if (theme === "port") {
    g.fillStyle = "#2f5a70"; g.fillRect(0, h * 0.7, w, h); g.strokeRect(-5, h * 0.7, w + 10, h);
    g.fillStyle = "#b8b4ac"; g.fillRect(0, h * 0.64, w * 0.7, h * 0.08); g.strokeRect(-5, h * 0.64, w * 0.7, h * 0.08);
    const CC = ["#c0392b", "#2f6fa8", "#e8892a", "#3a8a4a", "#8e5bc4"];
    for (let k = 0; k < 16; k++) { const x = w * 0.02 + (k % 8) * w * 0.07, y = h * (0.64 - (Math.floor(k / 8) + 1) * 0.07); g.fillStyle = CC[k % 5]; g.fillRect(x, y, w * 0.065, h * 0.065); g.strokeRect(x, y, w * 0.065, h * 0.065); }
    for (let k = 0; k < 2; k++) { const x = w * (0.62 + k * 0.16); g.strokeStyle = "#e8892a"; g.lineWidth = 6; g.beginPath(); g.moveTo(x, h * 0.66); g.lineTo(x, h * 0.2); g.lineTo(x + w * 0.14, h * 0.2); g.stroke(); g.beginPath(); g.moveTo(x + w * 0.04, h * 0.66); g.lineTo(x + w * 0.04, h * 0.2); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300);
    g.fillStyle = "#2b3a4a"; g.fillRect(w * 0.55, h * 0.74, w * 0.42, h * 0.08); g.strokeRect(w * 0.55, h * 0.74, w * 0.42, h * 0.08); g.fillStyle = "#f2f2f2"; g.fillRect(w * 0.58, h * 0.64, w * 0.06, h * 0.1); g.strokeRect(w * 0.58, h * 0.64, w * 0.06, h * 0.1);
  } else if (theme === "japan") {   // cerezos, pagoda y un estanque con puente rojo
    ridge(h * 0.5, h * 0.2, "#a89ab8", false, 5);
    g.fillStyle = "#88aa58"; g.fillRect(0, h * 0.7, w, h); g.strokeRect(-5, h * 0.7, w + 10, h);
    g.fillStyle = "#6ab0c8"; g.beginPath(); g.ellipse(w * 0.62, h * 0.84, w * 0.2, h * 0.07, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = "#c0392b"; g.lineWidth = 6; g.beginPath(); g.arc(w * 0.62, h * 0.9, w * 0.08, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300);
    for (let k = 0; k < 4; k++) { const x = w * 0.2, y = h * (0.66 - k * 0.11), s = w * (0.12 - k * 0.018); g.fillStyle = "#c0392b"; g.fillRect(x - s * 0.35, y - h * 0.06, s * 0.7, h * 0.06); g.fillStyle = "#3a2a2a"; g.beginPath(); g.moveTo(x - s * 0.6, y - h * 0.06); g.lineTo(x + s * 0.6, y - h * 0.06); g.lineTo(x + s * 0.3, y - h * 0.1); g.lineTo(x - s * 0.3, y - h * 0.1); g.closePath(); g.fill(); g.stroke(); }
    for (let k = 0; k < 6; k++) { const x = w * (0.35 + R() * 0.6), y = h * (0.68 + R() * 0.06), s = h * (0.07 + R() * 0.04); g.fillStyle = "#6a4a3a"; g.fillRect(x - 3, y - s, 6, s); g.fillStyle = ["#f6c0d8", "#f8d0e2", "#eeaacb"][k % 3]; g.beginPath(); for (let q = 0; q < 4; q++) g.arc(x + (q - 1.5) * s * 0.4, y - s - Math.sin(q) * s * 0.2, s * 0.45, 0, 7); g.fill(); }
  } else if (theme === "canals") {   // casas de colores, el canal con una góndola y un campanario
    g.fillStyle = "#c9b79a"; g.fillRect(0, h * 0.66, w, h); g.strokeRect(-5, h * 0.66, w + 10, h);
    const CC = ["#e8a87a", "#d8705a", "#f2d088", "#c8a0b8", "#e8c4a0"];
    for (let k = 0; k < 9; k++) { const x = k * w * 0.11, hh = h * (0.18 + R() * 0.14); g.fillStyle = CC[k % 5]; g.fillRect(x, h * 0.66 - hh, w * 0.1, hh); g.strokeRect(x, h * 0.66 - hh, w * 0.1, hh); g.fillStyle = "#3a4a5a"; for (let q = 0; q < 2; q++) g.fillRect(x + w * (0.02 + q * 0.04), h * 0.66 - hh * 0.7, w * 0.02, hh * 0.2); }
    g.fillStyle = "#c8a878"; g.fillRect(w * 0.7, h * 0.15, w * 0.05, h * 0.5); g.strokeRect(w * 0.7, h * 0.15, w * 0.05, h * 0.5); g.beginPath(); g.moveTo(w * 0.69, h * 0.15); g.lineTo(w * 0.725, h * 0.05); g.lineTo(w * 0.76, h * 0.15); g.fill(); g.stroke();
    g.fillStyle = "#3a8aa0"; g.fillRect(0, h * 0.76, w, h * 0.12); g.strokeRect(-5, h * 0.76, w + 10, h * 0.12);
    g.fillStyle = "#1c1c1e"; g.beginPath(); g.moveTo(w * 0.3, h * 0.8); g.quadraticCurveTo(w * 0.4, h * 0.85, w * 0.5, h * 0.79); g.lineTo(w * 0.52, h * 0.77); g.quadraticCurveTo(w * 0.4, h * 0.82, w * 0.28, h * 0.78); g.closePath(); g.fill();
  } else if (theme === "jungle") {   // templo de piedra con musgo entre la selva y una cascada
    ridge(h * 0.45, h * 0.25, "#4f7a5a", false, 7);
    g.fillStyle = "#3f8a34"; g.fillRect(0, h * 0.68, w, h); g.strokeRect(-5, h * 0.68, w + 10, h);
    for (let k = 0; k < 5; k++) { const ww = w * (0.3 - k * 0.05), y = h * (0.68 - k * 0.07); g.fillStyle = k % 2 ? "#9a9a80" : "#8a8a70"; g.fillRect(w * 0.5 - ww / 2, y - h * 0.07, ww, h * 0.07); g.strokeRect(w * 0.5 - ww / 2, y - h * 0.07, ww, h * 0.07); }
    g.fillStyle = "#5aa040"; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(w * (0.4 + R() * 0.2), h * (0.4 + R() * 0.25), h * 0.025, 0, 7); g.fill(); }
    g.fillStyle = "#cfeef4"; g.fillRect(w * 0.82, h * 0.25, w * 0.04, h * 0.45); g.strokeRect(w * 0.82, h * 0.25, w * 0.04, h * 0.45);
    for (let k = 0; k < 8; k++) { const x = R() * w, y = h * (0.7 + R() * 0.1), s = h * 0.12; g.fillStyle = "#2f6a2c"; g.beginPath(); g.arc(x, y - s, s * 0.6, 0, 7); g.fill(); g.stroke(); }
  } else if (theme === "vineyard") {   // colinas con filas de viñas, cipreses y una casa de piedra
    ridge(h * 0.5, h * 0.15, "#aaa078", false, 9); ridge(h * 0.58, h * 0.12, "#b8a060", false, 12);
    g.fillStyle = "#a8a060"; g.fillRect(0, h * 0.68, w, h); g.strokeRect(-5, h * 0.68, w + 10, h);
    g.strokeStyle = "#5a7a2c"; g.lineWidth = 4; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(w * 0.05 + k * w * 0.05, h * 0.98); g.lineTo(w * 0.4 + k * w * 0.02, h * 0.7); g.stroke(); } g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300);
    for (let k = 0; k < 5; k++) { const x = w * (0.55 + k * 0.08), y = h * 0.7, s = h * 0.22; g.fillStyle = "#2f5a30"; g.beginPath(); g.ellipse(x, y - s / 2, s * 0.12, s / 2, 0, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#d8c8a8"; g.fillRect(w * 0.15, h * 0.52, w * 0.14, h * 0.12); g.strokeRect(w * 0.15, h * 0.52, w * 0.14, h * 0.12); g.fillStyle = "#c0603a"; g.beginPath(); g.moveTo(w * 0.14, h * 0.52); g.lineTo(w * 0.22, h * 0.45); g.lineTo(w * 0.3, h * 0.52); g.fill(); g.stroke();
  } else if (theme === "mountain") {   // picos nevados, prado con vacas y una carretera en zigzag
    ridge(h * 0.35, h * 0.3, "#8a9aaa", false, 13); ridge(h * 0.5, h * 0.22, "#a8b8c8", false, 17);
    for (const x of [0.2, 0.55, 0.85]) { g.fillStyle = "#f4f8fb"; g.beginPath(); g.moveTo(w * x - w * 0.06, h * 0.3); g.lineTo(w * x, h * 0.12); g.lineTo(w * x + w * 0.06, h * 0.3); g.closePath(); g.fill(); }
    g.fillStyle = "#7aa048"; g.fillRect(0, h * 0.68, w, h); g.strokeRect(-5, h * 0.68, w + 10, h);
    for (let k = 0; k < 4; k++) { const x = w * (0.2 + k * 0.17), y = h * (0.8 + R() * 0.08); g.fillStyle = "#f4f2ea"; g.beginPath(); g.ellipse(x, y, w * 0.03, h * 0.025, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#3a2a20"; g.beginPath(); g.arc(x - w * 0.01, y - h * 0.005, h * 0.012, 0, 7); g.fill(); }
  } else if (theme === "savanna") {   // acacias, una jirafa y el sol enorme al fondo
    g.fillStyle = "#c9a050"; g.fillRect(0, h * 0.7, w, h); g.strokeRect(-5, h * 0.7, w + 10, h);
    for (let k = 0; k < 4; k++) { const x = w * (0.1 + k * 0.25 + R() * 0.05), y = h * 0.7; g.strokeStyle = "#5a3a20"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - h * 0.18); g.stroke(); g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300); g.fillStyle = "#4a6a2a"; g.beginPath(); g.ellipse(x + 6, y - h * 0.2, w * 0.07, h * 0.035, 0, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#e8b048"; const gx = w * 0.45, gy = h * 0.7; g.fillRect(gx, gy - h * 0.1, w * 0.05, h * 0.05); g.fillRect(gx + w * 0.04, gy - h * 0.26, w * 0.012, h * 0.17); g.fillRect(gx + w * 0.035, gy - h * 0.28, w * 0.025, h * 0.03); g.fillRect(gx, gy - h * 0.06, 4, h * 0.06); g.fillRect(gx + w * 0.045, gy - h * 0.06, 4, h * 0.06);
  } else if (theme === "fjord") {   // agua entre acantilados, casas de colores y una cascada
    ridge(h * 0.3, h * 0.35, "#6a7a8a", false, 19);
    g.fillStyle = "#4f7a3a"; g.beginPath(); g.moveTo(0, h * 0.25); g.lineTo(w * 0.3, h * 0.35); g.lineTo(w * 0.35, h * 0.75); g.lineTo(0, h * 0.75); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(w, h * 0.22); g.lineTo(w * 0.72, h * 0.3); g.lineTo(w * 0.66, h * 0.75); g.lineTo(w, h * 0.75); g.fill(); g.stroke();
    g.fillStyle = "#2f6a8a"; g.fillRect(0, h * 0.75, w, h); g.strokeRect(-5, h * 0.75, w + 10, h);
    g.fillStyle = "#dff2f8"; g.fillRect(w * 0.74, h * 0.32, w * 0.025, h * 0.43);
    const CC = ["#c0392b", "#f2c230", "#2f6fa8", "#f4f2ea"]; for (let k = 0; k < 5; k++) { const x = w * (0.03 + k * 0.055), y = h * 0.74; g.fillStyle = CC[k % 4]; g.fillRect(x, y - h * 0.08, w * 0.045, h * 0.08); g.strokeRect(x, y - h * 0.08, w * 0.045, h * 0.08); }
  } else if (theme === "desert") {   // dunas, pirámides y un oasis con palmeras
    for (const [x, s] of [[0.25, 0.22], [0.45, 0.3], [0.62, 0.18]]) { g.fillStyle = "#e2bc80"; g.beginPath(); g.moveTo(w * (x - s * 0.6), h * 0.68); g.lineTo(w * x, h * (0.68 - s * 1.2)); g.lineTo(w * (x + s * 0.6), h * 0.68); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#c8a068"; g.beginPath(); g.moveTo(w * x, h * (0.68 - s * 1.2)); g.lineTo(w * (x + s * 0.6), h * 0.68); g.lineTo(w * (x + s * 0.15), h * 0.68); g.closePath(); g.fill(); }
    g.fillStyle = "#f0d098"; g.beginPath(); g.moveTo(0, h * 0.7); for (let x = 0; x <= w; x += w / 20) g.lineTo(x, h * (0.7 + Math.sin(x / w * 9) * 0.03)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.stroke();
    g.fillStyle = "#3a8aa0"; g.beginPath(); g.ellipse(w * 0.85, h * 0.86, w * 0.1, h * 0.04, 0, 0, 7); g.fill(); g.stroke();
    for (let k = 0; k < 3; k++) { const x = w * (0.78 + k * 0.06), y = h * 0.84; g.strokeStyle = "#7a5c3c"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - h * 0.1, x + 3, y - h * 0.18); g.stroke(); g.strokeStyle = INK; g.lineWidth = Math.max(2, w / 300); g.fillStyle = "#4f9a3a"; g.beginPath(); g.arc(x + 3, y - h * 0.18, h * 0.04, 0, 7); g.fill(); }
  } else {
    ridge(h * 0.55, h * 0.18, "#dea08a", true, 4); ridge(h * 0.62, h * 0.22, "#c0705a", true, 8);
    g.fillStyle = "#d99a5e"; g.fillRect(0, h * 0.7, w, h); g.strokeRect(-5, h * 0.7, w + 10, h);
    for (let k = 0; k < 7; k++) { const x = R() * w, y = h * (0.72 + R() * 0.15), s = h * (0.06 + R() * 0.05); g.fillStyle = "#4f7a3a"; g.fillRect(x - s * 0.12, y - s, s * 0.24, s); g.strokeRect(x - s * 0.12, y - s, s * 0.24, s); g.fillRect(x - s * 0.4, y - s * 0.7, s * 0.2, s * 0.35); g.strokeRect(x - s * 0.4, y - s * 0.7, s * 0.2, s * 0.35); }
    // el puente del tren
    g.strokeStyle = "#6e4a2e"; g.lineWidth = 3; for (let x = w * 0.05; x < w * 0.5; x += w * 0.03) { g.beginPath(); g.moveTo(x, h * 0.48); g.lineTo(x, h * 0.62); g.stroke(); }
    g.fillStyle = "#6e4a2e"; g.fillRect(w * 0.04, h * 0.47, w * 0.47, h * 0.02); g.fillStyle = "#8a2a22"; g.fillRect(w * 0.3, h * 0.43, w * 0.06, h * 0.04);
  }
  cache.set(key, c);
  return c;
}

/** Recorre las piezas en el plano: puntos [x, z] y dónde están los saltos y los túneles */
function trace(def) {
  let x = def.start ? def.start[0] : 0, z = def.start ? def.start[1] : 0, h = def.start ? def.start[2] || 0 : 0;
  const pts = [[x, z]], marks = [], covered = new Set((def.covers || []).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k)));
  def.pieces.forEach(([t, n0, o], pc) => {
    const n = n0 || 1;
    if (t === "S" || t === "J") {
      const L = n * B, x0 = x, z0 = z;
      for (let k = 1; k <= 6; k++) pts.push([x + Math.cos(h) * L * k / 6, z + Math.sin(h) * L * k / 6]);
      x += Math.cos(h) * L; z += Math.sin(h) * L;
      if (t === "J") marks.push(["J", (x0 + x) / 2, (z0 + z) / 2]);
      if (covered.has(pc)) marks.push(["T", x0, z0, x, z]);
    } else {
      const { r, sg, a: A } = pieceGeom([t, n0, o]), cx = x - Math.sin(h) * r * sg, cz = z + Math.cos(h) * r * sg;
      for (let k = 1; k <= 12; k++) { const a = h + sg * A * k / 12; pts.push([cx + Math.sin(a) * r * sg, cz - Math.cos(a) * r * sg]); }
      h += sg * A; x = pts[pts.length - 1][0]; z = pts[pts.length - 1][1];
    }
  });
  return { pts, marks };
}

/** El plano del circuito (con la salida, los saltos y los túneles) */
export function plan(def, size = 160, color = "#ffffff") {
  const key = "plan:" + def.id + size + color; if (cache.has(key)) return cache.get(key);
  const { pts, marks } = trace(def);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const pad = size * 0.1, k = (size - 2 * pad) / Math.max(x1 - x0, z1 - z0), ox = (size - (x1 - x0) * k) / 2, oz = (size - (z1 - z0) * k) / 2, P = (x, z) => [ox + (x - x0) * k, oz + (z - z0) * k];
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"); g.lineCap = g.lineJoin = "round";
  for (const [lw, col] of [[size * 0.07, INK], [size * 0.035, color]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); if (!def.open) g.closePath(); g.stroke(); }
  for (const m of marks) {
    if (m[0] === "T") { const [a, b] = P(m[1], m[2]), [c2, d] = P(m[3], m[4]); g.strokeStyle = "#7a7a82"; g.lineWidth = size * 0.05; g.setLineDash([size * 0.03, size * 0.02]); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); g.setLineDash([]); }
    else { const [a, b] = P(m[1], m[2]); g.fillStyle = "#f2c230"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(a, b - size * 0.05); g.lineTo(a + size * 0.045, b + size * 0.03); g.lineTo(a - size * 0.045, b + size * 0.03); g.closePath(); g.fill(); g.stroke(); }
  }
  // la salida: una banderita a cuadros
  const [sx, sz] = P(pts[0][0], pts[0][1]); g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(sx, sz, size * 0.045, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(sx, sz, size * 0.02, 0, 7); g.fill();
  if (def.open) {   // la meta: una banderita a cuadros
    const [fx, fz] = P(...pts[pts.length - 1]), q = size * 0.026; g.fillStyle = INK; g.fillRect(fx - q * 2.3, fz - q * 2.3, q * 4.6, q * 4.6);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { g.fillStyle = (a + b) % 2 ? "#fff" : INK; g.fillRect(fx - q * 2 + a * q, fz - q * 2 + b * q, q, q); }
  }
  cache.set(key, c); return c;
}

/** La ficha: longitud de una vuelta (m), curvas, saltos y túneles */
export function facts(def) {
  let len = 0, curves = 0, jumps = 0, prev = "";
  for (const p of def.pieces) { len += pieceGeom(p).L; if ("LR".includes(p[0]) && p[0] !== prev) curves++; if (p[0] === "J") jumps++; prev = p[0]; }   // dos arcos seguidos hacia el mismo lado son una sola curva (de radio cambiante)
  if (def.open) len -= (def.open.pre || 0) + (def.open.post || 0);
  return { len, curves, jumps, tunnels: (def.covers || []).length };
}

/** La postal: el paisaje con un marco blanco, el nombre escrito y un sello */
export function postcard(def, name, w = 480, h = 270) {
  const shot = SHOTS.get(def.id), key = "pc:" + def.id + name + w + (shot ? "s" : ""); if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, w, h);
  const m = w * 0.03; g.drawImage(shot || backdrop(def.theme), m, m, w - 2 * m, h - 2 * m);
  if (shot) { const gr = g.createLinearGradient(0, h * 0.55, 0, h); gr.addColorStop(0, "rgba(20,16,28,0)"); gr.addColorStop(1, "rgba(20,16,28,0.55)"); g.fillStyle = gr; g.fillRect(m, m, w - 2 * m, h - 2 * m); }
  g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(m, m, w - 2 * m, h - 2 * m);
  // el nombre, en letras gordas con sombra (como las postales antiguas)
  g.font = `900 ${Math.round(h * 0.15)}px system-ui, sans-serif`; g.textAlign = "left"; g.textBaseline = "bottom";
  g.lineWidth = h * 0.035; g.strokeStyle = INK; g.strokeText(name, m * 2.2, h - m * 2, w * 0.7);
  g.fillStyle = "#ffffff"; g.fillText(name, m * 2.2, h - m * 2, w * 0.7);
  // el sello con el plano
  const sw = h * 0.36, sx = w - m * 2 - sw, sy = m * 2;
  g.fillStyle = "#fbf8f0"; g.fillRect(sx, sy, sw, sw); g.strokeStyle = INK; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(sx, sy, sw, sw); g.setLineDash([]);
  g.fillStyle = { coast: "#2f7fbf", forest: "#3a7a3a", city: "#8e5bc4", canyon: "#c0602f", snow: "#2a6ab0", tropic: "#e0702a", park: "#d8338a", port: "#3a4a5a", japan: "#c0392b", canals: "#8e5bc4", jungle: "#3a8a3a", vineyard: "#8a3a5a", mountain: "#2f7fbf", savanna: "#d07a2a", fjord: "#2a6ab0", desert: "#c0602f" }[def.theme] || "#2f7fbf"; g.fillRect(sx + 4, sy + 4, sw - 8, sw - 8);
  g.drawImage(plan(def, 160), sx + 6, sy + 6, sw - 12, sw - 12);
  cache.set(key, c); return c;
}
