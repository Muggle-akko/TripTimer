import {
  Bell,
  BellOff,
  CloudFog,
  CloudOff,
  CloudRain,
  CloudSun,
  Cloudy,
  Clock3,
  Copy,
  Download,
  Droplets,
  List,
  MapPin,
  Minus,
  Plus,
  Power,
  SlidersHorizontal,
  Snowflake,
  Train,
  Trash2,
  Upload,
  UserRoundCheck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { defaultLines, defaultPresets } from "./data/defaultPresets";
import { createJourneyBackup, parseJourneyBackup } from "./lib/backup";
import type { JourneyBackup } from "./lib/backup";
import {
  clampDesktopWidth,
  containWindowInWorkArea,
  estimateDesktopHeight,
  hasDesktopPositionChanged,
  resolveDesktopHeight,
  type DesktopHeightState,
} from "./lib/desktopWindow";
import {
  collectPendingDueReminders,
  formatNextReminderText,
  formatReminderNotificationBody,
  formatReminderNotificationTitle,
} from "./lib/reminderNotifications";
import { formatActiveBreakText, formatNextBreakText } from "./lib/journeyCopy";
import {
  createPresetCopy,
  createSnapshot,
  formatClock,
  formatDuration,
  isOvernightService,
  parseTime,
} from "./lib/time";
import {
  clampTimeToService,
  dayMinutes,
  normalizeServiceEnd,
  repairBreakTimes,
  repairNodeTimeDraft,
  repairServiceTimes,
  safeServiceStart,
} from "./lib/timeInputRepair";
import { fetchLocalWeather } from "./lib/weather";
import type { WeatherLayer, WeatherReport } from "./lib/weather";
import {
  clearWeatherReport,
  loadDesktopAllSpacesState,
  loadDesktopWindowPosition,
  loadExpandedState,
  loadLines,
  loadNotificationGlobalState,
  loadPresets,
  loadSelectedLineId,
  loadSelectedPresetId,
  loadWeatherReport,
  saveDesktopWindowPosition,
  saveDesktopAllSpacesState,
  saveExpandedState,
  saveLines,
  saveNotificationGlobalState,
  savePresets,
  saveSelectedLineId,
  saveSelectedPresetId,
  saveWeatherReport,
} from "./lib/storage";
import {
  BreakWindow,
  JourneyLine,
  JourneyNode,
  JourneyNodeMode,
  JourneyPreset,
  NodeTone,
  TimelineEvent,
  VisualConfig,
  WeatherMode,
} from "./types";

const accentSwatches = ["#2f6f5e", "#e85d4f", "#267c8d", "#d59a22", "#6b5b95", "#222222"];
const nodeToneOptions: { label: string; tone: NodeTone; color: string }[] = [
  { label: "薄荷绿", tone: "mint", color: "#7fc7a2" },
  { label: "天空蓝", tone: "sky", color: "#7eb7d8" },
  { label: "琥珀黄", tone: "amber", color: "#e5b94f" },
  { label: "柔紫", tone: "violet", color: "#b9a4df" },
  { label: "珊瑚红", tone: "rose", color: "#e85d4f" },
  { label: "石墨灰", tone: "slate", color: "#9ca39a" },
];
type WeatherSyncStatus = "idle" | "loading" | "ready" | "error";

const statusText = {
  upcoming: "待发车",
  active: "行进中",
  resting: "停靠中",
  complete: "已抵达",
};
const manualWeatherText: Record<Exclude<WeatherMode, "auto">, string> = {
  off: "",
  rain: "手动小雨",
  snow: "手动小雪",
  fog: "手动薄雾",
};
const desktopBehaviorReplayDelays = [180, 900, 2400, 5200];
const desktopBehaviorDiagnosticDelays = [360, 1250, 5600];
const desktopBehaviorKeepAliveMs = 12000;
const controlPanelNoticeThresholdMinutes = 10;
const appReleaseLabel = "v0.1.95 · V95";
const weatherControlText: Record<WeatherMode, string> = {
  off: "关闭",
  rain: "小雨",
  snow: "小雪",
  fog: "薄雾",
  auto: "跟随",
};
type ReminderTemplate = { label: string; everyMinutes: number; tone: NodeTone };

const reminderTemplates: ReminderTemplate[] = [
  { label: "喝水", everyMinutes: 45, tone: "mint" },
  { label: "站立", everyMinutes: 90, tone: "sky" },
  { label: "护眼", everyMinutes: 20, tone: "amber" },
];

type ResolvedWeatherLayer = WeatherLayer | "off";
type DesktopDragWindow = {
  startDragging: () => Promise<void>;
};
type DesktopDragCommand = () => Promise<void>;
type FilePickerAccept = Record<string, string[]>;
type BrowserFilePickerWindow = Window & {
  showOpenFilePicker?: (options?: {
    excludeAcceptAllOption?: boolean;
    multiple?: boolean;
    types?: { accept: FilePickerAccept; description: string }[];
  }) => Promise<{ getFile: () => Promise<File> }[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: { accept: FilePickerAccept; description: string }[];
  }) => Promise<{
    createWritable: () => Promise<{
      close: () => Promise<void>;
      write: (data: Blob | string) => Promise<void>;
    }>;
  }>;
};

function formatWeatherReportText(report: WeatherReport, withUpdatedAt = false) {
  const temperatureText = report.temperature === undefined ? "" : ` · ${report.temperature}C`;
  const updatedText = withUpdatedAt ? formatWeatherUpdatedAt(report.updatedAt) : "";

  return `${report.label}${temperatureText}${updatedText ? ` · ${updatedText}` : ""}`;
}

function formatWeatherUpdatedAt(updatedAt: string) {
  const date = new Date(updatedAt);

  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  return `${formatClock(date.getHours() * 60 + date.getMinutes())}更新`;
}

function isFileDialogAbort(error: unknown) {
  return error instanceof DOMException
    ? error.name === "AbortError" || error.name === "NotAllowedError"
    : String(error).toLowerCase().includes("cancel");
}

function resolveWeatherLayer(setting: WeatherMode, report: WeatherReport | null): ResolvedWeatherLayer {
  if (setting === "auto") {
    return report?.layer ?? "off";
  }

  return setting;
}

function formatManualWeatherText(layer: ResolvedWeatherLayer) {
  if (layer === "rain" || layer === "snow" || layer === "fog") {
    return manualWeatherText[layer];
  }

  return "";
}

function weatherIcon(layer: ResolvedWeatherLayer | WeatherMode, size = 16) {
  if (layer === "rain") {
    return <CloudRain size={size} />;
  }

  if (layer === "snow") {
    return <Snowflake size={size} />;
  }

  if (layer === "fog") {
    return <CloudFog size={size} />;
  }

  if (layer === "cloud") {
    return <Cloudy size={size} />;
  }

  if (layer === "clear") {
    return <CloudSun size={size} />;
  }

  if (layer === "auto") {
    return <MapPin size={size} />;
  }

  return <CloudOff size={size} />;
}

function nodeToneColor(tone?: NodeTone) {
  return nodeToneOptions.find((option) => option.tone === tone)?.color ?? nodeToneOptions[3].color;
}

function compactMarkerLeft(position: number) {
  return `clamp(8px, ${position * 100}%, calc(100% - 8px))`;
}

type RouteMarkerCluster = {
  events: TimelineEvent[];
  id: string;
  label: string;
  phase?: TimelineEvent["phase"];
  position: number;
};

const routeMarkerClusterThreshold = 0.008;

function groupRouteMarkers(events: TimelineEvent[]): RouteMarkerCluster[] {
  return [...events]
    .sort((a, b) => a.position - b.position)
    .reduce<RouteMarkerCluster[]>((groups, event) => {
      const previousGroup = groups[groups.length - 1];
      const phaseMatches =
        !previousGroup?.phase || !event.phase || previousGroup.phase === event.phase;

      if (
        previousGroup &&
        phaseMatches &&
        Math.abs(previousGroup.position - event.position) <= routeMarkerClusterThreshold
      ) {
        previousGroup.events.push(event);
        previousGroup.id = `${previousGroup.id}-${event.id}`;
        previousGroup.label = previousGroup.events.map((item) => item.label).join("、");
        previousGroup.phase = previousGroup.events.some((item) => item.phase !== "leaving")
          ? "entering"
          : "leaving";
        return groups;
      }

      groups.push({
        events: [event],
        id: event.id,
        label: event.label,
        phase: event.phase,
        position: event.position,
      });
      return groups;
    }, []);
}

function closeFloatingMenus(except?: HTMLDetailsElement) {
  document.querySelectorAll<HTMLDetailsElement>("details[data-floating-menu][open]").forEach((menu) => {
    if (menu !== except) {
      menu.removeAttribute("open");
    }
  });
}

export function App() {
  const initialWeatherReport = useMemo(() => loadWeatherReport(), []);
  const [presets, setPresets] = useState<JourneyPreset[]>(() => loadPresets());
  const [lines, setLines] = useState<JourneyLine[]>(() => loadLines());
  const [selectedId, setSelectedId] = useState(() => {
    const savedSelectedId = loadSelectedPresetId();
    return savedSelectedId ?? presets[0]?.id ?? defaultPresets[0].id;
  });
  const [selectedLineId, setSelectedLineId] = useState(() => {
    const savedLineId = loadSelectedLineId();
    const selectedPreset = presets.find((item) => item.id === selectedId);

    if (savedLineId && lines.some((line) => line.id === savedLineId)) {
      return savedLineId;
    }

    return selectedPreset?.lineId ?? lines[0]?.id ?? defaultLines[0].id;
  });
  const [now, setNow] = useState(() => new Date());
  const [isJourneyExpanded, setJourneyExpanded] = useState(() => loadExpandedState());
  const [activeSheet, setActiveSheet] = useState<"presets" | "settings" | null>(null);
  const [isDesktopShell] = useState(() => "__TAURI_INTERNALS__" in window);
  const [toast, setToast] = useState<string | null>(null);
  const [isImportPanelOpen, setImportPanelOpen] = useState(false);
  const [isImportChoosing, setImportChoosing] = useState(false);
  const [pendingImport, setPendingImport] = useState<JourneyBackup | null>(null);
  const [desktopAllSpacesEnabled, setDesktopAllSpacesEnabled] = useState(
    () => loadDesktopAllSpacesState()
  );
  const [desktopBehaviorDiagnostics, setDesktopBehaviorDiagnostics] = useState("");
  const [weatherReport, setWeatherReport] = useState<WeatherReport | null>(initialWeatherReport);
  const [weatherStatus, setWeatherStatus] = useState<WeatherSyncStatus>(
    initialWeatherReport ? "ready" : "idle"
  );
  const [isReminderPulsing, setReminderPulsing] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    () =>
      loadNotificationGlobalState() &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );
  const sentReminderNotificationKeys = useRef<Map<string, number>>(new Map());
  const reminderPulseTimer = useRef<number>();
  const desktopResizeTimer = useRef<number>();
  const desktopResizeFrame = useRef<number>();
  const desktopLastSize = useRef<{ height: number; width: number }>();
  const desktopManualResizeTimer = useRef<number>();
  const importInputRef = useRef<HTMLInputElement>(null);

  const selectedLine = lines.find((line) => line.id === selectedLineId) ?? lines[0] ?? defaultLines[0];
  const linePresets = presets.filter((item) => item.lineId === selectedLine.id);
  const selectedPreset =
    presets.find((item) => item.id === selectedId) ?? linePresets[0] ?? presets[0] ?? defaultPresets[0];
  const snapshot = useMemo(
    () => createSnapshot(selectedPreset, now),
    [selectedPreset, now]
  );
  const titleProgress = Math.round(snapshot.effectiveProgress * 100);
  const selectedServiceCode = useMemo(
    () => serviceCode(selectedPreset, now, presets),
    [now, presets, selectedPreset]
  );
  const serviceSummary = useMemo(
    () => `${titleProgress}% · ${selectedServiceCode} · ${statusText[snapshot.state]}`,
    [selectedServiceCode, snapshot.state, titleProgress]
  );
  const desktopTooltip = useMemo(
    () => `${selectedPreset.name} · ${serviceSummary}`,
    [selectedPreset.name, serviceSummary]
  );

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Element && event.target.closest("details[data-floating-menu]")) {
        return;
      }

      closeFloatingMenus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeFloatingMenus();
      }
    }

    function handleToggle(event: Event) {
      const target = event.target;

      if (
        target instanceof HTMLDetailsElement &&
        target.matches("details[data-floating-menu]") &&
        target.open
      ) {
        closeFloatingMenus(target);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("toggle", handleToggle, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("toggle", handleToggle, true);
    };
  }, []);

  useEffect(() => {
    savePresets(presets);
  }, [presets]);

  useEffect(() => {
    document.title = `${serviceSummary} · Time Journey`;
  }, [serviceSummary]);

  useEffect(() => {
    if (!isDesktopShell) {
      return;
    }

    let cancelled = false;

    async function syncDesktopNotificationPermission() {
      try {
        const { isPermissionGranted } = await import("@tauri-apps/plugin-notification");
        const granted = await isPermissionGranted();

        if (!cancelled) {
          setNotificationsEnabled(granted && loadNotificationGlobalState());
        }
      } catch {
        // Browser notification fallback remains available when the desktop plugin is unavailable.
      }
    }

    syncDesktopNotificationPermission();

    return () => {
      cancelled = true;
    };
  }, [isDesktopShell]);

  useEffect(() => {
    if (!isDesktopShell) {
      return;
    }

    let cancelled = false;

    async function syncTrayTooltip() {
      try {
        const { invoke } = await import("@tauri-apps/api/core");

        if (!cancelled) {
          await invoke("update_tray_tooltip", { tooltip: desktopTooltip });
        }
      } catch {
        // The web build has no tray, and the desktop shell can keep running without this hint.
      }
    }

    syncTrayTooltip();

    return () => {
      cancelled = true;
    };
  }, [desktopTooltip, isDesktopShell]);

  useEffect(() => {
    saveNotificationGlobalState(notificationsEnabled);
  }, [notificationsEnabled]);

  useEffect(() => {
    saveDesktopAllSpacesState(desktopAllSpacesEnabled);
  }, [desktopAllSpacesEnabled]);

  useEffect(() => {
    if (!isDesktopShell) {
      return;
    }

    let cancelled = false;
    let didReportError = false;
    const timers: number[] = [];
    const intervals: number[] = [];

    async function syncDesktopWindowBehavior() {
      try {
        const { invoke } = await import("@tauri-apps/api/core");

        if (!cancelled) {
          await invoke("apply_desktop_window_behavior", {
            visibleOnAllWorkspaces: desktopAllSpacesEnabled,
          });
        }
      } catch {
        if (!cancelled && !didReportError) {
          didReportError = true;
          setToast("桌面显示偏好同步不可用");
          window.setTimeout(() => setToast(null), 2500);
        }
      }
    }

    async function inspectDesktopWindowBehavior() {
      try {
        const { invoke } = await import("@tauri-apps/api/core");
        const diagnostics = await invoke<string>("inspect_desktop_window_behavior");

        if (!cancelled) {
          setDesktopBehaviorDiagnostics(diagnostics);
        }
      } catch {
        if (!cancelled) {
          setDesktopBehaviorDiagnostics("桌面状态读取不可用");
        }
      }
    }

    syncDesktopWindowBehavior();
    desktopBehaviorReplayDelays.forEach((delay) => {
      timers.push(window.setTimeout(syncDesktopWindowBehavior, delay));
    });
    desktopBehaviorDiagnosticDelays.forEach((delay) => {
      timers.push(window.setTimeout(inspectDesktopWindowBehavior, delay));
    });
    if (desktopAllSpacesEnabled) {
      intervals.push(window.setInterval(syncDesktopWindowBehavior, desktopBehaviorKeepAliveMs));
      intervals.push(window.setInterval(inspectDesktopWindowBehavior, desktopBehaviorKeepAliveMs));
    }

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      intervals.forEach((interval) => window.clearInterval(interval));
    };
  }, [desktopAllSpacesEnabled, isDesktopShell]);

  useEffect(() => {
    saveLines(lines);
  }, [lines]);

  useEffect(() => {
    saveSelectedPresetId(selectedPreset.id);
  }, [selectedPreset.id]);

  useEffect(() => {
    saveSelectedLineId(selectedLine.id);
  }, [selectedLine.id]);

  useEffect(() => {
    saveExpandedState(isJourneyExpanded);
  }, [isJourneyExpanded]);

  useEffect(() => {
    if (!lines.some((line) => line.id === selectedLineId)) {
      setSelectedLineId(lines[0]?.id ?? defaultLines[0].id);
    }
  }, [lines, selectedLineId]);

  useEffect(() => {
    if (selectedPreset.lineId === selectedLine.id) {
      return;
    }

    const firstPresetInLine = presets.find((item) => item.lineId === selectedLine.id);

    if (firstPresetInLine) {
      setSelectedId(firstPresetInLine.id);
      return;
    }

    const firstPreset = presets[0] ?? defaultPresets[0];
    setSelectedId(firstPreset.id);
    setSelectedLineId(firstPreset.lineId);
  }, [presets, selectedLine.id, selectedPreset.lineId]);

  useEffect(() => {
    document.documentElement.dataset.desktopShell = String(isDesktopShell);
    document.body.dataset.desktopShell = String(isDesktopShell);

    return () => {
      delete document.documentElement.dataset.desktopShell;
      delete document.body.dataset.desktopShell;
    };
  }, [isDesktopShell]);

  useEffect(() => {
    if (!isDesktopShell) {
      return;
    }

    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;

    function desktopHeightState(): DesktopHeightState {
      if (activeSheet) {
        return "sheet";
      }

      return isJourneyExpanded ? "expanded" : "collapsed";
    }

    function measuredDesktopHeight(width: number) {
      const state = desktopHeightState();

      if (activeSheet) {
        const sheet = document.querySelector<HTMLElement>(".sheet");

        if (sheet) {
          const measuredHeight = Math.max(sheet.scrollHeight, sheet.getBoundingClientRect().height);
          return resolveDesktopHeight({ measuredHeight, state, width });
        }
      } else {
        const widget = document.querySelector<HTMLElement>(".journey-widget");

        if (widget) {
          return resolveDesktopHeight({
            measuredHeight: widget.getBoundingClientRect().height,
            state,
            width,
          });
        }
      }

      return estimateDesktopHeight(width, state);
    }

    async function syncDesktopSize() {
      if (cancelled) {
        return;
      }

      try {
        const { currentMonitor, getCurrentWindow, LogicalSize, PhysicalPosition } = await import("@tauri-apps/api/window");

        if (cancelled) {
          return;
        }

        const currentWindow = getCurrentWindow();
        const [currentSize, scaleFactor] = await Promise.all([currentWindow.innerSize(), currentWindow.scaleFactor()]);
        const width = Math.round(currentSize.width / scaleFactor);
        const height = measuredDesktopHeight(width);
        const previousSize = desktopLastSize.current;

        if (!previousSize || Math.abs(previousSize.width - width) >= 2 || Math.abs(previousSize.height - height) >= 2) {
          await currentWindow.setSize(new LogicalSize(width, height));
          desktopLastSize.current = { width, height };
        }

        const [monitor, position] = await Promise.all([
          currentMonitor(),
          currentWindow.outerPosition(),
        ]);

        if (!monitor || cancelled) {
          return;
        }

        const nextPosition = containWindowInWorkArea({
          margin: Math.round(10 * scaleFactor),
          position,
          windowSize: {
            height: Math.round(height * scaleFactor),
            width: Math.round(width * scaleFactor),
          },
          workArea: {
            height: monitor.workArea.size.height,
            width: monitor.workArea.size.width,
            x: monitor.workArea.position.x,
            y: monitor.workArea.position.y,
          },
        });

        if (hasDesktopPositionChanged(position, nextPosition)) {
          await currentWindow.setPosition(new PhysicalPosition(nextPosition.x, nextPosition.y));
        }
      } catch {
        setToast("桌面窗口尺寸同步不可用");
        window.setTimeout(() => setToast(null), 2500);
      }
    }

    function scheduleDesktopSizeSync(delay = 80) {
      window.clearTimeout(desktopResizeTimer.current);

      if (desktopResizeFrame.current) {
        window.cancelAnimationFrame(desktopResizeFrame.current);
      }

      desktopResizeTimer.current = window.setTimeout(() => {
        desktopResizeFrame.current = window.requestAnimationFrame(() => {
          desktopResizeFrame.current = undefined;
          void syncDesktopSize();
        });
      }, delay);
    }

    scheduleDesktopSizeSync(isJourneyExpanded || activeSheet ? 0 : 220);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(() => scheduleDesktopSizeSync(isJourneyExpanded || activeSheet ? 0 : 30));
      const target = activeSheet
        ? document.querySelector<HTMLElement>(".sheet")
        : document.querySelector<HTMLElement>(".journey-widget");

      if (target) {
        resizeObserver.observe(target);
      }
    }

    return () => {
      cancelled = true;
      window.clearTimeout(desktopResizeTimer.current);

      if (desktopResizeFrame.current) {
        window.cancelAnimationFrame(desktopResizeFrame.current);
      }

      resizeObserver?.disconnect();
    };
  }, [activeSheet, isDesktopShell, isJourneyExpanded, selectedPreset.id]);

  useEffect(() => {
    if (!isDesktopShell) {
      return;
    }

    let unlisten: (() => void) | undefined;
    let cancelled = false;

    async function syncDesktopPosition() {
      try {
        const { getCurrentWindow, PhysicalPosition } = await import("@tauri-apps/api/window");
        const currentWindow = getCurrentWindow();
        const savedPosition = loadDesktopWindowPosition();

        if (savedPosition) {
          await currentWindow.setPosition(new PhysicalPosition(savedPosition.x, savedPosition.y));
        }

        unlisten = await currentWindow.onMoved(({ payload }) => {
          if (cancelled) {
            return;
          }

          saveDesktopWindowPosition({
            x: Math.round(payload.x),
            y: Math.round(payload.y),
          });
        });
      } catch {
        setToast("桌面窗口位置同步不可用");
        window.setTimeout(() => setToast(null), 2500);
      }
    }

    syncDesktopPosition();

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [isDesktopShell]);

  useEffect(() => {
    if (!isDesktopShell) {
      return;
    }

    let unlisten: (() => void) | undefined;
    let cancelled = false;

    async function syncManualDesktopResize() {
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        const currentWindow = getCurrentWindow();

        unlisten = await currentWindow.onResized(({ payload }) => {
          if (cancelled) {
            return;
          }

          window.clearTimeout(desktopManualResizeTimer.current);
          desktopManualResizeTimer.current = window.setTimeout(async () => {
            try {
              const scaleFactor = await currentWindow.scaleFactor();
              const logicalWidth = Math.round(payload.width / scaleFactor);
              const nextWidth = clampDesktopWidth(logicalWidth);

              if (Math.abs(nextWidth - selectedPreset.visual.compactWidth) < 10) {
                return;
              }

              setPresets((items) =>
                items.map((item) =>
                  item.id === selectedPreset.id
                    ? {
                        ...item,
                        visual: {
                          ...item.visual,
                          compactWidth: nextWidth,
                        },
                      }
                    : item
                )
              );
            } catch {
              // Manual resize memory is an enhancement; the shell can still run without it.
            }
          }, 260);
        });
      } catch {
        setToast("桌面窗口缩放同步不可用");
        window.setTimeout(() => setToast(null), 2500);
      }
    }

    syncManualDesktopResize();

    return () => {
      cancelled = true;
      unlisten?.();
      window.clearTimeout(desktopManualResizeTimer.current);
    };
  }, [isDesktopShell, selectedPreset.id, selectedPreset.visual.compactWidth]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(reminderPulseTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!notificationsEnabled || snapshot.state === "upcoming" || snapshot.state === "complete") {
      return;
    }

    const pendingReminders = collectPendingDueReminders({
      date: now,
      presetId: selectedPreset.id,
      reminders: snapshot.dueReminders,
      sentKeys: sentReminderNotificationKeys.current,
    });

    if (pendingReminders.length === 0) {
      return;
    }

    const trainCode = selectedServiceCode;
    setReminderPulsing(true);
    window.clearTimeout(reminderPulseTimer.current);
    reminderPulseTimer.current = window.setTimeout(() => setReminderPulsing(false), 5000);

    void sendUserNotification(
      formatReminderNotificationTitle(trainCode),
      formatReminderNotificationBody({
        reminders: pendingReminders,
        serviceName: selectedPreset.name,
      })
    );
  }, [notificationsEnabled, now, selectedPreset, selectedServiceCode, snapshot.dueReminders, snapshot.state]);

  function updateSelectedPreset(nextPreset: JourneyPreset) {
    setPresets((items) => items.map((item) => (item.id === nextPreset.id ? nextPreset : item)));
  }

  function patchSelectedPreset(patch: Partial<JourneyPreset>) {
    const nextPreset = {
      ...selectedPreset,
      ...patch,
    };

    if (patch.startsAt || patch.endsAt) {
      nextPreset.endsAt = normalizeServiceEnd(nextPreset.startsAt, nextPreset.endsAt);
      nextPreset.nodes = nextPreset.nodes.map((node) => ({
        ...node,
        startsAt: clampTimeToService(node.startsAt, nextPreset),
        endsAt: node.endsAt ? clampTimeToService(node.endsAt, nextPreset) : nextPreset.endsAt,
      }));
    }

    updateSelectedPreset(nextPreset);
  }

  function patchVisual(patch: Partial<VisualConfig>) {
    patchSelectedPreset({ visual: { ...selectedPreset.visual, ...patch } });
  }

  async function syncLocalWeather() {
    if (weatherStatus === "loading") {
      return;
    }

    setWeatherStatus("loading");

    try {
      const report = await fetchLocalWeather();
      saveWeatherReport(report);
      setWeatherReport(report);
      setWeatherStatus("ready");
      setToast(formatWeatherReportText(report));
    } catch {
      setWeatherStatus("error");
      setToast("天气同步失败，请检查定位权限");
    }

    window.setTimeout(() => setToast(null), 2800);
  }

  function clearLocalWeather() {
    clearWeatherReport();
    setWeatherReport(null);
    setWeatherStatus("idle");
    setToast("已清除天气缓存");
    window.setTimeout(() => setToast(null), 2200);
  }

  function selectLine(id: string) {
    setSelectedLineId(id);
    const firstPresetInLine = presets.find((item) => item.lineId === id);

    if (firstPresetInLine) {
      setSelectedId(firstPresetInLine.id);
    }

    setNow(new Date());
  }

  function addBreak() {
    const baseStart = parseTime(safeServiceStart(selectedPreset.startsAt));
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

  function addNode(template?: ReminderTemplate) {
    const isTemplate = Boolean(template);

    patchSelectedPreset({
      nodes: [
        ...selectedPreset.nodes,
        {
          id: crypto.randomUUID(),
          label: template?.label ?? "新节点",
          enabled: true,
          mode: isTemplate ? "recurring" : "single",
          startsAt: selectedPreset.startsAt,
          endsAt: selectedPreset.endsAt,
          everyMinutes: template?.everyMinutes ?? 60,
          notify: isTemplate,
          tone: template?.tone ?? "violet",
        },
      ],
    });
  }

  function updateNode(
    id: string,
    patch: Partial<JourneyNode>
  ) {
    patchSelectedPreset({
      nodes: selectedPreset.nodes.map((item) => {
        if (item.id !== id) {
          return item;
        }

        const nextNode = { ...item, ...patch };

        if (patch.mode === "recurring" && !nextNode.endsAt) {
          nextNode.endsAt = selectedPreset.endsAt;
        }

        if (patch.mode === "recurring" && !nextNode.everyMinutes) {
          nextNode.everyMinutes = 60;
        }

        return {
          ...nextNode,
          startsAt: nextNode.startsAt
            ? clampTimeToService(nextNode.startsAt, selectedPreset)
            : safeServiceStart(selectedPreset.startsAt),
          endsAt: nextNode.endsAt
            ? clampTimeToService(nextNode.endsAt, selectedPreset)
            : normalizeServiceEnd(selectedPreset.startsAt, selectedPreset.endsAt),
          everyMinutes: nextNode.everyMinutes
            ? Math.min(240, Math.max(5, Math.round(nextNode.everyMinutes)))
            : nextNode.everyMinutes,
        };
      }),
    });
  }

  function removeNode(id: string) {
    patchSelectedPreset({
      nodes: selectedPreset.nodes.filter((item) => item.id !== id),
    });
  }

  function duplicatePreset() {
    const copy = createPresetCopy(selectedPreset);
    setPresets((items) => [...items, copy]);
    setSelectedId(copy.id);
    setSelectedLineId(copy.lineId);
  }

  function createDraftPreset(lineId: string, visual: VisualConfig): JourneyPreset {
    const draftStart = formatClock(Math.ceil((now.getHours() * 60 + now.getMinutes() + 10) / 15) * 15);
    return {
      id: crypto.randomUUID(),
      lineId,
      name: "新班次号",
      description: "新建班次，按发车和抵达时间自动运行。",
      startsAt: draftStart,
      endsAt: formatClock(parseTime(draftStart) + 90),
      breaks: [],
      checkpoints: [],
      reminders: [
        { kind: "water", label: "喝水", everyMinutes: 45, enabled: true, tone: "mint" },
        { kind: "stand", label: "站立", everyMinutes: 90, enabled: true, tone: "sky" },
        { id: "eye", kind: "custom", label: "护眼", everyMinutes: 20, enabled: true, tone: "amber" },
      ],
      nodes: [
        {
          id: crypto.randomUUID(),
          label: "喝水",
          enabled: true,
          mode: "recurring",
          startsAt: draftStart,
          endsAt: formatClock(parseTime(draftStart) + 90),
          everyMinutes: 45,
          notify: true,
          tone: "mint",
        },
        {
          id: crypto.randomUUID(),
          label: "站立",
          enabled: true,
          mode: "recurring",
          startsAt: draftStart,
          endsAt: formatClock(parseTime(draftStart) + 90),
          everyMinutes: 90,
          notify: true,
          tone: "sky",
        },
        {
          id: crypto.randomUUID(),
          label: "护眼",
          enabled: true,
          mode: "recurring",
          startsAt: draftStart,
          endsAt: formatClock(parseTime(draftStart) + 90),
          everyMinutes: 20,
          notify: true,
          tone: "amber",
        },
      ],
      visual: {
        ...visual,
        mode: visual.mode ?? "rail",
        weather: visual.weather ?? "off",
        scenery: visual.scenery ?? (visual.mode === "scenic" ? "low" : "off"),
      },
    };
  }

  function createPreset() {
    const draftPreset = createDraftPreset(selectedLine.id, selectedPreset.visual);

    setPresets((items) => [...items, draftPreset]);
    setSelectedId(draftPreset.id);
    setSelectedLineId(draftPreset.lineId);
    setJourneyExpanded(true);
    setActiveSheet("settings");
  }

  function createLine() {
    const accent = accentSwatches[lines.length % accentSwatches.length];
    const line: JourneyLine = {
      id: crypto.randomUUID(),
      name: `新线路 ${lines.length + 1}`,
      description: "自定义线路，可用于周六班次、周日班次或项目专线。",
      accent,
    };
    const draftPreset = createDraftPreset(line.id, {
      ...selectedPreset.visual,
      accent,
    });

    setLines((items) => [...items, line]);
    setPresets((items) => [...items, draftPreset]);
    setSelectedLineId(line.id);
    setSelectedId(draftPreset.id);
    setJourneyExpanded(true);
    setActiveSheet("settings");
  }

  function deletePreset(id = selectedPreset.id) {
    if (presets.length <= 1) {
      setToast("至少保留一个班次");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    const deletedPreset = presets.find((item) => item.id === id);
    const nextPresets = presets.filter((item) => item.id !== id);
    const nextPreset =
      nextPresets.find((item) => item.lineId === (deletedPreset?.lineId ?? selectedPreset.lineId)) ??
      nextPresets[0];

    setPresets(nextPresets);

    if (id === selectedPreset.id) {
      setSelectedId(nextPreset.id);
      setSelectedLineId(nextPreset.lineId);
    }
  }

  function deleteLine(id = selectedLine.id) {
    if (lines.length <= 1) {
      setToast("至少保留一条线路");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    const nextLines = lines.filter((line) => line.id !== id);
    const fallbackLine = nextLines.find((line) => line.id === selectedLine.id) ?? nextLines[0];
    let nextPresets = presets.filter((preset) => preset.lineId !== id);

    if (nextPresets.length === 0) {
      nextPresets = [
        createDraftPreset(fallbackLine.id, {
          ...selectedPreset.visual,
          accent: fallbackLine.accent,
        }),
      ];
    }

    setLines(nextLines);
    setPresets(nextPresets);

    if (id === selectedLine.id || !nextPresets.some((preset) => preset.id === selectedPreset.id)) {
      const nextPreset =
        nextPresets.find((preset) => preset.lineId === fallbackLine.id) ?? nextPresets[0];

      setSelectedLineId(nextPreset.lineId);
      setSelectedId(nextPreset.id);
    }

    setNow(new Date());
  }

  function showToast(message: string, duration = 2500) {
    setToast(message);
    window.setTimeout(() => setToast(null), duration);
  }

  function backupFileName() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    return `time-journey-${dateStamp}.json`;
  }

  async function exportConfig() {
    const backup = createJourneyBackup(lines, presets, selectedLine.id, selectedPreset.id);
    const backupText = JSON.stringify(backup, null, 2);
    const suggestedName = backupFileName();

    if (isDesktopShell) {
      try {
        const [{ save }, { invoke }] = await Promise.all([
          import("@tauri-apps/plugin-dialog"),
          import("@tauri-apps/api/core"),
        ]);
        const path = await save({
          defaultPath: suggestedName,
          filters: [{ name: "JSON 配置", extensions: ["json"] }],
        });

        if (!path) {
          showToast("已取消导出");
          return;
        }

        await invoke("write_text_file", { path, contents: backupText });
        showToast("已导出到所选位置");
        return;
      } catch {
        showToast("原生保存面板不可用，已改用浏览器导出");
      }
    }

    try {
      const pickerWindow = window as BrowserFilePickerWindow;

      if (pickerWindow.showSaveFilePicker) {
        const handle = await pickerWindow.showSaveFilePicker({
          suggestedName,
          types: [
            {
              description: "JSON 配置",
              accept: { "application/json": [".json"] },
            },
          ],
        });
        const writable = await handle.createWritable();
        const blob = new Blob([backupText], { type: "application/json" });

        await writable.write(blob);
        await writable.close();
        showToast("已导出到所选位置");
        return;
      }
    } catch (error) {
      if (isFileDialogAbort(error)) {
        showToast("已取消导出");
        return;
      }

      showToast("保存位置选择失败，已改用下载");
    }

    const blob = new Blob([backupText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = suggestedName;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
    showToast("已下载到浏览器默认目录");
  }

  function requestImportConfig() {
    setImportPanelOpen(true);
  }

  async function chooseImportFile() {
    setImportChoosing(true);

    try {
      if (isDesktopShell) {
        const [{ open }, { invoke }] = await Promise.all([
          import("@tauri-apps/plugin-dialog"),
          import("@tauri-apps/api/core"),
        ]);
        const path = await open({
          multiple: false,
          filters: [{ name: "JSON 配置", extensions: ["json"] }],
        });

        if (!path || Array.isArray(path)) {
          showToast("已取消选择文件");
          return;
        }

        const rawValue = await invoke<string>("read_text_file", { path });
        prepareImportBackup(rawValue);
        return;
      }

      const pickerWindow = window as BrowserFilePickerWindow;

      if (pickerWindow.showOpenFilePicker) {
        const [handle] = await pickerWindow.showOpenFilePicker({
          excludeAcceptAllOption: false,
          multiple: false,
          types: [
            {
              description: "JSON 配置",
              accept: { "application/json": [".json"] },
            },
          ],
        });

        if (!handle) {
          showToast("已取消选择文件");
          return;
        }

        const file = await handle.getFile();
        prepareImportBackup(await file.text());
        return;
      }
    } catch (error) {
      if (isFileDialogAbort(error)) {
        showToast("已取消选择文件");
        return;
      }

      showToast("文件选择不可用，已改用基础导入");
    } finally {
      setImportChoosing(false);
    }

    const input = importInputRef.current;

    if (!input) {
      setImportChoosing(false);
      return;
    }

    const releaseChoosing = () => {
      window.setTimeout(() => setImportChoosing(false), 220);
    };

    setImportChoosing(true);
    window.addEventListener("focus", releaseChoosing, { once: true });
    window.setTimeout(() => setImportChoosing(false), 15000);
    input.click();
  }

  function prepareImportBackup(rawValue: string) {
    try {
      const backup = parseJourneyBackup(rawValue);
      setPendingImport(backup);
      setImportPanelOpen(true);
      setActiveSheet("presets");
      showToast("已读取配置，确认后导入");
    } catch {
      showToast("导入失败，请检查配置文件");
    }
  }

  async function importConfig(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setImportChoosing(false);

    if (!file) {
      return;
    }

    prepareImportBackup(await file.text());
  }

  function confirmImportConfig() {
    if (!pendingImport) {
      return;
    }

    setLines(pendingImport.lines);
    setPresets(pendingImport.presets);
    setSelectedLineId(pendingImport.selectedLineId);
    setSelectedId(pendingImport.selectedPresetId);
    setPendingImport(null);
    setImportPanelOpen(false);
    setImportChoosing(false);
    setNow(new Date());
    setToast("已导入配置");
    window.setTimeout(() => setToast(null), 2500);
  }

  function cancelImportConfig() {
    setPendingImport(null);
    setImportPanelOpen(false);
    setImportChoosing(false);
  }

  async function sendUserNotification(title: string, body: string) {
    if (isDesktopShell) {
      try {
        const { sendNotification } = await import("@tauri-apps/plugin-notification");
        sendNotification({ title, body });
        return true;
      } catch {
        // Fall through to Web Notification when the desktop plugin is unavailable.
      }
    }

    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body });
      return true;
    }

    return false;
  }

  async function requestDesktopNotifications() {
    try {
      const { isPermissionGranted, requestPermission } = await import("@tauri-apps/plugin-notification");
      const alreadyGranted = await isPermissionGranted();

      if (alreadyGranted) {
        setNotificationsEnabled(true);
        setToast("通知已开启，到站提醒会自动发送");
        window.setTimeout(() => setToast(null), 2500);
        return true;
      }

      const result = await requestPermission();
      const granted = result === "granted";
      setNotificationsEnabled(granted);
      setToast(granted ? "桌面通知已开启，到站提醒会自动发送" : "通知未开启");

      window.setTimeout(() => setToast(null), 2500);
      return true;
    } catch {
      return false;
    }
  }

  async function requestNotifications() {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      setToast("全局桌面通知已关闭");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    if (isDesktopShell) {
      const handledByDesktop = await requestDesktopNotifications();

      if (handledByDesktop) {
        return;
      }
    }

    if (typeof Notification === "undefined") {
      setToast("当前浏览器不支持通知");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    if (Notification.permission === "granted") {
      setNotificationsEnabled(true);
      setToast("通知已开启，到站提醒会自动发送");
      window.setTimeout(() => setToast(null), 2500);
      return;
    }

    const result = await Notification.requestPermission();
    setNotificationsEnabled(result === "granted");
    setToast(result === "granted" ? "通知已开启，到站提醒会自动发送" : "通知未开启");

    window.setTimeout(() => setToast(null), 2500);
  }

  async function runDesktopWindowCommand(action: "minimize" | "close" | "quit") {
    try {
      if (action === "quit") {
        const { invoke } = await import("@tauri-apps/api/core");
        await invoke("quit_app");
        return;
      }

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

  function resizeDesktopToEstimatedState(state: DesktopHeightState, delay = 0) {
    if (!isDesktopShell) {
      return;
    }

    window.setTimeout(() => {
      void (async () => {
        try {
          const { getCurrentWindow, LogicalSize } = await import("@tauri-apps/api/window");
          const currentWindow = getCurrentWindow();
          const [currentSize, scaleFactor] = await Promise.all([
            currentWindow.innerSize(),
            currentWindow.scaleFactor(),
          ]);
          const width = Math.round(currentSize.width / scaleFactor);
          const height = estimateDesktopHeight(width, state);

          await currentWindow.setSize(new LogicalSize(width, height));
          desktopLastSize.current = { width, height };
        } catch {
          // The regular ResizeObserver-driven sync remains the fallback.
        }
      })();
    }, delay);
  }

  function toggleJourneyExpanded() {
    const nextValue = !isJourneyExpanded;

    resizeDesktopToEstimatedState(nextValue ? "expanded" : "collapsed", nextValue ? 0 : 260);
    setJourneyExpanded(nextValue);
  }

  return (
    <main
      className="app"
      data-desktop-shell={isDesktopShell}
      style={
        {
          "--app-accent": selectedPreset.visual.accent,
          "--accent": selectedPreset.visual.accent,
          "--compact-width": `${selectedPreset.visual.compactWidth}px`,
        } as React.CSSProperties
      }
    >
      <section className="phone-shell" aria-label="Time Journey app">
        <JourneyWidget
          line={selectedLine}
          now={now}
          preset={selectedPreset}
          serviceCodeText={selectedServiceCode}
          snapshot={snapshot}
          expanded={isJourneyExpanded}
          isDesktopShell={isDesktopShell}
          isReminderPulsing={isReminderPulsing}
          notificationsEnabled={notificationsEnabled}
          weatherReport={weatherReport}
          onToggleExpanded={toggleJourneyExpanded}
          onOpenPresets={() => setActiveSheet("presets")}
          onOpenSettings={() => setActiveSheet("settings")}
          onRequestNotifications={requestNotifications}
          onDesktopWindowCommand={runDesktopWindowCommand}
        />
      </section>

      <Sheet
        open={activeSheet === "presets"}
        title="班次"
        onClose={() => setActiveSheet(null)}
      >
        <PresetPanel
          lines={lines}
          isImportPanelOpen={isImportPanelOpen}
          isImportChoosing={isImportChoosing}
          now={now}
          pendingImport={pendingImport}
          presets={presets}
          selectedLineId={selectedLine.id}
          selectedId={selectedPreset.id}
          onSelectLine={selectLine}
          onSelect={(id) => {
            const preset = presets.find((item) => item.id === id);

            if (preset) {
              setSelectedLineId(preset.lineId);
              setSelectedId(id);
            }

            setNow(new Date());
            setActiveSheet(null);
          }}
          onCreate={createPreset}
          onCreateLine={createLine}
          onDuplicate={duplicatePreset}
          onDelete={deletePreset}
          onDeleteLine={deleteLine}
          onCancelImport={cancelImportConfig}
          onChooseImportFile={chooseImportFile}
          onConfirmImport={confirmImportConfig}
          onExport={exportConfig}
          onRequestImport={requestImportConfig}
        />
      </Sheet>

      <Sheet
        open={activeSheet === "settings"}
        title="班次配置"
        onClose={() => setActiveSheet(null)}
      >
        <EditorPanel
          desktopAllSpacesEnabled={desktopAllSpacesEnabled}
          desktopBehaviorDiagnostics={desktopBehaviorDiagnostics}
          isDesktopShell={isDesktopShell}
          lines={lines}
          selectedLine={selectedLine}
          preset={selectedPreset}
          weatherReport={weatherReport}
          weatherStatus={weatherStatus}
          onPatch={patchSelectedPreset}
          onMoveToLine={(lineId) => {
            patchSelectedPreset({ lineId });
            setSelectedLineId(lineId);
          }}
          onPatchVisual={patchVisual}
          onSyncWeather={syncLocalWeather}
          onClearWeather={clearLocalWeather}
          onToggleDesktopAllSpaces={() => setDesktopAllSpacesEnabled((value) => !value)}
          onAddBreak={addBreak}
          onUpdateBreak={updateBreak}
          onRemoveBreak={removeBreak}
          onAddNode={addNode}
          onUpdateNode={updateNode}
          onRemoveNode={removeNode}
        />
      </Sheet>

      <input
        className="visually-hidden"
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        tabIndex={-1}
        onChange={importConfig}
      />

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
  lines: JourneyLine[];
  isImportPanelOpen: boolean;
  isImportChoosing: boolean;
  now: Date;
  pendingImport: JourneyBackup | null;
  presets: JourneyPreset[];
  selectedLineId: string;
  selectedId: string;
  onSelectLine: (id: string) => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onCreateLine: () => void;
  onDuplicate: () => void;
  onDelete: (id: string) => void;
  onDeleteLine: (id: string) => void;
  onCancelImport: () => void;
  onChooseImportFile: () => void;
  onConfirmImport: () => void;
  onExport: () => void;
  onRequestImport: () => void;
};

function PresetPanel({
  lines,
  isImportPanelOpen,
  isImportChoosing,
  now,
  pendingImport,
  presets,
  selectedLineId,
  selectedId,
  onSelectLine,
  onSelect,
  onCreate,
  onCreateLine,
  onDuplicate,
  onDelete,
  onDeleteLine,
  onCancelImport,
  onChooseImportFile,
  onConfirmImport,
  onExport,
  onRequestImport,
}: PresetPanelProps) {
  const [deleteMode, setDeleteMode] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ type: "line" | "preset"; id: string } | null>(null);
  const selectedLine = lines.find((line) => line.id === selectedLineId) ?? lines[0] ?? defaultLines[0];
  const linePresets = presets.filter((preset) => preset.lineId === selectedLine.id);
  const actionsDisabled = isImportPanelOpen || isImportChoosing;

  useEffect(() => {
    setPendingDelete(null);
  }, [selectedLine.id]);

  function toggleDeleteMode() {
    if (actionsDisabled) {
      return;
    }

    setDeleteMode((value) => !value);
    setPendingDelete(null);
  }

  function handleSelectKey(event: React.KeyboardEvent<HTMLElement>, action: () => void) {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    action();
  }

  function requestCardDelete(
    event: React.MouseEvent<HTMLButtonElement>,
    type: "line" | "preset",
    id: string
  ) {
    event.stopPropagation();

    if (actionsDisabled) {
      return;
    }

    if (pendingDelete?.type === type && pendingDelete.id === id) {
      if (type === "line") {
        onDeleteLine(id);
      } else {
        onDelete(id);
      }

      setPendingDelete(null);
      setDeleteMode(false);
      return;
    }

    setPendingDelete({ type, id });
  }

  return (
    <section className="preset-panel" aria-label="Presets">
      <div className="line-switcher" data-disabled={actionsDisabled} role="tablist" aria-label="线路">
        {lines.map((line) => {
          const count = presets.filter((preset) => preset.lineId === line.id).length;
          const isPendingDelete = pendingDelete?.type === "line" && pendingDelete.id === line.id;

          return (
            <div
              className="line-tab"
              data-selected={line.id === selectedLine.id}
              data-delete-mode={deleteMode}
              key={line.id}
              role="tab"
              tabIndex={actionsDisabled ? -1 : 0}
              aria-disabled={actionsDisabled}
              aria-selected={line.id === selectedLine.id}
              onClick={() => {
                if (!actionsDisabled) {
                  onSelectLine(line.id);
                }
              }}
              onKeyDown={(event) => handleSelectKey(event, () => {
                if (!actionsDisabled) {
                  onSelectLine(line.id);
                }
              })}
              style={{ "--line-accent": line.accent } as React.CSSProperties}
            >
              <span className="line-tab-mark" />
              <span>
                <strong>{line.name}</strong>
                <small>{count} 班</small>
              </span>
              {deleteMode ? (
                <button
                  className="card-delete-dot"
                  data-confirm={isPendingDelete}
                  type="button"
                  aria-label={isPendingDelete ? `确认删除线路 ${line.name}` : `准备删除线路 ${line.name}`}
                  title={isPendingDelete ? "再次点击确认删除" : "删除线路"}
                  disabled={actionsDisabled}
                  onClick={(event) => requestCardDelete(event, "line", line.id)}
                >
                  {isPendingDelete ? "确认" : <Trash2 size={12} />}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      <div
        className="departure-board"
        style={{ "--line-accent": selectedLine.accent } as React.CSSProperties}
      >
        <div className="departure-board-header">
          <span>{selectedLine.name}</span>
          <span>{linePresets.length} SERVICES</span>
        </div>

        <div className="preset-list">
          {linePresets.map((preset) => {
            const code = serviceCode(preset, now, presets);
            const presetSnapshot = createSnapshot(preset, now);
            const progressPercent = Math.round(presetSnapshot.effectiveProgress * 100);
            const cardStateText = formatPresetCardState(preset, presetSnapshot, now);
            const isOvernight = isOvernightService(preset);
            const isPendingDelete = pendingDelete?.type === "preset" && pendingDelete.id === preset.id;

            return (
              <div
                className="preset-item"
                data-state={presetSnapshot.state}
                data-selected={preset.id === selectedId}
                data-delete-mode={deleteMode}
                key={preset.id}
                role="button"
                tabIndex={actionsDisabled ? -1 : 0}
                aria-disabled={actionsDisabled}
                onClick={() => {
                  if (!actionsDisabled) {
                    onSelect(preset.id);
                  }
                }}
                onKeyDown={(event) => handleSelectKey(event, () => {
                  if (!actionsDisabled) {
                    onSelect(preset.id);
                  }
                })}
                style={{ "--accent": preset.visual.accent } as React.CSSProperties}
              >
                <span className="preset-code">{code}</span>
                <span className="preset-main">
                  <strong>{preset.name}</strong>
                  <small>{preset.description}</small>
                </span>
                <span className="preset-time">
                  <small className="preset-state">{cardStateText}</small>
                  <strong>{preset.startsAt}</strong>
                  <small>抵达 {isOvernight ? "次日 " : ""}{preset.endsAt}</small>
                </span>
                {deleteMode ? (
                  <button
                    className="card-delete-dot"
                    data-confirm={isPendingDelete}
                    type="button"
                    aria-label={isPendingDelete ? `确认删除班次 ${preset.name}` : `准备删除班次 ${preset.name}`}
                    title={isPendingDelete ? "再次点击确认删除" : "删除班次"}
                    disabled={actionsDisabled}
                    onClick={(event) => requestCardDelete(event, "preset", preset.id)}
                  >
                    {isPendingDelete ? "确认" : <Trash2 size={12} />}
                  </button>
                ) : null}
              </div>
            );
          })}
          {linePresets.length === 0 ? (
            <div className="empty-state">
              <strong>这条线路还没有班次</strong>
              <span>新增一个班次后，它会按发车和抵达时间自动运行。</span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="panel-actions">
        <button type="button" onClick={onCreate} disabled={actionsDisabled}>
          <Plus size={16} />
          新增
        </button>
        <button type="button" onClick={onCreateLine} disabled={actionsDisabled}>
          <Train size={16} />
          新线路
        </button>
        <button type="button" onClick={onDuplicate} disabled={actionsDisabled}>
          <Copy size={16} />
          复制
        </button>
        <button type="button" data-active={deleteMode} onClick={toggleDeleteMode} disabled={actionsDisabled}>
          <Trash2 size={16} />
          {deleteMode ? "退出删除" : "删除"}
        </button>
        {actionsDisabled ? (
          <button type="button" disabled>
            <Download size={16} />
            备份
          </button>
        ) : (
          <details className="panel-action-menu" data-floating-menu data-no-drag>
            <summary>
              <Download size={16} />
              备份
            </summary>
            <div className="panel-action-menu-popover" role="menu" aria-label="配置备份">
              <button
                type="button"
                role="menuitem"
                onClick={(event) => {
                  onExport();
                  event.currentTarget.closest("details")?.removeAttribute("open");
                }}
              >
                <Download size={15} />
                导出配置
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={(event) => {
                  onRequestImport();
                  event.currentTarget.closest("details")?.removeAttribute("open");
                }}
              >
                <Upload size={15} />
                导入配置
              </button>
            </div>
          </details>
        )}
      </div>

      {isImportPanelOpen ? (
        <div className="backup-panel">
          <div>
            <strong>{pendingImport ? "导入预览" : "导入配置"}</strong>
            <span>
              {pendingImport
                ? `${pendingImport.lines.length} 条线路 · ${pendingImport.presets.length} 个班次`
                : "选择 JSON 备份文件"}
            </span>
          </div>
          <div>
            <button type="button" onClick={onCancelImport}>
              取消
            </button>
            {pendingImport ? (
              <button type="button" onClick={onConfirmImport}>
                确认导入
              </button>
            ) : (
              <button type="button" onClick={onChooseImportFile} disabled={isImportChoosing}>
                <Upload size={16} />
                {isImportChoosing ? "选择中" : "选择文件"}
              </button>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

type JourneyWidgetProps = {
  line: JourneyLine;
  now: Date;
  preset: JourneyPreset;
  serviceCodeText: string;
  snapshot: ReturnType<typeof createSnapshot>;
  expanded: boolean;
  isDesktopShell: boolean;
  isReminderPulsing: boolean;
  notificationsEnabled: boolean;
  weatherReport: WeatherReport | null;
  onToggleExpanded: () => void;
  onOpenPresets: () => void;
  onOpenSettings: () => void;
  onRequestNotifications: () => void;
  onDesktopWindowCommand: (action: "minimize" | "close" | "quit") => void;
};

function JourneyWidget({
  line,
  now,
  preset,
  serviceCodeText,
  snapshot,
  expanded,
  isDesktopShell,
  isReminderPulsing,
  notificationsEnabled,
  weatherReport,
  onToggleExpanded,
  onOpenPresets,
  onOpenSettings,
  onRequestNotifications,
  onDesktopWindowCommand,
}: JourneyWidgetProps) {
  const visualMode = preset.visual.mode ?? "rail";
  const isOvernight = isOvernightService(preset);
  const weatherSetting = preset.visual.weather ?? "off";
  const weatherLayer = resolveWeatherLayer(weatherSetting, weatherReport);
  const sceneryMode = preset.visual.scenery ?? (visualMode === "scenic" ? "low" : "off");
  const motionMode = preset.visual.motion ?? "normal";
  const showScenery = visualMode === "scenic" && sceneryMode !== "off";
  const showWeather = weatherLayer !== "off" && weatherLayer !== "clear" && visualMode !== "calm";
  const progressPercent = Math.round(snapshot.effectiveProgress * 100);
  const breakEvents = snapshot.events.filter((event) => event.type === "break");
  const markerEvents = snapshot.events.filter((event) => event.type !== "break");
  const markerClusters = groupRouteMarkers(markerEvents);
  const nextDepartureText = formatNextDepartureText(preset, now);
  const nextStopText =
    snapshot.state === "upcoming"
      ? `待发车 · ${nextDepartureText}`
      : snapshot.state === "complete"
        ? `已抵达 · ${nextDepartureText}`
        : snapshot.activeBreak
          ? formatActiveBreakText(snapshot.activeBreak)
          : snapshot.nextBreak
            ? formatNextBreakText(snapshot.nextBreak)
            : "直达终点";
  const reminderText =
    snapshot.state === "upcoming"
      ? "提醒随发车启动"
      : snapshot.state === "complete"
        ? "下一班提醒待启动"
        : snapshot.nextReminder
          ? formatNextReminderText(snapshot.nextReminder)
          : "暂无提醒";
  const footMetaText =
    snapshot.state === "upcoming" || snapshot.state === "complete"
      ? ""
      : formatDuration(snapshot.remainingActiveMinutes);
  const weatherText =
    weatherSetting === "auto"
      ? weatherReport
        ? formatWeatherReportText(weatherReport)
        : "本地天气待同步"
      : formatManualWeatherText(weatherLayer);
  const showWeatherGlyph = Boolean(weatherText) && weatherLayer !== "off";
  const currentTimeText = formatClock(now.getHours() * 60 + now.getMinutes());
  const controlPanelMessages = buildControlPanelMessages({
    snapshot,
    weatherLayer,
    weatherReport,
    weatherText,
  });
  const scrollingPanelMessages =
    controlPanelMessages.length > 1 ? [...controlPanelMessages, ...controlPanelMessages] : controlPanelMessages;
  const [panelMotion, setPanelMotion] = useState<"idle" | "opening" | "closing">("idle");
  const previousExpandedRef = useRef(expanded);
  const desktopDragWindowRef = useRef<DesktopDragWindow | null>(null);
  const desktopDragCommandRef = useRef<DesktopDragCommand | null>(null);
  const suppressNextToggleRef = useRef(false);
  const [quitConfirmArmed, setQuitConfirmArmed] = useState(false);

  useEffect(() => {
    if (previousExpandedRef.current === expanded) {
      return;
    }

    const nextMotion = expanded ? "opening" : "closing";
    previousExpandedRef.current = expanded;
    setPanelMotion(nextMotion);

    const timer = window.setTimeout(() => setPanelMotion("idle"), expanded ? 280 : 240);
    return () => window.clearTimeout(timer);
  }, [expanded]);

  useEffect(() => {
    if (!isDesktopShell) {
      desktopDragWindowRef.current = null;
      desktopDragCommandRef.current = null;
      return;
    }

    let cancelled = false;

    async function prepareDesktopDragWindow() {
      try {
        const [{ getCurrentWindow }, { invoke }] = await Promise.all([
          import("@tauri-apps/api/window"),
          import("@tauri-apps/api/core"),
        ]);

        if (!cancelled) {
          desktopDragWindowRef.current = getCurrentWindow();
          desktopDragCommandRef.current = () => invoke("start_window_drag");
        }
      } catch {
        desktopDragWindowRef.current = null;
        desktopDragCommandRef.current = null;
      }
    }

    prepareDesktopDragWindow();

    return () => {
      cancelled = true;
      desktopDragWindowRef.current = null;
      desktopDragCommandRef.current = null;
    };
  }, [isDesktopShell]);

  useEffect(() => {
    if (!quitConfirmArmed) {
      return;
    }

    const timer = window.setTimeout(() => setQuitConfirmArmed(false), 3200);
    return () => window.clearTimeout(timer);
  }, [quitConfirmArmed]);

  function runAction(event: React.MouseEvent<HTMLButtonElement>, action: () => void) {
    event.stopPropagation();
    action();
  }

  function runQuitAction(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();

    if (!quitConfirmArmed) {
      setQuitConfirmArmed(true);
      return;
    }

    onDesktopWindowCommand("quit");
  }

  function triggerDesktopDrag() {
    const desktopWindow = desktopDragWindowRef.current;
    const startDragFromBackend = desktopDragCommandRef.current;

    if (startDragFromBackend) {
      void startDragFromBackend().catch(() => desktopWindow?.startDragging().catch(() => {}));
      return;
    }

    void desktopWindow?.startDragging().catch(() => {});
  }

  function beginDesktopDragGesture(event: React.MouseEvent<HTMLElement>) {
    if (!isDesktopShell || event.button !== 0 || isInteractiveDragTarget(event.target)) {
      return;
    }

    const startX = event.clientX;
    const startY = event.clientY;
    let dragStarted = false;

    function cleanup() {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", cleanup);
    }

    function handleMouseMove(moveEvent: MouseEvent) {
      if (dragStarted) {
        return;
      }

      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      if (Math.hypot(deltaX, deltaY) < 4) {
        return;
      }

      dragStarted = true;
      suppressNextToggleRef.current = true;
      moveEvent.preventDefault();
      triggerDesktopDrag();
      cleanup();
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", cleanup, { once: true });
  }

  function handleCoreClick() {
    if (suppressNextToggleRef.current) {
      suppressNextToggleRef.current = false;
      return;
    }

    onToggleExpanded();
  }

  function handleCoreKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    onToggleExpanded();
  }

  return (
    <section
      className="journey-widget"
      data-expanded={expanded}
      data-reminder-pulse={isReminderPulsing}
      style={
        {
          "--accent": preset.visual.accent,
          "--line-accent": line.accent,
          "--compact-width": `${preset.visual.compactWidth}px`,
          "--island-progress": snapshot.effectiveProgress,
          "--vehicle-x": `${snapshot.vehiclePosition * 100}%`,
        } as React.CSSProperties
      }
      data-panel-motion={panelMotion}
      data-mode={visualMode}
      data-motion={motionMode}
      data-weather={weatherLayer}
      data-weather-setting={weatherSetting}
      data-scenery={sceneryMode}
      aria-label="Train service progress"
    >
      <div
        className="train-island-core"
        data-expanded={expanded}
        role="button"
        tabIndex={0}
        aria-label={expanded ? "收起班次岛" : "展开班次岛"}
        aria-expanded={expanded}
        onClick={handleCoreClick}
        onMouseDown={isDesktopShell ? beginDesktopDragGesture : undefined}
        onKeyDown={handleCoreKeyDown}
      >
        <div className="service-topline">
          <span
            className="service-code"
          >
            {serviceCodeText}
          </span>
          <span className="service-time">
            <span className="service-line-mark" aria-hidden="true" />
            <span className="service-now-compact" aria-label={`现在 ${currentTimeText}`}>
              <span className="service-now-prefix">现在</span>
              <span className="service-now-time">{currentTimeText}</span>
            </span>
            <span className="service-time-label">
              {line.name} · {isOvernight ? "夜行 · " : ""}
              {preset.startsAt} - {preset.endsAt}
              {isOvernight ? " +1" : ""}
            </span>
          </span>
          <span className="status-chip" data-state={snapshot.state}>
            {statusText[snapshot.state]}
          </span>
        </div>

        <div className="service-mainline">
          <h2>{serviceDisplayName(preset)}</h2>
          <div
            className="route-control-panel"
            data-scrolling={controlPanelMessages.length > 1}
            aria-hidden={expanded}
          >
            <span className="control-panel-track">
              {scrollingPanelMessages.map((message, index) => (
                <span className="control-panel-message" key={`${message}-${index}`}>
                  {message}
                </span>
              ))}
            </span>
          </div>
          <strong>{progressPercent}%</strong>
        </div>

        <div
          className="route"
          data-mode={visualMode}
          data-state={snapshot.state}
          data-vehicle={preset.visual.vehicle}
          data-weather={weatherLayer}
          data-weather-setting={weatherSetting}
          data-scenery={sceneryMode}
        >
          {showScenery || showWeather ? (
            <div className="route-scenery" data-scenery={sceneryMode} aria-hidden="true">
              {showScenery ? (
                <>
                  <span className="scenery-tree one" />
                  <span className="scenery-station-mini" />
                  <span className="scenery-house one" />
                  <span className="scenery-tree two" />
                  {sceneryMode === "full" ? (
                    <>
                      <span className="scenery-tree three" />
                      <span className="scenery-house two" />
                    </>
                  ) : null}
                </>
              ) : null}
              {showWeather ? <span className={`weather-layer weather-${weatherLayer}`} /> : null}
            </div>
          ) : null}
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
            {markerClusters.map((cluster) => {
              const event = cluster.events[0];

              if (cluster.events.length === 1) {
                return (
                  <span
                    className={`event-tick ${event.type}`}
                    data-phase={event.phase}
                    data-tone={event.tone}
                    key={cluster.id}
                    aria-hidden="true"
	                    title={event.label}
	                    style={{
	                      left: compactMarkerLeft(event.position),
	                      "--node-color": nodeToneColor(event.tone),
	                    } as React.CSSProperties}
	                  />
                );
              }

              return (
                <span
                  className="event-cluster"
                  data-count={cluster.events.length}
                  data-phase={cluster.phase}
                  key={cluster.id}
	                  aria-hidden="true"
	                  title={cluster.label}
	                  style={{ left: compactMarkerLeft(cluster.position) }}
	                >
                  {cluster.events.slice(0, 4).map((item) => (
                    <span
                      className="event-cluster-dot"
                      data-tone={item.tone}
                      key={item.id}
                      style={{ "--node-color": nodeToneColor(item.tone) } as React.CSSProperties}
                    />
                  ))}
                </span>
              );
            })}
            {breakEvents.map((event) => (
              snapshot.activeBreak?.id === event.id ? null : (
                <span
                  className="station"
                  key={`${event.id}-station`}
                  aria-hidden="true"
                  style={{ left: `${event.position * 100}%` }}
                />
              )
            ))}
            <span className="station start" />
            <span className="station end" />
            <span className="vehicle" aria-hidden="true">
              {preset.visual.vehicle === "train" ? <Train size={17} /> : null}
            </span>
          </div>
        </div>

        <div className="service-footline">
          <span>现在 {currentTimeText} · {nextStopText}</span>
          {showWeatherGlyph || footMetaText ? (
            <span className="foot-meta">
              {showWeatherGlyph ? <span className="weather-mini">{weatherIcon(weatherLayer, 13)}</span> : null}
              {footMetaText}
            </span>
          ) : null}
        </div>
      </div>

      {expanded ? (
        <div className="island-expanded-panel" onClick={(event) => event.stopPropagation()}>
          <div className="metric-row">
            <div>
              <span className="metric-value">{progressPercent}%</span>
              <span className="metric-label">运行进度</span>
            </div>
            <div>
              <span className="metric-value">{formatDuration(snapshot.remainingActiveMinutes)}</span>
              <span className="metric-label">剩余有效里程</span>
            </div>
          </div>

          <div className="journey-status">
            <div>
              <Clock3 size={16} />
              <span>{nextStopText}</span>
            </div>
            <div>
              <Droplets size={16} />
              <span>{reminderText}</span>
            </div>
            {weatherText ? (
              <div>
                {weatherIcon(weatherLayer)}
                <span>{weatherText}</span>
              </div>
            ) : null}
          </div>

          <div className="widget-actions">
            <button type="button" onClick={(event) => runAction(event, onOpenPresets)}>
              <List size={17} />
              班次
            </button>
            <button type="button" onClick={(event) => runAction(event, onOpenSettings)}>
              <SlidersHorizontal size={17} />
              配置
            </button>
            <button type="button" onClick={(event) => runAction(event, onRequestNotifications)}>
              {notificationsEnabled ? <Bell size={17} /> : <BellOff size={17} />}
              {notificationsEnabled ? "全局通知" : "通知关闭"}
            </button>
            {isDesktopShell ? (
              <>
                <button type="button" onClick={(event) => runAction(event, () => onDesktopWindowCommand("minimize"))}>
                  <Minus size={17} />
                  最小化
                </button>
                <button type="button" onClick={(event) => runAction(event, () => onDesktopWindowCommand("close"))}>
                  <X size={17} />
                  隐藏
                </button>
                <button
                  type="button"
                  data-danger={quitConfirmArmed}
                  onClick={runQuitAction}
                  title={quitConfirmArmed ? "再次点击退出应用" : "退出应用"}
                >
                  <Power size={17} />
                  {quitConfirmArmed ? "确认退出" : "退出"}
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function serviceCode(preset: JourneyPreset, date: Date, presets: JourneyPreset[]) {
  const prefix = servicePrefix(preset.visual.vehicle);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dateCode = `${month}${day.toString().padStart(2, "0")}`;
  const sequence = Math.max(1, presets.findIndex((item) => item.id === preset.id) + 1);

  return `${prefix}${dateCode}-${sequence}`;
}

function serviceDisplayName(preset: JourneyPreset) {
  const withoutCode = preset.name
    .replace(/^(\d{1,2}月\d{1,2}日)?[a-z]\d{2,4}(?:-\d+)?(?:次)?[\s·-]*/i, "")
    .trim();
  return withoutCode || preset.name;
}

function servicePrefix(vehicle: JourneyPreset["visual"]["vehicle"]) {
  return vehicle === "dot" ? "D" : "G";
}

function buildControlPanelMessages({
  snapshot,
  weatherLayer,
  weatherReport,
  weatherText,
}: {
  snapshot: ReturnType<typeof createSnapshot>;
  weatherLayer: ResolvedWeatherLayer;
  weatherReport: WeatherReport | null;
  weatherText: string;
}) {
  const messages: string[] = [];

  if (snapshot.activeBreak) {
    messages.push(`停靠中：${formatInlineLabel(snapshot.activeBreak.label, "停靠站")}`);
  } else if (snapshot.nextBreak) {
    const minutesUntilBreak = minutesUntilServiceTime(snapshot, snapshot.nextBreak.startsAt);

    if (
      minutesUntilBreak >= 0 &&
      minutesUntilBreak <= controlPanelNoticeThresholdMinutes
    ) {
      messages.push(`下一站：${formatInlineLabel(snapshot.nextBreak.label, "停靠站")}`);
    }
  }

  if (snapshot.nextReminder) {
    const minutesUntilReminder = snapshot.nextReminder.dueAtMinute - snapshot.nowMinute;

    if (
      minutesUntilReminder >= 0 &&
      minutesUntilReminder <= controlPanelNoticeThresholdMinutes
    ) {
      const reminderLabel = formatInlineLabel(snapshot.nextReminder.label, "提醒");
      const countdownText = formatCountdownMinutes(minutesUntilReminder);
      messages.push(countdownText === "即将" ? `${reminderLabel} 即将` : `${reminderLabel} ${countdownText}后`);
    }
  }

  const weatherLabel = formatControlPanelWeather(weatherLayer, weatherReport, weatherText);

  if (weatherLabel) {
    messages.push(`天气：${weatherLabel}`);
  }

  if (weatherReport?.temperature !== undefined) {
    messages.push(`气温：${weatherReport.temperature}°C`);
  }

  return messages.length > 0 ? messages : ["运行正常"];
}

function minutesUntilServiceTime(
  snapshot: ReturnType<typeof createSnapshot>,
  clock: string
) {
  let targetMinute = parseTime(clock);

  if (snapshot.endMinute > dayMinutes && targetMinute < snapshot.startMinute) {
    targetMinute += dayMinutes;
  }

  return targetMinute - snapshot.nowMinute;
}

function formatCountdownMinutes(minutes: number) {
  const safeMinutes = Math.max(0, Math.ceil(minutes));
  return safeMinutes === 0 ? "即将" : `${safeMinutes}min`;
}

function formatInlineLabel(value: string | undefined, fallback: string) {
  return value?.trim() || fallback;
}

function formatControlPanelWeather(
  weatherLayer: ResolvedWeatherLayer,
  weatherReport: WeatherReport | null,
  weatherText: string
) {
  if (weatherLayer === "off" || weatherLayer === "clear") {
    return "";
  }

  if (weatherLayer === "rain" || weatherLayer === "snow" || weatherLayer === "fog") {
    return weatherControlText[weatherLayer];
  }

  if (weatherLayer === "cloud") {
    return "多云";
  }

  return weatherReport?.label.replace(/^本地/, "") || weatherText.replace(/^手动/, "");
}

function formatPresetCardState(
  preset: JourneyPreset,
  snapshot: ReturnType<typeof createSnapshot>,
  date: Date
) {
  const progressPercent = Math.round(snapshot.effectiveProgress * 100);

  if (snapshot.state === "upcoming") {
    return formatNextDepartureText(preset, date);
  }

  if (snapshot.state === "complete") {
    return `下一班 · ${formatNextDepartureText(preset, date)}`;
  }

  return `${statusText[snapshot.state]} · ${progressPercent}%`;
}

function formatNextDepartureText(preset: JourneyPreset, date: Date) {
  const startsAt = safeServiceStart(preset.startsAt);
  const startMinute = parseTime(startsAt);
  const currentMinute = date.getHours() * 60 + date.getMinutes();
  const isToday = currentMinute < startMinute;
  const minutesToDeparture = isToday
    ? startMinute - currentMinute
    : startMinute + dayMinutes - currentMinute;

  return `${isToday ? "今日" : "明日"} ${startsAt} 发车 · ${formatDuration(minutesToDeparture)}`;
}

function isInteractiveDragTarget(target: EventTarget | null) {
  return target instanceof Element
    ? Boolean(target.closest("button, input, select, textarea, a, [data-no-drag]"))
    : false;
}

type NodeTonePickerProps = {
  value?: NodeTone;
  onChange: (tone: NodeTone) => void;
};

function NodeTonePicker({ value = "violet", onChange }: NodeTonePickerProps) {
  const selectedOption = nodeToneOptions.find((option) => option.tone === value) ?? nodeToneOptions[3];

  return (
    <details
      className="node-tone-field"
      data-floating-menu
      style={{ "--node-color": selectedOption.color } as React.CSSProperties}
    >
      <summary
        aria-label={`节点色标 ${selectedOption.label}`}
        title={selectedOption.label}
      >
        <span className="node-tone-dot" aria-hidden="true" />
      </summary>
      <div className="node-tone-menu" role="listbox" aria-label="节点色标">
        {nodeToneOptions.map((option) => (
          <button
            key={option.tone}
            type="button"
            aria-label={option.label}
            aria-selected={value === option.tone}
            className="node-tone-option"
            data-selected={value === option.tone}
            title={option.label}
            style={{ "--node-color": option.color } as React.CSSProperties}
            onClick={(event) => {
              onChange(option.tone);
              event.currentTarget.closest("details")?.removeAttribute("open");
            }}
          />
        ))}
      </div>
    </details>
  );
}

type LineFolderPickerProps = {
  lines: JourneyLine[];
  value: string;
  onChange: (lineId: string) => void;
};

function LineFolderPicker({ lines, value, onChange }: LineFolderPickerProps) {
  const selectedLine = lines.find((line) => line.id === value) ?? lines[0] ?? defaultLines[0];

  return (
    <details
      className="line-folder-select"
      data-floating-menu
      data-no-drag
      style={{ "--line-accent": selectedLine.accent } as React.CSSProperties}
    >
      <summary aria-label="移动到线路" title="移动到线路">
        <span>{selectedLine.name}</span>
      </summary>
      <div className="line-folder-menu" role="listbox" aria-label="移动到线路">
        {lines.map((line) => (
          <button
            key={line.id}
            type="button"
            data-selected={line.id === value}
            role="option"
            aria-selected={line.id === value}
            style={{ "--line-accent": line.accent } as React.CSSProperties}
            onClick={(event) => {
              onChange(line.id);
              event.currentTarget.closest("details")?.removeAttribute("open");
            }}
          >
            <span className="line-folder-option-dot" />
            <span>{line.name}</span>
          </button>
        ))}
      </div>
    </details>
  );
}

type EditorPanelProps = {
  desktopAllSpacesEnabled: boolean;
  desktopBehaviorDiagnostics: string;
  isDesktopShell: boolean;
  lines: JourneyLine[];
  selectedLine: JourneyLine;
  preset: JourneyPreset;
  weatherReport: WeatherReport | null;
  weatherStatus: WeatherSyncStatus;
  onPatch: (patch: Partial<JourneyPreset>) => void;
  onMoveToLine: (lineId: string) => void;
  onPatchVisual: (patch: Partial<VisualConfig>) => void;
  onSyncWeather: () => void;
  onClearWeather: () => void;
  onToggleDesktopAllSpaces: () => void;
  onAddBreak: () => void;
  onUpdateBreak: (id: string, patch: Partial<BreakWindow>) => void;
  onRemoveBreak: (id: string) => void;
  onAddNode: (template?: ReminderTemplate) => void;
  onUpdateNode: (id: string, patch: Partial<JourneyNode>) => void;
  onRemoveNode: (id: string) => void;
};

function EditorPanel({
  desktopAllSpacesEnabled,
  desktopBehaviorDiagnostics,
  isDesktopShell,
  lines,
  selectedLine,
  preset,
  weatherReport,
  weatherStatus,
  onPatch,
  onMoveToLine,
  onPatchVisual,
  onSyncWeather,
  onClearWeather,
  onToggleDesktopAllSpaces,
  onAddBreak,
  onUpdateBreak,
  onRemoveBreak,
  onAddNode,
  onUpdateNode,
  onRemoveNode,
}: EditorPanelProps) {
  const activeNodeCount = preset.nodes.filter((item) => item.enabled).length;
  const isOvernight = isOvernightService(preset);
  const normalizedEndsAt = normalizeServiceEnd(preset.startsAt, preset.endsAt);
  const vehicleText = preset.visual.vehicle === "train" ? "列车" : "光点";
  const weatherSetting = preset.visual.weather ?? "off";
  const weatherSummaryText = weatherSetting === "off" ? "天气关闭" : weatherControlText[weatherSetting];
  const desktopBehaviorText = isDesktopShell
    ? desktopAllSpacesEnabled
      ? "所有桌面"
      : "当前桌面"
    : "";
  const weatherSyncText =
    weatherStatus === "loading"
      ? "正在同步"
      : weatherStatus === "error"
        ? weatherReport
          ? `同步失败 · 保留 ${formatWeatherReportText(weatherReport, true)}`
          : "同步失败"
        : weatherReport
          ? formatWeatherReportText(weatherReport, true)
          : "等待同步";

  function commitServiceTimeFields() {
    const { endsAt, startsAt } = repairServiceTimes(preset);

    if (startsAt !== preset.startsAt || endsAt !== preset.endsAt) {
      onPatch({ startsAt, endsAt });
    }
  }

  function commitBreakTimeFields(item: BreakWindow) {
    const { endsAt, startsAt } = repairBreakTimes(item, preset);

    if (startsAt !== item.startsAt || endsAt !== item.endsAt) {
      onUpdateBreak(item.id, { startsAt, endsAt });
    }
  }

  return (
    <section className="editor-panel" aria-label="Service editor">
      <div className="panel-heading">
        <span>班次配置</span>
        <span>已本地保存 · {appReleaseLabel}</span>
      </div>

      <section className="editor-section line-editor">
        <div className="section-title">
          <span>所属线路</span>
          <span>文件夹</span>
        </div>

        <div className="line-folder-card" style={{ "--line-accent": selectedLine.accent } as React.CSSProperties}>
          <span className="line-tab-mark" />
          <div>
            <strong>{selectedLine.name}</strong>
            <small>{selectedLine.description}</small>
          </div>
          <LineFolderPicker lines={lines} value={preset.lineId} onChange={onMoveToLine} />
        </div>
      </section>

      <label className="field">
        <span>班次名</span>
        <input value={preset.name} onChange={(event) => onPatch({ name: event.target.value })} />
      </label>

      <label className="field">
        <span>班次备注</span>
        <input
          value={preset.description}
          onChange={(event) => onPatch({ description: event.target.value })}
        />
      </label>

      <div className="field-grid service-time-grid">
        <label className="field inline-labeled-field">
          <div className="inline-time-control">
            <input
              type="time"
              value={preset.startsAt}
              onChange={(event) => {
                const startsAt = event.target.value;
                onPatch({ startsAt, endsAt: normalizeServiceEnd(startsAt, preset.endsAt) });
              }}
              onBlur={commitServiceTimeFields}
              aria-label="发车"
            />
            <span className="inline-time-suffix">发车</span>
          </div>
        </label>
        <label className="field inline-labeled-field">
          <div className="inline-time-control">
            <input
              type="time"
              value={normalizedEndsAt}
              onChange={(event) => onPatch({ endsAt: normalizeServiceEnd(preset.startsAt, event.target.value) })}
              onBlur={commitServiceTimeFields}
              aria-label={isOvernight ? "抵达次日" : "抵达"}
            />
            <span className="inline-time-suffix">{isOvernight ? "抵达+1" : "抵达"}</span>
          </div>
        </label>
      </div>

      <section className="editor-section">
        <div className="section-title">
          <span>停靠站</span>
          <button
            className="icon-button small"
            type="button"
            onClick={onAddBreak}
            title="添加"
            aria-label="添加停靠站"
          >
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
              <label className="inline-time-control break-time-field">
                <input
                  type="time"
                  value={item.startsAt}
                  onChange={(event) => onUpdateBreak(item.id, { startsAt: event.target.value })}
                  onBlur={() => commitBreakTimeFields(item)}
                  aria-label="停靠开始"
                />
                <span className="inline-time-suffix">起</span>
              </label>
              <label className="inline-time-control break-time-field">
                <input
                  type="time"
                  value={item.endsAt}
                  onChange={(event) => onUpdateBreak(item.id, { endsAt: event.target.value })}
                  onBlur={() => commitBreakTimeFields(item)}
                  aria-label="停靠结束"
                />
                <span className="inline-time-suffix">止</span>
              </label>
              <button className="icon-button small" type="button" onClick={() => onRemoveBreak(item.id)} title="删除">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="editor-section node-editor">
        <div className="section-title">
          <span>线路节点</span>
          <span>{activeNodeCount}/{preset.nodes.length} 启用</span>
        </div>

        <div className="node-board">
          <div className="node-board-heading">
            <button
              className="ghost-add-button"
              type="button"
              onClick={() => onAddNode()}
              title="添加节点"
              aria-label="添加节点"
            >
              <Plus size={15} />
              添加节点
            </button>
            <div className="reminder-templates" aria-label="默认节点">
              {reminderTemplates.map((template) => (
                <button key={template.label} type="button" onClick={() => onAddNode(template)}>
                  <Plus size={13} />
                  {template.label}
                </button>
              ))}
            </div>
          </div>

          <div className="node-list">
            {preset.nodes.map((node) => (
              <NodeRow
                key={node.id}
                node={node}
                preset={preset}
                onChange={(patch) => onUpdateNode(node.id, patch)}
                onRemove={() => onRemoveNode(node.id)}
              />
            ))}
            {preset.nodes.length === 0 ? <div className="tiny-empty">暂无节点</div> : null}
          </div>
        </div>
      </section>

      <details className="editor-section visual-options" data-no-drag>
        <summary className="visual-options-summary">
          <span className="visual-summary-icon">
            <SlidersHorizontal size={15} />
          </span>
          <span className="visual-summary-copy">
            <strong>显示与天气</strong>
            <small>
              {[vehicleText, weatherSummaryText, desktopBehaviorText].filter(Boolean).join(" · ")}
            </small>
          </span>
          <span
            className="visual-summary-accent"
            style={{ "--summary-accent": preset.visual.accent } as React.CSSProperties}
            aria-hidden="true"
          />
        </summary>

        <div className="visual-options-body">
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

          <div className="appearance-control">
            <span>车辆</span>
            <div className="segmented">
              {(["train", "dot"] as const).map((vehicle) => (
                <button
                  key={vehicle}
                  type="button"
                  data-selected={preset.visual.vehicle === vehicle}
                  onClick={() => onPatchVisual({ vehicle })}
                >
                  {vehicle === "train" ? <Train size={16} /> : <span className="dot-icon" />}
                  {vehicle === "train" ? "列车" : "光点"}
                </button>
              ))}
            </div>
          </div>

          <div className="appearance-control">
            <span>天气</span>
            <div className="segmented">
              {(["off", "rain", "snow", "fog", "auto"] as WeatherMode[]).map((weather) => (
                <button
                  key={weather}
                  type="button"
                  data-selected={weatherSetting === weather}
                  onClick={() => onPatchVisual({ weather })}
                >
                  {weatherIcon(weather)}
                  {weatherControlText[weather]}
                </button>
              ))}
            </div>
            {weatherSetting === "auto" ? (
              <div className="weather-sync-panel">
                <span>{weatherSyncText}</span>
                <div className="weather-sync-actions">
                  {weatherReport ? (
                    <button
                      aria-label="清除天气缓存"
                      className="icon-button small"
                      title="清除天气缓存"
                      type="button"
                      onClick={onClearWeather}
                    >
                      <CloudOff size={15} />
                    </button>
                  ) : null}
                  <button type="button" onClick={onSyncWeather} disabled={weatherStatus === "loading"}>
                    <MapPin size={16} />
                    {weatherStatus === "loading" ? "同步中" : "同步天气"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {isDesktopShell ? (
            <div className="appearance-control desktop-behavior-control">
              <div className="desktop-behavior-row">
                <span>
                  <strong>所有桌面显示</strong>
                  <small title={desktopBehaviorDiagnostics || undefined}>
                    {desktopBehaviorDiagnostics || "切换桌面时保持浮窗可见"}
                  </small>
                </span>
                <label className="toggle compact" title="所有桌面显示">
                  <input
                    type="checkbox"
                    checked={desktopAllSpacesEnabled}
                    onChange={onToggleDesktopAllSpaces}
                    aria-label="所有桌面显示"
                  />
                  <span />
                </label>
              </div>
            </div>
          ) : null}
        </div>
      </details>
    </section>
  );
}

type NodeRowProps = {
  node: JourneyNode;
  preset: JourneyPreset;
  onChange: (patch: Partial<JourneyNode>) => void;
  onRemove: () => void;
};

type NodeModePickerProps = {
  value: JourneyNodeMode;
  onChange: (mode: JourneyNodeMode) => void;
};

const nodeModeOptions: { label: string; value: JourneyNodeMode }[] = [
  { label: "单次", value: "single" },
  { label: "循环", value: "recurring" },
];

function NodeModePicker({ value, onChange }: NodeModePickerProps) {
  const selectedOption = nodeModeOptions.find((option) => option.value === value) ?? nodeModeOptions[0];

  return (
    <details className="node-mode-picker" data-floating-menu data-no-drag>
      <summary aria-label="节点类型" title="节点类型">
        <span>{selectedOption.label}</span>
      </summary>
      <div className="node-mode-menu" role="listbox" aria-label="节点类型">
        {nodeModeOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === value}
            data-selected={option.value === value}
            onClick={(event) => {
              onChange(option.value);
              event.currentTarget.closest("details")?.removeAttribute("open");
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </details>
  );
}

function NodeRow({ node, preset, onChange, onRemove }: NodeRowProps) {
  const isRecurring = node.mode === "recurring";
  const intervalValue = node.everyMinutes ?? 60;
  const [intervalDraft, setIntervalDraft] = useState(() => String(intervalValue));
  const [startTimeDraft, setStartTimeDraft] = useState(() => node.startsAt);
  const [endTimeDraft, setEndTimeDraft] = useState(() => node.endsAt ?? preset.endsAt);

  useEffect(() => {
    setIntervalDraft(String(intervalValue));
  }, [intervalValue]);

  useEffect(() => {
    setStartTimeDraft(node.startsAt);
  }, [node.startsAt]);

  useEffect(() => {
    setEndTimeDraft(node.endsAt ?? preset.endsAt);
  }, [node.endsAt, preset.endsAt]);

  function commitIntervalDraft(rawValue = intervalDraft) {
    const parsedValue = Number(rawValue);
    const nextValue = Number.isFinite(parsedValue)
      ? Math.min(240, Math.max(5, Math.round(parsedValue)))
      : intervalValue;

    setIntervalDraft(String(nextValue));

    if (nextValue !== intervalValue) {
      onChange({ everyMinutes: nextValue });
    }
  }

  function commitStartTimeDraft(rawValue = startTimeDraft) {
    const nextValue = repairNodeTimeDraft({
      currentValue: node.startsAt,
      fallbackValue: preset.startsAt,
      preset,
      value: rawValue,
    });

    setStartTimeDraft(nextValue);

    if (nextValue !== node.startsAt) {
      onChange({ startsAt: nextValue });
    }
  }

  function commitEndTimeDraft(rawValue = endTimeDraft) {
    const nextValue = repairNodeTimeDraft({
      currentValue: node.endsAt,
      fallbackValue: normalizeServiceEnd(preset.startsAt, preset.endsAt),
      preset,
      value: rawValue,
    });

    setEndTimeDraft(nextValue);

    if (nextValue !== (node.endsAt ?? preset.endsAt)) {
      onChange({ endsAt: nextValue });
    }
  }

  return (
    <div className="node-row" data-mode={node.mode}>
      <label className="toggle">
        <input
          type="checkbox"
          checked={node.enabled}
          onChange={(event) => onChange({ enabled: event.target.checked })}
        />
        <span />
      </label>

      <div className="node-name">
        <input
          value={node.label}
          onChange={(event) => onChange({ label: event.target.value })}
          aria-label="节点名称"
        />
      </div>

      <NodeTonePicker value={node.tone} onChange={(tone) => onChange({ tone })} />

      <NodeModePicker
        value={node.mode}
        onChange={(mode) => {
          onChange({
            mode,
            endsAt: mode === "recurring" ? node.endsAt ?? preset.endsAt : node.endsAt,
            everyMinutes: mode === "recurring" ? node.everyMinutes ?? 60 : node.everyMinutes,
          });
        }}
      />

      {isRecurring ? (
        <label className="node-mini-field interval">
          <input
            type="number"
            min="5"
            max="240"
            step="5"
            value={intervalDraft}
            onBlur={() => commitIntervalDraft()}
            onChange={(event) => {
              const rawValue = event.target.value;

              if (!/^\d{0,3}$/.test(rawValue)) {
                return;
              }

              setIntervalDraft(rawValue);

              const nextValue = Number(rawValue);

              if (rawValue !== "" && nextValue >= 5 && nextValue <= 240) {
                onChange({ everyMinutes: nextValue });
              }
            }}
            disabled={!node.enabled}
            aria-label="节点循环间隔（分钟）"
          />
          <span className="node-unit">分钟</span>
        </label>
      ) : (
        <span className="node-mini-field interval muted" aria-hidden="true">-</span>
      )}

      <div className="node-time-row">
        <label className="node-mini-field start">
          <input
            type="time"
            value={startTimeDraft}
            onBlur={() => commitStartTimeDraft()}
            onChange={(event) => setStartTimeDraft(event.target.value)}
            aria-label="节点开始时间"
          />
          <span className="node-time-suffix">起</span>
        </label>

        {isRecurring ? (
          <label className="node-mini-field end">
            <input
              type="time"
              value={endTimeDraft}
              onBlur={() => commitEndTimeDraft()}
              onChange={(event) => setEndTimeDraft(event.target.value)}
              aria-label="节点结束时间"
            />
            <span className="node-time-suffix">止</span>
          </label>
        ) : null}
      </div>

      <button
        className="node-notify"
        type="button"
        data-enabled={node.notify}
        onClick={() => onChange({ notify: !node.notify })}
        title={node.notify ? "关闭提醒" : "开启提醒"}
        aria-label={node.notify ? "关闭提醒" : "开启提醒"}
      >
        {node.notify ? <Bell size={14} /> : <BellOff size={14} />}
      </button>

      <button className="icon-button small" type="button" onClick={onRemove} title="删除">
        <Trash2 size={15} />
      </button>
    </div>
  );
}
