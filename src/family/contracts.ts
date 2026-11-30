import type { State, Entry, CareRecord } from "../domain";
import type { OwnerSeedDraft } from "./ownerSeed";
import type { FamilyExtraRecord } from "./extras";
export type { FamilyExtraRecord } from "./extras";

export type SharedRecord<T> = {
  version: string;
  recordedBy: string;
  lastEditedBy: string;
} & T;
export type ReplacedEntrySummary = {
  id: string;
  type: "feed" | "sleep";
  start: string;
  end?: string | null;
  amount?: number | null;
  feedKind?: Entry["feedKind"] | null;
  noteChanged?: boolean;
};
export type SharedRecordReplacement = {
  replacedBy: string;
  previousEditedBy?: string | null;
  replacedAt: string;
  previousEntry: ReplacedEntrySummary;
};
export type SharedEntryRecord = SharedRecord<{ entry: Entry }> & {
  // Set by the service only when a running feed or sleep is finished. Older
  // snapshots omit it, so the client must keep the field optional.
  endedBy?: string | null;
  // A later ordinary edit clears this direct replacement audit.
  replacement?: SharedRecordReplacement | null;
};
export type FullFamilySnapshot = FamilySnapshot & {
  schemaVersion: 2;
  careSchemaVersion?: 1 | 2;
  // Older APIs omit this. Only explicit server timer enforcement enables the
  // additional Watch writer; ordinary iPhone recording remains compatible.
  watchRecordingEnabled?: boolean;
  // Older APIs omit this. Cross-member timer completion must stay disabled
  // until the server explicitly advertises the narrow permission.
  crossMemberTimerCompletionEnabled?: boolean;
  // Never send replacement envelopes to an older API that omits this flag.
  conflictReplacementEnabled?: boolean;
  collaborativeEditingEnabled?: boolean;
  childDirectorySchemaVersion?: number;
  sleepStartId?: string;
  profile: State["profile"];
  entries: SharedEntryRecord[];
  careRecords: SharedRecord<{ record: CareRecord }>[];
  extrasSchemaVersion?: 1;
  extraRecords?: SharedRecord<{ record: FamilyExtraRecord }>[];
};
export type FamilyCapabilities = {
  schemaVersion: 2;
  careSchemaVersion?: 1 | 2;
  recordKinds: string[];
  maxSeedBytes: number;
  extrasSchemaVersion?: 1;
  conflictReplacementEnabled?: boolean;
  collaborativeEditingEnabled?: boolean;
};
export type SleepFeedSnapshot = {
  schemaVersion: 1;
  familyId: string;
  userId: string;
  membershipId: string;
  historyId: string;
  role: FamilyRole;
  revision: string;
  sleepStartId?: string;
  entries: SharedEntryRecord[];
};
export type FamilyActivation = {
  operationId: string;
  familyId: string;
  membershipId: string;
  historyId: string;
  seedDigest: string;
  snapshot: FullFamilySnapshot;
};
// A family created from every child profile on the device. `primary` is the
// same activation the single-child route returns for the first child.
export type MultiChildFamilyActivation = {
  primary: FamilyActivation;
  additionalChildren: {
    localChildId: string;
    childId: string;
    seedDigest: string;
  }[];
};
export type FamilyChildrenCapabilities = {
  multiChildSchemaVersion: number;
  canAddChild: boolean;
  maxChildren: number;
  canDeleteChild?: boolean;
  // Present and true only on a service that accepts POST /v3/families.
  canImportChildren?: boolean;
};
export type CreateFullFamily = {
  operationId: string;
  consentRevision: "family-sharing-v1";
  declinePendingInvitations?: boolean;
  seed: OwnerSeedDraft;
};
export type RecordOperation = Omit<FeedOperation, "feed"> & {
  collection: "entry" | "care" | "extra";
  entry?: Entry;
  careRecord?: CareRecord;
  extraRecord?: FamilyExtraRecord;
  replacesOperationId?: string;
  timerCompletion?: "sleep" | "feed";
  editPolicy?: "last-server-save-wins-v1" | "first-delete-wins-v1";
  observedSleepStartId?: string;
};
export type FamilyRole = "owner" | "caregiver";
export type FamilyUser = { id: string; displayName: string; email: string };
export type FamilySummary = {
  id: string;
  babyName: string;
  role: FamilyRole;
  membershipId: string;
  babyBirthDate: string | null;
  profileVersion: string;
};
export type FamilyMember = Omit<FamilyUser, "email"> & {
  email: string | null;
  role: FamilyRole;
  membershipId: string;
  status: "active" | "left" | "removed";
  endedAt: string | null;
};
export type FamilyInvitation = {
  id: string;
  email: string;
  expiresAt: string;
  status: "pending" | "accepted" | "revoked" | "expired" | "declined";
  declineReason?: "created_family" | "joined_family" | null;
  acceptedMembershipId?: string | null;
};
export type PendingFamilyInvitation = {
  id: string;
  familyId: string;
  ownerDisplayName: string;
  expiresAt: string;
};
export type OwnershipTransfer = {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: "pending";
  createdAt: string;
};
export type AccountDeletion = {
  deletionId: string;
  status: "pending" | "awaiting_identity_deletion" | "completed";
  requestedAt: string;
};
export type SharedFeedInput = {
  start: string;
  end: string;
  amount: number;
  note: string;
};
export type SharedFeed = SharedFeedInput & {
  id: string;
  version: string;
  recordedBy: string;
  lastEditedBy: string;
};
export type FamilySnapshot = {
  family: FamilySummary;
  historyId: string;
  revision: string;
  members: FamilyMember[];
  invitations: FamilyInvitation[];
  feeds: SharedFeed[];
  ownershipTransfer: OwnershipTransfer | null;
};
export type FeedOperation = {
  operationId: string;
  recordId: string;
  membershipId: string;
  historyId: string;
  kind: "create" | "update" | "delete";
  baseVersion?: string;
  feed?: SharedFeedInput;
};
export type FeedReceipt = {
  operationId: string;
  historyId: string;
  revision: string;
  sleepActionIgnored?: boolean;
};
export const isSleepStartId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export type FamilyApiError = { code: string };
