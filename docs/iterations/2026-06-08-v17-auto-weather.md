# Iteration Report: V17 Auto Weather Entry

Date: 2026-06-08
Commit message: `feat: add auto weather sync`

## Summary

Added an optional `跟随` weather mode. When selected, the app shows a compact sync panel in the hidden configuration sheet. It starts in `等待同步` and exposes a `同步天气` action.

The sync action requests browser geolocation and calls Open-Meteo's current forecast endpoint. If the returned weather code or precipitation indicates rain, the train island renders the existing rain ambience layer; otherwise it stays visually quiet.

## Why

Weather should feel ambient, not invasive. This version creates the technical path for location-aware rain animation while respecting the floating-window product shape: no automatic permission prompt, no extra main-island buttons, and no required network dependency for the timer itself.

## Verification

- Ran `npm run build`.
- Browser flow: reload app -> expand island -> open `配置` -> choose `跟随`.
- Confirmed the compact island stores `data-weather-setting="auto"` and renders effective `data-weather="off"` before a sync result exists.
- Confirmed the sync panel shows `等待同步` and the `同步天气` button.
- Did not click `同步天气` during automated QA, so no browser location permission prompt was triggered.

## Screenshot

![Auto weather sync entry](assets/2026-06-08-v17-auto-weather.png)

## Reference

- Open-Meteo Forecast API: https://open-meteo.com/en/docs

## Follow-Up

- Add cached weather report persistence with a short freshness window.
- Add non-rain ambience options such as snow or cloudy light only after the visual language stays quiet.
- Add desktop-native permission copy when running inside Tauri.
