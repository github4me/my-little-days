# App Store review — 0.2.6 (82), 26 October 2026

Status: **submitted, WAITING_FOR_REVIEW**, independently read back at
10:25:46 UTC / 21:25:46 Melbourne. This is not approval or public availability.

## Frozen candidate

- ASC app `6809826484`, Apple team `A9974KXQ4G`.
- Version `0.2.6`, build `82`, build ID
  `20c8de00-bf27-4149-961a-85ab8f3ee58a`.
- Source tree `6a8229132782989c075c7ac4a4495a50c848663b`.
- IPA SHA256
  `ea11a0e61ecc682011958a315749d115af84524f6fb1359a2dbb10a9f7717f87`.
- Store version draft `1f75d745-3dc7-4b1a-90bb-b2ae2bf83295`.
- Existing release policy `AFTER_APPROVAL` retained.
- Review submission `6361f1e3-e0d0-4153-b9ec-a5b55f9a947c`, submitted at
  `2026-10-26T10:25:37.617Z`.

Both the version and its parent review submission are WAITING_FOR_REVIEW.
There is exactly one version item, linked to this draft and build 82. The item
itself remains READY_FOR_REVIEW; the submitted parent state, not that child
label alone, confirms submission. Public 0.2.5 (78) remains unchanged pending
Apple's review. Existing AFTER_APPROVAL policy means automatic release after
approval; it was not changed by this task.

This is the already uploaded and processed TestFlight candidate described in
[the widget release evidence](WIDGET-FIXES-TESTFLIGHT-2026-10-26.md): Lock Screen
feeding/sleep elapsed counters, corrected accessory redaction, medium Home
Screen sleep elapsed time, and larger Home Screen elapsed text. No rebuild or
new upload was needed for App Review.

Fresh preflight verified the exact IPA hash, three signed target versions,
production configuration, OTA off, signed Hermes/source parity, feature guards,
dSYM archive hash and target parity, and live Apple VALID/APP_STORE_ELIGIBLE
state. Existing public 0.2.5 (78) and both internal TestFlight groups were intact.
The draft retains the previous en-AU listing, 12 COMPLETE screenshots in their
original order, and existing private reviewer contact fields. Only What's New,
review notes, build selection and this version's review submission are in scope.
No privacy accuracy attestation, commerce change or new agreement acceptance is
performed. Review notes continue to disclose the existing AI-diagnostics
retention wording discrepancy rather than claim it is resolved.

## Backend compatibility decision

The owner requested backend deployment only if compatible. Pending shared-record
retention does not change request/database schemas, but build 82 still explicitly
confirms that deleting an account deletes records created or last edited by that
account. The pending worker instead preserves those records and tombstones.
The matching revised app confirmation/help and public deletion wording are not
included in build 82 or published. Therefore backend activation is **held** for
a coordinated lifecycle/copy release; it is not declared compatible merely
because the wire format is unchanged. This is a rollout gap, not an unresolved
choice about retaining records: the owner has already chosen retention.

Do not activate collaboration alone with the old cleanup worker: account deletion
could remove tombstones or records edited by a collaborator. Build 82's
collaborative behavior remains guarded by the server capability, so the widget
release does not require that backend activation.

Fresh GitHub workflow history still shows deployment #32, run `39144141365`,
as the latest API/database deployment. No new workflow, Azure setting, SQL
migration/data operation, public-page update or GitHub commit/push was made in
this task. A single live `/health/live` read returned HTTP 200 at
10:22:49 UTC; this is liveness, not signed-in SQL readiness or runtime-SHA proof.

## Focused backend verification

Following `dotnet-test:run-tests`, used the repository helper and existing
.NET 10.0.401 / xUnit / VSTest configuration, with disposable local SQL only:

```sh
node work/account-retention-widget-20261026/test-sql.cjs
```

Its test command is:

```sh
dotnet test server/LittleDays.FamilyApi.Tests/LittleDays.FamilyApi.Tests.csproj --configuration Release --artifacts-path /out/artifacts --filter 'FullyQualifiedName~FullHistoryDeletionSqlTests|FullyQualifiedName~LifecycleSqlTests|FullyQualifiedName~OperationsCleanupSqlTests|FullyQualifiedName~CollaborativeRecordsSqlTests' --logger trx --results-directory /out/results
```

Result: **Passed: 32, Failed: 0, Skipped: 0**. Non-incremental solution build
has zero warnings/errors; discovery includes the new retention tests. Only this
helper's disposable SQL container/network were removed; test reports remain.
These are local compatibility checks, not frozen-revision deployment CI or
physical multi-user acceptance.

## Operational receipts and remaining acceptance

Guarded Apple operations and redacted receipts are in
`work/widget-review-20261026/`; no keys, JWTs, private contact values or family
payloads are written there. The candidate's prior 1,192 app, 16 bridge and 35
Watch test passes remain recorded with its frozen release source; this task
does not claim those suites were rerun.

Real locked WidgetKit refresh, lock/unlock behavior and VoiceOver still require
physical-device acceptance. Synthetic native layouts are not that acceptance.
No data-bearing app was uninstalled to bypass the prior device install conflict.
