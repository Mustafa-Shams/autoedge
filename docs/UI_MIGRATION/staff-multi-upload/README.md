# Staff multi-upload (branch `staff-multi-upload`)

These screenshots show the staff vehicle form's **Upload photos** button with several files picked at once. Each set
was taken at 1280 and at 390 wide, light theme.

## How they were taken

- Headless Chrome against a local preview build of the staff portal.
- The data came from a throwaway copy of the local demo database (`autoedge_mu_demo`, migrated to head, dropped
  afterwards). Vehicle 2 was given 1 main photo and 2 more so the edit case has existing photos.
- There is no Cloudinary locally, so a small local stand-in answered `POST /api/v1/vehicles/images/upload` and passed
  every other request to the real local API. Its replies use the server's own messages:
  - a file named `*narrow*` gets the 422 width message;
  - `*flaky*` gets a 502 on the first try and succeeds on Retry;
  - `*_d4*` takes 4 seconds;
  - other files take 1.2 seconds.
- `05-logo.gif` is refused by the browser's own check before anything is sent.
- `checks.json` records, for each screenshot:
  - the button label;
  - whether Upload and Update were disabled;
  - the text of each file row;
  - the live-region text;
  - the message;
  - the main photo URL;
  - the photo count;
  - whether the page scrolled sideways (it never did).

## Screenshots

| File | Shows |
|---|---|
| `01-new-empty` | New vehicle: the "Upload photos" button (same accent button as before) and the updated help text. |
| `02-uploading` | Five files picked. 2 are sent at a time. The rows show Done, Uploading…, Failed with the reason, and Waiting. The button reads "Checking and uploading…" and is disabled. Live region: "Uploading photos: 1 of 5 done, 2 failed." |
| `03-buttons-locked` | During the same upload, Update/Add is disabled at the bottom of the form. |
| `04-result-mixed` | Round finished. 2 uploaded (the first became the main photo), 3 failed, each with its reason. Retry appears where the server refused; the GIF refused by the browser has no Retry. Warning: "2 photos uploaded … 3 photos could not be uploaded; the reason is next to each one in the list above." |
| `05-retry-done` | Retry on `04-interior-flaky.jpg` succeeded, and the photo was added after the others. |
| `06-limit-skipped` | 11 files on an empty listing. The first 9 fill 1 main + 8 more, and the message says "2 photos skipped: a listing holds 9 photos (1 main and 8 more), so only the first ones that fit were uploaded." The Upload button is disabled because every place is used. |
| `07-edit-appended` | Editing a listing that already had 3 photos. The 3 new photos come after them, in the order picked (5 of 8). |
| `08-save-error-in-view` | Update pressed from the top of the page. The save error at the bottom scrolled into view and took focus (blue focus ring). Locally the error is "Image upload is not configured…" because there is no Cloudinary. |

`checks.json` does not hold the position or focus of the `08` save error: the general record overwrote that entry.
They were checked on the screenshots: the error box is fully in view and has the focus ring, at both widths.
