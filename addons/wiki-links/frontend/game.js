/* ─────────────────────────────────── 🏁 WIKIRACE ───────────────────────────────────
   Llegar de un artículo de Wikipedia a otro usando SOLO sus enlaces.
   Addon de Offlined (antes venía dentro de la app, en WikiJuegos). Misma
   estructura que los addons Aprende: panel lateral (jugador, cifras, Jugar/Progreso/Historial)
   y el juego a la derecha.

   - Modos: Contrarreloj (récord = menos tiempo), Mínimos saltos (récord =
     menos saltos) y Partida libre (el jugador elige salida y llegada).
   - Pares: artículos muy conocidos de wikirace-articles.js, en 3 niveles. Se
     comprueba que existen en la Wikipedia descargada (/api/wikirace/resolve:
     redirecciones resueltas, sin desambiguaciones) y se recuerda el resultado
     por ZIM para no volver a preguntar.
   - Reglas: los artículos se abren con /content/ (sin la barra ni el buscador
     de Kiwix). Cada clic en un enlace a otro artículo es un salto; cualquier
     otro enlace (imágenes, webs externas…) se bloquea. "Atrás" vuelve al
     artículo anterior y cuenta como un salto. Se puede ver un resumen del
     artículo de llegada y buscar texto dentro del artículo (Ctrl+F).
   - Progreso en /api/learn/race/storage (mismo formato y niveles que los
     juegos de Aprende): XP, racha, récords por modo y dificultad, logros e
     historial de las últimas partidas.

   Lo que antes tomaba de la app (BASE_URL, state, toast, showConfirmDialog,
   wtdFetchPreview, KIWIX_ORIGIN, getPref, _userAvatarSrc, _prvLocale) lo da
   ofl.js. Datos: WR_ARTICLES / WR_LANGS (articles.js).
   ─────────────────────────────────────────────────────────────────────────────── */
"use strict";

// ── Textos ────────────────────────────────────────────────────────────────
const WR_I18N = {
  es: {
    tagline: "Llega de un artículo de Wikipedia a otro usando solo sus enlaces.",
    modeTimed: "Contrarreloj", modeTimedDesc: "Llega cuanto antes.",
    modeHops: "Mínimos saltos", modeHopsDesc: "Llega con los menos clics posibles.",
    modeFree: "Partida libre", modeFreeDesc: "Tú eliges la salida y la llegada.",
    diff1: "Fácil", diff2: "Medio", diff3: "Difícil",
    from: "Salida", to: "Llegada", fromPh: "Artículo de salida…", toPh: "Artículo de llegada…",
    start: "Empezar", preparing: "Preparando la partida…",
    noWiki: "Wiki Links necesita la Wikipedia descargada en tu idioma.",
    noPair: "No hay suficientes artículos de esta dificultad en tu Wikipedia. Prueba otra.",
    pickBoth: "Elige el artículo de salida y el de llegada.", samePick: "La salida y la llegada tienen que ser artículos distintos.",
    notFound: "No se encuentra «{t}» en tu Wikipedia.",
    ambiguous: "«{t}» es una página de desambiguación: elige un artículo más concreto de la lista.",
    rules: "Solo valen los enlaces del artículo: no hay buscador. «Atrás» cuenta como un salto.",
    hops: "Saltos", backTip: "Volver al artículo anterior (cuenta como un salto)",
    target: "Ver llegada", targetTip: "Resumen del artículo al que tienes que llegar",
    find: "Buscar", findTip: "Buscar en este artículo (Ctrl+F)", findPh: "Buscar en este artículo…", findNone: "Sin resultados",
    giveUp: "Rendirse", giveUpTitle: "¿Rendirse?", giveUpMsg: "Esta partida no contará para tus récords.",
    giveUpYes: "Rendirme", 
    onlyArticles: "En Wiki Links solo cuentan los enlaces a otros artículos.",
    win: "¡Has llegado!", lost: "Partida abandonada", yourPath: "Tu camino",
    newRecord: "¡Nuevo récord!", again: "Otra partida", rematch: "Repetir esta partida",
    readTarget: "Leer «{t}»", 
    records: "Récords",
    unlocked: "¡Logro conseguido!", 
    resetBtn: "Borrar progreso", resetTitle: "¿Borrar tu progreso de Wiki Links?", resetMsg: "Se borran tu nivel, XP, récords, logros e historial de partidas. No se puede deshacer.", resetDone: "Progreso de Wiki Links borrado.",
    achFirst: "Primera llegada", achFirstD: "Termina tu primera partida.",
    achHops3: "Puntería", achHops3D: "Llega en 3 saltos o menos.",
    achFast60: "Relámpago", achFast60D: "Gana una contrarreloj en menos de 1 minuto.",
    achHard: "Sabiduría", achHardD: "Gana una partida difícil.",
    achWins10: "Incansable", achWins10D: "Llega a la meta 10 veces.",
    achWins50: "Leyenda", achWins50D: "Llega a la meta 50 veces.",
    achStreak7: "Una semana entera", achStreak7D: "Juega 7 días seguidos.",
    achFree5: "Explorador", achFree5D: "Termina 5 partidas libres.",
    player: "Jugador", tabProgress: "Progreso",
    levelN: "Nivel {n}", xpTotal: "{n} XP", xpNext: "{n} XP · faltan {m} para subir",
    statStreak: "días seguidos", modeTitle: "Modo de juego", bestStreak: "mejor racha de días",
    tabHistory: "Historial", statWins: "llegadas", statAchs: "logros",
    statRaces: "partidas", recordHint: "Tu récord en esta dificultad: {v}", historyEmpty: "Aún no has jugado ninguna partida.",
    howTo: "Cómo se juega", step1: "Te damos un artículo de salida y uno de llegada.", step2: "Avanza pulsando los enlaces de cada artículo: no hay buscador.",
    step3: "Llega a la meta en el menor tiempo o con los menos saltos posibles.", rank1: "Curioso", rank2: "Lector",
    rank3: "Navegante", rank4: "Rastreador", rank5: "Erudito",
    rank6: "Enciclopedista",
  },
  en: {
    tagline: "Get from one Wikipedia article to another using only its links.",
    modeTimed: "Against the clock", modeTimedDesc: "Get there as fast as you can.",
    modeHops: "Fewest hops", modeHopsDesc: "Get there in as few clicks as possible.",
    modeFree: "Free game", modeFreeDesc: "You choose the start and the finish.",
    diff1: "Easy", diff2: "Medium", diff3: "Hard",
    from: "Start", to: "Finish", fromPh: "Start article…", toPh: "Finish article…",
    start: "Start", preparing: "Getting the game ready…",
    noWiki: "Wiki Links needs Wikipedia downloaded in your language.",
    noPair: "There aren't enough articles of this difficulty in your Wikipedia. Try another one.",
    pickBoth: "Choose the start and the finish article.", samePick: "The start and the finish must be different articles.",
    notFound: "“{t}” isn't in your Wikipedia.",
    ambiguous: "“{t}” is a disambiguation page: choose a more specific article from the list.",
    rules: "Only the article's links count: there's no search. “Back” counts as a hop.",
    hops: "Hops", backTip: "Go back to the previous article (counts as a hop)",
    target: "See finish", targetTip: "Summary of the article you have to reach",
    find: "Find", findTip: "Find in this article (Ctrl+F)", findPh: "Find in this article…", findNone: "No results",
    giveUp: "Give up", giveUpTitle: "Give up?", giveUpMsg: "This game won't count towards your records.",
    giveUpYes: "Give up", 
    onlyArticles: "In Wiki Links only links to other articles count.",
    win: "You made it!", lost: "Game abandoned", yourPath: "Your path",
    newRecord: "New record!", again: "Another game", rematch: "Replay this game",
    readTarget: "Read “{t}”", 
    records: "Records",
    unlocked: "Achievement unlocked!", 
    resetBtn: "Reset progress", resetTitle: "Reset your Wiki Links progress?", resetMsg: "Your level, XP, records, achievements and game history will be deleted. This can't be undone.", resetDone: "Wiki Links progress reset.",
    achFirst: "First finish", achFirstD: "Finish your first game.",
    achHops3: "Sharpshooter", achHops3D: "Finish in 3 hops or fewer.",
    achFast60: "Lightning", achFast60D: "Win a game against the clock in under 1 minute.",
    achHard: "Wisdom", achHardD: "Win a hard game.",
    achWins10: "Tireless", achWins10D: "Reach the finish 10 times.",
    achWins50: "Legend", achWins50D: "Reach the finish 50 times.",
    achStreak7: "A whole week", achStreak7D: "Play 7 days in a row.",
    achFree5: "Explorer", achFree5D: "Finish 5 free games.",
    player: "Player", tabProgress: "Progress",
    levelN: "Level {n}", xpTotal: "{n} XP", xpNext: "{n} XP · {m} to next level",
    statStreak: "day streak", modeTitle: "Game mode", bestStreak: "best day streak",
    tabHistory: "History", statWins: "finishes", statAchs: "achievements",
    statRaces: "games", recordHint: "Your record at this difficulty: {v}", historyEmpty: "You haven't played any games yet.",
    howTo: "How to play", step1: "You get a start article and a finish article.", step2: "Move on by clicking the links in each article: there's no search.",
    step3: "Reach the finish in the shortest time or with the fewest hops.", rank1: "Curious", rank2: "Reader",
    rank3: "Navigator", rank4: "Tracker", rank5: "Scholar",
    rank6: "Encyclopedist",
  },
  fr: {
    tagline: "Allez d’un article de Wikipédia à un autre en n’utilisant que ses liens.",
    modeTimed: "Contre-la-montre", modeTimedDesc: "Arrivez le plus vite possible.",
    modeHops: "Moins de sauts", modeHopsDesc: "Arrivez en un minimum de clics.",
    modeFree: "Partie libre", modeFreeDesc: "Vous choisissez le départ et l’arrivée.",
    diff1: "Facile", diff2: "Moyen", diff3: "Difficile",
    from: "Départ", to: "Arrivée", fromPh: "Article de départ…", toPh: "Article d’arrivée…",
    start: "Commencer", preparing: "Préparation de la partie…",
    noWiki: "Wiki Links a besoin de Wikipédia téléchargée dans votre langue.",
    noPair: "Pas assez d’articles de cette difficulté dans votre Wikipédia. Essayez-en une autre.",
    pickBoth: "Choisissez l’article de départ et celui d’arrivée.", samePick: "Le départ et l’arrivée doivent être deux articles différents.",
    notFound: "« {t} » n’est pas dans votre Wikipédia.",
    ambiguous: "« {t} » est une page d’homonymie : choisissez un article plus précis dans la liste.",
    rules: "Seuls les liens de l’article comptent : pas de recherche. « Retour » compte comme un saut.",
    hops: "Sauts", backTip: "Revenir à l’article précédent (compte comme un saut)",
    target: "Voir l’arrivée", targetTip: "Résumé de l’article à atteindre",
    find: "Chercher", findTip: "Chercher dans cet article (Ctrl+F)", findPh: "Chercher dans cet article…", findNone: "Aucun résultat",
    giveUp: "Abandonner", giveUpTitle: "Abandonner ?", giveUpMsg: "Cette partie ne comptera pas pour vos records.",
    giveUpYes: "Abandonner", 
    onlyArticles: "Dans Wiki Links, seuls les liens vers d’autres articles comptent.",
    win: "Vous êtes arrivé !", lost: "Partie abandonnée", yourPath: "Votre chemin",
    newRecord: "Nouveau record !", again: "Une autre partie", rematch: "Rejouer cette partie",
    readTarget: "Lire « {t} »", 
    records: "Records",
    unlocked: "Succès débloqué !", 
    resetBtn: "Effacer la progression", resetTitle: "Effacer votre progression Wiki Links ?", resetMsg: "Votre niveau, vos XP, records, succès et l’historique des parties seront supprimés. Action irréversible.", resetDone: "Progression Wiki Links effacée.",
    achFirst: "Première arrivée", achFirstD: "Terminez votre première partie.",
    achHops3: "Précision", achHops3D: "Arrivez en 3 sauts ou moins.",
    achFast60: "Éclair", achFast60D: "Gagnez un contre-la-montre en moins d’1 minute.",
    achHard: "Sagesse", achHardD: "Gagnez une partie difficile.",
    achWins10: "Infatigable", achWins10D: "Atteignez l’arrivée 10 fois.",
    achWins50: "Légende", achWins50D: "Atteignez l’arrivée 50 fois.",
    achStreak7: "Toute une semaine", achStreak7D: "Jouez 7 jours d’affilée.",
    achFree5: "Explorateur", achFree5D: "Terminez 5 parties libres.",
    player: "Joueur", tabProgress: "Progrès",
    levelN: "Niveau {n}", xpTotal: "{n} XP", xpNext: "{n} XP · encore {m} pour monter",
    statStreak: "jours d'affilée", modeTitle: "Mode de jeu", bestStreak: "meilleure série de jours",
    tabHistory: "Historique", statWins: "arrivées", statAchs: "succès",
    statRaces: "parties", recordHint: "Votre record dans cette difficulté : {v}", historyEmpty: "Vous n’avez encore joué aucune partie.",
    howTo: "Comment jouer", step1: "Vous recevez un article de départ et un article d’arrivée.", step2: "Avancez en cliquant sur les liens de chaque article : pas de recherche.",
    step3: "Atteignez l’arrivée le plus vite possible ou en un minimum de sauts.", rank1: "Curieux", rank2: "Lecteur",
    rank3: "Navigateur", rank4: "Pisteur", rank5: "Érudit",
    rank6: "Encyclopédiste",
  },
  pt: {
    tagline: "Chegue de um artigo da Wikipédia a outro usando só as suas ligações.",
    modeTimed: "Contrarrelógio", modeTimedDesc: "Chegue o mais depressa possível.",
    modeHops: "Menos saltos", modeHopsDesc: "Chegue com o menor número de cliques.",
    modeFree: "Jogo livre", modeFreeDesc: "Escolhe o artigo de partida e o de chegada.",
    diff1: "Fácil", diff2: "Médio", diff3: "Difícil",
    from: "Partida", to: "Chegada", fromPh: "Artigo de partida…", toPh: "Artigo de chegada…",
    start: "Começar", preparing: "A preparar o jogo…",
    noWiki: "O Wiki Links precisa da Wikipédia transferida no seu idioma.",
    noPair: "Não há artigos suficientes desta dificuldade na sua Wikipédia. Experimente outra.",
    pickBoth: "Escolha o artigo de partida e o de chegada.", samePick: "A partida e a chegada têm de ser artigos diferentes.",
    notFound: "«{t}» não está na sua Wikipédia.",
    ambiguous: "«{t}» é uma página de desambiguação: escolha um artigo mais concreto da lista.",
    rules: "Só valem as ligações do artigo: não há pesquisa. «Voltar» conta como um salto.",
    hops: "Saltos", backTip: "Voltar ao artigo anterior (conta como um salto)",
    target: "Ver chegada", targetTip: "Resumo do artigo a que tem de chegar",
    find: "Procurar", findTip: "Procurar neste artigo (Ctrl+F)", findPh: "Procurar neste artigo…", findNone: "Sem resultados",
    giveUp: "Desistir", giveUpTitle: "Desistir?", giveUpMsg: "Este jogo não contará para os seus recordes.",
    giveUpYes: "Desistir", 
    onlyArticles: "No Wiki Links só contam as ligações a outros artigos.",
    win: "Chegou!", lost: "Jogo abandonado", yourPath: "O seu caminho",
    newRecord: "Novo recorde!", again: "Outro jogo", rematch: "Repetir este jogo",
    readTarget: "Ler «{t}»", 
    records: "Recordes",
    unlocked: "Conquista desbloqueada!", 
    resetBtn: "Apagar progresso", resetTitle: "Apagar o seu progresso no Wiki Links?", resetMsg: "O seu nível, XP, recordes, conquistas e histórico de jogos serão apagados. Não é possível desfazer.", resetDone: "Progresso do Wiki Links apagado.",
    achFirst: "Primeira chegada", achFirstD: "Termine o seu primeiro jogo.",
    achHops3: "Pontaria", achHops3D: "Chegue em 3 saltos ou menos.",
    achFast60: "Relâmpago", achFast60D: "Ganhe um contrarrelógio em menos de 1 minuto.",
    achHard: "Sabedoria", achHardD: "Ganhe um jogo difícil.",
    achWins10: "Incansável", achWins10D: "Chegue à meta 10 vezes.",
    achWins50: "Lenda", achWins50D: "Chegue à meta 50 vezes.",
    achStreak7: "Uma semana inteira", achStreak7D: "Jogue 7 dias seguidos.",
    achFree5: "Explorador", achFree5D: "Termine 5 jogos livres.",
    player: "Jogador", tabProgress: "Progresso",
    levelN: "Nível {n}", xpTotal: "{n} XP", xpNext: "{n} XP · faltam {m} para subir",
    statStreak: "dias seguidos", modeTitle: "Modo de jogo", bestStreak: "melhor sequência de dias",
    tabHistory: "Histórico", statWins: "chegadas", statAchs: "conquistas",
    statRaces: "jogos", recordHint: "O seu recorde nesta dificuldade: {v}", historyEmpty: "Ainda não jogou nenhum jogo.",
    howTo: "Como se joga", step1: "Recebe um artigo de partida e um de chegada.", step2: "Avance clicando nas ligações de cada artigo: não há pesquisa.",
    step3: "Chegue à meta no menor tempo ou com o menor número de saltos.", rank1: "Curioso", rank2: "Leitor",
    rank3: "Navegador", rank4: "Rastreador", rank5: "Erudito",
    rank6: "Enciclopedista",
  },
  it: {
    tagline: "Arriva da un articolo di Wikipedia a un altro usando solo i suoi collegamenti.",
    modeTimed: "Contro il tempo", modeTimedDesc: "Arriva il prima possibile.",
    modeHops: "Meno salti", modeHopsDesc: "Arriva con il minor numero di clic.",
    modeFree: "Partita libera", modeFreeDesc: "Scegli tu partenza e arrivo.",
    diff1: "Facile", diff2: "Media", diff3: "Difficile",
    from: "Partenza", to: "Arrivo", fromPh: "Articolo di partenza…", toPh: "Articolo di arrivo…",
    start: "Inizia", preparing: "Preparazione della partita…",
    noWiki: "Wiki Links ha bisogno di Wikipedia scaricata nella tua lingua.",
    noPair: "Non ci sono abbastanza articoli di questa difficoltà nella tua Wikipedia. Provane un’altra.",
    pickBoth: "Scegli l’articolo di partenza e quello di arrivo.", samePick: "Partenza e arrivo devono essere articoli diversi.",
    notFound: "«{t}» non è nella tua Wikipedia.",
    ambiguous: "«{t}» è una pagina di disambiguazione: scegli un articolo più preciso dall’elenco.",
    rules: "Valgono solo i collegamenti dell’articolo: niente ricerca. «Indietro» conta come un salto.",
    hops: "Salti", backTip: "Torna all’articolo precedente (conta come un salto)",
    target: "Vedi arrivo", targetTip: "Riassunto dell’articolo da raggiungere",
    find: "Cerca", findTip: "Cerca in questo articolo (Ctrl+F)", findPh: "Cerca in questo articolo…", findNone: "Nessun risultato",
    giveUp: "Arrenditi", giveUpTitle: "Arrendersi?", giveUpMsg: "Questa partita non conterà per i tuoi record.",
    giveUpYes: "Mi arrendo", 
    onlyArticles: "In Wiki Links contano solo i collegamenti ad altri articoli.",
    win: "Sei arrivato!", lost: "Partita abbandonata", yourPath: "Il tuo percorso",
    newRecord: "Nuovo record!", again: "Un’altra partita", rematch: "Ripeti questa partita",
    readTarget: "Leggi «{t}»", 
    records: "Record",
    unlocked: "Traguardo sbloccato!", 
    resetBtn: "Cancella progressi", resetTitle: "Cancellare i tuoi progressi in Wiki Links?", resetMsg: "Livello, XP, record, traguardi e cronologia delle partite verranno eliminati. Non si può annullare.", resetDone: "Progressi di Wiki Links cancellati.",
    achFirst: "Primo arrivo", achFirstD: "Finisci la tua prima partita.",
    achHops3: "Mira", achHops3D: "Arriva in 3 salti o meno.",
    achFast60: "Fulmine", achFast60D: "Vinci una partita contro il tempo in meno di 1 minuto.",
    achHard: "Saggezza", achHardD: "Vinci una partita difficile.",
    achWins10: "Instancabile", achWins10D: "Raggiungi l’arrivo 10 volte.",
    achWins50: "Leggenda", achWins50D: "Raggiungi l’arrivo 50 volte.",
    achStreak7: "Una settimana intera", achStreak7D: "Gioca 7 giorni di fila.",
    achFree5: "Esploratore", achFree5D: "Finisci 5 partite libere.",
    player: "Giocatore", tabProgress: "Progressi",
    levelN: "Livello {n}", xpTotal: "{n} XP", xpNext: "{n} XP · mancano {m} per salire",
    statStreak: "giorni di fila", modeTitle: "Modalità di gioco", bestStreak: "miglior serie di giorni",
    tabHistory: "Cronologia", statWins: "arrivi", statAchs: "traguardi",
    statRaces: "partite", recordHint: "Il tuo record a questa difficoltà: {v}", historyEmpty: "Non hai ancora giocato nessuna partita.",
    howTo: "Come si gioca", step1: "Ricevi un articolo di partenza e uno di arrivo.", step2: "Avanza cliccando sui collegamenti di ogni articolo: niente ricerca.",
    step3: "Raggiungi l’arrivo nel minor tempo o con meno salti possibile.", rank1: "Curioso", rank2: "Lettore",
    rank3: "Navigatore", rank4: "Segugio", rank5: "Erudito",
    rank6: "Enciclopedista",
  },
  de: {
    tagline: "Komm nur über Links von einem Wikipedia-Artikel zu einem anderen.",
    modeTimed: "Gegen die Uhr", modeTimedDesc: "Komm so schnell wie möglich ans Ziel.",
    modeHops: "Wenigste Sprünge", modeHopsDesc: "Komm mit so wenigen Klicks wie möglich ans Ziel.",
    modeFree: "Freies Spiel", modeFreeDesc: "Du wählst Start und Ziel.",
    diff1: "Leicht", diff2: "Mittel", diff3: "Schwer",
    from: "Start", to: "Ziel", fromPh: "Startartikel…", toPh: "Zielartikel…",
    start: "Los", preparing: "Runde wird vorbereitet…",
    noWiki: "Wiki Links braucht die heruntergeladene Wikipedia in deiner Sprache.",
    noPair: "In deiner Wikipedia gibt es nicht genug Artikel dieser Schwierigkeit. Versuch eine andere.",
    pickBoth: "Wähle Start- und Zielartikel.", samePick: "Start und Ziel müssen verschiedene Artikel sein.",
    notFound: "„{t}“ ist nicht in deiner Wikipedia.",
    ambiguous: "„{t}“ ist eine Begriffsklärungsseite: Wähle einen genaueren Artikel aus der Liste.",
    rules: "Nur die Links des Artikels zählen: keine Suche. „Zurück“ zählt als Sprung.",
    hops: "Sprünge", backTip: "Zurück zum vorigen Artikel (zählt als Sprung)",
    target: "Ziel ansehen", targetTip: "Zusammenfassung des Zielartikels",
    find: "Suchen", findTip: "In diesem Artikel suchen (Strg+F)", findPh: "In diesem Artikel suchen…", findNone: "Keine Treffer",
    giveUp: "Aufgeben", giveUpTitle: "Aufgeben?", giveUpMsg: "Diese Runde zählt nicht für deine Rekorde.",
    giveUpYes: "Aufgeben", 
    onlyArticles: "Bei Wiki Links zählen nur Links zu anderen Artikeln.",
    win: "Geschafft!", lost: "Runde abgebrochen", yourPath: "Dein Weg",
    newRecord: "Neuer Rekord!", again: "Noch eine Runde", rematch: "Diese Runde wiederholen",
    readTarget: "„{t}“ lesen", 
    records: "Rekorde",
    unlocked: "Erfolg freigeschaltet!", 
    resetBtn: "Fortschritt löschen", resetTitle: "Fortschritt in Wiki Links löschen?", resetMsg: "Stufe, XP, Rekorde, Erfolge und Rundenverlauf werden gelöscht. Das kann nicht rückgängig gemacht werden.", resetDone: "Fortschritt in Wiki Links gelöscht.",
    achFirst: "Erstes Ziel", achFirstD: "Beende deine erste Runde.",
    achHops3: "Treffsicher", achHops3D: "Komm in 3 Sprüngen oder weniger ans Ziel.",
    achFast60: "Blitz", achFast60D: "Gewinne eine Runde gegen die Uhr in unter 1 Minute.",
    achHard: "Weisheit", achHardD: "Gewinne eine schwere Runde.",
    achWins10: "Unermüdlich", achWins10D: "Erreiche das Ziel 10-mal.",
    achWins50: "Legende", achWins50D: "Erreiche das Ziel 50-mal.",
    achStreak7: "Eine ganze Woche", achStreak7D: "Spiele 7 Tage hintereinander.",
    achFree5: "Entdecker", achFree5D: "Beende 5 freie Spiele.",
    player: "Spieler", tabProgress: "Fortschritt",
    levelN: "Stufe {n}", xpTotal: "{n} XP", xpNext: "{n} XP · noch {m} bis zur nächsten Stufe",
    statStreak: "Tage in Folge", modeTitle: "Spielmodus", bestStreak: "längste Tagesserie",
    tabHistory: "Verlauf", statWins: "Zieleinläufe", statAchs: "Erfolge",
    statRaces: "Runden", recordHint: "Dein Rekord in dieser Schwierigkeit: {v}", historyEmpty: "Du hast noch keine Runde gespielt.",
    howTo: "So wird gespielt", step1: "Du bekommst einen Start- und einen Zielartikel.", step2: "Klick dich über die Links jedes Artikels weiter: Es gibt keine Suche.",
    step3: "Erreiche das Ziel in kürzester Zeit oder mit möglichst wenigen Sprüngen.", rank1: "Wissbegieriger", rank2: "Leser",
    rank3: "Navigator", rank4: "Spurensucher", rank5: "Gelehrter",
    rank6: "Enzyklopädist",
  },
  zh: {
    tagline: "只用文章里的链接，从一篇维基百科文章跳到另一篇。",
    modeTimed: "计时赛", modeTimedDesc: "尽快到达。",
    modeHops: "最少跳转", modeHopsDesc: "用尽量少的点击到达。",
    modeFree: "自由模式", modeFreeDesc: "由你选择起点和终点。",
    diff1: "简单", diff2: "中等", diff3: "困难",
    from: "起点", to: "终点", fromPh: "起点文章…", toPh: "终点文章…",
    start: "开始", preparing: "正在准备对局…",
    noWiki: "Wiki Links 需要下载你所用语言的维基百科。",
    noPair: "你的维基百科中这个难度的文章不够。请换一个难度。",
    pickBoth: "请选择起点文章和终点文章。", samePick: "起点和终点必须是不同的文章。",
    notFound: "你的维基百科中没有“{t}”。",
    ambiguous: "“{t}”是消歧义页：请从列表中选择更具体的文章。",
    rules: "只能使用文章里的链接，不能搜索。“返回”算一次跳转。",
    hops: "跳转", backTip: "回到上一篇文章（算一次跳转）",
    target: "查看终点", targetTip: "你要到达的文章的摘要",
    find: "查找", findTip: "在本文中查找（Ctrl+F）", findPh: "在本文中查找…", findNone: "没有结果",
    giveUp: "放弃", giveUpTitle: "要放弃吗？", giveUpMsg: "这场对局不会计入你的纪录。",
    giveUpYes: "放弃", 
    onlyArticles: "在 Wiki Links 中，只有指向其他文章的链接才算数。",
    win: "你到达了！", lost: "对局已放弃", yourPath: "你的路线",
    newRecord: "新纪录！", again: "再来一场", rematch: "重玩这场对局",
    readTarget: "阅读“{t}”", 
    records: "纪录",
    unlocked: "获得成就！", 
    resetBtn: "清除进度", resetTitle: "清除你的 Wiki Links 进度？", resetMsg: "你的等级、XP、纪录、成就和对局记录都将被删除。此操作无法撤销。", resetDone: "已清除 Wiki Links 进度。",
    achFirst: "首次到达", achFirstD: "完成你的第一场对局。",
    achHops3: "神准", achHops3D: "在 3 次跳转以内到达。",
    achFast60: "闪电", achFast60D: "在 1 分钟内赢得一场计时赛。",
    achHard: "智慧", achHardD: "赢得一场困难对局。",
    achWins10: "坚持不懈", achWins10D: "到达终点 10 次。",
    achWins50: "传奇", achWins50D: "到达终点 50 次。",
    achStreak7: "整整一周", achStreak7D: "连续 7 天游玩。",
    achFree5: "探险家", achFree5D: "完成 5 场自由模式。",
    player: "玩家", tabProgress: "进度",
    levelN: "第 {n} 级", xpTotal: "{n} 经验", xpNext: "{n} 经验 · 距升级还差 {m}",
    statStreak: "连续天数", modeTitle: "游戏模式", bestStreak: "最长连续天数",
    tabHistory: "历史", statWins: "到达次数", statAchs: "成就",
    statRaces: "对局场次", recordHint: "你在这个难度的纪录：{v}", historyEmpty: "你还没有进行过对局。",
    howTo: "玩法", step1: "你会得到一篇起点文章和一篇终点文章。", step2: "点击每篇文章里的链接前进：不能搜索。",
    step3: "用最短的时间或最少的跳转到达终点。", rank1: "好奇者", rank2: "读者",
    rank3: "领航员", rank4: "追踪者", rank5: "学者",
    rank6: "百科全书家",
  },
  hi: {
    tagline: "सिर्फ़ लेख के लिंक से विकिपीडिया के एक लेख से दूसरे तक पहुँचें।",
    modeTimed: "समय के विरुद्ध", modeTimedDesc: "जितनी जल्दी हो सके पहुँचें।",
    modeHops: "सबसे कम छलाँग", modeHopsDesc: "जितने कम क्लिक में हो सके पहुँचें।",
    modeFree: "मुक्त खेल", modeFreeDesc: "शुरुआत और मंज़िल आप चुनें।",
    diff1: "आसान", diff2: "मध्यम", diff3: "कठिन",
    from: "शुरुआत", to: "मंज़िल", fromPh: "शुरुआती लेख…", toPh: "मंज़िल लेख…",
    start: "शुरू करें", preparing: "खेल तैयार हो रहा है…",
    noWiki: "Wiki Links के लिए आपकी भाषा का विकिपीडिया डाउनलोड होना चाहिए।",
    noPair: "आपके विकिपीडिया में इस कठिनाई के पर्याप्त लेख नहीं हैं। कोई दूसरी चुनें।",
    pickBoth: "शुरुआती लेख और मंज़िल लेख चुनें।", samePick: "शुरुआत और मंज़िल अलग-अलग लेख होने चाहिए।",
    notFound: "आपके विकिपीडिया में «{t}» नहीं है।",
    ambiguous: "«{t}» एक बहुविकल्पी पृष्ठ है: सूची से कोई अधिक विशिष्ट लेख चुनें।",
    rules: "सिर्फ़ लेख के लिंक मान्य हैं: खोज नहीं। «पीछे» एक छलाँग गिना जाता है।",
    hops: "छलाँग", backTip: "पिछले लेख पर लौटें (एक छलाँग गिना जाता है)",
    target: "मंज़िल देखें", targetTip: "जिस लेख तक पहुँचना है उसका सारांश",
    find: "खोजें", findTip: "इस लेख में खोजें (Ctrl+F)", findPh: "इस लेख में खोजें…", findNone: "कोई परिणाम नहीं",
    giveUp: "हार मानें", giveUpTitle: "हार मान लें?", giveUpMsg: "यह खेल आपके रिकॉर्ड में नहीं गिना जाएगा।",
    giveUpYes: "हार मानता हूँ", 
    onlyArticles: "Wiki Links में सिर्फ़ दूसरे लेखों के लिंक गिने जाते हैं।",
    win: "आप पहुँच गए!", lost: "खेल छोड़ दिया गया", yourPath: "आपका रास्ता",
    newRecord: "नया रिकॉर्ड!", again: "एक और खेल", rematch: "यही खेल दोबारा",
    readTarget: "«{t}» पढ़ें", 
    records: "रिकॉर्ड",
    unlocked: "उपलब्धि मिली!", 
    resetBtn: "प्रगति मिटाएँ", resetTitle: "अपनी Wiki Links प्रगति मिटाएँ?", resetMsg: "आपका स्तर, XP, रिकॉर्ड, उपलब्धियाँ और खेलों का इतिहास मिट जाएगा। इसे पूर्ववत नहीं किया जा सकता।", resetDone: "Wiki Links प्रगति मिटा दी गई।",
    achFirst: "पहली मंज़िल", achFirstD: "अपना पहला खेल पूरा करें।",
    achHops3: "सटीक निशाना", achHops3D: "3 या कम छलाँग में पहुँचें।",
    achFast60: "बिजली", achFast60D: "1 मिनट से कम में समय के विरुद्ध खेल जीतें।",
    achHard: "ज्ञान", achHardD: "एक कठिन खेल जीतें।",
    achWins10: "अथक", achWins10D: "10 बार मंज़िल तक पहुँचें।",
    achWins50: "किंवदंती", achWins50D: "50 बार मंज़िल तक पहुँचें।",
    achStreak7: "पूरा एक सप्ताह", achStreak7D: "लगातार 7 दिन खेलें।",
    achFree5: "खोजी", achFree5D: "5 मुक्त खेल पूरे करें।",
    player: "खिलाड़ी", tabProgress: "प्रगति",
    levelN: "स्तर {n}", xpTotal: "{n} XP", xpNext: "{n} XP · अगले स्तर के लिए {m} बाकी",
    statStreak: "लगातार दिन", modeTitle: "खेल मोड", bestStreak: "सबसे लंबी दिन-लड़ी",
    tabHistory: "इतिहास", statWins: "पहुँच", statAchs: "उपलब्धियाँ",
    statRaces: "खेल", recordHint: "इस कठिनाई में आपका रिकॉर्ड: {v}", historyEmpty: "आपने अभी तक कोई खेल नहीं खेला है।",
    howTo: "कैसे खेलें", step1: "आपको एक शुरुआती लेख और एक मंज़िल लेख मिलता है।", step2: "हर लेख के लिंक पर क्लिक करके आगे बढ़ें: खोज नहीं है।",
    step3: "सबसे कम समय में या सबसे कम छलाँग में मंज़िल तक पहुँचें।", rank1: "जिज्ञासु", rank2: "पाठक",
    rank3: "नाविक", rank4: "पथिक", rank5: "विद्वान",
    rank6: "विश्वकोशकार",
  },
  ar: {
    tagline: "انتقل من مقالة في ويكيبيديا إلى أخرى باستخدام روابطها فقط.",
    modeTimed: "ضد الساعة", modeTimedDesc: "اصل بأسرع ما يمكن.",
    modeHops: "أقل قفزات", modeHopsDesc: "اصل بأقل عدد ممكن من النقرات.",
    modeFree: "لعبة حرة", modeFreeDesc: "أنت تختار البداية والنهاية.",
    diff1: "سهل", diff2: "متوسط", diff3: "صعب",
    from: "البداية", to: "النهاية", fromPh: "مقالة البداية…", toPh: "مقالة النهاية…",
    start: "ابدأ", preparing: "جارٍ تجهيز الجولة…",
    noWiki: "يحتاج Wiki Links إلى ويكيبيديا منزّلة بلغتك.",
    noPair: "لا توجد مقالات كافية بهذه الصعوبة في ويكيبيديا لديك. جرّب صعوبة أخرى.",
    pickBoth: "اختر مقالة البداية ومقالة النهاية.", samePick: "يجب أن تكون البداية والنهاية مقالتين مختلفتين.",
    notFound: "«{t}» غير موجودة في ويكيبيديا لديك.",
    ambiguous: "«{t}» صفحة توضيح: اختر مقالة أكثر تحديدًا من القائمة.",
    rules: "تُحتسب روابط المقالة فقط: لا يوجد بحث. «رجوع» تُحتسب قفزة.",
    hops: "القفزات", backTip: "العودة إلى المقالة السابقة (تُحتسب قفزة)",
    target: "عرض النهاية", targetTip: "ملخص المقالة التي عليك الوصول إليها",
    find: "بحث", findTip: "البحث في هذه المقالة (Ctrl+F)", findPh: "ابحث في هذه المقالة…", findNone: "لا نتائج",
    giveUp: "استسلام", giveUpTitle: "هل تستسلم؟", giveUpMsg: "لن تُحتسب هذه الجولة في أرقامك القياسية.",
    giveUpYes: "أستسلم", 
    onlyArticles: "في Wiki Links تُحتسب الروابط إلى مقالات أخرى فقط.",
    win: "لقد وصلت!", lost: "تم التخلي عن الجولة", yourPath: "طريقك",
    newRecord: "رقم قياسي جديد!", again: "جولة أخرى", rematch: "إعادة هذه الجولة",
    readTarget: "قراءة «{t}»", 
    records: "الأرقام القياسية",
    unlocked: "حصلت على إنجاز!", 
    resetBtn: "مسح التقدم", resetTitle: "مسح تقدمك في Wiki Links؟", resetMsg: "سيُحذف مستواك ونقاط XP والأرقام القياسية والإنجازات وسجل الجولات. لا يمكن التراجع عن ذلك.", resetDone: "تم مسح تقدم Wiki Links.",
    achFirst: "أول وصول", achFirstD: "أنهِ جولتك الأولى.",
    achHops3: "دقة التصويب", achHops3D: "اصل في 3 قفزات أو أقل.",
    achFast60: "البرق", achFast60D: "اربح جولة ضد الساعة في أقل من دقيقة.",
    achHard: "الحكمة", achHardD: "اربح جولة صعبة.",
    achWins10: "مثابر", achWins10D: "اصل إلى النهاية 10 مرات.",
    achWins50: "أسطورة", achWins50D: "اصل إلى النهاية 50 مرة.",
    achStreak7: "أسبوع كامل", achStreak7D: "العب 7 أيام متتالية.",
    achFree5: "مستكشف", achFree5D: "أنهِ 5 ألعاب حرة.",
    player: "اللاعب", tabProgress: "التقدم",
    levelN: "المستوى {n}", xpTotal: "{n} نقطة خبرة", xpNext: "{n} نقطة خبرة · بقي {m} للمستوى التالي",
    statStreak: "أيام متتالية", modeTitle: "نمط اللعب", bestStreak: "أطول سلسلة أيام",
    tabHistory: "السجل", statWins: "مرات الوصول", statAchs: "الإنجازات",
    statRaces: "الجولات", recordHint: "رقمك القياسي في هذه الصعوبة: {v}", historyEmpty: "لم تخض أي جولة بعد.",
    howTo: "طريقة اللعب", step1: "تحصل على مقالة بداية ومقالة نهاية.", step2: "تقدّم بالنقر على روابط كل مقالة: لا يوجد بحث.",
    step3: "اصل إلى النهاية في أقصر وقت أو بأقل عدد من القفزات.", rank1: "فضولي", rank2: "قارئ",
    rank3: "ملّاح", rank4: "متتبّع", rank5: "عالِم",
    rank6: "موسوعي",
  },
  ru: {
    tagline: "Доберитесь от одной статьи Википедии до другой только по её ссылкам.",
    modeTimed: "На время", modeTimedDesc: "Доберитесь как можно быстрее.",
    modeHops: "Меньше переходов", modeHopsDesc: "Доберитесь за минимум кликов.",
    modeFree: "Свободная игра", modeFreeDesc: "Старт и финиш выбираете вы.",
    diff1: "Лёгкая", diff2: "Средняя", diff3: "Сложная",
    from: "Старт", to: "Финиш", fromPh: "Стартовая статья…", toPh: "Финишная статья…",
    start: "Начать", preparing: "Готовим партию…",
    noWiki: "Для Wiki Links нужна загруженная Википедия на вашем языке.",
    noPair: "В вашей Википедии недостаточно статей этой сложности. Попробуйте другую.",
    pickBoth: "Выберите стартовую и финишную статью.", samePick: "Старт и финиш должны быть разными статьями.",
    notFound: "Статьи «{t}» нет в вашей Википедии.",
    ambiguous: "«{t}» — страница значений: выберите из списка более конкретную статью.",
    rules: "Считаются только ссылки статьи: поиска нет. «Назад» считается переходом.",
    hops: "Переходы", backTip: "Вернуться к предыдущей статье (считается переходом)",
    target: "Финиш", targetTip: "Краткое содержание статьи, до которой нужно добраться",
    find: "Найти", findTip: "Найти в этой статье (Ctrl+F)", findPh: "Найти в этой статье…", findNone: "Ничего не найдено",
    giveUp: "Сдаться", giveUpTitle: "Сдаться?", giveUpMsg: "Эта партия не попадёт в ваши рекорды.",
    giveUpYes: "Сдаюсь", 
    onlyArticles: "В Wiki Links считаются только ссылки на другие статьи.",
    win: "Вы добрались!", lost: "Партия прервана", yourPath: "Ваш путь",
    newRecord: "Новый рекорд!", again: "Ещё партия", rematch: "Повторить эту партию",
    readTarget: "Читать «{t}»", 
    records: "Рекорды",
    unlocked: "Достижение получено!", 
    resetBtn: "Сбросить прогресс", resetTitle: "Сбросить прогресс в Wiki Links?", resetMsg: "Уровень, XP, рекорды, достижения и история партий будут удалены. Это нельзя отменить.", resetDone: "Прогресс Wiki Links сброшен.",
    achFirst: "Первый финиш", achFirstD: "Завершите первую партию.",
    achHops3: "Снайпер", achHops3D: "Доберитесь за 3 перехода или меньше.",
    achFast60: "Молния", achFast60D: "Выиграйте партию на время меньше чем за минуту.",
    achHard: "Мудрость", achHardD: "Выиграйте сложную партию.",
    achWins10: "Неутомимый", achWins10D: "Доберитесь до финиша 10 раз.",
    achWins50: "Легенда", achWins50D: "Доберитесь до финиша 50 раз.",
    achStreak7: "Целая неделя", achStreak7D: "Играйте 7 дней подряд.",
    achFree5: "Исследователь", achFree5D: "Завершите 5 свободных игр.",
    player: "Игрок", tabProgress: "Прогресс",
    levelN: "Уровень {n}", xpTotal: "{n} XP", xpNext: "{n} XP · до следующего уровня {m}",
    statStreak: "дней подряд", modeTitle: "Режим игры", bestStreak: "самая длинная серия дней",
    tabHistory: "История", statWins: "финиши", statAchs: "достижения",
    statRaces: "партии", recordHint: "Ваш рекорд на этой сложности: {v}", historyEmpty: "Вы ещё не сыграли ни одной партии.",
    howTo: "Как играть", step1: "Вы получаете стартовую и финишную статью.", step2: "Переходите по ссылкам в каждой статье: поиска нет.",
    step3: "Доберитесь до финиша за минимальное время или за минимум переходов.", rank1: "Любопытный", rank2: "Читатель",
    rank3: "Штурман", rank4: "Следопыт", rank5: "Эрудит",
    rank6: "Энциклопедист",
  },
};
if (window.oflCommonFill) oflCommonFill(WR_I18N, {"difficulty": "difficulty", "time": "time", "back": "back", "keepPlaying": "keep_going", "exit": "exit", "achievements": "achievements", "close": "close", "tabPlay": "play"});   // i18n-common.js

function _wrLangUI() { const l = String((typeof state !== "undefined" && state.lang) || "en").slice(0, 2); return WR_I18N[l] ? l : "en"; }
function wrT(k, p) {
  const s = (WR_I18N[_wrLangUI()] || {})[k] ?? WR_I18N.en[k] ?? k;
  return p ? s.replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? String(p[x]) : "")) : s;
}
function _wrEsc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function _wrIcon(name) { return `<svg class="lucide-icon i-${name}" aria-hidden="true"><use href="#lucide-${name}"></use></svg>`; }
function _wrFmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// ── Progreso (mismo formato y niveles que Aprende: /api/learn/race/storage) ─
const WR_LEVEL_XP = [0, 150, 400, 750, 1200, 1800, 2600, 3600, 4800, 6300, 8000, 10000, 12500, 15500, 19000, 23000, 28000, 34000, 41000, 50000];
const WR_STORE_URL = () => `${BASE_URL}/api/learn/race/storage`;
let _wrStore = null;
let _wrSaveTimer = null;

function _wrFresh() {
  return { v: 2, xp: 0, cards: {}, days: {}, streak: { cur: 0, best: 0, last: "" },
           records: {}, ach: [], chal: {}, stats: { answers: 0, correct: 0 }, settings: {}, history: [] };
}
async function _wrLoadStore() {
  if (_wrStore) return _wrStore;
  try {
    const r = await fetch(WR_STORE_URL());
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const d = (j && j.data) || {};
    _wrStore = d.v === 2 ? Object.assign(_wrFresh(), d) : _wrFresh();
  } catch { _wrStore = _wrFresh(); _wrStore._loadFailed = true; }   // no se guarda encima del real
  return _wrStore;
}
function _wrSave() {
  clearTimeout(_wrSaveTimer);
  if (!_wrStore || _wrStore._loadFailed) return;
  _wrSaveTimer = setTimeout(() => {
    _wrSaveTimer = null;
    fetch(WR_STORE_URL(), { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: _wrStore }) }).catch(() => {});
  }, 300);
}
// Offlined cierra el panel al salir del addon: lo que quede por guardar se envía ya (keepalive)
window.addEventListener("pagehide", () => {
  if (!_wrSaveTimer || !_wrStore || _wrStore._loadFailed) return;
  clearTimeout(_wrSaveTimer); _wrSaveTimer = null;
  try { fetch(WR_STORE_URL(), { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: _wrStore }) }).catch(() => {}); } catch {}
});
function _wrDay(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function _wrLevel(xp) { let lv = 1; for (let i = 0; i < WR_LEVEL_XP.length; i++) if (xp >= WR_LEVEL_XP[i]) lv = i + 1; return lv; }
function _wrLevelPct(xp) {
  const lv = _wrLevel(xp);
  if (lv >= WR_LEVEL_XP.length) return 100;
  const a = WR_LEVEL_XP[lv - 1], b = WR_LEVEL_XP[lv];
  return Math.round((xp - a) / (b - a) * 100);
}
function _wrTouchStreak() {
  const S = _wrStore.streak, today = _wrDay();
  if (S.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.cur = S.last === _wrDay(y) ? S.cur + 1 : 1;
  S.last = today;
  S.best = Math.max(S.best || 0, S.cur);
}
function _wrStreakNow() {
  const S = _wrStore.streak, y = new Date(); y.setDate(y.getDate() - 1);
  return (S.last === _wrDay() || S.last === _wrDay(y)) ? S.cur : 0;
}

// Rangos (como en Aprende: cambian con el nivel)
const WR_RANKS = [{ from: 1, n: 1, icon: "🌱" }, { from: 4, n: 2, icon: "📖" }, { from: 7, n: 3, icon: "🧭" },
                  { from: 11, n: 4, icon: "🔎" }, { from: 15, n: 5, icon: "🎓" }, { from: 19, n: 6, icon: "👑" }];
function _wrRank(lv) { let r = WR_RANKS[0]; for (const x of WR_RANKS) if (lv >= x.from) r = x; return r; }
function _wrLevelNext(xp) { const lv = _wrLevel(xp); return lv >= WR_LEVEL_XP.length ? null : WR_LEVEL_XP[lv] - xp; }

const WR_ACHS = [
  { id: "first",    icon: "🏁", test: s => s.stats.correct >= 1 },
  { id: "hops3",    icon: "🎯", test: s => (s.stats.minHops || 99) <= 3 },
  { id: "fast60",   icon: "⚡", test: s => (s.stats.minTimed || 1e9) < 60 },
  { id: "hard",     icon: "🧠", test: s => (s.stats.hardWins || 0) >= 1 },
  { id: "wins10",   icon: "🏆", test: s => s.stats.correct >= 10 },
  { id: "wins50",   icon: "👑", test: s => s.stats.correct >= 50 },
  { id: "streak7",  icon: "🔥", test: s => (s.streak.best || 0) >= 7 },
  { id: "free5",    icon: "🧭", test: s => (s.stats.freeWins || 0) >= 5 },
];
const WR_ACH_KEY = { first: "achFirst", hops3: "achHops3", fast60: "achFast60", hard: "achHard",
                     wins10: "achWins10", wins50: "achWins50", streak7: "achStreak7", free5: "achFree5" };
function _wrCheckAchievements() {
  const got = new Set(_wrStore.ach), fresh = [];
  for (const a of WR_ACHS) if (!got.has(a.id) && a.test(_wrStore)) { got.add(a.id); fresh.push(a); }
  if (fresh.length) _wrStore.ach = [...got];
  return fresh;
}

// ── Estado de la partida ─────────────────────────────────────────────────
const WR = {
  lang: "en", zim: null, mode: "timed", diff: 1,
  free: { from: { value: "", path: "" }, to: { value: "", path: "" } },   // lo escrito en la partida libre
  start: null, target: null,      // {title, path}
  trail: [],                      // [{title, path}] — camino actual (Atrás quita el último)
  visited: [],                    // todos los artículos por los que se ha pasado, en orden
  hops: 0, t0: 0, timer: null, running: false, pending: null,
  tab: "play", busy: false, msg: null,  // panel lateral
  find: { marks: [], idx: -1 },
};

function _wrPrefix() { return `${KIWIX_ORIGIN}/content/${WR.zim}/`; }
function _wrEncodePath(p) { return String(p || "").split("/").map(encodeURIComponent).join("/"); }
function _wrNorm(s) { return String(s || "").replace(/_/g, " ").normalize("NFC").toLocaleLowerCase().trim(); }
function _wrUrl(path) { return _wrPrefix() + _wrEncodePath(path); }

function _wrWikiLang() {
  const z = (typeof state !== "undefined" && state.wiki && state.wiki.zimId) || "";
  const m = z.match(/^wikipedia_([a-z]{2,3})_/);
  const l = (m ? m[1] : String(state.lang || "en")).slice(0, 2);
  return WR_LANGS.includes(l) ? l : "en";
}

async function _wrResolve(titles) {
  const r = await fetch(`${BASE_URL}/api/wikirace/resolve`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lang: WR.lang, titles }),
  });
  const d = r.ok ? await r.json() : {};
  if (d.zim) WR.zim = d.zim;
  return d;
}

// Artículos de la lista (por dificultad) que existen en la Wikipedia
// descargada. Lo ya comprobado se recuerda por ZIM en el progreso.
function _wrKnown() {
  const S = _wrStore.settings;
  S.known = S.known || {};
  S.known[WR.zim] = S.known[WR.zim] || {};
  return S.known[WR.zim];
}
async function _wrPickArticles(pool, n, avoid) {
  const col = WR_LANGS.indexOf(WR.lang) + 2;
  const known = _wrKnown();
  const out = [];
  // Entrada de caché válida solo para el mismo título (si se corrige un título
  // en la lista, se vuelve a comprobar).
  const fresh = r => known[r[2]] && known[r[2]].q === r[col];
  // Sorteo entre TODOS los candidatos (los ya comprobados no tienen prioridad:
  // si no, los artículos nuevos de la lista no saldrían nunca); los que aún no
  // se han comprobado se comprueban por tandas al salir.
  const cands = shuffleWr(pool).filter(r => r[col] && !avoid.has(r[2]) && !(fresh(r) && !known[r[2]].ok));
  for (let i = 0; i < cands.length && out.length < n; i += 12) {
    const batch = cands.slice(i, i + 12);
    const unknown = batch.filter(r => !fresh(r));
    if (unknown.length) {
      const d = await _wrResolve(unknown.map(r => r[col]));
      (d.items || []).forEach((it, j) => {
        const r = unknown[j];
        known[r[2]] = it.ok ? { ok: true, title: it.title, path: it.path, q: r[col] } : { ok: false, q: r[col] };
      });
    }
    for (const r of batch) {
      const k = known[r[2]];
      if (k && k.ok && k.q === r[col] && out.length < n) out.push({ ok: true, title: k.title, path: k.path, cat: r[1], id: r[2] });
    }
  }
  _wrSave();
  return out;
}
function shuffleWr(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// "Baraja" por dificultad: una llegada (o salida) no se repite hasta que han
// salido todas las de esa dificultad; entonces se vuelve a barajar.
function _wrBag(kind, diff) {
  const S = _wrStore.settings;
  S.bag = S.bag || {};
  return (S.bag[kind + diff] = S.bag[kind + diff] || []);
}
async function _wrPickPair(diff) {
  const byD = d => WR_ARTICLES.filter(r => r[0] === d);
  const startPool = diff === 1 ? byD(1) : diff === 2 ? [...byD(1), ...byD(2)] : [...byD(2), ...byD(3)];
  const targetPool = byD(diff);
  const usedT = _wrBag("t", diff), usedS = _wrBag("s", diff);
  let targets = await _wrPickArticles(targetPool, 4, new Set(usedT));
  if (!targets.length && usedT.length) { usedT.length = 0; targets = await _wrPickArticles(targetPool, 4, new Set()); }
  if (!targets.length) return null;
  const target = targets[0];
  // Fácil: cualquier salida; medio y difícil: de otra categoría (más camino que recorrer)
  const startCands = startPool.filter(r => diff === 1 || r[1] !== target.cat);
  let starts = await _wrPickArticles(startCands, 3, new Set([target.id, ...usedS]));
  let start = starts.find(s => s.path !== target.path);
  if (!start && usedS.length) {
    usedS.length = 0;
    starts = await _wrPickArticles(startCands, 3, new Set([target.id]));
    start = starts.find(s => s.path !== target.path);
  }
  if (!start) return null;
  usedT.push(target.id); usedS.push(start.id);
  _wrSave();
  return { start, target };
}

// ── Capa: panel lateral + escenario ──────────────────────────────────────
// Misma estructura que Aprende Geografía y Aprende Astronomía: a la izquierda
// el jugador (avatar, nombre, rango, XP), sus cifras y los menús (Jugar,
// Progreso, Historial); durante la carrera, el panel muestra la ruta, los
// contadores, los botones y el camino. A la derecha, el juego.
function _wrOverlay() {
  let ov = document.getElementById("wikiRaceOverlay");
  if (ov) return ov;
  ov = document.createElement("div");
  ov.id = "wikiRaceOverlay";
  ov.className = "wr-overlay hidden";
  document.body.appendChild(ov);
  return ov;
}


const _wr$ = id => document.getElementById(id);

async function wrOpen() {
  const ov = _wrOverlay();
  ov.classList.remove("hidden");
  ov.innerHTML = `<div class="wr-center"><div class="wr-spinner"></div></div>`;
  await _wrLoadStore();
  WR.lang = _wrWikiLang();
  WR.zim = null;
  try { await _wrResolve([]); } catch {}
  const S = _wrStore.settings;
  WR.mode = S.lastMode || "timed";
  WR.diff = S.lastDiff || 1;
  WR.tab = "play";
  _wrBuildShell();
  _wrShowHome();
}

// Salir de la partida en curso: vuelve a la portada del juego
function wrClose() {
  _wrStopTimer();
  WR.running = false;
  WR.busy = false;
  document.removeEventListener("keydown", _wrOnKey, true);
  const ov = document.getElementById("wikiRaceOverlay");
  _wrBusy(false);
  _wrBuildShell();
  _wrShowHome();
}
// Mientras dura una carrera, salir del addon la perdería: Offlined pregunta antes (oflAddonBusy)
function _wrBusy(on) {
  try {
    window.parent.postMessage(on ? { type: "oflAddonBusy", busy: true, title: wrT("giveUpTitle"), msg: wrT("giveUpMsg"),
      stay: wrT("keepPlaying"), leave: wrT("giveUpYes") } : { type: "oflAddonBusy", busy: false }, location.origin);
  } catch {}
}

function _wrBuildShell() {
  const tabs = [["play", "tabPlay"], ["progress", "tabProgress"], ["history", "tabHistory"]];
  _wrOverlay().innerHTML = `
    <div class="wr-app">
      <aside class="wr-side">
        <header class="wr-prof">
          <span class="wr-prof-avatar" id="wrAvatar"></span>
          <div class="wr-prof-main">
            <div class="wr-prof-name" id="wrName"></div>
            <div class="wr-prof-rank" id="wrRank"></div>
            <div class="wr-xpbar"><span id="wrXpFill"></span></div>
            <div class="wr-prof-xp" id="wrXpText"></div>
          </div>
        </header>
        <div class="wr-stats" id="wrStats"></div>
        <nav class="wr-tabs" id="wrTabs" role="tablist">${tabs.map(([id, k]) =>
          `<button type="button" class="wr-tab" role="tab" data-tab="${id}">${_wrEsc(wrT(k))}</button>`).join("")}</nav>
        <div class="wr-side-scroll" id="wrSide"></div>
      </aside>
      <main class="wr-main" id="wrMain"></main>
    </div>`;
  _wr$("wrTabs").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]");
    if (b && !WR.running) { WR.tab = b.dataset.tab; _wrRenderSide(); }
  });
  _wrRenderProfile();
}

// ── Perfil: el usuario de Offlined (nombre y avatar) con su nivel de Wiki Links ─
function _wrRenderProfile() {
  const S = _wrStore;
  if (!S || !_wr$("wrName")) return;
  const name = (typeof getPref === "function" ? String(getPref("userName", "") || "") : "").trim();
  _wr$("wrName").textContent = name || wrT("player");
  const av = _wr$("wrAvatar");
  if (av && !av.firstChild) {
    const img = new Image();
    img.alt = "";
    img.onerror = () => { av.textContent = (name || "?").slice(0, 1).toUpperCase(); av.classList.add("is-empty"); };
    img.src = typeof _userAvatarSrc === "function" ? _userAvatarSrc() : `${BASE_URL}/api/user/avatar`;
    av.appendChild(img);
  }
  const lv = _wrLevel(S.xp), r = _wrRank(lv), next = _wrLevelNext(S.xp);
  _wr$("wrRank").textContent = `${r.icon} ${wrT("rank" + r.n)} · ${wrT("levelN", { n: lv })}`;
  _wr$("wrXpFill").style.width = _wrLevelPct(S.xp) + "%";
  _wr$("wrXpText").textContent = next == null ? wrT("xpTotal", { n: S.xp }) : wrT("xpNext", { n: S.xp, m: next });
  _wr$("wrStats").innerHTML = [
    ["🔥", _wrStreakNow(), wrT("statStreak")],
    ["🏁", S.stats.correct || 0, wrT("statWins")],
    ["🏆", `${S.ach.length}/${WR_ACHS.length}`, wrT("statAchs")],
  ].map(([i, v, l]) => `<div>${i} <b>${_wrEsc(v)}</b><span>${_wrEsc(l)}</span></div>`).join("");
}

// ── Panel lateral: pestañas o, en carrera, el panel de la carrera ────────
function _wrRenderSide() {
  const side = _wr$("wrSide"), tabs = _wr$("wrTabs");
  if (!side || !tabs) return;
  tabs.classList.toggle("is-hidden", WR.running);
  side.closest(".wr-app")?.classList.toggle("is-racing", WR.running);
  tabs.querySelectorAll("[data-tab]").forEach(b => {
    const on = b.dataset.tab === WR.tab;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-selected", String(on));
  });
  side.scrollTop = 0;
  if (WR.running) return _wrRenderRacePanel(side);
  ({ play: _wrRenderPlayTab, progress: _wrRenderProgressTab, history: _wrRenderHistoryTab })[WR.tab](side);
}

function _wrRenderPlayTab(side) {
  const modes = [["timed", "timer", "modeTimed"], ["hops", "footprints", "modeHops"], ["free", "compass", "modeFree"]];
  const rec = WR.mode === "free" ? null : _wrStore.records[`${WR.mode}_${WR.diff}`];
  const recTxt = rec == null ? "" : WR.mode === "timed" ? `${_wrIcon("timer")} ${_wrFmtTime(rec)}` : `${_wrIcon("footprints")} ${rec}`;
  side.innerHTML = `
    ${!WR.zim ? `<div class="notice--warn wr-notice">${_wrEsc(wrT("noWiki"))}</div>` : ""}
    <h3>${_wrEsc(wrT("modeTitle"))}</h3>
    <div class="wr-modes" role="radiogroup">${modes.map(([m, ic, k]) => `
      <button type="button" class="wr-mode${WR.mode === m ? " is-on" : ""}" data-mode="${m}" role="radio" aria-checked="${WR.mode === m}">
        ${_wrIcon(ic)}<span class="wr-mode-text"><span class="wr-mode-name">${_wrEsc(wrT(k))}</span><span class="wr-mode-desc">${_wrEsc(wrT(k + "Desc"))}</span></span>
      </button>`).join("")}</div>
    ${WR.mode === "free" ? `
      <div class="wr-free">${["from", "to"].map(k => `
        <label class="wr-free-field"><span class="wr-label">${_wrEsc(wrT(k))}</span>
          <span class="wr-suggest-wrap">
            <input type="search" id="wrFree_${k}" autocomplete="off" spellcheck="false" placeholder="${_wrEsc(wrT(k + "Ph"))}">
            <span class="wr-suggest hidden" id="wrSug_${k}" role="listbox"></span>
          </span>
        </label>`).join("")}</div>` : `
      <h3>${_wrEsc(wrT("difficulty"))}</h3>
      <div class="wr-seg" role="radiogroup">${[1, 2, 3].map(d =>
        `<button type="button" class="${WR.diff === d ? "is-on" : ""}" data-diff="${d}" role="radio" aria-checked="${WR.diff === d}">${_wrEsc(wrT("diff" + d))}</button>`).join("")}</div>
      <p class="wr-hint">${recTxt ? `${_wrEsc(wrT("recordHint", { v: "" }))}<b>${recTxt}</b>` : ""}</p>`}
    ${WR.msg ? `<div class="notice--warn wr-notice">${_wrEsc(WR.msg)}</div>` : ""}
    <button type="button" class="ui-btn ui-btn--primary wr-start" id="wrStart" ${WR.zim && !WR.busy ? "" : "disabled"}>${_wrIcon("flag")} ${_wrEsc(wrT("start"))}</button>`;
  side.querySelectorAll(".wr-mode").forEach(b => b.addEventListener("click", () => { WR.mode = b.dataset.mode; WR.msg = null; _wrRenderSide(); }));
  side.querySelectorAll(".wr-seg [data-diff]").forEach(b => b.addEventListener("click", () => { WR.diff = Number(b.dataset.diff); WR.msg = null; _wrRenderSide(); }));
  _wr$("wrStart").addEventListener("click", _wrStartFromLobby);
  if (WR.mode === "free") ["from", "to"].forEach(_wrBindSuggest);
}

function _wrRenderProgressTab(side) {
  const S = _wrStore, R = S.records, got = new Set(S.ach);
  const rows = [1, 2, 3].map(d => `<tr><th scope="row">${_wrEsc(wrT("diff" + d))}</th>
      <td>${R[`timed_${d}`] != null ? _wrFmtTime(R[`timed_${d}`]) : "—"}</td>
      <td>${R[`hops_${d}`] != null ? R[`hops_${d}`] : "—"}</td></tr>`).join("");
  const any = S.xp || S.stats.answers || S.ach.length;
  side.innerHTML = `
    <h3>${_wrEsc(wrT("records"))}</h3>
    <table class="wr-rec-table">
      <thead><tr><th></th><th>${_wrIcon("timer")} ${_wrEsc(wrT("modeTimed"))}</th><th>${_wrIcon("footprints")} ${_wrEsc(wrT("modeHops"))}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="wr-records">
      <div>🔥 <b>${S.streak.best || 0}</b><span>${_wrEsc(wrT("bestStreak"))}</span></div>
      <div>🎲 <b>${S.stats.answers || 0}</b><span>${_wrEsc(wrT("statRaces"))}</span></div>
    </div>
    <h3>${_wrEsc(wrT("achievements"))} <span class="wr-muted">${got.size}/${WR_ACHS.length}</span></h3>
    <div class="wr-ach-grid">${WR_ACHS.map(a => {
      const k = WR_ACH_KEY[a.id];
      return `<div class="wr-ach${got.has(a.id) ? " is-got" : ""}" title="${_wrEsc(wrT(k) + " — " + wrT(k + "D"))}"><span>${a.icon}</span><small>${_wrEsc(wrT(k))}</small></div>`;
    }).join("")}</div>
    ${any ? `<button type="button" class="ui-btn ui-btn--danger ui-btn--sm wr-reset" id="wrReset">${_wrIcon("trash-2")} ${_wrEsc(wrT("resetBtn"))}</button>` : ""}`;
  _wr$("wrReset")?.addEventListener("click", _wrResetProgress);
}

function _wrModeName(m) { return wrT(m === "timed" ? "modeTimed" : m === "hops" ? "modeHops" : "modeFree"); }
function _wrFmtDay(d) {
  try {
    const loc = typeof _prvLocale === "function" ? _prvLocale() : undefined;
    return new Date(d + "T12:00:00").toLocaleDateString(loc, { day: "numeric", month: "short" });
  } catch { return d; }
}

function _wrRenderHistoryTab(side) {
  // Solo las carreras de esta Wikipedia (las antiguas no guardaban el idioma)
  const H = (_wrStore.history || []).filter(h => !h.lang || h.lang === WR.lang);
  if (!H.length) { side.innerHTML = `<p class="wr-empty">${_wrEsc(wrT("historyEmpty"))}</p>`; return; }
  side.innerHTML = `<div class="wr-hist">${H.map((h, i) => `
    <button type="button" class="wr-hist-row${h.win ? " is-win" : ""}" data-i="${i}" title="${_wrEsc(wrT("rematch"))}" ${WR.zim ? "" : "disabled"}>
      <span class="wr-hist-ico" aria-hidden="true">${h.win ? "🏁" : "🏳️"}</span>
      <span class="wr-hist-main">
        <span class="wr-hist-route">${_wrEsc(h.from)} <span class="wr-arrow" aria-hidden="true">→</span> ${_wrEsc(h.to)}</span>
        <span class="wr-hist-meta">${_wrEsc(_wrModeName(h.mode))}${h.mode !== "free" ? " · " + _wrEsc(wrT("diff" + h.diff)) : ""}
          · ${_wrIcon("footprints")} ${h.hops} · ${_wrIcon("timer")} ${_wrFmtTime(h.secs)} · ${_wrEsc(_wrFmtDay(h.d))}</span>
      </span>
    </button>`).join("")}</div>`;
  side.querySelectorAll(".wr-hist-row").forEach(b => b.addEventListener("click", () => _wrReplay(H[Number(b.dataset.i)])));
}

// Repetir una carrera del historial (mismo modo, misma dificultad)
async function _wrReplay(h) {
  if (!h || WR.busy || !WR.zim) return;
  WR.mode = h.mode; WR.diff = h.diff || 1;
  _wrShowPreparing();
  let d = {};
  try { d = await _wrResolve([h.from, h.to]); } catch {}
  const [ra, rb] = d.items || [];
  WR.tab = "play";
  if (!ra || !ra.ok) return _wrShowHome(wrT("notFound", { t: h.from }));
  if (!rb || !rb.ok) return _wrShowHome(wrT("notFound", { t: h.to }));
  _wrBeginRace({ title: ra.title, path: ra.path }, { title: rb.title, path: rb.path });
}

// ── Escenario en reposo: qué es y cómo se juega ──────────────────────────
function _wrShowHome(msg) {
  WR.busy = false;
  WR.msg = msg || null;
  if (msg) WR.tab = "play";
  _wrRenderProfile();
  _wrRenderSide();
  const steps = [["flag", "step1"], ["link", "step2"], ["trophy", "step3"]];
  _wr$("wrMain").innerHTML = `
    <div class="wr-home">
      <div class="wr-home-badge" aria-hidden="true">${_wrIcon("flag")}</div>
      <h1 class="wr-home-title">Wiki Links</h1>
      <p class="wr-home-tag">${_wrEsc(wrT("tagline"))}</p>
      ${!WR.zim ? `<div class="notice--warn wr-notice">${_wrEsc(wrT("noWiki"))}</div>` : ""}
      <h3>${_wrEsc(wrT("howTo"))}</h3>
      <ol class="wr-steps">${steps.map(([ic, k], i) =>
        `<li><span class="wr-step-n">${i + 1}</span>${_wrIcon(ic)}<span>${_wrEsc(wrT(k))}</span></li>`).join("")}</ol>
      <p class="wr-rules">${_wrIcon("info")} ${_wrEsc(wrT("rules"))}</p>
    </div>`;
}

// Borrar todo el progreso (nivel, XP, récords, logros, historial). Se
// conservan los ajustes y la lista de artículos ya comprobados en cada ZIM.
function _wrResetProgress() {
  showConfirmDialog({
    title: wrT("resetTitle"), message: wrT("resetMsg"), confirmLabel: wrT("resetBtn"),
    onConfirm: () => {
      const keep = _wrStore.settings || {};
      _wrStore = Object.assign(_wrFresh(), { settings: keep });
      clearTimeout(_wrSaveTimer);
      fetch(WR_STORE_URL(), { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: _wrStore }) }).catch(() => {});
      toast(wrT("resetDone"));
      _wrRenderProfile();
      _wrRenderSide();
    },
  });
}

// Sugerencias de títulos (buscador de títulos de Kiwix) para la partida libre
function _wrBindSuggest(k) {
  const inp = document.getElementById("wrFree_" + k), box = document.getElementById("wrSug_" + k);
  if (!inp || !box) return;
  inp.value = WR.free[k].value;
  inp.dataset.path = WR.free[k].path;
  let timer = null, seq = 0;
  inp.addEventListener("input", () => {
    inp.dataset.path = "";
    WR.free[k] = { value: inp.value, path: "" };
    clearTimeout(timer);
    const q = inp.value.trim();
    if (q.length < 2 || !WR.zim) { box.classList.add("hidden"); return; }
    timer = setTimeout(async () => {
      const my = ++seq;
      let items = [];
      try {
        items = await fetch(`${KIWIX_ORIGIN}/suggest?content=${encodeURIComponent(WR.zim)}&term=${encodeURIComponent(q)}&count=8`).then(r => r.json());
      } catch {}
      if (my !== seq) return;
      items = (items || []).filter(x => x && x.kind === "path" && x.path);
      box.innerHTML = items.map(x => `<button type="button" data-path="${_wrEsc(x.path)}">${_wrEsc(x.value)}</button>`).join("");
      box.classList.toggle("hidden", !items.length);
      box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        inp.value = b.textContent; inp.dataset.path = b.dataset.path; box.classList.add("hidden");
        WR.free[k] = { value: inp.value, path: inp.dataset.path };
      }));
    }, 180);
  });
  inp.addEventListener("blur", () => setTimeout(() => box.classList.add("hidden"), 150));
}

async function _wrStartFromLobby() {
  if (WR.busy) return;
  const S = _wrStore.settings;
  S.lastMode = WR.mode; S.lastDiff = WR.diff;
  let pair = null;
  if (WR.mode === "free") {
    const fa = WR.free.from, fb = WR.free.to;
    const qa = (fa.value || "").trim(), qb = (fb.value || "").trim();
    if (!qa || !qb) return toast(wrT("pickBoth"));
    _wrShowPreparing();
    let d = {};
    try { d = await _wrResolve([fa.path || qa, fb.path || qb]); } catch {}
    const [ra, rb] = d.items || [];
    const why = (r, q) => wrT(r && r.path ? "ambiguous" : "notFound", { t: (r && r.title) || q });
    if (!ra || !ra.ok) return _wrShowHome(why(ra, qa));
    if (!rb || !rb.ok) return _wrShowHome(why(rb, qb));
    if (_wrNorm(ra.path) === _wrNorm(rb.path)) return _wrShowHome(wrT("samePick"));
    pair = { start: ra, target: rb };
  } else {
    _wrShowPreparing();
    pair = await _wrPickPair(WR.diff);
    if (!pair) return _wrShowHome(wrT("noPair"));
  }
  _wrBeginRace({ title: pair.start.title, path: pair.start.path }, { title: pair.target.title, path: pair.target.path });
}
function _wrShowPreparing() {
  WR.busy = true;
  const b = _wr$("wrStart"); if (b) b.disabled = true;
  _wr$("wrMain").innerHTML = `<div class="wr-center"><div class="wr-spinner"></div><p>${_wrEsc(wrT("preparing"))}</p></div>`;
}

// ── Carrera ──────────────────────────────────────────────────────────────
function _wrBeginRace(start, target) {
  WR.start = start; WR.target = target;
  WR.trail = []; WR.visited = []; WR.hops = 0; WR.t0 = 0; WR.running = true; WR.busy = false; WR.pending = "start";
  _wrBusy(true);
  _wrRenderSide();
  _wr$("wrMain").innerHTML = `
    <div class="wr-findbar hidden" id="wrFindBar">
      ${_wrIcon("search")}
      <input type="search" id="wrFindInput" placeholder="${_wrEsc(wrT("findPh"))}" autocomplete="off" spellcheck="false">
      <span class="wr-find-count" id="wrFindCount"></span>
      <button type="button" class="wr-icon-btn" id="wrFindPrev" aria-label="↑">${_wrIcon("chevron-up")}</button>
      <button type="button" class="wr-icon-btn" id="wrFindNext" aria-label="↓">${_wrIcon("chevron-down")}</button>
      <button type="button" class="wr-icon-btn" id="wrFindClose" aria-label="${_wrEsc(wrT("close"))}">${_wrIcon("x")}</button>
    </div>
    <div class="wr-stage">
      <iframe id="wrFrame" class="wr-frame" title="Wiki Links"></iframe>
      <div class="wr-notice-float hidden" id="wrFloat"></div>
      <div class="wr-target-pop hidden" id="wrTargetPop"></div>
    </div>`;
  const frame = _wr$("wrFrame");
  frame.addEventListener("load", _wrOnFrameLoad);
  const fi = _wr$("wrFindInput");
  fi.addEventListener("input", () => _wrFindRun(fi.value));
  fi.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); _wrFindStep(e.shiftKey ? -1 : 1); } });
  _wr$("wrFindPrev").addEventListener("click", () => _wrFindStep(-1));
  _wr$("wrFindNext").addEventListener("click", () => _wrFindStep(1));
  _wr$("wrFindClose").addEventListener("click", _wrFindClose);
  document.removeEventListener("keydown", _wrOnKey, true);
  document.addEventListener("keydown", _wrOnKey, true);
  frame.src = _wrUrl(start.path);
}

// Panel lateral durante la carrera: ruta, contadores, botones y camino
function _wrRenderRacePanel(side) {
  const timed = WR.mode === "timed";
  const clock = WR.t0 ? _wrFmtTime((performance.now() - WR.t0) / 1000) : "0:00";
  side.innerHTML = `
    <div class="wr-race-route">
      <div class="wr-race-pt"><span class="wr-race-lbl">${_wrEsc(wrT("from"))}</span><span class="wr-race-from">${_wrEsc(WR.start.title)}</span></div>
      <div class="wr-race-pt"><span class="wr-race-lbl">${_wrEsc(wrT("to"))}</span>
        <button type="button" class="wr-race-to" id="wrTargetBtn" title="${_wrEsc(wrT("targetTip"))}">${_wrIcon("flag")}<span>${_wrEsc(WR.target.title)}</span></button></div>
    </div>
    <div class="wr-race-counters">
      <div class="wr-counter${timed ? " is-main" : ""}">${_wrIcon("timer")}<b id="wrTime">${clock}</b><span>${_wrEsc(wrT("time"))}</span></div>
      <div class="wr-counter${timed ? "" : " is-main"}">${_wrIcon("footprints")}<b id="wrHops">${WR.hops}</b><span>${_wrEsc(wrT("hops"))}</span></div>
    </div>
    <div class="wr-race-actions">
      <button type="button" class="ui-btn ui-btn--secondary ui-btn--sm" id="wrBack" title="${_wrEsc(wrT("backTip"))}" disabled>${_wrIcon("chevron-left")} ${_wrEsc(wrT("back"))}</button>
      <button type="button" class="ui-btn ui-btn--secondary ui-btn--sm" id="wrTarget" title="${_wrEsc(wrT("targetTip"))}">${_wrIcon("eye")} ${_wrEsc(wrT("target"))}</button>
      <button type="button" class="ui-btn ui-btn--secondary ui-btn--sm" id="wrFind" title="${_wrEsc(wrT("findTip"))}">${_wrIcon("search")} ${_wrEsc(wrT("find"))}</button>
    </div>
    <h3>${_wrEsc(wrT("yourPath"))}</h3>
    <ol class="wr-trail" id="wrTrail"></ol>
    <p class="wr-rules">${_wrIcon("info")} ${_wrEsc(wrT("rules"))}</p>
    <button type="button" class="ui-btn ui-btn--danger ui-btn--sm wr-giveup" id="wrGiveUp">${_wrEsc(wrT("giveUp"))}</button>`;
  _wr$("wrBack").addEventListener("click", _wrBack);
  _wr$("wrTarget").addEventListener("click", _wrShowTarget);
  _wr$("wrTargetBtn").addEventListener("click", _wrShowTarget);
  _wr$("wrFind").addEventListener("click", () => _wrFindOpen());
  _wr$("wrGiveUp").addEventListener("click", _wrGiveUp);
  _wrUpdateHud();
}

function _wrOnFrameLoad() {
  const frame = document.getElementById("wrFrame");
  if (!frame || !WR.running) return;
  let doc, loc;
  try { doc = frame.contentDocument; loc = frame.contentWindow.location; } catch { return; }
  if (!doc || !loc) return;
  // Redirección del ZIM hecha con <meta http-equiv="refresh">: el navegador
  // va solo al artículo de destino; esta página intermedia no cuenta.
  if (doc.querySelector('meta[http-equiv="refresh" i]')) return;
  const prefix = _wrPrefix();
  let path = "";
  try {
    const pn = decodeURIComponent(loc.pathname);
    const pre = decodeURIComponent(prefix);
    path = pn.startsWith(pre) ? pn.slice(pre.length) : "";
  } catch {}
  const title = (doc.title || path.replace(/_/g, " ")).trim();
  const here = { title, path };
  if (WR.pending === "back") {
    if (WR.trail.length) WR.trail[WR.trail.length - 1] = here;
  } else {
    WR.trail.push(here);
  }
  WR.visited.push(here);
  WR.pending = null;
  if (!WR.t0) { WR.t0 = performance.now(); _wrStartTimer(); }
  WR.find.marks = []; WR.find.idx = -1;
  _wrDecorateDoc(doc);
  _wrUpdateHud();
  if (_wrNorm(path) === _wrNorm(WR.target.path) || _wrNorm(title) === _wrNorm(WR.target.title)) _wrFinish(true);
  else if (!document.getElementById("wrFindBar")?.classList.contains("hidden")) _wrFindRun(document.getElementById("wrFindInput")?.value || "");
}
// Modo oscuro: el mismo tratamiento que la vista de Wikipedia (invertir el
// artículo y contra-invertir imágenes y vídeos, ver _applyWikiTheme).
function _wrApplyTheme(doc) {
  if (!doc || !doc.documentElement) return;
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const root = doc.documentElement;
  let media = doc.getElementById("wr-dark-media");
  if (dark) {
    root.style.setProperty("filter", "invert(1) hue-rotate(180deg)", "important");
    if (!media && typeof _WIKI_DARK_MEDIA_CSS === "string") {
      media = doc.createElement("style");
      media.id = "wr-dark-media";
      media.textContent = _WIKI_DARK_MEDIA_CSS;
      (doc.head || root).appendChild(media);
    }
  } else {
    root.style.removeProperty("filter");
    if (media) media.remove();
  }
}
new MutationObserver(() => {
  try { _wrApplyTheme(document.getElementById("wrFrame")?.contentDocument); } catch {}
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

function _wrDecorateDoc(doc) {
  _wrApplyTheme(doc);
  const st = doc.createElement("style");
  st.textContent = `mark.wr-find{background:#fde68a;color:inherit;padding:0 1px;border-radius:2px}
    mark.wr-find.is-current{background:#f59e0b}
    a[href]:not([href^="#"]){cursor:pointer}`;
  (doc.head || doc.documentElement).appendChild(st);
  doc.addEventListener("click", _wrOnDocClick, true);
  doc.addEventListener("auxclick", e => { if (e.target.closest && e.target.closest("a[href]")) { e.preventDefault(); e.stopPropagation(); } }, true);
  doc.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); }, true);
  doc.addEventListener("keydown", _wrOnKey, true);
}

// Enlaces del artículo: solo cuentan los que llevan a otro artículo del ZIM.
function _wrOnDocClick(e) {
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || !WR.running) return;
  const raw = a.getAttribute("href") || "";
  if (raw.startsWith("#")) return;          // anclas dentro del mismo artículo
  e.preventDefault();
  e.stopPropagation();
  let url;
  try { url = new URL(a.href); } catch { return _wrFloat(wrT("onlyArticles")); }
  const prefix = new URL(_wrPrefix(), location.href).pathname;
  if (url.origin !== location.origin && !/^(127\.0\.0\.1|localhost)$/.test(url.hostname)) return _wrFloat(wrT("onlyArticles"));
  if (!url.pathname.startsWith(prefix)) return _wrFloat(wrT("onlyArticles"));
  const rest = url.pathname.slice(prefix.length);
  if (!rest || /^(-|I|M|W|X)\//.test(rest) || /\.(png|jpe?g|gif|svg|webp|pdf|ogg|ogv|oga|webm|mp3|mp4|css|js)$/i.test(rest)) {
    return _wrFloat(wrT("onlyArticles"));
  }
  WR.hops++;
  WR.pending = "link";
  _wrUpdateHud();
  document.getElementById("wrFrame").src = url.pathname;
}

function _wrBack() {
  if (!WR.running || WR.trail.length < 2) return;
  WR.trail.pop();
  const prev = WR.trail[WR.trail.length - 1];
  WR.hops++;
  WR.pending = "back";
  _wrUpdateHud();
  document.getElementById("wrFrame").src = _wrUrl(prev.path);
}

function _wrUpdateHud() {
  const h = document.getElementById("wrHops");
  if (h) h.textContent = String(WR.hops);
  const back = document.getElementById("wrBack");
  if (back) back.disabled = WR.trail.length < 2 || !WR.running;
  const tr = document.getElementById("wrTrail");
  if (tr) {
    tr.innerHTML = WR.trail.map((x, i) =>
      `<li class="${i === WR.trail.length - 1 ? "is-here" : ""}">${_wrEsc(x.title)}</li>`).join("");
    tr.lastElementChild?.scrollIntoView({ block: "nearest" });
  }
}
function _wrStartTimer() {
  _wrStopTimer();
  WR.timer = setInterval(() => {
    const el = document.getElementById("wrTime");
    if (!el || !WR.running) return _wrStopTimer();
    el.textContent = _wrFmtTime((performance.now() - WR.t0) / 1000);
  }, 250);
}
function _wrStopTimer() { if (WR.timer) { clearInterval(WR.timer); WR.timer = null; } }
// Con Offlined minimizado el reloj se para, y al volver sigue donde iba
window.wrAway = function () { if (WR.running && WR.t0 && !WR.awayAt) { WR.awayAt = performance.now(); _wrStopTimer(); } };
window.wrBack = function () { if (WR.awayAt) { WR.t0 += performance.now() - WR.awayAt; WR.awayAt = 0; if (WR.running) _wrStartTimer(); } };
document.addEventListener("visibilitychange", () => { if (document.hidden) wrAway(); else wrBack(); });

let _wrFloatTimer = null;
function _wrFloat(msg) {
  const el = document.getElementById("wrFloat");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(_wrFloatTimer);
  _wrFloatTimer = setTimeout(() => el.classList.add("hidden"), 2200);
}

function _wrOnKey(e) {
  if (!WR.running) return;
  const ov = document.getElementById("wikiRaceOverlay");
  if (!ov || ov.classList.contains("hidden") || ov.offsetParent === null) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === "f" || e.key === "F")) { e.preventDefault(); e.stopPropagation(); _wrFindOpen(); }
  else if (e.key === "Escape") {
    const pop = document.getElementById("wrTargetPop");
    if (pop && !pop.classList.contains("hidden")) { pop.classList.add("hidden"); e.preventDefault(); return; }
    if (!document.getElementById("wrFindBar")?.classList.contains("hidden")) { _wrFindClose(); e.preventDefault(); }
  }
}

// ── Buscar dentro del artículo (Ctrl+F) ──────────────────────────────────
function _wrFindOpen() {
  const bar = document.getElementById("wrFindBar");
  if (!bar) return;
  bar.classList.remove("hidden");
  const inp = document.getElementById("wrFindInput");
  inp.focus(); inp.select();
  if (inp.value) _wrFindRun(inp.value);
}
function _wrFindClose() {
  document.getElementById("wrFindBar")?.classList.add("hidden");
  _wrFindClear();
}
function _wrFindClear() {
  const doc = document.getElementById("wrFrame")?.contentDocument;
  if (doc) doc.querySelectorAll("mark.wr-find").forEach(m => m.replaceWith(doc.createTextNode(m.textContent)));
  if (doc && doc.body) doc.body.normalize();
  WR.find.marks = []; WR.find.idx = -1;
  const c = document.getElementById("wrFindCount"); if (c) c.textContent = "";
}
function _wrFindRun(q) {
  _wrFindClear();
  const doc = document.getElementById("wrFrame")?.contentDocument;
  q = String(q || "").trim();
  if (!doc || !doc.body || !q) return;
  const needle = q.toLocaleLowerCase();
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement && !n.parentElement.closest("script, style") && n.nodeValue.toLocaleLowerCase().includes(needle))
      ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue, low = text.toLocaleLowerCase();
    const frag = doc.createDocumentFragment();
    let i = 0, j;
    while ((j = low.indexOf(needle, i)) !== -1) {
      frag.appendChild(doc.createTextNode(text.slice(i, j)));
      const m = doc.createElement("mark");
      m.className = "wr-find";
      m.textContent = text.slice(j, j + needle.length);
      frag.appendChild(m);
      WR.find.marks.push(m);
      i = j + needle.length;
    }
    frag.appendChild(doc.createTextNode(text.slice(i)));
    node.parentNode.replaceChild(frag, node);
  }
  _wrFindStep(1, true);
}
function _wrFindStep(dir, first) {
  const marks = WR.find.marks, c = document.getElementById("wrFindCount");
  if (!marks.length) { if (c) c.textContent = wrT("findNone"); return; }
  if (WR.find.idx >= 0) marks[WR.find.idx]?.classList.remove("is-current");
  WR.find.idx = first ? 0 : (WR.find.idx + dir + marks.length) % marks.length;
  const m = marks[WR.find.idx];
  m.classList.add("is-current");
  m.scrollIntoView({ block: "center" });
  if (c) c.textContent = `${WR.find.idx + 1}/${marks.length}`;
}

// ── Ver el artículo de llegada ───────────────────────────────────────────
async function _wrShowTarget() {
  const pop = document.getElementById("wrTargetPop");
  if (!pop) return;
  pop.classList.remove("hidden");
  pop.innerHTML = `<div class="wr-pop-card"><div class="wr-center"><div class="wr-spinner"></div></div></div>`;
  let info = {};
  try { info = await wtdFetchPreview(_wrUrl(WR.target.path)); } catch {}
  if (pop.classList.contains("hidden")) return;
  const paras = String(info.para || "").split("\n\n").filter(Boolean).map(p => `<p>${_wrEsc(p)}</p>`).join("");
  pop.innerHTML = `<div class="wr-pop-card" role="dialog" aria-modal="true">
      <div class="wr-pop-head">${_wrIcon("flag")}<strong>${_wrEsc(WR.target.title)}</strong>
        <button type="button" class="wr-x" id="wrPopClose" aria-label="${_wrEsc(wrT("close"))}">${_wrIcon("x")}</button></div>
      <div class="wr-pop-body">${info.img ? `<img src="${_wrEsc(info.img)}" alt="" onerror="this.remove()">` : ""}${paras || "—"}</div>
    </div>`;
  pop.querySelector("#wrPopClose").addEventListener("click", () => pop.classList.add("hidden"));
  pop.addEventListener("click", e => { if (e.target === pop) pop.classList.add("hidden"); }, { once: true });
}

function _wrGiveUp() {
  if (!WR.running) return;
  showConfirmDialog({
    title: wrT("giveUpTitle"), message: wrT("giveUpMsg"),
    confirmLabel: wrT("giveUpYes"), cancelLabel: wrT("keepPlaying"),
    onConfirm: () => _wrFinish(false),
  });
}

// ── Final: XP, récords, logros y resumen ─────────────────────────────────
const WR_BASE_XP = { 1: 20, 2: 35, 3: 55, free: 15 };
function _wrFinish(win) {
  if (!WR.running) return;
  WR.running = false;
  _wrBusy(false);
  _wrStopTimer();
  document.removeEventListener("keydown", _wrOnKey, true);
  const secs = WR.t0 ? (performance.now() - WR.t0) / 1000 : 0;
  const S = _wrStore, today = _wrDay();
  S.stats.answers = (S.stats.answers || 0) + 1;
  const day = S.days[today] || { a: 0, c: 0, xp: 0 };
  day.a++;
  let xp = 0, newRecord = false;
  if (win) {
    day.c++;
    S.stats.correct = (S.stats.correct || 0) + 1;
    S.stats.minHops = Math.min(S.stats.minHops || 99, WR.hops);
    if (WR.mode === "timed") S.stats.minTimed = Math.min(S.stats.minTimed || 1e9, secs);
    if (WR.mode !== "free" && WR.diff === 3) S.stats.hardWins = (S.stats.hardWins || 0) + 1;
    if (WR.mode === "free") S.stats.freeWins = (S.stats.freeWins || 0) + 1;
    xp = WR_BASE_XP[WR.mode === "free" ? "free" : WR.diff];
    xp += WR.hops <= 3 ? 25 : WR.hops <= 5 ? 15 : WR.hops <= 8 ? 5 : 0;
    if (WR.mode === "timed") xp += secs < 60 ? 20 : secs < 180 ? 10 : 0;
    if (WR.mode !== "free") {
      const key = `${WR.mode}_${WR.diff}`, val = WR.mode === "timed" ? Math.round(secs) : WR.hops;
      if (S.records[key] == null || val < S.records[key]) { S.records[key] = val; newRecord = true; xp += 10; }
    }
    S.xp += xp;
    day.xp = (day.xp || 0) + xp;
  }
  S.days[today] = day;
  _wrTouchStreak();
  S.history = [{ d: today, lang: WR.lang, mode: WR.mode, diff: WR.diff, from: WR.start.title, to: WR.target.title,
                 hops: WR.hops, secs: Math.round(secs), win }, ...(S.history || [])].slice(0, 30);
  const fresh = _wrCheckAchievements();
  _wrSave();
  _wrRenderResult(win, secs, xp, newRecord, fresh);
}

function _wrRenderResult(win, secs, xp, newRecord, fresh) {
  WR.tab = "play";
  _wrRenderProfile();
  _wrRenderSide();
  const path = WR.trail.map((x, i) => `<li class="${i === WR.trail.length - 1 && win ? "is-goal" : ""}">${_wrEsc(x.title)}</li>`).join("");
  const main = _wr$("wrMain");
  main.innerHTML = `
    <div class="wr-result-wrap">
      <div class="wr-result">
        <div class="wr-result-icon" aria-hidden="true">${win ? "🏁" : "🏳️"}</div>
        <h2>${_wrEsc(win ? wrT("win") : wrT("lost"))}</h2>
        <p class="wr-result-route">${_wrEsc(WR.start.title)} <span class="wr-arrow" aria-hidden="true">→</span> ${_wrEsc(WR.target.title)}</p>
        <div class="wr-result-stats">
          <div>${_wrIcon("footprints")}<b>${WR.hops}</b><span>${_wrEsc(wrT("hops"))}</span></div>
          <div>${_wrIcon("timer")}<b>${_wrFmtTime(secs)}</b><span>${_wrEsc(wrT("time"))}</span></div>
          ${win ? `<div class="is-xp"><b>+${xp}</b><span>XP</span></div>` : ""}
        </div>
        ${newRecord ? `<div class="wr-unlocked">🏆 ${_wrEsc(wrT("newRecord"))}</div>` : ""}
        ${fresh.map(a => `<div class="wr-unlocked">${a.icon} <b>${_wrEsc(wrT("unlocked"))}</b> ${_wrEsc(wrT(WR_ACH_KEY[a.id]))} — ${_wrEsc(wrT(WR_ACH_KEY[a.id] + "D"))}</div>`).join("")}
        <h3>${_wrEsc(wrT("yourPath"))}</h3>
        <ol class="wr-path">${path}</ol>
        <div class="wr-result-actions">
          <button type="button" class="ui-btn ui-btn--primary" id="wrAgain">${_wrEsc(wrT("again"))}</button>
          <button type="button" class="ui-btn ui-btn--secondary" id="wrRematch">${_wrIcon("rotate-ccw")} ${_wrEsc(wrT("rematch"))}</button>
          <button type="button" class="ui-btn ui-btn--secondary" id="wrRead">${_wrEsc(wrT("readTarget", { t: WR.target.title }))}</button>
          <button type="button" class="ui-btn ui-btn--ghost" id="wrExit">${_wrEsc(wrT("exit"))}</button>
        </div>
      </div>
    </div>`;
  _wr$("wrAgain").addEventListener("click", () => _wrShowHome());
  _wr$("wrRematch").addEventListener("click", () => _wrBeginRace(WR.start, WR.target));
  _wr$("wrRead").addEventListener("click", () => {
    window.parent.postMessage({ action: "openWikiArticle", url: `${KIWIX_ORIGIN}/content/${WR.zim}/${_wrEncodePath(WR.target.path)}`,
                                title: WR.target.title }, location.origin);
  });
  _wr$("wrExit").addEventListener("click", () => wrClose());
}

window.addEventListener("DOMContentLoaded", () => oflReady().then(wrOpen));


