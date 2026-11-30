# AI timeout release — 14 October 2026

## Approved scope

The owner requested a one-minute AI timeout and TestFlight upload, then clarified:
“各阶段各限 1 分钟，不要求总计 3 分钟”.

Three AI-specific deadlines are 60 seconds: app prediction HTTP, server generation
(including any output-repair attempt), and provider network. They are nested, not
three serial minutes. Existing authentication, other API deadlines, retry counts,
model, consent, data contract, records and UI remain unchanged. The separate
brain-icon/button-placement HTML preview is not included in this timeout release.

The client is prepared from immutable build 67, with only `app.json`,
`src/family/api.ts` and `src/familyApi.test.ts` overlaid. Backend publication is
separate and is limited to the two timeout literals in `SleepAiService.cs`.

## Verification

The focused client run completed successfully:

```sh
node --import tsx --test src/familyApi.test.ts src/aiSleep.test.ts src/aiSleepCoordinator.test.ts src/useAiSleep.test.ts
```

Passed: 88, Failed: 0, Skipped: 0. The regression
`AI requests time out after one minute without automatic retries` covers stalled
HTTP responses and stalled JSON bodies, cancellation, timer cleanup and one send.
The existing route table preserves non-AI budgets and the independent token cap.

Fresh frozen-source checks passed: `npm run verify` 1,072 tests across 14 suites;
the expanded AI/client suite 101; component browser 28; App browser 3; privacy
browser 5. All reported zero failures/skips. The 31 browser captures and all 523
frozen source hashes were verified. See
`work/ai-timeout-release-20261014/release-prep/ui-acceptance.json` and
`work/ai-timeout-release-20261014/frozen-browser-verification.json`.

These are synthetic/mocked checks, not live-provider or real-family acceptance.
Prior local 167 focused server tests are recorded in
`work/ai-timeout-60s-20261014.md`; deployment CI is a separate checkpoint.

## Release status

Target: TestFlight 0.2.3 (68). Fresh Apple preflight confirmed candidate 68 absent
and the five resolved production public configuration fields exact. The immutable
source tree is `01086e85518efc83eb5a8f994907ca17fbbc0ae0`, source archive SHA256
`23e0258eaa6e36be4536a6102d2ab210250afbe31adc71db013c7ea9c317efbf`.
The local Store archive completed successfully. Phone, Watch and widget targets
all identify as 0.2.3 (68); signatures, production configuration, OTA-off, actual
Hermes bundle flags and all three dSYM UUID sets passed. IPA SHA256:
`15aa6adaadb3e8f87f483fb68ef24b4ad476e65a84cd12a4baa1a33e96e4bf70`.
Embedded JavaScript SHA256:
`a026d8ea6625fe4c38cdf6fd4b58d8b807b49c29f5bfd3e80a15dc4eeb62fb96`.
Only operation-owned temporary signing copies were removed; managed credentials
are unchanged.

[Backend deployment](AI-TIMEOUT-BACKEND-2026-10-14.md) completed successfully for
commit `46a50aa9d1987d8f69c5e6c7f727893a72c54884` in workflow 38464800939, all
five jobs passed. API 435 / SQL 80 tests passed, zero pending/applied migrations.
No provider settings, budget, retention or credentials were changed.

Apple validation completed at **2026-10-13T20:55:19.860Z**, exit zero with no errors.
The single upload succeeded at **20:57:53.954Z**, no errors; delivery UUID
`1433ec6d-fa4e-4e67-ac8c-b94b14541faf`. First readback at **20:58:15.222Z**
reported PROCESSING, no errors/warnings. Do not repeat this upload.
Checkout build-number bookkeeping advanced 67→68 after upload success; the
immutable source archive, acceptance and signed artifacts remain unchanged.

Final Apple readback at **2026-10-13T21:00:57.287Z** confirmed delivery COMPLETE,
no errors/warnings, and **0.2.3 (68) VALID / IN_BETA_TESTING** in the existing
internal **Team (Expo)** and **Early Birds** groups. External state remains
READY_FOR_BETA_SUBMISSION; no external review or group setting was changed.
Physical-device and authenticated live-AI acceptance remain pending. Public
0.2.2 (58) remains READY_FOR_SALE.
No public App Store release is authorized by this operation.
