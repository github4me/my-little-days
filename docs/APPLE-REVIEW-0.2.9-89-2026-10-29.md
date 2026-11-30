# Widget icons and visible content — App Review0.2.9(89)

**Submitted29October2026,11:02:48Melbourne.** Fresh read11:03:12 confirms
WAITING_FOR_REVIEW for0.2.9(89), releaseTypeAFTER_APPROVAL. Published0.2.8(87)
remains unchanged. This is submission acceptance, not review approval or a
verified fix for the intermittent WidgetKit grey placeholder.

Owner requested App Review for the latest TestFlight88 code. Fresh read at
23:40:58UTC28October /10:40:58Melbourne29October shows Apple has already
approved/published0.2.8(87), store version
`504d94b6-4568-4e3a-afe0-fb918870cdab`, build
`cfea1973-24cb-4043-abb3-a8c069d5ef1d`, with no active App Review submission.
The published version cannot be replaced. Use a new0.2.9 train with exactly
the88 code, preserving the live0.2.8 listing/build and AFTER_APPROVAL policy.

## Frozen source and pipeline

- Base88 tree`9a72e0dcd2041bdcf211a4a2320454ee5ba63f20`.
- New tree`53591bcf02df8d15fe273586d0853c224fb20a33`,541 files.
- Exactly three configuration paths change: app.json, package.json,
  package-lock.json. Version/runtime0.2.9; staged88 increments locally to89.
- Widget source remains exactly
  `d3dee14bda3b0c7fe8cfd27344020a2fc4edaa1f8e26672a0d255fb98b446259`:
  elapsed bottle/moon icons, hour/minute values, complete accessibility labels,
  no Home privacy markers. Snapshot/file protection/expiry/access guards remain.
- Source archive SHA256:
  `3ce02adc3414d9f271e53287255453d84b4913e833862e6fd59d52569b6fcf04`.
- Build helpers: `work/widget-store029-release-20261029/`.

Source frozen23:41:49UTC28October. Re-run frozen application verification and
local EAS24.8.0/Xcode production archive with existing managed profiles. Inspect
signed source/configuration/Phone-Watch-Widget signatures/Hermes/symbols, validate
and upload directly to Apple, then verify processing/eligibility before review.
No cloud build, backend deployment, GitHub publication, permanent credential,
commerce or data/privacy-disclosure change is requested. Root dirty changes
are not packaged.

After eligibility is confirmed, create IOS0.2.9, retain the public listing's12
complete screenshots/en-AU localization/private review contacts and release
policy, update What's New/review notes for the requested widget changes, select
89, create its sole review item and submit. Review notes must retain the known
diagnostics/retention-wording discrepancy, and must not claim the intermittent
grey placeholder is fixed. Real WidgetKit hosting/layout remains a separate
physical acceptance gap; the published app and real records are not reset.

At this checkpoint only fresh preflight/source freeze is complete. Verification,
archive, upload, Apple processing, review preparation and submission are pending.

23:43:43UTC28October: frozen verification passes1,195 checks, exit0; log SHA256
`439b09135bb6cf84f47e21e659176c357e133cf4ae8efddcc6504708a8e54820`.
All541 manifest blobs/archive and10 helper syntax checks pass. The local
production archive is starting. New review notes/What's New are prepared in
`work/widget-review89-20261029/`; notes explicitly describe icon-only elapsed
labels and removal of visual privacy markers, preserve file/access protection
and the known diagnostics wording discrepancy, and do not claim a grey-state fix.

23:50:51UTC: local production archive completed, IPA SHA256
`fae68c84f6635a9e3f8ca4d89b954eec7f767fa4554d32d22da743ab4d58db71`.
Build hook passed21 widget/bridge and35 Watch tests. Normalized Expo Doctor19/21
diagnostics exactly match88.23:51:51UTC: source/generated-source, all three
signatures/profiles/App Group,12 catalogs,0.2.9/runtime/OTAoff, production fields,
widget features, signed Hermes and native symbols pass. dSYM SHA256
`458f0bce07bc40dd0abc658801372ac49a5e9ddce739fab742bc57c4b06a5e55`.
Only three operation-owned temporary P12 copies were removed; managed
credentials are unchanged and EAS cleaned its temporary keychain/profiles.
Direct Apple validation is starting. The guarded review operator is prepared
in `work/widget-review89-20261029/operator.cjs`; no review write has occurred.

23:53:43UTC28October /10:53:43Melbourne29October: Apple archive validation
succeeded without errors for the inspected IPA hash. Direct upload is starting;
processing/eligibility and actual App Review submission remain pending.

23:55:41UTC28October /10:55:41Melbourne29October: upload succeeded without
errors, delivery`dad85812-0b49-4aaf-98e0-673f9168b307`, matching the inspected
IPA SHA256. Processing/eligibility remain pending. Do not duplicate this upload.

23:58:44UTC28October /10:58:44Melbourne29October: Apple exposes build89
`dad85812-0b49-4aaf-98e0-673f9168b307` as VALID/IN_BETA_TESTING, version0.2.9,
already assigned to both existing internal groups. The delivery endpoint still
shows PROCESSING at this read; no errors/warnings are present. The guarded
App Review preflight is checking build eligibility, pinned source/IPA, the public
version and retained screenshots/contact configuration before any store writes.

App Review steps use `work/widget-review89-20261029/operator.cjs` against the
existing ASC app6809826484, Apple teamA9974KXQ4G:

1. `preflight`: require VALID, APP_STORE_ELIGIBLE, not expired, production89;
   verify unchanged public0.2.8(87),12 complete screenshots and en-AU listing.
2. `create --apply`: create IOS versionString0.2.9, releaseTypeAFTER_APPROVAL;
   expect PREPARE_FOR_SUBMISSION and public0.2.8 unchanged.
3. `metadata --apply`: preserve description/keywords/promotionalText/supportUrl/
   marketingUrl, screenshots and private review contact fields. Update only
   whatsNew from `whats-new.txt` and review notes from `review-notes.txt`;
   read back exact values. No demo credentials or access bypass is introduced.
4. `select --apply`: set the draft's build relationship to the89 ID above;
   verify the exact relationship and retained assets/metadata.
5. `draft --apply`: create an IOS reviewSubmission with exactly one item for
   this appStoreVersion; require READY_FOR_REVIEW and no unrelated active item.
6. `submit --apply`: PATCH this submission's submitted field to true, then
   `status` for fresh WAITING_FOR_REVIEW/IN_REVIEW confirmation with build89.

At this checkpoint, store creation/metadata/selection/submission remain pending.

23:59:14UTC28October: guarded preflight passed. Build89 is confirmed
APP_STORE_ELIGIBLE/VALID, production and not expired, with pinned archive/source
and verification receipts. Both internal groups were already attached, so no
group write was needed. Public0.2.8(87),12 complete screenshots and review
contacts match the baseline.23:59:50UTC: created0.2.9 version
`b55cdf56-8504-4845-86c2-3183e44911b7`, PREPARE_FOR_SUBMISSION/AFTER_APPROVAL.
Public0.2.8 remains unchanged; metadata/selection/submission are still pending.

00:00UTC29October /11:00Melbourne: What's New and review notes were saved and
read back; existing private contact fields were preserved.00:01:23UTC: selected
the exact production89 build`dad85812-0b49-4aaf-98e0-673f9168b307` on0.2.9.
Retained listing fields and all12 screenshots pass the exact comparison to
public0.2.8. State is still PREPARE_FOR_SUBMISSION; the sole review item and
actual submitted=true transition are pending.

00:02:14UTC29October: created the sole App Review item for0.2.9; version and
submission were READY_FOR_REVIEW.00:02:48.803UTC /11:02:48.803Melbourne:
Apple accepted submitted=true. Fresh independent read00:03:12.781UTC /
11:03:12.781Melbourne confirms **WAITING_FOR_REVIEW**, exact89 build selected,
AFTER_APPROVAL policy retained.

- Store version: `b55cdf56-8504-4845-86c2-3183e44911b7`.
- Selected build/delivery: `dad85812-0b49-4aaf-98e0-673f9168b307`.
- Review submission: `7be59a26-b145-4be8-9a1b-9124f1b09b14`.
- Review has exactly one item for this version; no unrelated item was included.
- Delivery endpoint is now COMPLETE without errors/warnings;89 remains
  VALID/IN_BETA_TESTING in both existing internal groups.
- Published0.2.8(87) is still READY_FOR_SALE with its original build/policy.
- No backend deployment, public-version rewrite, external beta submission,
  GitHub publication, permanent credential or commerce/disclosure change occurred.

Receipts are in `work/widget-review89-20261029/` and
`work/widget-store029-release-20261029/`. Build89 application verification:
1,195 checks; native build hook:21 widget/bridge and35 Watch tests. Signed
archive/source/configuration/Hermes/symbols and Apple validation passed.
Real WidgetKit hosting/locked-background acceptance remains unverified; no
claim is made that removing privacy markers fixes the reported grey state.
Apple approval and public release of0.2.9 remain pending.
