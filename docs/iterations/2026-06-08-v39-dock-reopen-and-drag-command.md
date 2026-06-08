# V39 Dock 恢复与后端拖动命令

## 概要

V39 修复用户反馈的桌面生命周期 bug：点击 `隐藏` 后，应用仍在运行，但再点 Dock 栏图标无法把悬浮窗显示回来。这个问题来自 Tauri 桌面壳只处理了 close-to-tray，没有处理 macOS Dock reopen 事件。

这一版同时把拖动继续加固：顶部拖动区优先调用 Rust 后端命令，再 fallback 到前端 window API，并放开事件冒泡给 Tauri 内置 `data-tauri-drag-region`。

## 产品变化

- macOS `RunEvent::Reopen` 会恢复主窗口。
- 托盘、全局快捷键、Dock reopen 统一走 `show_main_window`：
  - `show`
  - `set_focus`
  - `set_always_on_top`
- 新增 Tauri 命令 `start_window_drag`，由 Rust 侧调用 `window.start_dragging()`。
- 前端拖动区预加载后端 invoke 命令，`mousedown` 时优先调用后端拖动。
- 如果后端拖动失败，再 fallback 到前端 `startDragging()`。
- capability 显式加入 `core:window:allow-start-dragging`，避免前端 fallback 被 ACL 拦截。

## 验证

- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run build`
- 通过：`npm run desktop:build`
- 桌面构建重新生成：
  - `/Users/awu/Documents/tomato/src-tauri/target/release/time-journey`
  - `/Users/awu/Documents/tomato/src-tauri/target/release/bundle/macos/Time Journey.app`
- Computer Use 能读取打包应用窗口，但本轮点击/按键 action 在该透明 frameless 窗口上没有稳定保持 active 状态，因此 Dock reopen 需要用户真实点击 Dock 图标复验。

## 截图

本轮没有新增截图文件。该版本主要修复桌面生命周期和原生拖动命令，视觉变化不明显。

## 后续候选

- 用户真实点击 `隐藏` 后，再点 Dock 图标确认窗口恢复。
- 用户真实鼠标拖动顶部区域确认窗口可移动。
- 如果 Dock 恢复仍不稳定，继续监听 app activation/resumed 事件，并在没有可见窗口时强制 show。
