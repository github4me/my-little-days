import type { SupportedLocale } from "../locales";

export const feedDiscardEnglish = {
  "无法放弃记录。记录可能已更改，请关闭后重试。":
    "Could not discard this record. It may have changed. Close and try again.",
  "放弃本次喂养？": "Discard this feed?",
  "结束计时并删除这条喂养记录。此操作无法撤销。":
    "Stop the timer and delete this feeding record. This cannot be undone.",
  "家庭记录的删除将在联网后同步。":
    "The deletion of this family record will sync when you're online.",
  保留记录: "Keep record",
  放弃记录: "Discard record",
  正在放弃记录: "Discarding record",
} as const;

type TextKey = keyof typeof feedDiscardEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "無法放棄記錄。記錄可能已變更，請關閉後重試。",
    "放弃本次喂养？": "放棄本次餵養？",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "結束計時並刪除這筆餵養記錄。此操作無法復原。",
    "家庭记录的删除将在联网后同步。": "家庭記錄的刪除將在連線後同步。",
    保留记录: "保留記錄",
    放弃记录: "放棄記錄",
    正在放弃记录: "正在放棄記錄",
  },
  fr: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "Impossible de supprimer cet enregistrement. Il a peut-être changé. Fermez puis réessayez.",
    "放弃本次喂养？": "Supprimer ce repas ?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "Arrêter le minuteur et supprimer cet enregistrement de repas. Cette action est irréversible.",
    "家庭记录的删除将在联网后同步。":
      "La suppression de cet enregistrement familial sera synchronisée une fois en ligne.",
    保留记录: "Garder l’enregistrement",
    放弃记录: "Supprimer l’enregistrement",
    正在放弃记录: "Suppression en cours",
  },
  de: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "Dieser Eintrag konnte nicht verworfen werden. Er wurde möglicherweise geändert. Schließe das Fenster und versuche es erneut.",
    "放弃本次喂养？": "Diese Fütterung verwerfen?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "Den Timer stoppen und diesen Fütterungseintrag löschen. Dies kann nicht rückgängig gemacht werden.",
    "家庭记录的删除将在联网后同步。":
      "Das Löschen dieses Familieneintrags wird synchronisiert, sobald du online bist.",
    保留记录: "Eintrag behalten",
    放弃记录: "Eintrag verwerfen",
    正在放弃记录: "Eintrag wird verworfen",
  },
  hi: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "यह रिकॉर्ड हटाया नहीं जा सका। शायद इसमें बदलाव हुआ है। बंद करके फिर कोशिश करें।",
    "放弃本次喂养？": "यह दूध पिलाने का रिकॉर्ड हटाएँ?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "टाइमर रोकें और दूध पिलाने का यह रिकॉर्ड हटाएँ। इसे वापस नहीं किया जा सकता।",
    "家庭记录的删除将在联网后同步。":
      "आपके ऑनलाइन होने पर इस पारिवारिक रिकॉर्ड का हटाना सिंक हो जाएगा।",
    保留记录: "रिकॉर्ड रखें",
    放弃记录: "रिकॉर्ड हटाएँ",
    正在放弃记录: "रिकॉर्ड हटाया जा रहा है",
  },
  it: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "Impossibile eliminare questa registrazione. Potrebbe essere cambiata. Chiudi e riprova.",
    "放弃本次喂养？": "Eliminare questa poppata?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "Ferma il timer ed elimina questa registrazione della poppata. Questa azione non può essere annullata.",
    "家庭记录的删除将在联网后同步。":
      "L’eliminazione di questa registrazione familiare verrà sincronizzata quando sarai online.",
    保留记录: "Mantieni registrazione",
    放弃记录: "Elimina registrazione",
    正在放弃记录: "Eliminazione in corso",
  },
  ja: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "記録を破棄できませんでした。変更された可能性があります。閉じてから再試行してください。",
    "放弃本次喂养？": "今回の授乳記録を破棄しますか？",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "タイマーを停止し、この授乳記録を削除します。この操作は取り消せません。",
    "家庭记录的删除将在联网后同步。":
      "この家族の記録の削除は、オンラインになると同期されます。",
    保留记录: "記録を残す",
    放弃记录: "記録を破棄",
    正在放弃记录: "記録を破棄しています",
  },
  ko: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "기록을 삭제하지 못했습니다. 기록이 변경되었을 수 있습니다. 닫은 후 다시 시도해 주세요.",
    "放弃本次喂养？": "이번 수유 기록을 삭제할까요?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "타이머를 중지하고 이 수유 기록을 삭제합니다. 이 작업은 되돌릴 수 없습니다.",
    "家庭记录的删除将在联网后同步。":
      "온라인 상태가 되면 이 가족 기록의 삭제가 동기화됩니다.",
    保留记录: "기록 유지",
    放弃记录: "기록 삭제",
    正在放弃记录: "기록 삭제 중",
  },
  es: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "No se pudo descartar este registro. Puede haber cambiado. Cierra e inténtalo de nuevo.",
    "放弃本次喂养？": "¿Descartar esta toma?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "Detener el temporizador y eliminar este registro de toma. Esta acción no se puede deshacer.",
    "家庭记录的删除将在联网后同步。":
      "La eliminación de este registro familiar se sincronizará cuando estés en línea.",
    保留记录: "Conservar registro",
    放弃记录: "Descartar registro",
    正在放弃记录: "Descartando registro",
  },
  th: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "ไม่สามารถลบบันทึกนี้ได้ บันทึกอาจมีการเปลี่ยนแปลง โปรดปิดแล้วลองอีกครั้ง",
    "放弃本次喂养？": "ลบบันทึกการให้นมครั้งนี้หรือไม่?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "หยุดตัวจับเวลาและลบบันทึกการให้นมนี้ การดำเนินการนี้ไม่สามารถเลิกทำได้",
    "家庭记录的删除将在联网后同步。":
      "การลบบันทึกครอบครัวนี้จะซิงค์เมื่อคุณออนไลน์",
    保留记录: "เก็บบันทึกไว้",
    放弃记录: "ลบบันทึก",
    正在放弃记录: "กำลังลบบันทึก",
  },
  vi: {
    "无法放弃记录。记录可能已更改，请关闭后重试。":
      "Không thể xóa bản ghi này. Bản ghi có thể đã thay đổi. Hãy đóng rồi thử lại.",
    "放弃本次喂养？": "Xóa lần cho bú này?",
    "结束计时并删除这条喂养记录。此操作无法撤销。":
      "Dừng bộ hẹn giờ và xóa bản ghi lần cho bú này. Không thể hoàn tác thao tác này.",
    "家庭记录的删除将在联网后同步。":
      "Việc xóa bản ghi gia đình này sẽ được đồng bộ khi bạn trực tuyến.",
    保留记录: "Giữ bản ghi",
    放弃记录: "Xóa bản ghi",
    正在放弃记录: "Đang xóa bản ghi",
  },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(feedDiscardEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function feedDiscardEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
