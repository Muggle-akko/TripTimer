# V24 Live System Hints

## Summary

V24 adds small system-level progress hints so Time Journey still communicates the current train service when the floating island is hidden or the user is looking at browser/window chrome.

## Product Changes

- Added a live document title in the format `进度 · 车次 · 状态 · Time Journey`.
- Added a Tauri command for updating the tray tooltip.
- Synced the desktop tray tooltip with the selected service name, progress, train code, and state.
- Kept the browser build resilient when the tray command is unavailable.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser title verification on `http://127.0.0.1:5177/`:
  - Reloaded the app.
  - Verified the title as `0% · N230次 · 待发车 · Time Journey`.
  - Confirmed the title includes progress, train code, and app name.

## Screenshots

This iteration changes browser/window chrome and tray metadata rather than the core page layout. Use DOM/title verification; screenshot capture is still expected to be unreliable based on V21-V23.

## Follow-Up Candidates

- Add native reminder notifications for the desktop shell.
- Add a global shortcut for show/hide after choosing the Tauri plugin path.
- Consider updating the tray menu item label with current visibility state.
