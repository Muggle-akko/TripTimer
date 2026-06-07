# Time Journey

A compact, mobile-app-like time journey timer for focus sessions, workdays, and coding sprints.

The app is web-first today and designed to become the UI core for a future always-on-top desktop floating window.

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

- Mobile-app-style main timer screen
- Hidden preset and settings sheets
- Workday, Vibe Coding, and Deep Focus presets
- Local preset persistence
- Selected preset persistence
- Start/end time editing
- Break windows as journey stations
- Effective progress excluding break time
- Water and stand reminder intervals
- Browser notification permission button
- Compact width setting for future floating-window use
- Tauri v2 desktop shell scaffold
- Always-on-top, frameless, resizable desktop window config
- Tauri-only window minimize/close controls

## Next Desktop Step

Use the current React app as the shared UI core.

Recommended desktop sequence:

1. Add system tray show/hide.
2. Use native notifications for reminders.
3. Persist desktop window size and position.
4. Evaluate transparent window support per platform.
5. Keep Electron as fallback if platform-specific window behavior needs faster iteration.
