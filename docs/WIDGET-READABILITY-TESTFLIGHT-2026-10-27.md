# Widget readability — TestFlight 0.2.7 (83)

## Scope and frozen input

The owner requested TestFlight distribution of the hour/minute display and
larger Lock Screen widget text. Home and Lock Screen durations no longer use
decimal hours: show hours/minutes, and minutes only below one hour. Lock Screen
numbers use 28-point bold native text, larger labels/units/icons, compact labels,
and Chinese `分`; full VoiceOver labels and durations remain available. The
existing timestamp sources, access expiry and privacy treatment are preserved.
Elapsed entries use one shared, bounded one-minute timeline; iOS still controls
when those entries appear.

This is a native widget-only release. No backend deployment, public App Store
submission/replacement, tester creation, privacy change or account-deletion copy
change is included. On 27 October, fresh Apple preflight confirms **0.2.6(82)
is already READY_FOR_SALE**. Its closed release train requires the next marketing
version for this new TestFlight upload. Preserve its public build relationship
and automatic-release setting; the new candidate is **0.2.7(83)**.

- Base: TestFlight82 tree `6a8229132782989c075c7ac4a4495a50c848663b`.
- Frozen candidate: `c75c5b2811c623a90b8b21b6d28a32849291caf7`, 541 files.
- Difference: exactly 16 widget/model/catalog/test files plus app/package/lock
  version metadata. Unrelated dirty checkout changes and all server changes are
  excluded; the working tree and Git index are preserved.
- Source: `artifacts/MyLittleDays-0.2.7-83-source.tgz`.
- Source SHA256: `6842592198fa4e1a1ff176d1c516fbc9cd7042856e1d236c616e24212859199e`.
- Runtime/version 0.2.7; staged build82 is incremented to83 by the existing
  production local build profile. OTA remains disabled.
- Fresh Expo production readback matches the five expected API/Entra/demo
  fields. Existing project/team/bundle IDs and managed signing are retained.

Scoped helpers and receipts: `work/widget-readable-release-20261027/`.
Use only local Mac compilation and direct Apple upload; no EAS cloud build.

## Verification and distribution checkpoints

The preceding local implementation passed iPhoneOS16.4 extension typechecking,
11 widget tests, 21 Swift model/bridge tests and full application verification.
Frozen-source verification is run again before signing. Archive, signed payload
inspection, Apple validation/upload, processing and internal group availability
will be recorded separately after execution, never inferred from an earlier gate.

27 October **06:35:16UTC /17:35:16Melbourne**: frozen-source verification
passed **1,193 application tests, 21 widget/bridge Swift tests and 35 Watch Swift
tests**, zero failures. The success receipt binds the exact tree and test-log
SHA256. Local production archive is starting; no upload or availability yet.

Expo Doctor reports19/21 checks passed. The two findings (legacy `splash`
configuration and12 available Expo patch upgrades) match build82's retained
log exactly. No check is suppressed and no unrelated dependency upgrade is
included. Native Release archiving continues; these findings remain open.

Local archive completed **06:43:15UTC**. Signed IPA:
`artifacts/MyLittleDays-0.2.7-83.ipa`, SHA256
`552f7a2c37c02e68e889b9f546e30b84ef8637f03a48220400a2fbb117dc39c0`.
Inspection completed06:44:02UTC: all three targets are App Store-signed0.2.7(83),
using the existing profiles/team/App Group; production API/identity values,
demo0, runtime0.2.7 and OTA off match. Frozen/generated native source parity,
28-point bold Lock Screen typography, hour/minute formatting, all12 packaged
compact-label catalogs, signed Hermes parity and existing AI/collaboration
guards passed. All three payload/archive dSYM UUID sets match. Symbol ZIP
SHA256 `9102f856bd6d9098888f81406645f4e5e92da64eb5f42773d1c528ac2f109461`.
Apple validation is starting; no successful upload/availability claim yet.

Temporary signing keychain/profiles and three operation-owned P12 copies were
removed; existing managed credentials were not changed. At **06:46:26UTC**,
Apple validation returned `VERIFY SUCCEEDED with no errors` for the inspected
IPA hash. Direct Apple upload is starting; processing and tester availability
remain separate checks.

**06:48:27UTC /17:48:27Melbourne:** direct upload returned `UPLOAD SUCCEEDED
with no errors`, delivery `18dd5758-30d2-4894-9ee6-33c5d1c723bb`, matching the
inspected IPA hash. Processing and existing internal group availability are
now being checked. Do not repeat this successful upload while Apple processes it.

## TestFlight availability confirmed

27 October **06:59:35UTC /17:59:35Melbourne**: delivery COMPLETE, no errors or
warnings. Build `18dd5758-30d2-4894-9ee6-33c5d1c723bb`, **0.2.7(83)**, is VALID
and IN_BETA_TESTING. Both existing internal groups are attached: Team(Expo)
(`9c537271-fd52-413a-887d-fe95079a0086`) and Early Birds
(`5110f712-26d2-4151-b516-797adc018528`). No new group/tester or external beta
review was created. Public0.2.6(82), its build relationship and release policy
remain unchanged; no new App Store submission or backend deployment occurred.

Final evidence includes the timestamped Apple status, guarded
`internal-testflight.json`, upload/validation receipts, source/feature/signature
inspection and symbols. This supersedes the local-only distribution status for
the 27 October widget changes, not the native acceptance gap below.

## Native acceptance boundary

The separate synthetic preview host compiled and installed, but launch was
blocked because the connected physical iPhone was locked. No older preview is
evidence for this typography. Actual locked WidgetKit placement, small/large text,
VoiceOver, background minute refresh and light/dark rendering remain pending
normal TestFlight acceptance. Do not uninstall or reset the data-bearing app.
After updating through TestFlight, open the app once to publish its current
snapshot, then check both the Home Screen and Lock Screen widgets.
