# Bank statement screenshots (branch `bank-statement-tests`)

`before/` = main (97d8e09), `after/` = this branch; widths 1280 and 390. Local API on a throwaway, migrated copy of
the local demo database (demo2, with five demo top-ups added so the statement has two pages; dropped afterwards).

| File | Before | After |
|---|---|---|
| `statement` | Old classes (`bg-bg-card`, `text-text-*`, `text-status-*`, legacy select and buttons) | New kit and tokens: serif "Statement" title with the count, kit Select ("Show"), table from 1280px (Money out / Money in / Balance), cards below 1280px, signed amounts with "Money in/out" for screen readers |
| `statement-page2` (after) | Previous / Next text buttons | Kit Pagination (numbered pages, 44px targets) and "Page 2 of 2 · 18 transactions" |
| `statement-credits` (after) | — | Filter "Money in (credits)" |
| `statement-error` (after) | A failed load kept the old rows silently | "We could not load your statement. Check your connection and try again." with Retry (the request was failed in the browser only) |
