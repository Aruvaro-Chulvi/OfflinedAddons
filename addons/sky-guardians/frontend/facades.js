/* ═══════════════════════════════════════════════════════════════════════════
   🏢 Arcade Flow Sky Defender — las fachadas, los tejados y los carteles, dibujados en lienzos
   Cada estilo es una capa de una textura en pila (sampler2DArray): 4×4 celdas de una ventana, en claro (el color lo pone cada
   edificio) y, en el alfa, el cristal: lo que no se tiñe y lo que se enciende de noche, ventana a ventana.
   ═══════════════════════════════════════════════════════════════════════════ */
import { rng } from "./toon.js";

// Capas. SHOP: la planta baja (4 tiras de escaparates) · ROOF: azotea · TILE: tejado
export const STYLE = { stone: 0, glass: 1, brick: 2, med: 3, ribbon: 4, deco: 5, balcony: 6, panels: 7, SHOP: 8, ROOF: 9, TILE: 10 };
const N = 512, Q = 128, LAYERS = 11;

export function facadeArray(THREE) {
  const px = new Uint8Array(N * N * 4 * LAYERS);
  for (const [name, L] of Object.entries(STYLE)) {
    const c = document.createElement("canvas"), e = document.createElement("canvas"); c.width = c.height = e.width = e.height = N;
    const o = { willReadFrequently: true }, g = c.getContext("2d", o), q = e.getContext("2d", o), r = rng(L * 77 + 5);
    g.fillStyle = "#fff"; g.fillRect(0, 0, N, N); q.fillStyle = "#000"; q.fillRect(0, 0, N, N);
    draw(name, g, q, r);
    const a = g.getImageData(0, 0, N, N).data, b = q.getImageData(0, 0, N, N).data, at = N * N * 4 * L;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // del revés: la fila 0 de la textura es la de abajo
      const i = (y * N + x) * 4, j = at + ((N - 1 - y) * N + x) * 4;
      px[j] = a[i]; px[j + 1] = a[i + 1]; px[j + 2] = a[i + 2]; px[j + 3] = b[i];
    }
  }
  const t = new THREE.DataArrayTexture(px, N, N, LAYERS);
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

const GLASS = ["#3d5878", "#466688", "#35506e", "#557898", "#4a6f8e"], pick = (r, a) => a[(r() * a.length) | 0];
function draw(kind, g, q, r) {
  const F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, dark = a => `rgba(48,34,66,${a})`;
  const pane = (x, y, w, h, extra = true) => {   // un cristal, con su reflejo y a veces cortina, estor o planta
    F(pick(r, GLASS), x, y, w, h); q.fillStyle = "#fff"; q.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = "rgba(200,235,255,.42)"; g.beginPath(); g.moveTo(x, y + h * 0.6); g.lineTo(x + w * 0.7, y); g.lineTo(x + w, y); g.lineTo(x, y + h * 0.95); g.fill();
    const t = extra ? r() : 1;
    if (t < 0.18) F("rgba(255,244,222,.85)", x, y, w, h * (0.25 + 0.4 * r()));                                       // estor
    else if (t < 0.36) { F("rgba(255,236,214,.85)", x, y, w * 0.2, h); F("rgba(255,236,214,.85)", x + w * 0.8, y, w * 0.2, h); }   // cortinas
    else if (t < 0.44) { g.fillStyle = "#3f7a48"; g.beginPath(); g.arc(x + w * 0.5, y + h * 0.9, w * 0.2, 0, 7); g.fill(); }
    F(dark(0.35), x, y, w, 4); g.restore();
  };
  const frame = (x, y, w, h, o = "#fffaf0") => { F(dark(0.3), x - 6, y - 4, w + 14, h + 14); F(o, x - 6, y - 7, w + 12, h + 13); };
  const each = f => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) f(i * Q, j * Q, i, j); };
  if (kind === "stone") each((x, y, i, j) => {
    F(dark(0.05), x, y, Q, 3); if ((i + j) & 1) F(dark(0.035), x, y, Q, Q);
    frame(x + 30, y + 24, 68, 78); pane(x + 30, y + 24, 68, 78); F("#fffaf0", x + 61, y + 24, 6, 78); F("#fffaf0", x + 30, y + 50, 68, 5);
    F("#fffaf0", x + 18, y + 12, 92, 8); F(dark(0.28), x + 18, y + 20, 92, 4);                                       // dintel
    F("#fffaf0", x + 20, y + 106, 88, 8); F(dark(0.3), x + 20, y + 114, 88, 5);                                       // alféizar
    if (r() < 0.3) { F("#8a5a44", x + 30, y + 95, 68, 12); for (let k = 0; k < 7; k++) { g.fillStyle = pick(r, ["#5a9a4a", "#f2b63a", "#e889a8", "#6fae4a"]); g.beginPath(); g.arc(x + 35 + k * 10, y + 94, 7, 0, 7); g.fill(); } }
    else if (r() < 0.25) { F("#e4e2da", x + 40, y + 78, 48, 26); F(dark(0.4), x + 44, y + 83, 40, 3); F(dark(0.4), x + 44, y + 90, 40, 3); F(dark(0.25), x + 40, y + 104, 48, 4); }   // aire acondicionado
  });
  if (kind === "glass") each((x, y, i, j) => {
    pane(x + 5, y + 8, 56, 92, r() < 0.4); pane(x + 67, y + 8, 56, 92, r() < 0.4);
    F(dark(0.14), x, y + 104, Q, 24); F("#fff", x, y + 102, Q, 5); F(dark(0.22), x, y + 124, Q, 4);
  });
  if (kind === "brick") {
    for (let y = 0; y < N; y += 16) for (let x = (y / 16 & 1) * 16 - 16; x < N; x += 32) if (r() < 0.5) F(dark(0.05 + 0.09 * r()), x + 1, y + 1, 30, 14); else F("rgba(255,240,220,.1)", x + 1, y + 1, 30, 14);
    each((x, y, i, j) => {
      F("#fff6e4", x + 26, y + 12, 76, 12); F(dark(0.25), x + 26, y + 24, 76, 4);
      frame(x + 34, y + 30, 60, 72); pane(x + 34, y + 30, 60, 72); F("#fffaf0", x + 34, y + 64, 60, 6); F("#fff6e4", x + 24, y + 106, 80, 8); F(dark(0.3), x + 24, y + 114, 80, 5);
      if (i === 1) {   // la escalera de incendios
        F("#2f3a4c", x + 8, y + 104, 112, 6); F("#2f3a4c", x + 8, y + 76, 112, 4); for (let k = 0; k < 10; k++) F("#2f3a4c", x + 8 + k * 12, y + 78, 3, 28);
        g.strokeStyle = "#2f3a4c"; g.lineWidth = 6; g.beginPath(); if (j & 1) { g.moveTo(x + 14, y + 104); g.lineTo(x + 100, y - 24); } else { g.moveTo(x + 114, y + 104); g.lineTo(x + 28, y - 24); } g.stroke();
      }
    });
  }
  if (kind === "med") each((x, y, i, j) => {
    frame(x + 42, y + 22, 44, 82); pane(x + 42, y + 22, 44, 82); F("#fffaf0", x + 62, y + 22, 5, 82);
    const s = pick(r, ["#3f8a8a", "#4a7ab0", "#5a8a4a", "#3f8a8a"]);
    for (const a of r() < 0.8 ? [14, 94] : [14, 60]) { F(dark(0.25), x + a + 2, y + 22, 24, 88); F(s, x + a, y + 18, 24, 88); for (let k = 0; k < 8; k++) F("rgba(0,0,0,.2)", x + a + 3, y + 24 + k * 10, 18, 4); }
    if ((i + j) % 3 === 0) { F(dark(0.3), x + 28, y + 112, 74, 6); F("#3a3f52", x + 28, y + 80, 74, 4); for (let k = 0; k < 9; k++) F("#3a3f52", x + 28 + k * 9, y + 82, 3, 28); F("#fff4e0", x + 26, y + 108, 78, 6); }
  });
  if (kind === "ribbon") each((x, y, i, j) => {
    F(dark(0.1), x, y + 84, Q, 44); pane(x, y + 20, 41, 64, r() < 0.7); pane(x + 44, y + 20, 40, 64, r() < 0.7); pane(x + 87, y + 20, 41, 64, r() < 0.7);
    F("#fffaf0", x, y + 14, Q, 6); F("#fffaf0", x, y + 84, Q, 8); F(dark(0.3), x, y + 92, Q, 5);
  });
  if (kind === "deco") each((x, y, i, j) => {
    F("rgba(255,250,235,.7)", x, y, 20, Q); F(dark(0.28), x + 20, y, 6, Q); F("rgba(255,250,235,.7)", x + 108, y, 20, Q); F(dark(0.12), x + 60, y, 8, Q);
    pane(x + 32, y + 14, 28, 76); pane(x + 72, y + 14, 28, 76); F(dark(0.22), x + 28, y + 94, 78, 30);
    g.fillStyle = "#e8b84a"; g.beginPath(); g.moveTo(x + 66, y + 98); g.lineTo(x + 84, y + 109); g.lineTo(x + 66, y + 120); g.lineTo(x + 48, y + 109); g.fill();
  });
  if (kind === "balcony") each((x, y, i, j) => {
    F(dark(0.22), x + 6, y, 116, 14); frame(x + 16, y + 20, 96, 84); pane(x + 16, y + 20, 46, 84); pane(x + 66, y + 20, 46, 84);
    F("#f7f0e4", x, y + 108, Q, 12); F(dark(0.35), x, y + 120, Q, 8);
    const s = pick(r, ["#fff6e4", "#e6b25a", "#6fb0b8", "#f0c8a0"]); F(s, x + 4, y + 76, 120, 32); for (let k = 0; k < 11; k++) F(dark(0.22), x + 9 + k * 11, y + 80, 4, 26); F("#fff", x + 2, y + 72, 124, 6);
    if (r() < 0.4) { let k = x + 16; while (k < x + 104) { const w = 12 + r() * 10; F(pick(r, ["#ffffff", "#7ab8e0", "#f2c84a", "#f09a6a", "#a8d08a"]), k, y + 58, w, 20 + r() * 12); k += w + 4; } }   // la colada
    if (r() < 0.4) { g.fillStyle = "#4f9a4a"; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + 88 + k * 8, y + 70 - (k & 1) * 6, 9, 0, 7); g.fill(); } }
  });
  if (kind === "panels") each((x, y, i, j) => {
    if (r() < 0.42) F(pick(r, ["#f0c060", "#6fb8c4", "#f29a68", "#9fc878", "#c8a8dc"]), x + 2, y + 2, Q - 4, Q - 4); else F(dark(0.05), x + 2, y + 2, Q - 4, Q - 4);
    const w = pick(r, [44, 60, 84]), a = r() < 0.5 ? 16 : Q - 16 - w; F(dark(0.3), x + a - 2, y + 24, w + 8, 82); F("#fffaf0", x + a - 5, y + 19, w + 10, 84); pane(x + a, y + 24, w, 74);
    F(dark(0.16), x, y, Q, 2); F(dark(0.16), x, y, 2, Q);
  });
  if (kind === "SHOP") for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * Q, y = j * Q, a = pick(r, ["#e08a3a", "#3f9a8a", "#4a7ac0", "#e8b83a", "#8a5ab0", "#4f9a4a", "#d8709a"]);
    F("#5a4a58", x, y, Q, Q); F("#fff6e4", x, y, Q, 24); F(a, x + 6, y + 4, 116, 17); F("#fffaf0", x + 22 + r() * 10, y + 9, 40 + r() * 40, 7);   // rótulo
    pane(x + 8, y + 50, i & 1 ? 112 : 66, 62, false); if (!(i & 1)) { F("#fff6e4", x + 80, y + 46, 42, 80); pane(x + 85, y + 52, 32, 70, false); F("#e8b84a", x + 88, y + 88, 4, 10); }
    for (let k = 0; k < 4; k++) { g.fillStyle = pick(r, ["#f2c84a", "#f09a6a", "#ffffff", "#9fd08a", "#e889a8"]); g.fillRect(x + 14 + k * (i & 1 ? 26 : 15), y + 92, 11, 18); }
    for (let k = 0; k < 8; k++) { g.fillStyle = k & 1 ? "#fffaf0" : a; g.beginPath(); g.moveTo(x + k * 16, y + 24); g.lineTo(x + k * 16 + 16, y + 24); g.lineTo(x + k * 16 + 16, y + 46); g.arc(x + k * 16 + 8, y + 46, 8, 0, Math.PI); g.fill(); } F(dark(0.25), x, y + 24, Q, 5);   // toldo
    F("#8a7a84", x, y + 118, Q, 10);
  }
  if (kind === "ROOF") {
    F(dark(0.06), 0, 0, N, N); for (let i = 0; i < 900; i++) F(r() < 0.5 ? dark(0.1) : "rgba(255,255,255,.3)", r() * N, r() * N, 3, 3);
    for (let k = 0; k < 4; k++) { F(dark(0.14), k * Q, 0, 3, N); F(dark(0.14), 0, k * Q, N, 3); }
    for (let k = 0; k < 7; k++) { const x = r() * 420, y = r() * 420, w = 40 + r() * 60, h = 26 + r() * 40; F(r() < 0.5 ? dark(0.12) : "rgba(255,255,255,.35)", x, y, w, h); }
    g.strokeStyle = dark(0.3); g.lineWidth = 6; g.beginPath(); g.moveTo(0, 300); g.lineTo(210, 300); g.lineTo(210, 120); g.lineTo(N, 120); g.stroke();
  }
  if (kind === "TILE") for (let j = 0; j < 16; j++) { F(dark(0.22), 0, j * 32 + 26, N, 6); for (let i = 0; i < 16; i++) { if (r() < 0.4) F(dark(0.08), i * 32 + (j & 1) * 16, j * 32, 32, 26); F(dark(0.16), i * 32 + (j & 1) * 16, j * 32, 3, 28); } }
}

// ── Carteles: marcas inventadas, las de Offlined Karts y alguna más. Nada de rojo: es el color de los enemigos ──
const ADS = [["#1f7ac0", "#fffaf0", "OFFLINED"], ["#1f9a8a", "#fff3c0", "BRISA"], ["#6a35b0", "#ffe04a", "FLOW FM"], ["#e0a020", "#5a2a18", "SOL & MAR"], ["#2f8a4a", "#fffaf0", "METRO"], ["#f07a2a", "#fffaf0", "KARTS"]];
const TALL = [["#1f7ac0", "FLOW"], ["#e0a020", "CINEMA"], ["#1f9a8a", "ARCADE"], ["#6a35b0", "未来都市"], ["#f07a2a", "HOTEL"], ["#2f8a4a", "SKY"], ["#d0608e", "MUSIC"], ["#3a4a8a", "JAZZ"]];
export const WIDE_N = ADS.length, TALL_N = TALL.length;
export function signTexture(THREE, kind, tall) {
  const W = tall ? 128 : 512, H = tall ? 512 : 256, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const [bg, a, b] = tall ? [TALL[kind][0], "#fffaf0", TALL[kind][1]] : ADS[kind];
  g.fillStyle = "#3a3448"; g.fillRect(0, 0, W, H); g.fillStyle = "#fffaf0"; g.fillRect(5, 5, W - 10, H - 10); g.fillStyle = bg; g.fillRect(14, 14, W - 28, H - 28);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.save(); g.beginPath(); g.rect(14, 14, W - 28, H - 28); g.clip();
  if (tall) {
    g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.moveTo(14, 200); g.lineTo(W, 60); g.lineTo(W, 150); g.lineTo(14, 290); g.fill();
    const L = [...b], st = (H - 60) / L.length; g.fillStyle = "rgba(30,20,50,.4)"; g.font = `900 ${Math.min(86, st * 0.92)}px "Segoe UI Black", "Arial Black", "Yu Gothic", Meiryo, sans-serif`;
    L.forEach((ch, i) => g.fillText(ch, W / 2 + 4, 34 + st * (i + 0.5) + 5)); g.fillStyle = a; L.forEach((ch, i) => g.fillText(ch, W / 2, 30 + st * (i + 0.5)));
  } else {
    g.fillStyle = "rgba(255,255,255,.18)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(400, 210); g.arc(400, 210, 420, i * 0.7, i * 0.7 + 0.35); g.fill(); }
    if (kind === 3) { g.fillStyle = "#fff0a8"; g.beginPath(); g.arc(420, 70, 46, 0, 7); g.fill(); g.fillStyle = "#2a8ac0"; g.beginPath(); g.moveTo(0, 210); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 206 + 9 * Math.sin(x / 26)); g.lineTo(512, 256); g.lineTo(0, 256); g.fill(); }
    if (kind === 5) { g.fillStyle = "#fffaf0"; for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) & 1) g.fillRect(i * 32, 206 + j * 18, 32, 18); }
    g.font = `italic 900 ${b.length > 7 ? 80 : 100}px "Segoe UI Black", "Arial Black", sans-serif`; g.fillStyle = "rgba(30,20,50,.45)"; g.fillText(b, W / 2 + 6, H / 2 + 7, 450); g.fillStyle = a; g.fillText(b, W / 2, H / 2, 450);
  }
  g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
