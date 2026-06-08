import type { BreakWindow } from "../types";

const fallbackStopLabel = "停靠站";

export function formatStopLabel(label: string): string {
  return label.trim() || fallbackStopLabel;
}

export function formatActiveBreakText(
  breakWindow: Pick<BreakWindow, "endsAt" | "label">
): string {
  const label = formatStopLabel(breakWindow.label);
  const endsAt = breakWindow.endsAt.trim();

  return endsAt ? `${label} 停靠至 ${endsAt}` : `${label} 停靠中`;
}

export function formatNextBreakText(
  breakWindow: Pick<BreakWindow, "label" | "startsAt">
): string {
  const label = formatStopLabel(breakWindow.label);
  const startsAt = breakWindow.startsAt.trim();

  return startsAt ? `下一站 ${label} ${startsAt}` : `下一站 ${label}`;
}
