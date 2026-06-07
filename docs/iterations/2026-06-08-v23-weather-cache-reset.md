# V23 Weather Cache Reset

## Summary

V23 adds a compact reset action for the local-weather cache so `跟随` ambience stays reversible from the hidden configuration sheet.

## Product Changes

- Added `clearWeatherReport()` to the local storage layer.
- Added an app-level clear action that removes cached weather, resets sync status to idle, and shows a short toast.
- Added a small `CloudOff` icon button beside `同步天气` when a cached report exists.
- Kept the selected weather mode unchanged, so users can clear stale weather without leaving `跟随`.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser DOM verification on `http://127.0.0.1:5177/`:
  - Reloaded the app and reopened the expanded island configuration sheet.
  - Selected `跟随` weather.
  - Verified `等待同步` and `同步天气` are visible when no cache exists.
  - Verified `清除天气缓存` is not shown when there is no cached report.
  - Did not trigger browser location permission.

## Screenshots

Screenshot capture was attempted for `docs/iterations/assets/v23-weather-cache-reset.png`, but the in-app browser returned a `Page.captureScreenshot` timeout again. This report uses DOM verification notes rather than reusing older screenshots.

## Follow-Up Candidates

- Add a background refresh toggle for users who want weather to update periodically while the floating window is open.
- Consider a tiny stale-state badge if cached weather expires while `跟随` remains selected.
- Explore native desktop notification support after the UI state controls remain stable.
