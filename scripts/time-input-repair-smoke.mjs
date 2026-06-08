import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/timeInputRepair.ts", import.meta.url), "utf8");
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
  { filename: "timeInputRepair.js" }
);

const {
  clampTimeToService,
  defaultServiceStart,
  isClockString,
  normalizeServiceEnd,
  repairBreakTimes,
  repairNodeTimeDraft,
  repairServiceTimes,
  serviceDurationMinutes,
} = moduleContext.exports;

function assertJsonEqual(actual, expected) {
  assert.equal(JSON.stringify(actual), JSON.stringify(expected));
}

assert.equal(defaultServiceStart, "09:00");
assert.equal(isClockString("09:00"), true);
assert.equal(isClockString("24:00"), false);
assert.equal(isClockString(""), false);

assert.equal(normalizeServiceEnd("09:00", ""), "10:30");
assert.equal(normalizeServiceEnd("", ""), "10:30");
assert.equal(normalizeServiceEnd("15:00", "15:00"), "14:59");
assert.equal(serviceDurationMinutes({ startsAt: "15:00", endsAt: "15:00" }), 1439);

assertJsonEqual(repairServiceTimes({ startsAt: "", endsAt: "" }), {
  startsAt: "09:00",
  endsAt: "10:30",
});
assertJsonEqual(repairBreakTimes({ startsAt: "", endsAt: "" }, { startsAt: "09:00", endsAt: "18:00" }), {
  startsAt: "09:00",
  endsAt: "09:15",
});
assertJsonEqual(repairBreakTimes({ startsAt: "11:00", endsAt: "11:00" }, { startsAt: "09:00", endsAt: "18:00" }), {
  startsAt: "11:00",
  endsAt: "11:15",
});

const dayService = { startsAt: "09:00", endsAt: "18:00" };
assert.equal(clampTimeToService("20:00", dayService), "18:00");
assert.equal(clampTimeToService("", dayService), "09:00");
assert.equal(repairNodeTimeDraft({ currentValue: "", fallbackValue: "", preset: dayService, value: "" }), "09:00");
assert.equal(
  repairNodeTimeDraft({ currentValue: "09:00", fallbackValue: "18:00", preset: dayService, value: "20:00" }),
  "18:00"
);

const overnightService = { startsAt: "22:00", endsAt: "02:00" };
assert.equal(clampTimeToService("01:00", overnightService), "01:00");
assert.equal(clampTimeToService("03:00", overnightService), "02:00");
assert.equal(clampTimeToService("21:00", overnightService), "02:00");

console.log("time input repair smoke tests passed");
