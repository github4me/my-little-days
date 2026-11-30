import { parseLocalizedNumber } from "./localeNumbers";
import { DEFAULT_BOTTLE_CAPACITY, parseBottleCapacity } from "./bottleCapacity";

export const MILK_AMOUNT_MIN = 0;
export const MILK_AMOUNT_MAX = 2000;
export const MILK_AMOUNT_STEP = 5;

export function isMilkAmount(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= MILK_AMOUNT_MIN &&
    value <= MILK_AMOUNT_MAX
  );
}

export function parseMilkAmount(
  text: string,
  locale: string,
  maximum = MILK_AMOUNT_MAX,
): number | null {
  const value = parseLocalizedNumber(text, locale);
  return isMilkAmount(value) && value <= maximum ? value : null;
}

/** Freeze once on opening; never truncate an existing larger/decimal record. */
export function milkScaleMaximum(
  value: number,
  capacity = DEFAULT_BOTTLE_CAPACITY,
): number {
  return Math.max(
    parseBottleCapacity(capacity),
    isMilkAmount(value) ? value : 0,
  );
}

/** Readable bottle marks, including the exact top rather than rounded sixths. */
export function milkScaleTicks(maximum: number): number[] {
  if (!isMilkAmount(maximum) || maximum <= 0) return [0];
  const step =
    maximum <= 25
      ? 5
      : maximum <= 60
        ? 10
        : maximum <= 300
          ? 50
          : maximum <= 600
            ? 100
            : maximum <= 1200
              ? 200
              : 500;
  const ticks = [0];
  for (let value = step; value < maximum; value += step) {
    // Keep a near-top label from colliding with the exact capacity label.
    if (maximum - value >= step * 0.5) ticks.push(value);
  }
  return [...ticks, maximum];
}

export function stepMilkAmount(
  value: number,
  direction: -1 | 1,
  maximum = MILK_AMOUNT_MAX,
): number {
  if (!isMilkAmount(value)) return MILK_AMOUNT_MIN;
  if (!isMilkAmount(maximum) || maximum <= 0) return value;
  return Math.min(
    Math.max(value, maximum),
    Math.max(MILK_AMOUNT_MIN, value + direction * MILK_AMOUNT_STEP),
  );
}

/** Relative dragging avoids a jump when the finger first touches the handle. */
export function dragMilkAmount(
  initial: number,
  deltaY: number,
  trackHeight: number,
  maximum: number,
): number {
  if (!isMilkAmount(initial)) return MILK_AMOUNT_MIN;
  if (
    !Number.isFinite(deltaY) ||
    !Number.isFinite(trackHeight) ||
    trackHeight <= 0 ||
    !Number.isFinite(maximum) ||
    maximum <= 0
  )
    return initial;
  if (deltaY === 0) return initial; // Do not round an untouched existing decimal.
  const limit = Math.min(MILK_AMOUNT_MAX, Math.max(initial, maximum));
  // Snap the movement, not the original reading. Absolute rounding could make
  // the first upward movement of 137mL decrease to 135mL (or round a decimal).
  const snapped =
    initial +
    Math.round(((-deltaY / trackHeight) * limit) / MILK_AMOUNT_STEP) *
      MILK_AMOUNT_STEP;
  return Math.min(limit, Math.max(MILK_AMOUNT_MIN, snapped));
}
