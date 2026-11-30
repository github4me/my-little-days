# 24-hour sleep clock — build 75, TestFlight and App Review

Latest status: after separate owner confirmation, build 75 replaced 74 and was
resubmitted for public review at **11:20:18 UTC on 14 October 2026**. Apple
confirmed **WAITING_FOR_REVIEW**, **AFTER_APPROVAL**. The TestFlight-only scope
below describes the original delivery; see the final replacement checkpoint.

## Scope

The owner approved the preview and requested implementation and TestFlight
delivery on 14 October 2026. This operation is **TestFlight only**. Build 74's
existing App Review submission, public release settings, backend, AI prompt,
consent, stored records and provider configuration are outside this change.

The clock shows the complete local day as two connected clockwise turns.
00/03/06/09/12 sit outside their corresponding stroke; 15/18/21/24 retain their
inner positions. Recorded sleep remains green, predicted sleep red, and settling
yellow, with recorded data taking precedence. Original start/end times, the
next-sleep summary and loading brain are preserved. Local noon joins the turns,
including 23/25-hour daylight-saving days. Narrow screens and large text retain
an unclipped next-sleep summary beneath the clock when needed.

## Preparation

Working-tree checks passed: TypeScript and 1,159 tests, plus 58 synthetic browser
cases. AI request/jobs/consent/storage/access and localization files are
byte-identical to frozen build 74. Evidence is under
`work/ai-24h-clock-release-20261014/checks/`.

The signed candidate must be frozen from build 74 tree
`63ce47eaf1bd19c6f867242372326690a49c6f76`, overlaying only:

- `src/AiSleepGuidanceRing.tsx`
- `src/SleepGuidanceSection.tsx`
- `src/sleepGuidanceTimeline.ts`
- `src/sleepSpiral.ts`
- `src/sleepSpiral.test.ts`
- `tests/ai-sleep-browser.mjs`
- `tests/ai-sleep-app-browser.mjs`
- `app.json` staged build-number bookkeeping only

Use local Mac compute, existing managed Store credentials and direct Apple
upload. Do not replace App Review's selected build or submit this candidate for
public review. Build, upload, processing and internal tester availability remain
separate checkpoints; receipts will be appended after each is verified.

## Acceptance boundary

The approved preview and browser checks use synthetic data. Physical iPhone,
Watch, widget, native VoiceOver/Dynamic Type and real authenticated AI operation
remain unverified for this build. Do not uninstall or reset the user's app.

## Frozen candidate and live preflight

At **10:32:45 UTC**, read-only Apple/Expo checks confirmed build 75 absent,
next build 75, all five production public configuration values matching, and
the same three active, unexpired Store signing profiles as build 74. App Review
still selected build 74, WAITING_FOR_REVIEW, with AFTER_APPROVAL unchanged.
Receipt: `work/ai-24h-clock-release-20261014/live-preflight-1791973965959.json`.

Frozen at **10:33:43 UTC**: tree
`873470afda1fdaa31c602274e286542e50192c1d`, **537 files**, exactly eight
overlays and two additions, no removals. The archive is
`artifacts/MyLittleDays-0.2.3-75-source.tgz`, SHA-256
`29e9e9d25004a60a84a309fbefc9f3a5d35fc88abe39e2e573fb3f0f82ba4c22`.
The independent freeze audit passed: all untouched build-74 bytes are preserved,
and the iOS import graph has no unresolved local dependencies or test/debug
imports. Staged app.json is build 74 for EAS's local increment to 75; checkout
configuration is untouched. Frozen dependency installation and verification are
running; no signed artifact or Apple upload is claimed at this checkpoint.

At **10:37:45 UTC**, frozen verification is complete: full verify 1,159 tests,
202 focused AI tests, 58 component browser cases, 4 full-app cases and 5 privacy
cases all pass, with no failures/skips. The web export used isolated blank
family configuration and its own Metro cache; all 537 source hashes were checked
before and after. Root reviewed the fresh English/Chinese, light/night, narrow
large-text, midnight, loading and consent captures. These remain synthetic
browser evidence, not device acceptance. A dense exact-quarter-hour fixture puts
an outer clock numeral close to an endpoint label; preserve the approved layout
for this TestFlight test and recheck legibility on the device rather than claim
all native label combinations have been validated.

## Signed artifact

The local production archive completed successfully. At **10:44:37 UTC**,
actual IPA inspection passed for Phone, Watch and widget: all are Store-signed
**0.2.3 (75)** with the predecessor's exact profiles, runtime 0.2.3, OTA off,
demo off and the approved production configuration. All 459 packaged source
files match the frozen inventory after the documented EAS transformations.
The 24-hour spiral and external-hour-label code is present in signed Hermes;
existing AI job/consent, milk and Watch feature guards remain intact.

- IPA: `artifacts/MyLittleDays-0.2.3-75.ipa`, SHA-256
  `4edbeb835fe3cce171f1c4eb0b3876780869f89dd7b8449d242790006815b095`.
- dSYM ZIP: `artifacts/MyLittleDays-0.2.3-75.dSYM.zip`, SHA-256
  `70bc1995cab984ccf239fcc981203779c22194729c82bbb9da867aacb1a54260`.
- All three executable/dSYM UUIDs match the archive and exported IPA.
- Native model suites passed: Watch 35, widget 10; these are not device tests.
- At **10:45:05 UTC**, only the three validated operation-owned temporary p12
  copies were deleted. EAS had already removed its temporary keychain/profiles.
  Existing managed signing assets were unchanged; source/archive/IPA retained.

Evidence: IPA `.inspection.json` and `.symbols.json`, plus operation
`release-prep/feature-inspection.json`, `ui-acceptance.json` and
`credential-cleanup.json`. Apple validation/upload and processing remain separate.

## Apple validation

At **10:46:32 UTC**, independent artifact review passed for the exact IPA,
all three signatures/profiles, packaged bytes, dSYM ZIP/executable UUIDs,
production flags and source-bound acceptance evidence. Receipt:
`work/ai-24h-clock-release-20261014/final-artifact-audit.json`.

Official Apple validation completed at **10:47:24 UTC** with
**VERIFY SUCCEEDED with no errors** (`release-prep/validate.json`). Root approved
one upload of this exact IPA for internal TestFlight only. The single-attempt
marker is `release-prep/upload-attempt.json`; do not repeat an uncertain upload.
No upload completion, Apple processing or tester availability is inferred from
validation alone.

## Upload completed

At **10:49:57 UTC / 21:49:57 AEDT**, the single direct Apple upload returned
**UPLOAD SUCCEEDED with no errors** for the exact **17,343,327-byte** IPA.
Delivery UUID: **`3b489589-99f2-479a-925c-79c4216fb161`**.
Receipt: `release-prep/upload.json`. Do not repeat the upload. Apple processing
and existing internal-group availability are being checked separately.

## TestFlight available — final checkpoint

At **10:54:06 UTC / 21:54:06 AEDT**, Apple confirms exact build
**0.2.3 (75)**, ID `3b489589-99f2-479a-925c-79c4216fb161`, as
**VALID / IN_BETA_TESTING**. Delivery is **COMPLETE**, with no errors,
warnings or informational issues. It is already available to existing internal
groups **Team (Expo)** (`9c537271-fd52-413a-887d-fe95079a0086`) and
**Early Birds** (`5110f712-26d2-4151-b516-797adc018528`). No group/tester changes
or duplicate upload were needed. External state remains
READY_FOR_BETA_SUBMISSION; this does not claim external-beta approval.

The same final readback confirms App Store 0.2.3 still selects **build 74**,
WAITING_FOR_REVIEW, AFTER_APPROVAL unchanged. Public 0.2.2 (58) remains
READY_FOR_SALE. No App Review, backend, public privacy, GitHub or commercial
mutation was performed for this TestFlight-only clock update.

Update to **0.2.3 (75)** in TestFlight without uninstalling. Automated/frozen
browser, native model, packaging and Apple acceptance are complete; physical
device rendering and retained-record acceptance remain pending as described
above. Timestamped `release-prep/apple-status-*.json` receipts preserve the final
Apple response separately from the upload receipt.

## App Review replacement — separately authorized

The owner subsequently asked whether the pending review build could be
replaced and explicitly confirmed after being told withdrawal restarts review.
Root recorded fresh public-review authority separately; no historical
TestFlight-only approval receipt was edited.

Read-only artifact/source and public privacy checks passed. App Store Connect
still selected build 74 in WAITING_FOR_REVIEW before the operation. One PATCH
with canceled=true withdrew old submission
`eb4b85e6-0f3f-4ec6-97ce-2b20f0e796d7`; Apple's terminal result was COMPLETE
with the sole version item REMOVED and the version DEVELOPER_REJECTED. The
helper was corrected to recognize this observed response while still rejecting
approved, unrelated or multi-item outcomes; no cancellation was repeated.

Exact existing build **75**, `3b489589-99f2-479a-925c-79c4216fb161`, was selected
for version `c76215c3-f614-4d15-a1b6-ae28cab3372b`. Only the build number and
clock sentence in review notes plus the clock bullet in What's New changed.
All other metadata, 12 screenshots/order, private review/contact fields, privacy
links, AFTER_APPROVAL and public 0.2.2 (58) passed preservation checks.

New submission `12dd48a3-eaff-4479-8206-d1947fb6b43b` contains one intended
version item. Submitted **2026-10-14T11:20:18.730Z**; fresh readback at
**11:20:22.143Z** confirms both version and submission WAITING_FOR_REVIEW,
selected build 75 and AFTER_APPROVAL. Approval/public release is pending.
No rebuild/upload, backend/provider change, new signing operation or GitHub
publication occurred in this follow-up.

Evidence: `work/ai-24h-clock-release-20261014/review/` contains baseline,
root-approval/root-readiness, individual write-attempt journals, readbacks and
minimal review metadata. Public support/privacy recheck:
`work/ai-guidance-release-20261014/review/public-check-1791976602175.json`.
All previously recorded native/live-provider, screenshot currency and dense
label limitations remain; App Review submission is not native acceptance.
