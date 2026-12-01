"""Compare suggestions: rule scoring, ordering, exclusions and the public endpoint (no auto-adding anywhere)."""
from decimal import Decimal

from app.models.vehicle import Vehicle
from app.services.compare_suggestions import match
from test_staff_portal import API, setup  # noqa: F401  (setup is a fixture)


def car(make="Toyota", model="Camry", year=2022, price=30000, body="Sedan", stock=1, published=True):
    return Vehicle(make=make, model=model, year=year, price=Decimal(price), body_type=body, condition_type="Used",
                   mileage_km=20000, stock_quantity=stock, is_published=published, status="Available")


def test_scoring_rules_and_chips():
    base = car()
    assert match(base, car(make="Honda", body="SUV", price=90000)) == (0, [])
    assert match(base, car(make="Honda", body="sedan ", price=90000)) == (3, ["Same body type"])
    assert match(base, car(make="Honda", body="SUV", price=37500)) == (3, ["Similar price"])   # exactly +25%
    assert match(base, car(make="Honda", body="SUV", price=37501)) == (0, [])                  # just outside
    assert match(base, car(make="Honda", body="SUV", price=22500)) == (3, ["Similar price"])   # exactly -25%
    assert match(base, car(make="toyota", body="SUV", price=90000)) == (2, ["Same brand"])
    assert match(base, car(model="Corolla")) == (8, ["Same body type", "Similar price", "Same brand"])
    assert match(car(body=None), car(body=None, make="Kia", price=90000)) == (0, [])          # missing body never matches


def test_endpoint_orders_excludes_and_limits(setup):
    client, sessions, _ = setup
    with sessions.begin() as db:
        base = car(model="Camry", year=2022)
        rows = {
            "best_far_year": car(model="Corolla", year=2015),           # 8 points, 7 years away
            "best_near_year": car(model="Avalon", year=2021),          # 8 points, 1 year away
            "body_price": car(make="Honda", model="Accord", year=2022),  # 6 points
            "brand_only": car(model="Hilux", body="Truck", price=90000),  # 2 points
            "no_match": car(make="Kia", model="Sorento", body="SUV", price=90000),
            "out_of_stock": car(model="Yaris", stock=0),
            "hidden": car(model="Prius", published=False),
            "selected": car(model="Crown"),
        }
        db.add_all([base, *rows.values()])
        db.flush()
        ids = {name: v.vehicle_id for name, v in rows.items()}
        base_id = base.vehicle_id
    url = f"{API}/public/vehicles/{base_id}/compare-suggestions"
    response = client.get(url, params={"exclude": f"{ids['selected']},abc"})
    assert response.status_code == 200, response.text
    got = response.json()
    assert [s["vehicle_id"] for s in got] == [ids["best_near_year"], ids["best_far_year"], ids["body_price"], ids["brand_only"]]
    assert got[0]["reasons"] == ["Same body type", "Similar price", "Same brand"]
    assert got[2]["reasons"] == ["Same body type", "Similar price"] and got[3]["reasons"] == ["Same brand"]
    returned = {s["vehicle_id"] for s in got}
    assert base_id not in returned and not returned & {ids["out_of_stock"], ids["hidden"], ids["selected"], ids["no_match"]}
    # Fewer than four when the rest are excluded; an unknown car is a 404.
    fewer = client.get(url, params={"exclude": f"{ids['best_near_year']},{ids['best_far_year']}"}).json()
    assert [s["vehicle_id"] for s in fewer] == [ids["selected"], ids["body_price"], ids["brand_only"]]  # Crown: 8 points
    assert client.get(f"{API}/public/vehicles/999999/compare-suggestions").status_code == 404
