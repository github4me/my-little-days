# Lock Screen shared typography — TestFlight 85

## Scope

The owner requested a TestFlight upload for the correction to unequal Lock
Screen elapsed-time text. Both rows now select the same numeric, unit and label
font settings as one block, keeping complete labels and hour/minute durations.
This does not change records, calculations, Home Screen widgets, AI, the backend
or the public App Store release.

## Frozen input

- Base: build 84 tree `35cf8843d555fbd2ce6479b1f4e1fd55968755fd`.
- Release tree: `ae42f8e1248794d45d98e41f60fc761aef02b961`, 541 files.
- Exactly three changed paths: `widgets/TodayWidget.swift`,
  `plugins/tests/today-widget.test.cjs`, and `app.json` (staged build 84, local
  production auto-increment to 85). Version/runtime: 0.2.7; OTA disabled.
- Source: `artifacts/MyLittleDays-0.2.7-85-source.tgz`, SHA256
  `ab01980c84c4c6092c960be20ea0c396b3a91dd2751b6986e923e41d9635c416`.
- Widget source SHA256:
  `b087d46bb1768398654c9f4001f48ef1a80ca1841af9c21dbf99a1cf7899c17a`.
- Helpers/receipts: `work/widget-unified-type-release-20261027/`.

The alternate index and isolated extraction preserve all unrelated dirty
checkout changes. Fresh Apple/Expo preflight confirms all five expected public
production fields, latest beta 84, unused 85, public 0.2.6(82) READY_FOR_SALE,
and no public 0.2.7 version. Only the existing two internal TestFlight groups
are in scope. No App Store submission or GitHub publication is requested.

## Verification and delivery

At source-freeze time (08:29:46 UTC /19:29:46 Melbourne), frozen tests are
running. Local archive, signature/configuration/source/Hermes/symbol inspection,
Apple validation, upload, processing and internal availability are separate
remaining gates. Use the existing managed signing/submission credentials and
local EAS/Xcode; no cloud build or paid workflow.

08:32:55 UTC: exact frozen source passed 1,194 application checks, 21
widget/bridge Swift tests and 35 Watch Swift tests, zero failures. Verification
log SHA256 `8a61dd1f55c226314254f2d8041da0de5848763b1940e2cfddfc676915a11b20`.
Independent read-only review verified all 541 frozen blobs/archive hash and
the exact three-file scope, with no release blocker. Local archive is starting.

08:40:41 UTC: local production archive completed successfully. IPA:
`artifacts/MyLittleDays-0.2.7-85.ipa`, SHA256
`b268f81e0f4dafcbe8edbff9c3d0d4b54b3010ed65ccea0952b15f654aae7dc3`.
Expo Doctor diagnostics were normalized and compared with build84: identical
19/21 outcome (legacy splash field and 12 available Expo patch updates), with
no new diagnostic, dependency upgrade or suppression. Artifact inspection is
in progress; this checkpoint does not establish upload or availability.

08:42:36 UTC: inspection passes for Phone/Watch/widget App Store signatures,
version/build 0.2.7(85), existing profiles/team/App Group, all 12 catalogs,
runtime0.2.7/OTA off, production API/identity configuration and demo0. Frozen
sources match native-generated inputs; the signed Hermes bytecode exactly
matches recompilation and preserves existing AI/collaboration safeguards.
The widget check confirms one shared two-row typography selection and no
independent per-row shrink. All native dSYM UUIDs match; retained symbols:
`artifacts/MyLittleDays-0.2.7-85.dSYM.zip`, SHA256
`647fbeb44dd441ed98ed15f408a560ef486ddd916ff03e75cfd3ecf9199070e6`.
Removed only this operation's three temporary P12 copies; temporary keychain
and profiles are gone and managed credentials remain unchanged. Direct Apple
validation is starting for the inspected IPA hash.

08:44:18 UTC: Apple archive validation succeeded without errors, matching the
inspected IPA hash. Direct upload is starting; processing/tester availability
are still pending.

08:46:48 UTC /19:46:48 Melbourne: direct upload succeeded with no errors,
delivery `bc1a6cef-74c8-4d37-acc0-bd3abebc3dce`, same inspected IPA hash.
Processing and internal-group availability are being checked independently.
Do not repeat upload while this accepted delivery is processing.

**Completed 08:50:11 UTC /19:50:11 Melbourne:** delivery COMPLETE with no
errors/warnings; build `bc1a6cef-74c8-4d37-acc0-bd3abebc3dce`, **0.2.7(85)**,
is VALID/IN_BETA_TESTING in both existing internal groups, Team (Expo) and
Early Birds. Both group relationships were already present at processing
completion, so no group/tester was created or added and no external beta
review was submitted. Public 0.2.6(82), its build relationship and
AFTER_APPROVAL policy remain unchanged. No App Store submission, backend
deployment, disclosure, managed-credential or GitHub publication change.

Update normally through TestFlight and open the app once. Distribution is
complete; physical WidgetKit/VoiceOver/locked refresh acceptance remains the
separate boundary below. Final readback: `internal-testflight.json` and
timestamped Apple-status receipts in the release helper directory.

## Device acceptance boundary

The preceding implementation passed iPhoneOS Swift typechecking and native
SwiftUI synthetic previews for mixed durations, 12 locales, both appearances,
narrow accessory dimensions and large accessibility settings. Preview host
installation on the connected iPhone succeeded but launching was denied because
the phone was locked. Actual WidgetKit hosting, locked refresh and VoiceOver
remain unverified; previews and source guards are not device acceptance.
