/* Genera el tablero fuera del hilo principal: en Maestro «sin adivinar» puede tardar más de un segundo
 * y, hecho en la página, congelaría la interfaz.
 * Entrada: {id, level, first, opts}  ·  Salida: {id, result} o {id, error}
 */
importScripts('engine/mines-engine.js');

self.onmessage = (e) => {
  const m = e.data || {};
  try {
    self.postMessage({ id: m.id, result: self.MinesEngine.generate(m.level, m.first, m.opts) });
  } catch (err) {
    self.postMessage({ id: m.id, error: String((err && err.message) || err) });
  }
};
