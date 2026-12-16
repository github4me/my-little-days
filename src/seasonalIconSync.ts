import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { familyConfig } from "./family/config";
import {
  parseAppearance,
  shouldCheckSeasonalIcon,
  type SeasonalIconName,
} from "./seasonalIcon";

type Native = {
  current(): Promise<string | null>;
  set(name: SeasonalIconName | null): Promise<boolean>;
};
// Android and older iOS builds have no bridge: no picker and no suggestion.
const native =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<Native>("LittleDaysSeasonalIcon")
    : null;
export const appIconChoiceAvailable = !!native;

export async function currentAppIcon(): Promise<string | null> {
  return native ? native.current() : null;
}

// Only ever called from the person's own tap (App icon or "Use this icon").
export async function setAppIcon(
  name: SeasonalIconName | null,
): Promise<boolean> {
  return native ? native.set(name) : false;
}

let lastCheckedAt: number | null = null;
let lastOffered: SeasonalIconName | null = null;
let pending: Promise<SeasonalIconName | null> | null = null;

// Which holiday the API names: the icon Today may suggest (iOS) and the Today
// card's holiday look (every platform). Asks at most every 30 minutes, with no
// sign-in and nothing about the person. Offline or on any error the last
// answer stands (none at first).
export function offeredSeasonalIcon(
  now = Date.now(),
): Promise<SeasonalIconName | null> {
  if (!familyConfig) return Promise.resolve(null);
  if (!shouldCheckSeasonalIcon(lastCheckedAt, now))
    return Promise.resolve(lastOffered);
  if (pending) return pending;
  const apiUrl = familyConfig.apiUrl;
  pending = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${apiUrl}/app/appearance`, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) return lastOffered;
      const offered = parseAppearance(await response.json());
      if (offered === undefined) return lastOffered;
      lastOffered = offered;
      lastCheckedAt = now;
      return offered;
    } catch {
      return lastOffered;
    } finally {
      clearTimeout(timer);
      pending = null;
    }
  })();
  return pending;
}
