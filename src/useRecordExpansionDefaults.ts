import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_RECORD_EXPANSION_DEFAULTS,
  parseRecordExpansionDefaults,
  type RecordExpansionDefaults,
} from "./recordPreferences";
import {
  loadRecordExpansionDefaults,
  saveRecordExpansionDefaults,
} from "./storage";

const asError = (cause: unknown) =>
  cause instanceof Error ? cause : new Error(String(cause));

/** Device preferences hydrate independently of personal/family data lifecycles. */
export function useRecordExpansionDefaults() {
  const [defaults, setDefaults] = useState<RecordExpansionDefaults>(
    DEFAULT_RECORD_EXPANSION_DEFAULTS,
  );
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const mounted = useRef(false);
  const revision = useRef(0);
  const readyRef = useRef(false);
  const savingRef = useRef(false);

  const reload = useCallback(async (): Promise<void> => {
    // An in-flight write is authoritative; do not read its pre-commit value.
    if (!mounted.current || savingRef.current) return;
    const current = ++revision.current;
    readyRef.current = false;
    setReady(false);
    setError(null);
    try {
      const loaded = await loadRecordExpansionDefaults();
      if (!mounted.current || revision.current !== current) return;
      setDefaults(parseRecordExpansionDefaults(loaded));
      readyRef.current = true;
      setReady(true);
    } catch (cause) {
      if (!mounted.current || revision.current !== current) return;
      // Retain the last durable preference; never replace failed reads in storage.
      setError(asError(cause));
    }
  }, []);

  const save = useCallback(
    async (value: RecordExpansionDefaults): Promise<void> => {
      if (!mounted.current) throw new Error("record_preferences_unmounted");
      if (!readyRef.current) throw new Error("record_preferences_not_ready");
      if (savingRef.current) throw new Error("record_preferences_saving");
      const next = parseRecordExpansionDefaults(value);
      const current = ++revision.current;
      savingRef.current = true;
      setSaving(true);
      setError(null);
      try {
        await saveRecordExpansionDefaults(next);
        if (!mounted.current || revision.current !== current) return;
        setDefaults(next);
      } catch (cause) {
        const failure = asError(cause);
        if (mounted.current && revision.current === current) setError(failure);
        throw failure;
      } finally {
        savingRef.current = false;
        if (mounted.current && revision.current === current) setSaving(false);
      }
    },
    [],
  );

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
      ++revision.current;
    };
  }, [reload]);

  return { defaults, ready, saving, error, reload, save };
}
