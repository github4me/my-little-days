import type { SupportedLocale } from "../locales";

// Keep the educational reference separate from descriptions of logged sleep.
// Semantic keys make the long, safety-sensitive messages easier to compare.
const messages = {
  title: ["睡眠建议", "Sleep guidance"],
  nextNapWindow: ["下一次小睡参考", "Next nap window"],
  checkRecordsFirst: ["先核对记录", "Check records first"],
  noReferenceWindow: ["暂无参考时间窗", "No reference window"],
  todaySleep: ["今日睡眠", "Today's sleep"],
  recordedLegend: ["实线：已记录睡眠", "Solid: recorded sleep"],
  estimatedLegend: ["虚线：预计入睡窗口", "Dashed: estimated start window"],
  recordedToday: ["今天已记录{duration}", "Recorded today: {duration}"],
  includesRunningTimer: ["包含进行中的计时", "Includes the running timer"],
  completedDaytime: [
    "白天已结束{count}段",
    "Completed daytime segments: {count}",
  ],
  referenceAndChanges: [
    "月龄参考与近期变化",
    "Age reference and recent changes",
  ],
  todayTimeDetails: ["今日时间明细", "Today's time details"],
  actualDayHours: [
    "时间环按今天实际{hours}小时显示。",
    "The ring shows today's actual {hours} hours.",
  ],
  recordedInterval: ["已记录：{start}–{end}", "Recorded: {start}–{end}"],
  runningInterval: ["进行中：{start}–{end}", "Running: {start}–{end}"],
  currentTime: ["当前时间{time}", "Current time {time}"],
  noSleepToday: ["尚无今日睡眠记录", "No sleep recorded today"],
  ringDescription: [
    "时间环显示今天已记录的睡眠和预计入睡窗口；具体时间见今日时间明细。",
    "The ring shows today's recorded sleep and estimated start windows. See Today's time details for exact times.",
  ],
  available: [
    "这些时间窗来自近期记录，不是必须完成的作息。",
    "These windows come from recent records, not a schedule to meet.",
  ],
  invalidAge: [
    "请先在宝宝档案中填写有效的出生日期。",
    "Enter a valid date of birth in your baby's profile first.",
  ],
  confirmationRequired: [
    "核对记录并确认适用条件后，可查看今天的参考时间窗。",
    "Check the records and eligibility conditions to view today's reference windows.",
  ],
  ongoingSleep: [
    "睡眠计时仍在进行，结束记录后再估算剩余时间窗。",
    "A sleep timer is running. Finish the record before estimating remaining windows.",
  ],
  insufficientHistory: [
    "近期可用记录不足。每个时间窗至少需要近7天中5天的相应白天记录。",
    "Not enough recent records. Each window needs a corresponding daytime record on at least 5 of the last 7 days.",
  ],
  irregularPattern: [
    "近期入睡时间差异较大，暂不排具体时间；继续观察宝宝的困倦信号。",
    "Recent sleep start times vary too much to suggest times. Keep watching for your baby's sleepy cues.",
  ],
  todayDiffers: [
    "今天的记录与近期节奏不同，暂不沿用后续时间窗；请按宝宝当下需要安排。",
    "Today's records differ from the recent pattern, so later windows are withheld. Follow your baby's needs now.",
  ],
  noUpcomingWindow: [
    "今天没有可可靠列出的后续时间窗；这不表示宝宝不需要再睡。",
    "No further windows can be reliably listed today. This does not mean your baby needs no more sleep.",
  ],
  invalidNow: [
    "设备日期无效，请检查系统时间。",
    "The device date is invalid. Check the system time.",
  ],
  ageReference: ["月龄参考", "Age reference"],
  ageMonths: ["{months}个月 · 月龄参考", "{months} months · Age reference"],
  totalHours: [
    "全天{min}–{max}小时（含小睡）",
    "{min}–{max} hours in 24 hours, including naps",
  ],
  underFour: [
    "不足4个月，睡眠差异很大，不设固定时长或作息目标。",
    "Under 4 months, sleep varies greatly. No fixed duration or schedule target is set.",
  ],
  noRange: [
    "当前月龄暂无内置睡眠范围，请向儿童保健护士或医生咨询。",
    "No built-in sleep range is available for this age. Ask a child health nurse or doctor.",
  ],
  napCount: [
    "白天常见{min}–{max}次小睡",
    "Common daytime pattern: {min}–{max} naps",
  ],
  napSingleCount: [
    "白天常见{count}次小睡",
    "Common daytime nap count: {count}",
  ],
  napUpTo: [
    "每次可达{duration}，也可能更短",
    "Each may last up to {duration}, or be shorter",
  ],
  napDuration: ["每次约{min}–{max}", "About {min}–{max} per nap"],
  openProfile: ["打开宝宝档案", "Open baby profile"],
  referenceCaution: [
    "这是常见范围，不是达标任务。早产宝宝或有个别医嘱时，请与照护团队一起解读。",
    "These are common ranges, not goals to meet. For a baby born prematurely or with individual medical advice, interpret them with your care team.",
  ],
  recentTitle: ["近期已记录睡眠", "Recent recorded sleep"],
  coverage: [
    "近7天有{recent}天记录；前7天有{previous}天记录",
    "Days with records: {recent} in the last 7; {previous} in the previous 7",
  ],
  noHistory: [
    "暂无已结束的睡眠记录，继续记录后再查看变化。",
    "No completed sleep records yet. Keep recording to see changes.",
  ],
  average: [
    "有记录的日期，平均每天已记录{duration}",
    "Average recorded per day with records: {duration}",
  ],
  daytimeAverage: [
    "白天记录平均{count}段／有记录日",
    "Average daytime segments: {count} per day with records",
  ],
  insufficientComparison: [
    "两个阶段各有至少5天记录后，再显示时长变化。",
    "Duration changes appear when each period has at least 5 days with records.",
  ],
  similar: [
    "两个阶段的日均已记录时长相近。",
    "Average daily recorded duration is similar in both periods.",
  ],
  more: [
    "比前7天的日均已记录时长多{duration}",
    "Average daily recorded duration is {duration} longer than in the previous 7 days",
  ],
  less: [
    "比前7天的日均已记录时长少{duration}",
    "Average daily recorded duration is {duration} shorter than in the previous 7 days",
  ],
  incomplete: [
    "有记录不代表记录完整；漏记不算零睡眠。今天和进行中的计时不参与历史均值。",
    "Having records does not mean they are complete; missing records are not zero sleep. Today and running timers are excluded from historical averages.",
  ],
  todayTitle: ["今天的小睡时间窗", "Today's nap windows"],
  cuesFirst: [
    "仅估算07:00–19:00内开始并结束的睡眠。以困倦和饥饿信号为先，不为匹配时间窗叫醒、延后喂养或强行保持清醒。",
    "Only sleep starting and ending between 07:00 and 19:00 is estimated. Follow sleepy and hunger cues first. Never wake your baby, delay feeds or keep them awake to match a window.",
  ],
  eligibility: [
    "启用前确认：近期7天及今天的睡眠已核对、无明显漏记；宝宝非早产，且没有个别睡眠或喂养医嘱。",
    "Before enabling, confirm: sleep records for the last 7 days and today are checked with no obvious gaps; your baby was not born prematurely and has no individual sleep or feeding medical advice.",
  ],
  confirmed: ["已核对，显示估算", "Checked — show estimates"],
  window: ["第{count}段参考：{start}–{end}", "Window {count}: {start}–{end}"],
  historicalDuration: [
    "近期单次记录约{min}–{max}",
    "Recent recorded duration per segment: about {min}–{max}",
  ],
  historicalSingleDuration: [
    "近期单次记录约{duration}",
    "Recent recorded duration per segment: about {duration}",
  ],
  supportingDays: [
    "依据近7天中{count}天的同序号记录",
    "Based on the same-order segment on {count} of the last 7 days",
  ],
  disclaimer: [
    "这是本机记录的统计估算，不是临床验证的预测或医疗建议；若持续担心睡眠，请咨询儿童保健护士或医生。",
    "This is a statistical estimate from records on this device, not a clinically validated prediction or medical advice. If sleep concerns persist, ask a child health nurse or doctor.",
  ],
  methodTitle: ["依据与计算方式", "Sources and calculations"],
  referenceMethod: [
    "全天时长参考来自AASM；小睡次数和单次时长来自Raising Children。个体差异很大，不会用近期偏短的记录降低年龄参考。",
    "24-hour duration references come from AASM; nap counts and durations come from Raising Children. Individual variation is large. Shorter recent records never lower the age reference.",
  ],
  calculationMethod: [
    "本地统计最近7个完整日历日，与之前7天比较。重叠睡眠去重；白天仅统计07:00–19:00内开始并结束的记录，不等同于生理睡眠周期。",
    "Local analysis compares the last 7 complete calendar days with the previous 7. Overlapping sleep is counted once. Daytime segments must start and end between 07:00 and 19:00; they are not physiological sleep cycles.",
  ],
  windowMethod: [
    "按每天白天记录的先后顺序估算。每段至少有5天依据；开始时间采用中间一半记录的范围并向外取整至15分钟，最窄30分钟。分散过大、今天节奏不同或时间已过时不硬排。",
    "Estimates follow the order of each day's daytime records. Each segment needs at least 5 supporting days. Start windows use the middle half of recorded times, rounded outwards to 15 minutes, with a 30-minute minimum width. Widely varying, mismatched or past windows are not forced into a schedule.",
  ],
  localMethod: [
    "时间窗与时长来自历史记录，不是概率保证。夜睡、小睡分类和旅行时区变化可能影响结果；所有计算在本机完成，不上传给AI。",
    "Windows and durations come from past records, not probability guarantees. Night sleep, nap classification and time zone changes during travel may affect results. All calculations stay on this device; nothing is sent to AI.",
  ],
  aasmSource: ["AASM · 全天睡眠参考", "AASM · 24-hour sleep reference"],
  infantSource: [
    "Raising Children · 婴儿睡眠",
    "Raising Children · Baby sleep",
  ],
  toddlerSource: [
    "Raising Children · 幼儿睡眠",
    "Raising Children · Toddler sleep",
  ],
  linkError: [
    "暂时无法打开资料链接，请稍后重试。",
    "Unable to open the source link. Try again later.",
  ],
} as const;

type TextKey = keyof typeof messages;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

export const sleepGuidanceEnglish: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.values(messages).map(([source, english]) => [source, english]),
  );

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    title: "睡眠建議",
    nextNapWindow: "下一次小睡參考",
    checkRecordsFirst: "先核對紀錄",
    noReferenceWindow: "暫無參考時間窗",
    todaySleep: "今日睡眠",
    recordedLegend: "實線：已記錄睡眠",
    estimatedLegend: "虛線：預計入睡窗口",
    recordedToday: "今天已記錄{duration}",
    includesRunningTimer: "包含進行中的計時",
    completedDaytime: "白天已結束{count}段",
    referenceAndChanges: "月齡參考與近期變化",
    todayTimeDetails: "今日時間明細",
    actualDayHours: "時間環按今天實際{hours}小時顯示。",
    recordedInterval: "已記錄：{start}–{end}",
    runningInterval: "進行中：{start}–{end}",
    currentTime: "目前時間{time}",
    noSleepToday: "尚無今日睡眠紀錄",
    ringDescription:
      "時間環顯示今天已記錄的睡眠和預計入睡窗口；具體時間見今日時間明細。",
    available: "這些時間窗來自近期紀錄，不是必須完成的作息。",
    invalidAge: "請先在寶寶檔案中填寫有效的出生日期。",
    confirmationRequired: "核對紀錄並確認適用條件後，可查看今天的參考時間窗。",
    ongoingSleep: "睡眠計時仍在進行，結束紀錄後再估算剩餘時間窗。",
    insufficientHistory:
      "近期可用紀錄不足。每個時間窗至少需要近7天中5天的相應白天紀錄。",
    irregularPattern:
      "近期入睡時間差異較大，暫不排具體時間；繼續觀察寶寶的睏倦訊號。",
    todayDiffers:
      "今天的紀錄與近期節奏不同，暫不沿用後續時間窗；請按寶寶當下需要安排。",
    noUpcomingWindow:
      "今天沒有可可靠列出的後續時間窗；這不表示寶寶不需要再睡。",
    invalidNow: "裝置日期無效，請檢查系統時間。",
    ageReference: "月齡參考",
    ageMonths: "{months}個月 · 月齡參考",
    totalHours: "全天{min}–{max}小時（含小睡）",
    underFour: "不足4個月，睡眠差異很大，不設固定時長或作息目標。",
    noRange: "目前月齡暫無內建睡眠範圍，請向兒童保健護理師或醫生諮詢。",
    napCount: "白天常見{min}–{max}次小睡",
    napSingleCount: "白天常見{count}次小睡",
    napUpTo: "每次可達{duration}，也可能更短",
    napDuration: "每次約{min}–{max}",
    openProfile: "開啟寶寶檔案",
    referenceCaution:
      "這是常見範圍，不是達標任務。早產寶寶或有個別醫囑時，請與照護團隊一起解讀。",
    recentTitle: "近期已記錄睡眠",
    coverage: "近7天有{recent}天紀錄；前7天有{previous}天紀錄",
    noHistory: "暫無已結束的睡眠紀錄，繼續記錄後再查看變化。",
    average: "有紀錄的日期，平均每天已記錄{duration}",
    daytimeAverage: "白天紀錄平均{count}段／有紀錄日",
    insufficientComparison: "兩個階段各有至少5天紀錄後，再顯示時長變化。",
    similar: "兩個階段的日均已記錄時長相近。",
    more: "比前7天的日均已記錄時長多{duration}",
    less: "比前7天的日均已記錄時長少{duration}",
    incomplete:
      "有紀錄不代表紀錄完整；漏記不算零睡眠。今天和進行中的計時不參與歷史均值。",
    todayTitle: "今天的小睡時間窗",
    cuesFirst:
      "僅估算07:00–19:00內開始並結束的睡眠。以睏倦和飢餓訊號為先，不為配合時間窗叫醒、延後餵養或強行保持清醒。",
    eligibility:
      "啟用前確認：近期7天及今天的睡眠已核對、無明顯漏記；寶寶非早產，且沒有個別睡眠或餵養醫囑。",
    confirmed: "已核對，顯示估算",
    window: "第{count}段參考：{start}–{end}",
    historicalDuration: "近期單次紀錄約{min}–{max}",
    historicalSingleDuration: "近期單次紀錄約{duration}",
    supportingDays: "依據近7天中{count}天的同序號紀錄",
    disclaimer:
      "這是本機紀錄的統計估算，不是臨床驗證的預測或醫療建議；若持續擔心睡眠，請諮詢兒童保健護理師或醫生。",
    methodTitle: "依據與計算方式",
    referenceMethod:
      "全天時長參考來自AASM；小睡次數和單次時長來自Raising Children。個體差異很大，不會用近期偏短的紀錄降低年齡參考。",
    calculationMethod:
      "本機統計最近7個完整日曆日，與之前7天比較。重疊睡眠去重；白天僅統計07:00–19:00內開始並結束的紀錄，不等同於生理睡眠週期。",
    windowMethod:
      "按每天白天紀錄的先後順序估算。每段至少有5天依據；開始時間採用中間一半紀錄的範圍並向外取整至15分鐘，最窄30分鐘。分散過大、今天節奏不同或時間已過時不硬排。",
    localMethod:
      "時間窗與時長來自歷史紀錄，不是機率保證。夜睡、小睡分類和旅行時區變化可能影響結果；所有計算在本機完成，不上傳給AI。",
    aasmSource: "AASM · 全天睡眠參考",
    infantSource: "Raising Children · 嬰兒睡眠",
    toddlerSource: "Raising Children · 幼兒睡眠",
    linkError: "暫時無法開啟資料連結，請稍後重試。",
  },
  fr: {
    title: "Repères de sommeil",
    nextNapWindow: "Prochaine plage de sieste",
    checkRecordsFirst: "Vérifiez d’abord les enregistrements",
    noReferenceWindow: "Aucune plage indicative",
    todaySleep: "Sommeil du jour",
    recordedLegend: "Trait plein : sommeil enregistré",
    estimatedLegend: "Pointillés : plage de début estimée",
    recordedToday: "Enregistré aujourd’hui : {duration}",
    includesRunningTimer: "Inclut le minuteur en cours",
    completedDaytime: "Segments diurnes terminés : {count}",
    referenceAndChanges: "Repères selon l’âge et changements récents",
    todayTimeDetails: "Détail des horaires du jour",
    actualDayHours:
      "L’anneau représente les {hours} heures réelles de cette journée.",
    recordedInterval: "Enregistré : {start}–{end}",
    runningInterval: "En cours : {start}–{end}",
    currentTime: "Heure actuelle : {time}",
    noSleepToday: "Aucun sommeil enregistré aujourd’hui",
    ringDescription:
      "L’anneau montre le sommeil enregistré aujourd’hui et les plages de début estimées. Consultez le détail des horaires du jour pour les heures exactes.",
    available:
      "Ces plages viennent des enregistrements récents, pas d’un programme à respecter.",
    invalidAge:
      "Renseignez d’abord une date de naissance valide dans le profil de bébé.",
    confirmationRequired:
      "Vérifiez les enregistrements et les conditions d’utilisation pour afficher les plages indicatives du jour.",
    ongoingSleep:
      "Un minuteur de sommeil est en cours. Terminez l’enregistrement avant d’estimer les plages restantes.",
    insufficientHistory:
      "Enregistrements récents insuffisants. Chaque plage nécessite un enregistrement diurne correspondant pour au moins 5 des 7 derniers jours.",
    irregularPattern:
      "Les heures d’endormissement varient trop pour proposer des horaires. Continuez à observer les signes de fatigue de bébé.",
    todayDiffers:
      "Les enregistrements du jour diffèrent du rythme récent : les plages suivantes ne sont pas affichées. Suivez les besoins actuels de bébé.",
    noUpcomingWindow:
      "Aucune autre plage ne peut être indiquée de manière fiable aujourd’hui. Cela ne signifie pas que bébé n’a plus besoin de dormir.",
    invalidNow:
      "La date de l’appareil est invalide. Vérifiez l’heure du système.",
    ageReference: "Repères selon l’âge",
    ageMonths: "{months} mois · Repères selon l’âge",
    totalHours: "{min}–{max} heures sur 24, siestes comprises",
    underFour:
      "Avant 4 mois, le sommeil varie beaucoup. Aucun objectif fixe de durée ou d’horaires n’est établi.",
    noRange:
      "Aucun repère de durée intégré pour cet âge. Consultez un professionnel de santé infantile ou un médecin.",
    napCount: "Rythme diurne courant : {min}–{max} siestes",
    napSingleCount: "Nombre courant de siestes diurnes : {count}",
    napUpTo: "Jusqu’à {duration} par sieste, parfois moins",
    napDuration: "Environ {min}–{max} par sieste",
    openProfile: "Ouvrir le profil de bébé",
    referenceCaution:
      "Ce sont des plages courantes, pas des objectifs. En cas de prématurité ou de consignes médicales individuelles, interprétez-les avec l’équipe soignante.",
    recentTitle: "Sommeil récemment enregistré",
    coverage:
      "Jours avec enregistrements : {recent} sur les 7 derniers ; {previous} sur les 7 précédents",
    noHistory:
      "Aucun enregistrement de sommeil terminé. Continuez à enregistrer pour voir les changements.",
    average: "Moyenne enregistrée par jour avec des données : {duration}",
    daytimeAverage:
      "Segments diurnes moyens : {count} par jour avec des données",
    insufficientComparison:
      "Les variations de durée s’affichent quand chaque période compte au moins 5 jours avec des données.",
    similar:
      "La durée quotidienne moyenne enregistrée est similaire sur les deux périodes.",
    more: "Durée quotidienne moyenne enregistrée : {duration} de plus que les 7 jours précédents",
    less: "Durée quotidienne moyenne enregistrée : {duration} de moins que les 7 jours précédents",
    incomplete:
      "La présence de données ne garantit pas leur exhaustivité ; un oubli n’est pas un sommeil nul. Aujourd’hui et les minuteurs en cours sont exclus des moyennes historiques.",
    todayTitle: "Plages de sieste du jour",
    cuesFirst:
      "Seul le sommeil commençant et finissant entre 07:00 et 19:00 est estimé. Les signes de fatigue et de faim priment. Ne réveillez jamais bébé, ne retardez pas les repas et ne le maintenez pas éveillé pour respecter une plage.",
    eligibility:
      "Avant d’activer, confirmez : les enregistrements des 7 derniers jours et d’aujourd’hui sont vérifiés, sans oubli manifeste ; bébé n’est pas né prématurément et n’a pas de consignes médicales individuelles de sommeil ou d’alimentation.",
    confirmed: "Vérifié — afficher les estimations",
    window: "Plage {count} : {start}–{end}",
    historicalDuration:
      "Durée récente enregistrée par segment : environ {min}–{max}",
    historicalSingleDuration:
      "Durée récente enregistrée par segment : environ {duration}",
    supportingDays:
      "D’après le segment de même rang sur {count} des 7 derniers jours",
    disclaimer:
      "Estimation statistique à partir des enregistrements de cet appareil, et non prédiction validée cliniquement ou avis médical. Si vos inquiétudes persistent, consultez un professionnel de santé infantile ou un médecin.",
    methodTitle: "Sources et calculs",
    referenceMethod:
      "Les repères sur 24 heures viennent de l’AASM ; le nombre et la durée des siestes, de Raising Children. Les variations individuelles sont importantes. Des enregistrements récents plus courts n’abaissent jamais les repères d’âge.",
    calculationMethod:
      "L’analyse locale compare les 7 derniers jours calendaires complets aux 7 précédents. Les chevauchements ne sont comptés qu’une fois. Les segments diurnes commencent et finissent entre 07:00 et 19:00 ; ce ne sont pas des cycles physiologiques de sommeil.",
    windowMethod:
      "Les estimations suivent l’ordre des enregistrements diurnes de chaque jour. Chaque segment nécessite au moins 5 jours de données. Les plages de début couvrent la moitié centrale des horaires enregistrés, arrondies vers l’extérieur à 15 minutes, avec au moins 30 minutes de largeur. Les plages trop variables, décalées ou passées ne sont pas imposées.",
    localMethod:
      "Plages et durées viennent des données passées, sans garantie probabiliste. Le sommeil nocturne, le classement des siestes et les changements de fuseau en voyage peuvent influencer les résultats. Tous les calculs restent sur l’appareil ; rien n’est envoyé à une IA.",
    aasmSource: "AASM · Repères de sommeil sur 24 heures",
    infantSource: "Raising Children · Sommeil du nourrisson",
    toddlerSource: "Raising Children · Sommeil du jeune enfant",
    linkError: "Impossible d’ouvrir la source. Réessayez plus tard.",
  },
  de: {
    title: "Schlaforientierung",
    nextNapWindow: "Nächstes Nickerchen-Zeitfenster",
    checkRecordsFirst: "Zuerst Aufzeichnungen prüfen",
    noReferenceWindow: "Kein Orientierungsfenster",
    todaySleep: "Heutiger Schlaf",
    recordedLegend: "Durchgezogen: erfasster Schlaf",
    estimatedLegend: "Gestrichelt: geschätztes Einschlaffenster",
    recordedToday: "Heute erfasst: {duration}",
    includesRunningTimer: "Einschließlich des laufenden Timers",
    completedDaytime: "Abgeschlossene Tagesabschnitte: {count}",
    referenceAndChanges: "Altersrichtwerte und jüngste Veränderungen",
    todayTimeDetails: "Heutige Zeitangaben",
    actualDayHours:
      "Der Ring zeigt die tatsächlichen {hours} Stunden des heutigen Tages.",
    recordedInterval: "Erfasst: {start}–{end}",
    runningInterval: "Laufend: {start}–{end}",
    currentTime: "Aktuelle Uhrzeit: {time}",
    noSleepToday: "Heute noch kein Schlaf erfasst",
    ringDescription:
      "Der Ring zeigt den heute erfassten Schlaf und geschätzte Einschlaffenster. Die genauen Uhrzeiten findest du unter Heutige Zeitangaben.",
    available:
      "Diese Zeitfenster stammen aus jüngsten Aufzeichnungen, nicht aus einem einzuhaltenden Plan.",
    invalidAge: "Trage zuerst ein gültiges Geburtsdatum im Babyprofil ein.",
    confirmationRequired:
      "Prüfe die Aufzeichnungen und Voraussetzungen, um die heutigen Orientierungsfenster zu sehen.",
    ongoingSleep:
      "Ein Schlaftimer läuft noch. Beende die Aufzeichnung, bevor weitere Zeitfenster geschätzt werden.",
    insufficientHistory:
      "Zu wenige aktuelle Aufzeichnungen. Jedes Fenster braucht eine entsprechende Tagesaufzeichnung an mindestens 5 der letzten 7 Tage.",
    irregularPattern:
      "Die Einschlafzeiten schwanken zu stark für Zeitvorschläge. Achte weiter auf die Müdigkeitssignale deines Babys.",
    todayDiffers:
      "Die heutigen Aufzeichnungen weichen vom jüngsten Rhythmus ab. Weitere Zeitfenster werden daher nicht angezeigt. Richte dich nach den aktuellen Bedürfnissen deines Babys.",
    noUpcomingWindow:
      "Für heute lassen sich keine weiteren verlässlichen Fenster angeben. Das heißt nicht, dass dein Baby keinen weiteren Schlaf braucht.",
    invalidNow: "Das Gerätedatum ist ungültig. Prüfe die Systemzeit.",
    ageReference: "Altersbezogene Richtwerte",
    ageMonths: "{months} Monate · Altersbezogene Richtwerte",
    totalHours: "{min}–{max} Stunden in 24 Stunden, einschließlich Tagschlaf",
    underFour:
      "Unter 4 Monaten ist Schlaf sehr unterschiedlich. Es werden keine festen Dauer- oder Zeitplanziele gesetzt.",
    noRange:
      "Für dieses Alter ist kein Schlafbereich hinterlegt. Frage eine Fachkraft für Kindergesundheit oder ärztliches Fachpersonal.",
    napCount: "Häufiges Tagesmuster: {min}–{max} Nickerchen",
    napSingleCount: "Häufige Anzahl an Nickerchen tagsüber: {count}",
    napUpTo: "Jeweils bis zu {duration}, auch kürzer möglich",
    napDuration: "Etwa {min}–{max} pro Nickerchen",
    openProfile: "Babyprofil öffnen",
    referenceCaution:
      "Dies sind häufige Bereiche, keine Zielvorgaben. Bei Frühgeburt oder individuellen ärztlichen Vorgaben bitte gemeinsam mit dem Betreuungsteam einordnen.",
    recentTitle: "Kürzlich erfasster Schlaf",
    coverage:
      "Tage mit Aufzeichnungen: {recent} in den letzten 7; {previous} in den vorherigen 7",
    noHistory:
      "Noch keine abgeschlossenen Schlafaufzeichnungen. Erfasse weiter, um Veränderungen zu sehen.",
    average: "Durchschnittlich erfasst pro Tag mit Daten: {duration}",
    daytimeAverage: "Tagesabschnitte im Mittel: {count} pro Tag mit Daten",
    insufficientComparison:
      "Daueränderungen erscheinen, sobald beide Zeiträume mindestens 5 Tage mit Aufzeichnungen haben.",
    similar:
      "Die täglich durchschnittlich erfasste Dauer ist in beiden Zeiträumen ähnlich.",
    more: "Täglich durchschnittlich erfasste Dauer: {duration} länger als in den vorherigen 7 Tagen",
    less: "Täglich durchschnittlich erfasste Dauer: {duration} kürzer als in den vorherigen 7 Tagen",
    incomplete:
      "Vorhandene Daten sind nicht unbedingt vollständig; fehlende Einträge bedeuten nicht null Schlaf. Heute und laufende Timer zählen nicht zu historischen Mittelwerten.",
    todayTitle: "Heutige Nickerchen-Zeitfenster",
    cuesFirst:
      "Geschätzt wird nur Schlaf, der zwischen 07:00 und 19:00 beginnt und endet. Müdigkeits- und Hungersignale haben Vorrang. Wecke dein Baby nie, verzögere keine Mahlzeit und halte es nicht wach, um ein Fenster einzuhalten.",
    eligibility:
      "Vor dem Aktivieren bestätigen: Die Schlafaufzeichnungen der letzten 7 Tage und von heute sind ohne offensichtliche Lücken geprüft; dein Baby ist nicht zu früh geboren und hat keine individuellen ärztlichen Schlaf- oder Fütterungsvorgaben.",
    confirmed: "Geprüft — Schätzungen anzeigen",
    window: "Zeitfenster {count}: {start}–{end}",
    historicalDuration: "Jüngst erfasste Dauer pro Abschnitt: etwa {min}–{max}",
    historicalSingleDuration:
      "Jüngst erfasste Dauer pro Abschnitt: etwa {duration}",
    supportingDays:
      "Basierend auf dem Abschnitt gleicher Reihenfolge an {count} der letzten 7 Tage",
    disclaimer:
      "Eine statistische Schätzung aus Aufzeichnungen dieses Geräts, keine klinisch validierte Vorhersage oder medizinische Beratung. Bei anhaltenden Schlafsorgen wende dich an eine Fachkraft für Kindergesundheit oder ärztliches Fachpersonal.",
    methodTitle: "Quellen und Berechnungen",
    referenceMethod:
      "24-Stunden-Richtwerte stammen von der AASM, Anzahl und Dauer der Nickerchen von Raising Children. Individuelle Unterschiede sind groß. Kürzere aktuelle Aufzeichnungen senken niemals die Altersrichtwerte.",
    calculationMethod:
      "Die lokale Auswertung vergleicht die letzten 7 vollständigen Kalendertage mit den vorherigen 7. Überlappender Schlaf zählt nur einmal. Tagesabschnitte müssen zwischen 07:00 und 19:00 beginnen und enden; sie sind keine physiologischen Schlafzyklen.",
    windowMethod:
      "Schätzungen folgen der Reihenfolge der Tagesaufzeichnungen. Jeder Abschnitt braucht mindestens 5 Belegtage. Startfenster umfassen die mittlere Hälfte der erfassten Uhrzeiten, nach außen auf 15 Minuten gerundet, mindestens 30 Minuten breit. Stark streuende, abweichende oder vergangene Fenster werden nicht erzwungen.",
    localMethod:
      "Zeitfenster und Dauer beruhen auf früheren Aufzeichnungen, ohne Wahrscheinlichkeitsgarantie. Nachtschlaf, Nickerchen-Zuordnung und Zeitzonenwechsel auf Reisen können Ergebnisse beeinflussen. Alle Berechnungen bleiben auf diesem Gerät; nichts geht an KI.",
    aasmSource: "AASM · Schlafrichtwerte für 24 Stunden",
    infantSource: "Raising Children · Babyschlaf",
    toddlerSource: "Raising Children · Kleinkindschlaf",
    linkError:
      "Quellenlink kann nicht geöffnet werden. Versuche es später erneut.",
  },
  it: {
    title: "Indicazioni sul sonno",
    nextNapWindow: "Fascia del prossimo sonnellino",
    checkRecordsFirst: "Verifica prima le registrazioni",
    noReferenceWindow: "Nessuna fascia indicativa",
    todaySleep: "Sonno di oggi",
    recordedLegend: "Linea continua: sonno registrato",
    estimatedLegend: "Tratteggio: fascia di inizio stimata",
    recordedToday: "Registrato oggi: {duration}",
    includesRunningTimer: "Include il timer attivo",
    completedDaytime: "Segmenti diurni completati: {count}",
    referenceAndChanges: "Riferimenti per età e cambiamenti recenti",
    todayTimeDetails: "Dettaglio degli orari di oggi",
    actualDayHours:
      "L’anello mostra le {hours} ore effettive della giornata di oggi.",
    recordedInterval: "Registrato: {start}–{end}",
    runningInterval: "In corso: {start}–{end}",
    currentTime: "Ora attuale: {time}",
    noSleepToday: "Nessun sonno registrato oggi",
    ringDescription:
      "L’anello mostra il sonno registrato oggi e le fasce di inizio stimate. Consulta Dettaglio degli orari di oggi per gli orari esatti.",
    available:
      "Queste fasce derivano dai dati recenti, non sono un programma da rispettare.",
    invalidAge:
      "Inserisci prima una data di nascita valida nel profilo del bambino.",
    confirmationRequired:
      "Verifica le registrazioni e le condizioni d’uso per vedere le fasce indicative di oggi.",
    ongoingSleep:
      "Un timer del sonno è attivo. Termina la registrazione prima di stimare le fasce rimanenti.",
    insufficientHistory:
      "Registrazioni recenti insufficienti. Ogni fascia richiede un segmento diurno corrispondente in almeno 5 degli ultimi 7 giorni.",
    irregularPattern:
      "Gli orari recenti di addormentamento variano troppo per suggerire orari. Continua a osservare i segnali di sonno del bambino.",
    todayDiffers:
      "Le registrazioni di oggi differiscono dal ritmo recente: le fasce successive non vengono mostrate. Segui i bisogni attuali del bambino.",
    noUpcomingWindow:
      "Oggi non è possibile indicare altre fasce affidabili. Questo non significa che il bambino non abbia più bisogno di dormire.",
    invalidNow:
      "La data del dispositivo non è valida. Controlla l’ora di sistema.",
    ageReference: "Riferimenti per età",
    ageMonths: "{months} mesi · Riferimenti per età",
    totalHours: "{min}–{max} ore nelle 24 ore, inclusi i sonnellini",
    underFour:
      "Sotto i 4 mesi il sonno varia molto. Non vengono fissati obiettivi di durata o orario.",
    noRange:
      "Nessun intervallo di sonno integrato per questa età. Consulta un professionista della salute infantile o un medico.",
    napCount: "Schema diurno comune: {min}–{max} sonnellini",
    napSingleCount: "Numero comune di sonnellini diurni: {count}",
    napUpTo: "Fino a {duration} ciascuno, talvolta meno",
    napDuration: "Circa {min}–{max} per sonnellino",
    openProfile: "Apri profilo del bambino",
    referenceCaution:
      "Sono intervalli comuni, non traguardi. In caso di prematurità o indicazioni mediche individuali, interpretali con il team curante.",
    recentTitle: "Sonno registrato di recente",
    coverage:
      "Giorni con dati: {recent} negli ultimi 7; {previous} nei 7 precedenti",
    noHistory:
      "Ancora nessuna registrazione del sonno completata. Continua a registrare per vedere i cambiamenti.",
    average: "Media registrata per giorno con dati: {duration}",
    daytimeAverage: "Segmenti diurni medi: {count} per giorno con dati",
    insufficientComparison:
      "Le variazioni di durata compaiono quando ogni periodo ha almeno 5 giorni con dati.",
    similar: "La durata media giornaliera registrata è simile nei due periodi.",
    more: "Durata media giornaliera registrata: {duration} in più rispetto ai 7 giorni precedenti",
    less: "Durata media giornaliera registrata: {duration} in meno rispetto ai 7 giorni precedenti",
    incomplete:
      "Avere dati non significa averli completi; una registrazione mancante non equivale a zero sonno. Oggi e i timer attivi sono esclusi dalle medie storiche.",
    todayTitle: "Fasce dei sonnellini di oggi",
    cuesFirst:
      "Si stima solo il sonno che inizia e finisce tra le 07:00 e le 19:00. Dai priorità ai segnali di sonno e fame. Non svegliare il bambino, non ritardare le poppate e non tenerlo sveglio per rispettare una fascia.",
    eligibility:
      "Prima di attivare, conferma: i dati sul sonno degli ultimi 7 giorni e di oggi sono verificati, senza lacune evidenti; il bambino non è nato prematuro e non ha indicazioni mediche individuali sul sonno o sull’alimentazione.",
    confirmed: "Verificato — mostra le stime",
    window: "Fascia {count}: {start}–{end}",
    historicalDuration:
      "Durata recente registrata per segmento: circa {min}–{max}",
    historicalSingleDuration:
      "Durata recente registrata per segmento: circa {duration}",
    supportingDays:
      "Basata sul segmento dello stesso ordine in {count} degli ultimi 7 giorni",
    disclaimer:
      "Stima statistica basata sui dati di questo dispositivo, non una previsione clinicamente validata né un consiglio medico. Se le preoccupazioni sul sonno persistono, consulta un professionista della salute infantile o un medico.",
    methodTitle: "Fonti e calcoli",
    referenceMethod:
      "I riferimenti sulle 24 ore provengono dall’AASM; numero e durata dei sonnellini da Raising Children. Le differenze individuali sono ampie. Registrazioni recenti più brevi non abbassano mai i riferimenti per età.",
    calculationMethod:
      "L’analisi locale confronta gli ultimi 7 giorni di calendario completi con i 7 precedenti. Il sonno sovrapposto si conta una sola volta. I segmenti diurni iniziano e finiscono tra le 07:00 e le 19:00; non sono cicli fisiologici del sonno.",
    windowMethod:
      "Le stime seguono l’ordine delle registrazioni diurne giornaliere. Ogni segmento richiede almeno 5 giorni di dati. Le fasce d’inizio comprendono la metà centrale degli orari registrati, arrotondata verso l’esterno a 15 minuti, con ampiezza minima di 30 minuti. Fasce molto variabili, non corrispondenti o già passate non vengono imposte.",
    localMethod:
      "Fasce e durate derivano da dati passati, senza garanzie probabilistiche. Sonno notturno, classificazione dei sonnellini e cambi di fuso in viaggio possono influire sui risultati. Tutti i calcoli restano sul dispositivo; nulla viene inviato all’IA.",
    aasmSource: "AASM · Riferimenti di sonno nelle 24 ore",
    infantSource: "Raising Children · Sonno del lattante",
    toddlerSource: "Raising Children · Sonno del bambino piccolo",
    linkError: "Impossibile aprire il link alla fonte. Riprova più tardi.",
  },
  es: {
    title: "Orientación sobre el sueño",
    nextNapWindow: "Franja de la próxima siesta",
    checkRecordsFirst: "Comprueba primero los registros",
    noReferenceWindow: "Sin franja orientativa",
    todaySleep: "Sueño de hoy",
    recordedLegend: "Línea continua: sueño registrado",
    estimatedLegend: "Línea discontinua: franja de inicio estimada",
    recordedToday: "Registrado hoy: {duration}",
    includesRunningTimer: "Incluye el temporizador activo",
    completedDaytime: "Segmentos diurnos finalizados: {count}",
    referenceAndChanges: "Referencias por edad y cambios recientes",
    todayTimeDetails: "Detalle de los horarios de hoy",
    actualDayHours:
      "El anillo muestra las {hours} horas reales del día de hoy.",
    recordedInterval: "Registrado: {start}–{end}",
    runningInterval: "En curso: {start}–{end}",
    currentTime: "Hora actual: {time}",
    noSleepToday: "Aún no hay sueño registrado hoy",
    ringDescription:
      "El anillo muestra el sueño registrado hoy y las franjas de inicio estimadas. Consulta Detalle de los horarios de hoy para ver las horas exactas.",
    available:
      "Estas franjas proceden de registros recientes; no son un horario obligatorio.",
    invalidAge:
      "Introduce primero una fecha de nacimiento válida en el perfil del bebé.",
    confirmationRequired:
      "Comprueba los registros y las condiciones de uso para ver las franjas orientativas de hoy.",
    ongoingSleep:
      "Hay un temporizador de sueño activo. Finaliza el registro antes de estimar las franjas restantes.",
    insufficientHistory:
      "No hay suficientes registros recientes. Cada franja necesita un registro diurno correspondiente en al menos 5 de los últimos 7 días.",
    irregularPattern:
      "Las horas recientes de inicio del sueño varían demasiado para sugerir horarios. Sigue observando las señales de sueño de tu bebé.",
    todayDiffers:
      "Los registros de hoy difieren del ritmo reciente, por lo que no se muestran las franjas posteriores. Sigue las necesidades actuales de tu bebé.",
    noUpcomingWindow:
      "Hoy no se pueden indicar más franjas fiables. Esto no significa que tu bebé no necesite dormir más.",
    invalidNow:
      "La fecha del dispositivo no es válida. Comprueba la hora del sistema.",
    ageReference: "Referencias por edad",
    ageMonths: "{months} meses · Referencias por edad",
    totalHours: "{min}–{max} horas en 24 horas, incluidas las siestas",
    underFour:
      "Antes de los 4 meses, el sueño varía mucho. No se fijan objetivos de duración ni horarios.",
    noRange:
      "No hay un intervalo de sueño incorporado para esta edad. Consulta con enfermería infantil o un médico.",
    napCount: "Patrón diurno habitual: {min}–{max} siestas",
    napSingleCount: "Número habitual de siestas diurnas: {count}",
    napUpTo: "Hasta {duration} por siesta, o menos",
    napDuration: "Unos {min}–{max} por siesta",
    openProfile: "Abrir el perfil del bebé",
    referenceCaution:
      "Son intervalos habituales, no metas. Si tu bebé nació prematuro o tiene indicaciones médicas individuales, interprétalos con su equipo sanitario.",
    recentTitle: "Sueño registrado recientemente",
    coverage:
      "Días con registros: {recent} en los últimos 7; {previous} en los 7 anteriores",
    noHistory:
      "Aún no hay registros de sueño finalizados. Sigue registrando para ver cambios.",
    average: "Media registrada por día con datos: {duration}",
    daytimeAverage: "Segmentos diurnos medios: {count} por día con datos",
    insufficientComparison:
      "Los cambios de duración aparecen cuando cada periodo tiene al menos 5 días con registros.",
    similar:
      "La duración media diaria registrada es similar en ambos periodos.",
    more: "Duración media diaria registrada: {duration} más que en los 7 días anteriores",
    less: "Duración media diaria registrada: {duration} menos que en los 7 días anteriores",
    incomplete:
      "Tener registros no significa que estén completos; un registro ausente no equivale a cero sueño. Hoy y los temporizadores activos no cuentan en las medias históricas.",
    todayTitle: "Franjas de siesta de hoy",
    cuesFirst:
      "Solo se estima el sueño que empieza y termina entre las 07:00 y las 19:00. Prioriza las señales de sueño y hambre. Nunca despiertes al bebé, retrases las tomas ni lo mantengas despierto para ajustarlo a una franja.",
    eligibility:
      "Antes de activar, confirma: los registros de sueño de los últimos 7 días y de hoy están revisados, sin omisiones evidentes; tu bebé no nació prematuro y no tiene indicaciones médicas individuales de sueño o alimentación.",
    confirmed: "Revisado — mostrar estimaciones",
    window: "Franja {count}: {start}–{end}",
    historicalDuration:
      "Duración reciente registrada por segmento: unos {min}–{max}",
    historicalSingleDuration:
      "Duración reciente registrada por segmento: unos {duration}",
    supportingDays:
      "Basada en el segmento del mismo orden de {count} de los últimos 7 días",
    disclaimer:
      "Es una estimación estadística de los registros de este dispositivo, no una predicción validada clínicamente ni consejo médico. Si la preocupación por el sueño persiste, consulta con enfermería infantil o un médico.",
    methodTitle: "Fuentes y cálculos",
    referenceMethod:
      "Las referencias de duración en 24 horas proceden de la AASM; el número y la duración de las siestas, de Raising Children. Las diferencias individuales son amplias. Registros recientes más cortos nunca reducen las referencias por edad.",
    calculationMethod:
      "El análisis local compara los últimos 7 días naturales completos con los 7 anteriores. El sueño solapado cuenta una sola vez. Los segmentos diurnos empiezan y terminan entre las 07:00 y las 19:00; no son ciclos fisiológicos del sueño.",
    windowMethod:
      "Las estimaciones siguen el orden de los registros diurnos de cada día. Cada segmento necesita al menos 5 días de datos. Las franjas de inicio abarcan la mitad central de las horas registradas, redondeada hacia fuera a 15 minutos, con una amplitud mínima de 30 minutos. No se fuerzan franjas muy variables, desajustadas o pasadas.",
    localMethod:
      "Franjas y duraciones proceden de registros pasados, sin garantías probabilísticas. El sueño nocturno, la clasificación de siestas y los cambios de zona horaria en viajes pueden influir. Todos los cálculos se hacen en este dispositivo; nada se envía a una IA.",
    aasmSource: "AASM · Referencias de sueño en 24 horas",
    infantSource: "Raising Children · Sueño del bebé",
    toddlerSource: "Raising Children · Sueño en niños pequeños",
    linkError: "No se pudo abrir el enlace a la fuente. Inténtalo más tarde.",
  },
  vi: {
    title: "Tham khảo giấc ngủ",
    nextNapWindow: "Khoảng giờ ngủ ngắn tiếp theo",
    checkRecordsFirst: "Kiểm tra bản ghi trước",
    noReferenceWindow: "Chưa có khoảng giờ tham khảo",
    todaySleep: "Giấc ngủ hôm nay",
    recordedLegend: "Nét liền: giấc ngủ đã ghi",
    estimatedLegend: "Nét đứt: khoảng giờ bắt đầu ước tính",
    recordedToday: "Đã ghi hôm nay: {duration}",
    includesRunningTimer: "Bao gồm bộ đếm đang chạy",
    completedDaytime: "Các đoạn ban ngày đã kết thúc: {count}",
    referenceAndChanges: "Tham khảo theo tuổi và thay đổi gần đây",
    todayTimeDetails: "Chi tiết thời gian hôm nay",
    actualDayHours: "Vòng thời gian hiển thị {hours} giờ thực tế của hôm nay.",
    recordedInterval: "Đã ghi: {start}–{end}",
    runningInterval: "Đang diễn ra: {start}–{end}",
    currentTime: "Giờ hiện tại: {time}",
    noSleepToday: "Chưa ghi giấc ngủ nào hôm nay",
    ringDescription:
      "Vòng thời gian hiển thị giấc ngủ đã ghi hôm nay và các khoảng giờ bắt đầu ước tính. Xem Chi tiết thời gian hôm nay để biết giờ chính xác.",
    available:
      "Các khoảng giờ này dựa trên bản ghi gần đây, không phải lịch bắt buộc phải theo.",
    invalidAge: "Trước tiên hãy nhập ngày sinh hợp lệ trong hồ sơ của bé.",
    confirmationRequired:
      "Kiểm tra bản ghi và xác nhận điều kiện áp dụng để xem khoảng giờ tham khảo hôm nay.",
    ongoingSleep:
      "Bộ đếm giấc ngủ vẫn đang chạy. Hãy kết thúc bản ghi trước khi ước tính các khoảng giờ còn lại.",
    insufficientHistory:
      "Chưa đủ bản ghi gần đây. Mỗi khoảng giờ cần bản ghi ban ngày tương ứng ở ít nhất 5 trong 7 ngày qua.",
    irregularPattern:
      "Giờ bắt đầu ngủ gần đây khác nhau quá nhiều để gợi ý giờ cụ thể. Hãy tiếp tục quan sát dấu hiệu buồn ngủ của bé.",
    todayDiffers:
      "Bản ghi hôm nay khác nhịp gần đây nên tạm không hiển thị các khoảng giờ tiếp theo. Hãy theo nhu cầu hiện tại của bé.",
    noUpcomingWindow:
      "Hôm nay không thể liệt kê thêm khoảng giờ đáng tin cậy. Điều này không có nghĩa là bé không cần ngủ thêm.",
    invalidNow: "Ngày trên thiết bị không hợp lệ. Hãy kiểm tra giờ hệ thống.",
    ageReference: "Tham khảo theo tuổi",
    ageMonths: "{months} tháng · Tham khảo theo tuổi",
    totalHours: "{min}–{max} giờ trong 24 giờ, gồm giấc ngủ ngắn",
    underFour:
      "Dưới 4 tháng, giấc ngủ khác biệt rất nhiều. Không đặt mục tiêu thời lượng hay lịch cố định.",
    noRange:
      "Chưa có khoảng thời lượng tích hợp cho độ tuổi này. Hãy hỏi điều dưỡng chăm sóc trẻ hoặc bác sĩ.",
    napCount: "Thường có {min}–{max} giấc ngủ ngắn ban ngày",
    napSingleCount: "Số giấc ngủ ngắn ban ngày thường gặp: {count}",
    napUpTo: "Mỗi giấc có thể đến {duration}, hoặc ngắn hơn",
    napDuration: "Mỗi giấc khoảng {min}–{max}",
    openProfile: "Mở hồ sơ của bé",
    referenceCaution:
      "Đây là khoảng thường gặp, không phải mục tiêu phải đạt. Nếu bé sinh non hoặc có chỉ định y tế riêng, hãy cùng nhóm chăm sóc diễn giải.",
    recentTitle: "Giấc ngủ đã ghi gần đây",
    coverage:
      "Số ngày có bản ghi: {recent} trong 7 ngày qua; {previous} trong 7 ngày trước đó",
    noHistory:
      "Chưa có bản ghi giấc ngủ đã kết thúc. Tiếp tục ghi để xem thay đổi.",
    average: "Trung bình đã ghi mỗi ngày có dữ liệu: {duration}",
    daytimeAverage: "Trung bình {count} đoạn ban ngày mỗi ngày có dữ liệu",
    insufficientComparison:
      "Thay đổi thời lượng sẽ hiển thị khi mỗi giai đoạn có ít nhất 5 ngày có bản ghi.",
    similar:
      "Thời lượng trung bình mỗi ngày đã ghi tương tự nhau trong hai giai đoạn.",
    more: "Thời lượng trung bình mỗi ngày đã ghi dài hơn {duration} so với 7 ngày trước đó",
    less: "Thời lượng trung bình mỗi ngày đã ghi ngắn hơn {duration} so với 7 ngày trước đó",
    incomplete:
      "Có bản ghi không có nghĩa là đầy đủ; thiếu bản ghi không phải là không ngủ. Hôm nay và bộ đếm đang chạy không được tính vào trung bình lịch sử.",
    todayTitle: "Khoảng giờ ngủ ngắn hôm nay",
    cuesFirst:
      "Chỉ ước tính giấc ngủ bắt đầu và kết thúc trong 07:00–19:00. Ưu tiên dấu hiệu buồn ngủ và đói. Không đánh thức bé, trì hoãn cho bú hoặc cố giữ bé thức để khớp khoảng giờ.",
    eligibility:
      "Trước khi bật, xác nhận: đã kiểm tra giấc ngủ của 7 ngày qua và hôm nay, không thiếu rõ rệt; bé không sinh non và không có chỉ định y tế riêng về ngủ hoặc cho ăn.",
    confirmed: "Đã kiểm tra — hiện ước tính",
    window: "Khoảng giờ {count}: {start}–{end}",
    historicalDuration:
      "Thời lượng gần đây đã ghi mỗi đoạn: khoảng {min}–{max}",
    historicalSingleDuration:
      "Thời lượng gần đây đã ghi mỗi đoạn: khoảng {duration}",
    supportingDays: "Dựa trên đoạn cùng thứ tự ở {count} trong 7 ngày qua",
    disclaimer:
      "Đây là ước tính thống kê từ bản ghi trên thiết bị, không phải dự đoán được kiểm chứng lâm sàng hay lời khuyên y tế. Nếu lo lắng về giấc ngủ kéo dài, hãy hỏi điều dưỡng chăm sóc trẻ hoặc bác sĩ.",
    methodTitle: "Nguồn và cách tính",
    referenceMethod:
      "Tham khảo thời lượng 24 giờ từ AASM; số giấc và thời lượng ngủ ngắn từ Raising Children. Khác biệt cá nhân rất lớn. Bản ghi gần đây ngắn hơn không làm giảm tham khảo theo tuổi.",
    calculationMethod:
      "Phân tích cục bộ so sánh 7 ngày lịch hoàn chỉnh gần nhất với 7 ngày trước đó. Phần ngủ trùng chỉ tính một lần. Đoạn ban ngày phải bắt đầu và kết thúc trong 07:00–19:00; không phải chu kỳ ngủ sinh lý.",
    windowMethod:
      "Ước tính theo thứ tự bản ghi ban ngày từng ngày. Mỗi đoạn cần ít nhất 5 ngày làm cơ sở. Khoảng bắt đầu dùng nửa giữa các giờ đã ghi, làm tròn ra ngoài theo 15 phút, rộng ít nhất 30 phút. Không ép xếp giờ nếu quá phân tán, hôm nay khác nhịp hoặc giờ đã qua.",
    localMethod:
      "Khoảng giờ và thời lượng từ bản ghi cũ, không đảm bảo xác suất. Ngủ đêm, phân loại giấc ngắn và đổi múi giờ khi đi xa có thể ảnh hưởng kết quả. Mọi tính toán trên thiết bị này; không gửi cho AI.",
    aasmSource: "AASM · Tham khảo giấc ngủ 24 giờ",
    infantSource: "Raising Children · Giấc ngủ của bé sơ sinh và nhũ nhi",
    toddlerSource: "Raising Children · Giấc ngủ của trẻ tập đi",
    linkError: "Không thể mở liên kết nguồn. Hãy thử lại sau.",
  },
  ja: {
    title: "睡眠の目安",
    nextNapWindow: "次の昼寝の参考時間帯",
    checkRecordsFirst: "まず記録を確認",
    noReferenceWindow: "参考時間帯はありません",
    todaySleep: "今日の睡眠",
    recordedLegend: "実線：記録された睡眠",
    estimatedLegend: "破線：推定入眠時間帯",
    recordedToday: "今日の記録：{duration}",
    includesRunningTimer: "計測中のタイマーを含む",
    completedDaytime: "終了した日中の記録：{count}件",
    referenceAndChanges: "月齢別の目安と最近の変化",
    todayTimeDetails: "今日の時刻の詳細",
    actualDayHours: "リングは今日の実際の{hours}時間を表示しています。",
    recordedInterval: "記録済み：{start}–{end}",
    runningInterval: "計測中：{start}–{end}",
    currentTime: "現在時刻{time}",
    noSleepToday: "今日の睡眠記録はまだありません",
    ringDescription:
      "リングは今日記録された睡眠と推定入眠時間帯を表示しています。正確な時刻は「今日の時刻の詳細」をご覧ください。",
    available:
      "この時間帯は最近の記録に基づくもので、守るべき予定ではありません。",
    invalidAge:
      "まず赤ちゃんのプロフィールに有効な生年月日を入力してください。",
    confirmationRequired:
      "記録と適用条件を確認すると、今日の参考時間帯を表示できます。",
    ongoingSleep:
      "睡眠タイマーが動いています。記録を終了してから残りの時間帯を推定します。",
    insufficientHistory:
      "最近の記録が足りません。各時間帯には過去7日のうち5日以上の対応する日中の記録が必要です。",
    irregularPattern:
      "最近の寝つく時刻のばらつきが大きいため、具体的な時刻は示しません。赤ちゃんの眠いサインを引き続き見守ってください。",
    todayDiffers:
      "今日の記録が最近のリズムと異なるため、この後の時間帯は表示しません。今の赤ちゃんの必要に合わせてください。",
    noUpcomingWindow:
      "今日は信頼できる追加の時間帯を示せません。これ以上眠る必要がないという意味ではありません。",
    invalidNow: "端末の日付が無効です。システム時刻を確認してください。",
    ageReference: "月齢別の目安",
    ageMonths: "{months}か月 · 月齢別の目安",
    totalHours: "24時間で{min}～{max}時間（昼寝を含む）",
    underFour:
      "生後4か月未満は睡眠の個人差が大きく、固定の時間や予定の目標は設けません。",
    noRange:
      "この月齢の睡眠の目安は内蔵されていません。保健師や医師にご相談ください。",
    napCount: "日中によく見られる昼寝：{min}～{max}回",
    napSingleCount: "日中によく見られる昼寝の回数：{count}回",
    napUpTo: "1回あたり最長{duration}ほど。もっと短いこともあります",
    napDuration: "1回あたり約{min}～{max}",
    openProfile: "赤ちゃんのプロフィールを開く",
    referenceCaution:
      "一般的な範囲であり、達成目標ではありません。早産や個別の医療上の指示がある場合は、医療チームと一緒に解釈してください。",
    recentTitle: "最近記録された睡眠",
    coverage: "記録のある日：直近7日に{recent}日、その前の7日に{previous}日",
    noHistory:
      "終了した睡眠記録がまだありません。記録を続けると変化を確認できます。",
    average: "記録のある日の1日平均記録時間：{duration}",
    daytimeAverage: "日中の記録区間：記録のある日あたり平均{count}区間",
    insufficientComparison:
      "両期間それぞれに5日以上の記録があると、記録時間の変化を表示します。",
    similar: "両期間の1日平均記録時間はほぼ同じです。",
    more: "1日平均記録時間は前の7日間より{duration}長くなっています",
    less: "1日平均記録時間は前の7日間より{duration}短くなっています",
    incomplete:
      "記録があっても完全とは限りません。記録漏れは睡眠ゼロではありません。今日と進行中のタイマーは過去の平均に含めません。",
    todayTitle: "今日の昼寝の参考時間帯",
    cuesFirst:
      "07:00～19:00の間に始まり終わる睡眠のみ推定します。眠さや空腹のサインを優先し、時間帯に合わせるために起こしたり、授乳を遅らせたり、無理に起こしておいたりしないでください。",
    eligibility:
      "有効にする前に確認：過去7日間と今日の睡眠記録を確認し、明らかな記録漏れがないこと。赤ちゃんは早産ではなく、睡眠や授乳について個別の医療上の指示がないこと。",
    confirmed: "確認済み — 推定を表示",
    window: "{count}番目の参考時間帯：{start}～{end}",
    historicalDuration: "最近の1区間の記録時間：約{min}～{max}",
    historicalSingleDuration: "最近の1区間の記録時間：約{duration}",
    supportingDays: "過去7日のうち{count}日の同じ順番の記録に基づきます",
    disclaimer:
      "この端末の記録による統計的な推定であり、臨床的に検証された予測や医療上の助言ではありません。睡眠への心配が続く場合は保健師や医師にご相談ください。",
    methodTitle: "出典と計算方法",
    referenceMethod:
      "24時間の睡眠時間はAASM、昼寝の回数と1回の時間はRaising Childrenを参考にしています。個人差は大きく、最近の記録が短くても月齢別の目安は下げません。",
    calculationMethod:
      "端末内で直近7日間の完全な暦日を、その前の7日間と比較します。重なる睡眠は重複計上しません。日中の区間は07:00～19:00の間に始まり終わる記録のみで、生理的な睡眠周期とは異なります。",
    windowMethod:
      "各日の日中記録の順番に沿って推定します。各区間には5日以上の根拠が必要です。開始時刻の中央半分の範囲を外側に15分単位で丸め、幅は最低30分とします。ばらつきが大きい、今日のリズムと違う、すでに過ぎた時間帯は無理に提案しません。",
    localMethod:
      "時間帯と長さは過去の記録に基づき、確率を保証するものではありません。夜間睡眠、昼寝の分類、旅行時の時差が影響する場合があります。計算はすべて端末内で行い、AIには送信しません。",
    aasmSource: "AASM · 24時間の睡眠の目安",
    infantSource: "Raising Children · 乳児の睡眠",
    toddlerSource: "Raising Children · 幼児の睡眠",
    linkError: "資料のリンクを開けません。後でもう一度お試しください。",
  },
  ko: {
    title: "수면 참고 안내",
    nextNapWindow: "다음 낮잠 참고 시간대",
    checkRecordsFirst: "먼저 기록을 확인하세요",
    noReferenceWindow: "참고 시간대 없음",
    todaySleep: "오늘의 수면",
    recordedLegend: "실선: 기록된 수면",
    estimatedLegend: "점선: 예상 입면 시간대",
    recordedToday: "오늘 기록: {duration}",
    includesRunningTimer: "진행 중인 타이머 포함",
    completedDaytime: "종료된 낮 시간 구간: {count}개",
    referenceAndChanges: "월령별 참고와 최근 변화",
    todayTimeDetails: "오늘의 시간 세부 정보",
    actualDayHours: "시간 링은 오늘의 실제 {hours}시간을 표시합니다.",
    recordedInterval: "기록됨: {start}–{end}",
    runningInterval: "진행 중: {start}–{end}",
    currentTime: "현재 시간 {time}",
    noSleepToday: "오늘 기록된 수면이 없습니다",
    ringDescription:
      "시간 링은 오늘 기록된 수면과 예상 입면 시간대를 표시합니다. 정확한 시간은 오늘의 시간 세부 정보에서 확인하세요.",
    available:
      "이 시간대는 최근 기록에서 얻은 참고이며, 반드시 지켜야 할 일정이 아닙니다.",
    invalidAge: "먼저 아기 프로필에 올바른 생년월일을 입력하세요.",
    confirmationRequired:
      "기록과 적용 조건을 확인하면 오늘의 참고 시간대를 볼 수 있습니다.",
    ongoingSleep:
      "수면 타이머가 진행 중입니다. 기록을 종료한 뒤 남은 시간대를 추정하세요.",
    insufficientHistory:
      "최근 기록이 부족합니다. 각 시간대에는 최근 7일 중 최소 5일의 해당 낮 시간 기록이 필요합니다.",
    irregularPattern:
      "최근 잠든 시각의 차이가 커서 구체적인 시간을 제안하지 않습니다. 아기의 졸림 신호를 계속 살펴보세요.",
    todayDiffers:
      "오늘 기록이 최근 리듬과 달라 이후 시간대는 표시하지 않습니다. 아기의 현재 필요에 맞춰 주세요.",
    noUpcomingWindow:
      "오늘 신뢰할 만한 추가 시간대를 제시할 수 없습니다. 아기에게 더 이상 잠이 필요 없다는 뜻은 아닙니다.",
    invalidNow: "기기 날짜가 올바르지 않습니다. 시스템 시간을 확인하세요.",
    ageReference: "월령별 참고",
    ageMonths: "{months}개월 · 월령별 참고",
    totalHours: "24시간 중 {min}–{max}시간(낮잠 포함)",
    underFour:
      "생후 4개월 미만은 수면의 개인차가 큽니다. 고정된 수면 시간이나 일정 목표를 정하지 않습니다.",
    noRange:
      "이 월령에 내장된 수면 범위가 없습니다. 아동 건강 간호사나 의사와 상담하세요.",
    napCount: "흔한 낮잠 횟수: {min}–{max}회",
    napSingleCount: "흔한 낮잠 횟수: {count}회",
    napUpTo: "한 번에 최대 {duration} 정도이며 더 짧을 수도 있습니다",
    napDuration: "한 번에 약 {min}–{max}",
    openProfile: "아기 프로필 열기",
    referenceCaution:
      "흔한 범위일 뿐 달성 목표가 아닙니다. 미숙아로 태어났거나 개별 의료 지침이 있으면 돌봄 의료진과 함께 해석하세요.",
    recentTitle: "최근 기록된 수면",
    coverage:
      "기록이 있는 날: 최근 7일 중 {recent}일, 이전 7일 중 {previous}일",
    noHistory:
      "아직 종료된 수면 기록이 없습니다. 계속 기록하면 변화를 볼 수 있습니다.",
    average: "기록이 있는 날의 하루 평균 기록 시간: {duration}",
    daytimeAverage: "기록일당 낮 시간 구간 평균: {count}개",
    insufficientComparison:
      "두 기간 각각 최소 5일의 기록이 있으면 시간 변화를 표시합니다.",
    similar: "두 기간의 하루 평균 기록 시간이 비슷합니다.",
    more: "하루 평균 기록 시간이 이전 7일보다 {duration} 길어졌습니다",
    less: "하루 평균 기록 시간이 이전 7일보다 {duration} 짧아졌습니다",
    incomplete:
      "기록이 있어도 완전하다는 뜻은 아닙니다. 누락된 기록을 수면 0으로 계산하지 않습니다. 오늘과 진행 중인 타이머는 과거 평균에서 제외합니다.",
    todayTitle: "오늘의 낮잠 참고 시간대",
    cuesFirst:
      "07:00–19:00 사이에 시작하고 끝난 수면만 추정합니다. 졸림과 배고픔 신호가 우선입니다. 시간대에 맞추려고 아기를 깨우거나, 수유를 늦추거나, 억지로 깨어 있게 하지 마세요.",
    eligibility:
      "활성화 전 확인: 최근 7일과 오늘의 수면 기록을 점검했고 뚜렷한 누락이 없습니다. 아기가 미숙아로 태어나지 않았으며 수면이나 수유에 관한 개별 의료 지침이 없습니다.",
    confirmed: "확인 완료 — 추정 표시",
    window: "{count}번째 참고 시간대: {start}–{end}",
    historicalDuration: "최근 구간별 기록 시간: 약 {min}–{max}",
    historicalSingleDuration: "최근 구간별 기록 시간: 약 {duration}",
    supportingDays: "최근 7일 중 {count}일의 같은 순서 구간을 기준으로 함",
    disclaimer:
      "이 기기의 기록으로 산출한 통계적 추정이며 임상적으로 검증된 예측이나 의료 조언이 아닙니다. 수면 걱정이 지속되면 아동 건강 간호사나 의사와 상담하세요.",
    methodTitle: "출처 및 계산 방법",
    referenceMethod:
      "24시간 수면 참고는 AASM, 낮잠 횟수와 길이는 Raising Children을 따릅니다. 개인차가 큽니다. 최근 기록이 짧아도 연령별 참고를 낮추지 않습니다.",
    calculationMethod:
      "기기 내에서 최근 완료된 달력일 7일을 이전 7일과 비교합니다. 겹치는 수면은 한 번만 계산합니다. 낮 시간 구간은 07:00–19:00 사이에 시작하고 끝나야 하며 생리적 수면 주기를 뜻하지 않습니다.",
    windowMethod:
      "매일 낮 시간 기록의 순서대로 추정합니다. 각 구간에 최소 5일의 근거가 필요합니다. 시작 시간대는 기록 시각의 가운데 절반 범위를 바깥쪽으로 15분 단위로 반올림하며 폭은 최소 30분입니다. 편차가 크거나 오늘 리듬이 다르거나 지난 시간대는 억지로 제안하지 않습니다.",
    localMethod:
      "시간대와 길이는 과거 기록에서 나온 것으로 확률을 보장하지 않습니다. 밤잠, 낮잠 분류, 여행 중 시간대 변경이 영향을 줄 수 있습니다. 모든 계산은 이 기기에서 이루어지며 AI로 전송하지 않습니다.",
    aasmSource: "AASM · 24시간 수면 참고",
    infantSource: "Raising Children · 영아 수면",
    toddlerSource: "Raising Children · 유아 수면",
    linkError: "자료 링크를 열 수 없습니다. 나중에 다시 시도하세요.",
  },
  hi: {
    title: "नींद संबंधी मार्गदर्शन",
    nextNapWindow: "अगली झपकी की समय-सीमा",
    checkRecordsFirst: "पहले रिकॉर्ड जाँचें",
    noReferenceWindow: "संदर्भ समय-सीमा उपलब्ध नहीं",
    todaySleep: "आज की नींद",
    recordedLegend: "ठोस रेखा: दर्ज नींद",
    estimatedLegend: "खंडित रेखा: सोने की अनुमानित समय-सीमा",
    recordedToday: "आज दर्ज: {duration}",
    includesRunningTimer: "चल रहा टाइमर शामिल है",
    completedDaytime: "दिन में समाप्त हुए खंड: {count}",
    referenceAndChanges: "उम्र के अनुसार संदर्भ और हाल के बदलाव",
    todayTimeDetails: "आज के समय का विवरण",
    actualDayHours: "समय चक्र आज के वास्तविक {hours} घंटे दिखाता है।",
    recordedInterval: "दर्ज: {start}–{end}",
    runningInterval: "जारी: {start}–{end}",
    currentTime: "वर्तमान समय {time}",
    noSleepToday: "आज नींद का कोई रिकॉर्ड नहीं है",
    ringDescription:
      "समय चक्र आज दर्ज नींद और सोने की अनुमानित समय-सीमाएँ दिखाता है। सही समय के लिए आज के समय का विवरण देखें।",
    available:
      "ये समय-सीमाएँ हाल के रिकॉर्ड पर आधारित हैं, पालन करने की अनिवार्य दिनचर्या नहीं हैं।",
    invalidAge: "पहले शिशु की प्रोफ़ाइल में सही जन्मतिथि दर्ज करें।",
    confirmationRequired:
      "आज की संदर्भ समय-सीमाएँ देखने के लिए रिकॉर्ड और लागू होने की शर्तें जाँचें।",
    ongoingSleep:
      "नींद का टाइमर चल रहा है। बाकी समय-सीमाओं का अनुमान देखने से पहले रिकॉर्ड समाप्त करें।",
    insufficientHistory:
      "हाल के पर्याप्त रिकॉर्ड नहीं हैं। हर समय-सीमा के लिए पिछले 7 दिनों में कम से कम 5 दिनों का संबंधित दिन का रिकॉर्ड चाहिए।",
    irregularPattern:
      "हाल में सोने के समय बहुत अलग हैं, इसलिए निश्चित समय नहीं सुझाए जा रहे। शिशु के नींद आने के संकेत देखते रहें।",
    todayDiffers:
      "आज के रिकॉर्ड हाल की लय से अलग हैं, इसलिए आगे की समय-सीमाएँ नहीं दिखाई जा रहीं। अभी शिशु की ज़रूरत के अनुसार चलें।",
    noUpcomingWindow:
      "आज आगे की कोई समय-सीमा भरोसेमंद ढंग से नहीं बताई जा सकती। इसका अर्थ यह नहीं कि शिशु को और नींद की ज़रूरत नहीं है।",
    invalidNow: "डिवाइस की तारीख अमान्य है। सिस्टम का समय जाँचें।",
    ageReference: "उम्र के अनुसार संदर्भ",
    ageMonths: "{months} महीने · उम्र के अनुसार संदर्भ",
    totalHours: "24 घंटों में {min}–{max} घंटे, झपकियों सहित",
    underFour:
      "4 महीने से कम उम्र में नींद में बहुत अंतर होता है। अवधि या दिनचर्या का निश्चित लक्ष्य नहीं रखा जाता।",
    noRange:
      "इस उम्र के लिए नींद की सीमा उपलब्ध नहीं है। बाल स्वास्थ्य नर्स या डॉक्टर से पूछें।",
    napCount: "दिन में आम तौर पर {min}–{max} झपकियाँ",
    napSingleCount: "दिन की झपकियों की सामान्य संख्या: {count}",
    napUpTo: "हर बार {duration} तक, या इससे कम भी हो सकती है",
    napDuration: "हर झपकी लगभग {min}–{max}",
    openProfile: "शिशु की प्रोफ़ाइल खोलें",
    referenceCaution:
      "ये सामान्य सीमाएँ हैं, हासिल करने के लक्ष्य नहीं। समय से पहले जन्मे शिशु या व्यक्तिगत चिकित्सकीय निर्देश होने पर देखभाल टीम के साथ इन्हें समझें।",
    recentTitle: "हाल में दर्ज नींद",
    coverage:
      "रिकॉर्ड वाले दिन: पिछले 7 में {recent}; उससे पहले के 7 में {previous}",
    noHistory:
      "अभी नींद के समाप्त रिकॉर्ड नहीं हैं। बदलाव देखने के लिए दर्ज करते रहें।",
    average: "रिकॉर्ड वाले दिन में औसतन दर्ज अवधि: {duration}",
    daytimeAverage: "दिन के औसत खंड: हर रिकॉर्ड वाले दिन में {count}",
    insufficientComparison:
      "दोनों अवधियों में कम से कम 5 दिन के रिकॉर्ड होने पर अवधि में बदलाव दिखेगा।",
    similar: "दोनों अवधियों में प्रतिदिन औसतन दर्ज अवधि लगभग समान है।",
    more: "प्रतिदिन औसतन दर्ज अवधि पिछले 7 दिनों से {duration} अधिक है",
    less: "प्रतिदिन औसतन दर्ज अवधि पिछले 7 दिनों से {duration} कम है",
    incomplete:
      "रिकॉर्ड होना उनके पूरे होने का प्रमाण नहीं है; छूटा रिकॉर्ड शून्य नींद नहीं है। आज और चालू टाइमर पुराने औसत में शामिल नहीं हैं।",
    todayTitle: "आज की झपकियों की समय-सीमाएँ",
    cuesFirst:
      "केवल 07:00–19:00 के बीच शुरू और समाप्त नींद का अनुमान लगाया जाता है। नींद और भूख के संकेत पहले आते हैं। समय-सीमा से मिलाने के लिए शिशु को न जगाएँ, दूध पिलाने में देर न करें और जबरन जागता न रखें।",
    eligibility:
      "चालू करने से पहले पुष्टि करें: पिछले 7 दिनों और आज की नींद के रिकॉर्ड जाँचे हैं, कोई स्पष्ट कमी नहीं है; शिशु का जन्म समय से पहले नहीं हुआ और नींद या भोजन के व्यक्तिगत चिकित्सकीय निर्देश नहीं हैं।",
    confirmed: "जाँच लिया — अनुमान दिखाएँ",
    window: "संदर्भ खंड {count}: {start}–{end}",
    historicalDuration: "हाल में हर खंड की दर्ज अवधि: लगभग {min}–{max}",
    historicalSingleDuration: "हाल में हर खंड की दर्ज अवधि: लगभग {duration}",
    supportingDays:
      "पिछले 7 दिनों में {count} दिनों के उसी क्रम वाले खंड पर आधारित",
    disclaimer:
      "यह इस डिवाइस के रिकॉर्ड से सांख्यिकीय अनुमान है, चिकित्सकीय रूप से सत्यापित भविष्यवाणी या चिकित्सा सलाह नहीं। नींद की चिंता बनी रहे तो बाल स्वास्थ्य नर्स या डॉक्टर से पूछें।",
    methodTitle: "स्रोत और गणना",
    referenceMethod:
      "24 घंटे की अवधि का संदर्भ AASM से, झपकियों की संख्या और अवधि Raising Children से हैं। व्यक्तिगत अंतर बहुत हैं। हाल के छोटे रिकॉर्ड से उम्र का संदर्भ कभी कम नहीं किया जाता।",
    calculationMethod:
      "स्थानीय विश्लेषण पिछले 7 पूरे कैलेंडर दिनों की तुलना उससे पहले के 7 दिनों से करता है। आपस में मिली नींद केवल एक बार गिनी जाती है। दिन के खंड 07:00–19:00 के बीच शुरू और समाप्त होने चाहिए; वे शारीरिक नींद चक्र नहीं हैं।",
    windowMethod:
      "अनुमान हर दिन के दिन वाले रिकॉर्ड के क्रम से बनते हैं। हर खंड को कम से कम 5 दिनों का आधार चाहिए। शुरुआत की सीमा दर्ज समयों के बीच के आधे हिस्से से लेकर बाहर की ओर 15 मिनट तक पूर्णांकित की जाती है; चौड़ाई कम से कम 30 मिनट होती है। बहुत बिखरे, आज से अलग या बीते समय को जबरन तय नहीं किया जाता।",
    localMethod:
      "समय-सीमाएँ और अवधि पुराने रिकॉर्ड से आती हैं, संभावना की गारंटी नहीं हैं। रात की नींद, झपकी का वर्गीकरण और यात्रा में समय क्षेत्र बदलना परिणाम को प्रभावित कर सकते हैं। सभी गणनाएँ इसी डिवाइस पर होती हैं; AI को कुछ नहीं भेजा जाता।",
    aasmSource: "AASM · 24 घंटे की नींद का संदर्भ",
    infantSource: "Raising Children · शिशु की नींद",
    toddlerSource: "Raising Children · छोटे बच्चे की नींद",
    linkError: "स्रोत का लिंक नहीं खुल सका। बाद में फिर प्रयास करें।",
  },
  th: {
    title: "แนวทางการนอน",
    nextNapWindow: "ช่วงเวลางีบครั้งถัดไป",
    checkRecordsFirst: "ตรวจสอบบันทึกก่อน",
    noReferenceWindow: "ยังไม่มีช่วงเวลาอ้างอิง",
    todaySleep: "การนอนวันนี้",
    recordedLegend: "เส้นทึบ: การนอนที่บันทึกไว้",
    estimatedLegend: "เส้นประ: ช่วงเวลาเริ่มนอนโดยประมาณ",
    recordedToday: "บันทึกวันนี้: {duration}",
    includesRunningTimer: "รวมตัวจับเวลาที่กำลังทำงาน",
    completedDaytime: "ช่วงกลางวันที่จบแล้ว: {count} ช่วง",
    referenceAndChanges: "ข้อมูลอ้างอิงตามวัยและการเปลี่ยนแปลงล่าสุด",
    todayTimeDetails: "รายละเอียดเวลาวันนี้",
    actualDayHours:
      "วงแหวนแสดงจำนวนชั่วโมงจริงของวันนี้ ซึ่งมี {hours} ชั่วโมง",
    recordedInterval: "บันทึกแล้ว: {start}–{end}",
    runningInterval: "กำลังดำเนินอยู่: {start}–{end}",
    currentTime: "เวลาปัจจุบัน {time}",
    noSleepToday: "ยังไม่มีบันทึกการนอนวันนี้",
    ringDescription:
      "วงแหวนแสดงการนอนที่บันทึกวันนี้และช่วงเวลาเริ่มนอนโดยประมาณ ดูเวลาที่แน่นอนได้ในรายละเอียดเวลาวันนี้",
    available: "ช่วงเวลาเหล่านี้มาจากบันทึกล่าสุด ไม่ใช่ตารางที่ต้องทำให้ได้",
    invalidAge: "กรุณาระบุวันเกิดที่ถูกต้องในโปรไฟล์ของลูกก่อน",
    confirmationRequired:
      "ตรวจสอบบันทึกและเงื่อนไขการใช้งานเพื่อดูช่วงเวลาอ้างอิงของวันนี้",
    ongoingSleep:
      "ตัวจับเวลานอนยังทำงานอยู่ จบบันทึกก่อนจึงจะประมาณช่วงเวลาที่เหลือได้",
    insufficientHistory:
      "บันทึกล่าสุดไม่เพียงพอ แต่ละช่วงเวลาต้องมีบันทึกกลางวันที่ตรงกันอย่างน้อย 5 ใน 7 วันที่ผ่านมา",
    irregularPattern:
      "เวลาเริ่มนอนล่าสุดแตกต่างกันมาก จึงยังไม่เสนอเวลาที่เจาะจง ให้สังเกตสัญญาณง่วงของลูกต่อไป",
    todayDiffers:
      "บันทึกวันนี้ต่างจากจังหวะล่าสุด จึงไม่แสดงช่วงเวลาถัดไป ให้ทำตามความต้องการของลูกในขณะนี้",
    noUpcomingWindow:
      "วันนี้ยังไม่สามารถระบุช่วงเวลาถัดไปที่น่าเชื่อถือได้ ไม่ได้หมายความว่าลูกไม่ต้องนอนอีก",
    invalidNow: "วันที่ของอุปกรณ์ไม่ถูกต้อง โปรดตรวจสอบเวลาระบบ",
    ageReference: "ข้อมูลอ้างอิงตามวัย",
    ageMonths: "{months} เดือน · ข้อมูลอ้างอิงตามวัย",
    totalHours: "{min}–{max} ชั่วโมงใน 24 ชั่วโมง รวมการงีบ",
    underFour:
      "อายุต่ำกว่า 4 เดือน การนอนแตกต่างกันมาก จึงไม่กำหนดเป้าหมายระยะเวลาหรือตารางตายตัว",
    noRange:
      "ยังไม่มีช่วงระยะเวลานอนในระบบสำหรับวัยนี้ โปรดปรึกษาพยาบาลสุขภาพเด็กหรือแพทย์",
    napCount: "รูปแบบกลางวันที่พบบ่อย: งีบ {min}–{max} ครั้ง",
    napSingleCount: "จำนวนงีบกลางวันที่พบบ่อย: {count} ครั้ง",
    napUpTo: "แต่ละครั้งอาจนานถึง {duration} หรือสั้นกว่านั้น",
    napDuration: "ครั้งละประมาณ {min}–{max}",
    openProfile: "เปิดโปรไฟล์ของลูก",
    referenceCaution:
      "เป็นช่วงที่พบบ่อย ไม่ใช่เป้าหมายที่ต้องทำให้ได้ หากลูกคลอดก่อนกำหนดหรือมีคำแนะนำทางการแพทย์เฉพาะบุคคล ควรตีความร่วมกับทีมดูแล",
    recentTitle: "การนอนที่บันทึกล่าสุด",
    coverage:
      "วันที่มีบันทึก: {recent} วันใน 7 วันล่าสุด; {previous} วันใน 7 วันก่อนหน้า",
    noHistory: "ยังไม่มีบันทึกการนอนที่จบแล้ว บันทึกต่อเพื่อดูการเปลี่ยนแปลง",
    average: "ระยะเวลาที่บันทึกเฉลี่ยต่อวันที่มีข้อมูล: {duration}",
    daytimeAverage: "ช่วงกลางวันเฉลี่ย: {count} ช่วงต่อวันที่มีข้อมูล",
    insufficientComparison:
      "จะแสดงการเปลี่ยนแปลงระยะเวลาเมื่อทั้งสองช่วงมีบันทึกอย่างน้อยช่วงละ 5 วัน",
    similar: "ระยะเวลาที่บันทึกเฉลี่ยต่อวันใกล้เคียงกันในสองช่วง",
    more: "ระยะเวลาที่บันทึกเฉลี่ยต่อวันมากกว่า 7 วันก่อนหน้า {duration}",
    less: "ระยะเวลาที่บันทึกเฉลี่ยต่อวันน้อยกว่า 7 วันก่อนหน้า {duration}",
    incomplete:
      "มีบันทึกไม่ได้แปลว่าครบถ้วน บันทึกที่ขาดไม่ถือว่านอนเป็นศูนย์ วันนี้และตัวจับเวลาที่ยังทำงานไม่นำมารวมในค่าเฉลี่ยย้อนหลัง",
    todayTitle: "ช่วงเวลางีบของวันนี้",
    cuesFirst:
      "ประมาณเฉพาะการนอนที่เริ่มและจบระหว่าง 07:00–19:00 ให้สัญญาณง่วงและหิวมาก่อน ห้ามปลุกลูก เลื่อนการให้นม หรือฝืนให้ตื่นเพื่อให้ตรงช่วงเวลา",
    eligibility:
      "ก่อนเปิดใช้ โปรดยืนยันว่าได้ตรวจบันทึกการนอน 7 วันที่ผ่านมาและวันนี้แล้ว ไม่มีการตกหล่นชัดเจน ลูกไม่ได้คลอดก่อนกำหนด และไม่มีคำแนะนำทางการแพทย์เฉพาะบุคคลเรื่องการนอนหรือการให้อาหาร",
    confirmed: "ตรวจแล้ว — แสดงค่าประมาณ",
    window: "ช่วงอ้างอิงที่ {count}: {start}–{end}",
    historicalDuration: "ระยะเวลาล่าสุดที่บันทึกต่อช่วง: ประมาณ {min}–{max}",
    historicalSingleDuration:
      "ระยะเวลาล่าสุดที่บันทึกต่อช่วง: ประมาณ {duration}",
    supportingDays: "อ้างอิงช่วงลำดับเดียวกันจาก {count} ใน 7 วันที่ผ่านมา",
    disclaimer:
      "นี่คือค่าประมาณทางสถิติจากบันทึกในอุปกรณ์นี้ ไม่ใช่การพยากรณ์ที่ผ่านการตรวจสอบทางคลินิกหรือคำแนะนำทางการแพทย์ หากยังกังวลเรื่องการนอน ให้ปรึกษาพยาบาลสุขภาพเด็กหรือแพทย์",
    methodTitle: "แหล่งข้อมูลและวิธีคำนวณ",
    referenceMethod:
      "ข้อมูลระยะเวลาใน 24 ชั่วโมงมาจาก AASM จำนวนและระยะเวลางีบมาจาก Raising Children แต่ละคนแตกต่างกันมาก บันทึกล่าสุดที่สั้นลงจะไม่ทำให้เกณฑ์อ้างอิงตามวัยลดลง",
    calculationMethod:
      "วิเคราะห์ในอุปกรณ์โดยเทียบ 7 วันตามปฏิทินที่ครบวันล่าสุดกับ 7 วันก่อนหน้า การนอนที่ทับซ้อนนับครั้งเดียว ช่วงกลางวันต้องเริ่มและจบใน 07:00–19:00 ไม่ใช่วงจรการนอนทางสรีรวิทยา",
    windowMethod:
      "ประมาณตามลำดับบันทึกกลางวันของแต่ละวัน แต่ละช่วงต้องมีข้อมูลอย่างน้อย 5 วัน ช่วงเริ่มนอนใช้ครึ่งกลางของเวลาที่บันทึก ปัดออกด้านนอกเป็นช่วงละ 15 นาที โดยกว้างอย่างน้อย 30 นาที ไม่ฝืนกำหนดเวลาที่กระจายมาก ต่างจากวันนี้ หรือผ่านไปแล้ว",
    localMethod:
      "ช่วงเวลาและระยะเวลามาจากบันทึกเก่า ไม่รับประกันความน่าจะเป็น การนอนกลางคืน การจัดประเภทการงีบ และการเปลี่ยนเขตเวลาระหว่างเดินทางอาจมีผล คำนวณทั้งหมดในอุปกรณ์นี้ ไม่ส่งให้ AI",
    aasmSource: "AASM · การนอนอ้างอิงใน 24 ชั่วโมง",
    infantSource: "Raising Children · การนอนของทารก",
    toddlerSource: "Raising Children · การนอนของเด็กวัยเตาะแตะ",
    linkError: "เปิดลิงก์แหล่งข้อมูลไม่ได้ โปรดลองอีกครั้งภายหลัง",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(messages).map(([key, [, english]]) => [
    english,
    key as TextKey,
  ]),
);

export function sleepGuidanceEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
