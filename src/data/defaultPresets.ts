import { JourneyPreset } from "../types";

export const defaultPresets: JourneyPreset[] = [
  {
    id: "workday",
    name: "工作日列车",
    description: "9:00 到 18:00，中午停靠休息站。",
    startsAt: "09:00",
    endsAt: "18:00",
    breaks: [
      { id: "lunch", label: "午休站", startsAt: "11:00", endsAt: "13:00" },
    ],
    reminders: [
      { kind: "water", everyMinutes: 50, enabled: true },
      { kind: "stand", everyMinutes: 90, enabled: true },
    ],
    visual: {
      accent: "#2f6f5e",
      vehicle: "train",
      mode: "rail",
      compactWidth: 460,
    },
  },
  {
    id: "vibe-coding",
    name: "Vibe Coding",
    description: "一个夜间项目冲刺，留出短休息。",
    startsAt: "20:00",
    endsAt: "23:30",
    breaks: [
      { id: "reset", label: "重启站", startsAt: "21:30", endsAt: "21:45" },
      { id: "tea", label: "补水站", startsAt: "22:45", endsAt: "22:55" },
    ],
    reminders: [
      { kind: "water", everyMinutes: 35, enabled: true },
      { kind: "stand", everyMinutes: 80, enabled: true },
    ],
    visual: {
      accent: "#e85d4f",
      vehicle: "spark",
      mode: "rail",
      compactWidth: 420,
    },
  },
  {
    id: "deep-focus",
    name: "深度专注",
    description: "90 分钟高密度专注，中间短暂停靠。",
    startsAt: "10:00",
    endsAt: "11:30",
    breaks: [
      { id: "breath", label: "呼吸站", startsAt: "10:45", endsAt: "10:50" },
    ],
    reminders: [
      { kind: "water", everyMinutes: 45, enabled: true },
      { kind: "stand", everyMinutes: 0, enabled: false },
    ],
    visual: {
      accent: "#267c8d",
      vehicle: "dot",
      mode: "calm",
      compactWidth: 380,
    },
  },
];

