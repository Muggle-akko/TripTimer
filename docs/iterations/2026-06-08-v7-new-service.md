# Iteration Report: V7 New Service Creation

Date: 2026-06-08
Commit message: `feat: add new train service workflow`

## Summary

Added a direct `新增` action in the service sheet. Creating a service now produces a draft train service with a generated service code, a near-future departure time, a 90-minute default run, default water and stand reminders, and the current visual width/theme. The app immediately opens the configuration sheet so the user can rename and tune the service.

## Why

The previous flow required duplicating an existing service to create another preset. That worked technically, but it made service management feel less like a train timetable and more like editing copies. A direct creation action makes multi-service usage more natural.

## Verification

- Browser flow: expand train island -> open `班次` -> click `新增`.
- Result: configuration sheet opens with a new draft service selected.
- New draft observed: `D312 新班次号`, displayed as `D312次`.
- Fields visible: `班次名`, `运行备注`, `发车`, `抵达`, and `浮窗宽度 · 380px`.

## Screenshot

![New service configuration](assets/2026-06-08-v7-new-service.png)

## Follow-Up

- Add route groups so services can live inside lines such as `工作线路`.
- Rename reminder nodes and allow custom event nodes beyond water and stand.
- Introduce a train-board-inspired service detail view for expanded configuration.

