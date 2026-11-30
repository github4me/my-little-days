# Replace App Review89 with90 — 29October2026

The owner explicitly requested: “revoke current and submit latest”. Fresh reads
at03:10UTC /14:10Melbourne confirm0.2.9(89) WAITING_FOR_REVIEW and90
VALID/IN_BETA_TESTING. This authorizes withdrawing that exact89 submission and
resubmitting90, not changing the published app, backend or unrelated submissions.

## Exact target and immutable build

- ASC app6809826484 / com.littledays.babylog, Apple teamA9974KXQ4G;
  existing Expo production projecta5210f78-8729-46d4-82a4-7d1d40d30ac6.
- Existing0.2.9 version: `b55cdf56-8504-4845-86c2-3183e44911b7`.
- Withdraw submission: `7be59a26-b145-4be8-9a1b-9124f1b09b14`.
- Old89 build: `dad85812-0b49-4aaf-98e0-673f9168b307`.
- Latest90 build: `b9649873-89b2-499b-9bfc-f3e1f3591fa9`.
- Frozen90 tree: `34c11bec6574ceb9aae96e634b2c97ec224e7b8f`,541 files;
  IPA SHA256`b83035fac024db28dd29c8f672d5b62a213463928d455a4ef5019f9db9a20073`.
- Preserve public0.2.8(87), version`504d94b6-4568-4e3a-afe0-fb918870cdab`,
  build`cfea1973-24cb-4043-abb3-a8c069d5ef1d`, and AFTER_APPROVAL release policy.

## Scoped operator and verification

Local helper: `work/today-refresh-review90-20261029/operator.cjs`. Commands:

1. `preflight`: verify90 is the latest eligible/VALID/unexpired build, immutable
   source/IPA/dSYM/test/Hermes receipts, then save the exact listing/screenshots/
   private-contact hash/public/old-submission baseline. Require the sole active
   submission to be the89 ID above, still WAITING_FOR_REVIEW, for this version.
2. `cancel --apply`: PATCH that reviewSubmission with attributes.canceled=true.
   Record intent before writing; after an ambiguous response inspect the same
   ID rather than blindly sending another cancellation or creating a new item.
3. `status`: wait for old submission COMPLETE and its sole item REMOVED, plus
   version DEVELOPER_REJECTED/editable. CANCELING is not completion. No historical
   submission/item deletion or legacy submission-deletion endpoint is needed.
4. `metadata --apply`: update only en-AU whatsNew and private review notes;
   retain all other listing fields,12 complete screenshots, contacts, access
   requirements, release policy and existing truthful diagnostics disclosure.
5. `select --apply`: PATCH the existing0.2.9 version's build relationship from
   exact89 to exact90, then read back that ID and unchanged published version.
6. `draft --apply`: create a new IOS reviewSubmission and exactly one item for
   this version. Preserve durable IDs; reject adoption of an unowned draft.
7. `submit --apply`: PATCH the owned new submission's submitted field to true.
   Confirm fresh WAITING_FOR_REVIEW/IN_REVIEW with90 selected and old item REMOVED.

Review notes include Today pull-to-refresh and retained widget changes, preserve
the existing diagnostics/public-wording discrepancy and do not claim physical
WidgetKit or refresh-gesture acceptance. Only What's New/notes and build/review
relationships change; no privacy dashboard, commerce, API, credentials, code,
TestFlight group or GitHub mutation is needed.90 already passed1,199 application
checks,35 Watch/21 widget-bridge tests and signed archive inspections; those
are not a claim of physical-device gesture acceptance.

Apple references: [modify submission](https://developer.apple.com/documentation/appstoreconnectapi/patch-v1-reviewsubmissions-_id_),
[withdrawal behavior](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/remove-a-submission-from-review),
[build relationship](https://developer.apple.com/documentation/appstoreconnectapi/appstoreversionupdaterequest/data-data.dictionary/relationships-data.dictionary).

At03:15UTC preflight is running; no cancellation or other Apple write has
occurred. The initial latest-build check incorrectly treated intentional
limit=1 pagination as an error; only that top-result read was corrected, with
full-list pagination guards and all mutation/integrity checks retained.

At03:16:13UTC /14:16:13Melbourne, preflight passed:90 is latest and eligible,
12 screenshots are COMPLETE,89 remains the sole WAITING_FOR_REVIEW submission,
and the frozen source/artifact/test/configuration checks pass. At03:18:14UTC /
14:18:14Melbourne, cancellation was accepted: version DEVELOPER_REJECTED,
old submission CANCELING, old item still READY_FOR_REVIEW,89 still selected.
The public87 snapshot and all unrelated listing/review fields remain unchanged.
Wait for COMPLETE + REMOVED before metadata/build/new-review mutations; do not
repeat cancellation. Durable intent and response are retained in the work folder.

At03:18:33UTC /14:18:33Melbourne, the old submission is COMPLETE with its sole
item REMOVED and no active review submission. Only en-AU What's New and review
notes were updated and read back, with screenshots/private contact fields
preserved. At03:19:52UTC /14:19:52Melbourne, the existing0.2.9 version now selects
exact90 (`b9649873-89b2-499b-9bfc-f3e1f3591fa9`) and is PREPARE_FOR_SUBMISSION.
AFTER_APPROVAL and the published87 snapshot remain unchanged. Creation/submission
of the new review remains pending at this checkpoint.

At03:20:33UTC, the new owned IOS review draft was created successfully:
`3af4adb0-479d-41a8-a015-39fe017d61bf`. The following item-creation POST returned
Apple HTTP500 UNEXPECTED_ERROR. No blind POST retry: fresh03:20:49UTC readback
confirms this exact owned draft is READY_FOR_REVIEW with no items,90 is still
selected/PREPARE_FOR_SUBMISSION, and old89 remains COMPLETE/REMOVED. One guarded
retry may reuse this owned draft after repeating all prepared-state checks;
do not create a second draft or remove old history. Submission is not complete.

At03:21:49UTC /14:21:49Melbourne, the single guarded item retry succeeded in
the same owned draft. Its sole item is
`M2FmNGFkYjAtNDc5ZC00MWE4LWEwMTUtMzlmZTAxN2Q2MWJmfDZ8ODk0MTEzNTA0`,
for this exact0.2.9 version, READY_FOR_REVIEW.90 remains selected and the version
is READY_FOR_REVIEW. Old89 stays COMPLETE/REMOVED; the public87 snapshot,
listing/screenshots/private contacts and release policy remain preserved.
Final submitted=true and fresh waiting/in-review readback are still pending.

## Completed —14:22:59Melbourne /03:22:59UTC

Apple accepted submitted=true at03:22:36.892UTC /14:22:36.892Melbourne. Fresh
independent03:22:59.385UTC readback confirms existing0.2.9 selects exact90 and
both version and the sole owned new review submission are WAITING_FOR_REVIEW:

- New submission: `3af4adb0-479d-41a8-a015-39fe017d61bf`.
- Sole item: `M2FmNGFkYjAtNDc5ZC00MWE4LWEwMTUtMzlmZTAxN2Q2MWJmfDZ8ODk0MTEzNTA0`.
- Selected90 build: `b9649873-89b2-499b-9bfc-f3e1f3591fa9`.
- Old89 submission: COMPLETE; its sole historical item: REMOVED.
- Release remains AFTER_APPROVAL: approval will automatically release this version.
- Public0.2.8(87) remains READY_FOR_SALE with its original build; this operation
  did not remove the public app, change TestFlight groups or deploy a backend.

Only the authorized review/build relationships and What's New/review notes changed.
The Apple item-creation500 recovered within the same owned draft after confirmed
empty-item readback; no duplicate draft, repeated cancellation, old-history deletion
or binary upload was performed. Receipts are in
`work/today-refresh-review90-20261029/` (including final
`status-1793244179387.json`). App Review approval/public90 availability and physical
Today/WidgetKit acceptance remain separate, unverified outcomes.
