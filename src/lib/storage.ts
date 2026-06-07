import { defaultLines, defaultPresets } from "../data/defaultPresets";
import { JourneyLine, JourneyPreset } from "../types";

const STORAGE_KEY = "time-journey.presets.v1";
const SELECTED_PRESET_KEY = "time-journey.selectedPreset.v1";
const LINES_STORAGE_KEY = "time-journey.lines.v1";
const SELECTED_LINE_KEY = "time-journey.selectedLine.v1";
const EXPANDED_STATE_KEY = "time-journey.isExpanded.v1";
const DESKTOP_POSITION_KEY = "time-journey.desktopPosition.v1";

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

function migratePresets(presets: JourneyPreset[]): JourneyPreset[] {
  return migrateDefaultPresetText(presets).map((preset) => ({
    ...preset,
    lineId: preset.lineId ?? inferLineId(preset),
    checkpoints: preset.checkpoints ?? [],
    reminders: preset.reminders.map((rule) => ({
      ...rule,
      label: rule.label ?? defaultReminderLabel(rule.kind),
    })),
    visual: {
      ...preset.visual,
      mode: preset.visual.mode ?? "rail",
      weather: preset.visual.weather ?? "off",
      scenery: preset.visual.scenery ?? defaultScenery(preset.visual.mode),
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

function defaultReminderLabel(kind: JourneyPreset["reminders"][number]["kind"]) {
  return kind === "water" ? "喝水" : "站立";
}

function defaultScenery(mode: JourneyPreset["visual"]["mode"] | undefined) {
  return mode === "scenic" ? "low" : "off";
}
