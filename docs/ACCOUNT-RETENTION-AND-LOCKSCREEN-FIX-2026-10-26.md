# Shared-record retention and Lock Screen widget — 26 October 2026

Status: implemented and verified locally. **Not deployed, committed/pushed, or
uploaded to TestFlight in this task.** No production records or cloud settings
were changed. TestFlight build 0.2.6 (81) does not contain these new fixes.

## Account deletion

The owner confirmed: “deleting an account shall not remove the records for that
user for other users.” This resolves the account-deletion product decision that
held the family-collaboration deployment; it is no longer an unanswered choice.

`DeletionProcessor` now retains shared `Feeds` and `FamilyRecords` when an
account is deleted. It preserves current record content, IDs and deletion
tombstones. Matching author/editor and conflict-participant attribution is
replaced with the non-account empty GUID; matching timer-ended attribution is
cleared. Other members’ attribution is unchanged. This does not claim that
free-text record content is anonymized: family notes/content remain shared.

Existing access revocation, membership/notification cleanup, account-owned
operation-receipt cleanup, AI-diagnostic cleanup, directory deletion and durable
deletion status remain. Family revisions advance so remaining members receive
the updated metadata. Whole-family closure still deletes that family’s content;
it is a different operation. No migration or request-schema change was added.

Keeping tombstones is essential for the agreed first-successful-deletion-wins
rule: neither account cleanup nor a delayed create/update may restore a deleted
record ID. Last successful server save still wins for live shared records.

The app’s account-deletion confirmation now states that shared records remain.
Localized copy keeps the permanent-deletion consequence explicit. Collaboration
help uses the new rule only when the API advertises collaborative editing; old
API/demo behavior is not relabeled as collaborative.

## Lock Screen widget

The accessory view was marked `.privacySensitive()` as a whole. That causes iOS
privacy redaction to replace text with grey bars, matching the reported image;
it is distinct from the app’s missing-snapshot message. The accessory no longer
has that blanket flag. Home Screen private totals keep their existing flag.
There is no `.unredacted()` override. Authorization, protected snapshot storage,
expiry, clearing and deep links are unchanged.

The accessory contains elapsed counters, not family names or record text.
Default value text increases from 17 to 22 points, labels from 12 to 14 points,
and icons from 13 to 16 points. Labels can wrap to two lines; capped scaling
keeps the two rows within the system’s rectangular accessory bounds.

Lock Screen widget dimensions are controlled by WidgetKit. They cannot be
freely resized by dragging. The iPhone 11 rectangular accessory is 160 × 72
points. Larger Home Screen widget families are a separate placement.

References: [Apple widget HIG](https://developer.apple.com/design/human-interface-guidelines/widgets),
[accessory widgets](https://developer.apple.com/documentation/widgetkit/creating-accessory-widgets-and-watch-complications),
[`privacySensitive`](https://developer.apple.com/documentation/swiftui/view/privacysensitive(_:)).

## Verification

All database tests used a disposable local Docker SQL Server; no production
family/account was used. The helper creates its own network/database container
and removes both after completion. It never prints its generated credential.
The server checkout is mounted read-only; build artifacts are in a task-owned
temporary directory. SDK: .NET 10.0.401; existing xUnit/VSTest projects.

| Requirement | Evidence |
| --- | --- |
| “deleting an account shall not remove the records for that user for other users” | `AccountDeletionPreservesSharedRecordsAndAnonymizesOnlyTheDeletedAccount`; `RemainingMembersCanReadAndEditRetainedRecordsButCannotResurrectDeletedIds`; `AccountDeletionImmediatelyDisablesRetainsContributionsAndWaitsForDirectoryConfirmation`; `DeletingLastEditorRetainsAnotherMembersOriginalRecordAndItsCurrentContent` |
| “the new lock widget it is showing blank data” | `Lock Screen elapsed counters stay visible while Home Screen totals remain private`; native SwiftUI privacy-redaction reproduction and corrected rendering |

Commands from the repository root:

```sh
node work/account-retention-widget-20261026/test-sql.cjs
RETENTION_TEST_SCOPE=all node work/account-retention-widget-20261026/test-sql.cjs
npm run verify
node --test plugins/tests/today-widget.test.cjs tests/widget-link.mjs
WIDGET_PREVIEW_SOURCE=/Users/chao/Documents/Codex/2026-09-21/ch/my-little-days node work/account-retention-widget-20261026/native-layout.cjs
```

The focused helper runs:

```sh
dotnet test server/LittleDays.FamilyApi.Tests/LittleDays.FamilyApi.Tests.csproj --configuration Release --artifacts-path /out/artifacts --filter 'FullyQualifiedName~FullHistoryDeletionSqlTests|FullyQualifiedName~LifecycleSqlTests|FullyQualifiedName~OperationsCleanupSqlTests|FullyQualifiedName~CollaborativeRecordsSqlTests' --logger trx --results-directory /out/results
```

The full helper runs, in sequence, against disposable SQL:

```sh
dotnet test server/LittleDays.slnx --configuration Release --artifacts-path /out/artifacts --logger trx --results-directory /out/results
dotnet build server/LittleDays.slnx --configuration Release --artifacts-path /out/artifacts --no-incremental
dotnet test server/LittleDays.slnx --configuration Release --artifacts-path /out/artifacts --no-build --list-tests
```

Results:

- Focused SQL: **Passed: 32, Failed: 0, Skipped: 0**.
- Whole backend: API **845**, migrator **157**; **Passed: 1002, Failed: 0,
  Skipped: 0**. Non-incremental build: zero warnings/errors; test discovery
  includes the new retention regressions.
- App `npm run verify`: typecheck successful; **Passed: 1191, Failed: 0,
  Skipped: 0** across its suites. Separate widget/deep-link checks: **9 passed**.
  After the final translated permanent-deletion wording adjustment,
  `npm run typecheck`, `node --import tsx --test src/locales.test.ts` and
  `npm run test:family-ui` passed again (5 locale + 57 family UI checks).
- Native SwiftUI preview compiles the production widget view/model, using
  synthetic data only. It covers English/Chinese, light/dark, XXXL/AX3 text,
  German/Hindi/Thai and privacy-redaction behavior within fixed bounds. The
  corrected cases use no privacy override: the same `.privacy` environment
  masks the before case, leaves the corrected counters visible, and a separate
  `.placeholder` case still masks text as expected.

An initial test fixture violated the existing collection/conflict constraint;
the fixture was corrected, not the constraint. An existing UI check caught the
omitted word “permanent” in the revised confirmation; the warning was restored,
not the assertion removed. Final results above are the successful reruns.

Receipts and preview: `work/account-retention-widget-20261026/`, including
`sql-full-verification.json`, `sql-full-tests.log`, `solution-build.log`,
`test-discovery.log`, `mobile-verify.log` and `lock-screen-layouts.png`.

## Still pending for release

1. Publish/freeze the scoped backend and app changes through the GitHub plugin,
   run exact-revision CI, and carry out a separately authorized deployment.
   Existing environment, identity, SQL and release gates still apply.
2. Coordinate account-deletion wording in the app and public privacy/support
   pages with backend activation. The current public/source pages still describe
   the running old deletion behavior; no public page was changed by this task.
   Older installed app confirmations also need consideration during rollout.
3. Build and upload a new local iOS release through the established Apple path;
   these changes are not in installed build 81. Do not replace public review or
   publish a production release implicitly.
4. Physical iPhone acceptance: the connected iPhone 11 was unavailable. The
   simulator preview verifies layout/redaction, not a real locked WidgetKit
   host. Verify locked/unlocked text, snapshot refresh/deep links, both
   appearances, large text and VoiceOver. Two-device family collaboration and
   deletion acceptance also remains outstanding; use dedicated test data.

No paid EAS build, Azure resource, database migration, new secret, provider
setting, or production data mutation was required or performed.
