import type { JourneyPreset, JourneySnapshot, ReminderDue } from "../types";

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

export function collectServiceReminderBatches({
  date,
  services,
  sentKeys,
}: {
  date: Date;
  services: { preset: JourneyPreset; snapshot: JourneySnapshot }[];
  sentKeys: Map<string, number>;
}): { presetId: string; reminders: ReminderDue[] }[] {
  return services.flatMap(({ preset, snapshot }) => {
    if (snapshot.state !== "active" && snapshot.state !== "resting") return [];
    const reminders = collectPendingDueReminders({
      date, presetId: preset.id, reminders: snapshot.dueReminders, sentKeys,
    });
    return reminders.length ? [{ presetId: preset.id, reminders }] : [];
  });
}

export function formatReminderLabelList(reminders: ReminderDue[]): string {
  const seenLabels = new Set<string>();
  const labels: string[] = [];

  reminders.forEach((reminder) => {
    const label = reminder.label.trim() || "提醒";

    if (seenLabels.has(label)) {
      return;
    }

    seenLabels.add(label);
    labels.push(label);
  });

  return labels.length > 0 ? labels.join("、") : "提醒";
}

export function formatReminderNoticeText(reminders: ReminderDue[]): string {
  return `${formatReminderLabelList(reminders)}时间`;
}

export function formatNextReminderText(reminder: ReminderDue): string {
  const label = reminder.label.trim() || "提醒";
  const dueAtLabel = reminder.dueAtLabel.trim();

  return dueAtLabel ? `${label} ${dueAtLabel}` : label;
}

export function formatReminderNotificationTitle(trainCode: string): string {
  const safeTrainCode = trainCode.trim() || "班次";
  return `Time Journey · ${safeTrainCode}`;
}

export function formatReminderNotificationBody({
  reminders,
  serviceName,
}: {
  reminders: ReminderDue[];
  serviceName: string;
}): string {
  const safeServiceName = serviceName.trim() || "当前班次";
  return `${safeServiceName} · ${formatReminderNoticeText(reminders)}`;
}
