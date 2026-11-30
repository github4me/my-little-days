# App Review preparation

**8 October 2026 update:** iOS **0.2.1 (55)** is now **Ready for Distribution**, and its 5 October submission `2a048c2c-10d0-4f53-849f-4eae27258faf` is complete. All three coffee purchases are approved. No release action on that version was taken in this update task.

The owner authorised the latest changes, screenshot/metadata corrections and submission for release. Because 0.2.1 is already public, the update is **0.2.2 (58)**, not a replacement build under 0.2.1. The new version `106b401f-6cb4-4234-b56f-d5d4b0a3e2c1` was **submitted at 11:28:58 UTC on 8 October** in submission `2d5378c0-b7b3-4194-b5f6-3c382ed9890a`. At 11:29:03 UTC, both version and submission were **WAITING_FOR_REVIEW**, with **AFTER_APPROVAL** automatic release. The selected build is the validated 58, `5f4fadbe-4e4f-48f7-9ed8-3e631e1db58f`. This is successful submission, not approval or publication of 0.2.2.

The [exact saved review notes](review-notes.txt) describe build 58 and were reread before submission. All 12 selected gallery images are COMPLETE (five new iPhone, six new iPad and one retained valid Watch image). Existing approved coffee products/private review assets are unchanged. Build upload, processing, selection and final submission have separate evidence in the runbook; the published 0.2.1 remains available.

Reviewers continue to use their own email inbox for one-time codes, as directed by the owner. The earlier approval does not guarantee acceptance of an update or independently verify this access path. Keep any future reviewer credentials and private contact details in App Store Connect, not in this file. No real family records are used in replacement store screenshots.

## Review walkthrough reference

Use [review-notes.txt](review-notes.txt) for the exact current submission text, including the new Overview layout, display defaults, feed discard, breast-side indicators and Chinese names. The longer reference below explains the unchanged access and purchase behaviour.

My Little Days is a parent/caregiver baby-record diary. Personal recording works without an app account. Optional family sharing requires sign-in through Microsoft Entra External ID; please do not interpret offline access as access to all features.

Offline walkthrough:
1. Open More and set a fictional baby profile.
2. Use Today to record a feed, nappy or sleep; Care provides daily-care records and play check-ins.
3. In Records, expand Overview and Daily rhythm to view history and the sleep/feed timeline. Growth shows entered measurements and reference charts.
4. More contains language, appearance, reminders, backup/export, Privacy & support and Buy me a coffee.
5. In the updated build, open More → Privacy & support → Privacy policy or Support website. These open the public English-language pages in the browser without requiring an app account. The in-app explanations and contact email remain available offline.

Family walkthrough:
For optional family sharing, use an email address whose inbox you can access. Open More → My account, continue to Microsoft sign-in, enter your email address, and retrieve the one-time verification code sent to that inbox. Complete any first-time registration prompts. There is no fixed app password or preconfigured review account; the code must be received directly by the reviewer, not forwarded by the developer. Use a fictional baby profile and create a separate review-only family through the normal confirmation flow. A second reviewer-controlled email address can be used on another device to test joining; never join a real customer's family.
Sign in under More → My account, then open Family sharing. Creating a family uploads the reviewed personal history; joining downloads the family's history and replaces personal data after confirmation. Pending offline edits are not marked server-confirmed until the service accepts them. Family members can view shared history; permissions control changes.

Account deletion is available through More → Delete account after sign-in. Administrators first follow the ownership-transfer or eligible family-closure flow. The confirmation explains that deletion removes records created or last edited by that account, which can affect other members. Processing/status is shown; ordinary sign-out or leaving is different and retains accepted contributions. Please use only disposable review data for destructive testing.

Optional purchases:
More → Buy me a coffee → select an amount → tap Support. There are three repeatable consumable tips: Small thanks, A coffee and Big thanks. Each is one-time developer support, not a subscription, charitable donation, physical coffee or feature unlock. No app account is needed. Prices are supplied by StoreKit for the current storefront and refreshed before checkout. A changed quote requires review and another deliberate tap before payment can proceed; unavailable prices block checkout. Purchases are not offered on Watch or widgets. The three products are already approved and unchanged; do not create duplicate product submissions for this update.

The Watch companion exchanges records with its paired iPhone. Widgets show a saved summary and may update later than the main app. Family-entry push notifications are disabled; care reminders are locally scheduled after permission on each phone.

The app does not diagnose or treat medical conditions. Care guidance is reference material for caregivers and includes visible safety warnings. For product support: contact@reticle.com.au.

## Private review fields and access

- Contact first name, last name, email and phone were all present at the 5 October 01:41 UTC API check and preserved/read back in the new 0.2.2 review details on 8 October. No private values are copied here.
- Owner decision on 5 October: reviewers use their own email and receive one-time codes themselves. No shared inbox, reusable password or pre-created demo account is supplied. The notes explain optional family sign-in explicitly. Verify the actual Apple sign-in-field requirements and resolve any requirement for demo credentials before submission; do not invent credentials or claim the access method was accepted by Apple.
- Optional private review attachment demonstrating account/Watch behaviour if needed; it does not replace usable access.

### Earlier dedicated-inbox proposal — superseded by owner decision

The owner declined this proposed shared-review-inbox approach on 5 October and
directed reviewers to use their own email addresses. The earlier steps below are
retained as a fallback only if Apple requests demo access; they are not authorised
for implementation by the current instruction.

The configured customer flow is email-one-time-passcode-only (runbook section 8;
`PublicIdentityAdmission.cs`). There is no app password to supply. Do not enable
another identity provider, bypass authentication or turn on the existing demo
environment to make review easier.

1. The owner supplies a dedicated review-only inbox and authorises access for
   Apple. It must not contain personal mail, support correspondence or recovery
   access to another service. Keep credentials out of this repository/chat.
2. Verify that a reviewer on a fresh device can independently retrieve a current
   sign-in code. Developer-forwarded codes and an untested mailbox login are not
   an unattended access solution. Do not disable security on an existing mailbox.
3. Create a disposable customer account through the normal production flow and
   a separate fictional family. Do not attach the account to a real family.
   Confirm ordinary recording and server-confirmed family access in build 55.
4. Record the exact verified steps and mailbox location in private App Review
   Information; clearly distinguish mailbox access from the app's code-based
   sign-in. Resolve the actual UI's required fields without inventing a password.
5. Replace the family-walkthrough placeholder only after this succeeds. Keep
   access working throughout review; any deletion test uses separately authorised
   disposable data and must not invalidate the submitted review account.

This is a proposed access approach, not evidence Apple has accepted it. If it
cannot provide reliable independent access, agree an alternative with App Review;
do not silently substitute reviewer self-registration or a restricted demo.
[Apple's review-access requirement](https://developer.apple.com/app-store/review/guidelines/#before-you-submit)

## IAP review notes

The three existing private IAP review screenshots and approved products were rechecked on 8 October and are retained for this unchanged purchase flow. If a later product change needs new review assets, upload actual screenshots showing the selected amount and current storefront currency/price, not edited or mocked prices. These are review assets, separate from public listing screenshots.

### Small thanks

Product: `com.littledays.babylog.tip.small`. Consumable, repeatable, one-time developer support. Australian base price AUD 1.99; prices in other storefronts are localised by Apple. Open More → Buy me a coffee, select Small thanks, then tap Support to open Apple's confirmation. No app account is required. No subscription, physical item, charitable donation, entitlement or feature unlock. Review with the accompanying app version.

### A coffee

Product: `com.littledays.babylog.tip.coffee`. Consumable, repeatable, one-time developer support. Australian base price AUD 3.99; prices in other storefronts are localised by Apple. Open More → Buy me a coffee, select A coffee, then tap Support to open Apple's confirmation. No app account is required. No subscription, physical coffee, charitable donation, entitlement or feature unlock. Review with the accompanying app version.

### Big thanks

Product: `com.littledays.babylog.tip.generous`. Consumable, repeatable, one-time developer support. Australian base price AUD 5.99; prices in other storefronts are localised by Apple. Open More → Buy me a coffee, select Big thanks, then tap Support to open Apple's confirmation. No app account is required. No subscription, physical item, charitable donation, entitlement or feature unlock. Review with the accompanying app version.
