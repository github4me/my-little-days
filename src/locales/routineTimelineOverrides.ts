import type { SupportedLocale } from "../locales";

export const routineTimelineEnglish = {
  作息规律: "Daily rhythm",
  上一组七天: "Previous 7 days",
  下一组七天: "Next 7 days",
  睡眠与喂奶时间: "Sleep and feeding times",
  当前时间: "Current time",
  这七天没有睡眠或喂奶记录: "No sleep or feeds recorded in these 7 days",
  当天没有睡眠或喂奶记录: "No sleep or feeds recorded on this day",
  "查看{date}的作息记录": "View sleep and feeds for {date}",
  "{date}，已记录睡眠{duration}，{count}次喂奶":
    "{date}, recorded sleep {duration}, feeds: {count}",
  "{date} 的作息": "Daily rhythm · {date}",
  "当地时钟变更，当天为 {hours} 小时":
    "Clocks change locally; this day has {hours} hours",
  从前一天继续: "Continued from the previous day",
  延续到下一天: "Continues into the next day",
} as const;

type TextKey = keyof typeof routineTimelineEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    作息规律: "作息規律",
    上一组七天: "上一組七天",
    下一组七天: "下一組七天",
    睡眠与喂奶时间: "睡眠與餵奶時間",
    当前时间: "目前時間",
    这七天没有睡眠或喂奶记录: "這七天沒有睡眠或餵奶紀錄",
    当天没有睡眠或喂奶记录: "當天沒有睡眠或餵奶紀錄",
    "查看{date}的作息记录": "查看{date}的作息紀錄",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}，已記錄睡眠{duration}，{count}次餵奶",
    "{date} 的作息": "{date} 的作息",
    "当地时钟变更，当天为 {hours} 小时": "當地時鐘變更，當天為 {hours} 小時",
    从前一天继续: "從前一天繼續",
    延续到下一天: "延續到下一天",
  },
  fr: {
    作息规律: "Rythme quotidien",
    上一组七天: "7 jours précédents",
    下一组七天: "7 jours suivants",
    睡眠与喂奶时间: "Horaires de sommeil et de repas",
    当前时间: "Heure actuelle",
    这七天没有睡眠或喂奶记录:
      "Aucun sommeil ni repas enregistré sur ces 7 jours",
    当天没有睡眠或喂奶记录: "Aucun sommeil ni repas enregistré ce jour-là",
    "查看{date}的作息记录": "Voir le sommeil et les repas du {date}",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, sommeil enregistré : {duration}, repas : {count}",
    "{date} 的作息": "Rythme quotidien · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "Changement d’heure local ; cette journée compte {hours} heures",
    从前一天继续: "Commencé la veille",
    延续到下一天: "Se poursuit le lendemain",
  },
  de: {
    作息规律: "Tagesrhythmus",
    上一组七天: "Vorherige 7 Tage",
    下一组七天: "Nächste 7 Tage",
    睡眠与喂奶时间: "Schlaf- und Fütterungszeiten",
    当前时间: "Aktuelle Uhrzeit",
    这七天没有睡眠或喂奶记录:
      "Kein Schlaf und keine Fütterungen in diesen 7 Tagen erfasst",
    当天没有睡眠或喂奶记录:
      "Kein Schlaf und keine Fütterungen an diesem Tag erfasst",
    "查看{date}的作息记录": "Schlaf und Fütterungen am {date} ansehen",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, erfasster Schlaf: {duration}, Fütterungen: {count}",
    "{date} 的作息": "Tagesrhythmus · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "Lokale Zeitumstellung; dieser Tag hat {hours} Stunden",
    从前一天继续: "Am Vortag begonnen",
    延续到下一天: "Dauert bis zum nächsten Tag",
  },
  hi: {
    作息规律: "दिनचर्या",
    上一组七天: "पिछले 7 दिन",
    下一组七天: "अगले 7 दिन",
    睡眠与喂奶时间: "नींद और दूध पिलाने के समय",
    当前时间: "वर्तमान समय",
    这七天没有睡眠或喂奶记录:
      "इन 7 दिनों में नींद या दूध पिलाने का कोई रिकॉर्ड नहीं है",
    当天没有睡眠或喂奶记录: "इस दिन नींद या दूध पिलाने का कोई रिकॉर्ड नहीं है",
    "查看{date}的作息记录": "{date} की नींद और दूध पिलाने के रिकॉर्ड देखें",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, दर्ज की गई नींद {duration}, दूध पिलाने की संख्या: {count}",
    "{date} 的作息": "दिनचर्या · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "स्थानीय घड़ी का समय बदलता है; इस दिन में {hours} घंटे हैं",
    从前一天继续: "पिछले दिन से जारी",
    延续到下一天: "अगले दिन तक जारी",
  },
  it: {
    作息规律: "Ritmo quotidiano",
    上一组七天: "7 giorni precedenti",
    下一组七天: "7 giorni successivi",
    睡眠与喂奶时间: "Orari del sonno e delle poppate",
    当前时间: "Ora attuale",
    这七天没有睡眠或喂奶记录:
      "Nessun sonno o poppata registrati in questi 7 giorni",
    当天没有睡眠或喂奶记录:
      "Nessun sonno o poppata registrati in questo giorno",
    "查看{date}的作息记录": "Vedi il sonno e le poppate del {date}",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, sonno registrato: {duration}, poppate: {count}",
    "{date} 的作息": "Ritmo quotidiano · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "Cambio dell’ora locale; questo giorno dura {hours} ore",
    从前一天继续: "Iniziato il giorno precedente",
    延续到下一天: "Prosegue nel giorno successivo",
  },
  ja: {
    作息规律: "生活リズム",
    上一组七天: "前の7日間",
    下一组七天: "次の7日間",
    睡眠与喂奶时间: "睡眠と授乳の時刻",
    当前时间: "現在時刻",
    这七天没有睡眠或喂奶记录: "この7日間に睡眠や授乳の記録はありません",
    当天没有睡眠或喂奶记录: "この日に睡眠や授乳の記録はありません",
    "查看{date}的作息记录": "{date}の睡眠と授乳の記録を見る",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}、記録された睡眠{duration}、授乳{count}回",
    "{date} 的作息": "{date}の生活リズム",
    "当地时钟变更，当天为 {hours} 小时":
      "現地の時刻変更により、この日は{hours}時間です",
    从前一天继续: "前日から継続",
    延续到下一天: "翌日まで継続",
  },
  ko: {
    作息规律: "생활 리듬",
    上一组七天: "이전 7일",
    下一组七天: "다음 7일",
    睡眠与喂奶时间: "수면 및 수유 시간",
    当前时间: "현재 시각",
    这七天没有睡眠或喂奶记录: "이 7일 동안 수면 또는 수유 기록이 없습니다",
    当天没有睡眠或喂奶记录: "이 날의 수면 또는 수유 기록이 없습니다",
    "查看{date}的作息记录": "{date}의 수면 및 수유 기록 보기",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, 기록된 수면 {duration}, 수유 {count}회",
    "{date} 的作息": "{date}의 생활 리듬",
    "当地时钟变更，当天为 {hours} 小时":
      "현지 시각 변경으로 이 날은 {hours}시간입니다",
    从前一天继续: "전날부터 계속됨",
    延续到下一天: "다음 날까지 계속됨",
  },
  es: {
    作息规律: "Ritmo diario",
    上一组七天: "7 días anteriores",
    下一组七天: "7 días siguientes",
    睡眠与喂奶时间: "Horarios de sueño y tomas",
    当前时间: "Hora actual",
    这七天没有睡眠或喂奶记录:
      "No hay sueño ni tomas registrados en estos 7 días",
    当天没有睡眠或喂奶记录: "No hay sueño ni tomas registrados este día",
    "查看{date}的作息记录": "Ver el sueño y las tomas del {date}",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, sueño registrado: {duration}, tomas: {count}",
    "{date} 的作息": "Ritmo diario · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "Cambio de hora local; este día tiene {hours} horas",
    从前一天继续: "Comenzó el día anterior",
    延续到下一天: "Continúa al día siguiente",
  },
  th: {
    作息规律: "กิจวัตรประจำวัน",
    上一组七天: "7 วันก่อนหน้า",
    下一组七天: "7 วันถัดไป",
    睡眠与喂奶时间: "เวลานอนและให้นม",
    当前时间: "เวลาปัจจุบัน",
    这七天没有睡眠或喂奶记录: "ไม่มีบันทึกการนอนหรือให้นมใน 7 วันนี้",
    当天没有睡眠或喂奶记录: "ไม่มีบันทึกการนอนหรือให้นมในวันนี้",
    "查看{date}的作息记录": "ดูบันทึกการนอนและให้นมวันที่ {date}",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date} บันทึกการนอน {duration} ให้นม {count} ครั้ง",
    "{date} 的作息": "กิจวัตร · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "มีการปรับนาฬิกาท้องถิ่น วันนี้จึงมี {hours} ชั่วโมง",
    从前一天继续: "ต่อเนื่องจากวันก่อนหน้า",
    延续到下一天: "ต่อเนื่องถึงวันถัดไป",
  },
  vi: {
    作息规律: "Nhịp sinh hoạt",
    上一组七天: "7 ngày trước",
    下一组七天: "7 ngày sau",
    睡眠与喂奶时间: "Giờ ngủ và bú",
    当前时间: "Giờ hiện tại",
    这七天没有睡眠或喂奶记录:
      "Chưa có bản ghi giấc ngủ hoặc cữ bú trong 7 ngày này",
    当天没有睡眠或喂奶记录:
      "Chưa có bản ghi giấc ngủ hoặc cữ bú trong ngày này",
    "查看{date}的作息记录": "Xem giấc ngủ và cữ bú ngày {date}",
    "{date}，已记录睡眠{duration}，{count}次喂奶":
      "{date}, giấc ngủ đã ghi: {duration}, số cữ bú: {count}",
    "{date} 的作息": "Nhịp sinh hoạt · {date}",
    "当地时钟变更，当天为 {hours} 小时":
      "Giờ địa phương thay đổi; ngày này có {hours} giờ",
    从前一天继续: "Tiếp tục từ ngày trước",
    延续到下一天: "Tiếp tục sang ngày sau",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(routineTimelineEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function routineTimelineEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
