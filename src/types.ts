export type JourneyState = "upcoming" | "active" | "resting" | "complete";

export type BreakWindow = {
  notify?: boolean;
  id: string;
  label: string;
  startsAt: string;
  endsAt: string;
};

export type ReminderKind = "water" | "stand" | "custom";

export type NodeTone = "mint" | "sky" | "amber" | "violet" | "rose" | "slate";

export type JourneyNodeMode = "single" | "recurring";

export type JourneyLine = {
  id: string;
  name: string;
  description: string;
  accent: string;
};

export type ReminderRule = {
  id?: string;
  kind: ReminderKind;
  label: string;
  everyMinutes: number;
  enabled: boolean;
  tone?: NodeTone;
};

export type JourneyNode = {
  id: string;
  label: string;
  enabled: boolean;
  mode: JourneyNodeMode;
  startsAt: string;
  endsAt?: string;
  everyMinutes?: number;
  notify: boolean;
  tone: NodeTone;
};

export type Checkpoint = {
  id: string;
  label: string;
  at: string;
  enabled: boolean;
  tone?: NodeTone;
};

export type VisualMode = "rail" | "orbit" | "calm" | "scenic";

export type WeatherMode = "off" | "rain" | "snow" | "fog" | "auto";

export type SceneryMode = "off" | "low" | "full";

export type MotionMode = "normal" | "quiet";

export type VisualConfig = {
  accent: string;
  vehicle: "train" | "dot";
  mode: VisualMode;
  weather: WeatherMode;
  scenery: SceneryMode;
  motion: MotionMode;
  compactWidth: number;
};

export type JourneyPreset = {
  id: string;
  lineId: string;
  name: string;
  description: string;
  startsAt: string;
  endsAt: string;
  breaks: BreakWindow[];
  nodes: JourneyNode[];
  checkpoints: Checkpoint[];
  reminders: ReminderRule[];
  visual: VisualConfig;
};

export type ReminderDue = {
  id: string;
  label: string;
  dueAtMinute: number;
  dueAtLabel: string;
  tone?: NodeTone;
};

export type TimelineEvent = {
  id: string;
  label: string;
  type: "break" | "node";
  tone?: NodeTone;
  position: number;
  rangeEnd?: number;
  notify?: boolean;
  minute?: number;
  phase?: "entering" | "leaving";
};

export type JourneySnapshot = {
  state: JourneyState;
  nowMinute: number;
  startMinute: number;
  endMinute: number;
  wallProgress: number;
  effectiveProgress: number;
  vehiclePosition: number;
  elapsedActiveMinutes: number;
  totalActiveMinutes: number;
  remainingActiveMinutes: number;
  activeBreak?: BreakWindow;
  nextBreak?: BreakWindow;
  nextReminder?: ReminderDue;
  dueReminders: ReminderDue[];
  events: TimelineEvent[];
};
