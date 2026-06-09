# V84 macOS 启动稳定性修复

## 产品变化

- 修复 macOS app 启动阶段崩溃：不再在 Tauri `setup` / AppKit `didFinishLaunching` 阶段提前触碰主窗口原生行为。
- 浮窗策略改为在 `RunEvent::Ready` 后应用，Dock、托盘、快捷键恢复窗口时仍会重新套用悬浮与所有桌面显示。
- macOS 原生窗口行为从手写 `objc_msgSend` 改为类型化的 `objc2-app-kit` `NSWindow` 调用，减少 ABI 猜测和读数异常。
- 配置页诊断恢复为可读状态，现在可以看到 `Spaces`、`全应用`、`全屏辅助`、`固定`、`不随应用隐藏`、`失焦不隐藏` 等实际标志。
- 已重新生成 release 版 `Time Journey.app`，桌面 app 与当前浏览器构建保持一致。

## 设计取舍

- 继续避免 styleMask / 伪 NSPanel 路径，先保证 Tauri 主 WebViewWindow 稳定启动。
- “所有桌面显示”仍保留为配置项，开启后再叠加 AppKit collection behavior 兜底，而不是只依赖 Tauri 通用 API。
- 直接依赖 `objc2-app-kit` 时关闭默认 features，只启用 `std` 与 `NSWindow`，避免离线构建引入额外未缓存依赖。
- 诊断文案仍只放在配置页，不打扰收起态主岛。

## 下一轮候选

- 继续用真实触控板 Spaces 切换复测长时间悬停表现。
- 如果个别 macOS 桌面环境仍不保持可见，再单独评估真正的 NSPanel 承载方案。
