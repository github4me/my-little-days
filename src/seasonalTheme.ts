import type { SeasonalIconName } from "./seasonalIcon";

// Holiday looks for the Today card only (15 December 2026). They follow the
// same API setting as the icon suggestion: content inside the app, not the
// Home Screen icon, so no tap is needed. Everything else keeps its colours.
export type Season = "christmas" | "newyear" | "lunar";

export const SEASON_BY_ICON: Record<SeasonalIconName, Season> = {
  AppIconChristmas: "christmas",
  AppIconNewYear: "newyear",
  AppIconLunar: "lunar",
};

export function seasonFor(icon: SeasonalIconName | null): Season | null {
  return icon ? SEASON_BY_ICON[icon] : null;
}

// Which look the Today card takes. Once the person has chosen an icon (under
// App icon or with "Use this icon"), the card follows the icon in use:
// Default means the normal card. Until then it follows the API's holiday.
export function todaySeason(
  choice: string | null,
  currentIcon: string | null,
  offered: SeasonalIconName | null,
): Season | null {
  if (choice === null) return seasonFor(offered);
  return currentIcon && Object.hasOwn(SEASON_BY_ICON, currentIcon)
    ? SEASON_BY_ICON[currentIcon as SeasonalIconName]
    : null;
}

export type HeroColours = {
  hero: string;
  heroText: string;
  heroMuted: string;
  heroLine: string;
  ring: string;
};

// Each colour pair keeps at least 4.5:1 contrast (checked in tests), in light,
// dark and increased contrast.
const HERO: Record<Season, { light: HeroColours; dark: HeroColours }> = {
  christmas: {
    light: {
      hero: "#1F5A42",
      heroText: "#FFFFFF",
      heroMuted: "#D3E8DC",
      heroLine: "#4F8068",
      ring: "#E0565B",
    },
    dark: {
      hero: "#173F2F",
      heroText: "#F2F2F7",
      heroMuted: "#C4DCCF",
      heroLine: "#3F6654",
      ring: "#D9534F",
    },
  },
  newyear: {
    light: {
      hero: "#1B2A4E",
      heroText: "#FFFFFF",
      heroMuted: "#CBD5EF",
      heroLine: "#4A5683",
      ring: "#F6C453",
    },
    dark: {
      hero: "#141F3B",
      heroText: "#F2F2F7",
      heroMuted: "#BCC7E4",
      heroLine: "#3B466F",
      ring: "#E8B647",
    },
  },
  lunar: {
    light: {
      hero: "#A81E2B",
      heroText: "#FFF4DC",
      heroMuted: "#FFDCBF",
      heroLine: "#C9555B",
      ring: "#F6C453",
    },
    dark: {
      hero: "#7E1620",
      heroText: "#FFF4DC",
      heroMuted: "#FFD3B0",
      heroLine: "#A6434A",
      ring: "#E8B647",
    },
  },
};

export function heroColours(
  season: Season,
  isDark: boolean,
  highContrast = false,
): HeroColours {
  const colours = HERO[season][isDark ? "dark" : "light"];
  return highContrast ? { ...colours, heroMuted: colours.heroText } : colours;
}

// The New Year card shows the year that is about to start or has just begun.
export function newYearNumber(now: Date) {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

// WCAG relative luminance and contrast, for the tests and any future checks.
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, b2] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
