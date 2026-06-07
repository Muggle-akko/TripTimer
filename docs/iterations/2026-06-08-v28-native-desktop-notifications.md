# V28 Native Desktop Notifications

## Summary

V28 connects the Tauri notification plugin so the desktop floating window can use native OS notifications while the browser build keeps its Web Notification fallback.

## Product Changes

- Installed `@tauri-apps/plugin-notification` for frontend guest bindings.
- Added `tauri-plugin-notification` to the desktop shell.
- Initialized the notification plugin in Tauri.
- Added `notification:default` to the desktop capability file.
- Synced desktop notification permission state on startup.
- Routed reminder notifications and test notifications through Tauri native notifications when running in the desktop shell.
- Preserved Web Notification behavior for normal browser runs.

## Technical Note

The implementation follows the Tauri v2 notification plugin path documented at https://v2.tauri.app/plugin/notification/

## Verification

- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: final `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser smoke verification on `http://127.0.0.1:5177/`:
  - Reloaded the app.
  - Verified title `0% · N230次 · 待发车 · Time Journey`.
  - Verified `desktopShell=false` in browser mode.
  - Verified the train island and `通知` action are present.
  - The in-app browser reports `Notification` as unsupported, so permission prompts were not triggered.
- Native desktop notification delivery was not manually triggered during automated verification.

## Screenshots

No screenshot is required for this iteration because it changes notification plumbing and desktop permissions rather than visible layout. Automated verification should avoid triggering notification permission prompts.

## Follow-Up Candidates

- Run a manual desktop-shell notification permission/test pass.
- Add a compact notification status detail inside the settings sheet.
- Evaluate whether reminder notifications should use a quiet sound per platform.
