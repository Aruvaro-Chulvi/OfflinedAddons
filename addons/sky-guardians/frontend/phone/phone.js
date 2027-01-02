/* 🛩️ Arcade Flow Sky Defender — el mando en el móvil
   Entra en la sala con el código, manda lo que pulsas por WebSocket (≈30 veces por segundo: palanca y botones) y enseña
   lo tuyo: vida, cohetes, bengalas, derribos y las ventajas para elegir. La partida la lleva la pantalla del ordenador. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const TX = {
    es: { code: "Código de la sala", name: "Tu nombre", join: "Entrar", wait: "Ya estás dentro. La partida empieza en la pantalla grande.", inv: "Palanca invertida (arriba = bajar)", gun: "DISPARO", sec: "COHETES", flare: "BENGALAS", boost: "TURBO", brake: "FRENO", lock: "OBJETIVO",
      how: ["<b>Palanca:</b> arriba sube, abajo baja, a los lados gira.", "<b>Cohetes:</b> mantén pulsado para fijar enemigos y suelta para lanzar.", "<b>Bengalas:</b> úsalas cuando te persiga un misil.", "Sujeta el móvil en horizontal: el mando es siempre apaisado."],
      perk: "🎁 Elige ventaja", missile: "¡MISIL! Bengalas", down: "Derribado: vuelves enseguida", hot: "Cañón caliente", kills: "Derribos: {n}", held: "La torre ha aguantado", rec: "¡Récord de equipo!", mine: "Tus derribos: {n} de {m}", again: "Otra vez", closed: "La sala se ha cerrado.", full: "La sala está llena.", started: "La partida ya ha empezado: espera a la siguiente.", bad: "Ese código no es el de la sala.", kicked: "Te han quitado de la sala.", lost: "Conexión perdida. Reconectando…" },
    en: { code: "Room code", name: "Your name", join: "Join", wait: "You are in. The game starts on the big screen.", inv: "Inverted stick (up = dive)", gun: "FIRE", sec: "ROCKETS", flare: "FLARES", boost: "TURBO", brake: "BRAKE", lock: "TARGET",
      how: ["<b>Stick:</b> up climbs, down dives, sideways turns.", "<b>Rockets:</b> hold to lock enemies, release to fire.", "<b>Flares:</b> use them when a missile is chasing you.", "Hold your phone sideways: the controls are always landscape."],
      perk: "🎁 Choose a perk", missile: "MISSILE! Flares", down: "Shot down: back in a moment", hot: "Gun overheated", kills: "Kills: {n}", held: "The tower held for", rec: "Team record!", mine: "Your kills: {n} of {m}", again: "Play again", closed: "The room has been closed.", full: "The room is full.", started: "The game has already started: wait for the next one.", bad: "That is not the room code.", kicked: "You were removed from the room.", lost: "Connection lost. Reconnecting…" },
    fr: { code: "Code de la salle", name: "Ton nom", join: "Entrer", wait: "Tu es dans la salle. La partie commence sur le grand écran.", inv: "Manche inversé (haut = descendre)", gun: "TIR", sec: "ROQUETTES", flare: "LEURRES", boost: "TURBO", brake: "FREIN", lock: "CIBLE",
      how: ["<b>Manche :</b> haut pour monter, bas pour descendre, côtés pour tourner.", "<b>Roquettes :</b> maintiens pour verrouiller, relâche pour tirer.", "<b>Leurres :</b> à utiliser quand un missile te poursuit.", "Tiens le téléphone à l'horizontale : la manette est toujours en mode paysage."],
      perk: "🎁 Choisis un atout", missile: "MISSILE ! Leurres", down: "Abattu : tu reviens tout de suite", hot: "Canon en surchauffe", kills: "Victoires : {n}", held: "La tour a tenu", rec: "Record d'équipe !", mine: "Tes victoires : {n} sur {m}", again: "Rejouer", closed: "La salle est fermée.", full: "La salle est pleine.", started: "La partie a déjà commencé : attends la suivante.", bad: "Ce n'est pas le code de la salle.", kicked: "Tu as été retiré de la salle.", lost: "Connexion perdue. Reconnexion…" },
    pt: { code: "Código da sala", name: "O teu nome", join: "Entrar", wait: "Já estás dentro. A partida começa no ecrã grande.", inv: "Manípulo invertido (cima = descer)", gun: "DISPARO", sec: "FOGUETES", flare: "SINALIZADORES", boost: "TURBO", brake: "TRAVÃO", lock: "ALVO",
      how: ["<b>Manípulo:</b> cima sobe, baixo desce, para os lados vira.", "<b>Foguetes:</b> mantém premido para fixar inimigos e solta para lançar.", "<b>Sinalizadores:</b> usa-os quando um míssil te perseguir.", "Segura o telemóvel na horizontal: o comando está sempre deitado."],
      perk: "🎁 Escolhe vantagem", missile: "MÍSSIL! Sinalizadores", down: "Abatido: voltas já", hot: "Canhão quente", kills: "Abates: {n}", held: "A torre aguentou", rec: "Recorde de equipa!", mine: "Os teus abates: {n} de {m}", again: "Outra vez", closed: "A sala foi fechada.", full: "A sala está cheia.", started: "A partida já começou: espera pela próxima.", bad: "Esse não é o código da sala.", kicked: "Foste removido da sala.", lost: "Ligação perdida. A ligar de novo…" },
    it: { code: "Codice della stanza", name: "Il tuo nome", join: "Entra", wait: "Sei dentro. La partita comincia sullo schermo grande.", inv: "Leva invertita (su = scendere)", gun: "FUOCO", sec: "RAZZI", flare: "BENGALA", boost: "TURBO", brake: "FRENO", lock: "BERSAGLIO",
      how: ["<b>Leva:</b> su sale, giù scende, ai lati gira.", "<b>Razzi:</b> tieni premuto per agganciare i nemici e rilascia per lanciare.", "<b>Bengala:</b> usali quando un missile ti insegue.", "Tieni il telefono in orizzontale: i comandi sono sempre in orizzontale."],
      perk: "🎁 Scegli un vantaggio", missile: "MISSILE! Bengala", down: "Abbattuto: torni subito", hot: "Cannone surriscaldato", kills: "Abbattuti: {n}", held: "La torre ha resistito", rec: "Record di squadra!", mine: "I tuoi abbattimenti: {n} su {m}", again: "Ancora", closed: "La stanza è stata chiusa.", full: "La stanza è piena.", started: "La partita è già iniziata: aspetta la prossima.", bad: "Non è il codice della stanza.", kicked: "Sei stato tolto dalla stanza.", lost: "Connessione persa. Riconnessione…" },
    de: { code: "Raumcode", name: "Dein Name", join: "Beitreten", wait: "Du bist drin. Das Spiel startet auf dem großen Bildschirm.", inv: "Steuerung umkehren (hoch = sinken)", gun: "FEUER", sec: "RAKETEN", flare: "TÄUSCHKÖRPER", boost: "TURBO", brake: "BREMSE", lock: "ZIEL",
      how: ["<b>Knüppel:</b> hoch steigt, runter sinkt, seitlich lenkt.", "<b>Raketen:</b> halten, um Gegner zu erfassen, loslassen zum Abfeuern.", "<b>Täuschkörper:</b> einsetzen, wenn dich eine Rakete verfolgt.", "Halte das Handy quer: Die Steuerung ist immer im Querformat."],
      perk: "🎁 Vorteil wählen", missile: "RAKETE! Täuschkörper", down: "Abgeschossen: gleich zurück", hot: "Kanone überhitzt", kills: "Abschüsse: {n}", held: "Der Turm hielt", rec: "Teamrekord!", mine: "Deine Abschüsse: {n} von {m}", again: "Noch einmal", closed: "Der Raum wurde geschlossen.", full: "Der Raum ist voll.", started: "Das Spiel läuft schon: Warte auf das nächste.", bad: "Das ist nicht der Raumcode.", kicked: "Du wurdest aus dem Raum entfernt.", lost: "Verbindung verloren. Neuer Versuch…" },
    zh: { code: "房间代码", name: "你的名字", join: "加入", wait: "你已加入。游戏将在大屏幕上开始。", inv: "反转摇杆（上推 = 俯冲）", gun: "开火", sec: "火箭", flare: "诱饵弹", boost: "加速", brake: "减速", lock: "目标",
      how: ["<b>摇杆：</b>上推爬升，下拉俯冲，左右转向。", "<b>火箭：</b>按住锁定敌人，松开发射。", "<b>诱饵弹：</b>被导弹追踪时使用。", "请横握手机：操作界面始终为横屏。"],
      perk: "🎁 选择强化", missile: "导弹来袭！诱饵弹", down: "被击落：马上返回", hot: "机炮过热", kills: "击落：{n}", held: "塔坚持了", rec: "团队新纪录！", mine: "你的击落：{n} / {m}", again: "再来一局", closed: "房间已关闭。", full: "房间已满。", started: "游戏已经开始：请等下一局。", bad: "房间代码不正确。", kicked: "你已被移出房间。", lost: "连接中断，正在重连…" },
    hi: { code: "कमरे का कोड", name: "आपका नाम", join: "शामिल हों", wait: "आप अंदर हैं। खेल बड़ी स्क्रीन पर शुरू होगा।", inv: "उल्टी स्टिक (ऊपर = नीचे जाना)", gun: "फ़ायर", sec: "रॉकेट", flare: "फ़्लेयर", boost: "टर्बो", brake: "ब्रेक", lock: "निशाना",
      how: ["<b>स्टिक:</b> ऊपर से चढ़ें, नीचे से उतरें, दाएँ-बाएँ से मुड़ें।", "<b>रॉकेट:</b> दुश्मन पर निशाना बाँधने के लिए दबाए रखें, छोड़ने पर चलेगा।", "<b>फ़्लेयर:</b> जब मिसाइल पीछा करे तब इस्तेमाल करें।", "फ़ोन को आड़ा पकड़ें: कंट्रोल हमेशा आड़े ही रहते हैं।"],
      perk: "🎁 बढ़त चुनें", missile: "मिसाइल! फ़्लेयर", down: "गिरा दिए गए: अभी लौटेंगे", hot: "तोप गरम है", kills: "गिराए: {n}", held: "टावर इतनी देर टिका", rec: "टीम रिकॉर्ड!", mine: "आपने गिराए: {m} में से {n}", again: "फिर से", closed: "कमरा बंद हो गया।", full: "कमरा भरा हुआ है।", started: "खेल शुरू हो चुका है: अगले का इंतज़ार करें।", bad: "यह कमरे का कोड नहीं है।", kicked: "आपको कमरे से हटा दिया गया।", lost: "कनेक्शन टूट गया। फिर से जुड़ रहे हैं…" },
    ar: { code: "رمز الغرفة", name: "اسمك", join: "دخول", wait: "أنت في الغرفة. تبدأ اللعبة على الشاشة الكبيرة.", inv: "عصا معكوسة (أعلى = هبوط)", gun: "إطلاق", sec: "صواريخ", flare: "شعلات", boost: "تيربو", brake: "إبطاء", lock: "الهدف",
      how: ["<b>العصا:</b> أعلى للصعود، أسفل للهبوط، وللجانبين للانعطاف.", "<b>الصواريخ:</b> اضغط مطولًا لتثبيت الأعداء ثم اترك للإطلاق.", "<b>الشعلات:</b> استخدمها عندما يلاحقك صاروخ.", "أمسك الهاتف أفقيًا: أزرار التحكم أفقية دائمًا."],
      perk: "🎁 اختر ميزة", missile: "صاروخ! شعلات", down: "أُسقطت: ستعود حالًا", hot: "المدفع ساخن", kills: "الإسقاطات: {n}", held: "صمد البرج", rec: "رقم قياسي للفريق!", mine: "إسقاطاتك: {n} من {m}", again: "مرة أخرى", closed: "أُغلقت الغرفة.", full: "الغرفة ممتلئة.", started: "بدأت اللعبة بالفعل: انتظر التالية.", bad: "هذا ليس رمز الغرفة.", kicked: "تم إخراجك من الغرفة.", lost: "انقطع الاتصال. جارٍ إعادة الاتصال…" },
    ru: { code: "Код комнаты", name: "Твоё имя", join: "Войти", wait: "Ты в комнате. Игра начнётся на большом экране.", inv: "Обратная ручка (вверх = снижение)", gun: "ОГОНЬ", sec: "РАКЕТЫ", flare: "ЛОВУШКИ", boost: "ТУРБО", brake: "ТОРМОЗ", lock: "ЦЕЛЬ",
      how: ["<b>Ручка:</b> вверх — подъём, вниз — снижение, в стороны — поворот.", "<b>Ракеты:</b> удерживай, чтобы захватить врагов, отпусти для пуска.", "<b>Ловушки:</b> используй, когда за тобой летит ракета.", "Держи телефон горизонтально: управление всегда в альбомном виде."],
      perk: "🎁 Выбери усиление", missile: "РАКЕТА! Ловушки", down: "Сбит: скоро вернёшься", hot: "Пушка перегрета", kills: "Сбито: {n}", held: "Башня продержалась", rec: "Рекорд команды!", mine: "Сбито тобой: {n} из {m}", again: "Ещё раз", closed: "Комната закрыта.", full: "Комната заполнена.", started: "Игра уже началась: дождись следующей.", bad: "Это не код комнаты.", kicked: "Тебя убрали из комнаты.", lost: "Связь потеряна. Подключаемся…" },
  };
  // v2.1: aviso de que te están fijando y menciones del final
  const X21 = {
    es: { high: "¡Te fijan! Baja", awK: "Más derribos", awL: "Más enemigos estrellados", awU: "Más puentes cruzados", awS: "Más salvadas de la torre" },
    en: { high: "Locked on! Get down", awK: "Most kills", awL: "Most enemies crashed", awU: "Most bridges flown under", awS: "Most tower saves" },
    fr: { high: "Verrouillé ! Descends", awK: "Le plus de tirs réussis", awL: "Le plus d'ennemis écrasés", awU: "Le plus de ponts franchis", awS: "Le plus de sauvetages de la tour" },
    pt: { high: "Estão a fixar-te! Desce", awK: "Mais abates", awL: "Mais inimigos despenhados", awU: "Mais pontes atravessadas", awS: "Mais vezes salvou a torre" },
    it: { high: "Ti agganciano! Scendi", awK: "Più abbattimenti", awL: "Più nemici schiantati", awU: "Più ponti attraversati", awS: "Più salvataggi della torre" },
    de: { high: "Anvisiert! Runter", awK: "Meiste Abschüsse", awL: "Meiste Gegner zum Absturz gebracht", awU: "Meiste Brücken unterflogen", awS: "Turm am öftesten gerettet" },
    zh: { high: "被锁定！快下降", awK: "击落最多", awL: "诱使坠毁最多", awU: "穿桥最多", awS: "拯救高塔最多" },
    hi: { high: "निशाने पर! नीचे जाओ", awK: "सबसे ज़्यादा मार गिराए", awL: "सबसे ज़्यादा दुश्मन टकराए", awU: "सबसे ज़्यादा पुल पार", awS: "सबसे ज़्यादा बार टावर बचाया" },
    ar: { high: "يستهدفونك! انزل", awK: "الأكثر إسقاطًا", awL: "الأكثر تحطيمًا للأعداء بالمباني", awU: "الأكثر عبورًا للجسور", awS: "الأكثر إنقاذًا للبرج" },
    ru: { high: "Берут на прицел! Вниз", awK: "Больше всех сбитых", awL: "Больше всех врагов разбил о здания", awU: "Больше всех пролётов под мостами", awS: "Чаще всех спасал башню" },
  };
  for (const l in X21) Object.assign(TX[l], X21[l]);
  const L0 = (navigator.language || "es").slice(0, 2).toLowerCase(), L = TX[L0] ? L0 : "en", T = TX[L], tx = (k, o = {}) => T[k].replace(/\{(\w)\}/g, (m, x) => o[x] ?? m);
  document.documentElement.lang = L; document.documentElement.dir = L === "ar" ? "rtl" : "ltr";
  const store = { get(k) { try { return localStorage.getItem("sd_" + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("sd_" + k, v); } catch { } } };
  const show = id => { for (const s of document.querySelectorAll(".sc")) s.hidden = s.id !== id; $("bg").hidden = id === "scJoin"; layout(); };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  $("lbCode").textContent = T.code; $("lbName").textContent = T.name; $("btJoin").textContent = T.join; $("lbInv").textContent = T.inv; $("btAgain").textContent = T.again; $("bPerk").textContent = T.perk;
  $("how").innerHTML = T.how.map(x => `<li>${x}</li>`).join("");   // textos propios, sin nada de fuera
  for (const [id, k] of [["bGun", "gun"], ["bSec", "sec"], ["bFlare", "flare"], ["bBoost", "boost"], ["bBrake", "brake"], ["bLock", "lock"]]) $(id).querySelector("span").textContent = T[k];
  $("inCode").value = (new URLSearchParams(location.search).get("c") || store.get("code") || "").toUpperCase();
  $("inName").value = store.get("name") || "";
  $("opInv").checked = store.get("inv") === "1"; $("opInv").onchange = () => store.set("inv", $("opInv").checked ? "1" : "0");
  const code = () => $("inCode").value.trim().toUpperCase();

  // ── Siempre apaisado ──
  // Pantalla completa y giro, si el móvil deja. Si no (iPhone, o rotación bloqueada), se gira el mando entero: html.rot.
  // La entrada no se gira: el teclado del móvil saldría en vertical.
  let rot = false, R = 70, fulled = false;
  function full() {
    fulled = true;
    try { const h = document.documentElement, r = h.requestFullscreen && h.requestFullscreen(); if (r) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape")).catch(() => { }); } catch { }
  }
  document.addEventListener("pointerup", () => { if (!fulled && $("scJoin").hidden) full(); });   // tras recargar no hubo botón «Entrar»
  let laid = "";
  function layout() {
    const a = innerWidth, b = innerHeight, id = `${a}x${b}`; rot = b > a;
    const w = Math.max(a, b), h = Math.min(a, b), u = Math.min(h / 100, w / 160, 5.2), css = document.documentElement.style; R = Math.max(50, u * 21);
    document.documentElement.classList.toggle("rot", rot);
    css.setProperty("--w", w + "px"); css.setProperty("--h", h + "px"); css.setProperty("--u", u + "px"); css.setProperty("--r", R + "px");
    if (!$("scFly").hidden) fitLabels();
    if (id !== laid && !$("bg").hidden) { laid = id; city(w, h); }
  }
  /** Los nombres largos (alemán, portugués) se encogen hasta caber en su botón */
  function fitLabels() {
    for (const s of document.querySelectorAll(".pads span")) { s.style.fontSize = ""; const k = s.parentElement.clientWidth * 0.86 / s.offsetWidth; if (k < 1) s.style.fontSize = Math.max(7, parseFloat(getComputedStyle(s).fontSize) * k) + "px"; }
  }
  /** Fondo: la ciudad de neón con la torre, dibujada una sola vez y oscura para no distraer ni gastar */
  function city(w, h) {
    const c = $("bg"), k = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d"); c.width = w * k; c.height = h * k; g.scale(k, k);
    const y0 = h * 0.66, sky = g.createLinearGradient(0, 0, 0, y0); sky.addColorStop(0, "#0f0b18"); sky.addColorStop(1, "#33163f"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const sun = g.createLinearGradient(0, y0 - h * 0.4, 0, y0); sun.addColorStop(0, "#7d5a33"); sun.addColorStop(1, "#702a4a"); g.fillStyle = sun; g.beginPath(); g.arc(w / 2, y0, h * 0.36, Math.PI, 0); g.fill();
    g.fillStyle = "#33163f"; for (let i = 0; i < 6; i++) g.fillRect(0, y0 - h * (0.04 + i * 0.05), w, h * 0.012 * (1 - i / 8));
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, neon = ["#2f8f84", "#8a4aa0", "#a07a3c"];
    for (let x = -10; x < w; ) {
      const bw = 16 + rnd() * 26, bh = h * (0.05 + rnd() * 0.2), col = neon[rnd() * 3 | 0]; g.fillStyle = "#130e1e"; g.fillRect(x, y0 - bh, bw, bh); g.fillStyle = col; g.globalAlpha = 0.6; g.fillRect(x, y0 - bh, bw, 1.5);
      g.globalAlpha = 0.4; for (let wy = y0 - bh + 6; wy < y0 - 4; wy += 6) for (let wx = x + 4; wx < x + bw - 4; wx += 5) if (rnd() < 0.35) g.fillRect(wx, wy, 2, 2);
      g.globalAlpha = 1; x += bw + 2;
    }
    const m = w / 2, t = h * 0.5; g.fillStyle = "#0c0914"; g.strokeStyle = "#a03f98"; g.lineWidth = 1.5;
    g.beginPath(); for (const [px, py] of [[-0.09, 0], [-0.035, 0.62], [-0.06, 0.68], [-0.06, 0.78], [-0.012, 0.82], [0, 1], [0.012, 0.82], [0.06, 0.78], [0.06, 0.68], [0.035, 0.62], [0.09, 0]]) g.lineTo(m + px * h, y0 - py * t); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#120c1c"; g.fillRect(0, y0, w, h - y0); g.strokeStyle = "#2a6f6c"; g.globalAlpha = 0.45; g.lineWidth = 1; g.beginPath();
    for (let i = -14; i <= 14; i++) { g.moveTo(m + i * w * 0.03, y0); g.lineTo(m + i * w * 0.14, h); } for (let i = 0; i < 7; i++) { const y = y0 + (h - y0) * (i / 7) ** 1.8; g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke(); g.globalAlpha = 1;
  }
  addEventListener("resize", () => { if (sid != null) letGo(); layout(); });

  // Perfiles de la casa
  let uid = store.get("uid") || "";
  async function loadProfiles() {
    const c = code(); if (c.length !== 4) return;
    try {
      const r = await fetch(`/p/profiles?c=${encodeURIComponent(c)}`).then(x => x.json()); if (!r.ok) return;
      const box = $("profiles"); box.textContent = "";
      for (const p of r.profiles || []) {
        const b = document.createElement("button"), i = document.createElement("i"); b.className = p.id === uid ? "on" : ""; i.style.background = p.color;
        if (p.has_photo) { i.style.backgroundImage = `url(/p/avatar/${p.id}?c=${encodeURIComponent(c)})`; i.style.backgroundSize = "cover"; }
        b.append(i, document.createTextNode(p.name));
        b.onclick = () => { uid = p.id; $("inName").value = p.name; for (const x of box.children) x.classList.toggle("on", x === b); };
        box.appendChild(b);
      }
    } catch { }
  }
  $("inCode").oninput = loadProfiles; loadProfiles();
  $("inName").oninput = () => { uid = ""; for (const x of $("profiles").children) x.classList.remove("on"); };

  // ── Conexión ──
  let ws = null, me = null, token = store.get("tok") || "", phase = "lobby", want = false, tries = 0;
  const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const joinError = k => { want = false; $("joinErr").textContent = T[k]; $("joinErr").hidden = false; show("scJoin"); };
  function connect() {
    want = true;
    // Solo al ordenador que sirve esta misma página, en la red de casa: nunca a internet
    const u = new URL("/ws", location.href); u.protocol = "ws:"; u.search = new URLSearchParams({ c: code(), name: $("inName").value.trim(), uid, tok: token });
    const w = ws = new WebSocket(u);
    w.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } onMsg(d); };
    w.onclose = () => {
      if (ws === w) ws = null; if (!want) return;
      if (!me) { joinError("bad"); return; }
      $("dMsg").textContent = $("waitTx").textContent = T.lost;
      setTimeout(connect, Math.min(4000, 500 + tries++ * 700));
    };
  }
  $("btJoin").onclick = () => {
    $("joinErr").hidden = true;
    store.set("code", code()); store.set("name", $("inName").value.trim()); store.set("uid", uid);
    if (code().length !== 4) { joinError("bad"); return; }
    full();
    connect();
  };
  function end(msg) { want = false; $("endBig").textContent = ""; $("endRec").hidden = $("btAgain").hidden = true; $("endTx").textContent = msg; show("scEnd"); if (ws) ws.close(); }
  function onMsg(d) {
    if (d.t === "hello") {
      me = d; token = d.token; tries = 0; store.set("tok", token);
      document.documentElement.style.setProperty("--me", d.color); $("meName").textContent = d.name; $("waitTx").textContent = T.wait; $("dMsg").textContent = "";
      setPhase(d.phase);
    } else if (d.t === "phase") setPhase(d.phase, d.info);
    else if (d.t === "st") onState(d.me || {}, d.g);
    else if (d.t === "ev") buzz(+d.k || 40);
    else if (d.t === "closed" || d.t === "kicked") { store.set("tok", ""); end(T[d.t]); }
    else if (d.t === "full" || d.t === "started") joinError(d.t);
  }
  function buzz(p) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch { } }
  function setPhase(p, info) {
    phase = p; release();
    if (p === "lobby") show("scWait");
    else if (p === "race") { offer(null); show("scFly"); }
    else {
      const r = info && info.res && me && info.res[me.id];
      $("endBig").textContent = r ? clock(r.time) : ""; $("endRec").hidden = !(r && r.rec); $("endRec").textContent = T.rec;
      $("endTx").textContent = r ? `${T.held} ${clock(r.time)} · ${tx("mine", { n: r.kills, m: r.all })}` : "";
      $("endAw").textContent = r ? (r.aw || []).map(k => `${{ k: "🎯", l: "🏙️", u: "🌉", s: "🗼" }[k]} ${T["aw" + k.toUpperCase()]}`).join("\n") : "";
      const b = $("btAgain"); b.hidden = !r; b.classList.remove("on"); b.onclick = () => { send({ t: "vote" }); b.classList.add("on"); };
      show("scEnd");
    }
  }

  // ── Lo tuyo: vida, munición, avisos y ventajas ──
  let missile = 0, high = 0;
  function onState(m, g) {
    if (g) { $("gT").style.setProperty("--v", g.tw + "%"); $("gT").classList.toggle("low", g.tw < 30); $("dTime").textContent = clock(g.t); }
    $("gS").style.setProperty("--v", m.s + "%"); $("gH").style.setProperty("--v", m.h + "%"); $("gH").classList.toggle("low", m.h < 30);
    $("dKills").textContent = tx("kills", { n: m.k }); $("dPerks").textContent = m.pk || "";
    $("bSec").lastChild.textContent = m.a; $("bSec").classList.toggle("empty", !m.a);
    $("bFlare").lastChild.textContent = m.f; $("bFlare").classList.toggle("empty", !m.f); $("bFlare").classList.toggle("alert", !!m.m && m.f > 0);
    $("bGun").classList.toggle("hot", !!m.ht); $("scFly").classList.toggle("down", !!m.d);
    $("bBoost").style.setProperty("--e", (m.n || 0) + "%"); $("bBoost").classList.toggle("full", m.n >= 95);
    $("dMsg").textContent = m.d ? T.down : m.m ? T.missile : m.hi ? T.high : m.ht ? T.hot : "";
    if (m.m && !missile) buzz([60, 50, 60]); missile = m.m;
    if (m.hi && !high) buzz([40, 60, 40]); high = m.hi;
    offer(m.o);
  }
  let offN = 0;
  function offer(o) {
    if (!o) { offN = 0; $("bPerk").hidden = $("perks").hidden = true; $("scFly").classList.remove("pick"); return; }
    if (o.n === offN) return;
    offN = o.n; const box = $("perks"); box.textContent = ""; box.hidden = true; $("scFly").classList.remove("pick"); $("bPerk").hidden = false; buzz(80);
    o.l.forEach(([icon, name, desc, lv], i) => {
      const b = document.createElement("button"), el = (tag, s) => { const x = document.createElement(tag); x.textContent = s; b.appendChild(x); };
      el("i", icon); el("b", name); el("small", lv); el("span", desc);
      b.onclick = () => { send({ t: "perk", i, n: o.n }); $("bPerk").hidden = box.hidden = true; $("scFly").classList.remove("pick"); buzz(30); };
      box.appendChild(b);
    });
  }
  $("bPerk").onclick = () => { $("perks").hidden = !$("perks").hidden; $("scFly").classList.toggle("pick", !$("perks").hidden); };

  // ── La palanca y los botones ──
  const st = { x: 0, y: 0 }, held = new Map(), until = {};   // until: un toque corto dura al menos 120 ms, para que no se pierda entre dos envíos
  const stick = $("stick"), knob = $("knob"), ring = $("ring"); let sid = null, cx = 0, cy = 0;
  const cap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { } };
  const at = e => rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];   // el dedo, en las coordenadas del mando apaisado
  function moveTo(e) {
    const [x, y] = at(e); let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const f = v => { const a = Math.abs(v) < 0.1 ? 0 : (Math.abs(v) - 0.1) / 0.9; return Math.sign(v) * a * (0.55 + 0.45 * a); };   // fino cerca del centro, para apuntar
    st.x = f(dx / R); st.y = -f(dy / R);
  }
  // La palanca nace donde se pone el dedo (sin salirse de la pantalla): no hay que buscar el centro sin mirar
  stick.addEventListener("pointerdown", e => {
    if (sid != null) return; sid = e.pointerId; cap(stick, e);
    const [x, y] = at(e), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    cx = cl(x, R, Math.max(R, stick.offsetWidth - R)); cy = cl(y, R, Math.max(R, stick.offsetHeight - R));
    ring.style.cssText = `left:${cx - R}px;top:${cy - R}px;bottom:auto`; stick.classList.add("on"); moveTo(e);
  });
  stick.addEventListener("pointermove", e => { if (e.pointerId === sid) moveTo(e); });
  const letGo = e => { if (e && e.pointerId !== sid) return; sid = null; st.x = st.y = 0; knob.style.transform = ring.style.cssText = ""; stick.classList.remove("on"); };
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) stick.addEventListener(n, letGo);
  stick.addEventListener("touchstart", e => e.preventDefault(), { passive: false });   // que el borde izquierdo no vuelva a la página anterior
  const press = (b, bit) => {
    b.addEventListener("pointerdown", e => { held.set(bit, e.pointerId); until[bit] = performance.now() + 120; b.classList.add("on"); cap(b, e); });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, e => { if (held.get(bit) === e.pointerId) { held.delete(bit); b.classList.remove("on"); } });
  };
  for (const b of document.querySelectorAll(".pads button")) press(b, +b.dataset.b);
  press($("bCam"), 64);
  function release() { letGo(); held.clear(); for (const b of document.querySelectorAll(".on[data-b], #bCam")) b.classList.remove("on"); }
  addEventListener("blur", release); document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  document.addEventListener("contextmenu", e => e.preventDefault());

  let last = 0;
  setInterval(() => {
    const now = Date.now();
    if (phase === "race") {
      let f = 0; for (const b of [1, 2, 4, 8, 16, 32, 64]) if (held.has(b) || until[b] > performance.now()) f |= b;
      send({ t: "fly", x: +st.x.toFixed(3), y: +(st.y * ($("opInv").checked ? -1 : 1)).toFixed(3), f }); last = now;
    } else if (now - last > 5000) { send({ t: "hb" }); last = now; }
  }, 33);
  if (token && code().length === 4 && code() === store.get("code")) connect(); else show("scJoin");   // volver a la sala tras recargar
})();
