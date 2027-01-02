/* 🏁 Offlined Karts — el mando en el móvil
   Entra en la sala con el código, manda lo que pulsas por WebSocket (≈30 veces por
   segundo) y enseña tu puesto y tu vuelta. La carrera la lleva la tele. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const L0 = (navigator.language || "es").slice(0, 2).toLowerCase(), L = ["es", "en", "fr", "pt", "it", "de", "zh", "hi", "ar", "ru"].includes(L0) ? L0 : "en";
  document.documentElement.lang = L; document.documentElement.dir = L === "ar" ? "rtl" : "ltr";
  const TX = {
    es: { code: "Código de la sala", name: "Tu nombre", join: "Entrar", wait: "Esperando a que empiece la carrera…", auto: "Acelerar solo",
      how: "Desliza el dedo a izquierda o derecha para girar. Mantén FRENAR para frenar; para derrapar, pisa el freno cuando ya estés girando a buena velocidad: sigue de lado mientras mantengas el giro. Más freno, más ángulo; suelta el volante para volver a agarrar. Con el kart parado, el freno es la marcha atrás.",
      drift: "DERRAPAR", brake: "FRENAR", gas: "ACELERAR", lap: "Vuelta", go: "¡YA!", wrong: "¡Al revés!", finish: "¡Meta!", closed: "La sala se ha cerrado.",
      full: "La sala está llena (8 jugadores).", started: "La carrera ya ha empezado: espera a la siguiente.", bad: "Ese código no es el de la sala.", kicked: "La tele te ha sacado de la sala.",
      lost: "Conexión perdida. Reconectando…", res: "Resultado", next: "Mira la tele para la siguiente carrera.", dnf: "Sin terminar" },
    en: { code: "Room code", name: "Your name", join: "Join", wait: "Waiting for the race to start…", auto: "Auto accelerate",
      how: "Slide your finger left or right to steer. Hold BRAKE to brake; to drift, press the brake when you're already turning at good speed: you stay sideways for as long as you keep steering. More brake, more angle; let go of the steering to grip again. When stopped, brake to reverse.",
      drift: "DRIFT", brake: "BRAKE", gas: "GAS", lap: "Lap", go: "GO!", wrong: "Wrong way!", finish: "Finish!", closed: "The room has been closed.",
      full: "The room is full (8 players).", started: "The race has already started: wait for the next one.", bad: "That's not the room code.", kicked: "The TV removed you from the room.",
      lost: "Connection lost. Reconnecting…", res: "Result", next: "Watch the TV for the next race.", dnf: "Did not finish" },
    fr: { code: "Code de la salle", name: "Ton prénom", join: "Entrer", wait: "En attente du départ…", auto: "Accélérer tout seul",
      how: "Glisse le doigt à gauche ou à droite pour tourner. Maintiens FREIN pour freiner ; pour déraper, freine quand tu tournes déjà à bonne vitesse : tu restes en glisse tant que tu continues à tourner. Plus de frein, plus d'angle ; relâche la direction pour retrouver l'adhérence. À l'arrêt, le frein fait marche arrière.",
      brake: "FREIN", gas: "GAZ", lap: "Tour", go: "PARTEZ !", wrong: "Mauvais sens !", finish: "Arrivée !", closed: "La salle a été fermée.",
      full: "La salle est pleine (8 joueurs).", started: "La course a déjà commencé : attends la suivante.", bad: "Ce n'est pas le code de la salle.", kicked: "La télé t'a retiré de la salle.",
      lost: "Connexion perdue. Reconnexion…", res: "Résultat", next: "Regarde la télé pour la prochaine course.", dnf: "Pas terminé" },
    pt: { code: "Código da sala", name: "O teu nome", join: "Entrar", wait: "À espera de que a corrida comece…", auto: "Acelerar sozinho",
      how: "Desliza o dedo para a esquerda ou para a direita para virar. Mantém TRAVAR para travar; para derrapar, carrega no travão quando já estiveres a virar a boa velocidade: continuas de lado enquanto mantiveres a viragem. Mais travão, mais ângulo; solta o volante para voltar a agarrar. Parado, o travão é a marcha-atrás.",
      brake: "TRAVAR", gas: "ACELERAR", lap: "Volta", go: "JÁ!", wrong: "Sentido contrário!", finish: "Meta!", closed: "A sala foi fechada.",
      full: "A sala está cheia (8 jogadores).", started: "A corrida já começou: espera pela próxima.", bad: "Esse não é o código da sala.", kicked: "A televisão tirou-te da sala.",
      lost: "Ligação perdida. A voltar a ligar…", res: "Resultado", next: "Olha para a televisão para a próxima corrida.", dnf: "Não terminou" },
    it: { code: "Codice della sala", name: "Il tuo nome", join: "Entra", wait: "In attesa che inizi la gara…", auto: "Accelera da solo",
      how: "Fai scorrere il dito a sinistra o a destra per sterzare. Tieni premuto FRENA per frenare; per derapare, premi il freno quando stai già sterzando a buona velocità: resti di traverso finché continui a sterzare. Più freno, più angolo; lascia lo sterzo per riprendere aderenza. Da fermo, il freno è la retromarcia.",
      brake: "FRENA", gas: "GAS", lap: "Giro", go: "VIA!", wrong: "Contromano!", finish: "Traguardo!", closed: "La sala è stata chiusa.",
      full: "La sala è piena (8 giocatori).", started: "La gara è già iniziata: aspetta la prossima.", bad: "Non è il codice della sala.", kicked: "La TV ti ha tolto dalla sala.",
      lost: "Connessione persa. Mi ricollego…", res: "Risultato", next: "Guarda la TV per la prossima gara.", dnf: "Non arrivato" },
    de: { code: "Raumcode", name: "Dein Name", join: "Beitreten", wait: "Warten auf den Start…", auto: "Automatisch Gas geben",
      how: "Wische nach links oder rechts zum Lenken. BREMSE halten zum Bremsen; zum Driften bremsen, wenn du mit gutem Tempo schon lenkst: du bleibst quer, solange du weiter lenkst. Mehr Bremse, mehr Winkel; Lenkung loslassen, um wieder Grip zu haben. Im Stand fährt die Bremse rückwärts.",
      brake: "BREMSE", gas: "GAS", lap: "Runde", go: "LOS!", wrong: "Falsche Richtung!", finish: "Ziel!", closed: "Der Raum wurde geschlossen.",
      full: "Der Raum ist voll (8 Spieler).", started: "Das Rennen läuft schon: Warte auf das nächste.", bad: "Das ist nicht der Raumcode.", kicked: "Der Fernseher hat dich aus dem Raum genommen.",
      lost: "Verbindung verloren. Neu verbinden…", res: "Ergebnis", next: "Schau auf den Fernseher für das nächste Rennen.", dnf: "Nicht im Ziel" },
    zh: { code: "房间码", name: "你的名字", join: "进入", wait: "等待比赛开始……", auto: "自动加速",
      how: "手指向左或向右滑动来转向。按住“刹车”就是刹车；要漂移，就在速度够快、已经在转弯时踩刹车：只要一直打着方向就会保持侧滑。刹车越久，角度越大；松开方向就恢复抓地。停住时，刹车就是倒车。",
      brake: "刹车", gas: "加速", lap: "圈", go: "出发！", wrong: "方向反了！", finish: "到达终点！", closed: "房间已关闭。",
      full: "房间已满（8 名玩家）。", started: "比赛已经开始了：请等下一场。", bad: "这不是房间码。", kicked: "电视已将你移出房间。",
      lost: "连接已断开，正在重新连接……", res: "结果", next: "看电视等待下一场比赛。", dnf: "未完成" },
    hi: { code: "कमरे का कोड", name: "आपका नाम", join: "जुड़ें", wait: "रेस शुरू होने का इंतज़ार…", auto: "अपने-आप रफ़्तार",
      how: "मोड़ने के लिए उँगली बाएँ या दाएँ सरकाएँ। ब्रेक लगाने के लिए ब्रेक दबाए रखें; ड्रिफ़्ट के लिए अच्छी रफ़्तार पर मुड़ते हुए ब्रेक दबाएँ: जब तक मोड़ते रहेंगे, तिरछे चलते रहेंगे। ज़्यादा ब्रेक, ज़्यादा कोण; पकड़ वापस पाने के लिए मोड़ना छोड़ दें। रुके होने पर ब्रेक से पीछे चलेंगे।",
      brake: "ब्रेक", gas: "रफ़्तार", lap: "लैप", go: "चलो!", wrong: "उलटी दिशा!", finish: "फ़िनिश!", closed: "कमरा बंद हो गया है।",
      full: "कमरा भर गया है (8 खिलाड़ी)।", started: "रेस शुरू हो चुकी है: अगली का इंतज़ार करें।", bad: "यह कमरे का कोड नहीं है।", kicked: "टीवी ने आपको कमरे से हटा दिया।",
      lost: "कनेक्शन टूट गया। फिर से जोड़ रहे हैं…", res: "नतीजा", next: "अगली रेस के लिए टीवी देखें।", dnf: "पूरा नहीं हुआ" },
    ar: { code: "رمز الغرفة", name: "اسمك", join: "دخول", wait: "بانتظار بدء السباق…", auto: "تسارع تلقائي",
      how: "اسحب إصبعك يسارًا أو يمينًا للانعطاف. اضغط الفرامل باستمرار للفرملة؛ وللانزلاق اضغط الفرامل وأنت تنعطف بالفعل بسرعة جيدة: تبقى منزلقًا ما دمت تنعطف. فرملة أكثر تعني زاوية أكبر؛ توقف عن الانعطاف لتستعيد التماسك. عند التوقف تعيدك الفرامل للخلف.",
      brake: "فرامل", gas: "تسارع", lap: "اللفّة", go: "انطلق!", wrong: "اتجاه معاكس!", finish: "خط النهاية!", closed: "أُغلقت الغرفة.",
      full: "الغرفة ممتلئة (8 لاعبين).", started: "بدأ السباق بالفعل: انتظر السباق التالي.", bad: "هذا ليس رمز الغرفة.", kicked: "أخرجك التلفاز من الغرفة.",
      lost: "انقطع الاتصال. جارٍ إعادة الاتصال…", res: "النتيجة", next: "انظر إلى التلفاز للسباق التالي.", dnf: "لم ينهِ" },
    ru: { code: "Код комнаты", name: "Твоё имя", join: "Войти", wait: "Ждём начала гонки…", auto: "Газ сам",
      how: "Веди пальцем влево или вправо, чтобы рулить. Держи ТОРМОЗ, чтобы тормозить; для заноса нажми тормоз, когда уже поворачиваешь на хорошей скорости: идёшь боком, пока держишь поворот. Больше тормоза — больше угол; отпусти руль, чтобы вернуть сцепление. На месте тормоз включает задний ход.",
      brake: "ТОРМОЗ", gas: "ГАЗ", lap: "Круг", go: "МАРШ!", wrong: "Не туда!", finish: "Финиш!", closed: "Комната закрыта.",
      full: "Комната заполнена (8 игроков).", started: "Гонка уже началась: подожди следующую.", bad: "Это не код комнаты.", kicked: "Телевизор убрал тебя из комнаты.",
      lost: "Связь потеряна. Подключаемся снова…", res: "Результат", next: "Смотри на телевизор, чтобы узнать о следующей гонке.", dnf: "Не финишировал" },
  }[L];
  { const st = document.createElement("style"); st.textContent = ".ph-drive { direction: ltr; }"; document.head.appendChild(st); }   // el volante, siempre izquierda-derecha
  const show = id => { for (const s of document.querySelectorAll(".ph-screen")) s.hidden = s.id !== id; $("bg").hidden = id === "scJoin"; layout(); };
  const qs = new URLSearchParams(location.search);
  const store = { get: k => { try { return localStorage.getItem("rc:" + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem("rc:" + k, v); } catch { } } };

  const LAND = { es: "Sujeta el móvil en horizontal: el mando es siempre apaisado.", en: "Hold your phone sideways: the controls are always landscape.", fr: "Tiens le téléphone à l'horizontale : la manette est toujours en mode paysage.",
    pt: "Segura o telemóvel na horizontal: o comando está sempre deitado.", it: "Tieni il telefono in orizzontale: i comandi sono sempre in orizzontale.", de: "Halte das Handy quer: Die Steuerung ist immer im Querformat.", zh: "请横握手机：操作界面始终为横屏。",
    hi: "फ़ोन को आड़ा पकड़ें: कंट्रोल हमेशा आड़े ही रहते हैं।", ar: "أمسك الهاتف أفقيًا: أزرار التحكم أفقية دائمًا.", ru: "Держи телефон горизонтально: управление всегда в альбомном виде." }[L];

  // ── Siempre apaisado ──
  // Pantalla completa y giro, si el móvil deja. Si no (iPhone, o rotación bloqueada), se gira el mando entero: html.rot.
  // La entrada no se gira: el teclado del móvil saldría en vertical.
  let rot = false, R = 80, fulled = false, laid = "";
  function full() {
    fulled = true;
    try { const h = document.documentElement, r = h.requestFullscreen && h.requestFullscreen(); if (r) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape")).catch(() => { }); } catch { }
  }
  document.addEventListener("pointerup", () => { if (!fulled && $("scJoin").hidden) full(); });   // tras recargar no hubo botón «Entrar»
  function layout() {
    const a = innerWidth, b = innerHeight, id = `${a}x${b}`; rot = b > a;
    const w = Math.max(a, b), h = Math.min(a, b), u = Math.min(h / 100, w / 160, 5.2), css = document.documentElement.style; R = Math.max(70, u * 29);
    document.documentElement.classList.toggle("rot", rot);
    css.setProperty("--w", w + "px"); css.setProperty("--h", h + "px"); css.setProperty("--u", u + "px"); css.setProperty("--r", R + "px");
    if (!$("scDrive").hidden) fitLabels();
    if (id !== laid && !$("bg").hidden) { laid = id; track(w, h); }
  }
  /** Los nombres largos se encogen hasta caber en su pedal */
  function fitLabels() {
    for (const s of document.querySelectorAll(".ph-pads span")) { s.style.fontSize = ""; const k = s.offsetWidth ? s.parentElement.clientWidth * 0.86 / s.offsetWidth : 1; if (k < 1) s.style.fontSize = Math.max(8, parseFloat(getComputedStyle(s).fontSize) * k) + "px"; }
  }
  /** Fondo: la pista al atardecer, dibujada una sola vez y oscura para no distraer ni gastar */
  function track(w, h) {
    const c = $("bg"), k = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d"); c.width = w * k; c.height = h * k; g.scale(k, k);
    const y0 = h * 0.5, m = w / 2, sky = g.createLinearGradient(0, 0, 0, y0); sky.addColorStop(0, "#1a1a30"); sky.addColorStop(1, "#6b3a3c"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = "#8f6138"; g.beginPath(); g.arc(m, y0, h * 0.17, Math.PI, 0); g.fill();
    for (const [col, amp, f, o] of [["#2c2540", 0.15, 1.7, 0.4], ["#1d2a2c", 0.09, 2.9, 2]]) {   // dos filas de montes
      g.fillStyle = col; g.beginPath(); g.moveTo(0, y0);
      for (let x = 0; x <= w; x += 6) g.lineTo(x, y0 - h * amp * (0.55 + 0.45 * Math.sin(x / w * 6.28 * f + o)) * (0.35 + 0.65 * Math.min(1, Math.abs(x - m) / (w * 0.3))));
      g.lineTo(w, y0); g.closePath(); g.fill();
    }
    const n = 16, Y = i => y0 + (h - y0) * (i / n) ** 2, at = (y, side) => m + side * (w * 0.012 + (y - y0) / (h - y0) * w * 0.4);   // bandas que se ensanchan hacia el que conduce
    const quad = (y1, y2, a1, b1, a2, b2, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a1, y1); g.lineTo(b1, y1); g.lineTo(b2, y2); g.lineTo(a2, y2); g.closePath(); g.fill(); };
    for (let i = 0; i < n; i++) {
      const y1 = Y(i), y2 = Y(i + 1) + 0.5, e1 = at(y1, 1) - m, e2 = at(y2, 1) - m;
      g.fillStyle = i % 2 ? "#17281f" : "#1a2d23"; g.fillRect(0, y1, w, y2 - y1);
      quad(y1, y2, m - e1 * 1.1, m + e1 * 1.1, m - e2 * 1.1, m + e2 * 1.1, i % 2 ? "#7a2f2b" : "#8b8590");   // pianos
      quad(y1, y2, m - e1, m + e1, m - e2, m + e2, "#24222c");
      if (i % 2) quad(y1, y2, m - e1 * 0.025, m + e1 * 0.025, m - e2 * 0.025, m + e2 * 0.025, "#5d5966");
    }
  }
  addEventListener("resize", () => { release(); layout(); });

  $("lbCode").textContent = TX.code; $("lbName").textContent = TX.name; $("btJoin").textContent = TX.join;
  $("waitTx").textContent = TX.wait; $("lbAuto").textContent = TX.auto; $("howTx").textContent = TX.how + " " + LAND;
  $("bBrake").querySelector("span").textContent = TX.brake; $("bGas").querySelector("span").textContent = TX.gas;

  // ── «Tu kart»: carrocería, casco, dorsal y pegatina (se guarda en el móvil por perfil y se manda a la tele) ──
  const KT = {
    es: ["Tu kart", "Carrocería", "Casco", "Dorsal", "Pegatina"], en: ["Your kart", "Body", "Helmet", "Number", "Sticker"],
    fr: ["Ton kart", "Carrosserie", "Casque", "Numéro", "Autocollant"], pt: ["O teu kart", "Carroçaria", "Capacete", "Número", "Autocolante"],
    it: ["Il tuo kart", "Carrozzeria", "Casco", "Numero", "Adesivo"], de: ["Dein Kart", "Karosserie", "Helm", "Startnummer", "Aufkleber"],
    zh: ["你的卡丁车", "车身", "头盔", "号码", "贴纸"], hi: ["आपकी कार्ट", "बॉडी", "हेलमेट", "नंबर", "स्टिकर"],
    ar: ["عربتك", "الهيكل", "الخوذة", "الرقم", "الملصق"], ru: ["Твой карт", "Кузов", "Шлем", "Номер", "Наклейка"],
  }[L];
  const KX = {"es": ["Otra vez", "¡Votado! Esperando al resto…", "Bronce", "Plata", "Oro", "Autor"], "en": ["Again", "Voted! Waiting for the others…", "Bronze", "Silver", "Gold", "Author"], "fr": ["Encore", "Voté ! On attend les autres…", "Bronze", "Argent", "Or", "Auteur"], "pt": ["Outra vez", "Votado! À espera dos outros…", "Bronze", "Prata", "Ouro", "Autor"], "it": ["Ancora", "Votato! Aspettiamo gli altri…", "Bronzo", "Argento", "Oro", "Autore"], "de": ["Nochmal", "Abgestimmt! Warten auf die anderen…", "Bronze", "Silber", "Gold", "Autor"], "zh": ["再来一次", "已投票！等其他人…", "铜牌", "银牌", "金牌", "作者"], "hi": ["फिर से", "वोट हो गया! बाकियों का इंतज़ार…", "कांस्य", "रजत", "स्वर्ण", "लेखक"], "ar": ["مرة أخرى", "تم التصويت! ننتظر الباقين…", "برونزية", "فضية", "ذهبية", "المؤلف"], "ru": ["Ещё раз", "Голос принят! Ждём остальных…", "Бронза", "Серебро", "Золото", "Автор"]}[L] || ["Again", "Voted!", "Bronze", "Silver", "Gold", "Author"];
  $("btVote").textContent = "🔁 " + KX[0];
  $("kDsgL").textContent = ({"es": "Dibujo del casco", "en": "Helmet design", "fr": "Motif du casque", "pt": "Desenho do capacete", "it": "Disegno del casco", "de": "Helmdesign", "zh": "头盔图案", "hi": "हेलमेट का डिज़ाइन", "ar": "رسمة الخوذة", "ru": "Рисунок шлема"})[L] || "Helmet design";
  $("kTitle").textContent = KT[0]; $("kBodyL").textContent = KT[1]; $("kHelmL").textContent = KT[2]; $("kNumL").textContent = KT[3]; $("kStkL").textContent = KT[4];
  const BODY = ["#d94a3a", "#f08a2a", "#f2c230", "#3aa35b", "#1fa3a8", "#2f7fbf", "#8e5bc4", "#e06aa0", "#f2f2f2", "#2b2c30"];
  const HELM = ["#f6f3ea", "#f2c230", "#d94a3a", "#2f7fbf", "#3aa35b", "#e06aa0", "#2b2c30", "#8e5bc4"];
  const STK = ["⭐", "⚡", "❤️", "🔥", "🌸", "🐾"];
  const DSG = ["◯", "┃", "┃┃", "◎"];   // el dibujo del casco
  let look = null;
  const lookKey = () => "kart:" + (uid || $("inName").value.trim() || "anon");
  function loadLook(color) {
    try { look = JSON.parse(store.get(lookKey()) || "null"); } catch { look = null; }
    if (!look) look = { c: color || BODY[0], h: HELM[0], n: 1 + Math.floor(Math.random() * 99), s: Math.floor(Math.random() * STK.length), d: Math.floor(Math.random() * 4) };
    if (look.d == null) look.d = 1;
    delete look.k;   // el modo niño ya no existe: todos corren igual
    paintKart();
  }
  function sendLook() { store.set(lookKey(), JSON.stringify(look)); if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: "kart", ...look })); }
  function swatches(box, list, key) {
    box.innerHTML = "";
    list.forEach(v => { const b = document.createElement("button"); if (key === "s" || key === "d") b.textContent = v; else b.style.background = v;
      const val = key === "s" || key === "d" ? list.indexOf(v) : v; b.classList.toggle("on", look[key] === val);
      b.onclick = () => { look[key] = val; paintKart(); sendLook(); }; box.appendChild(b); });
  }
  function paintKart() {
    swatches($("kBody"), BODY, "c"); swatches($("kHelm"), HELM, "h"); swatches($("kDsg"), DSG, "d"); swatches($("kStk"), STK, "s"); $("kNum").textContent = look.n;
    // el monoplaza de perfil: morro largo, alerones, pontón, halo, casco y ruedas grandes
    const g = $("kPrev").getContext("2d"), W = 320, H = 150; g.clearRect(0, 0, W, H); g.lineJoin = "round";
    const ink = "#231d2b", rr = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = 3.5; g.strokeStyle = ink; g.stroke(); };
    rr(30, 112, 262, 6, 3, "#2c2f3a");                // suelo
    g.beginPath(); g.moveTo(150, 84); g.lineTo(300, 98); g.lineTo(300, 106); g.lineTo(150, 112); g.closePath(); g.fillStyle = look.c; g.fill(); g.lineWidth = 3.5; g.strokeStyle = ink; g.stroke();   // morro
    rr(276, 104, 30, 8, 3, "#2c2f3a");                // alerón delantero
    rr(60, 80, 130, 32, 14, look.c);                  // monocasco y capó
    rr(96, 94, 70, 16, 8, "#f6f3ea");                 // pontón
    rr(70, 62, 50, 20, 10, look.c);                   // la aleta / toma de aire
    rr(20, 54, 14, 52, 4, "#2c2f3a"); rr(14, 50, 46, 10, 3, look.c);   // alerón de atrás
    g.beginPath(); g.arc(150, 70, 16, 0, Math.PI * 2); g.fillStyle = look.h; g.fill(); g.lineWidth = 3.5; g.stroke();   // casco
    if (look.d === 1) { g.fillStyle = look.c; g.fillRect(146, 54, 8, 32); } else if (look.d === 2) { g.fillStyle = look.c; g.fillRect(140, 56, 5, 28); g.fillRect(155, 56, 5, 28); } else if (look.d === 3) { g.strokeStyle = look.c; g.lineWidth = 4; g.beginPath(); g.moveTo(135, 66); g.lineTo(165, 66); g.stroke(); }
    g.strokeStyle = ink; g.beginPath(); g.ellipse(160, 70, 7, 5, 0, 0, Math.PI * 2); g.fillStyle = "#2a3b55"; g.fill();
    g.lineWidth = 4; g.beginPath(); g.moveTo(130, 76); g.quadraticCurveTo(160, 48, 190, 80); g.stroke();   // halo
    for (const [x, r] of [[66, 26], [248, 23]]) { g.beginPath(); g.arc(x, 112, r, 0, Math.PI * 2); g.fillStyle = "#24252c"; g.fill(); g.lineWidth = 3.5; g.stroke(); g.beginPath(); g.arc(x, 112, r * 0.6, 0, Math.PI * 2); g.fillStyle = "#3a3d46"; g.fill(); g.beginPath(); g.arc(x, 112, r * 0.62, 0, Math.PI * 2); g.strokeStyle = look.c; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = ink; }
    g.beginPath(); g.arc(122, 101, 11, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2.5; g.stroke();
    g.fillStyle = ink; g.font = "900 12px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(look.n), 122, 102);
    g.font = "18px system-ui, sans-serif"; g.fillText(STK[look.s] || "", 95, 72);
  }
  $("kMinus").onclick = () => { look.n = look.n <= 1 ? 99 : look.n - 1; paintKart(); sendLook(); };
  $("kPlus").onclick = () => { look.n = look.n >= 99 ? 1 : look.n + 1; paintKart(); sendLook(); };
  $("inCode").value = (qs.get("c") || store.get("code") || "").toUpperCase();
  $("inName").value = store.get("name") || "";
  $("opAuto").checked = store.get("auto") !== "0";
  $("opAuto").onchange = () => { store.set("auto", $("opAuto").checked ? "1" : "0"); syncGas(); };
  // volante por inclinación: el móvil apaisado se gira como un volante (la gravedad, vista en la pantalla, dice cuánto)
  $("lbTilt").textContent = {"es": "Girar inclinando el móvil (como un volante)", "en": "Steer by tilting the phone (like a wheel)", "fr": "Tourner en inclinant le téléphone (comme un volant)", "pt": "Virar inclinando o telemóvel (como um volante)", "it": "Sterza inclinando il telefono (come un volante)", "de": "Lenken durch Neigen des Handys (wie ein Lenkrad)", "zh": "倾斜手机转向（像方向盘一样）", "hi": "फ़ोन झुकाकर मोड़ें (स्टीयरिंग की तरह)", "ar": "التوجيه بإمالة الهاتف (مثل المقود)", "ru": "Руль наклоном телефона"}[L] || "Steer by tilting the phone";
  let tilt = store.get("tilt") === "1", tiltS = 0;
  $("opTilt").checked = tilt;
  const onMotion = e => {
    const g = e.accelerationIncludingGravity; if (!g || g.x == null) return;
    const a = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * Math.PI / 180 + (rot ? Math.PI / 2 : 0);   // con el mando girado, la pantalla sigue en vertical pero el móvil está apaisado
    const sx = g.x * Math.cos(a) + g.y * Math.sin(a), sy = -g.x * Math.sin(a) + g.y * Math.cos(a);
    const ang = Math.atan2(sx, Math.abs(sy) + 0.01) * 180 / Math.PI;   // 0 = recto; ±28° = volante a tope
    tiltS = Math.max(-1, Math.min(1, (Math.abs(ang) < 3 ? 0 : (ang - Math.sign(ang) * 3)) / 25));
  };
  const setTilt = on => { tilt = on; store.set("tilt", on ? "1" : "0"); if (on) addEventListener("devicemotion", onMotion); else removeEventListener("devicemotion", onMotion); document.body.classList.toggle("tilt", on); };
  $("opTilt").onchange = async () => {
    let ok = $("opTilt").checked;
    if (ok && typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) { try { ok = (await DeviceMotionEvent.requestPermission()) === "granted"; } catch { ok = false; } }
    $("opTilt").checked = ok; setTilt(ok);
  };
  if (tilt) setTilt(true);
  function syncGas() { $("bGas").hidden = $("opAuto").checked; $("scDrive").classList.toggle("auto", $("opAuto").checked); }   // sin acelerador, el freno ocupa el sitio del pulgar
  syncGas();

  // perfiles de la casa
  let uid = store.get("uid") || "";
  async function loadProfiles() {
    const c = $("inCode").value.trim().toUpperCase(); if (c.length !== 4) return;
    try {
      const r = await fetch(`/p/profiles?c=${c}`).then(x => x.json()); if (!r.ok) return;
      const box = $("profiles"); box.innerHTML = "";
      for (const p of r.profiles || []) {
        const b = document.createElement("button"); b.className = "ph-prof" + (p.id === uid ? " on" : "");
        const i = document.createElement("i"); i.style.background = p.color;
        if (p.has_photo) i.style.backgroundImage = `url(/p/avatar/${p.id}?c=${c})`;
        b.append(i, document.createTextNode(p.name));
        b.onclick = () => { uid = p.id; $("inName").value = p.name; for (const x of box.children) x.classList.toggle("on", x === b); };
        box.appendChild(b);
      }
    } catch { }
  }
  $("inCode").oninput = loadProfiles; loadProfiles();

  // ── conexión ──
  let ws = null, me = null, token = store.get("tok") || "", phase = "lobby", wantOpen = false, retry = 0;
  function connect() {
    const c = $("inCode").value.trim().toUpperCase();
    const u = `ws://${location.host}/ws?c=${encodeURIComponent(c)}&name=${encodeURIComponent($("inName").value.trim())}&uid=${encodeURIComponent(uid)}&tok=${encodeURIComponent(token)}`;
    wantOpen = true;
    const s = ws = new WebSocket(u);   // si se vuelve a entrar antes de que esta termine, la vieja ya no cuenta
    ws.onopen = () => { retry = 0; };
    ws.onmessage = e => { if (ws !== s) return; let d; try { d = JSON.parse(e.data); } catch { return; } onMsg(d); };
    ws.onclose = () => {
      if (ws !== s) return;
      ws = null;
      if (!wantOpen) return;
      if (!me) { $("joinErr").textContent = TX.bad; $("joinErr").hidden = false; show("scJoin"); wantOpen = false; return; }
      $("dMsg").textContent = TX.lost; $("waitTx").textContent = TX.lost;
      setTimeout(connect, Math.min(4000, 500 + retry++ * 700));
    };
  }
  $("btJoin").onclick = () => {
    $("joinErr").hidden = true;
    store.set("code", $("inCode").value.trim().toUpperCase()); store.set("name", $("inName").value.trim()); store.set("uid", uid);
    if ($("inCode").value.trim().length !== 4) { $("joinErr").textContent = TX.bad; $("joinErr").hidden = false; return; }
    full(); connect();
  };
  function end(msg, big = "") { wantOpen = false; $("endBig").textContent = big; $("endTx").textContent = msg; show("scEnd"); if (ws) ws.close(); }
  function onMsg(d) {
    if (d.t === "hello") {
      me = d; token = d.token; store.set("tok", token);
      document.documentElement.style.setProperty("--me", d.color);
      $("meDot").style.background = d.color; $("meName").textContent = d.name; $("waitTx").textContent = TX.wait;
      if (!look) loadLook(d.color); sendLook();
      setPhase(d.phase);
    } else if (d.t === "phase") setPhase(d.phase, d.info);
    else if (d.t === "st") onState(d);
    else if (d.t === "ev") buzz(d.k === "lap" ? [40, 40, 40] : d.k === "curb" ? 14 : 60);
    else if (d.t === "closed") { store.set("tok", ""); end(TX.closed); }
    else if (d.t === "full") end(TX.full);
    else if (d.t === "started") end(TX.started);
    else if (d.t === "kicked") { store.set("tok", ""); end(TX.kicked); }
  }
  function buzz(p) {   // solo si el navegador lo deja (tras tocar la pantalla)
    try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch { }
  }
  // la cámara de cada uno: 🎥 la cambia (cerca, lejos, alta) y el móvil la recuerda
  const CAMN = {"es": ["Cerca", "Lejos", "Alta"], "en": ["Near", "Far", "High"], "fr": ["Près", "Loin", "Haute"], "pt": ["Perto", "Longe", "Alta"], "it": ["Vicina", "Lontana", "Alta"], "de": ["Nah", "Weit", "Hoch"], "zh": ["近", "远", "高"], "hi": ["पास", "दूर", "ऊँचा"], "ar": ["قريبة", "بعيدة", "عالية"], "ru": ["Близко", "Далеко", "Сверху"]}[L] || ["Near", "Far", "High"];
  let cam = +(store.get("cam") || 0);
  const showCam = () => { $("bCam").textContent = "🎥 " + CAMN[cam]; };
  const sendCam = () => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: "cam", v: cam })); };
  $("bCam").onclick = () => { cam = (cam + 1) % 3; store.set("cam", String(cam)); showCam(); sendCam(); buzz(15); };
  showCam();
  function setPhase(p, info) {
    phase = p; release();
    if (p === "race" && store.get("cam") != null) setTimeout(sendCam, 300);
    if (p === "lobby") show("scWait");
    else if (p === "race") show("scDrive");
    else if (p === "results") {
      const r = info && info.res && info.res[me && me.id];
      $("endBig").textContent = r ? (r.pos ? r.pos + "º" : "–") : "";
      $("endTx").textContent = r ? (r.time ? r.time : TX.dnf) + " · " + TX.next : TX.next;
      if (r && r.champ) $("endTx").textContent += ` · 🏆 ${r.champ.pts} pts (${r.champ.pos}º)` + (r.champ.final ? "" : ` · ${r.champ.i}/${r.champ.n}`);
      $("endMedal").textContent = r && r.medal ? ["", "🥉 " + KX[2], "🥈 " + KX[3], "🥇 " + KX[4], "💎 " + KX[5]][r.medal] : "";
      const bv = $("btVote"); bv.hidden = false; bv.classList.remove("on"); bv.textContent = "🔁 " + KX[0];
      bv.onclick = () => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: "vote" })); bv.classList.add("on"); bv.textContent = KX[1]; buzz(30); };
      document.body.classList.remove("p1", "p2", "p3"); lastPos = 0;
      buzz(r && r.pos === 1 ? [80, 60, 80, 60, 200] : 120);
      show("scEnd");
    }
  }
  let lastPos = 0;
  function onState(d) {
    const m = d.me || {};
    $("dPos").textContent = m.pos ? m.pos + "º" : "";
    // el color de la pantalla según el puesto, y un toque al ganar o perder un puesto
    if (m.pos && m.pos !== lastPos) { if (lastPos) buzz(m.pos < lastPos ? [25, 40, 25] : 60); lastPos = m.pos; document.body.classList.remove("p1", "p2", "p3"); if (m.pos <= 3 && !m.fin) document.body.classList.add("p" + m.pos); }
    $("dLap").textContent = m.laps > 1 ? `${TX.lap} ${m.lap}/${m.laps}` : m.km || "";
    $("dMsg").textContent = m.fin ? TX.finish : m.wrong ? TX.wrong : "";
    const c = d.g && d.g.count;
    const el = $("dCount");
    if (c != null && c > -1) { el.hidden = false; el.textContent = c > 0 ? c : TX.go; } else el.hidden = true;
  }

  // ── controles ──
  const st = { s: 0, b: 0, a: 0, d: 0 };
  const zs = $("zSteer"), knob = $("knob"), rail = $("rail"), until = { a: 0, b: 0 }, held = {};   // until: un toque muy corto dura al menos 100 ms, para que no se pierda entre dos envíos
  let steerId = null, cx = 0;
  const cap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { } };
  const at = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];   // el dedo, en las coordenadas del mando apaisado
  const setKnob = () => { knob.style.transform = `translateX(${st.s * R}px)`; };
  function steerAt(e) {
    const d = at(e)[0] - cx, r = d < 0 ? Math.max(40, Math.min(R, cx - 12)) : R;   // con el pulgar cerca del borde izquierdo hay menos sitio: el tope llega antes
    st.s = Math.max(-1, Math.min(1, d / r));
    if (Math.abs(d) > r) { cx += d - Math.sign(d) * r; rail.style.left = cx - rail.offsetWidth / 2 + "px"; }   // si el dedo se pasa, el carril lo sigue: al volver, gira al momento
    setKnob();
  }
  // El volante nace centrado donde se pone el dedo: no hay que buscarlo sin mirar
  zs.addEventListener("pointerdown", e => {
    if (steerId != null) return; steerId = e.pointerId; cap(zs, e);
    const [x, y] = at(e), h = rail.offsetHeight; cx = x;
    rail.style.cssText = `left:${cx - rail.offsetWidth / 2}px;top:${Math.max(0, Math.min(zs.offsetHeight - h, y - h / 2))}px;bottom:auto`; zs.classList.add("on"); steerAt(e);
  });
  zs.addEventListener("pointermove", e => { if (e.pointerId === steerId) steerAt(e); });
  const stopSteer = e => { if (e && e.pointerId !== steerId) return; steerId = null; st.s = 0; rail.style.cssText = ""; zs.classList.remove("on"); setKnob(); };
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) zs.addEventListener(n, stopSteer);
  zs.addEventListener("touchstart", e => e.preventDefault(), { passive: false });   // que el borde izquierdo no vuelva a la página anterior
  for (const [id, k] of [["bBrake", "b"], ["bGas", "a"]]) {
    const b = $(id);
    b.addEventListener("pointerdown", e => { held[k] = e.pointerId; st[k] = 1; until[k] = performance.now() + 100; b.classList.add("on"); cap(b, e); });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, e => { if (held[k] === e.pointerId) { held[k] = null; st[k] = 0; b.classList.remove("on"); } });
  }
  function release() { stopSteer(); for (const [id, k] of [["bBrake", "b"], ["bGas", "a"]]) { held[k] = null; st[k] = 0; until[k] = 0; $(id).classList.remove("on"); } }
  addEventListener("blur", release); document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  document.addEventListener("contextmenu", e => e.preventDefault());
  // envío: ≈30 por segundo en carrera; latido cada 5 s si no
  let last = 0;
  setInterval(() => {
    if (!ws || ws.readyState !== 1) return;
    const now = Date.now();
    if (phase === "race") {
      if (tilt && steerId == null) { st.s = tiltS; setKnob(); }   // con el dedo en el volante de la pantalla, manda el dedo
      const on = k => st[k] || until[k] > performance.now() ? 1 : 0, b = on("b");
      ws.send(JSON.stringify({ t: "in", s: +st.s.toFixed(3), a: $("opAuto").checked ? (b ? 0 : 1) : on("a"), b, d: st.d }));
      last = now;
    } else if (now - last > 5000) { ws.send('{"t":"hb"}'); last = now; }
  }, 33);
  if (token && $("inCode").value) connect();   // volver a la sala tras recargar
  else show("scJoin");
})();
