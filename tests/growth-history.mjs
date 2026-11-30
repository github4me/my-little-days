import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

// Execute the actual screen's selectors, formatter and row callbacks, without
// loading account/native modules or replacing the production filtering logic.
const source = ts.createSourceFile(
  "App.tsx",
  fs.readFileSync("App.tsx", "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
const app = source.statements.find(
  (node) => ts.isFunctionDeclaration(node) && node.name?.text === "BabyApp",
);
const selectors = [
  "entries",
  "growthEntries",
  "recentGrowthEntries",
  "olderGrowthEntries",
];
const statements = selectors
  .map((name) => {
    const statement = app.body.statements.find(
      (node) =>
        ts.isVariableStatement(node) &&
        node.declarationList.declarations.some(
          (declaration) => declaration.name.getText(source) === name,
        ),
    );
    assert.ok(statement, `Missing screen selector ${name}`);
    return statement.getText(source);
  })
  .join("\n");
const detail = source.statements.find(
  (node) => ts.isFunctionDeclaration(node) && node.name?.text === "detail",
);
const row = app.body.statements.find(
  (node) => ts.isFunctionDeclaration(node) && node.name?.text === "entryRow",
);
const code = ts.transpileModule(
  `${detail.getText(source)}\n${row.getText(source)}\n${statements}\nresult = { growthEntries, recentGrowthEntries, olderGrowthEntries, detail, entryRow };`,
  {
    compilerOptions: { target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
  },
).outputText;
const measurement = (id, start, values) => ({
  id,
  type: "growth",
  start,
  note: "",
  ...values,
});
const mixed = [
  measurement("weight", "2026-11-09T11:24:00+11:00", { weight: 7.29 }),
  measurement("head", "2026-11-09T11:31:00+11:00", { head: 42 }),
  measurement("length", "2026-11-09T11:30:00+11:00", { length: 67.5 }),
  measurement("combined", "2026-11-08T08:00:00Z", {
    weight: 7.1,
    length: 66,
    head: 41,
  }),
  { id: "feed", type: "feed", start: "2026-11-10T09:00:00Z", amount: 100 },
];
function fixture(entries, metric) {
  const edits = [],
    deletes = [];
  const context = {
    state: { entries },
    metric,
    result: null,
    now: Date.now(),
    React: {
      createElement: (type, props, ...children) => ({
        type,
        props: { ...props, children },
      }),
    },
    View: "View",
    T: "T",
    CareIcon: "CareIcon",
    RecordActionButton: "RecordActionButton",
    c: {},
    largeType: false,
    kinds: { growth: { label: "测量", icon: "↗" } },
    family: { sharedMode: false },
    beginEditor: (e) => edits.push(e),
    beginDelete: (e) => deletes.push(e),
    formatNumber: String,
    t: (value, args) =>
      value.replace(/\{(\w+)\}/g, (_, key) => args?.[key] ?? ""),
    localDay: (d) => d.toISOString().slice(0, 10),
    time: String,
    formatDate: String,
    formatTime: String,
  };
  vm.runInNewContext(code, context);
  return { ...context.result, edits, deletes };
}
for (const [metric, expected, value] of [
  ["weight", ["weight", "combined"], "7.1 kg"],
  ["length", ["length", "combined"], "身长 66 cm"],
  ["head", ["head", "combined"], "头围 41 cm"],
]) {
  test(`growth history ${metric} filters records and combined values`, () => {
    const f = fixture(mixed, metric);
    assert.deepEqual(
      Array.from(f.growthEntries, (e) => e.id),
      expected,
    );
    assert.equal(f.detail(mixed[3], 0, metric), value);
    assert.equal(
      f.growthEntries[1],
      mixed[3],
      "Filtering must retain the complete original record",
    );
  });
}
test("growth history all preserves every measurement in newest-first time order", () => {
  const input = [
    ...mixed,
    measurement("offset", "2026-11-09T01:00:00Z", { weight: 7.3 }),
  ];
  const before = structuredClone(input);
  const f = fixture(input, "all");
  assert.deepEqual(
    Array.from(f.growthEntries, (e) => e.id),
    ["offset", "head", "length", "weight", "combined"],
  );
  assert.equal(
    f.detail(mixed[3], 0, "all"),
    "7.1 kg · 身长 66 cm · 头围 41 cm",
  );
  assert.deepEqual(input, before, "Sorting must not mutate stored entries");
});
test("growth history filters before splitting recent and older records", () => {
  const input = [
    ...mixed,
    ...Array.from({ length: 6 }, (_, i) =>
      measurement(`older-${i}`, `2026-11-0${7 - i}T08:00:00Z`, {
        weight: 7 - i / 10,
      }),
    ),
  ];
  const f = fixture(input, "weight");
  assert.deepEqual(
    Array.from(f.recentGrowthEntries, (e) => e.id),
    ["weight", "combined", "older-0", "older-1", "older-2"],
  );
  assert.deepEqual(
    Array.from(f.olderGrowthEntries, (e) => e.id),
    ["older-3", "older-4", "older-5"],
  );
  const absent = fixture([mixed[0]], "head");
  assert.equal(absent.growthEntries.length, 0);
  assert.equal(absent.olderGrowthEntries.length, 0);
});
test("growth history row filters displayed values but edits and deletes the complete record", () => {
  const entry = mixed[3];
  const f = fixture(mixed, "weight");
  const nodes = [];
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    nodes.push(node);
    walk(node.props.children);
  }
  walk(f.entryRow(entry));
  assert.deepEqual(
    Array.from(
      nodes.find((n) => n.props.testID === "growth-history-detail").props
        .children,
    ),
    ["7.1 kg"],
  );
  for (const action of ["edit", "delete"]) {
    const control = nodes.find((n) => n.props.action === action);
    assert.equal(control.props.disabled, false);
    control.props.onPress();
  }
  assert.equal(f.edits[0], entry);
  assert.equal(f.deletes[0], entry);
  assert.equal(f.edits[0].head, 41);
  assert.equal(f.edits[0].length, 66);
});
