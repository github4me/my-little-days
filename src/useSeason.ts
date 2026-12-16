import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { loadIconChoice } from "./seasonalIconStore";
import {
  appIconChoiceAvailable,
  currentAppIcon,
  offeredSeasonalIcon,
  onAppIconChange,
} from "./seasonalIconSync";
import { todaySeason, type Season } from "./seasonalTheme";

// The holiday the Today card is dressed for: the icon the person chose, or,
// until they choose one, the API's Appearance__SeasonalIcon setting. Checked
// on start, on return to the app and whenever they pick another icon.
export function useSeason(): Season | null {
  const [season, setSeason] = useState<Season | null>(null);
  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const [offered, choice, current] = await Promise.all([
          offeredSeasonalIcon(),
          appIconChoiceAvailable ? loadIconChoice() : Promise.resolve(null),
          appIconChoiceAvailable ? currentAppIcon() : Promise.resolve(null),
        ]);
        if (alive) setSeason(todaySeason(choice, current, offered));
      } catch {
        // Keep the card as it is.
      }
    };
    void check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    const stopListening = onAppIconChange(() => void check());
    return () => {
      alive = false;
      subscription.remove();
      stopListening();
    };
  }, []);
  return season;
}
