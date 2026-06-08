import {
  BreakWindow,
  Checkpoint,
  JourneyPreset,
  JourneySnapshot,
  NodeTone,
  ReminderDue,
  ReminderKind,
  ReminderRule,
  TimelineEvent,
} from "../types";

const DAY_MINUTES = 24 * 60;

type NormalizedBreak = BreakWindow & {
  startMinute: number;
  endMinute: number;
};

type NormalizedCheckpoint = Checkpoint & {
  minute: number;
};

const defaultReminderTones: Record<ReminderKind, NodeTone> = {
  water: "mint",
  stand: "sky",
  custom: "violet",
};

export function parseTime(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function formatDuration(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;

  if (hours === 0) {
    return `${mins}m`;
  }

  return `${hours}h ${mins.toString().padStart(2, "0")}m`;
}

export function formatClock(totalMinutes: number): string {
  const minutesInDay = ((Math.round(totalMinutes) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const hour = Math.floor(minutesInDay / 60);
  const minute = minutesInDay % 60;
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

export function getCurrentMinute(date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function isOvernightService(preset: JourneyPreset): boolean {
  return parseTime(preset.endsAt) <= parseTime(preset.startsAt);
}

export function createSnapshot(
  preset: JourneyPreset,
  date = new Date()
): JourneySnapshot {
  const startMinute = parseTime(preset.startsAt);
  const endMinute = normalizeEndMinute(startMinute, parseTime(preset.endsAt));
  const nowMinute = normalizeNowMinute(getCurrentMinute(date), startMinute, endMinute);
  const breaks = normalizeBreaks(preset.breaks, startMinute, endMinute);
  const totalWallMinutes = Math.max(1, endMinute - startMinute);
  const totalBreakMinutes = breaks.reduce(
    (sum, item) => sum + overlap(item.startMinute, item.endMinute, startMinute, endMinute),
    0
  );
  const totalActiveMinutes = Math.max(1, totalWallMinutes - totalBreakMinutes);
  const clampedNow = clamp(nowMinute, startMinute, endMinute);
  const elapsedWallMinutes = clamp(clampedNow - startMinute, 0, totalWallMinutes);
  const elapsedBreakMinutes = breaks.reduce((sum, item) => {
    return sum + overlap(item.startMinute, item.endMinute, startMinute, clampedNow);
  }, 0);
  const elapsedActiveMinutes = clamp(elapsedWallMinutes - elapsedBreakMinutes, 0, totalActiveMinutes);
  const activeBreak = breaks.find(
    (item) => clampedNow >= item.startMinute && clampedNow < item.endMinute
  );
  const nextBreak = breaks.find((item) => item.startMinute > clampedNow);
  const state = resolveState(nowMinute, startMinute, endMinute, Boolean(activeBreak));
  const events = createTimelineEvents(preset, breaks, startMinute, endMinute, totalActiveMinutes);
  const nextReminder = createNextReminder(preset, elapsedActiveMinutes, totalActiveMinutes);
  const vehicleWallMinute = activeBreak
    ? activeBreak.startMinute
    : activeMinuteToWallMinute(elapsedActiveMinutes, startMinute, breaks);
  const vehiclePosition =
    state === "complete"
      ? 1
      : state === "upcoming"
        ? 0
        : clamp((vehicleWallMinute - startMinute) / totalWallMinutes, 0, 1);

  return {
    state,
    nowMinute,
    startMinute,
    endMinute,
    wallProgress: elapsedWallMinutes / totalWallMinutes,
    effectiveProgress: elapsedActiveMinutes / totalActiveMinutes,
    vehiclePosition,
    elapsedActiveMinutes,
    totalActiveMinutes,
    remainingActiveMinutes: Math.max(0, totalActiveMinutes - elapsedActiveMinutes),
    activeBreak,
    nextBreak,
    nextReminder,
    events,
  };
}

export function createPresetCopy(preset: JourneyPreset): JourneyPreset {
  return {
    ...preset,
    id: crypto.randomUUID(),
    name: `${preset.name} 副本`,
    breaks: preset.breaks.map((item) => ({ ...item, id: crypto.randomUUID() })),
    checkpoints: (preset.checkpoints ?? []).map((item) => ({ ...item, id: crypto.randomUUID() })),
    reminders: preset.reminders.map((item) => ({ ...item })),
    visual: { ...preset.visual },
  };
}

export function reminderLabel(kind: ReminderKind, label?: string): string {
  return label?.trim() || (kind === "water" ? "喝水" : kind === "stand" ? "站立" : "提醒");
}

export function reminderRuleId(rule: ReminderRule): string {
  return rule.id ?? rule.kind;
}

function normalizeEndMinute(startMinute: number, endMinute: number): number {
  return endMinute <= startMinute ? endMinute + DAY_MINUTES : endMinute;
}

function normalizeNowMinute(nowMinute: number, startMinute: number, endMinute: number): number {
  if (endMinute > DAY_MINUTES && nowMinute < startMinute) {
    const endMinuteInNextDay = endMinute - DAY_MINUTES;
    return nowMinute <= endMinuteInNextDay ? nowMinute + DAY_MINUTES : nowMinute;
  }

  return nowMinute;
}

function normalizeBreaks(
  breaks: BreakWindow[],
  startMinute: number,
  endMinute: number
): NormalizedBreak[] {
  return breaks
    .map((item) => {
      const rawStart = parseTime(item.startsAt);
      const rawEnd = parseTime(item.endsAt);
      let breakStart = rawStart;
      let breakEnd = normalizeEndMinute(rawStart, rawEnd);

      if (endMinute > DAY_MINUTES && breakStart < startMinute) {
        breakStart += DAY_MINUTES;
        breakEnd += DAY_MINUTES;
      }

      return {
        ...item,
        startMinute: breakStart,
        endMinute: breakEnd,
      };
    })
    .filter((item) => item.endMinute > startMinute && item.startMinute < endMinute)
    .sort((a, b) => a.startMinute - b.startMinute);
}

function createTimelineEvents(
  preset: JourneyPreset,
  breaks: NormalizedBreak[],
  startMinute: number,
  endMinute: number,
  totalActiveMinutes: number
): TimelineEvent[] {
  const wallDuration = Math.max(1, endMinute - startMinute);
  const checkpoints = normalizeCheckpoints(preset.checkpoints ?? [], startMinute, endMinute);
  const events: TimelineEvent[] = breaks.map((item) => ({
    id: item.id,
    label: item.label,
    type: "break",
    tone: "amber",
    position: clamp((item.startMinute - startMinute) / wallDuration, 0, 1),
    rangeEnd: clamp((item.endMinute - startMinute) / wallDuration, 0, 1),
  }));

  checkpoints.forEach((item) => {
    events.push({
      id: item.id,
      label: item.label,
      type: "checkpoint",
      tone: item.tone ?? "violet",
      position: clamp((item.minute - startMinute) / wallDuration, 0, 1),
    });
  });

  preset.reminders
    .filter((rule) => rule.enabled && rule.everyMinutes > 0)
    .forEach((rule) => {
      for (let activeMinute = rule.everyMinutes; activeMinute < totalActiveMinutes; activeMinute += rule.everyMinutes) {
        const wallMinute = activeMinuteToWallMinute(activeMinute, startMinute, breaks);
        events.push({
          id: `${reminderRuleId(rule)}-${activeMinute}`,
          label: reminderLabel(rule.kind, rule.label),
          type: rule.kind,
          tone: rule.tone ?? defaultReminderTones[rule.kind],
          position: clamp((wallMinute - startMinute) / wallDuration, 0, 1),
        });
      }
    });

  return events.sort((a, b) => a.position - b.position);
}

function createNextReminder(
  preset: JourneyPreset,
  elapsedActiveMinutes: number,
  totalActiveMinutes: number
): ReminderDue | undefined {
  const candidates = preset.reminders
    .filter((rule) => rule.enabled && rule.everyMinutes > 0)
    .map((rule) => {
      const dueAtActiveMinute =
        Math.floor(elapsedActiveMinutes / rule.everyMinutes + 1) * rule.everyMinutes;
      return {
        id: reminderRuleId(rule),
        kind: rule.kind,
        label: reminderLabel(rule.kind, rule.label),
        dueAtActiveMinute,
        dueAtLabel: formatDuration(dueAtActiveMinute - elapsedActiveMinutes),
      };
    })
    .filter((item) => item.dueAtActiveMinute <= totalActiveMinutes)
    .sort((a, b) => a.dueAtActiveMinute - b.dueAtActiveMinute);

  return candidates[0];
}

function normalizeCheckpoints(
  checkpoints: Checkpoint[],
  startMinute: number,
  endMinute: number
): NormalizedCheckpoint[] {
  return checkpoints
    .filter((item) => item.enabled)
    .map((item) => {
      let minute = parseTime(item.at);

      if (endMinute > DAY_MINUTES && minute < startMinute) {
        minute += DAY_MINUTES;
      }

      return {
        ...item,
        minute,
      };
    })
    .filter((item) => item.minute >= startMinute && item.minute <= endMinute)
    .sort((a, b) => a.minute - b.minute);
}

function activeMinuteToWallMinute(
  activeMinute: number,
  startMinute: number,
  breaks: NormalizedBreak[]
): number {
  let wallMinute = startMinute + activeMinute;

  breaks.forEach((item) => {
    if (wallMinute >= item.startMinute) {
      wallMinute += item.endMinute - item.startMinute;
    }
  });

  return wallMinute;
}

function resolveState(
  nowMinute: number,
  startMinute: number,
  endMinute: number,
  isResting: boolean
) {
  if (nowMinute < startMinute) {
    return "upcoming";
  }

  if (nowMinute >= endMinute) {
    return "complete";
  }

  if (isResting) {
    return "resting";
  }

  return "active";
}

function overlap(startA: number, endA: number, startB: number, endB: number): number {
  return Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
