/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: la torre (vida y daño) y las oleadas: presupuesto, temas, tiempo, respiro, llamar ya, victoria y Blitz
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { TOWER_DMG_K, restFor, CALL_PTS, PERK_EVERY, BUDGET_EARLY, ALIVE_MAX, BUDGET_LATE, BUDGET_SWITCH, ELITE_FROM, ELITE_P0, ELITE_P1, ELITE_TO, ALIVE_MAX_HI } from "./combat-data.js";

export function initWaves(C) {
  const { api, THREE, t, towers, onWeather, snd, rum, rnd, game, pl, pk, enemies, banner, slowMo, shake } = C;

  // ── Torres: vida, daño, reparación ──
  function setTowerHp(o, hp, animate) {
    o.hp = Math.max(0, Math.min(100, hp));
    const L = Math.ceil(o.hp / 10);
    if (L !== o.tw.level) o.tw.setLevel(L, animate && L < o.tw.level);
  }
  function damageTower(o, pct, at) {
    if (!o || o.hp <= 0 || !game.on || game.over) return;
    setTowerHp(o, o.hp - pct * game.D.towerDmgK * TOWER_DMG_K, true);
    C.streakHit(true);
    game.waveMinHp = Math.min(game.waveMinHp ?? 100, o.hp);
    o.attackedT = 3;
    if (at && pct >= 1) C.boom(at, 0.5); else if (at) C.sparkBurst(at, 4, 10);
    if ((o.warnT || 0) <= 0 && o.hp > 0) { o.warnT = 8; api.flash(t("towerHit", { n: o.n }), 2500); snd("towerAlarm"); }
    if (o.hp <= 0) {
      banner(t("towerDown", { n: o.n }), 3, "warn"); snd("collapse"); rum(0.8, 0.8, 700); slowMo(0.3, 1800); shake(4);
      if (pl.kit && C.ring.for === o) C.ring.for = null;
      gameOver();
    }
  }
  function gameOver() {
    game.over = true; game.overT = 0; game.queue = []; game.hpLog.push([Math.round(game.time), 0]);
    banner(t("gameOver"), 5, "warn");
  }

  // ── Oleadas: presupuesto de amenaza que crece ×1,18 por oleada, tipos que se van desbloqueando ──
  const DIFF = {
    easy:   { budget: 0.75, lvOff: 0, speedK: 0.9,  towerDmgK: 0.75, kitP: 0.55, respawn: 3.2, aaK: 1,    bossK: 0.8 },
    normal: { budget: 1,    lvOff: 0, speedK: 1,    towerDmgK: 1,    kitP: 0.38, respawn: 4.5, aaK: 0.85, bossK: 1 },
    hard:   { budget: 1.15, lvOff: 3, speedK: 1.05, towerDmgK: 1.2,  kitP: 0.22, respawn: 8,   aaK: 0.7,  bossK: 1.3 },
  };
  const COST = { escort: 1, attacker: 1.2, drones: 1.5, bomber: 2.5, heli: 2, cruise: 1 };
  const UNLOCK = { escort: 1, attacker: 1, drones: 3, bomber: 4, heli: 6, cruise: 8 };
  const WEIGHT = { escort: 2, attacker: 3, drones: 2, bomber: 1.5, heli: 1.2, cruise: 1 };
  // Oleadas con identidad: desde la 2.ª, 3 de cada 4 tienen un tema que multiplica el peso de unos tipos
  // (el presupuesto de amenaza es el mismo: cambia la mezcla, no la dificultad)
  const THEMES = {
    strike:   { min: 2, w: { attacker: 4 } },
    dogfight: { min: 2, w: { escort: 5 } },
    swarm:    { min: 3, w: { drones: 5 } },
    bombers:  { min: 4, w: { bomber: 5 } },
    helis:    { min: 6, w: { heli: 5 } },
    lowlevel: { min: 8, w: { cruise: 5, attacker: 1.5 } },
  };
  // ── Tiempo de la oleada ──
  function setWx(w) {
    if (!w || w === game.weather) return;
    game.weather = w; if (onWeather) onWeather(w);
    if (game.on && game.wave > 0) game.feed.push({ txt: t("wx_" + w), t: 2.2, col: "#cfe8ff" });
  }

  function planWave(n) {
    const lv = n + game.D.lvOff;
    // ×1,18 por nivel hasta la oleada 10 (como siempre) y ×1,10 desde ahí
    const lvS = BUDGET_SWITCH + game.D.lvOff;
    let budget = 4 * Math.pow(BUDGET_EARLY, Math.min(lv, lvS) - 1) * Math.pow(BUDGET_LATE, Math.max(0, lv - lvS)) * game.D.budget;
    const list = [];
    const boss = n % 5 === 0;
    if (boss) budget *= 0.5;
    let theme = boss ? "boss" : null;
    if (!boss && n >= 2 && C.wrnd() < 0.75) {
      const opts = Object.keys(THEMES).filter(k => lv >= THEMES[k].min && k !== game.lastTheme);
      if (opts.length) theme = opts[(C.wrnd() * opts.length) | 0];
    }
    const TW = theme && THEMES[theme] ? THEMES[theme].w : {};
    const kinds = Object.keys(COST).filter(k => lv >= UNLOCK[k]);
    for (let guard = 0; budget > 0.9 && guard < 300; guard++) {
      const avail = kinds.filter(k => COST[k] <= budget + 0.3); if (!avail.length) break;
      const wt = k => WEIGHT[k] * (TW[k] || 1);
      const tot = avail.reduce((s, k) => s + wt(k), 0); let r = C.wrnd() * tot, k = avail[0];
      for (const a of avail) { r -= wt(a); if (r <= 0) { k = a; break; } }
      list.push(k); budget -= COST[k];
    }
    if (!list.some(k => k !== "escort")) list.push("attacker");
    for (let i = list.length - 1; i > 0; i--) { const j = (C.wrnd() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
    // Élites desde la oleada 6: del 10 % al 35 % (oleada 25 en adelante); se marcan con «*» en la cola
    if (n >= ELITE_FROM) {
      const pe = ELITE_P0 + (ELITE_P1 - ELITE_P0) * Math.min(1, (n - ELITE_FROM) / (ELITE_TO - ELITE_FROM));
      for (let i = 0; i < list.length; i++) if (C.wrnd() < pe) list[i] += "*";
    }
    if (boss) list.splice(Math.min(2, list.length), 0, "boss");
    // Tiempo: fijo (despejado, tormenta, noche) o cambiante desde la 3.ª oleada (los jefes traen tormenta a menudo)
    let weather = game.wxPlan || "clear";
    if (game.wxMode === "storm") weather = "storm";
    else if (game.wxMode !== "auto") weather = "clear";
    else if (n >= 3) { const r = C.wrnd(), w = C.wrnd(); if (boss ? r < 0.6 : r < (game.wxPlan === "storm" ? 0.75 : 0.4)) weather = boss ? (w < 0.6 ? "storm" : game.cold ? "snow" : "rain") : (w < 0.4 ? "clear" : w < 0.75 ? (game.cold ? "snow" : "rain") : "storm"); }
    game.wxPlan = weather;
    // Por cuántos lados entran: 1 al principio, hasta 4
    const nS = Math.min(4, 1 + Math.floor((lv - 1) / 3)), a0 = C.wrnd() * Math.PI * 2;
    const sectors = Array.from({ length: nS }, (_, i) => a0 + i * Math.PI * 2 / nS + (C.wrnd() - 0.5) * 0.5);
    return { n, lv, list, sectors, theme, weather };
  }
  // Rumbo (N, NE, E…) de un ángulo de sector: en el mundo, x = este y z = sur
  const DIRS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
  function dirOf(a) { const b = Math.atan2(Math.cos(a), -Math.sin(a)); return DIRS[((Math.round(b / (Math.PI / 4)) % 8) + 8) % 8]; }
  function nextInfo() {
    const nx = game.next; if (!nx) return "";
    const ds = [...new Set(nx.sectors.map(dirOf))].map(d => t("dir_" + d)).join(", ");
    const wx = nx.weather && (nx.weather !== "clear" || game.weather !== "clear") ? " · " + t("wx_" + nx.weather) : "";
    return t("nextWave", { th: t("th_" + (nx.theme || "mixed")), d: ds }) + wx;
  }
  function victory() {
    const o = towers()[0], hp = o ? Math.round(o.hp) : 0, bonus = 2000 + hp * 50;
    game.score += bonus; game.won = true; game.over = true; game.overT = 0; game.queue = []; game.next = null;
    game.hpLog.push([Math.round(game.time), hp]);
    banner(t("victory"), 5, "good", t("victorySub", { b: bonus.toLocaleString(api.LOCALE) })); snd("record"); rum(0.3, 0.3, 600);
  }
  // Llamar ya a la siguiente oleada (tecla N / botón X): puntos por cada segundo de respiro que te ahorras
  const callBonus = () => Math.round(Math.max(0, game.restT)) * CALL_PTS * (game.wave + 1);
  const canCall = () => game.on && !game.over && !game.training && game.phase === "rest" && game.wave > 0 && !game.offer && game.restT > 1;
  function callWave() {
    if (!canCall()) return;
    const b = callBonus(); game.score += b; game.restT = 0;
    game.feed.push({ txt: t("calledEarly", { p: b.toLocaleString(api.LOCALE) }), t: 1.8, col: "#ffd23a" }); snd("click");
  }
  // Blitz: se acaba el tiempo con la torre en pie → puntos por lo que queda de torre
  function timeUp() {
    const o = towers()[0], hp = o ? Math.round(o.hp) : 0, bonus = hp * 30;
    game.score += bonus; game.won = hp > 0; game.over = true; game.overT = 0; game.queue = []; game.next = null;
    game.hpLog.push([Math.round(game.time), hp]);
    banner(t("timeUp"), 5, "good", t("timeUpSub", { b: bonus.toLocaleString(api.LOCALE) })); snd("record"); rum(0.3, 0.3, 600);
  }
  function updateWaves(dt) {
    if (game.over || game.training) return;
    if (game.phase === "rest") {
      if (game.offer) return;   // eligiendo ventaja: el respiro espera
      game.restT -= dt;
      if (game.restT <= 0) {
        game.wave++; game.phase = "fight"; game.spawnT = 0;
        const nx = game.next && game.next.n === game.wave ? game.next : planWave(game.wave);
        game.lv = nx.lv; game.queue = nx.list.slice(); game.sectors = nx.sectors; game.theme = nx.theme; game.next = null; setWx(nx.weather);
        if (nx.theme && nx.theme !== "boss") game.lastTheme = nx.theme;
        banner(game.maxWave ? t("waveOf", { n: game.wave, m: game.maxWave }) : t("wave", { n: game.wave }), 3, nx.theme === "boss" ? "boss" : "info", nx.theme && nx.theme !== "boss" ? t("th_" + nx.theme) : "");
        snd("waveStart"); game.waveTimes.push(Math.round(game.time));
      }
      return;
    }
    let alive = 0; for (const e of enemies) if (e.alive) alive++;
    // tope de vivos: 16 (como antes) y, en las oleadas muy altas, hasta 22 si el motor no ha bajado la calidad
    // window.__fsDbg es de depuración del motor: si no está, manda la calidad elegida (solo «Calidad» llega a 22)
    const aq = window.__fsDbg && window.__fsDbg.AQ;
    const cap = aq ? (aq.lvl >= 3 ? ALIVE_MAX : ALIVE_MAX_HI) : C.gfxLevel === "quality" ? ALIVE_MAX_HI : ALIVE_MAX;
    if (game.queue.length && (game.spawnT -= dt) <= 0 && alive < Math.min(cap, 6 + game.lv / 2)) {
      const q = game.queue.shift(), elite = q.endsWith("*"), k = elite ? q.slice(0, -1) : q;
      game.spawnT = Math.max(0.6, 2.2 - game.lv * 0.06) * (0.7 + rnd() * 0.6);
      if (k === "drones") {
        const p = C.spawnPoint(); p.y = api.groundAt(p.x, p.z) + 280; const o = C.liveTower(), d = new THREE.Vector3(-p.x, 0, -p.z).normalize(), sd = new THREE.Vector3(-d.z, 0, d.x);
        for (let i = 0; i < 3; i++) C.spawn("drone", p.clone().addScaledVector(sd, (i - 1) * 40).addScaledVector(d, -Math.abs(i - 1) * 30), { tgt: o, dir: d, elite });
      } else {
        C.spawn(k, null, { elite });
        if (k === "boss") { banner(t("boss"), 3, "boss"); snd("boss"); rum(0.4, 0.2, 900); }
        if (k === "cruise" && (game.cruiseWarnT || 0) <= 0) { game.cruiseWarnT = 10; api.flash(t("cruiseWarn"), 2500); }
      }
    }
    if (!game.queue.length && !enemies.some(e => e.alive)) {
      game.phase = "rest"; game.restT = restFor(game.wave, game.mode);
      // bonificación: por la oleada y por lo que queda de torre al cerrarla (200 con la torre entera)
      const o0 = towers()[0], hp0 = o0 && o0.hp > 0 ? o0.hp : 0, tb = Math.round(200 * hp0 / 100);
      const bonus = 250 * game.wave + tb; game.score += bonus;
      if (tb > 0) game.feed.push({ txt: `${t("towerLbl")} ${Math.ceil(hp0)} %  +${tb}`, t: 2.2, col: "#7ee08a" });
      const lt = C.liveTower(); if (lt) setTowerHp(lt, lt.hp + 5 + 4 * pk("regen"), false);   // respiro: la torre en pie recupera un 5 % (+4 % por ventaja)
      // Al límite: superar una oleada con la torre al 10 % o menos · Intacta: oleadas seguidas sin bajar del 50 %
      if (lt && lt.hp <= 10) game.lastStand = true;
      if (!game.perfectBroken && (game.waveMinHp ?? 100) >= 50) game.perfectUpTo = game.wave; else game.perfectBroken = true;
      game.waveMinHp = 100;
      if (game.maxWave && game.wave >= game.maxWave) { victory(); return; }
      game.next = planWave(game.wave + 1); setWx(game.next.weather);   // el tiempo cambia en el respiro
      if (game.wave % PERK_EVERY === 0 && game.mode !== "blitz") C.offerPerks();   // Blitz: sin pararse a elegir
      banner(t("waveDone", { n: game.wave, b: bonus }), 3.5, "good", nextInfo()); snd("waveDone");
    }
  }

  Object.assign(C, { setTowerHp, damageTower, gameOver, DIFF, COST, UNLOCK, WEIGHT, THEMES, setWx, planWave, DIRS, dirOf, nextInfo, victory, callBonus, canCall, callWave, timeUp, updateWaves });
}
