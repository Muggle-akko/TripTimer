# V57 显示设置折叠收纳

## 概要

V57 继续降低配置页噪音。V56 已经把线路节点编辑器压紧，但节点后面仍然接着 `外观 / 车辆 / 天气` 三组低频按钮，用户在小窗口里编辑提醒时会被一大段视觉配置打断。这版把这些低频设置合并成一个默认关闭的 `显示与天气` 折叠行，让主编辑流更接近手机 App 的简洁表单。

## 产品变化

- `外观 / 车辆 / 天气` 合并到一个 `显示与天气` 折叠区。
- 折叠态只显示当前概览：车辆类型、天气状态和当前主题色点。
- 展开态保留主题色、车辆、天气和天气同步入口，能力不丢失。
- 修复 `<details>` 关闭态被自定义 `display: grid` 覆盖的问题，关闭时内容真正不占布局。
- 折叠摘要采用轻量圆角控制行，不再像一个新的大卡片套在配置页里。

## 截图

### 折叠态

![V57 显示设置折叠态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v57-visual-settings-collapsed.png)

### 展开态

![V57 显示设置展开态](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v57-visual-settings-open.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:time`
- 通过：`npm run test:notifications`
- 通过：`npm run test:weather`
- 通过：`npm run test:desktop-window`
- 通过：`cargo check --manifest-path src-tauri/Cargo.toml`
- 通过：`npm run desktop:build`
- 通过：`git diff --check`
- 通过：浏览器 390px 折叠态检查，`bodyDisplay = none`，可见视觉分段按钮数量为 0，横向溢出为 0。
- 通过：浏览器 390px 展开态检查，6 个主题色块和 8 个车辆/天气按钮可见，未超出 sheet。
- 通过：浏览器 620px 展开态检查，`scrollWidth = 620`，横向溢出为 0。

## 后续候选

- 停靠站行仍然可以继续紧凑化，例如把开始/结束时间也改为内嵌 `起 / 止` 后缀。
- 可以考虑把天气同步入口进一步做成跟随模式下的小浮层，减少展开态高度。
