# V27 Notification Confidence

## Summary

V27 makes reminder notifications easier to trust during long-running sessions by adding service context and a test path after permission is granted.

## Product Changes

- Reminder toasts now include the current train code, such as `N230次 · 喝水时间`.
- Browser notification titles include the train code.
- Browser notification bodies include the selected service name and reminder label.
- The notification action sends a test notification when permission is already granted.
- Permission grant/denial results now produce explicit toasts.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser smoke verification on `http://127.0.0.1:5177/`:
  - Reloaded the app.
  - Expanded the train island.
  - Verified the `通知` action is present.
  - Verified the browser title remains `0% · N230次 · 待发车 · Time Journey`.
  - The in-app browser reports `Notification` as unsupported, so permission prompts were not triggered during automated verification.

## Screenshots

No screenshot is required for this iteration because it changes notification behavior and text. Browser permission prompts should not be triggered during automated verification.

## Follow-Up Candidates

- Add native desktop reminder notifications through the Tauri notification plugin.
- Consider a small notification status detail in the settings sheet.
- Add a reminder preview row in the configuration sheet if the notification copy needs more QA.
