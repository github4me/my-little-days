# Android Data Safety worksheet — not a submitted declaration

19 October 2026. Assess final signed Android behavior and all service providers.
Local-only processing is different from optional transmission; optional collection
still needs the correct Play declaration. User/account IDs are not anonymous data.
This worksheet is not a legal opinion or an assertion that every category is final.

| Flow | Data to assess | Purpose / publication checks |
| --- | --- | --- |
| Email sign-in | Email, account ID, display name; provider sign-in IP/browser/device diagnostics | Account management, security; inventory Microsoft Entra's actual collection and category mapping |
| Optional family sharing | Baby name, full birth date/sex, sleep/feed/nappy/growth/care records, notes, selected photo, shared reminders/play records | App functionality; health information, personal information, photos and other user content as applicable; linked to account/family |
| Optional AI | Age in days, timezone/current time, seven prior complete local days plus today's sleep/feed times/types/amounts, earlier same-day prediction | App functionality/personalization; sent via authenticated server to OpenAI. No name/full birth date/photo/notes/account IDs in provider input |
| AI diagnostic capture | Full provider request and response bodies (success and failure), error/timing/model metadata, server-side task/account correlation | Troubleshooting; sensitive content, not just anonymous diagnostic events. Seven-day expiry and hourly cleanup; backup retention separate |
| Local-only recording | Personal records, local reminder settings, selected personal avatar | Not automatically server collection; check final platform backup policy and SDK behavior |
| Support contact | Sender address and information deliberately emailed to support | Customer support; seven-year support-email retention is separately documented |

## Must resolve before submitting

- Match actual behavior, public privacy policy, in-app consent and console answers.
  Current public/in-app text describes only failed-output diagnostics and does
  not describe deployed full successful/failed request capture. Do not submit a
  false “no history retained / no successful diagnostic capture” answer.
- Map data types/purposes, required vs optional, encryption in transit and
  collection/sharing definitions in the current form. A service-provider exception
  to “sharing,” if applicable, does not erase collection/disclosure obligations.
- Include health-app declaration and the actual sleep/child-care features. Do not
  claim medical-device approval, diagnosis or proven optimal sleep predictions.
- Verify a working in-app deletion request and an external deletion-request URL,
  including owner prerequisites, identity verification and retention exceptions.
  Existing leaving/removal is not account deletion. Deletion of family entries
  created or last edited by the account can affect others; preserve that contract.
- Check hosting/auth/SDK diagnostic behavior rather than assuming log settings
  mean no collection. Do not reopen provider spending/retention dashboards as part
  of this preparation.
- Android billing is absent; do not declare Apple's payment flow as Android's.
  No ads SDK has been added by this task; confirm the final package and all SDKs
  before answering the ads/advertising-ID questions.
- Policy page, Data Safety and any external deletion page are not published by
  this task. Screenshots must use fictional records and exclude real family data.

[Google Data Safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
and [user-data/deletion rules](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en).
