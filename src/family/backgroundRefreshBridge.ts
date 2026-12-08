// Connects a silent "family changed" push, which can arrive while the app is in
// the background or not running, to the mounted family controller. The
// controller performs its ordinary verified read; this module never touches
// records, storage or credentials itself.
export type BackgroundRefreshOutcome = "new" | "none" | "failed";
type Handler = () => Promise<BackgroundRefreshOutcome>;

let handler: Handler | null = null;
let waiters: Array<() => void> = [];

export function setBackgroundRefreshHandler(next: Handler) {
  handler = next;
  const ready = waiters;
  waiters = [];
  for (const wake of ready) wake();
  return () => {
    if (handler === next) handler = null;
  };
}

function delay(ms: number) {
  return new Promise<"timeout">((resolve) =>
    setTimeout(() => resolve("timeout"), ms),
  );
}

// iOS allows about 30 seconds for a background push. A cold launch first has
// to mount the app, so wait briefly for the controller, then bound the read.
export async function runBackgroundRefresh(
  waitMs = 8000,
  timeoutMs = 22000,
): Promise<BackgroundRefreshOutcome> {
  if (!handler) {
    let wake = () => {};
    const mounted = new Promise<"mounted">((resolve) => {
      wake = () => resolve("mounted");
      waiters.push(wake);
    });
    const result = await Promise.race([mounted, delay(waitMs)]);
    waiters = waiters.filter((item) => item !== wake);
    if (result === "timeout" || !handler) return "none";
  }
  const run = handler;
  try {
    const result = await Promise.race([run(), delay(timeoutMs)]);
    return result === "timeout" ? "failed" : result;
  } catch {
    return "failed";
  }
}
