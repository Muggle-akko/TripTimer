# V29 Manual Resize Memory

## Summary

V29 makes desktop sizing feel more native by saving manual window resize width back into the selected service's compact width setting.

## Product Changes

- Added a Tauri `onResized` listener for the desktop shell.
- Converted physical resize width into logical pixels using the current window scale factor.
- Clamped remembered width to the same `340-560px` range and `10px` step as the settings slider.
- Saved manual width changes into the selected service visual config.
- Kept height state-driven so collapsed, expanded, and sheet states retain stable proportions.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser smoke verification on `http://127.0.0.1:5177/`:
  - Reloaded the app.
  - Verified `desktopShell=false` in browser mode.
  - Verified the train island is present.
  - Opened the configuration sheet and verified the `浮窗宽度 · 420px` control is still present.
- Manual desktop resize was not triggered during automated verification.

## Screenshots

No screenshot is required for this iteration because it changes desktop resize persistence behavior. Manual desktop QA should verify that resizing the window updates the hidden `浮窗宽度` slider.

## Follow-Up Candidates

- Run a manual desktop resize pass in the Tauri shell.
- Consider a small max-width preset for wide monitors.
- Continue transparent-window QA on macOS and any future Windows/Linux builds.
