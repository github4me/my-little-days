# Minute-precision AI client — TestFlight 0.2.4 (76)

## Scope

Owner requested “更新testflight” after the minute-validation backend deployment.
This is TestFlight only. Public 0.2.3 (75), App Review selection, backend/provider
settings, consent, polling, retention and existing data remain unchanged.

The client accepts recorded sleep anchors within the same UTC minute without
rewriting stored/request/response timestamps or request hashes. Different-minute
anchors, reuse of a recorded fact, ambiguous distinct facts, invalid output
chronology/duration and missing required settling ranges remain rejected.
Ongoing sleep still requires a predicted wake after the exact request time.

## Frozen input and verification

- Destination: App Store Connect → My Little Days → TestFlight; app6809826484,
  bundle `com.littledays.babylog`, team `A9974KXQ4G`.
- Live preflight 18 October 08:40:43 UTC: public0.2.3(75) READY_FOR_SALE;
  candidate76 absent; five production public settings matched. Existing Store
  profiles for Phone, Watch and Widget active and unchanged from75.
- Expo account `expo4chao`, project `a5210f78-8729-46d4-82a4-7d1d40d30ac6`;
  production environment/channel; local EAS24.8.0/Xcode26.5 only, no cloud build.
- Predecessor tree: `873470afda1fdaa31c602274e286542e50192c1d`.
  Frozen tree: `cf8c702655bf23f0477f236fdc1a2a6f23a6050c`,537 files.
  Only `src/aiSleep.ts`, its test and three version-bookkeeping files changed.
  No additions/removals; unrelated Android/dependency edits excluded.
- Source archive: `artifacts/MyLittleDays-0.2.4-76-source.tgz`, SHA-256
  `ed2f8a62d5927bde67500c0a44265ea3298b3b79d00cde18e10bd2daee2e14fd`.
- Frozen TypeScript/full verification:1,166 passed; focused AI:209 passed;
  browser component58, full-app4, privacy5; all zero failures/skips.
  Eleven required fresh captures reviewed; browser evidence is synthetic.
- Native pre-archive tests: Watch35 and Widget10 passed. These are model tests,
  not physical Watch/widget acceptance.

## Signed artifact

Local Release archive completed before08:55:01 UTC. IPA:
`artifacts/MyLittleDays-0.2.4-76.ipa`,17,343,645 bytes, SHA-256
`896c7425ab0fe382b2b23e9b95d6451b2775e955b22c96ab480e9582415acd6e`.
All three bundles are0.2.4(76), Store-signed/no-debug, with original profiles,
expected app groups and12 locales. Actual bundled production URL/identity
settings, demo=false, coffee=true, runtime0.2.4 and OTA=false passed.
All459 packaged source files match the537-file freeze after documented EAS
transformations/exclusions. Independent artifact review passed.

dSYM archive `artifacts/MyLittleDays-0.2.4-76.dSYM.zip`, SHA-256
`0b0d706bb8415985ac4e0051a62ac8ec1d025a8e5aa2259e368407bff7942891`;
Phone/Watch/Widget executable UUIDs match the archive and exported IPA.

The initial feature checker incorrectly required the private `timestampMinute`
name to survive Hermes optimization. Replaced that check with a unique production
Metro-module AST/guard inspection and recompilation using the actual logged
compiler/input/flags. Reproduced HBC is byte-identical to signed HBC, SHA-256
`a724036ca40babc06d01616d316867e4fc1c27c4439a464b0c96c6e29e4b4d6d`.
Independent review also verified MINUTE=60000 and __DEV__=false. No build source,
signed artifact or validation rule was changed to repair this inspection.

Operation-owned temporary keychain/profiles and three p12 copies were removed;
original managed credentials, source, archive, IPA, symbols and receipts remain.

## Apple delivery

Apple archive validation passed with no errors at08:59:37.705 UTC.
One upload attempt completed successfully at09:01:48.866 UTC, with no errors;
delivery/build `acc77345-a045-439c-8480-157dbcb92517`. Final readback at
**09:05:16.965 UTC / 20:05 Melbourne**: delivery COMPLETE, no errors/warnings;
build76/version0.2.4 VALID and IN_BETA_TESTING. Existing internal groups
**Team (Expo)** (`9c537271-fd52-413a-887d-fe95079a0086`) and **Early Birds**
(`5110f712-26d2-4151-b516-797adc018528`) both have access. No tester/group mutation
was needed. External state is READY_FOR_BETA_SUBMISSION; external beta review
was not submitted. Public0.2.3(75) remains READY_FOR_SALE on the same version/build
IDs. No public App Review submission or release occurred.

Evidence: `work/ai-minute-release-20261018/release-prep/`, including source and
freeze audits, preparation/test/browser receipts, UI acceptance, signed feature
inspection, cleanup, Apple validation, upload approval and attempt journal;
artifact/signature/symbol receipts are under `artifacts/`.

## Outstanding acceptance and maintenance

MyPhone was detected but unavailable. No device install, uninstall, data reset,
real-family inference or authenticated-device acceptance was performed. Update
through TestFlight without uninstalling, then check preserved history and AI
results/background recovery. Apple processing does not establish this behavior.

Inherited maintenance debt remains: Expo Doctor19/21 (splash schema and12 patch
recommendations), npm26 advisories (2 critical,22 high,2 moderate). Package and
lockfile dependency graphs are unchanged from75. Prior review identified the
critical paths in development tooling/React DevTools, without demonstrating
Release-app reachability; this is not a complete security audit. No blanket
dependency upgrade or warning suppression was performed for this release.
