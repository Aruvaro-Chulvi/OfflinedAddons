/* 🏁 Offlined Karts — la sala desde la tele
   /api/race/open abre la sala (y el servidor de la red local del núcleo,
   backend/features/race_server.py); la tele se conecta a su WebSocket /tv con
   la llave que le da Offlined. Por ahí llegan los jugadores y lo que pulsan. */
export class RaceNet {
  constructor({ onPlayers, onInput, onState, onRoom, onHandover, tele }) {
    this.onPlayers = onPlayers; this.onInput = onInput; this.onState = onState; this.onRoom = onRoom; this.onHandover = onHandover; this.fails = 0;
    this.tele = tele || null;   // en la tele: el código de la sala (la sala la abre el ordenador)
    this.info = null; this.ws = null; this.players = []; this.inputs = new Map(); this.closed = true;
  }
  async open(lang) {
    const r = this.tele ? await fetch(`/api/race/screen?c=${encodeURIComponent(this.tele)}`) : await fetch("/api/race/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang }) });
    if (!r.ok) throw new Error("no_port");
    this.info = { ...(await r.json()), lang };
    this.closed = false; this.fails = 0;
    this.connect();
    return this.info;
  }
  connect() {
    if (this.closed || !this.info) return;
    const ws = this.ws = new WebSocket(this.info.tv);
    ws.onopen = () => { this.fails = 0; if (this.lastPhase) ws.send(JSON.stringify(this.lastPhase)); this.onState && this.onState("on"); this.hb = setInterval(() => this.send({ t: "hb" }), 10000); };
    ws.onmessage = e => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.t === "handover") { this.closed = true; this.onHandover && this.onHandover(); return; }   // otra pantalla se ha quedado con la sala
      if (d.t === "players") { this.players = d.players || []; this.onPlayers && this.onPlayers(this.players); }
      else if (d.t === "cam") { this.onCam && this.onCam(d.id, d.v); }
      else if (d.t === "vote") { this.onVote && this.onVote(d.id); }
      else if (d.t === "in") { const v = { s: d.s, a: d.a, b: d.b, d: d.d, l: d.l, h: d.h, at: performance.now() }; this.inputs.set(d.id, v); this.onInput && this.onInput(d.id, v); }
    };
    ws.onclose = () => {
      clearInterval(this.hb);
      if (this.ws === ws) this.ws = null;
      this.onState && this.onState("off");
      if (this.closed) return;
      // tres fallos seguidos: la sala ya no está (Offlined se ha reiniciado o la cerró por inactividad) → pedirla otra vez
      if (++this.fails >= 3) setTimeout(() => this.reopen(), Math.min(10000, 1500 * this.fails));
      else setTimeout(() => this.connect(), 1500);
    };
  }
  async reopen() {
    if (this.closed || !this.info) return;
    try {
      const r = this.tele ? await fetch(`/api/race/screen?c=${encodeURIComponent(this.tele)}`) : await fetch("/api/race/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: this.info.lang }) });
      if (!r.ok) throw new Error("no_port");
      const info = await r.json(); if (this.closed) return;
      const changed = info.code !== this.info.code;
      this.info = { ...info, lang: this.info.lang };
      if (changed) { this.players = []; this.onPlayers && this.onPlayers(this.players); this.onRoom && this.onRoom(this.info); }
    } catch { }
    this.connect();
  }
  /** Volver a ser la pantalla de la sala (tras un traspaso) */
  take() { if (!this.info) return; this.closed = false; this.fails = 0; this.connect(); }
  send(obj) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj)); }
  /** Lo que pulsa un jugador (cero si hace más de 1 s que no manda nada: se ha cortado) */
  input(id) {
    const v = this.inputs.get(id);
    if (!v || performance.now() - v.at > 1000) return { s: 0, a: 0, b: 0, d: 0, l: 0, h: 0, off: true };
    return v;
  }
  phase(phase, info) { this.lastPhase = { t: "phase", phase, info }; this.send(this.lastPhase); }
  kick(id) { this.send({ t: "kick", id }); }
  async close() {
    this.closed = true;
    try { this.ws && this.ws.close(); } catch { }
    this.ws = null; this.info = null; this.players = [];
    if (!this.tele) try { await fetch("/api/race/close", { method: "POST" }); } catch { }
  }
}
