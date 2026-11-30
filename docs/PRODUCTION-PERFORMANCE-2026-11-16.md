# Production timing check — 16 November 2026 (Melbourne)

Read-only analysis of the production App Service's existing runtime console logs. The latest
file contains timing events from **15 Nov 00:17:58–22:45:48 UTC** (15 Nov 11:17:58 to
16 Nov 09:45:48 Melbourne). This is an observed sample, not a guarantee that every
request, instance or intervening hour was logged. Only fixed event templates were used.
No private records, AI inputs/outputs, account identifiers or per-job correlations are
included here. P50/P95 use the nearest-rank method. Durations are server-side.

## Family sync

| Operation | Requests | Median | P95 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Account/session check (Me) | 175 | 302 ms | 2.22 s | 4.09 s |
| Full family snapshot | 152 | 181 ms | 898 ms | 3.47 s |
| Sleep/feed snapshot | 52 | 135 ms | 290 ms | 310 ms |
| Record write | 45 | 208 ms | 647 ms | 770 ms |

424 requests: 353 HTTP 200, 68 unchanged (304), two 503s and one 401. The 401 matches
the time and operation of our deliberately unauthenticated health probe. Of 57 successful
or unchanged requests taking at least one second, 55 spent over half their time in
directory identity checks: 38 mainly in the user lookup, 17 mainly obtaining the
directory service token. The slowest request spent 3.82 of 4.09 seconds in those checks.
Lock phases that actually ran: global P95 8.09 ms (417); per-family P95 6.85 ms (247).
Neither reached one second. Lock, SQL and transaction phases overlap; don't add them.

Both 503s were full snapshots. At 19:00:08 Melbourne on 15 Nov the request took
1.14 s, including 894 ms in the per-family lock phase. At 07:40:38 on 16 Nov the
request took 284 ms, including 106 ms in the global lock phase; it did not enter the
per-family lock. The logs do not identify the SQL error number or the blocking session.
The old [October incident](SYNC-REQUEST-AUDIT-2026-10-29.md) showed ~10-second global-lock
waits; that signature is absent in this sample, not proof it can never recur.

## AI guidance

48 distinct enqueues: one cancelled without a worker run; 47 ran. Every model call
reported the fast tier and returned on the first attempt. There were 34 ready plans,
6 committed insufficient-data results, and 7 runs not committed.

| Stage | Count | Median | P95 |
| --- | ---: | ---: | ---: |
| Queue wait, including claim | 47 | 2.53 s | 4.69 s |
| Model provider call | 47 | 9.80 s | 17.64 s |
| Save / final state check | 47 | 33 ms | 105 ms |
| Whole worker job from creation | 47 | 13.04 s | 18.77 s |
| Status read (handler only) | 99 | 20 ms | 293 ms |

Across matched runs the median share of elapsed time in the model call was 75.5%.
All 7 uncommitted runs had a successful cancellation for the **same job before the
provider returned**. The model returned OK, then the job's access/current-state
check reported `ai_provider_unavailable`. The deployed error mapping falls back to
that label for `ai_job_cancelled`; this sequence is not evidence of a provider outage.
Those 7 calls accounted for 87 seconds of provider-call time in total, some of it before
cancellation. The logs cannot tell why the phone cancelled. Separately, 1 of 99
AI status reads reported `database_error` (68 ms at 21:25:31 Melbourne on 15 Nov).
No specific SQL cause was logged. The earlier, separate 14 Nov UTC file showed the
same pattern: 8 of 29 worker runs ended without committing, and all 8 matched an
in-flight cancellation.

## What to investigate next

1. Check which client flows repeatedly call Me. Coalesce overlapping identical requests
   where safe; retain fresh, authoritative account/family and revocation checks.
2. Distinguish cancellations from provider errors in the timing labels. Inspect which
   input changes actually require replacing an in-flight AI job; preserve explicit
   cancellation and never publish a stale result.
3. For the 503s, a bounded SQL error category would help separate deadlock, timeout and
   other database failures without logging payloads. These logs do not measure
   device networking, polling gaps, background suspension, or partner-device visibility.

No deployment, production setting change, test traffic, or purchase was needed for this check.
