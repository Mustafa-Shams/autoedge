# Car photo boxes: 4:3 → 16:9 (branch `image-ratio`)

`before/` = the 4:3 boxes (branch `image-sizing`, commit 1b0ec72), `after/` = 16:9. Local servers and the local demo
database only; restored afterwards.

Test photos: car 19 uses Cloudinary's public demo `sports_car.jpg` (a real 1920×975 photo, cropped by the CDN presets),
car 21 uses an exact **1664×936 (16:9)** copy of it served locally as a hotlink (cropped by the box only), like the
owner's own photos.

| File | Before (4:3) | After (16:9) |
|---|---|---|
| `gallery-16x9-photo.*` | The 16:9 photo loses about 25% of its width: the car's nose and tail are cut | The whole car shows, nothing cut |
| `gallery-cloudinary-photo.*` | CDN crop to 4:3 cuts the car | CDN crop to 16:9 trims only the margins; thumbnails 16:9 |
| `cars-list.*` | 4:3 cards | 16:9 cards (shorter photo, same text area; badges, wishlist/compare buttons and "No photo yet" still fit) |
| `compare.*` | 4:3 | 16:9 |
| `wishlist.*` | 4:3 chip | 16:9 chip; same width on phones so the text column is unchanged, wider (160px) from 640px |
| `staff-preview.*` | 4:3 card/gallery/thumbnail previews | 16:9 previews (the 3:4 phone banner stays) and the new upload hint |
| `home-hero-unchanged.*` (after only) | — | Hero still 16:9 on desktop and 3:4 on phones |

Phones (390px): the gallery main photo is 358×201 at 16:9. It reads well (whole car, arrows and counter fit), so it
stays 16:9; 3:2 is not recommended because it would cut the sides of 16:9 photos again.
