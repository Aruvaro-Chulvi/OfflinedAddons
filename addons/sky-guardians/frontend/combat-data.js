/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: constantes (armas, ventajas, potenciadores, misiles, oleadas, colores)
   ═══════════════════════════════════════════════════════════════════════════ */
// Una sola torre, 3× más grande: recibe una cuarta parte del daño (antes se repartía entre 5) y los kits valen más
export const TOWER_DMG_K = 0.75, KIT_REPAIR = 15;   // 0.75 desde la 3.0: menos enemigos, y cada uno que llega pesa más

// Armas de cada nave
export const WEAPONS = {
  "sg-attack": {
    gun: { name: "gun2", rate: 14, dmg: 7, speed: 950, heat: 0.03, cool: 0.38, spread: 0.0045, len: 14, muzzles: [[-1.6, -0.45, -1.6], [1.6, -0.45, -1.6]] },
    sec: { kind: "rockets", name: "rockets", ammo: 16, salvo: 8, gap: 0.07, speed: 360, dmg: 45, splash: 30, reload: 1.4, muzzles: [[-3, -1, -1], [3, -1, -1], [-2.3, -1, -1], [2.3, -1, -1]] },
  },
  "sg-fighter": {
    gun: { name: "cannon", rate: 24, dmg: 4.5, speed: 1050, heat: 0.022, cool: 0.4, spread: 0.003, len: 18, muzzles: [[0.95, 0.32, -6]] },
    sec: { kind: "missiles", name: "missiles", ammo: 4, maxLock: 4, lockTime: 0.5, cone: 0.4, range: 3200, speed: 250, accel: 300, vmax: 720, turn: 3.6, dmg: 95, reload: 4.5, muzzles: [[-3.2, -0.8, 1.6], [3.2, -0.8, 1.6]] },
  },
};
// Ayuda de apuntado: dentro del cono, las balas se desvían hacia el punto de impacto; en el centro del todo,
// tanto como ASSIST_K, y menos cuanto más al borde (hay que apuntar).
export const ASSIST_RANGE = 2300;
export const PLAYER_R = 7;
export const HULL = 100, SHIELD = 50, SHIELD_WAIT = 4, SHIELD_REGEN = 12;
// Survival sin pausas (2.0): el ataque cambia de plan y sube de nivel cada LEVEL_S s; NEXT_S antes se avisa de los lados
export const LEVEL_S = 60, NEXT_S = 8, PREP_S = 8;
// Dificultad en línea recta: cada minuto sube lo mismo que el anterior (la amenaza que entra por segundo y cuántos caben vivos)
export const RATE0 = 0.105, RATE_STEP = 0.0075, RATE_SWITCH = 10;
export const ALIVE0 = 3, ALIVE_STEP = 0.55;    // vivos a la vez al empezar y cuántos más por minuto (con el tope de ALIVE_MAX)
export const escortMax = lv => 1 + Math.floor(lv / 2.5);              // cazas vivos por piloto
export const duelMax = lv => Math.min(3, 1 + Math.floor(lv / 5));     // y, de esos, cuántos lo atacan a la vez
export const PULSE_S = 42, PULSE_K = 0.45;   // el ritmo va en olas: ±45 % cada 42 s
export const SPAWN_R = 4300, SPAWN_R0 = 2600, SPAWN_NEAR_S = 45;   // m de la torre a los que entran (los primeros, más cerca)
export const RUN_REPAIR = 10;                  // lo que recupera la torre con un recorrido Flow (%)
export const SOS = [60, 30];                   // al bajar la torre de aquí por primera vez, cae un kit seguro: siempre hay una oportunidad de remontar
export const PERK_MIN = 2, BOSS_MIN = 4;      // ventaja cada 2 minutos; jefe cada 4
export const LATE_DMG = 0.05;                 // desde el minuto 10, la torre recibe un 5 % más por minuto
export const STREAK_KIT = 0.08;               // cada escalón de racha: +8 % de probabilidad de kit
export const COMBO_MAX = 8;            // racha ×1…×8 (un derribo más = ×1 más): cuanto más alta, más kits caen
export const LOW_AGL = 140;                   // m sobre el suelo: por debajo, el derribo sube la racha dos escalones (vuelo rasante)
export const comboWin = m => Math.max(3.5, 6.5 - 0.4 * (m - 1));   // s para el siguiente derribo; menos cuanto más alta
// Potenciadores: caen a veces al derribar; se cogen pasando por encima. dur 0 = efecto al momento
export const POWER = {
  rapid:  { css: "#ffb020", dur: 15 },   // fuego rápido: cadencia ×1,6 y el arma no se calienta
  ammo:   { css: "#c58cff", dur: 15 },   // arma 2 sin límite
  repair: { css: "#5ab8ff", dur: 0 },    // nave reparada: escudo y casco al máximo
  guard:  { css: "#ffd23a", dur: 12 },   // torre protegida: no recibe daño
};
export const POWER_P = { boss: 1, bomber: 0.2, heli: 0.12, attacker: 0.08, escort: 0.08, cruise: 0.06, drone: 0.03 };
// Torretas antiaéreas: 4 en las esquinas de la explanada; se apagan con la torre por debajo del 30 %
export const AA_MIN = 30, AA_RANGE = 1500, AA_SPEED = 900, AA_RATE = 6, AA_DMG = 2, AA_SPREAD = 0.02;   // con la simulación: 25–50 derribos por partida, misma duración que sin torretas
export const SAVE_R = 900;   // «¡Salvada!»: derribar a quien ya estaba a menos de 900 m de la torre
// Ventajas (v1.1): cada PERK_MIN minutos, sin parar el combate, se elige 1 de 3, solo para esa partida. max: veces que se
// puede coger. Los efectos se aplican donde se usan (pk("…") = nivel)
export const PERKS = {
  dmg:    { icon: "🎯", max: 3 },   // arma 1: +20 % de daño por nivel
  rate:   { icon: "⚡", max: 3 },   // arma 1: +15 % de cadencia y se calienta un 15 % menos
  sec:    { icon: "🚀", max: 2 },   // arma 2: +25 % de munición y recarga un 20 % más rápida
  armor:  { icon: "🛡️", max: 3 },   // casco +25
  shield: { icon: "🔷", max: 2 },   // escudo +20 y empieza a recargarse antes
  aa:     { icon: "🗼", max: 3 },   // torretas: +35 % de daño y +15 % de alcance
  kits:   { icon: "🔧", max: 2 },   // kits: reparan +5 % y caen un 30 % más
  regen:  { icon: "🧱", max: 2 },   // la torre se repara sola: +4 % por minuto
  magnet: { icon: "🧲", max: 1 },   // kits, anillo y potenciadores se cogen desde más lejos
  flares: { icon: "✨", max: 2 },   // +1 bengala y se recargan un 25 % antes
  power:  { icon: "⏳", max: 1 },   // potenciadores: +50 % de duración y caen un 40 % más
};
// Misiles enemigos contra el jugador (cazas de escolta desde el nivel 4 y el jefe furioso) y bengalas para desviarlos
export const MSL = { lv: 4, speed0: 60, accel: 140, turn: 1.55, life: 9, fuse: 18, max: { easy: 1, normal: 2, hard: 3 }, dmg: { easy: 22, normal: 30, hard: 38 },
  cd: { easy: 26, normal: 17, hard: 13 }, decoyP: { easy: 0.92, normal: 0.85, hard: 0.75 } };
export const FLARES = 3, FLARE_RECHARGE = 12, FLARE_GAP = 0.6;
export const WX_SPREAD = { clear: 1, rain: 1.15, snow: 1.15, storm: 1.35 };   // con mal tiempo los enemigos fallan más
// Racha (v1.4): el daño a la torre o a ti baja el multiplicador un escalón (como mucho uno cada STREAK_GRACE s)
// y no toca su reloj; que te derriben la pone a cero
export const STREAK_GRACE = 1.5;
// Enemigos «élite» (escudo de energía, +25 % de velocidad y disparan más) desde el 5.º minuto, cada vez más a menudo
export const ELITE_FROM = 5, ELITE_P0 = 0.10, ELITE_P1 = 0.35, ELITE_TO = 20;
export const ELITE = { shield: 0.5, speed: 1.25, fire: 0.65, spread: 0.8, pts: 1.5 };
export const ALIVE_MAX = 8;                    // enemigos vivos a la vez, por piloto: pocos y duros («Duelos», 3.0)
export const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];   // esquinas de los corchetes del HUD
// Colores de las partículas (spawn copia los valores: se pueden compartir)
export const PC = {
  fire0: [1, 0.85, 0.5, 1], fire1: [0.9, 0.25, 0.05, 0], smk0: [0.12, 0.11, 0.1, 0.7], smk1: [0.25, 0.24, 0.23, 0],
  spk0: [1, 0.9, 0.6, 1], spk1: [1, 0.4, 0.1, 0], mz0: [1, 0.85, 0.5, 1], mz1: [1, 0.5, 0.1, 0],
  tr0: [0.8, 0.8, 0.8, 0.45], tr1: [0.9, 0.9, 0.9, 0], trf0: [1, 0.8, 0.4, 1], trf1: [1, 0.4, 0.1, 0],
  em0: [0.75, 0.75, 0.75, 0.5], er0: [0.7, 0.7, 0.7, 0.4], er1: [0.85, 0.85, 0.85, 0],
  hm0: [0.8, 0.8, 0.8, 0.4], dmg0: [0.15, 0.14, 0.13, 0.6], dmg1: [0.3, 0.3, 0.3, 0],
  fl0: [1, 1, 0.9, 1], fl1: [1, 0.7, 0.3, 0], fls0: [0.9, 0.9, 0.9, 0.45], fls1: [0.95, 0.95, 0.95, 0],
  aa0: [1, 0.9, 0.6, 1],
};
