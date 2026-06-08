import type { BreakWindow, JourneyPreset } from "../types";

const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const dayMinutes = 24 * 60;
export const defaultBreakDurationMinutes = 15;
export const defaultServiceDurationMinutes = 90;
export const defaultServiceStart = "09:00";
export const maxServiceMinutes = dayMinutes - 1;

type ServiceTimeRange = Pick<JourneyPreset, "endsAt" | "startsAt">;

export function isClockString(value: string | null | undefined): value is string {
  return Boolean(value && clockPattern.test(value));
}

export function safeServiceStart(startsAt: string | null | undefined): string {
  return isClockString(startsAt) ? startsAt : defaultServiceStart;
}

export function formatClockMinute(totalMinutes: number): string {
  const minutesInDay = ((Math.round(totalMinutes) % dayMinutes) + dayMinutes) % dayMinutes;
  const hour = Math.floor(minutesInDay / 60);
  const minute = minutesInDay % 60;

  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

export function parseClockMinute(value: string): number {
  if (!isClockString(value)) {
    return 0;
  }

  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function normalizeServiceEnd(startsAt: string, endsAt: string): string {
  const safeStartsAt = safeServiceStart(startsAt);
  const safeEndsAt = isClockString(endsAt)
    ? endsAt
    : formatClockMinute(parseClockMinute(safeStartsAt) + defaultServiceDurationMinutes);

  if (safeStartsAt !== safeEndsAt) {
    return safeEndsAt;
  }

  return formatClockMinute(parseClockMinute(safeStartsAt) + maxServiceMinutes);
}

export function serviceDurationMinutes(preset: ServiceTimeRange): number {
  const startsAt = safeServiceStart(preset.startsAt);
  const endsAt = normalizeServiceEnd(startsAt, preset.endsAt);
  const startMinute = parseClockMinute(startsAt);
  const endMinute = parseClockMinute(endsAt);
  const duration = endMinute > startMinute ? endMinute - startMinute : endMinute + dayMinutes - startMinute;

  return duration === 0 ? maxServiceMinutes : Math.min(maxServiceMinutes, duration);
}

export function clampTimeToService(
  value: string | null | undefined,
  preset: ServiceTimeRange,
  fallbackValue = safeServiceStart(preset.startsAt)
): string {
  const startsAt = safeServiceStart(preset.startsAt);
  const candidate = isClockString(value)
    ? value
    : isClockString(fallbackValue)
      ? fallbackValue
      : startsAt;
  const startMinute = parseClockMinute(startsAt);
  const endMinute = startMinute + serviceDurationMinutes(preset);
  let minute = parseClockMinute(candidate);

  if (minute < startMinute) {
    minute += dayMinutes;
  }

  return formatClockMinute(Math.min(endMinute, Math.max(startMinute, minute)));
}

export function repairServiceTimes(preset: ServiceTimeRange): ServiceTimeRange {
  const startsAt = safeServiceStart(preset.startsAt);
  const endsAt = normalizeServiceEnd(startsAt, preset.endsAt);

  return { startsAt, endsAt };
}

export function repairBreakTimes(
  item: Pick<BreakWindow, "endsAt" | "startsAt">,
  preset: ServiceTimeRange
): Pick<BreakWindow, "endsAt" | "startsAt"> {
  const startsAt = isClockString(item.startsAt) ? item.startsAt : safeServiceStart(preset.startsAt);
  let endsAt = isClockString(item.endsAt)
    ? item.endsAt
    : formatClockMinute(parseClockMinute(startsAt) + defaultBreakDurationMinutes);

  if (startsAt === endsAt) {
    endsAt = formatClockMinute(parseClockMinute(startsAt) + defaultBreakDurationMinutes);
  }

  return { startsAt, endsAt };
}

export function repairNodeTimeDraft({
  currentValue,
  fallbackValue,
  preset,
  value,
}: {
  currentValue?: string;
  fallbackValue?: string;
  preset: ServiceTimeRange;
  value: string;
}): string {
  const fallback = isClockString(currentValue)
    ? currentValue
    : isClockString(fallbackValue)
      ? fallbackValue
      : safeServiceStart(preset.startsAt);

  return clampTimeToService(isClockString(value) ? value : fallback, preset);
}
