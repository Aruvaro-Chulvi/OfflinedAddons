/* ═══════════════════════════════════════════════════════════════════════════
   🔊 Arcade Flow kit — sonido: efectos sintetizados, música generada y «tu música» de Offlined
   · tone(), noise(), chord(): efectos de un golpe, sintetizados con Web Audio (sin archivos)
   · loop(kind): sonidos continuos con nivel y tono (motor, viento, fuego, mar…)
   · Música generada por estilo (tempo, escala, progresión, capas). setIntensity(0..2) añade capas: 0 calma,
     1 ritmo, 2 tensión. Cada juego da su estilo; nada de pistas con derechos.
   · Tu música: con Offlined 4 el jugador puede cambiarla por una canción o lista de Música
     (/games-common/user-music.js); sin ese módulo, suena la generada.
   · Silencio general de Offlined (ofl:mute) y silencio al ocultar la página.
   Se copia en cada addon con tools/sync_arcade_kit.py: edita el de shared/, no las copias.
   ═══════════════════════════════════════════════════════════════════════════ */

const UM = import("/games-common/user-music.js?v=1.1.0").catch(() => null);
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export function createAudio(gameId, style) {
  let ctx = null, master, sfxBus, musBus, orig, usr, noiseBuf, verb, verbIn;
  let um = null, choice = null, uplayer = null;
  const vol = { sfx: 0.8, music: 0.55 };
  try { Object.assign(vol, JSON.parse(localStorage.getItem("af_vol_" + gameId) || "{}")); } catch { }
  let gm = false, hidden = document.hidden, muted = false, intensity = 0, musicOn = false;
  const gain = () => (gm || muted ? 0 : 0.9);
  addEventListener("message", e => { if (e.origin === location.origin && e.data && e.data.type === "ofl:mute") { gm = !!e.data.on; if (master) master.gain.setTargetAtTime(gain(), ctx.currentTime, 0.05); } });
  document.addEventListener("visibilitychange", () => { hidden = document.hidden; if (!ctx) return; if (hidden) ctx.suspend().catch(() => { }); else ctx.resume().catch(() => { }); });

  function init() {
    if (ctx) { if (ctx.state === "suspended" && !hidden) ctx.resume().catch(() => { }); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = gain(); master.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = vol.music * 0.5; musBus.connect(master);
    orig = ctx.createGain(); orig.connect(musBus);
    usr = ctx.createGain(); usr.connect(musBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Reverberación sencilla (impulso de ruido que decae): da espacio a la música y a los efectos grandes
    verb = ctx.createConvolver(); const L = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const ch = ir.getChannelData(c); for (let i = 0; i < L; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
    verb.buffer = ir; verbIn = ctx.createGain(); verbIn.gain.value = 0.35; verbIn.connect(verb); verb.connect(master);
    UM.then(m => { um = m; if (m) return m.getGameMusic(gameId).then(c => { choice = c; syncUser(); }); }).catch(() => { });
    if (hidden) ctx.suspend().catch(() => { });
    return true;
  }
  // Los navegadores solo dejan sonar después de un clic o una tecla
  const unlock = () => { init(); if (musicOn) startMusic(); };
  addEventListener("pointerdown", unlock, { capture: true }); addEventListener("keydown", unlock, { capture: true });

  // ── Efectos de un golpe ──
  function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone({ f = 440, f2 = null, dur = 0.2, type = "sine", vol: v = 0.3, attack = 0.005, at = 0, wet = 0, dest = null, detune = 0 } = {}) {
    if (!init()) return; const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), t + dur);
    env(g, t, attack, dur, v); o.connect(g); g.connect(dest || sfxBus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verbIn); }
    o.start(t); o.stop(t + attack + dur + 0.05);
  }
  function noise({ dur = 0.3, f = 1200, f2 = null, q = 0.8, type = "bandpass", vol: v = 0.3, attack = 0.005, at = 0, wet = 0 } = {}) {
    if (!init()) return; const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), t + dur);
    const g = ctx.createGain(); env(g, t, attack, dur, v); s.connect(fl); fl.connect(g); g.connect(sfxBus);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verbIn); }
    s.start(t, Math.random()); s.stop(t + attack + dur + 0.05);
  }
  const chord = (midis, o = {}) => midis.forEach((m, i) => tone(Object.assign({ f: mtof(m), at: (o.arp || 0) * i }, o)));

  // ── Sonidos continuos: kind "noise" (filtro paso banda) u "osc" (oscilador). set(level 0..1, pitch k) ──
  function loop(kind = "noise", { f = 400, q = 0.7, type = "sawtooth", filter = "bandpass", vol: v = 0.3 } = {}) {
    let src = null, fl = null, g = null, base = f;
    function build() {
      if (src || !init()) return;
      g = ctx.createGain(); g.gain.value = 0; g.connect(sfxBus);
      fl = ctx.createBiquadFilter(); fl.type = filter; fl.frequency.value = f; fl.Q.value = q; fl.connect(g);
      if (kind === "noise") { src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; }
      else { src = ctx.createOscillator(); src.type = type; src.frequency.value = f; }
      src.connect(fl); src.start();
    }
    return {
      set(level, pitch = 1) {
        if (!src) { if (level <= 0.001) return; build(); if (!src) return; }
        const t = ctx.currentTime; g.gain.setTargetAtTime(Math.max(0, level) * v, t, 0.06);
        if (kind === "noise") fl.frequency.setTargetAtTime(base * pitch, t, 0.08); else { src.frequency.setTargetAtTime(base * pitch, t, 0.08); fl.frequency.setTargetAtTime(base * pitch * 3, t, 0.08); }
      },
      stop() { if (src) { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); src.stop(ctx.currentTime + 0.3); } catch { } src = null; } },
    };
  }

  /* ── Música generada ──
     style = { bpm, root (MIDI), scale [semitonos], prog [grados], pad: "triangle"|"sawtooth"…, padCut,
               arp [pasos de la escala por semicorchea, null = silencio], bass: true, kick, hat, lead }
     Se programa por compases con 120 ms de margen. Capas: pad siempre · arp desde intensidad 0.5 · bajo y bombo
     desde 1 · charles y melodía desde 1.6. */
  const S = Object.assign({ bpm: 96, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], pad: "sawtooth", padCut: 900,
    arp: [0, 2, 4, 2, 7, 4, 2, 4], bass: true, kick: true, hat: true, lead: true }, style || {});
  let musT = 0, step = 0, timer = null, musG = null;
  const deg = (d, oct = 0) => { const n = S.scale.length; const o = Math.floor(d / n); return S.root + S.scale[((d % n) + n) % n] + 12 * (o + oct); };
  function startMusic() {
    musicOn = true; if (!ctx || timer || choice) return;
    musG = ctx.createGain(); musG.gain.value = 0; musG.gain.setTargetAtTime(1, ctx.currentTime, 1.2); musG.connect(orig);
    musT = ctx.currentTime + 0.1; step = 0; timer = setInterval(schedule, 50);
  }
  function stopMusic() {
    musicOn = false; if (!timer) return; clearInterval(timer); timer = null;
    const g = musG; if (g) { g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => g.disconnect(), 2500); } musG = null;
  }
  function note(m, t, dur, type, v, cut, wet = 0.25) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = mtof(m); f.type = "lowpass"; f.frequency.value = cut; f.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.04, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musG); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verbIn); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  function drum(kind, t, v) {
    if (kind === "kick") { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(musG); o.start(t); o.stop(t + 0.35); }
    else { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 7000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(f); f.connect(g); g.connect(musG); s.start(t, Math.random()); s.stop(t + 0.08); }
  }
  function schedule() {
    if (!ctx || !musG) return;
    const sixteenth = 60 / S.bpm / 4;
    while (musT < ctx.currentTime + 0.15) {
      const bar = Math.floor(step / 16), s = step % 16, ch = S.prog[bar % S.prog.length], I = intensity;
      if (s === 0) for (const k of [0, 2, 4]) note(deg(ch + k), musT, sixteenth * 16 * 0.98, S.pad, 0.045, S.padCut + I * 500, 0.5);
      if (I >= 0.5 && S.arp) { const a = S.arp[s % S.arp.length]; if (a != null) note(deg(ch + a, 1), musT, sixteenth * 0.9, "square", 0.022 + 0.01 * I, 1400 + I * 900, 0.3); }
      if (I >= 1 && S.bass && (s % 4 === 0 || (I >= 1.6 && s % 4 === 3))) note(deg(ch, -1), musT, sixteenth * 2.6, "sawtooth", 0.07, 420, 0);
      if (I >= 1 && S.kick && s % 4 === 0) drum("kick", musT, 0.32);
      if (I >= 1.6 && S.hat && s % 2 === 1) drum("hat", musT, 0.06);
      if (I >= 1.6 && S.lead && s % 8 === 0 && Math.random() < 0.7) note(deg(ch + [4, 6, 7, 9][(bar + s) % 4], 1), musT, sixteenth * 6, "triangle", 0.04, 2600, 0.45);
      musT += sixteenth; step++;
    }
  }

  // ── Tu música ──
  function syncUser() {
    if (!ctx) return;
    if (choice && um) {
      if (uplayer) uplayer.stop?.(); orig.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      const ch = choice; uplayer = um.playUserMusic(ctx, usr, ch, { fadeIn: 1.2, onFail: () => { if (choice === ch) { choice = null; uplayer = null; syncUser(); } } });
      if (timer) { clearInterval(timer); timer = null; }
    } else {
      if (uplayer) { uplayer.stop?.(); uplayer = null; } orig.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
      if (musicOn && !timer) startMusic();
    }
  }

  return {
    init, tone, noise, chord, loop, mtof,
    music(on) { if (on) { musicOn = true; if (init()) startMusic(); } else stopMusic(); },
    setIntensity(k) { intensity = k; },
    get vol() { return vol; },
    setVol(k, v) { vol[k] = v; try { localStorage.setItem("af_vol_" + gameId, JSON.stringify(vol)); } catch { } if (ctx) { sfxBus.gain.value = vol.sfx; musBus.gain.value = vol.music * 0.5; } },
    mute(on) { muted = !!on; if (master) master.gain.setTargetAtTime(gain(), ctx.currentTime, 0.05); },
    get muted() { return muted; },
    // Para el selector de música de Offlined (bindMusicChooser de user-music.js)
    userMusic: () => (um && um.canPickMusic() ? {
      module: um, game: gameId, get: () => choice,
      pick: async () => { const r = await um.pickGameMusic(gameId); if (r) { choice = r.choice; init(); syncUser(); } },
      original: () => { choice = null; syncUser(); },
    } : null),
    ready: UM,
  };
}
