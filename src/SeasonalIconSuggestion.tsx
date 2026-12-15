import React, { useContext, useEffect, useState } from "react";
import { AppState, Image, View } from "react-native";
import { Button, Card, T, Theme, row } from "./ui";
import { APP_ICON_IMAGES } from "./appIconImages";
import {
  SUGGESTION_TITLES,
  shouldSuggest,
  suggestionKey,
  type SeasonalIconName,
} from "./seasonalIcon";
import {
  loadDismissedSuggestions,
  saveDismissedSuggestion,
} from "./seasonalIconStore";
import {
  appIconChoiceAvailable,
  currentAppIcon,
  offeredSeasonalIcon,
  setAppIcon,
} from "./seasonalIconSync";

// Today: suggests the holiday icon the API offers. Nothing changes unless the
// person taps "Use this icon". Either answer hides it until next year.
export default function SeasonalIconSuggestion() {
  const c = useContext(Theme);
  const [offer, setOffer] = useState<SeasonalIconName | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!appIconChoiceAvailable) return;
    let alive = true;
    const check = async () => {
      try {
        const offered = await offeredSeasonalIcon();
        const [current, dismissed] = await Promise.all([
          currentAppIcon(),
          loadDismissedSuggestions(),
        ]);
        if (alive)
          setOffer(
            shouldSuggest(offered, current, dismissed, new Date())
              ? offered
              : null,
          );
      } catch {
        // Leave Today as it is.
      }
    };
    void check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  if (!offer) return null;
  const use = async () => {
    setBusy(true);
    setFailed(false);
    try {
      if (await setAppIcon(offer)) {
        setOffer(null);
        // Answered for this season: switching back later under App icon
        // does not bring the suggestion back.
        await saveDismissedSuggestion(suggestionKey(offer, new Date())).catch(
          () => {},
        );
      } else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const later = async () => {
    setOffer(null);
    try {
      await saveDismissedSuggestion(suggestionKey(offer, new Date()));
    } catch {
      // Shown again next time; nothing else depends on it.
    }
  };
  return (
    <Card>
      <View style={[row, { alignItems: "flex-start", gap: 14 }]}>
        <Image
          source={APP_ICON_IMAGES[offer]}
          accessibilityIgnoresInvertColors
          style={{ width: 56, height: 56, borderRadius: 13 }}
        />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <T
            accessibilityRole="header"
            style={{ fontSize: 17, fontWeight: "700" }}
          >
            {SUGGESTION_TITLES[offer]}
          </T>
          <T style={{ color: c.muted, fontSize: 15, lineHeight: 21 }}>
            主屏幕上的图标会换成节日版本，iOS
            会提示图标已更改。随时可在“应用图标”中换回。
          </T>
        </View>
      </View>
      {failed ? (
        <T style={{ color: c.danger, fontSize: 15 }}>无法更换图标，请重试。</T>
      ) : null}
      <View style={[row, { flexWrap: "wrap", gap: 10 }]}>
        <Button label="使用此图标" busy={busy} onPress={() => void use()} />
        <Button
          label="暂不"
          secondary
          disabled={busy}
          onPress={() => void later()}
        />
      </View>
    </Card>
  );
}
