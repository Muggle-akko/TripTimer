# Iteration Report: V20 Overnight Time Engine

Date: 2026-06-08
Commit message: `fix: harden overnight time engine`

## Summary

Fixed an overnight schedule edge case. A service such as `22:00` to `02:00` previously treated `21:30` as after the overnight service had completed because every time before the departure minute was normalized into the next day. The engine now only carries `now` into the next day when the current clock time is inside the post-midnight arrival window.

Added `npm run test:time`, a lightweight smoke test for the pure TypeScript time engine.

## Why

The app is intended to run through long sessions and overnight coding blocks. Cross-midnight services are core to that use case, and the time model needs explicit regression coverage before more reminder and desktop notification behavior is layered on top.

## Verification

- Ran `npm run test:time`.
- Ran `npm run build`.
- Ran `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`.
- Ran `git diff --check`.

The smoke test covers:

- `21:30` before a `22:00-02:00` service: upcoming.
- `23:45` inside a `23:30-00:15` stop: resting.
- `00:30` after the stop: active with 105 elapsed active minutes and 90 remaining.
- The next reminder at `45m`.
- A `01:15` checkpoint position.
- `02:00` arrival: complete.

## Visual Note

This iteration changes time-engine behavior rather than rendered UI. No browser screenshot was captured.

## Follow-Up

- Add more time-engine coverage for multiple overnight breaks.
- Add tests for imported backups that contain cross-midnight services.
- Consider a visible `夜行` badge for services whose arrival is on the next day.
