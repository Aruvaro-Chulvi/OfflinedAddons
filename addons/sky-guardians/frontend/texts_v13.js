/* ═══════════════════════════════════════════════════════════════════════════
   🌐 Arcade Flow Sky Defender — textos de la v1.4 (ajuste «Reducir efectos», entrenamiento con racha, bengalas,
   ventajas y llamar a la oleada, ranking con las reglas nuevas) en los 10 idiomas. texts.js los junta con los demás.
   {x} = parámetro ({k} = tecla o botón asignado, ya con su <kbd>).
   ═══════════════════════════════════════════════════════════════════════════ */
export const V13 = {
  es: {
    setCalm: "Reducir efectos", calmNo: "No", calmYes: "Sí",
    calmH: "Menos sacudidas de cámara, sin cámara lenta y destellos rojos más suaves.",
    trSt: "Racha: derriba los tres blancos seguidos con {k}. Cada derribo sube el multiplicador de puntos (hasta ×8); en partida se pierde si tardas en derribar o si dañan la torre.",
    trFl: "Si oyes el pitido de misil, suelta bengalas con {k} y gira fuerte. Pruébalo ahora.",
    trPkk: "Ventajas: cada 3 oleadas eliges una para esa partida, con un clic o con las teclas 1, 2 y 3. El respiro espera a que elijas.",
    trPkp: "Ventajas: cada 3 oleadas eliges una para esa partida con la cruceta (← ↓ →). El respiro espera a que elijas.",
    trCw: "Entre oleadas, {k} llama ya a la siguiente: ganas puntos por cada segundo de respiro que te ahorras. Pulsa {k} para probarlo.",
    trainingDesc: "Unos 3 minutos: volar, acelerar y frenar, las dos armas, la racha, fijar objetivos, bengalas, reparar la torre con un kit, las ventajas y llamar a la oleada. Los blancos no disparan.",
    rankRules: "Ranking desde la versión 1.4 (cambian la racha, las últimas oleadas, el jefe y el bonus de la torre): las partidas de antes siguen en el historial y en tus logros, pero no se comparan aquí.",
    streakShot: "Racha perdida: te han derribado", streakCrash: "Racha perdida: te has estrellado",   // racha perdida al caer (comboLost es la del reloj)
  },
  en: {
    setCalm: "Reduce effects", calmNo: "No", calmYes: "Yes",
    calmH: "Less camera shake, no slow motion and softer red flashes.",
    trSt: "Streak: shoot down all three targets in a row with {k}. Each kill raises the score multiplier (up to ×8); in a real game you lose it if you take too long or the tower gets hit.",
    trFl: "If you hear the missile warning, drop flares with {k} and turn hard. Try it now.",
    trPkk: "Upgrades: every 3 waves you pick one for that game, with a click or the 1, 2 and 3 keys. The break waits until you choose.",
    trPkp: "Upgrades: every 3 waves you pick one for that game with the D-pad (← ↓ →). The break waits until you choose.",
    trCw: "Between waves, {k} calls the next one now: you earn points for every second of break you skip. Press {k} to try it.",
    trainingDesc: "About 3 minutes: flying, speeding up and slowing down, both weapons, the streak, locking targets, flares, repairing the tower with a kit, upgrades and calling the wave. Targets don't shoot back.",
    rankRules: "Rankings since version 1.4 (new streak, final waves, boss and tower bonus): older games stay in your history and achievements, but are not compared here.",
    streakShot: "Streak lost: you were shot down", streakCrash: "Streak lost: you crashed",   // racha perdida al caer (comboLost es la del reloj)
  },
  fr: {
    setCalm: "Réduire les effets", calmNo: "Non", calmYes: "Oui",
    calmH: "Moins de secousses de caméra, pas de ralenti et des flashs rouges plus doux.",
    trSt: "Série : abats les trois cibles d'affilée avec {k}. Chaque victoire augmente le multiplicateur de points (jusqu'à ×8) ; en partie, tu la perds si tu tardes ou si la tour est touchée.",
    trFl: "Si tu entends l'alerte missile, lâche des leurres avec {k} et vire fort. Essaie maintenant.",
    trPkk: "Avantages : toutes les 3 vagues, tu en choisis un pour la partie, d'un clic ou avec les touches 1, 2 et 3. La pause attend ton choix.",
    trPkp: "Avantages : toutes les 3 vagues, tu en choisis un pour la partie avec la croix directionnelle (← ↓ →). La pause attend ton choix.",
    trCw: "Entre les vagues, {k} appelle tout de suite la suivante : tu gagnes des points pour chaque seconde de pause économisée. Appuie sur {k} pour essayer.",
    trainingDesc: "Environ 3 minutes : voler, accélérer et freiner, les deux armes, la série, verrouiller des cibles, les leurres, réparer la tour avec un kit, les avantages et appeler la vague. Les cibles ne tirent pas.",
    rankRules: "Classement depuis la version 1.4 (nouvelles règles de série, dernières vagues, boss et bonus de la tour) : les parties d'avant restent dans l'historique et tes succès, mais ne sont pas comparées ici.",
    streakShot: "Série perdue : tu as été abattu", streakCrash: "Série perdue : tu t'es écrasé",   // racha perdida al caer (comboLost es la del reloj)
  },
  pt: {
    setCalm: "Reduzir efeitos", calmNo: "Não", calmYes: "Sim",
    calmH: "Menos tremor da câmara, sem câmara lenta e flashes vermelhos mais suaves.",
    trSt: "Sequência: abata os três alvos seguidos com {k}. Cada abate aumenta o multiplicador de pontos (até ×8); numa partida perde-se se demorar ou se a torre for atingida.",
    trFl: "Se ouvir o aviso de míssil, largue chamarizes com {k} e vire com força. Experimente agora.",
    trPkk: "Vantagens: a cada 3 vagas escolhe uma para essa partida, com um clique ou com as teclas 1, 2 e 3. O intervalo espera pela sua escolha.",
    trPkp: "Vantagens: a cada 3 vagas escolhe uma para essa partida com o direcional (← ↓ →). O intervalo espera pela sua escolha.",
    trCw: "Entre vagas, {k} chama já a seguinte: ganha pontos por cada segundo de intervalo que poupa. Prima {k} para experimentar.",
    trainingDesc: "Cerca de 3 minutos: voar, acelerar e travar, as duas armas, a sequência, fixar alvos, chamarizes, reparar a torre com um kit, as vantagens e chamar a vaga. Os alvos não disparam.",
    rankRules: "Ranking desde a versão 1.4 (novas regras de sequência, últimas vagas, chefe e bónus da torre): as partidas anteriores ficam no histórico e nas conquistas, mas não se comparam aqui.",
    streakShot: "Série perdida: foi abatido", streakCrash: "Série perdida: despenhou-se",   // racha perdida al caer (comboLost es la del reloj)
  },
  it: {
    setCalm: "Riduci effetti", calmNo: "No", calmYes: "Sì",
    calmH: "Meno scossoni della telecamera, niente rallentatore e lampi rossi più tenui.",
    trSt: "Serie: abbatti i tre bersagli di fila con {k}. Ogni abbattimento alza il moltiplicatore di punti (fino a ×8); in partita si perde se ci metti troppo o se la torre viene colpita.",
    trFl: "Se senti l'allarme missile, sgancia i flare con {k} e vira forte. Provalo ora.",
    trPkk: "Vantaggi: ogni 3 ondate ne scegli uno per quella partita, con un clic o con i tasti 1, 2 e 3. La pausa aspetta la tua scelta.",
    trPkp: "Vantaggi: ogni 3 ondate ne scegli uno per quella partita con la croce direzionale (← ↓ →). La pausa aspetta la tua scelta.",
    trCw: "Tra un'ondata e l'altra, {k} chiama subito la successiva: guadagni punti per ogni secondo di pausa risparmiato. Premi {k} per provare.",
    trainingDesc: "Circa 3 minuti: volare, accelerare e frenare, le due armi, la serie, agganciare bersagli, i flare, riparare la torre con un kit, i vantaggi e chiamare l'ondata. I bersagli non sparano.",
    rankRules: "Classifica dalla versione 1.4 (nuove regole per serie, ultime ondate, boss e bonus della torre): le partite precedenti restano nella cronologia e negli obiettivi, ma qui non si confrontano.",
    streakShot: "Serie persa: sei stato abbattuto", streakCrash: "Serie persa: ti sei schiantato",   // racha perdida al caer (comboLost es la del reloj)
  },
  de: {
    setCalm: "Effekte reduzieren", calmNo: "Nein", calmYes: "Ja",
    calmH: "Weniger Kamerawackeln, keine Zeitlupe und sanftere rote Blitze.",
    trSt: "Serie: Schieß alle drei Ziele hintereinander mit {k} ab. Jeder Abschuss erhöht den Punktemultiplikator (bis ×8); im Spiel geht sie verloren, wenn du zu lange brauchst oder der Turm getroffen wird.",
    trFl: "Hörst du die Raketenwarnung, wirf mit {k} Täuschkörper ab und kurve scharf. Probier es jetzt.",
    trPkk: "Vorteile: Alle 3 Wellen wählst du einen für dieses Spiel, per Klick oder mit den Tasten 1, 2 und 3. Die Pause wartet, bis du gewählt hast.",
    trPkp: "Vorteile: Alle 3 Wellen wählst du einen für dieses Spiel mit dem Steuerkreuz (← ↓ →). Die Pause wartet, bis du gewählt hast.",
    trCw: "Zwischen den Wellen ruft {k} die nächste sofort: Du bekommst Punkte für jede gesparte Sekunde Pause. Drück {k}, um es zu probieren.",
    trainingDesc: "Etwa 3 Minuten: fliegen, beschleunigen und bremsen, beide Waffen, die Serie, Ziele erfassen, Täuschkörper, den Turm mit einem Kit reparieren, Vorteile und die Welle rufen. Die Ziele schießen nicht.",
    rankRules: "Rangliste seit Version 1.4 (neue Regeln für Serie, letzte Wellen, Boss und Turmbonus): ältere Spiele bleiben im Verlauf und in den Erfolgen, werden hier aber nicht verglichen.",
    streakShot: "Serie verloren: Du wurdest abgeschossen", streakCrash: "Serie verloren: Du bist abgestürzt",   // racha perdida al caer (comboLost es la del reloj)
  },
  zh: {
    setCalm: "减弱特效", calmNo: "否", calmYes: "是",
    calmH: "减少镜头震动，取消慢动作，红色闪光更柔和。",
    trSt: "连击：用 {k} 连续击落三个靶机。每次击落都会提高得分倍数（最高 ×8）；正式对局中，太久没有击落或塔被击中就会中断。",
    trFl: "听到导弹警报时，按 {k} 投放干扰弹并急转弯。现在试试。",
    trPkk: "强化：每 3 波可为本局选择一项，点击或按 1、2、3 键。选择之前休整时间会暂停。",
    trPkp: "强化：每 3 波可为本局选择一项，用方向键（← ↓ →）。选择之前休整时间会暂停。",
    trCw: "两波之间，按 {k} 立即呼叫下一波：每省下一秒休整都能得分。按 {k} 试试。",
    trainingDesc: "约 3 分钟：飞行、加速与减速、两种武器、连击、锁定目标、干扰弹、用维修包修塔、强化以及呼叫下一波。靶机不会开火。",
    rankRules: "1.4 版起的排行榜（连击、最后几波、头目和塔奖励规则已更新）：之前的对局仍保留在历史记录和成就中，但不在此比较。",
    streakShot: "连击中断：你被击落了", streakCrash: "连击中断：你坠毁了",   // racha perdida al caer (comboLost es la del reloj)
  },
  hi: {
    setCalm: "इफ़ेक्ट कम करें", calmNo: "नहीं", calmYes: "हाँ",
    calmH: "कैमरा कम हिलेगा, स्लो मोशन नहीं और लाल चमक हल्की।",
    trSt: "लगातार गिराना: {k} से तीनों निशाने लगातार गिराएँ। हर गिराने पर अंक गुणक बढ़ता है (×8 तक); असली खेल में देर करने या टावर पर वार होने से यह टूट जाती है।",
    trFl: "मिसाइल की चेतावनी सुनें तो {k} से फ़्लेयर छोड़ें और तेज़ी से मुड़ें। अभी आज़माएँ।",
    trPkk: "बढ़त: हर 3 लहरों पर उस खेल के लिए एक चुनें, क्लिक से या 1, 2 और 3 कुंजियों से। आपके चुनने तक विराम रुका रहता है।",
    trPkp: "बढ़त: हर 3 लहरों पर उस खेल के लिए एक चुनें, डी-पैड (← ↓ →) से। आपके चुनने तक विराम रुका रहता है।",
    trCw: "लहरों के बीच {k} अगली लहर तुरंत बुलाता है: बचाए गए हर सेकंड के अंक मिलते हैं। आज़माने के लिए {k} दबाएँ।",
    trainingDesc: "लगभग 3 मिनट: उड़ना, तेज़ और धीमा होना, दोनों हथियार, लगातार गिराना, निशाना लॉक करना, फ़्लेयर, किट से टावर की मरम्मत, बढ़त और लहर बुलाना। निशाने गोली नहीं चलाते।",
    rankRules: "संस्करण 1.4 से रैंकिंग (लगातार गिराने, आख़िरी लहरों, बॉस और टावर बोनस के नए नियम): पुराने खेल इतिहास और उपलब्धियों में रहते हैं, पर यहाँ उनकी तुलना नहीं होती।",
    streakShot: "सिलसिला टूटा: आपको मार गिराया गया", streakCrash: "सिलसिला टूटा: आपका विमान दुर्घटनाग्रस्त हो गया",   // racha perdida al caer (comboLost es la del reloj)
  },
  ar: {
    setCalm: "تخفيف المؤثرات", calmNo: "لا", calmYes: "نعم",
    calmH: "اهتزاز أقل للكاميرا، بلا حركة بطيئة، وومضات حمراء أخف.",
    trSt: "السلسلة: أسقط الأهداف الثلاثة متتالية باستخدام {k}. كل إسقاط يرفع مضاعف النقاط (حتى ×8)؛ وفي المباراة تضيع إذا تأخرت أو أُصيب البرج.",
    trFl: "إذا سمعت إنذار الصاروخ، أطلق المشاعل بـ {k} وانعطف بقوة. جرّب الآن.",
    trPkk: "المزايا: كل 3 موجات تختار واحدة لتلك المباراة، بنقرة أو بالمفاتيح 1 و2 و3. الاستراحة تنتظر اختيارك.",
    trPkp: "المزايا: كل 3 موجات تختار واحدة لتلك المباراة بأزرار الاتجاه (← ↓ →). الاستراحة تنتظر اختيارك.",
    trCw: "بين الموجات، يستدعي {k} الموجة التالية فورًا: تكسب نقاطًا عن كل ثانية استراحة توفّرها. اضغط {k} لتجربته.",
    trainingDesc: "نحو 3 دقائق: الطيران، التسارع والإبطاء، السلاحان، السلسلة، تثبيت الأهداف، المشاعل، إصلاح البرج بعدّة، المزايا واستدعاء الموجة. الأهداف لا تطلق النار.",
    rankRules: "الترتيب منذ الإصدار 1.4 (قواعد جديدة للسلسلة والموجات الأخيرة والزعيم ومكافأة البرج): تبقى المباريات السابقة في السجل والإنجازات، لكنها لا تُقارن هنا.",
    streakShot: "ضاعت السلسلة: أُسقطت طائرتك", streakCrash: "ضاعت السلسلة: تحطمت طائرتك",   // racha perdida al caer (comboLost es la del reloj)
  },
  ru: {
    setCalm: "Меньше эффектов", calmNo: "Нет", calmYes: "Да",
    calmH: "Меньше тряски камеры, без замедления и мягче красные вспышки.",
    trSt: "Серия: сбей все три мишени подряд с помощью {k}. Каждое попадание повышает множитель очков (до ×8); в игре серия прерывается, если медлить или если башню повредят.",
    trFl: "Услышал сигнал ракеты — сбрось ловушки ({k}) и резко поверни. Попробуй сейчас.",
    trPkk: "Улучшения: каждые 3 волны выбираешь один на эту игру — щелчком или клавишами 1, 2 и 3. Передышка ждёт твоего выбора.",
    trPkp: "Улучшения: каждые 3 волны выбираешь один на эту игру крестовиной (← ↓ →). Передышка ждёт твоего выбора.",
    trCw: "Между волнами {k} сразу вызывает следующую: очки за каждую сэкономленную секунду передышки. Нажми {k}, чтобы попробовать.",
    trainingDesc: "Около 3 минут: полёт, ускорение и торможение, оба оружия, серия, захват целей, ловушки, ремонт башни набором, улучшения и вызов волны. Мишени не стреляют.",
    rankRules: "Рейтинг с версии 1.4 (новые правила серии, последних волн, босса и бонуса башни): прежние игры остаются в истории и достижениях, но здесь не сравниваются.",
    streakShot: "Серия прервана: тебя сбили", streakCrash: "Серия прервана: ты разбился",   // racha perdida al caer (comboLost es la del reloj)
  },
};
