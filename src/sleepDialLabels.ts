export type SleepDialEndpoint = {
  id: string;
  ratio: number;
  text: string;
  color: "sleep" | "estimate";
};

export type SleepDialLabel = SleepDialEndpoint & {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function sleepDialLabelsOverlap(
  a: Pick<SleepDialLabel, "x" | "y" | "width" | "height">,
  b: Pick<SleepDialLabel, "x" | "y" | "width" | "height">,
  gap = 4,
) {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 + gap &&
    Math.abs(a.y - b.y) < (a.height + b.height) / 2 + gap
  );
}

/** Supplementary chart labels only. Scalable native text below is canonical. */
export function layoutSleepDialLabels({
  endpoints,
  diameter,
  fontScale,
}: {
  endpoints: readonly SleepDialEndpoint[];
  diameter: number;
  fontScale: number;
}): { mode: "times" | "indexed"; fontSize: number; labels: SleepDialLabel[] } {
  const fallback = { mode: "indexed" as const, fontSize: 0, labels: [] };
  if (
    !Number.isFinite(diameter) ||
    diameter <= 0 ||
    !Number.isFinite(fontScale) ||
    fontScale <= 0 ||
    fontScale > 1.25
  )
    return fallback;
  // Keep a real 12pt caption, not a fixed SVG size that shrinks on phones.
  const fontSize = (12 * fontScale * 320) / diameter;
  const labels: SleepDialLabel[] = [];
  for (const endpoint of endpoints) {
    if (
      !Number.isFinite(endpoint.ratio) ||
      endpoint.ratio < 0 ||
      endpoint.ratio > 1 ||
      !endpoint.text
    )
      return fallback;
    const angle = endpoint.ratio * Math.PI * 2;
    // Conservative widths: native CJK/other non-Latin captions need a full em.
    const ems = [...endpoint.text].reduce(
      (sum, character) => sum + (/[^\u0000-\u00ff]/.test(character) ? 1 : 0.68),
      0,
    );
    const label: SleepDialLabel = {
      ...endpoint,
      x: 160 + 143 * Math.sin(angle),
      y: 160 - 143 * Math.cos(angle),
      width: ems * fontSize,
      height: fontSize * 1.3,
    };
    if (
      label.x - label.width / 2 < 2 ||
      label.x + label.width / 2 > 318 ||
      label.y - label.height / 2 < 2 ||
      label.y + label.height / 2 > 318 ||
      labels.some((other) => sleepDialLabelsOverlap(label, other))
    )
      return fallback;
    labels.push(label);
  }
  return { mode: "times", fontSize, labels };
}
