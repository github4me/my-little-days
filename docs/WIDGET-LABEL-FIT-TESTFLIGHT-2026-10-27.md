# Lock Screen complete labels — TestFlight 0.2.7(84)

## Scope and source

The owner requested publishing the completed Lock Screen label-truncation fix to
TestFlight. No App Store submission or backend change is included. The duration
no longer receives layout priority at the expense of the label. Native
`ViewThatFits` keeps complete, large, right-aligned values where possible and
fits a combined styled label/value line in narrower spaces. Hour/minute
formatting, Home Screen UI, data, privacy behavior and VoiceOver values are
unchanged.

Source is frozen from distributed build83 tree
`c75c5b2811c623a90b8b21b6d28a32849291caf7`, with only
`widgets/TodayWidget.swift` and staged `app.json` build metadata changed:

- Release tree: `35cf8843d555fbd2ce6479b1f4e1fd55968755fd`, 541 files.
- Source archive: `artifacts/MyLittleDays-0.2.7-84-source.tgz`.
- Source SHA256: `2665c9ce5d467dd1fb8f793c478e372289cbca0e058f255c6bbd24c3e7b6cf35`.
- Widget SHA256: `1bcdcc58dda49e427db5e5ef219651aeeeae896401a64452ec6ee0ac708226f2`.
- Version/runtime 0.2.7; staged83 → signed84 through the local production profile.

The dirty working tree and main Git index are not release inputs. No unrelated
changes, dependency updates, cloud build or GitHub publication are included.

## Preflight and execution

Fresh Apple/Expo readback on 27 October confirms latest TestFlight0.2.7(83),
unused build84, public0.2.6(82) READY_FOR_SALE, no App Store0.2.7 version, and
the five expected production API/Entra/scope/demo0 values. Existing identities:
Expo `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, owner `expo4chao`, Apple team
`A9974KXQ4G`, app `6809826484` / `com.littledays.babylog`.

Guarded release helpers/receipts are in
`work/widget-label-fit-release-20261027/`. Local EAS24.8.0/Xcode builds with
existing managed Phone/Watch/widget App Store profiles. OTA remains off.
Expected outcome: validate and upload the inspected IPA, then confirm VALID
and IN_BETA_TESTING in existing Team (Expo) and Early Birds groups only.

Source freeze is complete. Frozen verification, signing, upload, Apple
processing and tester availability are separate gates and are not yet claimed
at this initial checkpoint.

07:38:18UTC: exact frozen source verification passed all1,193 app tests,
21 widget/bridge Swift tests and35 Watch Swift tests, zero failures.
The local production archive is starting. Signed-artifact checks, upload,
processing and tester availability are not yet complete.

Expo Doctor remains19/21: the legacy `splash` field and12 available Expo patch
updates are the same baseline diagnostics as build83, compared after normalizing
only blank lines and the generated build path. No new diagnostic or suppression
was introduced, and no dependencies were upgraded for this widget-only release.

## Signed artifact checkpoint

07:46:23UTC: local archive completed. IPA
`artifacts/MyLittleDays-0.2.7-84.ipa`, SHA256
`44658829048c6073484738d2f10bdd946a3bcdfec169f6041e38f8172144d2ca`.
07:47:41UTC: all three Phone/Watch/widget targets pass App Store signature,
version/build, existing profile/team/App Group, 12-catalog, production
configuration, runtime0.2.7 and OTA-off checks. Frozen/generated widget source
matches; the actual archived source contains the complete-label adaptive row.
Signed Hermes matches rebuilt production JS byte-for-byte; existing AI
minute-boundary/reconnection, collaboration and first-deletion guards remain.

Matching native dSYM UUIDs verified. Symbol archive
`artifacts/MyLittleDays-0.2.7-84.dSYM.zip`, SHA256
`52c6373e731c832d5056e99816af0a7b8ba04aee18c5ea1266e20b1cbb5dcfec`.
Only three operation-owned temporary P12 copies were removed after confirming
EAS had removed its build keychain/profiles. Existing managed credentials were
not changed. Apple validation is starting for this exact IPA; upload and beta
availability are not yet confirmed.

07:49:33UTC: Apple archive validation succeeded with no errors for the same
inspected IPA hash. Direct Apple upload is starting; processing and internal
tester access will be verified separately.

07:51:37UTC /18:51:37Melbourne: upload succeeded with no errors, delivery
`bd757ed1-9aa6-4dba-8412-fa2e3d892451`. Uploaded IPA hash matches inspection.
Apple processing/internal availability are pending; do not upload a duplicate
while this successful delivery is being processed.

## Completed TestFlight distribution

**07:55:36UTC /18:55:36Melbourne:** Apple delivery COMPLETE, no errors or
warnings. Build `bd757ed1-9aa6-4dba-8412-fa2e3d892451` / **0.2.7(84)** is VALID
and IN_BETA_TESTING in both existing internal groups:

- Team (Expo): `9c537271-fd52-413a-887d-fe95079a0086`.
- Early Birds: `5110f712-26d2-4151-b516-797adc018528`.

Both groups were already attached when processing completed; no tester/group
creation or external beta review was needed. Public0.2.6(82), its build
relationship and AFTER_APPROVAL policy remain unchanged. No App Store review,
backend deployment, disclosure or GitHub publication was performed.

Update through TestFlight and open the app once. Actual device installation
and Lock Screen WidgetKit/VoiceOver/background-refresh acceptance remain to
verify; successful processing and native layout previews do not prove those.
This completion supersedes the pending release checkpoints above, not that
device-verification boundary. Receipts, source, IPA and symbols are retained.

## Device acceptance boundary

Before freezing, the iPhoneOS extension typecheck and 11 widget / 21 Swift
bridge tests passed. A fresh native simulator ImageRenderer board was reviewed
for 20 cases across all 12 catalogs, including the reported 3小时14分 / 56分,
small bounds, long durations, Light/Dark and selected accessibility text sizes.
This is a native layout preview, not an installed Lock Screen screenshot.
The connected physical iPhone was attempted first but locked; actual WidgetKit
hosting, VoiceOver interaction and locked-device refresh remain to verify after
installing the beta. No production app or records were reset.
