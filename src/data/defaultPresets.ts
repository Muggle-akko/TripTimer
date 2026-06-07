import { JourneyPreset } from "../types";

export const defaultPresets: JourneyPreset[] = [
  {
    id: "workday",
    name: "G901 工作日号",
    description: "09:00 发车，18:00 抵达，中午停靠午休站。",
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
    name: "C204 Vibe Coding号",
    description: "夜间项目专列，沿途设置重启站和补水站。",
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
    name: "D090 深度专注号",
    description: "90 分钟高密度直达班次，中途短暂停靠呼吸站。",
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
