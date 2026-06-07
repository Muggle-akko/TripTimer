import {
  Bell,
  BellOff,
  Clock3,
  Copy,
  Droplets,
  List,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Train,
  Trash2,
  UserRoundCheck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { defaultPresets } from "./data/defaultPresets";
import {
  createPresetCopy,
  createSnapshot,
  formatClock,
  formatDuration,
  parseTime,
  reminderLabel,
} from "./lib/time";
import { loadPresets, loadSelectedPresetId, savePresets, saveSelectedPresetId } from "./lib/storage";
import { BreakWindow, JourneyPreset, ReminderKind, VisualConfig } from "./types";

const accentSwatches = ["#2f6f5e", "#e85d4f", "#267c8d", "#d59a22", "#6b5b95", "#222222"];

const statusText = {
  upcoming: "待发车",
  active: "行进中",
  resting: "停靠中",
  paused: "已暂停",
  complete: "已抵达",
};

export function App() {
  const [presets, setPresets] = useState<JourneyPreset[]>(() => loadPresets());
  const [selectedId, setSelectedId] = useState(() => {
    const savedSelectedId = loadSelectedPresetId();
    return savedSelectedId ?? presets[0]?.id ?? defaultPresets[0].id;
  });
  const [now, setNow] = useState(() => new Date());
  const [paused, setPaused] = useState(false);
  const [activeSheet, setActiveSheet] = useState<"presets" | "settings" | null>(null);
  const [isDesktopShell] = useState(() => "__TAURI_INTERNALS__" in window);
  const [toast, setToast] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () => typeof Notification !== "undefined" && Notification.permission === "granted"
  );
  const lastNotificationKey = useRef<string>("");

  const selectedPreset = presets.find((item) => item.id === selectedId) ?? presets[0] ?? defaultPresets[0];
  const snapshot = useMemo(
    () => createSnapshot(selectedPreset, now, paused),
    [selectedPreset, now, paused]
  );

  useEffect(() => {
    savePresets(presets);
  }, [presets]);

  useEffect(() => {
    saveSelectedPresetId(selectedPreset.id);
  }, [selectedPreset.id]);

  useEffect(() => {
    if (paused) {
      return;
    }

    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (snapshot.state !== "active") {
      return;
    }

    selectedPreset.reminders
      .filter((rule) => rule.enabled && rule.everyMinutes > 0)
      .forEach((rule) => {
        const dueSlot = Math.floor(snapshot.elapsedActiveMinutes / rule.everyMinutes) * rule.everyMinutes;
        const secondsSinceDue = (snapshot.elapsedActiveMinutes - dueSlot) * 60;
        const key = `${selectedPreset.id}-${rule.kind}-${dueSlot}`;

        if (dueSlot <= 0 || secondsSinceDue > 3 || lastNotificationKey.current === key) {
          return;
        }

        lastNotificationKey.current = key;
        const message = `${reminderLabel(rule.kind)}时间`;
        setToast(message);
        window.setTimeout(() => setToast(null), 3200);

        if (notificationsEnabled && typeof Notification !== "undefined") {
          new Notification("Time Journey", { body: message });
        }
      });
  }, [notificationsEnabled, selectedPreset, snapshot.elapsedActiveMinutes, snapshot.state]);

  function updateSelectedPreset(nextPreset: JourneyPreset) {
    setPresets((items) => items.map((item) => (item.id === nextPreset.id ? nextPreset : item)));
  }

  function patchSelectedPreset(patch: Partial<JourneyPreset>) {
    updateSelectedPreset({ ...selectedPreset, ...patch });
  }

  function patchVisual(patch: Partial<VisualConfig>) {
    patchSelectedPreset({ visual: { ...selectedPreset.visual, ...patch } });
  }

  function addBreak() {
    const baseStart = parseTime(selectedPreset.startsAt);
    const nextStart = formatClock(baseStart + 60);
    const nextEnd = formatClock(baseStart + 75);

    patchSelectedPreset({
      breaks: [
        ...selectedPreset.breaks,
        {
          id: crypto.randomUUID(),
          label: "新停靠站",
          startsAt: nextStart,
          endsAt: nextEnd,
        },
      ],
    });
  }

  function updateBreak(id: string, patch: Partial<BreakWindow>) {
    patchSelectedPreset({
      breaks: selectedPreset.breaks.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  }

  function removeBreak(id: string) {
    patchSelectedPreset({
      breaks: selectedPreset.breaks.filter((item) => item.id !== id),
    });
  }

  function updateReminder(kind: ReminderKind, patch: { everyMinutes?: number; enabled?: boolean }) {
    patchSelectedPreset({
      reminders: selectedPreset.reminders.map((item) =>
        item.kind === kind ? { ...item, ...patch } : item
      ),
    });
  }

  function duplicatePreset() {
    const copy = createPresetCopy(selectedPreset);
    setPresets((items) => [...items, copy]);
    setSelectedId(copy.id);
  }

  function deletePreset() {
    if (presets.length <= 1) {
      setToast("至少保留一个预设");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    const nextPresets = presets.filter((item) => item.id !== selectedPreset.id);
    setPresets(nextPresets);
    setSelectedId(nextPresets[0].id);
  }

  function syncToNow() {
    const currentMinute = now.getHours() * 60 + now.getMinutes();
    const startMinute = parseTime(selectedPreset.startsAt);
    const rawEndMinute = parseTime(selectedPreset.endsAt);
    const endMinute = rawEndMinute <= startMinute ? rawEndMinute + 24 * 60 : rawEndMinute;
    const delta = currentMinute - startMinute;

    patchSelectedPreset({
      startsAt: formatClock(currentMinute),
      endsAt: formatClock(currentMinute + (endMinute - startMinute)),
      breaks: selectedPreset.breaks.map((item) => ({
        ...item,
        startsAt: formatClock(parseTime(item.startsAt) + delta),
        endsAt: formatClock(parseTime(item.endsAt) + delta),
      })),
    });
    setNow(new Date());
  }

  function resetDefaults() {
    setPresets(defaultPresets);
    setSelectedId(defaultPresets[0].id);
    setPaused(false);
    setNow(new Date());
  }

  async function requestNotifications() {
    if (typeof Notification === "undefined") {
      setToast("当前浏览器不支持通知");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    const result = await Notification.requestPermission();
    setNotificationsEnabled(result === "granted");
  }

  async function runDesktopWindowCommand(action: "minimize" | "close") {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const currentWindow = getCurrentWindow();

      if (action === "minimize") {
        await currentWindow.minimize();
        return;
      }

      await currentWindow.close();
    } catch {
      setToast("桌面窗口控制不可用");
      window.setTimeout(() => setToast(null), 2500);
    }
  }

  return (
    <main
      className="app"
      style={
        {
          "--app-accent": selectedPreset.visual.accent,
          "--accent": selectedPreset.visual.accent,
          "--compact-width": `${selectedPreset.visual.compactWidth}px`,
        } as React.CSSProperties
      }
    >
      <section className="phone-shell" aria-label="Time Journey app">
        <header className="app-header">
          <button className="icon-button" type="button" onClick={() => setActiveSheet("presets")} title="预设">
            <List size={18} />
          </button>
          <div data-tauri-drag-region>
            <p className="eyebrow">Time Journey</p>
            <h1>{selectedPreset.name}</h1>
          </div>
          <div className="header-actions">
            <button className="icon-button" type="button" onClick={requestNotifications} title="通知">
              {notificationsEnabled ? <Bell size={18} /> : <BellOff size={18} />}
            </button>
            <button className="icon-button" type="button" onClick={() => setActiveSheet("settings")} title="设置">
              <SlidersHorizontal size={18} />
            </button>
            {isDesktopShell ? (
              <div className="desktop-window-actions">
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => runDesktopWindowCommand("minimize")}
                  title="最小化"
                >
                  <Minus size={18} />
                </button>
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => runDesktopWindowCommand("close")}
                  title="关闭"
                >
                  <X size={18} />
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <JourneyWidget
          preset={selectedPreset}
          snapshot={snapshot}
          paused={paused}
          onPauseToggle={() => setPaused((value) => !value)}
          onSyncNow={syncToNow}
        />
      </section>

      <Sheet
        open={activeSheet === "presets"}
        title="预设"
        onClose={() => setActiveSheet(null)}
      >
        <PresetPanel
          presets={presets}
          selectedId={selectedPreset.id}
          onSelect={(id) => {
            setSelectedId(id);
            setPaused(false);
            setNow(new Date());
            setActiveSheet(null);
          }}
          onDuplicate={duplicatePreset}
          onDelete={deletePreset}
          onReset={resetDefaults}
        />
      </Sheet>

      <Sheet
        open={activeSheet === "settings"}
        title="配置"
        onClose={() => setActiveSheet(null)}
      >
        <EditorPanel
          preset={selectedPreset}
          onPatch={patchSelectedPreset}
          onPatchVisual={patchVisual}
          onAddBreak={addBreak}
          onUpdateBreak={updateBreak}
          onRemoveBreak={removeBreak}
          onUpdateReminder={updateReminder}
        />
      </Sheet>

      {toast ? <div className="toast">{toast}</div> : null}
    </main>
  );
}

type SheetProps = {
  children: React.ReactNode;
  open: boolean;
  title: string;
  onClose: () => void;
};

function Sheet({ children, open, title, onClose }: SheetProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="sheet-layer" role="presentation">
      <button className="sheet-scrim" type="button" aria-label="关闭" onClick={onClose} />
      <section className="sheet" aria-label={title}>
        <span className="sheet-handle" />
        <header className="sheet-header">
          <h2>{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} title="关闭">
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

type PresetPanelProps = {
  presets: JourneyPreset[];
  selectedId: string;
  onSelect: (id: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onReset: () => void;
};

function PresetPanel({
  presets,
  selectedId,
  onSelect,
  onDuplicate,
  onDelete,
  onReset,
}: PresetPanelProps) {
  return (
    <section className="preset-panel" aria-label="Presets">
      <div className="panel-heading">
        <span>预设</span>
        <span>{presets.length}</span>
      </div>

      <div className="preset-list">
        {presets.map((preset) => (
          <button
            className="preset-item"
            data-selected={preset.id === selectedId}
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset.id)}
            style={{ "--accent": preset.visual.accent } as React.CSSProperties}
          >
            <span className="preset-dot" />
            <span>
              <strong>{preset.name}</strong>
              <small>{preset.startsAt} - {preset.endsAt}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="panel-actions">
        <button type="button" onClick={onDuplicate}>
          <Copy size={16} />
          复制
        </button>
        <button type="button" onClick={onDelete}>
          <Trash2 size={16} />
          删除
        </button>
        <button type="button" onClick={onReset}>
          <RotateCcw size={16} />
          默认
        </button>
      </div>
    </section>
  );
}

type JourneyWidgetProps = {
  preset: JourneyPreset;
  snapshot: ReturnType<typeof createSnapshot>;
  paused: boolean;
  onPauseToggle: () => void;
  onSyncNow: () => void;
};

function JourneyWidget({ preset, snapshot, paused, onPauseToggle, onSyncNow }: JourneyWidgetProps) {
  const progressPercent = Math.round(snapshot.effectiveProgress * 100);
  const breakEvents = snapshot.events.filter((event) => event.type === "break");
  const reminderEvents = snapshot.events.filter((event) => event.type !== "break");

  return (
    <section
      className="journey-widget"
      style={
        {
          "--accent": preset.visual.accent,
          "--compact-width": `${preset.visual.compactWidth}px`,
          "--vehicle-x": `${snapshot.vehiclePosition * 100}%`,
        } as React.CSSProperties
      }
      aria-label="Journey timer"
    >
      <div className="widget-top">
        <div>
          <p className="eyebrow">{preset.startsAt} - {preset.endsAt}</p>
          <h2>{preset.name}</h2>
        </div>
        <span className="status-chip" data-state={snapshot.state}>
          {statusText[snapshot.state]}
        </span>
      </div>

      <div className="metric-row">
        <div>
          <span className="metric-value">{progressPercent}%</span>
          <span className="metric-label">有效进度</span>
        </div>
        <div>
          <span className="metric-value">{formatDuration(snapshot.remainingActiveMinutes)}</span>
          <span className="metric-label">剩余专注</span>
        </div>
      </div>

      <div className="route" data-state={snapshot.state} data-vehicle={preset.visual.vehicle}>
        <div className="route-line">
          <span className="route-fill" style={{ width: `${snapshot.vehiclePosition * 100}%` }} />
          {breakEvents.map((event) => (
            <span
              className="break-range"
              key={event.id}
              style={{
                left: `${event.position * 100}%`,
                width: `${Math.max(2, ((event.rangeEnd ?? event.position) - event.position) * 100)}%`,
              }}
            />
          ))}
          {reminderEvents.map((event) => (
            <span
              className={`event-tick ${event.type}`}
              key={event.id}
              title={event.label}
              style={{ left: `${event.position * 100}%` }}
            />
          ))}
          {breakEvents.map((event) => (
            <span
              className="station"
              key={`${event.id}-station`}
              title={event.label}
              style={{ left: `${event.position * 100}%` }}
            />
          ))}
          <span className="station start" />
          <span className="station end" />
          <span className="vehicle" aria-hidden="true">
            {preset.visual.vehicle === "train" ? <Train size={17} /> : null}
            {preset.visual.vehicle === "spark" ? <Sparkles size={17} /> : null}
          </span>
        </div>
      </div>

      <div className="journey-status">
        <div>
          <Clock3 size={16} />
          <span>
            {snapshot.activeBreak
              ? `${snapshot.activeBreak.label} 到 ${snapshot.activeBreak.endsAt}`
              : snapshot.nextBreak
                ? `下一站 ${snapshot.nextBreak.label} ${snapshot.nextBreak.startsAt}`
                : "直达终点"}
          </span>
        </div>
        <div>
          <Droplets size={16} />
          <span>
            {snapshot.nextReminder
              ? `${reminderLabel(snapshot.nextReminder.kind)} ${snapshot.nextReminder.dueAtLabel}`
              : "暂无提醒"}
          </span>
        </div>
      </div>

      <div className="widget-actions">
        <button className="primary-action" type="button" onClick={onPauseToggle}>
          {paused ? <Play size={17} /> : <Pause size={17} />}
          {paused ? "继续" : "暂停"}
        </button>
        <button type="button" onClick={onSyncNow}>
          <RotateCcw size={17} />
          现在开始
        </button>
      </div>
    </section>
  );
}

type EditorPanelProps = {
  preset: JourneyPreset;
  onPatch: (patch: Partial<JourneyPreset>) => void;
  onPatchVisual: (patch: Partial<VisualConfig>) => void;
  onAddBreak: () => void;
  onUpdateBreak: (id: string, patch: Partial<BreakWindow>) => void;
  onRemoveBreak: (id: string) => void;
  onUpdateReminder: (kind: ReminderKind, patch: { everyMinutes?: number; enabled?: boolean }) => void;
};

function EditorPanel({
  preset,
  onPatch,
  onPatchVisual,
  onAddBreak,
  onUpdateBreak,
  onRemoveBreak,
  onUpdateReminder,
}: EditorPanelProps) {
  const waterRule = preset.reminders.find((item) => item.kind === "water");
  const standRule = preset.reminders.find((item) => item.kind === "stand");

  return (
    <section className="editor-panel" aria-label="Preset editor">
      <div className="panel-heading">
        <span>配置</span>
        <span>已本地保存</span>
      </div>

      <label className="field">
        <span>名称</span>
        <input value={preset.name} onChange={(event) => onPatch({ name: event.target.value })} />
      </label>

      <label className="field">
        <span>描述</span>
        <input
          value={preset.description}
          onChange={(event) => onPatch({ description: event.target.value })}
        />
      </label>

      <div className="field-grid">
        <label className="field">
          <span>开始</span>
          <input
            type="time"
            value={preset.startsAt}
            onChange={(event) => onPatch({ startsAt: event.target.value })}
          />
        </label>
        <label className="field">
          <span>结束</span>
          <input
            type="time"
            value={preset.endsAt}
            onChange={(event) => onPatch({ endsAt: event.target.value })}
          />
        </label>
      </div>

      <section className="editor-section">
        <div className="section-title">
          <span>停靠站</span>
          <button className="icon-button small" type="button" onClick={onAddBreak} title="添加">
            <Plus size={16} />
          </button>
        </div>

        <div className="break-list">
          {preset.breaks.map((item) => (
            <div className="break-row" key={item.id}>
              <input
                value={item.label}
                onChange={(event) => onUpdateBreak(item.id, { label: event.target.value })}
                aria-label="停靠站名称"
              />
              <input
                type="time"
                value={item.startsAt}
                onChange={(event) => onUpdateBreak(item.id, { startsAt: event.target.value })}
                aria-label="停靠开始"
              />
              <input
                type="time"
                value={item.endsAt}
                onChange={(event) => onUpdateBreak(item.id, { endsAt: event.target.value })}
                aria-label="停靠结束"
              />
              <button className="icon-button small" type="button" onClick={() => onRemoveBreak(item.id)} title="删除">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="editor-section">
        <div className="section-title">
          <span>提醒</span>
        </div>
        <ReminderRow
          icon={<Droplets size={16} />}
          label="喝水"
          enabled={waterRule?.enabled ?? false}
          everyMinutes={waterRule?.everyMinutes ?? 0}
          onChange={(patch) => onUpdateReminder("water", patch)}
        />
        <ReminderRow
          icon={<UserRoundCheck size={16} />}
          label="站立"
          enabled={standRule?.enabled ?? false}
          everyMinutes={standRule?.everyMinutes ?? 0}
          onChange={(patch) => onUpdateReminder("stand", patch)}
        />
      </section>

      <section className="editor-section">
        <div className="section-title">
          <span>外观</span>
        </div>
        <div className="swatches">
          {accentSwatches.map((color) => (
            <button
              className="swatch"
              data-selected={preset.visual.accent === color}
              key={color}
              type="button"
              onClick={() => onPatchVisual({ accent: color })}
              style={{ background: color }}
              title={color}
            />
          ))}
        </div>

        <div className="segmented">
          {(["train", "spark", "dot"] as const).map((vehicle) => (
            <button
              key={vehicle}
              type="button"
              data-selected={preset.visual.vehicle === vehicle}
              onClick={() => onPatchVisual({ vehicle })}
            >
              {vehicle === "train" ? <Train size={16} /> : vehicle === "spark" ? <Sparkles size={16} /> : <span className="dot-icon" />}
              {vehicle === "train" ? "列车" : vehicle === "spark" ? "星火" : "光点"}
            </button>
          ))}
        </div>

        <label className="field">
          <span>浮窗宽度</span>
          <input
            type="range"
            min="340"
            max="560"
            step="10"
            value={preset.visual.compactWidth}
            onChange={(event) => onPatchVisual({ compactWidth: Number(event.target.value) })}
          />
        </label>
      </section>
    </section>
  );
}

type ReminderRowProps = {
  icon: React.ReactNode;
  label: string;
  enabled: boolean;
  everyMinutes: number;
  onChange: (patch: { everyMinutes?: number; enabled?: boolean }) => void;
};

function ReminderRow({ icon, label, enabled, everyMinutes, onChange }: ReminderRowProps) {
  return (
    <div className="reminder-row">
      <label className="toggle">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onChange({ enabled: event.target.checked })}
        />
        <span />
      </label>
      <div className="reminder-name">
        {icon}
        <span>{label}</span>
      </div>
      <input
        type="number"
        min="5"
        max="240"
        step="5"
        value={everyMinutes}
        onChange={(event) => onChange({ everyMinutes: Number(event.target.value) })}
        disabled={!enabled}
        aria-label={`${label}间隔`}
      />
      <small>min</small>
    </div>
  );
}
