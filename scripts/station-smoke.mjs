import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function loadModule(file, dependencies = {}) {
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const module = { exports: {} };
  vm.runInNewContext(
    outputText,
    {
      module,
      exports: module.exports,
      require: (name) => {
        if (!dependencies[name])
          throw new Error("Unexpected dependency: " + name);
        return dependencies[name];
      },
    },
    { filename: file },
  );
  return module.exports;
}

const time = loadModule("../src/lib/time.ts");
const station = loadModule("../src/lib/station.ts", { "./time": time });
const notifications = loadModule("../src/lib/reminderNotifications.ts");
const { defaultPresets } = loadModule("../src/data/defaultPresets.ts");
const { createSnapshot } = time;
const {
  journeyCountdown,
  nextJourneyStop,
  formatStationTime,
  sortStationServices,
} = station;
const { collectServiceReminderBatches } = notifications;
const workday = defaultPresets.find((preset) => preset.id === "workday");
const at = (hours, minutes, seconds = 0) =>
  new Date(2026, 8, 10, hours, minutes, seconds);

// The main countdown includes lunch; the effective work metric does not.
const morning = createSnapshot(workday, at(10, 0, 30));
assert.equal(journeyCountdown(morning).totalSeconds, 7 * 3600 + 59 * 60 + 30);
assert.equal(journeyCountdown(morning).hours, "07");
assert.equal(journeyCountdown(morning).minutes, "59");
assert.equal(journeyCountdown(morning).seconds, "30");
assert.equal(
  journeyCountdown(morning).totalSeconds - morning.remainingActiveMinutes * 60,
  2 * 3600,
);

const lunch = createSnapshot(workday, at(11, 30));
const laterLunch = createSnapshot(workday, at(12, 15));
assert.equal(lunch.state, "resting");
assert.equal(lunch.vehiclePosition, laterLunch.vehiclePosition);
assert.equal(lunch.effectiveProgress, laterLunch.effectiveProgress);
assert.equal(
  journeyCountdown(lunch).totalSeconds -
    journeyCountdown(laterLunch).totalSeconds,
  45 * 60,
);

const waiting = createSnapshot(workday, at(8, 30));
assert.equal(waiting.state, "upcoming");
assert.equal(journeyCountdown(waiting).totalSeconds, 30 * 60);
assert.equal(nextJourneyStop(waiting).kind, "departure");
assert.equal(nextJourneyStop(waiting).minute, 9 * 60);

const arrived = createSnapshot(workday, at(18, 0));
assert.equal(arrived.state, "complete");
assert.equal(journeyCountdown(arrived).totalSeconds, 0);
assert.equal(
  formatStationTime(nextJourneyStop(arrived).minute, arrived.nowMinute),
  "明日 09:00",
);

// Night services retain the correct day on either side of midnight.
const night = {
  ...defaultPresets.find((preset) => preset.id === "night-run"),
  nodes: [],
};
const beforeMidnight = createSnapshot(night, at(23, 45));
const afterMidnight = createSnapshot(night, at(0, 10));
assert.equal(journeyCountdown(beforeMidnight).totalSeconds, 2 * 3600 + 15 * 60);
assert.equal(journeyCountdown(afterMidnight).totalSeconds, 1 * 3600 + 50 * 60);
assert.equal(nextJourneyStop(beforeMidnight).kind, "resume");
assert.equal(
  formatStationTime(
    nextJourneyStop(beforeMidnight).minute,
    beforeMidnight.nowMinute,
  ),
  "明日 00:15",
);
assert.equal(
  formatStationTime(
    nextJourneyStop(afterMidnight).minute,
    afterMidnight.nowMinute,
  ),
  "00:15",
);

// Next-stop ordering compares breaks, enabled reminders and arrival on one timeline.
const noReminders = { ...workday, nodes: [] };
assert.equal(
  nextJourneyStop(createSnapshot(noReminders, at(10, 59))).kind,
  "break",
);
assert.equal(
  nextJourneyStop(createSnapshot(noReminders, at(11, 30))).kind,
  "resume",
);
assert.equal(
  nextJourneyStop(createSnapshot(noReminders, at(14, 0))).kind,
  "arrival",
);
const custom = {
  ...noReminders,
  nodes: [
    {
      id: "water",
      label: "喝水",
      enabled: true,
      notify: true,
      mode: "single",
      startsAt: "10:30",
      tone: "mint",
    },
  ],
};
assert.equal(
  nextJourneyStop(createSnapshot(custom, at(10, 15))).kind,
  "reminder",
);
assert.equal(
  nextJourneyStop(
    createSnapshot(
      { ...custom, nodes: [{ ...custom.nodes[0], enabled: false }] },
      at(10, 15),
    ),
  ).kind,
  "break",
);

// Changing the viewed service cannot restart another timetable.
const services = defaultPresets.map((preset) => ({
  preset,
  snapshot: createSnapshot(preset, at(10, 30)),
}));
const originalOrder = services.map((item) => item.preset.id).join(",");
const sorted = sortStationServices(services);
assert.equal(
  sorted.filter((item) => item.snapshot.state === "active").length,
  2,
);
assert.equal(sorted[0].preset.id, "workday");
assert.equal(sorted[1].preset.id, "deep-focus");
assert.equal(services.map((item) => item.preset.id).join(","), originalOrder);
assert.equal(
  createSnapshot(workday, at(10, 30)).vehiclePosition,
  services[0].snapshot.vehiclePosition,
);

// Simultaneous services both notify, once per service, even when neither is selected.
const duePreset = {
  ...custom,
  nodes: [{ ...custom.nodes[0], startsAt: "10:30" }],
};
const parallelPresets = [duePreset, { ...duePreset, id: "parallel-service" }];
const sentKeys = new Map();
const notificationServices = parallelPresets.map((preset) => ({
  preset,
  snapshot: createSnapshot(preset, at(10, 30, 1)),
}));
const first = collectServiceReminderBatches({
  date: at(10, 30, 1),
  services: notificationServices,
  sentKeys,
});
assert.equal(first.length, 2);
assert.equal(
  first.map((item) => item.presetId).join(","),
  workday.id + ",parallel-service",
);
assert.equal(
  first.every((item) => item.reminders.length === 1),
  true,
);
assert.equal(
  collectServiceReminderBatches({
    date: at(10, 30, 2),
    services: notificationServices,
    sentKeys,
  }).length,
  0,
);
const inactive = notificationServices.map((item, index) => ({
  ...item,
  snapshot: { ...item.snapshot, state: index ? "complete" : "upcoming" },
}));
assert.equal(
  collectServiceReminderBatches({
    date: at(10, 30, 1),
    services: inactive,
    sentKeys: new Map(),
  }).length,
  0,
);

// A break notification is optional and independent of the train stopping.
const withLunchNotice = {
  ...noReminders,
  breaks: workday.breaks.map((stop) => ({ ...stop, notify: true })),
};
assert.equal(createSnapshot(noReminders, at(11, 0)).dueReminders.length, 0);
const lunchStart = createSnapshot(withLunchNotice, at(11, 0, 1));
assert.equal(lunchStart.dueReminders[0].label, "午休站");
assert.equal(createSnapshot(withLunchNotice, at(11, 5)).dueReminders.length, 0);
assert.equal(createSnapshot(withLunchNotice, at(13, 0)).state, "active");
assert.equal(
  nextJourneyStop(createSnapshot(workday, at(17, 59))).kind,
  "arrival",
);

const { buildTrainMessages, groupLedEvents } = loadModule(
  "../src/lib/trainDisplay.ts",
  {
    "./time": time,
    "./station": station,
  },
);
const pins = createSnapshot(workday, at(10, 40)).events;
assert.equal(pins.filter((pin) => pin.label === "喝水").length, 1);
const narrowGroups = groupLedEvents(pins, 240);
assert.equal(narrowGroups.flatMap((group) => group.events).length, pins.length);
assert.ok(narrowGroups.some((group) => group.events.length > 1));
assert.equal(buildTrainMessages(workday, lunch)[0].id, "reminder"); // 11:30 喝水
assert.equal(buildTrainMessages(workday, laterLunch)[0].id, "resting");
assert.equal(
  buildTrainMessages(workday, createSnapshot(workday, at(11, 39, 40)))[0].id,
  "reminder",
);
assert.equal(buildTrainMessages(workday, arrived)[0].id, "arrived");

console.log(
  "station smoke tests passed: countdown, lunch, overnight, next stop, parallel services and reminders",
);
