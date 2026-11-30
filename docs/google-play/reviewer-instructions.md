# Google Play reviewer instructions — draft

My Little Days is a diary for adult parents and caregivers, not an app for a baby
to operate. Offline personal recording needs no app account. Optional family
sharing and AI require email sign-in. No Android purchase/subscription flow is
included; Apple Watch and iOS widgets are not Android features.

## Access

More → My account → Login opens Microsoft sign-in. Registration/sign-in uses an
email one-time code, not a fixed password. Use an inbox you control; never request
a customer's email code. Before submission, verify Google's app-access rules and
provide an acceptable reviewer-access arrangement in Console. Do not assume that
the Apple own-email review arrangement automatically satisfies Google, and do not
disable MFA/OTP or loosen production authorization to make review possible.

## Suggested walkthrough

1. Create a fictional baby profile and fictional records; check offline recording,
   timers, bottle amount selection and recent charts in Records.
2. Sign in with the approved review-access arrangement. In Records → Sleep
   guidance, review AI consent and choose Enable AI. Optional sharing includes
   age in days, timezone/current time, sleep/feed times/types/amounts from the
   previous seven complete dates and today, and the previous same-day estimate.
   The server processes requests through OpenAI. Do not use real child data.
3. AI estimates only remaining sleep and windows to begin settling until the next
   local midnight; it never modifies saved records. Green marks recorded sleep,
   red estimates sleep, yellow marks windows in which to begin settling. The
   full-day dial uses two connected turns. Suggestions are not medical advice or
   guaranteed sleep times; no web browsing or local fallback predictor is used.
4. Change a fictional sleep/feed record and check automatic re-estimation. Switch
   apps and return during generation to check durable-task reconnection. Turn
   off AI to stop future sharing and request connected cleanup.
5. Family sharing is optional and not required for AI. If testing it, create a
   disposable fictional family. A second reviewer-controlled account may join
   only after reading the replacement warning. Never join an existing customer
   family or perform destructive tests with real records.
6. More → Delete account shows prerequisites/confirmation and server deletion
   progress; use disposable review accounts/data only. Ordinary family leaving
   keeps contributed records; account deletion has different documented effects.

## Operator-only checks before pasting into Console

Resolve reviewer access, final privacy/disclosure consistency and external
account-deletion URL. Deployed diagnostics retain full successful/failed AI
provider exchanges and restricted task correlation for seven days. Current
public/in-app retention text does not yet match this; do not conceal the mismatch
or mark the release ready. Confirm final package/version and native acceptance.
Support: contact@reticle.com.au.
