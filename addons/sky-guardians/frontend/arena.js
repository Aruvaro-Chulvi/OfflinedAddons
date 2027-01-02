/* ═══════════════════════════════════════════════════════════════════════════
   🌆 La ciudad de Arcade Flow Sky Defender — el escenario propio (sin mapa ni descargas): el trazado y los choques
   Un valle de 28 km: la explanada de la torre en el centro, una ciudad de avenidas hasta ~5 km (centro, tres barrios de torres,
   parques, un río con puentes, un tren elevado, estadio y noria), campos alrededor y un anillo de montañas a 8–11 km.
   Aquí se decide dónde va cada edificio (siempre lo mismo: la semilla es fija) y se contesta al motor (fs-main.js,
   api.start({ arena })) por el suelo y los edificios: groundAt / buildingAt. De cómo se ve se encargan city.js (edificios, calles
   y detalle), facades.js (fachadas y carteles), sky.js (cielo y hora) y toon.js (sombreado de dibujo, como Offlined Karts).
   ═══════════════════════════════════════════════════════════════════════════ */
import { dress } from "./city.js";
import { createSky } from "./sky.js";
import { toon, rng } from "./toon.js";


// Dónde «está» la arena: en medio del Atlántico (para el sol, la hora y las estaciones; ahí no hay monumentos 3D)
export const ARENA_LL = { lat: 33.5, lon: -32 };

const SIZE = 28000, CELLS = 160;            // suelo: 28 km de lado, celdas de 175 m
const BLOCK = 200, STREET = 40;              // manzanas de 200 m con calles de 40 m (las líneas de la rejilla)
const AVENUE = 800;                          // cada 4 calles, una avenida principal con tráfico de luces
const AVE_HALF = 75;                         // media anchura libre de las avenidas (150 m): se vuela y se gira entre los edificios
const CITY_R = 5200, PLAZA_R = 360;          // la ciudad, y el hueco de la explanada (torre y antiaéreos)
const RAIL_R = 2400, RAIL_Y = 30, RAIL_W = 7; // tren elevado: radio, altura del tablero y media anchura
const RIV_W = 85, RIV_A = 260, RIV_F = 0.0011;   // canal: media anchura, y amplitud y frecuencia de sus curvas

// Colores del suelo de fuera de la ciudad: llano, laderas, roca y nieve. La ciudad tiene cinco barrios: el centro y cuatro cuñas
const LAND = ["#8cb854", "#7aa84c", "#a59a86", "#f4f6fa"];
const CENTER_R = 1050;   // el barrio 0, alrededor de la torre
const districtOf = (x, z) => (Math.hypot(x, z) < CENTER_R ? 0 : 1 + Math.min(3, Math.floor(((Math.atan2(z, x) + 0.5 + Math.PI * 3) % (Math.PI * 2)) / (Math.PI / 2))));

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Altura del terreno (la misma función para la malla y para los choques)
function heightFn(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  const hills = (Math.sin(x * 0.00031 + 1.3) * Math.sin(z * 0.00027 + 0.4) + 0.5 * Math.sin(x * 0.0009 + z * 0.0007)) * 28 * smooth(CITY_R, CITY_R + 1600, r);
  const shape = 0.55 + 0.45 * Math.sin(a * 5 + 1.1) * (0.6 + 0.4 * Math.sin(a * 13 + 0.7)) + 0.18 * Math.sin(a * 29 + 2.0);
  const ring = smooth(7900, 11200, r) * (420 + 760 * Math.max(0, shape));
  return hills + ring;
}

// maxH: alto máximo de un edificio entero (pisos y antena incluidos): por debajo de la torre, para que destaque
// shadows: los edificios hacen sombra (en «Rendimiento», no)
export function createArena(THREE, { seed = 7, maxH = 198, shadows = true } = {}) {
  let t = 0;
  const root = new THREE.Group(); root.name = "sg-arena";
  // ── Trazado de la ciudad: canal (rumbo, distancia al centro y fase) y tres barrios de torres ──
  const L0 = rng(seed * 17 + 3), rivA = L0() * Math.PI * 2, rivC = Math.cos(rivA), rivS = Math.sin(rivA), rivO = 1420 + L0() * 380, rivP = L0() * 6.28;
  const river = (x, z) => {   // distancia al eje del canal (la misma cuenta que en el sombreador del suelo)
    const u = x * rivC + z * rivS, v = -x * rivS + z * rivC, a = u * RIV_F + rivP, k = RIV_A * RIV_F * Math.cos(a);
    return Math.abs(v - rivO - RIV_A * Math.sin(a)) / Math.sqrt(1 + k * k);
  };
  const subA = L0() * 6.28, subs = [0, 1, 2].map(i => { const a = subA + i * 2.094 + (L0() - 0.5) * 0.5, d = 3000 + L0() * 700; return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: 750 + L0() * 250 }; });
  const disposables = [];
  const keep = x => { disposables.push(x); return x; };

  // ── Suelo ──
  const N = CELLS + 1, H = new Float32Array(N * N), step = SIZE / CELLS, half = SIZE / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = heightFn(-half + i * step, -half + j * step);
  const geo = keep(new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS)); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), [cLow, cHill, cRock, cSnow] = LAND.map(x => new THREE.Color(x)), c = new THREE.Color();
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k), i = Math.round((x + half) / step), j = Math.round((z + half) / step), h = H[j * N + i], n = 60 * Math.sin(x * 0.004) * Math.sin(z * 0.0047 + 1);
    pos.setY(k, h);
    c.copy(cLow).lerp(cHill, smooth(20, 160, h + n)).lerp(cRock, smooth(330, 520, h + n)).lerp(cSnow, smooth(760, 860, h + n * 1.4));
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, null); ground.receiveShadow = true; ground.name = "sg-arena-ground";
  ground.renderOrder = 1;   // después de los edificios: así no se pinta el suelo que tapan (su sombreador es el más caro)
  root.add(ground);

  // ── Ciudad ──
  const R = rng(seed), bridges = [], signs = [], boxes = [], parts = [], grid = new Map(), tall = [];
  const cellKey = (i, j) => (i + 512) * 1024 + j + 512;   // clave numérica: se consulta por cada bala y fotograma
  const addToGrid = b => {   // en todas las celdas que toca
    for (let i = Math.floor(b.x0 / BLOCK); i <= Math.floor(b.x1 / BLOCK); i++) for (let j = Math.floor(b.z0 / BLOCK); j <= Math.floor(b.z1 / BLOCK); j++) {
      const key = cellKey(i, j); (grid.get(key) || grid.set(key, []).get(key)).push(b);
    }
  };
  const nb = Math.ceil(CITY_R / BLOCK);
  // Cuánto de «centro» tiene un punto (0–1): el centro de verdad y los tres barrios de torres
  const core = (x, z) => { let c = Math.max(0, 1 - Math.hypot(x, z) / 3300); for (const q of subs) c = Math.max(c, 1.0 * (1 - Math.hypot(x - q.x, z - q.z) / (q.r * 1.7))); return c; };
  // ¿Cabe un edificio aquí? Ni en el canal ni bajo la vía del tren
  const blocked = (x, z, hw, hd) => {
    const m = Math.hypot(hw, hd);
    return river(x, z) < RIV_W + 10 + m || Math.abs(Math.hypot(x, z) - RAIL_R) < RAIL_W + 8 + m;
  };
  const special = new Map(), parks = [], bk = (bi, bj) => bi + "," + bj;
  // Estadio y noria: la manzana libre que mejor les va (lejos de la vía y del canal; la noria, en la orilla)
  {
    let st = null, wh = null;
    for (let bj = -nb; bj < nb; bj++) for (let bi = -nb; bi < nb; bi++) {
      const x = (bi + 0.5) * BLOCK, z = (bj + 0.5) * BLOCK, r = Math.hypot(x, z), rv = river(x, z), j = L0();
      if (r < 900 || r > 3400 || Math.abs(r - RAIL_R) < 150) continue;
      // las manzanas pegadas a una avenida principal, fuera: el estadio y la noria la pisarían
      if ([x, z].some(c => Math.abs(c - Math.round(c / AVENUE) * AVENUE) < 150)) continue;
      const a = Math.abs(rv - (RIV_W + 85)) + r * 0.03; if (rv > RIV_W + 75 && (!wh || a < wh.a)) wh = { a, x, z, bi, bj };
      const b = Math.abs(r - 1500) + j * 500; if (rv > RIV_W + 190 && (!st || b < st.a)) st = { a: b, x, z, bi, bj };
    }
    if (wh) special.set(bk(wh.bi, wh.bj), { kind: "wheel", ...wh });
    if (st && !special.has(bk(st.bi, st.bj))) special.set(bk(st.bi, st.bj), { kind: "stadium", ...st });
  }
  // Alto permitido a r m de la torre: bajo a su alrededor (que se vea y se pueda atacar) y libre desde 1,7 km
  const capAt = r => 60 + (maxH - 60) * smooth(600, 1700, r);
  // Un edificio de planta w × d y alto h: con sus pisos de arriba, aguja o antena
  function putBuilding(x, z, w, d, h, allowOct = true) {
    const y0 = heightFn(x, z) - 2;
    const neon = R() < 0.6 || h > 110 ? (R() < 0.72 ? 1 : 2) : 0, sty = R();   // 1: el color del barrio · 2: su segundo tono
    const oct = allowOct && h > 60 && R() < 0.24;           // torres de ocho lados
    if (oct) w = d = Math.min(w, d);
    parts.push({ x, z, y: y0, w, d, h: h + 2, top: y0 + h + 2, neon, sty, oct });
    const b = { x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, top: y0 + h + 2 };
    if (oct) { b.cx = x; b.cz = z; b.rr = (w * 0.541) ** 2; }
    boxes.push(b); addToGrid(b);
    let topY = y0 + h + 2, tw = w, td = d;
    // escalonados: los altos, con uno o dos pisos más estrechos encima
    for (let tier = 0; tier < 2 && h > 80 && R() < (tier ? 0.35 : 0.65); tier++) {
      const room = y0 + maxH - topY - 8; if (room < 14) break;   // sin pasarse del tope
      tw *= 0.55 + 0.2 * R(); td = oct ? tw : td * (0.55 + 0.2 * R());
      const th = Math.min(room, 14 + (h * 0.3) * R());
      parts.push({ x, z, y: topY, w: tw, d: td, h: th, top: topY + th, neon: neon || (R() < 0.5 ? 2 : 0), sty, oct });
      const bt = { x0: x - tw / 2, z0: z - td / 2, x1: x + tw / 2, z1: z + td / 2, top: topY + th };
      if (oct) { bt.cx = x; bt.cz = z; bt.rr = (tw * 0.541) ** 2; }
      boxes.push(bt); addToGrid(bt);
      topY += th;
    }
    const ah = 18 + 22 * R(), sp = Math.min(34, y0 + maxH - topY);
    if (!oct && h > 70 && sp > 16 && R() < 0.22) {                     // aguja: tejado en pirámide
      parts.push({ x, z, y: topY, w: tw, d: td, h: sp, top: topY + sp, neon: neon || 1, sty, spire: true });
      const bs = { x0: x - tw * 0.3, z0: z - td * 0.3, x1: x + tw * 0.3, z1: z + td * 0.3, top: topY + sp * 0.7 };
      boxes.push(bs); addToGrid(bs);
      if (h > 95) tall.push({ x, z, w, d, base: y0, topY: y0 + h });
    } else if (topY - y0 > 200 && topY - y0 + ah <= maxH) {           // antena con luz roja
      parts.push({ x, z, y: topY, w: 1.6, d: 1.6, h: ah, top: topY + ah, neon: 0, mast: true });
      tall.push({ x, z, y: topY + ah, w, d, base: y0, topY: y0 + h });
    } else if (h > 95) tall.push({ x, z, w, d, base: y0, topY: y0 + h });
  }
  // Cañones: los tramos de avenida (de cruce a cruce) que llevan una pared de rascacielos a cada lado
  const canyons = new Map();   // "eje,avenida,tramo" → { ax, k, sg, r, on }
  const segOf = (ax, k, sg) => {
    const key = ax + "," + k + "," + sg; let q = canyons.get(key);
    if (!q) {
      const mid = (sg + 0.5) * AVENUE, r = Math.hypot(k * AVENUE, mid), h = rng(seed * 101 + ax * 7919 + (k + 40) * 613 + (sg + 40) * 31)();
      canyons.set(key, q = { ax, k, sg, r, on: h < (r > 900 && r < 4300 ? 0.66 : 0.12) });
    }
    return q;
  };
  const mod4 = v => ((v % 4) + 4) % 4, AVE_W = AVE_HALF + 2;
  for (let bj = -nb; bj < nb; bj++) for (let bi = -nb; bi < nb; bi++) {
    const cx = (bi + 0.5) * BLOCK, cz = (bj + 0.5) * BLOCK, r = Math.hypot(cx, cz);
    if (r > CITY_R || r < PLAZA_R + BLOCK * 0.45) continue;
    if (special.has(bk(bi, bj))) continue;
    const cc = core(cx, cz), cap = capAt(r);
    const nx = mod4(bi) === 0 || mod4(bi) === 3, nz = mod4(bj) === 0 || mod4(bj) === 3;
    if (nx || nz) {
      // Manzana pegada a una avenida: la pared del cañón (o edificios medianos, si ese tramo no lo es)
      const kx = Math.round(cx / AVENUE), kz = Math.round(cz / AVENUE), sx = Math.sign(cx - kx * AVENUE), sz = Math.sign(cz - kz * AVENUE);
      const canyon = (nx && segOf(0, kx, Math.floor(cz / AVENUE)).on) || (nz && segOf(1, kz, Math.floor(cx / AVENUE)).on);
      const x0 = nx ? kx * AVENUE + sx * AVE_W : cx - 80, x1 = nx ? kx * AVENUE + sx * 180 : cx + 80;
      const z0 = nz ? kz * AVENUE + sz * AVE_W : cz - 80, z1 = nz ? kz * AVENUE + sz * 180 : cz + 80;
      const bx = (x0 + x1) / 2, bz = (z0 + z1) / 2, W = Math.abs(x1 - x0), D = Math.abs(z1 - z0);
      const H1 = () => (canyon ? cap * (0.45 + 0.55 * Math.min(1, cc * 1.4)) * (0.72 + 0.28 * R()) : Math.min(cap, 24 + 90 * R() * (0.4 + cc)));
      // a lo largo de la avenida, un bloque entero o dos con una rendija; en las esquinas, uno
      const alongX = nz && !nx, alongZ = nx && !nz, split = (alongX || alongZ) && R() < (canyon ? 0.5 : 0.8), hl = (160 - 14) / 2, off = (hl + 14) / 2;
      for (const o of split ? [-off, off] : [0]) {
        if (!canyon && R() > 0.86) continue;
        const x = bx + (alongX ? o : 0), z = bz + (alongZ ? o : 0), w = split && alongX ? hl : W, d = split && alongZ ? hl : D;
        if (blocked(x, z, w / 2, d / 2)) continue;
        const h1 = H1(); putBuilding(x, z, w, d, h1, false);
        // rótulos verticales en la fachada que da a la avenida
        if (h1 > 70 && R() < 0.62) {
          const onX = nx && (!nz || R() < 0.5), hs = Math.min(h1 * 0.62, 40 + 70 * R()), ws = hs / 4, y = 26 + (h1 - hs - 34) * R();
          const along = (R() - 0.5) * ((onX ? d : w) - ws - 8);
          signs.push(onX ? { x: x - sx * (w / 2 + 0.7), z: z + along, y: y + hs / 2, rot: sx > 0 ? -Math.PI / 2 : Math.PI / 2, w: ws, h: hs } : { x: x + along, z: z - sz * (d / 2 + 0.7), y: y + hs / 2, rot: sz > 0 ? Math.PI : 0, w: ws, h: hs });
        }
      }
      continue;
    }
    const k = r / CITY_R, dens = Math.min(0.94, 0.88 - 0.42 * k + 0.4 * cc), lot = (BLOCK - STREET) / 2;
    if (R() < 0.2 && r > 700 && !blocked(cx, cz, 60, 60)) { parks.push({ x: cx, z: cz }); continue; }
    for (let q = 0; q < 4; q++) {
      if (R() > dens) continue;
      const lx = cx + (q & 1 ? lot / 2 : -lot / 2), lz = cz + (q & 2 ? lot / 2 : -lot / 2);
      const w = lot * (0.62 + 0.3 * R()), d = lot * (0.62 + 0.3 * R());
      let h = 14 + 80 * Math.pow(cc, 1.5) * R() + 26 * R();     // dentro de las manzanas, barrio bajo
      if (R() < 0.12 * cc) h = maxH * (0.35 + 0.35 * R());       // … con algún rascacielos suelto
      const x = lx + (lot - w) * (R() - 0.5) * 0.8, z = lz + (lot - d) * (R() - 0.5) * 0.8;
      if (blocked(x, z, w / 2, d / 2)) continue;
      putBuilding(x, z, w, d, Math.min(h, cap));
    }
  }
  // Lo que cruza los cañones por arriba: pasarelas, rascacielos con un hueco para atravesarlos y galerías cubiertas
  const crossings = [];   // { kind, x, z, y, ax }
  {
    const topOf = (x, z) => { let m = 0; const L = grid.get(cellKey(Math.floor(x / BLOCK), Math.floor(z / BLOCK))); if (L) for (const b of L) if (b.bot === undefined && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) m = Math.max(m, b.top); return m; };
    const O = rng(seed * 53 + 11), list = [...canyons.values()].filter(q => q.on && q.r > 900 && q.r < 4600).sort((a, b) => a.r - b.r || a.ax - b.ax || a.k - b.k || a.sg - b.sg);
    const over = (kind, q, off, len, y, h, sty) => {   // una pieza de lado a lado de la avenida, a off m del cruce
      const v = q.sg * AVENUE + off, u = q.k * AVENUE, W = AVE_W * 2 + 3, x = q.ax ? v : u, z = q.ax ? u : v, w = q.ax ? len : W, d = q.ax ? W : len;
      parts.push({ x, z, y, w, d, h, top: y + h, neon: O() < 0.5 ? 1 : 2, sty, cross: kind });
      const b = { x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, bot: y, top: y + h }; boxes.push(b); addToGrid(b);
      crossings.push({ kind, x, z, y, ax: q.ax });
    };
    const walls = (q, off) => { const v = q.sg * AVENUE + off, u = q.k * AVENUE, e = AVE_HALF + 12; return Math.min(q.ax ? topOf(v, u - e) : topOf(u - e, v), q.ax ? topOf(v, u + e) : topOf(u + e, v)); };
    list.forEach((q, i) => {
      const kind = i % 5;
      if (kind === 1) { const m = Math.min(walls(q, 440), walls(q, 470)); if (m > 190) { over("arch", q, 456, 62, 112, m - 118, O()); return; } }
      if (kind === 3) { const m = Math.min(walls(q, 256), walls(q, 543)); if (m > 125) { over("tunnel", q, 400, 356, 100, 16, 0.99); return; } }
      for (const off of [256, 543]) { const m = walls(q, off); if (m > 130 && O() < 0.55) over("bridge", q, off, 13, 105 + O() * Math.min(190, m - 125), 9, 0.99); }
    });
  }
  const onAvenue = (x, z, m) => [x, z].some(c => Math.abs(c - Math.round(c / AVENUE) * AVENUE) < AVE_HALF + m);
  // Pilares de la vía del tren, y las pilonas de los puentes (cuatro por puente, a los lados de la avenida)
  const RAIL_N = 156;
  for (let i = 0; i < RAIL_N; i++) {
    const a = i / RAIL_N * Math.PI * 2, x = Math.cos(a) * RAIL_R, z = Math.sin(a) * RAIL_R;
    if (!onAvenue(x, z, 3)) parts.push({ x, z, y: -1, w: 4, d: 4, h: RAIL_Y + 1, top: RAIL_Y, neon: 0, mast: true });
  }
  for (let k = -6; k <= 6; k++) for (const ax of [0, 1]) {
    const lim = Math.sqrt(Math.max(0, (CITY_R - 100) ** 2 - (k * AVENUE) ** 2)); let from = null;
    for (let v = -lim; v <= lim; v += 10) {
      const x = ax ? k * AVENUE : v, z = ax ? v : k * AVENUE, wet = river(x, z) < RIV_W;
      if (wet && from === null) from = v;
      if (!wet && from !== null) {
        bridges.push({ ax: 1 - ax, k: k * AVENUE, a: from - 8, b: v + 8 });
        if (v - from < 420) for (const e of [from - 6, v - 4]) for (const sd of [-1, 1]) {
          const px = ax ? k * AVENUE + sd * (AVE_HALF + 3) : e, pz = ax ? e : k * AVENUE + sd * (AVE_HALF + 3);
          parts.push({ x: px, z: pz, y: -1, w: 6, d: 6, h: 47, top: 46, pylon: true, ax: 1 - ax, end: e < (from + v) / 2 ? 1 : -1 });
          addToGrid({ x0: px - 3, z0: pz - 3, x1: px + 3, z1: pz + 3, top: 46 });
        }
        from = null;
      }
    }
  }
  // Choques del estadio (una pieza redonda) y de la noria (el disco, de canto, partido en cuadros que siguen su orientación)
  for (const o of special.values()) {
    if (o.kind === "stadium") addToGrid({ x0: o.x - 77, z0: o.z - 77, x1: o.x + 77, z1: o.z + 77, cx: o.x, cz: o.z, rr: 77 * 77, top: 31 });
    else for (let u = -48; u <= 48; u += 8) { const x = o.x + u * rivC, z = o.z + u * rivS; addToGrid({ x0: x - 5, z0: z - 5, x1: x + 5, z1: z + 5, top: 60 + Math.sqrt(Math.max(0, 52 * 52 - u * u)) }); }
  }

  // ── El aspecto: el cielo con su hora y la ciudad vestida ──
  const sky = createSky(THREE); root.add(sky.group);
  const look = dress(THREE, { root, keep, parts, parks, special, signs, tall, crossings, bridges, shadows, heightFn, river, riv: { c: rivC, s: rivS, o: rivO, p: rivP }, rivA, districtOf, seed, maxH, ground,
    K: { BLOCK, AVENUE, AVE_HALF, CITY_R, PLAZA_R, RAIL_R, RAIL_Y, RAIL_W, RIV_W, RIV_A, RIV_F } });

  // ── Puertas «Flow»: aros a franjas sobre las avenidas principales, a baja altura. Cruzarlos da turbo y sube la racha ──
  const GATE_MAX = 4200;
  const GATE_N = 11, GATE_R = 36;
  // Aros a franjas, como los arcos de los circuitos de Karts: amarillo y blanco o turquesa y blanco
  const gGeo = keep(new THREE.TorusGeometry(GATE_R, 2.4, 8, 48));
  const gMat = (a, b) => { const cv = document.createElement("canvas"); cv.width = 32; cv.height = 4; const q = cv.getContext("2d"); q.fillStyle = a; q.fillRect(0, 0, 32, 4); q.fillStyle = b; q.fillRect(0, 0, 16, 4);
    const tx = keep(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(12, 1); return keep(toon(THREE, { map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.55 })); };
  const gMatA = gMat("#ffc21a", "#fffaf0"), gMatB = gMat("#18b8c4", "#fffaf0");
  const gates = []; let gR = rng(seed * 31 + 5);
  function gateSpot(g) {
    for (let tries = 0; tries < 40; tries++) {
      const along = gR() < 0.5, k = Math.round((gR() * 2 - 1) * 5) * AVENUE, tt = (gR() * 2 - 1) * GATE_MAX;
      const x = along ? tt : k, z = along ? k : tt, r = Math.hypot(x, z);
      if (r < 700 || r > GATE_MAX || Math.abs(tt) < 300 || Math.abs(r - RAIL_R) < 130) continue;
      if (gates.some(o => o !== g && o.on && Math.hypot(o.x - x, o.z - z) < 900)) continue;
      g.x = x; g.z = z; g.y = heightFn(x, z) + 55 + gR() * 30; g.nx = along ? 1 : 0; g.nz = along ? 0 : 1;
      g.mesh.position.set(g.x, g.y, g.z); g.mesh.rotation.set(0, along ? Math.PI / 2 : 0, 0);
      return;
    }
  }
  for (let i = 0; i < GATE_N; i++) {
    const g = { mesh: new THREE.Mesh(gGeo, i % 2 ? gMatB : gMatA), on: true, cd: 0, x: 0, y: 0, z: 0, nx: 1, nz: 0, flash: 0 };
    g.mesh.name = "sg-flow-gate"; gates.push(g); gateSpot(g); root.add(g.mesh);
  }
  const lasts = [], _q = new THREE.Vector3(); let gatesOn = false;
  /** Cada fotograma con la partida en marcha: pos = la nave; onPass(gate) al cruzar una. who: qué nave es (en familia, una llamada por cada una, con dt solo en la primera) */
  function updateGates(dt, pos, onPass, who = 0) {
    const L = lasts[who] || (lasts[who] = { p: new THREE.Vector3(), on: false }), lastP = L.p, haveLast = L.on;
    for (const g of gates) {
      if (!g.on) { if ((g.cd -= dt) <= 0) { g.on = true; gateSpot(g); g.mesh.visible = gatesOn; } continue; }
      const s = 1 + 0.06 * Math.sin(t * 3 + g.x * 0.01) + g.flash * 0.6; g.mesh.scale.setScalar(s);
      if (g.flash > 0) { g.flash -= dt * 2.5; if (g.flash <= 0) { g.on = false; g.cd = 16; g.mesh.visible = false; } continue; }
      if (!haveLast || !pos) continue;
      const a = (lastP.x - g.x) * g.nx + (lastP.z - g.z) * g.nz, b2 = (pos.x - g.x) * g.nx + (pos.z - g.z) * g.nz;
      if ((a < 0) === (b2 < 0)) continue;
      const k = a / (a - b2); _q.copy(lastP).lerp(pos, k);
      const lat = Math.hypot((_q.x - g.x) * g.nz, (_q.z - g.z) * g.nx, _q.y - g.y);
      if (lat < GATE_R) { g.flash = 1; onPass && onPass(g); }
    }
    if (pos) { lastP.copy(pos); L.on = true; }
  }
  // Al empezar, las puertas donde siempre: la partida es la misma para todos
  function resetGates() { gR = rng(seed * 31 + 5); for (const g of gates) g.on = false; for (const g of gates) { gateSpot(g); g.on = true; g.cd = g.flash = 0; g.mesh.scale.setScalar(1); } }
  function showGates(on) { gatesOn = !!on; lasts.length = 0; for (const g of gates) g.mesh.visible = gatesOn && g.on; }
  showGates(false);

  // ── Si la torre sufre, los barrios se quedan sin luz ──
  const OFF_AT = [0, 80, 60, 40, 20];   // vida de la torre por debajo de la que se va la luz de cada barrio (el centro, nunca)
  const life = { on: [1, 1, 1, 1, 1], want: [1, 1, 1, 1, 1], flick: [0, 0, 0, 0, 0] };
  /** min: minutos de partida, con decimales (mueve la hora) · hp: vida de la torre (0–100) */
  function cityLife(dt, min, hp) {
    sky.set(min);
    for (let i = 0; i < 5; i++) {
      const w = i && hp < OFF_AT[i] ? 0.05 : 1;
      if (w !== life.want[i]) { life.want[i] = w; life.flick[i] = 1.6; }
      if (life.flick[i] > 0) { life.flick[i] -= dt; life.on[i] = life.flick[i] <= 0 ? w : Math.sin(t * 47 + i) + Math.sin(t * 31) > 0.2 ? 1 : 0.05; }   // parpadea antes de irse o de volver
    }
    look.power(life.on);
  }
  function resetLife() { life.on.fill(1); life.want.fill(1); life.flick.fill(0); sky.set(0); look.power(life.on); resetGates(); }

  // ── Lo que pregunta el motor ──
  function groundAt(X, Z) {
    const fx = (X + half) / step, fz = (Z + half) / step;
    if (fx < 0 || fz < 0 || fx >= CELLS || fz >= CELLS) return heightFn(X, Z);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    // los mismos dos triángulos que PlaneGeometry
    const a = H[j * N + i], b = H[j * N + i + 1], cc = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return u + v < 1 ? a + (b - a) * u + (cc - a) * v : d + (cc - d) * (1 - u) + (b - d) * (1 - v);
  }
  function buildingAt(X, Y, Z) {
    const dr = Math.abs(Math.hypot(X, Z) - RAIL_R);
    if (dr < RAIL_W + 1 && Y < RAIL_Y + 4 && (Y > RAIL_Y - 3 || Y < -1e8)) return RAIL_Y + 4;      // la vía: se puede pasar por debajo
    const L = grid.get(cellKey(Math.floor(X / BLOCK), Math.floor(Z / BLOCK))); if (!L) return null;
    let top = null;
    for (const b of L) if (inBox(b, X, Y, Z)) top = Math.max(top ?? -Infinity, b.top);
    return top;
  }
  // ¿Dentro de esta caja? bot: las que están en el aire (pasarelas): se pasa por debajo. Y < −1e8: solo se pregunta por el tejado
  function inBox(b, X, Y, Z) {
    return X >= b.x0 && X <= b.x1 && Z >= b.z0 && Z <= b.z1 && Y <= b.top && (b.bot === undefined || Y >= b.bot || Y < -1e8)
      && (!b.rr || (X - b.cx) ** 2 + (Z - b.cz) ** 2 <= b.rr);
  }
  /** Por qué cara se ha entrado en el edificio de este punto: { x, y, z (normal hacia fuera), pen (metros hasta salir), all (todas las caras, de la más cercana a la más lejana) } o null */
  function wallAt(X, Y, Z) {
    const face = c => ({ x: c[0][0], y: c[0][1], z: c[0][2], pen: c[0][3], all: c });
    if (Math.abs(Math.hypot(X, Z) - RAIL_R) < RAIL_W + 1 && Y < RAIL_Y + 4 && Y > RAIL_Y - 3) return face([Y > RAIL_Y + 0.5 ? [0, 1, 0, RAIL_Y + 4 - Y] : [0, -1, 0, Y - RAIL_Y + 3]]);
    const L = grid.get(cellKey(Math.floor(X / BLOCK), Math.floor(Z / BLOCK))); if (!L) return null;
    let out = null;
    for (const b of L) if (inBox(b, X, Y, Z)) {
      const c = [];
      if (b.rr) { const r = Math.hypot(X - b.cx, Z - b.cz) || 1; c.push([(X - b.cx) / r, 0, (Z - b.cz) / r, Math.sqrt(b.rr) - r]); }
      else c.push([-1, 0, 0, X - b.x0], [1, 0, 0, b.x1 - X], [0, 0, -1, Z - b.z0], [0, 0, 1, b.z1 - Z]);
      c.push([0, 1, 0, b.top - Y]); if (b.bot !== undefined) c.push([0, -1, 0, Y - b.bot]);
      c.sort((p, q) => p[3] - q[3]);
      if (!out || c[0][3] > out.pen) out = face(c);
    }
    return out;
  }
  const one = [null];
  return {
    root, groundAt, buildingAt, wallAt, crossings, AVENUE, AVE_HALF, count: parts.length, look: look.count, cityLife, resetLife, updateGates, showGates, sky,
    /** Los colores y la luz de la hora, en el cielo del motor (HOOK.sky) */
    skyTint: (SKY, atm) => sky.tint(SKY, atm),
    /** cams: la cámara, o la lista de las de la pantalla partida (el detalle de cerca se pone alrededor de cada una) */
    update(dt = 0, cams = null) { t += dt; if (!cams) return; if (!Array.isArray(cams)) { one[0] = cams; cams = one; } look.update(dt, sky.D, cams); },
    dispose() { root.removeFromParent(); for (const x of disposables) x.dispose(); look.dispose(); sky.dispose(); },
  };
}
