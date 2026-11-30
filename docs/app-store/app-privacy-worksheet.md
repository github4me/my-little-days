# App Privacy worksheet — published mapping and evidence

Updated 5 October 2026. **The 11-category privacy label was published**, after the owner explicitly confirmed accuracy and authorised Apple's final declaration about guidelines, applicable law and future updates. The UI confirmed “Published a few seconds ago by Chao Wang.” This records publication, not independent legal certification. Cover the final binary, backend, identity provider and other service providers, not only the default signed-out path.

All 11 categories below were published as **linked to identity**, **App Functionality**, and **not used for tracking**. Other User Content and Other Data Types additionally use **Product Personalization** for saved play choices and profile/age-based suggestions. Final preview showed Data Linked to You only. A wizard issue initially left the new personalization purpose unlinked; both categories were explicitly corrected and reread before publication. No GPS access, advertising tracking, new analytics SDK or server-side purchase-history collection was inferred or added.

The app supports optional server-side family sharing, so **“No data collected” is not an accurate whole-app answer**. On-device-only personal records differ from shared records transmitted to and retained by the service. Optional collection is not automatically exempt. [Apple data-disclosure definitions](https://developer.apple.com/app-store/app-privacy-details/)

## Mapping from reviewed functionality

### 8 October 2026 — update readiness check

At **10:46:46 UTC**, the now-public [Australian product page](https://apps.apple.com/au/app/my-little-days/id6809826484) was checked against the mapping below. It exposes exactly these 11 data types under **Data Linked to You / App Functionality**, with **Product Personalization** additionally on Other User Content and Other Data Types. No tracking category is shown. This verifies the published label, not the contents of an unpublished App Privacy wizard draft. No privacy answers or declarations were changed or republished in this task.

The 0.2.2 (58) candidate uses the latest build-57 runtime source with version metadata updated; it introduces no new service or data collection in this update. The public privacy policy now explicitly explains Microsoft's IP-derived approximate sign-in location and browser/OS diagnostics already covered by the label. The support page documents the 0.2.2 Records defaults and feed-discard flow. GitHub Pages returned HTTP 200 and byte-for-byte matched the reviewed generated pages. Seven-year support/deletion-receipt targets, the documented absence of automatic receipt expiry and account-deletion semantics remain unchanged. No backend retention change or legal-compliance certification is implied.

| Apple data type | Relevant information | Published purpose/linkage | Remaining verification |
| --- | --- | --- | --- |
| Contact Info → Name | Account display name and shared baby name | App Functionality; linked to account/family | Confirm identity fields and all server copies |
| Contact Info → Email Address | Sign-in identity and family invitations | App Functionality; linked | Include identity provider and support collection where applicable |
| Identifiers → User ID | Authentication subject/account and related family attribution | App Functionality; linked | Review persistent deletion/status records as well as active membership |
| Identifiers → Device ID | Retained installation IDs used when revoking earlier push registrations | App Functionality; linked | Source confirms revocation remains enabled even with the family-entry feature disabled; not an advertising ID |
| Health & Fitness → Health | Shared feeding, sleep, growth, temperature and care information | App Functionality; linked | Review all structured fields; do not omit because entered manually or about a baby |
| User Content → Photos or Videos | Optional shared baby avatar | App Functionality; linked | Personal-only photos are distinct; only selected photo is uploaded |
| User Content → Other User Content | Notes, milestones, play check-ins/selections, reminder titles/rules | App Functionality and Product Personalization; linked | Review whether any fields belong in a more specific category |
| Other Data Types | Shared profile birth date/sex and remaining uncategorised fields | App Functionality and Product Personalization; linked | Reconcile against Health and current Apple definitions; avoid needless double-classification |
| User Content → Customer Support | Data sent with a support request | App Functionality; linked | Assess Apple's optional-support disclosure criteria and actual mail/ticket retention; not automatically exempt |
| Location → Coarse Location | IP-derived approximate location in the identity provider's sign-in records | App Functionality/security; linked | Provider-documented collection; not GPS or precise location access by the app |
| Diagnostics → Other Diagnostic Data | Authentication outcomes, error details, browser/OS and related security diagnostics | App Functionality/security; linked | Include provider-managed sign-in records even when optional App Service logging is off |

This is the published mapping, not evidence that every field or provider retention practice has been independently audited. Account-based shared data is not anonymous merely because internal identifiers are used. Reassess disclosures whenever actual data practices change.

### 5 October entry and owner clarification

The browser sign-in blocker was resolved. A live draft stating **Data Not
Collected** was observed and corrected: nine verified categories were saved
(Name, Email Address, Health, Photos or Videos, Customer Support, Other User
Content, User ID, Device ID, Other Data Types). This was a draft save, not Publish;
Apple reported Additional Setup Required. The later per-type read-back and
publication supersede this intermediate checkpoint.

The owner initially selected “There are additional uses or services”, then
answered **“nothing”** when asked to identify them. The later answer corrects the
earlier choice: no additional advertising/data-broker uses, analytics services or
identifiable purchase-report exports were reported beyond the reviewed services.
No credentials or customer records were requested or supplied for this inventory.

The completed draft then added Coarse Location and Other Diagnostic Data:
[Microsoft documents](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-in-log-activity-details)
retained sign-in details including account identifiers, browser/OS, outcomes and
IP-derived location. This is provider documentation, not an inspection of actual
customer log rows. Classify those two types as linked, App Functionality and not
advertising tracking. The Other Data Types category includes birth date/sex;
birth date informs age-based suggestions. Other User Content includes saved play
preferences. Include Product Personalization for those two categories in addition
to App Functionality, not automatically for all data types.

Do not infer a new crash/analytics SDK, payment-card collection or server purchase
history from Apple's independent StoreKit/distribution operation. Reviewed
transaction handling remains on device with no receipt upload to the family API.
The later final Publish action and published state were verified as recorded above.

## Ongoing evidence and operational limits

- **Diagnostics/IPs:** inventory Azure App Service access/diagnostic logs, Entra sign-in/audit logs, Apple crash/analytics exports and support attachments. Record what is retained, why, retention and linkage. Repository warning-level logging does not prove hosting logs are off. Categorise IP addresses by actual use; do not invent Location collection or omit retained diagnostic identifiers.
- **Device identifiers/push:** the current family-entry push feature is disabled, but earlier registered installations can require revocation. Check remaining server installation IDs/tokens and their retention rather than assuming the disabled UI means no stored identifiers.
- **Purchases:** reviewed StoreKit handling is on device, uses a fresh per-attempt UUID, and does not upload purchase receipts/history to the family backend. Confirm Apple's developer-accessible reports, any exported identifiable purchase data and actual SDK behaviour before deciding whether Purchase History or other disclosures apply. Apple processing is not identical to developer collection.
- **Tracking/ads:** no advertising or cross-app tracking integration was identified in the reviewed app. Confirm provider/business practices before selecting “not used for tracking”. Do not equate linked data with advertising tracking.
- **Other sensitive information:** inspect structured fields, not every possible word users might enter in generic notes. Confirm whether any explicit sensitive category beyond health is requested.
- **Third parties:** verify Microsoft identity/backend, Apple, support-mail/ticketing and any website/webview collection. Compare release dependencies and privacy manifests with actual operation. Policy wording cannot replace this inventory.
- **Public website host:** the user selected GitHub Pages. GitHub documents visitor-IP security logging, even without sign-in. Disclose this on the public site and assess App Privacy implications against how the final app opens the site; do not automatically classify external-site traffic as baby-data collection or promise “no logs”. [GitHub Pages data collection](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection)
- **Retention and deletion:** the user approved seven-year retention for deletion/status receipts on 5 October, separately from seven-year support-email retention. This is not a seven-year delay to deleting account/baby data. The reviewed service has no automatic receipt expiry; define its retention clock/eligible rows and verify safe enforcement before claiming it publicly. Preserve pending deletion jobs, active-family operation receipts and restoration safeguards. The 5 October live SQL check confirmed a seven-day restore window with no LTR policy; provider-log retention and deletion completion evidence remain separate checks.

## App Store Connect entry sequence

### Evidence checked on 5 October

- `FullFamilyProfile` and family snapshot contracts retain the shared name,
  birth date, sex, records, member attribution and invitations. Shared collection
  cannot be answered “No” based on the separate offline-only path.
- Birth date is used for feeding presets and play recommendations. Assess the
  Product Personalization purpose for the applicable collected profile data;
  do not apply that purpose automatically to every record type.
- `FAMILY_ENTRY_PUSH_ENABLED=false` disables new family-entry push operation,
  while `useFamilyPush` still reconciles old registrations for revocation.
  Stored installation identifiers therefore remain an inventory question.
- Build 55 contains fixed public website links opened in the external browser,
  with no account/family fields added to their URLs. This is not an embedded
  webview; website security logs remain disclosed by the public policy.
- The live Azure observations recorded earlier today cover App Service logging,
  diagnostic settings and portal Application Insights integration only. They do
  not establish the contents or absence of Entra/provider logs, report exports or
  database-level auditing. No private family rows or sign-in events were queried.
- Existing owner confirmations remain Outlook support mail and a seven-year
  retention target for both support mail and deletion/status receipts. Automatic
  receipt expiry was explicitly deferred; no backend change is part of this task.

The earlier browser sign-in/connection blocker was resolved. The collection
answers and final preview were reread, the owner approved the completed mapping,
and separately authorised acceptance of Apple's final declaration at action time.
Publish succeeded. The policy URL by itself was not used as evidence of publication.

1. Apps → My Little Days → App Privacy. Enter the final, public policy URL.
2. Answer collection questions using the approved inventory above, then set purposes, identity linkage and tracking for each applicable data type.
3. Review the product-page preview against the public policy and final build.
4. Only an authorised owner/operator who has confirmed accuracy should select **Publish**. Save the date and non-secret evidence in the runbook.

Policy drafting also used the [OAIC's explanation of privacy-policy contents](https://www.oaic.gov.au/privacy/your-privacy-rights/your-personal-information/what-is-a-privacy-policy). Applicability of particular laws, international-distribution obligations and any legal exceptions require owner/legal review; this worksheet does not certify them.
