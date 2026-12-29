import {
  BreakWindow,
  Checkpoint,
  JourneyNode,
  JourneyPreset,
  JourneySnapshot,
  NodeTone,
  ReminderDue,
  ReminderKind,
  ReminderRule,
  TimelineEvent,
} from "../types";

const DAY_MINUTES = 24 * 60;
const ROUTE_MARKER_FADE_MINUTES = 0.12;
const DEFAULT_SERVICE_START_MINUTE = 9 * 60;
const DEFAULT_SERVICE_DURATION_MINUTES = 90;
const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

type NormalizedBreak = BreakWindow & {
  startMinute: number;
  endMinute: number;
};

type NormalizedCheckpoint = Checkpoint & {
  minute: number;
};

type NormalizedNode = JourneyNode & {
  startMinute: number;
  endMinute: number;
};

const defaultReminderTones: Record<ReminderKind, NodeTone> = {
  water: "mint",
  stand: "sky",
  custom: "violet",
};

export function parseTime(value: string): number {
  return parseClockMinute(value) ?? 0;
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
  const startMinute = parseClockMinute(preset.startsAt) ?? DEFAULT_SERVICE_START_MINUTE;
  const endMinute =
    parseClockMinute(preset.endsAt) ??
    ((startMinute + DEFAULT_SERVICE_DURATION_MINUTES) % DAY_MINUTES);

  return endMinute <= startMinute;
}

export function createSnapshot(
  preset: JourneyPreset,
  date = new Date()
): JourneySnapshot {
  const startMinute = parseClockMinute(preset.startsAt) ?? DEFAULT_SERVICE_START_MINUTE;
  const rawEndMinute =
    parseClockMinute(preset.endsAt) ??
    ((startMinute + DEFAULT_SERVICE_DURATION_MINUTES) % DAY_MINUTES);
  const endMinute = normalizeEndMinute(startMinute, rawEndMinute);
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
  const events = createTimelineEvents(preset, breaks, startMinute, endMinute, clampedNow);
  const reminderEvents = createReminderEvents(preset, startMinute, endMinute);
  const dueReminders = createDueReminders(reminderEvents, clampedNow);
  if (state === "resting" && activeBreak?.notify && nowMinute - activeBreak.startMinute <= 3 / 60) {
    dueReminders.push({
      id: `break-${activeBreak.id}-${activeBreak.startMinute}`,
      label: activeBreak.label.trim() || "休息",
      dueAtMinute: activeBreak.startMinute,
      dueAtLabel: "0m",
      tone: "amber",
    });
  }
  const nextReminder = createNextReminder(reminderEvents, clampedNow, endMinute);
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
    dueReminders,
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
    nodes: (preset.nodes ?? []).map((item) => ({ ...item, id: crypto.randomUUID() })),
    visual: { ...preset.visual },
  };
}

export function reminderLabel(kind: ReminderKind, label?: string): string {
  return label?.trim() || (kind === "water" ? "喝水" : kind === "stand" ? "站立" : "提醒");
}

export function reminderRuleId(rule: ReminderRule): string {
  return rule.id ?? rule.kind;
}

function parseClockMinute(value: string | null | undefined): number | null {
  const match = typeof value === "string" ? CLOCK_PATTERN.exec(value) : null;

  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function normalizeEndMinute(startMinute: number, endMinute: number): number {
  if (endMinute === startMinute) {
    return startMinute + DAY_MINUTES - 1;
  }

  return endMinute < startMinute ? endMinute + DAY_MINUTES : endMinute;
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
    .flatMap((item) => {
      const rawStart = parseClockMinute(item.startsAt);
      const rawEnd = parseClockMinute(item.endsAt);

      if (rawStart === null || rawEnd === null) {
        return [];
      }

      let breakStart = rawStart;
      let breakEnd = normalizeEndMinute(rawStart, rawEnd);

      if (endMinute > DAY_MINUTES && breakStart < startMinute) {
        breakStart += DAY_MINUTES;
        breakEnd += DAY_MINUTES;
      }

      return [{
        ...item,
        startMinute: breakStart,
        endMinute: breakEnd,
      }];
    })
    .filter((item) => item.endMinute > startMinute && item.startMinute < endMinute)
    .sort((a, b) => a.startMinute - b.startMinute);
}

function createTimelineEvents(
  preset: JourneyPreset,
  breaks: NormalizedBreak[],
  startMinute: number,
  endMinute: number,
  nowMinute: number
): TimelineEvent[] {
  const wallDuration = Math.max(1, endMinute - startMinute);
  const nodes = normalizeNodes(preset, startMinute, endMinute);
  const events: TimelineEvent[] = breaks.map((item) => ({
    id: item.id,
    label: item.label,
    type: "break",
    tone: "amber",
    position: clamp((item.startMinute - startMinute) / wallDuration, 0, 1),
    rangeEnd: clamp((item.endMinute - startMinute) / wallDuration, 0, 1),
  }));

  nodes.forEach((node) => {
    if (node.mode === "single") {
      events.push(createNodeTimelineEvent(node, node.startMinute, startMinute, wallDuration));
      return;
    }

    events.push(...createRecurringRouteMarkerEvents(node, nowMinute, startMinute, wallDuration));
  });

  return events.sort((a, b) => a.position - b.position);
}

function createRecurringRouteMarkerEvents(
  node: NormalizedNode,
  nowMinute: number,
  startMinute: number,
  wallDuration: number
): TimelineEvent[] {
  const interval = Math.max(5, Math.round(node.everyMinutes ?? 60));
  const events: TimelineEvent[] = [];
  const previousMinute = previousRecurringMinute(node, nowMinute, interval);
  const nextMinute = nextRecurringMinute(node, nowMinute, interval);

  if (
    previousMinute !== undefined &&
    previousMinute !== nextMinute &&
    nowMinute - previousMinute <= ROUTE_MARKER_FADE_MINUTES
  ) {
    events.push(createNodeTimelineEvent(node, previousMinute, startMinute, wallDuration, "leaving"));
  }

  if (nextMinute !== undefined) {
    events.push(createNodeTimelineEvent(node, nextMinute, startMinute, wallDuration, "entering"));
  }

  return events;
}

function previousRecurringMinute(
  node: NormalizedNode,
  nowMinute: number,
  interval: number
): number | undefined {
  if (nowMinute <= node.startMinute) {
    return undefined;
  }

  const steps = Math.floor((nowMinute - node.startMinute) / interval);
  const minute = node.startMinute + steps * interval;
  const previousMinute = minute < nowMinute ? minute : minute - interval;

  return previousMinute >= node.startMinute && previousMinute <= node.endMinute
    ? previousMinute
    : undefined;
}

function nextRecurringMinute(
  node: NormalizedNode,
  nowMinute: number,
  interval: number
): number | undefined {
  if (nowMinute <= node.startMinute) {
    return node.startMinute;
  }

  const steps = Math.ceil((nowMinute - node.startMinute) / interval);
  const minute = node.startMinute + steps * interval;

  return minute >= node.startMinute && minute <= node.endMinute ? minute : undefined;
}

function createReminderEvents(
  preset: JourneyPreset,
  startMinute: number,
  endMinute: number
): TimelineEvent[] {
  const wallDuration = Math.max(1, endMinute - startMinute);
  const events: TimelineEvent[] = [];

  normalizeNodes(preset, startMinute, endMinute).forEach((node) => {
    if (node.mode === "single") {
      events.push(createNodeTimelineEvent(node, node.startMinute, startMinute, wallDuration));
      return;
    }

    const interval = Math.max(5, Math.round(node.everyMinutes ?? 60));

    for (let minute = node.startMinute; minute <= node.endMinute; minute += interval) {
      events.push(createNodeTimelineEvent(node, minute, startMinute, wallDuration));
    }
  });

  return events.sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0));
}

function createNodeTimelineEvent(
  node: NormalizedNode,
  minute: number,
  startMinute: number,
  wallDuration: number,
  phase?: TimelineEvent["phase"]
): TimelineEvent {
  return {
    id: `${node.id}-${minute}`,
    label: node.label,
    type: "node",
    tone: node.tone,
    notify: node.notify,
    minute,
    phase,
    position: clamp((minute - startMinute) / wallDuration, 0, 1),
  };
}

function createDueReminders(events: TimelineEvent[], nowMinute: number): ReminderDue[] {
  return events
    .filter((event) => event.type === "node" && event.notify && event.minute !== undefined)
    .filter((event) => {
      const secondsSinceDue = (nowMinute - (event.minute ?? nowMinute)) * 60;
      return secondsSinceDue >= 0 && secondsSinceDue <= 3;
    })
    .map((event) => ({
      id: event.id,
      label: event.label,
      dueAtMinute: event.minute ?? nowMinute,
      dueAtLabel: "0m",
      tone: event.tone,
    }));
}

function createNextReminder(
  events: TimelineEvent[],
  nowMinute: number,
  endMinute: number
): ReminderDue | undefined {
  const candidate = events
    .filter((event) => event.type === "node" && event.notify && event.minute !== undefined)
    .filter((event) => (event.minute ?? 0) >= nowMinute && (event.minute ?? 0) <= endMinute)
    .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))[0];

  if (!candidate || candidate.minute === undefined) {
    return undefined;
  }

  return {
    id: candidate.id,
    label: candidate.label,
    dueAtMinute: candidate.minute,
    dueAtLabel: formatDuration(candidate.minute - nowMinute),
    tone: candidate.tone,
  };
}

function normalizeNodes(
  preset: JourneyPreset,
  startMinute: number,
  endMinute: number
): NormalizedNode[] {
  return nodesForPreset(preset)
    .filter((node) => node.enabled)
    .map((node) => {
      const rawStart = parseClockMinute(node.startsAt) ?? (startMinute % DAY_MINUTES);
      const parsedEnd = node.endsAt ? parseClockMinute(node.endsAt) : null;
      const start = normalizeServiceMinute(rawStart, startMinute, endMinute);
      const rawEnd =
        parsedEnd === null
          ? endMinute
          : normalizeServiceMinute(parsedEnd, startMinute, endMinute);
      const end = node.mode === "recurring" ? Math.max(start, rawEnd) : start;

      return {
        ...node,
        startMinute: start,
        endMinute: end,
      };
    })
    .filter((node) => node.startMinute >= startMinute && node.startMinute <= endMinute)
    .map((node) => ({
      ...node,
      endMinute: clamp(node.endMinute, node.startMinute, endMinute),
    }))
    .sort((a, b) => a.startMinute - b.startMinute);
}

function nodesForPreset(preset: JourneyPreset): JourneyNode[] {
  if (Array.isArray(preset.nodes)) {
    return preset.nodes;
  }

  const checkpointNodes: JourneyNode[] = (preset.checkpoints ?? []).map((item) => ({
    id: item.id,
    label: item.label,
    enabled: item.enabled,
    mode: "single",
    startsAt: item.at,
    notify: false,
    tone: item.tone ?? "violet",
  }));
  const reminderNodes: JourneyNode[] = (preset.reminders ?? [])
    .filter((rule) => rule.enabled && rule.everyMinutes > 0)
    .map((rule) => ({
      id: reminderRuleId(rule),
      label: reminderLabel(rule.kind, rule.label),
      enabled: rule.enabled,
      mode: "recurring",
      startsAt: preset.startsAt,
      endsAt: preset.endsAt,
      everyMinutes: rule.everyMinutes,
      notify: true,
      tone: rule.tone ?? defaultReminderTones[rule.kind],
    }));

  return [...checkpointNodes, ...reminderNodes];
}

function normalizeServiceMinute(minute: number, startMinute: number, endMinute: number): number {
  if (endMinute > DAY_MINUTES && minute < startMinute) {
    return minute + DAY_MINUTES;
  }

  return minute;
}

function normalizeCheckpoints(
  checkpoints: Checkpoint[],
  startMinute: number,
  endMinute: number
): NormalizedCheckpoint[] {
  return checkpoints
    .filter((item) => item.enabled)
    .flatMap((item) => {
      const parsedMinute = parseClockMinute(item.at);

      if (parsedMinute === null) {
        return [];
      }

      let minute = parsedMinute;

      if (endMinute > DAY_MINUTES && minute < startMinute) {
        minute += DAY_MINUTES;
      }

      return [{
        ...item,
        minute,
      }];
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
