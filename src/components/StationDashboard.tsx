import {
  ArrowRight,
  Bell,
  Check,
  ChevronUp,
  Coffee,
  Droplets,
  Eye,
  Plus,
  Train,
  UserRound,
} from "lucide-react";
import type { CSSProperties, MouseEventHandler, ReactNode } from "react";
import { LedTime } from "./LedTime";
import type { BreakWindow, JourneyNode } from "../types";
import { formatClock } from "../lib/time";
import {
  formatMinutesRemaining,
  formatStationTime,
  isWorkdayService,
  nextJourneyStop,
  sortStationServices,
  type StationService,
} from "../lib/station";

const stateLabels = {
  upcoming: "待发车",
  active: "行进中",
  resting: "停靠中",
  complete: "已抵达",
};

type StationDashboardProps = {
  now: Date;
  service: StationService;
  services: StationService[];
  route: ReactNode;
  actions: ReactNode;
  weather: ReactNode;
  notificationsEnabled: boolean;
  onCollapse: () => void;
  onSelectService: (id: string) => void;
  onCreateService: () => void;
  onOpenReminders: () => void;
  onToggleBreak: (item: BreakWindow) => void;
  onToggleNode: (node: JourneyNode) => void;
  onDragGesture?: MouseEventHandler<HTMLElement>;
};

function ReminderIcon({ label }: { label: string }) {
  if (/喝水|补水|water/i.test(label)) return <Droplets size={15} />;
  if (/站立|伸展|stand/i.test(label)) return <UserRound size={15} />;
  if (/护眼|eye/i.test(label)) return <Eye size={15} />;
  return <Bell size={15} />;
}

export function StationDashboard({
  now,
  service,
  services,
  route,
  actions,
  weather,
  notificationsEnabled,
  onCollapse,
  onSelectService,
  onCreateService,
  onOpenReminders,
  onToggleBreak,
  onToggleNode,
  onDragGesture,
}: StationDashboardProps) {
  const { preset, snapshot, displayName, code, lineName } = service;
  const workday = isWorkdayService(displayName);
  const nextStop = nextJourneyStop(snapshot);
  const stopRemaining = formatMinutesRemaining(
    nextStop.minute - snapshot.nowMinute,
  );
  const progress = Math.floor(snapshot.effectiveProgress * 100);
  const activeCount = services.filter(
    (item) =>
      item.snapshot.state === "active" || item.snapshot.state === "resting",
  ).length;
  const reminders = preset.nodes.filter((node) => node.notify);
  const dateLabel = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(now);
  const clock = formatClock(now.getHours() * 60 + now.getMinutes());
  const currentMessage = snapshot.activeBreak
    ? `${snapshot.activeBreak.label.trim() || "停靠站"} · ${snapshot.activeBreak.endsAt} 继续`
    : snapshot.state === "upcoming"
      ? "到点自动发车"
      : snapshot.state === "complete"
        ? "这一程，辛苦了"
        : snapshot.nextBreak
          ? `${snapshot.nextBreak.startsAt} · ${snapshot.nextBreak.label || "停靠站"}`
          : "直达终点";

  return (
    <div className="station-dashboard">
      <header className="station-header" onMouseDown={onDragGesture}>
        <span className="station-brand">
          <Train size={17} strokeWidth={1.6} />
          Time Journey
        </span>
        <span className="station-date">{dateLabel}</span>
        <button
          type="button"
          className="station-icon-button"
          aria-label="收起班次岛"
          aria-expanded="true"
          onClick={onCollapse}
          title="收起为悬浮小窗"
        >
          <ChevronUp size={18} />
        </button>
      </header>

      <div className="station-body">
        <section className="station-journey" aria-label="当前班次">
          <div className="station-service-heading">
            <div className="station-service-identity">
              <div className="station-line">
                <span className="station-line-mark" />
                <span className="station-line-name">{lineName}</span>
                <span className="station-service-code">{code}</span>
              </div>
              <h1>{displayName}</h1>
            </div>
            <span className="station-state" data-state={snapshot.state}>
              <i />
              {stateLabels[snapshot.state]}
            </span>
          </div>

          <div className="led-panel">
            <div className="station-countdown-heading">
              <span>
                {snapshot.state === "upcoming"
                  ? "距离发车"
                  : snapshot.state === "complete"
                    ? "今日旅程已完成"
                    : workday
                      ? "距离下班"
                      : "距离到站"}
              </span>
              <span className="station-clock">
                现在 <time>{clock}</time>
              </span>
            </div>
            {snapshot.state === "complete" ? (
              <div className="station-arrived">
                <Check size={30} /> 已抵达
              </div>
            ) : (
              <LedTime snapshot={snapshot} workday={workday} />
            )}

            <div className="station-route" aria-label="列车线路">
              <div className="station-route-times">
                <span>
                  <time>{preset.startsAt}</time>
                  <small>{workday ? "上班" : "发车"}</small>
                </span>
                <span>
                  <small>
                    {snapshot.endMinute >= 1440 ? "次日" : ""}
                    {workday ? "下班" : "到站"}
                  </small>
                  <time>{preset.endsAt}</time>
                </span>
              </div>
              {route}
              <div className="station-route-caption">
                <span>{currentMessage}</span>
                <span>
                  专注进度 <b>{progress}%</b>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="station-next-stop" aria-label="下一站">
          <span className="station-next-icon">
            {nextStop.kind === "break" || nextStop.kind === "resume" ? (
              <Coffee size={20} />
            ) : nextStop.kind === "reminder" ? (
              <ReminderIcon label={nextStop.label} />
            ) : (
              <Train size={20} />
            )}
          </span>
          <div className="station-next-copy">
            <small>
              {snapshot.state === "complete" ? "下次出发" : "下一站"}
            </small>
            <strong>{nextStop.label}</strong>
          </div>
          <div className="station-next-time">
            <time>
              {formatStationTime(nextStop.minute, snapshot.nowMinute)}
            </time>
            <small>
              {stopRemaining === "即将" ? "即将到达" : stopRemaining + "后"}
            </small>
          </div>
        </section>

        <section className="station-reminders" aria-label="沿途提醒">
          <div className="station-section-heading">
            <h2>沿途提醒</h2>
            {!notificationsEnabled && (
              <span className="station-running-count">系统通知已关</span>
            )}
            <button
              type="button"
              className="station-text-button"
              onClick={onOpenReminders}
              aria-label="管理沿途提醒"
            >
              设置 <ArrowRight size={13} />
            </button>
          </div>
          {reminders.length || preset.breaks.length ? (
            <div className="station-reminder-switches">
              {preset.breaks.map((item) => (
                <button
                  className="station-reminder-toggle"
                  key={`break-${item.id}`}
                  type="button"
                  aria-label={`${item.label || "停靠站"}开始提醒`}
                  aria-pressed={Boolean(item.notify)}
                  data-enabled={Boolean(item.notify)}
                  title={`${item.startsAt} ${item.label || "停靠站"} · ${item.notify ? "关闭" : "开启"}停靠提醒`}
                  onClick={() => onToggleBreak(item)}
                >
                  <Coffee size={15} />
                  <span>{item.label.trim().replace(/站$/, "") || "休息"}</span>
                  <i aria-hidden="true">
                    {item.notify ? <Check size={11} /> : null}
                  </i>
                </button>
              ))}
              {reminders.map((node) => (
                <button
                  type="button"
                  className="station-reminder-toggle"
                  key={node.id}
                  data-enabled={node.enabled}
                  aria-pressed={node.enabled}
                  aria-label={(node.label.trim() || "提醒") + "提醒"}
                  onClick={() => onToggleNode(node)}
                  title={
                    (node.label.trim() || "提醒") +
                    " · " +
                    (node.mode === "recurring"
                      ? "每 " + node.everyMinutes + " 分钟"
                      : node.startsAt) +
                    (node.enabled ? " · 点击暂停" : " · 点击启用") +
                    (notificationsEnabled ? "" : " · 系统通知当前关闭")
                  }
                >
                  <ReminderIcon label={node.label} />
                  <span>{node.label.trim() || "提醒"}</span>
                  <i aria-hidden="true">
                    {node.enabled ? <Check size={10} strokeWidth={3} /> : null}
                  </i>
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              className="station-empty-reminders"
              onClick={onOpenReminders}
            >
              <Plus size={15} />
              添加喝水、站立或自定义提醒
            </button>
          )}
        </section>

        <section className="station-services" aria-label="今日班次">
          <div className="station-section-heading">
            <h2>
              今日班次 <span>{services.length}</span>
            </h2>
            <span className="station-running-count">
              {activeCount} 班运行中
            </span>
            <button
              type="button"
              className="station-icon-button"
              aria-label="新建班次"
              title="新建班次"
              onClick={onCreateService}
            >
              <Plus size={16} />
            </button>
          </div>
          <div className="station-service-list">
            {sortStationServices(services).map((item) => {
              const selected = item.preset.id === preset.id;
              const percent = Math.floor(item.snapshot.effectiveProgress * 100);
              const isRunning =
                item.snapshot.state === "active" ||
                item.snapshot.state === "resting";
              return (
                <button
                  type="button"
                  className="station-service-row"
                  key={item.preset.id}
                  data-selected={selected}
                  data-state={item.snapshot.state}
                  aria-pressed={selected}
                  aria-label={"查看" + item.displayName}
                  onClick={(event) => {
                    event.currentTarget
                      .closest(".station-body")
                      ?.scrollTo({ top: 0 });
                    onSelectService(item.preset.id);
                  }}
                  style={
                    {
                      "--service-accent": item.preset.visual.accent,
                    } as CSSProperties
                  }
                >
                  <span className="station-board-code">{item.code}</span>
                  <span className="station-board-info">
                    <strong>{item.displayName}</strong>
                    <small>
                      {item.preset.startsAt} <ArrowRight size={10} />{" "}
                      {item.preset.endsAt}
                      {item.snapshot.endMinute >= 1440 ? " +1" : ""}
                    </small>
                  </span>
                  <span className="station-board-state">
                    <span>
                      {selected ? <i className="station-selected-dot" /> : null}
                      {stateLabels[item.snapshot.state]}
                    </span>
                    <small>
                      {isRunning
                        ? percent + "%"
                        : item.snapshot.state === "complete"
                          ? "行程结束"
                          : "准点发车"}
                    </small>
                  </span>
                  <span className="station-board-progress" aria-hidden="true">
                    <i
                      style={{
                        width: item.snapshot.effectiveProgress * 100 + "%",
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <footer className="station-footer">
        {actions}
        {weather ? <div className="station-footer-note">{weather}</div> : null}
      </footer>
    </div>
  );
}
