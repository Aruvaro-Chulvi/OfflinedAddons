/* Edu Games Wiki Party — sonidos y música de la tele (2026-12-13; con capas, público y
 * música con instrumentos el 2026-12-19). MIT.
 * Todo sintetizado con Web Audio (sin archivos). Empieza tras el primer clic o tecla (norma del
 * navegador), se calla con la pestaña oculta y obedece el silencio global de Offlined («ofl:mute»).
 * · Efectos con capas: un golpe grave + el tono + un brillo.
 * · Público (aplausos, «¡oooh!», vítores) solo en los momentos grandes; se apaga aparte.
 * · Música: un estilo por categoría (acordes, tempo, timbre) con batería, bajo, melodía y fondo,
 *   y tres intensidades: 0 calma (la sala), 1 normal, 2 tensión (pregunta de color, final).
 * · La sintonía de Wiki Party: al abrir, en la presentación y en la gala. */
(function (root) {
  "use strict";
  let ctx = null, master = null, musicGain = null, crowdGain = null, on = true, muted = false, crowdOn = true, noiseBuf = null;
  let musicOn = false, musicTimer = 0, musicStep = 0, intensity = 1, melo = 0;
  root.addEventListener("message", (e) => {
    if (e.origin !== root.location.origin || !e.data || e.data.type !== "ofl:mute") return;
    muted = !!e.data.on;
    apply();
  });
  function apply() {
    if (master) master.gain.value = muted || !on ? 0 : 0.8;
    if (musicGain) musicGain.gain.value = muted || !musicOn ? 0 : 0.2;
    if (crowdGain) crowdGain.gain.value = muted || !on || !crowdOn ? 0 : 0.55;
  }
  function ensure() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      master = ctx.createGain(); master.connect(comp);
      musicGain = ctx.createGain(); musicGain.connect(comp);
      crowdGain = ctx.createGain(); crowdGain.connect(comp);
      const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      apply();
    }
    if (ctx.state === "suspended" && document.visibilityState === "visible") ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(t0, freq, dur, type, gain, f2, dest) {
    const o = ctx.createOscillator(); o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g).connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(t0, dur, f1, f2, gain, type, dest, q) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type || "bandpass"; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f1, t0); f.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f).connect(g).connect(dest || master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03);
  }
  // capas comunes
  const thump = (t, f = 150, g = 0.22, d = 0.18) => tone(t, f, d, "sine", g, f * 0.45);
  const shimmer = (t, d = 0.5, g = 0.04) => noise(t, d, 6000, 11000, g, "highpass");
  const C = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];

  // ── Público (solo en los momentos grandes) ──
  function applause(t, dur = 2.2, dens = 70) {
    for (let i = 0; i < dens; i++) {
      const at = t + Math.random() * dur * (Math.random() < 0.6 ? 0.5 : 1);
      noise(at, 0.03 + Math.random() * 0.03, 1200 + Math.random() * 1800, 900, 0.05 + Math.random() * 0.05, "bandpass", crowdGain, 1.5);
    }
  }
  function ooh(t, up = true) {   // «¡oooh!»: voces graves que suben (asombro) o bajan (pena)
    for (const f0 of [150, 190, 230, 280]) {
      const o = ctx.createOscillator(); o.type = "sawtooth";
      const f1 = f0 * (0.97 + Math.random() * 0.06);
      o.frequency.setValueAtTime(f1, t); o.frequency.linearRampToValueAtTime(up ? f1 * 1.25 : f1 * 0.8, t + 1.1);
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = 3;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.3);
      o.connect(bp).connect(g).connect(crowdGain); o.start(t); o.stop(t + 1.35);
    }
  }
  function cheer(t) { applause(t, 2.6, 90); for (let i = 0; i < 6; i++) noise(t + i * 0.12, 0.6, 900, 1400, 0.035, "bandpass", crowdGain, 4); }

  const FX = {
    // tic-tac de los últimos segundos: acelera (n = segundos que quedan)
    tick: (t, n = 5) => {
      const k = n <= 1 ? 4 : n <= 3 ? 2 : 1;
      for (let i = 0; i < k; i++) { tone(t + i / k, n <= 1 ? 1700 : 1250, 0.045, "square", 0.05); noise(t + i / k, 0.02, 3000, 2000, 0.03, "bandpass"); }
    },
    tickLast: (t) => FX.tick(t, 1),
    choose: (t) => { tone(t, 880, 0.08, "triangle", 0.12, 1100); shimmer(t, 0.2, 0.02); },
    join: (t) => { thump(t, 220, 0.1, 0.1); tone(t, 660, 0.09, "triangle", 0.12); tone(t + 0.07, 990, 0.12, "triangle", 0.1); },
    pop: (t) => tone(t, 700 + Math.random() * 300, 0.06, "sine", 0.06, 1100),
    whoosh: (t) => noise(t, 0.35, 400, 2600, 0.05, "bandpass"),
    sparkle: (t) => { [0, 4, 7, 12].forEach((k, i) => tone(t + i * 0.04, 1568 * 2 ** (k / 12), 0.18, "sine", 0.04)); shimmer(t, 0.4, 0.03); },
    right: (t) => { thump(t, 170, 0.16); [0, 2, 4].forEach((k, i) => tone(t + i * 0.07, C[k + 2], 0.25, "triangle", 0.14)); shimmer(t + 0.14, 0.35, 0.03); },
    wrong: (t) => { thump(t, 110, 0.2, 0.22); tone(t, 247, 0.14, "square", 0.06); tone(t + 0.12, 185, 0.26, "square", 0.06, 165); },
    color: (t) => {
      thump(t, 140, 0.28, 0.3);
      [0, 2, 4, 5, 7, 8].forEach((k, i) => tone(t + i * 0.08, C[k], i === 5 ? 0.9 : 0.28, "triangle", 0.16));
      [0, 4, 7].forEach((k) => tone(t + 0.42, C[k] / 2, 1.0, "sine", 0.07));
      noise(t + 0.45, 0.8, 5000, 9000, 0.05, "highpass");
      if (crowdOn) applause(t + 0.4, 1.8, 50);
    },
    flash: (t) => { thump(t, 90, 0.2, 0.25); tone(t, 300, 0.25, "sawtooth", 0.07, 1800); noise(t, 0.2, 3000, 8000, 0.06, "highpass"); },
    steal: (t) => {
      noise(t, 0.25, 600, 3500, 0.05, "bandpass");
      tone(t + 0.05, 900, 0.07, "triangle", 0.12, 600); tone(t + 0.13, 700, 0.12, "triangle", 0.1, 1200);
      if (crowdOn) ooh(t + 0.1, true);
    },
    vote: (t) => tone(t, 520, 0.12, "sine", 0.12, 780),
    // Redoble antes de enseñar la respuesta buena
    drum: (t) => { for (let i = 0; i < 14; i++) noise(t + i * 0.1, 0.07, 900, 400, 0.05 + i * 0.004, "bandpass"); thump(t + 1.45, 120, 0.25, 0.3); tone(t + 1.45, 196, 0.25, "triangle", 0.12); },
    // Una sintonía corta para cada rama de las de siempre
    br0: (t) => [0, 4, 7, 12].forEach((k, i) => tone(t + i * 0.09, 392 * 2 ** (k / 12), 0.22, "triangle", 0.12)),
    br1: (t) => [0, 2, 4, 7].forEach((k, i) => tone(t + i * 0.11, 440 * 2 ** (k / 12), 0.25, "sine", 0.14)),
    br2: (t) => [12, 7, 4, 0].forEach((k, i) => tone(t + i * 0.13, 330 * 2 ** (k / 12), 0.5, "sine", 0.1, 330 * 2 ** ((k + 0.3) / 12))),
    br3: (t) => [0, 7, 0, 7, 12].forEach((k, i) => tone(t + i * 0.07, 523 * 2 ** (k / 12), 0.1, "square", 0.05)),
    br4: (t) => [0, 0, 5, 7].forEach((k, i) => tone(t + i * 0.15, 262 * 2 ** (k / 12), 0.3, "sawtooth", 0.05)),
    br5: (t) => [0, 4, 9, 12, 16].forEach((k, i) => tone(t + i * 0.08, 349 * 2 ** (k / 12), 0.35, "triangle", 0.1)),
    br6: (t) => [0, 3, 7, 10].forEach((k, i) => tone(t + i * 0.1, 294 * 2 ** (k / 12), 0.25, "triangle", 0.12)),
    br7: (t) => [0, 0, 7].forEach((k, i) => tone(t + i * 0.22, 220 * 2 ** (k / 12), 0.18, "sine", 0.16)),
    // «Voz» de Michael Knowledge: un blip corto de tono un poco distinto cada vez
    blip: (t) => tone(t, 330 + Math.random() * 110, 0.045, "triangle", 0.035),
    pause: (t) => { tone(t, 700, 0.12, "sine", 0.1); tone(t + 0.1, 500, 0.16, "sine", 0.1); },
    final: (t) => { thump(t, 80, 0.3, 0.6); tone(t, 110, 1.2, "sawtooth", 0.05, 220); if (crowdOn) ooh(t + 0.2, true); },
    win: (t) => {
      thump(t, 130, 0.3, 0.4);
      [0, 2, 4, 2, 4, 5, 7, 8].forEach((k, i) => tone(t + i * 0.12, C[k], i === 7 ? 1.4 : 0.3, "triangle", 0.16));
      [0, 4, 7].forEach((k) => tone(t + 0.96, C[k] / 2, 1.6, "sine", 0.08));
      noise(t + 0.9, 1.2, 5000, 10000, 0.05, "highpass");
      if (crowdOn) cheer(t + 0.9);
    },
    // La sintonía de Wiki Party (2 s): arpegio que sube, respuesta y golpe final
    jingle: (t) => {
      const J = (m) => 523.25 * 2 ** (m / 12);
      [0, 4, 7, 12].forEach((m, i) => tone(t + i * 0.11, J(m), 0.3, "triangle", 0.14));
      [9, 7, 4, 7].forEach((m, i) => tone(t + 0.5 + i * 0.13, J(m), 0.28, "square", 0.05));
      [0, 4, 7, 12, 16].forEach((m) => tone(t + 1.05, J(m) / 2, 1.1, "triangle", 0.07));
      thump(t, 120, 0.2, 0.2); thump(t + 1.05, 100, 0.28, 0.4);
      for (let i = 0; i < 8; i++) noise(t + i * 0.13, 0.04, 8000, 6000, 0.025, "highpass");
      noise(t + 1.05, 1.0, 6000, 11000, 0.05, "highpass");
    },
  };
  function play(name, arg) {
    if (!on || muted || document.visibilityState === "hidden" || !FX[name]) return;
    const c = ensure(); if (!c) return;
    try { FX[name](c.currentTime + 0.01, arg); } catch (_) {}
  }

  // ── Música: un estilo por categoría, con batería, bajo, melodía y fondo ──
  const N = (m) => 261.63 * 2 ** (m / 12);   // semitonos desde el do central
  const ch = (...ms) => ms.map(N);
  const STYLES = {
    board:    { ms: 420, w: "sine", p: [0, 1, 2, 3, 2, 1, 2, 3], prog: [ch(0, 4, 7, 12), ch(-3, 0, 4, 9), ch(-7, -3, 0, 5), ch(-5, -1, 2, 7)] },
    travel:   { ms: 360, w: "triangle", p: [0, 2, 1, 3, 2, 1, 3, 2], prog: [ch(2, 6, 9, 14), ch(-1, 2, 6, 11), ch(-5, -1, 2, 7), ch(-3, 1, 4, 9)] },
    nature:   { ms: 470, w: "sine", p: [0, 1, 2, 3, 4, 3, 2, 1], prog: [ch(0, 2, 4, 7, 9), ch(5, 7, 9, 12, 14), ch(-3, 0, 2, 4, 7), ch(7, 9, 11, 14, 16)] },
    cosmos:   { ms: 640, w: "sine", p: [0, 2, 3, 1, 2, 3, 0, 2], prog: [ch(-3, 0, 4, 11), ch(-7, -3, 0, 7), ch(-5, -2, 2, 9), ch(-3, 0, 4, 12)], pad: true, soft: true },
    lab:      { ms: 280, w: "square", p: [0, 2, 1, 3, 0, 3, 1, 2], prog: [ch(0, 7, 12, 16), ch(2, 9, 14, 17), ch(-3, 4, 9, 12), ch(-5, 2, 7, 11)], g: 0.6 },
    ancient:  { ms: 500, w: "sawtooth", p: [0, 1, 2, 1, 3, 2, 1, 0], prog: [ch(2, 5, 9, 14), ch(0, 4, 7, 12), ch(2, 5, 9, 14), ch(-2, 2, 5, 10)], g: 0.45 },
    waltz:    { ms: 400, w: "triangle", p: [0, 2, 3, 0, 2, 3], prog: [ch(5, 9, 12, 16), ch(0, 4, 7, 12), ch(2, 5, 9, 14), ch(-5, -1, 2, 7)], three: true },
    exotic:   { ms: 380, w: "triangle", p: [0, 1, 2, 3, 2, 1, 0, 1], prog: [ch(4, 5, 8, 11), ch(4, 5, 8, 11), ch(2, 5, 9, 12), ch(4, 8, 11, 16)] },
    calm:     { ms: 540, w: "sine", p: [0, 2, 1, 3, 2, 1, 3, 2], prog: [ch(0, 4, 7, 11), ch(5, 9, 12, 16), ch(-3, 0, 4, 7), ch(2, 5, 9, 12)], soft: true },
    stadium:  { ms: 300, w: "square", p: [0, 0, 1, 2, 3, 2, 1, 2], prog: [ch(0, 4, 7, 12), ch(5, 9, 12, 17), ch(7, 11, 14, 19), ch(5, 9, 12, 17)], g: 0.6 },
    pop:      { ms: 330, w: "triangle", p: [0, 1, 2, 3, 2, 3, 1, 2], prog: [ch(5, 9, 12, 16), ch(7, 11, 14, 19), ch(4, 7, 11, 16), ch(-3, 0, 4, 9)] },
    cinema:   { ms: 520, w: "sine", p: [0, 1, 2, 3, 1, 2, 3, 2], prog: [ch(-3, 0, 4, 9), ch(-7, -3, 0, 5), ch(0, 4, 7, 12), ch(-5, -1, 2, 7)], pad: true },
    funk:     { ms: 310, w: "square", p: [0, 2, 0, 3, 1, 2, 0, 3], prog: [ch(2, 5, 9, 12), ch(7, 10, 14, 17), ch(2, 5, 9, 12), ch(0, 4, 7, 10)], g: 0.55 },
    chip:     { ms: 240, w: "square", p: [0, 1, 2, 3, 2, 1, 2, 3], prog: [ch(0, 4, 7, 12), ch(-3, 0, 4, 9), ch(5, 9, 12, 17), ch(7, 11, 14, 19)], g: 0.5 },
    hero:     { ms: 340, w: "sawtooth", p: [0, 2, 1, 3, 0, 2, 1, 3], prog: [ch(0, 4, 7, 12), ch(7, 11, 14, 19), ch(-3, 0, 4, 9), ch(5, 9, 12, 17)], g: 0.45 },
    quirky:   { ms: 360, w: "square", p: [0, 3, 1, 2, 0, 2, 3, 1], prog: [ch(0, 4, 8, 12), ch(2, 6, 10, 14), ch(0, 4, 8, 12), ch(-2, 2, 6, 10)], g: 0.5 },
    dream:    { ms: 600, w: "sine", p: [0, 2, 3, 2, 1, 3, 2, 1], prog: [ch(0, 4, 7, 11, 14), ch(5, 9, 12, 16, 19), ch(2, 5, 9, 12, 16), ch(-5, -1, 2, 5, 9)], pad: true, soft: true },
    majestic: { ms: 520, w: "triangle", p: [0, 1, 2, 3, 3, 2, 1, 2], prog: [ch(0, 7, 12, 16), ch(-5, 2, 7, 11), ch(-3, 4, 9, 12), ch(-7, 0, 5, 9)], pad: true },
    regal:    { ms: 480, w: "triangle", p: [0, 0, 2, 1, 3, 2, 1, 2], prog: [ch(0, 4, 7, 12), ch(5, 9, 12, 17), ch(0, 4, 7, 12), ch(7, 11, 14, 19)] },
    home:     { ms: 440, w: "triangle", p: [0, 1, 2, 1, 3, 2, 1, 2], prog: [ch(0, 4, 7, 12), ch(5, 9, 12, 17), ch(-3, 0, 4, 9), ch(7, 11, 14, 19)] },
  };
  const BY_CAT = { geo: "travel", life: "nature", space: "cosmos", science: "lab", history: "ancient", art: "waltz", peoples: "exotic", health: "calm",
    football: "stadium", sports: "stadium", anime: "pop", books: "dream", film: "cinema", tv: "pop", music: "funk", games: "chip", comics: "hero",
    inventions: "quirky", paintings: "dream", monuments: "majestic", nobel: "regal", rulers: "regal",
    myth: "ancient", dinos: "nature", cuisine: "exotic", flags: "travel", langs: "exotic", family: "home" };
  let style = STYLES.board;
  const stepMs = () => Math.round(style.ms * (intensity >= 2 ? 0.82 : 1));
  function restart() { if (musicTimer) { clearInterval(musicTimer); musicTimer = setInterval(musicTick, stepMs()); } }
  function setStyle(cat) {
    const next = STYLES[BY_CAT[cat] || cat] || STYLES.board;
    if (next === style) return;
    style = next; musicStep = 0;
    restart();
  }
  /** 0 calma (la sala, sin batería), 1 normal, 2 tensión (pregunta de color, final): más rápida y con más batería. */
  function setIntensity(n) {
    n = Math.max(0, Math.min(2, n | 0));
    if (n === intensity) return;
    intensity = n;
    restart();
  }
  // batería sintetizada
  const kick = (t, g) => tone(t, 150, 0.22, "sine", 0.16 * g, 45, musicGain);
  const snare = (t, g) => { noise(t, 0.12, 1800, 1200, 0.07 * g, "bandpass", musicGain); tone(t, 220, 0.06, "triangle", 0.04 * g, 180, musicGain); };
  const hat = (t, g) => noise(t, 0.03, 8000, 7000, 0.03 * g, "highpass", musicGain);
  function musicTick() {
    if (!musicOn || muted || document.visibilityState === "hidden" || !ctx) return;
    const S = style, len = S.p.length, beat = musicStep % len;
    const chord = S.prog[Math.floor(musicStep / len) % S.prog.length];
    const t = ctx.currentTime + 0.02, gk = (S.g || 1) * (S.soft ? 0.85 : 1), dur = stepMs() / 1000;
    tone(t, chord[S.p[beat] % chord.length], dur * 2.1, S.w, 0.045 * gk, null, musicGain);   // arpegio
    if (beat === 0) tone(t, chord[0] / 2, dur * len, S.pad ? "sine" : "triangle", (S.pad ? 0.05 : 0.035) * gk, null, musicGain);   // fondo
    if (intensity >= 1) {
      const half = S.three ? 3 : len / 2;
      if (beat % half === 0) tone(t, chord[0] / 4, dur * 1.6, "triangle", 0.08 * (intensity >= 2 ? 1.2 : 1), null, musicGain);   // bajo
      if (beat % 2 === 0 && !S.soft) {   // melodía: notas del acorde una octava arriba, a saltos cortos
        melo = Math.max(0, Math.min(chord.length - 1, melo + (Math.random() < 0.5 ? -1 : 1)));
        tone(t, chord[melo] * 2, dur * 1.5, "triangle", 0.022 * gk, null, musicGain);
      }
      const dg = intensity >= 2 ? 1.25 : 0.7;   // batería
      if (S.three) { if (beat % 3 === 0) kick(t, dg); else hat(t, dg); }
      else {
        if (beat % 4 === 0) kick(t, dg);
        if (beat % 4 === 2) snare(t, dg * (S.soft ? 0.5 : 1));
        if (intensity >= 2 || beat % 2 === 1) hat(t, dg);
      }
    }
    musicStep++;
  }
  function setMusic(v) {
    musicOn = !!v;
    if (musicOn) { ensure(); if (!musicTimer) musicTimer = setInterval(musicTick, stepMs()); }
    else if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
    apply();
  }
  function setOn(v) { on = !!v; apply(); }
  function setCrowd(v) { crowdOn = !!v; apply(); }
  /** Público: «applause», «ooh» (sube), «aww» (baja) o «cheer». */
  function crowd(kind) {
    if (!on || muted || !crowdOn || document.visibilityState === "hidden") return;
    const c = ensure(); if (!c) return;
    const t = c.currentTime + 0.02;
    try { kind === "ooh" ? ooh(t, true) : kind === "aww" ? ooh(t, false) : kind === "cheer" ? cheer(t) : applause(t); } catch (_) {}
  }
  const unlock = () => { ensure(); };
  root.addEventListener("pointerdown", unlock, { capture: true });
  root.addEventListener("keydown", unlock, { capture: true });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.visibilityState === "hidden") ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });
  root.WPSound = { play, setOn, setMusic, setStyle, setIntensity, setCrowd, crowd };
})(window);
