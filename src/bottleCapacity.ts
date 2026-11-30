export const DEFAULT_BOTTLE_CAPACITY = 250;

export function isBottleCapacity(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 2000
  );
}

/** Device-local preference; missing or malformed persisted values use 250 mL. */
export function parseBottleCapacity(value: unknown): number {
  if (typeof value === "string") {
    if (!/^\d+$/.test(value)) return DEFAULT_BOTTLE_CAPACITY;
    value = Number(value);
  }
  return isBottleCapacity(value) ? value : DEFAULT_BOTTLE_CAPACITY;
}
