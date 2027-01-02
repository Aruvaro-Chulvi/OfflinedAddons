/* ═══════════════════════════════════════════════════════════════════════════
   🎉 WikiParty — preguntas a partir de datos verificados (fase 3, 2026-12-13).
   Cada turno da UNA pregunta por franja de edad (todos responden a la vez, cada
   uno la de su franja), siempre de la rama que eligió el jugador del turno:
     kids  (hasta 11) · teen (12–16) · adult (17+)
   Fuentes, todas de Offlined y en sus 10 idiomas:
     · /geo/countries.json: banderas (imagen), capitales (corregidas el
       2026-12-13), continente, población y superficie.
     · /taxonomies/*.json (WikiÁrboles). Cada rama tiene «fuentes» revisadas a
       mano: qué parte del árbol se usa y qué grupos valen como respuesta en
       cada franja, para no mezclar ejes de clasificación (p. ej. anatomía por
       sistemas, no por zonas; elementos por familias, no por usos).
     · Peques: solo elementos de una lista de conocidos (KNOWN, nombres en inglés).
   Filtros: fuera los cajones de sastre, las falsas que también contienen al
   elemento (mismo nombre en su subárbol), los pares que se confunden
   (mitología griega/romana), los nombres que delatan la respuesta y, en
   jóvenes y adultos, lo poco conocido (artículo en menos de 9 o 7 idiomas).
   Sin DOM: se usa igual en la tele y en las pruebas con Node.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  "use strict";

  const BANDS = ["kids", "teen", "adult"];

  // Las 8 ramas: color (distinto para cada una, también entre sí con daltonismo
  // gracias al icono y al nombre) e icono del tema. Sin frutas desde 2026-12-13.
  const BRANCHES = [
    { id: "geo",     emoji: "🌍", color: "#ef8a1f" },
    { id: "life",    emoji: "🧬", color: "#43a047" },
    { id: "space",   emoji: "🔭", color: "#7e57c2" },
    { id: "science", emoji: "⚗️", color: "#00897b" },
    { id: "history", emoji: "🏛️", color: "#8d6e63" },
    { id: "art",     emoji: "🎨", color: "#ec407a" },
    { id: "peoples", emoji: "🗣️", color: "#f9a825" },
    { id: "health",  emoji: "❤️", color: "#1e88e5" },
  ];

  const BRANCH_NAMES = {
    es: { geo: "Geografía", life: "Seres vivos", space: "Espacio", science: "Ciencia", history: "Historia y mitos", art: "Arte y cultura", peoples: "Pueblos del mundo", health: "Cuerpo y salud" },
    en: { geo: "Geography", life: "Living things", space: "Space", science: "Science", history: "History & myths", art: "Art & culture", peoples: "Peoples of the world", health: "Body & health" },
    fr: { geo: "Géographie", life: "Êtres vivants", space: "Espace", science: "Sciences", history: "Histoire et mythes", art: "Art et culture", peoples: "Peuples du monde", health: "Corps et santé" },
    pt: { geo: "Geografia", life: "Seres vivos", space: "Espaço", science: "Ciência", history: "História e mitos", art: "Arte e cultura", peoples: "Povos do mundo", health: "Corpo e saúde" },
    it: { geo: "Geografia", life: "Esseri viventi", space: "Spazio", science: "Scienza", history: "Storia e miti", art: "Arte e cultura", peoples: "Popoli del mondo", health: "Corpo e salute" },
    de: { geo: "Geografie", life: "Lebewesen", space: "Weltraum", science: "Wissenschaft", history: "Geschichte & Mythen", art: "Kunst & Kultur", peoples: "Völker der Welt", health: "Körper & Gesundheit" },
    zh: { geo: "地理", life: "生物", space: "太空", science: "科学", history: "历史与神话", art: "艺术与文化", peoples: "世界民族", health: "身体与健康" },
    hi: { geo: "भूगोल", life: "जीव-जगत", space: "अंतरिक्ष", science: "विज्ञान", history: "इतिहास और मिथक", art: "कला और संस्कृति", peoples: "दुनिया के लोग", health: "शरीर और स्वास्थ्य" },
    ar: { geo: "الجغرافيا", life: "الكائنات الحية", space: "الفضاء", science: "العلوم", history: "التاريخ والأساطير", art: "الفن والثقافة", peoples: "شعوب العالم", health: "الجسم والصحة" },
    ru: { geo: "География", life: "Живой мир", space: "Космос", science: "Наука", history: "История и мифы", art: "Искусство и культура", peoples: "Народы мира", health: "Тело и здоровье" },
  };

  const CONTINENTS = {
    es: { africa: "África", asia: "Asia", europe: "Europa", namerica: "América del Norte", samerica: "América del Sur", oceania: "Oceanía" },
    en: { africa: "Africa", asia: "Asia", europe: "Europe", namerica: "North America", samerica: "South America", oceania: "Oceania" },
    fr: { africa: "Afrique", asia: "Asie", europe: "Europe", namerica: "Amérique du Nord", samerica: "Amérique du Sud", oceania: "Océanie" },
    pt: { africa: "África", asia: "Ásia", europe: "Europa", namerica: "América do Norte", samerica: "América do Sul", oceania: "Oceania" },
    it: { africa: "Africa", asia: "Asia", europe: "Europa", namerica: "America del Nord", samerica: "America del Sud", oceania: "Oceania" },
    de: { africa: "Afrika", asia: "Asien", europe: "Europa", namerica: "Nordamerika", samerica: "Südamerika", oceania: "Ozeanien" },
    zh: { africa: "非洲", asia: "亚洲", europe: "欧洲", namerica: "北美洲", samerica: "南美洲", oceania: "大洋洲" },
    hi: { africa: "अफ़्रीका", asia: "एशिया", europe: "यूरोप", namerica: "उत्तरी अमेरिका", samerica: "दक्षिण अमेरिका", oceania: "ओशिनिया" },
    ar: { africa: "أفريقيا", asia: "آسيا", europe: "أوروبا", namerica: "أمريكا الشمالية", samerica: "أمريكا الجنوبية", oceania: "أوقيانوسيا" },
    ru: { africa: "Африка", asia: "Азия", europe: "Европа", namerica: "Северная Америка", samerica: "Южная Америка", oceania: "Океания" },
  };

  // Enunciados (es/en; los otros 8 idiomas llegan con la fase de idiomas y, mientras, usan el inglés)
  const QT = {
    "es": {
      "tfTrue": "Verdadero",
      "tfFalse": "Falso",
      "tfAsk": "¿Verdadero o falso?",
      "intruder": "¿Cuál de estos NO pertenece a «{x}»?",
      "intruderCont": "¿Cuál de estos países NO está en {x}?",
      "popLess": "¿Cuál de estos países tiene menos habitantes?",
      "areaLess": "¿Cuál de estos países es más pequeño?",
      "orderPop": "Ordena estos países de menos a más habitantes",
      "orderArea": "Ordena estos países del más pequeño al más grande",
      "endPopLo": "Menos habitantes",
      "endPopHi": "Más habitantes",
      "endAreaLo": "Más pequeño",
      "endAreaHi": "Más grande",
      "mapWhere": "¿Dónde está {x}? Señálalo en el mapa",
      "mapCap": "¿Dónde está {x}, la capital de {y}? Señálalo en el mapa",
      "shape": "¿De qué país es esta silueta?",
      "imgWhat": "¿Qué es lo que ves en la imagen?",
      "imgWho": "¿Quién es?",
      "flag": "¿De qué país es esta bandera?",
      "cont": "¿En qué continente está {x}?",
      "capital": "¿Cuál es la capital de {x}?",
      "capitalOf": "¿De qué país es capital {x}?",
      "pop": "¿Cuál de estos países tiene más habitantes?",
      "area": "¿Cuál de estos países es más grande?",
      "symbolOf": "¿Qué elemento químico es «{x}»?",
      "symbol": "¿Cuál es el símbolo químico del {x}?",
      "number": "¿Qué elemento tiene el número atómico {x}?",
      "group": "¿A qué grupo pertenece «{x}»?",
      "which": "¿Cuál de estos pertenece a «{x}»?",
      "animal": "¿Qué tipo de animal es «{x}»?",
      "animalOrder": "¿A qué orden pertenece «{x}»?",
      "plant": "¿A qué grupo de plantas pertenece «{x}»?",
      "dinoEra": "¿En qué periodo vivió «{x}»?",
      "fungus": "¿Cómo se clasifica «{x}»?",
      "solar": "¿Qué es «{x}»?",
      "moonOf": "¿De qué planeta es luna {x}?",
      "sky": "¿Qué es «{x}»?",
      "family": "¿A qué familia de la tabla periódica pertenece «{x}»?",
      "math": "¿De qué parte de las matemáticas es «{x}»?",
      "mineral": "¿A qué clase de minerales pertenece «{x}»?",
      "myth": "¿De qué mitología es {x}?",
      "era": "¿En qué época existió «{x}»?",
      "region": "¿En qué región estaba «{x}»?",
      "artist": "¿A qué se dedicó {x}?",
      "movement": "¿A qué movimiento pertenece {x}?",
      "museum": "¿En qué país está «{x}»?",
      "dish": "¿De qué cocina es «{x}»?",
      "langBranch": "¿A qué rama de lenguas pertenece «{x}»?",
      "langFamily": "¿A qué familia de lenguas pertenece «{x}»?",
      "people": "¿De qué parte del mundo es el pueblo «{x}»?",
      "body": "¿A qué sistema del cuerpo pertenece «{x}»?",
      "nutrient": "¿Qué tipo de nutriente es «{x}»?"
    },
    "en": {
      "tfTrue": "True",
      "tfFalse": "False",
      "tfAsk": "True or false?",
      "intruder": "Which of these does NOT belong to “{x}”?",
      "intruderCont": "Which of these countries is NOT in {x}?",
      "popLess": "Which of these countries has the fewest people?",
      "areaLess": "Which of these countries is the smallest?",
      "orderPop": "Put these countries in order, from fewest to most people",
      "orderArea": "Put these countries in order, from smallest to largest",
      "endPopLo": "Fewest people",
      "endPopHi": "Most people",
      "endAreaLo": "Smallest",
      "endAreaHi": "Largest",
      "mapWhere": "Where is {x}? Tap it on the map",
      "mapCap": "Where is {x}, the capital of {y}? Tap it on the map",
      "shape": "Which country has this outline?",
      "imgWhat": "What can you see in the picture?",
      "imgWho": "Who is this?",
      "flag": "Which country's flag is this?",
      "cont": "Which continent is {x} in?",
      "capital": "What is the capital of {x}?",
      "capitalOf": "{x} is the capital of which country?",
      "pop": "Which of these countries has the most people?",
      "area": "Which of these countries is the largest?",
      "symbolOf": "Which chemical element is “{x}”?",
      "symbol": "What is the chemical symbol for {x}?",
      "number": "Which element has atomic number {x}?",
      "group": "Which group does “{x}” belong to?",
      "which": "Which of these belongs to “{x}”?",
      "animal": "What kind of animal is “{x}”?",
      "animalOrder": "Which order does “{x}” belong to?",
      "plant": "Which plant group does “{x}” belong to?",
      "dinoEra": "In which period did “{x}” live?",
      "fungus": "How is “{x}” classified?",
      "solar": "What is “{x}”?",
      "moonOf": "{x} is a moon of which planet?",
      "sky": "What is “{x}”?",
      "family": "Which family of the periodic table does “{x}” belong to?",
      "math": "Which area of mathematics is “{x}” from?",
      "mineral": "Which class of minerals does “{x}” belong to?",
      "myth": "Which mythology is {x} from?",
      "era": "In which era did “{x}” exist?",
      "region": "In which region was “{x}”?",
      "artist": "What was {x} known for?",
      "movement": "Which movement does {x} belong to?",
      "museum": "Which country is “{x}” in?",
      "dish": "Which cuisine is “{x}” from?",
      "langBranch": "Which branch of languages does “{x}” belong to?",
      "langFamily": "Which language family does “{x}” belong to?",
      "people": "Which part of the world are the “{x}” people from?",
      "body": "Which body system does “{x}” belong to?",
      "nutrient": "What kind of nutrient is “{x}”?"
    },
    "fr": {
      "tfTrue": "Vrai",
      "tfFalse": "Faux",
      "tfAsk": "Vrai ou faux ?",
      "intruder": "Lequel de ces éléments n'appartient PAS à « {x} » ?",
      "intruderCont": "Lequel de ces pays n'est PAS en {x} ?",
      "popLess": "Lequel de ces pays compte le moins d'habitants ?",
      "areaLess": "Lequel de ces pays est le plus petit ?",
      "orderPop": "Classe ces pays du moins peuplé au plus peuplé",
      "orderArea": "Classe ces pays du plus petit au plus grand",
      "endPopLo": "Moins peuplé",
      "endPopHi": "Plus peuplé",
      "endAreaLo": "Plus petit",
      "endAreaHi": "Plus grand",
      "mapWhere": "Où se trouve {x} ? Montre-le sur la carte",
      "mapCap": "Où se trouve {x}, la capitale de {y} ? Montre-le sur la carte",
      "shape": "À quel pays appartient cette silhouette ?",
      "imgWhat": "Que vois-tu sur l'image ?",
      "imgWho": "Qui est-ce ?",
      "flag": "À quel pays appartient ce drapeau ?",
      "cont": "Sur quel continent se trouve « {x} » ?",
      "capital": "Quelle est la capitale de « {x} » ?",
      "capitalOf": "« {x} » est la capitale de quel pays ?",
      "pop": "Lequel de ces pays compte le plus d'habitants ?",
      "area": "Lequel de ces pays est le plus grand ?",
      "symbolOf": "Quel élément chimique est « {x} » ?",
      "symbol": "Quel est le symbole chimique de « {x} » ?",
      "number": "Quel élément a le numéro atomique {x} ?",
      "group": "À quel groupe appartient « {x} » ?",
      "which": "Lequel de ces éléments appartient à « {x} » ?",
      "animal": "Quel type d'animal est « {x} » ?",
      "animalOrder": "À quel ordre appartient « {x} » ?",
      "plant": "À quel groupe de plantes appartient « {x} » ?",
      "dinoEra": "À quelle période vivait « {x} » ?",
      "fungus": "Comment classe-t-on « {x} » ?",
      "solar": "Qu'est-ce que « {x} » ?",
      "moonOf": "« {x} » est une lune de quelle planète ?",
      "sky": "Qu'est-ce que « {x} » ?",
      "family": "À quelle famille du tableau périodique appartient « {x} » ?",
      "math": "De quel domaine des mathématiques vient « {x} » ?",
      "mineral": "À quelle classe de minéraux appartient « {x} » ?",
      "myth": "De quelle mythologie vient « {x} » ?",
      "era": "À quelle époque a existé « {x} » ?",
      "region": "Dans quelle région se trouvait « {x} » ?",
      "artist": "Pour quoi « {x} » était-il connu ?",
      "movement": "À quel mouvement appartient « {x} » ?",
      "museum": "Dans quel pays se trouve « {x} » ?",
      "dish": "De quelle cuisine vient « {x} » ?",
      "langBranch": "À quelle branche de langues appartient « {x} » ?",
      "langFamily": "À quelle famille de langues appartient « {x} » ?",
      "people": "De quelle région du monde est originaire le peuple « {x} » ?",
      "body": "À quel système du corps appartient « {x} » ?",
      "nutrient": "Quel type de nutriment est « {x} » ?"
    },
    "pt": {
      "tfTrue": "Verdadeiro",
      "tfFalse": "Falso",
      "tfAsk": "Verdadeiro ou falso?",
      "intruder": "Qual destes NÃO pertence a «{x}»?",
      "intruderCont": "Qual destes países NÃO fica em {x}?",
      "popLess": "Qual destes países tem menos habitantes?",
      "areaLess": "Qual destes países é o mais pequeno?",
      "orderPop": "Ordena estes países de menos para mais habitantes",
      "orderArea": "Ordena estes países do mais pequeno para o maior",
      "endPopLo": "Menos habitantes",
      "endPopHi": "Mais habitantes",
      "endAreaLo": "Mais pequeno",
      "endAreaHi": "Maior",
      "mapWhere": "Onde fica {x}? Toca no mapa",
      "mapCap": "Onde fica {x}, a capital de {y}? Toca no mapa",
      "shape": "De que país é esta silhueta?",
      "imgWhat": "O que vês na imagem?",
      "imgWho": "Quem é?",
      "flag": "De que país é esta bandeira?",
      "cont": "Em que continente fica “{x}”?",
      "capital": "Qual é a capital de “{x}”?",
      "capitalOf": "“{x}” é a capital de que país?",
      "pop": "Qual destes países tem mais habitantes?",
      "area": "Qual destes países é o maior?",
      "symbolOf": "Que elemento químico é “{x}”?",
      "symbol": "Qual é o símbolo químico de “{x}”?",
      "number": "Que elemento tem o número atómico {x}?",
      "group": "A que grupo pertence “{x}”?",
      "which": "Qual destes pertence a “{x}”?",
      "animal": "Que tipo de animal é “{x}”?",
      "animalOrder": "A que ordem pertence “{x}”?",
      "plant": "A que grupo de plantas pertence “{x}”?",
      "dinoEra": "Em que período viveu “{x}”?",
      "fungus": "Como se classifica “{x}”?",
      "solar": "O que é “{x}”?",
      "moonOf": "“{x}” é uma lua de que planeta?",
      "sky": "O que é “{x}”?",
      "family": "A que família da tabela periódica pertence “{x}”?",
      "math": "De que área da matemática é “{x}”?",
      "mineral": "A que classe de minerais pertence “{x}”?",
      "myth": "De que mitologia é “{x}”?",
      "era": "Em que época existiu “{x}”?",
      "region": "Em que região ficava “{x}”?",
      "artist": "Pelo que ficou conhecido(a) “{x}”?",
      "movement": "A que movimento pertence “{x}”?",
      "museum": "Em que país fica “{x}”?",
      "dish": "De que cozinha é “{x}”?",
      "langBranch": "A que ramo de línguas pertence “{x}”?",
      "langFamily": "A que família de línguas pertence “{x}”?",
      "people": "De que parte do mundo é o povo “{x}”?",
      "body": "A que sistema do corpo pertence “{x}”?",
      "nutrient": "Que tipo de nutriente é “{x}”?"
    },
    "it": {
      "tfTrue": "Vero",
      "tfFalse": "Falso",
      "tfAsk": "Vero o falso?",
      "intruder": "Quale di questi NON appartiene a «{x}»?",
      "intruderCont": "Quale di questi paesi NON si trova in {x}?",
      "popLess": "Quale di questi paesi ha meno abitanti?",
      "areaLess": "Quale di questi paesi è il più piccolo?",
      "orderPop": "Metti in ordine questi paesi da meno a più abitanti",
      "orderArea": "Metti in ordine questi paesi dal più piccolo al più grande",
      "endPopLo": "Meno abitanti",
      "endPopHi": "Più abitanti",
      "endAreaLo": "Più piccolo",
      "endAreaHi": "Più grande",
      "mapWhere": "Dove si trova {x}? Indicalo sulla mappa",
      "mapCap": "Dove si trova {x}, la capitale di {y}? Indicalo sulla mappa",
      "shape": "Di quale paese è questa sagoma?",
      "imgWhat": "Che cosa vedi nell'immagine?",
      "imgWho": "Chi è?",
      "flag": "Di quale paese è questa bandiera?",
      "cont": "In quale continente si trova {x}?",
      "capital": "Qual è la capitale di {x}?",
      "capitalOf": "{x} è la capitale di quale paese?",
      "pop": "Quale di questi paesi ha più abitanti?",
      "area": "Quale di questi paesi è il più grande?",
      "symbolOf": "Quale elemento chimico è «{x}»?",
      "symbol": "Qual è il simbolo chimico di «{x}»?",
      "number": "Quale elemento ha numero atomico {x}?",
      "group": "A quale gruppo appartiene «{x}»?",
      "which": "Quale di questi appartiene a «{x}»?",
      "animal": "Che tipo di animale è «{x}»?",
      "animalOrder": "A quale ordine appartiene «{x}»?",
      "plant": "A quale gruppo di piante appartiene «{x}»?",
      "dinoEra": "In quale periodo visse «{x}»?",
      "fungus": "Come si classifica «{x}»?",
      "solar": "Che cos'è «{x}»?",
      "moonOf": "{x} è una luna di quale pianeta?",
      "sky": "Che cos'è «{x}»?",
      "family": "A quale famiglia della tavola periodica appartiene «{x}»?",
      "math": "A quale area della matematica appartiene «{x}»?",
      "mineral": "A quale classe di minerali appartiene «{x}»?",
      "myth": "Da quale mitologia viene {x}?",
      "era": "In quale epoca è esistito «{x}»?",
      "region": "In quale regione si trovava «{x}»?",
      "artist": "Di che cosa si occupava {x}?",
      "movement": "A quale movimento appartiene {x}?",
      "museum": "In quale paese si trova «{x}»?",
      "dish": "Di quale cucina è «{x}»?",
      "langBranch": "A quale ramo linguistico appartiene «{x}»?",
      "langFamily": "A quale famiglia linguistica appartiene «{x}»?",
      "people": "Da quale parte del mondo viene il popolo «{x}»?",
      "body": "A quale apparato del corpo appartiene «{x}»?",
      "nutrient": "Che tipo di nutriente è «{x}»?"
    },
    "de": {
      "tfTrue": "Richtig",
      "tfFalse": "Falsch",
      "tfAsk": "Wahr oder falsch?",
      "intruder": "Was davon gehört NICHT zu „{x}“?",
      "intruderCont": "Welches dieser Länder liegt NICHT in {x}?",
      "popLess": "Welches dieser Länder hat die wenigsten Einwohner?",
      "areaLess": "Welches dieser Länder ist am kleinsten?",
      "orderPop": "Ordne diese Länder von den wenigsten zu den meisten Einwohnern",
      "orderArea": "Ordne diese Länder vom kleinsten zum größten",
      "endPopLo": "Wenigste Einwohner",
      "endPopHi": "Meiste Einwohner",
      "endAreaLo": "Kleinstes",
      "endAreaHi": "Größtes",
      "mapWhere": "Wo liegt {x}? Zeig es auf der Karte",
      "mapCap": "Wo liegt {x}, die Hauptstadt von {y}? Zeig es auf der Karte",
      "shape": "Welches Land hat diesen Umriss?",
      "imgWhat": "Was siehst du auf dem Bild?",
      "imgWho": "Wer ist das?",
      "flag": "Zu welchem Land gehört diese Flagge?",
      "cont": "Auf welchem Kontinent liegt {x}?",
      "capital": "Was ist die Hauptstadt von {x}?",
      "capitalOf": "{x} ist die Hauptstadt welches Landes?",
      "pop": "Welches dieser Länder hat die meisten Einwohner?",
      "area": "Welches dieser Länder ist am größten?",
      "symbolOf": "Welches chemische Element ist „{x}“?",
      "symbol": "Was ist das chemische Symbol für „{x}“?",
      "number": "Welches Element hat die Ordnungszahl {x}?",
      "group": "Zu welcher Gruppe gehört „{x}“?",
      "which": "Was davon gehört zu „{x}“?",
      "animal": "Was für ein Tier ist „{x}“?",
      "animalOrder": "Zu welcher Ordnung gehört „{x}“?",
      "plant": "Zu welcher Pflanzengruppe gehört „{x}“?",
      "dinoEra": "In welchem Zeitalter lebte „{x}“?",
      "fungus": "Wie wird „{x}“ eingeordnet?",
      "solar": "Was ist „{x}“?",
      "moonOf": "{x} ist ein Mond welches Planeten?",
      "sky": "Was ist „{x}“?",
      "family": "Zu welcher Familie des Periodensystems gehört „{x}“?",
      "math": "Aus welchem Bereich der Mathematik stammt „{x}“?",
      "mineral": "Zu welcher Mineralklasse gehört „{x}“?",
      "myth": "Aus welcher Mythologie stammt {x}?",
      "era": "In welcher Epoche gab es „{x}“?",
      "region": "In welcher Region lag „{x}“?",
      "artist": "Wofür war {x} bekannt?",
      "movement": "Zu welcher Bewegung gehört {x}?",
      "museum": "In welchem Land befindet sich „{x}“?",
      "dish": "Aus welcher Küche stammt „{x}“?",
      "langBranch": "Zu welchem Sprachzweig gehört „{x}“?",
      "langFamily": "Zu welcher Sprachfamilie gehört „{x}“?",
      "people": "Aus welchem Teil der Welt stammt das Volk „{x}“?",
      "body": "Zu welchem Körpersystem gehört „{x}“?",
      "nutrient": "Was für ein Nährstoff ist „{x}“?"
    },
    "zh": {
      "tfTrue": "对",
      "tfFalse": "错",
      "tfAsk": "对还是错？",
      "intruder": "下列哪一项不属于“{x}”？",
      "intruderCont": "下列哪个国家不在{x}？",
      "popLess": "下列哪个国家人口最少？",
      "areaLess": "下列哪个国家面积最小？",
      "orderPop": "把这些国家按人口从少到多排序",
      "orderArea": "把这些国家按面积从小到大排序",
      "endPopLo": "人口最少",
      "endPopHi": "人口最多",
      "endAreaLo": "最小",
      "endAreaHi": "最大",
      "mapWhere": "{x}在哪里？请在地图上点出来",
      "mapCap": "{y}的首都{x}在哪里？请在地图上点出来",
      "shape": "这是哪个国家的轮廓？",
      "imgWhat": "图片里是什么？",
      "imgWho": "这是谁？",
      "flag": "这是哪个国家的国旗？",
      "cont": "{x}在哪个大洲？",
      "capital": "{x}的首都是哪里？",
      "capitalOf": "{x}是哪个国家的首都？",
      "pop": "这些国家中哪个人口最多？",
      "area": "这些国家中哪个面积最大？",
      "symbolOf": "“{x}”是哪种化学元素？",
      "symbol": "{x}的化学符号是什么？",
      "number": "原子序数为 {x} 的是哪种元素？",
      "group": "“{x}”属于哪一类？",
      "which": "下面哪一项属于“{x}”？",
      "animal": "“{x}”是哪一类动物？",
      "animalOrder": "“{x}”属于哪个目？",
      "plant": "“{x}”属于哪一类植物？",
      "dinoEra": "“{x}”生活在哪个时期？",
      "fungus": "“{x}”属于哪一类？",
      "solar": "“{x}”是什么？",
      "moonOf": "{x}是哪颗行星的卫星？",
      "sky": "“{x}”是什么？",
      "family": "“{x}”属于元素周期表中的哪一族？",
      "math": "“{x}”属于数学的哪个领域？",
      "mineral": "“{x}”属于哪一类矿物？",
      "myth": "{x}来自哪个神话？",
      "era": "“{x}”存在于哪个时代？",
      "region": "“{x}”位于哪个地区？",
      "artist": "{x}以什么闻名？",
      "movement": "{x}属于哪个流派？",
      "museum": "“{x}”在哪个国家？",
      "dish": "“{x}”是哪国的菜？",
      "langBranch": "“{x}”属于哪个语支？",
      "langFamily": "“{x}”属于哪个语系？",
      "people": "“{x}”人来自世界上哪个地区？",
      "body": "“{x}”属于人体的哪个系统？",
      "nutrient": "“{x}”是哪一类营养素？"
    },
    "hi": {
      "tfTrue": "सही",
      "tfFalse": "गलत",
      "tfAsk": "सही या ग़लत?",
      "intruder": "इनमें से कौन “{x}” का हिस्सा नहीं है?",
      "intruderCont": "इनमें से कौन-सा देश {x} में नहीं है?",
      "popLess": "इनमें से किस देश की आबादी सबसे कम है?",
      "areaLess": "इनमें से कौन-सा देश सबसे छोटा है?",
      "orderPop": "इन देशों को सबसे कम से सबसे ज़्यादा आबादी के क्रम में लगाओ",
      "orderArea": "इन देशों को सबसे छोटे से सबसे बड़े के क्रम में लगाओ",
      "endPopLo": "सबसे कम आबादी",
      "endPopHi": "सबसे ज़्यादा आबादी",
      "endAreaLo": "सबसे छोटा",
      "endAreaHi": "सबसे बड़ा",
      "mapWhere": "{x} कहाँ है? नक्शे पर दिखाओ",
      "mapCap": "{y} की राजधानी {x} कहाँ है? नक्शे पर दिखाओ",
      "shape": "यह किस देश की आकृति है?",
      "imgWhat": "तस्वीर में क्या दिख रहा है?",
      "imgWho": "यह कौन है?",
      "flag": "यह किस देश का झंडा है?",
      "cont": "{x} किस महाद्वीप में है?",
      "capital": "{x} की राजधानी क्या है?",
      "capitalOf": "{x} किस देश की राजधानी है?",
      "pop": "इनमें से किस देश की आबादी सबसे ज़्यादा है?",
      "area": "इनमें से कौन सा देश सबसे बड़ा है?",
      "symbolOf": "“{x}” कौन सा रासायनिक तत्व है?",
      "symbol": "{x} का रासायनिक चिह्न क्या है?",
      "number": "किस तत्व का परमाणु क्रमांक {x} है?",
      "group": "“{x}” किस समूह से है?",
      "which": "इनमें से कौन “{x}” से है?",
      "animal": "“{x}” किस तरह का जानवर है?",
      "animalOrder": "“{x}” किस गण (ऑर्डर) से है?",
      "plant": "“{x}” पौधों के किस समूह से है?",
      "dinoEra": "“{x}” किस काल में रहता था?",
      "fungus": "“{x}” को किस वर्ग में रखा जाता है?",
      "solar": "“{x}” क्या है?",
      "moonOf": "{x} किस ग्रह का चंद्रमा है?",
      "sky": "“{x}” क्या है?",
      "family": "“{x}” आवर्त सारणी के किस परिवार से है?",
      "math": "“{x}” गणित के किस क्षेत्र से है?",
      "mineral": "“{x}” खनिजों के किस वर्ग से है?",
      "myth": "{x} किस पौराणिक कथा से है?",
      "era": "“{x}” किस युग में था?",
      "region": "“{x}” किस क्षेत्र में था?",
      "artist": "{x} किस बात के लिए जाने जाते थे?",
      "movement": "{x} किस कला आंदोलन से हैं?",
      "museum": "“{x}” किस देश में है?",
      "dish": "“{x}” किस देश के खाने से है?",
      "langBranch": "“{x}” भाषाओं की किस शाखा से है?",
      "langFamily": "“{x}” किस भाषा परिवार से है?",
      "people": "“{x}” लोग दुनिया के किस हिस्से से हैं?",
      "body": "“{x}” शरीर के किस तंत्र का हिस्सा है?",
      "nutrient": "“{x}” किस तरह का पोषक तत्व है?"
    },
    "ar": {
      "tfTrue": "صح",
      "tfFalse": "خطأ",
      "tfAsk": "صح أم خطأ؟",
      "intruder": "أيٌّ من هذه لا ينتمي إلى «{x}»؟",
      "intruderCont": "أيُّ هذه الدول لا يقع في {x}؟",
      "popLess": "أيُّ هذه الدول أقلّ سكانًا؟",
      "areaLess": "أيُّ هذه الدول أصغر مساحة؟",
      "orderPop": "رتّب هذه الدول من الأقل سكانًا إلى الأكثر",
      "orderArea": "رتّب هذه الدول من الأصغر إلى الأكبر",
      "endPopLo": "الأقل سكانًا",
      "endPopHi": "الأكثر سكانًا",
      "endAreaLo": "الأصغر",
      "endAreaHi": "الأكبر",
      "mapWhere": "أين تقع {x}؟ أشِر إليها على الخريطة",
      "mapCap": "أين تقع {x}، عاصمة {y}؟ أشِر إليها على الخريطة",
      "shape": "أيُّ دولة لها هذا الشكل؟",
      "imgWhat": "ماذا ترى في الصورة؟",
      "imgWho": "من هذا؟",
      "flag": "إلى أي بلد ينتمي هذا العلم؟",
      "cont": "في أي قارة تقع {x}؟",
      "capital": "ما عاصمة {x}؟",
      "capitalOf": "{x} عاصمة أي بلد؟",
      "pop": "أي هذه البلدان أكثر سكانًا؟",
      "area": "أي هذه البلدان أكبر مساحة؟",
      "symbolOf": "أي عنصر كيميائي هو «{x}»؟",
      "symbol": "ما الرمز الكيميائي لعنصر {x}؟",
      "number": "أي عنصر عدده الذري {x}؟",
      "group": "إلى أي مجموعة ينتمي «{x}»؟",
      "which": "أيٌّ من هذه ينتمي إلى «{x}»؟",
      "animal": "ما نوع الحيوان «{x}»؟",
      "animalOrder": "إلى أي رتبة ينتمي «{x}»؟",
      "plant": "إلى أي مجموعة نباتية ينتمي «{x}»؟",
      "dinoEra": "في أي عصر جيولوجي عاش «{x}»؟",
      "fungus": "كيف يُصنَّف «{x}»؟",
      "solar": "ما هو «{x}»؟",
      "moonOf": "{x} قمر يتبع أي كوكب؟",
      "sky": "ما هو «{x}»؟",
      "family": "إلى أي عائلة في الجدول الدوري ينتمي «{x}»؟",
      "math": "إلى أي فرع من الرياضيات ينتمي «{x}»؟",
      "mineral": "إلى أي صنف من المعادن ينتمي «{x}»؟",
      "myth": "إلى أي ميثولوجيا ينتمي {x}؟",
      "era": "في أي حقبة وُجد «{x}»؟",
      "region": "في أي منطقة كان «{x}»؟",
      "artist": "بماذا اشتهر {x}؟",
      "movement": "إلى أي تيار فني ينتمي {x}؟",
      "museum": "في أي بلد يقع «{x}»؟",
      "dish": "من أي مطبخ طبق «{x}»؟",
      "langBranch": "إلى أي فرع من اللغات تنتمي «{x}»؟",
      "langFamily": "إلى أي عائلة لغوية تنتمي «{x}»؟",
      "people": "من أي جزء من العالم شعب «{x}»؟",
      "body": "إلى أي جهاز من أجهزة الجسم ينتمي «{x}»؟",
      "nutrient": "ما نوع العنصر الغذائي «{x}»؟"
    },
    "ru": {
      "tfTrue": "Верно",
      "tfFalse": "Неверно",
      "tfAsk": "Правда или ложь?",
      "intruder": "Что из этого НЕ относится к группе «{x}»?",
      "intruderCont": "Какая из этих стран НЕ находится в регионе «{x}»?",
      "popLess": "В какой из этих стран меньше всего жителей?",
      "areaLess": "Какая из этих стран самая маленькая?",
      "orderPop": "Расставь страны по числу жителей — от меньшего к большему",
      "orderArea": "Расставь страны по площади — от самой маленькой к самой большой",
      "endPopLo": "Меньше жителей",
      "endPopHi": "Больше жителей",
      "endAreaLo": "Самая маленькая",
      "endAreaHi": "Самая большая",
      "mapWhere": "Где находится {x}? Покажи на карте",
      "mapCap": "Где находится {x}, столица страны {y}? Покажи на карте",
      "shape": "Контур какой страны это?",
      "imgWhat": "Что изображено на картинке?",
      "imgWho": "Кто это?",
      "flag": "Чей это флаг?",
      "cont": "На каком континенте находится {x}?",
      "capital": "{x} — какая у этой страны столица?",
      "capitalOf": "{x} — столица какой страны?",
      "pop": "В какой из этих стран больше всего жителей?",
      "area": "Какая из этих стран самая большая по площади?",
      "symbolOf": "Какой химический элемент обозначается «{x}»?",
      "symbol": "Какой химический символ у элемента «{x}»?",
      "number": "У какого элемента атомный номер {x}?",
      "group": "К какой группе относится «{x}»?",
      "which": "Что из этого относится к категории «{x}»?",
      "animal": "«{x}» — что это за животное?",
      "animalOrder": "К какому отряду относится «{x}»?",
      "plant": "К какой группе растений относится «{x}»?",
      "dinoEra": "«{x}» — в какой период жил этот динозавр?",
      "fungus": "Как классифицируется «{x}»?",
      "solar": "Что такое «{x}»?",
      "moonOf": "{x} — спутник какой планеты?",
      "sky": "Что такое «{x}»?",
      "family": "К какому семейству таблицы Менделеева относится «{x}»?",
      "math": "К какому разделу математики относится «{x}»?",
      "mineral": "К какому классу минералов относится «{x}»?",
      "myth": "Из какой мифологии {x}?",
      "era": "«{x}» — к какой эпохе это относится?",
      "region": "«{x}» — в каком регионе это было?",
      "artist": "{x} — чем известен этот человек?",
      "movement": "К какому направлению относится {x}?",
      "museum": "В какой стране находится «{x}»?",
      "dish": "«{x}» — блюдо какой кухни?",
      "langBranch": "К какой ветви языков относится «{x}»?",
      "langFamily": "К какой языковой семье относится «{x}»?",
      "people": "Из какой части света народ «{x}»?",
      "body": "К какой системе организма относится «{x}»?",
      "nutrient": "К какому типу питательных веществ относится «{x}»?"
    }
  };

  // Lo que conoce un niño (nombre en inglés, antes del paréntesis). Ampliable.
  const KNOWN = {
    animalia: ["Lion", "Tiger", "Elephant", "Giraffe", "Zebra", "Horse", "Cow", "Pig", "Sheep", "Goat", "Dog", "Cat", "Rabbit", "Mouse", "Rat", "Bear",
      "Brown bear", "Polar bear", "Giant panda", "Wolf", "Gray wolf", "Red fox", "Fox", "Dolphin", "Bottlenose dolphin", "Whale", "Blue whale", "Orca", "Killer whale",
      "Chimpanzee", "Gorilla", "Orangutan", "Kangaroo", "Koala", "Camel", "Hippopotamus", "Rhinoceros", "Bat", "Squirrel", "Hedgehog", "Deer", "Red deer", "Moose",
      "Eagle", "Golden eagle", "Bald eagle", "Owl", "Barn owl", "Penguin", "Emperor penguin", "Ostrich", "Flamingo", "Parrot", "Pigeon", "Rock dove", "Chicken",
      "Duck", "Mallard", "Swan", "Stork", "White stork", "Peacock", "Indian peafowl", "Hummingbird", "Crocodile", "Nile crocodile", "Alligator", "American alligator",
      "Turtle", "Sea turtle", "Green sea turtle", "Snake", "Cobra", "King cobra", "Python", "Lizard", "Chameleon", "Iguana", "Green iguana", "Frog", "Toad",
      "Common toad", "Salamander", "Shark", "Great white shark", "Hammerhead shark", "Ray", "Manta ray", "Salmon", "Atlantic salmon", "Tuna", "Goldfish",
      "Clownfish", "Seahorse", "Octopus", "Common octopus", "Squid", "Snail", "Bee", "Honey bee", "Western honey bee", "Butterfly", "Monarch butterfly", "Ant",
      "Ladybird", "Mosquito", "Spider", "Scorpion", "Crab", "Lobster", "Shrimp", "Starfish", "Jellyfish", "Earthworm", "Sea urchin"],
    plantae: ["Rose", "Sunflower", "Tulip", "Daisy", "Oak", "Pine", "Apple", "Orange", "Banana", "Tomato", "Potato", "Wheat", "Rice", "Maize", "Corn", "Cactus",
      "Fern", "Moss", "Olive", "Grape", "Strawberry", "Lemon", "Carrot", "Bamboo", "Palm", "Coconut", "Lavender", "Mint"],
    dinosaurs: ["Tyrannosaurus", "Tyrannosaurus rex", "Triceratops", "Stegosaurus", "Velociraptor", "Brachiosaurus", "Diplodocus", "Allosaurus", "Spinosaurus",
      "Iguanodon", "Ankylosaurus", "Parasaurolophus", "Pteranodon", "Apatosaurus", "Brontosaurus", "Plateosaurus", "Coelophysis", "Herrerasaurus", "Archaeopteryx"],
    astronomy_bodies: ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Ceres", "Moon", "Sun", "Halley's Comet", "Titan",
      "Europa", "Ganymede", "Io", "Callisto", "Phobos", "Deimos", "Triton", "Asteroid belt", "Kuiper belt", "Eris"],
    human_body_parts: ["Heart", "Lung", "Lungs", "Brain", "Stomach", "Liver", "Kidney", "Kidneys", "Skin", "Eye", "Human eye", "Ear", "Nose", "Femur",
      "Skull", "Spinal cord", "Biceps", "Biceps brachii", "Small intestine", "Large intestine", "Bladder", "Urinary bladder", "Trachea", "Esophagus", "Vein",
      "Artery", "Blood", "Rib", "Ribs", "Spine", "Vertebral column", "Hair", "Nail", "Teeth", "Tooth", "Mouth", "Thyroid", "Muscle", "Bone",
      "Nerve", "Pupil", "Retina", "Eardrum", "Diaphragm", "Quadriceps", "Pelvis", "Humerus", "Tibia"],
    periodic_elements: [],
    mythologies: ["Zeus", "Poseidon", "Hades", "Athena", "Apollo", "Aphrodite", "Hermes", "Ares", "Hera", "Artemis", "Medusa", "Pegasus", "Minotaur",
      "Cyclops", "Thor", "Odin", "Loki", "Freyja", "Valhalla", "Ra", "Anubis", "Osiris", "Isis", "Horus", "Quetzalcoatl", "Shiva", "Vishnu", "Ganesha",
      "Krishna", "Amaterasu", "Jupiter", "Mars", "Venus", "Neptune", "Cupid", "Romulus and Remus", "Sun Wukong", "Kraken", "Phoenix", "Dragon", "Unicorn"],
    empires: ["Roman Empire", "Ancient Rome", "Ancient Egypt", "Aztec Empire", "Inca Empire", "Mongol Empire", "Ottoman Empire", "British Empire",
      "Byzantine Empire", "Spanish Empire", "Ancient Greece", "Persian Empire", "Achaemenid Empire", "Maya civilization", "Carthage", "Holy Roman Empire",
      "Russian Empire", "Han dynasty", "Qing dynasty", "Mughal Empire", "Viking Age", "Kingdom of Castile", "Al-Andalus"],
    art_movements_artists: ["Pablo Picasso", "Vincent van Gogh", "Leonardo da Vinci", "Michelangelo", "Frida Kahlo", "Diego Velázquez", "Francisco Goya",
      "Claude Monet", "Salvador Dalí", "Rembrandt", "Johannes Vermeer", "Sandro Botticelli", "Raphael", "Joan Miró", "Henri Matisse", "Andy Warhol",
      "Antoni Gaudí", "Auguste Rodin", "Gustav Klimt", "Edvard Munch", "Paul Cézanne", "Pierre-Auguste Renoir", "Le Corbusier", "Frank Lloyd Wright",
      "Ansel Adams", "El Greco", "Titian", "Caravaggio", "Edgar Degas", "Wassily Kandinsky", "Piet Mondrian", "René Magritte", "Hokusai", "Katsushika Hokusai"],
    world_museums: ["Louvre", "Museo del Prado", "Prado Museum", "British Museum", "Metropolitan Museum of Art", "Uffizi", "Uffizi Gallery", "Hermitage Museum",
      "Vatican Museums", "Rijksmuseum", "Van Gogh Museum", "Museum of Modern Art", "Tate Modern", "Guggenheim Museum Bilbao", "Musée d'Orsay",
      "Egyptian Museum", "National Gallery", "Acropolis Museum", "Reina Sofía", "Museo Reina Sofía", "Natural History Museum"],
    world_cuisines: ["Pizza", "Sushi", "Paella", "Taco", "Tacos", "Croissant", "Hamburger", "Spaghetti", "Lasagna", "Kebab", "Curry", "Ramen", "Tortilla",
      "Spanish omelette", "Gazpacho", "Churros", "Hot dog", "Pancake", "Burrito", "Nachos", "Guacamole", "Hummus", "Falafel", "Couscous", "Baguette",
      "Fish and chips", "Dumpling", "Fried rice", "Kimchi", "Pad thai", "Feijoada", "Empanada", "Ceviche", "Risotto", "Gelato", "Tiramisu", "Strudel",
      "Bratwurst", "Pretzel", "Borscht", "Moussaka", "Baklava", "Peking duck", "Tempura", "Croque monsieur", "Crêpe", "Fondue"],
    world_languages: [],
  };

  // Fuentes por rama. under + depth: camino en inglés desde la raíz y profundidad de los
  // grupos-respuesta; o flat: lista de títulos en inglés. bands: franjas en las que se usa.
  // tmpl: enunciado. only/exclude: grupos permitidos/prohibidos. pairs: grupos que no van juntos.
  const SOURCES = {
    life: [
      { tax: "animalia", under: [], depth: 2, bands: ["kids", "teen"], tmpl: "animal", w: 3,
        kidsOnly: ["Mammalia", "Aves", "Reptilia", "Amphibia", "Insecta", "Arachnida", "Crustacea"],
        only: ["Mammalia", "Aves", "Reptilia", "Amphibia", "Actinopterygii", "Chondrichthyes (cartilaginous fishes)", "Insecta", "Arachnida", "Crustacea", "Cephalopoda", "Gastropoda", "Asteroidea (starfish)", "Scyphozoa (true jellyfish)", "Clitellata (earthworms & leeches)", "Echinoidea (sea urchins)"] },
      { tax: "animalia", under: ["Chordata", "Mammalia"], depth: 1, bands: ["teen", "adult"], tmpl: "animalOrder", w: 2 },
      { tax: "animalia", under: ["Chordata", "Aves"], depth: 1, bands: ["adult"], tmpl: "animalOrder", w: 1 },
      { tax: "plantae", under: [], depth: 1, bands: ["kids", "teen", "adult"], tmpl: "plant", w: 2 },
      { tax: "dinosaurs", under: ["By Geologic Period"], depth: 1, bands: ["kids", "teen", "adult"], tmpl: "dinoEra", w: 1, exclude: ["K-Pg Mass Extinction (66 Ma)"] },
      { tax: "fungi", under: ["Fungi by Role / Ecology"], depth: 1, bands: ["adult"], tmpl: "fungus", w: 1 },
    ],
    space: [
      { tax: "astronomy_bodies", under: ["Galaxies", "Milky Way", "Solar System"], depth: 1, bands: ["kids", "teen"], tmpl: "solar", w: 3,
        exclude: ["Planetary Ring Systems"] },
      { tax: "astronomy_bodies", under: ["Galaxies", "Milky Way", "Solar System", "Major Moons"], depth: 1, bands: ["teen", "adult"], tmpl: "moonOf", w: 2 },
      { tax: "astronomy_bodies", under: [], depth: 1, bands: ["teen", "adult"], tmpl: "sky", w: 2, exclude: ["Exoplanets", "Galaxies"] },
      { tax: "astronomy_bodies", under: ["Nebulae"], depth: 1, bands: ["adult"], tmpl: "group", w: 1 },
    ],
    science: [
      { special: "symbolOf", bands: ["kids"], w: 3 },
      { tax: "mathematics", under: ["Elementary geometry and measurement"], depth: 1, bands: ["kids"], tmpl: "math", w: 2, minFame: 0 },
      { special: "symbol", bands: ["teen"], w: 2 },
      { tax: "periodic_elements", under: ["By chemical families (classic)"], depth: 1, bands: ["teen", "adult"], tmpl: "family", w: 2, elementsOnly: true },
      { tax: "mathematics", under: [], depth: 1, bands: ["teen", "adult"], tmpl: "math", w: 2, minFame: 0 },
      { special: "number", bands: ["adult"], w: 1 },
      { tax: "minerals", under: [], depth: 1, bands: ["adult"], tmpl: "mineral", w: 1 },
    ],
    history: [
      { tax: "mythologies", under: [], depth: 2, bands: ["kids", "teen", "adult"], tmpl: "myth", w: 3,
        pairs: [["Greek mythology", "Roman mythology"]],
        only: ["Greek mythology", "Roman mythology", "Norse mythology", "Celtic mythology", "Egyptian mythology", "Mesopotamian mythology", "Hindu mythology",
               "Chinese mythology", "Japanese mythology", "Aztec mythology", "Maya mythology", "Inca mythology", "Slavic mythology", "Persian mythology"] },
      { tax: "empires", under: [], depth: 1, bands: ["kids", "teen", "adult"], tmpl: "era", w: 3 },
      { tax: "empires", under: [], depth: 2, bands: ["adult"], tmpl: "region", w: 1 },
    ],
    art: [
      { tax: "art_movements_artists", under: [], depth: 1, bands: ["kids", "teen"], tmpl: "artist", w: 2,
        exclude: ["Non-Western & World Art", "Performance, Installation & New Media"] },
      { tax: "art_movements_artists", under: ["Painting"], depth: 1, bands: ["teen", "adult"], tmpl: "movement", w: 3 },
      { tax: "art_movements_artists", under: ["Architecture"], depth: 1, bands: ["adult"], tmpl: "movement", w: 1 },
      { tax: "world_museums", under: [], depth: 2, bands: ["kids", "teen", "adult"], tmpl: "museum", w: 2 },
    ],
    peoples: [
      { tax: "world_cuisines", under: [], depth: 2, bands: ["kids", "teen", "adult"], tmpl: "dish", w: 3 },
      { tax: "world_languages", under: ["Indo-European languages"], depth: 1, bands: ["teen", "adult"], tmpl: "langBranch", w: 2 },
      { tax: "world_languages", under: [], depth: 1, bands: ["adult"], tmpl: "langFamily", w: 2 },
      { tax: "ethnic_groups", under: [], depth: 1, bands: ["adult"], tmpl: "people", w: 1,
        exclude: ["Transnational & Diasporic Peoples", "Thematic: Hunter-Gatherer & Nomadic Peoples", "Historical and other peoples"] },
    ],
    health: [
      { tax: "human_body_parts", tmpl: "body", bands: ["kids", "teen", "adult"], w: 4,
        flat: ["Skeletal system", "Muscular system", "Nervous system", "Circulatory (heart, vessels)", "Respiratory (airways, lungs)",
               "Digestive (tube & accessory organs)", "Urinary (kidneys to urethra)", "Endocrine (pituitary, thyroid, adrenals, pancreas, gonads)",
               "Integumentary (skin, hair, nails, glands)", "Sensory organs (eye, ear, olfaction, taste, touch)"] },
      { tax: "nutrients", under: [], depth: 2, bands: ["teen", "adult"], tmpl: "nutrient", w: 2,
        only: ["Carbohydrate", "Protein", "Lipid", "Vitamin", "Mineral"] },
    ],
  };

  // Grupos que no sirven como respuesta: cajones de sastre y ejes de clasificación
  const BAD_GROUP = /\b(otros|otras|otro|other|others|misc|miscel|varios|varias|various|diversos|resto|temático|thematic|general|unclassified|sin clasificar|incertae|huérfan|orphan)\b|^(por|by|según|clasificación|classification)\b/i;
  const MIN_FAME = { kids: 10, teen: 10, adult: 8 };
  const KIDS_SYMBOLS = ["H", "He", "C", "N", "O", "Na", "Mg", "Al", "Si", "S", "Cl", "K", "Ca", "Fe", "Cu", "Zn", "Ag", "Sn", "Au", "Hg", "Pb", "U", "Ne", "P"];

  let fetchJSON = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.json(); };
  const cache = {};
  const load = (url) => (cache[url] ||= fetchJSON(url));

  const rnd = (n) => Math.floor(Math.random() * n);
  const pickOne = (a) => a[rnd(a.length)];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const base = (t) => norm(String(t || "").split(" (")[0]);
  const fill = (s, x) => s.split("{x}").join(x);
  const qt = (lang, key) => (QT[lang] || QT.en)[key] || QT.en[key] || QT.en.group;

  function title(n, lang) { return ((n.i18n || {})[lang] || {}).title || ""; }
  /** Título del artículo de Wikipedia de un nodo en ese idioma (para «¿Sabías que…?» y «Leer luego»). */
  function wikiOf(n, lang) { const v = (n.i18n || {})[lang] || {}; return v.wiki || ""; }
  const enT = (n) => title(n, "en");
  function fame(n) { let k = 0; for (const v of Object.values(n.i18n || {})) if (v && v.wiki) k++; return k; }
  /** Quita el nombre científico entre paréntesis: «Guácharo (Steatornis caripensis)» → «Guácharo». */
  function clean(t) { return String(t || "").replace(/\s*\(([A-Z][a-z]+(?: [a-z]+){0,2})\)\s*$/, "").trim(); }
  const TECH = /^[A-Z][a-z]+(idae|inae|iformes|aceae|ales|phyta|mycota|mycetes|opsida|oidea|ini|ida)$/;
  const technical = (t) => TECH.test(clean(t));
  function untranslated(n, lang) {
    if (lang === "en") return false;
    const t = title(n, lang);
    return t === enT(n) && (/[a-z]{3,}[ ,&-][a-z&]/i.test(t) || /^[a-z]-[a-z]+$/i.test(t) || /^Group \d/.test(t));
  }
  /** ¿Nombre científico o sin traducir? Se escribe igual en 6 o más idiomas («Aix sponsa»). */
  function sameEverywhere(n) {
    const t = clean(enT(n));
    if (!t) return false;
    let k = 0;
    for (const v of Object.values(n.i18n || {})) if (v && clean(v.title) === t) k++;
    return k >= 6;
  }
  const NONLATIN = ["zh", "hi", "ar", "ru"];
  /** En chino, hindi, árabe y ruso, un texto con letras latinas está sin traducir. */
  const latinIn = (txt, lang) => NONLATIN.includes(lang) && /[A-Za-z]{3}/.test(txt || "");
  const goodLabel = (g, lang) => { const t = title(g, lang); return !!t && !BAD_GROUP.test(enT(g)) && !BAD_GROUP.test(t) && t.length <= 60 && !untranslated(g, lang) && !latinIn(t, lang); };
  const knownSet = {};
  function isKnown(tax, n) {
    const set = (knownSet[tax] ||= new Set((KNOWN[tax] || []).map(norm)));
    return set.has(base(enT(n))) || set.has(norm(enT(n)));
  }

  // ── ¿Regala la respuesta? ─────────────────────────────────────────────────
  // Si lo que se pregunta («Nebulosa de la Pipa») comparte raíz de palabra con
  // alguna opción («Nebulosas»), la pregunta se descarta: si es la buena, la
  // regala; si es una falsa, despista. Se compara la raíz (4 primeras letras,
  // palabras de 4 o más) para que el plural, el género o la lengua no lo
  // escondan («Luna»/«Lunas», «búho»/«búhos», «Phat thai»/«tailandesa»). Una raíz que está en las 4
  // opciones no delata nada («Lenguas …» en todas) y no cuenta. En chino,
  // japonés y similares (sin espacios) se comparan pares de caracteres.
  const CJK = /[぀-ヿ㐀-鿿가-힯]/;
  function roots(t) {
    const n = norm(t);
    if (CJK.test(n)) {
      const out = new Set();
      const c = n.replace(/[^぀-ヿ㐀-鿿가-힯]/g, "");
      for (let i = 0; i + 1 < c.length; i++) out.add(c.slice(i, i + 2));
      return out;
    }
    // \p{M}: en hindi o árabe las vocales y signos son marcas dentro de la palabra
    return new Set(n.split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 4).map((w) => w.slice(0, 4)));
  }
  function givesAway(shown, options) {
    if (!shown) return false;
    const rs = roots(shown);
    if (!rs.size) return false;
    const hits = options.filter((o) => { for (const r of roots(o)) if (rs.has(r)) return true; return false; }).length;
    return hits > 0 && hits < options.length;
  }

  // ── Taxonomías preparadas ────────────────────────────────────────────────
  async function prep(tax) {
    if (prep.c[tax]) return prep.c[tax];
    const tree = await load(`/taxonomies/${tax}.json`);
    const parent = new Map(), sub = new Map(), all = [];
    const walk = (n, p) => {
      parent.set(n, p);
      all.push(n);
      const set = new Set([base(enT(n))]);
      for (const c of n.children || []) for (const v of walk(c, n)) set.add(v);
      sub.set(n, set);
      return set;
    };
    walk(tree, null);
    return (prep.c[tax] = { tree, parent, sub, all });
  }
  prep.c = {};

  const findPath = (tree, path) => {
    let n = tree;
    for (const step of path) { n = (n.children || []).find((c) => enT(c) === step); if (!n) return null; }
    return n;
  };
  const atDepth = (n, d) => d <= 0 ? [n] : (n.children || []).flatMap((c) => atDepth(c, d - 1));
  const leaves = (n) => (n.children && n.children.length ? n.children.flatMap(leaves) : [n]);

  /** Grupos-respuesta de una fuente (cacheado). */
  async function groupsOf(src) {
    if (src._groups) return src._groups;
    const T = await prep(src.tax);
    let gs;
    if (src.flat) {
      gs = T.all.filter((n) => src.flat.includes(enT(n)));
    } else {
      const r0 = findPath(T.tree, src.under || []);
      gs = r0 ? atDepth(r0, src.depth || 1) : [];
    }
    gs = gs.filter((g) => (g.children || []).length && !(src.exclude || []).includes(enT(g)) && (!src.only || src.only.includes(enT(g))));
    src._T = T;
    return (src._groups = gs);
  }

  /** Pregunta «¿a qué grupo pertenece X?» de una fuente para una franja. */
  async function taxQuestion(src, lang, band, asked) {
    const groups = (await groupsOf(src)).filter((g) => goodLabel(g, lang));
    if (groups.length < 4) return null;
    const T = src._T;
    let items = (src._items ||= groups.flatMap((g) => leaves(g).map((n) => ({ n, g }))));
    if (src.elementsOnly) items = (src._itemsEl ||= items.filter(({ n }) => /\([A-Z][a-z]?, \d+\)$/.test(enT(n))));
    const minFame = src.minFame !== undefined ? src.minFame : MIN_FAME[band];
    const kidsList = band === "kids" && KNOWN[src.tax] && KNOWN[src.tax].length;
    if (kidsList) {
      const desc = (n) => (n.children || []).flatMap((c) => [c, ...desc(c)]);
      items = (src._itemsKids ||= groups.flatMap((g) => desc(g).map((n) => ({ n, g })))
        .filter(({ n, g }) => isKnown(src.tax, n) && (!src.kidsOnly || src.kidsOnly.includes(enT(g)))));
      if (!items.length) return null;
    }
    // Peques: las falsas también entre grupos fáciles o grandes (países y cocinas con muchos elementos)
    const kidsPool = (c) => (src.kidsOnly ? src.kidsOnly.includes(enT(c)) : groups.length <= 6 || leaves(c).length >= 10);
    if (!items.length) return null;
    for (let tries = 0; tries < 300; tries++) {
      const { n, g } = pickOne(items);
      const xRaw = title(n, lang);
      if (!xRaw || n === g || (!kidsList && n.children && n.children.length)) continue;
      if (kidsList) { if (!isKnown(src.tax, n)) continue; }
      else if (fame(n) < minFame) continue;
      const x = band === "kids" ? clean(xRaw).split(" (")[0].trim() : clean(xRaw);
      if (x.length > 40 || (src.tax !== "periodic_elements" && /\d/.test(x))) continue;
      if (band === "kids" && /\(/.test(x)) continue;
      const bx = base(enT(n));
      if (groups.filter((c) => T.sub.get(c).has(bx)).length > 1) continue;   // en dos grupos: ambiguo
      if (/^[A-Z][a-z]+ [a-z]+( [a-z]+)?$/.test(x) && (lang === "en" || x === clean(enT(n)))) continue;   // binomio latino sin traducir
      if (latinIn(x, lang)) continue;                                   // sin traducir en chino, hindi, árabe o ruso
      if (lang !== "en" && /^[A-Z][a-z]+ [a-z]+( [a-z]+)?$/.test(x)
          && Object.values(n.i18n || {}).filter((v) => v && norm(v.title).includes(norm(x))).length >= 2) continue;   // nombre científico («Marmota marmota»)
      if (!kidsList && sameEverywhere(n) && /^[A-Z][a-z]+( [a-z]+){0,2}$/.test(clean(enT(n)))) continue;   // nombre científico
      const key = `${src.tax}:${base(enT(n))}`;
      if (asked.has(key)) continue;
      const ans = clean(title(g, lang));
      if (band !== "adult" && technical(title(g, lang))) continue;
      const pairBan = new Set();
      for (const pr of src.pairs || []) if (pr.includes(enT(g))) pr.forEach((t) => pairBan.add(t));
      let pool = groups.filter((c) => c !== g && !pairBan.has(enT(c)) && !T.sub.get(c).has(base(enT(n)))
        && !norm(title(c, lang)).includes(norm(ans)) && !norm(ans).includes(norm(clean(title(c, lang)))));
      if (band !== "adult") pool = pool.filter((c) => !technical(title(c, lang)));
      if (band === "kids") { const kp = pool.filter(kidsPool); if (kp.length >= 3) pool = kp; else continue; }
      if (band === "adult" || (HARD && band === "teen")) {   // difícil: primero los hermanos (grupos parecidos)
        const sib = pool.filter((c) => T.parent.get(c) === T.parent.get(g));
        if (sib.length >= 3) pool = sib;
      }
      if (pool.length < 3) continue;
      pool = pool.filter((c) => !latinIn(title(c, lang), lang));
      if (pool.length < 3) continue;
      const wrong = shuffle(pool.slice()).slice(0, 3).map((c) => clean(title(c, lang)));
      if (new Set(wrong.map(norm)).size < 3) continue;
      asked.add(key);
      // Adultos: a veces al revés («¿Cuál de estos pertenece a…?»), solo con elementos muy conocidos
      if (band === "adult" && !src.elementsOnly && Math.random() < 0.25) {
        const rev = reverseQuestion(src, lang, g, n, pool, T, 10);
        if (rev) { rev.meta.key = key; rev.meta.wiki = wikiOf(n, lang); return rev; }
      }
      const options = shuffle([ans, ...wrong]);
      return { text: fill(qt(lang, src.tmpl), x), options, correct: options.indexOf(ans),
               meta: { source: `taxonomies/${src.tax}`, item: x, key, wiki: wikiOf(n, lang), shown: x, tmpl: src.tmpl } };
    }
    return null;
  }

  function reverseQuestion(src, lang, g, n, pool, T, minFame) {
    const right = clean(title(n, lang));
    const wrong = [];
    for (const c of shuffle(pool.slice())) {
      const cand = shuffle(leaves(c).filter((m) => title(m, lang) && fame(m) >= minFame && !T.sub.get(g).has(base(enT(m)))));
      const m = cand.find((m2) => { const v = clean(title(m2, lang)); return v.length <= 40 && !/\d/.test(v) && v !== right && !wrong.includes(v) && !latinIn(v, lang) && !sameEverywhere(m2); });
      if (m) wrong.push(clean(title(m, lang)));
      if (wrong.length === 3) break;
    }
    if (wrong.length < 3) return null;
    const options = shuffle([right, ...wrong]);
    return { text: fill(qt(lang, "which"), clean(title(g, lang))), options, correct: options.indexOf(right),
             meta: { source: `taxonomies/${src.tax}`, item: right, reverse: true, shown: clean(title(g, lang)) } };
  }

  // ── Elementos químicos (de los títulos «Oro (Au, 79)») ──────────────────
  async function elements(lang) {
    const key = `el:${lang}`;
    if (elements.c[key]) return elements.c[key];
    const T = await prep("periodic_elements");
    const out = new Map();
    for (const n of T.all) {
      const me = /^(.+?) \(([A-Z][a-z]?), (\d+)\)$/.exec(enT(n) || "");
      if (!me) continue;
      const m = /^(.+?) \(([A-Z][a-z]?), (\d+)\)$/.exec(title(n, lang) || "");
      const name = m ? m[1] : (title(n, lang) || "").split(" (")[0];
      if (!name) continue;
      out.set(me[2], { sym: me[2], num: +me[3], name, wiki: wikiOf(n, lang) });
    }
    return (elements.c[key] = [...out.values()]);
  }
  elements.c = {};

  async function elementQuestion(kind, lang, band, asked) {
    let els = await elements(lang);
    if (HARD && band === "teen") band = "adult";   // los niños siguen con sus elementos conocidos
    if (band === "kids") els = els.filter((e) => KIDS_SYMBOLS.includes(e.sym));
    else if (band === "teen") els = els.filter((e) => e.num <= 56 || [78, 79, 80, 82, 92].includes(e.num));
    else els = els.filter((e) => e.num <= 94);
    for (let tries = 0; tries < 100; tries++) {
      const e = pickOne(els);
      const key = `el:${kind}:${e.sym}`;
      if (asked.has(key)) continue;
      const others = shuffle(els.filter((o) => o.sym !== e.sym)).slice(0, 3);
      if (others.length < 3) return null;
      asked.add(key);
      const meta = { source: "periodic_elements", item: e.sym, key, wiki: e.wiki || e.name };
      if (kind === "symbol") {
        const options = shuffle([e.sym, ...others.map((o) => o.sym)]);
        return { text: fill(qt(lang, "symbol"), e.name.toLowerCase()), options, correct: options.indexOf(e.sym), meta };
      }
      const options = shuffle([e.name, ...others.map((o) => o.name)]);
      const text = kind === "symbolOf" ? fill(qt(lang, "symbolOf"), e.sym) : fill(qt(lang, "number"), String(e.num));
      return { text, options, correct: options.indexOf(e.name), meta };
    }
    return null;
  }

  // ── Geografía (countries.json) ───────────────────────────────────────────
  const TRANSCONT = ["RU", "TR", "EG", "KZ", "AZ", "GE", "AM", "CY", "PA", "ID", "TL", "PG"];
  // countries.json pone en «Oceanía» tres islas del Índico: se corrigen al cargar
  const CONT_FIX = { SC: "africa", MU: "africa", MV: "asia" };
  async function geoData() {
    const d = await load("/geo/countries.json");
    if (!d._fixed) { for (const c of d.countries || []) if (CONT_FIX[c.id]) c.cont = CONT_FIX[c.id]; d._fixed = true; }
    return d;
  }
  async function geoQuestion(lang, band, asked) {
    const d = await geoData();
    const nm = (o) => (o && (o[lang] || o.en)) || "";
    if (HARD && band !== "adult") band = NEXT_BAND[band];   // pregunta de color: la franja siguiente
    const maxTier = band === "kids" ? 1 : band === "teen" ? 2 : 3;
    const all = (d.countries || []).filter((c) => c.n && nm(c.n) && (c.tier || 9) <= maxTier);
    const CN = CONTINENTS[lang] || CONTINENTS.en;
    const kinds = band === "kids" ? ["flag", "flag", "cont", "capital"] : band === "teen" ? ["flag", "capital", "capital", "pop", "cont"]
                                  : ["capital", "capitalOf", "flag", "area", "pop"];
    for (let tries = 0; tries < 300; tries++) {
      const kind = pickOne(kinds);
      const c = pickOne(all);
      const key = `geo:${kind}:${c.id}`;
      if (asked.has(key)) continue;
      // Falsas: mismo continente (más difícil) salvo peques; adultos: misma subregión si se puede
      let near = all.filter((x) => x.id !== c.id && (band === "kids" || x.cont === c.cont));
      if (band === "adult") { const sr = near.filter((x) => x.sub && x.sub === c.sub); if (sr.length >= 3) near = sr; }
      if (kind === "flag") {
        const opts = shuffle(near.slice()).slice(0, 3);
        if (opts.length < 3) continue;
        asked.add(key);
        const options = shuffle([nm(c.n), ...opts.map((x) => nm(x.n))]);
        return { text: qt(lang, "flag"), options, correct: options.indexOf(nm(c.n)), image: { kind: "flag", id: c.id.toLowerCase() },
                 meta: { source: "geo/countries.json:flag", item: c.id, key, wiki: nm(c.n) } };
      }
      if (kind === "cont") {
        if (TRANSCONT.includes(c.id) || !CN[c.cont]) continue;
        asked.add(key);
        const wrong = shuffle(Object.keys(CN).filter((k) => k !== c.cont && !(c.cont.endsWith("america") && k.endsWith("america")))).slice(0, 3);
        const options = shuffle([CN[c.cont], ...wrong.map((k) => CN[k])]);
        return { text: fill(qt(lang, "cont"), nm(c.n)), options, correct: options.indexOf(CN[c.cont]), meta: { source: "geo/countries.json:cont", item: c.id, key, wiki: nm(c.n), shown: nm(c.n) } };
      }
      if (kind === "capital" || kind === "capitalOf") {
        const cap = nm(c.cap);
        if (!cap) continue;
        if (band === "kids" && !(c.pop >= 50e6 || (c.cont === "europe" && c.pop >= 5e6))) continue;
        const bigOk = (x) => band !== "kids" || x.pop >= 50e6 || (x.cont === "europe" && x.pop >= 5e6);
        const opts = shuffle(near.filter((x) => nm(x.cap) && nm(x.cap) !== cap && bigOk(x))).slice(0, 3);
        if (opts.length < 3) continue;
        asked.add(key);
        if (kind === "capital") {
          const options = shuffle([cap, ...opts.map((x) => nm(x.cap))]);
          return { text: fill(qt(lang, "capital"), nm(c.n)), options, correct: options.indexOf(cap), meta: { source: "geo/countries.json:cap", item: c.id, key, wiki: cap, shown: nm(c.n) } };
        }
        const options = shuffle([nm(c.n), ...opts.map((x) => nm(x.n))]);
        return { text: fill(qt(lang, "capitalOf"), cap), options, correct: options.indexOf(nm(c.n)), meta: { source: "geo/countries.json:cap", item: c.id, key, wiki: cap, shown: cap } };
      }
      // pop / area: 4 del mismo continente; el primero saca al segundo al menos un 25 %
      const f = kind === "pop" ? "pop" : "area";
      const pick = shuffle(all.filter((x) => x.cont === c.cont && x[f] > 0)).slice(0, 4);
      if (pick.length < 4) continue;
      const by = [...pick].sort((a, z) => z[f] - a[f]);
      if (by[0][f] < by[1][f] * 1.25 || asked.has(`geo:${kind}:${by[0].id}`)) continue;
      const k2 = `geo:${kind}:${by[0].id}`;
      asked.add(k2);
      const options = pick.map((x) => nm(x.n));
      return { text: qt(lang, kind), options, correct: pick.indexOf(by[0]), meta: { source: `geo/countries.json:${f}`, item: by[0].id, key: k2, wiki: nm(by[0].n) } };
    }
    return null;
  }

  // ── Banco de preguntas revisadas a mano (bank/<franja>.json) ─────────────
  // La primera opción de cada pregunta es la buena; aquí se barajan.
  const BANK_FILES = { kids: "bank/kids.json", teen: "bank/teen.json", adult: "bank/adult.json" };
  // Las preguntas escritas a mano son las mejores: salen antes que las automáticas
  // con esta probabilidad (cuando se agotan en la partida, siguen las automáticas).
  const BANK_P = { kids: 0.7, teen: 0.5, adult: 0.5 };
  // «Pregunta de color» (el último paso de una rama): la más difícil de la franja.
  // Mientras se prepara, HARD = true: menos banco (es más asequible), opciones falsas
  // hermanas de la buena, y en geografía y química el material de la franja siguiente.
  let HARD = false;
  const NEXT_BAND = { kids: "teen", teen: "adult", adult: "adult" };
  async function bankQuestion(branchId, lang, band, asked) {
    if (!BANK_FILES[band]) return null;
    let bank;
    try { bank = await load(BANK_FILES[band]); } catch (_) { return null; }
    const qs = (bank.questions || []).map((q, i) => ({ q, i })).filter(({ q }) => q.b === branchId && Array.isArray(q[lang]) && q[lang].length === 5);
    const fresh = qs.filter(({ i }) => !asked.has(`bank:${band}:${i}`));
    if (!fresh.length) return null;
    const { q, i } = pickOne(fresh);
    const key = `bank:${band}:${i}`;
    asked.add(key);
    const [text, right, ...wrong] = q[lang];
    const options = shuffle([right, ...wrong]);
    return { text, options, correct: options.indexOf(right), meta: { source: `bank/${band}`, item: String(i), key, wiki: (q.w && q.w[lang]) || "" } };
  }

  // ══ Formatos nuevos (fase B, 2026-12-13) ═══════════════════════════════════
  // Además de «elige entre 4»: verdadero o falso, el intruso, más o menos, ordenar,
  // número aproximado, «¿dónde está?» en el mapa, siluetas de países e imagen del artículo.
  // Cada franja recibe su propio formato; el servidor sabe corregir todos (party_server.py).
  const FMT = {
    kids:  { base: 6, tf: 2, intruder: 1, compare: 1, order: 1, number: 1, map: 1.5, shape: 1, image: 2 },
    teen:  { base: 6, tf: 1, intruder: 1, compare: 1, order: 1.2, number: 1.2, map: 1.5, shape: 1, image: 1.5 },
    adult: { base: 6, tf: 1, intruder: 1.5, compare: 1, order: 1.2, number: 1.2, map: 1.5, shape: 1, image: 1.5 },
  };
  const HARD_OK = new Set(["base", "intruder", "order", "number", "map", "shape", "image"]);   // la pregunta de color, sin azar fácil
  const GEO_ONLY = new Set(["map", "shape"]);
  let PROBE = null;
  let FORCE = null;   // solo pruebas: WPQ._force("map") obliga a un formato   // opts.imageProbe(título) → id de imagen del artículo o null (lo pone questionSet)

  const facts = () => load("facts.json");
  const tr = (o, lang) => (o && (o[lang] ?? o.en)) ?? "";

  /** Verdadero o falso a partir de una pregunta normal: «¿Esta es la respuesta?». */
  function toTF(q, lang) {
    const truth = Math.random() < 0.5;
    const claim = truth ? q.options[q.correct] : pickOne(q.options.filter((_, i) => i !== q.correct));
    return { kind: "tf", text: q.text, claim, options: [qt(lang, "tfTrue"), qt(lang, "tfFalse")], correct: truth ? 0 : 1,
             image: q.image, meta: Object.assign({}, q.meta, { tpl: "tf", shown: undefined }) };
  }

  /** Elementos de una lista de datos con huecos suficientes entre ellos (para que no sea cara o cruz). */
  function spaced(items, n, years) {
    const gapOk = (a, b) => years ? Math.abs(b.v - a.v) >= 25 : Math.max(a.v, b.v) >= Math.min(a.v, b.v) * 1.3;
    for (let t = 0; t < 60; t++) {
      const pick = shuffle(items.slice()).slice(0, n).sort((a, z) => a.v - z.v);
      if (pick.length < n) return null;
      if (pick.every((x, i) => i === 0 || gapOk(pick[i - 1], x))) return pick;
    }
    return null;
  }
  const isYears = (set) => ["historyYears", "inventions", "artworks"].includes(set);

  async function setsFor(branchId, band) {
    const f = await facts();
    return Object.entries(f.sets || {}).filter(([, st]) => st.b === branchId && st.bands.includes(band));
  }

  /** «¿Cuál es más…?» / «¿Cuál es menos…?» con una lista de datos. */
  async function compareQuestion(branchId, lang, band, asked) {
    if (branchId === "geo") return geoCompare(lang, band, asked);
    const sets = await setsFor(branchId, band);
    for (let t = 0; t < 12 && sets.length; t++) {
      const [id, st] = pickOne(sets);
      const n = band === "kids" ? 3 : 4;
      const pick = spaced(st.items, n, isYears(id));
      if (!pick) continue;
      const more = Math.random() < 0.5;
      const ans = more ? pick[pick.length - 1] : pick[0];
      const key = `cmp:${id}:${more ? "+" : "-"}:${st.items.indexOf(ans)}`;
      if (asked.has(key)) continue;
      asked.add(key);
      const opts = shuffle(pick.slice());
      return { text: tr(more ? st.more : st.less, lang), options: opts.map((x) => tr(x.n, lang)), correct: opts.indexOf(ans),
               meta: { source: `facts:${id}`, item: tr(ans.n, "en"), key, wiki: tr(ans.w, lang), tpl: "compare" } };
    }
    return null;
  }

  /** Ordenar 3–4 cosas (de menor a mayor). */
  async function orderQuestion(branchId, lang, band, asked) {
    if (branchId === "geo") return geoOrder(lang, band, asked);
    const sets = await setsFor(branchId, band);
    for (let t = 0; t < 12 && sets.length; t++) {
      const [id, st] = pickOne(sets);
      const n = band === "kids" ? 3 : 4;
      const pick = spaced(st.items, n, isYears(id));
      if (!pick) continue;
      const key = `ord:${id}:${pick.map((x) => st.items.indexOf(x)).join("-")}`;
      if (asked.has(key)) continue;
      asked.add(key);
      const opts = shuffle(pick.slice());
      return { kind: "order", text: tr(st.order, lang), options: opts.map((x) => tr(x.n, lang)), correct: pick.map((x) => opts.indexOf(x)),
               ends: tr(st.ends, lang), meta: { source: `facts:${id}`, item: id, key, wiki: tr(pick[pick.length - 1].w, lang), tpl: "order" } };
    }
    return null;
  }

  /** Número aproximado: gana quien acierta dentro del margen (o quien más se acerca, para robar). */
  async function numberQuestion(branchId, lang, band, asked) {
    const f = await facts();
    const list = (f.numbers || []).map((x, i) => ({ x, i })).filter(({ x, i }) => x.b === branchId && x.bands.includes(band) && !asked.has(`num:${i}`));
    if (!list.length) return null;
    const { x, i } = pickOne(list);
    const key = `num:${i}`;
    asked.add(key);
    return { kind: "number", text: tr(x.q, lang), options: [],
             num: { min: x.min, max: x.max, step: x.step, answer: x.a, tol: (x.tol || {})[band] || 0, unit: tr(x.unit, lang) },
             meta: { source: "facts:numbers", item: String(i), key, wiki: tr(x.w, lang), tpl: "number" } };
  }

  /** El intruso: tres de un grupo y uno de otro. */
  async function intruderQuestion(branchId, lang, band, asked) {
    if (branchId === "geo") return geoIntruder(lang, band, asked);
    if (band === "kids") return null;
    const srcs = (SOURCES[branchId] || []).filter((x) => !x.special && x.bands.includes(band) && x.tmpl !== "math");
    for (let t = 0; t < 10 && srcs.length; t++) {
      const src = pickOne(srcs);
      const groups = (await groupsOf(src)).filter((g) => goodLabel(g, lang));
      if (groups.length < 3) continue;
      const T = src._T;
      const minFame = src.minFame !== undefined ? src.minFame : MIN_FAME[band];
      const good = (n) => {
        const x = clean(title(n, lang));
        return x && x.length <= 40 && !(n.children && n.children.length) && fame(n) >= minFame && !/\d/.test(x)
          && !latinIn(x, lang) && !sameEverywhere(n) && !/^[A-Z][a-z]+ [a-z]+( [a-z]+)?$/.test(x);
      };
      const g = pickOne(groups);
      const mates = shuffle(leaves(g).filter(good)).slice(0, 3);
      if (mates.length < 3) continue;
      const others = groups.filter((c) => c !== g && !T.sub.get(c).has(base(enT(g))) && !T.sub.get(g).has(base(enT(c))));
      const c = pickOne(others.length ? others : [null]);
      if (!c) continue;
      const out = shuffle(leaves(c).filter((n) => good(n) && !T.sub.get(g).has(base(enT(n)))))[0];
      if (!out) continue;
      const key = `intr:${src.tax}:${base(enT(g))}:${base(enT(out))}`;
      if (asked.has(key)) continue;
      const opts = shuffle([out, ...mates]);
      const options = opts.map((n) => clean(title(n, lang)));
      if (new Set(options.map(norm)).size < 4) continue;
      asked.add(key);
      const gl = clean(title(g, lang));
      return { text: fill(qt(lang, "intruder"), gl), options, correct: opts.indexOf(out),
               meta: { source: `taxonomies/${src.tax}`, item: clean(enT(out)), key, wiki: wikiOf(out, lang), shown: gl, tpl: "intruder" } };
    }
    return null;
  }

  // Imagen del artículo: «¿Qué es esto?» (animales, plantas, dinosaurios, planetas, platos, cuerpo, artistas…)
  const IMG_SRC = {
    life: [{ tax: "animalia", bands: ["kids", "teen", "adult"] }, { tax: "dinosaurs", bands: ["kids", "teen", "adult"] }],
    space: [{ tax: "astronomy_bodies", bands: ["kids", "teen", "adult"], under: ["Solar System"] }],
    peoples: [{ tax: "world_cuisines", bands: ["kids", "teen", "adult"] }],
    art: [{ tax: "art_movements_artists", bands: ["teen", "adult"], who: true }],
  };
  async function imageQuestion(branchId, lang, band, asked) {
    if (!PROBE) return null;
    const srcs = (IMG_SRC[branchId] || []).filter((x) => x.bands.includes(band));
    if (!srcs.length) return null;
    const src = pickOne(srcs);
    const T = await prep(src.tax);
    const minFame = src.fame || (band === "adult" ? 9 : 10);   // fama = en cuántos de los 10 idiomas hay artículo
    const root = src.under ? findPath(T.tree, src.under) : T.tree;
    if (!root) return null;
    const ok = (n) => {
      const x = clean(title(n, lang));
      return x && !(n.children && n.children.length) && x.length <= 28 && !/[\d(]/.test(x) && wikiOf(n, lang) && !latinIn(x, lang) && !BAD_GROUP.test(enT(n))
        && !/\b(cuisine|dishes|sauces|of the|types|list)\b/i.test(enT(n))
        && !/^[A-Z][a-z]+ [a-z]+( [a-z]+)?$/.test(x) && isKnown(src.tax, n) && fame(n) >= minFame;   // solo cosas conocidas: una foto de algo raro no se adivina
    };
    const pool = (src._imgPool ||= {})[`${lang}:${band}`] ||= (root === T.tree ? T.all : T.all.filter((m) => T.sub.get(root).has(base(enT(m))))).filter(ok);
    if (pool.length < 4) return null;
    for (let t = 0; t < 4; t++) {
      const n = pickOne(pool);
      const key = `img:${src.tax}:${base(enT(n))}`;
      if (asked.has(key)) continue;
      // Falsas: primas cercanas (mismo abuelo) si hay, para que no sea evidente
      const gp = T.parent.get(T.parent.get(n) || n) || T.tree;
      let near = pool.filter((m) => m !== n && T.sub.get(gp).has(base(enT(m))));
      if (near.length < 3) near = pool.filter((m) => m !== n);
      const wrong = [];
      for (const m of shuffle(near.slice())) { const v = clean(title(m, lang)); if (!wrong.includes(v) && v !== clean(title(n, lang))) wrong.push(v); if (wrong.length === 3) break; }
      if (wrong.length < 3) continue;
      asked.add(key);
      let id = null;
      try { id = await PROBE(wikiOf(n, lang)); } catch (_) { id = null; }
      if (!id) continue;
      const right = clean(title(n, lang));
      const options = shuffle([right, ...wrong]);
      return { text: qt(lang, src.who ? "imgWho" : "imgWhat"), options, correct: options.indexOf(right), image: { kind: "art", id },
               meta: { source: `taxonomies/${src.tax}:img`, item: clean(enT(n)), key, wiki: wikiOf(n, lang), tpl: "image" } };
    }
    return null;
  }

  // ── Geografía con los formatos nuevos ──────────────────────────────────
  const CONT_VIEW = { europe: [-25, 34, 45, 71], africa: [-20, -36, 53, 38], asia: [25, -12, 150, 56],
                      namerica: [-170, 5, -50, 75], samerica: [-85, -57, -32, 14], oceania: [110, -50, 180, -3] };
  async function geoAll(lang, band) {
    const d = await geoData();
    const nm = (o) => (o && (o[lang] || o.en)) || "";
    const maxTier = band === "kids" ? 1 : band === "teen" ? 2 : 3;
    return { nm, all: (d.countries || []).filter((c) => c.n && nm(c.n) && (c.tier || 9) <= maxTier) };
  }
  async function geoCompare(lang, band, asked) {
    const { nm, all } = await geoAll(lang, band);
    const f = Math.random() < 0.5 ? "pop" : "area";
    for (let t = 0; t < 60; t++) {
      const c = pickOne(all);
      const pick = shuffle(all.filter((x) => x.cont === c.cont && x[f] > 0)).slice(0, band === "kids" ? 3 : 4);
      if (pick.length < 3) continue;
      const by = [...pick].sort((a, z) => a[f] - z[f]);
      if (by[1][f] < by[0][f] * 1.3) continue;
      const key = `geo:${f}Less:${by[0].id}`;
      if (asked.has(key)) continue;
      asked.add(key);
      const options = pick.map((x) => nm(x.n));
      return { text: qt(lang, f === "pop" ? "popLess" : "areaLess"), options, correct: pick.indexOf(by[0]),
               meta: { source: `geo/countries.json:${f}`, item: by[0].id, key, wiki: nm(by[0].n), tpl: "compare" } };
    }
    return null;
  }
  async function geoOrder(lang, band, asked) {
    const { nm, all } = await geoAll(lang, band);
    const f = Math.random() < 0.5 ? "pop" : "area";
    const n = band === "kids" ? 3 : 4;
    for (let t = 0; t < 40; t++) {
      const c = pickOne(all);
      const pick = spaced(all.filter((x) => x.cont === c.cont && x[f] > 0).map((x) => ({ v: x[f], c: x })), n, false);
      if (!pick) continue;
      const key = `geo:ord${f}:${pick.map((x) => x.c.id).join("-")}`;
      if (asked.has(key)) continue;
      asked.add(key);
      const opts = shuffle(pick.slice());
      return { kind: "order", text: qt(lang, f === "pop" ? "orderPop" : "orderArea"), options: opts.map((x) => nm(x.c.n)),
               correct: pick.map((x) => opts.indexOf(x)), ends: [qt(lang, f === "pop" ? "endPopLo" : "endAreaLo"), qt(lang, f === "pop" ? "endPopHi" : "endAreaHi")],
               meta: { source: `geo/countries.json:${f}`, item: pick[n - 1].c.id, key, wiki: nm(pick[n - 1].c.n), tpl: "order" } };
    }
    return null;
  }
  async function geoIntruder(lang, band, asked) {
    const { nm, all } = await geoAll(lang, band);
    const CN = CONTINENTS[lang] || CONTINENTS.en;
    const fine = all.filter((c) => !TRANSCONT.includes(c.id) && CN[c.cont]);
    for (let t = 0; t < 40; t++) {
      const cont = pickOne(Object.keys(CN));
      const mates = shuffle(fine.filter((c) => c.cont === cont)).slice(0, 3);
      const near = { europe: ["asia", "africa"], asia: ["europe", "oceania"], africa: ["europe", "asia"], namerica: ["samerica", "europe"], samerica: ["namerica", "africa"], oceania: ["asia"] }[cont];
      const out = shuffle(fine.filter((c) => (band === "kids" ? c.cont !== cont : near.includes(c.cont))))[0];
      if (mates.length < 3 || !out) continue;
      const key = `geo:intr:${out.id}:${cont}`;
      if (asked.has(key)) continue;
      asked.add(key);
      const opts = shuffle([out, ...mates]);
      return { text: fill(qt(lang, "intruderCont"), CN[cont]), options: opts.map((c) => nm(c.n)), correct: opts.indexOf(out),
               meta: { source: "geo/countries.json:cont", item: out.id, key, wiki: nm(out.n), tpl: "intruder" } };
    }
    return null;
  }
  async function mapQuestion(lang, band, asked) {
    const { nm, all } = await geoAll(lang, band);
    for (let t = 0; t < 60; t++) {
      const c = pickOne(all);
      const view = CONT_VIEW[c.cont];
      if (!view || TRANSCONT.includes(c.id) || !c.lab) continue;
      const cap = band === "adult" && Math.random() < 0.4 && c.capLL && nm(c.cap);
      const key = cap ? `mapc:${c.id}` : `map:${c.id}`;
      if (asked.has(key)) continue;
      if (!cap && (c.area || 0) < (band === "kids" ? 10 : 1.5)) continue;   // países muy pequeños: imposibles de tocar
      asked.add(key);
      if (cap) return { kind: "map", text: fill(fill(qt(lang, "mapCap"), nm(c.cap)).split("{y}").join(nm(c.n)), ""), options: [],
                        map: { view, target: c.capLL, tol: 200, country: null },
                        meta: { source: "geo/countries.json:capLL", item: c.id, key, wiki: nm(c.cap), tpl: "map" } };
      return { kind: "map", text: fill(qt(lang, "mapWhere"), nm(c.n)), options: [],
               map: { view, target: c.lab, tol: band === "kids" ? 500 : 250, country: c.id },
               meta: { source: "geo/countries.json:map", item: c.id, key, wiki: nm(c.n), tpl: "map" } };
    }
    return null;
  }
  async function shapeQuestion(lang, band, asked) {
    const { nm, all } = await geoAll(lang, band);
    for (let t = 0; t < 60; t++) {
      const c = pickOne(all);
      if ((c.area || 0) < (band === "kids" ? 20 : 3)) continue;
      const key = `geo:shape:${c.id}`;
      if (asked.has(key)) continue;
      let near = all.filter((x) => x.id !== c.id && (band === "kids" || x.cont === c.cont));
      if (band === "adult") { const sr = near.filter((x) => x.sub && x.sub === c.sub); if (sr.length >= 3) near = sr; }
      const opts = shuffle(near.slice()).slice(0, 3);
      if (opts.length < 3) continue;
      asked.add(key);
      const options = shuffle([nm(c.n), ...opts.map((x) => nm(x.n))]);
      return { text: qt(lang, "shape"), options, correct: options.indexOf(nm(c.n)), image: { kind: "shape", id: c.id.toLowerCase() },
               meta: { source: "geo/countries.json:shape", item: c.id, key, wiki: nm(c.n), tpl: "shape" } };
    }
    return null;
  }

  /** Elige el formato de esta pregunta (al azar, con pesos por franja) y la prepara. */
  async function formatQuestion(branchId, lang, band, asked) {
    if (isPack(branchId)) return null;   // las categorías especiales eligen formato ellas mismas
    if (await triviaOn(branchId, lang, band)) return null;   // con banco Trivial, los formatos los trae cada pregunta
    const w = Object.assign({}, FMT[band] || FMT.adult);
    if (branchId !== "geo") for (const k of GEO_ONLY) w[k] = 0;
    if (HARD) for (const k of Object.keys(w)) if (!HARD_OK.has(k)) w[k] = 0;
    for (let t = 0; t < 4; t++) {
      const tot = Object.values(w).reduce((a, b) => a + b, 0);
      let r = Math.random() * tot, fmt = "base";
      for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) { fmt = k; break; } }
      if (FORCE && w[FORCE] !== undefined) fmt = FORCE;
      if (fmt === "base") return null;   // lo de siempre
      let q = null;
      if (fmt === "tf") { const b = await bandQuestionRaw(branchId, lang, band, asked); q = b && (b.kind || "choice") === "choice" && b.options.length === 4 ? toTF(b, lang) : null; if (!q && b) return b; }
      else if (fmt === "intruder") q = await intruderQuestion(branchId, lang, band, asked);
      else if (fmt === "compare") q = await compareQuestion(branchId, lang, band, asked);
      else if (fmt === "order") q = await orderQuestion(branchId, lang, band, asked);
      else if (fmt === "number") q = await numberQuestion(branchId, lang, band, asked);
      else if (fmt === "map") q = await mapQuestion(lang, band, asked);
      else if (fmt === "shape") q = await shapeQuestion(lang, band, asked);
      else if (fmt === "image") q = await imageQuestion(branchId, lang, band, asked);
      if (q) return q;
      w[fmt] = 0;   // no hay de este formato: se prueba otro
    }
    return null;
  }

  // ══ Categorías especiales (2026-12-17) ═════════════════════════════════════
  // Paquetes hechos con Wikidata (packs/<id>.json, lista en packs/index.json): fútbol, cine,
  // música… Solo para adultos (en estas partidas todos juegan como adultos). Cada paquete
  // tiene conjuntos (películas, Óscar…) con relaciones («dirigida por», «país»…) y años.
  // Formatos: relación («¿Quién dirigió…?»), inversa («Director: X. ¿Qué película…?»),
  // año aproximado, ordenar por año, siglo, imagen del artículo y verdadero o falso.
  let PIDX = null;   // [{id, emoji, color, name: {lang}, avail: {lang}}]
  async function loadPacks() {
    if (PIDX) return PIDX;
    try { PIDX = (await load("packs/index.json")).packs || []; } catch (_) { PIDX = []; }
    return PIDX;
  }
  const isPack = (id) => !!(PIDX && PIDX.some((p) => p.id === id));
  // Preguntas de la familia: las escribe la casa; con 6 o más son una categoría («family»)
  let FAMQ = [];
  function setFamily(list, name) {
    FAMQ = Array.isArray(list) ? list : [];
    PIDX = (PIDX || []).filter((p) => p.id !== "family");
    if (FAMQ.length >= 6) PIDX.push({ id: "family", emoji: "👪", color: "#ab47bc", name: name || { en: "Family questions" }, family: true,
                                      avail: Object.fromEntries(["es", "en", "fr", "pt", "it", "de", "zh", "hi", "ar", "ru"].map((l) => [l, 999])) });
  }
  function familyQuestion(asked) {
    const pool = FAMQ.filter((x) => !asked.has(`fam:${x.id}`));
    if (!pool.length) return null;
    const x = pickOne(pool);
    asked.add(`fam:${x.id}`);
    const options = shuffle([x.a, ...x.w]);
    return { text: x.q, options, correct: options.indexOf(x.a), meta: { source: "family", item: x.id, key: `fam:${x.id}`, wiki: "", shown: "", tpl: "family" } };
  }
  const packMeta = (id) => (PIDX || []).find((p) => p.id === id) || null;
  const ROMAN = (n) => { const r = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let s = ""; for (const [v, k] of r) while (n >= v) { s += k; n -= v; } return s; };
  const centuryOf = (y) => (y > 0 ? Math.floor((y - 1) / 100) + 1 : -(Math.floor(-y / 100) + 1));
  function centuryName(c, lang) {
    const n = Math.abs(c), bc = c < 0, R = ROMAN(n);
    const ord = (k) => { const m = k % 100; return k + (m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[k % 10] || "th")); };
    switch (lang) {
      case "es": return `Siglo ${R}${bc ? " a. C." : ""}`;
      case "fr": return `${R}${n === 1 ? "er" : "e"} siècle${bc ? " av. J.-C." : ""}`;
      case "pt": return `Século ${R}${bc ? " a.C." : ""}`;
      case "it": return `${R} secolo${bc ? " a.C." : ""}`;
      case "de": return `${n}. Jahrhundert${bc ? " v. Chr." : ""}`;
      case "zh": return `${bc ? "公元前" : ""}${n}世纪`;
      case "hi": return `${bc ? "ईसा पूर्व " : ""}${n}वीं शताब्दी`;
      case "ar": return `القرن ${n}${bc ? " ق.م" : ""}`;
      case "ru": return `${R} век${bc ? " до н. э." : ""}`;
      default: return `${ord(n)} century${bc ? " BC" : ""}`;
    }
  }
  const pkWiki = (it, lang) => { const w = (it.w || {})[lang]; return w === 1 ? it.n[lang] : (w || ""); };
  const pkTxt = (o, lang, it, by) => { let x = o && o[lang] !== undefined ? o : (o && by && it && it.k ? o[it.k] : o); return x ? (x[lang] ?? x.en ?? "") : ""; };
  const pkFill = (s, vars) => { for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v); return s; };

  /** Los elementos de un conjunto que se pueden usar en este idioma; sin HARD, el 60 % más conocido. */
  function pkPool(st, lang) {
    const all = (st._pool ||= {})[lang] ||= st.items.filter((x) => x.n[lang]);
    return HARD ? all : all.slice(0, Math.max(12, Math.ceil(all.length * 0.6)));
  }

  async function packQuestion(id, lang, asked) {
    if (id === "family") return familyQuestion(asked);
    const P = await load(`packs/${id}.json`);
    const sets = P.sets.filter((s) => s.items.filter((x) => x.n[lang]).length >= 6);
    if (!sets.length) return null;
    const vl = (v) => (P.vals[v] || {})[lang] || "";
    for (let t = 0; t < 16; t++) {
      const st = pickOne(sets.flatMap((s) => Array(s.w || 1).fill(s)));
      const pool = pkPool(st, lang);
      // formatos posibles en este conjunto
      const f = [];
      for (const [rk, rs] of Object.entries(st.rels || {})) { f.push(["rel", rk, 5]); if (rs.rev) f.push(["rev", rk, 2]); }
      if (st.self) f.push(["self", null, 6]);
      if (st.year && !HARD) f.push(["year", null, 1.4]);
      if (st.order) f.push(["order", null, 1.4]);
      if (st.century) f.push(["century", null, st.rels && Object.keys(st.rels).length ? 3 : 6]);
      if (st.image && (st.image.flag || PROBE)) f.push(["image", null, st.image.flag ? 3 : 2]);
      if (!f.length) continue;
      let r = Math.random() * f.reduce((a, x) => a + x[2], 0), fmt = f[0];
      for (const x of f) { r -= x[2]; if (r <= 0) { fmt = x; break; } }
      const [kind, rk] = fmt;
      const base = { source: `packs/${id}:${st.id}`, tpl: `pk-${kind}${rk ? "-" + rk : ""}` };
      if (kind === "rel" || kind === "image") {
        const rel = kind === "image" ? st.image.rel : rk;
        const it = pickOne(pool.filter((x) => rel === "self" || ((x.r || {})[rel] || []).some((v) => vl(v))));
        if (!it) continue;
        const key = `pk:${id}:${st.id}:${it.q}:${kind}:${rel}`;
        if (asked.has(key)) continue;
        let right, wrong = [];
        if (rel === "self") {
          right = it.n[lang];
          for (const m of shuffle(pool.slice())) { const v = m.n[lang]; if (m !== it && v !== right && !wrong.includes(v)) wrong.push(v); if (wrong.length === 3) break; }
        } else {
          // con varios valores (codirectores, coproducciones…), la buena es la más conocida
          const vf = (v) => (P.vals[v] || {})._f || 0;
          const mine = it.r[rel].filter((v) => vl(v)).sort((a, z) => vf(z) - vf(a)).map(vl);
          right = mine[0];
          const others = (st._vals ||= {})[`${rel}:${lang}`] ||= [...new Set(st.items.flatMap((x) => ((x.r || {})[rel] || []).map(vl)).filter(Boolean))];
          // las falsas no pueden compartir raíz con las buenas («Mario Kart» no vale de falsa si es de «Mario»)
          const mr = new Set(mine.flatMap((v) => [...roots(v)]));
          const near = (v) => [...roots(v)].some((r) => mr.has(r));
          for (const v of shuffle(others.slice())) { if (!mine.includes(v) && !wrong.includes(v) && !near(v)) wrong.push(v); if (wrong.length === 3) break; }
        }
        if (wrong.length < 3) continue;
        let image = null;
        if (kind === "image" && st.image.flag) image = it.fl ? { kind: "flag", id: it.fl } : null;   // banderas: la imagen ya la tiene Offlined
        else if (kind === "image") {
          try { const iid = await PROBE(pkWiki(it, lang)); image = iid ? { kind: "art", id: iid } : null; } catch (_) { image = null; }
        }
        if (kind === "image" && !image) continue;
        asked.add(key);
        const options = shuffle([right, ...wrong]);
        const text = kind === "image" ? pkTxt(st.image.q, lang) : pkFill(pkTxt(st.rels[rel].q, lang, it, st.by), { x: it.n[lang], y: it.y ?? "" });
        const q = { text, options, correct: options.indexOf(right), image: image || undefined,
                    meta: Object.assign({ item: it.q, key, wiki: pkWiki(it, lang), shown: kind === "image" ? "" : it.n[lang] }, base) };
        return !HARD && kind === "rel" && Math.random() < 0.15 ? toTF(q, lang) : q;
      }
      if (kind === "rev") {
        const vals = [...new Set(pool.flatMap((x) => (x.r || {})[rk] || []))].filter((v) => vl(v));
        const v = pickOne(vals);
        if (!v) continue;
        const key = `pk:${id}:${st.id}:rev:${rk}:${v}`;
        if (asked.has(key)) continue;
        const has = pool.filter((x) => ((x.r || {})[rk] || []).includes(v));
        const it = pickOne(has);
        const wrong = [];
        for (const m of shuffle(pool.slice())) {
          const nm = m.n[lang];
          if (((m.r || {})[rk] || []).includes(v) || nm === it.n[lang] || wrong.includes(nm)) continue;
          if (!((m.r || {})[rk] || []).length) continue;   // sin dato no se sabe si también lo es
          wrong.push(nm);
          if (wrong.length === 3) break;
        }
        if (wrong.length < 3) continue;
        asked.add(key);
        const options = shuffle([it.n[lang], ...wrong]);
        return { text: pkFill(pkTxt(st.rels[rk].rev, lang), { v: vl(v) }), options, correct: options.indexOf(it.n[lang]),
                 meta: Object.assign({ item: it.q, key, wiki: pkWiki(it, lang), shown: vl(v) }, base) };
      }
      if (kind === "self") {
        const it = pickOne(pool.filter((x) => x.y));
        if (!it) continue;
        const key = `pk:${id}:${st.id}:${it.q}:self`;
        if (asked.has(key)) continue;
        const near = shuffle(pool.filter((m) => m !== it && m.y && Math.abs(m.y - it.y) <= 12 && m.n[lang] !== it.n[lang]));
        const wrong = [...new Set(near.map((m) => m.n[lang]))].slice(0, 3);
        if (wrong.length < 3) continue;
        asked.add(key);
        const options = shuffle([it.n[lang], ...wrong]);
        return { text: pkFill(pkTxt(st.self, lang), { y: it.y }), options, correct: options.indexOf(it.n[lang]),
                 meta: Object.assign({ item: it.q, key, wiki: pkWiki(it, lang), shown: "" }, base) };
      }
      if (kind === "year") {
        const it = pickOne(pool.filter((x) => x.y && x.y > 0));
        if (!it) continue;
        const key = `pk:${id}:${st.id}:${it.q}:year`;
        if (asked.has(key)) continue;
        asked.add(key);
        // margen de 60 años con la respuesta en un sitio al azar (sin acabar siempre en el año actual)
        const span = 60, top = 2026;
        let max = Math.min(top, it.y + 3 + rnd(span - 13));
        let min = max - span;
        return { kind: "number", text: pkFill(pkTxt(st.year, lang), { x: it.n[lang] }), options: [],
                 num: { min, max, step: 1, answer: it.y, tol: it.y < 1900 ? 4 : 2, unit: "", plain: true },
                 meta: Object.assign({ item: it.q, key, wiki: pkWiki(it, lang), shown: it.n[lang] }, base) };
      }
      if (kind === "order") {
        // ordenar: solo lo más conocido (ordenar cosas que no te suenan es lotería)
        const known = pool.filter((x) => x.y !== undefined);
        const withY = known.slice(0, Math.max(16, Math.ceil(known.length * 0.4))).map((x) => ({ x, v: x.y }));
        const gap = st.gap || 10;
        let pick = null;
        for (let k = 0; k < 40 && !pick; k++) {
          const p = shuffle(withY.slice()).slice(0, 4).sort((a, z) => a.v - z.v);
          if (p.length === 4 && p.every((e, i) => i === 0 || e.v - p[i - 1].v >= gap) && new Set(p.map((e) => e.x.n[lang])).size === 4) pick = p;
        }
        if (!pick) continue;
        const key = `pk:${id}:${st.id}:ord:${pick.map((e) => e.x.q).join("-")}`;
        if (asked.has(key)) continue;
        asked.add(key);
        const opts = shuffle(pick.slice());
        return { kind: "order", text: pkTxt(st.order, lang), options: opts.map((e) => e.x.n[lang]), correct: pick.map((e) => opts.indexOf(e)),
                 ends: (P.ends || {})[lang] || (P.ends || {}).en, meta: Object.assign({ item: st.id, key, wiki: pkWiki(pick[pick.length - 1].x, lang) }, base) };
      }
      if (kind === "century") {
        const it = pickOne(pool.filter((x) => x.y !== undefined));
        if (!it) continue;
        const key = `pk:${id}:${st.id}:${it.q}:century`;
        if (asked.has(key)) continue;
        const c = centuryOf(it.y);
        const near = shuffle([-3, -2, -1, 1, 2, 3].map((d) => c + d).filter((x) => x !== 0 && x <= 20 && (c > 0 ? x > 0 : true))).slice(0, 3);
        if (near.length < 3) continue;
        asked.add(key);
        const opts = shuffle([c, ...near]);
        return { text: pkFill(pkTxt(P.century, lang), { x: it.n[lang] }), options: opts.map((x) => centuryName(x, lang)), correct: opts.indexOf(c),
                 meta: Object.assign({ item: it.q, key, wiki: pkWiki(it, lang), shown: it.n[lang] }, base) };
      }
    }
    return null;
  }

  // ── Una pregunta de una rama para una franja ─────────────────────────────
  // Forma de la pregunta (plantilla) y su familia: las de clasificar («¿A qué grupo pertenece…?»)
  // son casi todas las automáticas, así que no se dejan salir más de dos seguidas.
  const CLASSIFY_NOT = new Set(["solar", "sky"]);
  function tplOf(q) {
    const m = q.meta || {};
    if (m.tpl) return m.tpl;
    if (m.reverse) return "which";
    if (m.tmpl) return m.tmpl;
    const src = m.source || "";
    if (src.startsWith("bank/")) return "bank";
    if (src.startsWith("geo/")) return src.split(":")[1] || "geo";
    return src || "other";
  }
  const familyOf = (q) => (q.meta && q.meta.tmpl && !CLASSIFY_NOT.has(q.meta.tmpl) && !q.meta.reverse ? "classify" : tplOf(q));

  async function bandQuestion(branchId, lang, band, asked, recent) {
    let fallback = null;
    for (let i = 0; i < 8; i++) {
      const q = (await formatQuestion(branchId, lang, band, asked)) || await bandQuestionRaw(branchId, lang, band, asked);
      if (!q) return fallback;
      if (givesAway(q.meta && q.meta.shown, q.options)) continue;
      if (!recent || i >= 5) return remember(q, recent);
      const tpl = tplOf(q), fam = familyOf(q);
      const lastT = recent.tpl.slice(-3), lastF = recent.fam.slice(-2);
      const repeated = tpl !== "bank" && lastT.includes(tpl) || (fam === "classify" && lastF.length === 2 && lastF.every((f) => f === "classify"));
      if (!repeated) return remember(q, recent);
      fallback ||= q;
    }
    return fallback && remember(fallback, recent);
  }
  function remember(q, recent) {
    q.meta.tpl = tplOf(q);
    if (recent) { recent.tpl.push(q.meta.tpl); recent.fam.push(familyOf(q)); recent.tpl.splice(0, recent.tpl.length - 8); recent.fam.splice(0, recent.fam.length - 8); }
    return q;
  }

  // ══ Banco de preguntas estilo Trivial (2026-12-20) ════════════════════════
  // trivia/<categoría>.json, escritas una a una: cada una con su tipo, dificultad (1–3) y el
  // artículo de Wikipedia del que sale. Si una categoría tiene banco en el idioma de la
  // partida, jóvenes y adultos juegan SOLO con él (sin plantillas); los niños, como antes.
  // Tipos: choice (4 opciones), tf (afirmación), number (cifra aproximada), order (de
  // un extremo a otro), map (tocar un punto), shape (silueta de un país) e image (la foto
  // del artículo en el ZIM; si el ZIM no la tiene, la pregunta no sale).
  // Formato: {v, cat, items: [{id, t, d, …, es: {q, a, w: [3], wiki}, en: {…}}]}
  //   number: num {a, min, max, step, tol, plain?} · lengua: unit
  //   order: lengua: items (en el orden bueno), ends [de, a]
  //   map: map {ll: [lat, lon], tol (km), view: "europe"|… o [O, S, E, N]}
  //   shape: shape "it" (código del país) · image: lengua: img (artículo de la foto; si no, wiki)
  //   tf: truth true|false · lengua: q (la afirmación)
  let TIDX = null;
  async function triviaIndex() {
    if (TIDX) return TIDX;
    try { TIDX = (await load("trivia/index.json")).cats || {}; } catch (_) { TIDX = {}; }
    return TIDX;
  }
  async function triviaOn(branchId, lang, band) {
    if (band === "kids") return false;
    const c = (await triviaIndex())[branchId];
    return !!(c && (c.langs || []).includes(lang));
  }
  const TV_VIEW = Object.assign({ world: [-180, -58, 180, 75] }, CONT_VIEW);
  function triviaVariant(cat, it, lang) {
    const L = it[lang] || {};
    const meta = { source: `trivia/${cat}`, item: it.id, key: `tv:${cat}:${it.id}`, wiki: L.wiki || "", tpl: it.t === "choice" ? "bank" : `trivia-${it.t}` };
    const opts4 = () => { const o = shuffle([L.a, ...(L.w || []).slice(0, 3)]); return { options: o, correct: o.indexOf(L.a) }; };
    switch (it.t) {
      case "choice": case "shape": case "image": {
        const v = Object.assign({ text: L.q, meta }, opts4());
        if (it.t === "shape") v.image = { kind: "shape", id: String(it.shape || "").toLowerCase() };
        return v;
      }
      case "tf":
        return { kind: "tf", text: qt(lang, "tfAsk"), claim: L.q, options: [qt(lang, "tfTrue"), qt(lang, "tfFalse")], correct: it.truth ? 0 : 1, meta };
      case "number": {
        const n = it.num || {};
        return { kind: "number", text: L.q, options: [], num: { min: n.min, max: n.max, step: n.step || 1, answer: n.a, tol: n.tol || 0, unit: L.unit || "", plain: !!n.plain }, meta };
      }
      case "order": {
        const good = (L.items || []).slice(0, 4);
        const o = shuffle(good.slice());
        return { kind: "order", text: L.q, options: o, correct: good.map((x) => o.indexOf(x)), ends: L.ends || [], meta };
      }
      case "map": {
        const m = it.map || {};
        const view = Array.isArray(m.view) ? m.view : TV_VIEW[m.view] || TV_VIEW.world;
        return { kind: "map", text: L.q, options: [], map: { view, target: m.ll, tol: m.tol || 300, country: null }, meta };
      }
    }
    return null;
  }
  async function triviaQuestion(branchId, lang, band, asked) {
    if (!(await triviaOn(branchId, lang, band))) return null;
    let bank;
    try { bank = await load(`trivia/${branchId}.json`); } catch (_) { return null; }
    const ok = (it) => it[lang] && !asked.has(`tv:${branchId}:${it.id}`);
    const all = (bank.items || []).filter(ok);
    // Jóvenes: dificultad 1–2; adultos: todas, la 3 de vez en cuando. Pregunta de color: la más difícil de la franja.
    const top = band === "teen" ? 2 : 3;
    let pool = HARD ? all.filter((it) => it.d === top) : all.filter((it) => it.d <= (band === "adult" && Math.random() < 0.3 ? 3 : 2));
    if (!pool.length) pool = all.filter((it) => it.d <= top);
    for (let t = 0; t < 8 && pool.length; t++) {
      const it = pickOne(pool);
      pool = pool.filter((x) => x !== it);
      asked.add(`tv:${branchId}:${it.id}`);
      const v = triviaVariant(branchId, it, lang);
      if (!v) continue;
      if (it.t === "image") {   // la foto del artículo, del ZIM; sin foto no hay pregunta
        if (!PROBE) continue;
        let id = null;
        try { id = await PROBE(it[lang].img || it[lang].wiki); } catch (_) { id = null; }
        if (!id) continue;
        v.image = { kind: "art", id };
      }
      return v;
    }
    return null;
  }

  async function bandQuestionRaw(branchId, lang, band, asked) {
    if (await triviaOn(branchId, lang, band)) {   // banco Trivial: solo él (si se agota en la partida, sigue lo de antes)
      const tq = await triviaQuestion(branchId, lang, band, asked);
      if (tq) return tq;
    }
    if (isPack(branchId)) return packQuestion(branchId, lang, asked);
    // Primero, con BANK_P de probabilidad, una del banco escrito a mano
    if (Math.random() < (BANK_P[band] || 0) * (HARD ? 0.3 : 1)) {
      const bq = await bankQuestion(branchId, lang, band, asked);
      if (bq) return bq;
    }
    if (branchId === "geo") return (await geoQuestion(lang, band, asked)) || bankQuestion(branchId, lang, band, asked);
    const srcs = (SOURCES[branchId] || []).filter((s) => s.bands.includes(band));
    const order = [];
    const bag = srcs.flatMap((s) => Array(s.w || 1).fill(s));
    for (const s of shuffle(bag)) if (!order.includes(s)) order.push(s);
    for (const s of order) {
      const q = s.special ? await elementQuestion(s.special, lang, band, asked) : await taxQuestion(s, lang, band, asked);
      if (q) return q;
    }
    const bq = await bankQuestion(branchId, lang, band, asked);
    if (bq) return bq;
    // Sin nada para esta franja: peques repiten preguntas conocidas antes de subir de nivel
    if (asked._noFallback) return null;   // recuentos: sin repetir ni subir de nivel
    if (band === "kids" && !asked._retry) {
      const fresh = new Set(); fresh._retry = true;
      const q = await bandQuestionRaw(branchId, lang, band, fresh);
      if (q) return q;
    }
    if (band === "kids") return bandQuestion(branchId, lang, "teen", asked);
    return null;
  }

  /** Las versiones de una rama para las franjas pedidas: {kids?, teen?, adult?}. */
  async function questionSet(branchId, lang, bands, opts = {}) {
    await loadPacks();
    if (!BRANCHES.some((b) => b.id === branchId) && !isPack(branchId)) throw new Error("bad_branch");
    const asked = opts.asked || new Set();
    const out = {};
    HARD = !!opts.hard;
    try {
      PROBE = opts.imageProbe || null;
    const rt = opts.recentTpl || null;   // {kids|teen|adult: {tpl:[], fam:[]}}, lo guarda la partida
      for (const band of BANDS.filter((b) => bands.includes(b))) {
        const q = await bandQuestion(branchId, lang, band, asked, rt ? (rt[band] ||= { tpl: [], fam: [] }) : null);
        if (!q) throw new Error("no_question");
        q.meta.branch = branchId;
        q.meta.band = band;
        q.meta.hard = HARD;
        out[band] = q;
      }
    } finally {
      HARD = false;
      PROBE = null;
    }
    return out;
  }

  /** Compatibilidad: una sola pregunta (nivel easy|normal|hard). */
  async function question(branchId, lang, opts = {}) {
    const band = { easy: "kids", normal: "teen", hard: "adult" }[opts.level] || "teen";
    return (await questionSet(branchId, lang, [band], opts))[band];
  }

  const branchName = (id, lang) => {
    const pm = packMeta(id);
    if (pm) return pm.name[lang] || pm.name.en || id;
    return (BRANCH_NAMES[lang] || BRANCH_NAMES.en)[id] || id;
  };
  /** Rama o categoría especial por id: {id, emoji, color} (las especiales, tras loadPacks). */
  const category = (id) => BRANCHES.find((b) => b.id === id) || (() => { const p = packMeta(id); return p ? { id: p.id, emoji: p.emoji, color: p.color, special: true } : null; })();

  root.WPQ = { BANDS, BRANCHES, branchName, question, questionSet, loadPacks, isPack, category, centuryName, setFamily,
               packs: () => PIDX || [], _setFetch: (f) => { fetchJSON = f; }, _force: (f) => { FORCE = f || null; } };
})(typeof window !== "undefined" ? window : globalThis);
