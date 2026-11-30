# Today pull-to-refresh — TestFlight90

**Available29October2026 at11:31:42Melbourne /00:31:42UTC:** exact0.2.9(90)
is VALID/IN_BETA_TESTING in both existing internal groups; delivery COMPLETE
without errors/warnings. Public0.2.8(87) and review0.2.9(89) are unchanged.

Owner requested TestFlight for the completed Today pull-to-refresh change.
Fresh Apple read29October2026 at00:09UTC /11:09Melbourne confirms latest89,
public0.2.8(87), and0.2.9(89) WAITING_FOR_REVIEW. This TestFlight-only operation
must not replace/cancel that review, change the public version or deploy backend.

## Frozen candidate

- Version/runtime0.2.9, staged build89 increments locally to90; store distribution,
  production environment, OTA disabled, demo0, coffee enabled.
- Base89 tree: `53591bcf02df8d15fe273586d0853c224fb20a33`.
- Candidate tree: `34c11bec6574ceb9aae96e634b2c97ec224e7b8f`,541 files.
- Exact changed paths: `App.tsx`, `app.json`, `tests/app-navigation.mjs`.
- Source archive SHA256:
  `a13840ba6d3ef6df96ba99947943a071225295a2cfc605596b2efaee45f5939d`.
- App SHA256: `66e8441e624312060a4849dd1d5e8c0ea0281159a7e9e4e5f18e631bc7848a3a`;
  navigation tests: `3e02b49a3284a3731fd12186b5131a1ba011694d2e1cc689366a56a06fe46788`.
- All native targets, widget typography/icons, AI/sync/access guards, lockfile and
  dependencies remain identical to89. Dirty root changes are not archived.

Today uses native RefreshControl on iOS/Android, with a manual in-flight guard,
awaited existing family.refresh and finally cleanup. It retains cached records,
existing error feedback and automatic synchronization. Web keeps its prior
scroll hierarchy. It adds no button/copy, fake success or forced AI generation.

## Local release procedure

Location: existing Intel Mac, Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple teamA9974KXQ4G,
ASC app6809826484 / bundlecom.littledays.babylog. Helpers:
`work/today-refresh-release-20261029/`.

1. Fresh environment/Apple preflight, freeze the three reviewed overlays above.
2. `verify.cjs`: npm ci and complete verification in the isolated source;
   require1,199 passes and all four new refresh test names.
3. `build-local.cjs`: existing production profile, local EAS24.8.0/Xcode archive,
   existing managed signing. No paid cloud build or new credential is needed.
4. Inspect all541 source blobs, generated native sources, three signatures/
   profiles/App Group, production fields, runtime/OTA, Hermes and symbols.
   `verify-feature.cjs` additionally inspects actual refresh callback/control
   ordering/gates in pre-Hermes JS and recompiles to match the signed HBC.
5. Remove only this release's three validated temporary P12 copies after
   artifact acceptance. Keep managed credentials and all user data untouched.
6. Direct Apple validation then upload the accepted IPA once; keep delivery ID.
   Read processing/eligible build and existing internal groups separately.
   Add only a missing relationship to existing Team (Expo)/Early Birds;
   do not alter human-managed external groups or submit external Beta review.
7. Read back exact90 internal availability plus unchanged89review/public87.

At00:12UTC /11:12Melbourne: source frozen and integrity/helper checks passed;
frozen verification is running. Archive, upload, processing and availability
remain pending. Previous workspace verification1,199/browser pass is not a
substitute for this frozen-source run. Real iPhone gesture/VoiceOver/offline/
foreground and signed-package data-preservation acceptance remain unverified.

00:13:04UTC /11:13:04Melbourne: complete frozen verification passed1,199/1,199,
exit0; log SHA256`15e284e769b85850e2ac51235c76191fc7dfe59b2413e21d4f8fe6fbd0d2824d`.
All four new Today tests are present. Local production archive is starting;
artifact inspection/Apple upload/processing/internal availability remain pending.

Independent read-only helper/source audit found no blocking issue: all10 helpers
parse,541 tree/archive/manifest blobs and exact overlays match, and old
signing/configuration/AI/collaboration/widget checks are retained. Recheck the
live0.2.9 marketing train immediately before validation/upload in case Apple
approves89 while archiving; never change the review relationship to force90.

00:20:22UTC /11:20:22Melbourne: local production archive/export succeeded.
IPA SHA256`b83035fac024db28dd29c8f672d5b62a213463928d455a4ef5019f9db9a20073`.
Build hook passed35 Watch and21 widget/bridge tests. Doctor19/21 diagnostics
match89 after normalizing only paths and blank-line formatting (initial raw
comparison differed by a blank line, not a new issue); normalized SHA256
`f8ec818f6a6b14d17c452d90a02ff2c44611ab4ed16fb0df64954e057afc75ca`.
Signed-artifact/source/configuration/feature/symbol inspection is starting;
Apple validation/upload/processing/internal availability remain pending.

00:21:31UTC /11:21:31Melbourne: all541 source/generated-source/signature/
configuration/feature/Hermes/symbol checks passed. All three targets are
0.2.9(90), existing profiles/App Group and12 catalogs per target. Signed HBC
SHA256`10d3bb4a9154935c98228ab601f2e520b386fb1e501937811f804d9dfdbaaad0`
matches recompilation of the inspected production JS, including the awaited
refresh/ref/finally/control wiring. The inspector initially expected a runtime
Platform.OS expression; Metro correctly folds the iOS gate to true. The checker
now verifies that exact true plus pinned native-only source, not an arbitrary
expression. Product source/artifact were not changed to satisfy the checker.
dSYM SHA256`a6175df44602baa901c0e64e31d7ec85e836031e3e3d49e0166c6107032b210d`;
Phone/Watch/Widget UUIDs match archive/export/symbols. Temporary credential
cleanup and a fresh live-train gate precede Apple validation/upload.

00:21:44UTC: removed exactly the three operation-owned temporary P12 copies;
EAS had already removed its temporary keychain/profiles. Managed credentials are
unchanged.00:21:47UTC live0.2.9 remained open/WAITING_FOR_REVIEW with89 selected.
Independent final artifact audit passed all source/IPA/dSYM/test/Hermes pins.
00:23:29UTC /11:23:29Melbourne: Apple archive validation succeeded without
errors for the exact inspected90 IPA. Recheck the train immediately before the
single direct upload. Delivery/processing/tester availability remain pending.

00:23:45UTC: fresh train check confirms0.2.9 still open/WAITING_FOR_REVIEW,
89relationship unchanged.00:25:41.692UTC /11:25:41.692Melbourne: the single
direct90 upload completed successfully, exit0 and final UPLOAD SUCCEEDED.
Delivery ID`b9649873-89b2-499b-9bfc-f3e1f3591fa9`,17,399,949bytes, exact
inspected IPA hash. Uploader logged one transient Apple HTTP500 at00:25:08
during SPI-analysis completion, then recovered within the same operation;
do not describe that intermediate line as absent or retry the accepted upload.
Inspect this delivery/build. Apple processing/internal availability remain pending.

00:31:42UTC /11:31:42Melbourne: delivery
`b9649873-89b2-499b-9bfc-f3e1f3591fa9` COMPLETE without errors/warnings/info;
0.2.9(90) VALID/IN_BETA_TESTING in existing Team (Expo)
`9c537271-fd52-413a-887d-fe95079a0086` and Early Birds
`5110f712-26d2-4151-b516-797adc018528`. Both were already assigned; no new
tester/group or external beta submission was needed. External90 remains
READY_FOR_BETA_SUBMISSION; externally managed memberships are preserved.
Public0.2.8(87) remains READY_FOR_SALE, and0.2.9(89) WAITING_FOR_REVIEW with
the original build relationship/AFTER_APPROVAL policy. No review replacement,
backend deployment, GitHub publication, permanent credential or metadata change.

Frozen verification1,199/1,199 plus actual35 Watch/21 widget-bridge tests,
all signed-source/configuration/Hermes/symbol and Apple validation checks passed.
Update normally through TestFlight; do not uninstall a data-bearing app. The
Today pull gesture, progress under real network failures, foreground return,
VoiceOver and update-preserves-data still need signed-package physical acceptance.
Receipts: `work/today-refresh-release-20261029/`; signed artifacts:
`artifacts/MyLittleDays-0.2.9-90*`.
