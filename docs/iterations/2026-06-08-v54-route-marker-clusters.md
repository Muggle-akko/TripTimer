# V54 同位节点色点簇

## 概要

V54 继续打磨线路可读性。V53 已经让循环节点只显示第一个视觉标记，但默认 `喝水`、`站立`、`护眼` 都从班次发车时间开始，三个节点会堆在起点附近，用户实际只能看见重叠后的一两个点。这版把同一位置或极近位置的节点合并成一个小色点簇，让线路保持安静，同时能看出这里有多个节点类型。

## 产品变化

- 新增线路标记分组逻辑：节点位置相同或极近时合并为一个 cluster。
- 单个节点仍按原来的细小 tick 显示。
- 多个节点显示为小黑底色点簇，内部保留各自颜色。
- 默认 `喝水`、`站立`、`护眼` 在起点显示为三色点簇，不再互相覆盖。
- 仅改变渲染层；循环提醒、下一提醒、到点通知仍使用 V53 的完整提醒调度事件。

## 截图

### 收起态色点簇

![V54 收起态色点簇](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v54-marker-cluster-collapsed.png)

### 展开态色点簇

![V54 展开态色点簇](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v54-marker-cluster-expanded.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:time`
- 通过：`npm run test:desktop-window`
- 通过：`npm run test:weather`
- 通过：`cargo check --manifest-path src-tauri/Cargo.toml`
- 通过：`npm run desktop:build`
- 通过：浏览器 390px 收起态检查，线路渲染为 1 个 cluster，包含 3 个色点 `mint / sky / amber`，散落 `event-tick` 数量为 0。
- 通过：浏览器 390px 展开态检查，cluster 标题为 `喝水、站立、护眼`，无横向溢出。

## 后续候选

- 如果用户后续添加更多同位节点，可以把 cluster 增加 `+N` 微标识，但默认三个点已经足够轻。
- 继续压缩配置页节点行，让小窗口里设置三个默认节点更省空间。
