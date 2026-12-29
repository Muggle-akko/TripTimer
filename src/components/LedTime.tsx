import type { JourneySnapshot } from "../types";
import { journeyCountdown } from "../lib/station";

export function LedTime({
  snapshot,
  compact = false,
  workday = false,
}: {
  snapshot: JourneySnapshot;
  compact?: boolean;
  workday?: boolean;
}) {
  const time = journeyCountdown(snapshot);
  const waiting = snapshot.state === "upcoming";
  const arrived = snapshot.state === "complete";
  const target = waiting ? "发车" : workday ? "下班" : "到站";
  const label = arrived
    ? "已抵达"
    : `距离${target} ${time.hours} 小时 ${time.minutes} 分 ${time.seconds} 秒`;
  if (compact) {
    const finalMinute = time.totalSeconds < 60;
    return (
      <span
        className="led-time led-time-compact"
        role="timer"
        aria-label={label}
      >
        {arrived ? (
          <strong>已抵达</strong>
        ) : (
          <span className="led-digits">
            {finalMinute ? time.seconds : `${time.hours}:${time.minutes}`}
          </span>
        )}
        <small>
          {arrived
            ? "行程结束"
            : `距${target} · ${finalMinute ? "秒" : "时分"}`}
        </small>
      </span>
    );
  }
  return (
    <div className="led-time" role="timer" aria-label={label}>
      <span className="led-time-unit">
        <span className="led-digits">{time.hours}</span>
        <small>时</small>
      </span>
      <span className="led-digits led-time-colon">:</span>
      <span className="led-time-unit">
        <span className="led-digits">{time.minutes}</span>
        <small>分</small>
      </span>
      <span className="led-digits led-time-colon">:</span>
      <span className="led-time-unit">
        <span className="led-digits">{time.seconds}</span>
        <small>秒</small>
      </span>
    </div>
  );
}
