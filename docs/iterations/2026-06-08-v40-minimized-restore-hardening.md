# V40 最小化恢复加固

## 概要

V40 继续加固桌面悬浮窗的恢复路径。V39 已经让 Dock reopen 可以恢复隐藏窗口；这一版补上最小化状态：如果窗口被最小化，托盘、Dock 或全局快捷键恢复时需要显式 `unminimize()`，否则可能出现应用被唤起但窗口不回来的感觉。

## 产品变化

- `show_main_window` 统一执行：
  - `show`
  - `unminimize`
  - `set_focus`
  - `set_always_on_top`
- 托盘切换会读取 `is_minimized()`。
- 当窗口最小化时，即使系统仍认为它 visible，托盘切换也会恢复窗口，而不是继续隐藏。
- Dock reopen、托盘切换、全局快捷键继续共享同一套恢复逻辑。

## 验证

- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run build`
- 通过：`npm run desktop:build`
- 桌面构建重新生成：
  - `/Users/awu/Documents/tomato/src-tauri/target/release/time-journey`
  - `/Users/awu/Documents/tomato/src-tauri/target/release/bundle/macos/Time Journey.app`

## 截图

本轮没有新增截图文件。该版本修复的是桌面窗口生命周期，不改变主 UI 视觉。

## 后续候选

- 用户真实测试：最小化后点托盘或快捷键能否恢复。
- 用户真实测试：隐藏后点 Dock 能否恢复。
- 如果 Dock 在某些 macOS 状态下仍不触发 `Reopen`，下一步监听 `RunEvent::Resumed` 并只在没有可见窗口时恢复。
