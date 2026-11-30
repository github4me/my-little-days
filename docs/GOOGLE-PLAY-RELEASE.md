# Google Play release preparation

Prepared 19 October 2026. This is an Android preparation, not a Google Play
submission, a production-readiness certificate or a change to Apple's release.
No Play account, paid cloud build or new service is needed for these local steps.

## Current boundaries

- Package: `com.littledays.babylog`; reuse it when creating the Play app.
- Existing phone install: Android test 0.2.3 (1), signed with the template test
  key. Its installed APK hash matched the retained artifact on 19 October;
  launch returned `Status: ok` and its activity remained foreground. No records
  were read, no consent enabled and no install/uninstall/data clearing occurred.
- New preparation uses the current app source, including schema-3 remaining-day
  AI, staged as 0.2.4 (2). These are provisional Android-only candidate values;
  root app/Apple version metadata is unchanged. Check unused versionCode before
  the first upload and increase it for later uploads.
- Android purchases are intentionally disabled: `expo-iap` is excluded from
  autolinking, the purchase provider hides its route, and the non-iOS adapter is
  unsupported. Do not advertise Android paid features or copy Apple tip products.
- Apple Watch and iOS widgets are not Android features. No Wear OS companion or
  Android home-screen widget is included.
- Personal recording is offline; optional account/family/AI features connect to
  the existing **live** API, not a sandbox. OTA remains off, backup disabled.

## Reproducible local unsigned preparation

```sh
source scripts/android-env.sh
node --test tests/android-play-preparation.mjs
node scripts/android-play-prepare.cjs 0.2.4 2
```

The command prints its private `work/android-play-*` snapshot path. It copies
only app inputs, excludes dotenv/credentials/generated state, runs locked
`npm ci` and Android-only prebuild, and changes **only the snapshot's** release
signing from the public test key to `null`. Unexpected signing/project/config
drift fails closed. Its receipt records source file hashes and approved public
API/auth values. Child processes do not inherit cloud credentials or `CI`.
No iOS project, server, real user database or release key is copied.

Build in the resulting snapshot's `android/` directory, with the four public
API/auth values from runbook §12.1, `EXPO_PUBLIC_FAMILY_UI_DEMO=0`, Java 17,
`EXPO_NO_DOTENV=1`, `EXPO_NO_TELEMETRY=1`,
`EXTRA_PACKAGER_ARGS='--max-workers 2'`, and `CI` unset:

```sh
./gradlew :app:bundleRelease \
  -Pkotlin.compiler.execution.strategy=in-process \
  --no-daemon --max-workers=2 --console=plain \
  '-Dorg.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=768m'
```

Keep the template's supported ABI set, including 64-bit ABIs, rather than the
old phone-only ARM64 override. Result: `android/app/build/outputs/bundle/release/app-release.aab`.
Inspect the **actual bundle**: package/version/API, permissions, backup and OTA
settings, embedded public configuration, current AI contract, native ELF page
alignment and bundle ZIP alignment metadata. Compilation alone is not acceptance.
An unsigned bundle is **not upload-ready** and cannot be installed directly.

## Signing — pending, do not use the debug key

Once the owner has a Play account, generate a dedicated upload keystore locally
using Java `keytool`, with private credentials entered interactively and retained
in owner-controlled secure storage plus a recoverable backup. Never put keystore,
passwords, service-account JSON or recovery material in Git, build logs or chat.
No upload key has been created or selected by this preparation.

Sign the final `.aab` with that upload key using `jarsigner`, verify its exact
certificate/digest, and enroll this app in Play App Signing. Google signs the
distributed APKs with its separate app signing key. Register that certificate in
an identity provider only if that provider's actual Android configuration needs
it; do not alter the existing Entra redirect/PKCE flow speculatively.

The current test APK and eventual Play APK will normally have different signing
certificates and cannot simply update one another. Preserve existing local data;
do not uninstall or clear the phone to solve a certificate mismatch. Plan a
reviewed export/migration or separate test device before switching distributions.

## Android acceptance still needed

- Current source/new bundle on a device, cold start, offline recording, editing,
  timers, amount input, persistence after restart, and data-preserving upgrade.
- Chinese/English, light/dark, accessibility text, keyboard and Android Back.
- Email-code sign-in/browser callback, cancellation/return and logout.
- Family create/join/sync/conflict/revocation using disposable test accounts and
  explicit replacement consent; never destructive tests on a real family.
- AI opt-in/off, minute-accurate remaining-day response, app background/foreground
  reconnection, network/timeout/rate-limit failures. No paid provider call or real
  record upload is authorized merely by building the bundle.
- Android notifications permissions/delivery, selected-photo access, document
  import/export/sharing and account-deletion paths on disposable data.
- 16-KiB runtime device/emulator and Play pre-launch report. Static alignment
  checks cannot establish all runtime behavior.

## Console work after account creation

1. **Google Play Console → Developer account**: owner chooses an accurate legal
   account type, pays the registration fee, accepts the agreement and completes
   requested identity/contact/organization/device verification. If applicable,
   supply the business's matching D-U-N-S details. App-category/account
   eligibility must be resolved with Google; do not choose a type to bypass tests.
2. **All apps → Create app**: My Little Days, app rather than game, language and
   free/paid selection confirmed by owner. No price/countries selected here yet.
3. **Test and release → Setup → App signing**: configure Play App Signing and
   dedicated upload certificate; read back exact package/certificates.
4. **Grow users → Store presence → Main store listing**: use reviewed drafts in
   `docs/google-play/`. Prepare real Android screenshots using fictional data,
   a compliant 512×512 store icon and 1024×500 feature graphic. Do not present iOS
   screenshots, Watch/widgets or mock screenshots as Android functionality.
5. **Policy → App content**: complete app access/reviewer instructions, privacy
   URL, Data Safety, ads, target audience, content rating and health-app
   declaration as actually applicable. This is a parent/caregiver app, not a
   game for babies. Confirm all answers against final behavior, not branding.
6. **Privacy/review blocker**: public/in-app AI wording currently describes
   failed-response-only capture, but deployed diagnostics retain successful and
   failed provider requests/responses for seven days. Accurate disclosures and
   the Play Data Safety form must agree with runtime behavior before claiming
   the release is ready. No public privacy wording was changed in this task.
   Also verify a discoverable external account-deletion request page and URL;
   a general support homepage alone is not evidence of satisfying that flow.
   `docs/google-play/account-deletion-request-draft.md` is prepared copy, not a
   deployed route or an accepted Console URL.
7. **Testing → Internal testing**, then **Closed testing**: upload signed AAB,
   configure testers, distribute opt-in link, inspect pre-launch report and fix
   actual failures. For a new personal account, the currently documented gate
   is ≥12 testers continuously opted in for ≥14 days, followed by applying for
   production access; internal installation does not satisfy closed testing.
8. **Production**: confirm countries, final free/paid choice, release notes and
   rollout scope, submit for review, and distinguish approval from publication.

No Play account/release/price/regions, billing products, public policy pages,
Apple submission, Azure settings or real user data were changed here.

## Completed local evidence — 19 October 2026

- Full `npm run verify`: **1160 passed, 0 failed, 0 skipped**. Separate preparation
  guards: **4 passed, 0 failed, 0 skipped**; targeted formatting and diff whitespace
  checks passed. No app UI or product behavior was modified by this preparation.
- Isolated full-ABI bundle build: **BUILD SUCCESSFUL in 10m 23s**, 604 tasks,
  including `lintVitalRelease`. Dependency deprecations, SDK XML-version and
  daemon-metaspace warnings occurred; no toolchain/dependency upgrade or warning
  suppression was applied. A separate full Android lint/runtime suite was not run.
- Retained directory: `artifacts/android-play-0.2.4-2-7s6lbi/`.
- `My-Little-Days-0.2.4-2-UNSIGNED.aab`: 62,089,962 bytes, SHA-256
  `2818ed56d597af399a67956b3ce9fbb168b683ebcca0ce9fce9b0d6a07c47f25`.
  `jarsigner` confirms unsigned. No release/upload key exists yet. This artifact
  **cannot be uploaded as-is**; sign only after the reviewed release-signing step.
- Official Google bundletool1.18.3 validates the bundle; its downloaded JAR SHA
  matched GitHub's published digest
  `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`.
  Bundle metadata specifies `PAGE_ALIGNMENT_16K`; all **38** bundled ARM64/x86_64
  libraries have ELF LOAD alignment≥16384. All four standard ABIs are present,
  76 libraries total. Static checks do not establish 16-KiB runtime acceptance.
- Packaged manifest: correct package/version0.2.4/code2, minAPI24/targetAPI36,
  non-debuggable, backup=false, OTA=false, `mylittledays` callback. Camera,
  microphone, overlay, billing, broad Android13+ photo/video and advertising-ID
  permissions are absent. Legacy external-storage permissions remain capped at
  API32. Both actual backup XML resources retain shared-preferences allowlists
  and SecureStore exclusions; no backup-policy relaxation occurred.
- Actual bundled Hermes matches the generated release bytecode; SHA-256
  `664ce43e76626c44986e5c28dc34e6285a56dfea0dcb48a5a12bb6cc0aeca0fa`.
  Compiled demo=false, exact four approved public connection values and AI
  schema3 initializer were verified. Shared coffee flag remains true for iOS;
  Android's unsupported purchase route/autolinking exclusions remain intact.
- Matching universal **test-only** APK produced from this bundle using the
  existing public test certificate (not a new production certificate):
  `My-Little-Days-0.2.4-2-TEST-KEY.apk`, 91,906,925 bytes, SHA-256
  `8f3c7da185d54acc72bdd71228a521ff2e467679d27865c8ecc1b2a4f7d23892`.
  APK signature and16-KiB ZIP alignment pass; bytecode equals the AAB. Certificate
  SHA-256 matches the existing installed0.2.3 test app:
  `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.
  **Not installed or device-accepted**, and not a Play release artifact.
- `verification.json`, source hashes, manifest/config, backup XML, test signature
  and ELF alignment receipts are beside the artifacts. Build/preparation logs and
  operation-local inspection scripts remain in the source snapshot/work folder.
  A first inspector attempt exceeded Node's default output buffer while reading
  a library; the helper's buffer was corrected and checks rerun. Permission
  extraction was also corrected to handle actual XML attribute ordering; legacy
  storage declarations were retained in the final receipt, not ignored.
- English short description is76 characters and app name14; Chinese28 and4.
  Both full descriptions are below4000 characters. Store graphics/screenshots,
  signed-device testing, disclosures/reviewer access, account and final signing
  remain outstanding; nothing was uploaded or published.

## Official references checked 19 October 2026

- [Account registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)
- [Account types](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)
- [Personal-account testing gate](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [Upload and Play App Signing](https://developer.android.com/studio/publish/upload-bundle)
- [Signing keys](https://developer.android.com/studio/publish/app-signing)
- [Target API](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
- [16-KiB support](https://developer.android.com/guide/practices/page-sizes)
- [User data and deletion](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
- [Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
