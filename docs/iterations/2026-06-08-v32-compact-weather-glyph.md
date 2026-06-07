# V32 Compact Weather Glyph

## Summary

V32 adds a tiny weather status glyph to the train island footline. It gives the compact surface a little more live context without adding another visible action button.

## Product Changes

- Added a small weather glyph beside remaining time when a manual ambience layer is active.
- The glyph also supports synced local weather layers when follow mode has fresh weather data.
- Follow mode without synced weather keeps the glyph hidden.
- The glyph is capped at 17px and sits inside the existing remaining-time area to avoid expanding the island.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run build`
- Browser smoke at `http://127.0.0.1:5177/`:
  - Confirmed `跟随` without synced weather leaves `.weather-mini` hidden.
  - Switched to `小雨` and confirmed `.weather-mini` appears at 17px wide.
  - Confirmed the widget remains 420px wide with no horizontal overflow.
  - Restored the tested service to `跟随`.

## Screenshots

No screenshot is attached. The in-app browser screenshot path timed out in V31, and this pass was verified through DOM and layout measurements.

## Follow-Up Candidates

- Add a small weather resolver smoke test for Open-Meteo code mapping.
- Consider showing the glyph only after local weather is no older than the current cache window.
