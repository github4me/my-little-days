# Widget battery fix — TestFlight 0.2.10 (95)

Owner authorized TestFlight on 30 October 2026. This release does not replace
App Review, change public availability, deploy the API or change cloud settings.

## Frozen candidate

- Base: released94 tree `f48c234429f6e1dcf982fece429243224fa84027`.
- Candidate: `35a890e915ea72f2ac8e9311df52969cf43d1ae6`, 544 files.
- Source archive SHA256: `aa52472836d3649fd782956dbe232915602d87c3ec626d5c5395d70046da991e`.
- Exact scope: seven production files, three regression-test files and isolated
  staged build metadata. Other dirty checkout changes are excluded.
- Existing all-widget visibility changes are included, followed by the battery
  fixes in [the implementation report](WIDGET-BATTERY-FIX-2026-10-30.md).

The app stops its background clock/companion timers, suppresses redundant native
publication, uses system live minute text on iOS18+, and coalesces foreground
repair to15minutes. Genuine committed record changes still publish. Legacy iOS
elapsed values and ongoing Home daily totals use bounded5-minute entries.
Widget summary storage alone has no file protection; actual authority, expiry,
account clearing, main database and Watch command protections are unchanged.

## Release checkpoints

06:42UTC preflight: production Expo API/auth/demo fields match. Apple app6809826484,
teamA9974KXQ4G; build95 is unused. Public0.2.9(90) is READY_FOR_SALE, review0.2.10(94)
is WAITING_FOR_REVIEW, AFTER_APPROVAL. Their build relationships remain untouched.

Frozen tests, local archive, signed artifact acceptance, direct Apple validation/
upload, processing and internal tester availability are pending at this checkpoint.
Local EAS24.8.0/Xcode26.5 only; no paid cloud build. Existing Phone/Watch/Widget
profiles, production channel/environment, coffee enabled and OTA disabled remain.

Evidence and operators: `work/widget-battery-release-20261030/`. Artifacts:
`artifacts/MyLittleDays-0.2.10-95*`. No credentials/private records belong in this
report. Physical widget delivery and measured battery improvement remain unverified.

06:44:47UTC: frozen TypeScript and1,320tests pass, zero failures/cancelled/skipped.
Verification log SHA256`918884a178ec946fef25aa314d3a8b04421cba813fad8e91f08b0e451a020eb2`.
The signed local archive is starting. Both paired physical iPhones are currently
unavailable; no device installation or real battery measurement is claimed.

06:54:15UTC: local archive and signed artifact acceptance passed. Phone/Watch/
Widget are0.2.10(95), original App Store profiles, correct App Groups and12locales;
production API/auth/demo0, coffee enabled and OTA off/runtime0.2.10 verified from
the signed package. The retained production JS recompiles byte-for-byte to the
signed Hermes bundle, including the widget battery policy and existing sync/AI
guards. All dSYM UUIDs match. Native35Watch+30Widget tests passed.

- IPA SHA256: `09bc3a17946c970edeb58a4e6231f0cf181c4a3d3d312ab77a759f179c292ed2`.
- Signed Hermes SHA256: `91543a5f29dfac3743d5bbf9dbee84e6a1bb7846e58405dfb500f62399be4083`.
- dSYM ZIP SHA256: `c6b62bd22d62b02015a5925839cf481e202b20f75caa2aefbca9a0043e5599d3`.

Only this build's temporary certificates/keychain/profiles were removed; managed
credentials remain unchanged. ExpoDoctor retains the two prior legacy-config/
patch-version warnings (19/21); dependencies were not upgraded in this fix.
06:53UTC preupload readback again confirmed95absent and review94/public90 unchanged.
Apple validation is running; upload and availability are not yet confirmed.

06:55:50UTC validation passed.06:58:16UTC one direct upload succeeded without
errors; delivery`eb075db5-9d35-4ce4-afd6-a7e5738abf9e`. The uploaded IPA hash
matches the inspected archive. No duplicate upload. Apple processing and actual
internal tester availability are being checked; App Review was not changed.

## Delivered

07:01:38UTC /18:01:38Melbourne: delivery/build
`eb075db5-9d35-4ce4-afd6-a7e5738abf9e` is COMPLETE with no errors/warnings.
0.2.10(95) is VALID/IN_BETA_TESTING and available to the existing Team(Expo) and
Early Birds internal groups. Both groups were already attached; no membership
write, new group or external beta review was needed. No duplicate upload.

Final independent readback confirms App Review0.2.10(94) remains WAITING_FOR_REVIEW
and public0.2.9(90) remains READY_FOR_SALE, with original build relationships and
AFTER_APPROVAL. No App Review submission/replacement, backend deployment, OTA or
cloud-setting mutation occurred. No paid EAS build was used.

TypeScript,1,320mobile/plugin checks,35Watch and30Widget native tests, signed
artifact/code/configuration checks and build-owned credential cleanup are complete.
Summary receipt: `work/widget-battery-release-20261030/completion.json`.
Physical installation, real WidgetKit refresh/redaction behavior and measured
battery savings still require the affected iPhone; TestFlight availability is
not evidence of those outcomes.
