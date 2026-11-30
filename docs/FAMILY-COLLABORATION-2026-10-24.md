# Collaborative family records — 24 October 2026

**26 October update:** the owner has now chosen to retain shared records when
an account is deleted. The local retention fix also keeps deletion markers;
the account-deletion choice is no longer pending. New app help is capability-aware
and the deletion confirmation describes retained family records. Neither this
backend revision nor the widget fix is deployed/uploaded yet. Historical build
80 checkpoints below are unchanged; see [current verification and remaining
release work](ACCOUNT-RETENTION-AND-LOCKSCREEN-FIX-2026-10-26.md).

Implemented and release preparation is in progress. The backend is published but
not deployed; build 0.2.5 (80) is being prepared for the clarified conflict policy.
Earlier build79 is Apple-valid but predates this refinement. No change to the
existing Apple review submission has been made. See the release checkpoint below;
do not interpret a successful build as deployment or TestFlight availability.

## Behavior

- Every active family member can edit another member's shared feeding, sleep, diaper, growth, milestone and care records, reminder rules and play check-ins.
- The last **successful server save** wins for the whole record. Device clocks do not decide the winner. A later-synchronized offline edit can overwrite an earlier online save.
- Every active member can delete those shared records. Existing confirmation remains. The first successful deletion wins even from a stale observed version; later deletions acknowledge without changing its tombstone. Deleted IDs cannot be restored by an update or reused by create.
- Original authorship is retained. The server assigns the saving member as the last editor.
- Baby profile, avatar, play selection, saved reminder-form settings and family administration remain owner-only. Membership revocation, history/grant checks, durable idempotency and active-timer guards remain enforced.

## Compatibility

The API advertises `collaborativeEditingEnabled: true` in capabilities and full snapshots, including the ETag. An updated app opts new ordinary creates/updates into `editPolicy: "last-server-save-wins-v1"` and deletes into `editPolicy: "first-delete-wins-v1"` only after seeing explicit support. Old request bytes, queues, replay fingerprints and reviewed replacements are never upgraded automatically. Unmarked updates/deletes retain strict compatibility. V1 bottle-only families are unchanged.

There is no schema migration, new service, secret or paid build dependency. Backend support must be released before enabling the updated app; existing deployment/build procedures remain applicable. This document is not deployment evidence. The detailed behavior is in [the API contract](FAMILY-API-CONTRACT.md#collaborative-record-editing-and-deletion-24-october-2026-not-deployed).

## Initial verification (build79; strict-delete behavior superseded below)

| Requirement | Concrete evidence |
| --- | --- |
| “all users within a family to collaborate on editing records” | `active collaborators can edit and delete another author's shared records only with advertised capability`; `collaborative care and extra edits carry the same explicit last-save policy`; controller test `collaborator hook persists an offline cross-author update and syncs the last save before allowing deletion` passed. |
| “last edit win” | Controller test above asserts a stale offline edit synchronizes unchanged and becomes the visible saved record. `collaborative offline updates keep immutable payloads through newer snapshots and restart` and `accepted collaboration receipts do not overwrite a later authoritative edit` passed. Real SQL tests `LastServerSaveWinsAcrossAuthorsAndReplaysNeverUndoLaterSaves` and `ConcurrentCollaborativeSavesBothSucceedAndHigherReceiptRevisionDeterminesTheWinner` subsequently passed in the exact-revision disposable-SQL CI run listed below, with no skipped SQL tests. |
| “also allow collaborator to delete records” | Controller test above saves and then deletes a different author's record. `collaborator deletion remains version-protected and never opts into stale overwrites`, `SharedDeletesRemainVersionedAndHaveNoLastSavePolicy`, and the care/reminder/calendar/list permission tests passed. Real SQL test `CollaboratorsDeleteOtherAuthorsRecordsButStaleDeleteCannotEraseNewerEdit` subsequently passed in the exact-revision CI run below. |
| Compatibility and access boundaries | `LegacyOperationSerializationOmitsNewPolicyToPreserveReceiptFingerprints`, `OwnerOnlySingletonsNeverAcceptCollaborativePolicy`, `new capability never upgrades legacy queued requests or owner-only singleton writes`, `collaborative requests stay isolated from a changed family membership or history`, and `deleted records and lost collaboration capability stop queued updates without resurrection` passed. |

Initial local verification: `npm run verify` passed 1,181 tests; a later focused
suite passed 14 collaboration cases. The local .NET container compile had zero
warnings/errors, with 725 passing tests and 191 explicitly skipped SQL cases.
Those skips were not accepted as release evidence: the later disposable-SQL CI
run executed the full backend suite successfully, as recorded below.

An isolated web export with family/Entra public configuration blank succeeded. The full browser regression passed on retry, including Chinese/English, narrow/dark layout and retained history. Its first attempt hit a moving-layout assertion in the unchanged milk-amount editor; no milk-editor fix is claimed. Final typecheck, 14 focused collaboration tests and `git diff --check` passed. Native iPhone testing is not verified: the connected iPhone 11 was reported unavailable. Tests used synthetic local records, not real family data.

## Before release

1. Preserve the exact-revision disposable-SQL CI receipt below, including all five collaboration SQL tests. Never point these fixtures at production.
2. Test two physical devices: cross-author edits/deletes, simultaneous saves, offline replay after a newer online save, active timers, logout/removal and reconnection. Browser/controller results are not native SQLite/Watch acceptance.
3. Review the existing account-deletion cleanup rule before release: it removes records authored **or last edited** by the deleting account. Broader collaboration makes that pre-existing consequence more significant. This task intentionally did not change account-deletion semantics.
   Confirmed lifecycle boundary: `DeletionWorker` physically removes matching `FamilyRecords`, including tombstones. Therefore the ordinary-record tests do not prove deleted-ID preservation after account purge. Resolve the account-cleanup/retained-deletion-marker contract before claiming first-delete permanence across that lifecycle; no cleanup change is authorized or implemented here.
4. Public-rollout copy follow-up: the expanded member list still renders the legacy `sharingDescription` (“Members … edit or delete their own”). The new buttons/queue/API permissions are tested, but that help text needs capability-aware wording before a broad public rollout. It was not changed in frozen build80; do not claim whole-app copy acceptance from the protocol tests.

Build 0.2.5 (78) already submitted to Apple remains unchanged.

## Release preparation checkpoint — 24 October 2026

- Published through the GitHub connector on `feature/family-invitations`:
  runtime commit `0f537a60c2f09b778b8d1334d0d8b30f969a93df`, then test-only
  correction `0a13eb09c0c51a192b0b8cf384acd6a32e58e207`. The correction updates
  an obsolete timer test that expected cross-member deletion to be forbidden;
  it now verifies stale-version rejection and a successful current-version
  collaborator deletion. API runtime blobs are identical between these commits.
- [CI run 40035768311](https://github.com/github4me/my-little-days/actions/runs/40035768311),
  API/SQL job `120694711410`: **831 API tests and 157 migrator tests passed,
  zero failures or skips**, using its disposable SQL Server. All five new SQL
  collaboration tests executed. The separate browser job initially failed an
  existing demo milk-amount input assertion, then passed on retry without any
  additional code changes. Attempt 2 is **successful**, including browser job
  `120697354576`; the API/SQL result is carried into job `120697356058`.
- Frozen phone tree `2d5ea1bc48425ee02ad3e6996537488379befd53` contains 541
  files / 25 scoped changes from build78. Its `npm run verify` passed **1,184
  tests**, no failures/skips. Fresh isolated browser checks passed 72 component
  cases, four app cases, five privacy-link cases and the full navigation/history
  regression, with production access disabled. Watch and widget model suites
  passed 35 and 10 cases respectively. This is not physical-device acceptance.
- Built **0.2.5 (79)** locally, with Phone/Watch/widget App Store signatures and
  all 12 locales verified. Production API/Entra IDs, demo-off, OTA-off,
  collaboration policy/permission guards and the prior AI recovery guards were
  verified in the signed bundle. Recompilation of the reviewed Release JS
  reproduced the signed Hermes bytecode exactly. All three target dSYM UUIDs
  match the archive and IPA. IPA SHA256:
  `acfd2ee8d270770c37c777fae693d8011dbee64d764876da586fcad8025f9d34`.
- Build-owned temporary signing keychain/profiles and three temporary p12 copies
  were removed after signature verification. Existing managed signing
  credentials were not changed. The IPA, archive, frozen source and dSYMs remain.
- Production dispatch is **held for the owner's account-deletion policy choice**.
  The existing cleanup deletes records created **or last edited** by the deleting
  account, including another member's original record. Leave/removal retains
  contributions. Neither policy has been silently changed. Until server
  capability is deployed, the updated client does not enable broader editing.

Apple validation succeeded with no errors at 22:57:04 UTC. The exact inspected
IPA uploaded successfully at **22:59:46 UTC**, delivery
`d9a2c526-1052-4869-9db8-d554ece16320`. First processing readback at 22:59:58
did not yet list build79; upload success is not TestFlight availability. Never
upload again merely because processing has not finished. Production deployment
remains held. Receipts are retained in
`work/family-collaboration-release-20261024/` and `artifacts/`.

Latest handoff check **23:03:48 UTC**: delivery is still `PROCESSING` with no
errors/warnings, and build79 is not listed for beta access yet. Existing internal
group attachment has not run. Apple review is still build78,
`WAITING_FOR_REVIEW` / `AFTER_APPROVAL`. The physical iPhone11 is still unavailable.
No production deployment was dispatched; await the owner's account-deletion
choice. On resume, recheck processing (do not reupload), confirm `VALID`, then
attach only the existing internal groups before claiming TestFlight availability.

## Clarification: last save / first deletion wins

User: “any member can freely update or delete records of each others. adding or
updating use last write wins, and first deletion wins”. This changes individual
record conflict handling, not account deletion or family administration.

- Backend `86841a7c5909cbe06d538907bc95f3a6ccdfe36d` is published, not deployed.
  CI [40038797327](https://github.com/github4me/my-little-days/actions/runs/40038797327),
  API/SQL job120704684527 passed **844 API + 157 migrator tests**, no failures or
  skips. All 11 collaboration SQL methods executed. Browser job120704684242
  also passed; the full workflow is green.
- Frozen phone tree `5fb1cea544c5eca7a47f2203116b491fcd0ba86a` passed **1,187
  checks**, no failures/skips; 17 focused state tests and 199 controller tests
  passed. Candidate 0.2.5 (80) completed local archive/signature/source/dSYM
  checks and Apple validation. Upload succeeded 23:35:00 UTC; Apple processing
  is still pending at the 23:35:51 readback. No tester availability claimed yet.
- New adds/updates carry the last-save policy. A live-ID create updates that
  record, preserving original authorship. New deletes carry first-delete policy:
  stale versions do not block them; repeated deletes receive a durable no-op
  receipt. First tombstone/editor/version/revision is preserved and every later
  create/update is rejected. Legacy queue bytes remain unchanged.

| Requirement | Exact passing evidence |
| --- | --- |
| “any member can freely update or delete records of each others” | `SharedCareAndExtrasCanBeEditedAndDeletedByAnotherMember`; `active collaborators can edit and delete another author's shared records only with advertised capability`. |
| “adding or updating use last write wins” | `CollaborativeCreatesAndUpdatesUseLastServerSaveWithoutChangingOriginalAuthor`; `ConcurrentCollaborativeCreatesBothSucceedAndLastReceiptWins`; `ConcurrentCollaborativeSavesBothSucceedAndHigherReceiptRevisionDeterminesTheWinner`. |
| “first deletion wins” | `FirstDeleteWinsDespiteNewerEditAndLaterDeletesNeverChangeItsTombstone`; `ConcurrentFirstDeletesAreAcknowledgedOnlyOneChangesTheFamilyRevision`; `ConcurrentDeleteAndSaveCannotRestoreADeletedRecord`. |
| Durable offline behavior and access boundaries | `first-delete requests survive newer edits and missing targets until the server acknowledges them`; `capability refresh never changes legacy queued creates or deletions into new policies`; `FirstDeleteReceiptsCannotBypassReplayHistoryOrMembershipChecks`. |

Build79 completed Apple processing and became internal-testable in the existing
two groups by the 23:15 UTC readback. It does **not** include this clarification.
Review build78 is unchanged. Account-deletion choice and physical-device
acceptance remain separate outstanding items.

Build80 release evidence: IPA SHA256
`d9c57d31eedc003f25fa7c8b7aaaaaae66b2fd90abc2143f7395334bb5bbcafb`, delivery
`1fb2d357-b2b1-4770-a95e-5d249e8ed111`. Signed Hermes reproduces the reviewed
Release JS exactly, including first-delete/last-save and AI recovery guards;
Phone/Watch/widget profiles, signatures, 12 locales, runtime/production IDs,
OTA-off/demo-off and symbols passed. Fresh isolated browser regression and
Watch/widget model suites passed. Temporary build credentials removed; managed
credentials unchanged. Existing public review still selects build78. No
production deployment or destructive real-family test occurred. Receipts:
`work/family-collaboration-delete-wins-release-20261024/`.
