import { JourneyLine, JourneyPreset } from "../types";

export const defaultLines: JourneyLine[] = [
  {
    id: "work",
    name: "工作线路",
    description: "工作日、通勤式专注和常规事务。",
    accent: "#2f6f5e",
  },
  {
    id: "creation",
    name: "创作线路",
    description: "Vibe Coding、深度专注和项目冲刺。",
    accent: "#267c8d",
  },
];

export const defaultPresets: JourneyPreset[] = [
  {
    id: "workday",
    lineId: "work",
    name: "G901 工作日号",
    description: "09:00 发车，18:00 抵达，中午停靠午休站。",
    startsAt: "09:00",
    endsAt: "18:00",
    breaks: [
      { id: "lunch", label: "午休站", startsAt: "11:00", endsAt: "13:00" },
    ],
    checkpoints: [],
    reminders: [
      { kind: "water", label: "喝水", everyMinutes: 50, enabled: true, tone: "mint" },
      { kind: "stand", label: "站立", everyMinutes: 90, enabled: true, tone: "sky" },
      { id: "eye", kind: "custom", label: "护眼", everyMinutes: 20, enabled: true, tone: "amber" },
    ],
    nodes: [
      { id: "water", label: "喝水", enabled: true, mode: "recurring", startsAt: "09:00", endsAt: "18:00", everyMinutes: 50, notify: true, tone: "mint" },
      { id: "stand", label: "站立", enabled: true, mode: "recurring", startsAt: "09:00", endsAt: "18:00", everyMinutes: 90, notify: true, tone: "sky" },
      { id: "eye", label: "护眼", enabled: true, mode: "recurring", startsAt: "09:00", endsAt: "18:00", everyMinutes: 20, notify: true, tone: "amber" },
    ],
    visual: {
      accent: "#2f6f5e",
      vehicle: "train",
      mode: "rail",
      weather: "off",
      scenery: "low",
      motion: "normal",
      compactWidth: 360,
    },
  },
  {
    id: "vibe-coding",
    lineId: "creation",
    name: "C204 Vibe Coding号",
    description: "夜间项目专列，沿途设置重启站和补水站。",
    startsAt: "20:00",
    endsAt: "23:30",
    breaks: [
      { id: "reset", label: "重启站", startsAt: "21:30", endsAt: "21:45" },
      { id: "tea", label: "补水站", startsAt: "22:45", endsAt: "22:55" },
    ],
    checkpoints: [],
    reminders: [
      { kind: "water", label: "喝水", everyMinutes: 35, enabled: true, tone: "mint" },
      { kind: "stand", label: "站立", everyMinutes: 80, enabled: true, tone: "sky" },
      { id: "eye", kind: "custom", label: "护眼", everyMinutes: 20, enabled: true, tone: "amber" },
    ],
    nodes: [
      { id: "water", label: "喝水", enabled: true, mode: "recurring", startsAt: "20:00", endsAt: "23:30", everyMinutes: 35, notify: true, tone: "mint" },
      { id: "stand", label: "站立", enabled: true, mode: "recurring", startsAt: "20:00", endsAt: "23:30", everyMinutes: 80, notify: true, tone: "sky" },
      { id: "eye", label: "护眼", enabled: true, mode: "recurring", startsAt: "20:00", endsAt: "23:30", everyMinutes: 20, notify: true, tone: "amber" },
    ],
    visual: {
      accent: "#e85d4f",
      vehicle: "spark",
      mode: "rail",
      weather: "off",
      scenery: "full",
      motion: "normal",
      compactWidth: 350,
    },
  },
  {
    id: "night-run",
    lineId: "creation",
    name: "N230 夜行专列",
    description: "22:00 发车，次日 02:00 抵达，午夜短暂停靠。",
    startsAt: "22:00",
    endsAt: "02:00",
    breaks: [
      { id: "midnight-stop", label: "午夜站", startsAt: "23:30", endsAt: "00:15" },
    ],
    checkpoints: [],
    reminders: [
      { kind: "water", label: "喝水", everyMinutes: 50, enabled: true, tone: "mint" },
      { kind: "stand", label: "站立", everyMinutes: 80, enabled: true, tone: "sky" },
      { id: "eye", kind: "custom", label: "护眼", everyMinutes: 20, enabled: true, tone: "amber" },
    ],
    nodes: [
      { id: "water", label: "喝水", enabled: true, mode: "recurring", startsAt: "22:00", endsAt: "02:00", everyMinutes: 50, notify: true, tone: "mint" },
      { id: "stand", label: "站立", enabled: true, mode: "recurring", startsAt: "22:00", endsAt: "02:00", everyMinutes: 80, notify: true, tone: "sky" },
      { id: "eye", label: "护眼", enabled: true, mode: "recurring", startsAt: "22:00", endsAt: "02:00", everyMinutes: 20, notify: true, tone: "amber" },
    ],
    visual: {
      accent: "#6b5b95",
      vehicle: "train",
      mode: "rail",
      weather: "off",
      scenery: "low",
      motion: "quiet",
      compactWidth: 350,
    },
  },
  {
    id: "deep-focus",
    lineId: "creation",
    name: "D090 深度专注号",
    description: "90 分钟高密度直达班次，中途短暂停靠护眼站。",
    startsAt: "10:00",
    endsAt: "11:30",
    breaks: [
      { id: "eye-stop", label: "护眼站", startsAt: "10:45", endsAt: "10:50" },
    ],
    checkpoints: [],
    reminders: [
      { kind: "water", label: "喝水", everyMinutes: 45, enabled: true, tone: "mint" },
      { kind: "stand", label: "站立", everyMinutes: 90, enabled: true, tone: "sky" },
      { id: "eye", kind: "custom", label: "护眼", everyMinutes: 20, enabled: true, tone: "amber" },
    ],
    nodes: [
      { id: "water", label: "喝水", enabled: true, mode: "recurring", startsAt: "10:00", endsAt: "11:30", everyMinutes: 45, notify: true, tone: "mint" },
      { id: "stand", label: "站立", enabled: true, mode: "recurring", startsAt: "10:00", endsAt: "11:30", everyMinutes: 90, notify: true, tone: "sky" },
      { id: "eye", label: "护眼", enabled: true, mode: "recurring", startsAt: "10:00", endsAt: "11:30", everyMinutes: 20, notify: true, tone: "amber" },
    ],
    visual: {
      accent: "#267c8d",
      vehicle: "dot",
      mode: "calm",
      weather: "off",
      scenery: "off",
      motion: "quiet",
      compactWidth: 340,
    },
  },
];
