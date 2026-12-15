import type { SupportedLocale } from "../locales";

// The App icon picker and the holiday icon suggestion on Today (15 December
// 2026). Every icon change is the person's own choice (App Review 4.6).
export const seasonalIconEnglish = {
  应用图标: "App icon",
  默认: "Default",
  圣诞: "Christmas",
  新年: "New Year",
  春节: "Chinese New Year",
  "选择后立即更换主屏幕上的图标，iOS 会提示图标已更改。":
    "Changes the Home Screen icon straight away. iOS shows a message to confirm the change.",
  "无法更换图标，请重试。": "Could not change the icon. Please try again.",
  "换上圣诞图标？": "Try the Christmas icon?",
  "换上新年图标？": "Try the New Year icon?",
  "换上春节图标？": "Try the Chinese New Year icon?",
  "主屏幕上的图标会换成节日版本，iOS 会提示图标已更改。随时可在“应用图标”中换回。":
    "Your Home Screen icon gets a holiday look, and iOS confirms the change. You can switch back any time under App icon.",
  使用此图标: "Use this icon",
  暂不: "Not now",
} as const;

type TextKey = keyof typeof seasonalIconEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;
const BODY =
  "主屏幕上的图标会换成节日版本，iOS 会提示图标已更改。随时可在“应用图标”中换回。";
const FOOTER = "选择后立即更换主屏幕上的图标，iOS 会提示图标已更改。";

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    应用图标: "App 圖示",
    默认: "預設",
    圣诞: "聖誕",
    新年: "新年",
    春节: "春節",
    [FOOTER]: "選擇後會立即更換主畫面上的圖示，iOS 會提示圖示已更改。",
    "无法更换图标，请重试。": "無法更換圖示，請重試。",
    "换上圣诞图标？": "換上聖誕圖示？",
    "换上新年图标？": "換上新年圖示？",
    "换上春节图标？": "換上春節圖示？",
    [BODY]:
      "主畫面上的圖示會換成節日版本，iOS 會提示圖示已更改。隨時可在「App 圖示」中換回。",
    使用此图标: "使用此圖示",
    暂不: "暫不",
  },
  fr: {
    应用图标: "Icône de l’app",
    默认: "Par défaut",
    圣诞: "Noël",
    新年: "Nouvel An",
    春节: "Nouvel An chinois",
    [FOOTER]:
      "Change aussitôt l’icône de l’écran d’accueil. iOS affiche un message pour confirmer le changement.",
    "无法更换图标，请重试。":
      "Impossible de changer l’icône. Veuillez réessayer.",
    "换上圣诞图标？": "Essayer l’icône de Noël ?",
    "换上新年图标？": "Essayer l’icône du Nouvel An ?",
    "换上春节图标？": "Essayer l’icône du Nouvel An chinois ?",
    [BODY]:
      "L’icône de l’écran d’accueil prend un air de fête, et iOS confirme le changement. Vous pouvez revenir en arrière à tout moment dans Icône de l’app.",
    使用此图标: "Utiliser cette icône",
    暂不: "Plus tard",
  },
  de: {
    应用图标: "App-Symbol",
    默认: "Standard",
    圣诞: "Weihnachten",
    新年: "Neujahr",
    春节: "Chinesisches Neujahr",
    [FOOTER]:
      "Ändert das Symbol auf dem Home-Bildschirm sofort. iOS bestätigt die Änderung mit einer Meldung.",
    "无法更换图标，请重试。":
      "Das Symbol konnte nicht geändert werden. Bitte versuche es erneut.",
    "换上圣诞图标？": "Weihnachtssymbol ausprobieren?",
    "换上新年图标？": "Neujahrssymbol ausprobieren?",
    "换上春节图标？": "Symbol zum Chinesischen Neujahr ausprobieren?",
    [BODY]:
      "Das Symbol auf dem Home-Bildschirm bekommt einen festlichen Look, und iOS bestätigt die Änderung. Unter „App-Symbol“ kannst du jederzeit zurückwechseln.",
    使用此图标: "Dieses Symbol verwenden",
    暂不: "Nicht jetzt",
  },
  hi: {
    应用图标: "ऐप आइकन",
    默认: "डिफ़ॉल्ट",
    圣诞: "क्रिसमस",
    新年: "नया साल",
    春节: "चीनी नव वर्ष",
    [FOOTER]:
      "होम स्क्रीन का आइकन तुरंत बदल जाता है। iOS बदलाव की पुष्टि के लिए एक संदेश दिखाता है।",
    "无法更换图标，请重试。": "आइकन नहीं बदला जा सका। कृपया फिर से कोशिश करें।",
    "换上圣诞图标？": "क्रिसमस आइकन आज़माएँ?",
    "换上新年图标？": "नए साल का आइकन आज़माएँ?",
    "换上春节图标？": "चीनी नव वर्ष का आइकन आज़माएँ?",
    [BODY]:
      "होम स्क्रीन का आइकन त्योहार वाला रूप ले लेता है, और iOS बदलाव की पुष्टि करता है। आप कभी भी ऐप आइकन में जाकर वापस बदल सकते हैं।",
    使用此图标: "यह आइकन इस्तेमाल करें",
    暂不: "अभी नहीं",
  },
  it: {
    应用图标: "Icona dell’app",
    默认: "Predefinita",
    圣诞: "Natale",
    新年: "Capodanno",
    春节: "Capodanno cinese",
    [FOOTER]:
      "Cambia subito l’icona nella schermata Home. iOS mostra un messaggio per confermare la modifica.",
    "无法更换图标，请重试。": "Impossibile cambiare l’icona. Riprova.",
    "换上圣诞图标？": "Provare l’icona di Natale?",
    "换上新年图标？": "Provare l’icona di Capodanno?",
    "换上春节图标？": "Provare l’icona del Capodanno cinese?",
    [BODY]:
      "L’icona nella schermata Home assume un aspetto festivo e iOS conferma la modifica. Puoi tornare indietro in qualsiasi momento da Icona dell’app.",
    使用此图标: "Usa questa icona",
    暂不: "Non ora",
  },
  ja: {
    应用图标: "アプリアイコン",
    默认: "デフォルト",
    圣诞: "クリスマス",
    新年: "お正月",
    春节: "春節",
    [FOOTER]:
      "ホーム画面のアイコンがすぐに変わります。変更時には iOS が確認メッセージを表示します。",
    "无法更换图标，请重试。":
      "アイコンを変更できませんでした。もう一度お試しください。",
    "换上圣诞图标？": "クリスマスのアイコンにしますか？",
    "换上新年图标？": "お正月のアイコンにしますか？",
    "换上春节图标？": "春節のアイコンにしますか？",
    [BODY]:
      "ホーム画面のアイコンが季節の装いになり、iOS が変更を知らせます。「アプリアイコン」からいつでも元に戻せます。",
    使用此图标: "このアイコンにする",
    暂不: "今はしない",
  },
  ko: {
    应用图标: "앱 아이콘",
    默认: "기본",
    圣诞: "크리스마스",
    新年: "새해",
    春节: "춘절",
    [FOOTER]:
      "홈 화면 아이콘이 바로 바뀝니다. iOS가 변경을 확인하는 메시지를 표시합니다.",
    "无法更换图标，请重试。":
      "아이콘을 변경할 수 없습니다. 다시 시도해 주세요.",
    "换上圣诞图标？": "크리스마스 아이콘으로 바꿀까요?",
    "换上新年图标？": "새해 아이콘으로 바꿀까요?",
    "换上春节图标？": "춘절 아이콘으로 바꿀까요?",
    [BODY]:
      "홈 화면 아이콘이 명절 분위기로 바뀌고, iOS가 변경을 알려 줍니다. 언제든지 앱 아이콘에서 되돌릴 수 있습니다.",
    使用此图标: "이 아이콘 사용",
    暂不: "나중에",
  },
  es: {
    应用图标: "Icono de la app",
    默认: "Predeterminado",
    圣诞: "Navidad",
    新年: "Año Nuevo",
    春节: "Año Nuevo chino",
    [FOOTER]:
      "Cambia el icono de la pantalla de inicio al momento. iOS muestra un mensaje para confirmar el cambio.",
    "无法更换图标，请重试。":
      "No se pudo cambiar el icono. Inténtalo de nuevo.",
    "换上圣诞图标？": "¿Probar el icono de Navidad?",
    "换上新年图标？": "¿Probar el icono de Año Nuevo?",
    "换上春节图标？": "¿Probar el icono del Año Nuevo chino?",
    [BODY]:
      "El icono de la pantalla de inicio adopta un aire festivo y iOS confirma el cambio. Puedes volver al original cuando quieras en Icono de la app.",
    使用此图标: "Usar este icono",
    暂不: "Ahora no",
  },
  th: {
    应用图标: "ไอคอนแอป",
    默认: "ค่าเริ่มต้น",
    圣诞: "คริสต์มาส",
    新年: "ปีใหม่",
    春节: "ตรุษจีน",
    [FOOTER]:
      "เปลี่ยนไอคอนบนหน้าจอโฮมทันที และ iOS จะแสดงข้อความยืนยันการเปลี่ยน",
    "无法更换图标，请重试。": "เปลี่ยนไอคอนไม่ได้ โปรดลองอีกครั้ง",
    "换上圣诞图标？": "ลองใช้ไอคอนคริสต์มาสไหม",
    "换上新年图标？": "ลองใช้ไอคอนปีใหม่ไหม",
    "换上春节图标？": "ลองใช้ไอคอนตรุษจีนไหม",
    [BODY]:
      "ไอคอนบนหน้าจอโฮมจะเปลี่ยนเป็นแบบเทศกาล และ iOS จะแจ้งยืนยันการเปลี่ยน คุณเปลี่ยนกลับได้ทุกเมื่อที่ ไอคอนแอป",
    使用此图标: "ใช้ไอคอนนี้",
    暂不: "ไว้ทีหลัง",
  },
  vi: {
    应用图标: "Biểu tượng ứng dụng",
    默认: "Mặc định",
    圣诞: "Giáng sinh",
    新年: "Năm mới",
    春节: "Năm mới Trung Quốc",
    [FOOTER]:
      "Đổi biểu tượng trên Màn hình chính ngay lập tức. iOS sẽ hiện thông báo xác nhận thay đổi.",
    "无法更换图标，请重试。": "Không thể đổi biểu tượng. Vui lòng thử lại.",
    "换上圣诞图标？": "Dùng thử biểu tượng Giáng sinh?",
    "换上新年图标？": "Dùng thử biểu tượng Năm mới?",
    "换上春节图标？": "Dùng thử biểu tượng Năm mới Trung Quốc?",
    [BODY]:
      "Biểu tượng trên Màn hình chính sẽ mang không khí lễ hội và iOS sẽ xác nhận thay đổi. Bạn có thể đổi lại bất cứ lúc nào trong Biểu tượng ứng dụng.",
    使用此图标: "Dùng biểu tượng này",
    暂不: "Để sau",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(seasonalIconEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function seasonalIconEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
