# Listing image screenshots (branch `image-sizing`)

Local servers and the local demo database only. Car photos: Cloudinary's public demo cloud (`res.cloudinary.com/demo`:
`sports_car.jpg`, `porsche.jpg`, `car.jpg`, `car_white.jpg`), set on cars 19 and 21 for the screenshots and restored
afterwards. Cars with the local test photos (127.0.0.1:8099) stand in for hotlinks.

| File | Shows |
|---|---|
| `home-hero.1280/390` | Hero: 16:9 crop on desktop, the separate 3:4 crop on phones |
| `car-cards.1280/390` | Cars list: 4:3 card crops; hotlinked photos cropped by the box; "No photo yet" placeholder |
| `gallery.1280/390` | Car page: 4:3 main photo, thumbnails in the same order |
| `lightbox.1280/390` | Zoom: the whole photo, never cropped (`c_limit`) |
| `compare.1280/390` | Compare: no photo / Cloudinary crop / hotlink side by side |
| `wishlist.1280/390` | Wishlist thumbnails (`thumb`) |
| `staff-preview.1280/390` | Staff vehicle form: card, gallery, thumbnail and phone-banner previews and the automatic alt text |
| `staff-upload-not-configured.1280/390` | Upload with no CLOUDINARY_* variables: the clear message, the form still usable |
| `staff-new-car-mileage.1280/390` | A Used car with 38,000 km switched to New: the mileage rule under the field |
