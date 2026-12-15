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
// Android and older iOS builds have no bridge and keep the normal icon.
const native =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<Native>("LittleDaysSeasonalIcon")
    : null;
let lastCheckedAt: number | null = null;
let running = false;

// Called when the app starts and comes to the foreground. It asks the server at
// most every 30 minutes, needs no sign-in and sends nothing about the person.
// Offline, a server error or a refused change all leave the icon as it is.
export async function syncSeasonalIcon(now = Date.now()): Promise<void> {
  if (
    !native ||
    !familyConfig ||
    running ||
    !shouldCheckSeasonalIcon(lastCheckedAt, now)
  )
    return;
  running = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${familyConfig.apiUrl}/app/appearance`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return;
    const wanted = parseAppearance(await response.json());
    if (wanted === undefined) return;
    if ((await native.current()) !== wanted) await native.set(wanted);
    lastCheckedAt = now;
  } catch {
    // Try again at the next start or return to the foreground.
  } finally {
    clearTimeout(timer);
    running = false;
  }
}
