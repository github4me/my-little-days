import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium, expect } from "@playwright/test";

// Isolated component evidence, not full-App/native/provider acceptance. Every
// record and AI response is synthetic, and all browser network is blocked.
// Overlap and cross-midnight fixtures deliberately exercise renderer robustness;
// ai-sleep-app-browser.mjs validates the future-only v3 transport contract.
const output = path.resolve(
  process.env.AI_SLEEP_SCREENSHOTS ?? ".impeccable/review/ai-sleep",
);
await fs.mkdir(output, { recursive: true });
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { View, Dimensions } from 'react-native';
import SleepGuidanceSection from './src/SleepGuidanceSection';
import { I18nProvider, hydrateLocaleCatalog } from './src/i18n';
import { AccessibilityPreferencesProvider } from './src/accessibilityPreferences';
import { Theme, light, dark, T } from './src/ui';
const config = window.fixture;
const at = (day, hour, minute=0) => new Date(2026,9,day,hour,minute).toISOString();
const now = new Date(2026,9,config.day ?? 12,config.hour ?? 14,config.minute ?? 0).getTime();
const periods = config.periods ?? (config.overlap ? [{sleepStart:at(11,23,55),sleepEnd:at(12,2,5),sootheStart:null,sootheEnd:null}] : config.am ? [{sleepStart:at(12,9,30),sleepEnd:at(12,10,30),sootheStart:at(12,9,10),sootheEnd:at(12,9,25)}] : [{sleepStart:at(12,15,0),sleepEnd:at(12,16,0),sootheStart:at(12,14,35),sootheEnd:at(12,14,50)},{sleepStart:at(12,19,30),sleepEnd:at(13,6,30),sootheStart:at(12,19,0),sootheEnd:at(12,19,20)}]);
const overlap = [{start:at(11,23,50),end:at(12,1,20)},{start:at(12,0,30),end:config.ongoing?null:at(12,2,0)}];
const entries = config.entries ?? (config.empty ? [] : config.overlap ? overlap.map((range,index)=>({id:'synthetic-overlap-'+index,type:'sleep',start:range.start,...(range.end?{end:range.end}:{}),note:''})) : [{id:'synthetic-cross-noon',type:'sleep',start:at(12,11,40),end:at(12,12,20),note:''},{id:'synthetic-night',type:'sleep',start:at(11,20),end:at(12,6),note:''}]);
window.audit={enable:0,revoke:0,refresh:0,profile:0,signin:0,reconnect:0};
function Harness() {
  window.syntheticRenderCount=(window.syntheticRenderCount??0)+1;
  const [clock,setClock]=useState(now);
  const [records,setRecords]=useState(entries);
  const [status,setStatus]=useState(config.status ?? 'ready');
  const [consented,setConsented]=useState(config.consented ?? true);
  const [busy,setBusy]=useState(config.busy ?? false);
  const [consentError,setConsentError]=useState(config.consentError ?? false);
  const [recovering,setRecovering]=useState(false);
  window.setSyntheticAiStatus=setStatus;
  window.setSyntheticClock=({day=config.day??12,hour,minute=0})=>setClock(new Date(2026,9,day,hour,minute).getTime());
  window.advanceSyntheticClock=()=>{setClock(value=>value+1000);setRecords(value=>value.map(record=>({...record})))};
  const colors=config.dark?dark:light;
  const ai={status,periods:status==='reconnecting'?[]:periods,consented,providerLabel:'OpenAI',busy,consentBusy:config.reconnect?false:undefined,recovering,consentError,consentErrorAction:config.consentErrorAction,consentErrorReason:config.consentErrorReason,failureReason:config.failureReason,
    onReconnect:config.reconnect&&status==='reconnecting'?async()=>{window.audit.reconnect++;setRecovering(true);await new Promise(resolve=>{window.finishReconnect=resolve});setRecovering(false);setStatus('ready')}:undefined,
    generatedAt:new Date(now).toISOString(),expiresAt:new Date(now+30*60_000).toISOString(),
    enable:async()=>{window.audit.enable++;setBusy(true);if(config.pendingConsent) await new Promise(resolve=>{window.finishConsent=resolve});setBusy(false);if(config.failConsent){setConsentError(true);return;}setConsentError(false);setConsented(true);setStatus(config.enabledStatus??'ready')},
    revoke:async()=>{window.audit.revoke++;setConsented(false);setStatus('consent_required')},
    debug:{status,invalidReason:config.invalidReason,...(status==='ready'?{output:{status:'ready',periods}}:{})},
    onSignIn:()=>window.audit.signin++};
  return <AccessibilityPreferencesProvider><Theme.Provider value={colors}><I18nProvider locale={config.locale??'en'}><View style={{minHeight:'100%',backgroundColor:colors.bg,padding:16}}><View style={{width:'100%',maxWidth:700,alignSelf:'center',gap:12}}><T raw style={{fontSize:15}}>Synthetic UI test · no AI calls</T><SleepGuidanceSection entries={records} birthDate="2026-07-02" now={clock} ai={config.omitAI?undefined:ai} onOpenProfile={()=>window.audit.profile++}/></View></View></I18nProvider></Theme.Provider></AccessibilityPreferencesProvider>;
}
await hydrateLocaleCatalog(config.locale??'en');
if(config.fontScale) {
 // RN web does not implement Dynamic Type. Exercise the app's font-scale
 // branch; native text sizing still requires physical-device acceptance.
 const read=Dimensions.get.bind(Dimensions);
 Dimensions.get=(dimension)=>({...read(dimension),fontScale:config.fontScale});
 // Full-element screenshots may resize/scroll the viewport. RN web sends
 // those change events with fontScale=1; retain the synthetic scale in both
 // read and subscription paths rather than capturing a restored branch.
 const listen=Dimensions.addEventListener.bind(Dimensions);
 const unlisten=Dimensions.removeEventListener.bind(Dimensions);
 const handlers=new WeakMap();
 Dimensions.addEventListener=(type,handler)=>{
   const wrapped=(event)=>handler({...event,window:{...event.window,fontScale:config.fontScale}});
   handlers.set(handler,wrapped);
   return listen(type,wrapped);
 };
 Dimensions.removeEventListener=(type,handler)=>unlisten(type,handlers.get(handler)??handler);
}
createRoot(document.getElementById('root')).render(<Harness/>);
`,
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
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
  define: {
    "process.env.NODE_ENV": '"production"',
    __DEV__: "false",
    // Expo provides this alias; isolated esbuild must also support RN Animated cleanup.
    global: "globalThis",
  },
  plugins: [
    {
      name: "localization-fixture",
      setup(build) {
        build.onResolve({ filter: /^expo-localization$/ }, () => ({
          path: "localization",
          namespace: "synthetic",
        }));
        build.onLoad({ filter: /.*/, namespace: "synthetic" }, () => ({
          contents:
            'export const getLocales=()=>[{languageTag:"en-AU",languageCode:"en",regionCode:"AU"}];',
          loader: "js",
        }));
      },
    },
  ],
});
const browser = await chromium.launch({ headless: true });
const completed = [];
async function scenario(name, config, action) {
  const context = await browser.newContext({
    viewport: { width: config.width ?? 390, height: 844 },
    timezoneId: "Australia/Melbourne",
    reducedMotion: config.reduceMotion === false ? "no-preference" : "reduce",
  });
  context.setDefaultTimeout(15000);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => route.abort());
  await page.setContent(
    '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{margin:0;min-height:100%;}body{font-family:system-ui}</style></head><body><div id="root"></div></body></html>',
  );
  await page.evaluate((value) => (window.fixture = value), config);
  await page.addScriptTag({
    type: "module",
    content: bundle.outputFiles[0].text,
  });
  const section = page.getByTestId("sleep-guidance-section");
  await expect(page.getByTestId("ai-sleep-content")).toHaveCount(0);
  await page.getByTestId("sleep-guidance-toggle").click();
  await expect(page.getByTestId("ai-sleep-content")).toBeVisible();
  await expect(page.getByTestId("ai-sleep-ranges")).toHaveCount(0);
  for (const id of [
    "ai-sleep-debug",
    "ai-sleep-debug-toggle",
    "ai-sleep-debug-output",
  ])
    await expect(page.getByTestId(id)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Refresh AI|刷新AI|重新整理AI/ }),
  ).toHaveCount(0);
  try {
    await action(page, section);
  } catch (error) {
    console.error(
      JSON.stringify({
        scenario: name,
        pageErrors: errors,
        testIds: await section
          .locator("[data-testid]")
          .evaluateAll((nodes) =>
            nodes.map((node) => node.getAttribute("data-testid")),
          ),
      }),
    );
    throw error;
  }
  const overflow = await section.evaluate((root) => {
    const bounds = root.getBoundingClientRect();
    return [...root.querySelectorAll("div")]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return (
          box.width > 0 &&
          (box.left < bounds.left - 2 || box.right > bounds.right + 2)
        );
      })
      .map((node) => node.dataset.testid || node.textContent.slice(0, 60));
  });
  assert.deepEqual(overflow, [], `${name}: content stays inside card`);
  assert.deepEqual(errors, [], `${name}: no render errors`);
  const assertFontScaleCaptureWitness = async () => {
    if (
      !config.fontScale ||
      config.fontScale <= 1.25 ||
      config.status === "consent_required"
    )
      return;
    await expect(page.getByTestId("ai-sleep-center")).toHaveCount(0);
    await expect(
      page.getByTestId("ai-sleep-ring").locator("svg text"),
    ).toHaveCount(0);
    await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
      "13 October 2026 06:30",
    );
  };
  await assertFontScaleCaptureWitness();
  if (config.capture)
    await section.screenshot({ path: path.join(output, `${name}.png`) });
  await assertFontScaleCaptureWitness();
  completed.push(name);
  await context.close();
}
async function selectPeriod(page, text) {
  for (let index = 0; index < 8; index++) {
    await page.getByTestId("ai-sleep-ring").click();
    if (
      (await page.getByTestId("ai-sleep-selected-range").innerText()).includes(
        text,
      )
    )
      return;
  }
  assert.fail(`Could not select interval ${text}`);
}
async function assertSootheEndpoints(page, id, start, end) {
  const combined = page.getByTestId(`ai-sleep-endpoint-${id}-window`);
  if (await combined.count()) {
    await expect(combined).toHaveText(`${start}–${end}`);
    await expect(combined).toBeVisible();
  } else {
    // Narrow tracks split a short window into two labels; both exact source
    // endpoints remain mandatory, not merely available after selecting it.
    await expect(page.getByTestId(`ai-sleep-endpoint-${id}-start`)).toHaveText(
      start,
    );
    await expect(page.getByTestId(`ai-sleep-endpoint-${id}-end`)).toHaveText(
      end,
    );
    await expect(
      page.getByTestId(`ai-sleep-endpoint-${id}-start`),
    ).toBeVisible();
    await expect(page.getByTestId(`ai-sleep-endpoint-${id}-end`)).toBeVisible();
  }
}
function pathPoints(path) {
  return [...path.matchAll(/[ML]\s*([-\d.]+)\s+([-\d.]+)/g)].map((point) => ({
    x: Number(point[1]),
    y: Number(point[2]),
  }));
}
function assertSpiralEndpoint(point, ratio, message, outerRadius = 118) {
  const radius = outerRadius - 48 * ratio;
  assert.ok(
    Math.abs(point.x - (160 + radius * Math.sin(ratio * Math.PI * 4))) <
      0.002 &&
      Math.abs(point.y - (160 - radius * Math.cos(ratio * Math.PI * 4))) <
        0.002,
    message,
  );
}
async function assertWholeDayClock(page) {
  await expect(page.getByTestId("ai-sleep-period")).toHaveText("00:00–24:00");
  for (const hour of [0, 3, 6, 9, 12, 15, 18, 21, 24]) {
    await expect(page.getByTestId(`ai-sleep-clock-${hour}`)).toHaveText(
      String(hour).padStart(2, "0"),
    );
  }
  const start = page.getByTestId("ai-sleep-clock-0");
  const noon = page.getByTestId("ai-sleep-clock-12");
  const end = page.getByTestId("ai-sleep-clock-24");
  assert.ok(
    Number(await start.getAttribute("y")) <
      Number(await noon.getAttribute("y")),
  );
  assert.ok(
    Number(await noon.getAttribute("y")) < Number(await end.getAttribute("y")),
  );
}
async function assertSolidSpiralTrack(page, dark = false) {
  const outerRadius =
    (await page.getByTestId("ai-sleep-ring").boundingBox()).width < 300
      ? 101
      : 118;
  const track = pathPoints(
    await page.getByTestId("ai-sleep-spiral-track").getAttribute("d"),
  );
  assert.equal(
    track.length,
    721,
    "one connected path covers two complete turns",
  );
  for (const [index, ratio] of [
    [0, 0],
    [180, 0.25],
    [360, 0.5],
    [540, 0.75],
    [720, 1],
  ])
    assertSpiralEndpoint(
      track[index],
      ratio,
      "midnight, morning, noon, evening and24:00 have distinct spiral positions",
      outerRadius,
    );
  for (let index = 1; index < track.length; index++)
    assert.ok(
      Math.hypot(
        track[index].x - track[index - 1].x,
        track[index].y - track[index - 1].y,
      ) < 2.1,
      "the noon connection has no gap or jump",
    );
  const arcs = await page
    .locator('[data-testid^="ai-sleep-arc-"]')
    .evaluateAll((nodes) =>
      nodes.map((node) => ({
        id: node.getAttribute("data-testid"),
        path: node.getAttribute("d"),
        color: node.getAttribute("stroke"),
        width: node.getAttribute("stroke-width"),
        dash: node.getAttribute("stroke-dasharray"),
      })),
    );
  assert.ok(arcs.length > 0, "recorded and AI segments must not disappear");
  arcs.forEach((arc) => {
    assert.equal(arc.dash, null, `${arc.id}: every segment is solid`);
    const points = pathPoints(arc.path);
    assert.ok(
      points.length >= 2,
      `${arc.id}: visible interval has a continuous path`,
    );
    const radii = points.map((point) =>
      Math.hypot(point.x - 160, point.y - 160),
    );
    assert.ok(
      radii.every(
        (radius) =>
          radius >= outerRadius - 48.001 && radius <= outerRadius + 0.001,
      ),
      `${arc.id}: segment stays on the two-turn track`,
    );
    assert.ok(
      radii.at(-1) < radii[0],
      `${arc.id}: time progresses inward rather than wrapping to the same circle`,
    );
    const expected = arc.id.includes("actual-")
      ? dark
        ? "#62d59b"
        : "#167547"
      : arc.id.includes("predicted-")
        ? dark
          ? "#ff8c87"
          : "#c33732"
        : "#f4cd61";
    assert.equal(
      arc.color.toLowerCase(),
      expected,
      `${arc.id}: semantic color`,
    );
  });
  assert.equal(
    new Set(arcs.map((arc) => arc.width)).size,
    1,
    "one consistent track width",
  );
  return arcs;
}
async function pulseSamples(page, testId = "ai-sleep-ring-pulse") {
  return page.getByTestId(testId).evaluate(async (node) => {
    const samples = [];
    for (let index = 0; index < 12; index++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      samples.push(Number(getComputedStyle(node).opacity));
    }
    return samples;
  });
}
function assertStaticPulse(samples) {
  assert.deepEqual(
    [...new Set(samples)],
    [1],
    "static ring never dims when animation is disabled",
  );
}
async function brainMotionSamples(page, duration = 2100) {
  return page.getByTestId("ai-sleep-brain").evaluate(async (node, duration) => {
    const samples = [];
    const end = performance.now() + duration;
    do {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const style = getComputedStyle(node);
      samples.push({
        opacity: Number(style.opacity),
        scale: new DOMMatrixReadOnly(style.transform).a,
      });
    } while (performance.now() < end);
    return samples;
  }, duration);
}
function assertBrainExpands(samples) {
  assert.ok(
    Math.max(...samples.map((sample) => sample.scale)) >= 1.2,
    "breathing brain expands by at least twenty percent",
  );
  assert.ok(
    Math.min(...samples.map((sample) => sample.scale)) <= 1.05,
    "brain contracts back towards its base size each cycle",
  );
  assert.ok(
    samples.every(
      (sample) =>
        sample.scale >= 0.99 &&
        sample.scale <= 1.26 &&
        sample.opacity >= 0.63 &&
        sample.opacity <= 1.01,
    ),
    "bounded brain breathing never vanishes or shrinks below its base size",
  );
}
function assertStaticBrain(samples) {
  assert.deepEqual(
    [...new Set(samples.map((sample) => sample.scale))],
    [1],
    "static brain stays at its base size",
  );
  assertStaticPulse(samples.map((sample) => sample.opacity));
}
async function setSyntheticAppState(page, state) {
  // RN web listens to document visibility, not native AppState. This exercises
  // the component's real subscription with synthetic lifecycle events only;
  // physical iOS suspension/native-driver acceptance remains separate.
  await page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (state === "active" ? "visible" : "hidden"),
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
}
const fixtureAt = (day, hour, minute = 0) =>
  `2026-10-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+11:00`;
const noonFixture = {
  hour: 11,
  minute: 35,
  entries: [
    {
      id: "synthetic-previous-night",
      type: "sleep",
      start: fixtureAt(11, 20),
      end: fixtureAt(12, 6),
      note: "",
    },
    {
      id: "synthetic-current-noon-sleep",
      type: "sleep",
      start: fixtureAt(12, 11, 33),
      note: "",
    },
  ],
  periods: [
    {
      sleepStart: fixtureAt(12, 11, 33),
      sleepEnd: fixtureAt(12, 11, 50),
      sootheStart: null,
      sootheEnd: null,
    },
    {
      sleepStart: fixtureAt(12, 14),
      sleepEnd: fixtureAt(12, 15),
      sootheStart: fixtureAt(12, 13, 45),
      sootheEnd: fixtureAt(12, 14),
    },
  ],
};
const midnightFixture = {
  hour: 23,
  minute: 10,
  entries: [
    {
      id: "synthetic-evening-sleep",
      type: "sleep",
      start: fixtureAt(12, 19, 30),
      end: fixtureAt(12, 21),
      note: "",
    },
    {
      id: "synthetic-current-night-sleep",
      type: "sleep",
      start: fixtureAt(12, 23),
      note: "",
    },
  ],
  periods: [
    {
      sleepStart: fixtureAt(12, 23),
      sleepEnd: fixtureAt(12, 23, 30),
      sootheStart: null,
      sootheEnd: null,
    },
    {
      sleepStart: fixtureAt(12, 23, 45),
      sleepEnd: fixtureAt(13, 6, 30),
      sootheStart: fixtureAt(12, 23, 30),
      sootheEnd: fixtureAt(12, 23, 40),
    },
  ],
};
async function assertNowPosition(page, ratio) {
  const outerRadius =
    (await page.getByTestId("ai-sleep-ring").boundingBox()).width < 300
      ? 101
      : 118;
  const dot = page
    .getByTestId("ai-sleep-ring")
    .locator("svg")
    .nth(1)
    .locator("circle");
  await expect(dot).toBeVisible();
  await expect
    .poll(async () => {
      const values = await dot.evaluate((node) => ({
        x: Number(node.getAttribute("cx")),
        y: Number(node.getAttribute("cy")),
      }));
      return Math.max(
        Math.abs(
          values.x -
            (160 + (outerRadius - 48 * ratio) * Math.sin(ratio * Math.PI * 4)),
        ),
        Math.abs(
          values.y -
            (160 - (outerRadius - 48 * ratio) * Math.cos(ratio * Math.PI * 4)),
        ),
      );
    })
    .toBeLessThan(0.001);
}
async function assertNoNewAiActions(page) {
  assert.deepEqual(await page.evaluate(() => window.audit), {
    enable: 0,
    revoke: 0,
    refresh: 0,
    profile: 0,
    signin: 0,
    reconnect: 0,
  });
}
async function projectionFramesOnReady(page, advanceClock = false) {
  return page.evaluate(async (advanceClock) => {
    const heading = document.querySelector('[data-testid="ai-sleep-period"]');
    const frames = [{ elapsed: 0, heading: heading.textContent }];
    const start = performance.now();
    let advances = 0;
    window.setSyntheticAiStatus("ready");
    while (performance.now() - start < 700) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const elapsed = performance.now() - start;
      if (advanceClock && advances < 2 && elapsed > (advances + 1) * 100) {
        window.advanceSyntheticClock();
        advances++;
      }
      frames.push({ elapsed, heading: heading.textContent });
    }
    return frames;
  }, advanceClock);
}
try {
  for (const [locale, dark, width] of [
    ["en", false, 390],
    ["zh-Hans", true, 320],
    ["zh-Hant", false, 768],
  ])
    await scenario(
      `full-day-two-turn-clock-keeps-both-halves-visible-${locale}`,
      { ...noonFixture, locale, dark, width, capture: true },
      async (page) => {
        await assertWholeDayClock(page);
        await expect(page.getByTestId("ai-sleep-next-time")).toHaveText(
          "14:00",
        );
        await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
          "13:45",
        );
        await expect(page.getByTestId("ai-sleep-arc-actual-1")).toBeVisible();
        await expect(
          page.getByTestId("ai-sleep-arc-predicted-0"),
        ).toBeVisible();
        await expect(
          page.getByTestId("ai-sleep-arc-predicted-1"),
        ).toBeVisible();
        await expect(page.getByTestId("ai-sleep-arc-soothe-1")).toBeVisible();
        await expect(
          page.getByTestId("ai-sleep-endpoint-predicted-1-start"),
        ).toHaveText("14:00");
        await expect(
          page.getByTestId("ai-sleep-endpoint-predicted-1-end"),
        ).toHaveText("15:00");
        await expect(page.getByTestId("ai-sleep-arc-actual-0")).toBeVisible();
        await assertSolidSpiralTrack(page, dark);
        await assertNowPosition(page, (11 * 60 + 35) / 1440);
        await selectPeriod(page, "20:00");
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "06:00",
        );
        await expect(
          page.getByTestId("ai-sleep-selected-range"),
        ).not.toContainText("04:00");
        await selectPeriod(page, "13:45");
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "13:45 – 14:00",
        );
        await assertNoNewAiActions(page);
      },
    );
  await scenario(
    "full-day-clock-and-status-changes-retain-both-turns-and-original-selection",
    { ...noonFixture, reduceMotion: true },
    async (page) => {
      const heading = page.getByTestId("ai-sleep-period");
      const ring = page.getByTestId("ai-sleep-ring");
      await assertWholeDayClock(page);
      const originalTrack = await page
        .getByTestId("ai-sleep-spiral-track")
        .getAttribute("d");
      await ring.evaluate((node) => (window.fullDayRing = node));
      await selectPeriod(page, "11:33");
      for (const clock of [{ hour: 11, minute: 59 }, { hour: 12 }]) {
        await page.evaluate((value) => window.setSyntheticClock(value), clock);
        await assertWholeDayClock(page);
        await assertNowPosition(
          page,
          (clock.hour * 60 + (clock.minute ?? 0)) / 1440,
        );
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "11:33 – Now",
        );
        assert.equal(
          await ring.evaluate((node) => node === window.fullDayRing),
          true,
        );
      }
      for (const status of [
        "loading",
        "error",
        "insufficient_data",
        "expired",
        "disabled",
      ]) {
        await page.evaluate(
          (value) => window.setSyntheticAiStatus(value),
          status,
        );
        await assertWholeDayClock(page);
        await expect(page.getByTestId("ai-sleep-spiral-track")).toHaveAttribute(
          "d",
          originalTrack,
        );
        await expect(
          page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
        ).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          "11:33 – Now",
        );
        if (status === "loading")
          assertStaticBrain(await brainMotionSamples(page, 250));
        else await expect(page.getByTestId("ai-sleep-brain")).toHaveCount(0);
      }
      await page.evaluate(() => window.setSyntheticClock({ hour: 16 }));
      await assertWholeDayClock(page);
      await assertNowPosition(page, 16 / 24);
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "11:33 – Now",
      );
      assert.equal(
        await ring.evaluate((node) => node === window.fullDayRing),
        true,
      );
      assertStaticPulse(await pulseSamples(page));
      await assertNoNewAiActions(page);
    },
  );
  await scenario(
    "full-day-midnight-rollover-keeps-true-overnight-endpoints-and-selection",
    { ...midnightFixture, dark: true, capture: true },
    async (page) => {
      const heading = page.getByTestId("ai-sleep-period");
      const ring = page.getByTestId("ai-sleep-ring");
      await assertWholeDayClock(page);
      const initialHeading = await heading.innerText();
      await ring.evaluate((node) => (window.fullDayRing = node));
      await expect(page.getByTestId("ai-sleep-next-time")).toHaveText("23:45");
      await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
        "23:30",
      );
      await expect(page.getByTestId("ai-sleep-arc-predicted-1")).toBeVisible();
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-1-end"),
      ).toHaveCount(0);
      const clippedOvernight = pathPoints(
        await page.getByTestId("ai-sleep-arc-predicted-1").getAttribute("d"),
      );
      assertSpiralEndpoint(
        clippedOvernight.at(-1),
        1,
        "tonight's visible arc ends at24:00, not an invented06:30 endpoint",
      );
      await assertNowPosition(page, (23 * 60 + 10) / 1440);
      await selectPeriod(page, "19:30");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "19:30 – 21:00",
      );
      await selectPeriod(page, "13 October 2026 06:30");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "23:45",
      );
      await page.evaluate(() =>
        window.setSyntheticClock({ day: 13, hour: 0, minute: 10 }),
      );
      await expect(heading).toHaveText(initialHeading);
      await expect(page.getByTestId("ai-sleep-next-time")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "12 October 2026 23:45",
      );
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "06:30",
      );
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-1-end"),
      ).toHaveText("06:30");
      await assertNowPosition(page, 10 / 1440);
      await page.evaluate(() => window.setSyntheticAiStatus("loading"));
      await expect(heading).toHaveText(initialHeading);
      await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
      assertStaticBrain(await brainMotionSamples(page, 250));
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
      assert.equal(
        await ring.evaluate((node) => node === window.fullDayRing),
        true,
      );
      await assertNoNewAiActions(page);
    },
  );
  await scenario(
    "full-day-cross-date-large-text-keeps-complete-selection-without-clipping",
    {
      ...midnightFixture,
      fontScale: 2.5,
      width: 320,
      dark: true,
      capture: true,
    },
    async (page) => {
      await expect(page.getByTestId("ai-sleep-period")).toHaveText(
        "00:00–24:00",
      );
      await selectPeriod(page, "13 October 2026 06:30");
      await expect(page.getByTestId("ai-sleep-next-time")).toHaveText("23:45");
      await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
        "23:30",
      );
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "23:45 – 13 October 2026 06:30",
      );
      await expect(page.getByTestId("ai-sleep-center")).toHaveCount(0);
      await expect(
        page.getByTestId("ai-sleep-ring").locator("svg text"),
      ).toHaveCount(0);
      await assertNoNewAiActions(page);
    },
  );
  await scenario(
    "full-day-loading-to-ready-keeps-clock-stable-through-parent-rerenders",
    { ...noonFixture, status: "loading", reduceMotion: false },
    async (page) => {
      await expect(page.getByTestId("ai-sleep-period")).toHaveText(
        "00:00–24:00",
      );
      const frames = await projectionFramesOnReady(page, true);
      assert.equal(frames[0].heading, "00:00–24:00");
      assert.ok(
        frames.every((frame) => frame.heading === "00:00–24:00"),
        "loading, results and parent clock updates do not reshape the full-day clock",
      );
      await expect(page.getByTestId("ai-sleep-next-time")).toHaveText("14:00");
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-1-end"),
      ).toHaveText("15:00");
      await expect(page.getByTestId("ai-sleep-brain")).toHaveCount(0);
      await assertNoNewAiActions(page);
    },
  );
  for (const mode of ["reduce-motion", "background"])
    await scenario(
      `full-day-clock-stays-fixed-when-${mode}`,
      {
        ...noonFixture,
        status: "loading",
        reduceMotion: mode === "reduce-motion",
      },
      async (page) => {
        await expect(page.getByTestId("ai-sleep-period")).toHaveText(
          "00:00–24:00",
        );
        if (mode === "background")
          await setSyntheticAppState(page, "background");
        const frames = await projectionFramesOnReady(page);
        assert.ok(
          frames.every((frame) => frame.heading === "00:00–24:00"),
          "a full-day clock does not slide when results arrive",
        );
        assert.equal(frames.at(-1).heading, "00:00–24:00");
        await expect(page.getByTestId("ai-sleep-next-time")).toHaveText(
          "14:00",
        );
        assertStaticPulse(await pulseSamples(page));
        if (mode === "background") {
          await setSyntheticAppState(page, "active");
          await expect(page.getByTestId("ai-sleep-period")).toHaveText(
            "00:00–24:00",
          );
        }
        await assertNoNewAiActions(page);
      },
    );
  await scenario(
    "ready-solid-two-turn-track-shows-next-sleep-and-settling-with-original-times",
    { capture: true },
    async (page) => {
      await expect(page.getByTestId("ai-sleep-period")).toContainText(
        "00:00–24:00",
      );
      await expect(page.getByTestId("ai-sleep-selected-range")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-next-time")).toContainText(
        "15:00",
      );
      await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
        "14:35",
      );
      await expect(page.getByTestId("ai-sleep-next-soothe")).not.toContainText(
        "14:50",
      );
      await assertSolidSpiralTrack(page);
      const noonRecord = pathPoints(
        await page.getByTestId("ai-sleep-arc-actual-1").getAttribute("d"),
      );
      assertSpiralEndpoint(
        noonRecord[0],
        (11 * 60 + 40) / 1440,
        "recorded sleep begins before noon on the outer turn",
      );
      assertSpiralEndpoint(
        noonRecord.at(-1),
        (12 * 60 + 20) / 1440,
        "the same recorded sleep ends after noon on the inner turn",
      );
      assert.ok(
        noonRecord.some(
          (point) =>
            Math.abs(point.x - 160) < 0.002 && Math.abs(point.y - 66) < 0.002,
        ),
        "the same recorded path passes continuously through the noon join",
      );
      const nowDot = page
        .getByTestId("ai-sleep-ring")
        .locator("svg")
        .nth(1)
        .locator("circle");
      await expect(nowDot).toBeVisible();
      const dot = await nowDot.evaluate((node) => ({
        x: Number(node.getAttribute("cx")),
        y: Number(node.getAttribute("cy")),
        radius: Number(node.getAttribute("r")),
        opacity: getComputedStyle(node).opacity,
        stroke: node.getAttribute("stroke"),
        fill: node.getAttribute("fill"),
      }));
      assertSpiralEndpoint(
        dot,
        14 / 24,
        "14:00 current-time marker belongs on the inner afternoon turn",
      );
      assert.equal(dot.radius, 4.5);
      assert.equal(dot.opacity, "1");
      assert.notEqual(
        dot.stroke,
        dot.fill,
        "current-time dot has an outlined visible edge",
      );
      await selectPeriod(page, "11:40");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "11:40 – 12:20",
      );
      await selectPeriod(page, "14:35");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "AI suggested settling-start window",
      );
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "14:35 – 14:50",
      );
      await selectPeriod(page, "15:00");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "15:00 – 16:00",
      );
      await selectPeriod(page, "13 October 2026 06:30");
      await page.getByRole("button", { name: "Hide period details" }).click();
      await expect(page.getByTestId("ai-sleep-selected-range")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-arc-predicted-0")).toBeVisible();
      await expect(page.getByTestId("ai-sleep-arc-soothe-0")).toBeVisible();
      await expect(page.getByRole("checkbox")).toHaveCount(0);
      await expect(page.getByRole("switch")).toHaveCount(0);
    },
  );
  await scenario(
    "morning-shows-full-day-and-exact-start-end-labels",
    { am: true, hour: 8, width: 768, capture: true },
    async (page) => {
      await expect(page.getByTestId("ai-sleep-period")).toContainText(
        "00:00–24:00",
      );
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-0-start"),
      ).toHaveText("09:30");
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-0-end"),
      ).toHaveText("10:30");
      await assertSootheEndpoints(page, "soothe-0", "09:10", "09:25");
      await expect(page.getByTestId("ai-sleep-next-time")).toContainText(
        "09:30",
      );
      await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
        "09:10",
      );
      await expect(page.getByTestId("ai-sleep-next-soothe")).not.toContainText(
        "09:25",
      );
      await assertWholeDayClock(page);
      await assertSolidSpiralTrack(page);
      await selectPeriod(page, "11 October 2026 20:00");
      await selectPeriod(page, "09:30");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "09:30 – 10:30",
      );
    },
  );
  await scenario(
    "consent-link-opens-read-only-details-without-enabling",
    {
      status: "consent_required",
      consented: false,
      width: 320,
      fontScale: 2.5,
    },
    async (page) => {
      const open = page.getByTestId("ai-sleep-consent-link");
      await expect(open).toBeVisible();
      await expect(open).toHaveAccessibleName("AI consent");
      assert.ok((await open.boundingBox()).height >= 44);
      await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
      await open.click();
      const consent = page.getByTestId("ai-sleep-consent");
      await expect(consent).toContainText("OpenAI");
      await expect(
        consent.getByRole("button", {
          name: "Enable AI",
          exact: true,
        }),
      ).toHaveCount(0);
      const done = page.getByRole("button", { name: "Done", exact: true });
      await expect(done).toBeInViewport();
      assert.ok((await done.boundingBox()).height >= 44);
      await consent
        .getByText(/Turning off AI cancels tasks/)
        .scrollIntoViewIfNeeded();
      await expect(
        consent.getByText(/Turning off AI cancels tasks/),
      ).toBeInViewport();
      await page.screenshot({
        path: path.join(output, "small-english-consent-details.png"),
      });
      await done.click();
      await expect(consent).toHaveCount(0);
      assert.equal(await page.evaluate(() => window.audit.enable), 0);
      await open.click();
      await expect(consent).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(consent).toHaveCount(0);
      assert.equal(await page.evaluate(() => window.audit.enable), 0);
    },
  );
  await scenario(
    "one-tap-enable-blocks-duplicates-and-failed-save-stays-off",
    {
      status: "consent_required",
      consented: false,
      pendingConsent: true,
      failConsent: true,
    },
    async (page) => {
      const enable = page
        .getByTestId("ai-sleep-actions")
        .getByRole("button", { name: "Enable AI", exact: true });
      await enable.click();
      const consent = page.getByTestId("ai-sleep-consent");
      await expect(consent).toHaveCount(0);
      await expect(enable).toBeDisabled();
      await enable.dispatchEvent("click");
      await page.getByTestId("ai-sleep-consent-link").click();
      await expect(consent).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(consent).toHaveCount(0);
      assert.equal(await page.evaluate(() => window.audit.enable), 1);
      await page.evaluate(() => window.finishConsent());
      await expect(enable).toBeEnabled();
      await expect(
        page.getByTestId("ai-sleep-actions").getByRole("alert"),
      ).toContainText("Could not save");
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Turn off AI", exact: true }),
      ).toHaveCount(0);
      await page.evaluate(() => {
        window.fixture.failConsent = false;
      });
      await enable.click();
      await page.evaluate(() => window.finishConsent());
      await expect(
        page.getByRole("button", { name: "Turn off AI", exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
      assert.equal(await page.evaluate(() => window.audit.enable), 2);
    },
  );
  await scenario(
    "one-tap-enable-and-disable-with-consent-link",
    { status: "consent_required", consented: false, capture: true },
    async (page) => {
      const consent = page.getByTestId("ai-sleep-consent");
      await expect(consent).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-consent-summary")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-content")).not.toContainText(
        "OpenAI",
      );
      await page.getByTestId("ai-sleep-consent-link").click();
      assert.equal(
        await page.evaluate(() => window.audit.enable),
        0,
        "opening disclosure cannot enable sharing",
      );
      for (const text of [
        "OpenAI",
        "exact age in days",
        "previous 7 complete local days excluding today, plus today up to now",
        "milk amounts",
        "dates of birth, photos and notes are not sent",
        "does not recall data already sent",
        "previous AI plan for today",
        "from now until local midnight",
        "Recorded sleep always comes from your saved records",
        "our server temporarily stores the request and result",
        "reconnects to the same task",
      ])
        await expect(consent).toContainText(text);
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
      await page.getByRole("button", { name: "Done", exact: true }).click();
      await page.getByTestId("sleep-guidance-section").screenshot({
        path: path.join(output, "one-tap-ai-off.png"),
      });
      await page
        .getByTestId("ai-sleep-actions")
        .getByRole("button", {
          name: "Enable AI",
          exact: true,
        })
        .click();
      await expect(page.getByTestId("ai-sleep-arc-predicted-0")).toBeVisible();
      await expect(consent).toHaveCount(0);
      await page.getByTestId("ai-sleep-consent-link").click();
      await expect(consent).toContainText("OpenAI");
      await page.getByRole("button", { name: "Done", exact: true }).click();
      await page.getByTestId("sleep-guidance-section").screenshot({
        path: path.join(output, "one-tap-ai-on.png"),
      });
      await page
        .getByRole("button", {
          name: "Turn off AI",
          exact: true,
        })
        .click();
      await expect(page.getByTestId("ai-sleep-consent")).toHaveCount(0);
      await expect(
        page
          .getByTestId("ai-sleep-actions")
          .getByRole("button", { name: "Enable AI", exact: true }),
      ).toBeVisible();
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
      assert.deepEqual(await page.evaluate(() => window.audit), {
        enable: 1,
        revoke: 1,
        refresh: 0,
        profile: 0,
        signin: 0,
        reconnect: 0,
      });
    },
  );
  await scenario(
    "one-tap-enable-keeps-loading-brain-breathing-through-clock-rerenders",
    {
      status: "consent_required",
      consented: false,
      pendingConsent: true,
      enabledStatus: "loading",
      reduceMotion: false,
    },
    async (page) => {
      await page
        .getByTestId("ai-sleep-actions")
        .getByRole("button", { name: "Enable AI", exact: true })
        .click();
      const consent = page.getByTestId("ai-sleep-consent");
      await expect(consent).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-brain")).toHaveCount(0);
      await page.evaluate(() => window.finishConsent());
      await expect(consent).toHaveCount(0);
      const brain = page.getByTestId("ai-sleep-brain");
      await expect(brain).toBeVisible();
      await expect(page.getByTestId("ai-sleep-ring")).toHaveAttribute(
        "aria-busy",
        "true",
      );
      await expect(
        page.getByRole("button", { name: "Turn off AI", exact: true }),
      ).toBeEnabled();
      await brain.evaluate((node) => (window.initialBrain = node));
      for (let index = 0; index < 8; index++) {
        const previousRenders = await page.evaluate(
          () => window.syntheticRenderCount,
        );
        await page.evaluate(() => window.advanceSyntheticClock());
        await expect
          .poll(() => page.evaluate(() => window.syntheticRenderCount))
          .toBeGreaterThan(previousRenders);
        await expect(brain).toBeVisible();
        assert.equal(
          await brain.evaluate((node) => node === window.initialBrain),
          true,
          "ordinary clock and record-identity rerenders keep the same brain",
        );
      }
      assertBrainExpands(await brainMotionSamples(page));
      await expect(consent).toHaveCount(0);
      assert.equal(await page.evaluate(() => window.audit.enable), 1);
      assert.equal(await page.evaluate(() => window.audit.revoke), 0);
    },
  );
  for (const status of [
    "disabled",
    "signed_out",
    "invalid_birth_date",
    "invalid_input",
    "loading",
    "error",
    "insufficient_data",
    "expired",
  ])
    await scenario(
      `state-${status}-does-not-render-forecast`,
      {
        status,
        consented: !["disabled", "signed_out"].includes(status),
        capture: ["disabled", "signed_out"].includes(status),
        invalidReason:
          status === "invalid_input" ? "record_timestamp" : undefined,
      },
      async (page) => {
        await expect(page.getByTestId(`ai-sleep-${status}`)).toHaveCount(0);
        await page.getByTestId("ai-sleep-help-toggle").click();
        if (status === "loading") {
          await expect(page.getByTestId("ai-sleep-loading")).toHaveCount(0);
          await expect(page.getByTestId("ai-sleep-ring")).toHaveAttribute(
            "aria-busy",
            "true",
          );
        } else {
          await expect(page.getByTestId(`ai-sleep-${status}`)).toBeVisible();
          await expect(page.getByTestId("ai-sleep-ring")).toHaveAttribute(
            "aria-busy",
            "false",
          );
          await expect(page.getByTestId("ai-sleep-brain")).toHaveCount(0);
        }
        await expect(
          page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
        ).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-consent")).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-next-time")).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-next-soothe")).toHaveCount(0);
        if (status === "invalid_birth_date") {
          await page
            .getByRole("button", { name: "Open baby profile", exact: true })
            .click();
          assert.equal(await page.evaluate(() => window.audit.profile), 1);
        }
        if (status === "signed_out") {
          await page
            .getByRole("button", { name: "Sign in to use AI", exact: true })
            .click();
          assert.equal(await page.evaluate(() => window.audit.signin), 1);
        }
        assert.equal(await page.evaluate(() => window.audit.refresh), 0);
        if (status === "loading") {
          await page
            .getByRole("button", {
              name: "Turn off AI",
              exact: true,
            })
            .click();
          await expect(page.getByTestId("ai-sleep-consent")).toHaveCount(0);
          await expect(
            page
              .getByTestId("ai-sleep-actions")
              .getByRole("button", { name: "Enable AI", exact: true }),
          ).toBeVisible();
        }
      },
    );
  for (const [locale, dark, width, failureReason, message] of [
    [
      "en",
      false,
      390,
      "timeout",
      "This request took too long. AI suggestions could not be loaded.",
    ],
    [
      "zh-Hans",
      true,
      320,
      "hourly_limit",
      "本小时AI使用次数已用完，请稍后再试。",
    ],
    [
      "zh-Hant",
      false,
      768,
      "invalid_response",
      "AI這次未能產生可用的睡眠安排。",
    ],
    ["fr", true, 390, "busy", "AI is busy. Please try again later."],
    [
      "en",
      false,
      390,
      "daily_limit",
      "The daily AI allowance has been used. Please try again later.",
    ],
    [
      "en",
      false,
      390,
      "rate_limited",
      "There are too many AI requests. Please try again later.",
    ],
    [
      "en",
      false,
      390,
      "network",
      "AI suggestions could not be loaded. Check your connection and try again.",
    ],
    ["en", false, 390, "sign_in_required", "Please sign in again to use AI."],
    ["en", false, 390, "forbidden", "This account cannot use AI suggestions."],
    [
      "en",
      false,
      390,
      "invalid_input",
      "The records or device time cannot be used for AI suggestions. Check them and try again.",
    ],
    [
      "en",
      false,
      390,
      "day_changed",
      "The day has changed, so these suggestions are no longer current.",
    ],
    [
      "en",
      false,
      390,
      "private-provider-payload",
      "AI suggestions are unavailable. Please try again later.",
    ],
    [
      "en",
      false,
      390,
      "toString",
      "AI suggestions are unavailable. Please try again later.",
    ],
  ])
    await scenario(
      `failure-help-${locale}-${failureReason}`,
      {
        status: "error",
        locale,
        dark,
        width,
        failureReason,
        capture: ["timeout", "hourly_limit", "invalid_response"].includes(
          failureReason,
        ),
      },
      async (page, section) => {
        await expect(page.getByTestId("ai-sleep-error")).toHaveCount(0);
        await expect(section).not.toContainText(message);
        await page.getByTestId("ai-sleep-help-toggle").click();
        await expect(page.getByTestId("ai-sleep-error")).toHaveText(message);
        await expect(page.getByTestId("ai-sleep-help")).toContainText(message);
        await expect(page.getByTestId("ai-sleep-actions")).not.toContainText(
          message,
        );
        await expect(section).not.toContainText("private-provider-payload");
        await expect(section).not.toContainText("ai_hourly_limit");
        await expect(section).not.toContainText('"periods"');
        await page.evaluate(() => window.setSyntheticAiStatus("loading"));
        await expect(page.getByTestId("ai-sleep-error")).toHaveCount(0);
        await expect(section).not.toContainText(message);
        await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
        await page.evaluate(() => window.setSyntheticAiStatus("ready"));
        await expect(page.getByTestId("ai-sleep-error")).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-brain")).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-next-time")).toBeVisible();
        await expect(section).not.toContainText(message);
        assert.equal(await page.evaluate(() => window.audit.refresh), 0);
        // Capture the actual reason inside the existing help, not a successful plan.
        if (
          ["timeout", "hourly_limit", "invalid_response"].includes(
            failureReason,
          )
        ) {
          await page.evaluate(() => window.setSyntheticAiStatus("error"));
          await expect(page.getByTestId("ai-sleep-error")).toHaveText(message);
        }
      },
    );
  await scenario(
    "missing-ai-model-stays-disabled",
    { omitAI: true },
    async (page) => {
      await expect(page.getByTestId("ai-sleep-disabled")).toHaveCount(0);
      await page.getByTestId("ai-sleep-help-toggle").click();
      await expect(page.getByTestId("ai-sleep-disabled")).toBeVisible();
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
    },
  );
  await scenario(
    "chinese-narrow-endpoint-labels",
    { locale: "zh-Hans", width: 320, capture: true },
    async (page) => {
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-0-start"),
      ).toHaveText("15:00");
      await expect(
        page.getByTestId("ai-sleep-endpoint-predicted-0-end"),
      ).toHaveText("16:00");
      await assertSootheEndpoints(page, "soothe-0", "14:35", "14:50");
      await selectPeriod(page, "14:35");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "AI建议开始哄睡",
      );
      await selectPeriod(page, "15:00");
      await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
        "AI预计睡眠",
      );
    },
  );
  await scenario(
    "pre-consent-error-has-safe-recovery",
    { status: "error", consented: false },
    async (page) => {
      await expect(
        page.getByRole("button", {
          name: "Refresh AI suggestions",
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
    },
  );
  for (const [reason, english, chinese] of [
    [
      "storage",
      "Could not save AI settings on this device. Try again. AI is still off.",
      "无法在此设备保存AI设置，请重试。AI尚未启用。",
    ],
    [
      "connection",
      "The AI service could not finish enabling AI. Try again shortly. Your saved records are unaffected.",
      "AI服务暂时无法完成启用，请稍后重试。已保存的记录不受影响。",
    ],
    [
      "sign_in_required",
      "Your sign-in has expired. Sign in again to enable AI.",
      "登录已过期，请重新登录后启用AI。",
    ],
    [
      "access_changed",
      "Your account or family sharing status has changed. Refresh its status before enabling AI.",
      "账户或家庭共享状态已变化，请刷新状态后再启用AI。",
    ],
  ]) {
    for (const locale of ["en", "zh-Hans"]) {
      await scenario(
        `enable-failure-${reason}-${locale}`,
        {
          locale,
          dark: locale === "zh-Hans",
          width: 320,
          status: "consent_required",
          consented: false,
          consentError: true,
          consentErrorAction: "enable",
          consentErrorReason: reason,
          capture: false,
        },
        async (page) => {
          await expect(page.getByRole("alert")).toHaveText(
            locale === "en" ? english : chinese,
          );
          await expect(
            page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
          ).toHaveCount(0);
          if (reason === "connection")
            await page.getByTestId("sleep-guidance-section").screenshot({
              path: path.join(output, `enable-failure-${reason}-${locale}.png`),
            });
          if (reason === "sign_in_required") {
            await page
              .getByRole("button", {
                name: locale === "en" ? "Sign in to use AI" : "登录使用AI",
                exact: true,
              })
              .click();
            assert.equal(await page.evaluate(() => window.audit.signin), 1);
            assert.equal(await page.evaluate(() => window.audit.enable), 0);
          } else {
            await page
              .getByRole("button", {
                name: locale === "en" ? "Enable AI" : "启用AI",
                exact: true,
              })
              .click();
            assert.equal(await page.evaluate(() => window.audit.enable), 1);
            await expect(page.getByRole("alert")).toHaveCount(0);
          }
        },
      );
    }
  }
  await scenario(
    "failed-revocation-has-explicit-off-retry",
    {
      status: "consent_required",
      consented: false,
      consentError: true,
      consentErrorAction: "revoke",
    },
    async (page) => {
      await page.getByTestId("ai-sleep-help-toggle").click();
      await page
        .getByRole("button", {
          name: "Retry saving the off setting",
          exact: true,
        })
        .click();
      assert.equal(await page.evaluate(() => window.audit.revoke), 1);
      assert.equal(await page.evaluate(() => window.audit.enable), 0);
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
    },
  );
  await scenario(
    "traditional-chinese-night-consent-link",
    {
      locale: "zh-Hant",
      dark: true,
      status: "consent_required",
      consented: false,
      capture: true,
    },
    async (page) => {
      await expect(page.getByTestId("ai-sleep-consent")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-consent-summary")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-content")).not.toContainText(
        "OpenAI",
      );
      await page.getByTestId("ai-sleep-consent-link").click();
      await expect(page.getByTestId("ai-sleep-consent")).toContainText(
        "準確日齡",
      );
      await expect(
        page
          .getByTestId("ai-sleep-consent")
          .getByRole("button", { name: "啟用AI", exact: true }),
      ).toHaveCount(0);
      await page.screenshot({
        path: path.join(
          output,
          "traditional-chinese-night-consent-details.png",
        ),
      });
      await page.getByRole("button", { name: "完成", exact: true }).click();
      assert.equal(await page.evaluate(() => window.audit.enable), 0);
    },
  );
  for (const locale of [
    "en",
    "zh-Hans",
    "zh-Hant",
    "fr",
    "de",
    "hi",
    "it",
    "ja",
    "ko",
    "es",
    "th",
    "vi",
  ]) {
    await scenario(
      `remaining-day-consent-copy-matches-contract-${locale}`,
      { locale, status: "consent_required", consented: false },
      async (page) => {
        await page.getByTestId("ai-sleep-consent-link").click();
        const consent = page.getByTestId("ai-sleep-consent");
        const phrases =
          locale === "zh-Hans"
            ? [
                "准确日龄",
                "不含今天的前7个完整本地日期和今天截至现在",
                "从现在到当地午夜",
                "已记录的睡眠始终以保存的记录为准",
              ]
            : locale === "zh-Hant"
              ? [
                  "準確日齡",
                  "不含今天的前7個完整本地日期和今天截至現在",
                  "從現在到當地午夜",
                  "已記錄的睡眠始終以儲存的紀錄為準",
                ]
              : [
                  "exact age in days",
                  "previous 7 complete local days excluding today, plus today up to now",
                  "from now until local midnight",
                  "Recorded sleep always comes from your saved records",
                ];
        for (const phrase of phrases)
          await expect(consent).toContainText(phrase);
        await expect(consent).not.toContainText("whole day's sleep");
        await expect(consent).not.toContainText("今天的完整睡眠安排");
        assert.equal(await page.evaluate(() => window.audit.enable), 0);
      },
    );
  }
  await scenario(
    "narrow-125-percent-text-keeps-next-summary-below-full-day-clock",
    { fontScale: 1.25, width: 320, capture: true },
    async (page) => {
      await assertWholeDayClock(page);
      await expect(page.getByTestId("ai-sleep-center")).toHaveCount(0);
      const summary = page.getByTestId("ai-sleep-next-summary");
      await expect(summary).toBeVisible();
      await expect(summary).toContainText("15:00");
      await expect(summary).toContainText("14:35");
      const ringBounds = await page.getByTestId("ai-sleep-ring").boundingBox();
      const summaryBounds = await summary.boundingBox();
      assert.ok(
        summaryBounds.y >= ringBounds.y + ringBounds.height,
        "narrow large-text summary is below the clock, not squeezed into its center",
      );
      const nextBounds = await page
        .getByTestId("ai-sleep-next-time")
        .boundingBox();
      assert.ok(
        nextBounds.x >= summaryBounds.x &&
          nextBounds.x + nextBounds.width <=
            summaryBounds.x + summaryBounds.width,
        "the complete next-sleep time stays inside the summary",
      );
      await assertNoNewAiActions(page);
    },
  );
  await scenario(
    "font-scale-branch-keeps-complete-text-ranges",
    { fontScale: 2.5, dark: true, width: 320, capture: true },
    async (page) => {
      await selectPeriod(page, "13 October 2026 06:30");
      await expect(page.getByTestId("ai-sleep-center")).toHaveCount(0);
      await expect(
        page.getByTestId("ai-sleep-ring").locator("svg text"),
      ).toHaveCount(0);
      await expect(
        page.locator('[data-testid^="ai-sleep-endpoint-"]'),
      ).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-next-time")).toContainText(
        "15:00",
      );
      await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
        "14:35",
      );
    },
  );
  await scenario(
    "empty-ready-ring-does-not-invent-times-or-show-an-unsolicited-hint",
    { empty: true, periods: [], capture: true },
    async (page, section) => {
      await expect(page.getByTestId("ai-sleep-ring")).toBeVisible();
      await expect(page.locator('[data-testid^="ai-sleep-arc-"]')).toHaveCount(
        0,
      );
      await expect(page.getByTestId("ai-sleep-next-time")).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-next-soothe")).toHaveCount(0);
      await expect(section).not.toContainText(
        /No sleep|本时段暂无|本時段暫無|AI generated at/,
      );
      await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
    },
  );
  await scenario(
    "loading-breathes-brain-and-ring-then-stops-on-ready-without-stale-forecast",
    { status: "loading", reduceMotion: false, dark: true, capture: true },
    async (page, section) => {
      const ring = page.getByTestId("ai-sleep-ring");
      const pulse = page.getByTestId("ai-sleep-ring-pulse");
      const brain = page.getByTestId("ai-sleep-brain");
      await expect(brain).toBeVisible();
      await expect(brain).toHaveAttribute("aria-hidden", "true");
      // RN web exposes busy, but does not map a button's native
      // accessibilityValue to aria-valuetext. VoiceOver remains a device check.
      await expect(ring).toHaveAttribute("aria-busy", "true");
      await expect(page.getByTestId("ai-sleep-loading")).toHaveCount(0);
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-next-time")).toHaveCount(0);
      await expect
        .poll(async () => new Set(await pulseSamples(page)).size)
        .toBeGreaterThan(1);
      const breathing = await pulseSamples(page);
      assert(
        breathing.every((value) => value >= 0.63 && value <= 1.01),
        "bounded gentle opacity range",
      );
      await expect
        .poll(
          async () => new Set(await pulseSamples(page, "ai-sleep-brain")).size,
        )
        .toBeGreaterThan(1);
      assertBrainExpands(await brainMotionSamples(page));
      const [ringBounds, brainBounds] = await Promise.all([
        ring.boundingBox(),
        brain.locator("svg").boundingBox(),
      ]);
      assert.ok(
        Math.abs(
          ringBounds.x +
            ringBounds.width / 2 -
            (brainBounds.x + brainBounds.width / 2),
        ) < 1,
      );
      assert.ok(
        Math.abs(
          ringBounds.y +
            ringBounds.height / 2 -
            (brainBounds.y + brainBounds.height / 2),
        ) < 1,
      );
      await expect(
        pulse.locator('[data-testid^="ai-sleep-endpoint-"]'),
      ).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
      await section.screenshot({
        path: path.join(output, "loading-ring-breathing.png"),
      });
      await page.evaluate(() => window.setSyntheticAiStatus("ready"));
      await expect(ring).toHaveAttribute("aria-busy", "false");
      await expect(brain).toHaveCount(0);
      await expect(pulse).toHaveCSS("opacity", "1");
      assertStaticPulse(await pulseSamples(page));
      await expect(page.getByTestId("ai-sleep-next-time")).toContainText(
        "15:00",
      );
      await expect(page.getByTestId("ai-sleep-next-soothe")).toContainText(
        "14:35",
      );
      await assertSolidSpiralTrack(page, true);
    },
  );
  await scenario(
    "loading-respects-reduce-motion-and-live-preference-changes",
    { status: "loading", reduceMotion: true, width: 320, capture: true },
    async (page) => {
      const pulse = page.getByTestId("ai-sleep-ring-pulse");
      await expect(page.getByTestId("ai-sleep-ring")).toHaveAttribute(
        "aria-busy",
        "true",
      );
      await expect(pulse).toHaveCSS("opacity", "1");
      assertStaticPulse(await pulseSamples(page));
      await expect(page.getByTestId("ai-sleep-brain")).toBeVisible();
      assertStaticPulse(await pulseSamples(page, "ai-sleep-brain"));
      assertStaticBrain(await brainMotionSamples(page, 250));
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect
        .poll(async () => new Set(await pulseSamples(page)).size)
        .toBeGreaterThan(1);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(pulse).toHaveCSS("opacity", "1");
      assertStaticPulse(await pulseSamples(page));
      assertStaticPulse(await pulseSamples(page, "ai-sleep-brain"));
      assertStaticBrain(await brainMotionSamples(page, 250));
      await expect(page.getByTestId("ai-sleep-ring")).toHaveAttribute(
        "aria-busy",
        "true",
      );
      await expect(
        page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
      ).toHaveCount(0);
      await expect(page.getByTestId("ai-sleep-next-soothe")).toHaveCount(0);
    },
  );
  await scenario(
    "loading-brain-survives-synthetic-background-and-resumes-until-terminal-error",
    { status: "loading", reduceMotion: false },
    async (page) => {
      const ring = page.getByTestId("ai-sleep-ring");
      const brain = page.getByTestId("ai-sleep-brain");
      const pulse = page.getByTestId("ai-sleep-ring-pulse");
      await expect(brain).toBeVisible();
      await brain.evaluate((node) => (window.initialBrain = node));
      for (let cycle = 0; cycle < 2; cycle++) {
        await setSyntheticAppState(page, "background");
        await expect(pulse).toHaveCSS("opacity", "1");
        await expect(brain).toBeVisible();
        await expect(ring).toHaveAttribute("aria-busy", "true");
        assertStaticBrain(await brainMotionSamples(page, 250));
        await page.evaluate(() => window.advanceSyntheticClock());
        await setSyntheticAppState(page, "active");
        await expect(brain).toBeVisible();
        assert.equal(
          await brain.evaluate((node) => node === window.initialBrain),
          true,
          "foreground resumes animation without replacing the loading brain",
        );
        assertBrainExpands(await brainMotionSamples(page));
      }
      await page.evaluate(() => window.setSyntheticAiStatus("error"));
      await expect(brain).toHaveCount(0);
      await expect(ring).toHaveAttribute("aria-busy", "false");
      await expect(pulse).toHaveCSS("opacity", "1");
      assertStaticPulse(await pulseSamples(page));
      await setSyntheticAppState(page, "background");
      await setSyntheticAppState(page, "active");
      await expect(brain).toHaveCount(0);
      await expect(ring).toHaveAttribute("aria-busy", "false");
      await page.getByTestId("ai-sleep-help-toggle").click();
      await expect(page.getByTestId("ai-sleep-error")).toBeVisible();
      assert.equal(await page.evaluate(() => window.audit.enable), 0);
      assert.equal(await page.evaluate(() => window.audit.refresh), 0);
    },
  );
  for (const status of ["ready", "invalid_input"])
    await scenario(
      `debug-never-renders-even-when-${status}-payload-is-supplied`,
      { status, dark: true, invalidReason: "record_timestamp", capture: true },
      async (page, section) => {
        for (const id of [
          "ai-sleep-debug",
          "ai-sleep-debug-toggle",
          "ai-sleep-debug-output",
        ])
          await expect(page.getByTestId(id)).toHaveCount(0);
        await expect(section).not.toContainText('"periods"');
        await expect(section).not.toContainText("record_timestamp");
        await page.getByTestId("ai-sleep-help-toggle").click();
        await expect(page.getByTestId("ai-sleep-help")).toBeVisible();
        await expect(section).not.toContainText('"periods"');
        await expect(section).not.toContainText("record_timestamp");
        await page.getByTestId("ai-sleep-help-toggle").click();
      },
    );
  for (const [locale, dark, width, instruction] of [
    ["en", false, 390, "Tap the clock"],
    ["zh-Hans", true, 320, "轻点时间环"],
    ["zh-Hant", false, 768, "輕點時間環"],
  ]) {
    await scenario(
      `main-content-is-ring-and-collapsed-help-with-no-unsolicited-hints-${locale}`,
      { locale, dark, width, capture: true },
      async (page, section) => {
        const toggle = page.getByTestId("ai-sleep-help-toggle");
        await expect(toggle).toHaveAccessibleName(
          /Help|How to use|使用说明|使用說明/,
        );
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
        await expect(
          section.getByText(instruction, { exact: false }),
        ).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-safety")).toHaveCount(0);
        await expect(section).not.toContainText(
          /AI generated at|AI生成于|AI產生於/,
        );
        const revoke = section.getByRole("button", {
          name: /Turn off AI|关闭AI|關閉AI/,
        });
        await expect(revoke).toBeVisible();
        const actionBounds = await revoke.boundingBox();
        assert.ok(actionBounds.height >= 44);
        assert.ok(
          actionBounds.y + actionBounds.height <=
            (await toggle.boundingBox()).y,
        );
        assert.ok((await toggle.boundingBox()).height >= 44);
        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await expect(page.getByTestId("ai-sleep-help")).toContainText(
          instruction,
        );
        assert.equal(
          (await revoke.boundingBox()).y,
          actionBounds.y,
          "expanding help does not move action",
        );
        await expect(
          page
            .getByTestId("ai-sleep-help")
            .getByRole("button", { name: /Turn off AI|关闭AI|關閉AI/ }),
        ).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-help")).toContainText(
          /do not wake|不要为匹配|不要為配合/i,
        );
        await toggle.click();
        await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-overlap-toggle")).toHaveCount(
          0,
        );
      },
    );
    await scenario(
      `ongoing-endpoint-and-selected-range-say-now-${locale}`,
      { locale, dark, width, hour: 8, overlap: true, ongoing: true },
      async (page) => {
        const nowText =
          locale === "en" ? "Now" : locale === "zh-Hans" ? "现在" : "現在";
        await expect(
          page.getByTestId("ai-sleep-endpoint-actual-0-end"),
        ).toHaveText(nowText);
        await selectPeriod(page, "23:50");
        await expect(page.getByTestId("ai-sleep-selected-range")).toContainText(
          nowText,
        );
        await expect(
          page.getByTestId("ai-sleep-selected-range"),
        ).not.toContainText(/至今|So far/);
      },
    );
    await scenario(
      `overlap-interpretation-stays-ai-labelled-and-raw-recorded-span-remains-${locale}`,
      {
        locale,
        dark,
        width,
        capture: true,
        hour: 8,
        overlap: true,
      },
      async (page) => {
        await expect(page.getByTestId("ai-sleep-overlap-toggle")).toHaveCount(
          0,
        );
        await expect(page.getByTestId("ai-sleep-overlap-details")).toHaveCount(
          0,
        );
        await expect(page.getByTestId("ai-sleep-invalid_input")).toHaveCount(0);
        const recorded = page.getByTestId("ai-sleep-arc-actual-0");
        const predicted = page.getByTestId("ai-sleep-arc-predicted-0");
        await expect(recorded).toHaveCount(1);
        assert.equal(await recorded.getAttribute("stroke-dasharray"), null);
        await expect(predicted).toHaveCount(1);
        assert.equal(await predicted.getAttribute("stroke-dasharray"), null);
        await assertSolidSpiralTrack(page, dark);
        const visiblePath = await predicted.getAttribute("d");
        assertSpiralEndpoint(
          pathPoints(visiblePath)[0],
          2 / 24,
          "recorded00–02 keeps precedence; visible AI fragment begins02:00",
          (await page.getByTestId("ai-sleep-ring").boundingBox()).width < 300
            ? 101
            : 118,
        );
        await selectPeriod(page, "23:50");
        const selected = page.getByTestId("ai-sleep-selected-range");
        await expect(selected).toContainText("02:00");
        await expect(selected).toContainText(
          locale === "en"
            ? "Recorded sleep"
            : locale === "zh-Hans"
              ? "已记录睡眠"
              : "已記錄睡眠",
        );
        await selectPeriod(page, "23:55");
        await expect(selected).toContainText("02:05");
        await expect(selected).toContainText(
          locale === "en"
            ? "AI predicted sleep"
            : locale === "zh-Hans"
              ? "AI预计睡眠"
              : "AI預計睡眠",
        );
        if (locale === "en")
          await expect(selected).toContainText("11 October 2026");
        await expect(page.getByTestId("ai-sleep-debug")).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-next-soothe")).toHaveCount(0);
        await expect(
          page.locator('[data-testid^="ai-sleep-arc-soothe-"]'),
        ).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
      },
    );
  }
  for (const locale of ["en", "zh-Hans"]) {
    await scenario(
      `offline-ai-controls-recover-${locale}`,
      {
        locale,
        dark: locale === "zh-Hans",
        status: "reconnecting",
        reconnect: true,
        capture: true,
        width: 320,
      },
      async (page) => {
        const off = page.getByRole("button", {
          name: locale === "en" ? "Turn off AI" : "关闭AI",
          exact: true,
        });
        const reconnect = page.getByRole("button", {
          name: locale === "en" ? "Reconnect AI" : "恢复AI连接",
          exact: true,
        });
        await expect(off).toBeVisible();
        await expect(off).toBeEnabled();
        await expect(reconnect).toBeVisible();
        await expect(
          page.locator('[data-testid^="ai-sleep-arc-predicted-"]'),
        ).toHaveCount(0);
        await expect(page.getByTestId("ai-sleep-help")).toHaveCount(0);
        await reconnect.click();
        await expect(reconnect).toBeDisabled();
        await expect(off).toBeEnabled();
        assert.equal(await page.evaluate(() => window.audit.reconnect), 1);
        assert.equal(await page.evaluate(() => window.audit.enable), 0);
        await page.evaluate(() => window.finishReconnect());
        await expect(reconnect).toHaveCount(0);
        await expect(off).toBeEnabled();
        await expect(
          page.locator('[data-testid^="ai-sleep-arc-predicted-"]').first(),
        ).toBeVisible();
        await off.click();
        assert.equal(await page.evaluate(() => window.audit.revoke), 1);
        await expect(
          page.getByRole("button", {
            name: locale === "en" ? "Enable AI" : "启用AI",
            exact: true,
          }),
        ).toBeVisible();
      },
    );
  }
  console.log(
    JSON.stringify(
      { passed: completed.length, tests: completed, screenshots: output },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
