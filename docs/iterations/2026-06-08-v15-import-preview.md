# Iteration Report: V15 Import Preview

Date: 2026-06-08
Commit message: `feat: preview configuration imports`

## Summary

Changed configuration import from immediate replacement to a two-step preview flow. Tapping `导入` now opens an inline backup panel inside the train-service sheet. Users choose a JSON file, the app reads and validates it, then shows how many lines and services will be imported before the user confirms.

Canceling the panel clears the pending backup and leaves the current timetable untouched.

## Why

Backup import can replace every route and service. A preview step makes that destructive action feel calm and reversible, especially now that the app supports multiple lines, custom checkpoints, and long-running overnight use.

## Verification

- Ran `npm run build`.
- Browser flow: reload app -> open `班次` -> tap `导入`.
- Confirmed the service sheet shows `导入配置`, `选择 JSON 备份文件`, `取消`, and `选择文件`.
- Confirmed the hidden file input is not exposed as a second visible `Choose File` control.
- Visual QA: the backup panel stays inside the mobile sheet and preserves the compact train-island main surface.

## Screenshot

![Import preview panel](assets/2026-06-08-v15-import-preview.png)

## Follow-Up

- Add a small sample-backup parser check or browser file-input test.
- Include future weather, ambience, and sound settings in exported backups.
- Consider a diff-style preview after users begin storing many custom services.
