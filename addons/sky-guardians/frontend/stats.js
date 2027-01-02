/* ═══════════════════════════════════════════════════════════════════════════
   🏆 Arcade Flow Sky Defender — partidas, ranking, logros y rangos
   Todo en el almacenamiento del addon (/api/addons/sky-guardians/storage, en los datos de Offlined).
   Cada partida guarda el perfil de Offlined que la jugó (id y nombre): el ranking puede verse de todos
   (ranking familiar) o solo del perfil activo.
   ═══════════════════════════════════════════════════════════════════════════ */

import { TELE, roomCode } from "./family.js";

const ID = "sky-guardians";
const MAX_RUNS = 300;

// Rangos de piloto por el mejor tiempo aguantado (min). wave: la oleada que pedían hasta la
// 1.5; quien ya tenía un rango con aquellas reglas lo conserva
export const RANKS = [
  { id: "cadet", min: 0, wave: 0 }, { id: "pilot", min: 3, wave: 5 }, { id: "lieutenant", min: 6, wave: 10 },
  { id: "captain", min: 10, wave: 15 }, { id: "ace", min: 15, wave: 20 }, { id: "guardian", min: 20, wave: 30 },
];
// T: acumulados del perfil (bestTime en segundos; bestWave, de las partidas por oleadas)
export function rankFor(T) { let r = RANKS[0]; for (const k of RANKS) if ((T.bestTime || 0) >= k.min * 60 || (T.bestWave || 0) >= k.wave) r = k; return r; }
export function nextRank(T) { return RANKS[RANKS.indexOf(rankFor(T)) + 1] || null; }
export const fmtTime = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
const mins = (r, n) => (r.time || 0) >= n * 60;

// 30 logros, más los retirados (old: de los modos, naves, dificultades y puntos de antes; ya no se pueden ganar y solo los ve quien los tiene). test(run, tot, ctx): run = la partida que acaba de terminar, tot = acumulados del perfil (ya con ella)
export const ACHIEVEMENTS = [
  { id: "first_blood", icon: "🎯", test: (r, T) => T.kills >= 1 },
  { id: "wave5", icon: "⏳", test: r => mins(r, 3) },
  { id: "wave10", icon: "🧱", test: r => mins(r, 6) },
  { id: "wave15", icon: "🛡️", test: r => mins(r, 10) },
  { id: "wave20", icon: "🏅", test: r => mins(r, 15) },
  { id: "wave30", icon: "👑", test: r => mins(r, 20) },
  { id: "boss1", icon: "💥", test: (r, T) => (T.killsBy.boss || 0) >= 1 },
  { id: "boss5", icon: "☄️", test: (r, T) => (T.killsBy.boss || 0) >= 5 },
  { id: "drones100", icon: "🐝", test: (r, T) => (T.killsBy.drone || 0) >= 100 },
  { id: "kills500", icon: "✈️", test: (r, T) => T.kills >= 500 },
  { id: "streak4", icon: "🔥", test: r => r.bestStreak >= 4 },
  { id: "kit1", icon: "🔧", test: (r, T) => T.kits >= 1 },
  { id: "kits10", icon: "🧰", test: r => r.kits >= 10 },
  { id: "perfect5", icon: "🛡️", test: r => (r.perfectT || 0) >= 180 },
  { id: "perfect10", icon: "🏯", test: r => (r.perfectT || 0) >= 360 },
  { id: "survive30", icon: "⏱️", test: r => mins(r, 30) },
  { id: "sharpshooter", icon: "🎖️", test: r => r.shots >= 200 && r.accuracy >= 0.5 },
  { id: "cruise10", icon: "🚀", test: (r, T) => (T.killsBy.cruise || 0) >= 10 },
  { id: "heli20", icon: "🚁", test: (r, T) => (T.killsBy.heli || 0) >= 20 },
  { id: "bomber20", icon: "💣", test: (r, T) => (T.killsBy.bomber || 0) >= 20 },
  { id: "hard10", icon: "⚔️", old: true, test: () => false },
  { id: "both_planes", icon: "🛩️", old: true, test: () => false },
  { id: "score100k", icon: "💯", old: true, test: () => false },
  { id: "games10", icon: "🎮", test: (r, T) => T.games >= 10 },
  { id: "last_stand", icon: "🗼", test: r => r.lastStand },
  { id: "trained", icon: "🎓", test: (r, T) => !!T.trained },
  { id: "short_win", icon: "🏁", old: true, test: () => false },
  { id: "short_hard", icon: "🏆", old: true, test: () => false },
  { id: "daily1", icon: "📅", old: true, test: () => false },
  { id: "daily7", icon: "🗓️", old: true, test: () => false },
  // v1.1
  { id: "flares10", icon: "🎆", test: (r, T) => (T.dodged || 0) >= 10 },
  // v2.1
  { id: "lure3", icon: "🧲", test: r => (r.lured || 0) >= 3 },
  { id: "lure25", icon: "🎣", test: (r, T) => (T.lured || 0) >= 25 },
  { id: "under15", icon: "🌉", test: r => (r.unders || 0) >= 15 },
  { id: "bossave", icon: "🛣️", test: r => (r.bossAve || 0) >= 1 },
  { id: "flow1", icon: "💫", test: r => (r.runs || 0) >= 1 },
  { id: "flow4", icon: "🌀", test: r => (r.runs || 0) >= 4 },
  { id: "monument10", icon: "🏛️", old: true, test: () => false },
  { id: "night10", icon: "🦉", old: true, test: () => false },
];

// Registro de rendimiento (perf.js) solo para depurar: panel.html?perf o
// localStorage «sg-perf» = "1". Antes se guardaba en cada partida (~240 KB, con
// el nombre de la tarjeta gráfica) en el almacén del addon.
export const PERF_DEBUG = (() => {
  try { return new URLSearchParams(location.search).has("perf") || localStorage.getItem("sg-perf") === "1"; } catch { return false; }
})();

// Reglas de puntuación: cada vez que cambian, las partidas nuevas no se comparan con las de antes. Las anteriores
// siguen en el historial y cuentan para logros y rango. 1 = hasta la 1.2 (sin «rules») · 2 = 1.3 (arena, puertas Flow,
// vuelo rasante, reto diario en la arena) · 3 = 1.4 (racha, oleadas finales, jefe y bonus de la torre nuevos) · 4 = 2.0 (survival sin pausas: cuenta el tiempo, no los puntos; no se publicó) ·
// 5 = 2.0 final (una sola partida posible: misma ciudad, nave, dificultad y tiempo, sin compañero) ·
// 6 = 2.1 en pruebas (se vuela entre los edificios: enemigos por las avenidas, peligro arriba, turbo y derrape) ·
// 7 = 2.1 (el ataque, los premios y las ventajas que se ofrecen son los mismos en todas las partidas; recorridos Flow) ·
// 8 = 3.0 («Duelos»: menos enemigos a la vez, más resistentes)
export const RULES = 8;
const sameRules = r => (r.rules || 1) === RULES;
// Mejor partida de cada perfil (data.bests[uid]["survival|normal"]): no se recorta con el tope de MAX_RUNS, así un
// récord antiguo no desaparece del ranking. Las claves de otros modos y dificultades son de versiones anteriores
const bestKey = r => `${r.mode || "survival"}|${r.diff || ""}`;
function beats(r, cur) {
  if (!cur) return true;
  if (sameRules(r) !== sameRules(cur)) return sameRules(r);   // las reglas de ahora mandan sobre las de antes
  return sameRules(r) ? r.time > cur.time : (r.score || 0) > (cur.score || 0);
}
const runId = r => `${r.uid}|${r.date}|${r.time}`;

export function createStats() {
  let data = { v: 1, runs: [], totals: {}, ach: {}, bests: {} };
  let user = { id: "local", name: "" };
  // Solo se guarda si el almacén se leyó bien: si la lectura falló (backend
  // ocupado, error), guardar los valores por defecto borraría para siempre el
  // ranking y los logros de toda la familia.
  let loaded = false;
  const ready = (async () => {
    try { const s = await fetch("/api/users/session").then(r => r.json()); const u = (s.users || []).find(x => x.id === (s.active || s.last_user)); if (u) user = { id: u.id, name: u.name, color: u.color }; } catch { }
    try {
      const res = await fetch(`/api/addons/${ID}/storage`);
      if (res.ok) {
        const r = await res.json();
        if (r && r.data && r.data.v) data = Object.assign(data, r.data);
        // Migración: las versiones anteriores no guardaban las mejores aparte; se sacan de las partidas que queden
        if (!(r && r.data && r.data.bests && typeof r.data.bests === "object")) { data.bests = {}; for (const x of data.runs || []) keepBest(x); }
        loaded = true;
      }
    } catch { }
  })();
  // El ordenador y la tele pueden tener el juego abierto a la vez: se guarda sobre lo último que haya, sin perder los
  // récords de equipo que haya puesto la otra pantalla. La tele solo añade esos: lo demás es del ordenador.
  let saving = Promise.resolve();
  const save = () => (saving = saving.then(async () => {
    if (!loaded) return;
    await latest();
    if (!PERF_DEBUG) delete data.perf;   // limpia el registro que guardaban las versiones anteriores
    return fetch(`/api/addons/${ID}/storage`, { method: "POST", headers: { "Content-Type": "application/json", ...(TELE ? { "X-Room": roomCode() } : {}) }, body: JSON.stringify({ data }) }).catch(() => { });
  }));
  /** Los récords de equipo que haya guardado la otra pantalla. Devuelve si había alguno nuevo */
  async function latest() {
    try {
      const r = await fetch(`/api/addons/${ID}/storage`).then(x => (x.ok ? x.json() : null)), now = r && r.data;
      if (!now || !now.v) return false;
      const mine = data.teams || [], had = new Set(mine.map(x => x.date)), more = (now.teams || []).filter(x => !had.has(x.date));
      if (TELE) data = Object.assign({}, data, now);
      if (mine.length + more.length) data.teams = [...mine, ...more].sort(byTeam).slice(0, 50);
      return more.length > 0;
    } catch { return false; }
  }
  const byTeam = (a, b) => (sameRules(b) - sameRules(a)) || b.time - a.time || b.kills - a.kills;
  const tot = uid => (data.totals[uid] ||= { games: 0, kills: 0, killsBy: {}, kits: 0, time: 0, bestWave: 0, bestScore: 0, trained: false });
  const achOf = uid => (data.ach[uid] ||= {});
  function keepBest(r) {
    if (!r || !r.uid) return;
    const m = (data.bests[r.uid] ||= {}), k = bestKey(r);
    if (beats(r, m[k])) m[k] = r;
  }
  // Partidas para el ranking: las guardadas más las mejores de cada perfil (sin repetir las que están en las dos)
  function pool() {
    const out = data.runs.slice(), seen = new Set(out.map(runId));
    for (const m of Object.values(data.bests || {})) for (const r of Object.values(m)) if (r && !seen.has(runId(r))) { seen.add(runId(r)); out.push(r); }
    return out;
  }

  return {
    ready, latest,
    get user() { return user; },
    /** Mejor partida del perfil activo */
    best() { return pool().filter(r => sameRules(r) && r.uid === user.id).reduce((b, r) => (!b || r.time > b.time ? r : b), null); },
    /** «Jugar en familia»: récords de equipo (de 2 a 4 pilotos), aparte de los individuales y sin tocar logros ni rangos */
    topTeams() { return (data.teams || []).filter(sameRules).slice(0, 10); },
    bestTeam() { return this.topTeams()[0] || null; },
    addTeam(r) {
      const prevBest = this.bestTeam();
      const run = { date: new Date().toISOString(), time: r.time, kills: r.kills, n: r.crew.length, team: r.crew.map(c => ({ name: c.name, color: c.color, uid: c.uid, kills: c.kills })), rules: RULES };
      data.teams = [...(data.teams || []), run].sort(byTeam).slice(0, 50);
      save();
      return { run, record: !prevBest || run.time > prevBest.time, prevBest, place: this.topTeams().indexOf(run) + 1 };
    },
    totals() { return tot(user.id); },
    achievements() { return achOf(user.id); },
    rank() { return rankFor(tot(user.id)); },
    /** Ranking: las 10 mejores; mine = solo del perfil activo */
    top(mine = false) {
      let l = pool().filter(r => sameRules(r) && (!mine || r.uid === user.id));
      l.sort((a, b) => b.time - a.time || b.kills - a.kills);
      if (!mine) { const seen = new Set(); l = l.filter(r => !seen.has(r.uid) && seen.add(r.uid)); }   // familia: la mejor de cada uno
      return l.slice(0, 10);
    },
    /** ¿Hay partidas con reglas anteriores a las de ahora? (para avisar en el ranking) */
    hasOldRuns() { return data.runs.some(r => !sameRules(r)); },
    history(n = 20) { return data.runs.filter(r => r.uid === user.id).slice(-n).reverse(); },
    /** Guarda la partida; devuelve { run, record, place, newAch: [ids], rankUp } */
    addRun(stats, extra) {
      const { hpLog, waveTimes, ...keep } = stats;   // la gráfica de la torre no se guarda (solo para los resultados)
      const run = { uid: user.id, name: user.name, date: new Date().toISOString(), ...extra, ...keep, rules: RULES };
      const prevBest = this.best();
      const T = tot(user.id), rank0 = rankFor(T);
      T.games++; T.kills += run.kills; T.kits += run.kits; T.time += run.time;
      T.dodged = (T.dodged || 0) + (run.dodged || 0); T.lured = (T.lured || 0) + (run.lured || 0);
      for (const [k, n] of Object.entries(run.killsBy)) T.killsBy[k] = (T.killsBy[k] || 0) + n;
      T.bestTime = Math.max(T.bestTime || 0, run.time);
      keepBest(run);
      data.runs.push(run); if (data.runs.length > MAX_RUNS) data.runs.splice(0, data.runs.length - MAX_RUNS);
      const newAch = this.checkAch(run);
      const place = this.top().indexOf(run) + 1;
      save();
      const rank1 = rankFor(T);
      return { run, record: !prevBest || run.time > prevBest.time, prevBest, place, newAch, rankUp: rank1.id !== rank0.id ? rank1 : null };
    },
    checkAch(run) {
      const A = achOf(user.id), T = tot(user.id), out = [];
      for (const a of ACHIEVEMENTS) if (!A[a.id] && a.test(run || {}, T)) { A[a.id] = new Date().toISOString(); out.push(a.id); }
      return out;
    },
    /** Registro de rendimiento de la última partida (perf.js): data.perf, para encontrar tirones */
    savePerf(r) { if (!PERF_DEBUG) return; data.perf = r; save(); },
    /** Entrenamiento terminado */
    trained() { const T = tot(user.id); T.trained = true; const n = this.checkAch({ killsBy: {} }); save(); return n; },
  };
}
