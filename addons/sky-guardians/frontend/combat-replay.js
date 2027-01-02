/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: repetición de los últimos 30 s: grabación, fantasmas y cámara de cine
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { PC } from "./combat-data.js";
import { disposeModel } from "./models.js";

export function initReplay(C) {
  const { api, THREE, S, scene, camera, t, towers, snd, V, game, pl, REC, enemies, models } = C;
  const { _a, _q, _m4, _s3, _z } = C.T;
  // ══ Repetición de los últimos 30 s ══
  // Se graban 20 fotos por segundo (nave, enemigos, compañero, proyectiles, vida de la torre) y las explosiones.
  // Al verla, lo vivo se esconde y se ponen «fantasmas» en su sitio; la cámara la lleva el addon (HOOK.camera)
  // con planos de cine: detrás de la nave, pasada, desde la torre y, si cayó, la torre viniéndose abajo.
  const q4 = o => [o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w];
  function recFrame() {
    const f = S.flight, m = S.model, o = towers()[0];
    const fr = { t: game.time, p: null, fire: pl.firedT > 0, e: [], w: null, hp: o ? o.hp : 0, s: [] };
    if (m && f && pl.alive && !(S.crashT > 0)) fr.p = [m.position.x, m.position.y, m.position.z, ...q4(m)];
    for (const e of enemies) if (e.alive) fr.e.push([e.id, e.kind, e.model.position.x, e.model.position.y, e.model.position.z, ...q4(e.model)]);
    if (C.wing) fr.w = [C.wing.model.position.x, C.wing.model.position.y, C.wing.model.position.z, ...q4(C.wing.model)];
    for (const x of C.shots) fr.s.push([x.p.x, x.p.y, x.p.z]);
    for (const x of C.eshots) fr.s.push([x.p.x, x.p.y, x.p.z]);
    for (const x of C.emissiles) fr.s.push([x.p.x, x.p.y, x.p.z]);
    REC.frames.push(fr);
    while (REC.frames.length > 2 && fr.t - REC.frames[0].t > 31) REC.frames.shift();
    while (REC.ev.length && fr.t - REC.ev[0].t > 32) REC.ev.shift();
  }
  const RP = { on: false, t: 0, t0: 0, t1: 0, i: 0, lastI: -1, speed: 1, ghosts: new Map(), me: null, wg: null, evI: 0, onEnd: null,
    shot: -1, shotT: 0, anchor: V(), camP: V(), camL: V(), lvl: -1, hidden: [], tracers: [], fireAcc: 0, fell: false, padPrev: [] };
  const rpBar = document.createElement("div"); rpBar.id = "sg-rpbar"; rpBar.className = "sg-hide";
  { const c = document.createElement("style");
    c.textContent = `#sg-rpbar { position: fixed; left: 50%; bottom: 3.75vh; transform: translate(-50%, 50%); z-index: 46; display: flex; gap: 6px; font: 600 13px system-ui, sans-serif; }
    #sg-rpbar button { font: inherit; color: #e9e9ea; background: rgba(23,24,26,.9); border: 1px solid #3a3d44; border-radius: 9px; padding: 6px 14px; cursor: pointer; }
    #sg-rpbar button:hover { border-color: #8a8f98; } #sg-rpbar button.on { background: rgba(42,44,49,.95); border-color: #8a8f98; } #sg-rpbar.sg-hide { display: none; }`;
    document.head.appendChild(c); }
  document.body.appendChild(rpBar);
  rpBar.onclick = e => { const b = e.target && e.target.closest && e.target.closest("button"); if (!b) return; if (b.dataset.sp) setRpSpeed(+b.dataset.sp); else replayStop(); };
  function setRpSpeed(v) {
    RP.speed = v;
    rpBar.innerHTML = `<button data-sp="0.5" class="${v === 0.5 ? "on" : ""}">×½</button><button data-sp="1" class="${v === 1 ? "on" : ""}">×1</button><button data-sp="2" class="${v === 2 ? "on" : ""}">×2</button><button>${t("rpSkip")}</button>`;
  }
  function replayKey(code) {
    if (code === "Escape" || code === "Enter" || code === "Backspace") replayStop();
    else if (code === "Space") setRpSpeed(RP.speed === 1 ? 2 : RP.speed === 2 ? 0.5 : 1);
  }
  function replayStart(onEnd) {
    if (RP.on || REC.frames.length < 40) return false;
    REC.on = false;
    const F = REC.frames;
    Object.assign(RP, { on: true, onEnd, t0: F[0].t, t1: F[F.length - 1].t, i: 0, lastI: -1, shot: -1, shotT: 0, lvl: -1, fireAcc: 0, tracers: [] });
    RP.t = RP.t0; RP.evI = REC.ev.findIndex(ev => ev.t >= RP.t0); if (RP.evI < 0) RP.evI = REC.ev.length;
    RP.fell = F[F.length - 1].hp <= 0;
    RP.finalHp = towers()[0] ? towers()[0].hp : null;
    S.timeScale = 1; C.slowUntil = 0; api.rig.shake = 0;
    // lo vivo, escondido mientras dura
    RP.hidden = [];
    const hide = o => { if (o && o.visible) { o.visible = false; RP.hidden.push(o); } };
    for (const e of enemies) hide(e.model);
    hide(S.model); if (C.wing) hide(C.wing.model);
    for (const x of C.shots) hide(x.mesh); for (const x of C.eshots) hide(x.mesh); for (const x of C.emissiles) hide(x.mesh);
    for (const k of C.kits) hide(k.mesh); for (const w of C.powers) hide(w.mesh); hide(C.ring.mesh);
    for (const p of Object.values(C.fx)) p.clear();
    C.flares.length = 0; C.clearBullets(); C.trails.clear();
    C.perkBox.classList.add("sg-hide");
    setRpSpeed(1); rpBar.classList.remove("sg-hide"); document.body.classList.add("sg-replay");
    return true;
  }
  function replayStop(silent) {
    if (!RP.on) return;
    RP.on = false; rpBar.classList.add("sg-hide"); document.body.classList.remove("sg-replay");
    for (const g of RP.ghosts.values()) scene.remove(g);
    RP.ghosts.clear();
    // tu nave y la del compañero se hicieron para la repetición: se liberan (los fantasmas son clones de la caché: no)
    disposeModel(RP.me); disposeModel(RP.wg); RP.me = RP.wg = null;
    for (const o of RP.hidden) o.visible = true;
    RP.hidden = []; RP.tracers = []; C.bMesh.count = 0;
    for (const p of Object.values(C.fx)) p.clear();
    // la torre, como quedó (si se estaba viniendo abajo, termina sola en ruina)
    { const o = towers()[0]; if (o) { const hp = RP.finalHp ?? o.hp, L = Math.ceil(hp / 10); if (o.tw.level !== L) o.tw.setLevel(L, false); o.hp = hp; } }
    C.clearHud();
    const cb = RP.onEnd; RP.onEnd = null; if (cb && !silent) cb();
  }
  const _rq1 = new THREE.Quaternion(), _rq2 = new THREE.Quaternion(), _rF = V(), _rU = V(), _rR = V();
  function poseLerp(obj, a, b, k, off = 0) {
    obj.position.set(a[off] + (b[off] - a[off]) * k, a[off + 1] + (b[off + 1] - a[off + 1]) * k, a[off + 2] + (b[off + 2] - a[off + 2]) * k);
    _rq1.set(a[off + 3], a[off + 4], a[off + 5], a[off + 6]); _rq2.set(b[off + 3], b[off + 4], b[off + 5], b[off + 6]);
    obj.quaternion.slerpQuaternions(_rq1, _rq2, k);
  }
  function plainModel(P) { const m = api.buildModel(P); m.traverse(c => { if (c.name === "cockpit" || c.name === "gear") c.visible = false; }); scene.add(m); return m; }
  const visibleGhost = () => { for (const g of RP.ghosts.values()) if (g.visible) return g.position; return null; };
  function replayFrame(dt) {
    // mando: A = velocidad, B o Start = saltar
    { const gp = C.padNow, b = i => !!(gp && gp.buttons[i] && gp.buttons[i].pressed);
      const now = [b(0), b(1) || b(9)]; if (now[0] && !RP.padPrev[0]) replayKey("Space"); if (now[1] && !RP.padPrev[1]) { RP.padPrev = now; replayStop(); return; } RP.padPrev = now; }
    const sp = dt * RP.speed; RP.t += sp;
    if (RP.t >= RP.t1 + (RP.fell ? 4 : 2)) { replayStop(); return; }
    const F = REC.frames;
    while (RP.i < F.length - 2 && F[RP.i + 1].t <= RP.t) RP.i++;
    const a = F[RP.i], b = F[Math.min(F.length - 1, RP.i + 1)], k = b.t > a.t ? Math.max(0, Math.min(1, (RP.t - a.t) / (b.t - a.t))) : 0;
    // enemigos
    const bm = new Map(b.e.map(x => [x[0], x])), seen = new Set();
    for (const x of a.e) {
      let g = RP.ghosts.get(x[0]);
      if (!g) { g = models(x[1] === "dummy" ? "attacker" : x[1]); scene.add(g); RP.ghosts.set(x[0], g); }
      g.visible = true; poseLerp(g, x, bm.get(x[0]) || x, k, 2); seen.add(x[0]);
      if (x[1] === "heli") { const r = g.getObjectByName("rotor"); if (r) r.rotation.y += sp * 28; const r2 = g.getObjectByName("trotor"); if (r2) r2.rotation.x += sp * 40; }
    }
    for (const [id, g] of RP.ghosts) if (!seen.has(id)) g.visible = false;
    // tu nave y el compañero
    if (a.p) { if (!RP.me) RP.me = plainModel(S.P); RP.me.visible = true; poseLerp(RP.me, a.p, b.p || a.p, k); const bl = RP.me.getObjectByName("blades"); if (bl) bl.rotation.z += sp * 40; }
    else if (RP.me) RP.me.visible = false;
    if (a.w) { if (!RP.wg) RP.wg = plainModel(S.P); RP.wg.visible = true; poseLerp(RP.wg, a.w, b.w || a.w, k); } else if (RP.wg) RP.wg.visible = false;
    // trazadoras de tu arma 1
    if (a.fire && RP.me && RP.me.visible) {
      RP.fireAcc += sp; const step = 1 / C.W.gun.rate;
      _rF.set(0, 0, -1).applyQuaternion(RP.me.quaternion);
      while (RP.fireAcc > step) { RP.fireAcc -= step; RP.tracers.push({ p: RP.me.position.clone().addScaledVector(_rF, 6), v: _rF.clone().multiplyScalar(C.W.gun.speed + 150), life: 1.2 }); }
    } else RP.fireAcc = 0;
    let n = 0;
    for (let i = RP.tracers.length - 1; i >= 0; i--) { const r = RP.tracers[i]; r.life -= sp; r.p.addScaledVector(r.v, sp); if (r.life <= 0 || r.p.y < api.groundAt(r.p.x, r.p.z)) RP.tracers.splice(i, 1); }
    for (const r of RP.tracers) { if (n >= C.MAXB) break; _q.setFromUnitVectors(_z, _a.copy(r.v).normalize()); _m4.compose(r.p, _q, _s3.set(1, 1, C.W.gun.len)); C.bMesh.setMatrixAt(n, _m4); C.bMesh.setColorAt(n, C.C_PB); n++; }
    C.bMesh.count = n; C.bMesh.instanceMatrix.needsUpdate = true; if (C.bMesh.instanceColor) C.bMesh.instanceColor.needsUpdate = true;
    // estelas de cohetes, misiles y bombas (al pasar a cada foto nueva)
    if (RP.i !== RP.lastI) { RP.lastI = RP.i; for (const x of a.s) { C.fx.smoke.spawn(x[0], x[1], x[2], 0, 0.5, 0, 1.6, 1.2, 4.5, PC.tr0, PC.tr1, 0.6, -0.2); C.fx.fire.spawn(x[0], x[1], x[2], 0, 0, 0, 0.08, 2, 0.6, [1, 0.8, 0.4, 1], [1, 0.4, 0.1, 0], 0, 0); } }
    // explosiones
    while (RP.evI < REC.ev.length && REC.ev[RP.evI].t <= RP.t) { const ev = REC.ev[RP.evI++]; _rU.set(ev.p[0], ev.p[1], ev.p[2]); C.boom(_rU, ev.s); snd("explosion", _rU.distanceTo(camera.position), Math.min(2, ev.s)); }
    // la torre: su vida en cada momento (si cae, se ve caer)
    { const o = towers()[0]; if (o) { const L = Math.ceil(a.hp / 10); if (L !== RP.lvl) { o.tw.setLevel(L, RP.lvl >= 0 && L < RP.lvl); if (L === 0 && RP.lvl > 0) snd("collapse"); RP.lvl = L; } } }
    const scale = api.pointScale(), light = 1 - 0.85 * (api.SKY.night || 0);
    C.fx.fire.update(sp, 0, 0, scale); C.fx.smoke.update(sp, 2, 1, scale, light); C.fx.sparks.update(sp, 0, 0, scale);
    const gl = []; for (const g of RP.ghosts.values()) if (g.visible) gl.push({ pos: g.position, alive: true, kind: "x" });
    C.lights.update(sp, api.SKY.night || 0, gl, () => true);
    C.drawReplayHud();
  }
  // Cámara de cine: un plano cada 4,5 s (detrás de la nave, pasada, desde la torre); al final, la torre si cae
  function replayCam(dt) {
    if (!RP.on) return false;
    const o = towers()[0], me = RP.me && RP.me.visible ? RP.me : null;
    const by = o ? o.tw.root.position.y : api.groundAt(0, 0);
    const tx = o ? o.x : 0, tz = o ? o.z : 0, H = o ? C.tH(o) : 300;
    const tail = RP.fell && RP.t > RP.t1 - 6;
    const kk = 1 - Math.exp(-dt * 4), kc = 1 - Math.exp(-dt * 9);
    if (tail) {
      if (RP.shot !== 9) { const ref = me ? me.position : camera.position, ax = ref.x - tx, az = ref.z - tz, l = Math.hypot(ax, az) || 1; RP.anchor.set(ax / l, 0, az / l); RP.shot = 9; RP.shotT = 0; RP.camP.copy(camera.position); }
      RP.shotT += dt;
      const d = H * 2.4 + 650 - RP.shotT * 25, want = _rR.set(tx + RP.anchor.x * d, by + H * 0.45 + 120, tz + RP.anchor.z * d);
      want.y = Math.max(want.y, api.groundAt(want.x, want.z) + 30);
      RP.camP.lerp(want, kk); RP.camL.lerp(_rU.set(tx, by + H * 0.4, tz), kk);
    } else {
      if ((RP.shotT -= dt) <= 0 || (!me && RP.shot !== 2)) {
        RP.shot = me ? (RP.shot + 1) % 3 : 2; RP.shotT = 4.5;
        if (me) { _rF.set(0, 0, -1).applyQuaternion(me.quaternion); _rR.set(1, 0, 0).applyQuaternion(me.quaternion); }
        if (RP.shot === 1 && me) {   // pasada: un punto por delante de la nave, a un lado
          // a qué velocidad va (de las fotos grabadas): la nave pasa junto a la cámara hacia la mitad del plano
          const F = REC.frames, f0 = F[RP.i], f1 = F[Math.min(F.length - 1, RP.i + 4)];
          const v = f0 && f1 && f0.p && f1.p && f1.t > f0.t ? Math.hypot(f1.p[0] - f0.p[0], f1.p[1] - f0.p[1], f1.p[2] - f0.p[2]) / (f1.t - f0.t) : 150;
          RP.anchor.copy(me.position).addScaledVector(_rF, Math.max(120, Math.min(700, v * 2))).addScaledVector(_rR, 28 + v * 0.06); RP.anchor.y += 8;
          RP.anchor.y = Math.max(RP.anchor.y, api.groundAt(RP.anchor.x, RP.anchor.z) + 15);
          RP.camP.copy(RP.anchor); RP.camL.copy(me.position);
        } else if (RP.shot === 2) {   // desde el pie de la torre, mirando la pelea
          const ref = me ? me.position : visibleGhost() || _rU.set(tx + 500, by + 300, tz);
          const ang = Math.atan2(ref.z - tz, ref.x - tx) + 0.7, r = (o ? C.tR(o) : 93) * 2.2 + 160;
          RP.anchor.set(tx + Math.cos(ang) * r, 0, tz + Math.sin(ang) * r); RP.anchor.y = api.groundAt(RP.anchor.x, RP.anchor.z) + 22;
          RP.camP.copy(RP.anchor); RP.camL.copy(ref);
        } else if (me) { RP.camP.copy(me.position).addScaledVector(_rF, -40); RP.camL.copy(me.position); }
      }
      if (RP.shot === 0 && me) {   // detrás de la nave
        _rF.set(0, 0, -1).applyQuaternion(me.quaternion); _rU.set(0, 1, 0).applyQuaternion(me.quaternion);
        const L = (S.P && S.P.len) || 10;
        RP.camP.lerp(_rR.copy(me.position).addScaledVector(_rF, -(L * 2.6 + 18)).addScaledVector(_rU, L * 0.6 + 4), kc);
        RP.camL.lerp(_rR.copy(me.position).addScaledVector(_rF, 60), kc);
      } else if (RP.shot === 1 && me) RP.camL.lerp(me.position, 1 - Math.exp(-dt * 10));
      else if (RP.shot === 2) { const tgt = me ? me.position : visibleGhost(); if (tgt) RP.camL.lerp(tgt, 1 - Math.exp(-dt * 6)); }
    }
    camera.position.copy(RP.camP); camera.up.set(0, 1, 0); camera.lookAt(RP.camL);
    return true;
  }

  Object.assign(C, { q4, recFrame, RP, rpBar, setRpSpeed, replayKey, replayStart, replayStop, poseLerp, plainModel, visibleGhost, replayFrame, replayCam });
}
