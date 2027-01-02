/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — el juego
   · Solo: teclado o mando de la tele.
   · Con los móviles: la tele abre una sala (código + QR), cada móvil es un
     mando (rc-net.js ↔ backend/features/race_server.py) y la pantalla se parte
     en una vista por jugador (hasta 8).
   · Sin armas. Los karts son fantasmas: se atraviesan entre sí y salen todos de
     la misma línea, así todos corren en las mismas condiciones.
   Portada → sala o elegir circuito → preparar el mundo → cuenta atrás →
   carrera → resultados. Los circuitos se guardan en el almacén del addon.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { Kart, ChaseCam, kartModel, TICK, K as KP } from "./rc-kart.js";
import { RcAudio } from "./rc-audio.js";
import { RaceNet } from "./rc-net.js";
import { CIRCUITS, CUPS, buildCircuit } from "./rc-circuits.js";
import { Splits, splitPoints, hitHTML, tableHTML, raceTable, drawPlan } from "./rc-splits.js";
import { toonify, Ink, WIND, setTone, keepMark } from "./rc-toon.js";
import { mergeScenery } from "./rc-merge.js";
import { buildFlocks } from "./rc-cull.js";
import { Grid } from "./rc-grid.js";
import { Confetti, Fireworks, Skids } from "./rc-fx.js";
import { lateral } from "./rc-track.js";
import { Podium } from "./rc-podium.js";
import { Intro, INTRO_T } from "./rc-intro.js";
import { Garage } from "./rc-garage.js";
import { postcard, facts, backdrop, plan, SHOTS, loadShots } from "./rc-cards.js";
import { loadKit, setKitOn } from "./rc-kit.js";
import { STICKERS } from "./rc-kart.js";
import { buildScenery, nightLights, ENV, TOD_IC, WX_IC } from "./rc-scenery.js";
import { T, LANG, RTL, fmtKm, fmtTime } from "./rc-i18n.js";
import { initHall, openHall, recLap, lapList, medalOf, rivalGhost, newsSince, evText, MED, medName, unlock, migrate } from "./rc-records.js";

const $ = id => document.getElementById(id);
const ADDON = "offlined-karts";
const FINISH_WAIT = 30;           // s que se espera al resto cuando llega el primero
document.documentElement.lang = LANG;
document.documentElement.dir = RTL ? "rtl" : "ltr";

// ── Textos fijos ──
const TXT = {
  txTag: "tag", btParty: "party", btSolo: "solo", selBack: "back", selHall: "hallBtn", selGo: "race", txPartyHelp: "partyHelp",
  txBuilding: "building", txPause: "pause", btResume: "resume",
  btRestart: "restart", btQuit: "quit", txKeys: "keys", kDrive: "kDrive", kSteer: "kSteer", kDrift: "kDrift", kMisc: "kMisc",
  txRes: "resTitle", txYour: "yourTime", btAgain: "again", btOther: "otherCircuit", btMenu: "menu", txReplay: "replay", btSkip: "skip",
  txJoin: "join", txCodeL: "codeL", txJoinHelp: "joinHelp", txPlayersL: "playersL", txLocal: "local", txCircuitL: "circuitL",
  txLobby: "party", lbBack: "back", lbStart: "start2", txKart: "kartL", kartOk: "gotIt", txBodyL: "bodyL", txHelmL: "helmL", txDsgL: "dsgL", txNumL: "numL", txStkL: "stkL", btTut: "tutBtn", btStats: "hallBtn", lbHall: "hallBtn", btChamp: "champBtn", btPractice: "practiceBtn", lbChamp: "champBtn", cupClose: "back", btTutSkip: "tutSkip", tutHead: "tutTitle", rkClose: "back",
};
for (const [id, k] of Object.entries(TXT)) $(id).textContent = T(k);
$("kMisc").textContent += ` · ⌫ ${T("restart")}`;
$("btSolo").textContent = "🏎️ " + T("solo");

// en la tele: el juego servido por la red (http://IP:puerto/tele); la sala la abre el ordenador y aquí se entra con su código
const TELE = new URLSearchParams(location.search).has("tele");
let teleCode = TELE ? (sessionStorage.getItem("rc:tele") || "") : "";
let grid = null;   // la parrilla de salida en 3D de la sala
let garage = null;   // «Tu kart»: el garaje en 3D (solo se crea y se dibuja con su ventana abierta)
function kartWin(on) {
  $("ovKart").hidden = !on;
  if (!on) { if (garage) garage.stop(); return; }
  try { if (!garage) garage = new Garage($("hmGarage")); garage.setTheme((CIRCUITS.find(d => d.id === DB.selC) || CIRCUITS[0]).theme); garage.setKart(myLook()); garage.start(); } catch (e) { console.warn("garaje", e); }
  $("kartOk").focus();
}
function show(id) { for (const s of document.querySelectorAll(".rc-screen")) s.hidden = s.id !== id; if (grid && id !== "scLobby") grid.stop(); if (id !== "scHome") kartWin(false); }

// ── Pantalla completa: el juego la pide al abrirse (Offlined esconde su cabecera y su pie) y «Salir» la quita ──
// El navegador solo la concede tras un clic o una tecla: vale el clic con el que se abre el juego y, si no llega a tiempo,
// el primero que se haga dentro. Esc se reserva para el juego (pausa, volver) donde el navegador deja (keyboard.lock); donde
// no, si Esc la quita en plena carrera se pone la pausa y, al continuar, vuelve. (Mismo diseño que Sky Defender)
const FS = { on: false, want: true }, IN_APP = window.parent !== window;
function fsSet(on) {
  FS.want = on;
  if (IN_APP) window.parent.postMessage({ action: on ? "requestFullscreen" : "exitFullscreen" }, location.origin);
  else if (on) { const r = document.documentElement.requestFullscreen; if (r && !document.fullscreenElement) r.call(document.documentElement).catch(() => { }); }
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
}
function fsState(on) {
  if (FS.on && !on && FS.want) {   // la ha quitado Esc, no el botón
    if (R && (R.phase === "run" || R.phase === "count")) { if (!R.paused) togglePause(); } else FS.want = false;
  }
  FS.on = on; fsUi();
  try { const kb = (IN_APP ? window.parent : window).navigator.keyboard; if (kb) on ? kb.lock(["Escape"]).catch(() => { }) : kb.unlock(); } catch { /* sin permiso: queda la pausa de respaldo */ }
}
function fsUi() { $("btFs").textContent = FS.on ? "🚪 " + T("quit") : "⛶ " + T("fsBtn"); }
$("btFs").onclick = () => fsSet(!FS.on);
addEventListener("message", e => { if (IN_APP && e.source === window.parent && e.data && e.data.type === "fullscreenState") fsState(!!e.data.value); });
document.addEventListener("fullscreenchange", () => { if (!IN_APP) fsState(!!document.fullscreenElement); });
for (const ev of ["click", "keydown"]) addEventListener(ev, e => { if (FS.want && !FS.on && e.isTrusted && e.key !== "Escape" && !(e.target && e.target.id === "btFs")) fsSet(true); }, true);
fsUi(); if (IN_APP) fsSet(true);

// ── Almacén ──
const DB = { sound: true, local: false };
async function loadDB() {
  try { const d = (await fetch(`/api/addons/${ADDON}/storage`).then(r => r.json())).data || {}; Object.assign(DB, d); }
  catch { try { Object.assign(DB, JSON.parse(localStorage.getItem("rc:db") || "{}")); } catch { } }
  if (migrate(DB, CIRCUITS)) saveDB();
}
function saveDB() {
  const body = JSON.stringify({ data: DB });
  fetch(`/api/addons/${ADDON}/storage`, { method: "POST", headers: { "Content-Type": "application/json", ...(TELE ? { "X-Room": teleCode } : {}) }, body })
    .catch(() => { try { localStorage.setItem("rc:db", JSON.stringify(DB)); } catch { } });
}

// ── Circuitos propios ──
// siempre UNA vuelta, con salida parada: las mismas condiciones para todos, y el tiempo de la carrera es el récord
const OWN = CIRCUITS.filter(d => !d.hidden).map(d => ({ id: d.id, custom: true, loop: !d.open, laps: 1, name: d.name[LANG] || d.name.en, desc: d.desc[LANG] || d.desc.en }));
// ── Medallas: el podio de cada circuito (🥇🥈🥉 para los tres mejores de la familia), en rc-records
// quién está en el ordenador (el perfil de Offlined), para el ranking familiar
let ME = null;
fetch("/api/users/session").then(r => r.json()).then(s => { const u = (s.users || []).find(x => x.id === (s.active || s.last_user)); if (u) ME = { id: u.id, name: u.name, color: u.color }; }).catch(() => { });
const whoKey = p => (p.src === "phone" ? (p.uid ? "u:" + p.uid : "n:" + p.name) : ME ? "u:" + ME.id : "n:" + p.name);
const whoName = p => (p.src === "phone" ? p.name : ME ? ME.name : p.name);
const bestOf = c => (c.custom ? (lapList(DB, c.id)[0] || {}).t : c.best);
function syncLaps() {
  document.querySelectorAll(".segRivSel button").forEach(b => b.classList.toggle("on", +b.dataset.v === (DB.rival || 0)));
}
// el rival: el fantasma contra el que se corre (🥇🥈🥉 del podio de cada circuito, o tu mejor vuelta)
document.querySelectorAll(".txRivSel").forEach(e => (e.textContent = "👻 " + T("rivalL")));
document.querySelectorAll(".segRivSel button").forEach(b => { const k = ["rivNone", "mGold", "mSilver", "mBronze", "rivMine"][+b.dataset.v]; b.title = T(k); b.setAttribute("aria-label", T(k)); b.onclick = e => { e.stopPropagation(); DB.rival = +b.dataset.v; saveDB(); syncLaps(); }; });
if ($("kCam")) $("kCam").textContent = T("camKey");
/** Cambia la cámara de un jugador (y lo dice un momento en su vista) */
function setCam(p, v) { if (!p || !p.chase) return; p.chase.mode = ((v % 3) + 3) % 3; say(p, "🎥 " + T("cam" + p.chase.mode), 0.8); }
const allCircuits = () => OWN;

// ── Portada ──
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// ── El kart del teclado (el de la portada): carrocería, casco, dorsal y pegatina ──
const BODY = ["#d94a3a", "#f08a2a", "#f2c230", "#3aa35b", "#1fa3a8", "#2f7fbf", "#8e5bc4", "#e06aa0", "#f2f2f2", "#2b2c30"];
const HELM = ["#f6f3ea", "#f2c230", "#d94a3a", "#2f7fbf", "#3aa35b", "#e06aa0", "#2b2c30", "#8e5bc4"];
const STK = ["⭐", "⚡", "❤️", "🔥", "🌸", "🐾"];
const DSG = ["◯", "┃", "┃┃", "◎"];   // el dibujo del casco: liso, una franja, dos franjas, anillo
const myLook = () => (DB.look = { c: BODY[0], h: HELM[0], n: 1, s: 0, d: 1, ...(DB.look || {}) });
function renderMyKart() {
  const L = myLook();
  const sw = (box, list, key) => { box.innerHTML = ""; list.forEach((v, i) => { const b = document.createElement("button"); const val = key === "s" || key === "d" ? i : v;
    if (key === "s" || key === "d") b.textContent = v; else b.style.background = v; b.classList.toggle("on", L[key] === val);
    b.setAttribute("aria-label", T(key === "c" ? "bodyL" : key === "h" ? "helmL" : key === "d" ? "dsgL" : "stkL") + " " + (i + 1)); b.onclick = () => { myLook()[key] = val; saveDB(); renderMyKart(); }; box.appendChild(b); }); };
  sw($("mkBody"), BODY, "c"); sw($("mkHelm"), HELM, "h"); sw($("mkDsg"), DSG, "d"); sw($("mkStk"), STK, "s"); $("mkNum").textContent = L.n;
  if (garage) garage.setKart(L);
}
$("btKart").textContent = "🎨 " + T("kartL");
$("btKart").onclick = () => kartWin(true);
$("kartOk").onclick = () => { kartWin(false); $("btKart").focus(); };
$("ovKart").onclick = e => { if (e.target === $("ovKart")) $("kartOk").click(); };
addEventListener("keydown", e => { if (e.key === "Escape" && !$("ovKart").hidden) $("kartOk").click(); });
$("mkMinus").onclick = () => { const L = myLook(); L.n = L.n <= 1 ? 99 : L.n - 1; saveDB(); renderMyKart(); };
$("mkPlus").onclick = () => { const L = myLook(); L.n = L.n >= 99 ? 1 : L.n + 1; saveDB(); renderMyKart(); };

/** La postal de un circuito: dibujo, nombre, ficha y récord */
const _pc = new Map();
/** La hora y el tiempo de cada circuito (fijos), con su icono */
const ENV_K = { morning: "todMorning", noon: "todNoon", golden: "todGolden", sunset: "todSunset", night: "todNight", clear: "wxClear", mist: "wxMist", wet: "wxWet", haze: "wxHaze", snow: "wxSnow", rain: "wxRain", fog: "wxFog", wind: "wxWind" };
const cupOf = id => CUPS.find(k => k.list.includes(id)) || CUPS[0];
const cupName = k => `${k.ic} ${T("cup_" + k.id)}`;
function envTag(def) { const e = def.env || ENV[def.theme]; if (!e) return ""; 
  return `<span class="rc-env">${TOD_IC[e.tod]} ${esc(T(ENV_K[e.tod]))} · ${WX_IC[e.wx]} ${esc(T(ENV_K[e.wx]))}</span>`; }
/** La línea del récord en la postal: 👑 quién y su tiempo, y tu medalla si tienes */
function podLine(c) {
  const L = c.custom ? lapList(DB, c.id) : [];
  if (!L.length) return `🏁 ${esc(T("noTimesS"))}`;
  return `👑 ${esc(L[0].n)} · <b>${esc(fmtTime(L[0].t, true))}</b>` + (L[1] ? ` <small>🥈 ${esc(L[1].n)}${L[2] ? ` · 🥉 ${esc(L[2].n)}` : ""}</small>` : "");
}
/** La imagen de la postal de un circuito (se dibuja una vez) */
function pcURL(id) { const c = OWN.find(x => x.id === id), def = CIRCUITS.find(d => d.id === id); if (!c || !def) return ""; if (!_pc.has(id + LANG)) _pc.set(id + LANG, postcard(def, c.name).toDataURL("image/jpeg", 0.85)); return _pc.get(id + LANG); }
function circuitCard(c, opts = {}) {
  const def = CIRCUITS.find(d => d.id === c.id), el = document.createElement("div"); el.className = "rc-pc" + (opts.sel ? " sel" : "") + (opts.on ? " on" : "");
  if (!_pc.has(c.id + LANG)) _pc.set(c.id + LANG, postcard(def, c.name).toDataURL("image/jpeg", 0.85));
  const f = facts(def), b = bestOf(c);
  const fact = (k, v) => `<span>${esc(T(k))} <b>${esc(v)}</b></span>`;
  el.innerHTML = `<img alt="" src="${_pc.get(c.id + LANG)}"><div class="rc-pc-body"><p>${esc(c.desc)}</p>
    <div class="rc-facts">${envTag(def)}${fact("lenL", fmtKm(f.len) + " km")}${fact("curvesL", f.curves)}${f.jumps ? fact("jumpsL", f.jumps) : ""}${f.tunnels ? fact("tunnelsL", f.tunnels) : ""}</div>
    <div class="rc-pc-foot"><span class="rc-best">${podLine(c)}</span><button class="rc-btn rc-rk" title="${esc(T("hallT"))}" aria-label="${esc(T("hallT"))}">🏆</button></div></div>`;
  el.querySelector(".rc-rk").onclick = e => { e.stopPropagation(); showRank(c); };
  if (opts.go) { const go = document.createElement("button"); go.className = "rc-btn rc-btn--main"; go.textContent = T("race"); go.onclick = e => { e.stopPropagation(); opts.go(); }; el.querySelector(".rc-pc-foot").appendChild(go); }
  if (opts.onclick) el.onclick = opts.onclick;
  return el;
}

function renderHome() {
  syncLaps();
  renderMyKart();
  $("btSolo").textContent = "🏎️ " + T("solo");
}
// ── Elegir circuito: primero la copa (openCups) y luego uno de sus cuatro, en grande (dibujo, ficha, podio, opciones) con la tira de los cuatro; ← → para cambiar, Intro para correr, Esc para volver ──
let SEL = 0;
const _hero = new Map(), _bd = new Map();
/** El dibujo grande: el paisaje del circuito con su plano en una esquina */
function heroURL(def) {
  const shot = SHOTS.get(def.id), hk = def.id + (shot ? "s" : "");
  if (_hero.has(hk)) return _hero.get(hk);
  const c = document.createElement("canvas"); c.width = 1024; c.height = 576; const g = c.getContext("2d");
  g.drawImage(shot || backdrop(def.theme, 1024, 576), 0, 0, 1024, 576);
  const S = 200, x = 1024 - S - 28, y = 576 - S - 28;
  g.fillStyle = "rgba(30,24,40,0.62)"; g.beginPath(); g.roundRect(x - 10, y - 10, S + 20, S + 20, 18); g.fill();
  g.drawImage(plan(def, S, "#ffffff"), x, y, S, S);
  const u = c.toDataURL("image/jpeg", 0.88); _hero.set(hk, u); return u;
}
const bdURL = th => { if (!_bd.has(th)) _bd.set(th, backdrop(th, 512, 240).toDataURL("image/jpeg", 0.7)); return _bd.get(th); };
let SELCUP = CUPS[0];
const selList = () => SELCUP.list.map(id => OWN.find(c => c.id === id));
/** Los circuitos de una copa (sin copa, la del último que se eligió) */
function openSel(cup) { SELCUP = cup || cupOf(DB.selC); SEL = Math.max(0, SELCUP.list.indexOf(DB.selC)); show("scSel"); renderSel(true); }
function selGo() { const c = selList()[SEL]; if (!c) return; DB.tutDone ? startRace(c, soloRacers()) : startTutorial(() => startRace(c, soloRacers())); }
function selMove(d) { const n = SELCUP.list.length; SEL = (SEL + d + n) % n; renderSel(false, d); }
function renderSel(full, dir = 0) {
  syncLaps();
  const L = selList(), c = L[SEL]; if (!c) return; const def = CIRCUITS.find(d => d.id === c.id);
  DB.selC = c.id; clearTimeout(renderSel._t); renderSel._t = setTimeout(saveDB, 600);
  $("selTitle").textContent = cupName(SELCUP);
  $("selNum").textContent = `${SEL + 1} / ${L.length}`;
  const card = $("selImg").parentNode; card.classList.remove("in-l", "in-r"); void card.offsetWidth; if (dir) card.classList.add(dir > 0 ? "in-r" : "in-l");
  $("selImg").src = heroURL(def);
  $("selBg").style.backgroundImage = `url(${SHOTS.has(def.id) ? "cards/" + def.id + ".jpg" : bdURL(def.theme)})`;
  $("selEnv").innerHTML = envTag(def);
  $("selName").textContent = c.name; $("selDesc").textContent = c.desc;
  const f = facts(def), F = [["lenL", fmtKm(f.len), "km"], ["curvesL", f.curves], ["jumpsL", f.jumps], ["tunnelsL", f.tunnels]];
  $("selFacts").innerHTML = F.map(([k, v, u]) => `<div><b>${esc(String(v))}${u ? `<small> ${u}</small>` : ""}</b><span>${esc(T(k))}</span></div>`).join("");
  const P = lapList(DB, c.id).slice(0, 3);
  $("selPod").innerHTML = P.length ? P.map((r, i) => `<div class="m${i + 1}"><em>${["🥇", "🥈", "🥉"][i]}</em><i style="background:${esc(r.c || "#888")}"></i><span>${esc(r.n)}</span><b>${esc(fmtTime(r.t, true))}</b></div>`).join("") : `<p>🏁 ${esc(T("noTimesS"))}</p>`;
  const st = $("selStrip");
  if (full || st.children.length !== L.length) {
    st.innerHTML = "";
    L.forEach((x, i) => { const b = document.createElement("button"); b.className = "rc-sel-th"; b.innerHTML = `<img alt="" src="${pcURL(x.id)}">`; b.title = x.name; b.onclick = () => { const d = i - SEL; SEL = i; renderSel(false, d); }; st.appendChild(b); });
  }
  [...st.children].forEach((b, i) => b.classList.toggle("on", i === SEL));
  const on = st.children[SEL]; if (on) { const a = on.getBoundingClientRect(), b = st.getBoundingClientRect(); st.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: full ? "auto" : "smooth" }); }   // solo la tira: scrollIntoView movía también la pantalla entera
}
$("btSolo").onclick = () => openCups("one");
$("selPrev").onclick = () => selMove(-1); $("selNext").onclick = () => selMove(1);
$("selGo").onclick = selGo;
$("selHall").onclick = () => { const c = selList()[SEL]; if (c) showRank(c); };
$("selBack").onclick = () => { show("scHome"); renderHome(); openCups("one"); };   // atrás: a las copas
addEventListener("keydown", e => {
  if ($("scSel").hidden || document.querySelector(".rc-over-top:not([hidden])")) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); selMove((e.key === "ArrowRight") !== RTL ? 1 : -1); }
  else if (e.key === "Enter" && !(e.target && e.target.tagName === "BUTTON")) { e.preventDefault(); selGo(); }
  else if (e.key === "Escape") { e.stopImmediatePropagation(); $("selBack").click(); }   // que el mismo Esc no cierre además las copas
});
$("btParty").onclick = () => openLobby();
$("btTut").onclick = () => startTutorial(() => { show("scHome"); renderHome(); });
// la pista de prácticas, libre (5 vueltas, con la trazada pintada): para afinar el derrape sin presión
/** «Desde la última vez»: las novedades del podio al abrir el juego */
function newsCard(N) {
  const el = $("newsCard"), cn = id => { const c = OWN.find(x => x.id === id); return c ? c.name : id; };
  el.innerHTML = `<b>📰 ${esc(T("sinceLast"))}</b><ul>${N.slice(0, 5).map(e => `<li><i style="background:${esc(e.c)}"></i>${esc(evText(e, cn))} ${e.t ? `<small>${esc(fmtTime(e.t, true))}</small>` : ""}</li>`).join("")}</ul><div><button class="rc-btn" id="nwAll">${esc(T("tabNews"))}</button><button class="rc-btn rc-btn--main" id="nwOk">${esc(T("gotIt"))}</button></div>`;
  el.hidden = false; $("nwOk").onclick = () => (el.hidden = true); $("nwAll").onclick = () => { el.hidden = true; openHall("news"); };
}
$("lbHall").onclick = () => openHall("rec", roomCircuit || undefined);
$("btPractice").onclick = () => startRace({ id: "practice", custom: true, loop: true, laps: 5, name: T("practice"), desc: "" }, soloRacers());
/** El ranking de la familia de un circuito */
function showRank(c) { openHall("rec", c.id); }
$("rkClose").onclick = () => { $("ovRank").hidden = true; $("rkTable").className = "rc-res"; };

// ── Sala (los móviles) ──
let net = null, roomCircuit = null, LBCUP = null;   // LBCUP: la copa que se está mirando en la sala
const inRoom = () => !!net;
function showRoom(info) {   // el código, la dirección y el QR de la sala (también si hay que abrirla otra vez)
  const url = (info.urls || [])[0] || "";
  $("lbCode").textContent = info.code;
  $("lbUrl").innerHTML = (info.urls || []).map(u => esc(u.replace(/\/\?c=.*$/, ""))).join("<br>");
  // en el ordenador: cómo ver la carrera en la tele sin cables
  const tv = !TELE && (info.tele || [])[0];
  $("lbTele").hidden = !tv; if (tv) $("lbTele").innerHTML = `📺 ${esc(T("teleL"))} <b>${esc(tv)}</b>`;
  try { const qr = qrcode(0, "M"); qr.addData(url); qr.make(); $("lbQr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch { $("lbQr").textContent = ""; }
}
/** Otra pantalla se ha quedado con la sala (la tele, o el ordenador al recuperarla): aquí se para y se ofrece traerla */
function onHandover() {
  if (R) stopRace();
  let ov = $("ovHand");
  if (!ov) {
    ov = document.createElement("div"); ov.id = "ovHand"; ov.className = "rc-hand";
    ov.innerHTML = `<div class="rc-hand-card"><div class="rc-hand-ic">📺</div><p id="handTx"></p><button id="handBt" class="rc-btn rc-btn--main rc-btn--big"></button></div>`;
    document.body.appendChild(ov);
  }
  $("handTx").textContent = T(TELE ? "handTV" : "handPC"); $("handBt").textContent = T("handBack");
  ov.hidden = false; show("scLobby");
  $("handBt").onclick = () => { ov.hidden = true; if (net) { net.take(); setTimeout(() => net && net.phase("lobby"), 600); } openLobby(); };
}
/** En la tele: pedir el código de la sala (el que se ve en el ordenador) */
function teleAsk(err) {
  let ov = $("ovTele");
  if (!ov) {
    ov = document.createElement("div"); ov.id = "ovTele"; ov.className = "rc-hand";
    ov.innerHTML = `<div class="rc-hand-card"><div class="rc-hand-ic">📺</div><p id="teleTx"></p><input id="teleIn" class="rc-tele-in" maxlength="4" autocomplete="off" spellcheck="false"><p id="teleErr" class="rc-err" hidden></p><button id="teleBt" class="rc-btn rc-btn--main rc-btn--big"></button></div>`;
    document.body.appendChild(ov);
  }
  $("teleTx").textContent = T("teleCode"); $("teleBt").textContent = T("teleGo");
  $("teleErr").hidden = !err; if (err) $("teleErr").textContent = T("teleBad");
  ov.hidden = false; $("teleIn").value = teleCode; $("teleIn").focus();
  const go = async () => {
    const code = $("teleIn").value.trim().toUpperCase(); if (code.length !== 4) return;
    const r = await fetch(`/api/race/screen?c=${encodeURIComponent(code)}`).catch(() => null);
    if (!r || !r.ok) return teleAsk(true);
    teleCode = code; sessionStorage.setItem("rc:tele", code); ov.hidden = true;
    await loadDB(); renderHome(); openLobby();
  };
  $("teleBt").onclick = go; $("teleIn").onkeydown = e => { if (e.key === "Enter") go(); };
}
async function openLobby() {
  show("scLobby");
  $("lbErr").hidden = true;
  if (!net) {
    net = new RaceNet({ onPlayers: renderLobby, onRoom: showRoom, onHandover, tele: TELE ? teleCode : null });
    net.onVote = onVote;
    net.onCam = (id, v) => { if (R) setCam(R.racers.find(p => p.id === id), v); };
    try {
      showRoom(await net.open(LANG));
      net.phase("lobby");   // si la tele se recargó a mitad de carrera, la sala vuelve a la espera
    } catch (e) {
      console.warn("sala", e);
      $("lbErr").textContent = T("roomErr"); $("lbErr").hidden = false;
      net = null;
    }
  } else net.phase("lobby");
  $("lbLocal").checked = !!DB.local;
  renderLobby();
}
function lobbyRacers() {
  const list = (net ? net.players : []).filter(p => p.on).map(p => ({ id: p.id, name: p.name, color: p.color, src: "phone", look: p.look, uid: p.uid }));
  if (DB.local || !list.length && !net) list.unshift({ id: "local", name: T("kbPlayer"), color: list.some(p => p.color === "#d94a3a") ? "#6b6e72" : "#d94a3a", src: "local", look: DB.look });
  // el kart de cada uno (lo que eligió en el móvil) o, si no ha elegido, uno con su color, su número de casilla y una pegatina
  return list.slice(0, 8).map((p, i) => ({ ...p, look: { c: (p.look && p.look.c) || p.color, h: (p.look && p.look.h) || "#f6f3ea", n: p.look && p.look.n ? p.look.n : i + 1, s: p.look && p.look.s != null ? p.look.s : i % 6, d: p.look && p.look.d != null ? p.look.d : (i % 4) } }));
}
function renderLobby() {
  syncLaps();
  if ($("scLobby").hidden) return;
  try { if (!grid) grid = new Grid($("lbGrid")); grid.set(lobbyRacers()); grid.start(); } catch (e) { console.warn("parrilla", e); }
  const ps = net ? net.players : [];
  $("lbCount").textContent = `${ps.length}/8`;
  const box = $("lbPlayers"); box.innerHTML = "";
  if (!ps.length) box.innerHTML = `<p class="rc-empty">${esc(T("noPlayers"))}</p>`;
  for (const p of ps) {
    const d = document.createElement("div"); d.className = "rc-pl" + (p.on ? "" : " off");
    d.innerHTML = `<i style="background:${esc(p.color)}"></i><span>${esc(p.name)}</span>`;
    const x = document.createElement("button"); x.textContent = "✕"; x.title = "✕"; x.onclick = () => net && net.kick(p.id);
    d.appendChild(x); box.appendChild(d);
  }
  const L = $("lbCircuits"); L.innerHTML = "";
  const list = allCircuits();
  if (!list.some(c => c.id === roomCircuit)) roomCircuit = list.length ? list[0].id : null;
  L.className = "rc-cards";
  // las copas arriba y, debajo, los cuatro circuitos de la elegida
  const cup = LBCUP || cupOf(roomCircuit), tabs = $("lbCups"); tabs.innerHTML = "";
  for (const k of CUPS) { const b = document.createElement("button"); b.className = "rc-mb rc-mb--sm" + (k === cup ? " on" : ""); b.textContent = cupName(k); b.setAttribute("aria-pressed", k === cup); b.onclick = () => { LBCUP = k; renderLobby(); const x = [...$("lbCups").children][CUPS.indexOf(k)]; if (x) x.focus({ preventScroll: true }); }; tabs.appendChild(b); }
  for (const c of list.filter(c => cup.list.includes(c.id))) {
    L.appendChild(circuitCard(c, { sel: true, on: c.id === roomCircuit, onclick: () => { roomCircuit = c.id; renderLobby(); } }));
  }
  const n = lobbyRacers().length;
  // abajo, siempre a la vista: el circuito elegido y el botón de empezar
  const sel = list.find(c => c.id === roomCircuit); $("lbSelName").textContent = sel ? sel.name : ""; $("lbSelImg").hidden = !(sel && sel.custom); if (sel && sel.custom) $("lbSelImg").src = `cards/${sel.id}.jpg`;
  $("lbStart").disabled = !list.some(c => c.id === roomCircuit) || n === 0 || (net && !ps.some(p => p.on) && !DB.local);
}
$("lbLocal").onchange = () => { DB.local = $("lbLocal").checked; saveDB(); renderLobby(); };
$("lbBack").onclick = async () => { if (net) { const n = net; net = null; await n.close(); } show("scHome"); renderHome(); };
$("lbStart").onclick = () => { const c = allCircuits().find(x => x.id === roomCircuit); if (c) startRace(c, lobbyRacers()); };
addEventListener("pagehide", () => { if (net && !TELE) fetch("/api/race/close?grace=25", { method: "POST", keepalive: true }).catch(() => { }); });
const soloRacers = () => [{ id: "local", name: T("kbPlayer"), color: myLook().c, src: "local", look: myLook() }];

// las líneas de velocidad, pintadas una sola vez: rayas finas cada 7° que nacen a media pantalla y ganan fuerza hacia el borde
{ const c = document.createElement("canvas"); c.width = 1152; c.height = 648; const g = c.getContext("2d"), cx = c.width / 2, cy = c.height * 0.52;
  g.fillStyle = "rgba(255,255,255,0.5)"; for (let a = 0; a < 358; a += 7) { const p = q => [cx + Math.sin(q * Math.PI / 180) * 900, cy - Math.cos(q * Math.PI / 180) * 900]; g.beginPath(); g.moveTo(cx, cy); g.lineTo(...p(a)); g.lineTo(...p(a + 0.6)); g.fill(); }
  g.globalCompositeOperation = "destination-in"; g.translate(cx, cy); g.scale(cx * Math.SQRT2, (c.height - cy + 12) * Math.SQRT2); const m = g.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0.38, "rgba(0,0,0,0)"); m.addColorStop(0.75, "#000"); g.fillStyle = m; g.fillRect(-3, -3, 6, 6);
  document.documentElement.style.setProperty("--speed", `url(${c.toDataURL()})`); }

// ── 3D ──
const canvas = $("cv");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
const ink = new Ink(renderer);   // contornos de tinta (estilo de dibujo)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   // sombras de borde nítido (estilo de dibujo)
renderer.autoClear = false;
let R = null;   // la carrera en curso
const audio = new RcAudio();

function disposeScene(scene) {
  scene.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}
/** El último escenario construido (se guarda para volver a correr el mismo circuito sin esperar) */
let SCN = null, REUSED = false;
function dropScenery() { if (!SCN) return; disposeScene(SCN.sc.group); for (const o of SCN.sc.bg) disposeScene(o); SCN = null; }
function stopRace() {
  if (!R) return;
  splitsSave();
  // el escenario se queda guardado (fuera de la escena, para no borrarlo); si el modo rendimiento lo recortó, se descarta
  if (SCN && R.world && R.world.group === SCN.sc.group) { if (R.perfLv) { R.scene.remove(SCN.sc.group); dropScenery(); } else { R.scene.remove(SCN.sc.group); for (const o of SCN.sc.bg) if (o.parent) o.parent.remove(o); } }
  cancelAnimationFrame(R.raf); audio.stopEngine(); stopMusic(); if (window.speechSynthesis) speechSynthesis.cancel(); $("hudLights").hidden = true; $("hudCount").hidden = true;
  $("hudReplay").hidden = true; $("scRace").classList.remove("replaying"); introEnd(); podStop();
  disposeScene(R.scene); disposeScene(R.bg.scene);
  R = null;
}

/** Fin de la presentación (o saltada): cada vista con su cámara y a la cuenta atrás */
function introEnd() { R.intro = 0; $("hudIntro").hidden = true; $("hudFade").hidden = true; $("scRace").classList.remove("cine"); if (R.cine) { R.cine.end(); R.cine = null; } }

/** Rectángulos de cada vista (px CSS, origen arriba a la izquierda) */
function layout(n, W, H) {
  const g = n <= 1 ? [1, 1] : n === 2 ? [1, 2] : n <= 4 ? [2, 2] : n <= 6 ? [3, 2] : [4, 2];
  const [cols, rows] = g, w = W / cols, h = H / rows, out = [];
  for (let i = 0; i < n; i++) out.push({ x: Math.round((i % cols) * w), y: Math.round(Math.floor(i / cols) * h), w: Math.round(w), h: Math.round(h) });
  return out;
}
function resize() {
  if (!R) return;
  const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
  renderer.setSize(W, H, false);
  R.W = W; R.H = H; R.rects = layout(R.racers.length, W, H);
  // con 3 jugadores, el cuarto hueco: mapa grande y clasificación
  const four = R.racers.length === 3 ? layout(4, W, H)[3] : null;
  $("board").hidden = !four; $("mini").hidden = !!four;
  if (four) Object.assign($("board").style, { left: four.x + "px", top: four.y + "px", width: four.w + "px", height: four.h + "px" });
  // el tiempo: solo, arriba a la derecha (CSS); con 3, encima del tablero; con más, dentro del mapa del centro (si no, taparía el puesto de alguien)
  const ht = $("hudTop"); ht.classList.toggle("inmap", R.racers.length > 1 && !four);
  Object.assign(ht.style, four ? { left: four.x + four.w / 2 + "px", top: four.y + 12 + "px" } : { left: "", top: "" });
  R.racers.forEach((p, i) => {
    const r = R.rects[i], v = p.view;
    Object.assign(v.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
    p.cam.aspect = r.w / r.h; p.cam.updateProjectionMatrix();
  });
}
addEventListener("resize", resize);

// las marcas del velocímetro: 10 rayas en el arco de 270°, las dos últimas en rojo
const SPD_TICKS = Array.from({ length: 11 }, (_, i) => { const a = (135 + i * 27) * Math.PI / 180, r0 = i % 2 ? 31 : 28, c = Math.cos(a), s = Math.sin(a);
  return `<line class="tk${i >= 9 ? " r" : ""}" x1="${(50 + c * r0).toFixed(1)}" y1="${(50 + s * r0).toFixed(1)}" x2="${(50 + c * 34).toFixed(1)}" y2="${(50 + s * 34).toFixed(1)}"/>`; }).join("");
let R0splits = null;   // dónde van los puntos de tiempo en la barra de lo recorrido (0–1)
function viewBox(p, single) {
  const v = document.createElement("div"); v.className = "rc-view" + (single ? " single" : "");
  v.innerHTML = `<div class="v-speed"></div><div class="v-flare" hidden><b></b><i></i><i class="r"></i><i></i><i class="r"></i></div><div class="v-tl"><b class="v-pos"></b><span class="v-name"></span></div><div class="v-lap"></div><div class="v-off" hidden></div>
    <div class="v-prog"><i></i></div><div class="v-spd"><svg viewBox="0 0 100 100"><circle class="bk" cx="50" cy="50" r="47"/><circle class="gb" cx="50" cy="50" r="40"/><circle class="gf" cx="50" cy="50" r="40"/>${SPD_TICKS}</svg><b>0</b><small>${esc(T("kmh"))}</small><em class="v-gear">1</em></div>
    <div class="v-behind" hidden><i></i><span></span></div><div class="v-msg" hidden></div><div class="v-zone" hidden></div><div class="v-mirror" hidden></div><div class="v-lapt" hidden></div>`;
  const nm = v.querySelector(".v-name"); nm.textContent = p.name; nm.style.background = p.color; v.style.setProperty("--pc", p.color || "#ffd23a");
  if (R0splits) for (const f of R0splits) { const s = document.createElement("s"); s.style.left = (f * 100).toFixed(2) + "%"; v.querySelector(".v-prog").appendChild(s); }
  return { el: v, pos: v.querySelector(".v-pos"), lap: v.querySelector(".v-lap"), off: v.querySelector(".v-off"), prog: v.querySelector(".v-prog i"),
    spd: v.querySelector(".v-spd b"), gauge: v.querySelector(".v-spd .gf"), spdBox: v.querySelector(".v-spd"), speed: v.querySelector(".v-speed"), behind: v.querySelector(".v-behind"),
    msg: v.querySelector(".v-msg"), msgT: 0, lastPos: 0, flare: v.querySelector(".v-flare"), zone: v.querySelector(".v-zone"), mirror: v.querySelector(".v-mirror"), lapt: v.querySelector(".v-lapt"), gear: v.querySelector(".v-gear"), g: 1, lapS: "", dots: [] };
}

async function startRace(c, racers) {
  if (!racers || !racers.length) return;
  show("scLoad");
  $("loadName").textContent = c.name;
  const step = (k, f) => { $("loadStep").textContent = T(k); $("loadBar").style.width = Math.round(f * 100) + "%"; };
  step("stRelief", 0.02);
  stopRace();
  return startOwn(c, racers, step);
}

/** Un circuito propio: su pista y su escenario (rc-circuits + rc-scenery) */
async function startOwn(c, racers, step) {
  const def = CIRCUITS.find(d => d.id === c.id);
  step("stTrack", 0.08);
  await new Promise(r => setTimeout(r, 30));
  // el mismo circuito otra vez («Otra vez», la copa…): se reutiliza el escenario ya hecho y la carga es casi instantánea
  const kitOn = racers.length <= 4, key = def.id + (kitOn ? ":k" : "");
  let Tk, sc;
  if (SCN && SCN.key === key) { ({ Tk, sc } = SCN); step("stScene", 0.95); REUSED = true; }
  else {
    dropScenery();
    Tk = buildCircuit(def);
    setKitOn(kitOn); if (kitOn) await loadKit();   // los árboles y plantas de Quaternius (con hasta 4 jugadores)
    sc = buildScenery({ def, T: Tk, renderer, onProgress: f => step("stScene", 0.1 + f * 0.85) });
    for (const o of sc.bg) toonify(o);
    toonify(sc.group);   // estilo de dibujo: sombreado en tres tonos
    mergeScenery(sc);    // y las piezas sueltas que no se mueven, juntas por zonas
    buildFlocks(sc);     // árboles, público y atrezo: en cada vista, solo los que se ven
    SCN = { key, Tk, sc };
  }
  console.info("Offlined Karts: circuito", def.id, Math.round(Tk.len), "m por vuelta");
  step("stDone", 1);
  setTone(sc);   // el tono de la luz y de la sombra de este circuito
  const scene = new THREE.Scene(), bg = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(66, 1, 20, 60000) };
  for (const o of sc.bg) bg.scene.add(o);
  const sky = sc.bg.find(o => o.material && o.material.isShaderMaterial);
  scene.fog = new THREE.Fog(new THREE.Color(sc.fog[0]), sc.fog[1], sc.fog[2]);
  scene.add(sc.group);
  const world = { group: sc.group, sun: sc.sun, follow: sc.follow, info: sc.info, toon: true, small: sc.small, flocks: sc.flocks, startLights: sc.startLights, heightAt: sc.heightAt, night: sc.night, zoneAt: sc.zoneAt, zoneNames: sc.zoneNames, sunDir: sc.sunDir, sunHidden: sc.sunHidden };
  return beginRace(c, racers, Tk, scene, bg, sky, world, Math.max(2000, sc.fog[2] + 200), sc.tick);
}

/** De noche, los faros del kart: dos halos delante y un charco de luz en el asfalto */
function addHeadlights(mesh) {
  const g = new THREE.Group();
  nightLights(g, [[2.16, 0.36, 0.32], [2.16, 0.36, -0.32]], [[9, -0.02, 0, 3.6, 7]], 0xfff2d6, 0.55);   // faros y el charco de luz delante
  nightLights(g, [[-2.1, 0.44, 0]], [], 0xff3a2c, 0.22);                                                  // la luz roja de atrás
  g.traverse(o => { if (o.isInstancedMesh) { o.frustumCulled = false; o.material.opacity = 0.75; } });
  mesh.add(g);
}

/** El destello del sol en cada vista (como en una cámara de verdad); detrás de las montañas pintadas o de noche, nada */
const _sv = new THREE.Vector3(), _cd = new THREE.Vector3();
function flare(p, cam, r) {
  const f = p.hud && p.hud.flare; if (!f) return;
  const sd = R.world.sunDir;
  if (!sd || R.world.sunHidden || R.replay || R.pod || R.cine) { if (!f.hidden) f.hidden = true; return; }
  cam.getWorldDirection(_cd);
  _sv.copy(cam.position).addScaledVector(sd, 1000).project(cam);
  const fwd = _cd.dot(sd), k = Math.hypot(_sv.x, _sv.y);
  if (fwd < 0.2 || k > 1.25) { if (!f.hidden) f.hidden = true; return; }
  f.hidden = false;
  const a = Math.min(1, (1.25 - k) / 0.6) * Math.min(1, (fwd - 0.2) / 0.3);
  const sx = (_sv.x + 1) / 2 * r.w, sy = (1 - _sv.y) / 2 * r.h, cx = r.w / 2, cy = r.h / 2;
  const kids = f.children, F = [0, 0.55, 0.95, 1.35, 1.75];
  for (let i = 0; i < kids.length; i++) { const x = sx + (cx - sx) * F[i] * 2, y = sy + (cy - sy) * F[i] * 2; kids[i].style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) translate(-50%, -50%)`; }
  f.style.opacity = (a * 0.9).toFixed(2);
}

/** Karts, cámaras y vistas; y arrancar el bucle */
async function beginRace(c, racers, Tk, scene, bg, sky, world, far, tick = null) {
  // los karts: todos en la misma línea (fantasmas: se pueden pisar sin chocar)
  const n = racers.length, si = Tk.loop ? (Tk.n - 4) % Tk.n : Math.max(0, Tk.startIdx - 4);
  const spacing = n > 1 ? Math.min(2.0, (Tk.hw[si] * 2 - 1.6) / (n - 1)) : 0;
  const views = $("hudViews"); views.innerHTML = "";
  R0splits = !TUT && c.custom && c.id !== "practice" ? splitPoints(Tk).map(q => q.d / (c.loop ? Tk.len * c.laps : Tk.s[Tk.finishIdx] - Tk.s[Tk.startIdx])) : null;
  const rs = racers.map((p, i) => {
    const kart = new Kart(Tk, p.look || p.color, (i - (n - 1) / 2) * spacing);
    if (world.toon) toonify(kart.mesh);
    if (world.night) addHeadlights(kart.mesh);
    scene.add(kart.mesh);
    const cam = new THREE.PerspectiveCamera(66, 1, 0.3, far);
    const view = viewBox(p, n === 1); views.appendChild(view.el);
    return { ...p, kart, cam, chase: new ChaseCam(cam, Tk, DB.cam || 0), view: view.el, hud: view, fin: false, time: null, place: 0, lap: 1, pos: i + 1, bumpT: 0 };
  });
  // con muchas vistas, sin sombras (cada vista las volvería a calcular) y con menos píxeles
  world.sun.castShadow = n <= 2;
  renderer.setPixelRatio(n > 4 ? 1 : n > 1 ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 1.75));
  const prBase = renderer.getPixelRatio();
  lastCount = -1;
  const total = c.loop ? Tk.len * c.laps : Tk.s[Tk.finishIdx] - Tk.s[Tk.startIdx];
  R = { c, T: Tk, scene, bg, sky, world, racers: rs, total, t: 0, phase: "count", count: 3.6, paused: false, last: performance.now(), raf: 0,
    mini: miniMap(Tk), prBase, order: 0, firstFin: null, sendT: 0, frame: 0, tick, solo: n === 1 && racers[0].src === "local" && !inRoom(),
    run: 0, n: 0, acc: 0, fx: new Confetti(scene), fw: new Fireworks(scene), skids: new Skids(scene, n), fwShow: 0, fwT: 0, rec: { t: [], k: rs.map(() => []) }, recFirst: null, replay: null, cine: null };
  // el tutorial y el fantasma de tu mejor vuelta (solo, en circuitos cerrados)
  R.tut = TUT; TUT = null; $("hudTut").hidden = !R.tut; if (R.tut) tutShow();
  // la presentación (rc-intro): un vuelo por el circuito, la parrilla y detrás del kart, con el nombre del circuito y su hora
  R.intro = R.tut || c.id === "practice" || !c.custom || WATCH ? 0 : INTRO_T;
  $("hudFade").style.opacity = 1; $("hudFade").hidden = false;   // en negro hasta que todo esté listo
  if (R.intro) { const d = CIRCUITS.find(x => x.id === c.id), hi = $("hudIntro"); hi.querySelector("b").textContent = c.name; hi.querySelector("span").innerHTML = d ? envTag(d) : ""; hi.querySelector("small").textContent = T("introSkip"); hi.hidden = false; }
  R.gRec = !R.tut && c.custom && c.id !== "practice" && !WATCH;   // se graba la vuelta, por si es récord
  // el rival: el fantasma de una medalla del podio (o tu mejor vuelta), visible en todas las vistas
  R.watch = WATCH; WATCH = null; setRival(); splitsNew();
  show("scRace");
  $("scRace").classList.toggle("solo", n === 1);
  $("mini").classList.toggle("center", n > 1);
  resize();
  audio.start(); audio.setOn(DB.sound !== false); startMusic(c);
  $("ovPause").hidden = true; $("ovResult").hidden = true;
  for (const p of rs) { p.kart.pose(0, 0); p.chase.update(1, p.kart); }
  world.follow(rs[0].kart.x, rs[0].kart.y, rs[0].kart.z);
  // sombreadores y texturas listos antes de la cuenta atrás (si no, los primeros segundos van a saltos)
  keepMark(scene, rs.map(p => p.kart.mesh));
  if (REUSED) { renderer.compile(scene, rs[0].cam); renderer.compile(bg.scene, bg.cam); }   // el escenario reutilizado ya está compilado (compileAsync falla con él)
  else try { await renderer.compileAsync(scene, rs[0].cam); await renderer.compileAsync(bg.scene, bg.cam); } catch { renderer.compile(scene, rs[0].cam); }
  REUSED = false;
  if (inRoom()) net.phase("race", { circuit: c.name, laps: c.loop ? c.laps : 1 });
  if (R.watch && !watchLap()) { stopRace(); show("scHome"); renderHome(); openHall("rec", c.id); return; }
  if (R.intro) {   // un fotograma de cada plano detrás del negro: lo que se ve por primera vez se sube a la gráfica ahora y no a mitad del vuelo
    R.cine = new Intro(R, $("hudFade")); $("scRace").classList.add("cine");
    for (const t of [INTRO_T, 3.6, 2.4, 1.2, 0]) { R.cine.set(t, 0); $("hudFade").hidden = false; $("hudFade").style.opacity = 1; draw(); }
  } else { draw(); $("hudFade").hidden = true; }
  R.last = performance.now();
  R.raf = requestAnimationFrame(frame);
}

/** El rival en la pista: se vuelve a mirar en cada salida, porque el podio puede haber cambiado */
function setRival() {
  const c = R.c, rs = R.racers, rv = R.gRec && !R.watch ? rivalGhost(DB, c.id, DB.rival || 0, rs.length === 1 ? whoKey(rs[0]) : null) : null, G = R.ghost;
  if (G && rv && G.rv.k === rv.k && G.rv.m === rv.m && G.t === rv.t) { G.i = 0; G.lap0 = -1; G.m.visible = false; return; }
  if (G) { R.scene.remove(G.m); disposeScene(G.m); R.ghost = null; for (const p of rs) p.view.querySelectorAll(".v-ghost").forEach(e => e.remove()); }
  if (!rv) return;
  const gm = kartModel({ c: rv.c, h: "#ffffff", n: 0, s: 0, ...(rv.look || {}) }); if (R.world.toon) toonify(gm);
  gm.traverse(o => { if (o.material) for (const q of [].concat(o.material)) { q.transparent = true; q.opacity = 0.42; q.depthWrite = false; } });
  gm.visible = false; R.scene.add(gm); R.ghost = { m: gm, d: rv.d, t: rv.t, i: 0, rv, lap0: -1 };
  for (const p of rs) { const v = document.createElement("div"); v.className = "v-ghost"; v.textContent = `👻 ${rv.m ? MED[rv.m] + " " : ""}${rv.n} · ${fmtTime(rv.t, true)}`; p.view.appendChild(v); }
}
/** Volver a la parrilla al instante (corriendo solo): ni carga ni presentación, y una cuenta atrás corta. false si aquí no se puede */
function quickRestart() {
  if (!R || !R.solo || R.tut || R.watch || R.replay || (CH && R.phase === "done")) return false;
  if (R.cine || R.intro > 0) introEnd();
  podStop(); $("ovPause").hidden = true; $("ovResult").hidden = true;
  const Tk = R.T, si = Tk.loop ? (Tk.n - 4) % Tk.n : Math.max(0, Tk.startIdx - 4);
  R.run++; Object.assign(R, { t: 0, n: 0, acc: 0, phase: "count", count: 1.6, paused: false, order: 0, firstFin: null, fwShow: 0, fwLast: false, famRec: null, last: performance.now() });
  for (const p of R.racers) {
    p.kart.reset(si); p.kart.mesh.visible = true; p.chase.init = false;
    Object.assign(p, { fin: false, time: null, place: 0, lap: 1, lapT0: 0, gBuf: [], honA: undefined, lapTouch: false, lapDrifts: 0, wasDrift: false, airT: 0, newRec: false, newsAt: null, medal: 0, zoneI: undefined, offPrev: false, landPrev: 0 });
    p.hud.msg.hidden = true; p.hud.msg.classList.remove("last"); p.hud.msgT = 0; p.hud.lapt.hidden = true; p.hud.zone.hidden = true;
  }
  R.skids.clear(); setRival(); splitsNew(); lastCount = -1; $("hudCount").hidden = true; $("hudLights").hidden = true; if (R.world.startLights) R.world.startLights(null);
  return true;
}
const restart = () => { if (R && !quickRestart()) startRace(R.c, R.racers.map(({ id, name, color, src, look }) => ({ id, name, color, src, look }))); };

// ── Entrada ──
// Cada tecla se apunta con su instante y se aplica en el paso de la física que le toca, no en el fotograma: un toque corto dura
// lo mismo en cualquier equipo y nunca se pierde
const keys = new Set(); let keyQ = [];
function keySet(e, down) { if (R && !R.paused && !$("scRace").hidden && R.phase !== "done") keyQ.push([e.timeStamp, e.code, down]); else if (down) keys.add(e.code); else keys.delete(e.code); }
/** Aplica las teclas de antes del instante t (o todas, en el último paso del fotograma); de cada tecla, un cambio por paso */
function keysUntil(t, all) {
  if (!keyQ.length) return; const seen = new Set();
  keyQ = keyQ.filter(([s, c, down]) => { if (seen.has(c) || (!all && s > t)) { seen.add(c); return true; } seen.add(c); if (down) keys.add(c); else keys.delete(c); return false; });
}
addEventListener("keydown", e => {
  if (!R || $("scRace").hidden) return;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
  if (e.repeat) return;
  keySet(e, true);
  if (R.replay && ["Escape", "Enter", "Space"].includes(e.code)) { endReplay(); return; }
  if (R.intro > 0 && ["Escape", "Enter", "Space"].includes(e.code)) { R.intro = 0.001; return; }   // saltar la presentación
  if (R.tut && e.code === "Escape") { endTutorial(); return; }
  if (e.code === "Escape" || e.code === "KeyP") togglePause();
  if (e.code === "KeyR" && R.phase === "run") { const p = R.racers.find(x => x.src === "local"); if (p) p.kart.reset(p.kart.idx, true); }
  if (e.code === "Backspace" && R.solo) { e.preventDefault(); if (!R.tut && !(CH && R.phase === "done")) restart(); return; }   // otra vez desde la parrilla
  if (e.code === "KeyM") toggleSound();
  if (e.code === "KeyV") { const p = R.racers.find(x => x.src === "local"); if (p) setCam(p, p.chase.mode + 1); }
});
addEventListener("keyup", e => keySet(e, false));
addEventListener("blur", () => { keys.clear(); keyQ = []; if (R && R.solo && R.phase === "run" && !R.paused) togglePause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && R && R.solo && R.phase === "run" && !R.paused) togglePause(); });

let padPause = false, padCam = false;
function localInput() {
  const k = c => keys.has(c);
  let steer = (k("ArrowRight") || k("KeyD") ? 1 : 0) - (k("ArrowLeft") || k("KeyA") ? 1 : 0);
  let throttle = k("ArrowUp") || k("KeyW") ? 1 : 0, brake = k("ArrowDown") || k("KeyS") ? 1 : 0;
  let drift = k("Space") || k("ShiftLeft") || k("ShiftRight"), back = k("KeyC");
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
  if (gp) {
    const ax = gp.axes[0] || 0; if (Math.abs(ax) > 0.15) steer = Math.sign(ax) * (Math.abs(ax) - 0.15) / 0.85;
    const b = i => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0);
    throttle = Math.max(throttle, b(7), b(0)); brake = Math.max(brake, b(6), b(2));
    drift = drift || b(4) > 0.5 || b(5) > 0.5 || b(1) > 0.5; back = back || b(3) > 0.5;
    const st = b(9) > 0.5; if (st && !padPause) togglePause(); padPause = st;
    const sc = b(8) > 0.5; if (sc && !padCam && R) { const p = R.racers.find(x => x.src === "local"); if (p) setCam(p, p.chase.mode + 1); } padCam = sc;   // «Select»: otra cámara
  }
  return { steer, throttle, brake, drift, back };
}
function racerInput(p) {
  if (p.src === "local") return localInput();
  const v = net ? net.input(p.id) : { off: true };
  return { steer: v.s || 0, throttle: v.a || 0, brake: v.b || 0, drift: !!v.d, back: !!v.l, off: !!v.off };
}
function togglePause() {
  if (!R || R.phase === "done") return;
  R.paused = !R.paused; keysUntil(0, true);
  $("ovPause").hidden = !R.paused;
  syncPauseTx();
  if (R.paused) audio.stopEngine();
}
// ── El locutor (la voz del navegador, en el idioma de Offlined) ──
const VOICE_LANG = { es: "es-ES", en: "en-GB", fr: "fr-FR", pt: "pt-PT", it: "it-IT", de: "de-DE", zh: "zh-CN", hi: "hi-IN", ar: "ar-SA", ru: "ru-RU" }[LANG] || "en-US";
// el locutor, quitado (decisión del usuario: era la misma voz del sistema que en otros addons). Los avisos quedan en pantalla
const VOICE_ON = false;
function speak(text) {
  if (!VOICE_ON || DB.voice === false || DB.sound === false || !window.speechSynthesis || !text) return;
  try {
    const u = new SpeechSynthesisUtterance(text.replace(/[¡!¿?]/g, m => (m === "!" || m === "?" ? m : ""))); u.lang = VOICE_LANG; u.rate = 1.08; u.pitch = 1.12; u.volume = 0.9;
    const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(VOICE_LANG.slice(0, 2).toLowerCase())); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { }
}
$("btVoice").onclick = () => { DB.voice = DB.voice === false; saveDB(); syncPauseTx(); };
$("btVoice").hidden = !VOICE_ON;   // sin locutor, sin su botón
$("btBig").onclick = () => { DB.big = !DB.big; saveDB(); document.body.classList.toggle("big", !!DB.big || TELE); syncPauseTx(); };
function syncPauseTx() {
  $("btSound").textContent = T("sound") + ": " + (DB.sound !== false ? "✓" : "✗");
  $("btVoice").textContent = T("voiceL") + ": " + (DB.voice !== false ? "✓" : "✗");
  $("btBig").textContent = T("bigL") + ": " + (DB.big || TELE ? "✓" : "✗");
  $("btMirror").textContent = T("mirrorL") + ": " + (DB.mirror !== false ? "✓" : "✗");
}
// ── La música: cada escenario tiene la suya ──
function startMusic(c) {
  stopMusic();
  if (DB.sound === false) return;
  const def = CIRCUITS.find(d => d.id === c.id);
  if (def) audio.ambience(def.theme);   // olas, viento, pájaros… según el escenario
  audio.music(def ? (def.id === "practice" ? "practice" : def.theme) : "coast");
}
function stopMusic() { audio.stopMusic(); audio.stopAmbience(); }
// ── «Otra vez» desde los móviles: cuando han votado todos, se vuelve a correr ──
function onVote(id) {
  if (!R || R.phase !== "done") return;
  R.votes = R.votes || new Set(); R.votes.add(id);
  const phones = R.racers.filter(p => p.src === "phone"), n = phones.filter(p => R.votes.has(p.id)).length;
  R.voteTx = "🔁 " + T("againVotes", { a: n, b: phones.length }); $("resVotes").textContent = R.voteTx; $("resVotes").hidden = $("ovResult").hidden;
  R.againReady = n >= phones.length; againIfReady();
}
/** Con todos los votos y los resultados ya a la vista (con el podio), otra carrera */
function againIfReady() { if (R && R.againReady && !R.againT && !$("ovResult").hidden) R.againT = setTimeout(() => { if (R && R.phase === "done") $("btAgain").click(); }, 4000); }
function toggleSound() { DB.sound = DB.sound === false; audio.setOn(DB.sound); saveDB(); syncPauseTx(); if (DB.sound === false) stopMusic(); else if (R) startMusic(R.c); }
$("btResume").onclick = togglePause;
$("btSound").onclick = toggleSound;
$("btRestart").onclick = restart;
$("btQuit").onclick = quit;
$("btAgain").onclick = () => { if (CH) return champNext(); if (R && !quickRestart()) startRace(R.c, inRoom() ? lobbyRacers() : soloRacers()); };
$("btOther").onclick = () => { CH = null; stopRace(); if (inRoom()) openLobby(); else openSel(cupOf(DB.selC)); };

// ── El campeonato: varios circuitos seguidos, puntos por puesto (10, 8, 6, 5, 4, 3, 2, 1) y un campeón ──
const PTS = [10, 8, 6, 5, 4, 3, 2, 1];
let CH = null;
/** Las seis copas. mode "champ": correr la copa entera; "one": elegir copa y después uno de sus circuitos */
function openCups(mode = "champ") {
  const L = $("cupList"), one = mode === "one"; L.innerHTML = "";
  $("cupTitle").textContent = T(one ? "pickCup" : "champT"); $("cupHelp").textContent = T(one ? "pickCupL" : "champHelp");
  for (const cup of CUPS) {
    const b = document.createElement("button"); b.className = "af-panel af-cup af-cup-" + cup.id;
    b.innerHTML = `<span class="af-cup-top"><span class="af-cup-ic">${cup.ic}</span><span><strong>${esc(T("cup_" + cup.id))}</strong><small>${esc(T("cupD_" + cup.id))}</small></span></span>
      <span class="af-cup-imgs">${cup.list.map(id => { return `<span><img alt="" loading="lazy" src="cards/${id}.jpg"><i>${esc((OWN.find(x => x.id === id) || {}).name || id)}</i></span>`; }).join("")}</span>`;
    b.onclick = () => { $("ovCup").hidden = true; one ? openSel(cup) : startChamp(cup); };
    L.appendChild(b);
  }
  const page = $("ovCup").querySelector(".af-body"); $("ovCup").hidden = false; page.scrollTop = 0;
  L.children[Math.max(0, one ? CUPS.indexOf(cupOf(DB.selC)) : 0)].focus({ preventScroll: true });
}
/** En las copas, las flechas pasan de una a otra */
$("cupList").onkeydown = e => {
  const B = [...$("cupList").children], i = B.indexOf(document.activeElement); if (i < 0) return;
  const cols = getComputedStyle($("cupList")).gridTemplateColumns.split(" ").length, d = { ArrowRight: RTL ? -1 : 1, ArrowLeft: RTL ? 1 : -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
  if (d && B[i + d]) { e.preventDefault(); B[i + d].focus(); }
};
$("btChamp").onclick = $("lbChamp").onclick = () => openCups("champ"); $("cupClose").onclick = () => { $("ovCup").hidden = true; };
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (!$("ovCup").hidden) $("cupClose").click(); else if (!$("ovHall").hidden) $("ovHall").querySelector(".hf-close").click(); });
function startChamp(cup) { CH = { cup, i: 0, pts: {}, info: {}, wins: {}, last: {}, done: false }; champRace(); }
function champRace() {
  const c = OWN.find(x => x.id === CH.cup.list[CH.i]); if (!c) { CH = null; return; }
  if (inRoom()) { roomCircuit = c.id; LBCUP = null; }
  startRace(c, inRoom() ? lobbyRacers() : soloRacers());
}
function champNext() {
  if (CH.done) { CH = null; stopRace(); if (inRoom()) openLobby(); else { show("scHome"); renderHome(); } return openCups("champ"); }   // otra copa: a elegirla
  if (CH.i < CH.cup.list.length - 1) { CH.i++; return champRace(); }
  champFinal();
}
/** Suma los puntos de una carrera (lo llama endRace) */
function champAdd(ord) {
  if (!CH || R.tut) return;
  R.champGain = {};
  ord.forEach((p, i) => {
    const k = whoKey(p), g = p.fin ? PTS[i] || 0 : 0;
    CH.pts[k] = (CH.pts[k] || 0) + g; CH.info[k] = { n: p.name, color: p.color, look: p.look, id: p.id }; R.champGain[k] = g;
    if (p.fin && i === 0) CH.wins[k] = (CH.wins[k] || 0) + 1;
    CH.last[k] = p.fin ? i : 99;
  });
}
// a igualdad de puntos: más victorias; y si siguen igual, el mejor puesto en la última carrera
const champOrder = () => Object.keys(CH.pts).sort((a, b) => CH.pts[b] - CH.pts[a] || (CH.wins[b] || 0) - (CH.wins[a] || 0) || (CH.last[a] ?? 99) - (CH.last[b] ?? 99));
function champTable(gain) {
  return champOrder().map((k, i) => `<tr class="${i < 3 ? "p" + (i + 1) : ""}" style="--k:${i};--pc:${esc(CH.info[k].color)}"><td>${i + 1}º</td><td><i style="background:${esc(CH.info[k].color)}"></i>${esc(CH.info[k].n)}</td><td class="gain">${gain && gain[k] ? "+" + gain[k] : ""}</td><td>${CH.pts[k]} ${esc(T("champPts"))}</td></tr>`).join("");
}
/** El final: el podio con los tres que más puntos tienen y el campeón */
function champFinal() {
  if (!CH || !R) return;
  CH.done = true;
  const ks = champOrder(), top = ks.slice(0, 3).map(k => ({ name: CH.info[k].n, color: CH.info[k].color, look: CH.info[k].look })), win = CH.info[ks[0]];
  $("txRes").textContent = T("champWin", { a: win.n, b: T("cup_" + CH.cup.id) });
  $("resChamp").hidden = true; $("resSolo").hidden = true; $("resTable").hidden = false; $("resFam").hidden = true; $("resVotes").hidden = true;
  $("resTable").innerHTML = champTable(null);
  podStart(top);
  speak(T("champWin", { a: win.n, b: T("cup_" + CH.cup.id) })); audio.cheer(1, 3.5); audio.finish();
  DB.stats = DB.stats || {}; const s = DB.stats[ks[0]]; if (s) { s.cups = (s.cups || 0) + 1; unlock(DB, ks[0], s.n, s.c, "cup"); saveDB(); }
  $("btAgain").textContent = T("champAgain"); $("btOther").textContent = T("champQuit");
  if (net) net.phase("results", { res: Object.fromEntries(ks.map((k, i) => [CH.info[k].id, { pos: i + 1, time: CH.pts[k] + " " + T("champPts"), champ: { pts: CH.pts[k], pos: i + 1, final: 1 } }])) });
}
$("btMenu").onclick = quit;
function quit() {
  $("hudIntro").hidden = true;
  CH = null;
  stopRace();
  if (inRoom()) openLobby(); else { show("scHome"); renderHome(); }
}

// ── Minimapa ──
function miniMap(Tk) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < Tk.n; i++) { x0 = Math.min(x0, Tk.x[i]); x1 = Math.max(x1, Tk.x[i]); z0 = Math.min(z0, Tk.z[i]); z1 = Math.max(z1, Tk.z[i]); }
  const S = 200, pad = 16, k = (S - 2 * pad) / Math.max(x1 - x0, z1 - z0, 1);
  const ox = (S - (x1 - x0) * k) / 2, oz = (S - (z1 - z0) * k) / 2;
  const to = (x, z) => [ox + (x - x0) * k, oz + (z - z0) * k];
  const bg = document.createElement("canvas"); bg.width = bg.height = S;
  const g = bg.getContext("2d");
  g.lineCap = g.lineJoin = "round";
  for (const [w, c, d] of [[12, "#231d2b"], [7, "#f4efe4"], [7, "#e0463a", [3, 5]]]) {
    g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d || []); g.beginPath();
    for (let i = 0; i < Tk.n; i++) { const [a, b] = to(Tk.x[i], Tk.z[i]); i ? g.lineTo(a, b) : g.moveTo(a, b); }
    if (Tk.loop) g.closePath(); g.stroke();
  }
  g.setLineDash([]); g.strokeStyle = "#4a4552"; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i < Tk.n; i++) { const [a, b] = to(Tk.x[i], Tk.z[i]); i ? g.lineTo(a, b) : g.moveTo(a, b); }
  if (Tk.loop) g.closePath(); g.stroke();
  for (const i of [Tk.startIdx, ...(Tk.loop ? [] : [Tk.finishIdx])]) {
    const [a, b] = to(Tk.x[i], Tk.z[i]); g.fillStyle = "#fff"; g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.fillStyle = "#1d1f22"; g.beginPath(); g.arc(a, b, 4, 0, 7); g.fill();
  }
  return { bg, to };
}
function drawMini() {
  const big = !$("board").hidden, cv = big ? $("miniBig") : $("mini"), g = cv.getContext("2d"), m = R.mini, S = cv.width / 200;
  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, 200, 200); g.drawImage(m.bg, 0, 0);
  if (big) $("standings").innerHTML = [...R.racers].sort((a, b) => a.pos - b.pos).map(p => `<li><i style="background:${esc(p.color)}"></i>${esc(p.name)}</li>`).join("");
  for (const p of [...R.racers].reverse()) {
    const [a, b] = m.to(p.kart.x, p.kart.z);
    const me = R.racers.length === 1, rr = me ? 7 : 6, yw = p.kart.yaw;
    if (me) { g.fillStyle = "#231d2b"; g.beginPath(); g.moveTo(a + Math.cos(yw) * 12, b + Math.sin(yw) * 12); g.lineTo(a + Math.cos(yw + 2.3) * 8, b + Math.sin(yw + 2.3) * 8); g.lineTo(a + Math.cos(yw - 2.3) * 8, b + Math.sin(yw - 2.3) * 8); g.fill(); }
    g.fillStyle = "#231d2b"; g.beginPath(); g.arc(a, b, rr + 2.5, 0, 7); g.fill();
    g.fillStyle = p.color; g.beginPath(); g.arc(a, b, rr, 0, 7); g.fill();
    if (p.pos === 1 && R.racers.length > 1) { g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(a, b, 2.5, 0, 7); g.fill(); }
  }
}

// ── Dibujo: por cada vista, primero el fondo (cielo y montañas) y luego lo de cerca ──
function draw() {
  const b = R.bg, multi = R.racers.length > 1, toon = !!R.world.toon, sc = toon ? R.scale || 1 : 1, pr = renderer.getPixelRatio() * sc;
  if (toon) { const v = renderer.getDrawingBufferSize(new THREE.Vector2()); ink.setSize(Math.round(v.x * sc), Math.round(v.y * sc)); ink.begin(); }
  renderer.setScissorTest(true);
  const cine = R.cine && R.cine.full ? R.cine : null, one = R.pod || cine;   // una sola vista a toda pantalla
  const VS = cine ? [{ p: R.racers[0], cam: cine.cam, r: { x: 0, y: 0, w: R.W, h: R.H } }] : R.pod ? [{ p: R.racers[0], cam: R.pod.cam, r: { x: 0, y: 0, w: R.W, h: R.H } }] : R.replay ? [{ p: R.replay.focus, cam: R.replay.cam, r: { x: 0, y: 0, w: R.W, h: R.H } }] : R.racers.map((p, i) => ({ p, cam: p.cam, r: R.rects[i] }));
  VS.forEach(({ p, cam, r }, vi) => {
    renderer.setViewport(r.x, R.H - r.y - r.h, r.w, r.h);
    renderer.setScissor(r.x, R.H - r.y - r.h, r.w, r.h);
    if (toon) ink.view(Math.round(r.x * pr), Math.round((R.H - r.y - r.h) * pr), Math.round(r.w * pr), Math.round(r.h * pr));
    // los demás, medio fantasmas: al 45 % (se ve el circuito a través) y, muy cerca de tu cámara, al 20 % para que nunca tapen la curva
    if (multi && cine) for (const q of R.racers) q.kart.ghost(1);   // en la parrilla, todos enteros
    if (multi && !one) for (const q of R.racers) {
      if (q === p) { q.kart.ghost(1); continue; }
      const d = Math.hypot(q.kart.x - cam.position.x, q.kart.y - cam.position.y, q.kart.z - cam.position.z);
      q.kart.ghost(+(0.2 + 0.25 * Math.max(0, Math.min(1, (d - 6) / 6))).toFixed(2), q.color);
    }
    if (multi && !R.replay && !one) nameTags(p, cam, r);
    if (R.world.small) {   // con muchas vistas (pequeñas), el detalle llega menos lejos: no se distinguiría
      const cp = cam.position, q = VS.length > 4 ? 0.5 : VS.length > 2 ? 0.75 : 1;
      for (const s of R.world.small) { const dd = Math.hypot(s.c.x - cp.x, s.c.z - cp.z) - s.r, near = dd < s.d * (s.keep ? 1 : q); s.m.visible = s.far ? !near && (!s.max || dd < s.max) : near; }
    }
    if (R.world.sun.castShadow) { const q = R.pod ? R.pod.g.position : cine ? cine.focus : p.kart; R.world.follow(q.x, q.y, q.z); }
    if (R.world.flocks) R.world.flocks.view(vi * 2, cam, VS.length > 4 ? 0.5 : VS.length > 2 ? 0.75 : 1, R.world.sun.castShadow ? R.world.sun : null);
    b.cam.position.copy(cam.position); b.cam.quaternion.copy(cam.quaternion);
    if (b.cam.fov !== cam.fov || b.cam.aspect !== cam.aspect) { b.cam.fov = cam.fov; b.cam.aspect = cam.aspect; b.cam.updateProjectionMatrix(); }
    if (R.pod) { b.cam.view = cam.view && { ...cam.view }; b.cam.updateProjectionMatrix(); }   // el cielo, desplazado igual que la escena
    R.sky.position.copy(cam.position);
    renderer.clear();
    renderer.render(b.scene, b.cam);
    renderer.clearDepth();
    if (R.tick && R.tick.view) R.tick.view(r.h * pr, cam);
    if (R.fw) R.fw.view(r.h * pr);
    renderer.render(R.scene, cam);
    flare(p, cam, r);
    mirror(p, r, pr, toon);
  });
  renderer.setScissorTest(false);
  if (toon) ink.present(R.racers[0].cam.near, R.racers[0].cam.far, R.W, R.H, VS[0].r.h);
}

/** El retrovisor: con 1 o 2 jugadores, una vista pequeña hacia atrás arriba de cada pantalla (con más, costaría demasiado) */
const _mc = new THREE.PerspectiveCamera(48, 3, 0.3, 2000);
function mirror(p, r, pr, toon) {
  const el = p.hud && p.hud.mirror; if (!el) return;
  const on = !R.replay && !R.pod && R.racers.length <= 2 && DB.mirror !== false && !p.fin && R.phase !== "count";
  if (el.hidden === on) el.hidden = !on;
  if (!on) return;
  const k = p.kart, mw = Math.round(r.w * (R.racers.length === 1 ? 0.26 : 0.3)), mh = Math.round(r.h * (R.racers.length === 1 ? 0.12 : 0.13));
  const mx = Math.round(r.x + (r.w - mw) / 2), my = Math.round(r.y + (R.racers.length === 1 ? 12 : 54) + 4);
  const fx = Math.cos(k.yaw), fz = Math.sin(k.yaw);
  _mc.far = p.cam.far; _mc.near = p.cam.near; _mc.aspect = mw / mh; _mc.updateProjectionMatrix();
  _mc.position.set(k.x - fx * 0.2, k.y + 1.45, k.z - fz * 0.2); _mc.lookAt(k.x - fx * 25, k.y + 0.6, k.z - fz * 25);
  const gy = R.H - my - mh;
  renderer.setViewport(mx, gy, mw, mh); renderer.setScissor(mx, gy, mw, mh);
  if (toon) ink.view(Math.round(mx * pr), Math.round(gy * pr), Math.round(mw * pr), Math.round(mh * pr), true);
  const b = R.bg; b.cam.position.copy(_mc.position); b.cam.quaternion.copy(_mc.quaternion); b.cam.fov = _mc.fov; b.cam.aspect = _mc.aspect; b.cam.updateProjectionMatrix(); R.sky.position.copy(_mc.position);
  k.mesh.visible = false;
  // el retrovisor es pequeño: el detalle llega menos lejos, y aprovecha las sombras que acaba de calcular la vista grande
  if (R.world.flocks) { _mc.updateMatrixWorld(); R.world.flocks.view(R.racers.indexOf(p) * 2 + 1, _mc, 0.4); }
  renderer.shadowMap.autoUpdate = false; R.scene.matrixWorldAutoUpdate = false;   // las posiciones ya están al día de la vista grande
  renderer.clear(); renderer.render(b.scene, b.cam); renderer.clearDepth(); renderer.render(R.scene, _mc);
  renderer.shadowMap.autoUpdate = true; R.scene.matrixWorldAutoUpdate = true;
  k.mesh.visible = true;
}
$("btMirror").onclick = () => { DB.mirror = DB.mirror === false; saveDB(); syncPauseTx(); };

/** Los cronómetros de tramos de esta salida (en los circuitos con podio) */
function splitsNew() { splitsSave(); for (const p of R.racers) p.sp = R.gRec && !R.watch ? new Splits(DB, R.c.id, whoKey(p), R.T) : null; }
/** Los mejores tramos se guardan aunque la vuelta no se acabe */
function splitsSave() { if (R && R.racers.some(p => p.sp && p.sp.dirty)) { for (const p of R.racers) if (p.sp) p.sp.dirty = false; saveDB(); } }
/** Al pasar por un punto de tiempo: lo ganado o perdido en el tramo y en el total */
function splitHit(p, tx) {
  const r = p.sp.hit(tx - (p.lapT0 || 0)), e = p.hud.lapt; if (R.racers.length === 1) audio.split(r.dif == null || r.dif <= 0);
  e.innerHTML = hitHTML(r); e.classList.add("sec"); e.hidden = false; e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; clearTimeout(e._t); e._t = setTimeout(() => (e.hidden = true), 2600);
}

/** Una vuelta terminada: su tiempo y la diferencia con tu mejor vuelta (de esta carrera o, solo, la guardada) */
function lapSplit(p, tx) {
  const lt = tx - (p.lapT0 || 0); p.lapT0 = tx;
  const buf = p.gBuf; p.gBuf = [];
  if (R.tut || !(lt > 3) || R.watch) return;
  const sp = p.sp; if (sp && sp.cum.length === sp.pts.length) sp.hit(lt);
  const own = R.c.custom && R.c.id !== "practice", who = whoKey(p), mine = own ? lapList(DB, R.c.id).find(r => r.k === who) : null;
  const prev = Math.min(p.bestLap || Infinity, mine ? mine.t : Infinity);
  p.bestLap = Math.min(p.bestLap || Infinity, lt);
  if (own) { const r = recLap(DB, R.c.id, who, { n: whoName(p), c: p.color, t: lt, look: p.look }, buf); if (r) { if (r.record) p.newRec = true; saveDB(); lapNews(p, r); if (r.took.some(t => t.m === 1)) achGet(p, "steal"); medalAch(p); } }
  if (sp) { sp.end(!mine || lt < mine.t); splitsSave(); }
  if (own) {   // logros de la vuelta (las limpias seguidas se cuentan de una carrera a otra)
    const CR = DB.cleanRun = DB.cleanRun || {};
    if (!p.lapTouch) { achGet(p, "clean"); CR[who] = (CR[who] || 0) + 1; if (CR[who] >= 3) achGet(p, "clean3"); } else CR[who] = 0;
    if ((p.lapDrifts || 0) >= 10) achGet(p, "drift10");
    if (R.ghost && lt < R.ghost.t) achGet(p, "ghost");
  }
  p.lapTouch = false; p.lapDrifts = 0;
  p.hud.lapt.classList.remove("sec");
  const e = p.hud.lapt, d = isFinite(prev) ? lt - prev : null, dec = LANG === "en" || LANG === "zh" || LANG === "hi" ? "." : ",";
  e.innerHTML = `⏱ ${esc(fmtTime(lt, true))}` + (d != null ? `<i class="${d > 0 ? "up" : "dn"}">${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(3).replace(".", dec)}</i>` : "");
  e.hidden = false; clearTimeout(e._t); e._t = setTimeout(() => (e.hidden = true), 3500);
}
/** Logros: lo que se cuenta durante la vuelta (roces con la valla, derrapes, tiempo en el aire) */
function achTrack(p, k, dt) {
  if (k.scrapeT > 0) p.lapTouch = true;
  if (k.drift && !p.wasDrift) p.lapDrifts = (p.lapDrifts || 0) + 1;
  p.wasDrift = !!k.drift;
  if (k.drift && (k.dT || 0) > 3) achGet(p, "driftLong");
  p.airT = k.air ? (p.airT || 0) + dt : 0; if (p.airT > 1) achGet(p, "fly");
}
/** Un logro conseguido: queda guardado y se avisa en su vista */
function achGet(p, id) {
  if (!R || !R.c.custom || R.c.id === "practice" || R.tut || R.watch) return;
  if (!unlock(DB, whoKey(p), whoName(p), p.color, id)) return;
  saveDB(); audio.lap();
  const show = () => { if (R && p.hud) say(p, `🏅 ${T("achGot")}: ${T("ach_" + id)}`, 2.8); };
  if (p.newsAt === R.t || (p.hud && !p.hud.msg.hidden && p.hud.msgT > 0.6)) setTimeout(show, 3000); else show();
  if (p.src === "phone" && net) net.send({ t: "ev", id: p.id, k: "lap" });
}
/** Logros de medallas: el primer oro, oro en 5 circuitos y medalla en 8 */
function medalAch(p) {
  const who = whoKey(p), M = OWN.map(c => medalOf(DB, c.id, who)), golds = M.filter(m => m === 1).length, any = M.filter(m => m > 0).length;
  if (golds >= 1) achGet(p, "gold1"); if (golds >= 5) achGet(p, "gold5"); if (any >= 8) achGet(p, "medal8");
}
/** Lo que ha pasado en el podio con esta vuelta: medalla nueva, medalla quitada o récord de la familia */
function lapNews(p, r) {
  if (!r.medal || (r.prevMedal && r.medal >= r.prevMedal)) return;
  const took = r.took[0];
  const tx = r.record && took ? T("tookRecord", { b: took.n }) : took ? T("tookMedal", { m: medName(took.m), b: took.n }) : T("newMedal", { m: medName(r.medal) });
  say(p, `${MED[r.medal]} ${tx}`, 3.2); p.newsAt = R.t; speak(tx); audio.cheer(r.record ? 1 : 0.7);
  if (r.record) { const k = p.kart; R.fx.burst(k.x, k.y + 3, k.z, 160, 8, 4); flashRec(p, r); }
  if (p.src === "phone" && net) net.send({ t: "ev", id: p.id, k: "lap" });
}
/** ¡Nuevo récord de la familia!: un rótulo grande en la vista del que lo ha batido */
function flashRec(p, r) {
  const v = document.createElement("div"); v.className = "v-rec";
  v.innerHTML = `<b>👑 ${esc(T("famRecord"))}</b>${r.gap != null && r.took[0] ? `<span>${esc(T("byGap", { a: r.gap.toFixed(3) }))}</span>` : ""}`;
  p.view.appendChild(v); setTimeout(() => v.remove(), 3600);
}

/** Vuelta de honor: al llegar, la cámara da vueltas despacio alrededor de tu kart mientras esperas al resto */
/** El nombre encima de los demás karts cercanos (en tu vista), para saber quién es aunque sea medio fantasma */
const _tv = new THREE.Vector3();
function nameTags(p, cam, r) {
  const tags = p.tags || (p.tags = new Map());
  for (const q of R.racers) {
    if (q === p) continue;
    let el = tags.get(q);
    const k = q.kart, d = Math.hypot(k.x - cam.position.x, k.z - cam.position.z);
    _tv.set(k.x, k.y + 1.7, k.z).project(cam);
    const show = d < 45 && _tv.z < 1 && Math.abs(_tv.x) < 1.05 && Math.abs(_tv.y) < 1.05;
    if (!show) { if (el) el.hidden = true; continue; }
    if (!el) { el = document.createElement("div"); el.className = "v-tag"; el.textContent = q.name; el.style.setProperty("--c", q.color); p.view.appendChild(el); tags.set(q, el); }
    el.hidden = false; el.style.transform = `translate(${((_tv.x + 1) / 2 * r.w).toFixed(1)}px, ${((1 - _tv.y) / 2 * r.h).toFixed(1)}px) translate(-50%, -100%)`;
    el.style.opacity = (1 - Math.max(0, (d - 30) / 15)).toFixed(2);
  }
}
function honorCam(p, dt) {
  const k = p.kart, cam = p.cam; p.honA = (p.honA ?? k.yaw + Math.PI) + dt * 0.55;
  const want = new THREE.Vector3(k.x + Math.cos(p.honA) * 7.5, k.y + 2.8, k.z + Math.sin(p.honA) * 7.5);
  { const T = R.T, i = k.idx, lat = lateral(T, i, want.x, want.z), d = lat - Math.max(-T.hw[i], Math.min(T.hw[i], lat)); want.x += T.tz[i] * d; want.z -= T.tx[i] * d; }   // sin salirse de la pista: fuera hay gradas y casas
  cam.position.lerp(want, 1 - Math.exp(-dt * 3)); cam.lookAt(k.x, k.y + 1.0, k.z);
  if (Math.abs(cam.fov - 55) > 0.1) { cam.fov += (55 - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
}

// ── Las estadísticas de la familia (cada persona: carreras, victorias, podios, medallas y su circuito favorito) ──
function statsAdd(c, ord) {
  if (!c.custom || R.tut || c.id === "practice") return;
  DB.stats = DB.stats || {};
  const multi = ord.length > 1;
  ord.forEach((p, i) => {
    const k = whoKey(p), s = DB.stats[k] = DB.stats[k] || { n: "", c: "", races: 0, wins: 0, pods: 0, m: [0, 0, 0, 0, 0], fav: {} };
    s.n = whoName(p); s.c = p.color; s.races++;
    if (multi && p.fin && i === 0) s.wins++;
    if (multi && p.fin && i < 3) s.pods++;
    if (p.medal) s.m[p.medal]++;
    s.fav[c.id] = (s.fav[c.id] || 0) + 1;
  });
}
$("btStats").onclick = () => openHall("rec");

// ── Bucle ──
let lastCount = -1;
function frame(now) {
  if (!R) return;
  R.raf = requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - R.last) / 1000)); R.last = Math.max(R.last, now);
  const c0 = performance.now();
  if (!R.paused) (R.pod ? podStep : R.replay ? replayStep : step)(dt, now / 1000);
  if (!R) return;   // al acabar la vuelta récord la carrera se cierra dentro del propio paso: ya no hay nada que dibujar
  draw();
  R.ms = (R.ms || 0) * 0.95 + (performance.now() - c0) * 0.05;   // tiempo de CPU por fotograma (pruebas)
  autoRes(now);
}
/** Resolución automática: si el juego baja de ~30 fps, menos píxeles; si va sobrado, vuelve poco a poco a la de partida.
 *  El lienzo NO cambia de tamaño en carrera (cambiarlo lo borra: salían fotogramas en negro): lo que encoge es la textura en
 *  la que se dibuja (R.scale), y se estira al presentarla. Tras una subida que no aguanta, espera cada vez más antes de otra. */
function autoRes(now) {
  if (document.hidden || R.paused) { R.fPrev = null; return; }
  if (R.fPrev != null) R.fi = (R.fi || 16) * 0.92 + Math.min(200, now - R.fPrev) * 0.08;
  R.fPrev = now;
  if (!R.fi || now - (R.resT || 0) < 1500) return;
  R.resT = now;
  const base = R.prBase || 1, lo = Math.min(1, 0.6 / base), sc = R.scale || 1, pr = base * sc;
  if (R.fi > 34 && sc > lo) { if (R.upAt && now - R.upAt < 6000) R.upWait = Math.min(120000, (R.upWait || 5000) * 2); R.scale = Math.max(lo, sc - 0.1); R.downAt = now; }
  else if (R.fi < 21 && sc < 1 && now - (R.downAt || 0) > (R.upWait || 5000)) { R.scale = Math.min(1, sc + 0.05); R.upAt = now; }
  // modo rendimiento: si aun con menos píxeles sigue por debajo de 30 fps unos segundos, quita detalle donde menos se nota
  // (1: el decorado animado lejano; 2: la vida y los efectos de ambiente; 3: el detalle pequeño se ve menos lejos). Nunca vuelve atrás en la carrera
  R.slowT = R.fi > 34 && pr <= 0.65 ? (R.slowT || 0) + 1 : 0;
  if (R.slowT >= 3 && (R.perfLv || 0) < 3) { R.slowT = 0; perfLevel((R.perfLv || 0) + 1); }
}
function perfLevel(lv) {
  R.perfLv = lv; const g = R.world.group;
  if (lv >= 1) { const m = g.getObjectByName("more"); if (m) m.visible = false; }
  if (lv >= 2) { const l = g.getObjectByName("live"); if (l) l.traverse(o => { if (o.isPoints || (o.isInstancedMesh && !o.frustumCulled)) o.visible = false; }); g.traverse(o => { if (o.name === "sunRays" || o.name === "foam") o.visible = false; }); }
  if (lv >= 3 && R.world.small) { for (const s of R.world.small) s.d *= 0.6; if (R.world.flocks) R.world.flocks.k *= 0.6; }
  console.info("Offlined Karts: modo rendimiento", lv);
}
/** La física, a pasos fijos: los mismos en cualquier equipo. El cruce de la línea se calcula dentro del paso, con decimales: el
 *  tiempo es el del instante exacto, no el del fotograma, y si dos llegan casi a la vez gana quien la cruzó antes */
function physics(dt) {
  R.acc += dt; for (const p of R.racers) p.bump = 0;
  const N = Math.floor(R.acc / TICK + 1e-6);
  for (let q = 0; q < N; q++) {
    R.acc = Math.max(0, R.acc - TICK); keysUntil(R.last - R.acc * 1000, q === N - 1);
    const run = R.phase === "run", t0 = R.t, line = [];
    if (run) R.t = ++R.n * TICK;
    for (const p of R.racers) {
      const k = p.kart; let inp = racerInput(p);
      p.off = inp.off; p.gas = inp.throttle || 0;
      if (R.phase === "count") inp = { steer: inp.steer, throttle: 0, brake: 0, drift: false, back: inp.back };
      if (p.fin || R.phase === "done") inp = { steer: 0, throttle: 0, brake: 0.5, drift: false };
      k.real(); const d0 = k.distP();
      p.bump = Math.max(p.bump, k.tick(inp).bump); p.inp = inp;
      if (!run || p.fin) continue;
      const d1 = k.distP(), at = d => t0 + TICK * Math.max(0, Math.min(1, (d - d0) / Math.max(1e-6, d1 - d0)));
      while (p.sp && d1 >= p.sp.next) splitHit(p, at(p.sp.next));
      if (R.c.loop && p.lap < R.c.laps && d1 >= p.lap * R.T.len) nextLap(p, at(p.lap * R.T.len));
      if (d1 >= R.total) line.push([at(R.total), p]);
      else if (R.gRec && R.n % 12 === 0) (p.gBuf = p.gBuf || []).push(+(R.t - (p.lapT0 || 0)).toFixed(2), +k.x.toFixed(2), +k.y.toFixed(2), +k.z.toFixed(2), +k.yaw.toFixed(3));
    }
    for (const [tx, p] of line.sort((a, b) => a[0] - b[0])) arrive(p, tx);
  }
  for (const p of R.racers) p.kart.show(R.acc / TICK);
}
function nextLap(p, tx) {
  p.lap++; audio.lap(); lapSplit(p, tx);
  if (p.lap === R.c.laps) { say(p, T("lastLap"), 2.4); p.hud.msg.classList.add("last"); if (!R.fwLast) { R.fwLast = true; R.fwShow = 6; speak(T("lastLap")); audio.cheer(0.7); } } else if (p.newsAt !== R.t) say(p, T("lapOf", { a: p.lap, b: R.c.laps }), 1.4);
  if (p.src === "phone" && net) net.send({ t: "ev", id: p.id, k: "lap" });
}
function step(dt, time) {
  R.frame++;
  if (R.tick) R.tick(time, dt, R.racers.map(p => p.kart));
  WIND.value = time;
  if (R.phase === "count") {
    if (R.intro > 0) { R.intro -= dt; if (R.intro <= 0) introEnd(); }
    else R.count -= dt;
    const n = Math.ceil(R.count - 0.6);
    if (!(R.intro > 0) && n !== lastCount) {
      lastCount = n;
      const el = $("hudCount"), lt = $("hudLights"), lamps = [...lt.children], sl = R.world.startLights || (() => { });
      const light = st => { lamps.forEach((l, k) => l.classList.toggle("on", st === "go" ? k === 3 : typeof st === "number" && k < st)); sl(st); };
      if (n >= 1 && n <= 3) { el.hidden = false; lt.hidden = R.racers.length === 1; el.classList.remove("go"); el.textContent = n; el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; light(4 - n); audio.beep(false); }
      else if (n <= 0) {
        el.classList.add("go"); el.textContent = T("go1"); speak(T("go1")); audio.cheer(0.8); el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; light("go"); audio.beep(true); R.phase = "run"; R.acc = 0;
        const r0 = R; const run = R.run, same = () => R === r0 && R.run === run; setTimeout(() => { if (!R || same()) { el.hidden = true; lt.hidden = true; } }, 1100); setTimeout(() => { if (same()) sl(null); }, 4000);
      }
    }
  }
  physics(dt);
  let bumpAny = 0, vSum = 0, thr = 0, drifting = false, boosting = false;
  for (const p of R.racers) {
    const k = p.kart;
    const inp = p.inp || {}, bump = p.bump || 0;
    if (bump > 0.15) { bumpAny = Math.max(bumpAny, bump); if (p.src === "phone" && net) net.send({ t: "ev", id: p.id, k: "bump" }); }
    // los pianos: un zumbido corto en el móvil mientras los pisa (a ritmo, no en cada fotograma)
    p.curbT = (p.curbT || 0) - dt;
    if (k.curb && Math.abs(k.v) > 6 && p.curbT <= 0 && p.src === "phone" && net) { net.send({ t: "ev", id: p.id, k: "curb" }); p.curbT = 0.16; }
    k.pose(dt, time);
    if (R.phase === "run" && !p.fin) achTrack(p, k, dt);
    if ((k.land || 0) > (p.landPrev || 0) + 0.01 && R.racers.length <= 4) audio.land(0.45 + 0.55 * (k.thudL || 0));   // el golpe al aterrizar
    p.landPrev = k.land || 0;
    if (p.fin) honorCam(p, dt); else if (!R.cine) p.chase.update(dt, k, inp.back ? Math.PI : 0);
    vSum += Math.abs(k.v); thr = Math.max(thr, inp.throttle || 0); drifting = drifting || !!k.drift; boosting = boosting || k.boost > 0;
  }
  if (R.cine) { R.cine.set(INTRO_T - R.intro, dt); $("scRace").classList.toggle("cine", R.cine.full); if (!R.cine.full) $("hudIntro").hidden = true; }   // con las vistas ya puestas, el rótulo estorba
  R.fx.tick(dt, time); fireworks(dt); R.skids.tick(R.racers);
  if (R.phase === "run") { if (R.tut) tutStep(dt); lapGhost(); }
  if (bumpAny > 0) audio.bump(bumpAny);
  if (boosting && !R.boosting) audio.boost();
  R.boosting = boosting;
  audio.engine(vSum / R.racers.length, R.phase === "run" ? thr : R.phase === "count" && !R.cine ? Math.max(0, ...R.racers.map(p => p.gas || 0)) : 0, drifting, boosting);   // en la parrilla se puede acelerar en vacío
  { let c = 0, cv = 0; for (const p of R.racers) if (p.kart.curb && !p.kart.air && !p.fin) { const v = Math.abs(p.kart.v) / KP.vmax; if (v > 0.1) { c = 1; cv = Math.max(cv, v); } } audio.curb(R.phase === "run" ? c / Math.sqrt(R.racers.length) : 0, cv); }   // los pianos
  { const L = R.T.len; let f = 0; for (const p of R.racers) { const s0 = R.T.loop ? ((p.kart.dist % L) + L) % L : Math.max(0, p.kart.dist); f = Math.max(f, 1 - Math.min(s0, Math.abs((R.T.loop ? L : R.total) - s0)) / 140); } audio.crowdNear(R.phase === "count" ? 0.6 : f); }   // la grada, cerca de la meta
  // el chirrido de las ruedas: derrape, patinazo o frenazo fuerte; y un chirrido corto al volver cruzado al asfalto
  let sq = 0, sp = 1, sv = 0;
  for (const p of R.racers) {
    const k = p.kart, v = Math.abs(k.v); if (k.air || v < 7) { p.offPrev = false; continue; }
    const off = Math.abs(k.lat || 0) > R.T.hw[k.idx] + 0.35;
    let l = 0;
    if (!off) {
      if (k.drift) l = 0.2 + 0.45 * k.sl + 0.35 * Math.min(1, (k.dAng || 0) / 0.45);   // se apaga al volver a agarrar: se oye cuándo
      l = Math.max(l, Math.min(1, (Math.abs(k.slip) - 0.12) * 3.2));
      if (k.braking && v > 20) l = Math.max(l, 0.35);
      if (p.offPrev && (Math.abs(k.slip) > 0.06 || v > 14)) audio.screech(Math.min(1, v / 35));
    }
    p.offPrev = off;
    if (l > sq) { sq = l; sv = Math.min(1, v / KP.vmax); sp = 0.82 + sv * 0.24 + (k.drift ? 0.16 * Math.min(1, (k.dAng || 0) / 0.5) : 0); }   // más agudo cuanto más deprisa y más cruzado
  }
  audio.squeal(R.phase === "done" ? 0 : sq * Math.min(1, 1.2 / Math.sqrt(R.racers.length)) * (R.racers.length > 1 ? 1.4 : 1), sp, sv);
  { let sc = 0; for (const p of R.racers) if (p.kart.scrapeT > 0) sc = Math.max(sc, Math.min(1, Math.hypot(p.kart.vx, p.kart.vz) / 30)); audio.scrape(R.phase === "done" ? 0 : sc); }   // el roce con la valla
  if (R.phase === "run") {
    if (R.firstFin !== null && (R.racers.every(p => p.fin) || R.t - R.firstFin > FINISH_WAIT)) endRace();
  }
  // puestos: los que han llegado, por orden de llegada; los demás, por lo que llevan recorrido
  const ord = [...R.racers].sort((a, b) => (a.fin && b.fin ? a.place - b.place : a.fin ? -1 : b.fin ? 1 : b.kart.dist - a.kart.dist));
  ord.forEach((p, i) => (p.pos = i + 1));
  if (R.phase === "run" && R.racers.length > 1 && R.t > 4 && !ord[0].fin) {
    if (R.leader && R.leader !== ord[0].id && R.t - (R.leadT || 0) > 6) { R.leadT = R.t; speak(T("anLead", { a: ord[0].name })); audio.cheer(0.45, 1.6); }
    R.leader = ord[0].id;
  }
  // marcadores (cada 2 fotogramas basta)
  if (R.frame % 2 === 0) {
    $("hudTime").textContent = fmtTime(R.racers.length === 1 && R.racers[0].fin ? R.racers[0].time : R.t, true);
    for (const p of R.racers) {
      const h = p.hud, k = p.kart;
      if (h.lastPos !== p.pos) {   // el puesto, grande y del color de la medalla; da un saltito al cambiar
        h.pos.innerHTML = p.pos + "<sup>º</sup><small>/" + R.racers.length + "</small>"; h.pos.className = "v-pos" + (p.pos <= 3 && R.racers.length > 1 ? " p" + p.pos : "");
        if (h.lastPos) { h.pos.classList.add("bump"); setTimeout(() => h.pos.classList.remove("bump"), 160); }
        h.lastPos = p.pos;
      }
      { const ls = R.c.custom && R.c.laps === 1 ? "" : R.c.loop ? `<small>${esc(T("lap"))}</small><b>${Math.min(p.lap, R.c.laps)}</b><i>/${R.c.laps}</i>` : `<b>${fmtKm(Math.max(0, Math.min(R.total, k.dist)))}</b><i>/ ${fmtKm(R.total)} km</i>`;
        if (ls !== h.lapS) { h.lapS = ls; h.lap.innerHTML = ls; h.lap.classList.toggle("last", !!R.c.loop && R.c.laps > 1 && p.lap >= R.c.laps); } }
      // al entrar en una zona con nombre, el nombre sale un momento
      if (R.world.zoneAt) {
        const z = R.world.zoneAt[k.idx];
        if (z !== p.zoneI) {
          const first = p.zoneI === undefined; p.zoneI = z;
          if (!first && z >= 0 && R.phase === "run" && !p.fin) { const e = h.zone; e.textContent = R.world.zoneNames[z]; e.hidden = false; e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; clearTimeout(e._t); e._t = setTimeout(() => (e.hidden = true), 2600); }
        }
      }
      const kmh = Math.abs(k.v) * 3.6;
      h.spd.textContent = Math.round(kmh);
      h.gauge.style.strokeDasharray = `${(Math.min(1, kmh / 215) * 188.5).toFixed(1)} 251.3`;
      h.spdBox.classList.toggle("fast", k.boost > 0 || kmh > 180);
      if (k.gear !== h.g) { h.g = k.gear; h.gear.textContent = k.gear; }
      if (h.speed) { h.speed.classList.toggle("on", k.boost > 0 || kmh > 165); h.speed.classList.toggle("boost", k.boost > 0); }   // líneas de velocidad
      // ¿alguien a menos de un segundo detrás?
      let ch = null, gap = 1e9;
      if (R.racers.length > 1 && !p.fin && R.phase === "run") for (const q of R.racers) { if (q === p || q.fin) continue; const d = k.dist - q.kart.dist; if (d > 0 && d < gap) { gap = d; ch = q; } }
      const secs = ch ? gap / Math.max(8, Math.abs(ch.kart.v)) : 9;
      if (secs < 1) { h.behind.hidden = false; h.behind.firstChild.style.background = ch.color; h.behind.lastChild.textContent = `${ch.name} +${secs.toFixed(1).replace(".", LANG === "en" || LANG === "zh" || LANG === "hi" ? "." : ",")} s`; }
      else h.behind.hidden = true;
      h.prog.style.width = Math.max(0, Math.min(100, k.dist / R.total * 100)) + "%";
      if (R.racers.length > 1) R.racers.forEach((q, j) => { if (q === p) return; let u = h.dots[j]; if (!u) { u = h.dots[j] = document.createElement("u"); u.style.background = q.color; h.prog.parentNode.appendChild(u); } u.style.left = Math.max(0, Math.min(100, q.kart.dist / R.total * 100)).toFixed(2) + "%"; });
      h.off.hidden = !p.off; h.off.textContent = T("off");
      if (k.wrong > 1.2 && R.phase === "run" && !p.fin) say(p, T("wrong"), 0.3);
      if (h.msgT > 0) { h.msgT -= dt * 2; if (h.msgT <= 0) { h.msg.hidden = true; h.msg.classList.remove("last"); } }
    }
    drawMini();
  }
  // a los móviles: su puesto y su vuelta (unas 8 veces por segundo)
  if (net && (R.sendT -= dt) <= 0) {
    R.sendT = 0.12;
    const per = {};
    for (const p of R.racers) if (p.src === "phone")
      per[p.id] = { pos: p.pos, lap: p.lap, laps: R.c.loop ? R.c.laps : 1, km: R.c.custom ? `${Math.round(Math.max(0, Math.min(1, p.kart.dist / R.total)) * 100)} %` : `${fmtKm(Math.max(0, Math.min(R.total, p.kart.dist)))} / ${fmtKm(R.total)} km`, fin: p.fin, wrong: p.kart.wrong > 1.2 };
    net.send({ t: "st", g: { count: R.phase === "count" ? Math.max(0, Math.ceil(R.count - 0.6)) : R.t < 1 && R.phase === "run" ? 0 : -1 }, p: per });
  }
}
// ── Tutorial (pista de prácticas, ~30 s; se puede saltar en cualquier momento) ──
let TUT = null;
// la vuelta récord que se quiere ver (▶ en el Salón de la fama)
let WATCH = null;
function startTutorial(next) {
  TUT = { next, step: 0, hold: 0 };
  startRace({ id: "practice", custom: true, loop: true, laps: 1, name: T("practice"), desc: "" }, soloRacers());
}
const TUT_K = ["tutGas", "tutSteer", "tutDrift", "tutLap", "tutDone"];
function tutShow() { const s = R.tut.step; $("tutTx").textContent = T(TUT_K[s]); [...$("tutDots").children].forEach((d, i) => d.classList.toggle("on", i < s)); }
function tutStep(dt) {
  const tu = R.tut, p = R.racers[0], k = p.kart, inp = racerInput(p);
  const ok = tu.step === 0 ? Math.abs(k.v) > 8 : tu.step === 1 ? Math.abs(inp.steer) > 0.5 && Math.abs(k.v) > 5 : tu.step === 2 ? Math.abs(k.drift) > 0.25 : false;
  tu.hold = ok ? tu.hold + dt : Math.max(0, tu.hold - dt * 0.5);
  if (tu.step < 3 && tu.hold > (tu.step === 2 ? 0.35 : 0.7)) { tu.step++; tu.hold = 0; audio.lap(); tutShow(); }
}
function endTutorial() {
  if (!R || !R.tut) return;
  const next = R.tut.next; DB.tutDone = true; saveDB();
  $("hudTut").hidden = true; stopRace(); next();
}
$("btTutSkip").onclick = endTutorial;

// ── El fantasma de tu mejor vuelta: cada vuelta se graba en physics() (10 veces por segundo) y se guarda la más rápida ──
function lapGhost() {
  const G = R.ghost; if (!G) return;
  // el fantasma sigue la vuelta del que va delante (con un solo jugador, la tuya)
  const lead = R.racers.reduce((a, b) => (b.kart.dist > a.kart.dist ? b : a)), tt = R.t - (lead.lapT0 || 0);
  if (G.lap0 !== (lead.lapT0 || 0)) { G.lap0 = lead.lapT0 || 0; G.i = 0; }
  const d = G.d; if (tt > G.t || d.length < 10) { G.m.visible = false; return; }
  while (G.i < d.length / 5 - 2 && d[(G.i + 1) * 5] < tt) G.i++;
  while (G.i > 0 && d[G.i * 5] > tt) G.i--;
  const a = G.i * 5, b = a + 5, f = Math.max(0, Math.min(1, (tt - d[a]) / Math.max(1e-3, d[b] - d[a])));
  let dy = d[b + 4] - d[a + 4]; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  G.m.position.set(d[a + 1] + (d[b + 1] - d[a + 1]) * f, d[a + 2] + (d[b + 2] - d[a + 2]) * f, d[a + 3] + (d[b + 3] - d[a + 3]) * f);
  G.m.rotation.set(0, -(d[a + 4] + dy * f), 0); G.m.visible = true;
}

/** Fuegos artificiales sobre la recta de meta (en la última vuelta y al llegar el primero) */
function fireworks(dt) {
  if (R.fwShow > 0) {
    R.fwShow -= dt; R.fwT -= dt;
    if (R.fwT <= 0) {
      R.fwT = 0.3 + Math.random() * 0.5;
      const T = R.T, i = (Math.floor(Math.random() * 30) + (T.loop ? T.n - 15 : T.finishIdx - 15) + T.n) % T.n, sg = Math.random() < 0.5 ? 1 : -1, off = sg * (T.hw[i] + 22 + Math.random() * 25);
      R.fw.launch(T.x[i] - T.tz[i] * off, T.y[i] + 2, T.z[i] + T.tx[i] * off, 35 + Math.random() * 25);
    }
  }
  if (!R.fw.onBoom) R.fw.onBoom = () => audio.boom(0.55 + Math.random() * 0.45);
  R.fw.tick(dt);
}
function say(p, txt, secs) { const h = p.hud; h.msg.textContent = txt; h.msg.hidden = false; h.msgT = secs; }
function arrive(p, tx) {
  if (R.tut) { p.fin = true; R.tut.step = 4; tutShow(); audio.finish(); setTimeout(() => { if (R && R.tut) endTutorial(); }, 1400); return; }
  if (R.c.custom) lapSplit(p, tx);
  p.fin = true; p.time = tx; p.place = ++R.order;
  if (R.firstFin === null) { R.firstFin = tx; R.fwShow = 9; }
  audio.finish(); audio.cheer(p.place === 1 ? 1 : 0.5);
  if (p.place === 1) speak(R.racers.length > 1 ? T("anWin", { a: p.name }) : T("finish"));
  { const T = R.T, i = T.loop ? 0 : T.finishIdx; R.fx.burst(T.x[i], T.y[i] + 6.5, T.z[i], p.place === 1 ? 240 : 90, 10, (T.hw[i] || 6) * 1.6); }
  say(p, R.racers.length > 1 ? `${p.place}º · ${fmtTime(p.time, true)}` : T("finish"), 999);
  if (R.racers.length === 1) endRace();
}
function endRace() {
  if (R.phase === "done") return;
  R.phase = "done";
  const c = R.c, ord = [...R.racers].sort((a, b) => (a.fin && b.fin ? a.place - b.place : a.fin ? -1 : b.fin ? 1 : b.kart.dist - a.kart.dist));
  const best = ord.find(p => p.fin);
  let rec = false;
  // el récord del circuito es el mejor tiempo del podio (se apunta al llegar, en lapSplit)
  let famRec = null;
  if (c.custom) { famRec = ord.find(p => p.fin && p.newRec) || null; rec = !!famRec; }
  else if (best && best.time > 0 && (!(bestOf(c) > 0) || best.time < bestOf(c))) { c.best = +best.time.toFixed(2); rec = true; saveDB(); }
  for (const p of ord) p.medal = c.custom && c.id !== "practice" ? medalOf(DB, c.id, whoKey(p)) : 0;
  if (c.custom) { statsAdd(c, ord); saveDB(); }
  if (c.custom && c.id !== "practice" && !R.watch) {   // logros de la carrera
    const w = ord[0];
    if (R.racers.length > 1 && w && w.fin) { achGet(w, "win"); if (R.racers.length >= 3 && R.racers.indexOf(w) === R.racers.length - 1) achGet(w, "comeback"); }
    for (const p of ord) { medalAch(p); const st = (DB.stats || {})[whoKey(p)]; if (st && st.races >= 50) achGet(p, "races50"); if (st && OWN.every(o => st.fav[o.id])) achGet(p, "explorer"); }
  }
  champAdd(ord);
  if (net) {
    const res = {}; ord.forEach((p, i) => { res[p.id] = { pos: p.fin ? i + 1 : 0, time: p.fin ? fmtTime(p.time, true) : null, medal: p.medal ? 4 - p.medal : 0 }; });   // el móvil: 3 oro, 2 plata, 1 bronce
    if (CH) { const ks = champOrder(); ord.forEach(p => { const k = whoKey(p); res[p.id].champ = { pts: CH.pts[k] || 0, pos: ks.indexOf(k) + 1, i: CH.i + 1, n: CH.cup.list.length }; }); }
    net.phase("results", { res });
  }
  const r0 = R, run = R.run;
  setTimeout(() => {
    if (R !== r0 || R.run !== run) return;   // ya se ha vuelto a salir
    audio.stopEngine();
    R.famRec = famRec;
    showResults(c, ord, rec);
  }, 1500);
}
/** La ceremonia del podio, en la meta del circuito y a pantalla completa (sin nadie que llegue a la meta, no hay) */
function podStop() { if (R && R.pod) { R.pod.dispose(); R.pod = null; } $("scRace").classList.remove("podium"); $("ovResult").classList.remove("pod"); }
function podStart(top) {
  podStop(); if (!R || !top.length) return;
  try {
    R.scale = 1; R.fi = 16; R.resT = performance.now() + 1500;   // una sola vista: a toda resolución
    R.pod = new Podium(R, top); R.pod.onWin = () => audio.cheer(1, 3);
    for (const p of R.racers) p.kart.mesh.visible = false; if (R.ghost) R.ghost.m.visible = false;
    $("scRace").classList.add("podium"); $("ovResult").classList.add("pod"); if (top.length > 1) R.fwShow = Math.max(R.fwShow, 8); podPanel();
  } catch (e) { console.warn("podio", e); podStop(); }
}
/** Dónde está el panel de resultados: la cámara deja al podio en el hueco libre */
function podPanel() { if (!R || !R.pod) return; const c = $("ovResult").querySelector(".rc-card"); R.pod.panel = { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }; }
function podStep(dt, time) {
  if (!((R.podF = (R.podF || 0) + 1) % 20)) podPanel();
  R.pod.tick(dt); if (R.tick) R.tick(time, dt, []); WIND.value = time; R.fx.tick(dt, time); fireworks(dt);
}
/** En los resultados: tu medalla en el podio del circuito y a cuánto estás de la siguiente */
function podiumLine(c, p) {
  if (!c.custom || c.id === "practice") return "";
  const L = lapList(DB, c.id), i = L.findIndex(r => r.k === whoKey(p)), mine = i >= 0 ? L[i].t : p.bestLap;
  let tx = i >= 0 && i < 3 ? T("yourMedal", { m: medName(i + 1) }) : "";
  const ti = i < 0 ? Math.min(L.length, 3) - 1 : Math.min(i, 3) - 1, tg = ti >= 0 && ti !== i ? L[ti] : null;
  if (tg && isFinite(mine)) tx += (tx ? " · " : "") + T("toNext", { t: (mine - tg.t).toFixed(3), m: medName(ti + 1), a: tg.n });
  return tx;
}
function showResults(c, ord, rec) {
  {
    if (!R) return;
    R.replay = null; $("hudReplay").hidden = true; $("scRace").classList.remove("replaying");
    const solo = R.racers.length === 1;
    const top = ord.filter(p => p.fin).slice(0, 3);
    $("resSolo").hidden = !solo; $("resTable").hidden = solo;
    if (solo) {
      const p = R.racers[0];
      $("resTime").textContent = p.fin ? fmtTime(p.time, true) : T("dnf");
      $("resBest").textContent = (R.famRec ? "" : rec ? T("newBest") : bestOf(c) > 0 ? T("best") + ": " + fmtTime(bestOf(c), true) : "") + (p.bestLap && isFinite(p.bestLap) && c.laps > 1 ? ` · ${T("bestLapL")}: ${fmtTime(p.bestLap, true)}` : "");
      // la medalla y la siguiente
      $("resMedal").textContent = podiumLine(c, p);
    } else {
      const t0 = ord[0] && ord[0].fin ? ord[0].time : null, dec = LANG === "en" || LANG === "zh" || LANG === "hi" ? "." : ",";
      $("resTable").innerHTML = ord.map((p, i) => `<tr class="${p.fin && i < 3 ? "p" + (i + 1) : ""}" style="--k:${i};--pc:${esc(p.color)}"><td>${p.fin ? i + 1 + "º" : "–"}</td><td><i style="background:${esc(p.color)}"></i>${esc(p.name)} ${MED[p.medal || 0] || ""}</td><td class="gap">${p.fin && i > 0 && t0 != null ? "+" + (p.time - t0).toFixed(3).replace(".", dec) : ""}</td><td>${p.fin ? fmtTime(p.time, true) : esc(T("dnf"))}</td></tr>`).join("")
        + (rec && !R.famRec ? `<tr><td colspan="3" class="rc-subtle">${esc(T("newBest"))}</td></tr>` : "");
    }
    {   // los tramos: solo, tu tabla y el plano; varios, los de todos
      const box = $("resSec"), cv = box.lastElementChild, p = R.racers[0], h = solo ? (p.fin ? tableHTML(p.sp) : "") : raceTable(ord.filter(q => q.fin), esc);
      box.hidden = !h; box.firstElementChild.innerHTML = h; cv.hidden = !solo; if (h && solo) drawPlan(cv, R.T, p.sp);
    }
    $("resVotes").hidden = !R.voteTx; $("resVotes").textContent = R.voteTx || "";
    $("resFam").hidden = !R.famRec; if (R.famRec) $("resFam").textContent = `👪 ${T("famBest")} ${R.famRec.name} · ${fmtTime(R.famRec.time, true)}`;
    $("btMenu").textContent = inRoom() ? T("lobbyBack") : T("menu");
    $("txRes").textContent = T("resTitle"); $("btAgain").textContent = T("again"); $("btOther").textContent = T("otherCircuit");
    $("resChamp").hidden = !CH;
    if (CH) {   // en el campeonato: la clasificación con los puntos de esta carrera
      $("resChamp").textContent = `🏆 ${T("cup_" + CH.cup.id)} · ${T("champRace", { a: CH.i + 1, b: CH.cup.list.length })}`;
      $("resTable").hidden = false; $("resTable").innerHTML = champTable(R.champGain);
      $("btAgain").textContent = CH.i < CH.cup.list.length - 1 ? T("champNext") : T("champFinalBtn"); $("btOther").textContent = T("champQuit");
    }
    $("ovResult").hidden = false; podStart(top);
    againIfReady();
  }
}

// ── Ver una vuelta récord del Salón de la fama, con cámaras de televisión junto a la pista (al acabar una carrera no hay repetición) ──
/** ▶ La vuelta récord: su fantasma pasa a la repetición, con las cámaras de televisión, de principio a fin */
function watchLap() {
  const G = ((DB.lapGhost || {})[R.c.id] || {})[R.watch.k]; if (!G || G.d.length < 60) return false;
  const d = G.d, rc = R.rec, n = d.length / 5, p = R.racers[0]; let dist = 0;
  for (let q = 0; q < n; q++) {
    const a = q * 5, step = q ? Math.hypot(d[a + 1] - d[a - 4], d[a + 3] - d[a - 2]) : 0; dist += step;
    rc.t.push(d[a]); rc.k[0].push(d[a + 1], d[a + 2], d[a + 3], d[a + 4], 0, 0, q ? step / Math.max(1e-3, d[a] - d[a - 5]) : 0, 0, 0, 0, dist);
  }
  R.total = dist; R.recFirst = d[(n - 1) * 5]; R.intro = 0; $("hudIntro").hidden = true; R.phase = "done"; p.fin = true;
  for (const q of R.racers) q.hud.msg.hidden = true;
  { const i = lapList(DB, R.c.id).findIndex(r => r.k === R.watch.k), hi = $("hudIntro");   // el rótulo: quién, su medalla y su tiempo
    hi.querySelector("b").textContent = `${MED[i + 1] || "⏱"} ${p.name} · ${fmtTime(G.t, true)}`; hi.querySelector("span").textContent = R.c.name; hi.querySelector("small").textContent = T("bestLapT"); hi.hidden = false; }
  const back = () => { const id = R.c.id; $("hudIntro").hidden = true; stopRace(); show("scHome"); renderHome(); openHall("rec", id); };
  return startReplay([p], back, true);
}
function startReplay(ord, done, full = false) {
  const rc = R.rec, win = ord.find(p => p.fin);
  if (!win || R.recFirst == null || rc.t.length < 60) return false;
  const T = R.T, hA = R.world.heightAt || (() => -1e9);
  // puestos de cámara: cada ~70 m, a un lado y a otro, en alto
  const spots = []; let last = -1e9, sg = 1;
  for (let i = 0; i < T.n; i++) {
    if (T.s[i] - last < 70) continue; last = T.s[i]; sg = -sg;
    const off = sg * (T.hw[i] + (T.edge ? T.edge[i] : 2) + 7), x = T.x[i] - T.tz[i] * off, z = T.z[i] + T.tx[i] * off;
    spots.push({ s: T.s[i], x, z, y: Math.max(T.y[i] + 4.5, hA(x, z) + 2.5) });
  }
  const cam = new THREE.PerspectiveCamera(30, R.W / R.H, R.racers[0].cam.near, R.racers[0].cam.far);
  const t1 = Math.min(rc.t[rc.t.length - 1], R.recFirst + 3), t0 = full ? rc.t[0] : Math.max(rc.t[0], R.recFirst - 13);
  R.replay = { t: t0, t0, t1, cur: 0, cam, focus: R.racers.find(p => p === win) || win, fi: R.racers.indexOf(win), spots, shot: null, shotT: 0, nShot: 0, look: new THREE.Vector3(), done };
  $("hudReplay").hidden = false; $("scRace").classList.add("replaying"); $("hudCount").hidden = true;
  for (const p of R.racers) p.hud.msg.hidden = true;
  return true;
}
function endReplay() { if (R && R.replay) { const d = R.replay.done; R.replay = null; d(); } }
$("btSkip").onclick = endReplay;
function replayStep(dt, time) {
  const P = R.replay, rc = R.rec, T = R.T;
  // a cámara lenta justo al cruzar la meta
  const slow = Math.abs(P.t - R.recFirst) < 1.2 ? 0.4 : 1;
  P.t += dt * slow;
  if (P.t >= P.t1) return endReplay();
  while (P.cur < rc.t.length - 2 && rc.t[P.cur + 1] < P.t) P.cur++;
  const a = P.cur, b = a + 1, f = Math.max(0, Math.min(1, (P.t - rc.t[a]) / Math.max(1e-4, rc.t[b] - rc.t[a])));
  R.racers.forEach((p, i) => {
    const K_ = rc.k[i], A = a * 11, B = b * 11, k = p.kart, L = q => K_[A + q] + (K_[B + q] - K_[A + q]) * f;
    if (K_.length <= B) return;
    let dy = K_[B + 3] - K_[A + 3]; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    k.x = L(0); k.y = L(1); k.z = L(2); k.yaw = K_[A + 3] + dy * f; k.pitch = L(4); k.steer = L(5); k.v = L(6); k.drift = L(7); k.roll = L(8); k.boost = K_[A + 9]; k.dist = L(10);
    k.hop = 0; k.land = 0; k.curb = false; k.onWalk = false;
    k.pose(dt * slow, time);
  });
  if (R.tick) R.tick(time, dt, R.racers.map(p => p.kart));
  WIND.value = time;
  R.fx.tick(dt * slow, time); fireworks(dt * slow);
  if (P.t >= R.recFirst && !P.boom) { R.fwShow = 5; P.boom = true; const i = T.loop ? 0 : T.finishIdx; R.fx.burst(T.x[i], T.y[i] + 6.5, T.z[i], 240, 10, (T.hw[i] || 6) * 1.6); }
  // la cámara: puestos de televisión junto a la pista; a veces, una cámara baja pegada al kart; en la meta, a ras de suelo
  const k = P.focus.kart, sK = T.loop ? ((k.dist % T.len) + T.len) % T.len : k.dist, cam = P.cam;
  const toFin = R.total - k.dist;
  P.shotT -= dt;
  if (toFin < 70 && toFin > -40) {
    if (!P.shot || P.shot.kind !== "fin") {
      const i = T.loop ? 0 : T.finishIdx, off = T.hw[i] + 2.5, back = 9;
      const x = T.x[i] - T.tz[i] * off + T.tx[i] * back, z = T.z[i] + T.tx[i] * off + T.tz[i] * back;
      P.shot = { kind: "fin", x, y: T.y[i] + 1.3, z };
    }
  } else if (!P.shot || P.shotT <= 0 || (P.shot.kind === "tv" && Math.hypot(P.shot.x - k.x, P.shot.z - k.z) > 120)) {
    P.nShot++; P.shotT = 3.2;
    if (P.nShot % 3 === 0) P.shot = { kind: "side", sg: P.nShot % 2 ? 1 : -1 };
    else {
      let best = null, bd = 1e9;
      for (const sp of P.spots) { let ah = sp.s - sK; if (T.loop) ah = ((ah % T.len) + T.len) % T.len; const d = Math.abs(ah - 45); if (ah > 5 && ah < 110 && d < bd) { bd = d; best = sp; } }
      P.shot = best ? { kind: "tv", x: best.x, y: best.y, z: best.z } : { kind: "side", sg: 1 };
    }
    P.look.set(k.x, k.y + 0.8, k.z);
  }
  if (P.shot.kind === "side") {
    const fx = Math.cos(k.yaw), fz = Math.sin(k.yaw), s = P.shot.sg;
    cam.position.set(k.x + fx * 3.2 - fz * 3.4 * s, k.y + 1.0, k.z + fz * 3.2 + fx * 3.4 * s); cam.fov = 58;
    P.look.set(k.x - fx * 0.5, k.y + 0.7, k.z - fz * 0.5);
  } else {
    cam.position.set(P.shot.x, P.shot.y, P.shot.z);
    P.look.lerp(new THREE.Vector3(k.x, k.y + 0.8, k.z), Math.min(1, dt * 8));
    const d = cam.position.distanceTo(P.look);
    cam.fov = Math.max(7, Math.min(P.shot.kind === "fin" ? 60 : 42, 2 * Math.atan(5 / d) * 180 / Math.PI));
  }
  cam.lookAt(P.look); cam.aspect = R.W / R.H; cam.updateProjectionMatrix();
  if (R.world.sun.castShadow) R.world.follow(k.x, k.y, k.z);
}

// ── Arranque ──
(async () => {
  await loadDB();
  // el Salón de la fama y las novedades desde la última vez
  initHall({ DB, OWN, CIRCUITS, CUPS, pcURL, pcBig: (id, w, h) => { const c = OWN.find(x => x.id === id), def = CIRCUITS.find(d => d.id === id); return c && def ? postcard(def, c.name, w, h) : null; },
    onChallenge: (cid, sel) => { if (sel) { DB.rival = sel; saveDB(); syncLaps(); } if (inRoom()) { roomCircuit = cid; LBCUP = null; renderLobby(); return; } const c = OWN.find(x => x.id === cid); if (c) startRace(c, soloRacers()); },
    onWatch: (cid, k) => { const c = OWN.find(x => x.id === cid), r = lapList(DB, cid).find(x => x.k === k); if (!c || !r) return; WATCH = { cid, k }; startRace(c, [{ id: "local", name: r.n, color: r.c, src: "local", look: r.look || { c: r.c, h: "#f6f3ea", n: 1, s: 0 } }]); } });
  // la prueba automática de todos los circuitos (?selftest=1): una tabla con lo que falle
  if (new URLSearchParams(location.search).get("selftest") === "1") {
    const ov = document.createElement("div"); ov.className = "rc-over rc-over-top rc-selftest"; ov.innerHTML = "<div class='rc-card rc-card--wide'><h2>🧪 Prueba de circuitos</h2><table class='rc-res'></table></div>"; document.body.appendChild(ov);
    const tb = ov.querySelector("table");
    import("./rc-selftest.js").then(m => m.selfTest({ buildScenery, renderer, onRow: r => { tb.insertAdjacentHTML("beforeend", `<tr><td>${r.ok ? "✔" : "⚠"}</td><td>${r.id}</td><td>${r.lap ?? ""} s · ${r.hits ?? ""} golpes · aire ${r.air ?? ""} s · ${r.build ?? "–"} ms</td><td>${r.warn || ""}</td></tr>`); } })).then(rows => { window.__selftest = rows; });
  }
  { const t0 = DB.seen || 0, N = newsSince(DB, t0); DB.seen = Date.now(); saveDB(); if (t0 && N.length) newsCard(N); }
  document.body.classList.toggle("big", !!DB.big || TELE);
  audio.setOn(DB.sound !== false);
  if (TELE) { renderHome(); show("scHome"); teleAsk(false); }
  if (!TELE) { renderHome(); if (!$("scHome").hidden) show("scHome"); }   // si ya ha entrado en la sala mientras cargaba, no devolverlo a la portada
  loadShots(CIRCUITS.filter(d => !d.hidden).map(d => d.id), () => { _pc.clear(); if (!$("scSel").hidden) renderSel(true); if (!$("scLobby").hidden && typeof renderLobby === "function") renderLobby(); });
  // pruebas: shot(desde, hacia) dibuja una vista con esa cámara y el mismo estilo que el juego (pausa la carrera)
  const shot = (from, to, fov = 50) => {
    if (!R) return; cancelAnimationFrame(R.raf); R.raf = 0; R.paused = true;
    const cam = R.racers[0].cam.clone(); cam.position.set(...from); cam.lookAt(...to); cam.fov = fov; cam.aspect = R.W / R.H; cam.updateProjectionMatrix();
    const keep = R.rects, kc = R.racers.map(p => p.cam); R.rects = [{ x: 0, y: 0, w: R.W, h: R.H }, ...keep.slice(1)];
    const only = R.racers; R.racers = [{ ...only[0], cam }]; R.world.follow(to[0], to[1], to[2]); draw(); R.racers = only; R.rects = keep; void kc;
    for (const id of ["mini", "hudViews", "hudCount", "hudTop"]) $(id).style.visibility = "hidden";
  };
  window.__rc = { get R() { return R; }, startRace, DB, renderer, get net() { return net; }, openLobby, lobbyRacers, shot, draw };   // pruebas
})();
