# V46 实际高度驱动桌面尺寸

## 概要

V46 把桌面悬浮窗的高度同步从单纯公式估算改为“优先读取实际 DOM 高度，再按状态安全范围夹紧”。这样收起态、展开态、配置页都能更贴合真实内容，减少透明空白和未来内容变更导致的裁切风险。

## 产品变化

- 新增桌面高度边界配置：
  - 收起态：保留小岛高度和阴影余量。
  - 展开态：保留二层岛面板高度。
  - 配置页：保留完整工作区高度。
- 桌面窗口尺寸同步现在会优先测量：
  - `.journey-widget`：收起/展开主岛高度。
  - `.sheet`：班次页/配置页高度。
- 加入 `ResizeObserver`：
  - 岛体或配置页内容高度变化时自动重新同步窗口高度。
  - 使用短延迟和 `requestAnimationFrame`，避免抢在布局完成前测量。
- 记录上一次已设置尺寸，宽高变化小于 2px 时跳过，避免窗口 resize 循环。
- 保留旧公式作为兜底：如果 DOM 暂时不可读，仍能按状态设置一个安全高度。

## 截图

### 收起态

![V46 收起态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v46-measured-autosize-collapsed.png)

### 展开态

![V46 展开态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v46-measured-autosize-expanded.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run desktop:build`
- 通过：Playwright CLI + Edge 截图收起态。
- 通过：Playwright CLI + Edge 截图展开态。

## 后续候选

- 在真实 Tauri 窗口里记录当前逻辑的实际 `setSize` 高度，做一次桌面端数值回归检查。
- 展开时根据屏幕边缘自动选择向下展开或稍微移动窗口，避免贴近屏幕边缘时内容溢出。
