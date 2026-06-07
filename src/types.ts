export type JourneyState = "upcoming" | "active" | "resting" | "complete";

export type BreakWindow = {
  id: string;
  label: string;
  startsAt: string;
  endsAt: string;
};

export type ReminderKind = "water" | "stand";

export type JourneyLine = {
  id: string;
  name: string;
  description: string;
  accent: string;
};

export type ReminderRule = {
  kind: ReminderKind;
  everyMinutes: number;
  enabled: boolean;
};

export type VisualMode = "rail" | "orbit" | "calm";

export type VisualConfig = {
  accent: string;
  vehicle: "train" | "dot" | "spark";
  mode: VisualMode;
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
  reminders: ReminderRule[];
  visual: VisualConfig;
};

export type ReminderDue = {
  kind: ReminderKind;
  dueAtActiveMinute: number;
  dueAtLabel: string;
};

export type TimelineEvent = {
  id: string;
  label: string;
  type: "break" | "water" | "stand";
  position: number;
  rangeEnd?: number;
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
  events: TimelineEvent[];
};
