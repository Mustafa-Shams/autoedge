"""Listing photo pipeline (docs/IMAGE_PIPELINE.md): upload checks, metadata stripping, the folder rule, missing
configuration, rate limit, permissions, and the NEW-car mileage rule. Cloudinary is never called: the upload function
is replaced with a fake that records what would have been sent."""
import logging
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy.orm import sessionmaker

from app.api.deps import get_db
from app.core.config import settings
from app.core.security import create_access_token, hash_password
from app.db.session import engine
from app.main import app
from app.models.user import User
from app.models.vehicle import Vehicle
from app.services import vehicle_images

API = "/api/v1"
CLOUD = "autoedge-test"
SECRET = "cloudinary-secret-must-not-leak"
LISTING = f"https://res.cloudinary.com/{CLOUD}/image/upload/v1700000000/autoedge/vehicles/"
TRADE_IN = f"https://res.cloudinary.com/{CLOUD}/image/upload/v1700000000/autoedge/trade-ins/photo.jpg"


def photo(width=1600, height=1000, kind="JPEG", exif=None, mode="RGB"):
    out = BytesIO()
    image = Image.new(mode, (width, height), (180, 20, 30) if mode == "RGB" else None)
    options = {"exif": exif} if exif is not None else {}
    image.save(out, format=kind, **options)
    return out.getvalue()


def staff_headers(email):
    return {"Authorization": f"Bearer {create_access_token({'sub': email}, scope='staff')}"}


@pytest.fixture
def env(monkeypatch, clean_database):
    sessions = sessionmaker(bind=engine, autoflush=False)
    monkeypatch.setattr(settings, "CLOUDINARY_CLOUD_NAME", CLOUD)
    monkeypatch.setattr(settings, "CLOUDINARY_API_KEY", "test-api-key")
    monkeypatch.setattr(settings, "CLOUDINARY_API_SECRET", SECRET)
    monkeypatch.setattr(vehicle_images, "_recent", vehicle_images.defaultdict(vehicle_images.deque))
    sent = []

    async def fake_upload(image):
        sent.append(image)
        return {"secure_url": f"{LISTING}clean{len(sent)}.{image.extension}"}

    monkeypatch.setattr(vehicle_images, "upload_to_cloudinary", fake_upload)

    def use_test_db():
        with sessions() as db:
            yield db

    app.dependency_overrides[get_db] = use_test_db
    with sessions.begin() as db:
        for email, role, access in (("manager@autoedge.com", "manager", {}),
                                    ("viewer@autoedge.com", "sales_executive", {"vehicles": "view"}),
                                    ("tech@autoedge.com", "technician", {})):
            db.add(User(email=email, full_name=role.title(), role=role, password_hash=hash_password("LocalPass91"),
                        module_access=access))
    try:
        yield TestClient(app), sessions, sent
    finally:
        app.dependency_overrides.pop(get_db)


def upload(client, data, name="car.jpg", content_type="image/jpeg", who="manager@autoedge.com"):
    return client.post(f"{API}/vehicles/images/upload", headers=staff_headers(who),
                       files={"file": (name, data, content_type)})


def add_vehicle(sessions, **fields):
    with sessions.begin() as db:
        vehicle = Vehicle(make="Toyota", model="C-HR", year=2018, price=20000, condition_type="Used", mileage_km=40000,
                          stock_quantity=1, is_published=True, status="Available", **fields)
        db.add(vehicle)
        db.flush()
        return vehicle.vehicle_id


# ── Upload checks ────────────────────────────────────────────────────

def test_good_photo_is_cleaned_and_uploaded(env):
    client, _, sent = env
    response = upload(client, photo(1920, 1080))
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["url"].startswith(LISTING) and body["width"] == 1920 and body["height"] == 1080
    assert body["warning"] is None and len(sent) == 1 and sent[0].content_type == "image/jpeg"


@pytest.mark.parametrize("kind,content_type", [("PNG", "image/png"), ("WEBP", "image/webp")])
def test_png_and_webp_are_accepted(env, kind, content_type):
    client, _, sent = env
    response = upload(client, photo(1600, 1000, kind), name="car.bin", content_type="application/octet-stream")
    assert response.status_code == 200, response.text
    assert sent[0].content_type == content_type  # decided by the content, not the name or the browser's type


def test_rotated_phone_photo_is_turned_upright_and_metadata_removed(env):
    client, _, sent = env
    exif = Image.Exif()
    exif[0x0112] = 6  # Orientation: rotate 90 degrees (phone held sideways)
    exif[0x010F] = "PhoneMaker"
    exif[0x8825] = {2: (24.0, 52.0, 0.0), 1: "N"}  # GPS block
    stored_portrait = photo(1500, 2000, exif=exif.tobytes())
    with Image.open(BytesIO(stored_portrait)) as raw:
        assert raw.size == (1500, 2000) and raw.getexif().get(0x0112) == 6
    response = upload(client, stored_portrait)
    assert response.status_code == 200, response.text
    assert (response.json()["width"], response.json()["height"]) == (2000, 1500)
    with Image.open(BytesIO(sent[0].content)) as clean:
        assert clean.size == (2000, 1500)
        assert len(clean.getexif()) == 0 and "exif" not in clean.info


def test_soft_warning_between_1280_and_1599_pixels(env):
    client, _, _ = env
    response = upload(client, photo(1376, 768))  # the owner's generated images
    assert response.status_code == 200, response.text
    assert "1376 pixels wide" in response.json()["warning"] and "1600" in response.json()["warning"]


@pytest.mark.parametrize("data,status,words", [
    (b"GIF89a" + b"\x00" * 64, 415, "JPEG, PNG or WebP"),
    (b'<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"></svg>', 415, "SVG"),
    (b"  <svg viewBox='0 0 10 10'><script>alert(1)</script></svg>", 415, "SVG"),
    (b"%PDF-1.4 not a photo", 415, "not a photo"),
    (b"", 422, "empty"),
])
def test_wrong_types_are_refused_whatever_the_name(env, data, status, words):
    client, _, sent = env
    response = upload(client, data, name="car.jpg", content_type="image/jpeg")
    assert response.status_code == status and words in response.json()["detail"] and sent == []


def test_gif_image_is_refused(env):
    client, _, _ = env
    response = upload(client, photo(1600, 1000, "GIF", mode="P"), name="car.png", content_type="image/png")
    assert response.status_code == 415 and "JPEG, PNG or WebP" in response.json()["detail"]


@pytest.mark.parametrize("size,words", [((1200, 800), "at least 1280"), ((1600, 1600), "almost square"),
                                        ((1000, 1600), "portrait"), ((3000, 1000), "very wide")])
def test_small_or_badly_shaped_photos_are_refused(env, size, words):
    client, _, sent = env
    response = upload(client, photo(*size))
    assert response.status_code == 422 and words in response.json()["detail"] and sent == []


def test_corrupt_photo_is_refused(env):
    client, _, _ = env
    data = photo(1600, 1000)
    response = upload(client, data[: len(data) // 2])
    assert response.status_code == 422 and "damaged" in response.json()["detail"]


def test_oversized_file_is_refused(env):
    client, _, _ = env
    response = upload(client, photo(1600, 1000) + b"\x00" * (vehicle_images.MAX_BYTES + 1))
    assert response.status_code == 413 and "10 MB" in response.json()["detail"]


def test_too_many_pixels_is_refused_before_decoding():
    big = BytesIO()
    Image.new("L", (6000, 4500)).save(big, format="PNG")  # 27 MP, tiny file
    with pytest.raises(vehicle_images.ImageRejected, match="25 megapixels"):
        vehicle_images.process_image(big.getvalue())


def test_missing_configuration_is_a_clear_503(env, monkeypatch):
    client, sessions, _ = env
    monkeypatch.setattr(settings, "CLOUDINARY_API_SECRET", "")
    response = upload(client, photo())
    assert response.status_code == 503 and response.json()["detail"] == "Image upload is not configured"
    # The rest of the vehicle form keeps working: unchanged photos and other fields save.
    vid = add_vehicle(sessions, main_image_url="https://images.unsplash.com/photo-1?w=1080")
    manager = staff_headers("manager@autoedge.com")
    assert client.put(f"{API}/vehicles/{vid}", headers=manager, json={"price": 21000}).status_code == 200
    kept = client.put(f"{API}/vehicles/{vid}/images/bulk", headers=manager,
                      json={"main_image_url": "https://images.unsplash.com/photo-1?w=1080", "images": []})
    assert kept.status_code == 200, kept.text
    new = client.put(f"{API}/vehicles/{vid}/images/bulk", headers=manager,
                     json={"main_image_url": LISTING + "new.jpg", "images": []})
    assert new.status_code == 503 and "Image upload is not configured" in new.json()["detail"]


def test_only_staff_with_vehicle_write_access_can_upload(env):
    client, _, sent = env
    assert client.post(f"{API}/vehicles/images/upload", files={"file": ("a.jpg", photo(), "image/jpeg")}).status_code == 401
    assert upload(client, photo(), who="viewer@autoedge.com").status_code == 403
    assert upload(client, photo(), who="tech@autoedge.com").status_code == 403
    assert sent == []


def test_uploads_are_rate_limited_per_user(env, monkeypatch):
    client, _, _ = env
    monkeypatch.setattr(vehicle_images, "UPLOADS_PER_WINDOW", 2)
    assert upload(client, photo()).status_code == 200
    assert upload(client, photo()).status_code == 200
    third = upload(client, photo())
    assert third.status_code == 429 and "Wait a few minutes" in third.json()["detail"]


def test_upload_log_never_contains_the_secret(env, caplog):
    client, _, _ = env
    with caplog.at_level(logging.INFO):
        upload(client, photo())
        upload(client, b"not an image")
    assert "Listing photo uploaded by user" in caplog.text and SECRET not in caplog.text


def test_signature_uses_the_secret_but_never_sends_it(monkeypatch):
    import asyncio
    import httpx
    monkeypatch.setattr(settings, "CLOUDINARY_CLOUD_NAME", CLOUD)
    monkeypatch.setattr(settings, "CLOUDINARY_API_KEY", "test-api-key")
    monkeypatch.setattr(settings, "CLOUDINARY_API_SECRET", SECRET)
    seen = []

    def handler(request):
        seen.append(request)
        return httpx.Response(400, json={"error": {"message": f"bad signature for {SECRET}"}})

    real_client = httpx.AsyncClient
    monkeypatch.setattr(vehicle_images.httpx, "AsyncClient",
                        lambda **kw: real_client(transport=httpx.MockTransport(handler), **kw))
    clean = vehicle_images.process_image(photo())
    with pytest.raises(vehicle_images.ImageRejected) as error:
        asyncio.run(vehicle_images.upload_to_cloudinary(clean))
    assert error.value.status_code == 502 and SECRET not in error.value.message
    body = seen[0].content
    assert str(seen[0].url) == f"https://api.cloudinary.com/v1_1/{CLOUD}/image/upload"
    assert b"autoedge/vehicles" in body and b"signature" in body and SECRET.encode() not in body


# ── Folder rule for NEW or CHANGED URLs ──────────────────────────────

def test_new_urls_must_be_our_listing_uploads_and_saved_ones_stay(env):
    client, sessions, _ = env
    old = "https://www.pakwheels.com/photos/old-car.jpg"
    vid = add_vehicle(sessions, main_image_url=old)
    manager = staff_headers("manager@autoedge.com")
    bulk = f"{API}/vehicles/{vid}/images/bulk"
    # Unchanged hotlink stays valid, even when it moves from main to the gallery.
    kept = client.put(bulk, headers=manager, json={"main_image_url": LISTING + "a.jpg",
                                                   "images": [{"image_url": old, "sort_order": 1}]})
    assert kept.status_code == 200, kept.text
    for bad in ("https://www.pakwheels.com/photos/new-car.jpg", TRADE_IN,
                f"https://res.cloudinary.com/someone-else/image/upload/v1/autoedge/vehicles/x.jpg",
                LISTING.replace("/v1700000000", "/c_fill,w_100") + "x.jpg", LISTING + "x.svg", LISTING + "x.jpg?x=1"):
        response = client.put(bulk, headers=manager, json={"main_image_url": LISTING + "a.jpg",
                                                           "images": [{"image_url": bad, "sort_order": 1}]})
        assert response.status_code == 422 and "Upload photo" in response.json()["detail"], bad
    single = client.post(f"{API}/vehicles/{vid}/images", headers=manager, json={"image_url": TRADE_IN})
    assert single.status_code == 422
    changed = client.put(f"{API}/vehicles/{vid}", headers=manager, json={"main_image_url": TRADE_IN})
    assert changed.status_code == 422
    created = client.post(f"{API}/vehicles/", headers=manager, json={
        "make": "Kia", "model": "Sportage", "year": 2024, "price": 30000, "main_image_url": old})
    assert created.status_code == 422


# ── NEW car mileage ──────────────────────────────────────────────────

def test_new_car_must_have_under_100_km(env):
    client, sessions, _ = env
    manager = staff_headers("manager@autoedge.com")
    base = {"make": "Kia", "model": "Sportage", "year": 2025, "price": 30000, "condition_type": "New"}
    refused = client.post(f"{API}/vehicles/", headers=manager, json={**base, "mileage_km": 90000})
    assert refused.status_code == 422 and "under 100 km" in refused.text
    assert client.post(f"{API}/vehicles/", headers=manager, json={**base, "mileage_km": 99}).status_code == 201
    used = client.post(f"{API}/vehicles/", headers=manager, json={**base, "condition_type": "Used", "mileage_km": 90000})
    assert used.status_code == 201
    vid = used.json()["vehicle_id"]
    # Changing only the condition to New while the saved mileage is 90,000 km is refused ...
    only_condition = client.put(f"{API}/vehicles/{vid}", headers=manager, json={"condition_type": "New"})
    assert only_condition.status_code == 422 and "under 100 km" in only_condition.json()["detail"]
    # ... and so is raising only the mileage of a saved New car.
    new_vid = client.post(f"{API}/vehicles/", headers=manager, json={**base, "mileage_km": 5}).json()["vehicle_id"]
    only_mileage = client.put(f"{API}/vehicles/{new_vid}", headers=manager, json={"mileage_km": 150})
    assert only_mileage.status_code == 422
    both = client.put(f"{API}/vehicles/{vid}", headers=manager, json={"condition_type": "New", "mileage_km": 12})
    assert both.status_code == 200 and both.json()["mileage_km"] == 12
