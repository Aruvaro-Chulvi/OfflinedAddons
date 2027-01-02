/* ═══════════════════════════════════════════════════════════════════════════
   🏆 Offlined Karts — récords, medallas y vitrina de la familia
   · Cada circuito tiene su PODIO: 🥇🥈🥉 para los tres mejores tiempos de la
     familia (una entrada por persona). Siempre es una vuelta con salida
     parada, así que todos los tiempos se pueden comparar. Cada medalla guarda
     su fantasma: se le puede retar y, si se le gana, la medalla es tuya.
   · Historial del récord (quién lo tuvo y cuánto le duró) y novedades
     («Pablo le quita el oro a Lucía en Costa Azul»).
   · El Salón de la fama: Récords · Vitrina · Novedades, y el póster del récord.
   ═══════════════════════════════════════════════════════════════════════════ */
import { T, fmtTime, LANG } from "./rc-i18n.js";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const MED = ["", "🥇", "🥈", "🥉"];
const MED_K = ["", "mGold", "mSilver", "mBronze"];
export const medName = m => (m ? `${MED[m]} ${T(MED_K[m])}` : "");
const KEEP_GHOSTS = 4;   // fantasmas guardados por circuito (los del podio y el siguiente)

// ── los datos ──
/** Una sola vez (22-12-2026): antes se podían dar 1, 2 o 3 vueltas y la mejor vuelta podía ser lanzada. Ahora el podio solo
 *  tiene tiempos de carreras de UNA vuelta (salida parada); los demás se guardan aparte en DB.old, sin borrar nada. */
export function migrate(DB, defs = []) {
  let ch = false;
  if (DB.recV !== 2) { oneLap(DB); ch = true; }
  // un circuito que cambia de trazado (def.rev) empieza su podio de cero: lo anterior, aparte en DB.old2
  DB.rev = DB.rev || {};
  for (const d of defs) if ((d.rev || 1) !== (DB.rev[d.id] || 1)) {
    if ((DB.lapRec || {})[d.id]) { DB.old2 = DB.old2 || {}; DB.old2[`${d.id}:${DB.rev[d.id] || 1}`] = { lapRec: DB.lapRec[d.id], hist: (DB.hist || {})[d.id] }; }
    for (const k of ["lapRec", "lapGhost", "hist", "sec"]) if (DB[k]) delete DB[k][d.id];
    DB.ev = (DB.ev || []).filter(e => e.cid !== d.id); DB.rev[d.id] = d.rev || 1; ch = true;
  }
  return ch;
}
function oneLap(DB) {
  const { lapRec = {}, lapGhost = {}, hist = {}, rank = {}, best = {}, ev = [] } = DB;
  if (Object.keys(lapRec).length || Object.keys(rank).length) DB.old = { lapRec, lapGhost, hist, rank, best, ev };
  DB.lapRec = {}; DB.lapGhost = {}; DB.hist = {}; DB.ev = ev.filter(e => e.k === "ach");
  for (const [key, R1] of Object.entries(rank)) {
    const [cid, n] = key.split(":"); if (n !== "1" || cid === "practice") continue;
    DB.lapRec[cid] = R1;
    for (const [k, r] of Object.entries(R1)) { const g = (lapGhost[cid] || {})[k]; if (g && Math.abs(g.t - r.t) < 0.006) (DB.lapGhost[cid] = DB.lapGhost[cid] || {})[k] = g; }
    const top = lapList(DB, cid)[0]; if (top) DB.hist[cid] = [{ n: top.n, c: top.c, t: top.t, d: top.d || Date.now() }];
  }
  delete DB.rank; delete DB.best; delete DB.laps; delete DB.line; DB.recV = 2;
}
const lapsOf = (DB, cid) => ((DB.lapRec = DB.lapRec || {})[cid] = DB.lapRec[cid] || {});
/** El podio y la tabla de vuelta rápida de un circuito: [{ k, n, c, t, d, look }] del más rápido al más lento */
export const lapList = (DB, cid) => Object.entries((DB.lapRec || {})[cid] || {}).map(([k, r]) => ({ k, ...r })).sort((a, b) => a.t - b.t);
/** La medalla de una persona en un circuito: 1 oro, 2 plata, 3 bronce, 0 ninguna */
export function medalOf(DB, cid, who) { const i = lapList(DB, cid).findIndex(r => r.k === who); return i >= 0 && i < 3 ? i + 1 : 0; }

function pushEvent(DB, e) { DB.ev = DB.ev || []; DB.ev.unshift({ d: Date.now(), ...e }); if (DB.ev.length > 80) DB.ev.length = 80; }

/** Una vuelta terminada. Devuelve qué ha pasado: { pos, prev, medal, prevMedal, took: [{ m, n }], record, gap } (o null si no mejora la suya) */
export function recLap(DB, cid, who, e, ghost) {
  const L0 = lapList(DB, cid), prevPos = L0.findIndex(r => r.k === who), mine = prevPos >= 0 ? L0[prevPos] : null;
  if (mine && e.t >= mine.t) return null;
  const old = L0.slice(0, 3).map(r => r.k), oldTop = L0[0] || null;
  lapsOf(DB, cid)[who] = { n: e.n, c: e.c, t: +e.t.toFixed(3), d: Date.now(), look: e.look || null };
  if (ghost && ghost.length > 50) { DB.lapGhost = DB.lapGhost || {}; const G = DB.lapGhost[cid] = DB.lapGhost[cid] || {}; G[who] = { t: +e.t.toFixed(3), d: ghost }; }
  const L = lapList(DB, cid), pos = L.findIndex(r => r.k === who), medal = pos < 3 ? pos + 1 : 0, prevMedal = prevPos >= 0 && prevPos < 3 ? prevPos + 1 : 0;
  // a quién ha bajado: los que tenían medalla y ahora tienen una peor (o ninguna)
  const took = [];
  old.forEach((k, i) => { if (k === who) return; const ni = L.findIndex(r => r.k === k); if (ni > i) took.push({ m: i + 1, n: L[ni].n }); });   // el primero es la medalla que le has quitado
  const record = pos === 0;
  const gap = record && oldTop && oldTop.k !== who ? oldTop.t - e.t : mine ? mine.t - e.t : null;
  if (record) { DB.hist = DB.hist || {}; const H = DB.hist[cid] = DB.hist[cid] || []; H.unshift({ n: e.n, c: e.c, t: +e.t.toFixed(3), d: Date.now() }); if (H.length > 25) H.length = 25; }
  if (medal && (medal !== prevMedal || record)) pushEvent(DB, { k: "lap", cid, n: e.n, c: e.c, m: medal, t: +e.t.toFixed(3), v: took.length ? took[0].n : null, vm: took.length ? took[0].m : 0, gap: gap != null ? +gap.toFixed(3) : null });
  // solo los fantasmas que se pueden retar (los del podio y el siguiente)
  if (DB.lapGhost && DB.lapGhost[cid]) { const keep = new Set(L.slice(0, KEEP_GHOSTS).map(r => r.k)); for (const k of Object.keys(DB.lapGhost[cid])) if (!keep.has(k)) delete DB.lapGhost[cid][k]; }
  return { pos: pos + 1, prev: prevPos >= 0 ? prevPos + 1 : 0, medal, prevMedal, took, record, gap };
}
/** El fantasma que se reta: sel 1–3 (medalla) o 4 (tu mejor vuelta) */
export function rivalGhost(DB, cid, sel, me) {
  const G = (DB.lapGhost || {})[cid]; if (!G || !sel) return null;
  const L = lapList(DB, cid), r = sel === 4 ? L.find(x => x.k === me) : L[sel - 1];
  if (!r || !G[r.k]) return null;
  return { ...G[r.k], n: r.n, c: r.c, look: r.look, m: sel === 4 ? 0 : sel, k: r.k };
}
/** Las novedades sin ver (desde la última vez que se abrió el juego) */
export function newsSince(DB, t0) { return (DB.ev || []).filter(e => e.d > t0); }

// ── logros: se consiguen una vez por persona y quedan en su vitrina ──
export const ACH = [
  ["clean", "🧼"], ["clean3", "✨"], ["drift10", "🌀"], ["driftLong", "♾️"], ["fly", "🛫"], ["win", "🏁"], ["comeback", "🚀"], ["gold1", "🥇"],
  ["gold5", "👑"], ["medal8", "🎖️"], ["steal", "🦊"], ["ghost", "👻"], ["cup", "🏆"], ["races50", "🎗️"], ["explorer", "🧭"],
];
/** Consigue un logro (si no lo tenía): devuelve true la primera vez */
export function unlock(DB, who, n, c, id) {
  DB.ach = DB.ach || {}; const A = DB.ach[who] = DB.ach[who] || {};
  if (A[id]) return false;
  A[id] = Date.now(); pushEvent(DB, { k: "ach", n, c, a: id }); return true;
}
/** Una novedad en una frase */
export function evText(e, cname) {
  if (e.k === "ach") return T("evAch", { a: e.n, b: T("ach_" + e.a) });
  const c = cname(e.cid);
  if (e.m === 1 && e.v) return T("evGold", { a: e.n, b: e.v, c });
  if (e.v) return T("evTook", { a: e.n, m: medName(e.vm), b: e.v, c });
  return T("evMedal", { a: e.n, m: medName(e.m), c });
}
const ago = d => { const s = (Date.now() - d) / 1000; return s < 3600 ? T("agoMin", { a: Math.max(1, Math.round(s / 60)) }) : s < 86400 ? T("agoH", { a: Math.round(s / 3600) }) : T("agoD", { a: Math.round(s / 86400) }); };
const date = d => new Date(d).toLocaleDateString(LANG, { day: "numeric", month: "short" });
const car = r => `<span class="hf-car" style="--c:${esc((r.look && r.look.c) || r.c)};--h:${esc((r.look && r.look.h) || "#f6f3ea")}"><i></i><b>${r.look && r.look.n != null ? r.look.n : ""}</b></span>`;

// ── el Salón de la fama ──
let H = null;
/** ctx: { DB, saveDB, OWN, CIRCUITS, pcURL(id), onChallenge(cid, sel), onWatch(cid, k), statsOf(k) } */
export function initHall(ctx) { H = { ...ctx, tab: "rec", cid: ctx.OWN[0].id }; }
export function openHall(tab, cid) {
  if (!H) return;
  if (tab) H.tab = tab; if (cid) H.cid = cid;
  const ov = document.getElementById("ovHall"); ov.hidden = false; renderHall();
}
const cname = id => { const c = H.OWN.find(x => x.id === id); return c ? c.name : id; };
function renderHall() {
  const ov = document.getElementById("ovHall"), DB = H.DB;
  const tabs = [["rec", "🏆 " + T("tabRec")], ["case", "🎖️ " + T("tabCase")], ["ach", "🏅 " + T("tabAch")], ["news", "📰 " + T("tabNews")]];
  let body = "";
  if (H.tab === "rec") body = recTab(DB); else if (H.tab === "case") body = caseTab(DB); else if (H.tab === "ach") body = achTab(DB); else body = newsTab(DB);
  const chips0 = ov.querySelector(".hf-chips"), cx = chips0 ? chips0.scrollLeft : null;
  ov.innerHTML = `<header class="af-head"><button class="rc-mb rc-mb--sm hf-close">${esc(T("back"))}</button><h2>${esc(T("hallT"))}</h2><nav class="af-tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="rc-mb rc-mb--sm ${H.tab === k ? "on" : ""}">${esc(l)}</button>`).join("")}</nav></header><div class="af-body" tabindex="-1"><div class="af-in">${body}</div></div>`;
  { const ch = ov.querySelector(".hf-chips"), on = ch && ch.querySelector(".on"); if (ch) ch.scrollLeft = cx != null ? cx : 0; if (on) on.scrollIntoView({ inline: "nearest", block: "nearest" }); }
  ov.querySelector(".af-body").focus({ preventScroll: true });
  ov.querySelector(".hf-close").onclick = () => (ov.hidden = true);
  ov.querySelectorAll("[data-tab]").forEach(b => (b.onclick = () => { H.tab = b.dataset.tab; renderHall(); }));
  ov.querySelectorAll("[data-cid]").forEach(b => (b.onclick = () => { H.cid = b.dataset.cid; H.tab = "rec"; renderHall(); }));
  ov.querySelectorAll("[data-ch]").forEach(b => (b.onclick = () => { ov.hidden = true; H.onChallenge(H.cid, +b.dataset.ch); }));
  ov.querySelectorAll("[data-watch]").forEach(b => (b.onclick = () => { ov.hidden = true; H.onWatch(H.cid, b.dataset.watch); }));
  ov.querySelectorAll("[data-poster]").forEach(b => (b.onclick = () => savePoster(H.cid, +b.dataset.poster)));
}
function recTab(DB) {
  const cid = H.cid, def = H.CIRCUITS.find(d => d.id === cid), L = lapList(DB, cid), G = (DB.lapGhost || {})[cid] || {};
  // primero la copa y debajo sus cuatro circuitos
  const cup = H.CUPS.find(k => k.list.includes(cid)) || H.CUPS[0];
  const cups = H.CUPS.map(k => `<button class="rc-mb rc-mb--sm ${k === cup ? "on" : ""}" data-cid="${k === cup ? cid : k.list[0]}">${k.ic} ${esc(T("cup_" + k.id))}</button>`).join("");
  const chips = H.OWN.filter(c => cup.list.includes(c.id)).map(c => { const top = lapList(DB, c.id)[0]; return `<button class="hf-chip ${c.id === cid ? "on" : ""}" data-cid="${c.id}"><img alt="" src="${H.pcURL(c.id)}"><span>${esc(c.name)}</span><small>${top ? `👑 ${esc(top.n)} · ${esc(fmtTime(top.t, true))}` : esc(T("noTimesS"))}</small></button>`; }).join("");
  const podCard = (i) => {
    const r = L[i], m = i + 1;
    if (!r) return `<div class="hf-pod hf-p${m} empty"><div class="hf-med">${MED[m]}</div><b>—</b><small>${esc(T("freeMedal"))}</small><button class="rc-btn" data-ch="0">${esc(T("raceNow"))}</button></div>`;
    return `<div class="hf-pod hf-p${m}"><div class="hf-med">${MED[m]}</div>${car(r)}<b>${esc(r.n)}</b><div class="hf-time">${esc(fmtTime(r.t, true))}</div><small>${esc(date(r.d))}${i > 0 ? ` · +${(r.t - L[0].t).toFixed(3)} s` : ""}</small>
      <div class="hf-acts">${G[r.k] ? `<button class="rc-btn rc-btn--main" data-ch="${m}">👻 ${esc(T("challenge"))}</button><button class="rc-btn" data-watch="${esc(r.k)}" title="${esc(T("watch"))}">▶</button>` : ""}<button class="rc-btn" data-poster="${i}" title="${esc(T("posterB"))}">🖼</button></div></div>`;
  };
  const row = (r, i, ref) => `<tr class="${i < 3 ? "m" + (i + 1) : ""}"><td>${i < 3 ? MED[i + 1] : i + 1 + "º"}</td><td>${car(r)}${esc(r.n)}</td><td class="rc-subtle">${esc(date(r.d))}</td><td>${esc(fmtTime(r.t, true))}${i > 0 && ref ? `<small> +${(r.t - ref).toFixed(3)}</small>` : ""}</td></tr>`;
  const hist = ((DB.hist || {})[cid] || []).map((h, i, A) => `<li><i style="background:${esc(h.c)}"></i><b>${esc(h.n)}</b> <span>${esc(fmtTime(h.t, true))}</span> <small class="rc-subtle">${esc(date(h.d))} · ${i === 0 ? esc(T("lastedNow")) : esc(T("lasted", { a: Math.max(1, Math.round((A[i - 1].d - h.d) / 86400000)) }))}</small></li>`).join("");
  return `<div class="af-tabs hf-cups">${cups}</div><div class="hf-chips">${chips}</div>
    <div class="hf-circ"><img class="hf-banner" alt="" src="${H.pcURL(cid)}"><div><h3>${esc(cname(cid))}</h3><p class="rc-subtle">${esc(T("podHelp"))}</p></div></div>
    <h4>${esc(T("podLap"))}</h4><div class="hf-podium">${podCard(1)}${podCard(0)}${podCard(2)}</div>
    <div class="hf-cols"><div><h4>⏱ ${esc(T("bestLapT"))}</h4>${L.length ? `<table class="rc-res hf-tab">${L.slice(0, 10).map((r, i) => row(r, i, L[0].t)).join("")}</table>` : `<p class="rc-subtle af-empty">${esc(T("noTimes"))}</p>`}</div>
      <div><h4>📜 ${esc(T("histT"))}</h4>${hist ? `<ul class="hf-hist">${hist}</ul>` : `<p class="rc-subtle af-empty">${esc(T("noTimes"))}</p>`}</div></div>`;
}
/** La vitrina: una tarjeta por persona con sus medallas, récords y copas, y su cuadro de medallas por circuito */
function caseTab(DB) {
  const P = {};
  const who = (k, n, c) => (P[k] = P[k] || { k, n, c, med: [0, 0, 0, 0], grid: {}, cups: 0, races: 0, wins: 0, golds: 0 });
  for (const c of H.OWN) lapList(DB, c.id).forEach((r, i) => { const p = who(r.k, r.n, r.c); if (i < 3) { p.med[i + 1]++; p.grid[c.id] = i + 1; } });
  for (const [k, s] of Object.entries(DB.stats || {})) { const p = who(k, s.n, s.c); p.cups = s.cups || 0; p.races = s.races || 0; p.wins = s.wins || 0; }
  for (const e of DB.ev || []) if (e.k === "lap" && e.m === 1) { const p = Object.values(P).find(x => x.n === e.n); if (p) p.golds++; }
  const L = Object.values(P).sort((a, b) => b.med[1] - a.med[1] || b.med[2] - a.med[2] || b.med[3] - a.med[3] || b.cups - a.cups || b.races - a.races);
  if (!L.length) return `<p class="rc-subtle af-empty">${esc(T("emptyCase"))}</p>`;
  return `<div class="hf-case">${L.map((p, i) => `<div class="hf-person">
      <div class="hf-ph"><span class="hf-av" style="background:${esc(p.c)}">${esc((p.n || "?").slice(0, 1).toUpperCase())}</span><b>${esc(p.n)}</b>${i === 0 ? `<span class="hf-crown">👑</span>` : ""}</div>
      <div class="hf-counts"><span><em>🥇</em>${p.med[1]}</span><span><em>🥈</em>${p.med[2]}</span><span><em>🥉</em>${p.med[3]}</span><span title="${esc(T("cupsL"))}"><em>🏆</em>${p.cups}</span></div>
      <div class="hf-grid">${H.OWN.map(c => `<button data-cid="${c.id}" title="${esc(c.name)}"><img alt="" src="${H.pcURL(c.id)}">${p.grid[c.id] ? `<i>${MED[p.grid[c.id]]}</i>` : ""}</button>`).join("")}</div>
      <div class="hf-pach">${ACH.map(([id, ic]) => `<i class="${((DB.ach || {})[p.k] || {})[id] ? "on" : ""}" title="${esc(T("ach_" + id))}">${ic}</i>`).join("")}</div>
      <small class="rc-subtle">${esc(T("caseLine", { a: p.races, b: p.wins, c: p.golds }))}</small></div>`).join("")}</div>`;
}
/** Los logros: cada uno con su icono, qué hay que hacer y quién lo tiene ya */
function achTab(DB) {
  const people = {}; for (const [k, s] of Object.entries(DB.stats || {})) people[k] = { n: s.n, c: s.c };
  for (const c of H.OWN) for (const r of lapList(DB, c.id)) people[r.k] = people[r.k] || { n: r.n, c: r.c };
  const A = DB.ach || {};
  return `<div class="hf-ach">${ACH.map(([id, ic]) => { const who = Object.keys(A).filter(k => A[k][id]).sort((a, b) => A[a][id] - A[b][id]);
    return `<div class="hf-a ${who.length ? "got" : ""}"><span class="hf-ai">${ic}</span><div><b>${esc(T("ach_" + id))}</b><small>${esc(T("achD_" + id))}</small>
      <div class="hf-aw">${who.length ? who.map(k => `<span style="--c:${esc((people[k] || {}).c || "#888")}">${esc((people[k] || {}).n || "?")}</span>`).join("") : `<em>${esc(T("achNobody"))}</em>`}</div></div></div>`; }).join("")}</div>`;
}
function newsTab(DB) {
  const E = DB.ev || [];
  if (!E.length) return `<p class="rc-subtle af-empty">${esc(T("newsEmpty"))}</p>`;
  return `<ul class="hf-news">${E.slice(0, 40).map(e => `<li><i style="background:${esc(e.c)}"></i><span>${esc(evText(e, cname))}</span><b>${e.t ? esc(fmtTime(e.t, true)) : ""}</b><small class="rc-subtle">${esc(ago(e.d))}</small></li>`).join("")}</ul>`;
}

// ── el póster del récord: una imagen para guardar (sin internet) ──
function drawCar(g, x, y, s, look) {
  const ink = "#231d2b", c = look.c || "#d94a3a", h = look.h || "#f6f3ea";
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = "round"; g.lineWidth = 3.5; g.strokeStyle = ink;
  const rr = (x, y, w, hh, r, f) => { g.beginPath(); g.roundRect(x, y, w, hh, r); g.fillStyle = f; g.fill(); g.stroke(); };
  rr(30, 112, 262, 6, 3, "#2c2f3a");
  g.beginPath(); g.moveTo(150, 84); g.lineTo(300, 98); g.lineTo(300, 106); g.lineTo(150, 112); g.closePath(); g.fillStyle = c; g.fill(); g.stroke();
  rr(276, 104, 30, 8, 3, "#2c2f3a"); rr(60, 80, 130, 32, 14, c); rr(96, 94, 70, 16, 8, "#f6f3ea"); rr(70, 62, 50, 20, 10, c); rr(20, 54, 14, 52, 4, "#2c2f3a"); rr(14, 50, 46, 10, 3, c);
  g.beginPath(); g.arc(150, 70, 16, 0, Math.PI * 2); g.fillStyle = h; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(160, 70, 7, 5, 0, 0, Math.PI * 2); g.fillStyle = "#2a3b55"; g.fill();
  g.lineWidth = 4; g.beginPath(); g.moveTo(130, 76); g.quadraticCurveTo(160, 48, 190, 80); g.stroke();
  for (const [px, r] of [[66, 26], [248, 23]]) { g.beginPath(); g.arc(px, 112, r, 0, Math.PI * 2); g.fillStyle = "#24252c"; g.fill(); g.lineWidth = 3.5; g.stroke(); g.beginPath(); g.arc(px, 112, r * 0.6, 0, Math.PI * 2); g.fillStyle = "#3a3d46"; g.fill(); }
  g.beginPath(); g.arc(122, 101, 11, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2.5; g.stroke();
  g.fillStyle = ink; g.font = "900 12px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(look.n ?? ""), 122, 102);
  g.restore();
}
export async function posterCanvas(cid, i) {
  const r = lapList(H.DB, cid)[i]; if (!r) return null;
  const W = 1600, Hh = 900, cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; const g = cv.getContext("2d");
  const big = H.pcBig ? H.pcBig(cid, W, Hh) : null;   // la postal dibujada a tamaño de póster (nítida)
  if (big) g.drawImage(big, 0, 0, W, Hh); else { const img = new Image(); img.src = H.pcURL(cid); await img.decode().catch(() => { }); g.drawImage(img, 0, 0, W, Hh); }
  const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, "rgba(16,14,24,0.88)"); gr.addColorStop(0.62, "rgba(16,14,24,0.55)"); gr.addColorStop(1, "rgba(16,14,24,0.1)");
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  g.font = "160px system-ui, sans-serif"; g.fillText(MED[i + 1], 90, 250);
  g.font = "900 46px system-ui, sans-serif"; g.fillText(T("posterTitle").toUpperCase(), 90, 330);
  g.font = "800 40px system-ui, sans-serif"; g.fillStyle = "#ffd27a"; g.fillText(cname(cid), 90, 390);
  g.fillStyle = "#fff"; g.font = "900 150px system-ui, sans-serif"; g.fillText(fmtTime(r.t, true), 84, 560);
  g.font = "800 64px system-ui, sans-serif"; g.fillStyle = r.c || "#fff"; g.fillRect(90, 610, 18, 64); g.fillStyle = "#fff"; g.fillText(r.n, 130, 668);
  g.font = "32px system-ui, sans-serif"; g.fillStyle = "rgba(255,255,255,0.75)"; g.fillText(new Date(r.d).toLocaleDateString(LANG, { day: "numeric", month: "long", year: "numeric" }) + " · Offlined Karts", 90, 730);
  drawCar(g, 900, 560, 2.1, r.look || { c: r.c });
  return cv;
}
async function savePoster(cid, i) {
  const cv = await posterCanvas(cid, i); if (!cv) return;
  const a = document.createElement("a"); a.download = `offlined-karts-${cid}-${i + 1}.png`; a.href = cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove();
}
