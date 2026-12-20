// Pure, dependency-free content generators.
//
// These power CreatorFlow AI's demo mode: no API key, no network, no cost.
// They are intentionally template-based and honest — they help a creator phrase
// a real video well, they do not invent facts about the topic. When an AI
// provider is configured (see ai.js), its output replaces these templates.

export const LANGUAGES = ["en", "fr", "ar", "darija"];
export const TITLE_STYLES = ["curiosity", "howto", "list", "story", "bold", "question"];
export const CATEGORIES = [
  "entertainment", "education", "tech", "cooking", "fitness",
  "business", "comedy", "music", "sports", "travel",
];
export const FORMATS = ["shorts", "long", "podcast", "interview"];
export const STATUSES = ["idea", "scripting", "filming", "editing", "scheduled", "published"];

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const clean = (s) => String(s ?? "").trim().replace(/\s+/g, " ");
export const clampCount = (n, fallback = 8, max = 20) => {
  const v = Number.parseInt(n, 10);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(1, v));
};

// Small deterministic hash so the same input gives a stable, varied ordering.
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}
function rotate(arr, seed) {
  if (!arr.length) return arr;
  const k = seed % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}
function pick(list, count, seed) {
  const out = [];
  const pool = rotate(list, seed);
  for (let i = 0; out.length < count && i < pool.length * 2; i++) {
    const item = pool[i % pool.length];
    if (!out.includes(item)) out.push(item);
  }
  return out;
}

// ---------------------------------------------------------------- titles
const TITLE_TEMPLATES = {
  en: {
    curiosity: [
      "The Untold Story Behind {t}",
      "What Nobody Tells You About {t}",
      "I Looked Into {t} — Here's What I Found",
      "Why Everyone Is Suddenly Talking About {t}",
      "The Detail in {t} Most People Missed",
      "{t}: The Part of the Story You Haven't Heard",
    ],
    howto: [
      "How to Understand {t} in 10 Minutes",
      "{t} Explained Simply (Beginner Friendly)",
      "How {t} Actually Works",
      "A Practical Guide to {t}",
      "Start Here: {t} Without the Confusion",
      "How to Get Better at {t}, Step by Step",
    ],
    list: [
      "7 Things You Didn't Know About {t}",
      "5 Moments That Changed {t} Forever",
      "Top 10 {t} Moments, Ranked",
      "6 Mistakes People Make With {t}",
      "8 Facts About {t} That Surprised Me",
      "The 5 Best Examples of {t}",
    ],
    story: [
      "How {t} Changed Everything",
      "The Rise, Fall and Comeback of {t}",
      "From Zero to Famous: The {t} Story",
      "The Night {t} Became a Legend",
      "Before the Fame: The Early Days of {t}",
      "What Really Happened With {t}",
    ],
    bold: [
      "{t} Is Bigger Than You Think",
      "Stop Underestimating {t}",
      "This Is Why {t} Matters",
      "{t} Deserves More Respect",
      "The Case for {t}",
      "Nobody Is Doing {t} Like This",
    ],
    question: [
      "Is {t} Actually Worth the Hype?",
      "What Happened to {t}?",
      "Can {t} Make a Comeback?",
      "Why Did {t} Disappear?",
      "Who Really Created {t}?",
      "Is This the End of {t}?",
    ],
  },
  fr: {
    curiosity: [
      "L'histoire méconnue derrière {t}",
      "Ce que personne ne vous dit sur {t}",
      "J'ai enquêté sur {t} : voici ce que j'ai trouvé",
      "Pourquoi tout le monde parle soudain de {t}",
      "Le détail de {t} que presque tout le monde a manqué",
      "{t} : la partie de l'histoire que vous n'avez pas entendue",
    ],
    howto: [
      "Comprendre {t} en 10 minutes",
      "{t} expliqué simplement (débutants bienvenus)",
      "Comment {t} fonctionne vraiment",
      "Guide pratique : {t}",
      "Commencez ici : {t} sans confusion",
      "Progresser en {t}, étape par étape",
    ],
    list: [
      "7 choses que vous ignoriez sur {t}",
      "5 moments qui ont changé {t} pour toujours",
      "Top 10 des moments {t}, classés",
      "6 erreurs fréquentes avec {t}",
      "8 faits surprenants sur {t}",
      "Les 5 meilleurs exemples de {t}",
    ],
    story: [
      "Comment {t} a tout changé",
      "Ascension, chute et retour de {t}",
      "De zéro à la célébrité : l'histoire de {t}",
      "La nuit où {t} est devenu une légende",
      "Avant la célébrité : les débuts de {t}",
      "Ce qui s'est vraiment passé avec {t}",
    ],
    bold: [
      "{t} est plus grand que vous ne le pensez",
      "Arrêtez de sous-estimer {t}",
      "Voici pourquoi {t} compte",
      "{t} mérite plus de respect",
      "Plaidoyer pour {t}",
      "Personne ne fait {t} comme ça",
    ],
    question: [
      "{t} vaut-il vraiment tout ce bruit ?",
      "Qu'est-il arrivé à {t} ?",
      "{t} peut-il revenir ?",
      "Pourquoi {t} a-t-il disparu ?",
      "Qui a vraiment créé {t} ?",
      "Est-ce la fin de {t} ?",
    ],
  },
  ar: {
    curiosity: [
      "القصة التي لم تُروَ عن {t}",
      "ما لا يخبرك به أحد عن {t}",
      "بحثت في موضوع {t} وهذا ما وجدته",
      "لماذا يتحدث الجميع فجأة عن {t}؟",
      "التفصيل الذي فات معظم الناس في {t}",
      "{t}: الجزء الذي لم تسمعه من القصة",
    ],
    howto: [
      "كيف تفهم {t} في 10 دقائق",
      "شرح {t} ببساطة (مناسب للمبتدئين)",
      "كيف يعمل {t} فعلاً؟",
      "دليل عملي حول {t}",
      "ابدأ من هنا: {t} بدون تعقيد",
      "كيف تتطور في {t} خطوة بخطوة",
    ],
    list: [
      "7 أشياء لم تكن تعرفها عن {t}",
      "5 لحظات غيّرت {t} إلى الأبد",
      "أفضل 10 لحظات في {t} بالترتيب",
      "6 أخطاء يقع فيها الناس مع {t}",
      "8 حقائق فاجأتني عن {t}",
      "أفضل 5 أمثلة على {t}",
    ],
    story: [
      "كيف غيّر {t} كل شيء",
      "صعود وسقوط وعودة {t}",
      "من الصفر إلى الشهرة: قصة {t}",
      "الليلة التي أصبح فيها {t} أسطورة",
      "قبل الشهرة: بدايات {t}",
      "ما الذي حدث فعلاً مع {t}؟",
    ],
    bold: [
      "{t} أكبر مما تظن",
      "توقف عن التقليل من {t}",
      "لهذا السبب يهمّ {t}",
      "{t} يستحق احتراماً أكبر",
      "دفاعاً عن {t}",
      "لا أحد يقدّم {t} بهذه الطريقة",
    ],
    question: [
      "هل يستحق {t} كل هذه الضجة؟",
      "ماذا حدث لـ{t}؟",
      "هل يمكن أن يعود {t}؟",
      "لماذا اختفى {t}؟",
      "من صنع {t} فعلاً؟",
      "هل هذه نهاية {t}؟",
    ],
  },
  darija: {
    curiosity: [
      "القصة لي ما تعاوداتش على {t}",
      "شنو ما كيقول ليك حتى واحد على {t}",
      "قلّبت على {t} وهادي هي النتيجة",
      "علاش كلشي كيهضر فجأة على {t}؟",
      "التفصيل لي فات بزاف ديال الناس في {t}",
      "{t}: الجزء لي ما سمعتيش من القصة",
    ],
    howto: [
      "كيفاش تفهم {t} في 10 دقايق",
      "شرح {t} ببساطة (للمبتدئين)",
      "كيفاش كيخدم {t} بالصح؟",
      "دليل عملي على {t}",
      "بدا من هنا: {t} بلا تعقيد",
      "كيفاش تطوّر في {t} خطوة بخطوة",
    ],
    list: [
      "7 حوايج ما كنتيش عارفهم على {t}",
      "5 لحظات بدّلو {t} للأبد",
      "أحسن 10 لحظات في {t} بالترتيب",
      "6 أخطاء كيديروهم الناس مع {t}",
      "8 حقائق فاجؤوني على {t}",
      "أحسن 5 أمثلة على {t}",
    ],
    story: [
      "كيفاش {t} بدّل كلشي",
      "الصعود والسقوط والرجوع ديال {t}",
      "من الصفر للشهرة: قصة {t}",
      "الليلة لي ولّى فيها {t} أسطورة",
      "قبل الشهرة: البدايات ديال {t}",
      "شنو وقع بالصح مع {t}؟",
    ],
    bold: [
      "{t} أكبر ملي كتظن",
      "حبّس ما تقلّلش من {t}",
      "هادشي علاش {t} مهم",
      "{t} كيستاهل احترام أكثر",
      "دفاعاً على {t}",
      "حتى واحد ما كيدير {t} بحال هكا",
    ],
    question: [
      "واش {t} كيستاهل هاد الضجة كاملة؟",
      "شنو وقع لـ{t}؟",
      "واش يقدر يرجع {t}؟",
      "علاش اختفى {t}؟",
      "شكون صايب {t} بالصح؟",
      "واش هادي هي النهاية ديال {t}؟",
    ],
  },
};

export function generateTitles({ topic, language = "en", style = "curiosity", count = 8 } = {}) {
  const t = clean(topic);
  const lang = LANGUAGES.includes(language) ? language : "en";
  const styles = style === "mixed" ? TITLE_STYLES : [TITLE_STYLES.includes(style) ? style : "curiosity"];
  const pool = styles.flatMap((s) => TITLE_TEMPLATES[lang][s].map((tpl) => tpl.replaceAll("{t}", t)));
  return pick([...new Set(pool)], clampCount(count, 8), hash(`${t}|${lang}|${style}`));
}

// ------------------------------------------------------- description/tags
const CATEGORY_TAGS = {
  entertainment: ["entertainment", "celebrity", "viral", "trending", "shorts"],
  education: ["education", "learn", "explained", "tutorial", "facts"],
  tech: ["tech", "technology", "ai", "gadgets", "review"],
  cooking: ["cooking", "recipe", "food", "chef", "easyrecipe"],
  fitness: ["fitness", "workout", "health", "training", "gym"],
  business: ["business", "entrepreneur", "marketing", "money", "startup"],
  comedy: ["comedy", "funny", "humor", "skit", "viral"],
  music: ["music", "song", "artist", "live", "cover"],
  sports: ["sports", "football", "match", "athlete", "highlights"],
  travel: ["travel", "vlog", "destination", "adventure", "tourism"],
};
const DESC_TEXT = {
  en: {
    hook: (t) => `In this video, we dive into ${t} — the story, the key moments, and what it means for you.`,
    body: "Watch until the end for the part most people miss, then tell us in the comments what you think.",
    cta: "👍 Like if this helped • 🔔 Subscribe for more • 💬 Comment your take below",
    chapters: "Chapters:\n00:00 Intro\n00:30 The story\n02:00 Key moments\n04:00 What it means\n05:30 Final thoughts",
  },
  fr: {
    hook: (t) => `Dans cette vidéo, on explore ${t} : l'histoire, les moments clés et ce que ça change pour vous.`,
    body: "Regardez jusqu'à la fin pour la partie que la plupart des gens manquent, puis dites-nous en commentaire ce que vous en pensez.",
    cta: "👍 Likez si ça vous a aidé • 🔔 Abonnez-vous • 💬 Donnez votre avis en commentaire",
    chapters: "Chapitres :\n00:00 Intro\n00:30 L'histoire\n02:00 Moments clés\n04:00 Ce que ça change\n05:30 Conclusion",
  },
  ar: {
    hook: (t) => `في هذا الفيديو نتعمق في ${t}: القصة واللحظات الأساسية وما يعنيه ذلك لك.`,
    body: "شاهد حتى النهاية لتصل إلى الجزء الذي يفوته معظم الناس، ثم أخبرنا برأيك في التعليقات.",
    cta: "👍 أعجبني إن أفادك • 🔔 اشترك للمزيد • 💬 شاركنا رأيك في التعليقات",
    chapters: "الفصول:\n00:00 مقدمة\n00:30 القصة\n02:00 اللحظات الأساسية\n04:00 ماذا يعني ذلك\n05:30 الخلاصة",
  },
  darija: {
    hook: (t) => `في هاد الفيديو غادي نتعمقو في ${t}: القصة واللحظات المهمة وشنو كيعني هادشي ليك.`,
    body: "تفرّج حتى للآخر باش توصل للجزء لي كيضيّعوه بزاف ديال الناس، وقول لينا رأيك في التعليقات.",
    cta: "👍 دير لايك إلا عجبك • 🔔 اشترك للمزيد • 💬 خلّي رأيك في التعليقات",
    chapters: "الفصول:\n00:00 مقدمة\n00:30 القصة\n02:00 اللحظات المهمة\n04:00 شنو كيعني هادشي\n05:30 الخلاصة",
  },
};

export function slugTag(s) {
  return clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

export function generateDescription({ topic, language = "en", category = "entertainment", keywords = "", format = "long" } = {}) {
  const t = clean(topic);
  const lang = LANGUAGES.includes(language) ? language : "en";
  const cat = CATEGORIES.includes(category) ? category : "entertainment";
  const extra = clean(keywords).split(/[,\n]/).map((k) => k.trim()).filter(Boolean);
  const keywordList = [...new Set([t, ...extra, cat])].slice(0, 10);
  const hashtags = [...new Set([
    slugTag(t), ...extra.map(slugTag), ...CATEGORY_TAGS[cat],
    ...(format === "shorts" ? ["shorts", "youtubeshorts"] : []),
  ].filter(Boolean))].slice(0, 12).map((h) => `#${h}`);
  const d = DESC_TEXT[lang];
  const lines = [d.hook(t), "", d.body, ""];
  if (format !== "shorts") lines.push(d.chapters, "");
  lines.push(d.cta, "", hashtags.join(" "));
  return { description: lines.join("\n"), hashtags, keywords: keywordList };
}

// ------------------------------------------------------------------ ideas
const IDEA_TEMPLATES = {
  en: {
    shorts: [
      ["The 30-second story of {n}", "Wait for the last 3 seconds…"],
      ["One fact about {n} that sounds fake", "This sounds made up. It isn't."],
      ["{n}: then vs now", "Same person. Completely different era."],
      ["The moment that changed {n} forever", "Everything turned on this one moment."],
      ["Rating {n} moments until I find a 10/10", "Day one of rating {n} until perfection."],
      ["What {n} looked like before fame", "Before the fame, there was this."],
      ["The quote from {n} everyone forgot", "He said it years ago. Nobody listened."],
      ["3 seconds that made {n} go viral", "Three seconds. Millions of views."],
    ],
    long: [
      ["The complete story of {n} (documentary style)", "To understand {n}, start before the fame."],
      ["{n}: rise, fall and comeback", "Every comeback has a lowest point."],
      ["I investigated {n} for 7 days", "I spent a week digging into {n}."],
      ["The business behind {n}", "The money tells a different story."],
      ["{n} explained: a beginner's masterclass", "Everything you need, in one video."],
      ["What happened to {n}?", "One question, a decade of answers."],
    ],
    podcast: [
      ["Talking {n} with someone who was there", "You were in the room. What really happened?"],
      ["The {n} debate: two sides, one table", "We disagree about {n}. Let's settle it."],
      ["Lessons from {n} for creators", "What can a creator steal from {n}?"],
      ["{n} in 2026: where does it go next?", "The next chapter starts now."],
    ],
    interview: [
      ["Asking a {n} expert the questions fans actually have", "Fans ask this every day. Today we answer."],
      ["The interview {n} never gave", "These are the questions nobody asked."],
      ["From fan to insider: a {n} conversation", "How does it look from the inside?"],
      ["{n}: the untold chapter, in their words", "In their own words, finally."],
    ],
  },
  fr: {
    shorts: [
      ["L'histoire de {n} en 30 secondes", "Attendez les 3 dernières secondes…"],
      ["Un fait sur {n} qui semble faux", "Ça semble inventé. Ça ne l'est pas."],
      ["{n} : avant / après", "Même personne. Époque complètement différente."],
      ["Le moment qui a changé {n} pour toujours", "Tout a basculé sur ce moment."],
      ["Je note les moments {n} jusqu'au 10/10", "Jour 1 : je note {n} jusqu'à la perfection."],
      ["{n} avant la célébrité", "Avant la célébrité, il y avait ça."],
      ["La citation de {n} que tout le monde a oubliée", "Il l'a dit il y a des années. Personne n'écoutait."],
      ["3 secondes qui ont rendu {n} viral", "Trois secondes. Des millions de vues."],
    ],
    long: [
      ["L'histoire complète de {n} (format documentaire)", "Pour comprendre {n}, commencez avant la célébrité."],
      ["{n} : ascension, chute et retour", "Chaque retour a son point le plus bas."],
      ["J'ai enquêté sur {n} pendant 7 jours", "Une semaine à fouiller {n}."],
      ["Le business derrière {n}", "L'argent raconte une autre histoire."],
      ["{n} expliqué : masterclass pour débutants", "Tout ce qu'il faut, en une vidéo."],
      ["Qu'est-il arrivé à {n} ?", "Une question, dix ans de réponses."],
    ],
    podcast: [
      ["Parler de {n} avec quelqu'un qui y était", "Vous étiez là. Que s'est-il vraiment passé ?"],
      ["Le débat {n} : deux camps, une table", "On n'est pas d'accord sur {n}. Réglons ça."],
      ["Les leçons de {n} pour les créateurs", "Que peut voler un créateur à {n} ?"],
      ["{n} en 2026 : la suite ?", "Le prochain chapitre commence maintenant."],
    ],
    interview: [
      ["Les vraies questions des fans sur {n}", "Les fans demandent ça chaque jour. On répond."],
      ["L'interview que {n} n'a jamais donnée", "Voici les questions que personne n'a posées."],
      ["De fan à insider : conversation {n}", "Comment ça se voit de l'intérieur ?"],
      ["{n} : le chapitre inédit, avec leurs mots", "Avec leurs mots, enfin."],
    ],
  },
  ar: {
    shorts: [
      ["قصة {n} في 30 ثانية", "انتظر آخر 3 ثوانٍ…"],
      ["حقيقة عن {n} تبدو غير حقيقية", "يبدو هذا مختلقاً. لكنه ليس كذلك."],
      ["{n}: قبل وبعد", "نفس الشخص. عصر مختلف تماماً."],
      ["اللحظة التي غيّرت {n} إلى الأبد", "كل شيء تغيّر في هذه اللحظة."],
      ["أقيّم لحظات {n} حتى أجد 10/10", "اليوم الأول من تقييم {n}."],
      ["كيف كان {n} قبل الشهرة", "قبل الشهرة، كان هناك هذا."],
      ["العبارة التي نسيها الجميع من {n}", "قالها قبل سنوات. لم يستمع أحد."],
      ["3 ثوانٍ جعلت {n} ينتشر", "ثلاث ثوانٍ. ملايين المشاهدات."],
    ],
    long: [
      ["القصة الكاملة لـ{n} (بأسلوب وثائقي)", "لفهم {n}، ابدأ قبل الشهرة."],
      ["{n}: الصعود والسقوط والعودة", "لكل عودة نقطة انخفاض."],
      ["حققت في {n} لمدة 7 أيام", "أسبوع كامل من البحث في {n}."],
      ["الجانب التجاري خلف {n}", "المال يروي قصة مختلفة."],
      ["شرح {n}: درس شامل للمبتدئين", "كل ما تحتاجه في فيديو واحد."],
      ["ماذا حدث لـ{n}؟", "سؤال واحد، وعقد من الإجابات."],
    ],
    podcast: [
      ["الحديث عن {n} مع شخص كان هناك", "كنت في الغرفة. ماذا حدث فعلاً؟"],
      ["نقاش {n}: طرفان وطاولة واحدة", "نختلف حول {n}. لنحسم الأمر."],
      ["دروس من {n} لصنّاع المحتوى", "ماذا يمكن أن يتعلم صانع محتوى من {n}؟"],
      ["{n} في 2026: إلى أين بعد؟", "الفصل التالي يبدأ الآن."],
    ],
    interview: [
      ["أسئلة المعجبين الحقيقية عن {n}", "المعجبون يسألون هذا كل يوم. اليوم نجيب."],
      ["المقابلة التي لم يجرها {n} أبداً", "هذه الأسئلة التي لم يطرحها أحد."],
      ["من معجب إلى مطّلع: حوار حول {n}", "كيف يبدو الأمر من الداخل؟"],
      ["{n}: الفصل غير المروي، بكلماتهم", "بكلماتهم، أخيراً."],
    ],
  },
  darija: {
    shorts: [
      ["قصة {n} في 30 ثانية", "تسنى آخر 3 ثواني…"],
      ["حقيقة على {n} كتبان ماشي صحيحة", "هادشي كيبان مختلق. ولكن صحيح."],
      ["{n}: قبل وبعد", "نفس الشخص. عصر مختلف تماماً."],
      ["اللحظة لي بدّلات {n} للأبد", "كلشي تبدّل في هاد اللحظة."],
      ["كنقيّم لحظات {n} حتى نلقى 10/10", "النهار الأول ديال تقييم {n}."],
      ["كيفاش كان {n} قبل الشهرة", "قبل الشهرة، كان هادشي."],
      ["الجملة لي نساها كلشي من {n}", "قالها شحال هادي. حتى واحد ما سمع."],
      ["3 ثواني خلّاو {n} ينتشر", "ثلاثة ثواني. ملايين المشاهدات."],
    ],
    long: [
      ["القصة الكاملة ديال {n} (وثائقي)", "باش تفهم {n}، بدا قبل الشهرة."],
      ["{n}: الصعود والسقوط والرجوع", "كل رجوع عندو أدنى نقطة."],
      ["حققت في {n} لمدة 7 أيام", "سيمانة كاملة وأنا كنقلّب على {n}."],
      ["البيزنس وراء {n}", "الفلوس كتحكي قصة أخرى."],
      ["شرح {n}: درس شامل للمبتدئين", "كلشي لي خاصك في فيديو واحد."],
      ["شنو وقع لـ{n}؟", "سؤال واحد، وعشر سنين ديال الأجوبة."],
    ],
    podcast: [
      ["نهضرو على {n} مع واحد كان حاضر", "كنتي في القاعة. شنو وقع بالصح؟"],
      ["نقاش {n}: جوج أطراف وطاولة وحدة", "مختلفين على {n}. نحسموها."],
      ["دروس من {n} لصنّاع المحتوى", "شنو يقدر يتعلم صانع محتوى من {n}؟"],
      ["{n} في 2026: شنو جاي؟", "الفصل الجاي كيبدا دابا."],
    ],
    interview: [
      ["أسئلة المعجبين الحقيقية على {n}", "المعجبين كيسولو هادشي كل نهار. اليوم نجاوبو."],
      ["المقابلة لي ما دارها {n} حتى مرة", "هادو الأسئلة لي ما طرحهم حتى واحد."],
      ["من معجب لمطّلع: حوار على {n}", "كيفاش كيبان هادشي من الداخل؟"],
      ["{n}: الفصل لي ما تعاودش، بكلماتهم", "بكلماتهم، أخيراً."],
    ],
  },
};

export function generateIdeas({ niche, language = "en", format = "shorts", count = 6 } = {}) {
  const n = clean(niche);
  const lang = LANGUAGES.includes(language) ? language : "en";
  const fmt = FORMATS.includes(format) ? format : "shorts";
  const pool = IDEA_TEMPLATES[lang][fmt].map(([title, hook]) => ({
    title: title.replaceAll("{n}", n),
    hook: hook.replaceAll("{n}", n),
    format: fmt,
  }));
  return pick(pool, clampCount(count, 6, 12), hash(`${n}|${lang}|${fmt}`));
}

// -------------------------------------------------------------- thumbnail
const THUMB_TEMPLATES = {
  en: ["{T}?!", "NEVER TOLD", "THE TRUTH", "BEFORE FAME", "WHAT HAPPENED?", "10/10?", "HE SAID IT", "3 SECONDS", "THE COMEBACK", "NOBODY KNEW", "WAIT FOR IT", "EXPLAINED"],
  fr: ["{T} ?!", "JAMAIS DIT", "LA VÉRITÉ", "AVANT LA GLOIRE", "QUE S'EST-IL PASSÉ ?", "10/10 ?", "IL L'A DIT", "3 SECONDES", "LE RETOUR", "PERSONNE NE SAVAIT", "ATTENDEZ", "EXPLIQUÉ"],
  ar: ["{T}؟!", "لم يُقال أبداً", "الحقيقة", "قبل الشهرة", "ماذا حدث؟", "10/10؟", "قالها فعلاً", "3 ثوانٍ", "العودة", "لم يعرف أحد", "انتظر", "الشرح"],
  darija: ["{T}؟!", "عمرو ما تعاود", "الحقيقة", "قبل الشهرة", "شنو وقع؟", "10/10؟", "قالها بالصح", "3 ثواني", "الرجوع", "حتى واحد ما عرف", "تسنى", "الشرح"],
};

export function generateThumbnailText({ topic, language = "en", count = 8 } = {}) {
  const t = clean(topic);
  const lang = LANGUAGES.includes(language) ? language : "en";
  const short = t.split(" ").slice(0, 3).join(" ").toUpperCase();
  const pool = THUMB_TEMPLATES[lang].map((tpl) => tpl.replaceAll("{T}", short));
  // Keep thumbnail text short: YouTube thumbnails are read at a glance.
  return pick([...new Set(pool)], clampCount(count, 8, 12), hash(`${t}|${lang}|thumb`));
}

export { cap, clean };
