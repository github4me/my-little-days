import type { SupportedLocale } from "../locales";

// Half-day labels describe the visible dial. Original source times remain
// separate from clipping, and estimated start windows are never durations.
const messages = {
  firstHalf: ["凌晨至中午 · 00:00–12:00", "Midnight to noon · 00:00–12:00"],
  secondHalf: ["中午至午夜 · 12:00–24:00", "Noon to midnight · 12:00–24:00"],
  sleep: ["睡眠 {index}", "Sleep {index}"],
  window: ["入睡窗口 {index}", "Sleep-start window {index}"],
  start: ["开始：{time}", "Start: {time}"],
  end: ["结束：{time}", "End: {time}"],
  ongoing: ["至今：{time}（进行中）", "Until now: {time} (ongoing)"],
  earliest: ["最早入睡：{time}", "Earliest start: {time}"],
  latest: ["最晚入睡：{time}", "Latest start: {time}"],
  crossesBoundary: [
    "跨越本时段边界，以下为完整起止时间。",
    "Continues across this half-day boundary; full times are shown below.",
  ],
  empty: [
    "本时段暂无睡眠记录或入睡窗口。",
    "No sleep records or sleep-start windows in this half-day.",
  ],
  numbers: [
    "编号对应下方起止时间。",
    "Numbers match the start and end times below.",
  ],
  description: [
    "时间环仅显示{period}，睡眠和入睡窗口的起止时间列在下方。",
    "The clock shows {period} only. Sleep and sleep-start window times are listed below.",
  ],
  times: ["本时段起止时间", "Times in this half-day"],
  windowMeaning: [
    "入睡窗口表示可能开始睡觉的范围，不是预计睡眠时长。",
    "A sleep-start window is a range of possible start times, not a predicted sleep duration.",
  ],
  halfDayOnly: [
    "环上仅显示当前十二小时时段。",
    "The clock shows only the current twelve-hour period.",
  ],
  now: ["现在", "Now"],
  otherHalf: [
    "参考窗口在另一时段",
    "The reference window is in the other half-day",
  ],
} as const;

type TextKey = keyof typeof messages;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

export const sleepDialEnglish: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.values(messages).map(([source, english]) => [source, english]),
  );

export const sleepDialOverrides: Readonly<
  Record<TranslatedLocale, Record<TextKey, string>>
> = {
  "zh-Hant": {
    firstHalf: "凌晨至中午 · 00:00–12:00",
    secondHalf: "中午至午夜 · 12:00–24:00",
    sleep: "睡眠 {index}",
    window: "入睡窗口 {index}",
    start: "開始：{time}",
    end: "結束：{time}",
    ongoing: "至今：{time}（進行中）",
    earliest: "最早入睡：{time}",
    latest: "最晚入睡：{time}",
    crossesBoundary: "跨越本時段邊界，以下為完整起止時間。",
    empty: "本時段暫無睡眠紀錄或入睡窗口。",
    numbers: "編號對應下方起止時間。",
    description: "時間環僅顯示{period}，睡眠和入睡窗口的起止時間列在下方。",
    times: "本時段起止時間",
    windowMeaning: "入睡窗口表示可能開始睡覺的範圍，不是預計睡眠時長。",
    halfDayOnly: "環上僅顯示目前十二小時時段。",
    now: "現在",
    otherHalf: "參考窗口在另一時段",
  },
  fr: {
    firstHalf: "De minuit à midi · 00:00–12:00",
    secondHalf: "De midi à minuit · 12:00–24:00",
    sleep: "Sommeil {index}",
    window: "Plage d’endormissement {index}",
    start: "Début : {time}",
    end: "Fin : {time}",
    ongoing: "Jusqu’à maintenant : {time} (en cours)",
    earliest: "Début au plus tôt : {time}",
    latest: "Début au plus tard : {time}",
    crossesBoundary:
      "Se poursuit au-delà de cette demi-journée ; les horaires complets figurent ci-dessous.",
    empty:
      "Aucun sommeil enregistré ni plage d’endormissement dans cette demi-journée.",
    numbers:
      "Les numéros correspondent aux horaires de début et de fin ci-dessous.",
    description:
      "Le cadran affiche uniquement {period}. Les horaires du sommeil et des plages d’endormissement figurent ci-dessous.",
    times: "Horaires de cette demi-journée",
    windowMeaning:
      "Une plage d’endormissement indique des heures de début possibles, pas une durée de sommeil prévue.",
    halfDayOnly:
      "Le cadran affiche uniquement la période actuelle de douze heures.",
    now: "Maintenant",
    otherHalf: "La plage de référence se trouve dans l’autre demi-journée",
  },
  de: {
    firstHalf: "Mitternacht bis Mittag · 00:00–12:00",
    secondHalf: "Mittag bis Mitternacht · 12:00–24:00",
    sleep: "Schlaf {index}",
    window: "Einschlafzeitraum {index}",
    start: "Beginn: {time}",
    end: "Ende: {time}",
    ongoing: "Bis jetzt: {time} (läuft)",
    earliest: "Frühester Beginn: {time}",
    latest: "Spätester Beginn: {time}",
    crossesBoundary:
      "Geht über diese Tageshälfte hinaus; die vollständigen Zeiten stehen unten.",
    empty:
      "Keine Schlafaufzeichnungen oder Einschlafzeiträume in dieser Tageshälfte.",
    numbers: "Die Nummern entsprechen den Beginn- und Endzeiten unten.",
    description:
      "Das Zifferblatt zeigt nur {period}. Die Zeiten für Schlaf und Einschlafzeiträume stehen unten.",
    times: "Zeiten in dieser Tageshälfte",
    windowMeaning:
      "Ein Einschlafzeitraum umfasst mögliche Beginnzeiten, keine vorhergesagte Schlafdauer.",
    halfDayOnly:
      "Das Zifferblatt zeigt nur den aktuellen Zwölfstundenzeitraum.",
    now: "Jetzt",
    otherHalf: "Der Orientierungszeitraum liegt in der anderen Tageshälfte",
  },
  hi: {
    firstHalf: "आधी रात से दोपहर · 00:00–12:00",
    secondHalf: "दोपहर से आधी रात · 12:00–24:00",
    sleep: "नींद {index}",
    window: "नींद शुरू होने की अवधि {index}",
    start: "शुरुआत: {time}",
    end: "समाप्ति: {time}",
    ongoing: "अब तक: {time} (जारी)",
    earliest: "सबसे पहले शुरुआत: {time}",
    latest: "सबसे देर से शुरुआत: {time}",
    crossesBoundary:
      "यह इस आधे दिन की सीमा से आगे जारी है; पूरा शुरू और खत्म होने का समय नीचे है।",
    empty:
      "इस आधे दिन में नींद के रिकॉर्ड या नींद शुरू होने की अनुमानित अवधि नहीं है।",
    numbers: "संख्याएँ नीचे दिए शुरू और खत्म होने के समय से मेल खाती हैं।",
    description:
      "घड़ी केवल {period} दिखाती है। नींद और नींद शुरू होने की अवधि के समय नीचे दिए गए हैं।",
    times: "इस आधे दिन के समय",
    windowMeaning:
      "नींद शुरू होने की अवधि संभावित शुरुआत के समय का दायरा है, नींद की अनुमानित लंबाई नहीं।",
    halfDayOnly: "घड़ी केवल वर्तमान बारह घंटे की अवधि दिखाती है।",
    now: "अभी",
    otherHalf: "संदर्भ अवधि दिन के दूसरे आधे हिस्से में है",
  },
  it: {
    firstHalf: "Da mezzanotte a mezzogiorno · 00:00–12:00",
    secondHalf: "Da mezzogiorno a mezzanotte · 12:00–24:00",
    sleep: "Sonno {index}",
    window: "Intervallo di addormentamento {index}",
    start: "Inizio: {time}",
    end: "Fine: {time}",
    ongoing: "Fino ad ora: {time} (in corso)",
    earliest: "Inizio più precoce: {time}",
    latest: "Inizio più tardivo: {time}",
    crossesBoundary:
      "Prosegue oltre questa metà della giornata; gli orari completi sono indicati sotto.",
    empty:
      "Nessun sonno registrato o intervallo di addormentamento in questa metà della giornata.",
    numbers:
      "I numeri corrispondono agli orari di inizio e fine indicati sotto.",
    description:
      "Il quadrante mostra solo {period}. Gli orari del sonno e degli intervalli di addormentamento sono elencati sotto.",
    times: "Orari in questa metà della giornata",
    windowMeaning:
      "Un intervallo di addormentamento è un insieme di possibili orari di inizio, non una durata del sonno prevista.",
    halfDayOnly: "Il quadrante mostra solo il periodo corrente di dodici ore.",
    now: "Ora",
    otherHalf: "L’intervallo di riferimento è nell’altra metà della giornata",
  },
  ja: {
    firstHalf: "午前0時から正午 · 00:00–12:00",
    secondHalf: "正午から午前0時 · 12:00–24:00",
    sleep: "睡眠 {index}",
    window: "入眠の時間帯 {index}",
    start: "開始：{time}",
    end: "終了：{time}",
    ongoing: "現在まで：{time}（継続中）",
    earliest: "最も早い入眠：{time}",
    latest: "最も遅い入眠：{time}",
    crossesBoundary:
      "この半日の境界をまたいでいます。元の開始・終了時刻は下に表示されます。",
    empty: "この半日に睡眠記録や入眠の時間帯はありません。",
    numbers: "番号は下の開始・終了時刻に対応しています。",
    description:
      "時計は{period}のみを表示します。睡眠と入眠の時間帯の時刻は下に一覧表示されます。",
    times: "この半日の時刻",
    windowMeaning:
      "入眠の時間帯は眠り始める可能性のある時刻の範囲であり、予測される睡眠時間の長さではありません。",
    halfDayOnly: "時計は現在の12時間の区間のみを表示します。",
    now: "現在",
    otherHalf: "目安の時間帯はもう一方の半日にあります",
  },
  ko: {
    firstHalf: "자정부터 정오 · 00:00–12:00",
    secondHalf: "정오부터 자정 · 12:00–24:00",
    sleep: "수면 {index}",
    window: "잠들기 시간대 {index}",
    start: "시작: {time}",
    end: "종료: {time}",
    ongoing: "지금까지: {time} (진행 중)",
    earliest: "가장 이른 시작: {time}",
    latest: "가장 늦은 시작: {time}",
    crossesBoundary:
      "이 반나절의 경계를 넘어 이어집니다. 전체 시작과 종료 시각은 아래에 표시됩니다.",
    empty: "이 반나절에는 수면 기록이나 잠들기 시간대가 없습니다.",
    numbers: "번호는 아래의 시작 및 종료 시각과 연결됩니다.",
    description:
      "시계는 {period}만 표시합니다. 수면과 잠들기 시간대의 시각은 아래에 나와 있습니다.",
    times: "이 반나절의 시각",
    windowMeaning:
      "잠들기 시간대는 잠들 수 있는 시작 시각의 범위이며 예상 수면 길이가 아닙니다.",
    halfDayOnly: "시계는 현재의 열두 시간 구간만 표시합니다.",
    now: "지금",
    otherHalf: "참고 시간대는 다른 반나절에 있습니다",
  },
  es: {
    firstHalf: "De medianoche a mediodía · 00:00–12:00",
    secondHalf: "De mediodía a medianoche · 12:00–24:00",
    sleep: "Sueño {index}",
    window: "Intervalo para dormirse {index}",
    start: "Inicio: {time}",
    end: "Fin: {time}",
    ongoing: "Hasta ahora: {time} (en curso)",
    earliest: "Inicio más temprano: {time}",
    latest: "Inicio más tardío: {time}",
    crossesBoundary:
      "Continúa más allá de esta mitad del día; abajo se muestran los horarios completos.",
    empty:
      "No hay registros de sueño ni intervalos para dormirse en esta mitad del día.",
    numbers:
      "Los números corresponden a los horarios de inicio y fin de abajo.",
    description:
      "El reloj solo muestra {period}. Los horarios del sueño y de los intervalos para dormirse se indican abajo.",
    times: "Horarios de esta mitad del día",
    windowMeaning:
      "Un intervalo para dormirse es un rango de posibles horas de inicio, no una duración de sueño prevista.",
    halfDayOnly: "El reloj solo muestra el período actual de doce horas.",
    now: "Ahora",
    otherHalf: "El intervalo de referencia está en la otra mitad del día",
  },
  th: {
    firstHalf: "เที่ยงคืนถึงเที่ยงวัน · 00:00–12:00",
    secondHalf: "เที่ยงวันถึงเที่ยงคืน · 12:00–24:00",
    sleep: "การนอน {index}",
    window: "ช่วงเริ่มหลับ {index}",
    start: "เริ่ม: {time}",
    end: "สิ้นสุด: {time}",
    ongoing: "ถึงตอนนี้: {time} (กำลังดำเนินอยู่)",
    earliest: "เริ่มหลับเร็วสุด: {time}",
    latest: "เริ่มหลับช้าสุด: {time}",
    crossesBoundary:
      "ต่อเนื่องข้ามขอบเขตของครึ่งวันนี้ เวลาเริ่มและสิ้นสุดเต็มแสดงอยู่ด้านล่าง",
    empty: "ไม่มีบันทึกการนอนหรือช่วงเริ่มหลับในครึ่งวันนี้",
    numbers: "หมายเลขตรงกับเวลาเริ่มและสิ้นสุดด้านล่าง",
    description:
      "หน้าปัดแสดงเฉพาะ{period} เวลาเริ่มและสิ้นสุดของการนอนและช่วงเริ่มหลับแสดงด้านล่าง",
    times: "เวลาในครึ่งวันนี้",
    windowMeaning:
      "ช่วงเริ่มหลับคือช่วงเวลาที่อาจเริ่มนอน ไม่ใช่ระยะเวลาการนอนที่คาดการณ์",
    halfDayOnly: "หน้าปัดแสดงเฉพาะช่วงสิบสองชั่วโมงปัจจุบัน",
    now: "ตอนนี้",
    otherHalf: "ช่วงอ้างอิงอยู่ในอีกครึ่งหนึ่งของวัน",
  },
  vi: {
    firstHalf: "Nửa đêm đến trưa · 00:00–12:00",
    secondHalf: "Trưa đến nửa đêm · 12:00–24:00",
    sleep: "Giấc ngủ {index}",
    window: "Khoảng bắt đầu ngủ {index}",
    start: "Bắt đầu: {time}",
    end: "Kết thúc: {time}",
    ongoing: "Đến hiện tại: {time} (đang diễn ra)",
    earliest: "Bắt đầu sớm nhất: {time}",
    latest: "Bắt đầu muộn nhất: {time}",
    crossesBoundary:
      "Tiếp tục qua ranh giới nửa ngày này; thời gian bắt đầu và kết thúc đầy đủ ở bên dưới.",
    empty:
      "Không có bản ghi giấc ngủ hoặc khoảng bắt đầu ngủ trong nửa ngày này.",
    numbers: "Các số tương ứng với thời gian bắt đầu và kết thúc bên dưới.",
    description:
      "Đồng hồ chỉ hiển thị {period}. Thời gian của giấc ngủ và khoảng bắt đầu ngủ được liệt kê bên dưới.",
    times: "Thời gian trong nửa ngày này",
    windowMeaning:
      "Khoảng bắt đầu ngủ là phạm vi các giờ có thể bắt đầu ngủ, không phải thời lượng ngủ dự đoán.",
    halfDayOnly: "Đồng hồ chỉ hiển thị khoảng mười hai giờ hiện tại.",
    now: "Hiện tại",
    otherHalf: "Khoảng tham khảo nằm ở nửa ngày còn lại",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(messages).map(([key, [, english]]) => [
    english,
    key as TextKey,
  ]),
);

export function sleepDialEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? sleepDialOverrides[locale][key] : undefined;
}
