import { useEffect, useRef } from "react";
import { AppState } from "react-native";

/** Display-only clock; saved record timestamps never depend on these ticks. */
export function useForegroundClock(
  onTick: (now: number) => void,
  seconds = false,
) {
  const callback = useRef(onTick);
  callback.current = onTick;

  useEffect(() => {
    const cadence = seconds ? 1000 : 60_000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let generation = 0;
    let disposed = false;
    const clear = () => {
      generation++;
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };
    const schedule = () => {
      const scheduledGeneration = generation;
      timer = setTimeout(
        () => {
          if (
            disposed ||
            scheduledGeneration !== generation ||
            AppState.currentState !== "active"
          )
            return;
          timer = null;
          callback.current(Date.now());
          schedule();
        },
        cadence - (Date.now() % cadence),
      );
    };
    const refresh = (state = AppState.currentState) => {
      clear();
      if (disposed || state !== "active") return;
      callback.current(Date.now());
      schedule();
    };
    refresh();
    const subscription = AppState.addEventListener("change", refresh);
    return () => {
      disposed = true;
      clear();
      subscription.remove();
    };
  }, [seconds]);
}
