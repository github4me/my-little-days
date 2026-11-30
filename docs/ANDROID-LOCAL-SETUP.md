# Local Android setup

## Play preparation — 19 October 2026

The existing0.2.3 test install on Redmi Note9Pro was confirmed by installed APK
hash, version and successful foreground launch. No data was read/cleared and no
reinstallation was needed. The user subsequently requested Google Play preparation
while deferring Play account creation.

A current-source **0.2.4 (2)** full-ABI unsigned App Bundle and matching test-only
APK are now retained in `artifacts/android-play-0.2.4-2-7s6lbi/`. Local build,
release-vital lint,1160 app tests+4 preparation tests, bundletool validation,
manifest/config/backup checks and static16-KiB checks passed. Neither new artifact
was installed or uploaded. Current-candidate device acceptance remains pending.
The existing test key is not suitable for Google Play signing.

See [Google Play preparation](GOOGLE-PLAY-RELEASE.md) for exact hashes, reproducible
staging, security boundaries, store drafts and remaining Console/signing/privacy/
reviewer/deletion/screenshot/device requirements. Root app/Apple metadata and the
existing phone installation are unchanged. No paid cloud build was used.

## Installation — 18 October 2026

The user accepted the Android SDK licence and selected a physical phone.
Installed locally, without Homebrew or paid Expo cloud builds:

- Android Studio Rabbit 1 (2026.2.1), `/Applications/Android Studio.app`.
  Official Intel DMG SHA-256:
  `9284f783ac1096af1e0612173d8b5e17693fe32cc44ef8f6bec5d1367e00c40e`.
  `codesign --verify --deep --strict` passed. Bundled JBR is 25.0.3.
- SDK at `/Users/chao/Library/Android/sdk`: command-line tools 22.0,
  platform-tools/ADB 37.0.1, Android platform 36 revision 2, Build Tools 36.0.0,
  NDK 27.1.12297006 and CMake 3.22.1. The command-line tools ZIP SHA-256 matched
  `c5a6378ab5cf7e0d5701921405115befff13e9ff7417fb588389338f8bd050f3`.
- The generated Gradle 9.3.1 wrapper runs successfully. React Native's configured
  toolchain resolver additionally installed Eclipse Temurin 17.0.20.1 under
  `/Users/chao/.gradle/jdks/`. A signature-verified copy is installed at
  `/Users/chao/Library/Java/JavaVirtualMachines/temurin-17.jdk` and recognized by
  `/usr/libexec/java_home -v 17`. Use this Java 17 runtime for Gradle, not Studio's
  bundled Java 25; no Gradle/AGP version override was needed.
- Redmi Note 9 Pro, Android 12/API 31, ARM64: detected and USB debugging
  authorized. Package `com.littledays.babylog` was absent before installation.

From the repository root, use `source scripts/android-env.sh` to select these
tools in the current terminal. No global shell startup file was changed. Android
Studio uses the standard SDK directory above. Its first-run UI preferences have
not been configured automatically. When opening the generated Android project in
Studio, select the installed Temurin 17 as its Gradle JDK. The shell helper pins
Java 17; `LITTLE_DAYS_ANDROID_JAVA_HOME` provides an explicit project override.

Minimal app preparation: `android.allowBackup=false`, removal of
`SYSTEM_ALERT_WINDOW`, and compatible `expo-system-ui ~57.0.4`. Existing
SecureStore backup exclusions remain. Android-only prebuild was repeated in the
isolated snapshot and no longer emits the appearance-module warning. The iOS
native project and release were untouched; the shared dependency will also be
available to a future iOS build.

Verification: `npm run verify` passed all 1,159 tests (no failures or skips),
post-install TypeScript passed, and an Android Hermes export passed with the
approved public API/auth values. Final APK and device acceptance are tracked
separately below. npm reported dependency audit findings during
installation; no broad dependency updates or `npm audit fix` were applied.

First-build note: Kotlin daemon discovery selected the entire macOS temporary
directory as its run-files directory. Thread dumps showed recursive
`FileTreeWalk` inside daemon election/discovery, not app compilation. The owned
build was stopped with SIGINT and retried using
`-Pkotlin.compiler.execution.strategy=in-process`; the formerly stalled shared
and settings-plugin compilation tasks then completed. Keep this argument for
local builds on this host. No dependency downgrade or broad process/cache cleanup
was used. Logs: `android-build.log` and `android-build-inprocess.log` in the
isolated snapshot.

The next attempt reached native CMake configuration but failed in the Prefab
tooling with Java 25's restricted-native-access warning. Retrying with Java 17
passed, keeping the project dependency versions unchanged. The corresponding log is
`android-build-jdk17.log`. Expo's native dependencies also installed NDK
27.0.12077973 and Build Tools 35.0.0 alongside the app's primary versions.

### Verified test APK

Java 17 build: **BUILD SUCCESSFUL in 6m 33s**, 585 actionable tasks. Command:

```sh
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a \
  -Pkotlin.compiler.execution.strategy=in-process \
  --no-daemon --max-workers=2 --console=plain \
  '-Dorg.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=768m'
```

Run inside the snapshot's `android/` directory after sourcing
`scripts/android-env.sh` from the original repository and explicitly applying the
approved public connection values below. Use `EXPO_NO_DOTENV=1`,
`EXPO_NO_TELEMETRY=1`, `EXTRA_PACKAGER_ARGS='--max-workers 2'` and unset `CI`.
The build warned about limited metaspace and dependency deprecations but completed.

- APK: `artifacts/android-test-20261018-aagnln/My-Little-Days-0.2.3-android-arm64-test.apk`.
- Size: **38,019,664 bytes**; SHA-256
  `14588fafaa05910a93640360abaf3ba283203da5b5812eb0c755db78111c60cc`.
- Package `com.littledays.babylog`, version **0.2.3 (1)**, ARM64 only,
  minimum API 24 / target API 36; packaged `debuggable=false`.
- APK v2 signature and 16-KiB ZIP alignment passed. Signing certificate is the
  template's **Android Debug test certificate**, SHA-256
  `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.
  This APK is not a Google Play release candidate. Preserve its signing identity
  for test updates; do not uninstall a data-bearing install to change certificates.
- Actual packaged manifest has backup disabled, OTA disabled, and the
  `mylittledays` callback scheme. Overlay, camera, microphone and billing
  permissions are absent. Compiled backup/extraction resources preserve the
  shared-preferences allowlist and SecureStore exclusions.
- Independent final Hermes inspection proves `familyDemoEnabled=false` and all
  four approved API/Entra values are present. Bytecode SHA-256:
  `458fdf6e2f16d54bf858b3dd6ce02b843d70b1a2ff87b27e807c8ba6865f4c29`.
  Receipts are beside the APK, including `hbc-audit.mq82uz/verification.json`.
- Device installation was initiated using `adb install -r`, without permission
  auto-grant, uninstall or data clearing. Google Play Protect is awaiting the
  user's review on the phone; installation and launch are not yet confirmed.

Sign-in/callback, family synchronization, AI, reminder delivery, photo handling
and backup/restore need separate Android device acceptance. No real family write
or AI consent is part of this installation smoke check.

## Checkpoint — 17 October 2026

The user requested a local Android development environment and an installable
test APK. No Google Play release or paid Expo build is authorized by this task.

- Host: Intel (`x86_64`) Mac, macOS 26.7.1; Node 24.21.0 is installed.
- Android Studio, Java and the Android SDK were not found in the standard paths.
- Google SDK licence acceptance and the phone/emulator choice were requested;
  neither has been received at this checkpoint. No SDK installation, APK build
  or device installation has completed.
- Android-only Expo prebuild **passed** in the isolated working-tree snapshot
  `work/android-local-20261017-5Y27bB/`. It includes the current tracked and
  untracked app source, not the older Git HEAD. Credentials, local environment
  files, iOS project and server files were not copied.
- Snapshot `app.json` and `package.json` remained byte-identical to the originals.
  No original app or iOS source was changed.

## Required local tools

Installed Expo 57.0.20 / React Native 0.86.3 and the generated Android template
specify Gradle 9.3.1, Android Gradle Plugin 8.12.0, SDK platform 36, Build Tools
36.0.0 and NDK 27.1.12297006. Use the verified Java 17 runtime above. CMake may be
requested by the Android build; AGP's default is 3.22.1, while the React Native
source-build configuration names 3.30.5. Confirm the actual build request rather
than overriding it speculatively.

Official installer: <https://developer.android.com/studio>. Select **Mac Intel**,
not ARM, and verify the published SHA-256 before installation. Do not accept SDK
licences without the user's confirmation. The current official listing inspected
on 17 October is Android Studio Rabbit 1 (2026.2.1).

## Continue after licence acceptance

1. Install the official IDE, a compatible Java runtime and required SDK packages.
   Use `/Users/chao/Library/Android/sdk` as the SDK location unless the installer
   discovers an existing installation. Verify Java, `sdkmanager` and `adb` versions.
2. Preserve `expo-system-ui` for Android automatic appearance and the reviewed
   backup policy: `allowBackup=false` with SecureStore's backup and extraction
   exclusions. Both changes were made on 18 October. Inspect final packaged
   rules, not only `app.json`, before real-data testing.
3. Reuse or refresh the isolated source snapshot intentionally. Generate Android
   only, without `--clean`, using:

   ```sh
   EXPO_NO_DOTENV=1 EXPO_NO_TELEMETRY=1 npx --no-install expo prebuild \
     --platform android --no-install --skip-dependency-update expo,react-native
   ```

4. Explicitly provide only the five approved public variables in
   [runbook section 12.1](AZURE-MANUAL-SETUP-RUNBOOK.md#121-add-the-public-connection-settings-in-expo),
   including `EXPO_PUBLIC_FAMILY_UI_DEMO=0`. This connects to the **live** family
   API. Do not copy `.env` files or export server secrets. OTA remains disabled.
5. Build a standalone test APK with `:app:assembleRelease`. Select ABIs for the
   actual phone/emulator; do not assume ARM for this Intel Mac's emulator. The
   generated release variant embeds JavaScript but uses the template's public
   **debug certificate**. It is a test APK, not a Google Play release candidate.
6. Inspect the resulting manifest, backup rules, permissions, signature and
   packaged public configuration. Verify camera/microphone removal, auth scheme
   `mylittledays`, package `com.littledays.babylog`, version 0.2.3 and OTA disabled.
7. Check `adb devices -l`. User must authorize USB debugging on their phone.
   Install only on the selected target. Never uninstall an existing data-bearing
   app or clear its data to resolve a signing conflict.
8. Smoke-test launch and synthetic offline records first. Do not automatically
   sign in, enable AI or write to a real family. Record build, install, runtime and
   authenticated-device acceptance separately.

Apple Watch/widgets and iOS tips are not Android features. Remote family push is
currently disabled independently of Android setup; do not enable it as part of
this installation. Local reminders need separate Android permission/device tests.
