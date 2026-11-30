import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, AppState, Easing } from "react-native";
import type { AiSleepPeriod } from "./aiSleep";
import { selectAiSleepDialWindow } from "./aiSleepDial";
import { useAccessibilityPreferences } from "./accessibilityPreferences";
import type { SleepDialBounds } from "./sleepGuidanceTimeline";

/** View-only state: retain the clock's position, never an AI plan or records. */
export function useAiSleepDial(
  now: number,
  periods: readonly AiSleepPeriod[],
  expanded: boolean,
): SleepDialBounds | undefined {
  const { reduceMotion } = useAccessibilityPreferences();
  let zone = "";
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // A device without timezone metadata can still show local recorded time.
    // Do not carry a previous anchor into an unidentified timezone.
  }
  const previous = useRef<{ zone: string; start: number } | null>(null);
  const target = useMemo(
    () =>
      selectAiSleepDialWindow({
        now,
        periods,
        previousStart:
          zone && previous.current?.zone === zone
            ? previous.current.start
            : undefined,
      }),
    [now, periods, zone],
  );
  const [display, setDisplay] = useState({ bounds: target, zone });
  const displayed = useRef(display);
  const progress = useRef(new Animated.Value(0)).current;
  const [foreground, setForeground] = useState(
    AppState.currentState !== "background" &&
      AppState.currentState !== "inactive",
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => subscription.remove();
  }, []);
  const start = target?.start;
  const end = target?.end;
  useEffect(() => {
    if (start === undefined || end === undefined) return;
    previous.current = { zone, start };
    const from = displayed.current;
    const update = (bounds: SleepDialBounds) => {
      displayed.current = { bounds, zone };
      setDisplay(displayed.current);
    };
    progress.stopAnimation();
    if (
      !expanded ||
      reduceMotion ||
      !foreground ||
      from.zone !== zone ||
      !from.bounds ||
      from.bounds.start >= start ||
      from.bounds.end <= now
    ) {
      update({ start, end });
      return;
    }
    const fromStart = from.bounds.start;
    progress.setValue(0);
    const listener = progress.addListener(({ value }) => {
      const frameStart = Math.round(fromStart + (start - fromStart) * value);
      const frameEnd = new Date(frameStart);
      frameEnd.setHours(frameEnd.getHours() + 12);
      update({ start: frameStart, end: frameEnd.getTime() });
    });
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished) update({ start, end });
    });
    return () => {
      animation.stop();
      progress.removeListener(listener);
    };
    // Only a new target or an animation preference/lifecycle change starts a
    // transition. The parent's one-second clock must not restart it.
  }, [start, end, zone, expanded, reduceMotion, foreground, progress]);

  const bounds = display.bounds;
  return display.zone === zone &&
    bounds &&
    bounds.start <= now &&
    now < bounds.end
    ? bounds
    : (target ?? undefined);
}
