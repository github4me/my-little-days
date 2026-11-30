# Sync request reduction — TestFlight 93

## Scope

Owner requested publication after the request-reduction and lock review. This
release is TestFlight-only, version **0.2.9 (93)**. It does not redeploy the API,
replace App Review build 90, change public build 87, enable OTA, alter AI capture
or quota, or change family/account lifecycle semantics.

The backend lock separation was already deployed at
`4699aecec152c12a3c375c4d72975bae168262a6`. The highest-impact remaining lock risks
are listed in [the lock review](SYNC-LOCK-REVIEW-2026-10-29.md); this client release
does not remove those correctness locks or claim to solve every server delay.

## Frozen client

- Base: released 92 source tree `3d0a341d23d542d1da897a51c34101b9b7f03397`.
- Candidate: `3d979bfcefc7ce71154e44355c27e9f7c0d21807`, 543 files.
- Exact overlays: `src/family/useFamilyPilot.ts`, `src/useAiSleep.ts`,
  `src/useAiSleep.test.ts`, `tests/family-controller.mjs`, and isolated build-number
  staging in `app.json` (92, incremented locally to 93 by the production profile).
- The dirty working checkout and old local app version are not the release input.
  No backend, widget, Watch, package dependency or UI-design change is included.
- Verified-family periodic polls omit redundant `/me`; full and scoped reads use
  conditional validators while preserving fresh server authorization. Foreground
  and explicit account recovery remain complete checks.
- Matching pending session probes are coalesced. In-flight failure cannot satisfy
  an explicit refresh. Durable follow-up writes drain at most three passes under
  the same sync round, preserving operation IDs and denial precedence.
- AI capability recovery with valid access avoids a full family refresh and
  coalesces retained callbacks without repeating completed generation.

## Preflight / verification

10:04:26 UTC: read-only Expo and Apple checks confirmed the five expected
production API/auth/demo fields, bundle `com.littledays.babylog`, app 6809826484,
latest TestFlight 92 VALID/IN_BETA_TESTING, next build 93. Public 0.2.8 (87) remains
READY_FOR_SALE and review 0.2.9 (90) WAITING_FOR_REVIEW, both AFTER_APPROVAL.

The prior local review passed typecheck and 1,292 tests, including 271 controller
tests. Frozen release verification, local archive, signed Phone/Watch/Widget and
Hermes checks, Apple upload/processing and internal-group availability are pending
at this checkpoint. The release helpers and sanitized receipts are in
`work/sync-reduction-release-20261029/`; the immutable source and signed outputs
are retained in `artifacts/`.

Physical two-phone synchronization latency, native offline/reconnect behavior and
device acceptance are not yet measured. Automated tests and a TestFlight upload
must not be reported as proof of those outcomes.

## Frozen verification — 10:09:35 UTC

The exact candidate passed `npm ci`, strict typecheck and all **1,292 tests**,
including all 271 family-controller cases, zero failures/cancellations/skips.
The verification log SHA256 is
`c96b82a8ab522abe759a98a97cd9a1008178d52aa401c55ee28991cdda89aa37`.
Source archive SHA256:
`68a9cd60642bb98819f876cf38b2594b5646ddaf19f4f3d1d1f45a31302914d5`.
An initial read-only Apple preflight timed out before freezing or uploading;
the retry completed at10:07:24UTC with all original target/build safeguards intact.
An early verification invocation stopped before executing tests because the
preflight had not yet created its manifest; the completed run above used the
finished immutable manifest. No duplicate candidate or upload was created.

Local production archive is now starting. Native archive acceptance and Apple
delivery/availability remain pending.

The local post-install checks passed35Watch+21Widget Swift tests, zero failures.
Expo Doctor remains19/21: the existing legacy `splash` schema warning and Expo
patch-version differences. Dependency versions were not upgraded or checks
suppressed for this scoped release. The Xcode Release archive continues; these
checks do not constitute physical-device acceptance.

## Signed archive acceptance — 10:17–10:18 UTC

Local archive completed10:17:12UTC. Signed Phone, Watch and Widget all identify
0.2.9(93), retain the existing distribution profiles, expected App Groups and12
localizations. Runtime0.2.9, production API/auth IDs, demo0, coffee enabled and
OTA disabled were verified in the actual IPA. New sync/AI module assertions and
the retained pull-to-refresh/widget/collaboration checks passed against the
production JS; recompiling it produces byte-identical signed Hermes bytecode.

| Artifact | SHA256 |
| --- | --- |
| Signed IPA | `2fb3b6376df0ca096f5944de6254a1d95fad0fe2f677f8f52d284c482dee9080` |
| Signed Hermes | `c4b8a5814188c7a3dc9a1232592de6443c7f3ac7e5ad02767319d1e8658a0be3` |
| dSYM ZIP | `99ec565a08e8dc9b7dd000f833f7b39fb20cb686869bf9b153fc476927953e06` |

All three executable UUID sets match the archive and retained dSYMs. Cleanup
removed only this build's three temporary certificate copies; EAS removed its
temporary keychain/profiles. Managed credentials and prior artifacts remain.
Some dependent check commands were invoked before the inspection receipt existed;
they failed closed without mutation and were rerun successfully after inspection
completed. No source, assertion or target safeguard was relaxed.

Fresh Apple preupload readback10:17:23UTC confirmed build93 absent, review90 still
WAITING_FOR_REVIEW and public87 READY_FOR_SALE with unchanged relationships and
release types. Direct Apple validation is running; upload and processing are not
yet claimed.

10:20:44UTC: Apple altool validation succeeded with no errors and exit0 against
the inspected IPA SHA256. One upload has now been started; do not repeat it
without checking its delivery outcome. Apple processing and internal TestFlight
availability are still pending.

10:22:50UTC /21:22:50Melbourne: one Apple upload succeeded, exit0/no errors,
delivery `fc94859e-64d5-4575-83a0-a2e3ffb560b0`. The upload SHA256 matches the
inspected93IPA. Processing and existing internal-group availability are being
checked; no repeated upload or App Review change was made.

## Delivered — 10:26:39 UTC /21:26:39 Melbourne

Apple delivery/build `fc94859e-64d5-4575-83a0-a2e3ffb560b0` is COMPLETE with no
errors/warnings. **0.2.9(93) is VALID / IN_BETA_TESTING**. The two existing internal
groups, Team(Expo) and Early Birds, were attached and read back successfully; no
new group, external beta review or public release was created.

Review0.2.9(90) remains WAITING_FOR_REVIEW and public0.2.8(87) READY_FOR_SALE with
the same build relationships and release types. No backend deployment was
performed in this client release;4699aece remains the previously deployed backend
fix. Source tree/archive, signed IPA/symbols, verification receipts, Apple delivery
and temporary-credential cleanup are retained for reproducibility. This task did
not publish client source to the separate backend GitHub branch.

Release complete for existing internal TestFlight testers. Both phones should
install93 before assessing synchronization. Signed-in two-phone latency, actual
offline/reconnect behavior and physical-device acceptance remain unverified.
