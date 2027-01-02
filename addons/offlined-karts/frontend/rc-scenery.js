/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — escenarios propios (costa, bosque de otoño, cañón)
   Todo se genera aquí, sin mapas: relieve con ruido y formas a mano (acantilado,
   lago, cañón, mesetas), agua, cielo con sol y nubes, luz de su hora del día,
   la pista de carreras (asfalto con líneas, pianos en las curvas, muro con
   franjas, neumáticos en las horquillas, carteles de curva, salida con gradas
   y público) y la decoración de cada paisaje.
   Devuelve lo mismo que rc-world (group, sun, follow) más el fondo (bg).
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { makeNoise, smooth } from "./rc-noise.js";
import { scatter } from "./rc-props.js";
import { addLife } from "./rc-life.js";
import { addAmbient } from "./rc-ambient.js";
import { dressZones } from "./rc-zones.js";
import { dressSnow, dressTropic, dressPark, dressPort } from "./rc-dress2.js";
import { dressMore } from "./rc-dress3.js";
import { dressOpen } from "./rc-open.js";
import { cityNight } from "./rc-night.js";
import { sunRays, shoreFoam } from "./rc-light.js";
import { dressLive } from "./rc-dress4.js";
import { dressNew } from "./rc-dress5.js";
import { dressSigns } from "./rc-signs.js";
import { kit, kitScatter } from "./rc-kit.js";
import { mergeColored } from "./rc-kart.js";
import { dressTrack, dressCoast, dressForest, dressCanyon, dressCity, dressExtras } from "./rc-dress.js";
import * as TX from "./rc-tex.js";
import { wrapI } from "./rc-track.js";

const hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const col = h => new THREE.Color(h);

// ── Los paisajes ── (colores que se funden unos en otros: nada de manchas con borde)
const P_ = h => new THREE.Color(h);
const mix3 = (a, b, c, t) => (t < 0.5 ? P_(a).lerp(P_(b), t * 2) : P_(b).lerp(P_(c), t * 2 - 1));
const THEMES = {
  coast: {
    seed: 7, water: 0, fog: ["#c4ecee", 300, 1600], sky: ["#22a9c4", "#bdeeee", "#e9e2cf"], sun: [-0.35, 0.78, 0.5], sunCol: "#fff6e6", sunI: 2.5, hemi: ["#d4f0ff", "#7f8cc0", 1.25],
    verge: "#d9c898",
    base(n, x, z) {
      // mar al sur (playa en z≈110–140), ladera que sube hacia el norte, cabo del faro al noreste
      let h = 4 + 48 * smooth(30, -270, z) + 10 * n.fbm(x / 160, z / 160, 4) * smooth(60, -60, z);
      h -= 12 * smooth(110, 230, z);
      h += 30 * Math.exp(-(((x - 190) / 70) ** 2 + ((z + 250) / 60) ** 2));                  // el cabo
      h += 4 * n.fbm(x / 40, z / 40, 3) * smooth(110, 60, z);
      return h;
    },
    far(n, x, z) { return z < 0 ? 60 + 380 * smooth(-600, -3200, z) * (0.6 + 0.4 * n.ridge(x / 900, z / 900, 4)) : -30; },
    paint(h, slope, n, x, z) {
      if (h < 1.2) return P_("#d9c79a");                                       // arena mojada
      const beach = z > 90 ? smooth(7.5, 5.5, h) : 0;                          // la playa se funde con el monte
      const k = n.n2(x / 30, z / 30) * 0.7 + n.n2(x / 9, z / 9) * 0.3;
      const veg = mix3("#b8ac70", "#9ea35b", "#7f8c48", smooth(-0.45, 0.45, k));   // pasto seco → monte bajo
      return veg.lerp(P_("#ecdcae"), beach).lerp(P_("#b79b7a"), smooth(0.6, 0.9, slope));
    },
  },
  forest: {
    seed: 21, water: 7.6, fog: ["#efdcc0", 260, 1400], sky: ["#3f9fc8", "#f2e0c0", "#c9b28f"], sun: [-0.65, 0.42, -0.62], sunCol: "#ffd9a0", sunI: 2.4, hemi: ["#ffeccf", "#7a6c9a", 1.15],
    verge: "#7d9a46",
    base(n, x, z) {
      let h = 10 + 3 * n.fbm(x / 120, z / 120, 4);
      h += 45 * smooth(180, 360, z) * smooth(190, 26, x) + 18 * smooth(120, -120, x) * smooth(120, 300, z);   // ladera al noroeste
      const dl = Math.hypot((x - 68) / 50, (z - 128) / 64);                                                   // el lago
      h -= 8 * smooth(1.25, 0.6, dl);
      const dr = Math.abs(z - (150 + 12 * Math.sin(x / 60)));                                                  // el río, hacia el este
      h -= 6.5 * smooth(18, 5, dr) * smooth(95, 120, x);
      h += 22 * smooth(-60, -260, z) + 25 * smooth(280, 510, x);
      return h;
    },
    far(n, x, z) { return 80 + 520 * (0.55 + 0.45 * n.ridge(x / 700, z / 700, 5)) * smooth(900, 2600, Math.hypot(x - 150, z - 150)); },
    paint(h, slope, n, x, z) {
      const k = n.n2(x / 22, z / 22) * 0.65 + n.n2(x / 7, z / 7) * 0.35;
      const g = mix3("#5f8a3a", "#76933f", "#9a8a3a", smooth(-0.5, 0.25, k)).lerp(P_("#c27a32"), smooth(0.2, 0.55, k));   // hierba → hojas caídas
      return g.lerp(P_("#8c7d5c"), smooth(9.2, 8.2, h)).lerp(P_("#8a8378"), smooth(0.7, 1.0, slope));
    },
  },
  city: {
    seed: 51, water: null, fog: ["#c8eeee", 320, 1500], sky: ["#1fb0c6", "#c4f0ee", "#dfe8e4"], sun: [-0.4, 0.8, 0.45], sunCol: "#fffaf0", sunI: 2.5, hemi: ["#d8f4ff", "#8a90b8", 1.25],
    verge: "#d6d2ca",
    base(n, x, z) { return 6 + 4 * n.fbm(x / 220, z / 220, 3) + 10 * smooth(150, 380, -z + x * 0.2); },
    far(n, x, z) { return 20; },
    paint(h, slope, n, x, z) {
      const k = n.n2(x / 60, z / 60);
      const pave = P_("#cfcac1").lerp(P_("#bdb8b0"), smooth(-0.2, 0.4, n.n2(x / 14, z / 14)));      // adoquín y hormigón
      return pave.lerp(P_("#7fa84a"), smooth(0.35, 0.5, k));                                     // algún parque
    },
  },
  canyon: {
    seed: 33, water: null, fog: ["#f0a878", 240, 1600], sky: ["#3c2d6e", "#ff9e62", "#e0805a"], sun: [0.86, 0.18, 0.47], sunCol: "#ffb070", sunI: 2.4, hemi: ["#ffc6a0", "#6a4a80", 1.15],
    verge: "#c98a52",
    base(n, x, z) {
      let h = 21 + 2.5 * n.fbm(x / 90, z / 90, 4);
      const cz = 136 + 14 * Math.sin(x / 55);                                     // el lecho del río seco
      h -= 13 * smooth(46, 16, Math.abs(z - cz)) * smooth(300, 250, x) * smooth(-120, -60, x);
      for (const [mx, mz, r, mh] of MESAS) { const d = Math.hypot(x - mx, z - mz); h += mh * smooth(r + 10, r - 2, d) * (0.92 + 0.08 * n.n2(x / 9, z / 9)); }
      return h;
    },
    far(n, x, z) { const r = n.ridge(x / 500, z / 500, 3); return 22 + (r > 0.72 ? 160 * smooth(0.72, 0.8, r) : 0) * smooth(700, 1600, Math.hypot(x - 170, z - 80)); },
    paint(h, slope, n, x, z) {
      const b = Math.sin(h * 0.9 + n.n2(x / 40, z / 40) * 2);
      const strata = mix3("#9e4426", "#c0602f", "#e2b07c", smooth(-0.6, 0.6, b));                   // estratos de las paredes
      const k = n.n2(x / 25, z / 25) * 0.7 + n.n2(x / 8, z / 8) * 0.3;
      const ground = P_("#d99a5e").lerp(P_("#c98a52"), smooth(0, 0.5, k)).lerp(P_("#d6a670"), smooth(10.5, 9, h));
      return ground.lerp(strata, smooth(0.4, 0.65, slope));
    },
  },
  snow: {   // pueblo de montaña: todo nevado, montañas enormes al fondo, pinos oscuros
    seed: 61, water: null, fog: ["#dfeaf4", 260, 1400], sky: ["#3f86cc", "#d6e8f6", "#eef4f8"], sun: [-0.5, 0.55, 0.45], sunCol: "#fff4e8", sunI: 2.2, hemi: ["#e8f2ff", "#8a96c0", 1.3],
    verge: "#eef3f8",
    base(n, x, z) { return 30 + 12 * n.fbm(x / 140, z / 140, 4) + 40 * smooth(250, 450, Math.hypot(x - 120, z - 160)) * (0.6 + 0.4 * n.n2(x / 90, z / 90)); },
    far(n, x, z) { return 120 + 900 * (0.5 + 0.5 * n.ridge(x / 700, z / 700, 5)) * smooth(700, 2400, Math.hypot(x - 120, z - 160)); },
    paint(h, slope, n, x, z) {
      const k = n.n2(x / 26, z / 26) * 0.6 + n.n2(x / 8, z / 8) * 0.4;
      return mix3("#f7fafc", "#e6eef6", "#d2deec", smooth(-0.5, 0.5, k)).lerp(P_("#8a8f9a"), smooth(0.75, 1.0, slope));
    },
  },
  tropic: {   // isla: playa, selva muy verde, un río que baja al mar y el volcán al fondo
    seed: 71, water: 0, fog: ["#cfeee8", 300, 1600], sky: ["#12a6d8", "#c8f2f0", "#eaf6e8"], sun: [-0.3, 0.82, 0.42], sunCol: "#fffbe8", sunI: 2.5, hemi: ["#dcf8ff", "#6f9a80", 1.25],
    verge: "#e8d8a8",
    base(n, x, z) {
      let h = 5.5 + 3 * n.fbm(x / 120, z / 120, 4) + 10 * smooth(-150, -330, x) * smooth(420, 300, z);   // una loma suave al oeste
      h -= 16 * smooth(320, 420, x) + 14 * smooth(400, 470, z);
      const rv = Math.abs(z - (160 + 12 * Math.sin(x / 50)));
      h -= 10 * smooth(58, 30, rv) * smooth(40, 90, x);   // el río: ancho, para que el puente entero quede encima del agua
      return h;
    },
    far(n, x, z) { const d = Math.hypot(x + 1100, z + 900); return d < 900 ? Math.max(0, 760 * (1 - d / 900) - (d < 120 ? (120 - d) * 2.2 : 0)) : 10; },
    paint(h, slope, n, x, z) {
      if (h < 1.6) return P_("#e8d7a2");
      const k = n.n2(x / 24, z / 24) * 0.7 + n.n2(x / 7, z / 7) * 0.3;
      return mix3("#3f8a2c", "#52a03a", "#6fb848", smooth(-0.5, 0.5, k)).lerp(P_("#ecdcae"), smooth(3.2, 1.8, h)).lerp(P_("#6a5440"), smooth(0.6, 0.95, slope));
    },
  },
  park: {   // parque de atracciones: césped muy cuidado y paseos de baldosa
    seed: 81, water: null, fog: ["#d6f0f6", 320, 1500], sky: ["#2aa8e0", "#cdeefa", "#eef4e8"], sun: [-0.4, 0.75, 0.5], sunCol: "#fff8ec", sunI: 2.5, hemi: ["#e0f6ff", "#8a90b8", 1.25],
    verge: "#d8c8b0",
    base(n, x, z) { return 8 + 1.5 * n.fbm(x / 200, z / 200, 3); },
    far(n, x, z) { return 30 + 90 * (0.5 + 0.5 * n.ridge(x / 600, z / 600, 3)) * smooth(900, 2200, Math.hypot(x, z - 140)); },
    paint(h, slope, n, x, z) {
      const k = n.n2(x / 40, z / 40), stripe = Math.sin(x / 3.2 + z / 9) > 0 ? 1 : 0;
      return P_(stripe ? "#7cc04a" : "#70b442").lerp(P_("#d8c8b0"), smooth(0.3, 0.42, k)).lerp(P_("#e2a0b8"), smooth(0.62, 0.66, n.n2(x / 9, z / 9)) * 0.35);
    },
  },
  port: {   // puerto industrial: hormigón, patios de asfalto, la dársena y el mar al este
    seed: 91, water: 0, fog: ["#d0dde2", 300, 1500], sky: ["#3a9ac8", "#d4e8ee", "#e4e4dc"], sun: [-0.45, 0.7, 0.5], sunCol: "#fff6ea", sunI: 2.4, hemi: ["#dcecf6", "#7f8a9a", 1.2],
    verge: "#c8c4bc",
    base(n, x, z) {
      let h = 4 + 0.6 * n.fbm(x / 160, z / 160, 2);
      h -= 12 * smooth(300, 330, x);
      h -= 12 * smooth(30, 22, Math.abs(z - 208)) * smooth(200, 215, x);
      return h;
    },
    far(n, x, z) { return x > 900 ? -20 : 40 + 60 * n.ridge(x / 500, z / 500, 3); },
    paint(h, slope, n, x, z) {
      if (h < 1.5) return P_("#7a7468");
      const k = n.n2(x / 50, z / 50), tile = (Math.floor(x / 24) + Math.floor(z / 24)) % 2;
      return P_(tile ? "#b8b4ac" : "#aeaaa2").lerp(P_("#8a8e96"), smooth(0.1, 0.25, k)).lerp(P_("#a08a6a"), smooth(0.55, 0.6, n.n2(x / 12, z / 12)) * 0.4);
    },
  },
  // ── los escenarios nuevos (la pista en el centro, ~±350 m alrededor de (0, 150); el agua siempre más allá) ──
  japan: {   // jardín japonés: colinas suaves de musgo, estanques, cerezos en flor y pagodas
    seed: 81, water: 2, fog: ["#f4e6ee", 280, 1500], sky: ["#5fa8e0", "#f6dce8", "#f2e6ea"], sun: [0.6, 0.45, -0.5], sunCol: "#fff0e4", sunI: 2.3, hemi: ["#ffeef4", "#7a8a9a", 1.2],
    verge: "#d8cfb8",
    base(n, x, z) { const r = Math.hypot(x, z - 150); let h = 7 + 4 * n.fbm(x / 110, z / 110, 4) + 18 * smooth(430, 700, r) * (0.5 + 0.5 * n.n2(x / 160, z / 160));
      for (const [px, pz, pr] of [[-470, 120, 90], [460, 300, 110], [60, -330, 80]]) h -= 9 * smooth(pr, pr * 0.4, Math.hypot(x - px, z - pz)); return h; },
    far(n, x, z) { return 80 + 600 * (0.5 + 0.5 * n.ridge(x / 600, z / 600, 4)) * smooth(700, 2200, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { if (h < 3) return P_("#b9ad94"); const k = n.n2(x / 30, z / 30); return mix3("#6f9a4a", "#88aa58", "#a7b86a", smooth(-0.6, 0.6, k)).lerp(P_("#c9c0aa"), smooth(0.55, 0.62, n.n2(x / 14, z / 14)) * 0.5).lerp(P_("#8a8478"), smooth(0.7, 1, slope)); },
  },
  canals: {   // ciudad de canales: suelo de piedra, una laguna alrededor y canales que entran
    seed: 83, water: 0, fog: ["#f2e4cc", 300, 1600], sky: ["#3f9ad8", "#f6e2c2", "#efe0c8"], sun: [-0.6, 0.35, -0.6], sunCol: "#ffd9a0", sunI: 2.3, hemi: ["#ffe8cc", "#7a7aa0", 1.2],
    verge: "#c9b79a",
    base(n, x, z) { const r = Math.hypot(x, z - 150); let h = 3 + 0.6 * n.fbm(x / 80, z / 80, 3); h -= 8 * smooth(440, 520, r);
      const cx = Math.abs(((x + 1000) % 220) - 110), cz = Math.abs(((z + 1000) % 260) - 130); if (r > 380) h -= 7 * Math.max(smooth(14, 6, cx), smooth(14, 6, cz)) * smooth(380, 420, r); return h; },
    far(n, x, z) { return -15 + 40 * smooth(2500, 4000, Math.hypot(x, z)); },
    paint(h, slope, n, x, z) { if (h < 1.2) return P_("#8a8070"); const tile = (Math.floor(x / 6) + Math.floor(z / 6)) % 2; return P_(tile ? "#cdb89a" : "#c2ab8c").lerp(P_("#b08a6a"), smooth(0.4, 0.7, n.n2(x / 40, z / 40)) * 0.35); },
  },
  jungle: {   // selva con ruinas: colinas cubiertas de verde intenso, un río ancho y niebla entre los árboles
    seed: 87, water: 1, fog: ["#cfe6c8", 200, 1200], sky: ["#4fa8c8", "#dff2dc", "#d8ecd4"], sun: [-0.3, 0.8, 0.4], sunCol: "#fffbe0", sunI: 2.3, hemi: ["#e2ffe0", "#4a7a50", 1.25],
    verge: "#7a6a4a",
    base(n, x, z) { const r = Math.hypot(x, z - 150); let h = 8 + 6 * n.fbm(x / 90, z / 90, 5) + 30 * smooth(420, 650, r) * (0.6 + 0.4 * n.ridge(x / 150, z / 150, 3));
      const river = Math.abs(z - 600 - 60 * Math.sin(x / 140)); h -= 12 * smooth(60, 20, river); return h; },
    far(n, x, z) { return 150 + 700 * (0.5 + 0.5 * n.ridge(x / 500, z / 500, 4)) * smooth(650, 2000, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { if (h < 2) return P_("#6a5a40"); const k = n.n2(x / 24, z / 24); return mix3("#2f6a2c", "#3f8a34", "#5aa040", smooth(-0.6, 0.6, k)).lerp(P_("#6a5a40"), smooth(0.7, 1, slope)); },
  },
  vineyard: {   // viñedos: colinas onduladas con filas de viñas, cipreses y casas de piedra
    seed: 89, water: null, fog: ["#f6e6c8", 320, 1800], sky: ["#4a9ad8", "#f8e2b8", "#f0dcb8"], sun: [-0.7, 0.3, -0.6], sunCol: "#ffcf86", sunI: 2.3, hemi: ["#ffe6c0", "#7a7aa0", 1.2],
    verge: "#c9b07a",
    base(n, x, z) { return 20 + 14 * n.fbm(x / 220, z / 220, 4) + 30 * smooth(420, 800, Math.hypot(x, z - 150)) * (0.5 + 0.5 * n.n2(x / 260, z / 260)); },
    far(n, x, z) { return 60 + 380 * (0.5 + 0.5 * n.fbm(x / 800, z / 800, 3)) * smooth(800, 2600, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { const rowX = Math.abs(((x + z * 0.3) % 5 + 5) % 5 - 2.5) < 0.9, field = n.n2(x / 90, z / 90) > -0.05; if (field) return P_(rowX ? "#5a7a2c" : "#a8885a"); return mix3("#c9a858", "#b89a50", "#a8a060", smooth(-0.5, 0.5, n.n2(x / 30, z / 30))).lerp(P_("#8a8070"), smooth(0.7, 1, slope)); },
  },
  mountain: {   // puerto de montaña: prados, rocas y cumbres nevadas, nubes por debajo
    seed: 91, water: null, fog: ["#e6eef4", 300, 1700], sky: ["#2f7fd0", "#d4e6f6", "#eef4f8"], sun: [0.7, 0.32, -0.55], sunCol: "#ffe8cc", sunI: 2.3, hemi: ["#eef6ff", "#7a8a9a", 1.25],
    verge: "#9a9a90",
    base(n, x, z) { const r = Math.hypot(x, z - 150); return 60 + 18 * n.fbm(x / 160, z / 160, 4) + 160 * smooth(380, 900, r) * (0.5 + 0.5 * n.ridge(x / 260, z / 260, 4)); },
    far(n, x, z) { return 300 + 1600 * (0.5 + 0.5 * n.ridge(x / 700, z / 700, 5)) * smooth(800, 2600, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { const k = n.n2(x / 26, z / 26); let c = mix3("#5f8a3a", "#7aa048", "#8fae5a", smooth(-0.6, 0.6, k)); c = c.lerp(P_("#8a8a84"), smooth(0.55, 0.9, slope)); return c.lerp(P_("#f4f8fb"), smooth(150, 200, h + 20 * k)); },
  },
  savanna: {   // sabana: llanura dorada, alguna loma, acacias, y los animales a lo lejos
    seed: 93, water: null, fog: ["#f2c898", 350, 2000], sky: ["#3c4a8e", "#ff9e62", "#e8a070"], sun: [0.86, 0.12, 0.47], sunCol: "#ffa860", sunI: 2.4, hemi: ["#ffc89a", "#7a5a70", 1.15],
    verge: "#d8b878",
    base(n, x, z) { return 5 + 4 * n.fbm(x / 200, z / 200, 3) + 25 * smooth(500, 900, Math.hypot(x - 300, z + 200)) * 0; },
    far(n, x, z) { return 20 + 160 * Math.max(0, n.ridge(x / 900, z / 900, 3)) * smooth(900, 2400, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { const k = n.n2(x / 40, z / 40); return mix3("#c9a050", "#d8b060", "#c8b070", smooth(-0.6, 0.6, k)).lerp(P_("#a0783a"), smooth(0.5, 0.65, n.n2(x / 12, z / 12)) * 0.3); },
  },
  fjord: {   // fiordo: el mar entre acantilados verdes, cascadas y casas de colores en la orilla
    seed: 95, water: 0, fog: ["#dfe8ee", 260, 1500], sky: ["#3f86cc", "#dcebf4", "#e6eef2"], sun: [-0.4, 0.6, 0.5], sunCol: "#fff6ea", sunI: 2.3, hemi: ["#eaf4ff", "#6a7a8a", 1.25],
    verge: "#8a8a80",
    base(n, x, z) { const sea = smooth(-200, -320, z) + smooth(380, 470, x); let h = 8 + 5 * n.fbm(x / 120, z / 120, 4) - 22 * Math.min(1, sea);
      h += 70 * smooth(420, 650, Math.hypot(x + 100, z - 200)) * (1 - Math.min(1, sea)) * (0.6 + 0.4 * n.ridge(x / 180, z / 180, 3)); return h; },
    far(n, x, z) { return z < -500 ? 200 + 600 * (0.5 + 0.5 * n.ridge(x / 500, z / 500, 4)) : 100 + 900 * (0.5 + 0.5 * n.ridge(x / 600, z / 600, 4)) * smooth(700, 2200, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { if (h < 1.5) return P_("#7a7468"); const k = n.n2(x / 26, z / 26); return mix3("#4f7a3a", "#5f8a42", "#6f9a4a", smooth(-0.6, 0.6, k)).lerp(P_("#6a6a68"), smooth(0.55, 0.85, slope)); },
  },
  desert: {   // desierto: dunas, un oasis con palmeras y pirámides al fondo
    seed: 97, water: 0, fog: ["#f6dcae", 320, 1800], sky: ["#3a9ad8", "#f8e0b0", "#f2d8a8"], sun: [-0.35, 0.8, 0.4], sunCol: "#fff2d8", sunI: 2.6, hemi: ["#fff0d8", "#9a7a60", 1.2],
    verge: "#e8c890",
    base(n, x, z) { const dune = 6 * Math.max(0, Math.sin(x / 70 + 2 * n.n2(x / 300, z / 300)) * Math.sin(z / 110)) + 3 * n.fbm(x / 140, z / 140, 3); let h = 8 + dune;
      h -= 10 * smooth(70, 30, Math.hypot(x - 420, z - 420)); return h; },
    far(n, x, z) { return 40 + 120 * (0.5 + 0.5 * Math.sin(x / 600) * Math.sin(z / 900)) * smooth(900, 2400, Math.hypot(x, z - 150)); },
    paint(h, slope, n, x, z) { if (h < 1.5) return P_("#6a8a4a"); const k = n.n2(x / 30, z / 30); return mix3("#e8c48a", "#f0d098", "#e2bc80", smooth(-0.6, 0.6, k)).lerp(P_("#d8a870"), smooth(0.4, 0.8, slope) * 0.6); },
  },
};
// ── La hora del día: cada circuito tiene la suya (la de «Auto») y se puede elegir otra en la sala ──
const TOD = {
  morning: { sky: ["#4f9fd6", "#ffd9b8", "#efdccb"], fog: "#f2dccc", sun: [0.72, 0.3, -0.55], sunCol: "#ffe2b8", sunI: 2.2, hemi: ["#ffe6d2", "#8a8cb8", 1.15], cloud: 0xffe6da, ridge: [1, 0.94, 0.92] },
  noon: { sky: ["#22a9c4", "#bdeeee", "#e9e2cf"], fog: "#c4ecee", sun: [-0.35, 0.8, 0.45], sunCol: "#fff6e6", sunI: 2.5, hemi: ["#d4f0ff", "#7f8cc0", 1.25], cloud: 0xffffff, ridge: [1, 1, 1] },
  sunset: { sky: ["#3c2d6e", "#ff9e62", "#e0805a"], fog: "#f0a878", sun: [0.86, 0.18, 0.47], sunCol: "#ffb070", sunI: 2.4, hemi: ["#ffc6a0", "#6a4a80", 1.15], cloud: 0xffc0a0, ridge: [1, 0.8, 0.76] },
  golden: { sky: ["#2f8ae0", "#ffe6b8", "#ecd0a0"], fog: "#f6e0b8", sun: [-0.7, 0.26, -0.62], sunCol: "#ffcf86", sunI: 2.35, hemi: ["#ffe2b8", "#7a78a8", 1.15], cloud: 0xffe4c0, ridge: [1, 0.9, 0.82] },
  // la noche de carrera: azul y luminosa (nunca negra), con la luna fuerte para que los colores se sigan leyendo
  night: { sky: ["#0c1640", "#2e3f86", "#1a2352"], fog: "#25306a", sun: [-0.4, 0.62, 0.5], sunCol: "#b4c6ff", sunI: 1.35, hemi: ["#8c9ce0", "#3a3c70", 1.2], cloud: 0x55609a, ridge: [0.3, 0.34, 0.55], night: true },
};
/** Cada circuito con su hora y su tiempo, fijos (no se eligen): así cada escenario tiene su ambiente pensado */
export const ENV = {
  coast: { tod: "morning", wx: "clear" }, forest: { tod: "golden", wx: "mist" }, city: { tod: "night", wx: "wet" }, canyon: { tod: "sunset", wx: "haze" },
  snow: { tod: "morning", wx: "snow" }, tropic: { tod: "noon", wx: "clear" }, park: { tod: "noon", wx: "clear" }, port: { tod: "noon", wx: "rain" },
  japan: { tod: "morning", wx: "clear" }, canals: { tod: "golden", wx: "clear" }, jungle: { tod: "noon", wx: "mist" }, vineyard: { tod: "golden", wx: "clear" },
  mountain: { tod: "morning", wx: "clear" }, savanna: { tod: "sunset", wx: "haze" }, fjord: { tod: "noon", wx: "clear" }, desert: { tod: "noon", wx: "haze" },
};
export const TOD_IC = { morning: "🌅", noon: "☀️", golden: "🌇", sunset: "🌆", night: "🌙" };
export const WX_IC = { clear: "🌤️", mist: "🌫️", wet: "💧", haze: "🌬️", snow: "🌨️", rain: "🌧️", fog: "🌁", wind: "💨" };
export const DEF_TOD = { coast: "noon", forest: "morning", city: "noon", canyon: "sunset", snow: "morning", tropic: "noon", park: "noon", port: "noon", japan: "noon", canals: "noon", jungle: "noon", vineyard: "noon", mountain: "noon", savanna: "noon", fjord: "noon", desert: "noon" };
const DEF_CLOUD = { japan: 0xfff0f4, canals: 0xfff0dc, jungle: 0xf4fff4, vineyard: 0xfff0dc, mountain: 0xffffff, savanna: 0xffc0a0, fjord: 0xf4f8fb, desert: 0xfff4e0, coast: 0xffffff, forest: 0xfff0dc, city: 0xffffff, canyon: 0xffc0a0, snow: 0xffffff, tropic: 0xffffff, park: 0xffffff, port: 0xf0f0f0 };

/** Un halo redondo y suave (para las luces de noche) */
let _glow = null;
function glowTex() {
  if (_glow) return _glow;
  const [c, g] = canvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _glow = new THREE.CanvasTexture(c); return _glow;
}
/** Luces de noche: halos que miran a la cámara (una malla de puntos) y charcos de luz en el suelo (una malla instanciada) */
export function nightLights(group, heads, pools, color = 0xffd890, size = 2.0) {
  if (heads.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(heads.flatMap(h => h.slice(0, 3)), 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { tG: { value: glowTex() }, uC: { value: new THREE.Color(color) }, uS: { value: size }, uH: { value: 700 } },
      vertexShader: `uniform float uS; uniform float uH; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uS * projectionMatrix[1][1] * uH * 0.5 / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D tG; uniform vec3 uC; void main(){ float a = texture2D(tG, gl_PointCoord).r; a *= a; gl_FragColor = vec4(uC * a * 0.75 + vec3(1.0, 0.95, 0.85) * pow(a, 6.0) * 0.35, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.name = "nightGlow"; group.add(pts);
  }
  if (pools.length) {
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), pools.length);
    const o = new THREE.Object3D();
    pools.forEach(([x, y, z, r, rx], i) => { o.position.set(x, y + 0.3, z); o.scale.set((rx || r) * 2, 1, r * 2); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.computeBoundingSphere(); im.name = "nightPool"; group.add(im);
  }
}

const MESAS = [[109, -170, 55, 46], [340, -150, 40, 38], [560, 60, 50, 52], [220, 330, 60, 44], [-200, 60, 45, 40], [-120, 300, 50, 50], [480, 320, 38, 34]];

// ── Texturas de la pista ──
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function tex(c, aniso, rep = true) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; }
function raceAsphalt(aniso) {   // asfalto «dibujado»: gris azulado plano, manchas suaves de otro tono y alguna grieta a mano
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#5b6070"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.045)" : "rgba(20,24,40,0.07)"; g.beginPath(); g.ellipse(60 + Math.random() * 390, Math.random() * 512, 40 + Math.random() * 70, 70 + Math.random() * 120, Math.random() * 3, 0, 7); g.fill(); }
  g.fillStyle = "rgba(25,28,40,0.13)"; g.fillRect(200, 0, 112, 512);   // la trazada
  g.strokeStyle = "rgba(30,32,46,0.55)"; g.lineWidth = 2; g.lineCap = "round";
  for (let i = 0; i < 6; i++) { let x = 60 + Math.random() * 390, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 30; y += 8 + Math.random() * 16; g.lineTo(x, y); } g.stroke(); }
  // grano del asfalto (puntitos claros y oscuros), una reparación de asfalto nuevo y goma de los neumáticos en la trazada
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(10,12,22,0.1)"; const r = 1 + Math.random() * 1.6; g.fillRect(Math.random() * 512, Math.random() * 512, r, r); }
  { const x = 90 + Math.random() * 260, y = Math.random() * 380, w = 60 + Math.random() * 70, h = 80 + Math.random() * 60; g.fillStyle = "rgba(28,30,44,0.08)"; g.fillRect(x, y, w, h); }
  for (let k = 0; k < 2; k++) { g.fillStyle = "rgba(20,22,32,0.08)"; g.fillRect(150 + k * 170, 0, 40, 512); }
  g.fillStyle = "#f4f1e8"; g.fillRect(14, 0, 10, 512); g.fillRect(488, 0, 10, 512);
  return tex(c, aniso);
}
function curbTex(aniso) {
  const [c, g] = canvas(128, 32);
  g.fillStyle = "#d8332a"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#f4f2ec"; g.fillRect(64, 0, 64, 32);
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 26, 128, 6);
  return tex(c, aniso);
}
// los anunciantes (inventados) de cada escenario: [fondo, letra, texto, dibujito]; la valla alterna 4 paneles de 12 m
const ADS = {
  coast: [["#2f7fbf", "#fff", "BRISA", "wave"], ["#f2c230", "#2b2433", "SOL & MAR", "sun"]], forest: [["#c4682a", "#fff", "PINO&CO", "tree"], ["#3a7a3a", "#fff", "CASTAÑA", "dot"]],
  city: [["#8e5bc4", "#fff", "NEON FM", "bolt"], ["#1fb0c6", "#1c1d1f", "METRO GO", "ring"]], canyon: [["#c0602f", "#fff", "CACTUS PETE", "star"], ["#3c2d6e", "#ffd23a", "SUNSET", "sun"]],
  snow: [["#2a6ab0", "#fff", "POLAR CHOC", "flake"], ["#f4f2ec", "#2a6ab0", "SKI LIFT", "tri"]], tropic: [["#e0702a", "#fff", "COCO LOCO", "dot"], ["#12a6d8", "#fff", "ISLA SURF", "wave"]],
  park: [["#d8338a", "#fff", "TIOVIVO", "star"], ["#f2c230", "#2b2433", "POP CORN", "dot"]], port: [["#3a4a5a", "#fff", "PORTO EXPRESS", "ring"], ["#d94a3a", "#fff", "ANCLA", "tri"]],
  japan: [["#c0392b", "#fff", "SAKURA SODA", "flower"], ["#2b2a2a", "#f6c0d8", "NEKO RAMEN", "ring"]], canals: [["#8e5bc4", "#fff", "GELATO", "dot"], ["#2f7fbf", "#fff", "GONDOLA", "wave"]],
  jungle: [["#3a8a3a", "#fff", "TUKAN JUICE", "dot"], ["#e8405a", "#fff", "MANGO", "sun"]], vineyard: [["#8a3a5a", "#fff", "UVA BELLA", "dot"], ["#c9a030", "#2b2433", "TERROIR", "tri"]],
  mountain: [["#2f7fbf", "#fff", "ALP TEE", "tri"], ["#c0392b", "#fff", "CUMBRE", "star"]], savanna: [["#d07a2a", "#fff", "SAFARI SNACK", "sun"], ["#3a3a30", "#f2c230", "BAOBAB", "tree"]],
  fjord: [["#2a6ab0", "#fff", "FJORD FISH", "wave"], ["#c0392b", "#fff", "NORDLYS", "star"]], desert: [["#c0602f", "#fff", "OASIS", "sun"], ["#2b2433", "#f2c230", "DUNA", "tri"]],
};
function adIcon(g, kind, x, y, r, col) {
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * 0.28; g.lineCap = "round"; g.beginPath();
  if (kind === "sun") { g.arc(x, y, r * 0.5, 0, 7); g.fill(); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  else if (kind === "wave") { for (let k = 0; k < 2; k++) { const yy = y - r * 0.3 + k * r * 0.6; g.moveTo(x - r, yy); for (let q = 1; q <= 8; q++) g.lineTo(x - r + q * r / 4, yy + Math.sin(q * 1.57) * r * 0.25); } g.stroke(); }
  else if (kind === "star") { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
  else if (kind === "tri") { g.moveTo(x, y - r); g.lineTo(x + r, y + r * 0.8); g.lineTo(x - r, y + r * 0.8); g.fill(); }
  else if (kind === "tree") { g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y + r * 0.5); g.lineTo(x - r * 0.8, y + r * 0.5); g.fill(); g.fillRect(x - r * 0.15, y + r * 0.4, r * 0.3, r * 0.6); }
  else if (kind === "bolt") { g.moveTo(x + r * 0.3, y - r); g.lineTo(x - r * 0.5, y + r * 0.1); g.lineTo(x, y + r * 0.1); g.lineTo(x - r * 0.3, y + r); g.lineTo(x + r * 0.5, y - r * 0.1); g.lineTo(x, y - r * 0.1); g.fill(); }
  else if (kind === "flake") { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  else if (kind === "flower") { for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4, px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.5; g.moveTo(px + r * 0.42, py); g.arc(px, py, r * 0.42, 0, 7); } g.fill(); }
  else if (kind === "ring") { g.arc(x, y, r * 0.72, 0, 7); g.stroke(); }
  else { g.arc(x, y, r * 0.6, 0, 7); g.fill(); }
}
function wallTex(aniso, accent, theme) {
  const PW = 512, H = 64, [c, g] = canvas(PW * 4, H), ad = ADS[theme] || [["#2b2433", "#fff", "TURBO", "bolt"], ["#f2c230", "#2b2433", "GO GO", "star"]];
  const panels = [[accent, "#ffffff", "OFFLINED KARTS", "flag"], ad[0], ["#f2f1ec", "#26282b", "OFFLINED", "flag"], ad[1]];
  panels.forEach(([bg, fg, txt, ic], k) => {
    const x0 = k * PW; g.fillStyle = bg; g.fillRect(x0, 0, PW, H);
    g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(x0, 0, PW, 6); g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x0, H - 6, PW, 6);
    if (ic === "flag") { for (let q = 0; q < 4; q++) for (let r = 0; r < 4; r++) { g.fillStyle = (q + r) % 2 ? fg : "#26282b"; g.fillRect(x0 + 24 + q * 9, 14 + r * 9, 9, 9); } }
    else adIcon(g, ic, x0 + 44, H / 2, 19, fg);
    g.fillStyle = fg; g.font = `italic 900 ${txt.length > 11 ? 30 : 36}px "Segoe UI Black", "Arial Black", system-ui, sans-serif`; g.textBaseline = "middle"; g.textAlign = "left";
    g.fillText(txt, x0 + 84, H / 2 + 2, PW - 104);
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(x0, 0, 3, H);
  });
  return tex(c, aniso);
}
function chevronTex(aniso) {
  const [c, g] = canvas(256, 128);
  g.fillStyle = "#d8332a"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#ffffff";
  for (let i = 0; i < 3; i++) { const x = 40 + i * 64; g.beginPath(); g.moveTo(x, 20); g.lineTo(x + 40, 64); g.lineTo(x, 108); g.lineTo(x + 20, 108); g.lineTo(x + 60, 64); g.lineTo(x + 20, 20); g.fill(); }
  return tex(c, aniso, false);
}
function woodTex(aniso) {
  const [c, g] = canvas(256, 256);
  for (let y = 0; y < 256; y += 32) { g.fillStyle = y % 64 ? "#8a6240" : "#7c5737"; g.fillRect(0, y, 256, 30); g.fillStyle = "#3d2a1c"; g.fillRect(0, y + 30, 256, 2); }
  for (let i = 0; i < 2000; i++) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(Math.random() * 256, Math.random() * 256, 8, 1); }
  return tex(c, aniso);
}
function grainTex(aniso) {   // detalle del terreno: pinceladas cortas de hierba, muy suaves (se multiplica por el color)
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  g.lineCap = "round";
  for (let i = 0; i < 420; i++) { const x = Math.random() * 256, y = Math.random() * 256, v = 215 + Math.random() * 25 | 0; g.strokeStyle = `rgb(${v},${v},${v + 6})`; g.lineWidth = 1.5 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 5); g.stroke(); }
  return tex(c, aniso);
}
function waterNormal() {   // mapa de normales de olas (para el brillo del sol)
  const N = 256, [c, g] = canvas(N, N), img = g.createImageData(N, N), n = makeNoise(5);
  const H = (x, y) => n.fbm(x / 28, y / 28, 4) + 0.5 * n.fbm(x / 9, y / 9, 2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), k = (y * N + x) * 4;
    img.data[k] = 128 + dx * 160; img.data[k + 1] = 128 + dy * 160; img.data[k + 2] = 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

class G {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(a, b, c, d, ua, ub, uc, ud, k) {
    let e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[1] < -1e-6) { [b, d] = [d, b]; [ub, ud] = [ud, ub]; n = n.map(v => -v); }   // lo horizontal, siempre hacia arriba
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    for (const [P, U] of [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]]) { this.p.push(...P); this.n.push(...n); this.u.push(...U); if (k) this.c.push(k.r, k.g, k.b); }
  }
  mesh(mat, cast = false) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    if (this.c.length) g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = cast; return m;
  }
}

/** Cielo con degradado, sol y halo */
function sky(th) {
  const [top, hor, low] = th.sky.map(c => col(c)), sd = new THREE.Vector3(...th.sun).normalize();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: top }, hor: { value: hor }, low: { value: low }, sd: { value: sd }, sc: { value: col(th.sunCol) }, uNight: { value: th.night ? 1 : 0 }, uLow: { value: 1 - Math.min(1, sd.y / 0.6) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 low; uniform vec3 sd; uniform vec3 sc; uniform float uNight; uniform float uLow; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(clamp(h,0.0,1.0), 0.6)) : mix(hor, low, clamp(-h*5.0,0.0,1.0));
        vec3 n = normalize(vP); float d = max(dot(n, sd), 0.0);
        if (uNight > 0.5) {
          // la luna (con una sombra de cuarto) y estrellas
          float moon = smoothstep(0.99885, 0.9990, d) * (1.0 - smoothstep(0.99925, 0.9994, max(dot(n, normalize(sd + vec3(0.02, 0.01, 0.0))), 0.0)) * 0.8);
          c += sc * (moon * 1.5 + pow(d, 60.0) * 0.22 + pow(d, 8.0) * 0.06);   // luna grande, con su halo
          vec3 q = floor(n * 420.0); float st = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          c += vec3(0.9, 0.92, 1.0) * step(0.9975, st) * smoothstep(0.02, 0.25, h) * (0.6 + 0.4 * fract(st * 91.0));
        } else {
          // cirros pintados: pinceladas finas y alargadas en lo alto
          float cir = sin(n.x * 9.0 + sin(n.z * 4.0) * 2.0) * sin(n.z * 7.0 + n.x * 3.0 + sin(n.x * 13.0) * 0.6);
          cir = smoothstep(0.55, 0.85, cir) * smoothstep(0.12, 0.45, h) * (1.0 - smoothstep(0.75, 0.95, h));
          c = mix(c, vec3(1.0, 0.99, 0.97), cir * 0.22);
        }
        if (uNight < 0.5)
        c += sc * (step(0.9993, d) * 1.6 + pow(d, 60.0) * (0.25 + 0.25 * uLow) + pow(d, 8.0) * 0.18 * uLow);   // disco del sol nítido; con el sol bajo, más resplandor
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), m); s.frustumCulled = false; s.renderOrder = -1;
  return s;
}
function cloudTex() {
  // una nube «pintada»: borde nítido, arriba blanca y abajo una sombra plana azulada, con alguna pincelada; base plana
  const [c, g] = canvas(512, 256);
  const nb = 9 + Math.floor(Math.random() * 8), hump = 30 + Math.random() * 30;
  const blobs = []; for (let i = 0; i < nb; i++) { const t = i / (nb - 1); blobs.push([70 + t * (300 + Math.random() * 80) + (Math.random() - 0.5) * 20, 150 - Math.sin(t * Math.PI) * hump - Math.random() * 18, 24 + Math.sin(t * Math.PI) * (20 + Math.random() * 18) + Math.random() * 14]); }
  const shape = () => { g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); } };
  g.save(); g.beginPath(); g.rect(0, 0, 512, 182); g.clip();
  g.fillStyle = "#ffffff"; shape(); g.fill();
  // un trazo suave alrededor (las nubes no tienen tinta: su borde lo pinta la textura)
  g.save(); g.globalCompositeOperation = "destination-over"; g.strokeStyle = "rgba(120,140,185,0.75)"; g.lineWidth = 7; shape(); g.stroke(); g.restore();
  // brillo en lo alto de cada bulto
  g.save(); shape(); g.clip(); g.fillStyle = "rgba(255,250,235,0.9)"; g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x - r * 0.2 + r * 0.55, y - r * 0.45); g.arc(x - r * 0.2, y - r * 0.45, r * 0.55, 0, Math.PI * 2); } g.fill(); g.restore();
  g.save(); shape(); g.clip();
  g.fillStyle = "rgba(150,175,215,0.85)"; g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x + r * 1.1, y + r * 0.55); g.arc(x + r * 0.15, y + r * 0.55, r * 1.05, 0, Math.PI * 2); } g.fill();
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 0; i < 6; i++) { const x = 100 + Math.random() * 280, y = 110 + Math.random() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 8, x + 60 + Math.random() * 40, y - 2); g.stroke(); }
  g.restore(); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function clouds(th, n) {
  // cuatro dibujos de nube; todas las nubes de un mismo dibujo en una sola malla (planos que miran al circuito):
  // 4 llamadas de dibujo por vista en lugar de 26
  const texs = [cloudTex(), cloudTex(), cloudTex(), cloudTex()];
  const grp = new THREE.Group(), tint = col(th.cloud), air = col(th.sky[1]);
  const per = texs.map(() => []);
  for (let i = 0; i < 26; i++) {
    const a = n.rnd() * Math.PI * 2, d = 2500 + n.rnd() * 6000, s = 800 + n.rnd() * 1300, w = s * (1.2 + n.rnd() * 0.5), h = s * 0.62;
    const g = new THREE.PlaneGeometry(w, h); g.rotateY(-a - Math.PI / 2); g.translate(Math.cos(a) * d, 600 + n.rnd() * 900, Math.sin(a) * d);
    g.userData.d = d; per[i % 4].push(g);
  }
  per.forEach((list, k) => {
    let nv = 0; for (const g of list) nv += g.attributes.position.count;
    const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), cl = new Float32Array(nv * 3), idx = []; let o = 0;
    for (const g of list) { pos.set(g.attributes.position.array, o * 3); uv.set(g.attributes.uv.array, o * 2); { const c = tint.clone().lerp(air, 0.55 * smooth(3200, 8500, g.userData.d)); for (let i = 0; i < g.attributes.position.count; i++) cl.set([c.r, c.g, c.b], (o + i) * 3); }   // las lejanas, del color del aire
      for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("color", new THREE.BufferAttribute(cl, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texs[k], vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 1; grp.add(m);   // sobre las sombras de las montañas
  });
  return grp;
}

/** El fondo pintado, por capas (como los decorados de dibujos animados): tres filas de montañas recortadas, cada una más clara y más
    del color del aire, con un banco de bruma al pie que las despega de la de delante. Encima, en una sola malla, la cara en sombra
    de cada cumbre y un filo de luz en la que mira al sol. En la costa solo tierra adentro (al norte); en el cañón, mesetas. */
function paintedRidges(th, def, n, cx, cz) {
  const out = [], sky = col(th.sky[1]), fog = col(th.fog[0]), SD = new THREE.Vector3(...th.sun).normalize(), blocks = def.theme === "city" || def.theme === "port";
  const LAY = { coast: ["#5f8a62", "#86ae9c", "#b0d0ca"], forest: ["#4f6a52", "#76909c", "#a5bacb"], canyon: ["#8e3f32", "#bc6a54", "#dea08a"], city: ["#5e80a0", "#88a6be", "#b6cfdc"],
    snow: ["#6a82a4", "#92a9c6", "#c0d0e2"], tropic: ["#357544", "#62987a", "#98c2b2"], park: ["#5f945a", "#86ae9e", "#b2d2cc"], port: ["#6e7c8a", "#92a0ae", "#b8c6d0"],
    japan: ["#7c6a92", "#a090b4", "#cbbfd6"], canals: ["#8e7c6c", "#b2a290", "#d6c8b8"], jungle: ["#27553a", "#48785c", "#7a9c84"], vineyard: ["#7e8250", "#a49a74", "#cbbf9a"],
    mountain: ["#566c84", "#8096ae", "#e2eaf2"], savanna: ["#7c4c44", "#aa7258", "#d8a07a"], fjord: ["#3e5468", "#647a90", "#9aaaba"], desert: ["#b67c50", "#d2a072", "#ecc8a0"] }[def.theme] || ["#6e8674", "#94a89a", "#bacaba"];
  const rt = th.ridge || [1, 1, 1], tint = (c, L) => { c.setRGB(c.r * rt[0], c.g * rt[1], c.b * rt[2]); if (th.ridgeMix) c.lerp(th.ridgeMix[0], th.ridgeMix[1] * (0.7 + L * 0.15)); return c; };
  const op = [], oc = [], dark = tint(col("#2a2f5e"), 0), glow = col(th.sunCol).lerp(col("#ffffff"), 0.35);   // la malla de sombras y luces: posición y color con alfa
  const quad = (p, c) => { for (const i of [0, 1, 2, 0, 2, 3]) { op.push(...p[i]); oc.push(...c[i]); } };
  for (let L = 0; L < 3; L++) {
    const R = 6000 + L * 4000, N = def.theme === "city" ? 1200 : 240, base = 120 + L * 300, amp = [650, 1300, 2300][L], H = new Float32Array(N + 1), pos = [], idx = [], cl = [];
    const c0 = tint(col(LAY[L]).lerp(fog, 0.02 + L * 0.13), L), mist = fog.clone().lerp(sky, 0.35), lo = 40 + L * 160, hi = base + amp * 0.62;
    const air = y => (0.86 - L * 0.06) * (1 - smooth(lo, hi, y)), at = (k, r) => { const a = k / N * Math.PI * 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; };
    for (let k = 0; k <= N; k++) {
      const a = k / N * Math.PI * 2, [x, z] = at(k, R);
      let h = base + amp * (0.45 + 0.55 * n.ridge(Math.cos(a) * (3 + L) + L * 7, Math.sin(a) * (3 + L), 4));
      if (def.theme === "coast") h *= smooth(0.25, -0.35, Math.sin(a));            // el mar, al sur: sin montañas
      if (def.theme === "canyon") h = Math.round(h / 260) * 260 * 0.8 + h * 0.2;     // mesetas: escalones de techo plano
      if (def.theme === "city") { const b = Math.floor(k / (2 + (L % 2))); h = (L === 0 ? 120 : 250) + (L + 1) * 260 * Math.pow(Math.abs(Math.sin(b * 12.9898 + L * 4.1) * 43758.5) % 1, 1.6); }   // rascacielos: azoteas planas
      if ((def.theme === "forest" || def.theme === "snow") && L === 2) h *= def.theme === "snow" ? 1.5 : 1.25;
      if (def.theme === "snow" && L === 1) h *= 1.25;
      if (def.theme === "port") { const b = Math.floor(k / 3); h = L === 0 ? 80 + 160 * Math.pow(Math.abs(Math.sin(b * 7.3) * 43758.5) % 1, 2) : h * 0.5; }
      if (def.theme === "tropic") { const a2 = Math.atan2(-900 - cz, -1100 - cx), da = Math.abs(Math.atan2(Math.sin(a - a2), Math.cos(a - a2))); if (L === 2) h = Math.max(h * 0.5, 2600 * Math.max(0, 1 - da / 0.35) - (da < 0.05 ? 300 : 0)); }
      H[k] = h;
      for (const y of [-400, Math.min(h, lo), Math.min(h, (lo + hi) / 2), h]) { const c = c0.clone().lerp(mist, blocks ? air(y) * 0.6 : air(y)); pos.push(x, y, z); cl.push(c.r, c.g, c.b); }   // al pie, bruma; arriba, su color
      if (k) for (let j = 0; j < 3; j++) { const q = (k - 1) * 4 + j; idx.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: true }));
    m.renderOrder = -1; m.frustumCulled = false; m.userData.top = H; m.userData.R = R; out.push(m);
    const V = (k, y, r) => { const [x, z] = at(k, R * r); return [x, y, z]; }, D = (y, al) => [dark.r, dark.g, dark.b, al * (1 - air(y) / 0.9) * (1 - L * 0.22)], G = al => [glow.r, glow.g, glow.b, al * (1 - L * 0.2)];
    if (def.theme === "city" || (blocks && L === 0)) {   // edificios: el canto en sombra y, de noche, alguna ventana encendida
      const w = def.theme === "city" ? 2 + (L % 2) : 3;
      for (let k = w - 1; k < N; k += w) { const y = Math.min(H[k], H[k - 1] ?? H[k]); quad([V(k - 0.55, -50, 0.998), V(k, -50, 0.998), V(k, y, 0.998), V(k - 0.55, y, 0.998)], [D(0, 0.3), D(0, 0.3), D(y, 0.3), D(y, 0.3)]); }
      if (th.night && L < 2) for (let q = 0; q < 420; q++) { const k = Math.floor(n.rnd() * N / w) * w + 0.25 + n.rnd() * (w - 1.7), y = 50 + n.rnd() * (H[Math.floor(k)] - 90); if (y < 60) continue; const c = [1, 0.86, 0.55, 0.85 - L * 0.3], s = 0.32, t = 22 + L * 12; quad([V(k, y, 0.997), V(k + s, y, 0.997), V(k + s, y + t, 0.997), V(k, y + t, 0.997)], [c, c, c, c]); }
    } else {
      const wr = k => ((k % N) + N) % N, h = k => { const f = Math.floor(k), t = k - f; return H[wr(f)] * (1 - t) + H[wr(f + 1)] * t; };
      for (let k = 0; k < N; k++) {
        if (!(H[k] >= H[wr(k - 1)] && H[k] > H[wr(k + 1)] && H[k] > Math.max(H[wr(k - 2)], H[wr(k + 2)]) - 1)) continue;   // una cumbre
        const a = k / N * Math.PI * 2, dir = -Math.sin(a) * SD.x + Math.cos(a) * SD.z > 0 ? -1 : 1;                        // hacia dónde cae su sombra
        const walk = s => { let e = 1, best = H[k], j = 0; for (; e < 26; e++) { const y = H[wr(k + s * e)]; if (y < best) { best = y; j = e; } else if (y > best + amp * 0.09) break; } return [j, best]; };
        const [ns, vs] = walk(dir), [nl, vl] = walk(-dir);
        if (ns && H[k] - vs > amp * 0.12) {
          const M = Math.max(8, ns * 3), dh = H[k] - vs, lowY = t => { const e = smooth(0.5, 1, t); return Math.min(h(k + dir * ns * t), H[k] - (dh * 1.3 + amp * 0.2) * Math.pow(t, 0.42) * (1 - e) - dh * e + (t > 0 && t < 1 ? Math.sin(t * 19 + k * 1.7) * amp * 0.018 : 0)); };   // baja en picado desde la cumbre y vuelve al valle
          for (let i = 0; i < M; i++) { const t0 = i / M, t1 = (i + 1) / M, k0 = k + dir * ns * t0, k1 = k + dir * ns * t1, y0 = lowY(t0), y1 = lowY(t1); quad([V(k0, y0, 0.998), V(k1, y1, 0.998), V(k1, h(k1), 0.998), V(k0, h(k0), 0.998)], [D(y0, 0.3), D(y1, 0.3), D(h(k1), 0.3), D(h(k0), 0.3)]); }
        }
        if (nl && H[k] - vl > amp * 0.12 && !th.ridgeMix) {   // el filo de luz: gordo en la cumbre, se afina al bajar
          const M = nl * 2, tk = amp * 0.05;
          for (let i = 0; i < M; i++) { const t0 = i / M, t1 = (i + 1) / M, k0 = k - dir * nl * t0, k1 = k - dir * nl * t1; quad([V(k0, h(k0) - tk * (1 - t0), 0.998), V(k1, h(k1) - tk * (1 - t1), 0.998), V(k1, h(k1), 0.998), V(k0, h(k0), 0.998)], [G(0.42 * (1 - t0)), G(0.42 * (1 - t1)), G(0.42 * (1 - t1)), G(0.42 * (1 - t0))]); }
        }
      }
    }
    // nieve en las cumbres (la capa del fondo)
    if (["forest", "snow", "mountain"].includes(def.theme) && L === 2) {
      const sp = [], sc = [], si = [], white = tint(col("#f8fafd").lerp(fog, 0.18), L);
      for (let k = 0; k <= N; k++) { const [x, z] = at(k, R * 0.999), y = H[k], sn = y - Math.max(90, (y - 420) * 0.32) + Math.sin(k * 2.3) * 60; sp.push(x, Math.min(sn, y), z, x, y, z); sc.push(white.r, white.g, white.b, white.r, white.g, white.b); if (k) { const q = (k - 1) * 2; si.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); g2.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3)); g2.setIndex(si);
      const m2 = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m2.frustumCulled = false; out.push(m2);
    }
  }
  out.reverse();   // las de atrás primero
  if (op.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(op, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(oc, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.frustumCulled = false; out.push(m);
  }
  return out;
}

/**
 * def: el circuito (rc-circuits) · T: su pista. Devuelve { group, sun, follow, bg: [objetos del fondo], fog, info, tick(t) }
 */
/** De salida a meta: el relieve sigue al recorrido (la media de las alturas de la pista, más peso cuanto más cerca), con lomas y,
 *  alrededor, montañas; así el valle queda abajo y la cima arriba. def.snow: la nieve, a partir de cierta altura */
function climb(th, T, def) {
  const K = []; for (let i = 0; i < T.n; i += 14) K.push([T.x[i], T.z[i], T.y[i]]);
  let cx = 0, cz = 0; for (const [x, z] of K) { cx += x / K.length; cz += z / K.length; }
  let hx = 0, hz = 0; for (const [x, z] of K) { hx = Math.max(hx, Math.abs(x - cx)); hz = Math.max(hz, Math.abs(z - cz)); }
  const follow = (x, z) => { let a = 0, b = 0; for (const [kx, kz, ky] of K) { const w = 1 / ((x - kx) ** 2 + (z - kz) ** 2 + 1200) ** 1.6; a += ky * w; b += w; } return a / b; };
  if (["coast", "fjord", "jungle", "desert"].includes(def.theme)) return land(th, T, def.theme, { near: follow, K, cx, cz, out: (x, z) => Math.hypot(Math.max(0, Math.abs(x - cx) - hx), Math.max(0, Math.abs(z - cz) - hz)) });
  const top = K[T.y[0] > T.y[T.n - 1] ? 0 : K.length - 1], paint0 = th.paint;
  th.base = (n, x, z) => { const r = Math.hypot(x - cx, z - cz), view = smooth(150, 600, Math.hypot(x - top[0], z - top[1]));   // delante de la cima, despejado: se ve lejos
    const rx = Math.max(0, Math.abs(x - cx) - hx), rz = Math.max(0, Math.abs(z - cz) - hz), out = Math.hypot(rx, rz);   // lejos del recorrido, el terreno cae: la cima es lo más alto
    return (follow(x, z) - 3) * (1 - 0.9 * smooth(90, 620, out)) + 9 * n.fbm(x / 120, z / 120, 4) + 150 * smooth(300, 900, r) * view * smooth(0.25, 0.9, n.ridge(x / 300, z / 300, 4)); };
  th.far = (n, x, z) => -20 + 900 * smooth(0.2, 1, n.ridge(x / 700, z / 700, 5)) * smooth(1100, 3600, Math.hypot(x - cx, z - cz));
  if (def.snow) th.paint = (h, sl, n, x, z) => { const c = paint0(Math.min(h, 100), sl, n, x, z), k = n.n2(x / 22, z / 22); return c.lerp(new THREE.Color("#f4f8fb"), smooth(def.snow[0], def.snow[1], h + 9 * k) * (1 - 0.75 * smooth(0.75, 1.1, sl))); };
}

/** El relieve propio de cada recorrido abierto que no es de montaña: la costa y el fiordo (con el mar siguiendo a la pista por el sur),
 *  la selva (con agua bajo los puentes) y el desierto. «near» es la media de alturas que ya calcula climb() */
function land(th, T, theme, { near, K, cx, cz, out }) {
  const xE = T.x[T.n - 1], south = (x, d) => { let m = -1e9; for (const [kx, kz] of K) m = Math.max(m, kz - 0.8 * Math.max(0, Math.abs(x - kx) - 50)); return m + d + 12 * Math.sin(x / 70); };
  if (theme === "coast") {   // del puerto al cabo: el agua al sur y al este
    const shore = x => south(x, 36 + 62 * smooth(520, 260, x));
    th.base = (n, x, z) => { const sea = Math.max(smooth(0, 42, z - shore(x)), smooth(0, 42, x - xE - 78 - 10 * Math.sin(z / 40)));
      const h = Math.max(3, (near(x, z) - 3) * (1 - 0.5 * smooth(120, 600, out(x, z)))) + 7 * n.fbm(x / 120, z / 120, 4) * smooth(20, 90, shore(x) - z) + 60 * smooth(200, 600, cz - z) * smooth(-0.2, 0.8, n.fbm(x / 260, z / 260, 3));
      return h + (-16 - h) * sea; };
    th.far = (n, x, z) => -30 + (90 + 380 * smooth(cz - 600, cz - 3200, z) * (0.6 + 0.4 * n.ridge(x / 900, z / 900, 4))) * smooth(cz + 100, cz - 700, z) * smooth(xE + 200, xE - 700, x);
  } else if (theme === "fjord") {   // el brazo de mar al sur, la otra orilla enfrente y las montañas detrás
    th.base = (n, x, z) => { const s = z - south(x, 38 + 46 * Math.max(smooth(330, 150, x), smooth(xE - 330, xE - 200, x))), h = Math.max(4, near(x, z) - 3) + 5 * n.fbm(x / 110, z / 110, 4) + 130 * smooth(70, 380, out(x, z)) * smooth(-40, -160, s) * (0.55 + 0.45 * n.ridge(x / 180, z / 180, 3));
      const op = smooth(270, 400, s); return (h + (-18 - h) * smooth(0, 34, s)) * (1 - op) + op * (90 + 60 * n.ridge(x / 170, z / 170, 3)); };
    th.far = (n, x, z) => { const s = z - south(x, 38 + 46 * Math.max(smooth(330, 150, x), smooth(xE - 330, xE - 200, x))); return s > 0 && s < 270 ? -30 : 120 + 800 * (0.5 + 0.5 * n.ridge(x / 600, z / 600, 4)) * smooth(600, 2200, Math.hypot(x - cx, z - cz)); };
  } else if (theme === "jungle") {   // colinas verdes y, bajo cada puente, un río que se ensancha
    const riv = []; for (let i = 1; i < T.n; i++) if (T.br[i] && !T.br[i - 1]) { let j = i; while (j < T.n - 1 && T.br[j]) j++; const m = (i + j) >> 1; riv.push([T.x[m], T.z[m], T.tx[m], T.tz[m]]); }
    th.base = (n, x, z) => { let h = Math.max(4.5, near(x, z) - 3 + 7 * n.fbm(x / 90, z / 90, 5)) + 70 * smooth(120, 480, out(x, z)) * (0.6 + 0.4 * n.ridge(x / 150, z / 150, 3));
      for (const [rx, rz, tx, tz] of riv) { const a = (x - rx) * tx + (z - rz) * tz, b = -(x - rx) * tz + (z - rz) * tx, w = Math.abs(a + 9 * Math.sin(b / 26)) + 40 * smooth(70, 130, Math.abs(b)); h += (-3 - h) * smooth(27, 13, w); }
      return h; };
    th.far = (n, x, z) => 60 + 700 * (0.5 + 0.5 * n.ridge(x / 500, z / 500, 4)) * smooth(650, 2000, Math.hypot(x - cx, z - cz));
  } else if (theme === "desert") {   // dunas suaves que siguen al recorrido y crecen al alejarse
    th.base = (n, x, z) => { const w = smooth(20, 200, out(x, z)); return Math.max(5, (near(x, z) - 3) * (1 - 0.4 * smooth(120, 600, out(x, z)))) + (5 + 9 * w) * Math.max(0, Math.sin(x / 70 + 2 * n.n2(x / 300, z / 300)) * Math.sin(z / 90 + 1)) + 2 * (1 + n.fbm(x / 120, z / 120, 3)); };
  }
}

/** Bajo cada puente de madera de un circuito cerrado que no tenga ya agua debajo, un canal (recto en la ciudad de los canales, con
 *  curvas en los demás) que llega hasta cerca de otro tramo de pista o hasta que se pierde de vista */
function channels(th, T, def, n) {
  const C = [], straight = def.theme === "canals", W = th.water;
  for (let i = 1; i < T.n; i++) if (T.br[i] && !T.br[i - 1]) {
    let j = i; while (j < T.n - 1 && T.br[j]) j++;
    const m = (i + j) >> 1, x = T.x[m], z = T.z[m], tx = T.tx[m], tz = T.tz[m]; if (th.base(n, x, z) < W - 1) continue;
    const reach = sg => { for (let b = 0; b <= 300; b += 6) { const px = x - tz * b * sg, pz = z + tx * b * sg; for (let k = 0; k < T.n; k += 3) if (!T.br[k] && Math.hypot(T.x[k] - px, T.z[k] - pz) < 29) return b; } return 300; };
    C.push([x, z, tx, tz, reach(1), reach(-1)]);
  }
  if (!C.length) return; const base = th.base;
  th.base = (q, x, z) => { let h = base(q, x, z);
    for (const [cx, cz, tx, tz, p, m] of C) { const b = -(x - cx) * tz + (z - cz) * tx, L = b > 0 ? p : m, B = Math.abs(b); if (B > L + 14) continue;
      const a = Math.abs((x - cx) * tx + (z - cz) * tz + (straight ? 0 : 9 * Math.sin(b / 26))) + 26 * smooth(L - 12, L + 14, B); h += (Math.min(h, W - 3.5) - h) * (straight ? smooth(17, 13, a) : smooth(26, 13, a)); }
    return h; };
}

// ── Donde la pista pasa por encima de sí misma ──
/** El suelo alrededor del cruce: taludes suaves entre la pista de abajo y las rampas de arriba, y siempre por debajo del tablero */
function overGround({ T, H, DG, I, LAT, NX, NZ, CELL, x0, z0 }) {
  const near = new Set(), cap = new Map();
  for (let i = 0; i < T.n; i++) if (T.over[i]) {
    const ci = Math.round((T.x[i] - x0) / CELL), cj = Math.round((T.z[i] - z0) / CELL), r = 12;
    for (let b = Math.max(1, cj - r); b <= Math.min(NZ - 2, cj + r); b++) for (let a = Math.max(1, ci - r); a <= Math.min(NX - 2, ci + r); a++) {
      const k = b * NX + a, g = I[k], d = Math.hypot(x0 + a * CELL - T.x[i], z0 + b * CELL - T.z[i]), fl = g >= 0 ? T.hw[g] + T.edge[g] + 1.2 : 0;
      if (g >= 0 && Math.abs(LAT[k]) < fl && DG[k] < fl + 2) continue;   // bajo el asfalto no se toca
      near.add(k); if (d < T.hw[i] + T.edge[i] + 4) cap.set(k, Math.min(cap.get(k) ?? 1e9, T.y[i] - 1.6));
    }
  }
  const L = [...near];
  for (let q = 0; q < 60; q++) { for (const k of L) H[k] = H[k] * 0.4 + 0.15 * (H[k - 1] + H[k + 1] + H[k - NX] + H[k + NX]); for (const [k, y] of cap) H[k] = Math.min(H[k], y); }
}
/** El puente: losa con canto, y pilares que no pisan la pista de abajo */
function overBridge({ T, P, group, heightAt, theme }) {
  const C = { japan: ["#c0392b", "#8e2a22"], forest: ["#b9a88e", "#8d7d68"], snow: ["#c9ced6", "#949ca8"], canyon: ["#c98a5c", "#97603c"], city: ["#b4bac4", "#7f8794"], canals: ["#d3bfa0", "#a08a6c"] }[theme] || ["#c4bba8", "#928a7a"];
  const slab = new G(), at = (i, l, dy) => P(i, l, dy), H = 1.15, W = i => T.hw[i] + T.edge[i] + 0.45, col = [];
  for (let i = 0; i < T.n; i++) if (T.over[i]) {
    const j = wrapI(T, i + 1), a = W(i), b = W(j), o = [0, 0];
    for (const s of [1, -1]) { slab.quad(at(i, s * a, 0.12), at(j, s * b, 0.12), at(j, s * b, -H), at(i, s * a, -H), o, o, o, o); slab.quad(at(i, s * a, 0.12), at(j, s * b, 0.12), at(j, s * (b - 0.5), 0.12), at(i, s * (a - 0.5), 0.12), o, o, o, o); }
    slab.quad(at(i, a, -H), at(j, b, -H), at(j, -b, -H), at(i, -a, -H), o, o, o, o);
    for (const [q, r] of [[i, wrapI(T, i - 1)], [j, j]]) if (!T.over[r]) { const w = W(q); slab.quad(at(q, w, 0), at(q, -w, 0), at(q, -w, -H), at(q, w, -H), o, o, o, o); }
    if (i % 5 === 0) for (const s of [1, -1]) {
      const p = at(i, s * (a - 0.9), -H); let ok = true;
      for (let k = 0; k < T.n && ok; k++) if (!T.over[k] && T.y[k] < p[1] - 3 && Math.hypot(T.x[k] - p[0], T.z[k] - p[2]) < T.hw[k] + T.edge[k] + 1.6) ok = false;
      const g = heightAt(p[0], p[2]) - 1; if (ok && p[1] - g > 1.5) col.push([p[0], g, p[2], p[1] - g]);
    }
  }
  const m = slab.mesh(new THREE.MeshLambertMaterial({ color: C[0], side: THREE.DoubleSide }), true); if (m) { m.name = "overSlab"; group.add(m); }
  if (col.length) { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.9, 1, 12), new THREE.MeshLambertMaterial({ color: C[1] }), col.length), M = new THREE.Matrix4(); col.forEach(([x, y, z, h], q) => im.setMatrixAt(q, M.makeScale(1, h, 1).setPosition(x, y + h / 2, z))); im.castShadow = im.receiveShadow = true; im.name = "overPillars"; im.computeBoundingSphere(); group.add(im); }
}

export function buildScenery({ def, T, renderer, tod = "auto", weather = "clear", onProgress = () => { } }) {
  // S: el paisaje está dibujado a escala 1 y el circuito es S veces más grande: todo lo que tiene sitio fijo se multiplica por S
  const S = def.S || 1, th0 = THEMES[def.theme];
  const th = { ...th0, cloud: DEF_CLOUD[def.theme], base: (n, x, z) => th0.base(n, x / S, z / S), paint: (h, sl, n, x, z) => th0.paint(h, sl, n, x / S, z / S) };
  if (def.open) climb(th, T, def); else if (th.water != null) channels(th, T, def, makeNoise(th.seed));
  const env = def.env || ENV[def.theme] || {};   // cada circuito puede tener su hora y su tiempo (los segundos trazados)
  if (tod !== "fixed-off") { tod = env.tod || tod; weather = env.wx || weather; }   // la hora y el tiempo vienen con el circuito
  const todK = TOD[tod] ? tod : DEF_TOD[def.theme];
  if (todK !== DEF_TOD[def.theme]) {   // otra hora: su cielo, su niebla, su sol y su luz
    const P = TOD[todK];
    Object.assign(th, { sky: P.sky, fog: [P.fog, th0.fog[1] * (P.night ? 0.75 : 1), th0.fog[2]], sun: P.sun, sunCol: P.sunCol, sunI: P.sunI, hemi: P.hemi, cloud: P.cloud, ridge: P.ridge, night: !!P.night });
  }
  // el tiempo: el cielo y la niebla se vuelven grises (lluvia), blancos (niebla) o del color del polvo (viento)
  const WX = { mist: { c: "#f6dcb0", k: 0.1, f: [0.85, 0.95], sun: 1, hemi: 1.02 }, haze: { c: "#f2c48e", k: 0.22, f: [0.7, 0.8], sun: 0.95, hemi: 1.02 },
    rain: { c: "#87929e", k: 0.86, f: [0.45, 0.6], sun: 0.25, hemi: 0.75 }, fog: { c: "#dde2e4", k: 0.82, f: [0.08, 0.27], sun: 0.6, hemi: 1.08 }, wind: { c: th0.verge, k: 0.3, f: [0.8, 0.85], sun: 0.9, hemi: 1 } }[weather];
  if (WX) {
    const g = col(WX.c); if (th.night) g.multiplyScalar(0.22);
    const mixc = (h, k) => "#" + col(h).lerp(g, k).getHexString();
    th.sky = th.sky.map(c => mixc(c, WX.k * (weather === "wind" ? 0.6 : 1)));
    th.fog = [mixc(th.fog[0], WX.k), Math.max(12, th.fog[1] * WX.f[0]), Math.max(300, th.fog[2] * WX.f[1])];
    th.sunI *= WX.sun; th.hemi = [mixc(th.hemi[0], WX.k * 0.8), th.hemi[1], th.hemi[2] * WX.hemi];
    th.cloud = col(th.cloud).lerp(g, WX.k * 0.8).getHex(); th.ridgeMix = [g, WX.k * (weather === "fog" ? 1 : 0.7)];
    th.weather = weather;
  }
  const n = makeNoise(th.seed), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const group = new THREE.Group(), bg = [], ticks = [], crowds = [];
  let startLights = () => { };
  // ── caja y distancia a la pista ──
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
  const PAD = 420; x0 -= PAD; z0 -= PAD; x1 += PAD; z1 += PAD;
  const CELL = 4, NX = Math.ceil((x1 - x0) / CELL) + 1, NZ = Math.ceil((z1 - z0) / CELL) + 1;
  const D = new Float32Array(NX * NZ).fill(1e9), I = new Int32Array(NX * NZ).fill(-1), LAT = new Float32Array(NX * NZ);
  const R = 70, DG = T.over.some(Boolean) ? new Float32Array(NX * NZ).fill(1e9) : D;   // D: a cualquier trozo de pista; DG, I y LAT: al más cercano que se apoya en el suelo
  for (let i = 0; i < T.n; i++) {
    const ci = Math.round((T.x[i] - x0) / CELL), cj = Math.round((T.z[i] - z0) / CELL), r = Math.ceil(R / CELL);
    for (let b = Math.max(0, cj - r); b <= Math.min(NZ - 1, cj + r); b++) for (let a = Math.max(0, ci - r); a <= Math.min(NX - 1, ci + r); a++) {
      const k = b * NX + a, dx = x0 + a * CELL - T.x[i], dz = z0 + b * CELL - T.z[i], d = Math.hypot(dx, dz);
      if (d < D[k] && DG !== D) D[k] = d;
      if (d < DG[k] && !T.over[i]) { DG[k] = d; I[k] = i; LAT[k] = dx * -T.tz[i] + dz * T.tx[i]; }
    }
  }
  const distAt = (x, z) => { const a = Math.round((x - x0) / CELL), b = Math.round((z - z0) / CELL); return a < 0 || b < 0 || a >= NX || b >= NZ ? 1e9 : D[b * NX + a]; };
  // los puentes (no se rellena debajo): en el bosque, el tramo sobre el río
  const bridge = T.br;
  // ── el relieve cerca ──
  const H = new Float32Array(NX * NZ);
  for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) {
    const k = b * NX + a, x = x0 + a * CELL, z = z0 + b * CELL;
    let h = th.base(n, x, z);
    const i = I[k];
    if (i >= 0 && !bridge[i]) {
      // bajo el asfalto, el suelo un poco más hundido: el suelo va en celdas de 4 m y, en los cambios de rasante (saltos,
      // badenes), su interpolación asomaría por encima de la pista como un montón de arena
      const lat = Math.abs(LAT[k]), under = lat < T.hw[i] - 0.6 ? 0.7 : 0.08;
      const ty = T.y[i] - LAT[k] * Math.tan(T.bank[i]) - under, flat = T.hw[i] + T.edge[i] + 1.2;
      if (lat < flat && DG[k] < flat + 2) h = ty;
      else { const t = smooth(0, 34, DG[k] - flat); h = ty + (h - ty) * t; }
    } else if (i >= 0 && bridge[i]) {
      // bajo un puente, el suelo siempre bien por debajo del tablero (si no, asoma tierra entre las tablas)
      if (Math.abs(LAT[k]) < T.hw[i] + T.edge[i] + 2) h = Math.min(h, T.y[i] - 2.8);
    }
    H[k] = h;
  }
  if (DG !== D) overGround({ T, H, DG, I, LAT, NX, NZ, CELL, x0, z0 });
  const heightAt = (x, z) => {
    const fx = Math.min(Math.max((x - x0) / CELL, 0), NX - 1.001), fz = Math.min(Math.max((z - z0) / CELL, 0), NZ - 1.001);
    const a = Math.floor(fx), b = Math.floor(fz), u = fx - a, v = fz - b, k = b * NX + a;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
  };
  // dónde asentar algo de w×d (girado rot): en el punto más bajo de su planta (su zócalo baja hasta el suelo; nada queda en el aire)
  const seatY = (x, z, w, d, rot) => {
    let m = heightAt(x, z); const c = Math.cos(rot), sn = Math.sin(rot);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const lx = u * w / 2, lz = v * d / 2; m = Math.min(m, heightAt(x + lx * c + lz * sn, z - lx * sn + lz * c)); }
    return m - 0.05;
  };
  const slopeAt = (x, z) => Math.hypot(heightAt(x + 2, z) - heightAt(x - 2, z), heightAt(x, z + 2) - heightAt(x, z - 2)) / 4;
  onProgress(0.25);
  {
    const pos = new Float32Array(NX * NZ * 3), cl = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), idx = [];
    const verge = col(th.verge), tmp = new THREE.Color(), GRAVEL = col(def.theme === "canyon" ? "#e2c49a" : "#e6dcc4");
    for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) {
      const k = b * NX + a, x = x0 + a * CELL, z = z0 + b * CELL, h = H[k];
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
      const sl = Math.hypot((H[Math.min(k + 1, H.length - 1)] - H[Math.max(k - 1, 0)]), (H[Math.min(k + NX, H.length - 1)] - H[Math.max(k - NX, 0)])) / (2 * CELL);
      tmp.set(th.paint(h, sl, n, x, z));
      const i = I[k];
      if (i >= 0 && DG[k] < T.hw[i] + T.edge[i] + 2 && !bridge[i]) {
        // por fuera de las curvas, escapatoria de grava (clara y con puntitos); por dentro y en las rectas, el borde de siempre
        const outside = LAT[k] * T.scurv[i] < 0 && T.curv[i] > 0.012;
        tmp.lerp(outside ? GRAVEL : verge, 0.9);
      }
      tmp.multiplyScalar(0.97 + 0.05 * n.n2(x / 7, z / 7));
      cl[k * 3] = tmp.r; cl[k * 3 + 1] = tmp.g; cl[k * 3 + 2] = tmp.b;
    }
    for (let b = 0; b + 1 < NZ; b++) for (let a = 0; a + 1 < NX; a++) { const k = b * NX + a; idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(cl, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // el suelo en trozos de CH celdas (mismos vértices, índices propios): cada vista dibuja solo los que tiene delante y cerca
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: grainTex(aniso) }), CH = 80;
    for (let b0 = 0; b0 + 1 < NZ; b0 += CH) for (let a0 = 0; a0 + 1 < NX; a0 += CH) {
      const ci = [];
      for (let b = b0; b < Math.min(b0 + CH, NZ - 1); b++) for (let a = a0; a < Math.min(a0 + CH, NX - 1); a++) { const k = b * NX + a; ci.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
      const cg = new THREE.BufferGeometry();
      for (const name of ["position", "normal", "color", "uv"]) cg.setAttribute(name, g.attributes[name]);
      cg.setIndex(ci);
      const cx2 = x0 + (a0 + CH / 2) * CELL, cz2 = z0 + (b0 + CH / 2) * CELL; let ymin = 1e9, ymax = -1e9;
      for (let q = 0; q < ci.length; q += 6) { const y = pos[ci[q] * 3 + 1]; ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
      cg.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx2, (ymin + ymax) / 2, cz2), Math.hypot(CH * CELL * 0.71, (ymax - ymin) / 2 + 5));
      const m = new THREE.Mesh(cg, mat); m.receiveShadow = true; m.name = "ground"; group.add(m);
      // la versión lejana del mismo trozo: un vértice de cada dos (cuatro veces menos triángulos)
      const fi = [];
      for (let b = b0; b < Math.min(b0 + CH, NZ - 2); b += 2) for (let a = a0; a < Math.min(a0 + CH, NX - 2); a += 2) { const k = b * NX + a; fi.push(k, k + 2 * NX, k + 2, k + 2, k + 2 * NX, k + 2 * NX + 2); }
      const fg = new THREE.BufferGeometry(); for (const name of ["position", "normal", "color", "uv"]) fg.setAttribute(name, g.attributes[name]); fg.setIndex(fi); fg.boundingSphere = cg.boundingSphere;
      const mf = new THREE.Mesh(fg, mat); mf.receiveShadow = true; mf.name = "groundFar"; group.add(mf);
    }
  }
  // ── relieve lejano (fondo) ──
  {
    const S = 9000, N = 140, pos = [], cl = [], idx = [], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, haze = col(th.fog[0]);
    for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) {
      const x = cx - S + 2 * S * a / N, z = cz - S + 2 * S * b / N;
      const inside = x > x0 + 40 && x < x1 - 40 && z > z0 + 40 && z < z1 - 40;
      let h = inside ? -60 : Math.max(th.base(n, x, z) * smooth(9000, 2000, Math.hypot(x - cx, z - cz)), th.far(n, x, z) * (def.theme === "canyon" ? 0.7 : 0.3));   // bajo: detrás van las montañas pintadas
      if (!inside && x > x0 - 200 && x < x1 + 200 && z > z0 - 200 && z < z1 + 200) h = Math.min(h, th.base(n, x, z));
      pos.push(x, h, z);
      const c = col(th.paint(h, h > 120 ? 0.9 : 0.2, n, x, z));   // (paint devuelve un color)
      if (h > 380 && def.theme === "forest") c.set("#f4f6f8");
      c.lerp(haze, Math.min(0.85, 0.25 + Math.hypot(x - cx, z - cz) / 7000));
      cl.push(c.r, c.g, c.b);
    }
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = b * (N + 1) + a; idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const far = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    bg.push(far);
  }
  onProgress(0.45);
  // ── agua ──
  if (th.water != null) {
    const wn = waterNormal();
    const mk = size => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshPhongMaterial({
        color: def.theme === "coast" ? 0x2a7fae : def.theme === "tropic" ? 0x20b0c0 : def.theme === "port" ? 0x2f5a70 : 0x3d6f7a, specular: 0xffffff, shininess: 90, normalMap: wn, normalScale: new THREE.Vector2(0.6, 0.6),
        transparent: true, opacity: def.theme === "coast" ? 0.86 : 0.8 }));
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, th.water, (z0 + z1) / 2); m.receiveShadow = true;
      wn.repeat.set(size / 40, size / 40);
      return m;
    };
    group.add(mk(3200));
    if (def.theme === "coast" || def.theme === "tropic" || def.theme === "port") { const far = mk(40000); far.material = far.material.clone(); far.material.opacity = 1; bg.push(far); }
    ticks.push(t => { wn.offset.set(t * 0.01, t * 0.006); });
  }
  // ── la pista ──
  const road = new G(), curbs = new G(), wall = new G(), deck = new G();
  const n0 = T.n, P = (i, lat, dy = 0) => { const j = wrapI(T, i); return [T.x[j] - T.tz[j] * lat, T.y[j] - lat * Math.tan(T.bank[j]) + dy, T.z[j] + T.tx[j] * lat]; };
  for (let i = 0; i < (T.loop ? n0 : n0 - 1); i++) {
    const j = wrapI(T, i + 1), va = T.s[i] / 9, vb = (j === 0 ? T.len : T.s[j]) / 9;
    const hwA = T.hw[i], hwB = T.hw[j];
    // en tiras a lo ancho: con un solo cuadrilátero de 14 m, en las curvas peraltadas los dos triángulos no quedaban en el mismo plano
    // y la textura se torcía en la diagonal (un dentado que se veía al acercarse)
    { const G0 = bridge[i] ? deck : road, NS = 6;
      for (let q = 0; q < NS; q++) { const f0 = q / NS * 2 - 1, f1 = (q + 1) / NS * 2 - 1, u0 = q / NS, u1 = (q + 1) / NS;
        G0.quad(P(i, hwA * f0, 0.02), P(i, hwA * f1, 0.02), P(j, hwB * f1, 0.02), P(j, hwB * f0, 0.02), [u0, va], [u1, va], [u1, vb], [u0, vb]); } }
    // pianos a los dos lados en toda la vuelta, pegados al asfalto por fuera (finos en las rectas, el doble en las curvas)
    if (!bridge[i]) for (const sg of [1, -1]) {
      const ua = T.s[i] / 2, ub = (j === 0 ? T.len : T.s[j]) / 2, ca = T.curbW ? T.curbW[i] : 0.65, cb = T.curbW ? T.curbW[j] : 0.65;
      curbs.quad(P(i, sg * (hwA - 0.05), 0.04), P(i, sg * (hwA + ca), 0.06), P(j, sg * (hwB + cb), 0.06), P(j, sg * (hwB - 0.05), 0.04), [ua, 0], [ua, 1], [ub, 1], [ub, 0]);
    }
    // muro (o barandilla del puente)
    for (const sg of [1, -1]) {
      // el texto se lee bien desde la pista en los dos muros: a la derecha, la textura va al revés
      const ea = T.hw[i] + T.edge[i], eb = T.hw[j] + T.edge[j], ua = -sg * T.s[i] / 48, ub = -sg * (j === 0 ? T.len : T.s[j]) / 48;
      const g = bridge[i] ? deck : wall, hgt = bridge[i] ? 1.1 : 0.95;
      const a0 = P(i, sg * (bridge[i] ? hwA + 1.2 : ea)), b0 = P(j, sg * (bridge[i] ? hwB + 1.2 : eb));
      g.quad(a0, b0, [b0[0], b0[1] + hgt, b0[2]], [a0[0], a0[1] + hgt, a0[2]], [ua, 0], [ub, 0], [ub, 1], [ua, 1]);
    }
  }
  // de salida a meta: un muro de lado a lado cierra las dos puntas
  if (!T.loop) for (const i of [0, n0 - 1]) { const w = T.hw[i] + T.edge[i], a0 = P(i, -w), b0 = P(i, w); wall.quad(a0, b0, [b0[0], b0[1] + 0.95, b0[2]], [a0[0], a0[1] + 0.95, a0[2]], [0, 0], [w / 24, 0], [w / 24, 1], [0, 1]); }
  const mRoad = new THREE.MeshLambertMaterial({ map: raceAsphalt(aniso), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mCurb = new THREE.MeshLambertMaterial({ map: curbTex(aniso), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mWall = new THREE.MeshLambertMaterial({ map: wallTex(aniso, { coast: "#2f7fbf", forest: "#c4682a", snow: "#2a6ab0", tropic: "#e0702a", park: "#d8338a", port: "#3a4a5a", japan: "#c0392b", canals: "#8e5bc4", jungle: "#3a8a3a", vineyard: "#8a3a5a", mountain: "#2f7fbf", savanna: "#d07a2a", fjord: "#2a6ab0", desert: "#c0602f" }[def.theme] || "#6a3a8a", def.theme), side: THREE.DoubleSide });
  const mDeck = new THREE.MeshLambertMaterial({ map: woodTex(aniso), side: THREE.DoubleSide });
  if (th.night) {   // de noche, los pianos y el muro devuelven la luz (bandas reflectantes): se ve bien por dónde va la pista
    mCurb.emissive = new THREE.Color(0xffffff); mCurb.emissiveMap = mCurb.map; mCurb.emissiveIntensity = 0.45;
    mWall.emissive = new THREE.Color(0xffffff); mWall.emissiveMap = mWall.map; mWall.emissiveIntensity = 0.3;
  }
  for (const [g, m, cast] of [[road, mRoad], [curbs, mCurb], [wall, mWall, true], [deck, mDeck, true]]) { const me = g.mesh(m, cast); if (me) group.add(me); }
  // marcas de goma en las curvas: dos rayas por la trazada (de fuera al vértice y otra vez fuera), finas y transparentes, en una sola malla
  {
    const sk = new G(), N = T.n, used = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const c = T.curv[i]; if (c < 0.014 || used[i] || T.ramp[i]) continue;
      let pk = true; for (let j = -8; j <= 8; j++) if (T.curv[wrapI(T, i + j)] > c) { pk = false; break; } if (!pk) continue;   // el vértice de la curva
      const ia = wrapI(T, i + 10), ins = Math.sign((T.x[ia] - T.x[i]) * -T.tz[i] + (T.z[ia] - T.z[i]) * T.tx[i]) || 1, L0 = 26, L1 = 18;
      for (let j = -L0; j <= L1; j++) used[wrapI(T, i + j)] = 1;
      for (const tyre of [-0.75, 0.75]) for (let j = -L0; j < L1; j++) {
        const a = wrapI(T, i + j), b = wrapI(T, a + 1); if (T.ramp[a] || T.ramp[b]) continue;
        const f = q => { const t = q < 0 ? q / L0 : q / L1, bump = 1 - t * t; return { lat: ins * (T.hw[wrapI(T, i + q)] * (-0.55 + 1.25 * bump)) + tyre, w: 0.13 * Math.sin(Math.min(1, (1 - Math.abs(t)) * 2.2) * Math.PI / 2) }; };
        const A = f(j), B = f(j + 1); if (A.w < 0.01 && B.w < 0.01) continue;
        sk.quad(P(a, A.lat - A.w, 0.045), P(a, A.lat + A.w, 0.045), P(b, B.lat + B.w, 0.045), P(b, B.lat - B.w, 0.045), [0, 0], [1, 0], [1, 1], [0, 1]);
      }
    }
    const me = sk.mesh(new THREE.MeshBasicMaterial({ color: 0x15131c, transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    if (me) { me.name = "skidMarks"; me.renderOrder = 1; group.add(me); }
  }
  if (DG !== D) overBridge({ T, P, group, heightAt, theme: def.theme });
  // pilares del puente
  if (bridge.some(Boolean)) {
    const pm = new THREE.MeshLambertMaterial({ color: 0x6b4a32 });
    for (let i = 0; i < n0; i += 6) if (bridge[i]) for (const sg of [1, -1]) {
      const p = P(i, sg * (T.hw[i] + 0.4)), gy = Math.min(th.water - 2, heightAt(p[0], p[2]));
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, p[1] - gy, 6), pm); c.position.set(p[0], (p[1] + gy) / 2, p[2]); c.castShadow = true; group.add(c);
    }
  }
  onProgress(0.6);
  // neumáticos en el exterior de las horquillas y carteles de curva antes de las cerradas
  const tyres = [], chev = [];
  for (let i = 0; i < n0; i += 2) {
    if (T.curv[i] > 0.03) {
      const sg = -Math.sign(T.scurv[i]);   // fuera de la curva
      const p = P(i, sg * (T.hw[i] + T.edge[i] + 1.1));   // detrás de la valla
      tyres.push([p[0], p[1], p[2], 0, 1, i % 4 ? "#ffffff" : "#d8332a"]);
    }
  }
  for (let i = 0; i < n0; i++) {   // inicio de una curva cerrada: cartel 50 m antes, por fuera
    const a = wrapI(T, i - 1);
    if (!T.custom && T.curv[i] > 0.035 && T.curv[a] <= 0.035) {   // (los circuitos propios tienen sus carteles en rc-signs)
      const k = wrapI(T, i - 22), sg = -Math.sign(T.scurv[i]), p = P(k, sg * (T.hw[k] + T.edge[k] - 0.2));
      chev.push({ p, yaw: Math.atan2(-T.tz[k], T.tx[k]), sg, flip: sg * Math.sign(T.scurv[i]) });
    }
  }
  scatter(group, "tyres", tyres);
  if (chev.length) {
    const mC = new THREE.MeshLambertMaterial({ map: chevronTex(aniso) }), pm = new THREE.MeshLambertMaterial({ color: 0x9aa0a6 });
    for (const c of chev) {
      const g = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), mC); panel.position.y = 2.4;
      // el cartel mira a los que llegan (−tangente) y las flechas apuntan hacia donde gira
      panel.rotation.y = -Math.PI / 2; if (c.sg < 0) panel.scale.x = -1;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), pm); post.position.y = 1.2;
      g.add(panel, post); g.position.set(c.p[0], c.p[1], c.p[2]); g.rotation.y = c.yaw; panel.castShadow = true;
      group.add(g);
    }
  }
  // ── salida: pórtico, gradas con público y banderas ──
  crowds.length = 0;
  for (const st0 of T.loop ? [0] : [T.startIdx, T.finishIdx]) {
    const isStart = st0 !== T.finishIdx, i = st0, w = T.hw[i] + T.edge[i] + 0.6, c = [T.x[i], T.y[i], T.z[i]], Nn = [-T.tz[i], 0, T.tx[i]];   // los pilares, detrás de la valla
    const arch = new THREE.Group(), mP = new THREE.MeshLambertMaterial({ color: 0x2d3034 });
    for (const sg of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7, 0.7), mP); p.position.set(sg * w, 3.5, 0); p.castShadow = true; arch.add(p); }
    const mB = new THREE.MeshLambertMaterial({ map: isStart ? TX.banner("OFFLINED KARTS", aniso) : TX.checker(aniso) });
    const ban = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 0.7, 1.6, 0.3), [mP, mP, mP, mP, mB, mB]); ban.position.y = 6.6; ban.castShadow = true; arch.add(ban);
    // el semáforo de salida, colgado del pórtico y mirando a la parrilla: tres rojos que se encienden uno a uno y el verde
    if (isStart) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 0.5), mP); box.position.set(0, 5.25, 0.35); arch.add(box);
      const hang = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), mP); hang.position.set(0, 5.95, 0.3); arch.add(hang);
      const lens = new THREE.CircleGeometry(0.42, 18), ring = new THREE.RingGeometry(0.42, 0.55, 18), mRing = new THREE.MeshBasicMaterial({ color: 0x15161a });
      const OFF = [0x3a1612, 0x3a1612, 0x3a1612, 0x123a1a], ON = [0xff3a2c, 0xff3a2c, 0xff3a2c, 0x3dff62];
      const lamps = [-1.65, -0.55, 0.55, 1.65].map((x, k) => {
        const m = new THREE.Mesh(lens, new THREE.MeshBasicMaterial({ color: OFF[k] })); m.position.set(x, 5.25, 0.61); arch.add(m);
        const r = new THREE.Mesh(ring, mRing); r.position.set(x, 5.25, 0.605); arch.add(r);
        // el halo, solo cuando está encendida
        const h = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18), new THREE.MeshBasicMaterial({ color: ON[k], transparent: true, opacity: 0.35, depthWrite: false })); h.position.set(x, 5.25, 0.63); h.visible = false; arch.add(h);
        return { m, h, k };
      });
      // n: cuántos rojos encendidos (0–3); "go": el verde; null: todo apagado
      startLights = st => { for (const L of lamps) { const on = st === "go" ? L.k === 3 : typeof st === "number" && L.k < st; L.m.material.color.setHex(on ? ON[L.k] : OFF[L.k]); L.h.visible = on; } };
    }
    // banderas a cuadros en lo alto de los postes, ondeando
    {
      const tex = TX.checker(aniso), fg = new THREE.PlaneGeometry(2.4, 1.6, 10, 4); fg.translate(1.2, 0, 0);
      const base = fg.attributes.position.array.slice();
      for (const sg of [1, -1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), mP); pole.position.set(sg * w, 8.3, 0); arch.add(pole);
        const geo = fg.clone(), f = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
        f.position.set(sg * w, 8.8, 0); f.rotation.y = sg > 0 ? Math.PI / 2 : -Math.PI / 2; arch.add(f);
        const pa = geo.attributes.position, ph = sg * 1.7;
        ticks.push(t => {   // la tela ondea (más fuerte hacia la punta)
          for (let q = 0; q < pa.count; q++) { const x = base[q * 3]; pa.array[q * 3 + 2] = Math.sin(t * 6 + x * 2.2 + ph) * 0.18 * x; pa.array[q * 3 + 1] = base[q * 3 + 1] - x * 0.04 * (1 + Math.sin(t * 2.3 + ph)); }
          pa.needsUpdate = true;
        });
      }
    }
    arch.position.set(...c); arch.rotation.y = Math.atan2(-Nn[2], Nn[0]); group.add(arch);
    const chk = new G(); chk.quad(P(i, -T.hw[i], 0.05), P(i, T.hw[i], 0.05), P(i + 1, T.hw[i + 1], 0.05), P(i + 1, -T.hw[i + 1], 0.05), [0, 0], [1, 0], [1, 1], [0, 1]);
    group.add(chk.mesh(new THREE.MeshLambertMaterial({ map: TX.checker(aniso), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
    // gradas a un lado de la recta de meta
    const side = def.theme === "coast" ? -1 : 1, people = [], flags = [];
    const mStand = new THREE.MeshLambertMaterial({ color: 0xb9bcc0 }), mRoof = new THREE.MeshLambertMaterial({ color: 0x3a6fa8 });
    // solo donde la recta de meta es recta de verdad (antes o después de la línea): si no, la grada se metería en la curva
    const wr = i => wrapI(T, st0 + i), flat = i => T.curv[wr(i)] < 0.006;
    let ahead = 0; while (ahead < 60 && flat(ahead + 1)) ahead++;
    let behind = 0; while (behind < 60 && flat(-behind - 1)) behind++;
    const ranges = []; for (let s0 = ahead - 22; s0 >= -behind + 2 && ranges.length < 2; s0 -= 26) if (s0 > 4 || s0 + 20 < -3) ranges.push([s0, s0 + 20]);
    for (const [from, to] of ranges) {
      const k0 = from, k1 = to, mid = wr(Math.round((k0 + k1) / 2)), off = side * (T.hw[mid] + T.edge[mid] + 4.5);
      const base = P(mid, off), yaw = Math.atan2(-T.tz[mid], T.tx[mid]), len = (k1 - k0) * 2;
      const st = new THREE.Group();
      for (let r = 0; r < 5; r++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6 + r * 0.6, 1.1), mStand); step.position.set(0, (0.6 + r * 0.6) / 2, side * r * 1.1); step.castShadow = true; step.receiveShadow = true; st.add(step);
        for (let q = 0; q < len / 0.9; q++) if (hash(q, r + from) > 0.25) people.push([q * 0.9 - len / 2 + 0.45, 0.6 + r * 0.6, side * r * 1.1, r]);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 0.25, 6.5), mRoof); roof.position.set(0, 5.6, side * 2.4); roof.castShadow = true; st.add(roof);
      for (const e of [-1, 1]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.6, 6), mP); pole.position.set(e * len / 2, 2.8, side * 5); st.add(pole); }
      mergeColored(st);   // la grada entera, una malla
      st.position.set(base[0], base[1], base[2]); st.rotation.y = yaw; group.add(st); st.updateMatrixWorld(true);
      const v = new THREE.Vector3(), CC = ["#d94a3a", "#3f7fd0", "#e0a020", "#3aa35b", "#f2f2f2", "#8e5bc4", "#1d1f22", "#e06aa0"];
      const lst = people.splice(0).map(([x, y, z], q) => { v.set(x, y, z).applyMatrix4(st.matrixWorld); return [v.x, v.y, v.z, yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 1, CC[Math.floor(hash(x, z + q) * CC.length)]]; });
      crowds.push({ ims: scatter(group, "person", lst, { shadow: false, keepOrder: true }), list: lst, c: base, r: len / 2 });
      for (let q = 0; q < 4; q++) { const fp = P(wr(k0 + q * 6), side * (T.hw[wr(k0)] + T.edge[wr(k0)] + 1.2)); flags.push([fp[0], fp[1], fp[2], yaw, 1, ["#d94a3a", "#f2f2f2", "#3f7fd0", "#e0a020"][q]]); }
    }
    scatter(group, "flag", flags, { double: true });
  }
  onProgress(0.7);
  // ── decoración de cada paisaje ──
  const clear = (x, z, m = 4) => { const d = distAt(x, z); if (d > 1e8) return false; const i = nearestI(x, z); return d > (i >= 0 ? T.hw[i] + (m >= 2 ? Math.max(4, T.edge[i]) : T.edge[i]) : 12) + m; };   // lo grande (m ≥ 2), siempre a 4 m como poco: donde el arcén se estrecha, copas y casas asomarían a la pista
  const nearestI = (x, z) => { const a = Math.round((x - x0) / CELL), b = Math.round((z - z0) / CELL); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : I[b * NX + a]; };
  const scat = (step, test, jitter = 0.8) => {
    const out = [];
    for (let z = z0 + 20; z < z1 - 20; z += step) for (let x = x0 + 20; x < x1 - 20; x += step) {
      const jx = x + (hash(x, z) - 0.5) * step * jitter * 2, jz = z + (hash(z, x) - 0.5) * step * jitter * 2;
      const r = test(jx, jz, heightAt(jx, jz)); if (r) out.push([jx, heightAt(jx, jz) - 0.1, jz, ...r]);
    }
    return out;
  };
  const W = th.water ?? -999;
  if (def.theme === "coast") {
    const greens = ["#4f7a33", "#5d8a3a", "#6b8f3e"];
    scatter(group, "palm", scat(26, (x, z, h) => h > 4.3 && h < 12 && z > -30 * S && z < 130 * S && clear(x, z, 3) && hash(x * 3, z) > 0.45 ? [hash(z, x) * 6, 0.9 + hash(x, z * 2) * 0.35, greens[Math.floor(hash(x, z) * 3)]] : null));
    scatter(group, "stonePine", scat(30, (x, z, h) => h > 10 && slopeAt(x, z) < 0.5 && clear(x, z, 6) && n.n2(x / 90, z / 90) > -0.1 && hash(x, z * 3) > 0.35 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.5, greens[Math.floor(hash(z, x) * 3)]] : null));
    scatter(group, "bush", scat(14, (x, z, h) => h > 6 && clear(x, z, 2) && n.n2(x / 40, z / 40) > 0.15 && hash(x, z) > 0.5 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.8, hash(x * 7, z) > 0.75 ? "#d0508a" : "#6f8a3a"] : null));
    // pueblo blanco: casas en la ladera, cerca de la subida
    const KINDS = { house1: [8, 7], house2: [9, 8], house3: [7, 7] }, roofs = ["#b0563d", "#a24a32", "#c0663f", "#b8603e"];
    const byKind = { house1: [], house2: [], house3: [] }, placed = [];
    for (const [x, y, z, rot, kind, sc, rc] of scat(14, (x, z, h) => z < -60 * S && z > -230 * S && x > 20 * S && x < 175 * S && clear(x, z, 10) && distAt(x, z) < 80 && slopeAt(x, z) < 0.45 && hash(x, z) > 0.3
      ? [Math.round(hash(z, x) * 4) * Math.PI / 2 + 0.16 * (hash(x, x) - 0.5), ["house1", "house2", "house3"][Math.floor(hash(z, z) * 3)], 0.9 + hash(x, z) * 0.25, roofs[Math.floor(hash(x, z * 5) * roofs.length)]] : null)) {
      const [w, d] = KINDS[kind], rr = Math.hypot(w, d) * sc / 2;
      if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr + rr + 1.5)) continue;   // sin casas metidas unas en otras
      placed.push([x, z, rr]);
      byKind[kind].push([x, seatY(x, z, w * sc, d * sc, rot), z, rot, sc, kind === "house3" ? "#f5f2ea" : rc]);
    }
    for (const k in byKind) scatter(group, k, byKind[k]);
    // sombrillas en la playa y barcos de vela
    const umb = ["#d94a3a", "#f2c230", "#3f7fd0", "#ffffff", "#3aa35b"];
    scatter(group, "umbrella", scat(9, (x, z, h) => z > 112 * S && h > 1.4 && h < 4.6 && clear(x, z, 4) && hash(x, z) > 0.55 ? [0, 1, umb[Math.floor(hash(z, x) * umb.length)]] : null));
    const boats = []; for (let k = 0; k < 14; k++) boats.push([n.rnd() * 1400 - 400, 0, 260 + n.rnd() * 900, n.rnd() * 6, 1.4 + n.rnd(), "#ffffff"]);
    scatter(group, "boat", boats, { double: true });
    // el faro, en el cabo
    const lx = 190 * S, lz = -262 * S, ly = heightAt(lx, lz), lh = new THREE.Group();
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(2.4 - k * 0.18, 2.6 - k * 0.18, 3.6, 16), new THREE.MeshLambertMaterial({ color: k % 2 ? 0xc8352d : 0xf4f2ec })); s.position.y = 1.8 + k * 3.6; s.castShadow = true; lh.add(s); }
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12), new THREE.MeshLambertMaterial({ color: 0xfff4c8, emissive: 0x806a2a })); lamp.position.y = 23; lh.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.8, 12), new THREE.MeshLambertMaterial({ color: 0x2d3034 })); cap.position.y = 25.1; lh.add(cap);
    lh.position.set(lx, ly - 0.5, lz); if (distAt(lx, lz) > 20) group.add(lh);
  } else if (def.theme === "forest") {
    const autumn = ["#d9541e", "#e8892a", "#f0b42c", "#b8321c", "#c96a28", "#9c3a1c"], pines = ["#2f5a32", "#3a6838", "#24492b"];
    const dens = (x, z) => n.n2(x / 70, z / 70);
    scatter(group, "maple", scat(10, (x, z, h) => h > W + 1 && clear(x, z, 4) && dens(x, z) > -0.25 && slopeAt(x, z) < 0.9 && hash(x, z) > 0.35 ? [hash(z, x) * 6, 0.85 + hash(x, z) * 0.5, autumn[Math.floor(hash(x * 3, z) * autumn.length)]] : null));
    scatter(group, "pine", scat(12, (x, z, h) => h > 16 && clear(x, z, 4) && dens(x, z) < 0.2 && hash(z * 2, x) > 0.45 ? [hash(z, x) * 6, 0.9 + hash(x, z) * 0.6, pines[Math.floor(hash(x, z * 3) * 3)]] : null));
    scatter(group, "birch", scat(18, (x, z, h) => h > W + 0.8 && h < 16 && clear(x, z, 3) && hash(x, z * 7) > 0.6 ? [hash(z, x) * 6, 0.9 + hash(x, z) * 0.3, hash(x, z) > 0.5 ? "#f2c230" : "#e0a020"] : null));
    scatter(group, "bush", scat(9, (x, z, h) => h > W + 0.5 && clear(x, z, 2) && hash(x * 5, z) > 0.7 ? [hash(z, x) * 6, 0.6 + hash(x, z) * 0.6, autumn[Math.floor(hash(z, x * 3) * autumn.length)]] : null));
    scatter(group, "rock", scat(16, (x, z, h) => clear(x, z, 3) && hash(x, z * 9) > 0.86 ? [hash(z, x) * 6, 0.6 + hash(x, z) * 1.4, "#8d8a84"] : null));
    // embarcadero
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 26), new THREE.MeshLambertMaterial({ map: woodTex(aniso) })); pier.position.set(68 * S, W + 0.6, 72 * S); pier.castShadow = true; if (distAt(68 * S, 72 * S) > 30) group.add(pier);
  } else if (def.theme === "canyon") {
    const cac = scat(16, (x, z, h) => clear(x, z, 4) && slopeAt(x, z) < 0.3 && hash(x, z) > 0.72 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 0.6] : null);
    scatter(group, "cactus", cac);
    scatter(group, "bush", scat(11, (x, z, h) => clear(x, z, 2) && slopeAt(x, z) < 0.4 && hash(x * 5, z) > 0.75 ? [hash(z, x) * 6, 0.5 + hash(x, z) * 0.5, "#8a7a44"] : null));
    scatter(group, "rock", scat(13, (x, z, h) => clear(x, z, 3) && hash(x, z * 9) > 0.8 ? [hash(z, x) * 6, 0.8 + hash(x, z) * 2.5, hash(z, x) > 0.5 ? "#b0583a" : "#c98a5a"] : null));
    // el arco de roca sobre las eses
    let ai = 0, bd = Infinity; for (let i = 0; i < n0; i++) { const d = Math.hypot(T.x[i] - 138 * S, T.z[i] - 135 * S); if (d < bd) { bd = d; ai = i; } }
    const r = T.hw[ai] + T.edge[ai] + 5, arch = new THREE.Mesh(new THREE.TorusGeometry(r, 3.6, 10, 28, Math.PI), new THREE.MeshLambertMaterial({ color: 0xb35a34 }));
    const ap = arch.geometry.attributes.position; for (let k = 0; k < ap.count; k++) ap.setXYZ(k, ap.getX(k) + n.n2(k * 0.7, 1) * 0.9, ap.getY(k) + n.n2(1, k * 0.7) * 0.9, ap.getZ(k) * 1.4); arch.geometry.computeVertexNormals();
    arch.position.set(T.x[ai], T.y[ai] - 1, T.z[ai]); arch.rotation.y = Math.atan2(-T.tz[ai], T.tx[ai]) + Math.PI / 2; arch.castShadow = true; group.add(arch);
    // depósito de agua y molino junto a la salida
    const wt = new THREE.Group(), wm = new THREE.MeshLambertMaterial({ color: 0x8a6240 });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 5), wm); l.position.set(a * 1.6, 3.5, b * 1.6); wt.add(l); }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 14), wm); tank.position.y = 8.6; tank.castShadow = true; wt.add(tank);
    const tr = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 14), new THREE.MeshLambertMaterial({ color: 0x5a3e2a })); tr.position.y = 10.9; wt.add(tr);
    const side = (i, lat) => [T.x[i] - T.tz[i] * lat, T.z[i] + T.tx[i] * lat];   // junto a la salida, al otro lado de las gradas
    const [wx, wz] = side(12, -(T.hw[12] + T.edge[12] + 14)); wt.position.set(wx, heightAt(wx, wz), wz); group.add(wt);
    const mill = new THREE.Group(), mm = new THREE.MeshLambertMaterial({ color: 0x8d9196 });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.4, 12, 4), mm); tower.position.y = 6; mill.add(tower);
    const rotor = new THREE.Group(); rotor.position.set(0, 12, 0.8);
    for (let k = 0; k < 12; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 0.05), mm); b.position.y = 1.5; const h2 = new THREE.Group(); h2.rotation.z = k / 12 * Math.PI * 2; h2.add(b); rotor.add(h2); }
    mill.add(rotor); const [mx, mz] = side(30, -(T.hw[30] + T.edge[30] + 18)); mill.position.set(mx, heightAt(mx, mz), mz); group.add(mill);
    ticks.push(t => { rotor.rotation.z = t * 1.3; });
  }
  // ── el atrezo: boxes, carteles, comisarios… y lo de cada paisaje ──
  // «libre» también lejos de la pista (el campo de distancias solo llega a 70 m: más allá, todo está libre)
  const keep = [];   // lo que ya ocupa el edificio de la llegada: [x, z, radio]; ni árboles ni casas encima
  const free = (x, z, m = 4) => (distAt(x, z) > 1e8 || clear(x, z, m)) && !keep.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + m) ** 2);
  dressTrack({ group, T, def, heightAt, clear: free, standSide: def.theme === "coast" ? -1 : 1, seatY });
  const zz = dressZones({ group, def, T, heightAt });
  dressSigns({ group, T, heightAt, covered: zz.covered });
  if (def.open && def.theme !== "mountain") ticks.push(dressOpen({ group, def, T, heightAt, clear: free, keep, water: th.water ?? null }));   // la salida y la meta de cada recorrido abierto (antes que lo demás: reserva su sitio)
  if (def.theme === "coast") dressCoast({ group, T, S, heightAt, clear: free, slopeAt, seatY, water: th.water ?? 0 });
  if (def.theme === "forest") ticks.push(dressForest({ group, T, S, heightAt, clear: free, slopeAt, seatY, water: th.water, distAt }));
  if (def.theme === "city") dressCity({ group, T, heightAt, clear: free, distAt, night: !!th.night });
  if (def.theme === "snow") ticks.push(dressSnow({ group, T, heightAt, clear: free }));
  if (def.theme === "tropic") ticks.push(dressTropic({ group, T, heightAt, clear: free, water: th.water ?? 0 }));
  if (["japan", "canals", "jungle", "vineyard", "mountain", "savanna", "fjord", "desert"].includes(def.theme)) ticks.push(dressNew({ group, def, T, heightAt, clear: free, water: th.water ?? null }));
  if (def.theme === "park") ticks.push(dressPark({ group, T, heightAt, clear: free }));
  if (def.theme === "port") ticks.push(dressPort({ group, T, heightAt, clear: free, water: th.water ?? 0 }));
  { const gm = new THREE.Group(); gm.name = "more"; group.add(gm); ticks.push(dressMore({ group: gm, scan: group, def, T, heightAt, clear: free, water: th.water ?? null })); }
  { const gl = new THREE.Group(); gl.name = "live"; group.add(gl); ticks.push(dressLive({ group: gl, scan: group, def, T, heightAt, clear: free, water: th.water ?? null, night: !!th.night })); }   // lo que se mueve: comisarios, dirigible, trenes, barcos…   // chimeneas con humo, ovejas, molinos, esquiadores
  // sotobosque junto a la pista (modelos de Quaternius): helechos, flores, setas, matas y piedras; solo se dibuja de cerca
  if (kit()) {
    const U = { forest: [["Fern_1", "Plant_1_Big", "Flower_3_Group", "Mushroom_Common", "Clover_2", "Grass_Common_Tall", "Grass_Wispy_Short", "Flower_3_Single", "Clover_1", "Plant_1", "Mushroom_Laetiporus"], ["Rock_Medium_1", "Rock_Medium_2", "Rock_Medium_3", "Pebble_Square_2", "Pebble_Square_4"]],
      tropic: [["Fern_1", "Plant_1_Big", "Plant_7_Big", "Flower_4_Group", "Bush_Common_Flowers", "Plant_1", "Plant_7", "Grass_Common_Tall", "Flower_4_Single"], ["Rock_Medium_1", "Rock_Medium_3", "Pebble_Round_4"]],
      park: [["Flower_3_Group", "Flower_4_Group", "Bush_Common_Flowers", "Clover_2", "Flower_3_Single", "Flower_4_Single", "Grass_Common_Short", "Clover_1"], ["Pebble_Round_1", "Pebble_Round_2", "Pebble_Square_1"]],
      snow: [["DeadTree_1", "DeadTree_3"], ["Rock_Medium_1", "Rock_Medium_2", "Rock_Medium_3"]],
      coast: [["Grass_Wispy_Tall", "Flower_3_Group", "Plant_7_Big"], ["Rock_Medium_2", "Pebble_Round_3"]],
      canyon: [["DeadTree_1", "DeadTree_3", "Grass_Wispy_Tall"], ["Rock_Medium_1", "Rock_Medium_2", "Rock_Medium_3"]] }[def.theme];
    if (U) {
      const plants = [], rocks = [];
      for (let i = 0; i < T.n; i += 2) for (const sg of [1, -1]) {
        const h = hash(i * 1.3, sg + 7); if (h > 0.42) continue;
        const d = T.hw[i] + T.edge[i] + 2 + hash(i, sg * 3) * 26, x = T.x[i] - T.tz[i] * sg * d, z = T.z[i] + T.tx[i] * sg * d;
        if (!free(x, z, 1.5) || (th.water != null && heightAt(x, z) < th.water + 0.3)) continue;
        (h < 0.3 ? plants : rocks).push([x, heightAt(x, z) - 0.05, z, hash(z, x) * 6, 0.7 + hash(x, z) * 0.7]);
      }
      for (const [names, list] of [[U[0], plants], [U[1], rocks]]) for (const m of kitScatter(group, names, list, { tint: false, name: "under", shadow: false })) m.userData.lodD = 90;
    }
    // árboles retorcidos sueltos (bosque, parque, isla): de los que llaman la atención, algo apartados de la pista
    if (["forest", "park", "tropic"].includes(def.theme)) {
      const tw = [];
      for (let i = 7; i < T.n; i += 31) { const sg = hash(i, 9) > 0.5 ? 1 : -1, d = T.hw[i] + T.edge[i] + 14 + hash(i, 5) * 30, x = T.x[i] - T.tz[i] * sg * d, z = T.z[i] + T.tx[i] * sg * d;
        if (free(x, z, 5) && (th.water == null || heightAt(x, z) > th.water + 1)) tw.push([x, heightAt(x, z) - 0.1, z, hash(z, x) * 6, 0.85 + hash(x, z) * 0.35, def.theme === "forest" ? ["#d9541e", "#e8892a", "#f0b42c"][i % 3] : "#5f9a3a"]); }
      for (const m of kitScatter(group, ["TwistedTree_1", "TwistedTree_2", "TwistedTree_3", "TwistedTree_4", "TwistedTree_5"], tw, { name: "twisted" })) m.userData.lodD = 160;
    }
    // senderos de losas junto a las casas del pueblo (costa y nieve): piedras planas en fila
    if (["coast", "snow"].includes(def.theme)) {
      const ps = [];
      for (let i = 11; i < T.n; i += 23) { const sg = hash(i, 4) > 0.5 ? 1 : -1; for (let q = 0; q < 6; q++) { const d = T.hw[i] + T.edge[i] + 3 + q * 1.4, x = T.x[i] - T.tz[i] * sg * d, z = T.z[i] + T.tx[i] * sg * d; if (free(x, z, 0.5)) ps.push([x, heightAt(x, z) - 0.12, z, hash(x, z) * 6, 1]); } }
      for (const m of kitScatter(group, ["RockPath_Round_Small_1", "RockPath_Round_Small_2", "RockPath_Square_Small_1", "RockPath_Square_Small_2"], ps, { tint: false, name: "path", shadow: false })) m.userData.lodD = 80;
    }
  }
  if (["coast", "forest", "canyon"].includes(def.theme)) ticks.push(dressExtras({ group, def, T, S, heightAt, clear: free, slopeAt, distAt, water: th.water ?? 0 }));
  if (def.theme === "canyon") ticks.push(dressCanyon({ group, T, S, heightAt, clear: free, slopeAt, seatY, distAt }));
  onProgress(0.9);
  // ── luz ──
  const sun = new THREE.DirectionalLight(col(th.sunCol), th.sunI);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 1; sc.far = 500;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  const SD = new THREE.Vector3(...th.sun).normalize();
  group.add(sun, sun.target, new THREE.HemisphereLight(col(th.hemi[0]), col(th.hemi[1]), th.hemi[2]));
  const follow = (x, y, z) => { sun.position.set(x + SD.x * 250, y + SD.y * 250, z + SD.z * 250); sun.target.position.set(x, y, z); };
  // fondo: cielo, nubes y su propia luz
  const ridges = paintedRidges(th, def, n, (x0 + x1) / 2, (z0 + z1) / 2);
  bg.push(sky(th), ...ridges, clouds(th, n), new THREE.HemisphereLight(col(th.hemi[0]), col(th.hemi[1]), th.hemi[2] * 0.95));
  { const l = new THREE.DirectionalLight(col(th.sunCol), th.sunI * 0.64); l.position.copy(SD).multiplyScalar(100); bg.push(l); }
  // ¿el sol queda detrás de las montañas pintadas? (entonces, sin destello)
  let ridgeUp = 0;
  { const a = Math.atan2(SD.z, SD.x); for (const m of ridges) { const H = m.userData.top; if (H) ridgeUp = Math.max(ridgeUp, Math.atan2(H[Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * (H.length - 1))] - 20, m.userData.R)); } }
  // rayos de sol entre los árboles (bosque y cañón) y la espuma que va y viene en la orilla
  if (["forest", "canyon"].includes(def.theme) && !th.night) ticks.push(sunRays({ group, T, heightAt, clear: free, sunDir: SD, color: th.sunCol, count: def.theme === "forest" ? 22 : 14, strength: def.theme === "forest" ? 0.11 : 0.07 }));
  if (["coast", "tropic", "forest"].includes(def.theme) && th.water != null) ticks.push(shoreFoam({ group, x0, z0, x1, z1, heightAt, water: th.water, near: (x, z) => { const d = distAt(x, z); return d < 320 && clear(x, z, 3); } }));   // (nunca sobre la pista)
  if (!th.night) group.traverse(o => { if (o.name === "haz") o.visible = false; });   // el haz del faro, solo de noche: de día parecía un tubo en el cielo
  const sunHidden = th.night || weather === "rain" || weather === "fog" || weather === "mist" || Math.asin(SD.y) < ridgeUp + 0.02;
  // ── de noche: focos a lo largo de la pista (en la ciudad ya están sus farolas), halos y charcos de luz ──
  if (th.night) {
    const heads = [], pools = [];
    group.traverse(o => {   // las farolas que ya hay
      if (!o.isInstancedMesh || o.name !== "lamp") return;
      const m = new THREE.Matrix4(), v = new THREE.Vector3();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.set(0.85, 4.35, 0).applyMatrix4(m); heads.push([v.x, v.y, v.z]); pools.push([v.x, heightAt(v.x, v.z), v.z, 5.5]); }
    });
    if (def.theme !== "city") {
      const poles = new THREE.Group(), mP = new THREE.MeshLambertMaterial({ color: 0x3a3f4a }), mH = new THREE.MeshBasicMaterial({ color: 0xfff2c8 });
      let last = -1e9, sg = 1;
      for (let i = 0; i < T.n; i++) {
        if (T.s[i] - last < 34 || T.br[i] || zz.covered[i]) continue; last = T.s[i]; sg = -sg;
        const off = sg * (T.hw[i] + T.edge[i] + 1.4), x = T.x[i] - T.tz[i] * off, z = T.z[i] + T.tx[i] * off, y = heightAt(x, z) - 0.2;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 6), mP); p.position.set(x, y + 4, z); poles.add(p);
        const ax = -T.tz[i] * -sg, az = T.tx[i] * -sg;   // el brazo, hacia la pista
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.6), mP); arm.position.set(x + ax * 1.2, y + 7.9, z + az * 1.2); arm.rotation.y = Math.atan2(ax, az); poles.add(arm);
        const hx = x + ax * 2.4, hz = z + az * 2.4, hd = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.45), mH); hd.position.set(hx, y + 7.75, hz); hd.rotation.y = Math.atan2(ax, az); poles.add(hd);
        const pd = Math.abs(off) * 0.72; heads.push([hx, y + 7.6, hz]); pools.push([x + ax * pd, T.y[i], z + az * pd, 9]);
      }
      mergeColored(poles, new Set([mH])); group.add(poles);
    }
    nightLights(group, heads, pools);
    if (def.theme === "city") { const cn = cityNight({ group, T, heightAt, clear: free, extraHeads: heads }); ticks.push(t => cn.tick(t)); }
  }
  onProgress(1);
  // ── la vida: humo, polvo, pájaros, olas, hojas, patos y el público ──
  const life = addLife({ group, def, S, T, heightAt, water: th.water ?? 0, verge: th.verge, crowds, leafColors: ["#d9541e", "#e8892a", "#f0b42c", "#b8321c", "#c96a28"] });
  const amb = addAmbient({ group, def, T, S, heightAt, clear: free, water: th.water ?? 0, weather, night: !!th.night, verge: th.verge });
  // la última barrida: ningún objeto del decorado (con nombre: matas, rocas, árboles, gente…) sobre el asfalto o el piano
  {
    const SKIP = /nightPool|foam|signArrows|nightGlow|tyres/, cell = new Map(), m = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < T.n; i++) { const k = Math.floor(T.x[i] / 16) + "," + Math.floor(T.z[i] / 16); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); }
    const onTrack = (x, y, z) => { const gx = Math.floor(x / 16), gz = Math.floor(z / 16); let b = 1e9, bi = -1;
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const i of cell.get(gx + a + "," + (gz + c)) || []) { const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (d < b) { b = d; bi = i; } }
      if (bi < 0) return false; const lat = (x - T.x[bi]) * -T.tz[bi] + (z - T.z[bi]) * T.tx[bi], yr = T.y[bi] - lat * Math.tan(T.bank[bi] || 0);
      return Math.abs(lat) < T.hw[bi] + T.edge[bi] + 0.3 && y > yr - 2.5 && y < yr + 3; };
    let hidden = 0;
    // lo que se mueve (frustumCulled apagado) empieza escondido hasta que su tick lo coloca: si no, el primer fotograma lo pinta en el origen
    group.traverse(o => { if (!o.isInstancedMesh || o.frustumCulled) return; for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); const e = m.elements; if (e[12] === 0 && e[13] === 0 && e[14] === 0 && e[0] === 1) o.setMatrixAt(k, Z); } o.instanceMatrix.needsUpdate = true; });
    group.traverse(o => { if (!o.isInstancedMesh || !o.name || SKIP.test(o.name) || !o.frustumCulled) return; let ch = false;
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); if (onTrack(m.elements[12], m.elements[13], m.elements[14])) { o.setMatrixAt(k, Z); ch = true; hidden++; } }
      if (ch) o.instanceMatrix.needsUpdate = true; });
    if (hidden) console.info("Offlined Karts: quitados", hidden, "objetos del decorado que caían sobre la pista");
  }
  const tick = (t, dt, karts) => { ticks.forEach(f => f(t)); life.tick(t, dt, karts); amb.tick(t, dt, karts); };
  tick.view = (h, cam) => { life.view(h); amb.view(h, cam); };
  // lo pequeño solo se dibuja cerca (cada vista decide): hierba, macetas, bancos, toallas… a lo lejos no se distingue
  const SMALL = { person: 260, cow: 500, canoe: 400, car: 360, scooter: 220, bin: 200, stall: 320, vending: 260, mailbox: 200, bike: 200, roadSign: 300, busStop: 400, trafficLight: 450, utilityPole: 600, barrel: 260, trough: 260, hitch: 240, wagon: 450, minecart: 400, skull: 200, mushrooms: 160, fisher: 300, deer: 650, logPile: 380, fallenLog: 420, picnic: 320, fence: 320, signpost: 260, camptent: 480, campfire: 320, tuft: 160, pot: 220, bench: 200, towel: 220, sunbather: 220, cafe: 260, buoy: 300, lamp: 320, tyres: 300, bush: 380, rock: 420, marshal: 420, cypress: 520, wallSeg: 420, kiosk: 420, umbrella: 320, hut: 500, lifeguard: 500, tent: 450, dinghy: 450, birch: 600, cactus: 600 };
  const small = [];
  group.traverse(o => {
    if (!o.isInstancedMesh || !o.boundingSphere) return;
    const d = SMALL[o.name.split(":")[0]], lod = o.userData.lod;
    // árboles: la versión completa cerca (zona a menos de 230 m), la sencilla más lejos
    if (lod) small.push({ m: o, c: o.boundingSphere.center, r: 0, d: o.userData.lodD || 230, far: lod === "low" });
    else if (d) small.push({ m: o, c: o.boundingSphere.center, r: o.boundingSphere.radius, d });
  });
  group.traverse(o => {   // los trozos de suelo más allá de la niebla, ni se dibujan
    const bs = o.geometry && o.geometry.boundingSphere;
    if (o.name === "ground") small.push({ m: o, c: bs.center, r: bs.radius, d: 260, keep: true });
    if (o.name === "groundFar") small.push({ m: o, c: bs.center, r: bs.radius, d: 260, keep: true, far: true, max: th.fog[2] + 60 });
  });
  return { group, sun, follow, bg, fog: th.fog, tick, heightAt, small, startLights, night: !!th.night, tod: todK, weather, zoneAt: zz.zoneAt, zoneNames: zz.names, sunDir: SD.clone(), sunHidden, info: { theme: def.theme, len: Math.round(T.len), tod: todK, weather } };
}
