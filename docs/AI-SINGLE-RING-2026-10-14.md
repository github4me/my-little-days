# Single-ring AI sleep display — TestFlight build 67

Operation date: 14 October 2026, Australia/Melbourne.

## Approved scope

The owner approved the preview and requested implementation and TestFlight, not
public App Store release. The current half-day uses one continuous solid track:
recorded sleep green, AI sleep red and settling-start ranges yellow. Recorded
time visually wins overlaps, while selected details retain original AI endpoints.
The center shows the next AI sleep start and its paired settling start. Endpoint
labels split where needed on narrow screens without changing the times.
Above 1.25× text scaling, inline endpoint labels are omitted; original endpoints
remain in selectable details, and the next-time summary moves below the ring.

Instructions, generation time, consent disclosure/action, state recovery and
revocation are inside initially collapsed **How to use / 使用说明**. There are no
extra main-card hints or temporary debug UI/output. The ring alone breathes while
loading; labels stay static. Completion, backgrounding, unmount and Reduce Motion
stop the animation. No local prediction, manual refresh, model/prompt, backend,
credentials, budget, retention or consent-contract change is included.

Impeccable informed the scoped information hierarchy and loading motion; the
existing typography, Theme, Card and controls remain. No new dependency, global
palette or shipping raster was introduced. Browser finish is accepted; physical
native finish remains **recapture**, not certified by these captures.

## Frozen source

- Version/build: **0.2.3 (67)**. Source staging starts at 66; local production
  auto-increment produces 67 for all Phone, Watch and Widget targets.
- Predecessor build-66 tree: `f45fbe3036632791c6d146baff6820ec1864da5b`.
- Frozen tree: `2f749342cb4d02fbd5a6116f7fdc7f10a4735119`.
- Source archive: `artifacts/MyLittleDays-0.2.3-67-source.tgz`.
- Archive SHA256: `5ade7fbb132ae8c8561f1dbf7ab6f4c4df785e37c86dfb55394bb8ccf074dafc`.
- Exact delta: nine modified files, two new presentation/helper-test files and
  removal of the two retired debug module/test files. The other predecessor
  files are byte-for-byte unchanged; no dirty-worktree sweep.
  Retired debug files are recoverable from the retained build-66 source archive.
- 523 frozen files. Static iOS import graph passed with no unresolved local
  imports, nonliteral imports or unexpected production paths.

Operation evidence and retained logs are under
`work/ai-single-ring-release-20261014/release-prep/`.

## Verification

Before freezing: `npm run verify` passed 1,070 tests; the final label regression
was then added and the scoped AI suite passed **83/83**, with typecheck exit 0.
Final frozen source: `npm run verify` passed **1,071/1,071** with no skipped or
failed tests; scoped AI **83/83**, component browser **28/28**, full-App browser
**3/3**, privacy browser **5/5** passed. The existing general browser regression
also passed. Browser records/responses are synthetic with external network
blocked. The frozen browser receipt verifies all 523 manifest hashes before and
after execution and retains 31 hashed captures. Native acceptance is separate.

- Frozen browser receipt SHA256:
  `5e4346a70e002d7f9e622b683502ddc3d65fd3b734b635fc5b85a2a30bca412a`.
- Frozen AI-client receipt SHA256:
  `2af99f58dc57de5258c8bffe13f9ba00ea03902e9c8478703829751486053945`.
- Independent frozen-source review accepted the exact 13-path delta with no
  blocking findings; the signed artifact is checked separately below.

| Requirement | Evidence |
| --- | --- |
| “真实记录优先（推荐）” | `single ring subtracts recorded sleep from AI arcs while retaining original selectable endpoints` |
| “有颜色后各时段用连续有色实线即可” | `ready-single-solid-track-shows-next-sleep-and-settling-with-original-times` |
| “各项起始点标上时间” | `narrow settling range labels split into both exact endpoints alongside predicted times` |
| “环中间写下次睡眠预计开始时间，下面小字写哄睡起始时间” | `next sleep and its settling start come from the earliest strictly future AI period` |
| “不要保留任何提示” | `main-content-is-ring-and-collapsed-help-with-no-unsolicited-hints-zh-Hans` |
| “移除debug信息” | `AI hook presents API failure without exposing debug payloads`; `debug-never-renders-even-when-ready-payload-is-supplied` |
| “最好在losding时，光环有呼吸效果” | `loading-breathes-only-the-ring-then-stops-on-ready-without-stale-forecast`; `loading-respects-reduce-motion-and-live-preference-changes` |

## Release status

Local production archive succeeded. Actual IPA inspection passed for all three
Store-signed 0.2.3 (67) targets, production public configuration, runtime 0.2.3,
demo off and OTA disabled. The original source/Hermes binding and absence of AI
debug markers were checked in the signed bundle; all three dSYM UUID sets match.
Watch Swift tests **35/35** and Widget Swift tests **10/10** passed.

- IPA SHA256: `ee92ac332b26d00989b066bc428b0e140c162d0bd1095765ccb546113bc13c4f`.
- Signed Hermes SHA256: `968bc5332487418a9ff9ca6a01af9646fe495b472931f936d1ad183dd79b0129`.
- Archive: `~/Library/Developer/Xcode/Archives/2026-10-14/MyLittleDays 2026-10-14 06.53.30.xcarchive`.
- EAS temporary keychain/profiles and the operation's three temporary certificate
  copies were removed; existing managed credentials were unchanged.

Independent final artifact audit passed, including the exact signed IPA/Hermes
bytes, frozen source bindings, all three targets and symbol UUIDs. Apple
validation passed without errors at **20:00:58.972 UTC, 13 October 2026**
(07:00:58 AEDT, 14 October). The single exact-IPA upload succeeded with no errors
at **20:04:47.337 UTC** (07:04:47 AEDT), delivery
`d37dfdd7-7b46-4e65-976d-73f14c147a4c`. Do not re-upload this delivery.
Final Apple readback at **20:08:14.470 UTC** (07:08:14 AEDT) confirms delivery
**COMPLETE**, no errors/warnings, and **0.2.3 (67)** **VALID / IN_BETA_TESTING**.
It is available in the existing internal **Team (Expo)** and **Early Birds**
groups. External state remains **READY_FOR_BETA_SUBMISSION**; no external review
or group change was requested/performed. Evidence:
`release-prep/upload.json` and `release-prep/apple-status-1791922094470.json`.
Only the working checkout's iOS build-number bookkeeping advanced 66→67 after
upload; immutable source/archive/IPA remain unchanged. Public **0.2.2 (58)**
remains **READY_FOR_SALE**; no public release was performed.

| Requirement | Evidence |
| --- | --- |
| “直接改并提交到testflight” | `node work/ai-single-ring-release-20261014/release-prep/apple-upload.cjs upload` exit 0; exact build 67 `VALID / IN_BETA_TESTING` in `apple-status-1791922094470.json` |
| Frozen verification | `npm run verify` exit 0, 1,071/1,071 tests; scoped AI, browser and native logic results above |

Physical iPhone 11 was available at preflight, but no data-bearing app was
replaced/reset and no real family records were sent to the provider for testing.
Physical iOS rendering, VoiceOver, real Dynamic Type, background animation and
live AI acceptance remain pending. No Simulator acceptance is substituted.
