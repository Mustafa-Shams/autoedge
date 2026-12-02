"""Read-only checks that a database upgraded to the redesign head is consistent.

Usage (PowerShell): $env:DB_CHECK_URL = "<connection string>"; python scripts/post_migration_check.py
The connection string is never printed. Exit code 0 when every check passes, 1 otherwise.
"""
import os
import sys

import psycopg2

EXPECTED_HEAD = "0019_vin_rules"  # VIN rules; was 0018_customer_cards (card system)
CHECKS = [
    ("Alembic is at the current head",
     f"SELECT version_num <> '{EXPECTED_HEAD}' FROM alembic_version"),
    ("F1 reset-token table exists",
     "SELECT 1 - count(*) FROM pg_tables WHERE schemaname='public' AND tablename='password_reset_tokens'"),
    ("F1 columns exist (customer_accounts.auth_version, email_outbox.is_sensitive)",
     "SELECT 2 - count(*) FROM information_schema.columns WHERE table_schema='public' AND "
     "((table_name='customer_accounts' AND column_name='auth_version') OR "
     "(table_name='email_outbox' AND column_name='is_sensitive'))"),
    ("Card table exists",
     "SELECT 1 - count(*) FROM pg_tables WHERE schemaname='public' AND tablename='customer_cards'"),
    ("Every customer has exactly one card",
     "SELECT count(*) FROM customers c WHERE (SELECT count(*) FROM customer_cards k "
     "WHERE k.customer_id = c.customer_id) <> 1"),
    ("Card numbers are unique",
     "SELECT count(*) - count(DISTINCT card_number) FROM customer_cards"),
    ("Card numbers are 16 digits with the demo prefix",
     "SELECT count(*) FROM customer_cards WHERE card_number !~ '^990001[0-9]{10}$'"),
    ("Both card unique indexes exist",
     "SELECT 2 - count(*) FROM pg_indexes WHERE schemaname='public' AND tablename='customer_cards' "
     "AND indexname IN ('uq_customer_cards_customer','uq_customer_cards_number')"),
    ("Every reservation has a deal",
     "SELECT count(*) FROM reservations r LEFT JOIN deals d USING (reservation_id) WHERE d.deal_id IS NULL"),
    ("Every completed sale has a deal",
     "SELECT count(*) FROM sales s LEFT JOIN deals d USING (sale_id) WHERE s.status='Completed' AND d.deal_id IS NULL"),
    ("Every active reservation holds one unit",
     "SELECT count(*) FROM reservations r JOIN deals d USING (reservation_id) "
     "WHERE r.status='Active' AND (d.stage <> 'Reserved' OR d.unit_id IS NULL)"),
    ("Free units match listing stock",
     "SELECT count(*) FROM vehicles v WHERE v.stock_quantity <> (SELECT count(*) FROM inventory_units u "
     "LEFT JOIN deals d ON d.unit_id=u.unit_id WHERE u.vehicle_id=v.vehicle_id AND d.deal_id IS NULL)"),
    ("Both vehicle triggers exist",
     "SELECT 2 - count(*) FROM pg_trigger WHERE NOT tgisinternal "
     "AND tgname IN ('trg_vehicle_status_sync','stock_units_on_insert')"),
    ("Both catalogue views exist",
     "SELECT 2 - count(*) FROM pg_views WHERE schemaname='public' "
     "AND viewname IN ('v_vehicle_catalog','v_restock_priority')"),
    ("VIN: trade_in_requests.vin exists",
     "SELECT 1 - count(*) FROM information_schema.columns WHERE table_schema='public' "
     "AND table_name='trade_in_requests' AND column_name='vin'"),
    ("VIN: every VIN column is 17 characters long",
     "SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND "
     "(table_name, column_name) IN (('vehicles','vin_number'),('customer_vehicles','vin_number'),"
     "('trade_in_requests','vin'),('inventory_units','vin'),('trade_acquisitions','vin')) "
     "AND character_maximum_length IS DISTINCT FROM 17"),
    ("VIN: the four format checks exist",
     "SELECT 4 - count(*) FROM pg_constraint WHERE conname IN "
     "('ck_vehicles_vin','ck_customer_vehicles_vin','ck_trade_in_requests_vin','ck_trade_acquisitions_vin')"),
    ("VIN: no stored VIN breaks the rule (owner confirmed 0 on Neon before the migration)",
     "SELECT (SELECT count(*) FROM vehicles WHERE coalesce(vin_number,'') <> '' AND vin_number !~ '^[A-HJ-NPR-Z0-9]{17}$')"
     " + (SELECT count(*) FROM customer_vehicles WHERE coalesce(vin_number,'') <> '' AND vin_number !~ '^[A-HJ-NPR-Z0-9]{17}$')"
     " + (SELECT count(*) FROM trade_in_requests WHERE coalesce(vin,'') <> '' AND vin !~ '^[A-HJ-NPR-Z0-9]{17}$')"
     " + (SELECT count(*) FROM inventory_units WHERE coalesce(vin,'') <> '' AND vin !~ '^[A-HJ-NPR-Z0-9]{17}$')"
     " + (SELECT count(*) FROM trade_acquisitions WHERE coalesce(vin,'') <> '' AND vin !~ '^[A-HJ-NPR-Z0-9]{17}$')"),
    ("VIN: no duplicates within a table (listings, current units, held trade-ins, garage cars)",
     "SELECT (SELECT count(*) FROM (SELECT upper(regexp_replace(coalesce(vin_number,''),'[[:space:]-]','','g')) FROM vehicles WHERE coalesce(vin_number,'') <> '' GROUP BY 1 HAVING count(*) > 1) d)"
     " + (SELECT count(*) FROM (SELECT upper(regexp_replace(coalesce(vin,''),'[[:space:]-]','','g')) FROM inventory_units WHERE coalesce(vin,'') <> '' AND superseded_by_trade IS NULL GROUP BY 1 HAVING count(*) > 1) d)"
     " + (SELECT count(*) FROM (SELECT upper(regexp_replace(coalesce(vin,''),'[[:space:]-]','','g')) FROM trade_acquisitions WHERE coalesce(vin,'') <> '' AND returned_at IS NULL AND listing_id IS NULL GROUP BY 1 HAVING count(*) > 1) d)"
     " + (SELECT count(*) FROM (SELECT upper(regexp_replace(coalesce(vin_number,''),'[[:space:]-]','','g')) FROM customer_vehicles WHERE coalesce(vin_number,'') <> '' GROUP BY 1 HAVING count(*) > 1) d)"),
]


def main():
    dsn = os.environ.get("DB_CHECK_URL")
    if not dsn:
        sys.exit("Set DB_CHECK_URL to the database to check")
    try:
        conn = psycopg2.connect(dsn)
    except psycopg2.Error as exc:
        sys.exit(f"Connection failed ({exc.pgcode or 'connection error'})")
    failed = 0
    try:
        conn.set_session(readonly=True, isolation_level="REPEATABLE READ")
        with conn, conn.cursor() as cur:
            for label, query in CHECKS:
                cur.execute(query)
                problems = cur.fetchone()[0]
                bad = bool(problems) if isinstance(problems, bool) else problems > 0
                failed += bad
                print(f"{'FAIL' if bad else 'ok  '}  {label}" + (f" ({problems})" if bad and not isinstance(problems, bool) else ""))
    finally:
        conn.close()
    print("All checks passed." if not failed else f"{failed} check(s) failed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
