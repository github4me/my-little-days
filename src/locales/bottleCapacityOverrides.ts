import type { SupportedLocale } from "../locales";

export const bottleCapacityEnglish = {
  奶瓶容量: "Bottle capacity",
  "容量 · mL": "Capacity · mL",
  保存容量: "Save capacity",
  奶瓶容量已保存: "Bottle capacity saved",
  "请输入 1–2000 mL 之间的整数容量。":
    "Enter a whole-number capacity between 1 and 2000 mL.",
  "用于选择奶量时的最大刻度，默认 250 mL。":
    "Sets the maximum scale when choosing a milk amount. The default is 250 mL.",
  "无法读取奶瓶容量，请重试。":
    "Could not load the bottle capacity. Please try again.",
  "无法保存奶瓶容量，请重试。":
    "Could not save the bottle capacity. Please try again.",
  "正在读取奶瓶容量…": "Loading bottle capacity…",
  "请输入 0–{maximum} mL 之间的奶量。":
    "Enter a milk amount between 0 and {maximum} mL.",
} as const;

type TextKey = keyof typeof bottleCapacityEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    奶瓶容量: "奶瓶容量",
    "容量 · mL": "容量 · mL",
    保存容量: "儲存容量",
    奶瓶容量已保存: "奶瓶容量已儲存",
    "请输入 1–2000 mL 之间的整数容量。": "請輸入 1–2000 mL 之間的整數容量。",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "用於選擇奶量時的最大刻度，預設為 250 mL。",
    "无法读取奶瓶容量，请重试。": "無法讀取奶瓶容量，請重試。",
    "无法保存奶瓶容量，请重试。": "無法儲存奶瓶容量，請重試。",
    "正在读取奶瓶容量…": "正在讀取奶瓶容量…",
    "请输入 0–{maximum} mL 之间的奶量。": "請輸入 0–{maximum} mL 之間的奶量。",
  },
  fr: {
    奶瓶容量: "Capacité du biberon",
    "容量 · mL": "Capacité · mL",
    保存容量: "Enregistrer la capacité",
    奶瓶容量已保存: "Capacité du biberon enregistrée",
    "请输入 1–2000 mL 之间的整数容量。":
      "Saisissez une capacité entière comprise entre 1 et 2000 mL.",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "Définit la graduation maximale pour choisir la quantité de lait. La valeur par défaut est de 250 mL.",
    "无法读取奶瓶容量，请重试。":
      "Impossible de charger la capacité du biberon. Réessayez.",
    "无法保存奶瓶容量，请重试。":
      "Impossible d’enregistrer la capacité du biberon. Réessayez.",
    "正在读取奶瓶容量…": "Chargement de la capacité du biberon…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "Saisissez une quantité de lait comprise entre 0 et {maximum} mL.",
  },
  de: {
    奶瓶容量: "Flaschenvolumen",
    "容量 · mL": "Volumen · mL",
    保存容量: "Volumen speichern",
    奶瓶容量已保存: "Flaschenvolumen gespeichert",
    "请输入 1–2000 mL 之间的整数容量。":
      "Gib ein ganzzahliges Volumen zwischen 1 und 2000 mL ein.",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "Legt den Höchstwert der Skala zur Auswahl der Milchmenge fest. Der Standardwert ist 250 mL.",
    "无法读取奶瓶容量，请重试。":
      "Das Flaschenvolumen konnte nicht geladen werden. Bitte versuche es erneut.",
    "无法保存奶瓶容量，请重试。":
      "Das Flaschenvolumen konnte nicht gespeichert werden. Bitte versuche es erneut.",
    "正在读取奶瓶容量…": "Flaschenvolumen wird geladen…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "Gib eine Milchmenge zwischen 0 und {maximum} mL ein.",
  },
  hi: {
    奶瓶容量: "दूध की बोतल की क्षमता",
    "容量 · mL": "क्षमता · mL",
    保存容量: "क्षमता सहेजें",
    奶瓶容量已保存: "दूध की बोतल की क्षमता सहेजी गई",
    "请输入 1–2000 mL 之间的整数容量。":
      "1 से 2000 mL के बीच पूर्णांक क्षमता दर्ज करें।",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "दूध की मात्रा चुनते समय पैमाने की अधिकतम सीमा तय करती है। डिफ़ॉल्ट 250 mL है।",
    "无法读取奶瓶容量，请重试。":
      "दूध की बोतल की क्षमता लोड नहीं हो सकी। कृपया फिर से कोशिश करें।",
    "无法保存奶瓶容量，请重试。":
      "दूध की बोतल की क्षमता सहेजी नहीं जा सकी। कृपया फिर से कोशिश करें।",
    "正在读取奶瓶容量…": "दूध की बोतल की क्षमता लोड हो रही है…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "0 से {maximum} mL के बीच दूध की मात्रा दर्ज करें।",
  },
  it: {
    奶瓶容量: "Capacità del biberon",
    "容量 · mL": "Capacità · mL",
    保存容量: "Salva capacità",
    奶瓶容量已保存: "Capacità del biberon salvata",
    "请输入 1–2000 mL 之间的整数容量。":
      "Inserisci una capacità intera compresa tra 1 e 2000 mL.",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "Imposta il valore massimo della scala per scegliere la quantità di latte. Il valore predefinito è 250 mL.",
    "无法读取奶瓶容量，请重试。":
      "Impossibile caricare la capacità del biberon. Riprova.",
    "无法保存奶瓶容量，请重试。":
      "Impossibile salvare la capacità del biberon. Riprova.",
    "正在读取奶瓶容量…": "Caricamento della capacità del biberon…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "Inserisci una quantità di latte compresa tra 0 e {maximum} mL.",
  },
  ja: {
    奶瓶容量: "哺乳瓶の容量",
    "容量 · mL": "容量 · mL",
    保存容量: "容量を保存",
    奶瓶容量已保存: "哺乳瓶の容量を保存しました",
    "请输入 1–2000 mL 之间的整数容量。":
      "1〜2000 mL の範囲で容量を整数で入力してください。",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "ミルク量を選ぶときの目盛りの最大値です。初期値は 250 mL です。",
    "无法读取奶瓶容量，请重试。":
      "哺乳瓶の容量を読み込めませんでした。もう一度お試しください。",
    "无法保存奶瓶容量，请重试。":
      "哺乳瓶の容量を保存できませんでした。もう一度お試しください。",
    "正在读取奶瓶容量…": "哺乳瓶の容量を読み込み中…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "0〜{maximum} mL の範囲でミルク量を入力してください。",
  },
  ko: {
    奶瓶容量: "젖병 용량",
    "容量 · mL": "용량 · mL",
    保存容量: "용량 저장",
    奶瓶容量已保存: "젖병 용량을 저장했습니다",
    "请输入 1–2000 mL 之间的整数容量。":
      "1~2000 mL 사이의 용량을 정수로 입력하세요.",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "수유량을 선택할 때 눈금의 최댓값입니다. 기본값은 250 mL입니다.",
    "无法读取奶瓶容量，请重试。":
      "젖병 용량을 불러오지 못했습니다. 다시 시도해 주세요.",
    "无法保存奶瓶容量，请重试。":
      "젖병 용량을 저장하지 못했습니다. 다시 시도해 주세요.",
    "正在读取奶瓶容量…": "젖병 용량을 불러오는 중…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "0~{maximum} mL 사이의 수유량을 입력하세요.",
  },
  es: {
    奶瓶容量: "Capacidad del biberón",
    "容量 · mL": "Capacidad · mL",
    保存容量: "Guardar capacidad",
    奶瓶容量已保存: "Capacidad del biberón guardada",
    "请输入 1–2000 mL 之间的整数容量。":
      "Introduce una capacidad entera entre 1 y 2000 mL.",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "Define el máximo de la escala para elegir la cantidad de leche. El valor predeterminado es 250 mL.",
    "无法读取奶瓶容量，请重试。":
      "No se pudo cargar la capacidad del biberón. Inténtalo de nuevo.",
    "无法保存奶瓶容量，请重试。":
      "No se pudo guardar la capacidad del biberón. Inténtalo de nuevo.",
    "正在读取奶瓶容量…": "Cargando la capacidad del biberón…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "Introduce una cantidad de leche entre 0 y {maximum} mL.",
  },
  th: {
    奶瓶容量: "ความจุขวดนม",
    "容量 · mL": "ความจุ · mL",
    保存容量: "บันทึกความจุ",
    奶瓶容量已保存: "บันทึกความจุขวดนมแล้ว",
    "请输入 1–2000 mL 之间的整数容量。":
      "ป้อนความจุเป็นจำนวนเต็มระหว่าง 1 ถึง 2000 mL",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "กำหนดค่าสูงสุดของสเกลเมื่อเลือกปริมาณนม ค่าเริ่มต้นคือ 250 mL",
    "无法读取奶瓶容量，请重试。": "ไม่สามารถโหลดความจุขวดนมได้ โปรดลองอีกครั้ง",
    "无法保存奶瓶容量，请重试。":
      "ไม่สามารถบันทึกความจุขวดนมได้ โปรดลองอีกครั้ง",
    "正在读取奶瓶容量…": "กำลังโหลดความจุขวดนม…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "ป้อนปริมาณนมระหว่าง 0 ถึง {maximum} mL",
  },
  vi: {
    奶瓶容量: "Dung tích bình sữa",
    "容量 · mL": "Dung tích · mL",
    保存容量: "Lưu dung tích",
    奶瓶容量已保存: "Đã lưu dung tích bình sữa",
    "请输入 1–2000 mL 之间的整数容量。":
      "Nhập dung tích là số nguyên từ 1 đến 2000 mL.",
    "用于选择奶量时的最大刻度，默认 250 mL。":
      "Đặt mức tối đa của thang đo khi chọn lượng sữa. Mặc định là 250 mL.",
    "无法读取奶瓶容量，请重试。":
      "Không thể tải dung tích bình sữa. Vui lòng thử lại.",
    "无法保存奶瓶容量，请重试。":
      "Không thể lưu dung tích bình sữa. Vui lòng thử lại.",
    "正在读取奶瓶容量…": "Đang tải dung tích bình sữa…",
    "请输入 0–{maximum} mL 之间的奶量。":
      "Nhập lượng sữa từ 0 đến {maximum} mL.",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(bottleCapacityEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function bottleCapacityEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
