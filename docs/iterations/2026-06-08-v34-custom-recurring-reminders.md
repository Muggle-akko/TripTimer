# V34 Custom Recurring Reminders

## Summary

V34 makes reminders extensible. Water and stand remain the default recommended rows, and users can now add extra recurring reminders with their own labels and intervals.

## Product Changes

- Added an `添加自定义提醒` control in the hidden configuration sheet.
- Added removable custom reminder rows that share the same compact controls as water/stand reminders.
- Custom reminders can be enabled, renamed, and assigned their own interval.
- The default water/stand rows are still non-removable recommendations.
- Custom reminder timeline ticks and next-reminder labels use a distinct `custom` visual style.

## Engineering Changes

- Extended `ReminderKind` with `custom`.
- Added optional reminder ids and `reminderRuleId` so multiple custom reminders do not collide.
- Updated notification de-duplication to use reminder ids.
- Updated local storage migration and backup import sanitization for custom reminders.
- Added time-engine smoke assertions for custom reminder events and next-reminder state.

## Verification

- Passed: `npm run test:time`
- Passed: `npm run test:weather`
- Passed: `npm run build`
- Browser smoke at `http://127.0.0.1:5177/`:
  - Opened the configuration sheet.
  - Added a custom reminder row.
  - Confirmed the row appears with a delete action and no horizontal overflow.
  - Removed the added row and confirmed the custom row count returns to zero.
  - Closed the sheet and confirmed no browser console errors or warnings.

## Screenshots

No screenshot is attached. The in-app browser screenshot path has been timing out, so this UI pass was verified through DOM/layout checks.

## Follow-Up Candidates

- Allow users to reorder reminders if they create several custom rules.
- Consider small preset chips for common custom reminders such as eye rest, breathing, or review.
