# My Little Days

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Parents and family caregivers recording a baby's everyday care, including while tired or offline.

## Product Purpose

An offline-first baby tracker for feeding, sleep, nappies, growth and daily care. Records and the daily rhythm view help caregivers understand their own recorded patterns.

## Operating Context

Existing Expo / React Native / TypeScript app, with iPhone-first acceptance, an Apple Watch companion and widgets. Family sharing is optional. Browser tests supplement, not replace, native-device testing.

## Capabilities and Constraints

- On 14 October the user clarified that overlapping sleep can be manual recording error. Forward all otherwise-valid minimized records unchanged and explicitly ask AI to interpret conflicting evidence; overlap alone must not block prediction. Never rewrite saved history or end a timer. Reconciled model intervals remain estimates, while unambiguous recorded sleep retains exact endpoints. This supersedes the temporary local overlap-error disclosure, without changing the consent or provider data categories.

- The 13 October refinement requests a whole-local-day AI plan, automatically revised on meaningful sleep/feed changes using the previous accepted same-day plan as context. Renew separate consent for that sharing. No manual refresh or repetitive text record list; full endpoints remain accessible on demand. An active sleep can have an explicitly estimated end without fabricating a recorded wake time. Temporary collapsed validated-output debugging is limited to TestFlight build 65.

- Preserve offline records, family-context isolation and existing synchronization contracts.
- The user confirmed both age-based sleep references/recent trends and estimated remaining daytime sleep windows on 12 October 2026.
- The latest user-approved implementation on 12 October 2026 replaces local forecasting with optional cloud-AI sleep and settling intervals. Inputs are exact chronological age in days, the previous seven complete local dates and today’s sleep/feed records, current time and timezone. The UI only renders validated AI results; it never predicts, shifts or fills future times locally. Failure means unavailable or insufficient data, not a local fallback.
- Predicted sleepStart/sleepEnd describe an entire estimated sleep segment; sootheStart/sootheEnd describe a window to begin settling, not time spent settling. Do not claim clinically proven accuracy or optimality, infer missing sleep as zero, diagnose sleep problems, delay feeds, keep a tired child awake or wake a sleeping child.
- No records-accuracy confirmation is required. Separate explicit, revocable third-party AI data-sharing consent is required before sending data. Omit names, full birth date, notes, photos and account/family identifiers from provider input. Keep results in memory, isolated by current account, family grant/history, baby, records, date and timezone. Missing valid birth date or invalid data must not produce invented timing. Active sleep can have only an AI-labelled estimated end; never a locally invented or recorded wake time.
- Cloud processing is disabled by default until provider credentials, child-data/retention requirements, enforced spending controls, privacy disclosures and release acceptance are verified. Implementation does not authorize deployment or disclosure of real child data. Release destinations require task-specific approval.
- The sleep dial automatically shows the current local calendar half-day: midnight–noon or noon–midnight. Clearly distinguish recorded sleep, predicted whole sleep and suggested settling windows, with complete original dated endpoints even when clipped at the dial boundaries. Crowded labels use readable native-text fallback. Calendar/rendering arithmetic is not prediction.

## Brand Commitments

English name: My Little Days. Simplified Chinese name: 成长小记. Traditional Chinese name: 成長小記. Preserve the current visual language; Apple Human Interface Guidelines take precedence on Apple platforms.

## Evidence on Hand

Existing Records implementation, user-provided screenshots and recorded sleep start/end times. Public sleep references and estimation limitations are documented in docs/SLEEP-GUIDANCE.md. Do not fabricate clinical validation or actual family data.

## Product Principles

- Care tasks first; optional explanation follows the actionable content.
- Distinguish recorded facts, age references and estimates.
- Preserve local data and make uncertainty visible.
- Introduce cloud processing only for the explicitly opted-in AI feature; keep everyday recording offline-first.

## Accessibility & Inclusion

Support system typography and Dynamic Type, VoiceOver, at least 44-point touch targets, Chinese/English and existing locale behavior, small and large screens, and adaptive light/night appearance. Other platforms retain platform-appropriate controls.
