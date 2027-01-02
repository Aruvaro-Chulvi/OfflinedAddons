/* ═══════════════════════════════════════════════════════════════════════════
   🌐 Arcade Flow Sky Defender — textos de la v1.4 (ajuste «Reducir efectos», entrenamiento con racha, bengalas,
   ventajas y llamar a la oleada, ranking con las reglas nuevas) en los 10 idiomas. texts.js los junta con los demás.
   {x} = parámetro ({k} = tecla o botón asignado, ya con su <kbd>).
   ═══════════════════════════════════════════════════════════════════════════ */
export const V13 = {
  es: {
    trSt: "Racha: derriba los tres blancos seguidos con {k}. Cada derribo sube el multiplicador de puntos (hasta ×8); en partida se pierde si tardas en derribar o si dañan la torre.",
    trFl: "Si oyes el pitido de misil, suelta bengalas con {k} y gira fuerte. Pruébalo ahora.",
    trPkk: "Ventajas: cada 3 oleadas eliges una para esa partida, con un clic o con las teclas 1, 2 y 3. El respiro espera a que elijas.",
    trPkp: "Ventajas: cada 3 oleadas eliges una para esa partida con la cruceta (← ↓ →). El respiro espera a que elijas.",
    streakShot: "Racha perdida: te han derribado", streakCrash: "Racha perdida: te has estrellado",   // racha perdida al caer (comboLost es la del reloj)
  },
  en: {
    trSt: "Streak: shoot down all three targets in a row with {k}. Each kill raises the score multiplier (up to ×8); in a real game you lose it if you take too long or the tower gets hit.",
    trFl: "If you hear the missile warning, drop flares with {k} and turn hard. Try it now.",
    trPkk: "Upgrades: every 3 waves you pick one for that game, with a click or the 1, 2 and 3 keys. The break waits until you choose.",
    trPkp: "Upgrades: every 3 waves you pick one for that game with the D-pad (← ↓ →). The break waits until you choose.",
    streakShot: "Streak lost: you were shot down", streakCrash: "Streak lost: you crashed",   // racha perdida al caer (comboLost es la del reloj)
  },
  fr: {
    trSt: "Série : abats les trois cibles d'affilée avec {k}. Chaque victoire augmente le multiplicateur de points (jusqu'à ×8) ; en partie, tu la perds si tu tardes ou si la tour est touchée.",
    trFl: "Si tu entends l'alerte missile, lâche des leurres avec {k} et vire fort. Essaie maintenant.",
    trPkk: "Avantages : toutes les 3 vagues, tu en choisis un pour la partie, d'un clic ou avec les touches 1, 2 et 3. La pause attend ton choix.",
    trPkp: "Avantages : toutes les 3 vagues, tu en choisis un pour la partie avec la croix directionnelle (← ↓ →). La pause attend ton choix.",
    streakShot: "Série perdue : tu as été abattu", streakCrash: "Série perdue : tu t'es écrasé",   // racha perdida al caer (comboLost es la del reloj)
  },
  pt: {
    trSt: "Sequência: abata os três alvos seguidos com {k}. Cada abate aumenta o multiplicador de pontos (até ×8); numa partida perde-se se demorar ou se a torre for atingida.",
    trFl: "Se ouvir o aviso de míssil, largue chamarizes com {k} e vire com força. Experimente agora.",
    trPkk: "Vantagens: a cada 3 vagas escolhe uma para essa partida, com um clique ou com as teclas 1, 2 e 3. O intervalo espera pela sua escolha.",
    trPkp: "Vantagens: a cada 3 vagas escolhe uma para essa partida com o direcional (← ↓ →). O intervalo espera pela sua escolha.",
    streakShot: "Série perdida: foi abatido", streakCrash: "Série perdida: despenhou-se",   // racha perdida al caer (comboLost es la del reloj)
  },
  it: {
    trSt: "Serie: abbatti i tre bersagli di fila con {k}. Ogni abbattimento alza il moltiplicatore di punti (fino a ×8); in partita si perde se ci metti troppo o se la torre viene colpita.",
    trFl: "Se senti l'allarme missile, sgancia i flare con {k} e vira forte. Provalo ora.",
    trPkk: "Vantaggi: ogni 3 ondate ne scegli uno per quella partita, con un clic o con i tasti 1, 2 e 3. La pausa aspetta la tua scelta.",
    trPkp: "Vantaggi: ogni 3 ondate ne scegli uno per quella partita con la croce direzionale (← ↓ →). La pausa aspetta la tua scelta.",
    streakShot: "Serie persa: sei stato abbattuto", streakCrash: "Serie persa: ti sei schiantato",   // racha perdida al caer (comboLost es la del reloj)
  },
  de: {
    trSt: "Serie: Schieß alle drei Ziele hintereinander mit {k} ab. Jeder Abschuss erhöht den Punktemultiplikator (bis ×8); im Spiel geht sie verloren, wenn du zu lange brauchst oder der Turm getroffen wird.",
    trFl: "Hörst du die Raketenwarnung, wirf mit {k} Täuschkörper ab und kurve scharf. Probier es jetzt.",
    trPkk: "Vorteile: Alle 3 Wellen wählst du einen für dieses Spiel, per Klick oder mit den Tasten 1, 2 und 3. Die Pause wartet, bis du gewählt hast.",
    trPkp: "Vorteile: Alle 3 Wellen wählst du einen für dieses Spiel mit dem Steuerkreuz (← ↓ →). Die Pause wartet, bis du gewählt hast.",
    streakShot: "Serie verloren: Du wurdest abgeschossen", streakCrash: "Serie verloren: Du bist abgestürzt",   // racha perdida al caer (comboLost es la del reloj)
  },
  zh: {
    trSt: "连击：用 {k} 连续击落三个靶机。每次击落都会提高得分倍数（最高 ×8）；正式对局中，太久没有击落或塔被击中就会中断。",
    trFl: "听到导弹警报时，按 {k} 投放干扰弹并急转弯。现在试试。",
    trPkk: "强化：每 3 波可为本局选择一项，点击或按 1、2、3 键。选择之前休整时间会暂停。",
    trPkp: "强化：每 3 波可为本局选择一项，用方向键（← ↓ →）。选择之前休整时间会暂停。",
    streakShot: "连击中断：你被击落了", streakCrash: "连击中断：你坠毁了",   // racha perdida al caer (comboLost es la del reloj)
  },
  hi: {
    trSt: "लगातार गिराना: {k} से तीनों निशाने लगातार गिराएँ। हर गिराने पर अंक गुणक बढ़ता है (×8 तक); असली खेल में देर करने या टावर पर वार होने से यह टूट जाती है।",
    trFl: "मिसाइल की चेतावनी सुनें तो {k} से फ़्लेयर छोड़ें और तेज़ी से मुड़ें। अभी आज़माएँ।",
    trPkk: "बढ़त: हर 3 लहरों पर उस खेल के लिए एक चुनें, क्लिक से या 1, 2 और 3 कुंजियों से। आपके चुनने तक विराम रुका रहता है।",
    trPkp: "बढ़त: हर 3 लहरों पर उस खेल के लिए एक चुनें, डी-पैड (← ↓ →) से। आपके चुनने तक विराम रुका रहता है।",
    streakShot: "सिलसिला टूटा: आपको मार गिराया गया", streakCrash: "सिलसिला टूटा: आपका विमान दुर्घटनाग्रस्त हो गया",   // racha perdida al caer (comboLost es la del reloj)
  },
  ar: {
    trSt: "السلسلة: أسقط الأهداف الثلاثة متتالية باستخدام {k}. كل إسقاط يرفع مضاعف النقاط (حتى ×8)؛ وفي المباراة تضيع إذا تأخرت أو أُصيب البرج.",
    trFl: "إذا سمعت إنذار الصاروخ، أطلق المشاعل بـ {k} وانعطف بقوة. جرّب الآن.",
    trPkk: "المزايا: كل 3 موجات تختار واحدة لتلك المباراة، بنقرة أو بالمفاتيح 1 و2 و3. الاستراحة تنتظر اختيارك.",
    trPkp: "المزايا: كل 3 موجات تختار واحدة لتلك المباراة بأزرار الاتجاه (← ↓ →). الاستراحة تنتظر اختيارك.",
    streakShot: "ضاعت السلسلة: أُسقطت طائرتك", streakCrash: "ضاعت السلسلة: تحطمت طائرتك",   // racha perdida al caer (comboLost es la del reloj)
  },
  ru: {
    trSt: "Серия: сбей все три мишени подряд с помощью {k}. Каждое попадание повышает множитель очков (до ×8); в игре серия прерывается, если медлить или если башню повредят.",
    trFl: "Услышал сигнал ракеты — сбрось ловушки ({k}) и резко поверни. Попробуй сейчас.",
    trPkk: "Улучшения: каждые 3 волны выбираешь один на эту игру — щелчком или клавишами 1, 2 и 3. Передышка ждёт твоего выбора.",
    trPkp: "Улучшения: каждые 3 волны выбираешь один на эту игру крестовиной (← ↓ →). Передышка ждёт твоего выбора.",
    streakShot: "Серия прервана: тебя сбили", streakCrash: "Серия прервана: ты разбился",   // racha perdida al caer (comboLost es la del reloj)
  },
};
