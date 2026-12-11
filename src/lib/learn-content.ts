import type { Lang } from "@/lib/i18n";
import { MORE_TOPICS } from "./learn-content-more";

export type Quiz = { q: string; options: string[]; answer: number };
export type Topic = { key: string; title: string; quiz: Quiz[] };

// Learning topics and quizzes translated for every supported language.
const CONTENT: Partial<Record<Lang, Topic[]>> = {
  ar: [
    { key: "space", title: "الكواكب والفضاء", quiz: [
      { q: "كم عدد كواكب المجموعة الشمسية؟", options: ["7", "8", "9"], answer: 1 },
      { q: "ما أقرب كوكب للشمس؟", options: ["الأرض", "عطارد", "المريخ"], answer: 1 },
      { q: "الكوكب الأحمر هو؟", options: ["المريخ", "زحل", "الزهرة"], answer: 0 }] },
    { key: "dinos", title: "الديناصورات", quiz: [
      { q: "متى عاشت الديناصورات؟", options: ["قبل 65 مليون سنة", "قبل 100 سنة", "الآن"], answer: 0 },
      { q: "أي ديناصور آكل لحوم مشهور؟", options: ["تي ريكس", "الحصان", "البقرة"], answer: 0 },
      { q: "الديناصورات كانت من؟", options: ["الطيور", "الزواحف", "الأسماك"], answer: 1 }] },
    { key: "math", title: "الرياضيات المرحة", quiz: [
      { q: "7 + 6 = ؟", options: ["12", "13", "14"], answer: 1 },
      { q: "9 × 3 = ؟", options: ["27", "24", "21"], answer: 0 },
      { q: "نصف العدد 20 = ؟", options: ["5", "10", "15"], answer: 1 }] },
    { key: "art", title: "الفنون والألوان", quiz: [
      { q: "أحمر + أزرق = ؟", options: ["أخضر", "بنفسجي", "أصفر"], answer: 1 },
      { q: "أصفر + أزرق = ؟", options: ["أخضر", "بني", "وردي"], answer: 0 },
      { q: "الألوان الأساسية هي؟", options: ["أحمر أصفر أزرق", "أخضر برتقالي", "أبيض أسود"], answer: 0 }] },
    { key: "animals", title: "الحيوانات", quiz: [
      { q: "أي حيوان أكبر في العالم؟", options: ["الفيل", "الحوت الأزرق", "الزرافة"], answer: 1 },
      { q: "أي حيوان يبيض؟", options: ["الكلب", "الدجاجة", "القطة"], answer: 1 },
      { q: "من ملك الغابة؟", options: ["الأسد", "النمر", "الذئب"], answer: 0 }] },
    { key: "plants", title: "النباتات", quiz: [
      { q: "ماذا تحتاج النباتات لتنمو؟", options: ["الشوكولاتة", "الماء والشمس", "الحليب"], answer: 1 },
      { q: "من أين تصنع النباتات غذاءها؟", options: ["الأوراق", "الجذور", "الأزهار"], answer: 0 },
      { q: "ماذا تعطينا الأشجار؟", options: ["الأكسجين", "الرمل", "المعادن"], answer: 0 }] },
    { key: "how", title: "كيف تعمل الأشياء", quiz: [
      { q: "ما الذي يحرك السيارة؟", options: ["الرياح", "المحرك", "الشمس فقط"], answer: 1 },
      { q: "الكهرباء تصل عبر؟", options: ["الأسلاك", "الخشب", "الورق"], answer: 0 },
      { q: "المغناطيس يجذب؟", options: ["الحديد", "الزجاج", "البلاستيك"], answer: 0 }] },
    { key: "stories", title: "قصص وحكايات", quiz: [
      { q: "من كتب سندريلا وسنو وايت؟", options: ["الأخوان جريم", "أرسطو", "أينشتاين"], answer: 0 },
      { q: "ذات الرداء الأحمر تحمل؟", options: ["سلة طعام", "كتاب", "كرة"], answer: 0 },
      { q: "علاء الدين يمتلك؟", options: ["مصباحاً سحرياً", "دراجة", "روبوت"], answer: 0 }] },
  ],
  en: [
    { key: "space", title: "Planets and space", quiz: [
      { q: "How many planets are in our solar system?", options: ["7", "8", "9"], answer: 1 },
      { q: "Which planet is closest to the Sun?", options: ["Earth", "Mercury", "Mars"], answer: 1 },
      { q: "The red planet is?", options: ["Mars", "Saturn", "Venus"], answer: 0 }] },
    { key: "dinos", title: "Dinosaurs", quiz: [
      { q: "When did dinosaurs live?", options: ["65 million years ago", "100 years ago", "Today"], answer: 0 },
      { q: "Which famous dinosaur ate meat?", options: ["T. rex", "Horse", "Cow"], answer: 0 },
      { q: "Dinosaurs were?", options: ["Birds", "Reptiles", "Fish"], answer: 1 }] },
    { key: "math", title: "Fun maths", quiz: [
      { q: "7 + 6 = ?", options: ["12", "13", "14"], answer: 1 },
      { q: "9 × 3 = ?", options: ["27", "24", "21"], answer: 0 },
      { q: "Half of 20 = ?", options: ["5", "10", "15"], answer: 1 }] },
    { key: "art", title: "Art and colours", quiz: [
      { q: "Red + blue = ?", options: ["Green", "Purple", "Yellow"], answer: 1 },
      { q: "Yellow + blue = ?", options: ["Green", "Brown", "Pink"], answer: 0 },
      { q: "The primary colours are?", options: ["Red yellow blue", "Green orange", "Black white"], answer: 0 }] },
    { key: "animals", title: "Animals", quiz: [
      { q: "Which animal is the biggest?", options: ["Elephant", "Blue whale", "Giraffe"], answer: 1 },
      { q: "Which animal lays eggs?", options: ["Dog", "Hen", "Cat"], answer: 1 },
      { q: "Who is king of the jungle?", options: ["Lion", "Tiger", "Wolf"], answer: 0 }] },
    { key: "plants", title: "Plants", quiz: [
      { q: "What do plants need to grow?", options: ["Chocolate", "Water and sun", "Milk"], answer: 1 },
      { q: "Where do plants make food?", options: ["Leaves", "Roots", "Flowers"], answer: 0 },
      { q: "What do trees give us?", options: ["Oxygen", "Sand", "Metal"], answer: 0 }] },
    { key: "how", title: "How things work", quiz: [
      { q: "What moves a car?", options: ["Wind", "The engine", "Only the sun"], answer: 1 },
      { q: "Electricity travels through?", options: ["Wires", "Wood", "Paper"], answer: 0 },
      { q: "A magnet attracts?", options: ["Iron", "Glass", "Plastic"], answer: 0 }] },
    { key: "stories", title: "Stories and tales", quiz: [
      { q: "Who wrote Cinderella and Snow White?", options: ["The Brothers Grimm", "Aristotle", "Einstein"], answer: 0 },
      { q: "Little Red Riding Hood carries?", options: ["A food basket", "A book", "A ball"], answer: 0 },
      { q: "Aladdin owns?", options: ["A magic lamp", "A bike", "A robot"], answer: 0 }] },
  ],
  fr: [
    { key: "space", title: "Les planètes et l'espace", quiz: [
      { q: "Combien de planètes dans le système solaire ?", options: ["7", "8", "9"], answer: 1 },
      { q: "Quelle planète est la plus proche du Soleil ?", options: ["La Terre", "Mercure", "Mars"], answer: 1 },
      { q: "La planète rouge est ?", options: ["Mars", "Saturne", "Vénus"], answer: 0 }] },
    { key: "dinos", title: "Les dinosaures", quiz: [
      { q: "Quand vivaient les dinosaures ?", options: ["Il y a 65 millions d'années", "Il y a 100 ans", "Aujourd'hui"], answer: 0 },
      { q: "Quel dinosaure mangeait de la viande ?", options: ["T. rex", "Cheval", "Vache"], answer: 0 },
      { q: "Les dinosaures étaient des ?", options: ["Oiseaux", "Reptiles", "Poissons"], answer: 1 }] },
    { key: "math", title: "Maths amusantes", quiz: [
      { q: "7 + 6 = ?", options: ["12", "13", "14"], answer: 1 },
      { q: "9 × 3 = ?", options: ["27", "24", "21"], answer: 0 },
      { q: "La moitié de 20 = ?", options: ["5", "10", "15"], answer: 1 }] },
    { key: "art", title: "Art et couleurs", quiz: [
      { q: "Rouge + bleu = ?", options: ["Vert", "Violet", "Jaune"], answer: 1 },
      { q: "Jaune + bleu = ?", options: ["Vert", "Marron", "Rose"], answer: 0 },
      { q: "Les couleurs primaires sont ?", options: ["Rouge jaune bleu", "Vert orange", "Noir blanc"], answer: 0 }] },
    { key: "animals", title: "Les animaux", quiz: [
      { q: "Quel est le plus grand animal ?", options: ["L'éléphant", "La baleine bleue", "La girafe"], answer: 1 },
      { q: "Quel animal pond des œufs ?", options: ["Le chien", "La poule", "Le chat"], answer: 1 },
      { q: "Qui est le roi de la jungle ?", options: ["Le lion", "Le tigre", "Le loup"], answer: 0 }] },
    { key: "plants", title: "Les plantes", quiz: [
      { q: "De quoi les plantes ont-elles besoin ?", options: ["Chocolat", "Eau et soleil", "Lait"], answer: 1 },
      { q: "Où les plantes fabriquent leur nourriture ?", options: ["Les feuilles", "Les racines", "Les fleurs"], answer: 0 },
      { q: "Que nous donnent les arbres ?", options: ["L'oxygène", "Du sable", "Du métal"], answer: 0 }] },
    { key: "how", title: "Comment ça marche", quiz: [
      { q: "Qu'est-ce qui fait avancer une voiture ?", options: ["Le vent", "Le moteur", "Le soleil seul"], answer: 1 },
      { q: "L'électricité passe par ?", options: ["Les fils", "Le bois", "Le papier"], answer: 0 },
      { q: "Un aimant attire ?", options: ["Le fer", "Le verre", "Le plastique"], answer: 0 }] },
    { key: "stories", title: "Contes et histoires", quiz: [
      { q: "Qui a écrit Cendrillon et Blanche-Neige ?", options: ["Les frères Grimm", "Aristote", "Einstein"], answer: 0 },
      { q: "Le Petit Chaperon rouge porte ?", options: ["Un panier", "Un livre", "Un ballon"], answer: 0 },
      { q: "Aladdin possède ?", options: ["Une lampe magique", "Un vélo", "Un robot"], answer: 0 }] },
  ],
  es: [
    { key: "space", title: "Planetas y espacio", quiz: [
      { q: "¿Cuántos planetas hay en el sistema solar?", options: ["7", "8", "9"], answer: 1 },
      { q: "¿Qué planeta está más cerca del Sol?", options: ["La Tierra", "Mercurio", "Marte"], answer: 1 },
      { q: "El planeta rojo es?", options: ["Marte", "Saturno", "Venus"], answer: 0 }] },
    { key: "dinos", title: "Dinosaurios", quiz: [
      { q: "¿Cuándo vivieron los dinosaurios?", options: ["Hace 65 millones de años", "Hace 100 años", "Hoy"], answer: 0 },
      { q: "¿Qué dinosaurio comía carne?", options: ["T. rex", "Caballo", "Vaca"], answer: 0 },
      { q: "Los dinosaurios eran?", options: ["Aves", "Reptiles", "Peces"], answer: 1 }] },
    { key: "math", title: "Matemáticas divertidas", quiz: [
      { q: "7 + 6 = ?", options: ["12", "13", "14"], answer: 1 },
      { q: "9 × 3 = ?", options: ["27", "24", "21"], answer: 0 },
      { q: "La mitad de 20 = ?", options: ["5", "10", "15"], answer: 1 }] },
    { key: "art", title: "Arte y colores", quiz: [
      { q: "Rojo + azul = ?", options: ["Verde", "Morado", "Amarillo"], answer: 1 },
      { q: "Amarillo + azul = ?", options: ["Verde", "Marrón", "Rosa"], answer: 0 },
      { q: "Los colores primarios son?", options: ["Rojo amarillo azul", "Verde naranja", "Blanco negro"], answer: 0 }] },
    { key: "animals", title: "Animales", quiz: [
      { q: "¿Cuál es el animal más grande?", options: ["El elefante", "La ballena azul", "La jirafa"], answer: 1 },
      { q: "¿Qué animal pone huevos?", options: ["El perro", "La gallina", "El gato"], answer: 1 },
      { q: "¿Quién es el rey de la selva?", options: ["El león", "El tigre", "El lobo"], answer: 0 }] },
    { key: "plants", title: "Las plantas", quiz: [
      { q: "¿Qué necesitan las plantas para crecer?", options: ["Chocolate", "Agua y sol", "Leche"], answer: 1 },
      { q: "¿Dónde hacen su comida las plantas?", options: ["Las hojas", "Las raíces", "Las flores"], answer: 0 },
      { q: "¿Qué nos dan los árboles?", options: ["Oxígeno", "Arena", "Metal"], answer: 0 }] },
    { key: "how", title: "Cómo funcionan las cosas", quiz: [
      { q: "¿Qué mueve un coche?", options: ["El viento", "El motor", "Solo el sol"], answer: 1 },
      { q: "La electricidad viaja por?", options: ["Los cables", "La madera", "El papel"], answer: 0 },
      { q: "Un imán atrae?", options: ["Hierro", "Vidrio", "Plástico"], answer: 0 }] },
    { key: "stories", title: "Cuentos e historias", quiz: [
      { q: "¿Quién escribió Cenicienta y Blancanieves?", options: ["Los hermanos Grimm", "Aristóteles", "Einstein"], answer: 0 },
      { q: "Caperucita Roja lleva?", options: ["Una cesta de comida", "Un libro", "Una pelota"], answer: 0 },
      { q: "Aladino tiene?", options: ["Una lámpara mágica", "Una bici", "Un robot"], answer: 0 }] },
  ],
  tr: [
    { key: "space", title: "Gezegenler ve uzay", quiz: [
      { q: "Güneş sisteminde kaç gezegen var?", options: ["7", "8", "9"], answer: 1 },
      { q: "Güneş'e en yakın gezegen hangisi?", options: ["Dünya", "Merkür", "Mars"], answer: 1 },
      { q: "Kızıl gezegen hangisi?", options: ["Mars", "Satürn", "Venüs"], answer: 0 }] },
    { key: "dinos", title: "Dinozorlar", quiz: [
      { q: "Dinozorlar ne zaman yaşadı?", options: ["65 milyon yıl önce", "100 yıl önce", "Bugün"], answer: 0 },
      { q: "Hangi ünlü dinozor et yerdi?", options: ["T. rex", "At", "İnek"], answer: 0 },
      { q: "Dinozorlar neydi?", options: ["Kuş", "Sürüngen", "Balık"], answer: 1 }] },
    { key: "math", title: "Eğlenceli matematik", quiz: [
      { q: "7 + 6 = ?", options: ["12", "13", "14"], answer: 1 },
      { q: "9 × 3 = ?", options: ["27", "24", "21"], answer: 0 },
      { q: "20'nin yarısı = ?", options: ["5", "10", "15"], answer: 1 }] },
    { key: "art", title: "Sanat ve renkler", quiz: [
      { q: "Kırmızı + mavi = ?", options: ["Yeşil", "Mor", "Sarı"], answer: 1 },
      { q: "Sarı + mavi = ?", options: ["Yeşil", "Kahverengi", "Pembe"], answer: 0 },
      { q: "Ana renkler hangileri?", options: ["Kırmızı sarı mavi", "Yeşil turuncu", "Siyah beyaz"], answer: 0 }] },
    { key: "animals", title: "Hayvanlar", quiz: [
      { q: "En büyük hayvan hangisi?", options: ["Fil", "Mavi balina", "Zürafa"], answer: 1 },
      { q: "Hangi hayvan yumurtlar?", options: ["Köpek", "Tavuk", "Kedi"], answer: 1 },
      { q: "Ormanın kralı kim?", options: ["Aslan", "Kaplan", "Kurt"], answer: 0 }] },
    { key: "plants", title: "Bitkiler", quiz: [
      { q: "Bitkiler büyümek için neye ihtiyaç duyar?", options: ["Çikolata", "Su ve güneş", "Süt"], answer: 1 },
      { q: "Bitkiler besinini nerede yapar?", options: ["Yapraklar", "Kökler", "Çiçekler"], answer: 0 },
      { q: "Ağaçlar bize ne verir?", options: ["Oksijen", "Kum", "Metal"], answer: 0 }] },
    { key: "how", title: "Şeyler nasıl çalışır", quiz: [
      { q: "Arabayı ne hareket ettirir?", options: ["Rüzgâr", "Motor", "Sadece güneş"], answer: 1 },
      { q: "Elektrik neyin içinden geçer?", options: ["Teller", "Tahta", "Kâğıt"], answer: 0 },
      { q: "Mıknatıs neyi çeker?", options: ["Demir", "Cam", "Plastik"], answer: 0 }] },
    { key: "stories", title: "Masallar ve hikâyeler", quiz: [
      { q: "Külkedisi ve Pamuk Prenses'i kim yazdı?", options: ["Grimm Kardeşler", "Aristoteles", "Einstein"], answer: 0 },
      { q: "Kırmızı Başlıklı Kız ne taşır?", options: ["Yiyecek sepeti", "Kitap", "Top"], answer: 0 },
      { q: "Alaaddin neye sahiptir?", options: ["Sihirli lamba", "Bisiklet", "Robot"], answer: 0 }] },
  ],
  de: [
    { key: "space", title: "Planeten und Weltall", quiz: [
      { q: "Wie viele Planeten hat unser Sonnensystem?", options: ["7", "8", "9"], answer: 1 },
      { q: "Welcher Planet ist der Sonne am nächsten?", options: ["Erde", "Merkur", "Mars"], answer: 1 },
      { q: "Der rote Planet ist?", options: ["Mars", "Saturn", "Venus"], answer: 0 }] },
    { key: "dinos", title: "Dinosaurier", quiz: [
      { q: "Wann lebten die Dinosaurier?", options: ["Vor 65 Millionen Jahren", "Vor 100 Jahren", "Heute"], answer: 0 },
      { q: "Welcher berühmte Dino fraß Fleisch?", options: ["T. rex", "Pferd", "Kuh"], answer: 0 },
      { q: "Dinosaurier waren?", options: ["Vögel", "Reptilien", "Fische"], answer: 1 }] },
    { key: "math", title: "Spaß-Mathe", quiz: [
      { q: "7 + 6 = ?", options: ["12", "13", "14"], answer: 1 },
      { q: "9 × 3 = ?", options: ["27", "24", "21"], answer: 0 },
      { q: "Die Hälfte von 20 = ?", options: ["5", "10", "15"], answer: 1 }] },
    { key: "art", title: "Kunst und Farben", quiz: [
      { q: "Rot + Blau = ?", options: ["Grün", "Lila", "Gelb"], answer: 1 },
      { q: "Gelb + Blau = ?", options: ["Grün", "Braun", "Rosa"], answer: 0 },
      { q: "Die Grundfarben sind?", options: ["Rot Gelb Blau", "Grün Orange", "Schwarz Weiß"], answer: 0 }] },
    { key: "animals", title: "Tiere", quiz: [
      { q: "Welches Tier ist das größte?", options: ["Elefant", "Blauwal", "Giraffe"], answer: 1 },
      { q: "Welches Tier legt Eier?", options: ["Hund", "Huhn", "Katze"], answer: 1 },
      { q: "Wer ist der König des Dschungels?", options: ["Löwe", "Tiger", "Wolf"], answer: 0 }] },
    { key: "plants", title: "Pflanzen", quiz: [
      { q: "Was brauchen Pflanzen zum Wachsen?", options: ["Schokolade", "Wasser und Sonne", "Milch"], answer: 1 },
      { q: "Wo machen Pflanzen ihr Essen?", options: ["Blätter", "Wurzeln", "Blüten"], answer: 0 },
      { q: "Was geben uns Bäume?", options: ["Sauerstoff", "Sand", "Metall"], answer: 0 }] },
    { key: "how", title: "Wie Dinge funktionieren", quiz: [
      { q: "Was bewegt ein Auto?", options: ["Der Wind", "Der Motor", "Nur die Sonne"], answer: 1 },
      { q: "Strom fließt durch?", options: ["Kabel", "Holz", "Papier"], answer: 0 },
      { q: "Ein Magnet zieht an?", options: ["Eisen", "Glas", "Plastik"], answer: 0 }] },
    { key: "stories", title: "Geschichten und Märchen", quiz: [
      { q: "Wer schrieb Aschenputtel und Schneewittchen?", options: ["Die Brüder Grimm", "Aristoteles", "Einstein"], answer: 0 },
      { q: "Rotkäppchen trägt?", options: ["Einen Korb mit Essen", "Ein Buch", "Einen Ball"], answer: 0 },
      { q: "Aladin besitzt?", options: ["Eine Wunderlampe", "Ein Fahrrad", "Einen Roboter"], answer: 0 }] },
  ],
};

export function getTopics(lang: Lang): Topic[] {
  return CONTENT[lang] ?? MORE_TOPICS[lang] ?? CONTENT.en ?? [];
}

const LANG_NAME: Record<Lang, string> = {
  ar: "العربية", en: "English", fr: "français", es: "español", tr: "Türkçe", de: "Deutsch",
  it: "italiano", ro: "română", ru: "русский", uk: "українська", be: "беларуская", tg: "тоҷикӣ", fa: "فارسی", ko: "한국어", zh: "简体中文", ja: "日本語",
  zgh: "Standard Moroccan Amazigh (Tifinagh script)", kk: "қазақша", mn: "монгол", bg: "български", vi: "Tiếng Việt",
};

export function learnPrompt(lang: Lang, title: string) {
  return `Teach me about "${title}" in a short, fun way (under 150 words), with no emoji, in a style suited to an 8-year-old child. Answer only in ${LANG_NAME[lang]}.`;
}
