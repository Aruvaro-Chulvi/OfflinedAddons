/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — texturas dibujadas en el momento (sin archivos de imagen)
   La pancarta y los cuadros de la salida y de la meta.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function tex(c, rep = true, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}
/** Pancarta de la salida y de la meta */
export function banner(text, aniso) {
  const [c, g] = canvas(1024, 128);
  for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4"; g.fillRect(i * 32, j * 32, 32, 32); }
  g.fillStyle = "#1d1f22"; g.fillRect(180, 10, 664, 108);
  g.fillStyle = "#ffffff"; g.font = "bold 76px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 512, 68);
  return tex(c, false, aniso);
}

/** Cuadros de salida/meta sobre el asfalto */
export function checker(aniso) {
  const [c, g] = canvas(256, 64);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#151515" : "#f2f2f2"; g.fillRect(i * 16, j * 16, 16, 16); }
  return tex(c, false, aniso);
}
