# Additional energy fixes — 30 October 2026

Status: fixes, frozen verification, local store build, Apple upload/processing and
**App Review submission for0.2.10(96) are complete**. Fresh10:42:25UTCreadback:
WAITING_FOR_REVIEW. The previous94review was replaced; public0.2.9(90) and
AFTER_APPROVAL release mode are unchanged. No backend change was needed.

## Findings and scope

| Remaining cause | Corrective change |
| --- | --- |
| The active phone app rerendered its root every second even on Settings/Growth or with no running feed. Each render also projected shared records, sorted history, calculated statistics and rebuilt the minimized AI input. | `useForegroundClock` updates on minute boundaries normally and on second boundaries only while Today's running-feed timer is visible without an editing/confirmation sheet. Initial display and foreground return refresh immediately; inactive/background/unmount cancels scheduled work. |
| Retryable AI transport failures, including unavailable service and rate limiting, continued at the healthy four-second polling cadence. Fast repeated failures could reach approximately 900 status requests per foreground hour until job expiry. | Consecutive failures now wait 4, 8, 16, 32, then at most 60 seconds. A valid task status restores the ordinary four-second cadence. A meaningful new request identity resets its retry counter. The same backoff applies to existing retryable preparation/reconciliation paths. |

The display clock does not supply saved record timestamps. Family polling,
refresh controls, durable operation IDs, successful-server-save ordering,
first-deletion semantics, permission checks and acknowledgement handling are
unchanged. AI retries retain the same persisted task and pending presentation;
backgrounding still stops polling/aborts only phone transport, and foreground
return checks the same task immediately. Authentication and terminal failures
remain terminal rather than entering an endless retry loop.

The audit did not find another unbounded background request loop in the inspected
phone hooks. Family writes already stop dispatching outside the foreground;
already-started reads may finish bounded persistence. Cancelling all such work
would risk acknowledgement handling and is not part of this correction. Existing
build 95 Widget/Watch publication coalescing and lifecycle controls are retained.

## Verification and limitations

- Coordinator suite: `node --import tsx --test src/aiSleepJobCoordinator.test.ts`
  passed **41 tests, 0 failures**. Tests pin all six known transient error codes,
  unknown retryable transport errors, exact delay/cap/reset, preserved task IDs,
  preparation recovery, offline cancellation, background interruption, and
  authentication/terminal outcomes.
- Clock/coordinator focused suite:58passed; frozen `npm run verify`: TypeScript
  plus1,350checks passed. Native model suites:35Watch and30Widget tests passed.
  All three signed targets and exact JS-to-Hermes recompilation were verified;
  successful source/build checks are not Apple acceptance.
- The user confirmed that the directly installed **0.2.10 (95.1)** fix restored
  both Lock Screen Widget rows. That confirms display restoration only. Minute
  rollover, overnight behavior and long-duration energy use were not measured by
  that confirmation.
- These are source-level reductions in unnecessary work, **not a measured battery
  percentage improvement**. The earlier battery screenshot and older CPU report
  do not prove these remaining paths caused all historical background usage.
  Comparable physical-device foreground/background measurements are still needed
  before quantifying savings or calling overnight battery behavior verified.

## Release checkpoint

Candidate96 source tree:`7f09f2372d37edb947a0ccf511613767c4be2052`.
IPA SHA256:`3c045df3a4942e3864a06d746bf607cb01cbad173172ba3e41c06dacc7b9652c`.
Apple build/deliveryID:`373e7684-fbf5-41d6-ab8d-816859877e41`, VALID and
APP_STORE_ELIGIBLE. Submitted10:41:38UTC; new review submission
`1a189c13-9d5e-4ee5-9c85-37151dbc7df7` is WAITING_FOR_REVIEW. Existing94submission
is COMPLETE with its sole item REMOVED. Listing,12screenshots and review contacts
were verified preserved. Release evidence is under
`work/battery-other-release-20261030/` and the manual runbook. This is submission,
not Apple approval or a public release; actual battery improvement remains unmeasured.

## Requirement evidence

| Requirement | Evidence |
| --- | --- |
| “分析并修正其他过去耗电的原因” | `idle foreground clock refreshes immediately and only at minute boundaries`; `App requests second ticks only for a visible running feed on Today`; `AI jobs back off consecutive network_unavailable failures to sixty seconds without replacing the durable job`; `AI jobs reset failure backoff after a valid running status`. |
| Background and task preservation | `foreground clock cancels ticks on background and resumes with current wall time`; `AI jobs suspend failure backoff in background and resume one immediate check of the same job`. |
| “push for apple review” | `review-operator.cjs submit --apply` succeeded; fresh`status`readback10:42:25UTCconfirms96WAITING_FOR_REVIEW, public90unchanged. |
