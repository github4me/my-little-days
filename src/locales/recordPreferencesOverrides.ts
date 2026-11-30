import type { SupportedLocale } from "../locales";

export const recordPreferencesEnglish = {
  默认视图: "Default view",
  每日图表: "Daily charts",
  默认展开往日图表: "Expand past days by default",
  默认展开: "Expand by default",
  往日柱状图: "Past-day bar charts",
  "今天的柱状图始终展开。": "Today's bar charts always stay expanded.",
  按妈妈自身的左右侧记录: "Use the mother's own left and right sides.",
  "无法读取记录视图设置，请重试。":
    "Could not load Records view settings. Please try again.",
} as const;

type TextKey = keyof typeof recordPreferencesEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    默认视图: "預設檢視",
    每日图表: "每日圖表",
    默认展开往日图表: "預設展開過往日期圖表",
    默认展开: "預設展開",
    往日柱状图: "過往日期長條圖",
    "今天的柱状图始终展开。": "今天的長條圖一律展開。",
    按妈妈自身的左右侧记录: "以媽媽自身的左右側記錄",
    "无法读取记录视图设置，请重试。": "無法載入記錄檢視設定，請重試。",
  },
  fr: {
    默认视图: "Vue par défaut",
    每日图表: "Graphiques quotidiens",
    默认展开往日图表: "Développer les jours précédents par défaut",
    默认展开: "Développer par défaut",
    往日柱状图: "Graphiques en barres des jours précédents",
    "今天的柱状图始终展开。":
      "Les graphiques en barres d’aujourd’hui restent toujours développés.",
    按妈妈自身的左右侧记录:
      "Utilisez les côtés gauche et droit de la mère elle-même.",
    "无法读取记录视图设置，请重试。":
      "Impossible de charger les réglages d’affichage des enregistrements. Réessayez.",
  },
  de: {
    默认视图: "Standardansicht",
    每日图表: "Tagesdiagramme",
    默认展开往日图表: "Vergangene Tage standardmäßig ausklappen",
    默认展开: "Standardmäßig ausklappen",
    往日柱状图: "Balkendiagramme vergangener Tage",
    "今天的柱状图始终展开。":
      "Die heutigen Balkendiagramme bleiben immer ausgeklappt.",
    按妈妈自身的左右侧记录:
      "Links und rechts beziehen sich auf die Körperseiten der Mutter.",
    "无法读取记录视图设置，请重试。":
      "Die Ansichtseinstellungen für Aufzeichnungen konnten nicht geladen werden. Bitte versuche es erneut.",
  },
  hi: {
    默认视图: "डिफ़ॉल्ट दृश्य",
    每日图表: "दैनिक चार्ट",
    默认展开往日图表: "पिछले दिनों को डिफ़ॉल्ट रूप से विस्तारित रखें",
    默认展开: "डिफ़ॉल्ट रूप से विस्तारित रखें",
    往日柱状图: "पिछले दिनों के बार चार्ट",
    "今天的柱状图始终展开。": "आज के बार चार्ट हमेशा विस्तारित रहते हैं।",
    按妈妈自身的左右侧记录:
      "माँ के अपने बाएँ और दाएँ पक्ष के अनुसार दर्ज करें।",
    "无法读取记录视图设置，请重试。":
      "रिकॉर्ड्स दृश्य की सेटिंग लोड नहीं हो सकीं। कृपया फिर से कोशिश करें।",
  },
  it: {
    默认视图: "Vista predefinita",
    每日图表: "Grafici giornalieri",
    默认展开往日图表:
      "Espandi i giorni precedenti per impostazione predefinita",
    默认展开: "Espandi per impostazione predefinita",
    往日柱状图: "Grafici a barre dei giorni precedenti",
    "今天的柱状图始终展开。":
      "I grafici a barre di oggi rimangono sempre espansi.",
    按妈妈自身的左右侧记录:
      "Usa il lato sinistro e il lato destro della madre stessa.",
    "无法读取记录视图设置，请重试。":
      "Impossibile caricare le impostazioni di visualizzazione delle registrazioni. Riprova.",
  },
  ja: {
    默认视图: "初期表示",
    每日图表: "日別グラフ",
    默认展开往日图表: "過去の日を初期表示で展開",
    默认展开: "初期表示で展開",
    往日柱状图: "過去の日の棒グラフ",
    "今天的柱状图始终展开。": "今日の棒グラフは常に展開して表示します。",
    按妈妈自身的左右侧记录: "お母さん自身の左側・右側で記録してください。",
    "无法读取记录视图设置，请重试。":
      "記録の表示設定を読み込めませんでした。もう一度お試しください。",
  },
  ko: {
    默认视图: "기본 보기",
    每日图表: "일별 차트",
    默认展开往日图表: "지난 날짜를 기본으로 펼치기",
    默认展开: "기본으로 펼치기",
    往日柱状图: "지난 날짜의 막대그래프",
    "今天的柱状图始终展开。": "오늘의 막대그래프는 항상 펼쳐서 표시됩니다.",
    按妈妈自身的左右侧记录: "엄마 본인의 왼쪽과 오른쪽을 기준으로 기록하세요.",
    "无法读取记录视图设置，请重试。":
      "기록 보기 설정을 불러오지 못했습니다. 다시 시도해 주세요.",
  },
  es: {
    默认视图: "Vista predeterminada",
    每日图表: "Gráficos diarios",
    默认展开往日图表: "Expandir días anteriores por defecto",
    默认展开: "Expandir por defecto",
    往日柱状图: "Gráficos de barras de días anteriores",
    "今天的柱状图始终展开。":
      "Los gráficos de barras de hoy siempre permanecen expandidos.",
    按妈妈自身的左右侧记录:
      "Usa los lados izquierdo y derecho de la propia madre.",
    "无法读取记录视图设置，请重试。":
      "No se pudo cargar la configuración de visualización de los registros. Inténtalo de nuevo.",
  },
  th: {
    默认视图: "มุมมองเริ่มต้น",
    每日图表: "กราฟรายวัน",
    默认展开往日图表: "ขยายวันก่อนหน้าไว้ตามค่าเริ่มต้น",
    默认展开: "ขยายไว้ตามค่าเริ่มต้น",
    往日柱状图: "กราฟแท่งของวันก่อนหน้า",
    "今天的柱状图始终展开。": "กราฟแท่งของวันนี้จะแสดงแบบขยายเสมอ",
    按妈妈自身的左右侧记录: "บันทึกโดยยึดด้านซ้ายและขวาของตัวคุณแม่เอง",
    "无法读取记录视图设置，请重试。":
      "ไม่สามารถโหลดการตั้งค่ามุมมองบันทึกได้ โปรดลองอีกครั้ง",
  },
  vi: {
    默认视图: "Chế độ xem mặc định",
    每日图表: "Biểu đồ hằng ngày",
    默认展开往日图表: "Mở rộng các ngày trước theo mặc định",
    默认展开: "Mở rộng theo mặc định",
    往日柱状图: "Biểu đồ cột của các ngày trước",
    "今天的柱状图始终展开。": "Biểu đồ cột của hôm nay luôn được mở rộng.",
    按妈妈自身的左右侧记录: "Ghi theo bên trái và bên phải của chính người mẹ.",
    "无法读取记录视图设置，请重试。":
      "Không thể tải cài đặt chế độ xem bản ghi. Vui lòng thử lại.",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(recordPreferencesEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function recordPreferencesEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
