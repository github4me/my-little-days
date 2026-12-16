import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { offeredSeasonalIcon } from "./seasonalIconSync";
import { seasonFor, type Season } from "./seasonalTheme";

// The holiday the Today card is dressed for, from the API's
// Appearance__SeasonalIcon setting. Checked on start and on return to the app.
export function useSeason(): Season | null {
  const [season, setSeason] = useState<Season | null>(null);
  useEffect(() => {
    let alive = true;
    const check = () =>
      offeredSeasonalIcon().then(
        (icon) => alive && setSeason(seasonFor(icon)),
        () => {},
      );
    void check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  return season;
}
