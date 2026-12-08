# Family-sharing API contract

## Child-scoped family API

The V3 child API uses the same admitted account, active family grant, recovery
gate and server history as V2. It supports families with the V2 full-history
schema. The primary child's ID and initial epoch are the family's immutable ID.
Its data continues to live in the legacy profile and records. The epoch changes
on archive and restore. V1 and V2 keep their original envelopes, receipt
fingerprints and history.

| Route | Contract |
| --- | --- |
| `GET /v3/capabilities` | Multi-child schema version `1`, creation switch and capacity. From the 26 November 2026 implementation it also reports `canDeleteChild` and `canImportChildren`. |
| `POST /v3/families` | Creates one family from every child profile on the creator's device. Implemented 26 November 2026, not deployed. |
| `GET /v3/families/{familyId}/children` | Active grant, original child and siblings. Each child has a profile, version, record revision, epoch and optional archive time. Active siblings also report the portrait version and whether they have reminder rules. `canArchivePrimary` advertises the owner's ability to archive and restore the original profile. |
| `POST /v3/families/{familyId}/children` | Owner creates one child. An identical retry returns the same child. |
| `GET /v3/families/{familyId}/children/{childId}/snapshot` | All live entry, care and extra records for the specified child. |
| `GET /v3/families/{familyId}/children/{childId}/sleep-feed-snapshot` | Live feed and sleep entries for that child only. |
| `GET /v3/families/{familyId}/children/{childId}/avatar` | One active child's portrait, bound to the requester, membership, history, child ID and epoch. The app fetches a sibling's portrait when its directory version changes. |
| `POST /v3/families/{familyId}/children/{childId}/record-operations` | Envelope `{childId, childEpoch, operation}`. The nested operation uses the V2 fields and policy markers. The receipt echoes the requested child and epoch. |
| `POST /v3/families/{familyId}/children/{childId}/profile` | Owner changes a profile using its current opaque `baseVersion`. |
| `POST /v3/families/{familyId}/children/{childId}/archive` | Owner submits an explicit boolean `archived` and the current child epoch and profile version. |
| `POST /v3/families/{familyId}/children/{childId}/delete` | Owner permanently deletes one child, hidden or not, with `{operationId, membershipId, historyId, childId, childEpoch, baseVersion}`. Returns `{childId, deletedAt}`. Implemented 26 November 2026, not deployed. |

V3 write paths require matching child IDs in path and body when the body names
a child. They verify family membership and history before acknowledging a
receipt. Operation IDs bind to the original child and epoch through their
request fingerprint. Existing V2 outbox items must still use V2 on retry.
Both snapshot ETags bind to the grant, child, epoch and representation.
Authorization runs before a possible 304. An archived child keeps readable
history. With the staged `0017` API, an owner can archive any child, including
the last active child. Archive is rejected while that child has an active timer. Archive and restore
renew the epoch. A committed operation can still be acknowledged under the same
grant. An uncommitted V3 old-epoch operation fails and cannot change records
after restore. V2 keeps reading the original child and rejects newly submitted
record or profile writes with `409 child_archived` while that profile is
archived. V2 clients omit the epoch, so their original write rules resume after
restore. They never target a different child.

### Permanent child deletion (26 November 2026 implementation, not deployed)

Only the family owner can delete a child, and only while
`FamilyChildren__AllowChildDeletion=true`. The switch defaults to `false`, which
returns `409 child_deletion_disabled`. `GET /v3/capabilities` and the directory
advertise `canDeleteChild`; the directory value is true only for the owner. The
app shows Remove only when the directory advertises it. Any other member
receives `403 forbidden`. The request body is strict: it must contain exactly
the six documented fields.

The request names the child, its current epoch and its current profile version.
A stale epoch returns `409 child_epoch_changed` and a stale profile version
returns `412 profile_changed`. A visible child with a running timer returns
`409 active_timer_conflict`. A hidden child can be deleted without restoring it.
A family always keeps one child profile: deleting the only remaining child,
hidden or shown, returns `409 last_child` and changes nothing. The deleted
original child's placeholder does not count as a child. The app does not offer
Remove for the last child. Added 27 November 2026.
An identical retry returns the stored result, including after the child's rows
are gone, so the receipt is checked before the child is resolved.

Deletion happens in one family transaction and is not reversible:

- **Additional child:** its records and its child row are deleted, and a
  tombstone holding only the family ID, child ID and time is written. The
  directory stops listing the child and reports its ID in `deletedChildIds`.
  Later requests for that child return `404 child_not_found`. A deleted child
  no longer counts toward `FamilyChildren__MaxChildren`. To keep the list every
  member reads bounded, adding a child returns `409 child_limit` once a family
  holds 50 tombstones.
- **Original child:** all legacy records of the family are deleted and the
  profile becomes the neutral default (`Baby`, no birth date, `unspecified`).
  The name is never blank, because every released app and the server reject an
  empty name. The entry stays in the directory with both `archivedAt` and
  `deletedAt` set and a new epoch, because released apps require a primary
  entry. It can never be restored: archive and restore return
  `409 child_deleted`, as does a second deletion with a new operation ID, and
  the directory stops advertising `canArchivePrimary`. V1 and V2 reads return
  no records, and V2 writes keep returning `409 child_archived`. The original
  child still occupies its slot. Pending notification summaries and stored
  notification events for the family are removed.
- **Both:** sleep AI jobs for that child scope are cancelled and their request
  and result payloads are erased. Captured AI exchanges and failed outputs
  carry no child scope, so every copy held for the family is deleted.
  Operation receipts are retained. They hold IDs, versions and digests, not
  record content.

The deletion marker is authoritative on its own. Every guard also rejects a
deleted original child whose archive time is missing, which is the state an
older API build would leave if it restored that profile during a rollback.
Records written through an older build in that window would remain stored, so
do not roll the API back to a build that predates this change once any
original child has been deleted.

Apps erase their own copy only on positive evidence. The owner's phone waits
for the confirmed response and a fresh directory. Every other member's phone
erases the cached history and any unsent records for a child when a verified
directory names it in `deletedChildIds` or marks the original child with
`deletedAt`. A phone that is offline keeps its copy until it next syncs.
Database backups keep deleted rows until their normal retention expires.
Released apps that predate this change show a deleted additional child as
gone and a deleted original child as a hidden child named Baby with no records.
On 26 November 2026 the unmodified 0.2.14 (104) and 0.2.15 (107) app sources
were run against these response shapes; the harness and results are in
`work/child-delete-compat-20261126/`. No existing request, V1 or V2 response,
receipt fingerprint or ETag scope changed, and with the switch off the only
visible difference is `canDeleteChild: false` and `deletedChildIds: []`.

Run `0019_FamilyChildDeletion.sql` before deploying the API. It adds one
nullable column and one tombstone table and changes no existing row.

### Creating a family from several children (26 November 2026 implementation, not deployed)

A device can hold several personal child profiles. `POST /v3/families` creates
one family from all of them in a single transaction, or creates nothing.

- **Request** (strict JSON): `operationId`, `consentRevision` exactly
  `family-sharing-multi-child-v1`, `primarySeed`, `additionalSeeds` as one to
  nine `{localChildId, seed, archived}` items, and `declinePendingInvitations`.
  Every seed has the single-child seed format. Only `primarySeed` may carry
  invitee emails.
- **Response:** `{primary, additionalChildren}`. `primary` is the result the
  single-child route returns, always with care schema 2. `additionalChildren`
  lists `{localChildId, childId, seedDigest}` in request order. Each digest is
  the lowercase SHA-256 of that seed's JSON text exactly as sent.
- **Which child is which:** the app sends its first visible child as
  `primarySeed`. That child becomes the family's original child, which every
  app version can read. Every other profile is an additional seed. A profile
  hidden on the device is sent with `archived: true` and stays hidden for the
  family. The device's original profile has no UUID, so when it is sent as an
  additional seed it uses the fixed identifier
  `00000000-0000-4000-8000-000000000001`.
- **Errors:** `409 child_creation_disabled` while
  `FamilyChildren__AllowAdditionalChildren=false`, `409 child_limit` when the
  children exceed `FamilyChildren__MaxChildren`, `422 running_timers` when any
  child has a running timer, `422 invalid_input` for a malformed request or
  more than 32 MiB of seeds in total, plus the existing `already_in_family` and
  `invitation_decline_consent_required`. An identical retry returns the same
  family, child IDs and digests. Changing any seed or hidden flag under the
  same operation ID returns `409 operation_reused`.
- **Capability:** the app uses this route only when `GET /v3/capabilities`
  reports `canImportChildren: true`. The service deployed on 19 November 2026
  reports `canAddChild` but has no such route, so the new flag is how an app
  tells the two apart.

The app never uploads a child that was not reviewed. Review lists every child,
including hidden ones, and the consent names how many profiles are uploaded.
Before the request is sent, and again when a saved request is resumed after a
restart, the app rebuilds every seed from storage and stops with
`owner_source_changed` if any child, hidden flag or the set of children
differs. It clears personal data only after the response acknowledges every
child with the expected digest and a fresh authorized snapshot is installed.

`POST /v2/families` is unchanged and is still used when the device holds
exactly one child profile, whichever one that is. A device with no visible
child cannot start a family until one is shown again.

Joining a family still requires at most the original profile on the device,
because joining replaces local data without uploading it. A device whose only
profile was permanently removed has nothing to replace and may join.

Closing a family purges all child records and deletion tombstones. Account deletion anonymizes shared
attribution and retains records and tombstones for remaining members. The
backend does not generate legacy record push events for additional children.
When AI job capabilities report `childScopeVersion: 1`, schema 3 predictions
may carry both `childId` and `childEpoch` alongside the family grant. Jobs
reauthorize that pair at enqueue, claim, poll and publication. Unscoped legacy
jobs address the original family profile. Widget and Watch usage remains bound
to the original profile. Client adoption and native extensions are separate
phases.

Run `0015_FamilyChildren.sql` before deploying the new API. The default
`FamilyChildren__AllowAdditionalChildren=false` blocks new children and new
multi-child imports while preserving reads, existing record sync and retries.
`FamilyChildren__MaxChildren` defaults to `5` including the primary and archived
children. The accepted range is `2` to `10`.

The staged primary-archive API also requires DbUp `0017_PrimaryChildArchive.sql`.
Its two nullable columns store the original profile's lifecycle state without
rewriting existing records or moving them into the additional-child table.

Current full-history schema is version 2, with shared extras schema version 1. Transport is authenticated HTTPS JSON with camel-case names. See [server configuration](../server/README.md#configuration-and-admission), [Azure setup](AZURE-FAMILY-SETUP.md) and [shared extras](FAMILY-EXTRAS.md). Version-1 bottle-only families remain separate; their original scope is documented in the [pilot contract](FAMILY-PILOT-CONTRACT.md).

## Full-history endpoints

| Method and path | Result |
| --- | --- |
| `GET /v2/capabilities` | `{schemaVersion:2,recordKinds:["feed","diaper","sleep","growth","milestone","care"],maxSeedBytes:33554432,extrasSchemaVersion:1,careSchemaVersion:2,conflictReplacementEnabled:true,collaborativeEditingEnabled:true}` |
| `POST /v2/families` | Atomic owner setup and full snapshot |
| `GET /v2/families/{familyId}/snapshot` | Authorized full snapshot; supports `If-None-Match` |
| `POST /v2/families/{familyId}/record-operations` | Versioned entry/care/extra create, update or delete |
| `POST /v2/families/{familyId}/profile` | Owner-only complete profile update |

Every endpoint uses the same JWT validation and account admission. Capability discovery exposes no family data. Family access requires an active membership. Since the 30 November 2026 implementation (not deployed), seven polling reads may reuse a successful directory admission for up to `Admission:ReadCacheSeconds` (default 60, maximum 120, 0 disables): `GET /v1/families/{familyId}/snapshot`, `GET /v2/families/{familyId}/snapshot`, `GET /v2/families/{familyId}/changes`, `GET /v2/families/{familyId}/sleep-feed-snapshot`, `GET /v3/families/{familyId}/children`, and the per-child `snapshot` and `sleep-feed-snapshot` reads. Their JWT validation and SQL account-deletion, membership and history checks still run on every request, so removal, leaving, family closure and in-app account deletion are refused immediately. A directory account that is disabled or deleted outside the app can keep reading through those seven routes for at most that lifetime; every write, `/me`, invitation, creation and deletion route still checks the directory each time, and a refusal there ends reuse at once. Request and response shapes are unchanged for every app version.

### Owner setup

```json
{
  "operationId": "<new GUID>",
  "consentRevision": "family-sharing-v1",
  "declinePendingInvitations": true,
  "seed": {
    "schemaVersion": 1,
    "source": {
      "schemaVersion": 1,
      "profile": {"name":"Luna","birthDate":"2026-01-15","sex":"female"},
      "entries": [],
      "careRecords": []
    },
    "inviteeEmails": ["caregiver@example.com"],
    "counts": {"feed":0,"diaper":0,"sleep":0,"growth":0,"milestone":0,"care":0,"total":0},
    "extrasSchemaVersion": 1,
    "extraRecords": []
  }
}
```

Source matches local domain `State`; careRecords is optional. Counts are independently derived and checked; total includes entries and care records, not extras. IDs must be unique within each collection; an ID may occur in different collections. Recipient emails are normalized, unique, valid and different from the creator. A new family permits at most five invitees (or fewer if the configured total member limit is lower). The API accepts an empty list; the current mobile review requires 1–5 emails. Previously committed requests can replay their original receipts without applying a new invitation limit retroactively.

The server independently validates all source fields/records/counts and extras. Source history JSON cannot exceed 10 MiB; the complete seed with extras cannot exceed 32 MiB. A legacy seed without extras remains limited to 10 MiB. Seeds cannot include running feed/sleep timers; these return `422 running_timers`. Imported records, including extras, are attributed to the uploading owner because the offline format has no verified multiple-user authors.

New mobile reviews include `extrasSchemaVersion: 1` and every captured `extraRecords` item: current baby avatar, reminder rules and saved settings, play selections and all stored check-ins. The empty array above is valid only when there are no extra records to upload. The app requires extras-capable service support before dispatch, rechecks the reviewed personal source under its write barrier, and stops on unreadable or changed data. Device language/theme/view preferences, notification permission and notification delivery are not uploaded.

One SQL transaction commits family/profile, owner membership, every imported record, invitations and receipt. Response:

```text
{operationId, familyId, membershipId, historyId, seedDigest, snapshot: FullFamilySnapshot}
```

`seedDigest` is lowercase hexadecimal SHA-256 over the exact UTF-8 JSON bytes of the seed value received by the server. The client computes it from `JSON.stringify(seed)` before sending and retains the same seed serialization/property order for retries. The digest is stored in the minimal receipt; no copied seed/snapshot is stored there. It acknowledges the original atomic import even if family members later edit/delete records. The response snapshot is the current authorized state, so it need not still equal the original seed.

Persist the request operation ID/content, verify its returned digest, operation ID and destination family/grant/history, and validate and durably store the complete snapshot before clearing local migration data. Activation clears and replaces original personal history, recovery copies, avatar, reminders and play data without a recoverable personal copy. Retry identical content after an uncertain response; a removed/replaced grant or changed history cannot be revived. Different content with the same operation ID fails. An account already in a family cannot create another. Invitation acceptance accepts no seed and never uploads or merges the invitee's personal history or extras.

After explicit review/consent, `declinePendingInvitations: true` also declines all live incoming invitations in the creation transaction. Omitted/false consent with pending invitations returns `409 invitation_decline_consent_required` without creation or decline. The legacy `/v1/families` endpoint similarly refuses new creation with live incoming invitations; old successful receipts remain replayable. Expired, revoked and closed-family invitations are not auto-declined. A successful replay never declines invitations received after the original operation.

### Join a family and decline other invitations

`POST /v1/invitations/{invitationId}/accept` uses the shared lifecycle endpoint:

```json
{
  "operationId": "<new GUID>",
  "declineOtherInvitations": true,
  "requiredSchemaVersion": 2,
  "requiredExtrasSchemaVersion": 1
}
```

The full app shows the local-data replacement warning plus automatic-decline consent before sending. Only a successful server transaction accepts the chosen invitation, creates the membership and declines the account's other live incoming invitations. It validates the recipient, selected invitation, capacity, existing membership and requested target-family schema before mutation. Schema mismatch returns `409 family_schema_unsupported`; missing decline consent when other invitations exist returns `409 invitation_decline_consent_required`. Rejection/rollback does not change membership or invitations.

Keep this exact request and operation ID for retries. Consent/schema options are bound to the receipt; omitted legacy options retain their original receipt fingerprints. Changing the options is not a retry. Expired/revoked invitations, closed families and other recipients are untouched. Successful replays do not decline new invitations.

Invitation history exposes terminal status `declined` and optional `declineReason: "created_family" | "joined_family" | null`. Only the source family's admin receives this history; no destination family identifier is disclosed. While an account belongs to a family, `/v1/me` does not expose actionable incoming invitations.

Mobile activation waits for validation and durable storage of the authorized full snapshot, including extras, before clearing private data. If the server verifies that a **committed** creation/join grant has been revoked or replaced, the client retires the obsolete activation journal and clears its family cache without deleting untouched personal data or activating a replacement grant through that journal. Network/unknown-result failures remain retryable with the same operation. Previously committed joins into unsupported legacy families can be signed out of safely; new full-app joins require schema 2 and extras schema 1 before membership is committed. Signing an already joined account into another phone does not add a new destructive per-device migration.

### Full snapshot

```text
{
  schemaVersion: 2,
  careSchemaVersion: 1 | 2,
  profile: {name, birthDate, sex},
  entries: [{entry: Entry, version, recordedBy, lastEditedBy, endedBy}],
  careRecords: [{record: CareRecord, version, recordedBy, lastEditedBy}],
  extrasSchemaVersion: 1,
  extraRecords: [{record: FamilyExtraRecord, version, recordedBy, lastEditedBy}],
  crossMemberTimerCompletionEnabled: boolean,
  conflictReplacementEnabled: boolean,
  collaborativeEditingEnabled: boolean,
  family: {id, babyName, role, membershipId, babyBirthDate, profileVersion},
  historyId, revision,
  members: [{id, displayName, email, role, membershipId, status, endedAt}],
  invitations: [{id, email, expiresAt, status, declineReason}],
  ownershipTransfer: null | {id, fromUserId, toUserId, status, createdAt},
  feeds: []
}
```

Full clients consume entries, careRecords and extraRecords; empty feeds preserves the common lifecycle shape. Role is owner or caregiver. Author/editor are server-assigned account GUIDs. Record version and full profileVersion are opaque base64 SQL rowversions. Revision is an opaque decimal string. ProfileVersion can change after other family mutations; refresh and review before replacing a stale profile operation. Avatar bytes are included in full snapshots, so large avatars increase transfer and cache size.

`endedBy` is a nullable account GUID. It is set when an active sleep or feed timer is finished, including when a different active family member finishes it; older completed records and non-timer entries have null. `recordedBy` remains the timer starter and `lastEditedBy` remains the most recent editor. Later ordinary edits to a completed timer do not replace `endedBy`, so clients can show who started and who finished it alongside the entry's start and end timestamps.

`crossMemberTimerCompletionEnabled` is true only when the serving API enforces the narrow completion contract. Clients must treat a missing or false value as unsupported and keep cross-member completion controls disabled; author and owner behavior remains available under the ordinary permission rules. The flag is represented in the snapshot ETag so an API rollback cannot reuse a cached enabled response.

`conflictReplacementEnabled` is true only when the serving API can issue and verify durable feed/sleep conflict receipts. Clients must treat a missing or false value as unsupported. The flag is also represented in the ETag. A replacement-capable client must not infer permission from a changed rowversion alone.

`collaborativeEditingEnabled` advertises shared-record editing and deletion. Only explicit `true` enables the new client permissions and opt-in last-server-save-wins save / first-delete-wins deletion policies. It is included in the snapshot ETag. This addition is implemented locally on 24 October 2026; deployment and device acceptance are separate, outstanding actions. Older clients/APIs retain the compatibility behavior described below.

Owners receive invitation administration and ended membership history. Caregivers receive active members, null member emails and no invitations. Invitation expiry advances revision before computing the ETag. The ETag includes schema/history/revision/membership; authorization always precedes a possible 304 response.

#### Member-initiated family backup (client implementation, 22 September 2026)

An active owner or caregiver can use **Settings → Backup and restore → Download
and export family backup**. The client makes a new authorized v2 snapshot GET,
validates the same account, membership and history before sharing, and requires
care schema 2 plus extras schema 1 so the file cannot silently omit supplements
or shared extras. The exported JSON is a distinct
`my-little-days-family-backup` version-1 document containing export time,
family/history IDs, server revision, baby profile, confirmed entries, care
records and extra records with their record versions/authorship. It deliberately
excludes the member roster, invitation emails, tokens, pending local operations
and notification permission/opt-in state. Shared extras can include the baby
photo, reminders and play data. This download does not mutate server records or
local queues. The OS share sheet hands the file to the member's chosen storage;
the app cannot confirm that the member saved it. The JSON is unencrypted and
must be stored privately. Do not treat this file as a
personal offline `State` backup or offer import into an active family. A future
server restore needs a separately reviewed, coordinated design and authorization.
The file is not anonymized: authorship can contain contribution user IDs. Leaving,
member removal, family/account deletion and uninstalling cannot recall copies
already saved or shared outside the app. Members manage those copies themselves.
The SQLite OS-backup exclusion does not apply to these external files. Personal
import validation must also reject this family format rather than stripping its
family scope and treating it as personal data.

#### Supplement compatibility (19 September 2026 implementation; deployment separate)

New clients send `X-LittleDays-Care-Schema: 2` on v2 requests. The snapshot and owner-creation response then include supplement records and `careSchemaVersion: 2`. Missing/unsupported request versions receive the legacy care representation (`careSchemaVersion: 1`), excluding supplements only from that response. This preserves older clients' strict validators: records are not relabelled, deleted or rewritten. Older apps cannot view supplements; update the app to view them. Both representations retain the same authorization and per-record conflict checks.

Snapshot ETags include the negotiated care version, and the response varies on `X-LittleDays-Care-Schema`, so a legacy cached response cannot cause a false 304 for a supplement-capable request. Capability discovery advertises version 2. The new app gates shared supplement writes on the snapshot capability, and checks capabilities before uploading a seed containing supplements. Against an older service, existing recording stays available but shared supplements remain disabled with an explanation; personal offline logging remains available.

Deploy this API before the corresponding app release. No SQL migration is needed: bounded supplement data uses the existing care-record JSON collection. Do not roll the API back to a version that rejects supplements after they have been stored, or downgrade a device containing new local records. Use a forward-compatible fix instead; never delete supplements to make an older validator pass.

### Change set (30 November 2026 implementation, not deployed)

`GET /v2/families/{familyId}/changes?after={cursor}` is a faster transport for
the complete snapshot above, for care schema 2 clients. It is not a second
source of truth.

- **Cursor.** A complete `GET /v2/families/{familyId}/snapshot` response now
  carries the header `X-LittleDays-Changes-Cursor` (1 to 19 decimal digits). It
  is a header, not a body field, because released apps validate the body
  strictly and ignore headers. Each change set returns the next cursor in its
  body. A cursor authorizes nothing and is not bound to an account.
- **Authorization and validator.** Identical to the complete snapshot: same
  lifecycle and family locks, account-deletion, membership and history checks,
  invitation expiry, and the same `ETag` as the care schema 2 snapshot. A
  matching `If-None-Match` returns `304` with no body.
- **Body (`FamilyChangeSet`).** `schemaVersion` 1, `cursor`, `reset`,
  `snapshot`, `deletedEntryIds`, `deletedCareRecordIds`,
  `deletedExtraRecordIds`, `recordCount`, `recordDigest`. `snapshot` is the
  complete snapshot envelope (profile, family, members, invitations, flags,
  revision and so on) whose `entries`, `careRecords` and `extraRecords` list
  only live records changed after the cursor. The deleted lists name records
  tombstoned after the cursor. A record may be delivered again; applying it
  twice is harmless.
- **Proof.** `recordCount` and `recordDigest` describe every live record of
  the family (collection, ID and version; order-independent). The app merges
  the change set into its stored snapshot and uses the result only if both
  match; the merged snapshot then goes through exactly the same validation and
  application as a complete read. Otherwise it reads the complete snapshot.
  This also covers rows removed without a tombstone.
- **Reset.** `reset: true` with a null `snapshot` means "read the complete
  snapshot": more than 256 changed records, more than 2,000 deleted IDs, or a
  cursor ahead of this database (a restore or another environment).
- **Errors.** A missing or malformed `after` is `422 invalid_input`; all other
  codes are the complete snapshot's.
- **Compatibility.** No existing request or response body changed. An app
  that receives `404` or `405` from an API without this route stops asking for
  the rest of the session and keeps using complete reads.

JSON responses are compressed with gzip when the request's `Accept-Encoding`
offers it; a client that does not ask receives the same bytes as before.

### Record and profile operations

```text
{
  operationId: GUID, recordId: string, membershipId: GUID, historyId: GUID,
  kind: "create" | "update" | "delete", collection: "entry" | "care" | "extra",
  baseVersion?: string, entry?: Entry, careRecord?: CareRecord,
  extraRecord?: FamilyExtraRecord, replacesOperationId?: GUID,
  timerCompletion?: "feed" | "sleep",
  observedSleepStartId?: GUID,
  editPolicy?: "last-server-save-wins-v1" | "first-delete-wins-v1"
}
```

Create omits baseVersion; update/delete supplies the last-read record version. Legacy updates/deletes require that exact current version; opt-in collaborative updates and first-delete-wins deletions accept a stale but syntactically valid version. Create/update supplies only the selected collection payload, with its ID exactly matching recordId. Delete supplies no payload. Entry/care source ID spelling/case/trailing spaces are preserved; IDs need not be GUIDs. Extra IDs cannot have surrounding whitespace or control characters. Ordinary deletion tombstones prevent ID reuse. Separate records may overlap in time, including independent active timers.

#### Collaborative record editing and deletion (24 October 2026, not deployed)

Active owners and caregivers may edit any record in their own family's `entry`, `care` or non-singleton `extra` collections. A new client stamps `editPolicy: "last-server-save-wins-v1"` when enqueuing a create or update, only after an authorized snapshot explicitly advertises support. Inside the existing serialized family transaction, that policy permits cross-author saves and ignores a stale update base rowversion. A create for an already-live ID becomes a save to that same record, retaining its original author; a deleted ID remains rejected. The last successfully committed save wins for the **whole record**, not individual fields or device timestamps. A later-synchronized offline save can therefore overwrite an earlier online save. No device-time ordering or automatic field merge is implied.

All active members may also delete those shared records. The owner's clarified rule is **first successful deletion wins**: a new delete carries `editPolicy: "first-delete-wins-v1"`, retains the existing confirmation and accepts an older observed rowversion even if another member has edited the record. The first commit writes the tombstone and deletion actor. A later opted-in delete of that same tombstoned ID returns its own durable successful receipt without changing the first tombstone, actor or family revision. A never-existing ID still receives `412 record_changed`. Tombstones reject all later updates and re-creation of the same ID, including collaborative saves; deletion is final for that ID. Legacy deletes without the explicit policy retain strict current-version checks.

Authorship stays `recordedBy`; the actual saving/deleting member becomes `lastEditedBy`. Active membership, exact membership/history context, payload bounds, immutable extra kind, capacity and single-active-timer gates remain enforced. Replay checks precede mutation: an identical operation returns its original receipt without overwriting a later save; reuse with changed content is rejected. No SQL migration or new infrastructure is needed.

Do not stamp or change the policy on previously queued operations, their replay or reviewed conflict replacements. Missing policy retains the older author/owner update rules, create collision rejection and strict update/delete version checks; older receipt fingerprints remain unchanged because null policy is omitted from serialization. Existing conflict-resolution requests remain bound to their original receipt and reviewed rowversion. Singleton family settings and baby profile remain owner-only; singleton deletion remains invalid. Legacy v1 bottle-only families are unchanged. These individual-record rules do not change account-deletion cleanup or family lifecycle behavior.

New queue entries preserve the policy, ID, baseVersion and payload across refresh/restart. A newer same-scope snapshot does not fail an opted-in save/delete solely for version drift. Missing update targets, missing/false capability, changed account/family/grant/history and active-timer conflicts still stop sending. New creates remain pending until the server decides whether that ID is new, live or tombstoned. An opted-in delete remains pending when a later snapshot omits the target, so the server can acknowledge its already-deleted state; absence alone is not invented acknowledgement. The `collab2` ETag distinguishes this refined protocol from the earlier unreleased strict-delete candidate. UI permissions are separate for editing and deletion. Saving locally remains distinct from server confirmation.

For legacy updates without the policy, owners can edit any record; caregivers ordinarily edit only their original contributions. Any active family member may finish another member's currently active sleep or feed timer. For a legacy cross-member finish, the update must preserve the ID, type, start, note and, for feeds, feed kind. It may add the end timestamp and finalize a bottle amount. The server keeps `recordedBy` and sets `endedBy` and `lastEditedBy` to the finishing account. Unmarked legacy completions still use the usual base-version check.

A cross-member stop always uses that auditable active-to-completed update, including when a sleep has run for less than 60 seconds. It creates a completed sleep entry with its end timestamp and `endedBy`. An explicit discard/delete is a separate confirmed action; the collaborative release allows it for all active members using the explicit first-delete policy. Timer-identity and pending-start follow-up guards remain separate. Older serving APIs still restrict deletion to the original author or owner, so the client does not enable cross-author deletion without the new snapshot capability.

#### Shared sleep buttons

The V2 full and sleep/feed snapshots and the V3 child equivalents advertise `sleepStartId`. It is the operation ID of the most recent committed sleep start for that child. The empty GUID represents a child with no marker yet. A new client records this value as `observedSleepStartId` on a new open sleep. The server acknowledges a late start without changing records or revision if that marker has changed or another sleep is active. Keeping the marker after the sleep ends also protects against a delayed duplicate start.

For a `timerCompletion: "sleep"` update or short-sleep cancellation, the first successful server commit determines the result for that timer. Later completions of an ended or deleted timer return `sleepActionIgnored: true`, with the current revision. The same flag is used for ignored starts. The client uses the authoritative snapshot and drops a superseded optimistic action. Short-sleep cancellation of an active timer is permitted only to the account that started it. Ordinary record edits and feeding retain their existing rules.

DbUp `0016_SleepStartControl.sql` adds one nullable marker per child scope and leaves existing records intact. Apply the migration before releasing the new API, then release the app. Legacy clients can keep using the same endpoints and omit `observedSleepStartId`.

#### Reviewed feed/sleep conflict replacement

When an otherwise authorized feed or sleep update uses a stale `baseVersion`, a replacement-capable API commits a minimal `record-conflict-v2` receipt before returning `412 record_changed`. The receipt is bound to the authenticated account, family, membership, history, exact request fingerprint, stale base version and the then-current rowversion. It contains no note or child-history payload. Retrying that exact operation deterministically returns the same conflict; reusing its ID with different content fails.

After showing both versions, the client may discard its preserved operation, or submit a **new** operation ID with the exact same intended payload, the reviewed current rowversion in `baseVersion`, and the failed operation ID in `replacesOperationId`. A timer finish also repeats its server-issued `timerCompletion` marker. The service reconstructs and hashes the original request from its receipt before applying anything. A missing, cross-account, cross-grant, altered or forged source returns `409 conflict_resolution_unavailable` or `409 conflict_resolution_changed`. If the record changes again, the replacement receives a new `412 record_changed`; refresh and review the new current version instead of silently rebasing.

Reviewed replacements retain the legacy permissions: an owner may edit any record and a caregiver may edit their original record. Any active member may replace only the narrow competing completion of another member's feed timer, with ID/type/start/note and feed kind still identical. A marked sleep completion cannot replace an end already saved by another member. Receipt-bound operations retain their own version checks. New ordinary collaborative edits follow the preceding subsection.

Replacement is deliberately non-optimistic. Until its receipt is accepted and a sufficiently fresh snapshot arrives, lists and charts keep the authoritative family version. A successful snapshot exposes a bounded audit on that entry:

```text
replacement: {
  replacedBy, previousEditedBy?, replacedAt,
  previousEntry: {id,type,start,end?,amount?,feedKind?,noteChanged}
}
```

`previousEntry` contains only the replaced feed/sleep summary; note content is never copied. The current `entry` is the accepted replacement and therefore drives charts. The record screen can show who replaced whose version, when, and the before/current amount or sleep interval. A later ordinary edit clears this direct-replacement marker so it cannot mislabel a subsequently changed value as the original replacement result.

The singleton extras `avatar`, `play-selection` and `reminder-settings` are owner-only for all mutations. An extra's kind cannot change. Editing never changes the original author. An accepted no-op update still advances rowversion. Success returns `{operationId,historyId,revision}`; refresh to obtain the new versions.

Extra kinds are `avatar` (validated JPEG/PNG/HEIC/WebP data URL or null, at most 12 MiB decoded), `play-selection` (included/excluded activity IDs), `play-checkin` (day/activity ID), `reminder` (rule settings and an absolute `onceAt` for one-time rules), and `reminder-settings` (saved form settings or null). Singleton IDs equal their kind. See [the typed extra contract](../src/family/extras.ts) and [server validation](../server/LittleDays.FamilyApi/FamilyExtraValidation.cs) for exact fields and bounds. The avatar is the selected baby image, not the device photo library. Reminder rules are shared, while each device separately enables and schedules notification delivery.

Profile request:

```text
{operationId: GUID, membershipId: GUID, historyId: GUID,
 baseVersion: snapshot.family.profileVersion, profile: {name, birthDate, sex}}
```

All three profile fields are required. Only the owner can update them. Success returns current FamilySummary; refresh the full snapshot. Retry returns the current authorized summary without storing profile content in its receipt.

## Device sessions (2 December 2026 implementation, not deployed)

Status after this heading was written: deployed and switched on in production
on 2 December 2026; see the runbook's device sessions section for evidence.
The heading is kept because other documents link to it.

Microsoft limits the refresh token of an email one-time-passcode sign-in to 24
hours and does not allow that to be configured
([refresh tokens](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens),
read 2 December 2026), so a phone that relied on it had to verify its email
again every day. After one verified Microsoft sign-in the service now issues its
own device session. The owner approved this on 2 December 2026 with two limits:
a device unused for 12 months signs in again, and irreversible operations still
need a recent email verification.

The feature is off unless `DeviceSessions:Enabled` is true. Released apps keep
sending Microsoft tokens and are validated exactly as before; a bearer value is
treated as a device token only when it starts with `lda1.` or `ldc1.`.

**What a device session is and is not.** It identifies a directory account. It
grants no family access: every protected request still performs directory
admission and the SQL account, grant and history checks, so a disabled or
deleted account, a removed member and a closed family are refused as before.

| Route | Credential | Result |
| --- | --- | --- |
| `POST /v1/device-sessions` | Microsoft token (directory-admitted) | `DeviceSessionGrant`. Starts a session. A device token is refused with 403 `verification_required`. |
| `POST /v1/device-sessions/token` | Device credential (`ldc1.`), no body | `DeviceSessionGrant` with a replacement credential and a new access token. |
| `POST /v1/device-sessions/verification` | Microsoft token; body `{ "accessToken": "lda1..." }` | `{ "verifiedFor": 600 }`. Marks that session's email as verified now. 403 `account_mismatch` when the Microsoft token belongs to another account; 409 `device_session_invalid`. |
| `POST /v1/device-sessions/revoke` | Device credential, no body | `{ "ok": true }`. Sign-out; idempotent; any credential the service issued for that session is accepted. |
| `POST /v1/device-sessions/revoke-all` | Access token or Microsoft token; body `{ "keepCurrent": bool }` | `{ "revoked": n }`. Ends the account's other sessions, or all of them. |

`DeviceSessionGrant` is `{ schemaVersion: 1, credential, accessToken,
accessExpiresIn, verifiedFor }`; both durations are seconds.

- **Access token** (`lda1.<session>.<secret>`): sent as the bearer on ordinary
  requests, valid 15 minutes (`AccessMinutes`). The token it replaced keeps
  working until its own expiry, so requests in flight during an exchange succeed.
- **Credential** (`ldc1.<session>.<generation>.<secret>.<tag>`): accepted only
  by the exchange and revoke routes, never as an API credential. Each exchange
  replaces it. The replacement becomes current when the device first presents
  it, so a lost response is repeated with the credential the device still holds.
  Any other credential the service issued for the session has been replaced:
  presenting it means two parties hold copies, and the session ends for both
  (`RevokedReason = reuse`). A forged or unknown credential changes nothing.
- **Storage:** `dbo.DeviceSessions` holds SHA-256 hashes of the credential and
  access tokens, never a usable value. `ReuseKey` authenticates credentials the
  service issued earlier; it cannot create one.
- **Lifetime:** no fixed end. A session expires when it has not been exchanged
  for `InactivityDays` (365). An account holds at most `MaxPerAccount` (10)
  sessions; the least recently used one makes room. Account deletion ends all of
  the account's sessions in the same transaction.
- **Refusals:** an unusable access token is 401 `unauthorized`; an unusable
  credential is 401 `device_session_invalid` (or `unauthorized` when it is not
  one the service issued). A database failure is 503, never 401, because a 401
  makes the phone ask its owner to sign in again.

**Irreversible operations.** These need the session's email to have been
verified within `VerificationMinutes` (10), otherwise 403
`verification_required`: `POST /v1/account/delete`, `POST
/v1/families/{id}/close`, `POST /v1/families/{id}/ownership-transfer`, `POST
/v1/families/{id}/ownership-transfer/{transferId}/accept`. A session is verified when it is
created and when `/verification` succeeds. A Microsoft token is accepted on
these routes as before, because Microsoft issues one only after a verification.

**The app (first build after 0.2.18).** After sign-in it asks for a device
session and from then on uses only that; an API that answers 404 leaves it on
Microsoft tokens. It exchanges the credential one minute before the access
token expires. A 401 for a device access token is followed by one exchange and
one repeat of the request; a refused exchange requires a new sign-in and leaves
no Microsoft token that could start a session silently. Connection failures,
429, 5xx and an unreadable Keychain never end the session. Before an
irreversible action the app opens the email verification when needed, before
anything is saved or sent; cancelling changes nothing.

**Child deletion, changed 3 December 2026.** At the owner's request, `POST
/v3/families/{id}/children/{childId}/delete` no longer needs a recent email
verification; the confirmation dialog is the safeguard. Build 0.2.19 (111)
still asks for the verification before this request, which the service now
accepts either way; later builds do not ask.

## Silent background refresh (8 December 2026 implementation, not deployed)

Lets an iPhone refresh family records, Today, the widget and the Watch while
the app is in the background, when another member changes something. Visible
family-entry alerts stay retired and unchanged.

**Switch.** `Push:BackgroundRefreshEnabled` (off by default) is separate from
`RegistrationEnabled`, `EventCreationEnabled` and `DeliveryEnabled`, which stay
off. Turning it on needs the same project ID, token encryption key, Expo access
token and cohort (`AllowedUserIds` or `AllowAllUsers`) as alerts.
`Push:BackgroundRefreshSeconds` (default 300, 30 to 3600) is the shortest gap
between two silent pushes for one family.

**Capabilities.** `GET /v2/push/capabilities` adds `backgroundRefreshEnabled`
(true only for an account in the cohort) and returns `projectId` when either
alerts or refresh are on. Older apps ignore the new field.

**Registration.** `PUT /v2/push/installations/{id}` accepts
`backgroundRefresh: true` with `enabled: true` and `categories: []`. It is
admitted by the refresh switch alone, needs no notification permission on the
phone, and lasts 7 days (alerts: 24 hours). The reply adds `backgroundRefresh`.
Stored as an enabled installation with category mask 0, a state the API
refused before, so older API versions never send it an alert and the existing
`CK_PushInstallations_CategoryMask` (0 to 7) holds without a migration. Refresh
together with alerts on one phone is refused (422) and would need a schema
change.

**Sending.** After a write transaction commits, every family whose revision (or
a child's revision) changed is queued in memory. The first change after a quiet
gap goes out at once; later changes inside the gap share one trailing push.
When one account made every change in the window, that account's phones are
skipped. At send time the server re-checks the installation, active membership,
live family, undeleted account, current history, project and cohort. The push
has no title, body, sound or badge, `contentAvailable: true`, priority
`normal` (APNs 5), TTL one hour, and data `{ kind: "family-refresh", familyId,
membershipId, historyId, installationId, generation }`; no record content.
`DeviceNotRegistered` disables the installation. Nothing is written to SQL per
change; a restart loses at most one pending signal per family, which only
delays the refresh until the app is opened.

**The app.** With alerts retired, a signed-in family member's iPhone registers
for refresh when the service offers it (renewed when fewer than 6 days remain,
at most once a day) and revokes it otherwise; when the service says it is off,
the app asks again after 6 hours. Android is not registered yet. The task
`my-little-days.family-refresh` is defined at module scope in `index.ts`. It
acts only on a payload that names this phone's current refresh registration,
waits up to 8 seconds for a cold launch to restore the saved family, then runs
the controller's ordinary verified family read within 22 seconds. Queued
writes still wait for the foreground. The widget and Watch update through
their existing record-change publication.

**Seeing whether it works (owner request, 8 December 2026).** Each send
round logs one Information line, counts and fixed error codes only: "Silent
refresh push: N devices, N accepted by the provider, N no longer installed, N
failed". Fifteen minutes later the provider receipts are looked up (once more
if not ready) and logged the same way ("N accepted by Apple"); a
`DeviceNotRegistered` receipt switches the installation off. Tickets are held
in memory like the queue. Whether iOS then woke the app is not visible to the
server: Today shows "Background update HH:MM" beside the ordinary updated time
for a day after a silent push let the phone refresh (time stored in the app's
SQLite key-value store, no family or record data).

**Locked phone (owner decision, 8 December 2026).** The family sign-in records
(Microsoft tokens, identity, sign-out marker, cache guard, device session), the
push registration and the account deletion receipt move from
`WHEN_UNLOCKED_THIS_DEVICE_ONLY` to `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`
(`src/family/keychain.ts`): readable while locked once the phone has been
unlocked after starting, still never synced or restored to another device.
iOS keeps an item's class on update, so each record gets a new item named
`<key>.after-first-unlock`; the earlier item is read only while the new one is
absent, is deleted on each write, and a removal stores a marker so an earlier
item that could not be deleted while locked never returns. Records not
written since are moved, serialized per record, while the app is open. Until
a record has moved it is unreadable while locked, which is reported as an
error, never as signed out. Other Keychain records (AI consent and jobs) are
unchanged. A downgrade to an earlier build would not see moved records and
would ask to sign in again.

## Domain bounds

| Value | Accepted content |
| --- | --- |
| Record ID | Nonblank string, up to 128 characters |
| Profile name | Nonblank string, up to 100 characters |
| Birth date | Empty or valid YYYY-MM-DD, year 1900 or later |
| Note | String, including empty, up to 10,000 characters |
| Timestamp | Valid date/time from year 1900, explicit Z/offset, optional 1–3 millisecond digits; original spelling preserved |
| Feed kind | formula, expressed, breast-left, breast-right, breast-both; bottle amount 0–2000, no estimated direct-feed amount |
| Feed/sleep end | Optional; cannot precede start |
| Running feed | feedRunning:true with no end; regular operations only, not seed |
| Diaper | wet, dirty, mixed |
| Growth | At least one measurement: weight 0.1–200, length 10–250, head 10–100 |
| Milestone | Nonblank title, up to 200 characters |
| Care kind | temperature, bath, wash, oral, nails, supplement |
| Temperature | 25–45; method armpit, ear, forehead, rectal or other |
| Supplements | `supplements`: 1–5 unique values from `vitamin-d`, `probiotics`, `iron`, `multivitamin`, `other`; `otherSupplement`: required nonblank name, at most 100 characters, only with `other` |

Decimal values retain precision without the legacy two-decimal restriction. Unknown/duplicate domain JSON fields and caller-supplied authors fail. The domain parser retains its historical per-collection validation ceiling, but the service now enforces a tighter **10,000 total record IDs per family across collections**, including ordinary tombstones. Aggregate ceilings also limit stored record JSON to 64 MiB (SQL UTF-16 bytes) and serialized snapshots to 32 MiB, with reserved envelope/member space. A seed below its upload-size ceiling can still exceed these aggregate limits. [Server limits](../server/README.md#limits-and-concurrency) document request, membership, operation-ledger and rate limits.

Capacity failures use explicit `409 family_record_limit`, `family_storage_limit`, `family_snapshot_limit` or `family_member_history_limit`; preserve local work for review instead of clearing it or retrying indefinitely. Excessive create/close cycling returns `429 family_creation_limit`. `503 recovery_blocked` means an operator has closed access during recovery verification; do not replace local state. Snapshot ETags are compared only after current account/grant/history authorization, before materializing unchanged record payloads. These changes do not add pagination or weaken conflict checks. See the [security release checklist](SECURITY-REMEDIATION-2026-09-17.md) before deploying to an existing database.

## Shared lifecycle

Full clients use these authenticated v1 routes:

| Route | Purpose |
| --- | --- |
| `GET /v1/me` | User, active family, recipient-scoped pending invitations and deletion status |
| `POST /v1/families/{familyId}/invitations` | Owner creates/replaces email invitation |
| `POST /v1/invitations/{invitationId}/accept` or `/decline` | Verified recipient accepts/declines |
| `POST /v1/families/{familyId}/invitations/{invitationId}/revoke` | Owner revokes pending invitation |
| `POST /v1/families/{familyId}/members/{userId}/remove` | Owner ends the specified grant |
| `POST /v1/families/{familyId}/leave` | Caregiver leaves, retaining contributions |
| `POST /v1/families/{familyId}/ownership-transfer` | Owner nominates an active member |
| `POST /v1/families/{familyId}/ownership-transfer/{transferId}/accept` or `/cancel` | Nominee accepts/owner cancels |
| `POST /v1/families/{familyId}/close` | Sole owner closes and schedules purge |
| `POST /v1/account/delete` | Durable account deletion with device secret receipt |

A returning client with a recognized account and a matching full family cache verifies access through the protected family snapshot. A matching conditional response also verifies access. The client uses `/v1/me` for account discovery, explicit account refresh, lifecycle confirmation and recovery when the grant or history changes. Its optional `X-LittleDays-Identity-Reason` header labels the existing timing log.

For a signed-in account with confirmed absence of a family, opening Family Sharing or manually refreshing checks invitations immediately. While the app is active, the inbox is checked every 30 seconds on Family Sharing and every 10 minutes elsewhere. Active family members keep their 30-second family data refresh.

Grant-scoped mutations carry operationId/membershipId/historyId. Removal also carries targetMembershipId. Accept/decline have no prior grant and take an operation ID. Invitation creation adds email; nomination adds userId. See [Contracts.cs](../server/LittleDays.FamilyApi/Contracts.cs) for exact DTOs. Invitations last 30 days and appear in the app; there is no email dispatch, share-token URL or baby-data preview before acceptance.

The total active-member limit defaults to six (one admin plus five others) and caps older larger configuration values at six. Active non-admin members and distinct live pending invitations reserve the five other places; an invitation for an already active member cannot reserve another place. Replacing an existing live invitation adds no place. Decline, revocation, expiry or departure releases capacity. New creation/invitation/acceptance checks run inside the serialized transaction; existing over-limit members/history are not deleted. Ownership transfer retains the same family, records and original authors, and ordinary departure/removal retains accepted contributions.

`POST /v1/account-deletion-status` is intentionally unauthenticated; `{deletionId,receiptSecret}` returns only deletion ID/status/request time for a matching secret. Account deletion uses `{operationId,receiptSecret}` and cannot delete an account that still owns an open family. Pending deletion also makes a related notification ineligible.

**26 October 2026 retention change — staged, not deployed:** deleting an account
must not remove shared records from remaining family members. Both legacy feeds
and full-family records retain their IDs, current content and deletion state.
Only attribution to the deleted account is replaced by the empty GUID for
required author/editor fields and optional conflict participants; `endedBy` is
cleared. Other members' attribution, current content and bounded conflict
summaries remain unchanged. The transaction advances each affected open family's
revision so authorized clients can refresh. Deletion markers remain stored: an
account purge cannot make a deleted ID available for create/update again.

Account access revocation, metadata/invitation/device cleanup, AI diagnostic
cleanup, directory deletion/status receipts and ownership prerequisites remain.
Closing a family is still a separate whole-family purge. No schema migration or
request/receipt rewrite is introduced. Deploy and update deletion disclosures
together; old public app copy describes the prior creator/last-editor purge and
must not be mistaken for this new retention policy.

## Compatibility and errors

Migration preserves legacy families as schema 1. V2 snapshot/record/profile calls reject them with `409 family_schema_unsupported`; legacy bottle/profile writes similarly reject full families. Full clients must not silently convert/project legacy snapshots. V1 lifecycle operations support either schema.

Shared extras require DbUp migration `0003_FamilySharedExtras.sql` before the compatible API and mobile update. It expands existing record constraints without replacing history. Optional extras fields preserve existing seed/operation fingerprints; current mobile activation requires extras capability and never silently drops personal extras to join an older service.

Durable timer-finish attribution requires additive DbUp migration `0007_TimerEndAttribution.sql` before the compatible API. It adds nullable `FamilyRecords.TimerEndedBy` and its filtered lookup index without rewriting existing records; pre-migration completed timers therefore remain unattributed. Deploy in the order migration, compatible API, then client. Do not down-migrate the column to roll back an app or API issue.

Durable operation IDs bind the account and request fingerprint. Record/profile requests bind current history and membership. Rejoining creates a new grant; old queued work cannot apply. Restored histories invalidate old operations. Retry lost responses with the same durable operation; review conflicts before issuing replacements.

Errors return `{code}` without private payloads or raw exceptions. Relevant codes: unauthorized; forbidden/record_forbidden/membership_revoked/identity_not_supported; operation_reused/already_in_family/membership_changed/history_changed/family_schema_unsupported; account_deleted/invitation_unavailable; record_changed/profile_changed; invalid_input/running_timers; rate_limited; identity_unavailable/service_unavailable. Static admission uses pilot_not_admitted. Access revocation and leaving remain possible at the ordinary write cap.
