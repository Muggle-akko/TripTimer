# V35 Reminder Templates

## Summary

V35 makes custom reminder setup faster by adding small templates for common focus-session reminders. The templates live in the hidden configuration sheet, keeping the main train island clean.

## Product Changes

- Added quick custom reminder template buttons:
  - `护眼 · 20m`
  - `呼吸 · 30m`
  - `复盘 · 60m`
- Template buttons create normal custom reminder rows.
- Inserted reminder rows can still be renamed, disabled, retimed, or deleted.
- The generic `添加自定义提醒` button remains available for fully manual setup.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run test:weather`
- Passed: `npm run build`
- Browser smoke at `http://127.0.0.1:5177/`:
  - Opened the configuration sheet.
  - Confirmed the three template buttons render.
  - Clicked `护眼 · 20m`.
  - Confirmed a custom row is added with label `护眼` and interval `20`.
  - Removed the added row and confirmed the custom row count returns to zero.
  - Confirmed no horizontal overflow and no browser console errors or warnings.

## Screenshots

No screenshot is attached. The in-app browser screenshot path has been timing out, so this UI pass was verified through DOM/layout checks.

## Follow-Up Candidates

- Add user-editable template presets if recurring reminder patterns become personal.
- Consider reminder reorder controls once users commonly keep several custom rows.
