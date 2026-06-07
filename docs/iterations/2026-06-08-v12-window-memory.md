# Iteration Report: V12 Floating Window Memory

Date: 2026-06-08
Commit message: `feat: remember floating window state`

## Summary

Added local persistence for the island's expanded/collapsed state. When the user prefers the expanded Dynamic-Island view, reloading the app restores that state instead of always returning to collapsed mode.

Added desktop floating-window position persistence for the Tauri shell. When running inside Tauri, the app restores the last moved window position and listens for future move events to keep the saved position current.

## Why

The product is intended to live as a small always-on-top companion. A floating utility should remember where the user placed it and whether they want the compact or expanded view, otherwise it feels like a page rather than a resident widget.

## Verification

- Ran `npm run build`.
- Browser flow: expand island -> reload page.
- Confirmed the island restored as expanded after the new state key had been saved.
- Tauri API check: the implementation uses `getCurrentWindow`, `PhysicalPosition`, `setPosition`, and `onMoved` from the installed `@tauri-apps/api/window` package.

## Screenshot

![Expanded island restored after reload](assets/2026-06-08-v12-window-memory.png)

## Follow-Up

- Verify actual drag-position persistence in the desktop shell with manual Tauri QA.
- Add tray show/hide once the floating window behavior is stable.
- Consider a small window lock toggle after drag behavior is proven comfortable.
