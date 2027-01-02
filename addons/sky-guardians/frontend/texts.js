/* ═══════════════════════════════════════════════════════════════════════════
   🌐 Arcade Flow Sky Defender — textos. Aquí, español e inglés; los otros 8 idiomas de Offlined, en texts_i18n.js,
   y lo de cada versión en texts_v11/v12/v13/v20/v21.js (los 10 idiomas). Lo que falte en un idioma sale en inglés. {x} = parámetro.
   ═══════════════════════════════════════════════════════════════════════════ */
export const NAME = { es: "Arcade Flow Sky Defender", en: "Arcade Flow Sky Defender", fr: "Arcade Flow Sky Defender", pt: "Arcade Flow Sky Defender", it: "Arcade Flow Sky Defender",
  de: "Arcade Flow Sky Defender", zh: "Arcade Flow Sky Defender", hi: "Arcade Flow Sky Defender", ar: "Arcade Flow Sky Defender", ru: "Arcade Flow Sky Defender" };

import { MORE } from "./texts_i18n.js";
import { V11 } from "./texts_v11.js";
import { V12 } from "./texts_v12.js";
import { V13 } from "./texts_v13.js";
import { V20 } from "./texts_v20.js";
import { V21 } from "./texts_v21.js";
import { VFAM } from "./texts_family.js";

export const TX = {
  es: {
    hangar: "Hangar", hSpecs: "Ficha", hWeapons: "Armas", sp_vmax: "Velocidad máxima", sp_vmin: "Velocidad mínima", sp_size: "Longitud × envergadura", w_rate: "Cadencia", w_dmg: "Daño", w_burst: "Ráfaga hasta calentarse", w_range: "Alcance", w_salvo: "Salva", w_ammo: "Cargador", w_area: "área de {m} m", w_reload: "Recarga (cada uno)", wd_gun2: "Dos ametralladoras en las alas: mucha cadencia y fáciles de dominar.", wd_cannon: "Cañón rotativo en el morro: balas rápidas y de largo alcance; se calienta antes.", wd_rockets: "Salvas de cohetes que estallan en un área: perfectos contra grupos de drones y bombarderos.", wd_missiles: "Mantén el arma 2 para fijar hasta 4 blancos y suéltala: los misiles van solos.", livChosen: "elegida", livUse: "usar", livPreview: "Vista previa de «{l}»: se desbloquea con el rango {r}.", livHangarHint: "Toca una librea para usarla; las bloqueadas se pueden ver en vista previa.",
    livery: "Librea", livLock: "Se desbloquea con el rango {r}", wingLbl: "Compañero", wingKill: "Compañero: ¡derribado!", tip17: "Con compañero IA, él se ocupa de lo que va a por la torre: tú puedes ir a por los cazas que te persiguen.", liv_std: "Estándar", liv_desert: "Desierto", liv_navy: "Marina", liv_arctic: "Ártico", liv_night: "Nocturna", liv_guardian: "Guardián",
    th_strike: "Ataque a la torre", th_dogfight: "Cazas", th_swarm: "Enjambre de drones", th_bombers: "Escuadrón de bombarderos", th_helis: "Helicópteros", th_lowlevel: "Vuelo rasante", th_mixed: "Mixta", th_boss: "Jefe", nextWave: "Próxima: {th} · llegan por: {d}", waveOf: "Oleada {n}/{m}", mode: "Modo", mh_survival: "Oleadas sin fin hasta que caiga la torre.", a_short_win: "Misión cumplida", ad_short_win: "Gana una partida corta.", a_short_hard: "Muro de acero", ad_short_hard: "Gana una partida corta en Difícil.", a_daily1: "Cita diaria", ad_daily1: "Juega una partida diaria.", a_daily7: "Una semana de guardia", ad_daily7: "Juega partidas diarias en 7 días distintos.", tip16: "En el respiro, las flechas naranjas marcan por dónde llegará la siguiente oleada: espérala allí.", dir_n: "norte", dir_ne: "noreste", dir_e: "este", dir_se: "sureste", dir_s: "sur", dir_sw: "suroeste", dir_w: "oeste", dir_nw: "noroeste",
    pw_rapid: "Fuego rápido", pw_ammo: "Munición sin límite", pw_repair: "Nave reparada", pw_double: "Puntos dobles", saved: "¡Salvada! +{p}", streakLost: "Racha rota: han dañado la torre", aaOff: "Torretas antiaéreas sin energía: repara la torre por encima del 30 %", bossP2: "¡El jefe está furioso!", bossP3: "¡Va a por la torre!", bossP3sub: "Destruye su último motor antes de que se estrelle contra ella", bossRam: "El jefe se ha estrellado contra la torre", phaseN: "fase {n}/3", overSaves: "Salvadas", overAA: "Derribos de las torretas", tip13: "Los potenciadores brillan en el aire: pasa por encima para cogerlos antes de que desaparezcan.", tip14: "Las torretas antiaéreas de la torre te ayudan, pero se apagan si la torre baja del 30 %.", tip15: "Cuando al jefe le queda un motor, se lanza contra la torre: destrúyelo antes de que llegue.",
    firstTitle: "¿Es tu primera vez?", firstBody: "Te recomendamos el entrenamiento: 2 minutos para aprender a volar, disparar, fijar objetivos y reparar la torre.", firstTrain: "Hacer el entrenamiento", firstPlay: "Jugar directamente", quitConfirm: "¿Abandonar la partida?", quitConfirmSub: "No contará para el ranking.", quitYes: "Sí, abandonar", quitNo: "Seguir jugando", graphTitle: "Vida de la torre durante la partida (las rayas son las oleadas)", tipLbl: "Consejo", goNow: "Despegar ya", padLost: "🎮 Mando desconectado: partida en pausa", tip1: "Cada enemigo tiene su forma: triángulo los cazas, rombo los bombarderos, punto los drones y cruz los misiles.", tip2: "Los enemigos en naranja van a por la torre: son tu prioridad.", tip3: "Mantén el botón de objetivo para que la cámara siga a un enemigo y no lo pierdas de vista.", tip4: "Los drones llegan en grupos de tres: una ráfaga de cohetes se lleva el grupo entero.", tip5: "Al jefe solo le hacen daño de verdad los motores: ve a por ellos uno a uno.", tip6: "Los kits de reparación caen en paracaídas: recógelos y llévalos al anillo verde.", tip7: "Si el arma se sobrecalienta, deja de disparar un momento: se enfría sola.", tip8: "El escudo se recarga si pasas 4 segundos sin recibir daño.", tip9: "Los misiles de crucero vuelan pegados al suelo: búscalos abajo.", tip10: "Frena para cerrar el giro y colocarte detrás de un enemigo.", tip11: "Los helicópteros se quedan quietos lejos de la torre: ve a por ellos antes de que disparen.", tip12: "Entre oleadas la torre recupera un 5 %: aprovecha el respiro para recoger kits.", act_fire1: "Arma 1", act_fire2: "Arma 2", act_target: "Objetivo (mantener: cámara)", act_accel: "Acelerar", act_brake: "Frenar", act_up: "Morro arriba", act_down: "Morro abajo", act_left: "Girar a la izquierda", act_right: "Girar a la derecha", act_cam: "Cámara", act_pause: "Pausa", colKb: "Teclado", colPad: "Mando", mouseRow: "Ratón: apuntar · clic izquierdo, arma 1 · clic derecho, arma 2", stickRow: "Stick izquierdo: volar · stick derecho: mirar alrededor", stickL: "stick izq.", resetCtl: "Restablecer los controles", pressKey: "Pulsa la tecla nueva… (Esc cancela)", pressPad: "Pulsa el botón nuevo en el mando…", kSpace: "Espacio", setHud: "Tamaño del HUD", hudS: "Pequeño", hudM: "Normal", hudL: "Grande", clickAim: "🖱 Haz clic en la pantalla para apuntar con el ratón",
    // Menú
    tag: "Defiende la torre", towerLbl: "Torre", play: "Jugar", training: "Entrenamiento", ranking: "Ranking", achievements: "Logros", controls: "Controles", settings: "Ajustes",
    back: "Volver", prepare: "Preparar la partida", map: "Mapa", point: "Punto de la batalla", pick: "📍 Elegir en el mapa", noPoint: "Elige un punto",
    plane: "Nave", p_attack: "Avioneta de combate", go: "Despegar", 
    diff: "Dificultad", d_easy: "Fácil", 
    sAgility: "Agilidad", sArmor: "Blindaje",
    pilotAnon: "Piloto", bestWave: "Mejor oleada: {n}", nextRank: "siguiente: {r} (oleada {n})",
    rank_cadet: "Cadete", rank_pilot: "Piloto", rank_lieutenant: "Teniente", rank_captain: "Capitán", rank_ace: "As", rank_guardian: "Guardián",
    ranks: "Rangos", fromWave: "desde la oleada {n}",
    rankAll: "Todos", rankMine: "Solo yo", pilotCol: "Piloto", waveCol: "Oleada", noRuns: "Aún no hay partidas.", history: "Tus últimas partidas",
    // Controles
    // Ajustes
    setInvert: "Morro", invNo: "Normal (arriba = picar)", invYes: "Invertido (arriba = subir)", setSens: "Sensibilidad del ratón", setCam: "Cámara", camNear: "Cerca", camFar: "Lejos", volMusic: "Volumen de la música", volSfx: "Volumen de los efectos",
    // En vuelo
    paused: "Pausa", resume: "Seguir", quit: "Abandonar", down: "¡Derribado!", back2: "Reapareces cerca de la torre…",
    zoneWarn: "⚠️ Sales de la zona de combate", zoneBack: "↩️ Volviendo a la zona de combate", ground: "¡Cuidado con el suelo!", tower: "Te has estrellado contra la torre",
    shot: "Te han derribado. Reapareces cerca de la torre…", keys: "Clic en la pantalla para apuntar con el ratón · clic izq./dcho.: armas · W/S acelerar/frenar · Tab: objetivo",
    keysPad: "Stick izq.: volar · stick dcho.: mirar · RT/LT: armas · RB/LB: acelerar/frenar · Y: objetivo", tail: "⚠ ¡Enemigo en tu cola!",
    getReady: "¡Prepárate!", wave: "Oleada {n}", waveDone: "Oleada {n} superada · +{b}", waveN: "Oleada {n}", enemies: "Enemigos {n}", kills: "Bajas {n}", pts: "pts",
    streak: "Racha ×{n}", rest: "Siguiente oleada en {s} s", shield: "Escudo", hull: "Casco", gun2: "Ametralladoras", cannon: "Cañón", rockets: "Cohetes", missiles: "Misiles",
    overheat: "SOBRECALENTADO", locks: "{n} fijados", newRecord: "¡Nuevo récord!", yourBest: "Tu récord: {s} (oleada {w})",
    towerHit: "⚠️ ¡La torre está bajo ataque!", towerDown: "¡La torre ha caído!", gameOver: "La torre ha caído",
    boss: "¡Jefe a la vista!", bossDown: "¡Jefe derribado!", bossLbl: "Bombardero estratégico", engineDown: "¡Motor destruido!", cruiseWarn: "⚠️ ¡Misil de crucero!",
    kit: "Kit de reparación", kitGot: "Kit recogido: llévalo al anillo verde", kitCarry: "Kit: llévalo al anillo verde junto a la torre", ringLbl: "Anillo",
    repaired: "Torre reparada: {p} %",
    // Resultados
    overTitle: "Fin de la partida", overWave: "Oleada alcanzada", overKills: "Derribos", overTime: "Tiempo", overAcc: "Precisión",
    overStreak: "Mejor racha", overKits: "Kits entregados", again: "Otra vez", menu: "Menú",
    rankUp: "Nuevo rango: {r}", placeIn: "Puesto {n} del ranking ({d})", newAch: "Logro", yourBestWas: "Tu récord sigue siendo {s}",
    k_escort: "Cazas", k_attacker: "Aviones de ataque", k_drone: "Drones", k_cruise: "Misiles de crucero", k_hmissile: "Misiles", k_heli: "Helicópteros", k_bomber: "Bombarderos", k_boss: "Jefes",
    // Entrenamiento
    skip: "Saltar", trOk: "¡Bien!", trainDone: "Entrenamiento completado", trainDoneSub: "Ya sabes todo lo necesario. ¡A defender las torres!",
    tr1k: "Gira a un lado y al otro: mueve el ratón (o usa ← →).", tr1p: "Gira a un lado y al otro con el stick izquierdo.",
    tr2k: "Acelera con W y luego frena con S.", tr2p: "Acelera con RB y luego frena con LB.",
    tr3k: "Derriba el blanco con el arma 1: clic izquierdo (o Espacio). Si está cerca del centro, las balas van solas.", tr3p: "Derriba el blanco con el arma 1: RT. Si está cerca del centro, las balas van solas.",
    tr4k: "Ahora el arma 2: clic derecho (o V). Con el caza, mantén para fijar y suelta para lanzar.", tr4p: "Ahora el arma 2: LT. Con el caza, mantén para fijar y suelta para lanzar.",
    tr5k: "Hay un blanco detrás de ti. Mantén Tab para que la cámara lo siga.", tr5p: "Hay un blanco detrás de ti. Mantén Y para que la cámara lo siga.",
    tr6k: "La torre está dañada. Recoge el kit (pasa por encima) y llévalo al anillo verde.", tr6p: "La torre está dañada. Recoge el kit (pasa por encima) y llévalo al anillo verde.",
    // Logros
    a_first_blood: "Primer derribo", ad_first_blood: "Derriba tu primer enemigo.", a_wave5: "Aguantando", ad_wave5: "Llega a la oleada 5.", a_wave10: "Muralla", ad_wave10: "Llega a la oleada 10.",
    a_wave15: "Bastión", ad_wave15: "Llega a la oleada 15.", a_wave20: "Leyenda", ad_wave20: "Llega a la oleada 20.", a_wave30: "Inquebrantable", ad_wave30: "Llega a la oleada 30.",
    a_boss1: "Cazagigantes", ad_boss1: "Derriba un jefe.", a_boss5: "Matadragones", ad_boss5: "Derriba 5 jefes en total.", a_drones100: "Enjambre", ad_drones100: "Derriba 100 drones en total.",
    a_kills500: "Veterano", ad_kills500: "500 derribos en total.", a_streak4: "Imparable", ad_streak4: "Consigue una racha ×4.", a_kit1: "Mecánico", ad_kit1: "Entrega tu primer kit de reparación.",
    a_kits10: "Taller volante", ad_kits10: "Entrega 10 kits en una partida.", a_perfect5: "Intacta", ad_perfect5: "Llega a la oleada 5 sin que la torre baje del 50 %.",
    a_perfect10: "Fortaleza", ad_perfect10: "Llega a la oleada 10 sin que la torre baje del 50 %.", a_survive30: "Resistencia", ad_survive30: "Aguanta 30 minutos en una partida.",
    a_sharpshooter: "Tirador", ad_sharpshooter: "Acaba una partida con un 50 % de precisión (200 disparos o más).", a_cruise10: "Interceptor", ad_cruise10: "Derriba 10 misiles de crucero.",
    a_heli20: "Sin rotor", ad_heli20: "Derriba 20 helicópteros.", a_bomber20: "Cielo despejado", ad_bomber20: "Derriba 20 bombarderos.", a_hard10: "Sin miedo", ad_hard10: "Llega a la oleada 10 en Difícil.",
    a_both_planes: "Piloto completo", ad_both_planes: "Llega a la oleada 5 con cada nave.", a_score100k: "Cien mil", ad_score100k: "100.000 puntos en una partida.",
    a_games10: "Constante", ad_games10: "Juega 10 partidas.", a_last_stand: "Al límite", ad_last_stand: "Supera una oleada con la torre al 10 % o menos.", a_trained: "Graduado", ad_trained: "Completa el entrenamiento.",
  },
  en: {
    hangar: "Hangar", hSpecs: "Specs", hWeapons: "Weapons", sp_vmax: "Top speed", sp_vmin: "Minimum speed", sp_size: "Length × wingspan", w_rate: "Rate of fire", w_dmg: "Damage", w_burst: "Burst before overheating", w_range: "Range", w_salvo: "Salvo", w_ammo: "Magazine", w_area: "{m} m area", w_reload: "Reload (each)", wd_gun2: "Two wing machine guns: high rate of fire and easy to handle.", wd_cannon: "Nose rotary cannon: fast, long-range rounds; it overheats sooner.", wd_rockets: "Rocket salvos that burst over an area: perfect against drone groups and bombers.", wd_missiles: "Hold weapon 2 to lock up to 4 targets and release: the missiles do the rest.", livChosen: "selected", livUse: "use", livPreview: "Previewing “{l}”: unlocked at rank {r}.", livHangarHint: "Tap a livery to use it; locked ones can be previewed.",
    livery: "Livery", livLock: "Unlocked at rank {r}", wingLbl: "Wingman", wingKill: "Wingman: splash one!", tip17: "With an AI wingman, it handles whatever goes for the tower: you can go after the fighters chasing you.", liv_std: "Standard", liv_desert: "Desert", liv_navy: "Navy", liv_arctic: "Arctic", liv_night: "Night", liv_guardian: "Guardian",
    th_strike: "Tower strike", th_dogfight: "Fighters", th_swarm: "Drone swarm", th_bombers: "Bomber squadron", th_helis: "Helicopters", th_lowlevel: "Low-level run", th_mixed: "Mixed", th_boss: "Boss", nextWave: "Next: {th} · coming from: {d}", waveOf: "Wave {n}/{m}", mode: "Mode", mh_survival: "Endless waves until the tower falls.", a_short_win: "Mission accomplished", ad_short_win: "Win a short game.", a_short_hard: "Wall of steel", ad_short_hard: "Win a short game on Hard.", a_daily1: "Daily date", ad_daily1: "Play a daily game.", a_daily7: "A week on guard", ad_daily7: "Play daily games on 7 different days.", tip16: "During the break, the orange arrows show where the next wave will come from: wait for it there.", dir_n: "north", dir_ne: "northeast", dir_e: "east", dir_se: "southeast", dir_s: "south", dir_sw: "southwest", dir_w: "west", dir_nw: "northwest",
    pw_rapid: "Rapid fire", pw_ammo: "Unlimited ammo", pw_repair: "Ship repaired", pw_double: "Double points", saved: "Saved! +{p}", streakLost: "Streak broken: the tower was hit", aaOff: "Anti-aircraft turrets have no power: repair the tower above 30 %", bossP2: "The boss is furious!", bossP3: "It's going for the tower!", bossP3sub: "Destroy its last engine before it crashes into it", bossRam: "The boss crashed into the tower", phaseN: "phase {n}/3", overSaves: "Saves", overAA: "Turret kills", tip13: "Power-ups glow in the air: fly through them to pick them up before they vanish.", tip14: "The tower's anti-aircraft turrets help you, but they switch off if the tower drops below 30 %.", tip15: "When the boss has one engine left, it dives at the tower: destroy it before it gets there.",
    firstTitle: "First time here?", firstBody: "We recommend the training: 2 minutes to learn to fly, shoot, lock targets and repair the tower.", firstTrain: "Do the training", firstPlay: "Play right away", quitConfirm: "Quit the game?", quitConfirmSub: "It won't count for the ranking.", quitYes: "Yes, quit", quitNo: "Keep playing", graphTitle: "Tower health during the game (the lines are the waves)", tipLbl: "Tip", goNow: "Take off now", padLost: "🎮 Controller disconnected: game paused", tip1: "Each enemy has its shape: triangle for fighters, diamond for bombers, dot for drones and cross for missiles.", tip2: "Orange enemies are going for the tower: they are your priority.", tip3: "Hold the target button so the camera follows an enemy and you never lose it.", tip4: "Drones come in groups of three: one rocket salvo takes out the whole group.", tip5: "Only the engines really hurt the boss: take them out one by one.", tip6: "Repair kits come down by parachute: pick them up and take them to the green ring.", tip7: "If your gun overheats, stop firing for a moment: it cools down by itself.", tip8: "Your shield recharges after 4 seconds without taking damage.", tip9: "Cruise missiles hug the ground: look for them down low.", tip10: "Slow down to tighten your turn and get behind an enemy.", tip11: "Helicopters hover far from the tower: get them before they fire.", tip12: "Between waves the tower recovers 5 %: use the break to collect kits.", act_fire1: "Weapon 1", act_fire2: "Weapon 2", act_target: "Target (hold: camera)", act_accel: "Speed up", act_brake: "Slow down", act_up: "Nose up", act_down: "Nose down", act_left: "Turn left", act_right: "Turn right", act_cam: "Camera", act_pause: "Pause", colKb: "Keyboard", colPad: "Controller", mouseRow: "Mouse: aim · left click, weapon 1 · right click, weapon 2", stickRow: "Left stick: fly · right stick: look around", stickL: "left stick", resetCtl: "Reset controls", pressKey: "Press the new key… (Esc cancels)", pressPad: "Press the new button on the controller…", kSpace: "Space", setHud: "HUD size", hudS: "Small", hudM: "Normal", hudL: "Large", clickAim: "🖱 Click the screen to aim with the mouse",
    tag: "Defend the tower", towerLbl: "Tower", play: "Play", training: "Training", ranking: "Ranking", achievements: "Achievements", controls: "Controls", settings: "Settings",
    back: "Back", prepare: "Prepare the game", map: "Map", point: "Battle point", pick: "📍 Pick on the map", noPoint: "Pick a point",
    plane: "Aircraft", p_attack: "Light attack plane", go: "Take off", 
    diff: "Difficulty", d_easy: "Easy", 
    sAgility: "Agility", sArmor: "Armour",
    pilotAnon: "Pilot", bestWave: "Best wave: {n}", nextRank: "next: {r} (wave {n})",
    rank_cadet: "Cadet", rank_pilot: "Pilot", rank_lieutenant: "Lieutenant", rank_captain: "Captain", rank_ace: "Ace", rank_guardian: "Guardian",
    ranks: "Ranks", fromWave: "from wave {n}",
    rankAll: "Everyone", rankMine: "Just me", pilotCol: "Pilot", waveCol: "Wave", noRuns: "No games yet.", history: "Your latest games",
    setInvert: "Nose", invNo: "Normal (up = dive)", invYes: "Inverted (up = climb)", setSens: "Mouse sensitivity", setCam: "Camera", camNear: "Near", camFar: "Far", volMusic: "Music volume", volSfx: "Effects volume",
    paused: "Paused", resume: "Resume", quit: "Quit", down: "Shot down!", back2: "Respawning near the tower…",
    zoneWarn: "⚠️ Leaving the combat zone", zoneBack: "↩️ Returning to the combat zone", ground: "Watch the ground!", tower: "You crashed into the tower",
    shot: "You were shot down. Respawning near the tower…", keys: "Click the screen to aim with the mouse · left/right click: weapons · W/S faster/slower · Tab: target",
    keysPad: "Left stick: fly · right stick: look · RT/LT: weapons · RB/LB: faster/slower · Y: target", tail: "⚠ Enemy on your tail!",
    getReady: "Get ready!", wave: "Wave {n}", waveDone: "Wave {n} cleared · +{b}", waveN: "Wave {n}", enemies: "Enemies {n}", kills: "Kills {n}", pts: "pts",
    streak: "Streak ×{n}", rest: "Next wave in {s} s", shield: "Shield", hull: "Hull", gun2: "Machine guns", cannon: "Cannon", rockets: "Rockets", missiles: "Missiles",
    overheat: "OVERHEATED", locks: "{n} locked", newRecord: "New record!", yourBest: "Your best: {s} (wave {w})",
    towerHit: "⚠️ The tower is under attack!", towerDown: "The tower has fallen!", gameOver: "The tower has fallen",
    boss: "Boss incoming!", bossDown: "Boss shot down!", bossLbl: "Strategic bomber", engineDown: "Engine destroyed!", cruiseWarn: "⚠️ Cruise missile!",
    kit: "Repair kit", kitGot: "Kit picked up: take it to the green ring", kitCarry: "Kit: take it to the green ring by the tower", ringLbl: "Ring",
    repaired: "Tower repaired: {p} %",
    overTitle: "Game over", overWave: "Wave reached", overKills: "Kills", overTime: "Time", overAcc: "Accuracy",
    overStreak: "Best streak", overKits: "Kits delivered", again: "Again", menu: "Menu",
    rankUp: "New rank: {r}", placeIn: "Place {n} in the ranking ({d})", newAch: "Achievement", yourBestWas: "Your record is still {s}",
    k_escort: "Fighters", k_attacker: "Attack planes", k_drone: "Drones", k_cruise: "Cruise missiles", k_hmissile: "Missiles", k_heli: "Helicopters", k_bomber: "Bombers", k_boss: "Bosses",
    skip: "Skip", trOk: "Well done!", trainDone: "Training complete", trainDoneSub: "You know everything you need. Go and defend the towers!",
    tr1k: "Turn one way and then the other: move the mouse (or use ← →).", tr1p: "Turn one way and then the other with the left stick.",
    tr2k: "Speed up with W, then slow down with S.", tr2p: "Speed up with RB, then slow down with LB.",
    tr3k: "Shoot down the target with weapon 1: left click (or Space). Near the centre, bullets aim themselves.", tr3p: "Shoot down the target with weapon 1: RT. Near the centre, bullets aim themselves.",
    tr4k: "Now weapon 2: right click (or V). With the fighter, hold to lock and release to fire.", tr4p: "Now weapon 2: LT. With the fighter, hold to lock and release to fire.",
    tr5k: "There is a target behind you. Hold Tab so the camera follows it.", tr5p: "There is a target behind you. Hold Y so the camera follows it.",
    tr6k: "The tower is damaged. Pick up the kit (fly over it) and take it to the green ring.", tr6p: "The tower is damaged. Pick up the kit (fly over it) and take it to the green ring.",
    a_first_blood: "First kill", ad_first_blood: "Shoot down your first enemy.", a_wave5: "Holding on", ad_wave5: "Reach wave 5.", a_wave10: "Rampart", ad_wave10: "Reach wave 10.",
    a_wave15: "Bastion", ad_wave15: "Reach wave 15.", a_wave20: "Legend", ad_wave20: "Reach wave 20.", a_wave30: "Unbreakable", ad_wave30: "Reach wave 30.",
    a_boss1: "Giant slayer", ad_boss1: "Shoot down a boss.", a_boss5: "Dragon slayer", ad_boss5: "Shoot down 5 bosses in total.", a_drones100: "Swarm", ad_drones100: "Shoot down 100 drones in total.",
    a_kills500: "Veteran", ad_kills500: "500 kills in total.", a_streak4: "Unstoppable", ad_streak4: "Get a ×4 streak.", a_kit1: "Mechanic", ad_kit1: "Deliver your first repair kit.",
    a_kits10: "Flying workshop", ad_kits10: "Deliver 10 kits in one game.", a_perfect5: "Untouched", ad_perfect5: "Reach wave 5 without the tower dropping below 50 %.",
    a_perfect10: "Fortress", ad_perfect10: "Reach wave 10 without the tower dropping below 50 %.", a_survive30: "Endurance", ad_survive30: "Last 30 minutes in one game.",
    a_sharpshooter: "Sharpshooter", ad_sharpshooter: "Finish a game with 50 % accuracy (200 shots or more).", a_cruise10: "Interceptor", ad_cruise10: "Shoot down 10 cruise missiles.",
    a_heli20: "Rotorless", ad_heli20: "Shoot down 20 helicopters.", a_bomber20: "Clear skies", ad_bomber20: "Shoot down 20 bombers.", a_hard10: "Fearless", ad_hard10: "Reach wave 10 on Hard.",
    a_both_planes: "All-round pilot", ad_both_planes: "Reach wave 5 with each aircraft.", a_score100k: "A hundred thousand", ad_score100k: "100,000 points in one game.",
    a_games10: "Steady", ad_games10: "Play 10 games.", a_last_stand: "On the edge", ad_last_stand: "Clear a wave with the tower at 10 % or less.", a_trained: "Graduate", ad_trained: "Complete the training.",
  },
};
Object.assign(TX, MORE);   // francés, portugués, italiano, alemán, chino, hindi, árabe y ruso
for (const L in V11) Object.assign(TX[L], V11[L]);   // v1.1: ventajas, misiles, tiempo, monumentos y repetición
for (const L in V12) Object.assign(TX[L], V12[L]);   // v1.2: partidas rápidas (Blitz, llamar a la oleada, racha con tiempo)
for (const L in V13) Object.assign(TX[L], V13[L]);   // v1.4: «Reducir efectos», entrenamiento ampliado, ranking con reglas nuevas
for (const L in V20) Object.assign(TX[L], V20[L]);   // v2.0: survival sin pausas, récord de tiempo
for (const L in V21) Object.assign(TX[L], V21[L]);   // v2.1: vuelo entre edificios, peligro arriba, turbo y derrape
for (const L in VFAM) Object.assign(TX[L], VFAM[L]);   // «Jugar en familia»
