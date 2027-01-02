/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: la torre (vida y daño) y el ataque: desde la 2.0, un survival sin pausas
   Los enemigos entran sin parar hasta que cae la torre y lo que cuenta es el tiempo aguantado. Cada minuto el
   «director» cambia de plan (tema, lados por los que llegan, tiempo, jefe) y el ritmo sube.
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { TOWER_DMG_K, ALIVE_MAX, ELITE_FROM, ELITE_P0, ELITE_P1, ELITE_TO, LEVEL_S, NEXT_S, PERK_MIN, BOSS_MIN, RATE0, RATE_STEP, RATE_SWITCH,
  ALIVE0, ALIVE_STEP, escortMax, PULSE_S, PULSE_K, SPAWN_R, SPAWN_R0, SPAWN_NEAR_S, LATE_DMG, SOS } from "./combat-data.js";

export function initWaves(C) {
  const { api, THREE, t, towers, onWeather, snd, rum, rnd, game, pl, pk, enemies, banner, slowMo, shake } = C;

  // ── Torre: vida, daño, reparación ──
  function setTowerHp(o, hp, animate) {
    o.hp = Math.max(0, Math.min(100, hp));
    const L = Math.ceil(o.hp / 10);
    if (L !== o.tw.level) o.tw.setLevel(L, animate && L < o.tw.level);
  }
  function damageTower(o, pct, at) {
    if (!o || o.hp <= 0 || !game.on || game.over) return;
    if (C.any(() => pl.pw.guard > 0)) { if (at) C.sparkBurst(at, 14, 18); return; }   // «Torre protegida»: no le entra nada
    // en partidas muy largas la torre aguanta cada vez menos: nadie dura para siempre
    setTowerHp(o, o.hp - pct * game.D.towerDmgK * TOWER_DMG_K * (1 + LATE_DMG * Math.max(0, game.lv - RATE_SWITCH)), true);
    C.each(() => C.streakHit(true));
    if (o.hp > 0 && !game.training && game.sos < SOS.length && o.hp < SOS[game.sos]) { game.sos++; C.sosKit(); }
    if (o.hp < 50) game.perfectBroken = true;
    o.attackedT = 3;
    if (at && pct >= 1) C.boom(at, 0.5); else if (at) C.sparkBurst(at, 4, 10);
    if ((o.warnT || 0) <= 0 && o.hp > 0) { o.warnT = 8; api.flash(t("towerHit", { n: o.n }), 2500); snd("towerAlarm"); }
    if (o.hp <= 0) {
      C.tell(t("towerDown", { n: o.n }), 3, "warn"); snd("collapse"); C.rumAll(0.8, 0.8, 700); slowMo(0.3, 1800); C.shakeAll(4);
      if (C.ring.for === o) C.ring.for = null;
      gameOver();
    }
  }
  function gameOver() {
    game.over = true; game.overT = 0; game.next = null; C.each(() => { game.offer = null; game.offersDue = 0; }); C.perkBox.classList.add("sg-hide");
    game.hpLog.push([Math.round(game.time), 0]);
    C.tell(t("gameOver"), 5, "warn");
  }

  // ── Dificultad: rate = ritmo de entrada; lvOff = minutos de ventaja con los que empieza el ataque ──
  const DIFF = {
    easy:   { rate: 0.75, lvOff: 0, speedK: 0.9,  towerDmgK: 0.75, kitP: 0.55, respawn: 3.2, aaK: 1,    bossK: 0.8 },
    normal: { rate: 1,    lvOff: 0, speedK: 1,    towerDmgK: 1,    kitP: 0.38, respawn: 4.5, aaK: 0.85, bossK: 1 },
    hard:   { rate: 1.15, lvOff: 3, speedK: 1.05, towerDmgK: 1.2,  kitP: 0.24, respawn: 8,   aaK: 0.7,  bossK: 1.3 },
  };
  const COST = { escort: 1, attacker: 1.2, drones: 2, bomber: 2.5, heli: 2, cruise: 1 };
  const UNLOCK = { escort: 1, attacker: 1, drones: 2, bomber: 3, heli: 4, cruise: 6 };
  const WEIGHT = { escort: 2, attacker: 3, drones: 2, bomber: 1.5, heli: 1.2, cruise: 1 };
  // Tema del minuto: multiplica el peso de unos tipos (el ritmo es el mismo: cambia la mezcla)
  const THEMES = {
    strike:   { min: 2, w: { attacker: 4 } },
    dogfight: { min: 2, w: { escort: 4 } },
    swarm:    { min: 2, w: { drones: 5 } },
    bombers:  { min: 3, w: { bomber: 5 } },
    helis:    { min: 4, w: { heli: 5 } },
    lowlevel: { min: 6, w: { cruise: 5, attacker: 1.5 } },
  };
  // ── Tiempo atmosférico: el mismo en todas las partidas, minuto a minuto (la tormenta hace fallar a los enemigos y
  //    apaga el radar: al azar, unas partidas serían más fáciles que otras). Los jefes, minutos 4, 8, 12…, con tormenta o lluvia ──
  const WX_PLAN = ["clear", "clear", "rain", "storm", "storm", "clear", "clear", "rain", "clear", "clear", "rain", "storm"];
  function setWx(w) {
    if (!w || w === game.weather) return;
    const first = game.weather == null;
    game.weather = w; if (onWeather) onWeather(w);
    if (game.on && !first) C.each(() => game.feed.push({ txt: t("wx_" + w), t: 2.2, col: "#cfe8ff" }));
  }

  // El guion de temas, igual en todas las partidas: con el jefe y justo después, cazas (van a por ti, no a por la torre): un respiro para repararla.
  // Los bombarderos, lentos, nunca en el minuto del jefe ni en el de antes: llegarían a la torre a la vez que él
  const THEME_PLAN = [null, "strike", "swarm", "dogfight", "dogfight", "bombers", "strike", "dogfight", "dogfight", "helis", "lowlevel", "dogfight", "dogfight", "bombers", "swarm", "dogfight"];
  // Plan del minuto n (1, 2, 3…): cola de enemigos, tema, lados, tiempo y jefe
  const LIST_N = 90, PLAN_SEED = 1000;
  function planMinute(n) {
    const r = C.rng(PLAN_SEED + n);   // siempre el mismo plan para cada minuto: la partida es igual para todos
    const lv = n + game.D.lvOff, boss = n % BOSS_MIN === 0;
    const theme = THEME_PLAN[(n - 1) % THEME_PLAN.length];
    const TW = theme ? THEMES[theme].w : {}, kinds = Object.keys(COST).filter(k => lv >= UNLOCK[k]);
    const wt = k => boss && k === "bomber" ? 0 : WEIGHT[k] * (TW[k] || 1), tot = kinds.reduce((s, k) => s + wt(k), 0);
    // élites desde el minuto ELITE_FROM, cada vez más; se marcan con «*» en la cola
    const pe = n >= ELITE_FROM ? ELITE_P0 + (ELITE_P1 - ELITE_P0) * Math.min(1, (n - ELITE_FROM) / (ELITE_TO - ELITE_FROM)) : 0;
    const list = [];
    // Reparto uniforme (paso áureo) en vez de sorteo: en cualquier tramo del minuto entra la misma mezcla, sin rachas de lo más duro
    const o1 = r(), o2 = r();
    for (let i = 0; i < LIST_N; i++) {
      let q = (o1 + i * 0.618034) % 1 * tot, k = kinds[0];
      for (const a of kinds) { q -= wt(a); if (q <= 0) { k = a; break; } }
      list.push((o2 + i * 0.414214) % 1 < pe ? k + "*" : k);
    }
    const weather = game.clear ? "clear" : WX_PLAN[(n - 1) % WX_PLAN.length];
    // Lados por los que entran: 2 desde el principio, hasta 4
    const nS = Math.min(4, 2 + Math.floor((lv - 1) / 3)), a0 = r() * Math.PI * 2;
    const sectors = Array.from({ length: nS }, (_, i) => a0 + i * Math.PI * 2 / nS + (r() - 0.5) * 0.6);
    return { n, list, sectors, theme, weather, boss };
  }
  // Rumbo (N, NE, E…) de un ángulo de sector: en el mundo, x = este y z = sur
  const DIRS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
  function dirOf(a) { const b = Math.atan2(Math.cos(a), -Math.sin(a)); return DIRS[((Math.round(b / (Math.PI / 4)) % 8) + 8) % 8]; }
  function nextInfo() {
    const nx = game.next; if (!nx) return "";
    const ds = [...new Set(nx.sectors.map(dirOf))].map(d => t("dir_" + d)).join(", ");
    const wx = nx.weather && (nx.weather !== "clear" || game.weather !== "clear") ? " · " + t("wx_" + nx.weather) : "";
    return t("nextWave", { th: t("th_" + (nx.boss ? "boss" : nx.theme || "mixed")), d: ds }) + wx;
  }
  function startMinute(n) {
    const p = game.next && game.next.n === n ? game.next : planMinute(n);
    game.wave = n; game.list = p.list; game.listI = 0; game.sectors = p.sectors; game.theme = p.theme; game.next = null;
    setWx(p.weather);
    if (p.boss) game.bossDue = true;
    if (n === 1) { C.tell(t("attackOn"), 2.5, "info"); snd("waveStart"); return; }
    game.waveTimes.push(Math.round(game.time));
    if (!p.boss) { C.tell(t("minutesUp", { n: n - 1 }), 2.2, "good", p.theme ? t("th_" + p.theme) : ""); snd("waveDone"); }
    if ((n - 1) % PERK_MIN === 0) C.each(() => C.offerPerks());
  }
  // Ritmo de entrada (puntos de amenaza por segundo): sube lo mismo cada minuto, y va en olas (PULSE_K): hay momentos fuertes y otros más suaves, nunca vacíos
  function rateNow() {
    const base = RATE0 + RATE_STEP * (game.lv - 1);
    return C.N * base * game.D.rate * (1 + PULSE_K * Math.sin(game.time * Math.PI * 2 / PULSE_S)) * (game.bossAlive ? 0.3 : 1);
  }
  function launch(q) {
    const elite = q.endsWith("*"), k = elite ? q.slice(0, -1) : q;
    // los primeros salen más cerca: que la partida no empiece mirando un cielo vacío
    const at = C.spawnPoint(game.time < 12 ? SPAWN_R0 : game.time < SPAWN_NEAR_S ? (SPAWN_R0 + SPAWN_R) / 2 : SPAWN_R);
    if (k === "drones") {
      const p = at; p.y = api.groundAt(p.x, p.z) + 280;
      const o = C.liveTower(), d = new THREE.Vector3((o ? o.x : 0) - p.x, 0, (o ? o.z : 0) - p.z).normalize(), sd = new THREE.Vector3(-d.z, 0, d.x);
      const way = { alt: 64 + rnd() * 18, pts: C.city ? C.planPath(p) : undefined };   // los tres, juntos por la misma avenida
      for (let i = 0; i < 3; i++) C.spawn("drone", p.clone().addScaledVector(sd, (i - 1) * 40).addScaledVector(d, -Math.abs(i - 1) * 30), { tgt: o, dir: d, elite, route: true, lane: (i - 1) * 34, back: Math.abs(i - 1) * 30, ...way });
      return;
    }
    C.spawn(k, null, { elite, from: at, route: k === "cruise" || k === "heli" || (k === "attacker" && rnd() < 0.5) });
    if (k === "cruise" && (game.cruiseWarnT || 0) <= 0) { game.cruiseWarnT = 10; api.flash(t("cruiseWarn"), 2500); }
  }
  let room = 0;   // cuántos más caben ahora mismo (los drones del jefe también lo miran)
  function updateWaves(dt) {
    if (game.over || game.training) return;
    if (game.phase === "rest") {   // unos segundos para situarse; el cronómetro aún no corre
      if ((game.restT -= dt) <= 0) { game.phase = "fight"; startMinute(1); }
      return;
    }
    game.lv = 1 + game.time / LEVEL_S + game.D.lvOff;
    const n = 1 + Math.floor(game.time / LEVEL_S);
    if (n > game.wave) startMinute(n);
    else if (!game.next && game.time > n * LEVEL_S - NEXT_S) game.next = planMinute(n + 1);   // se avisa de por dónde vendrán
    // la ventaja «reparación»: la torre se cura sola poco a poco
    const o = C.liveTower();
    const rg = o && o.hp < 100 ? C.sum(() => pk("regen")) : 0;
    if (rg) setTowerHp(o, o.hp + 4 * rg * dt / 60, false);
    // Al límite: un minuto seguido con la torre al 10 % o menos · Intacta: tiempo sin bajar del 50 %
    game.standT = o && o.hp <= 10 ? (game.standT || 0) + dt : 0; if (game.standT >= 60) game.lastStand = true;
    if (!game.perfectBroken) game.perfectT = game.time;

    let alive = 0, onTower = 0, escorts = 0, boss = false;
    for (const e of enemies) if (e.alive) { if (e.kind !== "hmissile") alive++; if (e.kind === "escort") escorts++; if (e.kind === "boss") boss = true; else if (e.kind !== "hmissile" && C.KIND[e.kind].tower) onTower++; }
    game.bossAlive = boss;
    if (game.bossDue && !boss) {
      game.bossDue = false; game.bossN++;
      C.seeded(7000 + game.bossN, () => { for (let i = 0; i < C.N; i++) C.spawn("boss", null, { from: C.spawnPoint(SPAWN_R + i * 350) }); });
      C.tell(t("boss"), 3, "boss"); snd("boss"); C.rumAll(0.4, 0.2, 900);
    }
    // tope de vivos: empieza en ALIVE0 y sube poco a poco hasta ALIVE_MAX. En familia todo va por piloto: con cuatro,
    // cuatro veces más enemigos (a cada uno le tocan los de jugar solo)
    const cap = C.N * Math.min(ALIVE_MAX, ALIVE0 + (game.lv - 1) * ALIVE_STEP);
    room = Math.max(0, Math.floor(cap - alive));
    game.spawnT -= dt;
    // lo que no cabe no se acumula sin fin: tras despejar, llega un grupo, no una avalancha
    game.budget = Math.min(C.N * (1.5 + game.lv * 0.25), game.budget + rateNow() * dt);
    if (game.spawnT > 0 || alive >= cap) return;
    // Nunca vacío: si quedan pocos yendo a por la torre, entra otro ya, sin esperar al ritmo
    // (con el jefe en el cielo basta uno: él ya es la amenaza)
    const need = onTower < C.N * (boss ? 1 : Math.min(5, 1 + Math.floor(game.lv / 4)));
    // cazas, los justos: si ya hay bastantes persiguiendo, se pasa al siguiente de la cola
    let i = game.listI, g = 0;
    if (need || escorts >= C.N * escortMax(game.lv)) while (g++ < LIST_N && game.list[i % LIST_N].startsWith("escort")) i++;
    if (room < 2) while (g++ < LIST_N && game.list[i % LIST_N].startsWith("drones")) i++;   // los drones entran de tres en tres: solo si hay sitio
    const q = game.list[i % LIST_N], c = COST[q.replace("*", "")] * (q.endsWith("*") ? 1.4 : 1);
    if (!need && game.budget < c) return;
    game.listI = i + 1; game.budget = Math.max(0, game.budget - c);
    game.spawnT = Math.max(0.5, 1.6 - game.lv * 0.06) / C.N;
    C.seeded(n * 1000 + i % LIST_N, () => launch(q));
  }

  Object.assign(C, { setTowerHp, damageTower, gameOver, DIFF, COST, UNLOCK, WEIGHT, THEMES, setWx, planMinute, DIRS, dirOf, nextInfo, updateWaves, room: () => room });
}
