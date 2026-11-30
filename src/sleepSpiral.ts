/** Two connected clockwise turns: midnight → noon → midnight. */
export function sleepSpiralPoint(
  progress: number,
  offset = 0,
  outerRadius = 118,
) {
  const radius = outerRadius - 48 * progress + offset;
  const angle = progress * Math.PI * 4;
  return {
    x: 160 + radius * Math.sin(angle),
    y: 160 - radius * Math.cos(angle),
  };
}

/** Use local noon as the join; retain elapsed ordering on 23/25-hour days. */
export function sleepSpiralProgress(ratio: number, noonRatio: number) {
  return ratio <= noonRatio
    ? (ratio / noonRatio) * 0.5
    : 0.5 + ((ratio - noonRatio) / (1 - noonRatio)) * 0.5;
}

export function sleepSpiralPath(start: number, end: number, outerRadius = 118) {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    return "";
  const from = Math.max(0, start);
  const to = Math.min(1, end);
  if (to <= from) return "";
  // Short line segments stay below a quarter-point of the curve at phone size.
  const steps = Math.max(1, Math.ceil((to - from) * 720));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const p = sleepSpiralPoint(
      from + ((to - from) * index) / steps,
      0,
      outerRadius,
    );
    return `${index ? "L" : "M"}${p.x.toFixed(3)} ${p.y.toFixed(3)}`;
  }).join(" ");
}
