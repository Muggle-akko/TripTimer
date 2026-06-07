# V25 Motion Comfort

## Summary

V25 adds per-service motion comfort controls so scenic/weather ambience can stay expressive or become calmer depending on the train service.

## Product Changes

- Added `motion: normal | quiet` to visual configuration.
- Migrated older local presets with safe motion defaults; night and deep-focus services become `quiet`.
- Updated backup import sanitization to accept only known motion modes.
- Set default night and deep-focus services to `quiet`.
- Added a hidden configuration-sheet `动效` segmented control with `舒适` and `安静`.
- Softened rain, removed resting pulse, and lengthened movement easing in quiet mode.
- Strengthened `prefers-reduced-motion` handling so repeated animations run only once.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Passed: `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`
- Browser DOM verification on `http://127.0.0.1:5177/`:
  - Reloaded the app and opened the configuration sheet.
  - Verified `动效`, `舒适`, and `安静` are visible.
  - Verified the current night service exposes `data-motion="quiet"`.
  - Verified the `安静` button is selected.

## Screenshots

Screenshot capture was attempted for `docs/iterations/assets/v25-motion-comfort.png`, but the in-app browser returned a `Page.captureScreenshot` timeout again. This report uses DOM and data-attribute verification notes.

## Follow-Up Candidates

- Add a global motion default for newly created services.
- Tune quiet-mode durations after real overnight use.
- Add a small visual QA checklist for scenic/weather/motion combinations.
