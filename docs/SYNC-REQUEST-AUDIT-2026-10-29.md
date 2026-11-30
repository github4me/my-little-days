# Sync request audit — 29 October 2026

## Status

Client changes remain local; this follow-up adds no deployment, TestFlight build,
OTA, App Review change, database migration, resource scaling or settings change.
The separate backend lock fix was deployed as4699aece at20:17:59Melbourne;
see [deployment evidence](AI-FAMILY-LOCK-FIX-2026-10-29.md). TestFlight remains
0.2.9(92). The947c4108 observations below are from the pre-fix incident.
Comparison baseline: frozen mobile92 tree
`3d0a341d23d542d1da897a51c34101b9b7f03397`, not this dirty checkout's index.

## Client changes

- A manual refresh waiting behind a failed read now performs a fresh read; a
  verified local cache alone is not evidence that the previous refresh succeeded.
- Reconcile and drain durable timer follow-ups/new writes in the same lock, using
  the successful post-write read as the next preflight. At most three passes;
  each operation ID is attempted once per round, and errors retain normal backoff.
- Complete snapshots use the server's existing ETag. An unchanged response avoids
  downloading and merging the whole history, but still performs server authority
  checks and persists genuine complete-cache/Watch verification metadata.
- Validators bind account, session-denial generation, projection, outboxes and
  acknowledged revision. Local/scoped changes invalidate them; stale responses
  cannot renew complete-cache freshness. Old servers without ETags still work.
- Repeated foreground events share a matching in-flight token-recognition probe.
  Cold/unknown-account recognition and 401/403 precedence remain intact.
- AI capability retry with current valid access skips an unrelated full family
  refresh. Missing authority still refreshes. Old callbacks cannot restart a
  pending or successful capability retry, or submit a second paid generation.
- Check denials immediately before every queued POST and inside a full snapshot's
  persistence callback after a durable-discard barrier.
- Follow-up: verified-family periodic polling reads the full conditional snapshot
  directly, omitting redundant `/me`. This is not cached authorization: the
  snapshot performs fresh directory/account/grant checks. Unknown/unverified or
  no-family contexts still discover identity; explicit status refresh and
  foreground return keep the complete check, including when queued behind a poll.

No polling interval, permission cache, consent, editing policy, immutable operation
body, operation ID or tombstone rule changed. Pending/accepted writes remain
pending until the authoritative server projection reconciles them.

## Request differences

| Scenario | Before | After |
| --- | --- | --- |
| Verified-family periodic refresh | `/me` + full body | One conditional full GET; unchanged body omitted |
| Explicit account status / foreground / cold recovery | `/me` + full body | `/me` + conditional full GET; authority discovery retained |
| Two sequential scoped writes, second arrives during first receipt read | Four reads + two POSTs | Three reads + two POSTs |
| Cold durable timer create + finish/delete | Two separately authorized rounds, second waits for tick/manual refresh | One `/me`, three full reads, two immutable POSTs |
| Repeated foreground while matching token probe pending | Multiple `/session` probes | One in-flight probe |
| AI capability retry with valid family access | Full family refresh, then capability | Capability only |

Conditional GET reduces payload; the follow-up also halves the normal periodic
HTTP request count, from two to one. Full workspace reads still include profile,
members and other collections and verify complete Watch authority. Polling remains
eligible30seconds after success (checked by the existing5second local timer);
there is no new permission cache or faster polling schedule.

## Requirement → test evidence

| Requirement | Exact test |
| --- | --- |
| Failed refresh is not swallowed | `a sleep-feed refresh waiting on a failed read retries instead of treating its valid cache as success` |
| Reuse receipt read, preserve durable IDs | `a sleep/feed save arriving during receipt reconciliation drains under the same lock without another preflight` |
| Bound drain and retain residual work | `a continuing stream of durable writes drains at most three passes before taking a fresh sync lock` |
| Accepted write survives failed reconciliation without resend | `a failed receipt reconciliation retains its accepted write and never retries it before an explicit fresh read` |
| Cold timer follow-up | `offline completed sleep survives restart and drains original create then versioned finish without another refresh` |
| Full 304 freshness only | `an unchanged full refresh renews only complete-cache verification and permits timer preflight without merging a response body` |
| Stale full response cannot renew authority | `a scoped update invalidates the full validator and a stale full body cannot renew full-cache verification` |
| Denial prevents later dispatch | `a token 401 during the first record POST prevents the next durable legacy feed from being sent` (plus 401/403 × both queues) |
| Denial while persistence waits | `a token 403 while a full response waits for the discard barrier prevents persisted freshness and body import` (plus 401) |
| Capability retry dedupe | `AI availability retry rechecks capabilities directly without refreshing valid family access` |
| No duplicate generation | `AI capability-only retry restores the same completed job without a second generation` |

Earlier clean `npm run verify`: exit0, **1,282 passed**, zero failed/cancelled/skipped.
Controller261 and AI hook38 are included, not additional to that total.
Formatting check passed. Independent review found and closed the AI retained-
callback duplicate and two asynchronous denial-fence gaps. Focused assertion/gap
review: Strong for these scoped boundaries; exact request sequences, durable
operation bodies and positive/negative state transitions are asserted. No line
coverage or mutation-score claim. Static source pairing was unavailable because
the installed helper lacks `tree-sitter-language-pack`; no dependency was installed.

Native two-phone latency and production signed-in acceptance of this candidate
are not verified. Connected physical iPhones were detected, but no installed
data-bearing app was replaced or reset for this local verification.

Follow-up implementation, test evidence and remaining lock risks are in
[the refresh/global-lock review](SYNC-LOCK-REVIEW-2026-10-29.md).

## Production incident, separate from client verification

Read-only Azure Log stream revealed real family API503 failures on this date;
generic health200 did not prove SQL-backed readiness. Examples in Melbourne time:

| Time | Operation | Total | Global-lock phase | Outcome |
| --- | --- | --- | --- | --- |
| 19:02:02 | RecordWrite | 10.43s | 10.05s | 503 |
| 19:02:43 | SleepFeedSnapshot | 10.10s | 10.01s | 503 |
| 19:03:17 | FullSnapshot | 10.10s | 10.01s | 503 |
| 19:07:02 | Me | 10.16s | 10.01s | 503 |
| 19:23:34 | RecordWrite | 2.11s | 1.99s | 503 |
| 19:33:21 | Me | 11.13s | 10.01s | 503 |
| 19:33:32 | RecordWrite | 10.17s | 10.07s | 503 |

These requests executed one SQL command and had not reached the per-family lock.
They failed in global-barrier acquisition, not in the actual sleep/feed mutation.
Several AI Claim operations also reported `database_error`. No private request,
response, token, record or family identifier was copied into this document.

Source mechanism: `FamilyService.TransactionCore` obtains the shared global
`LittleDays:FamilyPilot:v1` barrier before ordinary family work, with a10s lock
timeout; lifecycle work obtains it exclusively. Before4699aece, AI job operations,
status polls, capture persistence and cleanup also used that exclusive lifecycle
path. Provider inference itself ran outside the transaction. Cleanup performed
five bounded DELETE statements inside one exclusive transaction and retried after
failure because its next-hour deadline advanced only on success. This was a
plausible long-holder/retry amplifier, not a verified live holder.

Read-only SQL Query editor connected with the existing administrator session,
without firewall/role/settings changes. One current global-lock sample returned
zero rows; it cannot identify the earlier blocker. SQL resource metadata during
the failures showed peak log-write97.10% at19:02 and100% at19:07, while CPU peaks
were under9% and data IO0% in those minute buckets. At19:27–19:32 resources were
low. This supports investigating log-write/transaction pressure, not declaring
CPU exhaustion or purchasing capacity from a single peak.

Metadata-only AI table sample: exchanges313 rows/45,712KiB reserved; failures19/
200KiB; jobs33/208KiB; revocations46/72KiB; attempts133/72KiB. These are not payload
contents. SQL error number and an active head-blocker sample are still needed to
distinguish lock timeout, deadlock and other SQL failures definitively.

Existing client retry backoff reaches30/60/120/240/300 seconds after failures,
which compounds minutes-long pending UI. Request reduction alone cannot resolve
a persistent server blocker. No lock, session, timeout, quota, retention or
production record was changed during diagnosis.

After the user confirmed another pull-to-refresh, the observed19:33 window also
contained a successful Me143.74ms and SleepFeedSnapshot224.71ms between those
failures. Logging has no family/request identifiers in these fixed-metadata
events, so the time correlation is not an exact per-user request attribution.
A second lock sample at about19:35 again returned zero matching current holders;
the earlier failed request had already completed. Do not describe this as an
identified live blocking transaction or a recovered server acceptance test.

### Scoped critical-only .NET check

The performance skill's critical reference was read; investigation stayed on the
four transaction/AI-store/worker files rather than a general allocation rewrite.
Recipe checklist: literal IndexOf0, Substring0, literal StartsWith/EndsWith0,
literal string Contains0; additional synchronous Task.Result/Wait0, Thread.Sleep0,
stackalloc0, explicit per-call HttpClient0 and per-call JsonSerializerOptions0.
The one ValueTask is a single-use lease DisposeAsync; it is not double-awaited.
No C# sync-over-async issue was found to explain the observed failures.

| Severity | Count | Top issue |
| --- | --- | --- |
| Critical operational incident | 1 | Real SQL-backed family API503 in global-barrier acquisition |
| Candidate mechanism, not verified holder | 1 | Exclusive AI metadata/cleanup scope can block ordinary family work |

This is a scoped, AI-assisted review, not exhaustive proof of correctness;
validate a proposed lock change with concurrency tests and live metadata before
production deployment. Do not remove authority/lifecycle coordination, increase
timeouts, kill sessions or buy a larger tier based solely on these observations.
