import type { JourneyPreset, JourneySnapshot } from "../types";
import { formatClock, parseTime } from "./time";

export type StationService = {
  preset: JourneyPreset;
  snapshot: JourneySnapshot;
  code: string;
  displayName: string;
  lineName: string;
};

export type JourneyStop = {
  kind: "departure" | "arrival" | "break" | "resume" | "reminder";
  label: string;
  minute: number;
};

export function isWorkdayService(name: string) {
  return /工作日|上班|下班/.test(name);
}

export function journeyCountdown(snapshot: JourneySnapshot) {
  const target =
    snapshot.state === "upcoming" ? snapshot.startMinute : snapshot.endMinute;
  const seconds = Math.max(0, Math.round((target - snapshot.nowMinute) * 60));

  return {
    hours: String(Math.floor(seconds / 3600)).padStart(2, "0"),
    minutes: String(Math.floor((seconds % 3600) / 60)).padStart(2, "0"),
    seconds: String(seconds % 60).padStart(2, "0"),
    totalSeconds: seconds,
  };
}

export function formatMinutesRemaining(minutes: number) {
  const value = Math.max(0, Math.ceil(minutes));
  const hours = Math.floor(value / 60);
  const remainder = value % 60;
  if (value === 0) return "即将";
  if (hours === 0) return value + " 分钟";
  return hours + " 小时" + (remainder ? " " + remainder + " 分钟" : "");
}

export function formatStationTime(minute: number, nowMinute: number) {
  const daysAhead = Math.floor(minute / 1440) - Math.floor(nowMinute / 1440);
  return (daysAhead > 0 ? "明日 " : "") + formatClock(minute);
}

function serviceMinute(clock: string, snapshot: JourneySnapshot) {
  const minute = parseTime(clock);
  return snapshot.endMinute >= 1440 && minute < snapshot.startMinute
    ? minute + 1440
    : minute;
}

export function nextJourneyStop(snapshot: JourneySnapshot): JourneyStop {
  if (snapshot.state === "upcoming") {
    return {
      kind: "departure",
      label: "准点发车",
      minute: snapshot.startMinute,
    };
  }
  if (snapshot.state === "complete") {
    return {
      kind: "departure",
      label: "下一班发车",
      minute: snapshot.startMinute + 1440,
    };
  }

  const candidates: JourneyStop[] = [];
  if (snapshot.activeBreak) {
    candidates.push({
      kind: "resume",
      label: (snapshot.activeBreak.label.trim() || "停靠站") + "结束",
      minute: serviceMinute(snapshot.activeBreak.endsAt, snapshot),
    });
  } else if (snapshot.nextBreak) {
    candidates.push({
      kind: "break",
      label: snapshot.nextBreak.label.trim() || "停靠站",
      minute: serviceMinute(snapshot.nextBreak.startsAt, snapshot),
    });
  }
  if (
    snapshot.nextReminder &&
    snapshot.nextReminder.dueAtMinute < snapshot.endMinute
  ) {
    candidates.push({
      kind: "reminder",
      label: snapshot.nextReminder.label.trim() || "提醒",
      minute: snapshot.nextReminder.dueAtMinute,
    });
  }
  candidates.push({
    kind: "arrival",
    label: "抵达终点",
    minute: snapshot.endMinute,
  });
  return candidates
    .filter((stop) => stop.minute >= snapshot.nowMinute)
    .sort((a, b) => a.minute - b.minute)[0];
}

export function sortStationServices(services: StationService[]) {
  const rank = { active: 0, resting: 0, upcoming: 1, complete: 2 };
  return [...services].sort(
    (a, b) =>
      rank[a.snapshot.state] - rank[b.snapshot.state] ||
      a.snapshot.startMinute - b.snapshot.startMinute,
  );
}
