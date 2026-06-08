import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/storageKeys.ts", import.meta.url), "utf8");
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
    URLSearchParams,
  },
  { filename: "storageKeys.js" }
);

const { resolveStorageKey, usesQaStorageSearch } = moduleContext.exports;

assert.equal(resolveStorageKey("time-journey.presets.v1", ""), "time-journey.presets.v1");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?qa=1"), "time-journey.presets.v1.qa");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?qa=true"), "time-journey.presets.v1.qa");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?qa=v59"), "time-journey.presets.v1.qa.v59");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?qa=V 59!"), "time-journey.presets.v1.qa.V-59");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?qaStorage=1"), "time-journey.presets.v1.qa");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?storage=qa"), "time-journey.presets.v1.qa");
assert.equal(resolveStorageKey("time-journey.presets.v1", "?storage=prod"), "time-journey.presets.v1");
assert.equal(usesQaStorageSearch("?qa=false"), true);
assert.equal(usesQaStorageSearch("?qaStorage=0"), false);

console.log("storage key smoke tests passed");
