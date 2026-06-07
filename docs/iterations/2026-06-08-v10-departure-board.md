# Iteration Report: V10 Departure Board Polish

Date: 2026-06-08
Commit message: `style: polish train departure board`

## Summary

Restyled the service sheet so train services appear inside a compact departure-board surface. The board shows the selected line, service count, service code, service name, description, departure time, and arrival time with a darker rail-display treatment.

The line tabs remain light and mobile-app-like, while the service list now has a more train-native visual identity without adding extra controls to the main island.

## Why

The product metaphor needs to feel coherent: lines should look like routes, and presets should feel like scheduled train services. A departure board makes the configuration list easier to scan and closer to modern train UI references.

## Verification

- Ran `npm run build`.
- Browser flow: reload app -> expand island -> open `班次`.
- Confirmed the selected `周末线路` appears with `1 SERVICES`.
- Confirmed the service row shows `G349次`, service name, description, `发车 04:30`, and `抵达 06:00`.
- Visual QA: text fits inside the sheet and action buttons remain reachable.

## Screenshot

![Departure board service sheet](assets/2026-06-08-v10-departure-board.png)

## Follow-Up

- Add per-service current state inside the board, such as `行进中`, `待发车`, and `已抵达`.
- Consider line delete/archive management once data-loss confirmation UX is designed.
- Tune the board for two-column desktop sheet layouts if the floating window width is increased.
