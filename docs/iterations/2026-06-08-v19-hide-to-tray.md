# Iteration Report: V19 Hide To Tray

Date: 2026-06-08
Commit message: `feat: hide desktop window to tray`

## Summary

Changed the Tauri desktop close behavior from process/window shutdown to hide-to-tray. Close requests on the main window are now intercepted with `prevent_close()`, then the floating window is hidden.

The expanded desktop control text also changes from `关闭` to `隐藏`, matching the new tray-utility behavior. Users can still fully exit through the tray menu's `退出 Time Journey` action from V18.

## Why

The app is intended to run quietly for long work sessions. Hiding to tray makes it feel like a persistent floating companion instead of a browser tab that disappears when closed.

## Verification

- Ran `npm run build`.
- Ran `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`.
- Confirmed the Rust close-request handler compiles and calls `prevent_close()` before hiding the main window.
- Confirmed the desktop-only expanded island action now reads `隐藏`.

## Visual Note

This iteration changes desktop shell behavior and a Tauri-only control label. It should be paired with a native desktop runtime screenshot during the next GUI QA pass.

## Follow-Up

- Launch `npm run desktop:dev` and test close, tray restore, and tray quit end to end.
- Capture a native screenshot of the tray/menu bar state.
- Add global shortcut show/hide after close-to-tray runtime behavior is confirmed.
