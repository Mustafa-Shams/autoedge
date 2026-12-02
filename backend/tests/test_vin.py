"""VIN rules (docs/VIN_RULES.md): one rule on every entry route, the same cases as both frontends, and migration 0019.

Runs on the disposable local PostgreSQL from TEST_DATABASE_URL, like the rest of the suite.
"""
import json
from pathlib import Path

import pytest
from pydantic import BaseModel, ValidationError
from sqlalchemy import text

from app.core.time import utcnow
from app.core.vin import VIN_MESSAGE, OptionalVin, Vin, is_valid_vin, normalise_vin, validate_vin
from app.models.customer_vehicle import CustomerVehicle
from app.models.deal import InventoryUnit
from app.models.user import User
from app.services.vin_service import DUPLICATE_MESSAGE, LEGACY_MESSAGE
from tests.test_deal_migration import local_pg  # noqa: F401  (fixture)
from tests.test_staff_portal import API, add_vehicle, setup, signup  # noqa: F401  (setup is a fixture)

CASES = json.loads((Path(__file__).resolve().parents[2] / "packages" / "ui-kit" / "vin-cases.json")
                   .read_text(encoding="utf-8"))["cases"]
GOOD = "1HGBH41JXMN109186"
OTHER = "WVWZZZ1JZXW000001"
PHOTOS = [f"https://example.com/trade-{i}.jpg" for i in range(3)]


# ── The rule itself, case for case the same as packages/ui-kit/utils/vin.js ──

@pytest.mark.parametrize("case", CASES, ids=[c["why"] for c in CASES])
def test_same_cases_as_both_frontends(case):
    assert normalise_vin(case["raw"]) == case["normalised"]
    assert is_valid_vin(case["raw"]) is case["valid"]
    if case["valid"]:
        assert validate_vin(case["raw"]) == case["normalised"]
    else:
        with pytest.raises(ValueError, match=r"VIN must be 17 characters"):
            validate_vin(case["raw"])


def test_message_and_schema_types():
    assert VIN_MESSAGE == "VIN must be 17 characters: letters and numbers only (no I, O or Q)."

    class Required(BaseModel):
        vin: Vin

    class Optional_(BaseModel):
        vin: OptionalVin = None

    assert Required(vin=" 1hg-bh41 jxmn109186 ").vin == GOOD
    for bad in ["", "   ", None, "1HGBH41QXMN109186"]:
        with pytest.raises(ValidationError) as info:
            Required(vin=bad)
        assert VIN_MESSAGE in str(info.value)
    assert Optional_().vin is None and Optional_(vin="").vin is None and Optional_(vin=" - ").vin is None
    assert Optional_(vin="1hgbh41jxmn109186").vin == GOOD
    with pytest.raises(ValidationError):
        Optional_(vin="1HGBH41JXMN10918")


# ── Staff listings: format, normalisation, duplicates (409) ──

def listing(client, manager, vin, **extra):
    body = {"make": "Toyota", "model": "Corolla", "year": 2022, "price": "9000", **extra}
    if vin is not ...:
        body["vin_number"] = vin
    return client.post(f"{API}/vehicles/", headers=manager, json=body)


@pytest.mark.parametrize("case", CASES, ids=[c["why"] for c in CASES])
def test_listing_create_follows_the_rule(setup, case):
    client, _, manager = setup
    response = listing(client, manager, case["raw"])
    if case["valid"]:
        assert response.status_code == 201, response.text
        assert response.json()["vin_number"] == case["normalised"]
    elif case["normalised"] == "":  # optional on a listing: blank is saved as no VIN
        assert response.status_code == 201, response.text
        assert response.json()["vin_number"] is None
    else:
        assert response.status_code == 422
        assert VIN_MESSAGE in response.text


def test_listing_duplicates_are_refused_whatever_the_case_or_spacing(setup):
    client, sessions, manager = setup
    first = listing(client, manager, GOOD).json()["vehicle_id"]
    for variant in ["1hgbh41jxmn109186", "1HG-BH41-JXMN-109186", " 1HG BH41 JXMN 109186 "]:
        response = listing(client, manager, variant)
        assert response.status_code == 409
        assert response.json()["detail"] == DUPLICATE_MESSAGE.format(where=f"listing #{first}")
    second = listing(client, manager, ...).json()["vehicle_id"]
    response = client.put(f"{API}/vehicles/{second}", headers=manager, json={"vin_number": GOOD.lower()})
    assert response.status_code == 409 and f"listing #{first}" in response.json()["detail"]
    # Saving a listing with its own VIN is not a duplicate.
    same = client.put(f"{API}/vehicles/{first}", headers=manager, json={"vin_number": GOOD, "price": "9100"})
    assert same.status_code == 200, same.text
    # A VIN on a stock unit of another listing counts as in our system too.
    with sessions.begin() as db:
        manager_id = db.query(User).filter_by(role="manager").one().user_id
        unit = InventoryUnit(vehicle_id=second, vin=OTHER, verified_at=utcnow(), verified_by=manager_id)
        db.add(unit)
        db.flush()
        unit_id = unit.unit_id
    response = listing(client, manager, OTHER.lower())
    assert response.status_code == 409 and f"stock unit #{unit_id}" in response.json()["detail"]
    # ...but not for its own listing.
    assert client.put(f"{API}/vehicles/{second}", headers=manager, json={"vin_number": OTHER}).status_code == 200


def legacy_vin(sessions, table, key, row_id, value):
    """Store a VIN that predates the rule. The NOT VALID check skips old rows, so the test re-creates one."""
    check = {"vehicles": "ck_vehicles_vin", "customer_vehicles": "ck_customer_vehicles_vin"}[table]
    column = "vin_number"
    with sessions.begin() as db:
        db.execute(text(f"ALTER TABLE {table} DROP CONSTRAINT {check}"))
        db.execute(text(f"UPDATE {table} SET {column} = :v WHERE {key} = :id"), {"v": value, "id": row_id})
        db.execute(text(f"ALTER TABLE {table} ADD CONSTRAINT {check} CHECK ({column} IS NULL OR {column} = '' "
                        f"OR {column} ~ '^[A-HJ-NPR-Z0-9]{{17}}$') NOT VALID"))


def test_old_invalid_listing_vin_must_be_fixed_on_the_next_edit(setup):
    client, sessions, manager = setup
    with sessions.begin() as db:
        vid = add_vehicle(db)
    legacy_vin(sessions, "vehicles", "vehicle_id", vid, "OLD-123")
    response = client.put(f"{API}/vehicles/{vid}", headers=manager, json={"price": "9500"})
    assert response.status_code == 422 and response.json()["detail"] == LEGACY_MESSAGE
    with sessions() as db:  # nothing was rewritten
        assert db.execute(text("SELECT vin_number FROM vehicles WHERE vehicle_id=:i"), {"i": vid}).scalar() == "OLD-123"
    fixed = client.put(f"{API}/vehicles/{vid}", headers=manager, json={"price": "9500", "vin_number": "1hgbh41jxmn109186"})
    assert fixed.status_code == 200, fixed.text
    assert fixed.json()["vin_number"] == GOOD
    # The database refuses an invalid VIN written around the app.
    with pytest.raises(Exception, match="ck_vehicles_vin"):
        with sessions.begin() as db:
            db.execute(text("UPDATE vehicles SET vin_number='BAD' WHERE vehicle_id=:i"), {"i": vid})


# ── Customer garage: optional, same format rule ──

def test_garage_vin_is_optional_and_follows_the_rule(setup):
    client, sessions, _ = setup
    customer_id, buyer = signup(client)
    car = {"make": "Honda", "model": "City", "year": 2018}
    assert client.post(f"{API}/store/garage", headers=buyer, json=car).json()["vin_number"] is None
    assert client.post(f"{API}/store/garage", headers=buyer, json={**car, "vin_number": " "}).json()["vin_number"] is None
    bad = client.post(f"{API}/store/garage", headers=buyer, json={**car, "vin_number": "1HGBH41OXMN109186"})
    assert bad.status_code == 422 and VIN_MESSAGE in bad.text
    saved = client.post(f"{API}/store/garage", headers=buyer, json={**car, "vin_number": "1hg-bh41-jxmn-109186"})
    assert saved.status_code == 201 and saved.json()["vin_number"] == GOOD
    # A garage car is the customer's own record: the same VIN as our stock is not refused.
    with sessions.begin() as db:
        add_vehicle(db, vin=OTHER)
    assert client.post(f"{API}/store/garage", headers=buyer, json={**car, "vin_number": OTHER}).status_code == 201
    # An old invalid garage VIN must be corrected in the next edit.
    cv_id = saved.json()["cv_id"]
    legacy_vin(sessions, "customer_vehicles", "cv_id", cv_id, "12345")
    stale = client.put(f"{API}/store/garage/{cv_id}", headers=buyer, json={"color": "Grey"})
    assert stale.status_code == 422 and stale.json()["detail"] == LEGACY_MESSAGE
    cleared = client.put(f"{API}/store/garage/{cv_id}", headers=buyer, json={"color": "Grey", "vin_number": ""})
    assert cleared.status_code == 200 and cleared.json()["vin_number"] is None
    with sessions() as db:
        assert db.get(CustomerVehicle, cv_id).customer_id == customer_id


# ── Customer trade-in request: required; a VIN already in our system is saved and flagged, never blocked ──

def trade_in(client, buyer, **extra):
    body = {"make": "Toyota", "model": "Vitz", "year": 2013, "mileage_km": 85000, "condition_rating": "Good",
            "image_urls": PHOTOS, **extra}
    return client.post(f"{API}/store/trade-ins", headers=buyer, json=body)


def test_trade_in_request_needs_a_valid_vin_and_flags_one_already_in_our_system(setup):
    client, sessions, manager = setup
    _, buyer = signup(client)
    missing = trade_in(client, buyer)
    assert missing.status_code == 422 and VIN_MESSAGE in missing.text
    for bad in ["", "1HGBH41JXMN10918", "1HGBH41JXMN1091867", "1HGBH41IXMN109186"]:
        response = trade_in(client, buyer, vin=bad)
        assert response.status_code == 422 and VIN_MESSAGE in response.text, bad
    with sessions.begin() as db:
        listed = add_vehicle(db, vin=GOOD)

    flagged = trade_in(client, buyer, vin="1hgb-h41j xmn109186")
    assert flagged.status_code == 201, flagged.text  # not blocked
    flagged_id = flagged.json()["trade_in_id"]
    assert flagged.json()["vin"] == GOOD
    detail = client.get(f"{API}/trade-ins/{flagged_id}", headers=manager).json()
    assert detail["vin"] == GOOD
    assert detail["vin_review"] == (f"This VIN is already in our system (listing #{listed}). "
                                    "Check it with the customer before you make an offer.")

    clean = trade_in(client, buyer, vin=OTHER).json()["trade_in_id"]
    assert client.get(f"{API}/trade-ins/{clean}", headers=manager).json()["vin_review"] is None
    staff_list = client.get(f"{API}/trade-ins", headers=manager).json()
    rows = staff_list["items"] if isinstance(staff_list, dict) else staff_list
    assert {r["vin"] for r in rows} >= {GOOD, OTHER}
    own = client.get(f"{API}/store/trade-ins/{clean}", headers=buyer).json()
    assert own["vin"] == OTHER

    # Never on public pages, and never for another customer.
    _, stranger = signup(client, "stranger@example.com")
    assert client.get(f"{API}/store/trade-ins/{clean}", headers=stranger).status_code == 404
    for path in ["/public/vehicles", "/public/vehicles/featured", f"/public/vehicles/{listed}"]:
        body = client.get(f"{API}{path}").text
        assert OTHER not in body


def test_handover_and_intake_use_the_shared_rule():
    from app.api.routes.sales import HandoverRequest
    from app.services.trade_acquisition import Intake
    assert HandoverRequest(vin=" jtdkn3du-0a0123456 ").vin == "JTDKN3DU0A0123456"
    for model, extra in [(HandoverRequest, {}), (Intake, {"action": "intake", "version": 1})]:
        for body in [extra, {**extra, "vin": "1HGBH41QXMN109186"}, {**extra, "vin": "LISTING-ONLY"}]:
            with pytest.raises(ValidationError) as info:
                model(**body)
            assert VIN_MESSAGE in str(info.value)


# ── Migration 0019: stops only on duplicates within one table; additive and reversible ──

def test_migration_guard_within_table_only_then_round_trip(local_pg):  # noqa: F811
    db, migrate = local_pg
    migrate("upgrade", "0018_customer_cards")
    with db.begin() as conn:
        conn.exec_driver_sql("""
            INSERT INTO customers(full_name,phone) VALUES ('Customer','123456789');
            INSERT INTO vehicles(make,model,year,price,stock_quantity,vin_number)
            VALUES ('Test','A',2024,10000,1,'1HGBH41JXMN109186'), ('Test','B',2024,10000,1,'1hgb-h41jxmn109186');
        """)
    stopped = migrate("upgrade", "0019_vin_rules", check=False)
    assert stopped.returncode and "VIN rules migration stopped, nothing was changed" in stopped.stderr
    with db.begin() as conn:
        assert conn.scalar(text("SELECT version_num FROM alembic_version")) == "0018_customer_cards"
        conn.exec_driver_sql("""
            UPDATE vehicles SET vin_number=NULL WHERE model='B';
            -- expected across tables: the sold car's VIN and the buyer's garage car
            INSERT INTO customer_vehicles(customer_id,make,model,year,vin_number,created_at)
            VALUES (1,'Test','A',2024,'1HGBH41JXMN109186',now()), (1,'Old','Car',2001,'OLD 12',now());
        """)
    for step in [("upgrade", "0019_vin_rules"), ("downgrade", "0018_customer_cards"), ("upgrade", "0019_vin_rules")]:
        migrate(*step)
    with db.begin() as conn:
        # Existing values are never rewritten, even an old invalid one; the checks are NOT VALID.
        assert conn.scalar(text("SELECT vin_number FROM customer_vehicles WHERE model='Car'")) == "OLD 12"
        checks = dict(conn.execute(text(
            "SELECT conname, convalidated FROM pg_constraint WHERE conname LIKE 'ck\\_%\\_vin'")).all())
        assert checks == {"ck_vehicles_vin": False, "ck_customer_vehicles_vin": False,
                          "ck_trade_in_requests_vin": False, "ck_trade_acquisitions_vin": False}
        lengths = dict(conn.execute(text(
            "SELECT table_name||'.'||column_name, character_maximum_length FROM information_schema.columns "
            "WHERE (table_name, column_name) IN (('vehicles','vin_number'),('customer_vehicles','vin_number'),"
            "('trade_in_requests','vin'))")).all())
        assert lengths == {"vehicles.vin_number": 17, "customer_vehicles.vin_number": 17, "trade_in_requests.vin": 17}
    with pytest.raises(Exception, match="ck_vehicles_vin"):
        with db.begin() as conn:
            conn.exec_driver_sql("UPDATE vehicles SET vin_number='1HGBH41QXMN109186' WHERE model='A'")
