import type { SupportedLocale } from "../locales";
import { localizedSupportMessages } from "../support/localizedMessages";

type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

export const SUPPORT_PRIVACY_ENGLISH =
  "On iOS, you can choose a one-time support purchase. Apple handles payment; My Little Days does not receive your card or Apple Account details or link support to your baby, family or app sign-in. Unfinished transactions are recovered only through StoreKit; receipts and purchase history are not uploaded to My Little Days servers.";

export const SUPPORT_GLOBAL_ENGLISH = [
  "Buy me a coffee",
  "View support options",
  "Optional, one-time support. No subscription or feature unlocks.",
  "Optional support",
  SUPPORT_PRIVACY_ENGLISH,
] as const;

const copy: Record<
  TranslatedLocale,
  { hint: string; privacyTitle: string; privacy: string }
> = {
  "zh-Hant": {
    hint: "查看支持選項",
    privacyTitle: "自願支持",
    privacy:
      "iOS 上可以選擇單次支持。付款由 Apple 處理；小日子不會收到你的銀行卡或 Apple 帳號詳細資訊，也不會將支持與你的寶寶、家庭或 App 登入關聯。未完成交易僅透過 StoreKit 恢復；收據和購買記錄不會上傳至小日子伺服器。",
  },
  fr: {
    hint: "Voir les options de soutien",
    privacyTitle: "Soutien facultatif",
    privacy:
      "Sur iOS, vous pouvez choisir un achat de soutien ponctuel. Apple gère le paiement ; My Little Days ne reçoit ni vos données de carte ni celles de votre compte Apple et ne relie pas votre soutien à votre bébé, votre famille ou votre connexion à l’app. Les transactions inachevées sont récupérées uniquement par StoreKit ; les reçus et l’historique d’achats ne sont pas envoyés aux serveurs de My Little Days.",
  },
  de: {
    hint: "Unterstützungsoptionen ansehen",
    privacyTitle: "Freiwillige Unterstützung",
    privacy:
      "Auf iOS kannst du einen einmaligen Unterstützungskauf tätigen. Apple wickelt die Zahlung ab. My Little Days erhält keine Karten- oder Apple-Account-Daten und verknüpft die Unterstützung nicht mit deinem Baby, deiner Familie oder deiner App-Anmeldung. Unvollständige Transaktionen werden nur über StoreKit wieder aufgenommen. Belege und Kaufhistorie werden nicht auf die Server von My Little Days hochgeladen.",
  },
  es: {
    hint: "Ver opciones de apoyo",
    privacyTitle: "Apoyo opcional",
    privacy:
      "En iOS puedes realizar una compra de apoyo puntual. Apple gestiona el pago; My Little Days no recibe los datos de tu tarjeta ni de tu cuenta de Apple, ni vincula el apoyo con tu bebé, tu familia o tu inicio de sesión en la app. Las transacciones incompletas se recuperan solo mediante StoreKit; los recibos y el historial de compras no se envían a los servidores de My Little Days.",
  },
  it: {
    hint: "Vedi le opzioni di sostegno",
    privacyTitle: "Sostegno facoltativo",
    privacy:
      "Su iOS puoi scegliere un acquisto di sostegno una tantum. Apple gestisce il pagamento; My Little Days non riceve i dati della tua carta o del tuo Apple Account, né collega il sostegno al tuo bambino, alla tua famiglia o al tuo accesso all’app. Le transazioni incompiute vengono recuperate solo tramite StoreKit; le ricevute e la cronologia acquisti non vengono inviate ai server di My Little Days.",
  },
  ja: {
    hint: "応援の選択肢を見る",
    privacyTitle: "任意の応援",
    privacy:
      "iOSでは1回ごとの応援を購入できます。支払いはAppleが処理します。My Little DaysがカードやApple Accountの詳細を受け取ったり、応援を赤ちゃん、家族、アプリへのログインと関連付けたりすることはありません。未完了の取引はStoreKitのみで再開され、領収書や購入履歴がMy Little Daysのサーバーに送信されることはありません。",
  },
  ko: {
    hint: "후원 옵션 보기",
    privacyTitle: "선택적 후원",
    privacy:
      "iOS에서 일회성 후원 구매를 선택할 수 있습니다. Apple이 결제를 처리하며, My Little Days는 카드나 Apple 계정의 상세 정보를 받거나 후원을 아기, 가족 또는 앱 로그인과 연결하지 않습니다. 완료되지 않은 거래는 StoreKit을 통해서만 복구하며, 영수증과 구입 내역은 My Little Days 서버에 업로드하지 않습니다.",
  },
  hi: {
    hint: "सहयोग के विकल्प देखें",
    privacyTitle: "वैकल्पिक सहयोग",
    privacy:
      "iOS पर आप एक बार के सहयोग की खरीद चुन सकते हैं। भुगतान Apple संभालता है; My Little Days को आपके कार्ड या Apple खाते की जानकारी नहीं मिलती और सहयोग को आपके बच्चे, परिवार या ऐप लॉगिन से नहीं जोड़ा जाता। अधूरे लेन-देन केवल StoreKit के माध्यम से फिर शुरू किए जाते हैं; रसीदें और खरीद इतिहास My Little Days के सर्वर पर अपलोड नहीं किए जाते।",
  },
  th: {
    hint: "ดูตัวเลือกสนับสนุน",
    privacyTitle: "การสนับสนุนตามความสมัครใจ",
    privacy:
      "บน iOS คุณเลือกซื้อเพื่อสนับสนุนแบบครั้งเดียวได้ Apple จัดการการชำระเงิน โดย My Little Days ไม่ได้รับข้อมูลบัตรหรือบัญชี Apple และไม่เชื่อมโยงการสนับสนุนกับลูก ครอบครัว หรือการลงชื่อเข้าใช้แอปของคุณ ธุรกรรมที่ยังไม่เสร็จจะกู้คืนผ่าน StoreKit เท่านั้น ใบเสร็จและประวัติการซื้อจะไม่ถูกอัปโหลดไปยังเซิร์ฟเวอร์ของ My Little Days",
  },
  vi: {
    hint: "Xem các mức ủng hộ",
    privacyTitle: "Ủng hộ tự nguyện",
    privacy:
      "Trên iOS, bạn có thể chọn mua để ủng hộ một lần. Apple xử lý thanh toán; My Little Days không nhận thông tin thẻ hay Tài khoản Apple và không liên kết khoản ủng hộ với bé, gia đình hay tài khoản đăng nhập ứng dụng của bạn. Giao dịch chưa hoàn tất chỉ được khôi phục qua StoreKit; biên nhận và lịch sử mua hàng không được tải lên máy chủ My Little Days.",
  },
};

export function supportEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const messages = localizedSupportMessages[locale];
  switch (template) {
    case "Buy me a coffee":
      return messages["support.title"];
    case "View support options":
      return copy[locale].hint;
    case "Optional, one-time support. No subscription or feature unlocks.":
      return messages["support.essential"];
    case "Optional support":
      return copy[locale].privacyTitle;
    case SUPPORT_PRIVACY_ENGLISH:
      return copy[locale].privacy;
    default:
      return undefined;
  }
}
