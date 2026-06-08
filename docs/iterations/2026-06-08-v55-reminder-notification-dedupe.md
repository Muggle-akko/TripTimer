# V55 提醒通知合并与去重

## 概要

V55 加固提醒通知。此前通知去重只记录最后一个提醒 key，如果多个节点在同一时间到点，可能在 3 秒 due window 内互相覆盖去重状态，导致提醒重复弹出。这版改成按本地日期、班次、提醒 id 去重，并把同一刻到点的多个提醒合并成一条消息。

## 产品变化

- 新增 `src/lib/reminderNotifications.ts`，集中处理提醒通知 key、过期清理和待发送提醒收集。
- 同一日期内同一班次的同一提醒只发送一次，不会在 due window 内重复弹。
- 多个提醒同时到点时，合并成一条 toast / 桌面通知，例如 `G901次 · 喝水、站立、护眼时间`。
- 去重 key 包含本地日期，第二天同一班次同一提醒仍会正常再次触发。
- 新增 `npm run test:notifications`，覆盖同批合并、重复抑制、次日重新触发。

## 截图

### 展开栏通知入口

![V55 展开栏通知入口](/Users/awu/Documents/tomato/docs/iterations/assets/2026-06-08-v55-notification-controls.png)

## 验证

- 通过：`npm run build`
- 通过：`npm run test:notifications`
- 通过：`npm run test:time`
- 通过：`npm run test:weather`
- 通过：`npm run test:desktop-window`
- 通过：`cargo check --manifest-path src-tauri/Cargo.toml`
- 通过：`npm run desktop:build`
- 通过：浏览器展开态检查，通知入口仍在展开栏内，横向溢出为 0。

## 后续候选

- 在桌面 app 真机里用临近时间班次验证 native notification 是否按合并后的文案弹出。
- 如果之后增加声音提醒，可以复用同一批合并逻辑，避免多声音同时播放。
