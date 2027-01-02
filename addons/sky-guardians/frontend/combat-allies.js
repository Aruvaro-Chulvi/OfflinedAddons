/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: apoyo: torretas antiaéreas, reflectores y compañero IA
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { AA_MIN, PC, AA_RANGE, AA_SPEED, AA_RATE, AA_DMG, AA_SPREAD } from "./combat-data.js";
import { TOWER_SCALE as TS } from "./tower.js";
import { disposeModel } from "./models.js";
import { createSearchlights } from "./lights.js";
import { toon } from "./toon.js";

export function initAllies(C) {
  const { api, THREE, S, scene, towers, snd, distToMe, V, rnd, game, pl, pk, enemies, models } = C;
  const { UP, _look } = C.T;
  // ── Torretas antiaéreas en la explanada de la torre (y, de noche, reflectores) ──
  const turrets = [];
  const lights = createSearchlights(api);
  const tMat = toon(THREE, { color: 0x5a6068, roughness: 0.6, metalness: 0.4 }), tDark = toon(THREE, { color: 0x2a2e33, roughness: 0.7 });
  const tLampOn = new THREE.MeshBasicMaterial({ color: 0x6dff8a }), tLampOff = new THREE.MeshBasicMaterial({ color: 0xff4030 });
  // Geometrías de las torretas: compartidas por todas (antes, nuevas en cada partida y sin liberar)
  const TG = { base: new THREE.CylinderGeometry(2.2, 2.8, 2, 12), body: new THREE.BoxGeometry(3, 1.8, 2.6), barrel: new THREE.CylinderGeometry(0.18, 0.22, 5, 6), lamp: new THREE.SphereGeometry(0.35, 8, 6) };
  function turretMesh() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(TG.base, tDark); base.position.y = 1; g.add(base);
    const yaw = new THREE.Group(); yaw.position.y = 2.6; g.add(yaw);
    yaw.add(new THREE.Mesh(TG.body, tMat));
    const pitch = new THREE.Group(); pitch.position.y = 0.3; yaw.add(pitch);
    for (const x of [-0.7, 0.7]) { const b = new THREE.Mesh(TG.barrel, tDark); b.rotation.x = Math.PI / 2; b.position.set(x, 0, -3); pitch.add(b); }
    const lamp = new THREE.Mesh(TG.lamp, tLampOn); lamp.position.set(0, 1.1, 1); yaw.add(lamp);
    g.scale.setScalar(TS); return { g, yaw, pitch, lamp };
  }
  function buildTurrets() {
    removeTurrets();
    for (const o of towers()) {
      if (o.kind === "monument") {   // alrededor del monumento, en el suelo (o en la azotea que haya allí)
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + Math.PI / 4, r = C.tR(o) + 45, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r;
          const m = turretMesh(); scene.add(m.g);
          const u = { o, m, pos: new THREE.Vector3(x, 0, z), muz: new THREE.Vector3(x, 0, z), cd: rnd() * 0.3, burstT: rnd() * 1.2, scanT: 0, tgt: null, on: true, free: true, settleT: 0 };
          settleTurret(u); turrets.push(u);
        }
        continue;
      }
      // en la explanada, delante de cada cara y a un lado (lejos de los contrafuertes y de la entrada); medidas sin escalar
      const ry = o.tw.root.rotation.y || 0, cr = Math.cos(ry), sr = Math.sin(ry);
      for (let k = 0; k < 4; k++) {
        const th = k * Math.PI / 2 + Math.PI / 6, lx = 26 * Math.sin(th), lz = 26 * Math.cos(th);
        const x = o.x + (lx * cr + lz * sr) * TS, z = o.z + (-lx * sr + lz * cr) * TS, y = o.tw.root.position.y + 0.6 * TS;
        const m = turretMesh(); m.g.position.set(x, y, z); m.yaw.rotation.y = Math.atan2(x - o.x, z - o.z) + Math.PI; scene.add(m.g);
        turrets.push({ o, m, pos: new THREE.Vector3(x, y, z), muz: new THREE.Vector3(x, y + 2.9 * TS, z), cd: rnd() * 0.3, burstT: rnd() * 1.2, scanT: 0, tgt: null, on: true });
      }
      // reflectores: en las esquinas de la explanada, entre las torretas
      const at = [];
      for (let k = 0; k < 4; k++) { const th = k * Math.PI / 2 + Math.PI * 0.42, lx = 27 * Math.sin(th), lz = 27 * Math.cos(th);
        at.push({ x: o.x + (lx * cr + lz * sr) * TS, y: o.tw.root.position.y + 0.6 * TS, z: o.z + (-lx * sr + lz * cr) * TS }); }
      lights.build(o, at, TS);
    }
    for (const o of towers()) if (o.kind === "monument") {   // monumento: reflectores entre las torretas
      const at = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, r = C.tR(o) + 40, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, rf = api.roofAt ? api.roofAt(x, z) : null; at.push({ x, y: rf ?? api.groundAt(x, z), z }); }
      lights.build(o, at, TS);
    }
  }
  function settleTurret(u) {   // torretas sueltas (monumento): en el suelo o la azotea; el suelo se afina al llegar teselas
    const roof = api.roofAt ? api.roofAt(u.pos.x, u.pos.z) : null, y = roof !== null && roof !== undefined ? roof : api.groundAt(u.pos.x, u.pos.z);
    u.pos.y = y; u.muz.set(u.pos.x, y + 2.9 * TS, u.pos.z);
    u.m.g.position.copy(u.pos); u.m.yaw.rotation.y = Math.atan2(u.pos.x - u.o.x, u.pos.z - u.o.z) + Math.PI;
  }
  function removeTurrets() { for (const u of turrets) scene.remove(u.m.g); turrets.length = 0; lights.clear(); }
  const _tA = V(), _tB = V(), _tZ = V();
  function updateTurrets(dt) {
    if (!turrets.length) return;
    // En familia, la fuerza de las torretas crece con los pilotos (como los enemigos) y la ventaja de cada uno suma
    const range = AA_RANGE * (1 + 0.15 * (C.N < 2 ? pk("aa") : C.sum(() => pk("aa")) / C.N)), force = C.sum(() => 1 + 0.35 * pk("aa"));
    for (const u of turrets) {
      if (u.free && game.time < 40 && (u.settleT -= dt) <= 0) { u.settleT = 2; settleTurret(u); }
      const on = u.o.hp >= AA_MIN && !game.over && !game.training;
      if (u.on !== on) { u.on = on; u.m.lamp.material = on ? tLampOn : tLampOff; }
      if (!on) { u.m.pitch.rotation.x += (-0.2 - u.m.pitch.rotation.x) * Math.min(1, dt * 2); continue; }
      if ((u.scanT -= dt) <= 0) {   // blanco: el más cercano; los que van a por la torre, primero
        u.scanT = 0.5; u.tgt = null; let bd = range;
        for (const e of enemies) if (e.alive && e.kind !== "dummy" && e.pos.y > u.pos.y + 15) { const d = e.pos.distanceTo(u.pos) * (C.KIND[e.kind].tower ? 1 : 1.6); if (d < bd) { bd = d; u.tgt = e; } }
      }
      const e = u.tgt; if (!e || !e.alive) { u.tgt = null; continue; }
      const lp = C.leadPoint(u.muz, _tZ, e, AA_SPEED, _tA), dir = _tB.copy(lp).sub(u.muz).normalize();
      u.m.yaw.rotation.y = Math.atan2(-dir.x, -dir.z); u.m.pitch.rotation.x = Math.asin(Math.max(-1, Math.min(1, dir.y)));
      if ((u.burstT -= dt) <= -0.9) u.burstT = 1.2;   // ráfagas de 1,2 s con 0,9 s de pausa
      if (u.burstT > 0 && (u.cd -= dt) <= 0 && lp.distanceTo(u.muz) < range) {
        u.cd = 1 / AA_RATE;
        dir.x += (rnd() - 0.5) * AA_SPREAD * 2; dir.y += (rnd() - 0.5) * AA_SPREAD * 2; dir.z += (rnd() - 0.5) * AA_SPREAD * 2; dir.normalize();
        const p0 = _tA.copy(u.muz).addScaledVector(dir, 4 * TS);
        C.addBullet(p0, _tB.copy(dir).multiplyScalar(AA_SPEED), AA_DMG * game.D.aaK * force, "a", 10);
        if (rnd() < 0.5) C.fx.fire.spawn(p0.x, p0.y, p0.z, 0, 0, 0, 0.05, 3, 1, PC.aa0, PC.mz1, 0, 0);
        snd("aa", distToMe(u.muz));
      }
    }
  }

  // ── Compañero IA: vuela tu misma nave; va a por lo que amenaza la torre (el jefe, primero) y, si no hay nada,
  //    se pone en formación a tu derecha. No lo pueden derribar; sus derribos no dan puntos (como las torretas) ──
  C.wing = null;
  const WING = { rate: 7, dmg: 3.2, speed: 950, spread: 0.012, range: 750 };
  const _wD = V(), _wT = V(), _wZ = V();
  function makeWing(planeId) {
    removeWing();
    const P = api.AIRCRAFT.find(a => a.id === planeId); if (!P || !S.flight) return;
    const model = api.buildModel(P);
    model.traverse(c => { if (c.name === "cockpit" || c.name === "gear") c.visible = false; });
    scene.add(model);
    const f = S.flight, ax = f.axes();
    C.wing = { model, P, pos: f.pos.clone().addScaledVector(ax.right, 60).addScaledVector(ax.fwd, -40), dir: ax.fwd.clone(), vel: V(), bank: 0,
      turn: 1.15, speed: C.playerCruise, tgt: null, scanT: 0, cd: 0, burstT: 1, breakT: 0, R: 8 };
  }
  function removeWing() { if (C.wing) disposeModel(C.wing.model); C.wing = null; }   // modelo propio (api.buildModel): se libera
  function updateWing(dt) {
    const w = C.wing; if (!w) return;
    const f = S.flight, o = towers()[0];
    if ((w.scanT -= dt) <= 0) {   // blanco: lo que va a por la torre cerca de ella; si no, lo que te ataca
      w.scanT = 0.8; w.tgt = null; let bd = Infinity;
      for (const e of enemies) {
        if (!e.alive || e.kind === "dummy" || e.kind === "hmissile") continue;
        const dW = e.pos.distanceTo(w.pos), dT = o ? Math.hypot(e.pos.x - o.x, e.pos.z - o.z) : Infinity;
        if (dT > 3200 && dW > 1600) continue;
        const sc = dW + (C.KIND[e.kind].tower ? 0 : 900) - (e.kind === "boss" ? 1500 : 0);
        if (sc < bd) { bd = sc; w.tgt = e; }
      }
    }
    const desired = _wD, e = w.tgt && w.tgt.alive ? w.tgt : null;
    let want = C.playerCruise * 1.05;
    if (e) {
      const d = e.pos.distanceTo(w.pos);
      if (w.breakT > 0) { w.breakT -= dt; desired.copy(w.dir).setY(0.35); }
      else { C.leadPoint(w.pos, w.vel, e, WING.speed, desired).sub(w.pos); if (d < 140) w.breakT = 1.6; }
      // ráfagas cuando lo tiene delante
      const ang = w.dir.angleTo(_wT.copy(C.leadPoint(w.pos, w.vel, e, WING.speed, _wZ)).sub(w.pos).normalize());
      if ((w.burstT -= dt) <= -0.8) w.burstT = 1.1;
      if (w.burstT > 0 && d < WING.range && ang < 0.09 && (w.cd -= dt) <= 0) {
        w.cd = 1 / WING.rate;
        const p0 = _wZ.copy(w.pos).addScaledVector(w.dir, 8), dir = _wT.copy(w.dir);
        dir.x += (rnd() - 0.5) * WING.spread * 2; dir.y += (rnd() - 0.5) * WING.spread * 2; dir.z += (rnd() - 0.5) * WING.spread * 2; dir.normalize();
        C.addBullet(p0, dir.multiplyScalar(WING.speed).add(w.vel), WING.dmg, "w", 12);
        snd("aa", distToMe(p0));
      }
    } else if (f && pl.alive && !(S.crashT > 0)) {   // formación: a tu derecha, algo adelantado y más alto (para que se vea con la cámara de persecución)
      const ax = f.axes(), slot = _wT.copy(f.pos).addScaledVector(ax.right, 38).addScaledVector(ax.fwd, 12).addScaledVector(ax.up, 6);
      desired.copy(slot).sub(w.pos);
      const d = desired.length();
      want = f.vel.length() + Math.max(-40, Math.min(80, (d - 20) * 0.6 * Math.sign(desired.dot(w.dir) || 1)));
      if (d < 60) desired.addScaledVector(ax.fwd, 60);   // ya en su sitio: rumbo paralelo
    } else if (o) desired.set(o.x - w.pos.x, 0, o.z - w.pos.z).normalize().add(_wT.set(-(o.z - w.pos.z), 0, o.x - w.pos.x).normalize());   // da vueltas a la torre
    else desired.copy(w.dir);
    C.avoid(w, desired, 160, null, true);
    C.steer(w, desired, dt);
    w.speed += (Math.max(C.playerCruise * 0.6, Math.min(C.playerCruise * 1.5, want)) - w.speed) * Math.min(1, dt * 1.2);
    w.vel.copy(w.dir).multiplyScalar(w.speed);
    w.pos.addScaledVector(w.vel, dt);
    const gY = api.groundAt(w.pos.x, w.pos.z); if (w.pos.y < gY + 40) w.pos.y = gY + 40;
    _look.copy(w.pos).sub(w.dir);
    w.model.position.copy(w.pos); w.model.up.copy(UP); w.model.lookAt(_look); w.model.rotateZ(-w.bank);
    const bl = w.model.getObjectByName("blades"); if (bl) bl.rotation.z += dt * 40;
  }

  Object.assign(C, { turrets, lights, tMat, tDark, tLampOn, tLampOff, TG, turretMesh, buildTurrets, settleTurret, removeTurrets, updateTurrets, WING, makeWing, removeWing, updateWing });
}
