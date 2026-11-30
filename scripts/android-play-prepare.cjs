#!/usr/bin/env node
// Creates an isolated unsigned Play candidate. Never edits/installs the phone app.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const PUBLIC_SETTINGS = Object.freeze({
  EXPO_PUBLIC_FAMILY_API_URL:
    "https://little-days-api-522fpstfbtds2.azurewebsites.net",
  EXPO_PUBLIC_ENTRA_TENANT_ID: "deab2578-7cd3-4152-b5db-f430d6b638f8",
  EXPO_PUBLIC_ENTRA_CLIENT_ID: "abce8eb9-baf9-4c17-8801-20d0716a0e4d",
  EXPO_PUBLIC_ENTRA_API_SCOPE:
    "api://9233837e-60c2-45c6-871b-96bd9cc8e007/Family.ReadWrite",
  EXPO_PUBLIC_FAMILY_UI_DEMO: "0",
});
const SOURCE_PATHS = [
  "App.tsx",
  "index.ts",
  "app.json",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "src",
  "assets",
  "plugins",
  "modules",
];

function candidateConfig(original, version, versionCode) {
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw new Error("Expected a three-part version.");
  if (
    !Number.isSafeInteger(versionCode) ||
    versionCode < 2 ||
    versionCode > 2100000000
  )
    throw new Error(
      "Expected a new Android versionCode between 2 and 2100000000.",
    );
  const config = structuredClone(original);
  if (versionCode <= (config.expo.android.versionCode ?? 1))
    throw new Error(
      "Android versionCode must increase from the source configuration.",
    );
  if (
    config.expo.android.package !== "com.littledays.babylog" ||
    config.expo.extra.eas.projectId !==
      "a5210f78-8729-46d4-82a4-7d1d40d30ac6" ||
    config.expo.updates.enabled !== false ||
    config.expo.android.allowBackup !== false
  )
    throw new Error(
      "Unexpected project, package, backup or OTA configuration.",
    );
  config.expo.version = version;
  config.expo.android.versionCode = versionCode;
  return config;
}

function unsignedReleaseGradle(source) {
  const release = /(^[ \t]*release \{\r?\n)([\s\S]*?)(^[ \t]*\})/gm;
  const blocks = [...source.matchAll(release)];
  if (blocks.length !== 1)
    throw new Error("Expected exactly one release build type.");
  const body = blocks[0][2];
  if ((body.match(/signingConfig signingConfigs\.debug/g) || []).length !== 1)
    throw new Error(
      "Unrecognized release signing; inspect rather than guessing.",
    );
  return source.replace(
    release,
    (_, start, content, end) =>
      start +
      content.replace(
        "signingConfig signingConfigs.debug",
        "signingConfig null // Unsigned Play preparation; never use the test key.",
      ) +
      end,
  );
}

function publicBuildEnvironment(current = process.env) {
  for (const [key, value] of Object.entries(PUBLIC_SETTINGS)) {
    if (current[key] !== undefined && current[key] !== value)
      throw new Error(`Unexpected public build target: ${key}`);
  }
  // Child processes receive tools + public configuration, never cloud credentials.
  const env = {};
  for (const key of [
    "PATH",
    "HOME",
    "TMPDIR",
    "LANG",
    "JAVA_HOME",
    "ANDROID_HOME",
    "ANDROID_SDK_ROOT",
  ])
    if (current[key]) env[key] = current[key];
  return {
    ...env,
    ...PUBLIC_SETTINGS,
    EXPO_NO_DOTENV: "1",
    EXPO_NO_TELEMETRY: "1",
    EXTRA_PACKAGER_ARGS: "--max-workers 2",
  };
}

function allowedSource(file) {
  const name = path.basename(file);
  return (
    !name.startsWith(".") &&
    !/^(node_modules|build|bin|obj|TestResults)$/.test(name) &&
    !/\.(log|jks|keystore|p12|pfx|p8|pem|key|mobileprovision)$/i.test(name) &&
    !/^(credentials|service-account.*)\.json$/i.test(name)
  );
}

function fileHashes(root, relative = "") {
  const entries = [];
  for (const name of fs.readdirSync(path.join(root, relative)).sort()) {
    const file = path.join(relative, name);
    const stat = fs.lstatSync(path.join(root, file));
    if (stat.isSymbolicLink())
      throw new Error(`Unexpected source symlink: ${file}`);
    if (stat.isDirectory()) entries.push(...fileHashes(root, file));
    else
      entries.push({
        path: file,
        sha256: crypto
          .createHash("sha256")
          .update(fs.readFileSync(path.join(root, file)))
          .digest("hex"),
      });
  }
  return entries;
}

function prepare(root, version, versionCode) {
  const config = candidateConfig(
    JSON.parse(fs.readFileSync(path.join(root, "app.json"))),
    version,
    versionCode,
  );
  const env = publicBuildEnvironment();
  const work = path.join(root, "work");
  fs.mkdirSync(work, { recursive: true });
  const stage = fs.mkdtempSync(path.join(work, "android-play-"));
  fs.chmodSync(stage, 0o700);
  for (const relative of SOURCE_PATHS) {
    const source = path.join(root, relative);
    fs.cpSync(source, path.join(stage, relative), {
      recursive: true,
      filter: (file) => {
        if (!allowedSource(file)) return false;
        if (fs.lstatSync(file).isSymbolicLink())
          throw new Error("Source symlinks are not copied.");
        return true;
      },
    });
  }
  const inputs = fileHashes(stage);
  fs.writeFileSync(
    path.join(stage, "app.json"),
    JSON.stringify(config, null, 2) + "\n",
  );
  // npm ci is cached locally when possible; it does not update the lockfile.
  execFileSync("npm", ["ci", "--no-audit", "--no-fund"], {
    cwd: stage,
    env,
    stdio: "inherit",
  });
  execFileSync(
    path.join(stage, "node_modules/.bin/expo"),
    [
      "prebuild",
      "--platform",
      "android",
      "--no-install",
      "--skip-dependency-update",
      "expo,react-native",
    ],
    { cwd: stage, env, stdio: "inherit" },
  );
  const gradlePath = path.join(stage, "android/app/build.gradle");
  fs.writeFileSync(
    gradlePath,
    unsignedReleaseGradle(fs.readFileSync(gradlePath, "utf8")),
  );
  const receipt = {
    preparedAt: new Date().toISOString(),
    version,
    versionCode,
    package: config.expo.android.package,
    signing: "unsigned — upload key and Play App Signing pending",
    publicSettings: PUBLIC_SETTINGS,
    inputs,
    inputDigest: crypto
      .createHash("sha256")
      .update(JSON.stringify(inputs))
      .digest("hex"),
  };
  fs.writeFileSync(
    path.join(stage, "play-preparation.json"),
    JSON.stringify(receipt, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      stage,
      version,
      versionCode,
      signing: "unsigned",
      inputDigest: receipt.inputDigest,
    }),
  );
  return stage;
}

if (require.main === module) {
  const [version, code, ...extra] = process.argv.slice(2);
  if (!version || !code || extra.length)
    throw new Error(
      "Usage: node scripts/android-play-prepare.cjs VERSION VERSION_CODE",
    );
  prepare(path.resolve(__dirname, ".."), version, Number(code));
}
module.exports = {
  candidateConfig,
  unsignedReleaseGradle,
  publicBuildEnvironment,
  allowedSource,
};
