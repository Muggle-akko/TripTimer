import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/weather.ts", import.meta.url), "utf8");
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
  { filename: "weather.js" }
);

const { resolveWeatherLayer } = moduleContext.exports;

assert.equal(resolveWeatherLayer(0, 0, 18), "clear");
assert.equal(resolveWeatherLayer(3, 0, 18), "cloud");
assert.equal(resolveWeatherLayer(45, 0, 18), "fog");
assert.equal(resolveWeatherLayer(61, 0, 18), "rain");
assert.equal(resolveWeatherLayer(71, 0, -2), "snow");
assert.equal(resolveWeatherLayer(undefined, 0.4, 12), "rain");
assert.equal(resolveWeatherLayer(undefined, 0.4, 0), "snow");
assert.equal(resolveWeatherLayer(80, 0, 0), "snow");

console.log("weather smoke tests passed");
