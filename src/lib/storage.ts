import { defaultPresets } from "../data/defaultPresets";
import { JourneyPreset } from "../types";

const STORAGE_KEY = "time-journey.presets.v1";
const SELECTED_PRESET_KEY = "time-journey.selectedPreset.v1";

export function loadPresets(): JourneyPreset[] {
  const rawValue = window.localStorage.getItem(STORAGE_KEY);

  if (!rawValue) {
    return defaultPresets;
  }

  try {
    const parsed = JSON.parse(rawValue) as JourneyPreset[];
    return parsed.length > 0 ? parsed : defaultPresets;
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
