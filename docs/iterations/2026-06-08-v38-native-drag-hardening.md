# V38 原生拖动加固

## 概要

V38 修复 V37 遗留的关键问题：桌面悬浮窗已经出现拖拽手势，但窗口本身拖不动。问题点在于原生拖动需要在鼠标按下手势里直接触发，按下时再动态加载 Tauri window 模块可能会错过这个触发窗口。

## 产品变化

- 桌面模式挂载时预先准备 Tauri 当前窗口引用。
- 顶部拖动区域在 `mousedown` 时直接调用缓存窗口的 `startDragging()`。
- 保留点击展开/收起逻辑，拖动热区只覆盖顶部区域，避免和底部操作按钮冲突。
- 桌面圆角从 `28px` 收到 `22px`，让外形更接近小型圆角矩形，而不是长胶囊。

## 验证

- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run build`
- 通过：`npm run desktop:build`
- 使用新生成的 `/Users/awu/Documents/tomato/src-tauri/target/release/bundle/macos/Time Journey.app` 启动桌面应用。
- Computer Use 读取到打包应用窗口，bundle id 为 `com.awu.timejourney`。
- 视觉检查：外形圆角更接近圆角矩形。
- 自动化拖动检查：Computer Use 的 `drag` 调用不再返回 V37 中出现的 `noWindowsAvailable`；由于截图是窗口裁切图，自动化结果仍无法可靠证明屏幕坐标变化，需要用户用真实鼠标复验。

## 截图

Computer Use 在本轮 QA 中返回了展开态截图。截图仍未保存成文件，报告只记录视觉检查结论。

## 后续候选

- 用户实测真实鼠标拖动后，如果仍有问题，下一步改为 Tauri 后端命令直接触发 `window.start_dragging()`，绕开前端 guest API。
- 为桌面运行态截图增加稳定落盘脚本。
- 如果 22px 仍偏圆，可以继续降到 `18px`。
