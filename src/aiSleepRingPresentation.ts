import type { AiSleepPeriod } from "./aiSleep";
import type { SleepGuidanceTimeline } from "./sleepGuidanceTimeline";
import { sleepDialLabelsOverlap } from "./sleepDialLabels";

export type AiSleepRingRange = {
  id: string;
  kind: "recorded" | "ongoing" | "predicted" | "soothe";
  sourceStart: number;
  sourceEnd: number | null;
  start: number;
  end: number;
  startRatio: number;
  endRatio: number;
};

/** Display fragments never replace the original endpoints used in details. */
export function buildAiSleepRingPresentation(
  timeline: SleepGuidanceTimeline,
  periods: readonly AiSleepPeriod[],
) {
  const { dial } = timeline;
  const actual: AiSleepRingRange[] = dial.actual.map((range, index) => ({
    ...range,
    id: `actual-${index}`,
  }));
  const position = (start: number, end: number) => ({
    start,
    end,
    startRatio: (start - dial.start) / (dial.end - dial.start),
    endRatio: (end - dial.start) / (dial.end - dial.start),
  });
  const interval = (
    id: string,
    kind: "predicted" | "soothe",
    from: string,
    until: string,
  ): AiSleepRingRange[] => {
    const sourceStart = Date.parse(from);
    const sourceEnd = Date.parse(until);
    if (
      !Number.isFinite(sourceStart) ||
      !Number.isFinite(sourceEnd) ||
      sourceEnd <= sourceStart ||
      sourceEnd <= dial.start ||
      sourceStart >= dial.end
    )
      return [];
    return [
      {
        id,
        kind,
        sourceStart,
        sourceEnd,
        ...position(
          Math.max(dial.start, sourceStart),
          Math.min(dial.end, sourceEnd),
        ),
      },
    ];
  };
  const ranges = [
    ...actual,
    ...periods.flatMap((period, index) => {
      const completed = actual.some(
        (range) =>
          range.sourceStart === Date.parse(period.sleepStart) &&
          range.sourceEnd === Date.parse(period.sleepEnd),
      );
      return [
        ...(period.sootheStart && period.sootheEnd
          ? interval(
              `soothe-${index}`,
              "soothe",
              period.sootheStart,
              period.sootheEnd,
            )
          : []),
        ...(completed
          ? []
          : interval(
              `predicted-${index}`,
              "predicted",
              period.sleepStart,
              period.sleepEnd,
            )),
      ];
    }),
  ].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  );
  const arcs = ranges.flatMap((range) => {
    if (range.kind === "recorded" || range.kind === "ongoing")
      return [{ ...range, fragment: 0 }];
    let fragments = [{ start: range.start, end: range.end }];
    for (const record of actual) {
      fragments = fragments.flatMap((part) => {
        if (record.end <= part.start || record.start >= part.end) return [part];
        return [
          ...(record.start > part.start
            ? [{ start: part.start, end: record.start }]
            : []),
          ...(record.end < part.end
            ? [{ start: record.end, end: part.end }]
            : []),
        ];
      });
    }
    return fragments.map((part, fragment) => ({
      ...range,
      ...position(part.start, part.end),
      fragment,
    }));
  });
  const now =
    timeline.dayStart +
    timeline.nowRatio * (timeline.dayEnd - timeline.dayStart);
  const next = periods
    .filter((period) => Date.parse(period.sleepStart) > now)
    .reduce<AiSleepPeriod | null>(
      (first, period) =>
        !first || Date.parse(period.sleepStart) < Date.parse(first.sleepStart)
          ? period
          : first,
      null,
    );
  return { ranges, arcs, next, now };
}

export type AiSleepRingEndpoint = {
  id: string;
  rangeId: string;
  ratio: number;
  text: string;
  fallback?: readonly Omit<AiSleepRingEndpoint, "fallback">[];
};

/** Keep independently placeable labels; one crowded endpoint never hides all. */
export function layoutAiSleepRingLabels({
  endpoints,
  diameter,
  fontScale,
  radius,
}: {
  endpoints: readonly AiSleepRingEndpoint[];
  diameter: number;
  fontScale: number;
  radius: number;
}) {
  const fontSize = (12 * fontScale * 320) / Math.max(1, diameter);
  const labels: (AiSleepRingEndpoint & {
    x: number;
    y: number;
    width: number;
    height: number;
  })[] = [];
  if (fontScale > 1.25 || diameter <= 0) return { fontSize, labels };
  const offsets = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6];
  const candidates = offsets
    .flatMap((dy) => offsets.map((dx) => ({ dx, dy })))
    .sort((a, b) => a.dx ** 2 + a.dy ** 2 - b.dx ** 2 - b.dy ** 2);
  const place = (endpoint: AiSleepRingEndpoint, reach: number) => {
    const angle = endpoint.ratio * 2 * Math.PI;
    const width =
      [...endpoint.text].reduce(
        (sum, letter) => sum + (/[^\u0000-\u00ff]/.test(letter) ? 1 : 0.62),
        0,
      ) * fontSize;
    const height = fontSize * 1.3;
    const originX = Math.max(
      width / 2 + 3,
      Math.min(317 - width / 2, 160 + 142 * Math.sin(angle)),
    );
    const originY = Math.max(
      height / 2 + 3,
      Math.min(317 - height / 2, 160 - 142 * Math.cos(angle)),
    );
    for (const { dx, dy } of candidates) {
      if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
      const label = {
        ...endpoint,
        width,
        height,
        x: originX + dx * 18,
        y: originY + dy * 18,
      };
      if (
        label.x - width / 2 < 2 ||
        label.x + width / 2 > 318 ||
        label.y - height / 2 < 2 ||
        label.y + height / 2 > 318
      )
        continue;
      const nearX = Math.max(0, Math.abs(label.x - 160) - width / 2);
      const nearY = Math.max(0, Math.abs(label.y - 160) - height / 2);
      if (
        Math.hypot(nearX, nearY) < radius + 10 ||
        labels.some((other) => sleepDialLabelsOverlap(label, other))
      )
        continue;
      labels.push(label);
      return true;
    }
    return false;
  };
  for (const endpoint of endpoints) {
    if (place(endpoint, 3)) continue;
    if (endpoint.fallback) {
      endpoint.fallback.forEach((value) => place(value, 6));
    } else {
      place(endpoint, 6);
    }
  }
  return { fontSize, labels };
}
