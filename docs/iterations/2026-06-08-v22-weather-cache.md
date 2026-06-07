# V22 Weather Cache

## Summary

V22 keeps the optional `跟随` weather ambience stable across refreshes by caching the latest successful local-weather report in localStorage for two hours.

## Product Changes

- Added a dedicated `time-journey.weatherReport.v1` localStorage entry.
- Restored cached weather reports on app startup when they are still fresh and valid.
- Saved successful Open-Meteo sync results after location-based weather fetches.
- Showed cached weather update time inside the configuration sheet.
- Kept the cached report visible when a later weather sync fails, instead of immediately returning the user to an empty `等待同步` state.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser DOM verification on `http://127.0.0.1:5177/`:
  - App loaded as `Time Journey`.
  - Expanded the train island from the compact state.
  - Opened the configuration sheet.
  - Selected `跟随` weather and verified `等待同步` plus `同步天气` appeared without requesting location permission.

## Screenshots

Screenshot capture was attempted for `docs/iterations/assets/v22-weather-cache-config.png`, but the in-app browser returned a `Page.captureScreenshot` timeout again. This report uses DOM verification notes rather than reusing older screenshots.

## Follow-Up Candidates

- Add an automatic background refresh option for weather-follow mode.
- Add a small stale-cache indicator after the two-hour freshness window.
- Consider caching non-rainy weather as `clear` even when the user switches out of `跟随`, so returning to `跟随` feels instant.
