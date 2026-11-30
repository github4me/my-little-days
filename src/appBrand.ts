import type { SupportedLocale } from "./locales";

/** Resolve brand copy before interpolation, so personal names are never edited. */
export function localizeAppBrand(
  template: string,
  englishReference: string,
  locale: SupportedLocale,
): string {
  if (locale !== "zh-Hans" && locale !== "zh-Hant") return template;
  // Personal headings have their own wording; never rewrite the name value.
  if (englishReference === "{name}'s little days") return "{name}的每天";
  if (englishReference === "Today" && template === "今天的小日子")
    return locale === "zh-Hans" ? "今天的成长小记" : "今天的成長小記";
  if (!/\b(?:My )?Little Days\b/i.test(englishReference)) return template;
  return template.replaceAll(
    "小日子",
    locale === "zh-Hans" ? "成长小记" : "成長小記",
  );
}
