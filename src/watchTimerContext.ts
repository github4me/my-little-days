import type { Entry } from "./domain";
import { watchDiscardSource, type WatchContext } from "./watchProtocol";

type TimerControls = {
  mode: "personal" | "family";
  canControl: boolean;
  canDiscard: boolean;
  version?: string;
  pendingOperationId?: string;
};

/** Keep notes on the phone while binding a destructive action to its exact revision. */
export async function watchTimerContextEntry(
  entry: Entry,
  controls: TimerControls,
  digest: (source: string) => Promise<string>,
): Promise<WatchContext["entries"][number]> {
  const canDiscard =
    controls.canControl &&
    controls.canDiscard &&
    entry.type === "feed" &&
    entry.feedRunning === true &&
    !entry.end;
  const version =
    controls.mode === "personal" && canDiscard
      ? `sha256:${await digest(watchDiscardSource(entry))}`
      : controls.version;
  return {
    ...entry,
    note: "",
    canControl: controls.canControl,
    canDiscard,
    ...(version ? { version } : {}),
    ...(controls.pendingOperationId
      ? { pendingOperationId: controls.pendingOperationId }
      : {}),
  };
}
