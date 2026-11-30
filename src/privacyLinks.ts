import type { SupportedLocale } from "./locales";

// Keep these public, fixed destinations aligned with App Store Connect.
// Never append account, family, record or sign-in information to these URLs.
export const PRIVACY_POLICY_URL =
  "https://github4me.github.io/my-little-days-privacy/privacy/";
export const SUPPORT_WEBSITE_URL =
  "https://github4me.github.io/my-little-days-privacy/";

type PrivacyLinkCopy = {
  privacy: string;
  support: string;
  destination: string;
  error: string;
};

const messages: Record<SupportedLocale, PrivacyLinkCopy> = {
  en: {
    privacy: "Privacy policy",
    support: "Support website",
    destination: "Opens in your browser · English",
    error:
      "Could not open the page. Try again, or copy this address into your browser.",
  },
  "zh-Hans": {
    privacy: "隐私政策",
    support: "支持网站",
    destination: "在浏览器中打开 · 英文",
    error: "无法打开网页。请重试，或复制以下地址到浏览器中打开。",
  },
  "zh-Hant": {
    privacy: "隱私政策",
    support: "支援網站",
    destination: "在瀏覽器中開啟 · 英文",
    error: "無法開啟網頁。請重試，或複製以下網址到瀏覽器中開啟。",
  },
  fr: {
    privacy: "Politique de confidentialité",
    support: "Site d’assistance",
    destination: "S’ouvre dans votre navigateur · Anglais",
    error:
      "Impossible d’ouvrir la page. Réessayez ou copiez cette adresse dans votre navigateur.",
  },
  de: {
    privacy: "Datenschutzerklärung",
    support: "Support-Website",
    destination: "Öffnet sich im Browser · Englisch",
    error:
      "Die Seite konnte nicht geöffnet werden. Versuche es erneut oder kopiere diese Adresse in deinen Browser.",
  },
  hi: {
    privacy: "गोपनीयता नीति",
    support: "सहायता वेबसाइट",
    destination: "आपके ब्राउज़र में खुलेगा · अंग्रेज़ी",
    error:
      "पेज नहीं खुल सका। फिर से कोशिश करें या यह पता अपने ब्राउज़र में कॉपी करें।",
  },
  it: {
    privacy: "Informativa sulla privacy",
    support: "Sito di assistenza",
    destination: "Si apre nel browser · Inglese",
    error:
      "Impossibile aprire la pagina. Riprova o copia questo indirizzo nel browser.",
  },
  ja: {
    privacy: "プライバシーポリシー",
    support: "サポートサイト",
    destination: "ブラウザで開きます · 英語",
    error:
      "ページを開けませんでした。もう一度お試しいただくか、このアドレスをブラウザにコピーしてください。",
  },
  ko: {
    privacy: "개인정보 처리방침",
    support: "지원 웹사이트",
    destination: "브라우저에서 열림 · 영어",
    error:
      "페이지를 열 수 없습니다. 다시 시도하거나 이 주소를 브라우저에 복사하세요.",
  },
  es: {
    privacy: "Política de privacidad",
    support: "Sitio web de ayuda",
    destination: "Se abre en el navegador · Inglés",
    error:
      "No se pudo abrir la página. Inténtalo de nuevo o copia esta dirección en tu navegador.",
  },
  th: {
    privacy: "นโยบายความเป็นส่วนตัว",
    support: "เว็บไซต์ช่วยเหลือ",
    destination: "เปิดในเบราว์เซอร์ · ภาษาอังกฤษ",
    error:
      "เปิดหน้าเว็บไม่ได้ โปรดลองอีกครั้งหรือคัดลอกที่อยู่นี้ไปเปิดในเบราว์เซอร์",
  },
  vi: {
    privacy: "Chính sách quyền riêng tư",
    support: "Trang web hỗ trợ",
    destination: "Mở trong trình duyệt · Tiếng Anh",
    error:
      "Không thể mở trang. Hãy thử lại hoặc sao chép địa chỉ này vào trình duyệt.",
  },
};

export function privacyLinkCopy(locale: SupportedLocale): PrivacyLinkCopy {
  return messages[locale];
}
