# Time Journey

A compact train-service progress companion for focus sessions, workdays, and coding sprints.

Each preset is treated as a scheduled train service: it has a departure time, arrival time, rest stations, and reminders. The app shows where the service is right now according to real clock time.

## Stack

- Vite 6 + React 18 + TypeScript
- Plain CSS with custom properties
- localStorage persistence
- lucide-react icons
- Future desktop wrapper: Tauri v2 first, Electron fallback

## Run

```bash
npm install --cache .npm-cache
npm run dev -- --port 5177
```

Open:

```text
http://127.0.0.1:5177/
```

Desktop dev shell:

```bash
npm run desktop:dev
```

## Current Features

- Dynamic-Island-like collapsed train service surface
- Click-to-expand controls for service list, configuration, notifications, and desktop window actions
- Hidden train-service and settings sheets
- Workday, Vibe Coding, and Deep Focus service presets
- New service creation from the service sheet
- Local preset persistence
- Selected preset persistence
- Departure/arrival time editing
- Break windows as rail stations
- Effective progress excluding break time
- Water and stand reminder intervals
- Browser notification permission button
- Compact width setting for future floating-window use
- Tauri v2 desktop shell scaffold
- Always-on-top, frameless, resizable desktop window config
- Transparent macOS floating window config for the island shell
- Tauri-only window minimize/close controls
- Desktop window width syncs with the compact width setting

## Iteration Reports

Version reports and screenshots live in [docs/iterations](docs/iterations).

## Next Desktop Step

Use the current React app as the shared UI core.

Recommended desktop sequence:

1. Persist expanded/collapsed floating-window height and position.
2. Add system tray show/hide.
3. Use native notifications for reminders.
4. Evaluate transparent window support per platform.
5. Keep Electron as fallback if platform-specific window behavior needs faster iteration.
