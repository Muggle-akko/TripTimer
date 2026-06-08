# V36 macOS App Bundle

## Summary

V36 turns the desktop build from a release binary smoke target into a real macOS `.app` bundle. This is a packaging milestone toward a night-long floating-window companion that can be launched and recognized like a normal Mac app.

## Product / QA Changes

- Enabled Tauri bundling for the macOS app target.
- Generated platform icon assets from the project icon, including `icon.icns`.
- Pointed Tauri bundle metadata at the generated `.icns` asset.
- Confirmed the build creates `Time Journey.app` under the Tauri release bundle output.

## Verification

- Passed: `npm run desktop:build`
- Produced release binary: `/Users/awu/Documents/tomato/src-tauri/target/release/time-journey`
- Produced macOS app bundle: `/Users/awu/Documents/tomato/src-tauri/target/release/bundle/macos/Time Journey.app`
- Launched the app bundle with macOS `open -n`.
- Computer Use app listing recognized the running app as `Time Journey` with bundle id `com.awu.timejourney`.
- Visual app-state capture was attempted afterward, but Computer Use returned `Invalid app: Time Journey`, so this version does not include a fresh desktop screenshot.

## Screenshots

No screenshot is attached. Browser screenshot capture has repeatedly timed out in this environment, and the first macOS app-state capture attempt did not resolve the running Tauri app by display name.

## Follow-Up Candidates

- Retry visual QA using the bundle identifier or full bundle path instead of the app display name.
- Inspect transparent-window rendering from the packaged app, especially the absence of unwanted outer borders.
- Smoke-test bundled tray toggle, global shortcut, native notification, close-to-tray, and manual resize memory.
- Add signing/notarization and a DMG target after the floating-window behavior is verified.
