/* ═══════════════════════════════════════════════════════════════════════════
   🎛️ Arcade Flow Sky Defender — asignación de controles (teclado y mando), reasignable desde el menú
   Se guarda en este equipo (localStorage). Los mandos arcade (arcade.js) y el combate (combat.js) leen de aquí.
   El ratón (apuntar, clic izquierdo/derecho) no se reasigna.
   ═══════════════════════════════════════════════════════════════════════════ */

const LS = "sg_bindings";
// Acciones: teclado (códigos de tecla, varias por acción) y mando (índice de botón, uno por acción)
export const ACTIONS = ["fire1", "fire2", "target", "flare", "callWave", "accel", "brake", "up", "down", "left", "right", "cam", "pause"];
const DEFAULT = {
  kb: { fire1: ["Space"], fire2: ["KeyV"], target: ["Tab", "KeyE"], flare: ["KeyF"], callWave: ["KeyN"], accel: ["KeyW", "ShiftLeft"], brake: ["KeyS", "ControlLeft"],
        up: ["ArrowDown"], down: ["ArrowUp"], left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], cam: ["KeyC"], pause: ["Escape"] },
  pad: { fire1: 7, fire2: 6, target: 3, flare: 1, callWave: 2, accel: 5, brake: 4, cam: 12, pause: 9 },
};
// Lo que no se puede tocar: Escape (pausa del motor) y las del motor que no conviene pisar
export const KB_FIXED = { pause: true };
export const PAD_ACTIONS = ["fire1", "fire2", "target", "flare", "callWave", "accel", "brake", "cam", "pause"];

const B = JSON.parse(JSON.stringify(DEFAULT));
try {
  const s = JSON.parse(localStorage.getItem(LS) || "null");
  if (s && s.kb) for (const a of ACTIONS) if (Array.isArray(s.kb[a]) && s.kb[a].length) B.kb[a] = s.kb[a].slice(0, 2);
  if (s && s.pad) for (const a of PAD_ACTIONS) if (Number.isInteger(s.pad[a])) B.pad[a] = s.pad[a];
} catch { }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(B)); } catch { } };

export const bindings = B;   // objeto vivo: quien lo lee ve siempre lo último
export const kbHas = (action, code) => B.kb[action].includes(code);
export function kbAny(action, keys) { return B.kb[action].some(c => keys.has(c)); }
/** Asigna una tecla a una acción (la quita de cualquier otra para que no haya dos acciones en la misma) */
export function setKey(action, code) {
  if (KB_FIXED[action]) return;
  for (const a of ACTIONS) if (a !== action) B.kb[a] = B.kb[a].filter(c => c !== code);
  for (const a of ACTIONS) if (!B.kb[a].length) B.kb[a] = DEFAULT.kb[a].filter(c => c !== code).slice(0, 1);
  B.kb[action] = [code];
  save();
}
export function setPad(action, index) {
  for (const a of PAD_ACTIONS) if (a !== action && B.pad[a] === index) B.pad[a] = B.pad[action];   // intercambio
  B.pad[action] = index; save();
}
export function resetBindings() { const d = JSON.parse(JSON.stringify(DEFAULT)); B.kb = d.kb; B.pad = d.pad; save(); }

// Nombres para mostrar
const KEY_NAMES = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", ShiftLeft: "Shift", ShiftRight: "Shift", ControlLeft: "Ctrl", ControlRight: "Ctrl",
  AltLeft: "Alt", Escape: "Esc", Tab: "Tab", Enter: "Enter", Backspace: "⌫" };
export function keyName(code, t) {
  if (code === "Space") return t ? t("kSpace") : "Space";
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return "Num " + code.slice(6);
  return code;
}
const PAD_NAMES = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "Back", "Start", "L3", "R3", "↑", "↓", "←", "→", "Home"];
export const padName = i => PAD_NAMES[i] || "B" + i;

// El mando con el que se juega, el mismo para todo (vuelo, armas, menús, entrenamiento y vibración). Con varios
// conectados (la Steam Deck crea uno virtual además del suyo) cada módulo cogía uno distinto. Regla única: el último
// que se ha usado (un botón o un stick que se acaba de mover); si ninguno se ha tocado o ese se desconecta, el primero
// conectado. Se lee como mucho una vez por fotograma: navigator.getGamepads() crea una lista nueva en cada llamada.
let padT = -1, padV = null, padIdx = -1;
const padBusy = new Map();   // índice del mando → ¿tenía algo pulsado en la lectura anterior? (para ver lo que se acaba de tocar)
function padActive(gp) {
  for (const b of gp.buttons) if (b && (b.pressed || b.value > 0.5)) return true;
  // Ejes: solo los sticks del mapeo estándar (en otros mapeos hay ejes que descansan en −1, como los gatillos)
  if (gp.mapping === "standard") for (let i = 0; i < 4 && i < gp.axes.length; i++) if (Math.abs(gp.axes[i]) > 0.5) return true;
  return false;
}
export function firstPad() {
  const now = performance.now();
  if (now - padT < 4) return padV;
  padT = now; padV = null;
  const list = navigator.getGamepads ? navigator.getGamepads() : null;
  if (!list) return null;
  let first = null, cur = null, touched = null;
  for (let i = 0; i < list.length; i++) {
    const gp = list[i];
    if (!gp || gp.connected === false) { padBusy.delete(i); continue; }
    if (!first) first = gp;
    if (gp.index === padIdx) cur = gp;
    const act = padActive(gp), was = padBusy.get(gp.index) || false;
    padBusy.set(gp.index, act);
    if (act && !was && !touched) touched = gp;   // se acaba de tocar (un botón atascado no roba el mando)
  }
  // Cambia al que se acaba de tocar solo si el de ahora no se está usando a la vez (los dos de la Deck van juntos)
  const pick = touched && (!cur || !padActive(cur)) ? touched : cur || first;
  padIdx = pick ? pick.index : -1; padV = pick;
  return padV;
}
