import { validateState, type State } from "../domain";
import type {
  FamilyRole,
  FeedReceipt,
  FullFamilySnapshot,
  RecordOperation,
  SleepFeedSnapshot,
} from "./contracts";
import { isSleepStartId } from "./contracts";
import {
  acceptRecordReceipt,
  applyFullSnapshot,
  isFullSnapshot,
  validateFullSnapshot,
} from "./fullState";
import {
  emptyPilotState,
  matchesOrigin,
  originForSnapshot,
  parseStoredPilot,
  type PilotState,
  type SharingOrigin,
} from "./pilotState";
import { applySleepFeedSnapshot } from "./sleepFeedState";
import { validateExtraRecord } from "./extras";

export type FamilyChild = {
  id: string;
  epoch: string;
  isPrimary: boolean;
  profile: State["profile"];
  profileVersion: string;
  revision: string;
  archivedAt: string | null;
  // Only the original child can carry this marker. It stays in the directory,
  // archived and blank, because older app versions require a primary entry.
  deletedAt?: string | null;
  sleepStartId?: string;
  avatarVersion?: string | null;
  hasReminders?: boolean;
};

type ChildGrant = SharingOrigin & { schemaVersion: 1; role: FamilyRole };
export type ChildDirectory = ChildGrant & {
  canAddChild: boolean;
  canArchivePrimary?: boolean;
  // Advertised only to the owner of a family whose service allows deletion.
  canDeleteChild?: boolean;
  // Server tombstones for permanently deleted additional children.
  deletedChildIds?: string[];
  maxChildren: number;
  children: FamilyChild[];
};
export type ChildSnapshot = ChildGrant & {
  child: FamilyChild;
  entries: FullFamilySnapshot["entries"];
  careRecords: FullFamilySnapshot["careRecords"];
  extraRecords: NonNullable<FullFamilySnapshot["extraRecords"]>;
};
export type ChildSleepFeedSnapshot = SleepFeedSnapshot & {
  childId: string;
  childEpoch: string;
};
export type ChildRecordReceipt = FeedReceipt & {
  childId: string;
  childEpoch: string;
};
export type ChildAvatar = ChildGrant & {
  childId: string;
  childEpoch: string;
  avatar: NonNullable<FullFamilySnapshot["extraRecords"]>[number] | null;
};
export type ChildScope = Pick<FamilyChild, "id" | "epoch">;
export type ChildManagementIntent = {
  operationId: string;
  path: string;
  fields: Record<string, unknown>;
};
export type ChildWorkspace = {
  directory: ChildDirectory;
  selectedId: string | null;
  views: Record<string, PilotState>;
  management?: ChildManagementIntent;
};

const revision = (value: unknown): value is string =>
  typeof value === "string" && /^\d{1,20}$/.test(value);

function requireGrant(grant: ChildGrant, parent: FullFamilySnapshot) {
  if (
    !grant ||
    grant.schemaVersion !== 1 ||
    grant.role !== parent.family.role ||
    !matchesOrigin(grant, parent)
  )
    throw new Error("membership_changed");
}

function validateChild(child: FamilyChild, primaryId: string): FamilyChild {
  if (
    !child ||
    !isSleepStartId(child.id) ||
    !isSleepStartId(child.epoch) ||
    child.isPrimary !== (child.id === primaryId) ||
    !revision(child.revision) ||
    typeof child.profileVersion !== "string" ||
    !child.profileVersion ||
    (child.avatarVersion != null &&
      (typeof child.avatarVersion !== "string" ||
        child.avatarVersion.length > 128 ||
        !child.avatarVersion)) ||
    (child.hasReminders !== undefined &&
      typeof child.hasReminders !== "boolean") ||
    (child.archivedAt != null &&
      (typeof child.archivedAt !== "string" ||
        !Number.isFinite(Date.parse(child.archivedAt)))) ||
    // A deleted child is always the archived original profile; a deleted
    // sibling is reported through the directory tombstones instead.
    (child.deletedAt != null &&
      (typeof child.deletedAt !== "string" ||
        !Number.isFinite(Date.parse(child.deletedAt)) ||
        !child.isPrimary ||
        child.archivedAt == null)) ||
    (child.sleepStartId !== undefined && !isSleepStartId(child.sleepStartId))
  )
    throw new Error("invalid_response");
  const profile = validateState({
    schemaVersion: 1,
    profile: child.profile,
    entries: [],
  }).profile;
  const { deletedAt, ...rest } = child;
  return {
    ...rest,
    archivedAt: child.archivedAt ?? null,
    ...(deletedAt ? { deletedAt } : {}),
    profile,
  };
}

export function childPath(familyId: string, childId?: string) {
  return `/v3/families/${familyId}/children${childId ? `/${childId}` : ""}`;
}

export function childKey(scope: ChildScope) {
  return `${scope.id}:${scope.epoch}`;
}

export function childAvatarUri(
  parent: FullFamilySnapshot,
  child: FamilyChild,
  value: ChildAvatar,
) {
  requireGrant(value, parent);
  if (
    value.childId !== child.id ||
    value.childEpoch !== child.epoch ||
    value.avatar?.version !== child.avatarVersion
  )
    return undefined;
  const record = validateExtraRecord(value.avatar?.record);
  if (record.kind !== "avatar") throw new Error("invalid_response");
  return record.dataUrl;
}

export function matchingChild(
  workspace: ChildWorkspace | undefined,
  scope: ChildScope,
) {
  return workspace?.directory.children.find(
    (child) => child.id === scope.id && child.epoch === scope.epoch,
  );
}

export function selectedChild(workspace?: ChildWorkspace) {
  return workspace?.directory.children.find(
    (child) => child.id === workspace.selectedId && !child.archivedAt,
  );
}

export function applyChildDirectory(
  state: PilotState,
  value: ChildDirectory,
): PilotState {
  const parent = state.snapshot;
  if (!isFullSnapshot(parent)) throw new Error("refresh_required");
  requireGrant(value, parent);
  if (
    typeof value.canAddChild !== "boolean" ||
    (value.canArchivePrimary !== undefined &&
      typeof value.canArchivePrimary !== "boolean") ||
    (value.canDeleteChild !== undefined &&
      typeof value.canDeleteChild !== "boolean") ||
    (value.deletedChildIds !== undefined &&
      (!Array.isArray(value.deletedChildIds) ||
        value.deletedChildIds.length > 1000 ||
        !value.deletedChildIds.every(isSleepStartId) ||
        new Set(value.deletedChildIds).size !==
          value.deletedChildIds.length)) ||
    !Number.isInteger(value.maxChildren) ||
    value.maxChildren < 2 ||
    value.maxChildren > 10 ||
    !Array.isArray(value.children) ||
    value.children.length < 1 ||
    value.children.length > 10
  )
    throw new Error("invalid_response");
  const children = value.children.map((child) =>
    validateChild(child, parent.family.id),
  );
  const deleted = new Set(
    (value.deletedChildIds ?? []).map((id) => id.toLowerCase()),
  );
  if (
    new Set(children.map(({ id }) => id)).size !== children.length ||
    !children.some(({ isPrimary }) => isPrimary) ||
    // A tombstone never names a child the same response still lists.
    children.some(({ id }) => deleted.has(id.toLowerCase()))
  )
    throw new Error("invalid_response");
  const previous = state.childWorkspace;
  const directory = { ...value, children };
  const primaryDeleted = children.some(
    ({ isPrimary, deletedAt }) => isPrimary && deletedAt,
  );
  const chosen =
    children.find(
      (child) => child.id === previous?.selectedId && !child.archivedAt,
    ) ??
    children.find((child) => child.isPrimary && !child.archivedAt) ??
    children.find((child) => !child.archivedAt);
  if (
    previous &&
    previous.selectedId === (chosen?.id ?? null) &&
    JSON.stringify(previous.directory) === JSON.stringify(directory) &&
    !(primaryDeleted && state.records?.length) &&
    !Object.keys(previous.views).some((key) =>
      deleted.has(key.split(":")[0].toLowerCase()),
    )
  )
    return state;
  // A confirmed deletion erases that child's cached history and its unsent
  // records on this device. Without a tombstone, an unmatched view that still
  // holds queued records is retained as before.
  const views = Object.fromEntries(
    Object.entries(previous?.views ?? {}).filter(
      ([key, view]) =>
        !deleted.has(key.split(":")[0].toLowerCase()) &&
        (children.some((child) => childKey(child) === key) ||
          view.records?.length),
    ),
  );
  return {
    ...state,
    // The original child's unsent records live in the family-level outbox. The
    // server has already erased that child, so they can never be delivered.
    ...(primaryDeleted && state.records?.length ? { records: [] } : {}),
    childWorkspace: {
      directory,
      selectedId: chosen?.id ?? null,
      views,
      management: previous?.management,
    },
  };
}

export function applyChildSnapshot(
  state: PilotState,
  target: ChildScope,
  value: ChildSnapshot,
): PilotState {
  const parent = state.snapshot;
  const current = matchingChild(state.childWorkspace, target);
  if (!isFullSnapshot(parent) || !current)
    throw new Error("child_epoch_changed");
  requireGrant(value, parent);
  const child = validateChild(value.child, parent.family.id);
  if (
    childKey(child) !== childKey(target) ||
    !!child.archivedAt !== !!current.archivedAt
  )
    throw new Error("child_epoch_changed");
  if (BigInt(child.revision) < BigInt(current.revision)) return state;
  const snapshot = validateFullSnapshot({
    ...parent,
    family: {
      ...parent.family,
      babyName: child.profile.name,
      babyBirthDate: child.profile.birthDate || null,
      profileVersion: child.profileVersion,
    },
    revision: child.revision,
    profile: child.profile,
    entries: value.entries,
    careRecords: value.careRecords,
    extraRecords: value.extraRecords,
    careSchemaVersion: 2,
    extrasSchemaVersion: 1,
    watchRecordingEnabled: parent.watchRecordingEnabled === true,
    sleepStartId: child.sleepStartId,
  });
  const view =
    state.childWorkspace!.views[childKey(target)] ?? emptyPilotState();
  const next = applyFullSnapshot(view, snapshot);
  if (next === view) return state;
  const workspace = state.childWorkspace!;
  return {
    ...state,
    childWorkspace: {
      ...workspace,
      directory: {
        ...workspace.directory,
        children: workspace.directory.children.map((item) =>
          item.id === child.id
            ? {
                ...child,
                avatarVersion:
                  snapshot.extraRecords?.find(
                    ({ record }) => record.kind === "avatar",
                  )?.version ?? null,
                hasReminders:
                  snapshot.extraRecords?.some(
                    ({ record }) => record.kind === "reminder",
                  ) ?? false,
              }
            : item,
        ),
      },
      views: { ...workspace.views, [childKey(target)]: next },
    },
  };
}

export function changeChildView(
  state: PilotState,
  scope: ChildScope,
  change: (view: PilotState) => PilotState,
): PilotState {
  const workspace = state.childWorkspace;
  const view = workspace?.views[childKey(scope)];
  if (!workspace || !view || !matchingChild(workspace, scope))
    throw new Error("child_epoch_changed");
  const next = change(view);
  if (next === view) return state;
  return {
    ...state,
    childWorkspace: {
      ...workspace,
      views: { ...workspace.views, [childKey(scope)]: next },
    },
  };
}

export function applyChildSleepFeed(
  state: PilotState,
  target: ChildScope,
  value: ChildSleepFeedSnapshot,
) {
  if (value?.childId !== target.id || value.childEpoch !== target.epoch)
    throw new Error("child_epoch_changed");
  const current = matchingChild(state.childWorkspace, target);
  if (!current || !revision(value.revision))
    throw new Error("invalid_response");
  if (BigInt(value.revision) < BigInt(current.revision)) return state;
  return changeChildView(state, target, (view) =>
    applySleepFeedSnapshot(view, value),
  );
}

export function applyChildReceipt(
  state: PilotState,
  target: ChildScope,
  operation: RecordOperation,
  receipt: ChildRecordReceipt,
) {
  if (receipt?.childId !== target.id || receipt.childEpoch !== target.epoch)
    throw new Error("child_epoch_changed");
  return changeChildView(state, target, (view) =>
    acceptRecordReceipt(view, operation.operationId, receipt),
  );
}

export function restoreChildWorkspace(
  state: PilotState,
): ChildWorkspace | undefined {
  const raw = state.childWorkspace;
  if (
    !raw ||
    !isFullSnapshot(state.snapshot) ||
    !raw.directory ||
    !matchesOrigin(raw.directory, state.snapshot)
  )
    return undefined;
  if (!raw.views || typeof raw.views !== "object" || Array.isArray(raw.views))
    throw new Error("local_data_invalid");
  if (raw.management) {
    const { operationId, path, fields } = raw.management;
    const base = childPath(state.snapshot.family.id);
    if (
      state.snapshot.family.role !== "owner" ||
      !isSleepStartId(operationId) ||
      typeof path !== "string" ||
      !fields ||
      typeof fields !== "object" ||
      Array.isArray(fields)
    )
      throw new Error("local_data_invalid");
    if (path === base) {
      if (Object.keys(fields).length !== 1)
        throw new Error("local_data_invalid");
      validateState({ schemaVersion: 1, profile: fields.profile, entries: [] });
    } else {
      const { childId, childEpoch, baseVersion, archived, profile } = fields;
      const target = isSleepStartId(childId)
        ? childPath(state.snapshot.family.id, childId)
        : null;
      const deleting = !!target && path === `${target}/delete`;
      if (
        !target ||
        !isSleepStartId(childEpoch) ||
        typeof baseVersion !== "string" ||
        !baseVersion ||
        Object.keys(fields).length !== (deleting ? 3 : 4)
      )
        throw new Error("local_data_invalid");
      if (deleting) {
        // The three scope fields above are the whole deletion intent.
      } else if (path === `${target}/profile`)
        validateState({ schemaVersion: 1, profile, entries: [] });
      else if (path !== `${target}/archive` || typeof archived !== "boolean")
        throw new Error("local_data_invalid");
    }
  }
  // Parse each child independently through the existing operation journal validator.
  // A child never recursively carries another family workspace.
  const checked = applyChildDirectory(
    { ...state, childWorkspace: { ...raw, views: {} } },
    raw.directory,
  ).childWorkspace!;
  const views = Object.fromEntries(
    Object.entries(raw.views).map(([key, data]) => {
      const [id, epoch, extra] = key.split(":");
      if (
        extra !== undefined ||
        !isSleepStartId(id) ||
        !isSleepStartId(epoch) ||
        !data ||
        data.childWorkspace
      )
        throw new Error("local_data_invalid");
      const parsed = parseStoredPilot(JSON.stringify(data));
      if (
        !isFullSnapshot(parsed.snapshot) ||
        !matchesOrigin(originForSnapshot(parsed.snapshot), state.snapshot)
      )
        throw new Error("local_data_invalid");
      return [
        key,
        { ...parsed, snapshot: validateFullSnapshot(parsed.snapshot) },
      ];
    }),
  );
  return { ...checked, views };
}
