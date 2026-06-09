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
npm run dev
```

Open:

```text
http://127.0.0.1:5178/
```

Desktop dev shell:

```bash
npm run desktop:dev
```

Time engine smoke test:

```bash
npm run test:time
```

Weather mapping smoke test:

```bash
npm run test:weather
```

Desktop window geometry smoke test:

```bash
npm run test:desktop-window
```

## Current Features

- Dynamic-Island-like collapsed train service surface
- Click-to-expand controls for service list, configuration, notifications, and desktop window actions
- Low-presence rounded island with a unified expanded shell and release/receive expand animation
- Hidden train-service and settings sheets
- Train line grouping: services can live inside routes such as `工作线路` and `创作线路`
- Current line name appears on the compact train island beside the timetable
- Compact island line color mark for the selected route
- Current clock time appears in the compact island so progress clearly follows real time
- Route switcher in the service sheet
- Departure-board styled service list for each route
- Live state and progress in the departure board
- Card-level delete mode for train services and routes with a second confirmation on the card
- New custom route creation with an initial draft service
- Service movement between routes from the configuration sheet
- JSON export/import for local configuration backup, with import preview before overwrite
- Workday, Vibe Coding, and Deep Focus service presets
- New service creation from the service sheet
- Local preset persistence
- Local route persistence
- Selected preset persistence
- Selected route persistence
- Expanded/collapsed island state persistence
- Departure/arrival time editing
- Break windows as rail stations with visible labels on the route
- Cross-midnight services such as 22:00-02:00
- Default `N230 夜行专列` preset with next-day arrival labels
- Custom route checkpoints with labels and exact times
- Unified route nodes with single or recurring modes
- Nodes can choose start time, optional recurring end time, interval, color/type, and per-node notification
- Route nodes render as color-coded markers instead of inline text labels
- Effective progress excluding break time
- Water and stand are default recurring node suggestions, not separate reminder controls
- Quick custom reminder templates for eye rest, breathing, and review
- Next reminder label on the route
- Minimal, rail, and scenic visual modes
- Scenic density control: off, small station, or village ambience
- Motion comfort control: standard or quiet animation per service
- Optional weather ambience layers: rain, snow, fog, and local-weather follow
- Optional local-weather follow mode with explicit manual sync before location access
- Recent local-weather sync cache so refreshes keep the `跟随` ambience for a short window
- Weather cache reset from the hidden configuration sheet
- Tiny weather glyph beside remaining time when an ambience layer is active
- Global desktop notification toggle on the island
- Desktop notifications fire only when the global toggle is on and a node's notification switch is enabled
- Reminder notifications include train code and service name
- Tauri native notifications for the desktop shell, with browser fallback
- Tauri v2 desktop shell scaffold
- Always-on-top, frameless, resizable desktop window config
- Transparent macOS floating window config for the island shell
- Desktop shell auto-shrinks to the low-presence collapsed island height
- Desktop height is resynced from the rendered island or sheet content
- Desktop window nudges itself back into the visible monitor work area after expansion
- Desktop window geometry smoke coverage for height and edge containment
- Tauri-only window minimize/close controls
- Tauri system tray with show/hide toggle and quit menu
- Desktop close hides the floating window to the tray instead of quitting
- Dock reopen restores the hidden desktop floating window
- Tray, Dock, and shortcut restore also unminimize the desktop window
- Live document title and desktop tray tooltip with service progress/status
- Desktop global shortcut for show/hide: `Command/Windows + Shift + Space`
- Desktop width is adjusted by native window resizing and remembered per service
- Desktop window position persistence after moving the floating window
- Desktop release binary smoke build with `npm run desktop:build`
- macOS `.app` bundle generation, plus a release script for `.dmg`
- Stable rounded desktop island with a draggable train-code badge

## Iteration Reports

Version reports and screenshots live in [docs/iterations](docs/iterations).

Release and sharing notes live in [docs/RELEASE.md](docs/RELEASE.md).

## Next Desktop Step

Use the current React app as the shared UI core.

Recommended desktop sequence:

1. Run manual transparent-window visual QA in the Tauri shell.
2. Verify tray, shortcut, notification, and hide-to-tray behavior from the bundled macOS app.
3. Keep Electron as fallback if platform-specific window behavior needs faster iteration.

## Visual Roadmap

- Minimal mode: keep the current clean rail line with compact labels.
- Scenic mode: add an optional small train, trees, houses, and low-density station decoration.
- Weather layer: V9 includes a manual light-rain toggle; later versions can read the user's region weather and switch ambience automatically.
- V16 separates scenic density from weather, so users can keep a clean rail display, add small station/village decoration, or turn rain ambience on independently.
- V17 adds an optional `跟随` weather mode backed by a manual local-weather sync entry. It is designed for Open-Meteo's current forecast API and only asks for browser location when the user taps sync.
- V22 keeps the latest successful local-weather report in localStorage for two hours, so refreshing the floating window preserves the current ambience without immediately asking the user to sync again.
- V23 adds a compact cache reset control beside weather sync, keeping automatic ambience reversible from the configuration sheet.
- V25 adds per-service motion comfort control, so scenic/weather ambience can be softened for overnight or low-distraction use.
- V31 expands weather ambience from rain-only to rain, snow, fog, cloud, and clear local-weather states while keeping manual location sync.
- All scenic and weather effects should be toggleable so the floating window can stay quiet during work.
