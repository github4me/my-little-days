# Sliding sleep clock — TestFlight 0.2.3 (72)

## Approved scope

The user approved implementing the sliding clock preview and uploading to TestFlight. This task does not authorize a public App Store release, backend deployment, AI prompt change or expanded data sharing.

- Twelve local clock hours, moving forward in four-local-hour steps to include current and next AI sleep when possible while keeping Now visible.
- The screenshot case at 11:35 with next sleep at 14:00 and settling at 13:45 moves from 00:00–12:00 to 04:00–16:00.
- Retain the display window through noon, midnight, loading and error while it still contains Now. Cross-date headings identify both dates.
- Recorded green ranges remain visually authoritative. Selected details retain complete original timestamps, including clipped periods.
- A bounded 350 ms transition moves the projection. Reduce Motion, collapsed content and inactive/background state use the target directly.
- No new controls, debug copy, local prediction, provider requests or changes to AI expiry. Only time-window state is retained, not predictions or records.

## Source boundary

The release is based on immutable build 71 tree `51a438b896839038194560b1dc4f6a4baf1c05de`, not a bulk copy of the dirty checkout. Exact reviewed overlays: `app.json` release bookkeeping; `src/aiSleepDial.ts`; `src/aiSleepDial.test.ts`; `src/sleepGuidanceTimeline.ts`; `src/sleepGuidanceTimeline.test.ts`; `src/useAiSleepDial.ts`; `src/SleepGuidanceSection.tsx`; `src/AiSleepGuidanceRing.tsx`; `tests/ai-sleep-browser.mjs`; `tests/ai-sleep-app-browser.mjs`. New source files are the selector, selector tests and display hook. No removals.

Operation evidence: `work/sliding-clock-20261014/release-prep/`. Frozen tree `da211f246f6e796adfc688bca16676229904b1a7`; source archive SHA256 `556d1ba41874e5e0bafec40532455d0de175328c43220ff8a46b2ad51cf5c64c`. The 527-file snapshot has ten overlays, three additions and no removals; all 517 other predecessor paths are unchanged. Local EAS may auto-increment only the operation-owned staging build number from 71 to 72; the immutable tree/archive remain authoritative.

Fresh frozen gates passed: `npm run verify` 1,099 tests across 14 suites; focused AI/client 153; component browser 57; exported App browser 3; privacy-link browser 5. All completed with exit 0 and no failed/skipped/cancelled tests. Receipts bind exact source hashes before/after checks. Root reviewed all 15 required fresh frozen captures in a bounded second pass; no additional UI edits were needed. Signed archive and Apple receipts remain separate.

Independent source audit verified every archived file against its SHA256/Git blob and rebuilt the 161-file iOS dependency graph. Only approved source paths are present; no tests or local-prediction modules entered the app graph. Fresh native post-install model checks also passed: Watch35 and widget10, zero failures. These are model tests, not device UI acceptance.

## Verification before freeze

- TypeScript check passed.
- Selector / timeline / ring presentation: 56 passed, 0 failed.
- Component browser: 57 scenarios passed, including nine sliding-window cases.
- Full exported App browser: three scenarios passed against an isolated export with family endpoints/IDs blank and demo mode disabled.
- English, Simplified Chinese and Traditional Chinese; light/night; narrow phone and tablet widths; large-font branch and Reduce Motion checked. Browser captures are web regression evidence, not native screenshots.
- Independent production and assertion-quality review found no blocker. One missing current-only crossing case was added before freeze. All 22 new domain tests assert meaningful values/structures; no assertion-free or trivial-only cases.
- The optional static source/test pairing analyzer could not run because `tree-sitter-language-pack` is absent. No coverage percentage is inferred.

| Requirement | Concrete evidence |
| --- | --- |
| Current sleep alone can move past noon | `current sleep alone advances the dial when its remaining duration crosses noon` |
| Current plus next sleep, not the final sleep of the day | `current sleep and the first upcoming sleep shift the dial together past noon`; `unsorted whole-day periods select the first future sleep not the last sleep` |
| No boundary reset or lost selection | `sliding-noon-clock-and-status-changes-retain-window-and-original-selection`; `sliding-midnight-keeps-next-day-range-and-true-original-times` |
| Exact times and DST | `explicit sliding bounds reproject original records without changing daily statistics`; `sliding dial clock labels retain real daylight-saving elapsed ratios` |
| Animation completes and respects lifecycle/preferences | `sliding-window-transition-finishes-without-clock-rerender-restarts`; `sliding-window-skips-transition-when-reduce-motion`; `sliding-window-skips-transition-when-background` |

Commands: `npm run typecheck`; `node --import tsx --test src/aiSleepDial.test.ts src/sleepGuidanceTimeline.test.ts src/aiSleepRingPresentation.test.ts`; `AI_SLEEP_SCREENSHOTS=work/sliding-clock72/ui-browser node tests/ai-sleep-browser.mjs`; `SLEEP_WEB_ROOT=work/sliding-clock72/web AI_SLEEP_APP_SCREENSHOTS=work/sliding-clock72/ui-app node tests/ai-sleep-app-browser.mjs`.

No-new-request evidence is the display-only call graph and unchanged parent AI lifecycle. The isolated browser audit checks action callbacks, not live provider usage.

## Native and distribution status

At preflight the paired iPhone was available but locked (CoreDevice 10003 / RemotePairing 1016). No install, uninstall or data reset was attempted. Physical-device animation, suspension and runtime timezone changes remain acceptance gaps; no simulator or web result is represented as native acceptance.

Build 71 was already VALID / IN_BETA_TESTING in both existing internal groups. Candidate 72 was absent. Production config, runtime 0.2.3, OTA disabled and the three active Store signing profiles were checked before starting the local candidate. No cloud build or paid workflow is used.

Local Store archive/export succeeded. Phone, Watch and widget are all version0.2.3/build72, with matching existing Store profiles, signatures and symbol UUIDs. Production config, coffee feature, demo disabled, runtime0.2.3 and OTAoff passed exact-artifact checks; all 527 frozen and 449 packaged source files are bound. Source/feature inspection and signed Hermes include the new selector/display hook while retaining the existing consent, privacy and safe failure messages.

- IPA: `artifacts/MyLittleDays-0.2.3-72.ipa`, SHA256 `439baa1ec160d63ff4b0441b228e52bbbcd3690124b62f5cbc07104e4261e50d`.
- Embedded Hermes SHA256: `3b4c2627b20565c5ae12ca72ab3cab4d3fadd480a194f731c7b2e2489958e5df`.
- dSYM: `artifacts/MyLittleDays-0.2.3-72.dSYM.zip`, SHA256 `7dd309588908ae92c3f137f682f9021fca05eea6ced5abf868e5baf07384402f`.
- Xcode archive: `/Users/chao/Library/Developer/Xcode/Archives/2026-10-14/MyLittleDays 2026-10-14 12.08.46.xcarchive`.
- Root UI acceptance SHA256: `f1e91bf8d11089d77001a119b5186dbb192d655634b79164a0a5b6792b65d2c7`.
- Feature inspection SHA256: `9587e7c0ea2229f27bf1602f190117e56e66b5404e801d9aab5ed5253eb03fd9`.

Three operation-owned temporary signing copies were removed after verification; original managed credentials remain. Temporary EAS keychain/profiles were absent after the completed build. Independent final review reverified the actual IPA bytes, all three signatures/profiles/entitlements, archive and dSYM UUIDs, production flags, compiled feature markers and source-bound acceptance; no TestFlight blocker was found.

Apple validation passed at **14 October 01:16:22.288 UTC** with `VERIFY SUCCEEDED`, no errors. One upload of the exact IPA above succeeded at **01:20:02.099 UTC**, `UPLOAD SUCCEEDED`, no errors. Delivery UUID: `778c116a-52b8-4ec8-98b0-0de668fdc5e8`. The upload-attempt marker and successful receipt are retained; **do not upload again**. Temporary submission-key copies were removed by the uploader's cleanup path. Checkout build bookkeeping is now72; release input remains the immutable frozen tree.

Apple readback at **01:20:15.927 UTC** confirms delivery **PROCESSING**, with no errors/warnings; build72 is not yet indexed or tester-confirmed. Upload is complete; processing, tester availability and physical-device acceptance are not claimed. Public 0.2.2 (58) remains READY_FOR_SALE and unchanged.
