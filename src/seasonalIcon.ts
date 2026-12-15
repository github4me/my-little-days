// Seasonal app icons. The icons ship inside the app (Apple does not allow
// downloading them); the server setting Appearance__SeasonalIcon picks one.
// Keep these names in step with plugins/with-seasonal-icons.js and
// modules/seasonal-icon/ios/SeasonalIconModule.swift.
export const SEASONAL_ICONS = {
  christmas: "AppIconChristmas",
  newyear: "AppIconNewYear",
  lunar: "AppIconLunar",
} as const;

export type SeasonalIconName =
  (typeof SEASONAL_ICONS)[keyof typeof SEASONAL_ICONS];

// The icon the server asks for: null is the normal icon, undefined means the
// answer was not understood and the current icon stays. A name this build does
// not have (a later season) also means the normal icon.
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
