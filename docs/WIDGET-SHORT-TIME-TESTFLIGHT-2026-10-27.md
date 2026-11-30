# Home sleep total short units — TestFlight 86

## Scope and frozen source

The owner requested TestFlight distribution of the Chinese Home Screen sleep
total format, for example `10时36分` instead of `10小时36分钟`. Traditional
Chinese uses `時`. Values, calculations, Home layout, elapsed summaries,
Lock Screen typography, other languages, backend and public release are unchanged.
Full localized accessibility labels remain intact.

- Base85 tree: `ae42f8e1248794d45d98e41f60fc761aef02b961`.
- Frozen86 tree: `773087cc8836e2657f849270e3f311ed12eced64`, 541 files.
- Exactly three changed paths: `widgets/TodayWidget.swift`, its focused
  `plugins/tests/today-widget.test.cjs` regression and `app.json` staged85,
  incrementing locally to86. Version/runtime0.2.7; OTA disabled.
- Source archive: `artifacts/MyLittleDays-0.2.7-86-source.tgz`, SHA256
  `182cf3bb7954dd50ddd7abb7ebdc46d296d8c8f203e9ca52e1383fd3f306dafa`.
- Widget SHA256:
  `c941643e9e99b702567a1b6e2cbacc4a1e612ecad6bfd37cc056166ef200a618`.
- Guarded helpers and receipts: `work/widget-short-time-release-20261027/`.

Fresh Apple/Expo preflight verifies five production API/Entra/scope/demo0
fields, latest85, unused86, public0.2.6(82) READY_FOR_SALE and no public0.2.7
version. Only existing internal Team (Expo) and Early Birds groups are in scope.
An isolated alternate-index archive excludes unrelated dirty-checkout changes.

## Verification and distribution

At10:16:04 UTC on27 October, source freeze completed. Frozen verification,
local EAS24.8.0/Xcode archive, artifact/configuration/signature/Hermes/symbol
checks, direct Apple validation/upload and processing remain separate gates.
No paid cloud build, new group/tester, App Store submission or backend deployment.

The implementation already passed native extension typechecking and synthetic
SwiftUI previews for the requested636-minute value, screenshot642-minute value,
sub-hour/exact-hour/long totals, Chinese/English, both appearances and narrow
Home sizes. No numerical correction was inferred from the screenshot.
Actual physical WidgetKit layout, locked refresh and VoiceOver acceptance remain
unverified because the connected iPhone was locked. Known unrelated extreme
layout limits are documented in `docs/IOS-TODAY-WIDGET.md` and not fixed here.

10:19:07 UTC: exact frozen source passed1,195 application checks,21
widget/bridge Swift tests and35 Watch Swift tests, zero failures. Verification
log SHA256 `f373e054f34ac179c0d129ba2c711371f73428e42077bbe958cc871dc1c4d2b4`.
Independent read-only audit verified all541 files/archive hash, three-file
scope and preserved release guards. Local production archive is starting.

10:27:14 UTC: local production archive succeeded; IPA SHA256
`8e536208b58803ae660ae86bbef98a672e54c2c9955536b43c894f7270ec05da`.
Expo Doctor's19/21 result exactly matches85 after normalization: the same
legacy splash field and available patch-update diagnostics, no new warning
or suppression. Artifact inspection is running; no upload is claimed yet.

10:28:21 UTC: all three targets pass App Store signature, version0.2.7/build86,
existing profile/team/App Group and12-catalog inspection. Runtime/OTA/production
configuration and frozen/generated sources match. Signed Hermes matches
recompilation; existing AI/collaboration guards and shared Lock Screen typography
remain present. Home short-unit opt-in is confirmed for both sizes. Native
symbol UUIDs match; dSYM SHA256
`5ee47bb000ac9c91bff6a807c06ba3f6aa9bf8c07f29d390af60d5c4eac290e3`.
Only three operation-owned temporary P12 copies were removed; keychain/profiles
were cleaned and managed credentials preserved. Direct Apple validation starts
for the inspected IPA hash. The feature helper was initially invoked before
the inspection receipt existed; it made no changes, and passed after inspection
completed. This was an operator ordering error, not an app failure.

10:29:56 UTC: Apple archive validation passed without errors, matching the
inspected IPA hash. Direct upload is starting; upload, processing and tester
availability are not yet confirmed.

10:32:22 UTC /21:32:22 Melbourne: direct upload succeeded without errors,
delivery `5dd54360-9655-4a46-8687-1b97eb2f4a85`, same inspected IPA hash.
Independent final read-only receipt/signature audit found no discrepancy.
Apple processing and internal availability remain pending. Do not duplicate
upload while this accepted delivery is processing.

**Completed10:35:44 UTC /21:35:44 Melbourne:** delivery COMPLETE without
errors/warnings. Build `5dd54360-9655-4a46-8687-1b97eb2f4a85`, **0.2.7(86)**,
is VALID/IN_BETA_TESTING in both existing internal Team (Expo) and Early Birds
groups. Both relationships were already attached after processing. Public
0.2.6(82), its build relationship and AFTER_APPROVAL policy are unchanged.
No new group/tester, external beta review, App Store submission, backend,
managed-credential or GitHub publication change. Update normally in TestFlight
and open the app once. Distribution is complete; actual-device WidgetKit,
VoiceOver and locked-refresh acceptance remain the separate boundary above.
