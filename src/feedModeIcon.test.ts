import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import type { Entry } from "./domain";

type IconNode = {
  props: { children: IconNode[]; d?: string; fill?: string };
};

// Render the production SVG component at the native boundary. This checks the
// actual path fills without loading React Native in Node or changing feed data.
const module = {
  exports: {} as {
    FeedModeIcon: (props: {
      kind: NonNullable<Entry["feedKind"]>;
      color: string;
    }) => IconNode;
  },
};
vm.runInNewContext(
  ts.transpileModule(fs.readFileSync("src/EntryEditor.tsx", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText,
  {
    module,
    exports: module.exports,
    require(name: string) {
      if (name === "react")
        return {
          createElement: (
            type: unknown,
            props: Record<string, unknown>,
            ...children: IconNode[]
          ) => ({ type, props: { ...props, children } }),
        };
      if (name === "react-native")
        return { StyleSheet: { create: (styles: unknown) => styles } };
      if (name === "react-native-svg")
        return { __esModule: true, default: "Svg", Path: "Path" };
      // EntryEditor dependencies are not invoked by the pure icon component.
      return {};
    },
  },
);

for (const { kind, screenLeft, screenRight } of [
  { kind: "breast-left", screenLeft: false, screenRight: true },
  { kind: "breast-right", screenLeft: true, screenRight: false },
  { kind: "breast-both", screenLeft: true, screenRight: true },
] as const) {
  test(`${kind} icon uses the mother's anatomical side in a front-facing view`, () => {
    for (const color of ["#285f50", "#ffffff"]) {
      const icon = module.exports.FeedModeIcon({ kind, color });
      const leftPath = icon.props.children.find((path) =>
        path.props.d?.startsWith("M6 12c"),
      );
      const rightPath = icon.props.children.find((path) =>
        path.props.d?.startsWith("M30 12c"),
      );
      assert.ok(leftPath, "screen-left breast path is present");
      assert.ok(rightPath, "screen-right breast path is present");
      assert.equal(leftPath.props.fill, screenLeft ? color : "none");
      assert.equal(rightPath.props.fill, screenRight ? color : "none");
    }
  });
}
