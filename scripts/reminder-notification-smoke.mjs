import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/reminderNotifications.ts", import.meta.url), "utf8");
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
  { filename: "reminderNotifications.js" }
);

const {
  collectPendingDueReminders,
  formatNextReminderText,
  formatReminderLabelList,
  formatReminderNotificationBody,
  formatReminderNotificationTitle,
  formatReminderNoticeText,
  formatReminderToastText,
  localDateKey,
  reminderNotificationKey,
} = moduleContext.exports;

const date = new Date(2026, 5, 8, 9, 0, 1);
const sentKeys = new Map();
const reminders = [
  { id: "water-540", label: "喝水", dueAtMinute: 540, dueAtLabel: "0m", tone: "mint" },
  { id: "stand-540", label: "站立", dueAtMinute: 540, dueAtLabel: "0m", tone: "sky" },
  { id: "eye-540", label: "护眼", dueAtMinute: 540, dueAtLabel: "0m", tone: "amber" },
];

assert.equal(localDateKey(date), "2026-06-08");
assert.equal(
  reminderNotificationKey({ date, presetId: "workday", reminder: reminders[0] }),
  "2026-06-08-workday-water-540"
);

const firstBatch = collectPendingDueReminders({
  date,
  presetId: "workday",
  reminders,
  sentKeys,
});

assert.equal(JSON.stringify(firstBatch.map((reminder) => reminder.label)), JSON.stringify(["喝水", "站立", "护眼"]));
assert.equal(formatReminderLabelList(firstBatch), "喝水、站立、护眼");
assert.equal(formatReminderNoticeText(firstBatch), "喝水、站立、护眼时间");
assert.equal(formatNextReminderText({ ...firstBatch[0], dueAtLabel: "15m" }), "喝水 15m");
assert.equal(
  formatNextReminderText({ id: "blank-next", label: " ", dueAtMinute: 560, dueAtLabel: "20m", tone: "mint" }),
  "提醒 20m"
);
assert.equal(
  formatNextReminderText({ id: "blank-due-label", label: " ", dueAtMinute: 560, dueAtLabel: " ", tone: "mint" }),
  "提醒"
);
assert.equal(
  formatReminderToastText({ reminders: firstBatch, trainCode: "G901次" }),
  "G901次 · 喝水、站立、护眼时间"
);
assert.equal(formatReminderNotificationTitle("G901次"), "Time Journey · G901次");
assert.equal(
  formatReminderNotificationBody({ reminders: firstBatch, serviceName: "工作日号" }),
  "工作日号 · 喝水、站立、护眼时间"
);
assert.equal(formatReminderToastText({ reminders: [], trainCode: " " }), "班次 · 提醒时间");
assert.equal(formatReminderNotificationTitle(" "), "Time Journey · 班次");
assert.equal(
  formatReminderNotificationBody({ reminders: [], serviceName: " " }),
  "当前班次 · 提醒时间"
);
assert.equal(
  formatReminderLabelList([
    { id: "blank-540", label: " ", dueAtMinute: 540, dueAtLabel: "0m", tone: "mint" },
    { id: "stand-540", label: "站立", dueAtMinute: 540, dueAtLabel: "0m", tone: "sky" },
  ]),
  "提醒、站立"
);
assert.equal(
  formatReminderLabelList([
    { id: "blank-540", label: " ", dueAtMinute: 540, dueAtLabel: "0m", tone: "mint" },
  ]),
  "提醒"
);
assert.equal(
  formatReminderLabelList([
    { id: "water-540", label: "喝水", dueAtMinute: 540, dueAtLabel: "0m", tone: "mint" },
    { id: "water-copy-540", label: " 喝水 ", dueAtMinute: 540, dueAtLabel: "0m", tone: "sky" },
    { id: "stand-540", label: "站立", dueAtMinute: 540, dueAtLabel: "0m", tone: "amber" },
  ]),
  "喝水、站立"
);
assert.equal(
  formatReminderNoticeText([
    { id: "blank-540", label: " ", dueAtMinute: 540, dueAtLabel: "0m", tone: "mint" },
    { id: "blank-copy-540", label: "", dueAtMinute: 540, dueAtLabel: "0m", tone: "sky" },
  ]),
  "提醒时间"
);
assert.equal(formatReminderLabelList([]), "提醒");
assert.equal(formatReminderNoticeText([]), "提醒时间");
assert.equal(sentKeys.size, 3);

const repeatedBatch = collectPendingDueReminders({
  date: new Date(2026, 5, 8, 9, 0, 3),
  presetId: "workday",
  reminders,
  sentKeys,
});

assert.equal(JSON.stringify(repeatedBatch), JSON.stringify([]));

const nextDayBatch = collectPendingDueReminders({
  date: new Date(2026, 5, 9, 9, 0, 1),
  presetId: "workday",
  reminders,
  sentKeys,
});

assert.equal(JSON.stringify(nextDayBatch.map((reminder) => reminder.label)), JSON.stringify(["喝水", "站立", "护眼"]));

console.log("reminder notification smoke tests passed");
