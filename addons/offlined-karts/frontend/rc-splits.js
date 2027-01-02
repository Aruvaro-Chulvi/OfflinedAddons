/* ═══════════════════════════════════════════════════════════════════════════
   ⏱ Offlined Karts — los tiempos parciales
   · Cada vuelta tiene 5 puntos de tiempo: 6 tramos de duración parecida. Van
     en mitad de una recta: lo que se pierde al salir mal de una curva se paga
     en la recta siguiente, y así cuenta en el tramo de esa curva.
   · Solo miden: no obligan a pasar por ningún sitio ni hacen reaparecer.
   · De cada persona y circuito se guardan los tramos de su mejor vuelta y su
     mejor tiempo en cada tramo. La suma de estos es su «vuelta ideal».
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { T as tx, LANG, RTL, fmtTime } from "./rc-i18n.js";

export const NSEC = 6;
const ms = t => Math.round(t * 1000) / 1000, DEC = LANG === "en" || LANG === "zh" || LANG === "hi" ? "." : ",";
export const fmtDif = d => (RTL ? "\u2066" : "") + (d > 0 ? "+" : d < 0 ? "−" : "±") + Math.abs(d).toFixed(3).replace(".", DEC) + (RTL ? "\u2069" : "");   // en árabe, aislado: el signo va delante del número
const fmtSec = t => t >= 60 ? fmtTime(t, true) : t.toFixed(3).replace(".", DEC);

// ── dónde van ──
/** Lo que se tarda más o menos hasta cada punto (sin mirar la física del kart: si se retoca, los puntos no se mueven) */
function pace(T, a, z) {
  const m = z - a, v = new Float64Array(m + 1), W = i => ((i % T.n) + T.n) % T.n, L = k => T.s[W(a + k)], t = new Float64Array(m + 1);
  const ds = k => { const d = L(k + 1) - L(k); return d > 0 ? d : T.len / T.n; };
  for (let k = 0; k <= m; k++) { let c = 0; for (let j = -3; j <= 3; j++) c = Math.max(c, T.curv[W(a + k + j)]); v[k] = Math.min(56, Math.sqrt(36 / Math.max(c, 1e-4))); }
  v[0] = 2; for (let k = 0; k < m; k++) v[k + 1] = Math.min(v[k + 1], Math.sqrt(v[k] * v[k] + 2 * Math.max(1.5, 18 - v[k] * 0.27) * ds(k)));
  for (let k = m - 1; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] * v[k + 1] + 2 * 28 * ds(k)));
  for (let k = 0; k < m; k++) t[k + 1] = t[k] + ds(k) / Math.max(1, (v[k] + v[k + 1]) / 2);
  return t;
}
/** Los 5 puntos: [{ i: muestra de la pista, d: metros desde la salida }] */
export function splitPoints(T) {
  if (T.splits) return T.splits;
  const a = T.startIdx || 0, z = T.loop ? a + T.n : T.finishIdx, m = z - a, W = i => ((i % T.n) + T.n) % T.n, t = pace(T, a, z), avg = t[m] / NSEC, even = x => 2 * (x - avg) ** 2;
  // lo malo que es cada sitio (en s²): en curva o en un salto, mucho; en una recta, menos cuanto más hacia la mitad
  const bend = new Uint8Array(m + 1), bad = new Float64Array(m + 1);
  for (let k = 0; k <= m; k++) bend[k] = T.curv[W(a + k)] > 0.0055 ? 1 : 0;
  for (let k = 0; k <= m;) {
    if (bend[k]) { bad[k] = 40 + 2000 * T.curv[W(a + k)]; k++; continue; }
    let e = k; while (e < m && !bend[e + 1]) e++;
    for (let q = k; q <= e; q++) { const near = Math.min(q - k, e - q); bad[q] = near < 6 ? 20 - near * 2 : 5 * (1 - near / ((e - k) / 2 || 1)); }
    k = e + 1;
  }
  for (let k = 0; k <= m; k++) for (let j = -5; j <= 3; j++) if (T.ramp[W(a + k + j)]) { bad[k] += 30; break; }
  // la mejor combinación de cinco: tramos parecidos y buenos sitios
  let cost = null; const from = [];
  for (let s = 1; s < NSEC; s++) {
    const c = new Float64Array(m + 1).fill(Infinity), f = new Int32Array(m + 1);
    for (let k = 8; k < m - 8; k++) {
      if (s === 1) { c[k] = even(t[k]) + bad[k]; continue; }
      for (let q = k - 1; q > 8 && t[k] - t[q] < avg * 2; q--) { const x = cost[q] + even(t[k] - t[q]) + bad[k]; if (x < c[k]) { c[k] = x; f[k] = q; } }
    }
    cost = c; from.push(f);
  }
  let b = 0, bc = Infinity; for (let k = 8; k < m - 8; k++) { const x = cost[k] + even(t[m] - t[k]); if (x < bc) { bc = x; b = k; } }
  const ks = [b]; for (let s = NSEC - 2; s > 0; s--) ks.unshift(from[s][ks[0]]);
  return (T.splits = ks.map(k => ({ i: W(a + k), d: +(T.s[W(a + k)] - T.s[a]).toFixed(2) })));
}

// ── los datos: DB.sec[circuito] = { p: dónde estaban los puntos, r: { persona: { lap: tramos de su mejor vuelta, best: su mejor tiempo en cada uno } } } ──
function store(DB, cid, T) {
  DB.sec = DB.sec || {}; const p = splitPoints(T).map(q => Math.round(q.d)).join();
  if (!DB.sec[cid] || DB.sec[cid].p !== p) DB.sec[cid] = { p, r: {} };   // si los puntos cambian de sitio, los tiempos ya no valen
  return DB.sec[cid].r;
}
/** Los tramos de una vuelta grabada (el fantasma): dónde estaba cada décima, y el instante de cada punto entre dos */
export function fromGhost(T, g) {
  const P = splitPoints(T), d = g.d, cum = []; let j = T.startIdx || 0, prev = null, q = 0;
  for (let a = 0; a + 4 < d.length && q < P.length; a += 5) {
    const x = d[a + 1], z = d[a + 3]; let bd = Infinity, bi = j;
    for (let k = -6; k <= 14; k++) { const i = T.loop ? ((j + k) % T.n + T.n) % T.n : Math.max(0, Math.min(T.n - 1, j + k)), e = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (e < bd) { bd = e; bi = i; } }
    if (bd > 40 * 40) return null;
    j = bi; let s = T.s[j] - T.s[T.startIdx || 0] + (x - T.x[j]) * T.tx[j] + (z - T.z[j]) * T.tz[j];
    if (T.loop && d[a] < 5 && s > T.len / 2) s -= T.len;   // en la parrilla, detrás de la línea
    while (q < P.length && prev && s >= P[q].d && prev[1] < P[q].d) { cum.push(prev[0] + (d[a] - prev[0]) * (P[q].d - prev[1]) / (s - prev[1])); q++; }
    prev = [d[a], s];
  }
  return cum.length === P.length ? secs([...cum, g.t]) : null;
}
/** De tiempos acumulados a tramos, redondeando antes: así suman exactamente el tiempo de la vuelta */
const secs = cum => cum.map((c, i) => ms(ms(c) - (i ? ms(cum[i - 1]) : 0)));
/** Lo que tiene una persona en un circuito; si su mejor vuelta es de antes de los parciales, se saca de su fantasma */
export function secOf(DB, cid, who, T) {
  const S = store(DB, cid, T), g = ((DB.lapGhost || {})[cid] || {})[who], r = ((DB.lapRec || {})[cid] || {})[who];
  if (!(S[who] && S[who].lap) && g && r && Math.abs(g.t - r.t) < 0.002) { const l = fromGhost(T, g); if (l && l.every(x => x > 0)) { const o = S[who] || { best: [] }; S[who] = { lap: l, best: l.map((x, i) => Math.min(x, o.best[i] || Infinity)) }; } }
  return S[who] || null;
}

/** El cronómetro de tramos de un corredor en una carrera */
export class Splits {
  constructor(DB, cid, who, T) {
    Object.assign(this, { DB, cid, who, T, pts: splitPoints(T), cum: [] });
    const o = secOf(DB, cid, who, T); this.ref = { lap: o && o.lap ? [...o.lap] : null, best: o ? [...o.best] : [] };   // con lo que se compara: lo de antes de esta vuelta
  }
  /** Lo siguiente que hay que cruzar (m), o Infinity */
  get next() { return this.cum.length < this.pts.length ? this.pts[this.cum.length].d : Infinity; }
  /** Cruza un punto (o la meta) en el instante t de la vuelta. Devuelve { n, t, dif, tot, gold } */
  hit(t) {
    this.cum.push(t); const s = this.secs = secs(this.cum), i = s.length - 1, R = this.ref, S = store(this.DB, this.cid, this.T), me = S[this.who] = S[this.who] || { lap: null, best: [] };
    const gold = R.best[i] > 0 && s[i] < R.best[i];
    if (!(me.best[i] <= s[i])) { me.best[i] = s[i]; this.dirty = true; }
    return { n: i + 1, t: s[i], dif: R.lap ? ms(s[i] - R.lap[i]) : null, tot: R.lap ? ms(ms(t) - R.lap.slice(0, i + 1).reduce((a, b) => a + b, 0)) : null, gold };
  }
  /** La vuelta entera: si es la mejor, sus tramos son los de referencia para la próxima */
  end(record) { if (this.cum.length !== NSEC) return; const me = store(this.DB, this.cid, this.T)[this.who]; if (record || !me.lap) me.lap = [...this.secs]; this.dirty = true; }
  get ideal() { const me = store(this.DB, this.cid, this.T)[this.who], b = me ? me.best : []; return b.length === NSEC && b.every(x => x > 0) ? ms(b.reduce((a, x) => a + x, 0)) : null; }
}

// ── lo que se ve ──
const cls = r => r.gold ? "gd" : !r.dif ? "" : r.dif > 0 ? "up" : "dn";
/** El aviso al pasar por un punto */
export const hitHTML = r => `<b>${r.n}</b>${r.dif == null ? `<i class="${cls(r)}">${fmtSec(r.t)}</i>` : `<i class="${cls(r)}">${r.gold ? "★ " : ""}${fmtDif(r.dif)}</i><small>${tx("secTot")} <em class="${r.tot > 0 ? "up" : r.tot < 0 ? "dn" : ""}">${fmtDif(r.tot)}</em></small>`}`;
/** Los tramos de la vuelta frente a lo de antes, y cuál es el que más tiempo cuesta */
function rows(sp) {
  const R = sp.ref, L = sp.secs.map((t, i) => ({ n: i + 1, t, dif: R.lap ? ms(t - R.lap[i]) : null, mark: R.best[i] || null, lose: R.best[i] ? ms(t - R.best[i]) : 0, gold: R.best[i] > 0 && t < R.best[i] }));
  const w = L.reduce((a, b) => (b.lose > a.lose ? b : a)); if (w.lose >= 0.02) w.worst = true;
  return L;
}
export function tableHTML(sp) {
  if (!sp || !sp.secs || sp.secs.length !== NSEC) return "";
  const L = rows(sp), ref = !!sp.ref.lap, id = sp.ideal, tot = L.reduce((a, r) => a + r.t, 0);
  return `<table><tr><th>${tx("secN")}</th><th>${tx("secT")}</th>${ref ? `<th>${tx("secVs")}</th><th>${tx("secBest")}</th>` : ""}</tr>${L.map(r => `<tr class="${r.worst ? "worst" : ""}"><td><b class="${cls(r)}">${r.n}</b></td><td>${fmtSec(r.t)}</td>${ref ? `<td class="${cls(r)}">${r.gold ? "★ " : ""}${fmtDif(r.dif)}</td><td>${r.mark ? fmtSec(Math.min(r.mark, r.t)) : ""}</td>` : ""}</tr>`).join("")}</table>`
    + (L.some(r => r.worst) ? `<p class="w">${tx("secLose", { a: L.find(r => r.worst).n, t: L.find(r => r.worst).lose.toFixed(3).replace(".", DEC) })}</p>` : "")
    + (id && tot - id > 0.0005 ? `<p>${tx("secIdeal")} <b>${fmtTime(id, true)}</b></p>` : "");
}
/** Varios jugadores: los tramos de todos, con el más rápido de cada uno marcado */
export function raceTable(ps, esc) {
  const L = ps.filter(p => p.sp && p.sp.secs && p.sp.secs.length === NSEC); if (L.length < 2) return "";
  const min = Array.from({ length: NSEC }, (_, i) => Math.min(...L.map(p => p.sp.secs[i])));
  return `<table class="many"><tr><th>${tx("secN")}</th>${min.map((_, i) => `<th>${i + 1}</th>`).join("")}</tr>${L.map(p => `<tr><td><u style="background:${esc(p.color)}"></u>${esc(p.name)}</td>${p.sp.secs.map((t, i) => `<td class="${t === min[i] ? "gd" : ""}">${t.toFixed(2).replace(".", DEC)}</td>`).join("")}</tr>`).join("")}</table>`;
}
/** El plano del circuito con cada tramo del color de cómo ha ido */
export function drawPlan(cv, T, sp) {
  const L = rows(sp), P = splitPoints(T), a = T.startIdx || 0, z = T.loop ? a + T.n : T.finishIdx, w = cv.width, g = cv.getContext("2d"), W = i => ((i % T.n) + T.n) % T.n;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = a; i <= z; i++) { const j = W(i); x0 = Math.min(x0, T.x[j]); x1 = Math.max(x1, T.x[j]); z0 = Math.min(z0, T.z[j]); z1 = Math.max(z1, T.z[j]); }
  const h = cv.height = Math.round(Math.max(130, Math.min(360, (z1 - z0) / (x1 - x0 || 1) * (w - 52) + 52)));   // tan alto como pida el trazado
  const k = Math.min((w - 52) / (x1 - x0 || 1), (h - 52) / (z1 - z0 || 1)), at = i => [w / 2 + (T.x[W(i)] - (x0 + x1) / 2) * k, h / 2 + (T.z[W(i)] - (z0 + z1) / 2) * k];
  const line = (p, q, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let i = p; i <= q; i++) g[i === p ? "moveTo" : "lineTo"](...at(i)); g.stroke(); };
  const col = { gd: "#ffd23a", up: "#ff6a5a", dn: "#4fe36a", "": "#f4efe4" }, cut = [a, ...P.map(p => (p.i < a ? p.i + T.n : p.i)), z];
  g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = "round"; line(a, z, 16, "#231d2b"); g.lineCap = "butt";
  L.forEach((r, i) => line(cut[i], cut[i + 1], 9, col[cls(r)]));
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 19px system-ui, sans-serif";
  for (const c of cut.slice(0, -1)) { const [x, y] = at(c); g.fillStyle = "#231d2b"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  L.forEach((r, i) => { const [x, y] = at(Math.round((cut[i] + cut[i + 1]) / 2)); g.fillStyle = "#231d2b"; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.lineWidth = r.worst ? 4 : 2; g.strokeStyle = r.worst ? "#ff6a5a" : "rgba(255,255,255,0.6)"; g.stroke(); g.fillStyle = "#fff"; g.fillText(r.n, x, y + 1); });
}

// ── en la pista ──
function cell(g, x, w, h, n) {   // la línea que se cruza y, detrás, el número
  g.fillStyle = "#231d2b"; g.fillRect(x, h - 58, w, 58); g.fillStyle = "#ffd23a"; g.fillRect(x, h - 50, w, 42);
  g.font = "900 175px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.strokeStyle = "#231d2b"; g.save(); g.translate(x + w / 2, (h - 58) / 2 + 6); g.scale(0.62, 1); g.strokeText(n, 0, 0); g.fillText(n, 0, 0); g.restore();
}
/** Las líneas amarillas pintadas en el asfalto, con su número */
export function dressSplits({ group, T }) {
  const P = splitPoints(T), N = P.length, cv = document.createElement("canvas"); cv.width = 384 * N; cv.height = 256; const g = cv.getContext("2d"); P.forEach((_, i) => cell(g, i * 384, 384, 256, i + 1));
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const pos = [], uv = [], idx = [], nor = [], M = 3;
  P.forEach((p, c) => { for (let q = 0; q <= M; q++) { const j = ((p.i + q) % T.n + T.n) % T.n; for (const sg of [-1, 1]) { const lat = sg * (T.hw[j] - 0.05); pos.push(T.x[j] - T.tz[j] * lat, T.y[j] - lat * Math.tan(T.bank[j] || 0) + 0.05, T.z[j] + T.tx[j] * lat); nor.push(0, 1, 0); uv.push((c + (sg + 1) / 2 * 0.996 + 0.002) / N, q / M); } if (q < M) { const b = c * (M + 1) * 2 + q * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.name = "splits"; m.receiveShadow = true; group.add(m);
}
