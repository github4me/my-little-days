# AI enable recovery — 31 October 2026

Status: client fix implemented and **0.2.11 (97) available in TestFlight**.
Apple readback22:38:15UTC confirms delivery COMPLETE, build VALID and
IN_BETA_TESTING in the existing Team(Expo) and Early Birds internal groups.
No backend deployment or App Review change in this task.

## Confirmed findings and change

Enabling AI after a prior disable could race the automatic reconciliation of
the same pending consent revocation. Both callers could issue server cleanup,
and a failed second request was presented as a local settings-save failure.

The hook now shares one scope/authority/generation-specific cleanup promise,
including durable local acknowledgement. It rechecks pending state before sending
cleanup and waits for acknowledged cleanup and a durable enable write before
enabling predictions. Same-turn Enable taps also share one operation. Context
changes abort transport and prevent late completions from enabling or publishing
errors in another account, family or unmounted component.

Enable failures distinguish connection/service unavailability, expired sign-in,
changed account/family access and local persistence. English and Chinese copy is
short, actionable and contains no raw server/device diagnostics. The existing
inline error and native-style sign-in action are retained; no new modal is added.

The production log around the reported event also contained a ten-second AI job
claim database error. It does **not** identify the consent DELETE as the failing
endpoint or establish the exact SQL lock owner. This client fix addresses a
confirmed race and misleading error; it does not claim to resolve every possible
server outage. No production data or auth settings were reset.

## Verification

- Hook suite: 55 passed, including 17 added regression cases.
- Read-only code/test review: no implementation blocker; the initially identified
  deferred-local-acknowledgement test gap was closed for account change, family
  change and unmount.
- Frozen `npm run verify`:1,367 checks passed,exit0. Frozen browser suite:80
  scenarios passed,exit0. The main reviewer inspected pre-retry English/light
  and Chinese/dark connection-error screenshots at320px; no clipping found.
- Local signed build passed35Watch/30Widget native tests. Allthree targets,
  frozen source, actual production JS/Hermes equality and dSYM UUIDs verified.
  Apple validation/upload both exited0 with no errors; processing completed.
- Native SecureStore behavior and successful AI enable on the affected physical
  phone are not yet device-verified. Synthetic tests do not establish that.

## Requirement evidence

| Requirement | Evidence |
| --- | --- |
| “fix” | `AI consent enable shares setup revocation and acknowledgement before one durable enable`; `AI consent enable coalesces same-turn taps into one local write and one prediction`. |
| “fix” | `AI consent network_unavailable preserves pending revocation and recovers on explicit retry`; `AI consent late acknowledgement after account change cannot enable the old scope or publish errors`. |
| “push to testflight” | Apple build `c45d1b20-1f7f-48b5-95b4-5911e81cf618` is VALID/IN_BETA_TESTING for0.2.11(97). Public0.2.10(96) remains unchanged. |

Release evidence directory: `work/consent-release-20261031/`.

Frozen source tree:`ba4f902e2e8e9cb2e9cec746cf23d41bf9d683b4`; source archive SHA256:
`e4dd315ce0605b96263574c57fe315bd90f9bcc0b3a67139b3ae82f634183850`.

IPA SHA256:`ba36cabbe8134b017a26123322c5803d857d860c17bb302981df92067eb83425`.
Hermes SHA256:`aa41f7344164e60ce52cffda067c254d9a289f1f0442d53b09793fb309b386a1`.
Three temporary signing copies and temporary local keychain/profiles were
cleaned; managed signing credentials were not changed. No cloud build was used.
The user must update the affected phone and exercise Enable AI to confirm native
incident recovery; successful tests and TestFlight availability do not prove it.

## Follow-up: failure reported on installed 97

At 12:48 Melbourne on31October, CoreDevice readback confirmed the connected
iPhone14ProMax has0.2.11(97). The user reports that Enable AI still fails. This
supersedes the earlier unknown-installed-version checkpoint; it is not evidence
that the incident is resolved.

Read-only production Log stream shows repeated AI Claim database errors at
01:33:27,01:47:04 and01:47:24UTC, taking10011–10020ms. Ordinary family reads in
the same window succeed. A metadata-only SQL Query Editor sample at01:51:22UTC
found no active application blocker; the previous30minutes peaked at89.55%
log-write utilization,5.32%CPU and0%dataIO. Peaks do not prove a continuous
capacity problem or identify a blocking operation.

Source audit against recorded deployed4699aec confirms explicit consent Cancel
still loads all matching jobs and bulk-deletes diagnostic payloads in one global
AI transaction. Unlike bounded hourly cleanup, interrupted Cancel rolls back its
entire progress. This is a concrete contention risk, but the current logs omit
Cancel/Revoke timing and cannot yet tie the reported tap to that operation.
Do not clear local consent state, return success before required cleanup, remove
authorization guards or claim the live holder was identified.

A fresh Enable tap and its current error wording were requested to correlate
with the live stream. App-scoped native log collection was unavailable without
administrator privileges; no privilege/authentication change was made. No code,
deployment, data or Apple release change was made during this follow-up.
