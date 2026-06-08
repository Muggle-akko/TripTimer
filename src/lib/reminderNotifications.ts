import type { ReminderDue } from "../types";

const notificationRetentionMs = 25 * 60 * 60 * 1000;

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function reminderNotificationKey({
  date,
  presetId,
  reminder,
}: {
  date: Date;
  presetId: string;
  reminder: ReminderDue;
}): string {
  return `${localDateKey(date)}-${presetId}-${reminder.id}`;
}

export function pruneReminderNotificationKeys(
  sentKeys: Map<string, number>,
  nowMs: number,
  retentionMs = notificationRetentionMs
) {
  sentKeys.forEach((sentAt, key) => {
    if (nowMs - sentAt > retentionMs) {
      sentKeys.delete(key);
    }
  });
}

export function collectPendingDueReminders({
  date,
  presetId,
  reminders,
  sentKeys,
}: {
  date: Date;
  presetId: string;
  reminders: ReminderDue[];
  sentKeys: Map<string, number>;
}): ReminderDue[] {
  const nowMs = date.getTime();
  const pendingReminders: ReminderDue[] = [];

  pruneReminderNotificationKeys(sentKeys, nowMs);

  reminders.forEach((reminder) => {
    const key = reminderNotificationKey({ date, presetId, reminder });

    if (sentKeys.has(key)) {
      return;
    }

    sentKeys.set(key, nowMs);
    pendingReminders.push(reminder);
  });

  return pendingReminders;
}

export function formatReminderLabelList(reminders: ReminderDue[]): string {
  const labels = reminders
    .map((reminder) => reminder.label.trim() || "提醒")
    .filter(Boolean);

  return labels.length > 0 ? labels.join("、") : "提醒";
}

export function formatReminderNoticeText(reminders: ReminderDue[]): string {
  return `${formatReminderLabelList(reminders)}时间`;
}
