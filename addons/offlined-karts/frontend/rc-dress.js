/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — el atrezo: lo que hace que el mundo parezca completo
   · De circuito (todos): boxes y torre de control, pasarela de patrocinador
     sobre una recta, vallas publicitarias, puestos de comisario en las
     curvas, grúas de televisión, carpas detrás de las gradas, farolas y
     matas de hierba junto a los muros.
   · Costa: iglesia con plaza y terrazas, muros de bancal, cipreses, macetas
     y farolas en el pueblo; paseo marítimo con bancos y quioscos; la playa
     con casetas, socorristas, toallas y bañistas; el puerto con muelle,
     espigón, barcas, boyas y su farolillo.
   Todo con piezas repetidas (instancias, por zonas) o mallas unidas por
   material: pocas llamadas de dibujo aunque haya 8 vistas.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { scatter, merge, PROPS } from "./rc-props.js";
import { LANG } from "./rc-i18n.js";
import { particles } from "./rc-life.js";
import { wrapI } from "./rc-track.js";

/** Los letreros del mundo, en el idioma del juego: carteles publicitarios, el pueblo del oeste y las tiendas de la ciudad */
const WORLD = {
  es: { ads: ["SIN INTERNET", "¡A FONDO!", "TURBO TÉ"], west: ["SALOON", "HOTEL", "BANCO", "SHERIFF", "TIENDA", "BARBERO", "CORREOS", "HERRERO"],
    shops: ["CAFÉ", "RAMEN", "LIBROS", "FARMACIA", "PANADERÍA", "FLORES", "ZAPATOS", "JUGUETES", "HELADOS", "MÚSICA", "FRUTAS", "PELUQUERÍA", "PIZZA", "BICIS", "ÓPTICA", "SUSHI"] },
  en: { ads: ["NO INTERNET", "FLAT OUT!", "TURBO TEA"], west: ["SALOON", "HOTEL", "BANK", "SHERIFF", "STORE", "BARBER", "POST OFFICE", "BLACKSMITH"],
    shops: ["CAFÉ", "RAMEN", "BOOKS", "PHARMACY", "BAKERY", "FLOWERS", "SHOES", "TOYS", "ICE CREAM", "MUSIC", "FRUIT", "HAIRDRESSER", "PIZZA", "BIKES", "OPTICIAN", "SUSHI"] },
  fr: { ads: ["SANS INTERNET", "À FOND !", "TURBO THÉ"], west: ["SALOON", "HÔTEL", "BANQUE", "SHÉRIF", "ÉPICERIE", "BARBIER", "POSTE", "FORGERON"],
    shops: ["CAFÉ", "RAMEN", "LIBRAIRIE", "PHARMACIE", "BOULANGERIE", "FLEURS", "CHAUSSURES", "JOUETS", "GLACES", "MUSIQUE", "FRUITS", "COIFFEUR", "PIZZA", "VÉLOS", "OPTICIEN", "SUSHI"] },
  pt: { ads: ["SEM INTERNET", "A FUNDO!", "TURBO CHÁ"], west: ["SALOON", "HOTEL", "BANCO", "XERIFE", "ARMAZÉM", "BARBEIRO", "CORREIOS", "FERREIRO"],
    shops: ["CAFÉ", "RAMEN", "LIVROS", "FARMÁCIA", "PADARIA", "FLORES", "SAPATOS", "BRINQUEDOS", "GELADOS", "MÚSICA", "FRUTA", "CABELEIREIRO", "PIZZA", "BICICLETAS", "ÓTICA", "SUSHI"] },
  it: { ads: ["SENZA INTERNET", "A TUTTO GAS!", "TURBO TÈ"], west: ["SALOON", "HOTEL", "BANCA", "SCERIFFO", "EMPORIO", "BARBIERE", "POSTA", "FABBRO"],
    shops: ["CAFFÈ", "RAMEN", "LIBRI", "FARMACIA", "PANETTERIA", "FIORI", "SCARPE", "GIOCATTOLI", "GELATI", "MUSICA", "FRUTTA", "PARRUCCHIERE", "PIZZA", "BICI", "OTTICA", "SUSHI"] },
  de: { ads: ["OHNE INTERNET", "VOLLGAS!", "TURBO-TEE"], west: ["SALOON", "HOTEL", "BANK", "SHERIFF", "LADEN", "BARBIER", "POST", "SCHMIEDE"],
    shops: ["CAFÉ", "RAMEN", "BÜCHER", "APOTHEKE", "BÄCKEREI", "BLUMEN", "SCHUHE", "SPIELZEUG", "EIS", "MUSIK", "OBST", "FRISEUR", "PIZZA", "FAHRRÄDER", "OPTIKER", "SUSHI"] },
  zh: { ads: ["无需联网", "全速前进！", "涡轮茶"], west: ["酒馆", "旅馆", "银行", "警长", "杂货店", "理发店", "邮局", "铁匠铺"],
    shops: ["咖啡", "拉面", "书店", "药店", "面包店", "花店", "鞋店", "玩具", "冰淇淋", "音乐", "水果", "理发", "披萨", "自行车", "眼镜", "寿司"] },
  hi: { ads: ["बिना इंटरनेट", "पूरी रफ़्तार!", "टर्बो चाय"], west: ["सराय", "होटल", "बैंक", "शेरिफ़", "दुकान", "नाई", "डाकघर", "लोहार"],
    shops: ["कैफ़े", "रामेन", "किताबें", "दवाखाना", "बेकरी", "फूल", "जूते", "खिलौने", "आइसक्रीम", "संगीत", "फल", "सैलून", "पिज़्ज़ा", "साइकिल", "चश्मे", "सुशी"] },
  ar: { ads: ["بلا إنترنت", "بأقصى سرعة!", "شاي توربو"], west: ["حانة", "فندق", "مصرف", "المأمور", "متجر", "حلّاق", "البريد", "حدّاد"],
    shops: ["مقهى", "رامن", "كتب", "صيدلية", "مخبز", "زهور", "أحذية", "ألعاب", "بوظة", "موسيقى", "فواكه", "حلّاق", "بيتزا", "درّاجات", "نظّارات", "سوشي"] },
  ru: { ads: ["БЕЗ ИНТЕРНЕТА", "ГАЗ В ПОЛ!", "ТУРБО-ЧАЙ"], west: ["САЛУН", "ОТЕЛЬ", "БАНК", "ШЕРИФ", "ЛАВКА", "ЦИРЮЛЬНИК", "ПОЧТА", "КУЗНИЦА"],
    shops: ["КАФЕ", "РАМЕН", "КНИГИ", "АПТЕКА", "ПЕКАРНЯ", "ЦВЕТЫ", "ОБУВЬ", "ИГРУШКИ", "МОРОЖЕНОЕ", "МУЗЫКА", "ФРУКТЫ", "ПАРИКМАХЕРСКАЯ", "ПИЦЦА", "ВЕЛОСИПЕДЫ", "ОПТИКА", "СУШИ"] },
}[LANG] || null;

const hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
const vc = () => new THREE.MeshLambertMaterial({ vertexColors: true });

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Carteles de patrocinio inventados (colores planos y letras gordas, como dibujados) */
const ADS = [
  ["#f2c230", "#2b2433", "OFFLINED"], ["#2f7fbf", "#ffffff", "KARTS!"], ["#d94a3a", "#ffffff", "WIKIPARTY"],
  ["#3aa35b", "#ffffff", (WORLD || {}).ads ? WORLD.ads[0] : "SIN INTERNET"], ["#8e5bc4", "#ffffff", (WORLD || {}).ads ? WORLD.ads[1] : "¡A FONDO!"], ["#ffffff", "#d94a3a", (WORLD || {}).ads ? WORLD.ads[2] : "TURBO TÉ"],
];
function adTex(k) {
  const [bg, fg, txt] = ADS[k % ADS.length];
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.5, 0); g.lineTo(w * 0.15, h); g.fill();
    g.fillStyle = fg; g.font = "900 86px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 4, w - 40);
    g.strokeStyle = "#231d2b"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  });
}

/** Lo común a todos los circuitos */
export function dressTrack({ group, T, def, heightAt, clear, standSide, seatY }) {
  const n = T.n, P = (i, lat) => { const j = wrapI(T, i); return [T.x[j] - T.tz[j] * lat, T.z[j] + T.tx[j] * lat]; };
  const yawAt = i => Math.atan2(-T.tz[i], T.tx[i]);   // giro de un objeto alineado con la pista (su +x a lo largo)
  const W = i => T.hw[i] + T.edge[i];
  const pitSide = -standSide;
  // ── boxes y torre de control, frente a las gradas ──
  // (solo a lo largo de la parte recta de la recta de meta: si la recta es corta, el edificio también; sin recta, no hay boxes)
  const st = T.loop ? 0 : T.startIdx, wr = i => wrapI(T, st + i), flat = i => T.curv[wr(i)] < 0.006;
  let ahead = 0; while (ahead < 70 && flat(ahead + 1)) ahead++;
  let behind = 0; while (behind < 70 && flat(-behind - 1)) behind++;
  const pi1 = Math.min(56, ahead - 6), pi0 = Math.max(pi1 - 48, -behind + 6);
  if (pi1 - pi0 >= 16) {
    const i0 = pi0, i1 = pi1, mid = wr(Math.round((i0 + i1) / 2)), len = (i1 - i0) * 2, off = pitSide * (W(mid) + 9);
    const [cx, cz] = P(mid, off), y = seatY(cx, cz, len, 12, yawAt(mid)), parts = [];
    parts.push([box(len, 0.4, 12), "#b9b2a5", M(0, -0.2 - 2, 0, 0, 0, 0, 1, 10, 1)]);                       // zócalo
    parts.push([box(len, 5.2, 11), "#eceae4", M(0, 2.6, 0)], [box(len + 0.8, 0.35, 12), "#3a3f4a", M(0, 5.35, 0)]);
    const nG = Math.floor(len / 6.5), face = -Math.sign(off) * 5.52;   // las puertas miran a la pista
    for (let k = 0; k < nG; k++) {
      const x = -len / 2 + (k + 0.5) * len / nG, col = ["#d94a3a", "#2f7fbf", "#f2c230", "#3aa35b", "#8e5bc4", "#e06aa0", "#1fa3a8", "#e08a2a"][k % 8];
      parts.push([box(4.6, 3.6, 0.1), "#3a3f4a", M(x, 1.8, face)], [box(4.8, 0.5, 0.14), col, M(x, 4.1, face)]);
    }
    // terraza del tejado con barandilla y la torre de control
    parts.push([box(len, 0.9, 0.12), "#eceae4", M(0, 6.0, face)]);
    parts.push([box(7, 13, 7), "#eceae4", M(len / 2 - 6, 6.5, 0)], [box(7.6, 2.6, 7.6), "#3a5a86", M(len / 2 - 6, 14.2, 0)], [box(8.4, 0.5, 8.4), "#3a3f4a", M(len / 2 - 6, 15.75, 0)],
      [cyl(0.08, 0.08, 3, 6), "#dddddd", M(len / 2 - 4, 17.5, 2)], [box(1.2, 0.8, 0.04), "#d94a3a", M(len / 2 - 3.4, 18.6, 2)]);
    const g = merge(parts), m = new THREE.Mesh(g, vc()); m.position.set(cx, y, cz); m.rotation.y = yawAt(mid); m.castShadow = m.receiveShadow = true; group.add(m);
    // farolas y carpas delante de los boxes
    const lamps = []; for (let i = i0; i <= i1; i += 8) { const j = wr(i), [x, z] = P(j, pitSide * (W(j) + 2.5)); lamps.push([x, heightAt(x, z), z, yawAt(j) + (pitSide > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 1, "#fff2c0"]); }
    scatter(group, "lamp", lamps);
  }
  // ── carpas de equipos detrás de las gradas ──
  {
    const tents = []; const cols = ["#d94a3a", "#2f7fbf", "#f2c230", "#3aa35b", "#ffffff"];
    for (let i = st + 10; i < st + 54; i += 9) { const [x, z] = P(i, standSide * (W(i) + 16 + hash(i, 1) * 4)); if (clear(x, z, 6)) tents.push([x, heightAt(x, z), z, yawAt(i), 1, cols[i % cols.length]]); }
    scatter(group, "tent", tents);
  }
  // ── tramos rectos: la pasarela de patrocinador (en el más largo, salvo la salida) y vallas publicitarias ──
  const runs = []; let a = -1;
  for (let i = 0; i <= n; i++) { const st = i < n && T.curv[i] < 0.004 && !T.ramp[i] && !T.br[i] && !T.over[i] && !(T.ceil && T.ceil[i] < 1e8); if (st && a < 0) a = i; if (!st && a >= 0) { if (i - a > 18) runs.push([a, i - 1]); a = -1; } }
  const far = runs.filter(([s0, s1]) => s0 > 70 && (T.loop || s1 < T.finishIdx - 20)).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
  if (far.length) {
    const [s0, s1] = far[0], mid = Math.round((s0 + s1) / 2), w = W(mid) + 1.5, parts = [];
    const tex = adTex(2), deckY = 6.4;
    for (const sg of [1, -1]) parts.push([box(1.2, deckY + 1.2, 1.2), "#eceae4", M(0, (deckY + 1.2) / 2 - 1, sg * w)], [box(1.8, 0.3, 1.8), "#b9b2a5", M(0, -0.6, sg * w)]);
    parts.push([box(2.4, 0.4, w * 2 + 1.2), "#eceae4", M(0, deckY, 0)], [box(0.1, 1, w * 2 + 1.2), "#3a3f4a", M(1.15, deckY + 0.7, 0)], [box(0.1, 1, w * 2 + 1.2), "#3a3f4a", M(-1.15, deckY + 0.7, 0)]);
    const m = new THREE.Mesh(merge(parts), vc());
    const [cx, cz] = P(mid, 0); m.position.set(cx, T.y[mid], cz); m.rotation.y = yawAt(mid); m.castShadow = true; group.add(m);
    // el cartel de la pasarela, por los dos lados
    for (const sg of [1, -1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 - 1, 1.9), new THREE.MeshLambertMaterial({ map: tex }));
      b.position.set(cx + T.tx[mid] * sg * 1.22, T.y[mid] + deckY - 1.25, cz + T.tz[mid] * sg * 1.22); b.rotation.y = yawAt(mid) + (sg > 0 ? Math.PI / 2 : -Math.PI / 2); group.add(b);
    }
  }
  // vallas publicitarias: a lo largo de las rectas, mirando a la pista
  {
    const per = ADS.map(() => []);
    for (const [s0, s1] of runs) for (let i = s0 + 6; i < s1 - 4; i += 26) {
      if (i < st + 64 || i > (T.loop ? n - 8 : T.finishIdx - 30)) continue;   // la recta de salida ya tiene gradas y boxes
      const sg = hash(i, 7) > 0.5 ? 1 : -1, [x, z] = P(i, sg * (W(i) + 3.2));
      if (!clear(x, z, 1.5) || T.over[i] || (T.ceil && T.ceil[i] < 1e8)) continue;   // tampoco debajo de un puente de la propia pista
      per[Math.floor(hash(i, 3) * ADS.length)].push([x, heightAt(x, z), z, yawAt(i) + (sg > 0 ? Math.PI : 0)]);   // la cara (+z) mira a la pista
    }
    const frame = merge([[box(6.4, 2.4, 0.2), "#2b2433", M(0, 2.6, -0.05)], [box(0.18, 1.6, 0.18), "#4a4f58", M(-2.6, 0.8, -0.1)], [box(0.18, 1.6, 0.18), "#4a4f58", M(2.6, 0.8, -0.1)]]);
    const face = new THREE.PlaneGeometry(6, 2.0); face.translate(0, 2.6, 0.06);
    per.forEach((list, k) => {
      if (!list.length) return;
      const fm = new THREE.InstancedMesh(frame, vc(), list.length), am = new THREE.InstancedMesh(face, new THREE.MeshLambertMaterial({ map: adTex(k) }), list.length);
      const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
      list.forEach(([x, y, z, r], i) => { mt.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r), one); fm.setMatrixAt(i, mt); am.setMatrixAt(i, mt); });
      fm.computeBoundingSphere(); am.computeBoundingSphere(); fm.castShadow = true; group.add(fm, am);
    });
  }
  // ── puestos de comisario al entrar en las curvas (por fuera) y grúas de televisión ──
  {
    const posts = [], cranes = [];
    for (let i = 0; i < n; i += 2) {
      const j = wrapI(T, i + 6);
      if (!(T.curv[i] < 0.01 && T.curv[j] > 0.015)) continue;
      const sg = -Math.sign(T.scurv[j]) || 1, [x, z] = P(i, sg * (W(i) + 4.5));
      if (clear(x, z, 2)) posts.push([x, heightAt(x, z), z, yawAt(i) + (sg > 0 ? -Math.PI / 2 : Math.PI / 2), 1, ["#f2c230", "#3aa35b", "#2f7fbf"][posts.length % 3]]);
      if (cranes.length < 3 && T.curv[j] > 0.018 && posts.length % 3 === 1) { const [cx2, cz2] = P(j, sg * (W(j) + 10)); if (clear(cx2, cz2, 5)) cranes.push([cx2, heightAt(cx2, cz2), cz2, yawAt(j) + (sg > 0 ? -Math.PI / 2 : Math.PI / 2)]); }
    }
    scatter(group, "marshal", posts); scatter(group, "crane", cranes);
  }
  // ── matas de hierba al pie de los muros (por fuera) ──
  {
    const tufts = [], cols = { coast: ["#9ea35b", "#b8ac70", "#7f8c48"], forest: ["#76933f", "#9a8a3a", "#c27a32"], canyon: ["#b09a5a", "#8a7a44", "#c9a86a"], city: ["#8aa858", "#7a9a4a", "#9ab868"] }[def.theme] || ["#7f8c48"];
    for (let i = 0; i < n; i += 1) for (const sg of [1, -1]) {
      if (hash(i, sg) > 0.42) continue;
      const [x, z] = P(i, sg * (W(i) + 0.8 + hash(i * 3, sg) * 4));
      if (!clear(x, z, 0.3)) continue;
      tufts.push([x, heightAt(x, z), z, hash(i, 9) * 6, 0.8 + hash(sg, i) * 0.6, cols[(i + (sg > 0 ? 1 : 0)) % cols.length]]);
    }
    scatter(group, "tuft", tufts, { shadow: false });
  }
}

/** La Costa: el pueblo, el paseo, la playa y el puerto */
export function dressCoast({ group, T, S, heightAt, clear, slopeAt, seatY, water }) {
  const inVillage = (x, z) => z < -60 * S && z > -240 * S && x > 0 && x < 200 * S;
  // ── la iglesia: el sitio más llano del pueblo, lejos de la pista ──
  let best = null;
  for (let x = 20 * S; x < 180 * S; x += 9) for (let z = -230 * S; z < -70 * S; z += 9) {
    if (!clear(x, z, 16)) continue; const sl = slopeAt(x, z); if (!best || sl < best.sl) best = { x, z, sl };
  }
  if (best) {
    const { x, z } = best, r = Math.round(hash(x, z) * 4) * Math.PI / 2, y = seatY(x, z, 12, 20, r), parts = [];
    parts.push([box(10, 6, 0.4), "#b5ab9a", M(0, -3, 0, 0, 0, 0, 1.2, 1, 40)]);
    parts.push([box(9, 8, 17), "#f6f3ea", M(0, 4, 0)]);
    const roof = new THREE.CylinderGeometry(5.6, 5.6, 17.6, 3, 1); roof.rotateX(Math.PI / 2); roof.rotateZ(Math.PI / 2);
    parts.push([roof, "#b0563d", M(0, 9.2, 0, 0, 0, 0, 1, 0.42, 1)]);
    parts.push([box(4.4, 18, 4.4), "#f6f3ea", M(0, 9, -10)], [box(2, 2.6, 4.5), "#2b3036", M(0, 15.2, -10)], [box(4.5, 2.6, 2), "#2b3036", M(0, 15.2, -10)],
      [new THREE.ConeGeometry(3.3, 3.6, 4).rotateY(Math.PI / 4), "#b0563d", M(0, 19.8, -10)], [box(0.25, 2, 0.25), "#3a3f4a", M(0, 22.4, -10)], [box(1.1, 0.25, 0.25), "#3a3f4a", M(0, 22.8, -10)],
      [box(2.2, 3.4, 0.2), "#7a4a2c", M(0, 1.7, 8.55)], [new THREE.CylinderGeometry(1.1, 1.1, 0.2, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), "#7a4a2c", M(0, 3.4, 8.55, 0, 0, Math.PI / 2)],
      [new THREE.CylinderGeometry(1.2, 1.2, 0.2, 20).rotateX(Math.PI / 2), "#2f6fa8", M(0, 6.2, 8.6)]);
    for (const zz of [-5, 0, 5]) for (const sg of [1, -1]) parts.push([box(0.2, 2.2, 1.0), "#2b3036", M(sg * 4.55, 4.5, zz)]);
    const m = new THREE.Mesh(merge(parts), vc()); m.position.set(x, y, z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; group.add(m);
    // la plaza: terrazas, macetas, bancos y farolas alrededor
    const cafes = [], pots = [], benches = [], lamps = [], umb = ["#d94a3a", "#f2c230", "#2f7fbf", "#ffffff", "#3aa35b"];
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * Math.PI * 2, d = 15 + hash(k, 2) * 6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (!clear(px, pz, 2)) continue;
      const py = heightAt(px, pz);
      if (k % 3 === 0) cafes.push([px, py, pz, a, 1, umb[k % umb.length]]); else if (k % 3 === 1) pots.push([px, py, pz, a, 1, k % 2 ? "#d0508a" : "#e8892a"]); else benches.push([px, py, pz, a + Math.PI / 2, 1]);
      if (k % 4 === 0) lamps.push([px + 2, heightAt(px + 2, pz), pz, a, 1, "#fff2c0"]);
    }
    scatter(group, "cafe", cafes); scatter(group, "pot", pots); scatter(group, "bench", benches); scatter(group, "lamp", lamps);
  }
  // ── bancales, cipreses, macetas y farolas por todo el pueblo ──
  {
    const walls = [], cyp = [], pots = [], lamps = [];
    for (let x = 0; x < 210 * S; x += 7) for (let z = -250 * S; z < -50 * S; z += 7) {
      const jx = x + (hash(x, z) - 0.5) * 5, jz = z + (hash(z, x) - 0.5) * 5;
      if (!inVillage(jx, jz) || !clear(jx, jz, 4)) continue;
      const h = hash(jx * 1.7, jz), sl = slopeAt(jx, jz), y = heightAt(jx, jz);
      if (sl > 0.18 && sl < 0.6 && h < 0.16) {   // muro de bancal: a lo largo de la curva de nivel
        const gx = heightAt(jx + 2, jz) - heightAt(jx - 2, jz), gz = heightAt(jx, jz + 2) - heightAt(jx, jz - 2);
        walls.push([jx, y - 0.4, jz, -Math.atan2(gz, gx) + Math.PI / 2, 1]);
      } else if (h < 0.24) cyp.push([jx, y, jz, h * 30, 0.8 + hash(jz, jx) * 0.5, ["#2f5a32", "#3a6838", "#24492b"][Math.floor(h * 100) % 3]]);
      else if (h < 0.3) pots.push([jx, y, jz, 0, 0.9 + h, ["#d0508a", "#e8892a", "#c03a6a"][Math.floor(h * 100) % 3]]);
      else if (h < 0.33) lamps.push([jx, y, jz, h * 20, 1, "#fff2c0"]);
    }
    scatter(group, "wallSeg", walls); scatter(group, "cypress", cyp); scatter(group, "pot", pots); scatter(group, "lamp", lamps);
  }
  // ── paseo marítimo (a lo largo de la recta de salida, del lado del mar) ──
  const n = T.n, sea = 1;   // en la costa el mar queda a la derecha de la salida (+lat)
  const P = (i, lat) => { const j = wrapI(T, i); return [T.x[j] - T.tz[j] * lat, T.z[j] + T.tx[j] * lat]; };
  {
    const lamps = [], benches = [], palms = [], kiosks = [];
    for (let i = -30; i < 90; i += 6) {
      if (i > 2 && i < 62) continue;   // ahí están los boxes
      const j = wrapI(T, i), w = T.hw[j] + T.edge[j];
      const [lx, lz] = P(j, sea * (w + 3)); if (clear(lx, lz, 1)) lamps.push([lx, heightAt(lx, lz), lz, Math.atan2(-T.tz[j], T.tx[j]) + Math.PI / 2, 1, "#fff2c0"]);
      const [bx, bz] = P(j + 3, sea * (w + 5)); if (i % 12 === 0 && clear(bx, bz, 1)) benches.push([bx, heightAt(bx, bz), bz, Math.atan2(-T.tz[j], T.tx[j]) + Math.PI, 1]);
      const [px, pz] = P(j + 2, sea * (w + 8)); if (clear(px, pz, 2)) palms.push([px, heightAt(px, pz) - 0.1, pz, hash(i, 5) * 6, 0.85 + hash(i, 6) * 0.3, ["#4f7a33", "#5d8a3a", "#6b8f3e"][(i / 6 | 0) % 3]]);
      if (i === 24 || i === 66) { const [kx, kz] = P(j, sea * (w + 13)); kiosks.push([kx, heightAt(kx, kz), kz, Math.atan2(-T.tz[j], T.tx[j]) + Math.PI, 1, "#2f7fbf"]); }
    }
    scatter(group, "lamp", lamps); scatter(group, "bench", benches); scatter(group, "palm", palms); scatter(group, "kiosk", kiosks);
  }
  // ── la playa: casetas de rayas, socorristas, toallas y bañistas ──
  {
    const huts = [], guards = [], towels = [], people = [];
    const shoreZ = x => { for (let z = 60 * S; z < 400 * S; z += 2) if (heightAt(x, z) < water + 0.2) return z; return null; };
    const cols = ["#d94a3a", "#2f7fbf", "#f2c230", "#3aa35b", "#e06aa0"];
    for (let x = -200 * S; x < 300 * S; x += 7) {
      const sz = shoreZ(x); if (sz == null) continue;
      const hz = sz - 24 - hash(x, 1) * 4;   // casetas, al fondo de la playa
      if (clear(x, hz, 3) && hash(x, 2) < 0.45 && heightAt(x, hz) > water + 0.8) huts.push([x, heightAt(x, hz), hz, Math.PI, 1, cols[Math.floor(hash(x, 3) * cols.length)]]);
      if (Math.abs(x % 140) < 7) { const gz = sz - 10; if (clear(x, gz, 3)) guards.push([x, heightAt(x, gz), gz, Math.PI, 1]); }
      for (let k = 0; k < 2; k++) {
        const tx = x + (hash(x, k + 4) - 0.5) * 6, tz = sz - 6 - hash(x, k + 7) * 12;
        if (hash(tx, tz) < 0.35 && clear(tx, tz, 2) && heightAt(tx, tz) > water + 0.3) { towels.push([tx, heightAt(tx, tz) + 0.01, tz, hash(tx, 1) * 0.6 - 0.3, 1, cols[Math.floor(hash(tz, tx) * cols.length)]]); if (hash(tz, 4) < 0.6) people.push([tx, heightAt(tx, tz) + 0.04, tz, hash(tx, 1) * 0.6 - 0.3 + Math.PI, 1, cols[Math.floor(hash(tx, 9) * cols.length)]]); }
      }
    }
    scatter(group, "hut", huts); scatter(group, "lifeguard", guards); scatter(group, "towel", towels, { shadow: false }); scatter(group, "sunbather", people, { shadow: false });
  }
  // ── el puerto, al oeste de la playa: muelle de madera, espigón de rocas, barcas amarradas, boyas y un farolillo ──
  {
    let px = null, pz = null;
    for (let x = -260 * S; x < -80 * S && px === null; x += 6) { for (let z = 60 * S; z < 400 * S; z += 2) if (heightAt(x, z) < water - 0.4) { if (clear(x, z - 20, 6)) { px = x; pz = z; } break; } }
    if (px !== null) {
      const len = 70, parts = [];
      parts.push([box(4, 0.4, len), "#b88a5a", M(0, 1.2, len / 2)]);
      for (let k = 0; k <= len; k += 6) for (const sg of [1, -1]) parts.push([cyl(0.18, 0.18, 4, 6), "#6e5038", M(sg * 1.8, -0.6, k)]);
      parts.push([cyl(1.0, 1.2, 1.2, 10), "#c9bea6", M(0, 1.6, len + 1)], [cyl(0.55, 0.65, 4.2, 10), "#f6f3ea", M(0, 4.2, len + 1)], [cyl(0.6, 0.6, 1.0, 10), "#d94a3a", M(0, 5.2, len + 1)], [cyl(0.4, 0.4, 0.8, 10), "#fff2b0", M(0, 6.1, len + 1)], [new THREE.ConeGeometry(0.6, 0.7, 10), "#d94a3a", M(0, 6.85, len + 1)]);
      const m = new THREE.Mesh(merge(parts), vc()); m.position.set(px, water, pz - 6); m.castShadow = true; group.add(m);
      // espigón de rocas en curva, al lado del muelle
      const rocks = []; for (let k = 0; k < 30; k++) { const a = k / 30 * 1.6, rx = px + 26 + Math.sin(a) * 50, rz = pz + 4 + (1 - Math.cos(a)) * 30 + k * 1.4; rocks.push([rx, water - 0.6, rz, hash(k, 1) * 6, 1.6 + hash(k, 2) * 1.6, ["#9a948a", "#8d8a84", "#b0aaa0"][k % 3]]); }
      scatter(group, "rock", rocks);
      // barcas amarradas y boyas
      const boats = [], buoys = [], bc = ["#2f7fbf", "#d94a3a", "#ffffff", "#f2c230", "#3aa35b"];
      for (let k = 0; k < 9; k++) { const sg = k % 2 ? 1 : -1; boats.push([px + sg * (5 + hash(k, 3) * 2), water - 0.25, pz + 6 + k * 7, Math.PI / 2 + (hash(k, 4) - 0.5) * 0.4, 1, bc[k % bc.length]]); }
      for (let k = 0; k < 10; k++) buoys.push([px - 40 + k * 18, water, pz + 60 + hash(k, 5) * 30, 0, 1, k % 2 ? "#d94a3a" : "#f2c230"]);
      scatter(group, "dinghy", boats); scatter(group, "buoy", buoys, { shadow: false });
    }
  }
}

/** El Bosque: cabañas con humo, puente cubierto, molino, cascada, ciervos, pescadores, campamento y niebla. Devuelve tick(t) */
export function dressForest({ group, T, S, heightAt, clear, slopeAt, seatY, water, distAt }) {
  const ticks = [], W = water;
  const far = (x, z, m) => distAt(x, z) > m;   // lejos de la pista (o fuera del campo de distancias)
  // ── cabañas junto al lago, leña al lado y humo en la chimenea ──
  const cab = [], piles = [], chimneys = [];
  for (const [x0, z0, r] of [[35, 60, 0.4], [112, 60, -0.6], [26, 190, 2.6], [92, 205, 3.4], [160, 120, 1.2], [-20, 120, 2.0]]) {
    const x = x0 * S, z = z0 * S;
    if (!clear(x, z, 7) || heightAt(x, z) < W + 0.8) continue;
    const y = seatY(x, z, 7.4, 6.4, r); cab.push([x, y, z, r, 1, "#ffffff"]);
    const c = Math.cos(r), s = Math.sin(r), lx = 2.2, lz = -1.2;
    chimneys.push([x + lx * c + lz * s, y + 6.2, z - lx * s + lz * c]);
    const px = x + 4.6 * c, pz = z - 4.6 * s; piles.push([px, heightAt(px, pz), pz, r + Math.PI / 2, 1]);
  }
  scatter(group, "cabin", cab); scatter(group, "logPile", piles);
  {
    const N = chimneys.length * 7, geo = new THREE.SphereGeometry(1, 8, 6);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xe9e6e0, transparent: true, opacity: 0.6, depthWrite: false }), Math.max(1, N));
    im.frustumCulled = false; im.castShadow = false; group.add(im);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    ticks.push(t => {
      let k = 0;
      for (const [cx, cy, cz] of chimneys) for (let j = 0; j < 7; j++) {
        const u = ((t * 0.18 + j / 7 + cx * 0.01) % 1), r = 0.45 + u * 1.9;
        m.compose(p.set(cx + u * 4.5 + Math.sin(t + j) * 0.3, cy + u * 11, cz + u * 1.5), q, sc.set(r, r * 0.85, r)); im.setMatrixAt(k++, m);
      }
      im.instanceMatrix.needsUpdate = true;
    });
  }
  // ── el puente de madera, cubierto: postes y tejado a dos aguas a lo largo de su tramo ──
  {
    const idx = []; for (let i = 0; i < T.n; i++) if (T.br[i]) idx.push(i); else if (idx.length) break;
    if (idx.length > 4) {
      const parts = [], i0 = idx[0], i1 = idx[idx.length - 1];
      const Mt = (i, lat, y, rx = 0, sx = 1, sy = 1, sz = 1, dx = 0) => {
        const yaw = Math.atan2(-T.tz[i], T.tx[i]), x = T.x[i] - T.tz[i] * lat + T.tx[i] * dx, z = T.z[i] + T.tx[i] * lat + T.tz[i] * dx;
        return new THREE.Matrix4().makeTranslation(x, T.y[i] + y, z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationX(rx)).multiply(new THREE.Matrix4().makeScale(sx, sy, sz));
      };
      const hw = T.hw[i0] + 1.4;
      for (let i = i0; i <= i1; i += 2) for (const sg of [1, -1]) parts.push([new THREE.BoxGeometry(0.3, 4.2, 0.3), "#6e4a2e", Mt(i, sg * hw, 2.1)]);
      for (let i = i0; i < i1; i += 2) {
        const L = 4.3, slope = 0.5, half = hw + 1.2;
        for (const sg of [1, -1]) parts.push([new THREE.BoxGeometry(L, 0.18, half / Math.cos(slope)), "#8a3a2a", Mt(i + 1, sg * half / 2, 4.2 + half / 2 * Math.tan(slope) - 0.05, sg * slope)]);
        for (const sg of [1, -1]) parts.push([new THREE.BoxGeometry(L, 0.3, 0.2), "#6e4a2e", Mt(i + 1, sg * hw, 4.15)]);
      }
      // frontones con el nombre (tablas) a la entrada y la salida
      for (const i of [i0, i1]) parts.push([new THREE.BoxGeometry(0.2, 1.6, hw * 2), "#b88a5a", Mt(i, 0, 4.9)]);
      const mesh = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.castShadow = true; group.add(mesh);
    }
  }
  // ── el molino: en la orilla del río, aguas abajo del puente; la rueda gira ──
  {
    let best = null;
    for (let x = 300; x < 460; x += 8) { let zl = null, hl = 1e9; for (let z = 160; z < 340; z += 2) { const h = heightAt(x, z); if (h < hl) { hl = h; zl = z; } } if (hl < W + 0.2) { const mz = zl - 19; if (clear(x, mz, 8) && Math.min(heightAt(x - 5, mz + 5), heightAt(x + 5, mz + 5), heightAt(x, mz)) > W + 0.6) { best = { x, z: zl, mz }; break; } } }
    if (best) {
      const { x, z, mz } = best, y = seatY(x, mz, 9, 8, 0), parts = [];
      parts.push([new THREE.BoxGeometry(9.4, 5, 8.4), "#b5ab9a", M(0, -2.5, 0)], [new THREE.BoxGeometry(9, 5.5, 8), "#d9cfb8", M(0, 2.75, 0)], [new THREE.BoxGeometry(1.2, 2.2, 0.1), "#5a3a24", M(-2, 1.1, -4.05)], [new THREE.BoxGeometry(1.2, 1.0, 0.1), "#f1d48a", M(2, 3, -4.05)]);
      const roof = new THREE.CylinderGeometry(6, 6, 9.6, 3, 1); roof.rotateZ(Math.PI / 2); parts.push([roof, "#6b4a3a", M(0, 7.2, 0, 0, 0, 0, 1, 0.48, 0.78)]);
      parts.push([new THREE.BoxGeometry(0.8, 2.4, 0.8), "#8d8780", M(3, 8.6, 1.5)]);
      const house = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); house.position.set(x, y, mz); house.castShadow = true; group.add(house);
      // la rueda: dos aros, radios y paletas, girando sobre un eje paralelo a la orilla
      const wheel = new THREE.Group(), wp = [];
      for (const sg of [1, -1]) wp.push([new THREE.TorusGeometry(3.2, 0.14, 6, 28), "#6e4a2e", M(0, 0, sg * 0.7)]);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; wp.push([new THREE.BoxGeometry(0.16, 6.4, 0.16), "#6e4a2e", M(0, 0, 0, 0, 0, a)], [new THREE.BoxGeometry(0.9, 0.12, 1.6), "#8a5d3b", M(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0, 0, 0, a)]); }
      wp.push([new THREE.CylinderGeometry(0.3, 0.3, 2.2, 10).rotateX(Math.PI / 2), "#4a3a2e", M()]);
      const wm = new THREE.Mesh(merge(wp), new THREE.MeshLambertMaterial({ vertexColors: true })); wm.castShadow = true; wheel.add(wm);
      // la rueda, en el borde del agua; un canal de madera la une a la casa
      let wz = mz + 6; while (wz < z && heightAt(x - 2, wz) > W + 0.3) wz += 0.5;
      wheel.position.set(x - 2, W + 2.2, wz + 0.5);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, wz - mz - 3.5), new THREE.MeshLambertMaterial({ color: 0x8a5d3b })); ch.position.set(x - 2, W + 5.6, (mz + 4 + wz) / 2); ch.castShadow = true; group.add(ch); wheel.rotation.y = Math.PI / 2; group.add(wheel);
      ticks.push(t => { wheel.children[0].rotation.z = -t * 0.9; });
    }
  }
  // ── la cascada: en la orilla del lago que da a lo más alto, con su pared de roca, la lámina de agua y espuma ──
  {
    const lc = [109, 205];
    let best = null;
    for (let a = 0; a < Math.PI * 2; a += 0.1) {
      let r = 20; while (r < 220 && heightAt(lc[0] + Math.cos(a) * r, lc[1] + Math.sin(a) * r) < W + 0.3) r += 2;
      const sx = lc[0] + Math.cos(a) * r, sz = lc[1] + Math.sin(a) * r, hi = heightAt(sx + Math.cos(a) * 30, sz + Math.sin(a) * 30);
      if (far(sx, sz, 30) && (!best || hi > best.hi)) best = { a, sx, sz, hi };
    }
    if (best) {
      const { a, sx, sz } = best, top = Math.max(W + 12, best.hi), hgt = top - W, dirx = Math.cos(a), dirz = Math.sin(a);
      // la pared de roca: a los lados y detrás de la lámina (hueco en el centro para que caiga el agua)
      const rocks = [], rc = ["#8d8a84", "#7f8a78", "#9a948a"], rot = Math.atan2(-dirz, dirx);
      for (let k = 0; k < 18; k++) {
        const side = (k / 17 - 0.5) * 26, back = Math.abs(side) < 4.5 ? 6.5 : 3 + Math.abs(side) * 0.15, up = ((k * 7) % 4) * hgt / 5;
        rocks.push([sx + dirx * back - dirz * side, W - 1 + up, sz + dirz * back + dirx * side, rot + k * 0.3, [3.2 + (k % 3), hgt / 3.2 + 1.5, 3.2], rc[k % 3]]);
      }
      rocks.push([sx + dirx * 7, W + hgt - 1, sz + dirz * 7, rot, [6, 2.2, 5], rc[1]]);   // el borde de arriba, por donde cae
      scatter(group, "rock", rocks);
      // la lámina de agua: rayas que bajan (textura que se desplaza)
      const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d");
      g.fillStyle = "#7fc6e0"; g.fillRect(0, 0, 64, 256); g.fillStyle = "#e8f8ff"; for (let k = 0; k < 40; k++) g.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 4, 20 + Math.random() * 50);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, hgt / 10);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(7, hgt), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92 }));
      sheet.position.set(sx + dirx * 2.6, W + hgt / 2, sz + dirz * 2.6); sheet.rotation.y = Math.atan2(-dirx, -dirz) + Math.PI; sheet.lookAt(sx - dirx * 50, W + hgt / 2, sz - dirz * 50); group.add(sheet);
      ticks.push(t => { tex.offset.y = t * 0.9; });
      // espuma al pie
      const foam = []; for (let k = 0; k < 7; k++) foam.push([sx - dirx * (1 + k * 0.6) + (Math.random() - 0.5) * 6, W - 0.2, sz - dirz * (1 + k * 0.6) + (Math.random() - 0.5) * 6, k, 1.2 + Math.random(), "#ffffff"]);
      scatter(group, "bush", foam, { shadow: false });
    }
  }
  // ── ciervos en los prados, en grupitos; pescadores en el embarcadero y la orilla ──
  {
    const deer = [], fish = [];
    for (let x = -300; x < 500; x += 23) for (let z = -200; z < 700; z += 23) {
      if (deer.length > 14) break;
      const jx = x + (hash(x, z) - 0.5) * 16, jz = z + (hash(z, x) - 0.5) * 16;
      if (hash(jx, jz) > 0.06 || !far(jx, jz, 35) || slopeAt(jx, jz) > 0.25 || heightAt(jx, jz) < W + 1) continue;
      for (let k = 0; k < 3; k++) { const dx = jx + (hash(k, jx) - 0.5) * 9, dz = jz + (hash(jz, k) - 0.5) * 9; deer.push([dx, heightAt(dx, dz), dz, hash(dx, dz) * 6, k === 0 ? 1.15 : 0.9, ["#a0683a", "#8f5c34", "#b07a48"][k]]); }
    }
    scatter(group, "deer", deer);
    fish.push([68 * S, W + 0.75 - 0.35, 72 * S + 12, Math.PI / 2, 1, "#c0663f"]);   // al final del embarcadero, mirando al lago
    for (let a = 0.6; a < Math.PI * 2 && fish.length < 4; a += 1.7) { let r = 20; while (r < 200 && heightAt(109 + Math.cos(a) * r, 205 + Math.sin(a) * r) < W + 0.3) r += 2; const x = 109 + Math.cos(a) * (r + 1.5), z = 205 + Math.sin(a) * (r + 1.5); if (far(x, z, 15)) fish.push([x, heightAt(x, z) - 0.35, z, Math.atan2(-(205 - z), 109 - x) * 0 - a + Math.PI, 1, ["#3f7fd0", "#3aa35b"][fish.length % 2]]); }
    scatter(group, "fisher", fish);
  }
  // ── campamento con hoguera (la llama tiembla), y por el bosque: setas, troncos, mesas, vallas y postes ──
  {
    let camp = null;
    for (let x = -260; x < 480 && !camp; x += 17) for (let z = -150; z < 650 && !camp; z += 17) if (far(x, z, 40) && slopeAt(x, z) < 0.12 && heightAt(x, z) > W + 1.5 && hash(x, z) < 0.25) camp = [x, z];
    if (camp) {
      const [x, z] = camp, tents = [], cols = ["#d94a3a", "#3aa35b", "#f2c230"];
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4, tx = x + Math.cos(a) * 6, tz = z + Math.sin(a) * 6; tents.push([tx, heightAt(tx, tz), tz, -a + Math.PI / 2, 1, cols[k]]); }
      scatter(group, "camptent", tents); scatter(group, "campfire", [[x, heightAt(x, z), z, 0, 1]]);
      scatter(group, "fallenLog", [[x + 2.2, heightAt(x + 2.2, z - 1), z - 1, 0.3, 0.5, "#6b8f3e"], [x - 2, heightAt(x - 2, z + 1.5), z + 1.5, 2.1, 0.5, "#6b8f3e"]]);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 8), new THREE.MeshBasicMaterial({ color: 0xffa030 })); flame.position.set(x, heightAt(x, z) + 0.7, z); group.add(flame);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.8, 8), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); core.position.set(x, heightAt(x, z) + 0.5, z); group.add(core);
      ticks.push(t => { const f = 1 + Math.sin(t * 17) * 0.12 + Math.sin(t * 29) * 0.08; flame.scale.set(1, f, 1); core.scale.set(1, 2 - f, 1); flame.rotation.y = t * 3; });
    }
    const mush = [], logs = [], tables = [], fences = [], signs = [];
    for (let x = -300; x < 520; x += 9) for (let z = -200; z < 700; z += 9) {
      const jx = x + (hash(x, z) - 0.5) * 7, jz = z + (hash(z, x) - 0.5) * 7, h = hash(jx * 1.3, jz), y = heightAt(jx, jz);
      if (y < W + 0.8 || !clear(jx, jz, 3)) continue;
      if (h < 0.05) mush.push([jx, y, jz, h * 60, 0.8 + h * 6, ["#d9332a", "#c9542a", "#e8892a"][Math.floor(h * 100) % 3]]);
      else if (h < 0.065 && slopeAt(jx, jz) < 0.4) logs.push([jx, y, jz, h * 80, 0.9, "#6b8f3e"]);
    }
    for (let a = 0; a < Math.PI * 2; a += 0.35) {   // por la orilla del lago: mesas y vallas
      let r = 20; while (r < 220 && heightAt(109 + Math.cos(a) * r, 205 + Math.sin(a) * r) < W + 0.3) r += 2;
      const x = 109 + Math.cos(a) * (r + 6), z = 205 + Math.sin(a) * (r + 6);
      if (!clear(x, z, 3)) continue;
      if (hash(a, 1) < 0.3) tables.push([x, heightAt(x, z), z, -a, 1]);
      else if (hash(a, 2) < 0.6) fences.push([x, heightAt(x, z), z, -a + Math.PI / 2, 1]);
      else if (signs.length < 3) signs.push([x, heightAt(x, z), z, -a, 1]);
    }
    scatter(group, "mushrooms", mush, { shadow: false }); scatter(group, "fallenLog", logs); scatter(group, "picnic", tables); scatter(group, "fence", fences); scatter(group, "signpost", signs);
  }
  // ── bancos de niebla sobre el lago y el río (planos blancos, suaves, que se desplazan despacio) ──
  {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.8 });
    // los seis bancos, en una sola malla que se desplaza despacio (una llamada de dibujo)
    const geos = []; for (let k = 0; k < 6; k++) { const g = new THREE.PlaneGeometry(90 + k * 10, 50); g.rotateX(-Math.PI / 2); g.translate((k - 2.5) * 30, (k % 3) * 0.6, ((k * 37) % 60) - 30); geos.push(g); }
    let nv = 0; for (const g of geos) nv += g.attributes.position.count;
    const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = []; let o = 0;
    for (const g of geos) { pos.set(g.attributes.position.array, o * 3); uv.set(g.attributes.uv.array, o * 2); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); fg.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); fg.setIndex(idx);
    const fog = new THREE.Mesh(fg, mat); fog.position.set(109, W + 1.5, 205); fog.renderOrder = 3; group.add(fog);
    ticks.push(t => { fog.position.x = 109 + Math.sin(t * 0.05) * 18; fog.position.z = 205 + Math.cos(t * 0.04) * 8; });
  }
  return t => { for (const f of ticks) f(t); };
}

/** El Cañón: pueblo del oeste, mina, tren en un puente de caballetes, globos, paredes de roca y matorrales que ruedan. Devuelve tick(t) */
export function dressCanyon({ group, T, S, heightAt, clear, slopeAt, seatY, distAt }) {
  const ticks = [], vcm = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  // ── el pueblo del oeste: una calle con fachadas falsas, porches y aceras de tablas, en el sitio libre más grande dentro del circuito ──
  {
    let bx = 0, bz = 0; for (let i = 0; i < T.n; i++) { bx += T.x[i]; bz += T.z[i]; } bx /= T.n; bz /= T.n;
    let best = null;
    for (let x = bx - 160; x <= bx + 160; x += 10) for (let z = bz - 120; z <= bz + 120; z += 10) {
      let ok = true; for (let dx = -70; dx <= 70 && ok; dx += 14) for (const dz of [-24, 0, 24]) if (distAt(x + dx, z + dz) < 22 || slopeAt(x + dx, z + dz) > 0.35) ok = false;
      if (ok && (!best || Math.hypot(x - bx, z - bz) < best.d)) best = { x, z, d: Math.hypot(x - bx, z - bz) };
    }
    if (best) {
      const { x: cx, z: cz } = best, parts = [], signs = [];
      const NAMES = WORLD ? WORLD.west : ["SALOON", "HOTEL", "BANCO", "SHERIFF", "TIENDA", "BARBERO", "CORREOS", "HERRERO"];
      const walls = ["#c9a27a", "#b97a56", "#d8c3a0", "#9a6a4a", "#c08a5a", "#a8b0a0", "#d0a070", "#b0705a"];
      let k = 0;
      for (const side of [1, -1]) for (let x = -60; x <= 60; x += 15) {
        const w = 11 + ((k * 7) % 3), h = 5 + ((k * 5) % 3) * 1.6, d = 10, zc = side * (12 + d / 2), y0 = heightAt(cx + x, cz + zc) - heightAt(cx, cz);
        const fz = zc - side * d / 2;   // la fachada mira a la calle
        const wc = walls[k % walls.length];
        parts.push([box(w + 0.4, 4, d + 0.4), "#9a8a70", M(x, y0 - 2, zc)], [box(w, h, d), wc, M(x, y0 + h / 2, zc)]);
        parts.push([box(w, h + 2.6, 0.35), wc, M(x, y0 + (h + 2.6) / 2, fz)]);                                // fachada falsa
        parts.push([box(w * 0.85, 1.4, 0.12), "#f2e6c8", M(x, y0 + h + 1.2, fz - side * 0.24)]);                 // tabla del letrero
        signs.push([x, y0 + h + 1.2, fz - side * 0.31, side, w * 0.8, NAMES[k % NAMES.length]]);
        parts.push([box(1.4, 2.4, 0.1), "#4a3a2e", M(x, y0 + 1.2, fz - side * 0.2)]);                            // puerta (de saloon)
        for (const wx of [-w * 0.3, w * 0.3]) parts.push([box(1.6, 1.4, 0.1), "#2b3036", M(x + wx, y0 + 1.6, fz - side * 0.2)], [box(1.6, 1.4, 0.1), "#2b3036", M(x + wx, y0 + h - 1.2, fz - side * 0.2)]);
        parts.push([box(w, 0.2, 3.2), "#9a6a3c", M(x, y0 + 0.25, fz - side * 1.7)], [box(w, 0.15, 3.4), "#7d5233", M(x, y0 + 3.2, fz - side * 1.75, side * 0.12, 0, 0)]);   // acera y porche
        for (const px of [-w / 2 + 0.3, 0, w / 2 - 0.3]) parts.push([box(0.2, 3.0, 0.2), "#7d5233", M(x + px, y0 + 1.7, fz - side * 3.2)]);
        k++;
      }
      const town = new THREE.Mesh(merge(parts), vcm()); town.position.set(cx, heightAt(cx, cz), cz); town.castShadow = town.receiveShadow = true; group.add(town);
      // los letreros: todos en una textura (una tira por letrero) y una sola malla
      const c = document.createElement("canvas"); c.width = 512; c.height = 64 * NAMES.length; const g = c.getContext("2d");
      NAMES.forEach((nm, i) => { g.fillStyle = "#f2e6c8"; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "#5a2a1a"; g.font = "900 46px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(nm, 256, i * 64 + 34, 480); });
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const pos = [], uv = [], idx = [];
      signs.forEach(([x, y, z, side, w, nm]) => {
        const i = NAMES.indexOf(nm), v0 = 1 - (i + 1) / NAMES.length, v1 = 1 - i / NAMES.length, b = pos.length / 3, hw = w / 2, s2 = -side;   // mira a la calle
        pos.push(x - hw * s2, y - 0.6, z, x + hw * s2, y - 0.6, z, x + hw * s2, y + 0.6, z, x - hw * s2, y + 0.6, z);
        uv.push(0, v0, 1, v0, 1, v1, 0, v1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      });
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals();
      const sm = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); sm.position.copy(town.position); group.add(sm);
      // en la calle: barriles, abrevaderos, postes de atar, carretas
      const brl = [], tr = [], hi = [], wg = [];
      for (let x = -58; x <= 58; x += 9) for (const side of [1, -1]) {
        const h = hash(x, side), px = cx + x + 3, pz = cz + side * 7.5;
        if (h < 0.35) brl.push([px, heightAt(px, pz), pz, h * 9, 1]); else if (h < 0.55) tr.push([px, heightAt(px, pz), pz, 0, 1]); else if (h < 0.75) hi.push([px, heightAt(px, pz), pz, 0, 1]);
      }
      wg.push([cx - 20, heightAt(cx - 20, cz + 2), cz + 2, 0.15, 1, "#f2ece0"], [cx + 34, heightAt(cx + 34, cz - 2), cz - 2, Math.PI + 0.2, 1, "#e8dcc0"]);
      scatter(group, "barrel", brl); scatter(group, "trough", tr); scatter(group, "hitch", hi); scatter(group, "wagon", wg);
    }
  }
  // ── la mina: en la cara sur de la meseta grande del norte; raíles hasta afuera y vagonetas ──
  {
    const mx = 109 * S, mz = -170 * S, mr = 55 * S, ex = mx, flat = heightAt(mx, mz + mr * 2.2);
    let ez = mz + mr; for (let d = mr * 0.6; d < mr * 2; d += 1) if (heightAt(mx, mz + d) < flat + 3) { ez = mz + d + 0.5; break; }   // el pie del cortado
    const ey = heightAt(ex, ez + 2);
    const parts = [];
    parts.push([box(7, 7, 14), "#1c1814", M(0, 3.5, -5)]);                                                   // la boca (oscura)
    parts.push([box(0.6, 6, 0.6), "#6e4a2e", M(-3.3, 3, 1.5)], [box(0.6, 6, 0.6), "#6e4a2e", M(3.3, 3, 1.5)], [box(8, 0.7, 0.7), "#6e4a2e", M(0, 6.2, 1.5)], [box(5, 1.0, 0.15), "#d8c3a0", M(0, 7.2, 1.7)]);
    for (let k = 0; k < 7; k++) parts.push([new THREE.DodecahedronGeometry(1.2 + (k % 3) * 0.5, 0), "#a05a3a", M(-6 + k * 2, 0.5, 4 + (k % 2) * 2)]);   // escombrera
    const mine = new THREE.Mesh(merge(parts), vcm()); mine.position.set(ex, ey, ez); mine.castShadow = true; group.add(mine);
    const rails = [], carts = [];
    for (let k = 0; k < 16; k++) { const rz = ez + 3 + k * 4; rails.push([ex, heightAt(ex, rz), rz, Math.PI / 2, 1]); }
    carts.push([ex, heightAt(ex, ez + 10) + 0.1, ez + 10, Math.PI / 2, 1, "#8d8a84"], [ex, heightAt(ex, ez + 26) + 0.1, ez + 26, Math.PI / 2, 1, "#c9a060"]);
    scatter(group, "rail", rails, { shadow: false }); scatter(group, "minecart", carts);
  }
  // ── el tren: una vía al norte, en un puente de caballetes, y una locomotora de vapor con tres vagones que va y viene ──
  {
    const LZ = -480, X0 = -500, X1 = 1000;
    let maxG = -1e9; for (let x = X0; x <= X1; x += 20) maxG = Math.max(maxG, heightAt(x, LZ));
    const deckY = maxG + 6, parts = [];
    for (let x = X0; x <= X1; x += 10) {
      const gy = heightAt(x, LZ), h = deckY - gy;
      parts.push([box(10.2, 0.5, 3.2), "#6e4a2e", M(x, deckY - 0.25, LZ)]);
      if (h > 1.2) for (const sg of [1, -1]) parts.push([box(0.4, h, 0.4), "#7d5233", M(x, gy + h / 2, LZ + sg * 1.6, sg * 0.08, 0, 0)]);
      if (h > 3) parts.push([box(0.25, 0.25, Math.hypot(3.2, h)), "#7d5233", M(x, gy + h / 2, LZ, Math.atan2(h, 3.2), 0, 0)]);
    }
    const tre = new THREE.Mesh(merge(parts), vcm()); tre.castShadow = true; group.add(tre);
    const rails = []; for (let x = X0; x <= X1; x += 4) rails.push([x, deckY, LZ, 0, 1]);
    scatter(group, "rail", rails, { shadow: false, tile: 2000 });
    const tp = [];
    tp.push([new THREE.CylinderGeometry(1.0, 1.0, 5.5, 14).rotateZ(Math.PI / 2), "#2b2c30", M(1.5, 2.0, 0)], [box(2.6, 2.8, 2.4), "#8a2a22", M(-2.2, 2.4, 0)], [box(3.0, 0.25, 2.8), "#2b2c30", M(-2.2, 3.9, 0)],
      [cyl(0.35, 0.55, 1.6, 10), "#2b2c30", M(3.4, 3.4, 0)], [cyl(0.7, 0.4, 0.5, 10), "#2b2c30", M(3.4, 4.3, 0)], [new THREE.ConeGeometry(1.1, 1.2, 4).rotateZ(-Math.PI / 2), "#8a2a22", M(4.6, 0.8, 0)], [new THREE.SphereGeometry(0.4, 10, 6), "#d9a830", M(0.6, 3.1, 0)]);
    for (const x of [-2.2, -0.4, 1.4, 3.0]) for (const z of [1.1, -1.1]) tp.push([new THREE.CylinderGeometry(0.6, 0.6, 0.2, 12).rotateX(Math.PI / 2), "#8a2a22", M(x, 0.6, z)]);
    const cols = ["#3a6a8a", "#8a6a3a", "#5a7a4a"];
    cols.forEach((c, i) => { const ox = -7.5 - i * 7.2; tp.push([box(6.4, 2.6, 2.5), c, M(ox, 2.0, 0)], [box(6.8, 0.25, 2.8), "#2b2c30", M(ox, 3.45, 0)]); for (const x of [-2.2, 2.2]) for (const z of [1.1, -1.1]) tp.push([new THREE.CylinderGeometry(0.45, 0.45, 0.2, 10).rotateX(Math.PI / 2), "#2b2c30", M(ox + x, 0.45, z)]); for (let w = -2; w <= 2; w += 2) tp.push([box(1.0, 0.8, 2.52), "#f2e6c8", M(ox + w, 2.4, 0)]); });
    const train = new THREE.Mesh(merge(tp), vcm()); train.castShadow = true; group.add(train);
    // el humo de la chimenea: bocanadas que suben, se hinchan y se quedan atrás
    const smoke = particles(260); group.add(smoke.obj); smoke.mat.uniforms.uH.value = 700;
    let lastT = null, puff = 0;
    ticks.push(t => {
      const L = X1 - X0 - 40, u = (t * 14) % (2 * L), fw = u < L, x = X0 + 20 + (fw ? u : 2 * L - u); train.position.set(x, deckY, LZ); train.rotation.y = fw ? 0 : Math.PI;
      const dt = lastT == null ? 0 : Math.max(0, Math.min(0.05, t - lastT)); lastT = t;
      puff += dt * 9;
      while (puff >= 1) { puff -= 1; const r = Math.random; smoke.emit(x + (fw ? 3.4 : -3.4), deckY + 4.7, LZ + (r() - 0.5) * 0.4, (fw ? -6 : 6) + (r() - 0.5), 2.2 + r() * 1.2, (r() - 0.5) * 0.8, 3.2 + r() * 1.5, 1.2, 6.5, 0.55, r() < 0.5 ? "#f2eee8" : "#d8d2ca"); }
      smoke.update(dt);
    });
  }
  // ── globos aerostáticos de colores, flotando despacio ──
  {
    const balloons = [];
    const palettes = [["#d94a3a", "#f2c230"], ["#3f7fd0", "#ffffff"], ["#3aa35b", "#f2c230"], ["#8e5bc4", "#e06aa0"]];
    palettes.forEach((pal, i) => {
      const parts = [];
      for (let s2 = 0; s2 < 10; s2++) { const g = new THREE.SphereGeometry(9, 3, 10, s2 / 10 * Math.PI * 2, Math.PI * 2 / 10); g.scale(1, 1.15, 1); parts.push([g, pal[s2 % 2], M(0, 0, 0), true]); }
      parts.push([new THREE.ConeGeometry(3.2, 5, 10, 1, true).rotateX(Math.PI), pal[0], M(0, -11.5, 0)], [box(1.8, 1.3, 1.8), "#8a5d3b", M(0, -16.5, 0)]);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push([cyl(0.04, 0.04, 4.5, 3), "#3a2a20", M(a * 0.8, -14, b * 0.8)]);
      const m = new THREE.Mesh(merge(parts), vcm()); m.castShadow = false; group.add(m);
      balloons.push({ m, a: i * 1.6, r: 260 + i * 120, y: 130 + i * 35, w: 0.012 + i * 0.004 });
    });
    let bx = 0, bz = 0; for (let i = 0; i < T.n; i++) { bx += T.x[i]; bz += T.z[i]; } bx /= T.n; bz /= T.n;
    ticks.push(t => { for (const b of balloons) { const a = b.a + t * b.w; b.m.position.set(bx + Math.cos(a) * b.r, b.y + Math.sin(t * 0.2 + b.a) * 6, bz + Math.sin(a) * b.r * 0.7); b.m.rotation.y = t * 0.05; } });
  }
  // ── paredes de roca que encajonan el lecho del río (por fuera de la pista, donde va más baja) ──
  {
    const rocks = [], rc = ["#b0583a", "#c06a44", "#9a4a32", "#c98a5a"];
    let ymin = 1e9, ymax = -1e9; for (let i = 0; i < T.n; i++) { ymin = Math.min(ymin, T.y[i]); ymax = Math.max(ymax, T.y[i]); }
    for (let i = 0; i < T.n; i += 4) {
      if (T.y[i] > ymin + (ymax - ymin) * 0.35) continue;
      for (const sg of [1, -1]) {
        const lat = sg * (T.hw[i] + T.edge[i] + 7 + hash(i, sg) * 6), x = T.x[i] - T.tz[i] * lat, z = T.z[i] + T.tx[i] * lat;
        if (!clear(x, z, 4) || hash(i * 3, sg) > 0.7) continue;
        rocks.push([x, heightAt(x, z) - 1, z, hash(i, 2) * 6, [4 + hash(i, 3) * 3, 7 + hash(i, 4) * 9, 4 + hash(i, 5) * 3], rc[i % rc.length]]);
      }
    }
    scatter(group, "rock", rocks);
    const skulls = []; for (let k = 0; k < 18; k++) { const i = Math.floor(hash(k, 7) * T.n), sg = k % 2 ? 1 : -1, lat = sg * (T.hw[i] + T.edge[i] + 3 + hash(k, 8) * 10), x = T.x[i] - T.tz[i] * lat, z = T.z[i] + T.tx[i] * lat; if (clear(x, z, 1)) skulls.push([x, heightAt(x, z), z, hash(k, 9) * 6, 1]); }
    scatter(group, "skull", skulls, { shadow: false });
  }
  // ── matorrales rodantes: cruzan el desierto empujados por el viento ──
  {
    const N = 12, geo = new THREE.IcosahedronGeometry(0.7, 1);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xa88a52, wireframe: false }), N); im.frustumCulled = false; group.add(im);
    const L = []; for (let k = 0; k < N; k++) { const i = Math.floor(hash(k, 3) * T.n); L.push({ x: T.x[i] + (hash(k, 1) - 0.5) * 80, z: T.z[i] + (hash(k, 2) - 0.5) * 80, sp: 3 + hash(k, 4) * 3, rot: 0, s: 0.8 + hash(k, 5) * 0.6 }); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let last = null;
    ticks.push(t => {
      const dt = last == null ? 0 : Math.min(0.05, t - last); last = t;
      L.forEach((f, k) => {
        f.x += f.sp * dt; f.z += Math.sin(t * 0.3 + k) * dt * 0.8; f.rot -= f.sp * dt / 0.7;
        if (f.x > (f.x0 ?? (f.x0 = f.x)) + 220) f.x = f.x0 - 40;
        const hop = Math.abs(Math.sin(t * 2.2 + k)) * 0.5;
        m.compose(v.set(f.x, heightAt(f.x, f.z) + 0.7 * f.s + hop, f.z), q.setFromEuler(e.set(0, 0, f.rot)), sc.setScalar(f.s)); im.setMatrixAt(k, m);
      });
      im.instanceMatrix.needsUpdate = true;
    });
  }
  return t => { for (const f of ticks) f(t); };
}

/** Une geometrías conservando las coordenadas de textura (parts: [geo, color, matriz]) */
function mergeUV(parts) {
  const pos = [], nor = [], uv = [], col = [];
  for (const [g0, hex, Mx] of parts) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()); if (Mx) g.applyMatrix4(Mx); g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : null, c = new THREE.Color(hex);
    for (let i = 0; i < p.length / 3; i++) { pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); nor.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); uv.push(u ? u[i * 2] : 0, u ? u[i * 2 + 1] : 0); col.push(c.r, c.g, c.b); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); o.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); o.computeBoundingSphere();
  return o;
}
/** Una caja cuyas caras llevan la textura repetida (ventanas): cols × pisos en las fachadas */
function windowBox(w, h, d, floors) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const cw = Math.max(1, Math.round(w / 3.2)), cd = Math.max(1, Math.round(d / 3.2));
  const rep = [[cd, floors], [cd, floors], [0, 0], [0, 0], [cw, floors], [cw, floors]];   // +x −x +y −y +z −z
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * rep[f][0], uv.getY(i) * rep[f][1]); }
  return g;
}
const SHOPS = WORLD ? WORLD.shops : ["CAFÉ", "RAMEN", "LIBROS", "FARMACIA", "PANADERÍA", "FLORES", "ZAPATOS", "JUGUETES", "HELADOS", "MÚSICA", "FRUTAS", "PELUQUERÍA", "PIZZA", "BICIS", "ÓPTICA", "SUSHI"];

/** La ciudad: edificios con tiendas y ventanas, y la calle: postes con cables, semáforos, señales, farolas, expendedoras… */
export function dressCity({ group, T, heightAt, clear, distAt, night = false }) {
  const n = T.n, W = i => T.hw[i] + T.edge[i];
  const P = (i, lat) => { const j = wrapI(T, i); return [T.x[j] - T.tz[j] * lat, T.z[j] + T.tx[j] * lat]; };
  const yaw = i => Math.atan2(-T.tz[i], T.tx[i]);
  // texturas: ventanas (una celda que se repite) y letreros de tiendas (una tira por tienda)
  // la ventana (una celda que se repite): marco, alféizar, cruz, reflejo del cielo en diagonal y, a veces, cortina
  const winTex = canvasTex(128, 128, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#e4dfd4"; g.fillRect(18, 14, 92, 94);                       // marco
    const gr = g.createLinearGradient(26, 20, 102, 100); gr.addColorStop(0, "#9cc4e0"); gr.addColorStop(0.45, "#4f7aa0"); gr.addColorStop(1, "#2f4f70");
    g.fillStyle = gr; g.fillRect(26, 20, 76, 78);                                // cristal con el cielo
    g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(30, 60); g.lineTo(60, 24); g.lineTo(74, 24); g.lineTo(34, 74); g.closePath(); g.fill();   // reflejo
    g.fillStyle = "rgba(240,220,190,0.9)"; g.fillRect(26, 20, 16, 78);         // la cortina
    g.fillStyle = "#e4dfd4"; g.fillRect(61, 20, 6, 78); g.fillRect(26, 55, 76, 5);   // la cruz
    g.fillStyle = "#c9c2b4"; g.fillRect(12, 104, 104, 9);                       // alféizar
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(12, 113, 104, 5);
    g.strokeStyle = "#231d2b"; g.lineWidth = 3; g.strokeRect(26, 20, 76, 78);
  });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const signTex = canvasTex(512, 64 * SHOPS.length, (g, w) => SHOPS.forEach((nm, i) => {
    const bg = ["#f2c230", "#d94a3a", "#2f7fbf", "#3aa35b", "#f6f3ea", "#e06aa0", "#8e5bc4", "#1fa3a8"][i % 8];
    g.fillStyle = bg; g.fillRect(0, i * 64, w, 64); g.fillStyle = bg === "#f6f3ea" || bg === "#f2c230" ? "#2b2433" : "#ffffff";
    g.font = "900 44px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(nm, w / 2, i * 64 + 34, w - 30);
  }));
  // ── los solares: a lo largo de las calles (dos filas) y por dentro de las manzanas ──
  const lots = [], grid = new Map(), cell = 24;
  const fits = (x, z, r) => { const gx = Math.floor(x / cell), gz = Math.floor(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz, pr] of grid.get((gx + a) + "," + (gz + b)) || []) if (Math.hypot(px - x, pz - z) < pr + r) return false; return true; };
  const put = (x, z, w, d, rot, floors, face) => {
    const r = Math.hypot(w, d) / 2 * 0.78;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1]]) { const lx = u * w / 2, lz = v * d / 2; if (!clear(x + lx * c + lz * s, z - lx * s + lz * c, 1.6)) return false; }
    if (!fits(x, z, r)) return false;
    const k = Math.floor(x / cell) + "," + Math.floor(z / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, r]);
    lots.push({ x, z, w, d, rot, floors, face }); return true;
  };
  // la plaza (fuente y mercado): un sitio llano y libre, a la vista de la pista; se reserva antes de los edificios
  let plaza = null;
  for (let i = 40; i < n && !plaza; i += 9) for (const sg of [1, -1]) {
    const [x, z] = P(i, sg * (W(i) + 32));
    if (distAt(x, z) > 26 && clear(x, z, 20)) { plaza = { x, z }; const k = Math.floor(x / cell) + "," + Math.floor(z / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, 22]); break; }
  }
  for (let i = 0; i < n; i += 6) for (const sg of [1, -1]) {
    const w = 11 + hash(i, sg) * 7, d = 11 + hash(sg, i) * 4;
    const [x, z] = P(i, sg * (W(i) + 4.2 + d / 2)); put(x, z, w, d, yaw(i) + (sg > 0 ? Math.PI : 0), 2 + Math.floor(hash(i * 3, sg) * 5), true);
    const [x2, z2] = P(i + 3, sg * (W(i) + 4.2 + d + 3 + 7)); put(x2, z2, 12 + hash(i, 7) * 6, 13, yaw(i) + (sg > 0 ? Math.PI : 0), 4 + Math.floor(hash(i, 8) * 6), false);
  }
  let bx = 1e9, bX = -1e9, bz = 1e9, bZ = -1e9; for (let i = 0; i < n; i++) { bx = Math.min(bx, T.x[i]); bX = Math.max(bX, T.x[i]); bz = Math.min(bz, T.z[i]); bZ = Math.max(bZ, T.z[i]); }
  for (let x = bx - 220; x < bX + 220; x += 21) for (let z = bz - 220; z < bZ + 220; z += 21) {
    if (distAt(x, z) < 30 || hash(x, z) < 0.12) continue;
    const far = Math.min(1, Math.max(0, (distAt(x, z) - 30) / 140));
    put(x + (hash(z, x) - 0.5) * 4, z + (hash(x, z) - 0.5) * 4, 13 + hash(x, 1) * 6, 13 + hash(z, 1) * 6, Math.round(hash(x, z * 2) * 4) * Math.PI / 2, 3 + Math.floor(hash(x * 2, z) * (5 + far * 9)), false);
  }
  // ── construir los edificios, juntos por zonas (tres mallas por zona: pisos con ventanas, el resto y los letreros) ──
  const WALL = ["#f2ede2", "#e8d8c0", "#d9e4e8", "#f0d8c8", "#e0e0d4", "#cfd8c8", "#f4e6c8", "#d8cdd8"], SHOPC = ["#7a8a96", "#8a7a6a", "#6a7a6a", "#9a8070", "#5a6a7a"], AWN = ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230", "#e06aa0", "#ffffff"];
  const zones = new Map();
  for (const L of lots) {
    const zk = Math.floor(L.x / 200) + "," + Math.floor(L.z / 200);
    if (!zones.has(zk)) zones.set(zk, { up: [], rest: [], signs: [] });
    const Z = zones.get(zk), y = heightAt(L.x, L.z), h0 = L.face ? 4 : 3.2, H = L.floors * 3.2, wc = WALL[Math.floor(hash(L.x, L.z) * WALL.length)];
    const B = (lx, ly, lz) => new THREE.Matrix4().makeTranslation(L.x, y, L.z).multiply(new THREE.Matrix4().makeRotationY(L.rot)).multiply(new THREE.Matrix4().makeTranslation(lx, ly, lz));
    Z.rest.push([box(L.w + 0.3, 4, L.d + 0.3), "#a8a29a", B(0, -2, 0)]);
    Z.rest.push([box(L.w, h0, L.d), L.face ? SHOPC[Math.floor(hash(L.z, L.x) * SHOPC.length)] : wc, B(0, h0 / 2, 0)]);
    Z.up.push([windowBox(L.w, H, L.d, L.floors), wc, B(0, h0 + H / 2, 0)]);
    Z.rest.push([box(L.w + 0.4, 0.5, L.d + 0.4), "#c8c2b8", B(0, h0 + H + 0.25, 0)]);   // remate de la azotea
    // molduras: una franja en cada piso de la fachada de la calle y pilastras en las esquinas
    for (let f = 1; f < L.floors; f++) Z.rest.push([box(L.w + 0.16, 0.16, 0.22), "#d8d2c6", B(0, h0 + f * (H / L.floors), L.d / 2 + 0.08)]);
    for (const sx of [-1, 1]) Z.rest.push([box(0.45, H, 0.3), "#cfc8bc", B(sx * (L.w / 2 - 0.1), h0 + H / 2, L.d / 2 + 0.1)]);
    if (L.face) {   // la tienda: escaparate, puerta, toldo y letrero, del lado de la calle (+z local)
      const fz = L.d / 2;
      Z.rest.push([box(L.w * 0.62, 2.3, 0.06), "#2d4058", B(-L.w * 0.12, 1.45, fz + 0.03)], [box(1.1, 2.4, 0.06), "#4a3a2e", B(L.w * 0.34, 1.2, fz + 0.03)]);
      Z.rest.push([box(L.w * 0.9, 0.12, 1.5), AWN[Math.floor(hash(L.x * 3, L.z) * AWN.length)], B(0, 3.0, fz + 0.75).multiply(new THREE.Matrix4().makeRotationX(0.32))]);
      const si = Math.floor(hash(L.x, L.z * 3) * SHOPS.length), v0 = 1 - (si + 1) / SHOPS.length, v1 = 1 - si / SHOPS.length;
      const g = new THREE.PlaneGeometry(L.w * 0.7, 0.85), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, uv.getY(k) > 0.5 ? v1 : v0);
      Z.signs.push([g, "#ffffff", B(0, 3.6, fz + 0.06)]);
    }
    // balcones con macetas en los pisos de arriba (fachada de la calle) y letreros verticales en las tiendas
    if (L.floors >= 3 && hash(L.x * 5, L.z) < 0.55) {
      const nb = Math.max(1, Math.floor(L.w / 4.5));
      for (let f = 1; f < L.floors; f += 1 + (hash(L.x, f) < 0.4 ? 1 : 0)) for (let b = 0; b < nb; b++) {
        const bx = -L.w / 2 + (b + 0.5) * L.w / nb, by = h0 + f * 3.2 + 0.1;
        Z.rest.push([box(2.2, 0.14, 0.9), "#d8d2c6", B(bx, by, L.d / 2 + 0.45)], [box(2.2, 0.75, 0.05), "#3a3f4a", B(bx, by + 0.45, L.d / 2 + 0.88)]);
        if (hash(bx + L.x, f) < 0.6) Z.rest.push([box(0.5, 0.3, 0.3), "#c0663f", B(bx - 0.6, by + 0.22, L.d / 2 + 0.6)], [box(0.55, 0.45, 0.4), ["#d0508a", "#5f9a3a", "#e8892a"][f % 3], B(bx - 0.6, by + 0.55, L.d / 2 + 0.6)]);
      }
    }
    if (L.face && hash(L.z * 7, L.x) < 0.45) {
      const vh = Math.min(7, 2.5 + L.floors * 1.6), vx = (hash(L.x, 2) < 0.5 ? -1 : 1) * (L.w / 2 - 0.5), vc = AWN[Math.floor(hash(L.z, 9) * AWN.length)];
      Z.rest.push([box(0.7, vh, 0.3), vc, B(vx, h0 + 0.6 + vh / 2, L.d / 2 + 0.6)], [box(0.12, vh, 0.32), "#3a3f4a", B(vx, h0 + 0.6 + vh / 2, L.d / 2 + 0.38)]);
      for (let k = 0; k < Math.floor(vh / 1.1); k++) Z.rest.push([box(0.46, 0.5, 0.04), "#ffffff", B(vx, h0 + 1.2 + k * 1.1, L.d / 2 + 0.77)]);
    }
    // la azotea: depósito de agua, aparatos de aire o un cartel
    const hr = hash(L.z * 3, L.x), ry = h0 + H + 0.5;
    if (hr < 0.3) { Z.rest.push([cyl(1.1, 1.1, 2.0, 12), "#b8a890", B(L.w * 0.2, ry + 2.2, -L.d * 0.15)], [new THREE.ConeGeometry(1.2, 0.7, 12), "#8a7a6a", B(L.w * 0.2, ry + 3.55, -L.d * 0.15)]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) Z.rest.push([box(0.12, 1.2, 0.12), "#6a6a6a", B(L.w * 0.2 + a * 0.7, ry + 0.6, -L.d * 0.15 + b * 0.7)]); }
    else if (hr < 0.7) for (let k = 0; k < 3; k++) Z.rest.push([box(1.0, 0.8, 0.8), "#c8ccd0", B(-L.w * 0.3 + k * 1.4, ry + 0.4, L.d * 0.2)]);
    else if (hr < 0.8) Z.rest.push([box(0.12, 3, 0.12), "#4a4f58", B(-L.w * 0.25, ry + 1.5, 0)], [box(0.12, 3, 0.12), "#4a4f58", B(L.w * 0.25, ry + 1.5, 0)], [box(L.w * 0.7, 2.4, 0.2), AWN[Math.floor(hr * 60) % AWN.length], B(0, ry + 3.2, 0)]);
  }
  const mUp = new THREE.MeshLambertMaterial({ vertexColors: true, map: winTex }), mRest = new THREE.MeshLambertMaterial({ vertexColors: true }), mSign = new THREE.MeshLambertMaterial({ map: signTex, vertexColors: true });
  if (night) {
    // de noche: ventanas encendidas al azar (un mosaico de 4×4 ventanas que se repite) y letreros luminosos
    const lit = canvasTex(256, 256, g => { g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const r = Math.random(); if (r < 0.45) continue; g.fillStyle = r < 0.75 ? "#ffd27a" : r < 0.92 ? "#ffe9b0" : "#a8d8ff"; g.fillRect(a * 64 + 14, b * 64 + 12, 36, 38); } });
    lit.wrapS = lit.wrapT = THREE.RepeatWrapping; lit.repeat.set(0.25, 0.25);
    mUp.emissive = new THREE.Color(0xffffff); mUp.emissiveMap = lit; mUp.emissiveIntensity = 1.1;
    mSign.emissive = new THREE.Color(0xffffff); mSign.emissiveMap = signTex; mSign.emissiveIntensity = 0.8;
  }
  for (const Z of zones.values()) for (const [list, mat] of [[Z.up, mUp], [Z.rest, mRest], [Z.signs, mSign]]) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeUV(list), mat); m.castShadow = list !== Z.signs; m.receiveShadow = true; m.name = "building"; group.add(m);
  }
  // ── la calle ──
  const poles = [], lamps = [], lights = [], signs = [], vend = [], mail = [], bikes = [], trees = [], people = [], stops = [], benches = [];
  const wires = [];
  let lastPole = null;
  for (let i = 0; i < n; i += 2) {
    // postes eléctricos (a la izquierda), cada ~30 m, con tres cables combados entre poste y poste
    if (i % 16 === 0) {
      const [x, z] = P(i, -(W(i) + 1.3));
      if (clear(x, z, 0.3)) {
        const y = heightAt(x, z), r = yaw(i); poles.push([x, y, z, r, 1]);
        const arm = [-1.2, 0.4, 1.2].map(o => [x + Math.sin(r) * 0 + -Math.sin(r) * 0 + o * Math.sin(r + Math.PI / 2) * 0, 0, 0]); void arm;
        const tips = [-1.2, 0.4, 1.2].map(o => { const c = Math.cos(r), s = Math.sin(r); return [x + o * s, y + 9.55, z + o * c]; });
        if (lastPole && Math.hypot(lastPole[0][0] - tips[0][0], lastPole[0][2] - tips[0][2]) < 48) for (let w = 0; w < 3; w++) {
          const a = lastPole[w], b = tips[w];
          for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, sag = q => -Math.sin(q * Math.PI) * 0.9; wires.push(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 + sag(t0), a[2] + (b[2] - a[2]) * t0, a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 + sag(t1), a[2] + (b[2] - a[2]) * t1); }
        }
        lastPole = tips;
      } else lastPole = null;
    }
    // farolas (a la derecha), cada ~40 m
    if (i % 20 === 10) { const [x, z] = P(i, W(i) + 1.2); if (clear(x, z, 0.3)) lamps.push([x, heightAt(x, z), z, yaw(i) + Math.PI / 2 + Math.PI, 1, "#fff2c0"]); }
    // semáforos al entrar en las curvas, con el brazo sobre la calzada
    const j = wrapI(T, i + 6);
    if (T.curv[i] < 0.01 && T.curv[j] > 0.015 && i % 4 === 0) {
      const sg = hash(i, 5) > 0.5 ? 1 : -1, [x, z] = P(i, sg * (W(i) + 0.8));
      if (clear(x, z, 0.2)) { const dx = T.tz[i] * sg, dz = -T.tx[i] * sg; lights.push([x, heightAt(x, z), z, Math.atan2(-dz, dx), 1]); }
    }
    // señales, expendedoras, buzones, bicis, árboles, bancos y gente por las aceras
    const h = hash(i * 1.7, 3), sg = hash(i, 11) > 0.5 ? 1 : -1, [ax, az] = P(i + 1, sg * (W(i) + 2.6)), ay = heightAt(ax, az), face = yaw(i) + (sg > 0 ? Math.PI : 0);
    if (!clear(ax, az, 0.3)) continue;
    if (h < 0.06) signs.push([ax, ay, az, face, 1, ["#2f7fbf", "#d94a3a", "#2f7fbf"][i % 3]]);
    else if (h < 0.13) { vend.push([ax, ay, az, face, 1, ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230"][i % 4]]); const [bx2, bz2] = P(i + 2, sg * (W(i) + 2.6)); vend.push([bx2, heightAt(bx2, bz2), bz2, face, 1, ["#e06aa0", "#f6f3ea", "#d94a3a"][i % 3]]); }
    else if (h < 0.16) mail.push([ax, ay, az, face, 1, "#f2c230"]);
    else if (h < 0.21) bikes.push([ax, ay, az, face + Math.PI / 2, 1, ["#d94a3a", "#3f7fd0", "#3aa35b", "#f2f2f2"][i % 4]]);
    else if (h < 0.3) trees.push([ax, ay, az, h * 40, 0.7, ["#5f9a3a", "#6fa848", "#4f8a34"][i % 3]]);
    else if (h < 0.33) benches.push([ax, ay, az, face, 1]);
    else if (h < 0.45) people.push([ax, ay, az, face + (hash(i, 2) - 0.5) * 2, 1, ["#d94a3a", "#3f7fd0", "#e0a020", "#3aa35b", "#f2f2f2", "#8e5bc4", "#1d1f22", "#e06aa0"][i % 8]]);
    else if (h < 0.452 && stops.length < 3) stops.push([ax, ay, az, face, 1, "#2f7fbf"]);
  }
  scatter(group, "utilityPole", poles); scatter(group, "lamp", lamps); scatter(group, "trafficLight", lights); scatter(group, "roadSign", signs, { shadow: false });
  scatter(group, "vending", vend); scatter(group, "mailbox", mail); scatter(group, "bike", bikes, { shadow: false }); scatter(group, "maple", trees); scatter(group, "bench", benches);
  scatter(group, "person", people, { shadow: false }); scatter(group, "busStop", stops);
  if (wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2b2c30 })); l.frustumCulled = false; group.add(l); }
  // ── coches aparcados (en el hueco entre la primera fila de casas y la segunda), scooters y papeleras en las aceras ──
  {
    const cars = [], scoot = [], bins = [], carC = ["#d94a3a", "#2f7fbf", "#f2f2f2", "#f2c230", "#3aa35b", "#8e5bc4", "#e06aa0", "#5a5f68"];
    for (let i = 3; i < n; i += 5) for (const sg of [1, -1]) {
      const h = hash(i * 2.3, sg);
      if (h < 0.4) { const [x, z] = P(i, sg * (W(i) + 4.2 + 12 + 6)); if (clear(x, z, 1) && fits(x, z, 2.2)) cars.push([x, heightAt(x, z), z, yaw(i) + (h < 0.2 ? Math.PI : 0), 1, carC[i % carC.length]]); }
      const [sx, sz] = P(i + 2, sg * (W(i) + 3.4));
      if (h > 0.85 && clear(sx, sz, 0.2)) scoot.push([sx, heightAt(sx, sz), sz, yaw(i) + Math.PI / 2, 1, carC[(i + 3) % carC.length]]);
      else if (h > 0.78 && clear(sx, sz, 0.2)) bins.push([sx, heightAt(sx, sz), sz, 0, 1]);
    }
    scatter(group, "car", cars); scatter(group, "scooter", scoot, { shadow: false }); scatter(group, "bin", bins, { shadow: false });
  }
  // ── la plaza: fuente en el centro, puestos de mercado alrededor, árboles, bancos y gente ──
  if (plaza) {
    const { x, z } = plaza, parts = [];
    let y = heightAt(x, z); for (let a = 0; a < 6.28; a += 0.5) y = Math.max(y, heightAt(x + Math.cos(a) * 7.6, z + Math.sin(a) * 7.6));   // en el punto más alto de su planta
    parts.push([cyl(7.6, 7.8, 5, 32), "#c8c2b8", M(0, -2.5, 0)], [cyl(7.4, 7.6, 0.3, 32), "#d8d2c6", M(0, 0.15, 0)], [cyl(4.4, 4.6, 0.8, 28), "#c8c2b8", M(0, 0.6, 0)], [cyl(4.1, 4.1, 0.1, 28), "#5aa8c8", M(0, 0.9, 0)],
      [cyl(0.5, 0.7, 2.4, 14), "#c8c2b8", M(0, 1.9, 0)], [cyl(1.6, 0.6, 0.5, 18), "#c8c2b8", M(0, 3.2, 0)], [cyl(1.5, 1.5, 0.08, 18), "#5aa8c8", M(0, 3.42, 0)], [new THREE.SphereGeometry(0.4, 12, 8), "#c8c2b8", M(0, 3.9, 0)]);
    const m = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m);
    const stalls = [], benches = [], trees = [], ppl = [], sc = ["#d94a3a", "#2f7fbf", "#3aa35b", "#f2c230", "#e06aa0", "#ffffff"];
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2, r = 13, sx2 = x + Math.cos(a) * r, sz2 = z + Math.sin(a) * r;
      if (k % 2 === 0) stalls.push([sx2, heightAt(sx2, sz2), sz2, -a - Math.PI / 2, 1, sc[k % sc.length]]); else benches.push([sx2, heightAt(sx2, sz2), sz2, -a + Math.PI / 2, 1]);
      const tx = x + Math.cos(a + 0.3) * 18, tz = z + Math.sin(a + 0.3) * 18; trees.push([tx, heightAt(tx, tz), tz, a, 0.8, ["#5f9a3a", "#6fa848"][k % 2]]);
      for (let q = 0; q < 2; q++) { const pr = 7 + hash(k, q) * 5, pa = a + q * 0.3, px = x + Math.cos(pa) * pr, pz = z + Math.sin(pa) * pr; ppl.push([px, heightAt(px, pz), pz, hash(k, q + 2) * 6, 1, sc[(k + q) % sc.length]]); }
    }
    scatter(group, "stall", stalls); scatter(group, "bench", benches); scatter(group, "maple", trees); scatter(group, "person", ppl, { shadow: false });
  }
  // ── banderines de colores cruzando las calles en las rectas ──
  {
    const pos = [], col = [], cc = ["#d94a3a", "#f2c230", "#2f7fbf", "#3aa35b", "#e06aa0", "#ffffff"].map(h => new THREE.Color(h));
    let last = -99;
    for (let i = 20; i < n - 4; i += 2) {
      if (T.curv[i] > 0.004 || i - last < 26) continue;
      last = i;
      for (let line = 0; line < 2; line++) {
        const j = i + line * 3, w = W(j) + 1.5, [ax, az] = P(j, -w), [bx, bz] = P(j, w), ya = heightAt(ax, az) + 7.5 - line * 0.6, yb = heightAt(bx, bz) + 7.5 - line * 0.6;
        const N = Math.floor(w * 2 / 0.9);
        for (let k = 0; k < N; k++) {
          const t0 = k / N, t1 = (k + 0.6) / N, sag = t => -Math.sin(t * Math.PI) * 1.4;
          const p0 = [ax + (bx - ax) * t0, ya + (yb - ya) * t0 + sag(t0), az + (bz - az) * t0], p1 = [ax + (bx - ax) * t1, ya + (yb - ya) * t1 + sag(t1), az + (bz - az) * t1];
          const tm = (t0 + t1) / 2, p2 = [ax + (bx - ax) * tm, ya + (yb - ya) * tm + sag(tm) - 0.55, az + (bz - az) * tm];
          pos.push(...p0, ...p1, ...p2); const c = cc[(k + line) % cc.length]; for (let q = 0; q < 3; q++) col.push(c.r, c.g, c.b);
        }
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; group.add(m);
    }
  }
  // ── pasos de cebra en algunas rectas (rayas blancas sobre el asfalto) ──
  {
    const parts = []; let done = 0;
    for (let i = 30; i < n - 10 && done < 6; i += 37) {
      if (T.curv[i] > 0.004 || T.ramp[i]) continue;
      const hw = T.hw[i], r = yaw(i);
      for (let k = -Math.floor(hw / 1.1); k <= Math.floor(hw / 1.1); k++) { const [x, z] = P(i, k * 1.1); parts.push([box(3.2, 0.03, 0.55), "#f4f1e8", new THREE.Matrix4().makeTranslation(x, T.y[i] - k * 1.1 * Math.tan(T.bank[i]) + 0.04, z).multiply(new THREE.Matrix4().makeRotationY(r))]); }
      done++;
    }
    if (parts.length) { const m = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.receiveShadow = true; group.add(m); }
  }
}

/** Junta dos geometrías con color por vértice (la segunda, teñida) */
function mergeGeos(gs, cols) {
  const pos = [], nor = [], col = [];
  gs.forEach((g, gi) => { if (!g) return; const p = g.attributes.position.array, nn = g.attributes.normal.array, c = g.attributes.color.array, tint = gi === 1 ? new THREE.Color(cols[1]) : null;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(nn[i]); col.push(tint ? c[i] * [tint.r, tint.g, tint.b][i % 3] : c[i]); } });
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); o.computeBoundingSphere(); return o;
}

/** Más vida en costa, bosque y cañón: veleros que navegan, terrazas, coches; canoas, excursionistas y un mirador; un rancho con vacas */
export function dressExtras({ group, def, T, S, heightAt, clear, slopeAt, distAt, water }) {
  const ticks = [], n = T.n, W = i => T.hw[i] + T.edge[i];
  const P = (i, lat) => { const j = wrapI(T, i); return [T.x[j] - T.tz[j] * lat, T.z[j] + T.tx[j] * lat]; };
  const yaw = i => Math.atan2(-T.tz[i], T.tx[i]);
  const cc = ["#d94a3a", "#2f7fbf", "#f2c230", "#3aa35b", "#e06aa0", "#f2f2f2", "#8e5bc4"];
  if (def.theme === "coast") {
    // veleros que cruzan la bahía despacio (una malla cada uno)
    const sails = [];
    for (let k = 0; k < 5; k++) {
      const parts = [[new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), "#f4f4f2", M(0, 0.7, 0, 0, 0, 0, 3.4, 1.0, 1.1)], [box(6, 0.14, 1.9), "#b88a5a", M(0, 0.72, 0)], [cyl(0.08, 0.08, 9, 6), "#cccccc", M(0, 5, 0)]];
      const sail = new THREE.BufferGeometry(); sail.setAttribute("position", new THREE.Float32BufferAttribute([0.1, 1.5, 0, 0.1, 9, 0, 3.6, 1.5, 0], 3)); sail.computeVertexNormals();
      const jib = new THREE.BufferGeometry(); jib.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.6, 0, 0, 8, 0, -2.6, 1.5, 0], 3)); jib.computeVertexNormals();
      parts.push([sail, cc[k % cc.length]], [jib, "#ffffff"]);
      const m = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); group.add(m);
      sails.push({ m, x0: -500 + k * 260, z: 330 + (k % 3) * 110, sp: 3 + k * 0.7, ph: k * 1.7 });
    }
    ticks.push(t => { for (const b of sails) { const x = ((b.x0 + t * b.sp + 700) % 1700) - 700; b.m.position.set(x, water + Math.sin(t * 1.3 + b.ph) * 0.15, b.z); b.m.rotation.set(Math.sin(t * 0.9 + b.ph) * 0.04, 0, Math.sin(t * 1.1 + b.ph) * 0.06); } });
    // terrazas en el lado del pueblo del paseo, coches aparcados y papeleras junto a la cuesta
    const cafes = [], cars = [], bins = [];
    for (let i = 70; i < n; i += 7) {
      const [x, z] = P(i, -(W(i) + 6)); if (!clear(x, z, 2)) continue;
      const h = hash(i, 3); const y = heightAt(x, z);
      if (h < 0.22 && slopeAt(x, z) < 0.2) cafes.push([x, y, z, h * 30, 1, cc[i % cc.length]]);
      else if (h < 0.42 && slopeAt(x, z) < 0.25) cars.push([x, y, z, yaw(i), 1, cc[(i + 2) % cc.length]]);
      else if (h < 0.5) bins.push([x, y, z, 0, 1]);
    }
    scatter(group, "cafe", cafes); scatter(group, "car", cars); scatter(group, "bin", bins, { shadow: false });
  } else if (def.theme === "forest") {
    // canoas en el lago que van y vienen
    const canoes = [];
    for (let k = 0; k < 4; k++) { const cp = PROPS.canoe(), geoP = mergeGeos([cp.fixed, cp.tint], ['#8a5d3b', ['#d94a3a', '#2f7fbf', '#3aa35b', '#f2c230'][k]]); const m = new THREE.Mesh(geoP, new THREE.MeshLambertMaterial({ vertexColors: true })); group.add(m); canoes.push({ m, a: k * 1.6, r: 20 + k * 9 }); }
    ticks.push(t => { for (const c of canoes) { const a = c.a + t * 0.04, x = 109 + Math.cos(a) * c.r * 0.7, z = 205 + Math.sin(a) * c.r; c.m.position.set(x, water + 0.05 + Math.sin(t * 2 + c.a) * 0.03, z); c.m.rotation.y = -a - Math.PI / 2; } });
    // excursionistas por la orilla y el bosque, y una torre mirador de madera en lo alto
    const hikers = [];
    for (let k = 0; k < 40; k++) { const i = Math.floor(hash(k, 1) * n), sg = k % 2 ? 1 : -1, [x, z] = P(i, sg * (W(i) + 8 + hash(k, 2) * 25)); if (clear(x, z, 2) && heightAt(x, z) > water + 1) hikers.push([x, heightAt(x, z), z, hash(k, 3) * 6, 1, ["#d94a3a", "#3f7fd0", "#e0a020", "#3aa35b"][k % 4]]); }
    scatter(group, "person", hikers, { shadow: false });
    let top = null; for (let x = -250; x < 450; x += 20) for (let z = -150; z < 650; z += 20) { if (distAt(x, z) < 40 || slopeAt(x, z) > 0.3) continue; const h = heightAt(x, z); if (!top || h > top.h) top = { x, z, h }; }
    if (top) {
      const parts = [];
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push([box(0.4, 12, 0.4), "#6e4a2e", M(a * 1.8, 6, b * 1.8, a * 0.04, 0, b * 0.04)]);
      for (let k = 1; k < 4; k++) parts.push([box(4.2, 0.2, 0.2), "#7d5233", M(0, k * 3, 1.9)], [box(4.2, 0.2, 0.2), "#7d5233", M(0, k * 3, -1.9)], [box(0.2, 0.2, 4.2), "#7d5233", M(1.9, k * 3, 0)], [box(0.2, 0.2, 4.2), "#7d5233", M(-1.9, k * 3, 0)]);
      parts.push([box(5, 0.3, 5), "#8a5d3b", M(0, 12, 0)], [box(5, 1, 0.12), "#7d5233", M(0, 12.6, 2.45)], [box(5, 1, 0.12), "#7d5233", M(0, 12.6, -2.45)], [box(0.12, 1, 5), "#7d5233", M(2.45, 12.6, 0)], [box(0.12, 1, 5), "#7d5233", M(-2.45, 12.6, 0)]);
      const roof = new THREE.ConeGeometry(3.8, 2.4, 4); roof.rotateY(Math.PI / 4); parts.push([roof, "#8a3a2a", M(0, 15.6, 0)]);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push([box(0.2, 2.6, 0.2), "#6e4a2e", M(a * 2.3, 13.5, b * 2.3)]);
      const m = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(top.x, top.h - 0.3, top.z); m.castShadow = true; group.add(m);
    }
  } else if (def.theme === "canyon") {
    // el rancho: granero rojo, cercado y vacas, en un llano a la vista de la pista
    let spot = null;
    for (let i = 30; i < n && !spot; i += 11) for (const sg of [1, -1]) { const [x, z] = P(i, sg * (W(i) + 55)); if (distAt(x, z) > 40 && clear(x, z, 30) && slopeAt(x, z) < 0.15) { spot = { x, z, r: yaw(i) }; break; } }
    if (spot) {
      const { x, z, r } = spot, y = heightAt(x, z), parts = [];
      parts.push([box(14, 4, 11), "#a8382a", M(0, -1, 0)], [box(14, 6, 11), "#b84a32", M(0, 3, 0)], [box(4, 4.6, 0.15), "#f2ece0", M(0, 2.3, 5.55)], [box(3.6, 4.2, 0.18), "#7a2a1e", M(0, 2.1, 5.6)]);
      const roof = new THREE.CylinderGeometry(7.6, 7.6, 15, 3, 1); roof.rotateZ(Math.PI / 2); parts.push([roof, "#5a3a2e", M(0, 8.2, 0, 0, 0, 0, 1, 0.5, 0.78)], [box(1.6, 1.4, 0.15), "#f2ece0", M(0, 8.2, 5.62)]);
      parts.push([cyl(2.2, 2.2, 10, 14), "#c8ccd0", M(10, 5, -2)], [new THREE.SphereGeometry(2.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#a8acb0", M(10, 10, -2)]);   // silo
      const m = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, y, z); m.rotation.y = r; m.castShadow = true; group.add(m);
      const fences = [], cows = [], R2 = 24;
      for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2, fx = x + Math.cos(a) * R2 + 26 * Math.cos(r), fz = z + Math.sin(a) * R2 - 26 * Math.sin(r); fences.push([fx, heightAt(fx, fz), fz, -a + Math.PI / 2, 1.55]); }
      for (let k = 0; k < 9; k++) { const a = hash(k, 1) * 6.28, d = hash(k, 2) * 18, cx2 = x + Math.cos(a) * d + 26 * Math.cos(r), cz2 = z + Math.sin(a) * d - 26 * Math.sin(r); cows.push([cx2, heightAt(cx2, cz2), cz2, hash(k, 3) * 6, 1, ["#f4efe6", "#8a5a3a", "#2b2420"][k % 3]]); }
      scatter(group, "fence", fences); scatter(group, "cow", cows);
    }
  }
  return t => { for (const f of ticks) f(t); };
}
