# V26 Global Shortcut

## Summary

V26 adds a desktop global show/hide shortcut for the Tauri floating window, making the tray-hidden workflow faster during long focus sessions.

## Product Changes

- Added `tauri-plugin-global-shortcut` to the desktop shell.
- Registered `Command/Windows + Shift + Space` as the show/hide shortcut.
- Reused the existing tray toggle behavior so shortcut show restores focus and reapplies always-on-top.
- Made shortcut registration non-fatal. If the shortcut is occupied, Time Journey still launches and tray controls remain available.

## Technical Note

The implementation follows the Tauri v2 global shortcut plugin path: https://v2.tauri.app/plugin/global-shortcut/

## Verification

- Passed: initial `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: final `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser smoke verification on `http://127.0.0.1:5177/`:
  - Reloaded the app.
  - Verified title `0% · N230次 · 待发车 · Time Journey`.
  - Verified the train island is present.
- Not manually pressed in the desktop shell during this iteration; shortcut behavior is covered by Tauri compile validation and shared toggle code reuse.

## Screenshots

No screenshot is expected for this iteration because it changes desktop system behavior rather than the visible page layout. Previous in-app browser screenshot attempts timed out on `Page.captureScreenshot`; continue using command and DOM/title verification.

## Follow-Up Candidates

- Add a settings-sheet note or tray menu label for the shortcut after localization is settled.
- Add native reminder notifications for desktop mode.
- Add a runtime fallback shortcut if `Command/Windows + Shift + Space` is occupied.
