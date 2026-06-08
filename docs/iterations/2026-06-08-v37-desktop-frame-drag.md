# V37 桌面外框与拖动修复

## 概要

V37 优先修复桌面悬浮窗的两个基础体验问题：外边框在透明窗口里显得像异常形状，以及 frameless 窗口缺少明确可拖动区域。

## 产品变化

- 桌面模式下移除页面级透明 padding，让列车岛铺满 Tauri 窗口。
- 桌面模式下用固定圆角和内描边替代外部大投影，减少白边和奇怪外轮廓。
- 展开态窗口高度从偏大的空黑容器收紧为更贴近内容的高度。
- 展开态改为纵向布局，配置按钮、通知按钮和桌面窗口按钮会正常显示在下方。
- 新增顶部原生拖动层，调用 Tauri `getCurrentWindow().startDragging()`，避免拖动和点击展开互相抢行为。

## 验证

- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run build`
- 通过：`npm run desktop:build`
- 使用新生成的 `/Users/awu/Documents/tomato/src-tauri/target/release/bundle/macos/Time Journey.app` 启动桌面应用。
- Computer Use 读取到打包应用窗口，bundle id 为 `com.awu.timejourney`。
- 视觉检查：展开态内容正常显示，外部白边明显减少，窗口看起来更接近稳定圆角矩形。
- 交互检查：点击展开/收起仍正常。
- 拖动检查：顶部拖动层已接入 Tauri 原生拖动 API；Computer Use 的 `drag` 工具在透明 frameless 窗口上返回 `noWindowsAvailable`，无法给出稳定的自动化成功态，需要人工拖动复验。

## 截图

Computer Use 在本轮 QA 中返回了折叠态和展开态截图。截图没有保存为文件，因此本报告先记录视觉结论；后续需要补一个稳定的截图保存链路。

## 后续候选

- 人工拖动打包应用，确认顶部拖动区域在真实鼠标操作下可移动窗口。
- 如果用户仍觉得外形太像胶囊，可以把桌面圆角从 `28px` 进一步降到 `20-22px`。
- 为桌面运行态截图建立可重复保存路径，避免报告只能写视觉结论。
