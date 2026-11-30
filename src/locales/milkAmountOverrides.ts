import type { SupportedLocale } from "../locales";

export const milkAmountEnglish = {
  选择奶量: "Choose milk amount",
  滑动选择奶量: "Slide to choose milk amount",
  点击数字可直接输入: "Tap the number to type an amount",
  左右两侧均可上下滑动: "Slide up or down on either side",
  奶量滑块: "Milk amount slider",
  "向上增加，向下减少，每次 5 mL":
    "Slide up to increase or down to decrease, in 5 mL steps",
  确定奶量: "Confirm amount",
  "确认后返回喂养表单，不会保存记录。":
    "Returns to the feeding form without saving a record.",
  "请输入 0–2000 mL 之间的奶量。": "Enter an amount between 0 and 2000 mL.",
} as const;

type TextKey = keyof typeof milkAmountEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    选择奶量: "選擇奶量",
    滑动选择奶量: "滑動選擇奶量",
    点击数字可直接输入: "點一下數字可直接輸入",
    左右两侧均可上下滑动: "左右兩側皆可上下滑動",
    奶量滑块: "奶量滑桿",
    "向上增加，向下减少，每次 5 mL": "向上增加，向下減少，每次 5 mL",
    确定奶量: "確認奶量",
    "确认后返回喂养表单，不会保存记录。": "確認後返回餵養表單，不會儲存記錄。",
    "请输入 0–2000 mL 之间的奶量。": "請輸入 0–2000 mL 之間的奶量。",
  },
  fr: {
    选择奶量: "Choisir la quantité de lait",
    滑动选择奶量: "Glisser pour choisir la quantité de lait",
    点击数字可直接输入: "Touchez le nombre pour saisir une quantité",
    左右两侧均可上下滑动:
      "Glissez vers le haut ou le bas d’un côté ou de l’autre",
    奶量滑块: "Curseur de quantité de lait",
    "向上增加，向下减少，每次 5 mL":
      "Glissez vers le haut pour augmenter ou vers le bas pour diminuer, par pas de 5 mL",
    确定奶量: "Confirmer la quantité",
    "确认后返回喂养表单，不会保存记录。":
      "Revient au formulaire du repas sans enregistrer de données.",
    "请输入 0–2000 mL 之间的奶量。":
      "Saisissez une quantité entre 0 et 2000 mL.",
  },
  de: {
    选择奶量: "Milchmenge auswählen",
    滑动选择奶量: "Milchmenge durch Wischen auswählen",
    点击数字可直接输入: "Tippe auf die Zahl, um eine Menge einzugeben",
    左右两侧均可上下滑动: "Wische auf beiden Seiten nach oben oder unten",
    奶量滑块: "Schieberegler für Milchmenge",
    "向上增加，向下减少，每次 5 mL":
      "Nach oben erhöhen, nach unten verringern – jeweils um 5 mL",
    确定奶量: "Menge bestätigen",
    "确认后返回喂养表单，不会保存记录。":
      "Kehrt zum Fütterungsformular zurück, ohne einen Eintrag zu speichern.",
    "请输入 0–2000 mL 之间的奶量。":
      "Gib eine Menge zwischen 0 und 2000 mL ein.",
  },
  hi: {
    选择奶量: "दूध की मात्रा चुनें",
    滑动选择奶量: "दूध की मात्रा चुनने के लिए स्लाइड करें",
    点击数字可直接输入: "नंबर पर टैप करके मात्रा लिखें",
    左右两侧均可上下滑动: "दोनों में से किसी भी ओर ऊपर या नीचे स्लाइड करें",
    奶量滑块: "दूध की मात्रा का स्लाइडर",
    "向上增加，向下减少，每次 5 mL":
      "5 mL के चरणों में बढ़ाने के लिए ऊपर और घटाने के लिए नीचे स्लाइड करें",
    确定奶量: "मात्रा की पुष्टि करें",
    "确认后返回喂养表单，不会保存记录。":
      "बिना रिकॉर्ड सहेजे दूध पिलाने के फ़ॉर्म पर लौटता है।",
    "请输入 0–2000 mL 之间的奶量。": "0 से 2000 mL के बीच की मात्रा दर्ज करें।",
  },
  it: {
    选择奶量: "Scegli la quantità di latte",
    滑动选择奶量: "Scorri per scegliere la quantità di latte",
    点击数字可直接输入: "Tocca il numero per inserire una quantità",
    左右两侧均可上下滑动: "Scorri verso l’alto o il basso su uno dei due lati",
    奶量滑块: "Cursore della quantità di latte",
    "向上增加，向下减少，每次 5 mL":
      "Scorri verso l’alto per aumentare o verso il basso per diminuire, di 5 mL alla volta",
    确定奶量: "Conferma quantità",
    "确认后返回喂养表单，不会保存记录。":
      "Torna al modulo della poppata senza salvare una registrazione.",
    "请输入 0–2000 mL 之间的奶量。":
      "Inserisci una quantità compresa tra 0 e 2000 mL.",
  },
  ja: {
    选择奶量: "ミルク量を選ぶ",
    滑动选择奶量: "スライドしてミルク量を選ぶ",
    点击数字可直接输入: "数字をタップして量を入力",
    左右两侧均可上下滑动: "左右どちら側でも上下にスライド",
    奶量滑块: "ミルク量のスライダー",
    "向上增加，向下减少，每次 5 mL":
      "上にスライドで増量、下にスライドで減量。5 mLずつ調整します",
    确定奶量: "量を確定",
    "确认后返回喂养表单，不会保存记录。":
      "記録を保存せずに授乳フォームに戻ります。",
    "请输入 0–2000 mL 之间的奶量。": "0〜2000 mLの量を入力してください。",
  },
  ko: {
    选择奶量: "수유량 선택",
    滑动选择奶量: "밀어서 수유량 선택",
    点击数字可直接输入: "숫자를 탭해 양을 직접 입력하세요",
    左右两侧均可上下滑动: "양쪽 어디에서나 위아래로 밀어 조절하세요",
    奶量滑块: "수유량 슬라이더",
    "向上增加，向下减少，每次 5 mL":
      "위로 밀면 5 mL씩 늘어나고 아래로 밀면 줄어듭니다",
    确定奶量: "수유량 확인",
    "确认后返回喂养表单，不会保存记录。":
      "기록을 저장하지 않고 수유 입력 화면으로 돌아갑니다.",
    "请输入 0–2000 mL 之间的奶量。": "0~2000 mL 사이의 양을 입력하세요.",
  },
  es: {
    选择奶量: "Elige la cantidad de leche",
    滑动选择奶量: "Desliza para elegir la cantidad de leche",
    点击数字可直接输入: "Toca el número para escribir una cantidad",
    左右两侧均可上下滑动:
      "Desliza hacia arriba o abajo por cualquiera de los lados",
    奶量滑块: "Control deslizante de cantidad de leche",
    "向上增加，向下减少，每次 5 mL":
      "Desliza arriba para aumentar o abajo para reducir, de 5 mL en 5 mL",
    确定奶量: "Confirmar cantidad",
    "确认后返回喂养表单，不会保存记录。":
      "Vuelve al formulario de la toma sin guardar un registro.",
    "请输入 0–2000 mL 之间的奶量。":
      "Introduce una cantidad entre 0 y 2000 mL.",
  },
  th: {
    选择奶量: "เลือกปริมาณนม",
    滑动选择奶量: "เลื่อนเพื่อเลือกปริมาณนม",
    点击数字可直接输入: "แตะตัวเลขเพื่อพิมพ์ปริมาณ",
    左右两侧均可上下滑动: "เลื่อนขึ้นหรือลงได้ทั้งสองด้าน",
    奶量滑块: "แถบเลื่อนปริมาณนม",
    "向上增加，向下减少，每次 5 mL":
      "เลื่อนขึ้นเพื่อเพิ่มหรือลงเพื่อลด ครั้งละ 5 mL",
    确定奶量: "ยืนยันปริมาณ",
    "确认后返回喂养表单，不会保存记录。":
      "กลับไปยังแบบฟอร์มการให้นมโดยไม่บันทึกข้อมูล",
    "请输入 0–2000 mL 之间的奶量。": "ป้อนปริมาณระหว่าง 0 ถึง 2000 mL",
  },
  vi: {
    选择奶量: "Chọn lượng sữa",
    滑动选择奶量: "Trượt để chọn lượng sữa",
    点击数字可直接输入: "Chạm vào số để nhập lượng sữa",
    左右两侧均可上下滑动: "Trượt lên hoặc xuống ở một trong hai bên",
    奶量滑块: "Thanh trượt lượng sữa",
    "向上增加，向下减少，每次 5 mL":
      "Trượt lên để tăng hoặc xuống để giảm, mỗi lần 5 mL",
    确定奶量: "Xác nhận lượng sữa",
    "确认后返回喂养表单，不会保存记录。":
      "Trở về biểu mẫu cho bú mà không lưu bản ghi.",
    "请输入 0–2000 mL 之间的奶量。":
      "Nhập lượng sữa trong khoảng từ 0 đến 2000 mL.",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(milkAmountEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function milkAmountEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
