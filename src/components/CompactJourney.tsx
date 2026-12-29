import { Train } from "lucide-react";
import {
  useEffect,
  useState,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import type { JourneyPreset, JourneySnapshot } from "../types";
import {
  buildTrainMessages,
  hasUrgentTrainNotice,
  ledNodeColors,
  trainMessageInterval,
} from "../lib/trainDisplay";
import { isWorkdayService } from "../lib/station";
import { LedTime } from "./LedTime";

export function CompactJourney({
  preset,
  snapshot,
  name,
  code,
  weatherText,
  route,
  onExpand,
  onDragGesture,
}: {
  preset: JourneyPreset;
  snapshot: JourneySnapshot;
  name: string;
  code: string;
  weatherText: string;
  route: ReactNode;
  onExpand: () => void;
  onDragGesture?: MouseEventHandler<HTMLElement>;
}) {
  const workday = isWorkdayService(name);
  const messages = buildTrainMessages(preset, snapshot, weatherText);
  const signature = messages
    .map((message) => `${message.id}:${message.text}`)
    .join("|");
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const quiet = preset.visual.motion === "quiet" || reduceMotion;
  const urgent = hasUrgentTrainNotice(snapshot);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReduceMotion(media.matches);
    const onVisibility = () => setVisible(!document.hidden);
    media.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      media.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  useEffect(() => {
    setIndex(0);
  }, [signature]);
  useEffect(() => {
    if (
      quiet ||
      hovered ||
      focused ||
      !visible ||
      urgent ||
      messages.length < 2
    )
      return;
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % messages.length),
      trainMessageInterval,
    );
    return () => window.clearInterval(timer);
  }, [signature, messages.length, quiet, hovered, focused, visible, urgent]);
  const message = messages[quiet || urgent ? 0 : index % messages.length];
  return (
    <div
      className="led-compact"
      data-motion={quiet ? "quiet" : "normal"}
      onMouseDown={onDragGesture}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setFocused(false);
      }}
    >
      <div
        className="compact-summary"
        role="button"
        tabIndex={0}
        aria-label="展开班次岛"
        aria-expanded="false"
        onClick={onExpand}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onExpand();
          }
        }}
      >
        <span className="compact-service-icon" aria-hidden="true">
          {preset.visual.vehicle === "train" ? <Train size={22} /> : <i />}
        </span>
        <div className="compact-service-copy">
          <div className="compact-service-title">
            <strong>{name}</strong>
            <span title={code}>
              · {snapshot.endMinute >= 1440 ? "次日 " : ""}
              {preset.endsAt} {workday ? "下班" : "到站"}
            </span>
          </div>
          <div
            className="compact-info-window"
            aria-live="off"
            title={messages.map((item) => item.text).join("\n")}
          >
            <span
              className="compact-info-line"
              key={`${message.id}:${message.text}`}
              data-message={message.id}
            >
              <i
                aria-hidden="true"
                style={{
                  background: message.tone
                    ? ledNodeColors[message.tone]
                    : undefined,
                }}
              />
              {message.text}
            </span>
          </div>
        </div>
        <LedTime snapshot={snapshot} compact workday={workday} />
      </div>
      {route}
    </div>
  );
}
