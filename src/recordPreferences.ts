export type RecordExpansionDefaults = {
  overview: boolean;
  rhythm: boolean;
  pastDays: boolean;
};

export const DEFAULT_RECORD_EXPANSION_DEFAULTS: RecordExpansionDefaults =
  Object.freeze({ overview: false, rhythm: false, pastDays: false });

/** Device-local defaults only; missing/invalid fields stay collapsed. */
export function parseRecordExpansionDefaults(
  value: unknown,
): RecordExpansionDefaults {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return { ...DEFAULT_RECORD_EXPANSION_DEFAULTS };
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    return { ...DEFAULT_RECORD_EXPANSION_DEFAULTS };
  const preferences = value as Record<string, unknown>;
  return {
    overview: preferences.overview === true,
    rhythm: preferences.rhythm === true,
    pastDays: preferences.pastDays === true,
  };
}
