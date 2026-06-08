import {
  BreakWindow,
  Checkpoint,
  JourneyLine,
  JourneyNode,
  JourneyPreset,
  MotionMode,
  NodeTone,
  ReminderKind,
  ReminderRule,
  SceneryMode,
  VisualConfig,
  VisualMode,
  WeatherMode,
} from "../types";
import { clampDesktopWidth, desktopWidthBounds } from "./desktopWindow";

export type JourneyBackup = {
  version: 1;
  exportedAt: string;
  lines: JourneyLine[];
  presets: JourneyPreset[];
  selectedLineId: string;
  selectedPresetId: string;
};

type BackupInput = Record<string, unknown>;

const dayMinutes = 24 * 60;
const vehicles = ["train", "dot", "spark"] as const;
const visualModes: VisualMode[] = ["rail", "orbit", "calm", "scenic"];
const weatherModes: WeatherMode[] = ["off", "rain", "snow", "fog", "auto"];
const sceneryModes: SceneryMode[] = ["off", "low", "full"];
const motionModes: MotionMode[] = ["normal", "quiet"];
const nodeTones: NodeTone[] = ["mint", "sky", "amber", "violet", "rose", "slate"];

export function createJourneyBackup(
  lines: JourneyLine[],
  presets: JourneyPreset[],
  selectedLineId: string,
  selectedPresetId: string
): JourneyBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    lines,
    presets,
    selectedLineId,
    selectedPresetId,
  };
}

export function parseJourneyBackup(rawValue: string): JourneyBackup {
  const parsed = JSON.parse(rawValue) as unknown;

  if (!isRecord(parsed)) {
    throw new Error("Invalid backup");
  }

  const lines = Array.isArray(parsed.lines)
    ? parsed.lines.map(sanitizeLine).filter((line): line is JourneyLine => Boolean(line))
    : [];

  if (lines.length === 0) {
    throw new Error("Backup has no lines");
  }

  const lineIds = new Set(lines.map((line) => line.id));
  const fallbackLineId = lines[0].id;
  const presets = Array.isArray(parsed.presets)
    ? parsed.presets
        .map((preset, index) => sanitizePreset(preset, index, lineIds, fallbackLineId))
        .filter((preset): preset is JourneyPreset => Boolean(preset))
    : [];

  if (presets.length === 0) {
    throw new Error("Backup has no presets");
  }

  const selectedPresetId = readString(parsed.selectedPresetId) ?? readString(parsed.selectedId);
  const selectedPreset = presets.find((preset) => preset.id === selectedPresetId) ?? presets[0];
  const selectedLineId = lineIds.has(readString(parsed.selectedLineId) ?? "")
    ? readString(parsed.selectedLineId) ?? selectedPreset.lineId
    : selectedPreset.lineId;

  return {
    version: 1,
    exportedAt: readString(parsed.exportedAt) ?? new Date().toISOString(),
    lines,
    presets,
    selectedLineId,
    selectedPresetId: selectedPreset.id,
  };
}

function sanitizeLine(value: unknown, index: number): JourneyLine | null {
  if (!isRecord(value)) {
    return null;
  }

  const id = readString(value.id) ?? crypto.randomUUID();
  const name = readString(value.name) ?? `导入线路 ${index + 1}`;

  return {
    id,
    name,
    description: readString(value.description) ?? "",
    accent: sanitizeAccent(value.accent, "#2f6f5e"),
  };
}

function sanitizePreset(
  value: unknown,
  index: number,
  lineIds: Set<string>,
  fallbackLineId: string
): JourneyPreset | null {
  if (!isRecord(value)) {
    return null;
  }

  const rawLineId = readString(value.lineId);
  const lineId = rawLineId && lineIds.has(rawLineId) ? rawLineId : fallbackLineId;
  const visual = sanitizeVisual(value.visual);
  const startsAt = sanitizeTime(value.startsAt, "09:00");
  const endsAt = normalizeServiceEnd(startsAt, sanitizeTime(value.endsAt, "18:00"));
  const checkpoints = Array.isArray(value.checkpoints)
    ? value.checkpoints
        .map(sanitizeCheckpoint)
        .filter((item): item is Checkpoint => Boolean(item))
    : [];
  const reminders = sanitizeReminders(value.reminders);
  const nodes = Array.isArray(value.nodes)
    ? value.nodes
        .map((node) => sanitizeNode(node, startsAt, endsAt))
        .filter((item): item is JourneyNode => Boolean(item))
    : legacyNodesFrom(checkpoints, reminders, startsAt, endsAt);

  return {
    id: readString(value.id) ?? crypto.randomUUID(),
    lineId,
    name: readString(value.name) ?? `导入班次 ${index + 1}`,
    description: readString(value.description) ?? "",
    startsAt,
    endsAt,
    breaks: Array.isArray(value.breaks)
      ? value.breaks.map(sanitizeBreak).filter((item): item is BreakWindow => Boolean(item))
      : [],
    checkpoints,
    reminders,
    nodes,
    visual,
  };
}

function sanitizeBreak(value: unknown) {
  if (!isRecord(value)) {
    return null;
  }

  return {
    id: readString(value.id) ?? crypto.randomUUID(),
    label: readString(value.label) ?? "停靠站",
    startsAt: sanitizeTime(value.startsAt, "12:00"),
    endsAt: sanitizeTime(value.endsAt, "12:15"),
  };
}

function sanitizeCheckpoint(value: unknown): Checkpoint | null {
  if (!isRecord(value)) {
    return null;
  }

  return {
    id: readString(value.id) ?? crypto.randomUUID(),
    label: readString(value.label) ?? "标记",
    at: sanitizeTime(value.at, "12:00"),
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    tone: sanitizeNodeTone(value.tone, "violet"),
  };
}

function sanitizeReminders(value: unknown): JourneyPreset["reminders"] {
  const source = Array.isArray(value) ? value : [];
  const reminders: ReminderRule[] = source
    .map((item): ReminderRule | null => {
      if (!isRecord(item)) {
        return null;
      }

      const rawKind = readString(item.kind);
      const kind: ReminderKind = rawKind === "stand" || rawKind === "custom" ? rawKind : "water";
      const id = kind === "custom" ? readString(item.id) ?? crypto.randomUUID() : readString(item.id);

      return {
        ...(id ? { id } : {}),
        kind,
        label: readString(item.label) ?? defaultReminderLabel(kind),
        everyMinutes: clampNumber(item.everyMinutes, 0, 240, defaultReminderMinutes(kind)),
        enabled: typeof item.enabled === "boolean" ? item.enabled : true,
        tone: sanitizeNodeTone(item.tone, defaultReminderTone(kind)),
      };
    })
    .filter((item): item is ReminderRule => Boolean(item));

  if (!reminders.some((item) => item.kind === "water")) {
    reminders.push({ kind: "water", label: "喝水", everyMinutes: 45, enabled: true, tone: "mint" });
  }

  if (!reminders.some((item) => item.kind === "stand")) {
    reminders.push({ kind: "stand", label: "站立", everyMinutes: 90, enabled: true, tone: "sky" });
  }

  return reminders;
}

function sanitizeNode(value: unknown, startsAt: string, endsAt: string): JourneyNode | null {
  if (!isRecord(value)) {
    return null;
  }

  const mode = readString(value.mode) === "recurring" ? "recurring" : "single";

  return {
    id: readString(value.id) ?? crypto.randomUUID(),
    label: readString(value.label) ?? "节点",
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    mode,
    startsAt: sanitizeTime(value.startsAt, startsAt),
    endsAt: mode === "recurring" ? sanitizeTime(value.endsAt, endsAt) : sanitizeTime(value.endsAt, endsAt),
    everyMinutes: mode === "recurring" ? clampNumber(value.everyMinutes, 5, 240, 60) : undefined,
    notify: typeof value.notify === "boolean" ? value.notify : mode === "recurring",
    tone: sanitizeNodeTone(value.tone, mode === "recurring" ? "mint" : "violet"),
  };
}

function legacyNodesFrom(
  checkpoints: Checkpoint[],
  reminders: ReminderRule[],
  startsAt: string,
  endsAt: string
): JourneyNode[] {
  return [
    ...checkpoints.map((item): JourneyNode => ({
      id: item.id,
      label: item.label,
      enabled: item.enabled,
      mode: "single",
      startsAt: item.at,
      notify: false,
      tone: sanitizeNodeTone(item.tone, "violet"),
    })),
    ...reminders.map((item): JourneyNode => ({
      id: item.id ?? item.kind,
      label: item.label,
      enabled: item.enabled,
      mode: "recurring",
      startsAt,
      endsAt,
      everyMinutes: clampNumber(item.everyMinutes, 5, 240, defaultReminderMinutes(item.kind)),
      notify: true,
      tone: sanitizeNodeTone(item.tone, defaultReminderTone(item.kind)),
    })),
  ];
}

function defaultReminderLabel(kind: ReminderKind) {
  return kind === "water" ? "喝水" : kind === "stand" ? "站立" : "提醒";
}

function defaultReminderMinutes(kind: ReminderKind) {
  return kind === "stand" ? 90 : kind === "custom" ? 60 : 45;
}

function defaultReminderTone(kind: ReminderKind): NodeTone {
  return kind === "water" ? "mint" : kind === "stand" ? "sky" : "violet";
}

function sanitizeVisual(value: unknown): VisualConfig {
  const visual = isRecord(value) ? value : {};
  const vehicle = vehicles.includes(visual.vehicle as VisualConfig["vehicle"])
    ? (visual.vehicle as VisualConfig["vehicle"])
    : "train";
  const mode = visualModes.includes(visual.mode as VisualMode) ? (visual.mode as VisualMode) : "rail";
  const weather = weatherModes.includes(visual.weather as WeatherMode)
    ? (visual.weather as WeatherMode)
    : "off";
  const scenery = sceneryModes.includes(visual.scenery as SceneryMode)
    ? (visual.scenery as SceneryMode)
    : mode === "scenic"
      ? "low"
      : "off";
  const motion = motionModes.includes(visual.motion as MotionMode)
    ? (visual.motion as MotionMode)
    : "normal";

  return {
    accent: sanitizeAccent(visual.accent, "#2f6f5e"),
    vehicle,
    mode,
    weather,
    scenery,
    motion,
    compactWidth: clampDesktopWidth(
      clampNumber(visual.compactWidth, desktopWidthBounds.min, desktopWidthBounds.max, 360)
    ),
  };
}

function sanitizeTime(value: unknown, fallback: string) {
  const text = readString(value);
  return text && /^([01]\d|2[0-3]):[0-5]\d$/.test(text) ? text : fallback;
}

function normalizeServiceEnd(startsAt: string, endsAt: string) {
  if (startsAt !== endsAt) {
    return endsAt;
  }

  return formatClock(parseTime(startsAt) + dayMinutes - 1);
}

function parseTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function formatClock(totalMinutes: number) {
  const minutesInDay = ((Math.round(totalMinutes) % dayMinutes) + dayMinutes) % dayMinutes;
  const hour = Math.floor(minutesInDay / 60);
  const minute = minutesInDay % 60;
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

function sanitizeAccent(value: unknown, fallback: string) {
  const text = readString(value);
  return text && /^#[0-9a-f]{6}$/i.test(text) ? text : fallback;
}

function sanitizeNodeTone(value: unknown, fallback: NodeTone): NodeTone {
  const text = readString(value);
  return nodeTones.includes(text as NodeTone) ? (text as NodeTone) : fallback;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const numberValue = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numberValue) ? Math.min(max, Math.max(min, numberValue)) : fallback;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function isRecord(value: unknown): value is BackupInput {
  return typeof value === "object" && value !== null;
}
