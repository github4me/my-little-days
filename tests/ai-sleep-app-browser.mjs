import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium, expect } from "@playwright/test";

// Full exported App -> Records -> optional AI integration. The export must use
// EXPO_NO_DOTENV=1, blank family IDs/URL and EXPO_PUBLIC_FAMILY_UI_DEMO=0. Only synthetic local
// records are seeded; every request is fulfilled from this export or blocked.
// The signed-in synthetic-job case below bundles the real App/hook/storage with
// only its family access port replaced. It is not authentication/SQL/provider or
// native-background acceptance. Ready/error UI also has component coverage.
process.env.TZ = "Australia/Melbourne";
const webRoot = path.resolve(process.env.SLEEP_WEB_ROOT || "dist-web");
const output = path.resolve(
  process.env.AI_SLEEP_APP_SCREENSHOTS ?? ".impeccable/review/ai-sleep-app",
);
const capture = process.env.AI_SLEEP_SCREENSHOTS !== "0";
if (capture) await fs.mkdir(output, { recursive: true });
const moment = (day, hour, minute = 0) => new Date(2026, 9, day, hour, minute);
const sleep = (id, start, end) => ({
  id,
  type: "sleep",
  start: start.toISOString(),
  ...(end ? { end: end.toISOString() } : {}),
  note: "Synthetic offline test record",
});
function fixture(afternoon) {
  const history = Array.from({ length: 8 }, (_, offset) => offset + 5).flatMap(
    (day) => [
      sleep(`synthetic-night-${day}`, moment(day - 1, 20), moment(day, 6, 30)),
      {
        id: `synthetic-feed-${day}`,
        type: "feed",
        start: moment(day, 7).toISOString(),
        feedKind: "formula",
        amount: 120,
        note: "Synthetic offline test record",
      },
      sleep(`synthetic-nap-${day}`, moment(day, 10, 30), moment(day, 11, 10)),
    ],
  );
  return [
    ...history,
    afternoon
      ? sleep("synthetic-afternoon", moment(12, 13), moment(12, 14))
      : sleep("synthetic-ongoing", moment(12, 11, 45)),
  ];
}
const cases = [
  {
    name: "en-small-light-records-and-live-noon-boundary",
    width: 320,
    language: "en",
    dark: false,
    birthDate: "2026-07-01",
    afternoon: false,
    signIn: "Sign in to use AI",
    family: "Family sharing",
  },
  {
    name: "hans-phone-night-missing-birth-date",
    width: 390,
    language: "zh-Hans",
    dark: true,
    birthDate: "",
    afternoon: true,
    signIn: "登录使用AI",
    family: "家庭共享",
  },
  {
    name: "hant-ipad-light-future-birth-date",
    width: 768,
    language: "zh-Hant",
    dark: false,
    birthDate: "2026-10-13",
    afternoon: true,
    signIn: "登入使用AI",
    family: "家庭共享",
  },
];
const browser = await chromium.launch({ headless: true });
const passed = [];

async function assertNoPredictions(page) {
  for (const prefix of [
    "ai-sleep-arc-predicted-",
    "ai-sleep-arc-soothe-",
    "ai-sleep-range-predicted-",
    "ai-sleep-range-soothe-",
  ])
    await expect(page.locator(`[data-testid^="${prefix}"]`)).toHaveCount(0);
  await expect(page.getByTestId("ai-sleep-center")).toHaveCount(0);
  await expect(page.getByTestId("ai-sleep-next-time")).toHaveCount(0);
  await expect(page.getByTestId("ai-sleep-next-soothe")).toHaveCount(0);
  for (const id of [
    "ai-sleep-debug",
    "ai-sleep-debug-toggle",
    "ai-sleep-debug-output",
  ])
    await expect(page.getByTestId(id)).toHaveCount(0);
  for (const id of [
    "sleep-estimate-confirm",
    "sleep-forecast-reason",
    "sleep-wake-range",
    "sleep-personal-basis",
    "sleep-age-reference",
    "sleep-bedtime-window",
    "sleep-ring-estimate-1",
  ])
    await expect(page.getByTestId(id)).toHaveCount(0);
  const content = page.getByTestId("ai-sleep-content");
  await expect(content.getByRole("switch")).toHaveCount(0);
  await expect(content.getByRole("checkbox")).toHaveCount(0);
}

async function assertPreserved(page, original) {
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("little-days-v1")),
  );
  assert.deepEqual(
    saved.profile,
    original.profile,
    "AI navigation does not modify the baby profile",
  );
  assert.deepEqual(
    saved.entries,
    original.entries,
    "AI navigation does not modify or replace local records",
  );
}

async function durableJobAppScenario(browser) {
  const name =
    "full-app-future-only-ai-keeps-saved-records-and-durable-reconnect";
  const state = {
    schemaVersion: 1,
    profile: {
      name: "Synthetic fixture",
      birthDate: "2026-07-01",
      sex: "unspecified",
    },
    entries: [
      ...fixture(true),
      sleep("synthetic-ended-at-history-cutoff", moment(4, 18), moment(5, 0)),
      ...[
        ["synthetic-feed-before-history-cutoff", moment(4, 23, 59)],
        ["synthetic-feed-at-history-cutoff", moment(5, 0)],
      ].map(([id, start]) => ({
        id,
        type: "feed",
        start: start.toISOString(),
        feedKind: "formula",
        amount: 120,
        note: "Synthetic offline test record",
      })),
    ],
  };
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "tsx",
      contents: `
import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
createRoot(document.getElementById('root')).render(<App/>);
`,
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    // Expo's normal web export injects this; the isolated full-App bundle must
    // provide the same empty, non-credential-bearing runtime environment.
    banner: {
      js: "globalThis.process={env:{NODE_ENV:'production'},browser:true};",
    },
    resolveExtensions: [
      ".web.tsx",
      ".web.ts",
      ".web.js",
      ".tsx",
      ".ts",
      ".jsx",
      ".js",
      ".json",
    ],
    alias: { "react-native": "react-native-web" },
    loader: { ".png": "dataurl", ".jpg": "dataurl" },
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.EXPO_PUBLIC_FAMILY_API_URL": '""',
      "process.env.EXPO_PUBLIC_ENTRA_TENANT_ID": '""',
      "process.env.EXPO_PUBLIC_ENTRA_CLIENT_ID": '""',
      "process.env.EXPO_PUBLIC_ENTRA_API_SCOPE": '""',
      "process.env.EXPO_PUBLIC_FAMILY_UI_DEMO": '"0"',
      __DEV__: "false",
      global: "globalThis",
    },
    plugins: [
      {
        name: "synthetic-full-app-jobs-port",
        setup(bundler) {
          bundler.onResolve(
            {
              filter:
                /^(?:\.\/src\/family\/useFamilyPilot|__real_family_pilot__)$/,
            },
            ({ path: imported }) =>
              imported === "__real_family_pilot__"
                ? { path: path.resolve("src/family/useFamilyPilot.ts") }
                : { path: "family-jobs", namespace: "synthetic-app" },
          );
          bundler.onResolve(
            {
              filter:
                /^(?:expo-localization|@react-native-community\/datetimepicker)$/,
            },
            ({ path }) => ({ path, namespace: "synthetic-app" }),
          );
          bundler.onLoad(
            { filter: /.*/, namespace: "synthetic-app" },
            ({ path }) => ({
              loader: "tsx",
              resolveDir: process.cwd(),
              contents:
                path === "@react-native-community/datetimepicker"
                  ? "export default function NativeOnlyDatePicker(){return null;}"
                  : path === "expo-localization"
                    ? "export const getLocales=()=>[{languageTag:'en-AU',languageCode:'en',regionCode:'AU'}]; export const useLocales=getLocales;"
                    : `
import {useState,useEffect} from 'react';
import {useFamilyPilot as useRealFamilyPilot} from '__real_family_pilot__';
import {aiSleepTransportError} from './src/aiSleepAccess';
const call=async(method,payload,signal)=>{
  if(signal?.aborted) throw new DOMException('Aborted','AbortError');
  const response=await window.syntheticJobs(method,payload);
  if(signal?.aborted) throw new DOMException('Aborted','AbortError');
  if(response?.transportError) throw aiSleepTransportError('network_unavailable',0);
  return response;
};
const access={authorityKey:'synthetic-account-authority',consentScope:'synthetic-account-consent',scope:{familyId:null,membershipId:null,historyId:null},
  capabilities:(signal)=>call('legacyCapabilities',null,signal),predict:(input,signal)=>call('legacyPredict',input,signal),
  jobs:{capabilities:(signal)=>call('capabilities',null,signal),submit:(input,signal)=>call('submit',input,signal),get:(id,signal)=>call('get',id,signal),cancel:(id,signal)=>call('cancel',id,signal),revoke:(id,signal)=>call('revoke',id,signal)}};
export function useFamilyPilot(locale){
  const real=useRealFamilyPilot(locale);
  const [authority,setAuthority]=useState('initial');
  useEffect(()=>{const change=event=>setAuthority(event.detail);window.addEventListener('synthetic-authority',change);return()=>window.removeEventListener('synthetic-authority',change);},[]);
  return {...real,aiSleepAccess:authority==='reconnecting'?null:{...access,authorityKey:access.authorityKey+'-'+authority},
    aiSleepReconnecting:{consentScope:access.consentScope,scope:access.scope}};
}
`,
            }),
          );
        },
      },
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    timezoneId: "Australia/Melbourne",
    reducedMotion: "reduce",
  });
  const audit = [];
  let job = null;
  let failStatusRead = false;
  const calls = (method) => audit.filter((call) => call.method === method);
  await context.exposeBinding("syntheticJobs", async (_, method, payload) => {
    audit.push({ method, payload });
    if (method === "capabilities")
      return {
        enabled: true,
        consentVersion: "sleep-ai-jobs-v1",
        remainingDaySchemaVersion: 3,
        remainingDayConsentVersion: "sleep-ai-v2",
      };
    if (method === "submit") {
      assert.equal(payload.consentVersion, "sleep-ai-jobs-v1");
      assert.match(payload.operationId, /^[0-9a-f-]{36}$/i);
      assert.equal(
        job,
        null,
        "one unchanged record set must submit only one durable job",
      );
      job = {
        jobId: payload.operationId,
        inputRevision: payload.request.inputRevision,
        requestNow: payload.request.now,
        status: "running",
        createdAt: payload.request.now,
        updatedAt: payload.request.now,
        expiresAt: moment(13, 0).toISOString(),
        prediction: null,
        errorCode: null,
      };
      return job;
    }
    if (method === "get") {
      assert.equal(
        payload,
        job?.jobId,
        "status polling must reuse the acknowledged job ID",
      );
      return failStatusRead ? { transportError: true } : job;
    }
    if (method === "cancel" || method === "revoke") return null;
    throw new Error(`Unexpected legacy AI call: ${method}`);
  });
  await context.addInitScript((state) => {
    if (!localStorage.getItem("little-days-v1"))
      localStorage.setItem("little-days-v1", JSON.stringify(state));
    localStorage.setItem("little-days-v1-language", "en");
    localStorage.setItem("little-days-v1-dark", "false");
    localStorage.setItem("little-days-v1-record-view", "bars");
  }, state);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors = [],
    unexpected = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: moment(12, 14) });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "https://durable-app.test") {
      unexpected.push(route.request().url());
      return route.abort();
    }
    if (url.pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{margin:0;height:100%;}body{font-family:system-ui}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
      });
    if (url.pathname === "/fixture.js")
      return route.fulfill({
        contentType: "application/javascript",
        body: bundle.outputFiles[0].text,
      });
    unexpected.push(route.request().url());
    return route.abort();
  });
  const openRecords = async () => {
    await page.getByRole("tab").nth(2).click();
    const toggle = page.getByTestId("sleep-guidance-toggle");
    if ((await toggle.getAttribute("aria-expanded")) === "false")
      await toggle.click();
  };
  const visibility = (value) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => value,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, value);
  try {
    await page.goto("https://durable-app.test");
    await openRecords();
    await page.getByRole("button", { name: "Enable AI", exact: true }).click();
    await expect(page.getByTestId("ai-sleep-consent")).toHaveCount(0);
    await expect.poll(() => calls("submit").length).toBe(1);
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    const submitted = structuredClone(calls("submit")[0].payload);
    assert.equal(submitted.request.schemaVersion, 3);
    assert.equal(submitted.request.consentVersion, "sleep-ai-v2");
    assert.equal(submitted.request.ageDays, 103);
    assert.equal(submitted.request.timeZone, "Australia/Melbourne");
    assert.ok(
      submitted.request.records.length > 10,
      "job includes recent history, not only today's entries",
    );
    const historyStart = moment(5, 0).getTime();
    assert.ok(
      submitted.request.records.some(
        (record) =>
          record.kind === "sleep" &&
          record.start === moment(5, 10, 30).toISOString() &&
          record.end === moment(5, 11, 10).toISOString(),
      ),
      "the seventh complete local day's morning sleep is retained even before the request's clock time",
    );
    assert.ok(
      submitted.request.records.some(
        (record) =>
          record.kind === "sleep" &&
          record.start === moment(4, 20).toISOString() &&
          record.end === moment(5, 6, 30).toISOString(),
      ),
      "sleep crossing the historical midnight cutoff preserves both original endpoints",
    );
    assert.ok(
      submitted.request.records.some(
        (record) =>
          record.kind === "feed" && record.start === moment(5, 0).toISOString(),
      ),
      "a feed exactly at the historical midnight cutoff is retained",
    );
    assert.equal(
      submitted.request.records.some(
        (record) =>
          record.kind === "sleep" &&
          record.start === moment(4, 18).toISOString(),
      ),
      false,
      "sleep ending exactly at the historical midnight cutoff is excluded",
    );
    assert.equal(
      submitted.request.records.some(
        (record) =>
          record.kind === "feed" &&
          record.start === moment(4, 23, 59).toISOString(),
      ),
      false,
      "a feed before the historical midnight cutoff is excluded",
    );
    assert.ok(
      submitted.request.records.every((record) =>
        record.kind === "feed"
          ? Date.parse(record.start) >= historyStart
          : record.end === null || Date.parse(record.end) > historyStart,
      ),
      "history is bounded by seven complete local days, not a rolling 168-hour cutoff",
    );
    assert.ok(
      submitted.request.records.some(
        (record) =>
          record.kind === "sleep" &&
          record.start === moment(12, 13).toISOString() &&
          record.end === moment(12, 14).toISOString(),
      ),
      "today's latest saved sleep is included as context, not reconstructed",
    );
    const recordedArcsBefore = await page
      .locator('[data-testid^="ai-sleep-arc-actual-"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => ({
          id: node.getAttribute("data-testid"),
          path: node.getAttribute("d"),
        })),
      );
    assert.equal(recordedArcsBefore.length, 3);
    assert.equal(
      JSON.stringify(submitted).includes("Synthetic fixture"),
      false,
      "profile name is never shared",
    );
    assert.equal(
      JSON.stringify(submitted).includes("Synthetic offline test record"),
      false,
      "notes are never shared",
    );

    await page.getByRole("tab").nth(0).click();
    await openRecords();
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    assert.equal(
      calls("submit").length,
      1,
      "tab switching never buys another prediction",
    );

    // A trusted adapter may temporarily withdraw authority while it validates
    // the same account. The presentation-only identity cannot call the API.
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent("synthetic-authority", { detail: "reconnecting" }),
      ),
    );
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    const beforeRevalidation = audit.length;
    await page.clock.runFor(8_000);
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    assert.equal(
      audit.length,
      beforeRevalidation,
      "presentation-only reconnect context never grants permission to send",
    );
    await expect(
      page.getByRole("button", { name: "Turn off AI", exact: true }),
    ).toBeVisible();
    const beforeRevalidatedPoll = calls("get").length;
    await page.evaluate(() =>
      window.dispatchEvent(
        new CustomEvent("synthetic-authority", { detail: "revalidated" }),
      ),
    );
    await expect
      .poll(() => calls("get").length)
      .toBeGreaterThan(beforeRevalidatedPoll);
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    assert.equal(calls("submit").length, 1);
    assert.equal(calls("cancel").length + calls("revoke").length, 0);

    await visibility("hidden");
    const beforeBackground = calls("get").length;
    await page.clock.runFor(12_000);
    assert.equal(
      calls("get").length,
      beforeBackground,
      "background stops status polling",
    );
    assert.equal(
      calls("cancel").length,
      0,
      "backgrounding does not cancel server work",
    );
    failStatusRead = true;
    await visibility("visible");
    await expect
      .poll(() => calls("get").length)
      .toBeGreaterThan(beforeBackground);
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    await page.getByTestId("ai-sleep-help-toggle").click();
    await expect(page.getByTestId("ai-sleep-error")).toHaveCount(0);
    await page.getByTestId("ai-sleep-help-toggle").click();
    failStatusRead = false;
    const beforeRecovery = calls("get").length;
    await page.clock.runFor(4_100);
    await expect
      .poll(() => calls("get").length)
      .toBeGreaterThan(beforeRecovery);
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();

    const persisted = await page.evaluate(() =>
      Object.entries(localStorage)
        .filter(([key]) => key.startsWith("little-days-sleep-ai-jobs."))
        .map(([, raw]) => JSON.parse(raw)),
    );
    assert.equal(persisted.length, 1);
    assert.equal(persisted[0].consentVersion, "sleep-ai-jobs-v1");
    assert.equal(persisted[0].job.operationId, job.jobId);
    assert.equal(
      JSON.stringify(persisted).includes("records"),
      false,
      "job storage persists metadata, not the submitted child records",
    );
    const beforeReload = calls("get").length;
    await page.reload();
    await openRecords();
    await expect.poll(() => calls("get").length).toBeGreaterThan(beforeReload);
    await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
    assert.equal(
      calls("submit").length,
      1,
      "process reload resumes the acknowledged job without resubmitting",
    );
    assert.equal(calls("revoke").length, 0);

    job = {
      ...job,
      status: "completed",
      prediction: {
        schemaVersion: 3,
        inputRevision: job.inputRevision,
        status: "ready",
        generatedAt: job.requestNow,
        expiresAt: job.expiresAt,
        periods: [
          {
            sleepStart: moment(12, 15).toISOString(),
            sleepEnd: moment(12, 16).toISOString(),
            sootheStart: moment(12, 14, 35).toISOString(),
            sootheEnd: moment(12, 14, 50).toISOString(),
          },
          {
            sleepStart: moment(12, 20).toISOString(),
            sleepEnd: moment(13, 0).toISOString(),
            sootheStart: moment(12, 19, 40).toISOString(),
            sootheEnd: moment(12, 19, 55).toISOString(),
          },
        ],
      },
    };
    await page.clock.runFor(4_100);
    await expect(page.getByTestId("ai-sleep-next-time")).toHaveText("15:00");
    await expect(page.getByTestId("ai-sleep-brain")).toHaveCount(0);
    await expect(
      page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
    ).toHaveCount(2);
    assert.deepEqual(
      await page
        .locator('[data-testid^="ai-sleep-arc-actual-"]')
        .evaluateAll((nodes) =>
          nodes.map((node) => ({
            id: node.getAttribute("data-testid"),
            path: node.getAttribute("d"),
          })),
        ),
      recordedArcsBefore,
      "saved sleep remains visible and unchanged when AI returns no historical periods",
    );
    await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
      "14:35",
    );
    assert.equal(calls("submit").length, 1);
    assert.ok(
      calls("get").every(({ payload }) => payload === submitted.operationId),
    );
    assert.equal(
      calls("legacyCapabilities").length + calls("legacyPredict").length,
      0,
    );
    await assertPreserved(page, state);
    assert.deepEqual(errors, [], `${name}: no App render errors`);
    assert.deepEqual(unexpected, [], `${name}: no external network`);
    if (capture)
      await page.screenshot({ path: path.join(output, `${name}.png`) });
    passed.push(name);
  } catch (error) {
    console.error(
      JSON.stringify({
        scenario: name,
        errors,
        unexpected,
        audit: audit.map(({ method }) => method),
        body: (await page.locator("body").innerText()).slice(0, 1000),
      }),
    );
    throw error;
  } finally {
    await context.close();
  }
}

try {
  for (const config of cases) {
    const entries = fixture(config.afternoon);
    const state = {
      schemaVersion: 1,
      profile: {
        name: "Synthetic fixture",
        birthDate: config.birthDate,
        sex: "unspecified",
      },
      entries,
    };
    const context = await browser.newContext({
      viewport: {
        width: config.width,
        height: config.width >= 768 ? 1024 : 844,
      },
      timezoneId: "Australia/Melbourne",
      colorScheme: config.dark ? "dark" : "light",
      reducedMotion: "reduce",
    });
    try {
      await context.addInitScript(
        ({ state, language, dark }) => {
          if (!localStorage.getItem("little-days-v1"))
            localStorage.setItem("little-days-v1", JSON.stringify(state));
          localStorage.setItem("little-days-v1-language", language);
          localStorage.setItem("little-days-v1-dark", String(dark));
          localStorage.setItem("little-days-v1-record-view", "bars");
        },
        { state, language: config.language, dark: config.dark },
      );
      const page = await context.newPage();
      page.setDefaultTimeout(10_000);
      const errors = [],
        externalRequests = [],
        cloudRequests = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("request", (request) => {
        if (/\/v[12]\//.test(new URL(request.url()).pathname))
          cloudRequests.push(request.url());
      });
      if (config.afternoon) await page.clock.setFixedTime(moment(12, 15));
      else await page.clock.install({ time: moment(12, 11, 59) });
      await page.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== "http://little-days.test") {
          externalRequests.push(url.origin);
          return route.abort();
        }
        const target = path.resolve(
          webRoot,
          `.${url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname)}`,
        );
        if (!target.startsWith(webRoot + path.sep)) return route.abort();
        try {
          await route.fulfill({
            body: await fs.readFile(target),
            contentType: target.endsWith(".js")
              ? "application/javascript"
              : target.endsWith(".html")
                ? "text/html"
                : target.endsWith(".css")
                  ? "text/css"
                  : "application/octet-stream",
            headers: { "Content-Security-Policy": "connect-src 'none'" },
          });
        } catch {
          await route.fulfill({ status: 404 });
        }
      });
      await page.goto("http://little-days.test");
      await page.getByRole("tab").nth(2).click();
      const toggle = page.getByTestId("sleep-guidance-toggle");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByTestId("ai-sleep-content")).toHaveCount(0);
      const [rhythm, guidance] = await Promise.all(
        ["record-routine-section", "sleep-guidance-section"].map((id) =>
          page.getByTestId(id).boundingBox(),
        ),
      );
      assert.ok(
        rhythm && guidance && rhythm.y + rhythm.height <= guidance.y + 1,
        "AI section follows Daily rhythm in actual Records screen",
      );
      await toggle.focus();
      await page.keyboard.press("Enter");
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      const help = page.getByTestId("ai-sleep-help-toggle");
      await expect(help).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-signed_out")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-safety")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-period")).toContainText(
        "00:00–24:00",
      );
      await expect(page.getByTestId("ai-sleep-ranges")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-selected-range")).toHaveCount(0);
      await page.getByTestId("ai-sleep-ring").click();
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "20:00",
      );
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "06:30",
      );
      if (config.afternoon) {
        await page.getByTestId("ai-sleep-ring").click();
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "10:30",
        );
        await page.getByTestId("ai-sleep-ring").click();
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "13:00",
        );
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "14:00",
        );
      }
      await assertNoPredictions(page);
      await help.click();
      await expect(help).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByTestId("ai-sleep-signed_out")).toBeVisible();
      await expect(page.getByTestId("ai-sleep-help")).toContainText(
        /do not wake|不要为匹配|不要為配合/i,
      );
      const signIn = page.getByRole("button", {
        name: config.signIn,
        exact: true,
      });
      const bounds = await signIn.boundingBox();
      assert.ok(
        bounds && bounds.height >= 44 && bounds.width >= 44,
        "sign-in target remains at least44pt in the app",
      );
      await help.click();
      await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
      if (!config.afternoon) {
        await page.evaluate(() => {
          window.__aiSleepMountedWitness = "same mounted App";
        });
        await page.clock.fastForward(120_000);
        await expect(page.getByTestId("ai-sleep-period")).toContainText(
          "00:00–24:00",
        );
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "20:00",
        );
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "06:30",
        );
        await page.getByTestId("ai-sleep-ring").click();
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "10:30 – 11:10",
        );
        await page.getByTestId("ai-sleep-ring").click();
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "11:45",
        );
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "Now",
        );
        assert.equal(
          await page.evaluate(() => window.__aiSleepMountedWitness),
          "same mounted App",
          "full-day clock remains stable across noon without remount or reload",
        );
        await assertNoPredictions(page);
      }
      const content = page.getByTestId("ai-sleep-content");
      const overflow = await content.evaluate((root) => {
        const bounds = root.getBoundingClientRect();
        return [...root.querySelectorAll("div")]
          .filter((node) => {
            const box = node.getBoundingClientRect();
            return (
              box.width > 0 &&
              (box.left < bounds.left - 2 || box.right > bounds.right + 2)
            );
          })
          .map((node) => node.dataset.testid || node.textContent.slice(0, 50));
      });
      assert.deepEqual(
        overflow,
        [],
        `${config.name}: AI content stays within its card`,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 2,
        ),
        true,
        "no horizontal page overflow",
      );
      if (capture) {
        // App owns an inner ScrollView and persistent tab bar. A screenshot of
        // an over-height card is clipped by that scroll container; record two
        // real viewport positions rather than presenting a blank-padded card.
        await toggle.scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(output, `${config.name}-top.png`),
        });
        await help.scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(output, `${config.name}-end.png`),
        });
      }
      await assertPreserved(page, state);
      await help.click();
      await expect(page.getByTestId("ai-sleep-signed_out")).toBeVisible();
      await signIn.click();
      await expect(page.getByRole("tab").nth(4)).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(
        page.getByRole("heading", { name: config.family, exact: true }),
      ).toBeVisible();
      await expect(page.getByTestId("ai-sleep-content")).toHaveCount(0);
      await assertPreserved(page, state);
      await page.getByRole("tab").nth(2).click();
      await expect(page.getByTestId("sleep-guidance-toggle")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      await assertPreserved(page, state);
      assert.deepEqual(
        cloudRequests,
        [],
        "signed-out full App never submits records or fetches AI capability",
      );
      assert.deepEqual(
        externalRequests,
        [],
        "offline export attempts no external connection",
      );
      assert.deepEqual(errors, [], `${config.name}: no App render errors`);
      passed.push(config.name);
    } finally {
      await context.close();
    }
  }
  await durableJobAppScenario(browser);
} finally {
  await browser.close();
}
console.log(
  JSON.stringify(
    {
      passed: passed.length,
      cases: passed,
      screenshots: capture ? output : "disabled",
      evidence:
        "Three exported-App offline cases plus actual App/hook/web-storage with a synthetic jobs access port; no native/authentication/SQL/provider acceptance",
    },
    null,
    2,
  ),
);
