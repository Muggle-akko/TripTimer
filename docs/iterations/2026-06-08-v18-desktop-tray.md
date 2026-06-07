# Iteration Report: V18 Desktop Tray Toggle

Date: 2026-06-08
Commit message: `feat: add desktop tray toggle`

## Summary

Added a native Tauri tray/menu bar entry for the desktop shell. The tray uses the existing app icon, shows `TJ` as a compact title, and exposes `显示/隐藏浮窗` plus `退出 Time Journey`.

Left-clicking the tray icon toggles the floating window directly. Showing the window also restores focus and reapplies always-on-top so the widget behaves like a small persistent desktop companion.

## Why

The browser version is already usable, but the product goal is a comfortable floating window that can be tucked away and brought back quickly. A tray entry is the next desktop-native affordance after frameless always-on-top and window position memory.

## Verification

- Ran `cargo fmt --manifest-path src-tauri/Cargo.toml`.
- Ran `CARGO_HOME=/Users/awu/Documents/tomato/.cargo-home cargo check --manifest-path src-tauri/Cargo.toml`.
- Confirmed Tauri compiles with the `tray-icon` and `image-png` features enabled.
- Confirmed the native tray handler compiles for left-click show/hide and menu-driven quit.

## Visual Note

This iteration changes native desktop shell behavior rather than browser-rendered UI. A real tray/menu screenshot should be captured in the next desktop runtime QA pass.

## Follow-Up

- Start `npm run desktop:dev` and capture a native menu bar screenshot.
- Add a global shortcut for show/hide.
- Add native reminder notifications after tray behavior is stable.
