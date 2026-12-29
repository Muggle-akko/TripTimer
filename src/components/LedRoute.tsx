import { Train } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { JourneySnapshot } from "../types";
import {
  describeLedEvent,
  groupLedEvents,
  ledNodeColors,
} from "../lib/trainDisplay";

export function LedRoute({
  snapshot,
  compact = false,
  vehicle = "train",
  children,
}: {
  snapshot: JourneySnapshot;
  compact?: boolean;
  vehicle?: "train" | "dot";
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [selected, setSelected] = useState<string | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    setWidth(element.clientWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const groups = groupLedEvents(snapshot.events, width);
  const active = groups.find((group) => group.id === selected);
  const popover = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = popover.current;
    if (element && compact) {
      element.style.pointerEvents =
        element.scrollHeight > element.clientHeight ? "auto" : "none";
    }
  }, [active?.id, compact, width]);
  useEffect(() => {
    if (!selected) return;
    const timer = compact
      ? window.setTimeout(() => setSelected(null), 6000)
      : undefined;
    const dismiss = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setSelected(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setSelected(null);
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [compact, selected]);
  const count = Math.max(28, Math.min(100, Math.round(width / 5.6)));
  return (
    <div
      className="led-route"
      data-compact={compact}
      data-state={snapshot.state}
      ref={ref}
      aria-label="班次线路"
    >
      {children ? (
        <div className="led-route-scenery" aria-hidden="true">
          {children}
        </div>
      ) : null}
      <div className="led-progress-lamps" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => {
          const position = index / (count - 1);
          const inBreak = snapshot.events.some(
            (event) =>
              event.type === "break" &&
              position > event.position &&
              position < (event.rangeEnd ?? event.position),
          );
          return (
            <i
              key={index}
              data-lit={position <= snapshot.vehiclePosition}
              data-break={inBreak}
            />
          );
        })}
      </div>
      {!compact ? (
        <span
          className="led-vehicle"
          data-vehicle={vehicle}
          style={{
            left: `clamp(8px, ${snapshot.vehiclePosition * 100}%, calc(100% - 8px))`,
          }}
          aria-hidden="true"
        >
          {vehicle === "train" ? <Train size={17} /> : <i />}
        </span>
      ) : null}
      {groups.map((group) => (
        <button
          type="button"
          className="led-event-pin"
          key={group.id}
          aria-label={group.events
            .map((event) => describeLedEvent(event, snapshot))
            .join("；")}
          title={group.events
            .map((event) => describeLedEvent(event, snapshot))
            .join("\n")}
          aria-expanded={active?.id === group.id}
          style={{ left: `${group.position * 100}%` }}
          onClick={(event) => {
            event.stopPropagation();
            setSelected(selected === group.id ? null : group.id);
          }}
        >
          {group.events.slice(0, 4).map((event) => (
            <i
              key={event.id}
              data-past={
                event.type === "break"
                  ? (event.rangeEnd ?? 1) <= snapshot.wallProgress
                  : (event.minute ?? Infinity) < snapshot.nowMinute
              }
              style={
                {
                  "--event-color":
                    event.type === "break"
                      ? "#94949e"
                      : ledNodeColors[event.tone ?? "violet"],
                } as CSSProperties
              }
            />
          ))}
          {group.events.length > 4 ? (
            <span className="led-event-more">+</span>
          ) : null}
        </button>
      ))}
      {active ? (
        <div
          className="led-route-popover"
          ref={popover}
          role="status"
          data-no-drag
          style={{
            left: `clamp(90px, ${active.position * 100}%, calc(100% - 90px))`,
          }}
          onClick={(event) => event.stopPropagation()}
        >
          {active.events.map((event) => (
            <span key={event.id}>
              <i
                style={{
                  background:
                    event.type === "break"
                      ? "#94949e"
                      : ledNodeColors[event.tone ?? "violet"],
                }}
              />
              {describeLedEvent(event, snapshot)}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
