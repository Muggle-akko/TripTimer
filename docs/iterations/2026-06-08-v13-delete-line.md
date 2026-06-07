# Iteration Report: V13 Delete Train Lines

Date: 2026-06-08
Commit message: `feat: add train line deletion`

## Summary

Added line deletion from the service sheet. Users can remove the currently selected train line through an inline confirmation panel. The confirmation names the line and shows how many services will be removed before the destructive action is allowed.

Deleting a line also removes its services and automatically selects a safe fallback line and service. The app prevents deleting the last remaining line.

## Why

Line grouping is only useful if users can manage stale routes after experimenting with workday, weekend, project, or focus lines. The delete flow keeps the main island clean while giving the hidden service sheet enough management power.

## Verification

- Ran `npm run build`.
- Browser flow: open `班次` -> create a temporary line -> reopen `班次` -> click `删线路`.
- Confirmed the inline confirmation appears with the selected line name and service count.
- Captured the confirmation screenshot.
- Clicked `确认删除` and confirmed the temporary line disappeared.
- Confirmed the app selected a fallback existing line after deletion.

## Screenshot

![Delete train line confirmation](assets/2026-06-08-v13-delete-line.png)

## Follow-Up

- Add archive/restore later if users want non-destructive line cleanup.
- Consider a compact line management menu if the action row becomes too crowded.
- Add import/export so destructive edits can be backed up.
