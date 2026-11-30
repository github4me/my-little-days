import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const {
  candidateConfig,
  unsignedReleaseGradle,
  publicBuildEnvironment,
  allowedSource,
} = require("../scripts/android-play-prepare.cjs");
const original = JSON.parse(fs.readFileSync("app.json"));

test("Play staging changes only Android build code and staged app version", () => {
  const before = structuredClone(original);
  const staged = candidateConfig(original, "0.2.4", 2);
  assert.deepEqual(original, before);
  assert.deepEqual(staged.expo.ios, original.expo.ios);
  assert.equal(staged.expo.version, "0.2.4");
  assert.equal(staged.expo.android.versionCode, 2);
  assert.equal(staged.expo.updates.enabled, false);
  assert.equal(staged.expo.android.allowBackup, false);
  for (const code of [0, 1, 2.5, NaN, 2100000001])
    assert.throws(() => candidateConfig(original, "0.2.4", code));
  assert.throws(() => candidateConfig(original, "latest", 2));
  const newer = structuredClone(original);
  newer.expo.android.versionCode = 3;
  assert.throws(() => candidateConfig(newer, "0.2.4", 2));
  assert.throws(() => candidateConfig(newer, "0.2.4", 3));
  for (const mutate of [
    (c) => {
      c.expo.android.package = "other.app";
    },
    (c) => {
      c.expo.extra.eas.projectId = "other";
    },
    (c) => {
      c.expo.android.allowBackup = true;
    },
    (c) => {
      c.expo.updates.enabled = true;
    },
  ]) {
    const invalid = structuredClone(original);
    mutate(invalid);
    assert.throws(() => candidateConfig(invalid, "0.2.4", 2));
  }
});

test("release preparation removes only release test signing and rejects drift", () => {
  const template =
    "buildTypes {\n  debug {\n    signingConfig signingConfigs.debug\n  }\n  release {\n    signingConfig signingConfigs.debug\n    minifyEnabled false\n  }\n}\n";
  const result = unsignedReleaseGradle(template);
  assert.match(result, /debug \{\n    signingConfig signingConfigs.debug/);
  assert.match(result, /release \{\n    signingConfig null/);
  assert.match(result, /minifyEnabled false/);
  assert.throws(() => unsignedReleaseGradle(result));
  assert.throws(() => unsignedReleaseGradle(template + template));
  assert.throws(() => unsignedReleaseGradle("buildTypes {}"));
});

test("build uses only approved public settings and excludes inherited secrets/CI/cache overrides", () => {
  const env = publicBuildEnvironment({
    PATH: "/tools",
    HOME: "/user",
    CI: "1",
    OPENAI_API_KEY: "synthetic-secret",
    AZURE_CLIENT_SECRET: "synthetic-secret",
    EXPO_PUBLIC_FAMILY_UI_DEMO: "0",
    EXPO_PUBLIC_UNKNOWN: "not-reviewed",
  });
  assert.equal(env.PATH, "/tools");
  assert.equal(env.EXPO_PUBLIC_FAMILY_UI_DEMO, "0");
  for (const key of [
    "CI",
    "OPENAI_API_KEY",
    "AZURE_CLIENT_SECRET",
    "EXPO_PUBLIC_UNKNOWN",
  ])
    assert.equal(env[key], undefined);
  assert.equal(env.EXPO_NO_DOTENV, "1");
  assert.equal(env.EXPO_NO_TELEMETRY, "1");
  assert.throws(() =>
    publicBuildEnvironment({ EXPO_PUBLIC_FAMILY_UI_DEMO: "1" }),
  );
  assert.throws(() =>
    publicBuildEnvironment({
      EXPO_PUBLIC_FAMILY_API_URL: "https://other.example",
    }),
  );
});

test("snapshot excludes local configuration, credentials and generated module state", () => {
  for (const name of [
    ".env",
    ".env.local",
    ".git",
    ".build",
    "build",
    "node_modules",
    "upload.jks",
    "debug.keystore",
    "cert.p12",
    "private-key.pem",
    "auth.p8",
    "upload.key",
    "credentials.json",
    "service-account-play.json",
    "test.log",
  ])
    assert.equal(allowedSource("/project/" + name), false, name);
  for (const name of [
    "App.tsx",
    "index.ts",
    "package-lock.json",
    "src",
    "assets",
    "plugin.js",
  ])
    assert.equal(allowedSource("/project/" + name), true, name);
});
