# Smaller Home widget text — TestFlight87

User requested TestFlight distribution of the medium Home widget's smaller
feed/sleep elapsed labels: subheadline→caption, default15pt→12pt. This does not
establish a cause or fix for the intermittent all-grey system placeholder.
Existing hour/minute units, Lock Screen typography, layout and records remain.

## Frozen release

- Base86 tree `773087cc8836e2657f849270e3f311ed12eced64`.
- New tree `2d2df195b8bb4684f9339b1fe3fd9c7cf6b94596`,541 files.
- Exactly four paths change: widget source, app.json, package.json and
  package-lock.json. Version0.2.8/staged86 increments locally to87; runtime
  follows appVersion and OTA remains disabled. Dirty checkout is not packaged.
- Archive SHA256:
  `89cb991ed4d00251964540114de1be2120d4e588b602dc047271cb8036304ac5`.
- Widget SHA256:
  `e79cb3ec7134dad224423ec23ab609b269cb23861ca200b30a87a9b0124fcad9`.
- Helpers and receipts: `work/home-widget-smaller-release-20261029/`.

Fresh production/Apple preflight confirms all five public API/Entra/scope/demo0
fields, latest86 and unused87. Apple now reports0.2.7(86) READY_FOR_SALE, so the
new upload must use0.2.8; reusing the closed0.2.7 train is not attempted.
Only the existing two internal groups are in scope. No App Store submission,
backend deployment or unrelated source change is part of this request.

## Validation and delivery

Implementation passed13 widget checks, iPhoneOS16.4 typecheck and synthetic
native Chinese/English Light/Dark previews at329×155 and364×155. AX5 uses the
existing xxxLarge cap and two-row footer; header/metric spacing remains tight.
The paired phone was locked, so real WidgetKit hosting/grey-placeholder behavior
is not confirmed. No production records or app were reset.

20:06:52UTC28October /07:06:52Melbourne29October: release source frozen.
Frozen npm verification is running; unchanged Swift models will be tested once
by the local build's post-install hook. Local EAS24.8.0/Xcode archive, actual
artifact/source/configuration/signature/Hermes/symbol checks, Apple validation,
upload, processing and internal availability are still pending. Existing
profiles/App Group and submission credentials will be reused.

The first prepare helper mistakenly searched for the new public version and
stopped before writing any preflight/source/artifact; the exact live-version
guard was corrected and the successful freeze above used a fresh live read.

20:08:42UTC28October: frozen npm verification passes1,195 checks, exit0.
Log SHA256 `9568f2fcbf5ca3e4dea68ab84805fe0a8ccf4a49d8d4a164e09e8f08f736932d`.
All541 frozen blobs and archive match; all10 helper scripts parse. A direct
comparison confirms the widget source is exactly the reviewed one-line font
change. Local production archive is starting.

20:15:58UTC28October: local production archive completed. IPA SHA256
`1567bbe732ba8ceed16ac352621e743912a16bfdcdc8a178245590697cb0b646`.
The build hook passed21 widget/bridge and35 Watch Swift tests. Expo Doctor19/21
diagnostics exactly match86 after normalization (existing splash field and patch
updates). Artifact inspection is starting; upload/availability are not yet claimed.

20:16:58UTC28October: signed87 artifact passes Phone/Watch/widget signatures,
existing profiles/team/App Group,12 catalogs, runtime0.2.8/OTAoff, production
configuration and frozen/generated-source parity. Native feature check confirms
the smaller Home caption font and retained full duration/Lock Screen behavior.
Signed Hermes exactly matches recompilation and preserves AI/family guards.
Native symbol UUIDs match; dSYM SHA256
`5fdd2c4d6295ce2e0048a35f33d1b4a2e59f81ae88cdd04a03e6e829ab9beefc`.
Only the three operation-owned temporary P12 copies were removed; keychain/
profiles were cleaned, managed credentials preserved. Direct Apple validation
is starting for the inspected IPA hash.

20:18:57UTC28October /07:18:57Melbourne29October: Apple archive validation
succeeded without errors for the inspected IPA hash. Direct upload is starting;
delivery, processing and tester availability remain separate pending gates.

20:21:28UTC28October /07:21:28Melbourne29October: upload succeeded without
errors, delivery`cfea1973-24cb-4043-abb3-a8c069d5ef1d`, matching inspected IPA
SHA256. Apple processing/internal availability remain pending. Do not repeat
the accepted upload while processing.

**Completed20:32:58UTC28October /07:32:58Melbourne29October:** delivery
COMPLETE without errors/warnings; **0.2.8(87)** build
`cfea1973-24cb-4043-abb3-a8c069d5ef1d` is VALID/IN_BETA_TESTING in existing
internal Team (Expo) and Early Birds groups. Both were already attached at
processing completion; no new tester/group or external beta review was needed.
Public0.2.7(86), its build relationship and AFTER_APPROVAL policy are unchanged.
No App Store submission, backend deployment or GitHub publication occurred.

Install normally through TestFlight and open the app once. Distribution is
complete; actual-device layout and recurrence of the grey placeholder remain
device-acceptance checks. This release contains the requested font reduction
and does not claim a proven remedy for the placeholder.
