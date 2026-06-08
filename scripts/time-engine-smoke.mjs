import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/time.ts", import.meta.url), "utf8");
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
    crypto: { randomUUID: () => "test-id" },
  },
  { filename: "time.js" }
);

const { createSnapshot, isOvernightService, parseTime } = moduleContext.exports;

const overnightPreset = {
  id: "night-service",
  lineId: "creation",
  name: "N230 夜行专列",
  description: "Cross-midnight smoke test",
  startsAt: "22:00",
  endsAt: "02:00",
  breaks: [{ id: "pause", label: "夜间停靠", startsAt: "23:30", endsAt: "00:15" }],
  checkpoints: [{ id: "review", label: "复盘", at: "01:15", enabled: true }],
  reminders: [
    { kind: "water", label: "喝水", everyMinutes: 50, enabled: true },
    { kind: "stand", label: "站立", everyMinutes: 80, enabled: true },
  ],
  visual: {
    accent: "#267c8d",
    vehicle: "train",
    mode: "rail",
    weather: "off",
    scenery: "off",
    motion: "quiet",
    compactWidth: 420,
  },
};

function at(hour, minute) {
  return new Date(2026, 0, 2, hour, minute, 0);
}

function atSecond(hour, minute, second) {
  return new Date(2026, 0, 2, hour, minute, second);
}

const beforeDeparture = createSnapshot(overnightPreset, at(21, 30));
assert.equal(isOvernightService(overnightPreset), true);
assert.equal(beforeDeparture.state, "upcoming");
assert.equal(beforeDeparture.vehiclePosition, 0);

const resting = createSnapshot(overnightPreset, at(23, 45));
assert.equal(resting.state, "resting");
assert.equal(resting.activeBreak?.label, "夜间停靠");
assert.equal(Math.round(resting.vehiclePosition * 1000), 375);

const afterMidnight = createSnapshot(overnightPreset, at(0, 30));
assert.equal(afterMidnight.state, "active");
assert.equal(afterMidnight.elapsedActiveMinutes, 105);
assert.equal(afterMidnight.remainingActiveMinutes, 90);
assert.equal(afterMidnight.nextReminder?.label, "喝水");
assert.equal(afterMidnight.nextReminder?.dueAtLabel, "0m");
assert.equal(Math.round(afterMidnight.vehiclePosition * 1000), 625);

const checkpoint = afterMidnight.events.find((event) => event.id === "review-1515");
assert.equal(checkpoint?.label, "复盘");
assert.equal(checkpoint?.type, "node");
assert.equal(Math.round((checkpoint?.position ?? 0) * 1000), 813);

const afterArrival = createSnapshot(overnightPreset, at(2, 0));
assert.equal(afterArrival.state, "complete");
assert.equal(afterArrival.vehiclePosition, 1);

const customReminderPreset = {
  ...overnightPreset,
  id: "custom-reminder-service",
  startsAt: "09:00",
  endsAt: "10:40",
  breaks: [],
  reminders: [
    { id: "stretch", kind: "custom", label: "伸展", everyMinutes: 25, enabled: true },
  ],
};
const customReminderSnapshot = createSnapshot(customReminderPreset, at(9, 10));
assert.equal(customReminderSnapshot.nextReminder?.id, "stretch-565");
assert.equal(customReminderSnapshot.nextReminder?.label, "伸展");
assert.equal(customReminderSnapshot.nextReminder?.dueAtLabel, "15m");

const customReminderEvent = customReminderSnapshot.events.find((event) => event.id === "stretch-565");
assert.equal(customReminderEvent?.type, "node");
assert.equal(customReminderEvent?.phase, "entering");
assert.equal(Math.round((customReminderEvent?.position ?? 0) * 1000), 250);
assert.equal(customReminderSnapshot.events.filter((event) => event.id.startsWith("stretch-")).length, 1);

const recurringMarkerPreset = {
  ...overnightPreset,
  id: "recurring-marker-service",
  startsAt: "13:00",
  endsAt: "16:00",
  breaks: [],
  checkpoints: [],
  reminders: [],
  nodes: [
    {
      id: "water",
      label: "喝水",
      enabled: true,
      mode: "recurring",
      startsAt: "14:00",
      endsAt: "15:30",
      everyMinutes: 30,
      notify: true,
      tone: "mint",
    },
  ],
};
const beforeRecurringMarker = createSnapshot(recurringMarkerPreset, at(13, 30));
assert.equal(beforeRecurringMarker.events.find((event) => event.id === "water-840")?.phase, "entering");
assert.equal(beforeRecurringMarker.events.filter((event) => event.id.startsWith("water-")).length, 1);

const afterRecurringMarker = createSnapshot(recurringMarkerPreset, at(14, 10));
assert.equal(afterRecurringMarker.events.find((event) => event.id === "water-870")?.phase, "entering");
assert.equal(afterRecurringMarker.events.some((event) => event.id === "water-840"), false);

const fadingRecurringMarker = createSnapshot(recurringMarkerPreset, atSecond(14, 0, 3));
assert.equal(fadingRecurringMarker.events.find((event) => event.id === "water-840")?.phase, "leaving");
assert.equal(fadingRecurringMarker.events.find((event) => event.id === "water-870")?.phase, "entering");

const maxDurationPreset = {
  ...overnightPreset,
  id: "max-duration-service",
  startsAt: "15:00",
  endsAt: "15:00",
  breaks: [],
  nodes: [],
  checkpoints: [],
  reminders: [],
};
const maxDurationSnapshot = createSnapshot(maxDurationPreset, at(14, 58));
assert.equal(maxDurationSnapshot.totalActiveMinutes, 1439);
assert.equal(maxDurationSnapshot.state, "active");

const invalidTimePreset = {
  ...overnightPreset,
  id: "invalid-time-service",
  startsAt: "",
  endsAt: "",
  breaks: [{ id: "bad-break", label: "坏停靠", startsAt: "", endsAt: "" }],
  checkpoints: [{ id: "bad-check", label: "坏标记", at: "", enabled: true }],
  reminders: [],
  nodes: [
    {
      id: "bad-node",
      label: "坏节点",
      enabled: true,
      mode: "recurring",
      startsAt: "",
      endsAt: "",
      everyMinutes: 30,
      notify: true,
      tone: "mint",
    },
  ],
};
const invalidTimeSnapshot = createSnapshot(invalidTimePreset, at(9, 15));
assert.equal(parseTime(""), 0);
assert.equal(isOvernightService(invalidTimePreset), false);
assert.equal(invalidTimeSnapshot.startMinute, 540);
assert.equal(invalidTimeSnapshot.endMinute, 630);
assert.equal(invalidTimeSnapshot.state, "active");
assert.equal(invalidTimeSnapshot.events.some((event) => event.id === "bad-break"), false);
assert.equal(invalidTimeSnapshot.events.some((event) => event.id === "bad-check"), false);
assert.equal(invalidTimeSnapshot.nextReminder?.label, "坏节点");
assert.equal(invalidTimeSnapshot.nextReminder?.dueAtLabel, "15m");
assert.equal(Number.isFinite(invalidTimeSnapshot.effectiveProgress), true);
assert.equal(Number.isFinite(invalidTimeSnapshot.vehiclePosition), true);

console.log("time engine smoke tests passed");
