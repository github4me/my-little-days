import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_BOTTLE_CAPACITY,
  isBottleCapacity,
  parseBottleCapacity,
} from "./bottleCapacity";
import { loadBottleCapacity, saveBottleCapacity } from "./storage";

const asError = (cause: unknown) =>
  cause instanceof Error ? cause : new Error(String(cause));

/** Device preference hydration is independent of personal/family records. */
export function useBottleCapacity() {
  const [capacity, setCapacity] = useState(DEFAULT_BOTTLE_CAPACITY);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const mounted = useRef(false);
  const revision = useRef(0);
  const readyRef = useRef(false);
  const savingRef = useRef(false);

  const reload = useCallback(async (): Promise<void> => {
    if (!mounted.current || savingRef.current) return;
    const current = ++revision.current;
    readyRef.current = false;
    setReady(false);
    setError(null);
    try {
      const loaded = await loadBottleCapacity();
      if (!mounted.current || revision.current !== current) return;
      setCapacity(parseBottleCapacity(loaded));
      readyRef.current = true;
      setReady(true);
    } catch (cause) {
      if (!mounted.current || revision.current !== current) return;
      setError(asError(cause));
    }
  }, []);

  const save = useCallback(async (value: number): Promise<void> => {
    if (!mounted.current) throw new Error("bottle_capacity_unmounted");
    if (!readyRef.current) throw new Error("bottle_capacity_not_ready");
    if (savingRef.current) throw new Error("bottle_capacity_saving");
    if (!isBottleCapacity(value)) throw new Error("bottle_capacity_invalid");
    const current = ++revision.current;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      await saveBottleCapacity(value);
      if (!mounted.current || revision.current !== current) return;
      setCapacity(value);
    } catch (cause) {
      const failure = asError(cause);
      if (mounted.current && revision.current === current) setError(failure);
      throw failure;
    } finally {
      savingRef.current = false;
      if (mounted.current && revision.current === current) setSaving(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
      ++revision.current;
    };
  }, [reload]);

  return { capacity, ready, saving, error, reload, save };
}
