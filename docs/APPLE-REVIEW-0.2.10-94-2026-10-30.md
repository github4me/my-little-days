# App Store review — 0.2.10 (94)

## Request and live state

Owner requested the latest client for Apple review on 30 October 2026 Melbourne.
Fresh Apple readback on 29 October at 20:26 UTC showed **0.2.9 (90) already
READY_FOR_SALE**, with no active review submission. Therefore TestFlight 0.2.9
(93) cannot replace that released version. This operation packages the exact
93 functionality as **0.2.10 (94)**, with version metadata changes only.

Target: Apple team `A9974KXQ4G`, app `6809826484`, bundle
`com.littledays.babylog`. Public version `b55cdf56-8504-4845-86c2-3183e44911b7`
and build `b9649873-89b2-499b-9bfc-f3e1f3591fa9` must remain unchanged.
The new version retains `AFTER_APPROVAL`, the existing automatic release policy.
No cancellation, backend deployment, infrastructure/settings change, OTA update,
privacy declaration change or in-app-purchase resubmission is part of this task.

## Frozen release input

- Base: released93 tree `3d979bfcefc7ce71154e44355c27e9f7c0d21807`.
- Candidate: `f48c234429f6e1dcf982fece429243224fa84027`, 543 files.
- Only changed files: `app.json`, `package.json`, `package-lock.json`.
  Marketing/package version is 0.2.10. Staged iOS build93 increments locally to94
  using the existing production EAS profile. Dependency versions are unchanged.
- Source archive SHA256:
  `73ecdb92189a8546b995bc5b40fc698afca1ab7f50adf9f9a923a277212c2fe8`.
- Every other file was checked byte-for-byte against released93. The dirty
  checkout and its older app version are not the build input.

Production environment is Expo `expo4chao/little-days`; five API/auth/demo fields
were freshly verified. Store distribution, production channel, demo0, coffee
enabled and OTA disabled remain required. Use local EAS24.8.0/Xcode26.5, never
a paid cloud build. Retain existing Phone/Watch/Widget profiles and App Groups.

The scoped changes retained from93 reduce redundant family identity/snapshot
requests, coalesce recovery, use conditional reads, and drain queued writes with
bounded retries while retaining server authorization, operation IDs, receipt
reconciliation and revocation checks. Today pull-to-refresh covers sleep/feed
only; periodic full-family synchronization is preserved. No physical two-phone
latency improvement is claimed without measurement.

## Submission procedure and evidence

Local operators and sanitized receipts: `work/sync-store0210-release-20261030/`.
Immutable source, IPA, symbols and inspections: `artifacts/MyLittleDays-0.2.10-94*`.

1. Freeze and verify all543 files; run the same1,292-test acceptance suite.
2. Locally archive and inspect signed identities/configuration, generated native
   files, production JS/Hermes equivalence, native model tests and dSYM UUIDs.
3. Validate/upload through Apple tooling once; verify the resulting delivery and
   eligible VALID build rather than treating upload as processing completion.
4. In App Store Connect > My Little Days > iOS App, create version0.2.10, copy the
   public listing and ordered12 screenshots, retain private review contacts,
   select94, set the scoped What's New and accurate review notes, and submit the
   sole owned version item. Preserve the current `AFTER_APPROVAL` policy.
5. Read back the exact version/build/review relationship and state; separately
   report waiting for review, approval and public availability.

Review notes retain the previously disclosed unresolved diagnostic-retention
wording discrepancy and unverified native acceptance; no misleading fixed-widget
or measured-performance claim is added. Screenshot/private-contact checks use
checksums and completeness, never save secret credentials or family payloads.

At the source-freeze checkpoint (20:29:35 UTC), verification is running. No build,
upload or Apple review mutation is yet claimed. Physical two-phone latency,
native offline/reconnect, VoiceOver refresh and WidgetKit acceptance remain open.

## Frozen verification — 20:32:18 UTC / 07:32:18 Melbourne

`npm ci` and `npm run verify` passed against the exact543-file freeze: strict
TypeScript and all **1,292 tests**, zero failures/cancellations/skips. Verification
log SHA256 `caaf7f5d2259c5c5d65958ce75c2505f1cf9ee96cf08126ed44333534c1c6006`.
The production profile was checked directly: local app-version source,
production environment/channel and build auto-increment93 to94. Local archive
is now starting; native artifact acceptance, upload and review are still pending.

## Signed archive acceptance — 20:39–20:41 UTC

Local archive completed20:39:54UTC. All three signed targets identify0.2.10(94),
retain existing distribution profiles, expected App Groups and12localizations.
The actual IPA has production API/auth IDs, runtime0.2.10, demo0, coffee enabled
and OTA disabled. Exact source-to-builder checks, retained synchronization/widget/
collaboration guards, and byte-identical production-JS-to-signed-Hermes proof pass.
All executable UUIDs match the archive and retained dSYMs. Native post-install
35Watch+21Widget tests passed. Expo Doctor remains19/21 with the same legacy splash
schema and SDK patch-version warnings; no checks were suppressed or dependencies
upgraded for this release.

| Artifact | SHA256 |
| --- | --- |
| Signed IPA | `49f1dec578eeaa7b3a7ab91b574e091a73d141b5e2c2f1b71f29bfcd023b3873` |
| Signed Hermes | `89a7c1ba2388c5bc6800c7055c9da17c36ee043852778045f90bda4766edbefa` |
| dSYM ZIP | `413622435b74ee8c1d3e6ed72b6d9e8298267d62a08e172ec922b2bf1a9bee81` |

Only this build's three temporary certificate copies were removed; EAS cleaned
its keychain/profiles. Managed credentials and prior release artifacts are intact.
Fresh20:40:05UTC Apple preupload check confirms94 absent and public90 unchanged.
Apple validation is now running. Upload/processing/review and physical-device
acceptance remain separate, pending outcomes.

20:43:02UTC /07:43:02Melbourne: Apple altool validation returned exit0,
`VERIFY SUCCEEDED with no errors`, against the inspected IPA hash. One upload
has started. Do not repeat upload without checking its delivery outcome. Apple
processing and App Review submission remain pending.

20:45:43UTC /07:45:43Melbourne: one upload succeeded with exit0/no errors,
delivery `a368dc95-4b94-4339-8913-f6129492607c`. The upload SHA256 matches the
inspected94IPA. Apple processing is being checked; this is not yet App Review
submission or public availability.

## Apple processing complete — 20:49:24 UTC / 07:49:24 Melbourne

Delivery/build `a368dc95-4b94-4339-8913-f6129492607c` is COMPLETE with no
errors/warnings. Version0.2.10(94) is VALID/IN_BETA_TESTING. The existing Team(Expo)
and Early Birds internal groups were already attached by Apple; no group write
or new group was needed. Candidate receipt binds this exact build to the frozen
source and inspected IPA. Public0.2.9(90) retains its exact build relationship and
AFTER_APPROVAL policy. App Review preflight is running; submission is not yet
claimed.

## Review draft — 20:50–20:51 UTC

Fresh preflight20:50:04UTC confirmed94 is APP_STORE_ELIGIBLE, VALID, not expired,
with non-exempt encryption false and exact app/source/artifact identities.
The existing en-AU listing has12 COMPLETE screenshots and complete review
contacts, with no fixed demo-account credentials. There was no active submission.

Created version0.2.10 `15dd40a9-d9b2-40bf-873a-0710ab133d0d`;20:51:04UTC readback
shows PREPARE_FOR_SUBMISSION/AFTER_APPROVAL. Public90 snapshot remained unchanged.
Metadata transfer is underway. This draft is not yet submitted for review.

## Submitted — 20:55:22 UTC / 07:55:22 Melbourne, 30 October 2026

Apple accepted the sole owned App Review submission. Immediate independent GET
readback at20:55:33UTC confirms **WAITING_FOR_REVIEW** for both version and
submission, with the exact selected0.2.10(94) build.

- Version: `15dd40a9-d9b2-40bf-873a-0710ab133d0d`.
- Build/delivery: `a368dc95-4b94-4339-8913-f6129492607c`.
- Review submission: `b87fa5b2-b954-4d23-b018-8ec413a0b0ff`.
- Sole item: `Yjg3ZmE1YjItYjk1NC00ZDIzLWIwMTgtOGVjNDEzYTBiMGZmfDZ8ODk0MTgxNjA0`.
- Release policy: `AFTER_APPROVAL`, unchanged automatic release after approval.

The en-AU store description, keywords, promotional text, support/marketing URLs,
12ordered screenshots and review contact fields were retained and verified by
readback (contact values never logged; only a comparison hash). What's New and
the3380-byte trimmed review notes describe the scoped synchronization update,
known diagnostic-wording discrepancy and native acceptance limits accurately.
No purchase, privacy declaration, backend, account or production-data mutation
was made. Existing public0.2.9(90) remains READY_FOR_SALE with its original build.

TestFlight94 is already available to the two existing internal groups. This is
**submitted, not approved or publicly released**. Automated1,292mobile+35Watch+
21Widget tests and signed-artifact checks passed; physical two-phone latency and
native-device acceptance remain unverified. Source/IPA/dSYM artifacts and sanitized
Apple receipts are retained locally. No EAS cloud build or GitHub client push
was used.

Final fresh readback20:56:22UTC again confirms WAITING_FOR_REVIEW, exact94build,
sole owned submission and AFTER_APPROVAL; public90 remains unchanged. Completion
receipt: `work/sync-store0210-release-20261030/completion.json`.
