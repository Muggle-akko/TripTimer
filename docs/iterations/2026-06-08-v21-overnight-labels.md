# Iteration Report: V21 Overnight Service Labels

Date: 2026-06-08
Commit message: `feat: label overnight services`

## Summary

Added visible overnight labels for cross-midnight train services. The main island now formats overnight timetables as `夜行 · 22:00 - 02:00 +1`, and the departure board labels arrivals as `抵达 次日 02:00`.

Added a default `N230 夜行专列` service on the creation line so overnight behavior is discoverable without manual setup.

## Why

V20 made overnight math correct; V21 makes that model understandable. A user running a project through the night should immediately see that the train arrives the next day, not wonder whether the end time is invalid or reversed.

## Verification

- Ran `npm run test:time`.
- Ran `npm run build`.
- Browser DOM flow: restored default services -> selected `创作线路` -> selected `N230 夜行专列`.
- Confirmed the departure board rendered `N230次 ... 22:00 抵达 次日 02:00`.
- Confirmed the compact island rendered `N230次 夜行 · 22:00 - 02:00 +1`.

## Visual Note

Browser screenshot capture repeatedly timed out in the current in-app browser session. This report uses DOM verification for the visible labels; a screenshot should be captured once the browser screenshot channel recovers.

## Follow-Up

- Add a stable screenshot QA path for native and browser visual reports.
- Add an optional `夜行` badge style if the top-line text becomes too dense at narrower widths.
- Add more default route examples such as weekend and study-night lines.
