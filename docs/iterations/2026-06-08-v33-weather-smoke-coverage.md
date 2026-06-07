# V33 Weather Smoke Coverage

## Summary

V33 adds smoke coverage for the weather ambience resolver introduced in V31. This keeps the new rain, snow, fog, cloud, and clear mappings from regressing as the weather layer evolves.

## Engineering Changes

- Exported `resolveWeatherLayer` from `src/lib/weather.ts`.
- Added `scripts/weather-smoke.mjs` using the same lightweight TypeScript transpile pattern as the time engine smoke test.
- Added `npm run test:weather`.
- Documented the new test command in README.

## Coverage

The smoke test asserts:

- Open-Meteo code `0` maps to `clear`.
- Code `3` maps to `cloud`.
- Code `45` maps to `fog`.
- Code `61` maps to `rain`.
- Code `71` maps to `snow`.
- Positive precipitation maps to `rain` at warm temperatures.
- Positive precipitation maps to `snow` at freezing temperatures.
- Rain shower code `80` maps to `snow` when temperature is at freezing.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run test:weather`
- Passed: `npm run build`

## Screenshots

No screenshot is needed for this non-visual test coverage iteration.

## Follow-Up Candidates

- Add weather fixture tests if the app starts storing richer weather metadata.
- Add a combined `npm test` script once smoke coverage expands beyond two commands.
