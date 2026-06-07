import { defaultPresets } from "../data/defaultPresets";
import { JourneyPreset } from "../types";

const STORAGE_KEY = "time-journey.presets.v1";
const SELECTED_PRESET_KEY = "time-journey.selectedPreset.v1";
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
    return parsed.length > 0 ? migrateDefaultPresetText(parsed) : defaultPresets;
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
