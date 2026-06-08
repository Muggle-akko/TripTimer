# V36 macOS 应用包

## 概要

V36 把桌面构建从“只有 release 二进制”的 smoke 目标推进到真正的 macOS `.app` 应用包。这是悬浮窗从开发验证走向可交付桌面应用的一步。

## 产品 / QA 变化

- 启用 Tauri 的 macOS `.app` 打包目标。
- 使用项目图标生成平台图标资产，包括 `icon.icns`。
- 将 Tauri bundle 配置指向生成后的 `.icns` 图标。
- 确认构建产物会生成 `Time Journey.app`。

## 验证

- 通过：`npm run desktop:build`
- 生成 release 二进制：`/Users/awu/Documents/tomato/src-tauri/target/release/time-journey`
- 生成 macOS 应用包：`/Users/awu/Documents/tomato/src-tauri/target/release/bundle/macos/Time Journey.app`
- 通过 macOS 启动应用包。
- Computer Use 应用列表识别到运行中的 `Time Journey`，bundle id 为 `com.awu.timejourney`。
- 首次尝试用显示名读取窗口时返回 `Invalid app: Time Journey`，后续桌面 QA 应优先使用完整 `.app` 路径或 bundle id。

## 截图

本版本没有附截图。浏览器截图链路在当前环境中多次超时；macOS 应用状态第一次按显示名读取失败，因此报告里只保留命令和运行态证据。

## 后续候选

- 用完整 bundle 路径重试桌面视觉 QA。
- 检查透明窗口是否还有多余外框或白边。
- 验证打包应用里的托盘显示/隐藏、全局快捷键、原生通知、隐藏到托盘和手动调整尺寸。
- 悬浮窗行为稳定后再加入签名、公证和 DMG 打包。
