import { defaultLines, defaultPresets } from "../data/defaultPresets";
import { Checkpoint, JourneyLine, JourneyPreset, NodeTone, ReminderRule } from "../types";
import type { WeatherLayer, WeatherReport } from "./weather";

const STORAGE_KEY = "time-journey.presets.v1";
const SELECTED_PRESET_KEY = "time-journey.selectedPreset.v1";
const LINES_STORAGE_KEY = "time-journey.lines.v1";
const SELECTED_LINE_KEY = "time-journey.selectedLine.v1";
const EXPANDED_STATE_KEY = "time-journey.isExpanded.v1";
const DESKTOP_POSITION_KEY = "time-journey.desktopPosition.v1";
const WEATHER_REPORT_KEY = "time-journey.weatherReport.v1";
const WEATHER_REPORT_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const WEATHER_LAYERS = new Set<WeatherLayer>(["clear", "cloud", "fog", "rain", "snow"]);
const NODE_TONES = new Set<NodeTone>(["mint", "sky", "amber", "violet", "rose", "slate"]);

export type DesktopWindowPosition = {
  x: number;
  y: number;
};

const legacyDefaultText: Record<string, { descriptions: string[]; names: string[] }> = {
  "deep-focus": {
    names: ["深度专注"],
    descriptions: ["90 分钟高密度专注，中间短暂停靠。"],
  },
  "vibe-coding": {
    names: ["Vibe Coding"],
    descriptions: ["一个夜间项目冲刺，留出短休息。"],
  },
  workday: {
    names: ["工作日列车"],
    descriptions: ["9:00 到 18:00，中午停靠休息站。"],
  },
};

export function loadPresets(): JourneyPreset[] {
  const rawValue = window.localStorage.getItem(STORAGE_KEY);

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
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
}

export function loadSelectedPresetId(): string | null {
  return window.localStorage.getItem(SELECTED_PRESET_KEY);
}

export function saveSelectedPresetId(id: string) {
  window.localStorage.setItem(SELECTED_PRESET_KEY, id);
}

export function loadLines(): JourneyLine[] {
  const rawValue = window.localStorage.getItem(LINES_STORAGE_KEY);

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
  window.localStorage.setItem(LINES_STORAGE_KEY, JSON.stringify(lines));
}

export function loadSelectedLineId(): string | null {
  return window.localStorage.getItem(SELECTED_LINE_KEY);
}

export function saveSelectedLineId(id: string) {
  window.localStorage.setItem(SELECTED_LINE_KEY, id);
}

export function loadExpandedState(): boolean {
  return window.localStorage.getItem(EXPANDED_STATE_KEY) === "true";
}

export function saveExpandedState(isExpanded: boolean) {
  window.localStorage.setItem(EXPANDED_STATE_KEY, String(isExpanded));
}

export function loadDesktopWindowPosition(): DesktopWindowPosition | null {
  const rawValue = window.localStorage.getItem(DESKTOP_POSITION_KEY);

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
  window.localStorage.setItem(DESKTOP_POSITION_KEY, JSON.stringify(position));
}

export function loadWeatherReport(): WeatherReport | null {
  const rawValue = window.localStorage.getItem(WEATHER_REPORT_KEY);

  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as unknown;

    if (!isWeatherReport(parsed)) {
      window.localStorage.removeItem(WEATHER_REPORT_KEY);
      return null;
    }

    const updatedAt = Date.parse(parsed.updatedAt);

    if (Date.now() - updatedAt > WEATHER_REPORT_MAX_AGE_MS) {
      window.localStorage.removeItem(WEATHER_REPORT_KEY);
      return null;
    }

    return parsed;
  } catch {
    window.localStorage.removeItem(WEATHER_REPORT_KEY);
    return null;
  }
}

export function saveWeatherReport(report: WeatherReport) {
  window.localStorage.setItem(WEATHER_REPORT_KEY, JSON.stringify(report));
}

export function clearWeatherReport() {
  window.localStorage.removeItem(WEATHER_REPORT_KEY);
}

function migratePresets(presets: JourneyPreset[]): JourneyPreset[] {
  return migrateDefaultPresetText(presets).map((preset) => ({
    ...preset,
    lineId: preset.lineId ?? inferLineId(preset),
    checkpoints: (preset.checkpoints ?? []).map(migrateCheckpoint),
    reminders: preset.reminders.map(migrateReminderRule),
    visual: {
      ...preset.visual,
      mode: preset.visual.mode ?? "rail",
      weather: preset.visual.weather ?? "off",
      scenery: preset.visual.scenery ?? defaultScenery(preset.visual.mode),
      motion: preset.visual.motion ?? defaultMotion(preset),
    },
  }));
}

function migrateDefaultPresetText(presets: JourneyPreset[]): JourneyPreset[] {
  const defaultsById = new Map(defaultPresets.map((preset) => [preset.id, preset]));

  return presets.map((preset) => {
    const defaultPreset = defaultsById.get(preset.id);
    const legacyText = legacyDefaultText[preset.id];

    if (!defaultPreset || !legacyText) {
      return preset;
    }

    return {
      ...preset,
      name: legacyText.names.includes(preset.name) ? defaultPreset.name : preset.name,
      description: legacyText.descriptions.includes(preset.description)
        ? defaultPreset.description
        : preset.description,
    };
  });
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

function defaultReminderLabel(kind: JourneyPreset["reminders"][number]["kind"]) {
  return kind === "water" ? "喝水" : kind === "stand" ? "站立" : "提醒";
}

function defaultReminderTone(kind: JourneyPreset["reminders"][number]["kind"]): NodeTone {
  return kind === "water" ? "mint" : kind === "stand" ? "sky" : "violet";
}

function normalizeNodeTone(value: NodeTone | undefined, fallback: NodeTone): NodeTone {
  return value && NODE_TONES.has(value) ? value : fallback;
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
