import type { FullFamilySnapshot } from "./contracts";

/**
 * `GET /v2/families/{id}/changes`: the complete snapshot envelope with only the
 * records changed after a cursor. It is a faster transport for the complete
 * snapshot, never a second source of truth: the merged result must match the
 * server's count and digest of every live record, or the caller reads the
 * complete snapshot instead.
 */
export type FamilyChangeSet = {
  schemaVersion: 1;
  cursor: string;
  reset: boolean;
  snapshot: FullFamilySnapshot | null;
  deletedEntryIds: string[];
  deletedCareRecordIds: string[];
  deletedExtraRecordIds: string[];
  recordCount: number;
  recordDigest: string;
};

export const isChangesCursor = (value: unknown): value is string =>
  typeof value === "string" && /^\d{1,19}$/.test(value);

/**
 * Order-independent fingerprint of every live record's collection, ID and
 * version. The service computes the same value (FamilyService.RecordDigest).
 * It detects a local copy that differs from the server; it is not a security
 * control.
 */
export function recordDigest(
  records: Iterable<readonly [collection: string, id: string, version: string]>,
): string {
  let first = 0;
  let second = 0;
  for (const [collection, id, version] of records) {
    const text = `${collection}\n${id}\n${version}`;
    let a = 2166136261;
    let b = 0x9747b28c;
    for (let i = 0; i < text.length; i++) {
      const unit = text.charCodeAt(i);
      a = Math.imul(a ^ unit, 16777619) >>> 0;
      b = (Math.imul(b ^ unit, 0x01000193) + 0x9e3779b9) >>> 0;
    }
    first = (first + a) >>> 0;
    second = (second + b) >>> 0;
  }
  return (
    first.toString(16).padStart(8, "0") + second.toString(16).padStart(8, "0")
  );
}

type Versioned = { version: string };
const ordinal = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const idList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

function mergeList<T extends Versioned>(
  previous: readonly T[],
  changed: readonly T[],
  deleted: readonly string[],
  idOf: (item: T) => unknown,
): T[] | null {
  const byId = new Map<string, T>();
  for (const item of previous) {
    const id = idOf(item);
    if (typeof id !== "string") return null;
    byId.set(id, item);
  }
  for (const id of deleted) byId.delete(id);
  for (const item of changed) {
    const id = item && idOf(item);
    if (typeof id !== "string" || typeof item.version !== "string") return null;
    byId.set(id, item);
  }
  // The service lists every collection in ordinal ID order.
  return [...byId.entries()]
    .sort(([a], [b]) => ordinal(a, b))
    .map(([, item]) => item);
}

/**
 * Rebuilds the complete snapshot the service would have returned. Returns null
 * whenever that cannot be proven; the caller then reads the complete snapshot.
 */
export function mergeFamilyChanges(
  previous: FullFamilySnapshot,
  changes: FamilyChangeSet,
): { snapshot: FullFamilySnapshot; cursor: string } | null {
  try {
    const incoming = changes?.snapshot;
    if (
      changes?.schemaVersion !== 1 ||
      changes.reset !== false ||
      !isChangesCursor(changes.cursor) ||
      !incoming ||
      incoming.schemaVersion !== 2 ||
      incoming.careSchemaVersion !== 2 ||
      previous.careSchemaVersion !== 2 ||
      incoming.family?.id !== previous.family.id ||
      !Array.isArray(incoming.entries) ||
      !Array.isArray(incoming.careRecords) ||
      !Array.isArray(incoming.extraRecords) ||
      !idList(changes.deletedEntryIds) ||
      !idList(changes.deletedCareRecordIds) ||
      !idList(changes.deletedExtraRecordIds) ||
      !Number.isSafeInteger(changes.recordCount) ||
      typeof changes.recordDigest !== "string"
    )
      return null;
    const entries = mergeList(
      previous.entries,
      incoming.entries,
      changes.deletedEntryIds,
      (item) => item.entry?.id,
    );
    const careRecords = mergeList(
      previous.careRecords,
      incoming.careRecords,
      changes.deletedCareRecordIds,
      (item) => item.record?.id,
    );
    const extraRecords = mergeList(
      previous.extraRecords ?? [],
      incoming.extraRecords,
      changes.deletedExtraRecordIds,
      (item) => item.record?.id,
    );
    if (!entries || !careRecords || !extraRecords) return null;
    if (
      entries.length + careRecords.length + extraRecords.length !==
      changes.recordCount
    )
      return null;
    const keys = function* () {
      for (const item of entries)
        yield ["entry", item.entry.id, item.version] as const;
      for (const item of careRecords)
        yield ["care", item.record.id, item.version] as const;
      for (const item of extraRecords)
        yield ["extra", item.record.id, item.version] as const;
    };
    if (recordDigest(keys()) !== changes.recordDigest) return null;
    return {
      snapshot: { ...incoming, entries, careRecords, extraRecords },
      cursor: changes.cursor,
    };
  } catch {
    return null;
  }
}
