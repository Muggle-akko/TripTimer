# V48 桌面窗口几何测试

## 概要

V48 把桌面悬浮窗的高度估算和屏幕边缘校准从 `App.tsx` 中抽成纯函数，并新增独立 smoke test。这样桌面灵动岛的尺寸与位置规则可以被直接验证，不需要每次都依赖真实 Tauri 窗口手动复现。

## 产品变化

- 新增 `src/lib/desktopWindow.ts`：
  - 收起态、展开态、配置页的高度边界。
  - 基于窗口宽度的高度兜底估算。
  - 基于实际 DOM 高度的高度夹紧。
  - 当前显示器工作区内的窗口位置校准。
  - 小于阈值的位置变化跳过判断。
- `App.tsx` 继续负责：
  - 读取实际 DOM 高度。
  - 调用 Tauri `setSize` / `setPosition`。
  - 监听 `ResizeObserver`。
- 新增 `npm run test:desktop-window`。

## 测试覆盖

新增 `scripts/desktop-window-smoke.mjs` 覆盖：

- 收起态高度估算和最小高度夹紧。
- 展开态高度估算和最大高度夹紧。
- 配置页高度估算和最大高度夹紧。
- 实际 DOM 高度优先于公式估算。
- 普通显示器内不移动窗口。
- 右侧/底部溢出时回拉窗口。
- 左侧/顶部负值时回拉窗口。
- 负坐标显示器工作区。
- 窗口大于工作区时固定到左上安全边距。
- 小于 2px 的位置变化不触发移动。

## 截图

### 收起态

![V48 收起态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v48-window-geometry-collapsed.png)

### 展开态

![V48 展开态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v48-window-geometry-expanded.png)

## 验证

- 通过：`npm run test:desktop-window`
- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run build`
- 通过：`npm run desktop:build`
- 通过：收起态截图文件生成并完成视觉检查。
- 通过：展开态截图文件生成并完成视觉检查。

## 后续候选

- 用真实 Tauri 窗口做一次边缘拖拽端到端检查。
- 给窗口尺寸同步增加调试日志开关，方便后续定位不同显示器上的窗口高度与位置。
