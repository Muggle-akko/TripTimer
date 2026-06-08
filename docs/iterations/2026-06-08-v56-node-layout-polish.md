# V56 节点编辑器紧凑化

## 概要

V56 聚焦配置页里的线路节点编辑器。上一版已经把提醒和线路标记合并为节点，但节点行仍然显得拥挤：色标下拉会显示颜色名字，循环类型、间隔和时间输入没有形成稳定的信息层级，网页端变宽时也容易暴露边界问题。这版把节点行压成更清楚的两行结构，并去掉线路节点模块外层线框，让配置页更像一个小型 Apple Watch 风格表单。

## 产品变化

- 色标选择移动到节点名后面，主按钮和菜单选项都只显示颜色点，不再显示 `喝水 / 站立` 这类错误文案。
- `单次 / 循环` 改为紧凑下拉框，循环间隔和模式放在同一行。
- 循环间隔使用输入框内单位 `分钟`，单次节点用轻量 `-` 占位，保持行高稳定。
- 节点开始和结束时间输入保持等宽，并在输入框内部显示 `起`、`止`，和 `分钟` 的单位风格一致。
- 线路节点区域取消额外外框，只保留每个节点自身的轻量圆角行，减少嵌套边框。
- 节点行网格改用 `minmax(0, 1fr)` 和固定小控件列，避免拉宽或窄屏时控件挤出配置面板。

## 截图

### 紧凑节点编辑

![V56 紧凑节点编辑](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v56-node-layout-compact.png)

### 色点菜单

![V56 色点菜单](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v56-node-color-menu.png)

### 宽屏边界检查

![V56 宽屏边界检查](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v56-node-layout-wide.png)

> 注：最后一次尝试刷新 in-app browser 截图时 `Page.captureScreenshot` 再次超时，因此最终的 `起 / 止` 内嵌位置以 DOM 布局量测为准；紧凑截图已能看到当前节点行形态。

## 验证

- 通过：`npm run build`
- 通过：`npm run test:time`
- 通过：`npm run test:notifications`
- 通过：`npm run test:weather`
- 通过：`npm run test:desktop-window`
- 通过：`cargo check --manifest-path src-tauri/Cargo.toml`
- 通过：`npm run desktop:build`
- 通过：`git diff --check`
- 通过：浏览器 390px 配置页检查，`scrollWidth = 390`，横向溢出为 0，节点行未超出 sheet。
- 通过：浏览器 390px 检查，`起 / 止` 均在对应时间输入框内部，开始/结束输入宽度均为 `98.5px`。
- 通过：浏览器 620px 配置页检查，`scrollWidth = 620`，横向溢出为 0，节点行未超出 sheet。
- 通过：浏览器 620px 检查，线路节点模块 `border-style = none`，`padding = 0px`。
- 通过：浏览器检查，色标 summary 和菜单选项可见文本为空，只显示颜色点；循环间隔单位为 `分钟`。

## 后续候选

- 配置页还可以继续压缩停靠站区域，把发车、抵达、停靠时间也改成更一致的内嵌单位/后缀样式。
- 下一轮可以做一次整页表单信息密度巡检，减少 `外观 / 车辆 / 天气` 这些低频项对节点编辑区的干扰。
