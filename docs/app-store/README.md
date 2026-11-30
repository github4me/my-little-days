# App Store submission pack

Updated 5 October 2026: **iOS 0.2.1 (55) was submitted for App Review at approximately 10:35 UTC / 21:35 Melbourne time**, together with Small thanks, A coffee and Big thanks. All four items show **Waiting for Review** in [submission 2a048c2c-10d0-4f53-849f-4eae27258faf](https://appstoreconnect.apple.com/apps/6809826484/distribution/reviewsubmissions/details/2a048c2c-10d0-4f53-849f-4eae27258faf). **Manual release remains selected**: this is not approval or public release. Earlier checkpoints below are historical.

**Current submission configuration:** build 55 is VALID and App Store eligible; listing text and ordered screenshot assets were verified unchanged when replacing build 54. App Privacy's 11-category label was published after the owner's explicit accuracy and final-declaration approvals. The app is Free in all 175 currently supported regions on release. All three required IAP review screenshots are COMPLETE and use genuine build-55 captures; optional marketing images were not added. Review notes explain reviewer-owned-email sign-in codes for optional family sharing. Apple has not yet accepted that access method or approved the app.

**5 October document-link repair (09:49 UTC):** enabled GitHub Pages from
`main` → `/docs` in the privacy repository. Deployment
[37292195290](https://github.com/github4me/my-little-days-privacy/actions/runs/37292195290)
succeeded at the existing approved commit. Both public pages and the stylesheet
returned HTTP 200 and matched their approved local files byte-for-byte; desktop
browser navigation between Support and Privacy also passed. Apple's privacy URL
had acquired an incorrect trailing `/docs/`; corrected and read back the exact
Privacy Policy URL below. Support URL was already correct. Other Apple metadata,
screenshots, build 54 and manual-release draft state were preserved. This publishes
the website, not Apple's App Privacy questionnaire or an App Review submission.

**5 October Apple URL update (01:37 UTC):** at the user's explicit direction,
saved and read back the Support URL and Privacy Policy URL listed below in the
English (Australia) App Store Connect draft. Publication of the website was
assumed as requested, not independently verified. Only those two fields changed;
build 54, screenshots, locale, manual release and Prepare for Submission state
were preserved. The earlier Pages observation below is historical, not a fresh
check. No App Privacy answers were published and no review was submitted.

**5 October publication update:** the user explicitly declined backend retention
changes and requested publication. Public support/privacy HTML and CSS were
committed through the GitHub plugin to `github4me/my-little-days-privacy`, `main`,
commit `db730f005a195054a882713008607595c3509a74`, and all five repository files
were read back byte-for-byte. GitHub Pages activation is still pending: its
settings showed branch None (disabled), and Chrome reported a blocking extension
popup before configuration could be completed. The site root still returned 404.
No Apple metadata or backend changed. The public policy explicitly says that the
seven-year deletion/status retention target is not automatic or a guaranteed
erasure deadline. The earlier implementation gate below is deferred at the
user's direction, not completed or silently claimed as enforced.

## Prepared material

- [Support page](support.md): public-facing help and contact copy.
- [Privacy policy](privacy-policy.md): publication text disclosing current retention limitations.
- [App Review notes](app-review-notes.md): reviewer walkthrough and three coffee-product notes.
- [Privacy worksheet](app-privacy-worksheet.md): published disclosure mapping and evidence limits.

The user selected **GitHub Pages in `github4me/my-little-days-privacy`**, superseding the earlier reticle.com.au plan. The repository contains the publication files at the commit above. The following URLs are saved in App Store Connect and publicly reachable, verified on 5 October at 09:49 UTC:

| Content | Saved URL | App Store Connect destination |
| --- | --- | --- |
| Support | `https://github4me.github.io/my-little-days-privacy/` | iOS App 0.2.1 → English (Australia) → Support URL |
| Privacy policy | `https://github4me.github.io/my-little-days-privacy/privacy/` | App Privacy → Privacy Policy URL, English (Australia) |

Publish only the approved public-page content, not this checklist, the worksheet, review credentials or draft annotations. This destination repository is public: even an unmerged branch is not a private place for unfinished policy or operational material. Use the GitHub plugin for commits. Keep reticle.com.au and its DNS unchanged.

After approval, place the support page at `docs/index.html`, the policy at `docs/privacy/index.html`, and `.nojekyll` at `docs/.nojekyll` in the **privacy repository**, not the app repository's internal `docs/` tree. In the privacy repository's **Settings → Pages**, choose **Deploy from a branch → main → /docs → Save**. Verify the actual published URL and both pages before entering either in Apple metadata. [GitHub publishing-source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## What is already in place

The 5 October live audit found:

- Version 0.2.1 (55), English (Australia) only, manual release, Waiting for Review; icon present.
- Screenshot sets complete: 5 iPhone, 3 Watch, 4 smaller-iPad and 4 required 13-inch iPad captures. Do not upload duplicates.
- Description, keywords and copyright populated. Copyright: `2018 Reticle Information Technology Pty Ltd`.
- Three consumable coffee products and their localisations exist; user-approved Australian base prices are **AUD 1.99 / 3.99 / 5.99**, with all Apple-supported IAP territories selected. Storefront prices vary.
- Paid Apps, banking and tax were confirmed complete by the user; this is not an independent current Business-page verification.

## Finish in this order

### 1. Approve and publish the two public pages

- [x] Legal operator confirmed by the user on 5 October: **Reticle Information Technology Pty Ltd**, matching the saved app copyright. The different reticle.com.au footer is not the authority for this app's legal name; do not copy its ABN.
- [x] User-reported support email service and retention: **Outlook, seven years**. Do not infer verified enforcement, processor geography or absence of forwarding from that confirmation.
- [x] User-approved deletion/status receipt retention: **seven years**, confirmed on 5 October. This does not postpone deletion of baby records or accounts, change the seven-day SQL restore window, or authorise expiry of pending jobs/active-family operation receipts.
- [x] Live Azure check on 5 October: family API/SQL in Australia Southeast; customer sign-in tenant primary copy in Australian datacentres. SQL Basic has a seven-day restore window and no long-term backup policy or available LTR backups. API application logging is Off, diagnostic exports absent, and portal Application Insights integration not enabled. These scoped observations do not prove an absence of all provider logs or Australia-only processing.
- [ ] Deferred by the user: define the retention clock and exact eligible deletion/status rows, then implement and verify seven-year expiry without weakening old-token rejection, restore/revocation reconciliation or retry safety. No backend changes are authorised by the publication request. The policy instead discloses the absence of automatic expiry and the possibility of longer retention.
- [ ] Finish the remaining privacy-policy operational facts: provider logs/exports, delayed-deletion handling, actual mail hosting/overseas processing, and any additional processors/copies. Support-mail and deletion/status receipt retention periods are already owner-confirmed as seven years; do not ask for those durations again.
- [x] Identify the publishing repository: `github4me/my-little-days-privacy`, public, `main`; initialise instructions only.
- [x] Publish approved content and enable/verify Pages at the paths above. Completed 5 October at 09:49 UTC: `main` → `/docs`, successful deployment, both pages and CSS HTTP 200 with exact content parity. The approved policy includes GitHub Pages' visitor-IP security logging.
- [ ] Confirm `contact@reticle.com.au` receives support mail. The `mailto:` destination is correct; delivery was not tested.
- [x] Verify unauthenticated HTTPS access and desktop browser navigation between both pages. No login wall or preview banner appeared; public content matched the approved files.
- [x] Owner confirmed that the links worked on the phone and supplied build-55 screenshots. This is owner-reported link acceptance; email delivery and a full native accessibility pass remain unverified.
- [x] Enter the URLs in the fields above, save and read them back. Rechecked 5 October at 09:49 UTC and repaired an incorrect `/docs/` suffix on Apple's privacy URL. en-AU remains the only listing locale.

### 2. Close the in-app policy-link gap

**Implemented in local source on 5 October:** `src/PrivacySupport.tsx` now places
Privacy policy and Support website links above the existing explanations. The
destinations match App Store Connect, labels/hints/errors cover all 12 app
locales, and a failed browser handoff exposes a selectable URL for recovery.
Existing offline explanations and email support are preserved. No account or
family data is appended to either URL.

**Submitted, not yet released:** Apple build 54 lacks these links. Local build **55**
was signed in Release configuration and installed in place on the connected
iPhone 11 on 5 October. It is development-device signed, not App Store signed.
Startup was blocked by the locked phone; browser handoff and native accessibility
checks remain pending. A separate App Store-signed build **55** passed Apple
validation and was uploaded at 02:39 UTC. At **02:56 UTC**, Apple reported
**VALID / IN_BETA_TESTING**, assigned to the existing internal Team (Expo) and
Early Birds groups; the upload resource is COMPLETE without errors or warnings.
External beta review was not submitted in that upload step. The owner later
confirmed the phone links worked and supplied build-55 screenshots. On 5 October
at 10:29 UTC the App Review selection was verified as build 55, and at approximately
10:35 UTC that build was submitted with all three coffee purchases. Comprehensive
native acceptance remains separate and is not certified by submission.
Apple requires an accessible policy link both in the app and in metadata.
[Apple privacy requirements](https://developer.apple.com/app-store/review/guidelines/#privacy)

### 3. Complete privacy and declarations

The earlier 5 October 01:41 UTC read-only check found an existing **4+** age rating
(health/wellness true, medical/treatment information **NONE**) and content rights
set to **DOES_NOT_USE_THIRD_PARTY_CONTENT**. The tasks below are now accuracy
checks of saved answers, not proof that those fields are empty. Neither answer
was changed or certified by the in-app-link task. A later live browser check
showed **9+** in most regions, **12+** in Vietnam/Brazil and **ALL** in Korea,
non-trader DSA status, not-regulated-medical-device status, and unchanged content
rights. Those existing owner-managed declarations were preserved, not independently
legally certified. The accuracy checks below remain owner responsibilities.

- [x] App Privacy published on 5 October after explicit owner approval of the 11 data types/purposes and Apple's final declaration. Preview showed Data Linked to You, with no advertising tracking. See the [privacy worksheet](app-privacy-worksheet.md).
- [ ] Complete **General → App Information → Age Rating** using actual content. Proposed: parent/caregiver audience, not Made for Kids; health/wellness topics present; medical/treatment content is not “None” because of urgent-care guidance and reference material. Assess its frequency in the final build. There is no public social feed/chat, advertising, gambling or loot-box feature in the reviewed app. Private family sharing is not automatically Apple's broadly distributed UGC capability; answer against the current definition, not a blanket “No”. Let Apple calculate the rating. [Definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- [ ] Complete **Content Rights** after checking bundled WHO/reference material, icons, fonts and linked/embedded third-party content. Do not declare “no third-party content” merely because the source code is owned by the developer.
- [ ] Complete **App Information → App Store Regulations & Permits → Regulated Medical Devices**, where applicable to the selected territories/category. A “not medical advice” disclaimer is not evidence of regulatory classification. Confirm with the responsible owner/adviser before attesting. [Apple declaration](https://developer.apple.com/help/app-store-connect/manage-app-information/declare-regulated-medical-device-status/)
- [ ] Confirm EU trader/DSA information, tax category and any territory-specific requirements in App Store Connect. Do not infer completion from the Paid Apps agreement.

### 4. Prepare Apple’s access

- [x] Contact first/last name, email and phone are present under **0.2.1 → App Review Information**, rechecked 5 October at 01:41 UTC. These are private review fields, not public support copy. Do not put them in this repository.
- [x] Owner chose reviewer-owned email with directly received one-time codes, superseding the dedicated-inbox proposal. No fixed password, shared mailbox, fabricated credentials or authentication bypass was added. Apple may still request a demo account or additional access information; acceptance of self-registration is pending.
- [x] Replaced “No sign in is required” with the 2,905-byte [saved review notes](review-notes.txt), read back at 09:58 UTC. Notes explicitly distinguish account-free personal use from authenticated family sharing. Private review contacts were preserved; the existing demo-account-required flag remains false.
- [ ] Verify the final native build: personal recording, same-account pending sync/re-authentication, fresh family access on two devices, backup export, real directory deletion with disposable data, and Watch/widget behaviour. Keep existing retention/recovery acceptance gaps open until demonstrated; never delete a real family for testing.

### 5. Finish the coffee purchases and distribution

- [x] Uploaded required review screenshots for all three products; Apple returned COMPLETE with matching checksums and 1290 × 2796 dimensions. Build-55 USD prices 0.99 / 2.99 / 3.99 match the live USD catalogue; they are not the earlier stale Australian quote. Existing review notes and commercial settings were preserved.
- [x] All three products passed Add for Review and are now Waiting for Review. Legacy API metadata status briefly lagged the screenshot upload; current submission receipt is the authoritative workflow evidence.
- [ ] Verify AUD prices and a physical-device sandbox purchase/cancel flow; the displayed quote, refreshed quote and Apple sheet must agree. A test purchase requires the operator's explicit confirmation; do not perform a real charge during preparation.
- [x] Submitted all three first-time IAPs with iOS 0.2.1 (55) in one submission. [Apple first-IAP process](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/)
- [x] Owner separately approved Free and all Apple-supported regions for the app. Saved Australia AUD 0.00 and zero-price equivalents in all 175 regions; availability reads Available on App Release. No preorder or public release was initiated.
- [x] Selected the explicitly requested build 55, verified VALID / APP_STORE_ELIGIBLE, preserved Manual release and passed Apple's submission validation. This does not certify outstanding native acceptance tests.

### 6. Final handoff

The owner explicitly authorised submission of build 55. Apple's final receipt
shows four submitted items, all Waiting for Review. Await Apple's review outcome;
do not remove the version from review or switch builds without a new request.
Approval does not release the app because Manual release is selected.

## Evidence and limits

Implementation sources: `src/PrivacySupport.tsx`, `src/family/FamilyScreenView.tsx`, `src/family/messages.ts`, `src/family/familyPushFeature.ts`, `src/support/store.ios.ts`, `src/support/priceQuote.ts`, `server/LittleDays.FamilyApi/DeletionWorker.cs`, and [family contract](../FAMILY-API-CONTRACT.md). App behaviour must be reconciled with the final frozen build, not only this dirty working tree.

See the [runbook](../AZURE-MANUAL-SETUP-RUNBOOK.md) for release, screenshot, 5 October read-only Azure configuration, website publication and App Review submission evidence. The SQL retention check supersedes reliance on the 17 September backup observation for the checked fields. These scoped checks and Apple's successful submission validation are not a complete provider-retention, native-acceptance or legal-compliance certification.
