import type { SupportedLocale } from "../locales";

// Observed patterns and broad age references are deliberately distinct from
// instructions or clinically validated predictions in every locale.
const messages = {
  title: ["下一次睡眠参考", "Next sleep reference"],
  age: [
    "{months}个月{days}天 · 日龄{ageDays}天",
    "{months} months {days} days · {ageDays} days old",
  ],
  lastWake: ["上次醒来：{time}", "Last woke: {time}"],
  awake: ["已清醒{duration}", "Awake for {duration}"],
  lastFeed: [
    "最近喂奶：{time}（{duration}前）",
    "Last feed: {time} ({duration} ago)",
  ],
  noFeed: ["暂无近期喂奶记录", "No recent feed recorded"],
  afterWake: ["醒后参考：{min}–{max}", "Reference after waking: {min}–{max}"],
  wakeRange: [
    "清醒窗口参考：{min}–{max}",
    "Wake window reference: {min}–{max}",
  ],
  mixed: ["根据近期记录与月龄估算", "Estimated from recent records and age"],
  history: ["根据近期记录估算", "Estimated from recent records"],
  ageOnly: [
    "记录不足，仅显示月龄一般参考",
    "Not enough records; showing a general age reference only",
  ],
  within: [
    "正在参考窗口内；以宝宝的困倦信号为先。",
    "Within the reference window; follow your baby's sleepy cues first.",
  ],
  passed: [
    "参考窗口已过；不要为了等下一个时间点而让宝宝保持清醒。",
    "The reference window has passed. Do not keep your baby awake to wait for another time.",
  ],
  sleeping: [
    "正在睡觉，醒来并结束计时后更新具体时间。",
    "Sleeping now. Exact times update after waking and ending the timer.",
  ],
  needWake: [
    "需要近期已结束的睡眠，才能确定上次醒来的时间。",
    "A recent completed sleep record is needed to determine the last wake time.",
  ],
  insufficient: [
    "可用记录不足，暂时无法估算清醒窗口。",
    "Not enough usable records to estimate a wake window yet.",
  ],
  irregular: [
    "近期清醒间隔差异较大，暂不排具体时间。",
    "Recent awake intervals vary too much to suggest exact times.",
  ],
  later: ["较晚的历史范围", "Later observed range"],
  laterNote: [
    "这不是等待目标；没有困意时继续观察，出现困意可提前安排。",
    "This is not a time to wait for. Keep observing if your baby is not sleepy, and respond sooner if sleepy cues appear.",
  ],
  noLater: [
    "没有可靠的备选窗口；下一次实际睡醒后会重新计算。",
    "No reliable alternative window. This will be recalculated after the next actual wake-up.",
  ],
  bedtime: ["今晚入睡参考", "Tonight's sleep-start reference"],
  bedtimeBased: [
    "依据近期{days}晚的记录，不代表一定整夜连续睡眠。",
    "Based on {days} recent nights of records; this does not mean uninterrupted sleep all night.",
  ],
  noBedtime: [
    "夜间入睡规律不足，暂不估算今晚时间。",
    "Not enough of a night-time sleep-start pattern to estimate tonight's time.",
  ],
  bedtimePassed: [
    "今晚参考时间已过，请按当前状态安排。",
    "Tonight's reference time has passed. Follow your baby's current needs.",
  ],
  evidence: [
    "近5天中{days}天、{count}个清醒间隔，加权平均{duration}。",
    "{count} awake intervals across {days} of the last 5 days; weighted average {duration}.",
  ],
  ageReference: [
    "月龄一般参考：{min}–{max}",
    "General age reference: {min}–{max}",
  ],
  invalidBirth: [
    "出生日期无效或缺失，当前仅使用历史记录。",
    "The birth date is missing or invalid. Only historical records are used.",
  ],
  feedRelation: [
    "近期喂奶至入睡约{min}–{max}（{days}天记录）；仅描述相关性，不自动缩短窗口。",
    "Recent feed-to-sleep intervals: about {min}–{max} ({days} days of records). This describes an association only and does not automatically shorten the window.",
  ],
  equation: [
    "预计入睡＝上次醒来＋个体化清醒窗口。",
    "Estimated sleep start = last wake time + personalized wake window.",
  ],
  method: [
    "采用近5个完整日历日的记录，至少3天有可用间隔；越近权重越高。相同时段记录足够时优先使用。",
    "Uses the last 5 complete calendar days, with usable intervals on at least 3 days. More recent records receive greater weight. Records from the same time of day are preferred when sufficient.",
  ],
  blend: [
    "个体记录占80%，月龄一般参考占20%，月龄带来的调整最多15分钟。这是产品估算规则，未经临床验证。",
    "Personal records contribute 80% and the general age reference 20%, with the age adjustment capped at 15 minutes. This is a product estimation rule, not clinically validated.",
  ],
  noAdjustment: [
    "不会仅因刚喂奶、傍晚或今天记录偏少而缩短窗口，也无法从记录判断困意。",
    "The window is not shortened just because of a recent feed, evening time or less recorded sleep today. Records cannot tell whether your baby is sleepy.",
  ],
  caution: [
    "以困倦和饥饿信号为先，不叫醒、不延后喂养、不强行保持清醒。漏记会影响估算；早产或有个别医嘱时请与照护团队一起解读。",
    "Follow sleepy and hunger cues first. Do not wake your baby, delay feeds or keep them awake. Missing records affect estimates. For prematurity or individual medical advice, interpret these with your care team.",
  ],
  clinic: [
    "Cleveland Clinic · 清醒窗口参考",
    "Cleveland Clinic · Wake window reference",
  ],
  raisingChildren: [
    "Raising Children · 困倦信号",
    "Raising Children · Sleepy cues",
  ],
  morning: ["历史时段：上午", "Historical time of day: morning"],
  afternoon: ["历史时段：下午", "Historical time of day: afternoon"],
  evening: ["历史时段：傍晚", "Historical time of day: evening"],
  allDay: ["历史时段：全天", "Historical time of day: all day"],
  previous: ["已过的参考窗口", "Previous reference window"],
  referenceOnly: [
    "这是参考时间范围，不是必须完成的作息。",
    "This is a reference range, not a schedule to meet.",
  ],
} as const;

type TextKey = keyof typeof messages;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

export const sleepPredictionEnglish: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.values(messages).map(([source, english]) => [source, english]),
  );

export const sleepPredictionOverrides: Readonly<
  Record<TranslatedLocale, Record<TextKey, string>>
> = {
  "zh-Hant": {
    title: "下一次睡眠參考",
    age: "{months}個月{days}天 · 日齡{ageDays}天",
    lastWake: "上次醒來：{time}",
    awake: "已清醒{duration}",
    lastFeed: "最近餵奶：{time}（{duration}前）",
    noFeed: "暫無近期餵奶紀錄",
    afterWake: "醒後參考：{min}–{max}",
    wakeRange: "清醒窗口參考：{min}–{max}",
    mixed: "根據近期紀錄與月齡估算",
    history: "根據近期紀錄估算",
    ageOnly: "紀錄不足，僅顯示月齡一般參考",
    within: "正在參考窗口內；以寶寶的睏倦訊號為先。",
    passed: "參考窗口已過；不要為了等下一個時間點而讓寶寶保持清醒。",
    sleeping: "正在睡覺，醒來並結束計時後更新具體時間。",
    needWake: "需要近期已結束的睡眠，才能確定上次醒來的時間。",
    insufficient: "可用紀錄不足，暫時無法估算清醒窗口。",
    irregular: "近期清醒間隔差異較大，暫不排具體時間。",
    later: "較晚的歷史範圍",
    laterNote: "這不是等待目標；沒有睏意時繼續觀察，出現睏意可提前安排。",
    noLater: "沒有可靠的備選窗口；下一次實際睡醒後會重新計算。",
    bedtime: "今晚入睡參考",
    bedtimeBased: "依據近期{days}晚的紀錄，不代表一定整夜連續睡眠。",
    noBedtime: "夜間入睡規律不足，暫不估算今晚時間。",
    bedtimePassed: "今晚參考時間已過，請按目前狀態安排。",
    evidence: "近5天中{days}天、{count}個清醒間隔，加權平均{duration}。",
    ageReference: "月齡一般參考：{min}–{max}",
    invalidBirth: "出生日期無效或缺失，目前僅使用歷史紀錄。",
    feedRelation:
      "近期餵奶至入睡約{min}–{max}（{days}天紀錄）；僅描述相關性，不自動縮短窗口。",
    equation: "預計入睡＝上次醒來＋個體化清醒窗口。",
    method:
      "採用近5個完整日曆日的紀錄，至少3天有可用間隔；越近權重越高。相同時段紀錄足夠時優先使用。",
    blend:
      "個體紀錄占80%，月齡一般參考占20%，月齡帶來的調整最多15分鐘。這是產品估算規則，未經臨床驗證。",
    noAdjustment:
      "不會僅因剛餵奶、傍晚或今天紀錄偏少而縮短窗口，也無法從紀錄判斷睏意。",
    caution:
      "以睏倦和飢餓訊號為先，不叫醒、不延後餵養、不強行保持清醒。漏記會影響估算；早產或有個別醫囑時請與照護團隊一起解讀。",
    clinic: "Cleveland Clinic · 清醒窗口參考",
    raisingChildren: "Raising Children · 睏倦訊號",
    morning: "歷史時段：上午",
    afternoon: "歷史時段：下午",
    evening: "歷史時段：傍晚",
    allDay: "歷史時段：全天",
    previous: "已過的參考窗口",
    referenceOnly: "這是參考時間範圍，不是必須完成的作息。",
  },
  fr: {
    title: "Repère pour le prochain sommeil",
    age: "{months} mois et {days} jours · Âge : {ageDays} jours",
    lastWake: "Dernier réveil : {time}",
    awake: "Éveillé depuis {duration}",
    lastFeed: "Dernier repas : {time} (il y a {duration})",
    noFeed: "Aucun repas récent enregistré",
    afterWake: "Repère après le réveil : {min}–{max}",
    wakeRange: "Repère de durée d’éveil : {min}–{max}",
    mixed: "Estimation selon les données récentes et l’âge",
    history: "Estimation selon les données récentes",
    ageOnly:
      "Données insuffisantes ; seul un repère général selon l’âge est affiché",
    within:
      "Dans la plage de référence ; les signes de fatigue de votre bébé passent en premier.",
    passed:
      "La plage de référence est passée. Ne maintenez pas votre bébé éveillé en attendant un autre horaire.",
    sleeping:
      "Votre bébé dort. Les horaires seront actualisés après son réveil et l’arrêt du minuteur.",
    needWake:
      "Un sommeil récent terminé doit être enregistré pour déterminer le dernier réveil.",
    insufficient:
      "Pas encore assez de données utilisables pour estimer une durée d’éveil.",
    irregular:
      "Les intervalles d’éveil récents varient trop pour proposer des horaires précis.",
    later: "Plage observée plus tardive",
    laterNote:
      "Ce n’est pas un horaire à attendre. Continuez à observer si votre bébé n’est pas fatigué et répondez plus tôt aux signes de fatigue.",
    noLater:
      "Aucune autre plage fiable. Le calcul sera refait après le prochain réveil réel.",
    bedtime: "Repère d’endormissement pour ce soir",
    bedtimeBased:
      "D’après les données de {days} nuits récentes ; cela ne signifie pas un sommeil continu toute la nuit.",
    noBedtime:
      "Le rythme d’endormissement nocturne n’est pas assez établi pour estimer l’horaire de ce soir.",
    bedtimePassed:
      "Le repère de ce soir est passé. Suivez les besoins actuels de votre bébé.",
    evidence:
      "{count} intervalles d’éveil sur {days} des 5 derniers jours ; moyenne pondérée : {duration}.",
    ageReference: "Repère général selon l’âge : {min}–{max}",
    invalidBirth:
      "La date de naissance est absente ou invalide. Seules les données historiques sont utilisées.",
    feedRelation:
      "Intervalles récents entre repas et sommeil : environ {min}–{max} ({days} jours enregistrés). Il s’agit seulement d’une association, sans raccourcissement automatique de la plage.",
    equation:
      "Endormissement estimé = dernier réveil + durée d’éveil personnalisée.",
    method:
      "Utilise les 5 derniers jours calendaires complets, avec des intervalles exploitables sur au moins 3 jours. Les données récentes ont plus de poids. Celles du même moment de la journée sont privilégiées si elles sont suffisantes.",
    blend:
      "Les données personnelles comptent pour 80 % et le repère général selon l’âge pour 20 %, avec un ajustement lié à l’âge limité à 15 minutes. Cette règle d’estimation du produit n’est pas validée cliniquement.",
    noAdjustment:
      "La plage n’est pas raccourcie uniquement à cause d’un repas récent, de l’heure du soir ou de moins de sommeil enregistré aujourd’hui. Les données ne permettent pas de savoir si votre bébé a sommeil.",
    caution:
      "Privilégiez les signes de fatigue et de faim. Ne réveillez pas votre bébé, ne retardez pas les repas et ne le maintenez pas éveillé. Les données manquantes affectent les estimations. En cas de prématurité ou de consignes médicales individuelles, interprétez-les avec votre équipe soignante.",
    clinic: "Cleveland Clinic · Repères de durée d’éveil",
    raisingChildren: "Raising Children · Signes de fatigue",
    morning: "Période historique : matin",
    afternoon: "Période historique : après-midi",
    evening: "Période historique : soirée",
    allDay: "Période historique : journée entière",
    previous: "Plage de référence passée",
    referenceOnly:
      "C’est une plage de référence, pas un programme à respecter.",
  },
  de: {
    title: "Orientierung für den nächsten Schlaf",
    age: "{months} Monate und {days} Tage · {ageDays} Tage alt",
    lastWake: "Zuletzt aufgewacht: {time}",
    awake: "Seit {duration} wach",
    lastFeed: "Letzte Mahlzeit: {time} (vor {duration})",
    noFeed: "Keine aktuelle Mahlzeit erfasst",
    afterWake: "Orientierung nach dem Aufwachen: {min}–{max}",
    wakeRange: "Orientierung für die Wachzeit: {min}–{max}",
    mixed: "Aus aktuellen Aufzeichnungen und Alter geschätzt",
    history: "Aus aktuellen Aufzeichnungen geschätzt",
    ageOnly: "Zu wenige Aufzeichnungen; nur allgemeine Altersorientierung",
    within:
      "Im Orientierungszeitraum; achten Sie vorrangig auf die Müdigkeitszeichen Ihres Babys.",
    passed:
      "Der Orientierungszeitraum ist vorbei. Halten Sie Ihr Baby nicht wach, um auf einen anderen Zeitpunkt zu warten.",
    sleeping:
      "Ihr Baby schläft. Die Zeiten werden nach dem Aufwachen und Beenden des Timers aktualisiert.",
    needWake:
      "Eine kürzlich beendete Schlafaufzeichnung ist nötig, um die letzte Aufwachzeit zu bestimmen.",
    insufficient:
      "Noch zu wenige nutzbare Aufzeichnungen, um eine Wachzeit zu schätzen.",
    irregular:
      "Die letzten Wachzeiten schwanken zu stark für konkrete Zeitvorschläge.",
    later: "Späterer beobachteter Zeitraum",
    laterNote:
      "Das ist kein Zeitpunkt, auf den Sie warten sollen. Beobachten Sie weiter, wenn Ihr Baby nicht müde ist, und reagieren Sie bei Müdigkeitszeichen früher.",
    noLater:
      "Kein verlässlicher alternativer Zeitraum. Nach dem nächsten tatsächlichen Aufwachen wird neu berechnet.",
    bedtime: "Orientierung zum Einschlafen heute Abend",
    bedtimeBased:
      "Basiert auf Aufzeichnungen von {days} vergangenen Nächten; das bedeutet nicht durchgehenden Schlaf die ganze Nacht.",
    noBedtime:
      "Noch kein ausreichendes nächtliches Einschlafmuster für eine Schätzung heute Abend.",
    bedtimePassed:
      "Die Orientierung für heute Abend ist verstrichen. Richten Sie sich nach den aktuellen Bedürfnissen Ihres Babys.",
    evidence:
      "{count} Wachintervalle an {days} der letzten 5 Tage; gewichteter Mittelwert: {duration}.",
    ageReference: "Allgemeine Altersorientierung: {min}–{max}",
    invalidBirth:
      "Das Geburtsdatum fehlt oder ist ungültig. Es werden nur bisherige Aufzeichnungen verwendet.",
    feedRelation:
      "Letzte Abstände zwischen Mahlzeit und Einschlafen: etwa {min}–{max} (Aufzeichnungen von {days} Tagen). Das beschreibt nur einen Zusammenhang und verkürzt den Zeitraum nicht automatisch.",
    equation:
      "Geschätztes Einschlafen = letzte Aufwachzeit + individuelle Wachzeit.",
    method:
      "Verwendet die letzten 5 vollständigen Kalendertage mit nutzbaren Intervallen an mindestens 3 Tagen. Neuere Aufzeichnungen werden stärker gewichtet. Bei genügend Daten wird dieselbe Tageszeit bevorzugt.",
    blend:
      "Individuelle Aufzeichnungen zählen zu 80 %, die allgemeine Altersorientierung zu 20 %. Die altersbedingte Anpassung ist auf 15 Minuten begrenzt. Diese Schätzregel des Produkts ist nicht klinisch validiert.",
    noAdjustment:
      "Der Zeitraum wird nicht allein wegen einer kürzlichen Mahlzeit, der Abendzeit oder weniger erfasstem Schlaf heute verkürzt. Aufzeichnungen können keine Müdigkeit erkennen.",
    caution:
      "Müdigkeits- und Hungerzeichen haben Vorrang. Wecken Sie Ihr Baby nicht, verschieben Sie keine Mahlzeiten und halten Sie es nicht wach. Fehlende Aufzeichnungen beeinflussen die Schätzung. Bei Frühgeburt oder individuellen ärztlichen Vorgaben besprechen Sie die Einordnung mit Ihrem Betreuungsteam.",
    clinic: "Cleveland Clinic · Orientierung zu Wachzeiten",
    raisingChildren: "Raising Children · Müdigkeitszeichen",
    morning: "Bisherige Tageszeit: Vormittag",
    afternoon: "Bisherige Tageszeit: Nachmittag",
    evening: "Bisherige Tageszeit: Abend",
    allDay: "Bisherige Tageszeit: ganzer Tag",
    previous: "Vergangener Orientierungszeitraum",
    referenceOnly:
      "Dies ist ein Orientierungszeitraum, kein einzuhaltender Zeitplan.",
  },
  hi: {
    title: "अगली नींद का संदर्भ",
    age: "{months} महीने {days} दिन · कुल उम्र {ageDays} दिन",
    lastWake: "पिछली बार जागने का समय: {time}",
    awake: "{duration} से जाग रहा है",
    lastFeed: "पिछली बार दूध: {time} ({duration} पहले)",
    noFeed: "हाल में दूध पिलाने का रिकॉर्ड नहीं है",
    afterWake: "जागने के बाद का संदर्भ: {min}–{max}",
    wakeRange: "जागे रहने की अवधि का संदर्भ: {min}–{max}",
    mixed: "हाल के रिकॉर्ड और उम्र के आधार पर अनुमान",
    history: "हाल के रिकॉर्ड के आधार पर अनुमान",
    ageOnly: "रिकॉर्ड अपर्याप्त हैं; केवल उम्र का सामान्य संदर्भ दिखाया गया है",
    within:
      "अभी संदर्भ अवधि में है; बच्चे के नींद आने के संकेतों को प्राथमिकता दें।",
    passed:
      "संदर्भ अवधि बीत चुकी है। अगले समय की प्रतीक्षा में बच्चे को जागता न रखें।",
    sleeping:
      "अभी सो रहा है। जागने और टाइमर बंद करने के बाद निश्चित समय अपडेट होंगे।",
    needWake:
      "पिछली बार जागने का समय जानने के लिए हाल में समाप्त हुई नींद का रिकॉर्ड चाहिए।",
    insufficient:
      "जागे रहने की अवधि का अनुमान लगाने के लिए अभी पर्याप्त उपयोगी रिकॉर्ड नहीं हैं।",
    irregular:
      "हाल की जागने की अवधियों में बहुत अंतर है, इसलिए निश्चित समय नहीं सुझाया जा सकता।",
    later: "बाद में देखा गया समय-दायरा",
    laterNote:
      "यह प्रतीक्षा करने का लक्ष्य नहीं है। नींद के संकेत न हों तो देखते रहें; संकेत दिखें तो पहले ही प्रतिक्रिया दें।",
    noLater:
      "कोई विश्वसनीय वैकल्पिक अवधि नहीं है। अगली बार वास्तव में जागने के बाद फिर गणना होगी।",
    bedtime: "आज रात नींद शुरू होने का संदर्भ",
    bedtimeBased:
      "हाल की {days} रातों के रिकॉर्ड पर आधारित; इसका अर्थ पूरी रात लगातार सोना नहीं है।",
    noBedtime:
      "आज रात का समय अनुमानित करने के लिए रात में नींद शुरू होने का पर्याप्त पैटर्न नहीं है।",
    bedtimePassed:
      "आज रात का संदर्भ समय बीत गया है। बच्चे की वर्तमान ज़रूरतों के अनुसार चलें।",
    evidence:
      "पिछले 5 दिनों में {days} दिनों के {count} जागने के अंतराल; भारित औसत {duration}।",
    ageReference: "उम्र का सामान्य संदर्भ: {min}–{max}",
    invalidBirth:
      "जन्मतिथि नहीं है या अमान्य है। केवल पुराने रिकॉर्ड इस्तेमाल हो रहे हैं।",
    feedRelation:
      "हाल में दूध से नींद तक का अंतराल लगभग {min}–{max} ({days} दिनों के रिकॉर्ड)। यह केवल संबंध बताता है, अवधि अपने-आप कम नहीं करता।",
    equation:
      "अनुमानित नींद का समय = पिछली बार जागने का समय + व्यक्तिगत जागने की अवधि।",
    method:
      "पिछले 5 पूरे कैलेंडर दिनों के रिकॉर्ड इस्तेमाल होते हैं, जिनमें कम से कम 3 दिनों के उपयोगी अंतराल हों। नए रिकॉर्ड को अधिक भार मिलता है। पर्याप्त रिकॉर्ड हों तो दिन के उसी समय के रिकॉर्ड को प्राथमिकता मिलती है।",
    blend:
      "व्यक्तिगत रिकॉर्ड का योगदान 80% और उम्र के सामान्य संदर्भ का 20% है। उम्र के कारण बदलाव अधिकतम 15 मिनट है। यह उत्पाद का अनुमान लगाने का नियम है, चिकित्सकीय रूप से मान्य नहीं है।",
    noAdjustment:
      "सिर्फ हाल में दूध पिलाने, शाम होने या आज कम नींद दर्ज होने से अवधि छोटी नहीं की जाती। रिकॉर्ड यह नहीं बता सकते कि बच्चे को नींद आ रही है या नहीं।",
    caution:
      "नींद और भूख के संकेतों को प्राथमिकता दें। बच्चे को न जगाएँ, दूध पिलाने में देरी न करें और ज़बरदस्ती जागता न रखें। छूटे रिकॉर्ड अनुमान को प्रभावित करते हैं। समय से पहले जन्म या व्यक्तिगत चिकित्सकीय निर्देश होने पर देखभाल टीम के साथ इनका अर्थ समझें।",
    clinic: "Cleveland Clinic · जागने की अवधि का संदर्भ",
    raisingChildren: "Raising Children · नींद आने के संकेत",
    morning: "पुराने रिकॉर्ड का समय: सुबह",
    afternoon: "पुराने रिकॉर्ड का समय: दोपहर",
    evening: "पुराने रिकॉर्ड का समय: शाम",
    allDay: "पुराने रिकॉर्ड का समय: पूरा दिन",
    previous: "बीत चुकी संदर्भ अवधि",
    referenceOnly:
      "यह संदर्भ समय-दायरा है, पालन करने की अनिवार्य समय-सारिणी नहीं।",
  },
  it: {
    title: "Riferimento per il prossimo sonno",
    age: "{months} mesi e {days} giorni · Età: {ageDays} giorni",
    lastWake: "Ultimo risveglio: {time}",
    awake: "Sveglio da {duration}",
    lastFeed: "Ultima poppata: {time} ({duration} fa)",
    noFeed: "Nessuna poppata recente registrata",
    afterWake: "Riferimento dopo il risveglio: {min}–{max}",
    wakeRange: "Riferimento per la veglia: {min}–{max}",
    mixed: "Stima dai dati recenti e dall’età",
    history: "Stima dai dati recenti",
    ageOnly: "Dati insufficienti; solo un riferimento generale per età",
    within:
      "Nell’intervallo di riferimento; dai priorità ai segnali di sonno del bambino.",
    passed:
      "L’intervallo di riferimento è passato. Non tenere sveglio il bambino in attesa di un altro orario.",
    sleeping:
      "Sta dormendo. Gli orari si aggiornano dopo il risveglio e l’arresto del timer.",
    needWake:
      "Serve una registrazione recente di sonno concluso per determinare l’ultimo risveglio.",
    insufficient:
      "Non ci sono ancora abbastanza dati utilizzabili per stimare la veglia.",
    irregular:
      "Gli intervalli di veglia recenti variano troppo per suggerire orari precisi.",
    later: "Intervallo osservato più tardi",
    laterNote:
      "Non è un orario da aspettare. Continua a osservare se il bambino non ha sonno e rispondi prima se compaiono segnali di sonno.",
    noLater:
      "Nessun intervallo alternativo affidabile. Verrà ricalcolato dopo il prossimo risveglio effettivo.",
    bedtime: "Riferimento per l’addormentamento di stasera",
    bedtimeBased:
      "Basato sui dati di {days} notti recenti; non significa sonno ininterrotto per tutta la notte.",
    noBedtime:
      "Il ritmo di addormentamento notturno non è abbastanza definito per stimare l’orario di stasera.",
    bedtimePassed:
      "L’orario di riferimento di stasera è passato. Segui i bisogni attuali del bambino.",
    evidence:
      "{count} intervalli di veglia in {days} degli ultimi 5 giorni; media ponderata: {duration}.",
    ageReference: "Riferimento generale per età: {min}–{max}",
    invalidBirth:
      "La data di nascita manca o non è valida. Vengono usati solo i dati storici.",
    feedRelation:
      "Intervalli recenti tra poppata e sonno: circa {min}–{max} ({days} giorni registrati). È solo un’associazione e non accorcia automaticamente l’intervallo.",
    equation:
      "Addormentamento stimato = ultimo risveglio + intervallo di veglia personalizzato.",
    method:
      "Usa gli ultimi 5 giorni di calendario completi, con intervalli utilizzabili in almeno 3 giorni. I dati più recenti hanno maggior peso. Se sufficienti, si preferiscono dati della stessa fascia della giornata.",
    blend:
      "I dati personali contribuiscono per l’80% e il riferimento generale per età per il 20%, con una correzione per età limitata a 15 minuti. È una regola di stima del prodotto, non validata clinicamente.",
    noAdjustment:
      "L’intervallo non viene accorciato solo per una poppata recente, l’ora serale o meno sonno registrato oggi. I dati non possono indicare se il bambino ha sonno.",
    caution:
      "Dai priorità ai segnali di sonno e fame. Non svegliare il bambino, non ritardare le poppate e non tenerlo sveglio. I dati mancanti influiscono sulle stime. In caso di prematurità o indicazioni mediche individuali, interpretale con il team curante.",
    clinic: "Cleveland Clinic · Riferimento per la veglia",
    raisingChildren: "Raising Children · Segnali di sonno",
    morning: "Fascia storica: mattina",
    afternoon: "Fascia storica: pomeriggio",
    evening: "Fascia storica: sera",
    allDay: "Fascia storica: intera giornata",
    previous: "Intervallo di riferimento passato",
    referenceOnly:
      "È un intervallo di riferimento, non un programma da rispettare.",
  },
  ja: {
    title: "次の睡眠の目安",
    age: "生後{months}か月{days}日 · 日齢{ageDays}日",
    lastWake: "最後に起きた時刻：{time}",
    awake: "起きてから{duration}",
    lastFeed: "最近の授乳：{time}（{duration}前）",
    noFeed: "最近の授乳記録はありません",
    afterWake: "起きてからの目安：{min}–{max}",
    wakeRange: "起きている時間の目安：{min}–{max}",
    mixed: "最近の記録と月齢から推定",
    history: "最近の記録から推定",
    ageOnly: "記録が不足しているため、月齢の一般的な目安のみ表示",
    within: "目安の時間帯です。赤ちゃんの眠そうなサインを優先してください。",
    passed:
      "目安の時間帯を過ぎています。次の時刻を待つために赤ちゃんを起こしておかないでください。",
    sleeping:
      "現在睡眠中です。起きてタイマーを終了すると具体的な時刻が更新されます。",
    needWake:
      "最後に起きた時刻を判断するには、最近の終了済み睡眠記録が必要です。",
    insufficient:
      "利用できる記録が足りないため、起きている時間をまだ推定できません。",
    irregular:
      "最近の起きている時間のばらつきが大きいため、具体的な時刻は示していません。",
    later: "過去に見られた遅めの時間帯",
    laterNote:
      "この時刻まで待つ必要はありません。眠そうでなければ様子を見続け、眠そうなサインがあれば早めに対応してください。",
    noLater:
      "信頼できる代替の時間帯はありません。次に実際に起きた後で再計算します。",
    bedtime: "今夜の入眠時刻の目安",
    bedtimeBased:
      "最近{days}晩の記録に基づきます。一晩中続けて眠ることを意味するものではありません。",
    noBedtime:
      "夜の入眠パターンがまだ十分でないため、今夜の時刻は推定していません。",
    bedtimePassed:
      "今夜の目安の時刻を過ぎています。赤ちゃんの今の状態に合わせてください。",
    evidence:
      "過去5日のうち{days}日、{count}回の起きている間隔。加重平均は{duration}です。",
    ageReference: "月齢の一般的な目安：{min}–{max}",
    invalidBirth:
      "生年月日が未入力または無効なため、過去の記録のみを使用しています。",
    feedRelation:
      "最近の授乳から入眠までは約{min}–{max}（{days}日分の記録）。関連を示すだけで、時間帯を自動的に短くすることはありません。",
    equation: "入眠時刻の推定＝最後に起きた時刻＋個別の起きている時間。",
    method:
      "直近5日間の完全な暦日の記録を使い、少なくとも3日分の利用可能な間隔が必要です。新しい記録ほど重く扱い、同じ時間帯の記録が十分あれば優先します。",
    blend:
      "個人の記録を80%、月齢の一般的な目安を20%として、月齢による調整は最大15分です。これは製品の推定ルールであり、臨床的に検証されていません。",
    noAdjustment:
      "授乳直後、夕方、今日の睡眠記録が少ないという理由だけで時間帯を短くしません。記録から眠気を判断することもできません。",
    caution:
      "眠気と空腹のサインを優先してください。起こしたり、授乳を遅らせたり、無理に起こしておいたりしないでください。記録漏れは推定に影響します。早産や個別の医療上の指示がある場合は、ケアチームと一緒に確認してください。",
    clinic: "Cleveland Clinic · 起きている時間の目安",
    raisingChildren: "Raising Children · 眠そうなサイン",
    morning: "過去の時間帯：午前",
    afternoon: "過去の時間帯：午後",
    evening: "過去の時間帯：夕方",
    allDay: "過去の時間帯：終日",
    previous: "過ぎた目安の時間帯",
    referenceOnly:
      "これは参考の時間帯であり、守るべきスケジュールではありません。",
  },
  ko: {
    title: "다음 수면 참고",
    age: "생후 {months}개월 {days}일 · 총 {ageDays}일",
    lastWake: "마지막으로 깬 시각: {time}",
    awake: "깨어 있는 시간: {duration}",
    lastFeed: "최근 수유: {time} ({duration} 전)",
    noFeed: "최근 수유 기록이 없습니다",
    afterWake: "깬 뒤 참고 시간: {min}–{max}",
    wakeRange: "깨어 있는 시간 참고: {min}–{max}",
    mixed: "최근 기록과 월령을 바탕으로 추정",
    history: "최근 기록을 바탕으로 추정",
    ageOnly: "기록이 부족하여 월령별 일반 참고만 표시합니다",
    within: "참고 시간대 안에 있습니다. 아기의 졸음 신호를 우선하세요.",
    passed:
      "참고 시간대가 지났습니다. 다음 시각을 기다리려고 아기를 계속 깨어 있게 하지 마세요.",
    sleeping:
      "지금 자고 있습니다. 깨어난 후 타이머를 종료하면 구체적인 시각이 갱신됩니다.",
    needWake:
      "마지막으로 깬 시각을 확인하려면 최근에 끝난 수면 기록이 필요합니다.",
    insufficient:
      "사용할 수 있는 기록이 부족하여 아직 깨어 있는 시간을 추정할 수 없습니다.",
    irregular:
      "최근 깨어 있는 간격의 차이가 커서 구체적인 시각을 제시하지 않습니다.",
    later: "과거에 관찰된 늦은 시간 범위",
    laterNote:
      "기다려야 하는 목표 시각이 아닙니다. 졸리지 않으면 계속 관찰하고 졸음 신호가 나타나면 더 일찍 대응하세요.",
    noLater:
      "신뢰할 만한 대안 시간대가 없습니다. 다음에 실제로 깨어난 뒤 다시 계산합니다.",
    bedtime: "오늘 밤 잠들기 참고",
    bedtimeBased:
      "최근 {days}일 밤의 기록을 바탕으로 하며, 밤새 깨지 않고 잔다는 뜻은 아닙니다.",
    noBedtime:
      "밤에 잠드는 패턴이 충분하지 않아 오늘 밤 시각을 추정하지 않습니다.",
    bedtimePassed:
      "오늘 밤 참고 시각이 지났습니다. 아기의 현재 필요에 따라 주세요.",
    evidence:
      "최근 5일 중 {days}일의 깨어 있는 간격 {count}개, 가중 평균 {duration}입니다.",
    ageReference: "월령별 일반 참고: {min}–{max}",
    invalidBirth: "생년월일이 없거나 올바르지 않아 과거 기록만 사용합니다.",
    feedRelation:
      "최근 수유부터 잠들기까지 약 {min}–{max}({days}일 기록)입니다. 상관관계만 나타내며 시간대를 자동으로 줄이지 않습니다.",
    equation:
      "예상 잠들기 시각 = 마지막으로 깬 시각 + 개인화된 깨어 있는 시간.",
    method:
      "최근 완료된 달력 날짜 5일의 기록을 사용하며, 최소 3일에 사용 가능한 간격이 있어야 합니다. 최근 기록에 더 큰 가중치를 주고 같은 시간대의 기록이 충분하면 우선 사용합니다.",
    blend:
      "개인 기록 80%, 월령별 일반 참고 20%를 반영하며 월령에 따른 조정은 최대 15분입니다. 이는 제품의 추정 규칙으로 임상 검증을 거치지 않았습니다.",
    noAdjustment:
      "방금 수유했거나 저녁이거나 오늘 기록된 수면이 적다는 이유만으로 시간대를 줄이지 않습니다. 기록으로 아기의 졸음을 판단할 수도 없습니다.",
    caution:
      "졸음과 배고픔 신호를 우선하세요. 깨우거나 수유를 미루거나 억지로 깨어 있게 하지 마세요. 누락된 기록은 추정에 영향을 줍니다. 미숙아이거나 개별 의료 지침이 있다면 돌봄 의료진과 함께 해석하세요.",
    clinic: "Cleveland Clinic · 깨어 있는 시간 참고",
    raisingChildren: "Raising Children · 졸음 신호",
    morning: "과거 시간대: 오전",
    afternoon: "과거 시간대: 오후",
    evening: "과거 시간대: 저녁",
    allDay: "과거 시간대: 하루 전체",
    previous: "지난 참고 시간대",
    referenceOnly: "참고 시간 범위이며 반드시 따라야 하는 일정이 아닙니다.",
  },
  es: {
    title: "Referencia para el próximo sueño",
    age: "{months} meses y {days} días · {ageDays} días de edad",
    lastWake: "Último despertar: {time}",
    awake: "Despierto desde hace {duration}",
    lastFeed: "Última toma: {time} (hace {duration})",
    noFeed: "No hay tomas recientes registradas",
    afterWake: "Referencia tras despertar: {min}–{max}",
    wakeRange: "Referencia de vigilia: {min}–{max}",
    mixed: "Estimado según los registros recientes y la edad",
    history: "Estimado según los registros recientes",
    ageOnly:
      "Registros insuficientes; solo se muestra una referencia general por edad",
    within:
      "Dentro del intervalo de referencia; prioriza las señales de sueño de tu bebé.",
    passed:
      "El intervalo de referencia ya pasó. No mantengas despierto al bebé para esperar otra hora.",
    sleeping:
      "Está durmiendo. Las horas se actualizarán cuando despierte y finalices el temporizador.",
    needWake:
      "Se necesita un registro reciente de sueño finalizado para determinar el último despertar.",
    insufficient:
      "Aún no hay suficientes registros útiles para estimar un intervalo de vigilia.",
    irregular:
      "Los intervalos de vigilia recientes varían demasiado para sugerir horas concretas.",
    later: "Rango observado más tardío",
    laterNote:
      "No es una hora que haya que esperar. Sigue observando si el bebé no tiene sueño y responde antes si aparecen señales de sueño.",
    noLater:
      "No hay un intervalo alternativo fiable. Se recalculará tras el próximo despertar real.",
    bedtime: "Referencia para dormirse esta noche",
    bedtimeBased:
      "Basado en los registros de {days} noches recientes; no significa que dormirá toda la noche sin interrupciones.",
    noBedtime:
      "No hay un patrón nocturno de inicio del sueño suficiente para estimar la hora de esta noche.",
    bedtimePassed:
      "La hora de referencia de esta noche ya pasó. Sigue las necesidades actuales de tu bebé.",
    evidence:
      "{count} intervalos de vigilia en {days} de los últimos 5 días; media ponderada: {duration}.",
    ageReference: "Referencia general por edad: {min}–{max}",
    invalidBirth:
      "Falta la fecha de nacimiento o no es válida. Solo se usan los registros históricos.",
    feedRelation:
      "Intervalos recientes entre toma y sueño: aproximadamente {min}–{max} ({days} días registrados). Solo describe una asociación y no acorta automáticamente el intervalo.",
    equation:
      "Inicio estimado del sueño = último despertar + intervalo de vigilia personalizado.",
    method:
      "Usa los últimos 5 días naturales completos, con intervalos útiles en al menos 3 días. Los registros más recientes tienen mayor peso. Se prefieren los de la misma franja del día si son suficientes.",
    blend:
      "Los registros personales aportan el 80 % y la referencia general por edad el 20 %, con un ajuste por edad máximo de 15 minutos. Es una regla de estimación del producto, sin validación clínica.",
    noAdjustment:
      "El intervalo no se acorta solo por una toma reciente, por ser al atardecer o por haber menos sueño registrado hoy. Los registros no indican si tu bebé tiene sueño.",
    caution:
      "Prioriza las señales de sueño y hambre. No despiertes al bebé, no retrases las tomas ni lo mantengas despierto. Los registros que faltan afectan las estimaciones. En caso de prematuridad o indicaciones médicas individuales, interprétalas con el equipo de atención.",
    clinic: "Cleveland Clinic · Referencia de vigilia",
    raisingChildren: "Raising Children · Señales de sueño",
    morning: "Franja histórica: mañana",
    afternoon: "Franja histórica: tarde",
    evening: "Franja histórica: atardecer",
    allDay: "Franja histórica: todo el día",
    previous: "Intervalo de referencia pasado",
    referenceOnly:
      "Es un rango de referencia, no un horario que haya que cumplir.",
  },
  th: {
    title: "ช่วงอ้างอิงการนอนครั้งถัดไป",
    age: "{months} เดือน {days} วัน · อายุรวม {ageDays} วัน",
    lastWake: "ตื่นครั้งล่าสุด: {time}",
    awake: "ตื่นมาแล้ว {duration}",
    lastFeed: "ให้นมล่าสุด: {time} ({duration} ที่แล้ว)",
    noFeed: "ไม่มีบันทึกการให้นมล่าสุด",
    afterWake: "ช่วงอ้างอิงหลังตื่น: {min}–{max}",
    wakeRange: "ช่วงอ้างอิงเวลาตื่น: {min}–{max}",
    mixed: "ประมาณจากบันทึกล่าสุดและอายุ",
    history: "ประมาณจากบันทึกล่าสุด",
    ageOnly: "บันทึกไม่เพียงพอ แสดงเพียงข้อมูลอ้างอิงทั่วไปตามอายุ",
    within: "อยู่ในช่วงอ้างอิง ให้ความสำคัญกับสัญญาณง่วงของลูกก่อน",
    passed: "ช่วงอ้างอิงผ่านไปแล้ว อย่าฝืนให้ลูกตื่นเพื่อรอเวลาอื่น",
    sleeping: "กำลังนอน เวลาที่แน่นอนจะอัปเดตหลังตื่นและหยุดตัวจับเวลา",
    needWake:
      "ต้องมีบันทึกการนอนล่าสุดที่สิ้นสุดแล้วเพื่อระบุเวลาตื่นครั้งล่าสุด",
    insufficient: "ยังมีบันทึกที่ใช้ได้ไม่เพียงพอที่จะประมาณช่วงเวลาตื่น",
    irregular: "ช่วงเวลาตื่นล่าสุดแตกต่างกันมาก จึงยังไม่แนะนำเวลาที่แน่นอน",
    later: "ช่วงเวลาที่สังเกตได้ว่าช้ากว่า",
    laterNote:
      "นี่ไม่ใช่เวลาที่ต้องรอ หากลูกยังไม่ง่วงให้สังเกตต่อ และตอบสนองได้ก่อนหากมีสัญญาณง่วง",
    noLater:
      "ไม่มีช่วงทางเลือกที่เชื่อถือได้ จะคำนวณใหม่หลังตื่นจริงครั้งถัดไป",
    bedtime: "เวลาเริ่มนอนอ้างอิงคืนนี้",
    bedtimeBased:
      "อ้างอิงบันทึก {days} คืนล่าสุด ไม่ได้หมายความว่าจะนอนต่อเนื่องตลอดคืน",
    noBedtime: "รูปแบบเริ่มนอนกลางคืนยังไม่เพียงพอที่จะประมาณเวลาคืนนี้",
    bedtimePassed:
      "เวลาอ้างอิงคืนนี้ผ่านไปแล้ว ให้ทำตามความต้องการของลูกในขณะนี้",
    evidence:
      "ช่วงเวลาตื่น {count} ช่วงจาก {days} วันใน 5 วันที่ผ่านมา ค่าเฉลี่ยถ่วงน้ำหนัก {duration}",
    ageReference: "ข้อมูลอ้างอิงทั่วไปตามอายุ: {min}–{max}",
    invalidBirth:
      "ไม่มีวันเกิดหรือวันเกิดไม่ถูกต้อง ขณะนี้ใช้เฉพาะบันทึกที่ผ่านมา",
    feedRelation:
      "ช่วงจากให้นมถึงหลับล่าสุดประมาณ {min}–{max} (บันทึก {days} วัน) แสดงเพียงความสัมพันธ์ ไม่ได้ทำให้ช่วงสั้นลงโดยอัตโนมัติ",
    equation:
      "เวลาเริ่มหลับโดยประมาณ = เวลาตื่นล่าสุด + ช่วงเวลาตื่นเฉพาะบุคคล",
    method:
      "ใช้บันทึก 5 วันตามปฏิทินที่ครบวันล่าสุด โดยต้องมีช่วงที่ใช้ได้อย่างน้อย 3 วัน บันทึกใหม่มีน้ำหนักมากกว่า หากมีข้อมูลเพียงพอจะเลือกช่วงเวลาเดียวกันของวันก่อน",
    blend:
      "บันทึกส่วนบุคคลมีน้ำหนัก 80% และข้อมูลอ้างอิงทั่วไปตามอายุ 20% โดยปรับจากอายุได้ไม่เกิน 15 นาที นี่คือกฎประมาณของผลิตภัณฑ์ ไม่ผ่านการตรวจสอบทางคลินิก",
    noAdjustment:
      "ไม่ลดช่วงเวลาเพียงเพราะเพิ่งให้นม เป็นช่วงเย็น หรือวันนี้บันทึกการนอนน้อย และบันทึกไม่สามารถบอกได้ว่าลูกง่วงหรือไม่",
    caution:
      "ให้ความสำคัญกับสัญญาณง่วงและหิวก่อน อย่าปลุก ชะลอการให้นม หรือฝืนให้ตื่น บันทึกที่ขาดหายมีผลต่อการประมาณ หากคลอดก่อนกำหนดหรือมีคำแนะนำทางการแพทย์เฉพาะบุคคล ให้แปลผลร่วมกับทีมดูแล",
    clinic: "Cleveland Clinic · ช่วงเวลาตื่นอ้างอิง",
    raisingChildren: "Raising Children · สัญญาณง่วง",
    morning: "ช่วงเวลาจากบันทึกเดิม: เช้า",
    afternoon: "ช่วงเวลาจากบันทึกเดิม: บ่าย",
    evening: "ช่วงเวลาจากบันทึกเดิม: เย็น",
    allDay: "ช่วงเวลาจากบันทึกเดิม: ทั้งวัน",
    previous: "ช่วงอ้างอิงที่ผ่านไปแล้ว",
    referenceOnly: "นี่คือช่วงเวลาอ้างอิง ไม่ใช่ตารางที่ต้องทำตามให้ได้",
  },
  vi: {
    title: "Tham khảo giấc ngủ tiếp theo",
    age: "{months} tháng {days} ngày · Tổng tuổi: {ageDays} ngày",
    lastWake: "Thức dậy lần cuối: {time}",
    awake: "Đã thức {duration}",
    lastFeed: "Bú gần nhất: {time} ({duration} trước)",
    noFeed: "Chưa có bản ghi bú gần đây",
    afterWake: "Tham khảo sau khi thức: {min}–{max}",
    wakeRange: "Tham khảo khoảng thức: {min}–{max}",
    mixed: "Ước tính từ bản ghi gần đây và tuổi",
    history: "Ước tính từ bản ghi gần đây",
    ageOnly: "Chưa đủ bản ghi; chỉ hiển thị tham khảo chung theo tuổi",
    within: "Đang trong khoảng tham khảo; ưu tiên dấu hiệu buồn ngủ của bé.",
    passed:
      "Khoảng tham khảo đã qua. Đừng giữ bé thức để chờ một thời điểm khác.",
    sleeping:
      "Bé đang ngủ. Giờ cụ thể sẽ cập nhật sau khi bé thức và bạn kết thúc bộ đếm.",
    needWake:
      "Cần một bản ghi giấc ngủ gần đây đã kết thúc để xác định lần thức dậy cuối.",
    insufficient: "Chưa đủ bản ghi dùng được để ước tính khoảng thức.",
    irregular:
      "Các khoảng thức gần đây khác nhau quá nhiều nên chưa đề xuất giờ cụ thể.",
    later: "Khoảng muộn hơn đã quan sát",
    laterNote:
      "Đây không phải thời điểm cần chờ. Tiếp tục quan sát nếu bé chưa buồn ngủ và đáp ứng sớm hơn nếu có dấu hiệu buồn ngủ.",
    noLater:
      "Không có khoảng thay thế đáng tin cậy. Sẽ tính lại sau lần bé thực sự thức dậy tiếp theo.",
    bedtime: "Tham khảo giờ bắt đầu ngủ tối nay",
    bedtimeBased:
      "Dựa trên bản ghi {days} đêm gần đây; không có nghĩa bé sẽ ngủ liên tục suốt đêm.",
    noBedtime: "Chưa đủ quy luật bắt đầu ngủ ban đêm để ước tính giờ tối nay.",
    bedtimePassed:
      "Giờ tham khảo tối nay đã qua. Hãy theo nhu cầu hiện tại của bé.",
    evidence:
      "{count} khoảng thức trong {days} trên 5 ngày gần nhất; trung bình có trọng số {duration}.",
    ageReference: "Tham khảo chung theo tuổi: {min}–{max}",
    invalidBirth:
      "Ngày sinh bị thiếu hoặc không hợp lệ. Hiện chỉ dùng bản ghi trước đây.",
    feedRelation:
      "Khoảng từ bú đến ngủ gần đây: khoảng {min}–{max} (bản ghi {days} ngày). Chỉ mô tả mối liên hệ, không tự động rút ngắn khoảng thức.",
    equation: "Giờ ngủ ước tính = lần thức dậy cuối + khoảng thức cá nhân hóa.",
    method:
      "Dùng 5 ngày lịch đã hoàn tất gần nhất, có khoảng dùng được ở ít nhất 3 ngày. Bản ghi mới hơn có trọng số cao hơn. Ưu tiên bản ghi cùng thời điểm trong ngày nếu đủ dữ liệu.",
    blend:
      "Bản ghi cá nhân đóng góp 80% và tham khảo chung theo tuổi 20%, điều chỉnh theo tuổi tối đa 15 phút. Đây là quy tắc ước tính của sản phẩm, chưa được kiểm chứng lâm sàng.",
    noAdjustment:
      "Không rút ngắn khoảng thức chỉ vì vừa bú, vào chiều tối hay hôm nay ghi ít giấc ngủ hơn. Bản ghi không thể cho biết bé có buồn ngủ hay không.",
    caution:
      "Ưu tiên dấu hiệu buồn ngủ và đói. Không đánh thức, trì hoãn cho bú hay cố giữ bé thức. Bản ghi bị thiếu ảnh hưởng đến ước tính. Với bé sinh non hoặc có chỉ dẫn y tế riêng, hãy diễn giải cùng đội ngũ chăm sóc.",
    clinic: "Cleveland Clinic · Tham khảo khoảng thức",
    raisingChildren: "Raising Children · Dấu hiệu buồn ngủ",
    morning: "Thời điểm trong bản ghi: buổi sáng",
    afternoon: "Thời điểm trong bản ghi: buổi chiều",
    evening: "Thời điểm trong bản ghi: chiều tối",
    allDay: "Thời điểm trong bản ghi: cả ngày",
    previous: "Khoảng tham khảo đã qua",
    referenceOnly:
      "Đây là khoảng thời gian tham khảo, không phải lịch phải tuân theo.",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(messages).map(([key, [, english]]) => [
    english,
    key as TextKey,
  ]),
);

export function sleepPredictionEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? sleepPredictionOverrides[locale][key] : undefined;
}
