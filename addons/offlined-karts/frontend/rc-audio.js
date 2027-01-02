/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — sonido sintetizado (Web Audio, sin archivos)
   Dos caminos hacia la salida: `car` (lo continuo: motor, ruedas, aire, roces) y
   `fx` (los golpes y avisos, con un poco de eco de sala para que no suenen secos).
   Nada tiembla con un oscilador fijo, que se nota a la legua: las variaciones salen
   de un ruido lento (`wander`), que nunca se repite igual.
   ═══════════════════════════════════════════════════════════════════════════ */
import { K, SHIFT } from "./rc-kart.js";

export class RcAudio {
  constructor() {
    this.ctx = null; this.on = true; this.vol = 0.6; this.vmax = K.vmax; this.muted = false;   // muted: el silencio general de Offlined
    addEventListener("message", e => {
      if (e.origin !== location.origin || !e.data || e.data.type !== "ofl:mute") return;
      this.muted = !!e.data.on; this.setOn(this.on); if (this.muted && window.speechSynthesis) speechSynthesis.cancel();
    });
    document.addEventListener("visibilitychange", () => { if (this.ctx && this.ctx.suspend) document.hidden ? this.ctx.suspend() : this.ctx.resume(); });
  }
  get level() { return this.on && !this.muted ? this.vol : 0; }
  /** `ctx`: solo para las pruebas (un contexto que graba en vez de sonar) */
  start(ctx) {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const C = this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const G = (v, to) => { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const F = (type, f, q, to, db) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (db != null) b.gain.value = db; if (to) b.connect(to); return b; };
    const O = (type, f, to) => { const o = C.createOscillator(); if (typeof type === "string") o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.connect(to); o.start(); return o; };
    // al final, un compresor suave: cuando coinciden motor, derrape y golpe no satura, y lo flojo se oye
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.2; comp.connect(G(0.64, C.destination));   // (el compresor sube ~6 dB él solo: se devuelven)
    this.master = G(this.level, comp);
    // ruido blanco (3 s, para que no se note que se repite) y ruido lento, que mueve tonos y volúmenes
    const buf = this.noiseBuf = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const wander = hz => {   // valores al azar unidos con curvas, `hz` por segundo, entre −1 y 1
      const n = Math.round(hz * 6), b = C.createBuffer(1, C.sampleRate * 6, C.sampleRate), x = b.getChannelData(0), v = Array.from({ length: n }, () => Math.random() * 2 - 1);
      for (let i = 0; i < x.length; i++) { const p = i / x.length * n, k = Math.floor(p), u = p - k, e = u * u * (3 - 2 * u); x[i] = v[k % n] * (1 - e) + v[(k + 1) % n] * e; }
      const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s;
    };
    const noise = to => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; };
    const slow = wander(3), mid = wander(13), fast = wander(38);
    const mod = (src, amt, param) => { const g = C.createGain(); g.gain.value = amt; src.connect(g); g.connect(param); return g; };
    this.car = G(0, this.master); this.fx = G(1, this.master);
    // el eco: 0,8 s de cola que se apaga y se va quedando sin agudos
    { const n = Math.round(C.sampleRate * 0.8), ir = C.createBuffer(2, n, C.sampleRate);
      for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.45 * u); x[i] = lp * Math.exp(-5.5 * u); } }
      const cv = C.createConvolver(); cv.buffer = ir; this.fx.connect(cv); cv.connect(G(0.22, this.master)); }
    // ── El motor: suave y con cuerpo ──
    // una onda con los armónicos de un motor de cuatro tiempos (los medios órdenes le dan el ronroneo), dos veces y
    // casi a la vez, más un seno grave; todo por dos resonancias fijas (la carrocería) y un filtro que se abre al acelerar
    const H = [0, 0.3, 1, 0.24, 0.62, 0.16, 0.36, 0.09, 0.2, 0.05, 0.11, 0.03, 0.06], im = new Float32Array(H), re = new Float32Array(H.length);
    const wave = C.createPeriodicWave(re, im);
    this.eng = G(0, this.car);
    this.lp = F("lowpass", 500, 0.5, this.eng);
    const b2 = F("peaking", 620, 0.9, this.lp, 6), b1 = F("peaking", 230, 0.9, b2, 3);
    const sat = C.createWaveShaper(), cu = new Float32Array(513); for (let i = 0; i < 513; i++) cu[i] = Math.tanh((i / 256 - 1) * 1.5) / 1.1; sat.curve = cu; sat.connect(b1);
    const e1 = O(wave, 30, G(0.42, sat)), e2 = O(wave, 30, G(0.3, sat)), e3 = O("sine", 60, G(0.32, sat));
    this.osc = [[e1, 0.5], [e2, 0.503], [e3, 1]];
    for (const [o] of this.osc) mod(slow, 9, o.detune);                              // nunca clavado en la nota
    mod(mid, 0.05, this.eng.gain).gain.value = 0.006;
    this.breath = G(0, this.eng); { const g = G(0.5, this.breath); noise(F("bandpass", 420, 0.8, g)); e1.connect(g.gain); }   // el soplo del escape, al compás del motor
    this.whine = { g: G(0, this.car) }; this.whine.o = O("sine", 500, this.whine.g);   // la transmisión, apenas un hilo
    this.gear = 1; this.rpm = 0.3; this.load = 0; this.cut = 0; this.tE = 0;
    // el aire, que se abre con la velocidad
    this.airG = G(0, this.car); this.airF = F("lowpass", 400, 0.4, this.airG); noise(this.airF); this.airM = mod(slow, 0, this.airG.gain);
    // ── Las ruedas al derrapar ──
    // el chillido de la goma: ruido por tres resonancias desafinadas entre sí que se mueven sin parar, algo saturadas;
    // debajo, el rascar ancho del neumático contra el asfalto
    const sq = this.sq = { base: 860, g: G(0, this.car) };
    const top = F("lowpass", 3600, 0.5, sq.g), grit = C.createWaveShaper(); grit.curve = cu; grit.connect(top); const chat = G(0.72, grit); mod(fast, 0.4, chat.gain);
    const pre = F("highpass", 380, 0.5); noise(pre);
    sq.b = [[1, 17, 3.4], [1.47, 13, 1.7], [2.13, 11, 0.9]].map(([m, q, g]) => { const b = F("bandpass", 860 * m, q, G(g, chat)); pre.connect(b); mod(mid, 34 * m, b.frequency); mod(slow, 45 * m, b.frequency); return [b, m]; });
    sq.o = O("triangle", 860, G(0.07, chat)); mod(mid, 34, sq.o.frequency); mod(slow, 45, sq.o.frequency);
    sq.sg = G(0, this.car); sq.sf = F("bandpass", 420, 0.6, sq.sg); noise(sq.sf); sq.sm = mod(fast, 0, sq.sg.gain);
    // el roce con la valla: plástico y chapa rascando, con saltos irregulares
    { const g = G(0, this.car), a = F("bandpass", 1500, 1.6, g), b = F("bandpass", 3100, 3, G(0.5, g)); noise(a); noise(b); this.scr = { g, a, am: mod(fast, 0, g.gain) }; }
    // los pianos: el «brrrr» de pasar por encima de las bandas
    { const g = G(0, this.car), f = F("lowpass", 260, 1.2, g), am = G(0.5, f); noise(am); const o = O("triangle", 30, G(0.5, am.gain)); this.crb = { g, o }; }
  }
  /** Las ruedas: lvl 0–1 (derrape, patinazo, frenazo fuerte), pitch ~0.85–1.2, v 0–1 (velocidad) */
  squeal(lvl, pitch = 1, v = 0.6) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, sq = this.sq, left = (this.burstUntil || 0) - t, b = left > 0 ? this.burstLvl * Math.min(1, left / 0.25) : 0, k = Math.max(lvl, b), f = sq.base * pitch;
    for (const [q, m] of sq.b) q.frequency.setTargetAtTime(f * m, t, 0.09);
    sq.o.frequency.setTargetAtTime(f, t, 0.09);
    // la goma empieza a rascar y solo chilla cuando de verdad va cruzada: entra poco a poco y se apaga sin corte
    const up = k > (this._sq || 0); this._sq = k;
    sq.g.gain.setTargetAtTime(k * k * 0.2, t, up ? 0.07 : 0.12);
    sq.sg.gain.setTargetAtTime(Math.sqrt(k) * (0.06 + 0.07 * v), t, up ? 0.04 : 0.15); sq.sm.gain.setTargetAtTime(k * 0.045, t, 0.08); sq.sf.frequency.setTargetAtTime(300 + 420 * v, t, 0.1);
  }
  /** Un chirrido corto (al volver al asfalto cruzado) */
  screech(k = 1, dur = 0.45) { if (!this.ctx) return; this.burstUntil = this.ctx.currentTime + dur; this.burstLvl = Math.min(0.9, 0.45 + k * 0.45); }
  setOn(on) { this.on = on; if (this.master) this.master.gain.value = this.level; }
  engine(speed, throttle, drifting, boost) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, dt = Math.min(0.1, Math.max(0, t - this.tE)), r = Math.min(1.15, Math.abs(speed) / this.vmax), S = (p, v, k) => p.setTargetAtTime(v, t, k);
    this.tE = t; S(this.car.gain, 1, 0.05);
    // marchas: las vueltas suben en cada una y caen al cambiar. Entre medias, el motor suelta un instante
    const Gr = [0, 0.2, 0.38, 0.56, 0.74, 0.92, 1.2], g0 = this.gear;
    while (this.gear < 6 && r > Gr[this.gear]) this.gear++;
    while (this.gear > 1 && r < Gr[this.gear - 1] - 0.04) this.gear--;
    if (this.gear > g0 && throttle > 0.3) this.cut = drifting ? SHIFT.slide * 0.7 : SHIFT.t;
    this.cut = Math.max(0, this.cut - dt);
    // la carga: lo que aprieta el motor. Responde deprisa al pisar y algo más despacio al soltar; es lo que abre y cierra el sonido
    const th = this.cut > 0 ? 0.15 : throttle; this.load += (th - this.load) * (1 - Math.exp(-dt / (th > this.load ? 0.07 : 0.13)));
    const lo = Gr[this.gear - 1], hi = Gr[this.gear], rpmT = r < 0.03 ? 0.2 + 0.4 * throttle : 0.4 + 0.6 * Math.max(0, Math.min(1, (r - lo) / (hi - lo))) * (0.9 + 0.1 * this.load) + (drifting ? 0.05 : 0);
    this.rpm += (rpmT - this.rpm) * (1 - Math.exp(-dt / 0.075));
    const f = 48 + 118 * this.rpm + this.gear * 6 + (boost ? 10 : 0), L = this.load;
    for (const [o, m] of this.osc) S(o.frequency, f * m, 0.03);
    S(this.lp.frequency, 300 + this.rpm * 620 + L * (650 + this.rpm * 650), 0.05);
    S(this.eng.gain, 0.066 + L * 0.052 + r * 0.016, 0.06);
    S(this.breath.gain, 0.12 + L * 0.3 + (L < 0.3 && r > 0.3 ? 0.22 : 0), 0.08);        // al levantar el pie, el escape sopla
    S(this.whine.o.frequency, 380 + r * 900, 0.08); S(this.whine.g.gain, r > 0.25 ? 0.0035 * r * (0.4 + 0.6 * L) : 0, 0.2);
    S(this.airG.gain, r * r * 0.05, 0.2); S(this.airM.gain, r * r * 0.018, 0.2); S(this.airF.frequency, 260 + r * r * 700, 0.2);
  }
  /** Calla todo lo continuo (pausa, final); engine() lo vuelve a abrir */
  stopEngine() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burstUntil = 0; this.car.gain.setTargetAtTime(0, t, 0.08); }
  tone(freq, dur, type = "square", vol = 0.18, when = 0, to = 0) {   // to: el tono al que resbala
    if (!this.ctx) return;
    const C = this.ctx, t = C.currentTime + when, o = C.createOscillator(), g = C.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.05);
  }
  /** Una campanilla FM (seno modulado por otro seno): cristalina y corta */
  bell(freq, dur = 0.6, vol = 0.16, when = 0, ratio = 2.0, index = 2.5) {
    if (!this.ctx) return;
    const C = this.ctx, t = C.currentTime + when, car = C.createOscillator(), mod = C.createOscillator(), mg = C.createGain(), g = C.createGain();
    car.frequency.value = freq; mod.frequency.value = freq * ratio; mg.gain.setValueAtTime(freq * index, t); mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur);
    mod.connect(mg); mg.connect(car.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    car.connect(g); g.connect(this.fx); car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
  }
  /** Ruido filtrado de un golpe (el filtro baja de golpe) */
  burst(f0, f1, dur, vol, type = "lowpass", when = 0, q = 0.7) {
    if (!this.ctx) return;
    const C = this.ctx, t = C.currentTime + when, s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noiseBuf; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.fx); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  // la cuenta atrás: tres avisos redondos y el «¡ya!», un acorde abierto una octava más arriba
  beep(go) {
    if (!this.ctx) return;
    if (!go) { this.bell(523, 0.32, 0.15, 0, 1, 0.9); this.tone(262, 0.24, "triangle", 0.09); return; }
    for (const [f, v] of [[523, 0.1], [784, 0.09], [1047, 0.1], [1568, 0.05]]) this.bell(f, 1.1, v, 0, 1, 1.1);
    this.tone(131, 0.7, "triangle", 0.14); this.burst(1200, 5000, 0.35, 0.03, "bandpass");
  }
  /** Al aterrizar de un salto: el golpe sordo, la suspensión que hace tope y las ruedas que muerden */
  land(k = 1) { if (!this.ctx) return; this.tone(125, 0.26, "sine", 0.3 * k, 0, 44); this.burst(700, 110, 0.2, 0.22 * k); this.burst(1900, 900, 0.05, 0.06 * k, "bandpass", 0.03, 2); this.tone(92, 0.16, "sine", 0.1 * k, 0.13, 50); this.screech(0.1, 0.2); }
  /** El roce con la valla (continuo): lvl 0–1 */
  scrape(lvl) { if (!this.ctx) return; const t = this.ctx.currentTime, k = lvl > 0 ? 0.02 : 0.08; this.scr.g.gain.setTargetAtTime(lvl * 0.07, t, k); this.scr.am.gain.setTargetAtTime(lvl * 0.06, t, k); this.scr.a.frequency.setTargetAtTime(1000 + lvl * 1100, t, 0.05); }
  /** Pisando los pianos (continuo): lvl 0–1; las bandas pasan más deprisa cuanto más corres */
  curb(lvl, v = 0) { if (!this.ctx) return; const t = this.ctx.currentTime; this.crb.g.gain.setTargetAtTime(lvl * 0.4, t, lvl > 0 ? 0.02 : 0.05); this.crb.o.frequency.setTargetAtTime(12 + v * 34, t, 0.05); }
  /** El golpe contra la valla: peso, chasquido y las piezas que traquetean (solo si es fuerte) */
  bump(k) {
    if (!this.ctx) return;
    this.tone(150 - 30 * k, 0.24, "sine", 0.34 * k, 0, 46); this.burst(900, 160, 0.2, 0.3 * k); this.burst(2600, 1100, 0.06, 0.12 * k, "bandpass", 0, 1.2);
    if (k > 0.3) for (let i = 0; i < 3; i++) this.burst(1500 + Math.random() * 1200, 900, 0.05, 0.07 * k * (1 - i * 0.25), "bandpass", 0.06 + i * 0.055 + Math.random() * 0.03, 4);
  }
  // el turbo: aire que se abre hacia arriba con un empujón grave debajo
  boost() { if (!this.ctx) return; this.burst(350, 2800, 0.6, 0.12, "bandpass", 0, 1.1); this.tone(80, 0.4, "sine", 0.18, 0, 150); this.tone(330, 0.4, "triangle", 0.045, 0, 880); }
  /** Un cohete que estalla: el «pum» lejano y el chisporroteo */
  boom(k = 1) { if (!this.ctx) return; this.tone(95, 0.45, "sine", 0.1 * k, 0, 38); this.burst(620, 90, 0.5, 0.1 * k); for (let i = 0; i < 5; i++) this.burst(3800, 2600, 0.035, 0.014 * k, "bandpass", 0.18 + Math.random() * 0.5, 2); }
  // la meta: arpegio que sube y acorde final, con una base cálida debajo
  finish() {
    [784, 988, 1175, 1568].forEach((f, i) => this.bell(f, 0.5, 0.11, i * 0.09, 2, 1.7)); [1175, 1568, 1976].forEach(f => this.bell(f, 1.6, 0.07, 0.4, 2, 1.2));
    [196, 294, 392].forEach(f => this.tone(f, 1.5, "triangle", 0.07, 0.38)); this.tone(98, 0.8, "sine", 0.14, 0.38);
  }
  // la vuelta: dos notas cristalinas (como un «¡ding-ding!»)
  /** Un punto de tiempo: dos notas flojas, hacia arriba si vas ganando y hacia abajo si vas perdiendo */
  split(good) { this.bell(1047, 0.3, 0.06, 0, 2, 1.2); this.bell(good ? 1397 : 831, 0.4, 0.06, 0.08, 2, 1.2); }
  lap() { this.bell(1568, 0.45, 0.11, 0, 2, 1.6); this.bell(2093, 0.7, 0.1, 0.09, 2, 1.6); this.tone(392, 0.4, "triangle", 0.05, 0.09); }
}

// ── Música de cada circuito (sintetizada, en bucle) y el público ──
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
/** Por escenario: tempo, tónica (MIDI), escala, acordes (grados), instrumento de la melodía, arpegio y semilla.
    Instrumentos: pluck (guitarra/ukelele), bell (campanas), steel (tambor metálico), organ, flute, synth, koto, brass */
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], MIX = [0, 2, 4, 5, 7, 9, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 4, 5, 7, 8, 10], PEN = [0, 2, 4, 7, 9, 12, 14], JAP = [0, 1, 5, 7, 8, 12, 13];
const SONGS = {
  coast: { bpm: 132, root: 60, scale: MAJ, prog: [0, 4, 5, 3], lead: "pluck", arp: true, seed: 3, swing: 0 },
  forest: { bpm: 112, root: 55, scale: DOR, prog: [0, 6, 3, 4], lead: "flute", pad: true, seed: 7, swing: 0.12 },
  city: { bpm: 124, root: 57, scale: MIN, prog: [0, 5, 2, 6], lead: "synth", arp: true, seed: 11, swing: 0.08 },
  canyon: { bpm: 126, root: 52, scale: PHR, prog: [0, 1, 0, 6], lead: "pluck", seed: 5, swing: 0.16 },
  snow: { bpm: 110, root: 62, scale: MAJ, prog: [0, 5, 3, 4], lead: "bell", pad: true, seed: 13, swing: 0 },
  tropic: { bpm: 122, root: 60, scale: MIX, prog: [0, 3, 4, 3], lead: "steel", seed: 17, swing: 0.2 },
  park: { bpm: 140, root: 65, scale: MAJ, prog: [0, 4, 5, 3], lead: "organ", arp: true, seed: 19, swing: 0 },
  port: { bpm: 118, root: 50, scale: MIN, prog: [0, 3, 6, 4], lead: "brass", seed: 23, swing: 0.06 },
  japan: { bpm: 108, root: 62, scale: JAP, prog: [0, 3, 0, 4], lead: "koto", pad: true, seed: 29, swing: 0 },
  canals: { bpm: 120, root: 58, scale: MAJ, prog: [0, 5, 3, 4], lead: "flute", arp: true, seed: 31, swing: 0.1 },
  jungle: { bpm: 128, root: 53, scale: DOR, prog: [0, 6, 0, 3], lead: "steel", seed: 37, swing: 0.18 },
  vineyard: { bpm: 116, root: 60, scale: MAJ, prog: [0, 3, 4, 0], lead: "pluck", pad: true, seed: 41, swing: 0.12 },
  mountain: { bpm: 124, root: 55, scale: MIX, prog: [0, 6, 3, 4], lead: "brass", seed: 43, swing: 0 },
  savanna: { bpm: 118, root: 57, scale: PEN, prog: [0, 3, 4, 3], lead: "flute", seed: 47, swing: 0.15 },
  fjord: { bpm: 106, root: 50, scale: DOR, prog: [0, 5, 6, 4], lead: "bell", pad: true, seed: 53, swing: 0 },
  desert: { bpm: 120, root: 52, scale: PHR, prog: [0, 1, 6, 1], lead: "koto", seed: 59, swing: 0.1 },
  practice: { bpm: 120, root: 62, scale: MAJ, prog: [0, 3, 4, 4], lead: "synth", seed: 2, swing: 0 },
};
RcAudio.prototype.music = function (theme, vol = 1) {
  this.stopMusic();
  if (!this.ctx) return;
  const C = this.ctx, S = SONGS[theme] || SONGS.coast;
  const out = this.musicG = C.createGain(); out.gain.value = 0; out.connect(this.master);
  out.gain.linearRampToValueAtTime(0.22 * vol, C.currentTime + 1.5);
  const lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; lp.connect(out);
  let seed = S.seed; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const deg = (d, oct = 0) => S.root + S.scale[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
  const motif = []; for (let i = 0; i < 16; i++) motif.push(rnd() < 0.62 ? Math.floor(rnd() * 7) + (rnd() < 0.2 ? 7 : 0) : null);
  const motifB = motif.map(v => (v == null ? (rnd() < 0.4 ? Math.floor(rnd() * 7) : null) : v + 2));
  const step = 60 / S.bpm / 4;
  const voice = (type, f, t, dur, g, dest = lp, glide = 0) => {
    const o = C.createOscillator(), gg = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + dur);
    gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g, t + 0.012); gg.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(gg); gg.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  };
  // los instrumentos: cada uno con su timbre (osciladores, parciales y filtros), todo sintetizado
  const inst = (name, f, t, dur, g) => {
    if (name === "pluck" || name === "koto") {   // cuerda pulsada: el filtro se cierra deprisa
      const o = C.createOscillator(), fl = C.createBiquadFilter(), gg = C.createGain(); o.type = "sawtooth"; o.frequency.value = f; fl.type = "lowpass"; fl.Q.value = name === "koto" ? 6 : 2;
      fl.frequency.setValueAtTime(f * 8, t); fl.frequency.exponentialRampToValueAtTime(f * 1.2, t + dur * 0.7);
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g * 1.3, t + 0.004); gg.gain.exponentialRampToValueAtTime(0.0005, t + dur * (name === "koto" ? 1.6 : 1.1));
      o.connect(fl); fl.connect(gg); gg.connect(lp); o.start(t); o.stop(t + dur * 1.7);
    } else if (name === "bell" || name === "steel") {   // campana o tambor metálico: parciales no armónicos que se apagan
      const parts = name === "bell" ? [[1, 1], [2.76, 0.4], [5.4, 0.15]] : [[1, 1], [2, 0.5], [3.01, 0.2]];
      for (const [m, a] of parts) voice("sine", f * m, t, dur * (name === "bell" ? 2.2 : 0.9) / m ** 0.3, g * a * 1.4);
    } else if (name === "organ") { voice("square", f, t, dur, g * 0.35); voice("sine", f * 2, t, dur, g * 0.6); voice("sine", f * 0.5, t, dur, g * 0.4); }
    else if (name === "flute") {   // flauta: seno con vibrato y un soplo
      const o = C.createOscillator(), v = C.createOscillator(), vg = C.createGain(), gg = C.createGain(); o.type = "sine"; o.frequency.value = f; v.frequency.value = 5.5; vg.gain.value = f * 0.012; v.connect(vg); vg.connect(o.frequency);
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g * 1.2, t + 0.05); gg.gain.setTargetAtTime(0, t + dur * 0.8, 0.06); o.connect(gg); gg.connect(lp); o.start(t); v.start(t); o.stop(t + dur + 0.3); v.stop(t + dur + 0.3);
    } else if (name === "brass") { const o = C.createOscillator(), fl = C.createBiquadFilter(), gg = C.createGain(); o.type = "sawtooth"; o.frequency.value = f; fl.type = "lowpass"; fl.frequency.setValueAtTime(f * 1.5, t); fl.frequency.linearRampToValueAtTime(f * 5, t + 0.08); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(g * 0.8, t + 0.04); gg.gain.setTargetAtTime(0, t + dur * 0.7, 0.08); o.connect(fl); fl.connect(gg); gg.connect(lp); o.start(t); o.stop(t + dur + 0.4); }
    else voice("square", f, t, dur, g * 0.45);   // synth
  };
  const noiseHit = (t, f, dur, g, type = "highpass") => {
    const s = C.createBufferSource(), fl = C.createBiquadFilter(), gg = C.createGain(); s.buffer = this.noiseBuf; fl.type = type; fl.frequency.value = f;
    gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(fl); fl.connect(gg); gg.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  };
  let n = 0, next = C.currentTime + 0.1;
  const tick = () => {
    while (next < C.currentTime + 0.15) {
      const i = n % 64, bar = Math.floor(i / 16), ch = S.prog[bar], t = next + (n % 2 ? step * S.swing : 0);
      if (i % 8 === 0) voice("sine", 120, t, 0.22, 0.5, out, 0.35);
      if (i % 8 === 4) noiseHit(t, 1500, 0.12, 0.16, "bandpass");
      if (i % 2 === 0) noiseHit(t, 7000, 0.04, 0.05);
      if (i % 4 === 0) voice("triangle", NOTE(deg(ch, -2) + (i % 8 === 4 ? 7 : 0)), t, step * 3.2, 0.32);
      if (S.pad && i % 16 === 0) for (const k of [0, 2, 4]) voice("sine", NOTE(deg(ch + k, 0)), t, step * 15, 0.03);   // un colchón suave
      else if (!S.pad && i % 4 === 2) for (const k of [0, 2, 4]) voice("square", NOTE(deg(ch + k, 0)), t, step * 1.4, 0.022);
      if (S.arp && i % 2 === 1) inst("pluck", NOTE(deg(ch + [0, 2, 4, 7][(i >> 1) % 4], 1)), t, step * 1.5, 0.025);   // arpegio
      const sec = Math.floor(n / 16) % 4, m = (sec === 2 ? motifB : motif)[i % 16];
      if (m != null && i % 2 === 0) inst(S.lead, NOTE(deg(m + ch, 1) + (sec === 1 && i % 16 > 11 ? 2 : 0)), t, step * 1.8, 0.07);
      next += step; n++;
    }
  };
  tick(); this._mus = setInterval(tick, 40);
};
/** El ambiente de cada escenario: olas, viento, pájaros, gaviotas, ciudad, campanas… (y el público, más fuerte cerca de la grada) */
const AMB = {
  coast: ["waves", "gulls", "birds"], forest: ["wind", "birds"], city: ["city"], canyon: ["wind2"], snow: ["wind", "bells"], tropic: ["waves", "birds"], park: ["crowd2", "birds"], port: ["waves", "gulls", "city"],
  japan: ["water", "birds", "bells"], canals: ["water", "gulls", "bells"], jungle: ["birds", "birds", "water"], vineyard: ["wind", "birds"], mountain: ["wind2", "bells"], savanna: ["wind", "birds"], fjord: ["waves", "gulls", "wind"], desert: ["wind2"],
};
RcAudio.prototype.ambience = function (theme) {
  this.stopAmbience(); if (!this.ctx) return;
  const C = this.ctx, out = this.ambG = C.createGain(); out.gain.value = 0; out.connect(this.master); out.gain.linearRampToValueAtTime(1, C.currentTime + 2);
  const bed = (type, f, q, g, lfoF = 0, lfoD = 0) => { const s = C.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = C.createGain(); gg.gain.value = g;
    if (lfoF) { const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = lfoF; lg.gain.value = lfoD; l.connect(lg); lg.connect(gg.gain); l.start(); }
    s.connect(fl); fl.connect(gg); gg.connect(out); s.start(0, Math.random()); return gg; };
  const L = AMB[theme] || [];
  if (L.includes("waves")) bed("lowpass", 520, 0.6, 0.05, 0.11, 0.04);
  if (L.includes("water")) bed("bandpass", 1400, 0.8, 0.012, 0.6, 0.006);
  if (L.includes("wind")) bed("bandpass", 420, 0.7, 0.02, 0.07, 0.015);
  if (L.includes("wind2")) bed("bandpass", 650, 2.5, 0.025, 0.09, 0.02);
  if (L.includes("city")) bed("lowpass", 220, 0.5, 0.035, 0.05, 0.01);
  if (L.includes("crowd2")) bed("bandpass", 900, 0.9, 0.02, 2.5, 0.008);
  this.crowdG = bed("bandpass", 800, 1, 0, 3.3, 0);   // el murmullo de la grada (lo sube el juego cerca de la meta)
  // los sonidos sueltos: trinos, gaviotas, campanas y bocinas, cada poco y al azar
  const chirp = t => { const o = C.createOscillator(), g = C.createGain(), f0 = 2600 + Math.random() * 2200; o.type = "sine"; for (let k = 0; k < 3; k++) { o.frequency.setValueAtTime(f0, t + k * 0.09); o.frequency.exponentialRampToValueAtTime(f0 * 1.4, t + k * 0.09 + 0.05); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.02); g.gain.setTargetAtTime(0, t + 0.28, 0.04); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5); };
  const gull = t => { const o = C.createOscillator(), v = C.createOscillator(), vg = C.createGain(), g = C.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(1350, t); o.frequency.exponentialRampToValueAtTime(820, t + 0.45); v.frequency.value = 28; vg.gain.value = 60; v.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.5); o.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + 0.55); v.stop(t + 0.55); };
  const bell = t => { const f = [880, 988, 1175][Math.floor(Math.random() * 3)]; for (const [m, a] of [[1, 1], [2.76, 0.35]]) { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0.012 * a, t); g.gain.exponentialRampToValueAtTime(0.0003, t + 2.5); o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.6); } };
  const horn = t => { for (const f of [330, 415]) { const o = C.createOscillator(), g = C.createGain(); o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.004, t + 0.03); g.gain.setTargetAtTime(0, t + 0.35, 0.05); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.6); } };
  this._amb = setInterval(() => {
    const t = C.currentTime + 0.05;
    if (L.includes("birds") && Math.random() < 0.18 * L.filter(x => x === "birds").length) chirp(t);
    if (L.includes("gulls") && Math.random() < 0.06) gull(t);
    if (L.includes("bells") && Math.random() < 0.02) bell(t);
    if (L.includes("city") && Math.random() < 0.025) horn(t);
  }, 250);
};
RcAudio.prototype.stopAmbience = function () {
  if (this._amb) { clearInterval(this._amb); this._amb = 0; }
  if (this.ambG && this.ctx) { const g = this.ambG; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); setTimeout(() => { try { g.disconnect(); } catch { } }, 2000); }
  this.ambG = null; this.crowdG = null;
};
/** El público: 0 lejos de la grada, 1 delante */
RcAudio.prototype.crowdNear = function (f) { if (this.crowdG && this.ctx) this.crowdG.gain.setTargetAtTime(0.045 * Math.max(0, Math.min(1, f)), this.ctx.currentTime, 0.3); };
RcAudio.prototype.stopMusic = function () {
  if (this._mus) { clearInterval(this._mus); this._mus = 0; }
  if (this.musicG && this.ctx) { const g = this.musicG; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3); setTimeout(() => { try { g.disconnect(); } catch { } }, 1500); }
  this.musicG = null;
};
/** El público: un rugido ancho (ruido en las bandas de las vocales, que sube y baja sin compás), palmas sueltas y algún silbido */
RcAudio.prototype.cheer = function (k = 1, dur = 2.4) {
  if (!this.ctx) return;
  const C = this.ctx, t = C.currentTime;
  for (const [f, q, a] of [[480, 1.3, 1], [820, 1.8, 0.9], [1250, 2, 0.6], [2500, 1.6, 0.22]]) {
    const s = C.createBufferSource(), bp = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noiseBuf; s.loop = true; bp.type = "bandpass"; bp.Q.value = q;
    bp.frequency.setValueAtTime(f * 0.85, t); bp.frequency.linearRampToValueAtTime(f * 1.1, t + 0.4); bp.frequency.linearRampToValueAtTime(f * 0.9, t + dur);
    const n = Math.ceil(dur * 7), env = new Float32Array(n + 1); for (let i = 1; i < n; i++) { const u = i / n; env[i] = 0.17 * k * a * Math.min(1, u * dur / 0.25) * (1 - u) ** 0.8 * (0.7 + Math.random() * 0.6); }
    g.gain.setValueCurveAtTime(env, t, dur); s.connect(bp); bp.connect(g); g.connect(this.fx); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  for (let i = 0, n = Math.round(22 * k * dur); i < n; i++) { const u = Math.random(); this.burst(1100 + Math.random() * 900, 800, 0.03, 0.06 * k * (1 - u * 0.7), "bandpass", 0.1 + u * dur * 0.85, 1.6); }   // las palmas
  if (k > 0.6) for (let w = 0; w < 2; w++) { const o = C.createOscillator(), g = C.createGain(), t0 = t + 0.2 + Math.random() * 0.8; o.type = "sine"; o.frequency.setValueAtTime(1800, t0); o.frequency.linearRampToValueAtTime(2600, t0 + 0.18); o.frequency.linearRampToValueAtTime(2000, t0 + 0.5); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.014 * k, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.55); o.connect(g); g.connect(this.fx); o.start(t0); o.stop(t0 + 0.6); }
};
