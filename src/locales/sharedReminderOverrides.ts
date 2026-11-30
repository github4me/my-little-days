import type { SupportedLocale } from "../locales";

export const sharedReminderEnglish = {
  currentStatus: "Current status",
  needsAttention: "Reminder setting on this phone needs attention",
  enabled: "Reminder setting on this phone: On",
  disabled: "Reminder setting on this phone: Off",
  add: "Add new reminder",
  hide: "Hide new reminder",
  help: "How reminders work",
  sharing: "Reminder rules are shared; enable delivery on each phone.",
} as const;

type TextKey = keyof typeof sharedReminderEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": {
    currentStatus: "目前狀態",
    needsAttention: "本機提醒設定需檢查",
    enabled: "本機提醒設定：已開啟",
    disabled: "本機提醒設定：已關閉",
    add: "新增提醒",
    hide: "收起新提醒",
    help: "提醒如何運作",
    sharing: "提醒規則與家庭共享；通知在各手機分別啟用。",
  },
  fr: {
    currentStatus: "État actuel",
    needsAttention: "Réglage des rappels à vérifier sur ce téléphone",
    enabled: "Rappels sur ce téléphone : activés",
    disabled: "Rappels sur ce téléphone : désactivés",
    add: "Ajouter un rappel",
    hide: "Masquer le nouveau rappel",
    help: "Fonctionnement des rappels",
    sharing:
      "Les règles sont partagées ; activez les notifications sur chaque téléphone.",
  },
  de: {
    currentStatus: "Aktueller Status",
    needsAttention: "Erinnerungseinstellung auf diesem Handy prüfen",
    enabled: "Erinnerungseinstellung auf diesem Handy: An",
    disabled: "Erinnerungseinstellung auf diesem Handy: Aus",
    add: "Neue Erinnerung hinzufügen",
    hide: "Neue Erinnerung ausblenden",
    help: "So funktionieren Erinnerungen",
    sharing:
      "Erinnerungsregeln werden geteilt; Benachrichtigungen auf jedem Handy einzeln aktivieren.",
  },
  hi: {
    currentStatus: "वर्तमान स्थिति",
    needsAttention: "इस फ़ोन की रिमाइंडर सेटिंग जाँचें",
    enabled: "इस फ़ोन की रिमाइंडर सेटिंग: चालू",
    disabled: "इस फ़ोन की रिमाइंडर सेटिंग: बंद",
    add: "नया रिमाइंडर जोड़ें",
    hide: "नया रिमाइंडर छिपाएँ",
    help: "रिमाइंडर कैसे काम करते हैं",
    sharing:
      "रिमाइंडर के नियम साझा होते हैं; हर फ़ोन पर सूचनाएँ अलग से चालू करें।",
  },
  it: {
    currentStatus: "Stato attuale",
    needsAttention:
      "Controlla l'impostazione dei promemoria su questo telefono",
    enabled: "Promemoria su questo telefono: attivi",
    disabled: "Promemoria su questo telefono: disattivi",
    add: "Aggiungi promemoria",
    hide: "Nascondi nuovo promemoria",
    help: "Come funzionano i promemoria",
    sharing: "Le regole sono condivise; attiva le notifiche su ogni telefono.",
  },
  ja: {
    currentStatus: "現在の状態",
    needsAttention: "この端末のリマインダー設定を確認してください",
    enabled: "この端末のリマインダー設定：オン",
    disabled: "この端末のリマインダー設定：オフ",
    add: "新しいリマインダーを追加",
    hide: "新しいリマインダーを閉じる",
    help: "リマインダーの仕組み",
    sharing:
      "リマインダーの設定は家族で共有されます。通知は各端末で有効にしてください。",
  },
  ko: {
    currentStatus: "현재 상태",
    needsAttention: "이 휴대폰의 알림 설정을 확인하세요",
    enabled: "이 휴대폰의 알림 설정: 켜짐",
    disabled: "이 휴대폰의 알림 설정: 꺼짐",
    add: "새 알림 추가",
    hide: "새 알림 접기",
    help: "알림 작동 방식",
    sharing: "알림 규칙은 가족과 공유됩니다. 각 휴대폰에서 알림을 켜세요.",
  },
  es: {
    currentStatus: "Estado actual",
    needsAttention: "Revisa los ajustes de recordatorios de este teléfono",
    enabled: "Recordatorios en este teléfono: activados",
    disabled: "Recordatorios en este teléfono: desactivados",
    add: "Añadir recordatorio",
    hide: "Ocultar nuevo recordatorio",
    help: "Cómo funcionan los recordatorios",
    sharing:
      "Las reglas se comparten; activa las notificaciones en cada teléfono.",
  },
  th: {
    currentStatus: "สถานะปัจจุบัน",
    needsAttention: "โปรดตรวจสอบการตั้งค่าการเตือนบนเครื่องนี้",
    enabled: "การตั้งค่าการเตือนบนเครื่องนี้: เปิด",
    disabled: "การตั้งค่าการเตือนบนเครื่องนี้: ปิด",
    add: "เพิ่มการเตือนใหม่",
    hide: "ซ่อนการเตือนใหม่",
    help: "การเตือนทำงานอย่างไร",
    sharing: "กฎการเตือนแชร์กับครอบครัว เปิดการแจ้งเตือนแยกกันในแต่ละเครื่อง",
  },
  vi: {
    currentStatus: "Trạng thái hiện tại",
    needsAttention: "Cần kiểm tra cài đặt nhắc nhở trên điện thoại này",
    enabled: "Cài đặt nhắc nhở trên điện thoại này: Bật",
    disabled: "Cài đặt nhắc nhở trên điện thoại này: Tắt",
    add: "Thêm lời nhắc mới",
    hide: "Ẩn lời nhắc mới",
    help: "Cách hoạt động của lời nhắc",
    sharing:
      "Quy tắc nhắc nhở được chia sẻ; bật thông báo riêng trên mỗi điện thoại.",
  },
};

export function sharedReminderEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const entry = Object.entries(sharedReminderEnglish).find(
    ([, english]) => english === template,
  );
  return entry ? translations[locale][entry[0] as TextKey] : undefined;
}
