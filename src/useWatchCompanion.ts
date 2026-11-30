import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import {
  acknowledgeWatchCommand,
  listenForWatchCommands,
  pendingWatchCommands,
  publishWatchContext,
  watchBridgeAvailable,
  watchAccessEpoch,
  suspendWatchContext,
} from "./watchBridge";
import {
  parseWatchCommand,
  watchReceipt,
  type WatchCommand,
  type WatchContext,
  type WatchReceipt,
} from "./watchProtocol";

type Options = {
  changeToken: string;
  recordsRevision?: unknown;
  context(): Promise<WatchContext | null>;
  apply(command: WatchCommand): Promise<WatchReceipt>;
  receipts(): WatchReceipt[];
};
const retryable = new Set([
  "action_busy",
  "refresh_required",
  "transition_pending",
  "local_save_failed",
  "watch_dependency_pending",
  "watch_recording_unavailable",
  "session_changed",
]);

// Native reception survives a missing React runtime. This hook only consumes
// durable commands while the current, authorized app workspace is available.
export function useWatchCompanion(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const running = useRef(false);
  const again = useRef(false);
  const backgroundPublication = useRef(false);
  const previousRevision = useRef(options.recordsRevision);
  const sent = useRef(new Map<string, string>());
  const startup = useRef<Promise<void> | null>(null);
  const mounted = useRef(false);
  const foregroundGeneration = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const published = useRef<{
    key: string;
    epoch: number;
    at: number;
    context: WatchContext;
  } | null>(null);
  const stopTimer = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };
  const publish = async (draft: WatchContext, epoch: number) => {
    if (epoch !== watchAccessEpoch()) return null;
    // Elapsed sleep and an extended lease do not change the underlying records.
    // Keep commands/receipts live, but avoid repeated native writes/transfers.
    const key = JSON.stringify({
      ...draft,
      deviceTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      expiresAt: undefined,
      ...(draft.widgetSleepTotalAnchor && draft.widgetTotals
        ? { widgetTotals: { ...draft.widgetTotals, sleepMinutes: undefined } }
        : {}),
      ...(draft.phone?.widgetSleepTotalAnchor && draft.phone.widgetTotals
        ? {
            phone: {
              ...draft.phone,
              expiresAt: undefined,
              widgetTotals: {
                ...draft.phone.widgetTotals,
                sleepMinutes: undefined,
              },
            },
          }
        : {
            phone: draft.phone
              ? { ...draft.phone, expiresAt: undefined }
              : draft.phone,
          }),
    });
    const previous = published.current;
    const now = Date.now();
    if (
      !draft.invalidate &&
      previous?.epoch === epoch &&
      previous.key === key &&
      now >= previous.at &&
      now - previous.at < 15 * 60_000 &&
      Date.parse(previous.context.expiresAt) > now &&
      Date.parse(draft.expiresAt) >= Date.parse(previous.context.expiresAt)
    )
      return previous.context;
    const context = await publishWatchContext(draft, epoch);
    if (context && epoch === watchAccessEpoch())
      published.current = { key, epoch, at: now, context };
    return context;
  };
  const run = useRef<(publishOnly?: boolean) => Promise<void>>(async () => {});
  run.current = async (publishOnly = false) => {
    if (
      !watchBridgeAvailable ||
      !mounted.current ||
      (AppState.currentState !== "active" && !publishOnly)
    )
      return;
    if (running.current) {
      again.current = true;
      backgroundPublication.current ||= publishOnly;
      return;
    }
    stopTimer();
    running.current = true;
    const generation = foregroundGeneration.current;
    const current = () =>
      mounted.current &&
      AppState.currentState === "active" &&
      generation === foregroundGeneration.current;
    // Finish a committed record's one-off publication if the user locks the
    // phone immediately. This never drains commands or schedules background work.
    const canPublish = () =>
      mounted.current &&
      (AppState.currentState !== "active" ||
        generation === foregroundGeneration.current);
    let retry = false;
    try {
      // Until local identity restoration finishes, pause persisted native
      // content rather than re-publishing an old grant or renewing its lease.
      startup.current ??= suspendWatchContext().catch((cause) => {
        startup.current = null;
        throw cause;
      });
      await startup.current;
      if (!canPublish()) return;
      const accessEpoch = watchAccessEpoch();
      const source = latest.current;
      const draft = await source.context();
      if (!draft || !canPublish()) return;
      if (
        source.changeToken !== latest.current.changeToken ||
        source.recordsRevision !== latest.current.recordsRevision
      ) {
        again.current = true;
        return;
      }
      let context = await publish(draft, accessEpoch);
      if (!context || !current()) return;
      const ack = async (receipt: WatchReceipt) => {
        if (!current() || accessEpoch !== watchAccessEpoch()) return;
        const key = JSON.stringify(receipt);
        if (sent.current.get(receipt.commandId) === key) return;
        await acknowledgeWatchCommand(receipt);
        sent.current.set(receipt.commandId, key);
      };
      const commands =
        AppState.currentState === "active" ? await pendingWatchCommands() : [];
      for (const raw of commands) {
        if (!current() || accessEpoch !== watchAccessEpoch()) return;
        let command: WatchCommand;
        try {
          command = parseWatchCommand(raw);
        } catch {
          // Native transport has already checked these routing fields. Invalid
          // domain data needs a durable rejection, not an endlessly retried item.
          try {
            await ack(
              watchReceipt(
                JSON.parse(raw) as WatchCommand,
                "rejected",
                "invalid_watch_command",
              ),
            );
          } catch {}
          continue;
        }
        if (
          (command.source !== "sleep-control" &&
            command.workspaceKey !== context.workspaceKey) ||
          command.generation !== context.generation ||
          command.bridgeId !== context.bridgeId
        ) {
          await ack(watchReceipt(command, "rejected", "membership_changed"));
          continue;
        }
        if (
          (command.source !== "sleep-control" && context.status !== "ready") ||
          Date.parse(context.expiresAt) <= Date.now()
        )
          continue;
        try {
          const receipt = await latest.current.apply(command);
          if (!current() || accessEpoch !== watchAccessEpoch()) return;
          // Publish the app's committed projection before the receipt that lets
          // the Watch retire its overlay; transport receipt alone never does.
          const refreshed = await latest.current.context();
          if (!current() || accessEpoch !== watchAccessEpoch()) return;
          if (refreshed)
            context = (await publish(refreshed, accessEpoch)) ?? context;
          if (!current() || accessEpoch !== watchAccessEpoch()) return;
          await ack(receipt);
        } catch (cause) {
          if (!current() || accessEpoch !== watchAccessEpoch()) return;
          const code =
            cause instanceof Error ? cause.message : "local_save_failed";
          if (retryable.has(code)) retry = true;
          else
            await ack(
              watchReceipt(
                command,
                "rejected",
                /^[a-z_]+$/.test(code) ? code : "invalid_watch_command",
              ),
            );
        }
      }
      for (const receipt of latest.current.receipts()) {
        if (!current() || accessEpoch !== watchAccessEpoch()) return;
        if (
          (receipt.source === "sleep-control" ||
            receipt.workspaceKey === context.workspaceKey) &&
          receipt.generation === context.generation &&
          receipt.bridgeId === context.bridgeId
        )
          await ack(receipt);
      }
    } catch {
      // A native/SQLite failure leaves the durable inbox untouched. Retry on the
      // next foreground/event tick; never turn transport failure into success.
      retry = true;
    } finally {
      running.current = false;
      if (again.current) {
        again.current = false;
        const publishOnly = backgroundPublication.current;
        backgroundPublication.current = false;
        void run.current(publishOnly);
      } else if (mounted.current && AppState.currentState === "active") {
        // No idle 30-second polling. Only failed work gets a short retry;
        // otherwise renew the authorized companion lease at most every 15 min.
        timer.current = setTimeout(
          () => {
            timer.current = null;
            void run.current();
          },
          retry ? 30_000 : 15 * 60_000,
        );
      }
    }
  };
  useEffect(() => {
    if (!watchBridgeAvailable) return;
    mounted.current = true;
    const subscription = listenForWatchCommands(() => {
      void run.current();
    });
    const foreground = AppState.addEventListener("change", (value) => {
      if (value === "active") void run.current();
      else {
        foregroundGeneration.current++;
        stopTimer();
      }
    });
    void run.current();
    return () => {
      mounted.current = false;
      foregroundGeneration.current++;
      subscription?.remove();
      foreground.remove();
      stopTimer();
    };
  }, []);
  useEffect(() => {
    const recordsChanged = previousRevision.current !== options.recordsRevision;
    previousRevision.current = options.recordsRevision;
    void run.current(recordsChanged);
  }, [options.changeToken, options.recordsRevision]);
}
