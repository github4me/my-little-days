# Release from master: readiness review — 29 September 2026

## Result and scope

The committed feature branch is already on `master`, but **deployment has not
been switched to master**. The existing API/database workflow will reject a
`master` dispatch under the current GitHub configuration. Latest local mobile
changes used for TestFlight 49 are also still uncommitted.

This review used read-only GitHub API/settings, Azure Portal and SQL metadata
queries against the existing database, plus local source inspection. No Azure
resource, GitHub setting, credential, schema, family record or deployment was
changed. Only local documentation was updated. SQL queries selected the migration
journal, catalog counts and principal permissions, not private family payloads;
the query-editor session was signed out afterward.

## Evidence observed today

| Area | Verified state | Implication |
| --- | --- | --- |
| Source | Remote `master` and `feature/family-invitations` are at `43e7885257cd18c9d97ad2766c6124a6aec4aadf`; default branch is `master`. | Committed branch contents match; dirty working-tree changes are not included. |
| Master CI | [Run 36501633520](https://github.com/github4me/my-little-days/actions/runs/36501633520), 29 September, succeeded for that SHA. `TypeScript and browser` and `API and SQL integration`, including real SQL tests, passed. | Existing committed code passes CI; a new candidate needs its own CI evidence. |
| Trusted branch | Repository variable `FAMILY_INFRA_BRANCH=feature/family-invitations`; no same-name environment override appeared in the variables inventory. | `deploy-family-pilot.yml` rejects a dispatch from `master` even when both branches have the same SHA. |
| Environment branch policies | All four environments allow only `feature/family-invitations`: `family-database`, `family-pilot`, `family-infra-preview`, `family-infra`. | Updating only the repository variable is insufficient. |
| Reviews and branch protection | All four environments have Required reviewers unchecked and administrator bypass enabled. `master` reports `protected=false`; rulesets list is empty and the Branches page reports no classic protection. | Current jobs do not pause for approval. Protection must be configured deliberately. |
| Cloud infrastructure gates | Repository `FAMILY_INFRA_ENABLED=false`; environment `family-infra` has `FAMILY_INFRA_APPLY_ENABLED=false`. | Keep both false. The normal infrastructure template remains free/serverless-only. |
| Last master infrastructure run | [Run 36419512962](https://github.com/github4me/my-little-days/actions/runs/36419512962), 28 September: compile/tests succeeded; Azure preview and apply were skipped. | A green infrastructure run is not evidence of a successful Basic-compatible Azure deployment. |
| Existing API | `little-days-api-522fpstfbtds2`, Running, Linux, .NET 10.0, Australia Southeast, existing `reticelASP` Basic B1 plan. Portal last deployment is 20 September; `/health/live` returns `{"status":"ok"}`. | Hosting matches the supplied architecture; this does not prove signed-in SQL-backed behavior. |
| API identity/connection | System-assigned identity is On with principal `fbb9ee76-3e03-4089-a94c-3548f74ad35a`. Targeted connection-setting checks confirm the expected SQL endpoint/database, `Active Directory Managed Identity`, encryption on, certificate validation on and no password field. | Existing passwordless SQL connectivity configuration is preserved; no connection string or credential was copied into this report. |
| Public API/auth configuration | Targeted readback matches the documented `Family__HistoryId`, API public URL, customer tenant, mobile client and API audience. | Hosting and customer authentication remain separate, with the same public identifiers. Graph secret values were not opened or audited. |
| Existing SQL | `little-days-family` on `little-days-sql-522fpstfbtds2.database.windows.net`, Online, Australia Southeast, Basic/5 DTUs, 2 GB maximum and locally redundant backup storage. Portal earliest restore point was `2026-09-22 10:13 UTC`. | The Basic conversion remains in effect. This review did not perform a restore test. |
| Live schema | Exactly eight journal rows, `0001` through `0008`; all eight normalized checksums match current source. Latest applied script is `0008_WidenPushLocale.sql`, `2026-09-20T13:29:49.3916670Z`. | The supplied snapshot's "latest 0007" statement is outdated. |
| Pending schema | `0009_ConflictReplacementAudit.sql` is in source but absent from the live journal. All four of its audit columns are absent from `dbo.FamilyRecords`. | The conflict-replacement backend has not been deployed. Relative to current source, one migration remains. This was a journal/catalog comparison, not a fresh full DbUp verifier run. |
| SQL identity checks | API is a member of `family_pilot_runtime`; API and migration user are not `db_owner`. Migration user has `CREATE TABLE` and `CONTROL` on `dbo`. | The documented split between runtime and migration permissions is present; this was not an exhaustive effective-permissions audit. |
| Latest backend release | [Run 35513415777](https://github.com/github4me/my-little-days/actions/runs/35513415777), 20 September, SHA `1b32e13953d545bb929f1a1a50836c25a773881a`, succeeded. Its logs show migration 0008 and removal of that run's temporary firewall rule. | TestFlight 49 did not deploy the backend changes since that SHA. |

The historical 17 September in-place conversion and A$7.49/month estimate remain
dated evidence. The current review confirms the Basic target, not today's bill,
all historical data-preservation checks or a full backup-policy/restore audit.

### Existing OIDC bindings can be retained

The hosting-tenant app registrations were read directly. Each has one federated
credential and no client secret/certificate. Both issuers are
`https://token.actions.githubusercontent.com`, with audience
`api://AzureADTokenExchange`:

| Purpose | Client ID | Current subject |
| --- | --- | --- |
| DbUp | `f122630b-8e09-4aa1-a6c4-1bb122945afb` | `repo:github4me@4475381/my-little-days@1360277237:environment:family-database` |
| API deployment | `aed2ef4a-881b-47c0-9423-304b7bf3f42a` | `repo:github4me@4475381/my-little-days@1360277237:environment:family-pilot` |

Neither subject embeds the feature branch. Keep these identities, environment
names, issuer, audience and immutable repository IDs. Changing the GitHub allowed
branch to `master` does not require replacing these credentials. This follows
[GitHub's environment-based subject semantics](https://docs.github.com/en/actions/reference/security/oidc)
and [Entra's exact matching of issuer, subject and audience](https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation).
The paused infrastructure identities' current federation and RBAC were not
re-audited; recheck them before any later infrastructure reactivation.

The migration identity's Azure custom role permits SQL-server firewall rule
read/write/delete at the server scope. **Azure RBAC does not restrict it to the
`github-db-*` prefix**; the reviewed helper enforces its own rule ownership.
Do not describe the role as technically limited to temporary rules only.

## Ordered implementation and release plan

### 1. Prepare a committed candidate

- Review and commit the intended uncommitted application/native/tests changes,
  including `src/family/familyPushFeature.ts` and
  `src/locales/sharedReminderOverrides.ts`, through the GitHub plugin. Exclude
  local agent configuration, credentials, family backups and ignored artifacts.
- Include the WatchConnectivity crash fix used in build 49 and the build-number
  baseline 49. The retained build-49 source archive identifies the earlier
  uncommitted binary, but is not a substitute for a reviewed source commit.
- Merge the reviewed candidate into `master`, then freeze its exact SHA for
  release. Require CI on the merged candidate, including the disposable SQL
  suite. Do not run integration tests against the production family database.

### 2. Protect and switch GitHub's release route

In `github4me/my-little-days`:

| Location | Required action | Expected verification |
| --- | --- | --- |
| Settings → Rules/Branches | Protect `master` against force-push/deletion; require PRs and the actual successful `TypeScript and browser` and `API and SQL integration` checks. | Rule targets `master`, is active and applies to the release path. Do not globally require a path-filtered infrastructure check that will not run for ordinary mobile changes. |
| Settings → Environments → `family-database`, `family-pilot` | Add the designated required reviewer; the existing sole operator can be `github4me`. Keep Prevent self-review off while there is no second eligible reviewer, and disable routine administrator bypass. | Reloaded settings show the reviewer. A sole operator's own approval is a deliberate pause, not independent review. If a separate PR approval is required, designate another eligible reviewer rather than creating an unapprovable self-PR. |
| Settings → Secrets and variables → Actions → Variables | Change `FAMILY_INFRA_BRANCH` from `feature/family-invitations` to `master`. | Exact value `master`; check for conflicting environment copies. |
| Settings → Environments → each of the four existing environments | Change the selected deployment **branch** rule to exact `master`. Retain environment names. | `master` is allowed; no broad `*`/all-branches rule is introduced. Infra environments remain disabled by the gates below. |
| Repository and `family-infra` variables | Retain `FAMILY_INFRA_ENABLED=false` and `FAMILY_INFRA_APPLY_ENABLED=false`. | Read back both values at their effective scopes. Do not use the older section-20 preview instructions to re-enable free-only infrastructure. |

Wait for any active release and its cleanup to finish before changing the release
route. Keep the feature branch until master deployment is accepted. Existing
`FAMILY_DB_MIGRATIONS_ENABLED=true` and `FAMILY_PILOT_DEPLOY_ENABLED=true` were
verified and can be retained once their protections/branch restrictions are set.

Existing environment targets are already consistent: hosting tenant
`7b7e6e31-a778-4334-aee2-e969fa27fd0e`, subscription
`4768a858-f23f-4a39-bb64-eabc9c142627`, resource group
`my-little-days-pilot-rg`, SQL server/database and API URL as listed above. Keep
the current migration/API client IDs. Customer-tenant mobile/API registrations,
Graph credentials, SQL identities, resource names and family-history identifier
do not change because of the branch move.

### 3. Close two workflow verification gaps before the release

These are proposed source changes, **not implemented in this documentation review**:

1. In `infra/github-database.ps1`, after a successful `--apply` and before removing
   this run's firewall rule, run the same migrator artifact with `--check` again.
   Require a successful exit **and exactly `Pending database scripts: 0`**.
   Currently the helper checks before apply, then relies on successful apply;
   the CLI prints the pre-apply pending count and has no enforced post-apply
   zero-pending check. Keep cleanup in `finally` even when verification fails.
   Add focused failure/cleanup coverage in the existing helper tests.
2. In `deploy-family-pilot.yml`, repeat the trusted-branch/current-SHA check at
   the start of the API `deploy` job, after its environment approval and before
   Azure login. Today that check exists at initial validation and before DbUp,
   but not after a potentially separate API approval delay. Continue deploying
   the already-built same-run artifact; a stale run must fail without undoing
   successful additive migrations. Extend the existing workflow guard test.

These changes make the documented acceptance rules executable. They do not
require editing any applied SQL script, changing permissions or enabling Bicep.

### 4. Apply 0009 and publish its matching API

1. Recheck the exact master SHA, current GitHub variables/protections and absence
   of competing releases. Review the server diff since backend SHA `1b32e139…`,
   including conflict replacement, its cleanup changes and migration 0009.
2. Recheck SQL firewall rules: exact public IPs, no broad/all-Azure access or
   stale runner rules. Preserve the operator's intentionally retained exact-IP
   rule. Current firewall inventory and Azure role assignments were not
   re-audited by this review; the deployment helper must pass its fresh checks.
3. Actions → **Deploy family API and database** → Run workflow → **master**.
   Set `database_bootstrapped=true` after reviewing existing principals and SQL
   changes; leave `adopt_ef=false`. Do not rerun bootstrap or legacy EF migration.
   A merge alone does not start this manual workflow.
4. Approve the database stage for the pinned SHA. Expected pending script is
   `0009_ConflictReplacementAudit.sql`, normalized SHA-256
   `77A2F991C5E87D3111606F556D3873E85B594738406D2C152828E9011EA9D175`.
   It adds four nullable audit columns, two filtered indexes and one check
   constraint. Require catalog/checksum verification, post-apply zero pending
   scripts and successful removal of this run's temporary firewall rule.
5. Approve the API stage, deploy the same-SHA package and allow the existing
   bounded startup interval. Verify the deployment record and liveness, then
   signed-in `/v2/capabilities` and a fresh family snapshot both reporting
   `conflictReplacementEnabled:true`.
6. Verify a permitted signed-in family read/sync and the intended phone/Watch
   conflict flow, including a second race, replacement history and refreshed
   charts/Widget. Use explicitly disposable records for synthetic writes; do
   not alter real family data merely to exercise a check. Verify server-backed
   export includes confirmed data and offline edits synchronize after valid
   re-authentication.

The existing API can continue running while the additive migration commits.
If the matching API deployment then fails, retain the migration and fix/retry
the compatible API. Once `record-conflict-v2` receipts have been issued, an older
API is not a safe rollback target. Never delete operation receipts or edit the
DbUp journal to force an older release.

### 5. Keep Apple release and infrastructure work separate

- TestFlight 0.2.1 (49) is already uploaded/approved. It does not prove backend
  0009 deployment or physical startup/Watch/Widget acceptance. A branch change
  alone does not require a new mobile binary. For a subsequent source change,
  build locally from the frozen master candidate with the next unused Apple
  build number and verified production public values, then upload through Apple.
  Keep OTA disabled, demo `0`, existing Expo/Apple IDs and signing profiles, and
  update the installed app without uninstalling. Keep coffee and family-entry
  push deferred as currently requested; local care reminders are distinct.
- API and DbUp deployment can work on Basic with the infrastructure gates off.
  To make **infrastructure apply** usable too, separately implement the Basic
  profile across Bicep, wrappers, fingerprinting and tests listed in
  [SQL Basic migration section 7](AZURE-SQL-BASIC-MIGRATION.md#7-githubbicep-steady-state-follow-up-required-before-re-enabling-infrastructure).
  Preserve backup policy and approved operator rules, reject unapproved paid
  transitions/resource replacement, verify all infrastructure identities, and
  review a fresh Basic-aware preview before considering reactivation.

## Completion evidence still required

Release readiness is established only after the committed candidate passes CI,
the branch/protection settings are read back, a **master** API/DbUp release
succeeds with migration 0009 and zero pending scripts, temporary firewall cleanup
is verified, and signed-in/device acceptance passes. None of those future
cutover/deployment actions were performed in this review. Current health,
successful old CI and TestFlight availability are useful evidence at their own
stages, not a blanket guarantee of all deployment paths.
