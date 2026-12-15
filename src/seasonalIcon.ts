// Holiday app icons. The icons ship inside the app (Apple does not allow
// downloading them). Every change is the person's own choice (App Review 4.6):
// they pick one under App icon, or accept the suggestion on Today. The API
// setting Appearance__SeasonalIcon only chooses which icon Today suggests.
// Keep these names in step with plugins/with-seasonal-icons.js and
// modules/seasonal-icon/ios/SeasonalIconModule.swift.
export const SEASONAL_ICONS = {
  christmas: "AppIconChristmas",
  newyear: "AppIconNewYear",
  lunar: "AppIconLunar",
} as const;

export type SeasonalIconName =
  (typeof SEASONAL_ICONS)[keyof typeof SEASONAL_ICONS];

// The picker under App icon, in order. null is the normal icon. Labels and
// suggestion titles are Chinese source text, translated by t().
export const APP_ICON_CHOICES: readonly {
  name: SeasonalIconName | null;
  label: string;
}[] = [
  { name: null, label: "默认" },
  { name: "AppIconChristmas", label: "圣诞" },
  { name: "AppIconNewYear", label: "新年" },
  { name: "AppIconLunar", label: "春节" },
];

export const SUGGESTION_TITLES: Record<SeasonalIconName, string> = {
  AppIconChristmas: "换上圣诞图标？",
  AppIconNewYear: "换上新年图标？",
  AppIconLunar: "换上春节图标？",
};

// The icon the server suggests: null is none, undefined means the answer was
// not understood. A name this build does not have (a later season) is none.
export function parseAppearance(
  body: unknown,
): SeasonalIconName | null | undefined {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return undefined;
  const value = (body as { seasonalIcon?: unknown }).seasonalIcon;
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const key = value.trim().toLowerCase();
  return Object.hasOwn(SEASONAL_ICONS, key)
    ? SEASONAL_ICONS[key as keyof typeof SEASONAL_ICONS]
    : null;
}

export const SEASONAL_ICON_CHECK_MS = 30 * 60 * 1000;

export function shouldCheckSeasonalIcon(
  lastCheckedAt: number | null,
  now: number,
) {
  return (
    lastCheckedAt === null ||
    now - lastCheckedAt >= SEASONAL_ICON_CHECK_MS ||
    now < lastCheckedAt
  );
}

// "Not now" hides one suggestion for its season: the icon and the year, so the
// same icon is suggested again next year.
export function suggestionKey(name: SeasonalIconName, now: Date) {
  return `${name}:${now.getFullYear()}`;
}

// Today shows the suggestion only when the person is not already using that
// icon and has not said "Not now" to it this season.
export function shouldSuggest(
  offered: SeasonalIconName | null,
  current: string | null,
  dismissed: readonly string[],
  now: Date,
): offered is SeasonalIconName {
  return (
    !!offered &&
    current !== offered &&
    !dismissed.includes(suggestionKey(offered, now))
  );
}
