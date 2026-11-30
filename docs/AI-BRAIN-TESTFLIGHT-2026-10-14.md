# AI loading brain and external actions — TestFlight 69

## Scope

Owner requested local TestFlight delivery of the implemented loading brain,
breathing ring, actions outside Help and short `启用AI` / `关闭AI` labels
(English and Traditional Chinese equivalents). The separate consent sheet retains
the existing sharing disclosure and explicit confirmation; closing AI retains
the existing cancellation and stop-sharing behavior. No backend, model, prompt,
timeout, credentials, budget, retention or privacy-contract change.

Only five reviewed overlays over immutable build 68 are included: `app.json`,
`src/AiSleepGuidanceRing.tsx`, `src/SleepGuidanceSection.tsx`,
`src/locales/aiSleepOverrides.ts`, and `tests/ai-sleep-browser.mjs`. Other dirty
workspace changes are excluded. Local Git tree freezing does not publish a commit.

## Frozen source and verification

- Version/build: 0.2.3 (69); staging build 68 is incremented by local EAS.
- Source tree: `7367d51ba25478877c1eaeae7f5a3b23c7421196`.
- Source archive SHA256: `a290829fd72ae45fe9156250cf2c34a5507a152a1bc3a517933bd323d625d97d`.
- All 523 frozen files and the five-file delta independently reviewed; no additions
  or removals. Production import graph excludes local prediction/debug paths.
- Fresh frozen verification passed: typecheck and 1,072 full tests; 101 focused
  AI/client tests; 30 component-browser, 3 App-browser and 5 privacy-browser cases.
- Root inspected fresh loading/ready, Chinese external-action, English and
  Traditional Chinese consent-sheet captures. Reduce Motion, lifecycle cleanup,
  cancel/no-consent, repeated-confirmation and revoke behavior are exercised in
  synthetic browser/source checks.

## Delivery state

Local Store archive and exact-IPA inspection passed for Phone, Watch and Widget,
all version 0.2.3 (69), existing profiles and expected production entitlements.
All 445 packaged files match frozen source plus expected EAS transformations.
Signed Hermes independently confirms loading brain, motion/lifecycle guards,
external actions, explicit consent callbacks, short labels and unchanged 60-second
prediction timeout. Debug/manual-refresh UI remains absent. Native model tests:
35 Watch and 10 widget passed. All three dSYM UUID sets match packaged binaries.

- IPA SHA256: `c5a19aaec6f387540b7c98f0210b808a93dfb4f6bf8f6637634b0d86a268a800`.
- Signed Hermes SHA256: `71666eec9d93b4fc7780ae2d54191c601c963054c4202f62ce06b0e40180ffa4`.
- dSYM zip SHA256: `6650e1e14bebdba3b28653371d7be06788a89493b3070739c2557ff4dd62e0e6`.
- Apple validation passed 13 October 2026 **21:42:19.474 UTC**, no errors.
- Single upload succeeded **21:45:08.096 UTC**, no errors.
- Delivery: `30ec50d0-d4a9-4115-b179-a88be98fcb0b`.
- Latest readback **21:51:27.654 UTC**: delivery PROCESSING, no errors or warnings;
  indexed build/tester availability not yet confirmed. Do not reupload.

Operation evidence: `work/ai-brain-release-20261014/release-prep/`. Checkout build
bookkeeping advanced 68 to 69 only after successful upload. The frozen tree and
artifacts remain immutable. Three operation-owned temporary signing copies were
removed; temporary keychain/profiles were cleaned by EAS. Managed originals remain.

No new manual Azure, GitHub or provider setup is required. Production Expo fields,
Store distribution, runtime 0.2.3, OTA-off and candidate-69 absence were checked
at 13 October 2026 21:27:29.260 UTC. The existing submission key is reused in memory.
No public App Store submission or release is included.

## Acceptance limits

Physical iPhone rendering, native consent interaction, VoiceOver, OS Dynamic Type,
animation performance, installed-app networking, Watch/widget device behavior and
live-provider response are not certified by browser tests or artifact inspection.
Native disposition remains recapture/pending. No data-bearing app was uninstalled,
reset or replaced for this release operation.
