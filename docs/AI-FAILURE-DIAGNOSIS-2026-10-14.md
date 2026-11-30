# AI unavailable diagnosis — 14 October 2026

Status: diagnosis incomplete; no API repair or live-provider success is claimed.
The owner requested a fix and TestFlight delivery after the app displayed
`AI建议暂不可用`. After being informed that this diagnosis is blocked, the owner
separately requested upload of the existing UI candidate. Build 70 was uploaded
at 13 October 23:05:51.276 UTC; its delivery and Apple/device acceptance are
tracked in [the UI release record](AI-BRAIN-ANIMATION-FIX-2026-10-14.md).
That upload does not resolve or establish the cause of this API failure.

## Confirmed boundaries

- Sequential anonymous checks at **13 October 22:37:10 UTC** (14 October
  09:37:10 AEDT): `/health/live` **200** in 314 ms, `/health/ready` **200** in
  151 ms, and `/v2/sleep-predictions/capabilities` **401** in 67 ms. These prove
  reachability and the anonymous authorization boundary, not signed-in SQL or
  provider inference.
- The last verified backend deployment is
  `46a50aa9d1987d8f69c5e6c7f727893a72c54884`, workflow `38464800939`;
  [deployment evidence](AI-TIMEOUT-BACKEND-2026-10-14.md) records completion at
  13 October 20:48:33 UTC. Its `SleepAiService.cs` SHA-256 is
  `269ab61b1ad9c5c4c6b718e8c0dc6321eae7a226b7a4b9ecad18ec95d4742ba7`;
  the local provider file used for this diagnostic matches. A generic health
  response is not independent proof of the running binary revision.
- Fresh Azure portal navigation showed **App Service logs → Application
  logging: Off**. The existing provider catches timeout, SDK and HTTP errors
  into the same `unavailable` result without recording a safe reason. No
  request-specific historical cause was obtained. The screenshot does not
  establish timeout, quota exhaustion, model refusal or invalid output.
- Current visible AI settings show enabled, model `gpt-6-luna`, temperature
  support false, and a masked/present API key. No value was edited and no key
  was revealed or copied.

The existing six-provider-attempts/account/hour guard counts a repair attempt
separately. The 4,096 output-token limit and exact isolated timestamp validation
also remain. These are diagnostic candidates, not established causes, and none
was relaxed. Earlier live smoke evidence covered schema 1, not the current
whole-day schema 2 path.

## Offline evidence and bounded live probe

Operation-only evidence is under
`work/ai-failure-release-20261014/diagnostics/`:

- `request.json` / `provider-request.json`: **73 wholly fictional records**,
  the previous seven days plus today, with an ongoing sleep and fractional
  timestamp boundaries. Fixture time is `2026-10-14T09:30:00+11:00`; no real
  family records are used. The prompt/schema are extracted unchanged from the
  provider file above. `probe-source-evidence.json` binds their hashes.
- `provider-probe.py` / `provider-probe-command.txt`: prepared for the existing
  remote SSH console. The key stays in remote process memory; requests use
  approved project `proj_Z63Ed6CGtNfXyC5QIHmui8gg`, model `gpt-6-luna`, strict
  JSON schema, 4,096 output tokens, `store:false`, `background:false`, no tools,
  no reasoning override, no redirects or retries, and a **60-second wall limit**.
  Output is limited to safe status/error/completion/token/duration metadata and
  fictional model output for validation. **Zero live provider calls executed**;
  the task's allowance remains at most **two sequential synthetic calls**.
- `validate-backend.cs`, `validate-client.ts`, `validator-readme.md`: the actual
  backend and client validators accept the known-valid hand-authored control,
  including its server-serialized envelope. This establishes the harness only;
  the control is not AI output or accuracy evidence.
- `probe-sdk-reasoning.cs` / `sdk-reasoning-evidence.json`: offline interception
  through the actual pinned SDK and provider adapter accepted all four valid
  response shapes: message-only, empty reasoning summary, text reasoning
  summary, and synthetic encrypted reasoning with an empty summary. Each
  returned unchanged text, `Completed`, null finish reason and no continuation;
  backend validation accepted each. The outgoing wire had no reasoning field.
  **No network calls occurred.** Normal reasoning content is therefore not
  shown to be the adapter bug; live incomplete-output behavior remains untested.

## Pending operator step

**Location:** the existing Azure portal App Service
`little-days-api-522fpstfbtds2` → **Development Tools → SSH → Go**.
Resource group: `my-little-days-pilot-rg`; hosting tenant:
`7b7e6e31-a778-4334-aee2-e969fa27fd0e`; subscription:
`4768a858-f23f-4a39-bb64-eabc9c142627`.

The SSH launch reached the normal Azure sign-in redirect, then Chrome reported
that another extension UI was open and blocked automation. The owner needs to
complete or dismiss that extension panel and say it is ready. Do not work around
the browser block or create new access. Expected verification: the same app's
SSH console becomes usable; then run the bounded synthetic probe, inspect only
the allowlisted result, and validate its untouched output before choosing a fix.
Until then, no provider diagnosis or service repair is established.

No Azure settings, logging configuration, provider credentials, model, approval
gates, retention controls, AU$50 budget safeguards, infrastructure or production
family records changed. No retention or spending dashboard was reopened.
