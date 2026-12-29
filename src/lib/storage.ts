import { defaultLines, defaultPresets } from "../data/defaultPresets";
import {
  BreakWindow,
  Checkpoint,
  JourneyLine,
  JourneyNode,
  JourneyPreset,
  NodeTone,
  ReminderRule,
  VisualConfig,
} from "../types";
import { clampDesktopWidth } from "./desktopWindow";
import { resolveStorageKey } from "./storageKeys";
import { clampTimeToService, repairBreakTimes, repairServiceTimes } from "./timeInputRepair";
import type { WeatherLayer, WeatherReport } from "./weather";

const STORAGE_KEY = "time-journey.presets.v1";
const SELECTED_PRESET_KEY = "time-journey.selectedPreset.v1";
const LINES_STORAGE_KEY = "time-journey.lines.v1";
const SELECTED_LINE_KEY = "time-journey.selectedLine.v1";
const EXPANDED_STATE_KEY = "time-journey.isExpanded.v1";
const DESKTOP_POSITION_KEY = "time-journey.desktopPosition.v1";
const DESKTOP_ALL_SPACES_KEY = "time-journey.desktopAllSpaces.v1";
const WEATHER_REPORT_KEY = "time-journey.weatherReport.v1";
const NOTIFICATION_GLOBAL_KEY = "time-journey.notificationsEnabled.v1";
const WEATHER_REPORT_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const WEATHER_LAYERS = new Set<WeatherLayer>(["clear", "cloud", "fog", "rain", "snow"]);
const NODE_TONES = new Set<NodeTone>(["mint", "sky", "amber", "violet", "rose", "slate"]);
const legacyDefaultCompactWidths: Record<string, { from: number[]; to: number }> = {
  "deep-focus": { from: [380, 360], to: 340 },
  "night-run": { from: [420, 400], to: 350 },
  "vibe-coding": { from: [420, 400], to: 350 },
  workday: { from: [460, 420], to: 360 },
};

export type DesktopWindowPosition = {
  x: number;
  y: number;
};

const legacyDefaultText: Record<string, { descriptions: string[]; names: string[] }> = {
  "deep-focus": {
    names: ["深度专注"],
    descriptions: ["90 分钟高密度专注，中间短暂停靠。", "90 分钟高密度直达班次，中途短暂停靠呼吸站。"],
  },
  "vibe-coding": {
    names: ["Vibe Coding", "C204 Vibe Coding号"],
    descriptions: ["一个夜间项目冲刺，留出短休息。"],
  },
  workday: {
    names: ["工作日列车"],
    descriptions: ["9:00 到 18:00，中午停靠休息站。"],
  },
};
const legacyDefaultNodeIds: Record<string, string[]> = {
  "deep-focus": ["review", "water", "stand"],
  "night-run": ["night-review", "water", "stand"],
  "vibe-coding": ["ship-check", "water", "stand"],
  workday: ["hydrate", "water", "stand"],
};

export function loadPresets(): JourneyPreset[] {
  const rawValue = window.localStorage.getItem(resolveStorageKey(STORAGE_KEY));

  if (!rawValue) {
    return defaultPresets;
  }

  try {
    const parsed = JSON.parse(rawValue) as JourneyPreset[];
    return parsed.length > 0 ? migratePresets(parsed) : defaultPresets;
  } catch {
    return defaultPresets;
  }
}

export function savePresets(presets: JourneyPreset[]) {
  window.localStorage.setItem(resolveStorageKey(STORAGE_KEY), JSON.stringify(presets));
}

export function loadSelectedPresetId(): string | null {
  return window.localStorage.getItem(resolveStorageKey(SELECTED_PRESET_KEY));
}

export function saveSelectedPresetId(id: string) {
  window.localStorage.setItem(resolveStorageKey(SELECTED_PRESET_KEY), id);
}

export function loadLines(): JourneyLine[] {
  const rawValue = window.localStorage.getItem(resolveStorageKey(LINES_STORAGE_KEY));

  if (!rawValue) {
    return defaultLines;
  }

  try {
    const parsed = JSON.parse(rawValue) as JourneyLine[];
    return parsed.length > 0 ? parsed : defaultLines;
  } catch {
    return defaultLines;
  }
}

export function saveLines(lines: JourneyLine[]) {
  window.localStorage.setItem(resolveStorageKey(LINES_STORAGE_KEY), JSON.stringify(lines));
}

export function loadSelectedLineId(): string | null {
  return window.localStorage.getItem(resolveStorageKey(SELECTED_LINE_KEY));
}

export function saveSelectedLineId(id: string) {
  window.localStorage.setItem(resolveStorageKey(SELECTED_LINE_KEY), id);
}

export function loadExpandedState(defaultExpanded = false): boolean {
  const saved = window.localStorage.getItem(resolveStorageKey(EXPANDED_STATE_KEY));
  return saved === null ? defaultExpanded : saved === "true";
}

export function saveExpandedState(isExpanded: boolean) {
  window.localStorage.setItem(resolveStorageKey(EXPANDED_STATE_KEY), String(isExpanded));
}

export function loadNotificationGlobalState(): boolean {
  return window.localStorage.getItem(resolveStorageKey(NOTIFICATION_GLOBAL_KEY)) === "true";
}

export function saveNotificationGlobalState(isEnabled: boolean) {
  window.localStorage.setItem(resolveStorageKey(NOTIFICATION_GLOBAL_KEY), String(isEnabled));
}

export function loadDesktopWindowPosition(): DesktopWindowPosition | null {
  const rawValue = window.localStorage.getItem(resolveStorageKey(DESKTOP_POSITION_KEY));

  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as DesktopWindowPosition;
    return Number.isFinite(parsed.x) && Number.isFinite(parsed.y) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDesktopWindowPosition(position: DesktopWindowPosition) {
  window.localStorage.setItem(resolveStorageKey(DESKTOP_POSITION_KEY), JSON.stringify(position));
}

export function loadDesktopAllSpacesState(): boolean {
  return window.localStorage.getItem(resolveStorageKey(DESKTOP_ALL_SPACES_KEY)) !== "false";
}

export function saveDesktopAllSpacesState(isEnabled: boolean) {
  window.localStorage.setItem(resolveStorageKey(DESKTOP_ALL_SPACES_KEY), String(isEnabled));
}

export function loadWeatherReport(): WeatherReport | null {
  const rawValue = window.localStorage.getItem(resolveStorageKey(WEATHER_REPORT_KEY));

  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as unknown;

    if (!isWeatherReport(parsed)) {
      window.localStorage.removeItem(resolveStorageKey(WEATHER_REPORT_KEY));
      return null;
    }

    const updatedAt = Date.parse(parsed.updatedAt);

    if (Date.now() - updatedAt > WEATHER_REPORT_MAX_AGE_MS) {
      window.localStorage.removeItem(resolveStorageKey(WEATHER_REPORT_KEY));
      return null;
    }

    return parsed;
  } catch {
    window.localStorage.removeItem(resolveStorageKey(WEATHER_REPORT_KEY));
    return null;
  }
}

export function saveWeatherReport(report: WeatherReport) {
  window.localStorage.setItem(resolveStorageKey(WEATHER_REPORT_KEY), JSON.stringify(report));
}

export function clearWeatherReport() {
  window.localStorage.removeItem(resolveStorageKey(WEATHER_REPORT_KEY));
}

function migratePresets(presets: JourneyPreset[]): JourneyPreset[] {
  return migrateDefaultPresetText(presets).map((preset) => {
    const { endsAt, startsAt } = repairServiceTimes(preset);
    const serviceTimes = { startsAt, endsAt };
    const breaks = Array.isArray(preset.breaks)
      ? preset.breaks.map((item) => migrateBreak(item, serviceTimes))
      : [];
    const checkpoints = (preset.checkpoints ?? []).map(migrateCheckpoint);
    const reminders = (preset.reminders ?? []).map(migrateReminderRule);

    return {
      ...preset,
      lineId: preset.lineId ?? inferLineId(preset),
      startsAt,
      endsAt,
      breaks,
      checkpoints,
      reminders,
      nodes: migrateNodes({ ...preset, startsAt, endsAt }, checkpoints, reminders),
      visual: {
        ...preset.visual,
        vehicle: normalizeVehicle(preset.visual.vehicle),
        mode: preset.visual.mode ?? "rail",
        weather: preset.visual.weather ?? "off",
        scenery: preset.visual.scenery ?? defaultScenery(preset.visual.mode),
        motion: preset.visual.motion ?? defaultMotion(preset),
        compactWidth: migrateCompactWidth(preset),
      },
    };
  });
}

function normalizeVehicle(value: unknown): VisualConfig["vehicle"] {
  return value === "dot" || value === "spark" ? "dot" : "train";
}

function migrateBreak(item: BreakWindow, preset: Pick<JourneyPreset, "endsAt" | "startsAt">): BreakWindow {
  const { endsAt, startsAt } = repairBreakTimes(item, preset);

  return {
    ...item,
    id: item.id ?? crypto.randomUUID(),
    label: item.label ?? "停靠站",
    startsAt,
    endsAt,
  };
}

function migrateCompactWidth(preset: JourneyPreset) {
  const width = preset.visual.compactWidth;
  const migration = legacyDefaultCompactWidths[preset.id];

  if (migration?.from.includes(width)) {
    return clampDesktopWidth(migration.to);
  }

  if (Number.isFinite(width)) {
    return clampDesktopWidth(width);
  }

  return clampDesktopWidth(
    defaultPresets.find((item) => item.id === preset.id)?.visual.compactWidth ?? 360
  );
}

function migrateDefaultPresetText(presets: JourneyPreset[]): JourneyPreset[] {
  const defaultsById = new Map(defaultPresets.map((preset) => [preset.id, preset]));

  return presets.map((preset) => {
    const defaultPreset = defaultsById.get(preset.id);
    const legacyText = legacyDefaultText[preset.id];

    if (!defaultPreset) {
      return preset;
    }

    const shouldRefreshNodes = shouldRefreshDefaultNodes(preset);

    return {
      ...preset,
      name: legacyText?.names.includes(preset.name) ? defaultPreset.name : preset.name,
      description: legacyText?.descriptions.includes(preset.description)
        ? defaultPreset.description
        : preset.description,
      breaks: shouldRefreshNodes ? defaultPreset.breaks : preset.breaks,
      checkpoints: shouldRefreshNodes ? defaultPreset.checkpoints : preset.checkpoints,
      reminders: shouldRefreshNodes ? defaultPreset.reminders : preset.reminders,
      nodes: shouldRefreshNodes ? defaultPreset.nodes : preset.nodes,
    };
  });
}

function shouldRefreshDefaultNodes(preset: JourneyPreset) {
  const legacyIds = legacyDefaultNodeIds[preset.id];

  if (!legacyIds || !Array.isArray(preset.nodes) || preset.nodes.length === 0) {
    return false;
  }

  const nodeIds = preset.nodes.map((node) => node.id);
  const hasLegacyAbstractNode = nodeIds.some((id) => !["water", "stand"].includes(id));
  const onlyLegacyNodes = nodeIds.every((id) => legacyIds.includes(id));

  return hasLegacyAbstractNode && onlyLegacyNodes;
}

function inferLineId(preset: JourneyPreset) {
  if (preset.id === "vibe-coding" || preset.id === "deep-focus") {
    return "creation";
  }

  if (preset.visual.vehicle !== "train") {
    return "creation";
  }

  return "work";
}

function migrateReminderRule(rule: ReminderRule): ReminderRule {
  const kind = rule.kind === "stand" || rule.kind === "custom" ? rule.kind : "water";

  return {
    ...rule,
    id: kind === "custom" ? rule.id ?? crypto.randomUUID() : rule.id,
    kind,
    label: rule.label ?? defaultReminderLabel(kind),
    tone: normalizeNodeTone(rule.tone, defaultReminderTone(kind)),
  };
}

function migrateCheckpoint(checkpoint: Checkpoint): Checkpoint {
  return {
    ...checkpoint,
    tone: normalizeNodeTone(checkpoint.tone, "violet"),
  };
}

function migrateNodes(
  preset: JourneyPreset,
  checkpoints: Checkpoint[],
  reminders: ReminderRule[]
): JourneyNode[] {
  if (Array.isArray(preset.nodes)) {
    return preset.nodes.map((node) => ({
      ...node,
      id: node.id ?? crypto.randomUUID(),
      label: node.label ?? "节点",
      enabled: typeof node.enabled === "boolean" ? node.enabled : true,
      mode: node.mode === "recurring" ? "recurring" : "single",
      startsAt: clampTimeToService(node.startsAt, preset, preset.startsAt),
      endsAt: node.mode === "recurring"
        ? clampTimeToService(node.endsAt, preset, preset.endsAt)
        : node.endsAt,
      everyMinutes: node.mode === "recurring" ? normalizeNodeInterval(node.everyMinutes) : node.everyMinutes,
      notify: typeof node.notify === "boolean" ? node.notify : node.mode === "recurring",
      tone: normalizeNodeTone(node.tone, node.mode === "recurring" ? "mint" : "violet"),
    }));
  }

  return [
    ...checkpoints.map((item): JourneyNode => ({
      id: item.id,
      label: item.label,
      enabled: item.enabled,
      mode: "single",
      startsAt: item.at,
      notify: false,
      tone: normalizeNodeTone(item.tone, "violet"),
    })),
    ...reminders.map((item): JourneyNode => ({
      id: item.id ?? item.kind,
      label: defaultReminderLabel(item.kind, item.label),
      enabled: item.enabled,
      mode: "recurring",
      startsAt: preset.startsAt,
      endsAt: preset.endsAt,
      everyMinutes: normalizeNodeInterval(item.everyMinutes),
      notify: true,
      tone: normalizeNodeTone(item.tone, defaultReminderTone(item.kind)),
    })),
  ];
}

function defaultReminderLabel(kind: ReminderRule["kind"], label?: string) {
  if (label?.trim()) {
    return label;
  }

  return kind === "water" ? "喝水" : kind === "stand" ? "站立" : "提醒";
}

function defaultReminderTone(kind: ReminderRule["kind"]): NodeTone {
  return kind === "water" ? "mint" : kind === "stand" ? "sky" : "violet";
}

function normalizeNodeTone(value: NodeTone | undefined, fallback: NodeTone): NodeTone {
  return value && NODE_TONES.has(value) ? value : fallback;
}

function normalizeNodeInterval(value: number | undefined) {
  const interval = Number(value);
  return Number.isFinite(interval) ? Math.min(240, Math.max(5, Math.round(interval))) : 60;
}

function defaultScenery(mode: JourneyPreset["visual"]["mode"] | undefined) {
  return mode === "scenic" ? "low" : "off";
}

function defaultMotion(preset: JourneyPreset) {
  return preset.id === "night-run" || preset.id === "deep-focus" ? "quiet" : "normal";
}

function isWeatherReport(value: unknown): value is WeatherReport {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<WeatherReport>;

  return (
    typeof candidate.label === "string" &&
    candidate.label.trim().length > 0 &&
    typeof candidate.updatedAt === "string" &&
    Number.isFinite(Date.parse(candidate.updatedAt)) &&
    WEATHER_LAYERS.has(candidate.layer as WeatherLayer) &&
    isOptionalFiniteNumber(candidate.temperature) &&
    isOptionalFiniteNumber(candidate.weatherCode) &&
    isOptionalFiniteNumber(candidate.precipitation)
  );
}

function isOptionalFiniteNumber(value: unknown) {
  return value === undefined || (typeof value === "number" && Number.isFinite(value));
}
