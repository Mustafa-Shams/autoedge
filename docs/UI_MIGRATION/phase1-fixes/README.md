# Phase-1 fixes screenshots (branch `phase1-fixes`)

`before/` = main (8d442c9) staff portal, `after/` = this branch; widths 1280 and 390. Local API on a throwaway copy of
the local demo database (dropped afterwards); email delivery off. The demo rows were retried on that copy so they show
the new reason. The after 390 Email log is a full-page shot so the first rows are visible.

| File | Before | After |
|---|---|---|
| `email-log` | Status badge only ("Skipped") | Badge plus the reason under it: "Demo address, not sent" (or "Email provider not configured") |
| `email-log-row` | Dialog with the reason and a Retry button | Same reason; no Retry for a demo address (it would only be skipped again) |
| `test-drive-edit` | Date only | Date and "Time (Karachi time)" (9:00 AM to 5:00 PM), hint "Changing the time notifies the customer." |

Customer-facing time text (no layout change): "Your test drive of the 2018 Ferrari 488 GTB is now on Dec 5, 2026 at
2:00 PM (Karachi time)." (checked end to end on the throwaway copy).
