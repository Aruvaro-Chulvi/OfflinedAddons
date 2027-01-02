/* ═══════════════════════════════════════════════════════════════════════════
   ⛶ Arcade Flow Sky Defender — pantalla completa dentro de Offlined
   Al abrir el juego se pide a Offlined la pantalla completa (panel.html ya la pide al cargar): solo se ve el juego, sin la
   cabecera ni el pie. «Salir», al final del menú, la quita y vuelven a verse; el juego sigue abierto.
   Offlined la pone sobre el marco del addon (script.js: requestFullscreen / exitFullscreen) y avisa con fullscreenState.
   El navegador puede negarla si no hay un gesto reciente: entonces se pide otra vez con el primer clic o tecla.
   Mientras dura, Esc es de los menús y la pausa del juego (Keyboard Lock). Si aun así se pierde en plena partida sin haberlo
   pedido, onLost pone la pausa y el siguiente clic la recupera; si pasa en el menú, vale como «Salir».
   ═══════════════════════════════════════════════════════════════════════════ */
export function createFull() {
  const inside = parent !== window;
  const frame = (() => { try { return window.frameElement; } catch { return null; } })();
  const isOn = () => { try { return !!frame && parent.document.fullscreenElement === frame; } catch { return false; } };
  const ask = on => { try { parent.postMessage({ action: on ? "requestFullscreen" : "exitFullscreen" }, location.origin); } catch { } };
  // Solo en el panel de addons de Offlined: en otro sitio (pruebas, pestaña suelta) nadie contesta al aviso
  const full = { on: isOn(), can: inside && !!frame && frame.id === "addonPanelFrame", onChange: null, onLost: null, set(v) { want = false; asked = !v; ask(v); } };
  let want = full.can && !full.on, asked = false;
  function sync() {
    const v = isOn();
    if (v) want = false;
    try { const kb = parent.navigator.keyboard; if (kb) { if (v) kb.lock(["Escape"]).catch(() => { }); else kb.unlock(); } } catch { }
    const lost = full.on && !v && !asked;
    full.on = v; asked = false;
    if (lost && full.onLost && full.onLost()) want = true;
    full.onChange && full.onChange();
  }
  addEventListener("message", e => { if (e.source === parent && e.data && e.data.type === "fullscreenState") sync(); });
  const retry = e => { if (e.isTrusted && e.code !== "Escape" && want && !isOn()) { want = false; ask(true); } };
  for (const ev of ["pointerup", "keydown"]) addEventListener(ev, e => { if (!(e.target && e.target.closest && e.target.closest("#sgm-exit"))) retry(e); }, true);
  if (full.can) { if (want) ask(true); sync(); }
  return full;
}
