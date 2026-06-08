# V44 灵动岛形态与开合动画

## 概要

V44 参考 `ipfred/focus-island` 的灵动岛实现方式，重点借鉴其“窄胶囊核心、独立进度描边、展开/收起时的释放与吸入动效、面板作为第二层岛体”的视觉组织方式。没有搬用 Vue 组件、任务逻辑或依赖，只把适合 Time Journey 列车班次隐喻的部分转译到现有 React + Tauri 架构里。

## 参考项目可借鉴点

- 核心岛体应是独立胶囊，而不是外层大卡片。
- 收起态信息密度要低，优先显示当前状态和进度。
- 展开面板应像从岛体下方生长出来的第二层，而不是普通配置卡片。
- 开合动画不需要复杂库，短时间的 `scale` 压缩、核心高光和尾部光感已经能显著提升“灵动岛”的感觉。
- 进度描边可以作为总进度的外层信号，内部线路继续承载列车隐喻。

## 产品变化

- 外层 `.journey-widget` 改为透明容器，避免再次出现外圈直角/白框。
- 核心 `.train-island-core` 成为真正的黑色玻璃胶囊：
  - 收起态压缩为更窄的长胶囊。
  - 展开态保持较完整的列车报站信息。
  - 增加 SVG 外圈进度描边。
- 收起态只保留高频信息：
  - 班次号。
  - 班次名。
  - 当前时间。
  - 总进度百分比。
  - 精简线路进度。
- 展开控制面板改为第二层岛体，拥有自己的圆角、背景、阴影和进入动画。
- 增加 opening / closing 动画状态：
  - 展开时短暂压缩后释放。
  - 收起时轻微吸入。
  - 使用 CSS keyframes，不新增动画依赖。
- 缩小收起态的列车图标、站点和节点，减少遮挡。

## 截图

### 收起态

![V44 收起态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v44-focus-island-collapsed.png)

### 展开态

![V44 展开态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v44-focus-island-expanded.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run desktop:build`
- 通过：Microsoft Edge headless 截图收起态。
- 通过：Playwright CLI + Edge 截图收起态与展开态。
- 应用内浏览器验证：
  - 外层 `.journey-widget` 背景为透明。
  - 核心岛体存在独立背景与进度描边。
  - 展开态存在第二层 `.island-expanded-panel`。

## 后续候选

- 让收起态在极窄窗口下进一步隐藏班次名，只保留班次号、时间和百分比。
- 给展开/收起增加更明确的窗口高度联动，让桌面悬浮窗也像真正的岛一样自动收缩。
- 将节点过多时的线路显示改为分层密度，避免彩色节点过密。
