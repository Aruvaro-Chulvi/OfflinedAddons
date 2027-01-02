/* ═══════════════════════════════════════════════════════════════════════════
   📱 Arcade Flow Sky Defender — «Jugar en familia»: la sala y los móviles
   /api/race/open (núcleo de Offlined, features/race_server.py, el mismo servidor que Offlined Karts) abre la sala en la
   red de casa; esta pantalla se conecta a su WebSocket. Por ahí llegan los pilotos y lo que pulsan, y desde aquí se
   manda a cada móvil lo suyo (vida, cohetes, ventajas para elegir). La partida la lleva y la dibuja solo esta pantalla.
   ═══════════════════════════════════════════════════════════════════════════ */
const ADDON = "sky-guardians", HEADERS = { "Content-Type": "application/json" };
const BIT = { f1: 1, f2: 2, b: 4, k: 8, fl: 16, tg: 32, cm: 64 };
const IDLE = { x: 0, y: 0 }; for (const k in BIT) IDLE[k] = false;

/** Menciones del final: quién ha hecho más de cada cosa (si empatan, todos los que empatan). [i] → ["k", "l"…] */
export const FEATS = { k: ["kills", "🎯"], l: ["lured", "🏙️"], u: ["unders", "🌉"], s: ["saves", "🗼"] };
export function awards(crew) {
  const out = crew.map(() => []);
  if (crew.length > 1) for (const k in FEATS) { const f = FEATS[k][0], m = Math.max(...crew.map(c => c[f] || 0)); if (m > 0) crew.forEach((c, i) => { if ((c[f] || 0) === m) out[i].push(k); }); }
  return out;
}

/** ¿Esta pantalla es el navegador de la tele? El mismo servidor de la sala le da el juego; entra con el código de la sala. */
export const TELE = new URLSearchParams(location.search).has("tele");
const KEY = "sg_tele";
let code = ""; if (TELE) try { code = sessionStorage.getItem(KEY) || ""; } catch { }
/** El código de la sala, para guardar los récords desde la tele */
export const roomCode = () => code;

export function createFamily({ lang, onAgain, onTaken = () => { } }) {
  const F = { tele: TELE, info: null, players: [], crew: [], max: 4, error: "", phase: "lobby", onChange: () => { } };
  let ws = null, closed = true, fails = 0, hb = 0, last = null, inputs = new Map(), opening = null;
  const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const setPhase = (phase, info) => { F.phase = phase; last = { t: "phase", phase, info }; send(last); };

  async function ask() {
    if (TELE) {
      const r = await fetch(`/api/race/screen?c=${encodeURIComponent(code)}`);
      const info = r.ok ? await r.json() : null;
      if (!info || info.addon !== ADDON) { code = ""; try { sessionStorage.removeItem(KEY); } catch { } throw new Error("code"); }
      return info;
    }
    const r = await fetch("/api/race/open", { method: "POST", headers: HEADERS, body: JSON.stringify({ lang, addon: ADDON }) });
    if (!r.ok) throw new Error("no_port");
    const info = await r.json();
    if (info.addon !== ADDON) throw new Error("old_server");
    return info;
  }
  /** En la tele: el código que se ve en el ordenador */
  function enter(c) {
    const typed = code = String(c || "").trim().toUpperCase(); if (code.length !== 4) { F.error = "badcode"; F.onChange(); return; }
    return open().then(() => { if (F.info) try { sessionStorage.setItem(KEY, typed); } catch { } });
  }
  function open() {
    if (!closed && F.info) return Promise.resolve();
    if (opening) return opening;
    if (TELE && !code) { F.error = "code"; F.onChange(); return Promise.resolve(); }
    closed = false; F.error = ""; fails = 0;
    return (opening = ask().then(info => { if (closed) return; F.info = info; F.max = info.max || 4; setPhase("lobby"); connect(); }, e => { closed = true; F.error = !TELE ? "open" : e.message === "code" ? "badcode" : "open"; }).finally(() => { opening = null; F.onChange(); }));
  }
  function connect() {
    if (closed || !F.info) return;
    const w = ws = new WebSocket(F.info.tv);
    w.onopen = () => { fails = 0; if (last) send(last); clearInterval(hb); hb = setInterval(() => send({ t: "hb" }), 10000); };
    w.onmessage = e => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.t === "fly") inputs.set(d.id, { x: d.x, y: d.y, f: d.f, at: performance.now() });
      else if (d.t === "players") { F.players = d.players || []; F.onChange(); }
      else if (d.t === "perk") { const c = F.crew.find(p => p.id === d.id); if (c) c.src.chosen(d.i, d.n); }
      else if (d.t === "vote") { if (F.phase === "results" && F.crew.some(p => p.id === d.id)) onAgain(); }
      else if (d.t === "handover") { closed = true; F.info = null; F.players = []; F.error = "taken"; onTaken(); F.onChange(); }   // otra pantalla (la tele, el ordenador u otra ventana) se ha quedado con la sala
    };
    w.onclose = () => {
      if (ws === w) { ws = null; clearInterval(hb); }
      if (closed) return;
      // Tres fallos seguidos: la sala ya no está (Offlined reiniciado, o cerrada por inactividad): se pide otra
      if (++fails < 3) setTimeout(connect, 1500);
      else setTimeout(async () => { if (closed) return; try { const i = await ask(); if (closed) return; if (!F.info || i.code !== F.info.code) F.players = []; F.info = i; F.onChange(); } catch (e) { if (TELE && e.message === "code") { closed = true; F.info = null; F.players = []; F.error = "code"; onTaken(); F.onChange(); return; } } connect(); }, Math.min(10000, 1500 * fails));
    };
  }
  function close() {
    if (F.error === "taken") F.error = "";   // al volver a entrar, se pide otra vez
    if (closed) return;
    closed = true; clearInterval(hb); if (ws) try { ws.close(); } catch { }
    ws = null; F.info = null; F.players = []; F.crew = []; inputs.clear(); last = null;
    if (!TELE) fetch("/api/race/close", { method: "POST" }).catch(() => { });   // la tele solo se va: la sala es del ordenador
  }
  addEventListener("pagehide", () => { if (!closed && !TELE) fetch("/api/race/close?grace=25", { method: "POST", keepalive: true }).catch(() => { }); });

  // El mando de un piloto, para el combate (C.src): read() lo que pulsa ahora; pick() la ventaja elegida en el móvil (−1: ninguna)
  function source(id) {
    const now = { ...IDLE }; let offer = null, n = 0, want = -1, bz = 0;
    return {
      off: true,
      read() {
        const v = inputs.get(id); this.off = !v || performance.now() - v.at > 1000;   // más de 1 s sin noticias: se ha cortado, y suelta todo
        if (this.off) return Object.assign(now, IDLE);
        now.x = v.x; now.y = v.y; for (const k in BIT) now[k] = !!(v.f & BIT[k]);
        return now;
      },
      offer(list) { offer = list; want = -1; n++; },
      chosen(i, of) { if (offer && of === n) want = i; },
      pick() { const w = want; want = -1; return w; },
      get offered() { return offer ? { n, l: offer.map(o => [o.icon, o.name, o.desc, o.lv]) } : null; },
      buzz(a, b, ms) { const t = performance.now(); if (Math.max(a, b) < 0.2 || t - bz < 150) return;   // los toques flojos (cada disparo del cañón) no: el móvil vibraría sin parar
        bz = t; send({ t: "ev", id, k: Math.min(400, Math.round(ms * Math.max(a, b, 0.3))) }); },
    };
  }
  /** Quiénes juegan: los que están conectados al empezar (y los mismos en «Otra vez») */
  function takeOff() {
    if (!F.crew.length) F.crew = F.players.filter(p => p.on).slice(0, F.max).map(p => ({ id: p.id, name: p.name, color: p.color, uid: p.uid || null, src: source(p.id) }));
    for (const c of F.crew) c.src.offer(null);
    setPhase("race");
  }
  const land = () => { F.crew = []; inputs.clear(); setPhase("lobby"); };
  /** A cada móvil lo suyo, cuatro veces por segundo. of(i) → lo del piloto i */
  let acc = 0;
  function tell(dt, g, of) {
    if (F.phase !== "race" || (acc += dt) < 0.25) return; acc = 0;
    const p = {}; F.crew.forEach((c, i) => { p[c.id] = { ...of(i), o: c.src.offered }; });
    send({ t: "st", g, p });
  }
  /** Fin: a cada móvil, el tiempo aguantado y sus derribos */
  function results(r, team) {
    const res = {}, aw = awards(r.crew); r.crew.forEach((c, i) => { res[c.id] = { time: r.time, kills: c.kills, all: r.kills, rec: !!(team && team.record), aw: aw[i] }; });
    setPhase("results", { res });
  }
  return Object.assign(F, { open, enter, close, takeOff, land, tell, results, kick: id => send({ t: "kick", id }), start: () => F.players.filter(p => p.on).length > 0 });
}
