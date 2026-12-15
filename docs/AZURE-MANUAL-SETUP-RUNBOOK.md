# My Little Days: manual Azure and GitHub setup runbook

## Account retention and Lock Screen fix — 26 October 2026, local only

The owner resolved the previously pending account-deletion choice: deleting an
account must retain shared family records for other members. The local worker
now retains content and deletion tombstones, removes only that account’s record
attribution, and preserves existing access/directory cleanup. No schema change.
The Lock Screen widget’s blanket privacy flag was removed and its text enlarged;
Home Screen privacy flags and authorization/expiry guards remain. App deletion
copy and capability-gated collaboration help were updated in all app languages.

Verification: disposable local SQL **845 API + 157 migrator tests passed**, zero
failures/skips; focused SQL **32 passed**; non-incremental server build has zero
warnings/errors. App typecheck and **1,191 checks passed**, zero failures/skips.
Native synthetic preview compiles the production SwiftUI view, including large
text and both appearances. The iPhone 11 remains unavailable; native locked-host
and two-device collaboration acceptance are not claimed.

No Azure/GitHub/Expo/Apple configuration or deployment was performed in this
task. TestFlight 0.2.6 (81) is unchanged. The older sections’ “policy choice
pending” wording is historical: the choice is now resolved, but release remains
pending scoped GitHub publication/CI, coordinated app/public account-deletion
wording, authorized deployment and a new local iOS build/upload. Current public
privacy/support pages were not changed ahead of the running API. Recheck live
environment protections and the frozen SHA before any later release; preserve
the existing production target, SQL tier and AI settings. No additional manual
Azure setup or new secret is needed for these fixes.

See [the implementation and verification receipt](ACCOUNT-RETENTION-AND-LOCKSCREEN-FIX-2026-10-26.md)
for exact commands, scoped tests, retained-data semantics and remaining gates.

## Clarified conflict policy / build 80 — 24 October 2026, preparing; production held

Owner clarified individual records: any active member may update/delete another
member's records; adds/updates use last successful server save wins and first
successful deletion wins. This supersedes build79's strict-delete candidate,
not account deletion or family lifecycle. Separate account-deletion policy
choice is still pending; no production workflow has been dispatched.

Backend commit `86841a7c5909cbe06d538907bc95f3a6ccdfe36d`, tree
`c7b0f9c7702aef48f243aa1e167a1aa064ccfb4f`, was published through the GitHub
connector on `feature/family-invitations`; five API/test files changed from
`0a13eb0`. [CI 40038797327](https://github.com/github4me/my-little-days/actions/runs/40038797327),
API/SQL job `120704684527`: **844 API + 157 migrator tests passed**, zero
failures/skips, including concurrent creates, save/delete races, repeated
deletion, tombstone attribution, no resurrection and access/replay checks in
disposable SQL. Browser job `120704684242` also completed successfully; the full
workflow is green without a retry or further source changes.
Local non-incremental build had zero warnings/errors; local tests passed 732
with 197 SQL skips, superseded by the real-SQL CI evidence above. Offline local
restore used cached packages and did not claim network security auditing.
Frozen phone verification passed **1,187 checks**, no failures/skips.

Phone tree `5fb1cea544c5eca7a47f2203116b491fcd0ba86a`, based on build79 tree
`2d5ea1bc48425ee02ad3e6996537488379befd53`, contains 541 files / 12 scoped
changes. Source archive SHA256
`78e6ec4a142bb78c3e9bdd1dfa1d66f45e05e3f477e28cf62b0710f231b505da`.
Candidate **0.2.5 (80)** completed its local archive at 23:28:58 UTC. No EAS cloud build, paid workflow,
new resource, migration or secret. Build79 is now `VALID` / `IN_BETA_TESTING` in
Team (Expo) and Early Birds automatically; it predates the first-delete policy.

Build80 IPA SHA256 `d9c57d31eedc003f25fa7c8b7aaaaaae66b2fd90abc2143f7395334bb5bbcafb`:
Phone/Watch/widget signatures, profile/App Group placement, 12 locales,
production URL/IDs, demo-off/OTA-off and price/link guards passed. Signed Hermes
bytecode exactly reproduces the reviewed Release JS, including both conflict
policies and prior AI recovery guards. All three target dSYM UUIDs match the
archive/IPA; symbols ZIP SHA256
`ae168834f9b1c2cd621eb1b2993dd020cc900a925be3d13829cd12289655fdf2`.
Fresh isolated browser export/checks passed (72 component, four app, five privacy
cases plus full navigation/history), Watch/widget models35/10 passed. Physical
iPhone11 remains unavailable. Build-owned temporary keychain/profiles and three
p12 copies were removed; managed credentials unchanged. Direct Apple validation
passed with no errors at **23:32:14 UTC**; upload succeeded **23:35:00 UTC**, delivery
`1fb2d357-b2b1-4770-a95e-5d249e8ed111`. Readback **23:35:51 UTC** remains
`PROCESSING`, no errors/warnings; build80 is not yet listed for beta access.
Do not duplicate upload. Existing Apple review still selects build78,
`WAITING_FOR_REVIEW` / `AFTER_APPROVAL`; no review write occurred.

New creates/updates explicitly use `last-server-save-wins-v1`; a create for a
live ID saves that same record without changing its original author. New deletes
explicitly use `first-delete-wins-v1`, accepting a stale but valid observed
version. First commit writes the tombstone; later deletes get their own durable
receipt without changing its actor/version or the family revision. No save can
reuse a deleted ID. Missing policy keeps legacy behavior; never rewrite old
queued bytes. Snapshot ETag uses `collab2`. Domain/timer, singleton/admin,
membership/history and idempotency guards remain. Do not destructively test real
family records. This record rule does not resolve account-deletion semantics.

After the policy choice, recheck **Settings → Environments → family-database /
family-pilot**, branch/head and flags. Use **Actions → Deploy family API and
database**, trusted branch, `database_bootstrapped=true`, `adopt_ef=false`, approved
SHA. Target remains hosting tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group `my-little-days-pilot-rg`, API
`little-days-api-522fpstfbtds2`, SQL `little-days-sql-522fpstfbtds2` / `little-days-family`.
Require catalog verification and zero pending scripts; clean up only the run's
temporary firewall rule. Preserve Basic SQL, paused infrastructure gates,
retained operator IP, AI settings/quotas/diagnostics and privacy. Health is not
signed-in SQL/device proof. Do not replace Apple review build78. Receipts:
`work/family-collaboration-delete-wins-release-20261024/`.

## Family collaboration / TestFlight 79 — 24 October 2026, uploaded; deployment held

Owner requested backend deployment and a TestFlight update, not an Apple-review
replacement. Existing review build 0.2.5 (78) must remain selected. Current
candidate is 0.2.5 (79), fresh Apple readback confirmed 79 unused and all five
Expo production public values correct. Local-only Mac build; no EAS cloud build,
paid workflow, new service, credential rotation or infrastructure apply.

Release input:

- Backend scoped commit `0f537a60c2f09b778b8d1334d0d8b30f969a93df`, followed by
  test-only correction `0a13eb09c0c51a192b0b8cf384acd6a32e58e207`, published through
  the GitHub connector with expected-head leases on `feature/family-invitations`.
  Only eight API/test files changed from parent 56bd3c0. Runtime API files are
  identical between the two commits; the correction changes the old test that
  expected cross-member deletion to remain forbidden. It now checks stale-delete
  rejection followed by authorized current-version deletion.
- Phone source tree `2d5ea1bc48425ee02ad3e6996537488379befd53`, based on build78
  tree0155f90e, 541 files / 25 scoped changes. Source archive SHA256
  `1017c542776752ded92e8da62d59459e964b2305bc99d7eb9af7e3f8b543a4be`.
  The subsequent backend test-only correction is not in the phone snapshot;
  `server/` is excluded from the native build and the runtime API blobs match.
  Frozen app verification passed 1,184 tests, zero failures/skips.

Release checks as of 22:56 UTC on 23 October (24 October AEDT): exact-revision
CI `40035768311`, API/SQL job `120694711410` passed **831 API + 157 migrator
tests**, zero failures/skips. Its separate browser job failed a pre-existing
demo milk-amount input expectation; only the failed browser job was rerun at
22:54 UTC, without moving the release SHA or bypassing a gate. Attempt 2 then
completed **successfully**, including browser job `120697354576`; the API/SQL
result is carried into job `120697356058`. No further code change was needed.

Local archive 0.2.5 (79) completed. Phone/Watch/widget signatures, profiles,
production configuration, OTA-off/demo-off state, 12 locales, signed collaboration
and AI recovery guards, byte-identical Hermes reproduction, and matching dSYM
UUIDs passed. IPA SHA256
`acfd2ee8d270770c37c777fae693d8011dbee64d764876da586fcad8025f9d34`.
Fresh isolated browser checks passed (72 component, four app, five privacy-link
cases and navigation/history); Watch/widget model suites passed 35/10 tests.
Build-owned temporary keychain/profiles and three p12 copies were removed;
existing managed credentials are unchanged. Direct Apple validation passed
22:57:04 UTC; upload succeeded **22:59:46 UTC**, delivery
`d9a2c526-1052-4869-9db8-d554ece16320`. First processing readback 22:59:58 did
not yet list build79; do not duplicate upload. TestFlight processing/group
availability and production deployment are not yet complete.

Handoff readback **23:03:48 UTC**: Apple delivery remains `PROCESSING`, no
errors/warnings/infos; build79 is not yet listed for beta access. Internal-group
attachment has therefore **not** run. Existing 0.2.5 review still selects build78,
`WAITING_FOR_REVIEW`, `AFTER_APPROVAL`. No production workflow was dispatched and
no Azure setting/data was changed. The pending owner policy answer is required
before production release. Resume with a fresh Apple delivery/build readback,
then use the gated `internal-testflight.cjs` helper only after `VALID`; its only
allowed destination groups are the two existing internal groups from build78.
Do not duplicate the upload or replace the review submission. Recheck trusted
branch head and environment protections before a later authorized deployment.

Read-only GitHub environment preflight: **Settings → Environments → family-pilot**
and **family-database** still allow only `feature/family-invitations`. Required
reviewers and wait timers are unchecked; the one displayed protection rule is
the branch restriction, not a human approval gate. Neither environment contains
secrets. Retained API deployment flag true, database migrations flag true, hosting
tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group `my-little-days-pilot-rg`,
App Service `little-days-api-522fpstfbtds2`, SQL server
`little-days-sql-522fpstfbtds2`, database `little-days-family`. No settings changed.

Production dispatch remains pending while the owner reviews the existing
account-deletion rule: deleting an account also deletes records it last edited,
including other members' original records. Leave/removal retains contributions.
Do not silently change this policy or treat the prepared binary as deployed.

After that decision and passing exact-revision SQL CI, use **Actions → Deploy
family API and database → Run workflow**, select the trusted branch, set
`database_bootstrapped=true`, leave `adopt_ef=false`, and verify the run's SHA
matches the frozen approved commit before it mutates Azure. No new SQL scripts
are part of this feature: require catalog verification and zero pending scripts,
not a migration exit code alone. Preserve the retained operator firewall rule and
confirm cleanup removes only the run-owned temporary rule. Do not invoke the old
free-only infrastructure workflow or change SQL tier/hosting capacity.

Expected API result: authenticated v2 capability/snapshot advertises
`collaborativeEditingEnabled=true`. Shared updates explicitly use
`last-server-save-wins-v1`; all active members may delete shared records with the
current rowversion. Keep singleton/profile/admin permissions, idempotent receipts,
grant/history checks and tombstones. Health 200 alone is not signed-in SQL proof.
Preserve production AI override 1,000/day, 50 concurrent, 30/account/hour, existing
model/Fast/AU$50 safeguards and diagnostics. No provider dashboards or public
privacy changes are part of this release.

Apple path after native acceptance gates: inspect signed Phone/Watch/Widget,
embedded production configuration, OTA-off state, collaboration code and all
three dSYM UUIDs; validate and upload the exact IPA with direct Apple tooling.
Confirm Apple processing and the existing internal Team (Expo)/Early Birds
groups separately. Do not submit/reselect a public App Store version, add testers,
or accept an agreement. Two physical-device acceptance remains outstanding; the
iPhone11 was unavailable at the prior check. Receipts and local build helpers:
`work/family-collaboration-release-20261024/`. Completion evidence will follow
only after the actions actually succeed.

## Minute-validation and failure-field backend rollout — 18 October 2026

**Backend deployed and active**, release `39111462996` completed 08:35:21 UTC,
frozen SHA `d3199262be188e930285acb2eac722abbd4c12c7`. See the
[verification receipt](AI-MINUTE-VALIDATION-2026-10-18.md). The following
compatible schema/API sequence was used; the client build remains a separate release:

1. Freeze a reviewed SHA and verify the disposable-SQL CI tests, including
   `SleepAiFailureFieldsMigrationTests` and `SleepAiFailureStorageSqlTests`.
2. GitHub → **Deploy family API and database**, trusted branch
   `feature/family-invitations`, fields `database_bootstrapped=true`,
   `adopt_ef=false`. Recheck environment protection and the frozen artifact.
   Target remains `reticle.com.au` tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`,
   subscription `4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
   `my-little-days-pilot-rg`, SQL server `little-days-sql-522fpstfbtds2`,
   database `little-days-family`, API `little-days-api-522fpstfbtds2`.
3. Apply only the pending additive `0013_SleepAiFailureFields.sql` before the
   API artifact. Expected: `dbo.SleepAiFailedOutputs.FailureFieldsJson`
   nullable `nvarchar(1024)`; earlier API inserts still work, historical rows
   remain null, existing expiry/permissions unchanged. Require catalog
   verification and explicit zero pending scripts after apply. Do not edit
   applied scripts 0011/0012 or remove the retained operator-IP rule below.
4. Verify bounded startup health plus authenticated, SQL-backed readiness.
   Deploy a matching client build through the documented local iOS build and
   Apple upload path. Older installed apps keep exact timestamp validation and
   may still reject minute-rounded results; API success alone is not device
   acceptance. No paid EAS build or provider settings change is needed here.
5. Restricted failure inspection may select reason, period index and canonical
   `FailureFieldsJson` only for unexpired/current-history rows. Verify field
   persistence without exporting private response text into logs or Git.
   Record release SHA, migration result, health, upload/processing and physical
   device acceptance separately. No row backfill or retention change.

Verified release evidence: push CI `39109659763` and release verification both
passed **732 API + 137 migrator tests**, zero failures/skips, using disposable SQL;
TypeScript/Watch/browser checks passed too. Production had exactly one pending
script (0013), applied successfully 08:33:12 UTC, post-apply catalog/journal check
returned zero pending at 08:33:17, runner firewall cleanup succeeded at 08:33:19.
Release API artifact `12130143133` was downloaded: digest, embedded release SHA,
new minute/field code, unchanged quotas/model and patched Pkcs 10.0.13 verified.
API deployment and bounded startup health succeeded; independent sequential
checks at 08:35:33 returned live/ready 200 and unauthenticated AI capabilities 401.
Ready is a recovery gate, not a SQL probe. Both environment branch restrictions
were rechecked; reviewers/wait timer disabled, administrator bypass enabled,
unchanged. No provider control, paid tier, credential, model/Fast, concurrency,
quota, polling or seven-day retention setting was changed.

Outstanding: signed-in runtime SQL/device acceptance, naturally occurring
failure-field readback, and a matching client release. No TestFlight upload or
paid real-data inference was performed. Old installed apps can still reject
minute-rounded results; do not treat this server release as mobile acceptance.

## Restricted AI failure readback and retained operator IP — 18 October 2026

Owner requested inspection of saved failures and explicitly approved
“允许放行，不删除” for the current operator IPv4 `202.80.150.41`.
At approximately 07:22 UTC, Azure Portal → `reticle.com.au` tenant
`7b7e6e31-a778-4334-aee2-e969fa27fd0e` → subscription
`4768a858-f23f-4a39-bb64-eabc9c142627` → resource group
`my-little-days-pilot-rg` → SQL database `little-days-family` on
`little-days-sql-522fpstfbtds2` → **Query editor** → Microsoft Entra
authentication was blocked by the SQL firewall. Used its exact-IP allowlist
action, then connected successfully with the existing administrator session.

Verified under SQL server → **Networking → Public access → Firewall rules**:
rule `QueryEditorClientIPAddress_1792308105044` has Start IPv4 and End IPv4
both `202.80.150.41`. It is deliberately retained, not a temporary runner
rule. **Selected networks** remains selected; **Allow Azure services and
resources to access this server** remains unchecked. Existing application
outbound rules and the previous operator rule were not edited. Future release
cleanup must not remove this expressly retained operator rule. A changed
operator IP requires a fresh scoped access decision, not a broad range.

For restricted failure inspection, freshly read only `Family__HistoryId`
from API → **Environment variables → App settings**, confirming
`64136b6e-01e2-4c48-890f-bef208eac9e3`; no setting was changed or secret revealed.
Read-only SQL queries filtered diagnostics by that epoch and
`ExpiresAt > SYSUTCDATETIME()`. Live readback found four retained failed
attempts across two finally failed jobs; all four had untruncated response
text. Fixed reasons: three `recorded_sleep_missing`, one
`predicted_sleep_missing_settling`. All four expiry intervals were exactly
604800 seconds (seven days). This verifies live capture and stored expiry,
not a future physical-cleanup run or capture of every failure. Diagnostics
can also disappear earlier through cancellation/revocation.

No request-history/payload export, database data write, inference, deployment,
provider-control change or app release was performed. Private AI response
contents are intentionally absent from this runbook.

## Automatic failed AI output capture — 18 October 2026

Owner instruction: “对所有app启用失败采集，不用授权”. The current resumable AI
job service will capture failed output attempts for newly enqueued jobs from
all current iOS/Android clients, without an additional diagnostics prompt or
app upgrade. Initial AI opt-in and authoritative access remain unchanged.
Do not backfill old null-epoch jobs or collect historical synchronous calls.
See [the scoped rollout receipt](AI-AUTOMATIC-FAILURE-CAPTURE-2026-10-18.md).

Status: **deployed and active**, release `39103865059` completed 06:30:25 UTC,
frozen SHA `d3c592b67727a1ab489d8ee76e4fea0a37694748`.
Privacy/support additions are live in `my-little-days-privacy` commit
`5dca921343b082338828a7023167d9ea3ec1ddef`, Pages run `39103593943` succeeded.
Public readback verifies no extra diagnostics prompt and seven-day retention.

Manual rollout: use GitHub **Deploy family API and database**, trusted branch
`feature/family-invitations`, `database_bootstrapped=true`, `adopt_ef=false`.
Freeze the commit; verify disposable-SQL CI, apply only additive script 0012,
require catalog verification and explicit zero pending scripts, then verify
temporary runner firewall cleanup, API artifact and deployment health. Applied
0011 remains immutable. Target is tenant `reticle.com.au`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
`my-little-days-pilot-rg`, API `little-days-api-522fpstfbtds2`, SQL
`little-days-sql-522fpstfbtds2` / `little-days-family`. No operator-IP firewall
rule, provider-control, paid-tier, model/Fast, quota, concurrency or polling
changes. Restricted SQL output-only diagnostics retain the existing seven-day
TTL/hourly cleanup and account/family/revocation/history safeguards.

Before activation, verify public disclosures and environment protection state.
After activation, record exact SHA/run/migration/no-op/cleanup/health results in
the scoped receipt. Production payload readback is a separate acceptance gap;
do not claim it from health/CI or export private payloads into logs or Git.

Verified: push CI and release checks passed **661 API + 130 migrator tests**,
zero failures/skips, against disposable SQL, plus TypeScript/Watch/browser
checks. Production 0012 completed 06:29:11 UTC; post-apply catalog check returned
zero pending scripts 06:29:16; temporary SQL rule removed 06:29:19. Release API
artifact `12127262904` digest/settings/patched Pkcs verified. Independent checks
06:31:29–30 returned live/ready 200 and unauthenticated AI capabilities 401.
Both environments still restrict the trusted branch; reviewers/wait timer are
disabled and administrator bypass enabled (observed, unchanged). No new app
build or real-data inference was required. Initial AI opt-in remains required;
this removes only the additional diagnostic opt-in.

## AI concurrency 50 and failed-output diagnostics — 18 October 2026 release

Owner authorized deployment of concurrency 50 together with the seven-day
failed-output diagnostic backend. **Deployed successfully** in
[release 39101954963](https://github.com/github4me/my-little-days/actions/runs/39101954963),
frozen SHA `ba389416d8ad40ae7c310af5d2b1cc80e059905f`, completed 05:59:29 UTC.
See [the scoped release record](AI-CONCURRENCY-50-DEPLOYMENT-2026-10-18.md).

Verification: API 658 and migrator 122 tests passed with zero failures/skips
against disposable SQL; mobile/browser checks passed. Production migration
0011 completed 05:55:34 UTC, catalog verification returned explicit **zero
pending scripts** at 05:55:39, and this run's temporary firewall rule was removed
05:55:41. Exact API artifact `12127176527` contains concurrency 50, hourly 30,
daily 200 and patched Pkcs 10.0.13. Deployment startup health succeeded at
05:59:25; independent checks at 05:59:48 returned live/ready 200 and protected
AI capabilities 401 without credentials. These are not authenticated device or
paid-provider load-test results. Existing apps still lack diagnostic consent;
payload capture is not activated for them.

Target remains the existing `reticle.com.au` tenant, subscription and API/SQL
resources listed below. No new paid resources or tier changes. Preserve provider
retention/spend controls, model/Fast setting, 30/account/hour, daily limit and
client polling. Deployment includes the schema and consent-gated diagnostic
backend; installed clients without new diagnostic consent remain uncaptured.

Fresh read-only preflight: remote trusted branch
`feature/family-invitations` is `8599ebf8b8523186aad4fa5184795a78b855b86f`;
local HEAD is older and must not be used as the release base. GitHub environments
`family-database` and `family-pilot` restrict to that branch, with required
reviewers/wait timer off and administrator bypass on. Those protections were
inspected, not changed. Freeze the scoped successor SHA before dispatching
`Deploy family API and database`, `database_bootstrapped=true`, `adopt_ef=false`.
Require disposable SQL tests and additive migration 0011/catalog/zero-pending
verification before the API deployment. Do not claim diagnostic activation or
native acceptance from this backend-only release.

Azure read-only check: API Running/Healthy, Linux B1 x 1 Australia Southeast;
there is no `SleepAi__MaxConcurrentRequests` or hourly/daily quota override.
Shipped `SleepAi:MaxConcurrentRequests=50` applies without an environment
setting write. Credentials remain masked; provider retention/spending dashboards
were not opened. Infrastructure enabled/apply flags remain false.

## Failed AI output diagnostics — 18 October 2026, backend deployed / activation pending

Owner requested seven-day automatic cleanup of failed AI response diagnostics.
Backend deployment is verified above; **existing clients are not collecting
payloads** without new explicit diagnostic consent.
Details and draft disclosure: [AI-FAILED-OUTPUT-DIAGNOSTICS.md](AI-FAILED-OUTPUT-DIAGNOSTICS.md).
Existing ordinary timing-log retention/settings are unchanged. No Key Vault,
new monitoring service or infrastructure tier change is required.

Activation/recovery checklist (backend deployment steps 2–3 completed in the
receipt above; do not infer approval to execute future actions from this list):

1. In the app consent flow and the existing public privacy/support pages, explain
   failed-response-only diagnostics, possible sleep times in the response,
   seven-day eligibility plus hourly deletion, restricted access and revocation.
   Require explicit `sleep-ai-failed-output-v1` acceptance; existing
   `sleep-ai-jobs-v1` acceptance is not sufficient. Verify old sessions send no
   `diagnosticsConsentVersion`; new consent sends it only after capability
   support is confirmed. No input-history copies or extra paid services.
2. GitHub `github4me/my-little-days` → existing API/database workflow and
   `family-database` / `family-pilot` environments: freeze the reviewed SHA,
   recheck protections and target identifiers, run disposable SQL integration
   and migration/catalog tests, then apply additive script 0011 before the API.
   Existing scripts remain immutable. Verify **zero pending scripts** after
   migration and legacy jobs/clients remain usable without diagnostic capture.
3. Target must be rechecked: Azure Portal → `reticle.com.au` tenant
   `7b7e6e31-a778-4334-aee2-e969fa27fd0e` → subscription
   `4768a858-f23f-4a39-bb64-eabc9c142627` → `my-little-days-pilot-rg` →
   `little-days-sql-522fpstfbtds2` / database `little-days-family`, and API
   `little-days-api-522fpstfbtds2`. No change to provider retention/spending
   dashboards, model, Fast setting, quotas or polling is part of this task.
4. With an expressly consented **synthetic** test job, verify invalid initial and
   repair outputs, fixed reason/index, no input history in diagnostic rows, no
   raw payload in App Service logs or job responses, and revoke/delete cleanup.
   Verify `ExpiresAt` is exactly failure UTC + seven days and expired rows are
   removed by the bounded hourly worker. Do not use live family records as a
   fixture or claim generic health verifies this path.
5. For restricted administrative analysis, filter `SleepAiFailedOutputs` by
   `ExpiresAt > SYSUTCDATETIME()` and the current configured `Family:HistoryId`
   epoch. Avoid payload exports. SQL backup retention is separate and unchanged.
   On a restored database or rollback to an API without diagnostic deletion hooks:
   keep recovery maintenance enabled, explicitly
   purge this diagnostic table including null-family personal rows, clear job
   diagnostic consent/epoch, verify zero diagnostic rows, then complete the
   existing history/reconciliation checks before reopening traffic. This is
   a recovery-only future step, not authorization to purge the live database.

## AI timing logging rollout — 15 October 2026

Owner requested deployment and activation. The existing Azure App Service
collector is enabled and backend deployment is verified. No TestFlight,
Apple review, app polling, AI model/tier, quota or timeout changes are included.

Manual location: Azure Portal → **reticle.com.au**, tenant
`7b7e6e31-a778-4334-aee2-e969fa27fd0e` → subscription
`4768a858-f23f-4a39-bb64-eabc9c142627` → resource group
`my-little-days-pilot-rg` → `little-days-api-522fpstfbtds2` → Monitoring →
**App Service logs**. Changed Application logging **Off → File System**;
kept Quota **35 MB** and set Retention Period **3 days**, then Save. Fresh
readback by 10:12 UTC showed those values with Save disabled. Log stream then
showed **Connected!** and existing runtime/application output. This verifies
the collector, not yet a new `SleepAiTiming` event. Screenshot receipt:
`/tmp/my-little-days-timing-logs-active-20261015.jpg`.
No paid monitoring resource, broad request logging or SDK payload logging added.

Fresh GitHub environment checks: `family-pilot` and `family-database` each
restrict deployment to the single `feature/family-invitations` branch (no tags).
Required reviewers and wait timer are **off**; admin bypass is **on**. These
settings were inspected, not changed. Deployment-enabled flags are true;
tenant/subscription and API/SQL target variables match the target above and
`little-days-sql-522fpstfbtds2` / `little-days-family` respectively.

Published scoped timing commit `bf5c41b4ffcbb3f94e0da6b7f5804a6cb2003693`
through the GitHub plugin. Manual **Deploy family API and database** run
`38718602528` stopped at NuGet restore: existing transitive Pkcs 9.0.11 has
newly published CVE-2026-70162 / CVE-2026-84008 advisories. Migration and
deployment were skipped; the disposable SQL container was cleaned up.
No vulnerability checks were suppressed. The follow-up commit
`cd2b8e569a31578ec89adbb37a58e05670f1beef` pins only API Pkcs **10.0.13**
and migrator Pkcs **9.0.21**. API uses the patched 10.x assembly because the
older ASP.NET shared-framework copy would otherwise outrank a 9.x package.
Local API output/deps includes file version **10.0.1326.50504**.
Sources: [Microsoft moderate advisory](https://github.com/dotnet/runtime/security/advisories/GHSA-2fmv-rv2c-59x7),
[Microsoft high advisory](https://github.com/dotnet/runtime/security/advisories/GHSA-846f-f764-76mx).

Local patched solution test: **402 passed, 0 failed, 155 skipped** (SQL-dependent
tests require CI). Retry run **38719474883** completed real SQL tests:
API **514 passed**, migrator **91 passed**, **zero failed/skipped**. Root cancelled
the run before migration/deployment because its API artifact omitted Pkcs:
CI SDK 10.0.402's shared-framework manifest won the build conflict, while the
live runtime still reported ASP.NET **10.0.12**. Artifact `11963878809`, SHA-256
`47a2058871f080b46a24ac140230632f66eb28d454094b49eaef330cc03fd9e3`, had no Pkcs
DLL/deps entry and only a 10.0.0 minimum runtime. A successful audit/test is not
proof that a patched binary is actually deployed. Migration/deploy both
finished cancelled; no production SQL was touched by these two attempts.

Final candidate **`2f4304ec0c1073eece979520b59452aa364a8c93`** adds only a
`FrameworkReference Update="Microsoft.AspNetCore.App" TargetingPackVersion="10.0.12"`
baseline to the API project. This matches the verified live framework while
allowing the newer app-local Pkcs patch to win normally. A clean publish using
exact SDK **10.0.402** verified Pkcs **10.0.13**, file version
**10.0.1326.50504**, DLL SHA-256
`eff9ed505c194f0f5c9faef1a175459cd0560eeb4ad08890c7c0c0e1ff4d34c3`.
No audit/pruning suppression, custom copy target, new runtime/hosting model or
workflow change was required. Reconsider this targeting-pack baseline only after
the deployed shared framework is verified patched and the new artifact checked.

Manual [workflow **38720666974**](https://github.com/github4me/my-little-days/actions/runs/38720666974)
dispatched at about **10:29 UTC** from that frozen trusted branch, with
`database_bootstrapped=true`, `adopt_ef=false`, and finished **Success** (6m52s).
No SQL scripts, infrastructure or workflow definitions changed.

- CI API **514 passed**, migrator **91 passed**: **605 passed, zero failed/skipped**
  against disposable SQL. TypeScript, watch and browser verification also passed.
- Catalog/checksum verification reported **Pending database scripts: 0** before
  and after migration. Exact temporary rule `github-db-38720666974-1` was removed
  and its absence verified at **10:35:34 UTC**. No existing rules were changed.
- API artifact **11964667482**, SHA-256
  `0ca9fd2a4d62630d561513cfcc8a8bc8be2c7b4c4159047424ed74e80a133ebe`,
  independently verified to contain app-local Pkcs **10.0.13**, the DLL hash above,
  matching deps entry and the dedicated Information logging category.
- Database artifact **11964494438**, SHA-256
  `bb8046dae036b841c735d9de6a3afaf71fd54c55a48f7c9e953a1a67000b2e41`.
- Azure OneDeploy **2cbcf995-086b-42ea-a3b7-52f0781436ab** completed successfully
  at **10:36:32 UTC**, `active: true`. Deployment receipt:
  `/tmp/my-little-days-timing-deployed-20261015.jpg`.
- Log stream showed the subsequent runtime restart and API startup. After startup,
  `/health/live` and `/health/ready` returned **200** at about **10:38 UTC**;
  anonymous `/v2/sleep-prediction-jobs/capabilities` returned **401 unauthorized**.
  Readiness checks the recovery gate, not signed-in SQL/provider acceptance.

The collector is verified connected, but **no genuine post-rollout SleepAiTiming
sample has been observed yet**. The owner was asked to use AI suggestions once;
do not create baby records or claim latency/bottleneck findings without that
evidence. No phone build or device acceptance test was needed/performed.
Definitions and evaluation caveats: [AI timing logging](AI-TIMING-LOGGING.md).

Local exact-SDK proof used an operation-owned temporary SDK, not the installed
SDK directory. Its first-run banner mentioned an ASP.NET development certificate;
this does not establish whether a certificate was newly created or reused.
No certificate trust or deletion operation was performed.

## AI timing logging — local implementation, 15 October 2026

Added metadata-only `SleepAiTiming` application events for queue/claim, access,
quota, OpenAI response, validation, saving, total processing and polling. Actual
returned tier and token counts are captured where supplied. Only the dedicated
logger category is Information; payload/SDK logging stays disabled. No schema,
model, Fast setting, 4-second polling, quota, timeout or consent behavior changes.

**Historical pre-rollout checkpoint:** at implementation time it was not deployed,
and no Azure settings had changed. The rollout section above supersedes that status.
No paid monitoring service, TestFlight build or Apple review change occurred.
Definitions, exact target, evaluation caveats and local test evidence:
[AI timing logging](AI-TIMING-LOGGING.md).

## OpenAI Fast mode enabled — 15 October 2026, 09:42 UTC

Owner explicitly requested Fast mode, then narrowed the task to speed mode only.
No polling or app-source changes, new builds, uploads or Apple submission changes
were made. `AI_SLEEP_JOB_POLL_MS` remains **4000 ms**.

Location: OpenAI Platform → **Reticle Information Technology Pty Ltd** → project
**My Little Ones** (`proj_Z63Ed6CGtNfXyC5QIHmui8gg`) → Settings → General →
**Project Default Service Tier**. Changed only **Standard → Fast**, selected Save,
and observed **Project updated successfully** with Fast still selected afterward.
Screenshot receipt: `/tmp/my-little-days-fast-mode-20261015.jpg`.

Expected result: requests without an explicit service tier inherit the project
default, subject to OpenAI's gradual ramp-up. The existing provider request in
`SleepAiService.cs` does not override this field, so no backend deployment or phone
rebuild is required for this setting. Reference:
[OpenAI Fast mode](https://developers.openai.com/api/docs/guides/fast-mode).

GPT-6 Luna, request limits, budget, residency, allowed tiers, governance settings,
credentials and privacy settings were left unchanged. No spending/retention
dashboard checks or live inference tests were performed; saved configuration is
verified, but provider response speed has not been measured. The proposed
3-second app polling change was explicitly deferred by the owner.

## App Review replaced with build 75 — 14 October 2026, 11:20 UTC

After being told that replacement withdraws and restarts review, the owner
explicitly confirmed replacing 74 with **0.2.3 (75)**. This new authorization
supersedes the TestFlight-only restriction in the historical checkpoints below;
the original build/upload acceptance receipts remain unchanged.

Location: App Store Connect → Apps → My Little Days (**6809826484**) → iOS
**0.2.3**, version `c76215c3-f614-4d15-a1b6-ae28cab3372b`. One cancellation
request withdrew submission `eb4b85e6-0f3f-4ec6-97ce-2b20f0e796d7`.
Apple returned CANCELING, then COMPLETE with its sole version item REMOVED
and version DEVELOPER_REJECTED. This is successful withdrawal, not approval;
do not repeat the cancellation because the earlier receipt says incomplete.

Selected exact build **75**, `3b489589-99f2-479a-925c-79c4216fb161`, then
updated only the build number/clock sentence in review notes and the clock
bullet in en-AU What's New. Public privacy/support content was rechecked at
11:16:42 UTC. Checksums confirmed all 12 screenshot assets/order, other
localized metadata, privacy links, private reviewer/contact fields, and public
**0.2.2 (58)** were preserved. No backend, provider, signing, GitHub or commerce
configuration changed, and no new build/upload was needed.

New submission **`12dd48a3-eaff-4479-8206-d1947fb6b43b`** was submitted at
**2026-10-14T11:20:18.730Z** (22:20 AEDT), containing one intended version item.
Fresh readback at **11:20:22.143 UTC** confirms both submission and version
**WAITING_FOR_REVIEW**, selected build **75**, release type **AFTER_APPROVAL**.
Expected outcome is automatic public release after approval; approval/release
has not occurred. Do not submit again while Apple reviews it.

Evidence: `work/ai-24h-clock-release-20261014/review/` contains the immutable
baseline, separate root authorization/readiness, one-attempt write journals,
metadata and final submit receipt. Existing signed-artifact/frozen tests remain
valid; physical iPhone/Watch/widget, native accessibility and live-provider
acceptance remain unverified. Dense clock labels and representative older
marketing screenshots retain the limitations in the clock release record.

## 24-hour clock TestFlight complete — 14 October 2026, 10:54 UTC

**0.2.3 (75)** is **VALID / IN_BETA_TESTING**, available to the existing
internal **Team (Expo)** and **Early Birds** groups. Delivery
`3b489589-99f2-479a-925c-79c4216fb161` is COMPLETE with no errors/warnings.
Official validation passed 10:47:24 UTC; one direct upload completed
10:49:57 UTC; final availability was read back 10:54:06 UTC (21:54 AEDT).
No new testers/groups or external-beta submission were needed.

Exact source tree `873470afda1fdaa31c602274e286542e50192c1d`; IPA SHA-256
`4edbeb835fe3cce171f1c4eb0b3876780869f89dd7b8449d242790006815b095`.
Local Mac build only. Signed Phone/Watch/widget and dSYMs, production config,
runtime 0.2.3, OTA off, demo off and compiled 24-hour clock all verified.
Tests: full 1,159; focused AI 202; component browser 58; App 4; privacy 5;
Watch model 35; widget model 10. Only three operation-owned temporary signing
copies were removed; managed originals and user data were untouched.

App Store Connect → My Little Days (6809826484) → iOS 0.2.3 still selects
**74**, WAITING_FOR_REVIEW, AFTER_APPROVAL unchanged. Do not replace it or
submit 75 for public review without a new request. No backend, AI prompt,
privacy, GitHub or commerce changes occurred. Install75 through TestFlight
without uninstalling. Physical iPhone/Watch/widget and native accessibility
remain unverified; dense endpoint/outer-hour label legibility needs device
confirmation. Full evidence and retained limitations:
[clock release record](AI-24H-CLOCK-TESTFLIGHT-2026-10-14.md),
`work/ai-24h-clock-release-20261014/` and `artifacts/MyLittleDays-0.2.3-75.*`.

## 24-hour clock TestFlight preparation — 14 October 2026, 10:34 UTC

Owner approved the two-turn full-day clock and requested TestFlight delivery.
Scope is build **0.2.3 (75)** only; do not change the current build-74 App Review
submission, backend, AI prompt, privacy or commercial settings. Follow the
[scoped release record](AI-24H-CLOCK-TESTFLIGHT-2026-10-14.md) and receipts under
`work/ai-24h-clock-release-20261014/`.

Read-only preflight at 10:32:45 UTC confirmed build 75 absent, expected production
Expo configuration, all three existing Store profiles valid, and App Store
Connect → My Little Days (6809826484) → iOS 0.2.3 still selecting **74** in
WAITING_FOR_REVIEW with AFTER_APPROVAL unchanged. Frozen mobile tree
`873470afda1fdaa31c602274e286542e50192c1d` preserves build 74 plus exactly eight
approved overlays (two additions), 537 files. Only the staging build number
changes; no dirty-checkout or public metadata replacement is authorized.

Use local Mac EAS production archive, existing managed signing, runtime 0.2.3,
OTA disabled and direct Apple upload. Expected verification: actual signed
Phone/Watch/widget all build 75, correct production flags, source-bound tests,
then Apple VALID / IN_BETA_TESTING in the existing internal groups. Upload,
processing and tester availability must be recorded separately. At this
checkpoint no build/upload is complete. Physical iPhone remains locked; native
acceptance is outstanding, not a reason to uninstall/reset it.

## App Review submitted — 14 October 2026, 05:40 UTC

Account Holder agreement acceptance was confirmed by the owner and the update
notice was absent on root's UI recheck; no agent accepted the agreement. Health
privacy UI publication propagated to the canonical Australian App Store page:
the unchanged strict public-check passed **05:39:34.532 UTC**, with the original
11 App Functionality types, Health/Other User Content/Other Data Types for Product
Personalization, only linked data and no tracking. Public support/privacy pages
still matched the reviewed HTML. The earlier 900-second CDN cache did not require
relaxing expected answers or changing the helper's verification URL.

**Submission confirmed:** App Store Connect → Apps → My Little Days (6809826484)
→ iOS **0.2.3**, version `c76215c3-f614-4d15-a1b6-ae28cab3372b`; exact selected
build **74**, ID `0997c5b8-ed69-4f67-abf2-55c71baca6a6`. Submission
`eb4b85e6-0f3f-4ec6-97ce-2b20f0e796d7` has submittedDate
**2026-10-14T05:40:46.826Z** and one intended version item. Fresh readback at
**05:40:53.765 UTC** shows submission and version **WAITING_FOR_REVIEW**.
`AFTER_APPROVAL` remains selected; approval/public release has not occurred.
Public 0.2.2 (58) remains READY_FOR_SALE; internal TestFlight 74 remains available.

Root readiness explicitly preserves the owner's reviewer-controlled email/OTP
route and verified current review fields, not a claim of exercised build 74
native sign-in or live-provider operation. The known representative screenshot
and native gaps were reviewed without claiming device tests passed. Receipts:
`work/ai-guidance-release-20261014/review/public-check-1791956374533.json`,
`root-readiness.json`, `submitted-1791956448198.json`, and
`submit-1791956455948.json`. Await Apple's decision; do not resubmit or release
again merely because review is pending. Earlier checkpoints below are history.

## App Privacy publication and license gate — 14 October 2026, 05:26 UTC

Owner login to App Store Connect is complete. Root published **Apps → My Little
Days (6809826484) → App Privacy → Health** with both **App Functionality** and
**Product Personalization**, linked to identity and not used for tracking; all
11 original data types remain. The initial publication briefly showed Not Linked
Health. Reopening the questionnaire showed No despite the inherited Yes display;
root explicitly selected Yes and republished. The resulting UI preview shows
only Linked data. Do not infer public propagation from the UI: the first two
public-check attempts still returned the old label. Expected public readback is
the same original 11 App Functionality types, Product Personalization containing
Health/Other User Content/Other Data Types, only DATA_LINKED_TO_YOU, no tracking.

**New Account Holder action:** the App Store Connect Apps landing banner says the
updated Apple Developer Program License Agreement must be accepted before app
updates/submissions. Location: `https://developer.apple.com/account/`, signed in
as the existing team's Account Holder. The owner must review and decide whether
to accept the displayed agreement; no agent accepted it. After the owner reports
completion, verify the banner/gate has cleared rather than treating login as
acceptance. The owner has been asked; no reply/acceptance is recorded here.

TestFlight build 74 and its App Store draft selection remain intact. App Review
is **not submitted**. Resume only after agreement acceptance, public privacy
readback and remaining reviewer/final-readiness checks. The scoped helper's
public-check, draft and submit stages stay separate. No readiness approval or
external mutation was performed by this local documentation update. Earlier
checkpoints below preserve the previously observed state.

## One-tap AI mobile release and App Review preparation — 14 October 2026 AEDT

The owner authorized the reviewed sparse-data prompt/UI, TestFlight and public
App Review. Full scope, immutable inputs and remaining acceptance boundaries:
[AI reference and UI release](AI-REFERENCE-UI-RELEASE-2026-10-14.md).

**Mobile build 74:** source tree `63ce47eaf1bd19c6f867242372326690a49c6f76`,
535 files, preserving build 73 plus five reviewed overlays. Frozen verification
passed 1,156 tests, 199 scoped AI client tests, 57 component/4 full-app/5 privacy
browser cases and the general browser suite. Local-only Mac production archive;
Phone/Watch/widget Store signatures, symbols, runtime 0.2.3, disabled OTA,
production configuration, demo off and compiled feature inspection passed.
IPA SHA-256 `18d57578daf9ae1e5e579203328e731c7e77e95226fdac24e473318163d89439`.
Apple validation succeeded 04:48:06 UTC; one upload succeeded 04:50:08 UTC,
delivery `0997c5b8-ed69-4f67-abf2-55c71baca6a6`. At 04:54:07 UTC the exact build
was VALID / IN_BETA_TESTING in existing internal groups Team (Expo) and Early
Birds; delivery COMPLETE with no errors/warnings. No duplicate upload or group
change was made. External status is READY_FOR_BETA_SUBMISSION, not external-beta
approval. Physical installation remains separate.

**Public support/privacy:** root-approved exact HTML text replacements only,
GitHub plugin commit `f8626f0c4e1b34dfe0ffad857c8794eaae556f3a` in
`github4me/my-little-days-privacy`, main. Pages run 38512555712 succeeded and
04:40:53 UTC public HTTP 200 readback matched reviewed bytes. The pages describe
one-tap optional consent and public 0.2.3 while retaining asynchronous storage,
minimization, OpenAI and expiry/cancellation terms. No other website file changed.

**Apple draft:** App Store Connect → Apps → My Little Days (6809826484) →
iOS 0.2.3, version ID `c76215c3-f614-4d15-a1b6-ae28cab3372b`.
Description, What's New and reviewer notes were saved/read back in en-AU;
`PREPARE_FOR_SUBMISSION`, existing `AFTER_APPROVAL` release policy preserved.
At 04:54:42 UTC exact processed build 74, ID
`0997c5b8-ed69-4f67-abf2-55c71baca6a6`, was selected and read back. No
ReviewSubmission was created and no App Review submission is made.
The reviewer-owned email/OTP access method is preserved; no shared account or
fixed password was created. Verify signed-in access separately before submission.

**Remaining manual privacy step:** owner authentication is needed in App Store
Connect → Apps → My Little Days → App Privacy → Health → Edit. Keep existing
App Functionality; add Product Personalization for personalized sleep guidance.
For the added purpose, verify linked to identity and not used for tracking;
preserve all other answers. Preview and publish the authorized change, then
read back the public label: all 11 original App Functionality categories remain;
Product Personalization contains Health, Other User Content and Other Data
Types; no tracking category is introduced. Website publication does not perform
this Apple questionnaire step. The fresh browser tab is waiting for owner login.

All 12 retained genuine core-feature screenshots were visually/hash reviewed.
They are representative, not current build 74 captures: Records section order
differs, and two iPad images retain the 0.2.2/58 footer. No AI imagery or accuracy
claims were added. Root accepted retaining them as representative core-feature
marketing assets without edits and reviewed the outstanding native gaps, without
claiming device acceptance. App Review remains blocked on authenticated owner
access and the Health-purpose privacy update; submission is a separate final gate.
Physical iPhone/Watch/widget and live authenticated provider operation were not
proved by synthetic tests, signing, health checks or upload. No data-bearing app
was uninstalled/reset; model, AU$50 safeguards and provider dashboards unchanged.

## Backend prompt deployment completion — 14 October 2026, 04:48 UTC

The preparation checkpoint is now complete for the backend only. GitHub
plugin commit `bf69205e77f2fe0216cd21e7f01c99b65540009f` contains exactly the five
reviewed files, tree `ca46c02c167061660e5fb55b9e4d327d0e33d0f5`. Independent
04:41:52 UTC readback matched every published blob and unchanged immutable SQL
scripts. [Deploy run 38512741393](https://github.com/github4me/my-little-days/actions/runs/38512741393),
attempt 1, completed at **04:47:54 UTC** with all five jobs successful on that
revision. Same-run API/real-SQL **493** and migrator **91** tests passed, zero
failures/skips. Remote-tree TypeScript **718** plus browser checks passed; those
counts are distinct from the frozen mobile candidate's verification.

API artifact `11870822045` upload/download SHA-256
`ee515d22648d3dcfa28024d844c91b7cad800355d84e52d159af76fcfa8f5d76` and database
artifact `11870617579` SHA-256
`386add3a0d74b860febee04f4157b1e2b345b70b826b535fb9bcab94463786c9` matched.
No scripts were applied; pre/apply/post checks reported zero pending, including
the final catalog/checksum-journal check at **04:46:47 UTC**. Run-only firewall
rule `github-db-38512741393-1` was removed and absence verified at **04:46:48 UTC**;
recovery cleanup succeeded. OneDeploy
`73c79631-e79e-42e4-a37a-3bcbcdb3e9a3` ended **04:47:48 UTC**, status 4,
complete/active; workflow liveness passed 04:47:51 UTC.

Independent anonymous sequential checks at **04:48:26–04:48:27 UTC** returned
live/ready 200 and session/legacy-AI-capabilities/job-capabilities 401. No bearer
token, private records or provider requests were used. This confirms process
and anonymous access boundaries, not authenticated SQL/provider or native
app-switch acceptance. No settings, new services or provider dashboard changes
were made. [Prompt evidence](AI-REFERENCE-PROMPT-2026-10-14.md) and sanitized
local operation receipts identify each boundary. TestFlight processing, tester
availability, physical acceptance and actual Apple review submission remain
separate checkpoints; do not mark them complete from this backend success.

For recurring failure patterns, product decisions and future working rules, see [project lessons and working memory](PROJECT-LESSONS.md). This runbook remains the source for exact setup and dated deployment evidence.

Last updated: 14 October 2026 (Australia/Melbourne). Historical inventory below is not implicitly revalidated by this date.

## Embedded sleep reference prompt and one-tap AI candidate — 14 October 2026 AEDT

Owner approved the displayed sparse-data prompt and requested the simplified
AI controls, TestFlight and Apple App Review. This is a preparation checkpoint:
the backend prompt and SDK tests are complete; publication, deployment, signed
mobile release, Apple processing, TestFlight availability and review submission
are **pending** here. Public approval/release is not implied. See
[the scoped prompt record](AI-REFERENCE-PROMPT-2026-10-14.md).

Backend publication is limited to `SleepAiService.cs`, `SleepAiWholeDayTests.cs`,
`SleepAiTests.cs`, the new prompt record and this insertion over trusted-branch
parent `622330cbe9743c5119c4b602d2c9cb857a01d610`, tree
`e71b02f1b705e619e4ec8a5c331f38d3ddca4266`. Only reviewed prompt text and actual SDK
request assertions differ in the three code files. Do not publish the dirty
checkout or the dirty local runbook wholesale. No new SQL script, Azure service,
credential, model, consent version, quota, timeout or provider retention/spend
setting change is needed. Existing AU$50 safeguards remain unchanged.

Primary WHO daily-sleep and Raising Children Network tiredness references were
reviewed and embedded as soft sparse-data context, not fixed wake-window rules.
The AI does not browse. Actual records outrank previous estimates; missing data
must not be fabricated to fill a schedule. The whole-day and old-client temporal
contracts remain unchanged. Local isolated tests passed **195/195**, zero skipped;
the full non-incremental backend build passed with zero warnings/errors. These
synthetic checks are not evidence of clinical accuracy or live-provider success.

Fresh root-agent GitHub UI read-only checks at approximately **04:37 UTC**:
**github4me/my-little-days → Settings → Environments → family-pilot and
family-database**. Both permit only `feature/family-invitations` (one branch,
zero tags); required reviewers and wait timer are off, administrator bypass is
on. Existing API/database enable flags are true. Target values match hosting
tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group `my-little-days-pilot-rg`,
App Service `little-days-api-522fpstfbtds2`, SQL server
`little-days-sql-522fpstfbtds2` and database `little-days-family`. Pilot client is
`aed2ef4a-881b-47c0-9423-304b7bf3f42a`; database client is
`f122630b-8e09-4aa1-a6c4-1bb122945afb`. No settings were changed. These are the
observed protections, not a mandatory human approval gate; recheck if the
trusted head or environment changes before dispatch.

After a reviewed immutable GitHub plugin commit: **Actions → Deploy family API
and database → Run workflow**; choose `feature/family-invitations`, set
`database_bootstrapped=true`, `adopt_ef=false`. Expected result: same-revision CI,
no new migrations and explicit **zero pending scripts**, successful exact-artifact
deployment and cleanup of only the run-owned firewall rule. Retain run/commit,
artifact hashes, catalog/checksum and cleanup receipts. Use bounded sequential
health checks after startup; anonymous live/ready checks do not prove signed-in
SQL job creation or real OpenAI completion. Do not change the ordinary
infrastructure gates, SQL tier, security settings or provider dashboards.

The mobile candidate must be built locally from frozen reviewed source; inspect
Phone/Watch/widget Store signatures, production public values, runtime and
OTA-off before a single Apple upload. Recheck exact build processing/tester
availability before App Review submission and record that submission separately.
Never treat the prior 73 upload as this candidate's acceptance. Physical iOS,
paired Watch/widget and authenticated provider acceptance remain separate until
demonstrated; do not uninstall/reset data-bearing apps to test them.

## Durable AI jobs — TestFlight 73, 14 October 2026 AEDT

Owner requested implementation and TestFlight after pausing public App Review.
The candidate replaces the phone's long prediction request with an acknowledged
SQL job, existing-App-Service background processing and authenticated polling.
No new paid Azure/Expo service, OpenAI model, provider retention or spend-setting
change is authorized or needed. Public submission remains paused. Implementation,
tests, deployment and Apple upload have completed; processing, tester availability
and physical-device acceptance remain separate gates below.

Reviewed backend was published through the GitHub plugin at
`27a83f44ef4722ea8b0a7316ca7ab7f37f6a7ad2`. First run
[38500246347](https://github.com/github4me/my-little-days/actions/runs/38500246347)
passed all491API/SQL tests, but an old synthetic0010 migration fixture collided
with the new approved0010. Migrator87passed/1failed; production migration and
deployment were skipped. A one-file test-only fix uses the next available
fixture number and asserts the intended SQL rollback exception, published at
`ad894407ce2c641740cfcf9d3230dbe4b8c68b8a`. New run
[38500938755](https://github.com/github4me/my-little-days/actions/runs/38500938755)
completed successfully at **02:33:27 UTC** on the same trusted branch with
bootstrap=true, adopt=false. API491 and migrator91 tests passed with zero skips.
The immutable database artifact SHA256
`3c17e5c3877a60c3150944a8a4bd5d419accfd95affa3865038eb13e01bf2f49`
matched at download. Migration0010 completed02:30:51Z; the post-migration
catalog/checksum check at02:30:55Z reported **zero pending scripts**. The exact
run-owned firewall rule was removed at02:30:57Z and recovery cleanup succeeded.
API artifact SHA256
`3d783b9858e1487b4ad04c386d23b4e40fdf642cc6bb493ae8662620fc1a97df`
matched at download; OneDeploy `6bb3a355-1369-4b24-9306-15f0c0593c9b`
completed with status4. Bounded cold-start retries reached successful liveness
at02:33:23Z. Independent root checks at02:35:30Z returned live200, ready200 and
anonymous job-capabilities401. These checks do **not** establish authenticated
SQL job creation, live OpenAI completion or native app-switch acceptance.
See [backend evidence](AI-DURABLE-JOBS-BACKEND-2026-10-14.md).

Public support/privacy updates were published through the GitHub plugin at
`github4me/my-little-days-privacy@22578e8d67f4cb0d45bbd974ca78aeec44640c16`.
Both existing Pages URLs returned200 and exact reviewed bytes at02:20:38UTC.
The new disclosure is explicitly introduced for TestFlight73 and requires
renewed consent for temporary server request/result storage.

Mobile source is frozen from immutable72 plus24 reviewed overlays (8 additions,
no removals): tree `e85aa2477fa6643ae26f4ac3384fe308b4d60153`,535files,
archiveSHA256 `5db01a1e438064f12bcb287b20852d4f7db1ee27ee2b5ba75d63a0e05688a464`.
Independent verification confirmed all511 untouched files match the baseline.
Frozen verification passed1156 tests across14 suites, focused AI199,
component browser57, full-App browser4 and privacy5; zero failures/skips.
Fresh post-install native model tests passed Watch35 and widget10. Local archive
and export succeeded; independent review passed the exact IPA, all three Store
signatures, production configuration, runtime0.2.3/OTAoff, signed Hermes and
archive/export/dSYM matching. IPA SHA256
`6244129c298ab01025f8874881a2976deba86fbbf696d51e24402ddb51a92559`.
Apple validation02:42:06.847UTC and one upload02:44:23.143UTC succeeded with no
errors; delivery `0152f42c-0c53-40d0-895e-e981166ba39f`. Readback02:44:32UTC:
PROCESSING, no errors/warnings, build73 not yet indexed. **Do not upload again.**
Checkout bookkeeping is now73. Three operation-owned temporary signing copies
and uploader submission-key copies were removed; originals retained. Public
0.2.2(58) remains unchanged. See [release evidence](AI-DURABLE-JOBS-TESTFLIGHT-2026-10-14.md).
Synthetic recovery checks do not certify physical iOS behavior.

Fresh read-only Azure Portal check: **reticle.com.au / Default Directory**
(`7b7e6e31-a778-4334-aee2-e969fa27fd0e`) → subscription
`4768a858-f23f-4a39-bb64-eabc9c142627` → resource group
`my-little-days-pilot-rg` → App Service `little-days-api-522fpstfbtds2` →
Settings → Configuration → General settings. **Always On is on**, HTTPS-only
on, minimum TLS1.2, FTP disabled, SCM/FTP basic authentication off. Apply and
Discard were disabled: no settings were changed. Existing Always On permits
the in-process background worker; durable leases still handle process restarts.

GitHub **Settings → Environments → family-pilot / family-database**, checked
at approximately **02:03–02:04 UTC**: both allow only the branch
`feature/family-invitations` (one branch, zero tags), required reviewers off,
wait timer off, administrator bypass on, no environment secrets. This describes
the actual protections, not mandatory human approval. Both existing enable
variables are `true`. Pilot values match the above tenant/subscription, app and
HTTPS public URL; client ID is `aed2ef4a-881b-47c0-9423-304b7bf3f42a`. Database
client ID is `f122630b-8e09-4aa1-a6c4-1bb122945afb`, server
`little-days-sql-522fpstfbtds2`, database `little-days-family`, same resource group.
No environment/identity/firewall/security settings were changed.

Deployment procedure, only after reviewed tests and a pinned GitHub commit:
**Actions → Deploy family API and database → Run workflow**, choose
`feature/family-invitations`, set `database_bootstrapped=true` after reviewing
additive migration `0010_DurableSleepAiJobs.sql`, and leave `adopt_ef=false`.
The existing workflow verifies that exact trusted-branch SHA, runs CI including
disposable SQL tests, migrates with DbUp and cleans its exact temporary runner
firewall rule before deploying the API. Verify the catalog/checksums and explicit
zero pending scripts after migration, workflow artifacts/SHA and cleanup evidence.
Check live/ready and protected job routes with bounded startup propagation;
generic health is not signed-in SQL/provider acceptance. Do not re-enable the
ordinary infrastructure path or change the existing SQL tier.

New jobs use explicit consent `sleep-ai-jobs-v1`; older prediction clients remain
supported. Public support/privacy wording and in-app consent must describe
temporary request/result storage and cancellation before distributing 73.
The existing GitHub Pages repository is `github4me/my-little-days-privacy`,
branch `main`, paths `docs/index.html` and `docs/privacy/index.html`. Publish only
reviewed scoped changes through the GitHub plugin and verify both public URLs.
Build iOS locally from immutable build72 plus exact reviewed overlays; inspect
Phone/Watch/widget Store signatures, production config, runtime0.2.3 and OTA-off
before one Apple upload. The paired iPhone is locked; no uninstall or data reset
is allowed. Native app-switch acceptance remains outstanding until demonstrated.

## Sliding sleep clock — TestFlight candidate 72, 14 October 2026 AEDT

Owner approved the preview, implementation and TestFlight upload only. The
twelve-local-hour display advances in four-hour steps to include current/next
AI sleep while keeping Now visible; original data, AI endpoints, request
triggers, expiry and backend settings are unchanged. See the
[scoped release evidence](SLIDING-SLEEP-CLOCK-TESTFLIGHT-2026-10-14.md).

Fresh Apple/Expo read-only preflight at **11:56 AEDT / 00:56 UTC** on 14 October
confirmed predecessor 71 VALID / IN_BETA_TESTING in existing internal groups,
candidate 72 absent, all five production fields, runtime0.2.3, OTAoff and three
existing Store signing profiles matching. The exact UTC receipt is
`work/sliding-clock-20261014/release-prep/preflight-1791939406586.json`.
No manual Azure/GitHub/Expo/Apple setup, secret change, model/budget change or
new paid build service is required for this display-only release.

Candidate source was frozen at **01:02:40 UTC** from immutable71 plus ten
reviewed overlays (three new files, no removals): tree
`da211f246f6e796adfc688bca16676229904b1a7`; source archive SHA256
`556d1ba41874e5e0bafec40532455d0de175328c43220ff8a46b2ad51cf5c64c`.
Fresh tests passed:1099full,153focused,57component,3App,5privacy,35Watch and
10widget. The local Store archive/export, exact IPA/production configuration,
all three signatures and matching symbols passed independent review. IPA SHA256
`439baa1ec160d63ff4b0441b228e52bbbcd3690124b62f5cbc07104e4261e50d`.
Apple validation **01:16:22.288UTC** and one upload **01:20:02.099UTC** succeeded
with no errors; delivery `778c116a-52b8-4ec8-98b0-0de668fdc5e8`.
**Do not upload again.** Readback **01:20:15.927UTC** confirms PROCESSING with
no errors/warnings; build72 not yet indexed/tester-confirmed. Checkout build is
now72. Three temporary signing
copies and uploader submission-key copies were removed; originals retained.
The paired iPhone is locked; native acceptance remains pending.
Public0.2.2(58) is unchanged.

## AI hourly allowance and friendly failure reasons — 14 October 2026 AEDT

Owner requested 30 AI attempts/account/hour, plain-language failure reasons under
How to use, and TestFlight. Backend change is frozen at
`d1cef775b8ea628c02b487e268aeb5648cd83cc3`, published via the GitHub plugin over
`47c52fb8740b0a68da2e1dba8888dc65750d2d38`; only five service/config/test files
changed. Deployment [38487274921](https://github.com/github4me/my-little-days/actions/runs/38487274921)
was dispatched from `feature/family-invitations` with `database_bootstrapped=true`
and `adopt_ef=false`. All five jobs completed successfully at **14 October
00:03:30 UTC**. Same-run API461/migrator80 passed, exact artifact hashes matched;
catalog/checksum validation returned zero pending scripts before/apply/after,
none applied. Run-owned firewall rule `github-db-38487274921-1` removed and
verified. OneDeploy `9e9d1f66-2667-4939-86f5-c55d3323ef5e` active/complete,
status4; public liveness passed00:03:26.951UTC. No signed-in provider success or
authenticated app SQL-backed readiness is inferred from this deployment.
See [backend contract and tests](AI-FAILURE-BACKEND-2026-10-14.md) and
[build 71 release evidence](AI-FAILURE-FEEDBACK-TESTFLIGHT-2026-10-14.md).

Fresh manual checks used **Azure Portal → reticle.com.au tenant → subscription
4768a858-f23f-4a39-bb64-eabc9c142627 → my-little-days-pilot-rg →
little-days-api-522fpstfbtds2 → Settings → Environment variables → App settings**.
The complete masked 26-setting list contained no `SleepAi__MaxRequestsPerAccountPerHour`
or daily-limit override. No setting or secret was opened/edited; after deployment,
the reviewed packaged `appsettings.json` value 30 therefore applies. Fixed UTC-hour
account counters remain in-memory; this is not a distributed or rolling quota.
Daily 200 attempts/instance, two simultaneous requests, one invalid-output repair,
60-second AI timeouts, model, prompt, consent and AU$50 safeguards are unchanged.
Provider retention/spending dashboards were not reopened.

Fresh GitHub **Settings → Environments → family-pilot / family-database** checks
confirmed only `feature/family-invitations`, no required reviewer or wait timer,
and administrator bypass enabled. This is the actual protection state, not a
claim of mandatory approval. Both existing deploy/migration gates were true and
the target tenant/subscription/resource names matched above. No environment
protection, infra gate, identity, or SQL configuration changed. No new SQL scripts.

Apple/Expo read-only preflight confirmed build 70 COMPLETE / VALID /
IN_BETA_TESTING in existing Team (Expo) and Early Birds groups, build 71 absent,
production URL/IDs/scope/demo flag, Store distribution, runtime 0.2.3 and OTA off.
All three existing signing sets match and expire 6 September 2027. Build 71 uses
immutable build 70 plus twelve reviewed client/test overlays and app build number.
Local Store archive/export and exact IPA/config/signature/Hermes/dSYM checks
passed. Fresh tests:1077full,106AI/client,48component,3App,5privacy,35Watch,
10widget. IPA SHA256 `87d00d175c8292aa86a0286372ebbb585c2af71433854638871532b41c394aad`.
Independent artifact review passed. Apple validation00:15:54.738UTC and one
upload00:17:57.565UTC succeeded, no errors; delivery
`c2a15f43-47fc-4f4f-9687-a82cb1a17b8a`. Latest readback00:20:01.579UTC:
PROCESSING, no errors/warnings, build71 not yet indexed. **Do not upload again.**
Checkout build number is now71. See linked release evidence for exact hashes and
later processing state; upload does not establish tester/device acceptance.
Three operation-owned temporary signing copies and uploader submission-key
copies were cleaned; managed originals remain. Public0.2.2(58) is unchanged.
Physical iPhone is paired but its connection/lock-state check failed; no app was
uninstalled or data reset. Exact prior live AI failure remains unproven.

## AI animation and Now labels — build 70 uploaded, 14 October 2026 AEDT

The owner requested upload of the existing UI candidate after being informed
that the live AI failure diagnosis remains unresolved. This is a TestFlight-only
release, not an API repair or public App Store release. See the
[scoped artifact and delivery record](AI-BRAIN-ANIMATION-FIX-2026-10-14.md).
The six reviewed overlays add the stable native breathing loop, 25% brain
expansion and `现在` / `現在` / `Now` endpoints over immutable build 69.
Source tree `4b498a21bedac51ceb4b6ca1e0c61c3cfa9e4ba3`; local Store archive and
exact Phone/Watch/widget IPA, signature, production configuration and dSYM checks
passed. Fresh tests: 1,072 full, 101 AI/client, 35 component, 3 App, 5 privacy,
35 Watch and 10 widget model checks. Physical-device acceptance remains pending.

Apple validation passed **13 October 23:03:40.631 UTC**; one upload succeeded
**23:05:51.276 UTC**, both without errors. Delivery
`e40ca4a5-d5a4-45d0-b226-cfcbc1572a27`. Readback **23:06:23.844 UTC**:
**PROCESSING**, no errors/warnings; build 70 not yet indexed/tester-confirmed.
Do not upload again. Checkout build is now 70. Public **0.2.2 (58)** is unchanged.
Operation-owned temporary signing/submission copies were removed; managed
originals remain. No new manual Azure/GitHub/Expo/Apple setup or account setting
change was required. The separate SSH diagnostic blocker below remains; no
provider, retention, spending, model, consent, backend or infrastructure change.

## AI unavailable diagnosis — 14 October 2026 AEDT, pending live probe

[Scoped diagnostic checkpoint](AI-FAILURE-DIAGNOSIS-2026-10-14.md): fresh anonymous
checks at 13 October **22:37:10 UTC** returned live/ready **200** and protected AI
capabilities **401**. Fresh portal inspection showed Application logging **Off**;
the existing provider returns generic unavailable without historical reason
metadata. No failure category or API repair is established. Last verified API
deployment remains `46a50aa9d1987d8f69c5e6c7f727893a72c54884`; provider file hash
`269ab61b1ad9c5c4c6b718e8c0dc6321eae7a226b7a4b9ecad18ec95d4742ba7` matches.

An exact-prompt/schema **73-record synthetic** probe is prepared, with at most
two sequential 60-second provider requests authorized and **zero executed**.
Offline actual-SDK reasoning-shape checks and actual backend/client validator
controls pass; these do not establish live provider acceptance. Existing App
Service **Development Tools → SSH → Go** is blocked by an open Chrome extension
panel. The owner must complete/dismiss that panel, then verify the same app's
SSH console opens before the bounded probe. Exact target/tenant/subscription,
evidence and verification instructions are in the linked checkpoint.
No settings, logging, credentials, model, gates, retention, budget or
infrastructure changed; no provider dashboard was reopened. Native build 70
preparation is separate and does not imply upload or Apple/device acceptance.

## AI loading brain and external actions — build 69, 14 October 2026 AEDT

Owner requested TestFlight for the breathing loading brain, AI actions outside
Help and short `启用AI` / `关闭AI` labels. [Scoped release record](AI-BRAIN-TESTFLIGHT-2026-10-14.md).
Exactly five overlays over immutable build 68 were frozen; unrelated workspace
changes excluded. Tree `7367d51ba25478877c1eaeae7f5a3b23c7421196`.
Local Store build and independent exact-signed-IPA/Hermes inspection passed.
Fresh verification: 1,072 full tests, 101 AI/client, 30 component-browser,
3 App-browser, 5 privacy-browser, 35 Watch and 10 widget model tests.
Phone/Watch/Widget signatures, production fields, runtime, OTA-off and dSYMs match.
No backend, model, prompt, timeout, consent contract, budget or retention change.
No new manual Azure/GitHub/Expo/provider setup was required. Existing managed
signing originals were reused; operation-owned temporary copies cleaned.

Apple validation passed **13 October 21:42:19.474 UTC**; one upload succeeded
**21:45:08.096 UTC**, no errors. Delivery `30ec50d0-d4a9-4115-b179-a88be98fcb0b`.
Readback **21:51:27.654 UTC**: PROCESSING, no errors/warnings; internal tester
availability not yet confirmed. Do not upload again. Checkout build number now 69.
Physical-device/live-AI acceptance remains pending. Public 0.2.2 (58) unchanged;
no public submission or release, external beta review or tester-group change.

## One-minute AI client and build 68 — 14 October 2026 AEDT

The owner requested TestFlight with each AI-specific stage limited to 60 seconds,
not a three-minute aggregate. [Scoped client record](AI-TIMEOUT-2026-10-14.md).
Frozen build 68 tree `01086e85518efc83eb5a8f994907ca17fbbc0ae0` contains exactly
three overlays over immutable build 67: app build bookkeeping, prediction HTTP
40→60 seconds and its focused regression. No UI, authentication, consent, model,
input/output or unrelated API timeout change. The separate brain/button HTML
preview is not part of this release.

Fresh preflight checked resolved production Expo fields, Store/local build mode,
runtime 0.2.3, OTA-off and absence of Apple build 68. Local-only signed archive and
full verification passed: 1,072 full tests, 101 AI/client, 28 component-browser,
3 App-browser, 5 privacy-browser. Source-bound independent review verified all
523 frozen files, 445 packaged files, all three target signatures/entitlements and
dSYM UUID sets, plus actual signed-Hermes 60,000-ms prediction timeout. IPA SHA256
`15aa6adaadb3e8f87f483fb68ef24b4ad476e65a84cd12a4baa1a33e96e4bf70`.
Temporary operation-owned signing copies were cleaned; managed originals remain.

Apple validation passed **13 October 20:55:19.860 UTC**, no errors. Upload succeeded
once at **20:57:53.954 UTC**; delivery `1433ec6d-fa4e-4e67-ac8c-b94b14541faf`.
Final readback at **21:00:57.287 UTC** confirmed delivery **COMPLETE**, no
errors/warnings, and **0.2.3 (68) VALID / IN_BETA_TESTING** in existing internal
**Team (Expo)** and **Early Birds** groups. External state remains
READY_FOR_BETA_SUBMISSION; no external review or group setting changed.
Do not upload again. Checkout iOS build number advanced 67→68 after successful
upload; frozen evidence is unchanged. Physical-device/live-AI acceptance remains
pending; public 0.2.2 (58) is unchanged.
Backend timeout deployment below completed independently; no new manual account
setup, provider credential, retention/budget or infrastructure change was required.

## One-minute AI backend timeouts — 14 October 2026 AEDT

The owner confirmed each AI stage is limited to one minute; the nested limits
do not need to total three minutes. The [scoped backend operation](AI-TIMEOUT-BACKEND-2026-10-14.md)
changed only generation/repair 30→60 seconds and provider network 25→60 seconds.
GitHub plugin commit `46a50aa9d1987d8f69c5e6c7f727893a72c54884` deployed in
[workflow 38464800939](https://github.com/github4me/my-little-days/actions/runs/38464800939),
attempt 1, all five jobs successful at **13 October 20:48:33 UTC**.
Same-run API 435 and disposable-SQL 80 tests passed, zero failures/skips; the
mobile/browser job also passed. Catalog/checksum verification reported zero
pending scripts; none applied. Only run-owned firewall rule
`github-db-38464800939-1` was removed and absence checked. Same-run artifact
digests matched. OneDeploy `427b3277-93fc-4c0a-9f39-828b0db85b64` succeeded at
20:48:28 UTC, liveness at 20:48:29 UTC; independent anonymous health 200/protected 401
checks passed at 20:49:46 UTC. These are not signed-in SQL/provider acceptance.

The existing App Service, SQL targets, hosting tenant/subscription and protected
trusted-branch restrictions were freshly checked; no environment setting,
schema, identity, model, prompt, budget, retention or infrastructure change.
No provider dashboard was reopened. No new manual setup is required. TestFlight
client delivery and physical-device acceptance are tracked separately.

## Single-ring AI display and build 67 — 14 October 2026 AEDT

Owner requested the approved single-ring UI, removal of debug and local TestFlight
delivery. [Scoped operation and evidence](AI-SINGLE-RING-2026-10-14.md) track the
pipeline separately: frozen source, local signed archive, artifact inspection,
Apple validation/upload, processing/internal availability and physical acceptance.
Frozen tree `2f749342cb4d02fbd5a6116f7fdc7f10a4735119` is based on build 66 with only
11 reviewed overlays and two retired debug files removed. Local build, 1,071
checks, 83 AI-client tests, browser suites, Store signatures/configuration and
signed-bundle debug removal checks passed. Independent final artifact audit and
Apple validation passed; validation completed 13 October **20:00:58.972 UTC**
(14 October 07:00:58 AEDT), no errors. The single exact-IPA upload succeeded at
**20:04:47.337 UTC**, no errors; delivery
`d37dfdd7-7b46-4e65-976d-73f14c147a4c`. Final readback **20:08:14.470 UTC**
confirmed delivery **COMPLETE**, no errors/warnings, and **0.2.3 (67)**
**VALID / IN_BETA_TESTING** in existing internal **Team (Expo)** and **Early Birds**
groups. External state remains **READY_FOR_BETA_SUBMISSION**; no external review
or group change occurred. Receipt:
`work/ai-single-ring-release-20261014/release-prep/apple-status-1791922094470.json`.
Do not repeat the upload. Only checkout iOS build-number bookkeeping advanced
66→67 after success; immutable artifacts remain unchanged.

No Azure/backend, provider, privacy contract, retention/budget or Apple public
release setting changes. Existing production Expo fields and exact next Apple
build 67 were rechecked before the local-only production build. The public app
remains 0.2.2 (58); physical iPhone/native acceptance remains pending. No new
manual account setup or secrets are required for this UI-only release.

## Overlap-aware AI and build 66 — 13 October 2026 UTC / 14 October AEDT

The owner requested TestFlight after allowing AI to interpret overlapping manual
sleep entries. See [the scoped operation record](AI-SLEEP-OVERLAP-2026-10-14.md).
Raw minimized records are passed unchanged; no local reconciliation/prediction
or saved-record mutation was added. Existing consent, model, credentials,
budget/retention settings, output limits and isolated recorded facts remain.

- The GitHub plugin published only three reviewed backend files over parent
  `b97a7421bd9b93c60980c68382c22b2365facea8`. Backend
  `fc5e8ecccf626e419d23c688d16f878e32c4f009` deployed successfully in
  [workflow 38445012598](https://github.com/github4me/my-little-days/actions/runs/38445012598),
  attempt 1. Inputs: `database_bootstrapped=true`, `adopt_ef=false`. All five jobs
  passed; 435 API and 80 disposable-SQL migrator tests. The existing target is
  App Service `little-days-api-522fpstfbtds2`, resource group
  `my-little-days-pilot-rg`, hosting tenant
  `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
  `4768a858-f23f-4a39-bb64-eabc9c142627`, no new slot or settings change.
- Catalog/checksum-journal verification passed with **zero pending scripts**,
  none applied. Only run-owned firewall rule `github-db-38445012598-1` was
  removed and its absence rechecked. OneDeploy
  `23b3b48d-1ed9-4e9c-840c-26ff9d480fb8`; package success **18:20:42 UTC**,
  bounded liveness success **18:22:03 UTC** after one transient startup 500.
- Fresh UI preflight observed trusted-branch restrictions on both deployment
  environments, no required reviewers/wait timer, administrator bypass enabled.
  No protection was changed. Ordinary infrastructure enable/apply gates remain
  false. No provider retention/spending dashboard was reopened.
- Sequential anonymous boundary checks at **18:23:46 UTC**: live/ready 200;
  session, AI capabilities and empty prediction POST 401. These are not
  authenticated SQL or live-model acceptance. No private records/tokens sent.
- Client tree `f45fbe3036632791c6d146baff6820ec1864da5b` contains 523 files,
  exactly 13 approved overlays over immutable build65. Source archive SHA-256
  `4062e9f2645bfe8eff172a7b24499d9d8d2fb30db49bc8fbd81a0fe9b684f53a`.
  Fresh frozen checks passed **1063 full +75 focused AI +25 component +3 App
  +5 privacy**, zero failures/skips. Browser data is synthetic; 28 captures and
  37 hashed evidence items bind to this revision. Watch35/widget10 also passed.
- Local **0.2.3 (66)** Store archive passed Phone/Watch/widget signature/profile,
  production configuration, OTA-off, runtime, locale and dSYM UUID checks.
  IPA SHA-256 `36775a1de30c462cc913abe3e314cadcfbbebd8cfa63c305a99cc95cf1a9a3b1`.
  Actual signed-Hermes dataflow proves debug output is gated to iOS build66 only;
  builds65/67 and non-iOS are disabled. Independent artifact audit reproduced the
  proof and verified 77 source hashes and all three symbol sets. Final feature
  inspection passed **18:25:10 UTC**. Operation-owned temporary certificate
  copies were removed; existing managed credentials remain unchanged.
- Apple validation passed **18:27:19 UTC**, no errors. The single exact-IPA
  upload succeeded **18:29:31.441 UTC**, no errors, delivery
  `aa6187f0-ebe0-43b3-ad87-83442af43fc6`. Final readback at **18:40:12 UTC**
  confirmed delivery **COMPLETE**, no errors/warnings, and **0.2.3 (66)**
  **VALID / IN_BETA_TESTING** in the existing internal **Team (Expo)** and
  **Early Birds** groups. External state is READY_FOR_BETA_SUBMISSION; no external
  review or group change occurred. Public **0.2.2 (58)** remains READY_FOR_SALE.
  Do not re-upload this delivery. Only working-checkout
  iOS build-number bookkeeping advanced 65→66 after upload; frozen artifacts
  remain unchanged.

Physical iPhone/iPad/Watch and authenticated real-provider acceptance remain
pending. Browser disposition is scoped TestFlight **ship**; native disposition
is **recapture**. This is not public App Store release approval. Do not use a
real family session/payload to eliminate the test gap. Evidence is under
`work/ai-overlap-release-20261014/` and `artifacts/MyLittleDays-0.2.3-66.*`.
Merge only this checkpoint and its operation record into a fresh remote runbook;
do not publish the dirty local runbook wholesale.

## Whole-day AI and build 65 checkpoint — 13 October 2026 UTC / 14 October AEDT

See [the whole-day AI operation record](AI-WHOLE-DAY-2026-10-13.md) for the
historical preparation checkpoint, schema 2 behavior and preserved schema 1
compatibility. This update records completed stages, not public-release approval.
Existing model/services/settings are retained; no provider retention or
spending-dashboard check was repeated and no new credential/resource was added.

- Backend `bb0209163d769272df455e7542d4081809c35686` deployed in trusted-branch
  workflow `38399539520`, attempt 2, completed **12:59:50 UTC**. Attempt 1 stopped
  on an unrelated browser-fill assertion before migration/deployment; unchanged-
  SHA rerun succeeded without weakening tests. The existing App Service is
  `little-days-api-522fpstfbtds2` in `my-little-days-pilot-rg`, hosting tenant
  `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
  `4768a858-f23f-4a39-bb64-eabc9c142627`; no slot/settings change was made.
  Catalog/journal verification found **zero pending SQL scripts**, none applied;
  only run-owned firewall rule `github-db-38399539520-2` was removed and verified
  absent. Backend CI passed 406 API and 80 disposable-SQL migrator tests.
- Anonymous sequential checks at **13:00:48 UTC**: health live/ready 200;
  session, AI capabilities and empty prediction POST 401. These prove the public
  boundaries, not authenticated SQL access or model inference. Evidence:
  `work/ai-whole-day-20261013/backend-release-verification.json`.
- Public privacy/support commit `be0b4d481d6138d167464a485523f2b7ed045c83` changed
  only the two approved HTML files. Pages run `38399720457` succeeded; coordinator
  verified both unchanged public URLs HTTP 200 and exact approved bytes. Full
  hashes and renewed-consent/prior-plan disclosures are in the operation record.
- Build 65 frozen tree `7c74ff35f0c19326f9e44b4e56611754b91b3327` contains 523
  files with exactly 24 approved overlays/two additions over build64. Frozen
  checks passed **1,042 full + 54 focused AI + 19 component + 3 App + 5 privacy**;
  all failures/skips zero. Browser evidence is synthetic, source-bound and
  isolated from native Metro transforms; 22 captures are retained.
- Local **0.2.3 (65)** Store archive, Phone/Watch/widget signatures, production
  configuration, OTA-off, dSYM UUIDs and exact signed-Hermes debug dataflow passed.
  IPA SHA-256 `b49fe3811af22eb10e1d8ddac639975d2c9c4b7fe8e7231ad9517c3f961ad2e5`;
  final feature inspection passed **13:06:38 UTC**. Operation-owned temporary
  signing material was removed; existing managed credentials were unchanged.
- Apple validation passed **13:08:41 UTC**; the single exact-IPA upload succeeded
  **13:11:06.042 UTC**, with no errors. Delivery
  `322d122f-0c08-4b94-97ae-01c3512d18fd` is **COMPLETE** at **13:15:00 UTC**,
  with no errors/warnings. Exact **0.2.3 (65)** is **VALID / IN_BETA_TESTING**,
  available to **Team (Expo)** and **Early Birds**, both internal groups.
  External state is **READY_FOR_BETA_SUBMISSION**, not external approval.
  Evidence: `release-prep/upload.json` and `apple-status-1791897300440.json`.
  Do not re-upload this delivery. Public
  **0.2.2 (58)** remains READY_FOR_SALE. After upload success, only the checkout's
  iOS build-number bookkeeping advanced 64→65; frozen archive/IPA are unchanged.

Signed-in provider/schema 1/2 and physical iPhone/iPad/Watch acceptance remain
pending. Browser disposition is scoped TestFlight **ship**; native disposition
is **recapture**, not a production certification. Evidence is under
`work/ai-whole-day-20261013/release-prep/` and `artifacts/MyLittleDays-0.2.3-65.*`.
For later GitHub publication, merge only this reviewed section into a freshly
read remote runbook with an expected-SHA lease; never publish the dirty local
runbook wholesale. The operation-owned `runbook-checkpoint-fragment.md` contains
only this section.

## AI TestFlight and activation checkpoint — 13 October 2026

See [the AI TestFlight operation record](AI-TESTFLIGHT-2026-10-13.md) for the
current scoped build64 and activation procedure. The owner kept the AUD 50
budget and approved public OpenAI disclosures. On the corrected OpenAI project,
the existing enforced USD 50 ceiling was lowered to USD 25, with alerts at
USD 5/25; final UI readback confirmed the lower enforced limit. This is a
conservative equivalent with currency/tax/enforcement headroom, not an exact
AUD-denominated guarantee. Retention controls were not reopened; the prior
owner ZDR approval remains an attestation, not fresh independent verification.
Privacy/support commit `6d99f4e467bf614f87797cce05754ed69f9f062c` was published
to the existing public Pages repo, with successful deployment and exact live
byte verification. Separate app consent remains required. On the existing
production App Service, the four non-secret AI activation/approval gates were
then saved true (basis and exact fields in the operation record), while the
key stayed masked and unchanged, model remained `gpt-6-luna` and temperature
support false. Post-change health/routing/authentication checks passed at
10:34:10 UTC. This is not signed-in model/SQL or physical-device acceptance.
Build64 frozen tests and signed Phone/Watch/widget inspections passed. Apple
validation and the single upload succeeded at 10:46:11 UTC; exact delivery is
PROCESSING with no errors/warnings at the final 10:55:57 UTC readback. TestFlight availability and
device acceptance are not yet implied. Public App Store 0.2.2 (58) is unchanged.

## AI backend deployment checkpoint — 13 October 2026

See [the scoped deployment record](AI-BACKEND-DEPLOYMENT-2026-10-13.md) for the
current target, live GitHub protection/variable readback, migration prerequisite,
exact tests and release acceptance. The owner requested no repeat retention or
spending-cap checks; those checks and approval flags are unchanged. This backend
deployment keeps AI disabled and is separate from AI activation or TestFlight.
Run `38380435550` deployed `7a79d5ebccd2ba0205fae5624b59e508de304c72`
successfully: all CI passed, migration `0009` applied, final catalog check showed
zero pending scripts, and temporary firewall access was removed. Live anonymous
health and protected-route checks passed after startup propagation. Signed-in
SQL/API and physical-device acceptance remain outstanding; see the release record.

## Planned AI sleep activation — 12 October 2026 (not deployed)

The local pure-AI implementation is documented in [AI sleep integration](AI-SLEEP-INTEGRATION.md). This section adds future manual steps; it does **not** revalidate the historical inventory or record a deployment. No model account, paid resource, secret, live setting, privacy publication or real-child-data request was created by this implementation. Keep `SleepAi:Enabled=false` until every gate below is evidenced.

**Owner decisions and access check — 13 October 2026:** The owner corrected the
intended OpenAI project to `proj_Z63Ed6CGtNfXyC5QIHmui8gg`, replacing the earlier
`proj_q4Hs0ZFWWeAWX0FeyCLENgEO`. The current selection is **Personal → Default
project**, and **Settings → General → Project ID** was read back successfully.
The earlier project-access blocker is resolved; do not request another account
switch. The owner has confirmed Zero Data Retention approval and authorized an
**AUD 50/month** AI budget. Do not ask for these decisions again. Owner confirmation
is distinct from effective provider configuration; no real-child traffic is enabled.

Read-only **Project settings → Limits** inspection showed `$0.00 / $50.00`,
**Limit not enforced**, a 100% alert, and allowed models `gpt-6-luna` and
`gpt-5.6-luna`. The edit form's **Enforce a hard limit** switch was off. No value
was edited or saved. The form labels its currency only as `$`; do not treat that
as AUD or configure USD 50 against an AUD 50 authorization. Verify the provider's
currency and use a conservative equivalent with conversion/enforcement headroom
before saving an enforced limit and reading it back.

Attempting to open **Organization settings → Data controls → Data retention**
was blocked by another Chrome extension UI. The effective retention configuration
has not been read back. To resume browser work, dismiss that extension UI; do not
change credentials or create another project. Then verify the effective retention
policy for the corrected project and continue the configuration/evaluation steps
below using the recorded owner decisions. No provider, Azure, credential or
activation setting was changed, no secret was accessed, and no AI request was sent.

**Selected model — 13 October 2026 (local only):** The owner selected
`gpt-6-luna`. The local backend default and `SleepAi:Model` now match. OpenAI's
[model page](https://developers.openai.com/api/docs/models/gpt-6-luna) lists this
exact ID as its default snapshot with Responses and structured-output support;
no dated suffix is published. The model-name gate now permits this one exact
reviewed exception in addition to existing dated IDs, retaining every other
activation check. Do not invent a dated `gpt-6-luna` ID or switch models silently.
When the existing deployment prerequisites are met, set **App Service → Settings
→ Environment variables → App settings → `SleepAi__Model`** to `gpt-6-luna` on the
verified target below, keep `SleepAi__SupportsTemperature=false`, and leave
`SleepAi__Enabled=false` until activation acceptance is complete. Read back only
non-secret settings; ensure no prior environment override selects another model.
Expected result: the configured request uses exactly `gpt-6-luna`, with no
temperature, no stored/background output or tools, and strict JSON validation.
No live provider/Azure setting or model request was changed by this selection.

**Credential storage decision — 13 October 2026 (instructions only):** The owner
requires no Key Vault or additional paid Azure service. Use the existing App
Service's encrypted-at-rest application settings; the backend already binds
`SleepAi__ApiKey` to `SleepAi:ApiKey`. This needs no new Azure resource or code
change. Existing hosting and OpenAI usage charges still apply. No credential was
created/read/saved and no live setting was changed while documenting this path.

- In OpenAI **Reticle Information Technology Pty Ltd → My Little Ones** (current
  labels verified in the retry below; previously Personal → Default project), confirm project ID
  `proj_Z63Ed6CGtNfXyC5QIHmui8gg`, then open **API keys → Create new secret key**.
  Use a dedicated project API key named `my-little-days-sleep-api`, restricted to
  the permissions needed to create Responses API requests. Do not create an
  organization Admin API key. The project ID itself is not a credential.
- In Azure, verify the hosting tenant, subscription, resource group, app and
  intended environment/slot in step 1 below. On existing App Service
  `little-days-api-522fpstfbtds2`, open **Settings → Environment variables → App
  settings → Add**. Copy the key directly from OpenAI into the value for
  `SleepAi__ApiKey` (two underscores, no surrounding quotes). Never send it through
  chat or include it in screenshots, source, Expo settings or shell history.
- Add/update `SleepAi__Model=gpt-6-luna`, `SleepAi__SupportsTemperature=false`
  and `SleepAi__Enabled=false`; leave unrelated settings and all remaining
  activation gates unchanged. Select **Apply** in each entry dialog, then
  **Apply** on the Environment variables page to persist the changes. Coordinate
  with any deployment first: applying app settings restarts the API.
- Verify the exact setting name is present with its value masked and the
  non-secret fields match. Do not export the full settings collection or reveal
  the key to prove it exists. Restrict Azure access: principals allowed to read
  app settings can access secrets, despite encryption at rest. Rotate the key
  if exposed. Keep any retained copy in the owner's password manager, not this repo.
- Expected result: server-only credential prepared, AI still disabled. This
  does not deploy the new backend or prove the key/model permissions work. Once
  the reviewed AI backend is deployed, verify authenticated capabilities remain
  `enabled:false`; validate provider access later with synthetic inputs as part
  of the existing activation checks, never with real child records just to test
  a key. Record only configuration presence/status, not the secret.

Sources: [OpenAI key setup](https://developers.openai.com/api/docs/quickstart),
[OpenAI permissions](https://developers.openai.com/api/docs/guides/rbac),
[App Service settings](https://learn.microsoft.com/en-us/azure/app-service/configure-common?tabs=portal#configure-app-settings),
[App Service security](https://learn.microsoft.com/en-us/azure/app-service/overview-security),
and [.NET environment configuration](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/?view=aspnetcore-10.0#environment-variables-configuration-provider).

**Credential follow-up — 13 October 2026 (read-only):** After the owner reported
setup complete, the existing Azure portal tab confirmed hosting tenant
`7b7e6e31-a778-4334-aee2-e969fa27fd0e`, the subscription/resource group/App Service
in step 1, and no slot path. `SleepAi__ApiKey` is present with source **App
Service**; its value was left hidden and was not copied or tested. Individual
non-secret values read back as `SleepAi__Model=gpt-6-luna`,
`SleepAi__SupportsTemperature=false`, and `SleepAi__Enabled=false`. **Apply** and
**Discard** were disabled, with no pending settings edits. No live setting was
changed, no new Azure resource was created and no provider request was made.
Opening the existing OpenAI retention tab was again blocked by another Chrome
extension UI. Dismiss that UI before continuing provider verification; effective
retention and enforced spending controls remain unverified. This check establishes
saved configuration presence, not key validity, a deployed AI release or readiness
to enable the feature.

**Browser retry — 13 October 2026 (read-only, access restored):** On the owner's
request to retry, the prior OpenAI tab no longer existed. A fresh tab loaded
successfully, so the extension-popup blocker above is no longer the current
blocker. The visible organization is **Reticle Information Technology Pty Ltd**
and project **My Little Ones**; General still shows the correct project ID
`proj_Z63Ed6CGtNfXyC5QIHmui8gg` and residency **Global**. No names were edited.
Organization **Data controls → Data retention** showed **API call logging:
Disabled**, but no Zero Data Retention policy/organization-project controls were
visible; the project settings also exposed no Data retention tab. This is not
proof that ZDR is absent or that it is effective. Owner approval remains recorded,
but effective ZDR for this project still needs authoritative confirmation; do not
replace that check with the API-logging toggle or `store:false`.

Project **Limits** showed `$0.00 / $50.00`, **Limit not enforced**, alerts at 10%
and 100%, and allowed models `gpt-6-luna` / `gpt-5.6-luna`. No enforced project
cap was evidenced. [OpenAI's spend-limit reference](https://developers.openai.com/api/reference/resources/admin/subresources/organization/subresources/projects/subresources/spend_limit/methods/update)
defines USD amounts, not AUD; preserve the owner's AUD 50 authorization with
conversion/enforcement headroom rather than interpreting the displayed 50 as AUD.
No settings were saved, no key was revealed or tested, and no inference or
child-data request was sent. The saved Azure key's project association is not
established by these UI reads. Continue with effective retention and enforced
spending verification, then the existing disabled-deployment/evaluation gates.

**Integration-test checkpoint — 13 October 2026, 05:46 UTC / 16:46 AEDT:**
After the owner reported the controls updated, read-only inspection of the same
OpenAI project showed **Limit enforced**, `$0.00 / $50.00`, and “Requests will
start to fail when limit is reached.” This supersedes the earlier unenforced
observations above. The displayed 50 is not evidence of an AUD-denominated cap:
the provider spend-limit reference specifies USD. Resolve the AUD 50-equivalent
ceiling with conversion/enforcement headroom before production activation.
Organization **Data controls → Data retention** still showed API call logging
**Disabled**, without an effective ZDR policy visible. No setting was changed.

Azure **Settings → Environment variables → App settings**, on the same hosting
tenant/subscription/resource group/App Service in step 1, still showed the key
present and hidden, `SleepAi__Model=gpt-6-luna`,
`SleepAi__SupportsTemperature=false`, and `SleepAi__Enabled=false`, with no
pending edits. Local synthetic checks passed: **server Passed: 84, Failed: 0,
Skipped: 0; client Passed: 36, Failed: 0, Skipped: 0**. Exact commands and the
mocked-provider scope are recorded in [AI sleep integration](AI-SLEEP-INTEGRATION.md#integration-test-rerun--13-october-2026).

To test the saved key in place without copying it to the Mac or chat, opened the
existing App Service **Development Tools → SSH → Go**. Chrome blocked automation
on the new Azure SSO/SSH tab because another extension UI was open. No terminal
command or live provider request ran; no secret was revealed or copied. The
owner must dismiss/complete that extension UI on the Azure SSH tab before retry.
Expected next result: the existing App Service SSH console is reachable, then a
bounded synthetic-only request can verify key/model access without changing
activation flags. Do not treat local tests or SSH navigation as live integration
acceptance. No deployment, production enablement, SQL test, device test or
real-child-data request occurred in this checkpoint.

**Integration retry — 13 October 2026, completed 05:52 UTC / 16:52 AEDT:**
On the owner's explicit retry, the same App Service **Development Tools → SSH**
tab opened successfully and displayed **SSH CONNECTION ESTABLISHED**. This
resolves the SSH extension-UI blocker recorded above. Runtime preflight checked
the exact `WEBSITE_SITE_NAME`, `SleepAi__Enabled=false`,
`SleepAi__Model=gpt-6-luna`, `SleepAi__SupportsTemperature=false` and nonempty key
presence without printing its value. No settings or activation flags were edited.

Two bounded, sequential synthetic-only requests were made from that existing
container to `https://api.openai.com/v1/responses`, explicitly binding
`OpenAI-Project: proj_Z63Ed6CGtNfXyC5QIHmui8gg`. Each used `gpt-6-luna`,
`store:false`, `background:false`, the current strict sleep JSON schema, maximum
4096 output tokens, a 10-second connect/35-second overall timeout, and no retries
or redirects. The server key stayed inside a non-tracing SSH subshell and was
passed to curl's standard-input configuration, not a command argument or file.
Only allowlisted status/usage fields and synthetic output text were displayed;
raw errors/headers and unrelated environment values were not displayed. No
software was installed or remote files written.

- Empty records: HTTP **200**, response **completed**, model **gpt-6-luna**,
  `insufficient_data` with `periods:[]`, as expected; usage 243 input / 38 output
  tokens. Exact output JSON/status/keys were checked locally.
- Fictional seven-day history plus today: **86 generated records**, age **100
  days**, IANA zone **Australia/Melbourne**, fictional clock **13 October 2026
  16:55 AEDT**. HTTP **200**, response **completed**, model **gpt-6-luna**,
  two predicted periods; usage 4635 input / 677 output tokens. The exact output
  transcribed from the SSH result passed the existing app temporal validator
  unchanged, with a synthetic response envelope/clock for this diagnostic.

The detailed synthetic results are in [AI sleep integration](AI-SLEEP-INTEGRATION.md#live-provider-smoke-tests--13-october-2026).
These checks establish working saved credentials and provider/model/project
access, not a deployed API, SQL-backed authorization, signed-in device acceptance,
prediction accuracy or effective ZDR. No real child records were sent. Preserve
all rollout gates: verify effective retention and the AUD-equivalent cap, deploy
the reviewed backend disabled, and complete authenticated end-to-end acceptance
before production enablement. The 120 earlier local test passes remain separate
evidence from these two live provider requests.

1. **Resolve the deployment target read-only.** In Azure Portal, confirm hosting tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription `4768a858-f23f-4a39-bb64-eabc9c142627`, resource group `my-little-days-pilot-rg`, App Service `little-days-api-522fpstfbtds2`, and the intended environment/slot. Recheck the deployed SHA, current environment protections, SQL/recovery readiness and resource ownership. Preview may share production data. Do not re-enable paused infrastructure gates, provision a new SQL database, or assume old inventory is live. Expected result: a frozen, explicitly approved target/configuration; this change needs no DbUp migration.
2. **Approve a provider project before provisioning or spending.** In the intended OpenAI organization's project/data-controls settings, record the selected organization/project identifiers (not secrets), approved data handling/processing locations, and documented child-data authorization. Obtain and verify Zero Data Retention for the exact organization/project/model/Responses configuration before transmitting a child's personal data. `store:false`, removing names, or a budget notification is not evidence of Zero Data Retention. Verify the selected `gpt-6-luna` model ID and strict JSON Schema support against current provider documentation, using the documented exact-ID exception above. Expected result: approved provider configuration and a synthetic evaluation only; do not enable real-child traffic merely to test credentials.
3. **Verify an enforceable spending stop.** Agree the maximum spend with the owner and demonstrate a provider or gateway hard stop covering all app instances/projects/keys used by this feature. The implementation's per-instance daily and per-account hourly counters are only abuse controls, reset on process restart, and are not a monetary cap or a distributed quota. Expected result: a recorded hard-limit test, without child records; otherwise `SleepAi__HardSpendControlVerified` stays `false`.
4. **Configure server-only secrets and settings, initially disabled.** With explicit deployment approval, follow the direct App Service credential instructions above on the verified target; do not provision Key Vault or another paid secret service. Put the key directly in the encrypted-at-rest `SleepAi__ApiKey` application setting; never in Expo variables, GitHub source, app bundles, logs or this runbook. Set `SleepAi__Model=gpt-6-luna`; keep `SleepAi__Enabled=false` and `SleepAi__SupportsTemperature=false`. Only after documented verification set `SleepAi__ChildDataProcessingApproved`, `SleepAi__ZeroDataRetentionApproved`, and `SleepAi__HardSpendControlVerified` to `true`. Initial quota fields are `SleepAi__MaxRequestsPerAccountPerHour=6` and `SleepAi__MaxRequestsPerInstancePerDay=200`; a change requires a cost review. Expected result after the AI backend is deployed: authenticated `GET /v2/sleep-predictions/capabilities` still returns `enabled:false` until deliberate activation. Do not print the key during verification. App-setting saves restart the API; allow bounded startup propagation, one health request at a time.
5. **Publish the correct privacy materials before activation.** Review the provider-specific child-data practices and cross-border/retention obligations with the owner. Prepare corresponding changes in `github4me/my-little-days-privacy` (privacy and support pages), then verify the actual public URLs after an authorized GitHub-plugin publish. In App Store Connect, review **App Privacy**, the privacy-policy URL and the version's **App Review Information**. Explain optional third-party AI sharing, the exact minimized age/sleep/feed input, explicit consent and revocation, no local fallback, and behavior when AI is unavailable. Preserve existing disclosures for family sharing and other services. Do not claim the prior privacy label covers this new processor; publication/declarations need owner approval.
6. **Validate the frozen release, then opt in.** Deploy the reviewed API SHA through the verified release path with the feature still disabled. Verify authenticated SQL-backed account/family-grant authorization, cross-account denial, recovery-gate denial and disabled capabilities using dedicated synthetic accounts only. Run schema/timeout/refusal/expired-result, midnight/DST, and held-out prediction-quality checks against the selected model; passing unit tests do not establish infant sleep prediction accuracy. Build iOS locally with verified public URL/IDs/scope, demo flag `0`, runtime and distribution; test on a connected physical iPhone before an independently authorized TestFlight upload. Cover English/Hans/Hant, light/night, large text/VoiceOver, offline/revocation/restart and account/family switches. Expected result: separate API, model-quality and physical-device acceptance evidence, with no production-family mutations.
7. **Activation and rollback.** Only after all preceding evidence and explicit approval, set `SleepAi__Enabled=true` on the verified target. Verify authenticated capability becomes enabled and that no records leave the device before that user's explicit AI consent. Confirm the same-account/same-profile response revision is rendered unchanged and invalid/expired replies never become a local prediction. Roll back by setting `SleepAi__Enabled=false`; new server requests then fail closed. An already delivered client result can remain until its 15-minute expiry or a context/record change, so server shutdown alone is not immediate remote erasure. In-app revocation immediately clears predictions and aborts the local request, stops future sharing, and cannot recall data already sent. Record the release/configuration IDs and evidence, never records or credentials.

**Master deployment review (29 September):** the committed feature and master
branches match, but live `FAMILY_INFRA_BRANCH` and all four environment branch
rules still select `feature/family-invitations`. Live SQL has migrations 0001–0008;
0009 is not applied. The current Basic database and paused infrastructure gates
were confirmed. See the [readiness review and ordered cutover plan](MASTER-DEPLOYMENT-READINESS-2026-09-29.md)
for current evidence and exact steps; the review changed documentation only.

This is the operator's step-by-step reference for infrastructure, SQL bootstrap, customer authentication, API settings and releases. It records known values without storing secrets. Existing names containing `pilot` are compatibility identifiers: do not rename them or create replacement resources just because the product now supports full family sharing.

**Security release prerequisite (17 September):** follow the [security remediation and release checklist](SECURITY-REMEDIATION-2026-09-17.md) before the next database/API deployment. It documents automatic exact-IP firewall checks, additive DbUp migration 0004, the restore maintenance gate and the new native-only preview runtime. A manually maintained GitHub IP list is no longer required. No live firewall/settings changes or production restore were performed by that code remediation. Independent recovery evidence remains required; a maintenance flag is not a recovery ledger.

**Backend update (17 September, 10:40 Sydney):** [release 35167068255](https://github.com/github4me/my-little-days/actions/runs/35167068255) successfully deployed `d41b7a1`, including migration 0004. SQL journal/schema, temporary firewall cleanup, retained operator access, API liveness/readiness and unauthenticated rejection were checked. A signed-in phone refresh/read/sync is still required. Both deployment environments have branch restrictions but no required reviewers; see the [reviewer setup steps](AZURE-DATABASE-DEPLOYMENT.md#4-github-protect-and-configure-the-database-environment). Do not assume a separate approval prompt will appear with the current settings.

## 1. Current status and where to resume

Status below combines the historical setup conversation with the explicitly dated live verification on 16–17 September 2026. The latest SQL migration/schema, deployment result, firewall cleanup and HTTP health/rejection checks were verified directly on 17 September. Unverified or historical rows are marked separately; this is not a full audit of Azure/GitHub.

| Area                                                 | Recorded status                                                                                                                                        | Next action                                                                                                                                                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bicep infrastructure                                 | Successful deployment output supplied                                                                                                                  | Reuse existing resources                                                                                                                                                                                                  |
| SQL identity bootstrap                               | User confirmed rows created                                                                                                                            | Do not recreate the database                                                                                                                                                                                              |
| DbUp                                                 | Migrations 0001–0005 applied; all journal hashes, indexes, counter trigger and aggregate counter reconciliation independently verified on 17 September | Future scripts start with 0006 and update the version-specific verifier; see section 22                                                                                                                                   |
| API deployment identity and GitHub setup             | User reported completed                                                                                                                                | Its client ID still needs recording in the private operator inventory                                                                                                                                                     |
| Customer mobile/API registrations                    | IDs supplied and recorded below                                                                                                                        | Verify redirect, scope, consent and token version                                                                                                                                                                         |
| Customer default domain, OTP flow, Graph credentials | Completion not confirmed                                                                                                                               | Complete sections 8–9                                                                                                                                                                                                     |
| Directory credential diagnostic                      | Rechecked App Service: corrected client `538d93ee-1d58-43cb-adcd-68e094200621` is active; token acquisition and reading the signed-in user succeed     | Earlier client-ID blocker resolved by operator; no further credential rotation indicated                                                                                                                                  |
| Customer admission compatibility                     | Strict support for the observed `creationType=null`, `federated`/`mail` OTP account format deployed in `2fec7dcbfff90f72631600cd1c4a5d68ff07102f`      | Release 35043608849 passed all CI, migration, deployment and liveness checks. Live Graph lookup returns exactly the same enabled account. Native sign-in still needs the user's device retry; do not recreate the account |
| App Service runtime settings                         | API starts; exact deployed settings and customer authentication not audited                                                                            | Verify section 10; do not recreate valid settings                                                                                                                                                                         |
| API liveness                                         | Direct liveness/readiness GETs returned 200 on 17 September; unauthenticated capabilities returned 401                                                 | Proceed to authenticated/native checks; this does not verify SQL or Graph                                                                                                                                                 |
| Latest API/database workflow                         | Release 35172852363 succeeded for `581834c`; migration, receipt counters, temporary firewall cleanup and API health independently verified             | Test signed-in refresh/read/sync on the phone; do not rerun Bicep or initialization                                                                                                                                       |
| Native sign-in and two-device acceptance             | Not verified                                                                                                                                           | Complete sections 12–13                                                                                                                                                                                                   |
| Expo preview variables                               | Read back through EAS CLI: all four public values match, with `EXPO_PUBLIC_FAMILY_UI_DEMO=0`                                                           | Verify actual build environment selection and device provisioning before building                                                                                                                                         |
| Expo account/project and devices                     | CLI confirmed `expo4chao/little-days`, expected project ID and two iPhones on Apple team `A9974KXQ4G`; user confirmed the same phones will be used     | Verify both are included in signing; no cloud build started by these checks                                                                                                                                               |
| Local mobile preflight                               | Type check and 161 tests passed; iOS JS export passed with the recorded live public settings and demo `0`                                              | Signed native build and device acceptance still required                                                                                                                                                                  |
| Signed iOS preview                                   | EAS CLI verified build `eb360c84-c263-49be-ac63-217ad61dda19` is `FINISHED`, profile `preview`, distribution `INTERNAL`, version `0.2.0` build `18`    | Install on the registered phones and test real sign-in; not submitted to TestFlight by this task                                                                                                                          |

**While a release runs:** avoid pushing a new commit to the trusted branch before its revision recheck, changing deployment variables, rerunning Bicep, or changing App Service settings without coordinating the release. App-setting changes can restart the API. Wait for the run result before deciding on recovery. Do not assume a running or green deployment means customer sign-in works.

### Immediate next steps after API liveness

1. Check the current GitHub run's migration, firewall cleanup and API jobs are successful; a live URL can also be served by an earlier deployment.
2. In the customer tenant verify sections 7–8: mobile redirect, delegated permission/admin consent, API token version and the OTP-only flow associated with the mobile registration. Reuse completed configuration.
3. Verify sections 9–10: directory Graph consent/credential and the actual customer default issuer domain. Liveness does not test Graph access or credential validity.
4. Configure/build the real native app using section 12, not the UI-demo profile.
5. Follow section 13 with two disposable accounts/phones before using real family records. No new infrastructure deployment or SQL initialization is needed merely because the API is now live.

## 2. Resource and identity inventory

### Hosting directory: infrastructure and deployment only

| Item                                           | Known value                                                                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Hosting tenant ID                              | `7b7e6e31-a778-4334-aee2-e969fa27fd0e`                                                                           |
| Subscription ID                                | `4768a858-f23f-4a39-bb64-eabc9c142627`                                                                           |
| Resource group                                 | `my-little-days-pilot-rg`                                                                                        |
| Existing Linux B1 plan                         | `ProdRG/reticelASP`, Australia Southeast                                                                         |
| Web App                                        | `little-days-api-522fpstfbtds2`                                                                                  |
| API origin                                     | `https://little-days-api-522fpstfbtds2.azurewebsites.net`                                                        |
| Stable family history ID                       | `64136b6e-01e2-4c48-890f-bef208eac9e3` (App Service value independently verified unchanged on 17 September 2026) |
| SQL server                                     | `little-days-sql-522fpstfbtds2`                                                                                  |
| SQL hostname                                   | `little-days-sql-522fpstfbtds2.database.windows.net`                                                             |
| Database                                       | `little-days-family`                                                                                             |
| Runtime managed identity object ID             | `fbb9ee76-3e03-4089-a94c-3548f74ad35a`                                                                           |
| SQL administrator                              | `Chao Wang`, type `User`                                                                                         |
| SQL administrator object ID                    | `a57bbcf8-5aec-4ac5-82e0-c02b450fc5d0`                                                                           |
| Infrastructure preview app client ID           | `23ff75d4-ed66-4929-93cf-c0223c41a1f7`                                                                           |
| Infrastructure deployment app client ID        | `440d17a0-8501-415a-9579-8f8de7d3c2f8`                                                                           |
| Database migration app client ID               | `f122630b-8e09-4aa1-a6c4-1bb122945afb`                                                                           |
| Database migration service principal object ID | `a7f2dbde-d334-401a-b6df-a24baf0a6f43`                                                                           |
| API deployment app                             | `my-little-days-api-deploy`; client ID not supplied in conversation                                              |

### Customer directory: parent accounts and application authentication

| Item                                  | Known value                                                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Customer tenant ID                    | `deab2578-7cd3-4152-b5db-f430d6b638f8`                                                                                               |
| Default customer domain               | App Service currently configures `mylittledayscustomers.onmicrosoft.com`; compare against customer directory's actual default domain |
| Mobile registration                   | `my-little-days-mobile`                                                                                                              |
| Mobile client ID                      | `abce8eb9-baf9-4c17-8801-20d0716a0e4d`                                                                                               |
| Mobile app-registration object ID     | `705f603b-b07d-484d-bfd9-6d182114941f`                                                                                               |
| API registration                      | `my-little-days-api`                                                                                                                 |
| API client ID                         | `9233837e-60c2-45c6-871b-96bd9cc8e007`                                                                                               |
| API app-registration object ID        | `f86866db-e6ee-45ec-aa78-890042e48b4d`                                                                                               |
| Directory access registration         | `my-little-days-directory`, client ID `538d93ee-1d58-43cb-adcd-68e094200621`, customer tenant confirmed by user                      |
| Directory registration object ID      | `caf5630f-a587-4442-b7fd-98ed56b18d14` (not the client ID)                                                                           |
| Directory service principal object ID | `c42091bb-b1e6-4796-bed1-285129ceaddc` (not the client ID)                                                                           |
| Native redirect                       | `mylittledays://auth`                                                                                                                |
| API delegated scope                   | `api://9233837e-60c2-45c6-871b-96bd9cc8e007/Family.ReadWrite`                                                                        |

Use **Application (client) IDs** in app configuration and Azure login. Use the appropriate **service principal/managed identity object ID** when verifying SQL principals or RBAC identities. An app-registration object ID is not interchangeable with its Enterprise application object ID.

GitHub `AZURE_TENANT_ID` remains the **hosting** tenant. API `Entra__TenantId` and mobile `EXPO_PUBLIC_ENTRA_TENANT_ID` use the **customer** tenant. Never substitute one for the other.

## 3. GitHub environments and common variables

Repository: [github4me/my-little-days](https://github.com/github4me/my-little-days).

1. Open repository **Settings → Environments**.
2. Reuse or create these environments:

   | Environment            | Purpose                 | Protection                                     |
   | ---------------------- | ----------------------- | ---------------------------------------------- |
   | `family-infra-preview` | Read-only Bicep what-if | Exact trusted branch restriction               |
   | `family-infra`         | Apply infrastructure    | Required reviewer and exact branch restriction |
   | `family-database`      | DbUp migrations         | Required reviewer and exact branch restriction |
   | `family-pilot`         | API deployment          | Required reviewer and exact branch restriction |

3. Under deployment branches/tags choose selected branches and add `feature/family-invitations` exactly. Do not assume an environment name creates protection.
4. Configure reviewers for the three write environments. Disable administrator bypass where available. Prevent self-review when a separate reviewer is available; a solo operator needs a workable review arrangement.
5. If your GitHub plan/repository visibility does not support the required protections, leave privileged deployment disabled pending a reviewed alternative.
6. Open **Settings → Secrets and variables → Actions → Variables** and record these repository variables:

   | Variable                        | Value                                   |
   | ------------------------------- | --------------------------------------- |
   | `FAMILY_INFRA_BRANCH`           | `feature/family-invitations`            |
   | `AZURE_SUBSCRIPTION_ID`         | `4768a858-f23f-4a39-bb64-eabc9c142627`  |
   | `AZURE_TENANT_ID`               | `7b7e6e31-a778-4334-aee2-e969fa27fd0e`  |
   | `AZURE_INFRA_PREVIEW_CLIENT_ID` | `23ff75d4-ed66-4929-93cf-c0223c41a1f7`  |
   | `AZURE_INFRA_DEPLOY_CLIENT_ID`  | `440d17a0-8501-415a-9579-8f8de7d3c2f8`  |
   | `SQL_ADMIN_OBJECT_ID`           | `a57bbcf8-5aec-4ac5-82e0-c02b450fc5d0`  |
   | `SQL_ADMIN_DISPLAY_NAME`        | `Chao Wang`                             |
   | `SQL_ADMIN_PRINCIPAL_TYPE`      | `User` (capital U)                      |
   | `FAMILY_INFRA_ENABLED`          | `true` only once preview setup is ready |

7. In **family-infra → Environment variables**, set `FAMILY_INFRA_APPLY_ENABLED=true` only after protection is ready, and `FAMILY_INFRA_CAPACITY_CONFIRMED=true` only after reviewing shared-plan capacity.

These IDs and flags are variables, not credentials. Never put customer Graph secrets, SQL passwords or access tokens in them. Check for conflicting environment overrides if a run shows unexpected values.

See [the infrastructure guide](AZURE-GITHUB-INFRA.md) for the exact workflow behavior and [GitHub environment documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) for protection availability.

## 4. Hosting identities: federation and Azure role assignment

### 4.1 Create or locate each hosting app

1. In [Azure Portal](https://portal.azure.com), switch to hosting tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`.
2. Open **Microsoft Entra ID → App registrations → All applications**.
3. Locate the existing registration before creating anything. The four purposes are infrastructure preview, infrastructure apply, database migration and API deployment.
4. If missing, choose **New registration**, enter its purpose-specific name, select this organization only and leave redirect empty.
5. Record the Application (client) ID. Do not create a client secret for GitHub deployment.

### 4.2 Configure each federated credential

1. Open the registration → **Certificates & secrets → Federated credentials → Add credential**.
2. Use the GitHub scenario only if its generated subject matches the actual workflow claim. Otherwise use **Other issuer** with the exact values below.
3. Issuer: `https://token.actions.githubusercontent.com`.
4. Audience: `api://AzureADTokenExchange`.
5. Use the corresponding subject:

   | Registration                   | Subject                                                                             |
   | ------------------------------ | ----------------------------------------------------------------------------------- |
   | `my-little-days-infra-preview` | `repo:github4me@4475381/my-little-days@1360277237:environment:family-infra-preview` |
   | `my-little-days-infra-deploy`  | `repo:github4me@4475381/my-little-days@1360277237:environment:family-infra`         |
   | `my-little-days-db-migrate`    | `repo:github4me@4475381/my-little-days@1360277237:environment:family-database`      |
   | `my-little-days-api-deploy`    | `repo:github4me@4475381/my-little-days@1360277237:environment:family-pilot`         |

6. Give the credential a descriptive name and save.
7. Confirm issuer/subject/audience against the current workflow's binding or Azure login log. These subjects follow this repository's observed immutable-ID format; do not replace them with the older `repo:owner/repo:...` form unless the actual claim changes. Never print or copy the raw token.

### 4.3 Assign roles in the correct screen and scope

1. Open the **target Azure resource or subscription**, not the app registration's API permissions page.
2. Select **Access control (IAM) → Add → Add role assignment**. The Role assignments list itself is not the role-selection wizard.
3. Select the reviewed role. Some roles appear under the privileged-administrator role category rather than job-function roles.
4. On **Members**, choose **User, group, or service principal → Select members**.
5. Search for the exact app name and verify its identity. Select the service principal, not your personal account.
6. Choose **Review + assign**, then verify the resulting assignment's scope.
7. If Add role assignment is disabled, ask the hosting role administrator to perform it; application ownership does not itself grant Azure RBAC-assignment permission.

| Principal              | Role/scope to verify                                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Infrastructure preview | Custom role in [github-infra-preview-role.example.json](../infra/github-infra-preview-role.example.json), assigned at the hosting subscription for subscription metadata/what-if. No write roles.                                      |
| Infrastructure apply   | Preserve the reviewed existing assignments. Needs subscription deployment/resource-group operations, target RG resource management and existing-plan join. No Owner, role-assignment management or SQL data-plane rights are required. |
| Database migration     | Custom role in [github-database-role.example.json](../infra/github-database-role.example.json), assigned only at `little-days-sql-522fpstfbtds2` SQL server.                                                                           |
| API deployment         | **Website Contributor**, assigned only at `little-days-api-522fpstfbtds2` Web App. No database privileges.                                                                                                                             |

For a custom role: open **Subscription → IAM → Add → Add custom role**, import/review the linked JSON, create it, then make the separate role assignment at the scope specified above. `AssignableScopes` in a role definition does not itself grant access.

The exact infrastructure-apply role names were not supplied in the setup record, and there is no checked-in apply-role JSON. For disaster recovery, record/export the reviewed assignment names and scopes privately; do not guess a broad replacement grant. The [infrastructure guide](AZURE-GITHUB-INFRA.md) specifies the required operations.

Portal reference: [assign Azure roles](https://learn.microsoft.com/en-us/azure/role-based-access-control/role-assignments-portal).

## 5. Bicep: initial deployment and future changes

**SQL Basic migration applied on 17 September 2026:** see the [dedicated Basic migration record and procedure](AZURE-SQL-BASIC-MIGRATION.md). The ordinary workflow remains free-only and its cloud gates are disabled. See section 24 for verification and the required steady-state integration before re-enabling infrastructure.

Infrastructure is already created. This section is for reference, not an instruction to redeploy now.

1. Review [Bicep parameters](../infra/bicep/pilot.parameters.example.json) and the current infrastructure diff.
2. Confirm the existing plan remains `ProdRG/reticelASP`; review its CPU/memory usage and the impact on the app already hosted there.
3. Confirm SQL free-offer eligibility and cost expectations. Do not accept an automatic paid fallback or shared-plan resize.
4. Complete sections 3–4 before enabling apply.
5. Open **Actions → Family infrastructure → Run workflow** and select the trusted branch, or push a reviewed infrastructure change to it. Documentation-only edits do not trigger infrastructure deployment.
6. Review the preview job, commit and proposed resource changes. This is a what-if, not a guarantee of deployer permissions or capacity.
7. Approve `family-infra` only when the preview and capacity are acceptable.
8. Record the output resource names, API URL, SQL hostname/database and managed identity ID. Preserve existing successful values in section 2.
9. Continue with SQL/customer/API configuration: Bicep does not perform those steps.

Do not run a local infrastructure apply alongside GitHub. Infrastructure apply and API/database releases use the same concurrency group. If a revision or configuration fingerprint becomes stale, start and review a fresh run; do not bypass the checks.

## 6. SQL: one-time bootstrap and migration environment

### 6.1 Bootstrap identities (already reported complete)

1. Open SQL server **little-days-sql-522fpstfbtds2 → Networking**.
2. If needed for an operator connection, temporarily allow only your current public IPv4. Keep **Allow Azure services** off. Preserve reviewed App Service outbound-IP rules.
3. Connect using SSMS or VS Code MSSQL, selecting **Microsoft Entra ID – Universal with MFA support** (or the client's equivalent interactive Entra option).
4. Sign in as the configured administrator **Chao Wang**. Server is `little-days-sql-522fpstfbtds2.database.windows.net`; select database **little-days-family**, not `master`. Keep encryption enabled and certificate validation on.
5. Open [sql-bootstrap.sql](../infra/sql-bootstrap.sql). In a private local copy, replace:

   | Variable            | Value                           |
   | ------------------- | ------------------------------- |
   | `@ExpectedDatabase` | `little-days-family`            |
   | `@RuntimeIdentity`  | `little-days-api-522fpstfbtds2` |
   | `@MigrationGroup`   | `my-little-days-db-migrate`     |

6. Verify the named identities uniquely resolve in the hosting tenant. Runtime object ID: `fbb9ee76-3e03-4089-a94c-3548f74ad35a`. Migration service principal object ID: `a7f2dbde-d334-401a-b6df-a24baf0a6f43` (not registration object ID `5d7fdc0e-9ec7-4e4b-a63a-d0f114c5270e`).
7. Review and execute the bootstrap against the dedicated database. It creates contained users, runtime-role membership and migration privileges; it does not create the application tables.
8. Verify the users and runtime role exist. If directory lookup fails, resolve it with the SQL/Entra administrator rather than switching to SQL passwords or granting Graph privileges to the API managed identity.
9. Remove only your temporary operator firewall rule when finished.

### 6.2 Configure GitHub database environment

In **Settings → Environments → family-database → Environment variables**, set:

| Variable                       | Value                                                  |
| ------------------------------ | ------------------------------------------------------ |
| `AZURE_SUBSCRIPTION_ID`        | `4768a858-f23f-4a39-bb64-eabc9c142627`                 |
| `AZURE_TENANT_ID`              | `7b7e6e31-a778-4334-aee2-e969fa27fd0e`                 |
| `AZURE_DB_MIGRATION_CLIENT_ID` | `f122630b-8e09-4aa1-a6c4-1bb122945afb`                 |
| `FAMILY_DB_RESOURCE_GROUP`     | `my-little-days-pilot-rg`                              |
| `FAMILY_DB_SERVER_NAME`        | `little-days-sql-522fpstfbtds2`                        |
| `FAMILY_DB_NAME`               | `little-days-family`                                   |
| `FAMILY_DB_MIGRATIONS_ENABLED` | `true` only after bootstrap and environment protection |

Do not add a manual IP-list variable. If `FAMILY_DB_APPROVED_FIREWALL_RULES_JSON`
was already added, it is unused by the updated workflow and may be removed.
Existing exact-IP rules, including the retained operator address, stay unchanged.
The helper automatically rejects broad ranges, all-Azure access, malformed or
non-public addresses, duplicate names and stale runner rules, before and after
adding its own temporary runner rule. It does not verify ownership or continued
need for other exact IPs. Review SQL server **Networking → Public access** against
App Service **Properties** when the network changes. No new secret or Azure
resource is needed. See the [step-by-step security checklist](SECURITY-REMEDIATION-2026-09-17.md#required-githubazure-steps-before-deploying-the-api).

DbUp, not the API, initializes and upgrades schema. Do not run the old API `--migrate` command or manually apply table-grant scripts. See [database deployment](AZURE-DATABASE-DEPLOYMENT.md) for transaction, journal and adoption details.

## 7. Customer tenant and mobile/API registrations

### 7.1 Locate the customer tenant

1. Open [Entra admin center](https://entra.microsoft.com) and switch directory to **deab2578-7cd3-4152-b5db-f430d6b638f8**.
2. Confirm this is an External ID customer tenant, not the hosting workforce directory.
3. Open the tenant overview/custom domain names and record its actual default `<domain>.onmicrosoft.com`. The domain is not derivable from its GUID or app name.
4. Do not recreate the tenant or registrations already listed in section 2.

For a future rebuild only: **Entra ID → Overview → Manage tenants → Create → External**, choose name/domain/location, link the subscription/resource group, review and create. Location cannot be changed later. Keep hosting resources in the original directory. [Microsoft tenant setup](https://learn.microsoft.com/en-us/entra/external-id/customers/quickstart-tenant-setup)

### 7.2 Mobile registration

1. In the customer directory open **App registrations → my-little-days-mobile**.
2. Confirm client ID `abce8eb9-baf9-4c17-8801-20d0716a0e4d` and supported accounts in this organization only.
3. Under **Owners**, add the responsible administrator if missing.
4. Open **Authentication → Add a platform → Mobile and desktop applications**.
5. Add the custom redirect exactly `mylittledays://auth` and save.
6. Do not substitute an MSAL-generated `msauth` URI. Do not create a mobile secret or enable implicit/password/device-code flows for this app.

### 7.3 API registration, scope and token version

1. Open **my-little-days-api** in the same customer directory; confirm client ID `9233837e-60c2-45c6-871b-96bd9cc8e007`.
2. Add a responsible administrator under **Owners**. No redirect or secret is needed for this token-resource registration.
3. Open **Expose an API → Application ID URI → Add** and save:

   ```text
   api://9233837e-60c2-45c6-871b-96bd9cc8e007
   ```

4. Select **Add a scope** and enter:

   | Field                      | Value                                                                        |
   | -------------------------- | ---------------------------------------------------------------------------- |
   | Scope name                 | `Family.ReadWrite`                                                           |
   | Who can consent            | `Admins only`                                                                |
   | Admin consent display name | `Access your family's records`                                               |
   | Admin consent description  | `Allow My Little Days to read and update records in families you belong to.` |
   | State                      | `Enabled`                                                                    |

5. Save the scope. Under **Authorized client applications → Add a client application**, enter mobile client ID `abce8eb9-baf9-4c17-8801-20d0716a0e4d`, check `Family.ReadWrite` and save.
6. Open **Manifest**, find the existing `api` object and set `requestedAccessTokenVersion` to numeric `2`. Preserve every other property, especially the newly created scope; save.

### 7.4 Mobile delegated permission and consent

1. Return to **my-little-days-mobile → API permissions → Add a permission → My APIs**.
2. Select **my-little-days-api → Delegated permissions → Family.ReadWrite → Add permissions**.
3. Select **Grant admin consent** for the customer tenant and confirm.
4. Verify the permission status is granted. If the API is not listed, check directory selection and owners on both registrations.
5. The mobile requested scope must be exactly `api://9233837e-60c2-45c6-871b-96bd9cc8e007/Family.ReadWrite`.

This is a delegated API scope, not a family administrator role. Family permissions remain in the application's database. References: [expose an API](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-configure-app-expose-web-apis), [client permissions](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-configure-app-access-web-apis).

## 8. Customer email-code sign-up/sign-in flow

1. Stay in the customer tenant.
2. Open **External Identities → All Identity Providers → Email One-time-passcode** and ensure it is enabled.
3. Open **External Identities → User flows → New user flow**.
4. Use a descriptive name, for example `MyLittleDaysSignUpSignIn`.
5. Under identity providers select **Email Accounts → Email one-time passcode**.
6. Keep the flow email-OTP-only; do not enable password or social identity providers. Graph represents email OTP itself as `federated` with issuer `mail`; that internal representation is supported and does not mean other federated providers are enabled. Changing providers requires a separate compatibility/security review.
7. Select only needed user attributes, such as display name if required. Do not collect unnecessary family information through registration.
8. Create the flow; open **Applications → Add application** and select **my-little-days-mobile**. Do not attach the token-resource API or directory-service registration as the interactive client.
9. Verify the mobile registration is associated with this flow and test the real email-code experience using a disposable customer account when the native build is ready.

Entra sends sign-in verification codes. Family invitations themselves are still discovered in the app; no invitation-email delivery service is required. Reference: [Microsoft user flows](https://learn.microsoft.com/en-us/entra/external-id/customers/how-to-user-flow-sign-up-sign-in-customers).

## 9. Server-only customer directory credentials

The setup below uses shared credentials for account lookup and deletion. The user explicitly approved reusing this existing Entra registration for the token-cache update. Keep the existing registration, consent, secret and `Admission__UseAccountDeletionCredentials=true`; no separate registration is required. The cached application token retains the existing delete permissions, so protect API process access, logs and memory dumps as described in section 23. The numbered steps below are the original provisioning instructions, not changes required for this rollout.

1. In the **customer** tenant open **App registrations → New registration**.
2. Name it `my-little-days-directory`, select this organization only, leave redirect empty and register. If it already exists, inspect/reuse it.
3. Record its Application (client) ID and add a responsible administrator owner.
4. Open **API permissions → Add a permission → Microsoft Graph → Application permissions** (not delegated).
5. Add `User.ReadWrite.All` and `User.DeleteRestore.All`.
6. Grant administrator consent in the customer tenant; verify both permissions show granted.
7. Do not assign privileged directory-administrator roles to this app. It must not be reused as a GitHub deployer or embedded in mobile configuration.
8. Open **Certificates & secrets → Client secrets → New client secret**, choose an appropriate expiry and create it.
9. Copy the secret **Value**, not the secret ID, directly into restricted App Service configuration in section 10. Record its expiry and a rotation reminder in a private operator system.
10. Never put the value in this document, Git, GitHub variables/artifacts, Expo settings, screenshots or chat. If accidentally exposed, rotate it.

`User.ReadWrite.All` covers the required reads and active-user deletion; `User.DeleteRestore.All` covers permanent deleted-user removal. Separate read/deletion registrations remain an alternative documented in [Azure family setup](AZURE-FAMILY-SETUP.md), but do not mix the two configuration modes.

References: [read user permissions](https://learn.microsoft.com/en-us/graph/api/user-get?view=graph-rest-1.0), [delete active users](https://learn.microsoft.com/en-us/graph/api/user-delete?view=graph-rest-1.0), [permanent deletion](https://learn.microsoft.com/en-us/graph/api/directory-deleteditems-delete?view=graph-rest-1.0).

## 10. Configure the API in App Service

Coordinate this step with the running release: saving settings can restart the service. No settings are changed by writing this runbook.

The table below records the shared-credential configuration retained for the token-cache rollout. No App Service setting change is required to enable caching after the updated API is deployed. Keep the existing directory credentials and tenant/history/database settings unchanged; section 23 describes verification and release. Do not reapply settings merely to enable this cache.

1. Switch Azure Portal back to the **hosting** directory.
2. Open **App Services → little-days-api-522fpstfbtds2 → Settings → Environment variables → App settings**.
3. Add/update each setting below. Double underscores are intentional; do not use the Object IDs or hosting tenant where customer values are requested.

   | App setting                                | Value                                                                         |
   | ------------------------------------------ | ----------------------------------------------------------------------------- |
   | `Entra__TenantId`                          | `deab2578-7cd3-4152-b5db-f430d6b638f8`                                        |
   | `Entra__Audience`                          | `9233837e-60c2-45c6-871b-96bd9cc8e007`                                        |
   | `Entra__MobileClientId`                    | `abce8eb9-baf9-4c17-8801-20d0716a0e4d`                                        |
   | `Family__PublicBaseUrl`                    | `https://little-days-api-522fpstfbtds2.azurewebsites.net`                     |
   | `Family__HistoryId`                        | `64136b6e-01e2-4c48-890f-bef208eac9e3` — preserve across ordinary deployments |
   | `Admission__Mode`                          | `Directory`                                                                   |
   | `Admission__LocalAccountIssuer`            | Actual customer `<domain>.onmicrosoft.com` from section 7                     |
   | `Admission__EmailOtpOnly`                  | `true` after the real OTP-only flow is configured                             |
   | `Admission__UseAccountDeletionCredentials` | `true`                                                                        |
   | `AccountDeletion__GraphClientId`           | `538d93ee-1d58-43cb-adcd-68e094200621`                                        |
   | `AccountDeletion__GraphClientSecret`       | Secret Value from section 9; server-only                                      |
   | `AccountDeletion__WorkerEnabled`           | `true`                                                                        |
   | `AccountDeletion__PollIntervalMinutes`     | `120`                                                                         |

4. The user supplied `64136b6e-01e2-4c48-890f-bef208eac9e3` as the history ID. Verify the App Service setting matches; do not generate a replacement for this deployment. If a different valid value is already in use, reconcile the discrepancy before changing it. Only for a separate first-time setup with no existing history ID, generate one locally in PowerShell:

   ```powershell
   [guid]::NewGuid().ToString()
   ```

   Keep it stable on ordinary releases. Database restore is a different recovery procedure; see section 15.

5. With credential reuse enabled, omit **both** `Admission__GraphClientId` and `Admission__GraphClientSecret`. Check that older settings do not leave nonempty separate credentials configured.
6. Add app setting **ConnectionStrings__FamilyDatabase** with this value:

   ```text
   Server=tcp:little-days-sql-522fpstfbtds2.database.windows.net,1433;Database=little-days-family;Authentication=Active Directory Managed Identity;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;
   ```

7. Save/Apply the settings. No SQL password or Key Vault is needed. Restrict who can read/update App Service settings and deploy code.
8. Check **Identity → System assigned** is **On** and its object ID matches section 2. Do not toggle it off/on, which could change the identity used by SQL.
9. Keep **Authentication / Easy Auth** disabled; the ASP.NET API validates bearer tokens itself.
10. Under **Configuration → General settings** (or the portal's stack settings), confirm Linux .NET 10 and startup command `dotnet LittleDays.FamilyApi.dll`. Do not configure a migration startup command. Keep the provisioned HTTPS/TLS and Always On settings.
11. Confirm SQL Networking contains the reviewed Web App outbound-IP rules. Do not enable all-Azure/all-Internet access as a connection workaround.
12. If startup fails, inspect sanitized application logs for missing setting names. Do not dump environment variables, secrets or request tokens.

`Admission__EmailOtpOnly=true` does not create the Entra flow. Directory mode deliberately fails startup when required identity/directory settings are missing; do not switch to a permissive/static fallback just to get a green health check.

## 11. API deployment environment and release steps

### 11.1 GitHub API variables

Open **Settings → Environments → family-pilot → Environment variables**:

| Variable                      | Value                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `AZURE_CLIENT_ID`             | Hosting `my-little-days-api-deploy` client ID; still to record, not `9233837e-...` |
| `AZURE_TENANT_ID`             | `7b7e6e31-a778-4334-aee2-e969fa27fd0e`                                             |
| `AZURE_SUBSCRIPTION_ID`       | `4768a858-f23f-4a39-bb64-eabc9c142627`                                             |
| `AZURE_WEBAPP_NAME`           | `little-days-api-522fpstfbtds2`                                                    |
| `FAMILY_API_PUBLIC_URL`       | `https://little-days-api-522fpstfbtds2.azurewebsites.net`                          |
| `FAMILY_PILOT_DEPLOY_ENABLED` | `true` only after protections and runtime configuration are ready                  |

The `pilot` environment/flag names remain intentional. OIDC uses the hosting deployer, while the deployed API validates customer access tokens; these are different identities.

### 11.2 Start a new release (not while the current run is still active)

1. Ensure reviewed code is committed/pushed to the trusted branch and no conflicting deployment is in progress.
2. Open **Actions → Deploy family API and database → Run workflow**.
3. Select **feature/family-invitations**, not `master`, in the branch dropdown.
4. Check **database_bootstrapped** because the SQL identities were bootstrapped and you reviewed the release's SQL changes.
5. Leave **adopt_ef=false** for this DbUp-managed database, including subsequent runs. It is only for reviewed legacy EF adoption, not a normal retry option.
6. Run. There is **no release SHA input**; the workflow pins the selected commit automatically.
7. Review validation and CI results. Before approving **family-database**, review the pinned commit and migration diff. A newer branch head makes the approval stale.
8. DbUp opens access only for the runner's exact IPv4, applies pending migrations and removes its firewall rule. Both migration and cleanup must succeed before API deployment.
9. Approve **family-pilot** when ready. The previously built API artifact is deployed and `/health/live` checked.
10. Record the run link, pinned SHA, database outcome, firewall cleanup outcome and API outcome privately, without tokens/customer payloads.

If a run is still active, let it finish; the checklist above is a reference for a later release, not an instruction to start a duplicate.

## 12. Configure the next native mobile build

### 12.1 Add the public connection settings in Expo

Setup checkpoint, 16 September 2026: the user confirmed saving all four variables below plus `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. A subsequent read-only `eas env:list preview` check confirmed those five exact public values. Account/project checks also matched the expected project. This is not a completed build or a verification of customer authentication.

1. Sign in to [Expo](https://expo.dev) and select account **expo4chao**.
2. Open the existing **little-days** project. Confirm its project ID is `a5210f78-8729-46d4-82a4-7d1d40d30ac6`; do not create a second project because the store display name is My Little Days.
3. Open the project's **Environment variables** page (under project settings if grouped there).
4. Create or update each of the four values below as a string with **Plain text** visibility, assigned to the **preview** environment only for this first integration build.
5. Save each variable and verify its preview environment badge. Avoid duplicate names/conflicting account-wide values.
6. Check that `EXPO_PUBLIC_FAMILY_UI_DEMO` is absent or `0` for the real preview environment, not `1`. Never add Graph secrets or SQL credentials here.

These are public identifiers/URLs embedded into the mobile bundle, not passwords:

```dotenv
EXPO_PUBLIC_FAMILY_API_URL=https://little-days-api-522fpstfbtds2.azurewebsites.net
EXPO_PUBLIC_ENTRA_TENANT_ID=deab2578-7cd3-4152-b5db-f430d6b638f8
EXPO_PUBLIC_ENTRA_CLIENT_ID=abce8eb9-baf9-4c17-8801-20d0716a0e4d
EXPO_PUBLIC_ENTRA_API_SCOPE=api://9233837e-60c2-45c6-871b-96bd9cc8e007/Family.ReadWrite
```

The API's `Family__HistoryId` is not an extra mobile environment variable. Reference: [EAS environment variables](https://docs.expo.dev/eas/environment-variables/).

### 12.2 Preflight the real preview build

1. Use the local project directory `C:\Git\little-days-offline-v0.1.0\little-days` and the reviewed `feature/family-invitations` code. Preserve unrelated local changes; do not reset the checkout.
2. Verify EAS login/project with these read-only commands (log in interactively if needed; never share passwords or Apple verification codes in chat):

   ```powershell
   npx eas-cli@latest whoami
   npx eas-cli@latest project:info
   ```

3. Check the resolved build configuration:

   ```powershell
   npx eas-cli@latest config --platform ios --profile preview
   ```

4. Confirm profile **preview**, distribution **internal**, channel **preview**, project ID above and bundle identifier `com.littledays.babylog`. The checked-in preview profile explicitly sets `environment: preview`; confirm that the resolved configuration retains it. Before assigning the next iOS build number, inspect recent EAS builds across both preview and production: local version management means a production build can already have consumed the next number. Do not reuse a known existing build number.
5. Do not select **ui-preview**: that profile explicitly enables the UI-only demo. Verify no demo flag or unexpected local `.env` values override real connection settings. Do not print unrelated secret variables while checking.
6. Run `npm run verify` and `npm run export:ios` with the intended public configuration available locally. A local export without the EAS settings does not prove the cloud build has them; review cloud environment selection as well.
7. Before uploading, review the EAS upload inputs/exclusions for local/private files (including the existing unrelated `work/` directory). Do not upload private operator files or credentials simply because they are untracked.

Preflight evidence, 16 September 2026: `npm run verify` passed (111 unit, 33 controller, 8 family UI and 9 owner-setup tests, plus TypeScript). `npm run export:ios` passed with the four recorded public values and demo `0` explicitly set for that process; local dotenv loading was disabled for this check. `.easignore` excludes `work/`, `.env*`, dependencies, server files and generated bundles. This is JavaScript/local validation, not proof of native signing, device storage or Entra login. CLI used for the read-only checks: EAS CLI `24.6.0`.

Reference: [using EAS variables in builds](https://docs.expo.dev/eas/environment-variables/usage/).

### 12.3 Register the two test iPhones

1. This route uses an **internal ad hoc preview**, not TestFlight. It requires the intended Apple Developer team and each phone in the provisioning profile.
2. Check existing devices:

   ```powershell
   npx eas-cli@latest device:list --apple-team-id A9974KXQ4G
   ```

   Read-only check on 16 September 2026 found two registered iPhones on **Chao Wang (Individual)**, team `A9974KXQ4G`. Device names were empty. The user subsequently confirmed the same previously used phones will be tested; no new device registration is needed if those records match. Registration alone does not prove inclusion in an existing provisioning profile: verify both during signing. For noninteractive checks, supply `--apple-team-id A9974KXQ4G --non-interactive`; without the team flag, this CLI required a team selection and stopped. Do not store full UDIDs in this document.

3. If either phone is missing, run `npx eas-cli@latest device:create`, choose the website registration method, and open the generated link on that iPhone in Safari. Follow the device-registration prompts. Keep the UDID private.
4. Register both phones before the build. During interactive signing, confirm both are included in the provisioning profile; a saved old profile may omit a newly registered phone.
5. If Apple is still processing a newly registered device, wait for processing rather than treating an install failure as an app-code issue.

### 12.4 Build, install and identify the exact version

Verified build checkpoint (16 September 2026): [preview install/build page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/eb360c84-c263-49be-ac63-217ad61dda19), source commit `0437e70b581962e810e3607826348393716d0a3f`, iOS `0.2.0 (18)`, internal profile `preview`, finished at `2026-09-16T00:45:15.875Z`. EAS reported no build error. This does not independently verify the embedded environment values, provisioning device list, successful installation or customer login. Use this exact build page instead of starting a duplicate build.

1. Once configuration, checks and device registration are complete, start the build deliberately:

   ```powershell
   npx eas-cli@latest build --platform ios --profile preview
   ```

2. Follow interactive signing prompts for the correct Apple team and device list. Do not use a noninteractive build with an outdated provisioning profile.
3. Wait for success. Record the build ID, source revision, app version/build number, profile, channel and environment. Review logs for environment selection without publishing credential material.
4. Open that **specific completed build's** install link/QR on each included iPhone and install. Do not use a generic old saved preview link. Do not submit to TestFlight as part of this ad hoc step.
5. The preview uses the existing app's bundle identifier and may replace its installed copy. Prefer spare phones with disposable data. Before replacement or joining a family, preserve important offline-only data using the existing supported backup process; joined-family backup remains blocked by design. Do not uninstall a data-bearing app to troubleshoot installation.
6. Launch and compare the app footer/version with the intended build. Current builds have `updates.enabled=false`: there is no OTA refresh to wait for, and publishing an EAS Update does not update these installs. If old UI appears, compare the installed version/build with this exact completed native build's install page. Do not uninstall a data-bearing app or publish an unrelated update to troubleshoot it.
7. Proceed to section 13: real email-code login first, then family creation/invitation on two phones. If sign-in fails, capture the non-sensitive error and stop before importing real family records.

An old installed build does not gain newly embedded settings merely because Azure changed. Reference: [Expo internal distribution and device provisioning](https://docs.expo.dev/build/internal-distribution/).

The API/database GitHub workflow does not build or distribute the iPhone app. Device provisioning and App Store review remain separate from this Azure setup.

### 12.5 Optional: build on your own Mac instead of Expo cloud

This is an alternative discussed on 16 September 2026, not a confirmed switch or a completed Mac setup.

Local compilation uses your Mac rather than EAS cloud build workers, avoiding cloud build usage for that compilation. It does not cancel an existing Expo subscription or remove Apple membership, Azure hosting, hardware/electricity or other service costs. Expo's free plan currently includes 15 iOS cloud builds per month; check the account's current quota/plan before assuming a cloud build will cost money. [Expo pricing](https://expo.dev/pricing)

1. Use a Mac capable of running the Xcode/iOS SDK required by this project's Expo SDK. Install and open Xcode, complete its first-launch setup, and select its command-line tools. Install a supported Node version (see `package.json`), CocoaPods and fastlane for EAS local iOS builds. Validate the actual Mac/tool versions before beginning; they have not been inspected here.
2. Check out the same reviewed feature revision on the Mac and run `npm ci`. Windows-only uncommitted files do not automatically transfer; review/sync intended changes without copying private drafts or credentials.
3. Sign into the same Expo account and verify `expo4chao/little-days`. Keep the existing Apple team, bundle ID and registered-phone signing setup.
4. Make all four public connection values plus demo `0` from section 12.1 available to the local build. Verify the resolved preview configuration. Do not assume cloud-only secret variables are available locally or put server credentials on the Mac for a mobile build.
5. Run the local checks, then deliberately start compilation from the project directory:

   ```sh
   npx eas-cli@24.6.0 build --platform ios --profile preview --local
   ```

6. Confirm signing includes both registered phones. Preserve the resulting signed IPA outside Git and record its source revision/profile. A local build does not automatically provide the same hosted Expo build/install page as a cloud build; arrange a supported IPA installation route for the registered devices before proceeding to section 13.
7. For quick attached-device development, `npx expo run:ios --device` is another route, but it is a development build workflow, not a replacement command for producing the signed preview artifact above.

Apple Developer Program membership is still needed for this ad hoc distribution route and TestFlight/App Store distribution (currently USD 99/year or local pricing). Free Xcode personal-device testing has limitations and is a separate workflow, not the team's current distribution setup. [Apple membership](https://developer.apple.com/help/account/membership/program-enrollment)

Local EAS builds still authenticate with Expo and can retrieve managed signing credentials. See [Expo local builds](https://docs.expo.dev/build-reference/local-builds/) for tool requirements and limitations. No paid plan changes, cloud builds or Mac installs are performed by adding these instructions.

## 13. Verify service and privacy behavior before real family use

### First installed-phone checkpoint

1. Open the exact completed build link in section 12.4 in Safari on the first registered iPhone and use its install control. Repeat on the second phone. Do not uninstall an existing data-bearing copy if installation fails.
2. Launch **My Little Days / 小日子** and check version `0.2.0`, build `18` where displayed. These numbers can recur across previews; the exact EAS build link is the primary install reference.
3. Open **More / 我的 → My account / 我的账户 → Sign in / 登录**. After sign-in, **Family sharing / 家庭共享** appears directly below **Baby profile / 宝宝档案**; tap it once to open the family menu. Signed-out users do not need to enter a family screen to register or sign in.
4. For a first-time customer, tap **No account? Create one** on the hosted sign-in page, enter a disposable test email, complete email-code verification and any required profile fields. Use a separate customer test email from the tenant administrator where possible. An Azure/Expo administrator account is not automatically a customer account in this tenant. After initial registration, use normal Sign in on later visits. Never share the OTP, passwords or access tokens in chat/screenshots.
5. Confirm the browser returns to the app and it shows the signed-in account. Stop at this checkpoint before creating/joining a family with existing personal records; review import/replacement warnings first.
6. If the page shows UI-demo wording, sign-in is unavailable, the callback does not return, or an error appears, record the non-sensitive message and installed build identity. A green EAS build is not authentication verification.

First-device observation, 16 September 2026: the user reached the branded Entra customer sign-in page and received **We couldn't find an account with this email address**, with **No account? Create one** available. This shows the hosted login page is reachable, not that token exchange, API admission or SQL access works. Complete self-service customer registration first; do not create a workforce guest invitation or rebuild the app for this message. If the email was already registered, check spelling and customer tenant rather than assuming a new account is needed. If registration requests a password, pause and check the linked OTP-only flow instead of weakening API admission. [Microsoft first-user sign-up instructions](https://learn.microsoft.com/en-us/entra/external-id/customers/quickstart-get-started-guide)

### Full two-device acceptance

#### Diagnostic checkpoint: registration returns to app, but Sign in remains

Observed on 16 September 2026: after reporting account creation, the user returned to the app and saw **The action's result could not be confirmed**, while the Sign in button remained. Public liveness was rechecked and returned HTTP 200. Native sign-in is **not yet verified**.

Code inspection: the app performs browser authorization, code/token exchange and secure storage, then calls authenticated `/v1/me` to identify the account. The screenshot's generic message does not identify which stage failed. In particular, API `identity_unavailable` (Graph credential/permission/connectivity failures) currently falls through to this generic message; unmapped token-exchange errors can also do so. These are candidate causes, not a confirmed diagnosis. Do not delete/recreate the account, reset data, weaken authentication or rebuild solely on this evidence.

The attempted read-only App Service setting check was blocked by Azure CLI `Status_InteractionRequired`; cached `az account show` output alone did not prove usable access. To resume operator-assisted read-only inspection on the host, sign in interactively:

```powershell
az login --tenant 7b7e6e31-a778-4334-aee2-e969fa27fd0e --scope https://management.core.windows.net//.default
```

Select the existing hosting subscription if prompted. Keep credentials/verification codes private. After login, inspect only allow-listed public settings (customer tenant/API/mobile IDs, admission mode/issuer and directory client ID); do not print full App Service settings or secrets. Check directory permission consent and secret validity securely if the evidence points to Graph. This login does not itself fix the customer's session.

Portal alternative: switch Entra to customer tenant `deab2578-7cd3-4152-b5db-f430d6b638f8`, open **Monitoring & health → Sign-in logs**, and locate the mobile app's interactive and noninteractive entries around the failed attempt. Record only status, error code/reason and correlation ID where needed, with private user details redacted. A successful interactive event alone does not prove token exchange or `/v1/me` succeeded. [Microsoft activity-log access](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-access-activity-logs)

#### Follow-up: directory client not found (confirmed configuration failure)

After the operator reauthenticated Azure CLI, read-only checks found:

- `Entra__TenantId`, `Entra__Audience` and `Entra__MobileClientId` match the recorded customer registrations.
- Admission mode is `Directory`, email-OTP flag is `true`, credential reuse is `true`, and the configured issuer is `mylittledayscustomers.onmicrosoft.com`. These flags do not prove the actual Entra flow/domain configuration.
- `AccountDeletion__GraphClientId` is currently `50ecf79c-fd34-40df-b008-fd286ebaa97b`.
- A client-credentials request using the existing App Service credential against the customer tenant returned HTTP 400, `unauthorized_client`, error code `700016`. No secret or token was printed/persisted. User lookup could not proceed because this token request failed.

This is a confirmed API directory-access blocker and can produce the generic banner. It does not prove token exchange on the phone succeeded or exclude additional failures. The secret's validity and Graph grants are not yet established: application lookup failed first. [Microsoft error-code reference](https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes)

Next manual steps:

1. In Entra, switch to customer tenant `deab2578-7cd3-4152-b5db-f430d6b638f8`.
2. Open **App registrations → All applications → my-little-days-directory** (or the actual server directory-access registration's name).
3. On **Overview**, compare its **Application (client) ID** and **Directory (tenant) ID** with the settings above. Do not use an Object ID, Enterprise application Object ID or secret ID as the client ID. Record/share only these public identifiers for diagnosis.
4. If the registration is missing, complete section 9 in the customer tenant. Do not substitute the mobile/API token-resource registration or a hosting deployment app; do not delete existing registrations merely to troubleshoot.
5. Once the correct registration is established, an authorized operator updates App Service `AccountDeletion__GraphClientId` and ensures `AccountDeletion__GraphClientSecret` is that same app's secret Value. Coordinate the restart caused by Apply. Never paste the secret into chat or this document.
6. Verify the customer's Graph Application permissions/admin consent from section 9. Retest the directory token request and read-only identity lookup before retrying the phone login.
7. Retry Sign in with the already-created customer account. No database reset or native rebuild is indicated for a server-only directory credential correction.

No Azure settings, registrations, permissions or accounts were changed by this diagnostic session.

Subsequent confirmation, 16 September 2026: the user supplied the actual directory registration above. A diagnostic request using **correct client ID `538d93ee-1d58-43cb-adcd-68e094200621` with the existing App Service secret** succeeded (HTTP 200). The resulting Graph application permissions included both `User.ReadWrite.All` and `User.DeleteRestore.All`. A read-only customer lookup also returned HTTP 200; it found zero matches for the email from the earlier screenshot. The email actually used during completed registration may differ, so this does not establish that registration failed. No tokens, secrets or customer payloads were logged or saved.

The immediate correction is now specific:

1. In the hosting tenant, open **App Services → little-days-api-522fpstfbtds2 → Settings → Environment variables → App settings**.
2. Edit **AccountDeletion__GraphClientId** to **538d93ee-1d58-43cb-adcd-68e094200621**.
3. Leave the existing secret unchanged; it passed this check. Leave the customer tenant, mobile/API IDs and history ID unchanged.
4. Apply/Save during a suitable restart window, then retry Sign in with the exact email used for customer registration. No native rebuild is needed for this server-only correction.
5. If login still fails, compare the actual registered email/account and directory identity shape rather than recreating the account or assuming all remaining authentication stages are verified.

This correction was subsequently verified as active in App Service. It was applied by the operator, not by the diagnostic requests.

#### Follow-up: actual email-code account format is rejected by current API

After the user reported the same banner again, read-only checks established:

1. The corrected directory client ID is active. Its existing credential can acquire a Graph token and read the exact user object from a successful mobile sign-in event (HTTP 200).
2. Mobile registration has public/native redirect `mylittledays://auth`, with no Web/SPA redirect entries. The API registration exposes enabled `Family.ReadWrite` and requests v2 access tokens; the mobile registration requests that API scope.
3. Available customer-tenant mobile sign-in events included successful interactive events at `2026-09-16T00:50:27Z` and `00:50:54Z`. These do not by themselves prove native token exchange or API admission succeeded.
4. The actual enabled account has `creationType=null`, an identity with `signInType=federated` and `issuer=mail`, plus a directory-generated `userPrincipalName` identity. No user email/object ID or token is recorded here.
5. The pre-fix `GraphPublicIdentityAdmission.ParseLocalAccount` required `creationType=LocalAccount` and accepted only an `emailAddress` identity (apart from the ignored UPN). It therefore rejected the observed email-code account. This also explains why the earlier lookup restricted to `emailAddress` found zero matches; it did not prove the user was missing.

This is a confirmed code/data-format incompatibility, separate from the repaired client-ID setting. It is not yet proof of the exact error shown by the phone: `identity_not_supported` has a specific message in current mobile code, whereas the screenshot shows the generic fallback. Token exchange/storage and the exact deployed/mobile error path still need verification; do not mark login fixed merely after changing admission parsing.

Do not recreate the account, switch to password login, enable arbitrary federation, bypass tenant/issuer checks or reset the database. The diagnostic turn made no changes. The subsequently authorized correction supports exactly `creationType=null`, `federated`/`mail`, with one customer-tenant UPN anchor. Legacy local email support remains. The lookup now uses `mail` for OTP and checks the same object ID, email and method on a single enabled result; unsupported providers, guest creation types, mixed identities and ambiguous results still fail closed. JWT tenant/audience/client/scope checks and family permissions are unchanged.

Correction verification and release steps (16 September 2026):

1. Regression tests reproduced the rejection before the code change. After the correction, all 46 admission tests pass, including actual OTP shape, lookup issuer, duplicates, disabled users, wrong tenant anchors, guest/social accounts and changed lookup results.
2. Local `dotnet test server/LittleDays.slnx --configuration Release --no-restore` passed 89 tests; 47 SQL-dependent tests were skipped locally because no disposable SQL connection was configured. `npm run verify` also passed the TypeScript check and 161 mobile/domain/controller/UI tests. The deployment workflow runs SQL coverage against disposable SQL before release.
3. A read-only check using the existing directory application credential returned the exact enabled customer via the corrected `mail` issuer filter: one result, same object, no pagination. No credentials, emails, customer object IDs or token payloads were saved.
4. Commit and push the correction to `feature/family-invitations`. In GitHub **Actions → Deploy family API and database → Run workflow**, select that branch, set **database_bootstrapped=true**, and leave **adopt_ef=false**. No new SQL scripts or Azure configuration are required for this patch.
5. Let CI complete. If GitHub requests an environment review, the operator should approve the expected commit for `family-database` and then `family-pilot`. Do not bypass environment protection or push another commit while awaiting approval.
6. Confirm migration and API deployment jobs succeed, then check `/health/live`. Liveness alone does not validate sign-in.
7. Reopen the currently installed iPhone preview (0.2.0 / Update 18) and tap **Sign in** using the existing registered email and OTP. No native rebuild or account recreation is required for this API-only patch. Confirm the family account replaces the Sign in panel before continuing with family creation/invitations.
8. If the generic banner persists, capture the retry time/timezone and screenshot. Investigate token exchange, secure storage and the authenticated `/v1/me` response separately; do not interpret successful browser sign-in as proof of those later stages. The current mobile fallback also obscures `identity_unavailable`; no mobile error-handling change is included in this server patch.

Deployment observation: API correction commit `3a9f72991653948a58283815bd31ae59e9ba1a8e` was pushed and [release 35043105949](https://github.com/github4me/my-little-days/actions/runs/35043105949) passed CI, SQL migration and Azure package deployment. Its liveness step failed after about 55 seconds while the new container was still warming up. Azure reported the new site started at `2026-09-16T01:17:34Z`, roughly 2½ minutes after package deployment finished. A subsequent independent check confirmed `/health/live` returned 200/`ok` and unauthenticated `/v1/me` returned 401/`unauthorized`. This establishes server responsiveness and an authentication boundary, not successful iPhone sign-in. The workflow retry window is being extended to five minutes before a follow-up release; do not weaken auth or reset data for transient deployment-startup errors.

Final release verification: [release 35043608849](https://github.com/github4me/my-little-days/actions/runs/35043608849), deploying commit `2fec7dcbfff90f72631600cd1c4a5d68ff07102f`, completed successfully with the five-minute retry window. Validation, TypeScript/browser checks, API/real-SQL integration, DbUp migration and API deployment/liveness all passed. Independent post-release requests again returned 200/`ok` for `/health/live` and 401/`unauthorized` for unauthenticated `/v1/me`. Next manual step: reopen the existing iPhone build and retry **More → Family sharing → Sign in** with the registered email. End-to-end native sign-in is not yet confirmed; no rebuild, registration change, new credentials or data reset is required for this patch.

1. Open [API liveness](https://little-days-api-522fpstfbtds2.azurewebsites.net/health/live). Success proves process responsiveness only, not SQL or sign-in health.
2. Using the installed native build, register/sign in with a disposable email account using an actual OTP. Verify the intended customer tenant and return to the app.
3. Verify authenticated capabilities report schema `2`, the six supported record kinds and 10 MiB seed support. Do not put access tokens in chat/logs.
4. With disposable local data, create the first family and check the reviewed initial import succeeds without duplicate records.
5. Invite a second test email in the app. Verify no invitation email is sent, the intended recipient sees the in-app invitation after signing in, and unrelated accounts cannot access it.
6. Test accept and decline. Acceptance must not upload/merge the invitee's personal history into the family.
7. On two phones, verify shared records, overlapping records, author/admin edit permissions and first-successful-write conflict handling with a refresh.
8. Verify leave/removal revokes server access and detected revocation clears the family cache/drafts. Contributions remain with the family. Do not claim a disconnected device can detect a server removal instantaneously.
9. Verify administrator transfer and account/family deletion rules using disposable accounts. Test durable cleanup and retry behavior; do not delete real customer accounts for verification.
10. Verify local backup/import restrictions for joined families. Record native/offline acceptance separately from browser tests.

The deletion worker retries every 120 minutes by default while the service/database are available. SQL pause or quota exhaustion can delay cleanup; keep the worker enabled and monitor pending deletion outcomes.

## 14. Troubleshooting and safe reruns

| Symptom                                                          | Check / next action                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SQL_ADMIN_PRINCIPAL_TYPE must be User or Group`                 | Use exactly `User` or `Group`, not lowercase `user`.                                                                                                                                                                                                                                                                                                              |
| Existing plan validation fails                                   | Inspect actual Linux/region/SKU/status and use reviewed current scripts. Do not resize the shared plan just to bypass validation.                                                                                                                                                                                                                                 |
| .NET runtime preflight fails                                     | Inspect the actual advertised runtime and checked-in runtime parsing/version. Resolve the mismatch rather than bypassing the check or changing the API target blindly.                                                                                                                                                                                            |
| Apply/capacity flags are false                                   | Review protection/capacity, then set the two flags in `family-infra`; repository enablement alone is insufficient.                                                                                                                                                                                                                                                |
| `AADSTS70025` / missing federated credential                     | Configure federation on the exact client ID used by that job, in the hosting tenant.                                                                                                                                                                                                                                                                              |
| No matching federated identity record                            | Compare issuer, full subject (including immutable IDs) and audience with the run's claims. Do not create a client secret as a workaround.                                                                                                                                                                                                                         |
| API configuration gate shows blank values                        | Check variables in **family-pilot**, exact names, and `FAMILY_PILOT_DEPLOY_ENABLED=true` after readiness.                                                                                                                                                                                                                                                         |
| Workflow missing / no Run workflow button                        | Manual discovery requires a workflow on the default branch. The repository has a discovery workflow; refresh Actions and select the feature branch. If still missing, verify remote workflow/default branch without merging unreviewed feature code.                                                                                                              |
| `Approval is stale`                                              | Branch head moved after the run was pinned. Start a fresh run at current trusted head and review it; retrying the old run keeps the old commit.                                                                                                                                                                                                                   |
| Migration succeeds, API fails                                    | Keep the successful database state. Fix runtime/deployment configuration and rerun the compatible release. Do not drop tables or delete journal entries.                                                                                                                                                                                                          |
| Need to retry after only Azure/GitHub configuration changed      | An unchanged trusted SHA can be rerun after the first run ends. Applied DbUp scripts are skipped. If code changed, use a new run.                                                                                                                                                                                                                                 |
| Migration SQL fails                                              | Inspect the failed script and transactional result. Do not force journal entries or edit already-applied migrations. Review a forward fix.                                                                                                                                                                                                                        |
| Stale `github-db-*` firewall rule                                | Confirm the owning run is finished; remove only that exact stale rule under SQL Networking. Preserve runtime/other valid rules.                                                                                                                                                                                                                                   |
| API starts but SQL fails                                         | Check managed identity, contained user/runtime grants, exact database, outbound-IP rules and SQL availability/quota. No `db_owner` grant to runtime.                                                                                                                                                                                                              |
| Invalid audience/tenant or sign-in rejection                     | Check customer IDs, delegated scope, API v2 token setting, mobile redirect/flow and actual default issuer domain. Do not weaken validation.                                                                                                                                                                                                                       |
| Hosted sign-in says it cannot find the email                     | For a first-time customer use **No account? Create one**, verify the email code and complete registration. Existing Azure/Expo credentials or an in-app family invitation do not automatically register a customer identity. If previously registered, verify email spelling and tenant. No rebuild is indicated by this message alone.                           |
| Graph access denied                                              | Check customer directory client ID, secret Value/expiry, Application permissions and admin consent. Keep secret material out of logs.                                                                                                                                                                                                                             |
| Directory token request returns `AADSTS700016`                   | Compare the directory registration's Application (client) ID and customer tenant before inspecting secret/consent. Previously reproduced with incorrect `50ecf79c-fd34-40df-b008-fd286ebaa97b`; operator correction to `538d93ee-1d58-43cb-adcd-68e094200621` is now verified.                                                                                    |
| Correct Graph credentials, but email-code account still rejected | Deploy the admission correction supporting the exact tenant-bound `creationType=null`, `federated`/`mail` OTP format, then retry the existing iPhone build. If it still fails, distinguish token exchange/storage from API admission. Do not alter the account or loosen authentication.                                                                          |
| Package deployed, but liveness step fails during warm-up         | Check the deployment step and timestamped container startup logs, then request `/health/live` again. The shared B1 plan has taken about 2½ minutes to warm up. The workflow allows up to five minutes of retries; a continuing failure needs diagnosis, not repeated restarts. A passing liveness check still does not prove database access or customer sign-in. |
| Startup rejects shared directory credentials                     | With reuse `true`, omit both separate Admission Graph credentials; configure AccountDeletion credentials.                                                                                                                                                                                                                                                         |

Do not start another release or change the current run just because this document was added locally. No commit, push, cloud setting update or workflow execution is performed by this documentation task.

## 15. Future releases, secret rotation and recovery

### Database changes

1. Add a new ordered SQL script under `server/LittleDays.DatabaseMigrator/Scripts`; use the next unused number.
2. Never edit, rename or remove an applied script. `dbo.DatabaseMigrations` records names/checksums/timestamps.
3. Keep migrations additive/backward-compatible with the currently deployed API; database changes run first.
4. Review/test, then use the same protected API/database workflow. No manual table initialization is needed on later releases.
5. A successful DB change is not automatically undone if API deployment fails. Review backup/recovery before any destructive migration.

### Directory secret rotation

1. Before expiry, create a new secret on the same customer directory registration.
2. Update only `AccountDeletion__GraphClientSecret` in restricted App Service settings during a coordinated window.
3. Verify customer lookup and disposable-account deletion with the new credential.
4. Remove the old secret after verification. Record the new expiry privately; never commit either secret.

### Restore and access revocation

1. Keep traffic closed during a database restore.
2. Rotate `Family__HistoryId` after restore (not on ordinary releases).
3. Reapply post-backup deletion/revocation information from the restricted recovery record before reopening; a new history GUID cannot reconstruct lost events.
4. Verify deleted identities and revoked memberships cannot regain access.
5. Document SQL-backup/diagnostic retention separately from live application deletion. Do not claim all backup copies vanish immediately.

### Family creation, joining and received invitations (16 September 2026)

This change needs API deployment **before** the updated mobile app. It needs no new Azure resources, settings, permissions or database migrations.

1. Commit/review the API and mobile changes together. Run the existing **Deploy family API and database** workflow on that revision and verify success.
2. Publish the updated iPhone preview using the normal preview release process. Do not publish the new mobile confirmation against an older API: the older API ignores the new consent field.
   - For this JavaScript-only change, the existing preview build `eb360c84-c263-49be-ac63-217ad61dda19` has compatible runtime `0.2.0`; no native rebuild is required. Confirm the preview channel and section 12.1 public variables, including `EXPO_PUBLIC_FAMILY_UI_DEMO=0`, before publishing.
   - From the reviewed release commit, run `eas update --platform ios --channel preview --environment preview --clear-cache --message "Improve family creation and joining" --non-interactive`. Do not use `ui-preview`, the production channel, or a bundle exported without the real preview environment.
   - Record the returned update-group URL and commit. On each phone, open the installed preview online to download the update, then fully close and reopen it. Check **My account**, the collapsed **Create a family group**, and the new confirmation warning. The native footer remains `0.2.0 / Update 18` for this OTA; it is not an OTA identifier. Do not uninstall a data-bearing app.
3. On a disposable account without membership, receive two invitations. Open **Create a family group** (collapsed by default), enter another test email, and review. Verify the pending count, automatic-decline warning and required consent.
4. Cancel. Both invitations must remain available. Reopen, acknowledge and create. The new family and outgoing invitations must be created together; received pending invitations become declined. Refresh the inviting admins' invitation history to see the automatic-decline reason.
5. Verify an existing member sees the one-family reminder and no creation form. An admin sees guidance to transfer administration and leave, or close the group. A member sees guidance to leave first and the warning that family-record access is lost.
6. Verify new received invitations are not actionable while an account has active membership. Existing API membership checks still reject creating or joining a second family.
7. Older clients without automatic-decline consent cannot create a family while live invitations are pending; no invitations are changed. Update the app and review again. Previously successful creation receipts remain replayable without repeating the decline operation.
8. On another disposable account, receive invitations from two families. Tap **Accept invitation** for one, verify the automatic-decline and local-data replacement warnings, then cancel. Both invitations must remain available. Reopen and acknowledge: only the chosen family is joined; the other invitation shows **Automatically declined · recipient joined another family group** to its inviting admin.
9. Reconnect/restart after a lost acceptance response. The same operation must resume; it must not re-decline invitations created after the successful join. If the admin removes the user before snapshot download finishes, refreshing must end the obsolete activation and allow sign-out, without deleting untouched personal data.
10. A schema-1 legacy family's invitation must be rejected by the updated full-history client before membership is created; invites and personal data remain unchanged. If an earlier app already committed such a join, refresh with the updated app and use **My account → Sign out**. Ask the legacy family admin to remove that membership before joining a supported family; signing out alone does not end server membership.

Implementation notes: the server commits creating/joining and automatic declines in one transaction. The API presents automatic declines as `declined` with `declineReason: created_family` or `joined_family` for backward compatibility. Expired invitations and invitations belonging to closed families are not automatically declined. The updated client sends `declineOtherInvitations: true` and `requiredSchemaVersion: 2` when accepting; deploy API first because an older service ignores these fields. See [the API contract](FAMILY-API-CONTRACT.md). The checklist above remains the device acceptance procedure; deployment observations are recorded separately below.

Rollback caution: once automatic declines exist, an older API would expose internal invitation states instead of the public `declined` mapping. Retain the compatible API when rolling back the mobile update; review server rollback compatibility before replacing it. Never reset family data or the migration journal as a rollback shortcut.

Deployment observation, 16 September 2026: application commit `d1ad03b4de5d34ca881d03de3de916cbdfa666c1` was pushed to `feature/family-invitations`. [API/database release 35047833451](https://github.com/github4me/my-little-days/actions/runs/35047833451) completed successfully, including cloud app/browser checks, API/SQL integration, DbUp, firewall cleanup, API deployment and liveness. Independent post-release checks returned 200/`ok` from `/health/live` and 401/`unauthorized` from unauthenticated `/v1/me`. Local pre-release verification passed 171 app tests plus 147 API/database tests with no skips.

After API success, the same commit was published to EAS **preview**, iOS runtime **0.2.0**, with the **preview** environment and UI demo disabled. Update group: `cbbb24e7-6c1c-41fa-a63b-0abef0eded4c`; update ID: `01a0a80e-641a-70e1-b309-eaae2aa0cc10`; published at `2026-09-16T02:31:50.554Z`. EAS readback confirmed the commit/runtime/branch, and the exported iOS bundle contained the four expected public connection values. This is an OTA update, not a new native build or TestFlight submission. Existing compatible [preview build 18](https://expo.dev/accounts/expo4chao/projects/little-days/builds/eb360c84-c263-49be-ac63-217ad61dda19) remains the install reference. Native device update receipt, invitation flows and restart/network-interruption acceptance tests still need confirmation on the phones.

Second-phone login is unchanged by this release: signing into an already joined account does not itself delete that phone's independent offline data. A future per-device replacement/consent policy must be agreed before changing this behavior; do not assume it has been implemented.

### Account session-status correction: device acceptance

This client-side correction requires no new Azure settings, API or database changes. It is not deployed merely by adding these instructions; publish the reviewed mobile change separately using the preview OTA procedure above.

1. On a signed-out test account, start sign-in and cancel it. **My account** must stay **Signed out**; cancellation is a short informational notice, not a permanent error or a successful login. Do not delete real data to prepare this test.
2. If an existing session expires, the account must show **Session expired**, label the displayed name/email as cached details, and offer **Sign in again**. Cached profile information is not evidence of current authentication.
3. Cancel that reauthentication. The account must remain expired; the application must not enable family creation, invitation acceptance or account deletion. Explicit sign-out remains available, subject to the existing unresolved activation safeguards.
4. Complete reauthentication with the same account. After the server verifies it, **My account** must show **Signed in** and obsolete login errors must disappear, including for an account that has not joined a family yet.
5. Open the app offline with cached account details. It must not claim that those details have just been verified or silently sign the user out. Reconnect and refresh to verify the status; keep existing data and pending work intact.
6. Open **Request account deletion** without submitting. No previous login-cancellation error should appear in its confirmation. If authentication expires while the confirmation is open, submission must become unavailable and the explanation must request reauthentication. Cancel the dialog; only test a real deletion on an explicitly disposable account.
7. Verify unrelated unresolved errors (for example, a local-save or sign-out-cleanup failure) and unknown family-operation results are not dismissed by the cancellation-notice timer. Do not confuse a dismissed notice with a cancelled server operation.

### Five invited-person places and activation review

The invitation-capacity change itself requires the updated API and mobile client, but no SQL migration or new Azure settings. The shared photo/reminder/play additions below do require the new migration. Deploy the database/API before the mobile update. An old `Pilot:MaxMembers=20` value is automatically capped at six active people (one administrator plus five invitees); existing excess members or invitation history are not deleted.

1. Create a disposable family with five different invitee emails. Review must show the baby profile, category counts, total records and all five normalized addresses. Six different emails must be rejected without creating a family. Repeating the same address must not consume another place.
2. Close review before confirming and verify nothing is uploaded or created. Reopen it; consent must be unchecked again. Change the original records while reviewing and verify a stale review cannot be submitted.
3. In an existing family, active non-admin members and distinct unexpired pending invitations share the five places. At capacity, adding a new email must be blocked; renewing an existing pending invitation does not consume another place. Decline, revoke, expiry or departure releases that place. Concurrent requests must not exceed capacity.
4. Verify the create/join copy advises that the member holding the most complete baby history should create the family. Joining does not merge the recipient's personal records. Only after verified family records are downloaded and saved does activation clear and replace original local data; no recoverable personal backup is retained.
5. On both languages at narrow phone widths, check that the review's final action, cancellation and failure explanation remain usable without scrolling past all disclosure text.

### Family photos, reminders and play: release and phone acceptance

The shared-extras implementation covers the current baby avatar, reminder rules/settings, all stored play check-ins and play selections. It does not upload the device photo library. The authorized release is recorded below; successful publication does not confirm installation or native two-phone acceptance. See [the data-flow reference](FAMILY-EXTRAS.md).

#### A. Azure and GitHub release

1. Review the intended release commit and `server/LittleDays.DatabaseMigrator/Scripts/0003_FamilySharedExtras.sql`. This expands the existing `FamilyRecords` collection/JSON checks for extras and the bounded avatar. It does not recreate tables, replace records or require a new Azure resource. Leave scripts `0001` and `0002` unchanged.
2. Ensure the reviewed commit has been pushed to the trusted release branch before starting a release. In GitHub, open **Actions → Deploy family API and database → Run workflow** and select **feature/family-invitations**, or the deliberately configured trusted branch. Do not use an old failed run if its branch revision has since changed.
3. Confirm **SQL identities and runtime role are bootstrapped; I reviewed this release's SQL changes** only after reviewing the migration and verifying the existing bootstrap. Keep **Adopt a reviewed existing database with legacy EF history** unchecked for the already DbUp-managed database. No new bootstrap identities or grants are needed for this migration.
4. Start the workflow. Review/approve the `family-database` environment when requested. Check that the migrator applies `0003_FamilySharedExtras.sql`, or reports it already applied. Do not manually execute the SQL file or edit `dbo.DatabaseMigrations` to force a rerun.
5. After migration succeeds, review/approve API deployment through the existing `family-pilot` environment. The workflow orders the database before API packaging/deployment. Do not publish the mobile extras update before both have succeeded.
6. Verify API liveness using the existing `/health/live` check. Liveness alone does not verify SQL, login or extras support. During authenticated app testing, the capability contract must include `extrasSchemaVersion: 1`; new create/join activation refuses an older server before clearing personal data. Do not paste access tokens into documentation or screenshots.
7. If SQL succeeds but API deployment fails, retain the successful migration and fix/retry the compatible API release. DbUp skips already applied scripts. Do not revert or delete shared records to recover the deployment.
8. Publish the reviewed mobile commit to the existing Expo **preview** environment/channel using the previous release procedure, with `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Record the GitHub run, source commit, Expo update group/runtime and build/install reference. This is not a TestFlight submission unless one is separately requested.

No Bicep update, storage account, Key Vault, Entra registration or new environment variable is required for these extras. Existing API managed identity and database access remain in use. The original history limit is 10 MiB; the complete seed is bounded at 32 MiB and the avatar at 12 MiB decoded. Large avatars increase snapshot traffic, so monitor the existing App Service and SQL usage after release.

#### B. Before creating a family

1. Use disposable test histories and accounts on the two phones; joining intentionally clears/replaces the joiner's original local records. Do not run destructive acceptance against a real baby history without the person's informed approval.
2. On the creator phone, set a recognizable baby avatar. Save play selections and check-ins on more than one date, and create daily/after-feed reminder rules plus a one-time reminder with a known due time. The member with the most complete history should be the creator.
3. Sign in through **More → My account**, then open **More → Family sharing → Create a family group**. Review the baby profile, ordinary record counts, photo preview, reminder/check-in/settings counts and invitee emails. Cancel first and confirm nothing was uploaded or erased. Reopen and explicitly confirm the review/consent to create.
   - **iPhone keyboard check:** enter one email, then several emails on separate lines with the software keyboard open (test Chinese and English keyboards, including a smaller iPhone). Scroll to **Review setup / 查看并确认** and confirm it can be reached above the keyboard and tapped once. The keyboard should dismiss before preparation; invalid emails should remain editable without losing text. With valid emails, cancel the review and refocus the field; repeat after rotating the phone. Keyboard spacing and drag-to-dismiss require a native-device check; the reduced-height browser regression alone does not verify iOS keyboard geometry. Reviewing or dismissing the keyboard must not create a family or send invitations.
4. If the review shows an older-reminder warning, stop and return to personal **More → Reminders**. Old iOS one-time notifications can lack the original absolute deadline; the app will not guess or restart them. Explicitly cancel/recreate the affected reminders with the intended deadline, then prepare a fresh family review. Unknown legacy rule settings require the same review/recreation. Do not clear all app data or bypass the warning.
5. If an avatar or extra cannot be read, correct/reselect it in the personal app and retry review. Source changes between review and first upload must request a new review, not silently upload an unseen replacement. Cancelled or failed preparation must leave original personal data intact.

#### C. Two-phone acceptance after deployment

Before the data-flow checks, validate the revised navigation on the installed update: **My account** appears above **Baby profile**, and the signed-in **Family sharing** row is directly below the profile and opens the menu in one tap. Real family management no longer has a separate **Test baby profile** editor; use **More → Baby profile** instead. Sign out and confirm the family entry disappears; after session expiry, verify sign-in recovery remains reachable. Offline/sync-error banners can be closed without deleting queued records or conflict drafts; review unresolved conflicts in the family menu. A different error/new conflict, or an error after recovery, should appear again. Normal pending/sync-success status must not stay at the top of every page. Network warnings currently depend on request failures, not an instant device-connectivity listener.

1. Creator: confirm successful creation retains the reviewed avatar, ordinary history, all check-in dates, selections and reminder rules in the family. Restart the app and check again. No recoverable personal backup should be manufactured during activation.
2. Invitee: sign in, accept the invitation and read the warning that existing local information will be cleared/replaced. After confirmed activation, see the creator's family data; the invitee's unrelated photo/history/play/reminders must not have been uploaded to the family. Cancel a separate disposable acceptance attempt before confirmation and verify its local data remains unchanged.
3. On **Care → Play activities / Play settings**, verify the creator's selections and today's family check-ins appear on both phones. A member can add a check-in and undo their own; they cannot undo another member's check-in or change shared activity selections. The administrator can manage all. Refresh the other phone and test a stale edit/conflict without losing the winning record.
4. Update the family avatar as administrator, then refresh the member phone. Confirm the member cannot change it. Remove it and add another supported photo to check that clearing the avatar does not permanently block later updates. Native photo selection/decoding must be checked on the phones, not just in the browser.
5. On **More → Reminders**, confirm the family rules are visible but neither phone enables notifications merely by joining/downloading. Choose **Enable on this phone** on only one phone; handle the OS permission prompt. Verify the other phone stays opted out. Disabling on one phone must not delete family rules or change the other phone's choice.
6. Verify one-time rules use the original absolute due time and expired ones do not restart. Daily rules use each phone's local time. After-feed rules follow the latest family feed and do not produce duplicate notifications after repeated refreshes. Test silent/non-silent behavior on the actual iPhone; do not infer delivery from a saved record.
7. Add/edit/remove a reminder as its member-author and refresh the other phone. Another member cannot edit/delete it; the administrator can. Confirm the delete dialog can be cancelled without a write. Unsaved reminder edits must remain drafts.
8. With disposable accounts, leave/remove a member or sign out while family reminders are enabled. After the action is verified, family records and notifications must be cleared from that device and must not reappear in personal storage. Retry after interrupted connectivity. A remotely removed offline phone cannot learn its removal until reconnecting; check cleanup when it reconnects rather than promising instantaneous offline erasure.
9. Join a different disposable family and verify no avatar, check-in, selection, reminder rule or pending edit from the previous family appears there. New-family notifications require their own explicit opt-in. Record device/OS, release identifiers and any failure; do not include private baby records or auth tokens in shared logs.

These checks do not change the existing policy for signing an already joined account into a second phone that has independent offline data. Explicit create/join activation is the destructive replacement flow; do not assume a newly implemented automatic second-phone migration.

#### Shared-extras release evidence: 16 September 2026

- Application commit `7cf0dab71ad3ed3a8668d26c573d893e5ec0d73b` was pushed to `feature/family-invitations`. Only reviewed source, tests and documentation were committed; local `work/` and `dist-ios-verification/` were excluded.
- [API/database release 35066678308](https://github.com/github4me/my-little-days/actions/runs/35066678308) completed successfully for that exact commit. Cloud application/browser checks, API/SQL integration, DbUp migration and API deployment/liveness passed. Migration logs identify `0003_FamilySharedExtras.sql`, confirm migration success at `2026-09-16T07:07:17Z`, and confirm the temporary SQL firewall rule was removed.
- Independent post-deployment requests returned HTTP 200 with `{"status":"ok"}` from `/health/live`, and HTTP 401/`unauthorized` from both unauthenticated `/v1/me` and `/v2/capabilities`. These prove responsiveness and an authentication boundary, not authenticated phone flows.
- The same application commit was published to EAS **preview**, **iOS**, runtime **0.2.0**, using the **preview** environment and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Update group: [`d540cfe1-70c4-476d-bc85-5e248131cd29`](https://expo.dev/accounts/expo4chao/projects/little-days/updates/d540cfe1-70c4-476d-bc85-5e248131cd29). Update ID: `01a0a90d-0891-75d5-a0f1-903f4bafad45`. Published at `2026-09-16T07:09:58.801Z`. EAS readback confirmed the source commit, iOS platform, preview branch and runtime. The exported bundle contains all four expected public API/Entra connection values.
- No native rebuild, Bicep deployment, TestFlight submission or App Store submission was performed. Existing compatible [preview build 18](https://expo.dev/accounts/expo4chao/projects/little-days/builds/eb360c84-c263-49be-ac63-217ad61dda19) remains the install reference. On each phone, open the app online to download the update, then fully close and reopen it. Do not uninstall a data-bearing app. The static footer remains `0.2.0 / Update 18`; use the update group and new behavior rather than this footer alone to identify the OTA.
- Still required: complete section C on disposable two-phone data, especially photo decoding, SQLite activation/recovery and actual notification delivery. Do not claim device acceptance from successful publication.

Post-release CI diagnosis: the later documentation-only commit `703f9e8` triggered [CI 35067266702](https://github.com/github4me/my-little-days/actions/runs/35067266702), which failed the calendar filter bounding-box assertion. This was not the deployment workflow and did not undo the successful Azure or Expo release above. A local reproduction found a test synchronization race: the closing filter modal and inline toolbar share accessible labels, so the test could locate an old modal button immediately before it detached. The original sequence produced transient null boxes in 27 of 30 resize cycles; waiting for the modal-only **Close filters** button to detach produced none in 30 cycles. The fix changes only test waiting, retaining all size, alignment and filtering assertions. A fresh normal web export and three consecutive full browser-suite runs passed locally. For this test-only correction, push the reviewed change and check the new **Family sharing CI** run; do not rerun DbUp, Bicep, API deployment or Expo publication merely because the older CI entry remains red.

## 16. Remaining operator checklist

- [ ] Record actual customer default `.onmicrosoft.com` domain.
- [ ] Verify the mobile redirect is saved.
- [ ] Verify API scope, v2 token setting, mobile permission and administrator consent.
- [ ] Verify OTP-only user flow and mobile association.
- [ ] Create/verify directory registration, Graph consent and private secret/expiry record.
- [ ] Record hosting API deployment client ID (not the customer API ID).
- [x] Record user-supplied stable history GUID: `64136b6e-01e2-4c48-890f-bef208eac9e3`.
- [ ] Configure/verify App Service settings, including that the deployed history GUID matches the recorded value.
- [x] Verify public API liveness: returned `{"status":"ok"}` on 16 September 2026.
- [ ] Record the latest workflow's final result; do not infer all jobs succeeded from liveness alone.
- [ ] Confirm temporary migration firewall access is cleaned up.
- [x] Read-only EAS check confirmed Expo preview public variables and UI demo flag `0`.
- [x] Verified Expo project/account and enumerated two registered iPhones on the expected Apple team.
- [x] User confirmed the same previously registered test phones will be used.
- [x] Local type check, 161 tests and live-config iOS JavaScript export passed.
- [x] EAS verified the supplied signed preview build completed: `eb360c84-c263-49be-ac63-217ad61dda19`, iOS `0.2.0 (18)`.
- [ ] Verify both phones can install this preview and complete the first real sign-in checkpoint.
- [ ] Configure the real native build and perform two-device acceptance.
- [ ] Record reviewed infrastructure-apply RBAC assignment names/scopes for recovery.
- [ ] Record monitoring, secret rotation and restore/deletion verification responsibilities.

Related references: [full Azure activation](AZURE-FAMILY-SETUP.md), [GitHub infrastructure](AZURE-GITHUB-INFRA.md), [Bicep deployment](AZURE-BICEP-DEPLOYMENT.md), [database/API release](AZURE-DATABASE-DEPLOYMENT.md), [server configuration example](../infra/api-appsettings.example.json), [mobile configuration example](../infra/mobile.env.example).

## 17. Local account/navigation review — 16 September 2026

The account placement, one-tap family entry, real test-profile removal, keyboard handling and issue-only sync presentation changes are local work, not a new published API or Expo release. No new Azure resources or database migration are required for these UI changes. Do not confuse this status with the successful shared-extras release recorded above.

The follow-up correction addresses the three code/documentation gaps found by independent review:

- **Privacy disclosure:** Chinese and English privacy content and the Settings footer now describe reviewed avatar/reminder/play sharing, join replacement without a retained personal copy, and account deletion separately from uninstalling. Reminder rules/settings are shared; notification permission and delivery remain opt-in on each phone. Remote revocation is detected after reconnection, not by instantaneous offline erasure.
- **Unconfirmed-action sign-out consent:** the warning now discloses loss of local family cache, drafts, unsent changes and retry intent, while explaining that sign-out does not undo an accepted server operation. Account-deletion receipts remain available. Cancellation preserves local work; create/join activation still blocks sign-out.
- **Overview/contract consistency:** the current Chinese/English READMEs, Azure setup and API contract describe shared extras and the five invited-person places excluding the administrator. Active non-admin members and distinct live pending invitations reserve the same five places. Historical evidence is not rewritten as fresh acceptance.

No new Azure settings, Bicep deployment, database migration or API deployment are required for these copy/navigation corrections. A reviewed mobile release is still required before phones receive them. The revised network warning remains request-failure based, not an immediate hardware-connectivity indicator.

Local verification of this follow-up on 16 September 2026: `npm run verify` passed TypeScript and 280 application/helper/controller/UI tests; both normal and family-demo browser suites passed from fresh exports. `dotnet test server/LittleDays.slnx --configuration Release --no-restore` against explicitly selected local disposable SQL passed 166 API and 11 DbUp tests, with no skips. The fixtures create and remove only their own generated test databases; Azure data was not used. A clean iOS JavaScript/Hermes export, formatting check and `git diff --check` passed. Independent final review found no remaining factual or consent discrepancy in the corrected copy. No commit, push, cloud change, signed native build or preview/TestFlight publication was performed for this follow-up.

### Remaining acceptance gates — not yet executed on real devices/cloud recovery

Use the following steps with **disposable** accounts and synthetic baby records. Do not delete an existing user's account or uninstall a data-bearing app to prepare testing. Store results in a restricted operator record, not with real family data or authentication credentials in this repository.

1. **Identify the candidate.** Publish only after the reviewed commit passes checks, using section 15's preview procedure. Record the commit, EAS update group, runtime, installation result and the device/iOS versions for both phones. Open online, close and reopen; do not rely only on the static `Update 18` footer to identify an OTA.
2. **Run the two-phone matrix.** Follow section 15 → **Family photos, reminders and play → C** in order. For each step record expected/observed result and pass/fail. Include creation from the most complete history, cancelled join retaining personal data, successful join replacing it without uploading it, reminder opt-in, offline/conflict recovery, removal, administration transfer and cross-family isolation. Add the keyboard check from section B and session-expiry checks. Native photo decoding, notification delivery and SQLite/SecureStore recovery must be observed on the phones.
3. **Check revised consent and account navigation.** Verify both languages. My account is on More; the signed-in family entry is below Baby profile and opens in one tap. Check that closing a sync warning leaves drafts and pending edits intact and that conflicts remain accessible in the family menu. For an uncertain non-activation family operation, inspect the sign-out warning and cancel first; the local work must remain. Only use disposable work when confirming sign-out. Creation/join recovery must still block sign-out until resolved.
4. **Exercise account deletion end to end.** Use an explicitly disposable member account with synthetic authored records, and separately an administrator with another active member. Verify admin deletion is blocked until the required transfer/removal/closure flow is complete. On the member account, cancel deletion first and verify no state change. Submit after consent; verify server access is disabled, native family content/notifications are cleared, and the retained receipt can query progress after sign-out/restart. A pending or retrying directory deletion is not completion. Record completion only after the API confirms it and the designated operator verifies directory and application cleanup. Never paste the receipt token, access token or client secret into the record.
5. **Inventory recovery evidence before restoring anything.** Record the responsible operator, actual SQL short-term/long-term retention, diagnostic/log destinations and retention, CI artifacts and any previous exported/configuration copies. Template values (currently seven-day SQL short-term retention and fourteen-day release artifacts) are not evidence of deployed settings. Set the intended retention through the normal reviewed operational process; do not claim immediate erasure from all backups.
6. **Do not reopen an old backup without revocation evidence.** The repository does not implement an independent deletion/revocation recovery ledger or automated replay. Before a restore, the operator must establish a restricted, complete record outside the database being restored, including post-backup deletion requests, family closure, membership revocation and administrator transfers. It must identify event order/time and affected account/family/membership IDs without tokens or unnecessary baby content. If that evidence is missing or incomplete, keep restored service traffic closed and escalate; rotating the history ID alone is insufficient. A new ledger/service is a separate implementation decision, not silently provisioned by this UI change.
7. **Run an isolated restore drill first.** With approved non-production resources and synthetic accounts, take a recovery point, then perform deletion/revocation/transfer actions and retain their restricted evidence. Restore to an isolated target with no public traffic, rotate its `Family__HistoryId`, and have the operator apply/reconcile the recorded changes through a reviewed recovery procedure. Verify deleted identities remain disabled, old memberships/admin rights cannot return, old-history queued writes are rejected, and valid members receive only the intended restored family. Do not improvise production SQL edits or reconnect a production client as the test. Record restore point, reconciliation steps and results; failed or unproven revocation keeps the target closed.

Local tests cover deletion state/receipts, version/history checks, migration behavior and mocked directory failures. They do **not** prove real directory deletion, actual SQL point-in-time restore, completeness of a recovery ledger, or native OS-backup behavior. Keep these gates open until their own evidence is recorded; a successful API health check or Expo publication is not sufficient.

## 18. Cache-first startup and phone validation

The startup change separates **local restoration** from **background network verification**. A previously signed-in family's validated profile, avatar and records can render from the existing account-scoped SQLite cache without waiting for token refresh, `/v1/me`, snapshots or queued uploads. This removes the API from the startup loading gate; it does not promise zero native launch, JavaScript, SecureStore or disk-read time. Cached content can be older than the server until refresh completes.

Cache display requires a matching active account/member grant and no unfinished activation or account deletion. Known sign-in expiry and the latest verified snapshot origin are guarded separately from the SQLite payload, so restarting after a known expiry or a failed cache replacement must not revive invalid data. Existing offline local saves remain queued; sending still requires fresh server identity and snapshot checks. Notifications are not enabled merely by displaying a cache. A session with no trusted cached identity/snapshot shows recovery/account UI, not another family's data or an editable personal fallback.

No new Azure resource, environment variable, database migration or native dependency is needed. After local verification and source commit, push the branch and publish only to the existing iOS **preview** channel with the **preview** environment and UI demo disabled; use section 15's release command and record the returned update group. This is not TestFlight or production publication.

Phone checks after installing/downloading that exact update:

1. On the same two existing preview phones, open online once and verify the intended family and baby records; allow one successful refresh to establish a current cache. Record the actual update group and device/iOS versions. Do not uninstall or clear storage.
2. Fully close the app, enable airplane mode and reopen. A valid cached family should open after local loading, without waiting for an API timeout. Navigate Home, Records and More; verify the right baby/avatar and existing records. An offline warning may appear and may be dismissed without discarding data.
3. Reconnect. A new record saved on the other phone should arrive through background refresh without blocking the already displayed interface. Test a same-record conflict separately; don't treat cache display as current server approval.
4. With synthetic data, verify an explicit offline Save persists locally across restart and uploads only after reconnection and fresh membership/history checks. Confirm no family content is written to personal storage or exported as a local family backup.
5. With a disposable account, cause a confirmed authentication expiry, close/reopen and verify old family records remain hidden until successful sign-in. Separately remove a member on the other phone: the removed offline phone can only learn this after reconnecting; after it does, restarting must not restore the revoked cache.
6. Sign out normally, then reopen and verify no old family data appears. On a fresh installation or an account with no valid cache, recovery/sign-in is expected; cache-first behavior does not manufacture records or bypass the initial authenticated download.

Record visible startup results separately from controlled tests. Local deferred-request tests prove that a stalled API does not hold the app's `booting` flag; only the phones establish observed launch speed and native storage behavior.

Local verification on 16 September 2026: formatting, TypeScript and all 325 application/auth/controller/UI tests passed. Deterministic tests cover indefinitely pending identity/snapshot requests, offline saves, missing/corrupt cache, known expiry, account mismatch, revoked membership, changed history, administrator demotion, deletion, failed native persistence and late session results. Fresh normal and isolated-demo web exports passed their browser suites. A live-public-config iOS JavaScript/Hermes export passed; this is not a new signed native build. Independent code review found no remaining blocking finding in the changed startup boundary. No API, SQL or Azure infrastructure change is needed for this mobile update. The real-device checks above remain open.

### Preview publication: 16 September 2026

- Application commit `0daeec8737642ed498c82c322029b3f0bc962114` includes the startup correction and the earlier account/navigation commit `9f816e2`. It was published to **iOS / preview**, runtime **0.2.0**, using EAS's **preview** environment, with UI demo disabled. Update group: [`677f7ae3-5dff-4eff-a85b-c48adf6aa623`](https://expo.dev/accounts/expo4chao/projects/little-days/updates/677f7ae3-5dff-4eff-a85b-c48adf6aa623); update ID `01a0a9a7-37b0-7117-85c6-2f65d1a108a2`; published at `2026-09-16T09:58:23.408Z`.
- Independent `update:view` and `channel:view preview` readback confirmed that exact source SHA, platform, runtime, environment and active channel mapping. Tracked source was clean at publication; EAS's dirty-worktree flag reflects the preserved, unrelated untracked `work/` and `dist-ios-verification/` directories, which were not committed. The exported iOS bundle matched the locally verified live-config bundle.
- Existing [signed preview build 18](https://expo.dev/accounts/expo4chao/projects/little-days/builds/eb360c84-c263-49be-ac63-217ad61dda19) remains compatible. Open online, allow download, fully close and reopen. Do not uninstall a data-bearing app. The static `0.2.0 / Update 18` footer is not an OTA identifier; use the update group and changed behavior. No new native build, Azure/API/database deployment, TestFlight or App Store submission was performed.
- At this observation, local Git push was still waiting on the Git Credential Manager's GitHub login window; remote source delivery and cloud CI were **not** confirmed. After the operator completes GitHub login, confirm push of both application and documentation commits, then check the new **Family sharing CI** run. Do not publish the same Expo update again solely to complete Git authentication.
- The real-iPhone startup/offline/reconnection checks above remain pending. Successful publication does not establish native device acceptance.

### Invitation removal-history labels: release and phone checks

This correction includes API and mobile changes; the mobile-only preview publication is recorded below. An accepted invitation now exposes its existing `acceptedMembershipId` binding to the administrator. The app uses that exact membership, not an email match, to show **Accepted · later removed** or **Accepted · later left** and the access-ended time. A new pending invitation to the same email must remain **Waiting for acceptance**. The database already stores this binding: no SQL migration, Azure resource, app setting, credential or native dependency change is needed.

1. Commit and push the reviewed API/mobile changes using the GitHub plugin to `feature/family-invitations`. Do not publish unrelated local work or verification output.
2. Follow section 11.2: run **Actions → Deploy family API and database** from that branch, review its pinned revision, and approve the configured database/API environments. The existing flow still runs DbUp; this correction adds no migration. Do not reset the migration journal or deploy Bicep for this change.
3. Confirm API deployment and liveness succeed before publishing the mobile update. Older APIs remain compatible, but without the new field the app leaves accepted invitations unannotated rather than guessing removal from an email address.
4. Publish the reviewed iOS update to the existing **preview** channel with the **preview** environment and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Record the API workflow run, source revision and Expo update group. This does not require a new signed build or TestFlight submission.
5. On the existing preview phones, open online, allow the update to download, fully close/reopen and refresh family sharing. Do not uninstall a data-bearing app or clear its storage.
6. In a disposable family, accept an invitation, remove that member, then invite the same email again. As administrator, verify the old accepted invitation says **已接受 · 后已移除** and shows its access-ended time, while the new invitation says **待接受**. Current member count must exclude the removed grant; **退出与移除历史** is administrator-only and initially collapsed.
7. Accept the new invitation. Confirm the member total increases, the new invitation stays **已接受**, and the older invitation retains its removal label. The returning member must not receive the administrator's invitation/removal history. Ordinary leaving should produce **已接受 · 后已退出** on that particular accepted invitation.

Record these real-device results separately from automated tests; implementation and local verification do not establish deployment or phone acceptance.

### Preview publication: family notices and member history (16 September 2026)

- Published application commit `e2ca4f5868d93225685b06913d8e554faaf0a1df` to **iOS / preview**, runtime **0.2.0**, using the **preview** environment and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Update group: [`e5148ff4-c88b-4db0-88db-683dc6e22a59`](https://expo.dev/accounts/expo4chao/projects/little-days/updates/e5148ff4-c88b-4db0-88db-683dc6e22a59); update ID `01a0a9e3-6630-7eab-99f0-79c72339a937`; published at `2026-09-16T11:04:07.472Z`.
- EAS `update:view` and `channel:view preview` readback confirmed the commit, iOS runtime and current preview-channel update. The exported Hermes bundle contains the four expected public API/Entra values. Tracked source was clean at publication; the unrelated untracked `work/` and `dist-ios-verification/` directories were retained. [Family sharing CI 35088072054](https://github.com/github4me/my-little-days/actions/runs/35088072054) completed successfully for this commit.
- This was an explicitly requested **Expo-only** release. No Azure/API/database deployment, native rebuild, TestFlight or App Store submission was performed. Older APIs remain compatible: without `acceptedMembershipId`, invitations keep the ordinary **Accepted** label. Deploy the committed API through section 11.2 and refresh the app to enable the invitation-specific later-removal/exit annotations; mobile publication alone does not establish that server capability.
- On the existing [signed preview build 18](https://expo.dev/accounts/expo4chao/projects/little-days/builds/eb360c84-c263-49be-ac63-217ad61dda19), open online, allow the update to download, then fully close and reopen. Do not uninstall or clear app data. The static `0.2.0 / Update 18` footer is not an OTA identifier. Check that dismissed notices stay hidden across tabs, member counts exclude former members, creation guidance starts collapsed, joined families no longer see the onboarding box, and the preserved-change notice names the section below. Real-iPhone acceptance remains to be checked by the tester.

## 19. Moving this version to TestFlight

**Current cost policy (confirmed 21 September 2026): local builds only.** The
cloud-build commands retained below are historical and must not be run without a
new, explicit user-approved cost exception. Build the Phone, Watch and Widget on
this Mac using the verified local path, inspect the signed IPA, and upload directly
to Apple through Xcode Organizer. Expo may be used for read-only configuration and
existing managed-credential retrieval; do not schedule an EAS cloud build or paid
Workflow.

Checklist refreshed 17 September 2026: local app configuration is version `0.2.1`, build `21`, with remote updates disabled (`updates.enabled=false`). The production build profile uses channel `production`, `autoIncrement=true`, and local version management. Submission is already linked to App Store Connect app `6809826484`, bundle identifier `com.littledays.babylog`. At the earlier read-only checkpoint on 16 September, `eas env:list production` did not list any of the five required family connection/demo variables; preview was verified. That historical check does not establish today's production environment: verify it again before building. This checklist update did not change Expo/Apple configuration, build, submit, deploy Azure resources or notify testers.

1. **Confirm the backend release.** The security API/database release from source `d41b7a132700bd8e96ca377fdbb918e3e52edbfe` completed successfully in [run 35167068255](https://github.com/github4me/my-little-days/actions/runs/35167068255), including migration `0004_FamilyAvailabilityBounds.sql`. Subsequent checks verified public liveness/readiness and unauthenticated rejection. TestFlight packaging itself does not require another API, database or Bicep deployment, or merging the feature branch. Before wider testing, complete the outstanding signed-in, two-device and security acceptance checks recorded in `SECURITY-REMEDIATION-2026-09-17.md`; successful deployment alone does not close them.
2. **Configure Expo production variables.** In Expo dashboard, open **expo4chao → little-days → Environment variables**. Assign the existing, verified section 12.1 values to **production** as well as preview: `EXPO_PUBLIC_FAMILY_API_URL`, `EXPO_PUBLIC_ENTRA_TENANT_ID`, `EXPO_PUBLIC_ENTRA_CLIENT_ID`, `EXPO_PUBLIC_ENTRA_API_SCOPE`, and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Reusing those values connects TestFlight to the same Azure service and family data; it does not create an isolated test backend. Do not add Graph credentials or SQL secrets. Check for duplicate account/project definitions, then verify the five values with `npx --yes eas-cli@24.6.0 env:list production` without exposing unrelated secrets. See [EAS environment configuration](https://docs.expo.dev/eas/environment-variables/).
3. **Verify the build profile and source.** Use the reviewed `feature/family-invitations` source and the `production` profile, not `preview` or `ui-preview`. Run `npx --yes eas-cli@24.6.0 config --platform ios --profile production` and confirm the resolved environment is `production` and distribution is App Store (`store`), not internal/ad hoc. These are the expected defaults for the current profile; optionally make `environment: production` and `distribution: store` explicit before release. Review/commit any configuration changes through the GitHub plugin. The current signed ad hoc preview cannot be submitted as the TestFlight build. Confirm the next build number against App Store Connect; local build 21 plus `autoIncrement` does not prove 22 is unused. Keep version `0.2.1` only if compatible with the current App Store version state. Preserve the bundle identifier. Confirm active Apple Developer membership, valid signing credentials and EAS submission credentials; complete Apple authentication privately if requested. Because version management is local, review and commit the resulting build-number change through the GitHub plugin after building so the next release does not reuse it.
4. **Finish native smoke checks.** On disposable accounts/data, verify email-code registration/sign-in, create/join/remove/reinvite, two-phone sync, offline restart/reconnection, and account deletion. Check privacy/support text reflects server-based family sharing and prepare a reviewer-access route that actually works with email OTP. Reviewers cannot use a developer-owned mailbox's one-time code without an access arrangement. Do not bypass authentication or use the UI-only demo as a substitute for testing the live service.
5. **Build locally and upload directly to Apple after the checks above.** From an isolated archive of the reviewed source, run the verified `eas build --platform ios --profile production --local --non-interactive --freeze-credentials --output <LOCAL_IPA>` path, or archive the generated workspace in Xcode. Inspect the resulting IPA and retain its SHA-256. Then use Xcode **Window → Organizer → Archives → Distribute App → App Store Connect → Upload**. Do not add `--auto-submit`, start an EAS cloud build, select an internal preview or upload an ambiguous artifact. Record source SHA, version/build, IPA hash, archive path and Apple's upload/processing result separately.
6. **Finish TestFlight setup in App Store Connect.** Open **Apps → My Little Days → TestFlight**, wait for processing, and address any compliance prompts accurately. Enter the beta description, **What to Test**, feedback email `contact@reticle.com.au`, review contact details and working login/registration instructions. Add the build to the intended internal group and validate it before external distribution. Then select the external testing group, **Add Builds**, and follow **Submit Review** or **Start Testing** according to the build's state. Apple requires a full review for the first external build; later builds of the same version may not require it. See [test information](https://developer.apple.com/help/app-store-connect/test-a-beta-version/provide-test-information) and [external testing](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers).
7. **Distribute only to the intended testers.** Internal testers must be eligible App Store Connect users; family/friends who are not team users belong in an external group, not an administrative role added just for testing. After any required beta approval, use the intended external group or its approved invitation link. Testers install through Apple's TestFlight app; ad hoc device registration is not this distribution route. Do not uninstall a data-bearing preview app as a routine preparation step; verify its pending family changes have synced and validate the installation transition on a disposable device/account first. Record actual phone acceptance separately from successful upload. Uploading to TestFlight does not publish the app publicly: App Store review/release is a separate action. With `updates.enabled=false`, this version receives no EAS OTA updates from either channel; future mobile changes require a new native build and submission unless that policy is deliberately changed and reviewed.

## 20. Live-data operation and release-branch cutover

### 20.1 Real accounts and existing resource names

From 16 September 2026, treat the connected service, accounts and family records as **production data**, including when accessed from an Expo preview build or TestFlight. Those names describe app distribution, not disposable accounts or an isolated database. Do not reset the database, change `Family:HistoryId`, recreate identities, uninstall a data-bearing app or clear its storage to remove old "pilot" terminology. Destructive verification still requires separate, explicitly disposable records/accounts; never use a family's real history for deletion tests.

Live account/error/notice copy now uses family/account terminology. Signing out clears this device's family data and sign-in information; it does not delete records already shared with the family. Existing isolated UI-demo fixtures remain explicitly identified as demos and must not be enabled in a live build (`EXPO_PUBLIC_FAMILY_UI_DEMO=0`). The wording correction needs a reviewed mobile update, not a database migration or Azure configuration change. Local verification is not evidence that the update has reached a phone.

Keep these existing technical identifiers unchanged during a branch cutover:

- Resource group `my-little-days-pilot-rg`, its existing SQL database and web app, managed identities and `managedBy=my-little-days-family-pilot` ownership tags. The deployment scripts validate those tags.
- GitHub environments `family-infra-preview`, `family-infra`, `family-database` and `family-pilot`; their secrets/variables, reviewer protections and environment-based Azure trust bindings.
- Existing workflow/script names and flags, including `FAMILY_PILOT_DEPLOY_ENABLED`. Their names do not make real data disposable. Renaming them is a separate coordinated infrastructure change, not necessary for production use.

This decision is a data-handling policy and terminology correction, not a claim that backups, recovery, monitoring, privacy compliance or capacity have received a complete production-readiness audit.

### 20.2 What merging changes

Read-only repository check on 16 September 2026: the default branch is **`master`**, and no `main` branch exists. Keep `master` unless there is a separate decision to rename it. Ordinary family CI accepts pushes/PRs on either branch. The API/database deployment is **manual only**; it rejects a selected branch other than `FAMILY_INFRA_BRANCH` (or the repository default if that variable is unset). Infrastructure deployment also has path-filtered **push** triggers, so an enabled, trusted-branch merge touching infrastructure can start its preview/apply approval flow.

The existing setup instructions record `feature/family-invitations` as the trusted branch. Current live repository/environment variable values, deployment branch policies, required reviewers and Azure federated credentials were **not re-inspected** for this checklist. Merging code does not itself rename or recreate running Azure resources, but do not assume it cannot trigger a deployment.

### 20.3 Safe ordered cutover to `master`

Perform these steps only when intentionally switching the release branch; none were applied for the wording correction.

**29 September verification:** this cutover is still pending. The live repository
variable and all four environment branch rules still select the feature branch;
none of the environments has a required reviewer, administrator bypass is enabled,
and master has no branch protection/ruleset. The API/database OIDC credentials
were inspected and bind the unchanged environment names, not a branch. Follow
the [current detailed plan](MASTER-DEPLOYMENT-READINESS-2026-09-29.md), including
the pending 0009 release and post-apply verification. Keep free-only
infrastructure disabled throughout the branch cutover.

1. **GitHub → repository → Actions.** Wait for in-progress infrastructure/API/database releases to finish. Pause new manual releases during the cutover. Record the current successful release SHA and configuration values so the release branch can be restored if needed. Do not abandon an active database migration or its firewall cleanup.
2. **GitHub → Settings → Secrets and variables → Actions → Variables.** Keep `FAMILY_INFRA_ENABLED=false`. Also open **Settings → Environments → family-infra → Environment variables** and retain `FAMILY_INFRA_APPLY_ENABLED=false`: the earlier setup stores the apply flag there. Align any other existing copies; do not rely on conflicting scope values or their availability timing. These gates remain off after the branch cutover until the separate Basic-profile integration is complete. Do not disable CI or delete approval protections.
3. **GitHub → Settings → Rules → Rulesets** (or **Branches → Branch protection rules**). Protect `master`: use reviewed pull requests, require the relevant successful CI checks, and prevent force-push/deletion. Select check names from actual successful runs rather than inventing them. Create the feature-branch PR into `master`, review it and merge after CI passes. Keep the source branch until cutover verification succeeds.
4. **GitHub → Settings → Secrets and variables → Actions → Variables.** Set `FAMILY_INFRA_BRANCH` to `master` (the branch name only, not `refs/heads/master`). Check **Settings → Environments → each deployment environment → Environment variables** for an old same-name override and align it. Leaving the variable on the feature branch keeps deployment tied to that branch even after merge.
5. **GitHub → Settings → Environments.** For each of `family-infra-preview`, `family-infra`, `family-database` and `family-pilot`, update **Deployment branches and tags** so the intended release branch `master` is allowed. Replace any feature-only selected-branch rule; do not use an unrestricted all-branches rule as a workaround. Retain required reviewers and other protections. If the policy permits protected branches, verify that the target branch actually qualifies.
6. **Azure portal → the infrastructure tenant → App registrations → each GitHub deployment identity → Certificates & secrets → Federated credentials.** Inspect, do not recreate, the preview, infra-deploy, database-migrate and API-deploy credentials. If their subjects bind the unchanged environment names, a branch-only cutover normally needs no Azure credential change. If a custom subject or trust condition includes `refs/heads/feature/family-invitations` or a branch-specific workflow reference, coordinate an exact update to the new branch before release. Preserve issuer `https://token.actions.githubusercontent.com`, audience `api://AzureADTokenExchange`, and the repository's actual subject format (including immutable owner/repository IDs if present). Never copy a guessed legacy subject. Do not change the customer sign-in tenant's mobile/API registrations, redirects, scopes or Graph credentials for this branch move. See [GitHub OIDC subjects](https://docs.github.com/en/actions/reference/security/oidc) and [Entra's exact credential matching](https://learn.microsoft.com/en-us/graph/api/resources/federatedidentitycredentials-overview?view=graph-rest-1.0).
7. **Validate the application release without re-enabling free-only infrastructure.** Confirm CI passed on the merged revision, including real SQL tests. The live database is now paid Basic; ordinary `main.bicep`/`resources.bicep` and their wrappers still target free/serverless. Keep both infrastructure gates false and let their credential-free compile/tests run where applicable. Before any later Azure infrastructure preview/apply, implement and verify [the Basic-profile integration](AZURE-SQL-BASIC-MIGRATION.md#7-githubbicep-steady-state-follow-up-required-before-re-enabling-infrastructure), including preserved operator rules/backup policy and matching preview/apply fingerprints. Only then review a fresh Basic-aware preview and an intentional apply. API/DbUp release does not require that infrastructure reactivation.
8. **GitHub → Actions → Deploy family API and database → Run workflow → master.** When ready to release, review the selected revision, confirm the existing database bootstrap, and approve the protected database/API jobs. Do not enable EF adoption or reset the DbUp journal for an already managed database. Check migration/deployment results and `/health/live`, then perform a signed-in, non-destructive family read/sync check; liveness alone does not verify SQL or authorization. A commit arriving while approval is pending may require a fresh run rather than bypassing the stale-revision check.
9. **Record and finish.** Record workflow IDs, deployed source SHA, successful checks and any setting changes here. Keep Expo publication separate: GitHub/Azure deployment does not update the installed iPhone JavaScript or submit to TestFlight. Follow section 19 if building for Apple. Only retire the old feature branch after the new release route is verified. Restoring a branch setting does not undo database migrations; never attempt a data rollback by deleting journals or recreating the database.

Environment branch restrictions and approvals are documented in [GitHub's deployment environments reference](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments). Renaming the default branch to `main`, if desired later, needs the same branch/trust review as a separate change.

## 21. Making the iOS sign-in prompt clearer

This is a proposed branding improvement, **not an applied authentication change**. The browser sign-in confirmation is rendered by iOS through `ASWebAuthenticationSession`; app copy and Entra company branding do not provide an arbitrary replacement for that system dialog. The app's native name and the actual authentication hostname can make it more recognizable. Keep the real hostname visible; do not introduce a redirect/proxy solely to disguise where users authenticate.

### Recommended: use the existing named tenant endpoint

Read-only check on 16 September 2026: `https://mylittledayscustomers.ciamlogin.com/deab2578-7cd3-4152-b5db-f430d6b638f8/v2.0/.well-known/openid-configuration` returned authorization and token endpoints under `mylittledayscustomers.ciamlogin.com`. Its issuer remains `https://deab2578-7cd3-4152-b5db-f430d6b638f8.ciamlogin.com/deab2578-7cd3-4152-b5db-f430d6b638f8/v2.0`. This verifies public metadata availability, not successful iPhone login.

1. In the **customer** Entra tenant, confirm the tenant domain is still `mylittledayscustomers.onmicrosoft.com`. Do not create or rename the tenant or move existing users.
2. Implement a reviewed mobile authority configuration change. The app currently constructs the hostname from the tenant GUID in `src/family/config.ts`; entering a tenant name into `EXPO_PUBLIC_ENTRA_TENANT_ID` will fail validation and is not the fix. Retain the tenant GUID, mobile client ID, API scope, redirect URI and PKCE. Use the named tenant's validated discovery endpoint without loosening issuer/audience checks.
3. Test discovery, authorization, callback, refresh and sign-out with the named endpoint before publishing. The observed issuer is unchanged, so do not alter API token validation or identity mapping merely to change the displayed login host. No new Azure resource or custom-domain DNS configuration is required for this existing named endpoint.
4. If also correcting the app name shown by iOS, inspect the built app's native bundle-name/localization metadata and make the appropriate native configuration change. Native name changes require a new iOS binary; an Expo JavaScript update cannot rewrite an installed app's `Info.plist`. Verify English and Chinese on a phone without uninstalling a data-bearing app.
5. Record the published update/build and confirm the actual system prompt and successful login on iPhone. The metadata check above does not establish device acceptance. Changes to Entra's hosted-page logo/text are separate from this iOS prompt.

### Optional later: a branded domain

A hostname such as `login.reticle.com.au` is an example, not configured or selected. Microsoft's documented custom URL domain setup requires domain verification in the customer tenant, custom URL domain association, Azure Front Door, DNS/TLS configuration, and application endpoint testing. Front Door incurs additional charges. Obtain the domain choice and cost approval before provisioning anything; this is not required for the named-tenant improvement above. Follow [Microsoft's custom URL domain setup](https://learn.microsoft.com/en-us/entra/external-id/customers/how-to-custom-url-domain) and [limitations/cost considerations](https://learn.microsoft.com/en-us/entra/external-id/customers/concept-custom-url-domain). See [Expo's browser authentication API](https://docs.expo.dev/versions/latest/sdk/webbrowser/) for the system-session boundary.

## 22. Database indexes and large operation histories

**Deployed on 17 September 2026:** source `581834c4df2f4bb05421c42e6416d29465dbb8e8`, [release 35172852363](https://github.com/github4me/my-little-days/actions/runs/35172852363), all five jobs successful. Migration `0005_QueryIndexesAndOperationCounts.sql` adds the reviewed access paths and transactionally maintained receipt counts. The matching API removes per-write receipt counts and purges deleted-account/closed-family receipts in committed 1,000-row batches. Active-family receipts are not expired, and existing operation limits and idempotency rules remain unchanged.

Follow [the detailed migration and deployment checklist](DATABASE-SCALING-2026-09-17.md#step-by-step-deployment-when-approved). Use the existing **Deploy family API and database** workflow after source review; leave EF adoption disabled. The one-time counter backfill locks receipt writes until its migration transaction commits, so select a quiet window. No new Azure/GitHub variable, identity, secret, infrastructure deployment, Expo update or TestFlight build is required. The last observed environments had no required reviewers; confirm protection before dispatch rather than expecting an approval pause.

Migration 0005 applied at 02:05:34.7639415 UTC / 12:05:34 Sydney. Independent checks verified all five journal hashes, all 31 enabled indexes, the expected trigger and SELECT-only runtime counter access. At the checkpoint all 68 receipts matched their counters; no family count differed. Firewall rules exactly matched preflight, including retained operator access and no leftover runner rule. Azure reports deployment `77d06c49-6e13-4da1-8afa-955e28e12266` active/complete. Independent liveness/readiness checks returned 200, and unauthenticated capabilities returned 401. Full evidence and migration checksum are in the linked guide.

**Remaining manual step:** refresh the existing signed-in iPhone, then verify the next intended record save syncs normally and appears on the other phone if available. No reinstall, Expo release or TestFlight build is needed for these backend changes. Record device acceptance separately; health and SQL checks alone do not establish it. No infrastructure, permanent firewall, identity or approval setting was changed for this release.

## 23. Graph application-token cache and SQL-independent sign-in recognition

**Implementation and rollout are separate.** The update adds token-only `GET /v1/session`, a separate mobile sign-in-recognized state, and an in-memory MSAL cache for directory admission's Graph application token. The user approved reusing the existing Entra registration, including when `Admission__UseAccountDeletionCredentials=true`. No new registration, consent, secret or App Service setting is required. It does not deploy itself or create Redis, a queue, or a database migration. Existing clients retain authoritative `/v1/me` behavior. This documentation update did not change Azure or deploy the API/mobile app.

### 23.1 Customer Entra tenant: retain the existing directory identity

1. Switch to customer tenant **My Little Days Customers**, directory ID `deab2578-7cd3-4152-b5db-f430d6b638f8`. Do not use the hosting tenant or a GitHub deployment identity.
2. Locate the existing **`my-little-days-directory`** registration, Application (client) ID **`538d93ee-1d58-43cb-adcd-68e094200621`**. Do not create a replacement registration for this rollout.
3. Retain its existing consent and secret. `User.ReadWrite.All` covers directory reads and active-user deletion; `User.DeleteRestore.All` covers permanent deleted-user removal. Do not add permissions or rotate a working secret merely to enable caching. Keep the existing expiry/rotation procedure.
4. Review the existing application grants without exposing secrets. The Graph `.default` scope includes granted application permissions, so the cached shared token includes existing deletion authority even though admission only issues read requests. Caching does not attenuate that token's privileges or grant new permissions.
5. Keep secrets and tokens out of chat, Git, GitHub/Expo variables, screenshots and logs. Restrict API deployment/configuration, debugging and memory-dump access. Do not assign privileged directory-administrator roles to this app.
6. Optional future hardening: use a separate admission registration with only application `User.Read.All`, after its own review and consent. A second secret for the same app does not separate permissions. Separate tokens limit a leaked read-token's privileges, but both applications' credentials would still be accessible to a compromise of the API process. This is not a prerequisite for the approved rollout.

Reference: [Microsoft Graph read-user permissions](https://learn.microsoft.com/en-us/graph/api/user-get?view=graph-rest-1.0).

### 23.2 Hosting tenant: retain shared-credential settings

1. Switch to hosting tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`. Open **App Services → little-days-api-522fpstfbtds2 → Settings → Environment variables → App settings**.
2. Confirm the retained configuration without exporting secret values:

   | Setting                                                    | Retained value                                |
   | ---------------------------------------------------------- | --------------------------------------------- |
   | `Admission__UseAccountDeletionCredentials`                 | `true`                                        |
   | `Admission__GraphClientId`, `Admission__GraphClientSecret` | Both omitted, as required by credential reuse |
   | `AccountDeletion__GraphClientId`                           | `538d93ee-1d58-43cb-adcd-68e094200621`        |
   | `AccountDeletion__GraphClientSecret`                       | Existing server-only secret, unchanged        |

3. Keep `Admission__Mode=Directory`, issuer/OTP settings, both `AccountDeletion__Graph*` settings, Entra mobile/API IDs, `Family__HistoryId`, SQL connection string, auto-pause and firewall unchanged. No new GitHub variable/secret, mobile environment value, API scope or redirect URI is needed.
4. No **Apply** or settings restart is needed for this change. The existing configuration works with the previous API; caching begins when the updated API is deployed. If the observed configuration differs, reconcile it before making changes rather than copying credentials into extra settings.
5. There is no separate/shared-client-ID cache gate. Directory admission uses the configured application's MSAL cache in either credential mode; existing credential-resolution and startup validation rules remain in force. Static test admission does not acquire Graph tokens.
6. After an authorized release, verify an existing user's sign-in and family read. A permission/configuration failure remains an error; do not switch to static admission or add permissions as a shortcut. Inspect sanitized failure codes without dumping settings, tokens or customer records.
7. If a code regression requires rollback, follow the reviewed API release procedure to restore the preceding compatible API revision, keeping the existing settings and SQL schema intact. This rollout does not need a credential-mode switch for rollback; any rollback is a separate authorized deployment.

### 23.3 Release and phone validation

1. Review source and automated tests, then use **GitHub Actions → Deploy family API and database → Run workflow** on the reviewed branch. Follow section 11's protections; do not alter branch/OIDC settings or enable EF adoption. DbUp verifies the existing schema; no new migration is introduced.
2. Confirm health and anonymous `GET /v1/session` rejection (`401`). An authenticated session returns only `status=token_valid`, the validated user's own object ID, `accountAccess=pending`, and `familyAccess=pending`, with `Cache-Control: no-store`. Use the app for authenticated acceptance; never put a bearer token in shell history, a shared HTTP client, screenshots or this document.
3. Build the compatible mobile app through the normal Expo preview/review path, then verify on iPhone before production rollout. No native dependency is added, but the current `updates.enabled=false` policy means an EAS OTA publication alone will not reach these installed builds; deliver a new native build without changing that policy. For TestFlight follow section 19, preserving existing public values and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`.
4. New mobile clients fall back to the old authoritative account check if an older API returns `404` for `/v1/session`. They must not fabricate a family list or interpret pending access as revocation.
5. After natural SQL idleness, sign in: token recognition should finish before SQL, family/account access should remain visibly pending, and loading should finish without another Microsoft login. Do not pause production SQL, change free-limit behavior or schedule keep-alives just to run this check.
6. Test both languages, refresh, logout during a delayed request, switching accounts, rejected/expired tokens and offline retries. New family management remains unavailable until authoritative checks finish. A session result must never overwrite deletion/removal results. Use dedicated test families for destructive tests, not real family history.
7. Record API revision/workflow, mobile update/build and actual phone results. Local tests do not establish deployment or native-device acceptance. API and phone publication remain separate steps.

### 23.4 Security and operational limits

- Token validity does not prove an enabled directory account, an undeleted app account or active family membership. Those checks remain fresh on authoritative operations; no positive user-permission cache is added.
- The application-token cache is process-only and expires according to the issuer. Restart loses the cache without extending token validity. Graph rejection stays authoritative; recovery is bounded. Protect memory dumps as well as logs because bearer tokens are sensitive.
- With the approved shared registration, a leaked cached Graph token carries the application's existing delete permissions. Only the admission service token is cached; user identities/authorization and deletion-operation results are not. Restrict API process, deployment, configuration and diagnostic access; never capture bearer tokens or secrets in logs, dumps or support artifacts. A dedicated least-privileged read identity remains optional future hardening.
- The session request avoids SQL and Graph; signing-key discovery may still require an Entra call. The existing deletion worker can independently contact SQL at startup/on its schedule. This endpoint is not a database readiness probe.
- This removes SQL wake-up from the initial recognition step, not database reads/writes. It does not remove free-tier quota exhaustion or guarantee zero latency.
- Cache eviction or secret rotation does not guarantee immediate invalidation of an issued token. Follow the identity incident procedure after a suspected leak; restarting alone is not sufficient.

See [the implementation/security review](AUTHENTICATION-CACHE-REVIEW-2026-09-17.md) and [Microsoft's application-token cache guidance](https://learn.microsoft.com/en-us/entra/msal/dotnet/acquiring-tokens/web-apps-apis/client-credential-flows).

### 23.5 Deployment checkpoint — 17 September 2026

- Released source: `76c045abea41614708639a49c322a879f6af897a`, committed/pushed through the GitHub plugin on `feature/family-invitations`.
- Manually ran [Deploy family API and database #10](https://github.com/github4me/my-little-days/actions/runs/35186622914), with existing SQL bootstrap confirmed and EF adoption disabled. All five jobs succeeded, including mobile/browser verification, 219 API tests, 58 migration-tool tests, DbUp verification and temporary-rule cleanup. No new schema script was added.
- Azure OneDeploy: `9066d8ee-8275-4d09-a082-40a94b91ffc7`. The API artifact recorded the same source SHA. No identity, consent, credential, environment, permanent firewall or App Service setting change was made.
- Public health checks returned `200`. The new `/v1/session` route initially returned `404` immediately after deployment success, then correctly returned anonymous `401` with `Cache-Control: no-store` at 05:45:33 UTC / 15:45:33 Sydney. This propagation interval required neither manual restart nor redeployment. For future releases, verify a release-specific behavior as well as generic liveness before declaring activation.
- Independent post-migration checks confirmed all 33 permanent exact-IP SQL firewall rules unchanged (including the operator rule), with no temporary runner rule left; .NET 10 and AlwaysOn remained unchanged.
- Next manual step: deliver a new native iPhone build and perform section 23.3's signed-in, pending-access, logout/account-switch and two-device checks. No Expo/TestFlight build or publication was started by this API deployment. Authenticated production token-cache behavior has not yet been device-validated.

### 23.6 iOS Expo preview build 23 — 17 September 2026

The requested native preview completed successfully at 05:55:20 UTC / 15:55:20 Sydney. Exact [build/install page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/31f2d2b5-15c7-4b31-b564-1e28eb8b3ccf): `31f2d2b5-15c7-4b31-b564-1e28eb8b3ccf`, source `c19fa44283393031aa6a5f21a3ffbfcf6c3bf6a4`, version `0.2.1 (23)`, bundle `com.littledays.babylog`, profile/environment/channel `preview`, internal distribution (not simulator or TestFlight). Build 22 was already used by the existing store build, so this release advances to 23. The source's runtime code passed release #10's full mobile/browser checks; this packaging change adds no runtime code.

Before upload, EAS readback confirmed the expected account/project and all five public section 12.1 values, including demo `0`. The saved ad hoc profile listed both existing phones. The CLI reused frozen remote credentials; Apple-server profile revalidation was skipped in noninteractive mode, so successful signing is not evidence of installation on either phone. No credentials, consent or devices were added. EAS produced a signed IPA; no OTA publication, TestFlight submission or additional Azure deployment was performed.

Manual installation and acceptance:

1. On each previously registered iPhone, open the exact build/install page above in Safari and choose **Install**. Use this build's link, not an older preview bookmark.
2. Install over the existing app. Do not uninstall or clear storage. First let pending family changes synchronize; use the supported backup for important offline-only records if needed (joined-family local backup remains disabled). This preview connects to the live service and real family records.
3. Launch and confirm footer version `0.2.1` and build/update `23`. OTA is disabled, so reopening an older binary will not fetch these changes: it must be replaced with this native build.
4. Sign in normally. Token recognition may appear before account/family verification completes; pending access must not enable family management or display another account's records. Wait for the authoritative family check without repeating Microsoft sign-in.
5. After a few hours of natural inactivity, reopen the app and check that cached UI appears promptly and verification proceeds quietly. If SQL is still waking, access may remain pending; it must not be reported as a confirmed empty family or remote removal. Do not force-pause production SQL for this check.
6. Verify refresh, offline/reconnection, sign-out during verification, and two-phone synchronization. Use disposable accounts/families for account-switch/deletion/removal tests; never delete real history just to validate this release. Record actual results separately from build success.
7. If installation fails, capture the non-sensitive iOS message and verify the phone is one of the provisioned devices. Do not uninstall a data-bearing app as a workaround. TestFlight delivery remains a separate store build/submission under section 19.

### 23.7 TestFlight build 24 — 17 September 2026

The user requested TestFlight submission after preview 23. An internal/ad hoc IPA cannot be used for this upload, so a new store-signed build was created. Exact [EAS build](https://expo.dev/accounts/expo4chao/projects/little-days/builds/13441500-1013-4a62-adca-c1a59bf629c6): `13441500-1013-4a62-adca-c1a59bf629c6`, version `0.2.1 (24)`, profile/environment/channel `production`, distribution `STORE`, finished at 06:16:10 UTC / 16:16:10 Sydney. EAS recorded source `73d2a6767f5822336ce172b5ccfac1dc4fd808a0` and applied the profile's local auto-increment from 23 to 24 before uploading source. The matching local build-number change must be retained in Git; the runtime code is unchanged from the reviewed preview release.

Production preflight found `EXPO_PUBLIC_FAMILY_API_URL` beginning with `ttps://`. It was corrected in this project's **production** environment to `https://little-days-api-522fpstfbtds2.azurewebsites.net` and all five public variables were read back against section 12.1 before the build. Preview was already correct. Updating the EAS variable does not repair an already-installed binary; use the newly built version. No Azure service, identity, credential, API, database or firewall change was made.

Submission [47dd1fd4-87cb-48a0-be09-37affc530ab6](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/47dd1fd4-87cb-48a0-be09-37affc530ab6) to existing App Store Connect app `6809826484` finished successfully at 06:20:47 UTC / 16:20:47 Sydney. It used the existing EAS-held Apple API key and no automatic tester-group setup. Apple readback confirmed build 24 is `VALID` and `IN_BETA_TESTING` internally, with external state `READY_FOR_BETA_SUBMISSION`; upload and processing are complete, but external beta review has not been submitted for this build. The previous build 22 remains `WAITING_FOR_BETA_REVIEW` externally; this task did not cancel that review or expire any previous build. Native installation and real-user acceptance remain unverified.

Steps for this and future submissions:

1. Read back the **production** public variables and compare their exact values, including `https://` and demo `0`, with the approved live configuration. Do not assume they match preview. Confirm profile distribution `store`, environment `production`, expected bundle/App Store Connect ID and a fresh build number.
2. Build with `npx --yes eas-cli@24.6.0 build --platform ios --profile production --non-interactive --freeze-credentials --no-wait --json`. Existing signing credentials must be usable; stop for private Apple authentication if required. With local `autoIncrement`, inspect and commit the generated build-number change through the GitHub plugin without unrelated local edits. Wait for `FINISHED` and record the exact build ID.
3. Submit that exact ID with `npx --yes eas-cli@24.6.0 submit --platform ios --profile production --id <STORE_BUILD_ID> --non-interactive --no-wait --no-auto-testflight-setup`. Do not use `--latest`, select an ad hoc preview, create new tester groups or publish an App Store release as part of this step.
4. Do not add `--what-to-test` on the current Expo plan. This attempt's initial scheduling request with notes was rejected because EAS changelog submission requires Enterprise; retrying without notes scheduled the single submission above. No upgrade or duplicate submission was created. Add notes directly in Apple instead.
5. Check `eas submit:view <SUBMISSION_ID> --json`, then `eas submit:status --platform ios --profile production --json --non-interactive`. EAS upload success, Apple processing success and tester availability are separate states. Do not repeatedly upload the same binary merely because Apple is processing it.
6. In **App Store Connect → My Little Days → TestFlight → iOS → 0.2.1 → build 24**, wait for processing and add **What to Test** if desired: "Faster sign-in recognition while family access verifies in the background. Test returning after inactivity, refresh, offline reconnection and two-device family sync. Existing family permissions remain enforced."
7. Use the existing intended tester group. Internal availability and external beta-review approval are separate. If external testing requires submission/reviewer information, supply the existing approved review contact and a working email-OTP login route; do not bypass authentication. Do not mark tester availability or device acceptance complete until actually observed. Installing through TestFlight should not require uninstalling the existing data-bearing app.

## 24. SQL Basic tier migration — deployed 17 September 2026

The user requested a Bicep and migration plan on 17 September 2026. Follow [Azure SQL Basic migration](AZURE-SQL-BASIC-MIGRATION.md) for all manual Azure/GitHub steps, commands, approval gates, validation and rollback. The standalone target is `infra/bicep/sql-basic.bicep`; `infra/sql-basic-preflight.sql` contains read-only operator checks. Neither is wired into automatic apply.

Before publishing/executing this migration, record then disable `FAMILY_INFRA_ENABLED` and `FAMILY_INFRA_APPLY_ENABLED` in GitHub, including any environment overrides. The current main template/wrappers remain free-only and must stay disabled after conversion until the plan's explicit Basic-profile integration is completed. Preserve the operator's exact-IP rule; do not remove it to pass the older infrastructure wrapper.

Target: same server and `little-days-family` database; Basic/5 DTU, 2 GiB maximum, local seven-day backups, estimated A$7.49/month before tax. Existing family data, operation receipts, history ID, schema, SQL users, Entra registrations, API URL and mobile settings stay unchanged. No DbUp migration or iOS rebuild is needed solely for the tier change.

The initial preflight requirements were paid-conversion approval, fresh size/feature checks, backup/recovery review, Azure provider validation/what-if and a maintenance window; the execution record below documents results. Production performance remains a supervised trial rather than an isolated benchmark. Paid scale-up requires separate approval; a data restore is a different, privacy-sensitive operation requiring independent reconciliation.

### 24.1 Live execution checkpoint — 17 September 2026

The user authorized the in-place Basic change. Read-only SQL verification at 09:19 UTC passed: 32 MiB allocated, 9.56 MiB used, 11 tables, five applied migrations with matching hashes, zero pending migrations, zero operation-counter mismatches and no other active user transactions. No memory-optimized tables, columnstore indexes or CDC were present. The persisted-feature DMV reported only transparent database encryption, which is supported and must remain enabled. Preserve the existing seven-day retention and 12-hour differential backup interval explicitly.

Azure provider validation passed. No database conversion or API maintenance has started at this checkpoint. GitHub requires account re-verification before saving the infrastructure freeze:

1. In Chrome, complete GitHub's **Confirm access** dialog using GitHub Mobile or the existing password; never paste credentials/codes into chat.
2. Save repository variable `FAMILY_INFRA_ENABLED=false` (previous value `true`) and confirm it on the variables list.
3. Open environment **family-infra**, set `FAMILY_INFRA_APPLY_ENABLED=false` (previous value `true`) and confirm the saved value. Leave API/database deployment variables unchanged.
4. Confirm no active infrastructure/API/database release is underway; then repeat the final preview and quiet-window baseline before applying the migration plan.

The local Azure CLI is 2.61.0 and does not accept `--validation-level`. For this authorized operator, omit that option and use the CLI's normal provider validation; do not replace provider validation with template-only validation. The newer GitHub runner CLI can use the documented explicit option.

### 24.2 In-place conversion and verification

- GitHub confirmation completed. Repository `FAMILY_INFRA_ENABLED=false` and environment **family-infra** `FAMILY_INFRA_APPLY_ENABLED=false` were saved/read back; both were previously `true`. No active, queued or waiting Actions runs were present. Other deployment variables were unchanged. Keep these two cloud guards disabled until the free-only steady-state workflow supports Basic.
- Provider validation and what-if succeeded with only the existing database modified and its backup policy unchanged. No resource creation/deletion, server, firewall, identity, API or customer-tenant change appeared in the preview.
- Added temporary App Service setting `Recovery__Blocked=true` (previously absent), restarted the API, verified `503/recovery_blocked` on readiness and `/v1/session`, then stopped only `little-days-api-522fpstfbtds2`. The shared B1 plan and other app were untouched. SQL had paused during the approval gap; a read-only connection initially returned 40613, then succeeded after SQL resumed. This was before conversion, not a Basic failure.
- Final writer-free SQL baseline at **09:42:32 UTC**: 11 tables / 241 total rows, five matching migrations, zero pending scripts/counter mismatches/other active user transactions. Applied frozen Bicep with explicit paid consent using incremental deployment **`little-days-sql-basic-20260917`**, which succeeded at **09:44:17 UTC**.
- At **09:44:39 UTC**, the database was **Online, Basic, 5 DTU, maximum 2147483648 bytes**, with `useFreeLimit=null` (not free). Database GUID `873e470c-47a0-4337-822e-61134a8a7926` unchanged. Storage remained 32 MiB allocated / 9.56 MiB used. All table counts, migration hashes, index/trigger metadata, contained principals, role memberships and permissions matched the stopped baseline exactly; counters remained consistent. These metadata/count checks are not a full payload checksum or a restore drill.
- Separate management comparison passed: all firewall rules including the operator IP, SQL administrator, seven-day/12-hour backup policy, TDE and API managed identity unchanged. No schema migration, SQL initialization, data restore, new database, mobile configuration change or iOS build was performed.
- Frozen template SHA-256: `5E7010918F7E70EAC8E224EFAAD0127E8E4755F614AA6ACFBBB984B892867F0C`; parameter SHA-256: `525082B5DC97A88164F073FB5E43D52B164C1F53E3CA0ECBC7370EDABCBF567D`. Private baseline metadata remains under local `work/`, not committed or published.
- Native two-phone refresh/write propagation, sustained Basic performance and disaster-recovery drill remain unverified. No synthetic baby records were inserted. Basic is a supervised small-workload choice, not evidence that 5 DTU handles arbitrary future scale; a different paid tier requires separate approval.
- API reopened at approximately **09:50 UTC / 19:50 Sydney**. Started with the gate intact and verified liveness `200`, readiness/data-route `503/recovery_blocked`; removed only the temporary `Recovery__Blocked` setting and read back its absence, restoring the original configuration. An explicit API restart was required while the old process still served maintenance responses. Final checks returned `/health/live=200`, `/health/ready=200`, and anonymous `/v1/session=401/unauthorized`, confirming maintenance is off and authentication remains enforced. App Service restart propagation took several minutes; these generic checks do not establish signed-in SQL-backed phone acceptance.

Phone acceptance after the API is reopened:

1. Keep the existing installation and account; no build or reinstall is required for this SQL tier change.
2. Open Family sharing on both phones and refresh. Confirm the same family, baby profile and recent records are present.
3. Add or edit one real record you intended to record. Refresh the other phone and confirm it appears once. Let any pre-maintenance pending change reconcile; do not recreate it with a new operation ID just because the earlier response was uncertain.
4. Check a normal return to the app after inactivity. SQL Basic no longer auto-pauses, but authentication/network/API startup can still cause latency.
5. Report repeated errors or unusually slow reads/writes. Review Azure SQL DTU/data-I/O/log-I/O/storage metrics before approving a higher paid tier; do not run the old free-serverless infrastructure workflow as a repair.

## 25. Care picker and night appearance preview (18 September 2026)

This is an app-only release. No Azure, SQL, identity, firewall or infrastructure
deployment is required. See [night appearance and recording inputs](NIGHT-APPEARANCE.md).
The local annotated checkpoint `pre-night-theme-2026-09-18` points to `7c9e752`;
it was created before the theme edits. The GitHub connector supports commits and
branch updates but not tag creation, so this checkpoint is currently local.

### Build and install

1. Use the reviewed `feature/family-invitations` revision, version `0.2.1`,
   iOS build `25`. Commit/push through the GitHub plugin. Do not include unrelated
   local SQL migration files, private `work/` outputs or generated screenshots.
2. Create a clean checkout of the pushed SHA. From that checkout run
   `npx --yes eas-cli@24.6.0 config --platform ios --profile preview --non-interactive`.
   Confirm internal distribution, preview environment and iOS build number. Then
   use `npx --yes eas-cli@24.6.0 env:list preview --scope project --format short`
   to compare the five public values with the approved HTTPS API URL, customer
   tenant/mobile client/API scope and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Also check
   `--scope account` for conflicting definitions. `config` lists environment names,
   not their actual values; do not treat that list as a value comparison. Do not
   copy any unrelated sensitive environment values into a report or commit.
3. Inspect the upload with
   `npx --yes eas-cli@24.6.0 build:inspect --platform ios --profile preview --stage archive --output <new-inspection-directory>`.
   Use a new directory outside the source checkout; confirm no private work or
   credentials enter the archive.
4. Start exactly one build:
   `npx --yes eas-cli@24.6.0 build --platform ios --profile preview --non-interactive --freeze-credentials --no-wait --json`.
   Keep the returned build ID. Do not use `eas update`: OTA is disabled. Do not
   auto-submit to TestFlight or change signing/device enrollment if a check fails.
5. Inspect that exact build with `build:view <BUILD_ID> --json`. Wait for
   `FINISHED`; verify version/build number, commit SHA and internal distribution.
   Open its Expo build page on the already registered iPhone and install over the
   current app. Never uninstall a data-bearing installation to troubleshoot.
6. In Care → Daily care, test the time wheel in all five categories. Cancel must
   retain the old time; Done accepts a valid minute. Confirm today's limit,
   historical-record editing, and date selection. This does not require creating
   synthetic records in the real family.
7. In More → Theme, try Night, Light and Automatic. Check the feed/care keyboard,
   wheel, buttons, raised dialogs and readable text. Also test large text and
   Increase Contrast on the device; browser screenshots do not verify native UI.
8. Verify the editor's save-location text: family-shared records await sync
   confirmation; signed-in personal records are not automatically uploaded.
   No sync, membership or data-retention policy is changed by this release.

Validation before publication: typecheck/unit/controller/native-boundary suites,
full browser regression, dedicated night layout checks at 320/390/768px, contrast
checks and iOS JavaScript export. Physical iPhone/iPad rendering and accessibility
acceptance remain device checks, not claims inferred from those tests.

### Preview 25 release record

- Source: `bf51b428bf0a38832366b796c1e98a181903e1d2` on
  `feature/family-invitations`; app changes are in `d7e33a1`.
- Expo build: `7c35ee3b-02a0-402e-93ef-527dadb2b0e3`, version `0.2.1`, build `25`,
  internal distribution / preview environment; submitted on 18 September 2026.
  [Build and installation page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/7c35ee3b-02a0-402e-93ef-527dadb2b0e3).
- Build status: **FINISHED** at `2026-09-18T00:31:44Z` (10:31 Sydney).
  EAS returned the internal IPA artifact for the exact source SHA/version above;
  installation and native acceptance on a physical phone remain user checks.
- All five project preview values matched; no same-name account-level overrides.
  The clean upload excludes private work, source-server files and credentials.
  EAS's expected shallow Git metadata and empty directory placeholders are not
  evidence of excluded file contents being uploaded.
- GitHub Family sharing CI passed for `d7e33a1`; local verification and browser
  checks passed. Actual iOS wheel/keyboard/appearance checks remain pending on the
  registered phones. Install over the current app, without deleting local data.
- This build does not deploy Azure resources, API code or database migrations and
  does not submit to TestFlight. OTA remains disabled.

## 26. App-wide Apple-guided UI preview (18 September 2026)

This extends the Night-only pass to shared controls, navigation, forms, records,
calendar and accessibility preferences. See the [implementation and native
acceptance checklist](APPLE-UI-IMPLEMENTATION.md). It does not change account,
family, storage or synchronization rules, or require Azure/SQL configuration.

### Publish the exact preview

1. Use version **0.2.1**, iOS build **26**, profile/environment **preview** and
   internal distribution. Commit through the GitHub plugin on
   `feature/family-invitations`, excluding unrelated SQL work and private outputs.
2. Freeze the pushed source SHA in a clean checkout. Repeat section 25's resolved
   EAS configuration, five public environment-value comparisons and account-level
   override check. Keep `EXPO_PUBLIC_FAMILY_UI_DEMO=0`; preview connects to the real
   service, not a disposable family. Do not change credentials or enroll devices.
3. Inspect a fresh upload archive, confirming its source SHA and absence of
   private files. Run exactly one native build using
   `npx --yes eas-cli@24.6.0 build --platform ios --profile preview --non-interactive --freeze-credentials --no-wait --json`.
   Record the build ID, then check that ID with `build:view <BUILD_ID> --json`.
   Do not run `eas update`: OTA remains disabled. Do not submit to TestFlight.
4. Once that exact build reports **FINISHED**, open its Expo installation page on
   an already registered iPhone and install over the existing app. Keep local
   records; never uninstall or clear storage as part of this UI check.

### Phone acceptance

Follow the linked checklist in both appearances and Chinese/English. In iPhone
Settings, test Larger Text, Bold Text, Increase Contrast, Reduce Motion and
VoiceOver. Confirm all five tabs remain reachable; form actions stay visible
with the keyboard; time wheels keep draft changes until Done; Cancel/VoiceOver
Escape closes a picker before its underlying editor. Check the same shared
records and truthful save/sync messages without creating test family data.

Browser layout tests and native-boundary mocks do not establish actual UIKit
rendering, VoiceOver focus, font scaling, Large Content Viewer or iPad acceptance.
Those physical-device checks remain explicit release follow-ups.

### Automated validation

- Full `npm run verify` passed, including authentication, family lifecycle,
  synchronization, native security and new UI-boundary coverage. Final focused
  checks include real installed React Native Web semantics for busy controls and
  readonly inputs, not only mocked native props.
- Full browser regression and all nine isolated family demo scenarios passed.
  Apple-specific browser checks passed at 320/390/768px across Chinese/English,
  Light/Night and increased contrast, with 12 reviewed captures and no external
  traffic. This browser check is also part of the existing CI workflow.
- iOS JavaScript export passed. Independent review found and fixed picker-first
  cancellation and legacy family draft time-input consistency before release.
- No schema, API, authentication grant or family data operation is part of this
  release. Native build and installation status are recorded separately below.

### Preview 26 release record

- Source: `1ffac7adbbef6431fcba79097f3bc0dd3960ea5e` on
  `feature/family-invitations`, committed/pushed through the GitHub plugin.
- Expo build: `c004f0be-9969-4f37-bda4-a3360c75c020`, version **0.2.1**, iOS
  build **26**, internal distribution / preview environment, reusing existing
  remote signing credentials and registered devices.
  [Build and installation page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/c004f0be-9969-4f37-bda4-a3360c75c020).
- Build status: **FINISHED** at `2026-09-18T03:31:11Z` (13:31 Sydney), with an
  internal IPA returned for the exact source SHA/version above. Submitted at
  `2026-09-18T03:26:59Z`; physical installation is not yet confirmed.
- All five public preview values matched, with no same-name account overrides.
  The inspected clean archive matched the exact source SHA and excluded private
  working files, server source, local dependency copies and credential files.
- [Family sharing CI for the source commit](https://github.com/github4me/my-little-days/actions/runs/35303127666)
  passed both TypeScript/browser and API/SQL integration jobs. The API/SQL tests
  use CI's disposable SQL instance; they do not deploy or modify production.
- Install over the current app using the page above. Physical-device acceptance remains
  outstanding; no Azure/API/database deployment or TestFlight submission occurred.

## 27. Task-first Care and Play help preview (18 September 2026)

This app-only release places recording controls before general explanations.
Care and Play help/references are below the main content and initially collapsed.
Temperature accuracy/urgent warnings, bath supervision, nail-tool safety and
permission/consent notices remain visible. No record, sync or medical rules change.

### Publish and check

1. Publish the reviewed UI/test/documentation changes through the GitHub plugin
   on `feature/family-invitations`, using version **0.2.1**, iOS build **27**.
   Exclude unrelated SQL/infrastructure work and private verification files.
2. Follow section 26's clean-checkout, resolved preview-environment, five public
   value/account-override and upload-archive checks. Use internal distribution,
   existing signing credentials/devices and demo mode `0`. OTA remains disabled.
3. Start one native preview build for the exact pushed SHA and verify that build
   reaches **FINISHED**. Do not submit to TestFlight or deploy Azure/API/SQL.
4. On an already registered iPhone, use the resulting Expo installation page to
   install over the existing app; never uninstall or clear local data.
5. In **Care → Daily care**, confirm the form follows the care choices. Below the
   history, **Recording help & references / 记录说明与参考** should start collapsed.
   Opening/closing help must preserve an unsaved entry. Do not save synthetic
   records to the real family. Confirm urgent temperature, raw-reading, bath and
   nail safety instructions remain visible without opening help.
6. Check **Play activities / Play settings** for collapsed **Play help & references /
   早教说明与参考** below their content. Repeat in Chinese/English and Light/Dark;
   check larger text, keyboard reachability and VoiceOver's expanded/collapsed state.

Validation: TypeScript and all 517 verification tests passed; full browser and
four Apple layout scenarios passed (16 isolated captures, no external traffic).
Physical iPhone/VoiceOver acceptance remains pending.

### Preview 27 release record

- Source: `5dea17ce45e8e047cfdfffa22ae95671baed2234`, pushed through the GitHub
  plugin on `feature/family-invitations`. Only the 11 reviewed UI, test,
  documentation and build-number files were included; unrelated local SQL work
  remains uncommitted.
- [Family sharing CI](https://github.com/github4me/my-little-days/actions/runs/35304521914)
  passed both TypeScript/browser and API/SQL integration jobs. The latter uses
  disposable CI SQL, not the production database.
- Expo build: `bbe33166-550b-4fd0-926b-82618b98c605`, **0.2.1 / 27**, internal
  distribution, profile/environment **preview**, exact source SHA above.
  [Build and installation page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/bbe33166-550b-4fd0-926b-82618b98c605).
  Submitted at `2026-09-18T03:49:21Z`; **FINISHED** at `2026-09-18T03:54:06Z`
  (13:54 Sydney), with an internal IPA returned for the exact source/version.
  Open the page on an already registered iPhone and install over the current app.
- The five public preview values matched and no same-name account overrides were
  present. The clean upload archive matched the release source and excluded
  private work, server files, dependencies, generated exports and credentials.
  Existing signing credentials/devices were reused; OTA remains disabled.
- No Azure/API/SQL deployment or TestFlight submission is part of this release.
  Physical iPhone installation and accessibility/keyboard acceptance are pending.

## 28. My account invitations and deletion preview (18 September 2026)

This app-only release shows eligible users' received invitations directly below
Signed in, even when My account is collapsed. Invitations follow authoritative
accept/decline results; cancellation, failed requests and unconfirmed lifecycle
work do not mark them handled. Delete account is the final, separated account
item; its confirmation, consent and administrator restrictions are unchanged.

### Publish and phone acceptance

1. Push only the reviewed app/test/docs changes through the GitHub plugin on
   `feature/family-invitations`, version **0.2.1**, iOS build **28**. Preserve
   unrelated SQL/infrastructure work. Follow section 26's clean-source,
   preview-environment, public-value/account-override and upload-archive checks.
2. Build one native internal preview for the exact pushed SHA, reusing existing
   signing credentials and registered devices. Demo mode stays `0` and OTA stays
   disabled. No Azure/API/SQL deployment or TestFlight submission is required.
3. After that build is **FINISHED**, open its Expo page on an already registered
   iPhone and install over the current app without uninstalling or clearing data.
4. With a verified, eligible account that has a genuine pending invitation, open
   **More → My account**. **Received family invitations / 收到的家庭邀请** should
   appear below Signed in even while account details are collapsed. Check inviter,
   expiry and Accept/Decline controls. Opening a review and cancelling must keep
   the invitation; accept or decline only an invitation you actually intend to
   action. Joining still requires the existing local-data replacement consent.
5. Expand My account. **Delete account / 删除账户** should be the separate final
   item below Sign out. You can inspect and cancel its confirmation; do not submit
   a deletion as a test. Existing family administrators remain blocked.
6. Check Chinese/English, Light/Dark, large Dynamic Type and VoiceOver order.
   During unresolved verification, family changes or deletion, the screen must
   not grant new join/delete actions. Phone acceptance is separate from test success.

Validation: TypeScript and 522 verification tests, full browser regression,
Apple layout scenarios and isolated bilingual family flows passed. The focused
family suite includes 55 tests. Native installation and acceptance remain pending.

### Preview 28 release record

- Source: `32d60b7c201e8307b9e659499935cb01dbe5cf95`, pushed via the GitHub plugin
  on `feature/family-invitations`. Exactly nine reviewed app/test/docs files were
  included; unrelated AGENTS, SQL/infrastructure and runbook edits were preserved.
- [Family sharing CI](https://github.com/github4me/my-little-days/actions/runs/35307572959)
  passed both TypeScript/browser and disposable API/SQL integration jobs. No
  production SQL operation is part of this CI or app preview release.
- Expo build: `7bf78b99-0bd0-4021-950b-94ca057ff670`, **0.2.1 / 28**, internal
  distribution and preview profile/environment, matching the exact source above.
  [Build and installation page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/7bf78b99-0bd0-4021-950b-94ca057ff670).
  Submitted at `2026-09-18T04:37:38Z`; **FINISHED** at `2026-09-18T04:42:06Z`
  (14:42 Sydney), with an internal IPA returned for the exact source/version.
- All five public preview settings matched; no account-level overrides were
  present. The inspected clean archive matched the source and excluded private
  work, credentials, dependencies, generated exports and server files. Existing
  signing credentials and registered devices were reused; OTA remains disabled.
- Install from the page above, over the existing app without clearing data.
  Physical-device checks remain pending. No Azure/API/SQL deployment or TestFlight
  submission occurred.

## 29. Standalone Delete account in More (18 September 2026)

Delete account is a separate More item, at the same level as My account, after
ordinary settings and before the footer. It is no longer inside My account.
Pending received invitations still appear directly below Signed in. The existing
deletion explanation, acknowledgement, administrator restriction and server
confirmation remain unchanged; unavailable family access cannot enable deletion.

### Publish and phone acceptance

1. Push the reviewed app/test/docs changes via the GitHub plugin on
   `feature/family-invitations`, version **0.2.1**, iOS build **29**, without
   unrelated SQL/infra changes. Use section 26's exact-source, preview environment,
   five public values, account-override and clean archive checks.
2. Build a native internal **preview** from that pushed SHA with the existing
   signing credentials and registered devices. Demo stays `0`, OTA stays disabled.
   This release does not require Azure/API/SQL deployment or TestFlight submission.
3. After the build finishes, install over the existing app from its Expo page.
   Do not uninstall, clear storage or submit account deletion as a test.
4. Open **More / 我的**. Expand My account: there must be no Delete account action
   inside it. Scroll below the ordinary settings to find the separate
   **Delete account / 删除账户** item before the footer.
5. For an eligible non-administrator, inspect and cancel the confirmation only.
   The full consequences and unchecked consent must be visible; opening or
   cancelling must not submit a deletion. Family administrators remain blocked
   with the ownership explanation. Expired/unverified accounts and unavailable
   family access cannot submit deletion; signed-out users have no deletion item.
6. Check Chinese/English, Light/Dark, large Dynamic Type and VoiceOver focus.
   Verify received invitations are still visible below Signed in and deletion
   progress, if genuinely applicable, appears only in My account.

Validation: TypeScript and all 524 verification tests passed, including 56 family
UI tests and the More sibling-composition check. Full browser regression, four
Apple layout scenarios and isolated bilingual Light/Dark family flows passed.
No real account was deleted and no production service was used by these tests.
The exact native preview release is recorded below; physical-device acceptance
remains separate and pending.

### Preview 29 release record

- Source: `12ea638131ad3aabe1a9c7e6fe0be2c01d579835`, pushed via the GitHub plugin
  on `feature/family-invitations`. Nine scoped app/test/docs files were included;
  unrelated AGENTS, SQL/infrastructure and earlier runbook changes were preserved.
- [Family sharing CI](https://github.com/github4me/my-little-days/actions/runs/35309169779)
  passed both TypeScript/browser and disposable API/SQL integration jobs.
- Expo build: `1adad8c9-4a23-4a6d-9b87-1411f69073be`, **0.2.1 / 29**, internal
  distribution, preview profile/environment and exact source above.
  [Build and installation page](https://expo.dev/accounts/expo4chao/projects/little-days/builds/1adad8c9-4a23-4a6d-9b87-1411f69073be).
  Submitted at `2026-09-18T05:02:52Z`; **FINISHED** at `2026-09-18T05:07:02Z`
  (15:07 Sydney), with an internal IPA returned for the exact source/version.
- All five public preview settings matched; there were no same-name account
  overrides. The clean upload archive matched the reviewed source and excluded
  private work, credentials, dependencies, exports and server files. Existing
  signing credentials and registered devices were reused; OTA remains disabled.
- Install from that Expo page over the existing app, without clearing data.
  Phone installation, VoiceOver and Dynamic Type acceptance remain pending.
  No Azure/API/SQL deployment or TestFlight submission occurred.

## 30. TestFlight 0.2.1 build 30 (18 September 2026)

The user requested TestFlight delivery of the app changes in preview 29. Internal
preview 29 is not a store-signed IPA, so a new production build was required.
No runtime code changed for packaging. This includes the Apple-guided UI updates,
task-first Care/Play help, received invitations below Signed in, and the standalone
Delete account item at the bottom of More.

### Build and submission procedure

1. Use the reviewed release checkout at `550e425fbb42bd13b54fea9aaee0c093a332a636`,
   preserving unrelated local work. Recheck the **production** EAS environment,
   not preview: all five approved public values must match section 12.1, including
   the HTTPS API URL and demo `0`, with no same-name account-level overrides.
2. Confirm store distribution, production environment/channel, bundle
   `com.littledays.babylog`, App Store Connect app `6809826484`, and disabled OTA.
   Inspect the clean archive and use existing frozen remote signing credentials.
   The current profile auto-increments local build number **29 → 30**; retain that
   generated app.json-only change in Git using the GitHub plugin.
3. Wait for the exact store build
   [`d0c59fb1-064a-4796-a39a-d20602deaa53`](https://expo.dev/accounts/expo4chao/projects/little-days/builds/d0c59fb1-064a-4796-a39a-d20602deaa53)
   to finish. Confirm version **0.2.1 (30)**, distribution **STORE** and source
   `550e425`. EAS records the checkout SHA before its local build-number bump.
4. Submit that exact ID with the production profile, noninteractive mode and
   `--no-auto-testflight-setup`, as in section 23.7. Do not submit the internal
   preview or use `--latest`. Do not add the plan-restricted changelog flag.
5. Verify EAS submission completion, then Apple processing and internal/external
   availability separately. Do not upload again just because Apple is processing.
6. In **App Store Connect → My Little Days → TestFlight → iOS → 0.2.1 → build 30**,
   add What to Test if desired: "Refined Light/Dark layouts and care forms.
   Received family invitations now appear below Signed in. Delete account is a
   separate item at the bottom of More; opening it still requires confirmation."
   Use only the intended existing tester group; external beta approval is separate.
7. Install the new build through TestFlight over the existing app. Do not uninstall,
   clear data, or test deletion against a real account. Check both languages and
   appearances, invitations, cancellation, sign-in and normal family recording.
   Device acceptance is not established by upload or Apple processing alone.

Preflight verified the production public values and lack of account overrides.
The clean archive matched the reviewed source and excluded private work, generated
exports, dependencies, credentials and server files. The existing TestFlight
build 24 was VALID and IN_BETA_TESTING internally and externally at preflight.
This release does not deploy Azure/API/SQL, change tester groups or publish to
the public App Store. Build, submission and Apple readback results follow below.

### Build 30 verified release record

- EAS store build `d0c59fb1-064a-4796-a39a-d20602deaa53` finished at
  `2026-09-18T05:53:30Z` (15:53 Sydney), version **0.2.1 (30)**, distribution
  **STORE**, production profile/environment/channel, source `550e425`.
- Packaging commit `fb5985293420b7208142370d60c2d4c272b12805` preserves the generated
  build-number increment and these steps via the GitHub plugin. Its
  [Family sharing CI](https://github.com/github4me/my-little-days/actions/runs/35312336039)
  passed both mobile/browser and disposable API/SQL jobs. The tested runtime code
  is unchanged from preview 29; this commit changes app.json and documentation only.
- Submission [`ffc65bc8-7c7c-4497-a833-c64916cf3759`](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/ffc65bc8-7c7c-4497-a833-c64916cf3759)
  was scheduled at `2026-09-18T05:54:25Z` and verified **FINISHED** at approximately
  `05:57:56Z`, targeting existing App Store Connect app `6809826484` and the exact
  store build above. Existing EAS-held Apple credentials were reused.
- Apple readback at approximately `05:58 UTC` confirmed build **30** is **VALID**
  and **IN_BETA_TESTING** internally. External state is
  **READY_FOR_BETA_SUBMISSION**: upload and processing are complete, but this build
  has not been submitted for external beta review. Earlier builds were not expired
  or cancelled, and no tester groups were created or changed.
- Internal testers can check **TestFlight → My Little Days → 0.2.1 (30)**.
  For external testers, use the existing intended group in App Store Connect,
  select build 30 and complete the beta-review submission with the approved
  reviewer/contact and login information. Do not confuse internal availability
  with external approval or publish an App Store release for this step.
- Installation on a physical iPhone and real-user acceptance remain unverified.
  Install over the existing app without uninstalling or clearing records.
  No Azure/API/SQL deployment, credential change or public App Store release occurred.

## 31. Planned Apple Watch support prerequisites

Status: source implementation added on 18 September 2026; nothing below has been
provisioned or released. See section 32 and the implementation guide for exact
settings and verification. See [Apple Watch implementation plan](APPLE-WATCH-PLAN.md) for scope,
dependencies, acceptance tests and rollback requirements. Existing iPhone build 30
does not acquire Watch support from this document.

1. **Scope and devices:** the user confirmed baby milk feeds, not pumping, and
   notifications for other members' milk-feed, nappy and sleep entries only.
   Record the actual Watch model/watchOS, paired iPhone/iOS and Mac/Xcode versions.
   Choose deployment targets after checking those devices and the supported build
   toolchain; do not assume any particular Watch model is supported yet.
2. **Native build proof:** implement the empty companion Watch target and repeatable
   Expo config plugin first. On the Mac, validate pairing and basic message delivery.
   In EAS, prove clean prebuild, target embedding and signing with the existing
   iPhone bundle `com.littledays.babylog`. A proposed companion identifier is
   `com.littledays.babylog.watchkitapp`; verify it and register the required target
   identifiers/profiles only during approved implementation. Do not rename the
   existing app or create a separate App Store product by default.
3. **Apple push credentials:** in Apple Developer Certificates, Identifiers &
   Profiles, verify the iPhone App ID's Push Notifications capability and the
   appropriate APNs entitlement in the signed app. In Expo/EAS iOS credentials,
   inspect and reuse a valid APNs key where possible; create one only if missing.
   APNs keys are not the same as App Store Connect submission keys. Do not rotate
   existing signing credentials merely to add notifications. Follow
   [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/).
4. **Expo delivery security:** use existing project
   `a5210f78-8729-46d4-82a4-7d1d40d30ac6`. Verify project-scoped token registration
   and configure push access-token protection for the server sender. Store any
   sender credential only in protected server configuration, never in an
   `EXPO_PUBLIC_*` value, source control, screenshots or mobile bundles. Recheck
   preview/production app identity and notification routing to avoid duplicates.
   See [Expo sending/security setup](https://docs.expo.dev/push-notifications/sending-notifications/).
5. **Azure and GitHub:** add notification configuration with registration, event
   generation and delivery disabled initially. Deploy reviewed additive DbUp
   migrations before the compatible API through the existing database/API flow.
   Check new grants/index verification, recovery gates and queue metrics. Confirm
   the existing App Service can host the background sender reliably. Do not
   re-enable the paused free-only Bicep workflow or change SQL Basic for this work.
   No new Entra registration or extra Azure queue service is planned for the
   companion MVP. Exact new setting names/values must be documented when implemented.
6. **Install and grant consent:** build a new signed iPhone+Watch application;
   JavaScript preview/OTA alone cannot add a native Watch target. Install over the
   current app without deleting records. Enable the new per-device family-entry
   notification preference and grant the iOS notification permission. In the
   iPhone Watch app, check My Watch → Notifications and the app's mirroring/custom
   settings. Label availability varies with installed OS/app configuration.
7. **Test with isolated accounts:** use two consenting disposable family accounts,
   paired devices and real Watch hardware. Enable registration, event generation
   and delivery gates only for that acceptance cohort, keeping general production
   delivery disabled. Confirm another member's committed
   entry alerts the recipient, not the creator; imports, retries and opt-out do not.
   Test locked/unlocked phone routing, Focus, offline commands, app termination,
   account switching and removal. Never test deletion/removal against a real
   family's data. Apple chooses whether a forwarded alert appears on iPhone or
   Watch; do not expect both. See
   [Apple routing rules](https://developer.apple.com/documentation/watchos-apps/taking-advantage-of-notification-forwarding).
8. **TestFlight rollout:** submit the exact new store build, verify Apple processing
   and tester availability separately, then install the Watch companion from the
   paired iPhone's TestFlight app/build details when available. Start with the
   intended internal testers; external testing may require beta review. After
   acceptance, extend notification availability beyond the isolated cohort only
   to intended users who explicitly opt in. Record source,
   migration/API revisions, EAS build/submission IDs and physical-device results.
   Keep a compatible rollback build and documented feature-off/queue-recovery steps.

## 32. Apple Watch implementation: manual release checklist

The step-by-step operator guide is [Apple Watch implementation and rollout](APPLE-WATCH-IMPLEMENTATION.md).
It records exact bundle IDs, Azure settings, Apple/Expo credentials, database/API
ordering, timer-duplicate review, notification cohort, device acceptance and rollback.
Use that guide as the detailed continuation of section 31.

1. Prove native compilation/embedding/signing using EAS cloud builders or a Mac,
   then verify on paired hardware. A personal Mac is not required for EAS Build.
   Windows checks and an iOS JavaScript export are not a watchOS build.
2. Review/publish source and pass CI; run the existing **Deploy family API and database**
   workflow for migration 0006 then compatible API, with feature gates disabled.
3. Preserve SQL Basic and the current production resources. Do not re-enable the
   paused free-only Bicep flow or alter existing Entra registrations for this feature.
4. Configure server-only Expo sender credentials and persistent token-encryption key.
   Add explicit disposable customer IDs with `Push__AllowAllUsers=false` before
   enabling any notification gate. Review old active timers before enabling the
   separately gated single-timer guard required by family Watch recording.
5. Build a new signed iPhone + `LittleDaysWatch` binary, install over the existing app,
   opt in on the phone and verify actual notification routing/sync on paired hardware.
6. Only after acceptance, approve the intended cohort expansion/TestFlight submission.
   Record the exact build, source, schema and API revisions; no release was made in
   this implementation step. Never report a provider receipt as confirmed user delivery.

### 32.1 First EAS Watch build attempt — Apple signing setup needed

On 18 September 2026, the user authorized the EAS cloud build, not Azure deployment
or TestFlight submission. EAS CLI 24.6.0 resolved production/store/channel settings,
the five public production variables matched the approved values, account-level
overrides were absent, and the Watch target was detected.

- EAS registered Apple bundle identifier `com.littledays.babylog.watchkitapp`.
  The existing iPhone credentials were found; the new Watch provisioning profile
  was missing. Noninteractive credential setup stopped **before a cloud build was
  queued**. No build ID or native compilation result exists for this attempt.
- Interactive setup found the Apple session expired and requested a password.
  The prompt was cancelled; do not put Apple passwords or verification codes in
  chat, scripts or build artifacts.
- To complete this one-time step, open a terminal in the repository and run:

  ```powershell
  npx --yes eas-cli@24.6.0 credentials:configure-build --platform ios --profile production
  ```

  Sign in to the existing Apple Developer account privately and complete Apple's
  verification. Reuse the existing distribution certificate; create the missing
  App Store provisioning profile for `LittleDaysWatch` on the same Apple team.
  Do not revoke or replace the working iPhone signing credentials. Once setup
  completes, retry the production EAS build; submission remains separate.

- Source is still uncommitted Watch work on base `44b351d99057ab64bc19bb6f13bba3c4a1ecf05d`,
  not an already-published release SHA. A minimal 167-file app-source package was
  frozen in `work/watch-store-build31` and compared byte-for-byte with the inspected
  clean archive. It excludes server code, local work, credentials and generated
  exports. Version/build remain 0.2.1/30 before EAS's build-number increment.
- When using that isolated directory, set **both** `EAS_NO_VCS=1` and
  `EAS_PROJECT_ROOT` to its absolute path. Without the latter, the no-VCS client can
  still discover the parent Git root. The first archive inspection detected that
  mismatch; the corrected archive was verified. No archive was uploaded or build
  started while credential setup was blocked.

### 32.2 EAS Watch build 31 queued

After the user completed Apple login, EAS confirmed both active App Store profiles:
phone `Z6BA8UVQM6` and Watch `8MHYYTJZ6Q`, using existing distribution certificate
serial `58D2164224C284130E166C60EAEDA733` on team `A9974KXQ4G`. No certificate was revoked.

- Build [`24af9879-54a8-4044-998a-5ce4197536b2`](https://expo.dev/accounts/expo4chao/projects/little-days/builds/24af9879-54a8-4044-998a-5ce4197536b2)
  was accepted at **2026-09-18 10:41:06 UTC** as **0.2.1 (31)**, profile/environment/
  channel `production`, distribution `STORE`, existing bundle `com.littledays.babylog`.
- The frozen source package from section 32.1 was uploaded with the embedded Watch
  target and disabled OTA. EAS incremented the isolated package's build number
  30 → 31; the repository app.json was aligned afterward. Source remains local
  uncommitted implementation, not a published release commit.
- Fingerprint: `3293f79d8aa3d8e254466df60681047c2995e374`.
- Initial status was `NEW`; native build success and physical-device acceptance are
  separate checks. **No TestFlight submission, Azure deployment or feature-gate
  enablement was requested or performed by this build.**

### Build 31 completed — native iPhone and Watch archive verified

EAS reported build `24af9879-54a8-4044-998a-5ce4197536b2` **FINISHED** at
**2026-09-18 10:46:18 UTC** (20:46 Sydney). Cloud logs confirm the Watch executable
linked, `LittleDaysWatch.app` was signed/created, and the native phone Watch bridge
compiled and packaged. This replaces the previous native-compilation uncertainty.

The downloaded final IPA was inspected locally: it contains
`Payload/MyLittleDays.app/Watch/LittleDaysWatch.app/`, its executable, Info.plist
and embedded provisioning profile. This is a combined store-signed build, not
an OTA or simulator artifact. No TestFlight submission has occurred. Installation,
real WatchConnectivity behaviour and APNs notification delivery still require
paired-device acceptance; family Watch recording also requires the separately
deployed/gated compatible API and database migration.

Both compiled Info.plists report version **0.2.1**, build **31**. Phone minimum OS
is 16.4; Watch minimum OS is 9.4 with companion ID `com.littledays.babylog` and
`WKApplication=true`. IPA SHA-256:
`A1A80B1549271B78B65DED93C60CE4289C25AE487A784F75A7FE881D7E200A81`.

## Watch backend release — 18 September 2026

The backend-only release is recorded in [Watch backend deployment](APPLE-WATCH-BACKEND-DEPLOYMENT.md), including exact commit/workflow, migration verification, timer-guard activation and remaining notification setup. Use that record for current rollout status; the earlier build-only entries are historical checkpoints. This deployment does not submit the mobile build to TestFlight or enable push delivery.

## Watch TestFlight build 31 — 18 September 2026

The user subsequently approved the next step: submit the existing combined iPhone/Watch build, not create another build or publish an App Store release.

- Exact EAS build: `24af9879-54a8-4044-998a-5ce4197536b2`, **0.2.1 (31)**, production/STORE, `com.littledays.babylog` with embedded `com.littledays.babylog.watchkitapp`.
- Preflight: build FINISHED; no existing submission for build 31 and no build 31 in Apple's TestFlight list. Existing build 30 was valid and in beta testing internally/externally. No earlier builds were expired or cancelled.
- Submission: [`a55adbe9-5ce7-4656-9eb9-17a0c5bd21d4`](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/a55adbe9-5ce7-4656-9eb9-17a0c5bd21d4), scheduled **11:07:51 UTC** (21:07 Sydney), targeting existing App Store Connect app `6809826484` with the existing EAS-held Apple API key.
- Command: `npx --yes eas-cli@24.6.0 submit --platform ios --profile production --id 24af9879-54a8-4044-998a-5ce4197536b2 --non-interactive --no-auto-testflight-setup --no-wait`. Do not use `--latest`, resubmit while processing, add the plan-restricted changelog flag or create new tester groups.
- Native source remains the frozen, previously verified local snapshot described in section 32.2; the backend was separately committed/deployed as `cd369de`. Do not mislabel the current backend commit as the native build's source revision.

### Install and verify on paired devices

1. Once Apple marks this build available to your tester, open **TestFlight → My Little Days**, select **0.2.1 (31)** and update over the installed iPhone app. Do not uninstall or clear records.
2. In TestFlight's app page, open **Information → App Details**. If the embedded Watch app is compatible, use its install/update button. The generated build requires iOS 16.4+ and watchOS 9.4+. See [Apple's TestFlight Watch installation instructions](https://testflight.apple.com/#installation).
3. Open Little Days on the paired iPhone, sign in if needed and refresh the family. Keep the phone app open for the first Watch connection; confirm the expected family/baby before entering data.
4. Open Little Days on Watch. At the next real care event, verify milk-feed, nappy and sleep recording appears once on the phone and synchronizes. A Watch-local or phone-received status is not yet SQL confirmation. Do not fabricate records in a real family just to test.
5. Verify timer controls respond immediately, reconnect does not duplicate a saved entry, and the family guard prevents competing live timers. The under-one-minute live-sleep cancellation rule remains; manual backfills are separate.
6. Family-entry push delivery is still disabled pending protected Expo credentials and acceptance-account configuration. Missing alerts are expected in this recording-only rollout; do not change Azure flags just to dismiss that state.
7. For external testers, check **App Store Connect → My Little Days → TestFlight → build 31** and the existing intended group. If Apple requires beta review, complete the approved beta-review information there; upload success alone is not external availability. Do not publish a public App Store release.

### Submission blocked — diagnostic handoff

The submission ended **ERRORED at 11:09:01 UTC**. Both EAS CLI 24.6.0 and 24.7.0 returned no error detail and an empty submission `logFiles` array. Apple readback afterward contained no build 31. The cause is therefore **not yet diagnosed**; native-build success must not be described as successful TestFlight upload.

The exact submission page was opened in the in-app browser, but it redirects to Expo sign-in. Next: the account owner signs in there, then inspect the failed submission's error/logs. Do not share passwords or tokens in chat. Do not blindly resubmit, regenerate profiles, modify the Watch target or increment the build number before identifying the failure. If Expo identifies a transient service failure, retry the same submission; if Apple identifies a binary issue, fix and verify that specific issue before a new build.

No tester groups, Apple app metadata, older builds, Azure configuration or production data were changed by this submission attempt. Physical-device installation and Watch behaviour remain unverified.

## Watch icon rejection and replacement build 32 — 18 September 2026

The user supplied the failed submission logs: Apple rejected the embedded Watch icon with **90396** and **90717** because it contained an alpha channel. Upload IDs were `1264d12f-0b69-4c98-9c92-e1e84b43ef3e` (build) and `4a63ef42-355f-47db-9b2e-30cbb15ffa7f` (IPA). The bytes uploaded successfully, but Apple validation failed. This was not a provisioning-profile or API/database failure.

The Watch config plugin had copied `assets/icon.png` unchanged. That source is 1024px RGBA with transparent rounded corners. The fix uses the already locked Jimp encoder, now a declared build dependency, to composite onto the artwork's existing `#C9E6FA` background and encode PNG colour type **2 (RGB)**. Source artwork is unchanged. The regression failed on the previous output (colour type 6) and passes on the new output, checking all pixels opaque, original opaque pixels preserved, dimensions and deterministic regeneration. The real-CNG test also checks the generated icon's PNG colour type.

- `npm run verify` passed; `npm ci --ignore-scripts --dry-run` confirmed package/lockfile agreement. Local Xcode compilation is unavailable on Windows; EAS supplies native compilation/signing.
- A fresh 167-file stage at `work/watch-store-build32` was compared byte-for-byte with the inspected EAS archive. Before EAS's version bump, only the plugin, its two tests and package/lock metadata differ from the frozen build-31 source. No private work, generated exports, credentials, server code or IPA were uploaded.
- Production public API/tenant/client/scope/demo values were read back; no account overrides exist. OTA remains disabled. Both existing signing profiles were reused without capability updates.
- Replacement **0.2.1 (32)**: [EAS build `936725bc-5564-4181-bd42-db5aa490a276`](https://expo.dev/accounts/expo4chao/projects/little-days/builds/936725bc-5564-4181-bd42-db5aa490a276), production/STORE. EAS incremented 31 → 32; root app.json was aligned. Do not retry the rejected build 31.

### Build 32 compiled and submitted

- EAS finished native compilation/signing at **11:24:39 UTC**. The final IPA contains both phone and Watch bundles at **0.2.1 (32)**, with iOS 16.4+ and watchOS 9.4+ respectively. Its SHA-256 is `6A8BCBA36D41EFDF5F288F5A7A7C172ACB3BBA7CEA71C6A3969BF20190D577B3`.
- Xcode compiled the Watch icon into `Assets.car`; there are no standalone Watch PNGs in the IPA. Direct PNG-channel inspection of the compiled asset is therefore unavailable on this Windows host. The generated source PNG passes RGB/no-alpha tests; final Apple validation is the release gate, not an inferred pass from archive success.
- The previously local native implementation and icon fix were committed/pushed through the GitHub plugin as **`502a18f267b98d871ceea7b4ca311096b2c51e8a`**. All published source files matched local Git hashes; runtime/build sources matched the frozen build-32 stage byte-for-byte. Unrelated local infrastructure, screenshots and private work were excluded.
- Submitted the exact replacement build once through the production profile with `--no-auto-testflight-setup`: [submission `17fec122-eea6-47bf-b0c3-44be9648db0a`](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/17fec122-eea6-47bf-b0c3-44be9648db0a). Apple processing/availability must be checked separately.
- [Family sharing CI run `35339667995`](https://github.com/github4me/my-little-days/actions/runs/35339667995) passed for `502a18f`: TypeScript/browser checks and API/real-SQL integration both succeeded. This CI run does not deploy Azure or enable push delivery.
- At the **11:34 UTC** checkpoint, EAS submission remained `IN_PROGRESS`, with no error returned, and Apple's TestFlight build list did not yet include 32. Do not call this accepted, installable or failed, and do not create a duplicate submission while it is processing. Check the submission link above and **App Store Connect → My Little Days → TestFlight → iOS**. When build 32 appears and is valid, follow the paired-device checklist above using 32. External beta review/group availability is separate from upload acceptance.

Release lesson: the Expo image source may legitimately contain transparency, but the Watch asset-catalog icon must be generated with the required opaque encoding. Keep this conversion in the config plugin because clean EAS prebuild regenerates native files. Verify dimensions, RGB encoding and preserved artwork before uploading; do not treat successful native compilation as Apple validation. Reuse existing signing credentials for an artwork-encoding fix.

No additional Azure/SQL deployment, new profiles, tester-group changes or public App Store release is required. Recording-only device acceptance follows the build-31 checklist above using build **32**; notifications remain disabled.

## Watch milk-amount refinement — source verification and next device check

This change is not part of build 32: the unmarked four-button volume grid is replaced
with one Crown-operated wheel, and a bottle timer preserves its selected starting
volume as a Watch-local suggestion for completion. It does not change API/SQL data
contracts or add consumed volume before confirmation.

1. On a Mac/Swift-equipped machine, run `swift test --package-path watch`. Windows
   checks of the config plugin and phone protocol do not replace these Swift tests
   or a SwiftUI/native build. The current editing host has no Swift/Xcode toolchain.
2. When release is requested, freeze the changed source and use the existing
   production EAS build/profile/credential procedure. This Swift change needs a
   **new combined iPhone/Watch native build**, not Expo preview/OTA. Verify actual
   production configuration and use the returned exact build ID for submission;
   do not reuse build 32 or regenerate provisioning profiles for this UI change.
3. Once Apple accepts that new build, update through **TestFlight → My Little Days**
   and install/update its companion through **Information → App Details**. Do not
   uninstall the app or clear real family records.
4. At the next real bottle feed, select the intended starting volume (for example
   150 mL) and start the timer on Watch. Open **Finish milk**: the wheel should
   select 150, not 0. Adjust to what was actually consumed and use **Confirm & finish**.
   Check the correct final volume arrives once on iPhone. Turning the wheel or
   backing out must not finish the feed or save consumed volume.
5. Check the selection survives a Watch app restart and phone snapshot refresh.
   In a separate fixture/test workspace, check zero and maximum input, old timer
   fallback, account/family switching, no-volume breastfeeding and offline replay.
   Old timers created by build 32 did not retain the starting selection, so a
   missing suggestion cannot be reconstructed and falls back to 120 mL.
6. Verify small/large Watch sizes, English/Chinese, larger text and VoiceOver:
   selected value and units are legible, Crown changes the current selection,
   confirmation remains reachable, and incoming updates do not reset an edited value.

## Watch care reminders and family-update activation — 18 September 2026

**Scope confirmed by the user:** family alerts cover other members' **additions and
edits to milk feeds, nappies and sleep only**. No growth, milestone, daily-care or
play-entry alerts. Each phone opts in independently; a user's own actions do not
notify any of that user's devices. Care reminders are a separate existing feature:
configure them on iPhone, receive them on Watch, with no Watch editing controls.

### Current state — do not mistake implementation for activation

The read-only check during this task found `Push__RegistrationEnabled`,
`Push__EventCreationEnabled`, `Push__DeliveryEnabled` and `Push__AllowAllUsers` all
`false` on `little-days-api-522fpstfbtds2`. No `Push__ProjectId`, token-encryption
key, sending access token or allowed customer IDs were configured. No Azure values,
Expo credentials, real family records or device subscriptions were changed here.
The backend update and phone/Watch help are local source changes, not a deployed
release. Migration 0006 already supplies the needed tables; no new migration is
needed for this update. Retain the current Basic database and timer setting.

### A. Enable existing care reminders on the paired Watch

1. On iPhone, open **小日子 → 我的 → 照护提醒** (**Little Days → More → Care reminders**).
   Save the desired reminder. For shared reminders, also select **启用本机通知 /
   Enable on this phone** on each receiving phone. Saving a shared rule alone does
   not grant another phone notification permission.
2. In **iPhone Settings → Notifications → My Little Days**, allow notifications.
   Choose the desired display and sound settings. Keep an intentionally silent
   reminder silent; the app must not bypass it to force a Watch alert.
3. Open the iPhone **Watch app → My Watch → Notifications**. Find My Little Days;
   select **Mirror my iPhone**, or enable its switch under **Mirror iPhone Alerts
   From**, as offered by the installed OS. Do not add a duplicate reminder on Watch.
4. For an alert check, wear/unlock the Watch and lock the paired iPhone. Keep devices
   connected. If testing without Focus, turn it off temporarily and restore it after
   the check. With iPhone unlocked, the notification normally appears on iPhone
   instead; this is [Apple's routing behaviour](https://support.apple.com/en-au/108274),
   not evidence that Watch delivery failed. Muting, Focus and system policy still apply.
5. Test with a harmless short-lived reminder and cancel that specific test reminder
   afterward. Confirm cancellation/rescheduling reaches the phone scheduler. Do not
   uninstall either app, reset pairing or clear family data to test notifications.

### B. Configure the protected server sender before opening rollout gates

1. Use **Expo → expo4chao → little-days → project settings → Push notifications**
   (dashboard wording may vary). Confirm project ID
   `a5210f78-8729-46d4-82a4-7d1d40d30ac6`. Verify existing iOS APNs credentials for
   `com.littledays.babylog` through EAS credentials; reuse valid credentials rather
   than regenerating certificates/profiles for this change.
2. Enable Expo enhanced push security and create/configure an appropriate dedicated
   sending access token, following [Expo's sending documentation](https://docs.expo.dev/push-notifications/sending-notifications/).
   Keep it in the approved secret store. This is the server's access token, **not**
   a device's `ExpoPushToken[...]`. Do not reuse a developer login token implicitly,
   paste secrets into chat, or put them in `EXPO_PUBLIC_*`, source, artifacts or logs.
3. In Azure's infrastructure tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, select
   subscription `4768a858-f23f-4a39-bb64-eabc9c142627` → **App Services →
   little-days-api-522fpstfbtds2 → Settings → Environment variables → App settings**.
   Resource group is `my-little-days-pilot-rg`; the name is legacy, the data is production.
4. While all three operational push gates remain false, configure:

   | App setting                                             | Value                                                                    |
   | ------------------------------------------------------- | ------------------------------------------------------------------------ |
   | `Push__ProjectId`                                       | `a5210f78-8729-46d4-82a4-7d1d40d30ac6`                                   |
   | `Push__Environment`                                     | `production`                                                             |
   | `Push__TokenEncryptionKey`                              | Persistent, securely generated base64 encoding of 32 random bytes        |
   | `Push__AccessToken`                                     | Protected sending access token from step 2                               |
   | `Push__AllowAllUsers`                                   | `false` until broad rollout is explicitly approved                       |
   | `Push__AllowedUserIds__0`, `Push__AllowedUserIds__1`, … | Approved customer-account object IDs for initial sender/recipient cohort |

   Customer IDs are user Object IDs in customer tenant
   `deab2578-7cd3-4152-b5db-f430d6b638f8`, obtainable by the authorized operator in
   **Microsoft Entra ID → Users → chosen customer → Object ID**. Do not use the
   mobile/API app-registration client IDs, service-principal IDs or Azure admin IDs.
   Preserve the encryption key across restarts/replicas; replacement requires a
   deliberate token re-registration/rotation plan.

5. Save/apply, allow the App Service restart to settle, and verify setting **presence**
   without printing secret values. Confirm health and authenticated readiness. Missing
   secrets or an empty cohort must not be bypassed by switching on the flags anyway.

### C. Deploy, opt in and validate

**29 September 2026 status:** Family entry notifications are disabled in the
client and their More entry is hidden. A launched/foregrounded updated client
attempts to revoke any prior device registration, retaining a durable retry if
offline. The following rollout steps are historical and must not be executed
until a separately reviewed client re-enable and live service configuration
check. Existing older builds and already sent/in-flight alerts are not changed
by a client-only release.

1. Freeze reviewed source and publish through the GitHub plugin. Run **GitHub →
   Actions → Deploy family API and database** for the selected release branch.
   Require tests, DbUp no-op/checksum/catalog verification and API deployment to pass.
   This notification change must not resize SQL, change firewall rules or re-enable
   the paused legacy infrastructure workflow.
2. With credentials and the approved cohort configured, enable
   `Push__RegistrationEnabled=true`, then `Push__EventCreationEnabled=true`, and
   finally `Push__DeliveryEnabled=true`. Verify availability after each settings
   restart. Broad rollout, if approved, separately sets `Push__AllowAllUsers=true`;
   that permits registration but does not subscribe anyone automatically.
3. Build a **new combined native iPhone/Watch build** with the production Expo
   environment for the updated Watch UI/help; submit the exact finished store build
   to TestFlight. Verify Apple processing before telling testers to update. Do not
   reuse rejected build 31, assume an OTA updates Watch, or uninstall the existing app.
4. Each receiving phone: **Little Days → More → Family entry notifications** → enable
   notifications and desired **Milk feeds / Nappies / Sleep** categories; grant iOS
   permission. These controls require a verified full-family context. Retry any
   pending registration after connectivity is restored; an unresolved request is not
   confirmation that delivery is enabled. Apply the Watch mirroring steps in A.
5. In an agreed disposable family/test workspace, member A adds and then edits one
   record of each category. Member B receives a generic **Family records updated**
   alert; A's own devices do not. If A edits a record originally written by B, B may
   receive it: exclusion is based on who made the latest change, not original authorship.
6. Check unchanged saves and replay do not create extra events; record removal cancels
   pending alerts; changed category obeys B's current selections. Rapid changes before
   delivery may coalesce to the latest record state. Already sent/in-flight provider
   requests cannot be recalled, and provider delivery is not an exactly-once guarantee.
7. Check live sleep cancellation before one minute, long-running feed/sleep completion,
   offline replay, opt-out, logout, removal from family, both languages and Focus.
   Historical **new** entries retain summary batching; updates are processed without
   that backfill delay. Background polling/network/Apple routing can still delay alerts.
8. To stop delivery, set `Push__DeliveryEnabled=false`; disable the other operational
   gates if needed. Keep encrypted bindings, the stable key and additive schema. Do
   not truncate queues or receipts. Record deployed SHA, build/submission IDs and real
   paired-device results separately; local tests are not proof of live APNs delivery.

## Watch milk and notification follow-up: TestFlight build 33 — 18 September 2026

The user authorized commit, push, review and TestFlight submission. Reviewed runtime
and API source was committed/pushed through the GitHub plugin as
`8edfaac08036cea57586fca2ba26e5f82bb97762` on `feature/family-invitations`. The commit
contains the Watch milk selector/default fix, phone/Watch notification help, backend
edit-event handling, tests and only the relevant new runbook sections. Unrelated
infrastructure drafts, screenshots and earlier uncommitted documentation were preserved.

- [CI run 35343601963](https://github.com/github4me/my-little-days/actions/runs/35343601963)
  passed both **TypeScript and browser** and **API and SQL integration** jobs.
  Local `npm run verify`, 252 API tests, four Watch-plugin tests and 12 phone/Watch
  protocol/storage tests also passed. The optional real CNG check explicitly skipped
  on Windows; Swift protocol tests need a Swift toolchain. Neither is claimed as passed.
- Read-back production environment contains the approved HTTPS API URL, customer
  tenant/mobile client/API scope and demo `0`; account-level overrides are absent.
  Profile/channel/environment remain production, distribution STORE, OTA disabled.
- Fresh stage `work/watch-store-build33` contains 167 runtime/build-source files,
  compared byte-for-byte with `work/watch33-clean-archive`. It excludes private work,
  server code, credentials, generated exports and unrelated docs. No-VCS packaging
  means EAS's `gitCommitHash` is null; the reviewed source mapping is recorded here.
- EAS reused the existing phone and Watch profiles/certificate without capability
  changes, incremented build number 32 → 33, and queued **0.2.1 (33)** at
  **12:16:02 UTC**: [build b1c9a9d8-9e3f-4e9f-af83-f518ffa1d3ec](https://expo.dev/accounts/expo4chao/projects/little-days/builds/b1c9a9d8-9e3f-4e9f-af83-f518ffa1d3ec).
  Root app.json was aligned with the generated build number. Aside from this
  version increment, staged app sources match the reviewed commit.
- Fresh Apple readback confirms the previous build 32 is VALID and IN_BETA_TESTING
  internally and externally. It was not re-submitted or expired.
- EAS finished native compilation/signing at **12:21:36 UTC**. Final IPA SHA-256:
  `3B45CCA44E4AF5620E74732DF40FD9EA2278DD99C8B443D5E8770711FEE5FF66`.
  Binary-plist inspection confirms both bundled executables are **0.2.1 (33)**,
  the embedded Watch targets the correct phone identifier, minimum OS versions are
  iOS 16.4/watchOS 9.4, signed profiles are non-debug, the phone profile permits
  production APNs, and `EXUpdatesEnabled=false`. Watch alerts mirror the phone;
  no independent Watch APNs registration was added.
- Submitted this exact store build once with `--no-auto-testflight-setup`:
  [submission 31f9012f-642a-496e-b4df-9fdb1535a84e](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/31f9012f-642a-496e-b4df-9fdb1535a84e).
  EAS submission finished successfully at **12:26:26 UTC**. Apple readback shows
  **VALID**, internal **IN_BETA_TESTING** on final readback, external
  **READY_FOR_BETA_SUBMISSION**, uploaded at **12:24:39 UTC**. This is successful
  upload/processing, not a claim that every tester has access. No tester groups
  were created/modified and no public App Store release was requested.

No Azure/API/SQL deployment or push activation is included in this TestFlight
release. Family remote alerts remain disabled pending protected server credentials
and approved rollout scope; care reminders use the existing phone scheduler and
Apple mirroring. After Apple processing, install over the existing app and check
the 150 mL start/finish selection, Crown adjustment and notification instructions
on paired hardware. Physical-device results remain a separate acceptance step.

If build 33 is not offered in a tester's TestFlight app:

1. Open **App Store Connect → My Little Days (6809826484) → TestFlight → iOS →
   0.2.1 (33)** and verify processing remains VALID and export-compliance information
   is complete. Do not submit another copy of the same build.
2. Select the intended **existing internal testing group** and add build 33 using
   its Builds/add-build control. Confirm that group's testers can see the build.
   Do not create a new group or add unintended recipients.
3. For external testers, select the intended existing external group and build 33,
   complete the already-approved Beta App Review contact/login information if
   requested, and submit for beta review. Wait for approval/availability before
   reporting external access; no public App Store release is needed.
4. Update in TestFlight over the existing installation, then update the companion
   on the paired Watch. Never uninstall/clear records merely to reveal a new build.

## Today Home Screen widget: signing and validation — 18 September 2026

Design/data contract: [iOS Today widget](IOS-TODAY-WIDGET.md). This is a native
extension: OTA cannot add it. It needs no Azure, SQL, Entra or push-delivery changes.
The widget works without a paired Watch and never accesses the API itself.

### Apple configuration (new target and App Group)

Use Apple Developer team **A9974KXQ4G**, not an Azure tenant. These identifiers are
public configuration, not credentials:

| Item                              | Exact value                                               |
| --------------------------------- | --------------------------------------------------------- |
| Existing phone App ID             | `com.littledays.babylog`                                  |
| Existing Watch App ID (unchanged) | `com.littledays.babylog.watchkitapp`                      |
| New widget App ID / Xcode target  | `com.littledays.babylog.widget` / `LittleDaysTodayWidget` |
| Shared App Group                  | `group.com.littledays.babylog.widgets`                    |
| Widget destination                | `mylittledays://today`                                    |

If EAS cannot configure the new capabilities/profile unattended:

1. Open **Apple Developer → Certificates, Identifiers & Profiles → Identifiers**,
   select **App Groups**, then **+**. Register the exact group above with description
   `Little Days Widgets`. If it already exists in this team, reuse it.
2. Under **Identifiers → App IDs**, open the existing phone identifier. Enable
   **App Groups → Configure**, select the group above, and save. Preserve Push
   Notifications and all other existing capabilities.
3. Register an explicit **App ID → App** for `com.littledays.babylog.widget`,
   description `Little Days Today Widget`. Enable App Groups and associate the same
   group. Do not add independent push or sign-in capabilities to this extension.
4. In a local terminal at this repository, run
   `npx eas-cli@24.6.0 credentials -p ios`, choose **production**. Reuse the existing
   distribution certificate; update the phone provisioning profile to include its
   App Group, and generate an App Store provisioning profile for
   **LittleDaysTodayWidget**. Leave the Watch profile unchanged. Complete Apple
   login/2FA privately in the CLI; never paste a password or private key into chat.
5. Expected result: EAS lists **three targets**, with ready App Store credentials.
   Both phone and widget profiles must include the exact shared App Group; a green
   old phone profile without that entitlement is not sufficient.
6. Recheck the resolved production environment, demo `0`, distribution STORE and
   OTA disabled. Build the reviewed source with `eas build --platform ios --profile
production --non-interactive --freeze-credentials --no-wait`. Do not substitute
   an internal/ad-hoc preview IPA for a store build.
7. Inspect the finished IPA: embedded `PlugIns/LittleDaysTodayWidget.appex`, widget
   extension-point `com.apple.widgetkit-extension`, matching phone/Watch/widget
   versions, both required App Group entitlements and OTA disabled. The cloud
   post-install hook runs the Swift snapshot boundary tests before compilation.
8. Submit only that exact EAS build ID using `eas submit --platform ios --profile
production --id <ID> --non-interactive --no-auto-testflight-setup --no-wait`.
   Confirm Apple **VALID**, then the intended tester group's availability. Do not
   duplicate submissions while Apple processing is pending.

### Adding and checking the widget on a device

1. Update the existing app through TestFlight, then open it once so authorized
   local statistics can populate the widget snapshot. Do not uninstall or reset.
2. Long-press an empty area on the Home Screen → **Edit → Add Widget** (or **+**, by
   iOS version) → search **My Little Days / 小日子** → **Today's care / 今日照护**.
3. Select small or medium → **Add Widget → Done**. Tap anywhere on it; Today opens.
   A record-editor sheet already open is retained so its draft is not discarded.
4. Check known-empty totals `0`, record/edit milk and nappies, and start/finish
   sleep. Compare with Today at the snapshot's update time. Sleep includes an
   ongoing timer only through that time; this is not a Live Activity.
5. Check Chinese/English, light/dark/tinted modes, large text, VoiceOver and iPad.
   Native visual checks require Apple hardware/Simulator, not a browser export.
6. After midnight or changing time zones, old totals must not appear as Today;
   open the app to recompute. Offline snapshots expire on their access lease.
   Family changes appear only after the phone receives them; iOS controls widget
   refresh timing. The update timestamp describes the local snapshot, not proof
   that every family device has synchronized.
7. Logout, membership loss and workspace switches request cache removal/reload.
   Test lifecycle scenarios only with disposable test identities/data. iOS may
   retain an already-rendered widget briefly; this feature cannot retract photos,
   screenshots, or promise instantaneous remote revocation while offline.

### Widget release attempt — 18 September 2026, 12:56 UTC

- Implementation pushed through the GitHub plugin as
  [`cfa0913281e9ec435d9e0b22bfbeae04a2227cfd`](https://github.com/github4me/my-little-days/commit/cfa0913281e9ec435d9e0b22bfbeae04a2227cfd).
  Local `npm run verify`, web export and browser regressions passed. The source
  [CI run 35347244057](https://github.com/github4me/my-little-days/actions/runs/35347244057)
  was still running at this checkpoint; this is not a CI success claim.
- Resolved production environment was rechecked: expected HTTPS API, customer
  tenant/mobile client/API scope, demo `0`, STORE distribution and OTA disabled.
  No account-level environment overrides were present.
- An isolated 180-file stage (`work/widget-store-build34`) was byte-compared with
  the reviewed sources. The directory name is only a planned build label: **no
  build 34 was produced**, and staged/root buildNumber remain 33.
- EAS reached credential preparation with the three expected targets. Existing
  phone/Watch profiles were found, and Watch capabilities needed no changes.
  EAS registered the new Widget App ID, Apple identifier **8GYSC98QT3**, but Apple
  rejected automated `APP_GROUPS=ON` capability configuration. The same session
  reported that capability-identifier association requires cookie (Apple login)
  authentication rather than the available App Store Connect API key.
- Configure the widget at [Apple Developer — Widget App ID](https://developer.apple.com/account/resources/identifiers/bundleId/edit/8GYSC98QT3),
  then follow the phone/App Group/profile steps above. Do not disable capability
  syncing or remove the entitlement as a workaround. Both phone and widget need
  the shared group in their signed profiles before the next frozen build.
- **No cloud build ID, native compile, Swift-test result, IPA, submission or Apple
  processing result exists for this attempt.** The installed/current TestFlight 33
  is unaffected. Once signing is ready, refresh the isolated stage from the exact
  reviewed revision and resume the native build, then submit its exact ID.
- EAS displayed 80% included-build-credit usage and an incident affecting Android
  queues/submissions/workflows. No paid upgrade or quota change was requested.

### Watch summary fixes and signing checkpoint — 19 September 2026 (Sydney)

- Source pushed through the GitHub plugin as [`43c932c`](https://github.com/github4me/my-little-days/commit/43c932c6c38388c81cc19cad12189d7c2d642d74).
  Today and its metrics/update time are grouped, locally saved commands update
  totals immediately without double counting phone echoes, Notifications is a
  sibling of Sync status, and update time is an absolute date/time rather than a
  resetting seconds counter. See [implementation and device checks](APPLE-WATCH-IMPLEMENTATION.md#watch-summary-and-navigation-refinement--19-september-2026).
- Local `npm run verify` passed. [CI 35373991978](https://github.com/github4me/my-little-days/actions/runs/35373991978)
  completed successfully, including 20 compiled Swift protocol/summary tests
  (9 new summary tests), TypeScript/unit/native-packaging/browser regressions and
  API/SQL integration. Linux Foundation tests do not compile/render SwiftUI.
- Rechecked production project variables and absence of account overrides: HTTPS
  API, expected customer tenant/mobile client/scope, demo `0`, STORE distribution,
  OTA disabled. Byte-compared 183 runtime/build files in the isolated
  `work/watch-summary-store-build34` stage against source before the attempt.
- EAS credential preparation again failed enabling `APP_GROUPS=ON` for
  `com.littledays.babylog.widget`, with Apple's invalid capability relationship
  response. Phone/Watch profiles were found; Watch capabilities required no changes.
  **No new EAS build ID, IPA, TestFlight submission or native UI compilation was
  produced.** Root/stage build number remains 33; the stage's name is not a release.
- Read-only browser verification found the intended Apple team **A9974KXQ4G**
  signed in, and Widget App ID **8GYSC98QT3** with **App Groups unchecked**.
  Its existing Chrome configuration tab is retained for handoff. No portal
  settings were changed. Confirmation is requested before enabling the shared
  App Group for phone/Widget and updating their signing configuration. The
  existing certificate and Watch capabilities/profile are to be preserved.
- Resume using the exact App Group and profile procedure above once confirmed.
  Do not bypass capability checks, silently remove the Widget or submit the old
  build as these fixes. Then build, inspect all three signed targets, submit the
  exact new build ID and verify Apple processing/tester availability. Physical
  Watch layout, Dynamic Type, offline recording/reconnection remain outstanding.

### Watch and Widget TestFlight 34 — 19 September 2026 (Sydney)

- The user completed Apple App Group/profile setup. Frozen-credential EAS readback
  found all three App Store targets ready in team **A9974KXQ4G**: phone profile
  **Z6BA8UVQM6**, Watch **8MHYYTJZ6Q**, new Widget **93D24AQDY7**. The existing
  distribution certificate was reused; no Watch capability changes were needed.
- Rechecked the resolved **production** project environment, no account overrides,
  expected HTTPS API/customer tenant/mobile client/API scope and demo `0`.
  Distribution is **STORE**, runtime/app version **0.2.1**, OTA disabled.
- The isolated 183-file source stage was byte-compared with the reviewed
  `43c932c` implementation (repository HEAD `3a96fc4` adds documentation only).
  EAS incremented the staged build number from 33 to **34**; repository app.json
  is aligned to 34. Unrelated working-tree files were excluded from the upload.
- [EAS build 6c33cee6-fc08-4598-a088-0e56f9c0abbe](https://expo.dev/accounts/expo4chao/projects/little-days/builds/6c33cee6-fc08-4598-a088-0e56f9c0abbe)
  completed successfully at **18 September 2026, 22:05 UTC**. Cloud macOS tests:
  **20 Watch protocol/summary tests and 5 Widget snapshot tests passed**; all three
  native targets compiled and archived.
- Downloaded IPA inspection passed: phone, Watch and Widget all identify as
  **0.2.1 (34)** with the expected bundle IDs and App Store provisioning profiles.
  Embedded code-signature entitlement blobs (including both Watch architectures)
  and profiles match the team/application IDs and disable debug access. Both phone
  and Widget contain exactly `group.com.littledays.babylog.widgets`; Widget has
  extension point `com.apple.widgetkit-extension`; Expo.plist keeps OTA disabled.
  This is artifact inspection, not independent cryptographic signature validation
  or physical-device acceptance.
- Submitted the exact build using the production profile and
  `--no-auto-testflight-setup`.
  [Submission 864a97ac-3564-420e-a22c-00a1fbaa4fdb](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/864a97ac-3564-420e-a22c-00a1fbaa4fdb)
  uploaded to existing App Store Connect app **6809826484**. Apple readback shows
  build 34 **VALID**, internal **IN_BETA_TESTING**, external
  **READY_FOR_BETA_SUBMISSION**. External Beta review/distribution has not been
  submitted by this operation; do not describe it as available to external testers.
- Internal testers can update the existing installation via TestFlight, without
  uninstalling. Open the phone app once, then check the updated Watch app and add
  the Today widget using the device steps above. Physical Watch immediate totals,
  offline/reconnection reconciliation, notification navigation, stable timestamps,
  and Widget visual/accessibility checks remain outstanding.
- For external testing, use App Store Connect → My Little Days → TestFlight →
  the intended existing external group → add **0.2.1 (34)**, supply accurate test
  notes/review information if requested, and submit for Beta App Review. Preserve
  the existing tester audience and wait for Apple's approval before claiming
  external availability. No Azure, SQL, Entra or notification settings were changed.

### Supplement care rollout — prepared 19 September 2026, not deployed

The new Daily care category requires the compatible API as well as the app update.
No new Azure/Entra/Apple setting, permission, database migration or recurring cost
is required. The existing environment contains production data.

1. In GitHub → this repository → Actions → existing family API deployment, select
   the approved release branch and reviewed immutable revision using the existing
   release procedure. Deploy the API before releasing the new mobile app. Preserve
   the current SQL Basic target and the disabled infrastructure-apply gates.
2. On the configured family API, using an authorized test account, verify
   `GET /v2/capabilities` returns `careSchemaVersion: 2`. For its own family, verify
   `GET /v2/families/{id}/snapshot` with `X-LittleDays-Care-Schema: 2` returns care
   schema 2. Without that header it must return schema 1, omit supplements from the
   representation only, and use a different ETag. Never log family payloads/tokens
   or modify a real family's records to test compatibility.
3. Use the existing Expo **production**, store-distribution TestFlight procedure
   after verifying its resolved configuration. The current build 34 and disabled
   OTA settings are unchanged by this implementation task. Physical iOS checks:
   VD/Probiotics multi-selection, Other name, local save/restart, family offline
   save and later sync on authorized test devices, and an older app still reading
   its supported record categories. Complete the new checks in `VALIDATION.md`.

Expected result: new clients can share supplements; old clients continue to read
their supported records without seeing supplements. If the API has not yet been
updated, shared supplement controls stay disabled with an explanation. Once
supplements exist, do not revert to an API that rejects that record kind; use a
forward-compatible correction. See `FAMILY-API-CONTRACT.md` for the representation
and data bounds. Deployment and physical acceptance are still outstanding.

### Care and supplements release 35 — 19 September 2026 (Sydney)

- App/API source frozen at **531c3097a1a94e917a5f329fd870014a40e285a4** on
  `feature/family-invitations`, committed/pushed with the GitHub plugin.
  Unrelated local infrastructure drafts, instructions and screenshots were excluded.
- [Push CI 35414263823](https://github.com/github4me/my-little-days/actions/runs/35414263823)
  passed. Cloud API tests: **255 passed, 0 skipped**; migrator tests:
  **67 passed, 0 skipped**. The TypeScript/browser job also passed.
- [API deployment 35414547061](https://github.com/github4me/my-little-days/actions/runs/35414547061)
  succeeded for that same SHA. Existing `family-database` and `family-pilot`
  environments remain limited to the release branch; neither has a required
  reviewer/wait timer configured. No protection setting was changed.
- Live schema/checksum/catalog verification succeeded with **0 pending scripts**;
  no schema migration was added or applied. Temporary rule
  `github-db-35414547061-1` was removed. Readback confirmed the administrator IP
  rule remains, and SQL `little-days-family` remains **Basic (5 DTU), Online**.
  Existing infrastructure-apply gates were not touched.
- Azure active deployment `0efc37ee-eb1b-4a0f-9cb6-6594205a1f5e` completed
  successfully. Public `/health/live` returned **200**, and an unauthenticated
  `/v2/capabilities` request returned **401**. This does not demonstrate a
  signed-in family round trip; the authorized-account schema-2/legacy ETag checks
  above still need device acceptance without altering real family data.
- Rechecked Expo **production** project/account variables: expected API URL,
  Entra customer tenant/mobile client/scope, demo **0** and no account override.
  Store distribution, app/runtime **0.2.1**, OTA disabled, existing Apple team
  **A9974KXQ4G** and all three existing Store profiles were preserved.
- Packaging lesson: `EAS_NO_VCS=1` alone still discovers a parent Git root.
  Attempt `a49896a9-6031-458c-8409-9df00d9972cc` failed before compilation
  because the staged project path was not in its uploaded archive; it produced no
  IPA or Apple submission. For an isolated stage, also set **EAS_PROJECT_ROOT to
  its resolved absolute path**. Run `eas build:inspect --stage archive` and
  compare the exact file allowlist/content before building. The corrected upload
  contained **186 reviewed files**, with no local drafts; cloud project root is
  `.`. Only the staged build number changes from 34 to **35**.
- [Build 416d39d6-ee5c-402e-877c-956b863fbbcb](https://expo.dev/accounts/expo4chao/projects/little-days/builds/416d39d6-ee5c-402e-877c-956b863fbbcb)
  finished at **19 September 2026, 02:13:34 UTC** as **0.2.1 (35)**.
  **20 Watch and 5 Widget native model tests passed** on its macOS host.
  IPA inspection verified all three bundle IDs, version/build numbers, Store
  profiles, signed team/application identifiers, disabled debug access, phone and
  Widget App Groups, Widget extension point and disabled Expo OTA. This is artifact
  inspection, not independent cryptographic signature verification.
  IPA SHA-256: `5C7C44EF6BE65F52AB696C448B20EC2C4BD2D60844E3EBDE28E12B9AF3DF92F6`.
- Submitted that exact build to existing App Store Connect app **6809826484**
  using the production profile and `--no-auto-testflight-setup`.
  [Submission 194d9d0a-6ada-4cfc-86ba-89de38a73d1e](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/194d9d0a-6ada-4cfc-86ba-89de38a73d1e)
  finished successfully. Apple readback confirms build 35 **VALID**, internal
  **IN_BETA_TESTING**, external **READY_FOR_BETA_SUBMISSION**. Existing internal
  testers can update via TestFlight without uninstalling. External Beta review
  was not submitted by this operation; no new tester group or public App Store
  release was created. Repository `app.json` is aligned to build **35**.
- Physical iOS SQLite, VoiceOver/Dynamic Type, keyboard, supplement family
  synchronization and older-client acceptance remain unverified. See
  `VALIDATION.md`; cloud success is not a physical-device acceptance result.

### Care and record refinements — TestFlight build 36, 19 September 2026

- Reviewed app source: `6bc595f706cd1d83c9d3a587e03d3548b087ddb3` on
  `feature/family-invitations`, committed and pushed through the GitHub plugin.
  Includes Care ordering/Chinese labels, temperature-method icons, seven-date
  history pagination, and minute-precision duration labels. No API/SQL deployment.
- `npm run verify`, web export and browser regression passed. Production public
  URL, Entra tenant/client/scope and demo `0` were read back before building.
  No environment, credentials, tester-group or infrastructure settings changed.
- EAS CLI 24.7.0 used an isolated source stage with both `EAS_NO_VCS=1` and
  `EAS_PROJECT_ROOT` set. All 186 files matched the inspected archive; unrelated
  local drafts and data were excluded. Production/STORE, version/runtime 0.2.1,
  OTA disabled and the existing three Apple signing profiles were retained.
- Build `dd872de3-9ced-4940-89d2-ca4d6cad13b8` finished at
  **2026-09-19 04:27:00 UTC** as **0.2.1 (36)**. macOS native model tests:
  20 Watch and 5 Widget tests passed. IPA inspection passed for bundle IDs,
  versions, Store profiles, signed entitlements/App Groups and disabled OTA.
  This is artifact inspection, not independent signature verification.
  SHA-256: `502A83E0B134C00F5B8A59F0106CCBA35CF8BA970A9FCA97678AA5F6F218052A`.
- Exact-build submission `03a5e241-3896-452c-b1ef-8961d7f4f2f9` targets existing
  App Store Connect app `6809826484`, using production and
  `--no-auto-testflight-setup`. Apple readback confirms build 36 **VALID**,
  internal **IN_BETA_TESTING**, external **READY_FOR_BETA_SUBMISSION**.
  EAS submission subsequently confirmed **FINISHED**. External beta review was
  not submitted by this operation.
- When available, update via TestFlight over the existing installation; do not
  uninstall. Physical iPhone layout, VoiceOver/Dynamic Type, Watch and Widget
  acceptance remain device checks. No public App Store release was requested.

## Cross-member timer completion and record icons — deployed 19 September 2026

This change has no new Azure resource, Entra registration, secret or environment
setting. It requires the additive database migration, compatible API and client
to be released in that order. The release below used that order and kept the
existing SQL Basic database, API hosting, Entra identities, Apple credentials,
tester groups and Expo production variables unchanged.

Release evidence:

- App/API source was frozen at
  `1f05670d176d215b3485c6e619ad7293d228fa1b` on
  `feature/family-invitations`. The first CI run exposed SQL Server binding the
  new index before the new column in the same batch. The additive, not-yet-live
  migration was corrected with a `GO` separator; no applied migration was
  rewritten. [CI run 35445318746](https://github.com/github4me/my-little-days/actions/runs/35445318746)
  then passed all frontend/browser checks, API **260/260** and migrator
  **72/72** real-SQL tests with zero skips.
- [Deployment 35445602502](https://github.com/github4me/my-little-days/actions/runs/35445602502)
  applied the sole pending `0007_TimerEndAttribution.sql`, removed its temporary
  runner-IP firewall rule and deployed the matching API. A same-SHA idempotency
  [run 35446063155](https://github.com/github4me/my-little-days/actions/runs/35446063155)
  explicitly reported **Pending database scripts: 0** twice, accepted the live
  catalog/checksums, removed its temporary firewall rule and redeployed without
  errors or warnings. OneDeploy `11d1fced-7325-4db4-bb3f-2c04ba514839` was
  complete and active. Public `/health/live` returned **200** with
  `{"status":"ok"}`; unauthenticated `/v2/capabilities` returned **401**.
  This is liveness/auth-boundary evidence, not a signed-in SQL-backed family
  round trip.
- Expo production project variables were read back with the expected API URL,
  Entra tenant/client/scope and demo `0`; account scope had no overrides. The
  isolated exact-SHA upload contained **272** files matching the inspected
  archive byte-for-byte. Store distribution, runtime/app version **0.2.1**,
  disabled OTA, Apple team `A9974KXQ4G` and the existing phone, Watch and Widget
  profiles were retained.
- [EAS build fad6fe5e-6a78-473d-af13-7d043cf40573](https://expo.dev/accounts/expo4chao/projects/little-days/builds/fad6fe5e-6a78-473d-af13-7d043cf40573)
  finished as **0.2.1 (37)** at `2026-09-19T13:36:50Z`. Native model checks
  passed: Watch **20/20**, Widget **5/5**; Xcode validated both embedded targets
  and archived successfully. IPA inspection passed all three bundle IDs,
  versions, Store profiles, signed team/application identifiers, disabled debug
  access, phone/Widget App Groups, Widget extension point and disabled Expo OTA.
  This is artifact inspection, not independent cryptographic signature
  verification. IPA SHA-256:
  `87BC5F47BD0BE96079D27500442827AEB28C3357A842CA97A32A1F046B1651D8`.
- Exact-build [submission e35b6eef-b914-4d74-81cf-9903cf365440](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/e35b6eef-b914-4d74-81cf-9903cf365440)
  finished successfully for existing App Store Connect app `6809826484` using
  `--no-auto-testflight-setup`. Apple readback confirms build 37 **VALID**,
  internal **IN_BETA_TESTING** and external **READY_FOR_BETA_SUBMISSION**. No
  tester group, external Beta submission or public App Store release was changed.
- Physical two-account timer completion, iPhone/Watch/Widget UI, VoiceOver,
  Dynamic Type and keyboard acceptance remain outstanding. Use disposable test
  accounts for the checks below; do not exercise destructive flows on real
  family data. Expo Doctor also reported the existing top-level splash-schema
  warning and ten SDK patch-version mismatches; they did not block the archive
  and were not broadened into this release.

1. **Freeze and verify one source revision.** Run the backend tests with a
   disposable SQL Server, including the v6-to-v7 migration/catalog tests and the
   cross-member completion, sub-minute completion, concurrency and account-cleanup
   tests.
   Review `0007_TimerEndAttribution.sql` without changing any already journaled
   migration. The expected change is one nullable
   `dbo.FamilyRecords.TimerEndedBy uniqueidentifier` column and one filtered
   `IX_FamilyRecords_TimerEndedBy` index; it must not rewrite existing records.
2. **Apply migration 0007 first.** In GitHub Actions, use the existing **Deploy
   family API and database** workflow and protected `family-database` environment
   on the approved release branch/SHA. Keep the existing hosting-tenant OIDC and
   SQL Basic database configuration; add no credential to source, logs or mobile
   configuration. The database stage must finish before API deployment. Read back
   `dbo.DatabaseMigrations`, confirm the exact 0007 journal checksum from the
   reviewed artifact, verify the nullable column and filtered index in the SQL
   catalog, and rerun DbUp `--check`. Expected result: version-7 catalog accepted
   and **zero pending scripts**. Remove only the temporary runner firewall rule
   created by that workflow and confirm the pre-existing rules/tier remain.
3. **Deploy the matching API second.** Promote the same SHA through the existing
   protected `family-pilot` environment. There is no new feature flag to add;
   retain the existing `Family__EnforceSingleActiveTimers` value because that
   separate guard controls new competing timers, not who may finish one. Verify
   App Service deployment state, `/health/live`, authenticated readiness and an
   authorized v2 snapshot. Expected snapshot behavior: entry objects include
   nullable `endedBy` and `crossMemberTimerCompletionEnabled` is explicitly
   `true`; old/non-timer rows remain null and no private payload is emitted in
   logs. Confirm the ETag includes the capability generation. A missing/false
   flag must keep client cross-member controls disabled. A health 200 alone is
   not signed-in SQL-backed acceptance.
4. **Release the compatible client last.** Before starting a timer, refresh the
   family snapshot and present an already-running timer as in progress with the
   starter's member name. Finishing another member's timer must send a normal
   versioned update that preserves ID/type/start/note/feed kind and adds the end
   (plus a finalized bottle amount when applicable). The same completion update
   applies when sleep has run for less than 60 seconds; it must retain the
   completed entry and `endedBy`. Never delete another member's timer—delete
   remains available only under the existing record-author or owner permission.
   Reuse the identical update and operation ID after an ambiguous result, and do
   not infer permission from stale local state.
5. **Accept on two disposable family accounts/devices.** Have account A start a
   sleep and feed, then account B refresh and finish each. Verify both clients show
   A as starter, B as finisher and the same start/end timestamps. Verify a later
   permitted edit does not replace `endedBy`, a simultaneous second finish gets
   `record_changed`, and a new timer can start after completion. Confirm B cannot
   change A's start, note, type or feed kind. For a sleep under 60 seconds, verify
   B's stop still creates a completed entry with B in `endedBy`; verify B cannot
   delete A's timer at any duration. Exercise offline/reconnect and both
   English/Chinese UI without using a real family's records.
6. **Verify privacy cleanup with disposable data only.** Where a deleted test
   account remains solely in `TimerEndedBy` after another editor has superseded
   `LastEditedBy`, confirm cleanup preserves the completed record, clears
   `endedBy`, advances family revision and suppresses related pending push work.
   Existing creator/current-editor deletion rules remain unchanged. Never run
   account deletion against a real family as a release test.

If the API or client needs rollback, leave migration 0007 in place: the nullable
column is backward-compatible and existing rows were not rewritten. Roll back to
a reviewed API/client that ignores the extra field, keep migration checks at zero
pending, and use a forward-compatible correction. Do not drop the column/index or
erase timer history to restore an older build.
## Independent feed and sleep synchronization — TestFlight build 38, 20 September 2026

- App source was frozen at
  `fa6571abeda47d42906a2231e4dea70a4c77e72f` on
  `feature/family-invitations`. Feed and sleep now project their start/finish
  locally before network confirmation, reconcile authority in the background,
  and conflict only with another active timer of the same kind. A feed and a
  sleep may overlap; later valid edits no longer make an already-acknowledged
  completion look unconfirmed. No API, SQL, Azure or Entra deployment was needed:
  the deployed API already enforces its active-timer guard per record kind and
  the server change in this revision is regression coverage only.
- The first push [CI run 35490989131](https://github.com/github4me/my-little-days/actions/runs/35490989131)
  passed API/real-SQL integration and all checks except one pre-existing browser
  assertion whose DOM depth had not been updated when the standalone account
  deletion action became an icon. Test-only commit
  `19a023ea3478f4260888e5247780cfc53ced185e` corrected that locator; final
  [CI run 35491348539](https://github.com/github4me/my-little-days/actions/runs/35491348539)
  passed both **TypeScript and browser** and **API and SQL integration** jobs.
  Local verification also passed `npm run verify`, the full family demo browser
  matrix, iOS export and the .NET test build. SQL-dependent local cases were not
  executed without a disposable connection; CI supplied the real-SQL result.
- Expo production project values were read back before building: the expected
  production API URL, Entra tenant/client/scope and demo `0`, with no account-level
  production overrides. The production profile remained STORE distribution on
  channel `production`, runtime/app version **0.2.1**, with OTA disabled. Existing
  Apple team `A9974KXQ4G`, certificate and the phone, Watch and Widget Store
  profiles were reused; no credential was created or replaced.
- [EAS build 01defad9-0af7-465c-8c57-44afe80dbcae](https://expo.dev/accounts/expo4chao/projects/little-days/builds/01defad9-0af7-465c-8c57-44afe80dbcae)
  finished successfully at `2026-09-20T05:18:49.067Z` as **0.2.1 (38)** from
  the exact app source SHA above (fingerprint
  `5a6e602267d1dc9c14601170412c7e842e97edf0`). Xcode validated the embedded
  Watch and Widget targets and the Store archive succeeded.
- Downloaded IPA inspection verified phone `com.littledays.babylog`, Watch
  `com.littledays.babylog.watchkitapp` and Widget
  `com.littledays.babylog.widget`, all at **0.2.1 (38)**. Watch names the phone
  companion; Widget uses `com.apple.widgetkit-extension`. Embedded Store profiles
  match the team/application identifiers, have debug access disabled and Beta
  reporting enabled; phone push is `production`, and phone/Widget share exactly
  `group.com.littledays.babylog.widgets`. This is artifact/profile inspection,
  not independent cryptographic signature validation or physical-device
  acceptance. IPA SHA-256:
  `7A4181D8A2B99BA350663C46A1AD177D1EA29D9D3E790BE73A7A05991F653B9A`.
- Submitted that exact build ID, never `latest`, to existing App Store Connect app
  `6809826484` with the production profile and
  `--no-auto-testflight-setup`.
  [Submission 99823ae3-4190-4828-96f3-864efb7cb350](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/99823ae3-4190-4828-96f3-864efb7cb350)
  finished at `2026-09-20T05:26:41.227Z`. Apple readback shows build 38
  **VALID**, internal **IN_BETA_TESTING** and external
  **READY_FOR_BETA_SUBMISSION**. Existing internal testers can update without
  uninstalling. No tester group, external Beta review or public App Store release
  was changed.
- Repository `app.json` is aligned to build **38**. No unrelated product feature
  or dependency is included; separately drafted work remains outside these commits.
- Physical acceptance remains outstanding: use two disposable family accounts to
  start feed and sleep in both orders, overlap the two kinds, finish each from the
  same and a different member, and exercise offline/reconnect and a genuine
  same-kind race in Chinese and English. Confirm immediate local feedback changes
  to confirmed/pending/conflict truthfully and both clients converge to the same
  starter, finisher and timestamps. Do not test destructive flows on real family
  data or uninstall a data-bearing app.

## Twelve-locale native and notification rollout — deployed 20 September 2026

This source change adds the canonical locales `en`, `zh-Hans`, `zh-Hant`, `fr`,
`de`, `hi`, `it`, `ja`, `ko`, `es`, `th` and `vi` to phone/native metadata,
local and family reminders, and generic family-entry push content. It does not add
or change the optional Buy Me a Coffee feature. The release changed the compatible
SQL schema, API and native binary as recorded below; live push rollout settings
remained disabled and unchanged.

1. **Freeze one reviewed SHA and keep the rollout schema-first.** In the existing
   GitHub **Deploy family API and database** workflow, apply only the immutable
   additive `0008_WidenPushLocale.sql` to the existing `little-days-family` SQL
   Basic database before deploying the matching API. The expected catalog change
   is `dbo.PushInstallations.Locale varchar(16) NOT NULL`; existing `en` and `zh`
   values and every registration/event/receipt row remain in place. Verify the
   reviewed journal hash, `COL_LENGTH('dbo.PushInstallations','Locale') = 16`,
   runtime CRUD grants unchanged, and **zero pending scripts** after apply. Remove
   only the workflow's temporary runner firewall rule. Do not edit migration 0006,
   truncate push metadata or re-enable the paused infrastructure path.
2. **Deploy the compatible API from the same SHA.** Keep the existing push project,
   encryption key, access token, environment, acceptance cohort and three rollout
   gates unchanged. An authenticated `GET /v2/push/capabilities` must now return the
   12 canonical `supportedLocales`; registration must still accept legacy `en/zh`
   clients. Register one disposable device with a long locale such as `zh-Hant`,
   renew it, and confirm the stored locale and generic localized provider payload.
   An unknown locale must be rejected at registration and must fall back to English
   if encountered only at delivery. Health alone is not this SQL-backed check.
3. **Build and distribute a new native binary last.** `expo-localization` now embeds
   OS-selectable locales and localized app/photo-permission resources, so disabled
   OTA cannot deliver this part to build 38. Resolve the production EAS environment,
   preserve Store distribution and existing Apple credentials, increment the iOS
   build number, then inspect the archived phone, Watch and Widget locale resources
   before submitting the exact build ID. Update through TestFlight over the existing
   installation; do not uninstall a data-bearing app.
4. **Complete language review before exposing a locale.** The generated phone
   catalogs are implementation drafts, not a legal or medical translation
   certificate. A context-safe override glossary protects known ambiguous baby-care
   and destructive labels, but a qualified native speaker must still review the
   full privacy, consent, account/family deletion and urgent-temperature copy for
   each locale. Keep a locale out of the production language picker until that
   review is recorded; do not treat passing placeholder or UI tests as approval.
5. **Accept without destructive family flows.** On disposable accounts/devices,
   select each supported app language and verify the native display name/photo
   prompt, local one-off/daily/after-feed reminders, shared reminders and generic
   family-entry push. Changing language must replace generated notification text
   while retaining an authored reminder title, exact one-off date, daily wall-clock
   time, silence choice and family opt-in. Confirm French/Japanese and every other
   non-Chinese locale never receives Chinese fallback; old API capability responses
   may use legacy `zh` only for `zh-Hans/zh-Hant`, and English for all other locales.
   Record build/submission IDs and physical-device results separately.

Release evidence:

- Application/API source commit
  [`1b32e13953d545bb929f1a1a50836c25a773881a`](https://github.com/github4me/my-little-days/commit/1b32e13953d545bb929f1a1a50836c25a773881a)
  contains the reviewed multilingual implementation and no Buy Me a Coffee runtime
  code. [Family sharing CI 35513108287](https://github.com/github4me/my-little-days/actions/runs/35513108287)
  completed successfully for that exact SHA.
- [API/database release 35513415777](https://github.com/github4me/my-little-days/actions/runs/35513415777)
  completed successfully for the same SHA. DbUp applied only
  `0008_WidenPushLocale.sql`; the journal hash is
  `E166C26301FB6EDC1FD8B840F5FAD19AB445113053DF8134CEA8FB1BCA4882AE`
  and the post-release check reported **zero pending scripts**.
  `dbo.PushInstallations.Locale` is `varchar(16) NOT NULL`. SQL remained Online on
  Basic (5 DTU, 2 GiB). All 33 permanent firewall rules remained exact-IP rules and
  no `github-db-*` temporary rule remained.
- Matching API OneDeploy `dd71bb52-5592-4b0f-b50f-c12657672769` completed and is
  active. Independent checks returned 200 with `{"status":"ok"}` from
  `/health/live`, and 401 from unauthenticated `/v2/capabilities` and
  `/v2/push/capabilities`. Azure deployment metadata does not embed the Git SHA;
  the pinned workflow and its same-run artifact provide the source attribution.
- The production EAS environment resolved the HTTPS API URL, existing Entra tenant,
  client and API scope, and `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Store build
  [`5a655aa4-8af5-470e-a9b8-34818005b6a5`](https://expo.dev/accounts/expo4chao/projects/little-days/builds/5a655aa4-8af5-470e-a9b8-34818005b6a5)
  finished from exact Git SHA `1b32e139...` as iOS **0.2.1 (39)** with the existing
  Phone, Watch and Widget credentials.
- Exact-ID [submission 97154d89-66de-4cdb-8c1f-a5d45e979693](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/97154d89-66de-4cdb-8c1f-a5d45e979693)
  finished at `2026-09-20T13:42:14.725Z`. App Store Connect readback reports build
  39 **VALID**, internal **IN_BETA_TESTING** and external
  **READY_FOR_BETA_SUBMISSION**. No tester group, external Beta review or public
  App Store release was changed.
- Live push registration/provider acceptance was not run because the existing push
  rollout gates and provider credentials remain deliberately disabled. Full
  native-speaker review, installed-phone language/reminder checks, Watch/Widget
  checks and non-destructive two-device acceptance remain release follow-ups; cloud
  tests and Apple processing do not establish those outcomes.

If the API or client must roll back, leave migration 0008 applied: widening the
column is backward-compatible with the prior `en/zh` API. Roll back only to a
reviewed API/client, keep the existing push gates and encryption key, require zero
pending scripts, and ship a forward correction rather than narrowing the column or
discarding registrations.

## Family recovery navigation repair — TestFlight build 40, 21 September 2026

- App source commit
  [`d9bf542c2a8761abbdf4cb43d89133146d8e76a8`](https://github.com/github4me/my-little-days/commit/d9bf542c2a8761abbdf4cb43d89133146d8e76a8)
  removes the inert Back action from the family-access recovery screen. When a
  cached family workspace cannot yet be authorized, the screen now offers a
  non-blocking Refresh, explicit Login and a confirmed Sign out escape back to
  personal/offline mode. A slow Refresh does not disable Login or Sign out. Sign
  out discloses and permanently discards unsent family changes/private drafts;
  an unresolved create/join activation continues to block sign out so its durable
  lifecycle result can be recovered. Family data remains hidden until authority is
  verified. No Buy Me a Coffee runtime work is included.
- Local verification passed `npm run verify`, `npm run test:browser`, iOS and web
  production exports, focused family UI/navigation regressions and an independent
  code review. The new regression holds Refresh pending and confirms the recovery
  escape remains enabled, its destructive confirmation is accurate and no fake
  Back control is rendered. [Family sharing CI run 35532528433](https://github.com/github4me/my-little-days/actions/runs/35532528433)
  passed both **TypeScript and browser** and **API and SQL integration** for that
  exact source SHA.
- Before build, the Expo **production** project environment was read back against
  section 12.1: API URL, Entra tenant/client/scope and
  `EXPO_PUBLIC_FAMILY_UI_DEMO=0` all matched, with no account-level production
  overrides. The existing STORE profile, Apple team `A9974KXQ4G`, Phone, Watch and
  Widget credentials, runtime/app version **0.2.1** and disabled OTA were retained.
  No Azure, API, SQL, Entra or firewall change was required.
- Exact-source EAS build
  [`ebdc2035-ab0c-419d-a1ba-ad92880989f8`](https://expo.dev/accounts/expo4chao/projects/little-days/builds/ebdc2035-ab0c-419d-a1ba-ad92880989f8)
  finished successfully as iOS **0.2.1 (40)** from `d9bf542c...` with fingerprint
  `b19989c5146f7e32d0ea645232a2e7babe54f5b0`. Downloaded IPA inspection verified
  all three bundle identifiers and versions, the Watch companion, Widget extension
  point, Store profiles, team/application identifiers, production push entitlement,
  disabled debug access, Phone/Widget App Group and disabled Expo OTA. This is
  artifact/profile inspection, not independent cryptographic signature validation.
  IPA SHA-256:
  `7D2E24C68C74151B18581616FB1E7F4A23862422C6748EEF4C87D9DDC7C96D9B`.
- Exact-ID submission
  [`7f4e9178-9e58-4182-b6e3-dc640ee67a16`](https://expo.dev/accounts/expo4chao/projects/little-days/submissions/7f4e9178-9e58-4182-b6e3-dc640ee67a16)
  finished successfully for App Store Connect app `6809826484` with
  `--no-auto-testflight-setup`. Apple readback reports build 40 **VALID**, internal
  **IN_BETA_TESTING** and external **READY_FOR_BETA_SUBMISSION**. No tester group,
  external Beta review or public App Store release was changed. Repository
  `app.json` is aligned to build **40**.
- Physical-device acceptance remains outstanding. Update over the existing
  installation; do not uninstall a data-bearing app. Reproduce the original
  unverified-session state with a disposable account, confirm Refresh remains
  usable without hiding the two escape actions, Login can recover the same family,
  and confirmed Sign out returns to personal/offline mode without exposing cached
  family data. Also verify the data-loss warning when unsent family work exists and
  the activation-pending safety lock. Passing cloud tests and Apple processing do
  not establish those device results.

## Buy-me-a-coffee IAP setup (client implemented; Apple steps not executed)

Added 20 September 2026. The approved client implementation is present locally,
including the pinned iOS package, platform isolation, StoreKit coordinator and
support UI. No products, agreements, banking details, builds or submissions were
changed by this implementation task. See
[the implementation plan](BUY-ME-A-COFFEE-PLAN.md) for scope and acceptance gates
and [the dated validation entry](VALIDATION.md#自愿支持购买源码实现--2026-09-20本机实现未构建或发布)
for local evidence and explicit native gaps.
Do not interpret local tests as deployment evidence or as authorization to
accept financial agreements, create products at unapproved prices, or make a
real-money purchase.

1. **Preserve the baseline — GitHub `github4me/my-little-days`.** Before feature
   implementation, publish and read back the annotated tag
   `pre-buy-me-a-coffee-2026-09-20`, which currently exists locally only, pointing
   to `bc48826a7229f72a099714677c4e7b8860d499bd`. Use the GitHub plugin; if its tag
   capability remains unavailable, resolve an approved publishing method without
   opening a surprise Git credential window. Expected result: remote tag peels to
   the exact baseline SHA. Preserve unrelated worktree changes.
2. **Commercial readiness — App Store Connect, team `A9974KXQ4G` (Chao Wang).**
   Account Holder opens Business → Agreements and confirms the Paid Apps
   Agreement is Active, completing required banking and tax information privately.
   Record only the status and verification date, never banking/tax values. Verify
   the app's actual category and any historical Kids Category obligations; if
   applicable, review a parental gate before exposing purchase opportunities.
   [Apple configuration overview](https://developer.apple.com/help/app-store-connect/configure-in-app-purchase-settings/overview-for-configuring-in-app-purchases).
3. **Products — Apps → My Little Days (`6809826484`) → Monetization → In-App
   Purchases → +.** Confirm bundle `com.littledays.babylog`. After owner approval,
   create Consumable products `com.littledays.babylog.tip.small`,
   `com.littledays.babylog.tip.coffee`, and
   `com.littledays.babylog.tip.generous`. Proposed Australian base prices are
   A$2.99/A$4.99/A$9.99; verify available price points before saving. Complete
   reference names, English/Simplified Chinese display names and descriptions,
   availability, appropriate tax category and price schedules. IDs cannot be
   changed or reused; do not create unapproved draft alternatives. Expected
   result: the approved catalog is complete and queryable by the matching bundle
   in sandbox. Allow product metadata propagation, potentially about an hour,
   before concluding a fresh configuration is broken.
   [Create consumables](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/create-consumable-or-non-consumable-in-app-purchases).
   When another app language is added, also add matching product display-name and
   description localization in App Store Connect; the client's English fallback
   is not a substitute for completed storefront metadata.
4. **Review information — each product's Review Information section.** Upload
   actual support-screen screenshots and explain the More entry, voluntary
   single payment, repeatability, no subscription/benefit, and no required app
   login. Do not expose real family records in screenshots. Verify localizations
   against Apple's field limits and complete the app's privacy declarations
   after auditing the selected SDK.
   [IAP information fields](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information).
5. **Native sandbox candidate — local Mac build, reusing Expo project `@expo4chao/little-days`.** Freeze the
   reviewed SHA, dependency versions, native configuration and resolved production
   environment. Confirm real API URL/Entra IDs/scope and demo flag `0`; do not log
   credentials. Current `eas.json` production lacks an explicit environment field,
   so verify resolution rather than assuming preview values. Build a new iOS
   store-distribution archive, preserving main app, Watch and Widget targets and
   existing app-group settings. In Apple Developer Identifiers, verify the main
   app's existing explicit App ID and matching bundle; in the generated Xcode
   project, verify the main target's In-App Purchase capability. Explicit App IDs
   enable IAP by default; this is a verification step, not a reason to invent an
   entitlement or add Watch/Widget purchasing. Recheck the latest version/build
   before choosing the next values. Do not regenerate profiles unless actual
   capability checks require it. Use local Xcode Archive (or EAS with `--local`),
   never a cloud build unless separately approved. Upload the exact archive
   through Xcode Organizer → Distribute App → App Store Connect. Expected result:
   a finished local archive with all targets correctly
   signed, not merely a successful JavaScript export or an ad hoc preview IPA.
   [Apple App ID configuration](https://developer.apple.com/help/account/identifiers/register-an-app-id).
   Before building, confirm `package.json` still pins `expo-iap` **5.6.3** and
   excludes it only under `expo.autolinking.android.exclude`. Do not add the
   upstream `expo-iap` config plugin: at this audited version its default path
   also adds Android Billing permission/dependencies. Run
   `npx expo-modules-autolinking resolve --platform android --json` and confirm
   `expo-iap` is absent; run the same command with `--platform apple` and confirm
   it is present. On an isolated clean prebuild, inspect the Android merged
   manifest/dependency tree for no Billing/OpenIAP, and the iOS `Podfile.lock`
   for ExpoIap 5.6.3 plus openiap 3.4.0. If CocoaPods cannot resolve without the
   package's generic plugin, review a tiny iOS-only Podfile plugin; do not enable
   the generic plugin as a workaround. Standard StoreKit IAP has no app
   entitlement key—never add the Apple Pay
   `com.apple.developer.in-app-payments` entitlement. Verify the generated main
   target/profile and signed archive instead, leaving Watch and Widget targets
   unchanged.
6. **TestFlight — the same Apple app.** Submit that exact archive, then separately
   verify upload success, processing, tester-group availability and device
   acceptance. Use Apple sandbox/StoreKit test tooling for successful, cancelled,
   pending, repeated and interrupted purchases. TestFlight purchases do not
   charge, but existing family API data remains production unless verified
   otherwise; use disposable family data for lifecycle tests. Record device/OS,
   build, storefront and outcomes without receipts or private payloads.
   [Apple test environments](https://developer.apple.com/in-app-purchase/).
7. **Public release — separate approval required.** Attach the first
   consumable-type submission to a new app version and submit the app/products
   together. Verify product and app approval and availability separately; a
   TestFlight upload is not public IAP approval. A deliberate real-money smoke
   purchase needs explicit separate authorization. Apple financial reports, not
   client counters or sandbox events, determine revenue.
   [Submission rules](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase).

No Azure resource, Entra registration, API deployment or Azure SQL migration is
planned. For normal discontinuation, follow Apple's guidance to announce and stop
merchandising at least 31 days beforehand, end promotions and notify Apple. No
explicit exemption for pure tips is stated; confirm applicability with Apple.
Contact Apple if an urgent issue prevents sufficient notice. Availability changes
do not cancel unfinished transactions or fix installed code: publish a corrective
native build as needed, retain transaction recovery, do not erase family data,
and do not enable OTA as a shortcut. See
[Apple's availability/discontinuation guidance](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/set-availability-for-in-app-purchases).
Record actual execution evidence here only after approved steps occur.

### Mac setup and preview preflight — 21 September 2026 (Melbourne)

- The Intel Mac checkout was verified clean at
  `093683b7fc885216179c9bebc152504c9a669882` on
  `feature/family-invitations`. Node `24.21.0` and npm `11.19.0` satisfy the
  repository engine range. The local ignored `.env.local` and the EAS `preview`
  environment both matched the five public section 12.1 values, including demo
  `0`; no secret value was added or printed.
- `npm ci`, `npm run verify` and `npm run export:ios` passed. Apple autolinking
  includes `expo-iap` while Android excludes it. A clean local prebuild generated
  the Phone, Watch and Widget identifiers and the Phone/Widget App Group without
  an Apple Pay entitlement. `pod install` completed with CocoaPods `1.16.2`; the
  resulting lockfile contains `ExpoIap 5.6.3` and `openiap 3.4.0`.
- Homebrew is not available on this Intel host, and its current official installer
  refused the architecture. The system Ruby `2.6.10` was left untouched. rbenv,
  Ruby `3.3.12`, Fastlane `2.240.1` and CocoaPods `1.16.2` were installed under
  `/Users/chao/.rbenv`; `/Users/chao/.zprofile` initializes rbenv. libyaml `0.2.5`
  is user-local at `/Users/chao/.rbenv/deps/libyaml`. A fresh login shell must
  report those versions before a release build.
- Xcode `26.5` (`17F42`) is installed at `/Applications/Xcode.app`; its licence
  check passes and the iOS/watchOS 26.5 device and simulator SDKs are present.
  This account could not change the global `xcode-select` path without the Mac
  administrator password, so `/Users/chao/.zprofile` exports
  `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`. New login shells
  therefore use full Xcode even though the system-wide selector remains on the
  Command Line Tools.
- `swift test --package-path watch` passed all 21 tests. A local
  `npx expo run:ios --device "iPhone 17 Pro" --no-bundler` simulator compile
  then passed with zero errors and one duplicate-`-lc++` warning. The installed
  app contains `LittleDaysWatch.app` and `LittleDaysTodayWidget.appex` with the
  expected identifiers, the Phone/Widget App Group, StoreKit/OpenIAP resources,
  runtime `0.2.1`, and Expo updates disabled. This proves local simulator
  compilation and packaging, not signing or behaviour on physical hardware.
- EAS CLI `24.7.0` browser login completed as `expo4chao`. Readback confirmed
  project `@expo4chao/little-days`, ID
  `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, and resolved preview profile
  `internal` / channel `preview` / environment `preview`, with OTA disabled.
  Recent build readback found production build `40` as the highest assigned iOS
  number, so the next candidate was prepared as build `41` in an isolated copy of
  the exact source SHA.
- No preview build was created. A noninteractive, frozen-credentials preflight
  reused the existing phone credentials but found no internal-distribution
  credential suitable for the Watch target. It stopped before queueing or
  consuming a build and did not replace any profile. EAS also reported that the
  account was already 25 builds beyond included credits with USD 5 additional
  usage so far; obtain a deliberate cost decision before retrying. If an ad hoc
  preview is still required, run interactively in the Expo project, select Apple
  team `A9974KXQ4G`, create only the missing Watch/Widget internal profiles, keep
  existing working profiles, verify the registered test devices, and use build
  number `42` or a newer unused number so it cannot be confused with the local
  production candidate below.
- The Account Holder signed in to App Store Connect. Read-only verification found
  the Free Apps Agreement **Active** and the Paid Apps Agreement **New**, with
  Apple requiring a legal-entity update before the paid agreement can be signed.
  No private legal, banking or tax details are recorded here. **My Little Days →
  In-App Purchases** is empty: none of the three consumables exists yet. The
  browser is left on that page, but the Account Holder must first update the
  legal entity and complete the Paid Apps agreement, banking and tax workflow.
  No agreement, product, price, localization, review metadata, build, submission,
  tester group or Apple entitlement was created or changed by this checkpoint.
- No physical iPhone is currently visible to `xcrun devicectl`, and the login
  keychain contains no valid Apple Development/Distribution identity or local
  provisioning profiles. After connecting the iPhone by USB (or pairing it for
  Wi-Fi), enabling Developer Mode and selecting team `A9974KXQ4G` in Xcode, use
  `npx expo run:ios --device` for a free local development build. The same native
  project includes the Watch and Widget; keep their three target identifiers and
  the shared App Group unchanged.
- The least-cost release path is local compilation: Expo CLI for repeated device
  development, and either Xcode **Product → Archive → Distribute App → App Store
  Connect** or `eas build --platform ios --profile production --local` followed
  by a TestFlight upload. A local EAS build uses Mac compute rather than an EAS
  cloud-build credit, while still contacting Expo to verify the project and
  download managed credentials. Production readback on this date matched the
  five public configuration values and resolved to `store`, `production`, remote
  credentials, auto-increment and OTA disabled. Never add `--auto-submit` until
  the generated archive has been checked and an upload is deliberately approved.
- That production path was proven from an isolated `git archive` of
  `093683b7fc885216179c9bebc152504c9a669882`. With `EAS_NO_VCS=1`, `NODE_ENV=production`,
  `--local --non-interactive --freeze-credentials` and an explicit output path,
  EAS reused the active App Store certificate and three existing profiles, bumped
  only the staged copy from build `40` to `41`, ran the 21 Watch and 6 Widget
  Swift tests, and produced the signed, unsubmitted artifact at
  `artifacts/MyLittleDays-0.2.1-local.ipa`. `codesign --verify --deep --strict`
  passed. Inspection found version `0.2.1` build `41`, the correct Phone, Watch
  and Widget identifiers, the App Group only on Phone/Widget, production push and
  TestFlight entitlements, `openiap-versions.json`, OTA disabled, and no Apple Pay
  entitlement. Upload/processing/device acceptance remain outstanding.
- macOS Tahoe 26 currently makes EAS CLI `24.7.0` falsely reject an imported
  certificate because `@expo/build-tools` calls `security find-identity -v`
  against an isolated temporary keychain. The build succeeded after applying the
  upstream-reported one-line cache workaround: remove only `-v` from
  `findIdentitiesByTeamId` in both generated `@expo/build-tools/.../keychain.js`
  copies under the active `~/.npm/_npx/<hash>/node_modules` directory. Reapply
  only if the npm cache is replaced and the exact Tahoe error returns; first
  prefer a newer EAS release once Expo ships the fix. This verifies certificate
  presence and does not alter the certificate, profile or trust settings. See
  [Expo eas-cli issue 3678](https://github.com/expo/eas-cli/issues/3678).
- Expo Doctor reported two non-blocking source-maintenance gaps during the local
  build: SDK 57's current schema rejects the legacy top-level `splash` property,
  and ten locked Expo packages are behind the SDK's current patch recommendations.
  The archive still passed. Upgrade these together in a separate tested source
  change; do not silently change the frozen release candidate.

## Native iOS migration — planned manual gates (21 September 2026)

The [native iOS migration plan](NATIVE-IOS-MIGRATION-PLAN.md) proposes replacing
the Expo phone with Swift/SwiftUI while reusing the native Watch and Widget.
**This is a future checklist, not an executed migration or authorization to change
Apple/Entra/Azure configuration.** The current application still uses Expo. All
Apple builds remain local-only under section 19's cost policy.

### A. Mac, signing and disposable-device access

1. **Location: this Mac, Xcode → Settings → Components and Accounts.** Confirm the
   installed Xcode can build for the actual iPhone/watchOS versions; install only
   missing required platform support. Select the existing Apple team
   `A9974KXQ4G`. Authentication/2FA stays in Apple's UI. Expected: usable device
   SDKs and a valid signing identity; verify with `xcodebuild -version`, device
   discovery and signing metadata, without printing private keys.
2. **Location: proposed `apple/MyLittleDays.xcodeproj` → each target → Signing &
   Capabilities.** The project is not created yet. Preserve Phone
   `com.littledays.babylog`, Watch `com.littledays.babylog.watchkitapp` and Widget
   `com.littledays.babylog.widget`. Phone and Widget use App Group
   `group.com.littledays.babylog.widgets`; Phone retains Push Notifications;
   StoreKit must not add Apple Pay. Match the existing application-identifier
   prefix/Keychain access group. Expected: a local archive containing all three
   correctly signed products. Inspect its actual profiles/entitlements; reuse
   working profiles rather than routinely replacing them.
3. **Location: Xcode → Window → Devices and Simulators; iPhone → Privacy & Security
   → Developer Mode when required.** Connect/trust the designated test phone by
   USB, pair the Watch, and optionally enable network debugging after pairing.
   Use synthetic data and a disposable test installation/device for early native
   upgrades. The same bundle ID replaces the existing app; it does not provide
   side-by-side isolation. Expected: phone Run, Watch installation and Widget
   gallery placement each verified separately. Never uninstall a data-bearing
   application as setup or troubleshooting.

### B. Public configuration and Entra compatibility

1. **Location: proposed native public configuration in `apple/Config/`.** The
   implementation should define `FamilyApiURL`, `EntraTenantID`, `EntraClientID`,
   `EntraScope` and `FamilyUIDemo`. Map them to the existing section 12.1 values;
   production demo is false. These are proposed names, not current live settings.
   Expected: the built app embeds the same HTTPS origin/tenant/client/scope.
   Verify the resolved artifact/configuration; no EAS environment download should
   be necessary for the final native build. Never include Graph, SQL, APNs,
   signing or Apple-account secrets.
2. **Location: Microsoft Entra admin center → customer tenant
   `deab2578-7cd3-4152-b5db-f430d6b638f8` → App registrations → existing mobile
   client `abce8eb9-baf9-4c17-8801-20d0716a0e4d` → Authentication.** Read back the
   existing `mylittledays://auth` redirect and current public-client/user-flow
   configuration before the native authentication spike. Do not create another
   registration or remove existing redirects. Default plan: the existing
   system-browser flow with PKCE and existing delegated scope.
3. Only if the selected supported native library demonstrably requires another
   callback: document the exact URI and platform, obtain approval, and add it to
   this same registration. Preserve the old callback for installed clients.
   Expected: disposable-account email-code sign-in returns to the native app and
   the existing API identifies the same account. Verify separately: token
   recognition, authorized `/v1/me`, SQL-backed snapshot, refresh, cancellation
   and in-place Keychain compatibility. No raw tokens/auth responses in evidence.

### C. Direct APNs — only after the compatible backend is implemented

The existing backend understands Expo tokens, not native APNs registration.
Setting an APNs key on today's deployment does not implement the migration.

1. **Location: Apple Developer → Certificates, Identifiers & Profiles → Identifiers
   / Keys, team `A9974KXQ4G`.** Verify Phone push capability and inspect an existing
   suitable APNs key's ID/topic/environment permissions. Reuse an available private
   key from protected operator storage/managed credentials. An APNs key is not an
   App Store Connect upload key. If none is recoverable/usable, stop for approval
   before creating an additional key; never revoke a shared working key.
2. **Location: GitHub → existing API/database deployment workflow and protected
   environment.** After reviewed schema/API changes and disposable SQL tests,
   deploy the additive APNs migration before the compatible API. Keep the existing
   Expo v2 routes/queue functional. APNs work must not be consumable by the old
   Expo-only worker. Verify catalog/journal/permissions and exact release SHA;
   no Bicep resize or reopening of paused infrastructure gates is required.
3. **Location: Azure portal → hosting tenant
   `7b7e6e31-a778-4334-aee2-e969fa27fd0e` → resource group
   `my-little-days-pilot-rg` → App Service `little-days-api-522fpstfbtds2` → Settings
   → Environment variables → App settings.** Proposed new configuration contract
   below must first be implemented and tested; these keys do not exist in the
   current code. Preserve all existing `Push__*`, SQL, Graph and history settings.

   | Proposed field | Initial value / handling |
   | --- | --- |
   | `ApnsPush__RegistrationEnabled` | `false` |
   | `ApnsPush__EventCreationEnabled` | `false` |
   | `ApnsPush__DeliveryEnabled` | `false` |
   | `ApnsPush__AllowAllUsers` | `false` |
   | `ApnsPush__AllowedUserIds__0`, `__1`, … | Approved disposable customer account IDs only, recorded privately |
   | `ApnsPush__TeamId` | `A9974KXQ4G` |
   | `ApnsPush__Topic` | `com.littledays.babylog` |
   | `ApnsPush__KeyId` | Existing suitable APNs key's actual identifier |
   | `ApnsPush__PrivateKeyPem` | Existing private APNs key, server-only protected input; never in Git/app/logs |
   | `ApnsPush__TokenEncryptionKey` | Persistent protected key for the new provider's token storage; do not rotate the legacy Expo encryption key |
   | `ApnsPush__SandboxEnabled` | `false`; enable only for an approved development acceptance cohort if needed |

4. Keep the existing recovery/maintenance gate authoritative for both senders.
   After compatible deployment, enable APNs registration, then event creation,
   then delivery only for the explicitly approved cohort. Keep broad rollout off.
   After each save/restart, allow bounded startup propagation and verify the
   expected API revision/capability before the next step. Do not infer SQL-backed
   readiness from an ARM result or token-only endpoint.
5. **Location: native test app's family-notification settings.** Opt in
   deliberately. Verify old Expo binding disablement and durable handoff, current
   generation/lease, no dual-provider duplicate, correct Debug sandbox versus
   TestFlight production routing, two-account delivery and actor exclusion.
   Verify Watch mirroring separately; Apple controls presentation. Record safe
   status/error metadata, not tokens or family payloads. APNs acceptance is not
   evidence the user saw the alert.
6. Stop a failing APNs rollout using `ApnsPush__DeliveryEnabled=false`, leaving
   existing Expo clients and family record operations unaffected. Do not
   down-migrate SQL or erase device/operation evidence. Retire the Expo sender
   only after old-client registrations/leases and pending work permit it; do not
   delete the Expo project or cancel a subscription as an implicit cleanup step.

### D. Native TestFlight cutover and commerce

1. Follow migration phases P0–P9 before a release candidate. Record in-place
   upgrade results with pending operations, Keychain guards, Watch commands,
   reminder cleanup and Widget scope invalidation. Use the same current API;
   preview is not an isolated production-data sandbox.
2. **Location: Xcode Organizer → Archives → Distribute App → App Store Connect.**
   Freeze the source/configuration, choose the next unused Apple build number,
   archive locally, inspect all three targets, then deliberately upload the exact
   approved archive. Local candidate `0.2.1 (41)` is already allocated in the
   earlier checkpoint; do not assume a cloud build list alone identifies the next
   number. Retain archive/dSYMs/IPA hash and upload result without private data.
3. **Location: App Store Connect → Apps → My Little Days (`6809826484`) →
   TestFlight.** Verify processing/compliance, intended tester group and any beta
   review, then iPhone/Watch/Widget installation. A new native phone app under the
   same ID is an update to this listing, not another Apple product.
4. **Location: App Store Connect → Business agreements/banking/tax and My Little
   Days → In-App Purchases.** Recheck the existing coffee checklist: complete
   Account Holder legal steps and the three existing planned consumable IDs,
   localization/pricing/review details. A local StoreKit test configuration is
   not proof of sandbox availability. Do not add Apple Pay or create replacement
   product IDs. Record sandbox purchase acceptance separately from processing.

Planning verification: source and storage/transport contracts inspected, current
local Xcode/architecture checked, official Apple/Expo/authentication documentation
reviewed. No native rewrite, APNs backend change, Azure setting, Apple credential,
upload, subscription action or device acceptance was performed in this planning
task.

## Feed and sleep conflict replacement — prepared 21 September 2026

This source change adds reviewed conflict replacement across the Expo iPhone app,
its native Watch companion and the family API. It is **not deployed** by writing
this checklist. Existing Azure, SQL, Entra, Expo and Apple resources stay in use;
there is no new service, secret, entitlement, EAS cloud build or recurring cost.
The Widget does not edit records, but its aggregate must follow the confirmed
replacement after the phone publishes a fresh snapshot.

### Schema and API release

1. **Location: this repository and GitHub → Actions → Deploy family API and
   database.** Freeze the reviewed source SHA on the trusted
   `feature/family-invitations` branch, confirm no competing release/settings
   change, and review `0009_ConflictReplacementAudit.sql`. It only adds four
   nullable `FamilyRecords` audit columns, two filtered indexes and one bounded
   JSON constraint. Never edit an applied DbUp file or enable the paused ordinary
   infrastructure apply path for this release.
2. Run the complete mobile tests, API/DbUp build and SQL-backed suites against a
   disposable SQL database. The SQL tests must exercise exact-intent replacement,
   a second race requiring re-review, cross-member timer limits, migration data
   preservation and schema drift detection. A skipped SQL suite is not release
   evidence; set `FAMILY_TEST_SQL_CONNECTION` only to a disposable test server and
   do not point tests at the live family database.
3. Dispatch the existing protected workflow for the frozen SHA. Keep EF adoption
   disabled. Apply and verify DbUp migration **0009 before the dependent API**;
   require the journal checksum, all four columns, both indexes, the check
   constraint and **zero pending scripts**. Preserve the current paid Basic SQL
   database, identities, firewall, backup policy and all existing app settings.
4. Deploy the matching API, then allow bounded startup propagation with one
   health check in flight. Verify the exact revision and authenticated
   `/v2/capabilities` plus a fresh full snapshot both report
   `conflictReplacementEnabled:true`. Generic liveness, an ARM success or an
   unauthenticated response does not prove SQL-backed family readiness.
5. Do not roll the API back after it has issued `record-conflict-v2` receipts.
   The schema is additive, but an older API does not understand that durable
   receipt action. Stop new client rollout if necessary and ship a compatible
   corrective API. Never delete receipts or family records as rollback.

### Local-only Apple build and TestFlight

1. **Location: this Mac.** Use the verified Xcode command-line selection and local
   Node/CocoaPods installation. From the frozen checkout run `npm ci`,
   `npm run verify`, `npm run export:ios`, `npx expo prebuild --platform ios
   --no-install`, `cd ios && pod install`, then compile the generated workspace.
   Confirm Phone, Watch and Widget schemes/embedded products all build. This uses
   Expo tooling as source/native generation only; it does not consume an EAS cloud
   build credit and does not bypass the family API.
2. **Location: generated Xcode workspace → Signing & Capabilities.** Reuse team
   `A9974KXQ4G`, Phone `com.littledays.babylog`, Watch
   `com.littledays.babylog.watchkitapp`, Widget
   `com.littledays.babylog.widget`, and App Group
   `group.com.littledays.babylog.widgets` on Phone/Widget. Do not replace a
   working certificate/profile without an actual signing error. StoreKit tips do
   not use Apple Pay; do not add that entitlement.
3. For quick device development, connect/trust the iPhone, enable Developer Mode
   if Xcode requests it, choose the phone in Xcode and Run. Before opening the
   installed **Debug** app, run `npx expo start --host lan --port 8081` from this
   checkout and keep that terminal running. Check the Mac's current LAN address,
   keep the iPhone on a network that can reach it, and allow local-network access
   if iOS asks. If `No script URL provided` appears, check that
   `http://<Mac-LAN-IP>:8081/status` returns `packager-status:running` in iPhone
   Safari; then reopen the app without uninstalling it. Debug has no embedded JS;
   a Release/archive build does. Verify the paired Watch installs separately and
   add the Widget from the gallery. This local development route needs no Expo
   cloud build. It still needs Apple device signing and cannot replace TestFlight
   acceptance.
4. For TestFlight, choose the next unused build number, use **Product → Archive**
   locally, inspect all three signed products/entitlements, then deliberately use
   Organizer **Distribute App → App Store Connect** for that exact archive. Record
   SHA, archive/build number, upload, Apple processing, tester availability and
   device installation as separate results. Do not publish an OTA: updates remain
   disabled and this native/server contract needs a new binary.

Mac signing checkpoint, 22 September 2026: `app.json` now declares
`expo.ios.appleTeamId=A9974KXQ4G`; a clean prebuild verified that Debug and Release
for Phone, Watch and Widget all inherit that team. The connected device inventory
shows `MyPhone` (iPhone 11). One existing App Store profile for
`com.littledays.babylog` is present, belongs to team `A9974KXQ4G` and expires in
September 2027, but `security find-identity -v -p codesigning` currently reports
zero valid local identities. A profile alone cannot sign without its matching
private key.

To finish, use **Xcode → Settings → Accounts**, sign in to the existing Apple
account privately, select **Chao Wang (Individual) / A9974KXQ4G**, then use
**Manage Certificates** to obtain an Apple Development identity only if Xcode
still reports it missing. Do not revoke the existing distribution certificate.
Open `ios/MyLittleDays.xcworkspace`, select the `MyLittleDays` target and confirm
**Signing & Capabilities → Automatically manage signing → Team A9974KXQ4G**;
verify the embedded Watch and Widget targets show the same team and their existing
bundle IDs/capabilities. Expected result: the connected iPhone Run action signs
and installs all eligible products. Verification is a successful signed device
build plus Keychain showing a valid identity; the current unsigned simulator
success is not that verification. For a local archive, reuse/import the matching
existing distribution identity or let Xcode resolve managed distribution signing
only after login; do not create replacement profiles unless Xcode gives a concrete
profile error.

Physical Debug checkpoint, 22 September 2026: after Xcode account setup,
`security find-identity -v -p codesigning` reported one valid Apple Development
identity for team `A9974KXQ4G`. Xcode built and signed `0.2.1 (40)` for the connected
iPhone 11, and the phone reported the app installed. The generated Debug app had
`ip.txt` pointing to the Mac's current LAN IP and **no** `main.jsbundle`. Initially
Metro was not listening on 8081 and the phone showed `No script URL provided` /
`unsanitizedScriptURLString = (null)`. After starting the local Expo/Metro server
on port 8081, the user confirmed that the app runs. This confirms phone Debug
launch only; Watch/Widget behavior, Release offline launch, TestFlight processing
and StoreKit sandbox acceptance remain unverified.

Local reinstall checkpoint, 22 September 2026: from the current dirty working
tree at base commit `093683b7fc885216179c9bebc152504c9a669882`,
`npx expo run:ios --device 00008030-000458143ADA402E --no-bundler
--no-install --scheme MyLittleDays` built and signed Phone, Watch and Widget with
team `A9974KXQ4G` (zero build errors). Expo's subsequent device-install step
returned `InvalidHostID`; this was not a build or signing failure. Without
uninstalling the data-bearing app, `xcrun devicectl device install app --device
F396A40C-A97F-58E3-A56C-B0DBC3D7BA5B <built MyLittleDays.app>` installed it
in place, and `xcrun devicectl device process launch --device
F396A40C-A97F-58E3-A56C-B0DBC3D7BA5B com.littledays.babylog` launched it.
The phone reported `0.2.1 (40)`, the app process was present, and local Metro
on port 8081 returned HTTP 200. The built app contains
`Watch/LittleDaysWatch.app` and `PlugIns/LittleDaysTodayWidget.appex`; their
presence is not physical Watch/Widget acceptance. This Debug installation
requires the phone to reach this Mac's Metro server. The family backup export
and conflict flows still require user-visible on-device testing, and the
server-dependent conflict replacement is not confirmed deployed.

### Physical acceptance after both releases

Use disposable accounts/records and two authorized members; preview still reaches
production data. Do not uninstall a data-bearing app, reset a family, or test
leave/removal/deletion as part of this feature check.

1. Create a feed and a sleep record, sync both devices, then edit each same record
   concurrently in both directions: iPhone A versus iPhone B, Watch versus its
   phone, and owner versus caregiver where the existing edit authorization permits
   it. Also race two members finishing the same live timer.
2. On the losing device verify the prompt identifies the current editor and shows
   current versus proposed start/end and milk amount. Check **Keep family version**,
   **Decide later**, and destructive **Replace with my change**; VoiceOver,
   Dynamic Type, Light/Night, Chinese/English and a small Watch must remain usable.
   A caregiver must not gain arbitrary permission to overwrite someone else's
   non-timer record.
3. While the replacement is pending, confirm the record list, daily totals,
   charts and Widget retain the server winner. After server acceptance plus a
   fresh snapshot, all surfaces must use the replacement and the record screen
   must show replacer, previous editor, time and before/current summary. Force a
   second concurrent edit and verify it requires a new review instead of silently
   rebasing.
4. Check offline/relaunch durability, phone-to-Watch receipt delivery, Watch
   discard/replace actions, sign-out/account switch while pending, and an older
   capability response. The older path must preserve the failed change for review
   but never expose an unverified replacement action. Record server-deployed,
   binary-built, Apple-processed and physical-device outcomes separately.

Prepared verification on this Mac: TypeScript and source tests, Watch/Widget
static tests, Swift package tests, .NET build and non-SQL API/DbUp tests pass.
SQL integration currently reports explicit skips because
`FAMILY_TEST_SQL_CONNECTION` is not configured; live deployment and physical
iPhone/Watch/Widget acceptance remain outstanding until the steps above are
deliberately performed.

### Family backup export — device acceptance (client only, 22 September 2026)

This supersedes earlier entries in this runbook that say family exports are
disabled. Current policy allows every active member to download confirmed server
records, while family-file import/restore remains disabled. In-app backup, care
help and privacy copy plus both READMEs describe the same boundary. External
saved/shared files are unencrypted, are not anonymized, and cannot be recalled
by logout, revocation or account/family deletion. The SQLite OS-backup exclusion
does not cover them. No App Store Connect text or externally hosted privacy
policy was published by this source update.

No Azure, SQL, Entra or Expo configuration change is required for this read-only
client feature. It uses the existing authenticated v2 snapshot endpoint; do not
start an EAS cloud build. The generated family file is **not** an import or a
server restore. Source changes still need a new signed native build for release
because OTA is disabled; a local Xcode Debug build with Metro is sufficient for
development checks.

1. **Location: a disposable family on two signed-in iPhones.** After creating
   the family from the reviewed admin seed, let the owner and a caregiver each
   open **My → Backup and restore**. Confirm both can tap **Download and export
   family backup** and see the system share sheet. Save into a private Files
   location for this test, then remove only these test copies when done. Do not
   export a real family's data into chat, Git, logs or test fixtures.
2. Add one safe test record on the other phone, wait for server confirmation,
   then export again. Verify the second JSON's `family.revision` and record set
   reflect the authorized server snapshot; inspect only synthetic data. Check
   a pending offline edit/conflict is absent and the screen states that clearly.
   Confirm the file includes profile, entries, care and extras but omits member
   emails, invitations and tokens.
3. Retry without network, after account switch/sign-out, and after removing the
   disposable member. No stale file should be offered when the fresh authorized
   request fails or its session changes. Confirm family mode offers **no import
   or restore** action. Test Chinese/English, both appearances, larger text,
   VoiceOver, and Files save/cancel. Opening a share sheet is not proof the file
   was saved; verify in Files. Do not delete the installed data-bearing app or
   restore production family data as a test.

As of this source change, automated tests cover validation and read/session
isolation; physical Files export and two-device acceptance remain outstanding.

## Coffee setup read-only follow-up — 22 September 2026

The existing App Store Connect Business page for Chao Wang was inspected without
changing or dismissing its open form. The visible Free Apps Agreement now says
**Pending User Info**, and **Legal Entity Compliance Screening** requests proof
of the legal entity name in English. This supersedes the earlier Free Apps
Agreement status, not the unverified product or Paid Apps Agreement state. No
current Paid Apps Agreement row was visible; do not treat it as Active. The
product catalog was not rechecked in this follow-up.

1. **Location: App Store Connect → Business → Agreements → Add info; existing
   team `A9974KXQ4G`.** The Account Holder privately completes Apple's existing
   compliance form: passport/national-ID evidence (the page specifies a 7 MB
   maximum), Birth Country, Birth City and the applicable Public Company choice.
   Do not copy identity documents or entered values into chat, Git or this
   runbook. Expected result: Apple accepts the submission for verification;
   separately recheck the warning and agreement status after Apple's review.
   Submission alone does not prove verification is complete. The page also
   requests a DSA trader declaration for EU distribution; the Account Holder
   must supply the correct status rather than assuming trader/non-trader.
2. **Location: the same Business → Agreements page.** Follow the existing
   commercial-readiness checklist above: Account Holder acceptance of the Paid
   Apps Agreement and private banking/tax completion. Verify Active status and
   absence of unresolved required information before claiming commerce ready.
3. **Location: Apps → My Little Days (`6809826484`) → Monetization → In-App
   Purchases.** Recheck the three exact existing-code product IDs before creating
   anything. Complete only owner-approved consumable prices, availability,
   localizations and review information. A$2.99/A$4.99/A$9.99 remain proposals,
   not approved or saved prices. Then perform the existing local-build,
   sandbox/TestFlight and first-consumable App Review steps above.

The current client already loads these IDs and StoreKit-localized prices when
the support screen opens; there is no additional Expo/Azure enable switch or
BuyMeACoffee.com integration. Product readiness still needs real sandbox
verification. This follow-up did not accept agreements, upload identity
documents, create products, modify prices, build, install, upload or publish.

## Coffee deferred for the recording/family-fixes release — 22 September 2026

The user chose to release the other features and fixes without coffee purchases.
`src/support/release.ts` now sets `SUPPORT_PURCHASES_ENABLED = false`. This
source-controlled gate hides the More entry in every locale, makes controller
actions inert, and does not load the iOS store adapter, connect to StoreKit,
register its foreground listeners, fetch products or process transactions.
A stale support route returns to More. The optional-purchase privacy paragraph
is also hidden; normal privacy information and contact help remain available.

Keep the three product IDs, translations, dependency and verified-transaction
implementation for later. No transaction is consumed or deleted by this gate;
unfinished StoreKit reconciliation is deferred until an enabled build. Existing
Apple products, agreements, prices and signing resources have not been changed.
This section supersedes the assumption in the earlier setup checklist that the
current client actively loads products. It does not affect an already installed
older build.

- **Current release location:** the existing Expo checkout/branch
  `feature/family-invitations`, using the existing Apple team `A9974KXQ4G` and
  project `@expo4chao/little-days`. Keep the source switch false, build locally,
  and verify More/Privacy in Chinese/English and light/dark on the signed device
  candidate. Expected: no coffee entry/page, product loading or purchase prompt;
  the recording, family, Watch and Widget acceptance checks remain required.
  Do not enable or submit coffee products as part of this fixes-only release.
- **Later re-enablement:** after the Account Holder completes the existing
  Apple agreement/product checklist and approves coffee release, change the
  source gate in a separate reviewed change and update its regression test.
  Verify sandbox purchases and unfinished-transaction recovery, then produce a
  new local signed build. Do not add an environment/remote activation path.

No Azure/API/SQL/Entra change or paid Expo build is required for this gate.
OTA remains disabled; a new native build and separate release acceptance are
needed to deliver it. This source change does not itself archive, install,
upload, publish or alter App Store Connect.

Local verification for this gate: `npm run verify` passed type checking and
686 tests; the full browser regression and iOS Hermes/web exports passed.
Provider tests exercise iOS/Android/web with store-module loading forbidden,
inert callbacks, stale-route recovery and conditional privacy copy. Browser
checks cover the Chinese/English hidden entry and preserved contact help.
These checks do not establish signed-device behavior or App Review acceptance.

## Local fixes-only release — TestFlight build 42, 22 September 2026

- **Frozen app source:** `6cb55d8febae3972022fe8b2a908accd3145c01d` on
  `feature/family-invitations`, including `fef491ec6170ab8b867c924688180f714e005863`
  (care-save confirmation and family-import privacy feedback) and the disabled
  coffee feature. Both commits were pushed through the GitHub plugin. An isolated
  `git archive` matched all 430 tracked source files before building; the only
  release configuration difference was the staged build number, incremented to
  **0.2.1 (42)**. Build 41 remains the older, unsubmitted local candidate. The
  repository build-number baseline is now 42; choose the next unused number for
  a future build rather than rebuilding/uploading 42.
- **Verification:** 686 unit tests, TypeScript, full browser regression and iOS
  Hermes/web exports passed. Fresh isolated-source native tests passed: Watch
  **22**, Widget **6**. [GitHub CI run 69](https://github.com/github4me/my-little-days/actions/runs/35722666872)
  passed both **TypeScript and browser** and **API and SQL integration** for
  `6cb55d8f...`.
- **Environment and signing:** the signed-in Expo owner was `expo4chao`, project
  `@expo4chao/little-days` / `a5210f78-8729-46d4-82a4-7d1d40d30ac6`.
  `eas config --platform ios --profile production` resolved Store distribution,
  production channel/environment and existing remote credentials. A production
  `eas env:exec` check matched all five public values in section 12.1, including
  demo `0`. No local secrets or `.env.local` were copied into the release source.
  Apple team `A9974KXQ4G`, existing distribution certificate and all three existing
  Store provisioning profiles were reused with `--freeze-credentials`.
- **Local archive:** EAS CLI `24.7.0` with `--local --non-interactive`,
  `EAS_NO_VCS=1` and `NODE_ENV=production`; Xcode `26.5` (`17F42`), Node
  `24.21.0`, CocoaPods `1.16.2`, Fastlane `2.240.1`. The previously documented
  Tahoe cached-tool workaround was already present; no certificate/profile or
  trust setting was changed. Build completed at about `2026-09-22T11:54:15Z`.
  Expo Doctor still reports the two documented maintenance gaps (legacy splash
  schema and ten package patch recommendations); dependencies were not changed
  inside this frozen release.
- **Signed artifact inspection:** `codesign --verify --deep --strict` passed for
  Phone `com.littledays.babylog`, Watch `com.littledays.babylog.watchkitapp` and
  Widget `com.littledays.babylog.widget`, each at **0.2.1 (42)**. Verified all
  twelve locale bundles, Watch companion, Widget extension point, production
  push, disabled debug access, Store/TestFlight entitlements, unexpired Store
  profiles and the App Group only on Phone/Widget. No Apple Pay entitlement.
  Embedded Hermes JavaScript is 4,510,965 bytes with the expected production
  endpoint/identity values; OTA remains disabled, runtime `0.2.1`, coffee gate
  false. This artifact does not need Metro to obtain its JavaScript bundle.
  IPA SHA-256:
  `0a38c618bcee50d7c6000d93ef4d3c2749e7bc3134b3a2007493e3eed87b2d54`.
- **Local recovery artifacts:** ignored files
  `artifacts/MyLittleDays-0.2.1-42.ipa`,
  `artifacts/MyLittleDays-0.2.1-42.dSYM.zip` and
  `artifacts/MyLittleDays-0.2.1-42.inspection.json`. Xcode Organizer retains
  `~/Library/Developer/Xcode/Archives/2026-09-22/MyLittleDays 2026-09-22 21.47.43.xcarchive`.
  Do not commit credentials, private build logs or these generated binaries.
- **Apple submission location:** App Store Connect → Apps → My Little Days
  (`6809826484`, `com.littledays.babylog`) → TestFlight → iOS → **0.2.1 (42)**.
  Upload directly using local `xcrun altool --upload-app`, the existing
  Expo-managed App Store Connect API key for team `A9974KXQ4G`, and a temporary
  owner-readable key file removed after the uploader exits. Expected: upload
  accepted, then Apple `VALID` processing and internal `IN_BETA_TESTING` status.
  Verify these independently through Apple's build and buildBetaDetail API;
  read existing group access with `betaGroups?filter[builds]=<build-id>` (Apple
  allows only one relationship filter here). Do not replace signing resources
  or create another Expo/Apple project.
- **Upload result:** Apple's local uploader returned **UPLOAD SUCCEEDED with no
  errors** at `2026-09-22T11:57:58Z`, delivery UUID
  `985a6b71-b789-4de9-a7ec-8357a934fb53`, for the exact inspected 16,951,888-byte
  IPA. The temporary upload key file was removed after success; EAS also removed
  its temporary signing keychain and imported profiles after the local build.
  No credential was committed or placed in `.env.local`.
- **Processing checkpoint (`2026-09-22T12:03Z`):** Apple's filtered builds API
  had not yet returned build 42 after the successful upload. Processing,
  compliance and tester availability are therefore **not yet verified**. Do not
  upload the same IPA again merely because initial ingestion has not appeared.
  Before declaring TestFlight ready, read back this build's Apple ID, `VALID`
  processing state, internal/external beta states and existing group access.
  Existing groups are `Team (Expo)` and `Early Birds` (internal, all builds),
  plus `Outside birds` (external); no group membership or Beta App Review
  submission was changed. The previous build 40 remains available while Apple
  processes the new upload.
- **Scope and acceptance:** no EAS cloud build/Workflow, EAS cloud submission,
  Azure/API/SQL/Entra deployment, IAP creation, agreement acceptance, tester
  invitation or public App Store release is part of this operation. Physical
  iPhone/Watch/Widget acceptance remains outstanding. Update over the existing
  installation via TestFlight, without uninstalling. Check cold launch with
  Metro stopped, Chinese/English and light/dark coffee hiding, care-save feedback,
  family export/import restrictions, synchronization, Watch recording and Widget
  refresh. Artifact inspection and Apple processing do not prove those behaviors.

## Compact calendar toolbar — local TestFlight build 43, 22 September 2026 UTC

- **Source:** `07ed2ed66feab247699df56c2ab0f65994cbeda5` on
  `feature/family-invitations`, committed and pushed through the GitHub plugin.
  Records calendar now groups the existing period/type controls in one 1-point
  semantic border with adaptive surface, 14-point corners and 4-point inset.
  Button order, labels/translations, 44-point targets, filtering and large-text
  fallbacks are unchanged. Coffee remains disabled. No API/schema change.
- **Local verification:** TypeScript and **689 tests**, full browser regression
  (including every selectable language's calendar toolbar at 320-point width),
  and six isolated Apple-guidance browser scenarios passed. The latter cover
  Chinese/English, 320/375/390/768 widths, light/dark and increased contrast.
  Light and dark screenshots were inspected. Fresh frozen-source Swift suites
  passed **22 Watch** and **6 Widget model** tests. The final test-log wording
  reports the dynamic scenario count rather than the obsolete capture count;
  this reporting-only follow-up does not change the archived app.
- **Remote verification:** [Family sharing CI](https://github.com/github4me/my-little-days/actions/runs/35736608635)
  passed both **TypeScript and browser** and **API and SQL integration** for the
  exact frozen app source `07ed2ed6...`.
- **Freeze and configuration:** all **431** tracked files in the isolated
  `git archive` matched the source SHA before building. EAS auto-increment changes
  only the staged iOS build number from 42 to **43**; version/runtime remain
  **0.2.1**, OTA disabled. Production readback again verified Expo owner
  `expo4chao`, project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Store distribution,
  channel/environment `production`, exact five public variables from section
  12.1 and demo `0`. Browser acceptance instead used an isolated no-service web
  export (`EXPO_NO_DOTENV=1`, empty public API/auth values); `.env.local` was not
  edited or copied into the release archive.
  The builder applies the existing `.easignore` exclusions for `server/` and
  `docs/FAMILY-SHARING-TECH-PLAN.md`. Expo prebuild rewrites only the generated
  copy's `android`/`ios` launch scripts to `expo run:android`/`expo run:ios`;
  dependency versions and lockfile must still match the frozen input. Account
  for these exact expected transformations when comparing builder inputs, not
  arbitrary missing files or package changes.
- **Build path:** local EAS CLI `24.7.0` with `--local --non-interactive
  --freeze-credentials`, `EAS_NO_VCS=1`, `NODE_ENV=production`. Same Xcode
  `26.5` (`17F42`), Node `24.21.0`, CocoaPods `1.16.2` and Fastlane `2.240.1`.
  Existing Apple team `A9974KXQ4G`, three Store profiles and certificate are
  reused. The previously documented Tahoe cached-tool workaround and Expo
  Doctor maintenance warnings remain; no dependency upgrade or signing-resource
  replacement is part of this UI release.
- **Archive and inspection result:** local build succeeded at about
  `2026-09-22T14:11:44Z` (23 September, 00:11 Melbourne). Strict deep signature
  verification passed for Phone, Watch and Widget, each **0.2.1 (43)**, using
  the same profile UUIDs as build 42. Verified all 12 locale bundles, companion
  and extension identifiers, Store profiles, production push, disabled debug
  access, App Group only on Phone/Widget, and no Apple Pay entitlement. The
  4,511,142-byte embedded Hermes bundle contains the new toolbar and expected
  production configuration; OTA is disabled and coffee remains off. Inspection
  matched all **431** staged tracked files and **353** packaged files, allowing
  only the exact transformations/exclusions above. IPA size: **16,952,163 bytes**;
  SHA-256 `7ff43985aa95e711f8a2dcb0a4f991d95bfdb690b71e607e5aae3e147739b0c8`.
  Ignored recovery files: `artifacts/MyLittleDays-0.2.1-43.ipa`,
  `artifacts/MyLittleDays-0.2.1-43.dSYM.zip` and
  `artifacts/MyLittleDays-0.2.1-43.inspection.json`. Xcode Organizer retains
  `~/Library/Developer/Xcode/Archives/2026-09-23/MyLittleDays 2026-09-23 00.02.28.xcarchive`.
  EAS removed its temporary signing keychain and imported provisioning profiles
  after the successful local build.
- **Apple location and sequence:** App Store Connect → Apps → My Little Days
  (`6809826484`) → TestFlight → iOS → **0.2.1 (43)**. After strict IPA signature,
  target/configuration and embedded-JavaScript checks, upload that exact file via
  local `xcrun altool` using the existing managed submission key. Then separately
  verify Apple's build ID/processing and beta states. Keep tester groups and
  agreements unchanged. The preflight now confirms previous build 42 is `VALID`
  and `IN_BETA_TESTING` internally/externally, with its existing three groups;
  this supersedes its earlier ingestion-pending checkpoint.
- **Upload result:** local `altool` returned **UPLOAD SUCCEEDED with no errors**
  at `2026-09-22T14:15:40Z` (23 September, 00:15 Melbourne), delivery UUID
  `0dbd42ea-dde9-449b-a65b-ae724e1f21fa`, for the exact inspected
  16,952,163-byte IPA. The temporary owner-readable submission key file was
  removed after upload. This is upload acceptance, not yet proof of Apple
  processing or tester availability; do not re-upload because ingestion takes
  time.
- **Initial processing checkpoint (`2026-09-22T14:16Z`):** the filtered Apple
  builds API had not yet listed build 43. Keep processing/compliance/tester access
  pending until a later readback reports this exact build's state. Existing build
  42 remains available; no tester groups, external review or public release were
  changed by this submission.
- **Acceptance boundary:** local archive/signature verification, Apple upload,
  processing, tester access and physical acceptance are distinct. No EAS cloud
  build/Workflow or cloud submission, infrastructure deployment, IAP enablement,
  new tester invitation or public App Store release is requested. The repository
  baseline is advanced to 43 to avoid build-number reuse. On the eventual signed
  TestFlight update, verify the toolbar in both appearances, Chinese/English,
  largest text sizes and VoiceOver, plus normal Phone/Watch/Widget recording and
  refresh. Do not uninstall a data-bearing app; physical acceptance is pending.

## Semantic care icons — EAS TestFlight build 45, 28 September 2026 UTC

- **Source and scope:** `625e52fb69d03e1150c20c31efce4777a65875a2`
  on `feature/family-invitations` was the exact cloud-build source. The release
  replaces ambiguous feed/growth icons, gives Watch and Widget semantic bottle
  and nappy symbols, and visually separates the Care section switcher from the
  care-record type grid. It contains no API, database, Entra, Azure, purchase or
  family-lifecycle change.
- **Verification before build:** TypeScript, the 293-test core suite and the
  focused family/auth/sync/notification/care/Apple/native-security suites passed.
  The 12-test Watch/Widget native source suite, full browser regression, web
  export and iOS export also passed. The macOS-only local prebuild check was not
  run on Windows; the EAS macOS builder subsequently compiled all native targets.
- **Resolved production configuration:** Expo owner `expo4chao`, project
  `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, bundle
  `com.littledays.babylog`, version/runtime **0.2.1**, Store distribution,
  channel/environment `production`, OTA disabled and demo flag `0`. All five
  production variables from section 12.1 were present. Existing certificate and
  all three provisioning profiles were reused with frozen credentials; no
  signing resource was replaced.
- **Build-number collision and recovery:** the first successful cloud artifact,
  EAS build `60b9d5cd-96e2-4ae2-8c22-11b5e412bb04`, used build **44** and
  fingerprint `14319b918c1e2d29c57df9f323489130058ee406`. Apple already had a
  different build 44 uploaded on 26 September, so submissions
  `e912dcae-9e27-44e7-944c-6cbb4b2e6db6` and
  `1db3a3da-c0aa-4225-936e-009a0ebcd3df` were rejected as duplicates. Do not
  identify the older Apple build 44 as this release. The repository baseline was
  advanced and the release rebuilt as 45.
- **Successful build and submission:** EAS build
  `ff1e0f1b-64fc-4222-b849-4699fd64b2c1` produced **0.2.1 (45)** from the source
  above with fingerprint `8b7fca8a8471731d0d3431d6fc759b7bd7022ee0` and
  completed at `2026-09-28T07:52:38.356Z`. Exact-build submission
  `4699b611-317f-4da6-bc3f-622f0eb0fefc` finished at
  `2026-09-28T07:57:10.768Z`. Apple readback for app `6809826484` reports
  `VALID`, internal `IN_BETA_TESTING`, external `READY_FOR_BETA_SUBMISSION` and
  not expired. Thus internal TestFlight is available; external Beta App Review
  has not been submitted or approved. Tester-group membership was not changed.
- **Cost and acceptance:** the first build showed 25 builds beyond included
  credits and USD 5 additional usage; the necessary replacement build showed 26
  and USD 7 respectively. No Azure/API/SQL/Entra deployment or public App Store
  release occurred. Physical iPhone, Watch and Widget acceptance remains
  outstanding: update the existing installation without uninstalling, then check
  the changed icons and Care hierarchy in light/dark, supported locales, Dynamic
  Type and VoiceOver. The committed iOS baseline is now **45** so the next EAS
  auto-increment starts above the accepted Apple build.

The following 26 September checkpoints predate build 45 and document the
locally built, different Apple build 44; retain both release histories.

## Connected-device local Release checkpoint — 26 September 2026

- **Location and scope:** this Mac's existing checkout and
  `ios/MyLittleDays.xcworkspace`; connected iPhone 11, iOS 26.1, Developer Mode
  enabled. The user unlocked the phone. Base SHA
  `38eeb4ee3cf83f63eb3396064ad6018faedb1e27` plus pending UI/Watch changes is a
  development test input, not a frozen release. Xcode 26.5 and the existing Apple
  Development identity/team `A9974KXQ4G` remained usable. No certificate/profile
  was replaced and no cloud build or upload was started.
- **Generation:** `NODE_ENV=production npx expo prebuild --platform ios
  --no-install --no-clean --skip-dependency-update react,react-native` reused the
  native directory. `pod install --deployment` succeeded. Verify generated Watch
  files against `watch/` so the 5 mL picker change reaches the native target;
  check Widget files too. Restore only the prebuild-generated `android`/`ios`
  package scripts to their prior values, preserving pending test-script edits.
- **Public configuration/cache correction:** validate section 12.1's existing
  `EXPO_PUBLIC_FAMILY_API_URL`, `EXPO_PUBLIC_ENTRA_TENANT_ID`,
  `EXPO_PUBLIC_ENTRA_CLIENT_ID`, `EXPO_PUBLIC_ENTRA_API_SCOPE` and
  `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. Never introduce a server secret or credential.
  An initial successful native build logged dotenv loading but contained
  `undefined` connection values left in cached transforms from the deliberately
  isolated empty-config verification export. The installed Expo `export:embed`
  code disables `--reset-cache` when `CI=1`; an explicit-environment rebuild with
  `CI=1` also retained that output. Neither bad artifact was installed.
- **Corrected build:** unset `CI` for the local command, explicitly pass the five
  approved public values plus `NODE_ENV=production`, `EXPO_NO_DOTENV=1` and
  `EXTRA_PACKAGER_ARGS='--max-workers 2'`, then run `xcodebuild -workspace
  ios/MyLittleDays.xcworkspace -scheme MyLittleDays -configuration Release
  -destination 'id=<connected device UDID>' -jobs 4 build`. Do not store the UDID
  here. Expected: the bundler reports a fresh cache and the **actual intermediate
  JS and signed Hermes bundle** contain the expected URL/tenant/client/scope,
  not just the environment log. This check passed after the fresh rebuild.
- **Inspection:** `codesign --verify --deep --strict` passed. Phone, embedded
  Watch and Widget matched their original bundle IDs, team, `0.2.1 (43)`, valid
  development profiles including this device, and 12 localization bundles each.
  Phone/Widget retained `group.com.littledays.babylog.widgets`; no Apple Pay
  entitlement was added. `Expo.plist` has `EXUpdatesEnabled=false`.
  `main.jsbundle` is 4,546,235-byte Hermes bytecode, SHA-256
  `af7c14294321cdc0d90edeaf4e86bf912c8cd73db6ba1395dd6c9992b26bb8bd`.
  Build logs have nonblocking dependency/compiler warnings, not zero warnings.
- **Install and launch:** use `xcrun devicectl device install app --device
  <connected CoreDevice identifier> <built MyLittleDays.app>` to update in place,
  then `xcrun devicectl device process launch --device <same identifier>
  com.littledays.babylog`. Installation and launch succeeded at approximately
  `2026-09-26T10:46:22Z`; filtered inventory reports `0.2.1 (43)` and the same
  process was still present about 23 seconds later. No app uninstall, family-data
  export/reset, Metro start or interruption of another project's 8081 service
  occurred.
- **Acceptance boundary:** this Release-configuration app embeds JS but is signed
  for device development, not App Store distribution. Its local build number 43
  does not replace or update the older TestFlight 43. A future TestFlight release
  needs a reviewed frozen source/configuration, an unused build number and the
  existing App Store signing/archive/upload checks. Still require user-visible
  loading and data-preservation confirmation, native alert/keyboard/Dynamic Type/
  VoiceOver and Chinese/English light/dark review, paired Watch installation,
  5 mL choice/sync and Widget placement/refresh. Do not infer those results from
  signatures, embedded products or a running phone process.

## UI/Watch corrections — local TestFlight build 44, 26 September 2026

- **Authority/source:** the user requested TestFlight submission after completion.
  No Git commit/push was requested in this turn. Freeze the reviewed working-tree
  changes with a separate temporary index, preserving the real index and all
  unrelated files: base commit `38eeb4ee3cf83f63eb3396064ad6018faedb1e27`, Git
  **tree** `11e68a7e3a9759436ef77f63a2ecc4fa1eaf947c`, **443** files. Do not call
  this tree a published commit. An isolated archive matched every frozen blob;
  pending skill/hook configurations, `.env.local`, private work and credentials
  were excluded. Source manifest is ignored under `work/testflight-20260926/`.
- **Scope/verification:** includes sleep/summary/growth chart accessibility and
  collision fixes, translated editor-exit confirmation, recording terminology,
  accessible record action names, fully visible statistics ranges and the Watch
  5 mL selector. Coffee stays off. Fresh frozen-source `npm ci`, TypeScript and
  **716** tests passed; full browser regression, **10** Apple/UI and **12** sleep
  chart scenarios passed. Fresh Swift suites passed **24 Watch**, **6 Widget**.
  No new GitHub CI, backend/SQL deployment, family-data test or public release.
- **Live preflight:** Expo owner `expo4chao`, project
  `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, production profile with Store distribution,
  production channel/environment and remote existing credentials. A names-only
  filtered read compared all five public production fields with section 12.1,
  including demo `0`, without printing unrelated variables. Existing managed ASC
  submission key belongs to Apple team `A9974KXQ4G`; no replacement was created.
  Apple app `6809826484` matches `com.littledays.babylog`. Apple latest build 43
  is `VALID` and internal `IN_BETA_TESTING`, external `BETA_APPROVED`; its three
  existing groups remain unchanged. EAS cloud build history ends at 40, so use
  Apple history and retained local artifacts too when choosing a build number.
- **Local build:** stage auto-incremented **43 → 44**; version/runtime remain
  **0.2.1**, OTA disabled. EAS CLI **24.7.0** `--local --non-interactive
  --freeze-credentials --clear-cache`, `EAS_NO_VCS=1`, `NODE_ENV=production`,
  `EXPO_NO_DOTENV=1`, approved public values and 2 bundling workers were used.
  Existing cached Tahoe certificate-presence workaround remains in place; no
  certificate/profile/trust change was made. Xcode **26.5**, Node **24.21.0**,
  CocoaPods **1.16.2**, Fastlane **2.240.1**. Prebuild/package scripts and the
  build-number increment were the only accepted source transformations; all
  **365** packaged frozen-source files matched, with the existing 78 exclusions.
  Fresh-cache bundling avoided the empty-config cache problem above. Expo Doctor
  retained its documented maintenance warnings; no dependency upgrade was made.
- **Artifact acceptance:** archive/export succeeded and `codesign --verify
  --deep --strict` passed for all three products. Phone, Watch and Widget each
  **0.2.1 (44)** reuse the exact build-43 Store profile UUIDs; Store/TestFlight
  entitlements, `get-task-allow=false`, production push, companion/extension IDs,
  unexpired profiles, 12 locale bundles and App Group only on Phone/Widget passed.
  No Apple Pay entitlement. Actual Hermes is **4,546,266 bytes**, contains the
  expected URL/tenant/client/scope, runtime `0.2.1`, OTA off and coffee off.
  SHA-256 **`3c59ebe9b96a1204166505f6d6ae6692e5af1022b96a23ba29403bbd0a824a96`**
  identifies the **16,981,073-byte** IPA. Phone, Watch and Widget dSYM UUIDs match
  the corresponding exported Mach-O binaries.
- **Recovery:** ignored `artifacts/MyLittleDays-0.2.1-44.ipa`,
  `.dSYM.zip`, `.inspection.json`, `.upload.json` and `.apple-state.json`; Xcode
  Organizer retains
  `~/Library/Developer/Xcode/Archives/2026-09-26/MyLittleDays 2026-09-26 21.01.56.xcarchive`.
  Preserve these plus the frozen tree/manifest, not credentials. Workspace
  `app.json` baseline now records 44 to prevent future build-number reuse.
- **Apple upload:** location App Store Connect → Apps → My Little Days
  (`6809826484`) → TestFlight → iOS → **0.2.1 (44)**. The existing managed key
  was used only in memory for readback, and in an owner-readable temporary file
  for local `xcrun altool --upload-app`. File/directory were removed after the
  uploader exited. **UPLOAD SUCCEEDED with no errors** at
  `2026-09-26T11:09:12Z`, delivery UUID
  `b18e00e9-09e8-4577-a534-cd8954a45e11`, for the exact inspected hash. EAS removed
  its temporary signing keychain and imported profiles; the existing Apple
  Development identity remained valid. No EAS cloud submission was used.
- **Initial Apple processing (`2026-09-26T11:10:06Z`):** filtered build readback
  had not yet listed 44. This is ingestion pending, not a reason to re-upload.
  Require the exact app/build ID, `VALID`, beta states and existing group access
  before declaring tester availability. Do not change agreements, review settings
  or tester groups to make the check look successful.
- **Final Apple processing (`2026-09-26T11:12:11Z`):** app `6809826484`, version
  `0.2.1`, build **44**, Apple build ID
  `b18e00e9-09e8-4577-a534-cd8954a45e11` returned `processingState=VALID` and
  `internalBuildState=IN_BETA_TESTING`. Existing internal groups **Team (Expo)**
  and **Early Birds** have this build; no group/tester changes were made.
  `externalBuildState=READY_FOR_BETA_SUBMISSION`; **Outside birds** is not
  assigned to 44. External Beta App Review submission remains a separate action
  and was not performed. No duplicate upload was needed.
- **Cleanup:** after verifying the retained IPA hash, dSYMs, logs, manifest and
  Xcode archive, removed only this operation's isolated source/build directories
  (approximately 4.5 GB), IPA unpack directory and separate temporary Git index.
  The repository index, original working-tree changes and retained release
  artifacts are unchanged. Temporary build copies are rebuildable from the
  frozen Git tree; the signed archive and debug symbols remain available.
- **Physical boundary:** native build/signatures and upload do not confirm UI
  loading, previous data preservation, native alert/keyboard/Dynamic Type/
  VoiceOver, Chinese/English appearances, paired Watch 5 mL choice/sync or Widget
  refresh. Those remain independent device acceptance items; no Simulator,
  uninstall, data reset, family-record export or destructive flow was used.

## Reconciled UI/Watch release — local TestFlight build 46, 28 September 2026 UTC

- **Source and scope:** existing remote `feature/family-invitations` build-45 tip
  `6ee4de3abacb9ec74baa187eca07b9ce6edecf55` plus reviewed local UI/Watch/test/
  documentation work produced GitHub commit
  `dc15fb8cbbad78ba59ad2f8ea4781b840423a4c8`, tree
  `cce7be0a9ea60b8eef1d7e2243d2fdda9fde87d9`. The original local work was kept
  in recoverable Git stashes during reconciliation. Unrelated `.claude/`,
  `.codex/`, `.impeccable/` and `.github/hooks/` remain local and were not
  published. No API/SQL/Entra/Azure/IAP data change or public App Store release.
  The source contains the remote semantic Phone/Watch/Widget icons and Care
  hierarchy plus the local charts, summaries, translations, editor safeguards
  and Watch 5 mL selection. Coffee remains disabled.
- **Local preflight:** target App Store Connect → Apps → My Little Days
  (`6809826484`) → TestFlight → iOS. Apple already had valid `0.2.1 (45)`; a
  filtered read confirmed build **46** was unused. Expo owner `expo4chao`,
  project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, production Store profile,
  channel/environment, five approved public variables and demo `0` matched.
  Original team `A9974KXQ4G`, distribution certificate and three Store profiles
  were reused; no new credentials, testers, groups or agreements were created.
- **Verification:** merged `npm run verify`, browser regression, Apple/UI and
  sleep-chart scenarios, isolated Web export, Watch Swift **24** and Widget-model
  **6** passed. The Git archive's **444** files matched the published blob hashes.
  An initial local CLI preflight stopped before Xcode because the fresh archive
  had no installed modules; `npm ci` in that isolated archive resolved it. The
  successful build retained **366** source files after existing `.easignore`
  exclusions, all checked against the commit; only the expected 45 → **46**
  auto-increment and Expo prebuild script transformations were accepted.
- **Local build:** this Mac's Xcode **26.5**, Node **24.21.0**, EAS CLI **24.7.0**
  `--local --non-interactive --freeze-credentials --clear-cache`, fresh bundling,
  `CI` unset, `EXPO_NO_DOTENV=1` and explicit reviewed public values. No EAS cloud
  build, cloud Workflow or cloud submission was used. Signed Xcode archive:
  `~/Library/Developer/Xcode/Archives/2026-09-28/MyLittleDays 2026-09-28 20.57.38.xcarchive`.
  `codesign --verify --deep --strict` passed for Phone, Watch and Widget, all
  **0.2.1 (46)**. Same Store profile UUIDs as builds 43/44; 12 localizations each,
  production push, companion/extension IDs, App Group on Phone/Widget only,
  disabled OTA and no Apple Pay entitlement. The actual **4,548,295-byte** Hermes
  bundle contains the expected URL/tenant/client/scope and runtime `0.2.1`;
  support purchases remain off. Phone/Watch/Widget dSYM UUIDs match their
  exported Mach-O files.
- **Artifact and upload:** ignored recovery files include
  `artifacts/MyLittleDays-0.2.1-46.ipa`, `.dSYM.zip`, `.inspection.json`,
  `.upload.json`, `.apple-state.json`, `.build.log` and `.xcode.log`.
  The **17,002,892-byte** IPA SHA-256 is
  `fa290558b3c42551f89cfe7a6a4c4c7be23ba669194b2074159f695652cf796c`.
  Local `xcrun altool` using the existing managed submission key returned
  **UPLOAD SUCCEEDED with no errors** at `2026-09-28T11:05:46Z`, delivery UUID
  `99594bcc-404b-498f-b5e1-4c4ee5b99083`. The temporary private-key file was
  deleted; EAS removed its temporary signing keychain/profiles. Do not re-upload
  while Apple ingests this exact build.
- **Initial Apple readback (`2026-09-28T11:06:55Z`):** filtered build query did
  not yet list 46. Require the exact app/build ID, `VALID`, beta status and group
  assignment before claiming TestFlight availability. Existing build 45 remains
  usable. This upload does not establish installed iPhone, paired Watch or Widget
  behavior, data preservation, Dynamic Type or VoiceOver acceptance.
- **Final Apple readback (`2026-09-28T11:09:25Z`):** app `6809826484`, version
  `0.2.1`, build **46**, Apple build ID
  `99594bcc-404b-498f-b5e1-4c4ee5b99083` is `processingState=VALID`, internal
  `IN_BETA_TESTING` and external `IN_BETA_TESTING`. Existing **Team (Expo)** and
  **Early Birds** internal groups and **Outside birds** external group have this
  build. No group/tester change, duplicate upload or separate external-review
  submission occurred during this operation; no public App Store release.
- **Cleanup and device boundary:** after checking the retained IPA hash, symbols,
  logs, source manifest, archive and Apple state, remove only this operation's
  isolated source/build (approximately 4.5 GB) and IPA unpack directories. The
  signed IPA, dSYMs, Xcode archive and documentation remain. Update the existing
  TestFlight installation without uninstalling to verify cold launch, previous
  data, chart/summary labels, editor exit, Watch 5 mL/sync, Widget refresh,
  Chinese/English and light/dark, large text and VoiceOver. None of those
  on-device results are implied by archive or TestFlight availability. The
  repository iOS build baseline is now **46** to prevent reuse.

## Care-order correction — local TestFlight build 47, 29 September 2026 Melbourne

- **Source and destination:** isolated `git archive` of remote `master` SHA
  `8f539074e1d09dbfab77b8a342dc324cff5bac43` (tree
  `4a8f4d9b5e7a79cdf046849ea08d4435edc667a3`), which includes the Care
  selector-before-month recommendation fix `360f053`. The feature branch had the
  same tree. App Store Connect app `6809826484`, bundle
  `com.littledays.babylog`, existing Apple team `A9974KXQ4G`, Expo project
  `a5210f78-8729-46d4-82a4-7d1d40d30ac6`. No Azure, SQL, Entra, IAP,
  public App Store or family-data change.
- **Verification and build:** `npm ci`, `npm run verify`, Watch Swift **24** and
  Widget **7** tests passed in the frozen source. Local Xcode **26.5** / EAS CLI
  **24.7.0** `--local --freeze-credentials --clear-cache` production Store build,
  explicit approved public values and demo `0`, no EAS cloud build/submission.
  The staged build number auto-incremented **46 → 47**; version/runtime remain
  **0.2.1**, OTA disabled. Existing certificate and Phone/Watch/Widget Store
  provisioning profiles were reused. Archive:
  `~/Library/Developer/Xcode/Archives/2026-09-29/MyLittleDays 2026-09-29 09.47.34.xcarchive`.
- **Artifact:** Phone, Watch and Widget are each **0.2.1 (47)**, with expected
  bundle IDs and valid deep/strict code signatures. Phone has production push;
  Phone/Widget have `group.com.littledays.babylog.widgets`; all three have
  `get-task-allow=false`; no Apple Pay entitlement. Twelve locale bundles and
  the Hermes bundle's production URL/tenant/client/scope were checked. Phone,
  Watch and Widget dSYM UUIDs match their binaries. Retain ignored
  `artifacts/MyLittleDays-0.2.1-47.ipa` (**17,005,418 bytes**, SHA-256
  `08e7a579b34c57d48844bd9967556bbda93c5eff53878eb3ade86e075e70493c`),
  `.dSYM.zip`, `.build.log` and `.upload.log`.
- **Apple delivery:** local `xcrun altool --upload-app` using the existing
  EAS-managed submission key returned **UPLOAD SUCCEEDED with no errors** at
  `2026-09-28T23:58:19Z`, delivery/build ID
  `509bc164-845f-4ef0-85da-28aee72f5ce2`; its owner-readable temporary key
  file was removed. Apple readback confirms processing **VALID**, internal
  **IN_BETA_TESTING** in the unchanged `Team (Expo)` and `Early Birds` groups.
  Build 47 was added only to the existing `Outside birds` external group, as
  build 46 had been. External Beta App Review was submitted and Apple readback
  confirms **APPROVED** / **IN_BETA_TESTING**, with build 47 present in all three
  existing groups. No duplicate upload, new testers/groups, new signing assets
  or public App Store release.
- **Device acceptance still open:** TestFlight installation on the connected
  iPhone, preservation of existing data, Care layout in Chinese/English and
  light/dark/small screens, paired Watch and Widget behavior, and accessibility
  were not demonstrated by archive/upload. Do not uninstall the data-bearing
  app to test. The source build-number baseline is advanced to **47** to avoid
  reuse on the next local release.

## Local TestFlight build 48 — 29 September 2026 Melbourne

- **Frozen source:** branch `feature/family-invitations`, base HEAD
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf` plus the in-progress tracked
  source changes and the two new code files
  `src/family/familyPushFeature.ts` and
  `src/locales/sharedReminderOverrides.ts`. The frozen tracked diff SHA-256 was
  `8f5886826deaa939e3a0b8271c56be3d3445b0fe9a70adb4b86de383125436d3`;
  the new-file SHA-256 values were respectively
  `cf304eb875e58cfa25a914c6a5ac918ead62e33ae2f2eaef7299c7554f692d18`
  and `b975a94b057a6cf367695d7b4307c589326ae4700a1864259952ed2b00972f97`.
  This TestFlight binary is **not** attributable to a single committed SHA;
  unrelated local agent configuration was excluded. The staged build number
  auto-incremented **47 → 48**; repository `app.json` was then advanced to 48
  to prevent a subsequent reuse.
- **Verification and local build:** `npm ci`, `npm run verify`, Watch Swift
  **24** tests, Widget **7** tests, iOS Watch prebuild checks, sleep-chart
  tests, web export, browser flows and Apple-guidance browser flows passed.
  The latter test was aligned with the intended initially collapsed Notes
  disclosure. Local EAS CLI **24.7.0** / Xcode production Store build used
  `--local --freeze-credentials --clear-cache`, the existing Phone/Watch/Widget
  signing assets, the verified production public values and demo `0`; no EAS
  cloud build or submission. Archive:
  `~/Library/Developer/Xcode/Archives/2026-09-29/MyLittleDays 2026-09-29 15.50.38.xcarchive`.
- **Artifact:** retained ignored `artifacts/MyLittleDays-0.2.1-48.ipa`
  (**17,007,950 bytes**, SHA-256
  `6b12b8b3366b697d58372c26d2d4dbc081e0cd1f664e85783c93e3e15fcbe802`),
  `.dSYM.zip`, `.build.log`, `.validation.log` and `.upload.log`. Also retained
  a dependency-free frozen `artifacts/MyLittleDays-0.2.1-48.source.tar.gz`
  (**1,958,332 bytes**, SHA-256
  `7ff3d59668de7ae22b6f367d88d40a73adb5f0709a50b03c7ddb001f279f77f7`)
  because the build includes uncommitted work. Phone, Watch and Widget are
  each **0.2.1 (48)** with expected bundle IDs, matching dSYM UUIDs and valid
  deep/strict code signatures; the dSYM zip passed an integrity check. Phone
  has production push, Phone/Widget retain the App Group, all
  targets disable debug entitlement, and there is no Apple Pay entitlement.
  Twelve locale bundles, the production URL/identity values in Hermes and
  disabled OTA were verified. The signed bundle is embedded and does not need
  a development packager.
- **Apple delivery and availability:** local Apple validation returned
  **VERIFY SUCCEEDED with no errors**; direct `xcrun altool` upload returned
  **UPLOAD SUCCEEDED with no errors** at about `2026-09-29T06:03:37Z`,
  delivery/build ID `1782800f-1204-402b-a7d2-422592c5c637`. Apple readback
  at `2026-09-29T06:11Z` confirms app `6809826484`, build **48**
  `processingState=VALID`, internal and external
  `IN_BETA_TESTING`, and Beta App Review **APPROVED**. The existing internal
  `Team (Expo)` and `Early Birds` groups received the build automatically.
  Only the existing `Outside birds` external group was linked, then this build
  was submitted for external Beta App Review; no testers, groups, credentials,
  signing profiles or public App Store release were created or replaced.
- **Remaining acceptance:** update the existing TestFlight installation on a
  physical iPhone **without uninstalling**; verify preserved family data,
  offline edits/re-authentication, changed recording/reminder flows, paired
  Watch and Widget, both languages/appearances, small-screen layout and large
  text/VoiceOver. Apple processing and group access do not establish those
  on-device results. The short-lived copy of the existing App Store Connect
  key was removed after final readback. The temporary build source and IPA
  unpack directories were removed after retaining the source archive, signed
  IPA, symbols, logs and Xcode archive for recovery; no working-tree source or
  installed app was deleted.

## Local TestFlight build 49 — 29 September 2026 Melbourne

- **Frozen source:** branch `feature/family-invitations`, base HEAD
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf` plus the in-progress
  tracked source changes, including the WatchConnectivity startup fix, and
  `src/family/familyPushFeature.ts` and
  `src/locales/sharedReminderOverrides.ts`. The frozen tracked diff SHA-256
  was `9f6fbd6d643cf9a4e79de5b41acde5c8558ccde6dd064f5e0d7f6600bc4070fe`;
  new-file SHA-256 values were respectively
  `cf304eb875e58cfa25a914c6a5ac918ead62e33ae2f2eaef7299c7554f692d18`
  and `b975a94b057a6cf367695d7b4307c589326ae4700a1864259952ed2b00972f97`.
  The binary is **not** attributable to a single committed SHA. Unrelated
  local agent configuration and secrets were excluded. EAS auto-incremented
  the staged build number **48 → 49**; repository `app.json` was then advanced
  to 49 to prevent reuse.
- **Verification and build:** `npm ci`, `npm run verify`, Watch Swift **24**
  tests and two-pass iOS Watch prebuild checks passed in the frozen source.
  The preceding device-targeted Xcode compile passed, but build 49 was not
  installed on a phone. Local EAS CLI **24.7.0** / Xcode Store build used
  `--local --freeze-credentials --clear-cache`, the existing Phone/Watch/Widget
  signing assets, verified production public API/identity values and demo `0`.
  OTA remained disabled; no EAS cloud build or submission was started. Archive:
  `~/Library/Developer/Xcode/Archives/2026-09-29/MyLittleDays 2026-09-29 17.09.04.xcarchive`.
- **Artifacts:** retained ignored
  `artifacts/MyLittleDays-0.2.1-49.ipa` (**17,009,211 bytes**, SHA-256
  `6a65dce235f73e3ce37e94dbb222b2242093de7057adcd177af0a8d28ea45f27`),
  `.dSYM.zip`, `.build.log`, `.validation.log`, `.upload.log`, and a frozen
  dependency-free `.source.tar.gz` (**1,960,550 bytes**, SHA-256
  `792aa95e2353687170e9e49dd919b7d041519c026786ae75b2c24c13df3d5b03`).
  Phone, Watch and Widget are each **0.2.1 (49)** with expected bundle IDs,
  matching dSYM UUIDs and valid deep/strict code signatures. Phone retained
  production push; Phone/Widget retained the App Group; all targets had
  `get-task-allow=false` and no Apple Pay entitlement. Twelve locale bundles,
  embedded production URL/identity values and disabled OTA were verified.
  The embedded JavaScript bundle does not need a development packager.
- **Apple delivery:** local `xcrun altool` validation and direct upload returned
  **VERIFY SUCCEEDED** and **UPLOAD SUCCEEDED**, each with no errors. Apple
  delivery/build ID is `d225124b-50c4-4228-9c8b-b0707ece120b`. App Store
  Connect readback confirms build **49** `processingState=VALID`, Beta App
  Review **APPROVED**, and both internal and external
  `IN_BETA_TESTING`. It is in the unchanged internal `Team (Expo)` and
  `Early Birds` groups and existing external `Outside birds` group. No new
  testers, groups, credentials, signing profiles or public App Store release
  were created. The owner-readable temporary copy of the existing App Store
  Connect key was removed after final readback.
- **Acceptance still open:** update the existing TestFlight installation on
  the physical iPhone **without uninstalling** and check startup/crash
  resolution, preserved family data, offline edits/re-authentication, paired
  Watch and Widget, Chinese/English, light/dark, smaller screens and
  accessibility text sizes. Upload and Apple approval do not prove those
  device behaviors. Temporary build source and IPA unpack directories were
  removed after retaining the source archive, signed IPA, symbols, logs and
  Xcode archive; the working-tree source and installed app were not deleted.

## Local TestFlight build 50 — 30 September 2026 Melbourne

- **Frozen source and destination:** branch `feature/family-invitations`, base
  HEAD `43e7885257cd18c9d97ad2766c6124a6aec4aadf` plus the then-current
  tracked changes and four untracked source/test files:
  `modules/watch-bridge/Tests/WatchReceiptPolicyTests.swift`,
  `modules/watch-bridge/ios/WatchReceiptPolicy.swift`,
  `src/family/familyPushFeature.ts` and
  `src/locales/sharedReminderOverrides.ts`. Local agent configuration,
  `.env.local`, generated native directories and binaries were excluded.
  This release is **not attributable to one committed SHA**; the frozen
  pre-auto-increment source archive is
  `artifacts/MyLittleDays-0.2.1-50-source.tgz` (1,972,737 bytes, SHA-256
  `5d7056e51b96d3e496af6f088f8ab8937ac2ff029742ff073af3482dff65c1c3`).
  EAS staged `app.json` build number **49 → 50**; the repository baseline was
  advanced to 50 after export to prevent build-number reuse.
- **Local verification:** `npm run verify`, 28 Watch Swift tests, 10 Widget/Watch
  bridge Swift tests, the EAS post-install Watch hook, and the Release Xcode
  archive all passed. EAS CLI **24.8.0** built `production` locally with
  `--freeze-credentials --clear-cache`; no EAS cloud build or cloud submit was
  used. The existing Expo project, Apple Team `A9974KXQ4G`, one distribution
  certificate and three existing Store profiles were reused. The five
  production public URL/identity/demo settings matched the recorded values;
  the bundle was built with a fresh Metro cache and no local dotenv file.
  Archive: `~/Library/Developer/Xcode/Archives/2026-09-30/MyLittleDays 2026-09-30 07.36.42.xcarchive`.
- **Artifact acceptance:** `artifacts/MyLittleDays-0.2.1-50.ipa` is 17,034,913
  bytes, SHA-256
  `1597e3dce8922797a8917e741a274197ff850c0545d4b842c48ff160c942a425`.
  Phone, Watch and Widget are each **0.2.1 (50)** with expected bundle IDs,
  `codesign --verify --deep --strict` success and matching dSYM UUIDs. The
  retained `artifacts/MyLittleDays-0.2.1-50.dSYM.zip` passed ZIP integrity.
  Phone has production push; Phone/Widget have the App Group; Watch does not.
  All disable `get-task-allow` and none has an Apple Pay entitlement. All three
  have 12 locale bundles. Actual embedded Hermes bytecode contains the
  production API URL, tenant/client IDs and scope; Expo.plist has
  `EXUpdatesEnabled=false`, runtime `0.2.1`. No Metro server is needed.
- **Apple upload:** App Store Connect → Apps → My Little Days (`6809826484`,
  `com.littledays.babylog`) → TestFlight → iOS → **0.2.1 (50)**. Local
  `xcrun altool` validation returned **VERIFY SUCCEEDED** and direct upload
  returned **UPLOAD SUCCEEDED**, both without errors at
  `2026-09-29T21:47:56Z`; delivery UUID
  `4b94f2d6-e925-436d-8e56-d971ac46764e`. The short-lived owner-readable
  copy of the existing Expo-managed App Store Connect key was removed after
  upload; no key or token was stored in this repository. Redacted local
  validation/upload logs are retained in ignored `artifacts/`.
- **Apple processing and acceptance:** The first readback showed build 49 while
  Apple ingested the new upload. At `2026-09-29T21:51Z`, the same app's build
  **50** was `processingState=VALID`, `internalState=IN_BETA_TESTING`,
  `externalState=READY_FOR_BETA_SUBMISSION` and not expired. This establishes
  availability to existing internal testers, **not** external Beta approval;
  no external group/review submission or tester change was made in this task.
  Check the external state separately before offering build 50 to external
  testers. Update the existing TestFlight install on a connected physical
  iPhone **without uninstalling or clearing family data**. Startup,
  family/offline sync, Watch, Widget and changed Care/Records UI remain device
  acceptance tasks until checked.

## Local TestFlight build 51 — 30 September 2026 Melbourne

- **Frozen source:** branch `feature/family-invitations`, base HEAD
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf` plus the current tracked
  changes and four untracked source/test files (Watch receipt policy Swift
  source/test, family push feature gate, shared reminder locale overrides).
  The Watch Digital Crown milk control is included. This binary is **not
  attributable to one committed SHA**. Agent configuration, `.env.local`,
  generated `ios/`, dependencies and artifacts were excluded. The
  dependency-free pre-auto-increment source archive is ignored
  `artifacts/MyLittleDays-0.2.1-51-source.tgz` (1,975,628 bytes, SHA-256
  `05c74e23e85d6dd77342320c674bc3d038755f31001d96131f77e8ba527200f5`).
  EAS staged build number **50 → 51**; repository `app.json` was advanced to
  51 after export so the next build does not reuse it.
- **Local verification and build:** `npm ci`, `npm run verify`, Watch Swift
  **28** tests, Widget/Watch bridge Swift **10** tests, the two-pass clean iOS
  Watch prebuild and the EAS post-install hook passed. EAS CLI **24.8.0**
  built the `production` profile locally using `--freeze-credentials
  --clear-cache` and the existing Phone/Watch/Widget Store profiles and
  distribution certificate. The production public API URL, tenant/client
  IDs, scope and demo `0` matched read-only EAS environment checks; dotenv
  was disabled. No EAS cloud build or submit was used. Xcode archive:
  `~/Library/Developer/Xcode/Archives/2026-09-30/MyLittleDays 2026-09-30 08.43.45.xcarchive`.
  Expo Doctor repeated the known legacy splash schema and SDK patch-version
  advisories; these did not block the signed archive.
- **Artifact acceptance:** ignored `artifacts/MyLittleDays-0.2.1-51.ipa`
  (17,054,610 bytes, SHA-256
  `098aa3ada28a3302f86952bccaa9bce46a1349e63b74d29a4ba5c530d4ca7524`).
  Phone, Watch and Widget are each **0.2.1 (51)** with the expected bundle
  IDs, 12 locale bundles, valid deep/strict signatures and matching dSYM
  UUIDs. The retained `artifacts/MyLittleDays-0.2.1-51.dSYM.zip` passed ZIP
  integrity. Phone has production push; Phone/Widget share the App Group;
  Watch does not. All targets disable `get-task-allow`; none has Apple Pay
  entitlement. Embedded Hermes contains the production API URL and identity
  configuration; Expo.plist has `EXUpdatesEnabled=false`, runtime `0.2.1`.
- **Apple delivery:** App Store Connect → Apps → My Little Days (`6809826484`,
  `com.littledays.babylog`) → TestFlight → iOS → **0.2.1 (51)**. The existing
  Expo-managed App Store Connect key for team `A9974KXQ4G` was used only via
  a temporary owner-readable local file, which was removed after upload.
  Local `xcrun altool` returned **VERIFY SUCCEEDED** at
  `2026-09-29T22:52:40Z` and **UPLOAD SUCCEEDED** at
  `2026-09-29T22:54:43Z`; delivery UUID
  `7d5cc05a-9801-445d-bee4-bc56d7eff265`. Redacted validation/upload
  logs are retained in ignored `artifacts/`. No Apple project, signing
  profile, tester or group was created or replaced.
- **Processing and device acceptance:** Apple's initial readback still listed
  build 50 while build 51 was being ingested. A subsequent live readback at
  `2026-09-29T22:58Z` showed build **51** `processingState=VALID`,
  `internalState=IN_BETA_TESTING`, `externalState=READY_FOR_BETA_SUBMISSION`,
  and not expired. Existing internal testers can receive the build; external
  Beta App Review has **not** been submitted for 51. Update the existing
  TestFlight install on a physical iPhone **without uninstalling or clearing
  family data**; check startup, offline/family reconciliation, paired Watch,
  Digital Crown input and Widget. Those device behaviors are not proven by
  signing, validation or upload.

## Local TestFlight build 52 — 2 October 2026 Melbourne

- **Release input:** `feature/family-invitations`, base HEAD
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf` plus current application work,
  frozen as Git tree `0495f955ecb15876cdf79b2d622768e75522d490` using an
  alternate index. This is a source snapshot, **not a new commit or Git push**.
  All 453 files matched the frozen input; 375 packaged files matched inside
  the actual local builder, permitting only the expected build-number and
  prebuild script changes. Agent configuration, local environment files,
  generated native directories and artifacts were excluded. Retained source:
  `artifacts/MyLittleDays-0.2.1-52-source.tgz`, 1,920,585 bytes, SHA-256
  `4d11adf7d09331c211938789128e148595863bbfcee5e89d0f8a9764a128a1c0`.
- **Delta from 51:** collapsible Daily rhythm below Overview, seven equal-width
  narrow date columns, true sleep intervals and centered feed dots, complete
  day details/paging/localization; Watch milk Save/Start buttons now have
  consistent full-width prominent styling. Server, infrastructure, family
  protocol, native bridge, widget and dependency lockfile are unchanged from
  build 51. No API/SQL deployment is required by this delta.
- **Preflight and checks:** live Apple latest was 51 and recent EAS builds were
  at most 45. Production Store profile, existing Expo project/owner, five
  public API/identity/demo fields, team and extension identifiers matched.
  `npm ci`, frozen `npm run verify` (741 tests), Watch Swift 28 tests and
  Widget/bridge Swift 10 tests passed. The matching UI source passed the full
  browser suite and 12 Daily rhythm scenarios (320/390/768 px, Chinese/English,
  Light/Dark). These do not replace physical iOS acceptance.
- **Local build:** EAS CLI 24.8.0 `production --local --non-interactive
  --freeze-credentials --clear-cache`, dotenv disabled and `CI` unset;
  Xcode 26.5 completed the Release archive using the existing certificate and
  three Store profiles. No EAS cloud build, cloud submit or paid workflow.
  EAS auto-incremented the staged input 51 → 52, and repository `app.json`
  now records 52 to prevent reuse. Archive:
  `/Users/chao/Library/Developer/Xcode/Archives/2026-10-02/MyLittleDays 2026-10-02 11.22.52.xcarchive`.
- **Artifact acceptance:** `artifacts/MyLittleDays-0.2.1-52.ipa`, 17,076,484
  bytes, SHA-256
  `f3c9142e2ec0aad06095b9c319e1781b35b84fae90260c9c6c90550a756b84ec`.
  Phone/Watch/Widget are all 0.2.1 (52), deep/strict signed with the same
  profile UUIDs, 12 locale bundles each and matching archive/export/dSYM
  UUIDs; the retained dSYM ZIP passed integrity checks. Phone has production
  push; Phone/Widget have the existing App Group. No debug or Apple Pay
  entitlement. Embedded Hermes contains the verified production connection
  values, runtime remains 0.2.1, OTA and coffee purchases remain disabled.
- **Apple delivery:** Apps → My Little Days (`6809826484`,
  `com.littledays.babylog`) → TestFlight → iOS → 0.2.1 (52).
  Local `altool` returned **VERIFY SUCCEEDED** at
  `2026-10-02T01:30:18Z`, then **UPLOAD SUCCEEDED** at
  `2026-10-02T01:32:41Z`, with no errors; delivery UUID
  `fad162c6-d9db-47b9-96fa-8f66bdf136c9`. The temporary owner-only copy of
  the existing submission key was removed; EAS removed its temporary signing
  keychain/profiles. Original signing resources were not replaced.
- **Processing confirmed:** early readbacks did not list 52; no duplicate
  upload was attempted. At `2026-10-02T01:38:47Z`, the same delivery/build ID
  was `processingState=VALID`, `internalBuildState=IN_BETA_TESTING`, with
  existing internal groups **Team (Expo)** and **Early Birds** attached.
  Internal testers can update to 52. External state is
  `READY_FOR_BETA_SUBMISSION`; no external Beta App Review or group changes
  were made. Physical iPhone/Watch/Widget acceptance remains separate: update
  the existing TestFlight install without uninstalling or clearing data.
- **Maintenance carry-forward:** Expo Doctor still reports the legacy splash
  schema and SDK patch-version advisories. `npm audit` reports 9 findings
  (7 high, 2 moderate; omit-dev: 7 high): bounded source/advisory review
  located node-forge and brace-expansion in Expo/build tooling and the
  moderate findings in dev-only tooling, not a demonstrated iOS runtime path.
  No audit-derived TestFlight blocker was identified; this is not a clean
  dependency-security certificate. Keep dependency maintenance separate from
  this frozen release rather than accepting audit's breaking legacy downgrades.

## Coffee rollout preflight — 2 October 2026

The owner reports that Apple approved the Paid Apps Agreement and requested
coffee rollout. This is not evidence that the product catalog is configured.
Using the existing submission identity, a **read-only** App Store Connect API
check at `2026-10-02T01:55:21Z` verified app `6809826484`, bundle
`com.littledays.babylog`, primary locale `zh-Hans`, and
`isOrEverWasMadeForKids=false`. The complete `inAppPurchasesV2` collection was
empty (no next page). No products, prices, agreements or availability were changed.
The browser could not independently check Business because Chrome reported an
open extension UI blocking automation; do not infer Active banking/tax status
from the API inventory or from the user's agreement update alone.

Next gates, in order:

1. **Commercial choice — owner confirmation.** Confirm the proposed Australian
   base prices A$2.99 / A$4.99 / A$9.99 for Small thanks / A coffee / Big thanks,
   and whether availability follows the app's current territories with Apple's
   automatic currency equivalents. These remain proposals, not saved prices.
2. **Business → Agreements, existing team `A9974KXQ4G`.** Once browser access is
   available, verify Paid Apps is Active and required banking/tax setup is
   complete. Account Holder handles private fields and legal submissions;
   record statuses only. Do not accept agreements or expose financial details.
3. **Apps → My Little Days → Monetization → In-App Purchases.** Recheck the
   inventory before creating the three exact Consumable IDs in the existing
   setup checklist. Use only approved prices/territories, localized names and
   descriptions, accurate tax classification, review notes and a real support
   screen screenshot without family data. Read each product back and allow
   sandbox propagation before interpreting a missing StoreKit result as a bug.
4. **Client readiness before source gate enablement.** Read-only review exposed
   an unhandled deferred-payment path: a request marked pending without a
   transaction key cannot adopt the later approved transaction, so it may be
   finished without releasing the request lock or updating pending UI. Repair
   correlation without letting an older same-SKU event satisfy a newer request;
   cover approval, unrelated/historical callbacks, duplicates and finish retry.
   Complete support-page translations beyond English/Simplified Chinese for
   the app's current locales, and update disabled-release assertions intentionally.
   Existing `node --import tsx --test src/supportPurchases.test.ts
   src/supportRelease.test.ts` passed 16 tests, but does not prove that deferred
   enabled-provider path or native StoreKit acceptance.
5. **Local candidate → TestFlight → physical sandbox tests.** Only after those
   gates, enable the source-controlled coffee switch and build locally with
   verified production public configuration, OTA disabled, unchanged signing
   identities and all Phone/Watch/Widget targets. Requery Apple for the next
   build number; 52 is the latest recorded completed release. Verify the actual
   IPA, upload and processing separately. Have the tester exercise success,
   cancellation, repeated tips, pending approval and interruption/recovery.
   Do not uninstall the existing data-bearing app. No EAS cloud build, Apple Pay
   entitlement, Azure deployment or SQL migration is needed.
6. **Public App Store is a later gate.** First consumables must accompany a new
   app version in App Review; TestFlight availability is not public product
   approval. Keep public release and any real-money purchase separately authorized.

Source gate remains false. No coffee-enabled build was produced or uploaded by
this preflight. Official guidance rechecked: [IAP configuration](https://developer.apple.com/help/app-store-connect/configure-in-app-purchase-settings/overview-for-configuring-in-app-purchases/)
and [first-IAP submission](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase).

## Coffee commercial configuration and client enablement — 2 October 2026

This checkpoint supersedes the earlier same-day preflight, without rewriting its
historical observations. The owner confirmed **Paid Apps Active, banking and tax
complete**; this was not independently observed in Business. The owner explicitly
approved all Apple-supported regions after live app availability returned
`404 NOT_FOUND` (the app is still preparing its first public release). No app-level
availability, price, agreement, bank/tax field or tax category was changed.

Location: App Store Connect → Apps → **My Little Days**, app `6809826484`,
team `A9974KXQ4G`, bundle `com.littledays.babylog` → Monetization → In-App Purchases.
Using the existing submission identity, created and read back these initial
prices (superseded by the AUD correction checkpoint below):

| Product ID | Apple ID | Type | Australian base price |
| --- | --- | --- | --- |
| `com.littledays.babylog.tip.small` | `6818377808` | Consumable | A$2.99 |
| `com.littledays.babylog.tip.coffee` | `6818377849` | Consumable | A$4.99 |
| `com.littledays.babylog.tip.generous` | `6818377690` | Consumable | A$9.99 |

Expected/readback fields: base territory **AUS**; one matching manual base price
per product; Apple-generated other-territory prices (USA checked); availability
matches all **175** returned territories and `availableInNewTerritories=true`.
Review notes identify voluntary, repeatable one-time support without subscription,
physical goods, charity, entitlement or feature unlock; app login is not needed.
Created one draft metadata version per product using Apple's current version-based
API, then 12 names/descriptions each (`en-US`, `zh-Hans`, `zh-Hant`, `fr-FR`,
`de-DE`, `es-ES`, `it`, `ja`, `ko`, `hi`, `th`, `vi`). All 36 readbacks match
the intended copy; names ≤30 and descriptions ≤45 characters. No review was
submitted and no synthetic screenshot was uploaded. Products still report
**MISSING_METADATA**. Real in-app review screenshots, tax-category review and
public-review readiness remain separate operator gates.

For testing, install the coffee-enabled TestFlight build without uninstalling the
data-bearing app; open More → Buy me a coffee. Expected: three localized options
with live storefront prices, none preselected, and Apple confirmation only after
an explicit Support action. Verify cancellation, success, repeated same-SKU tips,
deferred approval and interruption/finish recovery. TestFlight uses sandbox billing
but the family API remains production. Apple says submission for review is not
required for sandbox testing, and product metadata propagation can take up to one
hour; see [TN3186](https://developer.apple.com/documentation/technotes/tn3186-troubleshooting-in-app-purchases-availability-in-the-sandbox).
Do not interpret the public metadata state as native purchase acceptance.

Source gate is enabled for this candidate. Recovery now uses a fresh random UUID
per attempt via StoreKit's `appAccountToken`: not derived from app/family/device
identity, held only in app memory, never logged/persisted/exported/sent to Azure.
Apple's echoed value identifies delayed approval without accepting an older
same-SKU event. The wrapper's original promise owns request errors; unrelated
global error callbacks cannot cancel a newer or already approved request.
Five enabled-provider regression cases cover delayed approval, stale errors,
finish retry/deduplication, repeat taps/cancellation and invalid/unrelated products.
All 12 app-language catalogs and More/privacy overrides are now present; fallback
still exists for unsupported locales. Android/web remain hidden and inert.

`npm run verify` passed. Supplemental actual-component RN-web checks used mock
prices, EN/zh-Hans/DE, light/dark, 320/390/768 widths and enlarged text. One German
loading overflow was shortened; one confirmation batch passed all 32 cases. These
are not native Dynamic Type, VoiceOver, real purchase or App Review screenshots.
Local build, exact IPA inspection, upload, processing and physical purchase
acceptance must be recorded independently below. No Azure/API/SQL/Entra change,
Apple Pay entitlement, signing-profile replacement or EAS cloud build is needed.

## Coffee local TestFlight build 53 — 2 October 2026

- **Frozen source:** base commit `43e7885257cd18c9d97ad2766c6124a6aec4aadf`,
  immutable source tree `63489c736e2987eb98a26d2023cd90882610c727`; 457 source
  files, including all 13 reviewed previously untracked runtime/test additions.
  This is an exact working-source snapshot, not a new commit or push. The original
  index/branch and unrelated agent configuration were left unchanged.
- **Build:** isolated `npm ci`, Xcode 26.5 and EAS CLI 24.8.0 `production --local
  --non-interactive --freeze-credentials --clear-cache`, with dotenv disabled,
  production environment resolved and retained builder source for inspection.
  Local auto-increment produced `0.2.1 (53)` and the checkout build number is now
  53. No EAS cloud build or cloud submission was started. Existing Expo Doctor
  splash-schema/11 SDK patch-version warnings remain maintenance items, not a
  warning-free build claim. Complete archive and export succeeded.
- **Artifact:** `artifacts/MyLittleDays-0.2.1-53.ipa`, 17,087,522 bytes,
  SHA-256 `24b0a5987bd65142a7ff860d745cb2342e888306514dbc0499a9071a699bff36`.
  The source archive SHA-256 is
  `56a2615f7bdf61b97187088be75e63526c45e20a87f68f90d84d19369a3dc6ae`.
  Source manifest, inspection, dSYM ZIP/UUID report, validation and upload records
  remain in ignored `work/coffee-rollout-20261002/` and `artifacts/`.
- **Actual IPA inspection:** all 379 packaged source files match the frozen
  source (known build-number/package-script transformations only); Phone, Watch
  and Widget deep signatures and unchanged Store profile UUIDs verified. All
  targets have version/build 0.2.1/53 and 12 language resources, with expected
  App Groups/companion identifiers, production push and no Apple Pay entitlement.
  ExpoIap is autolinked and present in the executable; expo-iap 5.6.3 / OpenIAP
  Apple 3.4.0 retained. All expected public URL/tenant/client/scope strings are in
  the actual Hermes bundle, and bytecode inspection confirms **coffee=true,
  familyDemo=false**. OTA remains disabled and runtime is 0.2.1. Phone/Watch/Widget
  archive/export/dSYM UUIDs match.
- **Apple upload:** local `altool` returned `VERIFY SUCCEEDED with no errors`
  at `2026-10-02T02:43:52Z`, then `UPLOAD SUCCEEDED with no errors` at
  `2026-10-02T02:47:17Z`; delivery UUID
  `10679c82-afed-4a8f-942d-6e624f946b91`. Readback at `02:47:27Z` had not yet
  listed build 53; no duplicate upload was attempted. At `02:56:28Z`, the
  delivery's `buildUploads` resource reported `COMPLETE`, without errors/warnings.
  At **`02:57:05Z`**, the same build ID was **`VALID`**, internal
  **`IN_BETA_TESTING`**, associated with existing **Team (Expo)** and **Early Birds**
  internal groups. External state is `READY_FOR_BETA_SUBMISSION`; no external
  review or tester-group mutation was made. Final evidence:
  `artifacts/MyLittleDays-0.2.1-53.apple-status.json`. Upload completion, indexed
  build availability and device acceptance are distinct; initial empty lists were
  propagation, not grounds for another upload.
- **Cleanup:** EAS removed its temporary signing keychain and three installed
  profiles. Removed only the three operation-owned temporary P12 copies left
  after retaining the builder; existing managed certificates/profiles are unchanged.
  Upload/validation P8 directories were removed by the operator helper. No secrets
  are recorded in source or this runbook. Archive and crash symbols are retained.
- **Acceptance still outstanding:** real product loading, Apple payment sheet,
  cancellation/success/repeated tips/deferred approval and restart recovery on
  physical TestFlight devices, plus native VoiceOver/Dynamic Type and Watch/Widget
  smoke checks. No app was uninstalled, no real payment was made, no public review
  submitted, and no real family data was altered. Review screenshots and public
  IAP approval are later gates, not implied by upload success.

## Coffee AUD price correction — 2 October 2026, 03:08 UTC

The owner requested 1.99 / 3.99 / 5.99 and explicitly confirmed **Australian
dollars (AUD)**. This supersedes the original same-day base prices; it does not
mean those numbers should be forced into every storefront currency.

Location: App Store Connect → Apps → My Little Days (`6809826484`) → Monetization
→ In-App Purchases → each existing Consumable → Price Schedule. The existing team,
product IDs and base territory **AUS** were preserved. Preflight required exactly
one undated AUS manual price per product, with no custom/future overrides. Posted
the approved new AUS price point to `POST /v1/inAppPurchasePriceSchedules`, retaining
AUS and using null start/end dates for the current indefinite schedule. No products
were recreated and no availability/localization/review fields were mutated.

Readback at **`2026-10-02T03:08:25Z`**:

| Product | Confirmed AUD base | Current Apple automatic USD equivalent |
| --- | --- | --- |
| Small thanks (`6818377808`) | A$1.99 | US$0.99 |
| A coffee (`6818377849`) | A$3.99 | US$2.99 |
| Big thanks (`6818377690`) | A$5.99 | US$3.99 |

For all three, readback matched the exact intended price-point ID and indefinite
dates. All **175 territories**, `availableInNewTerritories=true`, and all 12
localized records per product were unchanged. Non-AUS prices retain Apple's
automatic management, not fixed manual USD overrides. Before/after and final
evidence are ignored `work/coffee-rollout-20261002/aud-price-correction-*.json`.
The API's direct single-price-point lookup returned 403 during read-only preflight;
the schedule's supported `include=inAppPurchasePricePoint,territory` response supplied
the authoritative comparison instead. No credentials/permissions were changed and
no write preceded successful preflight.

The owner's build 53 screenshot displays three loaded products, positive evidence
of native catalog rendering, not payment success. Its original 1.99 / 2.99 / 5.99
matched the then-current US equivalents; the screenshot alone cannot prove the
account's region/currency. To see the exact approved AUD numbers, the testing
storefront must be Australia. Do not change the app language or hardcode currency
as a workaround. After Apple propagation, return to More and reopen the support
page to fetch products again. Source `store.ios.ts` passes through StoreKit
`displayPrice`, and route entry calls `reloadProducts`, so **no new build/OTA is
needed**. Build 53 remains the current binary. No app code, signing, family backend,
test groups, purchase transaction, public review, commit or push changed.

Official references: [price-schedule API](https://developer.apple.com/documentation/appstoreconnectapi/post-v1-inapppurchasepriceschedules),
[price-change semantics](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/schedule-price-changes-for-in-app-purchases/)
and [localized StoreKit price](https://developer.apple.com/documentation/storekit/product/displayprice).

## Coffee checkout quote safeguard — 2 October 2026 (build 54 preparation)

The owner reported build 53 showing `$2.99` for coffee while Apple's sandbox
sheet showed `$3.99`, and authorized implementing a quote safeguard and a new
local TestFlight release. Read-only Apple confirmation at `03:16:47Z` found
coffee AUS **AUD 3.99** and automatic USA **USD 2.99**. The screenshots alone do
not prove currency or whether Apple's recent-price propagation caused the gap.
No commercial prices, storefront availability, accounts or production services
are changed by this corrective release.

Implementation: retain StoreKit's display price, raw amount, currency and the
storefront read before/after fetching; reject a storefront change during a read.
Show the actual currency code beside the StoreKit-formatted price. Refresh on
page entry, visible-page foreground and before each purchase request. If the
quote changes, stop before checkout, update the screen and require another tap.
Read failures/missing metadata/timeouts block checkout with localized recovery.
An interrupted check cannot open payment later; returning schedules a fresh read
without purchasing. Native reads are serialized. Deferred/recovered transaction
truth remains authoritative and is never hidden by a price notice.

Build 54 preflight at `03:22Z`: Apple build 53 is `VALID` / `IN_BETA_TESTING`;
54 is unused. The five live EAS production public values match the existing
API/Entra configuration and demo `0`. Existing Phone/Watch/Widget App Store
profiles and distribution certificate remain active through 6 September 2027;
no replacement is needed. Use cached EAS **24.8.0**, Xcode **26.5**, Node
**24.21.0**, CocoaPods **1.16.2**, with local compute and direct Apple upload.
Freeze the reviewed source into a distinct build-54 manifest/archive; never
overwrite build-53 evidence. Validate all three signatures, production config,
coffee=true/demo=false Hermes flags, OTA disabled and matching dSYM UUIDs before
upload. Build, upload, Apple processing and tester availability will be recorded
separately below; this preparation is not evidence of any of those completions.

Device acceptance: the connected iPhone 11 currently holds build 50. Preserve its
data-bearing install. Update through TestFlight after processing, then open
More → Buy me a coffee, confirm the currency, cancel an Apple sheet, retry offline
(no sheet), and return from background (fresh prices, no automatic sheet).
A changing-price scenario requires a controlled StoreKit fixture or separately
approved temporary commercial change; do not change live prices just to test it.
Purchases, Watch/Widget acceptance and native VoiceOver remain unverified here.

Apple's sandbox may take up to one hour to propagate product metadata. Neither
`Product.products(for:)` nor this safeguard guarantees an uncached/atomic price
matching the later system sheet; Apple remains the final payment confirmation.
References: [Apple In-App Purchase HIG](https://developer.apple.com/design/human-interface-guidelines/apple-in-app-purchase),
[storefront updates](https://developer.apple.com/documentation/storekit/storefront/updates),
[sandbox availability](https://developer.apple.com/documentation/technotes/tn3186-troubleshooting-in-app-purchases-availability-in-the-sandbox).

Build 54 frozen inputs: base commit `43e7885257cd18c9d97ad2766c6124a6aec4aadf`,
source tree `854f73d593ad5c7b2106956654d7c1774808e9c2`, **458 files**. Source
archive `artifacts/MyLittleDays-0.2.1-54-source.tgz`, SHA-256
`32838abb3a36492203935e9f7affb6a3d1de3a36e80c730139247be40d9fa98c`.
Compared with build 53, runtime changes are confined to the support price flow,
its 12-locale messages and related tests; existing Phone/Watch/Widget features
are retained. Full TypeScript/776 project tests, 38 Swift tests and 109
supplemental browser checks passed. Build uses frozen source, `CI` unset,
`EXPO_NO_DOTENV=1`, production profile, explicit verified public configuration,
`--local --freeze-credentials --clear-cache`, and two Metro workers. No EAS cloud
build, public App Store submission, API/SQL deployment or Git publishing was
requested or performed in this safeguard task.

Local build 54 archive/export completed. Xcode archive:
`/Users/chao/Library/Developer/Xcode/Archives/2026-10-02/MyLittleDays 2026-10-02 13.36.13.xcarchive`.
IPA `artifacts/MyLittleDays-0.2.1-54.ipa` is **17,093,852 bytes**, SHA-256
`3ae567024d2ea19f23c9d67e2a89180efde9abf3c78fb5b28bebb29ee7d5b518`.
Inspection at `03:41:34Z` verified all **458 frozen files**, **380 packaged files**,
all three original App Store profiles/entitlements and 12 locale resources each.
The signed Hermes bundle contains price-safeguard markers and coffee=true/demo=false;
the production API/Entra values and runtime 0.2.1 match, OTA remains disabled,
ExpoIAP 5.6.3/OpenIAP Apple 3.4.0 is linked, and no Apple Pay entitlement exists.
Archive/export/dSYM UUIDs matched for Phone/Watch/Widget at `03:41:58Z`; retained
`artifacts/MyLittleDays-0.2.1-54.dSYM.zip` has SHA-256
`bfd84bde126570597c08ab6829b4e1004b43135d9212f0064382366afa8ebcc6`.
Checkout `app.json` now records build 54. Existing Expo Doctor findings persist:
legacy splash property and 11 SDK patch-version mismatches (19/21 checks); they
did not block Xcode archive/export. No dependency upgrade was bundled into this fix.

Credential cleanup: EAS destroyed this operation's temporary keychain and removed
its three temporary profiles. The three `.p12` copies identified in this build's
log were explicitly removed afterward; original managed credentials were not
changed. Frozen source, builder logs, IPA, archive and symbols remain available.
Apple validation/upload/processing evidence follows only after actual completion.

Apple validation succeeded without errors at **`03:43:36Z`**. Direct local
`altool` upload succeeded without errors at **`03:45:44Z`**, delivery UUID
`81b0c399-9159-4cbe-93a6-e3ff290e5509`, for the exact inspected IPA/hash above.
The linked existing App Store Connect key was used only in temporary files and
removed by the uploader's cleanup. At **`03:46:46Z`**, build 54 was not indexed in
the builds list yet; querying that exact delivery under `buildUploads` confirmed
**PROCESSING**, with empty errors/warnings/infos. No duplicate upload or signing
change was attempted. Reports: `artifacts/MyLittleDays-0.2.1-54.validation.json`,
`.upload.json`, `.apple-status.json`. This confirms delivery, not yet tester
availability, physical-device acceptance or public review. No external beta/public
review submission or change to tester groups was made.

Final readback at **`03:51:09Z`** still had no indexed build 54; the exact upload
resource again reported **PROCESSING** with no errors, warnings or information
items. The upload is complete, but TestFlight availability is not yet verified.

### App icon and final build 54 processing check — 2 October 2026

The owner reported a placeholder icon on App Store Connect's iPhone app. At
**`03:54:30Z`**, read-only checks of the existing Apple app `6809826484` confirmed
build `81b0c399-9159-4cbe-93a6-e3ff290e5509`, **0.2.1 (54)**, is now **VALID** and
internally **IN_BETA_TESTING**, with **Team (Expo)** and **Early Birds** already
associated. External state is **READY_FOR_BETA_SUBMISSION**; no new group or
review action was performed.

Icon audit: `app.json` points to `assets/icon.png`, the existing baby-face artwork.
The exact local archive/IPA contains opaque 1024×1024 AppIcon renditions for
phone/iPad, and the Watch marketing icon is present too. The generated phone icon
has SHA-256 `dc00ed7e1d02816a4e67044ad9b4f82d55ab374987ff19c04a44541eb5957231`;
archive and IPA `Assets.car` hashes match. Apple's `/v1/builds/{id}/icons` returns
1024×1024 unmasked APP_STORE and WATCH_APP_STORE assets; masked rendition URLs
still use `Placeholder.mill`. Receipt of the icon is confirmed, not the timing
of Apple's masked/listing preview refresh. No new artwork, build or upload was
needed or performed.

The only iOS store-version record (`2ca90608-1295-4fb4-8f64-2d2404a2a0e6`) is
**1.0 / PREPARE_FOR_SUBMISSION**, with **build=null**. This is separate from the
0.2.1 TestFlight release. Before changing that record, obtain the owner's choice
of first public version; do not silently rename it or submit review to force an
icon refresh. After that choice, in **App Store Connect > Apps > My Little Days >
Distribution > iOS version > Build**, select the intended compatible build and
save. If keeping 1.0 requires a new 1.0 binary, use the existing local-only release
procedure. Verify the version's build relationship by API readback and inspect the
Build section's icon; a successful association does not guarantee immediate app-
list cache refresh or public approval. Leave review submission/release untouched
unless separately requested.

Apple guidance: [Add an app icon](https://developer.apple.com/help/app-store-connect/manage-app-information/add-an-app-icon)
describes adding the icon to the Xcode asset catalog and uploading the build, not
a separate iOS listing PNG upload; [Choose a build](https://developer.apple.com/help/app-store-connect/manage-builds/choose-a-build-to-submit)
describes the Build selector and Save steps. If the correct selected build's icon
remains a placeholder after Apple processing/refresh, investigate Apple's preview
pipeline or contact Apple rather than rotating signing or duplicating uploads.

### Store draft linked to 0.2.1 (54) — 2 October 2026

The owner chose the existing **0.2.1** option (typed `0.21`; the matching build
version was stated before applying). At **`04:00:44Z` / 14:00 Melbourne**, one
successful HTTP 200 `PATCH /v1/appStoreVersions/2ca90608-1295-4fb4-8f64-2d2404a2a0e6`
changed only `attributes.versionString` from `1.0` to `0.2.1` and attached build
`81b0c399-9159-4cbe-93a6-e3ff290e5509` (**54**) using `relationships.build.data`.
Preflight confirmed the exact app/bundle, unchanged empty-build iOS draft, matching
0.2.1 prerelease version, VALID/non-expired build and APP_STORE_ELIGIBLE audience.

Independent readback of both the version and its `/build` endpoint confirmed
**0.2.1 (54)**. State remains **PREPARE_FOR_SUBMISSION** and release type **MANUAL**;
all other version attributes and the complete returned localization attributes
matched the pre-change snapshot. No review submission, release request, rebuild,
duplicate upload, IAP/pricing change or TestFlight group change was performed.
No credentials were written to disk or printed. Scoped helper retained at
`work/coffee-refresh-20261002/link-store-draft.cjs` (ignored operational work).

The build's 1024×1024 unmasked iPhone/Watch icon assets remain present. Masked asset
URLs still show `Placeholder.mill` immediately after association, so this confirms
the draft/build link, not that the owner's App Store Connect app has refreshed its
icon yet. Reopen/refresh the version page to check the UI; do not submit for review
or re-upload merely to force preview propagation.

### Store copyright year correction — 2 October 2026

At the owner's explicit request, **`04:37:24Z` / 14:37 Melbourne**, updated only
the existing 0.2.1 draft's `copyright` field from
`2008 Reticle Information Technology Pty Ltd` to
**`2018 Reticle Information Technology Pty Ltd`**. Location: **App Store Connect >
Apps > My Little Days > Distribution > iOS 0.2.1 > Copyright**. The scoped
`PATCH /v1/appStoreVersions/2ca90608-1295-4fb4-8f64-2d2404a2a0e6` returned HTTP 200;
independent GET readback confirmed the exact new value, all other version
attributes unchanged, and build 54 still selected. State remains
**PREPARE_FOR_SUBMISSION**; no review submission, release or new build occurred.

### English (Australia) iPhone screenshots — 4 October 2026

The owner authorized uploading five original iPhone PNGs and explicitly chose
**Create an English (Australia) listing** when live inspection found only the
Simplified Chinese version localization. Location: **App Store Connect > Apps >
My Little Days > Distribution > iOS 0.2.1 > English (Australia) > iPhone screenshots**.
The existing app remains `6809826484`, bundle `com.littledays.babylog`, on Apple
team `A9974KXQ4G`; no Azure, Expo environment or signing configuration changed.

Created version localization `9d7af756-0bb8-473f-9f66-b926613b9258` with only
`attributes.locale=en-AU`, linked to draft `2ca90608-1295-4fb4-8f64-2d2404a2a0e6`.
Created its screenshot set `83dc9fea-b1a1-4e26-83f7-db7b5b1b0a8b` with
`screenshotDisplayType=APP_IPHONE_67` (the retained API enum for the 1290×2796
class, accepted by the current 6.9-inch screenshot specification). Uploaded,
in supplied order: **IMG_1983.PNG, IMG_1984.PNG, IMG_1986.PNG, IMG_1985.PNG,
IMG_1987.PNG**. Each original is **1290×2796**, with no alpha channel or PNG
transparency chunk. The earlier Mac-export image with alpha and the reduced
JPEG attachments were excluded. No screenshot was edited or deleted.

Each asset was reserved with its exact filename/byte count, uploaded using only
Apple's returned upload operations, then committed with the whole-file MD5.
At **`2026-10-04T04:27:52Z` / 15:27 Melbourne (UTC+11)**, independent API readback
confirmed all **five assets COMPLETE**, matching dimensions, byte counts and
checksums, and the order above. Existing app/version attributes, build **54**,
Simplified Chinese localization metadata and its three Watch screenshot IDs,
order and checksums matched the pre-change snapshot. Draft remains
**PREPARE_FOR_SUBMISSION**, release type **MANUAL**, copyright
**2018 Reticle Information Technology Pty Ltd**. No App Review submission,
public release, new binary upload, IAP change or TestFlight group change occurred.

The new English version localization has no description, keywords or support URL
yet; complete and review those fields before requesting submission. Asset
processing is verified, not App Review acceptance. The existing submission key
was used in memory only; no JWT, private key or signed upload URL was logged or
saved. Ignored operational helper/evidence:
`work/app-store-screenshots-20261004/{upload.cjs,before.json,result.json}`.
Apple references: [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)
and [asset upload protocol](https://developer.apple.com/documentation/appstoreconnectapi/uploading-assets-to-app-store-connect).

### Consolidated store metadata into English (Australia) — 4 October 2026

The owner requested **English only**, copying all fields from the Chinese-labelled
listing. Live inspection showed its description, promotional text and keywords
were already English. On the same app/team/draft as above, copied and verified
every version-localized field (`description`, `keywords`, `marketingUrl`,
`promotionalText`, `supportUrl`, `whatsNew`) and every App Information-localized
field (`name`, `subtitle`, `privacyPolicyUrl`, `privacyChoicesUrl`,
`privacyPolicyText`) against the saved source. English App Information localization
`c3227bf7-5788-40ca-b089-0a6bd78c2e70` already existed. No translation, marketing
rewrite or invented URL was introduced. The initial all-fields PATCH was rejected
with HTTP 409 because even an unchanged null `whatsNew` is locked for this first
release; patching only differing fields succeeded, and all-field equality was
still required afterward.

Preserved the five English iPhone assets unchanged. Copied the three existing
Watch screenshots, in source order `image1.png`, `image3.png`, `image2.png`, into
English set `43ce07af-06ca-45f3-ad94-9cd57654c43c` (`APP_WATCH_ULTRA`). Apple's
full-resolution PNG renditions were re-encoded, so their MD5s differ from the
original uploads. Before removing the source locale, all three new assets were
**COMPLETE**, and comparison of decoded full-resolution original/target Apple
renditions proved identical dimensions and **pixel-for-pixel RGBA equality**.
This is pixel preservation, not an original-upload-byte identity claim.

Location: **App Store Connect > Apps > My Little Days > App Information > Primary
Language**. Requested only `primaryLocale=en-AU` through `PATCH /v1/apps/6809826484`.
The accepted update was not visible on the first immediate read; fresh readback
at **`04:40:01Z`** confirmed English before any deletion. Then deleted only version
localization `d879129e-627d-4e0e-a134-191710642db9` (`zh-Hans`). Subsequent readback
also showed its App Information localization absent, so no second DELETE was
needed. At **`2026-10-04T04:40:37Z` / 15:40 Melbourne**, both localization lists
contained **only en-AU**, which was also the app's primary locale. All eight
English screenshots were COMPLETE; version **0.2.1**, build **54**, manual release,
copyright and all unrelated app/version attributes remained unchanged.

The removed Chinese metadata and full-size Watch renditions are retained in the
ignored `work/app-store-screenshots-20261004/english-only-before.json` and
`preserved-watch-image*.png` files for reconstruction; original Apple IDs need not
be reusable. Scoped helper and final evidence are `english-only.cjs`,
`english-only-after.json` and `english-only-result.json` in the same directory.
Do not rerun the earlier screenshot-upload helper against its now-obsolete
Chinese-preservation baseline. Source support/privacy-policy URLs were blank and
remain blank; they still require completion before review. No app-language code,
IAP locale, TestFlight build/group, review submission or public release changed.
Apple guidance: [localize app information](https://developer.apple.com/help/app-store-connect/manage-app-information/localize-app-information).

### Read-only App Review readiness audit — 4 October 2026

Live API checks starting **`04:44:34Z` / 15:44 Melbourne** confirmed app
`6809826484`, English-only draft **0.2.1**, selected build **54**, **VALID** /
**APP_STORE_ELIGIBLE**, not expired, and `usesNonExemptEncryption=false`. English
description, keywords, promotional text and copyright are populated; all five
iPhone and three Watch screenshots are COMPLETE. This audit changed no Apple
settings and did not create or submit a review submission.

Outstanding manual work in **App Store Connect > Apps > My Little Days**:

| Location | Observed gap and completion check |
| --- | --- |
| Distribution > iOS 0.2.1 > English (Australia) | `supportUrl=null`. Supply a working public support page with real contact information and verify its saved URL. |
| App Privacy > Privacy Policy | English `privacyPolicyUrl=null`. Supply a public policy matching the actual optional family backend and app behavior; verify the saved URL. |
| Distribution > iOS 0.2.1 > iPad screenshots | No iPad set exists. The actual signed build 54 IPA declares `UIDeviceFamily=[1,2]`, not merely the checkout configuration. Upload an accepted 13-inch iPad set (2064×2752 or 2048×2732 portrait) and require COMPLETE processing. |
| App Information > Age Ratings / Content Rights | Questionnaire content/feature answers and computed rating are null; content-rights declaration is also null. Complete accurate current answers, including the social-media questions, and verify the resulting rating/declaration. |
| Distribution > iOS 0.2.1 > App Review Information | Contact first/last name, email and phone are empty. Sign-in-required is false, demo credentials absent, and the 22-character notes do not explain family, OTP, Watch or IAP testing. Add the review contact and workable access/instructions for optional signed-in family features, without weakening production authentication. |
| Pricing and Availability | App availability and its relationship return NOT_FOUND. A price-schedule resource/base territory USA exists, but no manual price was readable (NOT_FOUND); do not mistake the resource ID for a verified Free price. Configure intended app countries and verify explicit Free pricing. IAP territory availability does not configure app availability. |
| Monetization > In-App Purchases | All three existing coffee products remain MISSING_METADATA. Each has 12 populated name/description localizations, but `appStoreReviewScreenshot=null`. Upload genuine product-review screenshots, verify readiness, and include the intended initial consumables in the same submission as the iOS version. |

Not independently verified: published App Privacy questionnaire, tax category,
Business/DSA trader declaration and the regulated-medical-device declaration.
The app's primary category is **Health & Fitness**, secondary **Utilities**;
the medical-device declaration applies when distributing in EU/EEA, UK or US,
without implying that this app legally qualifies as a medical device. Chrome
blocked browser inspection because an extension UI was open; no private browser
session/token workaround was attempted. The owner's earlier Paid Apps Active /
banking / tax confirmation remains owner-provided, not a fresh Business audit.

Before submission, record real-device acceptance of build 54's price-refresh and
purchase/cancel flow, and reviewer-accessible family sign-in/sync. Existing
project tests and TestFlight processing do not establish those results. A new
binary is not inherently required for the missing store fields/screenshots.
Review instructions: [version metadata](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/),
[screenshots](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/),
[App Privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/),
[initial IAP submission](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/),
[medical-device declaration](https://developer.apple.com/help/app-store-connect/manage-app-information/declare-regulated-medical-device-status/).

### 2026-10-05 — Four original iPad screenshots uploaded to the English draft

Owner authorized uploading the four attached iPad screenshots. At **10:21 AEDT
on 5 October** (**23:21 UTC on 4 October**), App Store Connect API verification
confirmed all four assets **COMPLETE** in **Apps > My Little Days > Distribution
> iOS 0.2.1 > English (Australia) > Media Manager > iPad 11-inch Display**.

- Target app `6809826484` / `com.littledays.babylog`, Apple team `A9974KXQ4G`;
  existing localization `9d7af756-0bb8-473f-9f66-b926613b9258` (`en-AU`).
- New screenshot set `939ed4a8-fb8a-4f25-8588-a0ed08978e06`, API
  `screenshotDisplayType=APP_IPAD_PRO_3GEN_11`.
- Original attachment order retained: `IMG_0024.PNG`, `IMG_0021.PNG`,
  `IMG_0022.PNG`, `IMG_0023.PNG`. All are **1488×2266**, opaque PNGs, uploaded
  without cropping, resizing or other changes.
- Asset IDs in that order: `d0c00019-5e5b-84b4-802e-f430c1c12541`,
  `74000019-5e5b-84b4-8015-d8f6af2fa24d`,
  `a5c00019-5e5b-84b4-803d-3961277f9bc5`,
  `d2400019-5e5b-84b4-801e-cf670cf82f9d`.
- Fresh pre/post snapshots verified each original's byte count and MD5 against
  Apple's `sourceFileChecksum`, the returned dimensions, COMPLETE state and
  screenshot order. The five iPhone and three Watch images (IDs, order,
  checksums and dimensions), all existing app/version/localization attributes,
  and selected build **54** were unchanged. Version remains
  `PREPARE_FOR_SUBMISSION`, release type `MANUAL`; no review was submitted.
- The scoped local helper and non-secret evidence are under ignored
  `work/app-store-ipad-screenshots-20261005/`; its `verify` mode is read-only.
  Upload uses Apple's reserve/PUT/MD5-commit flow, with credentials held in
  memory and no credentials sent to asset-upload endpoints or included in
  reports. Existing screenshots are never deleted or replaced.

**Still outstanding:** these iPad mini-sized originals belong to Apple's
11-inch group and do **not** fulfill the required **13-inch iPad** screenshot
set. No 13-inch set exists at this check. For build 54's iPad support, upload
genuine screenshots at **2064×2752** or **2048×2732** portrait (or corresponding
landscape sizes) and verify COMPLETE processing. Other submission gaps in the
preceding audit were not changed or re-audited by this screenshot-only task.
Official references: [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
and [API screenshot display types](https://developer.apple.com/documentation/appstoreconnectapi/screenshotdisplaytype).

### 2026-10-05 — Required 13-inch iPad screenshots captured and uploaded

The owner authorized native Simulator capture with fictional data because no
physical 13-inch iPad was available. At **11:00 AEDT on 5 October 2026**
(`2026-10-05T00:00:33.863Z`), a fresh App Store Connect API read confirmed all
four new screenshots **COMPLETE** in **Apps > My Little Days > Distribution >
iOS 0.2.1 > English (Australia) > Media Manager > iPad 13-inch Display**.

- App `6809826484`, team `A9974KXQ4G`, existing English localization
  `9d7af756-0bb8-473f-9f66-b926613b9258`; new screenshot set
  `3e104d52-6c78-4e53-98b9-71d223661525`, API display type
  `APP_IPAD_PRO_3GEN_129`.
- Order: `01-Play.jpg`, `02-More.jpg`, `03-Growth.jpg`, `04-Records.jpg`.
  Every image is **2064×2752**, opaque JPEG, captured directly from the native
  app without resizing, cropping or generated UI. The calendar was scrolled
  through the actual UI to daytime entries; its existing dense-event label
  ellipses remain unmodified.
- Apple asset IDs in that order: `ec000019-5e5b-84b4-801b-c61e2ebe5f81`,
  `bd400019-5e5b-84b4-801d-2d0eca33091e`,
  `e3c00019-5e5b-84b4-8039-3aa83e2f943b`,
  `eac00019-5e5b-84b4-802d-c67c1f0d0a48`.
- Captured from a local Release simulator build of build **54**'s frozen
  source tree `854f73d593ad5c7b2106956654d7c1774808e9c2`, with the existing
  production public configuration, demo flag `0` and OTA disabled. The
  task-owned iPad Pro 13-inch (M5), iOS 26.5 simulator was
  `3BB45610-050F-4A06-9370-8D2089DF9A39`. It contained only 133 fictional local
  records and remained signed out; no real family payload or production
  account was used. No app source, TestFlight binary or cloud build changed.
- Local capture setup lesson: `CODE_SIGNING_ALLOWED=NO` omitted simulated
  entitlements, causing keychain access errors and the expected fail-closed
  account recovery screen. Rebuild with normal Xcode simulator ad-hoc signing:
  `CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Automatic`,
  empty `PROVISIONING_PROFILE_SPECIFIER` / `PROVISIONING_PROFILE`, and the exact
  simulator destination / `ARCHS=x86_64`. These were command-line overrides
  for this simulator only, not changes to release signing or authentication.
  Restarting this temporary simulator also resolved a stale XCTest runner.
- Final native capture automation passed (`capture-run9.xcresult`); all four
  uploaded images were visually inspected and dimension-checked. The upload
  helper verified original file sizes, MD5s, returned dimensions and COMPLETE
  processing, plus exact preservation of all existing five iPhone, three
  Watch and four 11-inch iPad screenshots, including IDs/order/checksums.
  App/version/localization fields and selected build **54** were unchanged.
  The draft remains `PREPARE_FOR_SUBMISSION`, release type `MANUAL`.
- Reproducible helpers, screenshots, build/capture logs and non-secret
  `before.json`, `after.json`, `result.json` evidence are under ignored
  `work/app-store-ipad13-20261005/`. `node
  work/app-store-ipad13-20261005/upload.cjs verify` performs a read-only
  verification; the scoped upload helper never deletes prior images or
  submits review. Credentials remain in memory and are not sent to asset PUT
  endpoints or written into reports.

The **required 13-inch iPad screenshot gap is now resolved**, superseding the
preceding smaller-iPad checkpoint. No App Review submission was made; the other
submission gaps from the 4 October audit were not changed or re-audited here.
References: [Apple screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
and [native device/Simulator capture](https://developer.apple.com/documentation/xcode/capturing-screenshots-and-videos-from-devices).

### 5 October 2026 — App Store submission material prepared; not published

Prepared the [submission pack](app-store/README.md), public-facing support and
privacy drafts, App Review/IAP notes and an App Privacy worksheet. No website,
Apple metadata, app binary, Azure setting or review submission was changed by
this preparation. Existing dirty application changes are unrelated and retained.

The user selected **reticle.com.au** for the public pages. The existing app and
website both publish `contact@reticle.com.au`. Proposed paths are
`/my-little-days/support/` and `/my-little-days/privacy/`; they are **not yet live
URLs**. No website editor/repository is attached to this app project. Do not
replace the site's homepage or change DNS to publish these two pages.

Manual completion locations and checks:

1. **Existing reticle.com.au publishing environment:** confirm the app operator's
   legal name before publishing. The site's footer currently names Reticle Pty
   Ltd, whereas the saved Apple copyright is `2018 Reticle Information Technology
   Pty Ltd`; do not infer that they are the same entity or copy the site's ABN.
   Resolve the draft's retention, provider/location and privacy-request facts.
   Publish only approved public copy, remove draft markers, convert cross-links
   to the final routes, and verify unauthenticated HTTPS access on phone/desktop.
2. **App Store Connect → Apps → My Little Days (6809826484) → iOS 0.2.1 →
   English (Australia) → Support URL:** save the verified support URL. **App
   Privacy → Privacy Policy URL:** save the verified policy URL for en-AU.
   Read both values back and test them without the operator's login.
3. **App source/final binary → More → Privacy & support:** add and physically
   verify an accessible link to the published policy. The inspected screen
   contains explanations and email support, but no public-policy link; its
   SHA-256 matches the frozen build-54 source. Saving
   an Apple URL alone does not close this gap. Build locally, upload through
   Apple tooling and select a newly verified build if the binary changes.
4. **App Privacy:** reconcile the worksheet against actual final-build/provider
   collection, complete data types/purposes/linkage/tracking, inspect the preview
   and explicitly Publish only after accuracy is confirmed. **App Information:**
   complete age rating, content rights, applicable medical-device and trader
   declarations. No legal/regulatory attestation was made during preparation.
5. **0.2.1 → App Review Information:** enter owner-supplied private contact
   first/last name, email and phone, then a tested disposable account/access
   method for family features. Replace the incomplete “No sign in is required”
   note with the final walkthrough; personal offline use and account-based
   family features must be distinguished. Never commit review credentials or
   private contact details. Unresolved placeholders are not ready to paste.
6. **Monetisation → In-App Purchases → each of the three tips → App Review
   Information:** upload a genuine final-build review screenshot and the
   prepared product-specific note. Verify each leaves `MISSING_METADATA` and
   becomes Ready to Submit; attach all three first-time IAPs to the app-version
   submission. Preserve the approved AUD 1.99/3.99/5.99 base prices and do not
   use the old $2.99 image. **Pricing and Availability:** separately confirm the
   app's Free price and territories; IAP territories do not establish these.
7. Recheck the selected build, compliance, all screenshots, physical acceptance
   and manual release setting. Obtain explicit approval before Submit for
   Review. Preparation, upload, review submission, approval and public release
   remain distinct states.

The privacy draft deliberately does not promise current seven-day backup
retention, immediate erasure, a deletion SLA, no diagnostic collection or
Australia-only processing. Those require current operational evidence. See
[Apple privacy requirements](https://developer.apple.com/app-store/review/guidelines/#privacy),
[App Privacy publication](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/)
and [first-IAP submission](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/).

### 5 October 2026 — Public-documentation repository selected and initialised

The user changed the hosting choice from reticle.com.au to
**`github4me/my-little-days-privacy`**. This supersedes the proposed reticle.com.au
paths in the preceding checkpoint; no custom-domain/DNS change is required.

- GitHub plugin inspection confirmed repository ID `1404944287`, public
  visibility, default branch `main`, operator write/admin access and an empty
  repository. Git readback initially found no refs.
- Initialised **README.md only**, through the GitHub plugin, at commit
  `74cca4d7c4c8b81897ebedd91a8f2a4066931cbd`. A subsequent plugin read and
  `refs/heads/main` readback confirmed the exact commit and instructions.
  No unfinished policy, internal checklist, private contact, credential or family
  payload was uploaded. The repository is public even before Pages is enabled.
- The expected site root returned HTTP 404 at **00:30 UTC / 11:30 AEDT**.
  Pages settings were not changed; no published page was claimed or entered in
  Apple metadata. A Git commit is not a deployed policy.
- After the policy's legal-operator and operational verification gates are
  resolved, use the GitHub plugin to add approved public static content in this
  repository: `docs/index.html` (support), `docs/privacy/index.html` (policy), and
  `docs/.nojekyll`. Do not publish the app repository's internal `docs/` tree.
- **GitHub → github4me/my-little-days-privacy → Settings → Pages → Build and
  deployment:** choose **Deploy from a branch**, branch **main**, folder
  **/docs**, then Save. Do this only after the approved page files exist. Verify
  GitHub's actual resulting site URL and successful deployment. Expected support
  URL: `https://github4me.github.io/my-little-days-privacy/`; expected policy URL:
  `https://github4me.github.io/my-little-days-privacy/privacy/`. These remain
  proposed until both load correct content publicly over HTTPS.
- Then update **App Store Connect → My Little Days → iOS 0.2.1 → en-AU →
  Support URL** and **App Privacy → Privacy Policy URL** with verified URLs.
  Add/test the policy link in the app and build locally as previously documented.
  No App Store submission or binary change occurred in this setup step.
- The local privacy draft/worksheet now include GitHub Pages' documented
  visitor-IP security logging. This is website hosting, not the Azure family-data
  location, and does not resolve the remaining backend/provider retention audit.

References: [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
and [Pages visitor data collection](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).

### 5 October 2026 — Privacy facts confirmed; scoped live Azure metadata check

The user confirmed **Reticle Information Technology Pty Ltd** as the app's
operator, and **Outlook / seven years** for support correspondence. This is an
owner-reported retention policy, not evidence that automatic expiry is enforced.
Public MX lookup returned `mail.reticle.com.au`; that does not identify the
underlying hosting provider conclusively. The draft says correspondence is
handled using Outlook, without assuming Outlook is the hosting service or
claiming a mail-data country. No mailbox contents or credentials were accessed.

The following authenticated portal checks were read-only on 5 October, starting
at approximately **00:34 UTC / 11:34 AEDT**. No Azure configuration, subscription,
database contents, firewall rule, log export, permission or retention setting was
changed. No SQL data queries, backup restore or account-deletion test occurred.

**Hosting tenant — Default Directory / reticle.com.au**, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
`my-little-days-pilot-rg`:

- **App Service → little-days-api-522fpstfbtds2 → Overview:** Running, Linux,
  Australia Southeast, Dotnetcore 10.0, existing `reticelASP` Basic B1 plan,
  one instance. **Identity → System assigned:** On. This does not prove
  signed-in SQL-backed readiness or the deployed source SHA.
- **Monitoring → App Service logs:** Application logging Off.
  **Monitoring → Diagnostic settings:** explicitly “No diagnostic settings
  defined”. **Application Insights:** offered “Turn on Application Insights”;
  the portal integration was not enabled. Do not generalise these fields into
  “no service logs”, “no IP collection” or a complete instrumentation audit.
- **SQL database → little-days-family → Overview:** Online, Basic, Australia
  Southeast, server `little-days-sql-522fpstfbtds2.database.windows.net`, max
  storage 2 GB. The server overview reported Auditing NOT CONFIGURED; separate
  database-level auditing and provider-managed logs were not fully audited.
- **SQL server → Data management → Backups → Retention policies**, specifically
  the `little-days-family` row: PITR **7 Days**, differential backups **12 Hours**,
  weekly/monthly/yearly LTR all **--**, time-based immutability Disabled, Basic.
  **Available backups:** no available LTR backups and no last LTR backup time;
  earliest PITR restore point shown as **28 September 2026, 00:42 UTC** when read.
  No policy was selected for modification. Unrelated databases were not opened.
  This re-verifies the seven-day restore window; backup redundancy was not
  re-verified. Microsoft's backup-chain expiry can extend beyond the restore
  window, so do not promise erasure of every backup at seven days.

**Customer tenant — My Little Days Customers**, ID
`deab2578-7cd3-4152-b5db-f430d6b638f8`:

- Opened the existing `mylittledayscustomers.onmicrosoft.com` External
  Configuration Tenant resource, then **Open External Configuration Tenant →
  Overview → Properties**. Tenant Country/Region: **Australia**. Once the
  properties finished loading, **Data location (Primary Copy): Australia
  datacenters**. The preceding ARM resource Location **Global** is not the
  identity primary-copy location, and the initial loading value Unknown was
  superseded by the loaded field.
- **Monitoring → Diagnostic settings → General** displayed the “Get started”
  Azure Lighthouse setup flow, not an existing destination list. No setup or
  permissions were changed. This alone does not certify that no external/manual
  log copies exist. Microsoft's current documentation specifies seven-day
  External ID activity-log retention; export retention must be considered
  separately. No customer user records or sign-in events were opened.

The local policy/checklist now separate these live observations from unresolved
facts. Source inspection of `DeletionWorker.cs` and `PilotDatabase.cs` confirms
that deletion-status rows retain opaque identifiers, status, hashes and
timestamps after the temporary email is cleared; no automatic expiry of those
rows was found in the reviewed worker. Closed-family tombstones also remain.
These identifiers are not automatically anonymous. Active-family operation
receipts must not be truncated as a privacy-copy shortcut: they preserve retry
and replay safety. No cleanup code or retention policy was changed.

Before public policy publication, settle the actual retained-status policy,
delayed-deletion escalation and remaining provider/mail processing facts. Do
not invent a deletion deadline from the default two-hour worker polling period.
The public repository still contains only its initial README; no Pages content,
Apple metadata, new binary or review submission was published by this check.

References: [SQL backup chains and expiry](https://learn.microsoft.com/en-us/azure/azure-sql/database/automated-backups-overview?view=azuresql#backup-storage-consumption)
and [External ID log retention](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention#microsoft-entra-external-id-logs).

### 5 October 2026 — Owner-approved deletion/status receipt retention

In response to the outstanding deletion-record retention question, the user
specified **seven years**. Recorded this as the intended retention period for
the deletion/status receipts under discussion, not a delay to deleting baby
records or accounts. Support-email retention is independently seven years; the
SQL point-in-time restore window remains seven days.

Updated the local privacy draft, submission checklist and privacy worksheet.
This confirmation did not change backend code, SQL data, Azure settings or
scheduled cleanup, and did not publish a policy or submit anything to Apple.
The reviewed worker still lacks automatic expiry of completed deletion/status
records. Before representing the seven-year period as enforced, define its
retention clock and eligible rows/fields, implement safe expiry and verify the
deployed result. Preserve pending deletion jobs, active-family operation
receipts, old-token denial and restore/revocation/retry safeguards. Do not delete
production data to test retention. The duration is now decided; do not ask the
user to choose it again.

### 5 October 2026 — Public page files uploaded; Pages activation pending

The user explicitly said not to implement backend retention changes and to
publish the pages. No backend code, Azure/SQL settings or account/family data
was changed. The published-source policy describes seven years as a target and
explicitly states that deletion/status records have no automatic expiry and may
remain longer; it does not promise automatic deletion at seven years. The
support-email period remains seven years. Remaining provider uncertainties are
not replaced with Australia-only or no-logging claims. This publication is not
a legal-compliance or App Review readiness certification.

Generated plain, script-free HTML from the local publication text using
`docs/app-store/build-site.cjs`. The two pages use system typography, a responsive
reading column, light/dark CSS, keyboard focus, skip links and a collapsed
section index. Only the following five files were uploaded to the **public
privacy repository**, not the app repository's internal documentation tree:

- `README.md`
- `docs/index.html`
- `docs/privacy/index.html`
- `docs/styles.css`
- `docs/.nojekyll`

GitHub plugin tree `945a03fe5ba9395b2861f365a2cefd5951691537`, commit
`db730f005a195054a882713008607595c3509a74`, fast-forwarded `main` from
`74cca4d7c4c8b81897ebedd91a8f2a4066931cbd`. Every file was subsequently fetched
through the plugin and matched its intended contents byte-for-byte. No PR,
credentials, private data or internal review notes were published.

**GitHub → github4me/my-little-days-privacy → Settings → Pages** showed Source
**Deploy from a branch**, branch **None**, Pages disabled. A Chrome extension
popup blocked further browser automation. The user was asked to dismiss it.
No Pages setting was saved, and a subsequent unauthenticated request to
`https://github4me.github.io/my-little-days-privacy/` returned **404**.

Resume by selecting **main → /docs → Save** on that settings page. Verify the
deployment and both public URLs before describing the website as live or using
the URLs in App Store Connect. Local desktop rendering and content checks
passed; the blocked narrow-viewport attempt returned a desktop-sized capture,
so it is not evidence of mobile layout acceptance. Finish responsive/link
verification after the browser blocker is removed. App metadata, in-app links,
binary builds and App Review submission remain unchanged.

### 5 October 2026 — App Store support and privacy URL fields saved

The user instructed that the public links be used for Apple and that website
publication be assumed. This supersedes the preceding instruction to wait for
Pages verification before entering the URLs; it does not establish that the
website is live. No hosting check or Pages setting change was made in this step.

In **App Store Connect → My Little Days** (app `6809826484`, team
`A9974KXQ4G`), saved only these **English (Australia)** fields through the
authenticated App Store Connect API:

- **iOS App 0.2.1 → English (Australia) → Support URL**:
  `https://github4me.github.io/my-little-days-privacy/`, version localization
  `9d7af756-0bb8-473f-9f66-b926613b9258`.
- **App Privacy → Privacy Policy URL → English (Australia)**:
  `https://github4me.github.io/my-little-days-privacy/privacy/`, app information
  localization `c3227bf7-5788-40ca-b089-0a6bd78c2e70`.

Both fields were previously null. Fresh API reads at **01:37 UTC** confirmed
the exact saved URLs. Before/after comparisons preserved all other retrieved
app/version/localization attributes and screenshot sets. English (Australia)
remains the only locale; build **54** remains selected, version **0.2.1** is
still **PREPARE_FOR_SUBMISSION**, and release remains **MANUAL**. Local scoped
evidence: `work/app-store-links-20261005/result.json`.

Saving the privacy-policy URL is not publishing the App Privacy questionnaire.
No review submission, release, backend change, in-app link change or new binary
was performed. Website availability is assumed at the owner's direction, not
verified by this metadata update; verify public availability before submission.

### 5 October 2026 — In-app public privacy and support links implemented locally

The user asked to add the in-app privacy link and continue review preparation.
Added **More → Privacy & support → Privacy policy / Support website** above the
existing offline explanations. Destinations match the previously saved en-AU
App Store Connect URLs exactly. Each row has a link role, at least a 44-point
target, wrapping text, a localized browser/English-language hint and recoverable
failure feedback with a selectable URL. Labels, hints and errors cover all 12
supported locales. Opening the screen itself does not open a public site; taps
never append account, family, record or sign-in information.

Visual verification found that this route inherited the More screen's scroll
position. Entry and Back now reset the main scroll position, matching the
existing support/family routes, so the privacy link is immediately visible.
Existing privacy explanations, email support, account permissions, sync,
retention behavior and backend configuration remain unchanged. Updated local
review notes with the new walkthrough and the previously confirmed presence of
private review-contact fields; no private values were copied into documentation.

Verification:

- Focused component tests cover exact destinations/no automatic opening,
  independent failure and retry, selectable fallback URLs, all 12 localized
  names and flexible large-text targets. Navigation checks cover entry/Back
  scroll resets.
- `npm run verify` passed again after the final scroll correction (exit 0),
  including strict TypeScript and the repository's unit/native-contract suites.
  No .NET, live-SQL or physical-device tests are implied.
- iOS Hermes and web JavaScript exports succeeded after the scroll correction,
  with dotenv loading disabled and family API/auth variables unset. This is an
  isolated validation export, **not release configuration or a signed binary**.
- The full existing browser suite passed after the correction. The focused
  `tests/privacy-links-browser.mjs` also passed in English/Chinese, light/dark,
  at 320/390/768/1024 CSS-pixel widths, with screenshots inspected. Public-page
  responses were mocked to test the exact browser destination; website hosting
  availability was not re-verified and remains assumed per the user.
- The connected **iPhone 11** still has **0.2.1 (54)** installed. No app was
  uninstalled, overwritten, launched into a data-changing flow or reset. These
  new links have **not** been physically verified with Safari, VoiceOver or
  native accessibility text sizes. Web viewport screenshots are not iOS captures.

Next release step: freeze the intended source and production configuration,
build/sign locally, verify Phone/Watch/Widget artifacts, then install/test the
updated build on the physical phone and upload through Apple tooling when
authorized. In App Store Connect, select that processed build for **iOS 0.2.1**;
preserve **en-AU** and **Manual release**. Check both links from the installed
app, failure/retry and Back behavior before treating this review gap as closed.
Build 54 remains unchanged. No App Privacy declaration, legal/age/content-rights
attestation, commercial setting, purchase or App Review submission was made.

Evidence: `work/privacy-links-export-20261005/` (validation-only bundles),
`work/privacy-links-review-20261005/` (browser captures and verification log).

### 5 October 2026 — Privacy links: local device build 55 installed

The user approved the recommended local build and connected-phone installation.
No Git publishing, App Store upload, App Review submission, commerce/declaration
change, backend deployment or EAS cloud build was performed in this step.

- **Preflight, 02:07 UTC:** the existing read-only Expo/Apple helper verified
  project `@expo4chao/little-days`, team `A9974KXQ4G` and all five production
  public settings. API URL is
  `https://little-days-api-522fpstfbtds2.azurewebsites.net`; customer tenant,
  client and API scope match the approved inventory, demo is `0`. Apple had no
  build 55 at this check. The connected iPhone 11 initially reported 0.2.1 (54).
- **Frozen source:** base commit `43e7885257cd18c9d97ad2766c6124a6aec4aadf`,
  source tree `ac31cc953534bb7709781e8ad4032179e20dbf02`, 460 files. Retained
  `artifacts/MyLittleDays-0.2.1-55-source.tgz`, SHA-256
  `3dbad28b4159c0d1644df4ec59ea10d16e7a00573fa50cb7b3992171fc5f1dd1`.
  The single approved configuration overlay is `app.json` build number 54 → 55;
  all remaining frozen files matched before and after compilation. Compared
  with build 54, runtime changes are the privacy/support links and route-scroll
  correction, not a Watch, Widget, authentication or sync redesign.
- **Local build:** Xcode 26.5, Release configuration, existing automatic Apple
  Development signing and connected-device destination. Ran Expo iOS prebuild
  and CocoaPods install, then `xcodebuild ... -configuration Release ... build`
  with `CI` unset, `EXPO_NO_DOTENV=1`, `NODE_ENV=production`, explicit approved
  public API/Entra/demo values and `EXTRA_PACKAGER_ARGS='--max-workers 2'`.
  The app embeds JavaScript and does not require Metro. This is a development
  device build, **not an App Store archive/IPA**. No certificates were rotated.
- **Verification:** `npm run verify` passed: strict TypeScript and 780 tests,
  zero failures. At 02:16:37 UTC, signature inspection passed for Phone, Watch
  and Widget; all retain their original IDs, team, app-group placement, 12
  localizations and valid existing device profiles. All report 0.2.1 (55).
  Generated Watch/Widget sources match the canonical source. The signed Hermes
  bundle contains both public URLs, link IDs, production API/Entra values and
  checkout safeguard markers. Compiled coffee=true/demo=false; OTA=false,
  runtime=0.2.1; ExpoIAP 5.6.3/OpenIAP Apple 3.4.0 is linked.
  Bytecode: 4,641,996 bytes, SHA-256
  `e424f3dd5edab5c75e459142099391dbded1e3dab7939e707e4b430423710b01`.
- **Install:** `xcrun devicectl device install app --device <connected device>
  <verified MyLittleDays.app>` succeeded in place at approximately 02:17 UTC.
  No uninstall, database reset, family export or destructive account action.
  Exact bundle-ID inventory at 02:18:26 UTC confirms **0.2.1 (55)** installed.
- **Startup blocked:** iOS rejected the launch at 02:17:38 UTC with
  `FBSOpenApplicationErrorDomain/7`, reason **Locked**. This is not an observed
  app crash or successful launch. The user was asked to unlock the phone and
  keep it awake; launch, visible data preservation, Safari handoff, Back,
  VoiceOver and Dynamic Type acceptance remain pending. Watch/Widget signing
  does not prove physical Watch/Widget behavior.

Evidence is retained in `work/privacy-device-20261005/`: source manifest,
read-only Apple preflight, prebuild/Pods/build logs, test log, signed-artifact
inspection, installation, failed-launch and before/after app inventory JSON.
After unlock, launch this exact bundle without reinstalling, then check
**More → Privacy & support → Privacy policy / Support website** on the phone.
For a later authorized TestFlight release, use a frozen source and fresh live
build-number check, create an App Store-signed local archive and inspect it
separately; this installed device binary must not be uploaded to Apple.

### 5 October 2026 — Privacy links: App Store build 55

The user asked to continue to the next step. Scope: create the App Store-signed
local build and upload it to TestFlight, not submit for public App Review.
The startup retry at 02:22:50 UTC was again rejected because the phone was locked;
physical startup/data/browser-handoff acceptance remains pending, not passed.

- At **02:23:11 UTC**, a fresh read-only Expo/Apple preflight verified the five
  production public settings and that Apple had no build 55. Reused the previous
  460-file frozen source tree `ac31cc953534bb7709781e8ad4032179e20dbf02` and its
  source archive. No runtime changes were added between the device and Store
  candidates; only the staged build-number overlay differs from frozen input.
- First local EAS 24.8.0 attempt failed before compilation: its source root used
  macOS's `/var` alias while Node resolved `/private/var`, producing a wrong
  relative project path. It created no IPA/upload. The stage had already advanced
  to 55; restored only its build-number overlay to 54, then retried the same
  unused 55 with canonical `EAS_PROJECT_ROOT` and a distinct retained builder
  directory. No signing certificate/profile was rotated or workaround applied.
- The corrected build used `production --local --non-interactive
  --freeze-credentials --clear-cache`, `CI` unset, dotenv disabled, explicit
  approved public values and two Metro workers. Xcode **26.5** archived/exported
  successfully. Existing Expo Doctor 19/21 findings (legacy splash property and
  SDK patch-version mismatches) remain separate maintenance work. Full 780-test
  verification passed before the freeze/install; 28 Watch plus 10 Widget model
  Swift tests also passed, including the build's post-install hook.
- **Store artifact:** `artifacts/MyLittleDays-0.2.1-55.ipa`, **17,096,520 bytes**,
  SHA-256 `360b87aaa477ad93cf5a53c259092d71d9428ea7022d85666b2ebd960f84589b`.
  Archive: `~/Library/Developer/Xcode/Archives/2026-10-05/MyLittleDays 2026-10-05
  13.29.53.xcarchive`. This IPA is distinct from the development-signed build 55
  already installed on the phone.
- **Inspection, 02:35:00 UTC:** all 460 frozen source entries and 382 packaged
  files verified, with only the expected build-number/package-script changes.
  Phone/Watch/Widget retain the exact existing Store profile UUIDs, original
  bundle IDs, team, App Groups, 12 locales, 0.2.1 (55), production push and no
  Apple Pay entitlement. Actual signed Hermes includes both public link URLs,
  link IDs, all production API/Entra values and price-safeguard markers;
  coffee=true, demo=false, OTA=false, runtime 0.2.1. Native ExpoIAP/OpenIAP retained.
  Hermes: 4,642,083 bytes, SHA-256
  `8198f62952742bf0ecdfa59bf2990f4e01fb3dc06bcf90fa9e036a5691ac3f56`.
- **Symbols, 02:35:17 UTC:** Phone/Watch/Widget archive, IPA and dSYM UUIDs match.
  Retained `artifacts/MyLittleDays-0.2.1-55.dSYM.zip`, SHA-256
  `728d098280d10ace1c07f48ced32a0f47cfacb9ef5160846a866877163e4ad60`.
- **Temporary credentials:** EAS destroyed its temporary keychain and removed
  three profiles; the three exact `.p12` files named in this operation's build
  log were deleted afterward. Original managed credentials were preserved.

Apple validation passed without errors at **02:37:24 UTC**. Direct local `altool`
upload of the exact inspected IPA/hash succeeded without errors at
**02:39:47 UTC**, delivery UUID `477792a6-7a0a-46f9-80f7-1a1d831b0de7`.
At 02:40:19 UTC the build was not yet indexed; at **02:40:33 UTC** the exact
`buildUploads` resource reported **PROCESSING**, with no errors, warnings or
information messages. No duplicate upload was attempted. Upload success is not
yet evidence of tester availability or device acceptance. Apple API signing-key
files were temporary and cleaned by the uploader.

Final checks at **02:42:11 UTC** still had no indexed build 55; at
**02:42:45 UTC**, the same delivery remained **PROCESSING** with empty error,
warning and information arrays. Do not duplicate-upload while processing.
At **02:41:47 UTC**, the iOS 0.2.1 draft still selected build **54**, state
`PREPARE_FOR_SUBMISSION`, release type **MANUAL**. It has not been changed to 55
or submitted for review. Once 55 becomes VALID, separately confirm tester
availability and phone acceptance before selecting it for the final review draft.

No Git push, API/SQL deployment, public review submission,
purchase, App Privacy publication, commercial change or draft release-setting
change is implied. Evidence: `work/privacy-device-20261005/release-*`,
`symbols.log`, Apple logs and the build-55 JSON reports in `artifacts/`.

### 5 October 2026 — Privacy questionnaire and reviewer-access preparation

The user authorised proceeding with App Privacy and reviewer-access preparation.
This step has not changed Apple declarations, production authentication, account
data, commercial settings or the selected App Review build.

- **Build recheck, 02:56:27 UTC:** official App Store Connect reads show build
  **0.2.1 (55)**, ID `477792a6-7a0a-46f9-80f7-1a1d831b0de7`, **VALID**,
  internal state **IN_BETA_TESTING**, assigned to the existing internal
  **Team (Expo)** and **Early Birds** groups. External state is
  **READY_FOR_BETA_SUBMISSION**, not submitted. The exact upload is **COMPLETE**,
  with empty error/warning/information arrays. No duplicate upload or group change.
  Physical startup, data preservation and browser handoff remain unverified.
- **Apple browser handoff:** Chrome → App Store Connect → Apps → My Little Days
  → App Privacy redirected to Apple sign-in. The owner was asked to sign in
  privately; no password or verification code was requested in chat. After login,
  inspect existing answers, reconcile the worksheet and obtain approval of the
  actual declaration before Publish. Verify the saved questionnaire and its
  publication state; a populated policy URL alone is insufficient.
- **Access contract:** section 8 and `PublicIdentityAdmission.cs` require the
  customer tenant's email-OTP-only flow. No existing tested review account was
  found. The owner was asked about a dedicated review-only inbox, containing no
  real family or personal mail. No inbox, customer account or family was created.
  Keep the customer tenant/user flow, production API and demo=false unchanged.
- **Proposed manual review setup:** use the normal app flow to create a disposable
  account and fictional family after the owner supplies/approves independent
  inbox access. Verify code retrieval and family access from a fresh device.
  In **iOS 0.2.1 → App Review Information**, provide accurate sign-in requirements
  and privately enter only the verified access details, clearly separating
  mailbox credentials from the app's email code. Replace the stale no-sign-in
  statement and local placeholder only after testing. Do not publish credentials
  in GitHub, public pages or this runbook. If reliable access cannot be provided,
  resolve an alternative with Apple instead of enabling a bypass.
- **Local preparation:** updated `docs/app-store/app-privacy-worksheet.md`,
  `app-review-notes.md` and `README.md` with source evidence, the access plan and
  build processing completion. Privacy answers remain proposals; review access
  remains untested. No app code or backend configuration changed in this step.

No App Privacy Publish, App Review submission, account-deletion test or Git push
was performed. Existing seven-year retention decisions and the owner's deferral
of backend expiry implementation remain unchanged.

### 5 October 2026 — App Privacy draft entry; publication not verified

The owner explicitly requested App Privacy publication. After the Chrome
extension/sign-in blockers were cleared, **Apps → My Little Days → App Privacy**
was accessible. A draft reading **Data Not Collected** appeared during the session;
it was not an accurate description of optional server-side family sharing.

- Before **09:27 UTC**, changed collection to Yes and saved nine verified draft
  categories: Name, Email Address, Health, Photos or Videos, Customer Support,
  Other User Content, User ID, Device ID and Other Data Types. Apple displayed
  **Additional Setup Required** and disabled Publish. The policy URL stayed
  unchanged. No Publish action was performed.
- The owner first selected an answer indicating additional services, then
  clarified **“nothing”** when asked to identify them. The later clarification
  supersedes the earlier choice: no additional advertising/data-broker uses,
  analytics services or identifiable purchase-report exports were reported.
- Per-type setup progressed while the owner also edited the form. Name was saved
  by the agent as App Functionality, linked, not tracking. Subsequent visible
  summaries showed the same purpose/linkage for Email Address, Health, Customer
  Support, Other User Content, User ID, Device ID and Other Data Types. The last
  fully observed main page still listed **Set Up Photos or Videos**. A later
  photo-wizard interaction was interrupted; its save outcome is not assumed.
- Remaining accuracy checks include the two provider-derived categories in the
  worksheet: Coarse Location (IP-derived, not GPS) and Other Diagnostic Data for
  Microsoft sign-in/security records. Also verify Product Personalization for
  age-based suggestions and saved play preferences. Do not add advertising,
  payment-card collection or a crash SDK without evidence.
- The owner then reported **“i have selected all”**. At **09:35 UTC**, read-back
  was blocked by the restarted browser connection: Chrome had moved from browser
  ID 2 to ID 1, and the previously observed tab could be listed but not inspected
  because the browser debugger was detached. A fresh-tab recovery also detached.
  This is not evidence that selections were lost, completed or published.

**Resume:** reconnect the Codex Chrome extension and leave the App Privacy page
open. Read back the actual saved categories and each purpose/linkage/tracking
answer, preserving the owner's completed work. Reconcile with the worksheet,
review Apple's final confirmation and obtain any required action-time accuracy
attestation approval before Publish. Verify the resulting publication state and
record it here. No App Review submission, authentication/backend change, Git push
or verified App Privacy publication occurred in these steps.

### 5 October 2026 — Public privacy/support link repair

The owner requested repair of the privacy and support document links. Fresh
unauthenticated checks initially returned HTTP 404 for both intended URLs.
GitHub repository metadata reported `has_pages=false`, and the Pages settings
showed publishing disabled. The approved files already existed in the public
`github4me/my-little-days-privacy` repository; no replacement content was needed.

- **GitHub location/settings:** repository **Settings → Pages → Build and
  deployment**; Source **Deploy from a branch**, Branch **main**, folder
  **/docs**, then Save. Read-back confirmed the site was being built from `/docs`
  on `main`, with HTTPS required for the default GitHub Pages domain. No custom
  domain, DNS, credentials or repository visibility changed.
- **Deployment:** GitHub-managed **pages build and deployment** run
  [37292195290](https://github.com/github4me/my-little-days-privacy/actions/runs/37292195290)
  completed **successfully** at existing commit
  `db730f005a195054a882713008607595c3509a74`. No new Git commit or push was needed.
- **Public verification, approximately 09:49 UTC:**
  `https://github4me.github.io/my-little-days-privacy/`,
  `https://github4me.github.io/my-little-days-privacy/privacy/` and
  `https://github4me.github.io/my-little-days-privacy/styles.css` each returned
  **HTTP 200** without authentication and matched the approved local publication
  files byte-for-byte. Chrome displayed the Support page; clicking Privacy
  reached the correct policy URL/heading, and clicking Support returned to the
  site root. The email links target `mailto:contact@reticle.com.au`; email delivery
  and physical-phone browser handoff were not tested.
- **Apple correction/read-back, 09:49:27 UTC:** app **6809826484**, English
  (Australia), **App Privacy → Privacy Policy URL** contained an incorrect
  `https://github4me.github.io/my-little-days-privacy/privacy/docs/` value.
  Corrected it to `https://github4me.github.io/my-little-days-privacy/privacy/`
  through the App Store Connect API and verified the saved value.
  **iOS 0.2.1 → English (Australia) → Support URL** was already the correct root
  URL and was preserved. Before/after guards verified other metadata, screenshot
  assets, selected build **54**, **PREPARE_FOR_SUBMISSION** and **MANUAL** release
  were unchanged. Scoped reports are under
  `work/app-store-links-20261005/link-repair-*.json`; prior reports were preserved.
- **App code:** `src/privacyLinks.ts` already uses these correct public URLs.
  Hosting repair requires no new binary or TestFlight upload. Native acceptance
  of the build-55 links remains outstanding.

This step publishes the approved public website and repairs its Apple metadata
link only. It does not publish Apple's App Privacy answers, submit App Review,
change policy/retention commitments, modify backend services, or certify the
remaining submission checklist. Use the two public URLs above, not a GitHub
repository `/blob/main/docs/...` URL appended to the Pages hostname.

### 5 October 2026 — Build 55 submitted for App Review with three coffee purchases

The owner authorised App Review after finishing the links/privacy setup and
explicitly required **version 0.2.1, build 55**, not build 54. This is an App Review
submission, not an external TestFlight review or public release. No Azure backend,
database, authentication configuration, signing credentials or Git remotes changed.

**Scope and final result:** Apple app `6809826484`, bundle
`com.littledays.babylog`, team `A9974KXQ4G`, version resource
`2ca90608-1295-4fb4-8f64-2d2404a2a0e6`, English (Australia) listing.

- Submitted at approximately **10:35 UTC / 21:35 Melbourne**, 5 October 2026.
- [Submission `2a048c2c-10d0-4f53-849f-4eae27258faf`](https://appstoreconnect.apple.com/apps/6809826484/distribution/reviewsubmissions/details/2a048c2c-10d0-4f53-849f-4eae27258faf)
  shows **Waiting for Review**. Its four rows are **iOS App 0.2.1 — 0.2.1 (55)**,
  **Small thanks**, **A coffee** and **Big thanks**, all Waiting for Review.
  The success modal showed **4 Items Submitted**, and the draft count became zero.
- Build ID `477792a6-7a0a-46f9-80f7-1a1d831b0de7`; Apple had verified it
  **VALID**, **APP_STORE_ELIGIBLE**, not expired, belonging to this app and
  prerelease version 0.2.1. Selection read-back at **10:29:53 UTC** confirmed 55.
- **Manually release this version** remained checked before and after submission.
  No automatic release, pre-order, new upload or new build was started. Approval
  remains pending; do not cancel submission or replace the build without direction.

**Manual setup performed and verified:**

1. **App Store Connect → Pricing and Availability:** owner explicitly approved
   Free and all Apple-supported regions for the app itself. Added base Australia
   (AUD), price **0.00**, and confirmed all **175** current territories at zero
   before saving. Set availability to **All Countries or Regions**; read-back
   showed **Available on App Release** in 175 regions. Existing public distribution,
   Mac/Vision availability and tax settings were preserved. No compatibility or
   new legal declaration was silently accepted.
2. **Version 0.2.1 → App Review Information → Notes:** replaced the misleading
   “No sign in is required” with `docs/app-store/review-notes.txt` (2,905 UTF-8
   bytes). Read-back at **09:58 UTC** matched. Notes distinguish account-free
   personal recording/tips from optional authenticated family sharing, and explain
   reviewer-owned-email one-time codes as explicitly chosen by the owner. Private
   review contacts and other fields were unchanged; the existing demo-account flag
   remains false and no fixed username/password is supplied. Apple may request a
   demo account or further access information; successful submission is not
   acceptance of the review-access method.
3. **App Privacy:** completed all **11** categories: Name, Email Address, Health,
   Photos or Videos, Customer Support, Other User Content, User ID, Device ID,
   Other Data Types, Coarse Location and Other Diagnostic Data. All are linked to
   identity, App Functionality, not tracking. The last two cover Microsoft's
   documented IP-derived sign-in location/security diagnostics, not GPS access.
   Other User Content and Other Data Types also have Product Personalization for
   saved play choices and profile/age-based suggestions. Adding this purpose
   initially left its linkage unset despite a prior visible Yes selection; both
   wizards were corrected and preview reread as Data Linked to You only. The owner
   confirmed the complete mapping and separately authorised Apple's final accuracy,
   guidelines/law and future-update declaration at action time. **Publish**
   succeeded; UI said **Published a few seconds ago by Chao Wang**. No private
   customer rows, sign-in events or identifiable purchase exports were inspected.
4. **In-App Purchases → each product → Review Information → Screenshot:** required
   screenshots were absent. Uploaded the owner's genuine 1290 × 2796 build-55
   captures only to these review fields, not the public screenshot gallery or
   optional 1024-square marketing images. A Chrome file-permission blocker was
   reported; the supported Apple API reserve/upload/commit path completed instead,
   without changing browser permissions. All three assets reached **COMPLETE**,
   with exact size/checksum/dimension read-back and no errors/warnings:

   | Product / Apple ID | Owner file | Review screenshot ID | MD5 |
   | --- | --- | --- | --- |
   | Small thanks / 6818377808 | IMG_1999.PNG | 2c9b7c13-1a1b-492a-a66c-72a19b566ba3 | 921181c8a530f13f89d0d0bbe9b15265 |
   | A coffee / 6818377849 | IMG_2001.PNG | f206fe4a-1a74-43db-af27-86841f40eacc | 340dfae3748d7d85ca4d48f264b339a7 |
   | Big thanks / 6818377690 | IMG_2002.PNG | 14bc56b5-5327-45bc-9675-446936aeb012 | e94be79bd2c112c2ba817d2195fa116e |

   Live catalogue read-back confirmed displayed **USD 0.99 / 2.99 / 3.99** and
   preserved **AUD 1.99 / 3.99 / 5.99** base prices. All products remain consumable,
   with 12 localisations and all 175 IAP territories; metadata, notes, prices and
   availability were guarded against unrelated changes. No purchase was performed.
5. **Version → Build:** changed the relationship from 54 to the explicitly
   requested 55 through Apple's API. The first post-write guard falsely failed
   because Apple enumerated screenshot sets in a different order. Corrected the
   guard to sort locale/set IDs while preserving each set's meaningful screenshot
   order; did not suppress asset checks or re-upload. A rerun verified build 55,
   unchanged review/version fields, and exact listing/ordered-asset parity with
   the saved pre-selection link-repair baseline. Report:
   `work/app-store-links-20261005/build-55-selected.json`.
6. **Add for Review:** added Small thanks, A coffee, Big thanks and version 0.2.1
   to the **same** iOS draft. Current Apple workflow uses the shared draft selector,
   not an old version-page IAP attachment section. The draft showed **Items Ready
   to Submit (4)** and **0.2.1 (55)** with Submit for Review enabled and no validation
   errors. Clicked **Submit for Review** once under the owner's authorisation;
   verified the final receipt and all four Waiting for Review rows above.

**Evidence limits:** the owner confirmed public links worked on the phone and
supplied build-55 screenshots, superseding the earlier locked-phone link-check gap.
Mail delivery, full native accessibility, family lifecycle/revocation/deletion,
two-device sync, Watch/widget and sandbox payment acceptance were not newly
demonstrated here. The live App Information page showed age 9+ in most regions
(12+ Vietnam/Brazil, ALL Korea), non-trader DSA, not-regulated-medical-device and
no-third-party-content declarations; these existing answers were preserved, not
independently legally certified. Seven-year automatic deletion/status-receipt
expiry remains deferred by the owner. Submission success is not evidence that
Apple approved the app, every declaration is independently certified, or the app
is available publicly. No monitoring automation was requested or created.

### 8 October 2026 — Records defaults and Chinese branding: build 56

The owner requested uploading the latest code to Apple. Scope is an App Store-
signed local build and App Store Connect/TestFlight upload, not withdrawal or
replacement of the public App Review submission, store release, a Git push or
an API/SQL deployment.

- **Preflight, 08:41–08:43 UTC:** official Expo/Apple reads verified the existing
  project `@expo4chao/little-days`, team `A9974KXQ4G`, app `6809826484`, original
  three bundle IDs, and all five approved production public settings. Latest
  indexed build was **0.2.1 (55)**, VALID and BETA_APPROVED; no build 56 existed.
  The public iOS version `2ca90608-1295-4fb4-8f64-2d2404a2a0e6` was **IN_REVIEW**,
  still selecting build 55 with **MANUAL** release. Preserve that relationship.
- **Source freeze:** base commit
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf`, immutable source tree
  `f485b89749d8e7dd4258992177972e97e0ae9dc5`, **469 files**. The reviewed dirty
  worktree and explicitly allowlisted new runtime/test files are included;
  `git archive HEAD` alone would omit these changes. Retained
  `artifacts/MyLittleDays-0.2.1-56-source.tgz`, SHA-256
  `4af39fb700ded78b62512a715d3a45ebee7a54770e2f1540e0bba3d4af670630`.
  Credentials, dotenv, local agent files, generated iOS, work and artifacts are
  excluded. Production auto-increment changes only the isolated build overlay
  from 55 to 56; package/app version stays 0.2.1.
- **Changes included:** selected rhythm-day entries newest first, anatomically
  corrected breast-side icons, device-local default expansion switches for
  Overview / Daily rhythm / past-day charts (all initially off, Today open),
  and Chinese branding **成长小记 / 成長小記**. English naming and original
  identifiers are preserved. Existing coffee checkout safeguards, privacy links,
  production sync configuration, demo=false and OTA=false remain required.
- **Local procedure:** canonical isolated macOS source path, locked `npm ci`,
  EAS CLI 24.8.0 `build --platform ios --profile production --local
  --non-interactive --freeze-credentials --clear-cache`, Xcode 26.5. `CI` unset,
  dotenv disabled, approved public configuration explicit, two Metro workers.
  Existing three Store profiles/certificate passed import; no keychain-tool
  workaround, certificate rotation or paid EAS cloud build was needed.
- **Regression evidence:** `npm run verify` passed strict TypeScript and **811
  tests**, with no failures/skips. The local build's post-install Swift suites
  passed **28 Watch + 10 Widget** model tests. Physical iPhone/Watch acceptance
  is a separate checkpoint, not established by these tests.

Evidence is retained under `work/testflight-20261008/`. Verify the signed IPA,
all three targets and dSYM UUIDs, actual Hermes configuration and exact Chinese
resources before Apple validation/upload. Preserve the delivery UUID and query
that upload if Apple indexing is delayed; never duplicate-upload merely because
the build list is initially empty. Record the completed artifact and Apple
processing checkpoints below before calling the upload tester-accessible.

**Signed artifact checks, 08:52–08:53 UTC:** local archive/export succeeded.
Retained `artifacts/MyLittleDays-0.2.1-56.ipa`, **17,102,617 bytes**, SHA-256
`14a8e49bc2eebe02a9a0c7702d4e3888769159fa5d15b6116e8822b7bcea9fea`.
Archive: `~/Library/Developer/Xcode/Archives/2026-10-08/MyLittleDays 2026-10-08
19.46.57.xcarchive`. All 469 source entries and 391 packaged files matched the
frozen tree, except the expected build-number/generated package-script overlays.
Phone, Watch and Widget retained the original Store profiles, identifiers, team,
App Group placement and 12 locales; all report 0.2.1 (56). Deep signatures passed,
production push is retained, and no Apple Pay entitlement was added.

The actual signed Hermes bundle contains the approved API/Entra configuration,
coffee products, checkout safeguards, privacy/support URLs and new Records
preference marker. Its compiled flags are coffee=true, demo=false; OTA=false and
runtime=0.2.1. Bundle size **4,658,162 bytes**, SHA-256
`f3f150abe3d44344b3cbb7ba8961529c80ec3932a46843f33721a6e72c3d82f6`.
ExpoIAP 5.6.3 / OpenIAP Apple 3.4.0 remain linked. Exact compiled Phone/Watch
Chinese names and Watch/Widget localized resources match source, with English
preserved. Marker/resource inspection is not physical UI acceptance.

All Phone/Watch/Widget archive, exported executable and dSYM UUIDs match.
Retained `artifacts/MyLittleDays-0.2.1-56.dSYM.zip`, SHA-256
`9d5855f8e082f2e1d7a9bded76513b23ac20da2b6679ddc9b3007728d3c6c489`.
EAS destroyed its temporary keychain and removed all three temporary profiles;
the three exact operation-owned `.p12` files recorded in this build log were
deleted after completion. Existing managed credentials were not changed.

**Apple upload:** `altool` validation succeeded without errors at **08:54:52 UTC**.
Direct local upload of the exact inspected IPA/hash succeeded without errors at
**08:57:00 UTC**, delivery UUID **f9c9fe43-8703-4337-ac33-df3051d17734**.
The uploader cleaned its temporary API-key files. The checkout's `app.json`
build number was advanced to 56 only after this successful upload, so a later
local production increment will not accidentally request 56 again; the frozen
tree plus documented build overlay still identify the exact uploaded source.
Upload success alone does not establish Apple processing, tester access or
physical device acceptance. Apple listing/review settings were not mutated.

At **08:57:15 UTC** and the final **08:58:29 UTC** readback, the exact delivery
reported **PROCESSING**, with empty error/warning/information arrays; build 56
was not yet indexed. No duplicate upload or beta-group change was attempted.
The public version still selected **55**, **IN_REVIEW**, **MANUAL**. Processing,
tester availability and physical acceptance of 56 remain outstanding at this
checkpoint. Recheck the same delivery/build after Apple finishes processing;
do not imply 56 was submitted to replace the public review candidate.

### 8 October 2026 — Feed discard and Overview refinements: build 57

The owner requested the completed changes be uploaded to TestFlight and asked
about the public App Store review process. This authorizes the local Store build
and TestFlight upload, not withdrawing/replacing the approved public submission,
publishing the app, changing testers, a Git push or an API/database deployment.

- **Live preflight, 10:08–10:09 UTC:** the existing Expo project, Apple team,
  app and five production public configuration values matched the approved
  configuration. Build **56** was **VALID / IN_BETA_TESTING** for the existing
  internal groups **Team (Expo)** and **Early Birds**, with external state
  **READY_FOR_BETA_SUBMISSION**. Build 57 was absent. Public iOS **0.2.1** still
  selected **build 55**, now **PENDING_DEVELOPER_RELEASE**, release type **MANUAL**.
  This supersedes the build-56 upload checkpoint's earlier IN_REVIEW observation;
  no public release action was taken.
- **Source freeze:** base `43e7885257cd18c9d97ad2766c6124a6aec4aadf`, immutable
  tree `8b9c0a31880383c93e533b7db24ec4f935376a06`, **473 files**. The previous
  469-file release allowlist was retained and four new discard/Overview runtime
  or regression-test files added. Alternate-index freezing preserved the user's
  main index/worktree. Archive `artifacts/MyLittleDays-0.2.1-57-source.tgz`,
  SHA-256 `1545ea5a6ef3dc360c599d452a0c2933880211e571d300345a57f2540680bab2`.
  Local hooks, credentials, dotenv, generated iOS, work and artifacts are excluded.
- **Included changes:** explicit confirmed feed discard, including durable
  same-family/captured-version handling and in-flight start receipt ordering;
  Chinese Today heading `{name}的每天`; Calendar inside Overview; its view selector
  inline with the expanded Overview heading, hidden when collapsed and wrapping
  left on narrow layouts; grouped Records display defaults in Settings. Prior
  branding, rhythm order, breast-side correction and coffee safeguards remain.
- **Frozen-source regression:** locked `npm ci`, strict TypeScript and all
  **845 tests** in `npm run verify` passed, with zero failures/skips. Browser
  regressions for this change are recorded in `docs/VALIDATION.md`. Physical
  iPhone Alert/SQLite/VoiceOver/Dynamic Type and Watch acceptance remain separate,
  unverified checkpoints; no real-user data or device install was modified here.
- **Local build procedure:** EAS CLI 24.8.0 and Xcode 26.5; canonical isolated
  source; production profile/environment; `--local --non-interactive
  --freeze-credentials --clear-cache`; CI unset, dotenv disabled, explicit
  approved public settings and two Metro workers. Expected isolated increment
  is 56 → 57, marketing/runtime version remains 0.2.1, demo=false, OTA=false,
  coffee=true. No paid cloud build or signing-credential rotation is authorized.

Operation evidence is retained under `work/testflight-20261008-57/`. Before
upload, verify exact frozen source, generated native sources, all three signed
Store targets/profiles/locales, compiled Hermes configuration and dSYM UUIDs.
Record the Apple delivery UUID and separate processing/tester availability
below; never duplicate an accepted upload because indexing is delayed.

**Public-release decision remains with the owner:** build 55 can be manually
released under its existing approval. To launch with the newer build instead,
Apple's documented process removes the approved version from review/release,
changes it to Developer Rejected, selects the replacement build and submits it
for a fresh App Review. TestFlight beta testing/approval is separate. Alternatively
release 55 first, then create a new marketing version after Ready for Distribution
and submit the changes as an update. Do not perform either path merely because
TestFlight upload was requested. Official references: [remove and resubmit](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/remove-a-submission-from-review/),
[submit an app](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/).

**Build and artifact acceptance, 10:19 UTC:** local archive/export completed.
All **473 frozen entries / 395 packaged files** matched the immutable source,
apart from the expected isolated build-number and generated package-script
overlays. The post-install native model suites passed **28 Watch + 10 Widget**
tests. All three Store signatures, original profiles/identifiers, App Groups and
12 locales passed inspection and report **0.2.1 (57)**. English naming is
unchanged; exact Phone/Watch Chinese names and Watch/Widget resources match source.

- IPA: `artifacts/MyLittleDays-0.2.1-57.ipa`, SHA-256
  `fc03a53834abe046589b3fbb8e5efd66be7939fcf2ed7f389486e9db4f30fa63`.
- Actual signed Hermes: **4,677,226 bytes**, SHA-256
  `6960fad6f36ee117719bf14ca11b07819fb10d0659e8239bd9e179d3eb9969bf`;
  compiled coffee=true and demo=false, expected API/Entra configuration,
  purchase price safeguards, public privacy/support URLs and new discard,
  inline Overview header, Settings-group and `{name}的每天` markers present.
  OTA remains disabled, runtime 0.2.1, ExpoIAP 5.6.3 / OpenIAP Apple 3.4.0.
- Archive: `~/Library/Developer/Xcode/Archives/2026-10-08/MyLittleDays 2026-10-08
  21.14.18.xcarchive`. All Phone/Watch/Widget archive, exported executable and
  dSYM UUIDs match. `artifacts/MyLittleDays-0.2.1-57.dSYM.zip`, SHA-256
  `7e76a2bd3ad662282f0ed4c11377903fae1851977b54e022cdb2e620b5f3aff5`.
- EAS destroyed its temporary keychain and removed three temporary profiles.
  The three exact operation-owned `.p12` copies identified from the build log
  were then deleted, with absence verified. Existing managed originals remain
  unchanged. No signing-tool workaround or cloud build was used.

These checks establish artifact integrity, not physical-device acceptance or
Apple processing/tester availability. The final Apple receipt/readbacks follow.

**Apple validation/upload:** direct `altool` validation succeeded without errors
at **10:21:37 UTC**. Upload of the same inspected **17,110,489-byte** IPA/hash
succeeded without errors at **10:23:37 UTC**, delivery UUID
**24a56b15-9d55-4291-b4d3-eb3bb6a4d89e**. Both operations cleaned their temporary
API-key files. The source checkout's `app.json` build number was advanced to 57
only after upload succeeded; the next local production increment will be 58.
No runtime source changes occurred between freezing and upload. This post-upload
number bookkeeping and runbook evidence do not alter the uploaded immutable tree.
No App Store listing/build selection, public release, external beta submission,
tester group, Git remote, API or database mutation was performed.

**Apple readbacks, 10:23:46, 10:24:57 and final 10:26:31 UTC:** the exact delivery remained
**PROCESSING**, with empty error/warning/information arrays. Build 57 was not yet
indexed, so internal tester availability and physical installation cannot be
claimed. No retry/duplicate upload was made. The public version still selected
**55 / PENDING_DEVELOPER_RELEASE / MANUAL**. Recheck this delivery/build after
processing; uploading 57 did not submit it to public App Review or release it.

### 8 October 2026 — authorised public update, 0.2.2 (58)

The owner requested the screenshot/privacy/review-note corrections and submission
of the latest app for Apple review and release. Unlike the previous TestFlight-only
step, this authorises a new public update with automatic release after approval.
No Azure, SQL, identity-provider, real-family, pricing, territory or tester changes
are part of this operation. Local builds only; no paid EAS cloud build was started.

**Live state changed during preparation:** at **10:41:47 UTC**, iOS 0.2.1/build 55
was already **READY_FOR_SALE / READY_FOR_DISTRIBUTION**. Its earlier submission
was COMPLETE and the three coffee products APPROVED. This task did not trigger
that release. A released marketing version cannot simply select build 57 as an
update, so the latest reviewed runtime is being built as **0.2.2 (58)**. The user
was informed; published 0.2.1 is preserved.

**Apple location and fields:** App Store Connect → Apps → My Little Days
(`6809826484`, `com.littledays.babylog`) → iOS App → new version **0.2.2**.
Official API `POST /v1/appStoreVersions` created version
`106b401f-6cb4-4234-b56f-d5d4b0a3e2c1`; `releaseType=AFTER_APPROVAL`, copyright
`2018 Reticle Information Technology Pty Ltd`, platform IOS. The en-AU locale
is `5bcf5b67-2a3f-45ac-be0e-a3bed8b9709b`. Description now explicitly describes
optional one-time tips without a subscription or feature unlock; What's New
summarises the new Records/feeding/Chinese-branding changes. Existing support/
marketing URLs, promotional text and keywords were preserved. Review notes were
saved from `docs/app-store/review-notes.txt` (**3,816 UTF-8 bytes**, excluding the
file's trailing newline) and read back.
All four private review contact fields were copied in memory and verified present;
no contact values or credentials were written to evidence. The owner's existing
reviewer-owned-email/one-time-code instructions remain; no demo account invented.

**Public pages, via the GitHub plugin:** repository
`github4me/my-little-days-privacy`, branch `main`, existing GitHub Pages `docs/`
source. Update `docs/privacy/index.html` with the existing Microsoft sign-in
diagnostics explanation (not a new collection practice), commit
`4d71c2e59d54f38d243adb2b947dab0f7d5b8c96`; update `docs/index.html` with explicitly
versioned 0.2.2 Records/defaults/feed-discard instructions, commit
`c8ff21629ed815194de94fe5bedac0ffaa237373`. The local canonical Markdown and
`docs/app-store/build-site.cjs` generated pages match those updates. On
**10:46:46 UTC**, both public HTTPS URLs returned 200 and the complete bodies
matched reviewed generated HTML, with no scripts/forms. Existing seven-year
support/receipt policy and absence of automatic expiry were not changed.

**Published App Privacy:** the now-public Australian App Store page exposes the
11 confirmed data types under Data Linked to You / App Functionality, with Product
Personalization only for Other User Content and Other Data Types; no tracking
category. The public policy URL is correct. This is direct verification of the
published label, not an authenticated check of an unpublished wizard draft.
No App Privacy Publish/declaration was required or performed. The earlier Chrome
login prompt ceased to block this check once the public listing was available.

**Source/build:** immutable tree `6811b780d283cb9b0a9ea1513d65546cd5b6743d`,
473 files; source archive SHA-256
`6f79bba57f0f7378b5b8eec0d3905f036c5ff91e165dc81935367b995bfbb71a`.
Compared with frozen 57, only `app.json`, `package.json` and the lockfile's root
version metadata change; application runtime source is byte-identical. Isolated
local production EAS increment is 57 → 58, version/runtime **0.2.2**, OTA=false,
demo=false, coffee=true. Locked install, strict TypeScript and **845/845 tests**
passed. Expo Doctor's same pre-existing splash/available-patch advisories as 57
remain documented; no dependency upgrade or diagnostic suppression was made.

**Screenshots and device boundary:** `xcrun devicectl list devices` showed the
physical iPhone unavailable. Dedicated operation-owned iPhone/iPad simulators
are therefore used for actual native UI captures with fictional local profiles,
not copied private family records. No real app uninstall/reset or destructive
account/family test is authorised. Copied screenshot IDs in the new draft were
verified distinct from the published version. Replacement images must all finish
processing before removing only the new draft's outdated copied images. Public
0.2.1 screenshots and approved private coffee-review assets remain untouched.

Operation evidence: `work/testflight-20261008-58/` and
`work/app-store-submit58-20261008/`; guarded operations separately handle artifact
inspection, Apple upload/processing, screenshot replacement, build selection,
review-draft creation and final submission. These preparation steps do not yet
claim Apple upload/acceptance, review submission or physical-device verification;
final receipt/readbacks are recorded below after completion.

**Artifact acceptance, 11:08 UTC:** local Store archive/export and final
inspection passed; all 473 frozen entries / 395 packaged source files matched
apart from the documented local build-number/generated-script overlays. Native
model suites passed **28 Watch + 10 Widget** tests. Strict signatures, unchanged
Store profiles, App Groups, 12 locales per target and actual 0.2.2 (58) versions
were verified on Phone, Watch and Widget. English name is unchanged; exact
Simplified/Traditional Chinese names and Watch/Widget resources match source.

- IPA `artifacts/MyLittleDays-0.2.2-58.ipa`, SHA-256
  `ec830b462745784cbfc4d12550c03a1a6fbd3175da30509d35971a60cea6111b`.
- Actual signed Hermes: **4,677,226 bytes**, SHA-256
  `655d87e508db09a127db9c0b6e99cc920317480ea79cad9f56549b6b0b6f9de1`.
  Compiled coffee=true/demo=false initializers, approved production API/Entra
  values, purchase price safeguards, public URLs and new feature markers pass;
  OTA=false and runtime 0.2.2. ExpoIAP 5.6.3 / OpenIAP Apple 3.4.0 unchanged.
- Archive/export/dSYM executable UUIDs match for all three targets.
  `artifacts/MyLittleDays-0.2.2-58.dSYM.zip`, SHA-256
  `65a14cd3cf39188cc2292290b4b98d761a48b2a159e14e9de0cc4102025b9505`.
- EAS removed its temporary keychain/profiles. Only the three exact
  operation-created `.p12` copies from the successful build log were removed;
  absence verified, managed signing credentials unchanged. Details are in
  `work/testflight-20261008-58/credential-cleanup.json`.
- A separate root check rehashed the IPA and symbol archive and repeated strict
  deep signature verification before Apple validation. The current checkout has
  no changed runtime source relative to the freeze; only version bookkeeping and
  earlier/new release-evidence documentation differ.

**Screenshot acceptance and replacement, 11:13:39 UTC:** the coordinator viewed
all 12 actual native candidates and selected 11 new images: five iPhone
1290 × 2796 (Today, Overview, Daily rhythm, Growth, Settings) and six iPad
2064 × 2752 (Today, Overview, Daily rhythm, Calendar, Growth, Settings).
The isolated Release simulator app reports 0.2.2 (58); 395 retained source files
match the frozen runtime, with no runtime changes. Its build deliberately omits
production family authentication configuration; it is not byte-identical to the
signed device IPA. Only fictional profile Willow and 134 fictional personal-mode
records were used. No resizing/cropping/repainting/AI processing was applied.
Both final native XCTest capture runs passed, including the expanded Overview
header alignment assertion. The first iPhone harness timing race was fixed with
a bounded wait and clean rerun, not an app change or removed assertion. See
`work/app-store-submit57-20261008/capture-evidence.json` and `.md` (the operation
folder retains its original 57 name; all delivered native images identify 58).
Both task-created simulators were shut down; their data/outputs remain retained.

In App Store Connect → 0.2.2 → en-AU → screenshots, all replacement files were
uploaded and required to become **COMPLETE**, with exact source checksums and
native dimensions, before deleting any copied old asset. The new version retains
one unchanged, valid Watch Today image (422 × 514); the copied launcher/cropped
milk images were removed. The obsolete copied iPad 11-inch set was removed after
the 13-inch replacement completed, allowing the supported fallback. Fifteen
outdated copied images were removed from the new draft only, and screenshot order
was explicitly set/read back. Original local files and all published 0.2.1 assets
remain available for recovery; the old version's metadata/assets were verified
unchanged. Existing approved coffee-review images were not changed. Final evidence:
`work/app-store-submit58-20261008/screenshots-finish-1791458019269.json`.

**Links and metadata, 11:13:32 UTC:** both published App Info and the new editable
App Info `d66c8e35-ccf0-4b1f-b649-a12a4e204ae6` contain only en-AU, name
My Little Days and the correct public privacy URL. The new version's support URL,
description, What's New, review notes and copied contact-field completeness were
read back. No additional language, privacy category, declaration, price or
availability change was made.

**Apple validation:** direct `altool` validation of the exact inspected IPA/hash
succeeded at **11:13:00 UTC**, with **no errors**. The temporary API-key file was
cleaned by the uploader. Formal upload/processing/selection/submission are still
separate steps; their receipts and states follow below.

**Apple upload, 11:15:52 UTC:** direct `altool` upload of the exact inspected
**17,110,646-byte** IPA/hash succeeded with **no errors**, delivery UUID
**5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f**. The temporary API-key file was cleaned.
Only after success were the main checkout's marketing/package/lockfile versions
advanced to **0.2.2** and iOS build baseline to **58**; structural comparison
confirms no dependency or unrelated configuration changes. These bookkeeping
edits do not change the already uploaded immutable artifact.

At **11:17:00 UTC**, that exact delivery was **PROCESSING**, with empty errors,
warnings and information arrays; build 58 was not yet indexed. The 0.2.2 draft
remained PREPARE_FOR_SUBMISSION / AFTER_APPROVAL with no build selected, while
published 0.2.1 still selected build 55 / READY_FOR_SALE. No duplicate upload,
external beta submission or tester-group changes were attempted. Processing and
public review submission are not inferred from the upload receipt.

**Processing acceptance, 11:27:36 UTC:** the exact delivery became **COMPLETE**,
with no errors/warnings/information entries, and indexed build
`5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f` is **0.2.2 (58) / VALID**. Its existing
internal groups Team (Expo) and Early Birds report **IN_BETA_TESTING**; external
state is READY_FOR_BETA_SUBMISSION, not externally approved. No group change or
external-beta submission was made. Production public configuration was checked
again; all five expected values match. The build-selection gate additionally
verified **APP_STORE_ELIGIBLE**, not expired and usesNonExemptEncryption=false,
the same app/team, matching prerelease version, exact artifact hash/upload receipt,
new-feature/localization inspection and symbol evidence.

**Build selection, 11:28:01 UTC:** App Store Connect → iOS 0.2.2 → Build now
selects that exact **58**. The guarded version PATCH was reread, with both new
listing/review metadata and published 0.2.1 unchanged. Selection evidence is
`work/app-store-submit58-20261008/review-select-1791458881991.json`.

**Formal App Review submission, 11:28:58 UTC:** official
`POST /v1/reviewSubmissions` created IOS submission
**2d5378c0-b7b3-4194-b5f6-3c382ed9890a**; `POST /v1/reviewSubmissionItems` attached
only version **106b401f-6cb4-4234-b56f-d5d4b0a3e2c1**. All approved IAPs were left
alone. The intermediate READY_FOR_REVIEW state was not treated as submitted.
After fresh build, 12-image checksum/order/COMPLETE, en-AU metadata/contact,
privacy/support-link, public-label and AFTER_APPROVAL checks, official
`PATCH /v1/reviewSubmissions/{id}` with `submitted=true` succeeded. No new Apple
declaration, account credential or altered privacy answer was requested.

At **11:29:03 UTC**, fresh readback verified:

| Field | Verified value |
| --- | --- |
| iOS version / selected build | **0.2.2 / 58**, build ID `5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f` |
| Version state | **WAITING_FOR_REVIEW** |
| Submission state / submittedDate | **WAITING_FOR_REVIEW** / `2026-10-08T11:28:58.941Z` |
| Release option | **AFTER_APPROVAL** — release automatically after approval |
| Submission contents | Exactly one item, the intended 0.2.2 app version; its item state remains READY_FOR_REVIEW while queued |
| Existing published version | 0.2.1 (55), READY_FOR_SALE, unchanged |

Final submission receipt/readback:
`work/app-store-submit58-20261008/submit-response-1791458940607.json` and
`review-submit-1791458943640.json`. This completes preparation and submission,
not Apple's review or distribution of the new version. Physical-device acceptance
remains unverified; simulator capture coverage and its boundaries are recorded
above. Existing production 0.2.1 stays available while Apple reviews the update;
the owner-authorised automatic release needs no additional manual release step
after approval unless Apple reports a new issue.

An independent final status read at **11:30:22 UTC** confirmed the same
0.2.2/58 WAITING_FOR_REVIEW / AFTER_APPROVAL selection, VALID internal TestFlight
availability, COMPLETE error-free delivery and untouched published 0.2.1/55.

### 9 October 2026 — approved 0.2.2 (58) already automatically released

The owner requested “release approved version.” Read-only checks of App Store
Connect → My Little Days (`6809826484`) → iOS 0.2.2 at **03:08:27 UTC**
(**14:08 Melbourne**) found the exact submitted version
`106b401f-6cb4-4234-b56f-d5d4b0a3e2c1` already **READY_FOR_SALE**, still configured
as **AFTER_APPROVAL**, selecting build `5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f`.
Submission `2d5378c0-b7b3-4194-b5f6-3c382ed9890a` was **COMPLETE** and its sole
0.2.2 item **APPROVED**. Evidence:
`work/app-store-submit58-20261008/review-status-1791515307463.json`.

An independent build/version/delivery check at **03:08:43 UTC** confirmed the
selected build is **58 / 0.2.2 / VALID**, with the existing error-free COMPLETE
delivery. At **03:08:58 UTC**, direct HTTPS retrieval of the
[public Australian App Store listing](https://apps.apple.com/au/app/my-little-days/id6809826484)
returned HTTP 200 and both rendered and structured version history showed
**Version 0.2.2**, with publication timestamp **2026-10-09 01:06:45 UTC**
(**12:06:45 Melbourne**). This confirms the new public Australian listing, not
availability in every individual storefront or installation on a physical device.

No manual release request was sent: the previously authorised automatic release
had already completed. No version, build, review submission, release option,
metadata, screenshots, privacy answer, price, region or backend setting was
changed during this check. No new build, upload or GitHub push was needed.

### 11 October 2026 — left-drag milk selector, TestFlight-only candidate 59

The owner requested implementation of the approved left-side bottle drag
selector and upload to TestFlight for testing. Scope is **0.2.3 (59)**, not an
App Store review submission or public release. The existing public 0.2.2 (58)
and all metadata, privacy responses, pricing, regions and backend resources
must remain unchanged. No EAS cloud build or paid workflow is authorised.

Read-only preflight at **05:20 UTC** verified App Store Connect → My Little
Days (`6809826484`): highest indexed build **58 / 0.2.2 / VALID**, internal
**IN_BETA_TESTING**, public version **READY_FOR_SALE / AFTER_APPROVAL**. No
indexed 59 was found. The build-upload list returned 403, so this is not proof
that an unindexed upload cannot exist; exact-build lookup and Apple validation
remain gates before upload. Known successful delivery IDs must be reused for
status checking rather than submitting a duplicate upload.

EAS owner/project/team and all five approved production public configuration
values matched the established account and customer-tenant settings. Production
resolves to `distribution=store`, `environment=production`, remote managed
credentials, `autoIncrement=true`, app-version runtime and **OTA disabled**.
Checkout marketing/package version is 0.2.3; the source iOS build baseline stays
58 until local production auto-increment makes the actual binary 59. Build only
the reviewed isolated source, with CI unset, dotenv disabled, explicit approved
production values and a fresh Metro bundle. Do not change Azure/Entra/SQL.

Prepared guarded helpers and exact execution order are retained in
`work/testflight-20261011-59/RELEASE-PLAN.md`. After source verification, freeze
the reviewed paths with an alternate Git index (normal worktree/index unchanged),
locally archive, inspect all Phone/Watch/Widget targets and the actual signed
Hermes bundle, check dSYM UUIDs, validate then upload directly through Apple.
Record build completion, delivery processing, internal-group availability and
device acceptance as distinct outcomes. This preflight entry does not claim
that a build or upload has completed.

Physical iPhone 11 is connected, but replacing its data-bearing store installation
with a development-signature test could change its local receipt/distribution
context and activate WatchConnectivity. Preserve the real installation and data.
For deterministic gesture/keyboard checks use a copied compatible simulator
shell, newly bundled JS with blank family configuration, and the operation-owned
fictional personal-data simulator. Do not overwrite prior screenshot evidence
or point its seeding scripts at a real device. This limited native test is not
acceptance of the signed 59 IPA; the owner will update through TestFlight.

Final pre-archive checks passed on the measured-geometry selector: 12 responsive
browser scenarios, full isolated browser regression, and native light plus dark
accessibility-XXXL gesture/decimal/keyboard/draft-only tests. The native checks
caught a `maxWidth`/`aspectRatio` layout mismatch; measured width now determines
SVG and gesture height. Both native reruns passed and the fictional SQLite state
hash was unchanged. An initial frozen attempt was stopped during `npm ci`, before
signing/archive or upload; its evidence is retained under `attempt1`. The corrected
candidate uses `attempt: 2`, a distinct source archive, and another full frozen
verification before local signing. No wrong candidate was uploaded.

**Attempt 2 build and inspection, 05:55 UTC:** frozen tree
`d0b73dfa56b6637451486b3d6b925cc0f66e9c2c`, based on checkout commit
`43e7885257cd18c9d97ad2766c6124a6aec4aadf` plus the reviewed changes; this tree
is not a new GitHub commit. Exactly 17 paths differ from the previous release,
including five additions; 478 frozen files and 400 packaged files were checked.
`artifacts/MyLittleDays-0.2.3-59-source-attempt2.tgz` SHA-256:
`1916ae5954f9bebe3876d178117b07886b9dc59f0a4ec4f77b61c735bc472c7b`.
Frozen TypeScript and all **853** tests passed. The actual build post-install
hook also passed **28 Watch** and **10 Widget/receipt** Swift tests.

Local EAS 24.8.0 / Xcode 26.5 archive and export succeeded. Phone, Watch and
Widget are all Store-signed **0.2.3 (59)** with the existing profiles and twelve
locales; production API/Entra configuration, coffee enabled, demo disabled,
runtime 0.2.3, OTA disabled, public support/privacy links and price safeguard
were checked in the actual Hermes payload. The new picker source hashes and
bytecode markers match the tested measured-geometry implementation. All three
targets' archive/export/dSYM UUIDs match. IPA and dSYM independently rehashed:

- `artifacts/MyLittleDays-0.2.3-59.ipa`:
  `4ca72682d541a330ebf36435938b57f71d332e4855867758c49063d86a8c9998`.
- `artifacts/MyLittleDays-0.2.3-59.dSYM.zip`:
  `35dd4e3f3d0f5309dce9d3e275b14c9451894b423f9ed48ad35f6b395c893799`.

Keep the inspection/symbol JSON beside these artifacts and the guarded build
logs in `work/testflight-20261011-59`. The operation's three temporary p12 copies
were removed, after EAS removed its temporary keychain and imported profiles;
managed credentials and original development identity remain unchanged. The
owned simulator was shut down without erasing its fictional fixture or evidence.
This paragraph records local verification only; Apple validation, delivery and
internal tester availability are separate checkpoints below.

**Apple delivery and tester availability, 11 October 2026:** direct local Apple
validation returned `VERIFY SUCCEEDED with no errors` at **05:57:04 UTC**.
The single upload returned `UPLOAD SUCCEEDED with no errors` at **05:59:06 UTC**
for the exact inspected 17,118,740-byte IPA. Delivery UUID and final build ID:
`12a15df4-31f2-4875-80c8-58d51e033e25`. Retain
`work/testflight-20261011-59/validate.json` and `upload.json`; both bind the result
to the IPA SHA-256 above. Initial PROCESSING status was followed using this known
delivery, with no duplicate upload.

Readback at **06:01:36 UTC / 17:01 Melbourne** confirmed the same delivery is
**COMPLETE**, with no errors, warnings or informational issues. App Store
Connect → My Little Days → TestFlight lists **0.2.3 (59)** as **VALID** and
**IN_BETA_TESTING**. Existing internal groups **Team (Expo)**
(`9c537271-fd52-413a-887d-fe95079a0086`) and **Early Birds**
(`5110f712-26d2-4151-b516-797adc018528`) were automatically assigned; their
membership and policies were not changed. External state is
`READY_FOR_BETA_SUBMISSION`, not an external-review submission. Evidence:
`work/testflight-20261011-59/apple-status-1791698496366.json`.

The same readback shows the public **0.2.2 (58)** remains
**READY_FOR_SALE / AFTER_APPROVAL**, with its previous build ID. No App Store
version, review, release, screenshot, privacy, price, territory or backend change
was made. After successful upload, only the checkout's iOS build baseline changed
from 58 to 59; the immutable source archive retains its documented auto-increment
input. Original managed credentials are unchanged and operation temporary keys
were cleaned. No GitHub commit/push, cloud build or physical installation was
performed. The owner should update through TestFlight; signed-build59 on-device
gesture, keyboard, VoiceOver and retained-data acceptance remain outstanding.

### 11 October 2026 — dual-side milk picker and Watch feed actions, candidate 60

The owner requested upload of the latest changes to **TestFlight only**. Target
is **0.2.3 (60)**: both bottle rails adjust the same milk amount; Watch can finish
and save directly, adjust the amount separately, or discard a running feed with
a destructive confirmation. No App Store review/public release, metadata,
privacy, price, region, beta-group policy, backend or database change is included.

Read-only live preflight at **07:07:47 UTC / 18:07 Melbourne** confirmed App Store
Connect → My Little Days (`6809826484`) highest indexed build **59 / 0.2.3 /
VALID / IN_BETA_TESTING**, assigned to the unchanged internal Team (Expo) and
Early Birds groups. Next indexed build number is 60. All five expected EAS
production public API/Entra/demo values and the existing project/team matched.
This does not prove absence of an unindexed upload; exact-build lookup, Apple
validation and preserving any delivery UUID remain duplicate-upload safeguards.

Use the guarded operation helpers in `work/testflight-20261011-60`: freeze the
reviewed full working source with an alternate index, install locked dependencies,
rerun verification and archive locally using the existing Store credentials.
Source baseline 59 auto-increments to 60 only in the isolated build. Inspect
all three signed targets, actual Hermes production flags and new feature markers,
native generated-source equality, localization resources and matching dSYM UUIDs
before direct Apple validation/upload. Check processing and existing internal
groups separately, then update the checkout baseline only after upload succeeds.
Do not use paid EAS compute or overwrite the physical phone's data-bearing app.

The two feature tasks retain separate simulator/browser/model evidence in
`docs/VALIDATION.md`. Real WatchConnectivity, paired physical Watch, VoiceOver and
signed-build on-device acceptance remain outstanding. This entry is preflight,
not a claim of a completed archive, upload or tester availability.

**Local build/inspection completed, 07:20 UTC:** candidate source tree
`f7c3fe58d0bb7010b044663d4d46da5428281640`, based on unchanged checkout commit
`43e7885257cd18c9d97ad2766c6124a6aec4aadf`; this is not a new GitHub commit.
Independent audit confirmed 482 frozen files, exactly 34 modifications and four
additions versus build59, no deletions or missing paths. Source archive
`artifacts/MyLittleDays-0.2.3-60-source.tgz` SHA-256:
`ca2fbe7ac164b506e16a1d3fb4c7a84a4b166a6598e5db38fed7a5b6391f3f0f`.

Both the working-source preflight and isolated frozen-source TypeScript/full
verification passed **875/875**, zero failures/skips. Actual build hooks passed
**35 Watch + 10 Widget/bridge Swift tests**. EAS 24.8.0/Xcode 26.5 completed the
local archive/export with original Store profiles. Expo Doctor still reports
19/21: inherited `splash` schema and SDK patch-version maintenance findings; no
dependency upgrades, validation suppression or configuration weakening was used.

Inspection matched all 404 packaged source files to the immutable manifest,
generated Watch/Widget source to its inputs, three signatures/entitlements and
all three **0.2.3 (60)** versions. Actual Hermes has the expected production
API/Entra values, coffee enabled, demo disabled, runtime 0.2.3, OTA disabled,
privacy/support links and price safeguard. Dual-rail source/compiled markers,
all 12 milk-help locales, Watch direct-save/discard binary markers and 120
packaged Watch string values match the reviewed source. Archive/export/dSYM
UUIDs match for all targets and both Watch architectures. Independently rehashed:

- IPA `artifacts/MyLittleDays-0.2.3-60.ipa`:
  `45e3b6cdee30704f14649a79fd3274890bad1542906320990790a864da3dda26`.
- dSYM `artifacts/MyLittleDays-0.2.3-60.dSYM.zip`:
  `0e14309ab606f1e5ae82846c93b34be95fee65b92183b0cda35cdc2a2346ff7a`.

Retain inspection/symbol reports beside the artifacts and guarded logs in
`work/testflight-20261011-60`. At 07:20:24 UTC, cleanup verified EAS had removed
its temporary keychain/three imported profiles, then removed only this operation's
three identified temporary p12 copies. Original managed credentials are unchanged;
no physical app/data was modified. These are local build/package results, not
Apple upload or device acceptance; delivery outcomes follow separately.

**Apple delivery, 07:25 UTC:** official local validation returned
`VERIFY SUCCEEDED with no errors` at **07:22:29 UTC**. The single direct upload
returned `UPLOAD SUCCEEDED with no errors` at **07:25:02 UTC / 18:25 Melbourne**,
transferring the exact inspected **17,221,241-byte** IPA. Delivery UUID:
`0496786c-f911-44b4-afa8-cd1667371243`. Retain `validate.json` and `upload.json`
in this operation's evidence directory; both bind the result to the IPA hash.
Temporary API upload keys were removed by the guarded operator. After success,
only the checkout iOS build baseline changed from 59 to 60; immutable source
retains its documented auto-increment input. Processing/internal availability
remain separate checks; do not duplicate this successful upload.

**Final readback, 07:28:39 UTC / 18:28 Melbourne:** delivery/build
`0496786c-f911-44b4-afa8-cd1667371243` is **COMPLETE**, with no errors, warnings
or informational issues. Exact **0.2.3 (60)** is **VALID / IN_BETA_TESTING**;
existing internal **Team (Expo)** (`9c537271-fd52-413a-887d-fe95079a0086`) and
**Early Birds** (`5110f712-26d2-4151-b516-797adc018528`) groups were automatically
assigned. Membership and policies were not changed. Evidence:
`work/testflight-20261011-60/apple-status-1791703719812.json`.

External status remains **READY_FOR_BETA_SUBMISSION**, with no external-review
submission. Public **0.2.2 (58)** remains **READY_FOR_SALE / AFTER_APPROVAL**,
still selecting its original build ID. No public release or App Store metadata,
privacy, commerce, region, GitHub, API or database change was made. Only one IPA
was uploaded. Source/archive/IPA/dSYM evidence is retained; temporary signing and
upload key copies are cleaned. The owner can now update through TestFlight,
without uninstalling. Physical phone/Watch installation, retained-data and real
cross-device/sync/accessibility acceptance remain unverified.

## Sleep guidance and ring — local TestFlight 61, 12 October 2026

### Approved scope and read-only preflight

The owner authorized the complete local sleep-guidance feature and its ring UI,
then upload to TestFlight. This is not authorization for public App Store review,
release, metadata, privacy-label, pricing, territory or tester-policy changes.
No API, SQL, Entra, schema, analytics/AI service or dependency change is needed.

- Location: App Store Connect app `6809826484`, `com.littledays.babylog`, team
  `A9974KXQ4G`; Expo project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, owner
  `expo4chao`, production environment/channel/store distribution.
- Read-only checks at 04:25–04:26 UTC confirmed TestFlight 0.2.3 (60) VALID /
  IN_BETA_TESTING in existing Team (Expo) and Early Birds internal groups.
  Exact candidate 61 remained absent at 04:35:54 UTC. Public 0.2.2 (58) remained
  READY_FOR_SALE / AFTER_APPROVAL with its original selected build.
- All five production public API/Entra/demo fields matched the existing approved
  values through live Expo reads. Runtime policy remains appVersion, version
  0.2.3, OTA disabled, local build-number baseline 60 and production autoIncrement.
  EAS 24.8.0 and Xcode 26.5 are retained; no cloud build or paid workflow.
- Existing managed Store signing/submission credentials are reused in memory;
  no login prompt, key creation, credential rotation or managed profile change.
  Guarded operation files: `work/testflight-20261012-61/`. Exact source approvals,
  alternate-index tree/archive, local install/verification/archive logs and all
  later artifact/delivery/cleanup receipts are retained there or `artifacts/`.
- Current feature-only tests and constraints are in `docs/SLEEP-GUIDANCE.md`.
  Browser fixtures block external services. Native visual checks use a separate
  synthetic QA shell, not the data-bearing installed Store app. The connected
  physical iPhone's installed 0.2.2 (58) and data are preserved.

### Execution and verification contract

Freeze the explicitly reviewed new sleep files plus the predecessor 60 manifest
into an immutable Git tree without altering the normal index. Record SHA-256 and
compare every input byte. Install locked dependencies and run complete verify in
the isolated source; use canonical EAS_PROJECT_ROOT and local production archive
with explicit approved configuration, dotenv/CI disabled and cleared Metro cache.
Before upload verify all Phone/Watch/Widget identities, Store profiles, signatures,
entitlements, versions 0.2.3 (61), source equality, production Hermes flags, sleep
ring markers, retained milk/Watch features, price/privacy safeguards and every
archive/export/dSYM UUID. Validate with Apple, upload only once, then read the
delivery and exact build/internal groups. Do not confuse upload with availability.
Remove only logged operation-owned temporary signing/upload key copies.

No new manual portal prerequisite was found. Remaining signed-device acceptance
includes a non-destructive TestFlight update retaining history, real phone/Watch
sync and VoiceOver gestures. The record below must distinguish each completed
release stage; this preparation section alone does not assert a build or upload.

### Frozen source and UI acceptance

At 04:41:26 UTC the reviewed source was frozen into tree
`6e3779eec08327725ad94b3adf876449120829d2`: 492 files, exactly 12 modified and
10 added relative to predecessor 60, no deletions. Independent audit at 04:43:11
UTC checked every archive, manifest, Git blob, staging and working-file hash;
all matched, with no excluded environment/credential/work artifacts included.
The normal Git index was not used for staging or committing this snapshot.

- Source archive: `artifacts/MyLittleDays-0.2.3-61-source.tgz`, SHA-256
  `f9941d4b327aeecdca163ef4cfd9e13981363717b12b9ecb888a23db0abec6b2`.
- Approval/manifest/audit: `work/testflight-20261012-61/freeze-approval.json`,
  `source-manifest.json`, `freeze-audit.json`. Frozen app.json has build baseline
  60; local production auto-increment must resolve all targets to 61.
- Locked install and complete frozen `npm run verify` passed: **916 tests,
  916 passed, zero failures**. Retain `npm-ci.log` and `verify.log` in the same
  operation directory. Existing dependency audit/Expo Doctor findings were not
  hidden or addressed by an unreviewed release-time dependency upgrade.
- Final isolated native component tests: **5 flows, 0 failures** across phone
  Light English/Hans/Hant, iPad Light English, phone Night English at maximum
  Dynamic Type. Final native report `work/sleep-ring-native-20261012/evidence.md`
  records source/Hermes hashes, all 36 final capture hashes and state restoration.
  This shell is not the production IPA or full native App integration.
- Final browser feature suite: 25 scenarios; existing browser regression passed;
  neighboring rhythm 12 configurations passed on an unchanged rerun after one
  initial click timeout. Fresh independent finish review: **`ship`**, no material
  fixes, `.impeccable/review/sleep-ring/finish-review.md`. Incumbent design files
  are preserved; no raster/new global design system was introduced.
- `ui-acceptance.json` binds the native/browser/review results to the frozen
  Ring/Section SHA-256 values. The upload wrapper requires this evidence as well
  as signed IPA, source, feature, symbol and Apple-validation checks. No public
  submission is implied by this local gate.

Subsequent acceptance documentation is written to the checkout only. It does not
change the frozen source, source archive or retained builder inputs.

### Local signed artifact — completed

The local production build exited 0. Retained builder:
`/private/var/folders/z6/_nc6_33931x18mtm95st3xgh0000gp/T/little-days-release61-eRfloX/builder-9YO7hc`;
archive: `/Users/chao/Library/Developer/Xcode/Archives/2026-10-12/MyLittleDays 2026-10-12 15.46.42.xcarchive`.
The actual build hook again passed **35 Watch + 10 Widget/bridge Swift tests**.
Expo Doctor retained **19/21**: existing `splash` schema and SDK patch-version
maintenance findings. They were neither suppressed nor resolved by changing
dependencies during release. No EAS cloud compute was started.

Signed package/source inspection passed at **04:51:34 UTC**, feature inspection
at **04:51:42 UTC**, and symbol verification at **04:51:46 UTC**:

- All **414 packaged source files** match frozen inputs (the remaining manifest
  entries are documented .easignore exclusions). Generated Watch/Widget source
  matches its inputs. Phone/Watch/Widget are exactly **0.2.3 (61)** with the same
  managed Store profiles as 60, valid deep signatures, expected entitlements,
  App Group, 12 locales per target and production push environment.
- Actual Hermes configuration has approved production API/Entra values,
  coffee=true, demo=false, OTA=false and runtime 0.2.3; native IAP, privacy/support
  links and price protection remain present. New sleep-guidance/ring markers and
  their immutable sources match. Prior dual-rail milk, Watch direct save/discard,
  12 help translations and 120 Watch translation values are retained.
- IPA `artifacts/MyLittleDays-0.2.3-61.ipa`, **17,270,264 bytes**, SHA-256
  `50c2ae0075a9302ffa7c65053318c4cbdd19275bc25524c88375da5a27e25060`.
- Embedded production Hermes SHA-256:
  `8a07ff3ca2bdae594270b97d2b22782025b4284b60170540ab506395094efe3e`.
- dSYM `artifacts/MyLittleDays-0.2.3-61.dSYM.zip`, SHA-256
  `8601316e8fbc92ff4588a3c0c4fdd3660b4b259d91d72668dbe8e0f02780417e`.
  Every archive/export/dSYM UUID matches, including both Watch architectures.
- Reports: `.inspection.json` / `.symbols.json` beside the IPA and
  `work/testflight-20261012-61/feature-inspection.json`. At **04:51:48 UTC** the
  guarded cleanup verified the temporary keychain and three imported profiles
  were already removed by EAS, then deleted only this operation's three logged
  temporary p12 copies. Original managed credentials are unchanged.

These are local artifact results, not Apple receipt or device acceptance. Apple
validation, upload and processing are recorded separately below when confirmed.

### Apple validation and upload — completed, processing separate

Independent final artifact audit passed at **04:52:55 UTC**; it independently
rehashed IPA/source/dSYM, inspected actual packaged identities/signatures,
re-decoded production Hermes flags, matched UUIDs and symbol bytes, and checked
feature/UI gates against the frozen source. Evidence:
`work/testflight-20261012-61/final-artifact-audit.json`.

Official Apple validation returned **VERIFY SUCCEEDED with no errors** at
**04:53:55 UTC**. The guarded single upload returned **UPLOAD SUCCEEDED with no
errors** at **04:56:15 UTC / 15:56 Melbourne**, for the exact inspected
17,270,264-byte IPA. Delivery UUID: `430a9bf0-d347-4f1d-8cbe-c0d803761f83`.
The hash-bound `validate.json`, `upload-attempt.json` and `upload.json` are retained
under `work/testflight-20261012-61/`. Temporary API-key copies are removed by the
guarded operator; no original key or credential is deleted. Do not repeat upload
because processing is pending.

After this successful receipt, checkout `app.json` iOS build baseline changed
from 60 to 61. Version remains 0.2.3; the frozen source retains its documented
auto-increment input. This checkpoint proves upload, not internal TestFlight
availability. Exact delivery/build/internal-group readback follows separately.

### Final Apple readback — internally available

At **04:59:51 UTC / 15:59 Melbourne**, delivery
`430a9bf0-d347-4f1d-8cbe-c0d803761f83` is **COMPLETE**, with no errors, warnings
or informational issues. Exact **0.2.3 (61)** is **VALID / IN_BETA_TESTING**.
Existing internal groups **Team (Expo)** (`9c537271-fd52-413a-887d-fe95079a0086`)
and **Early Birds** (`5110f712-26d2-4151-b516-797adc018528`) are automatically
associated; no tester membership or policy was changed. Evidence:
`work/testflight-20261012-61/apple-status-1791781191887.json`.

External status is **READY_FOR_BETA_SUBMISSION**; no external review was started.
Public **0.2.2 (58)** remains **READY_FOR_SALE / AFTER_APPROVAL**, selecting
the original build `5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f`. No public App Store
submission/release, metadata/privacy/commerce/region change, GitHub push, API or
database deployment occurred. Exactly one inspected IPA was uploaded locally;
all original credentials and existing physical phone/Watch data are preserved.

The owner can update through TestFlight without uninstalling. Physical-device
installation/retained-data acceptance, full native Records/family integration,
real WatchConnectivity and actual VoiceOver behavior remain unverified. Browser,
isolated native-component tests, artifact signatures and Apple processing do not
close those acceptance gaps or establish clinical validation.

## Age-independent sleep references — local TestFlight 62, 12 October 2026

### Scope and execution contract

After the “不管年龄” fix passed local verification, the owner explicitly requested
“testflight push”. This authorizes a local Store-signed **0.2.3 (62)** candidate
and internal TestFlight delivery only. Preserve public 0.2.2 (58), metadata,
privacy/commerce/regions, existing test-group membership and all backend settings.
No paid EAS/cloud compute, public review/release, external beta submission or
GitHub push is part of this operation.

- Location: App Store Connect app `6809826484`, bundle `com.littledays.babylog`,
  team `A9974KXQ4G`; Expo project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, owner
  `expo4chao`, production environment/channel and Store distribution.
- Source baseline is checkout build 61; production local auto-increment must
  produce 62 in isolated staging only. Version/runtime 0.2.3 and disabled OTA
  remain unchanged. Live Apple build occupancy and resolved Expo environment are
  rechecked before freeze/build; existing managed credentials are reused without
  rotation or new portal settings. This contract alone is not a preflight result.
- Exact code scope: age/DOB gates removed from historical sleep-reference windows,
  existing confirmation shown at every age, and birthday recovery kept with the
  separate age-reference disclosure. Record-quality/applicability, evidence,
  ongoing/elapsed/irregular/today-mismatch safeguards remain intact. No record,
  sync payload, database, native dependency, telemetry or medical-validation claim.
- Completed source acceptance before release: full TypeScript/verify **917/917**,
  browser **29/29**, isolated native component **3/3** and scoped independent
  finish review **ship**. Evidence and gaps: `docs/SLEEP-GUIDANCE.md`,
  `work/sleep-age-native-20261012/evidence.md`, and
  `.impeccable/review/sleep-age-independent/finish-review.md`.

Use operation-owned `work/testflight-20261012-62/` guards. Freeze predecessor61
manifest plus the exact reviewed change list with an alternate Git index; preserve
all unrelated working changes and prior artifacts. Run locked install and full
verification in the frozen source, then local EAS 24.8.0/Xcode archive with canonical
EAS_PROJECT_ROOT, CI/dotenv disabled, explicit approved public configuration and
fresh Metro cache. Require frozen/packaged equality, all three target identities,
Store profiles/signatures/entitlements/locales, actual production Hermes flags,
age-independent source evidence, retained milk/Watch/privacy/price protections,
and archive/export/dSYM UUID equality before Apple validation and a single upload.

Expected result: Apple delivery COMPLETE, exact build VALID and actual existing
internal groups associated before calling the update available. Preserve the
delivery UUID and exclusive attempt marker; do not retry an ambiguous upload.
Remove only this operation's logged temporary credentials, never original keys.
No new manual portal prerequisite is assumed. Physical phone/Watch app and data
remain untouched; signed-device installation, retained records, real sync and
VoiceOver remain separate acceptance gaps. Actual freeze/build/upload/processing
results are recorded below as they complete, not inferred from this plan.

### Verified local build and Apple validation

- Live preflight at **05:27:14 UTC** found 61 as the latest indexed build and no
  indexed 62; approved production environment values, existing Store profiles and
  certificate validity were confirmed. Fresh readback at **05:39:02 UTC** still
  showed no 62 and public **0.2.2 (58) READY_FOR_SALE**, unchanged. Reports:
  `work/testflight-20261012-62/preflight-report.json` and timestamped Apple status.
- Freeze at **05:27:26 UTC**: base commit
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf`, immutable tree
  `740e363f4145ba7e964cf0af31ef54ac34cd262d`, **492 files**; compared with 61,
  exactly **10 modified, zero added/deleted**. Independent freeze and final
  artifact audits matched all Git/staging files and **414 packaged files**;
  only the intended build-number/prebuild overlays were permitted. Normal Git
  index and unrelated working changes were preserved. This post-freeze log is
  checkout evidence, not a change to the frozen archive.
- Locked install and full frozen TypeScript/verify completed **917/917**, no
  failures/skips. Actual build hooks passed **35 Watch + 10 Widget/bridge** Swift
  tests. EAS **24.8.0** / Xcode **26.5** completed a local Store archive. No EAS
  cloud compute ran. Existing Expo Doctor **19/21** maintenance findings
  (`splash` schema and SDK patch versions) remain recorded, not suppressed or
  resolved by an unreviewed dependency upgrade.
- Actual Phone, Watch and Widget are **0.2.3 (62)**, same managed Store profiles
  as 61, with strict/deep signatures, expected entitlements/App Group placement,
  production push, and twelve locales. Production API/Entra, coffee=true,
  demo=false, runtime 0.2.3, OTA=false, native IAP, privacy/support links and
  purchase-price safeguards all matched the signed package.
- Feature inspection verifies the age-independent domain/UI hashes and absence
  of both obsolete age-forecast markers in signed Hermes. The independent audit
  rechecked actual bytecode flags, retained sleep/milk/Watch features, **120**
  Watch localized values, source-bound **29 browser / 3 native** acceptance and
  all archive/export/zipped dSYM UUIDs. Result **PASS**, no blockers, at
  **05:41:09 UTC**: `work/testflight-20261012-62/final-artifact-audit.json`.
- Artifact paths in `artifacts/`: `MyLittleDays-0.2.3-62-source.tgz` SHA-256
  `4ef6d1a2a2b83de101493fbd2c4f3f0da9d997971dca2b775150f2e954a73adf`;
  `MyLittleDays-0.2.3-62.ipa` (**17,269,090 bytes**) SHA-256
  `f6b736e6c716b31787ea9c9e3929dcb9b556aa9f46a332824edb3cb53a8840ef`;
  `MyLittleDays-0.2.3-62.dSYM.zip` SHA-256
  `ad0bf3a34b0265b3a92c494f26f8c81c5a8a2a2951e1542fa40c9e2f6e71cd2a`.
  Embedded Hermes SHA-256:
  `3d5f1f4bc2dcdf88538266e1d3f54f0b8107b13de2e57eadb4104984a4a04d63`.
- Retained Xcode archive:
  `/Users/chao/Library/Developer/Xcode/Archives/2026-10-12/MyLittleDays 2026-10-12 16.32.05.xcarchive`.
  Exact canonical source/builder directories are in `build-paths.json`; inspection,
  symbol, feature and UI reports remain operation-owned. No real-user payloads
or credential values are recorded.
- Owned credential cleanup at **05:37:08 UTC** removed exactly three logged
  temporary p12 copies. EAS removed its temporary keychain and three imported
  profiles; absence was independently verified. Original managed credentials
  were not replaced or deleted. IPA/source/symbol evidence is retained.
- Apple official `altool` validation at **05:38:52 UTC** returned **VERIFY
  SUCCEEDED with no errors** for the exact IPA hash. `validate.json` is retained.
  A single guarded upload has been started; upload receipt, processing and
  actual TestFlight availability must be confirmed separately below.

### Upload receipt and processing

At **05:43:28 UTC / 16:43 Melbourne**, the single official Apple upload returned
**UPLOAD SUCCEEDED with no errors** for the inspected 17,269,090-byte IPA.
Delivery UUID: `dbdc0e45-02ac-4a5c-ac90-1c932a683716`. Preserve
`work/testflight-20261012-62/upload-attempt.json` and `upload.json`; do not repeat
the upload. The guarded uploader removed its operation-owned temporary API-key
copy in its completion cleanup; the managed original was not changed.

Checkout `app.json` iOS build baseline was then advanced **61 → 62**; this is a
post-upload bookkeeping change, not a mutation of frozen source or signed IPA.
First readback at **05:43:43 UTC** confirms this exact delivery **PROCESSING**,
with no errors/warnings/infos and no indexed build yet. Public **0.2.2 (58)** is
still **READY_FOR_SALE**, original build ID and AFTER_APPROVAL setting unchanged.
This receipt does not yet establish TestFlight group availability. No public
review/release, external beta review, commerce/privacy metadata, tester/group
membership, GitHub push or backend operation was performed.

### Final Apple acceptance and device boundary

Readback at **05:46:33 UTC / 16:46 Melbourne** confirms the same delivery UUID
`dbdc0e45-02ac-4a5c-ac90-1c932a683716` is **COMPLETE**, with zero errors,
warnings or infos. Exact **0.2.3 (62)** is **VALID / IN_BETA_TESTING**, already
associated with existing internal **Team (Expo)**
(`9c537271-fd52-413a-887d-fe95079a0086`) and **Early Birds**
(`5110f712-26d2-4151-b516-797adc018528`). No group membership change was needed.
Final receipt: `work/testflight-20261012-62/apple-status-1791783993257.json`.

External state remains **READY_FOR_BETA_SUBMISSION**; no external beta or public
App Store review was submitted. Public **0.2.2 (58) READY_FOR_SALE**, selected
build `5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f`, and AFTER_APPROVAL release setting
are unchanged. This fulfills the requested TestFlight push, not public release.

Install by updating to **0.2.3 (62)** within TestFlight; do not uninstall or reset
the data-bearing app. Signed-build physical-device update, retained records,
full native Records/SQLite/family integration, real WatchConnectivity and
VoiceOver acceptance remain unverified. Existing source/browser/isolated native
evidence and Apple processing do not establish those outcomes or clinical
validation. No backend, privacy collection or medical-claim change was made.

## Automatic sleep windows and half-day dial — TestFlight 63, 12 October 2026

### Scope and release contract

The owner requested “push to testflight” after the milk-capacity, automatic
personalized sleep-window and twelve-hour dial implementation and private preview.
Target is **0.2.3 (63)**, local Store-signed build and internal TestFlight only.
App Store Connect app `6809826484`, bundle `com.littledays.babylog`, team
`A9974KXQ4G`, Expo project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, owner
`expo4chao`, production environment/channel remain unchanged. No paid cloud
build, public review/release, external beta submission, GitHub push, backend,
privacy/commerce/region or tester-membership change is authorized by this step.

At **06:59:21 UTC**, live Apple/Expo reads confirmed all five approved public
configuration values and latest indexed **0.2.3 (62) VALID / IN_BETA_TESTING**.
Build 63 is the next candidate; exact occupancy and public version are checked
again before upload. Use operation-owned `work/testflight-20261012-63/` helpers,
an alternate Git index, predecessor62 manifest and explicit reviewed additions.
Freeze current reviewed bytes without altering the normal index or unrelated
working files. Preserve version/runtime 0.2.3, OTA disabled and production demo0.

Source acceptance: **983/983** full verification, **31 + 34** sleep browser
scenarios, **3/3** isolated half-day native component flows and bounded visual
review **ship**. Milk-capacity acceptance is recorded in `docs/VALIDATION.md`.
Run full verification again inside frozen source before local EAS24.8.0/Xcode26.5
archive. Inspect all three signed targets, actual Hermes configuration/features,
source equality, Store profiles, entitlements, locales and dSYM UUIDs before
Apple validation and one guarded upload. Keep delivery receipt and distinguish
upload, Apple processing, internal availability and physical acceptance.

The screenshot-derived `work/sleep-user-preview-20261012/` data and QA entrypoints
are private, ignored and expressly excluded from the source snapshot and package.
Normal `index.ts` → `App.tsx` is the only release entry. No screenshot-derived
baby data, inferred birth date, credentials or QA shell may enter the release.
Physical Store app and user data remain untouched. Remove only operation-owned
temporary signing/upload key copies, retaining originals and release evidence.
Results below are recorded after completion, not inferred from this contract.

### Frozen build and signed-package verification

- Live resolved EAS configuration at **07:00:44 UTC** confirmed Store
  distribution, remote existing credentials, production environment/channel,
  auto-increment62→63, version/runtime0.2.3, expected team/project/three targets
  and OTA=false. Exact candidate63 was absent at **07:00:08 UTC**; public
  **0.2.2 (58) READY_FOR_SALE / AFTER_APPROVAL** was unchanged.
- Source frozen at **07:00:35 UTC**: base commit
  `43e7885257cd18c9d97ad2766c6124a6aec4aadf`, tree
  `613f1fa742fb0a2171178ee807e0e63de9f18d30`, **506 files**, exact
  **27 modified +14 added, zero deleted** against predecessor62. Independent
  audit matched Git blobs, current reviewed bytes, archive and staging; private
  preview, QA entrypoints, credentials and work directories are excluded.
  `freeze-audit.json` and `independent-source-audit.md` retain evidence.
- Frozen `npm ci` and full TypeScript/verify passed **983/983**, zero failures
  or skips. Actual build hooks passed **35 Watch +10 Widget/bridge** Swift tests.
  Local EAS24.8.0 / Xcode26.5 archive succeeded without paid cloud compute.
  Existing Expo Doctor **19/21** maintenance findings (`splash` schema and SDK
  patch levels) remain recorded; no check suppression or dependency upgrade.
- Inspection at **07:10:05–07:10:17 UTC** matched all **428 packaged files**
  to the frozen snapshot, allowing only reviewed build-number/prebuild overlays.
  Phone/Watch/Widget are **0.2.3 (63)**, strict/deep signatures valid, same Store
  profiles as62, expected entitlements/App Groups and twelve locales. Actual
  Hermes has approved API/Entra, demo=false, coffee=true, runtime0.2.3, OTA=false,
  native IAP, privacy/support links and price protections.
- Feature inspection passed: automatic personalized sleep/no confirmation
  control, current-local-half dial, original dated endpoints and scalable range
  fallback; configurable default250 capacity, full milk readout and enlarged
  dual handles; prior Watch direct-save/discard and **120 localized values**.
  UI evidence is bound to exact source hashes and preserves physical/full-native
  acceptance limitations. Source/packaging checks are not clinical validation.
- Retained `artifacts/MyLittleDays-0.2.3-63-source.tgz` SHA-256
  `e220fdbe2e563d20f43dbceae503750b02a45b4dee9d4bcabb01ef31c1326544`;
  **17,311,991-byte** IPA SHA-256
  `2b644bb20779f935e2d9ce43e2374f954ef5180e795903d1d489f7d0759fed1c`;
  `MyLittleDays-0.2.3-63.dSYM.zip` SHA-256
  `75ba58d4be290dee28bd2813247f8e1335c29600272f8d47072e20f5eb4daa77`.
  Signed Hermes SHA-256
  `6fdd63def7f4e2c7065bedfcc2206183e1ec172ffe8db4fffc753da4ba51b4cd`.
  All three archive/export/dSYM UUIDs agree. Archive:
  `/Users/chao/Library/Developer/Xcode/Archives/2026-10-12/MyLittleDays 2026-10-12 18.05.00.xcarchive`.
- At **07:10:16 UTC**, removed only three exact operation-owned temporary p12
  copies; EAS temporary keychain/three imported profiles were also removed.
  Originals were not changed. Source/archive/IPA/symbols remain recoverable;
  `credential-cleanup.json` records the bounded cleanup. Apple validation,
  upload and actual TestFlight availability are separate checkpoints below.

### Apple validation and independent release gate

Official `altool` validation of that exact IPA returned **VERIFY SUCCEEDED with
no errors** at **07:12:05 UTC**. The fresh **07:13:14 UTC** Apple read still
found no indexed63; public0.2.2/58 and its selected build/release policy remained
unchanged. Independent final artifact audit at **07:13:13 UTC** returned **PASS**:
all frozen/packaged source, 37 accepted UI source hashes and nine evidence hashes,
three actual signatures/Store profiles, production Hermes flags and features,
private-preview marker absence, archive/IPA UUIDs and ZIP DWARF byte equality
were verified. `final-artifact-audit.json` preserves exact scope and outstanding
physical/full-native/clinical boundaries. A single guarded upload may now proceed;
no delivery or tester-availability result is inferred from validation.

### Upload receipt

At **07:15:49 UTC / 18:15 Melbourne**, the single official upload returned
**UPLOAD SUCCEEDED with no errors** for the inspected **17,311,991-byte** IPA.
Delivery UUID **`e4fe458b-73cd-4d18-bd50-9cdbf898afff`**; retain
`work/testflight-20261012-63/upload-attempt.json` and `upload.json`. Do not repeat
this upload. The uploader cleaned its operation-owned temporary API-key copy,
leaving managed credentials unchanged. Checkout `app.json` baseline advanced
62→63 only after this successful receipt, without changing the signed package.
Apple delivery processing, indexed build state and actual existing internal
group availability must still be read back before claiming it is ready to install.

### Final Apple acceptance and device boundary

At **07:19:18 UTC / 18:19 Melbourne**, exact delivery
`e4fe458b-73cd-4d18-bd50-9cdbf898afff` is **COMPLETE**, with zero errors,
warnings or infos. Exact **0.2.3 (63)** is **VALID / IN_BETA_TESTING**, already
associated with existing internal **Team (Expo)**
(`9c537271-fd52-413a-887d-fe95079a0086`) and **Early Birds**
(`5110f712-26d2-4151-b516-797adc018528`). No group or tester changes were needed.
Timestamped Apple readbacks in `work/testflight-20261012-63/` retain the receipt.

External state remains **READY_FOR_BETA_SUBMISSION**; no external beta or public
App Review was submitted. Public **0.2.2 (58) READY_FOR_SALE**, selected build
`5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f`, and AFTER_APPROVAL policy are unchanged.
No Apple metadata/privacy/commerce/region, GitHub or backend operation occurred.
This completes the requested internal TestFlight push, not public release.

Update through TestFlight to **0.2.3 (63)** without uninstalling. Physical iPhone
and Watch data were untouched by this release operation. Signed-device update
and retained-record verification, complete native Settings/SQLite/family flows,
real WatchConnectivity, gestures and VoiceOver remain acceptance work for the
installed candidate. Existing offline browser/synthetic native checks and Apple
processing are not substitutes for those checks or for clinical validation.

## Android local setup checkpoint — 17 October 2026

The user requested Android tooling and a test APK. Android-only Expo prebuild
passed in `work/android-local-20261017-5Y27bB/`, a separate snapshot of the current
app working tree. Original app/iOS source and public service configuration were
not changed. Google SDK licence acceptance and a phone/emulator choice are still
pending; no Android tools, APK or device installation is reported complete.

See [Android local setup](ANDROID-LOCAL-SETUP.md) for exact host/tool requirements,
remaining manual steps, live-service boundaries and artifact/device verification.
Use the approved public settings in section 12.1; no new Azure, GitHub, Expo cloud
or Apple configuration is required merely to produce this local test APK.

## Android local tools and verified APK — 18 October 2026

The user accepted the Android SDK licence, chose a physical Redmi Note 9 Pro
(Android 12/API 31, ARM64), and authorized USB debugging. Installed signed
Android Studio Rabbit 1 (2026.2.1) at `/Applications/Android Studio.app`, SDK tools
at `/Users/chao/Library/Android/sdk`, and verified Temurin 17 at
`/Users/chao/Library/Java/JavaVirtualMachines/temurin-17.jdk`. Source
`scripts/android-env.sh` for CLI work; in Android Studio's Gradle JDK setting,
select this Java 17 installation. Studio's first-run UI remains unconfigured.
No global shell files, cloud environment or service credentials were changed.

The Android-only working-tree snapshot `work/android-local-20261017-5Y27bB/`
built successfully using Java 17 and in-process Kotlin compilation. Build time
6m 33s; 1,159 automated tests and post-dependency TypeScript passed. Java 25
Prefab failure and Kotlin daemon-discovery workaround are documented in
[Android local setup](ANDROID-LOCAL-SETUP.md). Minimal source changes disable
Android backup/overlay permission and add compatible `expo-system-ui ~57.0.4`.
Existing SecureStore exclusions remain. iOS native/release state was not changed.

Verified standalone test APK:
`artifacts/android-test-20261018-aagnln/My-Little-Days-0.2.3-android-arm64-test.apk`,
38,019,664 bytes, SHA-256
`14588fafaa05910a93640360abaf3ba283203da5b5812eb0c755db78111c60cc`.
Package `com.littledays.babylog`, 0.2.3 (1), ARM64, min API 24 / target API 36.
Actual APK signature/alignment, non-debuggable manifest, backup exclusions,
OTA-disabled state and callback scheme passed. Independent final Hermes audit
confirmed demo=false and the four approved public API/Entra settings in section
12.1. This connects to the existing live API; no new tenant or backend is needed.
Signing uses the template's **test/debug certificate**, not Google Play signing.

The package was absent on the selected phone before installation. A preserving
`adb install -r` was started; Google Play Protect is awaiting user review.
Do not disable Play Protect or bypass its prompt. Installation/launch acceptance
is still pending; no sign-in, AI enablement, family write or data deletion was
performed. No paid Expo build, Apple submission, Azure change or GitHub push
occurred. Retain APK and inspection receipts for a later device readback.

## Minute-precision AI client — TestFlight 76, 18 October 2026

Owner requested the matching mobile update after the minute-validation backend
deployment. Use App Store Connect → My Little Days (`6809826484`) → TestFlight,
Apple team `A9974KXQ4G`, bundle `com.littledays.babylog`. Expo remains `expo4chao`,
project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, production environment/channel,
with the five approved public settings in section12.1. Build locally with
EAS24.8.0/Xcode26.5 and upload through Apple tooling; no paid cloud build or new
Azure/provider configuration is needed for this client release.

Candidate **0.2.4 (76)** derives from frozen75, not the dirty checkout wholesale.
Frozen tree `cf8c702655bf23f0477f236fdc1a2a6f23a6050c` has537 files, exactly
two minute-validation source/test overlays and three version-bookkeeping changes.
No Android/dependency changes are included. Signed IPA SHA-256:
`896c7425ab0fe382b2b23e9b95d6451b2775e955b22c96ab480e9582415acd6e`.
Phone/Watch/Widget all0.2.4(76), original Store profiles, production configuration,
runtime0.2.4, OTAoff, code/signatures and dSYM UUIDs verified. Full1,166 / focused
AI209 / browser58+4+5 and native model35+10 tests passed. Production Hermes was
reproduced byte-for-byte to verify the optimized minute validator; private
function names are not a valid compiled-code presence check.

Apple validation passed08:59:37 UTC; one upload succeeded09:01:48 UTC, delivery
`acc77345-a045-439c-8480-157dbcb92517`. Final readback09:05:16 UTC confirms delivery
COMPLETE with no errors/warnings and build76 VALID/IN_BETA_TESTING. Existing
internal groups Team (Expo) and Early Birds both have access, with no group/tester
changes. Public0.2.3(75) remains READY_FOR_SALE on the same IDs. External beta
state is READY_FOR_BETA_SUBMISSION, not submitted. Do not repeat the upload.
This was not a public App Review submission or release.

Operation-owned temporary signing copies/keychain/profiles were removed; managed
credentials and retained release artifacts remain. MyPhone is still unavailable:
no uninstall/data reset/live-family AI request or device acceptance was performed.
Update through TestFlight without uninstalling, then check history and AI results.
Inherited Expo Doctor/dependency warnings remain maintenance debt, not a clean
security certificate. See [the release receipt](AI-MINUTE-TESTFLIGHT-2026-10-18.md)
for exact source/artifact evidence, warning scope and separate acceptance gaps.

## Remaining-day AI contract — local preparation, 18 October 2026

Owner changed the prediction requirement to now → next local midnight, using
the previous seven complete local days excluding today as the main pattern,
today as adjustment context, and exact age. The later same-day prompt refinement
is recorded in [Seven-day-first prompt](AI-SEVEN-DAY-PROMPT-2026-10-18.md). Implementation/verification is tracked
in [Remaining-day AI predictions](AI-REMAINING-DAY-2026-10-18.md). This checkpoint
does not deploy the API or replace TestFlight 76/public build 75.

When publication is requested, preserve the existing reticle.com.au tenant,
`my-little-days-pilot-rg`, API `little-days-api-522fpstfbtds2`, database
`little-days-family`, credentials, history epoch and operational settings:

1. GitHub `github4me/my-little-days` → existing protected backend release workflow:
   publish only the reviewed remaining-day diff through the plugin, freeze the
   release SHA, and deploy backend compatibility **before** the new mobile app.
   No new migration or Azure setting is required. Verify ordinary catalog checks
   report zero pending scripts and signed-in capability JSON has
   `remainingDaySchemaVersion: 3` and `remainingDayConsentVersion: sleep-ai-v2`
   (job envelope consent remains `sleep-ai-jobs-v1`). Old schema-2 behavior must
   remain supported for installed clients; readiness alone is not that proof.
2. Review the existing public privacy/support wording in the privacy repository
   for seven complete prior local days plus today and remaining-day output. No new
   recipients, stored data category or consent version is introduced. This task
   changes in-app wording only; no public page or Apple declaration is published.
3. Expo project/production environment and Apple target remain those in the
   TestFlight 76 section. Resolve fresh version/build numbers, freeze a reviewed
   mobile snapshot, build locally and upload through Apple tooling only when
   requested. Verify processing and existing tester-group availability separately.
4. Physical iPhone acceptance: update without uninstalling; retain history;
   confirm recorded green arcs persist when AI sends only future periods,
   ongoing starts stay unchanged, predicted/settling endpoints stop at local
   midnight, and app switching resumes the durable request. Use approved test
   data; no destructive family/account tests on production. These checks remain
   outstanding until actually performed.

## Remaining-day AI deployment and TestFlight77 — 18 October 2026

Owner authorized deployment and TestFlight upload. Backend deployed and
TestFlight0.2.4(77) internally available at13:06 UTC /19 October00:06 Melbourne. See
[release receipt](AI-REMAINING-DAY-TESTFLIGHT-2026-10-18.md).
Existing tenant `reticle.com.au`, subscription `4768a858-f23f-4a39-bb64-eabc9c142627`,
resource group `my-little-days-pilot-rg`, API `little-days-api-522fpstfbtds2`, SQL
`little-days-sql-522fpstfbtds2` / `little-days-family` remain the targets.

GitHub plugin published only13 reviewed backend/test/doc files as
`3e79a3d80b62cd440e16bfee0fbbb92db584c790`. Deploy workflow run39128756633 uses
the trusted branch, `database_bootstrapped=true`, `adopt_ef=false`; no new SQL
script or setting. Both environments' branch restrictions, target variables and
actual protection settings were checked before dispatch. Release CI's real SQL
tests passed782 API +137 migrator tests, zero failures/skips. All five deployment
jobs succeeded; no-op catalog verified zero pending scripts before/after,
temporary runner rule removed12:53:18 UTC. API deployment
`e0df83c4-173b-422d-a874-c43ecff1e943` passed health12:55:39; independent checks
12:56:05 returned live/ready200 and unauthenticated AI jobs capabilities401.

Local-only Apple candidate0.2.4(77), source tree
`be594e3ad473a8f5927743a1f0edbb276675556a`, is derived from frozen76 with only
reviewed remaining-day changes. Use existing Expo production/store configuration,
Apple app6809826484/teamA9974KXQ4G and managed Phone/Watch/Widget profiles.
Frozen verification1,160 passes and fresh browser70+4+5 passed. Native Watch35 /
Widget10 passed; all three Store signatures/profiles, packaged production values,
runtime0.2.4, OTAoff and dSYM UUIDs verified. Signed Hermes is byte-identical to
recompiled reviewed production JavaScript. IPA SHA-256
`adb8a860727cbc0736bd13fab42effbb459aa298b51df1166a9aad4a8bf2cff8`.
Apple validation13:00:07 and one upload13:02:18 UTC succeeded without errors;
delivery `93de67a9-6f84-44c0-8307-95d251c62c13` COMPLETE,77 VALID/IN_BETA_TESTING
at13:06:04 UTC. Existing Team (Expo) and Early Birds groups have access without
mutation. Public0.2.3(75) remains READY_FOR_SALE; no App Review/public release or
external beta submission. Temporary signing copies/keychain/profiles cleaned,
managed credentials retained. MyPhone unavailable; no uninstall/data reset or
physical acceptance. No paid EAS cloud build or real-user AI inference.

Public support/privacy versioned wording updated through the GitHub plugin in
`github4me/my-little-days-privacy` commit
`facc9b39894ee14d8769974075b074679caf2855`. Both live Pages returned200 with the
exact new wording13:04:02 UTC. Existing data categories and consent unchanged;
no retention/spending-dashboard or provider-setting change.

## Full AI exchange capture — local-only implementation, 19 October 2026

See [the local capture contract](AI-REQUEST-CAPTURE-2026-10-19.md). No Azure,
GitHub release, Apple, public privacy/support or provider setting changed in
this task. `SleepAi__FullRequestCaptureEnabled` remains **false by default**;
production activation is not approved while the app's request-clearing promise
remains unchanged. This code does not itself fix the latest provider failure.

For a separately authorized future backend release, target tenant
`reticle.com.au` / `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
`my-little-days-pilot-rg`, API `little-days-api-522fpstfbtds2`, SQL server
`little-days-sql-522fpstfbtds2`, database `little-days-family`:

1. First run disposable-SQL verification and capacity/disclosure review. Freeze
   the source and preserve unrelated live configuration, quotas, model and Fast.
2. GitHub → Deploy family API and database, trusted
   `feature/family-invitations`, `database_bootstrapped=true`, `adopt_ef=false`.
   Apply additive `0014_SleepAiExchangeCapture.sql` before its API: nullable
   `SleepAiJobs.ExchangeHistoryEpoch` and restricted `SleepAiExchanges`, with
   verified expiry/lifecycle indexes/checks and existing runtime-role grants.
   Require actual catalog verification and explicit zero pending scripts.
3. Leave API → Environment variables → App settings
   `SleepAi__FullRequestCaptureEnabled=false` unless a separately approved
   activation scope is established. New rows are stamped only at enqueue;
   existing jobs are not backfilled. No mobile setting or new TestFlight build
   is required for this backend-only feature.
4. Verify the signed-in, scoped wire-capture/expiry/revocation path using
   authorized test data before claiming capture active. Inspect only current
   epoch and unexpired rows. Never export private bodies into Git/application
   logs or copy authorization headers. Preserve the retained operator-IP rule;
   remove only release-owned temporary firewall state.
5. Restore/rollback maintenance must purge `SleepAiExchanges` as well as
   `SleepAiFailedOutputs`, suppress the corresponding capture authority, and
   verify expiry/current-history boundaries before traffic resumes. Seven-day
   active-row expiry is not a new backup-retention promise.

These are future steps, **not deployment evidence**. Local fake-wire tests pass;
SQL-backed verification is pending a disposable server (Docker daemon currently
unavailable). There was no live inference or device test in this task.

## Full AI exchange capture — activation release candidate, 19 October 2026

Owner explicitly authorized all-user activation after the initial disabled
implementation. Release configuration sets SleepAi:FullRequestCaptureEnabled=true
for all newly enqueued resumable AI jobs, preserving initial AI consent, access
checks, model, quotas and revocation cleanup. No mobile update or public policy
change is part of this release. The request-clearing disclosure discrepancy
remains outstanding; it is not represented as resolved.

Target: reticle.com.au tenant 7b7e6e31-a778-4334-aee2-e969fa27fd0e, subscription
4768a858-f23f-4a39-bb64-eabc9c142627, my-little-days-pilot-rg, API
little-days-api-522fpstfbtds2, SQL little-days-sql-522fpstfbtds2 / little-days-family.
Use Deploy family API and database on feature/family-invitations,
database_bootstrapped=true, adopt_ef=false. Run disposable-SQL verification,
apply only additive 0014_SleepAiExchangeCapture.sql before its API, require
catalog verification and zero pending scripts. Preserve the retained operator
IP rule; remove only release-owned temporary runner firewall rules.

Capture retains provider JSON bodies and safe correlation/status/timing in
restricted dbo.SleepAiExchanges for seven days, with hourly bounded cleanup.
Exclude authorization headers and configured API key. Bodies above1MiB are
explicitly marked truncated; capture is best effort, not lossless auditing.
Cancellation, account/family revocation and restore-epoch boundaries still
apply. Before opening a restored/rolled-back database, clear SleepAiExchanges
as well as SleepAiFailedOutputs under maintenance. No private bodies in Git,
application logs, screenshots or release receipts.

Deployment, effective-configuration and SQL-backed capture verification remain
pending. Generic health is not live inference/capture acceptance. See
[the capture contract](AI-REQUEST-CAPTURE-2026-10-19.md).

## Full AI capture activation completed — 19 October 2026

This supersedes the earlier local-only/pending activation checkpoint. The owner
explicitly authorized all-user capture without public policy/consent changes.
Runtime `d19200022d32bf760f8986318799abf65f51e51a` deployed successfully in
[run39133786764](https://github.com/github4me/my-little-days/actions/runs/39133786764).
See [the deployment receipt](AI-CAPTURE-DEPLOYMENT-2026-10-19.md) for frozen
source/artifact hashes and exact tests, configuration and acceptance evidence.

Existing reticle.com.au tenant/subscription, my-little-days-pilot-rg and
little-days-api-522fpstfbtds2 / little-days-sql-522fpstfbtds2 /
little-days-family were verified unchanged. In GitHub → Deploy family API and
database, use trusted feature/family-invitations with
database_bootstrapped=true and adopt_ef=false. Release verification passed806
API +157 migrator tests with zero skips. Only additive0014 was applied, catalog
verified and pending scripts0; the temporary runner rule was removed14:01:50 UTC.
Preserve the separately approved retained operator-IP rule.

Azure → API → Environment variables → App settings had no
SleepAi__FullRequestCaptureEnabled override. Reviewed package appsettings sets
SleepAi:FullRequestCaptureEnabled=true. Existing model/Fast/quotas/AI approvals
were preserved. No manual Azure setting/resource/cost or identity change was
needed. Both deployment environments restricted the trusted branch, with no
reviewer/wait gate and admin bypass on; these controls were read, not changed.

API package deployed14:02:51 UTC; independent live/ready200 and unauthenticated
jobs capabilities401/no-store at14:03:10–11. Live SQL confirmed the table/job
column and five trusted CHECKs. First capture query returned0 rows; signed-in
request/response acceptance and underlying provider-error diagnosis remain
outstanding. Generic health is not that evidence. Read only current-history,
unexpired rows; never export private bodies or credentials into release records.

Seven-day capture applies to new resumable jobs for AI-enabled users, excludes
credentials, has explicit1MiB/body truncation markers and best-effort gap
metadata. Existing cleanup/authority/epoch boundaries remain. Restore/rollback
maintenance must purge SleepAiExchanges with SleepAiFailedOutputs before
reopening traffic. Public request-clearing wording remains inconsistent; no
privacy text changed. Backend-only: no TestFlight/App Review submission or
physical-device acceptance occurred in this deployment.

## AI schema correction — release candidate, 19 October 2026

Owner authorized “fix deploy” after live capture identified schema3 HTTP400
invalid_json_schema (`$ref` with a description sibling) and older schema2
recorded_sleep_missing failures for cross-midnight evidence. See
[the bounded correction and test matrix](AI-SCHEMA-FIX-2026-10-19.md).
Descriptions move to containing definitions; validation is not weakened.
Legacy whole-day instructions explicitly preserve overnight recorded endpoints.

Reuse tenant reticle.com.au, subscription4768a858-f23f-4a39-bb64-eabc9c142627,
my-little-days-pilot-rg, API little-days-api-522fpstfbtds2, SQL server
little-days-sql-522fpstfbtds2 / little-days-family. GitHub → Deploy family API
and database → trusted feature/family-invitations, database_bootstrapped=true,
adopt_ef=false. Freeze reviewed source first and keep the branch fixed through
deployment. Require real-SQL CI and actual catalog verification with zero
pending scripts; there are no new/modified SQL scripts in this correction.

No new Azure setting, identity, quota, provider model/Fast, capture retention,
cost, public privacy/consent or app distribution step is introduced. Recheck
live environment targets/protection settings; preserve existing AI approvals
and the retained operator-IP rule. Remove only this run's temporary firewall
rule. Verify package/runtime revision, startup and signed-in capture separately.
No TestFlight rebuild is needed; live model acceptance remains pending.

## AI schema correction deployed — 19 October 2026

Runtime bb826c70e898cd068289703d7321a6194771fffb was deployed successfully by
[run39144141365](https://github.com/github4me/my-little-days/actions/runs/39144141365).
See [the completion receipt](AI-SCHEMA-FIX-2026-10-19.md#deployment-completed)
for frozen source and downloaded artifact hashes, exact test results and gaps.
Release CI passed811 API +157 migrator tests, zero failures/skips; all browser
gates passed. Package embeds the exact corrected reference-only schema.

Actual GitHub environment settings and unchanged reticle.com.au target values
were rechecked before dispatch. Trusted feature/family-invitations,
database_bootstrapped=true, adopt_ef=false. No new script or manual Azure setting
was needed. Catalog verified pending0 at16:21:00/04/11 UTC; run-owned firewall
rule removed16:21:13. Retained operator-IP access remains unchanged.

Upload16:22:09 UTC; bounded cold-start checks became healthy16:23:35.
Independent16:24:20 UTC live/ready200, unauthenticated jobs capabilities401,
all no-store. No restart loop, identity/resource/cost/model/Fast/quota/capture
change, public disclosure update or Apple upload. A post-startup SQL check found
no new exchange rows; real-provider success and installed-device acceptance must
be verified on the next user request rather than inferred from health. Preserve
the existing capture/expiry/revocation/restore cleanup procedures.

## Apple App Review0.2.4(77) submitted — 19 October2026

Owner explicitly directed submission without correcting public/in-app privacy
wording. Submitted existing build77 at18 October19:51:55.614 UTC /19 October
06:51:55 Melbourne. Fresh API readback19:52:02 confirms WAITING_FOR_REVIEW.
See [the exact review receipt](APPLE-REVIEW-0.2.4-77-2026-10-19.md).

Target App Store Connect app6809826484 /teamA9974KXQ4G; new version resource
73bed9b0-213d-42a2-b657-0efb65eee7f2, existing accepted build
93de67a9-6f84-44c0-8307-95d251c62c13, submission
eee36c47-2c86-4165-b385-7154c667e7f6. Use App Store Connect → My Little Days →
Distribution → App Review to inspect this submission, not TestFlight beta review.
Existing release preference AFTER_APPROVAL/automatic to all users is preserved;
public0.2.3(75) was unchanged. Approval/publication remain pending.

Existing managed submission identity verified production target and accepted
signed77/hash/symbol/feature records. Created draft, retained12 COMPLETE gallery
images and listing content, saved truthful77 review notes/What's New, preserved
private review contacts/own-email OTP access, selected77, created one submission
item and submitted using the official API. No new binary, signing change, EAS
cloud build, App Privacy publication/attestation, agreement acceptance, commerce,
region, Azure or provider change. No private payload/contact/credential export.

The private review note accurately discloses full-exchange seven-day diagnostic
capture and that public/in-app retention text remains unupdated. This discrepancy
is not resolved by successful submission and may require Apple follow-up. Do not
report submitted, approved and publicly available as the same checkpoint.

## Google Play preparation — 19 October 2026

Owner requested preparation without a Play account; account creation is deferred.
No Play registration, upload, app signing, price/country selection or production
submission is performed. No paid Expo build, Azure/provider setting, public
privacy page or Apple release was changed. Existing phone data is preserved.

Read [the Play release checklist](GOOGLE-PLAY-RELEASE.md) for exact Console
locations, account/signing prerequisites, expected readbacks and acceptance gaps.
Use package `com.littledays.babylog`; legal developer/account type and any D-U-N-S
verification remain owner tasks. Dedicated upload-key creation and Play App
Signing remain pending; never publish using the existing Android test key.
English/Chinese listing, reviewer instructions and Data Safety worksheets are
drafts under `docs/google-play/`, not submitted or published answers.

`scripts/android-play-prepare.cjs` stages current source without copying dotenv,
cloud credentials, server or existing databases. Android-only prebuild succeeded
in `work/android-play-4vwaCu/`, staged version0.2.4/code2, source-input digest
`f0a50e68766978aa28a138cf98e4d6f12daf6be3efcb131bdb6e3cf0121a72dd`.
Root app/Apple version metadata is unchanged. Generated release signing is
explicitly null, not the public debug key. Java17/in-process Kotlin is retained;
local full-ABI App Bundle compilation and packaged verification are tracked below.
App verification passed1160 tests, zero failures/skips; the new four preparation
guard tests also passed. Native current-candidate acceptance remains separate.

Existing Redmi Note9Pro installed0.2.3/code1 matched APK SHA256
`14588fafaa05910a93640360abaf3ba283203da5b5812eb0c755db78111c60cc`
on19October. Launch returned Status:ok; process and foreground activity were
confirmed. No records were inspected or changed. The eventual Play signing key
will differ from this test certificate; do not uninstall/clear data to switch.

Before declaring Play readiness, reconcile actual seven-day full successful/
failed AI exchange capture with the older public/in-app failed-only wording,
verify external account-deletion request URL and Google-acceptable reviewer
access, and complete Android device acceptance/real screenshots. No disclosure
was changed or attestation made by this preparation. Preserve documented AI
quota/model/Fast/polling/capture, existing service identity and all revocation/
account/family semantics.

Local completion: full-ABI0.2.4/code2 bundle built successfully in10m23s/604tasks,
including release-vital lint. Retained
`artifacts/android-play-0.2.4-2-7s6lbi/My-Little-Days-0.2.4-2-UNSIGNED.aab`,
SHA256`2818ed56d597af399a67956b3ce9fbb168b683ebcca0ce9fce9b0d6a07c47f25`.
Google bundletool1.18.3 validates; all38 ARM64/x86_64 native libraries meet16KiB
ELF alignment, bundle declares16KiB ZIP alignment. Packaged manifest, backup
resources, exact public connection values, demo=false and AI schema3 verified.
Legacy storage remains maxSDK32; no camera/microphone/overlay/billing/AD_ID/broad
Android13+ media permission. See the linked checklist's completion section for
full verification receipt and limits; static checks are not device acceptance.

Matching test-key universal APK is retained beside it, SHA256
`8f3c7da185d54acc72bdd71228a521ff2e467679d27865c8ecc1b2a4f7d23892`;
signature and16KiB ZIP alignment passed, same actual bytecode as AAB. It is
**not installed**, not Play-signed and not a production upload. Dedicated upload
key, Play App Signing, account/Console access, accurate declarations/reviewer
access, real Android screenshots and native acceptance remain pending. No new
manual Azure/Expo/Apple setting is needed merely to retain these artifacts.

## 20 October 2026 — AI daily quota 1,000 and app reconnection recovery

User requested 1,000 AI generation attempts/day and 50 concurrent requests,
plus a fix for the AI control failing to return after status refresh. See
[scoped implementation and verification receipt](AI-RECONNECT-AND-QUOTA-2026-10-20.md).

Manual Azure change completed and verified by08:10UTC /19:10Melbourne:

- Tenant `reticle.com.au` (`7b7e6e31-a778-4334-aee2-e969fa27fd0e`), subscription
  `4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
  `my-little-days-pilot-rg`, existing production App Service
  `little-days-api-522fpstfbtds2`.
- Portal location: **Settings → Environment variables → App settings**.
  Added only `SleepAi__MaxRequestsPerInstancePerDay` with value `1000`;
  deployment-slot checkbox off. Chose Apply, then Confirm for the expected
  application restart. After completion, filtered that exact row and revealed
  only its non-secret value: readback `1000`.
- Concurrency remains50 and account/hour remains30 from the deployed package
  defaults; no overrides for either were present. Do not mistake the retained
  repository daily default200 for production: preserve the override on later
  deployments. The shared SQL attempt counter uses UTC-day boundaries and does
  not charge polling against generation limits.
- Kept AU$50 spending safeguards, model/Fast, existing capture/retention,
  service identity, credentials, SQL, hosting tier and instance count unchanged.
  No provider retention/spending dashboard, firewall or credential change.
- Expected result: runtime daily ceiling1,000 after configuration propagation.
  Verification: saved quota row1000 and `/health/ready` HTTP200
  `{"status":"ready"}`. No paid capacity test or signed-in SQL/provider proof
  is claimed from this health response. Safe screenshot retained locally at
  `work/ai-quota-1000-20261020.png`.

App-only source fixes preserve offline same-scope Turn off AI, offer Reconnect
AI, and recheck availability after a successful explicit identity/status refresh.
No forecast or sending permission is granted from cached presentation. Full
verify passed1,165 tests with no failures/skips; full-App synthetic AI browser
checks passed4 cases. Native/device acceptance and a new mobile build remain
pending; no TestFlight upload, OTA or Apple-review replacement was performed.
The isolated AI component browser suite passed72 cases, including narrow
English/light and Chinese/dark reconnect/opt-out controls, busy state and normal
control restoration. Exported-App navigation/local-record browser checks also
passed. These were network-blocked synthetic fixtures, not native/provider
capacity or production family-write tests.

## 24 October2026 — AI reconnection production/App Review release started

Owner requested production release and Apple review of the pending app fixes.
[Candidate0.2.5(78) receipt](AI-RECONNECT-RELEASE-0.2.5-78-2026-10-24.md)
records exact frozen scope and later verification checkpoints. Official Apple
readback23October21:06UTC shows public0.2.4(77), prior submission COMPLETE,
no active submission and next unused build78. Preserve AFTER_APPROVAL automatic
release; do not withdraw the already public version.

No Azure/GitHub deployment setting, quota, model/Fast, SQL, firewall, provider
retention/spending dashboard or infrastructure operation is needed. This is a
new production-configured mobile binary. Expo production public values were
freshly verified; use the existing project/team and managed Store signing. Build
locally only, freeze tree0155f90e639843e1c529cea99e1ee30c5ef8dc90 and inspect
the actual signed Phone/Watch/Widget and symbols before direct Apple upload.

Apple steps: App Store Connect → My Little Days → iOS Distribution → new0.2.5;
preserve existing listing/screenshots/private review contacts and automatic
release, select only the inspected processed78, provide truthful new review notes
and What's New, then submit one IOS app-version item. Verify WAITING_FOR_REVIEW
from the parent submission, not merely READY_FOR_REVIEW on its item. Report
upload, processing, TestFlight access, review submission and public availability
separately. The known diagnostics/disclosure discrepancy remains explicitly
identified in review notes; no public privacy update or attestation is authorized
or performed here. Handoff any new agreement acceptance to the owner.

Physical iPhone currently unavailable; device/native acceptance remains pending.
Frozen app verify passed1,165tests; archive/browser completion and Apple
readbacks will be appended after actual completion, not inferred from startup.

Completion: local archive21:18:51UTC, Apple validation21:21:45, direct upload
21:24:03UTC succeeded. Exact inspected IPA SHA256
`05c5bbacb6e17d110227fafdbc1a3dfca58014c22c6bd57b41c32c58ac3b68c7`;
signed Phone/Watch/widget0.2.5(78), production configuration, reconnection/minute
guards, Hermes bytecode parity and all three dSYM UUIDs passed. Frozen browser
72component/4full-App/5privacy plus navigation passed after correcting the
pre-/post-increment export timing; no version assertion was weakened. Swift
35Watch/10widget model tests passed. Temporary signing material cleaned; managed
credentials unchanged. Physical-device acceptance remains separate/unverified.

Build78 VALID and IN_BETA_TESTING with existing internal Team(Expo)/Early Birds
groups confirmed21:27:50UTC. New0.2.5 version
`11743ac0-5be4-49b8-93d8-443063ce723a`, build
`23e3abb4-bb8f-401b-a08e-10ec0f092b9f`, submission
`761b8120-4e43-4cbf-b00b-58a48981755d`. Submitted23October21:29:34.768UTC /
24October08:29:34Melbourne; fresh21:29:42readback WAITING_FOR_REVIEW.
AFTER_APPROVAL retained, public0.2.4(77) unchanged. Twelve screenshots/listing/
private contacts preserved; truthful new notes explicitly identify unchanged
diagnostic disclosure mismatch. No App Privacy accuracy declaration, public
privacy change, agreement acceptance, Azure/backend/SQL/provider setting or
paid Expo build. Apple approval/public0.2.5 availability is not yet confirmed.

Four scoped release/implementation/review-note documents were published through
the GitHub plugin as `56bd3c0a9812fee2450191e33c5acdfc31c1ca51` on the existing
trusted branch, with an expected-head lease against1a6092e. Fresh fetch confirms
exactly those four documentation files changed. No API/source/configuration
deployment was triggered by this record; the mobile candidate remains the
separately frozen537-file artifact/tree documented above. Unrelated dirty
workspace changes and the local checkout/index were preserved.

## 26 October 2026 — Lock Screen widget TestFlight-only release

Owner approved the design preview, then implementation and TestFlight upload.
Use [the scoped build81 receipt](LOCKSCREEN-WIDGET-TESTFLIGHT-2026-10-26.md).
No Azure resource, tenant, API, SQL, AI quota/model or public-store review change
is required. Existing app/widget App Group and provisioning identifiers remain.

Location: local Intel Mac → existing Expo `expo4chao/little-days` production
environment → Apple team `A9974KXQ4G`, App Store Connect app `6809826484`.
Fresh production readback must match the documented HTTPS API/Entra client,
tenant and scope, demo `0`, runtime0.2.5 and OTA disabled. Native build is local
only, from frozen tree `d1c4161139e056a2bc12b3f58b6937fee762e37e`; staging
build80 auto-increments to81 without changing checkout app.json. Inspect all
three signed targets and dSYM UUIDs before direct Apple-tool validation/upload.

Apple verification: TestFlight → iOS →0.2.5(81), require processing VALID, then
the existing internal Team (Expo) and Early Birds groups with IN_BETA_TESTING.
Do not create new groups or replace public0.2.5 build78 (READY_FOR_SALE at fresh
preflight). Record the delivery UUID and verify the exact uploaded IPA digest;
do not upload again just because initial processing has not appeared.

Device acceptance: open the new app to publish its authorized local snapshot;
long-press the iPhone Lock Screen → Customize → Lock Screen → Add Widgets →
My Little Days → rectangular care widget. Verify last-feed hours and
awake/asleep transition, both appearances and actual background refresh. The
iPhone was unavailable; simulator synthetic render tests are not device acceptance.
No new permissions, entitlements or paid service are needed for this family.

Version-train correction during validation: Apple rejected 0.2.5(81) with 90062
and 90186 because public0.2.5 is now approved and its pre-release train is closed.
No upload occurred. Preserve that signed artifact and failed validation receipt;
rebuild as **0.2.6(81)** from final frozen tree
`00e8186fd0174e4b1fd5b2ac3d66b2501902651d`, runtime0.2.6, OTA still disabled.
Only app/package version metadata differs from the previous candidate. Fresh
readback confirms81 remains unused and public0.2.5 build78 remains unchanged.
Final build/verification/Apple receipts use
`work/lockscreen-widget-release-20261026-r3/`; all earlier evidence is retained.

Final-candidate checks passed: 1,191 app tests, 14 bridge Swift tests and 35 Watch
tests; signed Phone/Watch/widget0.2.6(81), all 12 localizations, source/Hermes
parity, production configuration, OTA off and dSYM UUIDs. Local archive completed
08:07:56 UTC; exact IPA SHA256
`dfacdb37f8b6c3966ba09eb638f8bf2629914cf106fc2d491f01237d593c2e5e`.
Apple validation passed08:11:43; direct upload passed08:15:05 with delivery
`934181af-7884-4291-81fd-5dbdbf168fb5`. Initial08:16:40readback PROCESSING,
no errors/warnings; public0.2.5 build78 still READY_FOR_SALE and unchanged.
Temporary signing material removed; managed credentials unchanged. Physical
iPhone acceptance remains pending (device unavailable on the final recheck).

Completion confirmed26October08:28:54UTC /19:28:54Melbourne: **0.2.6(81)** build
`934181af-7884-4291-81fd-5dbdbf168fb5` is VALID and IN_BETA_TESTING with both
existing internal groups, Team(Expo) and Early Birds. Although both groups
advertise all-build access, the first processed-build relationship was empty;
the scoped operator attached those same two groups and verified the result.
No new tester/group, external beta review or public App Store submission was
created. Public0.2.5 build78 and backend/configuration remain unchanged.
The user can update through TestFlight, open the app once, then add the
rectangular My Little Days widget from Lock Screen customization. Physical
device behavior remains explicitly unverified; see the scoped receipt.

## 26 October 2026 — Widget fixes: local physical iPhone install

Owner requested installing the actual app onto the connected phone after the
synthetic preview. Scope is a standalone Release development build, not an
App Store/TestFlight submission or backend deployment. Upgrade the existing
`com.littledays.babylog` in place; do not uninstall, reset storage, seed records,
or test account/family deletion on this device.

Location: this Intel Mac → wired iPhone 11 (`MyPhone`), iOS26.1, Developer Mode
enabled → existing Apple development team `A9974KXQ4G`. Readback before work is
0.2.2(58). Reuse the existing Phone/Watch/widget development profiles, each
including this phone and valid until21September2027; phone/widget retain App
Group `group.com.littledays.babylog.widgets`. No new portal registration or
credential is required. Current production Expo environment was reread and
matches the documented API URL, Entra tenant/client/scope and demo0.

Freeze TestFlight81 tree `00e8186fd0174e4b1fd5b2ac3d66b2501902651d` plus only
the16 widget/model/localization/test edits, and local-only build number81.1:
tree `8383d899313d97127d1521e72f191e82f7a03843`, version/runtime0.2.6,
OTA disabled. This includes the accessory privacy-redaction/text-size fix and
the medium Home Screen sleep interval. It intentionally does not bundle the
pending account-retention confirmation copy before its backend activation.
Account-retention and collaboration server deployment remain separate work.

Evidence and exact helpers: `work/widget-phone-install-20261026/`. The
`source.json` manifest identifies all541 files and the scoped17-file difference;
source archive SHA256 is
`0ba8e59762112bb479fa7cbface44ee93e82117cfcf7167638d80f660665ffd2`.
`prepare.cjs` uses an alternate index and isolated temporary source, preserving
the dirty checkout. `build.cjs` verifies live public Expo values, installs the
locked dependencies, runs app/Swift checks and generates the native project.
No EAS cloud build is used. CI is unset for the Release bundle; public API/Entra
values are explicit, dotenv is disabled, and provider secret variables are
removed from the build environment.

Initial `pod install --deployment` detected an ExpoModulesCore checksum change.
Comparing generated podspecs proved only the absolute local tarball paths
changed with the temporary source directory; versions/configuration are equal.
Normalize only that generated lockfile checksum, then retain `--deployment`.
`native-retry.cjs` verifies the exact allowed lockfile difference and matching
Pods manifest before building. Dependency versions were not upgraded.

Verification already passed: `npm run verify`1,192 tests, widget bridge Swift16,
Watch Swift35; zero failures. All541 frozen source hashes remain unchanged
after prebuild. Native build, signed-bundle inspection, device install/launch
and real widget acceptance are separate checkpoints; append actual results
below rather than treating successful compilation as device acceptance.

Native Release build completed successfully. Signed-bundle inspection at
09:30:12UTC confirms Phone/Watch/widget0.2.6(81.1), all12 catalogs, development
profiles including this phone, unchanged App Group, production API/Entra/demo
configuration, OTA off, and byte-for-byte recompiled Hermes parity. The embedded
JS SHA256 is
`535d78148ec257e974aa711a7ab3c05ba45935ffcdfa4ac5fca38a64a5060ffd`.
All541 frozen source files remain exact; receipts are `inspection.json`,
`build-result.json`, `build.log`, test logs and `pods-path-verification.json`.

**Installation is blocked, not completed.** Attempts at09:30:22 and09:31:23UTC
both returned CoreDevice3002 / IXErrorDomain46: an App Store-owned coordinated
install already exists for this exact bundle and conflicts with the developer
installation. The readback still shows0.2.2(58). No uninstall, data reset,
reboot, backend deploy or TestFlight upload was performed. The owner was asked
to finish or cancel the App Store download/update (not delete the app) and
keep the phone unlocked. After that, retry `devicectl device install app` with
the inspected `.app` from `build-result.json`, retain a new receipt, launch it,
then independently verify the installed version and process. Real widget
placement/refresh acceptance remains pending. Do not work around the conflict
by deleting the data-bearing app.

## 26 October 2026 — Widget fixes and larger elapsed text: TestFlight82

The owner requested TestFlight distribution after the Home Screen elapsed-text
increase. This supersedes the earlier local81.1 device-install artifact for this
UI request; that artifact does not contain the final typography change.

Location/environment: this Intel Mac, existing Expo project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6` production environment, Apple team
`A9974KXQ4G`, ASC app`6809826484`. Fresh live public configuration matches the
documented API/Entra tenant/client/scope and demo0. Apple readback confirms
build81 VALID/IN_BETA_TESTING, unused82 and public0.2.5 build78 READY_FOR_SALE.
No Azure settings, SQL/data, public listing or public release are changed.

Frozen source tree`6a8229132782989c075c7ac4a4495a50c848663b` is TestFlight81 plus
exactly16 reviewed widget/model/catalog/test files and staged app build metadata.
Version/runtime0.2.6, staged build81 → signed82 through the existing local-only
production auto-increment profile, OTA off. Source archive SHA256:
`3a19052972abb30e3f4042ba949fbea36d70c0edd530309461132c004facb8cd`.
Account-retention server/copy changes remain excluded and undeployed.

Use the source manifest and guarded helpers in
`work/widget-fixes-release-20261026/`: verify frozen hashes, app and Swift suites;
build locally with existing managed Phone/Watch/widget App Store credentials;
inspect actual three-target signing/configuration/source/Hermes and dSYM parity;
validate/upload the exact IPA with Apple tooling; wait for VALID and attach only
the two existing internal groups, Team(Expo) and Early Birds. Expected outcome:
0.2.6(82) available in those TestFlight groups, public build78 unchanged. Never
equate upload or layout preview with physical widget acceptance. See
`docs/WIDGET-FIXES-TESTFLIGHT-2026-10-26.md` for scoped acceptance/evidence.

At this checkpoint only preflight/source freeze is complete; test, archive,
upload, processing and tester-access results will be recorded after readback.

09:44:28UTC: frozen-source verification passed1,192 app tests,16 widget/bridge
Swift tests and35 Watch Swift tests, zero failures. Receipt binds the exact tree
and log hash. The guarded local production archive is now starting; no upload
or availability is implied by these test results.

Local archive completed09:52:16UTC. Signed IPA SHA256
`ea11a0e61ecc682011958a315749d115af84524f6fb1359a2dbb10a9f7717f87`:
`artifacts/MyLittleDays-0.2.6-82.ipa`. Inspection confirmed store-signed
Phone/Watch/widget0.2.6(82), unchanged existing profiles/team/App Group,
production configuration and OTA off; source/generated-source/signed-Hermes
parity, all12 packaged sleep-label translations, requested widget changes and
all three dSYM UUIDs passed. Build-keychain/profiles and the three operation-owned
P12 copies were removed, without rotating or deleting managed credentials.
Apple validation is in progress; no upload/availability claim yet.

09:56:00UTC: Apple validation returned `VERIFY SUCCEEDED with no errors` for the
inspected82 IPA. Direct Apple upload started using the same hash; wait for its
receipt and subsequent VALID/IN_BETA_TESTING readback before reporting access.

09:58:46UTC: direct upload succeeded with no errors, delivery
`20c8de00-bf27-4149-961a-85ab8f3ee58a`, exact inspected IPA hash. Processing and
the existing internal group relationships are now being verified separately.

Completion confirmed26October2026 **10:08:43UTC /21:08:43Melbourne**:
delivery COMPLETE with no errors/warnings; **0.2.6(82)** build
`20c8de00-bf27-4149-961a-85ab8f3ee58a` is VALID and IN_BETA_TESTING. Both existing
Team(Expo) and Early Birds internal groups were already attached when processing
completed, so the guarded final access check required no group write. No new
testers/groups or App Store review/public release were created. Public0.2.5
build78 remains READY_FOR_SALE and unchanged; backend/account-retention remain
unchanged. Final receipt: `work/widget-fixes-release-20261026/internal-testflight.json`.
Update normally through TestFlight and open the app once. Actual physical
WidgetKit background refresh/lock transitions/VoiceOver remain pending user
acceptance; native synthetic layout and automated tests are not that acceptance.

## 26 October 2026 — App Review 0.2.6(82); backend activation held

The owner requested App Store review and backend deployment if compatible.
Location/environment: existing Apple team `A9974KXQ4G`, ASC app `6809826484`,
existing production Expo configuration. Reused the already processed local
store-signed build82; no paid/cloud build or new binary upload was needed.

Fresh read-only checks verified build82 VALID/APP_STORE_ELIGIBLE, exact IPA
SHA256 `ea11a0e61ecc682011958a315749d115af84524f6fb1359a2dbb10a9f7717f87`,
frozen tree `6a8229132782989c075c7ac4a4495a50c848663b`, three signed targets,
production public configuration, OTA off, signed-JS/source/feature checks and
dSYM hashes. Public0.2.5(78) remained READY_FOR_SALE; no active submission or
pre-existing0.2.6 store draft existed. Existing12 en-AU screenshots were COMPLETE.

Apple operations used `work/widget-review-20261026/operator.cjs`, reusing the
existing managed submission key in memory without writing credentials/private
contacts. Exact sequence: `preflight`; `create --apply`; `metadata --apply`;
`select --apply`; `draft --apply`; `submit --apply`. Create only IOS version
`0.2.6`; preserve `releaseType=AFTER_APPROVAL`, copyright, existing listing,
screenshots/order and private reviewer contacts. Set What's New/review notes
from the reviewed files in that directory, select build
`20c8de00-bf27-4149-961a-85ab8f3ee58a`, create one submission/item, then set the
parent submission's `submitted=true`. Expected result is WAITING_FOR_REVIEW on
the version and parent, not merely READY_FOR_REVIEW on a child item. No privacy
accuracy attestation, legal acceptance, pricing or purchase-product resubmission
was performed. The existing diagnostic-retention wording gap remains explicitly
disclosed in review notes.

**Verified result at10:25:46UTC /21:25:46Melbourne:** version
`1f75d745-3dc7-4b1a-90bb-b2ae2bf83295` /0.2.6(82) and parent review submission
`6361f1e3-e0d0-4153-b9ec-a5b55f9a947c` are **WAITING_FOR_REVIEW**. Apple recorded
submission at`2026-10-26T10:25:37.617Z`. Exactly one item is attached to this
version/build. Public0.2.5(78) is unchanged. AFTER_APPROVAL remains the existing
automatic-release policy; review submission is not approval or public release.
Receipts: `work/widget-review-20261026/`; scoped report:
`docs/APPLE-REVIEW-0.2.6-82-2026-10-26.md`.

**Backend not deployed:** build82 still confirms that account deletion removes
shared contributions, while the pending retention worker preserves records and
tombstones. Matching app confirmation/help and public deletion copy were not
included in82/published. Hold this coordinated lifecycle change rather than
treat schema compatibility as sufficient rollout compatibility. The retention
product choice itself is already confirmed. Do not enable collaboration alone
with the old cleanup worker, which can erase tombstones/contributions. Build82's
collaboration remains server-capability gated; widget changes need no new API.

Fresh workflow history still showed API/database deploy#32 (`39144141365`) as
latest; no new workflow or Azure/SQL change was made. A single `/health/live`
check at10:22:49UTC returned200/ok; this is not signed-in SQL/runtime-SHA proof.
Using the .NET run-tests skill and existing10.0.401 SDK, the disposable-local-SQL
helper `node work/account-retention-widget-20261026/test-sql.cjs` passed32,
failed0, skipped0; solution build had0 warnings/errors and discovery passed.
Only its generated SQL container/network were removed; test reports remain.
This does not replace exact-revision CI or coordinated app/copy verification
before a later backend deployment. Actual locked WidgetKit acceptance remains
pending; no data-bearing app was uninstalled.

## 27 October 2026 — Backend deployment authorized independently of wording

The owner explicitly requested deployment without the deletion-wording update.
Do not reimpose the 26 October copy coordination hold or change app/public copy
in this backend-only operation. Publish the four reviewed retention backend/test
files over `86841a7c5909cbe06d538907bc95f3a6ccdfe36d` using the GitHub plugin and
an expected-head lease; deploy collaboration and retention together.

Location: GitHub `github4me/my-little-days`, Actions **Deploy family API and
database**, branch `feature/family-invitations`; existing reticle.com.au tenant,
production subscription `4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
`my-little-days-pilot-rg`, App Service `little-days-api-522fpstfbtds2`, database
`little-days-family`. Exact inputs: `database_bootstrapped=true`, `adopt_ef=false`.
Expected result: exact-revision SQL-backed CI passes, catalog verification and
zero pending migrations, temporary runner firewall rule removed, API artifact
deployed and liveness healthy. Do not treat these as real-device destructive-flow
acceptance. Fresh environment inspection: both deployment environments allow
only the trusted branch, with no reviewer/wait gate; target identifiers match.
No environment protection or cost/quota setting is changed.

The frozen release and measured outcome will be recorded in
`docs/FAMILY-RETENTION-BACKEND-2026-10-27.md`. At this preparation checkpoint,
deployment has not yet been dispatched. App Store review and wording are left
unchanged as requested.

**Completion:** runtime `b965493f1ba9f164d99b48698b9945721d49363e` deployed in
GitHub run 40392392849/deployment 33, attempt 2, all five jobs successful. Exact
revision SQL CI: API 845+migrator 157 passed, failed 0/skipped 0. Independent push
CI also passed after an unchanged browser retry. Deployment attempt 1 was
cancelled before any production job because its browser dependency download
was unusually slow; only that verification job/dependents were retried, with
the same source and full checks. No test or protection was weakened.

Catalog checks explicitly reported pending 0 before/through/after the no-op;
runner rule `github-db-40392392849-2` was removed 20:20:13 UTC on 26 October.
Deployment downloaded and verified API artifact 12686245659, SHA256
`4bace42c96b870c527605f9b20038a8e7966175ceab108171416ef0308be1112`.
Azure deployment `1ca0846f-b45d-4025-8e52-be9ec9ca1f52` is Succeeded (Active),
package completed 20:21:18 UTC. Bounded cold-start checks recovered 20:22:55 UTC.
Independent 20:23:39 UTC /07:23:39 Melbourne checks returned live 200, ready 200,
anonymous capabilities 401, all no-store. Daily quota override 1000 was freshly
read; package concurrency 50/account-hour 30 and existing AI settings preserved.
No new service, tier, credential, infrastructure-gate, Apple or mobile change.
Shared records/tombstones are now retained on account deletion; active-member
collaboration uses last successful server save/first deletion for marked
operations. Physical signed-in/two-device acceptance remains unverified; no
real account was deleted for testing. See the scoped report for complete
artifact/source evidence. This supersedes only the dated deployment hold above;
the user-requested wording gap remains unchanged.

## 27 October 2026 — Widget hours/minutes and larger Lock Screen text: TestFlight83

The owner requested TestFlight only. Location/environment: this Intel Mac,
existing Expo project `a5210f78-8729-46d4-82a4-7d1d40d30ac6` production,
Apple team `A9974KXQ4G`, App Store Connect app `6809826484`. Fresh readback
confirms production API/Entra IDs/scope/demo0 and public **0.2.6(82)**
READY_FOR_SALE. No new public review is requested. Build83 is unused;
use version/runtime0.2.7 rather than attempting the now-closed0.2.6 train.

Frozen tree `c75c5b2811c623a90b8b21b6d28a32849291caf7` is build82 plus
16 scoped widget/model/catalog/test files and three version-metadata files,
541 files total. Source SHA256:
`6842592198fa4e1a1ff176d1c516fbc9cd7042856e1d236c616e24212859199e`.
The mutable checkout, unrelated pending edits and Git index are not release input.

Execute the guarded helpers in `work/widget-readable-release-20261027/`:
verify the frozen source/tests; build using local EAS/Xcode production with
staged82 → signed83, OTA off and existing Phone/Watch/widget App Store profiles;
inspect signatures, runtime/configuration, source/Hermes and symbols; validate
and upload that exact IPA using the existing submission key; read back VALID
and IN_BETA_TESTING in only the existing Team(Expo) and Early Birds groups.
Expected result is TestFlight0.2.7(83), not App Store submission/public rollout.
Recheck public0.2.6's build relationship and release policy remain unchanged.
No Azure/backend/database or public disclosure changes are part of this task.

At this checkpoint source freeze is complete; later gate results are not yet
confirmed. See `docs/WIDGET-READABILITY-TESTFLIGHT-2026-10-27.md` for evidence
and the outstanding real-device WidgetKit acceptance boundary.

06:35:16UTC /17:35:16Melbourne: exact frozen-tree verification passed1,193 app
tests,21 widget/bridge Swift tests and35 Watch Swift tests, zero failures.
Local production archive is starting with existing managed credentials.
Signing, upload, processing and tester availability remain separate checkpoints.

06:43:15UTC: local archive completed. IPA SHA256
`552f7a2c37c02e68e889b9f546e30b84ef8637f03a48220400a2fbb117dc39c0`.
06:44:02UTC: inspection verifies three App Store-signed0.2.7(83) targets,
existing profiles/team/App Group, production public configuration, runtime0.2.7,
OTA off, frozen/generated-source and signed-Hermes parity, larger Lock Screen
type/hour-minute durations/all12 catalogs, existing AI/collaboration guards and
matching native dSYM UUIDs. Apple validation is now starting for this exact IPA.

06:46:26UTC: Apple validation passed with no errors for the inspected IPA hash.
Direct Apple upload is starting. Operation-owned temporary P12 copies and build
keychain/profiles are removed; existing managed credentials remain unchanged.

06:48:27UTC /17:48:27Melbourne: direct Apple upload succeeded with no errors,
delivery `18dd5758-30d2-4894-9ee6-33c5d1c723bb`, same inspected IPA hash.
Processing and existing internal tester access are being checked separately;
never duplicate-upload while this successful delivery is processing.

**Completion confirmed06:59:35UTC /17:59:35Melbourne:** delivery COMPLETE with
no errors/warnings; **0.2.7(83)** build`18dd5758-30d2-4894-9ee6-33c5d1c723bb`
is VALID and IN_BETA_TESTING in both existing internal Team(Expo) and Early Birds
groups. Group relationships were already attached when processing completed;
no new group/tester or external beta review is requested. Public0.2.6(82), its
build relationship and release policy are unchanged. No App Store submission,
backend deployment, public disclosure or existing managed credential change.
Update normally via TestFlight and open the app once; actual locked WidgetKit
layout/VoiceOver/background refresh remain device-acceptance checks.
Receipts: `work/widget-readable-release-20261027/`; source, IPA and dSYMs are
retained under `artifacts/MyLittleDays-0.2.7-83*`.

## 27 October 2026 — Lock Screen complete-label fix: TestFlight84

Location/environment: this Intel Mac, existing Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple team `A9974KXQ4G`,
App Store Connect app `6809826484`. The owner requested TestFlight only.
Fresh preflight confirms the five production API/Entra/scope/demo0 values,
latest beta0.2.7(83), unused84, public0.2.6(82) READY_FOR_SALE and no public
0.2.7 version. Leave the public build relationship/release policy unchanged.

Freeze build83 plus only `widgets/TodayWidget.swift` and `app.json` staged
build83 → signed84. Tree `35cf8843d555fbd2ce6479b1f4e1fd55968755fd` has541 files;
source archive SHA256
`2665c9ce5d467dd1fb8f793c478e372289cbca0e058f255c6bbd24c3e7b6cf35`.
Use the guarded helpers in `work/widget-label-fit-release-20261027/` to run
frozen verification, local EAS24.8.0/Xcode production archive, source/signature/
Hermes/symbol inspection, direct Apple validation and upload, then read back
VALID/IN_BETA_TESTING in existing Team (Expo) and Early Birds groups only.
OTA stays off; existing Phone/Watch/widget profiles and App Group stay unchanged.
No Azure/backend, App Store submission, disclosure, dependency or unrelated
checkout changes are included. Source freeze is complete; later gates remain
pending at this checkpoint. See `docs/WIDGET-LABEL-FIT-TESTFLIGHT-2026-10-27.md`.

07:38:18UTC /18:38:18Melbourne: frozen verification passed1,193 app tests,
21 widget/bridge Swift tests and35 Watch Swift tests. Local production archive
is starting; signing, upload, processing and tester availability are distinct
remaining gates.

07:46:23UTC: local archive completed, IPA SHA256
`44658829048c6073484738d2f10bdd946a3bcdfec169f6041e38f8172144d2ca`.
07:47:41UTC: inspection passes for all three App Store-signed0.2.7(84) targets,
production configuration/runtime0.2.7/OTA off, existing profiles and App Group,
frozen/generated widget source, complete-label layout, signed-Hermes parity,
existing AI/collaboration guards and native dSYM UUIDs. Removed only three
operation-owned temporary P12 copies; managed credentials are unchanged.
Apple validation is starting for the inspected IPA. Expo Doctor's19/21 result
has the same legacy splash/12 patch-update diagnostics as83; no new diagnostic
or suppression. No upload/availability claim at this checkpoint.

07:49:33UTC: Apple archive validation passed with no errors for the inspected
IPA hash. Direct upload is starting. Verify the delivery result and processing
before attaching only the two existing internal groups, if not already attached.

07:51:37UTC /18:51:37Melbourne: upload succeeded with no errors, delivery
`bd757ed1-9aa6-4dba-8412-fa2e3d892451`; uploaded IPA hash matches inspection.
Processing/internal availability remain separate gates. Do not repeat upload
while this successful delivery is processing.

**Completion confirmed07:55:36UTC /18:55:36Melbourne:** delivery COMPLETE,
no errors/warnings; **0.2.7(84)** build`bd757ed1-9aa6-4dba-8412-fa2e3d892451`
is VALID/IN_BETA_TESTING in both existing internal Team (Expo) and Early Birds
groups. They were already attached at processing completion. Public0.2.6(82),
its build relationship and AFTER_APPROVAL policy remain unchanged. No new
group/tester, external beta review, App Store submission, Azure/backend change
or existing managed credential change was made. Update via TestFlight and open
the app once; physical WidgetKit layout, VoiceOver and locked refresh remain
device-acceptance checks. Receipts: `work/widget-label-fit-release-20261027/`;
retained source/IPA/dSYMs: `artifacts/MyLittleDays-0.2.7-84*`.

## 27 October 2026 — Shared Lock Screen typography: TestFlight85

Location/environment: this Intel Mac, existing Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple team `A9974KXQ4G`, App Store
Connect app `6809826484`. Fresh preflight verifies all five production public
API/Entra/scope/demo0 fields, latest beta84, unused85, public0.2.6(82)
READY_FOR_SALE and no public0.2.7 version. The owner requested TestFlight only.

Freeze build84 plus widget source, its focused regression test and app.json
staged84 → signed85. Tree `ae42f8e1248794d45d98e41f60fc761aef02b961` has541 files;
source archive SHA256
`ab01980c84c4c6092c960be20ea0c396b3a91dd2751b6986e923e41d9635c416`.
Use guarded helpers in `work/widget-unified-type-release-20261027/`: frozen
verification, local EAS24.8.0/Xcode production archive, artifact/source/signature/
Hermes/symbol checks, direct Apple validation/upload, then read back VALID and
IN_BETA_TESTING for only existing Team (Expo) and Early Birds groups. Preserve
Phone/Watch/widget profiles and App Group, runtime0.2.7 and OTA off. Recheck
public0.2.6(82) and its release policy unchanged. No backend, infrastructure,
App Store submission, public disclosure, dependency or unrelated source change.
At08:29:46UTC source is frozen; remaining gates are not yet confirmed. See
`docs/WIDGET-UNIFIED-TYPE-TESTFLIGHT-2026-10-27.md` for measured outcomes and
the outstanding actual-device WidgetKit acceptance boundary.

08:32:55UTC /19:32:55Melbourne: frozen verification passes1,194 app checks,
21 widget/bridge Swift tests and35 Watch tests, zero failures. Independent
read-only manifest/script audit found no blocker. Local production archive is
starting; artifact checks, upload, processing and tester availability remain
distinct pending gates.

08:40:41UTC: local production archive completed. Build85 IPA SHA256
`b268f81e0f4dafcbe8edbff9c3d0d4b54b3010ed65ccea0952b15f654aae7dc3`.
Expo Doctor19/21 diagnostics exactly match84 after path/blank-line normalization;
no new warning, suppression or unrelated dependency update. Artifact inspection
is running; no upload or tester-availability claim at this checkpoint.

08:42:36UTC: artifact checks pass for all three App Store-signed0.2.7(85)
targets, existing profiles/team/App Group, production settings/runtime/OTA off,
frozen/generated-source parity, shared two-row typography, signed Hermes and
native dSYM UUIDs. Retained dSYM SHA256
`647fbeb44dd441ed98ed15f408a560ef486ddd916ff03e75cfd3ecf9199070e6`.
Only this operation's three temporary P12 copies were removed; temporary
keychain/profiles cleaned and managed credentials preserved. Direct Apple
archive validation is starting for the inspected IPA hash.

08:44:18UTC: Apple archive validation succeeded without errors for build85,
matching the inspected IPA hash. Direct upload is starting; do not equate
validation with successful delivery, processing or tester availability.

08:46:48UTC /19:46:48Melbourne: direct build85 upload succeeded without errors,
delivery `bc1a6cef-74c8-4d37-acc0-bd3abebc3dce`, matching inspected IPA SHA256.
Check processing and existing internal-group availability separately; never
duplicate-upload while this accepted delivery is processing.

**Completion confirmed08:50:11UTC /19:50:11Melbourne:** delivery COMPLETE,
no errors/warnings; **0.2.7(85)** build`bc1a6cef-74c8-4d37-acc0-bd3abebc3dce`
is VALID/IN_BETA_TESTING in both existing internal Team (Expo) and Early Birds
groups. Relationships were already present after processing; no new group,
tester or external beta review. Public0.2.6(82), its build relationship and
AFTER_APPROVAL policy are unchanged. No App Store submission, backend,
disclosure, managed-credential or GitHub publication change. Update via
TestFlight and open the app once. Native previews and tests passed; actual
physical WidgetKit layout/VoiceOver/locked refresh remain device acceptance.
Receipts: `work/widget-unified-type-release-20261027/`; source, IPA and dSYMs:
`artifacts/MyLittleDays-0.2.7-85*`.

## 27 October 2026 — Short Chinese Home sleep totals: TestFlight86

Location/environment: this Intel Mac, Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple team `A9974KXQ4G`, App Store
Connect app `6809826484`. User requested TestFlight only. Fresh read confirms
five production public API/Entra/scope/demo0 fields, latest85, unused86 and
public0.2.6(82) READY_FOR_SALE. No Azure/backend change is needed.

Use `work/widget-short-time-release-20261027/` guarded helpers: freeze85 plus
Home Chinese short-unit formatter and its test, staged85→signed86; run frozen
tests, local EAS24.8.0/Xcode production archive, source/signature/configuration/
Hermes/symbol inspection, direct Apple validation/upload and readback. Expected
result is0.2.7(86) VALID/IN_BETA_TESTING in only existing Team (Expo) and Early
Birds groups. Preserve profiles/App Group, runtime0.2.7, OTA off, public0.2.6(82)
and AFTER_APPROVAL policy. Never duplicate an accepted upload while processing.
Source tree `773087cc8836e2657f849270e3f311ed12eced64` has541 files and exactly
three changed paths; archive SHA256
`182cf3bb7954dd50ddd7abb7ebdc46d296d8c8f203e9ca52e1383fd3f306dafa`.
At10:16:04UTC source is frozen, later gates remain pending. See
`docs/WIDGET-SHORT-TIME-TESTFLIGHT-2026-10-27.md` for outcomes and device gaps.

10:32:22UTC /21:32:22Melbourne: frozen1,195 app checks plus21 widget/bridge
and35 Watch tests passed; local archive and all signature/source/configuration/
Hermes/symbol checks passed. IPA SHA256
`8e536208b58803ae660ae86bbef98a672e54c2c9955536b43c894f7270ec05da`;
dSYM SHA256 `5ee47bb000ac9c91bff6a807c06ba3f6aa9bf8c07f29d390af60d5c4eac290e3`.
Apple validation then upload succeeded without errors, delivery
`5dd54360-9655-4a46-8687-1b97eb2f4a85`. Processing/internal availability remain
pending. Existing managed credentials unchanged; three operation-owned temporary
P12 copies removed. Independent source and final receipt audits passed.

**Completion confirmed10:35:44UTC /21:35:44Melbourne:** delivery COMPLETE with
no errors/warnings; **0.2.7(86)** build`5dd54360-9655-4a46-8687-1b97eb2f4a85`
is VALID/IN_BETA_TESTING in existing Team (Expo) and Early Birds groups.
Relationships were already attached. Public0.2.6(82), its build and release
policy remain unchanged. No new tester/group, external review, App Store
submission, backend deployment or credential change. TestFlight update is
available; open the app once afterward. Physical WidgetKit/VoiceOver/locked
refresh remain unverified. Evidence: `work/widget-short-time-release-20261027/`
and `artifacts/MyLittleDays-0.2.7-86*`.

## 28 October 2026 — Submit0.2.7(86) for App Store review

Owner requested latest code for App Review after confirming the intermittent
widget placeholder recovered. The reviewed candidate is the existing TestFlight
0.2.7(86), build`5dd54360-9655-4a46-8687-1b97eb2f4a85`, frozen tree
`773087cc8836e2657f849270e3f311ed12eced64`, IPA SHA256
`8e536208b58803ae660ae86bbef98a672e54c2c9955536b43c894f7270ec05da`.
No application source changed during diagnosis or this submission task.

Location: App Store Connect app6809826484, Apple teamA9974KXQ4G, existing
production Expo project. Guarded operator and receipts:
`work/widget-review86-20261028/`. Fresh preflight at21:30:00UTC27October /
08:30:00Melbourne28October confirms candidate VALID/APP_STORE_ELIGIBLE,
unused0.2.7 store version, no active submission, public0.2.6(82), complete
existing12 screenshots/en-AU localization and review contacts. Candidate source,
IPA, symbols, feature inspection and1,195-check receipt match.

Authorized steps: create IOS0.2.7 with existing AFTER_APPROVAL release policy;
retain current description/keywords/URLs/screenshots/contact details, update
What's New and review notes, select86, create its review item and submit. Verify
the final version/build relationship and WAITING_FOR_REVIEW or IN_REVIEW state.
Review notes carry forward the unresolved diagnostic-retention wording
discrepancy and describe the user-reported placeholder/recovery without claiming
a fix. No Azure/backend, public privacy declaration, commerce or GitHub change.
At this checkpoint preflight passed; submission outcome remains pending.

**Submitted21:32:18UTC27October /08:32:18Melbourne28October.** Fresh readback
at21:32:31UTC confirms **0.2.7(86) WAITING_FOR_REVIEW**, store version
`22946efe-5d15-4542-9c83-80f3330e6ec8`, build
`5dd54360-9655-4a46-8687-1b97eb2f4a85`, review submission
`76054d86-6f53-4e56-ba9e-2b96ee4b3cb3` WAITING_FOR_REVIEW. Its sole item
references this version. Existing AFTER_APPROVAL release policy is retained.
All12 previous screenshots, en-AU listing fields and private review contacts
were retained and checked; What's New/review notes were saved and read back.
Current public0.2.6(82) remains unchanged while review is pending.
No new build, source change, backend deployment or privacy/commerce change was
made. Stage/result receipts are in `work/widget-review86-20261028/`, including
the submitted response and final submit readback. Apple approval/publication
have not occurred at this checkpoint.

## 29 October 2026 — Smaller Home widget labels: TestFlight87

Location/environment: local Intel Mac; Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple teamA9974KXQ4G, ASC app6809826484.
Owner requested TestFlight for the medium Home footer's caption font change.
Fresh Apple read shows0.2.7(86) is now READY_FOR_SALE; use0.2.8(87) for this
new native upload. Five expected production public fields match, demo0/OTAoff.

Guarded helpers: `work/home-widget-smaller-release-20261029/`. Exact frozen tree
`2d2df195b8bb4684f9339b1fe3fd9c7cf6b94596`,541 files, four changed paths: widget
and three version/configuration files. Source archive SHA256
`89cb991ed4d00251964540114de1be2120d4e588b602dc047271cb8036304ac5`.
Run frozen verification, local production build, native source/signature/config/
Hermes/symbol inspection, direct Apple validation/upload and processing readback.
Expected result:0.2.8(87) VALID/IN_BETA_TESTING in existing Team (Expo) and Early
Birds groups. Preserve public0.2.7(86), its build/release policy, profiles and
App Group. No App Store review, Azure/backend, disclosure, credentials, GitHub
publication or unrelated checkout change is requested. No cloud build is used.
At20:06:52UTC28October source is frozen; later gates remain pending. Evidence
and actual-device limitations: `docs/WIDGET-SMALLER-TEXT-TESTFLIGHT-2026-10-29.md`.

20:21:28UTC28October /07:21:28Melbourne29October: frozen verification passed
1,195 checks; local archive hook passed21 widget/bridge and35 Watch tests.
Final IPA source/signature/configuration/Hermes/feature/symbol checks pass.
IPA SHA256 `1567bbe732ba8ceed16ac352621e743912a16bfdcdc8a178245590697cb0b646`;
dSYM SHA256 `5fdd2c4d6295ce2e0048a35f33d1b4a2e59f81ae88cdd04a03e6e829ab9beefc`.
Apple validation and direct upload succeeded without errors, delivery
`cfea1973-24cb-4043-abb3-a8c069d5ef1d`. Three operation-owned P12 copies were
removed; managed credentials preserved. Processing/internal availability remain
pending and must be checked separately; do not duplicate-upload.

**Completed20:32:58UTC28October /07:32:58Melbourne29October:** delivery COMPLETE,
no errors/warnings; **0.2.8(87)** build`cfea1973-24cb-4043-abb3-a8c069d5ef1d`
is VALID/IN_BETA_TESTING in both existing internal Team (Expo) and Early Birds
groups, already attached when processing completed. Public0.2.7(86), its build
relationship and AFTER_APPROVAL policy are unchanged. No new tester/group,
external review, App Store submission, backend deployment or credential change.
Update through TestFlight and open the app once. Grey-placeholder resolution
and real-device WidgetKit acceptance remain unverified. Final receipts:
`work/home-widget-smaller-release-20261029/`; artifacts:
`artifacts/MyLittleDays-0.2.8-87*`.

## 29 October 2026 — App Review for0.2.8(87)

Owner explicitly requested App Review for the distributed smaller-font build.
Candidate:0.2.8(87), build`cfea1973-24cb-4043-abb3-a8c069d5ef1d`, tree
`2d2df195b8bb4684f9339b1fe3fd9c7cf6b94596`, IPA SHA256
`1567bbe732ba8ceed16ac352621e743912a16bfdcdc8a178245590697cb0b646`.
Fresh preflight at21:00:59UTC28October /08:00:59Melbourne29October verifies
VALID/APP_STORE_ELIGIBLE, unused0.2.8 store draft, no active submission,
public0.2.7(86),12 complete screenshots/en-AU localization and review contacts.
Prior source/IPA/symbol/feature/test receipts match; no new application change.

Location: ASC app6809826484, teamA9974KXQ4G, existing Expo production project.
Guarded operator and receipts: `work/widget-review87-20261029/`. Create IOS0.2.8,
preserve existing AFTER_APPROVAL policy and inherited listing/screenshots/contact
fields, update What's New/review notes for the smaller Home footer, select87,
create its review item and submit. Confirm the exact build relationship and
WAITING_FOR_REVIEW or IN_REVIEW. Notes preserve the previously disclosed
retention-wording discrepancy and accurately state that the smaller font does
not establish a grey-placeholder fix. No backend/privacy/commerce/GitHub change
or new build is included. At this checkpoint preflight passed; submission is
running and its final outcome remains pending.

**Submitted21:02:55UTC28October /08:02:55Melbourne29October.** Readback at
21:03:10UTC confirms **0.2.8(87) WAITING_FOR_REVIEW**, store version
`504d94b6-4568-4e3a-afe0-fb918870cdab`, build
`cfea1973-24cb-4043-abb3-a8c069d5ef1d`, review submission
`acc95156-ff5a-49ce-97c8-faefb86a7946` WAITING_FOR_REVIEW. The sole item
references this version. AFTER_APPROVAL policy is preserved. All12 screenshots,
inherited listing fields and private review contacts were retained and verified;
What's New/review notes were saved and read back. Public0.2.7(86) is unchanged
while review is pending. No new source/build/backend/privacy/commerce/GitHub
change. Receipts, submitted response and final readback:
`work/widget-review87-20261029/`. Approval/publication remain Apple's next steps.

## 29 October 2026 — Home elapsed icons and visible widget content: TestFlight88

Location/environment: local Intel Mac; Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, teamA9974KXQ4G, ASC app6809826484.
Owner requested TestFlight after the Home elapsed-icon and no-privacy-marker
changes. Fresh read confirms public0.2.7(86), existing0.2.8(87) WAITING_FOR_REVIEW,
latest87 and unused88; all five production public API/Entra/scope/demo0 fields
match. Preserve those store build relationships and AFTER_APPROVAL policies.

Guarded helpers: `work/widget-icons-release-20261029/`. Base87 plus exactly
app.json staged build87→88, widget source and its updated tests is frozen as
tree`9a72e0dcd2041bdcf211a4a2320454ee5ba63f20`,541 files. Source archive SHA256
`8a279f7f788d7161e9b7abb84bc1290c524c7c87dca416ec330b015db90c8358`.
Use frozen npm verification, local EAS24.8.0 production archive with existing
managed profiles, signed-artifact/source/configuration/Hermes/symbol checks,
direct Apple validation/upload and delivery/build readback. Expected result:
0.2.8(88) VALID/IN_BETA_TESTING in existing Team (Expo) and Early Birds internal
groups. Do not add external testers/groups, replace87's review, deploy backend,
change disclosure/commerce settings or publish unrelated dirty source. Preserve
externally managed memberships already present. No paid cloud build is used.

At23:14:44UTC source is frozen and verification is running; archive/upload/
processing/availability remain pending. Native preview and real-WidgetKit gaps
are recorded in [build88 evidence](WIDGET-ICONS-TESTFLIGHT-2026-10-29.md).

23:16:35UTC: frozen verification passes1,195 checks, exit0; all541 manifest blobs
and archive match, and all10 release helper scripts parse. Verification-log
SHA256 `b57ef419d9a4074de8402072162e09378632edbab2118281a61a348ee1549f92`.
The guarded local production archive is starting. Upload and internal
availability are still pending; no store-review replacement has been performed.

23:24:51UTC: local archive completed and signed-artifact/source/generated-source/
configuration/Hermes/feature/symbol checks passed. Build hook:21 widget/bridge
and35 Watch tests passed. Normalized Doctor19/21 diagnostics exactly match87.
IPA SHA256 `26f9456f7ab3992e1f300f690828a2b8b0cbe20ebeb3dfaf48225870618d341e`;
dSYM SHA256 `5a25fe8f8416fb772f124e0eb325e8a31593d57f50c879161593f0ca10fa0b8c`.
Existing profiles and App Group are unchanged. Three operation-owned temporary
P12 files were removed after inspection; EAS removed its temporary keychain/
profiles, without modifying managed credentials. Direct Apple validation is
starting. Upload/processing/tester availability remain pending.

23:26:42UTC28October /10:26:42Melbourne29October: direct Apple archive
validation passed without errors for the inspected88 IPA. Upload is starting;
delivery/processing/internal availability remain pending. The accepted
validation is not yet a successful upload or TestFlight acceptance.

23:28:27UTC28October /10:28:27Melbourne29October: direct upload succeeded
without errors, delivery`fc246ded-6f2d-4aef-b14c-0faa31587027`, same inspected
IPA hash. Processing/internal tester availability remain pending. Inspect this
delivery/build rather than sending a duplicate. No App Store review or public
build relationship was changed by the upload.

**Completed23:32:06UTC28October /10:32:06Melbourne29October:** delivery COMPLETE
without errors/warnings, **0.2.8(88)** build
`fc246ded-6f2d-4aef-b14c-0faa31587027` VALID/IN_BETA_TESTING in existing internal
Team (Expo) and Early Birds groups. They were already assigned; no membership
write, new tester/group or external beta submission was needed. External88 is
READY_FOR_BETA_SUBMISSION; externally managed87 membership is untouched.
Public0.2.7(86) remains READY_FOR_SALE and existing0.2.8(87) remains
WAITING_FOR_REVIEW, build relationships/AFTER_APPROVAL policies unchanged.
No backend deploy, review replacement, permanent credential change or GitHub
publication occurred. Actual WidgetKit acceptance/grey-state recurrence remain
unverified. Update normally through TestFlight, then open the app once.
Final receipts: `work/widget-icons-release-20261029/`; exact artifacts:
`artifacts/MyLittleDays-0.2.8-88*`. See the linked build88 evidence above.

## 29 October 2026 — App Review request after0.2.8 approval: candidate0.2.9(89)

Owner requested App Review for the latest88 code. Fresh read23:40:58UTC confirms
Apple has already published0.2.8(87), version
`504d94b6-4568-4e3a-afe0-fb918870cdab`, build
`cfea1973-24cb-4043-abb3-a8c069d5ef1d`, READY_FOR_SALE/AFTER_APPROVAL, with no
active App Review submission. Do not attempt to replace a published version or
reuse its closed marketing train. The owner was told a new0.2.9 native build is
required; this is the same reviewed88 functional code, not a new feature change.

Location/environment: local Intel Mac, existing Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple teamA9974KXQ4G/ASC app6809826484.
Fresh preflight confirms next build89, no0.2.9 store draft, and all five expected
production fields. Freeze88 plus only the three version/configuration JSON
changes as tree`53591bcf02df8d15fe273586d0853c224fb20a33`,541 files. Source
archive SHA256`3ce02adc3414d9f271e53287255453d84b4913e833862e6fd59d52569b6fcf04`.
Version/runtime0.2.9, staged88→signed89, store distribution/OTAoff. Build helpers:
`work/widget-store029-release-20261029/`.

Run frozen verification, local production archive, signed-artifact/source/
configuration/Hermes/symbol checks, direct Apple validation/upload and eligibility
readback. Then create0.2.9, preserve the public listing's screenshots/contact/
commercial/disclosure fields, update What's New/review notes, select89 and submit
its sole item with the existing AFTER_APPROVAL policy. No backend deploy, paid
cloud build, GitHub publication, permanent credential or public-version rewrite
is in scope. Preserve the existing truthful review-note disclosure of the
diagnostics/retention-wording discrepancy and native acceptance limitations.

At23:41:49UTC source is frozen; verification/build/upload/processing/submission
are pending. See [0.2.9(89) review evidence](APPLE-REVIEW-0.2.9-89-2026-10-29.md).

23:43:43UTC: frozen0.2.9 verification passes1,195 checks, exit0. Verification-log
SHA256`439b09135bb6cf84f47e21e659176c357e133cf4ae8efddcc6504708a8e54820`.
All541 manifest blobs/archive match and10 helper scripts parse. Local production
archive is starting. Review notes/What's New are prepared in
`work/widget-review89-20261029/`, retaining truthful disclosure of the existing
diagnostics wording discrepancy and the native acceptance gap. No App Store
version/review write has occurred yet.

23:51:51UTC: local archive and all signed-artifact/source/generated-source/
configuration/Hermes/feature/symbol checks pass. All three targets are0.2.9(89),
production/demo0/OTAoff with the existing profiles/App Group. Build hook passed
21 widget/bridge and35 Watch tests; Doctor19/21 normalized diagnostics match88.
IPA SHA256`fae68c84f6635a9e3f8ca4d89b954eec7f767fa4554d32d22da743ab4d58db71`;
dSYM SHA256`458f0bce07bc40dd0abc658801372ac49a5e9ddce739fab742bc57c4b06a5e55`.
Three release-owned temporary P12 files were removed after inspection; permanent
managed credentials are unchanged. Direct Apple validation is starting. Review
operator is prepared at `work/widget-review89-20261029/operator.cjs`, but no store
version/review write has occurred. Upload/processing/submission remain pending.

23:53:43UTC28October /10:53:43Melbourne29October: Apple archive validation
passed without errors for the inspected89 IPA. Direct upload is starting.
Processing/eligibility and App Review submission remain pending; public0.2.8(87)
is untouched.

23:55:41UTC28October /10:55:41Melbourne29October: direct89 upload succeeded
without errors, delivery`dad85812-0b49-4aaf-98e0-673f9168b307`, matching the
inspected IPA SHA256. Apple processing/eligibility and App Review submission
remain pending. Inspect this delivery rather than repeating the accepted upload.

23:58:44UTC28October /10:58:44Melbourne29October: build89 is now
VALID/IN_BETA_TESTING with both existing internal groups already assigned.
Build ID`dad85812-0b49-4aaf-98e0-673f9168b307`, version0.2.9. Delivery endpoint
still shows PROCESSING without errors/warnings; the eligible-build gate and all
source/IPA/listing checks must pass before store writes. New candidate is pinned
in `work/widget-review89-20261029/candidate.json`. Exact guarded operator
commands/fields/expected states are in the linked0.2.9 review evidence. Next:
preflight, create0.2.9, preserve listing/assets/contacts, update only What's New/
review notes, select89, create its sole review item, submit and read back state.
Public0.2.8(87) remains unchanged. No App Review mutation has occurred yet.

23:59:14UTC28October: review preflight passed all eligible-build/source/IPA/
verification/listing/contact checks. The two internal groups were already
assigned; no group membership change occurred.23:59:50UTC created store version
`b55cdf56-8504-4845-86c2-3183e44911b7`, IOS0.2.9, PREPARE_FOR_SUBMISSION,
AFTER_APPROVAL. Existing public0.2.8(87) is unchanged. Metadata, build selection
and actual review submission remain pending.

00:00UTC29October /11:00Melbourne: saved/read back updated What's New/review
notes, preserving existing contacts.00:01:23UTC linked exact89 build
`dad85812-0b49-4aaf-98e0-673f9168b307` to0.2.9. Listing and12 screenshots are
unchanged versus public0.2.8. Still PREPARE_FOR_SUBMISSION; creation of the sole
review item and final submitted=true transition remain pending.

**Completed29October2026,11:03:12Melbourne /00:03:12UTC:** Apple accepted
0.2.9(89) for App Review at11:02:48.803Melbourne /00:02:48.803UTC; independent
read confirms WAITING_FOR_REVIEW, exact89 build and AFTER_APPROVAL policy.
Store version`b55cdf56-8504-4845-86c2-3183e44911b7`; submission
`7be59a26-b145-4be8-9a1b-9124f1b09b14`, containing only this version's item.
Build/delivery`dad85812-0b49-4aaf-98e0-673f9168b307` is COMPLETE without errors/
warnings and VALID/IN_BETA_TESTING in existing Team (Expo)/Early Birds groups.
Public0.2.8(87) remains READY_FOR_SALE with its original build/policy. No backend
deployment, paid cloud build, GitHub publication, external beta submission,
permanent credential, commerce or disclosure change occurred. Review receipts:
`work/widget-review89-20261029/`; signed source/upload/processing receipts:
`work/widget-store029-release-20261029/`. Application1195/native21+35 tests and
archive inspection passed; real WidgetKit grey-state/locked-background/device
acceptance remains unverified. Review approval/public0.2.9 release are pending;
do not describe WAITING_FOR_REVIEW as approved or published.

## 29 October 2026 — Today pull-to-refresh, TestFlight90

Owner requested TestFlight after implementation. Fresh00:09UTC /11:09Melbourne
Apple read confirms next90, public0.2.8(87) READY_FOR_SALE and0.2.9(89)
WAITING_FOR_REVIEW with its original build. TestFlight-only: do not replace or
cancel89review, change public/store metadata, deploy backend or publish GitHub.

Location/environment: existing Intel Mac, Expo production project
`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, Apple teamA9974KXQ4G,
ASC app6809826484, bundlecom.littledays.babylog. Five public production values
were freshly verified; preserve store distribution, OTAoff, demo0 and existing
profiles/App Group. No paid cloud build or new secret setup is required.

Freeze89tree`53591bcf02df8d15fe273586d0853c224fb20a33` plus only App.tsx,
tests/app-navigation.mjs and staged89→signed90 app.json. Candidate tree
`34c11bec6574ceb9aae96e634b2c97ec224e7b8f`,541 files; archive SHA256
`a13840ba6d3ef6df96ba99947943a071225295a2cfc605596b2efaee45f5939d`.
Marketing/runtime0.2.9 remains open at preflight. Dirty checkout extras are not
included.10 helper syntax checks and pinned manifest/archive checks pass.

Procedure/expected fields/verification: [TestFlight90 evidence](TODAY-REFRESH-TESTFLIGHT-2026-10-29.md).
Run frozen npm ci/verify requiring1,199passes, local production archive and all
three target/source/configuration/Hermes/features/symbol checks; direct Apple
validation/upload once; inspect delivery/VALID/internal90 and preserve existing
public87/review89 build relationships. Only existing internal group attachments
may be restored if missing; external groups remain unchanged. At00:12UTC
frozen verification is running; archive/upload/processing/availability remain
pending. No real phone/App data was replaced or cleared. Native refresh gesture,
VoiceOver/offline/foreground and update-preserves-data acceptance remain separate.

00:13:04UTC /11:13:04Melbourne: frozen90 verification passes1,199/1,199, exit0,
including all four new refresh cases. Log SHA256
`15e284e769b85850e2ac51235c76191fc7dfe59b2413e21d4f8fe6fbd0d2824d`.
The local production archive is starting. Signed artifacts, direct Apple upload,
processing and internal tester availability remain pending.

00:20:22UTC /11:20:22Melbourne: local90 archive/export succeeded, IPA SHA256
`b83035fac024db28dd29c8f672d5b62a213463928d455a4ef5019f9db9a20073`.
Actual native hook:35 Watch and21 widget/bridge tests pass. Doctor19/21
diagnostics match89 after path/blank-line normalization (no category/package
warning suppressed). Inspect all signed targets/source/generated source/
configuration/Hermes refresh wiring/symbols before cleanup and direct Apple
validation/upload. Processing/internal availability remain pending.

00:21:31UTC /11:21:31Melbourne: all90 signed source/generated-source/target/
production-config/Hermes/features/symbol checks pass. Existing profiles/App
Group,12 catalogs and version/runtime0.2.9 are preserved. Actual refresh guard,
awaited family.refresh, finally cleanup and Today/native control wiring are in
the matching signed HBC; inspector accounts for Metro's iOS constant folding,
without changing product source or dropping the native-only gate. dSYM SHA256
`a6175df44602baa901c0e64e31d7ec85e836031e3e3d49e0166c6107032b210d`.
Clean up only this operation's validated temporary P12 files, recheck the live
0.2.9 train, then validate/upload directly. Processing/availability are pending.

00:21:44UTC: exactly three operation-owned temporary P12 copies were removed;
EAS removed its temporary keychain/profiles. Managed credentials are unchanged.
Independent final artifact audit passed.00:23:29UTC /11:23:29Melbourne: Apple
validation succeeded without errors for the accepted90 IPA hash. Recheck live
train, upload once, then inspect delivery/processing/available internal90;
neither validation nor upload alone proves TestFlight tester availability.

00:23:45UTC:0.2.9 still open/WAITING_FOR_REVIEW, original89relationship unchanged.
00:25:41.692UTC /11:25:41.692Melbourne: single direct90 upload succeeded,
exit0/final UPLOAD SUCCEEDED, delivery`b9649873-89b2-499b-9bfc-f3e1f3591fa9`.
Exact inspected IPA hash/17,399,949bytes. One transient Apple SPI-analysis HTTP500
was logged at00:25:08, followed by success within the same uploader operation;
inspect the accepted delivery, never duplicate the upload to address that line.
Processing and confirmed internal TestFlight availability remain pending.

**Completed29October2026,11:31:42Melbourne /00:31:42UTC:** exact0.2.9(90)
delivery/build`b9649873-89b2-499b-9bfc-f3e1f3591fa9` COMPLETE without errors/
warnings/info and VALID/IN_BETA_TESTING in existing Team (Expo)/Early Birds.
They were already assigned; no new tester/group or external beta submission.
External90 READY_FOR_BETA_SUBMISSION; human-managed external memberships remain
untouched. Public0.2.8(87) READY_FOR_SALE and review0.2.9(89) WAITING_FOR_REVIEW
retain their build relationships/release policies. No backend deploy, review
replacement, GitHub publication, permanent credential or store metadata change.
Frozen1,199/application plus actual35 Watch/21 widget-bridge tests and signed
source/configuration/Hermes/symbol/Apple validation passed. Real iPhone gesture,
failure/foreground/VoiceOver and update-preserves-data acceptance remain pending.
Use a normal TestFlight update, never uninstall the data-bearing app. Receipts:
`work/today-refresh-release-20261029/`; exact artifact/source hashes and manual
steps are in the linked TestFlight90 evidence. Temporary signing copies alone
were cleaned; managed credentials and user records are preserved.

## 29October2026 — Owner-authorized App Review89 withdrawal and90 resubmission

User explicitly requested “revoke current and submit latest”. Fresh03:10UTC /
14:10Melbourne confirms0.2.9(89) WAITING_FOR_REVIEW, sole submission
`7be59a26-b145-4be8-9a1b-9124f1b09b14`, version
`b55cdf56-8504-4845-86c2-3183e44911b7`. Latest90
`b9649873-89b2-499b-9bfc-f3e1f3591fa9` remains VALID/IN_BETA_TESTING.
Production project/app/team/bundle and immutable90 hashes/1,199checks/native
test evidence are unchanged from the preceding TestFlight90 section.

Exact local operator and API fields/verification:
[App Review90 replacement evidence](APPLE-REVIEW-0.2.9-90-2026-10-29.md).
Use `work/today-refresh-review90-20261029/operator.cjs`: preflight; cancel
only the verified89 reviewSubmission with canceled=true; wait for COMPLETE+
REMOVED and an editable version; patch only What's New/notes; replace the
existing0.2.9 build relationship89→90; create its sole owned new review item;
submit with submitted=true; fresh readback. Preserve published0.2.8(87),12
screenshots/en-AU listing/private contacts, AFTER_APPROVAL policy and known
truthful diagnostics/native acceptance notes. Do not delete review history,
touch another submission, re-upload/build, deploy backend or change commerce/
privacy/credentials/TestFlight groups/GitHub. Queue position restarts on resubmit.
At03:15UTC preflight only; no Apple mutation yet. The top-build limit=1 read
now intentionally accepts its next-page link; full-list pagination checks remain.

03:16:13UTC /14:16:13Melbourne: preflight passed, latest90 eligible,12 complete
screenshots and immutable source/IPA/dSYM/tests/configuration verified. At03:18:14UTC /
14:18:14Melbourne the exact89 cancellation is accepted: version DEVELOPER_REJECTED,
submission CANCELING, item still READY_FOR_REVIEW,89 selected. Public87 and unrelated
listing/review fields are unchanged. Wait for COMPLETE + REMOVED before replacing;
do not repeat the recorded cancellation. New90 review submission remains pending.

03:18:33UTC /14:18:33Melbourne: old89 review COMPLETE, sole item REMOVED, no
active submission. Only en-AU What's New/review notes were updated and read back;
screenshots, private contacts and public87 are preserved. At03:19:52UTC /
14:19:52Melbourne, exact90 is selected on existing0.2.9, PREPARE_FOR_SUBMISSION,
AFTER_APPROVAL unchanged. New review creation/submission is still pending.

03:20:33UTC: new owned IOS review draft `3af4adb0-479d-41a8-a015-39fe017d61bf`
created, but its item POST returned Apple500 UNEXPECTED_ERROR. Fresh03:20:49UTC
readback confirms this owned READY_FOR_REVIEW draft has zero items, exact90
remains selected/PREPARE_FOR_SUBMISSION, old89 COMPLETE/REMOVED. Reuse only the
owned draft for a bounded guarded item retry after rechecking; do not create a
duplicate draft or delete history. Not yet submitted to review.

03:21:49UTC /14:21:49Melbourne: guarded retry succeeded in the same owned
`3af4adb0-479d-41a8-a015-39fe017d61bf` draft. Sole item
`M2FmNGFkYjAtNDc5ZC00MWE4LWEwMTUtMzlmZTAxN2Q2MWJmfDZ8ODk0MTEzNTA0`
targets existing0.2.9; item/version READY_FOR_REVIEW with90 selected. Old89
COMPLETE/REMOVED; public87, unrelated metadata/screenshots/contact fields and
AFTER_APPROVAL preserved. Final submission/readback remains pending.

**Completed29October2026,14:22:59Melbourne /03:22:59UTC:** Apple accepted
the replacement0.2.9(90) review submission at03:22:36.892UTC. Fresh03:22:59.385UTC
readback confirms selected90 `b9649873-89b2-499b-9bfc-f3e1f3591fa9`, existing
version and sole new submission `3af4adb0-479d-41a8-a015-39fe017d61bf` both
WAITING_FOR_REVIEW, with sole item
`M2FmNGFkYjAtNDc5ZC00MWE4LWEwMTUtMzlmZTAxN2Q2MWJmfDZ8ODk0MTEzNTA0`.
Old89 submission COMPLETE/item REMOVED. Public0.2.8(87) remains READY_FOR_SALE
with its original build; AFTER_APPROVAL remains automatic release on approval.
The item POST500 recovered using the same owned draft after empty-item readback,
without duplicate drafts, repeated cancellation, history deletion or re-upload.
Screenshots/private contacts/unrelated listing and existing truthful notes are
preserved. No backend/GitHub/commerce/privacy/credential/TestFlight-group mutation.
Evidence: linked Review90 document and `work/today-refresh-review90-20261029/`.
Approval, public90 availability and physical Today/WidgetKit acceptance are not
claimed by this submission receipt.

## 29October2026 — Sleep/feed-only Today refresh

Owner requested “只更新睡眠，喂奶数据，fix and push to test mflight”.
See [scoped refresh contract/release evidence](SLEEP-FEED-REFRESH-TESTFLIGHT-2026-10-29.md).
Additive authenticated GET /v2/families/{familyId}/sleep-feed-snapshot returns only
live sleep/feed entries and exact current account/grant/history/role/revision;
no full-cache freshness claim, admin write, AI capability reset or schema change.
Other record queues/data and existing automatic full sync remain unchanged.

Publish only reviewed endpoint/contracts/tests/.http/documentation over trusted
remote219fd5c via GitHub plugin with expected-head lease. In GitHub Actions →
Deploy family API and database, choose feature/family-invitations, set
database_bootstrapped=true, adopt_ef=false. Verify frozen SHA, disposable SQL
tests, unchanged migration catalog and explicit0pending scripts before API.
Azure stays reticle.com.au tenant7b7e6e31-a778-4334-aee2-e969fa27fd0e,
subscription4768a858-f23f-4a39-bb64-eabc9c142627, my-little-days-pilot-rg,
little-days-api-522fpstfbtds2 / little-days-sql-522fpstfbtds2 / little-days-family.
Preserve existing resource profiles/settings/AI limits/credentials/retained IP.
Recheck actual environment protections; don't equate their names with approval.
Wait bounded startup propagation with one health check in flight, then verify
revision/authorization/SQL readiness separately. No retention/spending dashboard.

Local focused checks:8domain +8disposableSQL pass; controller/navigation/full
frozen verification pending. Local TestFlight candidate91 must preserve
review0.2.9(90) and public0.2.8(87); inspect source/artifact/signatures/config/
Hermes/native tests, upload once and confirm internal tester availability.
No paid cloud build/OTA/App Review replacement. Publication/deployment/build/
upload/processing/native-device acceptance remain pending at this checkpoint.

04:24:40UTC /15:24:40Melbourne: frozen91 source
`753ed9fba8cebb67f658a74b38681b40902ad1aa`,543files/ten named mobile overlays+
staged app.json passes1,222checks,0fail/skips. Source archive
SHA256`1879fdce147336ca0cdb039fa323d3ffe49003effbdf3c12728576e891a7efbf`;
verification log`580b11a7a8aed7bb6780babc2725212fed9d247ad8e300380b316b207afc8683`.
Local production archive starting; backend publication/deployment, signedIPA
inspection/upload/processing/availability and physical acceptance still pending.
Actual family-pilot/family-database protections freshly read: selected trusted
branch only, required reviewers/wait timers off, administrator bypass on. No
protection or environment variables were changed or described as approval gates.

Backend candidate frozen tree`014b848f156ba2b90e85749458cbafc147833ba2`, parent
`219fd5c4a480ab76f3cc5d9095564b5c84c77c32`, seven named endpoint/test/doc paths;
immutable migration subtree unchanged. GitHub plugin published commit
`381024104a0735a8ba3bcbd09d71d077474f8130` with expected-head lease and fresh
ref readback; no CLI push/unrelated dirty-server upload. Backend source archive
SHA256`4cd2654d435abb1bd6c74ef30a800c2500f8c49651438145060c79cdfabd3daa`.
Final local SQL acceptance10/10 includes9scoped tests and existing full-quota
regression,0fail/skips. Both hidden extra-body loading and omitted-delete queue
scope were regression-tested and fixed without weakening existing checks.

04:28:13UTC /15:28:13Melbourne: manually dispatched
[Deploy family API and database#34](https://github.com/github4me/my-little-days/actions/runs/40817919318)
on exact3810241, database_bootstrapped=true/adopt_ef=false. API readback confirms
in_progress on that SHA. Keep branch pinned until gates finish. Schema catalog/
zero-pending/no-op, production deployment/readiness and TestFlight91 availability
are still pending; current public/review builds and all app settings untouched.

04:38:30UTC /15:38:30Melbourne: deployment34 SUCCESS, all five jobs. API artifact
12872939480 digest`a873d45d3d1825e87d89f6428ff66f71139a67d95839c074f3b1ca3078da0b1e`
independently checked; assembly informational version matches full3810241 and
packaged appsettings is byte-identical to priorb965493. Catalog checks explicitly
reported0pending, no-op completed and workflow-owned SQL firewall rule removed.
OneDeploy884edd66-f9f3-4adc-a5c9-6943a7787167 status4/active completed04:35:15.
Initial503/404 responses overlapped old/new App Service container startup; bounded
serial direct checks recovered to expected401/Bearer/no-store on capabilities
and the new scoped route by04:38:30 without restart or settings changes.
Live/ready200 are not signed-in SQL acceptance. Real-user/native refresh is still
unverified; no private family fixture or paid AI call was used. See scoped release
document for exact tests/artifacts, transient evidence and remaining acceptance.

Build91 local production archive, signed source/config/Hermes inspection,
Phone/Watch/Widget dSYM UUIDs and35Watch+21Widget model tests passed. Only the
build-owned temporary certificate copies were removed, managed keys unchanged.
IPA SHA256`e23c081446df85fc47f4edafad67352fb5ba9531683af3cc7f5d4dee9a6183ac`;
dSYM SHA256`fa4c5826092547a889f7cdfcfc786bea9a1895eeb06601a492b504d346ee17fe`.
Apple validation succeeded04:37:19; one upload succeeded04:39:38UTC, delivery
`e223b42a-7b2c-4404-b12e-e88ce4eb24d3`. Do not repeat upload while processing.
TestFlight processing/groups/availability remain pending at this checkpoint;
no App Review replacement, public release or device acceptance is claimed.

04:43:40UTC /15:43:40Melbourne: Apple delivery/build
`e223b42a-7b2c-4404-b12e-e88ce4eb24d3` COMPLETE, no errors/warnings,0.2.9(91)
VALID / IN_BETA_TESTING. Existing Team(Expo) and Early Birds internal groups
already attached, no new group/external review. Public0.2.8(87) READY_FOR_SALE
and review0.2.9(90) WAITING_FOR_REVIEW retain exact build relationships/release
types. Scoped client91 and production API3810241 delivered; signed-in real-family
SQL roundtrip and physical Today pull/offline/foreground/VoiceOver acceptance
remain outstanding. Scope and exact test evidence are in linked release document.

### Completed scoped refresh release —29October2026,15:43Melbourne

Backend381024104a0735a8ba3bcbd09d71d077474f8130 deployed by
[run40817919318/#34](https://github.com/github4me/my-little-days/actions/runs/40817919318),
all five jobs SUCCESS. API854+migrator157 and the independent full browser gate
passed; repeated catalog checks explicitly0pending/no-op and owned SQL firewall
cleanup succeeded. API ZIP12872939480 SHA256
`a873d45d3d1825e87d89f6428ff66f71139a67d95839c074f3b1ca3078da0b1e`;
assembly contains the full release SHA; appsettings byte-identical to priorb965493.
Initial503/404 resolved within bounded old/new container startup propagation;
direct checks04:39:24–25UTC show live/ready200 and session/capabilities/new
sleep-feed route401/Bearer/no-store. No restart or setting/guard change needed.
Health200 is not signed-in SQL acceptance; no private family/paid AI fixture used.

Local frozen mobile91 tree`753ed9fba8cebb67f658a74b38681b40902ad1aa`,543files,
exactly ten reviewed mobile overlays+app.json over immutable90. Full verification
1,222/1,222, controller/navigation227/227 included, focusedSQL10/10; native
35Watch+21Widget model tests and signed Phone/Watch/Widget/Hermes/config/dSYM
inspection passed. Source archive SHA256
`1879fdce147336ca0cdb039fa323d3ffe49003effbdf3c12728576e891a7efbf`;
IPA`e23c081446df85fc47f4edafad67352fb5ba9531683af3cc7f5d4dee9a6183ac`;
dSYM`fa4c5826092547a889f7cdfcfc786bea9a1895eeb06601a492b504d346ee17fe`.
Existing Doctor19/21 maintenance warnings unchanged from90. Only build-owned
temporary certificate copies removed; managed credentials/profiles unchanged.

Direct Apple validation04:37:19UTC, one upload04:39:38, delivery/build
`e223b42a-7b2c-4404-b12e-e88ce4eb24d3`. At04:43:40UTC Apple confirms COMPLETE,
VALID, IN_BETA_TESTING for0.2.9(91); existing internal Team(Expo)/Early Birds
groups attached. No new group/external beta review/OTA/paid cloud build.
Review90 remains WAITING_FOR_REVIEW, public87 READY_FOR_SALE, build relationships
and release types unchanged. Physical signed-in pull/offline/foreground,
queued-write SQL roundtrip and WidgetKit/Watch user acceptance remain unverified.
See scoped release document and `work/sleep-feed-refresh-release-20261029/`.

Independent pushCI130 had an existing quick-amount row-layout assertion failure;
deployment34's browser gate passed independently on the same3810241. No assertion
was weakened, workflow rerun or extra production change used to bypass it.

## 29October2026 — Scoped sync latency and fixed-metadata timing

Owner approved safe sync/API phase timing and targeted optimization with
TestFlight after reporting20-second refresh/slow partner sleep/feed sync. See
[scope and verification record](API-SYNC-LATENCY-TESTFLIGHT-2026-10-29.md).
No App Review/public replacement, new schema, polling/push enablement, resource
upgrade or AI privacy/quota/capture change. Direct scoped reads still reauthorize
every request; conditional304 cannot bypass account/grant/history/role or budget.

Manual release location: GitHub github4me/my-little-days → Actions → Deploy family
API and database; branch feature/family-invitations, database_bootstrapped=true,
adopt_ef=false, exact frozen expected SHA. Read actual family-pilot/family-database
protections before dispatch; keep branch pinned through gates. Verify real-SQL
tests, immutable migration scripts/catalog, explicit0pending/no-op, correct API
artifact revision and bounded serial startup checks. Generic health does not
prove signed-in SQL readiness. Only workflow-owned temporary firewall state may
be removed; retain the operator rule.

Tenant reticle.com.au7b7e6e31-a778-4334-aee2-e969fa27fd0e; subscription
4768a858-f23f-4a39-bb64-eabc9c142627; RGmy-little-days-pilot-rg;
APIlittle-days-api-522fpstfbtds2; SQLlittle-days-sql-522fpstfbtds2/
little-days-family. Preserve paid Basic and existing app settings/credentials/
identities/AI limits. Only fixed-metadata diagnostics are enabled in code; never
enable SQL text/parameters or raw request/response logging for latency analysis.

Apple: local-only0.2.9(92) candidate from immutable91 and explicitly reviewed
overlays. Resolve production Expo URL/IDs/scope/demo0, coffee on, OTA off; preserve
Phone/Watch/Widget signing. Inspect signed IPA/Hermes/symbols, validate/upload once,
then confirm actual existing-group availability. Review90/public87 unchanged.
Implementation/testing, deployment, upload, processing and physical acceptance
are pending at this initial checkpoint; record each actual result below.

07:23UTC /18:23Melbourne: full API865/865 and focused21/21 pass with0fail/skips
against an owned disposable local SQL fixture; no production fixture or schema
mutation. Fixedmetadata diagnostics, current authority/quota before304,3/2data
query counts, denial/ETag changes and failure/cancellation are tested. Independent
client review caught/fixed the Watch-ledger validator reference edge and added
Watch/delayed-persistence regressions. Backend freeze/publication/deployment and
frozen mobile92/native/Apple verification remain pending.

07:28:18UTC /18:28:18Melbourne: GitHub plugin publication confirmed exact
`947c4108d4632630198b89d5d5781f775ac034e6`, tree996511af3b4102efc85bf428f8d15cdfb946f0d8,
12namedpaths over98f1355. Migration subtree/compiled baseline sources unchanged
outside reviewed overlays; unrelated local .http/runbook changes excluded.
[Deployment35](https://github.com/github4me/my-little-days/actions/runs/40835634106)
is running on thatSHA; keep branch pinned. Both environments freshly show trusted
branch restriction, reviewers/waitOFF/adminbypassON; no protection changed.
Frozen mobile92 tree3d0a341d23d542d1da897a51c34101b9b7f03397 passes1,252checks,
0fail/skips at07:28:36UTC. Local production archive is running; signed inspection/
upload/processing and deployed SQL-backed/user-device acceptance remain pending.

07:38UTC /18:38Melbourne: deployment35 and CI132 SUCCESS on947c4108; API865+
migrator157 pass. Artifact12880169973 digest
a2a5688eeddb91f0096e3a9ddfdfece64fbfdc26f5176b4b6052197fd77e17a4/revision/symbols
verified; packaged appsettings byte-identical to381. Catalog explicitly0pending
07:34:33/38/46, DbUp no-op07:34:41, owned firewall removed07:34:49. OneDeploy
f341cf7b-3290-43a1-8008-248eb7ed5bc3 completed07:35:48,status4/active.
First07:37:00 healthy401 lacked newmetrics, so activation was not inferred from
health/package success. Serial bounded retry07:37:46 confirms live/ready200 and
scoped401/Bearer/no-store with all9fixed numeric Server-Timing phases. No restart/
settings/redeploy or production SQL/private-data request. Signed-in real-family
and two-phone latency acceptance remain gaps. Local92archive completed07:37:07;
signed artifact checks, Apple upload/processing/availability remain pending.

07:39UTC /18:39Melbourne: signed92source/config/Phone/Watch/Widget inspection,
actual production-JS AST and byte-identical Hermes proof passed; native Swift
35Watch+21Widget tests pass, all dSYM UUIDs match. IPA SHA256
a241df74c7c848ba22f1422301c8126020d2a8fc9232fc1db4ea2701bedb4250;
dSYM ZIPedc3003f45e629f9b2d8ad7745e6ebd1b92ce37f97edb71274ae135cafd66d65.
Cleanup removed only this build's temporary signing copies; managed credentials
unchanged. Fresh07:39:12Apple readback preserves review90WAITING_FOR_REVIEW,
public87READY_FOR_SALE/AFTER_APPROVAL. Direct validation is in progress; no upload,
processing/tester availability or native latency acceptance is claimed yet.

07:43:24UTC /18:43:24Melbourne: Apple validation passed07:41:04, and one upload
succeeded with uploaderexit0/no errors, delivery3d5d4884-9ef6-46f1-8e95-f55a4b3ba766.
IPA hash matches the inspected92artifact. Do not repeat upload while processing.
Existing-group TestFlight availability and physical two-phone latency acceptance
remain pending; App Review/public release have not been changed.

**TestFlight92 delivered —07:47:10UTC /18:47:10Melbourne:** Apple delivery
3d5d4884-9ef6-46f1-8e95-f55a4b3ba766 COMPLETE/no errors or warnings;0.2.9(92)
VALID/IN_BETA_TESTING with existing Team(Expo)+Early Birds groups already attached.
Review0.2.9(90)WAITING_FOR_REVIEW and public0.2.8(87)READY_FOR_SALE retain exact
relationships/AFTER_APPROVAL. Backend947c4108 active and92available; no newgroup/
externalreview/duplicateupload/OTA/AppReviewreplacement. Tests1,252mobile,
865API+157migrator,35Watch+21Widget pass; native signing/config/Hermes/symbols
verified. Signed-in real-family/two-phone latency remains unmeasured; foreground
cadence/backoff/background restrictions unchanged. Both phones must update before
comparing. Detailed requirement/test/artifact/cleanup evidence in linked record.

## Family service incident —29 October2026,19:01–19:35Melbourne

Read-only diagnosis in existing production tenant `reticle.com.au`
(`7b7e6e31-a778-4334-aee2-e969fa27fd0e`), subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
`my-little-days-pilot-rg`; no deployment or setting change in this investigation.

1. API `little-days-api-522fpstfbtds2` → Monitoring → **Log stream** →
   Runtime → existing instance → Last30minutes. Refresh the portal once if its
   React blade remains loading. The existing administrator session connected;
   no credential, secret or application setting was revealed or changed.
2. Inspect only fixed `Family sync` metadata (operation/status/durations/counts),
   not private records or AI exchanges. Real Me/FullSnapshot/SleepFeedSnapshot/
   RecordWrite503 failures were present. Examples:19:02RecordWrite10.43s,
   19:07Me10.16s and19:33RecordWrite10.17s; each executed one SQL command,
   spent approximately10s in the global-lock phase and never reached the
   per-family lock. The19:33window also included successful reads. This is
   intermittent SQL-backed failure, not proof of a healthy family service from
   `/health/ready` (which checks only the recovery gate).
3. SQL database `little-days-family` on `little-days-sql-522fpstfbtds2` →
   **Query editor** → Microsoft Entra authentication → **Connect as admin**.
   Existing firewall/access worked; no allowlist, role or authentication changes
   were necessary. Create a separate unsaved query; do not open/overwrite old
   queries. Monaco textbox fill can insert instead of replacing: select all and
   clear the editor before each query, verify the visible SELECT, then Run.
4. Read only metadata: global APPLICATION lock session/mode/status, blocked
   request wait/elapsed time and fixed operation categories (never SQL text or
   parameters); `sys.dm_db_resource_stats`; and AI-table partition row/page
   counts. Both lock samples returned zero rows after the failed requests ended;
   no live holder was identified. During19:02/19:07, peak SQL log-write usage was
   97.10%/100%, CPU peaks below9%, data IO0%; later sampled usage was low.
   Do not infer continuous saturation or authorize scaling from a peak alone.

Verified cause boundary: failures occur while acquiring the global SQL barrier;
exact SQL error number/live blocker is not yet known. Source shows AI job polls,
capture and cleanup use global Exclusive transactions; cleanup retries after a
failure without advancing its hourly deadline. These are candidates, not proven
live holders. The client backs off up to300s after repeated503, retaining durable
pending work. No KILL, lock/timeout change, cleanup DELETE, resource scaling,
data reset, production fixture, new diagnostic collection or retention change.

Local client request reductions separately pass1,282tests, but are not deployed
or device-accepted and do not constitute a server incident fix. Details and
requirement→test evidence: [sync request audit](SYNC-REQUEST-AUDIT-2026-10-29.md).

## Local contention fix —29 October2026, not yet deployed

Following the incident above, the owner requested a fix. AI job/capture/quota
transactions now use a dedicated AI lock before the existing Shared lifecycle
barrier; lifecycle Exclusive and per-family serialization remain intact. Retention
commits small batches, and one independently scoped cleanup task no longer blocks
job dispatch or retries every5seconds after failure. No manual Azure/GitHub/Expo/
Apple action was needed and production remains unchanged. See the
[implementation and exact regression evidence](AI-FAMILY-LOCK-FIX-2026-10-29.md).

Disposable local SQL verification:878API+157migrator passed,0failed/0skipped;
nonincremental full build0warnings/0errors. No database scripts/settings/quotas/
capture retention changed. Signed-in production latency and two-phone acceptance
must be checked after a separately authorized deployment, not inferred from these
tests or generic health endpoints.

The owner subsequently requested production deployment of these backend fixes.
Publish only the four reviewed API files, three regression-test files and this
task's documentation over trusted branch feature/family-invitations; preserve
all unrelated local client changes and the existing remote runbook verbatim.
GitHub location: github4me/my-little-days → Actions → Deploy family API and
database. Choose feature/family-invitations, database_bootstrapped=true and
adopt_ef=false; freeze the reviewed branch SHA until deployment gates finish.
Before dispatch, inspect family-database and family-pilot environment protections
without changing them. Tenant reticle.com.au (7b7e6e31-a778-4334-aee2-e969fa27fd0e),
subscription4768a858-f23f-4a39-bb64-eabc9c142627, RGmy-little-days-pilot-rg,
APIlittle-days-api-522fpstfbtds2 and SQLlittle-days-sql-522fpstfbtds2/
little-days-family remain the target. Do not run infrastructure apply or change
the paid Basic tier, account identities, AI settings, quotas, retention or Apple
release. Expected result: exact reviewed API artifact active, catalog verified,
explicit0pending scripts and no-op migration; only the workflow's temporary
runner firewall rule removed. Verify CI/test counts, package revision/settings,
deployment result and bounded serial health/startup checks separately from
signed-in SQL-backed family/device acceptance. Deployment is pending at this
checkpoint.

## Production deployment — 29 October 2026, 09:17:59 UTC / 20:17:59 Melbourne

The owner requested deployment of the reviewed backend contention fix. Release
`4699aecec152c12a3c375c4d72975bae168262a6` was published through the GitHub plugin
with an expected-head, non-force update of `feature/family-invitations`.
[Deploy family API and database #36](https://github.com/github4me/my-little-days/actions/runs/40847569580)
completed successfully. Only four API files, three test files and two task docs
changed; unrelated local client work was excluded. The frozen source archive
SHA256 is `88bfcdbd8e42f2df03dc11135c9631b9bbd6bc871bcc8747e449c8f2e77bfc5f`.

- Both GitHub environments were freshly inspected: selected trusted branch only;
  required reviewers and wait timers are disabled; administrator bypass is enabled.
  No protection, identity, target, permission or setting was changed. These are not
  human-approval gates. Manual dispatch used database_bootstrapped=true/adopt_ef=false.
- Release CI passed API878 and migrator157, zero failures/skips, plus TypeScript
  and browser checks. The migration job verified checksums/catalog and reported
  zero pending scripts before and after the no-op apply. It removed only its own
  temporary runner-IP firewall rule; the retained operator rule was untouched.
- API artifact12884979033 has ZIP SHA256
  `94847840e7b533684e1a7f641cc8b3cad7f78f5d682c3909978bfef03283ba30`.
  In-memory inspection confirmed the exact release SHA, dedicated AI transaction/
  lock, existing conditional reads and diagnostics. Assembly SHA256:
  `d682fd78eb2387c1ddf8726b41a6b3ce7b84690c6a928cf198faca8e0bbfcc44`.
  appsettings.json is byte-identical to the previous package (SHA256
  `a1b3989d62bd799450239c2bc11a455977433b8763c6fdeef107a282e5eb6e39`).
- App Service OneDeploy `efeda928-ac1c-4ed7-a268-13f6fed51620` returned status4,
  complete=true, active=true, no build errors/warnings. Production target remains
  the same tenant/subscription/API/SQL described above; no infrastructure apply,
  tier/quota/retention change, production fixture or destructive test was run.
- Serial public checks at09:19 and09:20UTC returned live200, ready200 and the
  scoped unauthenticated read401 with Bearer/no-store. Health does not query SQL
  or attest the running assembly; it is not signed-in family/device acceptance.
  The runtime log showed startup propagation and old-container AI claim warnings
  during replacement; the deployment success alone does not prove those cleared.

App/TestFlight/App Review versions are unchanged and this server-only fix requires
no new app install. Signed-in family reads/writes, two-phone latency and sustained
error-rate improvement remain to be verified. Sanitized deployment/artifact/
health receipts and the success-page screenshot are under
`work/ai-lock-release-20261029/`; no private records, tokens, raw AI payloads or
signed artifact URL were saved there.

09:22:06UTC runtime readback: from09:19:36 onward the portal showed no further
AI claim warnings or family failures. The old-container warnings ended at09:19:35.
The only observed post-switch family endpoint request was the intentional
unauthenticated401 probe (zero SQL commands); no signed-in acceptance or sustained
latency improvement is inferred from this limited, low-traffic window.

## TestFlight sync request reduction — 29 October 2026

Owner requested publication of the reviewed client optimization. Follow
[the TestFlight 93 record](SYNC-REDUCTION-TESTFLIGHT-2026-10-29.md).
Manual location: Expo project expo4chao/little-days, production environment;
Apple team A9974KXQ4G, App Store Connect app6809826484, TestFlight iOS build0.2.9(93).
Fresh production resolution must match the API URL, tenant/client/API-scope IDs
and demo0 recorded above; coffee remains enabled, OTA disabled, distribution store.
Use local EAS24.8.0/Xcode26.5 only, retaining existing Phone/Watch/Widget profiles.
Do not use paid EAS cloud builds or modify review90/public87 relationships.

Freeze released92 tree plus the four named sync/AI source/test overlays and isolated
build-number staging. Verify frozen tests, native post-install tests, signed IPA
identity/entitlements/runtime/configuration, exact production-JS/Hermes match and
dSYM UUIDs. Validate and upload once through Apple altool, then verify actual VALID/
IN_BETA_TESTING and existing Team(Expo)/Early Birds availability; uploading alone
does not establish availability. Remove only this operation's temporary credential
copies, never managed credentials or other releases. Backend4699aece, Azure settings,
SQL data and App Review remain untouched. All release steps are pending at this
checkpoint except read-only preflight; physical two-phone acceptance remains open.

10:09:35UTC: exact543-file candidate tree
`3d979bfcefc7ce71154e44355c27e9f7c0d21807` passed frozen typecheck and1,292tests,
0fail/cancel/skip. Source archive SHA256
`68a9cd60642bb98819f876cf38b2594b5646ddaf19f4f3d1d1f45a31302914d5`.
Local93production archive is starting; no cloud build, upload or Apple review
mutation has occurred. Native acceptance and tester availability remain pending.

10:18:16UTC: local archive93 succeeded; Phone/Watch/Widget signature/configuration,
all dSYM UUIDs and exact production-JS-to-signed-Hermes evidence pass. Native
post-install35Watch+21Widget tests pass; ExpoDoctor19/21 retains the two known
legacy-config/patch-version warnings without dependency changes. IPA SHA256
`2fb3b6376df0ca096f5944de6254a1d95fad0fe2f677f8f52d284c482dee9080`.
Temporary build-owned certificates/keychain/profiles were removed; managed
credentials preserved. Fresh Apple readback confirms93absent and review90/public87
unchanged. Direct validation is running; upload/availability and physical acceptance
remain separate pending outcomes.

10:22:50UTC /21:22:50Melbourne: Apple validation passed10:20:44; one upload
succeeded with no errors, delivery`fc94859e-64d5-4575-83a0-a2e3ffb560b0`.
The uploaded93IPA hash matches inspection. No repeat upload while processing;
actual TestFlight availability and physical two-phone acceptance remain pending.

**TestFlight93 delivered —10:26:39UTC /21:26:39Melbourne:** delivery/build
`fc94859e-64d5-4575-83a0-a2e3ffb560b0` is COMPLETE/no errors or warnings;
0.2.9(93) VALID/IN_BETA_TESTING. Attached only the existing Team(Expo) and Early
Birds internal groups and verified membership/state by readback. No new group,
external beta review, duplicate upload, OTA, backend redeployment or App Review
replacement. Review90WAITING_FOR_REVIEW and public87READY_FOR_SALE retain exact
build relationships/AFTER_APPROVAL. Automated1,292mobile+35Watch+21Widget tests and
signed artifact checks passed; physical two-phone latency remains unmeasured.
Completion and audit receipts are under`work/sync-reduction-release-20261029/`.

## App Store review of latest synchronization client — 30 October 2026

Owner requested latest App Review. **Fresh20:26UTC readback on29October supersedes
the previous review90/public87 observation:0.2.9(90) is now READY_FOR_SALE and all
review submissions are COMPLETE.** Do not revoke the public version or try to
attach93 to its closed train. Package unchanged93 functionality as0.2.10(94).
Follow [the94 review record](APPLE-REVIEW-0.2.10-94-2026-10-30.md).

Manual locations/targets: Expo project`expo4chao/little-days`, production;
Apple team`A9974KXQ4G`, App Store Connect app`6809826484` > iOS App > version0.2.10.
Source tree`f48c234429f6e1dcf982fece429243224fa84027` is released93 plus only
app/package marketing-version and staged build-number metadata. Archive SHA256
`73ecdb92189a8546b995bc5b40fc698afca1ab7f50adf9f9a923a277212c2fe8`.
The543-file freeze excludes unrelated dirty checkout changes. Resolved production
API/auth/demo fields remain unchanged; local EAS24.8.0/Xcode26.5 only, store
distribution, OTA off, existing managed profiles. No Azure deployment or setting
change is needed; backend4699aece remains the previous released fix.

After frozen tests/native artifact checks, validate and upload94 once, verify
VALID/APP_STORE_ELIGIBLE, then create0.2.10 and select94. Copy unchanged listing,
all12 ordered screenshots and review contact fields; update What's New and notes
for the synchronization scope, retaining the known diagnostic-wording discrepancy
and device-acceptance limits. Preserve `AFTER_APPROVAL` automatic release. Submit
only this operation's owned review draft/version item, then read back the exact
state/relationship. Public0.2.9version`b55cdf56-8504-4845-86c2-3183e44911b7` /
build`b9649873-89b2-499b-9bfc-f3e1f3591fa9` must remain unchanged throughout.

20:29:35UTC freeze checkpoint: verification underway, no upload/submission yet.
Receipts in`work/sync-store0210-release-20261030/`; no private contacts, tokens or
family payloads are retained. Physical two-phone latency and native acceptance
remain separate and unverified.

20:32:18UTC /07:32:18Melbourne:94frozen source passed TypeScript and1,292tests,
0fail/cancel/skip. Verification log SHA256
`caaf7f5d2259c5c5d65958ce75c2505f1cf9ee96cf08126ed44333534c1c6006`.
The checked production profile uses local version source, production environment/
channel and auto-increment93→94. Local archive is starting; no upload or Apple
review mutation has yet occurred.

20:41:06UTC:94local archive and signed artifact acceptance passed. Phone/Watch/
Widget all0.2.10(94), existing profiles/App Groups/12localizations, production
API/auth/demo0, coffee enabled, OTA off/runtime0.2.10. Exact signed-Hermes proof
and dSYM UUID checks passed; native35Watch+21Widget tests passed. ExpoDoctor19/21
retains known legacy-config/SDK-patch warnings. IPA SHA256
`49f1dec578eeaa7b3a7ab91b574e091a73d141b5e2c2f1b71f29bfcd023b3873`.
Only build-owned temporary credentials were cleaned; managed signing untouched.
Apple preupload20:40:05 confirmed94absent and public90unchanged. Direct Apple
validation is running; no upload or review submission is claimed yet.

20:43:02UTC: Apple archive validation succeeded without errors, matching the
inspected94IPA SHA256. One direct Apple upload is starting. Check the delivery
before any retry; upload success, processing and review submission are distinct.

20:45:43UTC /07:45:43Melbourne:94upload succeeded without errors; delivery
`a368dc95-4b94-4339-8913-f6129492607c`, same inspected IPA hash. No repeat upload.
Read back buildUpload state and build eligibility before creating/submitting the
new0.2.10review version. Public90 remains protected by all operator checks.

20:49:24UTC /07:49:24Melbourne: delivery/build
`a368dc95-4b94-4339-8913-f6129492607c` COMPLETE/no errors or warnings;0.2.10(94)
VALID/IN_BETA_TESTING. Existing Team(Expo)/Early Birds groups were already attached;
no group mutation needed. Frozen source/hash/candidate receipts match. Public90
unchanged. App Review preflight is running, with explicit eligible-build, retained
listing/screenshots/contact checks before creation and submission.

20:50–20:51UTC:94APP_STORE_ELIGIBLE/VALID and all retained12screenshots/contact
checks passed. Created0.2.10version`15dd40a9-d9b2-40bf-873a-0710ab133d0d`, state
PREPARE_FOR_SUBMISSION, releaseTypeAFTER_APPROVAL. Public90 snapshot unchanged;
metadata transfer and exact94selection remain in progress, not yet submitted.

**Submitted20:55:22UTC /07:55:22Melbourne on30October:** review submission
`b87fa5b2-b954-4d23-b018-8ec413a0b0ff` contains exactly version
`15dd40a9-d9b2-40bf-873a-0710ab133d0d` / build
`a368dc95-4b94-4339-8913-f6129492607c` (0.2.10/94).20:55:33UTC fresh GET confirms
version/submission WAITING_FOR_REVIEW; AFTER_APPROVAL remains automatic. All12
ordered screenshots, existing listing fields and private review contact hash
were verified unchanged; only scoped What's New/review notes were updated.
Public0.2.9(90) remains READY_FOR_SALE with its original relationship. No withdrawal,
backend deployment, privacy/IAP change, duplicate upload or new beta group.
94TestFlight is available to existing internal testers. Awaiting Apple review is
not approval/public availability; physical two-phone/native acceptance stays open.
Frozen source/artifacts, signed-code/symbol checks,1,292+35+21tests, temporary-key
cleanup and complete submission receipts are retained in the paths above.

20:56:22UTC final independent readback again confirms WAITING_FOR_REVIEW for the
same0.2.10(94) version/submission, AFTER_APPROVAL, and unchanged public90. The
complete artifact/test/cleanup/submission receipt is
`work/sync-store0210-release-20261030/completion.json`.

## 30 October 2026 — all-widget visibility and lifecycle refresh (local only)

Location/environment: local Intel Mac / Xcode26.5, app `com.littledays.babylog`,
existing widget App Group `group.com.littledays.babylog.widgets`. No Azure,
Entra, SQL, API, Expo environment, Apple signing capability, App Privacy field or
App Store Connect change is required for this widget-only source adjustment.
The prior 0.2.10(94) submission remains untouched and does not contain this fix.

The shared widget root opts out of redaction, while the actual loading placeholder
uses no invented records. Widget summary files/directories alone use no file
protection; initial authorized publication migrates the existing directory and
atomically rewrites the summary. Main app storage, credentials, Watch inbox,
family authorization/expiry and logout/account-switch clearing are unchanged.

Native AppDelegate foreground/background callbacks now request a WidgetKit
reload even if data remains unchanged; only lifecycle duplicates are coalesced.
No background service or new network poll is configured. Source verification,
native fixture details and remaining acceptance are in
`docs/WIDGET-VISIBILITY-REFRESH-2026-10-30.md`.

Future manual acceptance, after a separately authorized native build/install:

1. Update normally on the affected physical iPhone; do not uninstall or reset
   records. Open the app once and allow the currently authorized records to load.
   Expected: initial publication migrates only the widget summary protection.
2. Return to Home Screen and lock/unlock. Check existing small/medium and Lock
   Screen widgets in Light/Dark and Chinese/English. Expected: readable actual
   values, unchanged hours/minutes formatting, no privacy/loading redaction.
   Missing/unavailable data must show the existing open-app state, not sample
   values or yesterday's totals labelled Today.
3. Open/close the app again without changing records. Expected: a lifecycle
   reload request even if snapshot content is unchanged. Actual display remains
   scheduled by iOS, not guaranteed synchronously. Family changes still require
   the phone's normal sync first.
4. Check normal lock-screen system settings without changing the owner's choice:
   Settings > Face ID & Passcode > Allow Access When Locked > Widgets (wording
   varies by iOS). The app cannot override this system switch or the first
   authentication after reboot. Record actual version/build and observed delay.

Initial physical-device check found both paired iPhones unavailable. Only the
isolated synthetic simulator host is used; it neither reads the production App
Group nor replaces the user's app. No native acceptance or release is implied.

## 30 October 2026 — widget battery follow-up (local only)

This supersedes the preceding section's five-second/background lifecycle reload
strategy and manual expectation of a reload after every open/close. Location:
same local Mac/Xcode26.5, app`com.littledays.babylog`, existing widget App Group.
No Azure tenant/environment, SQL, Expo environment, Apple capabilities, signing,
App Privacy or App Store Connect fields change. No release was requested in
this follow-up;0.2.10(94)'s submission is not replaced.

Use foreground event-driven publication with15-minute unchanged renewal/repair,
no background timers, and a bounded publication for committed records after
locking. iOS18+ uses system live hour/minute text; older iOS and ongoing Home
daily totals use five-minute entries. Access/day/identity boundaries remain.
Implementation/test evidence: `docs/WIDGET-BATTERY-FIX-2026-10-30.md`.

After a separately authorized local native build and normal in-place install:

1. On the affected iPhone, record installed version/build and iOS version. Open
   Today once; check actual current values in Home/Lock widgets. Do not uninstall,
   reset records or test destructive family/account flows on the real account.
2. Observe a genuine normal feed/sleep save, including immediately locking after
   saving. Expected: its committed snapshot is published without a recurring
   background loop; check actual WidgetKit delivery delay separately. Return to
   foreground and confirm the latest records. Do not create fake real-family data.
3. Leave the app backgrounded with unchanged data. Expected: no app-clock or
   companion heartbeat timers; live elapsed values remain hours/minutes on
   iOS18+. Legacy clocks/ongoing Home totals use the documented5-minute cadence.
   Verify minute/hour rollover and no grey redaction in the existing system settings.
4. Use Xcode Instruments' Energy Log on the physical iPhone and compare comparable
   usage windows in Settings > Battery > My Little Days. Record app foreground/
   background time, number of widget families, actual records changed and OS/build.
   Expected: fewer redundant publications/reload requests, not a promised battery
   percentage. The prior battery screenshot alone does not quantify a root cause.

Only an isolated synthetic simulator host was installed for this task. Its9
native checks, compiler checks and automated timer/model regressions do not
replace the above physical acceptance or an authorized TestFlight release.

## 30 October 2026 — widget battery TestFlight95

Owner now authorizes TestFlight for the preceding local widget fixes. Follow
[the release record](WIDGET-BATTERY-TESTFLIGHT-2026-10-30.md).
Manual location: local Intel Mac/Xcode26.5/EAS24.8.0; Expo`expo4chao/little-days`,
production environment/channel; Apple team`A9974KXQ4G`, app`6809826484`,
TestFlight iOS0.2.10(95). No Azure tenant/environment/resource change is needed.
Do not replace review94 or deploy backend for this TestFlight-only request.

06:42UTC preflight: fresh production API/auth/scope/demo0 fields match; coffee
enabled, OTA off, store distribution and existing managed profiles. Public90 and
review94 retain exact relationships/AFTER_APPROVAL;95unused. Freeze only released94
plus the seven widget/companion production files, three tests and staged build
metadata:544-file tree`35a890e915ea72f2ac8e9311df52969cf43d1ae6`, source archive
SHA256`aa52472836d3649fd782956dbe232915602d87c3ec626d5c5395d70046da991e`.

Run frozen tests and local archive. Inspect actual Phone/Watch/Widget signed
identity/profiles/entitlements/versions, exact production-JS/Hermes match, live
widget source and dSYM UUIDs. Validate/upload once through Apple tooling; verify
delivery completion, VALID/IN_BETA_TESTING and only existing internal Team(Expo)/
Early Birds groups before claiming availability. Delete only operation-owned
temporary signing copies after inspection; preserve managed credentials/artifacts.
Source is frozen and tests are running; build/upload/device acceptance are still
pending. Real widget delivery delay and battery gains require physical acceptance.

06:44:47UTC: frozen95TypeScript and1,320tests pass (zero fail/cancel/skip), log
SHA256`918884a178ec946fef25aa314d3a8b04421cba813fad8e91f08b0e451a020eb2`.
Local signed archive is starting. Both paired physical iPhones are unavailable;
no device acceptance, upload or tester availability is claimed yet.

06:54:15UTC:95local archive accepted. Phone/Watch/Widget original store signatures,
versions, App Groups,12locales, production config, OTA-off/runtime0.2.10, exact
Hermes recompilation and dSYM UUID checks pass. Native35Watch+30Widget tests pass;
ExpoDoctor retains the prior two non-blocking warnings without dependency changes.
IPA SHA256`09bc3a17946c970edeb58a4e6231f0cf181c4a3d3d312ab77a759f179c292ed2`.
Build-owned temporary signing files were cleaned; managed credentials preserved.
Fresh06:53UTC Apple readback confirms95absent and review94/public90 unchanged.
Apple validation is running; upload/processing/availability remain separate gates.

06:55:50UTC: Apple validation passed without errors for the exact inspected95IPA.
One direct Apple upload is starting. Preserve the delivery receipt and inspect
processing before any retry; no App Review replacement is authorized here.

06:58:16UTC /17:58:16Melbourne:95upload succeeded with no errors, delivery
`eb075db5-9d35-4ce4-afd6-a7e5738abf9e`, same inspected IPA SHA256. Read back this
delivery/build rather than uploading again while processing. Apple processing,
internal tester availability and physical acceptance remain distinct outcomes.

**TestFlight95 delivered —07:01:38UTC /18:01:38Melbourne:** delivery/build
`eb075db5-9d35-4ce4-afd6-a7e5738abf9e` COMPLETE/no errors or warnings;
0.2.10(95) VALID/IN_BETA_TESTING. Existing Team(Expo) and Early Birds groups were
already attached and verified by independent readback; no group write or new
external beta review was needed. Review94 remains WAITING_FOR_REVIEW and public90
READY_FOR_SALE with exact original build relationships and AFTER_APPROVAL.
No review replacement, backend deployment, OTA, paid cloud build or duplicate upload.
Frozen1,320mobile/plugin+35Watch+30Widget tests, signed code/configuration/symbol
acceptance and temporary signing cleanup passed. Evidence/receipt retained under
`work/widget-battery-release-20261030/`. Physical widget correctness/latency and
actual battery improvement remain unverified, not implied by TestFlight delivery.

## 30 October 2026 — direct device test of missing Lock Screen durations

The owner reports that installed95 shows only the feeding label, without either
elapsed duration or the sleep row. The owner requests the actual repaired app to
be installed directly, not another diagnostic-widget app or TestFlight upload.
The earlier isolated synthetic widget probe remains separate and is not evidence
that the production WidgetKit layout works. No uninstall or data reset is allowed.

Manual location: local Xcode26.5, connected iPhone14ProMax/iOS26.6.1, Apple team
`A9974KXQ4G`. Use the existing production identity `com.littledays.babylog` and
Widget App Group `group.com.littledays.babylog.widgets`; preserve existing records.
No Azure/backend, Apple review, TestFlight or Expo cloud-build changes.

Freeze released95 tree `35a890e915ea72f2ac8e9311df52969cf43d1ae6` plus only the
Widget duration-layout fix, its focused regression guard and local build95.1.
Frozen device tree `8008c5206c66ebb06f00708007d2e3422b41db75` has544files; source
archive SHA256 `08a63e0e482dc29a0c3cf78fd661c774da04d523aff7f5992e776272334adb21`.
The fix constrains archived live time text to the ordinary text's measured box,
removing its unbounded intrinsic-size request. It retains shared row font sizing,
minute precision, the existing low-frequency reload logic and access expiration.
This addresses the suspected layout cause; actual WidgetKit acceptance is pending.

Build procedure/evidence: `work/widget-live-fit-device-20261030/`. Clone the verified
95 native dependency cache into an operation-owned temporary directory; overlay
the frozen source. Set Phone/Watch/Widget version0.2.10/build95.1, preserving bundle
identities, using the existing device-authorized development profiles. Explicitly
set the phone Info.plist build too (it is a literal, not only an Xcode setting).
Read back Expo production URL, tenant/client/scope/demo0; keep coffee enabled,
OTA disabled and runtime0.2.10. Build standalone Release with bundled JavaScript.
Development signing uses APNs development, so this is not production-push acceptance.

Before in-place `devicectl device install app`, verify all signed targets, exact
profile/device/identity/App Group matches, frozen source and bundled configuration.
Then launch the installed app without creating/editing records; verify installed
version95.1 and use the existing Lock Screen widget to check both rows and minute
advancement. A successful build/install is not proof of display correctness.
At this checkpoint, source freezing and the17focused Widget tests have passed;
the native build, installation and physical display acceptance are not yet complete.

Local signing note: the cached development profiles are Xcode-managed. Explicit
manual-profile mode was rejected before compilation; retain that failed log, set
generated target `CODE_SIGN_STYLE=Automatic`, clear explicit profile specifiers,
and keep team/Apple Development identity fixed. Do not enable provisioning updates
or create portal resources. The post-build inspection still requires the exact
reviewed Phone/Widget/Watch profile UUIDs and target-device eligibility. The retry
has compiled the Widget source; frozen TypeScript plus1,320tests and the separate
17Widget guards pass. Installation and display acceptance remain pending.

**09:46UTC /20:46Melbourne — direct installation complete:** standalone Release
0.2.10(95.1) built successfully. Inspection verifies all544frozen sources and all
three signed targets, exact existing development profiles/device eligibility,
unchanged production App Group and effective keychain identity,12locales,
production API/auth/demo0/coffee-on, OTA-off/runtime0.2.10 and exact JS-to-Hermes
recompilation. Hermes SHA256
`8bda8d2bc7cc00ce3ffa9026faa2215559cf5e2b8705f27e12287ad26cd8f9b1`.
The initial inspector's compiler-path equality was corrected: React Native invokes
the npm Hermes copy; its bytes, the Pods copy and the verified95compiler all hash
to`459d352c9a3cfdbe9289a167d93f7e30700c6ee591dfee3a4d52dc26eb8548cb`.
Exact recompilation and all identity/configuration safeguards remain required.

In-place installation succeeded without uninstall, data reset or record edits.
CoreDevice readback confirms `com.littledays.babylog`0.2.10(95.1); the app launched
successfully and its process remained running on the subsequent check. Evidence:
`inspection.json`, `install.json`, `launch.json`, `apps-after.json` and
`processes-after.json` in the operation directory. No TestFlight, App Review,
backend or OTA changes. Development APNs is not production push validation.

The owner has been asked to inspect the existing Lock Screen widget after records
load. Display of both rows, minute advancement, preservation of visible records,
overnight/background behavior and battery improvement remain unverified until
physical feedback; installation/launch success alone does not establish them.

### 2026-10-30 — additional energy fixes and App Review96 preparation

Owner confirmed both Lock Screen elapsed rows display in the directly installed
0.2.10(95.1). This resolves that display acceptance question only; minute rollover,
overnight behavior and battery savings were not confirmed. The owner then requested
remaining energy fixes and submission to Apple review. No backend changes are needed.

Two scoped causes were addressed: the foreground root's unconditional second tick
now becomes a minute-boundary tick except for a visible running feed on Today;
repeated transient AI errors back off4/8/16/32/60seconds while retaining the durable
job and loading state. Successful AI polling stays4seconds. Existing family sync,
permission/receipt handling, background suspension and95's Widget/Watch publication
controls are preserved. See `BATTERY-OTHER-FIXES-2026-10-30.md` for limitations.

Local verification passed TypeScript plus1,349checks. The focused clock/coordinator
suite passed58checks. A static-pairing skill could not run without the optional
tree-sitter-language-pack; it was not installed or replaced with a speculative
coverage scan. Behavioral tests, independent review and release guards remain.

Release location: `work/battery-other-release-20261030/`; Apple app6809826484,
bundle`com.littledays.babylog`, team`A9974KXQ4G`, production tenant
`deab2578-7cd3-4152-b5db-f430d6b638f8`. Read-only Apple preflight at09:58:54UTC
confirmed public0.2.9(90), review0.2.10(94)WAITING_FOR_REVIEW/AFTER_APPROVAL,
unused build96 and all five production public fields. No Apple write yet.

Freeze only the eight reviewed paths over95tree
`35a890e915ea72f2ac8e9311df52969cf43d1ae6`, not the dirty checkout. New546-file tree:
`7f09f2372d37edb947a0ccf511613767c4be2052`; source archiveSHA256
`cd353577140b22a929d6aa5e651194f324116490783e6baaf8715ebc74822b8b`.
Stage app.json build95 so the existing production profile increments locally to96.
Run `verify.cjs`, then `build-local.cjs` (EAS24.8.0 `--local`, existing managed
store credentials; no cloud build). Explicit production URL/auth/demo0, coffee-on,
OTA-off and runtime0.2.10 remain required. Inspect all three store-signed targets,
frozen sources, generated Widget source, actual JS-to-Hermes equality and dSYM UUIDs.
Remove only the operation-owned temporary certificate copies after inspection.

Apple sequence: validate/upload the inspected96IPA once with existing Apple tooling;
read back delivery COMPLETE and build VALID/APP_STORE_ELIGIBLE before touching94.
`review-operator.cjs preflight` snapshots public90 and review94, then explicit
cancel/metadata/select/draft/submit steps target only review94's submission
`b87fa5b2-b954-4d23-b018-8ec413a0b0ff` and version
`15dd40a9-d9b2-40bf-873a-0710ab133d0d`. Preserve public90,12screenshots, listing,
review contacts, AFTER_APPROVAL release mode, existing retention discrepancy
disclosure, privacy settings and IAPs. An uncertain write requires readback, not
blind repetition. Expected final state:96selected and WAITING_FOR_REVIEW, prior94
item REMOVED. Current checkpoint: frozen verification/build/upload/review pending.

10:02UTC: frozen `npm run verify` exited0 with **1,350** passing checks. The outer
helper then rejected a stale expected count1,349: the final extra regression was
added after the earlier checkout run started but before freezing. No test failed
or was removed. Corrected only the expected counts in release pins/review notes;
`reconcile-verify-count.cjs` rechecked all546source hashes, all14suite counts and
zero failures/cancellations/skips/todos, required test titles and the final log.
Receipt records both the test command's exit0 and outer count-check exit1.
Frozen verification logSHA256
`93a7ebe0d08b40baa43528ff95562063e35fa12e803ef417b4fc42ae47631e89`.
The source tree/archive are unchanged. Local store build96 is starting.

10:12UTC: local store build96 succeeded; Phone/Watch/Widget identities, exact existing
store profiles, version0.2.10/build96, production APNs, App Group,12locales,
production URL/auth/demo0/coffee-on and OTA-off/runtime0.2.10 verified. All546frozen
source files and465packaged files checked. Native tests passed35Watch/30Widget.
IPA SHA256`3c045df3a4942e3864a06d746bf607cb01cbad173172ba3e41c06dacc7b9652c`;
Hermes SHA256`38bffa2bf3b6f66208a50d09d62411f5ba9a9b0185f64bf2b7d64d101de3b8f3`;
dSYM ZIP SHA256`768c76f7cf31d4a715607888a80b95916daf6aa099dcb315c3aeaea309d98cf5`.
Exact Hermes recompilation matches the signed IPA; compiled foreground minute
clock, AI backoff, prior synchronization and bounded Widget live-text guards pass.
The marker check was aligned to Metro's actual `var` lowering of source `const`;
the complete cadence/foreground/generation guards remain. Inspector validates raw
manifest build/version before adding aliases. No source/binary edits were made.

The local EAS keychain/profiles and three operation-owned temporaryP12copies were
removed; managed signing credentials remain. Allthree dSYM UUID sets match their
signed executables. Apple pre-upload check confirmed public90/review94unchanged
and no duplicate96. Apple validation/upload/processing/review are still pending.

10:14:59UTC: Apple's `altool --validate-app` passed without errors. Validation
created buildUpload`373e7684-fbf5-41d6-ab8d-816859877e41` at10:13:09UTC in
AWAITING_UPLOAD; this is not a processed build. The following upload stalled in a
read-only GET of `/v1/apps/6809826484/buildUploads` (default900-second timeout).
The two operation-owned ContentDelivery logs stopped at10:15:34UTC with that GET.
Independent authenticated reads confirmed build96absent and the sole validation
record awaiting upload, uploadedDate null, no errors. After confirming its PID
and ownership, terminate only stuckaltool36353, allowing the wrapper to remove
its temporary API-key copy. Retain the failed tool result/logs. Post-termination
readback at10:24:25UTC confirmed the same sole awaiting record and zero builds.
Retry the identical96IPA through the same Apple uploader; do not delete the
validation record, create a different build, or change the pending94review.
The retry is in progress; upload success is not yet claimed.

10:27:41UTC: retry uploaded successfully (exit0), deliveryUUID
`373e7684-fbf5-41d6-ab8d-816859877e41`; transferred17,431,556bytes. Apple returned
three transient500UNEXPECTED_ERRORresponses during metadata/upload-operation reads,
then the uploader recovered and reported UPLOAD SUCCEEDED. Independent10:28UTC
readback confirms the IPA and all auxiliary files COMPLETE with zero asset errors
or warnings. Keep the500messages in upload evidence; do not confuse recovered
request errors with a failed final delivery. No alternate upload tool, different
build, deleted delivery, or extra repeated submission was used. Processing and
review remain pending until explicit readback.

10:33:25UTC: exact build96readback is VALID, APP_STORE_ELIGIBLE, not expired,
usesNonExemptEncryption false; buildIDmatches deliveryUUID. App-owned delivery
query reports COMPLETE, zero errors/warnings/infos. Two broader status checks
timed out during processing; targeted fresh queries resolved the uncertainty.
No extra upload was started. Proceed to eligible-candidate capture and the scoped
94-to96review replacement; no backend deployment or manual beta-group expansion.

10:34–10:37UTC: eligible candidate captured; review preflight preserved the public90
baseline,12screenshots, oneen-AUlisting, review contact hash and AFTER_APPROVAL.
Cancel94 was sent once at10:36:57UTC; Apple returned CANCELING. Its immediate
post-write read hit404during propagation. Do not repeat that successful write:
fresh status at10:37:37UTC confirms DEVELOPER_REJECTED, oldsubmission COMPLETE,
onlyolditem REMOVED, and no active submissions. Public90baseline remains identical.
Continue scoped metadata/select96/draft/submit operations, each with readback.

**10:42:25UTC /21:42Melbourne — App Review96 submitted and verified.** Metadata
update, selection, new draft/item creation and submit all completed with readback.
Apple submission`1a189c13-9d5e-4ee5-9c85-37151dbc7df7`, submitted10:41:38.951UTC,
is WAITING_FOR_REVIEW; version`15dd40a9-d9b2-40bf-873a-0710ab133d0d` now selects
build`373e7684-fbf5-41d6-ab8d-816859877e41`0.2.10(96) and is WAITING_FOR_REVIEW.
Onlyone active submission exists and its onlyitem points to this version. The
previous94submission is COMPLETE, soleitem REMOVED. No repeated cancel/submit.
Public0.2.9(90), entire public snapshot,12screenshots, private review-contact hash,
listing fields other than scopedWhat'sNew/reviewnotes, and AFTER_APPROVAL are
preserved. No backend, privacy-declaration, IAP or manual beta-group changes.

Final evidence: source/releasepins, mobile-verify-success, native build log,
signed IPA inspection, feature-inspection, dSYMs, credential-cleanup,
Apple-validation/upload, candidate, baseline, cancel-result, metadata/select,
created-submission/item, submitted/status receipts in the release directory;
`completion.json` binds them. Physical95.1two-row display was user-confirmed,
but96energy savings, minute rollover/overnight behavior and two-phone latency
remain unmeasured. Submitted does not mean approved or publicly released.

## 31 October 2026 — AI consent enable fix, TestFlight 97

User requested fixing the Enable AI failure and pushing TestFlight only. Fresh
Apple readback at22:11UTC on30October (09:11Melbourne31October) supersedes the
previous checkpoint:0.2.10(96) is READY_FOR_SALE, and all review submissions are
COMPLETE. Preserve this public release. Candidate is0.2.11(97), not another
0.2.10 build; no review cancellation/submission is part of this operation.

Location: `work/consent-release-20261031/`. Local-only EAS24.8.0 build using existing
Expo owner `expo4chao`, project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`, production
environment, Apple team `A9974KXQ4G`, App Store app `6809826484`, bundle
`com.littledays.babylog`. The read-only credential helper verifies the existing
production API URL, Entra tenant/client/scope and demo=0 before freeze/build/upload.
No Azure settings, database contents, credentials or privacy settings are changed.

Freeze96tree `7f09f2372d37edb947a0ccf511613767c4be2052` with only six reviewed AI
hook/view/locale/test overlays plus version metadata. Do not archive the dirty
checkout. Set marketing/package version0.2.11, retain appVersion runtime policy,
stage iOS build96 for local autoIncrement97, preserve OTA-off and store distribution.
`capture-inputs --capture-reviewed`, `prepare --freeze`, and `verify` establish
immutable hashes and full verification. `build-local` runs no paid cloud build.
Inspect exact signed targets, source/JS/Hermes equality, production config,
native test results and symbols before removing only build-owned signing copies.

Apple sequence: `preupload`, `apple-upload validate`, fresh `preupload`,
`apple-upload upload`, then bounded `check-apple` reads. Require delivery COMPLETE
and97 VALID before `capture-candidate`; `internal-testflight --apply` attaches only
missing membership of existing Team(Expo)/Early Birds groups. Fresh readback and
`complete` must confirm IN_BETA_TESTING and public96 unchanged. No new external
beta audience or App Review submission. On uncertain upload, read its delivery
state before retrying the same IPA. Physical-device enable acceptance is separate.

Client correction: coalesce automatic and explicit consent cleanup including
durable acknowledgement; coalesce repeated Enable taps; preserve context/revision
guards and classify user-facing failures. The nearby AI claim database timeout
does not identify the failing consent endpoint or prove its lock owner. Current
checkpoint:55 focused hook tests passed; frozen build/upload still pending.

22:19–22:28UTC: frozen tree `ba4f902e2e8e9cb2e9cec746cf23d41bf9d683b4` passed
`npm run verify` with1,367checks and the separate80-case browser suite. The main
reviewer inspected English/light and Chinese/dark pre-retry error screenshots.
Local store build97 completed22:27:58UTC with35Watch/30Widget native tests passed.
Source archive SHA256`e4dd315ce0605b96263574c57fe315bd90f9bcc0b3a67139b3ae82f634183850`;
IPA SHA256`ba36cabbe8134b017a26123322c5803d857d860c17bb302981df92067eb83425`.
Archive location:`/Users/chao/Library/Developer/Xcode/Archives/2026-10-31/MyLittleDays 2026-10-31 09.23.44.xcarchive`.
Build evidence lives in the operation directory; signed-source/Hermes inspection,
credential cleanup and Apple validation/upload/processing are still pending.

22:29:37UTC: signed97IPA inspection passed. All546frozen/465packaged files and
version/build/runtime0.2.11(97), existing store profiles, App Groups, production
configuration and OTA-off match. Exact recompilation of the reviewed JS matches
signed Hermes SHA256`aa41f7344164e60ce52cffda067c254d9a289f1f0442d53b09793fb309b386a1`.
Compiled consent single-flight/acknowledgement guards and retained battery/sync/
Widget safeguards all passed. dSYM ZIP SHA256
`a5d4ffcf176f085747b9c33cb97fd27dd9177918b5846836716cff310802c78c` matches allthree
executables. Removed only three operation-owned temporaryP12copies; EAS's
temporary keychain/profiles are gone, managed credentials unchanged. Fresh Apple
preupload read confirms97absent and public96unchanged. Validation/upload started;
no Apple acceptance claim until independent readback.

22:31:46UTC Apple validation succeeded;22:34:33UTC upload succeeded with no errors.
DeliveryUUID:`c45d1b20-1f7f-48b5-95b4-5911e81cf618`. Uploaded17,433,033bytes; identical
inspected IPA hash preserved. No duplicate/retry upload was needed. This records
transfer success only; delivery/processing/internal TestFlight availability are
being read back before final completion.

**22:39:00UTC /09:39Melbourne — TestFlight97 available and verified.** Delivery
`c45d1b20-1f7f-48b5-95b4-5911e81cf618` is COMPLETE with zero errors/warnings/infos;
same build is VALID, APP_STORE_ELIGIBLE and IN_BETA_TESTING for0.2.11(97).
Team(Expo) and Early Birds already contain97; internal-group reconciliation
required no membership write. No extra upload, external beta review, App Review
submission or public-release change occurred. Public0.2.10(96) remains
READY_FOR_SALE/AFTER_APPROVAL with zero active reviews.

`completion.json` binds the frozen source,1,367mobile checks,80browser cases,
35Watch/30Widget tests, signed IPA/Hermes, matching symbols, temporary credential
cleanup and Apple delivery/group readbacks. The six working fix/test files were
rehashed and still match frozen inputs. Native successful Enable AI on the
affected phone remains unverified; the nearby SQL incident's specific endpoint
and lock owner are not established by this client release.

## AI revocation recovery —31 October2026

Installed0.2.11(97) still reports service/connection failure when Enable AI waits
for an older revocation. Source review found unbounded payload cleanup inside
one global AI transaction; fresh Claim failures took about ten seconds. No live
blocking session was captured, so exact endpoint attribution remains unproven.
See [the scoped fix and acceptance record](AI-REVOCATION-RECOVERY-2026-10-31.md).

Manual release procedure (same production target, no infrastructure apply):

1. Freeze only the three reviewed API files, two regression test files, task
   record and this section over trusted branch head
   `28d157af6220e570849c577bfad13e33a40638ca`. Its backend/settings/workflow blobs
   match deployed4699aece; two later documentation commits must be retained.
2. GitHub repository `github4me/my-little-days` → Settings → Environments:
   freshly checked `family-pilot` and `family-database` permit only
   `feature/family-invitations`; Required reviewers and Wait timer are unchecked,
   administrator bypass is checked. These are not human-approval gates. Do not
   change these protections or the paused infrastructure gates.
3. Verified target: tenant`7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
   `4768a858-f23f-4a39-bb64-eabc9c142627`, RG`my-little-days-pilot-rg`, API
   `little-days-api-522fpstfbtds2`, SQL`little-days-sql-522fpstfbtds2` /
   `little-days-family`. Existing deployment/migration flags remain true; no
   identity, scope, connection, quota, tier or retention setting is changed.
4. Publish through the GitHub plugin using expected-head/non-force update.
   Actions → Deploy family API and database → Run workflow: selected trusted
   branch, `database_bootstrapped=true`, `adopt_ef=false`. No migration changed;
   require catalog/checksum verification and explicit zero pending scripts.
5. Verify frozen artifact SHA/configuration, deployment completion, then bounded
   serial live/ready/unauthenticated checks. Observe new metadata-only Revoke and
   Cancel timing outcomes. Health is not signed-in SQL/device acceptance.
6. Once the new process is active, retry Enable AI once on the affected97 phone.
   Keep pending state on error; never clear local consent or reset records. Old
   processes do not suppress results behind the new split-transaction fence;
   verify rollout before acceptance and reassess partial cleanup before rollback.

Checkpoint: implementation and64 focused SQL/HTTP/diagnostic tests passed;
final full-suite verification and production deployment are pending. Evidence:
`work/consent-backend-20261031/`. No new TestFlight build is required for this
server-only change; existing97 availability and public96 remain unchanged.

Production completion —31 October2026,02:12UTC:

- Released42ca16a912aadcd6718d05ad83562b95db895b39; workflow37/run41158367119
  succeeded in6m34s. All local/cloud API897 + migrator157 passed, zero failures
  or skips; cloud TypeScript/browser verification passed. Scoped review was Strong.
- DbUp catalog/checksum verification reported zero pending scripts before/after
  the no-op apply. Only this run's temporary runner-IP firewall rule was removed.
- API artifact13025634466 ZIP SHA256:
  `5e91a79bf24ee952fe07a662ea7d01ef1190816e5ffc0066dc4a5a326995c53f`.
  Exact revision/new fence/batch/diagnostic markers verified in memory. Settings
  remain byte-identical (SHA256 a1b3989d62bd799450239c2bc11a455977433b8763c6fdeef107a282e5eb6e39).
- OneDeploy0a112e53-d9ed-46c3-b5df-855af079312e returned status4,
  complete=true/active=true. Serial public checks at02:12:38UTC returned
  live200/ready200/scoped unauthenticated401 with Bearer/no-store. These do not
  attest signed-in SQL or successful phone enablement; device acceptance remains pending.
- No schema, infrastructure, tier, quota, retention, credentials, family records,
  TestFlight or App Review changes. Existing97 needs no reinstall. The existing
  workflow emitted action-runtime/runner deprecation notices, not deployment errors.
- Receipts, frozen source pins and success screenshot: work/consent-backend-20261031/.
  Do not publish unrelated dirty app/runbook history as part of this release.

## AI account-scoped locks / metadata-only diagnostics — 12 November 2026, local only

User authorized a local implementation, not deployment in this turn. See
[the scoped change and verification record](AI-SCOPED-LOCK-METADATA-FIX-2026-11-12.md).
No Azure/GitHub/Expo/Apple write, paid build, production query or purge occurred.
New code permanently disables diagnostic payload capture, preserves ordinary
job input/result lifecycle, and retains legacy capture cleanup and SQL schemas.

For a later separately authorized deployment:

1. Recheck live target rather than relying on October receipts: hosting tenant
   `reticle.com.au` / `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
   `4768a858-f23f-4a39-bb64-eabc9c142627`, RG `my-little-days-pilot-rg`, App Service
   `little-days-api-522fpstfbtds2`, SQL server `little-days-sql-522fpstfbtds2` /
   database `little-days-family`. Preserve current SQL tier, paused infrastructure
   gates, AI model/service tier, quotas, authentication and secrets.
2. Azure Portal → App Service → Settings → Environment variables / App settings:
   inspect `SleepAi__FullRequestCaptureEnabled`; set this field to `false` if an
   override exists. The reviewed package default is also false. New code ignores
   a stale true value, but align the environment for safe rollback; do not remove
   unrelated settings. Verify exact field readback without dumping secrets.
3. Publish only the reviewed backend/test/document delta through the GitHub plugin
   with expected-head protection. Recheck branch/environment protections; freeze
   SHA/configuration before the existing Deploy family API and database workflow.
   Keep `database_bootstrapped=true`, `adopt_ef=false`; no new schema migration.
   Require catalog/checksum verification and explicit zero pending scripts.
4. Verify the deployed artifact/revision and all running instances. Compatibility
   locks protect old/new coexistence, but an old worker can still capture failures
   for its old jobs until it retires. Do not claim globally stopped capture from
   configuration readback or ARM success alone. Do not purge historical rows;
   retain the existing 7-day TTL and bounded cleanup/revocation paths.
5. Perform bounded serial health checks, then signed-in SQL-backed polling and
   one authorized device AI request. Verify safe timing/error metadata, no new
   diagnostic capture rows from new instances, independent-account progress,
   cancellation/late-result isolation and real two-device synchronization. Do not
   invent or delete real family records for testing. A rollback to the previous
   binary can re-enable legacy failed-output capture; reassess before rollback.

No app version or native contract change is required by this backend fix. Actual
production latency improvement and physical-device acceptance remain unverified.
Local final validation: API 946 + migrator 157 tests passed against disposable
SQL; no failures/skips, Release non-incremental build had zero warnings/errors,
test discovery and `npm run verify` passed. This is not a production receipt.

## 12 November 2026 — navigation and growth-history TestFlight 98

User requested TestFlight only after the bottom-tab swap. Include the previously
approved growth-history filtering. No backend deployment or App Review change is
authorized by this release. Operation: `work/ui-release-20261112/README.md`.

Fresh Apple read at04:46UTC: latest TestFlight0.2.11(97) VALID/IN_BETA_TESTING,
public0.2.10(96) READY_FOR_SALE, all review submissions COMPLETE. Candidate is
0.2.11(98), preserving public96 and existing internal Team(Expo)/Early Birds.
Apple app6809826484, bundle`com.littledays.babylog`, team`A9974KXQ4G`.
Existing Expo project`a5210f78-8729-46d4-82a4-7d1d40d30ac6`, owner`expo4chao`,
production environment: all five public API/auth/demo fields rechecked against
the current managed environment. No credentials or public metadata changed.

Freeze build97 tree`ba4f902e2e8e9cb2e9cec746cf23d41bf9d683b4` plus only App.tsx,
AppNavigation and the five reviewed UI test files. Stage iOS build97 for local
production autoIncrement98, retaining version/runtime0.2.11, OTA disabled, demo0
and support purchases enabled. The private index must not alter the working
index or include unrelated dirty/backend work. The548-file manifest must retain
every other baseline hash. Use existing EAS24.8.0 and Xcode26.5 locally, not an
EAS cloud/paid workflow; build with explicit production fields, dotenv disabled,
CI unset and a fresh Metro bundle. Before upload verify all3store-signed targets,
App Groups, native Watch/Widget tests, actual embedded configuration, prior
battery/sync/consent guards, new UI behavior, exact Hermes and dSYM correspondence.

Expected checks: frozen TypeScript/unit/control suite1374; AI browser80; isolated
navigation/layout6 and growth-filter8locale/theme/width scenarios. The previous
broad browser test timed out on its midnight check-in expectation; it changes
Date without advancing the app's minute-clock schedule. Do not report that broad
suite as passed. Neither paired iPhone is currently reachable, so physical
acceptance remains outstanding. After artifact acceptance, remove only this
operation's temporary certificate/keychain/profile copies, validate/upload with
Apple tooling, and independently verify COMPLETE/VALID/IN_BETA_TESTING plus the
two existing internal groups. A successful transfer alone is not availability.

**04:53UTC /15:53Melbourne — frozen checks passed, local archive started.**
Source tree`e71f6c8f2bdf35d84e7cbd32b1f83b74b68b78e1`, archive SHA256
`41237cd693bd1a028684ca0ed4ff2fdd95b5714a83e7edabeace61747b508a6f`.
All1374configured client checks passed in the frozen source. AI browser80,
navigation/layout6 and growth-filter8scenarios passed on synthetic offline data;
the navigation suite attempted zero external requests. The548-file source audit
checks every blob hash and all untouched predecessor hashes using a single Git
batch read (same checks as earlier per-file reads). Read-only production Expo
configuration and Apple preflight passed again before the local build. Upload,
Apple processing and device acceptance remain pending at this checkpoint.

**05:01UTC /16:01Melbourne — local build and artifact acceptance passed.**
IPA`artifacts/MyLittleDays-0.2.11-98.ipa` SHA256
`67cd5aa95ed04404efcc526e6987da8588417986ec9ebafc47a9fe87aaf57f69`.
Actual Xcode archive: `~/Library/Developer/Xcode/Archives/2026-11-12/MyLittleDays
2026-11-12 15.56.19.xcarchive`. Signed Phone/Watch/Widget all0.2.11(98), existing
App Store profiles/App Groups preserved,12locales, production API/auth IDs and
demo0 verified, OTAoff/runtime0.2.11. All548frozen/467packaged files matched the
reviewed source; native model tests35Watch+30Widget passed. Actual production JS
contains Records-before-Care and per-metric growth history; all prior consent,
collaboration, refresh, battery and Widget guard assertions passed. Exact Hermes
recompilation matches signed SHA256
`4510d29009902f5164417b8127f79de00cc93b35097b889ce1df2b1b324b3456`.
Matching3-target dSYMs retained as`MyLittleDays-0.2.11-98.dSYM.zip` with SHA256
`c513330df3c83b0a7d9b45f8f9a31d31ca89dea080bd0554a1731e316a6a7be2`.

Expo doctor still reports19/21, the same two warning categories as successful97:
legacy splash schema and newer recommended SDK patch versions; optional
expo-dev-client lookup warnings also match97. Dependencies/configuration were not
silently upgraded. Archive/export succeeded. Only this operation's3temporary
distribution-certificate copies were removed; its temporary keychain/profiles
are absent, managed credentials unchanged. Apple transfer/processing remain
pending at this checkpoint; no native-device acceptance is implied.

**05:06:12UTC /16:06:12Melbourne — Apple upload succeeded.** Apple validation
at05:03:31UTC returned no errors. After a fresh production/store readback,
altool26.40.1 uploaded17,433,278bytes successfully; delivery ID
`7a55e081-b764-4b1c-9cd6-34c3c8f68ab4`. Receipts are
`work/ui-release-20261112/apple-validation.json` and`apple-upload.json` and
match the inspected IPA SHA256. Temporary uploader key copies were removed by
the helper. Processing and internal availability are being checked separately;
do not upload again or replace this delivery merely because processing is pending.

**05:11:03UTC /16:11:03Melbourne — TestFlight98 available, verified.** Delivery
`7a55e081-b764-4b1c-9cd6-34c3c8f68ab4` is COMPLETE with no warnings/errors;
the same0.2.11(98) build is VALID, APP_STORE_ELIGIBLE and IN_BETA_TESTING. Existing
internal Team(Expo) and Early Birds memberships were already present and were
independently verified. Public0.2.10(96) remains READY_FOR_SALE, no active review
submission. Final acceptance is`work/ui-release-20261112/completion.json` with
fresh Apple readback, frozen-source and signed-artifact hashes, test receipts,
matching dSYMs and temporary-credential cleanup. No backend/SQL/configuration
deployment, OTA, GitHub publication, external beta review or App Store review was
performed. Physical installation/acceptance and the previously noted broad
browser midnight-test issue remain separate outstanding items; the scoped
navigation/growth regressions passed. Pending account-scoped backend locks and
metadata-only logging are not part of a TestFlight deployment.

## AI performance backend release — 12 November 2026

The owner authorized production deployment followed by App Store review of the
already processed iOS 0.2.11 (98). These are separate operations. Backend candidate
scope: account-scoped AI coordination, readonly polling projections, empty-queue
lock avoidance, removal of duplicate durable-job authorization, and metadata-only
diagnostics. Model calls retain authorization and no SQL lock spans provider I/O.
No migrations, family record semantics, authentication, tier or quota changes.

Manual deployment targets and guardrails:

1. Hosting tenant reticle.com.au / `7b7e6e31-a778-4334-aee2-e969fa27fd0e`,
   subscription `4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
   `my-little-days-pilot-rg`, App Service `little-days-api-522fpstfbtds2`,
   SQL server `little-days-sql-522fpstfbtds2` / database `little-days-family`.
   Recheck live targets; preserve current paid Basic SQL and keep the old free-only
   infrastructure gates paused. Do not run infrastructure apply for this release.
2. Azure Portal → App Service → Settings → Environment variables: inspect only
   `SleepAi__FullRequestCaptureEnabled`; align an existing override to `false`.
   New code always disables diagnostic body capture even if legacy configuration
   remains true. Preserve all unrelated app settings and secrets. Verify field
   readback, active deployment revision, and retirement of old workers. Old rows
   retain existing 7-day TTL/bounded cleanup; no production purge is authorized.
3. GitHub `github4me/my-little-days` → Settings → Environments: recheck actual
   protection/branch policy of `family-pilot` and `family-database`; preserve
   deployment/migration gates and the trusted `feature/family-invitations` branch.
   Publish only the reviewed frozen delta using the GitHub plugin and expected-head
   guard. Actions → Deploy family API and database → Run workflow on that branch,
   `database_bootstrapped=true`, `adopt_ef=false`. No legacy EF adoption.
4. Require complete CI including real disposable SQL tests, catalog and checksum
   verification with explicit zero pending scripts before/after no-op migration,
   and cleanup of only this run's exact runner-IP rule. Preserve operator rules.
   Verify artifact revision/settings, successful active OneDeploy, then bounded
   serial liveness/readiness/unauthenticated rejection. These alone do not prove
   authenticated SQL readiness or device AI/synchronization acceptance.
5. Apple App Store Connect app `6809826484` / `com.littledays.babylog`: after backend
   verification, create/select version 0.2.11 and processed build 98
   (`7a55e081-b764-4b1c-9cd6-34c3c8f68ab4`). Preserve published 0.2.10 (96), listing,
   screenshots, review contacts and AFTER_APPROVAL release policy. Update only
   release/review notes needed for this version, submit, then read back an actual
   review state. No paid build or replacement upload is necessary.

Preparation is not deployment or review submission. Local operation receipts in
`work/ai-perf-release-20261112/` record exact source, tests and subsequent outcomes.
Physical-device acceptance and production latency gains remain unverified until
demonstrated; do not substitute generic health or local tests for those checks.

**12 November, publication checkpoint:** backend source was published through
the GitHub plugin as `066e2fc06970962142c49525821e69aed3551197`, tree
`f05c9964583dcffcacc1a8ad2c9057a6e17a989d`, over expected parent `e267385`.
The frozen archive SHA256 is
`eacf6383c11e12a7f959b1d1446ef1663533002c830c526cf7c94aaf57018002`.
Fresh frozen-source Docker .NET 10.0.401 / SQL Server 2022 verification passed
946 API + 157 migrator tests, zero failures/skips; non-incremental Release build
had zero warnings/errors and test discovery succeeded. Only this operation's
disposable SQL container/network were removed; reports retained. No production
query, purge or appsetting write was made.

Push CI is run `43161565916`. Browser control repeatedly failed on Chrome
navigation/state retrieval, including after resetting the control session.
The GitHub connector can publish source/read CI but exposes no workflow-dispatch
operation; its fetch endpoint does not support environment-administration reads.
The owner was asked to reconnect Chrome's Codex extension. Until connection is
restored, current environment/target/configuration cannot be freshly checked and
the existing manual deployment has not been dispatched. Do not add an automatic
deployment trigger or bypass protection gates to work around the UI failure.

Apple readback at05:26UTC confirmed98 is VALID/APP_STORE_ELIGIBLE, public96 remains
READY_FOR_SALE, zero active reviews, twelve retained complete screenshots and
complete review contact details. Review preflight is saved under
`work/ui-review-20261112/`; its mutation steps require independent backend
deployment verification first. No version draft, review submission or replacement
upload was created at this checkpoint. Production deployment, runtime acceptance,
App Store review submission and physical-device verification remain outstanding.

**05:31:47UTC — cloud CI/artifact preflight complete, deployment still blocked:**
CI `43161565916` completed successfully for `066e2fc`; its API job again passed
946 API + 157 migrator tests, no failures/skips, with TypeScript/browser job also
successful. CI artifact `13918481504` ZIP SHA256
`d4b1243b79573cf4d155c5eac1c4002ca9aaac10f511348dd29f1318eacc9748`
contains the exact commit, account-scoped state methods, lightweight projections,
safe metadata event and no former failure-body SQL writer. Existing revocation,
family diagnostics and conditional scoped reads are present. Reviewed settings
SHA256 `4060e469e75b21856c38351f78ef250cb164e5f6f9731f550af304f41cb5bb5f`
matches the false capture default. Receipt:
`work/ai-perf-release-20261112/artifact-audit-13918481504.json`.
This is the push-CI package, not proof of Azure deployment. No live DbUp no-op,
Azure runtime/configuration verification, signed-in SQL or device acceptance was
performed. Do not create a `production-verified.json` receipt until actual
deployment evidence exists. The trusted branch remains at `066e2fc` for the
pending manual workflow; local completion notes have not advanced its head.

**05:49:53UTC — retry after Chrome restart still blocked:** a newly connected
Chrome session was detected, but fresh navigation and screenshot calls failed;
reading an existing Google tab also failed. No browser action reached GitHub or
Azure. GitHub connector readback independently confirmed trusted head `066e2fc`
and only successful push CI `43161565916`, with no deployment run for that SHA.
The available connector still exposes no workflow-dispatch operation. No Azure
settings, database records, deployment gates or Apple review state were changed.
The owner can initiate the existing workflow at
`https://github.com/github4me/my-little-days/actions/workflows/deploy-family-pilot.yml`
using **Run workflow**, branch `feature/family-invitations`,
`database_bootstrapped=true`, `adopt_ef=false`; expected release SHA is `066e2fc`.
Retain the target/protection checks above; initiation alone is not deployment
acceptance. Once a run exists, verify its migration/cleanup, immutable artifact
and production readiness before the prepared Apple submission. Do not create a
new automatic trigger, reuse an older revision's deploy job, or advance the
frozen branch as a workaround for browser control failure.

**06:16:11UTC /17:16:11Melbourne — owner-dispatched backend release verified:**
manual workflow `43165921848` on `feature/family-invitations` succeeded at
`066e2fc06970962142c49525821e69aed3551197`. The selected SHA and SQL bootstrap
guard passed; `adopt_ef=false`. TypeScript/browser verification passed and the
release again passed 946 API +157 migrator tests, zero failures/skips.

Migration job `131009320658` used the expected hosting tenant/subscription,
resource group, SQL server and `little-days-family`. Preflight/apply/postcheck
each reported zero pending scripts. Inspection of the frozen migrator confirms
these successful checks include journal SHA256 and actual schema-catalog
verification, not just a pending-script count. No new migration scripts ran.
This run's exact firewall rule `github-db-43165921848-1` was removed with absence
verification, and the additional recovery-cleanup step passed. No unrelated
operator rule or production family payload was removed by this verification.

Deployment job `131009684673` downloaded API artifact `13919499167`; its logged
SHA256 `4c3a4dfd61c07c462c0c8117c690fab49660de772c43d6fd6facab9fb78e64a7`
matches the independently downloaded/audited archive. Assembly SHA256
`5a2c02db7b485fc26c255b67cd83dc8216456825bc62665fa3fba91a3d21a287`
matches the earlier push-CI candidate. Exact revision, account-scoped locks,
state projections, metadata-only failure logging and retained authorization/
revocation/conditional-read markers passed; reviewed settings match. Marker
checks supplement, not replace, the passing behavioral tests.

Azure's response in the deployment log reported OneDeploy
`831baedd-1eaa-48ac-a4da-a8078d5eea78`, status4, complete=true, active=true,
finished06:13:50UTC for `little-days-api-522fpstfbtds2`. There were no package
build errors/warnings. Independent serial checks at06:14:56UTC returned
live200, ready200 and unauthenticated scoped401 with no-store/Bearer. These
checks are not signed-in SQL acceptance or independent proof of every worker's
revision. The production receipt is
`work/ai-perf-release-20261112/production-verified.json`.

The earlier manual run `43165822505` selected `master` and was rejected by the
trusted-branch validation. Its migration/deployment jobs were skipped; it did
not overwrite the successful release or change production through that workflow.
No automatic trigger or protection bypass was introduced.

Remaining evidence gaps: fresh Azure appsetting/protection/SKU readback, separate
Kudu/all-worker retirement readback, authenticated runtime AI/family operations,
two-phone/native acceptance and measured latency improvement. The published
capture option getter always returns false even if a legacy override remains;
old rows retain existing seven-day cleanup and no purge was performed here.
This turn only checked the owner's deployment and recorded local evidence;
it made no new Azure/GitHub/Apple external writes. Apple0.2.11(98) review is still
outstanding, and no claim of review submission or phone acceptance is made.

**06:23:15UTC /17:23:15Melbourne — Apple0.2.11(98) submitted, waiting for review:**
after explicit owner authorization and the independently verified backend release,
fresh Apple preflight confirmed latest build98 VALID/APP_STORE_ELIGIBLE, exact
frozen signed artifact/configuration and no competing active submission. Existing
production0.2.10(96), twelve complete screenshots, store listing/contact fields
and `AFTER_APPROVAL` release policy were preserved. Existing approved purchases
were not resubmitted; no new binary upload, cloud build or credentials were needed.

App Store Connect app `6809826484` → iOS version0.2.11 was created as
`8501a67d-19a7-4be1-a896-10397bb192af`; its retained en-AU localization received
only the prepared What's New text, and review notes were updated to describe
this release and deployed diagnostic changes accurately. Build
`7a55e081-b764-4b1c-9cd6-34c3c8f68ab4` was selected. Review submission
`e7fb9fdb-78ff-4a18-a3c8-727ed1b79475` contains only this version. Apple accepted
`submitted=true` at06:23:03.878UTC; subsequent GET readback confirmed both version
and submission **WAITING_FOR_REVIEW**, not merely READY_FOR_REVIEW.

The existing guarded API operator used the existing submission key only in
memory, with no private contact/key data printed. Receipt:
`work/ui-review-20261112/completion.json`; detailed record:
`docs/APPLE-REVIEW-0.2.11-98-2026-11-12.md`. Do not duplicate this submission.
Automatic release after approval remains the prior policy. Apple approval,
public availability of0.2.11 and native/two-phone acceptance are still separate
outstanding outcomes. No recurring monitor or additional Azure/GitHub change
was made during this Apple submission.

## Read-only production timing log retrieval — 16 November 2026

Use the hosting directory `reticle.com.au`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group `my-little-days-pilot-rg`,
App Service `little-days-api-522fpstfbtds2`. In the signed-in portal, Monitoring →
Log stream → Runtime shows an instance and a selectable lookback (up to 90 minutes
on this check). A connecting spinner is not timing evidence.

For the retained sample, use the same signed-in browser and the app's SCM host
`little-days-api-522fpstfbtds2.scm.azurewebsites.net`. The documented read-only path
`/api/logs/docker` lists file dates/sizes, and `/api/logs/docker/zip` downloads
the available container logs ([Microsoft instructions](https://learn.microsoft.com/en-us/azure/app-service/configure-custom-container#access-diagnostic-logs)).
Keep the temporary archive private. Check ZIP integrity, read only the app's
`*_default_docker.log` entries, and aggregate the fixed `Family sync`, `SleepAiTiming`
and safe failure templates. Exclude SCM/platform logs, do not extract payloads or
publish correlations, and delete only the temporary download after verification.
This read returned two application files (14 and 15 Nov UTC). See the
[sample windows and results](PRODUCTION-PERFORMANCE-2026-11-16.md); no retention or
logging setting needs changing for this procedure.

## 16 November 2026 — account sync optimisation, iOS TestFlight 99

Target My Little Days, Apple app `6809826484`, bundle `com.littledays.babylog`, team
`A9974KXQ4G`. Both the Australian and US public listings returned 0.2.11. Use
0.2.12 (99) for this TestFlight release. Production API deployment is independent.
The frozen mobile source is tree `cb1197f645d41d2f65d553cbad38914e277d0896`.
It carries the six account-sync source/test files over build 98, plus version
metadata. The signing workflow and receipts are in `work/account-sync-testflight-20261116/`.

If App Store Connect returns `403 FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED`,
the Account Holder should sign in to [Apple Developer Account](https://developer.apple.com/account/)
for this team and review the agreement banner. Also check **Business → Agreements**
in [App Store Connect](https://appstoreconnect.apple.com/business) for a pending
agreement. Apple does not name the document in this API error. Existing signing
credentials suffice for a local archive while the account status propagates.
Verify access by reading this app, its latest builds and the published version
through App Store Connect before upload. After transfer, verify the delivery,
processed build and the existing internal beta groups separately.

For a local archive during an Apple account-access interruption, use the three
existing **App Store** profiles in the Expo project `@expo4chao/little-days`.
In the temporary release checkout, set **build → production → credentialsSource**
to `local`. The operation script `managed-local.cjs` reads the existing signing
material from Expo, checks each profile against the previous signed IPA and
matches its certificate, team, bundle ID, expiry and distribution entitlements.
It stages the certificate and profiles outside the project, excludes the temporary
credentials manifest from the EAS archive and removes these copies after the
local build. Verify the three signatures and the production configuration in
the exported IPA. For an independent Apple delivery check, use Xcode’s
`altool --build-status --delivery-id` with the UUID from an actual upload receipt.

The 0.2.12 (99) archive completed at 03:17 UTC on 16 Nov. The IPA SHA-256 is
`5b903efbcf289b3409365dbf075b60db3f1fb4830ca229dc85a2b1801fc2522f`.
The exact source passed type checking and 1,379 mobile tests, plus 35 Watch
and 30 widget model tests during the native build. Inspection verified the app,
Watch and widget signatures, matching dSYMs, production settings and the
account-sync change in the signed Hermes bundle. The temporary signing copies
and keychain were removed.

At 03:20 UTC Apple rejected the upload before issuing a delivery UUID. Both
the version-specific validation and the upload with Apple ID `6809826484`
returned `403 FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED`, directing
the Account Holder to **Business**. The upload request ID was
`5DSUHWXSQ2HEG5SCGSZ5A6CYBM`. This occurred after the Account Holder reported
that Apple showed the agreement as accepted. To resume, check access for this
team, confirm build 99 is available, then validate and upload the retained IPA.

On resuming, the signed-in **My Little Days** Apps page named the updated
**Apple Developer Program License Agreement**. On **Apple Developer → Account**
for team `A9974KXQ4G`, the original history entry showed 14 October 2026.
The review dialog displayed the revision dated 29 October. After the Account
Holder's action, reloading the account showed that revision in **Agreements**
with an acceptance date of 16 November 2026. The agreement history and the
submission API can update at different times. Retry the signed release after
the app and build queries succeed.

**Completed 16 November.** At 03:42 UTC App Store Connect confirmed build 98
was the latest and build 99 was available. Apple validated the retained IPA at
03:44 and accepted the upload at 03:46, delivery ID
`8c04079d-5a0d-4f25-afdb-21e3e95b2957`. At 03:55 the delivery was
`COMPLETE` with zero errors or warnings. The 0.2.12 (99) build was `VALID`
and `IN_BETA_TESTING` for **Team (Expo)** and **Early Birds**. App Store
Connect still listed 0.2.11 (98) as the public release. The final checks are
in `internal-testflight.json` and `apple-status-1794801351545.json` in the
operation directory.

### App Review submission for 0.2.12 (99)

On 16 November 2026 at 04:30:19 UTC (3:30 p.m. Melbourne), Apple accepted
submission `ad260deb-8fc9-4e43-bdf6-814538a84759` for My Little Days
(`6809826484`). Its sole item is iOS version
`3e279a6b-2a4b-41c6-8bef-4f14a394391e`, linked to the verified TestFlight
build `8c04079d-5a0d-4f25-afdb-21e3e95b2957`. A fresh read at 04:30:46 UTC
confirmed both the version and submission were `WAITING_FOR_REVIEW`.

The en-AU release notes describe fewer account checks when reopening the app
and immediate invitation checks on opening Family sharing. App Store Connect
retained the public listing, all twelve screenshots, the review contact and
the existing `AFTER_APPROVAL` release setting. To check progress, open
**App Store Connect → My Little Days → App Review** and select this submission.
The submission receipt and the submitted notes are in
`work/account-sync-review-20261116/`.

## 18 November 2026 — transient sign-in recovery, TestFlight 100

Release target is My Little Days, Apple app `6809826484`, bundle
`com.littledays.babylog`, team `A9974KXQ4G`. At 10:02 UTC, App Store Connect
confirmed public version 0.2.12 (99), build 99 as the latest upload, and build
100 available. The candidate is 0.2.13 (100).

The frozen source tree is `dc04047998c5de29b85e508ba5487cbbc66df75e`, based on
build 99's tree `cb1197f645d41d2f65d553cbad38914e277d0896`. Its changes are
`src/family/auth.native.ts`, the corresponding regression tests, and the three
version metadata files. OAuth `temporarily_unavailable` and `server_error`
responses enter the existing connection retry flow. Late refresh errors are
checked against the session generation before classifying credential failures.
Previously persisted reauthentication barriers require one successful sign-in.

The operation directory is `work/auth-refresh-testflight-20261118/`. The exact
source passed type checking and all 1,387 mobile tests at 10:04 UTC. Source
archive SHA-256 is
`5fcb81e56e4f75fdd9008a276a0c6be7573bad16e7dac5c6073a084f33f1fe3e`.

Use the existing local App Store archive procedure described for build 99.
Resolve Expo project `@expo4chao/little-days`, environment **production**, and
verify all five public API/Entra settings through `credentials()` before the
archive. The temporary source uses `build.production.credentialsSource=local`,
and the existing three App Store profiles are checked before use. Its staged
build number 99 increments locally to 100. Check runtime 0.2.13, disabled OTA,
the phone/Watch/widget signatures, the embedded authentication fix and matching
symbols in the exported IPA. Remove the operation's temporary signing copies.

Validate and upload with Apple's tooling. Verify delivery completion and
`VALID` processing, then confirm build 100 is available to **Team (Expo)** and
**Early Birds** under **App Store Connect → My Little Days → TestFlight**.
Enter the sign-in recovery testing notes in **en-AU** and **zh-Hans**. Record
the resulting delivery, processing and group receipts here after completion.

The local archive completed at 10:12 UTC. Its IPA SHA-256 is
`08aee575e653f9c3c13e1470a2095d44a71ea771f5fa4163b72e4198318e6d71`.
All 35 Watch and 30 widget model tests passed. Inspection verified the three
signatures, production configuration, disabled OTA, the authentication recovery
module in the signed Hermes bundle, and matching dSYMs. Temporary signing
copies and the build keychain were removed.

Apple validation succeeded at 10:15 UTC and upload succeeded at 10:17:37 UTC,
delivery `5562706d-4434-461e-9ccf-82a4fc78a854`. Both returned zero errors and
warning 90725. Apple reports that the current iOS 26.5 SDK must be replaced
with iOS 27 SDK or later for uploads from April 2027. The 10:17:54 readback
showed this delivery as `PROCESSING`; TestFlight availability awaits processing.

**Completed 18 November.** At 10:20:42 UTC the delivery was `COMPLETE` and
the build was `VALID`. At 10:22:52 UTC, readback confirmed 0.2.13 (100) was
`IN_BETA_TESTING` for the existing **Team (Expo)** and **Early Birds** groups.
Both en-AU and zh-Hans testing notes were saved and read back. One App Store
Connect request timed out while checking group distribution; the retry read
current membership before adding any missing relationship and then verified
both groups. Receipts are `apple-upload.json`, `apple-status-*.json`,
`beta-notes-*.json`, and `internal-testflight.json` in the operation directory.
Physical-device acceptance of the repaired transient sign-in recovery remains
pending.

## 18 November 2026 — Lock Screen sleep control, TestFlight 101

Target: My Little Days, Apple app `6809826484`, team `A9974KXQ4G`, bundle
`com.littledays.babylog`; Expo project `@expo4chao/little-days`, environment
**production**. Candidate 0.2.14 (101) adds the approved closed-eye/Zzz and
smiling-baby sleep control to the existing widget extension. No Azure schema,
backend, App Group entitlement or public App Store submission changes are needed.
The previously distributed sign-in recovery patch remains in the baseline.

Initial source tree `72d0fa4f68e51e3032028613518da9022daaba72` passed 1,387
mobile checks but was superseded before archiving/upload: native visual inspection
showed filled-in symbol strokes. The final symbols use actual outlined paths.
Keep this initial source/verification evidence separate from the final candidate.
Final build operation: `work/lockscreen-sleep-final-testflight-20261118/`.
The intermediate v2 tree was also superseded before archive: the control-only
intent is hidden from the Shortcuts catalog to avoid exposing its internal
state parameter. Both superseded trees remain as verification evidence only.
Native model, visual and device-attempt evidence:
`work/lockscreen-sleep-testflight-20261118/`.

Follow the existing local signed-archive and Apple direct-upload procedure.
Recheck resolved production API/Entra settings, OTA disabled, runtime, phone/
Watch/widget signatures, new widget sources, compiled symbol catalog and native
App Intents metadata in the actual IPA. Verify Apple processing and both existing
internal groups (**Team (Expo)**, **Early Birds**) separately from upload success.
Publish bilingual What to Test instructions. Never substitute the synthetic
preview app for the TestFlight binary or use its fixtures in the real App Group.

Device setup after updating: open My Little Days once and allow its saved
records to appear; long-press the Lock Screen → Customize → Lock Screen →
replace a bottom control → select **My Little Days → Sleep recording / 睡眠记录**.
Expected: closed-eye/Zzz starts a local sleep record; smiling baby ends it;
opening My Little Days imports the original timestamps and syncs with the family.
A sync marker indicates pending local work. Verify true locked execution,
repeated presses, reopening after process termination, and a second family
member's receipt with intentional real records. Automated tests used synthetic
data only. The connected iPhone was locked at the initial native launch attempt,
so these physical acceptance checks remain pending.

Final frozen source tree: `475cd37b254bc399940de18cd1942087a7e54acf`, based on
TestFlight100 tree `dc04047998c5de29b85e508ba5487cbbc66df75e`. All 557 source
files are pinned; only the reviewed native control/widget files, plugin/tests,
localizations, symbol assets and version metadata differ. Source archive
`artifacts/MyLittleDays-0.2.14-101-source-final.tgz` has SHA-256
`b88a5b40e2c816dbf4f8c81df652a1177f517348e3fdda866c6ca79e4d92a84d`.
The final frozen mobile verification passes all 1,387 checks. The release is
being archived locally; upload/processing/group availability remain separate
pending steps until recorded below.

Archive/export completed at 11:01:58 UTC. The store-signed IPA SHA-256 is
`caaae0b44f142ea7512441ee54059b4f831619b73ead2baf9690c60441010997`.
The actual package has matching 0.2.14 (101) phone/Watch/widget identities,
production settings and disabled OTA. Both outlined symbol assets and
`SetBabySleepingIntent` metadata are present in the signed widget extension.
Generated native sources match the frozen input. The signed Hermes bundle,
retained account/sync safeguards and matching native dSYMs were verified.
Post-install native tests pass 35 Watch and 41 widget/queue cases. Temporary
signing copies and build keychain were removed; managed credentials were not
changed. Physical locked-control acceptance remains pending.

Apple validation succeeded at 11:06:13 UTC with zero errors and the previously
known warning 90725: uploads from April 2027 need iOS27 SDK/Xcode27 or later.
The current iOS26.5 SDK is accepted for this upload. Upload was then initiated;
its delivery and tester availability must be verified separately.

Upload succeeded at 11:10:11 UTC with delivery UUID
`3a869610-581c-4a01-8a82-516afba2670d`, zero errors and the same SDK warning.
The uploaded SHA-256 matches the inspected IPA above. Apple still reported
`PROCESSING` at 11:13:01 UTC; no duplicate upload was attempted. The public
App Store version remained 0.2.12 (99), `READY_FOR_SALE`.

Apple processing completed by 11:14:09 UTC. Final verification at 11:14:32 UTC
confirmed 0.2.14 (101), build UUID matching the delivery above, `VALID` and
`IN_BETA_TESTING` in both **Team (Expo)** and **Early Birds**. The existing group
assignments were already present; no new tester groups were created. Chinese
(`zh-Hans`) and English (`en-AU`) What to Test notes were written and reread,
including setup, pending-local status and app-open family synchronization.
Receipts: `apple-upload.json`, `apple-status-1795000449546.json`,
`beta-notes-*.json` and `internal-testflight.json` in the final operation directory.
This completes TestFlight delivery only; no App Review submission or backend
deployment was performed. Public 0.2.12 (99) remains unchanged. Actual locked
control execution and subsequent family receipt on physical devices remain
acceptance gaps; installing the isolated native preview host does not close them.

## 18 November 2026 — Control symbol correction, TestFlight 102

User authorized TestFlight delivery of the local icon correction. Target remains
My Little Days / Apple app `6809826484` / team `A9974KXQ4G`, Expo
`@expo4chao/little-days`, production configuration, store distribution with OTA
disabled. Version 0.2.14 (102) is based on the exact build-101 source tree above.
Frozen tree: `7a2d9db84c036b99aa5e1086093bcf9f53c024f9`. Only the two symbol
assets, control rendering modifiers, asset regression test and build metadata
differ. No backend deployment or App Review submission is part of this operation.

The compiled native symbol probe reproduced missing small/large assets before
the correction and loads all 54 baby symbol scale/weight combinations afterward.
Larger cap-height-relative artwork and template/monochrome rendering are included.
Actual Lock Screen system hosting remains an acceptance gap. Evidence is in
`work/lockscreen-icon-fix-20261118/`; release receipts are in
`work/lockscreen-icon-testflight-20261118/`.

At 12:26:20 UTC, Apple showed build 101 as latest, build 102 absent and public
0.2.12 (99) unchanged. Use the existing local signed archive, IPA inspection,
matching dSYM, temporary-signing cleanup and direct Apple validation/upload
procedure. Require Small/Medium/Large and Ultralight/Regular/Black vector masters
for both icons in the actual signed asset catalog, then confirm `VALID` and
both existing internal groups. Publish bilingual What to Test notes. Update and
open the app once; if a cached icon persists, remove/re-add Sleep recording in
Lock Screen customization. Verify both off/on icons on an actual locked phone.

Frozen source archive SHA-256:
`f7eeacf21b47a0616791986a2c1801ca483a84d430fc89d8ff872e2ff5a16999`.
All 1,388 mobile checks passed at 12:27:59 UTC. Local archive/export completed
at 12:34:59 UTC; native post-install checks passed 35 Watch and 41 widget cases.
IPA `artifacts/MyLittleDays-0.2.14-102.ipa` SHA-256:
`2b18950a02af5d90fd71e153f0a19e098e73834822171b0da079ec7e42e926a2`.
Package inspection confirmed phone/Watch/widget 0.2.14 (102), store signatures,
production identifiers/configuration, disabled OTA, frozen source preservation,
signed Hermes equivalence and matching dSYM UUIDs. Signed Assets.car contains
all 18 symbol masters (2 icons × 3 sizes × 3 weights); App Intent metadata and
template/monochrome modifiers are present. Temporary signing copies/keychain
were removed without changing managed credentials. Apple transfer is pending.

Apple validation succeeded at 12:37:20 UTC with zero errors and nonblocking
warning 90725 (iOS27 SDK becomes required in April 2027). Direct Apple upload
started after validation; delivery, processing and internal availability are
separate checkpoints and must be recorded below before claiming distribution.

Completed: upload succeeded at 12:39:30 UTC, delivery/build UUID
`77525530-e719-4dbd-be81-09ddfb658149`. At 12:42:53 UTC, readback confirmed
0.2.14 (102) as `VALID` / `IN_BETA_TESTING` in **Team (Expo)** and **Early Birds**.
Chinese (`zh-Hans`) and English (`en-AU`) testing notes were saved and reread.
The public 0.2.12 (99) release remains unchanged. Receipts: `apple-upload.json`,
`apple-status-*.json`, `beta-notes-*.json`, `internal-testflight.json` in the
build-102 operation directory. Actual selected/unselected Lock Screen rendering
on the user's physical phone remains to be confirmed after installation.

## 18–19 November 2026 — Larger control icons, TestFlight 103

User authorized TestFlight delivery after reviewing the enlarged baby icons.
Target: My Little Days, Apple app `6809826484`, team `A9974KXQ4G`, Expo project
`@expo4chao/little-days`, production configuration and store distribution.
Version 0.2.14 (103) is frozen at tree
`200eef73b2136e4e7058c4ac416e407a62abc178`, based on build-102 tree
`7a2d9db84c036b99aa5e1086093bcf9f53c024f9`. Only the two baby symbol assets and
build metadata differ. No backend, authentication, synchronization or intent
logic changes; no public App Review submission is part of this operation.

The native comparison measures about 40–43% larger symbols with thicker outlines.
All 54 new symbol scale/weight loads passed, with previous icons and the system
camera as references. Physical preview installation succeeded, but launch was
denied after the phone locked; rendering evidence used the existing simulator.
Actual Lock Screen appearance remains an acceptance gap. Visual evidence:
`work/lockscreen-icon-size-20261118/`. Release operation:
`work/lockscreen-large-icon-testflight-20261119/` (local execution crosses midnight).

At 12:58:22 UTC on 18 November, Apple showed build 102 latest, build 103 absent
and public 0.2.12 (99) unchanged. Follow the existing local signed archive,
frozen-source/IPA/dSYM checks, temporary-signing cleanup, direct Apple validation
and upload procedure. Verify all 18 signed symbol masters and `VALID` /
`IN_BETA_TESTING` in Team (Expo) and Early Birds; save/read back bilingual notes.
After updating, open the app once and inspect both Sleep recording states on the
Lock Screen. Remove/re-add the control only if its previous icon remains cached.

Source archive SHA-256:
`bbc0dd231c2b83ce694964c50348dfc8f2212aa39f0c400806294a5ec5e42f11`.
All 1,388 mobile checks passed at 13:00:02 UTC. Local archive/export completed
at 13:07:47 UTC (00:07 AEDT on 19 November). Native post-install tests passed
35 Watch and 41 widget cases. IPA `artifacts/MyLittleDays-0.2.14-103.ipa`
SHA-256: `b9e749a8b825a0282e91fb6cc916380ad6478b06b9579d845537cabe63773dde`.
Actual phone/Watch/widget identities, 0.2.14 (103), signatures, production
configuration, disabled OTA, frozen input preservation, signed Hermes and dSYM
UUIDs were verified. All 18 symbol masters are present in signed Assets.car.
Temporary signing copies/keychain were removed; managed credentials unchanged.
Apple transfer and tester availability remain pending until recorded below.

Apple validation passed at 13:10:47 UTC and upload succeeded at 13:13:26 UTC,
delivery UUID `018ef1f8-41b8-4694-b2f1-3b7699acbd33`, matching the inspected IPA
SHA-256. Both returned zero errors and the same nonblocking 90725 warning about
the April 2027 iOS27 SDK requirement. Upload completion is not processing or
tester availability; those checkpoints are recorded separately below.

Completed at 13:16:55 UTC on 18 November (00:16 AEDT on 19 November):
Apple delivery `COMPLETE`; 0.2.14 (103), build
`018ef1f8-41b8-4694-b2f1-3b7699acbd33`, verified `VALID` /
`IN_BETA_TESTING` in **Team (Expo)** and **Early Birds**. Both en-AU and
zh-Hans What to Test notes were saved and reread. Public 0.2.12 (99) remains
unchanged. Completion receipts: `apple-upload.json`, `apple-status-*.json`,
`beta-notes-*.json`, `internal-testflight.json` in the build-103 operation folder.
The larger artwork is distributed; actual build-103 Lock Screen visual
acceptance on the user's phone is still outstanding.

### 19 November 2026 — local Lock Screen icon alignment follow-up (not released)

- Reporting iPhone `B99FF739-4927-5B64-B9FF-DE57FDA481FE` was read-only verified
  on 0.2.14 (103). It remained passcode-locked during testing.
- Local icon-only correction selects `BabyAwakeCentered` / `BabySleepingCentered`;
  template-v3 margins, cap-band centering, Zzz inside the forehead, and 44→36
  cap-height reference. No backend, cloud settings, credentials or account data
  changed. TestFlight remains 103; no new App Review submission.
- An isolated simulator host `com.littledays.widgetlayoutpreview` with a no-op
  control extension exercised the real Controls gallery. Evidence:
  `work/lockscreen-control-alignment-20261119/system-gallery.png` and
  `control-ui-7.xcresult`. Native widget type checking passed; final physical
  locked-screen acceptance remains pending. No real sleep records were changed.

### 19 November 2026 — TestFlight 0.2.14 (104), centered baby controls

User authorized TestFlight distribution. Frozen source tree `aa6d3f7014bedd1cebfac5e1bd562f60871f5161`
from build-103 tree `200eef73b2136e4e7058c4ac416e407a62abc178`; only control image
references, two new symbol sets, generator, associated asset-copy checks and
build metadata differ. Source archive SHA-256 `1c56716628b0f3c18e4015257a019851d990189abd9fc7db37bd46d111298b06`.
Operation evidence: `work/lockscreen-centered-testflight-20261119/`.
Live Apple preflight found 103 latest, 104 absent, and public 0.2.12 (99) unchanged.
Local verification/build/upload/processing remain separate checkpoints below.

Local verification passed: 1,388 mobile checks, 35 Watch and 41 Widget model
tests. Signed IPA SHA-256 `9355a9d93ac43047bb340596aabea7d6c1e21b9e70336469134691b01381d767`.
Phone/Watch/widget all resolve to 0.2.14 (104), expected production identity,
App Groups and disabled OTA. Signed Hermes matches the reviewed source. The
new 18 symbol masters retain template v3 and identical sleep/wake baselines;
App Intent metadata is unchanged from 103. dSYM UUIDs match all executables.
Temporary signing copies and keychain were removed; managed credentials unchanged.
Apple validation/upload/processing still pending at this checkpoint.

Apple validation succeeded at 18:01:54 UTC and upload succeeded at 18:03:42 UTC
on 18 November (05:03 AEDT, 19 November), delivery
`99f6e4a4-7a11-4a96-9dd3-646e841d2265`. IPA hash matches the inspected artifact.
Both returned zero errors and nonblocking warning 90725 (iOS27 SDK required
starting April 2027). Processing and group availability are not yet established
by the upload receipt; final checkpoint follows.

Completed: readback at **2026-11-18 18:08:15 UTC / 19 November 05:08 AEDT**
confirms delivery COMPLETE, 0.2.14 (104), build
`99f6e4a4-7a11-4a96-9dd3-646e841d2265`, VALID / IN_BETA_TESTING in both
**Team (Expo)** and **Early Birds**. English/Australian and Simplified Chinese
What to Test notes were saved and reread. Public 0.2.12 (99) remains unchanged;
no App Review or backend deployment was requested or performed. Final receipt:
`work/lockscreen-centered-testflight-20261119/internal-testflight.json`.
The corrected artwork is distributed. System Controls gallery rendering was
verified locally; actual build-104 physical Lock Screen acceptance remains
pending after the user's TestFlight update.

### 19 November 2026 — App Review submission, 0.2.14 (104)

User explicitly requested Apple review before starting multi-child work. Live
preflight confirmed public 0.2.12 (99), no active review submission and latest
104 APP_STORE_ELIGIBLE / VALID. Revalidated the frozen source, signed IPA hash,
production configuration, tests, matching symbols and TestFlight receipts; no
new binary or cloud build was required.

Created iOS version `90b7e22f-f913-4b33-9f47-c21f8433e9ea`, linked existing build
`99f6e4a4-7a11-4a96-9dd3-646e841d2265`, and retained all twelve complete screenshots,
public listing fields and review contact. en-AU release notes describe Lock Screen
sleep controls, centered/larger baby icons and transient sign-in recovery.
Reviewer instructions distinguish on-device saving from later family sync and
explain adding the control on iOS18+. Existing AFTER_APPROVAL release setting
is retained. No multi-child implementation is included.

Apple accepted submission `bcdf1c63-b705-4e3e-a81f-a06590eda740` at
**2026-11-18 19:33:10 UTC / 19 November 06:33 AEDT**. Readback at 19:33:15 UTC
confirmed both submission and version **WAITING_FOR_REVIEW**, with exactly one
iOS version item and build104 linked. This is submission, not review approval
or public availability. Physical build104 Lock Screen acceptance remains pending.

To inspect: App Store Connect → My Little Days (`6809826484`) → App Review →
0.2.14. Source, review notes, preflight/screenshot baseline and immutable mutation/
readback receipts are in `work/lockscreen-review104-20261119/`. Public 0.2.12 (99)
remained available at submission. No backend deployment was needed.

## Multi-child planned rollout 2026-11-19

**Planning only — no multi-child code, migration, cloud setting or Apple build was
changed in this task.** See [the implementation plan](MULTI-CHILD-PLAN.md), including
the legacy-child storage adapter, per-child operation scopes, native acceptance
matrix and rollback boundary. The user requested planning after build104 review
submission; that submission is not a multi-child release.

The following manual steps are proposed for the future implementation. Proposed
configuration fields below do not exist as a verified deployment contract yet;
implement, test and reconcile their names before setting them.

1. **Verify the actual target before rollout.** Existing recorded hosting target:
   Azure Portal → `reticle.com.au` tenant
   `7b7e6e31-a778-4334-aee2-e969fa27fd0e` → subscription
   `4768a858-f23f-4a39-bb64-eabc9c142627` → resource group
   `my-little-days-pilot-rg` → API `little-days-api-522fpstfbtds2`; SQL server
   `little-days-sql-522fpstfbtds2`, database `little-days-family`.
   These are recorded identifiers, not live verification in this planning task.
   Check environment/slot, ownership, deployed SHA, SQL tier and actual GitHub
   environment protections. The resource group's name does not make its data
   disposable. Preserve paused infrastructure gates and unrelated settings.
2. **Database then compatible API.** Use the current approved database/API
   deployment route with a frozen release SHA. Add immutable DbUp scripts for
   the child catalog, scoped records and operation metadata. Expected result:
   original children keep their stable mappings, legacy records/receipts remain
   intact, catalog/index/constraint verification succeeds and zero scripts remain
   pending. Verify signed-in SQL-backed reads/writes with isolated fixtures and
   both legacy and new API contracts; a generic health response is insufficient.
   Ensure every serving API instance is compatible before enabling creation.
3. **Open creation separately from data access.** Proposed location: App Service
   → Settings → Environment variables → App settings;
   proposed .NET setting `FamilyChildren__AllowAdditionalChildren=false` initially.
   Proposed capability fields: `multiChildSchemaVersion`, `canAddChild`, and
   `maxChildren`. Confirm implemented names and scope at release freeze. Set the
   creation flag to `true` only after compatibility/native acceptance. Read back
   the value and fresh capabilities; old clients still target the original
   child. Disabling creation must not disable reading or syncing existing
   additional children. Do not set a second parallel flag with conflicting scope.
4. **Native release.** In Expo project `expo4chao/little-days`, read the resolved
   production environment: `EXPO_PUBLIC_FAMILY_API_URL`,
   `EXPO_PUBLIC_ENTRA_TENANT_ID`, `EXPO_PUBLIC_ENTRA_CLIENT_ID`,
   `EXPO_PUBLIC_ENTRA_API_SCOPE`, `EXPO_PUBLIC_FAMILY_UI_DEMO=0`, runtime and OTA
   settings. Preserve intended production values. Build/sign locally and upload
   through Apple tooling; no paid EAS cloud build is authorized by this plan.
   In App Store Connect → My Little Days (`6809826484`, team `A9974KXQ4G`) →
   TestFlight, verify build processing and group availability separately from
   physical iPhone/Watch acceptance. Submit review only under the eventual release
   request, with the actual tested scope.
5. **Recovery.** Before opening creation, record the minimum compatible backend
   version and deployment artifact. If issues appear, close additional-child
   creation and retain a backend capable of serving all existing children.
   Do not roll back to a binary that ignores child storage, reassign the legacy
   child, drop tables or purge durable operation receipts. Verify queued writes,
   permissions and existing child visibility after any recovery action.

### Backend compatibility check on 19 November 2026

Verified existing [deployment run 43165921848](https://github.com/github4me/my-little-days/actions/runs/43165921848)
and its Azure and DbUp job logs. The last deployment verified from these records
is `066e2fc06970962142c49525821e69aed3551197`, with active OneDeploy
`831baedd-1eaa-48ac-a4da-a8078d5eea78` at deployment and zero pending DbUp
scripts at that time. Fresh production probes returned 200 from both health
endpoints and the expected 401 Bearer responses from session, account, family
V1/V2 snapshots, sleep/feed snapshot and AI job capabilities. The SCM read needed
an authenticated session and Chrome automation timed out. Current per-instance
SHA and authenticated production reads and writes were therefore unverified.

A fresh run of the frozen `066e2fc` API against disposable Docker SQL passed 63
tests with zero failures/skips. Coverage included V1 feed submission and retry,
V1/V2 conditional snapshots, grant reauthorization, record collaboration, and
durable AI jobs. The local-only multi-child implementation has no backend routes,
DbUp scripts or release dependency. Keep the deployed package as the compatibility
baseline. The working tree has unrelated AI and diagnostics differences from
that package, so it is not a frozen multi-child backend candidate.

### Multi-child backend implementation on 19 November 2026

The family backend candidate is the existing production revision `066e2fc`
plus the child-scoped API and DbUp `0015_FamilyChildren.sql`. The isolated
worktree is `work/family-children-backend-066e2fc`. Deploy the additive SQL
script before replacing the API, confirm catalog validation and zero pending
scripts, then verify the serving package and signed-in V1/V2 and V3 reads on an
isolated fixture. The script changes no existing table or row. The original
profile, records and idempotency receipts stay in their original tables.

Azure App Service → Settings → Environment variables → App settings uses
`FamilyChildren__AllowAdditionalChildren=false` for the initial rollout. This
defaults to false even if the setting is absent. `FamilyChildren__MaxChildren`
defaults to 5 (range 2–10, including original and archived children). After
deployment, authenticated `GET /v3/capabilities` should report
`multiChildSchemaVersion: 1` and `canAddChild: false`. Test the legacy endpoint
response shapes and child directory before raising the gate. Enabling creation
requires all serving instances and account/family cleanup workers to be on a
child-compatible backend. If creation is later disabled, keep serving existing
children and their pending writes.

Isolated Docker SQL verification passed 954 API and 159 migrator tests with
zero failures or skips. The previous `066e2fc` runtime also passed 37 focused
HTTP, full history, sleep/feed and deletion tests with 0015 applied in its
disposable test fixture. The migration suite verifies a 14-to-15 upgrade,
unchanged legacy rowversion/tombstone fingerprints, old writes after upgrade,
trusted composite child keys and a verified no-op replay. Logs and frozen
source hashes are under `work/family-children-backend-verification/`.
The original workspace's pre-existing AI source drift caused 13 AI failures
in its separate run. It is excluded from the isolated candidate. This task
did not deploy or change production settings.

### Multi-child backend release checkpoint

The reviewed 15-file backend delta was published on the trusted release
branch as `055c8692c34e44d8ab9f256712a8dc51d57e1823` over
`066e2fc06970962142c49525821e69aed3551197`. The remote branch and Git tree
`cba29c45d9abe490597249e8fbc8074f85972ce1` were verified. Source and branch
receipts are under `work/family-children-prod-release/`.
[Push CI 44404043240](https://github.com/github4me/my-little-days/actions/runs/44404043240)
is separate from the manual production workflow. Its first attempt passed all
1,113 API and SQL tests. The isolated family demo browser test failed while
editing a milk amount (`135` expected, `1` received). The release commit changes
only `server/` files. The isolated preview passed all nine browser scenarios
locally at that revision. Both jobs in CI attempt 2 were verified successful.
The manual workflow calls the same CI suite and requires it to pass before
SQL migration.

The manual workflow still uses `feature/family-invitations`,
`database_bootstrapped=true` and `adopt_ef=false`. Initial operations were
blocked by the signed-out GitHub browser session. Read-only production
preflight found both health routes at 200, the legacy session route at 401
and the new capability route at 404 before deployment. These responses were
confirmed again while awaiting GitHub login on 19 November 2026 Melbourne
time. After sign-in, GitHub showed that `family-database` and `family-pilot`
each allowed only `feature/family-invitations`, had their deployment flag set
to `true`, and named the expected production SQL and API. The existing
protection settings were left in place. The manual workflow was dispatched
as [run 40](https://github.com/github4me/my-little-days/actions/runs/44406955097)
with the inputs above. Its validation job resolved the intended `055c869` SHA.

Production deployment completed at 09:08 Melbourne time on 19 November 2026.
The release workflow passed 954 API tests, 159 database migrator tests, and
the TypeScript/browser checks. On `little-days-family` it found exactly one
pending script, `0015_FamilyChildren.sql`, applied it, and verified the live
catalog and journal with `Pending database scripts: 0`. The workflow confirmed
removal of its own temporary SQL firewall rule. The migration creates the two
child tables and their indexes and grants without rewriting existing records.

App Service OneDeploy `da2f51a0-3765-4098-b977-a4eae172e607` returned status 4,
`complete: true`, and `active: true`, with no build errors or warnings. It used
the API artifact `14476555655` (GitHub ZIP SHA256
`5eddc7583cb9f43d577c145270fc73951c7c326dfb3a36a81a42ef39227513c0`).
At 09:09 Melbourne time both public health routes returned 200. The legacy
session, account and V2 snapshot routes returned 401 with Bearer and no-store
for anonymous requests, as did both tested V3 routes. `/v3/capabilities`
returned 404 before this deploy. Sanitized HTTP and screenshot receipts are in
`work/family-children-prod-release/`.

This release uses the default-disabled additional-child configuration. No
App Service settings were changed. The Azure portal connection interrupted
independent readback of that setting, and a production synthetic account was
unavailable for authenticated capability and two-device sync checks. The
previous API's 37 compatibility tests passed against the new schema in
disposable SQL. Production probes do not establish authenticated legacy sync.

### Shared sleep first-save release on 19 November 2026

Backend candidate `66dbd8d0d7b8f0051d4f5b442e88092a8b5f8507` is the reviewed
14-file server-only change over production `055c869`. GitHub and the isolated
checkout agreed on tree `eeb009eb2b03ba5f996b14a8cf0c3b280f60196b`. The only
new migration is DbUp `0016_SleepStartControl.sql` (SHA-256
`03fa95ec6028395e47a9d2ce27c6d582631b0e610e9103848f012973fda6685d`), which
adds nullable `SleepStartId` columns to `dbo.Families` and `dbo.FamilyChildren`.
It contains no data update, backfill, record deletion or privilege change.

Disposable SQL passed all 956 candidate API and 159 migrator tests. The exact
published `055c869` runtime also passed 50 selected HTTP, legacy full history,
scoped refresh, timer and child tests. Its modified test fixture applied the
published 15 scripts, checked that `0016` was the sole pending script, applied
it, verified zero pending scripts and replayed it. That exercise changed only
the test fixture and embedded migration for the legacy run.

Production uses [deployment run 41](https://github.com/github4me/my-little-days/actions/runs/44424423746)
on `feature/family-invitations`, `database_bootstrapped=true`, `adopt_ef=false`.
The existing `family-database` and `family-pilot` jobs apply the SQL migration
before deploying the frozen API package. Read back the migration journal,
temporary firewall cleanup, deployed package and production readiness after
the run finishes. No new environment setting is needed. For a backend package
rollback during this release, retain the two additive database columns.

Run 41 completed successfully. The production migrator saw only `0016`,
finished with `Pending database scripts: 0`, and reported that its temporary
SQL firewall rule was removed. App Service OneDeploy
`8b61ffe3-5b81-45da-9d9b-5d9fc2a55933` activated API artifact `14484035917`
(GitHub ZIP SHA-256 `91246cbabd06157c03262b75ebc6dba2e1dc55ce3f34733f052e2905777602e3`).
At 11:00:57 AEDT both health routes returned HTTP 200 after transient restart
502s. The public V1 session and account, V2 snapshots and V3 routes still
returned authenticated-route HTTP 401 with Bearer and no-store for anonymous
requests. These probes do not establish signed-in SQL-backed device sync.

The iOS candidate is 0.2.14 (105), based on the released 104 source with only
the sleep concurrency change and build metadata. Its frozen tree is
`d49f1aeb6345f4991ab839e507e2dd24af4c0292`. Resolved EAS production API and
Entra configuration matched the five expected public values, including demo
`0`. The frozen App passed 1,394 checks. Operation evidence is under
`work/sleep-timer-production/`. The TestFlight upload follows backend readiness.
The two-device acceptance test uses a dedicated test family before App Review.

Local signing and Apple validation passed for IPA SHA-256
`918e9683dc9c73bf7f12c4ea635af8c6a06ed453ec4f154a5e700353857a6bf7`.
All three targets carry 0.2.14 (105). Their executable UUIDs match the retained
symbols. The signed Hermes bundle has the production API and tenant settings,
the sleep concurrency fields, and disabled demo and OTA. The local Swift
Watch and Widget packages passed 35 and 41 tests. Temporary signing copies
were removed after archive export.

Apple accepted upload `6f7dd13f-2935-4751-a0cc-189bde387e83` for build 105.
Readback at 11:10 AEDT confirmed delivery `COMPLETE`, build `VALID` and
`IN_BETA_TESTING` in the existing internal **Team (Expo)** and **Early Birds**
groups. Test notes were saved and reread in English (Australia) and Simplified
Chinese. The connected iPhone 14 Pro Max and iPhone 11 had builds 104 and 82
at the pre-acceptance check. Dual-device acceptance with build 105 and a
dedicated family remains open. Build 105 has no App Review submission.

### Combined multi-child release preparation

Personal and shared-family child management are planned for the same TestFlight
release. The staged `0017_PrimaryChildArchive.sql` adds nullable lifecycle fields
to `dbo.Families`, preserving primary IDs, rowversions, existing record rows and
the migration journal. Before enabling additional-child creation, validate the
frozen API revision, apply `0017` with the trusted `feature/family-invitations`
workflow and confirm zero pending scripts plus the schema catalog checks. Keep
`adopt_ef=false` and use the established production OIDC environments.

After an original profile has been archived, keep serving an API that respects
that state. Older API binaries can read the additive schema, but their writes do
not enforce original-profile archiving. Check that the serving API retains the
V2 original child and history, rejects new V2 writes while it is archived, and
accepts original-child writes after restoration. Verify V3 old-epoch writes and
successful receipt replay separately. Keep additional-child creation gated
during the compatible deployment. Enable it with per-child AI once Apple
accepts the combined internal TestFlight build, before signed-in device tests.
Complete the device tests before submitting that build for App Review.

On the same candidate, verify a signed-in V2 full snapshot returns
`childDirectorySchemaVersion: 1` and an ETag for that representation. This lets
the new app discover the V3 child directory during an existing family refresh.
Verify the full snapshot still contains only the original child's records.

For per-child AI, include additive `0018_SleepAiChildScope.sql` in the same
production DbUp path and verify zero pending scripts. The catalog check requires
nullable `dbo.SleepAiJobs.ChildId` and `ChildEpoch`, and a trusted
`CK_SleepAiJobs_ChildScope`. Legacy AI jobs keep both fields null.

On the verified production API App Service in the target tenant and resource
group listed above, keep Configuration → Application settings →
`SleepAi__ChildScopesEnabled=false` during the compatible API deployment. Once
every serving API and worker has the new revision, set that field to `true` when
activating the combined release. Verify a signed-in
`GET /v2/sleep-prediction-jobs/capabilities` returns `childScopeVersion: 1`
alongside the existing AI status. Exercise two isolated test profiles, check
that jobs are independent and verify that an archived child's prior job cannot
publish. Keep the compatible worker and API through expiry of any scoped jobs
when rolling back the capability. The setting gates new scoped submissions;
authorization and expiry of already accepted jobs continue.

The local combined backend candidate is based on recorded production revision
`66dbd8d`. Its source and manifest are in
`work/multi-child-candidate.KcezeL/`. It retains metadata-only AI diagnostics
and the existing worker/authorization locking policy. The staged source passed
66 focused API tests and three migrator tests against disposable SQL. The
app passed 1,407 checks, the isolated browser suites, 76 Swift model tests and
the iOS bundle/export and native project generation checks. The user confirmed
both reachable iPhones use live family data. Record-writing acceptance requires
a dedicated family. See the production deployment below. Activation and
TestFlight remain pending.

Against disposable SQL, the staged API passed 53 focused family, record,
timer and HTTP tests and the migrator passed 3 focused family-schema tests.
The previous `66dbd8d` API binary also passed 52 compatibility tests
on a database upgraded through `0017`, before exercising the new archive
behavior. The mobile verification suite passed with V3 URL, timeout and
conditional-read coverage. Nothing in this checkpoint activates the new feature.

### 19 November 2026 — combined multi-child backend in production

[Deployment run 42](https://github.com/github4me/my-little-days/actions/runs/44456277771)
used commit `1d68acaeb5c8767d65b1da5f07161aaa22287337` on
`feature/family-invitations`, with `database_bootstrapped=true` and
`adopt_ef=false`. Both production GitHub environments allow only the trusted
branch. Required reviewers and wait timers were off. The existing OIDC
environments and Azure App Service settings were preserved. App Service
readback before deployment confirmed no overrides for
`FamilyChildren__AllowAdditionalChildren` or `SleepAi__ChildScopesEnabled`,
so both use the disabled defaults.

CI passed the TypeScript and browser job, 959 API tests and 160 migrator
tests. Production DbUp found only `0017_PrimaryChildArchive.sql` and
`0018_SleepAiChildScope.sql` pending. It applied both, verified the catalog,
reported `Pending database scripts: 0` and removed its temporary SQL
firewall rule.

App Service OneDeploy `3f76fff3-725e-4603-95e9-4bc43f453407` was complete and
active. It used API artifact `14497931739`, ZIP SHA-256
`a4bf53aeeaa6d1d4b6d3b580023fd4f529bb3a9cc5fbd7e2c3874f8a1d9c790d`.
At 15:15:43 AEDT both production health endpoints returned HTTP 200. Anonymous
legacy session and V2 snapshot requests, the V3 child capabilities route, and
V2 AI capabilities returned HTTP 401 with Bearer and no-store. The initial
deployment left both rollout flags disabled.

### 19 November 2026 — combined multi-child internal TestFlight 106

Build `0.2.15 (106)` uses frozen tree `9bc4f4bfc17b47f5b5774fec5bcffe853b966dad`
over the signed build 105 source. It includes personal and shared child
management, per-child AI, selected-child iPhone widgets and Lock Screen
recording. The Watch retains its original-child scope. The app includes no
batch multi-child import flow.

The local App Store archive passed 1,410 app checks, isolated browser suites,
35 Watch tests and 42 widget and Lock Screen tests. The signed phone, Watch
and widget targets matched the production bundle IDs, profiles and dSYMs.
The Hermes bundle contains the verified production Expo settings, with demo
and OTA disabled. Temporary signing material was removed. The signed
IPA SHA-256 is `d8c37605c6de2342b834f85accabbaa7ed7f43a07deb7d959dca22b104355621`.
The source manifest, signed inspection and Apple receipts are retained under
`work/multi-child-testflight-106/` and `artifacts/`.

Apple delivery `99c32203-3aec-4091-b2da-2d7628d9a2a1` completed. At 15:42 AEDT,
App Store Connect reported build 106 `VALID` and `IN_BETA_TESTING` for the
internal **Team (Expo)** and **Early Birds** groups. English (Australia) and
Simplified Chinese beta notes were written and read back. The 0.2.14 App
Review submission remained in its existing state.

After Apple processing, both capabilities were enabled in one save in Azure
Portal → `reticle.com.au` → `my-little-days-pilot-rg` →
`little-days-api-522fpstfbtds2` → **Settings → Environment variables → App settings**.
The saved and refreshed values were `FamilyChildren__AllowAdditionalChildren=true`
and `SleepAi__ChildScopesEnabled=true`. Both settings apply to production.
After the save, production liveness and readiness returned HTTP 200, and
anonymous requests to legacy session, V3 child capabilities and V2 AI
capabilities returned HTTP 401 with Bearer and no-store. Verify signed-in
capabilities and two-device sync in a dedicated test family before App Review.

### 19 November 2026 — child management and Today picker in TestFlight 107

Build `0.2.15 (107)` uses frozen source tree
`2bb33e7ddfc516336851808866e8306a8549ee7b` over build 106. The changes cover
individual child profiles in More → Manage children, hide and show again,
the Add a child action above the profile list, and the staggered Today
avatar picker with name badges and a photo fallback. The build uses the
existing production backend and feature settings.

The frozen app passed 1,411 checks, the primary browser suite, the child
management flow, six accessibility browser scenarios and 77 Swift model
tests. The legacy browser UI review also passed after its test harness used
stable tab IDs. The family UI demo account-deletion test timed out at the
same assertion on 106 and 107. Signed-in native device acceptance remains open.

The three signed targets and matching dSYMs were verified, including the
production API and identity settings, demo off, and OTA disabled. Temporary
signing material was cleaned up. The signed IPA SHA-256 is
`b6abe6b0a52fb059190189ce025b370502e6358aa519d457e7f39957e2dbbe0f`.
Release receipts are retained in `work/multi-child-testflight-107/`.

Apple delivery `9909ada6-26d7-49e3-9842-2cd2ef66db63` completed. At 16:59 AEDT,
App Store Connect reported build 107 `VALID` and `IN_BETA_TESTING` for the
internal **Team (Expo)** and **Early Birds** groups. English (Australia)
and Simplified Chinese beta notes were written and read back.

### 19 November 2026 — App Review, multi-child 0.2.15 (107)

Public iOS 0.2.14 (104) was ready for sale and no review submission was
active at preflight. Existing TestFlight build
`9909ada6-26d7-49e3-9842-2cd2ef66db63` was valid and App Store eligible.
It was linked to new iOS version `185f4cd2-535a-4bc7-a4c1-9c47864d5105`
with the previous `AFTER_APPROVAL` release setting.

In App Store Connect → My Little Days (`6809826484`) → Distribution →
iOS 0.2.15 → English (Australia), added Multiple Child Profiles to the
description and updated What's New. Review instructions show how to
exercise the local picker without sign-in. Existing support details,
keywords, promotional text and private review contact were preserved.

The lead 6.7-inch iPhone screenshot (`APP_IPHONE_67`) is a 1290 × 2796
native capture of Today with the avatar picker open. It uses fictional
profiles, generated avatars and one name-and-initial fallback. Screenshot
`96400019-5e5b-84b4-803c-8073060d68a1` was `COMPLETE` and first in the
draft set on readback. All twelve existing iPhone, iPad and Watch assets
retained their previous relative order. No backend deployment was required.

The native picker opened and switched from Ava to Leo in the App Group-enabled
simulator test. The unsigned simulator build could render the picker but lacked
the App Group needed to suspend the sleep control during a selection change.
The existing store IPA already has the App Group for the phone and widget.
Signed-in two-device family acceptance remains open.

Apple accepted App Review submission `c431d208-a0a7-49f4-962a-4d5945a4dba7`
at 06:25:59 UTC / 17:25:59 AEDT on 19 November. Readback confirmed
`WAITING_FOR_REVIEW` for both the submission and the iOS 0.2.15 version,
with build 107 linked. Public iOS 0.2.14 (104) was still ready for sale.
The metadata, capture, simulator logs and Apple receipts are in
`work/multi-child-review107/`.

### 19 November 2026 — Android 0.2.15 (3) private app signing

The direct-install Android release is
`artifacts/My-Little-Days-0.2.15-3-Android-Release.apk`. The package remains
`com.littledays.babylog`. Its non-signature ZIP entries match the verified
production-configured release build byte for byte. The signed APK SHA-256 is
`291ab3ce1101fdf2e970ec9969abb09e62e99482be56fc04ee434d304465526a`.
`apksigner` verified one signer and APK Signature Scheme v2. The release
certificate SHA-256 is
`99bc42777b974441958ad663e13aa89218936856fabbe1e2d11838be2153f92b`.
16 KiB ZIP alignment passed. The receipt is in `work/android-prod-0.2.15-3/`.

The encrypted app-signing keystore lives in the Mac user's
`~/Library/Application Support/My Little Days/Android Signing/` directory.
Its alias is `my-little-days-release`. Its password is held in the user's
macOS login Keychain under service `My Little Days Android app signing` and
account `com.littledays.babylog`. Keep a recoverable owner-controlled backup
of the keystore and its credential before relying on direct distribution.
Use this same app-signing identity for future direct-install updates and
verify the certificate fingerprint each time. This key is for app signing.
A future Play setup that must update direct installs needs the same app-signing
identity and a separate Play upload key.

The Redmi has the older test-signed install and contains local app data.
The different signing identity prevents an in-place update from that APK.
Preserve the existing install until a data migration or fresh-device plan
is agreed. The production-signed APK has no device acceptance yet.

## Child deletion planned rollout 2026-11-26

**Implemented and tested locally only. Nothing was committed, pushed, deployed,
uploaded to Apple or changed in Azure in this task.** The contract is in
[the API contract](FAMILY-API-CONTRACT.md#permanent-child-deletion-26-november-2026-implementation-not-deployed).

What exists locally on 26 November 2026:

- **Backend:** owner-only `POST /v3/families/{familyId}/children/{childId}/delete`,
  DbUp `0019_FamilyChildDeletion.sql` and the switch
  `FamilyChildren__AllowChildDeletion`, default `false`. Also
  `POST /v3/families`, which creates one family from every child profile on
  the creator's device and is governed by the existing
  `FamilyChildren__AllowAdditionalChildren`. The full server suite passed
  against a disposable local SQL Server: 975 API tests and 161 migrator tests,
  none skipped. Evidence is in `work/child-delete-backend-20261126/` and
  `work/multi-child-create-backend-20261126/`.
- **App:** Remove for private children and, for the family admin, for shared
  children including hidden ones. Family setup now reviews and uploads every
  child profile on the device, which fixes the reported case of a user with two
  offline children who could not create a family. `npm run verify` passed with
  1,432 checks, and the personal browser flow removed a hidden child and the
  last original child.
- **Last child, added 27 November 2026:** a family always keeps one child
  profile. The service refuses to delete the only remaining child, hidden or
  shown, with `409 last_child`, and the app does not offer Remove for it. No
  new setting or manual step is needed. Private, offline profiles are not
  affected.
- **Old versions:** the unmodified 0.2.14 (104) and 0.2.15 (107) sources were
  run against the new response shapes. All four scenarios passed. Evidence and
  the runner are in `work/child-delete-compat-20261126/`.
- **Device:** development build 0.2.15 (107.1) was installed on the USB iPhone 11
  before the family part was written. It contains private-child removal only.
  No signed-in family deletion has been tried on a device.
- **Also in the working tree:** the 16 November sync-diagnostics change in
  `FamilySyncDiagnostics.cs` is newer than deployed commit `1d68aca` and would
  ship with the next backend deployment from this tree.

Manual steps for a future release, in this order. None is authorized by this
entry; each needs its own request.

1. **Publish the source.** Commit and push through the GitHub plugin to
   `feature/family-invitations`, the recorded trusted branch. The local checkout
   is behind that branch and holds work that is not on GitHub, so reconcile it
   first and record the release SHA. Expected result: Family sharing CI passes
   on that SHA, including the SQL-backed tests.
2. **Deploy database then API.** GitHub → `github4me/my-little-days` → Actions →
   **Deploy family API and database** → Run workflow on
   `feature/family-invitations` with `database_bootstrapped=true` and
   `adopt_ef=false`. Expected result: validate, verify, migrate and deploy
   succeed; DbUp reports only `0019_FamilyChildDeletion.sql` pending, applies
   it, verifies the catalog and reports `Pending database scripts: 0`.
   The script adds one nullable column and one table and alters nothing that
   exists, so the previous API keeps working while the new one starts.
   The same deployment adds `POST /v3/families`. It needs no new setting:
   it follows `FamilyChildren__AllowAdditionalChildren`, recorded as `true`
   on 19 November 2026. Read that value back instead of assuming it. With it
   `true`, `GET /v3/capabilities` reports `canImportChildren: true`. Check that
   a family can hold as many children as you intend:
   `FamilyChildren__MaxChildren` defaults to `5` including hidden ones.
3. **Verify with deletion still off.** Azure Portal → `reticle.com.au` →
   `my-little-days-pilot-rg` → `little-days-api-522fpstfbtds2` → Settings →
   Environment variables → App settings. Expected result: there is no
   `FamilyChildren__AllowChildDeletion` entry, so the default `false` applies.
   Liveness and readiness return 200. A signed-in phone on the current public
   version still reads, writes and syncs, and the child list still loads on
   0.2.15. A health response alone does not prove this.
4. **Release the app.** Build locally from a frozen source with a version above
   the live public one, upload through Apple tooling and confirm processing and
   tester availability. Do this before step 5 so the admin has an app that can
   show the confirmation.
5. **Enable deletion.** Same App settings page as step 3. Add
   `FamilyChildren__AllowChildDeletion` with value `true`, apply and confirm the
   restart. Expected result: an owner's child directory reports
   `canDeleteChild: true`; a non-owner's reports `false`. Verify in a dedicated
   test family, never a real one: delete a hidden sibling, an active sibling
   and the original child, then confirm a second member's phone loses each one
   on its next sync. With a disposable test account, also create a family from
   a phone that holds two visible children and one hidden child, and confirm
   all three arrive, the hidden one stays hidden, and the admin can delete an
   uploaded child.
6. **Recovery.** To stop new deletions, set the value to `false` or remove it.
   Existing deletions cannot be undone, and Azure SQL backups keep deleted rows
   until their retention expires. Do not restore a backup to recover a child
   without the reconciliation steps in the security review. Do not roll the API
   back to a build older than this change after any original child has been
   deleted: the older build could reopen that profile.

Members who stay on an older app keep working. They see a deleted sibling
disappear and a deleted original child as a hidden profile named Baby with no
records. A member on 0.2.14 or earlier, which shows only the original child,
sees an empty profile and cannot record until they update.

### Backend release candidate, 27 November 2026

Prepared on 27 November 2026 at the owner's request. Nothing was published to
GitHub, deployed or changed in Azure at this checkpoint.

- **Base:** `1d68acaeb5c8767d65b1da5f07161aaa22287337`, which is both the
  production commit and the tip of `feature/family-invitations` on GitHub,
  rechecked with a fetch on 27 November 2026.
- **Clean copy:** the release was assembled in the detached worktree
  `work/child-deletion-release-20261127`, so no other local change can be
  published with it.
- **Scope:** 17 server files and two documents.
  - API: `Configuration.cs`, `DeletionWorker.cs`, `FamilyAvailability.cs`,
    `FamilyChildContracts.cs`, `FamilyChildDatabase.cs`,
    `FamilyChildEndpoints.cs`, `FamilyChildService.cs`,
    `FamilyService.SleepAi.cs`, `FamilySyncDiagnostics.cs`,
    `FullFamilyService.cs`, `PilotDatabase.cs` and `appsettings.json`.
  - Database: `0019_FamilyChildDeletion.sql` and `SchemaVerifier.cs`.
  - Tests: `FamilyChildrenSqlTests.cs`, `FamilySyncDiagnosticsTests.cs` and
    `FamilyChildrenMigrationTests.cs`.
  - Documents: the child-scoped API section and the `/v1/me` identity-reason
    paragraph of `FAMILY-API-CONTRACT.md`, and these runbook sections.
  - Left out: all app source, the two Sleep AI `.http` samples and the rest of
    the local runbook.
- **Effect when deployed:** DbUp applies only `0019_FamilyChildDeletion.sql`.
  `POST /v3/families` becomes available because
  `FamilyChildren__AllowAdditionalChildren` is `true`. Deletion stays off until
  `FamilyChildren__AllowChildDeletion=true` is added. The sync timing log gains
  an `identity_reason` label limited to a fixed list of values, with no IDs.
- **Verified on the clean copy:** the full server suite ran in Docker against a
  disposable SQL Server, and 975 API tests and 161 migrator tests passed with
  none skipped. The container and network were removed afterwards. CI's two
  Node infrastructure tests passed 7 of 7. PowerShell is not installed on this
  Mac, so `github-database.Tests.ps1` was not run; the infrastructure files it
  checks are unchanged from `1d68aca`. The unmodified 0.2.14 (104) and 0.2.15
  (107) app sources passed all four scenarios of
  `work/child-delete-compat-20261126/run.sh`. Released 0.2.15 does not call
  `GET /v3/capabilities`, so the new capability fields cannot affect it. The
  app source is identical to `1d68aca`, which passed CI in deployment run 42.
- **Still to do, each with its own approval:** publish through the GitHub
  plugin and record the SHA, CI on that SHA, steps 2 and 3 above, the 0.2.16
  app release, enabling deletion, and the signed-in test-family checks.

This local copy also gained three sections on 27 November 2026 that had
existed only on GitHub: the 14 October 2026 prompt candidate, the 19 October
2026 capture activation candidate and the completed 29 October 2026 refresh
release.

**Published on 27 November 2026:** commit
`3646069f731b015e4a33c656e704010dcf6724e6`, parent `1d68aca` and tree
`3e7321f3430edfafc6a25679acccfacc2de13c68`, identical to the tested clean copy.
It was pushed to `feature/family-invitations` at about 08:50 UTC (19:50 AEDT)
with a one-off command-line `git push`, which the owner approved because the
GitHub plugin was not available in that session. Git used the configured
GitHub CLI credential helper, so no sign-in window opened. GitHub moved the
branch from `1d68aca` to `3646069` as a fast-forward, and a fetch read it back.
[Family sharing CI run 45968778970](https://github.com/github4me/my-little-days/actions/runs/45968778970)
passed both jobs between 08:50 and 08:55 UTC: 975 API and 161 migrator tests
with none skipped, and 7 Node infrastructure tests. Nothing was deployed and no
Azure setting changed; production still runs `1d68aca`. Next is step 2 above,
on exactly this commit.

**Deployed on 27 November 2026:**
[Deploy family API and database run 43](https://github.com/github4me/my-little-days/actions/runs/45970153597)
was dispatched at 09:00:47 UTC (20:00 AEDT) on `feature/family-invitations`
with `database_bootstrapped=true` and `adopt_ef=false`. A readback just before
showed the branch at `3646069`, both production environments limited to that
branch with no required reviewers, the expected repository and environment
variables, `FAMILY_INFRA_ENABLED=false` and no other run in progress. All jobs
succeeded by 09:12:04 UTC. The in-run CI passed 975 API and 161 migrator tests
with none skipped. DbUp found only `0019_FamilyChildDeletion.sql` pending,
applied it, reported `Database migration completed successfully.` and then
`Pending database scripts: 0` from its post-migration schema check, and removed
its temporary SQL firewall rule. App Service OneDeploy
`25b54a46-a163-4437-80c5-5364a1992f0b` reported no build errors or warnings.
Startup took about five minutes: the workflow liveness check saw timeouts and
two 502 responses before `{"status":"ok"}`, with no restart or setting change.

Before the deployment, at 09:00:33 UTC, liveness and readiness returned 200,
anonymous `GET /v3/capabilities` returned 401 with Bearer and no-store, and
anonymous `POST /v3/families` returned 404. After it, at 09:12:56 UTC, liveness
and readiness returned 200. Anonymous legacy session, V2 snapshot, V2 AI
capabilities and V3 capabilities requests returned 401 with Bearer and
no-store. Anonymous `POST /v3/families` and the new child delete route returned
401, which shows the new build is serving. None of these are signed-in checks.

Still open after the deployment: the App Service settings were not read back,
because the Azure CLI is not installed on this Mac.
`FamilyChildren__AllowAdditionalChildren` should still be `true` from
19 November 2026 and `FamilyChildren__AllowChildDeletion` should be absent, so
deletion is off. A signed-in phone on 0.2.15 still has to confirm that reading,
writing and sync work. Rolling back stays safe until an original child has
been deleted.

**Owner phone check on 27 November 2026:** at about 20:28 AEDT (09:28 UTC)
the owner confirmed that a signed-in phone on 0.2.15 still loads records,
saves a new record and syncs after the deployment. This closes the stage 3
phone check. The App Service settings readback is still open.

### TestFlight 0.2.16 (108), 27 November 2026

Built locally on 27 November 2026 at the owner’s request, with no EAS cloud
build. Frozen source tree `c8a6a551760052808b9678764e9ec6994fc1824e` is the build
107 tree `2bb33e7` plus 31 reviewed files: 28 app source and test files copied
from the working copy, and `app.json`, `package.json` and `package-lock.json`
derived from build 107’s copies. Those add version 0.2.16, the `expo-system-ui`
57.0.4 package and two Android-only settings (`allowBackup=false` and a blocked
`SYSTEM_ALERT_WINDOW` permission). The Android scripts and their test were left
out. The working copy’s `app.json` still says 0.2.3 (73) and was not used.
Receipts are in `work/child-deletion-testflight-108/`.

On the frozen source, a fresh `npm ci` and `npm run verify` passed 1,433 checks
with none failed or skipped. The web export, primary browser suite, sleep chart,
personal children flow and six Apple guidance scenarios passed. The legacy UI
review again needed build 107’s copy that selects tabs by ID, and that copy
passed all five scenarios. The family UI demo test failed at the same
account-deletion wording assertion as on 106 and 107. Swift model tests were not
rerun, because no Watch, widget or native module source changed since 107.

`eas-cli` 24.8.0 built the IPA locally with Xcode 26.5 between 09:39 and 09:47
UTC. Before it started, a read-only check confirmed the Expo production variables
(HTTPS API URL, Entra tenant, client and scope, demo `0`) and that Apple’s latest
build was 107. The inspection confirmed the frozen source in the builder, store
signing for the phone, Watch and widget at 0.2.16 (108) with the existing
profiles (expiring 6 September 2027), matching dSYMs, OTA off, demo off,
automatic appearance, the native `ExpoSystemUI` module and the new deletion
markers. The signed IPA SHA-256 is
`0f34bd53263496550b7e4bf460ebe3bdbdf7507c484e2467fb968cab0d8647bc`. The build’s
temporary keychain, three profiles and three certificate copies were removed;
the managed Expo credentials did not change.

Apple validation passed with the known iOS 27 SDK warning (90725). One upload
succeeded at 09:51:17 UTC (20:51 AEDT), delivery
`1252a762-5143-412d-9f38-cdd5d28f69ea`. At 09:56:15 UTC App Store Connect
reported build 108 `VALID` and `IN_BETA_TESTING` for the internal **Team (Expo)**
and **Early Birds** groups only. English (Australia) and Simplified Chinese
tester notes were written and read back. Public 0.2.15 (107) is still ready for
sale, and no App Review submission was created.

Not yet done: installing 108 from TestFlight on the iPhone 11 and checking light
and dark appearance, enabling `FamilyChildren__AllowChildDeletion` (step 5
above) and the signed-in test-family checks.

On 28 November 2026 the owner installed 108 on the iPhone 11 and reported no
Remove button in their family. That was expected: with the switch off, the
service reports `canDeleteChild: false` to every member, and the app then hides
Remove for shared children.

### Child deletion switched on, 28 November 2026

At the owner's request, `FamilyChildren__AllowChildDeletion` was added with the
value `true` to `little-days-api-522fpstfbtds2` (tenant `reticle.com.au`,
resource group `my-little-days-pilot-rg`) at 01:18:24 UTC on 28 November 2026
(12:18 AEDT). This is step 5 of the planned rollout above. Receipts are in
`work/child-deletion-enable-20261128/`.

- **How:** the Azure CLI is not installed on this Mac and the in-app browser
  could not be signed in, so `enable-deletion.cjs` signed in with a Microsoft
  device code that the owner approved in their own browser. The approval page
  names "Microsoft Azure CLI", the public sign-in client the script uses. The
  access token stayed in the script's memory and was not saved. A first code
  expired unapproved at 22:49 UTC on 27 November 2026, before any Azure call.
- **Change:** the script read the 30 app settings through Azure Resource
  Manager, wrote them back with only the new setting added, then read them
  again: 31 settings, with every other name and value unchanged. Only the three
  `FamilyChildren` values were printed or recorded.
- **Read back before the change:** `FamilyChildren__AllowAdditionalChildren` is
  `true`. `FamilyChildren__MaxChildren` is not set, so the default of 5 from
  `appsettings.json` applies, counting hidden children.
  `FamilyChildren__AllowChildDeletion` was not set, so it was `false`.
- **Restart:** `health-watch.cjs` checked liveness then readiness every 10
  seconds, one request at a time, from 01:18:24 to 01:30:19 UTC. All 71 rounds
  returned 200, so no outage was seen and the switch to the new settings could
  not be observed from outside. Anonymous `GET /v3/capabilities` still returned
  401 with `WWW-Authenticate: Bearer`. Only a signed-in admin's phone can
  confirm `canDeleteChild: true`.
- **Phone:** at about 12:40 AEDT on 28 November 2026 (01:40 UTC) the owner
  confirmed that Remove now appears in Manage children on the iPhone 11,
  running 0.2.16 (108) and signed in as their family's admin. Nothing was
  removed. Light and dark appearance on 108 had not been confirmed yet.
- **Exposure:** Remove now works for the admin of any family on 0.2.16 (108),
  which only the internal TestFlight groups have. Public 0.2.15 has no Remove.
  Do not test it on a real family; the dedicated test-family checks in step 5
  are still outstanding.
- **To stop new deletions:** set the value to `false` or delete the setting on
  the App settings page from step 3, then apply and confirm the restart.
  Deletions already made cannot be undone. Do not roll the API back past commit
  `3646069` once an original child has been deleted.

### App Review submission for 0.2.16 (108), 28 November 2026

Submitted at the owner's request with automatic release after approval
(`AFTER_APPROVAL`, as for 0.2.15). The owner chose to submit before the
dedicated test-family checks, so signed-in family removal and its sync to a
second member still have no device acceptance. Receipts, the What's New text and
the review notes are in `work/child-deletion-review108/`; `operator.cjs` is the
0.2.15 operator adapted to this build.

- **Preflight, read-only:** build `1252a762-5143-412d-9f38-cdd5d28f69ea` was
  `VALID`, App Store eligible, declared no non-exempt encryption and was the
  newest upload. Public 0.2.15 (107) was ready for sale with `AFTER_APPROVAL`,
  and no review submission was active.
- **Version:** new iOS version `66faba02-7949-4506-9431-19250421692d` (0.2.16)
  links build 108. The English (Australia) description, keywords, promotional
  text, support and marketing URLs and all 13 screenshots were kept from 0.2.15
  and matched on readback. Only What's New and the review notes changed. The
  private review contact was copied unchanged, with no demo account.
- **Review notes:** they show how to test Remove without signing in: add a
  sample child, remove it, then hide a sample child and remove it from Hidden
  children. They also state the family rules: admin only, and at least one
  child kept.
- **Submitted:** Apple accepted review submission
  `580c2468-5461-4b1c-a448-14b292867806` at 02:02:54 UTC on 28 November 2026
  (13:02:54 AEDT). Readback confirmed `WAITING_FOR_REVIEW` for the submission
  and the 0.2.16 version, with build 108 linked, while public 0.2.15 (107)
  stayed ready for sale.
- **Check progress:** App Store Connect → My Little Days (`6809826484`) → App
  Review. Once Apple approves it, 0.2.16 is released automatically. Deletion is
  already switched on, so a family admin on 0.2.16 can remove shared children
  as soon as it is public.
- **To hold it back:** before approval, remove the submission from review in
  App Store Connect. To stop family removal at any time, set
  `FamilyChildren__AllowChildDeletion` to `false` as described above; removing
  a child that is not in a family is unaffected.

## Sleep Live Activity device build, 29 November 2026

Local development build for the owner's USB iPhone 11 only. No EAS, TestFlight,
App Store Connect, Azure or GitHub change. Design, limits and acceptance steps
are in [IOS-TODAY-WIDGET.md](IOS-TODAY-WIDGET.md); evidence is in
`work/sleep-live-activity-device-20261129/`.

- **What it is:** 0.2.16 (108.1). The source is the build 108 archive (tree
  `c8a6a551760052808b9678764e9ec6994fc1824e`) plus 17 files for the sleep Live
  Activity and the moon control symbol, listed in `overlay.txt`. A file-by-file
  comparison found no other app difference from the working tree.
- **Configuration:** Release, production API and Entra values (the same local
  record as the 26 November 2026 device build, not rechecked against Expo
  today), demo off, OTA off. Development signing with the existing Xcode-managed
  team profile, which already contains the iPhone 11. No profile was created.
  `aps-environment` is `development`, so production pushes may not reach it.
- **Manual setup needed:** none. Local Live Activities need no capability,
  entitlement or App ID change. The phone had to be unlocked for the install.
- **Result:** installed over the existing app (not uninstalled) and read back
  from the phone as 0.2.16 (108.1). It launched, and the app and widget
  extension were still running about 12 seconds later.
- **Failed attempts:** `xcodebuild` with the phone as destination timed out
  while the phone was locked, so the build used `generic/platform=iOS`. The
  first install was refused for the same reason.
- **Not verified:** nothing has been checked on the phone's screen. The Live
  Activity, the Woke up button on a locked phone, the new control symbol, sync
  of a Stop to a second member, and light and dark appearance are outstanding.
- **Afterwards:** the next TestFlight build installs over this one. Public
  0.2.16 (108), waiting for App Review, does not contain these changes.

## Single-counter Lock Screen widgets device build, 29 November 2026

- **What:** 0.2.16 (108.2), a development-signed Release build for the iPhone 11
  only. It is the 108.1 build above plus two new Lock Screen widgets, Feed and
  Sleep. Design and limits are in
  [IOS-TODAY-WIDGET.md](IOS-TODAY-WIDGET.md#single-counter-lock-screen-widgets-29-november-2026-local-unreleased).
- **How:** local `xcodebuild` in the kept 108.1 stage folder, with the 20 files
  in `work/lock-metric-widgets-device-20261129/overlay.txt` copied in and the
  build number changed from 108.1 to 108.2. No EAS build, no provisioning
  change, no backend, Azure, GitHub, Expo or App Store Connect change.
- **Result:** BUILD SUCCEEDED. Installed over 108.1 without uninstalling, read
  back from the phone as `com.littledays.babylog 0.2.16 108.2`, launched, app
  and widget extension still running about 12 seconds later.
- **Manual step on the phone (owner):** touch and hold the Lock Screen,
  Customise, Lock Screen, remove the existing My Little Days widget, tap the
  widget row, choose My Little Days, add **Feed** and **Sleep**, Done.
  Expected: the two sit side by side and fill the row, each with a label line
  and a large duration.
- **Not verified:** nothing has been seen on the phone's screen. The gallery
  entries, real size, re-layout near ten hours and VoiceOver are outstanding.
  Environment values were reused from the 108.1 build and not rechecked against
  Expo. Public 0.2.16 (108) does not contain this change.
- **Records:** `work/lock-metric-widgets-device-20261129/` and
  `work/lock-metric-widgets-20261129/`, on this Mac only.

## TestFlight 0.2.17 (109) and App Review submission, 29 November 2026

Owner request on 29 November 2026: send the sleep Live Activity, the moon
control symbol and the Feed and Sleep Lock Screen widgets to Apple for review.

- **Public baseline (read from Apple at 09:22 UTC):** 0.2.16 (108) is
  READY_FOR_SALE, so the 0.2.16 train is closed and this release is 0.2.17.
- **Source:** tree `84438ce772e3ef1dd3070eb6d709c2b95cad3b7d`. It is the released
  108 tree `c8a6a551760052808b9678764e9ec6994fc1824e` plus 31 native widget,
  bridge and plugin files and the three version files (34 changed, 582 files).
  No JS, backend, schema, entitlement, App ID or profile change. Archive:
  `work/live-activity-testflight-109/app-109-source.tar.gz`.
- **Tested (frozen source, after `npm ci`):** `npm run verify` 1,435 tests,
  0 failed, 0 skipped; widget tests 20 passed; Swift bridge tests 53 passed.
  Browser regression was not rerun because no JS or web file changed.
- **Built:** local `eas build --local` on this Mac with the existing managed
  App Store credentials. No EAS cloud build. IPA
  `artifacts/MyLittleDays-0.2.17-109.ipa`, SHA-256
  `783a1b836dd1821688000eccbddb42b65ede640f52f4d36bbce215986adbffc0`.
- **Inspected before upload:** three targets at 0.2.17 (109), store signed with
  the same profiles, entitlements identical to the released 108 IPA,
  production API, tenant, client and scope embedded, demo off, OTA off,
  `NSSupportsLiveActivities` true on the phone only, the Stop intent registered
  in the phone app, both new widget kinds in the phone and widget binaries, no
  custom symbol catalog in the widget. Temporary signing copies removed.
- **Uploaded:** Apple validation passed (one notice: from April 2027 uploads
  need the iOS 27 SDK). Upload delivery and build ID
  `f968c3b9-31ce-4148-a7d6-f615a91fd840`.
- **Apple processed:** VALID, IN_BETA_TESTING in the two existing internal
  groups (Early Birds, Team (Expo)). Tester notes written in en-AU and zh-Hans.
- **App Review:** version `dd929d36-cb1f-499e-9b32-615710595d3c`, submission
  `8b76c9a1-bd3e-4ff8-8fc7-5ec8e4646420`, submitted 09:42:51 UTC
  (20:42 Melbourne), state WAITING_FOR_REVIEW, release type AFTER_APPROVAL
  (automatic, as for 0.2.16). Listing, screenshots and review contacts are
  copied from 0.2.16; only What's New and the review notes changed
  (`work/live-activity-review109/`).
- **Device verified:** the development build 0.2.16 (108.2) with the same native
  code installs and launches on the iPhone 11, and the owner's Lock Screen
  photo shows the moon control symbol. Nothing else.
- **Outstanding:** the Live Activity on a real Lock Screen, Woke up on a locked
  phone, family sync of that Stop, the two new widgets on a real Lock Screen,
  the ten-hour re-layout, VoiceOver, and installing 109 itself from TestFlight.
  Apple's review result is pending. To withdraw before review, remove the
  submission in App Store Connect, My Little Days, version 0.2.17.
- **Not done:** nothing committed or pushed to GitHub. The frozen build folder
  under the macOS temporary directory (`little-days-testflight-109-qn4PPN`) and
  the earlier device stage folder are kept.

## Directory admission read cache, 30 November 2026

**Status when written: implemented and tested locally; not deployed and no
Azure setting changed.** The app is unchanged; no TestFlight build, database
script or new Azure resource is involved. Publication and deployment are
recorded at the end of the next section.

**Why:** the 30 November 2026 update-strategy review found that every request,
including a "nothing changed" poll, made two sequential Microsoft Graph calls
before reaching SQL. The owner approved a short reuse of that result for
polling reads to make partner feed and sleep records arrive sooner.

**What changed in the API (`PublicIdentityAdmission.cs`, `Program.cs`,
`FamilyChildEndpoints.cs`):**

- A successful directory admission is kept in process memory for at most
  `Admission:ReadCacheSeconds` seconds (default 60, allowed 0 to 120) and may
  be reused only by these seven reads: `GET /v1/families/{id}/snapshot`,
  `GET /v2/families/{id}/snapshot`, `GET /v2/families/{id}/changes` (added the
  same day, see the next section), `GET /v2/families/{id}/sleep-feed-snapshot`,
  `GET /v3/families/{id}/children`, and the per-child `snapshot` and
  `sleep-feed-snapshot`. A test fails if any other route is marked.
- Unchanged on every request: JWT validation, the SQL account-deletion check,
  the SQL membership/history checks and rate limits. Removal from a family,
  leaving, family closure and in-app account deletion are still refused at once.
- Never reused: refusals, directory outages, `/me`, invitations, creation,
  every write and every deletion. A refusal seen by any of those ends reuse
  for that account immediately.
- **Accepted trade-off:** an account disabled or deleted directly in the
  customer Entra tenant (outside the app) can keep reading through the seven
  routes for up to 60 seconds after its last successful directory check. It
  cannot write. On more than one API instance each instance keeps its own
  memory, so the bound stays 60 seconds per instance.
- Old app versions are unaffected: no request or response shape changed.

**Local evidence:** `work/admission-read-cache-20261130/` (Docker, disposable
SQL Server, no Azure data). See the task report for the test counts.

**Manual steps when this is released:** none are required. The default applies
after the normal **Deploy family API and database** workflow; there is no
migration.

**Optional switch (also the rollback):**

1. Hosting tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`. Open **App Services →
   little-days-api-522fpstfbtds2 → Settings → Environment variables → App
   settings**.
2. Add or edit `Admission__ReadCacheSeconds`. Value `0` restores a directory
   check on every request; `60` is the default; values above `120` or below `0`
   stop the API from starting. It is not a secret.
3. Select **Apply**. The API restarts once; allow the usual startup time before
   checking, with one health check in flight.
4. Expected result: `/health/live` returns 200 and unauthenticated `/v1/me`
   returns 401. With the value `0`, the `[family-api-timing]` line the app logs
   for an unchanged poll shows directory lookup time on every poll again; with
   `60` it shows directory time on roughly one poll per minute.

**Outstanding:** not deployed; no production timing has been measured before or
after; signed-in behaviour on a phone against the new API is unverified.

## Faster family refresh: change set, compression and Today polling, 30 November 2026

**Status when written: the API part is published in the same commit as this
text. The app part exists only on the owner's Mac, on top of the unpublished
0.2.17 app work, and is not in that commit. Nothing was deployed, uploaded to
Apple or changed in Azure.** Contract:
[change set](FAMILY-API-CONTRACT.md#change-set-30-november-2026-implementation-not-deployed).

**API (no database script, no new setting, no new Azure resource):**

- `GET /v2/families/{id}/changes?after={cursor}` returns only the records
  changed since a cursor, with a count and digest of every live record so the
  app can prove its merged copy. The complete V2 snapshot now sends the cursor
  in the `X-LittleDays-Changes-Cursor` response header; its body is unchanged.
- JSON responses are compressed with gzip when the client offers it; the
  decoded bytes are identical to the uncompressed response.
- No index was added. The change read scans one family's rows, which the
  complete read already did; add an index only if production timing shows the
  need, as an additive DbUp script with catalog verification.

**App (needs a new native build; OTA is off):**

- Family refresh uses the change set when the phone holds a cursor, including
  the first refresh after opening the app, and falls back to the complete
  snapshot when the result cannot be proven or the API has no such route.
- While Today is on screen the family check runs about every 10 seconds
  (30 seconds elsewhere, existing failure backoff unchanged). An unchanged
  answer rewrites the stored cache no more often than before.
- Today shows "Updated HH:MM" for shared families, with a spinner only when
  the screen may be more than 20 seconds behind.

**Release order when approved:**

1. Deploy the API first with the existing **Deploy family API and database**
   workflow. There is no pending DbUp script for this change; require the
   explicit zero-pending result as usual. Released apps (0.2.16, 0.2.17) keep
   using the complete snapshot and are unaffected apart from compressed
   responses and the shorter directory step.
2. Verify on the live API, signed in as a family member: the complete snapshot
   response has `X-LittleDays-Changes-Cursor` and `Content-Encoding`; the
   changes route answers `304` with the snapshot's `ETag` and `200` after a
   partner's edit. Unauthenticated `/v1/me` still returns 401.
3. Build the app locally and deliver through TestFlight as a new version; the
   build in App Review on 29 November 2026, 0.2.17 (109), does not contain it.
4. Two-phone acceptance with a disposable test family: a feed recorded on one
   phone appears on the other phone's Today within about 15 seconds, the
   freshness line updates, and airplane mode shows the old time with the
   existing sync notice.

**Rollback:** redeploying the previous API build is safe. The newer app gets
404 from the missing route once, then uses complete reads. Nothing is stored on
the server for this feature.

**Local evidence, 30 November 2026:**

- Clean copy of the published commit: 995 API tests and 161 migrator tests,
  none skipped, against a disposable Docker SQL Server
  (`work/sync-backend-compat-20261130/full-run.out`).
- Released apps against the new API: the real network client and state code
  of 0.2.14, 0.2.15, 0.2.16 and 0.2.17 read the new build's real responses
  (captured by the suite, replayed byte for byte over local HTTP with gzip and
  the new cursor header). Identity, complete snapshot with its validator and
  304, validation and Today projection, and the scoped sleep/feed read all
  passed for every version (`work/sync-backend-compat-20261130/`). The server
  suite also proves each of those reads returns identical bytes with and
  without compression.
- New app against an older API: a controller test proves one 404 from the
  missing route, then complete reads.
- App working tree (not published): `npm run verify` 1,447 checks, no
  failures, and the browser suite passed from an unconfigured export.
- Not proven: gzip decoding inside the installed iOS apps themselves. It rests
  on the system HTTP stack, which has asked for and decoded gzip for every
  earlier response as well.

**Outstanding:** not deployed; no production timing measured before or after;
nothing verified on a phone, in either appearance, with VoiceOver or at large
text sizes; the non-primary child path (V3 child snapshots) still downloads a
child's complete history on change; widgets, the Lock Screen and a closed app
still update only when the app is opened.

**Published and deployed on 30 November 2026:**

- **Published:** commit `6a91c22fb1320b6d81865f5945edc3c517462506`, parent
  `3646069`, tree `e7e4f7c966c696b035e1d405242c0a8fd37a2cd9`: the API change,
  its tests and these documents only. Pushed to `feature/family-invitations`
  at 04:25 UTC (15:25 AEDT) as a fast-forward with a one-off command-line
  `git push`, because the GitHub plugin is listed in the catalog but was not
  enabled in that session; Git used the GitHub CLI credential helper and no
  sign-in window opened. The owner asked for the publication.
  [Family sharing CI run 46353135938](https://github.com/github4me/my-little-days/actions/runs/46353135938)
  passed both jobs.
- **Not published:** the app half (change-set client, faster Today check,
  freshness line) and all 0.2.17 app work remain only on the owner's Mac.
- **Deployed:** [release run 46353653315](https://github.com/github4me/my-little-days/actions/runs/46353653315),
  `database_bootstrapped=true`, `adopt_ef=false`. DbUp reported
  `Pending database scripts: 0`; OneDeploy succeeded at 04:53 UTC (15:53 AEDT).
  No Azure setting, variable or environment rule was changed.
- **Two failed attempts before it ran:** the pre-deployment job
  "verify / TypeScript and browser" failed twice at
  `npm run test:family-demo-browser` (`tests/family-demo-browser.mjs:203`, the
  demo amount field read "1" after `fill("135")`), so migrate and deploy were
  skipped and nothing changed in production. No app or browser-test file
  differs from the 27 November release; the same step passed on this commit
  in CI minutes earlier, passed locally (also with the clock set to the exact
  failing times) and passed on the third attempt of the same job. No check was
  removed or bypassed. This intermittent race in the demo test is still
  unexplained and should be fixed in the test or the demo editor.
- **Live verification, unauthenticated only:** the new build began answering
  at about 04:55 UTC (15:55 AEDT), roughly 100 seconds after OneDeploy. Before
  it, `GET /v2/families/{id}/changes?after=0` returned 404 and responses were
  not compressed; after it, the route returns 401 `unauthorized`, `/health/live`
  and `/health/ready` return 200, `/v1/me` and the snapshot routes return 401,
  responses carry `Content-Encoding: gzip` and `Vary: Accept-Encoding` when
  gzip is offered and are uncompressed when it is not or only Brotli is
  offered, and `Cache-Control: no-store` is unchanged. A second check 30
  seconds later matched.
- **Outstanding after deployment:** no signed-in request was observed, so SQL
  readiness, the cursor header, the 60-second directory reuse and gzip decoding
  in the installed iOS apps are not confirmed on a phone. No production timing
  was measured. `Admission__ReadCacheSeconds` was not set, so the default of 60
  seconds applies; set it to `0` (steps above) to turn the reuse off. Rollback
  is a redeploy of `3646069`.

## App publication and TestFlight 0.2.18 (110), 30 November 2026

**App source published.** At the owner's request the app work that existed
only on the owner's Mac was published to `feature/family-invitations` at
05:25 UTC (16:25 AEDT), as a fast-forward from `6a91c22`:

- `15fa36f8f710d9bc8034ad5a1c126d56101c91fb`: the app as released in 0.2.17
  with later local work (app, widgets, Watch, native bridge, tests, documents).
- `3a7270dcd3d1a120aeca258bf50b09d09f6ebcfc`: the app half of the faster
  family refresh (change-set read, 10-second Today check, freshness line).
- Verified first on a clean copy with every step of the CI job (1,447 checks,
  Swift tests, four browser suites), then by
  [Family sharing CI run 46359538619](https://github.com/github4me/my-little-days/actions/runs/46359538619).
- Two browser suites had gone stale against the released app and were
  corrected without removing an assertion: `tests/ui-review-browser.mjs`
  (Records is the second tab) and `tests/family-demo-browser.mjs` (current
  English account-deletion wording). TestFlight release checks never ran
  these suites, which is why the drift was not seen earlier.
- Not published: `.impeccable/`, `.codex/` and `.github/hooks/`, which are
  local tooling. The repository is public; the published files were scanned
  for secrets and private contact details first.
- The local branch pointer was moved from `43e7885` to the published commit
  without touching working files, so `git status` is meaningful again.

**TestFlight 0.2.18 (110).** Apple reported 0.2.17 as READY_FOR_SALE at
05:46 UTC, so this is a new version. Evidence: `work/sync-refresh-testflight-110/`.

- **Frozen source:** tree `4bd77e8956de7f207436aa6c8cc8c1089e5f9a3d`, the
  released 0.2.17 (109) tree `84438ce` plus 12 JavaScript and test files taken
  from the published commit and the three version files. No native file,
  plugin or dependency changed. `app-110-source.tar.gz` holds the source.
- **Tested on that tree:** `npm ci`, then `npm run verify` with 1,447 checks,
  20 widget tests and the Swift tests, none failed or skipped.
- **Built locally:** `eas build --local`, production profile, managed
  credentials downloaded for this run only; no Expo cloud build. IPA
  `artifacts/MyLittleDays-0.2.18-110.ipa`, SHA-256
  `a8c58afa036af8ddd94c5503356bb2b6ab885ee818702a4a9f6e5caeee302371`.
- **Inspected before upload:** three targets at 0.2.18 (110), store signed
  with the same profiles, entitlements identical to the released 109 IPA,
  production API, tenant, client and scope embedded, demo off, OTA off, and
  the change-set route, cursor header and freshness markers present in the
  signed bundle. Temporary signing copies removed.
- **Uploaded:** Apple validation passed with the known notice (from April 2027
  uploads need the iOS 27 SDK). Delivery and build ID
  `480b22d6-c4a2-48f6-a535-196785e2db2d`, 05:59 UTC (16:59 AEDT).
- **Apple processed:** VALID and IN_BETA_TESTING by 06:03 UTC (17:03 AEDT) in
  the two existing internal groups (Early Birds, Team (Expo)). Tester notes
  written in en-AU and zh-Hans and read back. External testing is
  READY_FOR_BETA_SUBMISSION and was not submitted.
- **App Review:** at the owner's request, before any device verification.
  Version `450340c6-599f-4da4-84ea-ac8668ede438`, submission
  `ae4f2385-ef8b-42b3-b5f6-ac960cedf9ee`, submitted 06:13:42 UTC
  (17:13 AEDT), state WAITING_FOR_REVIEW, release type AFTER_APPROVAL
  (automatic, as for 0.2.14 to 0.2.17). Listing, 13 screenshots and review
  contacts are copied from 0.2.17; only What's New and the review notes
  changed (`work/sync-refresh-review110/`). To withdraw before review, remove
  the submission in App Store Connect, My Little Days, version 0.2.18. To hold
  the release after approval, change the version's release option there to
  manual before Apple approves it.
- **Released:** the owner chose to keep the automatic release. A read-only
  status check at 17:31 UTC on 1 December 2026 (04:31 AEDT, 2 December)
  returned version state READY_FOR_SALE with no open submission, so 0.2.18
  (110) is on the App Store. The approval time itself was not read. The
  release option was not changed.
- **Not done:** no install on a device.
- **Outstanding:** installing 110 from TestFlight; two-phone acceptance of the
  refresh time with a disposable test family; the freshness line in both
  appearances, with VoiceOver and at large text sizes; behaviour on poor or no
  signal; the still-unverified 0.2.17 items (Live Activity and widgets on a
  real Lock Screen). The frozen build folder under the macOS temporary
  directory (`little-days-testflight-110-x54bbU`, about 4.3 GB) is kept, as is
  the one for 109.

## Device sessions: staying signed in after one email sign-in, 2 December 2026

**Status when written: implemented, tested locally and published in the same
commit as this text. Not deployed, not enabled, no app build and nothing
verified on a device.** Later steps are recorded at the end of this section.

**Why:** users had to enter an email code again every day. Microsoft's own
documentation ([refresh tokens](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens),
read 2 December 2026) gives a 24-hour refresh token to apps that use the email
one-time-passcode flow, and refresh token lifetime cannot be configured. The
app stored and rotated that token correctly. Whether the 24 hours slides with
each refresh is not stated and was not measured on this tenant.

**Owner decision, 2 December 2026:** the family service issues its own device
session after one verified Microsoft sign-in, with two limits: a device unused
for 12 months signs in again, and irreversible operations (account deletion,
family closure, ownership transfer and its acceptance, permanent child
deletion) need an email verification within the last 10 minutes.

**What changed (see [the contract](FAMILY-API-CONTRACT.md#device-sessions-2-december-2026-implementation-not-deployed)):**

- Database: one additive script, `0020_DeviceSessions.sql`, creating
  `dbo.DeviceSessions` (hashes only, no family or profile data) with row access
  for `family_pilot_runtime`. The previous API never reads it.
- API: five `/v1/device-sessions` routes, a second authentication handler used
  only for bearer values that start with `lda1.` or `ldc1.`, and the
  verification rule on five irreversible routes. Directory admission and all
  SQL account, grant and history checks are unchanged and still run on every
  request. Off by default.
- App (not released): `src/family/auth.native.ts` keeps the device session in
  the Keychain (this device only), `src/family/api.ts` repeats a request once
  after a refused device access token, and the controller verifies the email
  before an irreversible action. The five confirmation dialogs say that an
  email code may be requested first.

**Deployment order.** The script and the API can be deployed together through
the normal **Deploy family API and database** workflow; the migration job must
report exactly one pending script, `0020_DeviceSessions.sql`, before it applies
it and zero afterwards. With the setting below unset, nothing changes for any
installed app. The new app build can ship before or after: against an API
without the feature it stays on Microsoft tokens.

**Manual step to turn the feature on (after the API is deployed):**

1. Hosting tenant `7b7e6e31-a778-4334-aee2-e969fa27fd0e`. Open **App Services →
   little-days-api-522fpstfbtds2 → Settings → Environment variables → App
   settings**.
2. Add `DeviceSessions__Enabled` with the value `true`. It is not a secret.
   Leave the other `DeviceSessions__*` values unset to use the defaults
   (inactivity 365 days, access token 15 minutes, verification window 10
   minutes, 10 devices per account). Out-of-range values stop the API from
   starting.
3. Select **Apply**. The API restarts once; allow the usual startup time before
   checking, with one health check in flight.
4. Expected result without signing in: `/health/live` returns 200;
   `POST /v1/device-sessions` with no token returns 401;
   `POST /v1/device-sessions/token` with no token returns 401. Before the
   setting is applied the same two requests also return 401, so these checks
   prove only that the routes are deployed, not that the feature is on.
5. Verification that the feature is on needs a signed-in phone running the new
   app build: sign in once, wait more than 24 hours without signing in again,
   and confirm the family still refreshes. `SELECT COUNT(*) FROM
   dbo.DeviceSessions WHERE RevokedAt IS NULL` rises by one per signed-in
   device; do not read or copy any column values.

**Switch off (also the rollback):** set `DeviceSessions__Enabled` to `false`
or remove it, then **Apply**. Every device token is refused at once and nothing
is deleted. Each phone on the new app build asks for one email sign-in and then
continues on Microsoft tokens, with the daily sign-in this feature removed.
Setting it back to `true` makes the same sessions usable again, but phones that
were refused in between have already discarded theirs. Redeploying an older API
build has the same effect as switching off.

**Lost or stolen phone:** `POST /v1/device-sessions/revoke-all` ends the
account's sessions. The app has no button for it yet; until it does, the
operator can end a specific account's sessions in SQL by setting `RevokedAt`
and `RevokedReason = 'all_devices'` on that account's rows, after confirming
the account with its owner. Account deletion ends them automatically.

**Tested locally on 2 December 2026:**

- Server, in Docker against a disposable SQL Server
  (`work/device-sessions-20261202/run.cjs`): 1,007 API tests and 163 migrator
  tests passed, none skipped. 12 of the API tests are new
  (`DeviceSessionSqlTests.cs`); 2 migrator tests are new and three existing
  ones now expect the twentieth script. The tests caught two defects before
  anything left this machine: a check constraint that accepted a revoked row
  with no reason (SQL treats an unknown comparison as passing), and a malformed
  token that raised an error instead of an ordinary refusal.
- Released apps: the real network client and state code of 0.2.14, 0.2.15,
  0.2.16, 0.2.17 and 0.2.18 read this build's real responses over local HTTP
  (`work/device-sessions-20261202/compat.sh`): 20 of 20 checks passed.
- App: `npm run verify` passed 1,459 checks, including 7 new sign-in module
  tests, 2 new request tests and 3 new controller tests. The existing 27
  sign-in tests run against a service that answers 404 for device sessions,
  which is what every earlier API build does.
- Browser suites of the CI workflow (`work/device-sessions-20261202/browser.sh`,
  cleared Metro cache, no public build variables): `test:browser`,
  `test:apple-browser`, `test:sleep-chart` and `test:family-demo-browser` all
  passed.
- Apple guidance: the [alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
  page was reread on 2 December 2026 (keep the message as short as possible,
  avoid an alert that scrolls); the added sentence in the five confirmations
  was shortened to one line for that reason.

**Outstanding when written:** not deployed; the setting is not
applied; no new app build exists; nothing was verified on a phone, including
the 24-hour case, the verification sheet before an irreversible action in both
appearances and with VoiceOver, sign-out while offline, and a reused credential
on a real device. The app has no "sign out of all devices" control. The privacy
policy has not been reviewed for the new server-side session record.

### Published, deployed, switched on and TestFlight 0.2.19 (111), 2 December 2026

At the owner's request ("deploy and activate the feature, push TestFlight";
the owner declined the "sign out of other devices" button for now). Times are
UTC on 1 December 2026; add 11 hours for Melbourne (AEDT), which makes them
the morning of 2 December 2026.

**Verified on a clean copy first.** Worktree
`work/device-sessions-release-20261202` at `3a7270d` plus the 27 changed
files; its tree hash matched the working checkout. Receipts are in
`work/device-sessions-release-verify-20261202/`.

- Server in Docker with a disposable SQL Server: 1,007 API tests and 163
  migrator tests, none failed or skipped.
- App: 35 Watch Swift tests, `npm run verify` with 1,459 checks, the two
  infrastructure Node tests and the four browser suites, none failed or
  skipped. The figure 1,460 written earlier in this section was a miscount;
  the earlier and later logs list the same per-suite totals.
- The first browser attempt failed at "signed-out users see no family entry"
  because `npm run export:web` reused a Metro cache entry that carried the
  production configuration. The same export with `--clear` passed. No
  assertion was changed. This is the trap already listed in the lessons.
- Not run locally: the PowerShell firewall lifecycle test. It ran in CI.

**Published.** Commit `82495e5d22ec5bb6f03dcd1afdd154138c2cbe77`, parent
`3a7270d`, tree `a8e618467b1588388a88f7200884f453c900c361`, pushed to
`feature/family-invitations` at 20:10:43 as a fast-forward.

- The GitHub plugin is in the catalog but not enabled. The session's
  permission check refused the first command-line push for that reason; the
  owner then wrote "allow push" and a one-off command-line `git push` was used
  (GitHub CLI credential helper, no sign-in window).
- [Family sharing CI run 46734739908](https://github.com/github4me/my-little-days/actions/runs/46734739908)
  passed both jobs.
- Not published: `.impeccable/`, `.codex/` and `.github/hooks/`. The staged
  changes were scanned for secrets and private contact details first.

**Deployed.** [Release run 46734767868](https://github.com/github4me/my-little-days/actions/runs/46734767868),
`database_bootstrapped=true`, `adopt_ef=false`, all five jobs succeeded on
the first attempt.

- Migration: the job printed `Pending database scripts: 1` with
  `0020_DeviceSessions.sql`, applied it, then printed
  `Pending database scripts: 0` at 20:22:05.
- API: the deploy job finished at 20:23:14. The new build began answering
  between 20:24:26 and 20:24:41.
- Checked without signing in. Before (20:11:13): `POST /v1/device-sessions`
  and `POST /v1/device-sessions/token` returned 404. After: the start, token,
  verification and revoke routes return 401, `/health/live` and
  `/health/ready` return 200, `/v1/me` returns 401, and a made-up `lda1.`
  bearer on `/v1/me` returns 401 `unauthorized` (not 503).

**Switched on.** `DeviceSessions__Enabled=true` was added to
`little-days-api-522fpstfbtds2` at 20:26:34. Receipts are in
`work/device-sessions-enable-20261202/`.

- How: `enable.cjs` signed in with a Microsoft device code that the owner
  approved in their own browser (the page names "Microsoft Azure CLI"). The
  token stayed in the script's memory.
- Change: 31 app settings before, 32 after; every other name and value was
  read back unchanged. The other four `DeviceSessions__*` values are not set,
  so the defaults apply (365 days, 15 minutes, 10 minutes, 10 devices).
- Restart: `health-watch.cjs` checked liveness then readiness every 10
  seconds, one request at a time, from 20:26:50 to 20:38:47. All 71 rounds
  returned 200, so no outage was seen and the moment the new setting took
  effect could not be observed from outside. Afterwards an unauthenticated
  `POST /v1/device-sessions` returned 401 with `WWW-Authenticate: Bearer`.
- This cannot be proven from outside: with the feature on or off, a request
  without a valid session gets 401. Only a signed-in phone on 0.2.19 (111) or
  later can show that sessions are being issued.

**TestFlight 0.2.19 (111).** Evidence: `work/device-sessions-testflight-111/`.

- Frozen source: tree `925175dfed82a2e3cbd20a31984493f4459101aa`, the
  released 0.2.18 (110) tree `4bd77e8` plus the 10 app and test files of the
  commit above and the three version files. No native file, plugin or
  dependency changed. `app-111-source.tar.gz` holds the source.
- Tested on that tree: `npm ci`, `npm run verify` with 1,459 checks, 20 widget
  tests and 11 Swift tests, none failed or skipped.
- Built locally from 19:59: `eas build --local` (eas-cli 24.8.0), production
  profile, managed credentials downloaded for this run only; no Expo cloud
  build. IPA `artifacts/MyLittleDays-0.2.19-111.ipa`, SHA-256
  `2d3dc6eef61acf43888594501dea9d2f35f534bc26df3518e6c26de0f4a53583`.
- Inspected before upload: three targets at 0.2.19 (111), store signed with
  the same profiles, entitlements identical to the released 110 IPA,
  production API, tenant, client and scope embedded, demo off, OTA off, and
  the device session routes, Keychain entry name and verification outcomes
  present in the signed bundle. Temporary signing copies removed.
- Uploaded: Apple validation passed with the known notice (from April 2027
  uploads need the iOS 27 SDK). Delivery and build ID
  `1794a0ee-42d7-46e7-900f-8640a6be05b3`, 20:09:41.
- Apple processed: VALID and IN_BETA_TESTING by 20:13:10 in the two existing
  internal groups (Early Birds, Team (Expo)). Tester notes written in en-AU
  and zh-Hans and read back. External testing is READY_FOR_BETA_SUBMISSION and
  was not submitted. No App Review submission was created; 0.2.18 remains the
  public version.
- Order: the IPA was built and uploaded while the push was waiting for the
  owner. The commit and its tree did not change afterwards.

**Privacy policy, read on 2 December 2026, not changed.**
`docs/app-store/privacy-policy.md` says the service processes the account
identifier, timestamps and synchronisation identifiers to authenticate users,
and that hosting keeps operational and security information. The session
record (account identifier, creation, verification and last-use times, and
hashes of the device's tokens) does not make any of that false, but it is not
named. A sentence naming it is recommended and is the owner's decision,
because the policy is a public document.

**Outstanding.**

- Nothing is verified on a phone: staying signed in past 24 hours, the email
  confirmation before an irreversible action in both appearances and with
  VoiceOver, sign-out while offline, and a reused credential.
- No signed-in request against the live API has been observed, so SQL-backed
  session creation in production is unconfirmed.
- Public users get nothing until a build with this change passes App Review;
  0.2.19 (111) is internal TestFlight only.
- The app has no "sign out of other devices" control (declined for now).
- Rows of a deleted account stay as revoked rows (account identifier, times
  and hashes); nothing removes them later. Decide whether to delete them at
  account deletion or by a periodic cleanup.
- Earlier items still open: two-phone refresh acceptance for 0.2.18, the
  0.2.17 Lock Screen checks, and the intermittent demo browser test race
  (it did not occur in this release).

### Documentation pushed and 0.2.19 (111) submitted to App Review, 2 December 2026

At the owner's request ("allow push; if not yet, push for Apple review"). Times
are UTC on 2 December 2026 (add 11 hours for Melbourne).

- The deployment record above was committed in a clean worktree as
  `3c49c6886a17f325eaaeb6d4b62ab095ce446db6` (documentation only) and pushed
  to `feature/family-invitations` at 05:53:40 as a fast-forward from
  `82495e5`. The first attempt was refused by the session's permission check
  because the GitHub plugin is not enabled; the owner allowed a one-off
  command-line push.
- App Review: `work/device-sessions-review111/operator.cjs`, adapted from the
  0.2.18 operator. Preflight confirmed build 111 is VALID, App Store
  eligible, not expired, the newest upload and backed by the receipts and IPA
  inspection above. Version 0.2.19 (`9b85ac8b-5a3c-4364-b057-f3546fb705a7`)
  was created with release type AFTER_APPROVAL (automatic release, as chosen
  for 0.2.18), description, keywords, URLs, screenshots and review contacts
  copied unchanged from 0.2.18, new What's New and review notes
  (`whats-new.txt`, `review-notes.txt`), build 111 attached. Review submission
  `0b1aa438-b17d-4956-be53-4ff9f6f4852f` was submitted at 05:56:10 and read
  back as WAITING_FOR_REVIEW.
- The review notes tell Apple about the session record kept per phone. The
  public privacy policy was not changed (see above).
- If Apple approves, 0.2.19 is released automatically. Nothing has yet been
  verified on a phone, so a problem found by testers after approval would
  need a further build.

### Android 0.2.19 (versionCode 4) direct-install APK, 2 December 2026

At the owner's request ("build the prod version for .apk"). Built locally with
the Android SDK, JDK 17 and Gradle on this Mac; no Expo cloud build. Receipts
and scripts are in `work/android-0.2.19-4/`.

- Source: the archive frozen for iOS 0.2.19 (111), tree
  `925175dfed82a2e3cbd20a31984493f4459101aa`; all 322 source files matched
  their recorded hashes. That tree already has the Android settings
  (`allowBackup=false`, blocked `SYSTEM_ALERT_WINDOW`) and `expo-system-ui`
  57.0.4, so no overlay was applied. Only the Android `versionCode` was set
  (4; 0.2.15 was 3).
- Build: clean `npm ci`, Android-only prebuild, `assembleRelease` for
  arm64-v8a and x86_64, successful in 5 minutes 18 seconds, with the public
  production settings from `scripts/android-play-prepare.cjs` and
  `EXPO_NO_DOTENV=1`.
- Checked (`verify-apk.cjs`): package `com.littledays.babylog`, version
  0.2.19, versionCode 4, min SDK 24, target SDK 36, not debuggable, backup
  off and SecureStore excluded from backup rules, OTA off, no overlay, camera,
  microphone, billing or advertising ID permission, production API, tenant,
  client and scope in the Hermes bundle, demo off, device session markers
  present, 38 native libraries with 16 KiB page alignment.
- Signed (`sign-release.py`): re-signed with the existing private release key
  (alias `my-little-days-release`, password in the login Keychain); the
  script refuses any other certificate. Release certificate SHA-256
  `99bc42777b974441958ad663e13aa89218936856fabbe1e2d11838be2153f92b`, the
  same as 0.2.15 (3), so it can update that install. APK Signature Scheme v2
  verified, one signer, 16 KiB zip alignment, and every non-signature entry
  identical to the checked build.
- Output: `artifacts/My-Little-Days-0.2.19-4-Android-Release.apk`, SHA-256
  `2f4a5d0c8573a79e49400842da05c5db2342a60a4b89cd6d53e44ea4a2721f45`,
  58,126,380 bytes. The test-signed copy
  `My-Little-Days-0.2.19-4-Android-Test.apk` was kept beside it and must not
  be distributed.
- Installed on 2 December 2026 at 19:39 AEDT by USB on the Redmi Note 9 Pro
  (Android 12). The package was absent, with no retained data, so this was a
  fresh install. The installed APK read back with the same SHA-256, version
  0.2.19, versionCode 4. A cold start displayed the main screen in 662 ms
  with no crash entry. The owner then opened the family sign-in on the
  phone; staying signed in and the rest of family sharing are not yet
  checked on Android.
- Not done: not uploaded to Google Play (Play needs
  an AAB and a separate upload key). The build stage folder with
  `node_modules` and the Gradle output was left in
  `work/android-0.2.19-4/stage-*` for reruns.

### Expo push sending token created, 8 December 2026

Preparation for silent push (family updates in the background). No Azure
setting, server switch or app build was changed.

- Location: **expo.dev → expo4chao → Account settings → Access tokens**.
- The owner added the robot user `family-push-sender` and created its token
  `azure-family-api` (created 8 December 2026 10:14 AEDT, Active, not used
  yet). The token value is kept only in the owner's password manager; it is
  not in chat, source, artifacts or Azure.
- The owner switched on **Enhanced security for push notifications** on the
  same page (read back as on). From now on Expo refuses any push request
  without a valid access token. Nothing is affected today because every
  `Push__*` switch on the API is off and nothing is sent.
- Read back on 8 December 2026: the robot shows the role **Developer**. Lower
  it to the lowest role through the robot's menu → **Edit robot**, because
  the token is only needed for sending. If Expo then refuses sends with that
  role, raise it one step; do not create a personal access token instead.
- Not done: putting the token into `Push__AccessToken` on
  `little-days-api-522fpstfbtds2` (this restarts the API and belongs to the
  rollout steps), and the Android Firebase setup.
- Revocation: delete the token under the robot on the same page, then clear
  `Push__AccessToken`. While enhanced security is on, a missing or revoked
  token stops every push.

### Azure push sender settings for silent push, prepared 8 December 2026

Owner step. All push switches stay off, so saving these values sends nothing.
Follow the existing practice for server secrets: encrypted App Service
application settings, no Key Vault or other paid secret service.

1. Location: [Azure portal](https://portal.azure.com), infrastructure tenant
   `7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
   `4768a858-f23f-4a39-bb64-eabc9c142627` → **App Services →
   little-days-api-522fpstfbtds2 → Settings → Environment variables → App
   settings**. Resource group `my-little-days-pilot-rg` (legacy name,
   production data).
2. Make the encryption key on the Mac in Terminal: `openssl rand -base64 32`.
   Copy the 44-character output into the password manager first (it must never
   change once phones register; losing it makes stored push tokens unreadable),
   then into the portal. Do not paste it into chat, files or logs.
3. Add or update, then select **Apply** once for all of them:

   | Name | Value |
   | --- | --- |
   | `Push__ProjectId` | `a5210f78-8729-46d4-82a4-7d1d40d30ac6` |
   | `Push__Environment` | `production` |
   | `Push__TokenEncryptionKey` | the key from step 2 |
   | `Push__AccessToken` | the Expo robot token `azure-family-api` from the password manager |
   | `Push__AllowAllUsers` | `false` |
   | `Push__AllowedUserIds__0` | Object ID of the owner's own account |

   Owner decision, 8 December 2026: one test phone only. The cohort limits who
   **receives** silent pushes (and who may register), not who makes changes,
   so the owner's iPhone is woken by changes any other family member makes on
   any app version. Widen later with `Push__AllowAllUsers=true`.

   Object IDs: customer tenant `deab2578-7cd3-4152-b5db-f430d6b638f8` →
   **Microsoft Entra ID → Users →** the account → **Object ID**. Not the app
   registration client ID or an Azure admin ID.
4. Leave `Push__RegistrationEnabled`, `Push__EventCreationEnabled` and
   `Push__DeliveryEnabled` absent or `false`. Do not add
   `Push__BackgroundRefreshEnabled` yet; it arrives with the silent push
   release.
5. Expected result: the API restarts once (about one minute).
   `/health/live` and `/health/ready` return 200 afterwards. Tell the operator
   the names were saved, never the values.

### Silent push implemented locally, not deployed, 8 December 2026

Source only: not committed, pushed, deployed or built. Contract:
[silent background refresh](FAMILY-API-CONTRACT.md#silent-background-refresh-8-december-2026-implementation-not-deployed).

- Tested locally: server in Docker with a disposable SQL Server, 1,013 API
  tests and 163 migrator tests, none failed or skipped; app `npm run verify`
  with 1,465 checks, none failed or skipped. No database migration.
- Native change: `expo-task-manager` 57.0.24 added; `UIBackgroundModes` is
  `remote-notification` only (the task manager's `fetch` mode is removed by
  `plugins/without-background-fetch.js`). Needs a new iOS build; an OTA cannot
  deliver it.
- Order when released: deploy the API (no migration), confirm health, then add
  `Push__BackgroundRefreshEnabled` = `true` beside the values in the previous
  section (only after those are saved and the cohort holds just the test
  accounts), let the API restart, then install the new build on both test
  iPhones. `Push__BackgroundRefreshSeconds` may stay unset (300).
- Expected result: after the new build opens once while signed in to the
  family, a change by one test account makes the other test iPhone's widget
  and Today update without opening the app, also while that phone is locked
  (after its first unlock since starting).
- Keychain (owner decision, 8 December 2026): family sign-in, push and
  deletion records move to after-first-unlock under new item names, so the
  refresh also works while the phone is locked. After installing the new
  build, open it once while unlocked so older records move. Tests: 1,470 app
  checks, none failed or skipped.
- Device checks still needed: stays signed in after the update and after a
  restart (no new email code), sign-out while locked does not come back,
  app in background, locked phone, app swiped away (iOS does not wake a
  force-quit app), Low Power Mode, and before the first unlock after a
  restart (nothing can be read then; the next open refreshes).
- Turning it off: set `Push__BackgroundRefreshEnabled` to `false`. Phones
  revoke their registration the next time they open.

### Silent push server deployed with the switch off, 8 December 2026

At the owner's request ("放行, deploy"). Times are UTC on 8 December 2026
(AEDT is 11 hours ahead).

- Verified on a clean worktree `work/silent-refresh-release-20261208` at
  `3c49c68` plus the 40 changed files, every step of the CI workflow: Watch
  35 tests, `npm run verify` 1,470 checks, the four browser suites, the two
  infrastructure Node tests (7), and in Docker 1,014 API and 163 migrator
  tests, none failed or skipped. A first Docker run hung because Docker
  Desktop answered 500; it was restarted and the suite rerun. One new test
  had miscounted the earlier request's fields (12, not 13); the test was
  corrected, not the code. Receipts: `work/silent-refresh-release-verify-20261208/`.
- Published: commit `d74a09ced74546dc164675ce470bf47bfcd73c07` (tree
  `b23cba030b0d5ed4365fc2b16270a7955a49b143`, parent `3c49c68`), pushed to
  `feature/family-invitations` as a fast-forward with a one-off command-line
  `git push` (the GitHub plugin is still not enabled). Not published:
  `.impeccable/`, `.codex/`, `.github/hooks/`. The staged diff was scanned for
  secrets and private contact details. The main checkout was then moved to
  this commit with its files unchanged.
- [Family sharing CI run 47973161901](https://github.com/github4me/my-little-days/actions/runs/47973161901) passed.
- Deployed: [release run 47973220942](https://github.com/github4me/my-little-days/actions/runs/47973220942),
  `database_bootstrapped=true`, `adopt_ef=false`, all five jobs succeeded on
  the first attempt. `Pending database scripts: 0` (no migration). The deploy
  job finished at 02:56:43.
- Checked without signing in: `/health/live` and `/health/ready` stayed 200;
  `/v1/me` answered 503 from 02:57:18 to 02:58:26 while the new container
  started, then 401 from 02:58:47 onwards, as did `/v2/push/capabilities`.
  `POST /v1/device-sessions` returns 401 with `WWW-Authenticate: Bearer`.
- Not observable from outside: the silent refresh code path. It stays
  inactive until `Push__BackgroundRefreshEnabled=true`; no app setting was
  changed. The child deletion endpoint no longer requires a recent email
  verification from now on, for every app version.
- Next: the owner saves the Azure push settings (section "Azure push sender
  settings for silent push"), then build 112 with the new native code.

### Silent push rollout decision, 8 December 2026

Owner decision: roll out to every account directly instead of a test cohort.
This replaces the cohort rows in "Azure push sender settings for silent push".

- Save in one Apply, at **App Services → little-days-api-522fpstfbtds2 →
  Settings → Environment variables → App settings**: `Push__ProjectId`,
  `Push__Environment`, `Push__TokenEncryptionKey`, `Push__AccessToken`,
  `Push__AllowAllUsers` = `true`, `Push__BackgroundRefreshEnabled` = `true`.
  No `Push__AllowedUserIds__*`. `Push__RegistrationEnabled`,
  `Push__EventCreationEnabled` and `Push__DeliveryEnabled` stay off.
- Why it is safe before any app release: only builds containing commit
  `d74a09c` (112 or later) register for silent refresh. Earlier builds only
  revoke, and old alert registrations (category mask above 0) are never sent
  a silent push. Until such a build is public, only TestFlight phones running
  it can receive anything.
- Expected result: one restart of about a minute; health 200; signed-in
  requests 401 without a token. `GET /v2/push/capabilities` for a signed-in
  account then reports `backgroundRefreshEnabled: true`.
- Gates before the App Store release: a device check of build 112 on the
  iPhone 11 (still signed in after the update and after a restart, sign-out
  while locked stays signed out, refresh while locked), and an owner-approved
  privacy policy sentence (the policy says family push is disabled; it would
  now cover every family member's iPhone push address, sent through Expo and
  Apple, with no record content).
- Off switch: `Push__BackgroundRefreshEnabled` = `false`; phones revoke on the
  next open.
- Applied 8 December 2026 at 03:39:39 UTC by
  `work/silent-push-settings-20261208/apply.cjs` (device code approved by the
  owner): `Push__ProjectId`, `Push__Environment=production`,
  `Push__AllowAllUsers=true`. 32 settings before, 34 after; every other name
  and value read back unchanged; all push switches were off before and after.
  Afterwards `/health/ready` 200 and `/v1/me` 401. Still to be entered by the
  owner in the portal, in one Apply: `Push__TokenEncryptionKey`,
  `Push__AccessToken`, `Push__BackgroundRefreshEnabled=true`.
- Owner entered the two secrets and `Push__BackgroundRefreshEnabled=true` in
  the portal on 8 December 2026. Read-only check at 03:55 UTC (names and
  switches only, no secret values read out): 37 settings;
  `Push__TokenEncryptionKey` and `Push__AccessToken` present;
  `Push__BackgroundRefreshEnabled=true`, `Push__AllowAllUsers=true`,
  `Push__RegistrationEnabled`, `Push__EventCreationEnabled` and
  `Push__DeliveryEnabled` false. `/health/ready` 200 and `/v1/me` 401 from
  03:53:47 UTC. Silent refresh is on in production; no phone receives it
  until a build containing `d74a09c` (112 or later) registers.

### TestFlight 0.2.20 (112): silent refresh build, 8 December 2026

Evidence: `work/silent-refresh-testflight-112/`.

- 0.2.19 (111) passed App Review and is `READY_FOR_SALE` (checked 04:10 UTC
  on 8 December 2026), so the device session release is public.
- A first attempt as 0.2.19 (112) built and passed inspection but Apple's
  validation refused it (90062: 0.2.19 is already approved). Nothing was
  uploaded; its files are kept in `attempt-0.2.19-rejected-version/` and must
  not be distributed.
- Frozen source: tree `e189d48a1faa284d161cb720adc48d49310a8c2b`, the 111
  tree `925175d` plus the 22 reviewed app files of commit `d74a09c` and the
  three version files (590 files, 25 changed). Tested on that tree: `npm ci`,
  `npm run verify` with 1,470 checks, 20 widget tests and 11 Swift tests,
  none failed or skipped.
- Built locally with `eas build --local` (eas-cli 24.8.0), production profile;
  no Expo cloud build. IPA `artifacts/MyLittleDays-0.2.20-112.ipa`, SHA-256
  `04395f34241555f564adfdb436af0024c9c93701136fdb849c82b1019eefeb93`.
- Inspected before upload: three targets at 0.2.20 (112), store signed,
  entitlements identical to the released 110 IPA, production configuration,
  OTA and demo off, `UIBackgroundModes` exactly `remote-notification`,
  expo-task-manager 57.0.24 autolinked, silent refresh and after-first-unlock
  markers present. Temporary signing copies removed; managed credentials
  unchanged.
- Apple validation: no errors, the known 90725 SDK notice. Uploaded as
  delivery `b6bf0ad7-f53a-4663-a27a-589536587efb`; VALID and IN_BETA_TESTING
  by 04:27:58 UTC in Early Birds and Team (Expo). "What to Test" written in
  en-AU and zh-Hans and read back. No external testing, no App Review.
- Not yet device-verified: still signed in after updating and after a
  restart, refresh while locked, sign-out while locked staying signed out.
  Not yet done: the privacy policy sentence (owner decision) before any App
  Review submission.

### Lock Screen "Woke up" two-press confirmation, implemented locally, 8 December 2026

Owner request: the sleep Live Activity's Stop button is too easy to press by
mistake. Apple allows only buttons and toggles in a Live Activity (no slide or
hold), so the first press now only turns the button amber with "Confirm?" for
5 seconds, with a thin bar that drains to show the time left (a system timer
view: Apple caps Live Activity animations at 2 seconds, so a slow colour fade
is not possible). A second press at least half a second later ends the sleep;
an unanswered question goes back to the blue button. Owner approved the
countdown design on 8 December 2026.

- Files: `modules/watch-bridge/ios/SleepActivityAttributes.swift` (optional
  `confirmUntil`), `SleepActivityModel.swift` (press decision),
  `SleepLiveActivity.swift` (ask, expire with a short background task, keep
  the question across the app's own publication), `widgets/SleepActivityWidget.swift`
  and the 12 `Localizable.strings` files.
- Tested: Swift model tests (two new), 20 widget tests, `npm run verify` with
  1,470 checks, and a type-check of the bridge and widget sources against the
  iOS simulator SDK. Design drawings: `artifacts/previews/sleep-confirm-design.png`
  and `artifacts/previews/sleep-confirm-countdown-design.png`.
- A development device build 0.2.20 (112.1) was built
  (`work/sleep-confirm-device-20261208/`) but not installed: the iPhone 11
  was locked (CoreDevice 12040, developer disk image not mounted). The owner
  then asked for TestFlight instead.
- Not verified on a device: the real banner in both appearances, the time the
  system takes to redraw after the first press, the button going back after
  6 seconds when the app was not running, VoiceOver ("Confirm woke up"),
  Dynamic Island, Always-On display and Night Mode tinting.

### TestFlight 0.2.20 (113): two-press Woke up, 8 December 2026

At the owner's request ("push to testflight"). Evidence:
`work/sleep-confirm-testflight-113/`.

- Source commit `5fef6999be3a6c953f4c14fb51d841148c7785c5` (parent
  `d74a09c`), made on the clean worktree `work/sleep-confirm-release-20261208`.
  Committed locally only; not pushed to GitHub at the time of this build, so
  CI has not run on it.
- Frozen tree `e70eb862fefc6dc3742bc8285a129dedaae385b8`: build 112's tree plus
  the 18 reviewed files and the staged build number (590 files, 19 changed).
  Tested on that tree: `npm ci`, `npm run verify` with 1,470 checks, 20 widget
  tests and 13 Swift tests, none failed or skipped.
- Built locally (`eas build --local`, no Expo cloud build). IPA
  `artifacts/MyLittleDays-0.2.20-113.ipa`, SHA-256
  `b326ce6aa3427f76f7e35dfa34ddfd0e6e865803e5f4ece8aeac670326420cd1`.
  Inspected: three targets at 0.2.20 (113), store signed, entitlements
  identical to the released 110 IPA, `UIBackgroundModes` exactly
  `remote-notification`, the confirmation state in the phone and widget
  executables, and both confirm strings in all 12 widget languages. Temporary
  signing copies removed; managed credentials unchanged.
- Apple validation: no errors, the known 90725 notice. Delivery
  `bfb44575-1236-42e3-81cc-1a35db1cf2f4`; VALID and IN_BETA_TESTING by
  06:59:17 UTC in Early Birds and Team (Expo); "What to Test" in en-AU and
  zh-Hans read back. No external testing, no App Review.
- Not device-verified: the amber state and countdown bar on a real Lock
  Screen, the return to blue after 5 seconds when the app was not running,
  VoiceOver, Always-On display and Night Mode, plus everything listed for 112.

### Silent push visibility: logs, receipts and the Today line, implemented locally, 8 December 2026

Owner chose all three. Source only: not committed, deployed or built.

- **Server log (needs the API deployed):** one line per send round and one per
  receipt check, counts only, category `LittleDays.FamilyApi.BackgroundRefreshSender`.
  To read it: Azure portal, infrastructure tenant →
  **little-days-api-522fpstfbtds2 → Monitoring → App Service logs** →
  Application logging **File System**, Level **Information**, Quota 35 MB,
  Retention 3 days → Save (restarts nothing). Then **Monitoring → Log stream**.
  Expected after a family change: `Silent refresh push: 1 devices, 1 accepted
  by the provider, 0 no longer installed, 0 failed.` and about 15 minutes later
  `Silent refresh receipts: 1 checked, 1 accepted by Apple, ...`. The last
  recorded state of Application logging was Off; check it before relying on
  the stream. Turn it back off when testing ends if preferred.
- **Today line (needs a new app build):** "后台更新 HH:MM" / "Background update
  HH:MM" beside the updated time, for a day after a background refresh.
- Tested: 1,471 app checks; in Docker 1,015 API and 163 migrator tests; none
  failed or skipped.

### Published, deployed and TestFlight 0.2.20 (114), 8 December 2026

At the owner's request ("放行": push, deploy and build 114). Times UTC.

- Verified on the clean worktree `work/sleep-confirm-release-20261208` (commits
  `5fef699` and `d7356c0` on `d74a09c`), every CI step: Watch 35 tests,
  `npm run verify` 1,471 checks, the four browser suites, the two
  infrastructure Node tests (7), and in Docker 1,015 API and 163 migrator
  tests, none failed or skipped. Docker Desktop answered HTTP 500 once again
  and was restarted; the interrupted run was discarded and rerun from scratch.
  Receipts: `work/sleep-confirm-release-verify-20261208/`.
- Published: `d74a09c..d7356c0` to `feature/family-invitations` as a
  fast-forward with a one-off command-line `git push` (GitHub plugin still not
  enabled). [CI run 48013836939](https://github.com/github4me/my-little-days/actions/runs/48013836939) passed.
- Deployed: [release run 48013869063](https://github.com/github4me/my-little-days/actions/runs/48013869063),
  all five jobs succeeded on the first attempt; `Pending database scripts: 0`;
  deploy job finished 07:57:49. `/health/ready` 200 and `/v1/me` 401 from
  08:02:41. The new log lines appear only once Application logging is on (see
  "Silent push visibility" above); not yet observed.
- TestFlight 0.2.20 (114), evidence `work/background-line-testflight-114/`:
  frozen tree `4f7adf435159056d22a3bf19d852a8b4b0f6466a` (113's tree plus the
  11 app files of `d7356c0` and the build number; 593 files, 12 changed),
  verified with 1,471 checks, 20 widget and 13 Swift tests. Built locally; IPA
  SHA-256 `5bb13fab7c904a5ee972c3983fd4e2e13adb22a401849ead3e601e95631dc0de`;
  inspection passed (store signed, entitlements as released, background mode
  `remote-notification` only, confirm button and background-line markers).
  Validation: the known 90725 notice only. Delivery
  `2a0114a3-330c-47bb-97ae-52cdbee14a60`.
- Apple: VALID and IN_BETA_TESTING by 08:16:40 in Early Birds and Team
  (Expo); "What to Test" in en-AU and zh-Hans read back. No external testing,
  no App Review. Not device-verified: the Today "Background update" line, the
  two-press Woke up, silent refresh while locked, staying signed in.

### Privacy policy published and 0.2.20 (114) submitted to App Review, 8 December 2026

At the owner's request ("publish then submit"). Times UTC.

- Privacy policy: `github4me/my-little-days-privacy` commit
  `0ba78c91ca731bd43569a67cba6a8bbc328de75e` (parent `facc9b3`), pushed to
  `main` with a one-off command-line push. Only `docs/privacy/index.html`
  changed: effective date 8 December 2026; "Visible family-entry
  notifications are currently disabled"; new paragraphs "Background updates for
  family sharing (iPhone)" and "Staying signed in"; Expo (650 Industries, Inc.,
  United States) added as the push relay and to the provider links. Pages run
  48035573294 succeeded; the live page returned 200 with the new text and
  without the old "push-notification feature is currently disabled" sentence.
  The same text is in this repository's `docs/app-store/privacy-policy.md`.
  App Store privacy labels unchanged (Device ID for app functionality already
  declared).
- App Review: operator `work/background-refresh-review114/`, version
  `46d91217-1fdb-4a81-b3de-b0526ed4d39f`, build 114
  (`2a0114a3-330c-47bb-97ae-52cdbee14a60`), release AFTER_APPROVAL (automatic
  release), listing, screenshots and contacts copied from 0.2.19. Submission
  `bd72b678-2a05-4553-a70e-cb57b09d448c` submitted at 10:05:14 as
  WAITING_FOR_REVIEW. 0.2.19 (111) stays public until approval.
- Still not device-verified before submission: the Keychain move (staying
  signed in after the update), silent refresh while locked, the two-press
  Woke up and the Today background line.

### 0.2.20 approved; sleep card night-sky band and track, TestFlight 0.2.21 (115), 9 December 2026

At the owner's request ("do a and b and push to test flight"), after design
options A (night-sky header) and B (sleep track) were shown as drawings
(`artifacts/previews/sleep-card-fancy-options.png`). Times UTC.

- App Store at 04:23: 0.2.20 READY_FOR_SALE (approved and released
  automatically), so this build uses 0.2.21. 0.2.20 (114) is public.
- Change (local commit `489de437b671cd858c90ec9d2a0630aa2804f47b`, not pushed):
  the Lock Screen sleep Live Activity gains an indigo band with a cloud edge
  ("正在睡觉 · 12:11 入睡"), a larger timer beside the unchanged two-press Woke
  up button, and a system-filled bar (one tick per hour, 3 hours by day and 12
  at night, longer than the usual sleep when known, at most 12). An amber mark
  shows the child's usual sleep length: the median of the last 14 days of their
  own finished sleeps (10 minutes to 16 hours), separately for day (07:00 to
  19:00 local) and night starts, rounded to 5 minutes, shown only with at least
  three. The app publishes it as `widgetUsualDaySleepMinutes` /
  `widgetUsualNightSleepMinutes` in the phone widget context only (never the
  Watch); the Live Activity state gains `usualMinutes`. Text sizes xLarge and
  above drop the caption, xxLarge and above the track. Non-Chinese languages
  keep the existing English sleep-card wording.
- Checked: the real widget code rendered on the Mac in both appearances, at 371
  and 392 points, for running, confirming, no-history, night, ended, needs-app
  and larger-text states (system timer bars drawn as static stand-ins).
- TestFlight 0.2.21 (115), evidence `work/sleep-card-testflight-115/`: frozen
  tree `774df73dab7812fd58275db4e087b3d14a63cdde` (114's tree plus 24 reviewed
  files and the three version files; 593 files, 27 changed), verified with
  1,472 checks, 20 widget and the sleep-card Swift tests. Built locally; IPA
  SHA-256 `9e74d810c59dfd78545c247fe9867e61af301f28f49d4a0ecb1f0961bfd584c2`;
  inspection passed (store signed, entitlements as released, runtime 0.2.21,
  sleep-card markers). Temporary signing copies removed; managed Expo
  credentials unchanged. Validation: the known 90725 notice only. Delivery
  `f339c564-59af-4679-ac8d-bc5f91550b94`.
- Apple: VALID and IN_BETA_TESTING by 04:42:51 in Early Birds and Team (Expo);
  "What to Test" in en-AU and zh-Hans read back. No external testing, no App
  Review. Not device-verified: the new card on the Lock Screen, Always-On,
  StandBy (including Night Mode), Dynamic Island, VoiceOver, the usual-sleep
  mark with real records, and the Live Activity's height limit at larger text
  sizes.
- App Review, 10 December 2026 (09:11 AEDT, 22:11 UTC on 9 December), evidence
  `work/sleep-card-review115/`: preflight matched build 115 to the frozen tree,
  IPA hash, 1,472 checks and Apple's VALID, app-store-eligible build. Version
  0.2.21 (`5ee865c3-f2ba-444f-8dd3-645bc6931da4`) created with the en-AU
  listing, 13 screenshots and review contacts copied unchanged from public
  0.2.20; only What's New and the review notes are new. Build 115 selected,
  release type AFTER_APPROVAL (goes public automatically once approved), review
  submission `5f022781-59b7-48e3-b432-0637c0895ce4` read back as
  WAITING_FOR_REVIEW. The device checks listed above are still outstanding and
  would ship to the public on approval.

### Silent push never reaches Expo: `Push__AccessToken` has one extra character, found 10 December 2026

Diagnosis only; nothing was changed on Azure, Expo or the API.

- Symptom: no background updates on the owner's phone, and **expo.dev →
  expo4chao → My Little Days → Push notifications** shows no pushes sent.
- Evidence, App Service `little-days-api-522fpstfbtds2` container logs (Kudu
  `/api/vfs/LogFiles/*_default_docker.log`, 8 to 10 December 2026): the sender
  runs, and every attempt that has a device ends
  `Silent refresh push: 1 devices, 0 accepted by the provider, 0 no longer
  installed, 1 failed (provider_rejected)`. Lines with `0 devices` are changes
  made by the only registered account itself, which is never woken for its own
  change (by design).
- `provider_rejected` is any refused HTTP answer from Expo. Expo answers an
  unknown bearer token with HTTP 401 (`The bearer token is invalid`), checked
  with a made-up token.
- **expo.dev → expo4chao → Account settings → Access tokens**: robot
  `family-push-sender`, token `azure-family-api`, Active, value shown as
  `wIENy*****`, **Last used: Not used yet**. Enhanced security is on.
- The app setting `Push__AccessToken` (shape only, value not displayed or
  copied): 41 characters, no spaces or quotes, and the Expo prefix starts at
  the second character. The real token is 40 characters, so one stray
  character sits in front of it.
- The message format is not the problem: Expo documents `contentAvailable` as
  the current field (`_contentAvailable` is the deprecated spelling).
- Fix (owner, secret entry): **Azure portal → App Services →
  little-days-api-522fpstfbtds2 → Settings → Environment variables → App
  settings → `Push__AccessToken`**: delete the first character, or paste the
  token again from the password manager (40 characters, begins `wIENy`),
  then **Apply** and **Confirm**. This restarts the API.
- Verify: after another family member records something, the log shows
  `1 accepted by the provider`, about 15 minutes later
  `Silent refresh receipts: 1 checked, 1 accepted by Apple`, the token's
  **Last used** on expo.dev is no longer "Not used yet", and Today shows
  "Background update HH:MM". A phone is not woken for changes made by its own
  account, and a silent push shows no banner.
- Follow-up worth doing in code: log the HTTP status class (401 or 403 as
  `provider_unauthorized`) so a wrong token is named in the log.
- 10 December 2026, 21:31 AEDT (10:31 UTC): the owner corrected
  `Push__AccessToken`. Read back by shape only: 40 characters, Expo prefix at
  the start. The API restarted; `/health/ready` 200 and `/v1/me` 401 at
  10:32:59 UTC. Not yet confirmed: no silent push has been attempted since the
  restart (no other family member has recorded anything), so the log has no
  `accepted by the provider` line yet and the Expo token still reads "Not used
  yet".

### Seasonal app icons switched by `Appearance__SeasonalIcon`, implemented locally, 15 December 2026

Three seasonal icons ship inside the app as iOS alternate icons: Christmas (Santa hat),
New Year (party hat) and Lunar New Year (red cap and lantern). Sources are in
`assets/seasonal/`; `plugins/with-seasonal-icons.js` adds them to the phone target at
prebuild, and `modules/seasonal-icon` switches them. Apple does not let an app download
icons, so a new season needs an app release; choosing between the bundled ones does not.

How it works:

- The API serves `GET /app/appearance` with no sign-in, SQL or identity:
  `{"seasonalIcon":"christmas"}` or `{"seasonalIcon":null}`. It is exempt from the
  shared anonymous rate limit so app starts cannot use up the invitation page's budget.
- The app asks when it starts and when it returns to the foreground, at most every
  30 minutes, and sends nothing about the person. Offline or on any error it keeps the
  icon it has.
- iOS shows its own "You have changed the icon" alert each time the icon changes. It
  cannot be hidden.
- Android and app builds before this change keep the normal icon.

To change the icon (Azure portal, App Service `little-days-api-522fpstfbtds2`,
Settings > Environment variables > App settings):

| Season | Name | Value |
| --- | --- | --- |
| Christmas | `Appearance__SeasonalIcon` | `christmas` |
| New Year | `Appearance__SeasonalIcon` | `newyear` |
| Chinese New Year (shown as "Lunar New Year" before build 118) | `Appearance__SeasonalIcon` | `lunar` |
| Normal icon | `Appearance__SeasonalIcon` | delete the setting, or leave it empty |

Apply restarts the API. Expected result: `GET https://little-days-api-522fpstfbtds2.azurewebsites.net/app/appearance`
returns the new value after the restart; each phone switches the next time the app opens
(or within 30 minutes of returning to it). An unknown or malformed value serves
`null`, so the normal icon, rather than stopping the API.

Status: implemented and tested locally (app unit tests, plugin tests, API settings
tests). Not yet deployed, not yet in an App Store build.

Package vulnerabilities fixed in the same change, 15 December 2026:

- API: NuGet audit error NU1903 on `Microsoft.Bcl.Cryptography` 10.0.2, pulled in by
  `Microsoft.IdentityModel.Tokens` 8.19.2 (GHSA-jhxf-6qff-p2jg, CVE-2026-128145, .NET
  denial of service, published 10 December 2026), failed every restore, so CI and API
  deploys. Pinned 10.0.16 in `LittleDays.FamilyApi.csproj`. `dotnet list package
  --vulnerable --include-transitive` reports none in all four projects; 818 API and
  migrator tests pass locally (SQL tests skipped without a database). The same
  advisory covers the .NET runtime itself (fixed in 10.0.16): the App Service runtime
  is managed by Azure and was not checked here.
- App: `npm audit` went from 27 findings (3 critical, 11 high, 13 moderate) to 3
  moderate. `npm audit fix` moved Expo 57.0.20 to 57.0.34 with its tools; the other
  Expo packages were aligned to match (`npx expo install --check` clean); `expo-mcp`
  (dev only) went to 0.3.1 and is excluded from Expo's version check; overrides pin
  `minimatch` 11 for `@expo/fingerprint` and `glob` 14 for `expo-updates`. `xcode` is
  now 4.0.0, which no longer uses `uuid`; `tests/native-security.mjs` now checks that
  instead.
- Left: `css-what` / `css-select` under `react-native-svg` (moderate). The fixed
  versions are ESM-only and react-native-svg cannot load them; the code is only used by
  `react-native-svg/css`, which the app never imports. The iOS bundle's source map
  contains neither package.

### TestFlight 0.2.22 (116): seasonal icons and package fixes, 15 December 2026

At the owner's request ("once all done, push to testflight with xmas one turned on").
Times UTC. 0.2.21 (115) was READY_FOR_SALE, so this build uses 0.2.22.

- Source, evidence `work/seasonal-icon-testflight-116/`: frozen tree
  `aadcbe95689a1cbad8653d279ab3d52afc55f466`, the released 115 tree plus 20 reviewed
  files from local commit `34942b58ff0e4ba31f07bb26d85ac6a453a53b87` (608 files; 15
  new). The release contract checks that `app.json` only gains the seasonal icons
  plugin and that `package.json` changes only versions and dependencies.
- Verified in the frozen copy after a clean `npm ci`: 1,476 checks, 20 widget and 15
  Swift tests. Built locally (`eas build --local`); IPA SHA-256
  `660325532dad9b99e8371319633d2599de7de0f10ee95e7dd67ee03b1dc2b3f8`. Inspection
  passed: store signed, entitlements equal to released 110, runtime 0.2.22, Expo
  57.0.34, the three alternate icons on the phone app only (Info.plist and
  Assets.car), `SeasonalIconModule` autolinked, `/app/appearance` in the bundle, every
  `minimatch` and `glob` patched. Temporary signing copies removed. Validation: the
  known 90725 notice only. Delivery `bc5a444e-fbfb-4bf1-9c22-5d126e5728cd`.
- Apple: VALID and IN_BETA_TESTING by 05:13 in Early Birds and Team (Expo); "What to
  Test" in en-AU and zh-Hans read back. No external testing, no App Review.
- Christmas turned on, same day, at the owner's request ("do all"; pushed with git
  and the signed-in GitHub CLI because the GitHub plugin was not enabled, "use git"):
  - Pushed `489de43..6240c10` to `feature/family-invitations` (the trusted release
    branch; `489de43` is the already released 0.2.21 sleep card, not pushed before).
  - "Deploy family API and database" run `49469868983` from `6240c10`
    (database_bootstrapped true, adopt_ef false; no SQL, infrastructure or workflow
    change since the 8 December 2026 deploy): validate, both CI suites, migrate and
    deploy all succeeded. `/app/appearance` then returned `{"seasonalIcon":null}`.
  - Azure portal, App Service `little-days-api-522fpstfbtds2`, Environment variables,
    App settings: added `Appearance__SeasonalIcon` = `christmas` (not a slot
    setting), Apply, Confirm. About 05:33 UTC the API returned
    `{"seasonalIcon":"christmas"}`; `/health/ready` 200.
  - To switch back after the season: delete the setting (or set `newyear` /
    `lunar`), Apply, Confirm, and check the endpoint as above.
- Not device-verified: the icon change and the iOS alert, switching back, and
  behaviour after the Expo 57.0.34 update on a real phone.

### Holiday icons become the person's choice (App Review 4.6), build 0.2.22 (117), 15 December 2026

Build 116 switched the icon automatically from the server. App Review guideline 4.6
allows alternate icons only when each change is started by the user, with a setting to
switch back, and rules out "dynamic, automatic, or serial changes", so 116 was not
submitted for review. From build 117:

- More > App icon (iOS only): Default, Christmas, New Year, Lunar New Year, with
  previews. The icon changes only when the person picks one; iOS confirms each change.
- Today: when `Appearance__SeasonalIcon` names a holiday icon the phone is not using,
  a card suggests it ("Try the Christmas icon?") with "Use this icon" and "Not now".
  Nothing changes unless the person taps "Use this icon". Either answer hides that
  icon's card until the same holiday next year (stored on the phone as icon name and
  year only, key `my-little-days.seasonal-icon.dismissed`).
- Checked in the iOS Simulator (iPhone 17e, iOS 26.5, Release build, live API with
  `christmas`): the card showed on Today, "Use this icon" changed the icon with the
  iOS message and the card went away; More > App icon showed Christmas ticked, and
  Default switched back with the iOS message.
- The setting therefore only chooses which icon Today suggests. Clearing it removes
  the card; it never changes anyone's icon back. Build 116 on TestFlight still
  switches automatically while the setting is `christmas`.
- New text is translated into all 12 languages (`src/locales/seasonalIconOverrides.ts`).
- TestFlight 0.2.22 (117), evidence `work/seasonal-icon-choice-testflight-117/`: frozen
  tree `ca88f22436dc8c1cb64794cd2e09cd7850a9f861`, build 116's tree plus 14 reviewed
  files from local commit `bb279f3300ccd8cf4be3e7979cb6ecc259171c79` and the build
  number (614 files; package files unchanged). Verified in the frozen copy: 1,480
  checks, 20 widget and 15 Swift tests. IPA SHA-256
  `0622499fe0a5d2db552b231e0e77ae83342531eeb66c9fe44a7baef2b36cdd88`; inspection
  passed (store signed, entitlements equal to released 110, the three alternate icons,
  the picker, suggestion and dismissal markers in English, Chinese and French).
  Temporary signing copies removed. Validation: the 90725 notice only. Delivery
  `5951c8dc-fd8a-462f-a5b5-1fef570beec4`. VALID and IN_BETA_TESTING by 07:18 UTC in
  Early Birds and Team (Expo); "What to Test" in en-AU and zh-Hans read back. Not yet
  submitted for App Review; not yet checked on a physical iPhone.
- App Review, 15 December 2026, at the owner's request ("push for app review"),
  evidence `work/seasonal-icon-review117/`: preflight matched build 117 to the frozen
  tree, IPA hash, 1,480 checks and Apple's VALID, app-store-eligible build. Version
  0.2.22 (`3cdd8eb3-04c0-47ff-ac8c-bb4c12b4dae8`) created with the en-AU listing, 13
  screenshots and review contacts copied unchanged from public 0.2.21; only What's New
  and the review notes are new. The notes describe the picker, the Today suggestion and
  the unauthenticated `/app/appearance` request, and that every icon change is the
  user's (guideline 4.6). Build 117 selected, release type AFTER_APPROVAL (goes public
  automatically once approved), review submission
  `8cc240b2-c288-48ad-8c74-6d545396121d` read back as WAITING_FOR_REVIEW. Keep
  `Appearance__SeasonalIcon` = `christmas` during review: the notes tell the reviewer
  that Today shows the Christmas suggestion. Build 116 (automatic switching) was never
  submitted.

### Deployments move to `main`, 15 December 2026

At the owner's request ("use main"), new features are developed and deployed from
`main`. Earlier entries in this runbook and in `docs/` that name
`feature/family-invitations` describe how things were at the time.

- `master` had nothing beyond `feature/family-invitations`, so it was fast-forwarded to
  `0341e9a` and renamed to `main` (GitHub: Settings > Branches, or
  `POST /repos/github4me/my-little-days/branches/master/rename`). `main` is the default
  branch.
- Repository variable `FAMILY_INFRA_BRANCH` = `main` (Settings > Secrets and variables >
  Actions > Variables). Both deploy workflows run only from that branch.
- Environments `family-database`, `family-pilot`, `family-infra` and
  `family-infra-preview` (Settings > Environments > Deployment branches and tags) allow
  only `main`.
- Branch protection on `main`: force-push and deletion blocked, also for admins. No
  required reviews or status checks, so direct pushes still work.
- Azure needed no change: the workflows sign in with OIDC subjects tied to the
  environment (for example `...:environment:family-database`), not to a branch.
- Proven by "Deploy family API and database" run `49496895899` from `main` at
  `0341e9a`: validate, both CI suites, migrate and deploy succeeded; afterwards
  `/health/ready` 200 and `/app/appearance` `{"seasonalIcon":"christmas"}`. Server code
  was identical to the previous deploy.
- `feature/family-invitations` is left on GitHub at `0341e9a`, unused; delete it once
  no longer wanted. Local checkouts: `git fetch --prune`, then
  `git branch -f main origin/main && git checkout main`.

### "Chinese New Year" wording, build 0.2.22 (118), review resubmitted, 15 to 16 December 2026

At the owner's request ("update wording from lunar new year to chinese new year,
including the one in review, if can't, cancel the review and resubmit"). The wording is
compiled into the app, so build 117 could not be edited in review.

- Change (commit `8cd5c5c779f16fe28ad78cbd3fec3dead44f9182` on `main`): the third
  icon is "Chinese New Year" (English), "Nouvel An chinois", "Chinesisches Neujahr",
  "चीनी नव वर्ष", "Capodanno cinese", "春節" (Japanese), "춘절", "Año Nuevo chino" and
  "Năm mới Trung Quốc". Chinese (春节 / 春節) and Thai (ตรุษจีน) already said Chinese
  New Year. Internal names and the server value `lunar` are unchanged.
- TestFlight 0.2.22 (118), evidence `work/chinese-new-year-testflight-118/`: frozen
  tree `8d0a1ea21fe6ae39010db84d4e5b79c90a64b046` (117's tree plus that file and the
  build number); 1,480 checks, 20 widget and 15 Swift tests; IPA SHA-256
  `eb2f3f8daa913c3001ced549dc2f2c05a5e164a843bc0e0f7b8db76288b70086`; inspection passed,
  including the new wording present and the old wording absent from the bundle;
  validation 90725 notice only; delivery `4b8c3ca8-b04f-4c36-8311-b8f467278e00`; VALID
  and IN_BETA_TESTING in Early Birds and Team (Expo), notes in en-AU and zh-Hans.
- App Review, evidence `work/chinese-new-year-review118/`: once 118 was VALID, review
  submission `8cc240b2-c288-48ad-8c74-6d545396121d` (build 117) was cancelled and the
  version became DEVELOPER_REJECTED. Build 118 was selected on the same version
  (`3cdd8eb3-04c0-47ff-ac8c-bb4c12b4dae8`), What's New and the review notes updated to
  "Chinese New Year", and new submission `75062310-7dd6-44a9-8093-ab4f528a9bc3` read
  back as WAITING_FOR_REVIEW, release type AFTER_APPROVAL. Listing, screenshots and
  contacts unchanged. Not checked on a physical iPhone.
