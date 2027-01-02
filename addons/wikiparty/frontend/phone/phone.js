/* 🎉 WikiParty — mando del móvil (fase 1, 2026-12-13).
   Lo sirve el servidor de partida de Offlined en la red local
   (backend/features/party_server.py): solo habla con /p/join, /p/state,
   /p/answer, /p/leave, /p/profiles y /p/avatar. Espera cambios con long polling,
   así aguanta que la pantalla se bloquee: al volver, sigue en la partida. */
(function () {
  "use strict";

  const TX = {
    "es": {
      "join": "Entrar en la partida",
      "code": "Código de sala (lo ves en la tele)",
      "who": "¿Quién eres?",
      "other": "Otra persona",
      "name": "Tu nombre",
      "go": "Entrar",
      "waitTitle": "¡Estás dentro, {name}!",
      "waitText": "Mira la tele: la partida empieza enseguida.",
      "sent": "Respuesta enviada. Espera a los demás…",
      "timeUp": "¡Se acabó tu tiempo! Esperando a los demás…",
      "right": "¡Correcto!",
      "wrong": "¡Vaya!",
      "none": "Sin respuesta",
      "rightText": "+{gain} puntos",
      "wrongText": "La respuesta era: {ans}",
      "points": "Tienes {n} puntos",
      "closed": "La partida ha terminado",
      "closedText": "Cuando en la tele creen otra, escanea el código nuevo.",
      "kicked": "Ya no estás en la partida. Puedes volver a entrar.",
      "retry": "Volver a entrar",
      "leave": "Salir",
      "leaveSure": "¿Salir? Toca otra vez",
      "e_bad_code": "Ese código no es el de la tele.",
      "e_full": "La partida está llena (8 jugadores).",
      "e_taken": "Ese jugador ya está conectado en otro móvil.",
      "e_no_name": "Escribe tu nombre.",
      "e_too_many": "Demasiados intentos. Espera un minuto.",
      "e_closed": "No hay ninguna partida abierta.",
      "e_net": "No se puede hablar con la tele. ¿Estás en la misma wifi?",
      "reconnecting": "Reconectando…",
      "chooseMine": "¡Te toca! Elige una categoría",
      "chooseOther": "{name} está eligiendo categoría…",
      "turnOf": "Turno de {name}",
      "stealHint": "Si {name} falla, acierta rápido y ¡robas un punto!",
      "yourTurn": "Es tu turno: si aciertas, avanzas.",
      "fruits": "Tienes {n} de {target} colores",
      "youWin": "¡Has ganado!",
      "winnerIs": "¡Gana {name}!",
      "finalGo": "¡A por la pregunta final!",
      "band": "¿Qué edad tienes? (las preguntas se ajustan a tu edad)",
      "e_no_band": "Elige tu edad.",
      "bands": {
        "kids": "Hasta 11 años",
        "teen": "De 12 a 16 años",
        "adult": "17 años o más"
      },
      "teamName": "Nombre del equipo",
      "teamBand": "Edad del equipo (la del más pequeño)",
      "readLater": "📖 Leer luego: «{t}»",
      "readSaved": "✓ Guardado en tus artículos",
      "readErr": "No se pudo guardar",
      "voteMine": "Vota la categoría más difícil para la final de {name}",
      "voted": "Voto enviado. Esperando a los demás…",
      "colorHint": "🎯 Pregunta de color: más difícil, menos tiempo y sin robo.",
      "colorHintOther": "🎯 Pregunta de color de {name}: esta vez no se puede robar.",
      "flashHint": "⚡ Relámpago: ¡el más rápido en acertar suma un punto!",
      "paused": "Pausa",
      "wakeTip": "Consejo: sube el tiempo de bloqueo de la pantalla del móvil. Si se bloquea, al volver sigues en la partida.",
      "pRight": [
        "«¡Muy bien!», dice Michael Knowledge.",
        "«¡Eso es!», dice Michael Knowledge.",
        "«¡Sabía que lo sabías!», dice Michael Knowledge."
      ],
      "pWrong": [
        "«Casi… ¡a la próxima!», dice Michael Knowledge.",
        "«Así se aprende», dice Michael Knowledge.",
        "«Era difícil», dice Michael Knowledge."
      ],
      "pLate": [
        "«¡Se acabó el tiempo!», dice Michael Knowledge.",
        "«La próxima, más rápido», dice Michael Knowledge."
      ],
      "pTips": [
        "Michael Knowledge dice: las preguntas se ajustan a tu edad.",
        "Michael Knowledge dice: si falla quien tiene el turno, acierta rápido y le robas un punto.",
        "Michael Knowledge dice: con 3 aciertos en una categoría, ese color es tuyo."
      ],
      "send": "Enviar",
      "orderHint": "Toca en orden: primero «{a}», al final «{b}»",
      "mapHint": "Toca el sitio en el mapa y pulsa Enviar",
      "mapOff": "Tu punto estaba a {n} km",
      "yourGuess": "Tu respuesta: {v}",
      "turnMine": "¡Te toca, {name}!",
      "turnMineSub": "Elige una categoría",
      "turnVote": "¡A votar!",
      "turnVoteSub": "Elige la categoría más difícil para la final de {name}",
      "rankPos": "Puesto {pos} de {n}",
      "rankLead": "¡Vas en cabeza!",
      "rankTie": "Empatas en cabeza",
      "rankLeader": "en cabeza: {name} ({a} 🎨)",
      "themeMine": "Llevas {n} aciertos ({total} preguntas)",
      "coopLine": "Familia {f} · Michael Knowledge {m}",
      "coopWinPhone": "¡Habéis ganado a Michael Knowledge!",
      "coopLosePhone": "Esta vez gana Michael Knowledge",
      "learnedPhone": "Hoy has aprendido sobre {n} temas:",
      "hostBar": "Mando del anfitrión",
      "cStart": "Empezar",
      "cPause": "Pausa",
      "cResume": "Seguir",
      "cNext": "Siguiente",
      "cSkip": "Corregir ya",
      "cAgain": "Otra partida",
      "cLobby": "Volver a la sala",
      "sndOn": "Activar sonidos",
      "sndOff": "Silenciar",
      "famePhone": "Nuevo en tu Salón de la fama:",
      "readLaterShort": "Leer luego"
    },
    "en": {
      "join": "Join the game",
      "code": "Room code (shown on the TV)",
      "who": "Who are you?",
      "other": "Someone else",
      "name": "Your name",
      "go": "Join",
      "waitTitle": "You're in, {name}!",
      "waitText": "Watch the TV: the game starts soon.",
      "sent": "Answer sent. Waiting for the others…",
      "timeUp": "Your time is up! Waiting for the others…",
      "right": "Correct!",
      "wrong": "Oops!",
      "none": "No answer",
      "rightText": "+{gain} points",
      "wrongText": "The answer was: {ans}",
      "points": "You have {n} points",
      "closed": "The game is over",
      "closedText": "When a new one starts on the TV, scan the new code.",
      "kicked": "You're no longer in the game. You can join again.",
      "retry": "Join again",
      "leave": "Leave",
      "leaveSure": "Leave? Tap again",
      "e_bad_code": "That code isn't the one on the TV.",
      "e_full": "The game is full (8 players).",
      "e_taken": "That player is already connected on another phone.",
      "e_no_name": "Type your name.",
      "e_too_many": "Too many tries. Wait a minute.",
      "e_closed": "There's no game open.",
      "e_net": "Can't reach the TV. Are you on the same Wi-Fi?",
      "reconnecting": "Reconnecting…",
      "chooseMine": "Your turn! Pick a category",
      "chooseOther": "{name} is picking a category…",
      "turnOf": "{name}'s turn",
      "stealHint": "If {name} is wrong, answer fast and steal a point!",
      "yourTurn": "It's your turn: get it right to move up.",
      "fruits": "You have {n} of {target} colours",
      "youWin": "You win!",
      "winnerIs": "{name} wins!",
      "finalGo": "Go for the final question!",
      "band": "How old are you? (questions match your age)",
      "e_no_band": "Pick your age.",
      "bands": {
        "kids": "Up to 11",
        "teen": "12 to 16",
        "adult": "17 or older"
      },
      "teamName": "Team name",
      "teamBand": "Team age (the youngest member's)",
      "readLater": "📖 Read later: “{t}”",
      "readSaved": "✓ Saved to your articles",
      "readErr": "Couldn't save it",
      "voteMine": "Vote for the hardest category for {name}'s final",
      "voted": "Vote sent. Waiting for the others…",
      "colorHint": "🎯 Colour question: harder, less time and no stealing.",
      "colorHintOther": "🎯 {name}'s colour question: no stealing this time.",
      "flashHint": "⚡ Lightning: the fastest right answer scores a point!",
      "paused": "Paused",
      "wakeTip": "Tip: make your phone's screen lock wait longer. If it locks, you'll be back in the game when you unlock it.",
      "pRight": [
        "“Well done!” says Michael Knowledge.",
        "“That's it!” says Michael Knowledge.",
        "“I knew you knew it!” says Michael Knowledge."
      ],
      "pWrong": [
        "“Nearly… next time!” says Michael Knowledge.",
        "“That's how we learn,” says Michael Knowledge.",
        "“That was a tough one,” says Michael Knowledge."
      ],
      "pLate": [
        "“Time's up!” says Michael Knowledge.",
        "“Faster next time,” says Michael Knowledge."
      ],
      "pTips": [
        "Michael Knowledge says: questions match your age.",
        "Michael Knowledge says: if the turn player misses, answer fast to steal a point.",
        "Michael Knowledge says: get 3 right in a category and that colour is yours."
      ],
      "send": "Send",
      "orderHint": "Tap in order: first “{a}”, last “{b}”",
      "mapHint": "Tap the spot on the map, then Send",
      "mapOff": "Your point was {n} km away",
      "yourGuess": "Your answer: {v}",
      "turnMine": "Your turn, {name}!",
      "turnMineSub": "Pick a category",
      "turnVote": "Time to vote!",
      "turnVoteSub": "Pick the hardest category for {name}'s final",
      "rankPos": "Place {pos} of {n}",
      "rankLead": "You're in the lead!",
      "rankTie": "You're tied for the lead",
      "rankLeader": "leader: {name} ({a} 🎨)",
      "themeMine": "You have {n} right ({total} questions)",
      "coopLine": "Family {f} · Michael Knowledge {m}",
      "coopWinPhone": "You beat Michael Knowledge!",
      "coopLosePhone": "Michael Knowledge wins this time",
      "learnedPhone": "Today you learned about {n} topics:",
      "hostBar": "Host controls",
      "cStart": "Start",
      "cPause": "Pause",
      "cResume": "Resume",
      "cNext": "Next",
      "cSkip": "Reveal now",
      "cAgain": "Play again",
      "cLobby": "Back to lobby",
      "sndOn": "Turn sounds on",
      "sndOff": "Mute",
      "famePhone": "New in your hall of fame:",
      "readLaterShort": "Read later"
    },
    "fr": {
      "join": "Rejoindre la partie",
      "code": "Code de la salle (affiché sur la télé)",
      "who": "Qui es-tu ?",
      "other": "Quelqu'un d'autre",
      "name": "Ton prénom",
      "go": "Rejoindre",
      "waitTitle": "C'est bon, {name} !",
      "waitText": "Regarde la télé : la partie commence bientôt.",
      "sent": "Réponse envoyée. On attend les autres…",
      "timeUp": "Ton temps est écoulé ! On attend les autres…",
      "right": "Bravo !",
      "wrong": "Oups !",
      "none": "Pas de réponse",
      "rightText": "+{gain} points",
      "wrongText": "La réponse était : {ans}",
      "points": "Tu as {n} points",
      "closed": "La partie est terminée",
      "closedText": "Quand une nouvelle partie commencera sur la télé, scanne le nouveau code.",
      "kicked": "Tu ne fais plus partie de la partie. Tu peux la rejoindre à nouveau.",
      "retry": "Rejoindre à nouveau",
      "leave": "Quitter",
      "leaveSure": "Quitter ? Touche encore",
      "e_bad_code": "Ce code n'est pas celui de la télé.",
      "e_full": "La partie est complète (8 joueurs).",
      "e_taken": "Ce joueur est déjà connecté sur un autre téléphone.",
      "e_no_name": "Écris ton prénom.",
      "e_too_many": "Trop d'essais. Attends une minute.",
      "e_closed": "Aucune partie n'est ouverte.",
      "e_net": "Impossible de joindre la télé. Es-tu sur le même Wi-Fi ?",
      "reconnecting": "Reconnexion…",
      "chooseMine": "À toi ! Choisis une catégorie",
      "chooseOther": "{name} choisit une catégorie…",
      "turnOf": "Au tour de {name}",
      "stealHint": "Si {name} se trompe, réponds vite et vole-lui un pas !",
      "yourTurn": "C'est ton tour : réponds juste pour avancer.",
      "fruits": "Tu as {n} couleurs sur {target}",
      "youWin": "Tu as gagné !",
      "winnerIs": "{name} a gagné !",
      "finalGo": "À toi la question finale !",
      "band": "Quel âge as-tu ? (les questions s'adaptent à ton âge)",
      "e_no_band": "Choisis ton âge.",
      "bands": {
        "kids": "Jusqu'à 11 ans",
        "teen": "De 12 à 16 ans",
        "adult": "17 ans ou plus"
      },
      "teamName": "Nom de l'équipe",
      "teamBand": "Âge de l'équipe (celui du plus jeune)",
      "readLater": "📖 Lire plus tard : « {t} »",
      "readSaved": "✓ Enregistré dans tes articles",
      "readErr": "Impossible de l'enregistrer",
      "voteMine": "Vote pour la catégorie la plus difficile pour la finale de {name}",
      "voted": "Vote envoyé. On attend les autres…",
      "colorHint": "🎯 Question couleur : plus difficile, moins de temps et pas de vol.",
      "colorHintOther": "🎯 Question couleur de {name} : pas de vol cette fois.",
      "flashHint": "⚡ Éclair : la bonne réponse la plus rapide rapporte un point !",
      "paused": "En pause",
      "wakeTip": "Astuce : allonge le délai de verrouillage de l'écran du téléphone. S'il se verrouille, tu retrouveras la partie en le déverrouillant.",
      "pRight": [
        "« Très bien ! », dit Michael Knowledge.",
        "« C'est ça ! », dit Michael Knowledge.",
        "« Je savais que tu savais ! », dit Michael Knowledge."
      ],
      "pWrong": [
        "« Presque… la prochaine fois ! », dit Michael Knowledge.",
        "« C'est comme ça qu'on apprend », dit Michael Knowledge.",
        "« Elle était difficile », dit Michael Knowledge."
      ],
      "pLate": [
        "« Temps écoulé ! », dit Michael Knowledge.",
        "« Plus vite la prochaine fois », dit Michael Knowledge."
      ],
      "pTips": [
        "Michael Knowledge dit : les questions s'adaptent à ton âge.",
        "Michael Knowledge dit : si le joueur dont c'est le tour se trompe, réponds vite pour lui voler un point.",
        "Michael Knowledge dit : 3 bonnes réponses dans une catégorie, et cette couleur est à toi."
      ],
      "send": "Envoyer",
      "orderHint": "Touche dans l'ordre : d'abord « {a} », à la fin « {b} »",
      "mapHint": "Touche l'endroit sur la carte, puis Envoyer",
      "mapOff": "Ton point était à {n} km",
      "yourGuess": "Ta réponse : {v}",
      "turnMine": "À toi, {name} !",
      "turnMineSub": "Choisis une catégorie",
      "turnVote": "On vote !",
      "turnVoteSub": "Choisis la catégorie la plus difficile pour la finale de {name}",
      "rankPos": "Place {pos} sur {n}",
      "rankLead": "Tu es en tête !",
      "rankTie": "Tu es à égalité en tête",
      "rankLeader": "en tête : {name} ({a} 🎨)",
      "themeMine": "Tu as {n} bonnes réponses ({total} questions)",
      "coopLine": "Famille {f} · Michael Knowledge {m}",
      "coopWinPhone": "Vous avez battu Michael Knowledge !",
      "coopLosePhone": "Cette fois, Michael Knowledge gagne",
      "learnedPhone": "Aujourd'hui, tu as découvert {n} sujets :",
      "hostBar": "Commandes de l'hôte",
      "cStart": "Commencer",
      "cPause": "Pause",
      "cResume": "Reprendre",
      "cNext": "Suivant",
      "cSkip": "Corriger",
      "cAgain": "Rejouer",
      "cLobby": "Retour à la salle",
      "sndOn": "Activer les sons",
      "sndOff": "Couper le son",
      "famePhone": "Du nouveau dans ton Panthéon :",
      "readLaterShort": "Lire plus tard"
    },
    "pt": {
      "join": "Entrar no jogo",
      "code": "Código da sala (aparece na TV)",
      "who": "Quem é você?",
      "other": "Outra pessoa",
      "name": "O seu nome",
      "go": "Entrar",
      "waitTitle": "Já está dentro, {name}!",
      "waitText": "Olhe para a TV: o jogo começa já a seguir.",
      "sent": "Resposta enviada. À espera dos outros…",
      "timeUp": "O teu tempo acabou! À espera dos outros…",
      "right": "Certo!",
      "wrong": "Ups!",
      "none": "Sem resposta",
      "rightText": "+{gain} pontos",
      "wrongText": "A resposta era: {ans}",
      "points": "Tem {n} pontos",
      "closed": "O jogo terminou",
      "closedText": "Quando começar um novo na TV, leia o novo código.",
      "kicked": "Já não está no jogo. Pode voltar a entrar.",
      "retry": "Voltar a entrar",
      "leave": "Sair",
      "leaveSure": "Sair? Toque outra vez",
      "e_bad_code": "Esse código não é o da TV.",
      "e_full": "O jogo está cheio (8 jogadores).",
      "e_taken": "Esse jogador já está ligado noutro telemóvel.",
      "e_no_name": "Escreva o seu nome.",
      "e_too_many": "Demasiadas tentativas. Espere um minuto.",
      "e_closed": "Não há nenhum jogo aberto.",
      "e_net": "Não foi possível chegar à TV. Está no mesmo Wi-Fi?",
      "reconnecting": "A ligar de novo…",
      "chooseMine": "É a sua vez! Escolha uma categoria",
      "chooseOther": "{name} está a escolher uma categoria…",
      "turnOf": "Vez de {name}",
      "stealHint": "Se {name} errar, responda depressa e roube um passo!",
      "yourTurn": "É a sua vez: acerte para avançar.",
      "fruits": "Tens {n} de {target} cores",
      "youWin": "Ganhou!",
      "winnerIs": "{name} ganhou!",
      "finalGo": "Vamos à pergunta final!",
      "band": "Que idade tem? (as perguntas adaptam-se à sua idade)",
      "e_no_band": "Escolha a sua idade.",
      "bands": {
        "kids": "Até 11",
        "teen": "De 12 a 16",
        "adult": "17 ou mais"
      },
      "teamName": "Nome da equipa",
      "teamBand": "Idade da equipa (a do mais novo)",
      "readLater": "📖 Ler mais tarde: “{t}”",
      "readSaved": "✓ Guardado nos seus artigos",
      "readErr": "Não foi possível guardar",
      "voteMine": "Vota na categoria mais difícil para a final de {name}",
      "voted": "Voto enviado. À espera dos outros…",
      "colorHint": "🎯 Pergunta de cor: mais difícil, menos tempo e sem roubo.",
      "colorHintOther": "🎯 Pergunta de cor de {name}: desta vez não há roubo.",
      "flashHint": "⚡ Relâmpago: o mais rápido a acertar ganha um ponto!",
      "paused": "Em pausa",
      "wakeTip": "Dica: aumenta o tempo de bloqueio do ecrã do telemóvel. Se bloquear, ao voltar continuas no jogo.",
      "pRight": [
        "«Muito bem!», diz o Michael Knowledge.",
        "«É isso!», diz o Michael Knowledge.",
        "«Eu sabia que sabias!», diz o Michael Knowledge."
      ],
      "pWrong": [
        "«Quase… fica para a próxima!», diz o Michael Knowledge.",
        "«É assim que se aprende», diz o Michael Knowledge.",
        "«Era difícil», diz o Michael Knowledge."
      ],
      "pLate": [
        "«Acabou o tempo!», diz o Michael Knowledge.",
        "«Para a próxima, mais depressa», diz o Michael Knowledge."
      ],
      "pTips": [
        "O Michael Knowledge diz: as perguntas ajustam-se à tua idade.",
        "O Michael Knowledge diz: se quem tem a vez falhar, acerta depressa e roubas-lhe um ponto.",
        "O Michael Knowledge diz: com 3 respostas certas numa categoria, essa cor é tua."
      ],
      "send": "Enviar",
      "orderHint": "Toca por ordem: primeiro «{a}», no fim «{b}»",
      "mapHint": "Toca no sítio do mapa e depois em Enviar",
      "mapOff": "O teu ponto estava a {n} km",
      "yourGuess": "A tua resposta: {v}",
      "turnMine": "É a tua vez, {name}!",
      "turnMineSub": "Escolhe uma categoria",
      "turnVote": "Hora de votar!",
      "turnVoteSub": "Escolhe a categoria mais difícil para a final de {name}",
      "rankPos": "Lugar {pos} de {n}",
      "rankLead": "Vais à frente!",
      "rankTie": "Estás empatado na frente",
      "rankLeader": "à frente: {name} ({a} 🎨)",
      "themeMine": "Tens {n} certas ({total} perguntas)",
      "coopLine": "Família {f} · Michael Knowledge {m}",
      "coopWinPhone": "Venceram Michael Knowledge!",
      "coopLosePhone": "Desta vez ganha Michael Knowledge",
      "learnedPhone": "Hoje aprendeste sobre {n} temas:",
      "hostBar": "Comandos do anfitrião",
      "cStart": "Começar",
      "cPause": "Pausa",
      "cResume": "Continuar",
      "cNext": "Seguinte",
      "cSkip": "Corrigir já",
      "cAgain": "Outro jogo",
      "cLobby": "Voltar à sala",
      "sndOn": "Ligar sons",
      "sndOff": "Silenciar",
      "famePhone": "Novidades na tua Galeria da fama:",
      "readLaterShort": "Ler depois"
    },
    "it": {
      "join": "Entra nella partita",
      "code": "Codice stanza (lo vedi sulla TV)",
      "who": "Chi sei?",
      "other": "Un'altra persona",
      "name": "Il tuo nome",
      "go": "Entra",
      "waitTitle": "Sei dentro, {name}!",
      "waitText": "Guarda la TV: la partita inizia tra poco.",
      "sent": "Risposta inviata. Aspetta gli altri…",
      "timeUp": "Il tuo tempo è finito! Aspettiamo gli altri…",
      "right": "Giusto!",
      "wrong": "Ops!",
      "none": "Nessuna risposta",
      "rightText": "+{gain} punti",
      "wrongText": "La risposta era: {ans}",
      "points": "Hai {n} punti",
      "closed": "La partita è finita",
      "closedText": "Quando ne inizia una nuova sulla TV, inquadra il nuovo codice.",
      "kicked": "Non sei più nella partita. Puoi rientrare.",
      "retry": "Rientra",
      "leave": "Esci",
      "leaveSure": "Uscire? Tocca di nuovo",
      "e_bad_code": "Quel codice non è quello della TV.",
      "e_full": "La partita è piena (8 giocatori).",
      "e_taken": "Quel giocatore è già connesso da un altro telefono.",
      "e_no_name": "Scrivi il tuo nome.",
      "e_too_many": "Troppi tentativi. Aspetta un minuto.",
      "e_closed": "Non c'è nessuna partita aperta.",
      "e_net": "Non riesco a raggiungere la TV. Sei sullo stesso Wi-Fi?",
      "reconnecting": "Riconnessione…",
      "chooseMine": "Tocca a te! Scegli una categoria",
      "chooseOther": "{name} sta scegliendo una categoria…",
      "turnOf": "Turno di {name}",
      "stealHint": "Se {name} sbaglia, rispondi veloce e ruba un passo!",
      "yourTurn": "È il tuo turno: se indovini, avanzi.",
      "fruits": "Hai {n} colori su {target}",
      "youWin": "Hai vinto!",
      "winnerIs": "Vince {name}!",
      "finalGo": "Vai con la domanda finale!",
      "band": "Quanti anni hai? (le domande sono adatte alla tua età)",
      "e_no_band": "Scegli la tua età.",
      "bands": {
        "kids": "Fino a 11 anni",
        "teen": "Da 12 a 16 anni",
        "adult": "17 anni o più"
      },
      "teamName": "Nome della squadra",
      "teamBand": "Età della squadra (quella del più piccolo)",
      "readLater": "📖 Leggi dopo: «{t}»",
      "readSaved": "✓ Salvato nei tuoi articoli",
      "readErr": "Impossibile salvarlo",
      "voteMine": "Vota la categoria più difficile per la finale di {name}",
      "voted": "Voto inviato. In attesa degli altri…",
      "colorHint": "🎯 Domanda colore: più difficile, meno tempo e senza furto.",
      "colorHintOther": "🎯 Domanda colore di {name}: stavolta niente furto.",
      "flashHint": "⚡ Lampo: il più veloce a indovinare guadagna un punto!",
      "paused": "In pausa",
      "wakeTip": "Consiglio: allunga il tempo di blocco dello schermo del telefono. Se si blocca, quando lo riapri sei ancora in partita.",
      "pRight": [
        "«Molto bene!», dice Michael Knowledge.",
        "«Proprio così!», dice Michael Knowledge.",
        "«Lo sapevo che lo sapevi!», dice Michael Knowledge."
      ],
      "pWrong": [
        "«Quasi… alla prossima!», dice Michael Knowledge.",
        "«Così si impara», dice Michael Knowledge.",
        "«Era difficile», dice Michael Knowledge."
      ],
      "pLate": [
        "«Tempo scaduto!», dice Michael Knowledge.",
        "«La prossima volta, più veloce», dice Michael Knowledge."
      ],
      "pTips": [
        "Michael Knowledge dice: le domande si adattano alla tua età.",
        "Michael Knowledge dice: se sbaglia chi ha il turno, rispondi giusto per primo e gli rubi un punto.",
        "Michael Knowledge dice: con 3 risposte giuste in una categoria, quel colore è tuo."
      ],
      "send": "Invia",
      "orderHint": "Tocca in ordine: prima «{a}», alla fine «{b}»",
      "mapHint": "Tocca il punto sulla mappa, poi Invia",
      "mapOff": "Il tuo punto era a {n} km",
      "yourGuess": "La tua risposta: {v}",
      "turnMine": "Tocca a te, {name}!",
      "turnMineSub": "Scegli una categoria",
      "turnVote": "Si vota!",
      "turnVoteSub": "Scegli la categoria più difficile per la finale di {name}",
      "rankPos": "Posto {pos} su {n}",
      "rankLead": "Sei in testa!",
      "rankTie": "Sei in testa a pari merito",
      "rankLeader": "in testa: {name} ({a} 🎨)",
      "themeMine": "Hai {n} risposte giuste ({total} domande)",
      "coopLine": "Famiglia {f} · Michael Knowledge {m}",
      "coopWinPhone": "Avete battuto Michael Knowledge!",
      "coopLosePhone": "Stavolta vince Michael Knowledge",
      "learnedPhone": "Oggi hai imparato qualcosa su {n} argomenti:",
      "hostBar": "Comandi dell'host",
      "cStart": "Inizia",
      "cPause": "Pausa",
      "cResume": "Riprendi",
      "cNext": "Avanti",
      "cSkip": "Correggi ora",
      "cAgain": "Un'altra partita",
      "cLobby": "Torna alla stanza",
      "sndOn": "Attiva i suoni",
      "sndOff": "Silenzia",
      "famePhone": "Novità nel tuo Albo d'oro:",
      "readLaterShort": "Leggi dopo"
    },
    "de": {
      "join": "Dem Spiel beitreten",
      "code": "Raumcode (steht auf dem Fernseher)",
      "who": "Wer bist du?",
      "other": "Jemand anderes",
      "name": "Dein Name",
      "go": "Beitreten",
      "waitTitle": "Du bist dabei, {name}!",
      "waitText": "Schau auf den Fernseher: Das Spiel geht gleich los.",
      "sent": "Antwort gesendet. Warte auf die anderen …",
      "timeUp": "Deine Zeit ist um! Wir warten auf die anderen …",
      "right": "Richtig!",
      "wrong": "Hoppla!",
      "none": "Keine Antwort",
      "rightText": "+{gain} Punkte",
      "wrongText": "Die Antwort war: {ans}",
      "points": "Du hast {n} Punkte",
      "closed": "Das Spiel ist vorbei",
      "closedText": "Wenn auf dem Fernseher ein neues startet, scanne den neuen Code.",
      "kicked": "Du bist nicht mehr im Spiel. Du kannst wieder beitreten.",
      "retry": "Wieder beitreten",
      "leave": "Verlassen",
      "leaveSure": "Verlassen? Tipp noch mal",
      "e_bad_code": "Das ist nicht der Code vom Fernseher.",
      "e_full": "Das Spiel ist voll (8 Spieler).",
      "e_taken": "Dieser Spieler ist schon auf einem anderen Handy verbunden.",
      "e_no_name": "Gib deinen Namen ein.",
      "e_too_many": "Zu viele Versuche. Warte eine Minute.",
      "e_closed": "Es ist kein Spiel offen.",
      "e_net": "Der Fernseher ist nicht erreichbar. Bist du im selben WLAN?",
      "reconnecting": "Verbinde neu …",
      "chooseMine": "Du bist dran! Wähl eine Kategorie",
      "chooseOther": "{name} wählt eine Kategorie …",
      "turnOf": "{name} ist dran",
      "stealHint": "Wenn {name} falsch liegt, antworte schnell und klau einen Schritt!",
      "yourTurn": "Du bist dran: Antworte richtig, um weiterzukommen.",
      "fruits": "Du hast {n} von {target} Farben",
      "youWin": "Du hast gewonnen!",
      "winnerIs": "{name} gewinnt!",
      "finalGo": "Auf zur Finalfrage!",
      "band": "Wie alt bist du? (Die Fragen passen zu deinem Alter)",
      "e_no_band": "Wähl dein Alter.",
      "bands": {
        "kids": "Bis 11",
        "teen": "12 bis 16",
        "adult": "17 oder älter"
      },
      "teamName": "Teamname",
      "teamBand": "Alter des Teams (das des jüngsten Mitglieds)",
      "readLater": "📖 Später lesen: „{t}“",
      "readSaved": "✓ In deinen Artikeln gespeichert",
      "readErr": "Konnte nicht gespeichert werden",
      "voteMine": "Stimme für die schwierigste Kategorie für das Finale von {name}",
      "voted": "Stimme abgegeben. Wir warten auf die anderen…",
      "colorHint": "🎯 Farbfrage: schwerer, weniger Zeit und kein Klauen.",
      "colorHintOther": "🎯 Farbfrage von {name}: Diesmal darf nicht geklaut werden.",
      "flashHint": "⚡ Blitz: Die schnellste richtige Antwort bringt einen Punkt!",
      "paused": "Pause",
      "wakeTip": "Tipp: Stelle die Bildschirmsperre deines Handys auf eine längere Zeit. Sperrt es sich, bist du nach dem Entsperren wieder im Spiel.",
      "pRight": [
        "„Sehr gut!“, sagt Michael Knowledge.",
        "„Genau so!“, sagt Michael Knowledge.",
        "„Ich wusste, dass du es weißt!“, sagt Michael Knowledge."
      ],
      "pWrong": [
        "„Fast… beim nächsten Mal!“, sagt Michael Knowledge.",
        "„So lernt man“, sagt Michael Knowledge.",
        "„Die war schwer“, sagt Michael Knowledge."
      ],
      "pLate": [
        "„Die Zeit ist um!“, sagt Michael Knowledge.",
        "„Nächstes Mal schneller“, sagt Michael Knowledge."
      ],
      "pTips": [
        "Michael Knowledge sagt: Die Fragen passen sich deinem Alter an.",
        "Michael Knowledge sagt: Liegt der Spieler am Zug falsch, antworte schnell und stiehl ihm einen Punkt.",
        "Michael Knowledge sagt: 3 richtige Antworten in einer Kategorie, und die Farbe gehört dir."
      ],
      "send": "Senden",
      "orderHint": "Tippe der Reihe nach: zuerst „{a}“, zuletzt „{b}“",
      "mapHint": "Tippe die Stelle auf der Karte an, dann Senden",
      "mapOff": "Dein Punkt war {n} km entfernt",
      "yourGuess": "Deine Antwort: {v}",
      "turnMine": "Du bist dran, {name}!",
      "turnMineSub": "Wähle eine Kategorie",
      "turnVote": "Abstimmen!",
      "turnVoteSub": "Wähle die schwerste Kategorie für das Finale von {name}",
      "rankPos": "Platz {pos} von {n}",
      "rankLead": "Du führst!",
      "rankTie": "Du teilst dir die Führung",
      "rankLeader": "vorn: {name} ({a} 🎨)",
      "themeMine": "Du hast {n} richtig ({total} Fragen)",
      "coopLine": "Familie {f} · Michael Knowledge {m}",
      "coopWinPhone": "Ihr habt Michael Knowledge geschlagen!",
      "coopLosePhone": "Diesmal gewinnt Michael Knowledge",
      "learnedPhone": "Heute hast du {n} Themen kennengelernt:",
      "hostBar": "Steuerung für Gastgeber",
      "cStart": "Starten",
      "cPause": "Pause",
      "cResume": "Weiter",
      "cNext": "Nächste",
      "cSkip": "Jetzt auflösen",
      "cAgain": "Noch eine Runde",
      "cLobby": "Zurück zum Warteraum",
      "sndOn": "Töne an",
      "sndOff": "Stumm",
      "famePhone": "Neu in deiner Ruhmeshalle:",
      "readLaterShort": "Später lesen"
    },
    "zh": {
      "join": "加入游戏",
      "code": "房间码（显示在电视上）",
      "who": "你是谁？",
      "other": "其他人",
      "name": "你的名字",
      "go": "加入",
      "waitTitle": "你已加入，{name}！",
      "waitText": "看电视：游戏马上开始。",
      "sent": "答案已发送。等待其他人……",
      "timeUp": "你的时间到了！正在等其他人……",
      "right": "答对了！",
      "wrong": "哎呀！",
      "none": "未作答",
      "rightText": "+{gain} 分",
      "wrongText": "正确答案是：{ans}",
      "points": "你有 {n} 分",
      "closed": "游戏结束了",
      "closedText": "电视上开始新游戏时，请扫描新的二维码。",
      "kicked": "你已不在游戏中。可以重新加入。",
      "retry": "重新加入",
      "leave": "退出",
      "leaveSure": "要退出吗？再点一次",
      "e_bad_code": "这个房间码和电视上的不一样。",
      "e_full": "游戏已满（8 位玩家）。",
      "e_taken": "这位玩家已经在另一部手机上连接了。",
      "e_no_name": "请输入你的名字。",
      "e_too_many": "尝试次数太多。请等一分钟。",
      "e_closed": "目前没有打开的游戏。",
      "e_net": "连不上电视。你连的是同一个 Wi-Fi 吗？",
      "reconnecting": "正在重新连接……",
      "chooseMine": "轮到你了！选一个类别",
      "chooseOther": "{name} 正在选类别……",
      "turnOf": "轮到 {name}",
      "stealHint": "如果 {name} 答错，快速答对就能抢一步！",
      "yourTurn": "轮到你了：答对就能前进。",
      "fruits": "你已有 {n}/{target} 种颜色",
      "youWin": "你赢了！",
      "winnerIs": "{name} 赢了！",
      "finalGo": "冲向决胜题！",
      "band": "你几岁？（题目会配合你的年龄）",
      "e_no_band": "请选择你的年龄。",
      "bands": {
        "kids": "11 岁及以下",
        "teen": "12 到 16 岁",
        "adult": "17 岁及以上"
      },
      "teamName": "队名",
      "teamBand": "队伍年龄（按最小的成员算）",
      "readLater": "📖 稍后阅读：“{t}”",
      "readSaved": "✓ 已保存到你的文章",
      "readErr": "保存失败",
      "voteMine": "为 {name} 的决胜题投票选出最难的类别",
      "voted": "已投票。等待其他人……",
      "colorHint": "🎯 颜色题：更难、时间更短，不能抢答。",
      "colorHintOther": "🎯 {name} 的颜色题：这次不能抢答。",
      "flashHint": "⚡ 闪电题：最快答对的人得 1 分！",
      "paused": "已暂停",
      "wakeTip": "提示：把手机的自动锁屏时间调长一些。即使锁屏了，解锁后也会回到游戏中。",
      "pRight": [
        "“答得好！”Michael Knowledge 说。",
        "“就是这样！”Michael Knowledge 说。",
        "“我就知道你知道！”Michael Knowledge 说。"
      ],
      "pWrong": [
        "“差一点……下次加油！”Michael Knowledge 说。",
        "“学习就是这样。”Michael Knowledge 说。",
        "“这题挺难的。”Michael Knowledge 说。"
      ],
      "pLate": [
        "“时间到！”Michael Knowledge 说。",
        "“下次快一点。”Michael Knowledge 说。"
      ],
      "pTips": [
        "Michael Knowledge 说：题目会按你的年龄调整。",
        "Michael Knowledge 说：轮到的人答错时，你快速答对就能抢走一分。",
        "Michael Knowledge 说：在一个类别答对 3 题，那个颜色就归你。"
      ],
      "send": "发送",
      "orderHint": "按顺序点击：先“{a}”，最后“{b}”",
      "mapHint": "在地图上点出位置，然后点“发送”",
      "mapOff": "你的点相差 {n} 公里",
      "yourGuess": "你的答案：{v}",
      "turnMine": "轮到你了，{name}！",
      "turnMineSub": "选择一个类别",
      "turnVote": "投票时间！",
      "turnVoteSub": "为 {name} 的决赛选出最难的类别",
      "rankPos": "第 {pos} 名，共 {n} 人",
      "rankLead": "你领先了！",
      "rankTie": "你并列第一",
      "rankLeader": "领先：{name}（{a} 🎨）",
      "themeMine": "你已答对 {n} 题（共 {total} 题）",
      "coopLine": "全家 {f} · Michael Knowledge {m}",
      "coopWinPhone": "你们战胜了 Michael Knowledge！",
      "coopLosePhone": "这次 Michael Knowledge 获胜",
      "learnedPhone": "今天你了解了 {n} 个主题：",
      "hostBar": "主持人控制",
      "cStart": "开始",
      "cPause": "暂停",
      "cResume": "继续",
      "cNext": "下一题",
      "cSkip": "立即揭晓",
      "cAgain": "再来一局",
      "cLobby": "返回等候室",
      "sndOn": "打开声音",
      "sndOff": "静音",
      "famePhone": "你的名人堂新动态：",
      "readLaterShort": "稍后阅读"
    },
    "hi": {
      "join": "गेम में जुड़ें",
      "code": "रूम कोड (टीवी पर दिख रहा है)",
      "who": "आप कौन हैं?",
      "other": "कोई और",
      "name": "आपका नाम",
      "go": "जुड़ें",
      "waitTitle": "आप जुड़ गए, {name}!",
      "waitText": "टीवी देखें: गेम जल्द ही शुरू होगा।",
      "sent": "जवाब भेज दिया। बाकियों का इंतज़ार है…",
      "timeUp": "तुम्हारा समय ख़त्म! बाकी लोगों का इंतज़ार…",
      "right": "सही!",
      "wrong": "अरे!",
      "none": "कोई जवाब नहीं",
      "rightText": "+{gain} अंक",
      "wrongText": "सही जवाब था: {ans}",
      "points": "आपके {n} अंक हैं",
      "closed": "गेम खत्म हो गया",
      "closedText": "जब टीवी पर नया गेम शुरू हो, तो नया कोड स्कैन करें।",
      "kicked": "अब आप गेम में नहीं हैं। आप फिर से जुड़ सकते हैं।",
      "retry": "फिर से जुड़ें",
      "leave": "छोड़ें",
      "leaveSure": "छोड़ना है? फिर से दबाएँ",
      "e_bad_code": "यह कोड टीवी वाले कोड से मेल नहीं खाता।",
      "e_full": "गेम भर गया है (8 खिलाड़ी)।",
      "e_taken": "यह खिलाड़ी पहले से किसी दूसरे फ़ोन पर जुड़ा है।",
      "e_no_name": "अपना नाम लिखें।",
      "e_too_many": "बहुत ज़्यादा कोशिशें। एक मिनट रुकें।",
      "e_closed": "कोई गेम खुला नहीं है।",
      "e_net": "टीवी तक पहुँच नहीं हो पा रही। क्या आप उसी Wi-Fi पर हैं?",
      "reconnecting": "फिर से जुड़ रहे हैं…",
      "chooseMine": "आपकी बारी! एक श्रेणी चुनें",
      "chooseOther": "{name} श्रेणी चुन रहा है…",
      "turnOf": "{name} की बारी",
      "stealHint": "अगर {name} गलत हो, तो जल्दी सही जवाब दें और एक कदम छीन लें!",
      "yourTurn": "आपकी बारी है: सही जवाब दें और आगे बढ़ें।",
      "fruits": "आपके पास {target} में से {n} रंग हैं",
      "youWin": "आप जीत गए!",
      "winnerIs": "{name} जीत गया!",
      "finalGo": "आख़िरी सवाल की ओर!",
      "band": "आपकी उम्र कितनी है? (सवाल आपकी उम्र के हिसाब से होंगे)",
      "e_no_band": "अपनी उम्र चुनें।",
      "bands": {
        "kids": "11 साल तक",
        "teen": "12 से 16 साल",
        "adult": "17 साल या ज़्यादा"
      },
      "teamName": "टीम का नाम",
      "teamBand": "टीम की उम्र (सबसे छोटे सदस्य की)",
      "readLater": "📖 बाद में पढ़ें: “{t}”",
      "readSaved": "✓ आपके लेखों में सहेजा गया",
      "readErr": "सहेजा नहीं जा सका",
      "voteMine": "{name} के फ़ाइनल के लिए सबसे कठिन श्रेणी को वोट दें",
      "voted": "वोट भेज दिया। बाक़ियों का इंतज़ार…",
      "colorHint": "🎯 रंग का सवाल: ज़्यादा कठिन, कम समय और कोई छीनना नहीं।",
      "colorHintOther": "🎯 {name} का रंग का सवाल: इस बार छीनना नहीं।",
      "flashHint": "⚡ बिजली सवाल: सबसे तेज़ सही जवाब को एक अंक!",
      "paused": "रुका हुआ",
      "wakeTip": "सुझाव: अपने फ़ोन की स्क्रीन लॉक होने का समय बढ़ा दें। लॉक हो जाए तो खोलने पर आप फिर गेम में होंगे।",
      "pRight": [
        "Michael Knowledge कहते हैं: “बहुत बढ़िया!”",
        "Michael Knowledge कहते हैं: “यही तो!”",
        "Michael Knowledge कहते हैं: “मुझे पता था कि तुम्हें पता है!”"
      ],
      "pWrong": [
        "Michael Knowledge कहते हैं: “बस ज़रा-सा… अगली बार!”",
        "Michael Knowledge कहते हैं: “ऐसे ही तो सीखते हैं।”",
        "Michael Knowledge कहते हैं: “वह मुश्किल था।”"
      ],
      "pLate": [
        "Michael Knowledge कहते हैं: “समय ख़त्म!”",
        "Michael Knowledge कहते हैं: “अगली बार थोड़ा जल्दी।”"
      ],
      "pTips": [
        "Michael Knowledge कहते हैं: सवाल तुम्हारी उम्र के हिसाब से आते हैं।",
        "Michael Knowledge कहते हैं: अगर बारी वाला चूक जाए, तो जल्दी सही जवाब दो और एक अंक छीन लो।",
        "Michael Knowledge कहते हैं: किसी श्रेणी में 3 सही जवाब, और वह रंग तुम्हारा।"
      ],
      "send": "भेजो",
      "orderHint": "क्रम से छुओ: पहले “{a}”, आख़िर में “{b}”",
      "mapHint": "नक्शे पर जगह छुओ, फिर भेजो दबाओ",
      "mapOff": "तुम्हारा बिंदु {n} किमी दूर था",
      "yourGuess": "तुम्हारा जवाब: {v}",
      "turnMine": "तुम्हारी बारी, {name}!",
      "turnMineSub": "एक श्रेणी चुनो",
      "turnVote": "वोट करने का समय!",
      "turnVoteSub": "{name} के फ़ाइनल के लिए सबसे कठिन श्रेणी चुनो",
      "rankPos": "{n} में से {pos}वाँ स्थान",
      "rankLead": "तुम सबसे आगे हो!",
      "rankTie": "तुम पहले स्थान पर बराबरी पर हो",
      "rankLeader": "सबसे आगे: {name} ({a} 🎨)",
      "themeMine": "आपके {n} सही ({total} प्रश्न)",
      "coopLine": "परिवार {f} · Michael Knowledge {m}",
      "coopWinPhone": "आपने Michael Knowledge को हरा दिया!",
      "coopLosePhone": "इस बार Michael Knowledge जीत गए",
      "learnedPhone": "आज आपने {n} विषयों के बारे में सीखा:",
      "hostBar": "मेज़बान के बटन",
      "cStart": "शुरू करें",
      "cPause": "रोकें",
      "cResume": "जारी रखें",
      "cNext": "अगला",
      "cSkip": "अभी जाँचें",
      "cAgain": "एक और खेल",
      "cLobby": "कमरे में लौटें",
      "sndOn": "आवाज़ चालू करें",
      "sndOff": "आवाज़ बंद",
      "famePhone": "आपके हॉल ऑफ़ फ़ेम में नया:",
      "readLaterShort": "बाद में पढ़ें"
    },
    "ar": {
      "join": "الانضمام إلى اللعبة",
      "code": "رمز الغرفة (يظهر على التلفاز)",
      "who": "من أنت؟",
      "other": "شخص آخر",
      "name": "اسمك",
      "go": "انضمام",
      "waitTitle": "أنت معنا يا {name}!",
      "waitText": "انظر إلى التلفاز: ستبدأ اللعبة قريبًا.",
      "sent": "أُرسلت الإجابة. بانتظار الآخرين…",
      "timeUp": "انتهى وقتك! بانتظار الآخرين…",
      "right": "صحيح!",
      "wrong": "أوه!",
      "none": "لا إجابة",
      "rightText": "+{gain} نقطة",
      "wrongText": "الإجابة كانت: {ans}",
      "points": "لديك {n} نقطة",
      "closed": "انتهت اللعبة",
      "closedText": "عندما تبدأ لعبة جديدة على التلفاز، امسح الرمز الجديد.",
      "kicked": "لم تعد في اللعبة. يمكنك الانضمام مجددًا.",
      "retry": "انضم مجددًا",
      "leave": "خروج",
      "leaveSure": "خروج؟ اضغط مرة أخرى",
      "e_bad_code": "هذا الرمز ليس الرمز الظاهر على التلفاز.",
      "e_full": "اللعبة ممتلئة (8 لاعبين).",
      "e_taken": "هذا اللاعب متصل بالفعل من هاتف آخر.",
      "e_no_name": "اكتب اسمك.",
      "e_too_many": "محاولات كثيرة جدًا. انتظر دقيقة.",
      "e_closed": "لا توجد لعبة مفتوحة.",
      "e_net": "تعذّر الوصول إلى التلفاز. هل أنت على شبكة Wi-Fi نفسها؟",
      "reconnecting": "جارٍ إعادة الاتصال…",
      "chooseMine": "دورك! اختر فئة",
      "chooseOther": "{name} يختار فئة…",
      "turnOf": "دور {name}",
      "stealHint": "إن أخطأ {name}، أجب بسرعة واخطف خطوة!",
      "yourTurn": "إنه دورك: أجب صحيحًا لتتقدم.",
      "fruits": "لديك {n} من {target} ألوان",
      "youWin": "لقد فزت!",
      "winnerIs": "الفوز لـ {name}!",
      "finalGo": "هيا إلى السؤال الأخير!",
      "band": "كم عمرك؟ (الأسئلة تناسب عمرك)",
      "e_no_band": "اختر عمرك.",
      "bands": {
        "kids": "حتى 11 سنة",
        "teen": "من 12 إلى 16 سنة",
        "adult": "17 سنة فأكثر"
      },
      "teamName": "اسم الفريق",
      "teamBand": "عمر الفريق (عمر أصغر عضو)",
      "readLater": "📖 اقرأ لاحقًا: «{t}»",
      "readSaved": "✓ حُفظ في مقالاتك",
      "readErr": "تعذّر الحفظ",
      "voteMine": "صوّت للفئة الأصعب في نهائي {name}",
      "voted": "تم إرسال صوتك. بانتظار الآخرين…",
      "colorHint": "🎯 سؤال اللون: أصعب، ووقت أقل، ولا خطف.",
      "colorHintOther": "🎯 سؤال اللون لـ {name}: لا خطف هذه المرة.",
      "flashHint": "⚡ سؤال خاطف: أسرع إجابة صحيحة تربح نقطة!",
      "paused": "متوقف مؤقتًا",
      "wakeTip": "نصيحة: أطِل مدة قفل الشاشة في هاتفك. إن قُفل، ستعود إلى اللعبة عند فتحه.",
      "pRight": [
        "«أحسنت!»، يقول Michael Knowledge.",
        "«هو ذاك!»، يقول Michael Knowledge.",
        "«كنت أعلم أنك تعرفها!»، يقول Michael Knowledge."
      ],
      "pWrong": [
        "«كدت تصيب… في المرة القادمة!»، يقول Michael Knowledge.",
        "«هكذا نتعلّم»، يقول Michael Knowledge.",
        "«كان سؤالًا صعبًا»، يقول Michael Knowledge."
      ],
      "pLate": [
        "«انتهى الوقت!»، يقول Michael Knowledge.",
        "«أسرع في المرة القادمة»، يقول Michael Knowledge."
      ],
      "pTips": [
        "يقول Michael Knowledge: الأسئلة تناسب عمرك.",
        "يقول Michael Knowledge: إن أخطأ صاحب الدور، أجب بسرعة وصحيحًا لتسرق نقطة.",
        "يقول Michael Knowledge: ثلاث إجابات صحيحة في فئة، فيصبح ذلك اللون لك."
      ],
      "send": "إرسال",
      "orderHint": "المس بالترتيب: أولًا «{a}»، وأخيرًا «{b}»",
      "mapHint": "المس المكان على الخريطة ثم اضغط إرسال",
      "mapOff": "كانت نقطتك على بُعد {n} كم",
      "yourGuess": "إجابتك: {v}",
      "turnMine": "دورك يا {name}!",
      "turnMineSub": "اختر فئة",
      "turnVote": "وقت التصويت!",
      "turnVoteSub": "اختر أصعب فئة لنهائي {name}",
      "rankPos": "المركز {pos} من {n}",
      "rankLead": "أنت في الصدارة!",
      "rankTie": "أنت متعادل في الصدارة",
      "rankLeader": "المتصدّر: {name} ({a} 🎨)",
      "themeMine": "لديك {n} إجابات صحيحة ({total} سؤالًا)",
      "coopLine": "العائلة {f} · Michael Knowledge {m}",
      "coopWinPhone": "لقد هزمتم Michael Knowledge!",
      "coopLosePhone": "هذه المرة يفوز Michael Knowledge",
      "learnedPhone": "تعرّفت اليوم على {n} موضوعات:",
      "hostBar": "تحكم المضيف",
      "cStart": "ابدأ",
      "cPause": "إيقاف مؤقت",
      "cResume": "تابع",
      "cNext": "التالي",
      "cSkip": "صحّح الآن",
      "cAgain": "لعبة أخرى",
      "cLobby": "العودة إلى الغرفة",
      "sndOn": "تشغيل الأصوات",
      "sndOff": "كتم الصوت",
      "famePhone": "جديد في قاعة مشاهيرك:",
      "readLaterShort": "اقرأ لاحقًا"
    },
    "ru": {
      "join": "Войти в игру",
      "code": "Код комнаты (на экране телевизора)",
      "who": "Кто ты?",
      "other": "Кто-то другой",
      "name": "Твоё имя",
      "go": "Войти",
      "waitTitle": "Ты в игре, {name}!",
      "waitText": "Смотри на телевизор: игра скоро начнётся.",
      "sent": "Ответ отправлен. Ждём остальных…",
      "timeUp": "Твоё время вышло! Ждём остальных…",
      "right": "Верно!",
      "wrong": "Ой!",
      "none": "Нет ответа",
      "rightText": "Очки: +{gain}",
      "wrongText": "Правильный ответ: {ans}",
      "points": "Твои очки: {n}",
      "closed": "Игра окончена",
      "closedText": "Когда на телевизоре начнётся новая игра, отсканируй новый код.",
      "kicked": "Ты больше не в игре. Можно войти снова.",
      "retry": "Войти снова",
      "leave": "Выйти",
      "leaveSure": "Выйти? Нажми ещё раз",
      "e_bad_code": "Это не тот код, что на телевизоре.",
      "e_full": "Игра заполнена (8 игроков).",
      "e_taken": "Этот игрок уже подключён с другого телефона.",
      "e_no_name": "Напиши своё имя.",
      "e_too_many": "Слишком много попыток. Подожди минуту.",
      "e_closed": "Сейчас нет открытой игры.",
      "e_net": "Не удаётся связаться с телевизором. Ты в той же сети Wi-Fi?",
      "reconnecting": "Переподключение…",
      "chooseMine": "Твой ход! Выбери категорию",
      "chooseOther": "{name} выбирает категорию…",
      "turnOf": "Ход: {name}",
      "stealHint": "Если {name} ошибётся, ответь быстро и перехвати шаг!",
      "yourTurn": "Твой ход: ответь верно, чтобы продвинуться.",
      "fruits": "У вас {n} из {target} цветов",
      "youWin": "Победа за тобой!",
      "winnerIs": "Побеждает {name}!",
      "finalGo": "Вперёд, к финальному вопросу!",
      "band": "Сколько тебе лет? (вопросы подбираются по возрасту)",
      "e_no_band": "Выбери свой возраст.",
      "bands": {
        "kids": "До 11 лет",
        "teen": "От 12 до 16 лет",
        "adult": "17 лет и старше"
      },
      "teamName": "Название команды",
      "teamBand": "Возраст команды (по самому младшему)",
      "readLater": "📖 Прочитать позже: «{t}»",
      "readSaved": "✓ Сохранено в твои статьи",
      "readErr": "Не удалось сохранить",
      "voteMine": "Выберите самую трудную категорию для финала {name}",
      "voted": "Голос отправлен. Ждём остальных…",
      "colorHint": "🎯 Цветной вопрос: сложнее, времени меньше, перехвата нет.",
      "colorHintOther": "🎯 Цветной вопрос для {name}: в этот раз перехватить нельзя.",
      "flashHint": "⚡ Молния: самый быстрый верный ответ приносит очко!",
      "paused": "Пауза",
      "wakeTip": "Совет: увеличьте время до блокировки экрана телефона. Если он заблокируется, после разблокировки вы вернётесь в игру.",
      "pRight": [
        "«Отлично!» — говорит Michael Knowledge.",
        "«Именно!» — говорит Michael Knowledge.",
        "«Я знал, что ты знаешь!» — говорит Michael Knowledge."
      ],
      "pWrong": [
        "«Почти… в следующий раз!» — говорит Michael Knowledge.",
        "«Так мы и учимся», — говорит Michael Knowledge.",
        "«Трудный был вопрос», — говорит Michael Knowledge."
      ],
      "pLate": [
        "«Время вышло!» — говорит Michael Knowledge.",
        "«В следующий раз — быстрее», — говорит Michael Knowledge."
      ],
      "pTips": [
        "Michael Knowledge говорит: вопросы подбираются по твоему возрасту.",
        "Michael Knowledge говорит: если игрок, чей ход, ошибётся, ответь быстрее всех — и заберёшь очко.",
        "Michael Knowledge говорит: три верных ответа в категории — и этот цвет твой."
      ],
      "send": "Отправить",
      "orderHint": "Нажимай по порядку: сначала «{a}», в конце «{b}»",
      "mapHint": "Отметь место на карте и нажми «Отправить»",
      "mapOff": "Твоя точка была в {n} км",
      "yourGuess": "Твой ответ: {v}",
      "turnMine": "Твой ход, {name}!",
      "turnMineSub": "Выбери категорию",
      "turnVote": "Голосуем!",
      "turnVoteSub": "Выбери самую трудную категорию для финала игрока {name}",
      "rankPos": "Место {pos} из {n}",
      "rankLead": "Ты лидируешь!",
      "rankTie": "Ты делишь первое место",
      "rankLeader": "лидер: {name} ({a} 🎨)",
      "themeMine": "Верных ответов: {n} (всего вопросов: {total})",
      "coopLine": "Семья {f} · Michael Knowledge {m}",
      "coopWinPhone": "Вы победили Michael Knowledge!",
      "coopLosePhone": "На этот раз побеждает Michael Knowledge",
      "learnedPhone": "Сегодня ты узнал(а) о новых темах ({n}):",
      "hostBar": "Пульт ведущего",
      "cStart": "Начать",
      "cPause": "Пауза",
      "cResume": "Продолжить",
      "cNext": "Дальше",
      "cSkip": "Проверить сейчас",
      "cAgain": "Ещё раз",
      "cLobby": "В комнату",
      "sndOn": "Включить звук",
      "sndOff": "Выключить звук",
      "famePhone": "Новое в твоём Зале славы:",
      "readLaterShort": "Прочитать потом"
    }
  };
  let LANG = (navigator.language || "en").slice(0, 2).toLowerCase();
  if (!TX[LANG]) LANG = "en";
  const t = (k, v) => {
    let s = (TX[LANG] || TX.en)[k] ?? TX.en[k] ?? k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.split(`{${a}}`).join(b);
    return s;
  };
  const $ = (id) => document.getElementById(id);

  // ── Sonidos del móvil (2026-12-19): apagados de serie; 🔊 en la cabecera, y se recuerda ──
  const SND_KEY = "wikiparty:psnd";
  let sndOn = false, actx = null;
  try { sndOn = localStorage.getItem(SND_KEY) === "1"; } catch (_) {}
  function beep(notes, type = "triangle", vol = 0.16) {
    if (!sndOn) return;
    try {
      actx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      let t0 = actx.currentTime + 0.01;
      for (const [f, d] of notes) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + d + 0.02);
        t0 += d * 0.8;
      }
    } catch (_) {}
  }
  const PS = {
    tap: () => beep([[880, 0.06]], "sine", 0.1),
    right: () => beep([[659, 0.1], [784, 0.1], [1047, 0.22]]),
    wrong: () => beep([[330, 0.16], [247, 0.3]], "sawtooth", 0.07),
    turn: () => beep([[523, 0.12], [784, 0.2]], "sine"),
    tick: () => beep([[1200, 0.04]], "square", 0.04),
  };
  function sndButton() {
    const b = $("mSnd");
    if (!b) return;
    b.textContent = sndOn ? "🔊" : "🔇";
    b.title = b.ariaLabel = sndOn ? t("sndOff") : t("sndOn");
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#mSnd")) return;
    sndOn = !sndOn;
    try { localStorage.setItem(SND_KEY, sndOn ? "1" : "0"); } catch (_) {}
    sndButton();
    PS.tap();
  });
  setTimeout(sndButton, 0);
  function setDir() {   // árabe: de derecha a izquierda
    document.documentElement.lang = LANG;
    document.documentElement.dir = ["ar", "he", "fa", "ur"].includes(LANG) ? "rtl" : "ltr";
  }
  setDir();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LETTERS = ["A", "B", "C", "D"];

  let code = (new URLSearchParams(location.search).get("c") || "").toUpperCase().slice(0, 4);
  let token = "";
  let ver = -1;
  let S = null;
  let pick = null;          // perfil elegido (id) o "guest"
  let profiles = [];
  let teamsMode = false;
  let band = null;          // franja elegida en el móvil (invitados o perfiles sin año)
  let loopId = 0;
  let timerRaf = 0;
  let shownQ = "";

  const tokKey = () => `wikiparty:${code}`;
  let shownScreen = "";
  function show(id) {
    for (const s of document.querySelectorAll(".m-screen")) s.hidden = s.id !== id;
    if (id !== shownScreen) {   // Michael Knowledge entra con un pequeño salto
      shownScreen = id;
      for (const f of document.querySelectorAll(`#${id} .m-face`)) { f.classList.remove("is-enter"); void f.offsetWidth; f.classList.add("is-enter"); }
    }
  }

  // ── «¡Te toca!» a pantalla completa ──────────────────────────────────────
  let turnKey = "", turnT = 0;
  function turnAlert(st) {
    const c = st.choose;
    if (st.phase !== "choose" || !c || !c.mine || c.done) return;
    const k = `${c.pid}:${c.vote}:${(c.options || []).map((o) => o.id).join()}:${(st.board || {}).turn}`;
    if (k === turnKey) return;
    turnKey = k;
    const finalist = pname(st, (st.board || {}).turn);
    $("mTurnTitle").textContent = c.vote ? t("turnVote") : t("turnMine", { name: st.me.name });
    $("mTurnText").textContent = c.vote ? t("turnVoteSub", { name: finalist }) : t("turnMineSub");
    $("mTurnFace").src = `/s/mk-${c.vote ? "complicidad" : "convencido"}.webp`;
    const el = $("mTurn");
    el.hidden = false;
    el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
    if (navigator.vibrate) try { navigator.vibrate([250, 120, 250]); } catch (_) {}
    PS.turn();
    clearTimeout(turnT);
    turnT = setTimeout(() => { el.hidden = true; }, 2400);
  }

  /** Tu puesto: por colores; desempatan los colores, no los puntos (esos son para el final). */
  function rankText(st) {
    const b = st.board;
    if (!b || !b.progress || b.mode === "coop") return "";
    if (b.mode === "theme") {
      const pts = (id) => (b.points || {})[id] || 0;
      const ps = st.players || [];
      if (ps.length < 2 || !Math.max(0, ...ps.map((p) => pts(p.id)))) return "";
      return t("rankPos", { pos: 1 + ps.filter((p) => pts(p.id) > pts(st.me.id)).length, n: ps.length });
    }
    const cols = (id) => (b.branches || []).filter((x) => (((b.progress || {})[id] || {})[x.id] || 0) >= b.steps).length;
    const ps = (st.players || []).map((p) => ({ id: p.id, name: p.name, c: cols(p.id) }));
    if (ps.length < 2) return "";
    const me = cols(st.me.id);
    const pos = 1 + ps.filter((p) => p.c > me).length;
    const top = Math.max(...ps.map((p) => p.c));
    if (top === 0) return "";   // nadie tiene colores todavía
    const leaders = ps.filter((p) => p.c === top);
    if (me === top) return leaders.length > 1 ? t("rankTie") : t("rankLead");
    const lead = leaders[0];
    return `${t("rankPos", { pos, n: ps.length })} · ${t("rankLeader", { name: lead.name, a: lead.c })}`;
  }

  function avatar(p) {
    if (p.uid && p.has_photo)
      return `<span class="m-av" style="background:${esc(p.color)}"><img alt="" src="/p/avatar/${esc(p.uid)}?token=${encodeURIComponent(token)}&c=${encodeURIComponent(code)}"></span>`;
    return `<span class="m-av" style="background:${esc(p.color)}">${esc((p.name || "?").trim().charAt(0).toUpperCase())}</span>`;
  }

  // ── Entrar ─────────────────────────────────────────────────────────────
  function joinTexts() {
    $("tJoin").textContent = t("join");
    $("tCode").textContent = t("code");
    $("tWho").textContent = t("who");
    $("tName").textContent = t("name");
    $("mGo").textContent = t("go");
  }

  async function loadProfiles() {
    const ul = $("mProfiles");
    profiles = [];
    if (code.length === 4) {
      try {
        const r = await fetch(`/p/profiles?c=${encodeURIComponent(code)}`);
        if (r.ok) { const j = await r.json(); profiles = j.profiles || []; teamsMode = !!j.teams; }
      } catch (_) {}
    }
    const tiles = profiles.map((p) => {
      const av = p.has_photo
        ? `<span class="m-av" style="background:${esc(p.color)}"><img alt="" src="/p/avatar/${esc(p.id)}?c=${encodeURIComponent(code)}"></span>`
        : `<span class="m-av" style="background:${esc(p.color)}">${esc(p.name.charAt(0).toUpperCase())}</span>`;
      return `<li><button type="button" data-pick="${esc(p.id)}" aria-pressed="${pick === p.id}">${av}<span class="m-pname">${esc(p.name)}</span></button></li>`;
    });
    tiles.push(`<li><button type="button" data-pick="guest" aria-pressed="${pick === "guest"}"><span class="m-av">?</span><span class="m-pname">${esc(t("other"))}</span></button></li>`);
    ul.innerHTML = tiles.join("");
    if (!pick || (pick !== "guest" && !profiles.some((p) => p.id === pick))) setPick(profiles.length ? null : "guest");
    $("tWho").hidden = teamsMode;
    $("mProfiles").hidden = teamsMode;
    $("tName").textContent = teamsMode ? t("teamName") : t("name");
    $("tBand").textContent = teamsMode ? t("teamBand") : t("band");
  }

  function setPick(v) {
    pick = v;
    for (const b of $("mProfiles").querySelectorAll("[data-pick]")) b.setAttribute("aria-pressed", String(b.dataset.pick === v));
    $("mGuestBox").hidden = v !== "guest";
    const prof = profiles.find((p) => p.id === v);
    const needBand = v === "guest" || (prof && !prof.band);
    $("mBandBox").hidden = !needBand;
    $("tBand").textContent = teamsMode ? t("teamBand") : t("band");
    $("mBands").innerHTML = ["kids", "teen", "adult"].map((b) =>
      `<button type="button" data-band="${b}" aria-pressed="${band === b}">${esc(t("bands")[b])}</button>`).join("");
    $("mGo").disabled = !v;
    if (v === "guest") setTimeout(() => $("mName").focus(), 0);
  }

  function showJoin(err) {
    joinTexts();
    show("mJoin");
    $("mLeave").hidden = true;
    $("mMe").innerHTML = "";
    $("mCode").value = code;
    $("mErr").hidden = !err;
    $("mErr").textContent = err || "";
    loadProfiles();
  }

  async function join(useToken) {
    $("mErr").hidden = true;
    const body = { code };
    if (useToken) body.token = useToken;
    else if (pick === "guest") body.name = $("mName").value.trim();
    else body.uid = pick;
    if (!useToken && band) body.band = band;
    if (!useToken && pick === "guest" && !body.name) { $("mErr").textContent = t("e_no_name"); $("mErr").hidden = false; return false; }
    if (!useToken && !$("mBandBox").hidden && !band) { $("mErr").textContent = t("e_no_band"); $("mErr").hidden = false; return false; }
    $("mGo").disabled = true;
    try {
      const r = await fetch("/p/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) {
        if (!useToken) { $("mErr").textContent = t(`e_${j.error || "net"}`); $("mErr").hidden = false; }
        return false;
      }
      token = j.token;
      try { localStorage.setItem(tokKey(), token); } catch (_) {}
      ver = -1;
      startLoop();
      return true;
    } catch (_) {
      if (!useToken) { $("mErr").textContent = t("e_net"); $("mErr").hidden = false; }
      return false;
    } finally {
      $("mGo").disabled = !pick;
    }
  }

  // ── Estado ─────────────────────────────────────────────────────────────
  function startLoop() {
    const id = ++loopId;
    (async () => {
      let fails = 0;
      while (id === loopId) {
        try {
          const r = await fetch(`/p/state?token=${encodeURIComponent(token)}&since=${ver}`);
          if (id !== loopId) return;
          if (r.status === 401) {
            const j = await r.json().catch(() => ({}));
            forget();
            if (j.error === "closed") showClosed(); else showJoin(t("kicked"));
            return;
          }
          if (!r.ok) throw new Error(String(r.status));
          fails = 0;
          render(await r.json());
        } catch (_) {
          fails++;
          if (fails === 2) $("mMe").textContent = t("reconnecting");
          await new Promise((res) => setTimeout(res, Math.min(5000, 800 * fails)));
        }
      }
    })();
  }

  function forget() {
    loopId++;
    token = "";
    try { localStorage.removeItem(tokKey()); } catch (_) {}
  }

  function render(st) {
    S = st; ver = st.ver;
    if (st.lang && TX[st.lang] && st.lang !== LANG) { LANG = st.lang; setDir(); }
    $("mMe").innerHTML = `${avatar(st.me)}<span>${esc(st.me.name)}</span>`;
    sndButton();
    $("mLeave").hidden = false;
    $("mLeave").textContent = t("leave");
    $("mPaused").hidden = !st.paused;
    $("tPaused").textContent = t("paused");
    renderStrip(st);
    renderHostBar(st);
    turnAlert(st);
    if (st.phase !== "choose") $("mTurn").hidden = true;
    if (st.phase === "lobby") {
      shownQ = "";
      show("mWait");
      $("mWaitTitle").textContent = t("waitTitle", { name: st.me.name });
      $("mWaitText").textContent = t("waitText");
      $("mWake").textContent = t("wakeTip");
      if (!tipT) { const tips = TX[LANG].pTips || TX.en.pTips; let k = 0; $("mTip").textContent = tips[0]; tipT = setInterval(() => { $("mTip").textContent = (TX[LANG].pTips || TX.en.pTips)[++k % tips.length]; }, 7000); }
      $("mPlayers").innerHTML = st.players.map((p) => `<li class="${p.online ? "" : "is-off"}">${avatar(p)}<span>${esc(p.name)}</span></li>`).join("");
    } else if (st.phase === "question") {
      renderQuestion(st);
    } else if (st.phase === "reveal") {
      renderResult(st);
    } else if (st.phase === "choose" && st.choose && st.choose.mine) {
      renderChoose(st);
    } else if (st.phase === "board" || st.phase === "choose") {
      renderBoard(st);
    } else if (st.phase === "end") {
      renderEnd(st);
    }
  }

  // ── Mis colores: tira de 8 casillas con 3 puntos cada una ───────────────
  const pname = (st, id) => ((st.players || []).find((p) => p.id === id) || {}).name || "?";
  const progOf = (st, b) => (((st.board || {}).progress || {})[st.me.id] || {})[b] || 0;
  function renderStrip(st) {
    const b = st.board;
    const el = $("mStrip");
    if (!b || st.phase === "lobby" || (b.mode && b.mode !== "classic" && b.mode !== "express")) { el.hidden = true; return; }
    // Solo los colores que ya tienes, con su icono; sin ninguno, la tira no sale
    const won = b.branches.filter((x) => progOf(st, x.id) >= b.steps);
    el.hidden = !won.length;
    el.innerHTML = won.map((x) => `<span class="m-sc is-full" style="--c:${esc(x.color)}" title="${esc(x.label)}">${window.WPIcon ? window.WPIcon.html(x.id, x.color, 22, x.emoji) : esc(x.emoji)}</span>`).join("");
  }
  function colorCount(st) {
    const b = st.board;
    if (!b) return "";
    if (b.mode === "theme") return t("themeMine", { n: (b.points || {})[st.me.id] || 0, total: b.qCount || 0 });
    if (b.mode === "coop") return t("coopLine", { f: b.fam || 0, m: b.mk || 0 });
    const n = b.branches.filter((x) => progOf(st, x.id) >= b.steps).length;
    return t("fruits", { n, target: b.target });
  }

  // ── El mando del anfitrión (2026-12-19): sus botones según el momento; sigue jugando igual ──
  function renderHostBar(st) {
    const el = $("mHostBar");
    let btns = [];
    if (st.host) {
      const ph = st.phase, pz = st.paused;
      if (ph === "lobby") btns = ["start"];
      else if (ph === "end") btns = ["again", "lobby"];
      else if (pz) btns = ["pause"];
      else if (ph === "question") btns = ["skip", "pause"];
      else if (ph === "reveal") btns = ["next", "pause"];
      else btns = ["pause"];
    }
    el.hidden = !btns.length;
    // Lo que dice Michael en la tele, también aquí (el anfitrión puede no estar mirando la pantalla)
    const say = $("mHostSay"), sy = st.host && st.board && st.board.say;
    say.hidden = !sy;
    if (sy && say.dataset.l !== sy.l) {
      say.dataset.l = sy.l;
      say.innerHTML = `<img alt="" src="/s/mk-${esc(/^[a-z]+$/.test(sy.e) ? sy.e : "explicativo")}.webp"><span>${esc(sy.l)}</span>`;
    }
    const lbl = { start: "cStart", pause: st.paused ? "cResume" : "cPause", next: "cNext", skip: "cSkip", again: "cAgain", lobby: "cLobby" };
    const key = btns.map((b) => b + lbl[b]).join();
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = `<span>🎮 ${esc(t("hostBar"))}</span>${btns.map((b) => `<button type="button" data-cmd="${b}">${esc(t(lbl[b]))}</button>`).join("")}`;
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("#mHostBar [data-cmd]");
    if (!b) return;
    b.disabled = true;
    try { await fetch("/p/host", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, cmd: b.dataset.cmd }) }); } catch (_) {}
    setTimeout(() => { b.disabled = false; }, 800);
  });

  function renderBoard(st) {
    shownQ = "";
    show("mBoard");
    const b = st.board || {};
    const mine = b.turn === st.me.id;
    $("mBoardTitle").textContent = st.phase === "choose" && st.choose
      ? (st.choose.vote ? (st.choose.title || "") : t("chooseOther", { name: pname(st, st.choose.pid) }))
      : (b.final && mine ? t("finalGo") : (b.title || t("turnOf", { name: pname(st, b.turn) })));
    $("mBoardMsg").textContent = b.msg || "";
    $("mBoardCount").textContent = colorCount(st);
    $("mBoardRank").textContent = rankText(st);
  }

  let chooseKey = "";
  function renderChoose(st) {
    shownQ = "";
    show("mChoose");
    const c = st.choose;
    const vote = !!c.vote;
    $("tChoose").textContent = vote ? t("voteMine", { name: pname(st, (st.board || {}).turn) }) : t("chooseMine");
    $("mVoted").hidden = !(vote && c.done);
    $("mVoted").textContent = t("voted");
    const k = `${c.pid}:${c.options.map((o) => o.id).join()}:${c.done}:${vote}`;
    if (chooseKey !== k) {
      chooseKey = k;
      const colors = Object.fromEntries(((st.board || {}).branches || []).map((x) => [x.id, x.color]));
      $("mBranches").innerHTML = c.options.map((o) => {
        const v = vote ? 0 : progOf(st, o.id);
        const dots = vote ? "" : Array.from({ length: (st.board || {}).steps || 3 }, (_, i) => `<i class="${i < v ? "on" : ""}"></i>`).join("");
        return `<button type="button" class="m-branch" data-b="${esc(o.id)}" style="--c:${esc(colors[o.id] || "#888")}"${c.done ? " disabled" : ""}>
          <span class="m-em">${window.WPIcon ? window.WPIcon.html(o.id, ((st.board && st.board.branches) || []).find((b) => b.id === o.id)?.color, 0, o.emoji) : esc(o.emoji)}</span><span>${esc(o.label)}</span><span class="m-step">${dots}</span></button>`;
      }).join("");
    }
    runTimer(c.remain_ms, c.seconds * 1000, $("mChooseBar"));
  }

  async function chooseBranch(id, btn) {
    if (!S || S.phase !== "choose" || !S.choose || !S.choose.mine || S.choose.done) return;
    S.choose.done = true;
    for (const b of $("mBranches").querySelectorAll("button")) b.disabled = true;
    if (btn) btn.classList.add("is-picked");
    if (S.choose.vote) { $("mVoted").hidden = false; $("mVoted").textContent = t("voted"); }
    if (navigator.vibrate) try { navigator.vibrate(30); } catch (_) {}
    try {
      await fetch("/p/choose", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, value: id }) });
    } catch (_) {}
  }

  function renderEnd(st) {
    shownQ = "";
    cancelAnimationFrame(timerRaf);
    show("mEnd");
    const b = st.board || {};
    const me = b.winner === st.me.id;
    $("mEndFace").src = `/s/mk-${me ? "entusiasta" : "conclusivo"}.webp`;
    $("mEndTitle").textContent = me ? t("youWin") : t("winnerIs", { name: pname(st, b.winner) });
    if (b.mode === "coop") { $("mEndFace").src = `/s/mk-${b.coopWon ? "sorprendido" : "divertido"}.webp`; $("mEndTitle").textContent = t(b.coopWon ? "coopWinPhone" : "coopLosePhone"); }
    // Lo aprendido hoy, con «Leer luego» para cada tema (perfiles con WikiÁlbum)
    const L = b.learned || [];
    const key = L.join("|");
    if ($("mLearned").dataset.key !== key) {
      $("mLearned").dataset.key = key;
      $("mLearned").hidden = !L.length;
      $("mLearned").innerHTML = L.length ? `<p class="m-label">${esc(t("learnedPhone", { n: L.length }))}</p><ul>${L.map((x) =>
        `<li><span>${esc(x)}</span>${st.me.uid && !st.teams ? `<button type="button" class="m-mini-btn" data-later="${esc(x)}">${esc(t("readLaterShort"))}</button>` : ""}</li>`).join("")}</ul>` : "";
    }
    $("mEndScore").textContent = `${colorCount(st)} · ${t("points", { n: st.me.score })}`;
    // Lo nuevo de este jugador en el Salón de la fama (medallas y trofeos de esta partida)
    const F = (b.fame || {})[st.me.id] || [];
    $("mFame").hidden = !F.length;
    $("mFame").innerHTML = F.length ? `<p class="m-label">${esc(t("famePhone"))}</p><ul>${F.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  }


  // ── Formas de responder: elegir, verdadero o falso, ordenar, número, mapa ──
  let draft = null;        // respuesta que se está preparando (ordenar, número, mapa)
  let worldSvg = null;     // el mapa del mundo, una vez
  const imgUrl = (im) => !im ? "" : im.kind === "flag" ? `/img/flag/${encodeURIComponent(im.id)}.svg`
    : im.kind === "shape" ? `/img/shape/${encodeURIComponent(im.id)}.svg` : im.kind === "art" ? `/img/art/${encodeURIComponent(im.id)}` : "";
  const fmtNum = (x, unit, plain) => `${plain ? String(Math.round(Number(x))) : Number(x).toLocaleString(LANG)}${unit ? " " + unit : ""}`;   // plain: años
  function answerText(q) {
    const k = q.kind || "choice";
    if (k === "order") return (q.correct || []).map((i) => q.options[i]).join(" → ");
    if (k === "number") return fmtNum(q.correct, (q.num || {}).unit, (q.num || {}).plain);
    if (k === "map") return "";
    return q.options[q.correct];
  }
  function guessText(q, v) {
    const k = q.kind || "choice";
    if (k === "order") return (v || []).map((i) => q.options[i]).join(" → ");
    if (k === "number") return fmtNum(v, (q.num || {}).unit, (q.num || {}).plain);
    if (k === "map") return "📍";
    return q.options[v] || "";
  }
  function setSend(on) {
    $("mSend").hidden = false;
    $("mSend").textContent = t("send");
    $("mSend").disabled = !on;
  }

  function renderOrder(q) {
    draft = [];
    const n = q.options.length;
    const ends = q.ends || [];
    const draw = () => {
      $("mOptions").innerHTML = `<p class="m-order-hint">${esc(t("orderHint", { a: ends[0] || "1", b: ends[1] || String(n) }))}</p>`
        + q.options.map((o, i) => {
          const k = draft.indexOf(i);
          return `<button type="button" class="m-opt m-ord${k >= 0 ? " is-picked" : ""}" data-o="${i}"><span class="m-letter">${k >= 0 ? k + 1 : ""}</span><span>${esc(o)}</span></button>`;
        }).join("");
      setSend(draft.length === n);
    };
    draw();
    renderOrder.tap = (i) => {
      const k = draft.indexOf(i);
      if (k >= 0) draft.splice(k); else draft.push(i);
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) {}
      draw();
    };
  }

  function renderNumber(q) {
    const nm = q.num;
    const snap = (x) => Math.min(nm.max, Math.max(nm.min, Math.round((x - nm.min) / nm.step) * nm.step + nm.min));
    draft = snap((nm.min + nm.max) / 2);
    $("mOptions").innerHTML = `<div class="m-num"><output id="mNumVal" class="m-num-val"></output>
      <input id="mNumRange" type="range" min="${nm.min}" max="${nm.max}" step="${nm.step}" value="${draft}" aria-label="${esc(q.text)}">
      <div class="m-num-btns"><button type="button" class="m-btn" data-step="-10">−−</button><button type="button" class="m-btn" data-step="-1">−</button>
      <button type="button" class="m-btn" data-step="1">+</button><button type="button" class="m-btn" data-step="10">++</button></div>
      <div class="m-num-ends"><span>${esc(fmtNum(nm.min, nm.unit, nm.plain))}</span><span>${esc(fmtNum(nm.max, nm.unit, nm.plain))}</span></div></div>`;
    const show = () => { $("mNumVal").textContent = fmtNum(draft, nm.unit, nm.plain); $("mNumRange").value = draft; };
    show();
    $("mNumRange").addEventListener("input", (e) => { draft = snap(Number(e.target.value)); show(); });
    for (const b of $("mOptions").querySelectorAll("[data-step]"))
      b.addEventListener("click", () => { draft = snap(draft + Number(b.dataset.step) * nm.step); show(); });
    setSend(true);
  }

  async function renderMap(q) {
    draft = null;
    setSend(false);
    $("mOptions").innerHTML = `<div class="m-map"><p class="m-order-hint">${esc(t("mapHint"))}</p><div id="mMapBox" class="m-map-box"></div></div>`;
    if (worldSvg === null) { try { worldSvg = await (await fetch("/img/world.svg")).text(); } catch (_) { worldSvg = ""; } }
    const box = $("mMapBox");
    if (!box) return;
    box.innerHTML = worldSvg;
    const svg = box.querySelector("svg");
    if (!svg) return;
    const [w, s, e, n] = q.map.view;
    svg.setAttribute("viewBox", `${w} ${-n} ${e - w} ${n - s}`);
    const pin = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    pin.setAttribute("r", String(Math.max(0.6, (e - w) / 70)));
    pin.setAttribute("class", "m-pin");
    pin.style.display = "none";
    svg.appendChild(pin);
    svg.addEventListener("click", (ev) => {
      if (S && S.answered) return;
      const pt = svg.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      draft = [Math.max(-90, Math.min(90, -p.y)), Math.max(-180, Math.min(180, p.x))];
      pin.setAttribute("cx", String(p.x)); pin.setAttribute("cy", String(p.y));
      pin.style.display = "";
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) {}
      setSend(true);
    });
  }
  let tipT = 0;
  function renderQuestion(st) {
    const q = st.q;
    const key = `${q.n}:${st.answered ? st.my : "-"}`;
    show("mQuestion");
    if (key !== shownQ) {
      shownQ = key;
      $("mQText").textContent = q.text;
      const img = imgUrl(q.image);
      $("mQImg").hidden = !img;
      $("mQImg").dataset.kind = (q.image && q.image.kind) || "";
      if (img) $("mQImg").src = img; else $("mQImg").removeAttribute("src");
      const m = q.meta || {};
      $("mQMeta").textContent = m.emoji ? `${m.emoji} ${m.label || ""}` : "";
      $("mQuestion").style.setProperty("--qc", m.color || "var(--subtle)");
      const kind = q.kind || "choice";
      $("mQuestion").dataset.kind = kind;
      $("mClaim").hidden = kind !== "tf";
      if (kind === "tf") $("mClaim").textContent = q.claim || "";
      $("mSend").hidden = true;
      if (kind === "choice" || kind === "tf") {
        $("mOptions").innerHTML = q.options.map((o, i) => {
          const cls = st.answered ? (st.my === i ? " is-picked" : " is-dim") : "";
          const badge = kind === "tf" ? `<span class="m-letter m-tf${i}">${i === 0 ? "✓" : "✗"}</span>` : `<span class="m-letter">${LETTERS[i]}</span>`;
          return `<button type="button" class="m-opt${cls}" data-i="${i}"${st.answered ? " disabled" : ""}>${badge}<span>${esc(o)}</span></button>`;
        }).join("");
      } else if (st.answered) {
        $("mOptions").innerHTML = `<div class="m-mine">${esc(t("yourGuess", { v: guessText(q, st.my) }))}</div>`;
      } else if (kind === "order") renderOrder(q);
      else if (kind === "number") renderNumber(q);
      else if (kind === "map") renderMap(q);
      const hint = m.flash ? t("flashHint")
        : m.hard ? (m.turn === st.me.id ? t("colorHint") : t("colorHintOther", { name: pname(st, m.turn) }))
        : m.turn ? (m.turn === st.me.id ? t("yourTurn") : (m.final ? "" : t("stealHint", { name: pname(st, m.turn) }))) : "";
      $("mSent").hidden = !st.answered && !hint;
      $("mSent").textContent = st.answered ? t("sent") : hint;
      vibrated = false;
    }
    runTimer(q.remain_ms, q.seconds * 1000, null, st.paused, !st.answered);
  }

  function renderResult(st) {
    shownQ = "";
    cancelAnimationFrame(timerRaf);
    show("mResult");
    const r = st.result || {};
    const box = $("mResult");
    box.classList.toggle("is-right", !!r.right);
    box.classList.toggle("is-wrong", !r.right);
    const ans = st.q ? answerText(st.q) : "";
    const resKey = `${st.q && st.q.n}:${r.right ? 1 : 0}`, firstShow = box.dataset.k !== resKey;
    box.dataset.k = resKey;
    if (firstShow) {   // vibración y sonido solo la primera vez (la pantalla se repinta al llegar datos)
      if (r.right) { PS.right(); if (navigator.vibrate) try { navigator.vibrate([40, 60, 40]); } catch (_) {} }
      else if (r.choice !== null && r.choice !== undefined) { PS.wrong(); if (navigator.vibrate) try { navigator.vibrate(160); } catch (_) {} }
    }
    if (r.right) {
      $("mResFace").src = "/s/mk-entusiasta.webp";
      $("mResTitle").textContent = t("right");
      $("mResText").textContent = "";   // los puntos solo se ven al final
    } else {
      $("mResFace").src = `/s/mk-${r.choice === null || r.choice === undefined ? "esceptico" : "preocupado"}.webp`;
      $("mResTitle").textContent = r.choice === null || r.choice === undefined ? t("none") : t("wrong");
      $("mResText").textContent = ans ? t("wrongText", { ans }) : "";
      if (st.q && st.q.kind === "map" && r.err) $("mResText").textContent = t("mapOff", { n: Number(r.err).toLocaleString(LANG) });
      if (st.q && st.q.kind === "number" && r.choice !== null && r.choice !== undefined) $("mResText").textContent += ` · ${t("yourGuess", { v: guessText(st.q, r.choice) })}`;
    }
    $("mScore").textContent = colorCount(st);
    $("mResRank").textContent = rankText(st);
    // Sin frases de más: el color de la pantalla, la cara y tus colores lo dicen todo (lo que pasa en la partida está en la tele)
    const fact = st.board && st.board.fact && st.q && st.board.fact.wiki === st.q.wiki ? st.board.fact : null;   // solo el de mi pregunta
    $("mFact").hidden = !fact;
    if (fact) { $("mFactTitle").textContent = fact.title; $("mFactText").textContent = fact.text; }
    const rl = $("mReadLater");
    const art = st.q && st.q.wiki;
    if (rl.dataset.q !== String(st.q && st.q.n)) { rl.dataset.q = String(st.q && st.q.n); rl.classList.remove("is-done"); rl.disabled = false; rl.textContent = art ? t("readLater", { t: art }) : ""; }
    rl.hidden = !(art && st.me.uid && !st.teams);
  }

  // Barra y segundos; vibra al quedar 5 s si aún no has respondido
  let vibrated = false;
  function runTimer(remain, total, barEl, frozen, warn) {
    cancelAnimationFrame(timerRaf);
    const bar = barEl || $("mTimerBar");
    const secsEl = barEl ? null : $("mSecs");
    const end = performance.now() + remain;
    const tick = () => {
      const left = frozen ? remain : Math.max(0, end - performance.now());
      bar.style.transform = `scaleX(${total ? left / total : 0})`;
      if (secsEl) {
        const s2 = Math.ceil(left / 1000);
        secsEl.textContent = String(s2);
        secsEl.classList.toggle("is-low", s2 <= 5);
        if (warn && s2 <= 5 && s2 > 0 && !vibrated && navigator.vibrate) { vibrated = true; try { navigator.vibrate(200); } catch (_) {} PS.tick(); }
        if (warn && left <= 0 && S && !S.answered) {
          for (const b of $("mOptions").querySelectorAll("button, input")) b.disabled = true;
          $("mSend").disabled = true;
          $("mSent").hidden = false;
          $("mSent").textContent = t("timeUp");
        }
      }
      if (left > 0 && !frozen) timerRaf = requestAnimationFrame(tick);
    };
    tick();
  }

  async function answer(i) {
    if (!S || S.phase !== "question" || S.answered) return;
    S.answered = true; S.my = i;
    renderQuestion(S);   // se ve al instante; el servidor confirma con el siguiente estado
    if (navigator.vibrate) try { navigator.vibrate(30); } catch (_) {}
    PS.tap();
    try {
      await fetch("/p/answer", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, choice: i }) });
    } catch (_) {}
  }

  function showClosed() {
    show("mClosed");
    $("mLeave").hidden = true;
    $("mMe").innerHTML = "";
    $("tClosed").textContent = t("closed");
    $("tClosedText").textContent = t("closedText");
    $("mRetry").textContent = t("retry");
  }

  // ── Eventos ────────────────────────────────────────────────────────────
  $("mProfiles").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) setPick(b.dataset.pick);
  });
  $("mCode").addEventListener("input", () => {
    const v = $("mCode").value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
    $("mCode").value = v;
    if (v !== code) { code = v; if (v.length === 4) loadProfiles(); }
  });
  $("mGo").addEventListener("click", () => join());
  $("mName").addEventListener("keydown", (e) => { if (e.key === "Enter") join(); });
  $("mOptions").addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (b && !b.disabled) answer(Number(b.dataset.i));
    const o = e.target.closest("[data-o]");
    if (o && !o.disabled && renderOrder.tap) renderOrder.tap(Number(o.dataset.o));
  });
  $("mTurn").addEventListener("click", () => { $("mTurn").hidden = true; });
  $("mSend").addEventListener("click", () => {
    if ($("mSend").disabled || draft === null) return;
    $("mSend").hidden = true;
    answer(Array.isArray(draft) ? draft.slice() : draft);
  });
  $("mBands").addEventListener("click", (e) => {
    const b = e.target.closest("[data-band]");
    if (!b) return;
    band = b.dataset.band;
    for (const x of $("mBands").querySelectorAll("[data-band]")) x.setAttribute("aria-pressed", String(x.dataset.band === band));
    $("mErr").hidden = true;
  });
  $("mBranches").addEventListener("click", (e) => {
    const b = e.target.closest("[data-b]");
    if (b && !b.disabled) chooseBranch(b.dataset.b, b);
  });
  $("mReadLater").addEventListener("click", async () => {
    const rl = $("mReadLater");
    rl.disabled = true;
    try {
      const r = await fetch("/p/readlater", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { rl.textContent = t("readSaved"); rl.classList.add("is-done"); }
      else { rl.textContent = t("readErr"); rl.disabled = false; }
    } catch (_) { rl.textContent = t("readErr"); rl.disabled = false; }
  });
  $("mLearned").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-later]");
    if (!b || b.disabled) return;
    b.disabled = true;
    try {
      const r = await fetch("/p/readlater", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, title: b.dataset.later }) });
      const j = await r.json().catch(() => ({}));
      b.textContent = r.ok && j.ok ? "✓" : t("readErr");
      if (!(r.ok && j.ok)) b.disabled = false;
    } catch (_) { b.textContent = t("readErr"); b.disabled = false; }
  });
  $("mRetry").addEventListener("click", () => showJoin(""));
  let leaveArmed = 0;
  $("mLeave").addEventListener("click", async () => {
    if (!leaveArmed) {
      $("mLeave").textContent = t("leaveSure");
      leaveArmed = setTimeout(() => { leaveArmed = 0; $("mLeave").textContent = t("leave"); }, 3000);
      return;
    }
    clearTimeout(leaveArmed); leaveArmed = 0;
    const tok = token;
    forget();
    try { await fetch("/p/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: tok }) }); } catch (_) {}
    showJoin("");
  });
  // Al volver a la pantalla (el móvil estuvo bloqueado), se pide el estado ya.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && token) startLoop();
  });

  // ── Arranque: si este móvil ya estaba en la partida, vuelve a ella ──────
  (async () => {
    joinTexts();
    let saved = "";
    try { saved = code ? localStorage.getItem(tokKey()) || "" : ""; } catch (_) {}
    if (saved && await join(saved)) return;
    showJoin("");
  })();
})();
