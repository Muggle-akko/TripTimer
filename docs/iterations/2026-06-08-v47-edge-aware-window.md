# V47 桌面窗口边缘感知

## 概要

V47 在 V46 的实际高度同步基础上，增加桌面悬浮窗的屏幕边缘校准。现在窗口在展开灵动岛或打开配置页后，会检查当前显示器工作区，如果右侧或底部可能超出屏幕，就只移动必要的距离，让内容保持可见。

## 产品变化

- 桌面尺寸同步流程现在会在设置高度后继续检查窗口位置。
- 使用当前显示器 `workArea` 作为边界，而不是假设单屏或固定分辨率。
- 保留 10px 安全边距，避免贴边太紧。
- 只在需要时移动窗口：
  - 若当前位置仍在工作区内，不改变用户手动拖拽的位置。
  - 若窗口展开后会越界，只把它拉回可见范围。
- 补充 Tauri capability：
  - 新增 `core:window:allow-set-position`，让前端 `setPosition` 在桌面端有明确权限。
  - 这也让已有的窗口位置恢复逻辑更可靠。

## 截图

### 收起态

![V47 收起态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v47-edge-aware-collapsed.png)

### 展开态

![V47 展开态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v47-edge-aware-expanded.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run desktop:build`
- 通过：收起态截图文件生成并通过文件校验与视觉检查。
- 通过：展开态截图文件生成并通过文件校验与视觉检查。

## 后续候选

- 在真实 Tauri 窗口中把窗口拖到屏幕边缘，做一次手动端到端 QA。
- 为边缘校准抽一个纯函数并增加单元测试，覆盖多显示器、负坐标显示器、窗口大于工作区等场景。
