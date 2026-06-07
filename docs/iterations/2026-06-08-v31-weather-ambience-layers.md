# V31 Weather Ambience Layers

## Summary

V31 turns weather from a rain-only toggle into a small ambience system for the train island. Services can now manually choose rain, snow, or fog, or follow local weather when the user explicitly syncs location-based weather.

## Product Changes

- Expanded weather reports to resolve Open-Meteo conditions into `clear`, `cloud`, `fog`, `rain`, or `snow`.
- Added manual weather controls for `小雨`, `小雪`, and `薄雾` while keeping `无天气` and `跟随`.
- Added subtle rail-side visual layers:
  - Rain uses fine diagonal motion.
  - Snow uses slow drifting dots.
  - Fog uses soft horizontal bands.
  - Cloud uses a static light cloud wash.
- Kept clear weather visually quiet.
- Kept minimal mode strict: it suppresses ambience layers even if a weather setting is active.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Browser smoke at `http://127.0.0.1:5177/`:
  - Opened the configuration sheet from the expanded island.
  - Confirmed the weather control shows `无天气`, `小雨`, `小雪`, `薄雾`, and `跟随`.
  - Selected `小雪` and confirmed the island/route data state becomes `snow`.
  - Confirmed `.weather-layer.weather-snow` renders without horizontal overflow.
  - Selected `薄雾` and then `简洁`; confirmed minimal mode keeps `data-weather="fog"` but renders no ambience layer.
  - Restored the tested service to `轨道` + `跟随`.

## Screenshots

Screenshot capture was attempted with the in-app browser, but `Page.captureScreenshot` timed out again. No screenshot is attached for this iteration.

## Follow-Up Candidates

- Add a tiny non-intrusive weather status glyph in collapsed mode when local weather follow has fresh data.
- Consider a wind layer only if it can stay visually calm at floating-window scale.
- Add weather mapping smoke coverage if the weather resolver becomes more complex.
