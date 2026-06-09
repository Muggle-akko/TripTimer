# Time Journey PRD

## 1. Product Positioning

Time Journey is a calm, compact, highly visual focus timer. Instead of showing time as a plain countdown, it turns a work session, commute, study block, or coding sprint into a scheduled train service with a moving vehicle, rest stops, and subtle reminders.

The first usable version should run in the browser. The product architecture should keep a clean path to a future always-on-top desktop floating window.

## 2. Product Goals

- Make long time ranges feel understandable at a glance.
- Support user-defined train services such as Workday, Focus Sprint, Study, and Vibe Coding.
- Support train lines as groups, such as Work Line, Weekend Line, and Project Line.
- Let users define rest windows, water reminders, stand reminders, and custom checkpoints.
- Let reminder display names be user-defined while keeping `喝水` and `站立` as recommended defaults.
- Persist all configuration locally.
- Provide a refined minimal visual style inspired by Apple Watch complications and Wix Studio's clean product surfaces.
- Keep the main UI comfortable inside a small floating-window-like surface.

## 3. Non-Goals For V1

- Cloud sync and account system.
- Mobile native app.
- Team sharing or calendar import.
- Complex task management.
- AI planning.

## 4. Target Users

- Makers and developers who want a beautiful focus companion during long sessions.
- Office workers who want a visual sense of their workday progress.
- Students who split study sessions with regular breaks.
- Users who keep a small utility window visible while doing other work.

## 5. Core Experience

The app opens directly into the timer surface, not a marketing page.

Primary screen:

- A collapsed Dynamic-Island-like train service surface.
- A compact journey progress bar.
- A vehicle or marker moving along the route as real time passes.
- Current service name and generated service code.
- Current train service belongs to a user-defined line, which is configured in hidden sheets rather than on the main island.
- Current state: upcoming, active, resting, complete, or outside schedule.
- Remaining effective work time and elapsed journey percentage.
- Next event: rest start/end, water, stand, or custom checkpoint.
- Color-coded route nodes for rest stations and user-defined nodes. Node names stay in configuration, status, and notifications rather than rendering inline on the compact route.
- Controls are hidden by default. Tapping/clicking the island expands it to reveal service switching, configuration, notification, and desktop window controls.
- There is no "start now" action. A service already has departure and arrival times, so switching services only changes which timetable is displayed at the current real-world time.

Service editor:

- Current line name and description.
- Move service to another line.
- Service name and icon theme.
- Departure and arrival time.
- Rest windows with start/end time and label.
- Unified route nodes:
  - Single mode with a start time.
  - Recurring mode with start time, end time, and interval.
  - Per-node notification on/off.
  - Node visual color. Reminder names and recommended templates stay separate from color names.
- Visual mode:
  - Calm, rail, or scenic.
  - Vehicle style.
  - Manual weather layer while automatic location/weather integration is pending.
- Desktop floating-window size is adjusted by resizing the native window, then remembered locally.

## 6. Time Model

Each service preset is a local timetable:

```ts
type JourneyPreset = {
  id: string;
  lineId: string;
  name: string;
  startsAt: string; // HH:mm
  endsAt: string; // HH:mm
  breaks: BreakWindow[];
  checkpoints: Checkpoint[];
  reminders: ReminderRule[];
  visual: VisualConfig;
};
```

Progress has two modes:

- `wallClockProgress`: raw progress from start time to end time.
- `effectiveProgress`: progress excluding rest windows.

V1 should default to effective progress because it better matches the "work journey" concept. While the current time is inside a rest window, the vehicle should pause at a station and the state should switch to `resting`.

Switching services does not mutate departure, arrival, or station times. The app recomputes the train position from the selected timetable and the current clock.

## 7. Reminder Behavior

V1 reminders should be in-app visual reminders first:

- Water, stand, and eye-care are default recurring node suggestions. Recurring reminders render only the first visual node on the compact route to keep the line readable, while the internal reminder schedule still repeats through the configured time window.
- Browser notifications are optional and require explicit permission.
- The island notification action is a global desktop-notification toggle. A desktop notification fires only when the global toggle is on and the due node's notification switch is also on.
- Sounds are optional and muted by default.

Reminder scheduling is based on node clock time. Break windows can pause the train visually, but recurring nodes are defined by their configured start/end clock window.

Each daily service must be shorter than 24 hours. If departure and arrival would be equal, the product treats the latest valid arrival as one minute before the next day's departure, such as `15:00` to `14:59 +1`.

## 8. Visual Direction

The interface should feel quiet, precise, and premium:

- Mobile-app-like first screen, even when running on desktop.
- Dense enough for a small floating window.
- No oversized landing hero.
- No heavy gradients, decorative orbs, or noisy cards.
- Rounded surfaces are subtle, with 8px radius or less for utility controls.
- Typography is compact and calm.
- Controls should use icons where obvious.
- Color should use neutral foundation plus restrained semantic accents, not a single-hue purple/blue theme.
- Service list and configuration should live behind menu/sheet surfaces, keeping the train island itself as the default screen.
- The collapsed state should read like a small modern rail display: service code, departure/arrival window, current status, progress line, vehicle, and next station.
- The app should support two visual densities over time:
  - Minimal mode: clean rail line, labels, status, and vehicle only.
  - Scenic mode: optional tiny train, trees, houses, stations, and ambient weather. These effects must be controllable so the user can return to a quiet floating utility.
- Motion should be controllable per service. Overnight, deep-focus, and low-distraction sessions should be able to keep visual identity while reducing repeated movement.
- Weather animation should be additive and subtle. If the user's current region is rainy, a future weather layer can show light rain over the scenic mode, but it should not obscure timing information.

Useful visual references:

- Apple Watch-style glanceable complications.
- Wix Studio's crisp, low-noise product UI.
- Transit progress systems: stations, segments, active vehicle, clear destination.

## 9. Technical Stack Decision

### Recommended Stack

- App shell: Vite + React + TypeScript.
- Styling: plain CSS modules/global CSS with custom properties for tight control.
- State: React reducer + localStorage persistence in V1.
- Time engine: pure TypeScript utility functions.
- Icons: lucide-react.
- Charts/animation: CSS transforms and requestAnimationFrame; no charting dependency needed.
- Web notifications: browser Notification API after user permission.
- Future desktop wrapper: Tauri v2 first, Electron fallback.

### Why This Stack

- Vite + React is fast enough for iterative UI work and keeps the app portable.
- TypeScript helps keep the schedule/time math safe.
- A pure time engine can later be reused inside Tauri or Electron without rewriting product logic.
- localStorage is sufficient for single-user local presets in V1.
- Tauri is the preferred desktop direction because the final product wants a small floating utility, where bundle size and native feel matter. Electron remains the pragmatic fallback if we need more mature always-on-top window control or faster packaging.

### Desktop Feasibility

Tauri and Electron both support desktop window configuration needed for an always-on-top utility window. Tauri has a smaller footprint, but some advanced transparent-window behavior can be platform-sensitive, especially on macOS distribution. Electron has a mature `BrowserWindow` API and straightforward always-on-top/floating window behavior, but produces a larger app bundle.

V1 implementation should not depend on either wrapper. It should behave like a floating widget in a browser viewport first, then graduate into a desktop shell.

Official references:

- Vite Guide: https://vite.dev/guide/
- Electron BrowserWindow: https://www.electronjs.org/docs/latest/api/browser-window
- Tauri Window customization: https://v2.tauri.app/learn/window-customization/
- MDN Notification API: https://developer.mozilla.org/en-US/docs/Web/API/Notification
- Open-Meteo Forecast API: https://open-meteo.com/en/docs

## 10. V1 Scope

Must have:

- Default service presets: Workday, Vibe Coding, Deep Focus.
- Add/edit/delete service presets.
- Save service presets locally.
- Persist the selected service locally.
- Departure/arrival time configuration.
- Break windows.
- Effective progress calculation.
- Resting station state.
- Water and stand reminder intervals.
- Compact mobile-app-like layout that can be used as a floating-window core.
- Responsive behavior for small and normal viewports.

Nice to have:

- Browser notifications.
- Sound toggle.
- Multiple vehicle styles.
- Theme variants.
- Import/export JSON. Implemented in V1.6 as local backup.
- Optional scenic rail decoration toggle.
- Weather-aware ambient layer after location/weather permission is solved.

## 11. V2 Scope

- Tauri desktop wrapper.
- Always-on-top window.
- Frameless compact mode.
- Adjustable window dimensions.
- System tray.
- Global shortcut to show/hide.
- Native notifications.

V1.2 has started the desktop path with a Tauri v2 shell scaffold:

- Always-on-top main window.
- Frameless compact window.
- Resizable window constraints.
- Shared React UI core.

V1.3 shifts the interaction model toward a floating train island:

- Collapsed-by-default service display.
- Expanded controls inside the island.
- Window height follows collapsed, expanded, and sheet states.
- Timetable-driven progress without "start now" mutation.
- Expanded/collapsed state is persisted locally so the widget can stay in the user's preferred mode.
- The desktop shell restores the last moved floating-window position.

V1.4 adds train lines:

- Lines group services like routes.
- The service sheet filters by selected line.
- The configuration sheet can move a service between lines; line names and descriptions are managed from the line/folder layer.
- Important route nodes display labels directly on the progress line.

V1.5 adds customizable nodes and scenic mode:

- Reminder names are editable, while `喝水` and `站立` remain the default recommendations.
- Services can add exact-time route checkpoints or recurring nodes with custom names.
- The main route labels checkpoints and the next recurring reminder.
- Visual mode supports calm, rail, and scenic choices.
- A manual light-rain layer is available as the first step toward weather-aware ambience.

V1.6 adds local backup:

- Users can export lines, services, selected line, and selected service as JSON.
- Users can import a JSON backup with basic shape validation and field sanitization.
- Backup actions live inside the service sheet instead of the main island.

V1.7 makes backup import safer:

- Import now opens a preview panel before replacing the current local timetable data.
- Users choose a JSON file, review imported route and service counts, then explicitly confirm.
- Canceling the preview leaves the existing lines and train services untouched.

V1.8 improves scenic and weather controls:

- Visual settings now separate style, vehicle, scenery density, and weather ambience.
- Scenery can be turned off, set to a small-station treatment, or expanded into a small village layer.
- The compact island can show a tiny train, station/house/tree decoration, and subtle rain without exposing those controls on the main surface.
- Reminder ticks are visually retained but no longer produce repeated accessible text noise.
- Weather remains a manual ambience setting in V1.8; automatic region-weather switching is a future permissioned integration.

V1.9 adds the first permissioned weather-follow path:

- Weather settings now include `无天气`, `小雨`, and `跟随`.
- Selecting `跟随` does not immediately request location access.
- The user can tap `同步天气` to request browser geolocation and fetch current conditions from Open-Meteo.
- Rain ambience is enabled only when current weather code or precipitation indicates rain.
- The app keeps weather as an optional visual ambience layer, not a required timer dependency.

V1.10 adds desktop tray control:

- The Tauri desktop shell now creates a native tray/menu bar item.
- The tray has `显示/隐藏浮窗` and `退出 Time Journey` menu actions.
- Left-clicking the tray icon toggles the floating window without adding controls to the island.
- Showing the window restores focus and reapplies always-on-top.

V1.11 makes close behave like a tray utility:

- Closing the main desktop window now prevents process exit and hides the floating window to the tray.
- The expanded island desktop control label changes from `关闭` to `隐藏`.
- Users still have an explicit `退出 Time Journey` action in the tray menu.

V1.12 hardens overnight time math:

- Cross-midnight services such as `22:00` to `02:00` now distinguish pre-departure evening time from post-midnight active time.
- The smoke test covers upcoming, resting, active-after-midnight, next-reminder, checkpoint, and arrival states.
- The app now has `npm run test:time` as a lightweight regression check for the pure time engine.

V1.13 makes overnight services visible:

- The app includes a default `N230 夜行专列` service from `22:00` to `02:00`.
- The main island labels overnight services as `夜行 · 22:00 - 02:00 +1`.
- The departure board labels overnight arrivals as `抵达 次日 02:00`.
- The service editor labels the arrival field as `抵达 · 次日` when the selected timetable crosses midnight.

V1.14 keeps weather-follow mode stable across refreshes:

- The latest successful local-weather sync is cached in localStorage for two hours.
- The `跟随` weather setting can restore the cached ambience after a page refresh without immediately requesting location again.
- The configuration sheet shows the cached report time so users can decide when to sync again.
- Failed weather sync attempts keep the existing cached ambience when one is available.

V1.15 makes weather-follow mode reversible:

- The configuration sheet shows a compact clear-cache control when a weather report is available.
- Clearing the cache returns weather follow mode to `等待同步` without changing the user's selected weather setting.
- The control keeps automatic ambience optional and reversible, matching the minimal/scenic toggle philosophy.

V1.16 adds system-level progress hints:

- The browser document title now reflects current progress, train code, and service state.
- The Tauri tray tooltip uses the current service name plus the same progress/status summary.
- The hidden-to-tray desktop workflow keeps a small sense of journey state even when the floating island is not visible.

V1.17 adds motion comfort controls:

- Each service visual config now includes `motion: normal | quiet`.
- The configuration sheet previously exposed a compact `动效` segmented control; newer versions keep the field for compatibility but hide this control to reduce setup noise.
- Quiet mode softens rain, disables resting pulse, and reduces expansion motion.
- The app also respects system `prefers-reduced-motion` by preventing repeated animation loops.

V1.18 adds global show/hide shortcut:

- The Tauri desktop shell registers `Command/Windows + Shift + Space` as a global show/hide shortcut.
- The shortcut uses the same toggle path as the tray item, including focus restoration and always-on-top refresh.
- Shortcut registration failure is non-fatal, so an occupied system shortcut does not prevent the app from launching.

V1.19 improves reminder notification confidence:

- Reminder toasts and browser notifications include the current train code.
- Browser notification bodies include the selected service name.
- Once notification permission is already granted, tapping the notification action confirms reminders are enabled instead of sending a test notification.
- Permission grant and denial results now show explicit toasts.

V1.20 adds native desktop notifications:

- The Tauri desktop shell initializes the notification plugin and grants `notification:default` capability.
- Desktop reminders prefer Tauri native notifications.
- Browser builds keep the Web Notification path as a fallback.
- Desktop startup syncs the native notification permission state into the island action.

V1.21 remembers manual desktop resizing:

- The desktop shell listens for manual window resize events.
- Resized physical width is converted back to logical width using the current window scale factor.
- The resulting width is clamped to the remembered `340-560px` range and saved to the selected service.
- Height remains state-driven so collapsed, expanded, and sheet layouts stay visually stable.

V1.22 verifies desktop release build:

- `npm run desktop:build` succeeds with the current transparent, frameless, always-on-top Tauri window configuration.
- The release binary is produced at `src-tauri/target/release/time-journey`.
- This validates packaging-level integration of the React app, Tauri shell, global shortcut plugin, tray behavior, and notification plugin.
- Manual visual QA is still needed to inspect real transparent-window appearance on macOS and future target platforms.

V1.23 expands weather ambience:

- Weather reporting now resolves Open-Meteo current conditions into `clear`, `cloud`, `fog`, `rain`, or `snow` layers.
- Manual weather controls include off, rain, snow, fog, and local follow mode.
- The floating island renders subtle rail-side ambience for rain, snow, fog, and cloud while keeping clear weather visually quiet.
- Minimal mode suppresses environment layers even when a weather setting is active, preserving a low-distraction display.

V1.24 adds compact weather status:

- The service footline can show a small weather glyph beside remaining time when an ambience layer is active.
- Follow mode without synced weather keeps the glyph hidden, so the compact island does not reserve empty space.
- The glyph is decorative and does not add another visible action button to the Dynamic Island surface.

V1.25 adds weather mapping smoke coverage:

- `npm run test:weather` verifies the current weather resolver maps clear, cloud, fog, rain, snow, and cold precipitation correctly.
- The smoke test keeps Open-Meteo code handling from silently regressing as more ambience layers are added.

V1.26 adds custom recurring reminders:

- Water and stand remain the default recommended reminder rows.
- Users can add and remove extra recurring reminders with custom names and intervals.
- Custom reminders receive stable ids so timeline labels and notification de-duplication do not collide.
- Import, storage migration, and the time engine all preserve custom reminder rules.

V1.27 adds quick reminder templates:

- The hidden configuration sheet exposes small custom reminder templates for `喝水`, `站立`, and `护眼`.
- Templates create ordinary custom reminder rows, so users can still rename, disable, delete, or tune intervals after insertion.
- The templates reduce setup friction without adding controls to the collapsed island.

V1.28 enables a macOS app bundle:

- Tauri bundling is enabled for the macOS `.app` target.
- The generated app uses a proper `.icns` icon set derived from the project icon.
- `npm run desktop:build` produces both the release binary and `Time Journey.app`.
- The bundled app can be launched by macOS and is recognized as `com.awu.timejourney`.

V1.29 repairs the desktop frame and drag affordance:

- Desktop mode removes page padding inside the transparent window, so the island surface fills the native window instead of floating inside a visible white frame.
- The visible shell uses a stable rounded-rectangle radius and inner stroke instead of a large external shadow.
- Expanded desktop height is closer to the actual content height, reducing empty black space.
- A dedicated top drag zone calls Tauri's native `startDragging()` API while the rest of the island remains clickable for expand/collapse.

V1.30 hardens native dragging:

- The desktop drag zone now prepares the Tauri window handle when the widget mounts.
- Mouse down on the drag zone calls `startDragging()` directly from the cached window handle instead of waiting for a dynamic import.
- This keeps native dragging inside the original pointer gesture and avoids the "cursor changes but window does not move" failure mode.
- Desktop corner radius is reduced from `28px` to `22px` so the shell reads more like a rounded rectangle than a capsule.

V1.31 repairs desktop restore paths:

- macOS Dock reopen events now call the same main-window restore path as tray and global shortcut show.
- Restoring the floating window reapplies show, focus, and always-on-top.
- The drag zone now prefers a Rust-side `start_window_drag` command, then falls back to the frontend window API.
- The Tauri capability file explicitly allows `core:window:allow-start-dragging` for the frontend fallback.
- The drag zone no longer stops the mouse event, so Tauri's built-in `data-tauri-drag-region` handling can still participate.

V1.32 hardens minimized-window restore:

- The shared desktop restore path now calls `unminimize()` before focusing the window.
- Tray toggle treats a minimized window as needing restore, even if the OS still reports it as visible.
- Dock reopen, tray toggle, and global shortcut now share a more reliable recovery path for hidden and minimized states.

V1.33 surfaces the current train line:

- The compact island now shows the selected line name beside the departure and arrival time.
- This keeps the group/line metaphor visible without exposing extra controls on the collapsed island.
- Long line names continue to truncate in the existing timetable slot.

V1.34 tightens the compact train metaphor:

- The compact island footline now shows the current clock time, making it explicit that progress is computed from real-world time rather than a manual start button.
- Reminder and checkpoint names no longer render as inline route labels; the route uses color-coded nodes instead.
- Checkpoints and reminder rules can choose visual colors such as 薄荷绿, 天空蓝, 琥珀黄, 柔紫, 珊瑚红, and 石墨灰.
- The service sheet has a card-level delete mode: after tapping `删除`, each route and service card shows a red delete dot, and a second tap on that card confirms deletion.
- The configuration sheet is denser, removes the floating-width slider, and keeps desktop sheet corners rounded instead of showing an outer right-angle frame.

V1.35 unifies route markers and reminders:

- `nodes` becomes the primary model for route nodes. Legacy checkpoints and reminder rules migrate into single and recurring nodes.
- A node can be `single` or `recurring`; recurring nodes have start time, end time, and interval.
- Each node has its own notification switch.
- The island notification button becomes a global desktop-notification toggle. Desktop notifications require both global on and node notification on.
- Daily service duration is capped below 24 hours. Equal departure/arrival times are normalized to the latest valid next-day arrival, one minute before the next departure.

V1.36 tightens the Dynamic Island behavior:

- The outer widget becomes a transparent carrier; the black glass material belongs to the core island and the expanded secondary panel.
- Collapsed mode is a slimmer pill focused on service code, current time, service name, progress percentage, and a compact route.
- The island gets a rounded SVG progress outline in addition to the train route.
- Open and close states use short release/receive CSS animations inspired by `ipfred/focus-island`, without adding new animation dependencies.

V1.37 tightens desktop island sizing:

- The desktop shell starts shorter and allows a lower minimum height so the floating window matches the slimmer collapsed island.
- Collapsed desktop height now uses a smaller 112-132px band, while expanded and configuration states keep their larger working heights.

V1.38 makes desktop sizing content-aware:

- Desktop size sync now measures the rendered island or sheet before setting the Tauri window height.
- `ResizeObserver` resyncs height after content changes, while the previous formula remains a fallback when DOM measurement is unavailable.
- The window skips tiny repeated size writes to avoid resize loops.

V1.39 adds edge-aware desktop positioning:

- After desktop size sync, the app checks the current monitor work area and nudges the floating window back into view when expansion would overflow the screen.
- The adjustment preserves the user's manual position whenever the window is already fully visible.
- The desktop capability set now explicitly allows window position changes.

V1.40 adds desktop window geometry coverage:

- Height estimation, measured-height clamping, and work-area containment are extracted into `src/lib/desktopWindow.ts`.
- `npm run test:desktop-window` covers collapsed/expanded/sheet heights, multi-monitor negative coordinates, overflow nudging, oversized windows, and movement tolerance.

V1.41 repairs the island shell visual model:

- The SVG outline progress layer is removed because it made the top edge read as an uneven frame in the floating window.
- Expanded mode now uses one rounded glass container for the whole island; the metrics, status rows, and action buttons are internal layers instead of a second framed panel.
- Desktop widget height returns to natural content measurement instead of `height: 100%`, reducing transparent right-angle window area.
- The desktop drag hot zone is inset inside the island shape so it no longer feels like a hidden top bar.

V1.42 lowers the mac floating-window presence:

- Collapsed mode changes from a large capsule to a smaller rounded rectangle inspired by `ipfred/focus-island`'s low-height island.
- The train code remains as a badge, while the main title removes duplicate train-code prefixes.
- Desktop width is no longer automatically driven by the selected service. The app only resyncs height from the current window width, so manual mac window resizing stays in the user's control.
- The train-code badge becomes the native drag handle, preserving drag without a hidden top overlay.

V1.43 simplifies the service configuration sheet:

- The configuration sheet is service-level only: it shows the current line as a folder assignment and no longer edits line name or line description.
- `运行备注` is renamed to `班次备注`.
- Node editing becomes one unified list; each node row uses a compact mode dropdown to show `单次` or `循环` instead of splitting the list into two groups.
- Quick node templates are limited to `喝水`, `站立`, and `护眼`.
- Style, scenery, and motion controls are hidden from the sheet because they add noise without matching the desired Apple-like compact product feel.
- The macOS app sets the floating window to always-on-top and visible on all workspaces, and the main island itself becomes the drag gesture area.

V1.44 declutters recurring route nodes and smooths expansion:

- Timeline rendering and reminder scheduling are separated: recurring nodes draw only their first route marker, while due and next reminders continue to use the full recurring schedule.
- The desktop shell pre-sizes the floating window before expanding or collapsing the island, reducing the clipped half-open shape during transitions.
- The island keeps a stable rounded outer radius during expansion; transient square-corner glow/tail layers are disabled.
- Node color selection uses compact color-name labels, keeping `喝水`, `站立`, and `护眼` as quick node templates rather than color names.

V1.45 clusters overlapping route markers:

- Route rendering groups node markers that land at the same or nearly same position into a compact color-dot cluster.
- The cluster keeps each node's color visible without reintroducing text labels onto the route.
- Reminder scheduling and next-reminder calculation remain unchanged; this is a visual readability layer only.

V1.46 hardens reminder notification delivery:

- Reminder notifications are de-duplicated by local date, service id, and reminder id, so the 3-second due window cannot resend the same reminder repeatedly.
- Multiple reminders due in the same moment are merged into one in-app toast and one desktop notification, such as `喝水、站立、护眼时间`.
- The de-duplication cache prunes old entries, allowing the same daily service reminder to fire again on the next day.

V1.47 compacts the node editor:

- Node color selection moves next to the node name and uses dot-only popover options, so color names no longer appear as misleading station/reminder labels.
- Node mode and recurring interval share one row; interval uses an inline `分钟` unit and single nodes keep a muted placeholder for stable alignment.
- Start and end node times use equal-width inputs with inline `起` and `止` suffixes, matching the interval-unit pattern and avoiding hidden helper labels.
- The route-node section drops its extra outer frame and relies on each node row's own light rounded surface.
- Browser layout checks cover 390px and 620px widths with no horizontal overflow or sheet boundary escape.

V1.48 folds low-frequency visual settings:

- Accent, vehicle, and weather controls move into a default-closed `显示与天气` disclosure row.
- The closed row shows a short current-state summary: vehicle, weather state, and accent color dot.
- The expanded state keeps the existing color, vehicle, weather, and weather-sync controls available without interrupting the main service/node editing flow.
- The details body is explicitly hidden while closed so custom grid styling cannot make hidden controls consume layout height.

V1.49 updates time fields and recurring route markers:

- The service editor's line folder selector becomes a compact pill inside the current-line card instead of a separate labeled dropdown.
- Departure and arrival stay on one row and use inline `发车` / `抵达` suffixes; break windows use inline `起` / `止` suffixes.
- Recurring interval input keeps an edit draft, so typing `40` no longer bounces through the minimum value and becomes `50`.
- Recurring route nodes now display the next nearest occurrence on the route, while reminder scheduling still uses the full recurring event list.
- A just-passed recurring route marker gets a short `leaving` phase and the next occurrence gets an `entering` phase, enabling subtle fade-out/fade-in motion.

V1.50 polishes backup flow and mac desktop behavior:

- Export now asks the user where to save when the platform supports a save dialog; the browser-only fallback clearly behaves as a download.
- Import uses a file picker flow with a disabled background action state, so the user can see that other service actions are unavailable while choosing or previewing a backup file.
- The `恢复默认` action is removed from the service panel to reduce accidental destructive changes.
- The line folder selector becomes a custom attached menu instead of a native select, improving visual fit and dropdown positioning.
- The mac floating window keeps always-on-top behavior and adds a persisted setting for visibility across all desktops.
- QA storage can be isolated with a query namespace such as `?qa=v60`, keeping local verification data separate from the user's real saved services.

V1.51 unifies compact menus:

- The node `single / recurring` mode control is no longer a native select; it uses the same attached-menu pattern as the line folder picker.
- The node row keeps stable geometry when switching modes by preserving the compact interval placeholder for single nodes.
- Backup operations move behind one `备份` menu in the service panel, reducing the number of always-visible action buttons.
- Collapsed island progress text is smaller and the route coordinate layer has more breathing room, preventing the vehicle marker from colliding with the percent readout.

V1.52 stabilizes floating menu behavior:

- Compact floating menus are mutually exclusive, so opening one closes the others.
- Clicking outside a compact menu or pressing `Esc` closes open floating menus.
- Long-lived disclosures such as `显示与天气` are excluded from this behavior and remain controlled by the user.

V1.53 improves idle service copy:

- Upcoming and completed services show the next departure time instead of stale next-reminder text.
- Completed services no longer show a redundant `0m` remaining-distance footer.
- Reminder copy in idle states makes it clear reminders resume with the next departure.

V1.54 extends idle state to the service board:

- Service cards show next-departure copy while upcoming or completed, instead of only showing `100%`.
- Active and resting service cards keep progress-state copy, preserving the live board feel while a train is running.
- Completed card status text is slightly brighter because it now carries useful next-service information.

V1.55 polishes collapsed island spacing:

- The collapsed progress percent is slightly smaller, reducing crowding near the right edge.
- The route layer gains a little more top breathing room and the travel coordinate is smaller, so the coordinate no longer crowds the percent readout.
- The adjustment is scoped to collapsed mode and leaves expanded controls unchanged.

V1.56 adds a narrow collapsed guard:

- Viewports below `360px` get a dedicated collapsed layout with tighter padding, smaller auxiliary labels, and a smaller travel coordinate.
- The route remains inside the rounded island bounds and avoids horizontal overflow when the floating window is squeezed.
- The progress percent remains visible because it is the primary collapsed-state readout.

V1.57 simplifies the narrow current-time readout:

- The compact current-time label is split into prefix and time parts.
- Below `360px`, the prefix is hidden so the collapsed island shows `HH:MM` instead of `现在 HH:MM`.
- Wider collapsed layouts keep the full label, preserving clarity when space allows.

V1.58 aligns desktop width memory:

- Manual desktop resize memory now accepts the same `300px` minimum as the native Tauri window and backup schema.
- Width clamping lives in the desktop-window utility module and is covered by the desktop-window smoke test.
- The app still rounds remembered widths to `10px` steps to keep saved sizes tidy.

V1.59 makes width bounds a cross-module contract:

- Backup import and local-storage migration now use the desktop-window width bounds instead of separate hard-coded limits.
- Imported and restored compact widths are rounded to the same `10px` step as manual desktop resize memory.
- The desktop-window smoke test reads the Tauri config and confirms the native `main` window minimum width matches the runtime width minimum.

V1.60 tightens collapsed desktop height estimates:

- Collapsed fallback height now stays close to the current low-presence island shape: `300px` is `78px`, `340px` is `80px`, and `420px` is `83px`.
- Expanded and sheet estimates are unchanged.
- DOM-measured desktop height remains authoritative when available, so this only improves the pre-measure and transition fallback.

V1.61 aligns initial collapsed height:

- The collapsed fallback is now anchored to the default `360px` Tauri window width, so the default collapsed estimate is also `78px`.
- `300px`, `340px`, and `360px` collapsed fallback heights stay at `78px`; wider windows only grow slightly after that point.
- The desktop-window smoke test confirms the Tauri `main` window height equals the default collapsed estimate and resolves back to the same height from measured content plus padding.

V1.62 aligns native minimum height:

- The Tauri `main` window `minHeight` now matches the runtime collapsed height minimum of `70px`.
- This prevents manual vertical resizing below the safe collapsed content height.
- The desktop-window smoke test now guards both native width and height minimums.

V1.63 hardens reminder label copy:

- Reminder label formatting now falls back to `提醒` when a custom node label is blank.
- Mixed reminder batches keep readable copy such as `提醒、站立`.
- Notification smoke coverage includes blank labels and empty reminder lists.

V1.64 centralizes reminder notice copy:

- Toast and desktop notification bodies now share the same reminder notice text formatter.
- The formatter produces copy such as `喝水、站立、护眼时间` and reuses the blank-label fallback from V1.63.
- Notification smoke coverage now guards both label-list and final notice-text output.

V1.65 centralizes full reminder notification copy:

- Reminder toast text, desktop notification titles, and desktop notification bodies now come from pure formatter functions.
- Blank train codes fall back to `班次`; blank service names fall back to `当前班次`.
- Notification smoke coverage now guards complete toast/title/body strings, not only the inner reminder label text.

V1.66 deduplicates reminder labels in notification copy:

- Reminder label lists now deduplicate by displayed label while preserving first-seen order.
- Duplicate blank labels collapse into a single `提醒` fallback.
- This only changes toast and notification text; reminder triggering and notification de-duplication keys remain event-based.

V1.67 hardens next-reminder copy:

- The expanded island's next-reminder row now uses the reminder text formatter instead of directly concatenating raw labels.
- Blank next-reminder labels fall back to `提醒`, such as `提醒 20m`.
- Notification smoke coverage includes next-reminder formatting for normal, blank-label, and blank-countdown cases.

V1.68 hardens stop/station copy:

- Active-break and next-break status copy now uses a small journey-copy formatter instead of directly concatenating raw stop labels.
- Blank stop labels fall back to `停靠站`, preventing empty status copy such as `下一站  15:30`.
- `npm run test:copy` covers active stop, next stop, blank labels, and blank time suffixes.

V1.69 adds runtime time-input guards:

- The time engine no longer lets blank or malformed clock strings produce `NaN` progress.
- Invalid service times fall back to a safe `09:00` plus `90m` service window for the current snapshot.
- Invalid stop/checkpoint times are ignored for the current snapshot, while invalid node times fall back into the active service window.
- `npm run test:time` covers blank service, stop, checkpoint, and node time inputs.

V1.70 improves collapsed coordinate clearance:

- The collapsed progress percentage is slightly smaller, with an extra compact size below `360px`.
- The collapsed route layer sits lower, so the moving coordinate no longer visually presses into the percentage readout.
- The change keeps the island compact and does not affect expanded, configuration, or time-engine behavior.

V1.71 repairs time fields on blur:

- Service departure/arrival time inputs now repair blank or invalid values when the user leaves the field.
- Stop time inputs repair blank starts to the service departure time and blank/equal ends to a short 15-minute stop.
- Live editing remains permissive, so users can clear a field before typing a new time.

V1.72 improves node time editing:

- Node start/end time inputs now keep local drafts while the user edits them.
- Empty node time drafts no longer snap back immediately; they repair only when the field loses focus.
- The existing service-window clamp remains the final commit rule.

V1.73 centralizes time-input repair:

- Configuration time repair now lives in a pure `timeInputRepair` helper instead of being scattered through the App component.
- Service, stop, and node input repair share one set of constants for default start time, default duration, and 24-hour service limit.
- A new smoke test guards blank inputs, equal start/end times, overnight clamping, and node-time fallback behavior.

V1.74 repairs desktop version alignment and macOS Spaces behavior:

- Browser dev, preview, and Tauri dev now use the same `5178` entrypoint, so the desktop app no longer points at an older local version during development.
- The macOS shell applies a native AppKit collection behavior fallback for all-desktop visibility in addition to Tauri's cross-platform window API.
- Dock/tray restore paths reapply the floating/all-desktop behavior, keeping the small island in front after it is shown again.
- Native macOS window behavior is now scheduled on the main thread and replayed shortly after startup/toggle changes to resist async window-level overrides.
- The all-desktop behavior also opts into macOS all-applications collection behavior so the island behaves more like a persistent utility overlay.
- The styleMask-based panel experiment was withdrawn after launch crashes; a real NSPanel host remains the next candidate if the current window cannot persist across Spaces.
- The all-desktop setting now uses Tauri's official macOS accessory activation policy and restores regular activation when disabled.
- The settings sheet now surfaces a delayed compact macOS desktop-window diagnostic string, including the raw collectionBehavior value, so Spaces and window-level behavior can be verified during QA.
- Imported and restored schedules reuse the centralized time-input repair helper, keeping old saved data inside the same 24-hour service rules.

V1.75 repairs macOS launch stability:

- Native floating/all-desktop behavior is no longer applied during Tauri setup, avoiding AppKit launch-phase crashes inside `didFinishLaunching`.
- The first native window sync now runs after `RunEvent::Ready`, while Dock/tray/global-shortcut restore paths still reapply the same behavior.
- macOS window collection behavior now uses typed `objc2-app-kit` `NSWindow` calls instead of hand-written `objc_msgSend`, so the settings diagnostic reports real behavior flags.
- The bundled release app can launch again after the crash fix, and the all-desktop diagnostic shows the expected Spaces/all-applications/full-screen auxiliary flags.

Remaining desktop work:

- Manual transparent-window visual QA after each frame or sizing change.
- Manual drag QA with a real pointer after every native-drag implementation change.
- Runtime QA from the bundled app for tray toggle, Dock reopen, global shortcut, native notifications, and hide-to-tray.

## 12. Risks

- Time math around cross-midnight schedules can become complex. V1.12 adds smoke coverage, but broader edge cases such as multi-break overnight services still need expansion.
- Browser notifications vary by platform and require permission.
- Always-on-top behavior differs across desktop platforms.
- Too much animation can make the app feel playful instead of calm. Animation should be subtle and state-driven.

## 13. Success Criteria For Tonight

- The app runs locally in a browser.
- A user can create or edit a service and see the train progress update in real time.
- Break windows visibly pause the journey at a station.
- Water/stand reminders are visible and understandable.
- The UI feels polished as a small collapsed floating island and as an expanded mobile-app-like control surface.
- The repository has staged iteration commits that preserve product milestones.
