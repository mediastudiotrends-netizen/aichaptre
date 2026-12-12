import { MORE_LANGS, NEW_KEYS } from "./i18n-more";
import { ADDED_LANGS } from "./i18n-added";
import { GALLERY_KEYS, SECURITY_KEYS } from "./i18n-security";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type BaseLang = "ar" | "en" | "fr" | "es" | "tr" | "de";
export type Lang =
  | "ar" | "en" | "fr" | "es" | "tr" | "de"
  | "it" | "ro" | "ru" | "uk" | "be" | "tg"
  | "fa" | "ko" | "zh" | "ja"
  | "zgh" | "kk" | "mn" | "bg" | "vi" ;


const dict: Record<BaseLang, Record<string, string>> = {
  ar: {
    app_name: "AI chaptr",
    tagline: "منصة الذكاء الاصطناعي الآمنة للأطفال",
    hero_desc: "دردش مع بنسون القط الذكي، أنشئ صوراً، تعلّم واربح مكافآت رائعة",
    start: "ابدأ الآن", signin: "تسجيل الدخول", signup: "إنشاء حساب", signout: "خروج",
    parent_email: "بريد ولي الأمر", password: "كلمة المرور", child_name: "اسم الطفل", child_age: "عمر الطفل",
    or: "أو", google_signin: "الدخول بحساب جوجل",
    chat: "الدردشة", new_chat: "محادثة جديدة", create_image: "إنشاء صورة", learn: "تعلّم", games: "الألعاب",
    settings: "الإعدادات", rewards: "المكافآت", points: "نقطة",
    minutes_left: "دقيقة متبقية", min: "دقيقة",
    time_up: "انتهى الوقت المسموح لليوم",
    send: "إرسال", type_message: "اكتب رسالتك لبنسون...", listening: "أستمع...", voice: "صوت", upload: "رفع",
    speed: "السرعة", fast: "سريع", balanced: "متوازن", smart: "أذكى",
    theme: "المظهر", light: "فاتح", dark: "داكن", language: "اللغة",
    daily_limit: "الحد اليومي (دقيقة)", parent_settings: "إعدادات ولي الأمر", account: "الحساب",
    describe_image: "صف الصورة التي تريدها...", generate: "أنشئ", generating: "جاري الإنشاء...",
    learn_topic_ask: "ماذا تريد أن تتعلم اليوم؟", quiz: "اختبار",
    correct: "أحسنت، إجابة صحيحة", wrong: "حاول مرة أخرى",
    locked: "مقفل", unlock_at: "افتحه بـ {n} نقطة", play: "العب", dog_nono: "Dog nono",
    home: "الرئيسية", hello: "مرحباً", save: "حفظ", saved: "تم الحفظ", child_safe: "آمن للأطفال · بدون تتبع",
    parent_dashboard: "لوحة ولي الأمر", usage_today: "الاستخدام اليوم", usage_week: "آخر 7 أيام",
    total_points: "مجموع النقاط", unlocked: "الميزات المفتوحة",
    speak: "استمع", stop: "إيقاف", copy: "نسخ", copied: "تم النسخ",
    like: "أعجبني", dislike: "لم يعجبني", thanks_feedback: "شكراً على رأيك",
    auto_speak: "نطق تلقائي لبنسون", voice_selection: "صوت بنسون",
    start_quiz: "ابدأ الاختبار", next_question: "السؤال التالي", finish_quiz: "إنهاء الاختبار",
    score: "نتيجتك", earned_points: "ربحت {n} نقطة",
    timer: "المؤقت", time_control: "لوحة التحكم بالوقت",
    time_control_sub: "راقب وقتك ومكافآتك",
    used_today: "المستخدم اليوم", bonus_time: "وقت إضافي",
    timer_privacy_note: "لا نتتبع طفلك. الوقت يُحسب محلياً لحمايته فقط.",
    continue_playing: "متابعة", close: "إغلاق",
    adventure_over_title: "يا صديقي، انتهت مغامرة اليوم",
    adventure_over_body: "نرجو أن نلتقي غداً يا صديقي",
    draw_benson_famous: "لا تنسَ أن ترسمني لأصبح مشهوراً",
    my_friend: "صديقي",
    back: "رجوع",
    time_remaining: "الوقت المتبقي", choose_time: "اختر مدة اللعب", start_timer: "ابدأ المؤقت",
    pause_timer: "إيقاف مؤقت", resume_timer: "متابعة", reset_timer: "إعادة", new_session: "جلسة جديدة",
    session_done_title: "أحسنت، انتهت الجلسة", session_done_body: "لقد التزمت بالوقت مثل الأبطال، خذ استراحة قصيرة ثم عد إلينا",
    rewards_center: "مركز المكافآت", your_points: "نقاطك", redeem: "استبدل", redeemed: "تم الاستبدال",
    not_enough_points: "تحتاج نقاطاً أكثر", badges: "أوسمتك", earn_more: "اربح نقاطاً أكثر",
    reward_bonus_15: "+15 دقيقة إضافية", reward_bonus_30: "+30 دقيقة إضافية", reward_unlock_dog: "افتح لعبة Dog nono",
    badge_first_points: "أول نقطة", badge_explorer: "مستكشف", badge_star: "نجم اليوم", badge_champion: "بطل المكافآت",
    recent_drawings: "آخر رسوماتي", download_image: "حفظ الصورة في جهازي",
    delete_drawing: "حذف الرسمة", open_drawing: "فتح الرسمة",
    gallery_device_note: "تُحفظ آخر 6 رسومات على هذا الجهاز فقط.",
  },
  en: {
    app_name: "AI chaptr", tagline: "The safe AI platform for kids",
    hero_desc: "Chat with Benson the smart cat, create pictures, learn and earn rewards",
    start: "Start now", signin: "Sign in", signup: "Create account", signout: "Sign out",
    parent_email: "Parent email", password: "Password", child_name: "Child name", child_age: "Child age",
    or: "or", google_signin: "Continue with Google",
    chat: "Chat", new_chat: "New chat", create_image: "Create image", learn: "Learn", games: "Games",
    settings: "Settings", rewards: "Rewards", points: "pts",
    minutes_left: "minutes left", min: "min",
    time_up: "Time's up for today",
    send: "Send", type_message: "Message Benson...", listening: "Listening...", voice: "Voice", upload: "Upload",
    speed: "Speed", fast: "Fast", balanced: "Balanced", smart: "Smartest",
    theme: "Theme", light: "Light", dark: "Dark", language: "Language",
    daily_limit: "Daily limit (min)", parent_settings: "Parent settings", account: "Account",
    describe_image: "Describe the picture you want...", generate: "Create", generating: "Creating...",
    learn_topic_ask: "What do you want to learn today?", quiz: "Quiz",
    correct: "Great, correct answer", wrong: "Try again",
    locked: "Locked", unlock_at: "Unlock at {n} pts", play: "Play", dog_nono: "Dog nono",
    home: "Home", hello: "Hi", save: "Save", saved: "Saved", child_safe: "Kid-safe · No tracking",
    parent_dashboard: "Parent dashboard", usage_today: "Usage today", usage_week: "Last 7 days",
    total_points: "Total points", unlocked: "Unlocked features",
    speak: "Listen", stop: "Stop", copy: "Copy", copied: "Copied",
    like: "Like", dislike: "Dislike", thanks_feedback: "Thanks for the feedback",
    auto_speak: "Auto-speak Benson's replies", voice_selection: "Benson's voice",
    start_quiz: "Start quiz", next_question: "Next question", finish_quiz: "Finish quiz",
    score: "Your score", earned_points: "You earned {n} points",
    timer: "Timer", time_control: "Time control",
    time_control_sub: "Track your time and rewards",
    used_today: "Used today", bonus_time: "Bonus time",
    timer_privacy_note: "We don't track your child. Time is counted locally for safety only.",
    continue_playing: "Continue", close: "Close",
    adventure_over_title: "My friend, today's adventure is over",
    adventure_over_body: "See you tomorrow, my friend",
    draw_benson_famous: "Don't forget to draw me so I become famous",
    my_friend: "friend", back: "Back",
    time_remaining: "Time remaining", choose_time: "Choose your play time", start_timer: "Start timer",
    pause_timer: "Pause", resume_timer: "Resume", reset_timer: "Reset", new_session: "New session",
    session_done_title: "Well done, session finished", session_done_body: "You kept your time like a champion. Take a short break and come back",
    rewards_center: "Rewards center", your_points: "Your points", redeem: "Redeem", redeemed: "Redeemed",
    not_enough_points: "You need more points", badges: "Your badges", earn_more: "Earn more points",
    reward_bonus_15: "+15 bonus minutes", reward_bonus_30: "+30 bonus minutes", reward_unlock_dog: "Unlock Dog nono",
    badge_first_points: "First point", badge_explorer: "Explorer", badge_star: "Star of the day", badge_champion: "Reward champion",
    recent_drawings: "My recent drawings", download_image: "Save image to my device",
    delete_drawing: "Delete drawing", open_drawing: "Open drawing",
    gallery_device_note: "Your latest 6 drawings are saved on this device only.",
  },
  fr: {
    app_name: "AI chaptr", tagline: "La plateforme IA sûre pour enfants", hero_desc: "Discute avec Benson, crée des images, apprends et gagne des récompenses",
    start: "Commencer", signin: "Connexion", signup: "Créer un compte", signout: "Déconnexion",
    parent_email: "Email parent", password: "Mot de passe", child_name: "Prénom", child_age: "Âge",
    or: "ou", google_signin: "Continuer avec Google",
    chat: "Discussion", new_chat: "Nouvelle discussion", create_image: "Créer image", learn: "Apprendre", games: "Jeux",
    settings: "Paramètres", rewards: "Récompenses", points: "pts",
    minutes_left: "min restantes", min: "min",
    time_up: "Temps écoulé",
    send: "Envoyer", type_message: "Écris à Benson...", listening: "J'écoute...", voice: "Voix", upload: "Fichier",
    speed: "Vitesse", fast: "Rapide", balanced: "Équilibré", smart: "Malin",
    theme: "Thème", light: "Clair", dark: "Sombre", language: "Langue",
    daily_limit: "Limite quotidienne", parent_settings: "Paramètres parent", account: "Compte",
    describe_image: "Décris l'image...", generate: "Créer", generating: "Création...",
    learn_topic_ask: "Que veux-tu apprendre ?", quiz: "Quiz",
    correct: "Bravo, bonne réponse", wrong: "Réessaie",
    locked: "Verrouillé", unlock_at: "Débloque à {n} pts", play: "Jouer", dog_nono: "Dog nono",
    home: "Accueil", hello: "Salut", save: "Sauver", saved: "Enregistré", child_safe: "Sûr · Sans traçage",
    parent_dashboard: "Tableau parent", usage_today: "Aujourd'hui", usage_week: "7 derniers jours",
    total_points: "Total points", unlocked: "Débloqué",
    speak: "Écouter", stop: "Stop", copy: "Copier", copied: "Copié",
    like: "J'aime", dislike: "J'aime pas", thanks_feedback: "Merci pour l'avis",
    auto_speak: "Lecture auto de Benson", voice_selection: "Voix de Benson",
    start_quiz: "Commencer le quiz", next_question: "Question suivante", finish_quiz: "Terminer", score: "Ton score", earned_points: "Tu as gagné {n} points",
    timer: "Minuteur", time_control: "Contrôle du temps", time_control_sub: "Suis ton temps et tes récompenses",
    used_today: "Utilisé aujourd'hui", bonus_time: "Temps bonus",
    timer_privacy_note: "Nous ne traçons pas ton enfant. Le temps est compté localement pour sa sécurité.",
    continue_playing: "Continuer", close: "Fermer",
    adventure_over_title: "Mon ami, l'aventure du jour est finie",
    adventure_over_body: "À demain, mon ami",
    draw_benson_famous: "N'oublie pas de me dessiner pour que je devienne célèbre",
    my_friend: "ami", back: "Retour",
    time_remaining: "Temps restant", choose_time: "Choisis ta durée", start_timer: "Démarrer",
    pause_timer: "Pause", resume_timer: "Reprendre", reset_timer: "Réinitialiser", new_session: "Nouvelle session",
    session_done_title: "Bravo, session terminée", session_done_body: "Tu as respecté ton temps comme un champion. Fais une petite pause",
    rewards_center: "Centre de récompenses", your_points: "Tes points", redeem: "Échanger", redeemed: "Échangé",
    not_enough_points: "Il te faut plus de points", badges: "Tes badges", earn_more: "Gagne plus de points",
    reward_bonus_15: "+15 minutes bonus", reward_bonus_30: "+30 minutes bonus", reward_unlock_dog: "Débloquer Dog nono",
    badge_first_points: "Premier point", badge_explorer: "Explorateur", badge_star: "Star du jour", badge_champion: "Champion",
  },
  es: {
    app_name: "AI chaptr", tagline: "La plataforma de IA segura para niños", hero_desc: "Chatea con Benson, crea imágenes, aprende y gana recompensas",
    start: "Empezar", signin: "Iniciar sesión", signup: "Crear cuenta", signout: "Salir",
    parent_email: "Email del padre", password: "Contraseña", child_name: "Nombre", child_age: "Edad",
    or: "o", google_signin: "Continuar con Google",
    chat: "Chat", new_chat: "Nuevo chat", create_image: "Crear imagen", learn: "Aprender", games: "Juegos",
    settings: "Ajustes", rewards: "Premios", points: "pts",
    minutes_left: "min restantes", min: "min",
    time_up: "Tiempo agotado",
    send: "Enviar", type_message: "Habla con Benson...", listening: "Escuchando...", voice: "Voz", upload: "Subir",
    speed: "Velocidad", fast: "Rápido", balanced: "Equilibrado", smart: "Máximo",
    theme: "Tema", light: "Claro", dark: "Oscuro", language: "Idioma",
    daily_limit: "Límite diario", parent_settings: "Ajustes de padres", account: "Cuenta",
    describe_image: "Describe la imagen...", generate: "Crear", generating: "Creando...",
    learn_topic_ask: "¿Qué quieres aprender?", quiz: "Prueba",
    correct: "Correcto, bien hecho", wrong: "Inténtalo de nuevo",
    locked: "Bloqueado", unlock_at: "Desbloquea con {n} pts", play: "Jugar", dog_nono: "Dog nono",
    home: "Inicio", hello: "Hola", save: "Guardar", saved: "Guardado", child_safe: "Seguro · Sin rastreo",
    parent_dashboard: "Panel parental", usage_today: "Uso hoy", usage_week: "Últimos 7 días",
    total_points: "Puntos totales", unlocked: "Desbloqueado",
    speak: "Escuchar", stop: "Parar", copy: "Copiar", copied: "Copiado",
    like: "Me gusta", dislike: "No me gusta", thanks_feedback: "Gracias por tu opinión",
    auto_speak: "Voz automática de Benson", voice_selection: "Voz de Benson",
    start_quiz: "Empezar", next_question: "Siguiente", finish_quiz: "Terminar", score: "Tu puntuación", earned_points: "Ganaste {n} puntos",
    timer: "Temporizador", time_control: "Control de tiempo", time_control_sub: "Sigue tu tiempo y recompensas",
    used_today: "Usado hoy", bonus_time: "Tiempo extra",
    timer_privacy_note: "No rastreamos a tu hijo. El tiempo se cuenta localmente para su seguridad.",
    continue_playing: "Continuar", close: "Cerrar",
    adventure_over_title: "Amigo mío, la aventura de hoy terminó",
    adventure_over_body: "Nos vemos mañana, amigo",
    draw_benson_famous: "No olvides dibujarme para que me haga famoso",
    my_friend: "amigo", back: "Atrás",
    time_remaining: "Tiempo restante", choose_time: "Elige tu tiempo", start_timer: "Iniciar",
    pause_timer: "Pausa", resume_timer: "Continuar", reset_timer: "Reiniciar", new_session: "Nueva sesión",
    session_done_title: "Muy bien, sesión terminada", session_done_body: "Respetaste tu tiempo como un campeón. Descansa un poco y vuelve",
    rewards_center: "Centro de premios", your_points: "Tus puntos", redeem: "Canjear", redeemed: "Canjeado",
    not_enough_points: "Necesitas más puntos", badges: "Tus insignias", earn_more: "Gana más puntos",
    reward_bonus_15: "+15 minutos extra", reward_bonus_30: "+30 minutos extra", reward_unlock_dog: "Desbloquear Dog nono",
    badge_first_points: "Primer punto", badge_explorer: "Explorador", badge_star: "Estrella del día", badge_champion: "Campeón",
  },
  tr: {
    app_name: "AI chaptr", tagline: "Çocuklar için güvenli AI platformu", hero_desc: "Kedi Benson ile sohbet et, resim oluştur, öğren ve ödül kazan",
    start: "Başla", signin: "Giriş", signup: "Hesap oluştur", signout: "Çıkış",
    parent_email: "Veli e-postası", password: "Şifre", child_name: "Çocuk adı", child_age: "Yaş",
    or: "veya", google_signin: "Google ile devam",
    chat: "Sohbet", new_chat: "Yeni sohbet", create_image: "Resim oluştur", learn: "Öğren", games: "Oyunlar",
    settings: "Ayarlar", rewards: "Ödüller", points: "puan",
    minutes_left: "dakika kaldı", min: "dk",
    time_up: "Süre doldu",
    send: "Gönder", type_message: "Benson'a yaz...", listening: "Dinliyorum...", voice: "Ses", upload: "Yükle",
    speed: "Hız", fast: "Hızlı", balanced: "Dengeli", smart: "En akıllı",
    theme: "Tema", light: "Açık", dark: "Koyu", language: "Dil",
    daily_limit: "Günlük limit", parent_settings: "Veli ayarları", account: "Hesap",
    describe_image: "Resmi tarif et...", generate: "Oluştur", generating: "Oluşturuluyor...",
    learn_topic_ask: "Ne öğrenmek istersin?", quiz: "Sınav",
    correct: "Doğru, harika", wrong: "Tekrar dene",
    locked: "Kilitli", unlock_at: "{n} puanla aç", play: "Oyna", dog_nono: "Dog nono",
    home: "Ana sayfa", hello: "Selam", save: "Kaydet", saved: "Kaydedildi", child_safe: "Güvenli · Takipsiz",
    parent_dashboard: "Veli paneli", usage_today: "Bugün", usage_week: "Son 7 gün",
    total_points: "Toplam puan", unlocked: "Açılan",
    speak: "Dinle", stop: "Dur", copy: "Kopyala", copied: "Kopyalandı",
    like: "Beğen", dislike: "Beğenme", thanks_feedback: "Görüşün için teşekkürler",
    auto_speak: "Benson'ı otomatik seslendir", voice_selection: "Benson'ın sesi",
    start_quiz: "Sınavı başlat", next_question: "Sıradaki", finish_quiz: "Bitir", score: "Skorun", earned_points: "{n} puan kazandın",
    timer: "Zamanlayıcı", time_control: "Zaman kontrolü", time_control_sub: "Zamanını ve ödüllerini takip et",
    used_today: "Bugün kullanılan", bonus_time: "Bonus zaman",
    timer_privacy_note: "Çocuğunu takip etmiyoruz. Süre sadece güvenlik için yerel olarak sayılır.",
    continue_playing: "Devam", close: "Kapat",
    adventure_over_title: "Dostum, bugünkü macera bitti",
    adventure_over_body: "Yarın görüşürüz dostum",
    draw_benson_famous: "Beni çizmeyi unutma, ünlü olayım",
    my_friend: "dostum", back: "Geri",
    time_remaining: "Kalan süre", choose_time: "Oyun süreni seç", start_timer: "Başlat",
    pause_timer: "Duraklat", resume_timer: "Devam", reset_timer: "Sıfırla", new_session: "Yeni oturum",
    session_done_title: "Aferin, süre bitti", session_done_body: "Süreni bir şampiyon gibi korudun. Kısa bir mola ver ve geri gel",
    rewards_center: "Ödül merkezi", your_points: "Puanların", redeem: "Kullan", redeemed: "Alındı",
    not_enough_points: "Daha çok puan gerek", badges: "Rozetlerin", earn_more: "Daha çok puan kazan",
    reward_bonus_15: "+15 ek dakika", reward_bonus_30: "+30 ek dakika", reward_unlock_dog: "Dog nono kilidini aç",
    badge_first_points: "İlk puan", badge_explorer: "Kaşif", badge_star: "Günün yıldızı", badge_champion: "Şampiyon",
  },
  de: {
    app_name: "AI chaptr", tagline: "Die sichere KI-Plattform für Kinder", hero_desc: "Chatte mit Kater Benson, erstelle Bilder, lerne und verdiene Belohnungen",
    start: "Starten", signin: "Anmelden", signup: "Konto erstellen", signout: "Abmelden",
    parent_email: "Eltern-E-Mail", password: "Passwort", child_name: "Kindername", child_age: "Alter",
    or: "oder", google_signin: "Mit Google fortfahren",
    chat: "Chat", new_chat: "Neuer Chat", create_image: "Bild erstellen", learn: "Lernen", games: "Spiele",
    settings: "Einstellungen", rewards: "Belohnungen", points: "Pkt",
    minutes_left: "Min. übrig", min: "Min",
    time_up: "Zeit vorbei",
    send: "Senden", type_message: "Schreib an Benson...", listening: "Ich höre...", voice: "Stimme", upload: "Hochladen",
    speed: "Geschwindigkeit", fast: "Schnell", balanced: "Ausgeglichen", smart: "Am schlausten",
    theme: "Design", light: "Hell", dark: "Dunkel", language: "Sprache",
    daily_limit: "Tageslimit", parent_settings: "Eltern-Einstellungen", account: "Konto",
    describe_image: "Beschreibe das Bild...", generate: "Erstellen", generating: "Wird erstellt...",
    learn_topic_ask: "Was möchtest du lernen?", quiz: "Quiz",
    correct: "Richtig, super", wrong: "Versuch's nochmal",
    locked: "Gesperrt", unlock_at: "Bei {n} Pkt.", play: "Spielen", dog_nono: "Dog nono",
    home: "Start", hello: "Hallo", save: "Speichern", saved: "Gespeichert", child_safe: "Kindersicher · Kein Tracking",
    parent_dashboard: "Eltern-Dashboard", usage_today: "Heute", usage_week: "Letzte 7 Tage",
    total_points: "Punkte gesamt", unlocked: "Freigeschaltet",
    speak: "Anhören", stop: "Stop", copy: "Kopieren", copied: "Kopiert",
    like: "Gefällt mir", dislike: "Nicht gut", thanks_feedback: "Danke für dein Feedback",
    auto_speak: "Benson automatisch vorlesen", voice_selection: "Bensons Stimme",
    start_quiz: "Quiz starten", next_question: "Nächste", finish_quiz: "Beenden", score: "Deine Punktzahl", earned_points: "{n} Punkte verdient",
    timer: "Timer", time_control: "Zeitsteuerung", time_control_sub: "Verfolge deine Zeit und Belohnungen",
    used_today: "Heute genutzt", bonus_time: "Bonuszeit",
    timer_privacy_note: "Wir verfolgen dein Kind nicht. Die Zeit wird nur lokal zum Schutz gezählt.",
    continue_playing: "Weiter", close: "Schließen",
    adventure_over_title: "Mein Freund, das Abenteuer heute ist vorbei",
    adventure_over_body: "Bis morgen, mein Freund",
    draw_benson_famous: "Vergiss nicht, mich zu zeichnen, damit ich berühmt werde",
    my_friend: "Freund", back: "Zurück",
    time_remaining: "Verbleibende Zeit", choose_time: "Wähle deine Spielzeit", start_timer: "Starten",
    pause_timer: "Pause", resume_timer: "Weiter", reset_timer: "Zurücksetzen", new_session: "Neue Sitzung",
    session_done_title: "Super, Sitzung beendet", session_done_body: "Du hast deine Zeit wie ein Held eingehalten. Mach eine kurze Pause",
    rewards_center: "Belohnungscenter", your_points: "Deine Punkte", redeem: "Einlösen", redeemed: "Eingelöst",
    not_enough_points: "Du brauchst mehr Punkte", badges: "Deine Abzeichen", earn_more: "Verdiene mehr Punkte",
    reward_bonus_15: "+15 Bonusminuten", reward_bonus_30: "+30 Bonusminuten", reward_unlock_dog: "Dog nono freischalten",
    badge_first_points: "Erster Punkt", badge_explorer: "Entdecker", badge_star: "Star des Tages", badge_champion: "Champion",
  },
};

// Additional keys added later (merged into the base dictionaries above).
const extra: Record<BaseLang, Record<string, string>> = {
  ar: {
    parent_lock_title: "منطقة ولي الأمر", parent_lock_sub: "أدخل رمز PIN لعرض لوحة التحكم",
    set_pin_title: "أنشئ رمز PIN", set_pin_sub: "اختر 4 أرقام يعرفها ولي الأمر فقط",
    pin: "رمز PIN", unlock: "فتح", wrong_pin: "رمز غير صحيح", lock_again: "قفل اللوحة",
    pin_saved: "تم حفظ الرمز", pin_local_note: "الرمز يُحفظ على هذا الجهاز فقط ولا يُرسل لأي خادم.",
    stop_alarm: "إيقاف المنبه", alarm_ringing: "المنبه يرن",
  },
  en: {
    parent_lock_title: "Parent area", parent_lock_sub: "Enter your PIN to open the dashboard",
    set_pin_title: "Create a PIN", set_pin_sub: "Pick 4 digits only the parent knows",
    pin: "PIN", unlock: "Unlock", wrong_pin: "Wrong PIN", lock_again: "Lock dashboard",
    pin_saved: "PIN saved", pin_local_note: "The PIN is stored on this device only and never sent to a server.",
    stop_alarm: "Stop alarm", alarm_ringing: "Alarm ringing",
  },
  fr: {
    parent_lock_title: "Espace parent", parent_lock_sub: "Entrez votre code PIN",
    set_pin_title: "Créer un code PIN", set_pin_sub: "Choisissez 4 chiffres",
    pin: "Code PIN", unlock: "Ouvrir", wrong_pin: "Code incorrect", lock_again: "Verrouiller",
    pin_saved: "Code enregistré", pin_local_note: "Le code est stocké uniquement sur cet appareil.",
    stop_alarm: "Arrêter l'alarme", alarm_ringing: "Alarme active",
  },
  es: {
    parent_lock_title: "Zona de padres", parent_lock_sub: "Introduce tu PIN",
    set_pin_title: "Crea un PIN", set_pin_sub: "Elige 4 dígitos",
    pin: "PIN", unlock: "Abrir", wrong_pin: "PIN incorrecto", lock_again: "Bloquear",
    pin_saved: "PIN guardado", pin_local_note: "El PIN se guarda solo en este dispositivo.",
    stop_alarm: "Parar alarma", alarm_ringing: "Alarma sonando",
  },
  tr: {
    parent_lock_title: "Veli alanı", parent_lock_sub: "PIN kodunu gir",
    set_pin_title: "PIN oluştur", set_pin_sub: "4 rakam seç",
    pin: "PIN", unlock: "Aç", wrong_pin: "Yanlış PIN", lock_again: "Kilitle",
    pin_saved: "PIN kaydedildi", pin_local_note: "PIN yalnızca bu cihazda saklanır.",
    stop_alarm: "Alarmı durdur", alarm_ringing: "Alarm çalıyor",
  },
  de: {
    parent_lock_title: "Elternbereich", parent_lock_sub: "PIN eingeben",
    set_pin_title: "PIN erstellen", set_pin_sub: "Wähle 4 Ziffern",
    pin: "PIN", unlock: "Öffnen", wrong_pin: "Falsche PIN", lock_again: "Sperren",
    pin_saved: "PIN gespeichert", pin_local_note: "Die PIN wird nur auf diesem Gerät gespeichert.",
    stop_alarm: "Alarm stoppen", alarm_ringing: "Alarm läutet",
  },
};
for (const k of Object.keys(extra) as BaseLang[]) Object.assign(dict[k], extra[k]);

// Keys added with the timer / games / image-safety update.
const extra2: Record<BaseLang, Record<string, string>> = {
  ar: {
    taaban: "تعبان", game_over: "انتهت اللعبة", restart: "العب مرة أخرى", best: "أفضل نتيجة",
    custom_time: "مدة مخصصة", apply_and_start: "حفظ وبدء العد", limit_started: "بدأ العد التنازلي",
    unlocked_now: "تم الفتح، استمتع", need_points: "تحتاج {n} نقطة",
    image_soft_reject: "يا صديقي، بدلاً من أن تطلب هذا، يمكنك أن تطلب صورة جميلة مثل قطة تلعب بالكرة أو قوس قزح فوق البحر",
    session_running: "جلسة تعمل الآن",
  },
  en: {
    taaban: "Taaban", game_over: "Game over", restart: "Play again", best: "Best",
    custom_time: "Custom length", apply_and_start: "Save and start", limit_started: "Countdown started",
    unlocked_now: "Unlocked, have fun", need_points: "You need {n} points",
    image_soft_reject: "My friend, instead of that, you can ask for a lovely picture — like a kitten playing with a ball or a rainbow over the sea",
    session_running: "A session is running",
  },
  fr: {
    taaban: "Taaban", game_over: "Partie terminée", restart: "Rejouer", best: "Meilleur score",
    custom_time: "Durée libre", apply_and_start: "Enregistrer et démarrer", limit_started: "Compte à rebours lancé",
    unlocked_now: "Débloqué, amuse-toi", need_points: "Il te faut {n} points",
    image_soft_reject: "Mon ami, demande plutôt une jolie image — un chaton qui joue au ballon ou un arc-en-ciel sur la mer",
    session_running: "Une session est en cours",
  },
  es: {
    taaban: "Taaban", game_over: "Fin del juego", restart: "Jugar otra vez", best: "Mejor",
    custom_time: "Duración libre", apply_and_start: "Guardar e iniciar", limit_started: "Cuenta atrás iniciada",
    unlocked_now: "Desbloqueado, disfruta", need_points: "Necesitas {n} puntos",
    image_soft_reject: "Amigo, mejor pide una imagen bonita — un gatito jugando con una pelota o un arcoíris sobre el mar",
    session_running: "Hay una sesión en curso",
  },
  tr: {
    taaban: "Taaban", game_over: "Oyun bitti", restart: "Tekrar oyna", best: "En iyi",
    custom_time: "Özel süre", apply_and_start: "Kaydet ve başlat", limit_started: "Geri sayım başladı",
    unlocked_now: "Açıldı, iyi eğlenceler", need_points: "{n} puana ihtiyacın var",
    image_soft_reject: "Dostum, bunun yerine güzel bir resim iste — topla oynayan bir kedi ya da deniz üstünde gökkuşağı",
    session_running: "Bir oturum çalışıyor",
  },
  de: {
    taaban: "Taaban", game_over: "Spiel vorbei", restart: "Nochmal spielen", best: "Bestwert",
    custom_time: "Eigene Dauer", apply_and_start: "Speichern und starten", limit_started: "Countdown gestartet",
    unlocked_now: "Freigeschaltet, viel Spaß", need_points: "Du brauchst {n} Punkte",
    image_soft_reject: "Mein Freund, wünsch dir lieber ein schönes Bild — ein Kätzchen mit einem Ball oder ein Regenbogen über dem Meer",
    session_running: "Eine Sitzung läuft",
  },
};
for (const k of Object.keys(extra2) as BaseLang[]) Object.assign(dict[k], extra2[k]);

// Keys added with the full-UI translation pass.
const extra3: Record<BaseLang, Record<string, string>> = {
  ar: {
    legal_max_note: "حد أقصى 90 دقيقة", bonus_30_min: "+30 دقيقة",
    img_sug_1: "قطة صغيرة تبتسم", img_sug_2: "بطة صفراء في الماء", img_sug_3: "بالون أحمر كبير", img_sug_4: "شمس سعيدة وسحابة",
    image_retry_note: "يا صديقي، جرّب فكرة جميلة أخرى وسأرسمها لك.",
    image_error_note: "يا صديقي، حدث شيء بسيط. جرّب مرة أخرى بعد قليل.",
    not_found_text: "بنسون لم يجد هذه الصفحة", error_title: "حدث خطأ", try_again: "حاول مرة أخرى",
    default_child: "صديقي", what_is_this_image: "ما هذه الصورة؟",
    sent_file: "أرسلت ملفاً اسمه {name}", file_read_error: "لم أستطع قراءة الملف، جرّب ملفاً آخر",
  },
  en: {
    legal_max_note: "Maximum 90 minutes", bonus_30_min: "+30 min",
    img_sug_1: "a smiling little cat", img_sug_2: "a yellow duck in the water", img_sug_3: "a big red balloon", img_sug_4: "a happy sun and a cloud",
    image_retry_note: "My friend, try another lovely idea and I will draw it for you.",
    image_error_note: "My friend, something small went wrong. Please try again in a moment.",
    not_found_text: "Benson could not find this page", error_title: "Something went wrong", try_again: "Try again",
    default_child: "friend", what_is_this_image: "What is in this picture?",
    sent_file: "I sent a file called {name}", file_read_error: "I could not read the file, try another one",
  },
  fr: {
    legal_max_note: "Maximum 90 minutes", bonus_30_min: "+30 min",
    img_sug_1: "un petit chat qui sourit", img_sug_2: "un canard jaune dans l'eau", img_sug_3: "un grand ballon rouge", img_sug_4: "un soleil joyeux et un nuage",
    image_retry_note: "Mon ami, essaie une autre jolie idée et je la dessinerai.",
    image_error_note: "Mon ami, un petit souci. Réessaie dans un instant.",
    not_found_text: "Benson n'a pas trouvé cette page", error_title: "Une erreur est survenue", try_again: "Réessayer",
    default_child: "ami", what_is_this_image: "Qu'y a-t-il sur cette image ?",
    sent_file: "J'ai envoyé un fichier nommé {name}", file_read_error: "Je n'ai pas pu lire le fichier, essaie un autre",
  },
  es: {
    legal_max_note: "Máximo 90 minutos", bonus_30_min: "+30 min",
    img_sug_1: "un gatito sonriendo", img_sug_2: "un pato amarillo en el agua", img_sug_3: "un globo rojo grande", img_sug_4: "un sol feliz y una nube",
    image_retry_note: "Amigo, prueba otra idea bonita y la dibujaré.",
    image_error_note: "Amigo, algo pequeño falló. Inténtalo otra vez en un momento.",
    not_found_text: "Benson no encontró esta página", error_title: "Ocurrió un error", try_again: "Intentar de nuevo",
    default_child: "amigo", what_is_this_image: "¿Qué hay en esta imagen?",
    sent_file: "Envié un archivo llamado {name}", file_read_error: "No pude leer el archivo, prueba con otro",
  },
  tr: {
    legal_max_note: "En fazla 90 dakika", bonus_30_min: "+30 dk",
    img_sug_1: "gülümseyen küçük bir kedi", img_sug_2: "suda sarı bir ördek", img_sug_3: "büyük kırmızı bir balon", img_sug_4: "mutlu bir güneş ve bulut",
    image_retry_note: "Dostum, başka güzel bir fikir dene, senin için çizeyim.",
    image_error_note: "Dostum, küçük bir sorun oldu. Birazdan tekrar dene.",
    not_found_text: "Benson bu sayfayı bulamadı", error_title: "Bir hata oluştu", try_again: "Tekrar dene",
    default_child: "dostum", what_is_this_image: "Bu resimde ne var?",
    sent_file: "{name} adlı bir dosya gönderdim", file_read_error: "Dosyayı okuyamadım, başka bir tane dene",
  },
  de: {
    legal_max_note: "Maximal 90 Minuten", bonus_30_min: "+30 Min",
    img_sug_1: "eine lächelnde kleine Katze", img_sug_2: "eine gelbe Ente im Wasser", img_sug_3: "ein großer roter Luftballon", img_sug_4: "eine fröhliche Sonne und eine Wolke",
    image_retry_note: "Mein Freund, versuch eine andere schöne Idee, ich male sie dir.",
    image_error_note: "Mein Freund, etwas Kleines ging schief. Versuch es gleich noch einmal.",
    not_found_text: "Benson hat diese Seite nicht gefunden", error_title: "Ein Fehler ist aufgetreten", try_again: "Erneut versuchen",
    default_child: "Freund", what_is_this_image: "Was ist auf diesem Bild?",
    sent_file: "Ich habe eine Datei namens {name} gesendet", file_read_error: "Ich konnte die Datei nicht lesen, probiere eine andere",
  },
};
for (const k of Object.keys(extra3) as BaseLang[]) Object.assign(dict[k], extra3[k]);

for (const k of Object.keys(NEW_KEYS) as BaseLang[]) Object.assign(dict[k], NEW_KEYS[k]);
const all: Record<string, Record<string, string>> = { ...dict, ...MORE_LANGS, ...ADDED_LANGS };
for (const code of Object.keys(all) as Lang[]) Object.assign(all[code], SECURITY_KEYS[code] ?? {}, GALLERY_KEYS[code] ?? {});
export const RTL_LANGS: Lang[] = ["ar", "fa"];

// Translate outside React (error/404 screens rendered above the provider).
export function tStatic(key: string): string {
  const stored = (typeof window !== "undefined" ? localStorage.getItem("aic_lang") : null) as Lang | null;
  const l: Lang = stored && all[stored] ? stored : "ar";
  return all[l][key] ?? all.en[key] ?? key;
}



type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string, v?: Record<string, string | number>) => string; dir: "rtl" | "ltr" };
const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  // Read stored language after mount to avoid SSR/CSR hydration mismatch.
  useEffect(() => {
    const stored = typeof window !== "undefined" ? (localStorage.getItem("aic_lang") as Lang | null) : null;
    if (stored && all[stored] && stored !== lang) setLangState(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("aic_lang", l);
  };
  const dir: "rtl" | "ltr" = RTL_LANGS.includes(lang) ? "rtl" : "ltr";
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  const t = (k: string, v?: Record<string, string | number>) => {
    let s = all[lang]?.[k] ?? all.en[k] ?? k;
    if (v) for (const [key, val] of Object.entries(v)) s = s.replace(`{${key}}`, String(val));
    return s;
  };
  return <I18nCtx.Provider value={{ lang, setLang, t, dir }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => {
  const c = useContext(I18nCtx);
  if (!c) throw new Error("useI18n must be inside I18nProvider");
  return c;
};

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "tr", label: "Türkçe" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "ro", label: "Română" },
  { code: "ru", label: "Русский" },
  { code: "uk", label: "Українська" },
  { code: "be", label: "Беларуская" },
  { code: "tg", label: "Тоҷикӣ" },
  { code: "fa", label: "فارسی" },
  { code: "ko", label: "한국어" },
  { code: "zh", label: "中文" },
  { code: "ja", label: "日本語" },
  { code: "zgh", label: "ⵜⴰⵎⴰⵣⵉⵖⵜ" },
  { code: "kk", label: "Қазақша" },
  { code: "mn", label: "Монгол" },
  { code: "bg", label: "Български" },
  { code: "vi", label: "Tiếng Việt" },
];
