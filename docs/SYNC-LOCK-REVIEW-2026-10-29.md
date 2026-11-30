# Refresh and global-lock follow-up review — 29 October 2026

## Outcome and scope

Implemented locally: verified-family periodic refresh now makes **one request
instead of two** (`/v2/families/{id}/snapshot`, without redundant `/v1/me`). The
snapshot remains a fresh server authorization check, not a permission cache.
An unchanged full response uses the earlier candidate's ETag/304 handling.

This follows the earlier [request-reduction work](SYNC-REQUEST-AUDIT-2026-10-29.md).
Only `src/family/useFamilyPilot.ts` and its existing controller tests changed in
this follow-up. No backend locks, production settings, migration, polling interval,
retry budget, account/family lifecycle, immutable operation IDs, last-server-save
or first-deletion semantics were changed. No deployment, mobile installation,
TestFlight upload or App Review submission was performed.

The 13 production .NET files inspected below were compared by Git blob hash,
including locally untracked files: all exactly match the backend release
`4699aecec152c12a3c375c4d72975bae168262a6`, whose deployment evidence is in
[the lock-fix record](AI-FAMILY-LOCK-FIX-2026-10-29.md). This is source/deployment
evidence, not a fresh live lock-holder capture or native latency measurement.

## Request flow after this change

| Trigger | Requests / behavior |
| --- | --- |
| Cold start / return to foreground | Token recognition and complete account + family refresh; matching in-flight probes are coalesced. |
| Periodic check with a verified matching family | One conditional full-family snapshot. Success makes the next round eligible after 30 seconds; the existing 5-second local timer is only a due-time check. |
| No family / unresolved authority / recovery | `/me` discovery retained, then snapshot when a family exists. Invitation inbox discovery is retained for accounts without a family; active family members cannot accept another invitation. |
| Today pull-to-refresh | Sleep/feed-only conditional snapshot for a verified context. It does not independently refresh other collections or grant full Watch freshness. |
| Explicit family-status refresh | Complete `/me` + full snapshot; a workspace-only poll cannot silently satisfy it. |
| Save during a snapshot request | Durable save first, use the same successful read as the write preflight, send the original operation, then reconcile its server receipt. No redundant identity/preflight request for sleep/feed saves covered by the poll. |
| AI loading | Separate durable job; foreground status polling remains 4 seconds after a step. Completed/disabled jobs do not keep polling; background pauses transport, not the server job. Capability retry with valid access does not refresh the whole family. |

Each snapshot still performs directory/account/grant checks. In Directory mode a
normal admission performs the user lookup and uniqueness check; eliminating one
redundant API request also avoids repeating that admission. Token credential
caching is distinct from user authorization. A 304 is not a bypass of either.

Profile, members, care and other collections still arrive through the periodic
full snapshot. Role downgrade updates the saved identity and disables owner-only
actions. 401 pauses retries; 403/410 cannot dispatch queued writes or revive an
old readable workspace. Explicit manual/foreground refresh queued behind a
periodic read still performs the account-status check afterward.

The existing failure backoff remains 30/60/120/240/300 seconds. Fewer requests
reduce avoidable work; they do not establish that a previously failing SQL service
is healthy or that two phones now synchronize within a measured latency.

## Lock inventory — purpose, scope and performance risk

“Global” below means the shared production SQL database or one API process, not
all locks across every device. None of these is a limit of two simultaneous users.

| Lock / coordination | Purpose | Affected scope and risk | Recommendation |
| --- | --- | --- | --- |
| `LittleDays:FamilyPilot:v1` — Shared/Exclusive SQL barrier | Atomically coordinate family/account access with creation, invitation, ownership, membership, account deletion and push-device binding changes. Ordinary family/AI work takes Shared. | Exclusive holders can delay participating SQL transactions across **all families / API instances**. Health and token-only recognition do not prove this path is free. This is the highest-impact remaining barrier. | Preserve the access/commit barrier. Prioritize large work performed under Exclusive; do not delete the lock or increase timeout as a substitute. |
| `LittleDays:Family:{id}` — Exclusive SQL lock | Keep snapshots, mutations, conflict winners and idempotency receipts consistent. | **One family**, including all its devices; a slow full-history read can delay that family's sleep/feed write. Different families have distinct locks. Waiting family work already holds the global Shared barrier, which can also prolong lifecycle wait. | Keep ordering/receipt semantics. Measure `family_lock`, SQL and transaction duration before splitting snapshots or changing lock order. |
| `LittleDays:SleepAi:v1` — Exclusive SQL lock, then global Shared | Atomically reserve cross-instance quota/leases, claim jobs, update/cancel jobs and capture results. | **All AI SQL state transactions**, not ordinary family record synchronization. Large captures or SQL log pressure can delay other AI operations. **Model inference is outside this lock**; serialized admission is not serialized model execution. | The deployed fix already separates AI from family Exclusive and bounds retention batches. Further partitioning must retain atomic global quotas and cancellation/claim fences. |
| `CachedGraphAdmissionTokens.gate` + shared pending token task | Coalesce server application-token renewal and reject late/stale credentials. | **One API process**, callers needing the same application credential. Short monitor sections contain no network await; callers can share a slow token acquisition, bounded at 15 seconds. | Keep coalescing. Inspect `directory_token` separately from `directory_lookup`/`directory_uniqueness`; removing this guard would multiply token requests. |
| `SleepAiBudget.gate` and `SemaphoreSlim` | Protect in-memory counters and cap active provider calls, with SQL reservations providing cross-instance enforcement. | **One API process** for these objects; SQL lease checks enforce the deployment-wide limit. `Wait(0)` rejects immediately, not an indefinite queue. The last recorded production concurrency setting is 50; settings were not re-read or changed in this turn. | Preserve as capacity/cost controls. This limits AI requests, not total registered/online app users. |
| `MyLittleDays.DatabaseMigrator` — Exclusive SQL lock | Prevent two migrators from modifying/verifying the same journal/catalog concurrently. | **Migration/deployment processes**; a second migrator fails immediately (`LockTimeout=0`). DDL and shared SQL load can still affect API traffic. | Retain. It is not acquired by ordinary app refreshes. |
| Mobile `syncLock`, credential refresh/mutation queues, SQLite persistence queue | Coalesce requests, prevent late responses/session writes from crossing accounts, preserve durable operation order and receipts. | **One running app/device**, not other users. Full-history downloads and local persistence can hold up that device's pull-to-refresh. Full snapshot HTTP has a 120-second cap for supported large photos; this is not the normal response time. | Reuse successful reads and coalesce matching work (implemented). Do not bypass the queue with concurrent unsynchronized writes. Larger-cache persistence/incremental download needs separate measurement/design. |

Sources:

- SQL lock modes/order: `server/LittleDays.FamilyApi/FamilyService.cs:20`.
- Full/scoped snapshot authorization and conditional responses:
  `server/LittleDays.FamilyApi/FullFamilyService.cs:105` and `:142`.
- Application token coordination: `server/LittleDays.FamilyApi/GraphAdmissionTokens.cs:56`.
- Provider semaphore/counters: `server/LittleDays.FamilyApi/SleepAiService.cs:315`;
  distributed reservation: `server/LittleDays.FamilyApi/SleepAiAttemptStore.cs:16`.
- Migrator: `server/LittleDays.DatabaseMigrator/MigrationRunner.cs:67`.
- Device scopes: `src/family/useFamilyPilot.ts:239`,
  `src/family/auth.native.ts:23`, `src/family/pilotStorage.native.ts:10`.

The three API application locks each have a **10-second acquisition timeout**.
That is **not a maximum holding time**, and nested waits can add together. Commit
or rollback releases transaction-owned locks. General SQL row/page/table locks,
connection availability and Basic-tier log throughput remain separate constraints.

### Highest-priority Exclusive holders still present

1. **Account deletion / cleanup and family closure.**
   `FamilyService.cs:322`, `FamilyService.SleepAi.cs:9` and
   `DeletionWorker.cs:101` update/delete potentially many AI diagnostic payloads
   and anonymize contributions across affected families inside a global
   Exclusive transaction. `CloseFamily` (`FamilyService.cs:294`) also deletes
   diagnostic payloads synchronously. Operation receipts and notification cleanup
   already have bounded batches, but the later attribution/payload phase is not
   similarly batched. This is a source-proven long-transaction risk, **not a
   captured current blocker**. A future change must commit access denial first,
   retain durable cleanup progress, protect capture revocation and preserve other
   family members' records/tombstones. Merely moving deletes outside the barrier
   would be unsafe.
2. **Full-family seed creation.** `FullFamilyService.cs:11` validates/hashes the
   seed before the barrier, which is good; bulk inserts, receipt and complete
   snapshot construction still share the global Exclusive transaction. A large
   import can affect unrelated families. Preserve the atomic seed/receipt outcome
   if designing a staged import; no change was made here.
3. **Push registration/unregistration.** `PushRegistration.cs:11` and `:71`
   use global Exclusive to serialize token uniqueness, cross-account device
   rebinding, generations and revocation. This is broader than a family-local
   record write. A dedicated binding lock is a possible follow-up only after
   proving compatibility with deletion/lifecycle/worker races. The mobile family
   entry-push feature is currently disabled in source; foreground processing may
   still finish a pending revocation, not renew registrations on every poll.

Other Exclusive lifecycle operations are create/invite/accept/decline/revoke,
ownership nominate/accept/cancel, remove/leave and close/delete. Some affect one
family, others span account/family reservations; they cannot all be blindly
converted to family-local locks.

### Not cross-user global locks

- `FamilySyncDiagnostics` has five monitor sites but is **request-scoped** in DI.
  They protect one request's numeric timing state, not all users.
- ASP.NET `GlobalLimiter` is **partitioned by authenticated account**, with an
  aggregate anonymous partition; it is not one shared user mutex. A depleted
  partition returns 429 without waiting (`QueueLimit=0`).
- `PushWakeSignal` is a capacity-one coalescing channel. `Notify` uses `TryWrite`
  and drops duplicate wake signals rather than blocking callers; delivery itself
  runs outside SQL transactions.

## Verification / requirement evidence

Focused test-generation workflow: one changed controller/hook, existing Node/VM
harness, deterministic fake HTTP/storage/time, no real users or network. A
first-pass test referenced a nonexistent public `invitations` field; corrected to
the actual `inbox` API and asserted a newly fetched invitation, not stale data.

| Requirement | Exact test / evidence |
| --- | --- |
| “重新审查更新逻辑并优化，减去不必要的请求” | `verified family polling uses one conditional request every thirty seconds and imports the complete workspace` pins before/at30s, coalesced ticks, changed full data and unchanged304 freshness. |
| Keep account discovery | `family polling retains identity discovery for unverified context`; `family polling retains identity discovery for no family context`. |
| Keep explicit/foreground authority | `a manual refresh waiting on family polling still checks account status`; `a foreground return waiting on family polling still checks account status`. |
| Preserve queued records without redundant reads | `a sleep-feed save arriving during family polling drains without another identity or preflight read` asserts the exact three-request sequence, original operation body and durable acknowledgement. |
| Preserve role downgrade | `family polling applies a server role downgrade without relying on a separate identity response` asserts saved role and no owner mutation dispatch. |
| Preserve denial precedence | `family polling honors 401 sign_in_required before dispatching a queued write`; `family polling honors 403 membership_revoked before dispatching a queued write`; `family polling honors 410 account_deleted before dispatching a queued write`. |
| “检查可能影响性能的全局锁，列出来我看” | Inventory and Exclusive-holder source locations above; all13 inspected backend file blobs match4699aece. No current live holder is asserted. |
| Focused validation | `npm run test:family-controller`: exit0,271passed,0failed/cancelled/skipped. |
| Complete validation | `npm run verify`: exit0, typecheck and1,292tests passed;0failed/cancelled/skipped. Controller271 and10new cases are included, not additional to the total. `npm run format` completed. |

Assertion self-review: request counts alone are paired with changed data,
unchanged-cache freshness, durable original operation bodies, role persistence,
no unauthorized dispatch and retry-pause observations. No line-coverage percentage,
executed mutation score or device/production performance improvement is claimed.
No .NET code changed; previous deployed SQL concurrency-test evidence remains in
the backend fix record. No .NET test run is claimed for this follow-up.

## Scoped critical-only .NET scan

Used the .NET performance skill for lock/lifetime review, not a general rewrite.
Scope: FamilyService, FullFamilyService, DeletionWorker, PushRegistration,
PushWorker, GraphAdmissionTokens, SleepAiService, SleepAiJobStore,
SleepAiAttemptStore, SleepAiJobWorker, FamilySyncDiagnostics, Program and
MigrationRunner (13 production files).

| Scan recipe | Exact result |
| --- | --- |
| Literal `IndexOf` without comparison / `Substring` / literal `StartsWith` or `EndsWith` / literal string `Contains` |0 /0 /0 /0 |
| `.Result` / `.GetAwaiter().GetResult()` / `Thread.Sleep` / `stackalloc` |0 /0 /0 /0 |
| `.Wait(` |2 matches;0 blocking Task.Wait: one awaited channel helper, one nonblocking semaphore `Wait(0)`. |
| Explicit `new HttpClient` / `new JsonSerializerOptions` |0 /0; target-typed shared options/token-client DI were inspected, not inferred solely from the regex. |
| SQL application-lock sites / monitor sites / semaphore declarations |4 /11 /1; includes migrator and request-local diagnostics, not four all-user locks. |

| Priority | Count | Findings |
| --- | --- | --- |
| Critical sync-over-async defect found |0 |No such defect found in the bounded scan. |
| High follow-up risk |1 |Large account/family cleanup under the global Exclusive barrier. |
| Medium follow-up risks |5 |Seed creation; device binding; same-family snapshot/write serialization; AI state/capture serialization; device-side full-download/persistence queue. |

Shared Graph token acquisition is an additional dependency to measure, not an
instruction to remove the cache guard. This is a scoped AI-assisted source review,
not proof that every performance issue is found. Benchmark and verify signed-in
two-phone behavior before claiming a latency gain or redesigning correctness locks.

## Subsequent release

At the owner's later publication request, these client changes and the preceding
request-reduction work were released to existing internal TestFlight groups as
**0.2.9(93)** on29October2026 at10:26:39UTC. See
[the frozen release evidence](SYNC-REDUCTION-TESTFLIGHT-2026-10-29.md).
No additional backend lock changes or App Review replacement were made; physical
two-phone acceptance remains outstanding.
