# VIN rules: screenshots (branch `vin-rules`)

Taken in headless Chrome at 1280 and 390 px, light theme. Servers ran locally against a throwaway copy of the demo
database migrated to `0019_vin_rules`; the copy was dropped afterwards. For the duplicate and review states, listing #2
and trade-in request #2 were given the VIN `JTDKN3DU0A0123456` in that copy. `checks.json` holds what the browser
measured for each shot: the field value, the counter, `aria-invalid`, the visible text near the field, the field width,
and whether the page scrolls sideways (it never does).

These are new fields, so there are no "before" shots. Before this branch, the listing and garage VINs were plain text
boxes with no rule, and the trade-in request had no VIN.

| File | What it shows |
|---|---|
| `staff-vehicle-form.{1280,390}` | Staff vehicle form: the kit VIN field (optional) while typing `1hg-bh41 jxmn1`, shown as `1HGBH41JXMN1` with the counter at 12/17. |
| `staff-vehicle-form-error.{1280,390}` | Error state after leaving the field with a VIN that contains I: "VIN must be 17 characters: letters and numbers only (no I, O or Q)." |
| `staff-vehicle-form-duplicate.{1280,390}` | Duplicate state after saving with another listing's VIN typed in lower case: the server's 409 message, shown at the field: "This VIN is already in our system (listing #2). Check the VIN, or update the existing record." |
| `staff-trade-in-review.{1280,390}` | Staff trade-in detail: the customer's VIN and the warning "Check this VIN" (the request was saved, not blocked). |
| `store-trade-in-form.{1280,390}` | Storefront trade-in request: the required VIN field with its hint (registration book, or the corner of the dashboard), counter 12/17. |
| `store-trade-in-error.{1280,390}` | Same field, error state (a Q at the end). |
| `store-garage-vin.{1280,390}` | Garage "Add vehicle": the optional VIN field, complete (17/17 in the success colour). |
