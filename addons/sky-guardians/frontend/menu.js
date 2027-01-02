/* ═══════════════════════════════════════════════════════════════════════════
   🧭 Arcade Flow Sky Defender — menús: portada con la ilustración (home.webp), ranking y logros, tu avión (libreas), controles,
   ajustes, pausa y resultados. Estilo ARCADE FLOW (el de Offlined Karts): la ilustración de fondo, cabecera fija con «Volver»,
   paneles oscuros y botones inclinados; principal = gris claro; elegido = gris claro o borde amarillo; foco = amarillo.
   Todo se maneja también con mando y teclado (ver «Navegación con mando y teclado», al final).
   ═══════════════════════════════════════════════════════════════════════════ */
import { createMenuScene } from "./menuscene.js";
import { FEATS, awards } from "./family.js";
import { LIVERIES } from "./planes.js";
import { WEAPONS, PERKS } from "./combat.js";
import { ACHIEVEMENTS, RANKS, rankFor, nextRank, fmtTime } from "./stats.js";
import { bindings as B, ACTIONS, PAD_ACTIONS, KB_FIXED, setKey, setPad, resetBindings, keyName, padName, firstPad } from "./controls.js";

const PLANE_INFO = { agility: 0.95, armor: 0.85 };   // para la ficha de la nave
const LS_SET = "sg_settings";
const PERK_ICON = {}; for (const k in PERKS) PERK_ICON[k] = PERKS[k].icon;

export function createMenu(api, o) {
  const { THREE, S } = api, t = o.t, stats = o.stats;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const st = o.state;                        // sg_last: mapa, punto, nave, dificultad
  // Gráficos por defecto: en una gráfica integrada (Intel, AMD «Graphics»/«Custom GPU», Apple…) se empieza en Rendimiento
  const integrated = (() => { try { const gl = api.renderer.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"); const n = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
    return /Intel|UHD|Iris|Custom GPU|Radeon\(TM\) Graphics|Radeon Graphics|Vega \d+ Graphics|Apple|Mali|Adreno|PowerVR|llvmpipe|SwiftShader/i.test(n) && !/RTX|GTX|RX \d{3,4}|Arc A/i.test(n); } catch { return false; } })();
  const settings = Object.assign({ invert: false, sens: 1, cam: "chase", hud: "m", gfx: integrated || o.family?.tele ? "perf" : "bal" }, (() => { try { return JSON.parse(localStorage.getItem(LS_SET) || "{}"); } catch { return {}; } })());
  delete settings.calm;   // «Reducir efectos», de versiones anteriores: ahora, lo mismo para todos
  const saveSettings = () => { try { localStorage.setItem(LS_SET, JSON.stringify(settings)); } catch { } o.applySettings(settings); if (scene3) scene3.setLite(settings.gfx === "perf"); };

  // ── Estilos ──
  const css = document.createElement("style");
  css.textContent = `
  #sgm, #sgo { --hf: "Segoe UI Black", "Arial Black", "Helvetica Neue", system-ui, sans-serif; --ink: #1d1628; --pan: rgba(22,17,32,.84); --soft: rgba(255,255,255,.1); --muted: #cfc8dc; --yel: #ffd23a; --it: italic; }
  html:is(:lang(ar), :lang(hi), :lang(zh)) :is(#sgm, #sgo) { --it: normal; }   /* la cursiva sintética estropea estas escrituras */
  #sgm { position: fixed; inset: 0; z-index: 50; font: 15px/1.45 system-ui, "Segoe UI", sans-serif; color: #fff; background: #0c0816; }
  #sgm.hide, .sgm-hide { display: none !important; }
  #sgm canvas.bg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  #sgm:not(.v-hangar) canvas.bg, #sgm.v-hangar img.bg { display: none; }   /* la escena 3D, solo en «Mi avión» */
  #sgm .bg { animation: sgmFade .6s ease-out both; }
  #sgm img.bg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: cover; object-position: 72% 50%; }
  #sgm .vig { position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background: linear-gradient(90deg, rgba(14,9,24,.78) 0, rgba(14,9,24,.5) 24%, rgba(14,9,24,0) 44%); }
  #sgm:not(.v-home) .vig { background: linear-gradient(rgba(14,9,24,.74), rgba(14,9,24,.4) 45%, rgba(14,9,24,.56)); }
  @keyframes sgmFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes sgmIn { from { opacity: 0; transform: translateX(-14px); } to { opacity: 1; transform: none; } }
  #sgm .side { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; min-height: 0; }
  #sgm .side.in > * { animation: sgmIn .35s ease-out both; }

  /* Botón de la familia: inclinado, plano, sin sombra */
  .mb { font: 900 17px/1.15 var(--hf); font-style: var(--it); text-align: start; color: #fff; background: var(--pan); border: 0; padding: 11px 24px; cursor: pointer; letter-spacing: .3px;
    clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); transition: transform .12s, background .12s; }
  .mb:hover:not(:disabled) { background: #4e4660; }
  .mb:disabled { opacity: .45; cursor: default; }
  .mb.main, .mb.pri { background: #d7d8d6; color: #1c1d1f; } .mb.main:hover:not(:disabled), .mb.pri:hover:not(:disabled) { background: #fff; }
  .mb.sm { font-size: 15px; padding: 9px 20px; }
  #sgm .af-head .back, .pn .mb.sm, #sgo .row .mb:not(.pri) { background: #3b334b; } #sgm .af-head .back:hover, .pn .mb.sm:hover, #sgo .row .mb:not(.pri):hover { background: #554b69; }

  /* Portada */
  #sgm .hm { position: absolute; left: clamp(20px, 4vw, 64px); top: 0; bottom: 0; width: min(400px, calc(100vw - 40px)); display: flex; flex-direction: column; justify-content: safe center; gap: min(8px, 1vh); margin: 0 -14px; padding: 16px 14px; box-sizing: content-box; height: calc(100% - 32px); overflow-y: auto; scrollbar-width: none; }
  #sgm .wordmark { display: block; margin: 0 0 4px 6px; font: 900 1em/.86 var(--hf); font-style: italic; color: #fff; -webkit-text-stroke: 8px var(--ink); paint-order: stroke fill; transform: rotate(-4deg); transform-origin: left bottom; direction: ltr; text-align: left; padding-top: 14px; }
  #sgm .wordmark small { display: flex; align-items: center; gap: 8px; font: 800 13px/1 system-ui, sans-serif; letter-spacing: 5px; text-transform: uppercase; -webkit-text-stroke: 0; color: var(--yel); margin: 0 0 8px 2px; }
  #sgm .wordmark span { display: block; font-size: min(68px, 9.4vh); } #sgm .wordmark b { display: block; font-size: min(74px, 10.2vh); color: var(--yel); letter-spacing: -1px; margin-inline-start: -2px; }
  #sgm .tagline { margin: 2px 0 min(8px, 1vh) 6px; color: #ece6f4; font-weight: 700; }
  #sgm .nav { display: flex; flex-direction: column; gap: min(7px, .9vh); }
  #sgm .nav .mb { font-size: min(18px, 2.5vh); padding: min(11px, 1.35vh) 24px; flex: none; } #sgm .nav .mb:hover:not(:disabled) { transform: translateX(8px); }
  #sgm .nav .mb.main { font-size: min(23px, 3.2vh); padding: min(14px, 1.7vh) 24px; } #sgm .nav .mb small { display: block; margin-top: 3px; font: 600 12.5px/1.25 system-ui, sans-serif; color: inherit; opacity: .75; letter-spacing: 0; }
  #sgm .pilotbt { position: absolute; right: clamp(16px, 3vw, 48px); bottom: clamp(30px, 5vh, 48px); width: min(400px, 38vw); display: flex; align-items: center; gap: 14px; padding: 12px 28px 12px 24px; }
  #sgm .pilotbt .badge { font-size: 28px; line-height: 1; flex: none; } #sgm .pilotbt b { display: block; } #sgm .pilotbt span { display: block; font: 600 13px/1.35 system-ui, sans-serif; color: var(--muted); letter-spacing: 0; }
  #sgm .bar { height: 5px; background: rgba(255,255,255,.16); border-radius: 3px; overflow: hidden; } #sgm .pilotbt .bar { margin-top: 6px; } #sgm .bar i { display: block; height: 100%; background: var(--yel); }
  #sgm .ver { position: absolute; z-index: 2; right: 16px; bottom: 10px; color: #a79fb8; font-size: .75rem; pointer-events: none; } #sgm:not(.v-home) .ver { display: none; }

  /* Pantallas: cabecera fija, contenido con paneles, pie con el botón principal */
  #sgm .af-head { flex: 0 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; padding: 18px clamp(16px, 3vw, 48px) 14px; }
  #sgm h2, #sgo h2 { margin: 0; font: 900 clamp(24px, 2.6vw, 42px)/1.05 var(--hf); font-style: var(--it); -webkit-text-stroke: 7px var(--ink); paint-order: stroke fill; }
  #sgm .af-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 4px clamp(16px, 3vw, 48px) 28px; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.45) transparent; }
  #sgm .af-in { max-width: 1500px; margin: 0 auto; }
  #sgm .pn { background: var(--pan); border-radius: 12px; padding: 14px 18px 16px; }
  #sgm .cols { columns: 330px; column-gap: 14px; } #sgm .cols > .pn { break-inside: avoid; margin: 0 0 14px; }
  #sgm .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 14px; align-items: start; }
  #sgm h3, #sgo h3 { margin: 0 0 10px; font: 900 18px/1.2 var(--hf); font-style: var(--it); } #sgm .pn h3:not(:first-child), #sgo .sgset h3:not(:first-child) { margin-top: 18px; }
  #sgm .muted, #sgo .muted { color: var(--muted); font-size: .92em; padding: 0; } #sgm .warn, #sgo .warn { color: #ffc27a; margin-top: 10px; }
  @media (min-width: 861px) { #sgm.v-hangar .af-in { max-width: max(400px, 44vw); margin: 0 auto 0 0; } #sgm.v-hangar .vig { background: linear-gradient(90deg, rgba(14,9,24,.74) 0, rgba(14,9,24,.5) 42%, rgba(14,9,24,0) 62%); } }

  /* Selectores, tarjetas, listas */
  :is(#sgm, #sgo) .seg { display: flex; flex-wrap: wrap; gap: 6px; background: none; border: 0; border-radius: 0; padding: 0; }   /* sin el marco de .seg de Offlined */
  :is(#sgm, #sgo) .seg button { flex: 1 1 30%; min-width: 0; font: 700 15px/1.25 system-ui, "Segoe UI", sans-serif; color: #fff; background: var(--soft); border: 0; border-radius: 8px; padding: 9px 8px; cursor: pointer; white-space: normal; overflow-wrap: anywhere; hyphens: auto; }
  :is(#sgm, #sgo) .seg button:hover { background: rgba(255,255,255,.2); } :is(#sgm, #sgo) .seg button.on { background: #d7d8d6; color: #1c1d1f; }
  #sgm .af-head .tabs { margin-inline-start: auto; flex-wrap: nowrap; } #sgm .af-head .tabs button { flex: 0 0 auto; font: 900 15px/1.15 var(--hf); font-style: var(--it); background: var(--pan); border-radius: 0; padding: 10px 22px; clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%); } #sgm .af-head .tabs button.on { background: #d7d8d6; }
  :is(#sgm, #sgo) input[type=range] { width: 100%; accent-color: var(--yel); }
  #sgm .livgrid button { font: inherit; color: #fff; background: var(--soft); border: 3px solid transparent; border-radius: 10px; padding: 10px 12px; cursor: pointer; }
  #sgm .livgrid button:hover { background: rgba(255,255,255,.17); } #sgm .livgrid button.on { border-color: var(--yel); background: rgba(255,210,58,.14); } #sgm .livgrid button.prev { border: 3px dashed var(--yel); }
  #sgm .liv button.on { border-color: var(--yel); } #sgm .liv button:disabled { cursor: default; opacity: .5; } #sgm .liv i { width: 28px; height: 28px; border-radius: 50%; display: block; } #sgm .liv small { position: absolute; right: 1px; bottom: -1px; font-size: 11px; }
  #sgm .livgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; } #sgm .livgrid button { text-align: center; padding: 10px 6px; font-weight: 700; } #sgm .livgrid i { display: block; width: 40px; height: 40px; border-radius: 50%; margin: 0 auto 6px; } #sgm .livgrid small { display: block; color: var(--muted); font-weight: 500; }
  #sgm .wsheet + .wsheet { margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.16); } #sgm .wsheet b { font-size: 1.05rem; } #sgm .wsheet p { margin: 2px 0 6px; color: var(--muted); }
  #sgm table, #sgo table { width: 100%; border-collapse: collapse; } #sgm td, #sgm th { padding: 5px 6px; text-align: start; } #sgm th { color: var(--muted); font-weight: 600; font-size: .84rem; }
  #sgm .wsheet td:last-child, #sgm .specs td:last-child, #sgm td.num, #sgm th.num { text-align: end; font-variant-numeric: tabular-nums; } [dir="rtl"] #sgm .specs td:last-child { text-align: left; unicode-bidi: plaintext; } #sgm .wsheet td, #sgm .specs td { padding: 3px 0; } #sgm .wsheet td:last-child, #sgm .specs td:last-child { font-weight: 700; }
  #sgm table.rk { border-collapse: separate; border-spacing: 0 5px; font-size: 1.02rem; } #sgm .rk td { background: var(--soft); padding: 9px 12px; } #sgm .rk td:first-child { border-inline-start: 6px solid var(--pc, transparent); width: 34px; font: 900 17px/1 var(--hf); font-style: var(--it); color: var(--pc, #fff); }
  #sgm .rk tr.m1 { --pc: #ffd23a; } #sgm .rk tr.m2 { --pc: #dfe5ee; } #sgm .rk tr.m3 { --pc: #e59a5a; } #sgm .rk tr.me td { background: rgba(255,255,255,.22); } #sgm .rk .tm { font: 900 19px/1 var(--hf); font-style: var(--it); }
  #sgm .ach { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 8px; margin-bottom: 14px; } #sgm .ach div { display: flex; gap: 12px; align-items: center; padding: 10px 14px; background: var(--pan); border-radius: 10px; border-inline-start: 6px solid var(--yel); }
  #sgm .ach div.off { border-color: rgba(255,255,255,.18); } #sgm .ach div.off :is(b, small, i) { opacity: .68; } #sgm .ach i { font-style: normal; font-size: 1.4rem; width: 30px; text-align: center; flex: none; } #sgm .ach small { display: block; color: var(--muted); font-size: .88rem; }
  .kb { font: 700 .9rem system-ui; color: #fff; background: rgba(255,255,255,.14); border: 0; border-radius: 7px; padding: 6px 12px; cursor: pointer; min-width: 52px; } .kb:hover:not(:disabled) { background: rgba(255,255,255,.26); } .kb:disabled { opacity: .55; cursor: default; }
  :is(#sgm, #sgo) table.ctl td { padding: 4px; text-align: start; font-weight: 400; } :is(#sgm, #sgo) table.ctl th { text-align: start; padding: 4px; }

  /* Sala de «Jugar en familia» */
  #sgm .famqr { text-align: center; } #sgm .qr { width: min(300px, 38vh); margin: 4px auto 14px; background: #fff; border-radius: 10px; padding: 6px; } #sgm .qr svg { display: block; width: 100%; height: auto; } #sgm .qr[hidden] { display: none; }
  #sgm .famqr p { margin: 6px 0; } #sgm .famqr .url { color: #fff; font-weight: 700; } #sgm .famqr .code { color: var(--yel); font-size: 1.5em; letter-spacing: 3px; } #sgm .famqr .mb { margin-top: 8px; }
  #sgm .famqr .tv { margin-top: 12px; padding-top: 12px; border-top: 2px solid var(--soft); } #sgm .famqr .tvcode { display: block; width: 7.5em; margin: 16px auto; padding: 10px; font: inherit; font-size: 1.8em; font-weight: 800; letter-spacing: 6px; text-align: center; text-transform: uppercase; color: #1d1628; background: #fff; border: 0; border-radius: 10px; }
  :is(#sgm, #sgo) .famlist { display: grid; gap: 6px; } #sgo .feats div { flex-wrap: wrap; } #sgo .feats span { display: flex; gap: 14px; font-weight: 700; } #sgo .feats span i { font-style: normal; white-space: nowrap; } #sgo .feats p { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 6px; margin: 0; } #sgo .feats em { font-style: normal; font-size: .82em; font-weight: 800; padding: 3px 10px; border-radius: 8px; background: var(--yel); color: #1d1628; } :is(#sgm, #sgo) .famlist div { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; background: var(--soft); border-inline-start: 8px solid var(--pc); font-size: 1.1em; }
  #sgm #sgm-fam .row { margin: 14px 0 6px; } #sgm #sgm-fam .row .mb { width: 100%; text-align: center; font-size: 1.4em; padding: 14px; } #sgm #sgm-fam p { margin: 6px 0; }

  /* Ventanas sobre el juego: pausa, resultados, avisos */
  #sgo { position: fixed; inset: 0; z-index: 52; display: grid; place-items: center; background: rgba(14,9,24,.62); font: 15px/1.5 system-ui, sans-serif; color: #fff; }
  #sgo .box { background: rgba(22,17,32,.94); border-radius: 14px; padding: 24px 28px; width: min(520px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow-y: auto; box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.45) transparent; }
  #sgo .box.k-results { width: min(980px, calc(100vw - 32px)); } #sgo .box.k-pauseSub { width: min(680px, calc(100vw - 32px)); }
  #sgo .sub { color: var(--muted); margin: 4px 0 14px; } #sgo .res { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: 6px 32px; align-items: start; }
  #sgo .big { font: 900 clamp(46px, 6vw, 72px)/1.05 var(--hf); font-style: var(--it); color: var(--yel); font-variant-numeric: tabular-nums; } #sgo .rec { display: inline-block; margin-inline-start: 10px; padding: 5px 14px; background: var(--yel); color: #1d1628; font: 900 15px/1.1 var(--hf); font-style: var(--it); vertical-align: middle; clip-path: polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%); }
  #sgo .res table { margin: 0 0 8px; } #sgo .res td { padding: 4px 0; vertical-align: top; } #sgo .res td:first-child { color: var(--muted); padding-inline-end: 16px; } #sgo .res td:last-child { text-align: end; font-weight: 700; font-variant-numeric: tabular-nums; }
  #sgo .news { margin-top: 10px; } #sgo .news div { padding: 8px 14px; background: var(--soft); border-inline-start: 5px solid var(--yel); margin-bottom: 6px; }
  #sgo .sgo-set { max-height: calc(100vh - 210px); overflow-y: auto; padding: 0 8px 4px 4px; }
  #sgo .row { display: flex; gap: 8px; margin-top: 14px; } #sgo .row.col { flex-direction: column; } #sgo .row .mb { flex: 1; text-align: center; padding: 13px 18px; } #sgo .row.col .mb { flex: none; text-align: start; }
  /* Foco al navegar con mando o teclado (body.sg-kn): amarillo lleno (el recorte inclinado se comería un contorno) */
  #sgm :focus, #sgo :focus { outline: none; }
  body.sg-kn :is(#sgm, #sgo) :is(.mb, .seg button, .kb):focus, body.sg-kn #sgm .af-head .tabs button:focus { background: var(--yel); color: #1d1628; } body.sg-kn #sgm .nav .mb:focus { transform: translateX(8px); }
  body.sg-kn #sgm .pilotbt:focus span { color: #3a3148; } body.sg-kn #sgm .pilotbt:focus .bar { background: rgba(0,0,0,.25); } body.sg-kn #sgm .pilotbt:focus .bar i { background: #1d1628; }
  body.sg-kn :is(#sgm .livgrid button, #sgm input, #sgo input):focus { outline: 3px solid var(--yel); outline-offset: 3px; }
  @media (max-width: 860px) { #sgm .pilotbt { display: none; } #sgm .af-head { padding-top: 12px; } #sgm .af-head .tabs { margin: 0; width: 100%; } #sgm .af-head .tabs button { flex: 1; } }
  /* Pantallas grandes (la tele): todo crece, para leerlo desde el sofá */
  @media (min-width: 1500px) and (min-height: 800px) {
    #sgm, #sgo { font-size: 18px; } #sgm .hm { width: 27vw; } #sgm .af-in { max-width: 1720px; }
    #sgm .wordmark span { font-size: min(4.8vw, 9.4vh); } #sgm .wordmark b { font-size: min(5.2vw, 10.2vh); } #sgm .wordmark small { font-size: 17px; }
    #sgm .nav .mb { font-size: min(1.35vw, 2.4vh); padding: min(1.35vh, .8vw) 1.8vw; } #sgm .nav .mb.main { font-size: min(1.75vw, 3.1vh); } #sgm .nav .mb small, #sgm .pilotbt span { font-size: 16px; } #sgm .pilotbt { width: 24vw; font-size: 22px; }
    :is(#sgm, #sgo) .seg button { font-size: 18px; } #sgm .af-head .tabs button, .mb.sm { font-size: 20px; } .mb { font-size: 21px; } #sgm h3, #sgo h3 { font-size: 22px; } #sgm .cols { columns: 400px; }
    #sgo .box { width: 640px; } #sgo .box.k-results { width: 1180px; } #sgo .box.k-pauseSub { width: 840px; }
  }`;
  document.head.appendChild(css);

  const root = document.createElement("div"); root.id = "sgm";
  root.innerHTML = `<img class="bg" src="${new URL("./home.webp", import.meta.url).href}" alt=""><canvas class="bg"></canvas><div class="vig"></div><div class="side" id="sgm-side"></div><div class="ver">${esc(o.version)}</div>`;
  document.body.appendChild(root);
  const ov = document.createElement("div"); ov.id = "sgo"; ov.className = "sgm-hide"; document.body.appendChild(ov);
  const side = $("sgm-side");

  // ══ Escena 3D de «Mi avión» (menuscene.js): la nave girando ante la torre al atardecer. Las demás pantallas usan la ilustración ══
  // Tiene su propio contexto WebGL: se crea al entrar en «Mi avión», con los gráficos de ese momento, y se libera entera al
  // empezar la partida (antes seguía viva todo el combate). sc3 recuerda la nave para la próxima.
  // (Dibujarla con el renderer del motor sería un solo contexto, pero el motor no está en marcha en los menús y
  // cambiaría su estado: tamaño, resolución automática, tono, niebla… Liberar y recrear es más seguro.)
  let scene3 = null, scenePlane = null;
  const sc3 = {
    start() {
      if (!scene3) {
        const cv = document.createElement("canvas"); cv.className = "bg"; root.querySelector("canvas.bg").replaceWith(cv);   // el lienzo de antes perdió su contexto
        scene3 = createMenuScene(api, cv, { lite: settings.gfx === "perf", city: o.city }); if (scenePlane) scene3.plane(scenePlane);
      }
      scene3.start();
    },
    stop() { if (scene3) scene3.stop(); },
    dispose() { if (scene3) { scene3.dispose(); scene3 = null; } },
    plane(id) { scenePlane = id; if (scene3) scene3.plane(id); },
  };

  // ══ Pantallas ══
  const myRank = () => Math.max(0, RANKS.findIndex(r => r.id === stats.rank().id));
  function pilotCard() {
    const T = stats.totals(), rk = rankFor(T), nx = nextRank(T), bt = T.bestTime || 0;
    const prog = nx ? Math.max(0, Math.min(1, (bt / 60 - rk.min) / (nx.min - rk.min))) : 1;
    const icons = { cadet: "🪖", pilot: "✈️", lieutenant: "🎖️", captain: "⭐", ace: "🏅", guardian: "🛡️" };
    return `<button class="mb pilotbt" data-go="ranking"><i class="badge" style="font-style:normal">${icons[rk.id]}</i><div style="flex:1;min-width:0"><b>${esc(stats.user.name || t("pilotAnon"))} · ${t("rank_" + rk.id)}</b>
      <span>${t("bestTime", { s: fmtTime(bt) })}${nx ? " · " + t("nextRank", { r: t("rank_" + nx.id), n: nx.min }) : ""}</span><div class="bar"><i style="width:${prog * 100}%"></i></div></div></button>`;
  }
  // Una pantalla: cabecera fija (Volver, título y pestañas) y contenido que hace scroll
  const page = (title, body, { tabs = "" } = {}) => `<header class="af-head"><button class="mb sm back" data-go="home">‹ ${t("back")}</button><h2>${title}</h2>${tabs}</header>
    <div class="af-body"><div class="af-in">${body}</div></div>`;
  const tabs = (...L) => `<nav class="seg tabs">${L.map(([id, k]) => `<button data-go="${id}" class="${id === screenNow ? "on" : ""}">${t(k)}</button>`).join("")}</nav>`;
  const rankTabs = () => tabs(["ranking", "ranking"], ...(o.canFamily || stats.topTeams().length ? [["teams", "teams"]] : []), ["ach", "achievements"]);
  // La librería del QR (MIT, Kazuhiko Arase), solo al abrir la sala
  let qrP = null;
  const qrLib = () => qrP || (qrP = new Promise((ok, no) => { const s = document.createElement("script"); s.src = new URL("./vendor/qrcode.js", import.meta.url).href; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));
  let screenNow = "home";
  const pn = (title, body) => `<section class="pn">${title ? `<h3>${title}</h3>` : ""}${body}</section>`;
  const screens = {
    home() {
      if ((LIVERIES.find(L => L.id === st.livery) || LIVERIES[0]).rank > myRank()) o.setLivery("std");   // otro perfil, con menos rango
      const B1 = (go, k) => `<button class="mb" data-go="${go}">${t(k)}</button>`, best = stats.best();
      side.innerHTML = `<div class="hm"><h1 class="wordmark" aria-label="${esc(o.title)}"><small>Arcade Flow</small><span>Sky</span><b>Defender</b></h1><div class="tagline">${t("tag")}</div>
        ${o.family.tele ? `<nav class="nav"><button class="mb main" data-go="family">${t("family")}<small>${t("famSub")}</small></button>${B1("teams", "teamRank")}${B1("settings", "settings")}</nav></div>` : `<nav class="nav">${o.canFamily ? `<button class="mb main" data-go="family">${t("family")}<small>${t("famSub")}</small></button>` : ""}<button class="mb${o.canFamily ? "" : " main"}" id="sgm-play">${t("play")}${best ? `<small>${t("yourBest", { s: fmtTime(best.time) })}</small>` : ""}</button>
        <button class="mb" id="sgm-train">${t("training")}</button>${B1("ranking", "rankAch")}${B1("hangar", "myPlane")}${B1("settings", "settings")}
        <button class="mb" id="sgm-exit"></button></nav></div>${pilotCard()}`}`;
      if (o.family.tele) return;   // en la tele, solo la partida de la familia
      fsLabel();
      $("sgm-play").onclick = () => { if (firstTime()) offerTraining(); else play(); };
      $("sgm-train").onclick = train;
      $("sgm-exit").onclick = () => o.full.set(!o.full.on);
    },
    // Mi avión: la nave girando, sus libreas (las bloqueadas, en vista previa), su ficha y las de sus dos armas
    hangar() {
      const P = api.AIRCRAFT.find(a => a.id === o.plane) || {}, Wp = WEAPONS[o.plane], I = PLANE_INFO, rkI = myRank(), prev = screens._lp || null;
      o.previewLivery(prev);
      sc3.plane(o.plane);
      const n = (v, d = 0) => v.toLocaleString(api.LOCALE, { maximumFractionDigits: d, minimumFractionDigits: d });
      const row = (k, v) => `<tr><td>${t(k)}</td><td>${v}</td></tr>`;
      const G = Wp.gun, Sx = Wp.sec;
      const gunRows = row("w_rate", `${n(G.rate * G.muzzles.length)}/s`) + row("w_dmg", n(G.dmg, 1)) + row("w_burst", `${n(1 / G.heat / G.rate, 1)} s`) + row("w_range", `${n(G.speed * 1.8 / 1000, 1)} km`);
      const secRows = row("w_salvo", `×${Sx.salvo}`) + row("w_ammo", Sx.ammo) + row("w_dmg", `${Sx.dmg} · ${t("w_area", { m: Sx.splash })}`) + row("w_reload", `${n(Sx.reload, 1)} s`);
      side.innerHTML = page(t("myPlane"), `<div class="cols">${pn(t("livery"), `<div class="livgrid" id="sgm-hl">${LIVERIES.map(L => { const lock = L.rank > rkI, on = (prev || st.livery || "std") === L.id;
          return `<button data-l="${L.id}" class="${on ? (prev ? "prev" : "on") : ""}"><i style="background:linear-gradient(135deg, ${L.base} 0 58%, ${L.stripe} 58% 72%, ${L.belly} 72%)"></i>${t("liv_" + L.id)}
            <small>${lock ? "🔒 " + t("rank_" + RANKS[L.rank].id) : L.id === (st.livery || "std") ? t("livChosen") : t("livUse")}</small></button>`; }).join("")}</div>
        <div class="muted" style="margin-top:8px">${prev ? t("livPreview", { l: t("liv_" + prev), r: t("rank_" + RANKS[LIVERIES.find(L => L.id === prev).rank].id) }) : t("livHangarHint")}</div>`)}${pn(t("hSpecs"), `<table class="specs">${row("sp_vmax", `${n(P.vmax * 3.6)} km/h`)}${row("sp_vmin", `${n(P.vstall * 3.6)} km/h`)}${row("sp_size", `${n(P.len, 1)} × ${n(P.span, 1)} m`)}
          ${row("sAgility", `${Math.round(I.agility * 100)} %`)}${row("sArmor", `${Math.round(I.armor * 100)} %`)}</table>`)}${pn(t("hWeapons"), `<div class="wsheet"><b>${t(G.name)}</b><p>${t("wd_" + G.name)}</p><table>${gunRows}</table></div>
        <div class="wsheet"><b>${t(Sx.name)}</b><p>${t("wd_" + Sx.name)}</p><table>${secRows}</table></div>`)}</div>`);
      $("sgm-hl").onclick = e => {
        const b = e.target.closest("[data-l]"); if (!b) return;
        const L = LIVERIES.find(x => x.id === b.dataset.l);
        if (L.rank > rkI) screens._lp = L.id; else { screens._lp = null; o.setLivery(L.id); }
        show("hangar");
      };
    },
    // «Jugar en familia»: la sala. El QR y la dirección para entrar con el móvil, quién está ya y el botón de empezar
    family() {
      const fam = o.family; stats.latest();
      side.innerHTML = page(t("family"), `<div class="two" id="sgm-fam"><section class="pn famqr"><div id="sgf-qr" class="qr"></div><div id="sgf-how"></div></section>
        <section class="pn"><h3 id="sgf-n"></h3><div id="sgf-list" class="famlist"></div><div class="row"><button class="mb pri" id="sgf-go">${t("famStart")}</button></div><p class="muted" id="sgf-note"></p><p class="muted">${t("famHow")}</p></section></div>`);
      let shown = "";
      const draw = () => {
        if (screenNow !== "family" || !$("sgf-go")) return;
        const i = fam.info, on = fam.players.filter(p => p.on), url = i && i.urls && i.urls[0];
        const key = fam.error || url || "…", tv = i && i.tele && i.tele[0];
        if (key !== shown) {
          shown = key; const q = $("sgf-qr"); q.innerHTML = ""; q.hidden = !url;
          if (url) qrLib().then(() => { try { const c = window.qrcode(0, "M"); c.addData(url); c.make(); q.innerHTML = c.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch { q.hidden = true; } });
          const askCode = fam.error === "code" || fam.error === "badcode";   // en la tele: el código que se ve en el ordenador
          $("sgf-how").innerHTML = askCode ? `<form id="sgf-tv"><b>📺 ${t("teleCode")}</b><input id="sgf-code" class="tvcode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${t("teleCode")}">${fam.error === "badcode" ? `<p class="warn">${t("teleBad")}</p>` : ""}<button class="mb sm">${t("teleGo")}</button></form>` : url ? `<b>${t("famScan")}</b><p class="muted">${t("famOr", { u: `<bdi class="url">${esc(url.replace(/^http:\/\//, "").replace(/\/\?c=.*$/, ""))}</bdi>`, c: `<b class="code">${esc(i.code)}</b>` })}</p><p class="muted">${t("famWifi")}</p>${tv ? `<p class="tv">📺 ${t("teleL")} <bdi class="url">${esc(tv.replace(/^http:\/\//, ""))}</bdi></p>` : ""}`
            : fam.error ? `<p class="warn">${t(fam.error === "taken" ? "famTaken" : "famErr")}</p><button class="mb sm" id="sgf-retry">${t(fam.error === "taken" ? "famBring" : "famRetry")}</button>` : i ? `<p class="warn">${t("famNoNet")}</p>` : `<p class="muted">…</p>`;
          if (askCode) { $("sgf-code").focus(); $("sgf-tv").onsubmit = e => { e.preventDefault(); const c = $("sgf-code").value; try { document.documentElement.requestFullscreen().catch(() => { }); } catch { } shown = ""; fam.error = ""; fam.enter(c); }; }
          if ($("sgf-retry")) $("sgf-retry").onclick = () => { shown = ""; fam.error = ""; fam.open(); draw(); };
        }
        $("sgf-n").textContent = t("famPilots", { n: on.length, m: fam.max });
        $("sgf-list").innerHTML = on.length ? on.map(p => `<div style="--pc:${/^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#888"}"><b>${esc(p.name)}</b><button class="kb" data-k="${esc(p.id)}" title="${t("famKick")}" aria-label="${t("famKick")}">✕</button></div>`).join("") : `<p class="muted">${t("famWait")}</p>`;
        $("sgf-go").disabled = !on.length; $("sgf-note").textContent = on.length === 1 ? t("famOne") : "";
      };
      fam.onChange = draw; $("sgf-list").onclick = e => { const b = e.target.closest("[data-k]"); if (b) fam.kick(b.dataset.k); };
      $("sgf-go").onclick = () => { if (fam.start()) { hide(); o.onFamily(); } };
      if (fam.error === "taken") draw(); else { fam.error = ""; fam.open(); draw(); }   // si la tiene otra pantalla, no se le quita sin pedirlo
    },
    // Récords de partidas multijugador
    teams() {
      stats.latest().then(more => { if (more && screenNow === "teams") show("teams"); });   // las jugadas en la tele con esto abierto
      const rows = stats.topTeams(), date = r => new Date(r.date).toLocaleDateString(api.LOCALE);
      side.innerHTML = page(t("teamRank"), `<div class="two" style="grid-template-columns:minmax(0,1000px)">${pn("", rows.length ? `<table class="rk"><tr><th>#</th><th>${t("teamCol")}</th><th class="num">${t("teamN")}</th><th class="num">${t("overTime")}</th><th class="num">${t("overKills")}</th></tr>
        ${rows.map((r, i) => `<tr class="m${i + 1}" title="${date(r)}"><td>${i + 1}</td><td>${r.team.map(p => esc(p.name)).join(" · ")}</td><td class="num">${r.n}</td><td class="num tm">${fmtTime(r.time)}</td><td class="num">${r.kills}</td></tr>`).join("")}</table>
        <div class="muted" style="margin-top:8px">${t("teamRules")}</div>` : `<div class="muted">${t("noRuns")}</div>`)}</div>`, { tabs: rankTabs() });
    },
    ranking() {
      const mine = !!screens._rm, rows = stats.top(mine), me = stats.user.id, date = r => new Date(r.date).toLocaleDateString(api.LOCALE);
      const top = `<div class="seg" id="sgm-rm" style="margin-bottom:8px"><button data-m="0" class="${mine ? "" : "on"}">${t("rankAll")}</button><button data-m="1" class="${mine ? "on" : ""}">${t("rankMine")}</button></div>
        ${rows.length ? `<table class="rk"><tr><th>#</th><th>${t("pilotCol")}</th><th class="num">${t("overTime")}</th><th class="num">${t("overKills")}</th></tr>
        ${rows.map((r, i) => `<tr class="m${i + 1}${r.uid === me ? " me" : ""}" title="${date(r)}"><td>${i + 1}</td><td>${esc(r.name || t("pilotAnon"))}</td><td class="num tm">${fmtTime(r.time)}</td><td class="num">${r.kills}</td></tr>`).join("")}</table>` : `<div class="muted">${t("noRuns")}</div>`}
        ${stats.hasOldRuns() ? `<div class="muted" style="margin-top:8px;font-size:.86rem">${t("rankRules")}</div>` : ""}`;
      const hist = stats.history(10).map(r => `<tr><td class="muted">${date(r)}</td><td class="num">${t("overKills")}: ${r.kills}</td><td class="num"><b>${fmtTime(r.time)}</b></td></tr>`).join("");
      side.innerHTML = page(t("ranking"), `<div class="two">${pn("", top)}${pn(t("history"), hist ? `<table>${hist}</table>` : `<div class="muted">${t("noRuns")}</div>`)}</div>`, { tabs: rankTabs() });
      $("sgm-rm").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { screens._rm = b.dataset.m === "1"; show("ranking"); } };
    },
    ach() {
      const A = stats.achievements(), L = ACHIEVEMENTS.filter(a => !a.old || A[a.id]), n = L.filter(a => A[a.id]).length;
      side.innerHTML = page(`${t("achievements")} ${n}/${L.length}`, `<div class="ach">${L.map(a => `<div class="${A[a.id] ? "" : "off"}"><i>${A[a.id] ? a.icon : "🔒"}</i><span><b>${t("a_" + a.id)}</b><small>${t("ad_" + a.id)}${A[a.id] ? " · " + new Date(A[a.id]).toLocaleDateString(api.LOCALE) : ""}</small></span></div>`).join("")}</div>
        <div class="two">${pn(t("ranks"), `<table>${RANKS.map(r => `<tr><td>${t("rank_" + r.id)}</td><td class="num muted">${r.min ? t("fromMin", { n: r.min }) : ""}</td></tr>`).join("")}</table>`)}</div>`, { tabs: rankTabs() });
    },
    settings() { side.innerHTML = page(t("settings"), `<div id="sgm-setbox"></div>`, { tabs: tabs(["settings", "settings"], ["controls", "controls"]) }); settingsPanel($("sgm-setbox")); },
    controls() { side.innerHTML = page(t("controls"), `<div class="two" style="max-width:820px">${pn("", `<div id="sgm-ctl"></div>`)}</div>`, { tabs: tabs(["settings", "settings"], ["controls", "controls"]) }); controlsEditor($("sgm-ctl")); },
  };
  // ══ Ajustes: el mismo panel en el menú y en la pausa (se redibuja en su sitio al cambiar algo) ══
  function settingsPanel(box) {
    const inMenu = root.contains(box), cut = inMenu ? `</section><section class="pn">` : "";
    box.innerHTML = `<div class="sgset${inMenu ? " cols" : ""}">${inMenu ? `<section class="pn">` : ""}<h3>${t("setInvert")}</h3><div class="seg" id="sgm-inv"><button data-v="0" class="${settings.invert ? "" : "on"}">${t("invNo")}</button><button data-v="1" class="${settings.invert ? "on" : ""}">${t("invYes")}</button></div>
        <h3>${t("setSens")}</h3><input type="range" id="sgm-sens" min="0.4" max="2" step="0.1" value="${settings.sens}"><div class="muted" id="sgm-sensv">×${settings.sens}</div>
        ${cut}<h3>${t("volMusic")}</h3><input type="range" id="sgm-vm" min="0" max="1" step="0.05" value="${o.sound ? o.sound.volume.music : 0.85}">
        <h3>${t("volSfx")}</h3><input type="range" id="sgm-vs" min="0" max="1" step="0.05" value="${o.sound ? o.sound.volume.sfx : 0.15}">
        ${cut}<h3>${t("setGfx")}</h3><div class="seg" id="sgm-gfx">${["perf", "bal", "quality"].map(x => `<button data-v="${x}" class="${settings.gfx === x ? "on" : ""}">${t("gfx_" + x)}</button>`).join("")}</div>
        <div class="muted" style="margin-top:6px">${t("gfxh_" + settings.gfx)}</div>
        <h3>${t("setFps")}</h3><div class="seg" id="sgm-fps"><button data-v="0" class="${settings.fps ? "" : "on"}">${t("fpsHide")}</button><button data-v="1" class="${settings.fps ? "on" : ""}">${t("fpsShow")}</button></div>
        ${cut}<h3>${t("setHud")}</h3><div class="seg" id="sgm-hud">${["s", "m", "l"].map(x => `<button data-v="${x}" class="${settings.hud === x ? "on" : ""}">${t("hud" + x.toUpperCase())}</button>`).join("")}</div>
        <h3>${t("setCam")}</h3><div class="seg" id="sgm-cam"><button data-v="chase" class="${settings.cam === "chase" ? "on" : ""}">${t("camNear")}</button><button data-v="far" class="${settings.cam === "far" ? "on" : ""}">${t("camFar")}</button></div>${inMenu ? "</section>" : ""}</div>`;
    const q = id => box.querySelector("#" + id);
    const seg = (id, key, conv = v => v) => { q(id).onclick = e => { const b = e.target.closest("[data-v]"); if (b) { settings[key] = conv(b.dataset.v); saveSettings(); settingsPanel(box); } }; };
    seg("sgm-inv", "invert", v => v === "1"); seg("sgm-cam", "cam"); seg("sgm-hud", "hud"); seg("sgm-gfx", "gfx"); seg("sgm-fps", "fps", v => v === "1");
    if (o.sound) { q("sgm-vm").oninput = e => o.sound.setVolume("music", +e.target.value); q("sgm-vs").oninput = e => { o.sound.setVolume("sfx", +e.target.value); o.sound.play("hit"); }; }
    q("sgm-sens").oninput = e => { settings.sens = +e.target.value; q("sgm-sensv").textContent = "×" + settings.sens; saveSettings(); };
  }
  // ── Editor de controles: una fila por acción, con su tecla y su botón del mando ──
  function controlsEditor(box) {
    const row = a => `<tr><td>${t("act_" + a)}</td>
      <td><button class="kb" data-k="${a}" ${KB_FIXED[a] ? "disabled" : ""}>${B.kb[a].map(c => esc(keyName(c, t))).join(" · ")}</button></td>
      <td>${PAD_ACTIONS.includes(a) ? `<button class="kb" data-p="${a}">${padName(B.pad[a])}</button>` : `<span class="muted">${["up", "down", "left", "right"].includes(a) ? t("stickL") : ""}</span>`}</td></tr>`;
    box.innerHTML = `<table class="keys ctl"><tr><th></th><th>⌨️ ${t("colKb")}</th><th>🎮 ${t("colPad")}</th></tr>${ACTIONS.map(row).join("")}</table>
      <p class="muted">🖱 ${t("mouseRow")}<br>🎮 ${t("stickRow")}</p><div id="sgm-ctlmsg" class="warn" style="min-height:1.3em"></div>
      <button class="mb sm" id="sgm-ctlreset">${t("resetCtl")}</button>`;
    const msg = box.querySelector("#sgm-ctlmsg");
    box.querySelector("#sgm-ctlreset").onclick = () => { resetBindings(); controlsEditor(box); };
    box.querySelectorAll("button[data-k]").forEach(b => b.onclick = () => {
      msg.textContent = t("pressKey"); capturing = true;   // la navegación de los menús no toca esa tecla
      const h = e => { e.preventDefault(); e.stopPropagation(); removeEventListener("keydown", h, true); capturing = false; if (e.code !== "Escape") setKey(b.dataset.k, e.code); controlsEditor(box); };
      addEventListener("keydown", h, true);
    });
    box.querySelectorAll("button[data-p]").forEach(b => b.onclick = () => {
      msg.textContent = t("pressPad"); capturing = true;
      const gp0 = firstPad();
      const held = new Set(gp0 ? gp0.buttons.map((x, i) => (x.pressed ? i : -1)).filter(i => i >= 0) : []);
      const t0 = performance.now();
      (function poll() {
        const gp = firstPad();
        if (gp) { const i = gp.buttons.findIndex((x, k) => x.pressed && !held.has(k)); if (i >= 0) { capturing = false; setPad(b.dataset.p, i); controlsEditor(box); return; } gp.buttons.forEach((x, k) => { if (!x.pressed) held.delete(k); }); }
        if (performance.now() - t0 < 8000) requestAnimationFrame(poll); else { capturing = false; controlsEditor(box); }
      })();
    });
  }
  // ── Gráfica de la vida de la torre (resultados) ──
  function drawGraph(cv, r) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, L = r.hpLog, tMax = Math.max(1, L[L.length - 1][0]);
    const X = s => 10 + (W - 20) * s / tMax, Y = h => H - 14 - (H - 28) * h / 100;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2;
    for (const h of [0, 50, 100]) { g.beginPath(); g.moveTo(10, Y(h)); g.lineTo(W - 10, Y(h)); g.stroke(); }
    g.fillStyle = "rgba(200,210,220,.5)"; g.font = "600 18px system-ui";
    (r.waveTimes || []).forEach((s, i) => { const x = X(s); g.fillRect(x, 6, 2, H - 20); if (i % Math.ceil((r.waveTimes.length || 1) / 10) === 0) g.fillText(String(i + 1), x + 4, 22); });
    const gr = g.createLinearGradient(0, Y(100), 0, Y(0)); gr.addColorStop(0, "#7ee08a"); gr.addColorStop(0.6, "#ffb020"); gr.addColorStop(1, "#ff5040");
    g.strokeStyle = gr; g.lineWidth = 5; g.beginPath(); L.forEach(([s, h], i) => (i ? g.lineTo(X(s), Y(h)) : g.moveTo(X(s), Y(h)))); g.stroke();
  }

  // ══ Navegación ══
  let cur = "home";
  function show(name) {
    if (cur === "hangar" && name !== "hangar") { screens._lp = null; o.previewLivery(null); }
    if (name !== "family" && o.family) o.family.close();   // fuera de la sala, cerrada
    const fresh = name !== cur || root.classList.contains("hide");   // otra pantalla (no la misma redibujada)
    const sc = side.querySelector(".af-body"), top = !fresh && sc ? sc.scrollTop : 0;
    cur = screenNow = name; root.classList.remove("hide"); root.classList.toggle("v-home", name === "home"); root.classList.toggle("v-hangar", name === "hangar"); if (name === "hangar") sc3.start(); else sc3.stop(); screens[name]();
    side.classList.remove("in"); if (fresh) { void side.offsetWidth; side.classList.add("in"); }
    const nb = side.querySelector(".af-body"); if (nb && top) nb.scrollTop = top;
    navScreen(fresh);
  }
  function hide() { root.classList.add("hide"); sc3.dispose(); }   // a jugar: la escena 3D, liberada
  side.addEventListener("click", e => {
    if (e.target.closest("button")) o.sound && o.sound.play("click");
    const b = e.target.closest("[data-go]"); if (!b) return;
    show(b.dataset.go);
  });
  const play = () => { hide(); o.onPlay(); }, train = () => { hide(); o.onTraining(); };
  // «Salir»: quita la pantalla completa (vuelven la cabecera y el pie de Offlined). Sin ella, el botón la vuelve a poner
  function fsLabel() { const b = $("sgm-exit"); if (!b) return; b.hidden = !o.full.can; b.textContent = t(o.full.on ? "exitFs" : "goFs"); }
  o.full.onChange = fsLabel;
  function firstTime() {
    const T = stats.totals(); let asked = false; try { asked = localStorage.getItem("sg_trainAsked") === "1"; } catch { }
    return !T.trained && !T.games && !asked;
  }
  function offerTraining() {
    try { localStorage.setItem("sg_trainAsked", "1"); } catch { }
    overlay(`<h2>🎓 ${t("firstTitle")}</h2><div class="sub">${t("firstBody")}</div><div class="row"><button class="pri" id="sgo-ft">${t("firstTrain")}</button><button id="sgo-fp">${t("firstPlay")}</button></div>`,
      { kind: "first", focus: "#sgo-ft", back: () => closeOverlay() });
    $("sgo-ft").onclick = () => { closeOverlay(); train(); };
    $("sgo-fp").onclick = () => { closeOverlay(); play(); };
  }

  // ══ Pausa y resultados (encima del juego) ══
  // kind: qué ventana es (pausa, resultados…) · focus: el botón que recibe el foco al abrirse · back: lo que hacen B / Esc
  function overlay(html, { kind = null, focus = null, back = null } = {}) {
    ov.innerHTML = `<div class="box k-${kind || "x"}">${html}</div>`;
    ov.querySelectorAll(".row button").forEach(b => b.classList.add("mb")); ov.classList.remove("sgm-hide");
    ovKind = kind; ovFocus = focus; ovBack = back;
    navOpened(kind === "results" || kind === "trainDone" ? 600 : 0);   // tras la partida, un momento sin aceptar (Espacio es disparar)
  }
  function closeOverlay() { ov.classList.add("sgm-hide"); ovKind = ovFocus = ovBack = null; lastKey = null; }
  function showPause(on) {
    if (!on) { closeOverlay(); return; }
    overlay(`<h2>${t("paused")}</h2><div class="sub">${esc(o.title)}</div>
      <div class="row col"><button class="pri" id="sgo-res">${t("resume")}</button><button id="sgo-ctl">${t("controls")}</button>
      <button id="sgo-set">${t("settings")}</button><button id="sgo-quit">${t("quit")}</button></div>`, { kind: "pause", focus: "#sgo-res", back: () => o.onResume() });
    $("sgo-res").onclick = () => o.onResume();
    $("sgo-quit").onclick = () => {
      overlay(`<h2>${t("quitConfirm")}</h2><div class="sub">${t("quitConfirmSub")}</div><div class="row"><button id="sgo-qy">${t("quitYes")}</button><button class="pri" id="sgo-qn">${t("quitNo")}</button></div>`,
        { kind: "quit", focus: "#sgo-qn", back: () => showPause(true) });
      $("sgo-qy").onclick = () => { closeOverlay(); o.onQuit(); }; $("sgo-qn").onclick = () => showPause(true);
    };
    $("sgo-ctl").onclick = pauseControls;
    $("sgo-set").onclick = pauseSettings;
  }
  // Controles y Ajustes de la pausa. También los abren la rueda dentada y el botón de controles de la barra
  // de arriba del motor (HOOK.openSettings / HOOK.openControls): un solo sitio para los ajustes.
  function pauseControls() {
    overlay(`<h2 style="margin-bottom:12px">${t("controls")}</h2><div id="sgo-ctl-ed" class="sgo-set"></div><div class="row"><button class="pri" id="sgo-b">${t("back")}</button></div>`, { kind: "pauseSub", back: () => showPause(true) });
    controlsEditor($("sgo-ctl-ed")); $("sgo-b").onclick = () => showPause(true);
  }
  function pauseSettings() {
    overlay(`<h2 style="margin-bottom:12px">${t("settings")}</h2><div id="sgo-setbox" class="sgo-set"></div><div class="row"><button class="pri" id="sgo-b">${t("back")}</button></div>`, { kind: "pauseSub", back: () => showPause(true) });
    settingsPanel($("sgo-setbox")); $("sgo-b").onclick = () => showPause(true);
  }
  // Fin de una partida en familia: el tiempo del equipo y los derribos de cada uno
  function showTeam(r, res) {
    const T = res.team, best = [...r.crew].sort((a, b) => b.kills - a.kills), aw = awards(best);
    overlay(`<h2>${t("overTitle")}</h2><div class="sub">${t("gameOver")}</div>
      <div class="res"><div><div class="muted">${t("heldFor")}</div><div><span class="big">${fmtTime(r.time)}</span>${T && T.record ? `<span class="rec">${t("newRecord")}</span>` : ""}</div>
      <div class="muted">${T ? (T.prevBest && !T.record ? t("teamBestWas", { s: fmtTime(T.prevBest.time) }) : "") : t("famOne")}</div>
      <div class="news">${T && T.place ? `<div>🏆 ${t("placeIn", { n: T.place })}</div>` : ""}</div></div>
      <div class="famlist feats">${best.map((p, i) => `<div style="--pc:${p.color}"><b>${esc(p.name)}</b><span>${Object.keys(FEATS).map(k => `<i title="${esc(t("aw" + k.toUpperCase()))}">${FEATS[k][1]} ${p[FEATS[k][0]] || 0}</i>`).join("")}</span>${aw[i].length ? `<p>${aw[i].map(k => `<em>${FEATS[k][1]} ${t("aw" + k.toUpperCase())}</em>`).join("")}</p>` : ""}</div>`).join("")}</div></div>
      ${r.hpLog && r.hpLog.length > 2 ? `<div class="muted">${t("graphTitle")}</div><canvas id="sgo-graph" width="820" height="200" style="width:100%;height:100px;margin:4px 0 10px"></canvas>` : ""}
      <div class="row"><button class="pri" id="sgo-again">${t("again")}</button><button id="sgo-rank">${t("teamRank")}</button><button id="sgo-menu">${t("famRoom")}</button></div>`, { kind: "results", focus: "#sgo-again" });
    if ($("sgo-graph")) drawGraph($("sgo-graph"), r);
    $("sgo-again").onclick = () => { closeOverlay(); o.onAgain(); };
    $("sgo-rank").onclick = () => { closeOverlay(); o.onQuit(); show("teams"); };
    $("sgo-menu").onclick = () => { closeOverlay(); o.onQuit(); };
  }
  function showResults(r, res, training) {
    if (r.crew) { lastResults = [r, res, training]; showTeam(r, res); return; }
    const fmt = fmtTime;
    const kinds = Object.entries(r.killsBy).filter(([k]) => k !== "dummy").map(([k, n]) => `${t("k_" + k)}: ${n}`).join(" · ");
    const news = [
      res.rankUp ? `<div>🎖️ ${t("rankUp", { r: t("rank_" + res.rankUp.id) })}</div>` : "",
      res.place ? `<div>🏆 ${t("placeIn", { n: res.place })}</div>` : "",
      ...res.newAch.map(id => { const a = ACHIEVEMENTS.find(x => x.id === id); return `<div>${a.icon} ${t("newAch")}: <b>${t("a_" + id)}</b></div>`; }),
    ].join("");
    overlay(`<h2>${t("overTitle")}</h2><div class="sub">${t("gameOver")}</div>
      <div class="res"><div><div class="muted">${t("heldFor")}</div><div><span class="big">${fmt(r.time)}</span>${res.record ? `<span class="rec">${t("newRecord")}</span>` : ""}</div>
      <div class="muted">${res.prevBest && !res.record ? t("yourBestWas", { s: fmt(res.prevBest.time) }) : ""}</div>
      <div class="news">${news}</div></div>
      <div><table><tr><td>${t("overKills")}</td><td>${r.kills}</td></tr>
      <tr><td>${t("overAcc")}</td><td>${Math.round(r.accuracy * 100)} %</td></tr><tr><td>${t("overStreak")}</td><td>×${Math.max(1, r.bestStreak)}</td></tr><tr><td>${t("overKits")}</td><td>${r.kits}</td></tr><tr><td>${t("overSaves")}</td><td>${r.saves || 0}</td></tr><tr><td>${t("overLured")}</td><td>${r.lured || 0}</td></tr><tr><td>${t("overUnders")}</td><td>${r.unders || 0}</td></tr>${r.runs ? `<tr><td>${t("overRuns")}</td><td>${r.runs}</td></tr>` : ""}<tr><td>${t("overAA")}</td><td>${r.aaKills || 0}</td></tr>${r.dodged ? `<tr><td>${t("overDodged")}</td><td>${r.dodged}</td></tr>` : ""}${r.perks && r.perks.length ? `<tr><td>${t("overPerks")}</td><td>${r.perks.map(k => `<span title="${esc(t("perk_" + k))}">${PERK_ICON[k] || ""}</span>`).join(" ")}</td></tr>` : ""}
      </table>
      <div class="muted" style="margin-bottom:10px">${kinds}</div>
      ${r.hpLog && r.hpLog.length > 2 ? `<div class="muted">${t("graphTitle")}</div><canvas id="sgo-graph" width="820" height="200" style="width:100%;height:100px;margin:4px 0 10px"></canvas>` : ""}</div></div>
      ${o.canReplay && o.canReplay() ? `<div class="row" style="margin-top:10px"><button id="sgo-replay">${t("rpBtn")}</button></div>` : ""}
      <div class="row"><button class="pri" id="sgo-again">${t("again")}</button><button id="sgo-rank">${t("ranking")}</button><button id="sgo-menu">${t("menu")}</button></div>`,
      { kind: "results", focus: "#sgo-again" });   // sin «atrás»: B (bengalas) o Esc al morir no te sacan de los resultados
    lastResults = [r, res, training];
    if ($("sgo-replay")) $("sgo-replay").onclick = () => { closeOverlay(); o.onReplay(); };
    if ($("sgo-graph")) drawGraph($("sgo-graph"), r);
    $("sgo-again").onclick = () => { closeOverlay(); o.onAgain(); };
    $("sgo-rank").onclick = () => { closeOverlay(); o.onQuit(); show("ranking"); };
    $("sgo-menu").onclick = () => { closeOverlay(); o.onQuit(); };
  }
  let lastResults = null;
  function reopenResults() { if (lastResults) showResults(...lastResults); }
  function showTrainingDone(newAch) {
    overlay(`<h2>🎓 ${t("trainDone")}</h2><div class="sub">${t("trainDoneSub")}</div>
      <div class="news">${newAch.map(id => { const a = ACHIEVEMENTS.find(x => x.id === id); return `<div>${a.icon} ${t("newAch")}: <b>${t("a_" + id)}</b></div>`; }).join("")}</div>
      <div class="row"><button class="pri" id="sgo-play">${t("play")}</button><button id="sgo-menu">${t("menu")}</button></div>`, { kind: "trainDone", focus: "#sgo-play" });
    $("sgo-play").onclick = () => { closeOverlay(); o.onQuit(); play(); };
    $("sgo-menu").onclick = () => { closeOverlay(); o.onQuit(); };
  }

  // ══ Navegación con mando y teclado por los menús y las ventanas ══
  // Solo con un menú o una ventana delante: en vuelo no toca ni el mando ni el teclado.
  // · Cruceta / stick izquierdo / flechas: el foco va al botón más cercano en esa dirección (Tab: en orden).
  // · A / Intro / Espacio: pulsar. B / Esc: atrás (en la pausa, seguir; Esc la quita el motor). Start: lo lleva arcade.js.
  // · En un selector (.seg con una opción elegida) ← → cambian la opción; en un deslizador, el valor; en una lista, la opción.
  // · El mando se lee con requestAnimationFrame solo mientras hay algo abierto, una vez por fotograma (firstPad).
  //   A y B actúan al soltarlos: así, al volver al vuelo, ya no están pulsados (B también es bengalas).
  // · El foco se ve solo al navegar así (body.sg-kn); un clic con el ratón lo esconde.
  const FOCUSABLE = "button, select, input[type=range], [tabindex='0']";
  const PAD = { A: 0, B: 1, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  const rtl = document.documentElement.dir === "rtl";
  let ovKind = null, ovFocus = null, ovBack = null, capturing = false, navMode = false, lastKey = null;
  let navRaf = 0, navCtxWas = null, needFreeze = true, quietUntil = 0;
  let padHeld = new Set(), armed = new Set(), dirHeld = null, dirT = 0;
  const navCtx = () => (!ov.classList.contains("sgm-hide") ? ov : !root.classList.contains("hide") ? side : null);
  const visible = el => !el.disabled && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const focusables = c => [...c.querySelectorAll(FOCUSABLE)].filter(visible);
  const setNavMode = v => { if (navMode !== v) { navMode = v; document.body.classList.toggle("sg-kn", v); } };
  addEventListener("pointerdown", () => setNavMode(false), true);
  addEventListener("gamepadconnected", () => { if (navCtx()) { setNavMode(true); navWake(); } });
  // Lo que tiene el foco se recuerda por su id o su data-…: al redibujarse la pantalla (cada opción la redibuja) vuelve al mismo
  function keyOf(el, c) {
    if (el.id) return "#" + CSS.escape(el.id);
    const anc = el.parentElement && el.parentElement.closest("[id]"), pre = anc && anc !== c && c.contains(anc) ? "#" + CSS.escape(anc.id) + " " : "";
    for (const a of el.attributes) if (a.name.startsWith("data-")) return `${pre}[${a.name}="${CSS.escape(a.value)}"]`;
    return null;
  }
  document.addEventListener("focusin", e => { const c = navCtx(); if (c && c.contains(e.target)) lastKey = keyOf(e.target, c); });
  function focusEl(el) {
    if (!el) return;
    // Al entrar en un selector, el foco va a la opción elegida (así ← → cambian desde ella)
    const seg = el.closest(".seg"), on = seg && seg.querySelector("button.on"), a = document.activeElement;
    if (on && on !== el && visible(on) && !(a && seg.contains(a))) el = on;
    el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function initialFocus(c) {
    const pref = c === ov ? ovFocus : cur === "home" ? ".main" : null, p = pref && c.querySelector(pref);
    if (p && visible(p)) return p;
    const list = focusables(c);
    return list.find(e => !e.classList.contains("back")) || list[0] || null;
  }
  const focused = c => { const a = document.activeElement; return a && a !== document.body && c.contains(a) && visible(a) ? a : null; };
  function ensureFocus(c) {
    const a = focused(c); if (a) return a;
    let el = null;
    if (lastKey) try { el = c.querySelector(lastKey); } catch { el = null; }
    if (!el || !visible(el)) el = initialFocus(c);
    focusEl(el);
    return el;
  }
  // El más cercano en una dirección: distancia en esa dirección + 3 × separación de lado (0 si se solapan)
  function nearest(from, dir, list) {
    const r0 = from.getBoundingClientRect(), cx0 = (r0.left + r0.right) / 2, cy0 = (r0.top + r0.bottom) / 2, vert = dir === "up" || dir === "down";
    let best = null, bs = Infinity;
    for (const el of list) {
      if (el === from) continue;
      const r = el.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      let main, cross, tie;
      if (vert) {
        if ((dir === "down" ? cy - cy0 : cy0 - cy) <= 2) continue;
        main = Math.max(0, dir === "down" ? r.top - r0.bottom : r0.top - r.bottom);
        cross = Math.max(0, Math.max(r.left, r0.left) - Math.min(r.right, r0.right));
        tie = Math.abs(rtl ? r.right - r0.right : r.left - r0.left) * 0.05;   // en una fila, el primero en el sentido de lectura
      } else {
        if ((dir === "right" ? cx - cx0 : cx0 - cx) <= 2) continue;
        cross = Math.max(0, Math.max(r.top, r0.top) - Math.min(r.bottom, r0.bottom));
        if (cross > 0) continue;   // ← → solo dentro de la misma fila
        main = Math.max(0, dir === "right" ? r.left - r0.right : r0.left - r.right);
        tie = Math.abs(cy - cy0) * 0.05;
      }
      const sc = main + cross * 3 + tie;
      if (sc < bs) { bs = sc; best = el; }
    }
    return best;
  }
  function stepSelect(s, d, wrap) {
    const n = s.options.length; if (!n || s.disabled) return;
    const i = wrap ? (s.selectedIndex + d + n) % n : Math.max(0, Math.min(n - 1, s.selectedIndex + d));
    if (i === s.selectedIndex) return;
    s.selectedIndex = i; s.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function afterChange() { const c = navCtx(); if (c) ensureFocus(c); }
  function navDir(dir) {
    const c = navCtx(); if (!c) return;
    const a = focused(c);
    if (!navMode) { setNavMode(true); if (a) return; }   // la primera pulsación solo enseña dónde está el foco
    if (!a) { ensureFocus(c); return; }
    if (dir === "left" || dir === "right") {
      if (a.type === "range") {   // en árabe el deslizador va al revés: → baja
        if ((dir === "right") !== rtl) a.stepUp(); else a.stepDown();
        a.dispatchEvent(new Event("input", { bubbles: true })); a.dispatchEvent(new Event("change", { bubbles: true })); return;
      }
      if (a.tagName === "SELECT") { stepSelect(a, dir === "right" ? 1 : -1, false); afterChange(); return; }
      const seg = a.closest(".seg");
      if (seg && seg.querySelector(".on")) {   // selector: ← → eligen la opción de al lado
        const bs = [...seg.querySelectorAll("button")].filter(visible), i = bs.indexOf(a), nb = bs[i + ((dir === "right") !== rtl ? 1 : -1)];
        if (nb) { lastKey = keyOf(nb, c); nb.click(); if (nb.isConnected) focusEl(nb); else afterChange(); }   // casi siempre se redibuja
        return;
      }
    }
    const nb = nearest(a, dir, focusables(c));
    if (nb) focusEl(nb);
  }
  function navTab(d) {
    const c = navCtx(); if (!c) return;
    setNavMode(true);
    const list = focusables(c); if (!list.length) return;
    const a = focused(c), i = a ? list.indexOf(a) : -1;
    focusEl(list[i < 0 ? 0 : (i + d + list.length) % list.length]);
  }
  function navActivate() {
    const c = navCtx(); if (!c || performance.now() < quietUntil) return;
    setNavMode(true);
    const a = focused(c);
    if (!a) { ensureFocus(c); return; }
    if (a.tagName === "SELECT") { stepSelect(a, 1, true); afterChange(); return; }
    if (a.type === "range") return;
    a.click(); afterChange();
  }
  function navBack() {
    const c = navCtx(); if (!c) return;
    if (c === ov) { if (ovBack) ovBack(); }
    else { const b = side.querySelector(".back"); if (b && visible(b)) b.click(); }
    afterChange();
  }
  // Teclado (en captura: antes que el motor). No actúa mientras se reasigna una tecla.
  const DIRS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  addEventListener("keydown", e => {
    if (capturing || e.ctrlKey || e.altKey || e.metaKey) return;
    const c = navCtx(); if (!c) return;
    const k = e.code, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (DIRS[k]) { eat(); navDir(DIRS[k]); return; }
    if (k === "Tab") { eat(); navTab(e.shiftKey ? -1 : 1); return; }
    if (k === "Enter" || k === "NumpadEnter" || k === "Space") { eat(); if (!e.repeat) navActivate(); return; }
    if (k === "Escape") {
      if (c === ov && ovKind === "pause") return;   // Esc en la pausa: el motor la quita, como siempre
      if (c === ov || side.querySelector(".back")) { eat(); if (!e.repeat) navBack(); }   // con los resultados, Esc no hace nada (ni quita la pausa por debajo)
      return;
    }
    if (k === "KeyR" && c === ov && ovKind === "results") { eat(); if (!e.repeat && performance.now() >= quietUntil && $("sgo-again")) $("sgo-again").click(); }
  }, true);
  // Espacio pulsa el botón al soltarlo: ya se pulsó al bajarlo (arriba), así que se anula
  addEventListener("keyup", e => { if (!capturing && e.code === "Space" && navCtx()) e.preventDefault(); }, true);
  // Mando
  function freeze(gp) {   // lo que ya estaba pulsado al abrirse algo no cuenta hasta soltarlo
    padHeld = new Set(); armed = new Set();
    if (gp) gp.buttons.forEach((b, i) => { if (b.pressed) padHeld.add(i); });
    dirHeld = gp ? padDir(gp) : null; dirT = Infinity;
  }
  function padDir(gp) {
    const p = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    if (p(PAD.UP)) return "up"; if (p(PAD.DOWN)) return "down"; if (p(PAD.LEFT)) return "left"; if (p(PAD.RIGHT)) return "right";
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (Math.max(Math.abs(ax), Math.abs(ay)) < 0.5) return null;   // zona muerta
    return Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? "right" : "left") : (ay > 0 ? "down" : "up");
  }
  function navWake() { if (!navRaf) navRaf = requestAnimationFrame(navLoop); }
  function navLoop(now) {
    navRaf = 0;
    const c = navCtx(); if (!c) { navCtxWas = null; needFreeze = true; return; }   // nada abierto: se deja de mirar el mando
    navRaf = requestAnimationFrame(navLoop);
    const gp = firstPad();
    if (c !== navCtxWas) { navCtxWas = c; needFreeze = true; }
    if (navMode) ensureFocus(c);
    if (!gp) return;
    if (needFreeze || capturing) { needFreeze = false; freeze(gp); return; }
    for (const i of [PAD.A, PAD.B]) {
      const p = !!(gp.buttons[i] && gp.buttons[i].pressed);
      if (p && !padHeld.has(i)) { padHeld.add(i); armed.add(i); }
      else if (!p && padHeld.has(i)) { padHeld.delete(i); if (armed.delete(i)) { if (i === PAD.A) navActivate(); else navBack(); } }
    }
    const dir = padDir(gp);
    if (!dir) { dirHeld = null; return; }
    if (dir !== dirHeld) { dirHeld = dir; dirT = now + 380; navDir(dir); }
    else if (now >= dirT) { dirT = now + 180; navDir(dir); }   // mantenido: repite
  }
  // Al abrir una ventana: foco en su botón principal (en los resultados, «Otra vez»)
  function navOpened(quietMs) {
    lastKey = null; needFreeze = true; quietUntil = performance.now() + quietMs;
    if (firstPad()) setNavMode(true);
    focusEl(initialFocus(ov));
    // Controles y Ajustes de la pausa se rellenan justo después de abrir la ventana: entonces, a lo primero de dentro
    if (!ovFocus) queueMicrotask(() => { if (navCtx() === ov) focusEl(initialFocus(ov)); });
    navWake();
  }
  // Al cambiar de pantalla del menú: foco en lo primero útil (si se redibuja la misma, se queda donde estaba)
  function navScreen(fresh) {
    if (navCtx() !== side) { navWake(); return; }
    if (fresh) { lastKey = null; needFreeze = true; if (firstPad()) setNavMode(true); focusEl(initialFocus(side)); }
    else if (navMode) ensureFocus(side);
    navWake();
  }

  o.applySettings(settings);
  return { show, hide, showPause, pauseSettings, pauseControls, showResults, reopenResults, showTrainingDone, closeOverlay, settings,
    get current() { return cur; }, get overlayKind() { return navCtx() === ov ? ovKind : null; } };
}
