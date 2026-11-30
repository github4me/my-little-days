import type { SupportedLocale } from "../locales";

const templates = [
  "Once accepted, your account enters permanent deletion and access stops. Shared family records you created or edited remain available to other members, with your account attribution removed. Identity deletion is complete only when the service confirms it. Previously migrated local data is not restored.",
  "I understand my account will be deleted and shared family records will remain for other members.",
  "Every family member can edit or delete shared records. The last successful server save wins; the first successful deletion is final. Shared records remain for other members when someone leaves or deletes their account.",
] as const;

const translations: Partial<
  Record<SupportedLocale, readonly [string, string, string]>
> = {
  "zh-Hant": [
    "服務接受申請後，你的帳戶將進入永久刪除流程，存取權會立即停止。你建立或編輯的共享家庭記錄會保留給其他成員，並移除你的帳戶歸屬資訊。身分帳戶刪除只有在服務確認後才算完成；不會恢復已遷移的原本機資料。",
    "我了解帳戶將被刪除，共享家庭記錄仍會保留給其他成員。",
    "每位家庭成員都能修改或刪除共享記錄。以最後一次成功儲存到伺服器的內容為準，首次成功刪除後不能恢復。成員離開或刪除帳戶時，共享記錄仍保留給其他成員。",
  ],
  de: [
    "Sobald die Anfrage angenommen wurde, beginnt die dauerhafte Löschung deines Kontos und dein Zugriff endet. Von dir erstellte oder bearbeitete gemeinsame Familienaufzeichnungen bleiben für andere Mitglieder verfügbar; die Zuordnung zu deinem Konto wird entfernt. Die Kontolöschung ist erst nach Bestätigung durch den Dienst abgeschlossen. Zuvor übertragene lokale Daten werden nicht wiederhergestellt.",
    "Ich verstehe, dass mein Konto gelöscht wird und gemeinsame Familienaufzeichnungen für andere Mitglieder erhalten bleiben.",
    "Jedes Familienmitglied kann gemeinsame Aufzeichnungen bearbeiten oder löschen. Die letzte erfolgreiche Speicherung auf dem Server gilt; die erste erfolgreiche Löschung ist endgültig. Beim Verlassen oder Löschen eines Kontos bleiben gemeinsame Aufzeichnungen für andere Mitglieder erhalten.",
  ],
  es: [
    "Al aceptarse la solicitud, comienza la eliminación permanente de tu cuenta y se bloquea el acceso. Los registros familiares compartidos que creaste o editaste siguen disponibles para los demás miembros, sin la atribución a tu cuenta. La eliminación de la cuenta solo se completa cuando el servicio la confirma. No se restauran los datos locales migrados anteriormente.",
    "Entiendo que se eliminará mi cuenta y que los registros familiares compartidos se conservarán para los demás miembros.",
    "Cualquier miembro puede editar o eliminar registros compartidos. Prevalece el último guardado correcto en el servidor; la primera eliminación correcta es definitiva. Los registros compartidos se conservan para los demás cuando alguien abandona la familia o elimina su cuenta.",
  ],
  fr: [
    "Une fois la demande acceptée, la suppression définitive de votre compte commence et son accès est interrompu. Les données familiales partagées que vous avez créées ou modifiées restent accessibles aux autres membres, sans attribution à votre compte. La suppression du compte n’est terminée qu’après confirmation du service. Les données locales précédemment transférées ne sont pas restaurées.",
    "Je comprends que mon compte sera supprimé et que les données familiales partagées resteront accessibles aux autres membres.",
    "Chaque membre peut modifier ou supprimer les données partagées. Le dernier enregistrement réussi sur le serveur prévaut ; la première suppression réussie est définitive. Les données restent accessibles aux autres membres si une personne quitte la famille ou supprime son compte.",
  ],
  it: [
    "Una volta accettata la richiesta, inizia l’eliminazione definitiva del tuo account e l’accesso termina. I dati familiari condivisi che hai creato o modificato restano disponibili agli altri membri, senza attribuzione al tuo account. L’eliminazione dell’account è completata solo dopo la conferma del servizio. I dati locali già trasferiti non vengono ripristinati.",
    "Comprendo che il mio account verrà eliminato e che i dati familiari condivisi resteranno disponibili agli altri membri.",
    "Ogni membro può modificare o eliminare i dati condivisi. Prevale l’ultimo salvataggio riuscito sul server; la prima eliminazione riuscita è definitiva. I dati condivisi restano agli altri membri quando qualcuno lascia la famiglia o elimina il proprio account.",
  ],
  ja: [
    "申請が受理されると、アカウントの完全削除が開始され、アクセスが停止します。あなたが作成・編集した家族の共有記録は他のメンバーのために保持され、あなたのアカウントとの関連付けは削除されます。アカウント削除はサービスが完了を確認した時点で完了します。移行済みの端末内データは復元されません。",
    "アカウントは削除されますが、家族の共有記録は他のメンバーのために保持されることを理解しました。",
    "家族の全メンバーが共有記録を編集・削除できます。サーバーに最後に保存された内容が優先され、最初に成功した削除は取り消せません。メンバーが退出・アカウント削除しても、共有記録は他のメンバーのために保持されます。",
  ],
  ko: [
    "요청이 수락되면 계정의 영구 삭제가 시작되고 접근이 중단됩니다. 내가 만들거나 수정한 가족 공유 기록은 다른 구성원을 위해 유지되며 내 계정과의 연결 정보는 제거됩니다. 계정 삭제는 서비스에서 완료를 확인해야 완료됩니다. 이전에 이전한 기기의 로컬 데이터는 복원되지 않습니다.",
    "내 계정은 삭제되지만 가족 공유 기록은 다른 구성원을 위해 유지됨을 이해합니다.",
    "모든 가족 구성원이 공유 기록을 수정하거나 삭제할 수 있습니다. 서버에 마지막으로 저장된 내용이 적용되며, 최초로 성공한 삭제는 되돌릴 수 없습니다. 구성원이 가족을 떠나거나 계정을 삭제해도 공유 기록은 다른 구성원을 위해 유지됩니다.",
  ],
  hi: [
    "अनुरोध स्वीकार होते ही खाते को स्थायी रूप से हटाने की प्रक्रिया शुरू होती है और उसकी पहुँच बंद हो जाती है। आपके बनाए या बदले हुए साझा पारिवारिक रिकॉर्ड अन्य सदस्यों के लिए उपलब्ध रहते हैं; आपके खाते से उनका संबंध हटा दिया जाता है। सेवा की पुष्टि के बाद ही खाता हटाना पूरा होता है। पहले स्थानांतरित किया गया स्थानीय डेटा वापस नहीं आएगा।",
    "मैं समझता/समझती हूँ कि मेरा खाता हट जाएगा, लेकिन साझा पारिवारिक रिकॉर्ड अन्य सदस्यों के लिए बने रहेंगे।",
    "हर सदस्य साझा रिकॉर्ड बदल या हटा सकता है। सर्वर पर आखिरी सफल सेव लागू होता है; पहली सफल डिलीट अंतिम होती है। किसी सदस्य के परिवार छोड़ने या खाता हटाने पर साझा रिकॉर्ड अन्य सदस्यों के लिए बने रहते हैं।",
  ],
  th: [
    "เมื่อคำขอได้รับการยอมรับ บัญชีจะเข้าสู่กระบวนการลบอย่างถาวรและการเข้าถึงจะหยุดลง บันทึกครอบครัวที่คุณสร้างหรือแก้ไขและแชร์ไว้จะยังคงให้สมาชิกคนอื่นใช้งานได้ โดยลบข้อมูลที่เชื่อมโยงกับบัญชีของคุณ การลบบัญชีจะเสร็จสมบูรณ์เมื่อบริการยืนยันเท่านั้น ข้อมูลในเครื่องที่เคยย้ายแล้วจะไม่ถูกกู้คืน",
    "ฉันเข้าใจว่าบัญชีจะถูกลบ แต่บันทึกครอบครัวที่แชร์ไว้จะยังคงอยู่สำหรับสมาชิกคนอื่น",
    "สมาชิกทุกคนแก้ไขหรือลบบันทึกที่แชร์ได้ ยึดการบันทึกสำเร็จครั้งล่าสุดบนเซิร์ฟเวอร์เป็นหลัก และการลบสำเร็จครั้งแรกถือเป็นที่สิ้นสุด เมื่อสมาชิกออกจากครอบครัวหรือลบบัญชี บันทึกที่แชร์ไว้ยังคงอยู่สำหรับคนอื่น",
  ],
  vi: [
    "Khi yêu cầu được chấp nhận, quá trình xóa tài khoản vĩnh viễn bắt đầu và quyền truy cập chấm dứt. Các bản ghi gia đình dùng chung do bạn tạo hoặc chỉnh sửa vẫn được giữ cho thành viên khác; thông tin liên kết với tài khoản của bạn sẽ bị xóa. Việc xóa tài khoản chỉ hoàn tất khi dịch vụ xác nhận. Dữ liệu cục bộ đã chuyển trước đó không được khôi phục.",
    "Tôi hiểu rằng tài khoản sẽ bị xóa nhưng các bản ghi gia đình dùng chung vẫn được giữ cho thành viên khác.",
    "Mọi thành viên đều có thể sửa hoặc xóa bản ghi dùng chung. Lần lưu thành công cuối cùng trên máy chủ được ưu tiên; lần xóa thành công đầu tiên là vĩnh viễn. Bản ghi dùng chung vẫn được giữ cho thành viên khác khi ai đó rời gia đình hoặc xóa tài khoản.",
  ],
};

export function familyRetentionEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  const index = templates.findIndex((value) => value === template);
  return index < 0 ? undefined : translations[locale]?.[index];
}
