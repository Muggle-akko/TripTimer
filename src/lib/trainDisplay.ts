import type {
  JourneyPreset,
  JourneySnapshot,
  NodeTone,
  TimelineEvent,
} from "../types";
import { formatClock } from "./time";
import { formatStationTime, nextJourneyStop } from "./station";

export const trainMessageInterval = 12000;

export const ledNodeColors: Record<NodeTone, string> = {
  mint: "#8bbda9",
  sky: "#80b0d0",
  amber: "#d4b077",
  violet: "#b3a0d3",
  rose: "#d29b88",
  slate: "#a3a3af",
};

export type TrainMessage = { id: string; text: string; tone?: NodeTone };

export function buildTrainMessages(
  preset: JourneyPreset,
  snapshot: JourneySnapshot,
  weatherText = "",
): TrainMessage[] {
  const next = nextJourneyStop(snapshot);
  const messages: TrainMessage[] = [];
  if (snapshot.state === "complete") {
    messages.push({ id: "arrived", text: "已抵达 · 这一程，辛苦了" });
    messages.push({
      id: "next-departure",
      text: `下一班 ${formatStationTime(next.minute, snapshot.nowMinute)} 发车`,
    });
  } else if (snapshot.state === "upcoming") {
    messages.push({
      id: "departure",
      text: `${formatStationTime(snapshot.startMinute, snapshot.nowMinute)} 准点发车`,
    });
  } else if (snapshot.activeBreak) {
    messages.push({
      id: "resting",
      text: `停靠 ${snapshot.activeBreak.label.trim() || "休息站"} · ${snapshot.activeBreak.endsAt} 继续`,
    });
    if (next.kind === "reminder") {
      messages.push({
        id: "reminder",
        text: `下一站 ${next.label} · ${formatStationTime(next.minute, snapshot.nowMinute)}`,
        tone: snapshot.nextReminder?.tone,
      });
    }
  } else {
    messages.push({
      id: "next-stop",
      text: `下一站 ${next.label} · ${formatStationTime(next.minute, snapshot.nowMinute)}`,
      tone: next.kind === "reminder" ? snapshot.nextReminder?.tone : undefined,
    });
  }
  if (snapshot.state !== "complete") {
    if (snapshot.nextBreak && next.kind !== "break") {
      messages.push({
        id: "break",
        text: `${snapshot.nextBreak.startsAt} 停靠 ${snapshot.nextBreak.label.trim() || "休息站"}`,
      });
    }
    messages.push({
      id: "service",
      text: `${preset.startsAt} 发车 · 现在 ${formatClock(Math.floor(snapshot.nowMinute))}`,
    });
  }
  if (hasUrgentTrainNotice(snapshot) && next.kind === "reminder") {
    messages.sort(
      (a, b) => Number(b.id === "reminder") - Number(a.id === "reminder"),
    );
  }
  if (weatherText.trim())
    messages.push({ id: "weather", text: weatherText.trim() });
  return messages.filter(
    (message, index, all) =>
      all.findIndex((item) => item.text === message.text) === index,
  );
}

export function hasUrgentTrainNotice(snapshot: JourneySnapshot) {
  if (snapshot.state === "complete") return false;
  const next = nextJourneyStop(snapshot);
  return (
    next.minute >= snapshot.nowMinute && next.minute - snapshot.nowMinute <= 1
  );
}

export type LedEventGroup = {
  id: string;
  position: number;
  events: TimelineEvent[];
};

export function groupLedEvents(
  events: TimelineEvent[],
  width: number,
): LedEventGroup[] {
  const groups: LedEventGroup[] = [];
  const safeWidth = Math.max(1, width);
  for (const event of [...events].sort((a, b) => a.position - b.position)) {
    const previous = groups[groups.length - 1];
    const center = Math.max(
      10,
      Math.min(safeWidth - 10, event.position * safeWidth),
    );
    if (previous && center - previous.position * safeWidth < 20) {
      previous.events.push(event);
      previous.id += `|${event.id}`;
    } else {
      groups.push({
        id: event.id,
        position: center / safeWidth,
        events: [event],
      });
    }
  }
  return groups;
}

export function describeLedEvent(
  event: TimelineEvent,
  snapshot: JourneySnapshot,
) {
  const duration = snapshot.endMinute - snapshot.startMinute;
  const minute =
    event.minute ?? snapshot.startMinute + event.position * duration;
  const time = formatStationTime(minute, snapshot.nowMinute);
  const until =
    event.rangeEnd === undefined
      ? ""
      : `–${formatClock(snapshot.startMinute + event.rangeEnd * duration)}`;
  return `${event.label} · ${time}${until}`;
}
