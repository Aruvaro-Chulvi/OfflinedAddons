/* Runs the circuit generator off the main thread, in time slices so it can share the CPU and be stopped.
 * Messages in:  {type:'generate', id, level, seed, slice?, rest?}  ·  {type:'cancel'}
 *               {type:'pause'} · {type:'resume'} · {type:'speed', slice, rest}  (the job in progress)
 * Messages out: {type:'progress', id, info}  ·  {type:'done', id, result}  ·  {type:'error', id, message}
 */
importScripts('engine/circuit-engine.js');

let job = null;

// un solo temporizador por encargo: pausar/reanudar/cambiar de ritmo no debe lanzar dos bucles a la vez
function schedule(j, ms) { clearTimeout(j.timer); j.timer = setTimeout(run, ms); }

self.onmessage = (e) => {
  const m = e.data || {};
  if (m.type === 'cancel') { if (job) clearTimeout(job.timer); job = null; return; }
  if (m.type === 'pause') { if (job) { job.paused = true; clearTimeout(job.timer); } return; }
  if (m.type === 'resume') { if (job && job.paused) { job.paused = false; schedule(job, 0); } return; }
  if (m.type === 'speed') {
    if (job) { job.slice = m.slice || 60; job.rest = m.rest || 0; if (!job.paused) schedule(job, 0); }
    return;
  }
  if (m.type === 'generate') {
    if (job) clearTimeout(job.timer);
    job = { id: m.id, it: self.CircuitEngine.generate(m.level, m.seed >>> 0), slice: m.slice || 60, rest: m.rest || 0, paused: false, timer: 0 };
    schedule(job, 0);
  }
};

function run() {
  const j = job;
  if (!j || j.paused) return;
  const t0 = Date.now();
  let r = null;
  try {
    while (Date.now() - t0 < j.slice) {
      r = j.it.next();
      if (r.done) {
        if (job === j) { job = null; self.postMessage({ type: 'done', id: j.id, result: r.value }); }
        return;
      }
    }
  } catch (err) {
    if (job === j) job = null;
    self.postMessage({ type: 'error', id: j.id, message: String(err && err.message || err) });
    return;
  }
  if (job !== j) return;
  self.postMessage({ type: 'progress', id: j.id, info: r && r.value });
  if (!j.paused) schedule(j, j.rest);
}
