# 列车时刻板与桌面小窗

[展开时刻板](screenshots/led-timetable.png) · [午休停靠](screenshots/led-lunch.png) · [桌面小窗布局](screenshots/led-compact.png)

截图由浏览器在固定时刻渲染。默认工作日号从 09:00 开到 18:00，11:00 至 13:00 停在午休站。午休期间，列车位置和专注进度暂停，距离下班的倒计时继续。轨道按时刻排布，专注百分比按扣除停靠后的时长计算。

班次名称包含「工作日」「上班」「下班」时显示上下班文案。其他班次显示发车和到站。首次使用时浏览器展开时刻板，桌面端显示小窗。之后沿用上次选择。

点击线路上的彩色灯点查看时间。点「沿途提醒」旁的设置可以编辑停靠时间和循环提醒。停靠开始提醒默认关闭，改变提醒开关不影响列车停靠。系统通知需要应用保持运行、获得授权并开启全局通知。关闭应用后重新打开仍能按当前时间定位列车。

## 本地验证

- 九组脚本、TypeScript、Vite 与 Tauri macOS 构建通过。
- Chromium 检查了多班次切换、新建和编辑、刷新恢复、午休和跨午夜、300 至 560 像素宽的布局，以及模拟通知与窗口尺寸变化。
- macOS WKWebView 使用临时数据验证展开和收起。后台动画即使暂停在第一帧，面板也会保持可见。
- 未实测系统通知弹窗、原生窗口拖动或 Windows 环境。

## 本地应用

[Time Journey.app](<../../src-tauri/target/release/bundle/macos/Time Journey.app>) 为 Apple Silicon 本地测试构建，采用 ad hoc 签名，未做 Apple 公证。已用 `codesign --verify --deep --strict --verbose=2` 验证签名结构，并通过 `codesign -dv` 确认标识为 com.awu.timejourney。以下为本次构建中 Contents/MacOS/time-journey 主程序的 SHA-256，重新构建后会变化。

`ce5ce6c4888d6f768fd42376d19497735e9f5bb66cde44b0974a8d726b44f292`
