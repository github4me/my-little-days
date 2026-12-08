import type { SupportedLocale } from "../locales";

// Today's freshness line: when a silent push last let the app refresh the
// family in the background (8 December 2026).
export const silentRefreshEnglish = {
  "后台更新 {time}": "Background update {time}",
} as const;

type TextKey = keyof typeof silentRefreshEnglish;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

const translations: Record<TranslatedLocale, Record<TextKey, string>> = {
  "zh-Hant": { "后台更新 {time}": "背景更新 {time}" },
  fr: { "后台更新 {time}": "Mise à jour en arrière-plan {time}" },
  de: { "后台更新 {time}": "Im Hintergrund aktualisiert {time}" },
  hi: { "后台更新 {time}": "बैकग्राउंड अपडेट {time}" },
  it: { "后台更新 {time}": "Aggiornato in background {time}" },
  ja: { "后台更新 {time}": "バックグラウンド更新 {time}" },
  ko: { "后台更新 {time}": "백그라운드 업데이트 {time}" },
  es: { "后台更新 {time}": "Actualizado en segundo plano {time}" },
  th: { "后台更新 {time}": "อัปเดตเบื้องหลัง {time}" },
  vi: { "后台更新 {time}": "Cập nhật nền {time}" },
};

const keyByEnglish = new Map<string, TextKey>(
  Object.entries(silentRefreshEnglish).map(([key, value]) => [
    value,
    key as TextKey,
  ]),
);

export function silentRefreshEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  if (locale === "en" || locale === "zh-Hans") return undefined;
  const key = keyByEnglish.get(template);
  return key ? translations[locale][key] : undefined;
}
