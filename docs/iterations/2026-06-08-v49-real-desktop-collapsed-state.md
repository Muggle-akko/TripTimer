# V49 真实桌面收起态兜底

## 概要

V49 做了一次真实 Tauri 桌面窗口 QA。打包后的 `Time Journey.app` 可以正常启动，真实悬浮窗显示为透明背景上的列车岛；但在桌面读屏检查时发现一个收起态密度风险：窗口的可访问状态已经是 `collapsed`，按钮也显示“展开班次岛”，但视觉层仍可能展示完整线路时刻和状态芯片，信息密度比灵动岛收起态预期更高。

本轮给核心岛体补充了基于 `aria-expanded="false"` 和按钮级 `data-expanded="false"` 的 CSS 兜底，让收起态视觉不只依赖外层 `.journey-widget[data-expanded]`。真实桌面重新打包启动后，收起态已回到简洁版本：顶部显示当前时间，隐藏完整时刻范围、状态芯片和脚注。

## 产品变化

- `.train-island-core` 增加 `data-expanded`。
- 收起态 CSS 增加双重兜底：
  - `.train-island-core[aria-expanded="false"]`
  - `.train-island-core[data-expanded="false"]`
- 兜底覆盖内容：
  - 隐藏完整线路/发车时刻文本。
  - 显示“现在 HH:mm”。
  - 隐藏状态芯片。
  - 隐藏脚注。
  - 保持收起态小胶囊高度、间距和字体密度。

## 真实桌面 QA

- 启动：`src-tauri/target/release/bundle/macos/Time Journey.app`
- Computer Use 读取到真实窗口：
  - App：`Time Journey`
  - URL：`tauri://localhost`
  - 主按钮：`展开班次岛`
  - 状态：`collapsed`
- 修复后重新打包并启动真实 app，读屏截图显示：
  - 收起态顶部为 `现在 13:33`。
  - 没有完整发车时刻。
  - 没有状态芯片。
  - 主体仍显示班次号、班次名、进度百分比和线路。

## 截图

### 收起态

![V49 收起态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v49-desktop-collapsed-fallback.png)

### 展开态

![V49 展开态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v49-desktop-collapsed-expanded.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:desktop-window`
- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run desktop:build`
- 通过：真实 `Time Journey.app` 启动与收起态读屏检查。
- 通过：收起态截图文件生成并完成视觉检查。
- 通过：展开态截图文件生成并完成视觉检查。

## 后续候选

- 继续做真实桌面端到端 QA：展开、配置页、隐藏到托盘、Dock 恢复、快捷键恢复。
- 如果 Computer Use 继续无法点击 Tauri 窗口，可以增加一个临时开发 QA 面板或 Tauri-only 测试命令，专门用于桌面行为验证。
