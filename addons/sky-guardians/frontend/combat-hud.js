/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: HUD de combate (lienzo 2D propio): marcas, retícula, radar, barras, avisos y el HUD de la repetición
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { COMBO_MAX, comboWin, POWER, AA_MIN, PERKS, CORNERS, FLARE_RECHARGE } from "./combat-data.js";
import { bindings as B, keyName, padName } from "./controls.js";
import { PERF_DEBUG } from "./stats.js";

export function initHud(C) {
  const { api, S, camera, t, towers, snd, V, ZONE, zc, game, pl, pk, maxHull, maxShield, ammoMax, flaresMax, enemies, blink } = C;
  const { _a, _b, _c, _e1, _e2 } = C.T;
  // La torre (barra de arriba): vida y parpadeo si la atacan. dt: el de su capa (ver drawHud)
  function drawTowerBar(W2, dt) {
    const o = towers()[0]; if (!o) return;
    const bw = 260, x = W2 / 2 - bw / 2, y0 = 88;
    g2.textAlign = "center"; g2.font = "700 12px system-ui";
    if (o.attackedT > 0) o.attackedT -= dt;
    if (o.warnT > 0) o.warnT -= dt;
    const dead = o.hp <= 0, hit = o.attackedT > 0;
    // atacada: parpadea en rojo
    g2.fillStyle = hit && blink(250) ? "rgba(160,30,20,.8)" : "rgba(10,12,16,.6)"; g2.fillRect(x, y0, bw, 22);
    const col = dead ? "#6b7078" : o.hp > 60 ? "#7ee08a" : o.hp > 30 ? "#ffb020" : "#ff5040";
    if (!dead) { g2.fillStyle = col; g2.fillRect(x + 2, y0 + 17, (bw - 4) * o.hp / 100, 3); }
    g2.fillStyle = col; const lbl = t("towerLbl"); g2.fillText(dead ? `${lbl} ✕` : `${lbl} ${Math.ceil(o.hp)}%`, x + bw / 2, y0 + 14);
  }
  // Jugando solo, arriba en un panel: enemigos, tiempo aguantado (es el récord) y bajas, y debajo la vida de la torre
  function drawTop(W2, dt) {
    let alive = 0; for (const e of enemies) if (e.alive) alive++;
    const eT = t("enemies", { n: alive }), kT = t("kills", { n: game.kills }); g2.textAlign = "center"; g2.font = "600 14px system-ui, sans-serif";
    const sw = Math.max(g2.measureText(eT).width, g2.measureText(kT).width, 84) + 20, w = 104 + sw * 2, x = W2 / 2 - w / 2, o = towers()[0];
    panel(x, 10, w, 60, 10);
    g2.fillStyle = "#cfd6dd"; g2.fillText(eT, W2 / 2 - 52 - sw / 2, 33); g2.fillText(kT, W2 / 2 + 52 + sw / 2, 33);
    g2.fillStyle = game.best > 0 && game.time > game.best ? "#ffd23a" : "#ffffff"; g2.font = "800 27px system-ui, sans-serif"; g2.fillText(clock(game.time), W2 / 2, 38);
    if (!o) return;
    if (o.attackedT > 0) o.attackedT -= dt; if (o.warnT > 0) o.warnT -= dt;
    const dead = o.hp <= 0, hit = o.attackedT > 0, bw = w - 24, col = dead ? "#6b7078" : o.hp > 60 ? "#4fd06a" : o.hp > 30 ? "#ffb020" : "#ff4030";
    g2.fillStyle = hit && blink(250) ? "rgba(190,30,20,.9)" : "rgba(255,255,255,.12)"; g2.beginPath(); g2.roundRect(x + 12, 47, bw, 15, 4); g2.fill();
    if (!dead) { g2.fillStyle = col; g2.beginPath(); g2.roundRect(x + 12, 47, Math.max(4, bw * o.hp / 100), 15, 4); g2.fill(); }
    const lbl = dead ? `${t("towerLbl")} ✕` : `${t("towerLbl")} ${Math.ceil(o.hp)}%`; g2.font = "800 11px system-ui, sans-serif"; g2.lineWidth = 3; g2.strokeStyle = "rgba(0,0,0,.7)"; g2.strokeText(lbl, W2 / 2, 58.5); g2.fillStyle = "#fff"; g2.fillText(lbl, W2 / 2, 58.5); g2.lineWidth = 2;
  }
  // Lo tuyo, en arcos alrededor de la nave: a la izquierda escudo y casco; a la derecha el calor del arma y la energía del turbo;
  // debajo, cohetes y bengalas. Se atenúan si no hay nada que mirar
  let arcA = 1;
  function drawShip(W2, H2, f, dt) {
    if (!pl.alive || S.crashT > 0) return;
    const s = toScreen(f.pos, W2, H2, _shipS), out = !s.front || api.rig.mode !== "chase"; let x = s.x, y = s.y, r = 150;
    if (out) { x = W2 / 2; y = H2 * 0.66; } else r = Math.max(120, Math.min(H2 * 0.29, 9.2 / (camera.position.distanceTo(f.pos) * Math.tan(camera.fov * Math.PI / 360)) * H2 / 2));
    x = Math.max(r + 20, Math.min(W2 - r - 20, x)); y = Math.max(r, Math.min(H2 - r * 0.92 - 34, y));
    const hullK = pl.hull / maxHull(), shK = pl.shield / maxShield(), busy = hullK < 0.6 || shK < 0.98 || pl.heat > 0.05 || pl.boosting || pl.near > 0.1 || pl.drift > 0.1 || pl.ammo < ammoMax() * 0.4 || game.time < 25;
    arcA += ((busy ? 1 : 0.5) - arcA) * Math.min(1, dt * 5); g2.globalAlpha = arcA; g2.lineCap = "butt";
    const SPAN = 0.62, arc = (side, rr, k, col, w) => {   // side −1: izquierda · se llena de abajo arriba
      k = Math.max(0, Math.min(1, k)); const c = side < 0 ? Math.PI : 0, a0 = c + SPAN * (side < 0 ? -1 : 1), a1 = c - SPAN * (side < 0 ? -1 : 1), ccw = side > 0;
      g2.lineWidth = w + 3; g2.strokeStyle = "rgba(6,4,14,.6)"; g2.beginPath(); g2.arc(x, y, rr, a0, a1, ccw); g2.stroke();
      g2.lineWidth = w; g2.strokeStyle = "rgba(255,255,255,.14)"; g2.beginPath(); g2.arc(x, y, rr, a0, a1, ccw); g2.stroke();
      if (k > 0.004) { g2.strokeStyle = col; g2.beginPath(); g2.arc(x, y, rr, a0, a0 + (a1 - a0) * k, ccw); g2.stroke(); }
    };
    arc(-1, r + 11, shK, "#3aa8ff", 5); arc(-1, r, hullK, hullK < 0.3 ? (blink(250) ? "#a8322a" : "#ff4030") : hullK < 0.6 ? "#ffb020" : "#4fd06a", 8);
    arc(1, r + 11, pl.heat, pl.over ? "#ff4030" : pl.heat > 0.7 ? "#ffb020" : "#e8e0c8", 5); arc(1, r, pl.nrg, pl.boosting ? "#ffffff" : pl.near > 0.1 || pl.drift > 0.3 ? "#9af6ff" : "#19d8ff", 8);
    // Cohetes (arco de abajo) y bengalas
    const AM = ammoMax(), st = Math.min(0.075, 1.15 / AM);
    for (let i = 0; i < AM; i++) { const a = Math.PI / 2 + (AM - 1) * st / 2 - i * st; g2.strokeStyle = i < pl.ammo ? "#fff" : "rgba(255,255,255,.2)"; g2.lineWidth = 9; g2.beginPath(); g2.arc(x, y, r * 0.92, a - st * 0.36, a + st * 0.36); g2.stroke(); }
    if (pl.ammo < AM) { const k = Math.min(1, pl.reloadT / (C.W.sec.reload * (1 - 0.2 * pk("sec")))); g2.strokeStyle = "#3aa8ff"; g2.lineWidth = 2; g2.beginPath(); g2.arc(x, y, r * 0.92 + 9, Math.PI / 2 + AM * st / 2, Math.PI / 2 + AM * st / 2 - AM * st * k, true); g2.stroke(); }
    const n = flaresMax(); for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (n - 1) * 0.045 - i * 0.09; g2.fillStyle = i < pl.flares ? "#ffd86a" : "rgba(255,255,255,.2)"; g2.beginPath(); g2.arc(x + Math.cos(a) * (r * 0.92 + 19), y + Math.sin(a) * (r * 0.92 + 19), 4, 0, 7); g2.fill(); }
    // Qué es cada arco: solo al empezar y en el entrenamiento
    const ly = y + Math.sin(SPAN) * (r + 6) + 18, lx = Math.cos(SPAN) * (r + 6), word = (txt, side, dy, col) => { g2.textAlign = side < 0 ? "right" : "left"; g2.font = "700 12px system-ui, sans-serif"; g2.lineWidth = 3; g2.strokeStyle = "rgba(0,0,0,.7)"; g2.strokeText(txt, x + side * lx, ly + dy); g2.fillStyle = col; g2.fillText(txt, x + side * lx, ly + dy); };
    if (game.time < 25 || game.training) { word(t("shield"), -1, 0, "#8ccbff"); word(t("hull"), -1, 15, "#8fe6a0"); word(t(C.W.gun.name), 1, 0, "#e8e0c8"); word(t("energy"), 1, 15, "#7feaff"); }
    else if (pl.over) word(t("overheat"), 1, 0, "#ff6a50");
    if (pl.locks.length) word(t("locks", { n: pl.locks.length }), 1, 30, "#ffd23a");
    g2.globalAlpha = 1; g2.lineWidth = 2; g2.textAlign = "center";
  }
  // Líneas de velocidad con el turbo (y, más suaves, a ras de calle)
  let spd = 0;
  function drawSpeed(W2, H2, f, dt) {
    const want = pl.alive && S.crashT <= 0 ? (pl.boosting || pl.turbo > 0 ? 1 : pl.low && f.speed > S.P.vmax * 0.65 ? 0.3 : 0) : 0, k = VP.multi ? want : (spd += (want - spd) * Math.min(1, dt * 6)); if (k < 0.03) return;
    const T = performance.now() / 1000, D = Math.hypot(W2, H2) / 2, n = VP.multi ? 14 : 30;
    g2.strokeStyle = "#dff4ff"; g2.lineWidth = 1.6;
    for (let i = 0; i < n; i++) { const ph = (T * 2.6 + i * 0.618) % 1, a = i * 2.39996 + Math.floor(T * 2.6 + i * 0.618) * 1.7, r0 = D * (0.5 + 0.55 * ph), l = D * (0.05 + 0.14 * ph); g2.globalAlpha = k * 0.42 * Math.sin(ph * Math.PI); g2.beginPath(); g2.moveTo(W2 / 2 + Math.cos(a) * r0, H2 / 2 + Math.sin(a) * r0); g2.lineTo(W2 / 2 + Math.cos(a) * (r0 + l), H2 / 2 + Math.sin(a) * (r0 + l)); g2.stroke(); }
    g2.globalAlpha = 1; g2.lineWidth = 2;
  }
  // En familia caen kits y potenciadores para todos: en cada vista, solo los dos más cercanos (jugando solo no hay más de dos)
  function closest(list, f) {
    if (!VP.multi || list.length < 3) return list;
    return list.slice().sort((a, b) => a.p.distanceToSquared(f.pos) - b.p.distanceToSquared(f.pos)).slice(0, 2);
  }
  // Marcas en el mundo (se mueven con la cámara): la torre atacada, kits, compañero, potenciadores y anillo
  function drawWorldMarks(W2, H2, f) {
    // rombo sobre la torre atacada; si no se ve, flecha en el borde
    const o = towers()[0]; if (o && o.hp > 0 && o.attackedT > 0) marker(C.towerAim(o, _e1, 150), "#ff9a3a", t("towerLbl"), W2, H2, "diamond");
    for (const k of closest(C.kits, f)) marker(k.p, "#6dff8a", "+", W2, H2, "plus", f);
    if (C.wing && C.wing.pos.distanceTo(f.pos) > 300) marker(C.wing.pos, "#8fd0ff", t("wingLbl"), W2, H2, "ring", f);   // en formación no hace falta
    for (const w of closest(C.powers, f)) if (w.p.distanceTo(f.pos) < 3000) marker(w.p, POWER[w.k].css, t("pw_" + w.k), W2, H2, "diamond", f);
    if (C.flow.next && (C.flow.n || C.flow.next.distanceTo(f.pos) < 2500)) marker(C.flow.next, "#ffc21a", C.flow.n ? `${t("flowRun")} ${C.flow.n + 1}/${C.flow.gates.length} · ${Math.ceil(C.flow.T)} s` : t("flowRun"), W2, H2, "ring", f);
    if (pl.kit && C.ring.for) marker(C.ring.pos, "#6dff8a", t("ringLbl"), W2, H2, "ring", f);
    // Compañeros («Jugar en familia»): su nombre encima, si están a la vista
    for (let j = 0; j < C.N; j++) if (j !== C.cur && C.up(j)) {
      const o = C.flightOf(j), w = C.crew[j].C.who, s = toScreen(o.pos, W2, H2); if (!s.front || s.x < 0 || s.x > W2 || s.y < 0 || s.y > H2) continue;
      g2.fillStyle = w.color; g2.textAlign = "center"; g2.font = "700 12px system-ui"; g2.fillText(`▾ ${w.name}`, s.x, s.y - 14);
    }
    // («Torretas apagadas» y «Kit a bordo» van ahora en la columna central de drawHud, sin pisarse)
  }
  // Jefe: vida, fase y motores
  function drawBossBar(W2, H2) {
    const boss = enemies.find(e => e.alive && e.kind === "boss");
    if (boss) {
      const bw2 = 360, bx = W2 / 2 - bw2 / 2, by = H2 - 24;
      g2.fillStyle = "rgba(10,12,16,.6)"; g2.fillRect(bx - 8, by - 20, bw2 + 16, 40);
      g2.fillStyle = "#ffb020"; g2.font = "700 12px system-ui"; g2.textAlign = "left"; g2.fillText(`${t("bossLbl")} · ${t("phaseN", { n: boss.phase || 1 })}`, bx, by - 6);
      g2.fillStyle = "rgba(255,255,255,.12)"; g2.fillRect(bx, by, bw2, 8); g2.fillStyle = "#ffb020"; g2.fillRect(bx, by, bw2 * Math.max(0, boss.hp) / boss.maxHp, 8);
      for (let i = 0; i < boss.engines.length; i++) { g2.fillStyle = boss.engines[i].alive ? "#f2f4f6" : "#ff5040"; g2.fillRect(bx + bw2 - 4 * 22 + i * 22, by - 16, 18, 8); }
    }
  }
  // Radar: la zona de combate vista desde arriba, girando con la nave (arriba = adonde vas)
  function drawRadar(W2, H2, f) {
    const R = VP.multi ? 46 : 78, cx = 18 + R, cy = H2 - 18 - R, range = 6200;
    const { fwd } = f.axes(), fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
    const P = (x, z) => { const dx = x - f.pos.x, dz = z - f.pos.z; let sx = (dx * -fz + dz * fx) / range * R, sy = -(dx * fx + dz * fz) / range * R; const l = Math.hypot(sx, sy); if (l > R - 4) { sx *= (R - 4) / l; sy *= (R - 4) / l; } _rp[0] = cx + sx; _rp[1] = cy + sy; return _rp; };   // se desestructura al momento: un solo array
    g2.fillStyle = "rgba(8,12,16,.62)"; g2.beginPath(); g2.arc(cx, cy, R, 0, 7); g2.fill();
    g2.strokeStyle = "rgba(160,200,220,.25)"; g2.lineWidth = 1;
    for (const k of [0.33, 0.66]) { g2.beginPath(); g2.arc(cx, cy, R * k, 0, 7); g2.stroke(); }
    g2.beginPath(); g2.moveTo(cx - R, cy); g2.lineTo(cx + R, cy); g2.moveTo(cx, cy - R); g2.lineTo(cx, cy + R); g2.stroke();
    // borde de la zona (6 km) como círculo alrededor de la torre
    const zc0 = zc(), [zx, zy] = P(zc0.x, zc0.z); g2.strokeStyle = "rgba(255,176,32,.45)"; g2.beginPath(); g2.arc(zx, zy, 6000 / range * R, 0, 7); g2.save(); g2.beginPath(); g2.arc(cx, cy, R, 0, 7); g2.clip(); g2.beginPath(); g2.arc(zx, zy, 6000 / range * R, 0, 7); g2.stroke(); g2.restore();
    { const o = towers()[0]; if (o) { const [x, y] = P(o.x, o.z); g2.fillStyle = o.hp <= 0 ? "#6b7078" : o.attackedT > 0 && !blink(250) ? "#ff5040" : o.hp > 60 ? "#7ee08a" : o.hp > 30 ? "#ffb020" : "#ff5040"; g2.fillRect(x - 4, y - 4, 8, 8); } }
    if (game.next && !game.over && !game.training) for (const a of game.next.sectors) {   // por dónde llegarán en unos segundos
      const [x, y] = P(zc0.x + Math.cos(a) * ZONE, zc0.z + Math.sin(a) * ZONE), ang = Math.atan2(y - cy, x - cx);
      g2.save(); g2.translate(x, y); g2.rotate(ang + Math.PI); g2.fillStyle = blink(400) ? "#ffb020" : "#b77a10";
      g2.beginPath(); g2.moveTo(7, 0); g2.lineTo(-5, -6); g2.lineTo(-5, 6); g2.closePath(); g2.fill(); g2.restore();
    }
    if (C.wing) { const [x, y] = P(C.wing.pos.x, C.wing.pos.z); g2.fillStyle = "#8fd0ff"; g2.beginPath(); g2.arc(x, y, 3.5, 0, 7); g2.fill(); }
    for (const k of C.kits) { const [x, y] = P(k.p.x, k.p.z); g2.strokeStyle = "#6dff8a"; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x - 4, y); g2.lineTo(x + 4, y); g2.moveTo(x, y - 4); g2.lineTo(x, y + 4); g2.stroke(); }
    if (pl.kit && C.ring.for) { const [x, y] = P(C.ring.pos.x, C.ring.pos.z); g2.strokeStyle = "#6dff8a"; g2.lineWidth = 2; g2.beginPath(); g2.arc(x, y, 5, 0, 7); g2.stroke(); }
    for (let j = 0; j < C.N; j++) if (j !== C.cur && C.up(j)) { const o = C.flightOf(j).pos, [x, y] = P(o.x, o.z); g2.fillStyle = C.crew[j].C.who.color; g2.beginPath(); g2.arc(x, y, 3.5, 0, 7); g2.fill(); }
    for (const m of C.emissiles) { const [x, y] = P(m.p.x, m.p.z); g2.lineWidth = 1.5; shapeIcon("cruise", x, y, 3, "#ff3b30"); }
    // con tormenta, el radar falla a ratos (estática)
    const storm = game.weather === "storm", jam = storm && (performance.now() / 1000) % 7 < 0.6;
    if (storm) { g2.fillStyle = "rgba(200,220,235,.25)"; for (let i = 0; i < (jam ? 60 : 8); i++) { const a2 = Math.random() * 7, r2 = Math.sqrt(Math.random()) * (R - 3); g2.fillRect(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, 1.5, 1.5); } }
    for (const e of enemies) {
      if (!e.alive || jam) continue;
      const [x, y] = P(e.pos.x, e.pos.z), big = e.kind === "boss" ? 5 : e.kind === "bomber" ? 4 : 3;
      g2.lineWidth = 1.5; shapeIcon(e.kind, x, y, big, e === pl.lockTarget ? "#ffffff" : C.KIND[e.kind].tower ? "#ff8c2a" : "#ff5040", true); g2.lineWidth = 2;
    }
    g2.fillStyle = "#e6f2ff"; g2.beginPath(); g2.moveTo(cx, cy - 7); g2.lineTo(cx + 5, cy + 5); g2.lineTo(cx, cy + 2); g2.lineTo(cx - 5, cy + 5); g2.closePath(); g2.fill();
    g2.lineWidth = 2;
    // ventajas que llevas: encima del radar
    const owned = Object.keys(PERKS).filter(k => pk(k) > 0);
    if (owned.length && !VP.multi) {   // en familia, cada uno las ve en su móvil
      let y = cy - R - 16; g2.font = "15px system-ui"; g2.textAlign = "left"; let x = 18;
      for (const k of owned) { g2.fillStyle = "#fff"; g2.fillText(PERKS[k].icon, x, y); if (pk(k) > 1) { g2.font = "700 10px system-ui"; g2.fillStyle = "#ffd23a"; g2.fillText(String(pk(k)), x + 15, y + 3); g2.font = "15px system-ui"; } x += pk(k) > 1 ? 26 : 21; if (x > 2 * R) { x = 18; y -= 20; } }
    }
    if (game.weather && game.weather !== "clear" && !VP.multi) { g2.font = "600 11px system-ui"; g2.textAlign = "center"; g2.fillStyle = "#cfe8ff"; g2.fillText(t("wx_" + game.weather), cx, cy + R + 13); }
  }
  function marker(p, col, label, W2, H2, shape, f) {
    const s = toScreen(p, W2, H2), on = s.front && s.x > 0 && s.x < W2 && s.y > 0 && s.y < H2;
    g2.strokeStyle = col; g2.fillStyle = col; g2.lineWidth = 2;
    if (on) {
      if (shape === "diamond") { g2.beginPath(); g2.moveTo(s.x, s.y - 10); g2.lineTo(s.x + 10, s.y); g2.lineTo(s.x, s.y + 10); g2.lineTo(s.x - 10, s.y); g2.closePath(); g2.stroke(); }
      else if (shape === "plus") { g2.beginPath(); g2.moveTo(s.x - 8, s.y); g2.lineTo(s.x + 8, s.y); g2.moveTo(s.x, s.y - 8); g2.lineTo(s.x, s.y + 8); g2.stroke(); g2.beginPath(); g2.arc(s.x, s.y, 13, 0, 7); g2.stroke(); }
      else { g2.beginPath(); g2.arc(s.x, s.y, 16, 0, 7); g2.stroke(); }
      g2.textAlign = "center"; g2.font = "700 12px system-ui";
      g2.fillText(f ? `${label}  ${Math.round(p.distanceTo(f.pos))} m` : label, s.x, s.y - 16);
    } else {
      let dx = s.x - W2 / 2, dy = s.y - H2 / 2; if (!s.front) { dx = -dx; dy = -dy; }
      const a = Math.atan2(dy, dx), R = Math.min(W2, H2) * 0.4, ex = W2 / 2 + Math.cos(a) * R, ey = H2 / 2 + Math.sin(a) * R;
      g2.save(); g2.translate(ex, ey); g2.rotate(a); g2.beginPath(); g2.moveTo(14, 0); g2.lineTo(-7, -9); g2.lineTo(-7, 9); g2.closePath(); g2.fill(); g2.restore();
      g2.textAlign = "center"; g2.font = "700 11px system-ui"; { const off = 16 + Math.abs(Math.cos(a)) * g2.measureText(label).width / 2; g2.fillText(label, ex - Math.cos(a) * off, ey - Math.sin(a) * 20 + 4); }
    }
  }

  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  // ── HUD de combate (lienzo propio encima de todo) ──
  const hc = document.createElement("canvas"); hc.id = "sg-hud";
  Object.assign(hc.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: 40 });
  document.body.appendChild(hc);
  // HUD barato (gráficos «Rendimiento» o la calidad automática del motor muy rebajada): lo que cambia poco (radar,
  // barras, textos, rótulos) va en otro lienzo, encima, que se repinta a 30 Hz; en este, a cada fotograma, solo lo que
  // se mueve con la cámara (retícula, corchetes, marcas). Los dos a resolución 1×.
  const hcS = document.createElement("canvas"); hcS.id = "sg-hud2";
  Object.assign(hcS.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: 40, display: "none" });   // oculto si no se usa (una capa más que componer)
  document.body.appendChild(hcS);
  const gF = hc.getContext("2d"), gS = hcS.getContext("2d");
  let g2 = gF;   // el lienzo en el que dibujan las piezas (marker, panel…) en cada momento
  C.hudScale = 1; C.mouseHint = false;
  const _pp = V(), _rp = [0, 0];
  // Proyección a la pantalla: escribe en «out» (por defecto, un objeto de trabajo que se reutiliza: usarlo al momento)
  const _scr = { x: 0, y: 0, front: false }, _aimS = { x: 0, y: 0, front: false }, _shipS = { x: 0, y: 0, front: false };
  function toScreen(p, W2, H2, out = _scr) { _pp.copy(p).project(VP.cam); out.x = (_pp.x + 1) / 2 * W2; out.y = (1 - _pp.y) / 2 * H2; out.front = _pp.z < 1 && _pp.z > -1; return out; }
  // Escala del HUD: la elegida (s/m/l) pero, si la ventana es estrecha o baja, menor, para que quepa sin pisarse
  // (el diseño necesita unos 900 × 560 px lógicos: radar, paneles de abajo y potenciadores)
  const HUD_W = 900, HUD_H = 560;
  // Trozo de la pantalla en el que se dibuja (píxeles CSS): entera o, en familia, la vista de cada piloto (multi)
  const VP = { x: 0, y: 0, w: 0, h: 0, cam: camera, multi: false };
  const hudK = () => (VP.multi ? Math.min(VP.w / 560, VP.h / 330) * Math.max(0.85, Math.min(1, C.hudScale)) : Math.min(C.hudScale, innerWidth / HUD_W, innerHeight / HUD_H));
  C.dmgA = 0; let dmgGrad = null, dmgGW = 0, dmgGH = 0, dmgGC = null;   // viñeta de daño: intensidad y degradado guardado
  // Forma de cada tipo de enemigo (también para quien no distingue bien rojo y naranja)
  const SHAPE = { escort: "tri", attacker: "tri", heli: "sq", bomber: "dia", boss: "dia2", drone: "dot", cruise: "x", hmissile: "x", dummy: "tri" };
  function shapeIcon(kind, x, y, r, col, fill = false) {
    const sh = SHAPE[kind] || "dot";
    g2.strokeStyle = col; g2.fillStyle = col; g2.beginPath();
    if (sh === "tri") { g2.moveTo(x, y - r); g2.lineTo(x + r * 0.9, y + r * 0.7); g2.lineTo(x - r * 0.9, y + r * 0.7); g2.closePath(); }
    else if (sh === "sq") g2.rect(x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5);
    else if (sh === "dia" || sh === "dia2") { const k = sh === "dia2" ? 1.4 : 1; g2.moveTo(x, y - r * k); g2.lineTo(x + r * k, y); g2.lineTo(x, y + r * k); g2.lineTo(x - r * k, y); g2.closePath(); }
    else if (sh === "x") { g2.moveTo(x - r, y - r); g2.lineTo(x + r, y + r); g2.moveTo(x + r, y - r); g2.lineTo(x - r, y + r); g2.stroke(); return; }
    else { g2.arc(x, y, r * 0.6, 0, 7); g2.fill(); return; }
    if (fill) g2.fill(); else g2.stroke();
  }
  function panel(x, y, w, h, r = 10) {
    g2.fillStyle = "rgba(10,13,18,.62)"; g2.strokeStyle = "rgba(255,255,255,.08)"; g2.lineWidth = 1;
    g2.beginPath(); g2.roundRect(x, y, w, h, r); g2.fill(); g2.stroke(); g2.lineWidth = 2;
  }
  // Iconos de las armas (dibujados): balas, cohete, misil
  function weaponIcon(kind, x, y, col) {
    g2.fillStyle = col; g2.strokeStyle = col; g2.lineWidth = 1.5;
    if (kind === "gun2" || kind === "cannon") { for (const dx of kind === "gun2" ? [0, 6] : [3]) { g2.beginPath(); g2.roundRect(x + dx, y - 6, 4, 11, 2); g2.fill(); } }
    else { g2.beginPath(); g2.moveTo(x, y + 6); g2.lineTo(x, y - 3); g2.lineTo(x + 3, y - 7); g2.lineTo(x + 6, y - 3); g2.lineTo(x + 6, y + 6); g2.closePath(); g2.fill();
      if (kind === "missiles") { g2.beginPath(); g2.moveTo(x - 2, y + 6); g2.lineTo(x + 8, y + 6); g2.stroke(); } }
    g2.lineWidth = 2;
  }
  const hudLow = () => { const aq = window.__fsDbg && window.__fsDbg.AQ; return C.gfxLevel === "perf" || !!(aq && aq.lvl >= 5); };   // 5: el motor ya va con posproceso ligero
  // Tamaño del lienzo en píxeles enteros (con un dpr fraccionario, comparar con innerWidth × dpr lo redimensionaba —y lo
  // vaciaba— en cada fotograma)
  function fit(cv, dpr) { const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  // Capa lenta: como mucho cada SLOW_MS; slowDt guarda el tiempo de juego que pasa entre dos pintadas (rótulo, viñeta…)
  const SLOW_MS = 1000 / 30;
  let slowAt = -1e9, slowDt = 0, slowDirty = false, slowShown = false;
  const showSlow = on => { if (slowShown !== on) { slowShown = on; hcS.style.display = on ? "" : "none"; } };
  function clearSlow() { if (slowDirty) { gS.setTransform(1, 0, 0, 1, 0, 0); gS.clearRect(0, 0, hcS.width, hcS.height); slowDirty = false; } }
  function clearHud() { g2 = gF; gF.setTransform(1, 0, 0, 1, 0, 0); gF.clearRect(0, 0, hc.width, hc.height); slowDirty = true; clearSlow(); }
  // Coste del HUD en depuración (panel.html?perf): ms de dibujo por fotograma, media del último segundo (registro de perf.js)
  const cost = { sum: 0, n: 0, t0: 0, last: null };
  function drawHud(dt) {
    if (!PERF_DEBUG) { drawAll(dt); return; }
    const c0 = performance.now(); drawAll(dt);
    const c1 = performance.now(); cost.sum += c1 - c0; cost.n++;
    if (c1 - cost.t0 >= 1000) { cost.last = cost.n ? +(cost.sum / cost.n).toFixed(3) : null; cost.sum = cost.n = 0; cost.t0 = c1; }
  }
  function drawAll(dt) {
    Object.assign(VP, { x: 0, y: 0, w: innerWidth, h: innerHeight, cam: camera, multi: false }); begin(dt);
    const vs = C.N > 1 && game.on && S.running && !S.waitT ? C.views() : null;
    if (!vs) { drawHudNow(dt); return; }
    C.each(i => {
      const v = vs[i]; Object.assign(VP, { x: v.x * innerWidth, y: v.y * innerHeight, w: v.w * innerWidth, h: v.h * innerHeight, cam: v.camera, multi: true });
      for (const g of [gF, gS]) g.save();
      drawHudNow(dt);
      for (const g of [gF, gS]) g.restore();
    });
    drawShared(vs);
  }
  // Lienzos, tamaño y capa lenta: una vez por fotograma, los mismos para todas las vistas. Aparte de drawHudNow porque
  // al cambiar de tamaño un lienzo olvida sus save(), y el recorte de la primera vista se quedaría puesto para todas
  const flashEl = document.getElementById("flash");   // el mensaje del motor va en el mismo sitio que «Haz clic…»
  let colY = 0;   // hasta dónde llega la columna de avisos del centro
  let low = false, dpr = 1, slow = true, dS = 0;
  function begin(dt) {
    low = hudLow(); dpr = low ? 1 : Math.min(devicePixelRatio, 2);
    fit(hc, dpr); gF.setTransform(1, 0, 0, 1, 0, 0); gF.clearRect(0, 0, hc.width, hc.height);
    if (!game.on || !S.running || S.waitT || !S.flight) return;
    // ¿Toca la capa lenta? Sin HUD barato, siempre, y en el mismo lienzo (gL = gF): todo como antes, en el mismo orden
    slowDt += dt;
    const now = performance.now(); slow = !low || now - slowAt >= SLOW_MS - 1; dS = slowDt;
    if (slow) { slowDt = 0; slowAt = now; }
    if (!low) { clearSlow(); showSlow(false); }
    else if (slow) { showSlow(true); fit(hcS, dpr); gS.setTransform(1, 0, 0, 1, 0, 0); gS.clearRect(0, 0, hcS.width, hcS.height); slowDirty = true; }
  }
  function drawHudNow(dt) {
    const hs = hudK(), W2 = VP.w / hs, H2 = VP.h / hs, gL = low ? gS : gF;
    const place = g => { g.setTransform(dpr * hs, 0, 0, dpr * hs, VP.x * dpr, VP.y * dpr); if (VP.multi) { g.beginPath(); g.rect(0, 0, W2, H2); g.clip(); } };
    g2 = gF; place(g2);
    if (!game.on || !S.running || S.waitT) { clearSlow(); return; }
    const f = S.flight; if (!f) { clearSlow(); return; }
    if (low && slow) { place(gS); gS.lineWidth = 2; gS.font = "600 12px system-ui, sans-serif"; gS.textAlign = "center"; }
    const fwd = C._fwH.copy(C.aimFwd(f));
    g2.lineWidth = 2; g2.font = "600 12px system-ui, sans-serif"; g2.textAlign = "center";
    drawSpeed(W2, H2, f, dt); if (!VP.multi) drawShip(W2, H2, f, dt);
    g2.font = "600 12px system-ui, sans-serif";
    // Enemigos: corchetes con su forma encima; flechas en el borde si están fuera
    for (const e of enemies) {
      if (!e.alive) continue;
      const s = toScreen(e.pos, W2, H2), d = e.pos.distanceTo(f.pos);
      const on = s.front && s.x > 0 && s.x < W2 && s.y > 0 && s.y < H2;
      const locked = pl.locks.includes(e), sel = e === pl.lockTarget;
      if (VP.multi && !on && !sel && d > 1600 && e.kind !== "boss") continue;   // en familia hay muchos: en el borde, solo los que están cerca
      const col = locked ? "#ffd23a" : sel ? "#ffffff" : C.KIND[e.kind].tower ? "#ff8c2a" : "#ff5040";   // naranja: van a por la torre
      if (on) {
        const k = Math.max(9, Math.min(e.kind === "boss" ? 60 : 26, (e.kind === "boss" ? 16000 : 5200) / d));
        g2.strokeStyle = col; g2.beginPath();
        for (const [sx, sy] of CORNERS) { g2.moveTo(s.x + sx * k, s.y + sy * k * 0.55); g2.lineTo(s.x + sx * k, s.y + sy * k); g2.lineTo(s.x + sx * k * 0.55, s.y + sy * k); }
        g2.stroke();
        shapeIcon(e.kind, s.x, s.y - k - 10, 5, col, true);
        if (e.shield > 0) { g2.strokeStyle = "#c58cff"; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(s.x, s.y - k - 10, 8.5, 0, 7); g2.stroke(); g2.lineWidth = 2; }   // élite: aro violeta
        if (locked || sel) { g2.strokeStyle = col; g2.save(); g2.translate(s.x, s.y); g2.rotate(performance.now() / 500); g2.strokeRect(-k - 5, -k - 5, 2 * k + 10, 2 * k + 10); g2.restore(); }
        g2.fillStyle = col; if (!VP.multi || locked || sel || d < 1200) g2.fillText(d > 999 ? (d / 1000).toFixed(1) + " km" : Math.round(d) + " m", s.x, s.y + k + 14);
        if (e.hp < e.maxHp) { g2.fillStyle = "rgba(0,0,0,.5)"; const w = e.kind === "boss" ? 90 : 46, y = s.y - k - 26; g2.fillRect(s.x - w / 2 - 1.5, y - 1.5, w + 3, 8); g2.fillStyle = e.hp < e.maxHp * 0.34 ? "#ff5040" : "#ffd23a"; g2.fillRect(s.x - w / 2, y, w * Math.max(0, e.hp) / e.maxHp, 5); }
        if (e.shield > 0) { g2.fillStyle = "rgba(0,0,0,.5)"; const y = s.y - k - 32; g2.fillRect(s.x - 24.5, y - 1.5, 49, 6); g2.fillStyle = "#c58cff"; g2.fillRect(s.x - 23, y, 46 * e.shield / e.shieldMax, 3); }
      } else {
        let dx = s.x - W2 / 2, dy = s.y - H2 / 2; if (!s.front) { dx = -dx; dy = -dy; }
        const a = Math.atan2(dy, dx), R = Math.min(W2, H2) * 0.42, ex = W2 / 2 + Math.cos(a) * R, ey = H2 / 2 + Math.sin(a) * R;
        g2.save(); g2.translate(ex, ey); g2.rotate(a); g2.fillStyle = col; g2.beginPath(); g2.moveTo(12, 0); g2.lineTo(-6, -8); g2.lineTo(-6, 8); g2.closePath(); g2.fill(); g2.restore();
        shapeIcon(e.kind, ex - Math.cos(a) * 18, ey - Math.sin(a) * 18, 4, col, true);
      }
    }
    // Retícula: anillo partido con marcas; roja si la ayuda tiene blanco; rombo en el punto de impacto
    const aim = toScreen(_a.copy(f.pos).addScaledVector(fwd, 700), W2, H2, _aimS);   // propio: se usa hasta el final
    if (C.mouseAim) { const ma = toScreen(_b.copy(f.pos).addScaledVector(C.mouseAim, 1500), W2, H2); if (ma.front) { g2.strokeStyle = "rgba(160,215,255,.9)"; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(ma.x, ma.y, 7, 0, 7); g2.stroke(); g2.beginPath(); g2.moveTo(ma.x - 12, ma.y); g2.lineTo(ma.x - 9, ma.y); g2.moveTo(ma.x + 9, ma.y); g2.lineTo(ma.x + 12, ma.y); g2.stroke(); g2.lineWidth = 2; } }
    const tgt = pl.alive ? C.assistTarget(f.pos, fwd, C.W.gun.speed) : null;
    const rc = tgt ? "#ff5040" : "rgba(230,255,235,.92)";
    g2.strokeStyle = rc; g2.lineWidth = 2;
    for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 + 0.25; g2.beginPath(); g2.arc(aim.x, aim.y, 19, a0, a0 + Math.PI / 2 - 0.5); g2.stroke(); }
    g2.beginPath(); for (const [x0, y0, x1, y1] of [[-30, 0, -23, 0], [23, 0, 30, 0], [0, 23, 0, 30]]) { g2.moveTo(aim.x + x0, aim.y + y0); g2.lineTo(aim.x + x1, aim.y + y1); } g2.stroke();
    g2.beginPath(); g2.moveTo(aim.x - 5, aim.y - 3); g2.lineTo(aim.x, aim.y + 2); g2.lineTo(aim.x + 5, aim.y - 3); g2.stroke();
    // Fijado de misiles: arcos alrededor de la retícula (uno por objetivo fijado) y el que se está llenando
    if (C.W.sec.kind === "missiles") {
      const n = C.W.sec.maxLock, R2 = 27;
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + i * Math.PI * 2 / n + 0.12, a1 = a0 + Math.PI * 2 / n - 0.24;
        const filled = i < pl.locks.length, filling = C.fire2Prev && i === pl.locks.length;
        g2.strokeStyle = filled ? "#ffd23a" : "rgba(255,255,255,.18)"; g2.lineWidth = 3;
        g2.beginPath(); g2.arc(aim.x, aim.y, R2, a0, a1); g2.stroke();
        if (filling) { g2.strokeStyle = "rgba(255,210,58,.7)"; g2.beginPath(); g2.arc(aim.x, aim.y, R2, a0, a0 + (a1 - a0) * Math.min(1, pl.lockT / C.W.sec.lockTime)); g2.stroke(); }
      }
      g2.lineWidth = 2;
      if (C.fire2Prev) { g2.strokeStyle = "rgba(255,210,58,.45)"; g2.setLineDash([6, 6]); g2.beginPath(); g2.arc(aim.x, aim.y, Math.tan(C.W.sec.cone) * H2 / (2 * Math.tan(VP.cam.fov * Math.PI / 360)), 0, 7); g2.stroke(); g2.setLineDash([]); }
    }
    if (tgt) { const lp = toScreen(C.leadPoint(f.pos, f.vel, tgt, C.W.gun.speed, _c), W2, H2); if (lp.front) { g2.strokeStyle = "#ff5040"; g2.beginPath(); g2.moveTo(lp.x, lp.y - 9); g2.lineTo(lp.x + 9, lp.y); g2.lineTo(lp.x, lp.y + 9); g2.lineTo(lp.x - 9, lp.y); g2.closePath(); g2.stroke(); } }
    if (pl.hitT > 0) { pl.hitT -= dt; g2.strokeStyle = "#fff"; g2.lineWidth = 2.5; g2.beginPath(); for (const [sx, sy] of CORNERS) { g2.moveTo(aim.x + sx * 9, aim.y + sy * 9); g2.lineTo(aim.x + sx * 16, aim.y + sy * 16); } g2.stroke(); g2.lineWidth = 2; }
    if (slow && !VP.multi) { g2 = gL; drawTop(W2, dS); }   // ── capa lenta ──
    g2 = gF;   // ── capa rápida ──
    // Flechas en el mundo por donde llegarán en unos segundos (el texto va en la columna central)
    if (game.next && !game.over && !game.training && !VP.multi)
      for (const a of game.next.sectors) { const c = zc(), p = _e2.set(c.x + Math.cos(a) * ZONE, 0, c.z + Math.sin(a) * ZONE); p.y = api.groundAt(p.x, p.z) + 400; marker(p, "#ffb020", t("dir_" + C.dirOf(a)).toUpperCase(), W2, H2, "diamond"); }
    // Puntos ganados (suben y se desvanecen)
    let fy = aim.y - 40;
    for (const it of game.feed) { it.t -= dt; g2.globalAlpha = Math.max(0, Math.min(1, it.t)); g2.fillStyle = it.col || "#ffd23a"; g2.font = "800 16px system-ui"; fy = Math.min(fy, aim.y - 40 - (1.6 - it.t) * 30); g2.fillText(it.txt, aim.x + 60, fy); fy -= 20; }   // cada uno, por encima del anterior aunque suban a distinto ritmo
    g2.globalAlpha = 1;
    { let n = 0; for (const it of game.feed) if (it.t > 0) game.feed[n++] = it; game.feed.length = n; }
    drawWorldMarks(W2, H2, f);
    if (slow) { g2 = gL;
      if (!VP.multi) drawBossBar(W2, H2);
      drawRadar(W2, H2, f);
      // Enemigo en la cola
      const six = pl.alive && enemies.some(e => e.alive && e.state === "attack" && e.pos.distanceTo(f.pos) < 900 &&
        _b.copy(e.pos).sub(f.pos).dot(f.axes().fwd) < 0 && _c.copy(f.pos).sub(e.pos).normalize().angleTo(e.dir) < 0.3);
      if (six) snd("tail");
      // Columna central, debajo de la barra de la torre: cada línea va debajo de la anterior (antes cada una tenía su y fija
      // y «Torretas apagadas», «Tu récord», la racha, «Kit a bordo» y el aviso de llamar a la oleada se pisaban)
      let cy = VP.multi ? 10 : 74;
      { const cx = W2 / 2;
        const line = (txt, font, col, h) => { g2.font = font; g2.fillStyle = col; cy += h; g2.fillText(txt, cx, cy); };
        g2.textAlign = "center";
        // Racha: multiplicador grande y una barra con el tiempo que queda para el siguiente derribo
        if (pl.streak > 1) {
          const k = Math.min(1, pl.streak / COMBO_MAX), hot = `hsl(${48 - 40 * k}, 100%, ${60 - 6 * k}%)`, fs = 18 + Math.round(8 * k);
          line(t("streak", { n: pl.streak }), `800 ${fs}px system-ui`, hot, fs + 4);
          if (game.phase === "fight") {
            const frac = Math.max(0, Math.min(1, pl.comboT / comboWin(pl.streak))), bw = 120;
            g2.fillStyle = "rgba(0,0,0,.45)"; g2.fillRect(cx - bw / 2, cy + 6, bw, 4);
            g2.fillStyle = hot; g2.fillRect(cx - bw / 2, cy + 6, bw * frac, 4);
          }
          cy += 10;
        }
        if (game.best > 0 && !game.training && !VP.multi) line(game.time > game.best ? "🏆 " + t("newRecord") : t("yourBest", { s: clock(game.best) }), "600 12px system-ui", game.time > game.best ? "#ffd23a" : "rgba(230,235,240,.75)", 18);
        if (!VP.multi) { const o = towers()[0]; if (C.turrets.length && o && o.hp > 0 && o.hp < AA_MIN && !game.training) line(t("aaOff"), "700 12px system-ui", "#ffb020", 18); }
        if (pl.kit) line(C.ring.for ? t("kitCarry", { n: C.ring.for.n }) : t("kitGot"), "700 14px system-ui", "#6dff8a", 20);
        // Volando alto te van fijando: cuenta atrás hasta el misil
        if (pl.hiT > C.WARN_S) {
          const k = Math.min(1, pl.hiT / C.LOCK_S), bw = 200; line(t("highWarn"), `800 ${VP.multi ? 14 : 18}px system-ui`, blink(300) ? "#ff5040" : "#ffb0a0", 24);
          g2.fillStyle = "rgba(0,0,0,.5)"; g2.fillRect(cx - bw / 2, cy + 7, bw, 5); g2.fillStyle = "#ff4030"; g2.fillRect(cx - bw / 2, cy + 7, bw * k, 5); cy += 14;
        }
        if (six) { if (blink(300)) line(t("tail"), "800 17px system-ui", "#ff5040", 22); else cy += 22; }   // parpadea, sin mover lo de debajo
        if (game.next && !game.over && !game.training && !VP.multi) line(C.nextInfo(), "700 14px system-ui", "#ffb020", 20);
        colY = cy;
      }
      // Rótulo grande: entra con zoom, se queda y se desvanece; color según el tipo (por debajo de la columna central)
      if (game.bannerT > 0) {
        game.bannerT -= dS;
        const el = game.bannerMax - game.bannerT, inK = Math.min(1, el / 0.25), out = Math.min(1, game.bannerT / 0.5);
        const col = { warn: "#ff6a50", good: "#7ee08a", info: "#ffffff", boss: "#ffb020" }[game.bannerKind] || "#ffffff";
        g2.save(); g2.translate(W2 / 2, Math.min(H2 * 0.5, Math.max(H2 * 0.32, cy + 52))); const sc = (1.35 - 0.35 * (1 - Math.pow(1 - inK, 3))) * (VP.multi ? 0.62 : 1); g2.scale(sc, sc);
        g2.globalAlpha = inK * out; g2.font = "800 40px system-ui"; g2.lineWidth = 6; g2.strokeStyle = "rgba(0,0,0,.55)"; g2.strokeText(game.banner, 0, 0);
        g2.fillStyle = col; g2.fillText(game.banner, 0, 0);
        const bw2 = Math.min(g2.measureText(game.banner).width, 520) * inK; g2.fillRect(-bw2 / 2, 14, bw2, 3);
        if (game.bannerSub) { g2.font = "700 17px system-ui"; g2.lineWidth = 4; g2.strokeText(game.bannerSub, 0, 42); g2.fillStyle = "#f2f4f6"; g2.fillText(game.bannerSub, 0, 42); }
        g2.restore(); g2.globalAlpha = 1; g2.lineWidth = 2;
      }
    }
    g2 = gF;   // ── capa rápida ──
    // Misiles que te persiguen: su marca y un aviso con la tecla de las bengalas
    for (const m of C.emissiles) if (m.target === "player" && m.ply === C.cur && m.p.distanceTo(f.pos) < 3500) marker(m.p, "#ff3b30", t("missileLbl"), W2, H2, "diamond", f);
    if (slow) { g2 = gL;   // ── capa lenta ──
      if (pl.alive && C.missileOnMe()) {
        const key = C.src ? "✨" : C.padNow ? padName(B.pad.flare) : keyName(B.kb.flare[0], t);
        const my = VP.multi ? H2 * 0.62 : Math.max(colY + 12, H2 * 0.19), txt = t("missileWarn", { k: key }); g2.font = "800 18px system-ui"; const w5 = g2.measureText(txt).width + 34;
        if (blink(250)) { g2.fillStyle = "rgba(120,16,12,.78)"; g2.beginPath(); g2.roundRect(W2 / 2 - w5 / 2, my, w5, 32, 10); g2.fill(); }
        g2.textAlign = "center"; g2.fillStyle = "#ffd2c8"; g2.fillText(txt, W2 / 2, my + 22);
      }
      if (VP.multi) drawPilot(W2, H2);
      // Potenciadores activos: columna a la derecha de las armas, con el tiempo que queda
      { let py = H2 - 34; const wx = W2 / 2 - 126; g2.font = "700 11px system-ui"; g2.textAlign = "left";
        for (const k in POWER) { const v = pl.pw[k]; if (!(v > 0)) continue;
          const txt = t("pw_" + k), w4 = g2.measureText(txt).width + 22, px = Math.min(wx + 250, W2 - 6 - w4); panel(px, py, w4, 24, 12);   // nunca fuera de la pantalla
          g2.fillStyle = POWER[k].css; g2.fillText(txt, px + 11, py + 15); g2.fillRect(px + 11, py + 19, (w4 - 22) * Math.min(1, v / (POWER[k].dur * (pk("power") ? 1.5 : 1))), 2); py += 29; } }
      // Aviso fijo mientras no se apunta con el ratón (ni hay mando)
      if (C.mouseHint && (!flashEl || flashEl.classList.contains("hidden"))) {
        g2.font = "600 13px system-ui"; const txt = t("clickAim"), w3 = g2.measureText(txt).width + 30;
        const hy = game.training ? 84 : H2 - 78;   // en el entrenamiento, abajo está su caja
        panel(W2 / 2 - w3 / 2, hy, w3, 28, 14); g2.textAlign = "center"; g2.fillStyle = "rgba(160,215,255,.95)"; g2.fillText(txt, W2 / 2, hy + 19);
      }
      // Daño recibido: viñeta roja
      // (el degradado se hace una vez por tamaño de pantalla; la intensidad va con globalAlpha)
      if (pl.dmgT > 0) pl.dmgT -= dS;
      C.dmgA = Math.max(0, pl.dmgT);
      if (C.dmgA > 0.003) {
        if (!dmgGrad || dmgGW !== W2 || dmgGH !== H2 || dmgGC !== g2) {   // el degradado es de un lienzo
          dmgGW = W2; dmgGH = H2; dmgGC = g2; dmgGrad = g2.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.3, W2 / 2, H2 / 2, Math.max(W2, H2) * 0.7);
          dmgGrad.addColorStop(0, "rgba(255,0,0,0)"); dmgGrad.addColorStop(1, "rgba(255,30,20,1)");
        }
        g2.globalAlpha = Math.min(1, C.dmgA); g2.fillStyle = dmgGrad; g2.fillRect(0, 0, W2, H2); g2.globalAlpha = 1;
      }
    }
    g2 = gF;
  }

  // En familia, abajo en cada vista: escudo y casco, calor del cañón y cohetes; arriba, quién es
  function drawPilot(W2, H2) {
    const w = 236, x = W2 / 2 - w / 2, y = H2 - 44, bar = (bx, by, bw, bh, k, col) => { g2.fillStyle = "rgba(255,255,255,.16)"; g2.fillRect(bx, by, bw, bh); g2.fillStyle = col; g2.fillRect(bx, by, bw * Math.max(0, Math.min(1, k)), bh); };
    panel(x - 8, y - 6, w + 16, 44, 8);
    bar(x, y, w / 2 - 4, 7, pl.shield / maxShield(), "#5ab8ff");
    bar(x + w / 2 + 4, y, w / 2 - 4, 7, pl.hull / maxHull(), pl.hull < 30 ? (blink(250) ? "#a8322a" : "#ff5040") : "#7ee08a");
    bar(x + w / 2 + 4, y + 13, w / 2 - 4, 5, pl.nrg, pl.boosting ? "#fff" : "#19d8ff");
    bar(x, y + 13, w / 2 - 4, 5, pl.heat, pl.over ? "#ff5040" : pl.heat > 0.7 ? "#ffb020" : "#e8e0c8");
    const AM = ammoMax(), fw = 13 * flaresMax(), pw = (w - fw - 6) / AM;
    for (let i = 0; i < AM; i++) { g2.fillStyle = i < pl.ammo ? "#f2f4f6" : "rgba(255,255,255,.16)"; g2.fillRect(x + i * pw, y + 24, pw - 1.5, 8); }
    for (let i = 0; i < flaresMax(); i++) { g2.fillStyle = i < pl.flares ? "#ffe9b0" : "rgba(255,255,255,.18)"; g2.beginPath(); g2.arc(x + w - fw + 9 + i * 13, y + 28, 4, 0, 7); g2.fill(); }
    // El nombre, en la esquina de fuera (las de dentro son del marcador común)
    const right = VP.x > 1, nm = C.who.name, off = C.src.off;
    g2.font = "800 15px system-ui"; const nw = g2.measureText(nm).width + 28, nx = right ? W2 - nw - 10 : 10;
    panel(nx, 8, nw, 26, 8); g2.fillStyle = C.who.color; g2.fillRect(nx, 8, 6, 26); g2.fillStyle = "#fff"; g2.textAlign = "left"; g2.fillText(nm, nx + 15, 26);
    const msg = !pl.alive || S.crashT > 0 ? [t("down"), pl.why || t("back2")] : off ? [t("famOff"), ""] : pl.zone ? [t(pl.zone > 1 ? "zoneBack" : "zoneWarn"), ""] : null;
    if (msg) {
      g2.textAlign = "center"; g2.font = "800 22px system-ui"; const mw = Math.min(W2 - 20, Math.max(g2.measureText(msg[0]).width, 150) + 40), h = msg[1] ? 58 : 38, my = H2 * 0.3;
      panel(W2 / 2 - mw / 2, my, mw, h, 8); g2.fillStyle = pl.zone && !msg[1] ? "#ffd2c8" : "#fff"; g2.fillText(msg[0], W2 / 2, my + 27, mw - 16);
      if (msg[1]) { g2.font = "600 13px system-ui"; g2.fillStyle = "#cfd6dd"; g2.fillText(msg[1], W2 / 2, my + 46, mw - 16); }
    }
  }
  // En familia: las líneas entre vistas y, arriba en el centro, lo que es de todos (tiempo, torre, jefe). Con tres, el hueco es el marcador
  function drawShared(vs) {
    const n = C.N, W = innerWidth, H = innerHeight, k = Math.min(W / 1280, H / 720) * 0.9, base = z => gS_.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
    const gS_ = low ? gS : gF; if (!slow) return;
    g2 = gS_; base(1); g2.fillStyle = "#0c0816"; g2.fillRect(W / 2 - 2, 0, 4, H); if (n > 2) g2.fillRect(0, H / 2 - 2, W, 4);
    let alive = 0; for (const e of enemies) if (e.alive) alive++;
    if (n === 3) {
      const x = W / 2 + 2, y = H / 2 + 2; g2.fillStyle = "#17121f"; g2.fillRect(x, y, W - x, H - y);
      base(k); const X = x / k, Y = y / k, rw = Math.min(420, (W - x) / k - 60), rx = X + ((W - x) / k - rw) / 2; let ry = Y + (H - y) / k / 2 - 78;
      g2.textAlign = "left"; g2.font = "800 20px system-ui";
      C.each(i => { g2.fillStyle = "rgba(255,255,255,.09)"; g2.fillRect(rx, ry, rw, 44); g2.fillStyle = C.who.color; g2.fillRect(rx, ry, 7, 44); g2.fillStyle = "#fff"; g2.textAlign = "left"; g2.fillText(C.who.name, rx + 20, ry + 29); g2.textAlign = "right"; g2.fillText(t("kills", { n: pl.kills }), rx + rw - 14, ry + 29); ry += 52; });
    }
    base(k); const W2 = W / k;
    g2.textAlign = "center"; g2.font = "700 15px system-ui, sans-serif";
    const eT = t("enemies", { n: alive }), kT = t("kills", { n: game.kills }), sw = Math.max(g2.measureText(eT).width, g2.measureText(kT).width) + 22;
    g2.save(); g2.translate(0, -40);   // sin la barra de botones del motor encima: pegado arriba
    panel(W2 / 2 - 52 - sw, 46, 104 + sw * 2, 36, 18);
    g2.fillStyle = "#cfd6dd"; g2.font = "600 14px system-ui, sans-serif"; g2.fillText(eT, W2 / 2 - 48 - sw / 2, 69); g2.fillText(kT, W2 / 2 + 48 + sw / 2, 69);
    g2.fillStyle = game.best > 0 && game.time > game.best ? "#ffd23a" : "#ffffff"; g2.font = "800 27px system-ui, sans-serif"; g2.fillText(clock(game.time), W2 / 2, 74);
    drawTowerBar(W2, dS); drawBossBar(W2, 296); g2.restore();
    g2 = gF;
  }

  function drawReplayHud() {
    VP.multi = false; VP.cam = camera; const dpr = hudLow() ? 1 : Math.min(devicePixelRatio, 2), W2 = innerWidth, H2 = innerHeight;
    fit(hc, dpr); g2 = gF; clearSlow();
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W2, H2);
    const bar = Math.round(H2 * 0.075);
    g2.fillStyle = "#000"; g2.fillRect(0, 0, W2, bar); g2.fillRect(0, H2 - bar, W2, bar);   // bandas de cine
    g2.textAlign = "left"; g2.font = "700 15px system-ui"; g2.fillStyle = (performance.now() / 600 | 0) % 2 ? "#ff5040" : "#a8322a";
    g2.beginPath(); g2.arc(28, bar / 2, 6, 0, 7); g2.fill();
    g2.fillStyle = "#f2f4f6"; g2.fillText(t("rpTitle"), 42, bar / 2 + 5);
    const k = Math.max(0, Math.min(1, (C.RP.t - C.RP.t0) / Math.max(1, C.RP.t1 - C.RP.t0)));
    g2.fillStyle = "rgba(255,255,255,.18)"; g2.fillRect(W2 - 236, bar / 2 - 2, 200, 4); g2.fillStyle = "#f2f4f6"; g2.fillRect(W2 - 236, bar / 2 - 2, 200 * k, 4);
    g2.textAlign = "right"; g2.font = "600 12px system-ui"; g2.fillStyle = "#cfd6dd"; g2.fillText(`-${Math.max(0, Math.ceil(C.RP.t1 - C.RP.t))} s`, W2 - 244, bar / 2 + 4);
    const pad = !!C.padNow;
    g2.textAlign = "center"; g2.fillStyle = "rgba(220,226,232,.7)"; g2.fillText(pad ? t("rpKeysPad") : t("rpKeys"), W2 / 2, bar / 2 + 4);
  }

  Object.assign(C, { drawTowerBar, drawWorldMarks, drawBossBar, drawRadar, marker, toScreen, hudK, SHAPE, shapeIcon, panel, weaponIcon, drawHud, drawReplayHud, clearHud,
    hudCost: () => cost.last });
}
