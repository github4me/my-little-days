# Apple Watch implementation and rollout

18 September 2026. Source implementation is present. The user subsequently approved
EAS building: combined iPhone/Watch **0.2.1 (31)** compiled and signed successfully
as build `24af9879-54a8-4044-998a-5ce4197536b2`. The Watch identifier/profile were
configured on the existing Apple team, reusing its distribution certificate.
See the [manual runbook](AZURE-MANUAL-SETUP-RUNBOOK.md) for release evidence. The API/database were subsequently
deployed in [the backend release](APPLE-WATCH-BACKEND-DEPLOYMENT.md); notification
delivery remains disabled. Build 31's TestFlight upload was rejected because its
Watch icon retained an alpha channel (90396/90717). The packaging now composites
the existing artwork onto its blue background and encodes RGB, with regression
checks for alpha, dimensions, artwork preservation and repeatable generation.
Replacement build 32 compiled/signed successfully and was submitted to Apple;
validation is pending at this checkpoint. Its source is published as `502a18f`,
and GitHub CI passed. See the manual runbook for exact build/submission IDs.
Existing installed iPhone
build 30 lacks the Watch changes; successful compilation is not Apple acceptance.

## Implemented

- Native SwiftUI companion: milk feeds (formula, expressed-milk bottles and
  breastfeeding), nappies and sleep. Pumping is excluded. Native lists, navigation,
  compact 5 mL minus/plus adjustment, semantic colours, all 12 supported app locales and
  accessibility labels. The Watch shows the date of cached totals, not yesterday's
  totals as today. Keyed native resources fall back to English; the version 1 wire
  format retains legacy `en|zh` and adds an optional canonical locale.
- Immediate local timer state and protected persistent commands. Sleep shorter than
  60 seconds is cancelled as a likely mistap; exactly 60 seconds remains valid.
  A saved Watch command is distinguished from phone persistence and confirmed sharing.
- Native iPhone inbox survives JavaScript suspension. Stable IDs, atomic phone
  persistence plus receipts, dependency-aware timer completion, duplicate handling
  and explicit scope/generation binding preserve existing recording semantics.
- Account/family/history changes invalidate the Watch context. Unknown access pauses
  it. Family context expires no later than 24 hours after successful phone validation;
  reopening a cached screen cannot extend that lease. Family Watch writes require the
  server's timer-enforcement capability; older/off servers do not enable them.
- Family entry notifications are retired in the 29 September 2026 client: the
  More setting and Watch help are hidden, new opt-in is blocked, and existing
  client attempts to revoke existing device registrations on launch/foreground
  when online. The following describes the dormant implementation, not a current
  user feature.
  Previously, **More → Family entry notifications** was available with a full family:
  milk feeds, nappies and sleep added or changed by other members only. All devices
  belonging to the actor of that operation are excluded, not necessarily the original
  author. Existing care reminders remain separate. Preferences are per installation.
- Generic remote alerts contain no names, email addresses, baby details or record
  content. Opening an alert requires fresh authoritative access, not just cached
  sign-in. Apple decides whether to present a forwarded alert on iPhone or Watch.
- Default-off API registration, encrypted push tokens, bounded transactional event
  and delivery queues, catch-up summaries, retries, provider receipt checks, invalid
  token handling and removal/deletion cleanup. Migration 0006 adds indexes and
  schema verification without modifying migrations 0001–0005 or deleting old timers.

### Source map

| Component | Source |
| --- | --- |
| Native Watch app and protocol | `watch/WatchApp/`, `watch/Shared/`, `watch/Tests/` |
| Native phone receiver | `modules/watch-bridge/` |
| Reproducible target and EAS declaration | `plugins/with-watch-companion.js` |
| Phone command routing and receipts | `src/watchProtocol.ts`, `src/watchFamily.ts`, `src/useWatchCompanion.ts`, `App.tsx`, personal/family storage |
| Notification preferences and registration | `src/family/familyPush*`, `src/family/useFamilyPush.ts`, `src/family/FamilyPushSettings.tsx` |
| Sender, registration and schema | `server/LittleDays.FamilyApi/Push*.cs`, `server/LittleDays.DatabaseMigrator/Scripts/0006_FamilyPushAndTimerIndex.sql` |

## Boundaries to understand before testing

### Watch feed finish and discard — 11 October 2026 (source only)

- A running feed on Watch now has a direct **Finish & save** button. It uses the
  actual tap time and the displayed remembered bottle amount, without opening a
  confirmation form. **Adjust amount** remains a separate bottle-only route with
  Crown, touch and accessibility adjustment; breastfeeding has no amount field.
- **Discard record** is a separate destructive action with a native confirmation.
  Cancel leaves the timer untouched. Confirmation retains the captured timer and
  workspace identity; a changed timer, account/family, expired grant or duplicate
  action cannot silently retarget the request. Failed local persistence leaves
  the active timer and milk draft intact. Notices distinguish local persistence
  from confirmed phone/family synchronization.
- Version 1 adds optional `feedDiscardEnabled` and per-entry `canDiscard`. An old
  phone does not enable this action. Finish permission does not imply delete
  permission: family deletion still requires the existing author/owner rules.
  The explicit `discard-feed` command is not a zero-amount completed feed.
- Personal deletion checks a SHA-256 revision of the full current entry inside
  the existing exclusive SQLite transaction; only the digest and note-redacted
  entry are sent to Watch. Family deletion reuses `enqueueFeedDiscard`, version
  checks and the existing persistence barrier. An unacknowledged Watch start
  stays byte-for-byte immutable and receives a distinct durable dependent discard;
  it is not removed while a start receipt may be in flight.
- Projection and receipt reconciliation remove the local contribution or phone
  baseline once, restore a rejected deletion, and isolate prior contexts. No API,
  database, authentication, signing or release configuration changes are required.
  A new combined phone/Watch native build is required to deliver this source.
  Validation and outstanding physical-Watch checks are recorded in
  [VALIDATION.md](VALIDATION.md). No release was performed for this task.

### Compact Watch and current sync notices — 30 September 2026

- Home no longer has a separate baby-name card. Today retains its three metrics;
  sleep and running durations use localized hours/minutes (199 min → 3h 19m).
  Long pending/update descriptions live in Sync status, not below sleep. A small
  clock indicator and the pending count still distinguish local from confirmed data.
- Both bottle entry and completion use one `− amount +` row with 44-point buttons,
  5 mL changes and bounds 0–2,000 mL. Existing exact values are retained until an
  adjustment; the remembered prepared-volume/actual-consumption contract below
  is unchanged. The compact amount number is also a Digital Crown control: when
  focused, each Crown detent changes 5 mL without bringing back the tall wheel.
  The minus/plus buttons remain touch and VoiceOver alternatives. Check Crown
  focus and adjustment on a physical Watch before release.
- Sync rows represent failed operations, not a record-history mirror. A failure
  stays a failure for deduplication, but gets an optional `resolved` flag after
  phone discard/replacement or an authoritative deletion of its update target.
  The phone's failed intent is not deleted merely to clear Watch presentation.
  Both native relays accept amended rejection details; old receipts cannot
  resurrect resolved notices or turn rejected/saved/shared results into pending.
- Non-actionable terminal notices have a persistent Dismiss action. Pending
  commands and actionable conflicts cannot be cleared through that action.
  Context/bridge/generation isolation and the single WCSession activation fix remain.
- No API, SQL, Expo project or signing change is required. Both phone and Watch
  need the new native build; open the paired phone app to deliver fresh receipts.
  Older builds intentionally do not interpret the optional presentation flag.

Verification: full `npm run verify`, 28 Watch Swift tests, 10 widget/native
receipt model tests, and `npm run export:ios` pass locally. Xcode 26.5 compiled
the Watch device target and the complete iPhone/Watch/Widget workspace for
`generic/platform=iOS` (Debug, `CODE_SIGNING_ALLOWED=NO`). This is compile-only
evidence: no app was installed and no signed archive or TestFlight upload was
made for these changes. Check smallest/largest Watch, all 12 locales, large text and VoiceOver;
on a disposable test family, discard a failed operation on phone, delete a failed
completion's target, reconnect, and verify only obsolete notices disappear.

Design references: [watchOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-watchos),
[buttons](https://developer.apple.com/design/human-interface-guidelines/buttons),
[layout](https://developer.apple.com/design/human-interface-guidelines/layout).

### Watch summary and navigation refinement — 19 September 2026

Source changes, pending native release/device validation:

- One native list row groups **Today**, milk volume, nappy count, completed sleep
  minutes and the phone snapshot's absolute date/time. There is no resetting
  relative seconds counter. Labels wrap at accessibility sizes.
- **Notifications** is a home-menu destination alongside **Sync status**, not
  nested within it. Settings still belong to iPhone; moving this help page does
  not enable server notification delivery or change Apple's forwarding rules.
- After a command is atomically saved on Watch, totals include its local effect.
  Prepared milk is not counted as consumed; confirming a bottle adds the chosen
  actual volume. Sleep under 60 seconds remains cancelled. Completed sleep uses
  interval union so overlapping backfills are not counted twice.
- A persisted summary baseline and bounded command batch prevent phone snapshots
  arriving before receipts (or vice versa) from double counting a record. The
  baseline advances when every command in that batch is reflected or rejected.
  During that short reconciliation window other phone changes wait with the
  labelled baseline; local additions remain visible. Pending family sharing is
  still shown separately and never presented as server confirmation.
- Yesterday's totals are not labelled as today's. Until a new-day phone snapshot
  arrives, only known Watch records for today are counted and the UI says that
  today's phone totals await sync. Scope/generation changes discard the overlay;
  expired/unavailable access hides it. A temporary same-scope phone pause retains
  pending local work for subsequent authorized recovery.
- Sleep range metadata is merged and capped at 512 intervals, within the existing
  32 KiB envelope budget. With an older phone or pathological larger history,
  sleep retains the phone total until confirmation, rather than adding an
  inaccurate overlapping estimate. Milk/nappy projection is unaffected.

Foundation-only regression tests run in GitHub's existing Ubuntu CI job and on
the EAS macOS host, covering immediate totals, receipt/context arrival order,
durable restart, selected consumption, rejected dependencies, overlap, minute
boundary, midnight and scope isolation. These are not Watch screenshots or
physical-device acceptance. The layout uses [Apple's watchOS guidance](https://developer.apple.com/design/human-interface-guidelines/designing-for-watchos).

Device check after installing the new paired build: record a nappy with iPhone
unreachable (count immediately +1); finish a 150 mL bottle (immediate +150 mL);
reconnect/open iPhone (counts must not increase again); confirm the dated update
label does not count seconds; open Notifications directly from the home menu.
Also check a ≥60-second sleep, a <60-second cancellation, all 12 locales and large
text on the smallest supported Watch. Do not reset/uninstall real data.

### Earlier milk amount interaction (superseded by the compact control above)

The four unmarked volume shortcuts have been replaced with one explicitly styled
native wheel picker, shared by milk entry and completion. Its selected amount is
visible inline with an instruction to turn the Crown; **Confirm & finish** is the
single completion action. This follows [Apple's watchOS picker guidance](https://developer.apple.com/design/human-interface-guidelines/pickers).

A bottle timer started on this Watch remembers the chosen volume in protected
Watch-local storage, atomically alongside the start command. Completion starts at
that value (for example 150 mL), including after restart or a phone echo. It is only
an editable suggestion: running record volume stays zero and actual consumption
is sent only on confirmation. The suggestion is scoped to the record, workspace,
bridge and generation, and is discarded when the feed ends or context changes.
Opening the same finish form or receiving a new snapshot must not reset edits.
Old/phone-started timers without a remembered selection use an existing positive
record amount, otherwise 120 mL; the old zero placeholder cannot recover a
previously discarded selection. Breastfeeding continues without a volume field.

Focused Swift tests cover persistence, pending-start projection, family/generation
isolation, range limits and decoding old storage. Run those on a Swift-equipped
host; physical small/large Watch, all 12 locales, Dynamic Type and VoiceOver
acceptance still requires a new native TestFlight build. No API or DB change is needed.

1. The Watch is a paired-phone companion, not an independent cellular client. It
   receives no Entra tokens. Sign-in, family changes and detailed editing stay on
   iPhone. Open Little Days on the phone to apply received commands; native receipt
   alone does not mean a record is saved in SQL. Background delivery is opportunistic.
2. Drain pending Watch commands **before** creating/joining a family. The phone blocks
   transitions when it knows its native inbox is nonempty. It cannot discover commands
   stranded on a disconnected Watch. Commands from an old context are quarantined,
   never merged into the new family. Do not uninstall either app to troubleshoot;
   there is no general-purpose export/recovery UI for quarantined Watch commands yet.
3. Registration expires after 24 hours and is renewed by an opted-in foreground phone
   app. Alerts stop if renewal does not occur; this is not an always-on independent
   Watch subscription. The registration lease and cached Watch context lease are
   separate. Check this product trade-off during acceptance.
4. Offline opt-out is retained locally, but the server may send generic alerts until
   it confirms the change or the registration expires. Already accepted provider
   notifications cannot be recalled. An unresolved previous-account registration
   is not replayed with a new account: sign in to the original account to resolve
   it, rather than clearing SecureStore or manufacturing another binding.
5. Delivery is best effort. Retried provider calls may duplicate an alert after an
   ambiguous timeout; a ticket/receipt is not proof someone saw it. Old entry imports
   are summarized, normal retries/edits/owner seeding do not generate new alerts.
6. No HealthKit, pumping, complications, widgets, independent Watch authentication,
   new Entra registration or separate Azure queue service is included.

## Manual setup, in order

### 1. Native build proof on Mac

1. Record actual Watch model/watchOS, iPhone/iOS and Xcode version. The generated Watch
   target is **watchOS 9.4+**; confirm the real device and selected Xcode support it.
2. Work from the reviewed source revision in a clean checkout. Keep the existing app
   identifiers and install over the current application to preserve local records.
3. Run `npm ci`, `npm run verify` and `npm run test:watch-prebuild`. The latter performs
   two iOS prebuild passes and checks target embedding/idempotence. Windows reports
   **SKIP**, not a successful native build.
4. Run `swift test --package-path watch`. Then `npx expo prebuild --platform ios
   --no-install`, run `pod install` in `ios`, and open the generated Xcode workspace.
5. Confirm the phone target embeds `LittleDaysWatch.app`; verify the paired Watch
   destination and both signing profiles. Build and run, then test local recording,
   app termination, reconnect and duplicate delivery before family rollout.
6. Retain `com.littledays.babylog`. The companion identifier is
   `com.littledays.babylog.watchkitapp`. The plugin declares the Watch credential
   target to EAS before prebuild. Register/sign this extra identifier on the existing
   Apple team as required; do not create a separate App Store product or rename the
   phone app. Target and parent marketing/build versions must agree.

### 2. Apple and Expo push configuration

1. In **Apple Developer → Certificates, Identifiers & Profiles → Identifiers**, open
   `com.littledays.babylog` and verify **Push Notifications** capability. Confirm the
   resulting signed phone app contains the correct APNs entitlement.
2. In EAS credentials for the existing project, inspect/reuse a valid APNs key. Create
   one only if needed. The APNs key is **not** the App Store Connect submission key.
3. Use Expo project `a5210f78-8729-46d4-82a4-7d1d40d30ac6` (`expo4chao/little-days`).
   Configure Expo's enhanced push security/access token using the current
   [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
   and [sending guidance](https://docs.expo.dev/push-notifications/sending-notifications/).
4. Store the sending access token only in restricted server configuration. Never put
   it, the token-encryption key or Apple private keys in `EXPO_PUBLIC_*`, GitHub logs,
   screenshots, source control or mobile bundles.

### 3. Database and API, with features off

1. Review additive `0006_FamilyPushAndTimerIndex.sql`, schema verifier, runtime grants
   and API together. Confirm production restore/backup readiness and the existing
   migration identity. No new blanket SQL role assignment is needed.
2. After source is committed/pushed and CI passes, open **GitHub → Actions → Deploy
   family API and database → Run workflow**. Select the configured trusted branch
   (currently `feature/family-invitations`), confirm existing SQL bootstrap/review,
   leave legacy EF adoption off, and review the protected environment approval.
3. Allow the existing flow to build/test, migrate and then deploy the matching API.
   Verify the migration journal/checksum and schema/index verification succeeded.
   Do not edit old migration checksums or manually run a partial schema script.
4. Keep the SQL **Basic** tier and existing App Service. Do not enable the paused
   free-SQL-only infrastructure workflow or apply unrelated Bicep changes.
5. Verify all push flags and the timer-enforcement flag remain false while completing
   native/credential readiness. Existing phone recording must continue normally.

### 4. Azure configuration and isolated acceptance

In **Azure Portal → App Services → little-days-api-522fpstfbtds2 → Settings →
Environment variables → App settings**, configure the following (labels can vary
slightly by portal version). Save/apply deliberately; settings may restart the app.

| Setting | Initial value |
| --- | --- |
| `Push__RegistrationEnabled` | `false` |
| `Push__EventCreationEnabled` | `false` |
| `Push__DeliveryEnabled` | `false` |
| `Push__ProjectId` | `a5210f78-8729-46d4-82a4-7d1d40d30ac6` |
| `Push__Environment` | `production` — preview uses the same production services |
| `Push__TokenEncryptionKey` | Secret: base64 encoding of 32 cryptographically random bytes |
| `Push__AccessToken` | Secret: Expo enhanced push security sending access token |
| `Push__AllowedUserIds__0`, `Push__AllowedUserIds__1` | Object IDs of two consenting disposable **customer** accounts |
| `Push__AllowAllUsers` | `false` for isolated acceptance |
| `Push__MaxInstallationsPerAccount` | `5` |
| `Family__EnforceSingleActiveTimers` | `false` until the next checks pass |

Keep one persistent encryption key across restarts/replicas. Replacing it makes old
encrypted tokens unreadable; do not rotate it casually. Generate/store it through
an approved secret-management process without printing it to CI logs. No Key Vault
resource is required by this implementation. Do not use infrastructure-admin,
migrator or app-registration IDs for the customer-account allowlist.

1. Confirm migration 0006 is applied and **all** API writers run compatible code.
2. As an authorized SQL operator, review this **read-only** query:

   ```sql
   SELECT FamilyId, ActiveTimerKind, COUNT_BIG(*) AS ActiveTimers
   FROM dbo.FamilyRecords
   WHERE ActiveTimerKind IS NOT NULL
   GROUP BY FamilyId, ActiveTimerKind
   HAVING COUNT_BIG(*) > 1;
   ```

   Resolve legitimate existing timers in consultation with their owners; do not
   delete rows as an automatic cleanup. Then enable `Family__EnforceSingleActiveTimers`.
   Verify fresh family snapshots advertise Watch recording readiness. This flag
   affects family writers globally, not just notification-cohort accounts.
3. Set the explicit notification cohort **before** enabling registration, then enable
   event creation and finally delivery. Empty/missing cohort must not mean everyone;
   broader rollout requires explicit `Push__AllowAllUsers=true` after acceptance.
4. Verify App Service availability/background worker operation. Check existing
   **Always On** configuration for reliable hosting; it does not make phone/Watch
   background execution guaranteed. Do not resize the shared B1 plan without review.
5. Only after a separately reviewed re-enable, on a signed native phone build,
   sign in to a disposable family, open **More → Family entry notifications**,
   enable the desired categories and grant OS permission.
   Check the iPhone Watch app's notification mirroring settings. Test with phone
   locked/unlocked and Focus enabled/disabled; Apple may alert only one device.

### 5. Acceptance and release

Use disposable families only. Verify two members/two devices, each milk type, nappy
types, sleep cancellation at 59/60 seconds, phone/Watch restart, offline recording,
late ACKs, concurrent timers, membership removal, account change, expired context,
new history, denied notification permission, opt-out while offline, token rotation
and provider rejection. Repeat on small/large Watch layouts with VoiceOver/larger text.

After approval, create a **new combined native EAS build**, not OTA. Verify clean
prebuild, signed target embedding, version alignment and install over the existing
app. Submit the exact store build to TestFlight, verify Apple processing and intended
tester availability separately. Record source SHA, migration/API revision, build and
submission IDs and actual physical-device results. Follow existing runbook signing
and TestFlight instructions; no release was triggered by implementing this feature.

## Rollback and recovery

- Stop new alerts with `Push__DeliveryEnabled=false`; disable event creation and new
  registration as needed. Keep secrets/bindings and additive tables, do not truncate
  queues/domain receipts or undo DbUp history. Already accepted alerts cannot be recalled.
- Keep the compatible schema/API while returning to the previous mobile build if
  needed. Setting timer enforcement false disables family Watch capability on refresh;
  disconnected Watch caches are bounded by their lease, not immediately reachable.
- Before restore, set `Recovery__Blocked=true`, drain/stop workers and follow the
  existing restore procedure. Reconcile history IDs, revocations and installation
  bindings before reopening. Never replay stale queues into a restored family.

## Verification record

### Notification additions/edits follow-up — local implementation, not activated

The user confirmed that family update alerts remain limited to milk feeds, nappies
and sleep. A meaningful, authorized entry update now queues a notification in the
same SQL transaction as the record and idempotency receipt. Unchanged JSON (including
reordered object properties), operation replay and rejected stale edits do not
create new notices. Updating a record cancels its older unsent events, then queues
only its latest supported category; deletion cancels pending events without a new
alert. A provider request already in flight/accepted cannot be recalled.

Finishing a long-running feed/sleep is an update and does not inherit the five-minute
historical-create summary delay. Live sleep retains its one-minute grace. The worker
still runs asynchronously and rechecks recipient membership, history, device binding,
category preferences and deletion state; delivery is not guaranteed instantaneous.
There is no new DbUp migration: existing migration 0006 supports update operation IDs.

Care reminders continue using the existing phone scheduler and Apple notification
mirroring. There is no second Watch schedule, permission bypass, Watch reminder editor
or automatic opt-in. Phone reminder/push footers and Watch Sync status clarify where
to enable alerts. The new Watch copy and pending milk-amount UI need a new native build.
See the runbook's **Watch care reminders and family-update activation** section for
exact setup, rollout gates, secrets handling and paired-device acceptance.

The read-only Azure check for this task found all four push flags false and no push
credentials/cohort configured. Local code readiness is not production activation.
The push-focused API tests passed **32/32, zero skips**, including six new SQL tests,
using disposable local databases and a synthetic provider. No real pushes were sent.
The full API suite passed **252/252, zero skips**, and `npm run verify` passed
(typecheck, unit, controller/UI, notification-adapter and Watch-plugin checks).
The updated Swift Watch screens and physical phone/Watch notification routing have
not been compiled/device-verified on this Windows host; those remain native-release
acceptance steps, not implied by the JavaScript and server checks.

### Original Watch implementation verification

- TypeScript/unit/controller/UI/native-adapter and plugin tests: `npm run verify` passed.
- Web export and full existing browser regression passed. iOS JavaScript bundle
  export passed. Metro needed `--max-workers 1` in this Windows environment after
  its default worker count exhausted memory; this was not an application runtime failure.
- API/DbUp tests: **313 passed** (246 API + 67 DbUp, zero failures/skips) against
  disposable local SQL databases with a fake push provider. No production SQL or
  real recipients were used.
- **Cloud native build verified afterward:** EAS build 31 completed on 18 September;
  native generation, compilation and signing passed. Final IPA inspection confirmed
  the embedded Watch executable and provisioning profile.
- **Not verified:** standalone Swift protocol test execution, physical Watch
  installation/connectivity, APNs delivery and TestFlight acceptance.
  Windows has no local Xcode/Swift toolchain; EAS supplied the cloud build toolchain.
