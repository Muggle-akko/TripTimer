import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/journeyCopy.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    verbatimModuleSyntax: false,
  },
});

const moduleContext = { exports: {} };
vm.runInNewContext(
  outputText,
  {
    module: moduleContext,
    exports: moduleContext.exports,
  },
  { filename: "journeyCopy.js" }
);

const {
  formatActiveBreakText,
  formatNextBreakText,
  formatStopLabel,
} = moduleContext.exports;

assert.equal(formatStopLabel("午休"), "午休");
assert.equal(formatStopLabel(" "), "停靠站");
assert.equal(formatActiveBreakText({ label: "午休", endsAt: "13:00" }), "午休 停靠至 13:00");
assert.equal(formatActiveBreakText({ label: " ", endsAt: "13:00" }), "停靠站 停靠至 13:00");
assert.equal(formatActiveBreakText({ label: " ", endsAt: " " }), "停靠站 停靠中");
assert.equal(formatNextBreakText({ label: "补给", startsAt: "15:30" }), "下一站 补给 15:30");
assert.equal(formatNextBreakText({ label: " ", startsAt: "15:30" }), "下一站 停靠站 15:30");
assert.equal(formatNextBreakText({ label: " ", startsAt: " " }), "下一站 停靠站");

console.log("journey copy smoke tests passed");
